/** K-4: tách từ tinh-ho.ts — nhóm "chung". */
import { dong, type DongTinh, type TongHo } from "@gpmb/core";
import type Decimal from "decimal.js";
import { thuTinh } from "../bieu-thuc";
import { type Thua } from "../mo-hinh";

export const LOAI_DAT_NN = ["LUC", "LUK", "LUN", "BHK", "NHK", "HNK", "CLN", "RSX", "RPH", "RDD", "NTS", "NKH", "LNP"];
export const laDatNN = (ma: string) => LOAI_DAT_NN.includes(ma.toUpperCase());

/** Cột của biểu "TH GIÁ TRỊ TRÌNH DUYỆT" mà dòng tính được cộng vào. */
export type CotTongHop = "BT_DAT" | "BT_CAY" | "BT_TAI_SAN" | "HT_DAT" | "HT_TAI_SAN" | "HT_CAY" | "HT_CDN" | "HT_KHAC";

export const TEN_COT: Record<CotTongHop, string> = {
  BT_DAT: "Bồi thường đất",
  BT_CAY: "Bồi thường cây trồng, vật nuôi",
  BT_TAI_SAN: "Bồi thường nhà, công trình",
  HT_DAT: "Hỗ trợ đất",
  HT_TAI_SAN: "Hỗ trợ tài sản, vật kiến trúc",
  HT_CAY: "Hỗ trợ cây cối, hoa màu",
  HT_CDN: "Hỗ trợ chuyển đổi nghề",
  HT_KHAC: "Hỗ trợ khác (ổn định đời sống, tạm cư, di dời, tái định cư)",
};

/** Dòng hiển thị theo cột biểu mẫu: ĐVT | Khối lượng | Hệ số/mức | Đơn giá (thành tiền = tích). */
export interface DongBieu {
  ghiChu?: string;
  dvt: string;
  kl: Decimal;
  heSo: Decimal | null;
  donGia: Decimal;
}

export interface DongKetQua {
  dong: DongTinh;
  bieu?: DongBieu[];
  cot: CotTongHop;
  thuaId?: string;
  taiSanId?: string;
}

export interface NhomKetQua {
  ma: string;
  ten: string;
  dong: DongKetQua[];
}

export interface KetQuaHo {
  nhom: NhomKetQua[];
  tatCa: DongKetQua[];
  tong: TongHo;
  theoCot: Record<CotTongHop, Decimal>;
  tongBoiThuong: Decimal;
  tongHoTro: Decimal;
  /** Cách làm tròn tổng đã áp dụng (VM-36), để in kèm bảng tính. */
  moTaLamTron: string;
  khauTru: Decimal;
  conLai: Decimal;
}

export const thieu = (ma: string, noiDung: string, canhBao: string, canCu = "Hồ sơ"): DongTinh =>
  dong({
    ma,
    noiDung,
    congThuc: "—",
    thanhTien: null,
    canCu: [{ vanBan: canCu, viTri: "" }],
    trangThai: "THIEU_CAN_CU",
    canhBao: [canhBao],
  });

export function soLuong(ts: { ten: string }, vao: string, ma: string): { v: Decimal | null; loi: DongTinh | null } {
  const r = thuTinh(vao);
  if (r.loi) return { v: null, loi: thieu(ma, ts.ten, `Khối lượng/số lượng: ${r.loi}`) };
  return { v: r.giaTri, loi: null };
}

/** Bảng 05 (đất ở) → tỷ lệ phân lớp đất ở; Bảng 06, 07 (TMDV, SXKD) → tỷ lệ đất PNN. */
export const nhomPhanLop = (bang: string): "DAT_O" | "PNN" => (bang === "05" ? "DAT_O" : "PNN");

export const nhanThua = (t: Thua) => `Thửa ${t.soThua}, tờ ${t.soTo}`;
