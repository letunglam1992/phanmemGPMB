# 27. Bàn giao vận hành (1.4.5)

Tài liệu cho người tiếp nhận vận hành phần mềm: cập nhật chính sách, phát hành, giữ khóa, khôi phục khi có sự cố.
Chi tiết từng việc ở tài liệu gốc ghi trong ngoặc. Tài liệu này không thay quy chế bảo mật, lưu trữ của cơ quan.

## 1. Quy trình khi có văn bản chính sách mới

| Bước | Việc | Ở đâu |
|---|---|---|
| 1 | Lập gói chính sách mới (tham số, căn cứ; bảng đơn giá, bảng giá đất kèm gói nếu đổi) | docs/15 mục 3 |
| 2 | Tác giả ký gói (`tools/giay-phep/cap-ma.html` → Ký gói chính sách) | docs/14 "Bản dùng thử, cấp mã kích hoạt" |
| 3 | Quản trị nạp gói, đối chiếu mã SHA-256 | Cài đặt chung → Gói chính sách |
| 4 | **So sánh hai bộ…**: liệt kê mọi tham số, đơn giá, giá đất bổ sung / bãi bỏ / thay đổi; lọc theo nhóm; xuất Excel để đối chiếu với văn bản gốc, lưu hồ sơ | Cài đặt chung → Gói chính sách → So sánh hai bộ… (`src/so-sanh-bo.ts`) |
| 5 | Chênh lệch tiền từng hộ khi chuyển bộ, theo dự án / hộ / đợt; tài liệu giải trình | Thông tin dự án → Bộ chính sách áp dụng → Chuyển sang bộ khác… (`src/chuyen-bo.ts`) |
| 6 | Bản phương án đã chốt, phê duyệt giữ bộ chính sách của bản đó. Lưu hồ sơ bằng **Gói tái lập** để sau này tính lại được | Phương án – phiên bản → Gói tái lập (`src/goi-tai-lap.ts`) |

So sánh chỉ đối chiếu dữ liệu có trong máy. Phần mềm không đánh giá văn bản đúng hay sai; cán bộ đối chiếu với văn bản gốc.

## 2. Khóa, mật khẩu: ai giữ, mất thì sao

| Bí mật | Dùng để | Người giữ, nơi giữ | Mất / lộ thì |
|---|---|---|---|
| `TAURI_SIGNING_PRIVATE_KEY` + mật khẩu | Ký bản cập nhật trong phần mềm | Tác giả. Lưu ở GitHub Secrets và một bản ngoại tuyến | **Mất**: các máy đã cài không nhận cập nhật nữa, phải cài tay bản ký bằng khóa mới (docs/20). **Lộ**: tạo khóa mới, thay `khoa-cap-nhat.pub`, phát hành, cài tay |
| `gpmb-khoa-cap-ma.json` | Cấp mã kích hoạt; ký gói chính sách | Chỉ tác giả. Không đưa vào kho | Tạo cặp khóa mới, thay khóa công khai trong `src/giay-phep-khoa.ts`, phát hành, cấp lại mã (docs/14) |
| Khóa tỉnh + mật khẩu (`.gpmbtinh`) | Giải mã dữ liệu các xã gửi lên tỉnh | Máy tỉnh | Không mở được các gói đã gửi. Tạo khóa mới, gửi khóa công khai cho xã (docs/21) |
| `MA_QUAN_TRI` (cổng Cloudflare) | Quản trị cổng tỉnh | Cán bộ tỉnh. Đặt bằng `wrangler secret put` | Đặt lại mã. Cổng không giữ khóa giải mã hồ sơ |
| Mật khẩu sao lưu, mật khẩu khôi phục | Mở tệp `.gpmb` | Quản trị đơn vị. Bản giấy niêm phong giao lãnh đạo | Quên cả hai thì **không mở được** tệp. Giữ lại mật khẩu cũ cùng các bản sao lưu cũ (docs/14) |

Không đưa khóa bí mật, mật khẩu, dữ liệu cá nhân thật vào kho mã nguồn hay vào kiểm thử.

## 3. Phát hành

1. Ghi mục `## X.Y.Z` trong `docs/nhung-thay-doi.md`.
2. Tăng phiên bản ở `apps/desktop/package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `Cargo.lock`, `package-lock.json`. Cách làm ở docs/22 §4.
3. Tạo bản sao lưu mẫu cho kiểm thử di trú: `GPMB_TAO_SAO_LUU_MAU=1 npx vitest run test/di-tru-du-lieu.test.ts`.
4. Actions → "Kiểm thử và đóng gói Windows" → Run workflow → đánh dấu "Phát hành bản cập nhật", kênh `thu-nghiem`.
5. Cho 2–3 máy dùng thử 3–5 ngày làm việc. Ổn thì vào Releases và bỏ "pre-release" (docs/20 "Phát hành theo vòng").
6. Bộ cài sạch (không ghi bản quyền, không khóa) do job `ban-sach` đóng gói, tải ở mục Artifacts.

## 4. Khôi phục khi có sự cố

| Sự cố | Cách xử lý |
|---|---|
| Bản mới lỗi | Đánh dấu lại bản đó là Pre-release. Trên máy lỗi: Cập nhật phần mềm → "Cài lại bản trước". Phát hành bản sửa với số cao hơn (docs/20) |
| Mất, hỏng dữ liệu máy | Sao lưu, khôi phục → chọn tệp `.gpmb` → Thay thế toàn bộ (phần mềm tự sao lưu dữ liệu hiện có trước) (docs/14 §3) |
| Máy chủ mạng nội bộ hỏng | Cài lại phần mềm, chép lại thư mục `may-chu\` đã sao lưu khi tắt phần mềm, rồi khôi phục `.gpmb` (docs/11, docs/14) |
| Thanh tra, kiểm toán hỏi lại số tiền phương án cũ | Phương án – phiên bản → **Kiểm tra gói tái lập…** → chọn tệp `.gpmbtl`. Phần mềm kiểm mã băm rồi tính lại từng hộ bằng bộ chính sách lưu trong gói |
| Nghi sổ chi trả bị sửa | Thẻ Chi trả của hộ hiện trạng niêm phong. "Không khớp" thì đối chiếu bản sao lưu và chứng từ gốc |

## 5. Giới hạn

- Gói tái lập và sổ chi trả dùng mã băm SHA-256, **không có chữ ký số**. Phát hiện được việc sửa ngoài phần mềm. Người hiểu kỹ thuật vẫn có thể tính lại cả chuỗi băm, nên vẫn phải đối chiếu bản sao lưu và chứng từ.
- Gói tái lập chứa dữ liệu cá nhân của các hộ. Lưu, chuyển gói theo quy định bảo vệ dữ liệu cá nhân (NĐ 13/2023/NĐ-CP).
- Đợt chi ghi trước 1.4.5 không có mã niêm phong, nên không kiểm được.
