# Mã QR văn bản

Công cụ tạo mã QR từ đường dẫn (link) văn bản để in kèm tờ trình, báo cáo, giấy mời; đọc mã QR trong văn bản nhận được ra đường dẫn tài liệu.
Tệp `index.html` **chạy ngoại tuyến** (thư viện tạo mã và đọc mã từ ảnh đã nhúng sẵn), không gửi dữ liệu ra ngoài. Riêng đọc mã trong PDF cần thư mục `vendor/` đi kèm.

## Cách dùng
1. Mở `index.html` bằng Chrome/Edge (nhấp đúp).
2. Dán đường dẫn văn bản; nhập chú thích (số, ký hiệu, ngày văn bản) nếu muốn in dưới mã.
3. Tải PNG / SVG hoặc Sao chép ảnh rồi dán vào Word.
4. Thẻ **Hàng loạt**: mỗi dòng `Chú thích | Đường dẫn` (hoặc dán 2 cột từ Excel) → tạo và tải nhiều mã cùng lúc.
5. Thẻ **Đọc mã QR** (hoặc mở thẳng `#doc-ma`): Win+Shift+S chụp vùng mã rồi Ctrl+V; hoặc kéo thả/chọn ảnh, PDF → bấm **Mở tài liệu** hoặc **Sao chép link**.

## Ghi chú kỹ thuật
- Mã hoá UTF-8, tự chọn phiên bản QR nhỏ nhất; mức sửa lỗi L/M/Q/H; lề trắng mặc định 4 ô.
- "Cỡ in nhỏ nhất" là ước tính theo 0,33 mm/ô (gợi ý thực hành, không phải quy chuẩn); luôn quét thử bản in.
- Lịch sử gần đây và lựa chọn lưu trong `localStorage` của trình duyệt trên máy đang dùng.
- Thư viện: qrcode-generator 1.4.4 (Kazuhiko Arase, MIT), nhúng nguyên văn trong thẻ `<script>` đầu tiên; jsQR 1.4.0 (Apache 2.0), bản nén bằng esbuild, trong thẻ thứ hai; pdfjs-dist 3.11.174 (Apache 2.0) trong `vendor/`, chỉ tải khi mở PDF, luôn đặt `isEvalSupported: false`.
