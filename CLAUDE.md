# Phần mềm GPMB Sơn La — hướng dẫn cho phiên làm việc mới

Ứng dụng Windows (.exe, Tauri 2) hỗ trợ bồi thường, hỗ trợ, tái định cư khi Nhà nước thu hồi đất tại tỉnh Sơn La.
Tác giả, bản quyền: Lê Tùng Lâm – Sở Nông nghiệp và Môi trường tỉnh Sơn La.

## Đọc trước khi sửa
- `docs/09-ung-dung-desktop.md`: bảng chức năng — trạng thái đã chạy / đã kiểm thử / hạn chế (cập nhật mỗi khi đổi chức năng).
- `docs/22-ban-giao-phien.md`: bàn giao phiên gần nhất (trạng thái, việc còn mở) — đọc đầu tiên.
- `docs/23-danh-gia-1-3-6.md`: đánh giá toàn diện, lộ trình BĐ/K/M (việc tiếp theo lấy từ đây). `docs/17` chỉ còn là lịch sử.
- `docs/24-ra-soat-nguoi-moi.md`: rà soát thao tác cho người mới (bản đồ, văn bản, quyết định) — đề xuất N-01…N-13.
- `docs/27-van-hanh-ban-giao.md`: bàn giao vận hành (cập nhật chính sách, khóa ai giữ, phát hành, khôi phục).
- `docs/25-dac-ta-tinh-toan.md`: đặc tả quy tắc tính, các bất biến tiền — đọc trước khi sửa `tinh-ho`; `docs/26-quyet-dinh-kien-truc.md`: quyết định kỹ thuật (KT-A1…).
- `docs/09`: mục "Tra nhanh theo nhóm" ở đầu mục 2 (`node tools/muc-luc-09.mjs` sau khi thêm dòng).
- `docs/02` ma trận nghiệp vụ, `docs/03` sổ vướng mắc (VM-xx), `docs/06` quyết định nghiệp vụ (QD-xx).
- `docs/19-van-ban-du-an-thuc-te.md` + `docs/mau-thuc-te/`: bộ văn bản dự án thực tế (đã ẩn danh) để soạn mẫu văn bản, biểu Excel; `docs/08` mục 9: lộ trình bản đồ.
- `docs/21-tong-hop-cap-tinh.md`: gửi dữ liệu lên tỉnh (gói `.gpmbtinh` mã hóa cho khóa tỉnh), tổng hợp, xem chỉ đọc; cổng Cloudflare `tools/cong-tinh`.

## Cấu trúc
- `packages/core`: tính toán thuần (decimal.js), có căn cứ từng dòng. `packages/gis`: đọc DGN V7/V8, dựng thửa.
- `apps/desktop/src`: React; `tinh-ho.ts` ghép tính toán hộ; `ung-dung.tsx` trạng thái chung; `kho.ts` (IndexedDB) / `kho-mang.ts` (máy chủ).
- `apps/desktop/src-tauri`: vỏ Rust, máy chủ mạng nội bộ `may_chu.rs` (axum + SQLite).
- `policy/goi/*.json`: bộ chính sách có căn cứ; `apps/desktop/public/mau-van-ban`: 62 tệp .docx (22 mẫu Sổ tay, 31 mẫu theo văn bản thực tế T1–T31 (T26 theo Mẫu 44 NĐ 151/2025; T29–T31 nhiệm vụ phân cấp QĐ 27/2026), 5 mẫu riêng R1–R5, 4 mẫu báo cáo (xã, tỉnh, phân cấp 06 tháng của xã, tổng hợp phân cấp toàn tỉnh) — thể thức kiểm ở `test/the-thuc-mau.test.ts`).

## Lệnh
- `npm run typecheck` · `npm test` (gốc kho) · `cd apps/desktop/src-tauri && cargo test`
- `cd apps/desktop && npx vite build && npx vite preview --port 4173` để thử giao diện bằng Playwright (Chromium có sẵn).
- Tệp bản đồ thật chỉ kiểm qua biến môi trường `GPMB_DGN_MAU`, `GPMB_DGN_V8` — **không đưa tệp thật vào kho**.
- CI (`.github/workflows/build-windows.yml`) chạy kiểm thử và đóng gói bộ cài NSIS, tệp tải ở mục Artifacts.

## Quy tắc bắt buộc
- Trao đổi tiếng Việt; trích dẫn đúng Điều/Khoản khi nêu căn cứ; **không tự đặt ra** điều kiện, mức giá, tỷ lệ — thiếu căn cứ thì để "Thiếu căn cứ"/cho người dùng nhập kèm căn cứ.
- Không gửi dữ liệu hồ sơ, thông tin cá nhân ra dịch vụ bên ngoài; không đưa dữ liệu cá nhân thật vào kho.
- Mọi nút xuất tệp dùng `taiXuong` (`src/tai-xuong.ts`) — không tự tạo liên kết tải riêng.
- Số tiền, diện tích dùng Decimal; phân biệt rõ trong báo cáo: đã chạy, đã kiểm thử, còn hạn chế.
- Đổi phiên bản: `apps/desktop/package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` (kèm `Cargo.lock` mục `gpmb-sonla`, `package-lock.json`). Phát hành bản cập nhật trong phần mềm: push nhãn `vX.Y.Z` trùng phiên bản (docs/20) — không đưa khóa bí mật vào kho.
- Bản dùng thử / mã kích hoạt (`giay-phep.ts`): khóa riêng cấp mã (`gpmb-khoa-cap-ma.json`) chỉ tác giả giữ — không đưa vào kho; kiểm thử dùng khóa sinh trong test.


## Tiết kiệm token (bổ sung — không thay đổi quy tắc nghiệp vụ ở trên)
- Sửa bằng Edit đúng đoạn cần đổi. Không dùng Write ghi đè tệp đã có, không in lại cả tệp.
- Tìm vị trí bằng Grep trước, rồi Read có offset/limit quanh dòng đó. Các tệp rất dài, không đọc cả tệp: `src/ung-dung.tsx` (~750 dòng), `src/mo-hinh.ts` (~820 dòng). Đã tách (1.3.14): `src-tauri/src/may_chu.rs` (~750 dòng: khởi tạo, CSDL, định tuyến) + `may_chu/kiem_tra.rs` (kiểm tra bản ghi, quyền) + `may_chu/xu_ly.rs` (hàm xử lý API); `src/giao-dien.css` (khung, thành phần) + `src/giao-dien/*.css` (nạp theo thứ tự ở `main.tsx`); kiểu ngữ cảnh ở `src/ung-dung/kieu.ts`. `src/tinh-ho.ts`, `src/xuat-excel.ts` đã tách theo nhóm (1.3.9) — đọc tệp con trong thư mục cùng tên.
- `docs/09-ung-dung-desktop.md` (~270 KB) rất dài: chỉ Grep đúng dòng chức năng, không đọc cả tệp. `docs/17` chỉ còn là lịch sử — lộ trình hiện hành ở `docs/23` (Grep đúng mã BĐ/K/M). Khi đổi chức năng, vẫn cập nhật dòng tương ứng trong docs/09 bằng Edit nhỏ.
- Không đọc dữ liệu chính sách thô: `policy/nguon/*.json` (riêng `nq152-2025-bang-gia-dat.json` ~2 MB), `policy/nguon/qd106-2025-phu-luc-2.md`. Cần tra giá đất, đơn giá thì Grep đúng xã, loại đất hoặc mã đơn giá, hoặc đọc bộ `policy/goi/*.json`.
- Không đọc `docs/anh/`, `templates/nguon/*.docx`, `apps/desktop/public/mau-van-ban/*.docx`, `package-lock.json`, `Cargo.lock`, `src-tauri/icons/`.
- Không refactor, không đổi tên, không sửa ngoài phạm vi yêu cầu.
- Khi đang sửa: chạy kiểm thử đúng phần vừa đổi, ví dụ `cd apps/desktop && npx vitest run test/tinh-ho.test.ts`; phần lõi thì `npm test -w @gpmb/core`; Rust thì `cargo test <tên_kiểm_thử>`. Chạy `npm run typecheck` và `npm test` đầy đủ một lần ở cuối, trước khi báo xong. Chỉ xem phần cuối kết quả: thêm `2>&1 | tail -25`.
- Kiểm thử trình duyệt (Playwright, `npm run e2e`) và `cargo test` đầy đủ chỉ chạy khi được yêu cầu hoặc khi sửa đúng phần đó.
- Báo cáo cuối lượt tối đa 8 dòng: tệp nào, hàm nào đã đổi, kết quả kiểm thử, phần nào còn hạn chế. Không mô tả lại tính năng.
- Khi đổi phiên bản, sửa các tệp liệt kê ở mục Quy tắc bắt buộc bằng Edit nhỏ (`Cargo.lock`, `package-lock.json` dùng sed theo docs/22 §4).
