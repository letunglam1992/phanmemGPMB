/** K-4: tách từ xuat-excel.ts — nhóm "bao-cao". */
import type ExcelJS from "exceljs";
import { TEN_TINH_TRANG, type BaoCao, type SoLieu } from "../bao-cao";
import { sapXepKy, tongKy, type KyBaoCao } from "../ky-bao-cao";
import { DINH_DANG_TIEN, FONT, dongKe, so } from "./chung";

/** Báo cáo tổng hợp nhiều dự án: trang "Tổng hợp" (nhóm theo xã, cộng xã, tổng cộng) và "Vướng mắc". */
export async function taoWorkbookBaoCao(bc: BaoCao, coQuan: string, dsKy: KyBaoCao[] = [], hoVm: import("../bao-cao-dinh-ky").HoVuongMac[] = []): Promise<ExcelJS.Workbook> {
  const { default: Excel } = await import("exceljs");
  const wb = new Excel.Workbook();
  wb.creator = "GPMB Sơn La";
  const ws = wb.addWorksheet("Tổng hợp", { pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  const cot = ["TT", "Dự án / Xã", "Tình trạng", "Số hộ", "DT thu hồi (m²)", "Kinh phí tạm tính (đ)", "Số hộ đã duyệt PA", "Kinh phí đã duyệt (đ)", "Đã chi trả (đ)", "Còn phải chi (đ)", "Hộ hoàn thành GPMB", "Tỷ lệ hoàn thành", "Hộ vướng mắc", "Chặng hiện tại", "Cảnh báo cần xử lý"];
  ws.columns = cot.map((_, i) => ({ width: [5, 42, 16, 8, 14, 18, 10, 18, 18, 18, 11, 10, 10, 26, 10][i] }));
  const ngay = bc.loc.denNgay.split("-").reverse().join("/");
  const tieuDe = (r: number, v: string, f: Partial<ExcelJS.Font>) => {
    ws.mergeCells(r, 1, r, cot.length);
    ws.getCell(r, 1).value = v;
    ws.getCell(r, 1).font = { name: FONT, ...f };
    ws.getCell(r, 1).alignment = { horizontal: "center", wrapText: true };
  };
  tieuDe(1, coQuan.toUpperCase(), { bold: true, size: 12 });
  tieuDe(2, "BÁO CÁO TỔNG HỢP TÌNH HÌNH BỒI THƯỜNG, HỖ TRỢ, TÁI ĐỊNH CƯ CÁC DỰ ÁN", { bold: true, size: 13 });
  tieuDe(3, `Số liệu tính đến ngày ${ngay}${bc.loc.xa ? ` — ${bc.loc.xa}` : ""}${bc.loc.tinhTrang ? ` — ${TEN_TINH_TRANG[bc.loc.tinhTrang]}` : ""}. Kinh phí tạm tính theo bảng tính hiện tại; kinh phí đã duyệt theo các bản phương án đã phê duyệt.`, { italic: true });
  ws.getRow(3).height = 30;
  const hd = ws.getRow(5);
  hd.values = cot;
  hd.font = { name: FONT, bold: true };
  hd.alignment = { wrapText: true, vertical: "middle", horizontal: "center" };
  hd.height = 48;
  dongKe(hd, 1, cot.length);
  const TIEN = [6, 8, 9, 10];
  const soLieu = (x: SoLieu) => [x.soHo, x.dtThuHoi.toDecimalPlaces(2).toNumber(), so(x.tamTinh), x.soHoDaDuyet, so(x.daDuyet), so(x.daChi), so(x.conPhaiChi), x.theoTrangThai.HOAN_THANH, x.soHo ? x.theoTrangThai.HOAN_THANH / x.soHo : 0, x.theoTrangThai.VUONG_MAC];
  const dinhDang = (row: ExcelJS.Row, dam = false) => {
    row.font = { name: FONT, bold: dam };
    row.alignment = { vertical: "top", wrapText: true };
    for (const k of TIEN) row.getCell(k).numFmt = DINH_DANG_TIEN;
    row.getCell(5).numFmt = "#,##0.00";
    row.getCell(12).numFmt = "0%";
    dongKe(row, 1, cot.length);
  };
  let r = 6;
  let tt = 0;
  for (const nhom of bc.theoXa) {
    const rx = ws.getRow(r++);
    rx.values = ["", nhom.xa];
    rx.font = { name: FONT, bold: true, italic: true };
    dongKe(rx, 1, cot.length);
    for (const d of nhom.dong) {
      const row = ws.getRow(r++);
      const [soHo, dt, tamTinh, soHoDuyet, daDuyet, daChi, conPhaiChi, hoanThanh, tyLe, vuongMac] = soLieu(d);
      row.values = [++tt, d.duAn.ten, TEN_TINH_TRANG[d.tinhTrang], soHo, dt, tamTinh, soHoDuyet, daDuyet, daChi, conPhaiChi, hoanThanh, tyLe, vuongMac, d.changHienTai, d.canhBaoCao];
      dinhDang(row);
      // P3-1: dòng từng đợt thu hồi (không cộng thêm vào tổng — đã nằm trong dòng dự án)
      for (const x of d.theoDot ?? []) {
        const rd = ws.getRow(r++);
        rd.values = ["", `   – ${x.ten}`, "", ...soLieu(x), x.changHienTai, x.canhBaoCao];
        dinhDang(rd);
        rd.font = { name: FONT, italic: true };
      }
      // 1.0.5: dòng từng đoạn Km (hộ xếp theo điểm đầu lý trình; không cộng thêm vào tổng)
      for (const x of d.theoDoan ?? []) {
        const rd = ws.getRow(r++);
        const km = x.mCoGhi !== undefined ? ` (sạch ${(x.mSach! / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 3 })}/${(x.mCoGhi / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 3 })} km)` : "";
        rd.values = ["", `   – Đoạn ${x.ten}${km}`, "", ...soLieu(x), x.changHienTai, x.canhBaoCao];
        dinhDang(rd);
        rd.font = { name: FONT, italic: true };
      }
    }
    if (bc.theoXa.length > 1) {
      const rc = ws.getRow(r++);
      rc.values = ["", `Cộng ${nhom.xa.replace(/^Xã |^Phường /, (m) => m.toLowerCase())}`, "", ...soLieu(nhom.tong), "", nhom.tong.canhBaoCao];
      dinhDang(rc, true);
    }
  }
  const tg = ws.getRow(r++);
  tg.values = ["", `TỔNG CỘNG (${bc.tong.soDuAn} dự án)`, "", ...soLieu(bc.tong), "", bc.tong.canhBaoCao];
  dinhDang(tg, true);
  r++;
  const ghiChu = [
    bc.tong.soHoChamTraThieuTyLe ? `Có ${bc.tong.soHoChamTraThieuTyLe} hộ chi trả quá hạn 30 ngày nhưng chưa nhập tỷ lệ tiền chậm nộp — chưa tính được tiền chậm trả (k3 Đ94 LĐĐ 2024).` : "",
    bc.tong.chamTra.gt(0) ? `Tiền chậm trả tạm tính: ${bc.tong.chamTra.toDecimalPlaces(0).toNumber().toLocaleString("vi-VN")} đ (chưa phê duyệt).` : "",
    "Tình trạng dự án: Hoàn thành GPMB = mọi hộ đã xác nhận chi trả (bước 12); Có vướng mắc = có hộ vướng mắc hoặc cảnh báo cần xử lý ngay.",
  ].filter(Boolean);
  for (const g of ghiChu) {
    ws.mergeCells(r, 1, r, cot.length);
    ws.getCell(r, 1).value = g;
    ws.getCell(r++, 1).font = { name: FONT, italic: true, size: 10 };
  }
  ws.views = [{ state: "frozen", ySplit: 5, xSplit: 2 }];

  const vm = wb.addWorksheet("Vướng mắc");
  vm.columns = [{ width: 5 }, { width: 18 }, { width: 40 }, { width: 70 }, { width: 36 }];
  const h2 = vm.getRow(1);
  h2.values = ["TT", "Xã", "Dự án", "Nội dung cần xử lý ngay", "Căn cứ"];
  h2.font = { name: FONT, bold: true };
  dongKe(h2, 1, 5);
  let i = 0;
  for (const d of bc.dong)
    for (const c of d.vuongMac) {
      const row = vm.getRow(i + 2);
      row.values = [++i, d.duAn.xa, d.duAn.ten, c.noiDung, c.canCu ?? ""];
      row.font = { name: FONT };
      row.alignment = { vertical: "top", wrapText: true };
      dongKe(row, 1, 5);
    }
  if (!i) vm.getCell(2, 1).value = "Không có cảnh báo cần xử lý ngay.";

  // Diễn biến theo các kỳ đã chốt (cùng bộ lọc) + số liệu hiện tại
  if (dsKy.length) {
    const db = wb.addWorksheet("Diễn biến");
    const c3 = ["Kỳ", "Số liệu đến", "Người chốt", "Số dự án", "Số hộ", "Hộ hoàn thành", "Tỷ lệ hoàn thành", "Hộ đã duyệt PA", "Kinh phí đã duyệt (đ)", "Đã chi trả (đ)", "Tỷ lệ chi / duyệt", "Hộ vướng mắc", "Mã băm SHA-256"];
    db.columns = c3.map((_, k) => ({ width: [22, 12, 18, 9, 9, 11, 10, 11, 18, 18, 10, 10, 30][k] }));
    const hd3 = db.getRow(1);
    hd3.values = c3;
    hd3.font = { name: FONT, bold: true };
    hd3.alignment = { wrapText: true, vertical: "middle", horizontal: "center" };
    dongKe(hd3, 1, c3.length);
    const dong = (v: unknown[], dam = false) => {
      const row = db.addRow(v);
      row.font = { name: FONT, bold: dam };
      for (const k of [9, 10]) row.getCell(k).numFmt = DINH_DANG_TIEN;
      for (const k of [7, 11]) row.getCell(k).numFmt = "0%";
      dongKe(row, 1, c3.length);
    };
    for (const k of sapXepKy(dsKy)) {
      const t = tongKy(k, bc.loc);
      dong([k.ten, k.denNgay.split("-").reverse().join("/"), k.nguoi, t.soDuAn, t.soHo, t.hoanThanh, t.soHo ? t.hoanThanh / t.soHo : 0, t.soHoDaDuyet, so(t.daDuyet), so(t.daChi), t.daDuyet.gt(0) ? t.daChi.div(t.daDuyet).toNumber() : 0, t.vuongMac, k.bam]);
    }
    const s = bc.tong;
    dong(["Hiện tại (chưa chốt)", ngay, "", s.soDuAn, s.soHo, s.theoTrangThai.HOAN_THANH, s.soHo ? s.theoTrangThai.HOAN_THANH / s.soHo : 0, s.soHoDaDuyet, so(s.daDuyet), so(s.daChi), s.daDuyet.gt(0) ? s.daChi.div(s.daDuyet).toNumber() : 0, s.theoTrangThai.VUONG_MAC, ""], true);
  }
  // §11.4: danh sách hộ vướng mắc — bước đang thực hiện, số ngày tồn đọng
  if (hoVm.length) {
    const wv = wb.addWorksheet("Hộ vướng mắc", { pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    wv.columns = [5, 36, 10, 26, 30, 12, 60].map((width) => ({ width }));
    const d = wv.addRow(["TT", "Dự án", "Mã hồ sơ", "Họ tên / tổ chức", "Bước đang thực hiện", "Số ngày tồn đọng", "Vướng mắc"]);
    d.font = { name: FONT, bold: true };
    hoVm.forEach((x, n) => {
      const r = wv.addRow([n + 1, x.du_an, x.ma, x.ten, x.buoc, x.so_ngay, x.noi_dung]);
      r.font = { name: FONT };
      r.alignment = { vertical: "top", wrapText: true };
    });
  }
  return wb;
}
