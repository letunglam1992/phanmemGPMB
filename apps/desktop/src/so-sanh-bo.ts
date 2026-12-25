/**
 * 1.4.5 (S5) — So sánh hai bộ chính sách trước khi áp dụng văn bản mới: tham số chính sách (tỷ lệ, mức, hạn mức, căn cứ),
 * bảng đơn giá (nhà, công trình QĐ 32; cây trồng, thủy sản PL VIII; vật nuôi PL V) và bảng giá đất (NQ 152 hoặc bảng kèm gói).
 * Chỉ so sánh dữ liệu có trong máy, không đánh giá đúng sai — cán bộ đối chiếu văn bản gốc. Chênh lệch tiền từng hộ khi chuyển
 * bộ đã có ở "Chuyển sang bộ khác…" (chuyen-bo.ts).
 */
import type { BangGiaDat, DongDonGia } from "./du-lieu";

export type LoaiKhac = "THEM" | "BO" | "DOI";
export interface DongKhac {
  nhom: string;
  khoa: string;
  loai: LoaiKhac;
  cu: string;
  moi: string;
}

const hien = (v: unknown): string => (v === undefined ? "" : v === null ? "(trống)" : typeof v === "object" ? JSON.stringify(v) : String(v));
/** Khóa ghép phần tử mảng theo mã nếu có (ma, id, maDonGia), không thì theo vị trí. */
const khoaPhanTu = (x: unknown, i: number): string => {
  if (x && typeof x === "object") {
    const o = x as Record<string, unknown>;
    for (const k of ["ma", "id", "maDonGia", "khoa"]) if (typeof o[k] === "string" || typeof o[k] === "number") return `[${k}=${o[k]}]`;
  }
  return `[${i}]`;
};

/** So sánh sâu hai đối tượng JSON; mỗi lá khác nhau một dòng. Bỏ qua trường chỉ để nhận diện bộ (ma, ten, trangThai). */
export function soSanhThamSo(a: unknown, b: unknown, nhom = "Tham số chính sách"): DongKhac[] {
  const out: DongKhac[] = [];
  const BO_QUA = new Set(["ma", "ten", "trangThai"]);
  const di = (x: unknown, y: unknown, duong: string) => {
    if (JSON.stringify(x) === JSON.stringify(y)) return;
    if (x === undefined) return void out.push({ nhom, khoa: duong, loai: "THEM", cu: "", moi: hien(y) });
    if (y === undefined) return void out.push({ nhom, khoa: duong, loai: "BO", cu: hien(x), moi: "" });
    if (Array.isArray(x) && Array.isArray(y)) {
      const mx = new Map(x.map((v, i) => [khoaPhanTu(v, i), v]));
      const my = new Map(y.map((v, i) => [khoaPhanTu(v, i), v]));
      for (const k of new Set([...mx.keys(), ...my.keys()])) di(mx.get(k), my.get(k), duong + k);
      return;
    }
    if (x && y && typeof x === "object" && typeof y === "object" && !Array.isArray(x) && !Array.isArray(y)) {
      const ox = x as Record<string, unknown>, oy = y as Record<string, unknown>;
      for (const k of new Set([...Object.keys(ox), ...Object.keys(oy)])) if (!(duong === "" && BO_QUA.has(k))) di(ox[k], oy[k], duong ? `${duong}.${k}` : k);
      return;
    }
    out.push({ nhom, khoa: duong, loai: "DOI", cu: hien(x), moi: hien(y) });
  };
  di(a, b, "");
  return out;
}

export function soSanhDonGia(a: DongDonGia[], b: DongDonGia[]): DongKhac[] {
  const k = (r: DongDonGia) => `${r.nguon} ${r.ma}`;
  const ma = new Map(a.map((r) => [k(r), r]));
  const mb = new Map(b.map((r) => [k(r), r]));
  const out: DongKhac[] = [];
  const mo = (r: DongDonGia) => `${r.ten} — ${r.donGia.toLocaleString("vi-VN")} đ/${r.donVi}${r.matDo != null ? `, mật độ ${r.matDo}` : ""}${r.canCu ? ` (${r.canCu})` : ""}`;
  for (const key of new Set([...ma.keys(), ...mb.keys()])) {
    const x = ma.get(key), y = mb.get(key);
    const nhom = `Đơn giá ${(x ?? y)!.nguon}`;
    if (!x) out.push({ nhom, khoa: key, loai: "THEM", cu: "", moi: mo(y!) });
    else if (!y) out.push({ nhom, khoa: key, loai: "BO", cu: mo(x), moi: "" });
    else if (x.donGia !== y.donGia || x.matDo !== y.matDo || x.donVi !== y.donVi || x.ten !== y.ten) out.push({ nhom, khoa: key, loai: "DOI", cu: mo(x), moi: mo(y) });
  }
  return out;
}

export function soSanhBangGiaDat(a: BangGiaDat, b: BangGiaDat): DongKhac[] {
  const out: DongKhac[] = [];
  const so = <T,>(nhom: string, da: T[], db: T[], k: (r: T) => string, gt: (r: T) => string) => {
    const ma = new Map(da.map((r) => [k(r), r]));
    const mb = new Map(db.map((r) => [k(r), r]));
    for (const key of new Set([...ma.keys(), ...mb.keys()])) {
      const x = ma.get(key), y = mb.get(key);
      if (!x) out.push({ nhom, khoa: key, loai: "THEM", cu: "", moi: gt(y!) });
      else if (!y) out.push({ nhom, khoa: key, loai: "BO", cu: gt(x), moi: "" });
      else if (gt(x) !== gt(y)) out.push({ nhom, khoa: key, loai: "DOI", cu: gt(x), moi: gt(y) });
    }
  };
  so("Giá đất nông nghiệp", a.dat_nong_nghiep, b.dat_nong_nghiep, (r) => `${r.xa} — ${r.loai_dat}`, (r) => `${r.gia} nghìn đ/m²`);
  const tuyen = (r: BangGiaDat["dat_o"][number]) => `${r.xa} — Bảng ${r.bang} STT ${r.stt}: ${r.tuyen}`;
  const vt = (r: BangGiaDat["dat_o"][number]) => r.vt.map((v, i) => `VT${i + 1} ${v ?? "—"}`).join(", ");
  so("Giá đất ở", a.dat_o, b.dat_o, tuyen, vt);
  so("Giá đất TMDV", a.dat_tmdv, b.dat_tmdv, tuyen, vt);
  so("Giá đất SXKD", a.dat_skc, b.dat_skc, tuyen, vt);
  so("Giá đất KCN, CCN", a.dat_kcn_ccn, b.dat_kcn_ccn, (r) => `${r.xa} — ${r.ten}`, (r) => `${r.gia} nghìn đ/m²`);
  return out;
}

export const TEN_LOAI_KHAC: Record<LoaiKhac, string> = { THEM: "Bổ sung", BO: "Bãi bỏ", DOI: "Thay đổi" };
