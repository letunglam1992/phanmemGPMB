/** Dùng chung cho test/anh-exif.test.ts và e2e (1.4.5 S2). */
/** Dựng JPEG tối thiểu có EXIF (big- hoặc little-endian): DateTimeOriginal + GPS. */
export function jpegCoExif(o: { le?: boolean; luc?: string; lat?: [number, number, number]; latRef?: string; lon?: [number, number, number]; lonRef?: string; chiDateTime?: boolean }): Uint8Array {
  const le = !!o.le;
  const t: number[] = [];
  const w16 = (x: number) => (le ? t.push(x & 255, x >> 8) : t.push(x >> 8, x & 255));
  const w32 = (x: number) => (le ? t.push(x & 255, (x >> 8) & 255, (x >> 16) & 255, x >>> 24) : t.push(x >>> 24, (x >> 16) & 255, (x >> 8) & 255, x & 255));
  const set32 = (at: number, x: number) => { const b = le ? [x & 255, (x >> 8) & 255, (x >> 16) & 255, x >>> 24] : [x >>> 24, (x >> 16) & 255, (x >> 8) & 255, x & 255]; b.forEach((y, i) => (t[at + i] = y)); };
  t.push(...(le ? [0x49, 0x49] : [0x4d, 0x4d])); w16(42); w32(8);
  const luc = o.luc ?? "2026:12:20 09:15:30";
  // IFD0: [DateTime | ExifIFD], GPS
  const coGps = !!o.lat;
  const n0 = 1 + (coGps ? 1 : 0);
  w16(n0);
  const viTri: Record<string, number> = {};
  if (o.chiDateTime) { w16(0x0132); w16(2); w32(20); viTri.dt = t.length; w32(0); }
  else { w16(0x8769); w16(4); w32(1); viTri.ex = t.length; w32(0); }
  if (coGps) { w16(0x8825); w16(4); w32(1); viTri.gps = t.length; w32(0); }
  w32(0);
  if (o.chiDateTime) { set32(viTri.dt!, t.length); t.push(...[...luc].map((c) => c.charCodeAt(0)), 0); }
  else {
    set32(viTri.ex!, t.length); w16(1); w16(0x9003); w16(2); w32(20); const at = t.length; w32(0); w32(0);
    set32(at, t.length); t.push(...[...luc].map((c) => c.charCodeAt(0)), 0);
  }
  if (coGps) {
    set32(viTri.gps!, t.length); w16(4);
    const tam: { at: number; v: [number, number, number] }[] = [];
    const ref = (tag: number, r: string) => { w16(tag); w16(2); w32(2); t.push(r.charCodeAt(0), 0, 0, 0); };
    const rat = (tag: number, v: [number, number, number]) => { w16(tag); w16(5); w32(3); tam.push({ at: t.length, v }); w32(0); };
    ref(1, o.latRef ?? "N"); rat(2, o.lat!); ref(3, o.lonRef ?? "E"); rat(4, o.lon!); w32(0);
    for (const x of tam) { set32(x.at, t.length); for (const s of x.v) { w32(Math.round(s * 100)); w32(100); } }
  }
  const app1 = [0x45, 0x78, 0x69, 0x66, 0, 0, ...t];
  const dai = app1.length + 2;
  return new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xe1, dai >> 8, dai & 255, ...app1, 0xff, 0xda, 0, 2, 0xff, 0xd9]);
}

