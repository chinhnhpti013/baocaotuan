# tools/morning/ — Tóm tắt hồ sơ tồn mỗi sáng cho từng GĐV

Sinh **một bản riêng cho mỗi Giám định viên**, dạng text thuần để **copy dán vào
nhóm Zalo GĐV**. Chạy tự động bằng GitHub Actions lúc **08:00 giờ Việt Nam, thứ Hai → thứ Sáu**.

```bash
node tools/morning/tomtat-ton-sang.js            # chạy tay, in bản gộp ra màn hình
node tools/morning/tomtat-ton-sang.js --quiet    # chỉ ghi file, không in
node tools/morning/tomtat-ton-sang.js --max 20   # liệt kê 20 hồ sơ mỗi phần (mặc định 10)
node tools/morning/tomtat-ton-sang.js --out D:/tmp/zalo
node tools/morning/extract-core.js               # chỉ tự kiểm lớp trích logic
```

Không cần cài gói ngoài (Node ≥ 18, dùng `fetch` có sẵn).

## Gửi qua Zalo Bot

Workflow tự gửi vào **nhóm Zalo GĐV** nếu đã cấu hình secret; chưa cấu hình thì chỉ dựng
nội dung để dán tay (xem mục dưới).

```bash
node tools/morning/zalo-chat-ids.js              # lấy chat_id (chạy ở máy, không chạy trên Actions)
node tools/morning/gui-zalo.js --dry-run         # xem sẽ gửi gì, không gọi mạng
node tools/morning/gui-zalo.js                   # gửi thật
node tools/morning/gui-zalo.js --only HUONGNV    # chỉ một người
```

### Cài một lần

1. **Tạo bot**: trong Zalo, mở OA **“Zalo Bot Manager”** → *Tạo Bot*. Zalo gửi lại
   **Bot Token** dạng `12345689:abc-xyz` bằng tin nhắn. Token không hết hạn tới khi bạn reset.
2. **Cho bot “biết” nơi cần gửi** — ⚠️ bot **không gửi được** tới người/nhóm chưa từng tương tác:
   - *Gửi vào nhóm*: thêm bot vào nhóm GĐV, rồi nhắn trong nhóm một tin có **@tên-bot**.
   - *Gửi riêng 1-1*: mỗi GĐV mở chat với bot và nhắn một tin bất kỳ.
3. **Lấy chat_id**: `set ZALO_BOT_TOKEN=…` rồi `node tools/morning/zalo-chat-ids.js`.
   Chạy **ngay sau** khi nhắn — `getUpdates` chỉ trả tin chưa đọc và giữ trong thời gian ngắn.
4. **Dán vào GitHub**: *Settings ▸ Secrets and variables ▸ Actions ▸ New repository secret*.

| Secret | Bắt buộc | Nội dung |
|---|---|---|
| `ZALO_BOT_TOKEN` | ✔ | Token bot. Thiếu nó → bước gửi tự bỏ qua, workflow vẫn xanh |
| `ZALO_GROUP_CHAT_ID` | một trong hai | `chat_id` nhóm GĐV → gửi cả 7 bản vào nhóm |
| `ZALO_CHAT_IDS` | một trong hai | Gửi riêng 1-1: `TUNGHX=abc,HUONGNV=xyz` hoặc JSON |
| `ZALO_SEND_SUMMARY` *(variable)* | – | `1` để gửi thêm bảng tổng hợp nhanh trước 7 bản |

Đặt cả `ZALO_GROUP_CHAT_ID` và `ZALO_CHAT_IDS` thì gửi **cả hai đường**.

### Cạm bẫy của Zalo Bot API

- ⚠️ **`text` tối đa 2000 ký tự.** Bản của HUONGNV đã ~2.420 ký tự nên `splitForZalo()` tự
  chia theo **ranh giới dòng** (không cắt ngang một hồ sơ), gắn nhãn `[1/2] còn tiếp…` và
  nhắc lại tiêu đề ở phần sau — trong nhóm 7 người, một tin mở đầu bằng `[2/2] 4) 14A-725.90…`
  thì không ai biết là hồ sơ của ai. Đã kiểm: ghép 2 phần lại đủ **53/53 dòng**, không mất dòng.
- ✅ **Gửi vào nhóm CHẠY ĐƯỢC** (đo thật 11/12/2026) — mặc dù trang chính thức về nhóm chat vẫn
  ghi *"Tính năng đang trong giai đoạn thử nghiệm nội bộ, sẽ được ra mắt trong thời gian tới."*
  **Câu đó đã lỗi thời, đừng tin nó mà bỏ đường nhóm.** Cách lấy `chat_id` nhóm: thêm bot vào
  nhóm → **nhắn một tin có `@tên-bot`** → chạy `zalo-chat-ids.js` **ngay**. Không cần mục
  *Mời Bot vào nhóm* trong Bot Creator, cũng không cần là trưởng nhóm. `chat_id` của nhóm mở
  đầu bằng **`zgr-`**. Trong nhóm bot chỉ **nhận** tin khi có `@tên-bot` hoặc khi ai đó
  *Trả lời (Quote)* tin của bot — việc **gửi** không bị ảnh hưởng.
- ⚠️ **`getUpdates` trả rỗng KHÔNG có nghĩa tính năng chưa mở** — chỉ nghĩa là không có update
  đang chờ (bot chưa ở trong nhóm, chưa ai `@` nó, hoặc một lượt gọi khác đã tiêu thụ update).
  Lần đo đầu cùng ngày tôi đã kết luận sai vì lý do này.
- ⚠️ Mỗi lần gửi **tính vào hạn mức tin nhắn hàng tháng của bot**; Zalo không công bố con số.
  Mỗi sáng tốn **9 tin** cho đường nhóm (1 bảng tổng hợp + 7 bản GĐV, trong đó HUONGNV chia 2).
  Script nghỉ 1,2 giây giữa 2 tin (rate limit không được công bố — đừng dồn).
- ⚠️ `getUpdates` **không dùng được khi bot đã đặt webhook** → phải `deleteWebhook` trước.
- ⚠️ Script **không in token và không in đầy đủ `chat_id`** ra log (chỉ 4 ký tự cuối): log
  Actions của repo công khai ai cũng đọc được.
- Tài liệu API: <https://docs.zaloplatforms.com/docs/BOT/apis/sendMessage> ·
  <https://docs.zaloplatforms.com/docs/BOT/create_bot>

## Lấy kết quả ở đâu

Workflow **không commit** kết quả vào repo. Mỗi sáng vào
`https://github.com/chinhnhpti013/baocaotuan/actions` → mở lần chạy mới nhất:

1. **Job Summary** hiện ngay bảng tổng hợp + 7 khối gập theo từng GĐV. Bấm mở khối,
   bấm nút copy ở góc khối mã, dán vào Zalo cho đúng người. Đây là đường dùng hằng ngày.
2. **Artifact `tomtat-ton-<số>`** — tải về nếu muốn file `.txt` (giữ 14 ngày).

Chạy ngay không chờ tới sáng: tab Actions → *Tóm tắt hồ sơ tồn mỗi sáng* → **Run workflow**.

## File sinh ra trong `out/` (đã .gitignore)

| File | Nội dung |
|---|---|
| `TUNGHX.txt` … `SONTT.txt` | Tin nhắn riêng của từng GĐV — thứ để dán vào Zalo |
| `_TAT-CA.txt` | 7 bản nối liền, cách nhau bằng vạch ngang |
| `_TONG-HOP.txt` | Bảng tổng để nhìn nhanh + các cảnh báo. **Không phải tin gửi nhóm** |
| `_NGOAI-DANH-SACH.txt` | Chỉ sinh ra khi có hồ sơ tồn mang mã GĐV ngoài 7 người (hoặc ô GĐV trống) |

`gui-zalo.js` gửi **7 bản riêng** (và `_TONG-HOP.txt` nếu bật `ZALO_SEND_SUMMARY`);
`_TAT-CA.txt` chỉ để dán tay, không gửi qua bot.

Mỗi tin gồm: số tồn + 4 dải ngày tồn · hồ sơ đang dừng ở bước nào kèm **việc phải làm
tiếp** · danh sách **tồn ≥ 90 ngày** (không có thì lấy > 45 ngày) · hồ sơ **đứng yên
> 30 ngày không chuyển bước** · xe **Callcenter phải trình HỦY** (quá 15 ngày).

## Vì sao có `extract-core.js`

Số trong tin nhắn phải khớp **đúng** số trên dashboard. Thay vì sao y các hàm, script
**cắt thẳng từ `index.html`** rồi chạy trong `vm`: `numStr`, `parseTon`, `isResolved`,
`parseDate`, `gdvKey`, `dayGap`, `dataAsOf`, `lastStage`, `normPlateLabel`, `_ccAoaToRecs`
cùng các hằng `GDV_NAMES`, `STAGE_FLOW`, `STAGE_NEXT`, `CC_COL`, `GDRIVE_*`.

Cắt theo **tên hàm + cân bằng ngoặc** (không theo số dòng như `kb-env.js`). Sau khi cắt,
`assertCore()` chạy 20 phép thử — mỗi phép là một ca đã ghi trong `CLAUDE.md`
(`numStr('2.335.000')`, `parseTon('0') === null`, `parseDate('24/09/2026')`,
`normPlateLabel('14K17055')`…). **Cắt sai thì workflow đỏ và không có tin nào được sinh ra** —
thà không có báo cáo còn hơn có báo cáo sai số.

Đổi tên hoặc đổi quy ước các hàm đó trong `index.html` → chạy `node tools/morning/extract-core.js`
để biết ngay còn khớp hay không.

## Cạm bẫy đã gặp

- ⚠️ **Mốc dữ liệu là `dataAsOf(rows)`, không phải hôm nay** (giống dashboard): Google Sheet
  do người dùng dán tay nên hay chậm vài ngày. Lệch hơn **3 ngày** thì mỗi tin tự in thêm
  dòng *"Google Sheet chưa được cập nhật N ngày"* — không có dòng đó, GĐV nhận lại y nguyên
  số của hôm trước mà tưởng là số mới. (Đo 11/12/2026: sheet mới có số liệu đến 03/12.)
- ⚠️ **Riêng mục Callcenter đếm theo HÔM NAY**, vì đó là việc đang chờ làm. Workflow đặt
  `TZ: Asia/Ho_Chi_Minh` để "hôm nay" không lệch sang ngày UTC.
- ⚠️ **Ô lỗi công thức lọt qua CSV**: `#ERROR!`, `#N/A`… ở cột tên gara. `cleanCell()` lọc bỏ,
  nếu không tin nhắn in ra *"Gara: #ERROR!"*.
- ⚠️ **Mất sheet `Ton Callcenter` vẫn gửi được**: chỉ bỏ mục nhắc trình HỦY và ghi cảnh báo
  ở `_TONG-HOP.txt`. Mất sheet hồ sơ thì dừng hẳn (exit 1) — GitHub gửi email báo job đỏ.
- ⚠️ **GitHub tự tắt workflow theo lịch sau 60 ngày repo không có hoạt động nào.** Repo này
  được commit thường xuyên nên ít gặp; nếu sáng nào không thấy lần chạy mới, vào tab Actions
  bấm *Enable workflow*.
- ⚠️ Cron của GitHub **chạy trễ 5–20 phút** khi hệ thống tải cao — không phải lỗi cấu hình.
- ⚠️ Không đọc qua **gviz**: nó đoán kiểu cột rồi trả `null` cho ô chữ. Xem `CLAUDE.md`,
  mục *"Vì sao không chỉ dùng gviz"*.
