# Dự án: Báo cáo Tiến trình Bồi thường — PTISOS Quảng Ninh

**Luôn trả lời bằng tiếng Việt.** Đơn vị: PTISOS – Văn phòng Miền Bắc – Phòng Khu vực Quảng Ninh.

> 📚 **Ghi chép chi tiết: [`docs/ghi-chep-ky-thuat.md`](docs/ghi-chep-ky-thuat.md)** — số đo thật của
> từng lần kiểm thử, lịch sử quyết định, cạm bẫy đã dẫm phải, đặc tả BC1/BC2/BC3 gốc, chi tiết
> Trợ lý GĐV / bộ đếm / Zalo Bot. File này chỉ giữ **luật phải nhớ**. Trước khi sửa một khối lớn
> (Phân tích đa chiều, engine Đợt 1–3, Trợ lý GĐV, workflow sáng), **đọc mục tương ứng trong
> ghi chép** — phần lớn lựa chọn hiện tại là cố ý và đã đo, đừng "sửa cho hợp lý" bằng trí nhớ.

| | |
|---|---|
| Repo | `https://github.com/chinhnhpti013/baocaotuan` (nhánh triển khai: `main`) |
| Trang chạy thật | `https://chinhnhpti013.github.io/baocaotuan/` (link cũ `…/xcg-dashboard/` → 404) |
| Mục đích | Dashboard HTML thuần (1 file `index.html`), chạy trong trình duyệt, không cần server |

## Cấu trúc

```
index.html              ← toàn bộ dashboard (HTML + CSS + JS)
assets/tro-ly-gdv-kb.js ← bộ tri thức Trợ lý GĐV (147 mục)
input/Dulieu.xlsx       ← dữ liệu nguồn ở máy (.gitignore)
data/                   ← TRỐNG. Không bao giờ đặt .xlsx/.csv thô ở đây
tools/                  ← script Node, không cần gói ngoài
  kb-env.js · check-kb.js · test-search.js · compare-search.js
  morning/              ← tóm tắt hồ sơ tồn mỗi sáng + gửi Zalo Bot (out/ đã .gitignore)
  gsheet-upload/        ← Apps Script Web App nhận 5 file kết xuất ghi vào Google Sheet
.github/workflows/tomtat-ton-sang.yml  ← cron 08:00 VN, T2–T6
docs/ghi-chep-ky-thuat.md  ← ghi chép chi tiết (xem trên)
docs/Quy_trinh.md · bo-dem-truy-cap.md · ma-hoa-du-lieu.md (cơ chế đã gỡ)
```

## Nguồn dữ liệu

**Chạy thật**: CSV *Xuất bản lên web* của Google Sheet, tải ngay khi mở trang.
`GDRIVE_PUB_ID` (`2PACX-…`) + 4 gid: `101924388` XCG05_HSBT · `2043055541` ty-le-bt ·
`1569610723` DoanhthuKenh · `145178034` Ton Callcenter. Lỗi → dự phòng JSONP gviz → `_driveFail()`.

**Dự phòng PHẢI GIỮ**: nạp `Dulieu.xlsx` từ máy — **card ở màn chọn nguồn** (lối vào duy nhất từ
12/12/2026; nút 📤 trên topbar đã gỡ theo yêu cầu người dùng để khỏi nhầm với khối tải lên Google
Sheet ở tab Tiện ích). Máy cơ quan có Trellix **chặn liên kết Google** → đây là đường duy nhất ở đó.
File xlsx tải cả Sheet thì `extractSideSheets()` lấy luôn 3 sheet phụ.

### Cột quan trọng

`Số HSBT` · `GĐV thụ lý`/`Mã GĐV` (đọc qua `gdvKey(r)`) · `Trạng thái hồ sơ` (14 giá trị, **chỉ để
hiển thị**) · **`Số ngày tồn`** (`=0` → đã giải quyết · `>0` → đang tồn · trống/`-`/chữ → chưa giải
quyết) · `Ngày mở HSBT` · `Mã nghiệp vụ` (`XO.1.x` TNDS, `XO.4.x` VCX) · `Tiền ước/duyệt BT` ·
`Biển số xe` · `Mã kênh tổng`/`Mã kênh bán`/`Mã điểm bán` · `Tên garage (thường gọi)` (fallback
`(ĐKKD)`) · `Tiền BT đã trả cho KH`/`cho GR` · `Tiền giảm trừ BT` + `Lý do giảm trừ BT`.

⚠️ **Mọi truy xuất dùng TÊN CỘT, không dùng chỉ số/chữ cái cột** — vị trí cột đổi giữa các lần xuất file.
⚠️ File xuất 10/2026 có **4 dòng tiêu đề trước header** → script phải dò hàng chứa `Số HSBT`.
⚠️ Giá trị `"TNDS"` ở cột tên gara (69 HS) và trạng thái (22 HS) là cách nhập của hệ thống nguồn, không phải lỗi.

### ⚠️⚠️ Định dạng số — `numStr(v)`

Sheet lúc dùng dấu **phẩy** (`"2,619,000"`), lúc dùng dấu **chấm** (`"2.335.000"`) phân nhóm nghìn.
Bản cũ chỉ bỏ dấu phẩy → tổng tiền tụt từ 21 tỷ xuống **5,1 triệu**. Nay **mọi `parseFloat` đọc dữ
liệu hồ sơ đi qua `numStr`** (gồm `parseMoney`, `parseTon`, `isResolved`, `parsePct`, `parseDThu`).

- Quy tắc: dấu cuối là **thập phân** nếu sau nó không phải đúng 3 chữ số, hoặc nó khác loại với các
  dấu trước; còn lại là phân nhóm nghìn (`49.17` → 49,17 · `40.000` → 40.000).
- ⚠️ **Chỉ lấy số ĐẦU TIÊN trong ô** — dữ liệu thật có ô `"5,000,000; 5,000,000"`, gộp cả ô thì KPI
  tổng BT nhảy lên 50.021 tỷ.
- `kenhMoney`/`kenhScale` (sheet DoanhthuKenh) **giữ cách đọc riêng**, đã đối chiếu từng ô, chạy đúng cả 2 kiểu.
- **Đừng** quay về `.replace(/,/g,'')` dù sheet có lúc trở lại dấu phẩy.

### ⚠️ Chuẩn VAT lệch nhau

`Tiền ước/duyệt BT` **chưa VAT**; `Tiền BT đã trả cho KH`/`cho GR` **đã gồm VAT** (≈ ước × 1,08).
KPI `totalDaTra` vì vậy gắn nhãn **"Đã chi trả (gồm VAT)"** và có thể lớn hơn tiền ước — không phải
lỗi cộng trùng. **Không** chia ngược 1,08 (thuế suất không đồng nhất).

### ⚠️ Vì sao không chỉ dùng gviz

gviz đoán kiểu cả cột theo số đông rồi trả `null` cho mọi ô lệch kiểu. Thực tế: mất 1.497/1.914 ô
`Tiền BT đã trả cho GR` (KPI hiện 39.340đ thay vì 15,2 tỷ); sheet DoanhthuKenh mất 1.337 ô chữ =
**99,2% doanh thu**. Vì vậy đường chính luôn là CSV xuất bản. Kèm theo:

- `XLSX.read(text,{type:'string',raw:true})` — thiếu `raw:true` thì SheetJS đổi `"11/09/2026"` thành ngày kiểu Mỹ.
- URL gviz **bắt buộc** `&headers=1`; mọi URL **bắt buộc** `&_=${Date.now()}` chống cache.
- Không dùng `/export?format=csv` (redirect 307 thiếu header CORS).
- CSV xuất bản **chỉ tải được qua http/https**, mở `file://` sẽ rơi về gviz.
- **Không thêm lại ô nhập URL/ID tuỳ chỉnh** — người dùng ghi đè file Drive giữ nguyên ID.

### ⚠️ Dữ liệu đang CÔNG KHAI — đánh đổi đã chốt 04/12/2026

Bản CSV xuất bản ai có liên kết cũng tải được, kèm cột `Tên chủ xe`; `GDRIVE_PUB_ID` +
`GDRIVE_FILE_ID` nằm dạng chữ trong `index.html` công khai.

- **Đừng** thêm lại màn đăng nhập hay cờ "đã đăng nhập" (bản đầu từng ghi thẳng cặp tài khoản/mật
  khẩu vào hằng `USERS` — gõ 1 dòng Console là vào).
- Muốn đóng dữ liệu thì phải bịt **ở Google Sheet**: *Dừng xuất bản* **VÀ** *Quyền truy cập chung =
  Bị hạn chế* — hai thiết lập khác nhau, thiếu một cái là `gviz/tq` vẫn trả đủ dữ liệu.
- Cơ chế gói mã hoá `data/Dulieu.enc` **đã gỡ hẳn** 04/12/2026; đặc tả còn ở `docs/ma-hoa-du-lieu.md`,
  mã nguồn lấy từ commit trước ngày đó.

## Cổng mật khẩu (`#gate-screen`)

Luồng mở trang: `#gate-screen` → `#loading-screen` → tải CSV → `#dashboard`.
`GATE_SALT`/`GATE_HASH`/`GATE_ITER` (PBKDF2-SHA256, 1,2 triệu vòng) — mật khẩu **không nằm dạng chữ**
trong mã. Đổi mật khẩu: Console `await gateMakeHash('mật khẩu mới')` rồi dán 2 dòng vào `index.html`.
Cờ phiên `pti_gate_ok` trong **sessionStorage**; **mật khẩu không bao giờ ghi vào storage**.

⚠️ **Đây là cổng Ở GIAO DIỆN, không phải bảo mật dữ liệu** (kiểm tra chạy trong trình duyệt, dữ liệu
CSV vẫn công khai). Người dùng đã chọn mức này sau khi được nêu rõ đánh đổi — **đừng mô tả trang là
"đã bảo mật"**, cũng **đừng gỡ cổng** vì "nó không bảo mật thật".
Mật khẩu đang dùng: `Pch&gdkvqn@013` (không ghi ở chỗ nào khác trong repo).

## Danh sách Giám định viên (`GDV_NAMES`)

TUNGHX Hoàng Xuân Tùng · TUYENLM Lương Minh Tuyến · CHINH05 Nguyễn Hồng Chinh ·
DUYNT Nguyễn Thế Duy · VIETNT05 Nguyễn Tiến Việt · HUONGNV Nguyễn Văn Hướng · SONTT Trần Thanh Sơn.

`DIABAN_MAP`: Móng Cái [VIETNT05] · Cẩm Phả [SONTT] · Đông Triều [HUONGNV] ·
Hạ Long [TUNGHX, DUYNT, TUYENLM, CHINH05].

## Năm tab (thứ tự nút tab)

| Tab | ID | Nội dung |
|---|---|---|
| 📊 Tổng quan | `tab-dashboard` | `#pane-overview` (KPI · TLBT theo nghiệp vụ · doanh thu & TLBT theo kênh · Infographic địa bàn) + `#dash-dyn` (**Phân tích đa chiều** 8 tiêu chí). `renderOverview(s)` → pane đầu, `renderDashboard(s)` → pane sau |
| 👤 Theo GĐV | `tab-gdv` | Bảng *TỔNG HỢP HỒ SƠ TỒN THEO GĐV (NV XO)* — **giữ nguyên 100%**, 4 hàng header, 18 cột, bấm số để drill-down + bảng HS phát sinh theo tháng. **Không còn biểu đồ nào** |
| ⏱️ Tiến độ & Hồ sơ tồn | `tab-tiendo` | 1 Thời gian TB 12 chặng · 2 Tồn nghẽn ở bước nào · 3 **Hồ sơ tồn CALLCENTER** · 4 Gara/Showroom · 5 Chất lượng dữ liệu |
| 🛡️ Kiểm soát rủi ro | `tab-ruiro` | 9 mục: 1 giảm trừ theo lý do · 2 giảm trừ theo GĐV · 3 tổng hợp dấu hiệu · 4 DS cần rà soát (top 100) · 5 DS có giảm trừ (top 60) · 6 tần suất theo xe · 7 KH ≥5 HS · 8 công nợ · 9 tạm ứng |
| 💡 Đề xuất cải tiến CLDV | `tab-cldv` | 4 **nhóm giải pháp**; nhóm 4 `cldvActionSection(s)` đặt ngay trước khối Kết luận. `renderCLDV(s)` |
| 🔍 Tra cứu tiến trình | `tab-search` | **Không có nút tab** — vào từ menu thả xuống (`openSearchTab()`) |
| 🧰 Tiện ích | `tab-tienich` | **Không có nút tab** — `openTienichTab()`. Mảng `UTIL_LINKS` + hộp nạp bảng tra HSBT→Id + khối **⬆️ Tải dữ liệu lên Google Sheet** |

⚠️ **Tab Kiểm soát rủi ro**: mục 3–4 chỉ nêu **dấu hiệu cần rà soát**, **không kết luận trục lợi** —
`.note-box` đầu tab **không được bỏ**. Đổi số mục phải sửa cả câu dẫn chiếu trong `riskIdeas` của
`cldvActionSection` ("mục 6–7", "mục 8") và `.note-box`.

⚠️ **Đổi thứ tự tab phải sửa đồng bộ 4 chỗ**: (1) thứ tự `<button class="tab">` · (2) thứ tự
`<div id="tab-…">` kèm `style="display:none"` · (3) CSS `.tabs .tab:nth-child(n)` (đánh số theo **vị
trí**) · (4) mảng trong `switchTab()` = `['dashboard','gdv','tiendo','ruiro','cldv','search','tienich']`
(có guard `if(p)` vì 2 pane cuối không có nút).

### Nguyên tắc tối ưu (11/2026 → 04/12/2026)

Mỗi đối tượng chỉ còn **một** bảng; biểu đồ nào lặp lại đúng nội dung bảng ngay cạnh thì **bỏ**.
Hiện còn **28 bảng · 9 biểu đồ**: Tổng quan 2 (`chart-nv-bt`, `chart-dash-money`) · Theo GĐV **0** ·
Tiến độ 1 · Rủi ro 0 · CLDV 6. **Đừng tự thêm biểu đồ mới** khi số liệu đã có trong bảng cạnh đó.
Danh sách chart/bảng đã xoá và cách khôi phục: xem ghi chép. **Khôi phục thì lấy mã từ commit cũ,
đừng dựng lại bằng trí nhớ.**

### Menu thả xuống "Xem theo: … ▾"

Lối vào chính là nút `.dash-pick` trong khối Phân tích đa chiều; bấm **lại** nút tab Tổng quan khi
đang ở tab đó cũng bật/tắt. Menu **9 mục** = 7 tiêu chí + `🔍 Tra cứu tiến trình` + `🧰 Tiện ích`
(lối vào duy nhất của 2 tab không có nút).

- ⚠️ `positionDashDD()` **luôn neo vào nút tab Tổng quan**, kể cả khi mở bằng `.dash-pick` giữa trang.
- ⚠️ Menu `position:fixed` + JS định vị (không `absolute` trong `.tabs`: ≤600px `.tabs` có
  `overflow-x:auto` sẽ cắt menu) → phải định vị lại khi `scroll`/`resize`.
- ⚠️ Listener click ngoài phải bỏ qua **cả** `.tabs .tab` **và** `.dash-pick`, nếu không cú bấm mở
  menu bubble lên và đóng ngay.
- Chọn mục là **cuộn ngay tới dữ liệu** (`scrollToBlock`), **nhảy thẳng không `behavior:'smooth'`**
  (khối vừa render lại, cuộn mượt bị cắt giữa đường) và gọi `jump()` 2 lần.
- `tlOpenSearch` của Trợ lý GĐV **fallback sang `dashTabBtn()`** vì nút tab Tra cứu không còn — đừng bỏ nhánh này.
- Nút tab mang `id="tab-btn-dashboard"`; **đừng bọc nút tab trong thẻ khác** (phá màu `nth-child`).
- Thêm tiêu chí mới: thêm vào `DASH_DIM_BTN` (nhãn menu) **và** 1 dòng biến màu `.dash-dd [data-d="…"]`.

### Phân tích đa chiều — 8 tiêu chí

`gdv` · `diaban` · `nv` · `hangxe` (top 12) · `garage` (top 12) · `trangthai` · `mucTien` · `kenh` (top 12).

- ⚠️ `computeDashGroups(data, dim, forTable)` gọi **2 lần** mỗi render; với `hangxe`/`garage` hai kết
  quả **cố ý khác nhau**: chart giữ Top 12 theo số HS, bảng liệt kê nhóm có tiền ≥ `DASH_TABLE_MIN_BT`
  (100 tr) xếp theo tiền giảm dần. **Đừng "sửa" cho giống nhau.**
- ⚠️ **Hai công thức tỷ lệ giải quyết, khác mẫu số, không được trộn**: `tyLeGQ = daGQ/tongCanGQ`
  (GĐV/Địa bàn/Nghiệp vụ/Trạng thái) · `tyLeGQVu = daGQ/total` (Hãng xe/Gara/Mức tiền).
- `MONEY_BUCKETS`: <10tr · 10–<50 · 50–<100 · ≥100tr · **Chưa có số tiền ước** (`na:true`, luôn cuối).
  `moneyBucketKey` đưa mọi giá trị **không > 0** về `MONEY_NA_KEY` **trước khi** dò khoảng.
  Bảng `mucTien` có 2 mức bình quân — `bqEst` (hàng TỔNG, trừ nhóm NA) và `bqTong` (chỉ ở chú thích).
- Nhóm gộp cuối mang cờ `isKhac`+`khacCount`; tổng các nhóm **luôn khớp tổng toàn cục** (có test bất biến).
- `normDimVal(v)`: rỗng hoặc `"-"` → `"(Không xác định)"`. Mỗi nhóm có `label` (bảng) và `short` (≤22 ký tự, chart).
- **Không đặt dòng chú thích dưới bảng** — thông tin phụ vào `<h3>`, pill `.dash-info`, hoặc `title=`.
- Bảng tự co: `fitDashCols` → `fitDashRows` → `fitDashCols`; **không có thanh cuộn ngang**
  (`overflow-x:hidden`); **không bao giờ cho bẻ giữa dãy số**. Chiều cao bảng = chiều cao `.chart-card`
  cùng hàng (`syncDashTableHeight`, cần `align-items:start`, thoát sớm khi tab `display:none`).
- ⚠️ `syncDashTableHeight()` và `fitKenhRows()` phải chạy **lại sau `document.fonts.ready`** — lần
  render đầu webfont chưa tải, đo hụt chiều cao hàng.

## Quy ước ngưỡng ngày tồn (QUAN TRỌNG)

| Bucket | Điều kiện |
|---|---|
| 1–30 | `n>=1 && n<=30` |
| 31–45 | `n>30 && n<=45` |
| 46–89 | `n>45 && n<90` |
| **≥90** | `n>=90` — dùng `>=90` **KHÔNG** phải `>90` |

Áp dụng nhất quán toàn file: `qua90` / `g90` / `b4` = `>=90`; `g45_90` = `>45 && <90`.
Trợ lý GĐV và `tools/morning/` dùng **cùng** quy ước này (`parseTon`/`isResolved`).

## Hàm helper dùng chung

`numStr(v)` (xem mục Định dạng số) · `parseDate(v)` (hàm global duy nhất — **không** tạo bản cục bộ) ·
`gdvKey(r)` · `parseTon(v)` (null nếu `n<=0`) · `parseMoney(v)` · `escH(v)` (**dùng cho mọi giá trị
lấy từ sheet khi nối vào `innerHTML`**) · `dayGap(a,b)` · `quantile` · `statsOf` ·
**`dataAsOf(data)`** (mốc "dữ liệu đến ngày" = mốc lớn nhất trong dữ liệu — **dùng thay `Date.now()`**
khi tính số ngày đứng yên) · `hsDetailList(rows)` / `hsDetailTableHTML(list)` (bảng chi tiết 15 cột).

## Engine Đợt 1 — chu kỳ theo chặng & rủi ro

Chạy trong `computeStats()`, trả qua `s.cycle` / `s.risk` (**chỉ thêm trường**, không sửa logic cũ).
Hằng: `STAGE_FLOW` (11 mốc, **không có 3 mốc CNG** vì dữ liệu chỉ 1–2 HS) · `STAGE_NEXT` ·
`CYCLE_LEGS` (12 chặng, mỗi chặng có `own`/`cls`/`short`/`sla` — `sla` là **mốc đọc nhanh do báo cáo
đặt**, không phải thời hạn quy định) · `STAT_TIP`/`statLegend()`.

- ⚠️ **Giá trị âm bị loại khỏi trung bình** (`neg`): nhiều HS giám định hiện trường trước khi mở hồ
  sơ — **đúng thực tế nghiệp vụ**. Cột "HS đo được" hiển thị thêm dòng xám `−N ngược mốc`.
  **Đừng "sửa" bằng trị tuyệt đối.**
- `bott` (KPI "Nghẽn số 1/2") **đã bỏ chặng do khách hàng** (`own-kh`).
- Tổng HS trong `flow` **luôn bằng** `tonTotal` (mỗi HS tồn chỉ thuộc 1 bước dừng).
- **Khâu phụ trách = Make / Check / Validate** theo thẩm quyền quy trình PTI (không còn "Phòng NV"/
  "Tài chính"/"GĐV"/"Gara"). Dạng `A → B` = khoảng chờ bàn giao. Hai chặng đầu giữ tên riêng
  (Khách hàng, Tiếp nhận); chặng cuối là Hệ thống tự động. Bảng đầy đủ: xem ghi chép.
  Lớp CSS cũ `.own-gdv/.own-gara/.own-nv/.own-tc` **vẫn giữ** trong CSS và `OWN_FILL` — đừng xoá khi
  chưa grep. Thêm vai trò mới phải thêm 1 dòng vào `OWN_FILL` (nếu không cột chart ra xám).
- `computeRiskStats`: giảm trừ + chia sẻ rủi ro → KPI "Tổng tiền tiết kiệm"; `flags` mức `hi/md/lo`.
  ⚠️ Ngưỡng **xe ≥4 vụ** (không phải ≥3: ≥3 trúng 334 HS, phần lớn là xe đội xe/khách tổ chức).
- ~~`gdvScorecard()`~~ **đã xoá hẳn** 04/12/2026 cùng `chart-gdv-cycle`. `s.cycle.byGdv` vẫn được tính
  và vẫn dùng ở tab CLDV nhưng **không còn chỗ hiển thị**.

### Bảng 2 tab Rủi ro — Giảm trừ theo GĐV

Dựng trong `renderRisk(s)`, **đọc thẳng `k.gdvGt`** (đã tính sẵn, đã xếp theo tiền giảm dần) — không tính lại.

- ⚠️ Mẫu số "Tỷ lệ phát hiện" là **`tongHs` = toàn bộ HS GĐV thụ lý trong kỳ** (kể cả đã thanh toán,
  đã hủy), **không phải** `tongCanGQ` của bảng tồn. Đừng đem so 2 tỷ lệ với nhau.
- ⚠️ Mẫu số "Tỷ trọng tiền" là **`ggT.tien`, không phải `k.gtSum`** (nếu không cột không cộng thành
  100% khi có mã GĐV ngoài `GDV_NAMES`); chênh lệch in ở chân bảng khi `> 0`.
- Tỷ lệ phát hiện ≥20% tô `hl-green` = **điểm cộng** (giữ được tiền cho PTI), không phải điểm trừ.
- **Không có biểu đồ** (7 dòng).

## Engine Đợt 2 — 5 báo cáo bổ sung

Gắn vào tab sẵn có, **không thêm nút tab**. Mỗi `*Section(s)` **trả về chuỗi HTML**; hàm cần chart tự
`setTimeout(...,10)` bên trong. Engine Đợt 2 **không** nằm trong `computeStats()` — tự tính từ `s.rows`.

| Báo cáo | Hàm | Vị trí |
|---|---|---|
| Gara: doanh thu + chất lượng phối hợp | `garageSection(s)` ← `computeGarageStats()` | mục 4 tab Tiến độ |
| Tần suất tổn thất theo xe / khách hàng | `repeatSection(s)` ← `computeRepeatStats()` | mục 6–7 tab Rủi ro |
| Công nợ & dòng tiền | `debtSection(s)` ← `computeDebtStats()` | mục 8–9 tab Rủi ro |
| Chất lượng dữ liệu khai báo | `dataQualitySection(s)` ← `computeDataQuality()` | mục 5 tab Tiến độ |
| ~~Dòng chảy hồ sơ theo tháng~~ | **đã bỏ 04/12/2026** (`flowSection`+`computeFlowStats` xoá hẳn) | — |

### Bốn quyết định dễ bị "sửa nhầm" — đừng đảo lại

1. **Thống kê theo tháng phải loại tháng đầu dải**: file xuất cắt theo mốc ngày nên tháng đầu có hồ
   sơ tồn chuyển sang nhưng **0 hồ sơ duyệt BT** → tính cả vào ra 93,2% (sai), loại đúng ra 102,8%.
   (Khối dùng nó đã bỏ, nhưng **cùng cái bẫy sẽ gặp lại** ở mọi thống kê theo tháng.)
2. **"Gara ảo" TNDS**: 69 HS ghi `TNDS` vào ô tên gara. **Giữ dòng trong bảng** để tổng tiền khớp báo
   cáo cũ, nhưng mang cờ `fake:true`: xám nghiêng, **không chấm điểm phối hợp**, 3 cột thời gian để
   "–", không tính vào `big`/`slowN`. **Đừng xoá dòng, cũng đừng chấm điểm nó.**
3. **Công nợ loại HS hủy và HS 0 đồng**: điều kiện thô trúng 112 HS, trừ 83 HS hủy + 19 HS tiền ước 0
   → công nợ thật 10 HS / 40 tr. Số bị loại hiện ở chân bảng.
4. **Điểm tin cậy dữ liệu chỉ tính lỗi mức bản ghi**: mục `noScore:true` vẫn hiện nhưng không trừ
   điểm — "nguyên nhân dồn vào 1 giá trị" (thói quen khai báo) và "giám định chi tiết trước khi mở
   HSBT" (hợp lệ nghiệp vụ). Có `noScore` thì điểm ra 93,8/100.

### Ngưỡng

`GQ_MIN_HS = 5` (gara dưới 5 HS không gắn nhãn đánh giá) · xe **≥2 vụ** vào bảng tần suất, khoảng
cách 2 vụ ≤15 ngày tô đỏ / 16–30 vàng · khách hàng **≥5 HS** · công nợ 3 dải tuổi `<7 · 7–29 · ≥30`
ngày tính từ Ngày duyệt BT đến `dataAsOf()`.

**Bảng 9 "Hồ sơ tạm ứng"**: *Còn phải trả* = `Tiền ước/duyệt BT − Tiền TƯ cho KH` (⚠️ **chỉ** trừ TƯ
cho KH, **không** cộng TƯ cho GR) · *Đã bồi thường* = `Tiền BT đã trả cho KH`. Hai số **bằng nhau**
nghĩa là tạm ứng đã khấu trừ, không phải khoản treo thật (cờ `a.settled` → bỏ tô đỏ).
⚠️ **Bộ lọc**: HS vừa có `Tiền BT đã trả cho KH > 0` **vừa** `Số ngày tồn = 0` thì **loại khỏi bảng**
(đã tất toán); biến `advDone` đếm số bị loại. Khối **vẫn hiện khi bảng rỗng** (đã bỏ guard) — cố ý.
Câu cũ "còn treo X tr" là **sai**, đừng khôi phục; nay in 3 số (`advCon` · thực tế còn treo · đã khấu trừ).

## Bảng 3 tab Tiến độ — Hồ sơ tồn CALLCENTER

`ccListSection()`, sheet `Ton Callcenter` (gid `145178034`); đọc `PACK_CC` nếu nạp từ xlsx, không thì
CSV xuất bản. `_ccAoaToRecs` dò hàng header (`STT`/`Biển số xe`) — dùng chung 2 đường đọc. `CC_COL`
đọc **theo tên cột**. `_refreshCCSection()` vẽ lại **riêng khối này** (`el.replaceWith`), không gọi
`renderAll()`. `CC_WARN_DAYS=15` → nền đỏ + chip **"Trình HỦY ngay"** · `CC_NEAR_DAYS=11` → cam.

Mục đích nghiệp vụ: nhắc GĐV **trình HỦY** xe nằm lâu trên danh sách Callcenter mà chưa mở được HSBT.

- ⚠️ **Mốc đếm ngày là HÔM NAY, không dùng `dataAsOf()`** — đây là danh sách việc đang chờ làm. Mốc
  được in trên tiêu đề. **Đừng "sửa cho nhất quán".**
- ⚠️ Đọc qua **CSV xuất bản, không qua gviz** (`Số ID Call` 14 chữ số, `Ngày tiếp nhận` là chữ).
- Dòng thiếu `Ngày tiếp nhận` để trống cột ngày chờ (không suy đoán), đếm riêng ở tiêu đề.
- Khối **vẫn hiện** khi `CC_SRC==='err'` kèm hướng dẫn — cố ý, để mục 3 không biến mất không rõ lý do.
- `normPlateLabel(v)`: `14K17055` → `14K-170.55`.

## Drill-down bảng tổng hợp hồ sơ tồn theo GĐV

Bấm số ở **11 cột ngay sau cột "Mã GĐV"** (tab **Theo GĐV**) → hộp `#drill-overlay` liệt kê đúng
những hồ sơ tạo ra con số đó. 11 khoá `GDV_DRILL`: `tonNamTruoc · hsps · tongCanGQ · daGQ · g30 ·
g30_45 · g45_90 · qua90 · tnds_ton · vcx_ton · tongTon`. Hàng `Tổng cộng` mang `data-dg="*"`.

- ⚠️ **Điều kiện lọc PHẢI SAO Y `computeStats()`** — lệch một dấu là số trong ô và số dòng trong hộp
  không khớp. Hai mốc năm lấy từ **đồng hồ máy**, đúng như `computeStats()`. Có test bất biến.
- ⚠️ Danh sách có thể chứa HS **đã giải quyết** → `ton` là `null`, cột Số ngày tồn in **"Đã GQ"** màu
  xanh, không tô cảnh báo. **Đừng ép về 0.**
- `drillNum`: **`v===0` thì in chữ số trơ**, không tạo nút.
- `.drill-num` là `<button>` (không phải `<a>`) và màu chữ `inherit` — đặt màu riêng sẽ phá các ô đã tô.
- `body.drill-lock{overflow:hidden}` chỉ bật **trong lúc hộp mở** (CLAUDE.md cấm thêm overflow cho
  body vì phá `sticky` topbar — lúc hộp mở topbar nằm sau lớp phủ nên không ảnh hưởng).
- Listener click + keydown **uỷ quyền trên `document`** (bảng dựng lại bằng `innerHTML` mỗi `renderAll()`).
- `#drill-overlay` đặt **trong `#dashboard`** → số HSBT tự thành liên kết nhờ MutationObserver.

## Engine Đợt 3 — doanh thu & TLBT theo kênh khai thác

Khối trong tab Tổng quan, ngay sau bảng TLBT theo nghiệp vụ (`kenhSection()`). Sheet `DoanhthuKenh`
là **dòng chi tiết cán bộ × mã nghiệp vụ** (không phải bảng đã tổng hợp) → tự gom về `Mã kênh tổng`;
cột tiền `PHI_PS_LK` (**chưa VAT**). `KENH_COL` đọc **theo tên cột**. `_kenhCSV` tự tách CSV, **giữ mọi
ô ở dạng chuỗi gốc** (⚠ không đưa qua `XLSX.read`: SheetJS đổi `"1,310,999"` thành số, mất dấu hiệu).

- ⚠️ `kenhScale(vals)` xác định hệ số ×1.000 **theo cả cột**, không đoán từng ô (locale VN làm ô
  1 nhóm phẩy bị chia 1.000). Sheet dán lại thành số đồng thật thì hệ số **tự về 1**.
- ⚠️ **Cửa kiểm soát `kenhRevCheck()` — đừng bỏ**: `showRev = rv.ok` (lệch ≤ `KENH_TOL`=10% so với
  doanh thu XO của `ty-le-bt`). Không khớp hoặc không đối chiếu được → **cột Doanh thu / Tỷ trọng DT /
  TLBT để trống** + `.note-box` nêu nguyên nhân; phía bồi thường vẫn hiện đủ. Lý do: cùng một sheet,
  gviz ra **0,8%** còn CSV xuất bản ra **102,0%**. Ngưỡng 10% vì các mốc ghi nhận phí lệch nhau ~2%.
- ⚠️ **TLBT ở bảng này = Tiền ước/duyệt BT ÷ Doanh thu phí LK** → **số ước tính nội bộ**, cố ý khác
  TLBT chính thức của `ty-le-bt` (60,3% vs 49,18%). Đã ghi rõ ở `gdv-report-footer`.
- ⚠️ `KENH_NAME` **chỉ điền tên cho mã đã đối chiếu được**; mã chưa rõ **giữ nguyên mã, không đoán tên**.
- ⚠️ `chart-kenh-bt` **đã bỏ 04/12/2026**. **Đừng khôi phục nhánh `if(next…)next.remove()`** trong
  `_refreshKenhSection()`: `kenhSection()` nay trả về **đúng 1 khối**, phần tử sau nó là khối
  **Infographic** — xoá đi là mất Infographic. `_buildDualNvBtChart` vẫn dùng cho `chart-nv-bt`, đừng xoá.
- **Khung cuộn 10 dòng**: `fitKenhRows()` cộng chiều cao **thật** của 10 hàng đầu + thead + tfoot + 4px
  rồi gán `max-height` inline. ⚠️ **Phải đo lại khi `resize`** (bề ngang hẹp làm ô "Tên kênh" xuống
  2 dòng), **thoát sớm khi đo ra 0** (tab ẩn) → vì thế phải gọi lại trong `switchTab('dashboard')`.
  `thead`/`tfoot` sticky; `border-collapse:collapse` làm ô sticky mất viền → vẽ lại bằng `box-shadow:inset`.

## Nhóm giải pháp 4 tab CLDV

`cldvActionSection(s)` nối vào `renderCLDV` **ngay trước khối Kết luận**. Lấy đúng kết quả **đã đo**
ở tab Tiến độ + Rủi ro, gắn mỗi con số với *một việc làm — khâu chủ trì — chỉ tiêu — kỳ hạn*.
4 bảng: điểm nghẽn theo chặng (`CLDV_LEG_FIX`) · tồn dừng ở bước nào (`CLDV_FLOW_FIX`) · gara cần
siết cam kết (`cldvGaraAct(g)`) · sáng kiến rủi ro–công nợ–dữ liệu (`riskIdeas` dựng động).

- **Không thêm biểu đồ** (tab CLDV vẫn đúng 6 chart) — mọi số đã có chart ở 2 tab nguồn.
- Thêm tiêu chí cho một chặng/bước dừng thì **phải thêm khoá vào `CLDV_LEG_FIX`/`CLDV_FLOW_FIX`**.
- Khối Kết luận **chỉ đọc 2 trường đã tính sẵn** trong `computeStats()`, không gọi lại engine.

## Trợ lý ảo GĐV (popup "💬 Trợ lý GĐV")

Hỏi–đáp quy trình XCG của PTI + tra hồ sơ trong dữ liệu đang tải. **Chạy offline, không gọi
AI/Internet.** Không phải tab — **không** thêm vào `switchTab()`/thanh tab. `#tl-fab` + `#tl-panel`
nằm **trong `#dashboard`** (sau `<footer>`), `position:fixed` z-index 1000/1001.

- **Bộ tri thức `assets/tro-ly-gdv-kb.js`**: `TL_META` · `TL_GROUPS` (13 nhóm) · `TL_FORMS` (73 biểu
  mẫu) · `TL_SLA_B4` · `TL_STATUS` · `TL_KB` (**147 mục**). Thiếu file → vẫn tra được hồ sơ.
- Mục `TL_KB`: `id` · `g` · `q` · `k` · `a` · **`s` (nguồn — bắt buộc)** · `r` · `v:0` (tham khảo) ·
  `x` ('forms'|'status'|'setgdv').
- ⚠️ **Chỉ dùng tài liệu còn trong kho Drive** *Kho tri thức - Trợ lý GDV*
  (`1KdSBw_qWJeX2dl97ARJucfFQkMRs9WaQ`, riêng tư, Claude **chỉ đọc**). **Không thêm lại mục nào khi
  chưa có tài liệu gốc.** `tools/check-kb.js` có mảng **`DEAD_SRC`** chặn nguồn đã gỡ — tài liệu nào
  rời kho thì thêm 1 dòng vào đó. Drive **là nguồn dựng KB, KHÔNG phải nguồn chạy lúc mở trang.**
- ⚠️ **Không đưa họ tên / SĐT / email cán bộ vào bộ tri thức** — file nằm trên GitHub Pages công khai.
- ⚠️ Trả lời dưới `TL_MIN_SCORE = 4.5` → "chưa tìm thấy" + gợi ý, **không tự suy đoán quy định**.
- Thứ tự trả lời `tlAsk(q)`: `tlSmallTalk` → `tlAnswerData` → `tlAnswerForm` → `tlAnswerKB`.
- Quy ước tồn trong `tlAnswerData` **giống `computeStats()`** (`parseTon`/`isResolved`/>45/≥90).
- **Sau khi sửa KB phải chạy 3 script** (`tools/README.md` — quy trình 5 bước):
  ```
  node tools/check-kb.js        # toàn vẹn id/nhóm/r:/s/k, lộ email-SĐT, nguồn chết
  node tools/test-search.js     # 147/147 câu chuẩn + 27 câu diễn đạt
  node tools/compare-search.js  # so trước/sau, phát hiện hồi quy
  ```
  Nguyên tắc: mục mới lấn mục quy trình PTI thì **thêm từ khoá cho mục PTI**, đừng hạ mục mới.
  Hai ca đã biết, **không phải hồi quy** (ghi trong `KNOWN`): "xe ngập nước giám định thế nào" và
  "công thức nấu phở". `tools/kb-env.js` cắt engine theo **2 mốc** `function normText(`→
  `function normPlate(` và `const TL_LS_LOG=`→`function tlAsk(` — **đổi tên các hàm/hằng đó phải sửa 2 mốc này**.
- **Giọng nói**: micro `#tl-mic` (Web Speech API, ⚠️ gửi **âm thanh** lên máy chủ nhận dạng của trình
  duyệt) · **đọc thành tiếng** `speechSynthesis` (**chạy tại chỗ**, không gửi gì ra ngoài), chia
  `TL_TTS_CHUNK` ≤170 ký tự (Chrome cắt utterance dài), tổng cắt ở `TL_TTS_MAX` 6.000 ký tự.
  ⚠️ `TL_SAY_ABBR` dùng lookbehind `\p{L}` **không dùng `\b`** (`\b` của JS không hiểu `Đ`, `Ư`).
  Bật micro / Esc / đóng popup / xoá hội thoại đều gọi `tlSpeakStop()`.
- **Sự kiện**: nút trong khung chat dùng `data-tl-act` + 1 listener uỷ quyền — **không nhúng nội dung
  người dùng vào `onclick`**.

## Liên kết số HSBT sang hệ thống BTXCG

Mọi **Số HSBT** in ra đều là liên kết tới `https://btxcg.pti.com.vn/ClaimCar/`. Có `Id` trong bảng tra
→ `DetailClaim?Id=…` (mũi tên xanh); chưa có → `SearchClaim` + **sao chép số HSBT** vào clipboard + toast.

⚠️ **KHÔNG tự dựng được URL `DetailClaim` từ số HSBT** (đã đo: `Id` là ciphertext AES, khoá ở máy chủ
PTI; `Dulieu.xlsx` không có cột Id; `SearchClaim` sau SSO) → **phải nạp bảng tra**, không có đường tính toán.

- Bảng tra `pti_claim_ids` trong **localStorage từng máy** — **không commit vào repo** (Pages công khai).
- Nạp từ hộp ở tab Tiện ích (**mặc định thu gọn**, `claimToggleBox`; mỗi `renderTienich()` về lại
  trạng thái ẩn — cố ý, đừng lưu trạng thái mở). Lấy hàng loạt bằng `CLAIM_SNIPPET` dán vào Console
  trang danh sách BTXCG; đoạn mã viết **tổng quát theo nội dung**, không theo DOM cụ thể, và **tự báo
  kết quả**. Đặt vào trang bằng `textContent`.
- ⚠️ Hai thứ **không phải lỗi** (đã ghi trong hộp hướng dẫn): dòng đỏ `Mulish-Regular.ttf 404` của
  trang PTI; Chrome bắt gõ `allow pasting` lần đầu.
- ⚠️ **Cạm bẫy chính** `_clLinkTitled(root)`: 5 bảng in số HSBT **đã cắt ngắn** `cutTxt(hsbt,22)` và
  giữ số đầy đủ ở `title=` → text hiển thị **không khớp** `CLAIM_RE`. Hàm này bọc theo `title`, link
  giữ nguyên chữ đang hiển thị, số đầy đủ vào `data-hsbt`. Chạy **trước** `linkifyClaims`.
- ⚠️ `claimRelink()` khi gỡ lớp `<a>` phải trả lại **`a.textContent`**, không phải `data-hsbt`.
- ⚠️ `CLAIM_RE`: đuôi nghiệp vụ **không chỉ `XO`** (có `/XM/`), và có dạng ngắn `0001423/BT/000-013/XO/2026`.
- `claimLinkInit()` quét `#dashboard` + **MutationObserver** (debounce 90ms, cờ `_clBusy`) → bảng dựng
  sau tự có link, **không phải sửa từng hàm render**. `CLAIM_SKIP` loại `a,script,style,textarea,
  option,button,select,.claim-box` → thao tác **idempotent**.
- `.hsbt-link` **màu kế thừa ô** — cố ý không dùng nền màu để không phá sọc ngựa vằn và ô tô cảnh báo.

## Tải 5 file kết xuất lên Google Sheet (khối trong tab Tiện ích)

`gsUpBoxHTML()` + `gsUpRun()`, nối vào `renderTienich()` sau `claimBoxHTML()`. Trang tĩnh không ghi
thẳng vào Sheet được → cửa nhận là **Apps Script Web App gắn trong chính file Dulieu**
(`tools/gsheet-upload/Code.gs`, hướng dẫn triển khai ở README cùng thư mục). Trình duyệt đọc .xlsx
tại máy bằng SheetJS rồi POST từng khối ≤ `GS_UP_CELLS` ô.

| File | Sheet đích | Cách ghi |
|---|---|---|
| `cgq.xlsx` | `XCG05_HSBT` | `clear` — xoá sạch rồi ghi |
| `dgq.xlsx` | `XCG05_HSBT` | `append` — nối ngay sau phần cgq |
| `call.xlsx` | `Ton Callcenter` | `clear` |
| `dtk.xlsx` | `DoanhthuKenh` | `clear` |
| `tlbt.xlsx` | `ty-le-bt` | `clear` |

- ⚠️ **URL `/exec` + token chỉ nằm trong localStorage `pti_gs_upload`** — **không commit vào repo**
  (repo công khai; Web App buộc phải mở cho "Bất kỳ ai" nên token là lớp chặn duy nhất).
- ⚠️ **Hàng tiêu đề phải về dòng 1**: `index.html` đọc `XCG05_HSBT` bằng `sheet_to_json` **không có**
  `header:1` → dòng 1 là tên cột. File kết xuất có 1–4 dòng tiêu đề trang → `gsUpHeaderIdx()` dò hàng
  tiêu đề thật (tên cột mốc trong `keys`, dự phòng theo bề rộng hàng) và **bỏ các dòng phía trên**.
- ⚠️ `dgq.xlsx` **nối theo VỊ TRÍ cột, trái→phải** — chỉ bỏ hàng tiêu đề, **không xếp lại cột theo tên**
  (người dùng chốt 12/12/2026: cgq và dgq cùng một khuôn cột). Chỉ đối chiếu **số cột** với phần đã có
  trên sheet và in cảnh báo nếu lệch, vẫn ghi. **Đừng thêm lại bước xếp cột theo tên.**
- ⚠️ Apps Script ghi mọi ô ở **định dạng văn bản `'@'`** để giữ nguyên chuỗi gốc (`Số ID Call` 14 chữ
  số, `"2.335.000"`, `"11/09/2026"`) — đúng với cách đọc bản CSV xuất bản. Đừng đổi sang ghi số.
- POST gửi `Content-Type: text/plain` (yêu cầu "đơn giản", Apps Script không trả header cho
  preflight). Trả về HTML = bản triển khai chưa đặt *Ai có quyền truy cập = Bất kỳ ai*.
- Sửa `Code.gs` xong phải **Triển khai → Quản lý bản triển khai → Phiên bản: Mới**, nếu không URL cũ
  vẫn chạy mã cũ.
- Máy cơ quan bị Trellix chặn Google → khối này không chạy được ở đó (giống mọi đường Google khác).

## Bộ đếm lượt truy cập (`#visit-counter`)

Khối chữ mờ góc dưới trái **mọi màn hình**. Firebase RTDB project `pti-qn-dashboard`
(asia-southeast1). `VC_BEAT` 45s · `VC_TTL` 150s. `VC_DB_URL` để trống → **chế độ cục bộ** kèm hậu tố
*(máy này)* — cố ý, để không bao giờ hiện số sai. Hướng dẫn đầy đủ: `docs/bo-dem-truy-cap.md`.

- **`position:fixed` ngoài `#dashboard`** (không đặt trong `<footer>` vì footer chỉ có ở dashboard),
  `z-index:95`. Hai tông màu: nền đậm → trắng mờ; dashboard → `.vc-light`.
  Người dùng yêu cầu "mờ gần màu nền nhưng vẫn xem được" — **đừng tăng độ đậm** khi dọn CSS.
- Mất mạng → cả 2 số về `—`, **không** giữ số cũ.
- ⚠️ **Quy tắc bảo mật — kẽ hở đã vá, đừng viết lại bản cũ**: `stats/views` rỗng → **chỉ nhận đúng 1**
  (bản đầu cho ghi số bất kỳ khi nhánh rỗng, đã bị đặt nhầm 9999); `online` có
  `newData.child('t').val() <= now + 60000`. Toàn văn ở `docs/bo-dem-truy-cap.md`.
- ⚠️ Đổi quy tắc xong **chờ vài phút** mới có hiệu lực. Kiểm nhanh: `curl -s "<databaseURL>/stats/views.json"`.
- Bộ đếm **chỉ gửi** 1 nhịp "đang mở trang" + lệnh cộng 1 — không gửi dữ liệu hồ sơ. Giữ nguyên.

## Workflow "Tóm tắt hồ sơ tồn mỗi sáng"

`.github/workflows/tomtat-ton-sang.yml` — cron `0 1 * * 1-5` (08:00 VN) + `workflow_dispatch`,
`env.TZ=Asia/Ho_Chi_Minh`. Sinh 1 bản text/GĐV để dán Zalo, **và** gửi qua **Zalo Bot API**.

- ⚠️ **Logic được CẮT từ `index.html`**, không sao y: `tools/morning/extract-core.js` cắt theo **tên
  hàm + cân bằng ngoặc** (`numStr · parseTon · parseMoney · parseDate · gdvKey · isResolved · dayGap ·
  dataAsOf · lastStage · normPlateLabel · _ccPick · _ccAoaToRecs` + các hằng). `assertCore()` lệch →
  **workflow đỏ và KHÔNG sinh tin nào** (thà không có báo cáo hơn gửi sai số cho 7 GĐV).
  Đổi tên các hàm đó trong `index.html` thì **chạy `node tools/morning/extract-core.js`** để kiểm.
- ⚠️ **Kết quả KHÔNG commit vào repo** (`tools/morning/out/` trong `.gitignore`): chứa số HSBT + biển
  số, mà repo **công khai**. Lấy qua tab Actions → Job Summary / artifact (14 ngày) — cũng công khai;
  muốn kín hẳn phải chuyển workflow sang repo **riêng tư** (đặt `baocaotuan` private sẽ **tắt Pages**).
- ⚠️ **Hai mốc thời gian khác nhau, đúng như dashboard**: hồ sơ tồn theo `dataAsOf(rows)`; mục
  Callcenter đếm theo **hôm nay** → vì thế phải đặt `TZ`.
- ⚠️ `text` Zalo **tối đa 2000 ký tự** → `splitForZalo()` chia theo **ranh giới dòng** (không cắt
  ngang một hồ sơ), gắn `[1/2]` và **nhắc lại tiêu đề ở phần sau** (nhóm 7 người cần biết tin của ai).
  Trần nội bộ 1900.
- ⚠️ Bot **không gửi được tới người/nhóm chưa từng tương tác**. `chat_id` nhóm mở đầu **`zgr-`**.
  `getUpdates` **tiêu thụ** update và **không dùng được khi đã đặt webhook** (`deleteWebhook` trước);
  trả rỗng **không có nghĩa** "tính năng chưa mở". Tài liệu Zalo còn ghi nhóm chat là "thử nghiệm nội
  bộ" — **câu đó đã lỗi thời**, đường nhóm đã chạy được (đo 11/12/2026).
- ⚠️ **Token và mọi `chat_id` chỉ nằm trong GitHub Secrets** (`ZALO_BOT_TOKEN` ·
  `ZALO_GROUP_CHAT_ID` · `ZALO_CHAT_IDS` · variable `ZALO_SEND_SUMMARY`). Khai báo env ở **cấp job**,
  không phải cấp step. **Không in token, không in đủ `chat_id`** ra log (chỉ 4 ký tự cuối).
- ⚠️ Thiếu `ok:true` là **lỗi**, kể cả khi HTTP 200. Mất sheet Callcenter → **vẫn gửi** (kèm cảnh báo);
  mất sheet hồ sơ → `exit 1`. `STALE_DAYS = 3` → mỗi tin tự in dòng cảnh báo sheet chậm.
- ⚠️ GitHub **tự tắt workflow theo lịch sau 60 ngày repo không hoạt động**; cron GitHub **trễ 5–20 phút**.

## Lưu phiên làm việc

⚠️ **Từ 01/12/2026 KHÔNG còn lưu dữ liệu hồ sơ xuống máy.** `purgeLegacyCache()` xoá
`pti_raw_v1`/`pti_filename`/`pti_filedate`/`pti_gdrive_id` trên máy từng dùng bản cũ.
Lý do: `pti_raw_v1` chứa toàn bộ hồ sơ kèm tên chủ xe mà **không hàm nào đọc lại**. **Đừng khôi phục.**

Còn lại, đều **không chứa dữ liệu hồ sơ**: `pti_ai_log` (≤40 tin) · `pti_ai_gdv` · `pti_ai_tts` ·
`pti_claim_ids` · `pti_gs_upload` (URL /exec + token Apps Script) · `pti_gate_ok` (**sessionStorage**).

**Badge ngày dữ liệu** `#file-date-badge`: 🟢 ≤3 ngày (upload) / ≤14 (Drive) · 🟡 4–7 / 4–14 · 🔴 >7 / >14.
`showFileDateBadge(dateMs, isGDrive)` gọi sau `renderAll()`.

## Thiết kế UI — không thay đổi tuỳ tiện

| | |
|---|---|
| Nền trang | `linear-gradient(150deg,#dce8f5→#ede7f8→#f8e9e0→#fafaf0)`, `background-attachment:fixed` |
| Chart card | `#FAFAF5`, `box-shadow:0 4px 24px rgba(0,0,0,.08)` |
| `--claude` / `--claude-light` | `#DA7756` / `#FDF1EE` |
| Brand PTI · Font | `#1565C0` · Be Vietnam Pro |

**Màu 5 nút tab** (gán theo `.tabs .tab:nth-child(n)` — theo **vị trí**): 1 xanh dương
`#60a5fa→#1d4ed8` · 2 xanh lá `#34d399→#047857` · 3 xám thép `#94a3b8→#334155` · 4 đỏ đậm
`#f87171→#7f1d1d` · 5 hồng đỏ `#fb7185→#be123c`. Tra cứu `#fbbf24→#b45309` và Tiện ích
`#818cf8→#3730a3` nằm ở `.dash-dd [data-d="…"]`.

**Tab 3D press**: mặc định `translateY(-3px)` + `box-shadow:0 6px 0 rgba(0,0,0,.22)`; hover `-5px`/`8px`;
active `+2px`/`2px`.

**Thanh tab nằm TRONG topbar** (`.tabs#main-tabs` trong `.topbar`, topbar `position:sticky;top:0`).
`fitTopTabs()` thêm dồn `tt-c1…tt-c6` (so **không có dung sai**) rồi `tt-scroll`; gọi cuối
`renderAll()`, khi `resize` (debounce 120ms) và **sau `document.fonts.ready`**; thoát sớm khi
`offsetWidth===0` hoặc `innerWidth<=600`. **601–1150px**: topbar `flex-wrap`, thanh tab xuống hàng riêng.

- ⚠️ **Không thêm `overflow` cho `body` hay `#dashboard`** — phá `position:sticky` của topbar
  (ngoại lệ duy nhất: `body.drill-lock` trong lúc hộp drill-down mở).
- ⚠️ `.topbar-center{flex:0 0 auto}` + `padding-right:16px`: tiêu đề `white-space:nowrap` mà cho co
  thì chữ **tràn đè lên thanh tab**. Thiếu chỗ thì để `fitTopTabs()` co thanh tab, **đừng co khối tiêu đề**.
- Tiêu đề topbar: **"Báo cáo tuần - KV 013"**, 1.32rem/700, cách logo 12mm. Footer giữ
  **PTISOS - Văn phòng Miền Bắc - Phòng Khu vực Quảng Ninh**.
- ⚠️ **Nút 📤 Tải file từ máy trên topbar đã gỡ hẳn 12/12/2026** (`.btn-topload` · `#btn-topload` ·
  `#file-input-top` · listener `change` — xoá cả 3 chỗ) theo yêu cầu người dùng: dễ nhầm với khối
  **⬆️ Tải dữ liệu lên Google Sheet** ở tab Tiện ích. Nạp file từ máy nay chỉ qua card ở màn chọn
  nguồn. Mã cũ ở commit trước ngày này; cạm bẫy khi khôi phục ghi ở `docs/ghi-chep-ky-thuat.md`.
- ⚠️ **Nút 🔄 Làm mới KHÔNG tồn tại trong DOM**; `#btn-refresh` chỉ còn là id được 5 chỗ JS tham chiếu
  (đều bọc `if(rb)`), `refreshFromDrive()` là **mã chết**. **Đừng viết hướng dẫn nhắc bấm nút này.**
- **Thanh lọc chung đã xoá** (`getFiltered`, `buildGdvFilter`, CSS `.filter-bar`); `renderAll()` tính
  thẳng `computeStats(RAW)`. Muốn cắt lát dữ liệu thì dùng **Phân tích đa chiều** hoặc **Tra cứu tiến trình**.
- `#topbar-file` còn trong DOM nhưng `display:none` để 2 hàm ghi vào không lỗi.

**Biểu đồ — Chart.js 4.** Chart bar mới → dùng `buildBar()`; donut mới → `buildDonut()`.
**Không** thay đổi `cylinderPlugin`, `metallicSheenPlugin`, `shadow3DPlugin`, `GRAD_PALETTE` (7 màu)
trừ khi người dùng yêu cầu. Nắp cột là ellipse màu **đặc** sáng hơn cột + viền sắc nét (**không**
radial gradient trắng mờ), `borderRadius` đáy 5px, animation `easeOutQuart` 1000ms. Donut: gradient
kim loại theo bán kính + `perspective(480px) rotateX(24deg) scaleY(.86)`, hover `rotateX(12deg)`,
`easeOutBack` 1100ms. TLBT (%) hiển thị **2 số thập phân** ở cả bảng và tooltip.

## Quy tắc khi Claude sửa index.html

- **Không** thay đổi cấu trúc `gate → loading → dashboard` (và `upload-screen` khi lỗi).
- **Không** sửa `computeStats()` trừ khi **thêm trường mới**; hàm trả `rows: data` để các hàm render dùng thay `RAW`.
- Thêm tab mới: thêm **cả** button + div container + case `switchTab` + hàm render + gọi trong `renderAll()`.
- Giá trị lấy từ sheet nối vào `innerHTML` **phải qua `escH()`**.
- Mỗi lần đổi logic số liệu: đối chiếu lại số in trong ô với số dòng trong hộp drill-down (có test bất biến).

## Cạm bẫy khi kiểm thử bằng Chrome headless

- `*{transition:none!important}` phải chèn trước khi chụp/đo màu — `--virtual-time-budget` **không tua
  CSS transition** (menu ra khung trắng, màu đọc ra màu cũ).
- **Đừng dùng `--virtual-time-budget` để kiểm cổng mật khẩu** (tua hết mọi `setTimeout` trước khi
  PBKDF2 ~150ms và `fetch` xong) → dùng **CDP với thời gian thật**.
- `#gate-screen` không có inline `display` nên `style.display===''` **ngay từ lúc parse** → chờ
  `document.readyState==='complete'` **và** `typeof gateCheck==='function'` rồi mới gửi form.
- `--screenshot` phóng viewport hết chiều cao trang → mất thanh cuộn dọc, `innerWidth` tăng ~22px, đủ
  nhảy qua mốc 1150px. Đo bề ngang bằng `--dump-dom` (getBoundingClientRect), hoặc chụp ở bề ngang giữa dải.
- Chart vẽ trong `setTimeout` → kịch bản phải **chờ giữa các bước** (bấm liên tiếp cùng tick làm 2
  lần vẽ chồng canvas).
- Thay bộ đọc phải `Object.defineProperty(window,'speechSynthesis',…)` (getter chỉ-đọc, gán thẳng bị
  **bỏ qua lặng lẽ**); giả lập micro phải có **cả** `SpeechRecognition` lẫn `webkitSpeechRecognition`.
- `crypto.subtle` chỉ có trong **secure context** (`https` hoặc `http://127.0.0.1`), không có ở `file://`.
- Giao diện điện thoại: chụp trang **nhúng trong iframe 390px** (Chrome desktop có độ rộng cửa sổ tối thiểu).
