# Những thay đổi

Mỗi phiên bản một mục `## X.Y.Z`. Khi phát hành, quy trình đóng gói lấy các mục gần nhất làm ghi chú phát hành
(`tools/ghi-chu-phat-hanh.mjs`) — thiếu mục của phiên bản đang phát hành thì dừng, không phát hành. Phần mềm hiện các mục
mới hơn bản đang dùng khi có bản cập nhật.

## 1.4.5

- Soát phương án: thêm cảnh báo số liệu bất thường. Mật độ cây/ha hoặc giá trị tài sản trên mỗi m² thu hồi cao hơn hẳn các hộ
  khác trong dự án; thửa đã có trong dự án khác; loại đất trong hồ sơ khác loại đất trên bản đồ. Đây là ngưỡng thống kê để rà
  lại, không phải quy định.
- Ảnh hiện trường: ảnh chụp bằng điện thoại có định vị tự đặt lên bản đồ đúng thửa (nút "+ Ảnh có tọa độ" ở mục Ghi chú).
  Ở thẻ Kiểm đếm, mỗi tài sản gắn được ảnh riêng, hiện giờ chụp và tọa độ.
- Phương án: nút "Gói tái lập" xuất bản phương án kèm nguyên văn bộ chính sách đã dùng, để nhiều năm sau vẫn tính lại được.
  "Kiểm tra gói tái lập…" tính lại từng hộ và so với số đã chốt.
- Chi trả: các đợt chi mới được niêm phong nối tiếp nhau. Đợt chi bị sửa, xóa hay chèn ngoài phần mềm thì thẻ Chi trả báo
  không khớp.
- Bản đồ: "Ước tính kinh phí…" (mục Phạm vi thu hồi) tính tiền bồi thường về đất theo bảng giá đất, xã, loại đất trên bản đồ.
  Đất ở chỉ nêu khoảng giá. Tài sản, hỗ trợ do cán bộ nhập kèm căn cứ. So sánh được các phương án tuyến (từng ranh) và xuất
  Excel.
- Gói chính sách: "So sánh hai bộ…" liệt kê tham số, đơn giá, giá đất bổ sung, bãi bỏ hay thay đổi giữa hai bộ, xuất Excel.

## 1.4.4

- Bản đồ: lần mở đầu tiên sau khi nạp tệp hoặc chốt cấu hình lớp đã nhanh (bản đồ tuyến khoảng 570 thửa: mở lại còn khoảng
  0,3 giây). Tuyến rất dài (từ 2.000 thửa) tính diện tích thu hồi ở luồng nền, màn hình không đứng khi chọn vùng; trong lúc
  tính, mục Phạm vi thu hồi ghi "đang tính…" và tạm khóa Tạo hồ sơ, xuất GeoJSON/DXF, in bản đồ để không dùng số cũ.

## 1.4.3

- Bản phát hành đầu tiên qua kênh thử nghiệm.
- Cập nhật phần mềm: chọn kênh Ổn định (mặc định) hoặc Thử nghiệm (nhận bản mới sớm hơn). Bản mới bị lỗi thì cài lại được bản
  trước, từ 1.4.2 trở lên. Phần mềm vẫn kiểm chữ ký số và sao lưu trước khi cài.
- Tự động sao lưu: sau mỗi lần sao lưu, phần mềm khôi phục thử bản vừa tạo (không đụng dữ liệu đang dùng) để chắc chắn bản sao
  lưu khôi phục được. Kết quả hiện ở Cài đặt chung, dòng "Diễn tập khôi phục".
- Bản đồ: mở lại bản đồ đã dựng nhanh hơn. Phần mềm lưu kết quả dựng trên máy, không đọc và dựng lại tệp khi tệp và cấu hình
  không đổi.
- Kiểm tra tự động chặt hơn cho phần tính tiền, với hàng trăm hồ sơ sinh ngẫu nhiên. Bản sao lưu của các phiên bản trước phải
  khôi phục được và cho ra đúng số tiền cũ.

## 1.4.2

- Mở trang Bản đồ nhanh hơn với bản đồ tổng tuyến: tính diện tích thu hồi chỉ cắt mỗi thửa với các vùng ranh nằm cạnh thửa
  (tổng tuyến 1.276 thửa, 95 vùng: từ khoảng 4 giây xuống khoảng 2 giây, màn hình không còn bị đứng khi tính); kết quả diện tích
  không đổi. Thời gian tăng theo độ dài tuyến, không tăng vọt khi tuyến dài.
- Bản đồ: nút ▸ thu gọn cả cột bên phải để bản đồ rộng hết khung (nhớ theo máy); bấm "◂ Bảng thông tin" hoặc một bước trên
  dải 5 bước để mở lại.

## 1.4.1

- Bản đồ: cột bên phải chia mục thu gọn — "Kiểm tra bản đồ", "Phạm vi thu hồi" mở sẵn; "Tim tuyến, lý trình" và "Ghi chú,
  điểm đo, kết quả đo" thu gọn, bấm để mở. Bấm bước trên dải 5 bước tự mở đúng mục.
- Cấu hình lớp: bảng lớp chia nhóm Ranh thửa, Ranh GPMB, Nhãn, Không dùng.

## 1.4.0

- Dễ dùng hơn cho người mới (rà soát docs/24, N-01…N-13).
- Bản đồ: dải 5 bước (nạp tờ → chốt cấu hình lớp → đối chiếu Phụ lục 21 → chọn phạm vi thu hồi → tạo hồ sơ), bấm để mở đúng chỗ;
  ghi chú nhận dạng lớp thu gọn một dòng; nhãn "khổ", "phạm vi" cho ô in PDF.
- Phạm vi thu hồi: mỗi vùng ghi tờ, thửa, chủ của thửa chứa vùng, nút "Xem"; chọn tất cả hơn 20 vùng phải xác nhận.
- Tạo hồ sơ từ bản đồ: báo số thửa thiếu số tờ/số thửa, chưa rõ chủ (thường gặp ở tổng tuyến) kèm cách bổ sung; có thể
  chỉ tạo hồ sơ cho thửa đã đủ thông tin.
- Biểu Excel, bảng tính giải trình (Word, PDF), mẫu văn bản: không còn mã nội bộ (QD-xx, VM-xx, docs/…) trong cột căn cứ,
  ghi chú — chỉ giữ căn cứ pháp lý.
- Quyết định phê duyệt phương án: khi chọn mẫu 14, T26, R5 hoặc T5 hiện hướng dẫn mẫu nào dùng khi nào; báo hộ chưa chốt
  phương án, nút "Đi tới Chốt phương án".
- Văn bản: "Dữ liệu tự điền" hiện tên thường; bỏ chữ "dự án" lặp khi tên dự án bắt đầu bằng "Dự án"; Thông báo thu hồi đất
  không tự dẫn chính nó làm căn cứ.
- Thẻ Tính toán: nút xuất chia nhóm "Phương án chi tiết" và "Phiếu cho hộ dân"; chú giải trạng thái có giải thích.
- Hộp "Dự án mới" chỉ hiện thông tin chung (định mức, cách tính điền sau); nút bị khóa ghi lý do; màn rộng từ 1381 px hiện
  tên bước của hồ sơ hộ.

## 1.3.15

- Trang "Thông tin dự án" chia thành 9 mục thu gọn (thông tin chung; giá gạo, hạn mức đất; hệ số giá đất, làm tròn; thưởng bàn
  giao; bộ chính sách; đợt thu hồi; liên xã; mẫu mã hồ sơ; thông tin dùng chung cho văn bản) — bấm tên mục mới mở; mỗi mục có
  dòng tóm tắt, nhãn đỏ khi cần xem lại; nút "Mở tất cả", "Thu gọn tất cả"; phần mềm nhớ mục đang mở.
- Hộp "Tạo hồ sơ từ các thửa thu hồi": khi còn lớp lệch Phụ lục 21 chưa xác nhận, hộp báo rõ lý do và cách xử lý (trước đây
  nút "Tạo" chỉ bị khóa, không giải thích).

## 1.3.14

- Nhận dạng lớp khi nạp bản đồ tổng tuyến nhanh hơn thêm khoảng 25–35% (tệp ~1.300 thửa: dò lớp từ khoảng 5 giây còn 3,5–4 giây);
  kết quả nhận dạng, dựng thửa không đổi.
- Kiểm thử tự động chống chậm lại trên bản vẽ 2.500 thửa.
- Sắp xếp lại mã nguồn (máy chủ mạng nội bộ, giao diện) cho dễ bảo trì — không đổi chức năng.

## 1.3.13

- Nạp bản đồ lớn lần đầu nhanh hơn khoảng 2–3 lần (tệp tổng tuyến ~1.300 thửa: từ khoảng 10 giây còn khoảng 4 giây); màn chờ
  hiện từng bước (đọc tệp, nhận dạng lớp, dựng thửa) và có nút "Hủy nạp tệp" — bản đồ đang có của dự án giữ nguyên.
- Tên tổ chức viết thành hai, ba dòng trên bản đồ (vd. "Công ty TNHH…" / "Xây dựng…") được ghép thành một chủ sử dụng, không còn
  bị hiểu là hai người; hai họ tên riêng (vợ chồng) vẫn giữ là hai người.
- Thẻ "Gợi ý chia tờ": cột "Theo hồ sơ" gợi ý số tờ cho từng đoạn theo các thửa trùng số thửa và diện tích với hồ sơ hộ đã nhập;
  nút "Điền số tờ theo hồ sơ" — cán bộ kiểm tra rồi gán.
- Mở phần mềm nhẹ hơn: bảng đơn giá có sẵn và lịch sử thay đổi chỉ nạp khi dùng.

## 1.3.12

- Bản đồ: nét ranh thửa màu đỏ (ranh theo giấy tờ, quy hoạch, chỉnh lý — Phụ lục 22 Thông tư 26/2024) được đánh dấu ở thửa và
  thống kê ở thẻ "Đối chiếu Phụ lục 21"; xuất phiếu đối chiếu ra Word để lưu hồ sơ kiểm tra bản đồ.
- Bản đồ tổng tuyến: thẻ "Gợi ý chia tờ" chia các thửa thành đoạn (mỗi đoạn một tờ, không lặp số thửa) — nhập số tờ, gán một lần.
- Thẻ "Mẫu cấu hình bản đồ": xem, xuất, nhập (.json), xóa mẫu theo đơn vị tư vấn.
- Ranh GPMB từ tim tuyến: bề rộng mỗi bên thay đổi theo đoạn lý trình.
- Bản đồ lớn mở nhanh hơn: cấu hình gợi ý được lưu cùng dự án, lần mở sau không nhận dạng lại (tệp tổng tuyến ~1.300 thửa:
  từ khoảng 12 giây còn khoảng 3 giây); trong lúc đọc bản đồ có màn chờ đếm giây, không còn khung trống.

## 1.3.11

- Bản đồ GPMB tổng tuyến: nhãn số thửa / diện tích đặt ngoài thửa được gán cho thửa có diện tích khớp (cờ "Nhãn ngoài thửa"
  để cán bộ xác nhận); tự nhận lớp tên chủ sử dụng và lớp ranh GPMB vẽ bằng nét hở khi lớp mặc định trống.
- Cảnh báo số thửa lặp (bản đồ ghép nhiều tờ không ghi số tờ); quét khung các thửa của một tờ rồi bấm "Gán số tờ".
- Nhận dạng lớp bản đồ mặc định theo Phụ lục 21 Thông tư 26/2024 (bản đồ đã nạp trước giữ nguyên); thẻ "Đối chiếu Phụ lục 21"
  — lớp lệch chuẩn cần xác nhận là quy ước của đơn vị đo đạc trước khi tạo hồ sơ.
- Nhận nét đo vượt ranh thu hồi (khoản 3 Điều 15), ô tỷ lệ bản đồ; thửa đo không trọn có cờ riêng thay cảnh báo lệch diện tích.
- Mẫu cấu hình lưu kèm đơn vị tư vấn đo đạc; có sẵn mẫu bản đồ tổng tuyến.

## 1.3.10

- Mở phần mềm nhanh hơn: thư viện hình học của bản đồ chỉ nạp khi mở thẻ Bản đồ, xem thửa trên bản đồ hoặc kèm sơ đồ thửa vào
  văn bản (khối nạp lúc mở giảm khoảng 615 KB).
- Sắp xếp lại mã màn Bản đồ và Gửi tỉnh / Tổng hợp tỉnh thành các phần nhỏ — chức năng, kết quả không đổi.

## 1.3.9

- **Phiếu yêu cầu cấp mã**: màn kích hoạt có nút "Tạo phiếu yêu cầu cấp mã…" — điền đơn vị, người liên hệ, điện thoại, số dự án
  đề nghị; phần mềm tạo đoạn chữ kèm mã cài đặt để chép gửi tác giả qua Zalo/email (hoặc lưu tệp .txt), tránh đọc nhầm mã.
- **Lịch nghỉ 2027**: Cài đặt chung → Lịch ngày nghỉ, chọn năm 2027 → nút "Nạp lịch nghỉ theo thông báo năm 2027" thêm các ngày nghỉ
  lễ, Tết 2027 theo lịch công bố trên Cổng TTĐT Chính phủ (Tết 04–10/02, Giỗ Tổ 16/4, 30/4, nghỉ bù 03/5, Quốc khánh 02–03/9,
  Ngày Văn hóa Việt Nam 24/11). Ngày đã nhập không bị ghi đè; cán bộ đối chiếu thông báo của tỉnh rồi tự đánh dấu "đã nhập đủ".
  Lịch nghỉ ngày 27/7 chưa có trong nguồn — nhập tay khi có thông báo.
- **Ranh GPMB từ tim tuyến** (Bản đồ → Phạm vi thu hồi → Cách 3 → "Từ tim tuyến + bề rộng…"): nạp bảng tọa độ tim tuyến, nhập bề
  rộng bên trái, bên phải theo hồ sơ thiết kế (bắt buộc ghi căn cứ) → phần mềm dựng ranh, tính DT thu hồi từng thửa.
- Mở phần mềm nhẹ hơn: bộ điền mẫu Word chỉ nạp khi tạo văn bản lần đầu. Sắp xếp lại mã tính toán, xuất Excel (kết quả không đổi).

## 1.3.8

- **Bắt buộc mã kích hoạt**: từ bản này không còn chế độ dùng thử. Máy chưa có mã kích hoạt hợp lệ (chưa kích hoạt, mã hết hạn,
  mã cấp cho máy khác) sẽ **không vào được phần mềm** — chỉ hiện màn nhập mã kích hoạt, **mã cài đặt** của máy, số điện thoại liên
  hệ tác giả và nút **sao lưu dữ liệu**. Liên hệ tác giả Lê Tùng Lâm (0987559092), gửi mã cài đặt để được cấp mã. Dữ liệu đã có
  trên máy giữ nguyên; nhập mã xong dùng tiếp bình thường.
- Máy đã kích hoạt bằng mã hợp lệ: không ảnh hưởng, dùng tiếp như trước.

## 1.3.7

- **Thời hạn theo Nghị quyết 254/2025/QH15** (hiệu lực 01/01/2026): thông báo thu hồi đất chậm nhất **60 ngày** (đất nông nghiệp) /
  **120 ngày** (đất phi nông nghiệp) trước quyết định thu hồi; niêm yết phương án **10 ngày**; đối thoại **không quá 30 ngày** kể từ
  ngày lấy ý kiến. Việc có ngày trước 01/01/2026 vẫn theo Luật Đất đai (90/180, 30, 60 ngày). Có trích nguyên văn NQ 254, NĐ 49/2026
  để tra cứu. Thông báo **ban hành lại** (thông báo cũ hết hiệu lực) đánh dấu ở Thông tin dự án / Đợt thu hồi thì không áp thời gian chờ.
- **Kế hoạch vốn** (Dự án → Chi trả, kinh phí): nhập vốn giao theo năm kèm số, ngày quyết định; so với phương án đã duyệt, kinh phí tổ
  chức thực hiện và số đã giải ngân; cảnh báo vượt vốn.
- **Lựa chọn mặc định** cho các điểm văn bản chưa rõ (VM-17, VM-39, VM-40): đặt một lần ở Cài đặt chung, áp cho dự án mới, hộ vẫn
  chọn riêng được.
- **Bản đồ**: xuất phần thửa thu hồi ra **GeoJSON / DXF** để gửi đơn vị đo đạc; **sơ đồ thửa** của hộ (tải PNG hoặc kèm cuối văn bản
  Word của hộ — sơ đồ minh họa, không phải trích lục).
- **Phiếu thông tin cho hộ dân** (một trang) ở màn Tính toán của hộ; **Xuất Excel** bảng chênh lệch hai bản phương án.
- **Tổng quan**: bảng vướng mắc của các hộ chưa bàn giao theo nhóm nguyên nhân, số ngày tồn; khi ghi vướng mắc chọn nhóm nguyên nhân.
- Mở phần mềm nhanh hơn: các màn ít dùng chỉ nạp khi mở lần đầu.
- **Kiểm đếm hiện trường bằng Excel**: Nhập hồ sơ từ Excel → **Mẫu kiểm đếm hiện trường** (điền sẵn hộ, thửa thu hồi); ghi tên ảnh
  chụp ở cột “Ảnh”, khi nhập chọn kèm các tệp ảnh để gắn vào hồ sơ.
- Xuất Excel kế hoạch vốn và bảng vướng mắc; phiếu cho hộ dân có bản Word; cảnh báo vượt vốn hiện trên chuông thông báo.
- Thông tin dự án: nút **Áp bộ lựa chọn của đơn vị** cho dự án tạo trước bản này.
- Bản đồ: cấu hình lớp lọc thêm theo **màu / kiểu nét** cho bản đồ vẽ nhiều loại đường chung một lớp.
- **Hỗ trợ đào tạo, chuyển đổi nghề** (QD-52): khi tổng diện tích các thửa cùng nhóm đất của hộ vượt hạn mức, hạn mức được chia cho
  các thửa **theo tỷ lệ diện tích** (trước đây dùng dần theo thứ tự thửa) — đổi thứ tự thửa không còn làm đổi số tiền.

## 1.3.6

- **Bản đồ — nhập và nhận diện tốt hơn hẳn** (thử trên 4 tệp trích đo thật): bản trích đo gCadas dựng đủ thửa (vd. 594/594,
  205/205, 56/56 thửa — trước đây thiếu thửa nhỏ, thiếu cạnh nằm ở lớp khác, hoặc ra mảnh vụn); đọc đủ **diện tích, người đồng sử
  dụng, địa chỉ, ghi chú** trong nút thuộc tính; tự gợi ý **số tờ** từ số hiệu mảnh ("TĐ111-2026"); tự tìm **ranh GPMB** khớp
  "Diện tích trong phạm vi GPMB" ghi ở khung tờ, hoặc các thửa còn lại khi bản đồ tô thửa ngoài phạm vi; bản đồ DXF đặt tên lớp
  tùy ý cũng tự dò được lớp; ranh tuyến hai nét mép được khép hai đầu.
- **Trình nhập bản đồ từng bước** ngay sau khi nạp: 1. Thửa đất → 2. Nút, nhãn thửa (đổi được dòng nào là trường nào) → 3. Ranh
  GPMB → 4. Số tờ, chốt; lưu cấu hình thành **mẫu của đơn vị** để lần sau tự dùng. Đọc bản đồ chạy nền, không đứng màn hình.
- **Thẻ "Rà lỗi nhận diện"**: thửa theo từng loại cờ (bấm để phóng tới), chỗ hở trên ranh thửa (vòng đỏ), lọc chỉ thửa trong phạm
  vi thu hồi. **Kiểm tra bản đồ** đối chiếu tổng diện tích thu hồi đã chọn với số ghi ở khung tờ.
- Tạo hồ sơ từ bản đồ điền **địa chỉ** và ghi người đồng sử dụng, ghi chú trên bản đồ vào ghi chú thửa.
- **Hỗ trợ đào tạo, chuyển đổi nghề — hạn mức cộng dồn theo hộ** (QD-49): diện tích tính hỗ trợ của các thửa cùng nhóm loại đất
  (cây hằng năm, NTS / cây lâu năm / rừng) của một hộ cộng lại không vượt hạn mức của nhóm đó theo Điều 7 Phụ lục I QĐ 106/2025
  (ở phường cũng theo Điều 7). Hạn mức dùng dần theo thứ tự thửa trong hồ sơ; thửa vượt hiện rõ phần đã dùng, phần còn lại, phần
  không tính. Trước đây mỗi thửa so riêng với hạn mức — hộ có nhiều thửa nhỏ có thể được tính quá hạn mức.
- **Mẫu Excel theo xã, phường — tên xã ghi lệch vẫn nhận đúng mẫu**: "Chiềng Mung", "xã Chiềng Mung", "UBND xã Chiềng Mung", thừa
  dấu cách, khác chữ hoa, gõ không dấu… đều hiểu là "Xã Chiềng Mung" theo danh mục xã, phường của tỉnh. Mẫu đã lưu ở bản 1.3.5
  vẫn dùng được.
- **Nhận diện tệp phương án sẵn có của xã**: nhận đủ cột khi tiêu đề bảng gộp nhiều tầng (STT, Nội dung gộp dọc; "Giá trị bồi
  thường" gộp ngang trên Đơn giá, Thành tiền); bảng chia khối A/B có dòng tiêu đề lặp lại và dòng Cộng A, Cộng B không còn sót
  dòng cũ; trang có thêm bảng thứ hai phía dưới dòng tổng thì mô tả nhận diện báo rõ (phần đó giữ nguyên, không điền).
- **Sửa lỗi xuất Excel theo mẫu**: vùng lặp có nhiều dòng mẫu (dòng phần, nhóm, chính) mà dữ liệu ít dòng hơn (hoặc không có)
  có thể để sót dòng mẫu `{{#…}}` ở cuối trang — đã sửa.

## 1.3.5

- **Mẫu Excel phương án riêng của từng xã, phường**: Hồ sơ dự án → Thêm → Biểu mẫu Excel… → *Mẫu theo xã, phường*: chọn xã rồi
  **nhập tệp phương án sẵn có của xã** (không cần sửa, không cần trường {{…}}) — phần mềm tự nhận bảng chi tiết của hộ (cột Đơn giá,
  Thành tiền), bảng tổng hợp (cột Họ và tên, số tiền), dòng Tổng cộng, Làm tròn, ô Họ và tên, Địa chỉ…, giữ nguyên tiêu đề, phông
  chữ, khung, chữ ký của xã. Khi xuất Excel, dự án ở xã nào tự dùng mẫu của xã đó; xã chưa có mẫu dùng mẫu chung của đơn vị.
- **Thông tin dự án — hạn mức đất nông nghiệp theo loại đất**: ba ô theo khoản 1 Điều 7 Phụ lục I QĐ 106/2025 (cây hằng năm,
  nuôi trồng thủy sản; cây lâu năm; rừng sản xuất là rừng trồng, rừng phòng hộ) kèm căn cứ, nút **Điền theo Điều 7 Phụ lục I**
  theo xã/phường của dự án. Hỗ trợ chuyển đổi nghề, đất không có giấy tờ, nông lâm trường, chênh lệch giá đất tự lấy hạn mức
  theo loại đất của từng thửa. Ô hạn mức cũ giữ làm "loại đất khác / hạn mức chung".
- **Vị trí đất ở để tính hạn mức**: chọn một lần cho dự án (trung tâm xã, giáp quốc lộ, đường tỉnh / chỉ giáp đường xã / vị trí
  còn lại; ở phường: giáp quốc lộ, đường tỉnh, đường từ 13 m / còn lại) → phần mềm hiện và áp hạn mức công nhận đất ở theo Điều 3
  hoặc Điều 4 (theo thời điểm sử dụng của thửa) và hạn mức giao đất ở theo Điều 5 (xã) hoặc Điều 6 (phường).
- **Bản đồ — số tờ**: ô **Số tờ bản đồ của tệp** có ngay trong "Cấu hình lớp" (và hộp sau khi nạp, Tờ bản đồ); số tờ ghi ở khung tờ
  (vd. TĐ 52-2025, có dấu cách) áp cho mọi thửa của tệp, không phải nhận dạng.
- **Bản đồ — nhãn kép** (loại đất · số thửa trên gạch ngang · diện tích dưới gạch ngang, ba lớp riêng): gợi ý cấu hình tự nhận đúng
  ba lớp và lớp tên chủ sử dụng đứng riêng.
- **Chọn nơi lưu tệp tải xuống** ngay ở nút ⤓ (Tệp đã xuất) hoặc Cài đặt chung: *Hỏi nơi lưu mỗi lần* (hộp "Lưu thành") hoặc
  *Lưu thẳng vào* một thư mục tự chọn ("Chọn thư mục…"; mặc định Downloads). Sửa lỗi danh sách tệp đã xuất chỉ hiện chữ
  "Thư mục" mà không thấy tên tệp.
- **Số tờ trong hồ sơ nhập một lần**: thêm thửa tự điền số tờ; nút "Điền tờ … cho các thửa trống"; Dự án → Thêm → "Điền số tờ cho
  thửa chưa có số tờ…"; nhập Excel ô số tờ trống lấy số tờ của dự án (có cảnh báo).

## 1.3.4

- **Mở dự án lớn không còn treo**: bản đồ thu nhỏ ở trang Tổng quan chỉ đọc, vẽ khi cuộn tới; dự án có bản đồ rất nhiều thửa
  (tuyến dài) không vẽ hết hàng nghìn hình nữa mà hiện thẻ gọn "bấm để mở màn Bản đồ".
- **Tái định cư**: tab Tái định cư của dự án hiện badge đỏ số cảnh báo quỹ (ví dụ hai hộ cùng một lô) để cán bộ thấy ngay,
  không phải mở tab mới biết.
- Bổ sung **nguyên văn Điều 3, 4, 7 Nghị quyết 152/2025/NQ-HĐND** (nguyên tắc, vị trí, giá đất phi nông nghiệp — gồm khoản 3
  Điều 4 về giảm 30% do chênh cao đã bị NQ 28/2026 bãi bỏ từ 01/11/2026) vào Trợ lý AI (Hỏi đáp) để tra cứu, trích dẫn đúng.

## 1.3.3

- **Xóa dự án ngay ở màn Danh sách dự án**: nút xóa (vào thùng rác, có lý do, khôi phục được) hiện trên từng thẻ dự án và từng
  dòng ở dạng bảng — không phải mở dự án mới xóa được. Hữu ích khi một dự án lỗi không mở được (ví dụ dự án rất nhiều hồ sơ, thửa
  bị treo khi mở). Chỉ hiện với tài khoản có quyền xóa dự án; ràng buộc an toàn giữ nguyên (không xóa được dự án đã có phương án
  phê duyệt hoặc hộ đã chi trả).

## 1.3.2

- Văn bản (mẫu tờ trình, quyết định phê duyệt phương án dẫn giá đất): **gợi ý căn cứ bảng giá đất** theo ngày ký — từ 01/11/2026
  là "NQ 152/2025/NQ-HĐND … được sửa đổi, bổ sung bởi NQ 28/2026/NQ-HĐND …"; bấm **Thêm vào căn cứ riêng của dự án** để đưa vào.
- Kiểm tra phương án: ô **Ngày phê duyệt phương án dự kiến** — phương án duyệt từ 01/11/2026 mà còn dùng giá tuyến đã bãi bỏ hoặc
  ghi giảm do chênh cao thì cảnh báo; duyệt trước 01/11/2026 mà dùng tuyến bổ sung theo NQ 28 cũng cảnh báo.
- Excel phương án và giải trình Word: ghi nguồn giá đất theo kỳ (NQ 152 sửa đổi bởi NQ 28, phụ lục), cột đánh dấu dòng tính 90%
  giá đất ở (khoản 8 Điều 7).

## 1.3.1

- Cài đặt → Thẩm quyền phân cấp: **Xuất tệp cấu hình** (`.gpmbtq`) để Sở gửi các xã khi có văn bản thay QĐ 27/2026; xã **Nạp tệp
  cấu hình**, đối chiếu với văn bản gốc rồi bấm Lưu (tệp sai dạng, thiếu vị trí nhiệm vụ bị từ chối).
- Tạo văn bản thuộc nhiệm vụ phân cấp có ngày ký ngoài hiệu lực văn bản phân cấp (vd. từ 01/3/2027 khi vẫn dùng QĐ 27/2026)
  phải **xác nhận** trước khi tạo.
- Máy tỉnh: đơn vị chưa có số liệu phân cấp của kỳ (gói từ bản cũ) — **ghi số liệu theo báo cáo bằng văn bản** của đơn vị (bắt
  buộc căn cứ số, ngày báo cáo); bảng, Excel, Word toàn tỉnh dùng số ghi tay, ghi rõ nguồn.

- **Bảng giá đất theo NQ 28/2026/NQ-HĐND** (sửa NQ 152/2025, hiệu lực 01/11/2026): khi chọn giá đất chọn kỳ áp dụng (trước / từ
  01/11/2026); từ 01/11/2026 có thêm 132 tuyến mỗi bảng đất ở, TMDV, SXKD, tên tuyến sửa theo Phụ lục IV, bỏ các tuyến bãi bỏ;
  đất TMDV có nguồn gốc đất ở = 90% giá đất ở cùng vị trí (khoản 8 Điều 7); giảm giá do chênh cao (khoản 3 Điều 4) đã bãi bỏ;
  bảng giá đất nghĩa trang, nhà tang lễ, cơ sở hỏa táng.
- Tổng quan: thẻ **Rà soát NQ 28** — thửa đang dùng giá theo tuyến bị bãi bỏ, đổi tên, giá nhập tay có giảm chênh cao; gợi ý tuyến
  bổ sung tách từ tuyến cũ; xuất Excel; mở hồ sơ để chọn lại giá.
- Bản đồ: lớp điểm tọa độ tuyến giá đất ghi trong phụ biểu NQ 28; chọn thửa hiện tuyến gần (tham khảo).
- Tra cứu giá đất: chọn kỳ bảng giá (trước / từ 01/11/2026).

## 1.3.0

- **Báo cáo phân cấp 06 tháng** (khoản 2 Điều 4 QĐ 27/2026/QĐ-UBND, trước 15/6 và 15/12): Báo cáo tổng hợp → Báo cáo phân cấp;
  số văn bản theo từng nhiệm vụ lấy từ Sổ văn bản đi; chuông nhắc trước 15 ngày.
- Mẫu mới: T29 Quyết định thành lập Hội đồng bồi thường, hỗ trợ, tái định cư; T30 Quyết định thành lập Ban cưỡng chế kiểm đếm bắt
  buộc; T31 Quyết định giá bán nhà ở tái định cư (cảnh báo khi nhà ở khác xã — thẩm quyền Chủ tịch UBND tỉnh).
- Cài đặt → **Thẩm quyền phân cấp**: khi có văn bản thay QĐ 27/2026, đơn vị tự nhập số, hiệu lực, vị trí từng nhiệm vụ.
- Ngày mốc tự lấy từ văn bản đã ghi số: QĐ cưỡng chế (Mẫu 07, 22), QĐ thành lập Ban (T16) vào hồ sơ cưỡng chế; Kế hoạch (T1) cho
  hạn họp phổ biến.
- **Phiếu kiểm tra trước khi ký** (Word): các điểm cần xem, căn cứ, thẩm quyền — in kèm phiếu trình.
- Máy tỉnh: kết quả phân cấp theo xã trong kỳ, lịch cưỡng chế toàn tỉnh; xuất Excel.
- Sổ văn bản đi: ghi tay chọn được nhiệm vụ phân cấp; sổ nhiều nghìn dòng chỉ vẽ 500 dòng đầu (Excel có đủ).
- Thành viên Hội đồng (T29), Ban cưỡng chế (T16, T30) lưu theo dự án: hộ khác, biên bản T27, T28 tự điền thành phần.
- T31 lấy căn nhà ở, diện tích, giá, căn cứ giá từ quỹ tái định cư (giá do đơn vị nhập kèm căn cứ — phần mềm không tính giá).
- Báo cáo phân cấp có cột **kỳ trước** và câu so sánh tăng/giảm.
- Máy tỉnh: **Báo cáo Word tổng hợp phân cấp toàn tỉnh** (Sở Nông nghiệp và Môi trường báo cáo UBND tỉnh); nhắc đơn vị chưa có
  số liệu phân cấp của kỳ (gói gửi trước kỳ hoặc từ bản cũ), nổi vàng khi còn 15 ngày đến hạn 15/6, 15/12.
- Gói gửi tỉnh, bản sao lưu mang **Sổ văn bản đi** (gói chỉ các dòng của dự án gửi); khôi phục gộp dòng chưa có, không xóa số đã cấp.
- Gói lớn không còn đứng giao diện: máy xã tính nền số liệu xem trước (thanh tiến độ, vẫn xuất gói được); máy tỉnh nhận gói tính theo
  từng lát, báo số hộ đã tính.

## 1.2.0

- Quyết định 27/2026/QĐ-UBND (phân cấp, ủy quyền lĩnh vực đất đai) vào Hỏi đáp và căn cứ mặc định; các mẫu thông báo, kế hoạch,
  quyết định thu hồi, phê duyệt phương án, phương án cưỡng chế ghi thẩm quyền theo Phụ lục II; cảnh báo khi ngày ký ngoài thời
  gian hiệu lực (từ 30/6/2026 đến trước 01/3/2027).
- Luật Tố tụng hành chính vào Hỏi đáp; quyết định giải quyết khiếu nại lần hai ghi thời hiệu khởi kiện 01 năm (điểm a khoản 3
  Điều 116).
- Mẫu T26 Quyết định phê duyệt phương án theo Mẫu số 44 Nghị định 151/2025/NĐ-CP; mẫu 14 tách Điều 1 thành phương án đối với dự
  án và phương án chi tiết từng người (khoản 1, 2 Điều 3 Nghị định 88/2024); mẫu 14, R5 thêm trách nhiệm người có đất thu hồi.
- Mẫu T27 biên bản cưỡng chế thu hồi đất, T28 biên bản bàn giao bảo quản tài sản.
- Nút **Căn cứ thời hạn**: đối chiếu 16 bước với Nghị định 151/2025 và Sổ tay nghiệp vụ.
- Nhắc hạn theo Sổ tay: họp phổ biến kế hoạch 03 ngày, ban hành thông báo thu hồi 02 ngày; vận động trước kiểm đếm bắt buộc 15
  ngày, quá 10 ngày mới ban hành quyết định (điểm đ khoản 2 Điều 87 Luật Đất đai); trình 03, ban hành 02 ngày làm việc; giao
  quyết định cưỡng chế; vận động 05 ngày làm việc sau khi giao.
- **Sổ văn bản đi** của đơn vị: tạo văn bản có số thì tự ghi sổ, gợi ý số tiếp theo, báo số đã cấp; ghi tay văn bản soạn ngoài
  phần mềm; mạng nội bộ cấp số tập trung.
- **Xem trước** văn bản Word và biểu Excel phương án ngay trong phần mềm.
- Lịch cưỡng chế (hạn gửi Công an 05 ngày làm việc), thẻ Tiến độ theo tháng; bản đồ và PDF bản đồ viền thửa đã giao đất thực địa
  cho chủ đầu tư.
- Báo cáo Word cấp xã có tiến độ theo tháng (biểu đồ), đơn quá hạn, lịch cưỡng chế; máy tỉnh có biểu đồ đơn khiếu nại theo
  tháng, danh sách đơn quá hạn (không có tên hộ), lịch cưỡng chế trong báo cáo tỉnh.

## 1.1.0

- Khiếu nại: ghi ngày tổ chức đối thoại, ngày gửi thông báo — phần mềm nhắc gửi thông báo trước ngày đối thoại ít nhất 05 ngày
  (khoản 1 Điều 28 Nghị định 124/2020/NĐ-CP sửa bởi Nghị định 155/2026/NĐ-CP); mẫu T24 thông báo tổ chức đối thoại.
- Ghi ngày gửi quyết định tạm đình chỉ, tiếp tục giải quyết, đình chỉ — nhắc khi quá 03 ngày làm việc kể từ ngày ban hành
  (khoản 1, 2 Điều 28b Nghị định 124/2020 bổ sung bởi Nghị định 155/2026).
- Mẫu T25 Quyết định giải quyết khiếu nại lần hai (Mẫu số 16 Nghị định 124/2020), mặc định Chủ tịch UBND tỉnh; thời hạn khởi
  kiện do cán bộ ghi.
- Tổng quan dự án có thẻ **Khiếu nại, cưỡng chế** (đơn quá hạn, tạm đình chỉ, gửi văn bản chậm) và nút Xuất Excel; gói gửi tỉnh
  có số đơn tạm đình chỉ.
- Thẻ **Bàn giao đất trên thực địa** ở Tổng quan dự án: tạo biên bản T23 thì tự ghi mốc, hoặc ghi tay; mốc có trong báo cáo
  tiến độ và gói gửi tỉnh.
- Mẫu cấp hộ tạo cho nhiều hộ một lần: số tăng dần từng hộ, một tệp .zip, số và ngày văn bản ghi vào từng đơn.
- Nguyên văn Nghị định 151/2025/NĐ-CP (phân định thẩm quyền đất đai) và Sổ tay nghiệp vụ (QĐ 1966/QĐ-UBND) vào Hỏi đáp; mẫu
  cưỡng chế ghi thẩm quyền Chủ tịch UBND cấp xã (Điều 5 Nghị định 151/2025); thời hạn các bước dẫn đúng mục Sổ tay.
- Bản phương án chuyển sang quá hạn thẩm định do đổi cách đếm (30 ngày thay cho 30 ngày làm việc): phần mềm hiện giải thích.
- Hỏi đáp mở nhanh hơn (kho tri thức nạp ngầm khi mở phần mềm).
- Rà thể thức 54 mẫu Word theo Nghị định 30/2020/NĐ-CP; 5 mẫu riêng của địa phương đổi phông còn sót sang Times New Roman.
- Thêm video hướng dẫn khiếu nại, cưỡng chế; danh mục kiểm tra trên máy Windows (Giới thiệu → Biểu ghi kết quả thử).

## 1.0.21

- Sửa hạn thụ lý đơn khiếu nại: tính theo **ngày làm việc** — 10 ngày làm việc (khoản 1 Điều 16 Nghị định 124/2020/NĐ-CP);
  đơn nhận từ 01/7/2026: 07 ngày làm việc (Điều 27, khoản 1 Điều 36 Luật Khiếu nại sửa bởi Luật 136/2025/QH15; Điều 10
  Nghị định 155/2026/NĐ-CP). Bản 1.0.20 đếm 10 ngày theo lịch.
- Mẫu văn bản mới, tự điền từ thẻ Khiếu nại của hộ: T14 Quyết định giải quyết khiếu nại lần đầu (Mẫu số 15 Nghị định
  124/2020/NĐ-CP), T15 Biên bản vận động, thuyết phục bàn giao đất (khoản 7 Điều 87 Luật Đất đai 2024), T16 Quyết định thành
  lập Ban cưỡng chế thu hồi đất, T17 Phương án cưỡng chế và dự toán kinh phí cưỡng chế (Điều 89). Nút soạn ngay trong thẻ
  Khiếu nại.
- Hỗ trợ ổn định đời sống: chọn trường hợp hộ không đủ điều kiện bồi thường về đất hoặc nhận giao khoán (mức tương đương —
  khoản 2 Điều 12 Phụ lục II QĐ 106/2025); giải trình ghi diện tích thu hồi theo từng dự án, không cộng dồn (điểm b khoản 1
  Điều 19 Nghị định 88/2024/NĐ-CP).
- Khiếu nại theo Luật 136/2025/QH15 và Nghị định 155/2026/NĐ-CP: ghi tạm đình chỉ (thời gian tạm đình chỉ không tính vào hạn
  giải quyết), đình chỉ, không thụ lý, người khiếu nại vắng đối thoại, thông báo thụ lý, ngày gửi quyết định giải quyết (nhắc khi
  quá 03/07 ngày làm việc). Mẫu mới: T18 thông báo thụ lý, T19 không thụ lý, T20 biên bản đối thoại, T21 quyết định tạm đình
  chỉ/đình chỉ, T22 quyết định tiếp tục giải quyết (Mẫu 03, 04, 14, 14a, 14b Nghị định 155/2026). Cấp số văn bản thì số, ngày tự
  ghi vào đơn, hồ sơ cưỡng chế.
- Mẫu T23 biên bản bàn giao đất trên thực địa (Mẫu 06 Nghị định 102/2024); mẫu 07, 22 lấy ngày dự kiến cưỡng chế.
- **Hạn thẩm định phương án đổi thành 30 ngày** (khoản 3 Điều 3 Nghị định 88/2024: "không quá 30 ngày"); bản trước đếm 30 ngày
  làm việc. Hạn phê duyệt 5 ngày làm việc, gửi quyết định 3 ngày làm việc ghi đúng nguồn là Sổ tay QĐ 1966.
- Kinh phí cưỡng chế ghi căn cứ khoản 3 Điều 27 Nghị định 88/2024; cưỡng chế nhắc gửi văn bản Công an trước 05 ngày làm việc
  (Điều 37 Nghị định 102/2024).
- Hỏi đáp, tra cứu thêm nguyên văn: Nghị định 88/2024 (toàn văn), Nghị định 102/2024, Luật Khiếu nại 2011, Nghị định
  124/2020, Nghị định 155/2026, Luật 136/2025/QH15 (sửa Luật Khiếu nại).

## 1.0.20

- Hồ sơ hộ có thẻ mới "Khiếu nại" (gồm khiếu nại, kiến nghị và cưỡng chế): ghi đơn khiếu nại, kiến nghị; phần mềm tính hạn thụ lý (10 ngày) và hạn
  giải quyết lần đầu, lần hai (Điều 27, 28, 36, 37 Luật Khiếu nại 2011; cán bộ đánh dấu vụ việc phức tạp, vùng sâu vùng
  xa); kiến nghị nhập hạn kèm căn cứ. Theo dõi cưỡng chế kiểm đếm bắt buộc, cưỡng chế thu hồi đất (Điều 88, 89 Luật Đất đai
  2024): nhắc quyết định cưỡng chế chỉ ban hành sau 10 ngày kể từ khi kết thúc vận động, hạn thi hành 10 ngày, không cưỡng
  chế ngày nghỉ và 15 ngày trước, sau Tết Âm lịch, bàn giao đất 30 ngày sau biên bản chấp hành. Cảnh báo ở chuông; số lượng
  gửi lên tỉnh.
- Dự án có thẻ mới "Chi trả, kinh phí": tổng hợp chi trả theo bản phương án đã phê duyệt (tiền mặt, chuyển khoản, gửi ngân
  hàng, còn phải chi), xuất Excel quyết toán; kinh phí tổ chức thực hiện: tỷ lệ trích do đơn vị nhập kèm căn cứ, dự toán,
  giải ngân, cảnh báo vượt mức.
- Dự án tập huấn: dữ liệu và bản đồ giả lập để thực hành, không gửi lên tỉnh, xóa sạch ngay sau buổi tập huấn.
- Hướng dẫn sử dụng bằng Word có ảnh minh họa: tải ở màn Hướng dẫn sử dụng.
- Nhật ký sự cố: Giới thiệu → "Xuất nhật ký lỗi" để gửi tác giả khi cần hỗ trợ (đã che số định danh, điện thoại; phần
  mềm không tự gửi).

## 1.0.19

- Dữ liệu máy đơn và máy chủ mạng nội bộ được mã hóa (AES-256): khóa gắn với máy và tài khoản Windows đang dùng. Lần
  đầu mở bản này, dữ liệu cũ tự chuyển sang dạng mã hóa. Chuyển máy, cài lại Windows thì khôi phục bằng bản sao lưu .gpmb.
- Nhắc cất bản sao lưu ra thiết bị khác (USB, ổ cứng ngoài, ổ mạng nội bộ) theo chu kỳ do đơn vị đặt: lưu vào ổ khác
  thì phần mềm tự ghi nhận, không thì cán bộ xác nhận sau khi chép; Sao lưu, khôi phục hiện lần cất ra ngoài gần nhất.

## 1.0.18

- Gói chính sách có chữ ký của tác giả: khi nạp, phần mềm tự kiểm gói đúng nguồn và không bị sửa sau khi ký (hiện
  "Đã ký: …" ở danh sách gói). Gói chưa ký: cảnh báo, người nạp phải xác nhận đã đối chiếu nguồn gốc và mã SHA-256 mới nạp
  được. Chữ ký sai (tệp đã bị sửa): không nạp. Chữ ký này không thay văn bản ban hành chính sách, đơn giá.
- Công cụ của tác giả có mục "Ký gói chính sách".
- Hộp xem bản phương án nêu nguồn bộ chính sách (có sẵn trong phần mềm, gói đã ký, gói chưa ký).
- Máy chủ mạng nội bộ tự kiểm lại chữ ký gói và đối chiếu nội dung đã ký trước khi lưu; gói ghi "đã ký" mà chữ ký sai bị
  từ chối.
- Thông báo thu hồi đất theo đợt (hoặc cả dự án): hiện ngày sớm nhất được ban hành quyết định thu hồi (90 ngày với đất
  nông nghiệp, 180 ngày khi có đất phi nông nghiệp — khoản 1 Điều 85 Luật Đất đai 2024) và ngày hết hiệu lực của thông báo
  (12 tháng — khoản 5); cảnh báo một dòng khi ngày đủ điều kiện ghi trước ngày sớm nhất (trừ trường hợp người có đất đồng ý
  thu hồi trước hạn — khoản 2) hoặc thông báo đã hết hiệu lực mà còn hộ chưa có quyết định thu hồi. Sửa căn cứ cảnh báo
  90/180 ngày từ "khoản 2" thành "khoản 1 Điều 85".
- Ghi chú phát hành không còn ký tự xuống dòng kiểu Windows.

## 1.0.17

- Hạn chỉnh lý hồ sơ địa chính (không quá 3 ngày làm việc sau khi hoàn thành chi trả — Mục XVIII Sổ tay) tính theo bản
  phương án đã phê duyệt: cảnh báo một dòng cho cả bản; Excel "Tiến độ thủ tục" có hạn, số hộ đã chỉnh lý, ngày xong, chậm.
- Tổng hợp tỉnh: khâu chi trả (30 ngày — điểm a khoản 3 Điều 94 Luật Đất đai 2024) và chỉnh lý hồ sơ địa chính quá hạn được
  đếm cùng các khâu thủ tục khác, có trong hộp chi tiết, báo cáo Word và phụ lục Excel.
- Kiểm tra trước thẩm định (điểm a khoản 3 Điều 87 Luật Đất đai 2024): khi ghi ngày nhận đủ hồ sơ hoặc ghi nhận thẩm định,
  phần mềm nhắc nếu thời gian niêm yết (mẫu 09/10) chưa đủ 30 ngày, còn hộ chưa xong niêm yết, chưa ghi ý kiến hoặc không
  đồng ý mà chưa đối thoại. Chỉ nhắc, không chặn.

## 1.0.16

- Excel "Tiến độ thủ tục" thêm khâu chi trả (không quá 30 ngày kể từ ngày quyết định phê duyệt phương án có hiệu lực —
  điểm a khoản 3 Điều 94 Luật Đất đai 2024): hạn, số hộ đã chi đủ, ngày chi cuối, số ngày chậm; và số hộ đã bàn giao.
- Hạn ban hành quyết định thu hồi đất cho dự án không chia đợt: thẻ ở Tổng quan dự án, ghi "Ngày đủ điều kiện" một lần cho
  cả dự án; dự án có đợt ghi được cả cho dòng "Chưa xếp đợt". Cảnh báo một dòng cho mỗi nhóm thay cho từng hộ.
- Báo cáo Word và phụ lục Excel tổng hợp tỉnh có bảng các khâu thủ tục quá hạn (dự án, bản phương án hoặc đợt, khâu, hạn,
  căn cứ).

## 1.0.15

- Mẫu 14 (Quyết định phê duyệt phương án) tự thêm căn cứ "Văn bản số … về kết quả thẩm định phương án" từ bản phương án
  đã ghi nhận thẩm định, và tự điền số, ngày tờ trình đề nghị phê duyệt (mẫu 13 / R4 đã ghi) khi ô còn trống.
- Phương án – phiên bản có nút "Tiến độ thủ tục (Excel)": mỗi bản một dòng — nhận đủ hồ sơ, thẩm định, tờ trình, phê
  duyệt, gửi quyết định đến từng người; hạn và số ngày làm việc chậm từng khâu.
- Hạn ban hành quyết định thu hồi đất theo đợt (10 ngày kể từ ngày đủ điều kiện — khoản 5, 6 Điều 87 Luật Đất đai 2024):
  ghi "Ngày đủ điều kiện" một lần cho cả đợt ở bảng Tổng hợp theo đợt; cảnh báo một dòng cho cả đợt.
- Tổng hợp tỉnh: số "khâu thủ tục quá hạn" (thẩm định, phê duyệt, gửi quyết định, quyết định thu hồi) — bấm để xem dự án,
  bản hoặc đợt, khâu, hạn.

## 1.0.14

- Tổng hợp tỉnh tính hạn thẩm định, phê duyệt theo lịch ngày nghỉ của đơn vị gửi (đi kèm gói) — khớp với máy xã; gói
  không có lịch thì chỉ trừ thứ Bảy, Chủ nhật.
- Hạn gửi quyết định phê duyệt phương án đến từng người (không quá 3 ngày làm việc kể từ ngày phê duyệt — điểm b khoản 4
  Điều 87 Luật Đất đai 2024) tính theo bản phương án đã phê duyệt có ngày quyết định: bảng phương án hiện hạn, Tổng quan
  và chuông báo một dòng cho cả bản khi còn hộ chưa xác nhận bước 11.
- Bổ sung kiểm thử: nhập Excel kiểm đếm và hộp "Ghi tổ, thôn" theo bộ chính sách của từng hộ.

## 1.0.13

- Hạn phê duyệt phương án không quá 5 ngày làm việc kể từ ngày nhận tờ trình (điểm c khoản 3 Điều 87 Luật Đất đai 2024):
  mốc lấy ngày Tờ trình đề nghị phê duyệt phương án (mẫu 13 nay ghi lại số, ngày; mẫu R4) hoặc ngày nhận tờ trình ghi
  cho cả bản; bảng phương án hiện hạn, Tổng quan và chuông báo sắp hết, quá hạn; báo cáo đếm bản quá hạn phê duyệt.
- Phụ lục Excel tổng hợp tỉnh có trang "Bản phương án": chờ thẩm định (quá hạn), đã thẩm định chờ phê duyệt (quá hạn),
  không thống nhất, đã phê duyệt theo từng dự án.
- Hộp "Ghi tổ, thôn" nhiều hộ và nhập Excel kiểm đếm theo bộ chính sách của từng hộ.
- So sánh bản đồ đã lưu giữ cả số liệu hồ sơ lúc lưu: khi xem lại nêu hồ sơ đã sửa diện tích, mới có hoặc không còn thửa.

## 1.0.12

- Thẩm định phương án: mẫu 13 và mẫu R4 tự điền "Kết quả thẩm định" từ bản phương án đã ghi nhận thẩm định; cơ quan
  thẩm định điền sẵn cho các mẫu.
- Hạn thẩm định không quá 30 ngày làm việc kể từ ngày nhận đủ hồ sơ (khoản 3 Điều 3 Nghị định 88/2024/NĐ-CP): ghi ngày
  nhận đủ hồ sơ một lần cho cả bản phương án; bảng phương án hiện hạn, Tổng quan và chuông báo sắp hết, quá hạn.
- Báo cáo xã (màn Báo cáo, Word) và tổng hợp tỉnh có số bản phương án chờ thẩm định, quá hạn, đã thẩm định, không thống
  nhất, đã phê duyệt.
- Hộ dùng bộ chính sách riêng: các thẻ Thửa đất, Kiểm đếm, Hỗ trợ, Hỗ trợ khác hiện danh mục, đơn giá, giá đất theo bộ
  của hộ.
- Mã kích hoạt: danh sách mã bị chặn đi kèm bản phần mềm — mã cũ của đơn vị đã thay máy hết hiệu lực khi cập nhật; công
  cụ cấp mã tự đánh dấu chặn khi cấp lại, xuất tệp danh sách chặn.
- Bản đồ: lưu kết quả so sánh với bản đồ khác (trích đo bổ sung) vào dự án — xem lại, hiện trên bản đồ, xuất Excel.

## 1.0.11

- Phương án: tách bước **thẩm định** khỏi phê duyệt — ghi nhận số, ngày, cơ quan, ý kiến thẩm định (khoản 3 Điều 3
  Nghị định 88/2024/NĐ-CP; Mục XII Sổ tay). Bản đã thẩm định khóa ý kiến và ô đã ghi (chỉ bổ sung ô trống); thẩm định
  không thống nhất thì cảnh báo khi ghi nhận phê duyệt. Máy chủ mạng nội bộ kiểm cùng quy tắc.
- Chuyển bộ chính sách **theo từng hộ, từng đợt** (hồ sơ đang lập dở khi có văn bản mới), xem chênh lệch từng hộ, từng
  khoản; xuất Excel, Word giải trình. Bản phương án chốt ghi rõ bộ của đợt.
- Ghi chú phát hành lấy từ tệp "Những thay đổi"; hộp cập nhật hiện đủ các bản mới hơn bản đang dùng.
- Công cụ cấp mã kích hoạt: in phiếu cấp mã (Word); cấp lại cho mã cài đặt mới (đơn vị thay máy) giữ số dự án, hạn dùng.

## 1.0.10

- Bản dùng thử (1 dự án, đủ chức năng; dự án mẫu không tính) và mã kích hoạt theo mã cài đặt của máy, số dự án, hạn dùng.
- Máy chủ mạng nội bộ tự kiểm giới hạn dự án; nhắc gia hạn trước khi hết hạn.
- Công cụ cấp mã cho tác giả: danh sách mã đã cấp, xuất CSV, sao lưu.
- Tra cứu đơn giá và mẫu nhập Excel theo bảng của gói chính sách.

## 1.0.9

- PDF bản đồ tiến độ có thể kèm nền ảnh vệ tinh.
- Ô thả xuống (Tệp đã xuất, thông báo, trình đơn) tự đóng khi bấm ra ngoài.
- Chuột phải kết thúc lệnh đang dùng trên bản đồ.

## 1.0.8

- Sửa thanh công cụ bản đồ bị ép cao 4 px.

## 1.0.7

- Lịch sử thay đổi cho ô Hỗ trợ, Tái định cư; người có đất trùng qua nhân khẩu.
- Mốc ranh có cung tròn; in bản đồ theo khung; bắt tâm cung, điểm trên cạnh.
- Gói chính sách kèm bảng đơn giá, bảng giá đất; DGN V8 đọc tên lớp, màu gốc, đường kích thước.
- Tính nền cho các màn lớn; lịch sử phiên bản tệp đính kèm; mẫu T13 biên bản bốc thăm lô TĐC.

## 1.0.6

- Đối thoại khi không đồng ý phương án; thưởng bàn giao sớm; đối chiếu tổng diện tích thu hồi.
- Báo cáo Word tỉnh có diễn biến theo tháng; PDF có chữ thật, lưới tọa độ.
