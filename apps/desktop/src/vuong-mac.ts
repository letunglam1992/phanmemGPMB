/**
 * M-5 (docs/23): bảng điều khiển vướng mắc — gom các hộ chưa bàn giao mặt bằng đang có vướng mắc theo nhóm nguyên nhân
 * (do cán bộ chọn khi ghi vướng mắc; phần mềm không tự phân loại), số ngày tồn kể từ ngày ghi.
 * Nguồn: vướng mắc của hộ (Thông tin hộ) và vướng mắc ghi ở từng bước (Tiến độ — chưa có nhóm → "Chưa phân loại").
 */
import type { DuAn, Ho } from "./mo-hinh";
import { CAC_BUOC } from "./mo-hinh";

export type NhomVuongMac = "GIA" | "NGUON_GOC" | "TDC" | "KHIEU_NAI" | "CHUA_NHAN_TIEN" | "TRANH_CHAP" | "KHAC";
export const TEN_NHOM_VUONG_MAC: Record<NhomVuongMac, string> = {
  GIA: "Giá đất, đơn giá bồi thường",
  NGUON_GOC: "Nguồn gốc, pháp lý đất",
  TDC: "Tái định cư",
  KHIEU_NAI: "Khiếu nại",
  CHUA_NHAN_TIEN: "Chưa nhận tiền",
  TRANH_CHAP: "Tranh chấp",
  KHAC: "Khác",
};
export const CHUA_PHAN_LOAI = "CHUA_PHAN_LOAI" as const;
export type NhomHienThi = NhomVuongMac | typeof CHUA_PHAN_LOAI;
export const tenNhom = (n: NhomHienThi) => (n === CHUA_PHAN_LOAI ? "Chưa phân loại" : TEN_NHOM_VUONG_MAC[n]);

export interface DongVuongMac {
  duAnId: string;
  tenDuAn: string;
  hoId: string;
  ma: string;
  ten: string;
  noiDung: string;
  nhom: NhomHienThi;
  /** Bước có vướng mắc (vướng mắc ghi theo bước); trống = vướng mắc chung của hộ */
  buoc?: string;
  ngay?: string;
  /** Số ngày tồn kể từ ngày ghi; null = không có ngày ghi */
  soNgayTon: number | null;
}

const soNgay = (tu: string, den: string) => Math.round((Date.parse(den) - Date.parse(tu)) / 86400000);

export function dsVuongMac(dsDuAn: DuAn[], hoCua: (duAnId: string) => Ho[], homNay: string): DongVuongMac[] {
  const out: DongVuongMac[] = [];
  for (const da of dsDuAn) {
    for (const h of hoCua(da.id)) {
      if (h.daXoa || h.banGiao?.ngay) continue;
      const chung = { duAnId: da.id, tenDuAn: da.ten, hoId: h.id, ma: h.ma, ten: h.ten };
      if (h.vuongMac?.noiDung?.trim()) {
        const ngay = h.vuongMac.ngay || undefined;
        out.push({ ...chung, noiDung: h.vuongMac.noiDung.trim(), nhom: h.vuongMac.nhom ?? CHUA_PHAN_LOAI, ngay, soNgayTon: ngay ? soNgay(ngay, homNay) : null });
      }
      for (const b of CAC_BUOC) {
        const bh = h.tienDo[b.ma];
        if (!bh?.vuongMac?.trim()) continue;
        const ngay = bh.vuongMacNgay || undefined;
        out.push({ ...chung, noiDung: bh.vuongMac.trim(), nhom: bh.vuongMacNhom ?? CHUA_PHAN_LOAI, buoc: `${b.ma}. ${b.ten}`, ngay, soNgayTon: ngay ? soNgay(ngay, homNay) : null });
      }
    }
  }
  return out.sort((a, b) => (b.soNgayTon ?? -1) - (a.soNgayTon ?? -1));
}

export interface NhomTongHop {
  nhom: NhomHienThi;
  soVuongMac: number;
  soHo: number;
  tonLauNhat: number | null;
  tonTrungBinh: number | null;
}

export function tongHopVuongMac(ds: DongVuongMac[]): NhomTongHop[] {
  const m = new Map<NhomHienThi, DongVuongMac[]>();
  for (const d of ds) m.set(d.nhom, [...(m.get(d.nhom) ?? []), d]);
  const thuTu: NhomHienThi[] = [...(Object.keys(TEN_NHOM_VUONG_MAC) as NhomVuongMac[]), CHUA_PHAN_LOAI];
  return thuTu
    .filter((n) => m.has(n))
    .map((n) => {
      const x = m.get(n)!;
      const ngay = x.map((d) => d.soNgayTon).filter((v): v is number => v !== null);
      return {
        nhom: n,
        soVuongMac: x.length,
        soHo: new Set(x.map((d) => d.duAnId + "/" + d.hoId)).size,
        tonLauNhat: ngay.length ? Math.max(...ngay) : null,
        tonTrungBinh: ngay.length ? Math.round(ngay.reduce((s, v) => s + v, 0) / ngay.length) : null,
      };
    });
}

/** M-5: Excel bảng vướng mắc — tổng hợp theo nhóm và danh sách chi tiết (sắp tồn lâu nhất trước). */
export async function excelVuongMac(ds: DongVuongMac[], homNay: string): Promise<Uint8Array> {
  const { default: E } = await import("exceljs");
  const wb = new E.Workbook();
  const th = wb.addWorksheet("Theo nhóm");
  th.addRow([`Vướng mắc của các hộ chưa bàn giao mặt bằng — số liệu đến ${homNay.split("-").reverse().join("/")}`]).font = { bold: true };
  th.addRow(["Nhóm nguyên nhân (cán bộ chọn)", "Số hộ", "Số vướng mắc", "Tồn lâu nhất (ngày)", "Tồn trung bình (ngày)"]).font = { bold: true };
  for (const x of tongHopVuongMac(ds)) th.addRow([tenNhom(x.nhom), x.soHo, x.soVuongMac, x.tonLauNhat, x.tonTrungBinh]);
  th.columns.forEach((c, i) => { c.width = [36, 10, 14, 18, 20][i]; });
  const ct = wb.addWorksheet("Chi tiết");
  ct.addRow(["Dự án", "Mã hồ sơ", "Họ tên", "Nhóm", "Bước", "Nội dung", "Ngày ghi", "Số ngày tồn"]).font = { bold: true };
  for (const d of ds) ct.addRow([d.tenDuAn, d.ma, d.ten, tenNhom(d.nhom), d.buoc ?? "Chung của hộ", d.noiDung, d.ngay ? d.ngay.split("-").reverse().join("/") : "", d.soNgayTon]);
  ct.columns.forEach((c, i) => { c.width = [28, 10, 24, 26, 26, 50, 12, 12][i]; });
  return new Uint8Array(await wb.xlsx.writeBuffer());
}
