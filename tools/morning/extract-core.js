/* tools/morning/extract-core.js
 * Trích các hàm/hằng THUẦN (không phụ thuộc DOM) ra khỏi index.html rồi chạy trong vm.
 *
 * Vì sao không sao y bằng tay: bản tóm tắt gửi cho GĐV phải đếm hồ sơ tồn ĐÚNG như
 * dashboard. Sao y rồi một ngày nào đó sửa quy ước tồn ở index.html mà quên sửa ở đây
 * là hai nơi ra hai số khác nhau — GĐV phát hiện ngay và mất niềm tin vào cả hai.
 *
 * Cách cắt: tìm `function TÊN(` / `const TÊN=` rồi đếm cân bằng ngoặc, có bỏ qua
 * chuỗi và chú thích. KHÔNG dùng mốc cắt theo số dòng (dễ vỡ hơn).
 * Cắt sai → assertCore() ở cuối file này ném lỗi, workflow đỏ, KHÔNG sinh báo cáo sai.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const INDEX = path.join(__dirname, '..', '..', 'index.html');

// Các hàm cần lấy (thứ tự không quan trọng, vm nạp cả khối)
const FNS = [
  'numStr', 'parseTon', 'parseMoney', 'parseDate', 'gdvKey', 'isResolved',
  'dayGap', 'dataAsOf', 'lastStage', 'normPlateLabel', '_ccPick', '_ccAoaToRecs'
];
// Các hằng cần lấy
const CONSTS = ['GDV_NAMES', 'STAGE_FLOW', 'STAGE_NEXT', 'CC_COL', 'CC_WARN_DAYS', 'CC_NEAR_DAYS',
  'GDRIVE_PUB_ID', 'GDRIVE_GID', 'GDRIVE_CC_GID'];

/* Cắt một khối mã từ vị trí mở ngoặc, đếm cân bằng. Bỏ qua nội dung chuỗi
   ('…', "…", `…`) và chú thích (// …, /* … *​/) để dấu ngoặc bên trong không làm lệch.
   Regex literal không được bỏ qua, nhưng mọi regex trong các khối cần cắt đều có
   ngoặc theo cặp ({3}, {1,2}, [\d.,]) nên vẫn cân bằng. */
function sliceBalanced(src, openIdx) {
  const open = src[openIdx];
  const close = open === '{' ? '}' : open === '[' ? ']' : ')';
  let depth = 0, i = openIdx;
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); if (i < 0) break; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i); if (i < 0) break; i += 2; continue; }
    if (c === "'" || c === '"' || c === '`') {
      const quote = c; i++;
      while (i < src.length && src[i] !== quote) { if (src[i] === '\\') i++; i++; }
      i++; continue;
    }
    if (c === open) depth++;
    else if (c === close) { depth--; if (depth === 0) return src.slice(openIdx, i + 1); }
    i++;
  }
  throw new Error('Không cân bằng được ngoặc từ vị trí ' + openIdx);
}

function grabFunction(src, name) {
  const re = new RegExp('function\\s+' + name.replace(/[$]/g, '\\$') + '\\s*\\(', 'g');
  const m = re.exec(src);
  if (!m) throw new Error('Không tìm thấy hàm ' + name + '() trong index.html');
  const argOpen = src.indexOf('(', m.index);
  const argBlock = sliceBalanced(src, argOpen);
  const bodyOpen = src.indexOf('{', argOpen + argBlock.length);
  if (bodyOpen < 0) throw new Error('Không tìm thấy thân hàm ' + name);
  return 'function ' + name + argBlock + sliceBalanced(src, bodyOpen);
}

function grabConst(src, name) {
  const re = new RegExp('^\\s*const\\s+' + name + '\\s*=\\s*', 'm');
  const m = re.exec(src);
  if (!m) throw new Error('Không tìm thấy hằng ' + name + ' trong index.html');
  const valStart = m.index + m[0].length;
  const first = src[valStart];
  if (first === '{' || first === '[') {
    return 'const ' + name + ' = ' + sliceBalanced(src, valStart) + ';';
  }
  // giá trị vô hướng (số, chuỗi) — lấy tới dấu ; cùng dòng
  const end = src.indexOf(';', valStart);
  if (end < 0) throw new Error('Không thấy dấu ; sau hằng ' + name);
  return 'const ' + name + ' = ' + src.slice(valStart, end).trim() + ';';
}

function loadCore() {
  const src = fs.readFileSync(INDEX, 'utf8');
  const parts = [];
  CONSTS.forEach(n => parts.push(grabConst(src, n)));
  FNS.forEach(n => parts.push(grabFunction(src, n)));
  const code = parts.join('\n\n') + '\n\nmodule.exports={' +
    CONSTS.concat(FNS).join(',') + '};';

  const sandbox = { module: { exports: {} }, console };
  sandbox.Intl = Intl; sandbox.Date = Date; sandbox.Math = Math;
  try {
    vm.runInNewContext(code, sandbox, { filename: 'index.html(core)' });
  } catch (e) {
    throw new Error('Cắt được mã nhưng chạy lỗi — có lẽ index.html đã đổi cấu trúc: ' + e.message);
  }
  return sandbox.module.exports;
}

/* Chốt chặn: nếu việc cắt mã lấy ra sai hàm, hoặc index.html đổi quy ước tồn,
   các phép thử dưới đây hỏng và cả workflow dừng — thà không có báo cáo còn hơn
   có báo cáo sai số. Mỗi phép thử đều là một ca đã nêu trong CLAUDE.md. */
function assertCore(C) {
  const bad = [];
  const eq = (got, want, what) => { if (got !== want) bad.push(`${what}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`); };

  // numStr — đọc được cả dấu chấm lẫn dấu phẩy, chỉ lấy số đầu tiên trong ô
  eq(C.numStr('2.335.000'), '2335000', "numStr('2.335.000')");
  eq(C.numStr('2,619,000'), '2619000', "numStr('2,619,000')");
  eq(C.numStr('49.17'), '49.17', "numStr('49.17')");
  eq(C.numStr('5,000,000; 5,000,000'), '5000000', "numStr(hai số trong một ô)");
  eq(C.numStr('abc'), '', "numStr('abc')");

  // Quy ước tồn / đã giải quyết
  eq(C.parseTon('0'), null, "parseTon('0')");
  eq(C.parseTon('90'), 90, "parseTon('90')");
  eq(C.parseTon('-'), null, "parseTon('-')");
  eq(C.isResolved({ 'Số ngày tồn': '0' }), true, "isResolved(0 ngày)");
  eq(C.isResolved({ 'Số ngày tồn': '5' }), false, "isResolved(5 ngày)");
  eq(C.isResolved({ 'Số ngày tồn': '' }), false, "isResolved(ô trống)");

  // Ngày tháng dd/mm/yyyy (không phải kiểu Mỹ)
  const d = C.parseDate('24/09/2026');
  if (!d || d.getDate() !== 24 || d.getMonth() !== 8 || d.getFullYear() !== 2026) {
    bad.push("parseDate('24/09/2026') không ra 24/09/2026");
  }
  eq(C.dayGap('01/09/2026', '11/09/2026'), 10, 'dayGap 10 ngày');

  // Mã GĐV đọc được từ cả 2 tên cột
  eq(C.gdvKey({ 'GĐV thụ lý': ' TUNGHX ' }), 'TUNGHX', 'gdvKey(GĐV thụ lý)');
  eq(C.gdvKey({ 'Mã GĐV': 'SONTT' }), 'SONTT', 'gdvKey(Mã GĐV)');

  // Bước dừng cuối
  const st = C.lastStage({ 'Ngày mở HSBT': '01/09/2026', 'Ngày giám định chi tiết': '03/09/2026' });
  eq(st.lab, 'Giám định chi tiết', 'lastStage');
  eq(C.lastStage({}).lab, '(Chưa có mốc)', 'lastStage(hồ sơ trống)');

  // Biển số sheet Callcenter ghi liền → chèn dấu
  eq(C.normPlateLabel('14K17055'), '14K-170.55', "normPlateLabel('14K17055')");

  // Hằng
  eq(Object.keys(C.GDV_NAMES).length, 7, 'số GĐV trong GDV_NAMES');
  eq(C.STAGE_FLOW.length, 11, 'số mốc STAGE_FLOW');
  eq(C.CC_WARN_DAYS, 15, 'CC_WARN_DAYS');
  if (!C.STAGE_NEXT['Bảo lãnh']) bad.push('STAGE_NEXT thiếu bước "Bảo lãnh"');
  if (!/^2PACX-/.test(C.GDRIVE_PUB_ID)) bad.push('GDRIVE_PUB_ID không đúng dạng 2PACX-…');

  if (bad.length) {
    throw new Error('Logic cắt từ index.html không khớp quy ước đã chốt:\n  - ' + bad.join('\n  - '));
  }
}

module.exports = { loadCore, assertCore };

// Chạy trực tiếp: node tools/morning/extract-core.js → tự kiểm
if (require.main === module) {
  const C = loadCore();
  assertCore(C);
  console.log('✓ Trích & kiểm xong ' + (FNS.length + CONSTS.length) + ' hàm/hằng từ index.html');
  console.log('  GĐV: ' + Object.keys(C.GDV_NAMES).join(', '));
}
