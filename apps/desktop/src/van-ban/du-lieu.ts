/**
 * Dựng dữ liệu điền mẫu từ dự án, hồ sơ và kết quả tính. Các giá trị trống được thay bằng
 * dấu chấm "…………" để cán bộ viết tay/bổ sung.
 */
import { demYKien } from "../doi-thoai";
import { moTaQd as moTaQdVb, type PhienBanPA } from "../phuong-an";
import { NHOM_PHAP_LY, thongKePhapLy } from "../nguon-goc";
import { D, dinhDang } from "@gpmb/core";
import type Decimal from "decimal.js";
import { TEN_DOI_TUONG, type DuAn, type Ho } from "../mo-hinh";
import type { KetQuaHo } from "../tinh-ho";
import { docSoTien } from "./doc-so";
import type { MauVanBan } from "./danh-muc";
import { tenDayDu, tenLoaiDat } from "./loai-dat";
import { soD } from "../so";
import { docGiaBan, duLieuBocTham, duLieuBoTriTdc, duLieuChamTra, duLieuDoiThoai, duLieuThuong, duLieuKeHoach, duLieuNhieuHo, duLieuPhuongAnHo, docDuToan, duLieuKhieuNaiCuongChe, duLieuCuongCheMau } from "./thuc-te";

export const CHAM = "…………";

/** Căn cứ mặc định: trích nguyên văn phần căn cứ của QĐ 14/2026/QĐ-UBND và các văn bản đã có trong bộ tài liệu (1.2.0: thêm QĐ 27/2026/QĐ-UBND — trích yếu theo nguyên văn; hết hiệu lực 01/3/2027 thì phần mềm cảnh báo). */
export const CAN_CU_MAC_DINH = [
  "Căn cứ Luật Tổ chức chính quyền địa phương số 72/2025/QH15;",
  "Căn cứ Luật Đất đai số 31/2024/QH15 được sửa đổi, bổ sung một số điều bởi các Luật số 43/2024/QH15, số 47/2024/QH15, số 58/2024/QH15, số 71/2025/QH15, số 84/2025/QH15, số 93/2025/QH15, số 95/2025/QH15, số 130/2025/QH15, số 146/2025/QH15, số 147/2025/QH15 và số 116/2025/QH15;",
  "Căn cứ Nghị quyết số 254/2025/QH15 của Quốc hội quy định một số cơ chế, chính sách tháo gỡ khó khăn, vướng mắc trong tổ chức thi hành Luật Đất đai;",
  "Căn cứ Nghị định số 88/2024/NĐ-CP ngày 15 tháng 7 năm 2024 của Chính phủ quy định về bồi thường, hỗ trợ, tái định cư khi Nhà nước thu hồi đất;",
  "Căn cứ Nghị định số 226/2025/NĐ-CP của Chính phủ Sửa đổi, bổ sung một số điều của các nghị định quy định chi tiết thi hành Luật Đất đai;",
  "Căn cứ Nghị định số 49/2026/NĐ-CP của Chính phủ Quy định chi tiết và hướng dẫn một số điều của Nghị quyết số 254/2025/QH15 của Quốc hội quy định một số cơ chế, chính sách tháo gỡ khó khăn, vướng mắc trong tổ chức thi hành Luật Đất đai;",
  "Căn cứ Quyết định số 106/2025/QĐ-UBND ngày 06 tháng 10 năm 2025 của Ủy ban nhân dân tỉnh Sơn La;",
  "Căn cứ Quyết định số 14/2026/QĐ-UBND ngày 31 tháng 3 năm 2026 của Ủy ban nhân dân tỉnh Sơn La;",
  "Căn cứ Quyết định số 27/2026/QĐ-UBND ngày 30 tháng 6 năm 2026 của Ủy ban nhân dân tỉnh Sơn La phân cấp, ủy quyền thực hiện một số nhiệm vụ thuộc thẩm quyền của Ủy ban nhân dân tỉnh trong lĩnh vực quản lý đất đai trên địa bàn tỉnh Sơn La;",
  "Căn cứ Quyết định số 64/2026/QĐ-UBND ngày 06 tháng 10 năm 2026 của Ủy ban nhân dân tỉnh Sơn La sửa đổi, bổ sung một số điều của Quyết định số 106/2025/QĐ-UBND ngày 06/10/2025 và Quyết định số 14/2026/QĐ-UBND ngày 31/03/2026 của Ủy ban nhân dân tỉnh Sơn La;",
];

/**
 * 1.0.5: căn cứ mặc định cũ được thay (danh sách luật sửa đổi Luật Đất đai theo phần căn cứ của QĐ 64/2026) — dự án đã
 * lưu căn cứ cũ thì nút "Cập nhật căn cứ mặc định" thay dòng cũ bằng dòng mới, thêm dòng còn thiếu.
 */
export const CAN_CU_DA_THAY: Record<string, string> = {
  "Căn cứ Luật Đất đai số 31/2024/QH15 được sửa đổi, bổ sung một số điều bởi các Luật số 43/2024/QH15, số 47/2024/QH15, số 58/2024/QH15, số 71/2025/QH15, số 84/2025/QH15, số 93/2025/QH15, số 95/2025/QH15, số 146/2025/QH15 và số 147/2025/QH15;":
    CAN_CU_MAC_DINH[1]!,
};

/** Thay căn cứ cũ bằng mới, thêm căn cứ mặc định còn thiếu (giữ thứ tự, không trùng). Trả chuỗi mới và số dòng đổi. */
export function capNhatCanCu(chu: string): { chu: string; soDoi: number } {
  const dong = chu.split("\n").map((x) => x.trim()).filter(Boolean);
  let soDoi = 0;
  const moi = dong.map((d) => (CAN_CU_DA_THAY[d] ? (soDoi++, CAN_CU_DA_THAY[d]) : d));
  for (const c of CAN_CU_MAC_DINH) if (!moi.includes(c)) { moi.push(c); soDoi++; }
  return { chu: [...new Set(moi)].join("\n"), soDoi };
}

/** Thông tin chung mặc định của dự án cho văn bản (người dùng sửa ở màn Văn bản, lưu vào DuAn.vanBan). */
export function thongTinChungMacDinh(duAn: DuAn): Record<string, string> {
  return {
    co_quan_cap_tren_bt: "ỦY BAN NHÂN DÂN TỈNH SƠN LA",
    ten_don_vi_bt: "",
    ky_hieu_don_vi: "",
    ten_phong: "Phòng Kinh tế",
    ky_hieu_phong: "KT",
    co_quan_tham_dinh: "",
    co_quan_dang_tai: `Văn phòng HĐND và UBND ${duAn.xa.replace(/^(Xã|Phường) /, (m) => m.toLowerCase())}`,
    can_cu_du_an: duAn.canCuThuHoi ? `Căn cứ ${duAn.canCuThuHoi};` : "",
    can_cu_chung: CAN_CU_MAC_DINH.join("\n"),
    // NQ 254/2025/QH15: phần mềm chưa có nguyên văn nghị quyết → mặc định không in, cán bộ tự chọn nếu dự án áp dụng
    can_cu_bo: CAN_CU_MAC_DINH.filter((c) => c.includes("254/2025/QH15")).join("\n"),
    ly_do_thu_hoi: "",
    dia_diem_du_an: duAn.xa,
    ban_khu_dan_cu: "",
    quyen_han: "CHỦ TỊCH",
    nguoi_ky: "",
    quyen_han_phong: "TRƯỞNG PHÒNG",
    nguoi_ky_phong: "",
    quyen_han_don_vi: "GIÁM ĐỐC",
    nguoi_ky_don_vi: "",
    tp_ubnd: "- Ông/bà: …………………… Chức vụ: ……………………\n- Ông/bà: …………………… Chức vụ: ……………………",
    tp_mttq: "- Ông/bà: …………………… Chức vụ: ……………………",
    tp_don_vi_bt: "- Ông/bà: …………………… Chức vụ: ……………………",
    tp_ban: "- Ông/bà: …………………… Chức vụ: ……………………",
    tp_chu_dau_tu: "- Ông/bà: …………………… Chức vụ: ……………………",
    tp_khac: "- Ông/bà: …………………… Chức vụ: ……………………",
    // Dùng cho mẫu riêng của xã
    pham_vi_dot: "",
    tt_don_vi_so: "",
    tt_don_vi_ngay: "",
    chuc_danh_de_nghi: "",
    can_bo_tham_dinh: "",
    ket_luan_tham_dinh: "Đủ điều kiện thu hồi đất để thực hiện dự án.",
    co_quan_chinh_ly: "",
    dia_diem_niem_yet_qd: "",
  };
}

const lower1 = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
export const ngayChu = (iso?: string) => {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};
const tien = (d: Decimal | null | undefined) => (d ? dinhDang(d.toDecimalPlaces(0), 0) : "");
const soM2 = (v: string | number | Decimal) => dinhDang(D(v || 0), 2);

function moTaThua(h: Ho): string {
  return h.thua
    .filter((t) => Number(t.dienTichThuHoi) > 0)
    .map((t) => `thửa đất số ${t.soThua} (${soD(t.dienTichThuHoi).gte(soD(t.dienTich)) ? "toàn bộ" : "một phần"} thửa đất), tờ bản đồ số ${t.soTo}`)
    .join("; ");
}

export function duLieuHo(h: Ho, k: KetQuaHo): Record<string, unknown> {
  const dt = h.thua.reduce((s, t) => s.plus(soD(t.dienTichThuHoi)), D(0));
  const thuaTheoId = new Map(h.thua.map((t) => [t.id, t]));
  return {
    ho_ten: h.ten,
    loai_doi_tuong: TEN_DOI_TUONG[h.loai],
    loai_doi_tuong_thuong: lower1(TEN_DOI_TUONG[h.loai]),
    dia_chi: h.diaChi,
    so_dinh_danh: h.soDinhDanh,
    dien_thoai: h.dienThoai,
    dt_thu_hoi: soM2(dt),
    dt_thu_hoi_tong: soM2(dt),
    thua_mo_ta: moTaThua(h),
    nguon_goc: [...new Set(h.thua.map((t) => t.nguonGoc).filter(Boolean))].join("; "),
    thua: h.thua.map((t, i) => ({
      stt: i + 1,
      so_to: t.soTo,
      so_thua: t.soThua,
      loai_dat: tenDayDu(t.loaiDat),
      dien_tich: soM2(t.dienTich),
      dt_thu_hoi: soM2(t.dienTichThuHoi),
      pham_vi: soD(t.dienTichThuHoi).gte(soD(t.dienTich)) ? "Thu hồi toàn bộ" : "Thu hồi một phần",
    })),
    tai_san: h.taiSan.map((x, i) => {
      const t = thuaTheoId.get(x.thuaId);
      const kl = x.loai === "CAY" ? x.soLuong : x.loai === "SUA_CHUA" ? "" : x.khoiLuong;
      return {
        stt: i + 1,
        ten: x.ten,
        dvt: x.loai === "VAT_NUOI" ? "tấn/kg" : x.loai === "SUA_CHUA" ? "đồng" : x.donVi,
        khoi_luong: kl.replace(/^=/, ""),
        thua: t ? `${t.soThua}/${t.soTo}` : "",
        dot: x.dot,
      };
    }),
    tong_tien: tien(k.tong.tongLamTron),
    tong_tien_chu: docSoTien(k.tong.tongLamTron.toFixed(0)),
    khau_tru: tien(k.khauTru),
    thuc_nhan: tien(k.conLai),
    ...Object.fromEntries(Object.entries(h.vanBan ?? {})),
  };
}

export function duLieuDuAn(duAn: DuAn, ds: { h: Ho; k: KetQuaHo }[]): Record<string, unknown> {
  const theoLoai = new Map<string, Decimal>();
  let tongDt = D(0);
  for (const { h } of ds)
    for (const t of h.thua) {
      const v = soD(t.dienTichThuHoi);
      if (v.lte(0)) continue;
      theoLoai.set(t.loaiDat, (theoLoai.get(t.loaiDat) ?? D(0)).plus(v));
      tongDt = tongDt.plus(v);
    }
  const cong = (f: (k: KetQuaHo) => Decimal) => ds.reduce((s, x) => s.plus(f(x.k)), D(0));
  // Diện tích theo nhóm: được/không được bồi thường, hộ gia đình cá nhân/tổ chức, theo tên loại đất
  const nhomLoai = (loc: (h: Ho, t: Ho["thua"][number]) => boolean) => {
    const m = new Map<string, Decimal>();
    let tong = D(0);
    for (const { h } of ds)
      for (const t of h.thua) {
        const v = soD(t.dienTichThuHoi);
        if (v.lte(0) || !loc(h, t)) continue;
        const ten = tenLoaiDat(t.loaiDat);
        m.set(ten, (m.get(ten) ?? D(0)).plus(v));
        tong = tong.plus(v);
      }
    return { tong, ds: [...m].map(([ten, v]) => ({ ten, dien_tich: soM2(v) })) };
  };
  const btHo = nhomLoai((h, t) => !t.khongBoiThuong && h.loai !== "TO_CHUC");
  const btTc = nhomLoai((h, t) => !t.khongBoiThuong && h.loai === "TO_CHUC");
  const khongBt = nhomLoai((_, t) => !!t.khongBoiThuong);
  const gom = (n: { ds: unknown[] }) => (n.ds.length ? ", gồm:" : ".");
  const soHo = ds.filter((x) => x.h.loai !== "TO_CHUC").length;
  const soTc = ds.length - soHo;
  let dtCoGcn = D(0), dtKhongGcn = D(0);
  const dsThua: Record<string, unknown>[] = [];
  ds.forEach(({ h }, i) =>
    h.thua
      .filter((t) => soD(t.dienTichThuHoi).gt(0))
      .forEach((t) => {
        const tong = soD(t.dienTichThuHoi);
        const coGcn = t.gcn?.dtThuHoiCoGcn ? soD(t.gcn.dtThuHoiCoGcn) : D(0);
        const khongGcn = tong.minus(coGcn);
        dtCoGcn = dtCoGcn.plus(coGcn);
        dtKhongGcn = dtKhongGcn.plus(khongGcn);
        dsThua.push({
          stt: i + 1,
          ho_ten: h.ten,
          so_to: t.soTo,
          so_thua: t.soThua,
          dt_thu_hoi: soM2(tong),
          loai_dat: tenDayDu(t.loaiDat),
          gcn_seri: t.gcn?.seri ?? "",
          gcn_to: t.gcn?.soTo ?? "",
          gcn_thua: t.gcn?.soThua ?? "",
          gcn_dien_tich: t.gcn?.dienTich ? soM2(t.gcn.dienTich) : "",
          gcn_loai_dat: tenDayDu(t.gcn?.loaiDat ?? ""),
          dt_co_gcn: coGcn.gt(0) ? soM2(coGcn) : "",
          loai_dat_co_gcn: coGcn.gt(0) ? tenDayDu(t.gcn?.loaiDatThuHoi || t.loaiDat) : "",
          dt_khong_gcn: khongGcn.gt(0) ? soM2(khongGcn) : "",
          loai_dat_khong_gcn: khongGcn.gt(0) ? tenDayDu(t.loaiDat) : "",
          nguon_goc: t.nguonGoc,
          phap_ly: t.phapLy ? NHOM_PHAP_LY[t.phapLy].ngan : "",
          ghi_chu: t.ghiChu ?? "",
        });
      }),
  );
  // 1.0.7 — Diện tích thu hồi theo tình trạng pháp lý nguồn gốc đất (dữ kiện cán bộ ghi ở thửa; không suy ra quyền được
  // bồi thường — Điều 95 LĐĐ 2024 do cán bộ xác định). Chỉ in khi có thửa đã phân loại; thửa chưa phân loại ghi riêng.
  const phapLy = thongKePhapLy(ds.map(({ h }) => h));
  const coPhapLy = phapLy.some((x) => x.nhom !== "CHUA");
  const btDat = cong((k) => k.theoCot.BT_DAT);
  const btTaiSan = cong((k) => k.theoCot.BT_CAY.plus(k.theoCot.BT_TAI_SAN));
  const hoTro = cong((k) => k.tongHoTro);
  const tongLamTron = cong((k) => k.tong.tongLamTron);
  const toChuc = ds.filter((x) => x.h.loai === "TO_CHUC").length;
  // Mẫu phê duyệt phương án của xã: các khoản a, b, c… theo nhóm của bảng tính (chỉ khoản Tạm tính)
  const theoNhom = new Map<string, { ten: string; tien: Decimal }>();
  for (const { k } of ds)
    for (const n of k.nhom) {
      const v = n.dong.reduce((s, x) => (x.dong.trangThai === "TAM_TINH" && x.dong.thanhTien ? s.plus(x.dong.thanhTien) : s), D(0));
      if (v.isZero()) continue;
      const cu = theoNhom.get(n.ma);
      theoNhom.set(n.ma, { ten: n.ten, tien: (cu?.tien ?? D(0)).plus(v) });
    }
  const khoan = [...theoNhom].sort(([a], [b]) => a.localeCompare(b)).map(([, x]) => ({ ten: x.ten, tien: x.tien }));
  const chenhLech = tongLamTron.minus(khoan.reduce((s, x) => s.plus(x.tien), D(0)));
  if (!chenhLech.isZero()) khoan.push({ ten: `Chênh lệch làm tròn (${ds[0]?.k.moTaLamTron ?? "làm tròn ở cấp hộ"})`, tien: chenhLech });
  const CHU = "abcdđeghiklmnopqrstuvxy";
  const demLoai = (["HO_GIA_DINH", "CA_NHAN", "TO_CHUC"] as const)
    .map((l) => [ds.filter((x) => x.h.loai === l).length, TEN_DOI_TUONG[l].toLowerCase()] as const)
    .filter(([n]) => n > 0);
  return {
    ten_du_an: duAn.ten,
    ten_xa: lower1(duAn.xa),
    TEN_XA: duAn.xa.toUpperCase(),
    dia_danh: duAn.xa.replace(/^(Xã|Phường) /, ""),
    chu_dau_tu: duAn.chuDauTu,
    tb_thu_hoi_ngay_du_an: ngayChu(duAn.ngayThongBao),
    tong_dt_thu_hoi: soM2(tongDt),
    dt_theo_loai: [...theoLoai].map(([loai, v]) => ({ loai, dien_tich: soM2(v) })),
    so_doi_tuong: ds.length,
    so_to_chuc: toChuc,
    so_ca_nhan: ds.length - toChuc,
    bt_dat: tien(btDat),
    bt_tai_san: tien(btTaiSan),
    ho_tro: tien(hoTro),
    tien_bthttdc: tien(tongLamTron),
    tien_bthttdc_chu: docSoTien(tongLamTron.toFixed(0)),
    tong_gia_tri: tien(tongLamTron),
    tong_gia_tri_chu: docSoTien(tongLamTron.toFixed(0)),
    ds_ho: ds.map(({ h }, i) => ({
      stt: i + 1,
      ho_ten: h.ten,
      dia_chi: h.diaChi,
      to_thua: h.thua.map((t) => `${t.soTo}/${t.soThua}`).join(", "),
      loai_dat: [...new Set(h.thua.map((t) => tenDayDu(t.loaiDat)))].join(", "),
      dt_thu_hoi: soM2(h.thua.reduce((s, t) => s.plus(soD(t.dienTichThuHoi)), D(0))),
    })),
    ds_thuong: [],
    khoan_pa: khoan.map((x, i) => ({ chu: CHU[i] ?? String(i + 1), ten: x.ten, tien: dinhDang(x.tien, 2).replace(/,00$/, "") })),
    so_doi_tuong_pa: demLoai.map(([n, ten]) => `${String(n).padStart(2, "0")} ${ten}`).join(", ") || CHAM,
    pa_doi_tuong: ds.length === 1 ? `đối với ${ds[0]!.h.ten}` : `đối với ${ds.length} đối tượng có đất thu hồi (có danh sách kèm theo)`,
    so_doi_tuong_mo_ta: [soHo ? `${soHo} hộ gia đình, cá nhân` : "", soTc ? `${soTc} tổ chức` : ""].filter(Boolean).join(" và ") || "…",
    dt_duoc_bt: soM2(btHo.tong.plus(btTc.tong)),
    dt_duoc_bt_ho: soM2(btHo.tong),
    dt_duoc_bt_ho_loai: btHo.ds,
    gom_ho: gom(btHo),
    dt_duoc_bt_tc: soM2(btTc.tong),
    dt_duoc_bt_tc_loai: btTc.ds,
    gom_tc: gom(btTc),
    dt_khong_bt: soM2(khongBt.tong),
    dt_khong_bt_loai: khongBt.ds,
    gom_khong: gom(khongBt),
    ds_thua_thu_hoi: dsThua,
    tong_dt_co_gcn: soM2(dtCoGcn),
    tong_dt_khong_gcn: soM2(dtKhongGcn),
    co_phap_ly: coPhapLy,
    dt_theo_phap_ly: coPhapLy ? phapLy.map((x) => ({ ten: x.nhom === "CHUA" ? "Chưa ghi tình trạng pháp lý" : NHOM_PHAP_LY[x.nhom].ten, so_thua: x.soThua, dien_tich: soM2(x.dt) })) : [],
    so_thua_chua_phap_ly: phapLy.find((x) => x.nhom === "CHUA")?.soThua ?? 0,
    so_ho_thuong: "",
    tong_tien_thuong: "",
    tong_tien_thuong_chu: "",
  };
}

/** Ghép dữ liệu: tự động (dự án + hộ) ← thông tin chung đã lưu ← thông tin nhập riêng cho lần tạo. */
export function ghepDuLieu(p: {
  mau: MauVanBan;
  duAn: DuAn;
  ds: { h: Ho; k: KetQuaHo }[];
  ho?: { h: Ho; k: KetQuaHo };
  chung: Record<string, string>;
  rieng: Record<string, string>;
  so: string;
  ngayKy: string;
  /** 1.0.5: tỷ lệ tiền chậm nộp (Cài đặt chung) — mẫu phương án chi trả bồi thường chậm (T10, T11) */
  tyLeCham?: import("../chi-tra").GiaiDoanTyLe[];
}): Record<string, unknown> {
  const du = duLieuDuAn(p.duAn, p.ds);
  const vbDuAn = p.duAn.vanBan ?? {};
  // Số, ngày văn bản của hộ (QĐ phê duyệt phương án từng hộ, QĐ thu hồi…) cụ thể hơn số cấp dự án → ghi đè số cấp dự án
  const tu = { ...du, ...Object.fromEntries(Object.entries(vbDuAn)), ...(p.ho ? duLieuHo(p.ho.h, p.ho.k) : {}) };
  const [y, m, d] = p.ngayKy ? p.ngayKy.split("-") : ["", "", ""];
  const chung: Record<string, unknown> = { ...p.chung };
  // Căn cứ: căn cứ chung + căn cứ riêng của dự án, mỗi dòng một căn cứ
  // Căn cứ bỏ chọn (người dùng tự chọn căn cứ theo dự án — lưu ở can_cu_bo, mỗi dòng một căn cứ) không in vào văn bản
  const bo = new Set((p.chung.can_cu_bo ?? "").split("\n").map((s) => s.trim()).filter(Boolean));
  chung.can_cu = [...(p.chung.can_cu_chung ?? "").split("\n"), ...(p.chung.can_cu_du_an ?? "").split("\n")].map((s) => s.trim()).filter((s) => s && !bo.has(s))
    // N-07 (docs/24): Thông báo thu hồi đất không lấy chính thông báo thu hồi làm căn cứ
    .filter((s) => !(["01", "T3"].includes(p.mau.ma) && /^Căn cứ Thông báo thu hồi đất\b/i.test(s)));
  chung.TEN_DON_VI_BT = (p.chung.ten_don_vi_bt ?? "").toUpperCase();
  chung.CO_QUAN_CAP_TREN_BT = (p.chung.co_quan_cap_tren_bt ?? "").toUpperCase();
  chung.TEN_PHONG = (p.chung.ten_phong ?? "").toUpperCase();
  const rieng: Record<string, unknown> = { ...p.rieng };
  rieng.noi_nhan = (p.rieng.noi_nhan ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  // Nơi nhận có sẵn dấu câu: "- …;" và dòng cuối "- ….", dùng cho mẫu riêng
  const nn = rieng.noi_nhan as string[];
  rieng.noi_nhan_ds = nn.map((x, i) => `- ${x.replace(/[;.]$/, "")}${i === nn.length - 1 ? "." : ";"}`);
  // Căn cứ dạng gạch đầu dòng (báo cáo thẩm định): bỏ chữ "Căn cứ" đầu câu
  chung.can_cu_gach = (chung.can_cu as string[]).map((c) => {
    const bo = c.replace(/^Căn cứ\s+/i, "");
    return bo.charAt(0).toUpperCase() + bo.slice(1);
  });
  // Người ký theo cơ quan ban hành mẫu
  if (p.mau.coQuan === "PHONG") {
    chung.quyen_han = p.chung.quyen_han_phong ?? "TRƯỞNG PHÒNG";
    chung.nguoi_ky = p.chung.nguoi_ky_phong ?? "";
  } else if (p.mau.coQuan === "DON_VI_BT") {
    chung.quyen_han = p.chung.quyen_han_don_vi ?? "";
    chung.nguoi_ky = p.chung.nguoi_ky_don_vi ?? "";
  }
  chung.co_pham_vi = !!(p.rieng.pham_vi_dot || p.chung.pham_vi_dot || "").trim();
  chung.ban_khu_dan_cu_bang = p.chung.ban_khu_dan_cu || "Tổng cộng";
  if (!(p.chung.chuc_danh_de_nghi ?? "").trim()) chung.chuc_danh_de_nghi = `Trưởng ${lower1(p.chung.ten_phong || "phòng chuyên môn")}`;
  if (p.mau.ma === "16") {
    const laThuHoi = p.rieng.loai_qd_giao === "QD_THU_HOI";
    const ref = laThuHoi || p.ho?.h.vanBan?.qd_phe_duyet_so ? (p.ho?.h.vanBan ?? {}) : vbDuAn;
    const khoa = laThuHoi ? "qd_thu_hoi" : "qd_phe_duyet";
    rieng.ten_quyet_dinh_giao = laThuHoi ? "Quyết định thu hồi đất" : "Quyết định phê duyệt phương án bồi thường, hỗ trợ, tái định cư";
    rieng.qd_giao_so = ref[`${khoa}_so`] ?? "";
    rieng.qd_giao_ngay = ref[`${khoa}_ngay`] ?? "";
    rieng.qd_giao_trich_yeu = laThuHoi ? `thu hồi đất để thực hiện dự án ${p.duAn.ten}` : `phê duyệt phương án bồi thường, hỗ trợ, tái định cư khi Nhà nước thu hồi đất để thực hiện dự án ${p.duAn.ten}`;
  }
  // 1.0.15: Quyết định phê duyệt phương án (mẫu 14) — căn cứ văn bản thẩm định đã ghi nhận ở bản phương án; số, ngày tờ trình
  // đề nghị phê duyệt (mẫu 13 / R4 đã ghi lại) điền ô "Tờ trình số" nếu còn trống. Chỉ dữ kiện đã ghi, không tự đặt nội dung.
  if (p.mau.ma === "14" || p.mau.ma === "T26") {
    const ban = banDaThamDinhVb(p.duAn, p.ds.map((x) => x.h.id));
    const t = ban?.thamDinh;
    if (t && t.yKien !== "KHONG_THONG_NHAT" && (t.so || t.ngay)) {
      const dong = `Căn cứ Văn bản số ${moTaQdVb(t)}${t.coQuan ? ` của ${t.coQuan}` : ""} về kết quả thẩm định phương án bồi thường, hỗ trợ, tái định cư;`;
      if (!(chung.can_cu as string[]).some((c) => c.includes(t.so || "\u0000"))) chung.can_cu = [...(chung.can_cu as string[]), dong];
    }
    if (!String(p.chung.to_trinh_so ?? "").trim() && vbDuAn.tt_phe_duyet_pa_so) chung.to_trinh_so = vbDuAn.tt_phe_duyet_pa_so;
    if (!String(p.chung.to_trinh_ngay ?? "").trim() && vbDuAn.tt_phe_duyet_pa_ngay) chung.to_trinh_ngay = vbDuAn.tt_phe_duyet_pa_ngay;
  }
  const kq: Record<string, unknown> = {
    ...tu,
    ...(p.mau.nguon === "THUC_TE" ? duLieuThucTe(p) : {}),
    ...(p.ho && (p.mau.ma === "07" || p.mau.ma === "22") ? duLieuCuongCheMau(p.ho.h, p.mau.ma) : {}),
    ...(p.mau.ma === "08" ? soYKienBienBan(p.ds.map((x) => x.h)) : {}),
    ...(p.mau.ma === "20" || p.mau.ma === "21" ? duLieuThuong(p.duAn, p.ds) : {}),
    tb_thu_hoi_ngay: (p.ho?.h.vanBan?.tb_thu_hoi_ngay ?? vbDuAn.tb_thu_hoi_ngay) || (du.tb_thu_hoi_ngay_du_an as string),
    ...chung,
    ...Object.fromEntries(Object.entries(rieng).filter(([, v]) => v !== "" && v !== undefined)),
    so: p.so,
    ngay_ky_ngan: p.ngayKy ? `${d}/${m}/${y}` : "",
    ngay: d ?? "",
    thang: m ?? "",
    nam: y ?? "",
  };
  // Tổng giá trị phương án = tiền BT, HT, TĐC (9.1) + chi phí tổ chức thực hiện (9.2) nếu đã nhập
  const cp = String(p.rieng.chi_phi_to_chuc ?? "").replace(/[.\s]/g, "").replace(",", ".");
  if (cp && !isNaN(Number(cp))) {
    const tong = p.ds.reduce((s, x) => s.plus(x.k.tong.tongLamTron), D(0)).plus(cp);
    kq.chi_phi_to_chuc = dinhDang(D(cp), 0);
    kq.tong_gia_tri = dinhDang(tong, 0);
    kq.tong_gia_tri_chu = docSoTien(tong.toFixed(0));
  }
  // 1.0.21 (B2): căn cứ của QĐ giải quyết khiếu nại (Mẫu 15 NĐ 124/2020), thành viên Ban cưỡng chế, dự toán cưỡng chế
  if (p.mau.ma === "T14" && Array.isArray(kq.kn_can_cu)) {
    const cc = [...(kq.kn_can_cu as string[])];
    const thamQuyen = String(p.rieng.can_cu_tham_quyen ?? "").trim().replace(/;$/, "");
    if (thamQuyen) cc.push(`Căn cứ ${thamQuyen.replace(/^Căn cứ\s+/i, "")};`);
    kq.kn_can_cu = cc;
  }
  if (p.mau.ma === "T23") {
    if (!String(p.rieng.ben_nhan ?? "").trim()) kq.ben_nhan = p.duAn.chuDauTu || "…………";
    if (!String(p.rieng.loai_giao_dat ?? "").trim()) kq.loai_giao_dat = "giao đất";
    if (!String(p.rieng.dia_diem_khu_dat ?? "").trim()) kq.dia_diem_khu_dat = kq.ten_xa;
    if (!String(p.rieng.dien_tich_giao ?? "").trim()) kq.dien_tich_giao = kq.tong_dt_thu_hoi;
    kq.moc_gioi = String(p.rieng.moc_gioi ?? "").split("\n").map((x) => x.trim().replace(/[;.]$/, "")).filter(Boolean);
    if (!String(kq.CO_QUAN_BAN_GIAO ?? "").trim()) kq.CO_QUAN_BAN_GIAO = "CƠ QUAN …………";
  }
  // 1.2.0 (A2): T26 — biểu phương án chi tiết từng người (khoản 2 Điều 3 NĐ 88/2024): tổng tiền đã làm tròn của hộ (khoản Tạm tính)
  if (p.mau.ma === "T26") {
    kq.ds_ho_pa = p.ds.map(({ h, k }, i) => ({
      stt: i + 1,
      ho_ten: h.ten,
      dia_chi: h.diaChi,
      to_thua: h.thua.filter((t) => soD(t.dienTichThuHoi).gt(0)).map((t) => `${t.soTo}/${t.soThua}`).join(", "),
      dt_thu_hoi: soM2(h.thua.reduce((s, t) => s.plus(soD(t.dienTichThuHoi)), D(0))),
      tong_tien: tien(k.tong.tongLamTron),
      ghi_chu: k.tong.duocChot ? "" : `${k.tong.soDongCanXacNhan + k.tong.soDongThieuCanCu} khoản chưa đủ căn cứ`,
    }));
    kq.ds_ho_pa_tong_dt = soM2(p.ds.reduce((s, { h }) => s.plus(h.thua.reduce((a, t) => a.plus(soD(t.dienTichThuHoi)), D(0))), D(0)));
    kq.ds_ho_pa_tong_tien = tien(p.ds.reduce((s, { k }) => s.plus(k.tong.tongLamTron), D(0)));
  }
  // 1.2.0 (C2): mẫu 14, R5, T26 — Điều 2 có trách nhiệm của người có đất thu hồi (ghi chú 11 Mẫu 44 NĐ 151/2025)
  if ((p.mau.ma === "14" || p.mau.ma === "R5" || p.mau.ma === "T26") && !String(p.rieng.trach_nhiem_nguoi_co_dat ?? "").trim()) kq.trach_nhiem_nguoi_co_dat = "…………………………………………";
  // 1.2.0 (B3): T27, T28 — người bị cưỡng chế mặc định là hộ; kết quả theo hồ sơ cưỡng chế thu hồi đất mới nhất
  if (p.mau.ma === "T27" || p.mau.ma === "T28") {
    if (!String(p.rieng.tp_nguoi_bi_cc ?? "").trim() && p.ho) kq.tp_nguoi_bi_cc = `${p.ho.h.ten}; địa chỉ: ${p.ho.h.diaChi || "…………"}`;
    for (const t of ["tp_ban", "tp_mttq", "tp_cong_an", "tp_chung_kien", "tp_chu_tri", "tp_bao_quan", "ket_qua_van_dong", "dien_bien_cc", "tai_san_tren_dat", "y_kien", "quyen_nghia_vu_bao_quan", "thoi_gian_bao_quan"])
      if (!String(kq[t] ?? "").trim()) kq[t] = "…………";
    kq.ds_tai_san_bq = String(p.rieng.ds_tai_san_bq ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
    if (!(kq.ds_tai_san_bq as string[]).length) kq.ds_tai_san_bq = ["…………"];
  }
  if (p.mau.ma === "T29") kq.thanh_vien_hd = String(p.rieng.thanh_vien_hd ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  if (p.mau.ma === "T29" || p.mau.ma === "T30") for (const t of ["nhiem_vu_hd", "nhiem_vu_khac", "giai_the_khac"]) if (kq[t] === undefined) kq[t] = "";
  if (p.mau.ma === "T29" && !String(kq.nhiem_vu_hd ?? "").trim()) kq.nhiem_vu_hd = "…………";
  if (p.mau.ma === "T31") {
    Object.assign(kq, docGiaBan(String(p.rieng.gia_ban_chi_tiet ?? "")));
    if (!String(p.rieng.can_cu_gia ?? "").trim()) kq.can_cu_gia = "…………";
    if (!String(p.rieng.dia_diem_nha_tdc ?? "").trim()) kq.dia_diem_nha_tdc = "…………";
  }
  if (p.mau.ma === "T30") kq.thanh_vien_ban_kd = String(p.rieng.thanh_vien_ban_kd ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  if (p.mau.ma === "T16") kq.thanh_vien_ban = String(p.rieng.thanh_vien_ban ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  if (p.mau.ma === "T17") Object.assign(kq, docDuToan(String(p.rieng.du_toan_kinh_phi ?? "")));
  const tenTo = (p.rieng.ten_to_ban_do || "tờ bản đồ số").trim();
  kq.ds_thua_pa = p.ds.flatMap(({ h }) =>
    h.thua
      .filter((t) => soD(t.dienTichThuHoi).gt(0))
      .map((t) => ({ mo_ta: `Thửa số ${t.soThua}; ${tenTo} ${t.soTo}, Diện tích ${soM2(t.dienTichThuHoi)} m², loại đất: ${tenDayDu(t.loaiDat)}.` })),
  );
  if (!kq.ky_hieu) kq.ky_hieu = "";
  if (!kq.ngay_hieu_luc) kq.ngay_hieu_luc = "ký";
  return kq;
}

/** Bản phương án (chưa hủy) có ghi nhận thẩm định gồm các hộ đang soạn — mới nhất. */
function banDaThamDinhVb(duAn: DuAn, hoIds: string[]): PhienBanPA | null {
  const ids = new Set(hoIds);
  return (duAn.phuongAn ?? []).filter((x) => x.trangThai !== "DA_HUY" && x.thamDinh && (!ids.size || x.ho.some((h) => ids.has(h.hoId)))).sort((a, b) => b.so - a.so)[0] ?? null;
}

/** 1.0.6: số ý kiến đồng ý, không đồng ý, khác cho biên bản lấy ý kiến (mẫu 08) từ ý kiến đã ghi ở bước 7 của các hộ. */
function soYKienBienBan(ds: Ho[]): Record<string, string> {
  const d = demYKien(ds);
  if (d.dongY + d.khongDongY + d.khac === 0) return {};
  return { so_dong_y: String(d.dongY), so_khong_dong_y: String(d.khongDongY), so_y_kien_khac: String(d.khac) };
}

/** Trường riêng của mẫu dựng theo văn bản thực tế (T1–T7, docs/19). */
function duLieuThucTe(p: { mau: MauVanBan; duAn: DuAn; ds: { h: Ho; k: KetQuaHo }[]; ho?: { h: Ho; k: KetQuaHo }; chung: Record<string, string>; ngayKy: string; tyLeCham?: import("../chi-tra").GiaiDoanTyLe[] }): Record<string, unknown> {
  const khuDat = (p.chung.ban_khu_dan_cu || p.chung.dia_diem_du_an || p.duAn.xa).trim();
  return {
    ...duLieuKeHoach(p.duAn),
    ...duLieuNhieuHo(p.duAn, p.ds, khuDat, lower1(p.duAn.xa)),
    ...(p.ho ? duLieuPhuongAnHo(p.ho.h, p.ho.k) : {}),
    ...(p.mau.ma === "T8" || p.mau.ma === "T9" ? duLieuBoTriTdc(p.duAn, p.ds) : {}),
    ...(p.mau.ma === "T12" && p.ho ? duLieuDoiThoai(p.ho.h) : {}),
    ...(p.mau.ma === "T13" ? duLieuBocTham(p.duAn, p.ds) : {}),
    ...(p.ho && /^T(1[4-9]|2[0-2]|2[4578]|30)$/.test(p.mau.ma) ? duLieuKhieuNaiCuongChe(p.ho.h, p.ngayKy, p.duAn.xa, p.mau.ma) : {}),
    ...(p.mau.ma === "T10" ? { kinh_gui: `Chủ tịch Ủy ban nhân dân ${lower1(p.duAn.xa)}` } : {}),
    ...(p.mau.ma === "T10" || p.mau.ma === "T11" ? duLieuChamTra(p.duAn, p.ds, p.tyLeCham ?? [], p.ngayKy || new Date().toISOString().slice(0, 10)) : {}),
  };
}
