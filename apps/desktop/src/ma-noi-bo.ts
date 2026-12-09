/**
 * N-03 (docs/24): biểu, văn bản xuất ra không mang mã tài liệu phát triển (QD-xx ở docs/06, VM-xx ở docs/03) —
 * cơ quan thẩm định không tra được các mã này. Căn cứ pháp lý gốc (NQ, QĐ, Điều/khoản) giữ nguyên.
 */
type CanCuNgan = { vanBan: string; viTri?: string };

/** Căn cứ chỉ trỏ tới quyết định nghiệp vụ nội bộ của phần mềm (không phải văn bản pháp luật). */
export const laCanCuNoiBo = (c: CanCuNgan) => /^docs\//.test(c.viTri ?? "") || /^Quyết định nghiệp vụ\b/.test(c.vanBan);

/** Bỏ các cụm "(QD-49)", "(VM-28 (QD-34))", "VM-17: ", "VM-34 – " khỏi câu chữ. */
export function boMaNoiBo(s: string): string {
  return s
    .replace(/\s*\((?:QD|VM)-\d+(?:\s*\([^()]*\))?\)/g, "")
    .replace(/\b(?:QD|VM)-\d+(?:\s*\(docs\/\d+\))?\s*(?::|–|=)\s*/g, "")
    .replace(/\s*\b(?:QD|VM)-\d+\b/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Chuỗi căn cứ để in: bỏ căn cứ nội bộ, nối vanBan + viTri. */
export const chuoiCanCu = <T extends CanCuNgan & { ghiChu?: string }>(ds: T[], noi = ", ", kemGhiChu = false) =>
  ds.filter((c) => !laCanCuNoiBo(c)).map((c) => [c.vanBan, c.viTri].filter(Boolean).join(noi) + (kemGhiChu && c.ghiChu ? ` (${c.ghiChu})` : "")).join("; ");

/** Lựa chọn của người dùng, không kèm mã nội bộ. */
export const chuoiLuaChon = (l: { giaTri: string; lyDo: string }) => `${boMaNoiBo(l.giaTri)} (lý do: ${l.lyDo})`;
