/** K-4: tách từ xuat-excel.ts — nhóm "chung". */
import type ExcelJS from "exceljs";
import { D } from "@gpmb/core";
import type Decimal from "decimal.js";
import { type Ho } from "../mo-hinh";
import { tenTep } from "../ten-tep";
import { type KetQuaHo } from "../tinh-ho";
import { taiXuong } from "../tai-xuong";
import { type DongMau } from "../mau-excel";
import { boMaNoiBo, chuoiCanCu } from "../ma-noi-bo";
export const FONT = "Times New Roman";
export const so = (d: Decimal | null | undefined) => (d ? d.toDecimalPlaces(0).toNumber() : null);
const VIEN: Partial<ExcelJS.Borders> = { top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" } };
export const DINH_DANG_TIEN = "#,##0";

export function tenTrang(s: string, daDung: Set<string>): string {
  let t = s.replace(/[\\/*?:[\]]/g, " ").slice(0, 28).trim();
  let i = 2;
  while (daDung.has(t)) t = `${t.slice(0, 25)} ${i++}`;
  daDung.add(t);
  return t;
}

export function dongKe(r: ExcelJS.Row, tu: number, den: number) {
  for (let c = tu; c <= den; c++) r.getCell(c).border = VIEN;
}

/** Dòng chi tiết giá trị bồi thường, hỗ trợ của hộ theo cột biểu mẫu (dùng chung cho xuất Excel và mẫu Excel của đơn vị). */
export function dongChiTiet(h: Ho, kq: KetQuaHo): DongMau[] {
  const out: DongMau[] = [];
  const cong = (ds: KetQuaHo["tatCa"]) => ds.reduce((s, x) => (x.dong.trangThai === "TAM_TINH" && x.dong.thanhTien ? s.plus(x.dong.thanhTien) : s), D(0));
  const trong = { dvt: "", khoi_luong: null, he_so: null, muc_thoi_diem: "", don_gia: null, can_cu: "", trang_thai: "", dien_giai: "" };
  const phan = (chu: string, tenPhan: string, dsNhom: KetQuaHo["nhom"]) => {
    if (!dsNhom.length) return;
    out.push({ ...trong, _cap: "phan", stt: chu, noi_dung: tenPhan, thanh_tien: so(cong(dsNhom.flatMap((n) => n.dong))) });
    dsNhom.forEach((n) => {
      out.push({ ...trong, _cap: "nhom", stt: n.ma.split(".")[1] ?? "", noi_dung: n.ten, thanh_tien: so(cong(n.dong)) });
      n.dong.forEach((x, j) => {
        const t = h.thua.find((y) => y.id === x.thuaId);
        const tenDong = x.dong.noiDung + (t && !x.dong.noiDung.includes(`Thửa ${t.soThua}`) ? ` (thửa ${t.soThua}, tờ ${t.soTo})` : "");
        const trangThai = x.dong.trangThai === "TAM_TINH" ? (x.dong.luaChon.length ? "Có lựa chọn" : "Tạm tính") : x.dong.trangThai === "CAN_XAC_NHAN" ? "Cần xác nhận" : "Thiếu căn cứ";
        const canCu = chuoiCanCu(x.dong.canCu);
        const dienGiai = [x.dong.congThuc, ...Object.entries(x.dong.thamSo).map(([k, v]) => `${k}: ${v}`)].map(boMaNoiBo).join("\n");
        const dsBieu = x.bieu && x.bieu.length ? x.bieu : [null];
        dsBieu.forEach((b, k) => {
          const thanhTien = b ? (b.heSo ? b.kl.mul(b.heSo).mul(b.donGia) : x.dong.thanhTien) : x.dong.thanhTien;
          out.push({
            _cap: null,
            stt: k === 0 ? j + 1 : "",
            noi_dung: k === 0 ? tenDong + (b?.ghiChu ? ` – ${b.ghiChu}` : "") : `   ${b?.ghiChu ?? ""}`,
            dvt: b?.dvt ?? "",
            khoi_luong: b ? b.kl.toNumber() : null,
            he_so: b?.heSo ? b.heSo.toDecimalPlaces(4).toNumber() : null,
            // Mức hỗ trợ theo thời điểm tạo lập (k3 Điều 6 QĐ 14/2026) — Biểu số 02
            muc_thoi_diem: k === 0 ? (x.dong.thamSo["Mức áp dụng"] ?? "") : "",
            don_gia: b ? so(b.donGia) : null,
            thanh_tien: x.dong.trangThai === "TAM_TINH" ? so(thanhTien) : null,
            can_cu: k === 0 ? canCu : "",
            trang_thai: k === 0 ? trangThai : "",
            dien_giai: k === 0 ? dienGiai : "",
          });
        });
      });
    });
  };
  phan("A", "GIÁ TRỊ BỒI THƯỜNG", kq.nhom.filter((n) => n.ma.startsWith("A")));
  phan("B", "GIÁ TRỊ HỖ TRỢ", kq.nhom.filter((n) => n.ma.startsWith("B")));
  return out;
}

export function colName(n: number): string {
  let s = "";
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export async function taiVe(wb: ExcelJS.Workbook, tenTep: string) {
  const buf = await wb.xlsx.writeBuffer();
  await taiXuong(new Uint8Array(buf as ArrayBuffer), tenTep, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
}

export const tenAnToan = (s: string) => tenTep(s, 80);

export type CotTrang = { t: string; w: number; tien?: boolean };
/** Một trang bảng đơn giản: tiêu đề dòng 1, tên cột dòng 3, dữ liệu từ dòng 4, khổ A4 ngang. */
export function themTrang(wb: ExcelJS.Workbook, ten: string, tieuDe: string, cot: CotTrang[], dong: (string | number | null)[][]) {
  const ws = wb.addWorksheet(ten, { pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  ws.mergeCells(1, 1, 1, cot.length);
  ws.getCell(1, 1).value = tieuDe;
  ws.getCell(1, 1).font = { name: FONT, bold: true, size: 13 };
  ws.getCell(1, 1).alignment = { horizontal: "center" };
  ws.getRow(3).values = cot.map((c) => c.t);
  ws.getRow(3).font = { name: FONT, bold: true };
  cot.forEach((c, i) => (ws.getColumn(i + 1).width = c.w));
  dong.forEach((d, i) => (ws.getRow(4 + i).values = d));
  for (let r = 3; r < 4 + dong.length; r++)
    for (let c = 1; c <= cot.length; c++) {
      const o = ws.getCell(r, c);
      o.border = VIEN;
      o.font = { name: FONT, bold: r === 3 };
      o.alignment = { vertical: "middle", wrapText: true, horizontal: r === 3 ? "center" : undefined };
      if (cot[c - 1]!.tien && r > 3) o.numFmt = DINH_DANG_TIEN;
    }
  return ws;
}
