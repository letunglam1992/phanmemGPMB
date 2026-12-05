/** K-4: tách từ tinh-ho.ts — nhóm "ho-tro". */
import { lamTronDienTich, chuyenDoiNghe, D, dinhDang, dong, hoTroTuLoChoO, hoTroSuatToiThieu, hoTroTienSddTdc, hoTroDoiTuongChinhSach, hoTroHoNgheo, hoTroXayLaiNha, chiPhiDauTuTheoGiaDat, boiThuongHanhLang, hoTroNhaSoHuuNhaNuoc, hoTroOnDinhSanXuatDat, hoTroOnDinhSxkd, TEN_NHOM_HANH_LANG, nhomDatNN, type BoChinhSach, type DongTinh } from "@gpmb/core";
import type Decimal from "decimal.js";
import { type DuAn, type Ho, type TaiDinhCuHo, type TaiSan, type Thua } from "../mo-hinh";
import { laSoMay } from "../so";
import { tenDayDu } from "../van-ban/loai-dat";
import { vanBanGiaDat, viTriGiaDat } from "../nguon-gia";
import { type DongKetQua, laDatNN, nhanThua, thieu } from "./chung";
import { hanMucNNDuAn, macDinh } from "./khong-giay-to";

/** Loại đất ở (bồi thường về đất ở — dùng cho suất tái định cư tối thiểu, ghi nợ tiền SDĐ). */
export const laDatO = (loaiDat: string) => ["ONT", "ODT"].includes(loaiDat.trim().toUpperCase());

/** Tổng tiền bồi thường về đất ở của hộ (các dòng A.I đã tính của thửa ONT/ODT). */
export function tienBoiThuongDatO(ho: Ho, dongDat: DongKetQua[]): Decimal {
  const datO = new Set(ho.thua.filter((t) => laDatO(t.loaiDat)).map((t) => t.id));
  return dongDat.filter((x) => x.thuaId && datO.has(x.thuaId) && x.dong.trangThai === "TAM_TINH" && x.dong.thanhTien).reduce((s, x) => s.plus(x.dong.thanhTien!), D(0));
}

/** Tiền SDĐ phải nộp của thửa TĐC: theo thông báo nếu có, không thì đơn giá × DT lô giao. */
export function tienSddTdc(t: TaiDinhCuHo): { tien: Decimal | null; moTa: string } {
  if (t.tienSddPhaiNop?.trim()) return { tien: D(t.tienSddPhaiNop), moTa: "theo thông báo, cán bộ nhập" };
  if (t.donGia?.trim() && t.dienTichGiao?.trim()) return { tien: D(t.donGia).mul(t.dienTichGiao), moTa: `${dinhDang(D(t.donGia))} đ/m² × ${t.dienTichGiao} m²` };
  return { tien: null, moTa: "" };
}

/** Các dòng hỗ trợ tái định cư (B.VI): C08 tự lo chỗ ở, C10 suất tối thiểu, C11 20% tiền SDĐ, khoản khác cán bộ nhập. */
export function dongTaiDinhCu(cs: BoChinhSach, duAn: DuAn, ho: Ho, t: TaiDinhCuHo, btDatO: Decimal): DongTinh[] {
  const out: DongTinh[] = [];
  const coCs = !!cs.taiDinhCu;
  const khongCs = (ma: string, nd: string) => thieu(ma, nd, `Bộ chính sách ${cs.ma} không có quy định hỗ trợ tái định cư`, "Bộ chính sách");
  if (t.hinhThuc === "TU_LO") out.push(coCs ? hoTroTuLoChoO(cs, { xa: duAn.xa }) : khongCs("C08", "Hỗ trợ tái định cư – tự lo chỗ ở"));
  if ((t.hinhThuc === "DAT_O" || t.hinhThuc === "NHA_O") && t.suatToiThieu) {
    const nd = "Hỗ trợ đủ suất tái định cư tối thiểu";
    if (!coCs) out.push(khongCs("C10", nd));
    else if (!t.donGia?.trim()) out.push(thieu("C10", nd, t.hinhThuc === "NHA_O" ? "Chưa nhập giá bán nhà ở tái định cư (k3 Đ111 LĐĐ)" : "Chưa nhập giá đất ở tại khu tái định cư theo bảng giá (k3 Đ111 LĐĐ)"));
    else {
      const d = hoTroSuatToiThieu(cs, { xa: duAn.xa, hinhThuc: t.hinhThuc, donGiaDongM2: t.donGia, nguonGia: t.nguonGia ?? "", tienBoiThuongDatO: btDatO });
      if (!ho.thua.some((x) => laDatO(x.loaiDat))) d.canhBao.push("Hộ không có thửa đất ở (ONT/ODT) bị thu hồi — kiểm tra điều kiện khoản 8 Điều 111 Luật Đất đai");
      out.push(d);
    }
  }
  if (t.hinhThuc === "DAT_O" && t.hoTroTienSdd) {
    const nd = "Hỗ trợ tiền sử dụng đất thửa đất được giao tái định cư";
    const sdd = tienSddTdc(t);
    if (!coCs) out.push(khongCs("C11", nd));
    else if (!sdd.tien) out.push(thieu("C11", nd, "Chưa có tiền SDĐ phải nộp (nhập đơn giá và DT lô giao, hoặc số tiền theo thông báo)"));
    else {
      let d = hoTroTienSddTdc(cs, { tienSddPhaiNop: sdd.tien, moTa: sdd.moTa, giaoDatK4D111: t.giaoDatK4D111 });
      if (!ho.thua.some((x) => laDatO(x.loaiDat))) d.canhBao.push("Khoản 11 Điều 6 QĐ 14/2026 áp dụng cho hộ bị thu hồi đất ở — hộ không có thửa ONT/ODT bị thu hồi, kiểm tra");
      // VM-28 (QD-34): cơ sở "tiền sử dụng phải nộp" do người dùng tự điền kèm cách xác định, căn cứ
      if (!(t.giaoDatK4D111 && cs.taiDinhCu?.hoTroTienSdd.ngoaiTruK4D111)) {
        if (!t.tienSddPhaiNop?.trim() || !t.canCuTienSdd?.trim())
          d = { ...d, trangThai: "CAN_XAC_NHAN", canhBao: [...d.canhBao, "VM-28: nhập tiền sử dụng đất phải nộp làm cơ sở tính 20% (trước hay sau ghi nợ, miễn, giảm) và ghi cách xác định, văn bản ở thẻ Hỗ trợ → Tái định cư"] };
        else d = { ...d, thamSo: { ...d.thamSo, "Cách xác định (VM-28)": t.canCuTienSdd.trim() }, canCu: [...d.canCu, { vanBan: t.canCuTienSdd.trim(), viTri: "" }] };
      }
      out.push(d);
    }
  }
  for (const k of t.khoanKhac) {
    const nd = k.noiDung.trim() || "Khoản hỗ trợ tái định cư khác";
    if (!k.canCu.trim()) out.push(thieu("C.TĐC", nd, "Chưa ghi căn cứ (số, ngày văn bản của UBND xã hoặc văn bản quy định)"));
    else if (!k.soTien.trim() || !D(k.soTien).gt(0)) out.push(thieu("C.TĐC", nd, "Chưa nhập số tiền", k.canCu));
    else out.push(dong({ ma: "C.TĐC", noiDung: nd, thamSo: { "Số tiền": `${dinhDang(D(k.soTien))} đ` }, congThuc: "Theo văn bản (cán bộ nhập)", thanhTien: D(k.soTien), canCu: [{ vanBan: k.canCu, viTri: "" }] }));
  }
  return out;
}

/**
 * A06 – Điều 5 QĐ 14/2026: bồi thường chi phí sửa chữa phần nhà, công trình còn lại (phá dỡ một phần, phần còn lại vẫn
 * bảo đảm tiêu chuẩn kỹ thuật) theo dự toán được duyệt — cán bộ nhập số tiền, căn cứ dự toán, văn bản xác nhận.
 */
const CAN_CU_SUA_CHUA = [
  { vanBan: "QĐ 14/2026/QĐ-UBND", viTri: "Điều 5" },
  { vanBan: "Nghị quyết 254/2025/QH15", viTri: "điểm a khoản 11 Điều 3" },
];
export function dongSuaChua(ho: Ho, ts: Extract<TaiSan, { loai: "SUA_CHUA" }>): DongTinh {
  const nd = ts.ten.trim() || "Bồi thường chi phí sửa chữa phần nhà, công trình còn lại";
  if (!ts.soTien.trim() || !laSoMay(ts.soTien) || !D(ts.soTien).gt(0)) return thieu("A06", nd, "Chưa nhập chi phí sửa chữa theo dự toán được duyệt", "QĐ 14/2026/QĐ-UBND Điều 5");
  if (!ts.canCu.trim()) return thieu("A06", nd, "Chưa ghi dự toán sửa chữa do UBND cấp xã lập (số, ngày)", "QĐ 14/2026/QĐ-UBND Điều 5");
  const canhBao: string[] = [];
  if (!ts.xacNhan.trim()) canhBao.push("Chưa ghi văn bản xác nhận phần còn lại vẫn bảo đảm tiêu chuẩn kỹ thuật theo quy định của pháp luật có liên quan (điều kiện Điều 5)");
  canhBao.push("Điều 5: bồi thường chi phí sửa chữa theo thực tế; UBND cấp xã lập dự toán, phê duyệt chi phí sửa chữa, hoàn thiện phần còn lại trong phương án");
  const goc = ts.taiSanGocId ? ho.taiSan.find((x) => x.id === ts.taiSanGocId) : undefined;
  if (ts.taiSanGocId && !goc) canhBao.push("Nhà, công trình bị phá dỡ một phần không còn trong danh sách kiểm đếm");
  return dong({
    ma: "A06",
    noiDung: nd,
    thamSo: { "Chi phí theo dự toán": `${dinhDang(D(ts.soTien))} đ`, "Dự toán": ts.canCu.trim(), ...(goc ? { "Nhà, công trình": goc.ten } : {}), "Xác nhận kỹ thuật": ts.xacNhan.trim() || "—" },
    congThuc: "Chi phí sửa chữa theo thực tế — dự toán UBND cấp xã lập (cán bộ nhập)",
    thanhTien: D(ts.soTien),
    canCu: [...CAN_CU_SUA_CHUA, { vanBan: ts.canCu.trim(), viTri: "" }],
    trangThai: ts.xacNhan.trim() ? "TAM_TINH" : "CAN_XAC_NHAN",
    canhBao,
  });
}

const CAN_CU_K = (k: string) => [{ vanBan: "QĐ 14/2026/QĐ-UBND", viTri: `khoản ${k} Điều 6` }];
export const TEN_KHOAN_KHAC: Record<"K4" | "K13_14" | "KHAC" | "D13_K4", { ten: string; canCu: { vanBan: string; viTri: string }[]; goiY: string }> = {
  K4: { ten: "Hỗ trợ công trình phục vụ sinh hoạt (gắn với nhà ở) nằm ngoài cọc GPMB bị ảnh hưởng", canCu: CAN_CU_K("4"), goiY: "Hộ bị thu hồi đất ở, phải di chuyển nhà ở; mức không vượt quá 100% đơn giá bồi thường tài sản cùng loại; Chủ tịch UBND cấp xã chỉ đạo, tổ chức thực hiện" },
  K13_14: { ten: "Hỗ trợ khác do UBND cấp xã quyết định cho dự án", canCu: [...CAN_CU_K("13"), ...CAN_CU_K("14")], goiY: "UBND cấp xã quyết định biện pháp, mức hỗ trợ cho từng dự án (k13); trên cơ sở kiến nghị, họp bàn thống nhất, lập biên bản có xác nhận của tổ, bản, tiểu khu, cơ quan chuyên môn UBND cấp xã (k14)" },
  KHAC: { ten: "Khoản hỗ trợ khác", canCu: [], goiY: "Chính sách chưa có sẵn — ghi đầy đủ văn bản làm căn cứ" },
  D13_K4: { ten: "Trợ cấp ngừng việc cho người lao động (k4 Điều 13 PL II QĐ 106)", canCu: [{ vanBan: "QĐ 106/2025/QĐ-UBND", viTri: "khoản 4 Điều 13 Phụ lục II" }, { vanBan: "NĐ 88/2024/NĐ-CP", viTri: "khoản 4 Điều 20" }], goiY: "Người lao động thuê theo hợp đồng của tổ chức kinh tế, hộ, cá nhân SXKD: trợ cấp ngừng việc theo pháp luật về lao động, tối đa 6 tháng — ghi hợp đồng lao động, bảng tính" },
};

/**
 * B.VII – Hỗ trợ khác (Điều 6 QĐ 14/2026): k1 đối tượng chính sách (mức cán bộ chọn, chỉ mức cao nhất), k2 hộ nghèo,
 * VM-17 (có cả k1, k2: cán bộ chọn cộng hay chỉ lấy khoản cao hơn, có lý do — chưa chọn thì "Cần xác nhận"),
 * k6 ổn định đời sống khi xây lại nhà (cán bộ tích; hộ có ổn định đời sống Điều 12 PL II thì nhắc kiểm tra, không tự loại),
 * k4, k13, k14 và khoản khác nhập tay kèm căn cứ.
 */
export function dongHoTroKhac(cs: BoChinhSach, duAn: DuAn, ho: Ho, k: NonNullable<Ho["hoTro"]["khac"]>): DongTinh[] {
  const out: DongTinh[] = [];
  const khongDiChuyen = ho.hoTro.onDinh?.diChuyen === "KHONG_DI_CHUYEN";
  let c14 = k.doiTuongCs?.length ? hoTroDoiTuongChinhSach(cs, { doiTuong: k.doiTuongCs, coHoNgheo: !!k.hoNgheo }) : null;
  let c15 = k.hoNgheo ? hoTroHoNgheo(cs, { xacNhan: k.hoNgheo.xacNhan }) : null;
  if (c14 && khongDiChuyen) c14 = { ...c14, canhBao: [...c14.canhBao, "Thẻ Hỗ trợ ghi hộ không phải di chuyển chỗ ở — khoản 1 Điều 6 áp dụng cho hộ phải di chuyển chỗ ở, kiểm tra"] };
  if (c14 && c15 && c14.thanhTien && c15.thanhTien) {
    const v = k.vm17?.lyDo.trim() ? k.vm17 : macDinh(duAn.luaChonMacDinh?.vm17);
    if (!v) {
      const nhac = "VM-17: hộ vừa có đối tượng chính sách (k1) vừa là hộ nghèo (k2) — chọn cộng cả hai hay chỉ lấy khoản cao hơn, ghi lý do";
      c14 = { ...c14, trangThai: "CAN_XAC_NHAN", canhBao: [...c14.canhBao, nhac] };
      c15 = { ...c15, trangThai: "CAN_XAC_NHAN", canhBao: [...c15.canhBao, nhac] };
    } else {
      const lc = { ma: "VM-17", giaTri: v.cach === "CONG" ? "Cộng cả hai khoản k1, k2" : "Chỉ lấy khoản cao hơn", lyDo: v.lyDo.trim() };
      c14 = { ...c14, luaChon: [...c14.luaChon, lc] };
      c15 = { ...c15, luaChon: [...c15.luaChon, lc] };
      if (v.cach === "CAO_HON") {
        if (c14.thanhTien!.gte(c15.thanhTien!)) c15 = null;
        else c14 = null;
      }
    }
  }
  if (c14) out.push(c14);
  if (c15) out.push(c15);
  if (k.xayLaiNha) {
    const nd = "Hỗ trợ ổn định đời sống trong thời gian xây dựng lại nhà ở";
    const khau = k.khauXayLaiNha?.trim() ? Number(k.khauXayLaiNha) : ho.nhanKhau.length;
    let d: DongTinh;
    if (!duAn.giaGao) d = thieu("C16", nd, "Chưa nhập giá gạo tẻ trung bình (Thông tin dự án)");
    else if (!Number.isInteger(khau) || khau <= 0) d = thieu("C16", nd, "Chưa xác định số nhân khẩu được hỗ trợ");
    else d = hoTroXayLaiNha(cs, { nhanKhau: khau, giaGaoDongKg: duAn.giaGao.dongKg, nguonGiaGao: duAn.giaGao.nguon });
    if (ho.hoTro.onDinh) d = { ...d, canhBao: [...d.canhBao, "Hộ đồng thời có hỗ trợ ổn định đời sống theo Điều 12 Phụ lục II QĐ 106/2025 (thẻ Hỗ trợ) — cần kiểm tra, tránh hỗ trợ trùng"] };
    out.push(d);
  }
  if (k.onDinhSanXuat?.coSo === "D13" || (k.onDinhSanXuat && k.onDinhSanXuat.dinhMuc)) out.push(dongOnDinhSanXuatDinhMuc(cs, k.onDinhSanXuat));
  else if (k.onDinhSanXuat) {
    const o = k.onDinhSanXuat;
    const ksx = cs.hoTroKhac?.onDinhSanXuat;
    const nd = o.noiDung?.trim() || "Hỗ trợ ổn định sản xuất (khoản 5 Điều 6 QĐ 14/2026)";
    if (!ksx) out.push(thieu("C03.K5", nd, `Bộ chính sách ${cs.ma} không có quy định khoản 5 Điều 6`));
    else {
      const thieuDk = ksx.dieuKien.filter((_, i) => !o.dk[i]);
      if (!o.canCu.trim()) out.push(thieu("C03.K5", nd, "Chưa ghi căn cứ mức hỗ trợ (định mức, văn bản) theo khoản 1 Điều 13 Phụ lục II QĐ 106/2025", "QĐ 14/2026/QĐ-UBND khoản 5 Điều 6"));
      else if (!o.soTien.trim() || !laSoMay(o.soTien) || !D(o.soTien).gt(0)) out.push(thieu("C03.K5", nd, "Chưa nhập số tiền hỗ trợ", o.canCu));
      else
        out.push(
          dong({
            ma: "C03.K5",
            noiDung: nd,
            thamSo: { "Số tiền": `${dinhDang(D(o.soTien))} đ`, "Điều kiện": thieuDk.length ? `còn thiếu ${thieuDk.length}/${ksx.dieuKien.length}` : "đủ 4 điều kiện" },
            congThuc: "Như hộ quy định tại khoản 1 Điều 13 PL II QĐ 106/2025 — mức theo định mức (cán bộ nhập)",
            thanhTien: D(o.soTien),
            canCu: [...ksx.canCu, { vanBan: o.canCu.trim(), viTri: "" }],
            trangThai: thieuDk.length ? "CAN_XAC_NHAN" : "TAM_TINH",
            canhBao: thieuDk.length ? [`Chưa xác nhận điều kiện: ${thieuDk.join("; ")}`] : [],
          }),
        );
    }
  }
  if (k.nhaNhaNuoc) {
    const x = k.nhaNhaNuoc;
    const khau = x.nhanKhau?.trim() ? Number(x.nhanKhau) : ho.nhanKhau.length;
    out.push(hoTroNhaSoHuuNhaNuoc(cs, { cach: x.cach, nhanKhau: khau, soThang: Number(x.soThang || "0"), xa: duAn.xa }));
  }
  if (k.sxkd) {
    const x = k.sxkd;
    out.push(hoTroOnDinhSxkd(cs, { cach: x.cach, thuNhapBinhQuanNam: laSoMay(x.thuNhap) ? x.thuNhap : "", doanhThuNam: laSoMay(x.doanhThu) ? x.doanhThu : "", canCuSoLieu: x.canCu }));
  }
  for (const x of k.khoan) {
    const loai = TEN_KHOAN_KHAC[x.loai];
    const nd = x.noiDung.trim() || loai.ten;
    const ma = x.loai === "K4" ? "C17.4" : x.loai === "K13_14" ? "C17" : x.loai === "D13_K4" ? "C05" : "C17.K";
    if (!x.canCu.trim()) out.push(thieu(ma, nd, "Chưa ghi căn cứ (số, ngày văn bản quyết định mức hỗ trợ)", loai.canCu[0] ? `${loai.canCu[0].vanBan} ${loai.canCu[0].viTri}` : "Hồ sơ"));
    else if (!x.soTien.trim() || !laSoMay(x.soTien) || !D(x.soTien).gt(0)) out.push(thieu(ma, nd, "Chưa nhập số tiền", x.canCu));
    else
      out.push(
        dong({
          ma,
          noiDung: nd,
          thamSo: { "Số tiền": `${dinhDang(D(x.soTien))} đ`, ...(x.lyDo?.trim() ? { "Lý do": x.lyDo.trim() } : {}) },
          congThuc: "Theo văn bản (cán bộ nhập)",
          thanhTien: D(x.soTien),
          canCu: [...loai.canCu, { vanBan: x.canCu.trim(), viTri: "" }],
          canhBao: [
            ...(x.loai === "K4" ? ["Mức không vượt quá 100% đơn giá bồi thường tài sản cùng loại (khoản 4 Điều 6 QĐ 14/2026) — cán bộ kiểm tra"] : []),
            ...(x.loai === "D13_K4"
              ? ["Trợ cấp ngừng việc theo pháp luật về lao động, thời gian trợ cấp tối đa không quá 6 tháng (k4 Điều 13 PL II QĐ 106/2025) — cán bộ kiểm tra"]
              : ["Khoản 14 Điều 6: hỗ trợ khác phải công khai, minh bạch; xác định người còn khó khăn trên cơ sở kiến nghị, họp bàn thống nhất, lập biên bản có xác nhận của tổ, bản, tiểu khu, cơ quan chuyên môn UBND cấp xã"]),
          ],
        }),
      );
  }
  return out;
}

/** Số nhân khẩu tính ổn định đời sống (Điều 12 PL II QĐ 106): số người dùng nhập, trống = nhân khẩu trong hồ sơ. */
export const TEN_TRUONG_HOP_ON_DINH: Record<"KHONG_DU_DK" | "GIAO_KHOAN", string> = {
  KHONG_DU_DK: "Hộ, cá nhân đang sử dụng đất không đủ điều kiện bồi thường về đất",
  GIAO_KHOAN: "Nhận giao khoán đất NN, LN, NTTS của nông, lâm trường, công ty nông, lâm nghiệp, tập đoàn SX, HTX (có hợp đồng giao khoán)",
};
export const khauOnDinh = (ho: Ho): number => (ho.hoTro.onDinh?.nhanKhau?.trim() ? Number(ho.hoTro.onDinh.nhanKhau) : ho.nhanKhau.length);

/** C03 – ổn định sản xuất theo định mức (k1 Điều 13 PL II QĐ 106), cơ sở D13 (bồi thường bằng đất) hoặc k5 Điều 6 QĐ 14/2026. */
function dongOnDinhSanXuatDinhMuc(cs: BoChinhSach, o: NonNullable<NonNullable<Ho["hoTro"]["khac"]>["onDinhSanXuat"]>): DongTinh {
  const k5 = o.coSo !== "D13";
  const nd = o.noiDung?.trim() || (k5 ? "Hỗ trợ ổn định sản xuất (khoản 5 Điều 6 QĐ 14/2026)" : "Hỗ trợ ổn định sản xuất khi bồi thường bằng đất nông nghiệp");
  const ma = k5 ? "C03.K5" : "C03";
  const m = o.dinhMuc;
  let d: DongTinh;
  if (!m) {
    // D13 nhập tay số tiền
    if (!o.canCu.trim()) return thieu(ma, nd, "Chưa ghi căn cứ mức hỗ trợ (định mức, văn bản)", "QĐ 106/2025/QĐ-UBND khoản 1 Điều 13 PL II");
    if (!o.soTien.trim() || !laSoMay(o.soTien) || !D(o.soTien).gt(0)) return thieu(ma, nd, "Chưa nhập số tiền hỗ trợ", o.canCu);
    d = dong({ ma, noiDung: nd, thamSo: { "Số tiền": `${dinhDang(D(o.soTien))} đ` }, congThuc: "Theo định mức (cán bộ nhập)", thanhTien: D(o.soTien), canCu: [...(cs.phuLucII?.onDinhSanXuatDat.canCu ?? []), { vanBan: o.canCu.trim(), viTri: "" }] });
  } else {
    const so = (v: string) => v.trim() && laSoMay(v) && D(v).gt(0);
    const hn = so(m.hnDt) && so(m.hnDinhMuc) ? { dienTichM2: m.hnDt, dinhMucDongHaVu: m.hnDinhMuc } : undefined;
    const ln = so(m.lnDt) && so(m.lnChiPhi) ? { dienTichM2: m.lnDt, chiPhiDongHa: m.lnChiPhi } : undefined;
    d = { ...hoTroOnDinhSanXuatDat(cs, { hangNam: hn, lauNam: ln, canCuDinhMuc: o.canCu, noiDung: nd }), ma };
  }
  if (k5) {
    const ksx = cs.hoTroKhac?.onDinhSanXuat;
    const thieuDk = ksx ? ksx.dieuKien.filter((_, i) => !o.dk[i]) : [];
    if (ksx) d = { ...d, canCu: [...ksx.canCu, ...d.canCu] };
    if (thieuDk.length && d.trangThai === "TAM_TINH") d = { ...d, trangThai: "CAN_XAC_NHAN", canhBao: [...d.canhBao, `Chưa xác nhận điều kiện: ${thieuDk.join("; ")}`] };
  } else d = { ...d, canhBao: [...d.canhBao, "Điều kiện: hộ gia đình, cá nhân bị thu hồi đất nông nghiệp được bồi thường bằng đất nông nghiệp (k1 Điều 13 PL II QĐ 106/2025) — cán bộ xác nhận"] };
  return d;
}

/** B07 – Điều 3 PL II QĐ 106/2025: chi phí đầu tư vào đất còn lại (không có giấy tờ k3 Đ17 NĐ 88, thực tế đã đầu tư). */
export function dongChiPhiDauTu(cs: BoChinhSach, ho: Ho, t: Thua): DongTinh {
  const c = t.chiPhiDauTu!;
  const nd = `Chi phí đầu tư vào đất còn lại – ${tenDayDu(t.loaiDat)} – ${nhanThua(t)}`;
  const dk = "Điều kiện: người có đất thu hồi không có giấy tờ quy định tại k3 Đ17 NĐ 88/2024 nhưng thực tế đã có đầu tư vào đất — cán bộ xác nhận";
  if (c.cach === "DU_TOAN") {
    if (!c.canCu?.trim()) return thieu("B07", nd, "Chưa ghi dự toán giá trị đầu tư vào đất còn lại được Chủ tịch UBND cấp xã phê duyệt (số, ngày)", "QĐ 106/2025/QĐ-UBND khoản 1 Điều 3 PL II");
    if (!c.soTien?.trim() || !laSoMay(c.soTien) || !D(c.soTien).gt(0)) return thieu("B07", nd, "Chưa nhập giá trị theo dự toán được duyệt", c.canCu);
    return dong({
      ma: "B07",
      noiDung: nd,
      thamSo: { "Giá trị theo dự toán": `${dinhDang(D(c.soTien))} đ`, "Dự toán": c.canCu.trim() },
      congThuc: "Theo dự toán được Chủ tịch UBND cấp xã phê duyệt (cán bộ nhập)",
      thanhTien: D(c.soTien),
      canCu: [{ vanBan: "QĐ 106/2025/QĐ-UBND", viTri: "khoản 1 Điều 3 Phụ lục II" }, { vanBan: c.canCu.trim(), viTri: "" }],
      canhBao: [dk],
    });
  }
  if (!t.gia) return thieu("B07", nd, "Chưa chọn giá đất của loại đất thu hồi từ bảng giá", "QĐ 106/2025/QĐ-UBND khoản 2 Điều 3 PL II");
  const coTyLe = !!(c.thoiHanNam?.trim() || c.conLaiNam?.trim());
  if (coTyLe && !(laSoMay(c.thoiHanNam ?? "") && laSoMay(c.conLaiNam ?? ""))) return thieu("B07", nd, "Nhập đủ thời hạn sử dụng đất còn lại và thời hạn sử dụng đất (năm)", "QĐ 106/2025/QĐ-UBND khoản 2 Điều 3 PL II");
  const d = chiPhiDauTuTheoGiaDat(cs, { loaiDat: `${tenDayDu(t.loaiDat)} – ${nhanThua(t)}`, dienTichM2: t.dienTichThuHoi || "0", giaNghinDong: t.gia.giaNghinDong, nguonGia: t.gia.nguon, tyLeThoiHan: coTyLe ? { conLaiNam: c.conLaiNam!, thoiHanNam: c.thoiHanNam! } : undefined });
  const them = [dk];
  if (ho.loai === "TO_CHUC" && !coTyLe) them.push("Tổ chức: tính đến tỷ lệ thời hạn sử dụng đất còn lại so với thời hạn sử dụng đất (k4 Đ17 NĐ 88) — nhập thời hạn");
  if (ho.loai !== "TO_CHUC" && coTyLe) them.push("Tỷ lệ thời hạn còn lại áp dụng đối với tổ chức — kiểm tra");
  return { ...d, canhBao: [...d.canhBao, ...them] };
}

/** B08, B09 – Điều 7 PL II QĐ 106/2025: đất trong hành lang bảo vệ an toàn (không thu hồi). */
export function dongHanhLang(cs: BoChinhSach, duAn: DuAn, t: Thua): DongTinh {
  const h = t.hanhLang!;
  const ma = h.loai === "DIEN" ? "B08" : "B09";
  const nd = `Bồi thường đất trong hành lang – ${tenDayDu(t.loaiDat)} – ${nhanThua(t)}`;
  if (!t.gia) return thieu(ma, nd, "Chưa chọn giá đất cho thửa (giá đất cụ thể bồi thường về đất cùng loại)", "QĐ 106/2025/QĐ-UBND Điều 7 PL II");
  if (!h.dienTich.trim() || !laSoMay(h.dienTich) || !D(h.dienTich).gt(0)) return thieu(ma, nd, "Chưa nhập DT đất nằm trong hành lang", "QĐ 106/2025/QĐ-UBND Điều 7 PL II");
  const hs = duAn.heSoGiaDat && !D(duAn.heSoGiaDat.heSo).eq(1) ? duAn.heSoGiaDat : null;
  const gia = D(t.gia.giaNghinDong).mul(1000).mul(hs ? hs.heSo : 1);
  const d = boiThuongHanhLang(cs, { loai: h.loai, nhomDat: h.nhomDat, loaiDat: `${tenDayDu(t.loaiDat)} – ${nhanThua(t)}`, dienTichM2: h.dienTich, giaDongM2: gia, nguonGia: `${t.gia.nguon}${hs ? ` × hệ số ${hs.heSo} (${hs.vanBan || "chưa ghi văn bản"})` : ""}` });
  const them: string[] = [];
  if (!h.canCu?.trim()) them.push("Chưa ghi căn cứ xác định DT trong hành lang (biên bản, trích đo, văn bản của chủ đầu tư công trình)");
  if (D(h.dienTich).gt(D(t.dienTich || "0")) && D(t.dienTich || "0").gt(0)) them.push("DT trong hành lang lớn hơn DT thửa — kiểm tra");
  return { ...d, canCu: h.canCu?.trim() ? [...d.canCu, { vanBan: h.canCu.trim(), viTri: "" }] : d.canCu, trangThai: them.length && d.trangThai === "TAM_TINH" ? "CAN_XAC_NHAN" : d.trangThai, canhBao: [...d.canhBao, ...them], thamSo: { ...d.thamSo, "Nhóm đất": TEN_NHOM_HANH_LANG[h.nhomDat] } };
}

export const TEN_CHENH_LECH: Record<"K8_RSX" | "K8_RPH_RDD" | "K10", string> = {
  K8_RSX: "Khoản 8 — GCN đất rừng sản xuất, đang sản xuất nông nghiệp",
  K8_RPH_RDD: "Khoản 8 — GCN đất rừng phòng hộ, đặc dụng, đang sản xuất nông nghiệp",
  K10: "Khoản 10 — đất NN sử dụng không đúng mục đích ghi trên GCN (chưa đăng ký biến động)",
};

/**
 * B14 – khoản 8, 10 Điều 6 QĐ 14/2026: hỗ trợ về đất bằng chênh lệch giá đất tính tiền bồi thường (hiện trạng − theo GCN;
 * rừng phòng hộ, đặc dụng: bằng giá hiện trạng), khoản 8 không vượt hạn mức công nhận; chuyển đổi nghề bằng chênh lệch giá
 * đất NN cùng loại trong bảng giá (hiện trạng − theo GCN), không vượt hạn mức, tính theo Điều 14 PL II QĐ 106/2025.
 */
/**
 * K-1 (QD-52): phần hạn mức hỗ trợ chuyển đổi nghề của từng thửa khi tổng DT thu hồi cùng nhóm đất (và cùng hạn mức) của hộ vượt
 * hạn mức: phần = hạn mức × DT thửa / tổng DT nhóm, làm tròn 2 số lẻ; phần chênh do làm tròn dồn cho thửa có DT lớn nhất
 * (trùng thì theo mã thửa) để tổng đúng bằng hạn mức — không phụ thuộc thứ tự thửa. Nhóm chưa vượt: không có trong kết quả.
 */
export function phanBoHanMucCdn(duAn: DuAn, ho: Ho): Map<string, { tongDtNhomM2: Decimal; phanM2: Decimal }> {
  const out = new Map<string, { tongDtNhomM2: Decimal; phanM2: Decimal }>();
  if (!ho.hoTro.chuyenDoiNghe) return out;
  const nhomThua = new Map<string, { hm: Decimal; ds: { id: string; dt: Decimal }[] }>();
  for (const t of ho.thua) {
    const dt = lamTronDienTich(t.dienTichThuHoi || "0");
    if (!laDatNN(t.loaiDat) || !dt.gt(0)) continue;
    const hmNN = hanMucNNDuAn(duAn, t.loaiDat);
    if (!hmNN || !laSoMay(hmNN.m2)) continue;
    const khoa = `${nhomDatNN(t.loaiDat) ?? "KHAC"}|${D(hmNN.m2).toString()}`;
    const g = nhomThua.get(khoa) ?? { hm: D(hmNN.m2), ds: [] };
    g.ds.push({ id: t.id, dt });
    nhomThua.set(khoa, g);
  }
  for (const { hm, ds } of nhomThua.values()) {
    const tong = ds.reduce((a, x) => a.plus(x.dt), D(0));
    if (!tong.gt(hm)) continue;
    const phan = ds.map((x) => ({ id: x.id, dt: x.dt, p: hm.mul(x.dt).div(tong).toDecimalPlaces(2, 1) }));
    const du = hm.minus(phan.reduce((a, x) => a.plus(x.p), D(0)));
    const lon = [...phan].sort((a, b) => b.dt.cmp(a.dt) || a.id.localeCompare(b.id))[0]!;
    lon.p = lon.p.plus(du);
    for (const x of phan) out.set(x.id, { tongDtNhomM2: tong, phanM2: x.p });
  }
  return out;
}

export function dongChenhLech(cs: BoChinhSach, duAn: DuAn, ho: Ho, t: Thua, daDungCdn: Decimal = D(0), phanBo?: { tongDtNhomM2: Decimal; phanM2: Decimal }): { nhom: "B.I" | "B.IV"; kq: DongKetQua }[] {
  const c = t.chenhLech!;
  const k = cs.hoTroKhac?.chenhLechDat;
  const ten = `${tenDayDu(t.loaiDat)} → hiện trạng ${c.loaiHienTrang ? tenDayDu(c.loaiHienTrang) : "?"} – ${nhanThua(t)}`;
  const ndDat = `Hỗ trợ về đất – ${ten}`;
  const cvb = "QĐ 14/2026/QĐ-UBND " + (c.truongHop === "K10" ? "khoản 10 Điều 6" : "khoản 8 Điều 6");
  if (!k) return [{ nhom: "B.I", kq: { dong: thieu("B14", ndDat, `Bộ chính sách ${cs.ma} không có quy định khoản 8, 10 Điều 6`, cvb), cot: "HT_DAT", thuaId: t.id } }];
  const canCu = c.truongHop === "K10" ? k.canCuK10 : c.diem8 === "b" ? k.canCuK8b : k.canCuK8;
  if (!c.giaHienTrang.trim() || !laSoMay(c.giaHienTrang)) return [{ nhom: "B.I", kq: { dong: thieu("B14", ndDat, "Chưa nhập giá đất theo loại đất hiện trạng (bảng giá, nghìn đ/m²)", cvb), cot: "HT_DAT", thuaId: t.id } }];
  const out: { nhom: "B.I" | "B.IV"; kq: DongKetQua }[] = [];
  const dt = lamTronDienTich(t.dienTichThuHoi || "0");
  const hmDa = hanMucNNDuAn(duAn, t.loaiDat);
  const hanStr = c.hanMuc?.trim() || hmDa?.m2 || "";
  const canCuHan = c.hanMuc?.trim() ? c.canCuHanMuc?.trim() || "chưa ghi căn cứ" : hmDa?.canCu || "";
  const han = hanStr && laSoMay(hanStr) ? D(hanStr) : null;
  const giaHT = D(c.giaHienTrang);
  const giaGcn = t.gia ? D(t.gia.giaNghinDong) : null;
  const hs = duAn.heSoGiaDat && !D(duAn.heSoGiaDat.heSo).eq(1) ? D(duAn.heSoGiaDat.heSo) : null;
  // Phần đất
  const canHanDat = c.truongHop !== "K10";
  if (canHanDat && !han) out.push({ nhom: "B.I", kq: { dong: thieu("B14", ndDat, "Chưa có hạn mức công nhận quyền sử dụng đất NN cùng loại (nhập ở thửa hoặc hạn mức của dự án)", cvb), cot: "HT_DAT", thuaId: t.id } });
  else if (c.truongHop !== "K8_RPH_RDD" && !giaGcn) out.push({ nhom: "B.I", kq: { dong: thieu("B14", ndDat, "Chưa chọn giá đất theo loại đất ghi trên GCN cho thửa", cvb), cot: "HT_DAT", thuaId: t.id } });
  else {
    const dtTinh = canHanDat && han && dt.gt(han) ? han : dt;
    const donGia = c.truongHop === "K8_RPH_RDD" ? giaHT : giaHT.minus(giaGcn!);
    const canhBao: string[] = [];
    if (donGia.lte(0)) canhBao.push("Giá đất hiện trạng không cao hơn giá theo GCN — không có chênh lệch");
    if (canHanDat && han && dt.gt(han)) canhBao.push(`DT thu hồi vượt hạn mức: phần ${dinhDang(dt.minus(han), 2)} m² không tính hỗ trợ`);
    // Hệ số điều chỉnh giá đất của dự án: linh động — người dùng chọn áp dụng hay không, ghi lý do (QD-30).
    const chonHs = hs && c.heSo?.lyDo.trim() ? c.heSo : undefined;
    const nhanHs = hs && (chonHs ? chonHs.apDung : true) ? hs : null;
    if (hs && !chonHs) canhBao.push(`Chưa chọn áp dụng hệ số điều chỉnh giá đất của dự án (${hs.toString()}) cho khoản hỗ trợ này — đang tạm nhân hệ số; chọn và ghi lý do ở thẻ Thửa đất`);
    const gia = (donGia.gt(0) ? donGia : D(0)).mul(1000).mul(nhanHs ?? 1);
    out.push({
      nhom: "B.I",
      kq: {
        dong: dong({
          ma: "B14",
          noiDung: ndDat,
          thamSo: {
            "Trường hợp": `${TEN_CHENH_LECH[c.truongHop]}${c.truongHop !== "K10" ? ` (điểm ${c.diem8 ?? "a"})` : ""}`,
            "Giá đất hiện trạng": `${dinhDang(giaHT.mul(1000))} đ/m² (${c.nguonGia || "chưa ghi nguồn"})`,
            ...(c.truongHop !== "K8_RPH_RDD" ? { "Giá đất theo GCN": `${dinhDang(giaGcn!.mul(1000))} đ/m² (${t.gia!.nguon})` } : {}),
            "DT thu hồi": `${dinhDang(dt, 2)} m²`,
            ...(canHanDat ? { "Hạn mức công nhận": `${dinhDang(han!, 2)} m² (${canCuHan})`, "DT tính hỗ trợ": `${dinhDang(dtTinh, 2)} m²` } : {}),
            ...(hs ? { "Hệ số điều chỉnh của dự án": chonHs ? (chonHs.apDung ? `× ${hs.toString()} (người dùng chọn áp dụng)` : `không nhân ${hs.toString()} (người dùng chọn)`) : `× ${hs.toString()} (chưa chọn)` } : {}),
          },
          congThuc: (c.truongHop === "K8_RPH_RDD" ? "Giá đất hiện trạng × DT (≤ hạn mức)" : `(Giá hiện trạng − giá theo GCN) × DT${canHanDat ? " (≤ hạn mức)" : ""}`) + (nhanHs ? " × Hệ số điều chỉnh" : ""),
          thanhTien: gia.mul(dtTinh),
          trangThai: hs && !chonHs ? "CAN_XAC_NHAN" : "TAM_TINH",
          luaChon: chonHs ? [{ ma: "QD-30", giaTri: chonHs.apDung ? "Nhân hệ số điều chỉnh giá đất của dự án" : "Không nhân hệ số điều chỉnh giá đất của dự án", lyDo: chonHs.lyDo.trim() }] : [],
          canCu: [...canCu, { vanBan: vanBanGiaDat(c.nguonGia || ""), viTri: viTriGiaDat(c.nguonGia || "") }],
          canhBao: [...canhBao, `Điều kiện: ${c.truongHop === "K10" ? "chuyển mục đích không phải xin phép nhưng chưa đăng ký biến động, chưa bị lập biên bản xử lý vi phạm" : c.diem8 === "b" ? "sử dụng ổn định vào sản xuất NN sau khi cấp GCN đất lâm nghiệp và trước 01/7/2004, không có biên bản xử lý vi phạm, thửa không nằm trong quy hoạch 03 loại rừng" : "sử dụng ổn định vào sản xuất NN trước thời điểm cấp GCN và quy hoạch 03 loại rừng"} — cán bộ xác nhận`],
        }),
        bieu: [{ dvt: "m²", kl: dtTinh, heSo: nhanHs, donGia: donGia.gt(0) ? donGia.mul(1000) : D(0) }],
        cot: "HT_DAT",
        thuaId: t.id,
      },
    });
  }
  // Phần chuyển đổi nghề
  if (ho.hoTro.chuyenDoiNghe && ho.loai !== "TO_CHUC") {
    const ndCdn = `Hỗ trợ chuyển đổi nghề theo chênh lệch giá đất – ${ten}`;
    let d: DongTinh;
    if (!giaGcn) d = thieu("B14.CĐN", ndCdn, "Chưa chọn giá đất theo loại đất ghi trên GCN cho thửa", cvb);
    else if (!han) d = thieu("B14.CĐN", ndCdn, "Chưa có hạn mức công nhận quyền sử dụng đất NN cùng loại", cvb);
    else if (giaHT.lte(giaGcn)) d = dong({ ma: "B14.CĐN", noiDung: ndCdn, congThuc: "Chênh lệch giá ≤ 0", thanhTien: D(0), canCu, canhBao: ["Giá đất NN hiện trạng không cao hơn giá theo GCN — không có chênh lệch"] });
    else {
      const x = chuyenDoiNghe(cs, { xa: duAn.xa, loaiDat: ten, dienTichThuHoiM2: t.dienTichThuHoi, hanMucM2: han.toString(), canCuHanMuc: canCuHan, giaDatNNNghinDong: giaHT.minus(giaGcn).toString(), thon: t.thonBan, hanMucDaDungM2: daDungCdn, phanBo });
      d = { ...x, ma: "B14.CĐN", noiDung: ndCdn, thamSo: { ...x.thamSo, "Giá đất NN cùng loại (hiện trạng)": `${dinhDang(giaHT.mul(1000))} đ/m²`, "Giá theo GCN": `${dinhDang(giaGcn.mul(1000))} đ/m²` }, congThuc: `${x.congThuc} (giá = chênh lệch hiện trạng − GCN)`, canCu: [...canCu, ...x.canCu] };
    }
    out.push({ nhom: "B.IV", kq: { dong: d, cot: "HT_CDN", thuaId: t.id } });
  }
  return out;
}
