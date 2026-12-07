# 08. Bản đồ địa chính DGN trong phiên bản 1

## 1. Phạm vi

| Hạng mục | Trạng thái |
|---|---|
| Đọc DGN MicroStation **V7** (2D; 3D đọc tọa độ, bỏ quay) | **Đã chạy, đã kiểm thử** (tệp tự tạo + tệp thật) |
| Giải mã chữ **TCVN3** (ABC) | **Đã chạy, đã kiểm thử** |
| Khép thửa từ đường ranh, gắn nhãn tờ/thửa/loại đất/diện tích/chủ sử dụng | **Đã chạy, đã kiểm thử** trên tệp thật |
| Vùng ranh GPMB ứng viên, diện tích thu hồi từng thửa (phần giao) | **Đã chạy, đã kiểm thử** (khớp Shapely tuyệt đối) |
| Đọc DGN **V8 / V8i** (tệp ghép OLE, khối phần tử nén zlib; 2D) | **Đã chạy, đã kiểm thử** (tệp tổng hợp + 1 tệp thật gCadas V8i). Hạn chế: xem §7 |
| Nút thuộc tính thửa **gCadas** (nút chữ nhiều dòng tờ/thửa/địa chỉ/loại đất/chủ) | **Đã chạy, đã kiểm thử** — tự nhận dạng, cán bộ xem và chốt |
| Cấu hình lớp trên màn Bản đồ (thống kê lớp + gợi ý) | **Đã chạy** (kiểm tra giao diện bằng Playwright trên tệp thật) |
| Ô dùng chung (shared cell, kiểu 35), kích thước (kiểu 33) | **Chưa hiển thị** (không ảnh hưởng thửa, nhãn) |
| Nền bản đồ trực tuyến | Chưa làm; nếu làm sẽ là tùy chọn **tắt mặc định** (xem §5) |

Mã nguồn: `packages/gis` (TypeScript thuần, chạy trong ứng dụng, **không gửi dữ liệu ra ngoài**).

## 2. Kết quả trên tệp mẫu GPMB.dgn (người dùng cung cấp)

- TCB: 2D, 100 SU/MU, 1 UOR/SU, đơn vị m/cm; gốc tọa độ 0 → tọa độ VN-2000 (X ≈ 562 km, Y ≈ 2.343 km).
- Lớp dùng (suy ra từ tệp, **người dùng chỉnh được** cho tệp khác):

| Lớp | Nội dung | Ví dụ |
|---|---|---|
| 10 | Ranh thửa | 883 đoạn thẳng + 1.281 đường gấp khúc |
| 13 | Nhãn thửa: gộp "LOẠI SỐ/DT" hoặc tách rời | `1L654/119.3`; `2L` · `659` · `27.9` |
| 4 | Số thửa | `654` |
| 5 | Số tờ | `7` |
| 6 | Chủ sử dụng (TCVN3) | `§inh V¨n A` → Đinh Văn A (ví dụ) |
| 30 | Ranh GPMB (2 nét song song + 1 vùng khép kín nhỏ) | |

- **692 thửa** (> 5 m²); **484 thửa** gắn đủ nhãn, không có cờ. Cờ còn lại: thiếu nhãn diện tích 146, thiếu loại đất 178, lệch diện tích > 5% 21 (chủ yếu thửa chứa phần đất ở "T" ~400 m² không có ranh riêng trên lớp 10, và thửa tách a/b), nhiều số thửa 21, nhiều số tờ 22 (tờ cũ/tờ trích đo).
- Vùng ranh ứng viên: **192.722,8 m²** (khép từ nét lớp 30) và **10.210,4 m²** (vùng khép kín). Phần mềm **không tự chọn**; cán bộ chọn trên bản đồ. Với vùng 192.722,8 m²: 409 thửa thu hồi toàn bộ, 92 một phần, 191 ngoài ranh; tổng giao 182.444,6 m².

### Phát hiện khi đối chiếu với GDAL

GDAL (thư viện GIS nguồn mở phổ biến) chỉ đọc 28.041 phần tử đầu và dừng ở byte 2.059.132/2.176.000, **bỏ sót nửa phía nam bản đồ — đúng phần nằm trong ranh GPMB**. Bộ đọc của phần mềm đọc hết tệp; phần GDAL đọc được khớp số phần tử theo lớp/kiểu; phần còn lại được đối chiếu bằng bộ đọc byte độc lập (Python) + Shapely: số thửa và diện tích giao khớp tuyệt đối.

## 3. Quy tắc gắn nhãn

1. Nhãn thuộc thửa khi điểm gốc chữ nằm trong thửa.
2. **Diện tích ghi**: chọn nhãn diện tích gần diện tích hình học nhất (một thửa có thể chứa nhãn của thửa lân cận nhỏ).
3. Nhãn gộp khớp diện tích → lấy luôn loại đất, số thửa của nhãn đó; nhãn tách rời → lấy nhãn gần nhãn diện tích nhất.
4. Số thửa ưu tiên lớp 4 khi chỉ có một giá trị.
5. Tên chủ sử dụng: viết hoa chữ đầu mỗi từ (phông TCVN3 chữ hoa có dấu nằm ở phông riêng nên mã byte trùng chữ thường).
6. **Nút thuộc tính** (nếu cấu hình): cả nút gán cho thửa chứa dòng đầu của nút; giá trị trong nút cộng vào cùng danh sách ứng viên với nhãn đứng riêng — hai nguồn khác nhau → cờ "Nhiều chủ"/"Nhiều số tờ"…, phần mềm không tự chọn nguồn nào đúng.
7. Mọi trường hợp không chắc chắn → gắn cờ; **dữ liệu bản đồ là đề xuất**, cán bộ xác nhận trước khi đưa vào hồ sơ thửa.

## 4. Diện tích thu hồi

- Diện tích thu hồi (bản đồ) = diện tích phần giao giữa thửa và vùng ranh GPMB đã chọn; dung sai 0,05 m² để phân loại toàn bộ/một phần/ngoài.
- **Diện tích dùng lập phương án** vẫn lấy theo hồ sơ đo đạc, trích đo được duyệt (nhập/đối chiếu trong hồ sơ thửa); số liệu bản đồ để kiểm tra chéo, chênh lệch được cảnh báo.
- Làm tròn 2 chữ số thập phân (QD-03) khi đưa vào hồ sơ.

## 5. Nền bản đồ trực tuyến — ảnh vệ tinh (0.9.9, người dùng chọn bật)

| Dữ liệu truyền đi | Mục đích | Chi phí |
|---|---|---|
| Số hiệu ô ảnh (mức phóng z, cột x, hàng y) của khung đang xem gửi tới máy chủ ảnh nền — từ đó máy chủ biết khu vực đang xem | Tải ảnh nền | Esri World Imagery, OpenStreetMap: miễn phí, có giới hạn sử dụng và yêu cầu ghi nguồn; dịch vụ khác (URL XYZ tùy chỉnh): theo điều kiện của nhà cung cấp |

Không gửi thửa, tên chủ, hồ sơ, tệp bản đồ. Mặc định **tắt**; lần bật đầu tiên trên máy hiện hộp xác nhận nêu rõ dữ liệu gửi đi.

Đặt ảnh lên bản đồ VN-2000 (`packages/gis/src/vn2000.ts`):
- Tọa độ phẳng → kinh, vĩ độ VN-2000: phép chiếu UTM ngang (Transverse Mercator) trên ellipsoid WGS-84, FE 500 000 m, k0 = 0,9999 (múi 3°) hoặc 0,9996 (múi 6°); kinh tuyến trục theo tỉnh — Sơn La 104°00′ (Thông tư 973/2001/TT-TCĐC), cán bộ đổi được.
- VN-2000 → WGS-84: Helmert 7 tham số theo Quyết định 05/2007/QĐ-BTNMT (chuỗi PROJ `+towgs84=-191.90441,-39.30318,-111.45032,0.00928836,-0.01975479,0.00427372,0.252906278`).
- Ô Web Mercator (256 px) vẽ bằng biến đổi affine từng ô theo 3 góc đã đổi sang VN-2000; mức phóng theo tỷ lệ màn hình, tối đa 120 ô một khung nhìn.
- Đối chiếu: 4 điểm quanh Sơn La + 1 điểm múi 6° khớp PROJ (proj4js 2.x) trong 1·10⁻⁷ độ (~1 cm) — `packages/gis/test/vn2000.test.ts`.
- Máy chủ chưa có ảnh ở mức phóng lớn (Esri trả ô xám "Map data not yet available"): nhận ô xám trung tính, vẽ ảnh mức thấp hơn phóng to (tối đa 8 mức); có tùy chọn "Mức ảnh tối đa" (0.9.10).
- Sai lệch thực tế do ảnh nền (nắn ảnh, độ phân giải) thường vài mét → có ô "Dịch Đông/Bắc (m)" để khớp; **ảnh chỉ để tham khảo trực quan, không dùng đo đạc, tính diện tích**.

## 6. Kiểm thử

- `packages/gis/test/dgn.test.ts`: tệp DGN tự tạo (bộ ghi `test/viet-dgn.ts`) — VAX double, TCB, gốc tọa độ, chuỗi phức, phần tử đã xóa, cung, TCVN3, khép thửa, nhãn gộp/tách, cờ lệch diện tích, vùng ứng viên, diện tích giao.
- `packages/gis/test/tep-that.test.ts`: chạy với tệp thật khi đặt `GPMB_DGN_MAU=/đường/dẫn/GPMB.dgn` (tệp có tên người → **không đưa vào kho**).
- `packages/gis/test/dgn-v8.test.ts`: tệp CFB/DGN V8 tự tạo (bộ ghi `test/viet-dgn-v8.ts`; tệp CFB tạo ra được đối chiếu độc lập bằng thư viện Python `olefile`) — mini stream/FAT, kho lồng nhau, tệp hỏng, UOR/gốc toàn cục, nhiều khối, chuỗi phức, chữ 8 bit và UTF-16, phần tử điều khiển, cảnh báo 3D/cung, nhận dạng nút gCadas, đối chiếu chéo lớp chủ, cờ mâu thuẫn. Tệp thật: `GPMB_DGN_V8=/đường/dẫn/tệp.dgn`.

## 7. DGN V8 / V8i

**Cấu trúc** (xác định từ tệp mẫu gCadas V8i người dùng cung cấp, không có tài liệu công khai đầy đủ của Bentley): tệp ghép OLE; mô hình mặc định ở kho `Dgn-Md/#000000`; `Dgn~Mh` (nén zlib) chứa phần tử đầu mô hình (kiểu 66: UOR/đơn vị lưu, gốc toàn cục); `Dgn^G/$n` là các khối phần tử (16 byte đầu, uint32 số phần tử, rồi dữ liệu zlib). Tọa độ = (giá trị lưu − gốc toàn cục) / UOR. Phần tử cuối mỗi khối khai báo dài hơn dữ liệu 4 byte (đã xử lý). Số phần tử đọc được được đối chiếu với số khai báo từng khối; lệch → cảnh báo.

**Kết quả trên tệp mẫu DC5** (tờ 5, gCadas; có họ tên chủ sử dụng → **không đưa vào kho**): 3.807 phần tử, đọc trong ~30 ms, không lệch số khai báo; UOR 1.000/m; tọa độ VN-2000 (X ≈ 506 km, Y ≈ 2.352 km). **74 thửa**; 64 thửa có nhãn diện tích, diện tích ghi khớp diện tích hình học trong 0,1% (lệch lớn nhất 0,38 m² trên 1.490,7 m²).

| Lớp (tệp mẫu) | Nội dung |
|---|---|
| 10 | Ranh thửa |
| 13 | Nhãn thửa tách rời (loại đất · số thửa · diện tích) |
| 19 | 73 nút thuộc tính gCadas: dòng 1 số tờ, 2 số thửa, 3 địa chỉ, 4 loại đất, 5 chủ sử dụng |
| 54 | Nhãn chủ sử dụng đứng riêng (88% trùng tên trong nút) |
| 53, 56 | Loại đất, địa chỉ đứng riêng (không dùng) |
| 40 | **12 vùng khép kín = các thửa đã được thu hồi** (người dùng xác nhận 28/9/2026); trùng thửa 12/12 |
| 62 | Chữ hiện trạng trong thửa: "Đã GPMB" 21, "Chưa GPMB" 23, "NQH" 9 (NQH = ghi chú thửa chưa GPMB) |
| 63, 65 | Lưới tọa độ, sơ đồ tờ |
| — | **Không có lớp ranh GPMB riêng** → phần mềm gợi ý lớp 40 làm phạm vi thu hồi (mục 8) |

Với cấu hình gợi ý (nút lớp 19 + lớp chủ 54 để đối chiếu): 73/74 thửa đủ số tờ, số thửa; **13 thửa bị cờ "Nhiều chủ"** vì tên trong nút gCadas khác tên nhãn đứng riêng (ví dụ nút ghi một người, nhãn ghi người khác; một thửa lớn chứa nhãn chủ của các thửa nhỏ lân cận) — đây là mâu thuẫn trong dữ liệu gốc, cán bộ đối chiếu hồ sơ địa chính. Một số nhãn có lỗi gõ trong dữ liệu gốc (vd. "Xó" thay "Xã": mã byte TCVN3 là của chữ "ó") — phần mềm giữ nguyên, không tự sửa.

**Gợi ý cấu hình** (`goiYCauHinh`): chỉ dựa trên cấu trúc thấy trong tệp — nút chữ ≥ 5 nút trên cùng lớp, các dòng cùng vị trí có kiểu giá trị ổn định (số lặp lại ít = số tờ; số khác nhau nhiều = số thửa; mã chữ in hoa 2–4 ký tự = loại đất; họ tên nhiều từ, khác nhau nhiều nhất = chủ); lớp chủ đứng riêng chỉ được thêm khi ≥ 50% tên trùng tên trong nút. Cấu hình đang là gợi ý thì màn Bản đồ hiện dải cảnh báo "chưa được chốt"; cán bộ chốt → lưu theo dự án.

**Hạn chế (chưa đọc, có cảnh báo khi gặp):** phần tử 3D ở V8; tham chiếu ngoài (reference); các mô hình khác ngoài mô hình mặc định; (1.0.7: đã đọc bảng tên lớp, bảng màu, màu từng phần tử — xem mục 7; màu "theo lớp" chưa đọc). Đã kiểm với 1 tệp gCadas V8i và (0.8.8) 3 tệp bản đồ trích đo khu đất MicroStation V8i 8.11 do người dùng cung cấp (đọc tại chỗ, không lưu vào kho); tệp V8 từ phần mềm khác (Famis, VietMap XM…) cần thử thêm.

**Chữ 8 bit không có dấu (0.8.8):** tệp trích đo V8i thông thường lưu chữ kiểu 17 **không** có dấu FF FE: uint16 @110 = số byte, @112 = chiều cao (đơn vị lưu × 100 — chỉ dùng hiển thị), gốc @152, 2 byte 0 tại @168, chữ (TCVN3) tại @170. Trước 0.8.8 bộ đọc chỉ nhận chữ có dấu nên bỏ sót toàn bộ nhãn của các tệp này (loại đất, số thửa, diện tích, tên chủ, địa danh). Phần tử kiểu 17 chứa "Pattern Control Element" là phần tử điều khiển mẫu tô → bỏ qua. Ba tệp mẫu không lưu tên lớp (các luồng `Dgn^Nm/$n` là định nghĩa ô dùng chung) — lớp đánh số theo Phụ lục 21. Kiểu 33 (kích thước), 35 (ô dùng chung): đọc từ 0.9.0 (dưới đây).

**Cung tròn, ô dùng chung, kích thước (0.9.0, QD-32)** — xác định trên 3 tệp V8i người dùng cung cấp (đọc tại chỗ, không lưu vào kho), kiểm thử tự động bằng tệp tổng hợp (`test/viet-dgn-v8.ts`):

| Kiểu | Cấu trúc | Cách dựng |
|---|---|---|
| 16 cung tròn 2D | @104 góc đầu, @112 góc quét (radian), @120/@128 bán trục chính/phụ, @136 góc xoay, @144 tâm | Xấp xỉ đường gấp khúc; góc quét ≤ 1/360000 độ (đơn vị góc V7, gặp ở ký hiệu vòng tròn chuyển từ V7) vẽ đủ vòng |
| 34 định nghĩa ô dùng chung | Kho phi mô hình `Dgn^Nm/$n`; thành phần theo sau mang cờ 0x40; tên ô ở liên kết thuộc tính mã 0x56D2 (uint32 độ dài @+8, chữ @+12); gốc @232 | Đọc theo tên (tệp mẫu: 954 / 230 / 274 định nghĩa) |
| 35 bản sao ô dùng chung | Ma trận xoay, tỷ lệ 3×3 theo hàng @160; gốc @232; tên ô ở liên kết 0x56D2 | Tọa độ = gốc + ma trận × (tọa độ cục bộ − gốc định nghĩa); ô lồng nhau (tối đa 4 cấp); lớp theo bản sao. Phạm vi lưu trong bản sao trùng khít phạm vi thành phần định nghĩa (dùng để đối chiếu). Tệp mẫu: dựng 73/73 và 993/993 bản sao |
| 33 kích thước | Điểm định vị: bản ghi 48 byte từ @304, byte 40–41 của mỗi bản ghi là FF FF (0.9.3: tệp TD_73 có khối 40 byte sau các điểm, không phải điểm); @192 chiều cao chữ (đơn vị lưu) | 1.0.7: vẽ kiểu MicroStation — mỗi đoạn có mũi tên hai đầu (dài 1 × cao chữ, mở 15°), giá trị (m, 2 chữ số, dấu phẩy) giữa đoạn, phía trên đường, đọc từ trái sang phải. MicroStation tự dựng đường kích thước khi hiển thị (không lưu) — độ lệch đường kích thước khỏi điểm định vị, kiểu mũi tên riêng của kiểu kích thước chưa đọc |
| Ký hiệu phần tử (1.0.7) | @44 kiểu nét, @48 độ dày, @52 màu (chỉ số bảng màu 0–255; 0x7FFFFFFF/0xFFFFFFFF = theo lớp) | Màu gốc khi bỏ "Màu theo lớp"; màu theo lớp, màu thật 24 bit → màu lớp của phần mềm |
| 5 bảng màu (kho `Dgn^Nm`, 1.0.7) | @34 màu nền, 256 bộ RGB từ @37 | Kiểm trên TD70-2026.dgn: 0 trắng, 1 lam, 2 lục, 3 đỏ, 4 vàng… như bảng mặc định MicroStation |
| 95 mục bảng lớp (kho `Dgn^Nm`, mã bảng @12 = 1, 1.0.7) | @32 mã lớp (trùng @12 của phần tử đồ họa); tên ở liên kết 0x56D2 (chữ 8 bit, hoặc UTF-16 khi mở đầu FF FD) | Tên lớp hiện ở bảng Lớp bản vẽ, Cấu hình lớp; bỏ tên mặc định "Level n", "Default". TD70: tên lớp 85–98 (CanhThua, RauThua, TenChuSuDung…) — các lớp đang dùng 1–63 giữ tên mặc định |

**Kiểm hợp lệ (0.9.2):** thành phần ô dùng chung ngoài phạm vi của bản sao (phạm vi cục bộ @112…@152 đã biến đổi, nới 50% + 2 m) và kích thước có điểm định vị cách điểm đầu > 500 m bị bỏ, có cảnh báo — tránh vẽ đường kéo dài khi gặp cấu trúc chưa kiểm chứng (vd. điểm lưu dạng độ lệch). Tệp DC01 cho thấy định nghĩa ô có thể dùng tọa độ cục bộ không quanh gốc (vd. 44.424.835; 235.619.404) — vì vậy so với tâm phạm vi đã biến đổi, không so với gốc bản sao.

Phần tử dựng thêm (thành phần ô dùng chung, kích thước) chỉ để **xem**: `phanTuGoc()` loại chúng khỏi bước dựng thửa và gợi ý cấu hình lớp — số thửa, nhãn thửa của 3 tệp mẫu giống hệt trước khi đọc các kiểu này (9 / 107 / 87 thửa). Bảng thông tin phần tử ghi "Ô dùng chung TÊN" hoặc "Kích thước".

## 8. Yêu cầu bản đồ, phạm vi thu hồi và nhãn hiện trạng (28/9/2026)

**Căn cứ phân lớp:** mục I Phụ lục số 21 Thông tư số 26/2024/TT-BTNMT (điểm d khoản 1 Điều 16), đã được sửa đổi bởi điểm b khoản 8 Điều 8 Thông tư số 23/2025/TT-BNNMT (bãi bỏ đối tượng địa giới huyện — lớp 44, 45). Bảng lớp đưa vào `packages/gis/src/phan-lop.ts` (`LOP_PL21`), hiện ở cột "Theo PL 21" trong hộp Cấu hình lớp. Một số lớp PL 21 dùng tới: 10 ranh giới thửa hiện trạng, 61 ranh giới thửa theo giấy tờ, 11 điểm nhãn thửa, 13 số thứ tự thửa, 2 loại đất hiện trạng, 4 diện tích, 29 loại đất pháp lý; **30 là đường mép nước, 40 là biên giới quốc gia**. Điểm d khoản 1 Điều 16 cho phép "tận dụng các lớp bản đồ số còn bỏ trống để thể hiện yếu tố thuộc tính khác của thửa đất" — lớp 62 (không có trong PL 21) dùng ghi chú GPMB là phù hợp; lớp 40 dùng cho thửa đã thu hồi là **quy ước địa phương** trùng lớp biên giới quốc gia → phần mềm nhắc cán bộ xác nhận (Sơn La có xã biên giới).

Điểm k khoản 1 Điều 16 TT 26/2024: khi đo đạc xác định ranh giới khu đất bị thu hồi tại nơi đã có bản đồ địa chính thì tách khu vực thu hồi thành mảnh bản đồ đo đạc bổ sung — nên ranh thu hồi thường nằm ở **tệp riêng**; nạp ranh từ tệp DGN/DXF riêng (PA5) để giai đoạn sau.

**Kiểm tra bản đồ** (thẻ bên phải màn Bản đồ): khép thửa; tọa độ VN-2000 trong khoảng của Sơn La; tỷ lệ thửa có số tờ/số thửa (≥ 90%), loại đất (≥ 90%), diện tích ghi (≥ 80%), chủ sử dụng (≥ 80%); phạm vi thu hồi đã chọn chưa; phân lớp theo PL 21; nhãn hiện trạng và số thửa lệch tiến độ. Mỗi mục thiếu có nút mở việc cần làm. Các ngưỡng % là ngưỡng cảnh báo của phần mềm, **không phải quy định pháp luật**.

**Ba cách xác định thửa thu hồi** (cán bộ chọn theo hồ sơ được duyệt, phần mềm không tự chọn):
1. Chọn **nhiều vùng** trên lớp ranh GPMB / lớp vùng thửa thu hồi (tích từng vùng hoặc "Chọn tất cả"); diện tích thu hồi = phần giao giữa thửa và **hợp** các vùng đã chọn (toàn bộ / một phần).
2. **Chọn thửa trực tiếp**: bấm thửa trên bản đồ (chế độ chọn thửa) hoặc tích cột "TH" ở bảng thửa; thửa chọn tay ngoài vùng được tính thu hồi toàn bộ (thu hồi một phần: sửa diện tích trong hồ sơ).
3. Theo **nhãn hiện trạng**: thêm các thửa ghi "Chưa GPMB/NQH", hoặc mọi thửa có nhãn.

Lưu theo dự án: `banDo.vungChonDs`, `banDo.thuaChon`.

**Gợi ý tự động** (`goiYCauHinh`): lớp chữ có ≥ 5 chữ, ≥ 60% dạng "Đã/Chưa GPMB", "NQH" → `nhanHienTrang`; nếu lớp ranh GPMB trống: lớp có ≥ 3 vùng khép kín, ≥ 60% vùng có tâm nằm trong một thửa và diện tích ≤ 102% thửa → `ranhGpmb`, kèm ghi chú yêu cầu cán bộ xác nhận. DC5: gợi ý lớp 40 (12 vùng → 12 thửa thu hồi toàn bộ) và lớp 62 (53 thửa có nhãn).

**Nhãn hiện trạng chỉ để đối chiếu:** không ghi đè tiến độ 16 bước; thửa đã gắn hồ sơ mà nhãn khác tiến độ ("Đã GPMB" nhưng hồ sơ chưa hoàn thành, hoặc ngược lại) được đánh dấu để kiểm tra.

**Tạo hồ sơ:** nút luôn bấm được; chưa có phạm vi → hộp thoại giải thích 2 cách. Nhóm thửa theo chủ sử dụng; thửa nghi vấn (cờ đọc bản đồ, chưa rõ chủ, thiếu số tờ/thửa) đánh dấu ⚠ — phải tích xác nhận đã kiểm tra mới tạo được; lý do ghi vào ghi chú thửa. DC5 (Playwright): 12 vùng + 32 thửa "Chưa GPMB/NQH" → 14 hồ sơ / 44 thửa.

**Kiểm thử:** `packages/gis/test/thu-hoi.test.ts` (tệp tổng hợp: phân loại nhãn, gợi ý lớp 62 và lớp 40, bản đồ không có lớp hiện trạng, hợp nhiều vùng 300 m², bảng PL 21); `dgn-v8.test.ts` với `GPMB_DGN_V8` kiểm DC5 gợi ý lớp 40 và 62.

## 9. Lộ trình bản đồ phục vụ GPMB (đề xuất 30/9/2026, người dùng chọn thứ tự làm)

Tình trạng: hạng mục **1** (ranh GPMB nhập ngoài: tọa độ mốc, DGN khác, vẽ; cắt thửa; cập nhật DT vào hồ sơ) và **2** (cảnh báo phần còn lại) làm ở 0.9.5, ngưỡng theo nguyên văn Điều 12–16 PL I QĐ 106/2025 từ 0.9.7; hạng mục **3** (quét khung chọn nhiều thửa, thao tác hàng loạt), **4** (tìm thửa/chủ, tóm tắt hồ sơ), **5** (xuất PDF bản đồ tiến độ) làm ở 0.9.6; hạng mục **6–10** (ghi chú hiện trường, điểm đo hiện trạng, so sánh hai bản đồ, ghép nhiều tệp, bắt điểm nâng cao và lưu kết quả đo) làm ở 0.9.8; chi tiết docs/09.

| # | Tính năng | Lợi ích |
|---|---|---|
| 1 | Ranh GPMB → tự tính DT thu hồi từng thửa: nạp tọa độ mốc (Excel), lấy từ tệp DGN khác, hoặc vẽ trên bản đồ; tự cắt thửa, điền DT thu hồi và DT còn lại vào hồ sơ | Bỏ nhập tay, tránh lệch diện tích |
| 2 | Cảnh báo phần đất còn lại nhỏ hơn diện tích tối thiểu tách thửa (Điều 13–16 Phụ lục I QĐ 106/2025) | Phát hiện sớm thửa cần xem xét thu hồi phần còn lại — căn cứ thu hồi do cán bộ xác nhận, phần mềm không tự kết luận |
| 3 | Chọn nhiều thửa trên bản đồ (quét khung): bảng tổng hợp số hộ, DT, tổng tiền, tiến độ; thao tác hàng loạt (tạo hồ sơ, xếp đợt, phân công, mở danh sách hộ đã lọc) | Làm việc theo khu vực, đoạn tuyến |
| 4 | Tìm thửa/chủ trên bản đồ (tờ/thửa, tên) → phóng tới; bấm thửa hiện thẻ tóm tắt hộ và nút mở hồ sơ | Tra cứu nhanh khi họp, tiếp dân |
| 5 | Xuất PDF bản đồ tiến độ GPMB (A3/A4, khung, chú giải, tỷ lệ, tô màu theo hiện trạng) — dùng `taiXuong` | Báo cáo, họp (không phải trích lục thửa) |
| 6 | Lớp ghi chú hiện trường (điểm/đường: vướng mắc, mộ, công trình chưa kiểm đếm), gắn với hộ, lưu theo dự án | Theo dõi vướng mắc tại chỗ |
| 7 | Chồng điểm đo hiện trạng (Excel tọa độ VN-2000), gắn vị trí tài sản kiểm đếm | Đối chiếu kiểm đếm với thực địa |
| 8 | So sánh hai bản đồ (trích đo lần đầu và bổ sung): tô thửa thay đổi hình dạng/diện tích | Kiểm soát điều chỉnh phương án |
| 9 | Ghép nhiều tờ/tệp trong một dự án, đọc tham chiếu ngoài — 0.9.9: hộp "Tờ bản đồ" chọn tờ dùng (bật/tắt từng tờ, "Chỉ tờ này"), phóng tới tờ/số tờ, dò tên tệp tham chiếu chưa nạp (tham chiếu ngoài vẫn không dựng — nạp chính các tệp đó làm tờ) | Dự án tuyến dài nhiều tờ |
| 10 | Bắt điểm nâng cao (trung điểm, giao điểm, vuông góc), lưu kết quả đo | Đo kiểm nhanh hơn |

## 10. Nhận diện bản đồ trích đo gCadas V8 — đối chiếu 4 tệp thật (1.3.6, 12/11/2026)

Người dùng cung cấp 4 tệp trích đo DGN V8 (TĐ18, TĐ48, TĐ74, TĐ111 năm 2026); **chỉ đọc trong thư mục tạm của phiên, không đưa
vào kho**. Các ca dưới đây đã dựng lại bằng tệp tổng hợp trong `packages/gis/test/nhan-dien-1-3-6.test.ts` và
`apps/desktop/e2e/ban-do-nhan-dien.spec.ts`.

### 10.1 Phát hiện

| Phát hiện | Tệp | Hậu quả trước 1.3.6 |
|---|---|---|
| Lớp 11 là **ký hiệu nhãn thửa** (ô: vòng tròn + 8 đoạn quanh số thửa), không phải ranh thửa | cả 4 | gợi ý cũ có lúc thêm lớp 11 vào ranh thửa → mảnh vụn |
| Cạnh thửa nằm ở lớp khác lớp 10: ranh GPMB (TĐ74 lớp 30), khung trích đo (TĐ111 lớp 8), lớp 13/23/32/50 (TĐ48) | cả 4 | thiếu thửa (TĐ74: 50/56), hoặc 445 mảnh rác (TĐ48) |
| Thửa thật rất nhỏ 0,1–4,7 m² bị ngưỡng "bỏ vùng < 5 m²" loại | TĐ18 (15), TĐ111 (10) | mất thửa, nút rơi ra ngoài |
| Nút thuộc tính có dòng **diện tích**, **chủ thứ hai** (đồng sử dụng), **địa chỉ**, **ghi chú** ("Ngoài"); bố cục dòng khác nhau giữa các đơn vị đo | cả 4 | không đọc DT (303 thửa TĐ111 báo thiếu), lấy nhầm chủ thứ hai (TĐ74) |
| Khung tờ ghi **"Diện tích trong phạm vi GPMB: …"** / "Tổng diện đo đạc GPMB: …" | TĐ74, TĐ48, TĐ111 | không dùng |
| TĐ74: lớp 30 khép đúng 15.321,3 m² = số ghi 15.321,2 m² | TĐ74 | gợi ý cũ **bỏ** lớp 30 khỏi ranh GPMB vì đã là cạnh thửa |
| TĐ111: lớp 40 tô các thửa **ngoài** phạm vi ("Phần đất chưa thu hồi đợt này"); các thửa còn lại 156.288,1 m² ≈ số ghi 156.361,2 m² (lệch 0,05%) | TĐ111 | không xác định được phạm vi |
| Số tờ chỉ ghi ở khung ("TĐ18-2026"), nút không có dòng số tờ | TĐ18, TĐ111 | 100% thửa "Thiếu số tờ" |
| Nhãn rời nằm ngoài thửa (150–250 nhãn/tệp) **không thuộc** thửa gần nhất (chỉ 0–24 khớp DT; cách thửa trùng số 5–200 m) — bộ nhãn bản đồ khác (TĐ111 chú giải: "theo bản đồ Giao đất Lâm nghiệp") | TĐ74, TĐ18, TĐ111 | — (1.3.6 quyết định **không** gán theo khoảng cách) |
| Không có chỗ hở do vẽ không bắt điểm đáng kể (TĐ111: 9 điểm suýt chạm ≤ 0,5 m; TĐ48: 1) | cả 4 | — |

### 10.2 Kết quả gợi ý tự động (không chỉnh tay)

| Tệp | Nút | Trước 1.3.6 | 1.3.6 | Ranh GPMB / phạm vi | Số tờ |
|---|---|---|---|---|---|
| TĐ18 | 205 | 190 thửa | **205/205**, 203 đủ 4 nhãn | khung ghi trống → cán bộ chọn | gợi ý "TĐ18-2026" |
| TĐ111 | 594 | 581 | **594/594**, 584 đủ nhãn | lớp 40 = thửa ngoài phạm vi → 340 thửa, **khớp** số ghi | gợi ý "TĐ111-2026" |
| TĐ74 | 56 | 50, mất ranh GPMB | **56/56** | lớp 30, vùng 15.321,3 m² **khớp** | có trong nút |
| TĐ48 | 139 | 445 mảnh rác | **121/139** chứa đúng một nút (6 vùng còn 2 nút, 18 mảnh không nút) | không lớp nào khớp 382.667,0 m² → cán bộ chọn, phần mềm đối chiếu | có trong nút |

Đo trên Node: gợi ý + dựng thửa TĐ111 ≈ 4 s; trên giao diện chạy ở luồng nền (Web Worker), nạp tệp đến lúc mở trình nhập 5,5 s.

### 10.3 Quy tắc mới (QD-50)

1. **Chấm điểm lớp ranh thửa** theo điểm neo (dòng đầu nút thuộc tính / nhãn số thửa): điểm = số thửa chứa đúng một neo − số vùng
   chứa nhiều neo − ½ số vùng (> ngưỡng) không có neo; thêm dần lớp có lợi (≤ 20 lớp nhiều đường nhất, tối đa 3 vòng), bỏ lớp chỉ
   gồm thành phần của ô (ký hiệu). Thay cách chấm "số thửa khớp diện tích ghi" của 1.0.7.
2. Lớp ranh GPMB cũng là cạnh thửa: **giữ** làm ranh GPMB nếu tự khép được vùng (không khép được — mép suối — thì bỏ như trước).
3. Vùng nhỏ hơn ngưỡng **có nút / nhãn số thửa** được giữ (thửa nhỏ thật).
4. Nút thuộc tính: phân loại từng dòng theo giá trị — số nguyên (tờ: ít giá trị khác nhau; thửa: nhiều), số thập phân (DT), ký
   hiệu loại đất, họ tên (dòng tên thứ hai = người đồng sử dụng), địa chỉ (tổ, bản, tiểu khu, thôn…), ghi chú (ít giá trị). Cán
   bộ sửa ở bước 2 trình nhập.
5. **Diện tích trong phạm vi GPMB ghi ở khung** (bỏ dòng "ngoài phạm vi"): lớp khép vùng đúng diện tích (sai khác ≤ 0,1%) → gợi ý
   ranh GPMB; hoặc lớp tô thửa mà **phần còn lại** khớp → gợi ý phạm vi = các thửa không bị lớp đó phủ (`banDo.thuaNgoaiTheoLop`);
   thẻ Kiểm tra bản đồ luôn đối chiếu tổng DT thu hồi với số ghi. Nhiều lớp cùng khớp → không tự chọn.
6. Số tờ gợi ý = số hiệu mảnh "TĐxx-yyyy" ghi trên bản vẽ trùng tên tệp (hoặc duy nhất), không có thì theo tên tệp; chỉ gợi ý
   khi ≥ 80% thửa không đọc được số tờ. Cán bộ xác nhận ở bước 4.
7. Nút nằm ngoài mọi thửa → thửa gần nhất (≤ 2 m) chưa có nút, cờ "Nút ngoài thửa (gán gần nhất)". **Nhãn rời không gán theo
   khoảng cách** (mục 10.1).
8. Chữ ở vị trí loại đất không phải ký hiệu (2–4 chữ in hoa, ghép "+") → cờ "Loại đất lạ", giữ nguyên chữ.
9. Chỗ hở = đầu mút ranh thửa suýt chạm đường khác (0 < d ≤ 0,5 m) — vòng đỏ trên bản đồ, danh sách ở thẻ Rà lỗi; "Nối đầu mút
   hở" (m, mặc định không nối) kéo đầu mút tới đường gần nhất. Không tính đầu tự do của nét đứng riêng (gạch nhãn phân số).
10. Ranh GPMB dạng tuyến: không khép được vùng nào thì nối đầu mút hai nét dài nhất (đoạn nối < ¼ nét ngắn, vùng hợp lệ) — vùng
    "nối đầu mút hai nét mép tuyến", cán bộ xác nhận.
11. Tệp không theo số lớp mặc định, không có nút: dò lớp nhãn (chữ dạng số thửa / DT / ký hiệu / nhãn gộp), lớp ranh (chấm như
    mục 1, cộng điểm tên lớp DXF "ranh", "thua"), lớp chủ (≥ 60% họ tên), lớp ranh GPMB theo tên lớp ("gpmb", "thu hoi").
12. Mẫu cấu hình của đơn vị (lưu ở bước 4) được thử khi nạp tệp mới; mẫu dựng được không ít thửa có số thửa hơn gợi ý thì dùng mẫu.

## 11. Bản đồ GPMB tổng tuyến — đối chiếu 2 tệp thật (1.3.11, 07/12/2026)

Hai tệp DGN V7 "tổng tuyến" (một bản vẽ ghép nhiều tờ dọc tuyến) người dùng gửi; đọc tại chỗ, **không đưa vào kho**, không in họ
tên. Kiểm thử cố định bằng bản vẽ tổng hợp: `packages/gis/test/tong-tuyen-1-3-11.test.ts`.

### 11.1 Cách thể hiện (người dùng xác nhận các lớp 9, 23, 46, 52 — QD-54)

| Lớp | Nội dung |
|---|---|
| 10 | Ranh thửa |
| 13 | Nhãn: loại đất · số thửa trên gạch ngang · diện tích dưới; số đo cạnh (chữ xoay, mũi tên hai đầu) ở vài thửa; vài mũi tên dẫn nhãn |
| 16 | Họ tên chủ sử dụng trong thửa (lớp chủ mặc định 6 trống) |
| 14 (màu 5) | Ranh GPMB: tệp A là vùng khép kín; tệp B là **đoạn thẳng rời** (lớp ranh GPMB mặc định 30 trống) |
| 12 | (tệp B) nút thuộc tính gCadas, một phần thửa |
| 9, 23, 46 | Nét ranh thửa kéo dài ra ngoài phạm vi GPMB (phần đo thừa) — **không** thêm vào ranh thửa |
| 52 | Trống |

Không có số tờ trên bản vẽ; số thửa lặp lại nhiều lần (tệp A: 93 số, có số lặp 10 lần; tệp B: 139 số, lặp tới 13 lần). Khoảng 30%
bộ nhãn đặt ngoài thửa của nó (thửa hẹp trong hành lang GPMB): sang thửa bên cạnh hoặc ra ngoài, cách thửa trung vị 9–10 m, 90% ≤
14,5 m; trong vùng chứa từ hai bộ nhãn, đúng một bộ có diện tích ghi khớp vùng.

### 11.2 Kết quả gợi ý tự động (trước → sau 1.3.11)

| | Tệp A (779 thửa) | Tệp B (1.276 thửa) |
|---|---|---|
| Thửa có số thửa | 536 → **768** (232 gán theo DT khớp) | 990 → **1.262** (275) |
| Thửa có chủ | 0 → **522** (lớp 16) | 245 → **941** (lớp 16 đối chiếu nút) |
| Ranh GPMB | lớp 14, 121 vùng khép kín (đã có) | không có → **lớp 14 nét hở: 95 vùng, 7.027,8 m²** |
| Cảnh báo số thửa lặp | có | có |

Còn lại: 11 / 14 thửa không có số thửa (bộ nhãn không ghi DT, hoặc DT không khớp vùng nào); số tờ do cán bộ gán.

### 11.3 Quy tắc (QD-54)

1. **BĐ-16**: bộ nhãn (DT + số thửa đi cặp trong 5 m, chọn lẫn nhau; kèm loại đất gần nhất) có DT không khớp vùng chứa nó → tìm
   vùng chưa có nhãn khớp, DT khớp (±2%, ≥ 0,5 m²) trong 20 m; đúng một vùng và vùng đó chỉ nhận một bộ → gán, cờ "Nhãn ngoài thửa
   (gán theo diện tích khớp)". DT không có số thửa đi cặp (số đo cạnh) không gán. Nhãn không khớp DT không gán theo khoảng cách.
2. **BĐ-15**: lớp chủ mặc định không có chữ → lớp có ≥ 80% chữ mẫu là họ tên, ≥ 60% dòng tên nằm trong thửa, nhiều thửa có đúng
   một tên nhất. Có nút thuộc tính thì dùng để đối chiếu (tên khác → cờ "Nhiều chủ").
3. **BĐ-18**: ranh GPMB mặc định trống, không lớp vùng khép kín nào trùng thửa → lớp đường (không phải ranh thửa, lớp nhãn) mà các
   nét tự khép được ≥ 3 vùng, ≥ 60% vùng có tâm trong thửa; nhiều lớp → lớp có nhiều vùng trong thửa nhất.
4. **BĐ-17**: ≥ 3 số thửa lặp trong cùng tờ → ghi chú cảnh báo khi nạp. Màn Bản đồ: công cụ quét khung chọn thửa của một tờ → thẻ
   Vùng chọn "Số tờ của các thửa này" → **Gán số tờ** (lưu `banDo.soToGan`: số thửa + tâm nhãn, áp lại mỗi lần dựng; mã thửa đổi
   thành T{tờ}-{thửa}). Thẻ báo số thửa lặp ngay trong vùng chọn (vùng chọn trùm hai tờ). Thửa đã gắn hồ sơ: hỏi lại trước khi đổi
   (đổi mã làm mất liên kết vị trí).

## 12. Nhận dạng lớp theo Phụ lục 21 TT 26/2024 và mẫu của đơn vị tư vấn (1.3.11, QD-55, BĐ-19…23)

Căn cứ: điểm d khoản 1 Điều 16 (phân lớp theo Phụ lục 21, tận dụng lớp bỏ trống); mục I Phụ lục 21 (10 ranh thửa hiện trạng, 61
ranh giấy tờ, 13 số thửa/gạch, 2 loại đất, 4 diện tích, 29 loại đất pháp lý; 21, 23, 31, 32, 38 "Là ranh giới thửa"; 24, 33
"Không là ranh giới thửa"; loại đất, diện tích "Nằm trong đường bao thửa"); khoản 3 Điều 15 (đo không trọn thửa, đo vượt ra
ngoài ranh thu hồi 1,5–2,0 cm trên bản đồ).

| Mã | Nội dung | Ghi chú |
|---|---|---|
| BĐ-19 | Mặc định PL 21: ranh 10, nhãn 13, loại đất 2, DT 4, tỷ lệ 1/1000; lớp chủ, số tờ, ranh GPMB trống (PL 21 không quy định) | Bố trí cũ (`CAU_HINH_CU`) chỉ khi dựng được nhiều thửa đúng nhãn hơn; dự án nạp trước 1.3.11 giữ cũ |
| BĐ-20 | Thẻ "Đối chiếu Phụ lục 21" ở màn Bản đồ; lớp lệch phải xác nhận trước khi tạo hồ sơ | Chỉ chặn bản đồ `chuanLop: "PL21"` |
| BĐ-21 | Cột "Quan hệ": 24, 33 không bổ sung làm ranh thửa; dòng "Nhãn trong đường bao thửa" đếm nhãn đặt ngoài | |
| BĐ-22 | Ô "Tỷ lệ bản đồ", "Lớp nét đo vượt ranh thu hồi"; tự dò lớp đo vượt; cờ "Đo không trọn thửa" | Nối đoạn rời trước khi đo (≤ 1 cm) |
| BĐ-23 | Mẫu lưu kèm đơn vị tư vấn, lớp lệch đã ghi nhận; mẫu có sẵn "Tổng tuyến" (chủ 16, GPMB 14, đo vượt 9, 23, 46) | Mẫu có sẵn chỉ thắng khi hơn hẳn gợi ý tự động |

Đo trên 2 tệp thật (đọc tại chỗ): Hát Lót — 779 thửa, 768 có số thửa, 522 có chủ, đo vượt nhận lớp 9, 23; Cò Nòi — 1.276 thửa,
1.262 có số thửa, 941 có chủ, đo vượt lớp 9, 2 cờ "Lệch DT" chuyển thành "Đo không trọn thửa". Cả hai khớp mẫu tổng tuyến; không
tệp nào phải lùi về bố trí cũ.

Hạn chế: lớp 46 (một nét dài 317 m) không tự nhận là nét đo vượt — đã có trong mẫu tổng tuyến, hoặc cán bộ nhập ở ô cấu hình;
ngưỡng 60% / 2 cm × tỷ lệ là ngưỡng nhận dạng của phần mềm (khoản 3 Điều 15 chỉ quy định độ dài đo vượt), cán bộ xác nhận.

## 13. Bản đồ 1.3.12 — màu nét, chia tờ, mẫu, bề rộng theo đoạn (QD-56)

| Mã | Nội dung | Căn cứ / ghi chú |
|---|---|---|
| BĐ-24 | Nét ranh thửa đỏ → cờ "Ranh thửa màu đỏ"; thẻ Đối chiếu PL 21 thống kê nét đỏ / màu khác của lớp ranh thửa và lớp 61 | Điểm d mục 3 PL 22: "màu đỏ … Red = 255, Green = 0, Blue = 0 đối với ranh giới thửa đất theo giấy tờ pháp lý, ranh giới thửa đất theo quy hoạch và ranh giới chỉnh lý"; k4 Đ17 |
| BĐ-25 | Thẻ "Gợi ý chia tờ" (khi ≥ 3 số thửa lặp): đoạn, khoảng số thửa, số thửa; "Chọn" để xem trên bản đồ; nhập số tờ, gán nhiều đoạn một lần (lưu `banDo.soToGan`) | Quy hoạch động: ít đoạn nhất, cắt ở chỗ số thửa tụt |
| BĐ-26 | Nút "Phiếu (Word)" ở thẻ Đối chiếu PL 21: lớp, trạng thái, nhãn ngoài thửa, màu nét, đo không trọn, mẫu khớp, người xác nhận, ô ký | Phiếu làm việc, không phải mẫu pháp luật |
| BĐ-27 | Thẻ "Mẫu cấu hình bản đồ": xem, xuất .json, nhập (kiểm cấu trúc), xóa | Mẫu lưu trong kho — máy chủ mạng nội bộ dùng chung |
| BĐ-9 | Hộp "Ranh GPMB từ tim tuyến": bề rộng trái/phải theo đoạn lý trình (m dọc tim); đoạn phải liền nhau, phủ đến cuối tuyến | Bề rộng theo hồ sơ thiết kế, bắt buộc ghi căn cứ |

Đo trên 2 tệp tổng tuyến thật (đọc tại chỗ): gợi ý chia mỗi tệp thành 13 đoạn, không đoạn nào lặp số thửa (9–16 ms). Tệp A có
một quãng tuyến cong, các tờ nằm song song nên bị chia vụn (đoạn 21, 30, 9 thửa) — cán bộ xem lại, quét khung tờ đó.

Hạn chế: trục tuyến lấy theo phân tích thành phần chính tâm nhãn — tuyến vòng cung, chữ U chia kém; tệp không có bảng màu giả
định bảng màu mặc định MicroStation; chỗ đổi bề rộng tim tuyến là bậc (chưa có đoạn chuyển tiếp vát).

