/** Hằng, hàm, kiểu dùng chung của trình xem bản đồ (K-4: tách từ KhungVe.tsx). */
import { NGUON_ANH_NEN, type DienTichThuHoi, type Diem, type ThuaBanDo } from "@gpmb/gis";
import { type Ho } from "../../mo-hinh";
import { type TrangThaiGpmb } from "../../trang-thai";
import { type DuLieuBanDo } from "./du-lieu";
import { type DiemDoHienTrang, type GhiChuHienTruong, type KetQuaDoLuu, type NhomGhiChu } from "../../mo-hinh";

export type CongCu = "CHON" | "KEO" | "PHONG_KHUNG" | "QUET" | "DO_DAI" | "DO_DT" | "TOA_DO" | "GHI_CHU" | "KHUNG_IN";
export const CONG_CU: { ma: CongCu; ten: string; ky: string; goiY: string }[] = [
  { ma: "CHON", ten: "Chọn, thông tin", ky: "⌖", goiY: "Bấm vào thửa / phần tử để xem thông tin (kéo để di chuyển). Ở công cụ khác: chuột phải để kết thúc lệnh, trở về Chọn" },
  { ma: "KEO", ten: "Di chuyển", ky: "✋", goiY: "Kéo để di chuyển bản đồ" },
  { ma: "PHONG_KHUNG", ten: "Phóng theo khung", ky: "⬚", goiY: "Kéo một khung chữ nhật để phóng tới vùng đó" },
  { ma: "QUET", ten: "Chọn nhiều thửa (quét khung)", ky: "▦", goiY: "Kéo khung để chọn các thửa có tâm nằm trong khung; giữ Shift để chọn thêm" },
  { ma: "DO_DAI", ten: "Đo khoảng cách", ky: "📏", goiY: "Bấm các điểm; bấm đúp hoặc chuột phải để kết thúc (chuột phải lần nữa: thoát lệnh); Esc để xóa" },
  { ma: "DO_DT", ten: "Đo diện tích", ky: "▱", goiY: "Bấm các đỉnh vùng; bấm đúp hoặc chuột phải để khép vùng (chuột phải lần nữa: thoát lệnh); Esc để xóa" },
  { ma: "TOA_DO", ten: "Tọa độ điểm", ky: "⌗", goiY: "Bấm để lấy tọa độ VN-2000 của điểm (bắt đỉnh nếu bật)" },
  { ma: "KHUNG_IN", ten: "Vẽ khung in", ky: "⎙", goiY: "Kéo khung chữ nhật quanh vùng cần in → Xuất PDF tiến độ với “Phạm vi in: Khung đã vẽ”" },
  { ma: "GHI_CHU", ten: "Ghi chú hiện trường", ky: "📌", goiY: "Bấm vị trí để thêm ghi chú (vướng mắc, mộ, công trình chưa kiểm đếm…); ghi chú dạng đường: đo khoảng cách rồi bấm “Lưu làm ghi chú”" },
];
/** Màu ghi chú hiện trường theo nhóm (vẽ trên bản đồ, chú giải). */
export const MAU_GHI_CHU: Record<NhomGhiChu, string> = { VUONG_MAC: "#d0021b", MO: "#6a3fb5", CONG_TRINH: "#e07b00", KHAC: "#2f6bd0" };
export const so = (v: number, le = 2) => v.toLocaleString("vi-VN", { minimumFractionDigits: le, maximumFractionDigits: le });
export const docLuu = <T,>(k: string, mac: T): T => {
  try {
    const s = localStorage.getItem(k);
    return s ? (JSON.parse(s) as T) : mac;
  } catch {
    return mac;
  }
};
export const ghiLuu = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* bỏ qua */
  }
};

/** Ảnh nền trực tuyến (vệ tinh) — tùy chọn theo dự án, trên máy này; mặc định tắt. */
export interface CaiDatAnhNen {
  bat: boolean;
  /** ESRI | OSM | TUY_CHINH */
  nguon: string;
  url: string;
  /** Độ đậm ảnh 0,2–1 */
  doMo: number;
  /** Kinh tuyến trục của bản đồ (độ thập phân) — Sơn La 104°00′ (TT 973/2001/TT-TCĐC) */
  kt: number;
  mui: 3 | 6;
  /** Dịch ảnh (m) theo Đông, Bắc để khớp bản đồ */
  dx: number;
  dy: number;
  /** Mức phóng ảnh tối đa tải về (0 = theo nguồn); cao hơn thì phóng to ảnh mức này */
  mucToiDa?: number;
}
export const ANH_NEN_MAC_DINH: CaiDatAnhNen = { bat: false, nguon: "ESRI", url: "", doMo: 1, kt: 104, mui: 3, dx: 0, dy: 0, mucToiDa: 0 };
export const KHOA_DONG_Y_ANH = "gpmb-anh-nen-dong-y";
/** 1.0.9: cài đặt ảnh nền đã lưu của bản đồ dự án (dùng khi xuất PDF có nền ảnh vệ tinh). */
export const docCaiDatAnhNen = (khoaLuu?: string): CaiDatAnhNen => ({ ...ANH_NEN_MAC_DINH, ...docLuu<Partial<CaiDatAnhNen>>(`gpmb-ban-do-${khoaLuu ?? "chung"}-anh-nen`, {}) });
export const nguonAnh = (c: CaiDatAnhNen) => (c.nguon === "TUY_CHINH" ? { ma: "TUY_CHINH", ten: "Tùy chỉnh", url: c.url.trim(), ghiNguon: `Ảnh: ${(() => { try { return new URL(c.url.trim().replace(/[{}]/g, "")).host; } catch { return "nguồn tùy chỉnh"; } })()}`, mucToiDa: 20 } : NGUON_ANH_NEN.find((n) => n.ma === c.nguon) ?? NGUON_ANH_NEN[0]!);


/** Props của KhungVe — K-4: tách để ve-ban-do.ts dùng chung. */
export interface KhungVeProps {
  dl: DuLieuBanDo;
  vungChon: string[];
  /** Chế độ chọn thửa: bấm thửa để thêm / bỏ khỏi phạm vi thu hồi */
  bamThua?: (t: ThuaBanDo) => void;
  thuaChon: Set<string>;
  thuHoi: Map<string, DienTichThuHoi>;
  khoaThua: (t: ThuaBanDo) => string;
  chon: ThuaBanDo | null;
  setChon: (t: ThuaBanDo | null) => void;
  daLienKet: Map<string, Ho>;
  ttThua: Map<string, TrangThaiGpmb>;
  /** 1.2.0 (D1): mã thửa bản đồ thuộc dự án/đợt đã bàn giao đất trên thực địa cho chủ đầu tư (Mẫu 06 NĐ 102/2024) — viền xanh đậm */
  thuaDaGiaoCdt?: Set<string>;
  /** Khóa lưu tùy chọn hiển thị (lớp tắt, nền) theo dự án, trên máy này. */
  khoaLuu?: string;
  /** Ranh GPMB nhập ngoài (bảng mốc, DGN khác, vẽ) — vẽ như ranh đã chọn. */
  ranhThem?: Diem[][][];
  /** Có: khi vẽ vùng (công cụ đo diện tích) hiện nút "Dùng làm ranh GPMB". */
  luuVung?: (vong: Diem[]) => void;
  /** Bật công cụ vẽ vùng từ bên ngoài (nút "Vẽ ranh trên bản đồ"). */
  batVeVung?: number;
  /** Bật công cụ ghi chú hiện trường từ bên ngoài (nút "+ Ghi chú"). */
  batGhiChu?: number;
  /** Quét khung chọn nhiều thửa (hạng mục 3 docs/08 §9): trả về thửa có tâm nhãn trong khung; them = giữ Shift. */
  quet?: (ds: ThuaBanDo[], them: boolean) => void;
  /** Khóa (khoaThua) các thửa đang chọn bằng quét khung — tô nổi. */
  thuaQuet?: Set<string>;
  /** Phóng tới thửa (tìm thửa/chủ): đổi `n` để phóng lại. */
  phongToi?: { vong: Diem[][]; n: number; vua?: boolean } | null;
  /** Lớp phủ của dự án: ghi chú hiện trường, điểm đo hiện trạng, kết quả đo đã lưu, kết quả so sánh hai bản đồ. */
  lopPhu?: { ghiChu: GhiChuHienTruong[]; diemDo: DiemDoHienTrang[]; ketQuaDo: KetQuaDoLuu[]; soSanh: { vong: Diem[][]; mau: string; net?: number[] }[] };
  themGhiChu?: (loai: "DIEM" | "DUONG", diem: Diem[]) => void;
  luuDo?: (loai: "DAI" | "DT", diem: Diem[], giaTri: number) => void;
  /** Xã, phường của dự án — tô đậm ranh xã này trên lớp ranh giới xã */
  xaDuAn?: string;
  /** 1.0.7: ghi phạm vi đang nhìn (tọa độ bản đồ) mỗi lần vẽ — dùng cho "In theo khung đang xem". */
  khungNhin?: { current: { minX: number; minY: number; maxX: number; maxY: number } | null };
  /** 1.3.1: điểm tọa độ tuyến giá đất ghi trong phụ biểu NQ 28/2026 (đã đổi sang VN-2000) — lớp tham khảo */
  tuyenGia?: { nhan: string; diem: Diem[] }[];
  /** 1.0.7: khung in vẽ bằng chuột (công cụ "Vẽ khung in") — hiện nét đứt cam; null = chưa vẽ. */
  khungIn?: { minX: number; minY: number; maxX: number; maxY: number } | null;
  datKhungIn?: (r: { minX: number; minY: number; maxX: number; maxY: number } | null) => void;
}
