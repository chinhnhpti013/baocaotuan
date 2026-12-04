# Mã hoá dữ liệu báo cáo — mật khẩu là khoá giải mã

> ## ⛔ HẾT HIỆU LỰC TỪ 04/12/2026 — tài liệu này là GHI CHÉP LỊCH SỬ
>
> Cơ chế mô tả dưới đây **đã gỡ khỏi `index.html`** ngày 04/12/2026 theo quyết định của
> người dùng: báo cáo nay lấy dữ liệu từ bản **CSV "Xuất bản lên web"** của Google Sheet
> và **không còn màn đăng nhập**. Gói `data/Dulieu.enc` cũng đã `git rm`.
>
> Đổi lại: **dữ liệu hồ sơ kèm cột `Tên chủ xe` nay công khai** với bất kỳ ai có liên kết.
> Chi tiết đánh đổi và những điều không được làm (đừng thêm lại màn đăng nhập giả) ghi ở
> mục **"Nguồn dữ liệu khi chạy thật"** trong `CLAUDE.md`.
>
> Giữ tài liệu này vì nó là đặc tả đầy đủ của cơ chế mã hoá: nếu sau này cần đóng dữ liệu
> lại thì đọc đây, còn **mã nguồn lấy từ commit trước 04/12/2026** (`encPack`/`encOpen`/
> `ptiUnlock`, hộp "Đóng gói dữ liệu" ở tab Tiện ích) — đừng dựng lại bằng trí nhớ.

> Áp dụng từ **01/12/2026** đến **04/12/2026**. Thay cho cơ chế đăng nhập cũ (so chuỗi trong mã nguồn).

## 1. Vì sao phải đổi

Bản cũ có **hai lỗ hổng**, lỗ hổng thứ hai mới là lỗ hổng thật:

| | Vấn đề | Hậu quả |
|---|---|---|
| 1 | Mật khẩu ghi nguyên văn trong `index.html` (hằng `USERS`), kiểm tra bằng so chuỗi rồi đặt cờ `sessionStorage.pti_auth='1'` | Ai xem mã nguồn cũng thấy mật khẩu; gõ 1 dòng trong Console là vào thẳng |
| 2 | **Google Sheet đang ở chế độ "Xuất bản lên web"** và URL nằm trong mã nguồn công khai | Tải được **toàn bộ hồ sơ mà không cần mật khẩu** |

Lỗ hổng 2 đã đo thật ngày 01/12/2026 — không đăng nhập, không cookie:

```
GET .../pub?gid=101924388&single=true&output=csv
→ HTTP 200 · 1.695.876 bytes · 2.385 dòng
  STT, Phòng thụ lý, GĐV thụ lý, Số HSBT, Biển số xe, Tên chủ xe, ...
```

Vì vậy **mã hoá mật khẩu thôi là chưa đủ**: phải đồng thời dừng xuất bản Sheet (mục 5).

## 2. Mô hình hiện tại

```
Dulieu.xlsx (máy)  ──[hộp Đóng gói, chạy trong trình duyệt]──▶  data/Dulieu.enc  ──▶ commit
                                                                       │
người xem nhập mật khẩu ──▶ PBKDF2 ──▶ khoá AES ──▶ giải mã ──▶ dashboard
```

- **Không có mật khẩu, hash hay cờ "đã đăng nhập" nào trong mã nguồn.** Vào được hay không = giải mã được gói hay không.
- Sai mật khẩu → thẻ xác thực GCM không khớp → `decrypt()` ném lỗi. Không có nhánh nào đi tiếp, nên **không có gì để lách trong Console**.
- Khoá dẫn xuất từ **cả tài khoản lẫn mật khẩu**: `user.trim().toLowerCase() + "\0" + pass`. Đổi cách ghép chuỗi này thì mọi gói cũ không mở được nữa.
- Khoá chỉ nằm trong RAM (`CryptoKey` không trích xuất được), **không ghi vào localStorage/sessionStorage** — trang có nạp script từ CDN (Chart.js, SheetJS, Firebase) nên mọi thứ trong storage phải coi như đọc được. Đổi lại: **tải lại trang là phải nhập mật khẩu lần nữa** — cố ý.

### Thông số

| | |
|---|---|
| Dẫn xuất khoá | PBKDF2-HMAC-SHA256, **1.200.000 vòng**, salt ngẫu nhiên 16 byte/gói |
| Mã hoá | AES-256-GCM, IV ngẫu nhiên 12 byte/gói, thẻ xác thực 16 byte |
| Nén | gzip trước khi mã hoá (`CompressionStream`) |
| Thư viện | **Không có** — WebCrypto sẵn trong trình duyệt |

### Định dạng `data/Dulieu.enc`

| Vị trí | Dài | Nội dung |
|---|---|---|
| 0 | 8 | nhãn ASCII `PTIENC01` |
| 8 | 1 | phiên bản (`1`) |
| 9 | 1 | cờ gzip (`1` = có nén) |
| 10 | 4 | số vòng PBKDF2 (uint32 LE) — **đọc từ gói**, nên gói cũ vẫn mở được sau khi đổi `ENC_ITER` |
| 14 | 16 | salt |
| 30 | 12 | IV |
| 42 | … | ciphertext + thẻ GCM |

Phần rõ là JSON: `{v, packed, srcName, fileDate, main, sheets:{<tên sheet>:[dòng…]}, tlbt?, tlbtCols?, kenh?}`. Mảng `sheets[main]` giữ **đúng** hình dạng mà `XLSX.utils.sheet_to_json(ws,{defval:''})` tạo ra, nên mở gói xong là render được ngay, không hàm báo cáo nào phải sửa.

## 3. Cập nhật dữ liệu hằng tuần

1. Làm `Dulieu.xlsx` hoàn thiện trên máy.
2. Mở dashboard → đăng nhập → **📤 Tải file từ máy** (nút trên thanh tiêu đề) → chọn file.
3. Vào **Tiện ích → 🔐 Đóng gói dữ liệu mã hoá** → nhập tài khoản + mật khẩu → **Tạo gói mã hoá**. Trình duyệt tải về `Dulieu.enc`.
4. Chép file vào `data/Dulieu.enc` của repo → commit → push lên `main`.

Lần đầu chưa có gói: màn đăng nhập sẽ tự chuyển sang màn chọn nguồn kèm ghi chú vàng — nạp xlsx rồi làm tiếp từ bước 3.

### Hai sheet doanh thu

`ty-le-bt` và `DoanhthuKenh` **không có** trong `Dulieu.xlsx` (file này chỉ có `xcg05` + `Sheet1`). Muốn giữ cột *Doanh thu* và *TLBT* của khối **Đợt 3**, tải **cả Google Sheet** về dạng `.xlsx` (*Tệp ▸ Tải xuống ▸ Microsoft Excel*, ra đủ 3 sheet) rồi đóng gói file đó. Hộp đóng gói **tự báo** đã kèm sheet nào.

Không kèm cũng không sao: cửa kiểm soát `kenhRevCheck()` sẽ để trống cột doanh thu/TLBT kèm ghi chú, phần hồ sơ vẫn đủ.

## 4. Đổi mật khẩu

Đóng gói lại với mật khẩu mới rồi commit — **không có đường nào khác**, vì mật khẩu chính là khoá. Mở gói hiện tại bằng mật khẩu cũ rồi vào hộp đóng gói nhập mật khẩu mới là đủ (không cần nạp lại xlsx: sheet phụ trong gói được giữ nguyên).

Nên đổi khi có người chuyển công tác.

## 5. ⚠ Bước bắt buộc — DỪNG XUẤT BẢN GOOGLE SHEET

Chừng nào Sheet còn xuất bản, **mã hoá không có tác dụng gì**: bản CSV vẫn tải được mà không cần mật khẩu (mục 1).

*Google Sheet ▸ Tệp ▸ Chia sẻ ▸ Xuất bản lên web ▸ **Nội dung đã xuất bản** ▸ Dừng xuất bản.*

Trellix trên máy cơ quan chặn Drive thì làm từ máy/điện thoại khác. Sau khi dừng:
- Đường "Tải từ Google Drive" ở màn chọn nguồn sẽ hỏng — **đúng ý đồ**.
- `GDRIVE_*` còn trong mã nguồn chỉ là ID, Sheet đã riêng tư nên vô hại.

## 6. Mã hoá này **không** làm được gì

Phải nói rõ, đừng trông cậy quá mức:

1. **Ai có mật khẩu là đọc được tất cả** và có thể chuyển tiếp. Mã hoá chỉ chặn người *không* có mật khẩu.
2. **Gói nằm trên repo công khai → dò mật khẩu offline không giới hạn.** Kẻ tấn công tải `Dulieu.enc` về rồi thử không cần mạng, không ai phát hiện. An toàn nằm ở **độ mạnh mật khẩu**, không nằm ở đoạn mã. Hộp đóng gói vì vậy bắt mật khẩu ≥ 12 ký tự, không trùng tên tài khoản, không toàn chữ số.
3. **Mật khẩu cũ đã lộ vĩnh viễn** — còn trong lịch sử git công khai, không xoá được. Mật khẩu mới phải khác hẳn.
4. Trang vẫn là trang tĩnh: dữ liệu được giải mã **trên máy người xem**, mở DevTools là thấy.
5. Muốn repo không chứa dữ liệu dù đã mã hoá thì phải chuyển sang máy chủ có xác thực thật — ngoài phạm vi của dashboard tĩnh này.

## 7. Số đo thật (01/12/2026)

PBKDF2 trên máy đang dùng (Node 24, WebCrypto gốc, trung bình 3 lần):

| Số vòng | Thời gian |
|---|---|
| 100.000 | 15 ms |
| 310.000 | 39 ms |
| 600.000 | 76 ms |
| **1.200.000** (đang dùng) | **~150 ms** |
| 1.000.000 | 126 ms |

Vòng đời gói với dữ liệu thật (2.204 hồ sơ, Chrome headless):

| | |
|---|---|
| JSON thô | 3.557,3 KB |
| Gói `.enc` | **427,8 KB** (gzip 8,3:1) |
| Giải mã → so từng dòng | **2.204 → 2.204, khớp hoàn toàn** |
| Sai mật khẩu / sai tài khoản | đều bị chặn (`wrongPass`) |
| Sửa 1 byte trong gói | GCM phát hiện, không giải mã |
| Sau `ptiUnlock` | dashboard hiện, 23 bảng vẽ đủ, **0 lỗi JS** |
| Chưa có gói (HTTP 404) | rơi đúng về màn chọn nguồn |
| `localStorage` sau khi chạy | chỉ còn khoá của Firebase — **không còn dữ liệu hồ sơ** |
