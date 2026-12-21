# 25. Đặc tả quy tắc tính tiền bồi thường, hỗ trợ (bản 1.4.3)

Tài liệu cho **người làm nghiệp vụ** đọc, đối chiếu với phương án thực tế. Không cần đọc mã nguồn.
Người sửa mã đọc tài liệu này trước khi sửa phần tính tiền. Mỗi quy tắc ghi kèm **nơi ở trong mã** và **kiểm thử giữ quy tắc đó**.
Quy tắc cụ thể (mức, hệ số, đơn giá) **không nằm trong mã**: chúng lấy từ bộ chính sách `policy/goi/*.json`. Mỗi mục trong bộ có căn cứ (văn bản, Điều/Khoản) — xem docs/07, docs/15.

## 1. Nguyên tắc chung (áp cho mọi dòng tiền)

| # | Quy tắc | Nơi trong mã | Kiểm thử giữ quy tắc |
|---|---|---|---|
| 1 | Số tiền, diện tích tính bằng số thập phân chính xác. Không dùng số thực dấu phẩy động, nên 0,1 + 0,2 = 0,3 đúng tuyệt đối. | `packages/core/src/so.ts` (`D`), `apps/desktop/src/so.ts` | `test/tinh-ho.test.ts` ("Biểu thức khối lượng") |
| 2 | Mỗi dòng tiền là một `DongTinh` gồm: mã, nội dung, công thức bằng chữ, thành tiền, **căn cứ** (văn bản, vị trí), trạng thái, cảnh báo. | `packages/core/src/dong.ts` | `test/bat-bien-tien.test.ts` ("mọi dòng có tiền đều ghi căn cứ") |
| 3 | Dòng có 3 trạng thái. **Tạm tính**: đủ căn cứ, được cộng vào tổng. **Cần xác nhận**: thiếu một lựa chọn của cán bộ, có tiền nhưng không cộng. **Thiếu căn cứ**: không có tiền, nêu rõ thiếu gì. | `packages/core/src/types.ts` | `test/tinh-ho.test.ts` |
| 4 | Phần mềm **không tự đặt ra** mức, hệ số hay điều kiện. Thiếu căn cứ thì dòng đó là "Thiếu căn cứ", hoặc cán bộ nhập số kèm căn cứ. | toàn bộ `tinh-ho/` | các kiểm thử theo từng khoản |
| 5 | Tổng của hộ chỉ cộng các dòng **Tạm tính**. Làm tròn **một lần ở cấp hộ**, theo bước và cách làm tròn của bộ chính sách hoặc của dự án (có lý do) (QD-03, VM-36). | `packages/core/src/tong-hop.ts` (`tongHo`) | `test/bat-bien-tien.test.ts` ("làm tròn…") |
| 6 | Hộ còn dòng "Cần xác nhận" hoặc "Thiếu căn cứ" thì **không được chốt tổng** (`duocChot = false`). | `tongHo` | `test/tinh-ho.test.ts` |
| 7 | Còn lại phải chi = tổng đã làm tròn − khấu trừ (nghĩa vụ tài chính, tạm ứng). | `tinh-ho.ts` | `test/bat-bien-tien.test.ts` |
| 8 | Không bao giờ dừng vì dữ liệu lỗi. Giá trị số không đọc được thì sinh dòng "Thiếu căn cứ" nêu đúng trường; phần còn lại vẫn tính (P0-1). | `tinhHoMoi` | `test/tinh-ho.test.ts` |
| 9 | Hộ hoặc đợt dùng bộ chính sách riêng (chuyển tiếp QĐ 106/2025 sang QĐ 64/2026) thì tính theo bộ đó. | `tinhHoMoi`, `dot-thu-hoi.ts` (`boCuaHo`) | `test/chuyen-bo.test.ts`, `test/qd64-2026.test.ts` |

## 2. Bất biến: các điều phải luôn đúng, với mọi số liệu

`test/bat-bien-tien.test.ts` kiểm các điều sau. Mỗi lần chạy kiểm thử, phần mềm tự sinh 150 hồ sơ ngẫu nhiên (1–6 thửa, nhiều loại đất, có tài sản, có hoặc không có chuyển đổi nghề, có khấu trừ). Hạt giống cố định, nên cùng hạt giống luôn cho cùng bộ hồ sơ để dựng lại khi có lỗi.

1. Tính hai lần trên cùng hồ sơ cho cùng kết quả.
2. Tổng chưa làm tròn = cộng các dòng tạm tính = cộng 8 cột của biểu tổng hợp = tổng bồi thường + tổng hỗ trợ.
3. Không có dòng tiền âm. Mọi dòng tạm tính có căn cứ.
4. Tổng đã làm tròn là bội số của bước làm tròn và lệch tổng chưa làm tròn dưới một bước. Còn lại = tổng đã làm tròn − khấu trừ.
5. **Đổi thứ tự thửa không làm đổi tiền của bất kỳ cột nào**, kể cả hỗ trợ chuyển đổi nghề khi tổng diện tích vượt hạn mức. Hạn mức được chia cho các thửa theo tỷ lệ diện tích; phần chênh do làm tròn dồn cho thửa lớn nhất (K-1, QD-52, `phanBoHanMucCdn`).
6. Thu hồi một phần thửa không cho tiền đất, hỗ trợ đất, chuyển đổi nghề hay tổng lớn hơn thu hồi toàn bộ thửa đó.
7. Bồi thường về đất = Σ (diện tích thu hồi × giá đất), đúng tới đồng, khi giá chọn từ bảng giá (nghìn đồng/m² × 1.000).

Một bất biến sai thì kiểm thử báo **số hạt giống** của hồ sơ gây lỗi.

## 3. Cấu trúc kết quả của một hộ

- **Nhóm theo biểu áp giá:** A. Bồi thường (A.I đất, A.II nhà và công trình, A.III cây trồng và vật nuôi…); B. Hỗ trợ (B.I hỗ trợ đất, B.IV chuyển đổi nghề, B.VI tái định cư, B.VII hỗ trợ khác…).
- **8 cột của biểu "TH giá trị trình duyệt"** (`CotTongHop`, `tinh-ho/chung.ts`):

| Cột | Nội dung |
|---|---|
| `BT_DAT` | Bồi thường đất |
| `BT_CAY` | Bồi thường cây trồng, vật nuôi |
| `BT_TAI_SAN` | Bồi thường nhà, công trình |
| `HT_DAT` | Hỗ trợ đất |
| `HT_TAI_SAN` | Hỗ trợ tài sản, vật kiến trúc |
| `HT_CAY` | Hỗ trợ cây cối, hoa màu |
| `HT_CDN` | Hỗ trợ chuyển đổi nghề |
| `HT_KHAC` | Hỗ trợ khác: ổn định đời sống, tạm cư, di dời, tái định cư |

## 4. Các khoản tính

Căn cứ ghi trong bảng là căn cứ mã nguồn đang dẫn. Khi trích trong văn bản phát hành chính thức, đối chiếu bản gốc.

| Khoản | Cách tính (tóm tắt) | Căn cứ | Hàm |
|---|---|---|---|
| Bồi thường về đất (thửa có giấy tờ) | Diện tích thu hồi × giá đất trong bảng giá × hệ số điều chỉnh của dự án (giá đất tính tiền bồi thường) | NQ 152/2025/NQ-HĐND (bảng giá); QD-02 | `dongDat` |
| Đất ở tính theo phân lớp | Diện tích từng lớp × tỷ lệ của lớp × giá vị trí | QD-21; bộ chính sách (phân lớp) | `packages/core/src/phan-lop.ts` |
| Đất không có giấy tờ, vi phạm, giao sai thẩm quyền | Thay dòng bồi thường đất bằng các dòng chia theo diện tích và trường hợp. Hạn mức đất ở, đất nông nghiệp lấy theo thứ tự: hạn mức riêng của thửa, rồi Phụ lục I QĐ 106/2025, rồi hạn mức của dự án | Điều 8, 9, 10, 12 NĐ 88/2024/NĐ-CP | `dongKhongGiayTo`, `hanMucDatOThua`, `hanMucDatNNThua` |
| Chi phí đầu tư vào đất còn lại | Theo hồ sơ chi phí thực tế đã đầu tư | Điều 3 Phụ lục II QĐ 106/2025 | `dongChiPhiDauTu` |
| Đất trong hành lang bảo vệ an toàn | Theo mức trong bộ chính sách | Điều 7 Phụ lục II QĐ 106/2025 | `dongHanhLang` |
| Đất nguồn gốc nông, lâm trường | Theo trường hợp cán bộ chọn | khoản 9 Điều 6 QĐ 14/2026/QĐ-UBND | `nongLamTruong` |
| Hỗ trợ chênh lệch giá đất | Giá hiện trạng − giá theo giấy chứng nhận. Khoản 8 không vượt hạn mức công nhận | khoản 8, 10 Điều 6 QĐ 14/2026 | `dongChenhLech` |
| Nhà, công trình | Khối lượng × đơn giá QĐ 32/2025, theo cách tính đã chọn (thiệt hại thực tế, tỷ lệ còn lại…). Chưa chọn đủ thì "Cần xác nhận" | QĐ 32/2025/QĐ-UBND; Điều 6 Phụ lục II QĐ 106/2025 | `dongNhaCongTrinh` |
| Sửa chữa phần nhà còn lại | Số tiền theo dự toán được duyệt, do cán bộ nhập kèm căn cứ | Điều 5 QĐ 14/2026 | `dongSuaChua` |
| Cây trồng | Số cây trong quỹ mật độ × đơn giá; số cây vượt × đơn giá × tỷ lệ của bộ chính sách. Cây trồng xen theo quỹ diện tích | khoản 4, 5 Điều 5 Phụ lục VIII QĐ 106/2025 | `dongCayThua`, `packages/core/src/cay-xen.ts` |
| Tài sản ngoài danh mục | Khối lượng × hệ số × đơn giá, cán bộ nhập căn cứ | căn cứ do cán bộ nhập | `packages/core/src/tai-san.ts` |
| Hỗ trợ đào tạo, chuyển đổi nghề | Hệ số (3, 4 hoặc 5 lần theo tổ, thôn) × giá đất nông nghiệp × min(diện tích thu hồi, phần hạn mức của thửa) | khoản 3 Điều 22 NĐ 88/2024; Điều 14 Phụ lục II QĐ 106/2025 (sửa đổi bởi khoản 2 Điều 1 QĐ 64/2026) | `packages/core/src/ho-tro.ts`, `phanBoHanMucCdn` |
| Ổn định đời sống | Số nhân khẩu × số tháng × giá gạo, theo tỷ lệ diện tích nông nghiệp bị thu hồi. Thiếu giá gạo thì "Thiếu căn cứ" | Điều 12 Phụ lục II QĐ 106/2025 | `packages/core/src/ho-tro.ts` |
| Ổn định sản xuất | Theo định mức | khoản 1 Điều 13 Phụ lục II QĐ 106/2025; khoản 5 Điều 6 QĐ 14/2026 | `dongOnDinhSanXuatDinhMuc` |
| Tái định cư | Tự lo chỗ ở, suất tái định cư tối thiểu, 20% tiền sử dụng đất, khoản khác cán bộ nhập | QĐ 14/2026, bộ chính sách | `dongTaiDinhCu` |
| Hỗ trợ khác | Đối tượng chính sách (chỉ lấy mức cao nhất), hộ nghèo (có cả hai thì cán bộ chọn cộng hay lấy khoản cao hơn, có lý do — VM-17), ổn định đời sống khi xây lại nhà, các khoản nhập tay kèm căn cứ | Điều 6 QĐ 14/2026 | `dongHoTroKhac` |

Chi tiết nghiệp vụ từng khoản, các vướng mắc và quyết định đã chốt: docs/02 (ma trận nghiệp vụ), docs/03 (VM-xx), docs/06 (QD-xx).

## 5. Bảo đảm số tiền không đổi khi nâng cấp

- `test/di-tru-du-lieu.test.ts` dùng các bản sao lưu mẫu cố định trong `test/mau-sao-luu/` (`vX.Y.Z.gpmb`, dữ liệu mẫu ẩn danh, kèm số tiền kỳ vọng `vX.Y.Z.json`). Mỗi phiên bản sau phải đọc và khôi phục được các tệp này, và tính ra **đúng số tiền cũ**.
- Một thay đổi chính sách **có chủ ý** làm đổi số tiền thì sửa tệp kỳ vọng và ghi căn cứ ở trường `ghiChu`. Không xóa tệp mẫu cũ.
- Đối chiếu với phương án đã duyệt thực tế: docs/16, `test/doi-chieu-pa-duyet.test.ts`.
