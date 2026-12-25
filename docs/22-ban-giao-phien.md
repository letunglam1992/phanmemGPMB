# Bàn giao phiên làm việc (cập nhật 25/12/2026) — để mở phiên mới

Dán vào phiên mới: *"Đọc CLAUDE.md và docs/22-ban-giao-phien.md rồi làm tiếp trên nhánh claude/token-saving-rules-summary-g9xh6e."*

## 1. Trạng thái

- **Nhánh làm việc**: `claude/token-saving-rules-summary-g9xh6e` = `claude/great-rubin-4x4alw` (1.3.6) + các commit 1.3.7 của phiên
  28/11/2026. Nhánh mặc định trên GitHub đã là nhánh làm việc (K-7 xong).
- **Phiên bản trong kho**: 1.4.4 (22/12/2026: M6, M8 — mục 1k; phát hành qua kênh thử nghiệm). 1.4.3 (19/12/2026: KT-1…7, mục 1j; phát hành qua kênh thử nghiệm). 1.4.2 (10/12/2026: mở bản đồ nhanh hơn, thu gọn cột phải — mục 1i). 1.4.1 phát hành 10/12/2026 (N-12 cột phải Bản đồ mục gập, N-13 nhóm lớp). 1.4.0 phát hành 10/12/2026 (nhãn v1.4.0 — rà soát người mới N-01…N-13, mục 1i). 1.3.15 phát hành 08/12/2026 (Thông tin dự án chia 9 mục thu gọn; hộp tạo hồ sơ báo lớp lệch PL 21). 1.3.14 phát hành 08/12/2026. Lịch sử: 1.3.7 (5 tệp phiên bản + mục `## 1.3.7` trong `docs/nhung-thay-doi.md`). 1.3.6 không phát hành riêng —
  nội dung 1.3.6 nằm trong 1.3.7. **Đã phát hành 1.3.9 (06/12/2026)**; 1.3.8 (29/11/2026, QD-53: bỏ dùng thử, khóa hoàn toàn khi chưa kích hoạt); 1.3.7 (28/11/2026); 1.3.5 (08/11/2026). Phiên bản trong kho: 1.3.9.
- **Kiểm thử lúc bàn giao 28/11/2026 (đã chạy, đạt hết)**: `npm run typecheck`; `npm test` (core 89, gis 80, desktop 801);
  eslint `--max-warnings=0` (src, test, e2e); Playwright toàn bộ 123 kịch bản (2 luồng); `cargo test` không chạy — Rust không đổi trong phiên
  (chỉ số phiên bản trong Cargo.toml/lock).

## 1l. Phiên 25/12/2026 — S1–S5 (sau 1.4.4, chưa nâng phiên bản, chưa phát hành)
Người dùng chọn 5 mục từ đề xuất nâng cấp, bỏ mục 6 và 7. Chi tiết ở các dòng S1–S5 trong docs/09.
- **S1 rà soát bất thường** (`bat-thuong.ts`, 4 quy tắc trong Soát phương án). Không làm quy tắc "tài sản tạo lập sau thông báo thu hồi" (người dùng bỏ).
- **S2 ảnh hiện trường** (`anh-exif.ts`, `thanh-phan/HopAnh.tsx`): ảnh GPS thành ghi chú trên bản đồ, ảnh gắn từng tài sản kiểm đếm.
- **S3 gói tái lập + sổ chi niêm phong** (`goi-tai-lap.ts`, `chi-tra.ts`). Không có chữ ký số (người dùng bỏ). `thamSoDuAn` của bản chốt mới lưu thêm hạn mức đất ở, làm tròn, lựa chọn mặc định, ngày thông báo, đợt thu hồi.
- **S4 ước tính kinh phí từ bản đồ** (`uoc-tinh-kinh-phi.ts`, `man/ban-do/UocTinh.tsx`). Trường mới `DuAn.uocTinhKinhPhi` lưu các khoản người dùng nhập.
- **S5 so sánh hai bộ chính sách** (`so-sanh-bo.ts`, `thanh-phan/SoSanhBo.tsx`) và **docs/27** bàn giao vận hành.
- Kiểm thử mới: `test/bat-thuong`, `anh-exif`, `goi-tai-lap`, `uoc-tinh-kinh-phi`, `so-sanh-bo`; e2e `anh-hien-truong`, `tai-lap`, `uoc-tinh`.
- Còn mở: chưa nâng phiên bản 1.4.5; chưa có ảnh vệ tinh lịch sử. Bản 1.4.3 và 1.4.4 vẫn là Pre-release, người dùng chuyển sang chính thức bằng tay.

## 1k. Phiên 22/12/2026 — M6 bản đồ, M8 bản sạch tự đóng gói (phiên bản 1.4.4)
- **M6:**
  - Đo trên tệp thật CT 03 Chiềng Mung (tệp không đưa vào kho): nạp 3,1 s; mở lại có bản đệm 0,32 s, không có bản đệm 1,15 s; tính thu hồi 7 ms.
  - `BanDo.tsx` ghi bản đệm khi nạp tệp và khi chốt cấu hình.
  - Từ 2.000 thửa trở lên, diện tích thu hồi tính ở luồng nền (`thu-hoi-nen.ts`, `thu-hoi.worker.ts`). Trong lúc tính, tạo hồ sơ, xuất tệp, in bị khóa.
  - Kiểm thử Playwright: `ban-do-1-4-4.spec.ts`.
  - Không làm dựng theo tờ (lý do ở docs/26 KT-A5).
- **M8:**
  - Job `ban-sach` trong workflow: sau mỗi lần phát hành, tự gộp vào `claude/ban-sach`, kiểm thử, đóng gói; bộ cài ở Artifacts `gpmb-sonla-ban-sach-vX.Y.Z` (docs/26 KT-A8).
  - `e2e/ban-sach.spec.ts` trên nhánh bản sạch bỏ qua mục "Những thay đổi".
  - Chạy thật lần đầu ở lần phát hành 1.4.4.
- 1.4.3: lúc 22/12/2026 trên GitHub vẫn là Pre-release. Tác giả cần bỏ dấu Pre-release rồi bấm Update release.

## 1j. Phiên 19/12/2026 — mục kỹ thuật KT-1, 2, 4, 5, 6, 7 (sau 1.4.2, chưa nâng phiên bản, chưa phát hành)

Theo đánh giá "chuyên gia" (yêu cầu: làm mục kỹ thuật 1, 2, 4, 5, 6, 7). Quyết định, lý do: docs/26 (KT-A3…A7).
- **KT-1 lõi tính thuần**: hook `useDonGiaTheoBo` tách sang `src/du-lieu-hook.ts` (du-lieu.ts không còn nạp React);
  `test/ranh-gioi-loi-tinh.test.ts` dò đồ thị import từ `src/tinh-ho.ts` (cấm React/Tauri/kho/.tsx/DOM/IndexedDB/localStorage)
  và tính hộ mẫu trong Node. Chưa chuyển thư mục sang `packages/` (docs/26 KT-A3).
- **KT-2 bất biến tiền**: `test/bat-bien-tien.test.ts` — 150 hồ sơ sinh ngẫu nhiên có hạt giống, 8 bất biến (docs/25 §2); đổi
  thứ tự thửa không đổi cả HT_CDN (kể cả hạn mức hẹp 2.000 m²) — xác nhận K-1/QD-52 đã độc lập thứ tự.
- **KT-4 an toàn dữ liệu**: `dienTapKhoiPhuc` (`src/sao-luu.ts`) — sao lưu tự động khôi phục thử vào kho tạm trước khi ghi
  tệp, kết quả ở Cài đặt chung ("Diễn tập khôi phục", `data-dien-tap`) và nhật ký; `test/di-tru-du-lieu.test.ts` + bản sao lưu
  mẫu `test/mau-sao-luu/v1.4.2.gpmb/.json` (dữ liệu mẫu ẩn danh). **Mỗi lần phát hành**: `GPMB_TAO_SAO_LUU_MAU=1 npx vitest run
  test/di-tru-du-lieu.test.ts` (trong apps/desktop) để thêm tệp mẫu của bản mới; không xóa tệp cũ.
- **KT-5 bản đồ**: `src/man/ban-do/dem-ben.ts` — IndexedDB riêng `gpmb-dem-ban-do` lưu kết quả dựng; `napTatCa` đọc bản đệm
  theo `khoaDemBen` (phiên bản + tệp + cấu hình) trước khi đọc tệp; giữ 4 dự án; xóa bản đồ / xóa dự án thì xóa bản đệm.
  Chưa đo trên tệp thật (container mới không còn tệp tải lên) — cần đo lại khi có tệp.
- **KT-6 phát hành theo vòng**: workflow thêm lựa chọn `kenh` (on-dinh / thu-nghiem → Pre-release) và bước chép `latest.json`
  vào bản phát hành cố định `kenh-thu-nghiem`; Rust `cap_nhat_kiem_tra(kenh, quay_lai)` + `diem_cuoi` (kiểm thử
  `chon_diem_cuoi_kenh_va_quay_lai`); giao diện chọn kênh, "Cài lại bản trước" (≥ `TOI_THIEU_QUAY_LAI` = 1.4.2). Hướng dẫn: docs/20.
  **Chưa chạy thật** (cần một lần phát hành thử nghiệm trên GitHub Actions).
- **KT-7**: docs/25 (đặc tả quy tắc tính cho người nghiệp vụ), docs/26 (hồ sơ quyết định kỹ thuật).
- Kiểm thử phiên này: typecheck, eslint, `npm test` (core 89, gis 110, desktop 839), `cargo test chon_diem_cuoi…`, Playwright toàn bộ 130/130 đạt.
- Container mới cần `apt-get install libwebkit2gtk-4.1-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev` để `cargo test`.

## 1i. Phiên 08–10/12/2026 — 1.3.15, 1.4.0 (phát hành 10/12/2026, nhãn v1.4.0) và phần tiếp sau 1.4.0

- **1.3.15**: Thông tin dự án chia 9 mục gập (`KhongGianDuAn.tsx`, lớp `.muc-gon`); hộp Tạo hồ sơ báo lớp lệch PL 21 chưa xác nhận.
- **1.4.0 — rà soát cho người mới** (`docs/24-ra-soat-nguoi-moi.md`, bảng trạng thái §6): N-01 cảnh báo thửa thiếu số tờ/số thửa/chủ +
  "chỉ tạo hồ sơ thửa đủ" (`ban-do/TaoHo.tsx`); mỗi vùng GPMB ghi tờ, thửa, chủ + nút Xem; N-02 dải 5 bước trên trang Bản đồ; N-03 bỏ mã nội bộ
  QD-xx/VM-xx khỏi Excel/Word/màn hình (`src/ma-noi-bo.ts`); N-05/N-06 gợi ý mẫu QĐ phê duyệt phương án, nhãn nhóm nút xuất;
  N-07 bỏ "dự án Dự án" (`boLapDuAn` trong `van-ban/dien-mau.ts`) và căn cứ tự dẫn chiếu ở mẫu 01/T3.
- **Phát hiện khi rà**: lớp 14 trên hai tổng tuyến thật (Hát Lót 121 vùng, Cò Nòi 95 vùng) là ranh GPMB của tư vấn, không phải nhận sai (docs/24 §5).
- **1.4.1 (sau 1.4.0)**: N-12 cột phải trang Bản đồ thành mục gập (`MucBenPhai` trong `man/BanDo.tsx`: Tim tuyến, lý trình /
  Kiểm tra bản đồ / Phạm vi thu hồi / Ghi chú, điểm đo — mặc định mở Kiểm tra bản đồ, Phạm vi thu hồi, gập công cụ phụ; dải bước mở mục rồi cuộn tới); N-13 bảng lớp
  trong Cấu hình lớp chia nhóm theo vai trò (Ranh thửa, Ranh GPMB, Nhãn, Không dùng — theo cấu hình lúc mở hộp, hàng không nhảy nhóm khi tích).
- **1.4.2 (10/12/2026)**: mở trang Bản đồ nhanh hơn — `tinhDienTichThuHoi` cắt thửa chỉ với vùng chạm khung bao
  (Cò Nòi 95 vùng: 3,9 s → 0,1 s, chạy trên luồng giao diện nên trước đây đơ màn hình), `timThamChieu` chỉ quét quanh ".dgn" (~1 s → 0,17 s);
  đo trình duyệt: 4,35 s → 1,94 s. Nút thu gọn cột phải (`anPhai`, khóa `gpmb-ban-do-an-phai`). Còn lại ~1,1 s là đọc + dựng thửa ở luồng nền
  mỗi lần khởi động — hướng tiếp: lưu kết quả dựng vào IndexedDB theo khóa tệp + cấu hình (chưa làm).
- **BĐ-10 dựng lại từng phần — không cần làm thêm**: đổi cấu hình lớp dựng lại trên luồng chính dùng bộ nhớ khép ranh 1.3.13 (`nhoKhep`,
  `packages/gis/src/thua.ts`); đo tại chỗ 10/12/2026: Cò Nòi 1.276 thửa ~95 ms, Hát Lót 779 thửa ~50 ms khi đổi lớp nhãn hoặc ranh GPMB.
- **BĐ-11 (lọc màu / kiểu nét) đã làm từ 1.3.7** (`locRanhThua`, `locRanhGpmb`) — đề xuất ngày 10/12 ghi nhầm là còn mở.
- **Kiểm thử 1.4.0**: `npm test` (desktop 823), e2e 130 kịch bản (cần `PW_CHROMIUM=/opt/pw-browsers/chromium`; tắt `vite preview` cũ ở cổng 4173
  trước khi chạy vì `reuseExistingServer` sẽ dùng bản dựng cũ).

## 1h. Phiên 07/12/2026 (tiếp) — 1.3.14 (phát hành 08/12/2026, nhãn v1.3.14)

- **Dò lớp nhanh hơn** (`packages/gis/src/thua.ts`): `noiDauMut` lấy ô lưới ≥ độ dài đoạn trung bình, khóa số (Cò Nòi: 1,2 s → 48 ms);
  gán nhãn vào thửa qua lưới điểm `luoiDiem` (giữ thứ tự duyệt cũ). `goiYCauHinh` đo Node: Cò Nòi 5,3 → 3,4 s, Hát Lót 5,5 → 4,2 s;
  kết quả gợi ý + dựng thửa trên hai tệp thật trùng khớp (so băm). Còn lại: khép vùng jsts (~1,6 s Cò Nòi) và các lần thử thêm lớp ranh.
- **Kiểm thử chống chậm lại**: `packages/gis/test/hieu-nang-1-3-14.test.ts` (2.500 thửa tổng hợp < 40 s; nối đầu mút 10.000 đoạn chéo < 3 s —
  bản cũ mất ~40 s).
- **Tách tệp dài (không đổi xử lý)**: `may_chu.rs` → `may_chu/kiem_tra.rs`, `may_chu/xu_ly.rs` (`cargo test` đạt 25); `giao-dien.css` →
  `giao-dien/*.css`; kiểu ngữ cảnh → `ung-dung/kieu.ts`. Máy phiên cần `apt-get install libgtk-3-dev libwebkit2gtk-4.1-dev libsoup-3.0-dev` để chạy `cargo test`.

## 1g. Phiên 07/12/2026 (tiếp) — 1.3.13 (đã phát hành 07/12/2026, nhãn v1.3.13)

- Nạp lần đầu nhanh hơn: `khepRanhThua` (`packages/gis/src/thua.ts`) nhớ kết quả nối đầu mút + khép vùng ranh thửa theo
  (lớp ranh thửa, lọc nét, dung sai nối) — gợi ý cấu hình Cò Nòi 11 → 3,2 s (Node), kết quả gợi ý trùng khớp bản cũ trên 2 tệp
  thật; giao diện: nạp tệp → hộp nhận diện Cò Nòi 10,3 → 4,2 s, Hát Lót 6,3 → 3,0 s. Màn chờ theo bước (`BuocNap`, worker gửi
  `{buoc}`), Hủy = `AbortController` → `terminate` worker; rời tab giữa chừng cũng dừng worker.
- B4: `ghepDongTen`/`laTenToChuc` (QD-57); chữ Unicode V8 có `chieuCaoGhi` (đọc @112, chỉ dùng ghép dòng — `chieuCao` để 0 như cũ
  để không đổi cách vẽ). 2 tệp thật: không thửa nào đổi chủ.
- Gợi ý số tờ theo hồ sơ (`so-to-ho-so.ts`, QD-57). Hai tệp tổng tuyến thật không có khung tờ, chữ "Tờ số" → không đọc từ bản vẽ.
- K-3: `napDonGia()`/`useDonGiaTheoBo()`; `donGiaTheoBo(khoa, san = donGiaDaNap())` — gọi đồng bộ mà chưa nạp thì báo lỗi rõ.
- TĐ48 (6 vùng 2 nút, 18 mảnh) chưa làm: cần tệp TĐ48 thật (phiên này không có).
- Kiểm thử: typecheck, `npm test` (core 89, gis 107, desktop 817), Playwright toàn bộ 129 đạt.

## 1f. Phiên 07/12/2026 (tiếp) — 1.3.12 (đã phát hành 07/12/2026, nhãn v1.3.12, gồm cả nội dung 1.3.11)

- BĐ-24 màu nét ranh (PL 22), BĐ-25 gợi ý chia tờ tổng tuyến, BĐ-26 phiếu đối chiếu PL 21 (Word), BĐ-27 xuất/nhập mẫu cấu hình,
  BĐ-9 bề rộng tim tuyến theo đoạn lý trình (QD-56, docs/08 §13). 1.3.11 chưa phát hành (lệnh chạy workflow bị chặn quyền) —
  phát hành 1.3.12 gồm cả nội dung 1.3.11.
- Tốc độ mở bản đồ: `banDo.goiYLuu` (gợi ý chưa chốt + khóa tệp `khoaTepBanDo`) → `napTatCa` dựng thẳng, bỏ `goiYCauHinh`;
  `goiYCauHinh` nhớ kết quả `dungThua` theo cấu hình trong một lần gọi; màn chờ `ChoNapBanDo`. Đo (Playwright, bản `VITE_GPMB_E2E=1`)
  sau tải lại: Cò Nòi 12,6 → 3,5 s, Hát Lót → 2,0 s; lần nạp đầu vẫn ~10 s (nhận dạng lớp ở luồng nền).
- e2e tải tệp: đặt `localStorage["gpmb-hoi-noi-luu"] = "0"` (Chromium có `showSaveFilePicker`, hộp chọn nơi lưu treo ở chế độ ẩn).

## 1e. Phiên 07/12/2026 — 1.3.11

- BĐ-15…18 (QD-54): bản đồ tổng tuyến — nhãn ngoài thửa gán theo DT khớp, lớp chủ 16, ranh GPMB nét hở lớp 14, gán số tờ theo đoạn.
- BĐ-19…23 (QD-55, docs/08 §12): mặc định cấu hình lớp theo Phụ lục 21 TT 26/2024 (`CAU_HINH_CU` cho bản đồ cũ), thẻ "Đối chiếu
  Phụ lục 21" + xác nhận lớp lệch trước khi tạo hồ sơ, nét đo vượt ranh thu hồi (k3 Đ15), mẫu theo đơn vị tư vấn, mẫu tổng tuyến có sẵn.
- Lưu ý: cấu hình gửi qua luồng nền là bản sao — so cấu hình mặc định theo giá trị (`giong` trong `goi-y-cau-hinh.ts`).
- Phiên bản trong kho **1.3.11**. Playwright bản đồ: `PW_CHROMIUM=/opt/pw-browsers/chromium`.

## 1d. Phiên 06–07/12/2026 — 1.3.10 (chưa phát hành)

- K-3: jsts ra khỏi khối chính (2.781 → 2.166 kB) — `BanDo` nạp lười ở `KhongGianDuAn`, `HopXemThuaBanDo` lười ở `ho/Thua.tsx`,
  sơ đồ thửa trong `VanBan.tsx` và `BanDoNho` nạp `import()`; hằng, hàm nhẹ tách ra `man/ban-do/tach-thua.ts`, `tim-thua.ts`.
- K-4: `KhungVe.tsx` 1.019 → 505 dòng (`khung-ve-chung.ts`, `ve-ban-do.ts`); `TongHopTinh.tsx` 957 → 40 dòng (`man/tong-hop-tinh/`).
- K-7 bước 1: đã gộp 3 commit nhánh mặc định (CLAUDE.md "Tiết kiệm token" — đã cập nhật số liệu; `.claude/settings.json` chặn đọc
  `Cargo.lock`, `package-lock.json` → đổi phiên bản dùng `npm install --package-lock-only` và `cargo update -p gpmb-sonla --offline`).
- Phiên bản trong kho **1.3.10**. docs/22 §3 viết lại; docs/23 K-3, K-4, K-7 cập nhật. Bộ slide tập huấn cán bộ xã (Artifact, ngoài kho).

## 1c. Phiên 05/12/2026 — đã làm (1.3.9, đã phát hành 06/12/2026)

- Phiên bản trong kho **1.3.9** (5 tệp + mục `## 1.3.9` trong `docs/nhung-thay-doi.md`).
- Phiếu yêu cầu cấp mã trên màn khóa (`src/yeu-cau-ma.ts`, `GiayPhep.tsx`); công cụ cấp mã: dán phiếu tự điền, sổ có liên hệ,
  lọc sắp hết hạn, **gia hạn hàng loạt** (`tools/giay-phep/cap-ma.html`).
- Lịch nghỉ 2027 theo bài Cổng TTĐT Chính phủ 04/12/2026 (`src/lich-thong-bao.ts`, nút ở thẻ Lịch ngày nghỉ). Thêm năm mới: bổ
  sung một phần tử `CAC_BO_LICH` có nguồn, lưu ý. 27/7 chưa có lịch nghỉ trong nguồn.
- K-4: `tinh-ho.ts`, `xuat-excel.ts` tách thư mục cùng tên (tệp gốc `export *`). K-3: `dienMau` **async** (mọi nơi gọi phải `await`).
- BĐ-9: `ranhTuTimTuyen` (gis) + hộp "Từ tim tuyến + bề rộng…"; `RanhNhap.nguon` thêm `TIM_TUYEN`, trường `timTuyen`.
- Kiểm thử: xem mục kiểm thử cuối phiên trong lời nhắn commit/bàn giao; e2e mới `ban-1-3-9.spec.ts`.

## 1b. Phiên 28/11/2026 — đã làm (1.3.7)

- **Văn bản mới** (chép từ bản quét, cần đối chiếu bản gốc): `policy/nguon/nq254-2025-thao-go-luat-dat-dai.md`,
  `nd49-2026-huong-dan-nq254.md`; đưa vào kho tra cứu (`tools/tri-thuc/tao-kho.mjs`). QĐ 32/2025: 786 đơn giá khớp bản PDF.
- **QD-51 (người dùng đồng ý)**: thời hạn NQ 254 — thông báo 60/120 ngày, niêm yết 10 ngày, đối thoại 30 ngày, theo ngày của việc
  (≥ 01/01/2026); thông báo **ban hành lại** không áp thời gian (`src/nq254.ts`). VM-43.
- **QD-52 (người dùng quyết định)**: hạn mức chuyển đổi nghề vượt → phân bổ theo tỷ lệ diện tích (`phanBoHanMucCdn`).
- docs/23: K-1, K-2, K-3 (một phần), K-6, K-8, K-9, M-1…M-5, BĐ-11…BĐ-14 — trạng thái ghi ở từng dòng docs/23 và docs/09.
- Lịch nghỉ TB 338/TB-UBND (24/11/2026; Tết 04–10/02/2027; Quốc khánh 02–05/9/2027): chỉ có kiểm thử
  (`test/lich-tb338.test.ts`) — danh mục ngày nghỉ do cán bộ nhập ở Cài đặt.
- Playwright: `PW_CHROMIUM=/opt/pw-browsers/chromium` trên máy phiên (bản Chromium kèm Playwright không có sẵn);
  CI chạy 2 luồng (`playwright.config.ts`).

## 1a. Phiên 11/11/2026 — đã làm (1.3.6)

| Việc | Tệp chính | Kiểm thử |
|---|---|---|
| Mục 3.3 cũ: tên xã của mẫu Excel chuẩn hóa theo `danh-muc-xa.json` (bỏ "xã/phường/UBND", gọn dấu cách, hoa thường, NFC/NFD, không dấu; khớp nhiều tên thì giữ nguyên). Khóa mẫu `excel-phuong-an@<tên chuẩn>`; vẫn đọc khóa cũ 1.3.5; lưu lại thì xóa khóa cũ | `src/ten-xa.ts`, `thanh-phan/MauExcel.tsx` | `test/ten-xa.test.ts` 4 |
| Mục 3.2 cũ (một phần): tiêu đề gộp nhiều tầng — ô gộp dọc chứa chữ được thấy ở dòng tiêu đề dưới (`maTran`) | `src/mau-excel-nhan-dien.ts` | `test/mau-excel-bo-cuc-kho.test.ts` |
| Khối A/B có tiêu đề lặp: phát hiện **lỗi ExcelJS 4.4.0** `spliceRows(tu, so, …)` để sót/không xóa dòng khi số dòng xóa > số dòng chèn + số dòng phía dưới → hàm `spliceDong` (xóa từng dòng rồi chèn) dùng cho cả nhận diện lẫn **điền mẫu** (`mau-excel.ts`: vùng lặp 3 dòng mẫu, 0–1 dòng dữ liệu từng để sót `{{#…}}`) | `src/mau-excel.ts`, `src/mau-excel-nhan-dien.ts` | như trên (đã xác nhận ca kiểm thử hỏng với mã cũ) |
| Nhiều bảng trên một trang: bảng phía dưới dòng tổng cuối được **báo trong mô tả** ("giữ nguyên, không điền") — chưa tự điền | `src/mau-excel-nhan-dien.ts` `bangKhacSau` | như trên |

| **VM-42 → QD-49** (người dùng quyết định 11/11): hạn mức chuyển đổi nghề **cộng dồn theo hộ** (riêng từng nhóm loại đất, dùng dần theo thứ tự thửa); đất NN ở phường áp **Điều 7 PL I** | `packages/core/src/ho-tro.ts`, `tinh-ho.ts` | `test/han-muc-cdn-cong-don.test.ts` 3 |

| **Bản đồ Đợt 1 + Đợt 2** (12/11, người dùng yêu cầu, kèm 4 tệp trích đo thật — chỉ đọc trong thư mục tạm, KHÔNG đưa vào kho): chấm lớp ranh theo nút, giữ thửa nhỏ có nút, nút đủ trường, DT ghi ở khung → ranh GPMB / phạm vi, số tờ gợi ý, dò lớp tổng quát, ranh tuyến khép hai đầu; trình nhập từng bước, thẻ Rà lỗi, mẫu cấu hình, luồng nền (QD-50) | `packages/gis/src/{goi-y-cau-hinh,thua,khung-to}.ts`, `man/ban-do/{NhanDien,RaLoi,phan-tich-nen}.tsx/ts`, `phan-tich.worker.ts` | `packages/gis/test/nhan-dien-1-3-6.test.ts` 14; Playwright `ban-do-nhan-dien.spec.ts` |

Đánh giá toàn diện 12/11: `docs/23-danh-gia-1-3-6.md` (thay `docs/17`). Kết quả trên 4 tệp thật: `docs/08` §10.

Kết quả kiểm thử cuối phiên: xem mục 1 (đã cập nhật số liệu).

## 2. Nội dung 1.3.5 (các commit 6548b5a → 8023e44)

| Việc | Quyết định | Tệp chính |
|---|---|---|
| Hạn mức theo Phụ lục I QĐ 106/2025: đất NN theo nhóm loại đất (Điều 7), vị trí đất ở (Điều 3–6) | QD-46, VM-42 | `packages/core/src/han-muc.ts`, `tinh-ho.ts` `hanMucNNDuAn`, `TongQuan.tsx` FormDuAn |
| Số tờ nhập một lần cho tệp bản đồ (ưu tiên hơn số tờ đọc theo lớp); nhãn kép ba lớp; điền số tờ cho các thửa trống | QD-47 | `packages/gis/src/thua.ts`, `goi-y-cau-hinh.ts`, `so-to.ts`, `DienSoTo.tsx` |
| Chọn nơi lưu tệp tải xuống (hỏi mỗi lần / lưu thẳng vào thư mục) | — | `tai-xuong.ts`, `NoiLuu.tsx`, Rust `chon_thu_muc_luu` |
| Mẫu Excel phương án riêng theo xã: nhập tệp sẵn có, tự nhận diện bố cục | QD-48 | `mau-excel-nhan-dien.ts`, `thanh-phan/MauExcel.tsx` |

## 3. Việc còn mở (cập nhật 10/12/2026)

1. **K-7 — xong**: 3 commit của nhánh cũ `claude/gallant-shannon-g30812` đã gộp (commit `5b8ebd4`, 06/12/2026); nhánh mặc
   định trên GitHub đã là `claude/token-saving-rules-summary-g9xh6e` (kiểm 07/12/2026). Giữ nhánh cũ làm lịch sử.
2. **K-3 phần còn lại**: khối chính 1,68 MB (1.3.13) chủ yếu là mã các màn hình + React, decimal.js, pizzip — tách tiếp
   theo màn (Văn bản, Nhập Excel) nếu cần. K-4 xong (1.3.10); tệp dài còn lại: `may_chu.rs`, `giao-dien.css`, `ung-dung.tsx`.
3. **Cần người dùng cung cấp**: tệp Excel phương án thật của xã (K-5; bảng thứ hai trên cùng trang mới chỉ báo, chưa điền);
   tệp bản đồ để thử mở GeoJSON/DXF xuất ra bằng QGIS/MicroStation (chỉ đọc ở thư mục tạm); bảng quy đổi mã loại đất cũ (BĐ-5);
   2–3 tệp bản đồ thật đang nhận sai.
4. **Bản đồ còn**: TĐ48 thật còn 6 vùng chứa 2 nút + 18 mảnh (docs/08 §10) — cần tệp TĐ48 thật (phiên 10/12 không có). (Tim tuyến: bề rộng theo đoạn lý trình
   đã làm ở 1.3.12 — `ranhTuTimTuyenTheoDoan`.)
5. **Đề xuất cho 1.4.0** (06/12/2026, chờ tác giả chọn): chuẩn bị Luật Đất đai sửa đổi 47/2026/QH16 (hiệu lực 01/7/2027 —
   nguyên văn, bảng so sánh, chọn bộ quy định theo ngày, khoản 4 Điều 110 chuyển tiếp, giá đất cũ đến 31/12/2027); theo dõi
   người sử dụng đất đã chết (XXI.1, 9, 10 Sổ tay); ràng buộc kê biên/thế chấp/tranh chấp/chưa sang tên chặn chi trả
   (XXI.6, 7, 11); phiếu kiểm đếm in sẵn theo tiêu chí bảng đơn giá; danh mục giấy tờ còn thiếu theo hộ.
6. **Sau 1.4.0** (10/12/2026): lịch nghỉ 2027 (chờ thông báo chính thức); Luật Đất đai sửa đổi 47/2026/QH16 (mục 5); rà soát người mới
   đợt 2 (chi trả, khiếu nại, báo cáo tổng hợp, gửi tỉnh, chạy thử bản .exe trên Windows); N-12 phần "bảng lớp bản đồ thu nhỏ" (docs/24 §6).

## 4. Quy ước cần nhớ (bổ sung cho CLAUDE.md)

- **Đổi phiên bản**:
  - sửa `apps/desktop/package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`;
  - `Cargo.lock`: `cd apps/desktop/src-tauri && cargo update -p gpmb-sonla --offline` (`.claude/settings.json` chặn đọc trực tiếp tệp khóa);
  - `package-lock.json` gốc: `npm install --package-lock-only --ignore-scripts`.
- **Phát hành**:
  - `docs/nhung-thay-doi.md` phải có mục `## X.Y.Z`;
  - chạy workflow `build-windows.yml` trên nhánh với input `phat_hanh=true`;
  - sau khoảng 35 phút kiểm tra `latest.json`.
- Sửa docs/03, 05, 06, 13 → chạy `node tools/tri-thuc/tao-kho.mjs`.
- **Playwright**:
  - `cd apps/desktop && npx vite build && npx vite preview --port 4173`;
  - chạy với `PW_CHROMIUM=/opt/pw-browsers/chromium npx playwright test --trace off`.
- `cargo test` cần thư viện GTK/WebKit: `apt install libgtk-3-dev libwebkit2gtk-4.1-dev …`.
- Job giao diện của CI ghim `ubuntu-24.04`, vì `ubuntu-latest` = 26.04 bị lỗi.
- Tệp bản đồ thật của người dùng chỉ đọc trong thư mục tạm, không đưa vào kho.
