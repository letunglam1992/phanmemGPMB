/**
 * 1.4.5 (S1) — Rà soát bất thường giữa các hồ sơ: chỉ để cán bộ XEM LẠI, phần mềm không kết luận sai phạm, không chặn.
 * - LECH_MAT_DO: mật độ cây thực tế (số cây / DT thu hồi của thửa) của một loài cao bất thường so với các thửa khác trong dự án.
 * - LECH_GIA_TRI: giá trị tài sản trên 1 m² thu hồi của hộ cao bất thường so với các hộ khác trong dự án.
 *   "Cao bất thường" = lớn hơn Q3 + 3 × IQR (khoảng tứ phân vị) của dự án, cần ít nhất SO_MAU_TOI_THIEU mẫu. Đây là ngưỡng
 *   thống kê để soát số liệu, KHÔNG phải quy định; số liệu đúng theo biên bản kiểm đếm thì giữ nguyên.
 * - THUA_DU_AN_KHAC: cùng xã, tờ, thửa đã có trong hồ sơ của dự án khác (thu hồi chồng lấn hay nhập trùng).
 * - LOAI_DAT_BD: loại đất trong hồ sơ khác loại đất đọc từ bản đồ khi tạo/gắn thửa.
 */
import { D } from "@gpmb/core";
import type Decimal from "decimal.js";
import type { DuAn, Ho } from "./mo-hinh";
import type { KetQuaHo } from "./tinh-ho";
import { hienSo, laSoMay } from "./so";

export const SO_MAU_TOI_THIEU = 8;
export const HE_SO_IQR = 3;

export interface BatThuong {
  quyTac: "LECH_MAT_DO" | "LECH_GIA_TRI" | "THUA_DU_AN_KHAC" | "LOAI_DAT_BD";
  h: Ho;
  thuaId?: string;
  noiDung: string;
}

const so = (v: string | undefined) => (v && laSoMay(v) ? D(v) : null);
const chuanSo = (s: string) => s.trim().replace(/^0+(?=\d)/, "");
const chuanXa = (s: string | undefined) => (s ?? "").normalize("NFC").toLowerCase().replace(/^(xã|phường|thị trấn)\s+/, "").trim();
export const khoaThuaXa = (xa: string | undefined, soTo: string, soThua: string) => (soTo.trim() && soThua.trim() && chuanXa(xa) ? `${chuanXa(xa)}|${chuanSo(soTo)}/${chuanSo(soThua)}` : null);

/** Phân vị theo nội suy tuyến tính trên dãy đã sắp xếp tăng dần. */
export function phanVi(ds: Decimal[], p: number): Decimal {
  const vt = D(ds.length - 1).mul(p);
  const i = vt.floor().toNumber();
  const j = Math.min(i + 1, ds.length - 1);
  return ds[i]!.plus(ds[j]!.minus(ds[i]!).mul(vt.minus(i)));
}

/** Ngưỡng trên Q3 + 3 × IQR; null khi chưa đủ mẫu hoặc mọi mẫu bằng nhau. */
export function nguongTren(gt: Decimal[]): { nguong: Decimal; q3: Decimal; n: number } | null {
  if (gt.length < SO_MAU_TOI_THIEU) return null;
  const s = [...gt].sort((a, b) => a.cmp(b));
  const q1 = phanVi(s, 0.25), q3 = phanVi(s, 0.75);
  const iqr = q3.minus(q1);
  if (iqr.lte(0)) return null;
  return { nguong: q3.plus(iqr.mul(HE_SO_IQR)), q3, n: s.length };
}

/** Chỉ mục xã|tờ/thửa → hồ sơ (mọi dự án, bỏ thùng rác) — xây một lần ở ngữ cảnh chung. */
export function chiMucThua(dsDuAn: DuAn[], hos: Ho[]): Map<string, { h: Ho; duAn: DuAn }[]> {
  // dự án tập huấn (bản sao dữ liệu mẫu) không tính là chồng lấn
  const da = new Map(dsDuAn.filter((d) => !d.daXoa && !d.tapHuan).map((d) => [d.id, d]));
  const m = new Map<string, { h: Ho; duAn: DuAn }[]>();
  for (const h of hos) {
    const d = da.get(h.duAnId);
    if (!d || h.daXoa) continue;
    for (const t of h.thua) {
      const k = khoaThuaXa(d.xa, t.soTo, t.soThua);
      if (k && !(m.get(k) ?? []).some((x) => x.h.id === h.id)) m.set(k, [...(m.get(k) ?? []), { h, duAn: d }]);
    }
  }
  return m;
}

const tenThua = (t: { soThua: string; soTo: string }) => `thửa ${t.soThua} tờ ${t.soTo}`;

export function ratSoatBatThuong(duAn: DuAn, kq: { h: Ho; k: KetQuaHo }[], thuaMoiDuAn?: Map<string, { h: Ho; duAn: DuAn }[]>): BatThuong[] {
  const out: BatThuong[] = [];

  // Mật độ cây thực tế theo loài (mã đơn giá), đơn vị cây
  const theoLoai = new Map<string, { h: Ho; thuaId: string; ten: string; t: { soThua: string; soTo: string }; md: Decimal }[]>();
  for (const { h } of kq)
    for (const ts of h.taiSan) {
      if (ts.loai !== "CAY" || ts.khongBtHt || ts.donVi === "m²" || ts.donVi === "m") continue;
      const t = h.thua.find((x) => x.id === ts.thuaId);
      const sl = so(ts.soLuong), dt = so(t?.dienTichThuHoi);
      if (!t || !sl || !dt || dt.lte(0) || sl.lte(0)) continue;
      const k = (ts.maDonGia || ts.ten).trim();
      if (!k) continue;
      theoLoai.set(k, [...(theoLoai.get(k) ?? []), { h, thuaId: t.id, ten: ts.ten, t, md: sl.div(dt).mul(10000) }]);
    }
  for (const ds of theoLoai.values()) {
    const ng = nguongTren(ds.map((x) => x.md));
    if (!ng) continue;
    for (const x of ds)
      if (x.md.gt(ng.nguong))
        out.push({ quyTac: "LECH_MAT_DO", h: x.h, thuaId: x.thuaId, noiDung: `${x.ten} (${tenThua(x.t)}): ${hienSo(x.md.toDecimalPlaces(0).toString())} cây/ha tính trên DT thu hồi — cao bất thường so với ${ng.n} thửa cùng loài trong dự án (Q3 ${hienSo(ng.q3.toDecimalPlaces(0).toString())} cây/ha). Đối chiếu biên bản kiểm đếm, diện tích trồng thực tế` });
  }

  // Giá trị tài sản / m² thu hồi của hộ
  const giaTri: { h: Ho; v: Decimal; tien: Decimal }[] = [];
  for (const { h, k } of kq) {
    const tien = k.tatCa.filter((x) => x.taiSanId && x.dong.thanhTien).reduce((s, x) => s.plus(x.dong.thanhTien!), D(0));
    const dt = h.thua.reduce((s, t) => s.plus(so(t.dienTichThuHoi) ?? 0), D(0));
    if (tien.gt(0) && dt.gt(0)) giaTri.push({ h, v: tien.div(dt), tien });
  }
  const ngGt = nguongTren(giaTri.map((x) => x.v));
  if (ngGt)
    for (const x of giaTri)
      if (x.v.gt(ngGt.nguong))
        out.push({ quyTac: "LECH_GIA_TRI", h: x.h, noiDung: `Giá trị tài sản ${hienSo(x.tien.toDecimalPlaces(0).toString())} đ, bình quân ${hienSo(x.v.toDecimalPlaces(0).toString())} đ/m² thu hồi — cao bất thường so với ${ngGt.n} hộ có tài sản trong dự án (Q3 ${hienSo(ngGt.q3.toDecimalPlaces(0).toString())} đ/m²). Đối chiếu biên bản kiểm đếm` });

  // Thửa đã có ở hồ sơ dự án khác
  if (thuaMoiDuAn)
    for (const { h } of kq)
      for (const t of h.thua) {
        const k = khoaThuaXa(duAn.xa, t.soTo, t.soThua);
        const khac = k ? (thuaMoiDuAn.get(k) ?? []).filter((x) => x.duAn.id !== duAn.id) : [];
        if (khac.length)
          out.push({ quyTac: "THUA_DU_AN_KHAC", h, thuaId: t.id, noiDung: `${tenThua(t)} (${duAn.xa}) đã có trong hồ sơ dự án khác: ${khac.map((x) => `${x.duAn.ten} — ${x.h.ma}`).join("; ")}. Thu hồi chồng lấn (đã bồi thường phần nào) hay nhập trùng` });
      }

  // Loại đất hồ sơ ↔ bản đồ
  for (const { h } of kq)
    for (const t of h.thua) {
      const a = t.loaiDat.trim().toUpperCase(), b = (t.loaiDatBanDo ?? "").trim().toUpperCase();
      if (a && b && a !== b) out.push({ quyTac: "LOAI_DAT_BD", h, thuaId: t.id, noiDung: `${tenThua(t)}: loại đất trong hồ sơ ${a}, trên bản đồ ${b} — kiểm tra theo GCN, hồ sơ địa chính` });
    }
  return out;
}
