/**
 * BĐ-26 (1.3.12): phiếu đối chiếu lớp bản đồ với Phụ lục 21 TT 26/2024 (Word) — lưu kèm hồ sơ kiểm tra, nghiệm thu sản phẩm
 * đo đạc: lớp đang dùng, trạng thái Đúng / Tận dụng / Lệch, nhãn ngoài đường bao thửa, màu nét ranh (PL 22), mẫu đơn vị tư vấn
 * khớp, người xác nhận lớp lệch. Phiếu làm việc của phần mềm — không phải mẫu văn bản do pháp luật quy định.
 */
import { doiChieuPl21, lechChuaXacNhan, thongKeMauRanh, TEN_VAI_TRO } from "@gpmb/gis";
import type { DuAn } from "../../mo-hinh";
import type { TaiLieu } from "../../van-ban/tai-lieu-don-gian";
import type { DuLieuBanDo } from "./du-lieu";

const TEN_TT = { DUNG: "Đúng PL 21", TAN_DUNG: "Tận dụng lớp trống", LECH: "Lệch PL 21" } as const;
const ngayVn = (iso: string) => new Date(iso).toLocaleDateString("vi-VN");

export function taiLieuDoiChieuPl21(duAn: DuAn, dl: DuLieuBanDo, luc = new Date().toISOString()): TaiLieu {
  const b = duAn.banDo;
  const ds = doiChieuPl21(dl.cauHinh);
  const chua = lechChuaXacNhan(ds, b?.xacNhanPl21?.lech);
  const nhanNgoai = dl.kq.nhanNgoaiThua.length;
  const thuaNhanNgoai = dl.kq.thua.filter((t) => t.co.includes("NHAN_NGOAI_THUA") || t.co.includes("GAN_THEO_KHOANG_CACH")).length;
  const mau = thongKeMauRanh(dl.ban, dl.cauHinh).filter((m) => m.do > 0 || m.lop === 61);
  const thuaDo = dl.kq.thua.filter((t) => t.co.includes("RANH_DO")).length;
  const doKhongTron = dl.kq.thua.filter((t) => t.co.includes("DO_KHONG_TRON")).length;
  const xn = b?.xacNhanPl21;
  return {
    tieuDe: "Phiếu đối chiếu lớp bản đồ với Phụ lục 21",
    khoi: [
      { loai: "doan", canh: "giua", chu: [{ t: "PHIẾU ĐỐI CHIẾU LỚP BẢN ĐỒ VỚI PHỤ LỤC SỐ 21\nTHÔNG TƯ SỐ 26/2024/TT-BTNMT", dam: true }], co: 14 },
      { loai: "doan", canh: "giua", chu: [{ t: "(Phiếu làm việc của Phần mềm GPMB Sơn La — kèm hồ sơ kiểm tra bản đồ phục vụ thu hồi đất)", nghieng: true }] },
      { loai: "doan", truoc: 6, chu: [{ t: "Dự án: ", dam: true }, duAn.ten] },
      { loai: "doan", chu: [{ t: "Tệp bản đồ: ", dam: true }, `${b?.tenTep ?? "—"}${b?.ngayNhap ? ` (nạp ngày ${ngayVn(b.ngayNhap)})` : ""}; ${dl.kq.thua.length} thửa dựng được; tỷ lệ bản đồ 1/${dl.cauHinh.tyLeBanDo ?? 1000}`] },
      { loai: "doan", chu: [{ t: "Mẫu cấu hình khớp: ", dam: true }, b?.mauNhanDang ? `${b.mauNhanDang.ten}${b.mauNhanDang.donVi ? ` — ${b.mauNhanDang.donVi}` : ""}` : "không có"] },
      { loai: "doan", canh: "deu", chu: [{ t: "Căn cứ: ", dam: true }, "điểm d khoản 1 Điều 16 (phân lớp theo Phụ lục số 21), mục I Phụ lục số 21, điểm d mục 3 Phụ lục số 22, khoản 4 Điều 17, khoản 3 Điều 15 Thông tư số 26/2024/TT-BTNMT."] },
      { loai: "tieu-de", cap: 2, chu: "1. Lớp đang dùng" },
      {
        loai: "bang",
        cot: [{ ten: "TT", rong: 1 }, { ten: "Vai trò", rong: 4 }, { ten: "Lớp", rong: 1.2 }, { ten: "Đối chiếu", rong: 2.6 }, { ten: "Ghi chú", rong: 8 }],
        dong: ds.map((d, i) => ({ o: [String(i + 1), TEN_VAI_TRO[d.vaiTro], String(d.lop), TEN_TT[d.trangThai], d.ghiChu] })),
      },
      { loai: "tieu-de", cap: 2, chu: "2. Nội dung khác" },
      {
        loai: "bang",
        cot: [{ ten: "Nội dung", rong: 5 }, { ten: "Kết quả", rong: 11 }],
        dong: [
          { o: ["Nhãn trong đường bao thửa (PL 21)", `${thuaNhanNgoai} thửa nhận nhãn đặt ngoài thửa (đã gán, có cờ); ${nhanNgoai} nhãn chưa gán được thửa nào`] },
          ...mau.map((m) => ({ o: [`Màu nét lớp ${m.lop} (PL 22)`, `${m.do} nét đỏ, ${m.khac} nét màu khác${m.lop === 61 ? "" : ` — ${thuaDo} thửa có ranh màu đỏ (ranh theo giấy tờ, quy hoạch hoặc chỉnh lý)`}`] })),
          { o: ["Đo không trọn thửa (k3 Đ15)", `${doKhongTron} thửa; lớp nét đo vượt: ${dl.cauHinh.doVuotRanh?.length ? dl.cauHinh.doVuotRanh.join(", ") : "không có"}`] },
        ],
      },
      { loai: "tieu-de", cap: 2, chu: "3. Xác nhận lớp lệch" },
      {
        loai: "doan",
        canh: "deu",
        chu: [
          !ds.some((d) => d.trangThai === "LECH")
            ? "Không có lớp lệch Phụ lục 21."
            : xn && !chua.length
              ? `Các lớp lệch (${xn.lech.map((k) => k.split(":")[1]).join(", ")}) đã được xác nhận là quy ước của đơn vị đo đạc — ${xn.nguoi}, ngày ${ngayVn(xn.ngay)}.`
              : `Còn ${chua.length} lớp lệch chưa xác nhận: ${chua.map((d) => `lớp ${d.lop} (${TEN_VAI_TRO[d.vaiTro]})`).join("; ")}.`,
        ],
      },
      { loai: "doan", truoc: 12, canh: "phai", chu: [{ t: `Lập lúc ${new Date(luc).toLocaleString("vi-VN")}`, nghieng: true }] },
      {
        loai: "bang",
        cot: [{ ten: "CÁN BỘ KIỂM TRA", rong: 1 }, { ten: "ĐẠI DIỆN ĐƠN VỊ ĐO ĐẠC", rong: 1 }],
        dong: [{ o: ["(Ký, ghi rõ họ tên)\n\n\n\n", "(Ký, ghi rõ họ tên)\n\n\n\n"] }],
      },
    ],
  };
}
