/**
 * 1.4.5 (S2) — Đọc thông tin chụp trong ảnh JPEG (EXIF): thời gian chụp, tọa độ GPS (WGS-84). Đọc tại máy, không gửi đi đâu.
 * Ảnh không có EXIF (ảnh chụp màn hình, ảnh đã qua Zalo/Facebook thường bị xóa EXIF), PNG, HEIC → trả về {}.
 */
export interface ThongTinChup {
  /** Thời gian chụp theo đồng hồ máy ảnh "YYYY-MM-DDTHH:MM:SS" (không có múi giờ). */
  luc?: string;
  lat?: number;
  lon?: number;
}

export function docExif(b: Uint8Array): ThongTinChup {
  try {
    if (b[0] !== 0xff || b[1] !== 0xd8) return {};
    let p = 2;
    while (p + 4 <= b.length && b[p] === 0xff) {
      const ma = b[p + 1]!, dai = (b[p + 2]! << 8) | b[p + 3]!;
      if (ma === 0xda || ma === 0xd9) break; // bắt đầu dữ liệu ảnh
      if (ma === 0xe1 && String.fromCharCode(...b.subarray(p + 4, p + 10)) === "Exif\0\0") return docTiff(b.subarray(p + 10, p + 2 + dai));
      p += 2 + dai;
    }
  } catch {
    /* EXIF hỏng → coi như không có */
  }
  return {};
}

function docTiff(t: Uint8Array): ThongTinChup {
  const v = new DataView(t.buffer, t.byteOffset, t.byteLength);
  const le = t[0] === 0x49; // "II"
  const u16 = (o: number) => v.getUint16(o, le), u32 = (o: number) => v.getUint32(o, le);
  if (u16(2) !== 42) return {};
  type The = { kieu: number; so: number; o: number };
  const ifd = (o: number) => {
    const m = new Map<number, The>();
    const n = u16(o);
    for (let i = 0; i < n; i++) {
      const e = o + 2 + i * 12;
      const kieu = u16(e + 2), so = u32(e + 4), co = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8][kieu] ?? 1;
      m.set(u16(e), { kieu, so, o: co * so <= 4 ? e + 8 : u32(e + 8) });
    }
    return m;
  };
  const chu = (x?: The) => (x ? String.fromCharCode(...t.subarray(x.o, x.o + x.so)).replace(/\0+$/, "").trim() : "");
  const huuTi = (x: The, i: number) => { const d = u32(x.o + i * 8 + 4); return d ? u32(x.o + i * 8) / d : NaN; };
  const doThap = (x?: The, ref?: string) => (x && x.kieu === 5 && x.so >= 3 ? (huuTi(x, 0) + huuTi(x, 1) / 60 + huuTi(x, 2) / 3600) * (ref === "S" || ref === "W" ? -1 : 1) : undefined);
  const ngay = (s: string) => { const m = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(s); return m && m[1] !== "0000" ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}` : undefined; };

  const i0 = ifd(u32(4));
  const out: ThongTinChup = {};
  const ex = i0.get(0x8769);
  const luc = (ex ? ngay(chu(ifd(u32(ex.o)).get(0x9003))) : undefined) ?? ngay(chu(i0.get(0x0132)));
  if (luc) out.luc = luc;
  const g = i0.get(0x8825);
  if (g) {
    const gi = ifd(u32(g.o));
    const lat = doThap(gi.get(2), chu(gi.get(1))), lon = doThap(gi.get(4), chu(gi.get(3)));
    if (lat !== undefined && lon !== undefined && Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat !== 0 || lon !== 0)) {
      out.lat = lat;
      out.lon = lon;
    }
  }
  return out;
}

/** "2026-12-20T09:15:00" → "09:15 20/12/2026". */
export const hienLucChup = (s: string) => `${s.slice(11, 16)} ${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
