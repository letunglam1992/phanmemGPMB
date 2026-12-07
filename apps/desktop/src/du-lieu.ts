/** Dữ liệu chính sách, đơn giá (đọc từ policy/ — đã trích xuất và đối chiếu, docs/07). */
import { useEffect, useMemo, useState } from "react";
import type { BoChinhSach } from "@gpmb/core";
import goi from "../../../policy/goi/sonla-2026-03-31.json";
import goi64 from "../../../policy/goi/sonla-2026-10-06.json";

export const BO_CHINH_SACH: Record<string, BoChinhSach> = {
  "sonla-2026-03-31": goi as unknown as BoChinhSach,
  /** QĐ 64/2026/QĐ-UBND (hiệu lực 06/10/2026): hệ số chuyển đổi nghề theo tổ, thôn; k11 Đ6 QĐ 14/2026 sửa đổi */
  "sonla-2026-10-06": goi64 as unknown as BoChinhSach,
};

export interface DongDonGia {
  nguon: "QĐ32" | "PL VIII" | "PL V";
  ma: string;
  nhom: string;
  ten: string;
  donVi: string;
  donGia: number;
  matDo: number | null;
  trang: number;
  /** Văn bản ban hành đơn giá — dòng nạp theo gói chính sách (gói thay bảng có sẵn); trống = bảng có sẵn trong phần mềm */
  canCu?: string;
}

// 1.3.13 (K-3): bảng đơn giá có sẵn (QĐ 32/2025, PL VIII, PL V QĐ 106/2025 ≈ 285 KB) tách khỏi khối chính — nạp khi cần
let donGiaSan: DongDonGia[] | null = null;
let dangNap: Promise<DongDonGia[]> | null = null;
export function napDonGia(): Promise<DongDonGia[]> {
  if (donGiaSan) return Promise.resolve(donGiaSan);
  return (dangNap ??= import("./don-gia-co-san").then((m) => (donGiaSan = m.DON_GIA)));
}
/** Bảng đơn giá có sẵn đã nạp (gọi `napDonGia()` trước); chưa nạp thì báo lỗi thay vì trả bảng rỗng. */
export function donGiaDaNap(): DongDonGia[] {
  if (!donGiaSan) throw new Error("Chưa nạp bảng đơn giá — gọi napDonGia() trước");
  return donGiaSan;
}

export interface BangGiaDat {
  van_ban: string;
  danh_muc_xa: string[];
  dat_nong_nghiep: { bang: string; stt: number; xa: string; loai_dat: string; gia: number }[];
  dat_o: DongGiaTuyen[];
  dat_tmdv: DongGiaTuyen[];
  dat_skc: DongGiaTuyen[];
  dat_kcn_ccn: { bang: string; loai_dat: string; ten: string; xa: string; gia: number }[];
  /** 1.3.1: giá đất nghĩa trang, nhà tang lễ, cơ sở hỏa táng (phụ biểu NQ 28/2026) */
  dat_ntd?: { bang: string; loai_dat: string; ten: string; xa: string; gia: number; van_ban?: string }[];
  /** 1.3.1: bảng đã áp dụng NQ 28/2026 (lưu ý về nguồn dữ liệu, cờ) */
  luu_y?: string;
  nq28?: boolean;
  /** 1.3.2: bảng gộp hai kỳ — ngày hiệu lực NQ 28 (dòng có `ky` chỉ đúng một kỳ) */
  nq28_tu?: string;
}
export interface DongGiaTuyen {
  bang: string;
  loai_dat: string;
  xa: string;
  stt: string;
  nhom: string;
  tuyen: string;
  vt: (number | null)[];
  canh_bao: string[];
  /** 1.3.1: dòng bổ sung / sửa tên theo văn bản sửa đổi (vd. "NQ 28/2026/NQ-HĐND, Phụ lục I") — trống = NQ 152 */
  van_ban?: string;
  /** 1.3.1: điểm tọa độ ghi trong phụ biểu NQ 28 ([vĩ độ, kinh độ] WGS-84) — đầu, cuối, giữa tuyến; tham khảo */
  toa_do?: [number, number][];
  /** 1.3.2: bảng gộp hai kỳ (kiểm tra phương án) — dòng chỉ đúng trước ("TRUOC": tuyến bãi bỏ) hoặc từ ("TU": tuyến bổ sung) ngày hiệu lực NQ 28 */
  ky?: "TRUOC" | "TU";
}

let bangGia: Promise<BangGiaDat> | null = null;
/** Bảng giá đất NQ 152 (~2 MB) nạp khi cần. */
export function napBangGiaDat(): Promise<BangGiaDat> {
  bangGia ??= import("../../../policy/nguon/nq152-2025-bang-gia-dat.json").then((m) => (m.default ?? m) as unknown as BangGiaDat);
  return bangGia;
}

let suaNq28: Promise<import("./bang-gia-nq28").SuaBangGia> | null = null;
/** 1.3.1: dữ liệu NQ 28/2026 sửa đổi, bổ sung bảng giá đất NQ 152. */
export function napSuaNq28() {
  suaNq28 ??= import("../../../policy/nguon/nq28-2026-sua-bang-gia-dat.json").then((m) => (m.default ?? m) as unknown as import("./bang-gia-nq28").SuaBangGia);
  return suaNq28;
}

/** Bảng đơn giá, bảng giá đất nạp kèm gói chính sách (goi-chinh-sach.ts dangKyGoi), theo khóa bộ chính sách. */
export const DON_GIA_GOI: Record<string, DongDonGia[]> = {};
export const BANG_GIA_GOI: Record<string, BangGiaDat> = {};

/**
 * Bảng đơn giá dùng cho dự án theo bộ chính sách: gói có bảng đơn giá thì thay các nhóm (QĐ32 — nhà, công trình; PL VIII —
 * cây trồng, thủy sản; PL V — di chuyển vật nuôi) có trong gói; nhóm gói không có giữ bảng có sẵn.
 */
/** Bảng đơn giá theo bộ chính sách (gói có bảng đơn giá thì thay nhóm tương ứng); cần bảng có sẵn đã nạp (`napDonGia`). */
export function donGiaTheoBo(khoa?: string, san: DongDonGia[] = donGiaDaNap()): DongDonGia[] {
  const g = khoa ? DON_GIA_GOI[khoa] : undefined;
  if (!g?.length) return san;
  const thay = new Set(g.map((r) => r.nguon));
  return [...san.filter((r) => !thay.has(r.nguon)), ...g];
}

/** Hook: bảng đơn giá theo bộ; `null` trong lúc nạp. */
export function useDonGiaTheoBo(khoa?: string): DongDonGia[] | null {
  const [san, setSan] = useState<DongDonGia[] | null>(donGiaSan);
  useEffect(() => {
    if (!san) void napDonGia().then(setSan);
  }, [san]);
  return useMemo(() => (san ? donGiaTheoBo(khoa, san) : null), [khoa, san]);
}

/** Bảng giá đất theo bộ chính sách: gói có bảng giá đất thì dùng bảng của gói, không thì bảng NQ 152 có sẵn. */
export function napBangGiaDatTheoBo(khoa?: string, ngay?: string): Promise<BangGiaDat> {
  const g = khoa ? BANG_GIA_GOI[khoa] : undefined;
  if (g) return Promise.resolve(g);
  // 1.3.1: bảng có sẵn — áp dụng NQ 28/2026 theo ngày (trống = không áp dụng, giữ NQ 152 nguyên bản)
  if (!ngay) return napBangGiaDat();
  return Promise.all([napBangGiaDat(), napSuaNq28(), import("./bang-gia-nq28")]).then(([b, s, m]) => m.bangGiaTheoNgay(b, s, ngay));
}

/** 1.3.1: kiểm tra phương án — chấp nhận giá của cả hai kỳ (trước / từ 01/11/2026). Gói có bảng riêng thì dùng bảng gói. */
export function napBangGiaKiemTra(khoa?: string): Promise<BangGiaDat> {
  const g = khoa ? BANG_GIA_GOI[khoa] : undefined;
  if (g) return Promise.resolve(g);
  return Promise.all([napBangGiaDat(), napSuaNq28(), import("./bang-gia-nq28")]).then(([b, s, m]) => m.bangGiaHaiKy(b, s));
}

/** Danh mục 75 xã, phường (NQ 152) — bản rút gọn nạp sẵn để chọn địa bàn. */
export { default as DANH_MUC_XA } from "./danh-muc-xa.json";
