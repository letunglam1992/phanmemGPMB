# 26. Hồ sơ quyết định kiến trúc (ADR)

Ghi lại **vì sao** phần mềm được làm như hiện nay, để người tiếp quản không phải đoán. Mỗi quyết định có 4 phần: bối cảnh, quyết định, hệ quả, cách kiểm tra.
Quyết định mới thêm vào cuối tài liệu. Quyết định bị thay thì giữ nguyên, ghi "Thay bởi KT-xx".
Quyết định **nghiệp vụ** (QD-xx) ở docs/06. Tài liệu này chỉ ghi quyết định **kỹ thuật**.

---

## KT-A1. Ứng dụng máy bàn Tauri, dữ liệu nằm trên máy (đã áp dụng từ 0.x)
- **Bối cảnh:** dữ liệu hồ sơ có thông tin cá nhân (căn cước, tài khoản ngân hàng). Cán bộ xã thường không có máy chủ, mạng chập chờn.
- **Quyết định:** dùng Tauri 2 (vỏ Rust, giao diện React). Dữ liệu lưu trong IndexedDB trên máy. Khi cần nhiều máy dùng chung, bật máy chủ mạng nội bộ (`may_chu.rs`: axum + SQLite) trên một máy trong cơ quan. Không có máy chủ đám mây.
- **Hệ quả:** không gửi hồ sơ ra ngoài. Sao lưu là trách nhiệm của máy, nên có tự động sao lưu có mã hóa (DPAPI, khóa khôi phục) và nhắc cất bản sao ra thiết bị khác.
- **Kiểm tra:** `test/kho-mang.test.ts`, `cargo test` (máy chủ), docs/11.

## KT-A2. Số thập phân chính xác, mỗi dòng tiền có căn cứ (từ 0.x)
- **Quyết định:** dùng `decimal.js` cho mọi số tiền, diện tích. Mỗi dòng tiền mang căn cứ và trạng thái. Mức, hệ số nằm trong bộ chính sách `policy/goi/*.json`, không viết cứng trong mã.
- **Hệ quả:** đổi chính sách thì nạp gói mới, không phải sửa mã (docs/15). Kết quả in ra có thể đối chiếu từng dòng với văn bản.
- **Kiểm tra:** docs/25 §1–2.

## KT-A3. Lõi tính toán thuần (1.4.3, KT-1)
- **Bối cảnh:** phần ghép tính tiền một hộ (`apps/desktop/src/tinh-ho*`, khoảng 1.300 dòng) nằm trong thư mục ứng dụng giao diện. Trước 1.4.3, `du-lieu.ts` nạp React, nên mã tính kéo theo React.
- **Quyết định:**
  - Tách hook React ra `du-lieu-hook.ts`.
  - Thêm kiểm thử ranh giới `test/ranh-gioi-loi-tinh.test.ts`: dò toàn bộ đồ thị import từ `src/tinh-ho.ts` và báo đỏ nếu chạm React, Tauri, kho dữ liệu, tệp `.tsx`, `window`, `document`, IndexedDB hay localStorage. Kiểm thử này cũng tính một hộ mẫu trong môi trường Node.
  - Import chỉ để lấy kiểu (`import type`) không tính là phụ thuộc.
- **Chưa làm (có chủ ý):** chưa chuyển cả thư mục sang `packages/`. Có khoảng 50 nơi import `tinh-ho`, và mô hình dữ liệu `mo-hinh.ts` còn phụ thuộc kiểu của `@gpmb/gis`. Khi chuyển thì giữ `src/tinh-ho.ts` làm tệp xuất lại, để không phải sửa 50 nơi đó.
- **Hệ quả:** cùng một mã tính có thể chạy ở luồng nền hoặc ở cổng tổng hợp cấp tỉnh để tính lại, kiểm chứng số liệu xã gửi lên.

## KT-A4. Kiểm thử bất biến và bản sao lưu mẫu (1.4.3, KT-2, KT-4)
- **Quyết định:**
  - Không thêm thư viện kiểm thử ngẫu nhiên. Dùng bộ sinh số có hạt giống (mulberry32) viết ngay trong `test/bat-bien-tien.test.ts`, nên không đổi tệp khóa phụ thuộc và lỗi tái hiện được.
  - Mỗi phiên bản thêm một bản sao lưu mẫu vào `test/mau-sao-luu/`.
  - Sao lưu tự động có **diễn tập khôi phục** trước khi ghi tệp: đọc lại tệp, khôi phục thử vào kho tạm trong bộ nhớ, đối chiếu số dự án, hồ sơ, bản đồ.
  - Có DPAPI thì mở chính tệp đã mã hóa; không có thì kiểm bản trước khi mã hóa.
- **Hệ quả:** "sao lưu thành công" nghĩa là "khôi phục được". Kết quả hiện ở Cài đặt chung → Tự động sao lưu → "Diễn tập khôi phục", và được ghi vào nhật ký hệ thống.
- **Đã có từ trước, không đổi:** khi hai máy cùng sửa một bản ghi, máy chủ mạng nội bộ dùng khóa lạc quan (`phienBanTruoc`). Máy sửa sau bị từ chối và phải nạp lại, không ghi đè lặng lẽ.

## KT-A5. Bộ nhớ đệm bền kết quả dựng bản đồ (1.4.3, KT-5)
- **Bối cảnh:** mỗi lần mở trang Bản đồ, phần mềm phải đọc tệp, phân tích và dựng thửa. Với tuyến khoảng 1.300 thửa, việc này mất khoảng 1,1 giây. Tuyến vài trăm km tăng tuyến tính. Ở chế độ mạng nội bộ còn phải tải tệp từ máy chủ.
- **Quyết định:**
  - Lưu kết quả dựng vào một IndexedDB riêng (`gpmb-dem-ban-do`, `src/man/ban-do/dem-ben.ts`), không thuộc dữ liệu nghiệp vụ và không đi vào bản sao lưu.
  - Khóa đệm gồm: phiên bản phần mềm, các tệp đang dựng (`khoaTepBanDo`), cấu hình đã chốt, chuẩn lớp, gợi ý đã lưu.
  - Mở lại khi khóa khớp thì không đọc tệp, không dựng lại.
  - Chỉ giữ 4 dự án mở gần nhất. Xóa bản đồ hoặc xóa dự án thì xóa luôn bản đệm.
  - Điều chỉnh của cán bộ (thửa đã xóa, số tờ gán) luôn áp lại trên bản đệm.
- **Hệ quả:** đổi phiên bản phần mềm thì tự dựng lại, không dùng kết quả của cách dựng cũ. Lỗi đọc hay ghi bản đệm thì dựng như cũ.
- **Bổ sung 22/12/2026 (M6):**
  - Bản đệm được ghi ngay khi nạp tệp và khi chốt cấu hình, nên lần mở sau đầu tiên đã nhanh.
  - Đo trên tệp thật CT 03 (571 thửa): mở lại mất 0,32 giây khi có bản đệm, 1,15 giây khi không có.
  - Từ 2.000 thửa trở lên, diện tích thu hồi được tính ở luồng nền (`thu-hoi-nen.ts`). Trong lúc tính, các thao tác dùng số thu hồi (tạo hồ sơ, xuất tệp, in) bị khóa để không dùng số cũ.
- **Không làm (có chủ ý):** dựng theo tờ.
  - Có bản đệm thì mỗi tệp, mỗi cấu hình chỉ phải dựng một lần.
  - Dựng theo tờ phải tách lại theo từng tờ các phần: khép thửa, ghép tờ, đối chiếu Phụ lục 21, phạm vi thu hồi. Việc này tốn công và dễ sai lệch giữa các tờ.
  - Xem lại khi có tuyến thật trên 20.000 thửa mà lần nạp đầu quá chậm.

## KT-A6. Phát hành theo vòng và cài lại bản trước (1.4.3, KT-6)
- **Quyết định:**
  - Có hai kênh cập nhật, chọn trong phần mềm. Kênh Ổn định đọc `releases/latest`. Kênh Thử nghiệm đọc `latest.json` của bản phát hành cố định `kenh-thu-nghiem`; CI chép vào đó tệp của mọi bản phát hành.
  - Bản thử nghiệm được đăng dạng Pre-release. Muốn chuyển thành chính thức thì bỏ dấu Pre-release, không cần đóng gói lại.
  - Có thể cài lại đúng một bản `X.Y.Z` (cho phép thấp hơn bản đang dùng). Vẫn kiểm chữ ký số và sao lưu trước khi cài.
  - Chỉ cho về bản từ mốc `TOI_THIEU_QUAY_LAI` (hiện 1.4.2) trở lên.
- **Ràng buộc:** tăng `PHIEN_BAN` của kho IndexedDB (`src/kho.ts`) thì **phải nâng mốc** ở `src-tauri/src/cap_nhat.rs` và `src/cap-nhat.ts`, vì bản cũ không mở được kho mới.
- **Kiểm tra:** `cargo test chon_diem_cuoi_kenh_va_quay_lai`, docs/20.

## KT-A7. Giảm phụ thuộc vào một người (1.4.3, KT-7)
- **Quyết định:**
  - Quy tắc tính được viết thành đặc tả cho người nghiệp vụ đọc (docs/25). Quyết định kỹ thuật ghi ở tài liệu này.
  - Bàn giao giữa các phiên làm việc ghi ở docs/22. Mọi chức năng có dòng trạng thái trong docs/09.
  - Khóa bí mật (ký bản cập nhật, cấp mã kích hoạt) chỉ tác giả giữ. Cần có **bản sao khóa cất ở nơi an toàn thứ hai**, do lãnh đạo đơn vị quản lý: mất khóa ký thì các máy đã cài không nhận cập nhật được nữa (docs/20).

## KT-A8. Bản sạch tự đóng gói khi phát hành (22/12/2026, M8)
- **Quyết định:**
  - Job `ban-sach` (`.github/workflows/build-windows.yml`) chạy sau job `phat-hanh`.
  - Job gộp commit vừa phát hành vào nhánh `claude/ban-sach`, rồi chạy kiểm tra kiểu, `npm test` và `e2e/ban-sach.spec.ts`.
  - Sau đó đóng gói bộ cài NSIS, tải lên mục Artifacts với tên `gpmb-sonla-ban-sach-vX.Y.Z`, và đẩy nhánh đã gộp.
  - Bộ cài sạch không đăng lên trang Releases, vì bản sạch không cập nhật trong phần mềm.
- **Ràng buộc:**
  - Gộp bị xung đột thì job dừng và báo lỗi; khi đó phải gộp tay.
  - Đẩy nhánh bằng GITHUB_TOKEN không kích hoạt thêm lượt chạy nào.
  - Kiểm thử bản sạch bỏ qua mục "Những thay đổi", vì ghi chú phiên bản có thể nhắc tới cập nhật hoặc kích hoạt.
