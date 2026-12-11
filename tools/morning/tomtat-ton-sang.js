#!/usr/bin/env node
/* tools/morning/tomtat-ton-sang.js
 * Sinh bản tóm tắt hồ sơ tồn mỗi sáng — MỘT BẢN RIÊNG CHO TỪNG GIÁM ĐỊNH VIÊN,
 * dạng text thuần để dán vào nhóm Zalo GĐV.
 *
 * Chạy tay:      node tools/morning/tomtat-ton-sang.js
 * Tuỳ chọn:      --out <thư mục>   (mặc định tools/morning/out)
 *                --max <n>         (số hồ sơ liệt kê mỗi phần, mặc định 10)
 *                --quiet           (không in bản gộp ra màn hình)
 *
 * Nguồn dữ liệu: CSV "Xuất bản lên web" của Google Sheet — đúng nguồn mà trang
 * dashboard đang dùng. Quy ước tồn / đã giải quyết lấy TRỰC TIẾP từ index.html
 * (xem extract-core.js) nên số trong tin nhắn luôn khớp số trên dashboard.
 *
 * ⚠ KHÔNG commit kết quả vào repo: repo baocaotuan là repo CÔNG KHAI, mà bản tóm tắt
 *   chứa số HSBT + biển số xe. Thư mục out/ đã nằm trong .gitignore.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { loadCore, assertCore } = require('./extract-core');
const { parseCSV, aoaToRecords, fetchSheetCSV } = require('./fetch-sheet');

// ── tham số dòng lệnh ────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const argOf = (name, def) => {
  const i = argv.indexOf(name);
  return (i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--')) ? argv[i + 1] : def;
};
const OUT_DIR = path.resolve(argOf('--out', path.join(__dirname, 'out')));
const MAX_LIST = Math.max(1, parseInt(argOf('--max', '10'), 10) || 10);
const QUIET = argv.includes('--quiet');
/* Sheet hồ sơ do người dùng dán tay từ Dulieu.xlsx nên có ngày chưa kịp cập nhật.
   Gửi mỗi sáng mà im lặng về chuyện đó là GĐV nhận lại y nguyên số của hôm trước
   và tưởng là số mới. Lệch quá mốc này thì nói thẳng ra trong từng tin. */
const STALE_DAYS = 3;

// ── định dạng ────────────────────────────────────────────────────────────────
const nf = new Intl.NumberFormat('vi-VN');
const fmtN = v => nf.format(Math.round(v));
function fmtMoney(v) {
  if (!v) return '–';
  if (v >= 1e9) return (v / 1e9).toFixed(1).replace('.', ',') + ' tỷ';
  if (v >= 1e6) return (v / 1e6).toFixed(1).replace('.', ',') + ' tr';
  return fmtN(v) + 'đ';
}
const DOW = ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'];
const p2 = n => String(n).padStart(2, '0');
const fmtD = d => d ? `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}` : '–';
const fmtDLong = d => `${DOW[d.getDay()]} ${fmtD(d)}`;
// Cắt số HSBT cho gọn tin Zalo nhưng vẫn đủ để tra: giữ nhóm đầu và đuôi nghiệp vụ/năm
function shortHsbt(s) {
  const t = String(s || '').trim();
  if (t.length <= 28) return t;
  const parts = t.split('/');
  if (parts.length >= 3) return parts[0] + '/…/' + parts.slice(-2).join('/');
  return t.slice(0, 26) + '…';
}
const pct1 = (a, b) => b > 0 ? (Math.round(a / b * 1000) / 10).toFixed(1).replace('.', ',') : '0';
/* Ô lỗi công thức của Google Sheet ("#ERROR!", "#N/A"…) lọt cả vào CSV xuất bản.
   In "Gara: #ERROR!" vào tin gửi GĐV thì vừa vô nghĩa vừa làm mất tin cậy cả bản tóm tắt. */
const ERR_CELL = /^#(ERROR!?|N\/A|REF!|VALUE!|DIV\/0!|NAME\?|NUM!|NULL!)$/i;
const cleanCell = v => {
  const t = String(v == null ? '' : v).trim();
  return (!t || t === '-' || ERR_CELL.test(t)) ? '' : t;
};

// ── đọc dữ liệu ──────────────────────────────────────────────────────────────
async function loadData(C) {
  const hs = await fetchSheetCSV(C.GDRIVE_PUB_ID, C.GDRIVE_GID, { label: 'XCG05_HSBT' });
  const { records: rows, header } = aoaToRecords(parseCSV(hs.text), ['Số HSBT']);
  if (!rows.length) throw new Error('Sheet hồ sơ đọc được nhưng không có dòng dữ liệu nào');
  const KEY = ['Số HSBT', 'Số ngày tồn', 'Ngày mở HSBT'];
  const missing = KEY.filter(k => !header.includes(k));
  if (missing.length) throw new Error('Sheet hồ sơ thiếu cột: ' + missing.join(', '));
  console.error(`[XCG05_HSBT] ${fmtN(hs.bytes)} byte · ${rows.length} hồ sơ`);

  // Sheet Callcenter là phần "nhắc việc", thiếu nó vẫn gửi được bản tóm tắt tồn
  let cc = [];
  let ccErr = null;
  try {
    const raw = await fetchSheetCSV(C.GDRIVE_PUB_ID, C.GDRIVE_CC_GID, { label: 'Ton Callcenter', tries: 2 });
    const recs = C._ccAoaToRecs(parseCSV(raw.text));
    cc = recs.map(rec => {
      const ngaytn = C._ccPick(rec, C.CC_COL.ngaytn);
      return {
        bienso: C.normPlateLabel(C._ccPick(rec, C.CC_COL.bienso)),
        idcall: C._ccPick(rec, C.CC_COL.idcall),
        hsbt: C._ccPick(rec, C.CC_COL.hsbt),
        ngaytnRaw: ngaytn,
        ngaytn: C.parseDate(ngaytn),
        gdv: C._ccPick(rec, C.CC_COL.gdv).toUpperCase(),
        tinhtrang: C._ccPick(rec, C.CC_COL.tinhtrang)
      };
    }).filter(d => d.idcall || d.bienso || d.hsbt);
    console.error(`[Ton Callcenter] ${fmtN(raw.bytes)} byte · ${cc.length} dòng`);
  } catch (e) {
    ccErr = (e && e.message) || String(e);
    console.error('[Ton Callcenter] bỏ qua: ' + ccErr);
  }
  return { rows, cc, ccErr };
}

// ── tính toán ────────────────────────────────────────────────────────────────
/* Số ngày "đứng yên": từ mốc quy trình gần nhất của hồ sơ tới mốc dữ liệu.
   Mốc dữ liệu = dataAsOf(rows), KHÔNG phải hôm nay — đúng như dashboard, để
   dữ liệu chưa kịp cập nhật không làm mọi hồ sơ tự dôi thêm ngày. */
function buildTon(C, rows, asOf) {
  return rows
    .map(r => {
      const ton = C.parseTon(r['Số ngày tồn']);
      if (ton === null) return null;
      const st = C.lastStage(r);
      return {
        gdv: C.gdvKey(r).toUpperCase(),
        hsbt: cleanCell(r['Số HSBT']),
        // Biển số trong sheet hồ sơ cũng ghi liền ("14K40931") — chèn dấu cho dễ đọc trên Zalo
        plate: C.normPlateLabel(cleanCell(r['Biển số xe'])),
        nv: cleanCell(r['Mã nghiệp vụ']),
        gara: cleanCell(r['Tên garage (thường gọi)']) || cleanCell(r['Tên garage (ĐKKD)']),
        tt: cleanCell(r['Trạng thái hồ sơ']),
        bt: C.parseMoney(r['Tiền ước/duyệt BT']),
        ton,
        stage: st.lab,
        idle: st.dt ? Math.max(0, Math.round((asOf.getTime() - st.dt.getTime()) / 864e5)) : null,
        next: (C.STAGE_NEXT[st.lab] && C.STAGE_NEXT[st.lab].txt) || 'Rà soát & cập nhật mốc quy trình'
      };
    })
    .filter(Boolean);
}

function bucketsOf(list) {
  return {
    b30: list.filter(x => x.ton >= 1 && x.ton <= 30).length,
    b45: list.filter(x => x.ton > 30 && x.ton <= 45).length,
    b89: list.filter(x => x.ton > 45 && x.ton < 90).length,
    b90: list.filter(x => x.ton >= 90).length   // ⚠ >=90, không phải >90
  };
}

// ── dựng tin nhắn cho 1 GĐV ──────────────────────────────────────────────────
function buildMessage(C, code, mine, ccMine, ctx) {
  const name = C.GDV_NAMES[code] || code;
  const L = [];
  const line = s => L.push(s);

  line(`📋 HỒ SƠ TỒN — ${name} (${code})`);
  line(`Sáng ${fmtDLong(ctx.today)} · số liệu đến ${fmtD(ctx.asOf)}`);
  if (ctx.stale > STALE_DAYS) {
    line(`⚠️ Google Sheet chưa được cập nhật ${ctx.stale} ngày — các số dưới đây là của ${fmtD(ctx.asOf)}.`);
  }
  line('');

  if (!mine.length) {
    line('✅ Không còn hồ sơ tồn nào. Giữ nguyên nhịp này.');
  } else {
    const b = bucketsOf(mine);
    const money = mine.reduce((s, x) => s + x.bt, 0);
    line(`TỒN HIỆN TẠI: ${mine.length} hồ sơ · ${fmtMoney(money)} tiền ước/duyệt`);
    line(`  1–30 ngày  : ${b.b30}`);
    line(`  31–45 ngày : ${b.b45}`);
    line(`  46–89 ngày : ${b.b89}`);
    line(`  ≥ 90 ngày  : ${b.b90}${b.b90 ? '   ⛔ phải xử lý trước' : ''}`);
    line(`  (toàn phòng ${ctx.tonTotal} hồ sơ tồn — phần này chiếm ${pct1(mine.length, ctx.tonTotal)}%)`);
    line('');

    // Đang dừng ở bước nào + việc phải làm tiếp
    const byStage = {};
    mine.forEach(x => {
      byStage[x.stage] = byStage[x.stage] || { n: 0, next: x.next };
      byStage[x.stage].n++;
    });
    const stages = Object.entries(byStage).sort((a, b2) => b2[1].n - a[1].n);
    line('ĐANG DỪNG Ở BƯỚC NÀO');
    stages.slice(0, 6).forEach(([lab, v]) => {
      line(`  • ${lab} — ${v.n} HS`);
      line(`    → ${v.next}`);
    });
    if (stages.length > 6) line(`  • … còn ${stages.length - 6} bước khác`);
    line('');

    // Danh sách phải xử lý trước: ≥90 ngày, không có thì lấy >45 ngày
    const hot = mine.filter(x => x.ton >= 90).sort((a, b2) => b2.ton - a.ton);
    const warm = mine.filter(x => x.ton > 45 && x.ton < 90).sort((a, b2) => b2.ton - a.ton);
    const pick = hot.length ? hot : warm;
    const pickLab = hot.length ? 'TỒN ≥ 90 NGÀY — XỬ LÝ TRƯỚC' : 'TỒN TRÊN 45 NGÀY — XỬ LÝ TRƯỚC';
    if (pick.length) {
      line(`${pickLab} (${pick.length} HS)`);
      pick.slice(0, MAX_LIST).forEach((x, i) => {
        line(`  ${i + 1}) ${x.plate || '(chưa có biển số)'} · ${shortHsbt(x.hsbt)}`);
        const extra = [`${x.ton} ngày tồn`, `dừng ở ${x.stage}`];
        // Chỉ nói thêm khi khác số ngày tồn — bằng nhau thì là cùng một thông tin
        if (x.idle !== null && Math.abs(x.idle - x.ton) > 2) extra.push(`${x.idle} ngày không chuyển bước`);
        if (x.bt) extra.push(fmtMoney(x.bt));
        line(`     ${extra.join(' · ')}`);
        if (x.gara && x.gara.toUpperCase() !== 'TNDS') line(`     Gara: ${x.gara}`);
        line(`     → ${x.next}`);
      });
      if (pick.length > MAX_LIST) line(`  … và ${pick.length - MAX_LIST} hồ sơ nữa cùng nhóm`);
      line('');
    }

    // Đứng yên lâu nhất — hồ sơ không nhích bước nào, dễ bị bỏ quên hơn là hồ sơ tồn lâu
    const stuck = mine.filter(x => x.idle !== null && x.idle >= 30 && !pick.slice(0, MAX_LIST).includes(x))
      .sort((a, b2) => b2.idle - a.idle);
    if (stuck.length) {
      line(`ĐỨNG YÊN TRÊN 30 NGÀY, KHÔNG CHUYỂN BƯỚC (${stuck.length} HS)`);
      stuck.slice(0, MAX_LIST).forEach((x, i) => {
        line(`  ${i + 1}) ${x.plate || '(chưa có biển số)'} · ${x.idle} ngày đứng ở ${x.stage} · tồn ${x.ton} ngày`);
      });
      if (stuck.length > MAX_LIST) line(`  … và ${stuck.length - MAX_LIST} hồ sơ nữa`);
      line('');
    }
  }

  // Callcenter — việc phải trình HỦY, mốc đếm là HÔM NAY (danh sách việc đang chờ làm)
  const ccWarn = ccMine.filter(x => x.wait !== null && x.wait > C.CC_WARN_DAYS).sort((a, b2) => b2.wait - a.wait);
  const ccNear = ccMine.filter(x => x.wait !== null && x.wait >= C.CC_NEAR_DAYS && x.wait <= C.CC_WARN_DAYS);
  if (ccWarn.length || ccNear.length) {
    line(`CALLCENTER — PHẢI TRÌNH HỦY (quá ${C.CC_WARN_DAYS} ngày): ${ccWarn.length} xe`);
    ccWarn.slice(0, MAX_LIST).forEach((x, i) => {
      line(`  ${i + 1}) ${x.bienso || x.idcall} · tiếp nhận ${x.ngaytnRaw || '–'} · chờ ${x.wait} ngày`
        + (x.hsbt ? ` · HSBT ${shortHsbt(x.hsbt)}` : ' · chưa mở HSBT'));
    });
    if (ccWarn.length > MAX_LIST) line(`  … và ${ccWarn.length - MAX_LIST} xe nữa`);
    if (ccNear.length) {
      line(`  Sắp tới hạn ${C.CC_NEAR_DAYS}–${C.CC_WARN_DAYS} ngày: ${ccNear.length} xe `
        + `(${ccNear.slice(0, 5).map(x => x.bienso || x.idcall).join(', ')}${ccNear.length > 5 ? '…' : ''})`);
    }
    line('');
  }

  line('— Tự động dựng từ Báo cáo tuần KV 013, kiểm lại trên dashboard trước khi xử lý.');
  return L.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

// ── chạy ─────────────────────────────────────────────────────────────────────
(async function main() {
  const C = loadCore();
  assertCore(C);                       // cắt sai logic thì dừng tại đây, không sinh báo cáo sai

  const { rows, cc, ccErr } = await loadData(C);
  const asOf = C.dataAsOf(rows);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const ton = buildTon(C, rows, asOf);

  // Mốc đếm ngày chờ của Callcenter là HÔM NAY (khác dataAsOf) — đúng như dashboard
  cc.forEach(x => {
    x.wait = x.ngaytn ? Math.max(0, Math.round((today.getTime() - x.ngaytn.getTime()) / 864e5)) : null;
  });

  const codes = Object.keys(C.GDV_NAMES);
  const stale = Math.max(0, Math.round((today.getTime() - asOf.getTime()) / 864e5));
  const ctx = { today, asOf, tonTotal: ton.length, stale };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  // Dọn bản của lần chạy trước để không còn file của GĐV đã rời danh sách
  fs.readdirSync(OUT_DIR).filter(f => f.endsWith('.txt')).forEach(f => fs.unlinkSync(path.join(OUT_DIR, f)));

  const parts = [], summary = [];
  codes.forEach(code => {
    const mine = ton.filter(x => x.gdv === code).sort((a, b) => b.ton - a.ton);
    const ccMine = cc.filter(x => x.gdv === code);
    const msg = buildMessage(C, code, mine, ccMine, ctx);
    fs.writeFileSync(path.join(OUT_DIR, code + '.txt'), msg, 'utf8');
    const b = bucketsOf(mine);
    const ccW = ccMine.filter(x => x.wait !== null && x.wait > C.CC_WARN_DAYS).length;
    summary.push({ code, name: C.GDV_NAMES[code], ton: mine.length, q90: b.b90, g45: b.b89 + b.b90, cc: ccW });
    parts.push(msg);
  });

  // Hồ sơ tồn mang mã GĐV ngoài danh sách (hoặc ô GĐV trống) — để tổng luôn khớp
  const outsiders = ton.filter(x => !codes.includes(x.gdv));
  if (outsiders.length) {
    const byCode = {};
    outsiders.forEach(x => { const k = x.gdv || '(trống)'; byCode[k] = (byCode[k] || 0) + 1; });
    const txt = `⚠️ HỒ SƠ TỒN KHÔNG THUỘC 7 GĐV TRONG DANH SÁCH\n`
      + `Sáng ${fmtDLong(today)} · số liệu đến ${fmtD(asOf)}\n\n`
      + `${outsiders.length} hồ sơ, theo mã GĐV ghi trong sheet:\n`
      + Object.entries(byCode).sort((a, b) => b[1] - a[1]).map(([k, v]) => `  • ${k}: ${v} HS`).join('\n')
      + `\n\nKiểm lại cột "GĐV thụ lý" của các hồ sơ này trên dashboard.\n`;
    fs.writeFileSync(path.join(OUT_DIR, '_NGOAI-DANH-SACH.txt'), txt, 'utf8');
  }

  fs.writeFileSync(path.join(OUT_DIR, '_TAT-CA.txt'),
    parts.join('\n' + '─'.repeat(46) + '\n\n'), 'utf8');

  // Bảng tổng để nhìn nhanh (ghi ra file riêng, KHÔNG phải tin gửi nhóm)
  const head = `TỔNG HỢP NHANH — sáng ${fmtDLong(today)} · số liệu đến ${fmtD(asOf)}\n`
    + `Toàn phòng: ${fmtN(rows.length)} hồ sơ trong kỳ · ${ton.length} hồ sơ đang tồn\n\n`
    + 'Mã GĐV    Tồn  ≥90  >45  Callcenter phải hủy\n'
    + summary.map(s => `${s.code.padEnd(9)} ${String(s.ton).padStart(4)} ${String(s.q90).padStart(4)} ${String(s.g45).padStart(4)}  ${String(s.cc).padStart(4)}`).join('\n')
    + (stale > STALE_DAYS ? `\n\n⚠️ Sheet hồ sơ chưa cập nhật ${stale} ngày (mốc dữ liệu ${fmtD(asOf)}, hôm nay ${fmtD(today)}).`
        + `\n   Dán bản Dulieu.xlsx mới vào Google Sheet rồi chạy lại workflow.` : '')
    + (outsiders.length ? `\n\n⚠️ ${outsiders.length} hồ sơ tồn có mã GĐV ngoài danh sách (xem _NGOAI-DANH-SACH.txt)` : '')
    + (ccErr ? `\n\n⚠️ ${ccErr} — các tin nhắn sáng nay không có mục nhắc trình HỦY.` : '')
    + '\n';
  fs.writeFileSync(path.join(OUT_DIR, '_TONG-HOP.txt'), head, 'utf8');

  console.error('\n' + head);
  console.error(`✓ Đã ghi ${codes.length} bản riêng + _TAT-CA.txt + _TONG-HOP.txt vào ${OUT_DIR}`);
  if (!QUIET) process.stdout.write(parts.join('\n' + '─'.repeat(46) + '\n\n'));
})().catch(e => {
  console.error('\n✖ KHÔNG SINH ĐƯỢC BẢN TÓM TẮT: ' + ((e && e.message) || e));
  if (e && e.stack) console.error(e.stack.split('\n').slice(1, 4).join('\n'));
  process.exit(1);
});
