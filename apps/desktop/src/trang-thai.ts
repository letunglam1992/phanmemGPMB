/**
 * Hiện trạng GPMB của hồ sơ, thống kê dự án, mốc tiến độ và cảnh báo tự động.
 * Quy tắc xác định trạng thái (thứ tự ưu tiên):
 *   1. HOAN_THANH  – đã bàn giao mặt bằng (Ho.banGiao, P1-4) — kết thúc GPMB đối với hộ (k5, k6 Đ87 LĐĐ 2024:
 *                    QĐ thu hồi ban hành sau chi trả; bàn giao là mốc cuối);
 *   1b. CHO_BAN_GIAO – bước 12 "Chi trả" đã xác nhận hoàn thành, chưa ghi bàn giao mặt bằng;
 *   2. VUONG_MAC   – cán bộ ghi vướng mắc; hoặc bước quá hạn kế hoạch; hoặc phương án đã niêm yết
 *                    (bước 6 trở đi) mà còn khoản "Thiếu căn cứ" (khi đang lập hồ sơ, thiếu căn cứ là bình thường);
 *   3. DANG_XU_LY  – đã bắt đầu từ bước 5 (lập phương án) trở đi;
 *   4. DA_KIEM_DEM – bước 4 (điều tra, kiểm đếm) đã hoàn thành;
 *   5. CHUA_KIEM_DEM.
 */
import { QD27_MAC_DINH, cauHinhThamQuyen, hanBaoCaoPhanCap } from "./van-ban/tham-quyen";
import { CAC_BUOC, daQuaBuoc, hoHieuLuc, tienDoHo, type DuAn, type Ho } from "./mo-hinh";
import type { KetQuaHo } from "./tinh-ho";

import { hoDaPheDuyet, hoLechSauPheDuyet } from "./phuong-an";
import { hanChinhLyBan, laDatNongNghiep, thongBaoNhom } from "./thu-tuc-ban";
import { thoiHanThongBao } from "./nq254";
import { HAN_BUOC, hanBuocChung, hanThuHoiNhom, nhomThuHoi, hanGuiQdBan, hanPheDuyetBan, hanThamDinhBan, ngayToTrinhPA, tinhHanBuoc, ghiChuDoiHanThamDinh } from "./han-buoc";
import { LICH_TRONG, type LichLamViec } from "./lich-lam-viec";
import { tinhChiTra, type GiaiDoanTyLe } from "./chi-tra";
import { dinhDang } from "@gpmb/core";
import { tinhKeHoachVon } from "./ke-hoach-von";
import { dtDaBanGiao, dtThuHoiHo } from "./ban-giao";
import { TEN_LOAI_DON, canhBaoThuTucDon, hanDon, hanGuiQd } from "./khieu-nai";
import { TEN_LOAI_CC, cuongCheDangMo, kiemCuongChe } from "./cuong-che";
export type TrangThaiGpmb = "HOAN_THANH" | "CHO_BAN_GIAO" | "DANG_XU_LY" | "DA_KIEM_DEM" | "VUONG_MAC" | "CHUA_KIEM_DEM";

export const THU_TU_TRANG_THAI: TrangThaiGpmb[] = ["HOAN_THANH", "CHO_BAN_GIAO", "DANG_XU_LY", "DA_KIEM_DEM", "VUONG_MAC", "CHUA_KIEM_DEM"];

export const TT_GPMB: Record<TrangThaiGpmb, { ten: string; mau: string; nen: string; bieuTuong: string }> = {
  HOAN_THANH: { ten: "Đã bàn giao mặt bằng", mau: "#44872a", nen: "rgba(68,135,42,0.30)", bieuTuong: "✓" },
  CHO_BAN_GIAO: { ten: "Đã chi trả, chờ bàn giao", mau: "#1f8a86", nen: "rgba(31,138,134,0.28)", bieuTuong: "◑" },
  DANG_XU_LY: { ten: "Đang xử lý", mau: "#c98a1e", nen: "rgba(201,138,30,0.30)", bieuTuong: "◔" },
  DA_KIEM_DEM: { ten: "Đã kiểm đếm", mau: "#2f6bd0", nen: "rgba(47,107,208,0.26)", bieuTuong: "▤" },
  VUONG_MAC: { ten: "Vướng mắc / chưa hoàn tất", mau: "#cc3b2e", nen: "rgba(204,59,46,0.28)", bieuTuong: "!" },
  CHUA_KIEM_DEM: { ten: "Chưa kiểm đếm", mau: "#8b918c", nen: "rgba(139,145,140,0.24)", bieuTuong: "○" },
};

const xong = (h: Ho, ma: string) => h.tienDo[ma]?.trangThai === "XONG";
/** Đã qua bước (xong hoặc không áp dụng) — dùng cho quá hạn, mốc. */
const qua = (h: Ho, ma: string) => daQuaBuoc(h.tienDo[ma]?.trangThai);
const batDau = (h: Ho, ma: string) => {
  const t = h.tienDo[ma]?.trangThai;
  return t === "DANG" || t === "CHO_DUYET" || t === "XONG";
};

/** Phương án đã đưa ra niêm yết (bước 6 trở đi đã bắt đầu). */
export const daNiemYet = (h: Ho) => CAC_BUOC.slice(5).some((b) => batDau(h, b.ma));
const dangLapPhuongAn = (h: Ho) => CAC_BUOC.slice(4).some((b) => batDau(h, b.ma));

export function buocQuaHan(duAn: DuAn, h0: Ho, homNay: string): string[] {
  const h = hoHieuLuc(duAn, h0);
  const kh = duAn.keHoach ?? {};
  return CAC_BUOC.filter((b) => kh[b.ma] && kh[b.ma]! < homNay && !qua(h, b.ma)).map((b) => b.ma);
}

/** Vướng mắc ghi theo từng bước riêng của hộ (5–16). */
export function vuongMacBuoc(h: Ho): { ma: string; ten: string; noiDung: string; ngay?: string }[] {
  return CAC_BUOC.filter((b) => h.tienDo[b.ma]?.vuongMac?.trim()).map((b) => ({ ma: b.ma, ten: b.ten, noiDung: h.tienDo[b.ma]!.vuongMac!.trim(), ngay: h.tienDo[b.ma]!.vuongMacNgay }));
}

const DEM_TT = new WeakMap<Ho, { duAn: DuAn; kq: KetQuaHo; homNay: string; tt: TrangThaiGpmb }>();
/** Hiện trạng GPMB của hồ sơ — ghi nhớ theo (hồ sơ, dự án, kết quả tính, ngày) (P1-1). */
export function trangThaiHo(duAn: DuAn, h0: Ho, kq: KetQuaHo, homNay: string): TrangThaiGpmb {
  const c = DEM_TT.get(h0);
  if (c && c.duAn === duAn && c.kq === kq && c.homNay === homNay) return c.tt;
  const tt = tinhTrangThaiHo(duAn, h0, kq, homNay);
  DEM_TT.set(h0, { duAn, kq, homNay, tt });
  return tt;
}

function tinhTrangThaiHo(duAn: DuAn, h0: Ho, kq: KetQuaHo, homNay: string): TrangThaiGpmb {
  const h = hoHieuLuc(duAn, h0);
  if (h0.banGiao?.ngay) return "HOAN_THANH";
  // Đã chi trả: chờ bàn giao — trừ khi cán bộ ghi vướng mắc (vd. chưa bàn giao do tranh chấp)
  if (xong(h, "12") && !h.vuongMac?.noiDung && !vuongMacBuoc(h0).length) return "CHO_BAN_GIAO";
  if (h.vuongMac?.noiDung || vuongMacBuoc(h0).length || buocQuaHan(duAn, h, homNay).length || (kq.tong.soDongThieuCanCu > 0 && daNiemYet(h))) return "VUONG_MAC";
  if (CAC_BUOC.slice(4).some((b) => batDau(h, b.ma))) return "DANG_XU_LY";
  if (xong(h, "4")) return "DA_KIEM_DEM";
  return "CHUA_KIEM_DEM";
}

export interface ThongKeDuAn {
  soHo: number;
  theoTrangThai: Record<TrangThaiGpmb, number>;
  soThua: number;
  soThuaDaKiemDem: number;
  /** Tiến độ chung = số bước đã hoàn thành / tổng số bước áp dụng của các hộ (bỏ bước "không áp dụng" — P1-3). */
  tienDoChung: number;
  /** Số hộ đã qua từng chặng. */
  chang: { ten: string; soHo: number; buoc: string }[];
  capNhatCuoi: string | null;
  /** Diện tích thu hồi / đã bàn giao mặt bằng (m², P1-4) — chỉ số "% mặt bằng đã bàn giao". */
  dtThuHoi: number;
  dtDaBanGiao: number;
}

export const CAC_CHANG = [
  { ten: "Hồ sơ", buoc: "1" },
  { ten: "Kiểm đếm", buoc: "4" },
  { ten: "Lập phương án", buoc: "5" },
  { ten: "Phê duyệt", buoc: "9" },
  { ten: "Chi trả", buoc: "12" },
  { ten: "Thu hồi, bàn giao", buoc: "13" },
];

/**
 * P1-1: ghi nhớ kết quả tổng hợp một dự án theo (dự án, ngày, từng phần tử danh sách) — danh sách tạo lại nhưng các
 * phần tử (hồ sơ, kết quả tính) giữ nguyên tham chiếu thì dùng lại kết quả, so sánh O(n) thay vì tính lại.
 */
function nhoDuAn<A extends object, R>() {
  const m = new WeakMap<DuAn, { homNay: string; ds: A[]; khoa: (a: A) => unknown[]; r: R }>();
  return (duAn: DuAn, ds: A[], homNay: string, khoa: (a: A) => unknown[], tinh: () => R): R => {
    const c = m.get(duAn);
    if (c && c.homNay === homNay && c.ds.length === ds.length && ds.every((x, i) => khoa(x).every((v, j) => v === c.khoa(c.ds[i]!)[j]))) return c.r;
    const r = tinh();
    m.set(duAn, { homNay, ds, khoa, r });
    return r;
  };
}
const nhoThongKe = nhoDuAn<{ h: Ho; k: KetQuaHo }, ThongKeDuAn>();
const nhoMoc = nhoDuAn<Ho, MocTienDo[]>();

export function thongKe(duAn: DuAn, ds: { h: Ho; k: KetQuaHo }[], homNay: string): ThongKeDuAn {
  return nhoThongKe(duAn, ds, homNay, (x) => [x.h, x.k], () => tinhThongKe(duAn, ds, homNay));
}

function tinhThongKe(duAn: DuAn, ds: { h: Ho; k: KetQuaHo }[], homNay: string): ThongKeDuAn {
  const theoTrangThai = Object.fromEntries(THU_TU_TRANG_THAI.map((t) => [t, 0])) as Record<TrangThaiGpmb, number>;
  let soThua = 0, soThuaDaKiemDem = 0, soBuocXong = 0, soBuocApDung = 0, dtThuHoi = 0, dtBanGiao = 0;
  let capNhatCuoi: string | null = null;
  for (const { h: h0, k } of ds) {
    const h = hoHieuLuc(duAn, h0);
    theoTrangThai[trangThaiHo(duAn, h, k, homNay)]++;
    soThua += h.thua.length;
    if (xong(h, "4")) soThuaDaKiemDem += h.thua.length;
    else soThuaDaKiemDem += h.thua.filter((t) => h.taiSan.some((x) => x.thuaId === t.id)).length;
    dtThuHoi += dtThuHoiHo(h0).toNumber();
    dtBanGiao += dtDaBanGiao(h0).toNumber();
    const td = tienDoHo(h);
    soBuocXong += td.xong;
    soBuocApDung += td.apDung;
    for (const n of h.nhatKy) if (!capNhatCuoi || n.luc > capNhatCuoi) capNhatCuoi = n.luc;
  }
  return {
    soHo: ds.length,
    theoTrangThai,
    soThua,
    soThuaDaKiemDem,
    tienDoChung: soBuocApDung ? soBuocXong / soBuocApDung : 0,
    chang: CAC_CHANG.map((c) => ({ ...c, soHo: ds.filter(({ h }) => xong(hoHieuLuc(duAn, h), c.buoc)).length })),
    capNhatCuoi,
    dtThuHoi,
    dtDaBanGiao: dtBanGiao,
  };
}

export type TrangThaiMoc = "HOAN_THANH" | "DANG_XU_LY" | "QUA_HAN" | "CHUA_DEN_HAN" | "CHUA_CO_KE_HOACH";

export const TT_MOC: Record<TrangThaiMoc, { ten: string; lop: string }> = {
  HOAN_THANH: { ten: "Hoàn thành", lop: "nhan-xanh" },
  DANG_XU_LY: { ten: "Đang xử lý", lop: "nhan-vang" },
  QUA_HAN: { ten: "Quá hạn kế hoạch", lop: "nhan-do" },
  CHUA_DEN_HAN: { ten: "Chưa đến hạn", lop: "nhan-xam" },
  CHUA_CO_KE_HOACH: { ten: "Chưa có kế hoạch", lop: "nhan-xam" },
};

export interface MocTienDo {
  ma: string;
  ten: string;
  ngayKeHoach: string | null;
  soXong: number;
  soHo: number;
  trangThai: TrangThaiMoc;
}

/** Mốc tiến độ cấp dự án: tổng hợp trạng thái bước của mọi hộ so với kế hoạch. */
export function mocTienDo(duAn: DuAn, hos0: Ho[], homNay: string): MocTienDo[] {
  return nhoMoc(duAn, hos0, homNay, (h) => [h], () => tinhMocTienDo(duAn, hos0, homNay));
}

function tinhMocTienDo(duAn: DuAn, hos0: Ho[], homNay: string): MocTienDo[] {
  const hos = hos0.map((h) => hoHieuLuc(duAn, h));
  return CAC_BUOC.map((b) => {
    const soXong = hos.filter((h) => qua(h, b.ma)).length;
    const coBatDau = hos.some((h) => batDau(h, b.ma));
    const kh = duAn.keHoach?.[b.ma] ?? null;
    let trangThai: TrangThaiMoc;
    if (hos.length && soXong === hos.length) trangThai = "HOAN_THANH";
    else if (kh && kh < homNay) trangThai = "QUA_HAN";
    else if (coBatDau) trangThai = "DANG_XU_LY";
    else trangThai = kh ? "CHUA_DEN_HAN" : "CHUA_CO_KE_HOACH";
    return { ma: b.ma, ten: b.ten, ngayKeHoach: kh, soXong, soHo: hos.length, trangThai };
  });
}

export interface CanhBao {
  muc: "CAO" | "TRUNG_BINH" | "THONG_TIN";
  noiDung: string;
  canCu?: string;
  hoId?: string;
  duAnId: string;
}

const soNgay = (tu: string, den: string) => Math.round((Date.parse(den) - Date.parse(tu)) / 86400000);

/** Cảnh báo tự động — chỉ dùng các thời hạn có căn cứ (docs/05) hoặc kế hoạch do cán bộ nhập. */
export function canhBaoDuAn(duAn: DuAn, ds: { h: Ho; k: KetQuaHo }[], homNay: string, lich: LichLamViec = LICH_TRONG, tyLeCham: GiaiDoanTyLe[] = []): CanhBao[] {
  const out: CanhBao[] = [];
  for (const m of mocTienDo(duAn, ds.map((x) => x.h), homNay))
    if (m.trangThai === "QUA_HAN")
      out.push({ muc: "CAO", duAnId: duAn.id, noiDung: `Bước ${m.ma}. ${m.ten}: quá hạn kế hoạch ${m.ngayKeHoach} (${m.soXong}/${m.soHo} hộ hoàn thành)` });
  for (const ma of ["1", "2", "3", "4"]) {
    const c = duAn.tienDoChung?.[ma];
    if (c?.trangThai === "CHO_DUYET")
      out.push({ muc: "THONG_TIN", duAnId: duAn.id, noiDung: `Bước chung ${ma}. ${CAC_BUOC.find((b) => b.ma === ma)?.ten ?? ""}: chờ duyệt (áp dụng cho mọi hộ của dự án)` });
    for (const d of duAn.dotThuHoi ?? [])
      if (d.tienDoChung?.[ma]?.trangThai === "CHO_DUYET")
        out.push({ muc: "THONG_TIN", duAnId: duAn.id, noiDung: `${d.ten || `Đợt ${d.so}`} – bước chung ${ma}. ${CAC_BUOC.find((b) => b.ma === ma)?.ten ?? ""}: chờ duyệt (áp dụng cho hộ thuộc đợt)` });
  }
  // 1.0.12: hạn thẩm định theo bản phương án (một cảnh báo cho cả bản thay cho từng hộ)
  const trongBan = new Set((duAn.phuongAn ?? []).filter((p) => p.trangThai !== "DA_HUY").flatMap((p) => p.ho.map((x) => x.hoId)));
  for (const p of duAn.phuongAn ?? []) {
    const t = hanThamDinhBan(p, ds.map((x) => hoHieuLuc(duAn, x.h)), homNay, lich);
    if (!t?.hanChot) continue;
    const hc = t.hanChot.split("-").reverse().join("/");
    const gc = ghiChuDoiHanThamDinh(t, homNay, lich);
    if (t.trangThai === "QUA_HAN") out.push({ muc: "CAO", duAnId: duAn.id, noiDung: `Phương án bản ${p.so}: quá hạn thẩm định (hạn ${hc}, 30 ngày từ ngày nhận đủ hồ sơ) — chưa ghi nhận kết quả thẩm định${gc ? `. ${gc}` : ""}`, canCu: t.han.canCu });
    else if (t.trangThai === "SAP_HET") out.push({ muc: "TRUNG_BINH", duAnId: duAn.id, noiDung: `Phương án bản ${p.so}: sắp hết hạn thẩm định (${hc}, còn ${t.conLai} ngày)${gc ? `. ${gc}` : ""}`, canCu: t.han.canCu });
  }
  // 1.2.0 (B1): bước chung 2, 3 — hạn theo Mục V Phần II Sổ tay QĐ 1966 (văn bản hướng dẫn của tỉnh → mức trung bình)
  for (const { ten, t } of hanBuocChung(duAn, homNay, lich)) {
    if (t.trangThai !== "QUA_HAN" && t.trangThai !== "SAP_HET") continue;
    const tenB = CAC_BUOC.find((b) => b.ma === t.han.buoc)?.ten ?? "";
    const hc = t.hanChot!.split("-").reverse().join("/");
    out.push({ muc: "TRUNG_BINH", duAnId: duAn.id, noiDung: `${ten}: bước ${t.han.buoc}. ${tenB} ${t.trangThai === "QUA_HAN" ? "quá hạn" : "sắp hết hạn"} (hạn ${hc}, ${t.han.soNgay} ngày kể từ ${t.han.buoc === "2" ? "ngày phê duyệt kế hoạch" : "ngày nhận tờ trình"})`, canCu: t.han.canCu });
  }
  // 1.0.13: hạn phê duyệt theo bản (5 ngày làm việc từ ngày nhận tờ trình — mặc định ngày tờ trình mẫu 13 / R4)
  for (const p of duAn.phuongAn ?? []) {
    const t = hanPheDuyetBan(p, ds.map((x) => hoHieuLuc(duAn, x.h)), homNay, lich, ngayToTrinhPA(duAn, p));
    if (!t?.hanChot) continue;
    const hc = t.hanChot.split("-").reverse().join("/");
    if (t.trangThai === "QUA_HAN") out.push({ muc: "CAO", duAnId: duAn.id, noiDung: `Phương án bản ${p.so}: quá hạn phê duyệt (hạn ${hc}, 5 ngày làm việc từ ngày nhận tờ trình) — chưa ghi nhận phê duyệt`, canCu: t.han.canCu });
    else if (t.trangThai === "SAP_HET") out.push({ muc: "TRUNG_BINH", duAnId: duAn.id, noiDung: `Phương án bản ${p.so}: sắp hết hạn phê duyệt (${hc}, còn ${t.conLai} ngày làm việc)`, canCu: t.han.canCu });
  }
  // 1.0.15: hạn ban hành QĐ thu hồi đất (bước 13) theo đợt — một dòng cho cả đợt; 1.0.16: hộ chưa xếp đợt / cả dự án
  // không chia đợt cũng một dòng
  for (const n of nhomThuHoi(duAn, ds.map((x) => hoHieuLuc(duAn, x.h)))) {
    const t = hanThuHoiNhom(n.hos, homNay, lich);
    // 1.0.18 (A4): thông báo thu hồi của nhóm — 90/180 ngày trước QĐ (k1 Đ85; từ 01/01/2026: 60/120 — điểm a k9 Đ3 NQ 254), hiệu lực 12 tháng (k5 Đ85)
    const tb = thongBaoNhom(duAn, n.id, n.hos);
    const vn = (iso: string) => iso.split("-").reverse().join("/");
    if (tb && tb.conLai && homNay > tb.hieuLucDen)
      out.push({ muc: "CAO", duAnId: duAn.id, noiDung: `${n.ten}: thông báo thu hồi ngày ${vn(tb.ngayTb)} đã hết hiệu lực 12 tháng (đến ${vn(tb.hieuLucDen)}) — còn ${tb.conLai} hộ chưa có quyết định thu hồi`, canCu: "khoản 5 Điều 85 Luật Đất đai 2024" });
    if (tb && tb.soNgay > 0 && tb.conLai && t?.moc && t.moc < tb.somNhat)
      out.push({ muc: "TRUNG_BINH", duAnId: duAn.id, noiDung: `${n.ten}: ngày đủ điều kiện ban hành QĐ thu hồi (${vn(t.moc)}) trước ngày đủ ${tb.soNgay} ngày kể từ thông báo (${vn(tb.somNhat)}) — trừ trường hợp người có đất đồng ý thu hồi trước hạn (khoản 2 Điều 85)`, canCu: tb.canCu });
    if (!t?.hanChot) continue;
    const hc = t.hanChot.split("-").reverse().join("/");
    if (t.trangThai === "QUA_HAN") out.push({ muc: "CAO", duAnId: duAn.id, noiDung: `${n.ten}: quá hạn ban hành quyết định thu hồi đất (hạn ${hc}, 10 ngày từ ngày đủ điều kiện) — còn hộ chưa xác nhận bước 13`, canCu: t.han.canCu });
    else if (t.trangThai === "SAP_HET") out.push({ muc: "TRUNG_BINH", duAnId: duAn.id, noiDung: `${n.ten}: sắp hết hạn ban hành quyết định thu hồi đất (${hc}, còn ${t.conLai} ngày)`, canCu: t.han.canCu });
  }
  // 1.0.17: hạn chỉnh lý hồ sơ địa chính (bước 15) theo bản đã phê duyệt — một dòng cho cả bản
  const duyetHienHanh = hoDaPheDuyet(duAn.phuongAn ?? []);
  for (const p of duAn.phuongAn ?? []) {
    const t = hanChinhLyBan(p, ds.map((x) => hoHieuLuc(duAn, x.h)), duAn.phuongAn ?? [], homNay, lich);
    if (!t?.hanChot) continue;
    const hc = t.hanChot.split("-").reverse().join("/");
    if (t.trangThai === "QUA_HAN") out.push({ muc: "CAO", duAnId: duAn.id, noiDung: `Phương án bản ${p.so}: quá hạn chỉnh lý hồ sơ địa chính (hạn ${hc}, 3 ngày làm việc sau khi hoàn thành chi trả) — còn hộ chưa xác nhận bước 15`, canCu: t.han.canCu });
    else if (t.trangThai === "SAP_HET") out.push({ muc: "TRUNG_BINH", duAnId: duAn.id, noiDung: `Phương án bản ${p.so}: sắp hết hạn chỉnh lý hồ sơ địa chính (${hc}, còn ${t.conLai} ngày làm việc)`, canCu: t.han.canCu });
  }
  // 1.0.14: hạn gửi QĐ phê duyệt đến từng người (bước 11) theo bản đã phê duyệt
  for (const p of duAn.phuongAn ?? []) {
    const t = hanGuiQdBan(p, ds.map((x) => hoHieuLuc(duAn, x.h)), homNay, lich);
    if (!t?.hanChot) continue;
    const hc = t.hanChot.split("-").reverse().join("/");
    if (t.trangThai === "QUA_HAN") out.push({ muc: "CAO", duAnId: duAn.id, noiDung: `Phương án bản ${p.so}: quá hạn gửi quyết định phê duyệt đến từng người (hạn ${hc}, 3 ngày làm việc từ ngày phê duyệt) — còn hộ chưa xác nhận bước 11`, canCu: t.han.canCu });
    else if (t.trangThai === "SAP_HET") out.push({ muc: "TRUNG_BINH", duAnId: duAn.id, noiDung: `Phương án bản ${p.so}: sắp hết hạn gửi quyết định phê duyệt đến từng người (${hc}, còn ${t.conLai} ngày làm việc)`, canCu: t.han.canCu });
  }
  for (const { h: h0, k } of ds) {
    const h = hoHieuLuc(duAn, h0);
    const ct = tinhChiTra(h, duAn.phuongAn ?? [], tyLeCham, homNay);
    if (ct.trangThai !== "CHUA_DUYET") {
      if (ct.conLai!.gt(0) && ct.hanChi! < homNay)
        out.push({ muc: "CAO", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: quá hạn chi trả (hạn ${ct.hanChi!.split("-").reverse().join("/")}), còn ${dinhDang(ct.conLai!, 0)} đ; tiền chậm trả tạm tính ${ct.tienChamTra ? `${dinhDang(ct.tienChamTra, 0)} đ` : "chưa tính được (thiếu tỷ lệ)"}`, canCu: "điểm a, b khoản 3 Điều 94 Luật Đất đai 2024" });
      else if (ct.chamTra.length && !(h.chiTra?.nguyenNhanCham))
        out.push({ muc: "TRUNG_BINH", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: có khoản chi sau hạn — cần xác nhận nguyên nhân chậm để lập phương án chi trả bồi thường chậm`, canCu: "điểm b khoản 3 Điều 94 Luật Đất đai 2024" });
      if (ct.trangThai === "CHI_VUOT") out.push({ muc: "CAO", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: đã chi vượt số được duyệt` });
    }
    const b9 = h.tienDo["9"];
    if (ct.trangThai === "CHUA_DUYET" && b9?.trangThai === "XONG" && b9.ngay && !xong(h, "12") && soNgay(b9.ngay, homNay) > 30)
      out.push({ muc: "CAO", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: quá 30 ngày kể từ phê duyệt phương án chưa chi trả (${soNgay(b9.ngay, homNay)} ngày)`, canCu: "khoản 3 Điều 94 Luật Đất đai 2024" });
    const b13 = h.tienDo["13"];
    // P3-1: hộ thuộc đợt → tính từ ngày thông báo thu hồi của đợt (trống thì theo dự án)
    const dotTb = h.dotId ? duAn.dotThuHoi?.find((d) => d.id === h.dotId) : undefined;
    const ngayTb = dotTb?.ngayThongBao || duAn.ngayThongBao;
    const banHanhLai = dotTb?.ngayThongBao ? !!dotTb.thongBaoBanHanhLai : !!duAn.thongBaoBanHanhLai;
    if (b13?.ngay && ngayTb) {
      const kc = soNgay(ngayTb, b13.ngay);
      const coPnn = h.thua.some((t) => !laDatNongNghiep(t.loaiDat));
      const { soNgay: toiThieu, canCu } = thoiHanThongBao(ngayTb, coPnn, banHanhLai);
      if (kc < toiThieu)
        out.push({ muc: "CAO", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: QĐ thu hồi cách thông báo ${kc} ngày (< ${toiThieu} ngày; trừ trường hợp người có đất đồng ý thu hồi trước hạn — khoản 2 Điều 85)`, canCu });
    }
    for (const han of HAN_BUOC) {
      if ((han.buoc === "8" || han.buoc === "9" || han.buoc === "11") && trongBan.has(h.id)) continue; // đã báo theo bản phương án
      if (han.buoc === "13") continue; // đã báo theo nhóm (đợt / chưa xếp đợt / cả dự án)
      if (han.buoc === "2" || han.buoc === "3") continue; // bước chung — báo theo dự án / đợt (hanBuocChung)
      if (han.buoc === "15" && duyetHienHanh.has(h.id)) continue; // đã báo theo bản phương án
      const t = tinhHanBuoc(h, han, homNay, lich);
      const ten = CAC_BUOC.find((b) => b.ma === han.buoc)?.ten ?? "";
      const dv = han.loai === "NLV" ? "ngày làm việc" : "ngày";
      const hc = t.hanChot?.split("-").reverse().join("/");
      if (t.trangThai === "QUA_HAN") out.push({ muc: "CAO", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: bước ${han.buoc}. ${ten} quá hạn (hạn ${hc}, ${han.soNgay} ${dv})`, canCu: han.canCu });
      else if (t.trangThai === "SAP_HET") out.push({ muc: "TRUNG_BINH", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: bước ${han.buoc}. ${ten} sắp hết hạn (${hc}, còn ${t.conLai} ${dv})`, canCu: han.canCu });
    }
    if (h.vuongMac?.noiDung) out.push({ muc: "TRUNG_BINH", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: ${h.vuongMac.noiDung}` });
    // 1.0.20 (B1): đơn khiếu nại, kiến nghị quá hạn / sắp hết hạn thụ lý, giải quyết
    for (const d of h.khieuNai ?? []) {
      const t = hanDon(d, homNay, lich);
      const ten = `${TEN_LOAI_DON[d.loai]}${d.loai === "KHIEU_NAI" ? ` lần ${d.lan ?? 1}` : ""} nhận ngày ${d.ngayNhan.split("-").reverse().join("/")}`;
      const hc = t.han?.split("-").reverse().join("/");
      if (t.tt === "QUA_HAN_THU_LY") out.push({ muc: "CAO", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: ${ten} quá hạn thụ lý (hạn ${hc})`, canCu: t.canCu });
      else if (t.tt === "QUA_HAN") out.push({ muc: "CAO", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: ${ten} quá hạn giải quyết (hạn ${hc}, ${t.soNgay} ngày)`, canCu: t.canCu });
      else if (t.tt === "SAP_HET") out.push({ muc: "TRUNG_BINH", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: ${ten} sắp hết hạn giải quyết (${hc}, còn ${t.conLai} ngày)`, canCu: t.canCu });
      for (const c of canhBaoThuTucDon(d, homNay, lich)) if (c.muc === "CAO") out.push({ muc: "TRUNG_BINH", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: ${ten} — ${c.noiDung}`, canCu: c.canCu });
      const g = hanGuiQd(d, homNay, lich);
      if (g?.quaHan) out.push({ muc: "TRUNG_BINH", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: ${ten} — chưa ghi ngày gửi quyết định giải quyết (hạn ${g.han.split("-").reverse().join("/")}, ${g.soNgay} ngày làm việc từ ngày ban hành)`, canCu: g.canCu });
    }
    // 1.0.20 (B2): cưỡng chế — điều kiện, thời hạn mức cao
    for (const c of h.cuongChe ?? [])
      for (const k of kiemCuongChe(c, h, homNay, lich).filter((x) => x.muc === "CAO" || x.nhac))
        out.push({ muc: k.muc === "CAO" ? "CAO" : "TRUNG_BINH", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: ${TEN_LOAI_CC[c.loai].toLowerCase()} — ${k.noiDung}`, canCu: k.canCu });
    for (const v of vuongMacBuoc(h)) out.push({ muc: "TRUNG_BINH", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: vướng mắc ở bước ${v.ma}. ${v.ten} — ${v.noiDung}` });
    if (k.tong.soDongThieuCanCu && dangLapPhuongAn(h))
      out.push({ muc: daNiemYet(h) ? "CAO" : "TRUNG_BINH", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: ${k.tong.soDongThieuCanCu} khoản thiếu căn cứ${daNiemYet(h) ? " (phương án đã niêm yết)" : ""}` });
    if (Object.values(h.tienDo).some((b) => b.trangThai === "CHO_DUYET" && !b.tuDuAn)) out.push({ muc: "THONG_TIN", duAnId: duAn.id, hoId: h.id, noiDung: `${h.ma} · ${h.ten}: có bước chờ duyệt` });
  }
  for (const l of hoLechSauPheDuyet(duAn.phuongAn ?? [], ds))
    out.push({ muc: "CAO", duAnId: duAn.id, hoId: l.h.id, noiDung: `${l.h.ma} · ${l.h.ten}: hồ sơ đã sửa sau khi phương án bản ${l.ban.so} được phê duyệt${l.ban.pheDuyet?.so ? ` (${l.ban.pheDuyet.so})` : ""} — tạm tính khác số đã duyệt; nếu đúng cần lập phương án điều chỉnh` });
  const chuaDu = ds.filter(({ h, k }) => k.tong.soDongThieuCanCu && !dangLapPhuongAn(hoHieuLuc(duAn, h))).length;
  if (chuaDu) out.push({ muc: "THONG_TIN", duAnId: duAn.id, noiDung: `${chuaDu} hồ sơ đang điều tra, kiểm đếm chưa đủ số liệu tính (giá đất, khối lượng…)` });
  // M-1: kế hoạch vốn — chỉ khi dự án đã nhập kế hoạch vốn (tránh nhắc thông tin ở mọi dự án)
  if (duAn.keHoachVon?.length) {
    const v = tinhKeHoachVon(duAn, ds.map((x) => x.h), tyLeCham, homNay);
    for (const c of v.canhBao) if (c.muc !== "THONG_TIN") out.push({ muc: c.muc, duAnId: duAn.id, noiDung: `Kế hoạch vốn: ${c.noiDung}`, canCu: "Số vốn, quyết định giao do đơn vị nhập (Chi trả, kinh phí → Kế hoạch vốn)" });
  }
  return out;
}

/**
 * Cảnh báo chung: văn bản phân cấp đang áp dụng (mặc định QĐ 27/2026 — hết hiệu lực 01/3/2027, VM-18) — báo trước 60 ngày;
 * 1.3.0 (A1): hạn báo cáo định kỳ 06 tháng kết quả thực hiện nhiệm vụ được phân cấp (khoản 2 Điều 4 QĐ 27/2026) — báo trước 15 ngày.
 */
export function canhBaoChung(homNay: string, lich?: LichLamViec, thieuKhoaKhoiPhuc = false): { noiDung: string; canCu: string; muc?: "TRUNG_BINH"; caiDat?: boolean; baoCaoPhanCap?: boolean }[] {
  const tq = cauHinhThamQuyen();
  const out: ReturnType<typeof canhBaoChung> = [];
  const nam = Number(homNay.slice(0, 4));
  if (lich && !lich.namDaDu.includes(nam))
    out.push({ noiDung: `Chưa xác nhận danh mục ngày nghỉ lễ, Tết năm ${nam} — hạn tính theo ngày làm việc hiện chỉ trừ thứ Bảy, Chủ nhật`, canCu: "VM-25 · bấm để mở Cài đặt → Lịch ngày nghỉ", muc: "TRUNG_BINH", caiDat: true });
  if (thieuKhoaKhoiPhuc)
    out.push({ noiDung: "Chưa đặt mật khẩu khôi phục cho sao lưu — quên mật khẩu sao lưu thì không mở được tệp; máy hỏng thì không mở được bản sao lưu tự động trên máy khác", canCu: "P0-5 · bấm để mở Cài đặt → Tự động sao lưu (tài khoản Quản trị)", muc: "TRUNG_BINH", caiDat: true });
  const bc = hanBaoCaoPhanCap(homNay);
  if (bc && soNgay(homNay, bc.han) <= 15)
    out.push({ noiDung: `Báo cáo kết quả thực hiện nhiệm vụ được phân cấp gửi UBND tỉnh (qua Sở Nông nghiệp và Môi trường) trước ngày ${bc.han.split("-").reverse().join("/")} — Báo cáo tổng hợp → Báo cáo phân cấp`, canCu: `khoản 2 Điều 4 QĐ ${tq.so}`, muc: "TRUNG_BINH", baoCaoPhanCap: true });
  if (tq.hetHieuLucTu) {
    const con = soNgay(homNay, tq.hetHieuLucTu);
    if (con <= 60) out.push({ noiDung: con > 0 ? `QĐ ${tq.so} (phân cấp, ủy quyền) hết hiệu lực sau ${con} ngày` : `QĐ ${tq.so} đã hết hiệu lực — kiểm tra thẩm quyền, cập nhật ở Cài đặt → Thẩm quyền phân cấp`, canCu: tq.so === QD27_MAC_DINH.so ? `khoản 1 Điều 6 QĐ ${tq.so} (VM-18)` : `QĐ ${tq.so}`, caiDat: con <= 0 });
  }
  return out;
}

export const homNayIso = () => new Date().toISOString().slice(0, 10);

/**
 * Khó khăn, vướng mắc của hộ để hiện trong danh sách: nội dung cán bộ ghi + các điểm phần mềm phát hiện
 * (bước quá hạn kế hoạch, khoản thiếu căn cứ khi phương án đã niêm yết, bước chờ duyệt).
 */
export function vuongMacHo(duAn: DuAn, h0: Ho, kq: KetQuaHo, homNay: string): { noiDung: string; muc: "CAO" | "TRUNG_BINH" }[] {
  const h = hoHieuLuc(duAn, h0);
  const out: { noiDung: string; muc: "CAO" | "TRUNG_BINH" }[] = [];
  if (h.vuongMac?.noiDung) out.push({ noiDung: h.vuongMac.noiDung, muc: "CAO" });
  for (const v of vuongMacBuoc(h0)) out.push({ noiDung: `Bước ${v.ma}. ${v.ten}: ${v.noiDung}`, muc: "CAO" });
  const qh = buocQuaHan(duAn, h, homNay);
  if (qh.length) out.push({ noiDung: `Quá hạn kế hoạch bước ${qh.join(", ")}`, muc: "CAO" });
  if (kq.tong.soDongThieuCanCu > 0 && daNiemYet(h)) out.push({ noiDung: `${kq.tong.soDongThieuCanCu} khoản thiếu căn cứ (đã niêm yết)`, muc: "CAO" });
  else if (kq.tong.soDongThieuCanCu > 0) out.push({ noiDung: `${kq.tong.soDongThieuCanCu} khoản thiếu căn cứ`, muc: "TRUNG_BINH" });
  // 1.0.20: đơn khiếu nại, kiến nghị chưa giải quyết; hồ sơ cưỡng chế chưa kết thúc
  const don = (h0.khieuNai ?? []).filter((d) => !d.ketQua);
  if (don.length) {
    const qh = don.filter((d) => /^QUA_HAN/.test(hanDon(d, homNay, LICH_TRONG).tt)).length;
    out.push({ noiDung: `${don.length} đơn khiếu nại, kiến nghị đang giải quyết${qh ? ` (${qh} quá hạn)` : ""}`, muc: qh ? "CAO" : "TRUNG_BINH" });
  }
  const cc = cuongCheDangMo(h0);
  if (cc.length) out.push({ noiDung: cc.map((c) => TEN_LOAI_CC[c.loai]).join("; ") + " — đang thực hiện", muc: "CAO" });
  const cho = CAC_BUOC.filter((b) => h.tienDo[b.ma]?.trangThai === "CHO_DUYET" && !h.tienDo[b.ma]?.tuDuAn).map((b) => b.ma);
  if (cho.length) out.push({ noiDung: `Bước ${cho.join(", ")} chờ duyệt`, muc: "TRUNG_BINH" });
  return out;
}

/** Hộ đã qua chặng (CAC_CHANG) — dùng lọc danh sách khi bấm vào dải quy trình. */
export const daQuaChang = (duAn: DuAn, h: Ho, buoc: string) => xong(hoHieuLuc(duAn, h), buoc);
