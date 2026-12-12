# Tải 5 file kết xuất lên Google Sheet "Dulieu" — cách cài một lần

Nút **⬆️ Tải dữ liệu lên Google Sheet** nằm ở tab **🧰 Tiện ích** của dashboard. Trang web tĩnh
không có quyền ghi vào Google Sheet, nên phải có một **Apps Script Web App** gắn sẵn trong file
Dulieu làm cửa nhận. Cài một lần, sau đó chỉ việc chọn file và bấm tải lên.

## 1. Dán mã vào file Dulieu

1. Mở file Dulieu trên Google Sheet
   (`https://docs.google.com/spreadsheets/d/1KqAQmNh9W-C8MsbWuYrywnNouGC4t2ISwRMa7oYH4_0/edit`).
2. **Tiện ích mở rộng → Apps Script**.
3. Xoá hết nội dung `Code.gs` đang có, dán toàn bộ [`Code.gs`](Code.gs) trong thư mục này vào.
4. Sửa dòng `const TOKEN = '…'` thành một chuỗi riêng chỉ mình biết
   (ví dụ `qn013-upload-7Kx92m`). **Ghi nhớ chuỗi này**, bước 3 phải dán lại đúng nó.
5. 💾 Lưu.

## 2. Triển khai dạng Web App

1. Trong Apps Script: **Triển khai → Tạo bản triển khai mới → loại: Ứng dụng web**.
2. *Thực thi với tư cách*: **Tôi** · *Ai có quyền truy cập*: **Bất kỳ ai**.
3. **Triển khai** → cấp quyền (chọn tài khoản → *Nâng cao* → *Chuyển đến … (không an toàn)* →
   *Cho phép*). Đây là script do chính bạn viết nên cảnh báo đó là bình thường.
4. Chép **URL ứng dụng web** (dạng `https://script.google.com/macros/s/AKfy…/exec`).

> *Ai có quyền truy cập = Bất kỳ ai* là bắt buộc để trình duyệt gửi được dữ liệu lên; vì vậy
> `TOKEN` là lớp chặn duy nhất — đừng để lộ URL kèm token. Mỗi lần sửa `Code.gs` phải
> **Triển khai → Quản lý bản triển khai → ✏️ → Phiên bản: Mới → Triển khai**, nếu không URL cũ
> vẫn chạy mã cũ.

## 3. Khai báo ở dashboard

Mở dashboard → **🧰 Tiện ích** → mở khối **⬆️ Tải dữ liệu lên Google Sheet** → dán **URL /exec**
và **Mã bảo vệ (token)** → **Lưu cấu hình** → **Kiểm tra kết nối** (phải hiện tên file và danh
sách sheet).

URL + token **chỉ lưu trong localStorage của máy đó** (`pti_gs_upload`), không nằm trong mã nguồn
GitHub. Máy nào cần tải lên thì khai báo lại một lần trên máy đó.

## 4. Mỗi lần có dữ liệu mới

Chọn file vào đúng ô rồi bấm **Bắt đầu tải lên**:

| File kết xuất | Sheet đích | Cách ghi |
|---|---|---|
| `cgq.xlsx` | `XCG05_HSBT` | xoá sạch sheet rồi ghi mới |
| `dgq.xlsx` | `XCG05_HSBT` | **nối tiếp** ngay sau phần của `cgq.xlsx` — bỏ hàng tiêu đề, các cột ghi **nguyên thứ tự từ trái sang phải** |
| `call.xlsx` | `Ton Callcenter` | xoá sạch sheet rồi ghi mới |
| `dtk.xlsx` | `DoanhthuKenh` | xoá sạch sheet rồi ghi mới |
| `tlbt.xlsx` | `ty-le-bt` | xoá sạch sheet rồi ghi mới |

Không chọn file nào thì sheet tương ứng **không bị chạm tới**. Có thể tải lại riêng một file.

## Những điều cần biết

- **Hàng tiêu đề phải nằm ở dòng 1.** File kết xuất của hệ thống PTI có thể có 1–4 dòng tiêu đề
  trang phía trên; dashboard **tự dò hàng tiêu đề thật** (hàng chứa `Số HSBT`, `STT`/`Biển số xe`,
  `KENH_TONG`…) và **bỏ các dòng phía trên** trước khi gửi, vì `index.html` đọc sheet
  `XCG05_HSBT`/`DoanhthuKenh` với tiêu đề ở dòng 1.
- **`dgq.xlsx` nối theo vị trí cột**, không dò theo tên cột. Nếu số cột của `dgq.xlsx` khác phần đã
  ghi từ `cgq.xlsx` thì ô log báo cảnh báo nhưng **vẫn ghi** — khi đó kiểm lại sheet.
- **Mọi ô ghi ở định dạng văn bản** để giữ nguyên chuỗi gốc (`Số ID Call` 14 chữ số,
  `"2.335.000"`, `"11/09/2026"`). Đúng với cách `index.html` đọc bản CSV xuất bản.
- Bản **CSV *Xuất bản lên web*** tự cập nhật theo sheet, **không phải xuất bản lại**, nhưng Google
  có thể trả bản cũ trong **vài phút**. Mở lại dashboard sau đó nếu còn thấy số cũ.
- Dữ liệu đi **trực tiếp từ trình duyệt lên Google**, không qua máy chủ trung gian nào.
- ⚠️ Máy cơ quan có Trellix **chặn liên kết Google** → nút này không chạy được ở đó; làm ở máy
  ngoài, hoặc giữ cách cũ (sửa tay trên Google Sheet).
