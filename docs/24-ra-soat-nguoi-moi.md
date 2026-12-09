# 24. Rà soát thao tác cho người mới — bản đồ, biểu, văn bản, quyết định (09/12/2026, bản 1.3.15)

Cách làm: chạy bản xem trước bằng Playwright, đóng vai cán bộ mới, đi hết hai luồng:
(1) dự án thử nạp tệp DGN thật tuyến Hát Lót (chỉ đọc tại chỗ, không đưa vào kho);
(2) dự án mẫu (dữ liệu ẩn danh, 2 hộ) — văn bản dự án, văn bản hộ, Excel phương án, quyết định phê duyệt.
Đã xem nội dung tệp xuất (.docx, .xlsx, .pdf, .dxf, .geojson). Mã đề xuất: **N-xx**. Mức: 🔴 dễ sai hồ sơ · 🟠 dễ vướng, phải hỏi · 🟢 làm gọn.

## 1. Kết quả chung

| Phần | Chạy được | Người mới vướng ở đâu |
|---|---|---|
| Nạp bản đồ DGN (4 bước) | Có — tệp thật 2,7 s | Sau khi nạp: 3 thông báo vàng dài, 2 hàng nút, cột phải 7 thẻ; không có chỉ dẫn thứ tự bước |
| Chọn phạm vi thu hồi → tạo hồ sơ | Có | **Gợi ý lớp sai dẫn tới 86 hồ sơ sai** (N-01) |
| Xuất PDF/GeoJSON/DXF | Có (PDF A3 3,7 s, chú giải đủ) | Nút GeoJSON/DXF chỉ hiện sau khi chọn vùng — không biết tìm ở đâu |
| Văn bản dự án, đợt | Có — mẫu 08 xuất đúng thể thức | Danh sách "Dữ liệu tự điền" hiện mã trường (`tb_thu_hoi_so`…) |
| Quyết định phê duyệt phương án | Có (mẫu 14) | **4 mẫu cùng tên** (14, T26, R5, T5 hộ), điều kiện khác nhau (N-04) |
| Excel phương án | Có — 4 trang, đủ căn cứ từng dòng | **Lọt mã nội bộ** "QD-02, docs/06", "VM-34" vào cột căn cứ (N-03) |
| Văn bản hộ (Mẫu 01) | Có | "dự án Dự án mẫu…" lặp chữ; căn cứ tự dẫn chính Thông báo thu hồi (N-07) |

## 2. Đề xuất sửa — bản đồ

**N-01 🔴 Chặn tạo hàng loạt hồ sơ từ lớp không phải ranh GPMB.**
Hiện trạng: với tệp Hát Lót, cấu hình gợi ý lấy lớp 14 (theo Phụ lục 21 là "Tường nhà") làm ranh thu hồi; thẻ "Phạm vi thu hồi" liệt kê 126 vùng chỉ có m², chu vi; nút "Chọn tất cả 126 vùng" → "Tạo 86 hồ sơ (90 thửa)" với mã "?-4", chủ "Chưa rõ chủ – tờ ? thửa ?", mọi thửa ⚠.
Sửa:
- Gợi ý lớp ranh thu hồi không được lấy lớp mà bảng PL21 gắn nghĩa khác (nhà, tường, giao thông…); nếu không có lớp hợp lệ thì để trống, yêu cầu người dùng chọn.
- Danh sách vùng hiện kèm số thửa giao cắt, tên chủ (nếu có), nút "Xem trên bản đồ"; bỏ nút "Chọn tất cả" khi > 20 vùng, thay bằng chọn theo khung/tuyến.
- Hộp "Tạo hồ sơ": khi > 50 % thửa thiếu số tờ/chủ → khóa nút, nêu lý do "Lớp ranh có thể sai — kiểm tra Cấu hình lớp".

**N-02 🟠 Dải chỉ dẫn 5 bước trên trang Bản đồ.**
Thanh trên cùng: ① Nạp tờ bản đồ → ② Kiểm tra cấu hình lớp → ③ Đối chiếu PL21 → ④ Chọn phạm vi thu hồi → ⑤ Tạo hồ sơ / xuất. Mỗi bước có dấu ✓/⚠, bấm vào mở đúng thẻ. Gộp 3 thông báo vàng thành 1 dòng "Còn 3 việc cần xem" mở ra được; viết lại câu "Cấu hình lớp đang dùng là gợi ý…" bằng lời thường.

**N-12 🟠 Bố cục cột phải, nhãn ô chọn.**
- Cột phải thành các mục gập (giống Thông tin dự án 1.3.15), chỉ mở mục của bước đang làm.
- Ô chọn "A3 ngang", "Theo ranh thu hồi" thêm nhãn "Khổ giấy", "Phạm vi in".
- Nút "Xuất GeoJSON/DXF" luôn hiện, khóa kèm lý do "Chọn vùng thu hồi trước".
- Bảng lớp mặc định thu nhỏ (chỉ hiện lớp đang bật), không che 40 % bản đồ.

**N-13 🟠 Hộp "Cấu hình lớp".** Thêm cột "Nghĩa theo PL21" cạnh số lớp; nhóm lớp thành "Ranh thửa", "Ranh GPMB", "Nhãn", "Bỏ qua"; đưa đoạn hướng dẫn dài vào nút "?".

## 3. Đề xuất sửa — văn bản, quyết định

**N-04 🔴 Gộp, phân biệt các mẫu quyết định phê duyệt phương án.**
Hiện có 4 mẫu: 14 (dự án, Mẫu 14/15 Sổ tay), T26 (đợt, Mẫu số 44 Phụ lục II NĐ 151/2025/NĐ-CP), R5 (đợt, mẫu của xã), T5 (01 hộ). Mẫu 14 cho tạo với mọi hộ (kể cả chưa chốt); T26 khóa "Tạo văn bản cho đợt (0 hộ)" vì chưa hộ nào chốt — cùng một quyết định nhưng điều kiện khác nhau.
Sửa:
- Ở đầu nhóm "Bước 9" ghi một dòng: mẫu nào dùng khi nào (phê duyệt cả dự án / theo đợt / từng hộ) và mẫu khuyến nghị (Mẫu số 44 — khoản 3 mục II Phụ lục II QĐ 27/2026/QĐ-UBND giao Chủ tịch UBND xã; cần người dùng/tác giả xác nhận).
- Thống nhất điều kiện: quyết định phê duyệt chỉ lập từ bản phương án đã chốt; mẫu 14 cũng hiện cảnh báo khi có hộ chưa chốt.
- Dòng "2 hộ chưa có trong bản phương án đã chốt" thêm nút "Đi tới Chốt phương án…".

**N-03 🔴 Không đưa mã nội bộ vào biểu, văn bản xuất.**
Cột "Căn cứ pháp lý" của Excel phương án và bảng giải trình có "Quyết định nghiệp vụ QD-02, docs/06", ghi chú có "VM-34". Đây là mã tài liệu phát triển, cơ quan thẩm định không tra được.
Sửa: khi xuất, thay căn cứ QD-xx bằng điều khoản gốc mà QĐ đó dựa vào (QD-02 là cách áp giá theo bảng giá — cần dẫn đúng Điều của Luật Đất đai, NQ 152/2025); không có điều khoản gốc thì ghi "Theo cách xử lý thống nhất của Hội đồng" (chờ người dùng chọn câu chữ). Nguồn: `tinh-ho/boi-thuong.ts:20`, `packages/core/src/phan-lop.ts:102`, `policy/goi/*.json`. Thêm kiểm thử quét tệp xuất không chứa `docs/`, `QD-\d`, `VM-\d`.

**N-05 🟠 "Dữ liệu tự điền" dùng tên thường.** Hiện mã trường (`ten_du_an`, `tb_thu_hoi_so`); đổi thành nhãn ("Tên dự án", "Số thông báo thu hồi"), mã đưa vào chú thích nhỏ. Trường trống tô màu và có nút "Nhập" dẫn tới đúng chỗ.

**N-06 🟠 Hàng nút xuất ở thẻ "Tính toán, giải trình".** 7 nút ngang nhau (Giải trình, Xuất Excel, Xuất Word, In/PDF, Phiếu cho hộ dân, Phiếu (Word), Lưu PDF). Gộp thành 2 nhóm: "Phương án chi tiết ▾" (Excel/Word/PDF) và "Phiếu cho hộ dân ▾" (Word/PDF). Chú giải trạng thái (Tạm tính, Cần xác nhận, Thiếu căn cứ, Có lựa chọn) thêm dòng giải thích và việc cần làm để hết trạng thái.

**N-07 🟠 Câu chữ trong văn bản sinh ra.**
- Tên dự án bắt đầu bằng "Dự án" → văn bản ra "dự án Dự án …". Bỏ tiền tố khi điền (hoặc nhắc khi đặt tên).
- Mẫu 01 Thông báo thu hồi đất có dòng "Căn cứ Thông báo thu hồi đất số …" — văn bản tự dẫn chính nó, do lấy nguyên danh sách căn cứ của dự án. Lọc bỏ căn cứ là chính loại văn bản đang soạn.

## 4. Đề xuất sửa — chung

**N-08 🟠 Nút khóa phải nói lý do.** Mục "Hồ sơ", "Bản đồ" ở thanh bên, nút "Xuất Excel" khi chưa có dự án/hộ đang khóa không có chú thích. Thêm `title` + dòng nhỏ "Tạo dự án trước".

**N-09 🟢 Hộp "Dự án mới".** Chỉ bắt buộc Tên, Xã; các trường còn lại gập vào "Thông tin thêm (điền sau)".

**N-10 🟢 Thanh 16 bước của hồ sơ hộ chỉ có số.** Thêm tên ngắn dưới mỗi số (hoặc hiện khi rê chuột): "5 Tính toán", "9 Phê duyệt"…

**N-11 🟢 Báo đã lưu tệp.** Trên trình duyệt (bản web, chế độ thử) sau khi xuất không có thông báo; bản .exe đã có hộp lưu. Thêm thông báo "Đã lưu …" sau `taiXuong` cho cả hai.

## 5. Thứ tự đề nghị làm

1. N-01, N-03, N-04 (🔴 — ảnh hưởng tính đúng của hồ sơ trình duyệt).
2. N-02, N-13, N-05, N-06, N-07, N-08.
3. N-12, N-09, N-10, N-11.

Phần chưa chạy trong lượt này: Báo cáo tổng hợp, gửi tỉnh, chi trả, khiếu nại (ngoài phạm vi yêu cầu); bản .exe trên Windows (chỉ chạy bản web xem trước).
