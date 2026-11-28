/**
 * M-3 (docs/23): phiếu tra cứu một trang cho hộ dân — thửa bị thu hồi, các khoản tạm tính theo nhóm (kèm căn cứ chính),
 * tiến độ các bước chính, nơi liên hệ. Dùng số liệu đã tính (tinh-ho.ts), không tính lại; số liệu là tạm tính cho đến khi
 * phương án được phê duyệt. Phiếu chỉ in ra / lưu trên máy — không gửi ra dịch vụ ngoài.
 */
import { D, dinhDang } from "@gpmb/core";
import { CAC_BUOC, TEN_TRANG_THAI_BUOC, type DuAn, type Ho } from "../mo-hinh";
import type { KetQuaHo } from "../tinh-ho";
import type { DonVi } from "../don-vi";
import { hienSo } from "../so";
import { tenDayDu } from "./loai-dat";
import type { Doan, TaiLieu } from "./tai-lieu-don-gian";

/** Các bước người dân quan tâm (thông báo, kiểm đếm, niêm yết, ý kiến, phê duyệt, chi trả, QĐ thu hồi); bàn giao thêm dòng riêng. */
const BUOC_CHINH = ["3", "4", "6", "7", "9", "12", "13"];

export function taiLieuPhieuTraCuu(duAn: DuAn, h: Ho, kq: KetQuaHo, donVi: DonVi | null, ngay = new Date()): TaiLieu {
  const khoi: Doan[] = [];
  const ngayIn = ngay.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
  khoi.push({ loai: "tieu-de", cap: 1, chu: "PHIẾU THÔNG TIN BỒI THƯỜNG, HỖ TRỢ, TÁI ĐỊNH CƯ" });
  khoi.push({ loai: "doan", canh: "giua", chu: [{ t: `Dự án: ${duAn.ten}${duAn.xa ? ` — ${duAn.xa}` : ""}`, nghieng: true }] });
  khoi.push({ loai: "doan", truoc: 6, chu: [{ t: "Hộ, cá nhân, tổ chức: ", dam: true }, `${h.ten} — mã hồ sơ ${h.ma}`] });
  if (h.diaChi) khoi.push({ loai: "doan", chu: [{ t: "Địa chỉ: ", dam: true }, h.diaChi] });

  khoi.push({ loai: "tieu-de", cap: 2, chu: "1. Thửa đất bị thu hồi" });
  khoi.push({
    loai: "bang",
    cot: [{ ten: "Tờ", rong: 8 }, { ten: "Thửa", rong: 8 }, { ten: "Loại đất", rong: 44 }, { ten: "DT thửa (m²)", rong: 20, so: true }, { ten: "DT thu hồi (m²)", rong: 20, so: true }],
    dong: [
      ...h.thua.map((t) => ({ o: [t.soTo, t.soThua, tenDayDu(t.loaiDat), hienSo(t.dienTich), hienSo(t.dienTichThuHoi)] })),
      { kieu: "tong" as const, o: ["", "Cộng", "", "", hienSo(h.thua.reduce((s, t) => s.plus(D(t.dienTichThuHoi || "0")), D(0)).toString())] },
    ],
  });

  khoi.push({ loai: "tieu-de", cap: 2, chu: "2. Các khoản bồi thường, hỗ trợ (tạm tính)" });
  const dongNhom = kq.nhom
    .map((n) => {
      const co = n.dong.filter((d) => d.dong.thanhTien);
      const tong = co.reduce((s, d) => s.plus(d.dong.thanhTien!), D(0));
      const canCu = [...new Set(n.dong.flatMap((d) => d.dong.canCu.map((c) => c.vanBan)).filter(Boolean))].slice(0, 3).join("; ");
      const cho = n.dong.some((d) => d.dong.trangThai !== "TAM_TINH");
      return { ten: n.ten, tong, canCu, cho, coDong: n.dong.length > 0 };
    })
    .filter((x) => x.coDong);
  khoi.push({
    loai: "bang",
    cot: [{ ten: "Khoản", rong: 40 }, { ten: "Số tiền (đồng)", rong: 20, so: true }, { ten: "Căn cứ chính", rong: 40 }],
    dong: [
      ...dongNhom.map((x) => ({ o: [x.ten + (x.cho ? " (*)" : ""), dinhDang(x.tong, 0), x.canCu] })),
      ...(kq.khauTru.gt(0) ? [{ o: ["Khấu trừ", `−${dinhDang(kq.khauTru, 0)}`, ""] }] : []),
      { kieu: "tong" as const, o: ["Số tiền tạm tính được nhận", dinhDang(kq.conLai, 0), ""] },
    ],
  });
  if (dongNhom.some((x) => x.cho)) khoi.push({ loai: "doan", co: 10, chu: [{ t: "(*) Khoản còn chờ bổ sung căn cứ hoặc xác nhận — số tiền có thể thay đổi.", nghieng: true }] });

  khoi.push({ loai: "tieu-de", cap: 2, chu: "3. Tiến độ" });
  khoi.push({
    loai: "bang",
    cot: [{ ten: "Bước", rong: 60 }, { ten: "Tình trạng", rong: 22 }, { ten: "Ngày", rong: 18 }],
    dong: [
      ...BUOC_CHINH.map((ma) => {
        const b = CAC_BUOC.find((x) => x.ma === ma)!;
        const t = h.tienDo[ma];
        return { o: [b.ten, t?.trangThai ? TEN_TRANG_THAI_BUOC[t.trangThai] : "Chưa thực hiện", t?.ngay ? t.ngay.split("-").reverse().join("/") : ""] };
      }),
      { o: ["Bàn giao mặt bằng", h.banGiao?.ngay ? "Đã bàn giao" : "Chưa bàn giao", h.banGiao?.ngay ? h.banGiao.ngay.split("-").reverse().join("/") : ""] },
    ],
  });

  khoi.push({ loai: "tieu-de", cap: 2, chu: "4. Nơi liên hệ" });
  const lh = donVi ? [donVi.ten, donVi.diaChi && `Địa chỉ: ${donVi.diaChi}`, donVi.dienThoai && `Điện thoại: ${donVi.dienThoai}`].filter(Boolean).join(" — ") : "Đơn vị thực hiện bồi thường, hỗ trợ, tái định cư của dự án";
  khoi.push({ loai: "doan", chu: [lh] });
  khoi.push({ loai: "doan", truoc: 6, co: 10, chu: [{ t: `Phiếu in ngày ${ngayIn}. Số tiền là tạm tính phục vụ lập phương án; giá trị chính thức theo quyết định phê duyệt phương án bồi thường, hỗ trợ, tái định cư. Có ý kiến về số liệu, đề nghị liên hệ nơi trên.`, nghieng: true }] });
  return { tieuDe: `Phiếu thông tin ${h.ma}`, khoi };
}
