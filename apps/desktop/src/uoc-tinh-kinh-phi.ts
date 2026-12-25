/**
 * 1.4.5 (S4) — Ước tính kinh phí bồi thường về đất ngay từ khâu lập dự án, từ bản đồ: thửa trong phạm vi thu hồi (ranh),
 * loại đất ghi trên bản đồ, diện tích thu hồi hình học, xã chứa thửa, bảng giá đất NQ 152/2025/NQ-HĐND (theo kỳ áp dụng,
 * gồm sửa đổi NQ 28/2026) × hệ số điều chỉnh giá đất của dự án (nếu đã nhập kèm văn bản).
 * - Đất nông nghiệp (Bảng 01–04): giá theo xã, loại đất — tính được.
 * - Đất ở, TMDV, SXKD (Bảng 05–07): giá theo tuyến đường, vị trí — bản đồ chưa xác định được → chỉ nêu KHOẢNG thấp nhất –
 *   cao nhất của xã trong bảng, không cộng vào tổng "đã có giá".
 * - Loại đất không có trong bảng giá của xã (đất giao thông, thủy lợi, sông suối, đất công…) hoặc thửa thiếu loại đất →
 *   "Thiếu căn cứ", không tự gán giá.
 * - Tài sản, cây trồng, hỗ trợ, tái định cư: KHÔNG ước tính (không có tỷ lệ có căn cứ) — người dùng nhập số tiền kèm căn cứ.
 * Kết quả là số THAM KHẢO cho lập dự án, không thay phương án bồi thường (giá đất cụ thể, vị trí, nguồn gốc đất xác định khi kiểm đếm).
 */
import { D } from "@gpmb/core";
import type Decimal from "decimal.js";
import type { BangGiaDat } from "./du-lieu";
import { khongDau } from "./tim-kiem";

export interface ThuaUocTinh {
  loaiDat: string | null;
  dienTich: number;
  xa: string;
}

export type TrangThaiUocTinh = "CO_GIA" | "KHOANG" | "THIEU";

export interface NhomUocTinh {
  xa: string;
  loaiDat: string;
  soThua: number;
  dienTich: Decimal;
  trangThai: TrangThaiUocTinh;
  /** Đồng/m² (đã đổi từ nghìn đồng/m², đã nhân hệ số dự án). */
  donGia?: Decimal;
  thanhTien?: Decimal;
  /** KHOANG: giá thấp nhất – cao nhất của xã (đồng/m²) và thành tiền tương ứng. */
  khoang?: { min: Decimal; max: Decimal; tienMin: Decimal; tienMax: Decimal };
  nguon: string;
}

export interface KetQuaUocTinh {
  nhom: NhomUocTinh[];
  tongCoGia: Decimal;
  dtCoGia: Decimal;
  khoangMin: Decimal;
  khoangMax: Decimal;
  dtKhoang: Decimal;
  dtThieu: Decimal;
  heSo?: { heSo: string; vanBan: string };
}

const MA_DAT_O = ["ONT", "ODT"];
const MA_TMD = ["TMD"];
const MA_SKC = ["SKC"];

const chuan = (s: string) => khongDau(s).replace(/\s+/g, " ").trim();

/** Tên xã trong bảng giá khớp tên xã đã cho (không dấu, bỏ tiền tố "xã/phường"). */
export function xaTrongBang(bang: BangGiaDat, xa: string): string | null {
  const bo = (s: string) => chuan(s).replace(/^(xa|phuong|thi tran)\s+/, "");
  const x = bo(xa);
  return bang.danh_muc_xa.find((t) => bo(t) === x) ?? null;
}

/** Giá đất NN của xã theo loại đất (nghìn đ/m²): khớp mã; LUN → LU*; BHK, NHK → HNK (như đối chiếu giá kiem-tra-pa.ts). */
function giaNN(bang: BangGiaDat, xa: string, ma: string) {
  const ds = bang.dat_nong_nghiep.filter((r) => r.xa === xa);
  return ds.find((r) => r.loai_dat === ma) ?? (ma === "LUN" ? ds.find((r) => r.loai_dat.startsWith("LU")) : undefined) ?? (["BHK", "NHK"].includes(ma) ? ds.find((r) => r.loai_dat === "HNK") : undefined);
}

function khoangTuyen(bang: BangGiaDat, xa: string, ma: string): { min: number; max: number; nguon: string } | null {
  const bangs = MA_DAT_O.includes(ma) ? [["05", bang.dat_o]] as const : MA_TMD.includes(ma) ? [["06", bang.dat_tmdv]] as const : MA_SKC.includes(ma) ? [["07", bang.dat_skc]] as const : null;
  if (!bangs) return null;
  const g: number[] = [];
  for (const [, ds] of bangs) for (const r of ds) if (r.xa === xa) for (const v of r.vt) if (v != null && v > 0) g.push(v);
  if (!g.length) return null;
  return { min: Math.min(...g), max: Math.max(...g), nguon: `Bảng ${bangs[0][0]}, ${xa}: giá theo tuyến, vị trí (VT1–VT5) — cần xác định tuyến, vị trí từng thửa` };
}

export function uocTinhKinhPhiDat(ds: ThuaUocTinh[], bang: BangGiaDat, heSoDuAn?: { heSo: string; vanBan: string } | null): KetQuaUocTinh {
  const hs = heSoDuAn && !D(heSoDuAn.heSo).eq(1) ? heSoDuAn : undefined;
  const nhan = hs ? D(hs.heSo) : D(1);
  const vb = bang.van_ban || "NQ 152/2025/NQ-HĐND";
  const gom = new Map<string, { xa: string; loaiDat: string; soThua: number; dienTich: Decimal }>();
  for (const t of ds) {
    if (!(t.dienTich > 0)) continue;
    const loai = (t.loaiDat ?? "").trim().toUpperCase() || "(chưa có loại đất)";
    const xa = (t.xa && xaTrongBang(bang, t.xa)) || t.xa;
    const k = `${xa}|${loai}`;
    const g = gom.get(k) ?? { xa, loaiDat: loai, soThua: 0, dienTich: D(0) };
    g.soThua++;
    g.dienTich = g.dienTich.plus(D(t.dienTich));
    gom.set(k, g);
  }
  const nhom: NhomUocTinh[] = [];
  for (const g of gom.values()) {
    const dt = g.dienTich.toDecimalPlaces(1);
    const xaBang = g.xa ? xaTrongBang(bang, g.xa) : null;
    const base = { xa: g.xa || "(chưa xác định xã)", loaiDat: g.loaiDat, soThua: g.soThua, dienTich: dt };
    if (!xaBang) { nhom.push({ ...base, trangThai: "THIEU", nguon: `Thiếu căn cứ: xã không có trong danh mục ${vb}` }); continue; }
    const nn = giaNN(bang, xaBang, g.loaiDat);
    if (nn) {
      const donGia = D(nn.gia).mul(1000).mul(nhan);
      nhom.push({ ...base, xa: xaBang, trangThai: "CO_GIA", donGia, thanhTien: dt.mul(donGia).toDecimalPlaces(0), nguon: `${vb}, Bảng ${nn.bang}, STT ${nn.stt}, ${xaBang}, ${nn.loai_dat}: ${nn.gia} nghìn đ/m²${hs ? ` × hệ số ${hs.heSo} (${hs.vanBan})` : ""}` });
      continue;
    }
    const kh = khoangTuyen(bang, xaBang, g.loaiDat);
    if (kh) {
      const min = D(kh.min).mul(1000).mul(nhan), max = D(kh.max).mul(1000).mul(nhan);
      nhom.push({ ...base, xa: xaBang, trangThai: "KHOANG", khoang: { min, max, tienMin: dt.mul(min).toDecimalPlaces(0), tienMax: dt.mul(max).toDecimalPlaces(0) }, nguon: `${vb}, ${kh.nguon}${hs ? `; × hệ số ${hs.heSo} (${hs.vanBan})` : ""}` });
      continue;
    }
    nhom.push({ ...base, xa: xaBang, trangThai: "THIEU", nguon: g.loaiDat.startsWith("(") ? "Thiếu căn cứ: thửa chưa có loại đất trên bản đồ" : `Thiếu căn cứ: ${vb} không có giá loại đất ${g.loaiDat} tại ${xaBang} (đất công, giao thông, thủy lợi… — xác định theo hồ sơ)` });
  }
  const thuTu: Record<TrangThaiUocTinh, number> = { CO_GIA: 0, KHOANG: 1, THIEU: 2 };
  nhom.sort((a, b) => a.xa.localeCompare(b.xa, "vi") || thuTu[a.trangThai] - thuTu[b.trangThai] || a.loaiDat.localeCompare(b.loaiDat));
  const cong = (f: (n: NhomUocTinh) => Decimal | undefined, loc: TrangThaiUocTinh) => nhom.filter((n) => n.trangThai === loc).reduce((s, n) => s.plus(f(n) ?? 0), D(0));
  return {
    nhom,
    tongCoGia: cong((n) => n.thanhTien, "CO_GIA"),
    dtCoGia: cong((n) => n.dienTich, "CO_GIA"),
    khoangMin: cong((n) => n.khoang?.tienMin, "KHOANG"),
    khoangMax: cong((n) => n.khoang?.tienMax, "KHOANG"),
    dtKhoang: cong((n) => n.dienTich, "KHOANG"),
    dtThieu: cong((n) => n.dienTich, "THIEU"),
    ...(hs ? { heSo: hs } : {}),
  };
}

/** Khoản người dùng nhập (tài sản, hỗ trợ, TĐC, chi phí tổ chức…): bắt buộc căn cứ — không có thì không cộng. */
export interface KhoanNhapUocTinh {
  noiDung: string;
  soTien: string;
  canCu: string;
}
export function tongKhoanNhap(ds: KhoanNhapUocTinh[]): { tong: Decimal; thieuCanCu: number } {
  let tong = D(0), thieu = 0;
  for (const k of ds) {
    if (!k.soTien.trim()) continue;
    if (!k.canCu.trim()) { thieu++; continue; }
    tong = tong.plus(D(k.soTien.replace(/\./g, "").replace(",", ".")));
  }
  return { tong, thieuCanCu: thieu };
}
