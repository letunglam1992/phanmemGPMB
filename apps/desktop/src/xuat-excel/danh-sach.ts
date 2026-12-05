/** K-4: tách từ xuat-excel.ts — nhóm "danh-sach". */
import type ExcelJS from "exceljs";
import { D } from "@gpmb/core";
import { type DuAn, type Ho } from "../mo-hinh";
import { type KetQuaHo } from "../tinh-ho";
import { taiXuong } from "../tai-xuong";
import { TEN_KET_QUA_DON, TEN_LOAI_DON, TEN_TT_DON, canhBaoThuTucDon, hanDon, thongKeDon } from "../khieu-nai";
import { TEN_LOAI_CC, kiemCuongChe } from "../cuong-che";
import { type LichLamViec } from "../lich-lam-viec";
import { quyCua, tenLo, trangThaiLo, TEN_TT_LO, TEN_LOAI_LO, TEN_HINH_THUC_GIAO, canBoTriLo } from "../quy-tdc";
import { type CotTrang, so, taiVe, tenAnToan, themTrang } from "./chung";

/**
 * P3-3: quỹ tái định cư — trang "Quỹ TĐC" (mọi lô, trạng thái, hộ được giao), "Hộ chờ bố trí" (hộ có TĐC giao đất ở /
 * nhà ở chưa có lô — dùng lập danh sách bốc thăm), "Lô trống", "Kết quả bốc thăm" (theo biên bản đã ghi nhận).
 */
export async function taoWorkbookQuyTdc(duAn: DuAn, hos: Ho[]): Promise<ExcelJS.Workbook> {
  const { default: Excel } = await import("exceljs");
  const q = quyCua(duAn);
  const tenHo = (id: string) => {
    const h = hos.find((x) => x.id === id);
    return h ? `${h.ma} – ${h.ten}` : "(hồ sơ không còn)";
  };
  const soN = (v?: string) => (v && /^-?\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : null);
  const wb = new Excel.Workbook();
  wb.creator = "GPMB Sơn La";
  const trang = (ten: string, tieuDe: string, cot: CotTrang[], dong: (string | number | null)[][]) => themTrang(wb, ten, tieuDe, cot, dong);
  const lo = [...q.lo].sort((a, b) => `${a.khu}|${a.soLo}`.localeCompare(`${b.khu}|${b.soLo}`, "vi", { numeric: true }));
  trang("Quỹ TĐC", `QUỸ ĐẤT Ở, NHÀ Ở TÁI ĐỊNH CƯ – ${duAn.ten.toUpperCase()}`, [
    { t: "STT", w: 6 }, { t: "Khu, điểm TĐC", w: 26 }, { t: "Lô / căn", w: 10 }, { t: "Loại", w: 12 }, { t: "DT (m²)", w: 10, tien: true }, { t: "Giá (đ/m²)", w: 14, tien: true }, { t: "Căn cứ giá", w: 34 }, { t: "Trạng thái", w: 12 }, { t: "Hộ được giao", w: 30 }, { t: "Hình thức, căn cứ giao", w: 36 },
  ], lo.map((l, i) => [i + 1, l.khu, l.soLo, TEN_LOAI_LO[l.loai], soN(l.dienTich), soN(l.gia), l.canCuGia ?? "", TEN_TT_LO[trangThaiLo(l)] + (l.giuLai ? `: ${l.giuLai}` : ""), l.giao ? tenHo(l.giao.hoId) : "", l.giao ? `${TEN_HINH_THUC_GIAO[l.giao.hinhThuc]} ngày ${l.giao.ngay.split("-").reverse().join("/")} – ${l.giao.canCu}` : ""]));
  const daGiao = new Set(q.lo.filter((l) => l.giao).map((l) => l.giao!.hoId));
  const cho = hos.filter((h) => canBoTriLo(h) && !daGiao.has(h.id)).sort((a, b) => a.ma.localeCompare(b.ma, "vi", { numeric: true }));
  trang("Hộ chờ bố trí", `DANH SÁCH HỘ ĐƯỢC BỐ TRÍ TÁI ĐỊNH CƯ CHƯA GIAO LÔ – ${duAn.ten.toUpperCase()}`, [
    { t: "STT", w: 6 }, { t: "Mã hồ sơ", w: 12 }, { t: "Họ tên", w: 30 }, { t: "Địa chỉ", w: 34 }, { t: "Hình thức", w: 20 }, { t: "Ghi chú", w: 30 },
  ], cho.map((h, i) => [i + 1, h.ma, h.ten, h.diaChi, h.hoTro.taiDinhCu!.hinhThuc === "NHA_O" ? "Giao nhà ở" : "Giao đất ở", ""]));
  const trong = lo.filter((l) => trangThaiLo(l) === "TRONG");
  trang("Lô trống", `DANH SÁCH LÔ, CĂN CÒN TRỐNG – ${duAn.ten.toUpperCase()}`, [
    { t: "STT", w: 6 }, { t: "Khu, điểm TĐC", w: 26 }, { t: "Lô / căn", w: 10 }, { t: "Loại", w: 12 }, { t: "DT (m²)", w: 10, tien: true }, { t: "Giá (đ/m²)", w: 14, tien: true }, { t: "Căn cứ giá", w: 40 },
  ], trong.map((l, i) => [i + 1, l.khu, l.soLo, TEN_LOAI_LO[l.loai], soN(l.dienTich), soN(l.gia), l.canCuGia ?? ""]));
  if (q.bocTham || q.ketQuaBocTham?.length) {
    const dong: (string | number | null)[][] = [];
    for (const b of q.ketQuaBocTham ?? [])
      for (const x of b.ketQua) {
        const l = q.lo.find((y) => y.id === x.loId);
        dong.push([b.bienBan, b.ngay.split("-").reverse().join("/"), x.stt, tenHo(x.hoId), l ? tenLo(l) : "(lô không còn)"]);
      }
    trang("Kết quả bốc thăm", `KẾT QUẢ BỐC THĂM LÔ TÁI ĐỊNH CƯ – ${duAn.ten.toUpperCase()}`, [
      { t: "Biên bản", w: 28 }, { t: "Ngày", w: 12 }, { t: "Thứ tự bốc", w: 10 }, { t: "Hộ", w: 32 }, { t: "Lô / căn", w: 32 },
    ], dong);
  }
  return wb;
}

export async function xuatExcelQuyTdc(duAn: DuAn, hos: Ho[]) {
  await taiVe(await taoWorkbookQuyTdc(duAn, hos), `Quy-TDC_${tenAnToan(duAn.ten)}.xlsx`);
}

/**
 * 1.0.7 — Danh sách hồ sơ đã chọn ở màn "Danh sách hồ sơ" (có thể thuộc nhiều dự án): mỗi hồ sơ một dòng — mã, họ tên,
 * dự án, xã, địa chỉ, tờ/thửa, DT thu hồi, bồi thường, hỗ trợ, tổng làm tròn (chỉ khoản Tạm tính), hiện trạng.
 */
export async function taoWorkbookDsHoChon(ds: { h: Ho; k: KetQuaHo; duAn: DuAn; hienTrang: string }[], tieuDe = "DANH SÁCH HỒ SƠ ĐÃ CHỌN"): Promise<ExcelJS.Workbook> {
  const { default: Excel } = await import("exceljs");
  const wb = new Excel.Workbook();
  wb.creator = "GPMB Sơn La";
  const ws = wb.addWorksheet("Ho so da chon", { pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  const cot = [
    { t: "STT", w: 5 }, { t: "Mã hồ sơ", w: 10 }, { t: "Họ và tên", w: 24 }, { t: "Dự án", w: 30 }, { t: "Xã, phường", w: 16 }, { t: "Địa chỉ", w: 22 },
    { t: "Tờ/thửa", w: 16 }, { t: "DT thu hồi (m²)", w: 12, so: "#,##0.00" }, { t: "Bồi thường (đ)", w: 14, so: "#,##0" }, { t: "Hỗ trợ (đ)", w: 14, so: "#,##0" },
    { t: "Tổng (làm tròn, đ)", w: 15, so: "#,##0" }, { t: "Hiện trạng", w: 18 },
  ];
  ws.mergeCells(1, 1, 1, cot.length);
  ws.getCell(1, 1).value = tieuDe;
  ws.getCell(1, 1).font = { bold: true, size: 13 };
  ws.getCell(1, 1).alignment = { horizontal: "center" };
  ws.getRow(3).values = cot.map((c) => c.t);
  ws.getRow(3).font = { bold: true };
  cot.forEach((c, i) => (ws.getColumn(i + 1).width = c.w));
  let tongDt = D(0), tongBt = D(0), tongHt = D(0), tong = D(0);
  ds.forEach(({ h, k, duAn, hienTrang }, i) => {
    const dt = h.thua.reduce((s, t) => (/^-?\d+(\.\d+)?$/.test(t.dienTichThuHoi?.trim() ?? "") ? s.plus(t.dienTichThuHoi.trim()) : s), D(0));
    tongDt = tongDt.plus(dt);
    tongBt = tongBt.plus(k.tongBoiThuong);
    tongHt = tongHt.plus(k.tongHoTro);
    tong = tong.plus(k.tong.tongLamTron);
    ws.getRow(4 + i).values = [i + 1, h.ma, h.ten, duAn.ten, duAn.xa, h.diaChi, h.thua.map((t) => `${t.soTo}/${t.soThua}`).join("; "), dt.toDecimalPlaces(2).toNumber(), so(k.tongBoiThuong), so(k.tongHoTro), so(k.tong.tongLamTron), hienTrang];
  });
  const r = ws.getRow(4 + ds.length);
  r.values = ["", "", `Tổng cộng (${ds.length} hồ sơ)`, "", "", "", "", tongDt.toDecimalPlaces(2).toNumber(), so(tongBt), so(tongHt), so(tong), ""];
  r.font = { bold: true };
  cot.forEach((c, i) => c.so && (ws.getColumn(i + 1).numFmt = c.so));
  ws.getCell(5 + ds.length, 1).value = "Tổng chỉ cộng các khoản \"Tạm tính\" (khoản Thiếu căn cứ, Cần xác nhận không cộng).";
  ws.getCell(5 + ds.length, 1).font = { italic: true, size: 10 };
  return wb;
}
export async function xuatExcelDsHoChon(ds: Parameters<typeof taoWorkbookDsHoChon>[0]) {
  const buf = await (await taoWorkbookDsHoChon(ds)).xlsx.writeBuffer();
  return taiXuong(new Uint8Array(buf as ArrayBuffer), `Ho-so-da-chon_${ds.length}-ho.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
}

/**
 * 1.1.0 (A4) — Báo cáo khiếu nại, kiến nghị, cưỡng chế của dự án: tổng hợp; từng đơn (trạng thái, hạn, tạm đình chỉ, kết quả,
 * việc gửi văn bản chậm, căn cứ); từng hồ sơ cưỡng chế. Số liệu lấy từ thẻ "Khiếu nại" của từng hộ — phần mềm ghi nhận, nhắc hạn,
 * không kết luận đúng sai.
 */
export async function taoWorkbookKhieuNai(duAn: DuAn, hos: Ho[], homNay: string, lich: LichLamViec): Promise<ExcelJS.Workbook> {
  const { default: Excel } = await import("exceljs");
  const vn = (iso?: string) => (iso ? iso.split("-").reverse().join("/") : "");
  const wb = new Excel.Workbook();
  wb.creator = "GPMB Sơn La";
  const tk = thongKeDon(hos, homNay, lich);
  const cc = hos.flatMap((h) => (h.cuongChe ?? []).map((c) => ({ h, c })));
  const tieuDe = (t: string) => `${t} – ${duAn.ten.toUpperCase()} (đến ngày ${vn(homNay)})`;
  themTrang(wb, "Tổng hợp", tieuDe("TỔNG HỢP KHIẾU NẠI, KIẾN NGHỊ, CƯỠNG CHẾ"), [{ t: "Nội dung", w: 60 }, { t: "Số lượng", w: 12 }, { t: "Căn cứ", w: 60 }], [
    ["Số hộ có đơn", tk.soHo, ""],
    ["Tổng số đơn khiếu nại, kiến nghị", tk.tong, ""],
    ["Đã giải quyết, trả lời", tk.daGiaiQuyet, ""],
    ["Đang giải quyết", tk.dangGiaiQuyet, ""],
    ["– trong đó quá hạn thụ lý / giải quyết", tk.quaHan, "Điều 27, 28, 36, 37 Luật Khiếu nại; k1 Điều 16 NĐ 124/2020 (sửa bởi NĐ 155/2026)"],
    ["– trong đó đang tạm đình chỉ", tk.tamDinhChi ?? 0, "k1, k4 Điều 11a Luật Khiếu nại (bổ sung bởi Luật 136/2025/QH15)"],
    ["Đơn có văn bản, thông báo gửi quá hạn / chưa ghi ngày gửi", tk.thuTucCham ?? 0, "k1 Điều 28, Điều 28b NĐ 124/2020 (sửa đổi, bổ sung bởi NĐ 155/2026)"],
    ["Hồ sơ cưỡng chế kiểm đếm bắt buộc", cc.filter((x) => x.c.loai === "KIEM_DEM").length, "Điều 88 Luật Đất đai 2024"],
    ["Hồ sơ cưỡng chế thu hồi đất", cc.filter((x) => x.c.loai === "THU_HOI").length, "Điều 89 Luật Đất đai 2024"],
    ["– trong đó chưa kết thúc", cc.filter((x) => !x.c.ketQua).length, ""],
  ]);
  const don = hos.flatMap((h) => (h.khieuNai ?? []).map((d) => ({ h, d }))).sort((a, b) => a.d.ngayNhan.localeCompare(b.d.ngayNhan) || a.h.ma.localeCompare(b.h.ma, "vi", { numeric: true }));
  themTrang(wb, "Đơn", tieuDe("DANH SÁCH ĐƠN KHIẾU NẠI, KIẾN NGHỊ"), [
    { t: "STT", w: 6 }, { t: "Mã hồ sơ", w: 11 }, { t: "Họ tên", w: 24 }, { t: "Loại", w: 12 }, { t: "Lần", w: 6 }, { t: "Ngày nhận", w: 11 }, { t: "Ngày thụ lý", w: 11 }, { t: "Đối tượng khiếu nại", w: 28 }, { t: "Nội dung", w: 34 },
    { t: "Trạng thái", w: 16 }, { t: "Hạn", w: 11 }, { t: "Tạm đình chỉ (từ – đến; số QĐ)", w: 30 }, { t: "Kết quả", w: 18 }, { t: "Số, ngày văn bản", w: 22 }, { t: "Việc gửi văn bản, thông báo chưa đúng hạn", w: 44 }, { t: "Căn cứ thời hạn", w: 44 },
  ], don.map(({ h, d }, i) => {
    const hd = hanDon(d, homNay, lich);
    const tdc = (d.tamDinhChi ?? []).map((t) => `${vn(t.tu)} – ${t.den ? vn(t.den) : "đang tạm đình chỉ"}${t.soQd ? `; ${t.soQd}` : ""}${t.soQdTiepTuc ? `; ${t.soQdTiepTuc}` : ""}`).join("\n");
    const tt = canhBaoThuTucDon(d, homNay, lich).map((c) => c.noiDung).join("\n");
    return [i + 1, h.ma, h.ten, TEN_LOAI_DON[d.loai], d.loai === "KHIEU_NAI" ? (d.lan ?? 1) : "", vn(d.ngayNhan), vn(d.ngayThuLy), d.doiTuong ?? "", d.noiDung, TEN_TT_DON[hd.tt], vn(hd.han), tdc, d.ketQua ? TEN_KET_QUA_DON[d.ketQua] ?? d.ketQua : "", [d.soVb, vn(d.ngayVb)].filter(Boolean).join(" ngày "), tt, hd.canCu ?? ""];
  }));
  themTrang(wb, "Cưỡng chế", tieuDe("DANH SÁCH HỒ SƠ CƯỠNG CHẾ"), [
    { t: "STT", w: 6 }, { t: "Mã hồ sơ", w: 11 }, { t: "Họ tên", w: 24 }, { t: "Loại", w: 34 }, { t: "Vận động (từ – đến)", w: 22 }, { t: "Số QĐ cưỡng chế", w: 16 }, { t: "Ngày QĐ", w: 11 }, { t: "QĐ thành lập Ban cưỡng chế", w: 26 }, { t: "Ngày dự kiến", w: 11 }, { t: "Kết quả", w: 20 }, { t: "Điều kiện, thời hạn cần lưu ý", w: 50 },
  ], cc.map(({ h, c }, i) => [i + 1, h.ma, h.ten, TEN_LOAI_CC[c.loai], c.vanDongTu ? `${vn(c.vanDongTu)} – ${vn(c.vanDongDen)}` : "", c.soQd ?? "", vn(c.ngayQd), c.qdBan ?? "", vn(c.ngayDuKien), c.ketQua ? `${c.ketQua === "CHAP_HANH" ? "Đã chấp hành" : "Đã cưỡng chế"} ${vn(c.ngayKetQua)}` : "", kiemCuongChe(c, h, homNay, lich).filter((m) => m.muc === "CAO").map((m) => m.noiDung).join("\n")]));
  return wb;
}

export async function xuatExcelKhieuNai(duAn: DuAn, hos: Ho[], homNay: string, lich: LichLamViec) {
  await taiVe(await taoWorkbookKhieuNai(duAn, hos, homNay, lich), `Khieu-nai-cuong-che_${tenAnToan(duAn.ten)}.xlsx`);
}

/** 1.2.0 (C1) — Sổ văn bản đi của đơn vị (đã lọc): số, ký hiệu, ngày, mẫu, dự án, hộ, người cấp số. */
export async function xuatExcelSoVanBan(ds: import("../so-van-ban").VanBanDi[], tieuDe: string) {
  const { default: Excel } = await import("exceljs");
  const wb = new Excel.Workbook();
  wb.creator = "GPMB Sơn La";
  const vn = (iso?: string) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "");
  themTrang(wb, "Sổ văn bản đi", tieuDe, [
    { t: "STT", w: 6 }, { t: "Số, ký hiệu", w: 18 }, { t: "Ngày ký", w: 11 }, { t: "Mẫu", w: 8 }, { t: "Tên văn bản", w: 44 }, { t: "Dự án", w: 34 }, { t: "Hộ (mã)", w: 10 }, { t: "Người cấp số", w: 16 }, { t: "Thời điểm ghi sổ", w: 18 },
  ], ds.map((x, i) => [i + 1, x.soDayDu, vn(x.ngay), x.ma, x.tenMau, x.duAnTen, x.hoMa ?? "", x.nguoi ?? "", x.luc ? new Date(x.luc).toLocaleString("vi-VN") : ""]));
  await taiVe(wb, `So-van-ban-di_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/** 1.3.0 (D1, D2): Excel cấp tỉnh — kết quả phân cấp theo xã; lịch cưỡng chế toàn tỉnh (hạn gửi Công an theo lịch nghỉ của máy tỉnh). */
export async function xuatExcelPhanCapTinh(
  phanCap: { xa: string; theoNv: Record<string, number>; tong: number; ghiChu?: string }[],
  nhiemVu: { ma: string; noiDung: string; viTri: string }[],
  lich: { ngay: string; xa: string; duAn: string; loai: "KIEM_DEM" | "THU_HOI"; hanCongAn: string }[],
  tieuDe: { ky: string; qd: string },
) {
  const { default: Excel } = await import("exceljs");
  const wb = new Excel.Workbook();
  wb.creator = "GPMB Sơn La";
  const vn = (iso: string) => iso.split("-").reverse().join("/");
  if (phanCap.length)
    themTrang(wb, "Ket qua phan cap", `KẾT QUẢ THỰC HIỆN NHIỆM VỤ ĐƯỢC PHÂN CẤP THEO XÃ, PHƯỜNG (${tieuDe.ky}) — QĐ ${tieuDe.qd}`,
      [{ t: "STT", w: 6 }, { t: "Xã, phường", w: 24 }, ...nhiemVu.map((n) => ({ t: `${n.noiDung} (${n.viTri})`, w: 16 })), { t: "Tổng", w: 9 }],
      [...phanCap.map((x, i) => [i + 1, x.ghiChu ? `${x.xa} (${x.ghiChu})` : x.xa, ...nhiemVu.map((n) => x.theoNv[n.ma] ?? 0), x.tong]), ["", "Cộng", ...nhiemVu.map((n) => phanCap.reduce((s, x) => s + (x.theoNv[n.ma] ?? 0), 0)), phanCap.reduce((s, x) => s + x.tong, 0)]]);
  if (lich.length)
    themTrang(wb, "Lich cuong che", "LỊCH CƯỠNG CHẾ TOÀN TỈNH (hồ sơ chưa kết thúc, đơn vị đã ghi ngày dự kiến)",
      [{ t: "STT", w: 6 }, { t: "Ngày dự kiến", w: 13 }, { t: "Xã, phường", w: 22 }, { t: "Dự án", w: 46 }, { t: "Loại", w: 30 }, { t: "Đề nghị Công an chậm nhất (05 ngày làm việc — Điều 37 NĐ 102/2024)", w: 22 }],
      lich.map((x, i) => [i + 1, vn(x.ngay), x.xa, x.duAn, x.loai === "KIEM_DEM" ? "Cưỡng chế kiểm đếm bắt buộc" : "Cưỡng chế thu hồi đất", vn(x.hanCongAn)]));
  if (!wb.worksheets.length) themTrang(wb, "Trong", "Không có số liệu", [{ t: "Ghi chú", w: 40 }], [["Các gói đã nhận chưa có số liệu phân cấp, lịch cưỡng chế (gói gửi từ bản 1.3.0, 1.2.0)"]]);
  await taiVe(wb, `Phan-cap-lich-cuong-che-toan-tinh_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
