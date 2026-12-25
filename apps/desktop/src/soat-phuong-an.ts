/**
 * Soát phương án trước khi chốt (docs/17 §11.1) — bộ quy tắc kiểm tra chéo hồ sơ, chỉ để NHẮC, không tự sửa, không chặn
 * (việc chặn chốt hộ còn "Thiếu căn cứ"/"Cần xác nhận" đã có ở QD-03).
 * Mỗi quy tắc ghi căn cứ; quy tắc thuần số liệu (không có điều kiện pháp lý) ghi "Kiểm tra số liệu".
 * Phần mềm KHÔNG kết luận hộ được hay không được bồi thường, hỗ trợ, bố trí TĐC — chỉ chỉ ra chỗ cần cán bộ xem xét.
 */
import { D } from "@gpmb/core";
import type { KetQuaHo } from "./tinh-ho";
import { laDatNN, laDatO } from "./tinh-ho";
import { tienDoHieuLuc, type DuAn, type Ho } from "./mo-hinh";
import { nhomMaTrung } from "./ma-ho";
import { hienSo, laSoMay } from "./so";
import { soatQuyTdc } from "./quy-tdc";
import { canhBaoHoTroTrung, type HoSoNguoi } from "./nguoi-co-dat";
import { TEN_CAP, doiChieuDienTich, doiChieuTongDt, type NguongLechDt } from "./doi-chieu-dt";
import { trangThaiDoiThoai } from "./doi-thoai";
import { LICH_TRONG, type LichLamViec } from "./lich-lam-viec";
import { HE_SO_IQR, ratSoatBatThuong } from "./bat-thuong";

export type MucSoat = "LOI" | "CANH_BAO" | "THONG_TIN";
export const TEN_MUC_SOAT: Record<MucSoat, string> = { LOI: "Lỗi", CANH_BAO: "Cần kiểm tra", THONG_TIN: "Lưu ý" };

export interface KetQuaSoat {
  quyTac: string;
  muc: MucSoat;
  hoId?: string;
  /** Mã hộ (hoặc "Dự án") để hiển thị */
  doiTuong: string;
  noiDung: string;
  canCu: string;
  /** 1.0.4: thẻ hồ sơ cần mở (và thửa cần làm nổi) khi bấm vào dòng soát */
  tab?: string;
  thuaId?: string;
}

export const KIEM_TRA_SO_LIEU = "Kiểm tra số liệu";

/** Tên các quy tắc — hiện ở màn Soát để cán bộ biết đã soát những gì. */
export const QUY_TAC_SOAT: { ma: string; ten: string; canCu: string }[] = [
  { ma: "MA_TRUNG", ten: "Mã hồ sơ trùng trong dự án", canCu: KIEM_TRA_SO_LIEU },
  { ma: "DT_VUOT", ten: "DT thu hồi lớn hơn DT thửa", canCu: KIEM_TRA_SO_LIEU },
  { ma: "DT_TRONG", ten: "Thửa không có DT thu hồi", canCu: KIEM_TRA_SO_LIEU },
  { ma: "THUA_TRUNG", ten: "Cùng tờ, thửa ở nhiều hồ sơ (tổng DT thu hồi vượt DT thửa là lỗi)", canCu: KIEM_TRA_SO_LIEU },
  { ma: "KHOAN_CHUA_DU", ten: "Khoản còn Thiếu căn cứ / Cần xác nhận (không chốt được)", canCu: "QD-03 (docs/06)" },
  { ma: "DAT_O_HET", ten: "Thu hồi toàn bộ thửa đất ở mà chưa ghi thông tin bố trí TĐC", canCu: "Điều 111 Luật Đất đai 2024" },
  { ma: "NN_ON_DINH", ten: "Có đất NN bị thu hồi mà chưa khai DT đất NN đang sử dụng (chưa xét hỗ trợ ổn định đời sống)", canCu: "khoản 1 Điều 19 NĐ 88/2024; Điều 12 Phụ lục II QĐ 106/2025" },
  { ma: "TAM_CU_NK", ten: "Có hỗ trợ tạm cư mà hồ sơ chưa có nhân khẩu", canCu: "khoản 3, khoản 4 Điều 3 QĐ 14/2026" },
  { ma: "PHAP_LY", ten: "Thửa thu hồi chưa phân loại pháp lý nguồn gốc", canCu: "Điều 95 Luật Đất đai 2024 (cán bộ xác định điều kiện)" },
  { ma: "DT_LECH", ten: "Diện tích lệch giữa bản đồ, hồ sơ, phương án, GCN vượt ngưỡng đơn vị đặt (§11.3)", canCu: "Ngưỡng do đơn vị đặt (Cài đặt chung → Ngưỡng lệch diện tích)" },
  { ma: "DT_TONG_VB", ten: "Tổng DT thu hồi trong hồ sơ lệch DT thu hồi theo văn bản (dự án, đợt) vượt ngưỡng đơn vị đặt", canCu: "Văn bản cán bộ nhập (Tổng quan dự án → Đối chiếu diện tích → DT thu hồi theo văn bản); ngưỡng do đơn vị đặt" },
  { ma: "TDC_LO", ten: "Tái định cư: hai hộ cùng một lô, hồ sơ khác lô đã giao trong quỹ, một hộ nhận nhiều lô (P3-3)", canCu: "Điều 111 Luật Đất đai 2024; quỹ tái định cư của dự án" },
  { ma: "HO_TRO_TRUNG", ten: "Cùng số định danh có hồ sơ khác (dự án này hoặc dự án khác) đã ghi khoản hỗ trợ cùng loại (P3-2)", canCu: "Điều 108, 109, 111 Luật Đất đai 2024 (cán bộ kiểm tra điều kiện)" },
  { ma: "LUA_CHON_KHAC", ten: "Cùng một vướng mắc (VM-xx, điều khoản chưa rõ) mà các hộ trong dự án được chọn cách xử lý khác nhau", canCu: "QD-19 (docs/06): xử lý linh động, người dùng chọn kèm lý do — cùng trường hợp thì áp dụng thống nhất" },
  { ma: "DOI_THOAI", ten: "Hộ không đồng ý phương án mà chưa tổ chức đối thoại (quá 60 ngày kể từ ngày lấy ý kiến là lỗi); đã đối thoại còn ý kiến", canCu: "điểm a khoản 3 Điều 87 Luật Đất đai 2024" },
  { ma: "MAT_DO", ten: "Cây trồng vượt mật độ quy định (phần vượt hưởng 30%) hoặc loài không có mật độ quy định — kiểm tra số liệu kiểm đếm, diện tích trồng", canCu: "khoản 4, khoản 5 Điều 5 Phụ lục VIII QĐ 106/2025/QĐ-UBND; VM-10" },
  // 1.4.5 (S1): rà soát bất thường (bat-thuong.ts) — ngưỡng thống kê, không phải quy định
  { ma: "LECH_MAT_DO", ten: `Mật độ cây thực tế (số cây / DT thu hồi) cao bất thường so với các thửa cùng loài trong dự án (> Q3 + ${HE_SO_IQR} × IQR)`, canCu: `${KIEM_TRA_SO_LIEU} (ngưỡng thống kê, không phải quy định)` },
  { ma: "LECH_GIA_TRI", ten: `Giá trị tài sản trên 1 m² thu hồi của hộ cao bất thường so với các hộ khác trong dự án (> Q3 + ${HE_SO_IQR} × IQR)`, canCu: `${KIEM_TRA_SO_LIEU} (ngưỡng thống kê, không phải quy định)` },
  { ma: "THUA_DU_AN_KHAC", ten: "Cùng xã, tờ, thửa đã có trong hồ sơ của dự án khác", canCu: KIEM_TRA_SO_LIEU },
  { ma: "LOAI_DAT_BD", ten: "Loại đất trong hồ sơ khác loại đất đọc từ bản đồ", canCu: "Kiểm tra số liệu (đối chiếu GCN, hồ sơ địa chính)" },
  { ma: "NIEM_YET", ten: "Chưa ghi hoàn thành niêm yết công khai phương án", canCu: "điểm a khoản 3 Điều 87 Luật Đất đai 2024" },
];
/** Thẻ hồ sơ chứa ô cần sửa theo từng quy tắc. */
const TAB_QUY_TAC: Record<string, string> = { DT_VUOT: "thua", DT_TRONG: "thua", PHAP_LY: "thua", DT_LECH: "thua", KHOAN_CHUA_DU: "tinh", DAT_O_HET: "ho-tro", NN_ON_DINH: "ho-tro", TAM_CU_NK: "nhan-khau", TDC_LO: "ho-tro", HO_TRO_TRUNG: "ho-tro", NIEM_YET: "tien-do", DOI_THOAI: "tien-do", MAT_DO: "kiem-dem", LECH_MAT_DO: "kiem-dem", LECH_GIA_TRI: "kiem-dem", THUA_DU_AN_KHAC: "thua", LOAI_DAT_BD: "thua" };
const canCu = (ma: string) => QUY_TAC_SOAT.find((q) => q.ma === ma)!.canCu;

const so = (v: string | undefined) => (v && laSoMay(v) ? D(v) : null);
const khoaThua = (soTo: string, soThua: string) => `${soTo.trim().replace(/^0+(?=\d)/, "")}/${soThua.trim().replace(/^0+(?=\d)/, "")}`;

export function soatPhuongAn(duAn: DuAn, kq: { h: Ho; k: KetQuaHo }[], nguong?: NguongLechDt | null, nguoiCoDat?: Map<string, HoSoNguoi[]>, lich: LichLamViec = LICH_TRONG, homNay = new Date().toISOString().slice(0, 10), thuaMoiDuAn?: Map<string, { h: Ho; duAn: DuAn }[]>): KetQuaSoat[] {
  const out: KetQuaSoat[] = [];
  const bao = (quyTac: string, muc: MucSoat, h: Ho | null, noiDung: string, thuaId?: string) =>
    out.push({ quyTac, muc, hoId: h?.id, doiTuong: h ? `${h.ma} – ${h.ten}` : "Dự án", noiDung, canCu: canCu(quyTac), ...(h ? { tab: TAB_QUY_TAC[quyTac] } : {}), ...(thuaId ? { thuaId } : {}) });

  for (const n of nhomMaTrung(kq.map((x) => x.h)))
    bao("MA_TRUNG", "LOI", null, `Mã "${n.ma}" dùng cho ${n.ho.length} hồ sơ: ${n.ho.map((h) => h.ten).join("; ")}`);

  // Thửa trùng giữa các hộ
  const theoThua = new Map<string, { h: Ho; dt: string; dtThua: string }[]>();
  for (const { h } of kq)
    for (const t of h.thua) {
      if (!t.soTo.trim() || !t.soThua.trim()) continue;
      const k = khoaThua(t.soTo, t.soThua);
      theoThua.set(k, [...(theoThua.get(k) ?? []), { h, dt: t.dienTichThuHoi, dtThua: t.dienTich }]);
    }
  for (const [k, ds] of theoThua) {
    const hoKhac = new Set(ds.map((x) => x.h.id));
    if (hoKhac.size < 2) continue;
    const [to, thua] = k.split("/");
    const tong = ds.reduce((s, x) => s.plus(so(x.dt) ?? 0), D(0));
    const dtThua = ds.map((x) => so(x.dtThua)).filter((x) => x !== null).reduce((m, x) => (m === null || x!.gt(m) ? x : m), null as ReturnType<typeof D> | null);
    const vuot = dtThua !== null && tong.gt(dtThua);
    bao("THUA_TRUNG", vuot ? "LOI" : "CANH_BAO", null, `Thửa ${thua} tờ ${to} có ở ${hoKhac.size} hồ sơ (${ds.map((x) => `${x.h.ma}: ${hienSo(x.dt || "0")} m²`).join("; ")})${vuot ? ` — tổng DT thu hồi ${hienSo(tong.toString())} m² vượt DT thửa ${hienSo(dtThua!.toString())} m²` : " — đồng sử dụng hay nhập trùng"}`);
  }

  for (const { h, k } of kq) {
    const ho = h.loai !== "TO_CHUC";
    for (const t of h.thua) {
      const ten = `Thửa ${t.soThua} tờ ${t.soTo}`;
      const dt = so(t.dienTich);
      const th = so(t.dienTichThuHoi);
      if (dt && th && th.gt(dt)) bao("DT_VUOT", "LOI", h, `${ten}: DT thu hồi ${hienSo(t.dienTichThuHoi)} m² > DT thửa ${hienSo(t.dienTich)} m²`, t.id);
      if (!th || th.lte(0)) bao("DT_TRONG", "CANH_BAO", h, `${ten}: chưa có DT thu hồi (không tính tiền về đất cho thửa này)`, t.id);
      if (th && th.gt(0) && !t.phapLy) bao("PHAP_LY", "THONG_TIN", h, `${ten}: chưa chọn tình trạng pháp lý nguồn gốc`, t.id);
    }

    const chua = k.tatCa.filter((d) => d.dong.trangThai === "THIEU_CAN_CU" || d.dong.trangThai === "CAN_XAC_NHAN");
    if (chua.length)
      bao("KHOAN_CHUA_DU", "LOI", h, chua.map((d) => `${d.dong.ma} ${d.dong.noiDung}: ${d.dong.trangThai === "THIEU_CAN_CU" ? "Thiếu căn cứ" : "Cần xác nhận"}${d.dong.canhBao[0] ? ` (${d.dong.canhBao[0]})` : ""}`).join("; "));

    if (ho) {
      const datOHet = h.thua.filter((t) => laDatO(t.loaiDat) && so(t.dienTich) && so(t.dienTichThuHoi) && so(t.dienTichThuHoi)!.gte(so(t.dienTich)!) && so(t.dienTich)!.gt(0));
      if (datOHet.length && !h.hoTro.taiDinhCu)
        bao("DAT_O_HET", "CANH_BAO", h, `Thu hồi toàn bộ thửa đất ở (${datOHet.map((t) => `thửa ${t.soThua} tờ ${t.soTo}`).join(", ")}) mà chưa ghi thông tin bố trí TĐC ở thẻ Hỗ trợ — xem xét việc bố trí tái định cư theo hồ sơ thực tế của hộ`);

      const nnThuHoi = h.thua.some((t) => laDatNN(t.loaiDat) && (so(t.dienTichThuHoi)?.gt(0) ?? false));
      const b13 = h.thua.some((t) => t.nongLamTruong && (so(t.dienTichThuHoi)?.gt(0) ?? false));
      if (nnThuHoi && !b13 && !h.hoTro.onDinh)
        bao("NN_ON_DINH", "CANH_BAO", h, "Có đất nông nghiệp bị thu hồi nhưng chưa khai DT đất NN đang sử dụng ở thẻ Hỗ trợ — chưa xác định được tỷ lệ thu hồi để xét hỗ trợ ổn định đời sống");

      if (h.hoTro.tamCu && h.hoTro.tamCu.soThang > 0 && h.nhanKhau.length === 0)
        bao("TAM_CU_NK", "CANH_BAO", h, "Hỗ trợ tạm cư tính theo nhân khẩu nhưng hồ sơ chưa có nhân khẩu (đang tạm tính 1 nhân khẩu) — nhập danh sách nhân khẩu");
    }

    // 1.0.6: mật độ cây trồng — dòng có cây vượt mật độ; loài không có mật độ quy định
    const vuot: string[] = [], khongMd: string[] = [];
    for (const x of k.tatCa) {
      const d = x.dong;
      if (!d.ma.startsWith("A14")) continue;
      const t = x.thuaId ? h.thua.find((y) => y.id === x.thuaId) : undefined;
      const noi = `${d.noiDung.replace(/^Cây trồng( xen)? – /, "")}${t ? ` (thửa ${t.soThua} tờ ${t.soTo})` : ""}`;
      const kv = Object.keys(d.thamSo).find((y) => /^(Số cây vượt|Vượt \()/.test(y));
      if (kv && d.thamSo[kv] !== "0") vuot.push(`${noi}: vượt ${d.thamSo[kv]}`);
      if (d.canhBao.some((c) => /không (có )?(quy định )?mật độ|không quy định mật độ/i.test(c))) khongMd.push(noi);
    }
    if (vuot.length) bao("MAT_DO", "CANH_BAO", h, `Cây vượt mật độ quy định (phần vượt hưởng 30%): ${vuot.join("; ")} — đối chiếu biên bản kiểm đếm, diện tích trồng`);
    if (khongMd.length) bao("MAT_DO", "THONG_TIN", h, `Loài không có mật độ quy định, tính theo số cây thực tế: ${khongMd.join("; ")}`);
    const dt = trangThaiDoiThoai(h.yKienPA, homNay, lich);
    if (dt.tt === "CAN_DOI_THOAI" || dt.tt === "QUA_HAN")
      bao("DOI_THOAI", dt.tt === "QUA_HAN" ? "LOI" : "CANH_BAO", h, `Không đồng ý phương án${h.yKienPA?.noiDung ? ` (${h.yKienPA.noiDung})` : ""}, chưa ghi đối thoại${dt.han ? ` — hạn ${dt.han.split("-").reverse().join("/")}${dt.tt === "QUA_HAN" ? " đã qua" : ""}` : " — chưa ghi ngày lấy ý kiến để tính hạn 60 ngày"}`);
    else if (dt.tt === "CON_Y_KIEN") bao("DOI_THOAI", "THONG_TIN", h, "Đã đối thoại, còn ý kiến không đồng ý — tiếp thu, giải trình trong hồ sơ trình; sau phê duyệt vẫn không đồng ý thì vận động theo khoản 6 Điều 87");
    const td = tienDoHieuLuc(duAn, h);
    if (td["6"]?.trangThai !== "XONG") bao("NIEM_YET", "THONG_TIN", h, "Bước 6 \"Niêm yết công khai\" chưa ghi hoàn thành — phương án dự thảo phải được niêm yết, lấy ý kiến trước khi hoàn chỉnh trình thẩm định");
  }

  // §11.3: lệch diện tích — chỉ xét khi đơn vị đã đặt ngưỡng (chưa đặt thì xem ở thẻ Đối chiếu diện tích)
  if (nguong && (nguong.m2.trim() || nguong.phanTram.trim()))
    for (const x of doiChieuDienTich(duAn, kq.map((y) => y.h), nguong).filter((y) => y.vuot)) {
      const h = kq.find((y) => y.h.id === x.hoId)!.h;
      out.push({ quyTac: "DT_LECH", muc: "CANH_BAO", hoId: h.id, tab: "thua", ...(x.thuaId ? { thuaId: x.thuaId } : {}), doiTuong: `${h.ma} – ${h.ten}`, noiDung: `${x.thua}: ${TEN_CAP[x.cap][0]} ${hienSo(x.a)} m² ↔ ${TEN_CAP[x.cap][1]} ${hienSo(x.b)} m² (lệch ${hienSo(x.chenh)} m²${x.tyLe ? `, ${hienSo(x.tyLe)}%` : ""})`, canCu: `Ngưỡng do đơn vị đặt: ${nguong.canCu}` });
    }

  // 1.0.6: lựa chọn linh động không thống nhất giữa các hộ (chỉ mã vướng mắc VM-xx, điều khoản Đ…; bỏ qua số liệu riêng của hộ)
  for (const x of luaChonKhacNhau(kq))
    bao("LUA_CHON_KHAC", "CANH_BAO", null, `${x.ma}: ${x.cach.map((c) => `"${c.giaTri}" — ${c.ho.join(", ")}`).join("; ")}. Xem lại trường hợp từng hộ có khác nhau không; cùng trường hợp thì chọn thống nhất`);

  // 1.0.6: tổng DT thu hồi ↔ văn bản (chỉ khi đã nhập DT theo văn bản; ngưỡng chưa đặt thì mọi chênh lệch đều nhắc)
  for (const r of doiChieuTongDt(duAn, kq.map((x) => x.h), nguong ?? null))
    for (const x of r.so.filter((y) => y.nguon === "VAN_BAN" && y.vuot))
      // lớn hơn văn bản: cần kiểm tra dù chỉ soát một phần hộ; nhỏ hơn: có thể do chưa nhập đủ / chỉ soát một phần → lưu ý
      bao("DT_TONG_VB", D(x.chenh).gt(0) ? "CANH_BAO" : "THONG_TIN", null, `${r.phamVi}: tổng DT thu hồi trong ${r.soHo} hồ sơ đang soát ${hienSo(r.hoSo)} m² ${D(x.chenh).gt(0) ? "lớn hơn" : "nhỏ hơn"} DT theo văn bản ${hienSo(x.dienTich)} m² (${x.ghiChu}) ${hienSo(D(x.chenh).abs().toString())} m²`);

  // P3-3: đối chiếu hồ sơ với quỹ tái định cư (chỉ hộ đang soát)
  const idSoat = new Set(kq.map((x) => x.h.id));
  for (const c of soatQuyTdc(duAn, kq.map((x) => x.h))) {
    if (c.muc === "THONG_TIN" || (c.hoId && !idSoat.has(c.hoId))) continue;
    const h = c.hoId ? kq.find((x) => x.h.id === c.hoId)?.h : undefined;
    out.push({ quyTac: "TDC_LO", muc: c.muc, hoId: h?.id, ...(h ? { tab: "ho-tro" } : {}), doiTuong: h ? `${h.ma} – ${h.ten}` : "Dự án", noiDung: c.noiDung, canCu: c.canCu ?? canCu("TDC_LO") });
  }

  // P3-2: hỗ trợ cùng loại đã ghi ở hồ sơ khác của cùng người (không kết luận, chỉ nhắc kiểm tra)
  if (nguoiCoDat)
    for (const { h } of kq)
      for (const c of canhBaoHoTroTrung(nguoiCoDat, h))
        out.push({ quyTac: "HO_TRO_TRUNG", muc: "CANH_BAO", hoId: h.id, tab: "ho-tro", doiTuong: `${h.ma} – ${h.ten}`, noiDung: c.noiDung, canCu: c.canCu });

  for (const b of ratSoatBatThuong(duAn, kq, thuaMoiDuAn)) bao(b.quyTac, "CANH_BAO", b.h, b.noiDung, b.thuaId);

  const thuTu: Record<MucSoat, number> = { LOI: 0, CANH_BAO: 1, THONG_TIN: 2 };
  return out.sort((a, b) => thuTu[a.muc] - thuTu[b.muc]);
}

/** Mã lựa chọn là cách hiểu điều khoản chưa rõ (cần thống nhất trong dự án); mã khác là lựa chọn riêng của từng hộ. */
const MA_THONG_NHAT = /^(VM-|Đ)/;
/** Gom lựa chọn linh động theo mã; trả các mã có từ hai cách chọn khác nhau trở lên (so sánh bỏ qua số liệu). */
export function luaChonKhacNhau(kq: { h: Ho; k: KetQuaHo }[]): { ma: string; cach: { giaTri: string; ho: string[] }[] }[] {
  const theoMa = new Map<string, Map<string, { giaTri: string; ho: Set<string> }>>();
  for (const { h, k } of kq)
    for (const d of k.tatCa)
      for (const l of d.dong.luaChon) {
        const ma = l.ma;
        if (!MA_THONG_NHAT.test(ma)) continue;
        const khoa = l.giaTri.replace(/[\d.,]+/g, "#").trim();
        const m = theoMa.get(ma) ?? new Map();
        const c = m.get(khoa) ?? { giaTri: l.giaTri, ho: new Set<string>() };
        c.ho.add(h.ma);
        m.set(khoa, c);
        theoMa.set(ma, m);
      }
  return [...theoMa]
    .filter(([, m]) => m.size > 1)
    .map(([ma, m]) => ({ ma, cach: [...m.values()].map((c) => ({ giaTri: c.giaTri, ho: [...c.ho].sort() })).sort((a, b) => b.ho.length - a.ho.length) }));
}

/** Đếm theo mức. */
export const demSoat = (ds: KetQuaSoat[]) => ({ LOI: ds.filter((x) => x.muc === "LOI").length, CANH_BAO: ds.filter((x) => x.muc === "CANH_BAO").length, THONG_TIN: ds.filter((x) => x.muc === "THONG_TIN").length });
