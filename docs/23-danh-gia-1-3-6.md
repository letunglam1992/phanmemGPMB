# 23. Đánh giá toàn diện ở phiên bản 1.3.6 (12/11/2026) — trọng tâm: nhập và nhận diện bản đồ

> **Cập nhật cùng ngày — Đợt 1, Đợt 2 bản đồ đã làm** (docs/08 §10, QD-50): BĐ-1 (dò lớp tổng quát), BĐ-2 (nối đầu mút, chỗ hở),
> BĐ-3 (nút lệch ≤ 2 m; nhãn rời **không** gán — tệp thật cho thấy là bộ nhãn khác), BĐ-4 (chủ thứ hai, địa chỉ), BĐ-5 (loại đất
> lạ — chưa có bảng quy đổi mã cũ: cần người dùng cung cấp kèm căn cứ), BĐ-6 (trình nhập từng bước), BĐ-7 (thẻ Rà lỗi), BĐ-8 (mẫu
> cấu hình), BĐ-9 (ranh tuyến khép hai đầu; 1.3.9 làm thêm "tim tuyến + bề rộng"), BĐ-10 (luồng nền; chưa làm dựng lại từng phần),
> BĐ-14 (kiểm thử). Chưa làm: BĐ-11 (lọc màu / kiểu nét), BĐ-12, BĐ-13. Thêm ngoài danh sách: dùng **diện tích ghi ở khung tờ**
> để tìm ranh GPMB / phạm vi và đối chiếu; giữ thửa nhỏ có nút; chấm lớp ranh thửa theo nút.

Thay cho `docs/17` (viết ở 0.3.0, phần lớn P0–P1 trong đó đã làm xong). Mọi nhận định dưới đây ghi rõ mức kiểm chứng:
**[Đã tái hiện]** = chạy thử thật trong phiên này (tệp giả, không dùng dữ liệu thật); **[Đọc mã]** = đọc mã nguồn, chưa chạy;
**[Đo]** = số đo trong phiên. Chưa thử trên tệp bản đồ thật của người dùng (không có trong kho).

## 1. Hiện trạng

| Chỉ số [Đo] | Giá trị |
|---|---|
| Mã nguồn TypeScript (`apps/desktop/src`, `packages`) | ≈ 52.000 dòng, 250 tệp ở ứng dụng |
| Rust (`src-tauri`) | ≈ 3.450 dòng (`may_chu.rs` 2.254) |
| Kiểm thử | core 89, gis 64, desktop 763; Playwright 118 kịch bản (49 tệp) |
| Gói giao diện sau khi build | `index-*.js` 3,1 MB một khối; bảng giá NQ 152 1,5 MB; exceljs 0,9 MB; pdf 1,7 MB |
| `any` / `as unknown as` | 22 chỗ; `eslint-disable` 31 chỗ; không có TODO/FIXME |
| Phụ thuộc có cảnh báo | `uuid` (qua `exceljs` 4.4.0) — 2 cảnh báo mức trung bình |

**Điểm mạnh** (giữ nguyên, không đề xuất đổi): tính toán có căn cứ từng dòng và không tự đặt mức; sổ vướng mắc – quyết định
nghiệp vụ (VM/QD) truy được; kiểm thử dày; dữ liệu mã hóa (SQLCipher, DPAPI), TLS mạng nội bộ, gói chính sách có chữ ký; quy
trình 16 bước, thời hạn theo ngày làm việc; 62 mẫu văn bản; gửi – tổng hợp cấp tỉnh. Giao diện ở 1366×768 gọn, không lỗi
console khi đi qua các màn chính [Đã tái hiện].

## 2. Bản đồ — vì sao "nhập vào nhận diện còn khó, chưa ổn"

### 2.1 Kết quả tái hiện

Dựng bản đồ giả 12 thửa (DXF, lớp đặt tên `RANH_THUA`, `NHAN_THUA`, `TEN_CHU`, `RANH_GPMB`) và các ca riêng lẻ gọi thẳng
`dungThua`, `goiYCauHinh` (`packages/gis`):

| # | Tình huống (rất hay gặp ở bản đồ thực tế) | Kết quả hiện nay | Nguyên nhân trong mã |
|---|---|---|---|
| B1 | Tệp **không dùng số lớp mặc định** 10/13/4/5/6/30 và không phải kiểu gCadas / nhãn kép | Chọn "Để phần mềm tự nhận diện" → **0 thửa**; ghi chú "Lớp ranh thửa (10) không có đường nào" [Đã tái hiện trên giao diện] | `goiYCauHinh` chỉ có các nhánh riêng cho từng kiểu tệp đã gặp (nút gCadas, nhãn kép, thêm lớp ranh); không có bước dò chung "lớp nào khép được thửa, lớp chữ nào là số thửa / diện tích / loại đất / tên" |
| B2 | Ranh thửa **hở 2 cm** ở một đỉnh (vẽ không bắt điểm) | Thửa **biến mất hoàn toàn**, không có cờ, không chỉ chỗ hở [Đã tái hiện] | `khepVung` dùng `Polygonizer` trên nét gốc, không có dung sai bắt dính, không báo đầu mút treo |
| B3 | Điểm gốc chữ nằm **ngoài thửa** (thửa hẹp, nhãn đặt lệch, chữ căn giữa) | Thửa thiếu cả số thửa, loại đất, diện tích, chủ; nhãn rơi vào "ngoài thửa" [Đã tái hiện] | Chỉ xét điểm gốc chữ (`pt.goc`), không xét tâm chữ theo chiều cao / độ dài, không gán nhãn mồ côi cho thửa gần nhất còn thiếu |
| B4 | **Hai tên** trong một thửa (vợ chồng, đồng sử dụng), tên dài **xuống dòng** | Lấy tên đầu, cờ "Nhiều chủ"; tên tổ chức hai dòng bị coi là hai chủ [Đã tái hiện] | `motHoacCo` lấy phần tử đầu; không ghép các dòng chữ xếp chồng sát nhau |
| B5 | Chữ **không phải mã loại đất** trên lớp nhãn ("Mương", "Đường") hoặc **mã cũ** ("2L", "T") | Nhận làm loại đất và **đưa nguyên vào hồ sơ** khi tạo hộ [Đã tái hiện + Đọc mã `TaoHo.tsx:58`] | `RE_LOAI` nhận mọi chuỗi chữ; không đối chiếu danh mục mã loại đất, không có bước quy đổi mã cũ |
| B6 | Ranh GPMB là **hai nét song song không khép đầu**, hoặc khép nhưng hở 5 cm | **0 vùng ứng viên** [Đã tái hiện] | Cùng nguyên nhân B2; không có cách "khép hai đầu" hay nối đoạn hở |
| B7 | Cấu hình lớp | Hộp thoại là 9 ô **gõ số lớp**, một đoạn chữ dài 5 dòng; bảng thống kê lớp nằm dưới mép màn hình; DXF có tên lớp nhưng vẫn phải làm việc bằng số; không xem trước kết quả khi đổi lớp [Đã tái hiện, ảnh chụp 1366×768] | `CauHinhLop.tsx` |
| B8 | Bản đồ lớn | 3.000 thửa + 9.000 nhãn: `dungThua` 1,4 s trong Node [Đo]; chạy **trên luồng giao diện** — WebView2 máy văn phòng chậm hơn 2–3 lần; mỗi lần đổi cấu hình dựng lại toàn bộ | `du-lieu.ts:145` gọi đồng bộ; gợi ý cấu hình còn gọi `dungThua` nhiều lần |
| B9 | Phân biệt đối tượng **theo màu / kiểu nét** (cùng một lớp) | Không làm được — cấu hình chỉ theo số lớp [Đọc mã] | `CauHinhLop` chỉ có `number[]` lớp, dù `PhanTu` đã có `mau`, `kieuNet`, `netDay` |

Kết luận: bộ đọc tệp (DGN V7/V8, DXF, TCVN3) vững; chỗ yếu là **tầng nhận diện** — đang là tập luật viết riêng cho vài tệp
mẫu, gặp tệp khác quy ước là người dùng phải tự dò từng lớp bằng số, và các lỗi vẽ thường gặp (hở ranh, nhãn lệch) làm mất dữ
liệu mà không chỉ ra chỗ sai.

### 2.2 Đề xuất (theo thứ tự nên làm)

| Mã | Việc | Nội dung | Lợi ích | Công |
|---|---|---|---|---|
| BĐ-1 | **Dò lớp tổng quát** | Với mỗi lớp có đường: thử khép vùng, chấm điểm theo số vùng 20 m²–5 ha và độ phủ. Với mỗi lớp chữ: phân loại theo mẫu chữ (số nguyên, số thập phân, mã loại đất trong danh mục, nhãn gộp, họ tên ≥ 2 từ) và **tỷ lệ chữ rơi vào trong thửa**. Chọn tổ hợp có nhiều thửa đủ nhãn nhất; nêu lý do từng lớp. DXF / DGN V8: dùng thêm tên lớp (`ranh`, `thua`, `gpmb`…). Kết quả vẫn là gợi ý, cán bộ chốt | Hết ca "0 thửa" (B1) | Vừa **1.3.6: đã làm** khép hai đầu (commit b5c3a1f); **1.3.9: đã làm** tim tuyến + bề rộng mỗi bên (`ranhTuTimTuyen` packages/gis, hộp `HopTimTuyen`; căn cứ bắt buộc; một bề rộng mỗi bên cho cả tuyến — chưa có bề rộng thay đổi theo lý trình) |
| BĐ-2 | **Khép thửa có dung sai + báo chỗ hở** | Bắt dính đầu mút trong dung sai (mặc định đề xuất 0,05 m, cán bộ sửa được — là tham số kỹ thuật vẽ, không phải quy định); liệt kê **đầu mút treo** và vẽ dấu đỏ trên bản đồ, bấm để phóng tới; nút "Nối chỗ hở này". Diện tích thửa sau bắt dính ghi rõ là đã chỉnh hình | Hết mất thửa im lặng (B2, B6) | Vừa **1.3.6: đã làm** (commit b5c3a1f, docs/22 §1a) |
| BĐ-3 | **Gán nhãn thông minh hơn** | Dùng tâm khung chữ (chiều cao × số ký tự, góc xoay) thay cho điểm gốc; nhãn mồ côi → đề xuất gán cho thửa gần nhất **còn thiếu** đúng loại nhãn đó (trong bán kính theo cỡ chữ), đánh dấu "gán theo khoảng cách" để cán bộ duyệt | Giảm mạnh cờ thiếu nhãn (B3) | Vừa **1.3.6: đã làm** (commit b5c3a1f, docs/22 §1a) |
| BĐ-4 | **Nhiều chủ, tên nhiều dòng** | Ghép các dòng tên xếp chồng (cùng lớp, cùng góc, cách nhau ≤ 1,5 cỡ chữ) thành một tên; hai tên riêng → giữ **cả hai** (đồng sử dụng) thay vì bỏ tên sau; hộp tạo hồ sơ cho chọn người đứng tên | Đúng thực tế hộ vợ chồng, tổ chức (B4) | Nhỏ **1.3.6: đã làm** (commit b5c3a1f, docs/22 §1a) **1.3.13**: phần ghép dòng trước đó chưa làm (chỉ có chủ thứ hai của nút) — nay ghép tên **tổ chức** viết nhiều dòng (nhãn rời: cùng lớp, cùng góc, dòng dưới cách 0,5–1,8 cỡ chữ; nút: dòng chủ 2 là phần tiếp của tên tổ chức); hai họ tên riêng vẫn là hai chủ (`ghepDongTen`, `laTenToChuc`) |
| BĐ-5 | **Kiểm mã loại đất** | Chỉ nhận chuỗi có trong danh mục mã loại đất của phần mềm; chuỗi khác → cờ "Loại đất lạ". Mã cũ: bảng quy đổi **do người dùng nhập / xác nhận kèm căn cứ** (không tự đặt), áp cho cả tệp | Không đưa "Mương", "2L" vào hồ sơ (B5) | Nhỏ **1.3.6: đã làm** (commit b5c3a1f, docs/22 §1a) |
| BĐ-6 | **Trình nhập bản đồ từng bước** thay hộp gõ số | Bước 1 Ranh thửa → 2 Nhãn → 3 Chủ sử dụng → 4 Ranh GPMB → 5 Rà lỗi. Mỗi bước: danh sách lớp có tên, số đối tượng, chữ mẫu, **bấm vào đối tượng trên bản đồ để chọn lớp**, bản đồ tô ngay kết quả, đếm "dựng được n thửa, m thửa đủ nhãn" | Người không biết số lớp vẫn làm được (B7) | Lớn **1.3.6: đã làm** (commit b5c3a1f, docs/22 §1a) |
| BĐ-7 | **Bảng rà lỗi sau nhập** | Gom cờ theo loại, bấm từng dòng phóng tới thửa; sửa tại chỗ số thửa / loại đất / chủ / diện tích (ghi là "sửa tay", giữ giá trị đọc được để đối chiếu); lọc "chỉ thửa trong ranh GPMB" để chỉ rà phần cần | Rà 50 thửa thu hồi thay vì 700 thửa cả tờ | Vừa **1.3.6: đã làm** (commit b5c3a1f, docs/22 §1a) |
| BĐ-8 | **Lưu cấu hình thành mẫu theo đơn vị đo đạc** | "Mẫu gCadas", "Mẫu công ty X"…; nạp tệp mới → thử lần lượt các mẫu đã lưu, lấy mẫu cho nhiều thửa đủ nhãn nhất | Lần sau không phải cấu hình lại | Nhỏ **1.3.6: đã làm** (commit b5c3a1f, docs/22 §1a) |
| BĐ-9 | **Ranh GPMB dạng tuyến** | Hai nét song song → nút "Khép hai đầu"; một nét tim tuyến → nhập bề rộng mỗi bên (cán bộ nhập theo hồ sơ thiết kế) để dựng hành lang; hiện phần hở khi không khép được | Dự án giao thông, kênh mương (B6) | Vừa **1.3.6: đã làm** (commit b5c3a1f, docs/22 §1a); **1.3.12**: bề rộng theo đoạn lý trình |
| BĐ-10 | **Dựng thửa ở luồng nền**, chỉ dựng lại phần đổi | Dùng cơ chế tính nền đã có (`tinh-nen.ts`); chỉ mục không gian cho nhãn | Bản đồ 5.000–10.000 thửa không đứng màn hình (B8) | Vừa **1.3.6: đã làm** (commit b5c3a1f, docs/22 §1a) |
| BĐ-11 | Lọc theo **màu / kiểu nét** trong một lớp | Thêm điều kiện tùy chọn vào cấu hình | Bản đồ dồn nhiều loại vào một lớp (B9) | Nhỏ **1.3.7: đã làm** — `locRanhThua`, `locRanhGpmb` (màu, kiểu nét) trong `CauHinhLop`; ô nhập ở Cấu hình lớp; kiểm thử `packages/gis/test/loc-net.test.ts` |
| BĐ-12 | **Xuất thửa thu hồi ra DXF / GeoJSON** kèm thuộc tính (mã hồ sơ, DT thu hồi, hiện trạng) qua `taiXuong` | Trả lại đơn vị đo đạc, chồng lên QGIS / MicroStation — hiện chỉ xuất PDF | Nhỏ **1.3.7: đã làm** (docs/09) |
| BĐ-13 | **Sơ đồ thửa từng hộ** (hình thửa, phần thu hồi, cạnh, diện tích) chèn vào biên bản kiểm đếm, phương án của hộ — ghi rõ "sơ đồ minh họa, không phải trích lục" | Hộ dân dễ đối chiếu khi niêm yết | Vừa **1.3.7: đã làm** (docs/09) |
| BĐ-14 | **Bộ tệp kiểm thử bản đồ khó** | Đưa các ca B1–B6 thành kiểm thử cố định trong `packages/gis/test` (tệp giả) | Không tái phát khi sửa | Nhỏ **Đã có**: B1 dò lớp tổng quát, B2 ranh hở 2 cm, B3 nút lệch ngoài thửa, B4 chủ thứ hai, B5 loại đất lạ, B6 ranh tuyến hai nét — `packages/gis/test/nhan-dien-1-3-6.test.ts` (1.3.6); B9 màu/kiểu nét — `loc-net.test.ts` (1.3.7). Chưa có: tên tổ chức xuống hai dòng (B4), bảng quy đổi mã loại đất cũ (B5) |
| BĐ-15 | **Lớp chủ sử dụng khác mặc định** | Lớp chủ mặc định trống → dò lớp có ≥ 60% họ tên nằm trong thửa (bản đồ tổng tuyến: lớp 16) | Không phải chọn lớp chủ tay | Nhỏ **1.3.11: đã làm** (docs/08 §11, QD-54) |
| BĐ-16 | **Nhãn đặt ngoài thửa** | Gán bộ nhãn cho vùng chưa nhãn khi DT ghi khớp (±2%) đúng một vùng trong 20 m; cờ "Nhãn ngoài thửa (gán theo diện tích khớp)" | +232 / +275 thửa có số thửa trên 2 tệp tổng tuyến thật | Vừa **1.3.11: đã làm** |
| BĐ-17 | **Số thửa lặp — gán số tờ theo đoạn** | Cảnh báo khi nạp; quét khung thửa của một tờ → "Gán số tờ" (`banDo.soToGan`) | Tổng tuyến ghép nhiều tờ, không ghi số tờ | Vừa **1.3.11: đã làm** — chưa tự nhận ranh giới tờ |
| BĐ-18 | **Ranh GPMB nét hở trên lớp khác 30** | Ranh GPMB mặc định trống → lớp nét tự khép ≥ 3 vùng, ≥ 60% trong thửa | Tệp tổng tuyến thật: lớp 14, 95 vùng | Nhỏ **1.3.11: đã làm** |
| BĐ-19 | **Mặc định theo Phụ lục 21 TT 26/2024** | Ba tầng PL 21 → mẫu đơn vị → dò nội dung; dự án cũ giữ cấu hình | QD-55 | Vừa **1.3.11: đã làm** |
| BĐ-20 | **Đối chiếu PL 21, xác nhận lớp lệch** | Bảng Đúng/Tận dụng/Lệch; chặn tạo hồ sơ đến khi xác nhận | QD-55 | Vừa **1.3.11: đã làm** |
| BĐ-21 | **Quan hệ với ranh thửa** | Lớp 24, 33 không làm ranh thửa; nhãn trong đường bao thửa | PL 21 | Nhỏ **1.3.11: đã làm** |
| BĐ-22 | **Nét đo vượt ranh thu hồi (k3 Đ15)** | Tỷ lệ bản đồ; dò lớp đo vượt; cờ "Đo không trọn thửa" | Tệp thật: lớp 9, 23 | Vừa **1.3.11: đã làm** |
| BĐ-23 | **Mẫu theo đơn vị tư vấn** | Mẫu lưu đơn vị, lớp lệch; mẫu tổng tuyến có sẵn | 2 tệp tổng tuyến | Nhỏ **1.3.11: đã làm** |
| BĐ-24 | **Màu nét ranh theo PL 22** | Nét đỏ → cờ thửa, thống kê ở thẻ đối chiếu | QD-56 | Nhỏ **1.3.12: đã làm** |
| BĐ-25 | **Gợi ý chia tờ tổng tuyến** | Đoạn không lặp số thửa; nhập số tờ, gán một lần | 2 tệp thật: 13 đoạn | Vừa **1.3.12: đã làm** **1.3.13**: cột "Theo hồ sơ" — số tờ gợi ý theo thửa trùng số thửa + diện tích (lệch ≤ 5%) với hồ sơ hộ đã nhập, nút "Điền số tờ theo hồ sơ"; hai tệp tổng tuyến thật không có khung tờ hay chữ ghi số tờ nên không đọc được số tờ từ bản vẽ |
| BĐ-26 | **Phiếu đối chiếu PL 21 (Word)** | Lưu hồ sơ kiểm tra bản đồ | QD-56 | Nhỏ **1.3.12: đã làm** |
| BĐ-27 | **Xuất, nhập mẫu cấu hình** | Thẻ Mẫu cấu hình bản đồ | | Nhỏ **1.3.12: đã làm** |

Cần người dùng cung cấp để làm tốt: 2–3 tệp bản đồ thật đang gặp khó (đặt ngoài kho, kiểm qua `GPMB_DGN_MAU`), nói rõ thửa
nào nhận sai — vì các ca trên là suy từ lỗi vẽ phổ biến, chưa chắc trùng hết với tệp đang vướng.

## 3. Bất cập, hạn chế khác

| Mã | Vấn đề | Chứng cứ | Đề xuất |
|---|---|---|---|
| K-1 | Hạn mức chuyển đổi nghề cộng dồn dùng dần **theo thứ tự thửa** (QD-49) — đổi thứ tự thửa có thể đổi tổng tiền khi giá / hệ số thôn khác nhau | `tinhHoGoc` [Đọc mã] | Người dùng quyết cách phân bổ (theo thứ tự / ưu tiên có lợi cho hộ / theo tỷ lệ diện tích) rồi ghi QD **1.3.7: đã làm — người dùng chọn phân bổ theo tỷ lệ diện tích (QD-52)** |
| K-2 | `exceljs` 4.4.0 có lỗi `spliceRows` (đã vá vòng ở 1.3.6), còn cảnh báo `uuid` | `npm audit` [Đo] | Kiểm thử hồi quy cho mọi thao tác chèn / xóa dòng; cân nhắc ghim bản vá riêng **1.3.7**: kiểm thử hồi quy `test/splice-dong.test.ts` (7 ca xóa/chèn); cảnh báo `uuid` không ảnh hưởng — exceljs chỉ gọi `uuid.v1()` không truyền `buf` (lỗ hổng ở v3/v5/v6 có `buf`), giữ nguyên thư viện |
| K-3 | Một khối JS 3,1 MB nạp ngay khi mở | `dist/assets` [Đo] | Tách theo màn (Bản đồ, Tổng hợp tỉnh, Văn bản) bằng `import()` — mở phần mềm nhanh hơn trên máy yếu **1.3.7: đã làm một phần** — nạp lười 9 màn (khối chính 2.954 → 2.733 kB); **1.3.9**: `dienMau` bất đồng bộ — docxtemplater thành khối riêng 189 kB nạp khi điền mẫu lần đầu; **sau 1.3.9 (06/12/2026)**: jsts ra khỏi khối chính — màn Bản đồ, hộp xem thửa trên bản đồ, sơ đồ thửa kèm văn bản, bản đồ nhỏ ở Tổng quan nạp bằng `import()`; `TRUONG_HOP_TACH_THUA` → `man/ban-do/tach-thua.ts`, `timThuaBanDo` → `man/ban-do/tim-thua.ts` (khối chính 2.781 → 2.166 kB; jsts chỉ còn ở khối `ranh` và worker phân tích). Còn lại khối chính chủ yếu là dữ liệu chính sách, React **1.3.13**: bảng đơn giá có sẵn (QĐ 32/2025, PL VIII, PL V QĐ 106/2025, 285 kB) và `docs/nhung-thay-doi.md` (31 kB) nạp khi cần (`napDonGia`, `useDonGiaTheoBo`, `don-gia-co-san.ts`) — khối chính 1.995 → 1.680 kB |
| K-4 | Tệp quá lớn, khó bảo trì: `tinh-ho.ts` 1.245 dòng, `xuat-excel.ts` 1.225, `KhungVe.tsx` 1.007, `TongHopTinh.tsx` 957 | [Đo] | Tách `tinh-ho.ts` theo nhóm khoản (đất, tài sản, hỗ trợ) — không đổi kết quả, có kiểm thử che. **1.3.9: đã làm** `tinh-ho.ts` (1.286 → 369 dòng + `tinh-ho/{chung,boi-thuong,ho-tro,khong-giay-to}.ts`), `xuat-excel.ts` (1.225 → 258 + `xuat-excel/{chung,chi-tra,mau,bao-cao,danh-sach}.ts`); tệp gốc tái xuất nên nơi gọi không đổi; 806 kiểm thử đạt. **1.3.10**: `KhungVe.tsx` 1.019 → 505 dòng (+ `khung-ve-chung.ts` hằng, kiểu props; `ve-ban-do.ts` hàm vẽ canvas `veBanDo`), `TongHopTinh.tsx` 957 → 40 dòng (+ `man/tong-hop-tinh/{PhanGui,PhanTinh,Khoa}.tsx`, `chung.ts`); tệp gốc tái xuất tên cũ |
| K-5 | Mẫu Excel theo xã: bảng thứ hai trên cùng trang chỉ được báo, chưa điền; chưa thử tệp thật | docs/22 | Chờ tệp thật ẩn danh |
| K-6 | Tài liệu: `docs/17` lỗi thời; hai tệp cùng số 22; `docs/09` mỗi dòng dài hàng nghìn ký tự, khó tra | [Đọc] | Tách `docs/09` theo nhóm chức năng; đánh dấu `docs/17` là lịch sử **1.3.7: đã làm** — docs/17 đánh dấu lịch sử; `docs/22-ghi-chu-tien-do.md` → `docs/24-ghi-chu-tien-do.md`; docs/09 có mục "Tra nhanh theo nhóm" (`tools/muc-luc-09.mjs`); CLAUDE.md trỏ docs/22, 23 |
| K-7 | Nhánh mặc định của kho lạc hậu so với nhánh làm việc (CLAUDE.md ở hai nhánh khác nhau) | Nhánh mặc định `claude/gallant-shannon-g30812` (15/11/2026) có 3 commit tác giả sửa trên web (CLAUDE.md "Tiết kiệm token", `.claude/settings.json`, ghim `ubuntu-24.04`) chưa có ở nhánh làm việc; nhánh làm việc hơn 198 commit [Đo 06/12/2026] | Gộp 3 commit đó vào nhánh làm việc `claude/token-saving-rules-summary-g9xh6e`, rồi tác giả đổi nhánh mặc định sang nhánh này (GitHub → Settings → General → Default branch) — hướng dẫn ở docs/22 §3 **Xong** (06/12/2026): gộp ở commit `5b8ebd4`; nhánh mặc định đã đổi sang nhánh làm việc (kiểm 07/12/2026) |
| K-8 | Playwright toàn bộ ≈ 5 phút, chạy tuần tự | [Đo] | Chạy song song theo tệp trong CI **1.3.7: đã làm** — `playwright.config.ts`: CI 2 luồng (PW_WORKERS đổi được), thời gian chờ 150 s khi song song; 119 kịch bản ≈ 4,0 phút (4 luồng làm kịch bản bản đồ quá thời gian) |
| K-9 | 11 vướng mắc còn "linh động" (cán bộ chọn kèm lý do) — đúng nguyên tắc, nhưng mỗi dự án phải chọn lại | docs/03 | "Bộ lựa chọn mặc định của đơn vị": lưu cách chọn + lý do, áp sẵn cho dự án mới, vẫn sửa được từng hộ **1.3.7: đã làm** cho VM-17, VM-39, VM-40 (docs/09) |

## 4. Tính năng, công cụ mới đề xuất

| Mã | Tính năng | Vì sao hữu ích | Ghi chú |
|---|---|---|---|
| M-1 | **Theo dõi kinh phí GPMB theo kế hoạch vốn**: kế hoạch vốn năm của dự án, lũy kế phê duyệt – chi trả – còn lại, cảnh báo phương án vượt vốn bố trí | Hiện có chi trả, quyết toán nhưng chưa có đối chiếu kế hoạch vốn [Đọc mã: không có "kế hoạch vốn"]; sát với theo dõi giải ngân đầu tư công | Số kế hoạch vốn do người dùng nhập kèm số, ngày quyết định giao **1.3.7: đã làm** (docs/09) |
| M-2 | **So sánh hai phương án / hai bộ chính sách cho cả dự án** dạng bảng chênh lệch từng hộ, từng khoản | Đã có chuyển bộ theo hộ; thêm bản tổng hợp cho tờ trình điều chỉnh | Dùng lại `chuyen-bo.ts` **1.3.7: đã làm** phần còn thiếu — xuất Excel so sánh hai bản (docs/09) |
| M-3 | **Phiếu tra cứu cho hộ dân** (1 trang: thửa, khoản được nhận, căn cứ, tiến độ, nơi liên hệ) | Phục vụ niêm yết, tiếp dân, giảm khiếu nại | Dữ liệu cá nhân chỉ in ra, không gửi ra ngoài **1.3.7: đã làm** (docs/09) |
| M-4 | **Nhập kết quả kiểm đếm từ Excel hiện trường theo mẫu của phần mềm** kèm ảnh | Giảm gõ lại sau khi đi thực địa | Đã có nhập hồ sơ từ Excel (`nhap-excel.ts`); cần rà phần kiểm đếm tài sản còn thiếu gì trước khi làm **1.3.7: đã làm** — mẫu hiện trường điền sẵn hộ/thửa, cột ảnh, gắn ảnh vào hồ sơ (docs/09) |
| M-5 | **Bảng điều khiển vướng mắc**: gom hộ chưa bàn giao theo nguyên nhân (giá, nguồn gốc đất, TĐC, khiếu nại), số ngày tồn | Báo cáo lãnh đạo nhanh | Phân loại nguyên nhân do cán bộ chọn **1.3.7: đã làm** (docs/09) |
| M-6 | BĐ-12, BĐ-13 ở mục 2 | | |

## 5. Lộ trình đề xuất

1. **Đợt 1 (bản đồ, làm trước)**: BĐ-14 → BĐ-2 → BĐ-1 → BĐ-3 → BĐ-5 → BĐ-4. Sửa lõi nhận diện, chưa đổi giao diện nhiều.
2. **Đợt 2 (bản đồ, giao diện)**: BĐ-6 + BĐ-7 + BĐ-8, rồi BĐ-9, BĐ-10.
3. **Đợt 3**: K-1 (cần quyết định), K-3, K-4, K-9; M-1.
4. **Đợt 4**: BĐ-12, BĐ-13, M-2, M-3, M-5.
