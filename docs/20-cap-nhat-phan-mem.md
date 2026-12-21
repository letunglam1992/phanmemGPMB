# 20. Cập nhật phần mềm (bản 0.9.15)

Phần mềm đã cài tự tìm bản mới trên GitHub Releases của kho `letunglam1992/phanmemGPMB`, tải bộ cài, **kiểm tra chữ ký số**, cài đè lên bản đang dùng rồi khởi động lại. Dữ liệu (`%LOCALAPPDATA%\vn.sonla.gpmb`) giữ nguyên; trước khi cài phần mềm tự sao lưu.

## Cách hoạt động
| Thành phần | Nội dung |
|---|---|
| Vỏ Rust (`src-tauri/src/cap_nhat.rs`) | Lệnh `cap_nhat_kiem_tra`, `cap_nhat_cai_dat` dùng `tauri-plugin-updater`; giao diện không có quyền gọi plugin trực tiếp |
| Khóa công khai | `src-tauri/khoa-cap-nhat.pub` (biên dịch kèm; trống = chưa bật) — trùng `plugins.updater.pubkey` trong `tauri.conf.json` (CLI dùng khi ký; `cargo test` kiểm trùng). **Đã gắn từ 0.9.16**: khóa minisign mã `E7754B07B9BA37DB` |
| Nguồn bản mới | `https://github.com/letunglam1992/phanmemGPMB/releases/latest/download/latest.json` (công khai; chỉ tải tệp này, không gửi dữ liệu hồ sơ) |
| Cài | Windows NSIS chế độ `passive` (hiện tiến trình, không hỏi), cài cho người dùng hiện tại, đè bản cũ |
| Giao diện | Giới thiệu, bản quyền → "Cập nhật phần mềm": Kiểm tra cập nhật, nội dung bản mới, "Sao lưu và cập nhật" (tài khoản có quyền Cài đặt — Quản trị), "Để sau"; tùy chọn "Tự kiểm tra khi mở phần mềm" (mặc định bật, tối đa 1 lần/ngày, lỗi mạng bỏ qua); nút "Có bản mới x.y.z" ở cột trái |

## Việc tác giả làm một lần
1. Tạo cặp khóa trên máy mình (cần Node.js): `npx @tauri-apps/cli signer generate -w %USERPROFILE%\.tauri\gpmb.key` (đặt mật khẩu).
2. GitHub → kho → Settings → Secrets and variables → Actions: `TAURI_SIGNING_PRIVATE_KEY` = nội dung `gpmb.key`; `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` = mật khẩu.
3. Đưa nội dung `gpmb.key.pub` vào `apps/desktop/src-tauri/khoa-cap-nhat.pub` (gửi cho người lập trình hoặc tự commit).
4. Cài tay **một lần** bộ cài có khóa công khai (bản đầu tiên phát hành sau bước 3). Từ đó các bản sau cập nhật trong phần mềm.

Mất khóa bí mật → các bản đã cài không nhận cập nhật nữa (phải cài tay bản ký bằng khóa mới). Không đưa khóa bí mật vào kho.

## Mỗi lần phát hành
1. Ghi mục `## X.Y.Z` vào `docs/nhung-thay-doi.md` (từ 1.0.11: ghi chú phát hành = mục này + 5 mục cũ hơn, do `tools/ghi-chu-phat-hanh.mjs` lấy; thiếu mục thì job phát hành dừng). Tăng phiên bản ở 5 chỗ (CLAUDE.md), commit, push. Phần mềm (từ 1.0.11) hiện mọi mục mới hơn bản đang dùng; bản ≤ 1.0.10 hiện nguyên văn ghi chú.
2. Phát hành — một trong hai cách:
   - **Bấm nút (khuyên dùng):** GitHub → Actions → "Kiểm thử và đóng gói Windows" → **Run workflow** → chọn nhánh → đánh dấu **"Phát hành bản cập nhật"** → Run. Nhãn `vX.Y.Z` lấy theo phiên bản trong `tauri.conf.json`, tạo tại commit đó.
   - Hoặc tạo nhãn trùng phiên bản và push: `git tag v0.9.16 && git push origin v0.9.16`.
3. GitHub Actions (job `phat-hanh`): kiểm thử → build NSIS có chữ ký → GitHub Release `v0.9.16` kèm `…setup.exe`, `.sig`, `latest.json`. Job dừng báo lỗi nếu nhãn khác phiên bản, thiếu secret hoặc thiếu khóa công khai.

## Phát hành theo vòng (1.4.3, KT-6)
- **Kênh cập nhật** (Giới thiệu → Cập nhật phần mềm → Kênh): *Ổn định* (mặc định) chỉ nhận bản chính thức (`releases/latest`); *Thử nghiệm* nhận thêm bản thử nghiệm — chọn cho 2–3 xã/máy dùng trước.
- **Phát hành bản thử nghiệm:** Run workflow → đánh dấu "Phát hành bản cập nhật" → **Kênh = thu-nghiem**. Bản `vX.Y.Z` được đăng dạng *Pre-release* (máy kênh Ổn định không thấy); `latest.json` của bản đó được chép vào bản phát hành cố định `kenh-thu-nghiem` (máy kênh Thử nghiệm đọc tệp này). Mọi bản chính thức cũng được chép vào đó, nên máy kênh Thử nghiệm không bị tụt lại.
- **Chuyển thành chính thức** khi các máy thử nghiệm đã ổn (gợi ý ≥ 3–5 ngày làm việc, không có lỗi nghiêm trọng): trang Releases → bản đó → Edit → bỏ "Set as a pre-release", chọn "Set as the latest release" → Update. Không cần đóng gói lại.
- **Cài lại bản trước** (bản mới lỗi): Cập nhật phần mềm → "Bản mới bị lỗi? Cài lại bản trước" → nhập X.Y.Z → Tìm bản này → Sao lưu và cài lại. Vẫn kiểm chữ ký số; phần mềm sao lưu trước khi cài. Chỉ cho về bản ≥ `TOI_THIEU_QUAY_LAI` (`src-tauri/src/cap_nhat.rs`, `src/cap-nhat.ts`, hiện 1.4.2) — **khi tăng `PHIEN_BAN` của kho IndexedDB (`src/kho.ts`) phải nâng mốc này** lên bản đầu tiên dùng kho mới (bản cũ hơn không mở được kho).
- Bản nào lỗi nặng: đánh dấu lại Pre-release (máy kênh Ổn định không nhận nữa) rồi phát hành bản sửa với số phiên bản cao hơn.

## Đã kiểm thử / hạn chế
- **Đã kiểm thử:** `cargo check`, `cargo test` (vỏ Rust biên dịch kèm plugin; 1.4.3: `chon_diem_cuoi_kenh_va_quay_lai` — chọn endpoint theo kênh, chặn quay về dưới mốc); `test/cap-nhat.test.ts` (lịch tự kiểm tra, gọi lệnh); Playwright `cap-nhat.spec.ts` (bản trình duyệt không gọi GitHub).
- **Chưa chạy:** phát hành thật (chờ khóa), tải và cài trên Windows. Bản đang cài (≤ 0.9.14) chưa có chức năng này → cài tay một lần.
- Máy không ra được Internet (github.com) → cài tay bộ cài như trước (chạy đè, không cần gỡ).
