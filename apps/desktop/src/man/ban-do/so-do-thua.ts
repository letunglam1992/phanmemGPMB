/**
 * BĐ-13 (docs/23): sơ đồ thửa của hộ (hình thửa, phần thu hồi, chiều dài cạnh, diện tích) để in kèm biên bản kiểm đếm,
 * phương án của hộ. Chỉ là sơ đồ minh họa dựng từ bản đồ GPMB của dự án — không phải trích lục, trích đo địa chính;
 * diện tích, cạnh là số hình học trên tệp bản đồ để người dân dễ đối chiếu.
 */
import { tinhDienTichThuHoi, type DienTichThuHoi, type Diem, type ThuaBanDo } from "@gpmb/gis";
import type { DuAn } from "../../mo-hinh";
import type { DuLieuBanDo } from "./du-lieu";

export const GHI_CHU_SO_DO = "Sơ đồ minh họa dựng từ bản đồ GPMB của dự án — không phải trích lục, trích đo địa chính. Diện tích, chiều dài cạnh là số hình học trên tệp bản đồ.";

/** Phần thu hồi của một thửa theo cùng quy tắc màn Bản đồ: thửa đã chọn = toàn bộ; còn lại giao với vùng ranh GPMB đã chọn + ranh nhập. */
export function thuHoiCuaThua(dl: DuLieuBanDo, duAn: DuAn, tb: ThuaBanDo): DienTichThuHoi | null {
  const ma = duAn.banDo?.vungChonDs ?? (duAn.banDo?.vungChon ? [duAn.banDo.vungChon] : []);
  const ranh = [...dl.kq.vungGpmb.filter((v) => ma.includes(v.ma)).map((v) => v.vong), ...(duAn.banDo?.ranhNhap ?? []).map((r) => r.vong)];
  const toanBo: DienTichThuHoi = { ma: tb.ma, dienTichHinhHoc: tb.dienTichHinhHoc, dienTichThuHoi: tb.dienTichHinhHoc, phamVi: "TOAN_BO", vongThuHoi: [tb.vong] };
  const g = ranh.length ? tinhDienTichThuHoi([tb], ranh)[0] : undefined;
  if ((duAn.banDo?.thuaChon ?? []).includes(tb.ma) && (!g || g.phamVi === "NGOAI")) return toanBo;
  return g ?? null;
}

const so = (n: number, le = 1) => n.toLocaleString("vi-VN", { minimumFractionDigits: le, maximumFractionDigits: le });
const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export interface CanhSoDo {
  tu: number;
  den: number;
  dai: number;
}

/** Cạnh của vòng ngoài (bỏ điểm trùng cuối), chiều dài theo mét. */
export function canhThua(v: Diem[]): CanhSoDo[] {
  const ds = v.length > 1 && v[0]!.x === v[v.length - 1]!.x && v[0]!.y === v[v.length - 1]!.y ? v.slice(0, -1) : v;
  return ds.map((a, i) => {
    const b = ds[(i + 1) % ds.length]!;
    return { tu: i + 1, den: ((i + 1) % ds.length) + 1, dai: Math.hypot(b.x - a.x, b.y - a.y) };
  });
}

export function soDoThuaSvg(tb: ThuaBanDo, th: DienTichThuHoi | null, o: { tieuDe: string; rong?: number; cao?: number }): string {
  const W = o.rong ?? 720;
  const H = o.cao ?? 560;
  const le = 48;
  const dauChu = 64;
  const chanChu = 48;
  const ngoai = tb.vong[0] ?? [];
  const xs = ngoai.map((d) => d.x);
  const ys = ngoai.map((d) => d.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min((W - 2 * le) / Math.max(x1 - x0, 0.01), (H - dauChu - chanChu - 2 * le) / Math.max(y1 - y0, 0.01));
  const ox = (W - (x1 - x0) * k) / 2;
  const oy = dauChu + le + ((H - dauChu - chanChu - 2 * le) - (y1 - y0) * k) / 2;
  const P = (d: Diem) => [ox + (d.x - x0) * k, oy + (y1 - d.y) * k] as const;
  const duong = (v: Diem[]) => v.map((d, i) => `${i ? "L" : "M"}${P(d)[0].toFixed(1)},${P(d)[1].toFixed(1)}`).join("") + "Z";
  const out: string[] = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Times New Roman, serif">`);
  out.push(`<defs><pattern id="gach" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="#c0392b" stroke-width="2"/></pattern></defs>`);
  out.push(`<rect width="${W}" height="${H}" fill="#fff"/>`);
  out.push(`<text x="${W / 2}" y="28" text-anchor="middle" font-size="18" font-weight="bold">${xml(o.tieuDe)}</text>`);
  const dtTh = th?.dienTichThuHoi ?? 0;
  out.push(`<text x="${W / 2}" y="52" text-anchor="middle" font-size="14">DT hình học ${so(tb.dienTichHinhHoc)} m²; phần thu hồi (hình học) ${so(dtTh)} m²${tb.loaiDatBanDo ? `; loại đất trên bản đồ ${xml(tb.loaiDatBanDo)}` : ""}</text>`);
  out.push(`<path d="${tb.vong.map(duong).join("")}" fill="#f7f7f2" fill-rule="evenodd" stroke="#000" stroke-width="1.6"/>`);
  for (const p of th?.vongThuHoi ?? []) out.push(`<path d="${p.map(duong).join("")}" fill="url(#gach)" fill-opacity="0.85" fill-rule="evenodd" stroke="#c0392b" stroke-width="1.4"/>`);
  // cạnh và số hiệu đỉnh của vòng ngoài
  const ds = ngoai.length > 1 && ngoai[0]!.x === ngoai[ngoai.length - 1]!.x && ngoai[0]!.y === ngoai[ngoai.length - 1]!.y ? ngoai.slice(0, -1) : ngoai;
  const [cx, cy] = P({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 });
  canhThua(ngoai).forEach((c, i) => {
    const a = P(ds[i]!);
    const b = P(ds[(i + 1) % ds.length]!);
    if (c.dai < 0.5 || Math.hypot(b[0] - a[0], b[1] - a[1]) < 26) return;
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    const dx = mx - cx;
    const dy = my - cy;
    const l = Math.hypot(dx, dy) || 1;
    out.push(`<text x="${(mx + (dx / l) * 14).toFixed(1)}" y="${(my + (dy / l) * 14 + 4).toFixed(1)}" text-anchor="middle" font-size="12">${so(c.dai, 2)}</text>`);
  });
  ds.forEach((d, i) => {
    const [x, y] = P(d);
    out.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.5" fill="#000"/><text x="${(x + 5).toFixed(1)}" y="${(y - 5).toFixed(1)}" font-size="11" fill="#555">${i + 1}</text>`);
  });
  // hướng Bắc, chú giải
  out.push(`<g transform="translate(${W - 34},${dauChu + 16})"><path d="M0,-14 L6,6 L0,2 L-6,6 Z" fill="#000"/><text y="22" text-anchor="middle" font-size="12">B</text></g>`);
  out.push(`<rect x="${le}" y="${H - chanChu + 4}" width="16" height="10" fill="url(#gach)" stroke="#c0392b"/><text x="${le + 22}" y="${H - chanChu + 13}" font-size="12">Phần diện tích thu hồi</text>`);
  out.push(`<text x="${W / 2}" y="${H - 12}" text-anchor="middle" font-size="11" font-style="italic">${xml(GHI_CHU_SO_DO)}</text>`);
  out.push("</svg>");
  return out.join("");
}

/** Vẽ SVG ra PNG (chỉ chạy trong trình duyệt / WebView). */
export async function svgSangPng(svg: string, tiLe = 2): Promise<Uint8Array> {
  const anh = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    await new Promise<void>((ok, loi) => { anh.onload = () => ok(); anh.onerror = () => loi(new Error("Không vẽ được sơ đồ")); anh.src = url; });
    const c = document.createElement("canvas");
    c.width = anh.width * tiLe;
    c.height = anh.height * tiLe;
    const g = c.getContext("2d")!;
    g.scale(tiLe, tiLe);
    g.drawImage(anh, 0, 0);
    const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/png"));
    if (!b) throw new Error("Không tạo được ảnh PNG");
    return new Uint8Array(await b.arrayBuffer());
  } finally {
    URL.revokeObjectURL(url);
  }
}
