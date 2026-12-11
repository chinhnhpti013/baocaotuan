/* tools/morning/fetch-sheet.js — đọc CSV "Xuất bản lên web" của Google Sheet.
 *
 * Dùng chính đường mà index.html đang dùng (xem CLAUDE.md, mục "Nguồn dữ liệu khi
 * chạy thật"): /pub?gid=…&single=true&output=csv.
 * ⚠ KHÔNG dùng gviz: nó đoán kiểu cột rồi trả null cho ô chữ — mất 99% ô tiền.
 * ⚠ KHÔNG dùng /export?format=csv trong trình duyệt (thiếu CORS), nhưng ở Node thì
 *   không có CORS; vẫn để /pub cho giống dashboard, một nguồn một cách đọc.
 */
'use strict';

/* Tách CSV theo RFC 4180 — tự viết để script không cần cài gói ngoài.
   Giữ MỌI ô ở dạng chuỗi gốc: numStr/parseDate của index.html tự hiểu "2.335.000"
   và "24/09/2026". Đưa qua một thư viện nào đó là lại gặp cái bẫy đổi ngày kiểu Mỹ. */
function parseCSV(text) {
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  const rows = [];
  let row = [], cur = '', inQuote = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuote) {
      if (c === '"') {
        if (text[i + 1] === '"') { cur += '"'; i++; }
        else inQuote = false;
      } else cur += c;
      continue;
    }
    if (c === '"') inQuote = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\r') { /* bỏ, \n kế tiếp mới xuống dòng */ }
    else if (c === '\n') { row.push(cur); cur = ''; rows.push(row); row = []; }
    else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

/* Mảng 2 chiều → mảng object, dò hàng header theo một ô mốc.
   Dò thay vì giả định hàng 1: bản xuất của hệ thống có lúc chèn 4–5 dòng tiêu đề
   phía trên (đã gặp với bản 10/2026, header nằm ở dòng 6). */
function aoaToRecords(aoa, markers, maxScan = 12) {
  if (!aoa || !aoa.length) return { records: [], header: [] };
  const up = s => String(s == null ? '' : s).trim().toUpperCase();
  let hi = 0;
  for (let i = 0; i < Math.min(aoa.length, maxScan); i++) {
    const cells = (aoa[i] || []).map(up);
    if (markers.some(m => cells.indexOf(up(m)) >= 0)) { hi = i; break; }
  }
  const header = (aoa[hi] || []).map(x => String(x == null ? '' : x).trim());
  const records = aoa.slice(hi + 1)
    .map(r => {
      const o = {};
      header.forEach((k, i) => { if (k) o[k] = (r && r[i] !== undefined) ? r[i] : ''; });
      return o;
    })
    .filter(o => Object.values(o).some(v => String(v == null ? '' : v).trim() !== ''));
  return { records, header };
}

function pubCsvUrl(pubId, gid) {
  return 'https://docs.google.com/spreadsheets/d/e/' + pubId +
    '/pub?gid=' + gid + '&single=true&output=csv&_=' + Date.now();
}

/* Tải 1 sheet. Thử lại 3 lần: Google đôi khi trả 429/5xx khi nhiều máy cùng gọi,
   và một lần trượt là cả bản tóm tắt sáng hôm đó không có. */
async function fetchSheetCSV(pubId, gid, { label = 'sheet', tries = 3, timeoutMs = 30000 } = {}) {
  let lastErr;
  for (let attempt = 1; attempt <= tries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(pubCsvUrl(pubId, gid), {
        signal: ctrl.signal,
        headers: { 'Cache-Control': 'no-cache' }
      });
      if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + res.statusText);
      const text = await res.text();
      if (/^\s*</.test(text)) {
        throw new Error('Trả về HTML, không phải CSV — sheet có thể đã dừng xuất bản lên web');
      }
      clearTimeout(timer);
      return { text, bytes: Buffer.byteLength(text, 'utf8'), attempt };
    } catch (e) {
      clearTimeout(timer);
      lastErr = e;
      const msg = e && e.name === 'AbortError' ? 'quá ' + (timeoutMs / 1000) + ' giây' : (e.message || String(e));
      console.error(`[${label}] lần ${attempt}/${tries} lỗi: ${msg}`);
      if (attempt < tries) await new Promise(r => setTimeout(r, attempt * 2500));
    }
  }
  throw new Error(`Không đọc được ${label}: ${(lastErr && lastErr.message) || lastErr}`);
}

module.exports = { parseCSV, aoaToRecords, pubCsvUrl, fetchSheetCSV };
