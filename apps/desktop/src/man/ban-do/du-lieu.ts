import { CAU_HINH_MAC_DINH, dienTichGpmbGhi, docDgn, dungThua, ghepBanDo, goiYCauHinh, timThamChieu, type CauHinhLop, type GoiYCauHinh, type KetQuaDocDgn, type KetQuaDungThua } from "@gpmb/gis";
import { type DuAn, type SoToGan, type ThuaXoa } from "../../mo-hinh";
import { phanTichNen } from "./phan-tich-nen";
import type { ThuaBanDo } from "@gpmb/gis";

export interface DuLieuBanDo {
  ban: KetQuaDocDgn;
  kq: KetQuaDungThua;
  pham: { minX: number; minY: number; maxX: number; maxY: number };
  /** Cấu hình lớp đã dùng để dựng thửa */
  cauHinh: CauHinhLop;
  /** true: cấu hình do phần mềm gợi ý (cán bộ chưa chốt) */
  laGoiY: boolean;
  ghiChuGoiY: string[];
  /** Các tệp (tờ bản đồ) đã dựng chung — thông tin từng tệp. */
  tep?: ThongTinTep[];
  /**
   * 1.3.6: thông tin đọc ở khung tờ (số tờ gợi ý, diện tích trong phạm vi GPMB ghi trên bản đồ, lớp tô thửa ngoài phạm vi) và
   * mẫu cấu hình đã dùng (nếu cấu hình gợi ý lấy theo mẫu của đơn vị).
   */
  khung?: Pick<GoiYCauHinh, "soToGoiY" | "dienTichGpmbGhi" | "lopThuaNgoai"> & { theoMau?: string };
}

/** 1.3.6 (BĐ-8): mẫu cấu hình lớp đã chốt, lưu theo đơn vị đo đạc / kiểu bản đồ để dùng lại cho tệp sau. */
export interface MauCauHinh {
  ten: string;
  cauHinh: CauHinhLop;
}
export const MA_MAU_CAU_HINH = "cau-hinh-ban-do";

/** Điểm một cấu hình trên bản vẽ: số thửa có số thửa, không cờ nặng (thiếu số thửa, nhiều số thửa, nhãn lạ). */
export function diemCauHinh(ban: KetQuaDocDgn, ch: CauHinhLop): number {
  return dungThua(ban, ch).thua.filter((t) => t.soThua && !t.co.some((c) => c === "NHIEU_SO_THUA" || c === "LOAI_DAT_LA")).length;
}

export interface ThongTinTep {
  /** "" = tệp chính; còn lại là id tệp ghép */
  khoa: string;
  ten: string;
  soPhanTu: number;
  /** Phạm vi các phần tử hình của tệp (VN-2000) */
  pham: { minX: number; minY: number; maxX: number; maxY: number } | null;
  /** Tên tệp DGN nhắc tới trong tệp (tham chiếu ngoài không dựng được — nạp chính các tệp này) */
  thamChieu: string[];
}

function thongTinTep(khoa: string, ten: string, bytes: Uint8Array, ban: KetQuaDocDgn): ThongTinTep {
  const pham = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const e of ban.phanTu)
    if ("diem" in e)
      for (const d of e.diem) {
        if (d.x < pham.minX) pham.minX = d.x;
        if (d.y < pham.minY) pham.minY = d.y;
        if (d.x > pham.maxX) pham.maxX = d.x;
        if (d.y > pham.maxY) pham.maxY = d.y;
      }
  return { khoa, ten, soPhanTu: ban.phanTu.length, pham: Number.isFinite(pham.minX) ? pham : null, thamChieu: timThamChieu(bytes, ten) };
}

/**
 * Bộ nhớ đệm bản đồ đã dựng, theo dự án. Gắn với lần nạp (`ngayNhap`): nạp tệp khác, xóa bản đồ,
 * hoặc máy khác (mạng nội bộ) nạp bản đồ mới thì bản đệm cũ không còn được dùng.
 */
export const boNho = new Map<string, { ngayNhap: string; d: DuLieuBanDo }>();

/** Khóa lần nạp: tệp chính + các tệp ghép và trạng thái bật/tắt từng tờ (thêm/bỏ/bật/tắt thì dựng lại). */
export const khoaNapBanDo = (b: NonNullable<DuAn["banDo"]>) => [b.ngayNhap + (b.anTepChinh ? "~" : "") + (b.soTo ? `@${b.soTo}` : ""), ...(b.tepGhep ?? []).map((t) => t.id + (t.an ? "~" : "") + (t.soTo ? `@${t.soTo}` : "")), ...(b.thuaXoa?.length ? [`x:${b.thuaXoa.map((t) => t.ma).join(",")}`] : []), ...(b.soToGan?.length ? [`g:${b.soToGan.map((t) => t.soTo).join(",")}`] : [])].join("|");

/** Thửa bản đồ trùng một thửa đã xóa: cùng mã (hoặc cùng số tờ, số thửa) và tâm nhãn lệch < 1 m. */
export const laThuaXoa = (t: ThuaBanDo, x: ThuaXoa) => Math.hypot(t.tamNhan.x - x.tam.x, t.tamNhan.y - x.tam.y) < 1 && (t.ma === x.ma || (!!x.soTo && !!x.soThua && t.soTo === x.soTo && t.soThua === x.soThua));

/** Bỏ các thửa cán bộ đã xóa khỏi bản đồ (dữ liệu dựng từ tệp không đổi). */
export function locThuaXoa(d: DuLieuBanDo, ds: ThuaXoa[] | undefined): DuLieuBanDo {
  if (!ds?.length) return d;
  return { ...d, kq: { ...d.kq, thua: d.kq.thua.filter((t) => !ds.some((x) => laThuaXoa(t, x))) } };
}

/** 1.3.11 (BĐ-17): áp số tờ cán bộ gán theo đoạn (quét khung) — thửa trùng số thửa, tâm nhãn lệch < 1 m. */
export function apSoToGan(d: DuLieuBanDo, ds: SoToGan[] | undefined): DuLieuBanDo {
  if (!ds?.length) return d;
  const thua = d.kq.thua.map((t) => {
    const g = ds.find((x) => x.soThua === t.soThua && Math.hypot(t.tamNhan.x - x.tam.x, t.tamNhan.y - x.tam.y) < 1);
    if (!g || g.soTo === t.soTo) return t;
    return { ...t, soTo: g.soTo, soToNhapTay: true, ma: t.soThua ? `T${g.soTo}-${t.soThua}` : t.ma, co: t.co.filter((c) => c !== "THIEU_SO_TO" && c !== "NHIEU_SO_TO") };
  });
  return { ...d, kq: { ...d.kq, thua } };
}

/** Dữ liệu dựng từ tệp + điều chỉnh của cán bộ (thửa đã xóa, số tờ gán theo đoạn). */
export const apDieuChinh = (d: DuLieuBanDo, b: NonNullable<DuAn["banDo"]>) => locThuaXoa(apSoToGan(d, b.soToGan), b.thuaXoa);

/** Có ít nhất một tờ đang bật — tắt hết thì vẫn dựng tệp chính. */
export const tepDangBat = (b: NonNullable<DuAn["banDo"]>) => ({ chinh: !b.anTepChinh || !(b.tepGhep ?? []).some((t) => !t.an), ghep: (b.tepGhep ?? []).filter((t) => !t.an) });

export function layDem(duAn: DuAn): DuLieuBanDo | null {
  const c = boNho.get(duAn.id);
  return c && duAn.banDo && c.ngayNhap === khoaNapBanDo(duAn.banDo) ? c.d : null;
}

/** Khóa kho của tệp ghép: "{duAnId}#{id}". */
export const khoaTepGhep = (duAnId: string, id: string) => `${duAnId}#${id}`;

/** Đọc tệp chính và các tệp ghép (docs/08 §9.9) rồi dựng thửa trên bản vẽ đã ghép. */
export async function napTatCa(kho: { docBanDo(id: string): Promise<Uint8Array | null> }, duAn: DuAn): Promise<DuLieuBanDo | null> {
  if (!duAn.banDo) return null;
  const bat = tepDangBat(duAn.banDo);
  const chinh = await kho.docBanDo(duAn.id);
  if (!chinh) return null;
  const soTo = duAn.banDo.soTo;
  const ds: { khoa: string; ten: string; bytes: Uint8Array; soTo?: string }[] = bat.chinh ? [{ khoa: "", ten: duAn.banDo.tenTep, bytes: chinh, soTo }] : [];
  for (const t of bat.ghep) {
    const b = await kho.docBanDo(khoaTepGhep(duAn.id, t.id));
    if (b) ds.push({ khoa: t.id, ten: t.tenTep, bytes: b, soTo: t.soTo });
  }
  if (!ds.length) ds.push({ khoa: "", ten: duAn.banDo.tenTep, bytes: chinh, soTo });
  // 1.3.6: dựng ở luồng nền (gợi ý cấu hình trên tệp lớn mất vài giây)
  return apDieuChinh(await phanTichNen(ds, duAn.banDo.cauHinh), duAn.banDo);
}

/** Dựng thửa từ một hay nhiều tệp (tờ bản đồ) cùng hệ VN-2000. */
export function phanTichNhieu(ds: { khoa?: string; ten: string; bytes: Uint8Array; soTo?: string }[], daChot?: CauHinhLop, mau: MauCauHinh[] = []): DuLieuBanDo {
  const doc = ds.map((x) => {
    const ban = docDgn(x.bytes);
    // 0.9.27: số tờ cán bộ nhập cho tệp — dùng cho thửa bản đồ không ghi số tờ (dungThua)
    if (x.soTo?.trim()) for (const pt of ban.phanTu) pt.soToTep = x.soTo.trim();
    return { ten: x.ten, ban };
  });
  const tep = ds.map((x, i) => thongTinTep(x.khoa ?? "", x.ten, x.bytes, doc[i]!.ban));
  const ban = doc.length === 1 ? doc[0]!.ban : ghepBanDo(doc);
  const goiY = daChot ? null : goiYCauHinh(ban, CAU_HINH_MAC_DINH, ds[0]?.ten ?? "");
  // 1.3.6: mẫu cấu hình của đơn vị — dùng mẫu cho nhiều thửa đủ số thửa hơn gợi ý tự động (cán bộ vẫn xem, chốt)
  let theoMau: MauCauHinh | undefined;
  if (!daChot && mau.length) {
    let tot = diemCauHinh(ban, goiY!.cauHinh);
    for (const m of mau) {
      const d = diemCauHinh(ban, m.cauHinh);
      // mẫu do cán bộ đã chốt: hòa điểm với gợi ý tự động thì vẫn dùng mẫu
      if (d > 0 && (d > tot || (d === tot && !theoMau))) [tot, theoMau] = [d, m];
    }
  }
  const ch = daChot ?? theoMau?.cauHinh ?? goiY!.cauHinh;
  const ghiChu = theoMau ? [`Dùng mẫu cấu hình “${theoMau.ten}” của đơn vị (dựng được không ít thửa có số thửa hơn gợi ý tự động).`, ...(goiY?.ghiChu ?? [])] : (goiY?.ghiChu ?? []);
  const khung = goiY ? { soToGoiY: goiY.soToGoiY, dienTichGpmbGhi: goiY.dienTichGpmbGhi, lopThuaNgoai: theoMau ? null : goiY.lopThuaNgoai, ...(theoMau ? { theoMau: theoMau.ten } : {}) } : { dienTichGpmbGhi: dienTichGpmbGhi(ban) };
  return { ...dungLai(ban, ch, !daChot, ghiChu), tep, khung };
}

/** Các số tờ đọc được trên bản đồ đã dựng: số thửa, phạm vi — để chọn, phóng tới từng tờ. */
export function dsSoTo(dl: DuLieuBanDo): { soTo: string; soThua: number; pham: { minX: number; minY: number; maxX: number; maxY: number } }[] {
  const m = new Map<string, { soTo: string; soThua: number; pham: { minX: number; minY: number; maxX: number; maxY: number } }>();
  for (const t of dl.kq.thua) {
    const k = t.soTo ?? "?";
    const x = m.get(k) ?? { soTo: k, soThua: 0, pham: { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity } };
    x.soThua++;
    for (const d of t.vong[0]!) {
      x.pham.minX = Math.min(x.pham.minX, d.x);
      x.pham.minY = Math.min(x.pham.minY, d.y);
      x.pham.maxX = Math.max(x.pham.maxX, d.x);
      x.pham.maxY = Math.max(x.pham.maxY, d.y);
    }
    m.set(k, x);
  }
  return [...m.values()].sort((a, b) => (a.soTo === "?" ? 1 : b.soTo === "?" ? -1 : a.soTo.localeCompare(b.soTo, "vi", { numeric: true })));
}

/** Tên tệp được tham chiếu nhưng dự án chưa có (so tên, không phân biệt hoa thường). */
export function thamChieuThieu(dl: DuLieuBanDo, banDo: NonNullable<DuAn["banDo"]>): { tu: string; ten: string }[] {
  const co = new Set([banDo.tenTep, ...(banDo.tepGhep ?? []).map((t) => t.tenTep)].map((x) => x.toLowerCase()));
  const out: { tu: string; ten: string }[] = [];
  for (const t of dl.tep ?? []) for (const ten of t.thamChieu) if (!co.has(ten.toLowerCase()) && !out.some((x) => x.ten.toLowerCase() === ten.toLowerCase())) out.push({ tu: t.ten, ten });
  return out;
}

export const TEN_CO: Record<string, string> = {
  THIEU_SO_THUA: "Thiếu số thửa",
  NHIEU_SO_THUA: "Nhiều số thửa",
  THIEU_SO_TO: "Thiếu số tờ",
  NHIEU_SO_TO: "Nhiều số tờ",
  THIEU_DIEN_TICH_GHI: "Thiếu nhãn DT",
  LECH_DIEN_TICH: "Lệch DT > 5%",
  THIEU_LOAI_DAT: "Thiếu loại đất",
  NHIEU_CHU: "Nhiều chủ",
  THIEU_CHU: "Thiếu chủ",
  LOAI_DAT_LA: "Loại đất lạ",
  GAN_THEO_KHOANG_CACH: "Nút ngoài thửa (gán gần nhất)",
  NHAN_NGOAI_THUA: "Nhãn ngoài thửa (gán theo diện tích khớp)",
};

/** Đọc tệp và dựng thửa; không có cấu hình đã chốt thì dùng cấu hình gợi ý từ cấu trúc tệp. */
export function phanTich(bytes: Uint8Array, daChot?: CauHinhLop, ten = "", soTo?: string, mau: MauCauHinh[] = []): DuLieuBanDo {
  return phanTichNhieu([{ khoa: "", ten, bytes, soTo }], daChot, mau);
}

export function dungLai(ban: KetQuaDocDgn, cauHinh: CauHinhLop, laGoiY: boolean, ghiChuGoiY: string[]): DuLieuBanDo {
  const kq = dungThua(ban, cauHinh);
  const pham = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const t of kq.thua)
    for (const d of t.vong[0]!) {
      pham.minX = Math.min(pham.minX, d.x);
      pham.minY = Math.min(pham.minY, d.y);
      pham.maxX = Math.max(pham.maxX, d.x);
      pham.maxY = Math.max(pham.maxY, d.y);
    }
  for (const v of kq.vungGpmb)
    for (const d of v.vong[0]!) {
      pham.minX = Math.min(pham.minX, d.x);
      pham.minY = Math.min(pham.minY, d.y);
      pham.maxX = Math.max(pham.maxX, d.x);
      pham.maxY = Math.max(pham.maxY, d.y);
    }
  // Không dựng được thửa/vùng nào (sai cấu hình lớp): lấy phạm vi theo mọi phần tử hình để vẫn vẽ được nền
  if (!Number.isFinite(pham.minX))
    for (const e of ban.phanTu)
      if ("diem" in e)
        for (const d of e.diem) {
          pham.minX = Math.min(pham.minX, d.x);
          pham.minY = Math.min(pham.minY, d.y);
          pham.maxX = Math.max(pham.maxX, d.x);
          pham.maxY = Math.max(pham.maxY, d.y);
        }
  if (!Number.isFinite(pham.minX)) Object.assign(pham, { minX: 0, minY: 0, maxX: 1, maxY: 1 });
  if (pham.maxX - pham.minX < 1e-6) pham.maxX = pham.minX + 1;
  if (pham.maxY - pham.minY < 1e-6) pham.maxY = pham.minY + 1;
  return { ban, kq, pham, cauHinh, laGoiY, ghiChuGoiY };
}

/**
 * 1.0.5 — kiểm tra vị trí các tờ đã ghép (tham chiếu ngoài, tờ liền kề): phần mềm không đọc phép biến đổi (gốc, tỷ lệ,
 * xoay) của tham chiếu nên nhắc khi tờ ghép (1) có tọa độ không giống VN-2000 (X 100–900 km, Y 1.000–2.600 km — phạm vi
 * Việt Nam), hoặc (2) nằm xa tờ chính hơn 20 km. Chỉ để nhắc — cán bộ kiểm tra hệ tọa độ của tệp.
 */
export function kiemTraViTriTo(dl: DuLieuBanDo): { khoa: string; ten: string; noiDung: string }[] {
  const ds = (dl.tep ?? []).filter((t) => t.pham);
  const chinh = ds.find((t) => t.khoa === "");
  const out: { khoa: string; ten: string; noiDung: string }[] = [];
  const laVn2000 = (p: NonNullable<ThongTinTep["pham"]>) => p.minX >= 100000 && p.maxX <= 900000 && p.minY >= 1000000 && p.maxY <= 2600000;
  for (const t of ds) {
    const p = t.pham!;
    if (!laVn2000(p)) {
      out.push({ khoa: t.khoa, ten: t.ten, noiDung: `Tọa độ (X ${Math.round(p.minX)}–${Math.round(p.maxX)}, Y ${Math.round(p.minY)}–${Math.round(p.maxY)}) không giống hệ VN-2000 — có thể là tọa độ cục bộ hoặc tệp tham chiếu cần phép biến đổi; phần mềm không đọc phép biến đổi của tham chiếu ngoài` });
      continue;
    }
    if (!chinh || t === chinh) continue;
    const c = chinh.pham!;
    const dx = Math.max(0, c.minX - p.maxX, p.minX - c.maxX), dy = Math.max(0, c.minY - p.maxY, p.minY - c.maxY);
    const xa = Math.hypot(dx, dy);
    if (xa > 20000) out.push({ khoa: t.khoa, ten: t.ten, noiDung: `Nằm cách tờ chính khoảng ${(xa / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} km — kiểm tra lại có cùng dự án, cùng hệ tọa độ (kinh tuyến trục) không` });
  }
  return out;
}
