/**
 * 1.3.13 — Gợi ý số tờ cho từng đoạn của bản đồ tổng tuyến (thẻ "Gợi ý chia tờ") theo hồ sơ hộ đã nhập của dự án: bản vẽ tổng
 * tuyến không ghi số tờ (không có khung tờ, không có chữ "Tờ số" — kiểm trên 2 tệp thật), nhưng thửa trong hồ sơ có tờ, thửa,
 * diện tích theo hồ sơ địa chính. Thửa của đoạn "khớp" tờ T khi hồ sơ có thửa cùng số thửa ở tờ T và diện tích lệch ≤ 5%.
 * Chỉ gợi ý khi tờ đứng đầu có ≥ 2 thửa khớp và hơn hẳn tờ thứ hai; cán bộ xem căn cứ (số thửa khớp) rồi mới gán.
 */
import type { ThuaBanDo } from "@gpmb/gis";

export interface ThuaHoSoTo { soTo: string; soThua: string; dienTich: string }
export interface GoiYSoTo { soTo: string; khop: number; tong: number; thuHai?: { soTo: string; khop: number } }

const LECH_DT = 0.05;
const so = (x: string) => {
  const n = Number(String(x).trim().replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
};

export function goiYSoToTheoHoSo(doan: ThuaBanDo[][], hoSo: ThuaHoSoTo[]): (GoiYSoTo | null)[] {
  // số thửa → [{tờ, DT}]
  const theoSo = new Map<string, { soTo: string; dt: number }[]>();
  for (const t of hoSo) {
    const dt = so(t.dienTich);
    const k = t.soThua.trim(), to = t.soTo.trim();
    if (!k || !to || dt === null) continue;
    theoSo.set(k, [...(theoSo.get(k) ?? []), { soTo: to, dt }]);
  }
  return doan.map((ds) => {
    const dem = new Map<string, number>();
    for (const t of ds) {
      const dt = t.dienTichGhi ?? t.dienTichHinhHoc;
      if (!t.soThua || !(dt > 0)) continue;
      const cacTo = new Set((theoSo.get(t.soThua.trim()) ?? []).filter((h) => Math.abs(h.dt - dt) / h.dt <= LECH_DT).map((h) => h.soTo));
      for (const to of cacTo) dem.set(to, (dem.get(to) ?? 0) + 1);
    }
    const xep = [...dem].sort((a, b) => b[1] - a[1]);
    const [dau, hai] = xep;
    if (!dau || dau[1] < 2 || (hai && hai[1] * 2 > dau[1])) return null;
    return { soTo: dau[0], khop: dau[1], tong: ds.length, ...(hai ? { thuHai: { soTo: hai[0], khop: hai[1] } } : {}) };
  });
}
