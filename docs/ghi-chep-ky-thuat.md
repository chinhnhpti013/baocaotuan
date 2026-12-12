> **Tài liệu tra cứu chi tiết — KHÔNG nạp tự động vào phiên Claude.**
> Đây là toàn văn `CLAUDE.md` trước ngày 12/12/2026, giữ lại làm kho ghi chép: số đo thật,
> lịch sử quyết định, cạm bẫy đã dẫm phải. `CLAUDE.md` nay chỉ còn phần luật ngắn gọn và
> trỏ về đây. Khi cần số đo hoặc lý do đằng sau một quyết định thì **đọc mục tương ứng
> trong file này**, đừng suy diễn lại.

---

# Ghi chép kỹ thuật chi tiết — Báo cáo Tiến trình Bồi thường PTISOS Quảng Ninh

## Tổ chức

**Đơn vị**: PTISOS - Văn phòng Miền Bắc - Phòng Khu vực Quảng Ninh

## Repo & trang chạy thật

| | |
|---|---|
| Repo GitHub | `https://github.com/chinhnhpti013/baocaotuan` (nhánh triển khai: `main`) |
| Trang GitHub Pages | `https://chinhnhpti013.github.io/baocaotuan/` |

> **Đổi tên repo 24/11/2026**: `xcg-dashboard` → `baocaotuan`. Link Pages cũ `…/xcg-dashboard/` nay trả **404, không redirect** (đã đo) — ai còn lưu bookmark cũ phải đổi. `git remote origin` đã trỏ sang URL mới. Tên chủ sở hữu và `GDRIVE_PUB_ID` không đổi; Firebase RTDB của bộ đếm **không** chặn theo tên miền nên không phải cấu hình lại.

## Mục đích

Tự động hóa việc tổng hợp và xuất dashboard báo cáo tiến trình bồi thường xe ô tô tại PTI Quảng Ninh từ dữ liệu file `input/Dulieu.xlsx`, hiển thị dưới dạng HTML tương tác chạy offline trong trình duyệt.

## Ngôn ngữ giao tiếp

Luôn trả lời bằng **tiếng Việt**.

## Cấu trúc dự án

```
bao-cao-tuan/
├── index.html          ← Dashboard chính (HTML thuần, không cần server)
├── assets/
│   ├── logo-ptisos.png
│   └── tro-ly-gdv-kb.js ← Bộ tri thức Trợ lý GĐV (quy trình PTI) — xem mục "Trợ lý ảo GĐV"
├── data/
│   └── (trống)         ← **Gói mã hoá `Dulieu.enc` đã gỡ 04/12/2026** cùng cơ chế mật
│                          khẩu. Nguồn chạy thật nay là bản CSV xuất bản của Google
│                          Sheet — xem mục "Nguồn dữ liệu khi chạy thật".
│                          KHÔNG bao giờ đặt .xlsx/.csv thô ở đây
├── input/
│   └── Dulieu.xlsx     ← Dữ liệu nguồn ở máy (đã .gitignore), dùng để đóng gói
├── output/
│   └── README.md
├── tools/              ← Script Node (không cần cài gói ngoài)
│   ├── kb-env.js       ← Nạp KB + cắt engine khỏi index.html, chạy trong vm
│   ├── check-kb.js     ← Toàn vẹn dữ liệu + không lộ email/SĐT
│   ├── test-search.js  ← tlSearch trả đúng mục
│   ├── compare-search.js ← So trước/sau khi sửa, phát hiện hồi quy
│   ├── morning/        ← **Tóm tắt hồ sơ tồn mỗi sáng cho từng GĐV** (12/2026)
│   │   ├── extract-core.js      ← Cắt hàm/hằng thuần khỏi index.html + assertCore()
│   │   ├── fetch-sheet.js       ← Đọc CSV xuất bản + tách CSV tự viết
│   │   ├── tomtat-ton-sang.js   ← Script chính, sinh 1 bản text/GĐV
│   │   ├── gui-zalo.js          ← Gửi qua **Zalo Bot API** (tự chia tin ≤2000 ký tự)
│   │   ├── zalo-chat-ids.js     ← Lấy chat_id bằng getUpdates (chỉ chạy ở máy)
│   │   ├── out/        ← Kết quả, **đã .gitignore** (có số HSBT + biển số)
│   │   └── README.md
│   └── README.md
├── .github/
│   └── workflows/
│       └── tomtat-ton-sang.yml  ← Cron 08:00 VN, T2–T6 (xem mục "Workflow tóm tắt sáng")
├── docs/
│   ├── Quy_trinh.md    ← Đặc tả logic báo cáo
│   ├── Quy_trinh.docx
│   ├── bo-dem-truy-cap.md ← Hướng dẫn thiết lập Firebase cho bộ đếm (xem mục "Bộ đếm")
│   └── ma-hoa-du-lieu.md  ← **Đặc tả cơ chế mã hoá ĐÃ GỠ 04/12/2026** — giữ lại làm
│                          ghi chép; muốn dựng lại thì lấy mã từ commit trước 04/12
│   (docs/Kho tri thức/ ĐÃ XOÁ 23/11/2026 — 179 file / 340 MB, chuyển vào Thùng rác
│    Windows sau khi đối chiếu đủ nguồn. Bản gốc nay chỉ còn trên Google Drive —
│    xem mục "Kho tri thức trên Google Drive")
├── .claude/
│   ├── skill.md        ← Hướng dẫn Claude thêm tab / chỉnh sửa báo cáo
│   └── settings.json
└── CLAUDE.md           ← File này
```

## Nguồn dữ liệu — Dulieu.xlsx

Cột quan trọng:

| Cột | Mô tả |
|-----|-------|
| `Số HSBT` | Mã định danh hồ sơ bồi thường |
| `GĐV thụ lý` hoặc `Mã GĐV` | Mã giám định viên |
| `Trạng thái hồ sơ` | 14 giá trị (`"Đã thanh toán"`, `"Đã hủy"`, `"Chờ thanh toán"`…) — chỉ dùng để hiển thị/nhóm, **không** dùng để xác định đã giải quyết |
| `Số ngày tồn` | `= 0` → **đã giải quyết** · `> 0` → đang tồn · trống/`-`/chữ → chưa giải quyết |
| `Ngày mở HSBT` | Ngày phát sinh hồ sơ |
| `Mã nghiệp vụ` | `XO.1.x` (TNDS), `XO.4.x` (VCX) |
| `Tiền ước/duyệt BT` | Số tiền bồi thường ước tính / đã duyệt |
| `Biển số xe` | Biển kiểm soát xe |
| `Mã kênh tổng` · `Mã kênh bán` · `Mã điểm bán` | Kênh khai thác của đơn (18 mã kênh tổng: SH · 00.GARAGE · NHK · VNPOST · KHONG_KENH_KT · DKPTI…). `Mã kênh tổng` là khoá ghép với sheet doanh thu theo kênh — xem mục "Engine Đợt 3" |
| `Tên garage (thường gọi)` hoặc `Tên garage (ĐKKD)` | Tên gara/showroom sửa chữa — từ 06/2026 cột `Tên garage` cũ đã tách thành 2 cột này; báo cáo ưu tiên dùng `(thường gọi)`, fallback `(ĐKKD)` |
| `Tiền BT đã trả cho KH` | Không còn khoảng trắng cuối tên cột (khác với file cũ) — code có fallback đọc cả 2 dạng |

> ⚠️ **Chuẩn VAT lệch nhau**: `Tiền ước/duyệt BT` là số **chưa VAT**, còn `Tiền BT đã trả cho KH` + `Tiền BT đã trả cho GR` là số thực chi **đã gồm VAT** (dữ liệu 09/2026: 933 HS trả = ước × 1,08; 163 HS không VAT). KPI "Đã chi trả" (`totalDaTra` = trả KH + trả GR) vì vậy được gắn nhãn **"Đã chi trả (gồm VAT)"** và có thể lớn hơn tiền ước/duyệt — không phải lỗi cộng trùng. Không chia ngược 1,08 để quy đổi vì thuế suất không đồng nhất.

## Danh sách Giám định viên

| Mã GĐV | Họ tên |
|--------|--------|
| TUNGHX | Hoàng Xuân Tùng |
| TUYENLM | Lương Minh Tuyến |
| CHINH05 | Nguyễn Hồng Chinh |
| DUYNT | Nguyễn Thế Duy |
| VIETNT05 | Nguyễn Tiến Việt |
| HUONGNV | Nguyễn Văn Hướng |
| SONTT | Trần Thanh Sơn |

## Các tab báo cáo

| Tab | ID | Mô tả |
|-----|----|-------|
| **Tổng quan** | `tab-dashboard` | Tab mặc định. Pane chứa **2 khối con**: `#pane-overview` (KPI · bảng + chart TLBT theo nghiệp vụ · **Doanh thu & TLBT theo kênh khai thác** (Đợt 3) · Infographic theo địa bàn) và `#dash-dyn` (**Phân tích đa chiều** 8 tiêu chí — chính là "Dashboard động" cũ). Giữ id `tab-dashboard` để toàn bộ CSS/JS của phần đa chiều không phải sửa. `renderOverview(s)` ghi vào `#pane-overview`, `renderDashboard(s)` ghi vào `#dash-dyn` |
| **Theo GĐV** | `tab-gdv` | **Bảng "TỔNG HỢP HỒ SƠ TỒN THEO GIÁM ĐỊNH VIÊN (NV XO)" giữ nguyên 100%** (4 hàng header, 18 cột, bấm số để drill-down) + bảng HS phát sinh theo tháng. **Không còn biểu đồ nào** — "Thẻ điểm chu kỳ GĐV" + `chart-gdv-cycle` đã bỏ 12/2026 |
| **Tiến độ & Hồ sơ tồn** | `tab-tiendo` | 1. Thời gian TB từng chặng (12 chặng) · 2. Hồ sơ tồn đang nghẽn ở bước nào · 3. **Danh sách hồ sơ tồn CALLCENTER** (sheet `Ton Callcenter` — 12/2026 thay cho bảng tồn toàn bộ cũ) · 4. **Gara/Showroom** (gộp BC1 doanh thu + BC4 chất lượng phối hợp) · 5. Chất lượng dữ liệu khai báo |
| **Kiểm soát rủi ro** | `tab-ruiro` | **9 mục** (04/12/2026 chèn mục 2, các mục sau dồn số +1): 1. Giảm trừ theo lý do · **2. Giảm trừ theo GĐV** · 3. Tổng hợp dấu hiệu cần rà soát · 4. DS hồ sơ cần rà soát (top 100) · 5. DS hồ sơ có giảm trừ (top 60) · 6. Tần suất tổn thất theo xe · 7. Khách hàng ≥5 hồ sơ · 8. Công nợ · 9. Hồ sơ tạm ứng. ⚠️ Mục 3–4 chỉ nêu **dấu hiệu cần rà soát**, không kết luận trục lợi — `.note-box` đầu tab **không được bỏ** (câu "phần 3–4" trong `.note-box` nay khớp đúng số mục). ⚠️ Đổi số mục phải sửa cả các câu dẫn chiếu trong `riskIdeas` của `cldvActionSection` ("mục 6–7", "mục 8") và comment đầu khối Đợt 2 |
| **Đề xuất cải tiến CLDV** | `tab-cldv` | 4 **nhóm giải pháp** (11/2026 đổi nhãn "Trục" → "Nhóm giải pháp" cho dễ hiểu): Chất lượng dịch vụ · Hiệu quả & Năng suất · Quan hệ khách hàng · **Liên thông số liệu** (`cldvActionSection(s)`) đặt ngay trước khối Kết luận; hàm `renderCLDV(s)` |
| Tra cứu tiến trình | `tab-search` | **Không có nút tab** (11/2026) — vào từ menu thả xuống (`openSearchTab()`). Nội dung giữ nguyên: tra theo Biển kiểm soát / Số HSBT + lọc gara, GĐV, trạng thái; nút 📥 Tải Excel |
| Tiện ích | `tab-tienich` | **Không có nút tab** — vào từ menu thả xuống (`openTienichTab()`). Bảng liên kết công cụ hỗ trợ giám định, dựng từ mảng `UTIL_LINKS` + hộp **nạp bảng tra số HSBT → Id** (`claimBoxHTML()`, xem mục "Liên kết số HSBT") |

> **Tối ưu hoá 11/2026 — từ 8 nút tab còn 5.** Nguyên tắc: mỗi đối tượng chỉ còn **một** bảng, biểu đồ nào lặp lại đúng nội dung bảng ngay cạnh thì bỏ.
> - **Tab bị xoá**: `tab-overview` (nội dung chuyển vào `#pane-overview` trong tab Tổng quan) và `tab-baocao` (BC1→BC4 gộp thành `garageSection()`, BC2+BC3 gộp vào `tonListSection()`). Hàm `renderBaoCao()` **đã xoá hẳn**.
> - **Bảng đã gộp**: gara (BC1 + BC4 → `garageSection`) · hồ sơ tồn (BC2 + BC3 + Top 50 đứng yên → `tonListSection`) · GĐV (bảng "giảm trừ theo GĐV" ở tab Kiểm soát rủi ro → 3 cột trong `gdvScorecard` — **cả thẻ điểm này đã bỏ 12/2026**, xem mục dưới).
> - **Biểu đồ: 24 → 13.** Đã bỏ: `chart-bar-main`, `chart-donut-age` (Tổng quan — lặp tab Theo GĐV và tab CLDV); `chart-donut-gdv`, `chart-gdv-tyle`, `chart-gdv-nv`, `chart-gdv-aging`, `chart-gdv-leg` (Theo GĐV — lặp đúng các cột của 2 bảng ngay trên); `chart-stage-stuck` (Tiến độ — lặp bảng 2); `chart-gt-reason`, `chart-gt-gdv` (Rủi ro — lặp bảng 1 và bảng đã gộp vào thẻ điểm GĐV). Đã gộp `chart-flow-ps` + `chart-flow-ton` thành **1 chart** (2 cột + 1 đường tồn lũy kế, cùng trục vì cùng bậc độ lớn). **Tab CLDV giữ nguyên 6 chart.** 11/2026 Đợt 3 thêm `chart-kenh-bt` → 14 chart. **24/11/2026 bỏ tiếp `chart-dash-bucket` + `chart-dash-ratio`** (2 chart đầu khối Phân tích đa chiều — lặp đúng nội dung bảng chi tiết ngay cạnh, người dùng yêu cầu cho gọn) → **12 chart**. Khối Phân tích đa chiều nay chỉ còn **1 `.chart-row`**: donut `chart-dash-money` + bảng chi tiết.
> - **04/12/2026 bỏ tiếp 3 chart → còn 9** (người dùng yêu cầu): `chart-kenh-bt` (Đợt 3), `chart-flow-ps` (cùng cả bảng Dòng chảy hồ sơ theo tháng) và `chart-gdv-cycle` (cùng cả bảng Thẻ điểm chu kỳ GĐV). Phân bố: Tổng quan 2 (`chart-nv-bt`, `chart-dash-money`) · Theo GĐV **0** · Tiến độ 1 · Rủi ro 0 · CLDV 6. Số bảng: **29 → 27**, rồi **28** sau khi dựng lại bảng "Giảm trừ theo GĐV" ở tab Kiểm soát rủi ro.
> - **Thứ tự nút tab (5)**: Tổng quan → Theo GĐV → Tiến độ & Hồ sơ tồn → Kiểm soát rủi ro → Đề xuất cải tiến CLDV. Màu `.tabs .tab:nth-child(1..5)` = xanh dương · xanh lá · xám thép · đỏ đậm · hồng đỏ.
> - ⚠️ Khi đổi thứ tự tab vẫn phải sửa đồng bộ **4 chỗ**: (1) thứ tự `<button class="tab">`, (2) thứ tự `<div id="tab-...">` kèm `style="display:none"`, (3) CSS `.tabs .tab:nth-child(n)` (đánh số theo **vị trí**), (4) mảng trong `switchTab()` — mảng này nay là `['dashboard','gdv','tiendo','ruiro','cldv','search','tienich']` và có guard `if(p)` vì 2 pane cuối không có nút.

### Menu thả xuống (trước là menu của "Dashboard động")

- Mở bằng **nút "Xem theo: … ▾"** (`.dash-pick`) nằm trong khối Phân tích đa chiều — đây là lối vào chính. Bấm **lại** nút tab Tổng quan khi đang đứng ở tab đó cũng bật/tắt menu.
- ⚠️ **Không còn tự xổ menu khi vào tab**: nút tab nay mang nghĩa "Tổng quan", xổ menu mỗi lần bấm sẽ gây nhiễu. `switchTab('dashboard')` chỉ toggle menu khi `sameTab`.
- Menu có **9 mục**: 7 tiêu chí nhóm + `🔍 Tra cứu tiến trình` (`openSearchTab()`) + `🧰 Tiện ích` (`openTienichTab()`). Hai mục cuối là **lối vào duy nhất** của 2 tab không có nút.
- ⚠️ `positionDashDD()` **luôn neo vào nút tab Tổng quan** (`dashTabBtn()`), kể cả khi menu được mở bằng nút `.dash-pick` nằm giữa trang — menu là menu của nút tab nên phải xổ ngay dưới nút tab, không bung ra giữa màn hình (yêu cầu của người dùng 11/2026). Làm được vì `.topbar` là `position:sticky` nên nút tab luôn nằm trong khung nhìn dù đã cuộn tới đâu. Đo thật: menu `top = tab.bottom + 8`, lệch ngang 0, đúng cả khi đã cuộn 1.400px và cả khi topbar xuống 2 hàng ở 1.078px. Hàm chỉ còn kẹp chiều dọc cho màn hình quá thấp (ép menu nằm trọn trong khung nhìn).
- Listener click ngoài phải bỏ qua **cả** `.tabs .tab` **và** `.dash-pick`, nếu không cú bấm mở menu sẽ bubble lên và đóng ngay.
- **Chọn mục trong menu là cuộn ngay tới dữ liệu** (11/2026, yêu cầu người dùng): `scrollToBlock(el)` đưa khối lên ngay dưới topbar — `y = el.rect.top + pageYOffset − (topbar.offsetHeight + 10)`; đo `offsetHeight` thật vì ≤1150px topbar xuống 2 hàng (64px → 143px). `setDashDim()` cuộn tới `#dash-dyn` (khối Phân tích đa chiều nằm cuối tab Tổng quan), `openSearchTab()`/`openTienichTab()` cuộn tới pane của chúng (trước đây giữ nguyên vị trí cuộn cũ nên bấm xong tưởng như không có gì xảy ra).
  - ⚠️ **Nhảy thẳng, không `behavior:'smooth'`**: khối vừa render lại, animation cuộn mượt bị cắt giữa đường → dừng lưng chừng (đo thật trong headless: chọn tiêu chí từ y=0 chỉ cuộn được 0–920px thay vì 2.193px). Gọi `jump()` 2 lần (ngay + 1 nhịp `requestAnimationFrame`) để canh lại sau khi chart/bảng co xong.
  - `setDashDim()` có thêm guard: nếu tab Tổng quan đang ẩn thì `switchTab('dashboard', dashTabBtn())` trước khi render, tránh cuộn tới khối đang `display:none`.
  - Đo thật (dữ liệu 10/2026, 2.200 HS): cả 7 tiêu chí đều cho `#dash-dyn` nằm đúng `topbar + 10px` ở 1600 / 1450 / 1100 / 780px (`dynTop` = 74 / 74 / 153 / 148), Tra cứu & Tiện ích về đầu trang, `overflowX = 0`, 0 lỗi JS.
- Trợ lý GĐV (`tlOpenSearch`) tìm nút tab có `onclick` chứa `'search'`; nút đó không còn nên hàm **fallback sang `dashTabBtn()`** — đừng bỏ nhánh fallback này.

### Tiêu chí nhóm của khối Phân tích đa chiều


| dim | Nguồn cột | Giới hạn nhóm (`DASH_TOP_N`) |
|-----|-----------|------------------------------|
| `gdv` | `gdvKey(r)` | không — theo thứ tự `GDV_NAMES` |
| `diaban` | `DIABAN_MAP` | không — theo thứ tự `DIABAN_MAP` |
| `nv` | `Mã nghiệp vụ` → TNDS/VCX/Khác | không |
| `hangxe` | `Hãng xe` (~40 giá trị) | **12** + nhóm "Khác (N hãng xe)" |
| `garage` | `Tên garage (thường gọi)`, fallback `(ĐKKD)` (~118 giá trị) | **12** + nhóm "Khác (N gara/showroom)" |
| `trangthai` | `Trạng thái hồ sơ` (14 giá trị) | không |
| `mucTien` | `Tiền ước/duyệt BT` → 4 khoảng tiền + nhóm chưa ước (`MONEY_BUCKETS`) | không — theo thứ tự `MONEY_BUCKETS` |
| `kenh` | `Mã kênh tổng` (18 giá trị) | **12** + nhóm "Khác (N kênh khai thác)" |

- `MONEY_BUCKETS` (dim `mucTien`, nút "💰 Số tiền bình quân/vụ"): Dưới 10 triệu · Từ 10 đến dưới 50 triệu · Từ 50 đến dưới 100 triệu · Từ 100 triệu trở lên · **Chưa có số tiền ước** (`na:true`, luôn xếp cuối). Ranh giới `min <= m < max`; `moneyBucketKey` đưa mọi giá trị **không > 0** (0, trống, `-`, chữ, số âm) về `MONEY_NA_KEY` **trước khi** dò khoảng — cố ý tách khỏi nhóm "Dưới 10 triệu" để bình quân/vụ của nhóm này không bị kéo tụt. Mỗi bucket có `short` riêng (`< 10 tr`, `10 – <50 tr`, `Chưa ước BT`, …) cho nhãn biểu đồ.
- Bảng `mucTien` có 2 mức bình quân, không được nhầm: hàng **TỔNG** hiển thị `bqEst = t.bt / (t.total − nhóm NA)` (chỉ HS đã có tiền ước), còn `bqTong = t.bt / t.total` chỉ xuất hiện trong dòng chú thích dưới bảng để đối chiếu.
- ⚠️ `computeDashGroups(data, dim, forTable)` được gọi **2 lần** mỗi lần render: `groups` (không truyền `forTable`) cho biểu đồ và `tableGroups` (`forTable=true`) cho bảng. Với `hangxe`/`garage` hai kết quả **cố ý khác nhau**: biểu đồ (nay chỉ còn donut cơ cấu tiền) giữ Top 12 theo số HS, bảng liệt kê mọi nhóm có tổng `Tiền ước/duyệt BT` ≥ `DASH_TABLE_MIN_BT` (100 triệu) xếp theo **tiền giảm dần**, phần dưới ngưỡng gộp hàng "Khác (N … dưới 100 triệu)". Dữ liệu 07/2026: hãng xe 13/40 nhóm (95,5% tiền), gara 27/118 nhóm (80,1% tiền). Chênh lệch này được ghi ở tiêu đề bảng và pill `.dash-info` — đừng "sửa" cho hai bên giống nhau.
- Nhóm gộp cuối có cờ `isKhac` + `khacCount` (số nhóm đã gộp) để bảng tô xám nghiêng và viết chú thích.
- Các dim không có thứ tự chuẩn được xếp theo **số hồ sơ giảm dần**; phần đuôi vượt ngưỡng gộp vào nhóm "Khác" nên **tổng các nhóm luôn khớp tổng toàn cục** (đã có test bất biến).
- `normDimVal(v)`: giá trị rỗng hoặc `"-"` trong file nguồn → gom về nhóm `"(Không xác định)"` (dữ liệu thật có 27 HS trạng thái `-` và 44 HS gara `-`).
- Mỗi nhóm có `label` (đầy đủ, dùng cho bảng) và `short` (cắt ≤22 ký tự, dùng cho nhãn biểu đồ) — tên gara/GĐV dài sẽ phá layout chart nếu dùng `label`.

#### Ba bộ cột của bảng chi tiết Phân tích đa chiều (`dashDetailTable(groups)`)

| dim | Bộ cột |
|-----|--------|
| `mucTien` | Mức tiền · **Tổng số vụ** (`total`) · Tỷ trọng số vụ · **Tổng Tiền ước/duyệt BT** (`bt`) · Tỷ trọng tiền · **Số tiền bình quân/vụ** (`bqVu = bt/total`, format `fmtMBC`, tô màu `--claude`) · Đã GQ · Chưa GQ · Tỷ lệ GQ (`tyLeGQVu`) — kèm hàng `tfoot` **TỔNG** (bình quân tổng tính lại từ tổng tiền / tổng số vụ, không cộng trung bình các nhóm) |
| `hangxe`, `garage` | Hãng xe / Gara-Showroom · **Tổng số vụ phát sinh** (`total`) · **Tổng Tiền ước/duyệt BT** (`bt`, format `fmtMBC`) · **Đã giải quyết** (`daGQ`) · **Chưa giải quyết** (`chuaGQ`) · **Tỷ lệ giải quyết** (`tyLeGQVu`) — kèm hàng `tfoot` **TỔNG** |
| `gdv`, `diaban`, `nv`, `trangthai` | Cần GQ · Đã GQ · Tỷ lệ GQ · Đang tồn · Tồn >45 · Tồn ≥90 · Tỷ lệ giải ngân · Cảnh báo (bộ cột tiến độ tồn, giữ nguyên) |

- ⚠️ Hai công thức tỷ lệ giải quyết **khác mẫu số, cùng tồn tại trong `computeGroupStat`**, không được trộn lẫn:
  - `tyLeGQ = daGQ / tongCanGQ` — chuẩn báo cáo tiến độ (tồn năm trước + PS năm nay), dùng cho GĐV/Địa bàn/Nghiệp vụ/Trạng thái.
  - `tyLeGQVu = daGQ / total`, `chuaGQ = total − daGQ` — góc nhìn theo số vụ phát sinh của nhóm, dùng cho Hãng xe/Gara/Mức tiền để 3 cột Đã GQ + Chưa GQ + Tổng số vụ luôn khớp nhau.
- ~~Với `hangxe`/`garage`, biểu đồ thứ 2 cũng đổi theo (`vuMode`)~~ — **đã bỏ 24/11/2026** cùng 2 chart đầu; cột Đã GQ / Chưa GQ chỉ còn ở bảng chi tiết. Biến `vuMode` không còn trong `renderDashboard` (vẫn còn một biến **trùng tên khác** là `moneyMode` cục bộ trong `computeDashGroups` — đừng nhầm).
- **Chiều cao bảng chi tiết** = đúng chiều cao `.chart-card` cùng hàng, do `syncDashTableHeight()` gán `style.height` sau khi vẽ chart (và khi `switchTab('dashboard')`, khi `resize` — debounce 120ms). Điều kiện để đo đúng: `#tab-dashboard .chart-row{align-items:start}` (không có nó, grid kéo giãn 2 ô bằng nhau → đo ra chiều cao đã bị bảng đẩy lên), và hàm **thoát sớm khi tab đang `display:none`** (offsetHeight = 0 → bảng cao 0px). Màn hình ≤800px `.chart-row` xếp dọc nên dùng chiều cao cố định 420px.
- Bảng cuộn trong `.dash-table-scroll` (`flex:1;min-height:0;overflow:auto`), `thead` sticky top + `tfoot` sticky bottom, scrollbar tuỳ biến màu cyan cùng tông tab. Table trong khung này dùng `border-collapse:separate` — bắt buộc, vì `collapse` làm mất viền ô khi sticky.
- **Không đặt dòng chú thích dưới bảng** (đã gỡ 09/2026) — mỗi dòng chú thích ăn mất ~2 dòng danh mục. Thông tin phụ đặt ở: tiêu đề `<h3>` (ngưỡng lọc của Hãng xe/Gara), pill `.dash-info`, hoặc `title=` tooltip của ô (vd bình quân/vụ tính cả HS chưa ước).
- **Co cột tự động — bảng không có thanh cuộn ngang** (09/2026): `.dash-table-scroll` đặt `overflow-x:hidden`; tiêu đề cột bỏ `white-space:nowrap` (wrap ở khoảng trắng, `overflow-wrap:break-word`) còn ô số giữ `nowrap`. `fitDashCols(card)` đo `table.scrollWidth > scroll.clientWidth` rồi thêm dần các mức **cộng dồn** `dash-narrow-1…5` (giảm padding ngang 10→2px, rồi cỡ chữ) và cuối cùng `dash-wrap-num` + `dash-break-any`. Cỡ chữ của các mức narrow đặt bằng **`em` trên `thead/tbody/tfoot`** để nhân dồn với `.dash-dense-*` (đặt `rem` trên `table`) thay vì ghi đè nhau. ⚠️ Không bao giờ cho bẻ giữa dãy số (`dash-break-any` chỉ áp cho `th` và `td:first-child`) — "927" tách thành "92/7" gây đọc sai. Thứ tự gọi trong `syncDashTableHeight()`: `fitDashCols` → `fitDashRows` → `fitDashCols` (co dòng cũng đổi cỡ chữ nên phải đo lại bề ngang). Đo thật: 1600px → `narrow-1`, 1280px → `narrow-2`, 1024px → mức cuối; `overflowX = 0` ở cả 7 tiêu chí.
- **Menu tiêu chí** (10/2026, sửa 11/2026): khung menu là `#dash-dim-dd.dash-dd > #dash-dim-list.dash-dd-list` đặt **ngay sau `.tabs` trong HTML**, ẩn mặc định (`opacity:0;visibility:hidden`), hiện khi có class `.open`. Mở bằng nút `.dash-pick` trong khối Phân tích đa chiều (xem mục "Menu thả xuống" ở trên) hoặc bấm lại nút tab Tổng quan.
  - **Luồng**: bấm nút tab → `switchTab('dashboard')` → `openDashDD()` (gọi `buildDashDimMenu()` dựng 7 mục từ `DASH_DIM_BTN` + đánh dấu ✓ mục `DASH_DIM`, rồi `positionDashDD()` và gắn `.open`). Chọn 1 mục → `setDashDim()` gọi `closeDashDD()` rồi re-render. Muốn đổi tiêu chí → bấm lại nút tab. Bấm nút tab **khi đang ở tab này và menu đang mở** thì đóng (biến `sameTab` đầu `switchTab` so `style.display` của pane trước khi đổi). Đóng thêm khi: `onmouseleave` trên khung menu, bấm ra ngoài, Esc, hoặc chuyển tab khác.
  - ⚠️ **`position:fixed` + JS định vị** (`positionDashDD()` lấy `getBoundingClientRect()` của `#tab-btn-dashboard`, đặt `top = rect.bottom + 8`, kẹp `left` để không tràn mép phải). Không đặt menu `absolute` bên trong `.tabs`: ở ≤600px `.tabs` có `overflow-x:auto` nên menu sẽ bị cắt. Vì fixed nên phải `positionDashDD()` lại khi `scroll`/`resize` (chỉ khi đang mở).
  - ⚠️ Listener click trên `document` **phải bỏ qua** `e.target.closest('.tabs .tab')` — cú bấm nút tab vừa mở menu sẽ bubble tới listener và đóng ngay trong cùng cú bấm.
  - Nút tab mang `id="tab-btn-dashboard"` + `<span class="tab-caret">▾</span>` (xoay 180° khi có class `.dd-open`). Bọc nút tab trong thẻ khác sẽ **phá màu tab** vì CSS màu gán theo `.tabs .tab:nth-child(n)` — đừng làm, menu đã tách rời khỏi `.tabs`.
  - Nhãn mục lấy từ `DASH_DIM_BTN` (mảng `[dim, nhãn có icon]`, khác `DASH_DIM_LABEL` dùng cho tiêu đề biểu đồ) — thêm tiêu chí mới phải thêm vào mảng này.
  - **Hai dòng cuối droplist không phải tiêu chí nhóm** (11/2026): `buildDashDimMenu()` nối thêm `data-d="search" class="dash-dd-go"` → `openSearchTab()` và `data-d="tienich"` → `openTienichTab()`, cả hai gọi `closeDashDD()` rồi `switchTab(..., dashTabBtn())`. Truyền `dashTabBtn()` vì `switchTab` cần một nút để gắn `.active`. CSS: vàng cam ở `.dash-dd [data-d="search"]`, indigo ở `.dash-dd [data-d="tienich"]`, vạch ngăn ở `.dash-dd-list button.dash-dd-go::before` (đặt ở mục Tra cứu — mục đầu của nhóm lối-vào). Hai mục này không bao giờ có dấu ✓ vì `DASH_DIM` không nhận các giá trị đó.
  - Hàm: `dashDDEl()`, `dashTabBtn()`, `dashDDOpen()`, `buildDashDimMenu()`, `positionDashDD()`, `openDashDD()`, `closeDashDD()`.
  - ⚠️ Kiểm thử bằng Chrome headless: `--virtual-time-budget` tua timer nhưng **không tua CSS transition**, nên ảnh chụp ngay sau khi mở menu ra khung trắng rỗng (opacity vẫn 0) dù DOM đã đủ 7 nút — chèn `*{transition:none!important}` vào bản test trước khi chụp. Biểu đồ vẽ trong `setTimeout` nên kịch bản test phải **chờ giữa các bước**; bấm liên tiếp trong cùng tick làm 2 lần vẽ chồng canvas và chart giữ nhãn cũ.
- **Màu các mục "Xem theo"** (10/2026): mỗi tiêu chí 1 màu riêng gán theo `data-d` (gdv xanh dương · diaban xanh lá · nv tím · hangxe hổ phách · garage cyan · trangthai hồng · mucTien cam · kenh xanh lá chanh), qua 5 biến `--sg-bg1/--sg-bg2` (nền nhạt khi thường), `--sg-fg`, `--sg-d1/--sg-d2` (gradient khi `.active`), `--sg-sh` (bóng). Khai báo trên `.dash-dd [data-d="…"]` nên áp cho mọi mục trong menu. Gán theo `data-d` **không** theo `nth-child` — đổi thứ tự mục không làm lệch màu; thêm tiêu chí mới phải thêm 1 dòng biến tương ứng.
- **Nền bảng chi tiết** (10/2026): `.dash-table-card` lấy đúng `background:#FAFAF5` + bóng của `.chart-card` để 4 khung trong tab cùng tông kem (trước đó là `--surface:#fff` của `.table-card`, lệch tông); `h3` cũng dùng viền dưới `2px var(--claude-light)` như chart-card. Hàng `tfoot` đổi `#f1f5f9` → `#eae4da` cho hợp nền kem.
- **Dòng bảng chi tiết** (10/2026): sọc ngựa vằn `tbody tr:nth-child(even) td` nền `rgba(14,116,144,.055)`; hover `tbody tr:hover td` nền `rgba(34,211,238,.26)` + cột nhãn in đậm kèm vạch cyan `box-shadow:inset 3px 0 0 #0e7490` (dùng box-shadow vì `td:first-child` đã có `border-right` của lưới). ⚠️ Rule hover phải đặt **sau** rule ngựa vằn — hai rule cùng specificity, rule sau mới thắng; cả hai đều mạnh hơn `tr:hover td` chung nên không bị đè.
- **Lưới kẻ bảng chi tiết** (09/2026): kẻ ngang + dọc cho mọi ô, màu `--grid:#cbd5e1`; viền ngoài khung, kẻ phải của **cột nhãn** và đường dưới `thead`/trên `tfoot` dùng `--grid-strong:#94a3b8` (2px, qua `box-shadow:inset` vì ô sticky). Dòng cuối `tbody:last-child` bỏ kẻ dưới để không chồng viền ngoài (bảng GĐV/Địa bàn/Nghiệp vụ/Trạng thái không có hàng TỔNG). Hai biến `--grid`/`--grid-strong` khai báo ngay trên `.dash-table-scroll`.
- **Co dòng tự động**: `fitDashRows(card)` chọn mức thấp nhất trong `DASH_DENSE` = `dash-dense-1/2/3` (giảm dần padding → font → line-height + badge) sao cho khung hiện được `target = min(số dòng, DASH_MIN_ROWS=10)`. Bảng ít mục cũng được co để **hiện đủ không phải cuộn**. `dashVisibleRows()` trừ chiều cao `thead`/`tfoot` sticky và 4px biên khi tính.
- ⚠️ `syncDashTableHeight()` phải chạy **lại sau `document.fonts.ready`** (cờ `_dashFontsBound`): lần render đầu webfont Be Vietnam Pro chưa tải xong, `tr.offsetHeight` đo hụt → chọn nhầm mức co quá nhẹ (đo thật: 11,26 dòng lúc chưa có font nhưng chỉ hiện 9 dòng sau khi font vào).
- **24/11/2026 — khối Phân tích đa chiều chỉ còn donut + bảng.** Hai chart đầu (`chart-dash-bucket` phân bổ bucket ngày / tổng số vụ theo mức tiền, và `chart-dash-ratio` tỷ lệ giải quyết / số vụ Đã–Chưa GQ / bình quân/vụ) **đã xoá** theo yêu cầu người dùng: mọi con số của chúng đã có trong bảng chi tiết ngay cạnh, giữ lại chỉ làm rối mắt. Cùng với đó gỡ 3 biến chỉ phục vụ 2 chart này trong `renderDashboard`: `vuMode`, `moneyMode`, `bucketTitle`, `ratioTitle`; danh sách huỷ chart đầu hàm còn mỗi `chart-dash-money`. `syncDashTableHeight()` vẫn chạy đúng vì nó đo `.chart-card` **cùng `.chart-row`** với bảng — nay là card donut. Muốn khôi phục thì lấy lại từ commit trước 24/11/2026, đừng dựng lại bằng trí nhớ.

## Engine Đợt 1 — đo chu kỳ theo chặng & kiểm soát rủi ro (11/2026)

Hai engine chạy trong `computeStats()` và trả về qua `s.cycle` / `s.risk` (chỉ **thêm trường**, không sửa logic cũ).
Quy ước tồn dùng chung `parseTon` / `isResolved` — **không định nghĩa lại**.

### `computeCycleStats(data)` → `s.cycle`

| Hằng / hàm | Vai trò |
|---|---|
| `STAGE_FLOW` | 11 mốc theo đúng trình tự quy trình, dùng cho `lastStage(r)` (bước dừng cuối). **Không có 3 mốc CNG** — dữ liệu thật chỉ 1–2 HS (0,1%) nên không đo được |
| `STAGE_NEXT` | Bản đồ *bước dừng → việc phải làm tiếp* + class chip khâu phụ trách. Dùng **Make / Check / Validate** (xem mục vai trò bên dưới) |
| `CYCLE_LEGS` | 12 chặng được đo; mỗi chặng có `own` (khâu phụ trách), `cls` (màu chip), `short` (nhãn biểu đồ), `sla` (mốc đọc nhanh **do báo cáo đặt**, không phải thời hạn quy định) |
| `STAT_TIP` · `statLegend()` | Chú thích TB / Trung vị / p90 / Tối đa — gắn `title=` trên `<th>` **và** in thành dòng dưới bảng (tooltip không thấy được trên điện thoại và khi in). Dùng ở **2** bảng có cột thời gian: bảng chặng và bảng gara (thẻ điểm GĐV đã bỏ 04/12/2026) |
| `dayGap(a,b)` · `quantile(sorted,q)` · `statsOf(arr)` | Số ngày giữa 2 mốc · phân vị nội suy · `{n,avg,med,p90,max}` |
| `dataAsOf(data)` | Mốc "dữ liệu đến ngày" = mốc thời gian lớn nhất trong toàn bộ dữ liệu. **Dùng thay `Date.now()`** khi tính số ngày đứng yên — mở lại file cũ mà lấy hôm nay thì số ngày đứng yên bị phóng đại |

- ⚠️ **Giá trị âm bị loại khỏi trung bình** (`neg`): rất nhiều HS có *Ngày giám định chi tiết* sớm hơn *Ngày mở HSBT* (giám định hiện trường trước khi mở hồ sơ — đúng thực tế nghiệp vụ, không phải lỗi dữ liệu). Dữ liệu 10/2026: chặng `Mở HSBT → Giám định chi tiết` có n=1.137 nhưng neg=952, nên cột "HS đo được" hiển thị thêm dòng xám `−952 ngược mốc`. Đừng "sửa" bằng cách lấy trị tuyệt đối.
- `bott` = các chặng xếp theo thời gian TB giảm dần, **đã bỏ chặng do khách hàng** (`own-kh`) để KPI "Nghẽn số 1/2" chỉ nói về phần phòng quản được.
- Tổng số HS trong `flow` **luôn bằng** `tonTotal` (đã kiểm: 166 = 166 với dữ liệu 10/2026) — mỗi HS tồn chỉ thuộc đúng 1 bước dừng.
- `byGdv[].tags` tự gắn nhận định: `w1.med ≥ 10` → "Chậm lấy/trình báo giá"; `w2.med ≥ 15` → "Chậm đốc gara quyết toán"; không dính 2 cái trên mà `cyc.med > 1,5 × trung vị toàn phòng` → "Chu kỳ dài hơn mức chung".

#### Khâu phụ trách — Make / Check / Validate (11/2026, người dùng chốt)

Cột *Khâu phụ trách* (bảng 1) và *Khâu phải xử lý tiếp* (bảng 2) ghi theo **thẩm quyền trong quy trình PTI**, **không còn** "Phòng NV" / "Tài chính" / "GĐV" / "Gara":

| Chặng | Khâu phụ trách |
|---|---|
| Tai nạn → Thông báo TN | Khách hàng |
| Thông báo TN → Mở HSBT | Tiếp nhận |
| Mở HSBT → Giám định chi tiết | **Make** |
| Giám định chi tiết → Trình duyệt giá | **Make** |
| Trình duyệt giá → Check duyệt giá | **Make → Check** |
| Check duyệt giá → Validate duyệt giá | **Check → Validate** |
| Validate duyệt giá → Bảo lãnh | **Validate** |
| Bảo lãnh → Trình ĐNTT | **Make** |
| Trình ĐNTT → Check ĐNTT | **Make → Check** |
| Check ĐNTT → Validate ĐNTT | **Check → Validate** |
| Validate ĐNTT → Duyệt bồi thường | **Validate** |
| Duyệt bồi thường → Trả tiền GR | **Hệ thống tự động** |

- Dạng `A → B` nghĩa là **khoảng chờ bàn giao**: hồ sơ đã trình xong, đang chờ vai trò sau xử lý.
- Hai chặng đầu (Khách hàng, Tiếp nhận) nằm **trước** quy trình Make/Check/Validate nên giữ tên riêng.
- CSS chip: `.own-make` (xanh lá) · `.own-check` (xanh dương) · `.own-val` (tím) · `.own-m2c` / `.own-c2v` (gradient chuyển màu giữa 2 vai trò) · `.own-sys` (xám) · `.own-kh` (tím nhạt). Các lớp cũ `.own-gdv/.own-gara/.own-nv/.own-tc` **vẫn giữ trong CSS và trong `OWN_FILL`** để không vỡ màu nếu còn chỗ nào tham chiếu — đừng xoá khi dọn code mà chưa grep.
- `OWN_FILL` quyết định màu cột của biểu đồ "Thời gian trung bình từng chặng" — thêm vai trò mới phải thêm 1 dòng vào đây, nếu không cột ra màu xám mặc định.

### `computeRiskStats(data)` → `s.risk`

- Giảm trừ: đọc `Tiền giảm trừ BT` + `Lý do giảm trừ BT` (ô rỗng/`-` gom về hằng `RISK_NO_REASON`), cộng thêm `Tiền chia sẻ rủi ro` thành KPI "Tổng tiền tiết kiệm".
- Dấu hiệu rà soát (`flags`, mức `hi`/`md`/`lo`, điểm 3/2/1): TN trước ngày hiệu lực · TN trong 7 ngày đầu hiệu lực · TN trong 8–15 ngày đầu · thanh toán phí **sau** ngày tai nạn · thông báo muộn >5 ngày / 2–5 ngày · **xe có ≥4 vụ trong kỳ**.
- ⚠️ Ngưỡng xe nhiều vụ để ở **≥4** chứ không phải ≥3: với 2.200 HS/10 tháng thì ≥3 vụ trúng 334 HS (phần lớn là xe của khách tổ chức/đội xe — VNPOST, các mã `XO_*`), quá rộng để gọi là dấu hiệu; ≥4 vụ còn 97 HS / 23 xe.
- ⚠️ Tab này **không kết luận trục lợi**. `.note-box` đầu tab nêu rõ đây chỉ là dấu hiệu cần đối chiếu quy tắc, công văn và hồ sơ gốc — giữ nguyên khi chỉnh sửa.

### ~~Thẻ điểm chu kỳ theo GĐV — `gdvScorecard(s)`~~ — ĐÃ BỎ 04/12/2026

Người dùng yêu cầu bỏ **cả bảng "THẺ ĐIỂM CHU KỲ GIẢI QUYẾT THEO GIÁM ĐỊNH VIÊN" lẫn biểu đồ `chart-gdv-cycle`**. Hàm `gdvScorecard()` **đã xoá hẳn**, lời gọi trong `renderGdv` và cả `setTimeout` vẽ chart cuối của tab đó cũng đã gỡ → tab Theo GĐV nay **không còn biểu đồ nào**.

**3 cột *Giảm trừ bồi thường theo GĐV*** (gộp vào thẻ điểm 11/2026, trước đó là bảng riêng ở tab Kiểm soát rủi ro) **đã được dựng lại ngay trong cùng ngày** theo yêu cầu người dùng — nay là **mục 2 tab Kiểm soát rủi ro**, xem mục "Bảng 2 tab Kiểm soát rủi ro" bên dưới.

⚠️ `s.cycle.byGdv` (chu kỳ · chặng · đứng yên theo từng GĐV) thì **không còn chỗ hiển thị nào** — vẫn được `computeCycleStats()` tính và vẫn dùng ở tab CLDV. Muốn khôi phục thẻ điểm thì lấy mã từ commit trước 04/12/2026, **đừng dựng lại bằng trí nhớ**.

### Bảng 2 tab Kiểm soát rủi ro — GIẢM TRỪ BỒI THƯỜNG THEO GIÁM ĐỊNH VIÊN (04/12/2026)

Dựng trong `renderRisk(s)` (không phải hàm `*Section()` riêng), đặt **ngay sau bảng 1 "Giảm trừ theo lý do"** vì cùng một chủ đề; các mục sau đã dồn số +1 (2→3 … 8→9).

| Thành phần | Vai trò |
|---|---|
| `gg` = `k.gdvGt` | **Đọc thẳng số đã tính sẵn**, không tính lại. `computeRiskStats()` dựng `gdvGt` từ `GDV_NAMES` + `gtRows`, đã xếp theo `tien` giảm dần |
| `ggT` | Tổng 3 trường `n` · `tien` · `tongHs` của chính bảng (hàng `tfoot` **Toàn phòng**) |
| `ggKhac` · `ggKhacN` | `k.gtSum − ggT.tien` và `k.gtCount − ggT.n`: phần giảm trừ thuộc mã GĐV **ngoài** `GDV_NAMES` (hoặc ô GĐV trống). Chỉ in thêm một câu ở chân bảng **khi > 0** |

- 7 cột: Stt · Mã GĐV (mã + tên) · Tổng HS thụ lý · **Số HS có giảm trừ** · **Tỷ lệ phát hiện** · **Tiền giảm trừ** · Tỷ trọng tiền. `min-width:720px` — bảng nhỏ, không cần khung cuộn.
- **Không có biểu đồ** (đúng nguyên tắc tối ưu 11/2026: 7 dòng, chart chỉ lặp lại đúng các cột).
- ⚠️ **Mẫu số của "Tỷ lệ phát hiện" là `tongHs` = toàn bộ hồ sơ GĐV thụ lý trong kỳ dữ liệu** (kể cả đã thanh toán, đã hủy) — **không phải** `tongCanGQ` của bảng tồn. Đừng đem so hai tỷ lệ với nhau.
- ⚠️ **Mẫu số của "Tỷ trọng tiền" là `ggT.tien`, không phải `k.gtSum`** — nếu dùng `k.gtSum` thì cột không cộng lại thành 100% khi có hồ sơ của mã GĐV ngoài danh sách. Chênh lệch (nếu có) in ở chân bảng kèm số của bảng 1.
- Tỷ lệ phát hiện ≥ 20% tô `hl-green`: **điểm cộng** (giữ được tiền cho PTI), không phải điểm trừ — câu này giữ nguyên ở chân bảng.
- Đo thật (dữ liệu 03/12/2026 — 2.445 HS): 7 dòng, `tfoot` **2.445 HS thụ lý · 336 HS giảm trừ · 13,7% · 1,228 tỷ · 100%** — khớp tuyệt đối `k.gtCount = 336` và `k.gtSum = 1.227.681.469` nên `ggKhac = 0`, câu chênh lệch không hiện. HUONGNV 146/530 = **27,5%** / 490,1 tr (39,9% tiền) · SONTT 39/372 = 10,5% / 333,1 tr · CHINH05 13/93 = 14,0% / 49 tr. `overflowX = 0` ở 1600/1280/1100/780/390px, 0 lỗi JS.

### CSS kèm theo

`.own-badge` (+ `.own-gdv/gara/nv/kh/tc/sys`) · `.flag-chip` (+ `.flag-hi/md/lo`) · `.legbar>i` · `.note-box` (+ `.info`) · phần nới ô cho `#tab-tiendo`/`#tab-ruiro table.gdv`. Hai tab dùng lại `.gdv-report-wrap` / `table.gdv` / `.chart-card` của các tab cũ nên không phát sinh hệ thống bảng mới.

### Đo thật (dữ liệu 10/2026 — 2.200 HS, as-of 29/10/2026)

Chu kỳ Mở HSBT → Duyệt BT: TB 30,4 · trung vị 22 · p90 63 ngày. Hai chặng nghẽn chiếm **79,1%** tổng thời gian chờ: *Giám định chi tiết → Trình duyệt giá* 13,6 ngày và *Bảo lãnh → Trình ĐNTT* 13,5 ngày; 7 chặng check/validate nội bộ chỉ 0,2–0,9 ngày. Tồn 166 HS: 72 HS dừng ở Giám định chi tiết, 71 HS ở Bảo lãnh. Giảm trừ 302 HS / 1,104 tỷ (193 HS "không thông báo ngay cho PTI"); chia sẻ rủi ro 14 HS / 261,7 tr. Dấu hiệu rà soát: 296 HS, trong đó 80 HS mức cao. Kiểm tra bề ngang: `overflowX = 0` ở 1878 / 1478 / 1258 px và ở 390px (bảng cuộn ngang trong `.gdv-table-outer`).

> Dữ liệu nguồn 10/2026 có **4 dòng tiêu đề trước hàng header** (header nằm ở dòng 6) — khi đọc file bằng script phải dò hàng chứa `Số HSBT` thay vì giả định `header=0`.
> Cột `Tên garage (thường gọi)` có **69 HS ghi "TNDS"** và cột `Trạng thái hồ sơ` có **22 HS ghi "TNDS"** — đây là cách nhập của hệ thống nguồn cho hồ sơ TNDS, không phải lỗi hiển thị của dashboard.

## Engine Đợt 2 — 5 báo cáo bổ sung (11/2026)

Tất cả gắn vào **tab sẵn có**, không thêm nút tab:

| # | Báo cáo | Hàm dựng HTML | Gắn vào |
|---|---------|---------------|---------|
| ~~3~~ | ~~Dòng chảy hồ sơ theo tháng~~ | **ĐÃ BỎ 04/12/2026** — `flowSection()` + `computeFlowStats()` xoá hẳn cùng chart `chart-flow-ps` (người dùng yêu cầu). Lấy lại từ commit trước 04/12/2026 | — |
| 11 | Gara: doanh thu + chất lượng phối hợp | `garageSection(s)` ← `computeGarageStats()` | **mục 4** tab Tiến độ & Hồ sơ tồn (11/2026 gộp với BC1) |
| 10 | Tần suất tổn thất theo xe / khách hàng | `repeatSection(s)` ← `computeRepeatStats()` | **mục 6–7** tab Kiểm soát rủi ro |
| 13 | Công nợ & dòng tiền bồi thường | `debtSection(s)` ← `computeDebtStats()` | **mục 8–9** tab Kiểm soát rủi ro |
| 12 | Chất lượng dữ liệu khai báo | `dataQualitySection(s)` ← `computeDataQuality()` | **mục 5** tab Tiến độ & Hồ sơ tồn |

Các hàm `*Section(s)` **trả về chuỗi HTML** để hàm render của tab nối vào `innerHTML`; hàm nào cần biểu đồ thì tự `setTimeout(...,10)` bên trong (timer chạy sau khi chuỗi đã gắn vào DOM nên canvas chắc chắn tồn tại). Engine Đợt 2 **không** nằm trong `computeStats()` — mỗi section tự tính từ `s.rows` để tab nào không mở thì cũng không tốn gì thêm ngoài 1 lượt duyệt mảng.

### Bốn quyết định dễ bị "sửa nhầm" — đừng đảo lại

1. ~~**Tháng đầu dải bị loại khỏi tỷ lệ cả kỳ**~~ — **không còn hiệu lực từ 04/12/2026**: `computeFlowStats` đã xoá cùng khối Dòng chảy hồ sơ theo tháng. Giữ lại ghi chép vì **cùng cái bẫy sẽ gặp lại** nếu sau này dựng bất kỳ thống kê theo tháng nào: file xuất của hệ thống cắt theo mốc ngày (bản 10/2026: *Từ ngày 01/01/2026*), nên các tháng đầu dải có hồ sơ tồn chuyển sang nhưng **0 hồ sơ duyệt BT** — tính cả vào thì tỷ lệ giải quyết ra **93,2%** (sai), loại đúng thì **102,8%** trên 10 tháng đủ dữ liệu.
2. **"Gara ảo" TNDS** (`computeGarageStats` + `isRealGara`/`NON_GARA`): 69 hồ sơ ghi `TNDS` vào ô tên gara (hồ sơ TNDS không qua gara). Người dùng đã chốt (11/2026) **giữ dòng này trong bảng** để tổng tiền khớp báo cáo doanh thu cũ → sau khi gộp BC1+BC4, dòng đó vẫn hiện nhưng mang cờ `fake:true`: tô xám nghiêng, **không chấm điểm phối hợp**, 3 cột thời gian để "–", và không tính vào `big`/`slowN`. Đừng xoá dòng, cũng đừng chấm điểm nó.
3. **Công nợ loại hồ sơ hủy và hồ sơ 0 đồng** (`computeDebtStats`): điều kiện thô "đã duyệt BT mà chưa trả tiền" trúng 112 HS, nhưng 83 HS đã hủy + 19 HS tiền ước = 0 → công nợ thật chỉ **10 HS / 40 tr**. Số bị loại hiện ở chân bảng.
4. **Điểm tin cậy dữ liệu chỉ tính lỗi mức bản ghi** (`computeDataQuality`): mục gắn `noScore:true` vẫn hiện trong bảng nhưng không trừ điểm — gồm "nguyên nhân dồn vào 1 giá trị" (91,8% × trọng số 0,6 sẽ kéo điểm xuống 34/100, vô nghĩa vì đó là thói quen khai báo chứ không phải bản ghi lỗi) và "giám định chi tiết trước khi mở HSBT" (43,3%, hợp lệ về nghiệp vụ). Có `noScore` thì điểm ra **93,8/100**.

### Ngưỡng và hằng

- `GQ_MIN_HS = 5` — gara dưới 5 hồ sơ không được gắn nhãn đánh giá (trung vị vô nghĩa). Nhãn: `w2.med ≥ 20` → "Chậm quyết toán", `≥ 12` → "Quyết toán hơi chậm"; `w1.med ≥ 10` → "Chậm gửi báo giá", `≥ 5` → "Báo giá hơi chậm"; không dính gì → "Phối hợp tốt".
- Tần suất xe: bảng liệt kê xe **≥2 vụ**; cột *Khoảng cách 2 vụ gần nhất* tô đỏ khi ≤15 ngày, vàng 16–30 ngày (dấu hiệu tách vụ / trùng hồ sơ). Khách hàng: ngưỡng **≥5 hồ sơ**.
- Công nợ chia 3 dải tuổi nợ: <7 · 7–29 · ≥30 ngày, tính từ Ngày duyệt bồi thường đến `dataAsOf()`.
- **Bảng 9 "Hồ sơ tạm ứng"** (số mục 8 → 9 từ 04/12/2026) (tên cũ "Tạm ứng chưa thu hồi"; sửa 24/11/2026 theo yêu cầu người dùng): 2 cột cuối đổi nghĩa — **Còn phải trả** = `Tiền ước/duyệt BT` − `Tiền TƯ cho KH` (cột AZ − BB), **Đã bồi thường** = `Tiền BT đã trả cho KH` (cột BA, qua `traKhOf`). Hai cột cũ "Đã thu hồi" (`a.thu`) / "Còn phải thu" (`a.con`) **không bị xoá khỏi engine** — `a.con` vẫn là nguồn của `D.advCon` in ở dòng tiêu đề "… còn treo X tr". Mục đích 2 cột mới: hai số **bằng nhau** nghĩa là tạm ứng đã được khấu trừ ngay khi trả nốt, không phải khoản còn treo thật. Dữ liệu 10/2026: cả 3 hồ sơ (đều của HUONGNV, mỗi HS tạm ứng 45 tr) đều bằng nhau — 105/105, 105/105, 30/30 tr. Cờ `a.settled` = `traKH > 0 && conTra − traKH <= 0` (đã trả nốt phần còn lại → tạm ứng coi như đã khấu trừ): hồ sơ `settled` **bỏ tô đỏ** cột Còn phải trả, và dòng tiêu đề nay in **3 số** thay cho câu "còn treo X" cũ — tổng tạm ứng chưa ghi nhận thu hồi (`advCon`) · **thực tế còn treo** (`advTreoN`/`advTreoTien`, cộng `a.con` của hồ sơ chưa settled) · số hồ sơ đã khấu trừ (`advSetN`/`advSetTien`). Dữ liệu 10/2026 ra "3 hồ sơ … (135,0 tr) · thực tế còn treo 0 hồ sơ · 3 hồ sơ đã khấu trừ khi trả nốt (135,0 tr)" — câu cũ "còn treo 135,0 tr" là **sai**, đừng khôi phục. ⚠️ Chỉ trừ `Tiền TƯ cho KH`, **không** cộng `Tiền TƯ cho GR` (đúng cột BB người dùng chỉ định; dữ liệu 10/2026 không có HS nào tạm ứng cho gara).
- **Bộ lọc bảng 9** (24/11/2026, người dùng chốt): hồ sơ vừa có `Tiền BT đã trả cho KH` > 0 (cột BA) **vừa có** `Số ngày tồn` = 0 (cột BK, dùng `isResolved`) thì **không đưa vào bảng** — đã tất toán, tạm ứng nằm trong lần trả cuối. Biến `advDone` đếm số hồ sơ bị loại, in ở dòng tiêu đề và chân bảng. Dữ liệu 10/2026: **cả 3 hồ sơ đều rơi vào diện này** → bảng rỗng; khối **vẫn hiện** (đã bỏ guard `D.adv.length?…:''`) với dòng "Không còn hồ sơ tạm ứng nào phải theo dõi · đã loại 3 hồ sơ tất toán xong" — cố ý, để mục đó không biến mất khỏi tab mà không rõ lý do. Đã kiểm 2 ca biên bằng hồ sơ giả: BA = 0 & BK > 0 → **giữ**, tô đỏ; BA > 0 & BK > 0 → **giữ**, không tô đỏ. ⚠️ Hồ sơ `Đã hủy` mà BA > 0 và BK = 0 **cũng bị loại** (14H02794 của dữ liệu 10/2026) vì điều kiện đọc theo cột BA, không đọc `Trạng thái hồ sơ`.

### Đo thật (dữ liệu 10/2026 — 2.200 HS)

Gara: **74/138 gara có ≥5 HS**, trong đó **27 gara** có dấu hiệu chậm, giữ **5,23 tỷ** tiền ước/duyệt; chậm báo giá nặng nhất là Garage Hoàng Anh Đông Triều (trung vị 47 ngày, 132 HS) và Garage Minh Tân Auto (50 ngày); chậm quyết toán: Garage auto Tiến Đạt 18 ngày, Vinfast Hạ Long 17, Ford Quảng Ninh 16,5. Tần suất: 416 xe ≥2 vụ (962 HS / 8,14 tỷ), 102 xe ≥3, 23 xe ≥4; 39 khách hàng ≥5 HS. Công nợ: 10 HS / 40 tr; tạm ứng 3 HS / 135 tr (từ 24/11/2026 cả 3 bị bộ lọc BA>0 & BK=0 loại khỏi bảng tạm ứng, còn **0 HS**); cứu hộ 19 HS / 60 tr. Chất lượng dữ liệu: **93,8/100**.

> **Thanh tab**: giai đoạn 8 nút phải nâng mốc xuống hàng lên 1400px; **từ khi gom còn 5 nút (11/2026) đã trả về 1150px**. Đo thật với 5 nút: 1878px và 1378px không cần co (khoảng hở tiêu đề↔tab 557px / 57px) · 1228px `tt-c1+c2` · ≤1150px topbar wrap. Mọi bề ngang `overflowX = 0`, không phải dùng `tt-scroll`.

## Bảng 3 tab Tiến độ — DANH SÁCH HỒ SƠ TỒN CALLCENTER (sheet `Ton Callcenter`, 12/2026)

**Thay hẳn** bảng "3. DANH SÁCH HỒ SƠ TỒN — TOÀN BỘ, XẾP THEO SỐ NGÀY TỒN" (yêu cầu người dùng 04/12/2026). Hàm `ccListSection()` dựng HTML, `renderStages` nối vào đúng vị trí cũ.

| Thành phần | Vai trò |
|---|---|
| `GDRIVE_CC_GID='145178034'` | Sheet **Ton Callcenter** — sheet **thứ 4** cùng file Google Sheet (`XCG05_HSBT` · `ty-le-bt` · `DoanhthuKenh` · `Ton Callcenter`) |
| `CC_SHEET_NAME='ton callcenter'` | Tên sheet (lowercase) dùng khi nạp từ file `.xlsx` ở máy → `extractSideSheets` → `PACK_CC` |
| `loadCallcenterSheet()` | `PACK_CC` có thì dùng luôn; không thì đọc **CSV xuất bản** `pub?gid=145178034`. Lỗi → `CC_DATA=[]`, `CC_SRC='err'` |
| `_ccAoaToRecs(aoa)` | Dò hàng header (ô `STT` / `Biển số xe`) rồi đổi sang mảng object khoá viết HOA — **dùng chung cho cả 2 đường đọc** |
| `CC_COL` | Danh sách **tên cột** được chấp nhận, đọc theo header **không theo chỉ số cột** |
| `_applyCCRecs` · `_refreshCCSection()` | Nạp vào `CC_DATA` rồi vẽ lại **riêng khối này** (`el.replaceWith`), không gọi `renderAll()` để khỏi vẽ lại 9 biểu đồ |
| `ccWait(d)` · `_ccAsOf()` | Số ngày chờ = từ **Ngày tiếp nhận** đến **hôm nay** |
| `normPlateLabel(v)` | Sheet ghi biển số liền (`14K17055`) → chèn dấu (`14K-170.55`) cho dễ đọc |
| `CC_WARN_DAYS=15` · `CC_NEAR_DAYS=11` | >15 ngày → nền đỏ + chip **"Trình HỦY ngay"** · 11–15 → nền cam **"Sắp tới hạn 15 ngày"** |

**Mục đích nghiệp vụ** (khác hẳn bảng hồ sơ tồn thường): nhắc GĐV phải **trình HỦY** những xe đã nằm lâu trên danh sách Callcenter mà chưa mở được HSBT. Tiêu đề khối tự dồn theo GĐV: *"17 hồ sơ quá 15 ngày — PHẢI TRÌNH HỦY (HUONGNV 9 · TUYENLM 4 · DUYNT 2 · TUNGHX 2)"*.

- Cột sheet: `STT` · `Vùng` · `Mã phòng ban` · `Số ID Call` · `Biển số xe` · `Mã đơn vị gốc` · `Ngày tiếp nhận` · `Số HSBT` · `Ngày mở` · `Mã GĐV` · `Tình trạng` · `Phân loại`. Hai cột `Số HSBT`/`Ngày mở` thường **rỗng** (chưa mở hồ sơ) → in "chưa mở HSBT".
- ⚠️ **Mốc đếm ngày là HÔM NAY, không dùng `dataAsOf(RAW)`** như các engine khác — đây là danh sách việc đang chờ làm nên phải so với lúc mở trang. Mốc được in ngay trên tiêu đề ("Tính đến ngày 04/12/2026") để người đọc thấy mình đang so với ngày nào. Đừng "sửa cho nhất quán" với `dataAsOf`.
- ⚠️ Đọc qua **CSV xuất bản**, không qua gviz: gviz đoán kiểu cột rồi trả `null` cho ô lệch kiểu — `Số ID Call` là dãy 14 chữ số, `Ngày tiếp nhận` là chữ `"24/09/2026"`. Cùng cái bẫy đã ghi ở mục Đợt 3.
- Dòng thiếu `Ngày tiếp nhận` để trống cột ngày chờ (không suy đoán) và được đếm riêng ở tiêu đề.
- Khối **vẫn hiện** khi chưa đọc được sheet (`CC_SRC==='err'`) kèm câu hướng dẫn — cố ý, để mục 3 không biến mất khỏi tab mà không rõ lý do. Đây là trạng thái gặp ở máy bị Trellix chặn Google: nạp `Dulieu.xlsx` **có kèm sheet `Ton Callcenter`** thì khối chạy lại bình thường.
- Đo thật (04/12/2026, CSV xuất bản): **24 dòng**, 17 dòng quá 15 ngày (17 chip "Trình HỦY ngay"), 1 dòng sắp tới hạn, `CC_SRC='pub'`.

## Drill-down bảng tổng hợp hồ sơ tồn theo GĐV (12/2026)

Bấm vào con số ở **11 cột ngay sau cột "Mã GĐV"** của bảng *TỔNG HỢP HỒ SƠ TỒN THEO GIÁM ĐỊNH VIÊN (NV XO)* (tab **Theo GĐV**, `renderGdv`) → mở hộp liệt kê đúng những hồ sơ đã tạo ra con số đó.

> Người dùng gọi bảng này là "bảng ở tab Tổng quan" — thực tế nó nằm ở tab **Theo GĐV** (`#tab-gdv`); chỉ có **một** bảng mang tên đó nên không có gì nhầm lẫn.

| Thành phần | Vai trò |
|---|---|
| `GDV_DRILL` | 11 khoá, mỗi khoá có `lab(y)` (tiêu đề hộp), `desc(y)` (câu giải thích điều kiện lọc) và `f(r,b)` (vị từ lọc) |
| `drillNum(code,k,v)` | Dựng `<button class="drill-num" data-dg data-dk>`. **`v===0` thì in chữ số trơ**, không tạo nút (mở hộp rỗng là vô nghĩa) |
| `openGdvDrill(code,k)` · `closeGdvDrill()` | Dựng/xoá nội dung `#drill-overlay` |
| `hsDetailList(rows)` | Mảng hồ sơ bất kỳ → mảng chi tiết cùng hình dạng `cycle.tonDetail` (dùng `lastStage` + `dataAsOf`) |
| `hsDetailTableHTML(list)` | Bảng 15 cột — **nguyên là bảng "danh sách hồ sơ tồn" cũ**, giữ đủ bộ cột BC2/BC3 + thêm cột *Ngày mở HSBT* |
| `#drill-overlay` | `position:fixed`, `z-index:1200` (trên topbar 100, trên popup Trợ lý 1000). Đặt **TRONG `#dashboard`**, sau `<footer>` |

- 11 khoá theo đúng thứ tự cột: `tonNamTruoc` · `hsps` · `tongCanGQ` · `daGQ` · `g30` · `g30_45` · `g45_90` · `qua90` · `tnds_ton` · `vcx_ton` · `tongTon`.
- **Hàng `Tổng cộng` (tfoot) cũng bấm được**, mang `data-dg="*"` → lọc mọi hồ sơ có GĐV nằm trong `GDV_NAMES` (đúng tập hợp mà `gdvStats` dùng).
- ⚠️ **Điều kiện lọc PHẢI SAO Y `computeStats()`** — lệch một dấu là số in trong ô và số dòng trong hộp không khớp, người dùng phát hiện ngay. Hai mốc năm (`prevYearEnd`/`curYearStart`) lấy từ **đồng hồ máy**, đúng như `computeStats()`, không lấy từ dữ liệu. Có test bất biến: bấm hết mọi ô, số dòng phải bằng số in trong ô.
- ⚠️ Danh sách truyền vào `hsDetailTableHTML` **có thể chứa hồ sơ đã giải quyết** (cột *Đã giải quyết*, *HSPS*, *Tổng cần GQ*) → `ton` là `null`, cột *Số ngày tồn* in **"Đã GQ"** màu xanh và **không** tô cảnh báo. Đừng ép về 0.
- ⚠️ `.drill-num` là `<button>` **không phải `<a>`** (không có đường dẫn nào để đi tới; nút thì Tab tới được, Enter/Space bấm được) và màu chữ `inherit` — nếu đặt màu riêng sẽ phá các ô đã tô `hl-red`/`hl-amber` và màu inline của cột 30–45 / 45–90 ngày.
- ⚠️ `body.drill-lock{overflow:hidden}` chỉ bật **trong lúc hộp mở**. CLAUDE.md có ghi "không thêm overflow cho body" vì phá `position:sticky` của topbar — lúc hộp mở topbar nằm sau lớp phủ nên không ảnh hưởng, và `closeGdvDrill()` gỡ class ngay. Đã đo: đóng xong `overflowX` về 0.
- Một listener click + một listener keydown **uỷ quyền trên `document`** (bảng được dựng lại bằng `innerHTML` mỗi lần `renderAll()`, và không nhúng dữ liệu vào `onclick`). Đóng được bằng: nút ✕, bấm ra ngoài hộp, Esc.
- Số HSBT trong hộp **tự thành liên kết** sang BTXCG vì `#drill-overlay` nằm trong `#dashboard` → MutationObserver của `claimLinkInit()` bọc giúp, không phải sửa gì thêm.
- Đo thật (dữ liệu 03/12/2026 — 2.445 HS): **79 ô bấm được** (88 ô trừ 9 ô giá trị 0), **cả 79 ô đều khớp** số dòng; TUNGHX / *Tồn 2025 chuyển sang* = 36 dòng (36 liên kết HSBT); hàng Tổng cộng / *Tổng số* = 170 dòng. Hộp vừa khung ở 1600 / 1280 / 1100 / 780px và **full-bleed đúng 390×844** ở điện thoại, bảng cuộn **trong** hộp, `pageOverflowX = 0`, 0 lỗi JS.

## Engine Đợt 3 — doanh thu & TLBT theo kênh khai thác (11/2026)

Khối **"DOANH THU & TỶ LỆ BỒI THƯỜNG THEO KÊNH KHAI THÁC (MÃ KÊNH TỔNG)"** nằm trong tab **Tổng quan**, ngay sau bảng TLBT theo nghiệp vụ (`renderOverview` nối `kenhSection()` vào `#pane-overview`). Không thêm nút tab.

| Thành phần | Vai trò |
|---|---|
| `GDRIVE_KENH_GID='1569610723'` | Sheet **DoanhthuKenh**, **cùng file Google Sheet** với dữ liệu hồ sơ (3 sheet: `XCG05_HSBT` · `ty-le-bt` · `DoanhthuKenh`) |
| `loadKenhSheet()` | **Đường chính: CSV xuất bản** (`/d/e/${GDRIVE_PUB_ID}/pub?gid=…&output=csv`) — giống hệt cơ chế đọc dữ liệu hồ sơ |
| `_kenhCSV(text)` | Tự tách CSV, **giữ mọi ô ở dạng chuỗi gốc**. ⚠ Không đưa qua `XLSX.read`: SheetJS đổi `"1,310,999"` thành số `1310999`, mất dấu hiệu phân biệt ô chữ với ô số |
| `_loadKenhViaGviz()` · `window.ptiKenhCb` | Dự phòng JSONP gviz khi CSV xuất bản không dùng được (mở bằng `file://`, sheet chưa xuất bản) |
| `_applyKenhRecs(recs,src)` | Gom theo `KENH_TONG`; nhận cùng một dạng mảng object (khoá = tên cột viết HOA) từ cả 2 đường đọc |
| `KENH_COL` | Danh sách **tên cột** được chấp nhận — đọc theo header, **không dùng chỉ số cột** |
| `kenhScale(vals)` · `kenhMoney(v,scale)` | Quy ô tiền về **đồng** — xem mục định dạng số bên dưới |
| `kenhRevCheck()` · `KENH_TOL=0.10` | **Cửa kiểm soát**: so tổng `PHI_PS_LK` với doanh thu `XO` của sheet `ty-le-bt` |
| `computeKenhStats()` | Ghép doanh thu với phía bồi thường gom theo `Mã kênh tổng` (dùng chung `parseTon`/`isResolved`/`parseMoney`) |
| `kenhSection()` · `_refreshKenhSection()` | Dựng HTML (**chỉ 1 khối, không còn chart** từ 04/12/2026); vẽ lại khi **mỗi** sheet tải xong (`ptiTlbtCb` cũng gọi `_refreshKenhSection()`) |
| `KENH_ROWS_VIS=10` · `fitKenhRows()` | Khung `#kenh-table-scroll` chỉ cao đúng **10 mã kênh** rồi cuộn dọc — xem mục "Khung cuộn 10 dòng" bên dưới |

### ⚠️ Định dạng số của sheet DoanhthuKenh — đã đối chiếu 2.782/2.782 ô (22/11/2026)

Bản xuất của hệ thống ghi số có **dấu phẩy phân nhóm nghìn** (`1,310,999`) — **giống sheet `XCG05_HSBT`**. File Google Sheet đang ở locale VN (phẩy = dấu thập phân) nên mỗi ô rơi vào 1 trong 3 dạng:

| Chuỗi gốc | Google Sheet lưu thành | Đọc về đồng |
|---|---|---|
| `1,310,999` (≥2 nhóm phẩy → vô hiệu) | **CHỮ**, đủ chữ số | bỏ phẩy → `1310999` |
| `437,000` (1 nhóm phẩy) | **SỐ** `437` (bị chia 1.000) | `437 × 1.000` |
| `43,700` | **SỐ** `43,7` | `43,7 × 1.000` |
| `131,101` | **SỐ** `131,101` | `131,101 × 1.000` |

- Ô chữ **không mất chữ số nào** — chỉ **gviz** làm rỗng chúng: gviz gán kiểu cho cả cột theo số đông rồi trả `null` cho mọi ô lệch kiểu. Cột `PHI_PS_LK` có 1.445 ô số / **1.337 ô chữ** → đọc qua gviz mất 1.337 ô = **99,2% doanh thu** (tổng chỉ còn 253 tr/32,46 tỷ = 0,8%). ⚠️ **Đây chính là cái bẫy đã ghi ở mục "Vì sao không chỉ dùng gviz"** — áp dụng y nguyên cho sheet này, nên phải đọc bằng CSV xuất bản.
- Hệ số ×1.000 xác định **theo cả cột** (`kenhScale`), không đoán từng ô: ô số của cột đều < 1.000 → cột đang bị chia 1.000. Sheet về sau được dán lại thành số đồng thật (max ≥ 1.000) thì hệ số **tự về 1**, không phải sửa code.
- Ô 1 nhóm phẩy: ô chữ `131,101` và ô số `131,101` cho **cùng kết quả** (`131×1000 + 101`) nên không cần phân biệt.
- Đã kiểm chéo bằng quan hệ **thuế = 10% phí** trên toàn bộ dòng: 230 ô nguyên mơ hồ (`437` có thể là 437 hay 437.000) **đều** khớp nhánh ×1.000, không ô nào khớp nhánh ×1.
- ✅ **Chạy lại từ 04/12/2026** — sheet đã xuất bản lại; đo thật `pub?gid=1569610723` → **200 · 715.124 byte**, `kenhScale` tự nhận **1000**, tổng `PHI_PS_LK` = **33,882 tỷ**, 21 mã kênh (hợp của 2 nguồn), TLBT chung **62,8%**. Giai đoạn 01/12 → 04/12/2026 sheet bị đóng nên khối này đi qua gói `data/Dulieu.enc` (nay đã gỡ).
- ✅ **Sheet đã được xuất bản (23/11/2026)**: người dùng chọn *Tệp ▸ Chia sẻ ▸ Xuất bản lên web ▸ **Toàn bộ tài liệu** ▸ CSV*, `GDRIVE_PUB_ID` **không đổi**. Đo lại ngay sau đó: `pub?gid=1569610723` → **200**, 2.782 dòng, `kenhScale` tự nhận **1000**, tổng `PHI_PS_LK` = **33,119 tỷ**, 13 mã kênh — khớp số đã đo trước đó. Không phải sửa dữ liệu trong sheet, cũng không phải sửa code. Trang vẫn phải chạy qua https (GitHub Pages) vì CSV xuất bản không cho `Origin: null` của `file://`.

### ⚠️ Cửa kiểm soát doanh thu — đừng bỏ

`showRev = rv.ok` (lệch ≤ `KENH_TOL` = 10% so với doanh thu XO của `ty-le-bt`). Không khớp → **cột Doanh thu / Tỷ trọng DT / TLBT để trống** + `.note-box` nêu đúng nguyên nhân theo đường đọc (`src==='gviz'` → hướng dẫn xuất bản sheet; `src==='pub'` → nhắc kiểm cột và kỳ số liệu); phía bồi thường vẫn hiện đủ. Không đối chiếu được (sheet `ty-le-bt` chưa tải) cũng **ẩn** — hiện số sai còn tệ hơn để trống. Lý do phải có cửa này: **cùng một sheet**, đọc qua gviz ra **0,8%** còn đọc qua CSV xuất bản ra **102,0%**.

Ngưỡng 10% (không phải 5%): `PHI_PS_LK` = 33,119 tỷ còn "D.thu năm nghiệp vụ" của `ty-le-bt` = 32,464 tỷ → lệch **+2,0%** do khác mốc ghi nhận (`PHI_PS` 33,119 · `PHI_BH` 33,223 · `PHI_TT` 32,147 tỷ), không phải lỗi đọc.

### Ghi chú nội dung

- Sheet kênh là **dòng chi tiết cán bộ × mã nghiệp vụ** (2.782 dòng, 13 mã `KENH_TONG`), không phải bảng đã tổng hợp → báo cáo **tự gom về mã kênh tổng**; cột tiền dùng `PHI_PS_LK` (phí phát sinh lũy kế, **chưa VAT**). Dòng thiếu mã kênh vẫn vào nhóm `(Không xác định)` để tổng khớp; chỉ bỏ dòng rỗng hoàn toàn của CSV.
- Bảng 12 cột: Mã kênh tổng · Tên kênh · Doanh thu phí LK · Tỷ trọng DT · Số HSBT · Tiền ước/duyệt BT · Tỷ trọng BT · TLBT % · Đã GQ · Đang tồn · Tồn ≥90 (+ `tfoot` TỔNG).
- ⚠️ **Chart `chart-kenh-bt` đã bỏ 04/12/2026** (người dùng yêu cầu) — cả 2 nhánh cũ (có doanh thu → cột doanh thu + đường TLBT `_buildDualNvBtChart`; chưa có → cột tiền BT + số HS `buildBar`) đều đã xoá, cùng biến `top` và nhánh `if(next…)next.remove()` trong `_refreshKenhSection()`. ⚠️ **Đừng khôi phục nhánh `remove()` đó**: `kenhSection()` nay trả về **đúng 1 khối**, phần tử đứng sau nó là khối **Infographic** — xoá đi là mất Infographic. `_buildDualNvBtChart` vẫn dùng cho `chart-nv-bt` (bảng TLBT theo nghiệp vụ), đừng xoá.

#### Khung cuộn 10 dòng của bảng kênh (04/12/2026)

| Thành phần | Vai trò |
|---|---|
| `#kenh-table-scroll` | Chính `.gdv-table-outer` của bảng, thêm `overflow-y:auto`; `max-height` **do JS gán inline** |
| `KENH_ROWS_VIS=10` | Số mã kênh hiện trong khung trước khi phải cuộn (người dùng chốt 10; dữ liệu 12/2026 có 21 mã) |
| `fitKenhRows()` | Cộng chiều cao **thật** của đúng 10 hàng đầu + `thead` + `tfoot` + 4px rồi gán `max-height`. Dưới 10 hàng → xoá `max-height` (không cuộn) |
| `_kenhFontsBound` | Đo lại **sau `document.fonts.ready`** — lần render đầu webfont Be Vietnam Pro chưa tải, hàng đo hụt (cùng cái bẫy của `syncDashTableHeight`) |

- Gọi ở 3 chỗ: `setTimeout(fitKenhRows,10)` trong `kenhSection()` (chạy cả khi `_refreshKenhSection()` vẽ lại sau khi sheet tải xong) · trong handler `resize` chung với `fitTopTabs()` (debounce 120ms) · trong `switchTab('dashboard')`.
- ⚠️ **Phải đo lại khi `resize`**, không đặt một số px cứng: bề ngang hẹp làm ô "Tên kênh" xuống 2 dòng nên chiều cao đo ở màn rộng chỉ còn chứa **7 dòng**. Đo thật: 1600/1280px → `max-height 230px`, ≤1100px → `286px`, **cả 4 bề ngang đều hiện đúng 10 dòng**.
- ⚠️ `fitKenhRows()` **thoát sớm khi đo ra 0** (tab đang `display:none`) và giữ `max-height` cũ — vì thế mới cần gọi lại trong `switchTab('dashboard')`.
- `thead`/`tfoot` dính mép khung (`position:sticky` top/bottom). `table.gdv` dùng `border-collapse:collapse` nên ô sticky **mất viền** → vẽ lại bằng `box-shadow:inset` (2 rule CSS đặt ngay sau `.gdv-report-footer`). Dòng **TỔNG CỘNG** vì vậy luôn thấy được dù đang cuộn giữa bảng.
- Dòng cuối `gdv-report-footer` tự thêm câu "Bảng hiển thị 10 mã kênh đầu, cuộn trong khung…" khi số mã > 10.
- ⚠️ **TLBT ở bảng này = Tiền ước/duyệt BT ÷ Doanh thu phí lũy kế** → **số ước tính nội bộ**, cố ý khác TLBT chính thức của `ty-le-bt` (tính theo bồi thường thực trả năm nghiệp vụ): 60,3% so với 49,18%. Đã ghi rõ ở `gdv-report-footer`.
- ⚠️ `KENH_NAME` **chỉ điền tên cho mã đã đối chiếu được** bằng cột `Mã kênh bán` của chính dữ liệu hồ sơ (NHK = RBSEA/RBVIB/RBVCB/OCVIETIN… → ngân hàng; SH = SH.TOYOTA/SH.FORD… → showroom). Mã chưa rõ (`DKPTI`, `HHI`, `KHCL`, `PTI.KTTT`, `CILC.H`, `KHNN`, `MWG`, mã số) **giữ nguyên mã, không đoán tên**; `title=` của ô mã liệt kê các mã kênh bán thuộc kênh đó.

### Đo thật (dữ liệu 19/11/2026 — 2.334 HS · sheet kênh 2.782 dòng)

Đọc qua CSV xuất bản: doanh thu **33,119 tỷ** (102,0% mốc `ty-le-bt`), tiền ước/duyệt BT **19,968 tỷ**, TLBT chung **60,3%**, 20 mã kênh (hợp của 2 nguồn). Theo kênh: 00.GARAGE DT 10,268 tỷ / BT 4,889 tỷ / **TLBT 47,6%** · SH 8,219 / 5,562 / **67,7%** · VNPOST 6,688 / 2,922 / **43,7%** · NHK 3,705 / 2,768 / **74,7%** · DKPTI 1,751 / 1,110 / **63,4%** · KHONG_KENH_KT 1,600 / 1,698 / **106,1%**. Đọc qua gviz: 0,8% → hiện cảnh báo, cột doanh thu/TLBT để trống, phía bồi thường vẫn đủ 2.334 HS. Cả 2 đường: **0 lỗi JS**, `pageOverflowX = 0` ở 1600/1280/1100/780/390px.

> **Cách kiểm lại ô thật khi nghi số sai** (không cần trình duyệt): `curl -L "https://docs.google.com/spreadsheets/d/<ID>/export?format=xlsx" -o book.xlsx` rồi đọc `xl/worksheets/sheet3.xml` + `xl/sharedStrings.xml` bằng `zipfile` — ô `t="s"` là **chữ**, ô không có `t` là **số**. Đây là cách duy nhất thấy được ô nào là chữ, ô nào là số; `gviz` và CSV đều đã qua một lớp xử lý. `/export` chạy được bằng `curl` nhưng **không** dùng được trong trình duyệt (redirect 307 thiếu header CORS).

## Nhóm giải pháp 4 tab CLDV — liên thông số liệu từ tab Tiến độ & tab Kiểm soát rủi ro (11/2026)

`cldvActionSection(s)` trả về chuỗi HTML, được `renderCLDV` nối vào `innerHTML` **ngay trước khối "Kết luận & Mục tiêu kế hoạch kỳ tới"**. Mục đích: 3 nhóm đầu đề xuất theo hướng chung, nhóm 4 lấy đúng kết quả **đã đo** ở 2 tab kia và gắn mỗi con số với *một việc làm — khâu chủ trì (Make/Check/Validate) — chỉ tiêu đo — kỳ hạn*.

| Khối | Nguồn dữ liệu | Nội dung |
|---|---|---|
| KPI (8 ô) | `s.cycle`, `s.risk`, `computeGarageStats`, `computeDataQuality`, `computeDebtStats` | Nghẽn số 1/2 · HS đứng yên >30 ngày · gara chậm/tổng gara ≥5 HS · HS cần rà soát ngay · tiền tiết kiệm · công nợ · điểm tin cậy dữ liệu |
| 4.1 Điểm nghẽn theo chặng | `s.cycle.legs` (top 6 theo TB) | Cột TB/Trung vị/Mốc nội bộ/Vượt mốc/% chu kỳ + **Sáng kiến** lấy từ `CLDV_LEG_FIX` (khoá = `lab` của chặng) + chỉ tiêu `Math.max(sla, avg×0,7)` |
| 4.2 Tồn dừng ở bước nào | `s.cycle.flow` (top 6 theo số HS) | Kèm chip "Khâu phải xử lý tiếp" (`STAGE_NEXT`) + **Việc phải chốt** từ `CLDV_FLOW_FIX` (khoá = tên bước dừng) |
| 4.3 Gara cần siết cam kết | `computeGarageStats().big` lọc `slow`, top 10 theo tiền | Hành động dựng bởi `cldvGaraAct(g)` — tự chèn trung vị báo giá/quyết toán và số HS tồn của chính gara đó nên mỗi dòng khác nhau |
| 4.4 Sáng kiến rủi ro – công nợ – dữ liệu | `s.risk`, `computeDebtStats`, `computeRepeatStats`, `computeDataQuality` | Mảng `riskIdeas` dựng động: lý do giảm trừ lớn nhất · giảm trừ không ghi lý do · HS dấu hiệu mức cao · công nợ · tạm ứng · xe ≥4 vụ/khách ≥5 HS · 2 lỗi nhập liệu nặng nhất (bỏ mục `noScore`) |

- **Không thêm biểu đồ** (tab CLDV vẫn đúng 6 chart): mọi số ở đây đã có biểu đồ tương ứng ở 2 tab nguồn, vẽ lại là lặp đúng theo nguyên tắc tối ưu 11/2026.
- Dùng lại hệ bảng `.gdv-report-wrap` / `table.gdv` / `.own-badge` / `.flag-chip` của 2 tab kia; CSS nới ô ở dòng `#tab-tiendo … ,#tab-cldv table.gdv` + 2 rule riêng cho ô `td.left` (câu dài: `white-space:normal`, `vertical-align:top`).
- Thêm tiêu chí mới cho một chặng / một bước dừng thì **phải thêm khoá vào `CLDV_LEG_FIX` / `CLDV_FLOW_FIX`**, nếu không ô sáng kiến rơi về câu mặc định.
- Khối **Kết luận** cũng được nối thêm 4 mục mốc lấy từ `s.cycle`/`s.risk` (biến `CY`, `RK`, `bn1`, `bn1Tgt`, `cycMed`, `cycTgt`) — cố ý **chỉ đọc 2 trường đã tính sẵn trong `computeStats()`**, không gọi lại engine để khỏi thêm lượt duyệt mảng.
- Đo thật (dữ liệu 10/2026 — 2.200 HS, as-of 29/10/2026): 4 bảng = 6 + 6 + 10 + 8 dòng; KPI ra đúng số của 2 tab nguồn (nghẽn 13,6 / 13,5 ngày · 50 HS đứng yên >30 ngày · 27/74 gara chậm giữ 5,231 tỷ · 80/296 HS dấu hiệu · công nợ 10 HS / 39,9 tr · 93,8/100). `pageOverflowX = 0` ở 1600 / 1280 px và ở 390px (bảng cuộn trong `.gdv-table-outer`), 0 lỗi JS.

## Trợ lý ảo GĐV (popup "💬 Trợ lý GĐV")

Popup hỏi–đáp quy trình giám định – bồi thường XCG của PTI và tra hồ sơ trong dữ liệu đang tải. **Chạy offline, không gọi AI/Internet** (phương án A: tra cứu bộ tri thức soạn sẵn). Không phải tab — **không** thêm vào `switchTab()`/thanh tab.

- **Vị trí DOM**: `#tl-fab` (nút nổi) + `#tl-panel` (khung chat) nằm **bên trong `#dashboard`**, sau `<footer>` → chỉ hiện khi dashboard hiện (ẩn ở màn đăng nhập/upload/loading). `position:fixed`, z-index 1000/1001 (> topbar 100 > thanh tab 90). Màn hình ≤600px: panel phủ toàn màn hình, `#dashboard.tl-open` ẩn nút nổi.
- **Logo robot AI** (09/2026): SVG vẽ 1 lần trong `<symbol id="tl-bot-art">` (ngay sau `#tl-fab`), dùng lại bằng `<svg class="tl-bot"><use href="#tl-bot-art"/></svg>` ở nút nổi và header popup. Mắt chớp + đèn ăng-ten đổi màu bằng SMIL `<animate>` (chạy được qua `<use>`, CSS thì không); nút nổi nhún nhẹ `tlBob`, rung `tlWiggle` khi hover, tắt khi `prefers-reduced-motion`.
- **Điện thoại ≤600px** (09/2026): panel phủ toàn màn theo `visualViewport` (`tlFitViewport()` gán `--tl-vh`/`--tl-top` → khung co lại khi bàn phím bật, ô nhập không bị che); ô nhập `font-size:16px` (nhỏ hơn thì iOS tự phóng to trang); không tự focus ô nhập khi mở. Bảng trong câu trả lời: `tlFitTables()` chuyển sang **dạng thẻ** (`table.tl-stack`, mỗi dòng 1 thẻ, mỗi ô "nhãn cột : giá trị" qua `data-label` do `tlLabelTable()` gắn + bọc `span.tl-cv`) khi bảng tràn ngang hoặc có ≥3 cột và ô chữ >45 ký tự; bảng 2 cột ngắn giữ dạng bảng. Chạy lại khi resize/xoay màn hình. Máy tính không đổi.
- **Hỏi bằng giọng nói** (09/2026): nút micro `#tl-mic` giữa ô nhập và nút Gửi, dùng Web Speech API (`SpeechRecognition || webkitSpeechRecognition`, `lang='vi-VN'`, `interimResults`). Trình duyệt không hỗ trợ (Firefox) → nút ẩn. Đang nghe: nút đỏ nhấp nháy, chữ tạm hiện trong ô nhập; nói xong tự gửi qua `tlAsk()`. `tlVoiceNorm()` ghép biển số đọc rời ("14 A 123 chấm 45" → `14A12345`) và bỏ dấu câu cuối. Lỗi quyền micro/mạng/không có micro → tin nhắn hướng dẫn (không lưu vào lịch sử). Đóng popup/Esc khi đang nghe → `tlVoiceCancel()` huỷ, không gửi. ⚠️ Chrome/Edge gửi **âm thanh** lên máy chủ nhận dạng của trình duyệt (cần Internet) — phần trả lời vẫn tra offline; trang phải chạy qua https (GitHub Pages) hoặc file:// mới xin được quyền micro. Kiểm thử headless phải giả lập **cả** `SpeechRecognition` lẫn `webkitSpeechRecognition` (Chrome có sẵn bản không tiền tố).
- **Đọc thành tiếng Việt** (12/2026): nút **🔊/🔇 trên header popup** bật/tắt **tự đọc** câu trả lời (lưu `pti_ai_tts`), nút **`🔊 Đọc`** cuối mỗi câu trả lời để nghe lại riêng tin đó. Dùng `window.speechSynthesis` với giọng `vi-*` có sẵn trong máy — **chạy tại chỗ, không gửi gì ra ngoài** (khác micro: micro gửi âm thanh lên máy chủ nhận dạng của trình duyệt). Không có bộ đọc → ẩn nút, không gắn nút Đọc; có bộ đọc mà **thiếu giọng tiếng Việt** → vẫn đọc bằng giọng mặc định kèm **một** lời nhắc cài giọng. Hàm: `tlTtsVoice` · `tlSayAbbr` · `tlSayFromNode` · `tlSayClean` · `tlSayChunks` · `tlSpeakNode` · `tlSpeakStop` · `tlSayMsg` · `tlSayAttach` · `tlTtsToggle` · `tlTtsBtnUi`; CSS `.tl-say` / `.tl-say-row` / `.tl-hbtn.off` / `.tl-hbtn.speaking`.
  - ⚠️ **Chia nhỏ ≤170 ký tự mỗi utterance** (`TL_TTS_CHUNK`): Chrome tự cắt ngang utterance dài quá ~15 giây. Tổng cắt ở `TL_TTS_MAX` = 6.000 ký tự rồi nói "Phần còn lại mời bạn xem trên màn hình" — bảng hồ sơ tồn đọc hết sẽ mất hàng chục phút.
  - ⚠️ Nút `🔊 Đọc` **chèn vào DOM sau khi gán `innerHTML`**, nên không lọt vào `TL_LOG`/localStorage (đã đo `logSaved = false`). `tlPush` lưu chuỗi `html` gốc chứ không lưu `d.innerHTML` — giữ nguyên tính chất này.
  - Bấm nút header **khi đang đọc** = **dừng ngay**, không đổi thiết lập tự đọc. Đóng popup, Esc, ⟲ Xoá hội thoại và **bật micro** đều gọi `tlSpeakStop()` (bật micro mà không dừng thì máy nghe lại chính tiếng trợ lý).
  - **Chuẩn hoá trước khi đọc** (`tlSayFromNode` + `tlSayClean`): bỏ chip/nút · bảng đọc theo "tên cột + giá trị" · `.tl-kv` đọc "nhãn: giá trị" và **bỏ hẳn cặp có ô `–`** (đừng đọc "Ngày tai nạn: gạch") · `.tl-rec-h` phải ngắt dòng giữa biển số và thẻ số ngày tồn (không thì "14A-123.45" dính "95 ngày" thành dãy số vô nghĩa) · số HSBT đầy đủ → "hồ sơ số 0001423" · `1.234.567` bỏ dấu nghìn · `1.2 tr` → "1 phẩy 2 triệu" · `17.1.2c` / biểu mẫu `20.35` → "chấm" · biển số đọc rời · `≥ ≤ → · / %` đọc thành chữ · mở rộng 29 viết tắt trong `TL_SAY_ABBR` (HSBT, GĐV, TNDS, VCX, ĐNTT, TLBT…).
  - ⚠️ Biên từ của `TL_SAY_ABBR` dùng lookbehind/lookahead `\p{L}` (hằng `TL_SAY_W`), **không dùng `\b`**: `\b` của JS chỉ hiểu `[A-Za-z0-9_]` nên `\bNĐ\b`, `\bTƯ\b` không bao giờ khớp. Có nhánh dự phòng `(^|[^A-Za-z0-9-])` cho Safari <16.4 (chưa có lookbehind).
  - ⚠️ **Kiểm thử headless phải `Object.defineProperty(window,'speechSynthesis',…)`** để thay bộ đọc: `speechSynthesis` là getter chỉ-đọc trên `Window`, gán thẳng bị **bỏ qua lặng lẽ** → test chạy với bộ đọc thật của Chrome (headless không có giọng nên 0 utterance) và dễ bị hiểu nhầm là lỗi code.
  - Đo thật (Chrome headless, 3 kịch bản — có giọng vi / không giọng vi / không có bộ đọc): **0 lỗi JS** ở cả 3; câu "Tỷ lệ khấu hao phụ tùng" ra **12 đoạn**, đoạn dài nhất **167 ký tự**, `lang = vi-VN`, giọng `Microsoft HoaiMy`, **không lẫn thẻ HTML**; tắt tự đọc thì câu trả lời mới không phát; `pti_ai_tts` ghi `1`/`0` đúng; thẻ hồ sơ (bảng + `.tl-kv`) đọc đủ 5 đoạn. Bề ngang: `overflowX = 0` ở 1400px và 390px, 4 nút header vừa khít (nút cuối phải 367 < 390).
- **Bộ tri thức**: `assets/tro-ly-gdv-kb.js`, nạp bằng `<script src>` ngay trước script chính. Khai báo `TL_META`, `TL_GROUPS` (13 nhóm — thêm `phaply` "Khung pháp lý" và `tinhhuong` "Tình huống thực tế" 09/2026), `TL_FORMS` (73 biểu mẫu BM.PTI.XCG.20.xx + NVXE039.01.xx), `TL_SLA_B4` (thời hạn Bước 4 theo số tiền), `TL_STATUS` (trạng thái phần mềm → bước quy trình + việc cần làm), `TL_KB` (147 mục). Thiếu file → trợ lý vẫn tra được hồ sơ.
- **Nguồn nội dung (ưu tiên quy trình PTI)** — toàn bộ nằm trên **Google Drive** (xem mục "Kho tri thức trên Google Drive" bên dưới; trước 11/2026 là `docs/Kho tri thức/`): QT giải quyết YCBT PTI.XCG.20 (QĐ 20/12/2024) + phụ lục PL.PTI.XCG.20.01–20.18; Quy tắc VCX ô tô QĐ 109/QĐ-PTI ngày 23/09/2025 (hiệu lực 14/10/2025) + HD triển khai T10/2025; Quy tắc QĐ 110/QĐ-PTI ngày 23/09/2025 (trách nhiệm chủ xe/lái xe với phụ xe, người ngồi trên xe) + PL01 bảng tỷ lệ trả tiền thiệt hại về người; Quy trình thu hồi & thanh lý tài sản sau bồi thường (01/07/2025); CV 4406 (cam kết CLDV), CV 3653 (ảnh cấp đơn), CV 1959/PC-PTI 22/05/2025 (thanh toán phí), CV 5884; sổ tay nội bộ "Tiện ích tra cứu CV" (mở logic iLead, khuyến nghị KTNB, sai phạm cấp đơn, mốc 19/07/2024, ấn chỉ & quy tắc áp dụng, chứng từ thiệt hại tài sản NT3); cam kết dịch vụ PTI Quảng Ninh 2019 (bản gốc do Ban XCG cung cấp, **không** lưu trong kho — người dùng chọn giữ mục 28/09/2026); CV 3770/PTI-BHXCG 11/10/2024 + CV 25/PTI-BHXCG 25/11/2025 (phí tái tục VCX, mục `qt-taituc`); **văn bản pháp luật**: Luật KDBH 08/2022 + Luật 139/2025 (dùng bản hợp nhất 31/VBHN-VPQH), NĐ 67/2023, NĐ 220/2026, NĐ 46/2023 + TT 67/2023/TT-BTC (mục `pl-tt67`), BLDS 91/2015; **sổ tay tham khảo** (gắn `v:0`): Bộ Q&A 300 tình huống + "Nhóm tình huống thực tế GĐBT bảo hiểm xe cơ giới" → nhóm `tinhhuong` 15 mục. Văn bản ban hành trước QT PTI.XCG.20 gắn `v:0`.
- ⚠️ **Chỉ dùng tài liệu còn trong kho Drive.** (Tới 11/2026 câu này đọc là "còn trong `docs/`".) 09/2026 người dùng thay `docs/Thi dinh ky/` bằng `docs/Kho tri thức/` → đã gỡ 6 mục trích từ công văn không còn bản gốc (`cl-app` CV 2186, `cl-hdkh` CV 2479, `ct-xacnhan5tr` CV 87, `gd-nganhang` CV 5602, `td-nguoi-xacminh` CV 756, `td-xemay` CV 2299) và dọn mọi tham chiếu `r:` tới chúng; `gd-thanhtoanphi` được **dựng lại từ CV 1959** thay cho CV 1933 cũ. Trước đó (cùng 09/2026) đã gỡ `dg-mautrinh`, `sb-baocao` khi xoá `docs/Tien ich/` và `Mau bieu-GD/` — riêng `sb-mologic` nay **khôi phục** vì nội dung mở logic đã có lại trong "Tiện ích tra cứu CV". Không thêm lại mục nào khi chưa có tài liệu gốc. Bản gốc (phần lớn là PDF scan) nằm trên **Drive riêng tư** — **không** có trên trang web.
- ⚠️ **Đã gỡ 6 mục mất nguồn (23/11/2026, người dùng chốt "xoá, không cần nữa")**: sổ tay nội bộ **"Tiện ích tra cứu CV"** không còn ở máy **và** không có trên Drive, nên 6 mục trích từ nó đã bị xoá khỏi `TL_KB` cùng mọi tham chiếu `r:` và 9 câu kiểm thử tương ứng trong `PHRASINGS` của `tools/test-search.js`: `tn-anchi-quytac` (ấn chỉ & quy tắc áp dụng), `sb-mologic` (mở logic iLead + bảng phân quyền), `sb-ktnb` (khuyến nghị Kiểm toán nội bộ), `sb-saipham` (báo cáo sai phạm cấp đơn), `sb-19072024` (mốc 19/07/2024), `td-taisan-ct` (chứng từ thiệt hại tài sản NT3). **Không thêm lại** khi chưa có bản gốc. `tools/check-kb.js` nay có mảng **`DEAD_SRC`** chặn mọi nguồn `s:` viện dẫn lại sổ tay này — tài liệu nào bị gỡ khỏi kho thì thêm 1 dòng vào mảng đó.
- **Rà kho 28/09/2026** (người dùng cắt dữ liệu trùng: 443 → 261 file, 563 → 351 MB): mọi nguồn `s:` còn tài liệu gốc, **không mục nào phải gỡ**. NĐ 67/2023 vốn đã trích gián tiếp qua `PL.PTI.XCG.20.12` (kho chỉ có CV 3351B hướng dẫn NĐ 67, không có bản NĐ gốc) — đúng như trước, không phải mất nguồn. Nhóm `nt3` đã dựng theo **PL.XCG.20.04 bản "mới"** (biểu mẫu NVXE039.01.xx, Bước 6 đánh giá năng lực tài chính NT3, Bước 7 khởi kiện) — đã đối chiếu lại bản gốc, khớp. Thêm `qt-taituc` (nhóm `quytac`) và `pl-tt67` (nhóm `phaply`). **Còn chưa đưa vào** (người dùng chưa chọn): CV 3351B, CV 3381 (CLDV kênh Banca), Quy tắc bảo hành mở rộng MR, Bảng so sánh QT GĐBT cũ ↔ QT giải quyết YCBT mới, HD GĐBT TNDS hàng hoá (pptx), và `TL_FORMS` chưa đối chiếu với thư mục `Quy trinh XCG -bieu mau 2026/`.
- **Lưu ý pháp lý đã đối chiếu bản gốc (đừng suy diễn lại)**: NĐ 220/2026/NĐ-CP (22/06/2026, hiệu lực 01/07/2026) **chỉ sửa phần bảo hiểm công trình xây dựng** của NĐ 67/2023 (Điều 32–38, Phụ lục III, Mẫu số 3 PL X); với XCG nó chỉ **đổi thuật ngữ "người thứ ba" → "bên thứ ba"** (Điều 9) — mức trách nhiệm, phạm vi, loại trừ, tạm ứng, hồ sơ TNDS **không đổi**. Luật KDBH **không có "thời hiệu 3 năm"**; mốc trong Luật là **Điều 30 – nộp hồ sơ YCBT 01 năm** và **Điều 31 – trả tiền 15 ngày nếu HĐ không thoả thuận, chậm trả phải trả lãi**.
- **Mục TL_KB**: `id`, `g` (nhóm), `q` (câu hỏi chuẩn), `k` (từ khoá/cụm đồng nghĩa), `a` (trả lời — định dạng rút gọn: `- ` gạch đầu dòng, `|a|b|` bảng, `!! ` khung lưu ý, `**đậm**`), `s` (nguồn — **bắt buộc**), `r` (id liên quan), `v:0` (nội dung tham khảo), `x` ('forms' | 'status' | 'setgdv' → engine nối thêm bảng động).
- ⚠️ **Không đưa họ tên, SĐT, email cán bộ vào bộ tri thức** — file nằm cùng trang web (GitHub Pages công khai), ai mở trang cũng đọc được (đăng nhập của trang chỉ là kiểm tra phía trình duyệt).
- **Thứ tự trả lời** trong `tlAsk(q)`: `tlSmallTalk` (chào/cảm ơn) → `tlAnswerData` (biển số/HSBT/tồn) → `tlAnswerForm` (mã mẫu) → `tlAnswerKB`.
- **Tìm kiếm** (`tlSearch`): `tlNorm` = `normText` bỏ dấu + chỉ giữ chữ/số (giữ dấu chấm giữa 2 chữ số, vd `20.35`) + gộp **"tổn thất" → `tonthat`** (tránh lẫn với "tồn" sau khi bỏ dấu); bỏ stopword `TL_STOP`; mở rộng viết tắt `TL_ABBR` (tnds, vcx, nt3, gdv, bt…). Điểm = cụm từ khoá khớp nguyên cụm (`2 + 1.5×số từ`; cụm nằm trọn trong cụm dài hơn cũng khớp thì chỉ tính cụm dài) + từ đơn có trọng số **IDF** (khớp câu hỏi ×1.2, từ khoá ×0.8, nội dung ×0.2); khớp đúng câu hỏi chuẩn +100. Dưới `TL_MIN_SCORE = 4.5` → trả "chưa tìm thấy" + gợi ý, **không tự suy đoán quy định**.
- **Tra dữ liệu** (`tlAnswerData`, đọc `RAW`): biển số (`\d{2}[A-Z]{1,2}\d{4,6}` sau `normPlate`, chấp nhận "14A 123.45"); số HSBT dạng đầy đủ `…/BT/…` hoặc 5–7 số **bắt đầu bằng 0** (số ngắn không khớp HSBT → thử như một phần biển số); "tra/tìm <mảnh số>" → khớp một phần cả hai. Thẻ hồ sơ hiển thị mốc ngày gần nhất + bước quy trình theo `TL_STATUS` + thời hạn Bước 4 theo `Tiền ước/duyệt BT`. "Hồ sơ tồn của <mã/tên GĐV>", "hồ sơ của tôi", "tồn ≥90 ngày" (`tlThreshold`: mốc 90 luôn hiểu ≥90), "tổng quan tồn". Câu có "tính thế nào/là gì/cách tính…" → chuyển sang bộ tri thức. Quy ước tồn **giống `computeStats()`** (`parseTon`, `isResolved`, >45, ≥90) — đã đối chiếu khớp 1.367 / 194 / 38 / 9 với dữ liệu 07/2026.
- **CSS**: khối `.tl-*` cuối `<style>`. Bảng trong khung chat phải ghi đè CSS chung `th{text-transform:uppercase;white-space:nowrap}` và `tr:last-child td{border-bottom:none}`; `tlPush` tự bọc `<table>` trong `.tl-tbl` (cuộn ngang, không tràn popup). Ô bảng dùng `overflow-wrap:normal` (tránh ngắt giữa mã GĐV "TUNG|HX"); đoạn văn dùng `anywhere` (số HSBT dài).
- **Sự kiện**: nút trong khung chat dùng `data-tl-act` (kb | grp | ask | rec | open | setgdv) + 1 listener uỷ quyền trên document — không nhúng nội dung người dùng vào `onclick`. Esc đóng popup. "Mở ở tab Tra cứu tiến trình" gọi `switchTab('search')` rồi điền ô và `doSearchHSBT()`.
- **Bổ sung nội dung**: thêm mục vào `TL_KB` (id không trùng, **bắt buộc ghi `s`**), thêm từ khoá theo cách GĐV hay hỏi, rồi chạy 3 script trong **`tools/`** (xem `tools/README.md` — quy trình 5 bước):
  ```
  node tools/check-kb.js        # toàn vẹn: id, nhóm, r:, thiếu s/k, lộ email/SĐT, nguồn chết
  node tools/test-search.js     # 147/147 câu chuẩn + 27 câu diễn đạt + mục PTI thắng mục v:0
  node tools/compare-search.js  # so trước/sau (lấy bản cũ từ git) — chỉ đọc mục ③
  ```
  Mốc 23/11/2026: **147/147** câu chuẩn, 27/27 câu diễn đạt, **0 hồi quy**. Nguyên tắc: mục mới (nhất là nhóm `tinhhuong` `v:0`) lấn mục quy trình PTI thì **thêm từ khoá cho mục PTI**, đừng hạ mục mới. Hai trường hợp đã biết và **không phải hồi quy** (đã ghi trong `KNOWN` của `test-search.js`), đừng "sửa" bằng cách chỉnh mục cũ: "xe ngập nước giám định thế nào" → `tn-dacbiet` thắng `gd-ngapnuoc` (vẫn hiện `gd-ngapnuoc` ở gợi ý liên quan), và "công thức nấu phở" trúng `dg-congthuc` 8.0 vì từ khoá "công thức". `tools/kb-env.js` cắt engine khỏi `index.html` theo 2 mốc `function normText(`→`function normPlate(` và `const TL_LS_LOG=`→`function tlAsk(` — **đổi tên các hàm/hằng đó phải sửa 2 mốc này**. `tlBuildIndex` mở rộng viết tắt (`tlExpand`) cả cho câu hỏi chuẩn `_qn` — thiếu bước này, câu chuẩn có "TNDS" không bao giờ khớp nguyên văn (+100) vì câu người dùng đã được mở rộng (trước đây 3 mục `td-loaitru`, `td-nguyentac`, `td-hoso` bị `td-mtn` lấn). Giao diện điện thoại kiểm bằng Chrome headless chụp trang nhúng trong iframe 390px (Chrome desktop có độ rộng cửa sổ tối thiểu nên `--window-size=390` không mô phỏng đúng).

### Kho tri thức trên Google Drive (11/2026 — nguồn tài liệu gốc)

Từ 22/11/2026, **tài liệu gốc của bộ tri thức nằm trên Google Drive**, không còn ở `docs/Kho tri thức/`:

| | |
|---|---|
| Thư mục | **Kho tri thức - Trợ lý GDV** |
| Folder ID | `1KdSBw_qWJeX2dl97ARJucfFQkMRs9WaQ` |
| Chủ sở hữu | `chinhnh.pti@gmail.com` — **riêng tư**, không chia sẻ công khai |
| Quyền của Claude | **chỉ đọc** (`canEdit:false`) — không ghi/xoá được |
| Đọc bằng | connector `claude.ai Google Drive` (`search_files`, `read_file_content`) |

⚠️ **Đây là nguồn dựng KB, KHÔNG phải nguồn chạy lúc mở trang.** Trang web vẫn chỉ nạp `assets/tro-ly-gdv-kb.js`, chạy offline, không gọi mạng. Lý do không cho trình duyệt đọc Drive trực tiếp:
1. Trợ lý là máy **so khớp từ khoá** trên các mục `q`/`k`/`a`/`s` soạn tay — không "hiểu" được text thô, và trong trình duyệt không có OCR.
2. Liệt kê thư mục Drive cần API key/OAuth + CORS; nhúng key vào trang công khai là lộ key, mà kho lại riêng tư.
3. ~340 MB PDF mỗi lần mở trang.

**Quy trình cập nhật KB**: người dùng thả tài liệu vào thư mục Drive → báo Claude → Claude đọc qua connector, thêm/sửa mục `TL_KB` (bắt buộc ghi `s`) → chạy 3 script `tools/` → commit + push lên `main`.

**Cạm bẫy của connector Drive (đã đo thật 22/11/2026 — đừng mất công phát hiện lại):**
- **Trần 5 kết quả/lượt**, bất kể `pageSize` (thử tới 1000). Liệt kê ~190 file cần ~40 lượt tuần tự → **đừng vét cạn**; hãy truy vấn đúng tài liệu cần bằng `title contains` / `fullText contains`.
- Tài liệu connector cảnh báo *"Duplicate results can occur across page boundaries"* → bản diff dựng từ phân trang **không đủ tin cậy** để làm căn cứ xoá bản gốc.
- **`in ancestors` trả cả file trong thùng rác.** Phải thêm `trashed = false` thủ công (kho này có thư mục "Thẩm quyền duyệt HS" đang bị trash kèm `2026.pdf`).
- **Drive chuyển định dạng khi tải lên và cắt phần mở rộng**: `.docx`→Google Doc, `.xlsx`→Sheet, `.pptx`→Slides. So khớp tên theo `*.docx` sẽ không ra gì. PDF thì giữ nguyên `.pdf`.
- ✅ **Drive tự OCR được PDF scan** — `read_file_content` trả về text dùng được của công văn scan (đã thử CV-4406: lấy đúng mốc "Báo giá dưới 20 triệu tối đa 8 giờ"). Đây là năng lực **mới** so với đọc file ở máy. Nhưng ô tích trong bảng ra nhiễu (`√` → `ฟ`, `نحل`), nên **bảng ma trận vẫn phải đối chiếu bằng mắt**, đừng tin OCR cho phần đánh dấu.

**Đối chiếu Drive ↔ máy (22/11/2026)**: toàn bộ **153/153** nguồn `s:` của KB (bản 153 mục lúc đó) đều còn tài liệu gốc trên Drive — 18 phụ lục `PL.XCG.20.01–20.18` (cả 2 bản `20.04` cũ/mới), QĐ ban hành PTI.XCG.20, QĐ 109 + QĐ 110, CV 1959/2896/3351B/3381/3653/3770/4406/5884 + CV 25, NĐ 46/2023, NĐ 220/2026, TT 67/2023, Luật KDBH 08/2022, Luật 139/2025, VBHN 31/VPQH, BLDS 91/2015, Quy trình thu hồi & thanh lý, Bộ Q&A 300, Nhóm tình huống thực tế, Quy tắc bảo hành MR, Bảng so sánh QT cũ↔mới, HD GĐBT TNDS HH, bộ biểu mẫu BM.PTI.XCG + biểu mẫu 2026. **Ngoại lệ duy nhất** là sổ tay "Tiện ích tra cứu CV" — 6 mục trích từ nó **đã gỡ ngày 23/11/2026**, KB còn **147 mục** và 147/147 nguồn đều có bản gốc trên Drive.

## Cấu hình Địa bàn (dùng cho khối Infographic trong tab Tổng quan)

```js
const DIABAN_MAP = {
  'Móng Cái':   ['VIETNT05'],
  'Cẩm Phả':   ['SONTT'],
  'Đông Triều': ['HUONGNV'],
  'Hạ Long':    ['TUNGHX', 'DUYNT', 'TUYENLM', 'CHINH05']
};
```

Infographic tính toán theo địa bàn (không phải GĐV):
- Tổng quan khu vực (HS cần GQ, tỷ lệ GQ, đang tồn)
- Phân tích nghiệp vụ VCX vs TNDS và % tồn >45 ngày
- Bảng điểm nóng (địa bàn Cấp độ 3, tỷ lệ tồn/PS tháng)
- So sánh hiệu suất 4 địa bàn qua thanh bar

**Công thức tỷ lệ đã giải quyết (tyGQ):**
`tyGQ = Math.round(resolved / tongCanGQ * 1000) / 10` → kết quả là % (vd: 75.6%)
⚠️ Lưu ý: phải nhân 1000 rồi chia 10 (không phải nhân 10 chia 10) để ra đúng đơn vị %.

## Nguồn dữ liệu khi chạy thật — CSV "Xuất bản lên web" của Google Sheet (04/12/2026)

Mở trang là **tự tải ngay**, **không có màn đăng nhập**. Người dùng chốt hướng này ngày
04/12/2026 để khỏi phải đóng gói dữ liệu thủ công mỗi lần cập nhật: sửa Google Sheet là
trang đổi theo.

| Thành phần | Vai trò |
|---|---|
| `GDRIVE_PUB_ID` | ID "Xuất bản lên web" (`2PACX-…`). **Không đổi** qua các lần dừng/bật lại xuất bản của file này — đã đo 04/12/2026 |
| `GDRIVE_GID` = `101924388` | sheet **XCG05_HSBT** (dữ liệu hồ sơ) |
| `GDRIVE_TLBT_GID` = `2043055541` | sheet **ty-le-bt** — từ 04/12/2026 đọc bằng CSV xuất bản, **không còn qua gviz** |
| `GDRIVE_KENH_GID` = `1569610723` | sheet **DoanhthuKenh** (Đợt 3) |
| `loadFromGoogleDrive()` | đường chính; lỗi → dự phòng JSONP gviz → `_driveFail()` |
| `initSession` (IIFE cuối khối auto-load) | gắn `loadFromGoogleDrive` vào `DOMContentLoaded`. Chờ DOMContentLoaded vì `show()` gọi `vcTheme()` mà `#visit-counter` nằm **sau** thẻ `<script>` |
| `_driveFail(msg)` | về màn chọn nguồn + **bật `#upload-note`** + alert nêu 3 nguyên nhân. Phải tự bật ghi chú: không còn màn đăng nhập nào bật nó nữa |

> Lấy lại gid khi Sheet thay đổi: mở `https://docs.google.com/spreadsheets/d/e/<PUB_ID>/pubhtml`
> rồi đọc các `gid=` trong đó (không cần trình duyệt: `curl -sL … | grep -o 'gid=[0-9]*'`).

### ⚠️ Đánh đổi đã chốt — đừng "sửa" bằng cách thêm lại đăng nhập

Bản CSV xuất bản là **công khai**: ai có liên kết cũng tải được toàn bộ hồ sơ kèm cột
`Tên chủ xe`, không cần mật khẩu. Đo thật 04/12/2026: `pub?output=csv` → **HTTP 200 ·
1.712.685 byte · 2.445 hồ sơ**; và quyền file lúc đó còn ở mức `anyoneWithLink: reader`
nên `gviz/tq` cũng trả **200 · 3,2 MB**.

- **ĐỪNG thêm lại màn đăng nhập hay bất kỳ cờ "đã đăng nhập" nào.** Dữ liệu đã công khai
  thì đăng nhập chỉ tạo cảm giác an toàn giả. Bản đầu từng ghi thẳng cặp tài khoản/mật
  khẩu vào hằng `USERS` trong chính file công khai này — gõ 1 dòng Console là vào.
- **Muốn đóng dữ liệu lại thì phải bịt ở Google Sheet, không sửa được bằng code**: *Dừng
  xuất bản* **VÀ** *Quyền truy cập chung = Bị hạn chế* — **hai thiết lập khác nhau**,
  thiếu một cái là vẫn hở (chỉ dừng xuất bản thì `gviz/tq` vẫn trả đủ dữ liệu, mà
  `GDRIVE_FILE_ID` nằm sẵn trong `index.html` công khai).
- Cơ chế **gói mã hoá `data/Dulieu.enc`** (mật khẩu = khoá giải mã) đã **gỡ** trong cùng
  lần sửa này: `ptiUnlock`/`encPack`/`encOpen`/`encApplyBundle`, hộp "Đóng gói dữ liệu" ở
  tab Tiện ích, CSS `.pack-*`, màn đăng nhập và CSS `.login-*` đều đã xoá; file `.enc`
  cũng đã `git rm` (không còn hàm nào đọc, mà để lại trên repo công khai thì mật khẩu cũ
  bị dò offline vô hạn trong khi không ai còn đổi nó). Đặc tả vẫn còn ở
  `docs/ma-hoa-du-lieu.md`; **mã nguồn lấy lại từ commit trước 04/12/2026**, đừng dựng
  lại bằng trí nhớ.

### Đường dự phòng: nạp `Dulieu.xlsx` từ máy — PHẢI GIỮ

Máy cơ quan có phần mềm bảo mật (Trellix) **chặn liên kết Google**, ở đó file xlsx ở máy
là đường nạp **duy nhất**. Lối vào: card "Tải file từ máy tính" ở màn chọn nguồn (nút 📤 trên
topbar đã gỡ 12/12/2026 — xem mục topbar). File xlsx tải cả Google Sheet về (đủ 3
sheet) thì `extractSideSheets()` lấy luôn `ty-le-bt`/`DoanhthuKenh` qua `PACK_TLBT`/
`PACK_KENH`, khỏi gọi mạng.

Đo thật (Chrome headless, chặn `docs.google.com`): về đúng màn chọn nguồn, `#upload-note`
bật `display:block`, alert nêu 3 nguyên nhân, **0 lỗi JS**.

### ⚠️⚠️ ĐỊNH DẠNG SỐ: phải đọc được CẢ dấu phẩy LẪN dấu chấm — `numStr()`

Đây là lỗi **đã dẫm phải thật** khi chuyển nguồn sang CSV ngày 04/12/2026, và nó **không
lộ ra nếu nạp bằng file xlsx** (ô trong xlsx là **số thật**, không mang dấu phân nhóm):

| Sheet | Kiểu phân nhóm nghìn |
|---|---|
| `XCG05_HSBT` bản 09/2026 | `"2,619,000"` — dấu **phẩy** |
| `XCG05_HSBT` bản 12/2026 | `"2.335.000"` — dấu **chấm** |
| `ty-le-bt` bản 11/2026 | `"33,780,203,995"` · TLBT `"49.18"` — dấu **phẩy** |
| `ty-le-bt` bản 12/2026 | `"34.499.264.491"` · TLBT `"52,75"` — dấu **chấm** (phẩy thành dấu thập phân) |
| `DoanhthuKenh` bản 11/2026 | `"1,310,999"` — dấu **phẩy** (hàm riêng `kenhMoney()`/`kenhScale()`) |
| `DoanhthuKenh` bản 12/2026 | `"437.000"` — dấu **chấm**; `kenhMoney` đọc đúng sẵn, `kenhScale` tự về **1** |

`parseMoney()` bản cũ chỉ bỏ dấu phẩy → `parseFloat("2.335.000")` = **2,335 đồng**. Hậu quả
đo được: tổng *Tiền ước/duyệt BT* tụt từ ~21 tỷ xuống **5,1 triệu**, TLBT theo kênh ra
**0,0%**. Nay mọi chỗ đọc số của hồ sơ đi qua **`numStr(v)`**:

- Quy tắc: dấu cuối cùng là dấu **thập phân** nếu sau nó **không phải đúng 3 chữ số**, hoặc
  nếu nó **khác loại** với các dấu đứng trước; mọi dấu còn lại là phân nhóm nghìn. Nhờ vậy
  `49.17` → 49,17 còn `40.000` → 40.000 đồng.
- ⚠️ **Chỉ lấy số ĐẦU TIÊN trong ô.** Dữ liệu thật có ô ghi **hai số trong một ô**:
  `"5,000,000; 5,000,000"` ở hồ sơ `0060968/000-013/0001662/BT/013-012/XO/2026` (kênh SH).
  Gộp cả ô ra 50.000 tỷ, kéo KPI "Tổng BT ước/duyệt" của cả phòng lên **50.021 tỷ**.
  `parseMoney` bản cũ dừng ở dấu `;` nhờ hành vi của `parseFloat` — giữ đúng hành vi đó.
- Dùng bởi `parseMoney`, `parseTon`, `isResolved`, 2 chỗ đọc *Số ngày tồn* của tab Tra
  cứu, và **từ 04/12/2026 cả `parsePct`/`parseDThu` của sheet `ty-le-bt`**.
- ⚠️ **Sheet `ty-le-bt` cũng đã dẫm phải đúng cái bẫy này (04/12/2026)**: bản 12/2026 đổi sang
  dấu chấm, `parseDThu` cũ (chỉ bỏ dấu phẩy) đọc `"34.499.264.491"` ra **34đ** và `parsePct` cũ
  đọc `"52,75"` ra **5275%** — bảng TLBT theo nghiệp vụ hiện *34đ / 5275.00%*. Nay cả hai đi
  qua `numStr` nên đọc được **cả hai kiểu**; đã kiểm 23/23 ca. **Đừng** quay về bản
  `.replace(/,/g,'')` dù sheet có lúc trở lại dấu phẩy.
- `kenhMoney`/`kenhScale` (sheet DoanhthuKenh) **vẫn giữ cách đọc riêng** — đã đối chiếu từng ô
  và chạy đúng với cả 2 kiểu (dấu chấm: `"437.000"` → 437.000đ, `kenhScale` trả 1).
- Đã kiểm **21/21 ca** gồm cả `(1.234)` → −1234, `"40.000.000 VND"`, `"1.234."`, `abc` → 0.

### Đo thật sau khi chuyển nguồn (dữ liệu 03/12/2026 — 2.445 HS, Chrome headless)

Số bản ghi CSV **2.445 = 2.445** của dashboard. Tổng BT ước/duyệt **21,3 tỷ** · Đã chi trả
**19,3 tỷ** (trả KH 2,622 + trả GR 16,667) · giảm trừ 1,228 tỷ. Khối kênh: DT **33,882 tỷ**
· BT **21,280 tỷ** · TLBT chung **62,8%** · 21 mã kênh. `ty-le-bt` qua CSV: XO **33,8 tỷ**
· TLBT **49,17%** (khớp số đo khi còn đọc bằng gviz). Dashboard vẽ **29 bảng · 12 biểu đồ** (từ 04/12/2026 còn **28 bảng · 9 biểu đồ**);
`overflowX = 0` và **0 lỗi JS** ở 1600/1280/1100/780px trên **cả 7 pane**. `localStorage`
chỉ còn khoá Firebase của bộ đếm — **không** lưu dòng hồ sơ nào.

## Cổng mật khẩu truy cập (`#gate-screen`, 12/2026)

Mở trang là hiện **màn nhập mật khẩu** trước; nhập đúng mới chạy tiếp luồng tải dữ liệu
(`loadFromGoogleDrive()`).

| Hằng / hàm | Vai trò |
|---|---|
| `GATE_SALT` · `GATE_HASH` · `GATE_ITER` | Muối 16 byte · PBKDF2-SHA256 32 byte · **1.200.000 vòng**, cả hai dạng base64. **Mật khẩu không nằm dạng chữ trong mã nguồn** |
| `gateCheck(pass)` | Dẫn xuất lại rồi so bằng `_gateEq` (so **toàn bộ byte**, không thoát sớm ở byte đầu lệch) |
| `gateMakeHash(pass)` | **Đổi mật khẩu**: chạy ở Console `await gateMakeHash('mật khẩu mới')` → in ra 2 dòng `GATE_SALT`/`GATE_HASH` để dán vào `index.html` |
| `gateInit()` | Gắn ở `DOMContentLoaded`. Có cờ phiên thì vào thẳng, không thì `show('gate-screen')` |
| `GATE_SS='pti_gate_ok'` | Cờ **sessionStorage** "đã qua cổng trong tab này" → tải lại trang giữa phiên không phải nhập lại. **Mật khẩu không bao giờ được ghi vào storage** |

> **Mật khẩu đang dùng do người dùng chọn (04/12/2026)**: `Pch&gdkvqn@013`. Không ghi nó vào
> repo ngoài dòng này; đổi thì dùng `gateMakeHash()`.

### ⚠️⚠️ Đây là cổng Ở GIAO DIỆN, KHÔNG phải bảo mật dữ liệu

Người dùng đã chọn mức này (04/12/2026) **sau khi được nêu rõ đánh đổi** — đừng mô tả trang
là "đã bảo mật", và đừng gỡ cổng đi vì "nó không bảo mật thật".

- **Hai lỗ hổng còn nguyên**: (1) bản CSV *Xuất bản lên web* là **công khai**, mà
  `GDRIVE_PUB_ID` + `GDRIVE_FILE_ID` nằm dạng chữ ngay trong `index.html` → ai mở xem mã
  nguồn cũng tải được toàn bộ hồ sơ kèm cột `Tên chủ xe`, không cần mật khẩu; (2) việc kiểm
  tra chạy **trong trình duyệt** → gõ một dòng Console là bỏ qua được (cờ `pti_gate_ok` cũng vậy).
- **Muốn đóng dữ liệu lại thì phải bịt ở Google Sheet** (*Dừng xuất bản* **VÀ** *Quyền truy
  cập chung = Bị hạn chế* — hai thiết lập khác nhau) rồi đổi nguồn chạy thật sang gói mã hoá;
  sửa ở đoạn mã cổng không giải quyết được. Xem mục "Đánh đổi đã chốt".
- Phương án **mã hoá luôn liên kết Sheet bằng mật khẩu** (ciphertext thay cho ID dạng chữ) đã
  được nêu và người dùng **chọn không làm** — lý do: ID cũ vốn đã nằm trong lịch sử git công
  khai nên muốn kín hẳn còn phải xuất bản lại Sheet để lấy ID mới.

### Thay đổi kéo theo

- `#loading-screen` **không còn `display:flex` sẵn** trong HTML — màn đầu nay là `#gate-screen`
  (không có inline `display`, hiện mặc định). `show()` đã thêm `'gate-screen'` vào danh sách ẩn.
- ⚠️ **Kiểm thử headless**: `#gate-screen` không có inline `display` nên `style.display===''`
  **ngay từ lúc parse** — kịch bản chờ "màn cổng đã hiện" theo thuộc tính này sẽ gửi form
  **trước khi `gateInit()` gắn listener submit** (listener gắn SAU `show('gate-screen')`), và
  cú gửi đó mất hút khiến cả kịch bản treo. Hãy chờ `document.readyState==='complete'` **và**
  `typeof gateCheck==='function'` rồi mới gửi.
- ⚠️ **Đừng dùng `--virtual-time-budget`** để kiểm cổng này: nó tua mọi `setTimeout` nổ hết
  trong tích tắc nên mọi vòng chờ hết hạn **trước khi** PBKDF2 (≈150–310ms thật) và `fetch`
  CSV kịp xong. Phải điều khiển Chrome qua **CDP với thời gian thật**.
- ⚠️ `crypto.subtle` chỉ có trong **secure context**: `https://`, hoặc `http://127.0.0.1`
  (kiểm thử cục bộ chạy được), **không** có khi mở bằng `file://` → cổng báo "Trình duyệt này
  không có Web Crypto". Trang chạy thật trên GitHub Pages (https) nên không gặp.
- Đo thật (Chrome headless, CDP, 04/12/2026): màn cổng hiện `flex` và `#dashboard` ẩn · mật
  khẩu sai → báo "❌ Mật khẩu không đúng", **vẫn ở màn cổng** · mật khẩu đúng → vào dashboard,
  2.445 hồ sơ · `sessionStorage` **chỉ có** `pti_gate_ok`, **không chứa mật khẩu** · PBKDF2
  1,2 triệu vòng mất **155ms** (sai) / **160ms** (đúng) · 0 lỗi JS.

## Màn chọn nguồn dữ liệu (`#upload-screen`) — chỉ hiện khi tải Drive lỗi

Luồng mở trang (12/2026): `#gate-screen` (nhập mật khẩu — xem mục "Cổng mật khẩu
truy cập") → `#loading-screen` → tải CSV → `#dashboard`. Tải lỗi thì `_driveFail()`
chuyển sang `#upload-screen` với 2 card song song:

> ### 📜 Ghi chép lịch sử — 01/12 → 04/12/2026 đường Drive từng bị đóng hẳn
>
> **01/12/2026**: Google Sheet bị *dừng xuất bản* **và** đặt *Bị hạn chế*; đo thật khi đó
> **cả 7 đường đều trả 401** (`pub?…output=csv` cả 2 gid · `pubhtml` · `gviz/tq` ·
> `export?format=xlsx` · `export?format=csv` · `/edit`). Nguồn chạy thật khi đó là gói mã
> hoá `data/Dulieu.enc`.
>
> **04/12/2026**: người dùng **bật lại cả hai** (xuất bản toàn bộ tài liệu + `anyoneWithLink`)
> và chốt dùng CSV làm nguồn chính; `GDRIVE_PUB_ID` **không đổi** sau lần dừng/bật lại này.
>
> ⚠️ **Bài học vẫn còn giá trị**: *dừng xuất bản* và *chia sẻ bằng liên kết* là **hai thiết
> lập khác nhau**. Chỉ dừng xuất bản thì `/pub` trả 401 nhưng `gviz/tq` vẫn trả **200 ·
> 3,58 MB · 2.385 hồ sơ** đủ cột `Tên chủ xe`, vì file còn để `anyoneWithLink` — mà
> `GDRIVE_FILE_ID` nằm sẵn trong `index.html` công khai. Muốn đóng thì phải tắt **cả hai**.
>
> Service account `bao-cao-tuan-sa@…` (luồng Make ghi dữ liệu vào sheet) đã bị gỡ — người
> dùng xác nhận **đã bỏ hẳn luồng Make**, nay tự làm `Dulieu.xlsx` trên máy rồi dán vào Sheet.

| Lựa chọn | Mô tả |
|----------|-------|
| **Google Drive** | Ưu tiên `fetch` bản CSV **Xuất bản lên web** (`/pub?gid=…&single=true&output=csv`); lỗi/chưa xuất bản → dự phòng JSONP (`gviz/tq`, callback `ptiGvizCb`) kèm alert cảnh báo |
| **Upload file** | Kéo thả hoặc chọn file `.xlsx` từ máy tính |

- Google Drive file ID: `1KqAQmNh9W-C8MsbWuYrywnNouGC4t2ISwRMa7oYH4_0` · Sheet GID: `101924388` (cố định, không có ô nhập URL)
- File đang chia sẻ ở mức **"Bất kỳ ai có liên kết"** *và* **đã xuất bản lên web** (đo thật 04/12/2026: `anyoneWithLink: reader`). Đây là điều kiện để trang chạy, đồng thời **chính là chỗ dữ liệu công khai** — xem mục "Đánh đổi đã chốt" ở trên.
- Hàm tải: `loadFromGoogleDrive()` — luôn dùng `GDRIVE_FILE_ID`, không đọc input từ người dùng. Luồng: fetch CSV xuất bản → `XLSX.read(text,{type:'string',raw:true})` → `_applyDriveRaw(cols)`; nếu fetch/parse lỗi → `_loadDriveViaGviz(fileId)` với cờ `window.__driveViaGvizFallback=true` → `_processGvizData` → `_applyDriveRaw`. Lỗi xử lý chung đi qua `_driveFail(msg)`
- ⚠️ **Vì sao không chỉ dùng gviz (09/2026)**: gviz tự đoán kiểu mỗi cột theo các hàng đầu; cột bị đoán là `number` sẽ trả `null` cho mọi ô dạng chữ (Sheet locale VN giữ `"2,619,000"` là chữ). Thực tế mất 1497/1914 ô `Tiền BT đã trả cho GR` + ô tiền ở `Tiền giảm trừ BT`, `Tiền chia sẻ rủi ro`, `Tiền cứu hộ`, `Tiền TƯ cho KH`, `Tiền BT đã trả cho KH` → KPI Đã chi trả hiện 39.340đ thay vì 15,2 tỷ. Các tham số `range`/`select` không ép được kiểu ổn định.
- ⚠️ `raw:true` khi parse CSV là **bắt buộc** — không có nó SheetJS đổi `"11/09/2026"` thành ngày kiểu Mỹ (tháng/ngày đảo)
- Không dùng `/export?format=csv`: dữ liệu đúng nhưng bước redirect 307 thiếu header CORS → trình duyệt chặn (đã thử Chrome headless từ file://)
- Sheet đã bật **Tệp → Chia sẻ → Xuất bản lên web** (09/2026: sheet `XCG05_HSBT`, CSV, tự động xuất bản lại khi thay đổi). ID xuất bản lưu ở hằng `GDRIVE_PUB_ID` (`2PACX-…`), URL `https://docs.google.com/spreadsheets/d/e/${GDRIVE_PUB_ID}/pub?gid=${GDRIVE_GID}&single=true&output=csv`. Dạng `/d/${GDRIVE_FILE_ID}/pub?...` **không dùng được** (401). Nếu người dùng dừng xuất bản rồi xuất bản lại, ID `2PACX-` có thể đổi → phải cập nhật hằng này. ✅ Từ 23/11/2026 bản xuất bản gồm **toàn bộ tài liệu**, nên `pub?gid=1569610723` (sheet `DoanhthuKenh`) cũng tải được — khối Đợt 3 chạy đường CSV, không còn rơi về gviz. Bản xuất bản có thể trễ vài phút so với Sheet.
- ⚠️ CSV xuất bản **chỉ tải được khi trang chạy qua http/https** (GitHub Pages `https://chinhnhpti013.github.io/baocaotuan/`): bước redirect 307 chỉ trả `Access-Control-Allow-Origin` cho Origin thật, không cho `Origin: null` của file:// → mở `index.html` trực tiếp trên máy sẽ rơi về gviz (có alert giải thích). Đã kiểm tra bằng Chrome headless cả 2 trường hợp.
- ⚠️ URL gviz **bắt buộc** có `&headers=1` để gviz đọc hàng đầu làm tên cột (thiếu tham số này → cột trả về dạng A, B, C, toàn bộ số liệu = 0)
- ⚠️ URL **bắt buộc** có `&_=${Date.now()}` để tránh browser cache: khi cập nhật file Drive mới, không có cache-buster sẽ vẫn tải dữ liệu cũ
- **Không thêm lại ô nhập URL/ID tùy chỉnh** — người dùng cập nhật dữ liệu bằng cách ghi đè file Drive giữ nguyên ID

## Badge ngày dữ liệu (`#file-date-badge`)

Hiển thị trên topbar, màu sắc theo độ cũ:
- 🟢 `fresh`: ≤3 ngày (upload file) / ≤14 ngày (Google Drive)
- 🟡 `warn`: 4–7 ngày (upload) / 4–14 ngày (Drive)
- 🔴 `old`: >7 ngày (upload) / >14 ngày (Drive)

**Upload file**: đọc `file.lastModified` → lưu vào `localStorage` key `pti_filedate`
**Google Drive**: quét `Ngày mở HSBT` tìm max → dùng làm mốc "Dữ liệu đến ngày..."
Hàm: `showFileDateBadge(dateMs, isGDrive)` — gọi sau `renderAll()`

## Lưu phiên làm việc

⚠️ **Từ 01/12/2026 KHÔNG còn lưu dữ liệu hồ sơ xuống máy.** Ba key `pti_raw_v1` / `pti_filename` / `pti_filedate` đã bỏ; `purgeLegacyCache()` chạy ngay khi mở trang để **xoá** chúng trên những máy từng dùng bản cũ (kèm `pti_gdrive_id`).

Lý do: `pti_raw_v1` chứa **toàn bộ hồ sơ kèm tên chủ xe** dạng JSON thô, nằm lại trên ổ đĩa mọi máy từng mở trang — mà **không hàm nào đọc lại** (nút "🔄 Khôi phục" mô tả ở bản tài liệu cũ đã không còn tồn tại từ lâu). Ghi mà không dùng thì chỉ có hại. Đừng khôi phục cơ chế này.

Hai key còn lại, đều **không chứa dữ liệu hồ sơ**:
- Trợ lý GĐV: `pti_ai_log` (hội thoại, tối đa 40 tin), `pti_ai_gdv` (mã "GĐV của tôi") và `pti_ai_tts` (bật/tắt tự đọc thành tiếng).
- Liên kết hồ sơ: `pti_claim_ids` — bảng tra `{số HSBT: Id}`, xem mục "Liên kết số HSBT".
- Cổng mật khẩu: `pti_gate_ok` trong **sessionStorage** (không phải localStorage) — cờ "đã qua
  cổng trong tab này", mất khi đóng tab. **Mật khẩu không được ghi vào storage.**

Mở lại trang = **tự tải lại từ Google Drive**, không phải nhập gì — xem mục "Nguồn dữ liệu
khi chạy thật". Không có mật khẩu, không có cờ đăng nhập nào.

## Bộ đếm lượt truy cập & người đang xem (`#visit-counter`, 11/2026)

Khối chữ mờ ở **góc dưới bên trái mọi màn hình** (đăng nhập · chọn nguồn · dashboard):
`● Lượt truy cập: 1.248 · Đang xem: 3`. Hướng dẫn thiết lập đầy đủ ở **`docs/bo-dem-truy-cap.md`**.

| Thành phần | Vai trò |
|---|---|
| `VC_DB_URL` | databaseURL của Firebase Realtime Database — đã dán 23/11/2026: project `pti-qn-dashboard`, vùng **asia-southeast1 (Singapore)**. **Để trống → chế độ cục bộ**: chỉ đếm số lần mở trang trên chính máy đó và hiện hậu tố *(máy này)* — cố ý, để trang không bao giờ hiện số sai khi chưa nối được |
| `VC_BEAT` 45s · `VC_TTL` 150s | nhịp báo "còn đang xem" · quá hạn này không có nhịp thì không tính nữa |
| `vcInit()` | nạp 2 file SDK compat từ `gstatic.com` **theo yêu cầu** (chỉ khi có `VC_DB_URL`), lỗi mạng → rơi về `vcLocalMode()` |
| `vcStart()` | `stats/views` +1 bằng `transaction`; `online/<phiên>` ghi mốc giờ máy chủ, `onDisconnect().remove()` xoá khi đóng tab |
| `vcPaint()` · `vcTheme(id)` | vẽ lại 2 con số · đổi tông màu, gọi trong `show(id)` |

- **Vì sao Firebase mà không phải API đếm thường**: "đang xem" cần biết lúc nào một máy **rời** trang — chỉ kết nối thường trực (`onDisconnect`) làm chính xác được. Dịch vụ đếm lượt thuần tuý chỉ ước lượng theo số lượt gần đây.
- **Đặt `position:fixed` ngoài `#dashboard`**, không đặt trong `<footer>`: footer chỉ có ở dashboard, trong khi bộ đếm phải hiện ở cả màn đăng nhập và màn chọn nguồn. `z-index:95` (dưới topbar 100 và popup Trợ lý 1000).
- **Hai tông màu**: màn đăng nhập/upload nền xanh đậm → `rgba(255,255,255,.3)`; dashboard nền sáng → class `.vc-light` `rgba(100,116,139,.42)`. Hover thì rõ hẳn. Người dùng yêu cầu "mờ gần màu nền chân trang nhưng mắt thường vẫn xem được" — **đừng tăng độ đậm** khi dọn CSS.
- Mất mạng → cả 2 số về `—`, **không** giữ số cũ (`.info/connected`). Giờ máy người dùng lệch được bù bằng `.info/serverTimeOffset`.
- ⚠️ **Kiểm thử headless**: `getComputedStyle` đọc ngay sau khi đổi class sẽ ra **màu cũ** vì `transition:color .2s` không được `--virtual-time-budget` tua — phải chèn `*{transition:none!important}` trước khi đo (cùng cái bẫy đã ghi ở mục menu tiêu chí).
- Đo thật 23/11/2026 (Chrome headless, iframe): khối nằm đúng `left 14px / cách đáy 10px` (≤600px: 8px/6px), `overflowX = 0` ở 1400px và 390px, 0 lỗi JS, đổi tông đúng khi `show('dashboard')` ↔ `show('upload-screen')`.
- ⚠️ **Quy tắc bảo mật — kẽ hở đã vá, đừng viết lại bản cũ**: bản đầu dùng `!data.exists() || newData.val() == data.val() + 1`, nghĩa là khi `stats/views` còn **rỗng** thì ghi được **số bất kỳ** (đã dẫm phải thật: một lệnh thử đặt nhầm thành 9999 và chính mình cũng không xoá được, phải vào Console xoá nhánh `stats`). Bản đang dùng bắt buộc **rỗng → chỉ nhận đúng 1**, có rồi → chỉ cộng 1; nhánh `online` thêm `newData.child('t').val() <= now + 60000` để không ai cắm được phiên "sống mãi". Toàn văn ở `docs/bo-dem-truy-cap.md`.
- ⚠️ **Đổi quy tắc xong phải chờ vài phút** mới có hiệu lực (Google ghi rõ "several minutes to fully propagate") — kiểm ngay sau khi Publish sẽ thấy quy tắc **cũ** còn chạy và tưởng là publish hỏng. Kiểm nhanh không cần trình duyệt: `curl -s "<databaseURL>/stats/views.json"` và `curl -s -X PUT --data '<số>' "<databaseURL>/stats/views.json"`.
- Bộ đếm **chỉ gửi đi** 1 nhịp "đang mở trang" và lệnh cộng 1 — không gửi dữ liệu hồ sơ hay thông tin người dùng. Giữ nguyên tính chất này khi sửa.

## Liên kết số HSBT sang hệ thống BTXCG (26/11/2026)

Mọi **Số HSBT** in ra trong các khung dữ liệu đều là liên kết bấm được, trỏ sang
`https://btxcg.pti.com.vn/ClaimCar/`. Hai chế độ:

| Chế độ | Khi nào | Hành vi |
|---|---|---|
| **Tra cứu + sao chép** (mặc định) | hồ sơ chưa có `Id` trong bảng tra | `href` = `ClaimCar/SearchClaim`, mở tab mới; cú bấm đồng thời **sao chép số HSBT** vào clipboard + hiện toast nhắc dán vào ô *Số HSBT*. Mũi tên `↗` mờ |
| **Mở trực tiếp** | hồ sơ đã có `Id` | `href` = `ClaimCar/DetailClaim?Id=…`. Mũi tên `↗` xanh (`.hsbt-link.has-id`) |

### ⚠️ Vì sao KHÔNG tự dựng được URL `DetailClaim` từ số HSBT (đã đo, đừng thử lại)

- Giải base64 chuỗi `Id` mẫu thật ra đúng **48 byte = 3 khối 16 byte**, khớp PKCS#7 của số HSBT
  41 ký tự → **ciphertext AES, khoá nằm trên máy chủ PTI**.
- Thử giả thuyết mã hoá luồng (`C = P XOR K`) với cặp plaintext/ciphertext đã biết: keystream ra
  toàn rác → không suy được khoá từ một cặp (nếu là XOR/RC4 khoá cố định thì 1 cặp là đủ để sinh
  mọi `Id` — đã loại trừ khả năng này).
- `Dulieu.xlsx` **không có cột Id** và **không có hyperlink** (`xl/worksheets/_rels/sheet1.xml.rels`
  chỉ có `printerSettings`).
- `SearchClaim` nằm sau **SSO Pomerium + Keycloak** (302 → `iapv2.ipas.com.vn`), nên cũng không dò
  được tên tham số tìm kiếm truyền qua URL.
→ Muốn có liên kết trực tiếp thì **phải nạp bảng tra**, không có đường tính toán.

### Bảng tra `pti_claim_ids`

- Lưu `{SỐ HSBT (in hoa): Id}` trong **localStorage của từng máy** — **không commit vào repo**,
  vì GitHub Pages là trang công khai (đăng nhập của trang chỉ kiểm tra phía trình duyệt).
- Hộp ở tab Tiện ích **mặc định thu gọn** (02/12/2026): chỉ hiện thanh tiêu đề `button.claim-head`
  (`🔗 Liên kết số HSBT sang hệ thống BTXCG` + chữ nhắc *Hiện hướng dẫn & bảng tra* + mũi tên `▾`),
  toàn bộ hướng dẫn + đoạn mã Console + ô dán nằm trong `#claim-body` mang thuộc tính `hidden`.
  `claimToggleBox(btn)` gỡ/gắn `hidden`, xoay mũi tên bằng class `.open`, đổi `aria-expanded` và
  đổi chữ nhắc. ⚠️ Mỗi lần `renderTienich()` dựng lại tab là về **trạng thái ẩn** — cố ý, vì nạp bảng
  tra là việc làm một lần; đừng lưu trạng thái mở vào localStorage. Phần tử trong `#claim-body` vẫn
  tồn tại ngay sau khi dựng (chỉ bị `hidden`) nên `claim-snippet`/`claimUpdateCount()` vẫn chạy đúng.
- Nạp từ hộp ở **tab Tiện ích**: dán text, mỗi dòng 1 hồ sơ — nhận `HSBT<TAB>Id`,
  `HSBT <khoảng trắng> URL DetailClaim?Id=…`, hoặc dán cả khối. `Id` có `%` được `decodeURIComponent`
  trước khi lưu (lúc dựng URL thì `encodeURIComponent` lại).
- Cách lấy hàng loạt: `CLAIM_SNIPPET` — đoạn mã dán vào **F12 → Console** của trang danh sách BTXCG
  (`SearchClaim` hoặc `ExistClaim`), quét mọi `<tr>`, ghép (số HSBT trong `innerText`) với (`Id` trong
  `innerHTML` của dòng) rồi `copy()` ra clipboard. Viết **tổng quát theo nội dung**, không theo DOM cụ
  thể của trang PTI (không truy cập được để dò) — nhờ vậy lấy được cả dòng mở hồ sơ bằng `onclick`
  chứ không phải `<a href>`. Đặt vào trang bằng `textContent` để không phải escape HTML.
- ⚠️ Đoạn mã **tự báo kết quả** (`✓ Đã sao chép N hồ sơ` / `✗ Không lấy được cặp nào` kèm số dòng `<tr>`,
  số dòng có HSBT, số dòng có link) — chạy im lặng thì người dùng không biết nó có chạy không.
  Đã kiểm 2 nhánh bằng trang giả lập: 3/3 cặp (có cả dòng `onclick`), và nhánh chẩn đoán khi trang
  không có `DetailClaim` trong HTML.
- ⚠️ **Hai thứ KHÔNG phải lỗi của đoạn mã**, đã ghi sẵn trong hộp hướng dẫn vì người dùng đã báo nhầm
  một lần (26/11/2026): (1) Console của trang BTXCG sẵn có dòng đỏ `Failed to load resource … 
  Mulish-Regular.ttf 404` — trang PTI thiếu file phông chữ; (2) lần đầu dán vào Console, Chrome bắt
  gõ tay `allow pasting` rồi mới cho dán.

### Hàm & cạm bẫy

| Thành phần | Vai trò |
|---|---|
| `CLAIM_RE` | `/\d{5,9}\/[0-9A-Za-z._-]+(?:\/[0-9A-Za-z._-]+){1,4}\/[A-Z]{2}\/\d{4}/g` + kiểm `includes('/BT/')`. ⚠️ Đuôi nghiệp vụ **không chỉ `XO`** — dữ liệu thật có `…/BT/013-02/XM/2025`; và có dạng ngắn `0001423/BT/000-013/XO/2026` (22 HS) |
| `linkifyClaims(root)` | Bọc text node khớp regex. **Chạy `_clLinkTitled(root)` trước** |
| `_clLinkTitled(root)` | ⚠️ **Cạm bẫy chính**: 5 bảng in số HSBT đã **cắt ngắn** `cutTxt(hsbt,22)` và giữ số đầy đủ ở `title=` (bảng tồn tab Tiến độ, DS cần rà soát / có giảm trừ, công nợ, tạm ứng) → text hiển thị **không khớp** `CLAIM_RE`. Hàm này bọc theo `title`, link giữ nguyên chữ đang hiển thị, số đầy đủ vào `data-hsbt`. Chỉ xử lý ô có đúng 1 text node con |
| `claimLinkInit()` | Quét `#dashboard` 1 lượt rồi gắn **MutationObserver** (debounce 90ms, cờ `_clBusy` chống tự kích hoạt) + 1 listener click uỷ quyền. Nhờ observer, bảng dựng sau (tab Tra cứu, thẻ hồ sơ Trợ lý GĐV) tự có link mà **không phải sửa từng hàm render**. Gọi ở cuối `renderAll()` |
| `claimRelink()` | Gỡ lớp `<a>` rồi quét lại sau khi nạp/xoá bảng tra. ⚠️ Khi gỡ phải trả lại **`a.textContent`** (chữ đang hiển thị), không phải `data-hsbt` — ô cắt ngắn sẽ dài ra và phá bề ngang bảng |
| `claimLoadIds()` · `claimClearIds()` · `claimUpdateCount()` | Nạp / xoá / đếm bảng tra |
| `.hsbt-link` | Gạch chân nét đứt + `::after` mũi tên, **màu kế thừa ô** — cố ý không dùng nền màu để không phá sọc ngựa vằn và các ô tô cảnh báo của bảng. `@media print` bỏ gạch chân và mũi tên |

- Trang **không gửi gì** sang hệ thống BTXCG ngoài cú mở tab của chính người dùng; bảng tra không ra khỏi máy.
- `CLAIM_SKIP` loại `a,script,style,textarea,option,button,select,.claim-box` — nhờ vậy ô dán và đoạn
  mã trong hộp Tiện ích không bị bọc link, và thao tác là **idempotent** (text đã nằm trong `<a>` bị bỏ qua).

### Đo thật (dữ liệu 10/2026 — 2.200 HS, Chrome headless)

**2.463 liên kết / 2.133 hồ sơ khác nhau** ngay sau `renderAll()`, **0 ô còn số HSBT dạng text trơ**;
tab Tra cứu và Trợ lý GĐV dựng sau cũng được bọc (tổng 2.465). Nạp bảng tra 2 cặp → 3 link đổi sang
`DetailClaim` đúng (`%2f` → `%2F`, tương đương theo chuẩn URL), `nested = 0` (không có link lồng),
`renderAll()` lần 2 không nhân bản link. `overflowX = 0` ở 1600 / 1280 / 1100 / 780px và ở 390px
(iframe), **0 lỗi JS** ở mọi bước.

## Tải 5 file kết xuất lên Google Sheet (12/12/2026)

**Việc cần làm**: mỗi kỳ báo cáo, 5 file `.xlsx` kết xuất từ ứng dụng PTI phải vào đúng 4 sheet của
file Dulieu trên Google Sheet, dữ liệu cũ xoá sạch. Trước đây làm tay (mở từng file, copy, dán đè).

**Vì sao phải có Apps Script**: `index.html` là trang tĩnh trên GitHub Pages — nó *đọc* được Sheet
qua bản CSV xuất bản, nhưng **không có đường ghi**. Ba cách ghi khả dĩ:

| Cách | Vì sao không chọn / chọn |
|---|---|
| Google Sheets API + OAuth (GIS) trong trang | phải đăng ký OAuth client, khai báo origin, mỗi lần dùng phải qua màn đồng ý; client_id nằm trong mã nguồn công khai |
| Script Node ở máy + service account | phải phát file khoá JSON cho từng máy, và người dùng muốn bấm nút ngay trên dashboard |
| **Apps Script Web App gắn trong file Dulieu** ✔ | không cần khoá ở máy, chạy dưới quyền chủ file, chỉ cần dán URL `/exec` + token một lần trên mỗi máy |

**Đánh đổi đã chốt**: Web App phải đặt *Ai có quyền truy cập = **Bất kỳ ai*** (trình duyệt gửi POST
không kèm phiên đăng nhập Google), nên **token trong `Code.gs` là lớp chặn duy nhất**. Vì vậy URL +
token **không bao giờ nằm trong repo**, chỉ ở localStorage `pti_gs_upload` của từng máy. Ai có cả
hai thì ghi đè được sheet → đổi token là đổi 1 dòng trong `Code.gs` rồi triển khai lại phiên bản mới.

**Những chỗ dễ sai, đã xử lý**:

1. **Dòng tiêu đề trang.** Bản kết xuất có 1–4 dòng tiêu đề trước header. `index.html` đọc
   `XCG05_HSBT` bằng `sheet_to_json(ws,{defval:''})` **không có `header:1`** → **dòng 1 của sheet
   phải là hàng tên cột**. `gsUpHeaderIdx()` dò hàng chứa tên cột mốc (`Số HSBT`, `STT`/`Biển số xe`,
   `KENH_TONG`…); không thấy thì lấy hàng đầu tiên có số ô ≥ 60% hàng rộng nhất (dòng tiêu đề trang
   chỉ có 1–2 ô). Gửi nguyên file là dashboard đọc ra 0 hồ sơ.
2. **Nối `dgq.xlsx` theo vị trí cột, trái→phải.** Bản đầu xếp lại cột theo *tên* cho khớp tiêu đề
   sheet; **người dùng bỏ bước đó 12/12/2026** — hai bản kết xuất cgq/dgq ra từ cùng một màn hình của
   ứng dụng PTI nên cùng khuôn cột, xếp theo tên chỉ thêm chỗ sai khi hệ thống đổi cách viết tên cột.
   Nay chỉ **bỏ hàng tiêu đề** rồi ghi tiếp nguyên thứ tự cột. Vẫn đối chiếu **số cột** với phần đã có
   trên sheet (lấy từ tiêu đề `cgq.xlsx` cùng lượt, hoặc `action:'header'`) và in cảnh báo nếu lệch —
   cảnh báo thôi, không chặn. **Đừng tự dựng lại bước xếp cột theo tên.**
3. **Định dạng số.** `setNumberFormat('@')` trước `setValues` để Sheet không tự đổi kiểu:
   `Số ID Call` 14 chữ số (thành số mũ), `"2.335.000"` (thành 2.335), `"11/09/2026"` (thành ngày kiểu
   Mỹ). Đúng với giả định của `numStr()` và của `_ccAoaToRecs` — xem mục ĐỊNH DẠNG SỐ.
4. **CORS.** Gửi `Content-Type: text/plain;charset=utf-8` để thành yêu cầu "đơn giản" — Apps Script
   không trả header cho bước preflight `OPTIONS`, gửi `application/json` là trình duyệt chặn.
   `/exec` trả HTML (trang đăng nhập) = bản triển khai chưa đặt "Bất kỳ ai" → thông báo nói rõ.
5. **Chia khối.** `GS_UP_CELLS = 20000` ô mỗi POST (≈333 dòng × 60 cột). Khối đầu `mode:'clear'`,
   các khối sau `'append'` → mỗi khối là một lần chạy riêng, không chạm trần 6 phút của Apps Script.
   `LockService` chặn hai phiên tải chồng nhau.
6. **Không chọn file nào cho một sheet thì sheet đó không bị chạm tới** — tải lại riêng một file được.

**Đã kiểm thử** (mô phỏng trong Node với SheetJS, stub `fetch`/`document`): file có 4 dòng tiêu đề
trang + dòng trống giữa bảng → tiêu đề về dòng 1, bỏ dòng trống; `dgq` khác khuôn cột →
vẫn nối nguyên thứ tự trái→phải kèm cảnh báo lệch số cột; `dgq` tải riêng (không kèm `cgq`) → nối đúng;
file 1.000 dòng × 60 cột → 4 lần POST (333/333/333/2), `clear` rồi `append`, tổng 1.001 dòng.

## Workflow "Tóm tắt hồ sơ tồn mỗi sáng" (GitHub Actions, 12/2026)

Mỗi **08:00 giờ Việt Nam, thứ Hai → thứ Sáu**, GitHub Actions sinh **một bản tóm tắt hồ sơ
tồn riêng cho từng GĐV**, dạng text thuần để **copy dán vào nhóm Zalo GĐV**. Người dùng chốt
hướng này (11/12/2026): Zalo không có API gửi tự động nên workflow **chỉ dựng sẵn nội dung**,
việc gửi vẫn do người dùng dán vào nhóm.

| Thành phần | Vai trò |
|---|---|
| `.github/workflows/tomtat-ton-sang.yml` | `cron: '0 1 * * 1-5'` (01:00 UTC = 08:00 VN) + `workflow_dispatch`. `env.TZ=Asia/Ho_Chi_Minh`, `permissions: contents:read`, `concurrency` chống chạy trùng |
| `tools/morning/extract-core.js` | **Cắt hàm/hằng THUẦN khỏi `index.html`** rồi chạy trong `vm`; `assertCore()` kiểm 20 ca |
| `tools/morning/fetch-sheet.js` | Đọc CSV *Xuất bản lên web* (thử lại 3 lần, timeout 30s) + `parseCSV` tự viết + `aoaToRecords` dò hàng header |
| `tools/morning/tomtat-ton-sang.js` | Script chính. Cờ `--out` · `--max` (số hồ sơ liệt kê mỗi phần, mặc định 10) · `--quiet` |
| `STALE_DAYS = 3` | Sheet chậm hơn mốc này → **mỗi tin tự in dòng cảnh báo** "Google Sheet chưa được cập nhật N ngày" |
| `cleanCell()` / `ERR_CELL` | Lọc ô lỗi công thức (`#ERROR!`, `#N/A`…) lọt qua CSV — cột tên gara có thật |
| `tools/morning/gui-zalo.js` | Gửi qua **Zalo Bot API**; `splitForZalo()` chia tin, `--dry-run`, `--only <mã>` |
| `tools/morning/zalo-chat-ids.js` | Gọi `getUpdates` rồi **duyệt đệ quy tìm mọi `chat.id`** — hình dạng phản hồi không được tài liệu hoá đủ |

### ⚠️ Logic được CẮT từ index.html, không sao y

Số trong tin nhắn phải khớp đúng số trên dashboard, nên `extract-core.js` cắt thẳng
`numStr` · `parseTon` · `parseMoney` · `parseDate` · `gdvKey` · `isResolved` · `dayGap` ·
`dataAsOf` · `lastStage` · `normPlateLabel` · `_ccPick` · `_ccAoaToRecs` và các hằng
`GDV_NAMES` · `STAGE_FLOW` · `STAGE_NEXT` · `CC_COL` · `CC_WARN_DAYS` · `CC_NEAR_DAYS` ·
`GDRIVE_PUB_ID` · `GDRIVE_GID` · `GDRIVE_CC_GID` ra khỏi `index.html`.

- Cắt theo **tên hàm + cân bằng ngoặc** (bỏ qua chuỗi & chú thích), **không theo mốc dòng**
  như `kb-env.js` — bền hơn khi file đổi.
- `assertCore()` ném lỗi nếu quy ước lệch → **workflow đỏ và KHÔNG sinh tin nào**. Cố ý:
  thà không có báo cáo còn hơn gửi báo cáo sai số cho 7 GĐV.
- Đổi tên/đổi quy ước các hàm trên trong `index.html` thì **chạy `node tools/morning/extract-core.js`**
  để biết ngay còn khớp hay không.

### ⚠️ Kết quả KHÔNG commit vào repo

`tools/morning/out/` nằm trong `.gitignore`. Bản tóm tắt chứa **số HSBT + biển số xe**, mà
`baocaotuan` là repo **công khai** — commit vào là nằm lại trong lịch sử git vĩnh viễn.
Đường lấy kết quả: tab **Actions** → lần chạy mới nhất → **Job Summary** (bảng tổng hợp + 7
khối gập, bấm nút copy của khối mã rồi dán Zalo), hoặc **artifact** `tomtat-ton-<số>` (14 ngày).

> Job Summary và artifact của repo công khai thì **ai cũng xem được**. Muốn kín hẳn thì chuyển
> workflow sang một repo **riêng tư** (Pages của `baocaotuan` vẫn giữ nguyên), vì đặt chính
> `baocaotuan` thành private sẽ **tắt GitHub Pages** (Pages từ repo private cần GitHub Pro).

### Gửi qua Zalo Bot (11/12/2026)

Người dùng chốt: **gửi thẳng vào nhóm Zalo GĐV bằng Zalo Bot**, thay cho việc dán tay.
Đường dán tay (Job Summary) **vẫn giữ** làm dự phòng — bước gửi tự bỏ qua khi chưa có token.

| | |
|---|---|
| Endpoint | `POST https://bot-api.zaloplatforms.com/bot<TOKEN>/sendMessage`, body `{chat_id, text}` |
| Phản hồi | `{"ok":true,"result":{"message_id":"…","date":…}}` — script coi **thiếu `ok:true` là lỗi**, kể cả khi HTTP 200 |
| Secrets | `ZALO_BOT_TOKEN` (bắt buộc) · `ZALO_GROUP_CHAT_ID` (nhóm) · `ZALO_CHAT_IDS` (gửi 1-1, `MÃ=chatid,…` hoặc JSON) · variable `ZALO_SEND_SUMMARY=1` |
| Vị trí khai báo env | **cấp job**, không phải cấp step — `if: env.ZALO_BOT_TOKEN != ''` không đọc được `env` của chính step đó |
| Tài liệu | <https://docs.zaloplatforms.com/docs/BOT/apis/sendMessage> · <https://docs.zaloplatforms.com/docs/BOT/create_bot> · <https://docs.zaloplatforms.com/docs/BOT/best-practices/build-bot-interaction-with-group> |
| Bot đang dùng | `account_name` **bot.YixheIDK** · `display_name` **Bot Chinhnh** · `account_type` BASIC. ⚠️ **Token và mọi `chat_id` chỉ nằm trong GitHub Secrets** — không ghi vào repo, kể cả phần id đứng trước dấu `:` của token (nó là một nửa token) |

- ⚠️ **`text` tối đa 2000 ký tự** — bản của HUONGNV đã ~2.420. `splitForZalo()` chia theo
  **ranh giới dòng** (không cắt ngang một hồ sơ), gắn `[1/2] còn tiếp…` và **nhắc lại tiêu đề
  ở phần sau** (trong nhóm 7 người, tin mở đầu bằng `[2/2] 4) 14A-725.90…` thì không rõ của ai).
  Trần nội bộ đặt **1900** để còn chỗ cho nhãn. Đã kiểm ghép lại đủ **53/53 dòng**.
- ⚠️ **Bot KHÔNG gửi được tới người/nhóm chưa từng tương tác với nó.** Phải: thêm bot vào nhóm
  rồi nhắn có `@tên-bot` (đường nhóm), hoặc từng GĐV nhắn cho bot (đường 1-1). Sau đó chạy
  `zalo-chat-ids.js` **ngay** — `getUpdates` chỉ trả tin chưa đọc.
- ✅ **Gửi vào NHÓM CHẠY ĐƯỢC — đã đo thật 11/12/2026.** Tài liệu chính thức *Hướng dẫn sử dụng
  Zalo Bot tương tác với Nhóm Chat* vẫn ghi *"Tính năng đang trong giai đoạn thử nghiệm nội bộ,
  sẽ được ra mắt trong thời gian tới."* — **câu đó đã lỗi thời**, đừng tin nó mà bỏ đường nhóm.
  Thực tế: nhắn `@Bot Chinhnh …` trong nhóm *Nội bộ P. Giám định* → `getUpdates` trả đúng
  `chat_type:"GROUP"`, và `sendMessage` tới `chat_id` đó trả `ok:true`.
  - **`chat_id` của nhóm mở đầu bằng `zgr-`** (chat riêng thì không) — dấu hiệu nhận biết nhanh
    khi đọc kết quả `zalo-chat-ids.js`.
  - Cách lấy: thêm bot vào nhóm → **nhắn một tin có `@tên-bot`** → chạy `zalo-chat-ids.js` ngay.
    Không cần mục "Mời Bot vào nhóm" trong Zalo Bot Creator, cũng **không cần là trưởng nhóm**.
  - Trong nhóm, bot **chỉ nhận** tin khi có `@tên-bot` **hoặc** khi ai đó *Trả lời (Quote)* một
    tin của bot. Điều này **không ảnh hưởng việc GỬI** — chỉ cần lấy `chat.id` của nhóm một lần.
  - ⚠️ Lần đo **đầu** cùng ngày, nhắn trong nhóm **không sinh update nào** và tôi đã kết luận sớm
    là "Zalo chưa mở". Nguyên nhân thật gần như chắc là **bot lúc đó chưa ở trong nhóm**, hoặc
    `getUpdates` đã bị một lượt gọi khác tiêu thụ. **Bài học: đừng kết luận "tính năng chưa mở"
    từ việc `getUpdates` trả rỗng** — rỗng chỉ có nghĩa là không có update đang chờ.
  - Tài liệu **không nói** `chat.id` của nhóm có bền theo thời gian hay không → sau khi lấy được,
    đừng coi là vĩnh viễn; gửi lỗi thì lấy lại bằng `zalo-chat-ids.js`.
  - Đường **gửi riêng 1-1** (`ZALO_CHAT_IDS`) vẫn chạy và vẫn giữ: mỗi người chỉ thấy việc của
    mình. Đặt cả 2 secret thì script gửi **cả hai đường**.
  - Nguồn: <https://docs.zaloplatforms.com/docs/BOT/best-practices/build-bot-interaction-with-group>
- ⚠️ `getUpdates` **không dùng được khi bot đã đặt webhook** → `deleteWebhook` trước.
- ⚠️ Mỗi tin **tính vào hạn mức tin nhắn hàng tháng của bot** (Zalo không công bố số).
  Đường nhóm tốn **9 tin/sáng** (1 bảng tổng hợp + 7 bản, HUONGNV chia 2); script nghỉ **1,2s** giữa 2 tin vì rate limit không công bố.
- ⚠️ **Không in token, không in đủ `chat_id`** ra log (chỉ 4 ký tự cuối) — log Actions của repo
  công khai ai cũng đọc được. Giữ nguyên tính chất này khi sửa.
- Đo thật trên **API thật** (11/12/2026): `getMe` → `ok`, `can_join_groups:true`, chưa đặt webhook.
  Gửi **thành công 1 tin 1-1** (bản CHINH05, 920 ký tự) và **1 tin vào nhóm** (`chat_type:"GROUP"`,
  id mở đầu `zgr-`) → cả hai trả `message_id`, tin hiện trong Zalo. Chạy thử chế độ nhóm với dữ
  liệu thật: **9 tin** (1 bảng tổng hợp 532 ký tự + 7 bản GĐV, trong đó HUONGNV chia 1.850 + 617),
  tin dài nhất **1.896 ký tự** — không tin nào vượt trần 2.000.
- Đo thật trên **server giả lập**: **12 tin** gồm cả đường nhóm và 1-1, tin dài nhất **1.895 ký tự**,
  **0 tin vượt trần**; token sai → thử lại 3 lần rồi `exit 1` và **không lộ token trong log**.
- ⚠️ `getUpdates` **tiêu thụ** update: lấy được rồi thì lần gọi sau không thấy lại. Lấy `chat_id`
  xong phải chép ngay; mất thì nhờ người đó nhắn bot một tin mới. Long-poll hết hạn trả
  `{"ok":false,"error_code":408}` — **không phải lỗi**, chỉ là "chưa có tin nào".

### Nội dung mỗi tin

Số tồn + 4 dải ngày tồn (quy ước `≥90` giống dashboard) · **hồ sơ đang dừng ở bước nào** kèm
việc phải làm tiếp từ `STAGE_NEXT` · danh sách **tồn ≥90 ngày** (không có thì lấy >45) kèm
gara và tiền ước · hồ sơ **đứng yên >30 ngày không chuyển bước** · xe **Callcenter phải trình
HỦY** quá 15 ngày. File `_NGOAI-DANH-SACH.txt` chỉ sinh khi có hồ sơ tồn mang mã GĐV ngoài
`GDV_NAMES` (để tổng luôn khớp).

- ⚠️ **Hai mốc thời gian khác nhau, đúng như dashboard**: hồ sơ tồn tính theo `dataAsOf(rows)`;
  riêng mục Callcenter đếm theo **hôm nay** (danh sách việc đang chờ) — vì thế workflow phải
  đặt `TZ`, nếu không "hôm nay" lệch sang ngày UTC.
- ⚠️ Mất sheet `Ton Callcenter` **vẫn gửi được** (bỏ mục trình HỦY + ghi cảnh báo ở
  `_TONG-HOP.txt`); mất sheet hồ sơ thì `exit 1` → GitHub gửi email báo job đỏ.
- ⚠️ GitHub **tự tắt workflow theo lịch sau 60 ngày repo không hoạt động** → vào Actions bấm
  *Enable workflow*. Cron của GitHub cũng **trễ 5–20 phút** khi tải cao, không phải lỗi cấu hình.

### Đo thật (11/12/2026, chạy tay trên máy)

CSV hồ sơ **1.712.685 byte · 2.445 hồ sơ**, sheet Callcenter **15 dòng**. Tồn toàn phòng
**170 hồ sơ** — khớp số của hộp drill-down bảng GĐV. Theo GĐV (tồn · ≥90 · >45 · CC phải hủy):
HUONGNV 59·5·17·0 · TUYENLM 32·3·5·0 · TUNGHX 31·1·2·1 · DUYNT 16·1·1·0 · SONTT 16·0·0·0 ·
CHINH05 10·0·1·0 · VIETNT05 6·0·0·0. Job Summary ra **13.001 byte · 7 khối GĐV**.
Sheet hồ sơ khi đó mới có số liệu đến **03/12** nên cả 7 tin đều in dòng cảnh báo lệch 8 ngày.
Đã kiểm 3 nhánh lỗi: gid sai → `HTTP 400`, pub id sai → `HTTP 404`, mất riêng sheet Callcenter
→ vẫn sinh đủ 7 bản.

## Thiết kế UI hiện tại (quan trọng — không thay đổi tuỳ tiện)

### Màu sắc & nền

| Thành phần | Giá trị |
|------------|---------|
| Nền trang | `linear-gradient(150deg, #dce8f5 → #ede7f8 → #f8e9e0 → #fafaf0)`, `background-attachment: fixed` |
| Chart card | `#FAFAF5` (trắng kem), `box-shadow: 0 4px 24px rgba(0,0,0,.08)` |
| Info card (Infographic) | `#fff`, `box-shadow: 0 4px 20px rgba(0,0,0,.06)` |
| CSS variable `--claude` | `#DA7756` (Claude Orange — dùng làm accent) |
| CSS variable `--claude-light` | `#FDF1EE` |

### Tab — 3D Press Button

Mỗi tab có màu gradient riêng, hiệu ứng nổi/nhấn kiểu nút 3D vật lý:

| # | Tab | Màu gradient |
|---|-----|-------------|
| 1 | 📊 Tổng quan | `#60a5fa → #1d4ed8` (xanh dương) |
| 2 | 👤 Theo GĐV | `#34d399 → #047857` (xanh lá) |
| 3 | ⏱️ Tiến độ & Hồ sơ tồn | `#94a3b8 → #334155` (xám thép) |
| 4 | 🛡️ Kiểm soát rủi ro | `#f87171 → #7f1d1d` (đỏ đậm) |
| 5 | 💡 Đề xuất cải tiến CLDV | `#fb7185 → #be123c` (hồng đỏ) |
| — | 🔍 Tra cứu tiến trình | `#fbbf24 → #b45309` (vàng cam) — không có nút tab, màu ở `.dash-dd [data-d="search"]` |
| — | 🧰 Tiện ích | `#818cf8 → #3730a3` (indigo) — không có nút tab, màu ở `.dash-dd [data-d="tienich"]` |
| — | 🧰 Tiện ích | `#818cf8 → #3730a3` (indigo) — không có nút tab, màu này nay nằm ở `.dash-dd [data-d="tienich"]` (mục cuối droplist) |

**Nền nội dung tab (`.tab-pane`)**: mỗi tab có nền gradient pastel dịu cùng tông màu nút tab (xanh dương / xanh lá / tím / cyan / hồng nhạt), bo góc 16px, viền trắng mờ.

**Thanh tab nằm TRONG topbar (11/2026)**: `.tabs#main-tabs` đã chuyển từ `.content` vào trong `.topbar` (topbar vốn `position:sticky;top:0` nên tab luôn hiện khi cuộn — **đã gỡ** rule sticky riêng `top:64px` của `.tabs`).
- Thứ tự trong topbar: logo → `.topbar-center` (tiêu đề + badge ngày) → `.tabs` (đẩy sang phải bằng `margin-left:auto`).
- **Tự co cho vừa 1 hàng**: `fitTopTabs()` thêm dồn `tt-c1…tt-c6` (giảm gap/padding → cỡ chữ `.82rem → .53rem`) tới khi `scrollWidth <= clientWidth` (so **không có dung sai** — khít đúng mép vẫn coi là tràn vì sẽ cắt mất bóng nút 3D); hết mức mà vẫn tràn thì bật `tt-scroll` (cuộn ngang, không cắt mất tab). Gọi ở cuối `renderAll()`, khi `resize` (debounce 120ms) và **sau `document.fonts.ready`** (lần đo đầu webfont chưa tải xong → chọn mức co quá nhẹ). Thoát sớm khi `offsetWidth===0` (đang ở màn đăng nhập/upload) hoặc `innerWidth<=600`.
- **601–1150px**: topbar `flex-wrap:wrap`, thanh tab xuống hàng riêng chiếm trọn bề ngang (ép 1 hàng ở dải này thì hết cả 6 mức co vẫn tràn — đo thật ở 1002px). Đo thật mức co (6 nút tab + tiêu đề "Báo cáo tuần - KV 013" cỡ 1.32rem, số là `window.innerWidth`): 1898/1578px → không co · 1478px → `tt-c1` · 1418/1344px → `tt-c2` · 1258px → `tt-c4` · 1178px → `tt-c5` · ≤1150px → 2 hàng (1138px không co, 1002px `tt-c1`, 778px `tt-c4`). Mọi bề rộng đều `overflowX = 0` và khoảng hở tiêu đề↔tab ≥ 12px, không phải dùng `tt-scroll`.
- ⚠️ **Chụp màn hình bằng Chrome headless đo sai bề ngang**: `--screenshot` phóng viewport ra hết chiều cao trang nên thanh cuộn dọc biến mất → `innerWidth` tăng ~22px, đủ để nhảy qua mốc 1150px và chụp ra cảnh "tab đè lên tiêu đề" không có thật. Muốn kiểm tra thì đọc số đo bằng `--dump-dom` (getBoundingClientRect), hoặc chụp ở bề ngang nằm giữa dải (vd 1100px / 1500px), đừng chụp sát mốc.
- **≤600px**: tab chiếm cả hàng trong topbar, cuộn ngang, `fitTopTabs()` không can thiệp.
- Lưu ý: không thêm `overflow` (hidden/auto/scroll) cho `body` hay `#dashboard` — sẽ làm hỏng `position:sticky` của topbar.

**Khoảng cách dọc (09/2026)**: đã thu hẹp để nhường không gian cho vùng dữ liệu — `.content` padding-top `24px → 10px` (tablet `8px`, mobile `6px`), `.tabs` margin-bottom `24px → 12px` (mobile `8px`).

**Thanh lọc chung đã bị xoá (09/2026)** — 3 bộ lọc GĐV / Nghiệp vụ / Trạng thái cùng `getFiltered()`, `buildGdvFilter()` và toàn bộ CSS `.filter-bar` đã gỡ bỏ. `renderAll()` nay tính thẳng `computeStats(RAW)`; muốn lọc/cắt lát dữ liệu thì dùng khối **Phân tích đa chiều** (7 tiêu chí nhóm, cuối tab Tổng quan) hoặc **Tra cứu tiến trình** (menu thả xuống).

**Topbar rút gọn (11/2026)** — theo yêu cầu người dùng:
- Tiêu đề: **"Báo cáo tuần - KV 013"** (11/2026, rút gọn từ "Báo cáo tuần - Phòng CH& Giám định KV Quảng Ninh"), đặt **cách logo đúng 12mm** (`.topbar-center{margin-left:12mm}`; ≤1150px còn 8mm, mobile 0). `.topbar` đổi `justify-content` thành `flex-start`.
- Cỡ chữ tiêu đề **1.32rem / 700** (tablet 601–900px `1.1rem`, mobile ≤600px `.98rem`); tiêu đề và dòng badge ngày dữ liệu **căn giữa theo nhau** (`.topbar-center{text-align:center}` + `.topbar-meta{justify-content:center}`) — khối này tự co theo nội dung nên "căn giữa" là giữa của chính cặp 2 dòng, không phải giữa topbar.
- ⚠️ `.topbar-center{flex:0 0 auto}` + `padding-right:16px`: tiêu đề `white-space:nowrap` mà cho co (`flex-shrink:1`) thì chữ **tràn đè lên thanh tab** (flex item vẫn vẽ phần vượt khung). Thiếu chỗ thì để `fitTopTabs()` co thanh tab, đừng co khối tiêu đề.
- **Đã gỡ khỏi topbar**: pill số hồ sơ `#record-count` (và dòng gán nó trong `renderAll()`), nút "↩ Tải file khác" (`.btn-reset`), CSS `.topbar-right`/`.topbar-count`. **23/11/2026 dọn nốt mã chết**: hàm `resetApp()` và CSS `.btn-reset` đã xoá hẳn (không còn nút nào gọi tới).
- ⚠️ **Nút 🔄 Làm mới KHÔNG tồn tại trong DOM** — `#btn-refresh` chỉ còn là id được 5 chỗ JS tham chiếu (`_driveFail`, `_applyDriveRaw`, `refreshFromDrive`), tất cả đã bọc `if(rb)` nên không lỗi; hàm `refreshFromDrive()` là **mã chết** (không nút nào gọi). Đừng viết tài liệu/hướng dẫn nhắc người dùng bấm nút này.
- ⚠️ **Nút "📤 Tải file từ máy" trên topbar đã GỠ HẲN 12/12/2026** — người dùng yêu cầu vì dễ nhầm với khối **⬆️ Tải dữ liệu lên Google Sheet** ở tab Tiện ích (hai việc ngược chiều nhau: một bên nạp file vào dashboard, một bên đẩy 5 file kết xuất lên Sheet). Xoá 3 chỗ: CSS `.btn-topload`, khối HTML (`#file-input-top` + `#btn-topload`) trong `.topbar-meta`, listener `change` trong phần FILE LOAD. Nạp file từ máy nay chỉ còn card ở màn chọn nguồn. **Ghi chép bên dưới giữ lại để nếu khôi phục thì không dẫm lại cạm bẫy cũ.**
- ~~**Nút "📤 Tải file từ máy" trên topbar dashboard**~~ (`.btn-topload` + `#btn-topload`, 12/2026 — người dùng yêu cầu vì **Trellix chặn link dữ liệu Google Drive** ở máy cơ quan nên file xlsx ở máy thành đường nạp chính): đặt **trong `.topbar-meta`**, ngay sau `#file-date-badge`. ⚠️ Không đặt thành flex item mới ở hàng ngoài của `.topbar` — item mới ở đó ăn chỗ của `.tabs` và ép `fitTopTabs()` co sớm hơn; nằm trong `.topbar-meta` thì chỉ nới khối `.topbar-center` (đã `flex:0 0 auto`) theo bề ngang 121px.
  - ⚠️ Dùng **input riêng `#file-input-top`**, không bấm nhờ `#file-input`: input kia nằm trong `#upload-screen` đang `display:none` khi dashboard hiện.
  - ⚠️ Listener `change` phải **xoá `e.target.value`** trước khi gọi `loadFile`, nếu không chọn lại **đúng** file vừa chọn sẽ không kích hoạt `change` — đúng thao tác hay dùng nhất: sửa `Dulieu.xlsx` ở máy rồi nạp lại cùng tên file.
  - Nút nằm trong `#dashboard` nên tự ẩn ở màn đăng nhập/chọn nguồn (đã đo `height = 0` khi `show('upload-screen')`), không cần JS bật/tắt.
  - Đo thật (Chrome headless): nút `display:flex`, 121×23px, `inputClicked = 1`, `loadFile` nhận đúng tên file, `value` về rỗng sau khi đọc; `pageOverflowX = 0` và `topbarOverflowX = 0` ở 1578 / 1258 / 1078 / 778px; mức co thanh tab 1578px không co · 1258px `tt-c1` · ≤1150px topbar xuống 2 hàng; 0 lỗi JS.
- Muốn đổi hẳn nguồn dữ liệu thì xoá cache trình duyệt — hoặc dùng luôn nút **Tải file từ máy** ở trên.
- Tên nguồn dữ liệu ("Google Drive — Dulieu.xlsx" / tên file upload) **không hiển thị**: `#topbar-file` vẫn còn trong DOM nhưng `display:none` để `_applyDriveRaw()`/`handleFile()` ghi vào không lỗi. Badge ngày dữ liệu `#file-date-badge` giữ nguyên.

- Trạng thái mặc định: `transform: translateY(-3px)`, `box-shadow: 0 6px 0 rgba(0,0,0,0.22)`
- Hover: `translateY(-5px)`, shadow `8px`
- Active/nhấn: `translateY(+2px)`, shadow `2px`

### Biểu đồ — Chart.js 4

**Bar chart (cột trụ 3D — sắc nét):**
- `cylinderPlugin`: nắp đỉnh = ellipse màu **đặc** sáng hơn màu cột (`shadeHex` +0.55→+0.12, gradient ngang) + viền đậm sắc nét (`shadeHex` −0.28, lineWidth 1.2); đáy = nửa ellipse dưới màu đậm của cột. **Không dùng radial gradient trắng mờ.**
- Màu nắp lấy từ `ds._cyl` (`{top,bot}` hex) — `buildBar` tự gắn từ `GRAD_PALETTE`; nếu `backgroundColor` là mảng hex per-bar thì nắp theo từng bar
- Gradient thân cột: đậm ở đáy → màu gốc (55%) → `shadeHex(top, 0.3)` sáng đặc ở đỉnh (không còn stop trắng trong suốt)
- `GRAD_PALETTE` 7 màu (indigo/emerald/amber/red/violet/cyan/orange)
- `borderRadius: {topLeft:0, topRight:0, bottomLeft:5, bottomRight:5}`
- Animation: `easeOutQuart`, 1000ms

**Chart TLBT XO (`_buildDualNvBtChart`)**: dual-axis bar (doanh thu trái, TLBT% phải) — đồng dạng `buildBar`: gradient cột đậm→sáng, `cylinderPlugin` (datasets gắn `_cyl` thủ công), `borderRadius` đáy 5px, animation `easeOutQuart` 1000ms. TLBT (%) hiển thị **2 số thập phân** (`toFixed(2)`) ở cả bảng và tooltip chart; `parsePct` làm tròn 2 chữ số.

**Donut chart (vòng tròn 3D — ánh kim):**
- Gradient kim loại theo bán kính từng múi (`shadeHex`): sáng ở trong → màu gốc → tối ở mép
- `metallicSheenPlugin`: dải sáng chéo trắng + viền sáng mép ngoài trên vành donut
- CSS transform trực tiếp trên canvas: `perspective(480px) rotateX(24deg) scaleY(0.86)`
- Hover chuột: `rotateX(12deg)` — ngẩng lên
- `shadow3DPlugin`: đổ bóng canvas
- Animation: `easeOutBack`, 1100ms, `animateScale: true`

### Quy tắc khi Claude chỉnh sửa index.html

- Không thay đổi cấu trúc upload → loading → dashboard
- Không thay đổi hàm `computeStats()` trừ khi thêm trường mới — hàm trả về `rows: data` (mảng đã lọc) để các hàm render dùng thay vì `RAW`
- Khi thêm tab mới: thêm cả button, div container, case switchTab, hàm render, và gọi trong renderAll()
- Tiêu đề topbar: **Báo cáo tuần - KV 013** (footer vẫn giữ **PTISOS - Văn phòng Miền Bắc - Phòng Khu vực Quảng Ninh**)
- Màu brand PTI: `#1565C0` · Font: `Be Vietnam Pro`
- **Không** thay đổi `cylinderPlugin`, `shadow3DPlugin`, `GRAD_PALETTE` trừ khi người dùng yêu cầu
- Khi thêm chart bar mới → dùng `buildBar()`, chart donut mới → dùng `buildDonut()`

## Quy ước ngưỡng ngày tồn (QUAN TRỌNG)

| Bucket | Điều kiện | Ghi chú |
|--------|-----------|---------|
| 1–30 ngày | `n >= 1 && n <= 30` | |
| 31–45 ngày | `n > 30 && n <= 45` | |
| 46–89 ngày | `n > 45 && n < 90` | |
| ≥ 90 ngày | `n >= 90` | Ngưỡng cảnh báo — dùng `>=90` KHÔNG phải `>90` |

- `qua90`: `parseTon(...) >= 90` (dùng nhất quán toàn bộ file)
- `g45_90`: `n > 45 && n < 90` (không bao gồm 90)
- `g90 / b4`: `n >= 90` (bao gồm đúng 90 ngày)
- Hàm `gdvKey(r)` phải dùng khi lấy mã GĐV thay vì `r['GĐV thụ lý']` trực tiếp

## Hàm helper dùng chung

- `parseDate(v)` — hàm global duy nhất parse ngày (Excel serial, Date, string). Không tạo bản sao cục bộ trong các hàm khác.
- `gdvKey(r)` — lấy mã GĐV từ `r['GĐV thụ lý'] || r['Mã GĐV']`
- `numStr(v)` — **chuẩn hoá chuỗi số, dùng trước mọi `parseFloat` đọc dữ liệu hồ sơ**: đọc được cả `1.234.567` lẫn `1,234,567`, và chỉ lấy **số đầu tiên** trong ô. Xem mục "ĐỊNH DẠNG SỐ" — sai chỗ này là tổng tiền lệch cả nghìn lần
- `parseTon(v)` — parse số ngày tồn (qua `numStr`), trả về `null` nếu `n <= 0`
- `parseMoney(v)` — parse số tiền (qua `numStr`), trả về `0` nếu không hợp lệ
- `escH(v)` — thoát ký tự HTML; **dùng cho mọi giá trị lấy từ sheet khi nối vào `innerHTML`**
  (trước 12/2026 chỉ có 2 bản `esc` cục bộ trong 2 hàm)
- `hsDetailList(rows)` / `hsDetailTableHTML(list)` — bảng chi tiết hồ sơ 15 cột dùng chung,
  xem mục "Drill-down bảng tổng hợp hồ sơ tồn theo GĐV"

## Đặc tả 3 báo cáo gốc BC1 / BC2 / BC3 (nay đã gộp)

> 11/2026: tab Báo cáo XO đã bỏ. **BC1 gộp với BC4 → `garageSection()`**, **BC2 + BC3 gộp với Top 50 đứng yên → `tonListSection()`**, cả hai nằm ở tab ⏱️ Tiến độ & Hồ sơ tồn.
>
> **12/2026**: `tonListSection()` **không còn** — bảng 3 của tab đó đã đổi sang *Danh sách hồ sơ
> tồn Callcenter*. Bộ cột của nó được giữ nguyên trong **`hsDetailTableHTML()`**, nay dùng làm
> bảng chi tiết của hộp drill-down bảng GĐV. Sửa hàm đó vẫn phải bảo đảm đủ các cột và điều
> kiện lọc dưới đây. Phần dưới giữ lại vì là **đặc tả gốc của truy vấn và bộ cột** — khi sửa 2 hàm gộp phải bảo đảm vẫn đủ các cột và điều kiện lọc dưới đây.

### BC1 — Thống kê Doanh thu SC các Gara/Showroom (PS năm hiện tại)

Tham chiếu Query: `select [Tên garage (thường gọi)], Count([Tiền ước/duyệt BT]), sum([Tiền ước/duyệt BT]), sum([Tiền BT đã trả cho GR]) Where [Ngày mở HSBT] >= date 'năm-01-01' group by [Tên garage (thường gọi)] order by sum([Tiền ước/duyệt BT]) DESC limit 10`

> ⚠️ Vị trí cột Excel (A/B/C...) không cố định giữa các lần xuất file — mọi truy xuất dữ liệu trong code PHẢI dùng tên cột (header), không dùng chỉ số/chữ cái cột. Bảng dưới chỉ để tham chiếu tên cột, không phải vị trí.

| Cột | Nguồn | Logic |
|-----|-------|-------|
| Tên Gara/SH | `Tên garage (thường gọi)` (fallback `Tên garage (ĐKKD)`) | Group by |
| Số vụ phát sinh | `Tiền ước/duyệt BT` | Count |
| Tiền SC ước BT | `Tiền ước/duyệt BT` | Sum |
| Tiền SC đã BT | `Tiền BT đã trả cho GR` | Sum |

Điều kiện lọc: `Ngày mở HSBT` ≥ 01/01/năm hiện tại · Sắp xếp giảm dần theo tổng tiền ước BT · **Top 30** · Khung cố định `max-height:480px` + scroll dọc, thead sticky

### BC2 — Danh sách chi tiết HS tồn ≥ 90 ngày

Tham chiếu Query: `Select [GĐV thụ lý], [Số HSBT], [Biển số xe], [Mã nghiệp vụ], [Tên garage (thường gọi)], [Mã check], [Mã validate], [Tiền ước/duyệt BT], [Trạng thái hồ sơ], [Số ngày tồn] WHERE [Số ngày tồn]>=90 Order by [Số ngày tồn] DESC`

| Tên cột | Ghi chú |
|---------|---------|
| GĐV thụ lý | dùng qua `gdvKey(r)` |
| Số HSBT | |
| Biển số xe | |
| Mã nghiệp vụ | |
| Tên garage (thường gọi) | fallback `Tên garage (ĐKKD)` |
| Mã check | |
| Mã validate | |
| Tiền ước/duyệt BT | |
| Trạng thái hồ sơ | |
| Số ngày tồn | Điều kiện ≥ 90 |

Tô màu: 🔴 ≥ 180 ngày · 🟡 120–179 ngày · Sắp xếp ngày tồn giảm dần · Header đỏ

### BC3 — Danh sách chi tiết HS tồn >45 và ≤90 ngày

Cùng cấu trúc cột với BC2, lọc: `n > 45 && n < 90` · Header màu vàng/cam · Khung `max-height:480px` + scroll dọc

Helper dùng chung: `makeHsTonRows(list)` và `hsTonHeader` string — tái sử dụng cho cả BC2 và BC3
