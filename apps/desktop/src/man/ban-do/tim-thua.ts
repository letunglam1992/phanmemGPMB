/** K-3: tách khỏi XemThuaBanDo.tsx — chỉ dùng kiểu, không kéo jsts vào khối chính. */
import type { ThuaBanDo } from "@gpmb/gis";
import type { Thua } from "../../mo-hinh";

export const chuan = (s: string | null | undefined) => (s ?? "").trim().replace(/^0+(?=\d)/, "").toUpperCase();

/** Thửa bản đồ của thửa hồ sơ: theo mã bản đồ đã gắn; không có thì theo số tờ + số thửa. */
export function timThuaBanDo(ds: ThuaBanDo[], t: Pick<Thua, "maBanDo" | "soTo" | "soThua">): { tb: ThuaBanDo; theo: "MA" | "SO" } | null {
  const theoMa = t.maBanDo ? ds.find((x) => x.ma === t.maBanDo) : undefined;
  if (theoMa && (!t.soTo || !theoMa.soTo || chuan(theoMa.soTo) === chuan(t.soTo))) return { tb: theoMa, theo: "MA" };
  if (!chuan(t.soTo) || !chuan(t.soThua)) return theoMa ? { tb: theoMa, theo: "MA" } : null;
  const theoSo = ds.find((x) => chuan(x.soTo) === chuan(t.soTo) && chuan(x.soThua) === chuan(t.soThua));
  return theoSo ? { tb: theoSo, theo: "SO" } : theoMa ? { tb: theoMa, theo: "MA" } : null;
}
