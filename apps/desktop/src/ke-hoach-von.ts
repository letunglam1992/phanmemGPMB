/**
 * M-1 (docs/23): theo dõi kinh phí bồi thường, hỗ trợ, tái định cư theo kế hoạch vốn được giao.
 * Số vốn, số và ngày quyết định giao do đơn vị nhập (phần mềm không tự đặt số vốn). Đối chiếu:
 * - nhu cầu = tổng phải trả theo các bản phương án đã phê duyệt + dự toán kinh phí tổ chức thực hiện (nếu có);
 * - đã giải ngân = tiền đã chi trả cho người có đất + kinh phí tổ chức thực hiện đã giải ngân;
 * - theo năm: vốn giao trong năm so với số giải ngân có ngày trong năm đó.
 * Chỉ cảnh báo, không chặn ghi phương án.
 */
import { D } from "@gpmb/core";
import type Decimal from "decimal.js";
import type { GiaiDoanTyLe } from "./chi-tra";
import type { DuAn, Ho } from "./mo-hinh";
import { giaiNganHieuLuc, quyetToanChiTra, tinhKinhPhi } from "./quyet-toan";

export interface KeHoachVon {
  id: string;
  nam: number;
  /** Số vốn (đồng), chuỗi số chuẩn máy */
  soTien: string;
  /** Số, ngày quyết định giao / điều chỉnh kế hoạch vốn */
  soQd: string;
  ngayQd: string;
  nguonVon?: string;
  ghiChu?: string;
  /** Điều chỉnh giảm thì nhập số âm kèm số QĐ điều chỉnh */
  nguoiGhi?: string;
}

export interface DongVonNam {
  nam: number;
  von: Decimal;
  giaiNgan: Decimal;
  conLai: Decimal;
}

export interface KetQuaVon {
  tongVon: Decimal;
  pheDuyet: Decimal;
  duToanKp: Decimal;
  nhuCau: Decimal;
  daChiTra: Decimal;
  daGiaiNganKp: Decimal;
  daGiaiNgan: Decimal;
  conLaiVon: Decimal;
  /** Nhu cầu vượt vốn đã bố trí (0 nếu chưa vượt) */
  thieuVon: Decimal;
  tyLeGiaiNgan: number | null;
  theoNam: DongVonNam[];
  canhBao: { muc: "CAO" | "TRUNG_BINH" | "THONG_TIN"; noiDung: string }[];
}

const laSo = (s: string | undefined) => !!s && /^-?\d+(\.\d+)?$/.test(s.trim());
const so = (s: string | undefined) => (laSo(s) ? D(s!.trim()) : D(0));
const dong = (d: Decimal) => d.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export function tinhKeHoachVon(duAn: DuAn, hos: Ho[], tyLe: GiaiDoanTyLe[], homNay: string): KetQuaVon {
  const ds = duAn.keHoachVon ?? [];
  const tongVon = ds.reduce((s, k) => s.plus(so(k.soTien)), D(0));
  const qt = quyetToanChiTra(duAn, hos, tyLe, homNay);
  const kp = tinhKinhPhi(duAn, hos, tyLe, homNay);
  const pheDuyet = qt.tong.phaiTra;
  const duToanKp = kp.duToan;
  const nhuCau = pheDuyet.plus(duToanKp);
  const daChiTra = qt.tong.daChi;
  const daGiaiNganKp = kp.daGiaiNgan;
  const daGiaiNgan = daChiTra.plus(daGiaiNganKp);
  const thieu = nhuCau.minus(tongVon);

  // Giải ngân theo năm: đợt chi trả còn hiệu lực của hộ chưa xóa + giải ngân kinh phí tổ chức thực hiện còn hiệu lực
  const gnNam = new Map<number, Decimal>();
  const them = (ngay: string | undefined, tien: Decimal) => {
    const n = Number((ngay ?? "").slice(0, 4));
    if (n) gnNam.set(n, (gnNam.get(n) ?? D(0)).plus(tien));
  };
  for (const h of hos) if (!h.daXoa) for (const d of h.chiTra?.dot ?? []) if (!d.huy) them(d.ngay, so(d.soTien));
  for (const g of giaiNganHieuLuc(duAn.kinhPhi)) them(g.ngay, so(g.soTien));
  const vonNam = new Map<number, Decimal>();
  for (const k of ds) vonNam.set(k.nam, (vonNam.get(k.nam) ?? D(0)).plus(so(k.soTien)));
  const cacNam = [...new Set([...vonNam.keys(), ...gnNam.keys()])].sort((a, b) => a - b);
  const theoNam = cacNam.map((nam) => {
    const von = vonNam.get(nam) ?? D(0);
    const giaiNgan = gnNam.get(nam) ?? D(0);
    return { nam, von, giaiNgan, conLai: von.minus(giaiNgan) };
  });

  const canhBao: KetQuaVon["canhBao"] = [];
  if (!ds.length) {
    if (nhuCau.gt(0)) canhBao.push({ muc: "THONG_TIN", noiDung: "Chưa nhập kế hoạch vốn của dự án — chưa đối chiếu được nhu cầu kinh phí với vốn bố trí" });
  } else {
    if (thieu.gt(0)) canhBao.push({ muc: "CAO", noiDung: `Nhu cầu kinh phí (phương án đã phê duyệt ${dong(pheDuyet)} đ + dự toán tổ chức thực hiện ${dong(duToanKp)} đ) vượt vốn đã bố trí ${dong(thieu)} đ` });
    if (daGiaiNgan.gt(tongVon)) canhBao.push({ muc: "CAO", noiDung: `Đã giải ngân ${dong(daGiaiNgan)} đ vượt tổng vốn đã bố trí ${dong(tongVon)} đ` });
    for (const r of theoNam) if (r.giaiNgan.gt(r.von)) canhBao.push({ muc: "TRUNG_BINH", noiDung: `Năm ${r.nam}: giải ngân ${dong(r.giaiNgan)} đ vượt vốn giao trong năm ${dong(r.von)} đ — kiểm tra vốn kéo dài, chuyển nguồn` });
    const thieuQd = ds.filter((k) => !k.soQd.trim() || !k.ngayQd).length;
    if (thieuQd) canhBao.push({ muc: "TRUNG_BINH", noiDung: `${thieuQd} dòng kế hoạch vốn chưa ghi số, ngày quyết định giao` });
    const loiSo = ds.filter((k) => !laSo(k.soTien)).length;
    if (loiSo) canhBao.push({ muc: "TRUNG_BINH", noiDung: `${loiSo} dòng kế hoạch vốn có số tiền không hợp lệ — không tính` });
  }
  return {
    tongVon,
    pheDuyet,
    duToanKp,
    nhuCau,
    daChiTra,
    daGiaiNganKp,
    daGiaiNgan,
    conLaiVon: tongVon.minus(daGiaiNgan),
    thieuVon: thieu.gt(0) ? thieu : D(0),
    tyLeGiaiNgan: tongVon.gt(0) ? daGiaiNgan.div(tongVon).times(100).toDecimalPlaces(1).toNumber() : null,
    theoNam,
    canhBao,
  };
}

/** M-1: Excel theo dõi kế hoạch vốn — tổng hợp, theo năm, danh sách quyết định giao vốn, cảnh báo. */
export async function excelKeHoachVon(duAn: DuAn, r: KetQuaVon): Promise<Uint8Array> {
  const { default: E } = await import("exceljs");
  const wb = new E.Workbook();
  const n = (d: Decimal) => d.toNumber();
  const th = wb.addWorksheet("Tổng hợp");
  th.addRow([`Theo dõi kế hoạch vốn bồi thường, hỗ trợ, tái định cư — ${duAn.ten}`]).font = { bold: true };
  for (const [ten, gt] of [
    ["Tổng vốn đã bố trí", n(r.tongVon)],
    ["Phải trả theo phương án đã phê duyệt", n(r.pheDuyet)],
    ["Dự toán kinh phí tổ chức thực hiện", n(r.duToanKp)],
    ["Nhu cầu", n(r.nhuCau)],
    ["Đã chi trả cho người có đất", n(r.daChiTra)],
    ["Kinh phí tổ chức thực hiện đã giải ngân", n(r.daGiaiNganKp)],
    ["Đã giải ngân", n(r.daGiaiNgan)],
    ["Vốn còn lại", n(r.conLaiVon)],
    ["Nhu cầu vượt vốn", n(r.thieuVon)],
  ] as const) th.addRow([ten, gt]);
  th.addRow(["Tỷ lệ giải ngân / vốn (%)", r.tyLeGiaiNgan]);
  th.addRow([]);
  for (const c of r.canhBao) th.addRow([`Cảnh báo: ${c.noiDung}`]);
  th.columns.forEach((c, i) => { c.width = [48, 20][i]; if (i === 1) c.numFmt = "#,##0"; });
  const tn = wb.addWorksheet("Theo năm");
  tn.addRow(["Năm", "Vốn giao (đ)", "Giải ngân trong năm (đ)", "Còn lại (đ)"]).font = { bold: true };
  for (const x of r.theoNam) tn.addRow([x.nam, n(x.von), n(x.giaiNgan), n(x.conLai)]);
  tn.columns.forEach((c, i) => { c.width = [8, 20, 22, 20][i]; if (i) c.numFmt = "#,##0"; });
  const qd = wb.addWorksheet("Quyết định giao vốn");
  qd.addRow(["Năm", "Số vốn (đ)", "Số quyết định", "Ngày", "Nguồn vốn", "Người ghi"]).font = { bold: true };
  for (const k of duAn.keHoachVon ?? []) qd.addRow([k.nam, laSo(k.soTien) ? Number(k.soTien) : k.soTien, k.soQd, k.ngayQd.split("-").reverse().join("/"), k.nguonVon ?? "", k.nguoiGhi ?? ""]);
  qd.columns.forEach((c, i) => { c.width = [8, 18, 24, 12, 24, 16][i]; if (i === 1) c.numFmt = "#,##0"; });
  return new Uint8Array(await wb.xlsx.writeBuffer());
}
