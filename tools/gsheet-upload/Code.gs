/***************************************************************************************
 *  NHẬN DỮ LIỆU TỪ DASHBOARD → GHI VÀO FILE "Dulieu" TRÊN GOOGLE SHEET
 *  --------------------------------------------------------------------
 *  Đây là Apps Script GẮN VÀO chính file Dulieu (Tiện ích mở rộng → Apps Script),
 *  triển khai dạng Web App. Dashboard (tab 🧰 Tiện ích → "Tải dữ liệu lên Google
 *  Sheet") đọc 5 file .xlsx ngay trên máy, rồi POST từng khối dòng tới đây.
 *
 *  Hướng dẫn triển khai: xem README.md cùng thư mục.
 *
 *  ⚠ BẮT BUỘC đổi TOKEN dưới đây thành một chuỗi riêng (chỉ bạn biết) rồi dán đúng
 *    chuỗi đó vào ô "Mã bảo vệ" ở dashboard. Web App phải mở cho "Bất kỳ ai" mới
 *    nhận được dữ liệu từ trình duyệt, nên TOKEN là lớp chặn duy nhất.
 ***************************************************************************************/

const TOKEN = 'DOI-CHUOI-NAY-THANH-MA-RIENG-CUA-BAN';

/* Chỉ cho phép ghi vào đúng 4 sheet của báo cáo — tránh ghi nhầm sang sheet khác */
const ALLOW_SHEETS = ['XCG05_HSBT', 'Ton Callcenter', 'DoanhthuKenh', 'ty-le-bt'];

function doPost(e) {
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (String(req.token || '') !== TOKEN) return _out({ ok: false, err: 'Sai mã bảo vệ (token).' });
    switch (req.action) {
      case 'ping':   return _out({ ok: true, file: SpreadsheetApp.getActive().getName(), sheets: _names() });
      case 'header': return _out({ ok: true, header: _headerOf(_sheet(req.sheet), req.keys || []) });
      case 'write':  return _out(_write(req));
      default:       return _out({ ok: false, err: 'Không hiểu action: ' + req.action });
    }
  } catch (err) {
    return _out({ ok: false, err: String((err && err.message) || err) });
  }
}

/* Mở /exec bằng trình duyệt để kiểm tra nhanh là đã triển khai đúng */
function doGet() {
  return _out({ ok: true, msg: 'Web App đang chạy. Dashboard gửi dữ liệu bằng POST.', sheets: _names() });
}

function _out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function _names() {
  return SpreadsheetApp.getActive().getSheets().map(function (s) { return s.getName(); });
}

function _sheet(name) {
  const want = String(name || '').trim().toLowerCase();
  if (!ALLOW_SHEETS.some(function (s) { return s.toLowerCase() === want; }))
    throw new Error('Sheet không nằm trong danh sách cho phép: ' + name);
  const sh = SpreadsheetApp.getActive().getSheets().filter(function (s) {
    return s.getName().trim().toLowerCase() === want;
  })[0];
  if (!sh) throw new Error('File Dulieu không có sheet tên "' + name + '".');
  return sh;
}

/* Trả hàng tiêu đề đang có trên sheet — dashboard dùng để xếp lại cột của dgq.xlsx
   cho khớp cột của sheet khi chỉ tải riêng dgq.xlsx (không kèm cgq.xlsx) */
function _headerOf(sh, keys) {
  const last = Math.min(sh.getLastRow(), 12);
  if (last < 1) return [];
  const aoa = sh.getRange(1, 1, last, Math.max(sh.getLastColumn(), 1)).getDisplayValues();
  const want = (keys || []).map(function (k) { return String(k).trim().toLowerCase(); });
  for (var i = 0; i < aoa.length; i++) {
    var row = aoa[i].map(function (c) { return String(c || '').replace(/\s+/g, ' ').trim().toLowerCase(); });
    if (want.length === 0 || row.some(function (c) { return want.indexOf(c) >= 0; }))
      return aoa[i].map(function (c) { return String(c == null ? '' : c); });
  }
  return aoa[0].map(function (c) { return String(c == null ? '' : c); });
}

/* Ghi một khối dòng.
   mode = 'clear'  → XOÁ SẠCH dữ liệu cũ của sheet rồi ghi từ dòng 1 (khối đầu của mỗi file)
   mode = 'append' → ghi tiếp sau dòng cuối đang có (các khối sau, và cả dgq.xlsx)
   Mọi ô ghi ở định dạng VĂN BẢN ('@') để giữ nguyên chuỗi gốc của file kết xuất
   (số 14 chữ số "Số ID Call", "2.335.000", "11/09/2026"… không bị Sheet tự đổi kiểu). */
function _write(req) {
  const sh = _sheet(req.sheet);
  const rows = req.rows || [];
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return { ok: false, err: 'Đang có phiên tải khác chạy, thử lại sau ít phút.' };
  try {
    if (req.mode === 'clear') {
      sh.clearContents();
      SpreadsheetApp.flush();
    }
    if (!rows.length) return { ok: true, sheet: sh.getName(), written: 0, lastRow: sh.getLastRow() };

    var w = 0;
    rows.forEach(function (r) { w = Math.max(w, (r || []).length); });
    if (w < 1) return { ok: true, sheet: sh.getName(), written: 0, lastRow: sh.getLastRow() };

    const data = rows.map(function (r) {
      const o = [];
      for (var i = 0; i < w; i++) {
        var v = (r && r[i] !== undefined && r[i] !== null) ? r[i] : '';
        o.push(String(v));
      }
      return o;
    });

    const start = (req.mode === 'clear') ? 1 : sh.getLastRow() + 1;
    const need = start - 1 + data.length;
    if (sh.getMaxRows() < need) sh.insertRowsAfter(sh.getMaxRows(), need - sh.getMaxRows());
    if (sh.getMaxColumns() < w) sh.insertColumnsAfter(sh.getMaxColumns(), w - sh.getMaxColumns());

    const rg = sh.getRange(start, 1, data.length, w);
    rg.setNumberFormat('@');
    rg.setValues(data);
    SpreadsheetApp.flush();
    return { ok: true, sheet: sh.getName(), written: data.length, from: start, lastRow: sh.getLastRow() };
  } finally {
    lock.releaseLock();
  }
}
