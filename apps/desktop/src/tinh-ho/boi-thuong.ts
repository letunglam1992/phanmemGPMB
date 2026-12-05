/** K-4: tách từ tinh-ho.ts — nhóm "boi-thuong". */
import { lamTronDienTich, boiThuongDat, cayTrong, cayTrongXenCanh, D, dinhDang, dong, giaTriXayMoi, nhaCongTrinhThietHaiThucTe, hoTroTheoMocXayDung, hoTroNhaHanhLang, type BoChinhSach, type DongCayXen, type DongTinh } from "@gpmb/core";
import type Decimal from "decimal.js";
import { type DuAn, type TaiSan, type Thua } from "../mo-hinh";
import { laSoMay } from "../so";
import { tenDayDu } from "../van-ban/loai-dat";
import { vanBanGiaDat, viTriGiaDat } from "../nguon-gia";
import { type DongBieu, type DongKetQua, nhanThua, soLuong, thieu } from "./chung";
import { hanMucNNDuAn } from "./khong-giay-to";

export function dongDat(duAn: DuAn, t: Thua): DongTinh {
  if (!t.gia) return thieu("B01", `Bồi thường về đất – ${tenDayDu(t.loaiDat)} – ${nhanThua(t)}`, "Chưa chọn giá đất từ bảng giá", "NQ 152/2025/NQ-HĐND");
  const hs = duAn.heSoGiaDat && !D(duAn.heSoGiaDat.heSo).eq(1) ? { heSo: duAn.heSoGiaDat.heSo, vanBan: duAn.heSoGiaDat.vanBan } : undefined;
  const d = boiThuongDat({
    loaiDat: `${tenDayDu(t.loaiDat)} – ${nhanThua(t)}`,
    dienTichM2: t.dienTichThuHoi || "0",
    giaBangGiaNghinDong: t.gia.giaNghinDong,
    nguonGia: t.gia.nguon,
    heSoDuAn: hs,
    canCu: [{ vanBan: vanBanGiaDat(t.gia.nguon), viTri: viTriGiaDat(t.gia.nguon) }, { vanBan: "Quyết định nghiệp vụ QD-02", viTri: "docs/06" }],
  });
  return d;
}

/**
 * B13 – thửa nguồn gốc nông, lâm trường (k9 Đ6 QĐ 14/2026). Trả về khoản hỗ trợ về đất theo trường hợp cán bộ chọn;
 * null khi thửa không thuộc B13 (tính như thường).
 */
export function nongLamTruong(cs: BoChinhSach, duAn: DuAn, t: Thua): { ma: string; dat: DongTinh; bieu?: DongBieu[]; cayHoTro: boolean; canCu: DongTinh["canCu"] } | null {
  if (!t.nongLamTruong) return null;
  const ma = t.nongLamTruong.truongHop;
  const nd = `${tenDayDu(t.loaiDat)} – ${nhanThua(t)}`;
  const th = cs.nongLamTruong?.truongHop[ma];
  if (!th) {
    return { ma, dat: thieu("B13", `Hỗ trợ về đất nguồn gốc nông, lâm trường – ${nd}`, `Bộ chính sách ${cs.ma} không có quy định trường hợp ${ma}`, "QĐ 14/2026/QĐ-UBND"), cayHoTro: false, canCu: [] };
  }
  const canCu = th.canCu;
  const cayHoTro = th.cayTrong === "HO_TRO_100";
  const canhBaoHoSo = t.nongLamTruong.hoSo.trim() ? [] : ["Chưa ghi hồ sơ xác nhận nguồn gốc đất (hợp đồng giao khoán, xác nhận của công ty, quyết định thu hồi…) — VM-37"];
  const noiDung = `${th.tenKhoanDat} – ${nd}`;
  if (!th.datLan) {
    return {
      ma, cayHoTro, canCu,
      dat: dong({ ma: "B13", noiDung, congThuc: "Chưa tính tự động: đất ở trong hạn mức theo giá đất ở, phần còn lại theo giá đất NN, khấu trừ nghĩa vụ tài chính", thanhTien: null, canCu, trangThai: "CAN_XAC_NHAN", canhBao: ["Trường hợp " + ma + ": cán bộ tính và nhập khoản hỗ trợ ở thẻ Kiểm đếm (tài sản khác, phần Hỗ trợ) kèm căn cứ", ...canhBaoHoSo] }),
    };
  }
  if (!t.gia) return { ma, cayHoTro, canCu, dat: thieu("B13", noiDung, "Chưa chọn giá đất nông nghiệp từ bảng giá", "NQ 152/2025/NQ-HĐND") };
  const hmB13 = hanMucNNDuAn(duAn, t.loaiDat);
  if (!hmB13 || !laSoMay(hmB13.m2)) return { ma, cayHoTro, canCu, dat: thieu("B13", noiDung, "Chưa nhập hạn mức đất nông nghiệp của dự án cho loại đất này — diện tích tính hỗ trợ không vượt hạn mức công nhận cùng loại") };
  const dt = lamTronDienTich(t.dienTichThuHoi || "0");
  const han = D(hmB13.m2);
  const dtTinh = dt.lt(han) ? dt : han;
  const gia = D(t.gia.giaNghinDong).mul(1000);
  const lan = D(th.datLan);
  const dat = dong({
    ma: "B13",
    noiDung,
    thamSo: {
      "Trường hợp": `${ma} — ${th.ten}`,
      "DT thu hồi": `${dinhDang(dt, 2)} m²`,
      "Hạn mức công nhận đất NN cùng loại": `${dinhDang(han, 2)} m² (${hmB13.canCu || "chưa ghi căn cứ"})`,
      "DT tính hỗ trợ": `${dinhDang(dtTinh, 2)} m²`,
      "Giá đất NN theo bảng giá": `${dinhDang(gia)} đ/m² (${t.gia.nguon})`,
      "Số lần giá đất": dinhDang(lan, 2),
      "Hồ sơ nguồn gốc": t.nongLamTruong.hoSo || "chưa ghi",
    },
    congThuc: "DT tính hỗ trợ (≤ hạn mức) × Giá đất NN theo bảng giá × Số lần",
    thanhTien: dtTinh.mul(gia).mul(lan),
    canCu: [...canCu, { vanBan: vanBanGiaDat(t.gia.nguon), viTri: viTriGiaDat(t.gia.nguon) }],
    trangThai: canhBaoHoSo.length ? "CAN_XAC_NHAN" : "TAM_TINH",
    canhBao: [...canhBaoHoSo, ...(dt.gt(han) ? [`DT thu hồi vượt hạn mức: phần ${dinhDang(dt.minus(han), 2)} m² không tính hỗ trợ`] : []), ...(duAn.heSoGiaDat && !D(duAn.heSoGiaDat.heSo).eq(1) ? ["Văn bản quy định theo bảng giá đất: không nhân hệ số điều chỉnh giá đất của dự án"] : [])],
  });
  return { ma, cayHoTro, canCu, dat, bieu: [{ dvt: "m²", kl: dtTinh, heSo: lan, donGia: gia }] };
}

/** Khoản 3 Điều 6 QĐ 14/2026: bảng mốc theo trường hợp. */
const MA_K3 = { "3.1": "A08", "3.2": "A09", "3.3": "A10" } as const;
export const TEN_K3: Record<"3.1" | "3.2" | "3.3", string> = {
  "3.1": "3.1 — Xây trên đất nông nghiệp đủ điều kiện bồi thường về đất nhưng không đúng mục đích",
  "3.2": "3.2 — Xây trên đất không đủ điều kiện bồi thường về đất",
  "3.3": "3.3 — Trường hợp 3.1, 3.2 có biên bản xử lý vi phạm (đình chỉ / buộc tháo dỡ)",
};
export const bangK3 = (cs: BoChinhSach, th: "3.1" | "3.2" | "3.3") => (th === "3.1" ? cs.hoTroNhaDatDuDieuKienSaiMucDich : th === "3.2" ? cs.hoTroNhaDatKhongDuDieuKien : cs.hoTroThaoDoCoViPham);

export function dongNhaCongTrinh(cs: BoChinhSach, ts: Extract<TaiSan, { loai: "NHA_CT" }>, ngayTB = ""): DongTinh {
  const kl = soLuong(ts, ts.khoiLuong, "A03");
  if (kl.loi) return kl.loi;
  const canCu = [{ vanBan: "QĐ 32/2025/QĐ-UBND", viTri: `${ts.maDonGia}${ts.canCu ? " – " + ts.canCu : ""}` }];
  const xm = giaTriXayMoi({ ten: ts.ten, khoiLuong: kl.v!, donVi: ts.donVi, donGia: ts.donGia, maDonGia: ts.maDonGia, canCu });
  if (ts.cachTinh === "MOC_K3") {
    const k3 = ts.k3;
    const nd = `Hỗ trợ nhà, công trình – ${ts.ten}`;
    if (!k3) return thieu("A09", nd, "Chưa chọn trường hợp (điểm 3.1, 3.2, 3.3 khoản 3 Điều 6 QĐ 14/2026)", "QĐ 14/2026/QĐ-UBND khoản 3 Điều 6");
    if (!k3.ngayXayDung) return thieu(MA_K3[k3.truongHop], nd, "Chưa nhập ngày (thời điểm) xây dựng", "QĐ 14/2026/QĐ-UBND khoản 3 Điều 6");
    if (!ngayTB) return thieu(MA_K3[k3.truongHop], nd, "Dự án (hoặc đợt) chưa có ngày thông báo thu hồi đất — mốc cuối của khoản 3", "QĐ 14/2026/QĐ-UBND khoản 3 Điều 6");
    const d = hoTroTheoMocXayDung(bangK3(cs, k3.truongHop), { ma: MA_K3[k3.truongHop], ten: ts.ten, giaTriTheoDonGia: xm.thanhTien!, ngayXayDung: k3.ngayXayDung, ngayThongBao: ngayTB, luaChon: k3.chonMoc });
    const them = k3.truongHop === "3.1" ? ["Điểm 3.1: nhà, công trình xây trên đất nông nghiệp — cán bộ xác nhận"] : [];
    return { ...d, thamSo: { ...xm.thamSo, "Trường hợp": TEN_K3[k3.truongHop], ...d.thamSo }, canCu: [...d.canCu, ...canCu], canhBao: [...d.canhBao, ...them] };
  }
  if (ts.cachTinh === "HANH_LANG") {
    const hl = ts.hanhLang ?? { diem: "a" as const };
    const a = hoTroNhaHanhLang(cs, { ten: ts.ten, giaTriTheoDonGia: xm.thanhTien! });
    if (hl.diem === "a") return { ...a, thamSo: { ...xm.thamSo, "Điểm": "a — đất đủ điều kiện bồi thường", ...a.thamSo }, canCu: [...a.canCu, ...canCu] };
    // Điểm b: văn bản dẫn chiếu điểm 4.2, 4.3 k4 Điều 17 PL II (đã hết hiệu lực) — người dùng chọn áp dụng mức theo k3 Điều 6 QĐ 14/2026.
    const nd = `Hỗ trợ nhà, công trình trong hành lang lưới điện (đất không đủ điều kiện) – ${ts.ten}`;
    const cc = [{ vanBan: "QĐ 106/2025/QĐ-UBND", viTri: "điểm b khoản 3 Điều 7 Phụ lục II" }];
    const tl = cs.phuLucII?.hanhLangNha;
    if (!tl) return thieu("A12", nd, `Bộ chính sách ${cs.ma} không có tham số Phụ lục II QĐ 106/2025`);
    const k3 = ts.k3;
    if (!k3 || !k3.ngayXayDung || !ngayTB) return thieu("A12", nd, "Điểm b dẫn chiếu điểm 4.2, 4.3 k4 Điều 17 PL II (đã hết hiệu lực từ 31/3/2026): chọn trường hợp, ngày xây dựng theo khoản 3 Điều 6 QĐ 14/2026 làm mức hỗ trợ (và dự án phải có ngày thông báo thu hồi đất)", "QĐ 106/2025/QĐ-UBND điểm b khoản 3 Điều 7 PL II");
    const m = hoTroTheoMocXayDung(bangK3(cs, k3.truongHop), { ma: MA_K3[k3.truongHop], ten: ts.ten, giaTriTheoDonGia: xm.thanhTien!, ngayXayDung: k3.ngayXayDung, ngayThongBao: ngayTB, luaChon: k3.chonMoc });
    const lyDo = hl.lyDo?.trim() ?? "";
    const tyLe = D(tl.tyLe);
    return {
      ...m,
      ma: "A12",
      noiDung: nd,
      thamSo: { ...xm.thamSo, "Trường hợp (k3 Đ6 QĐ 14/2026)": TEN_K3[k3.truongHop], ...m.thamSo, "Tỷ lệ Điều 7": `${dinhDang(tyLe.mul(100))}%` },
      congThuc: `(${m.congThuc}) × ${dinhDang(tyLe.mul(100))}%`,
      thanhTien: m.thanhTien ? m.thanhTien.mul(tyLe) : null,
      canCu: [...cc, ...m.canCu, ...canCu],
      trangThai: !lyDo && m.trangThai === "TAM_TINH" ? "CAN_XAC_NHAN" : m.trangThai,
      luaChon: lyDo ? [...m.luaChon, { ma: "Đ7.3b", giaTri: "Mức hỗ trợ theo khoản 3 Điều 6 QĐ 14/2026 thay điểm 4.2, 4.3 k4 Điều 17 PL II", lyDo }] : m.luaChon,
      canhBao: [...m.canhBao, ...(lyDo ? [] : ["Chưa ghi lý do áp dụng mức khoản 3 Điều 6 QĐ 14/2026 thay cho điểm 4.2, 4.3 k4 Điều 17 PL II đã hết hiệu lực"])],
    };
  }
  if (ts.cachTinh === "HE_SO") {
    const hs = D(ts.heSo || "1");
    return dong({
      ma: ts.phan === "BOI_THUONG" ? "A03" : "A11",
      noiDung: `${ts.phan === "BOI_THUONG" ? "Bồi thường" : "Hỗ trợ"} – ${ts.ten}`,
      thamSo: { ...xm.thamSo, "Hệ số / mức hỗ trợ": dinhDang(hs, 2) },
      congThuc: "Khối lượng × Hệ số × Đơn giá",
      thanhTien: xm.thanhTien!.mul(hs),
      canCu,
    });
  }
  if (!ts.T || !ts.T1) {
    return dong({
      ...xm,
      ma: "A03",
      noiDung: `Bồi thường nhà, công trình – ${ts.ten}`,
      thanhTien: null,
      trangThai: "CAN_XAC_NHAN",
      canhBao: ["Chưa nhập thời gian khấu hao T / thời gian đã sử dụng T1 (QD-11)"],
    });
  }
  const d = nhaCongTrinhThietHaiThucTe(cs, { ten: ts.ten, G1: xm.thanhTien!, T: ts.T, T1: ts.T1, canCuKhauHao: ts.canCuKhauHao || "chưa ghi căn cứ" });
  return { ...d, thamSo: { ...xm.thamSo, ...d.thamSo }, canCu: [...canCu, ...d.canCu] };
}

export function dongCayThua(cs: BoChinhSach, t: Thua, cay: Extract<TaiSan, { loai: "CAY" }>[]): DongKetQua[] {
  const out: DongKetQua[] = [];
  const theoMatDo: { ts: (typeof cay)[number]; dong: DongCayXen }[] = [];
  const khongMatDo: { ts: (typeof cay)[number]; sl: Decimal }[] = [];
  for (const c of cay) {
    const sl = soLuong(c, c.soLuong, "A14");
    if (sl.loi) {
      out.push({ dong: sl.loi, cot: "BT_CAY", thuaId: t.id, taiSanId: c.id });
      continue;
    }
    const donViCay = c.donVi !== "m²" && c.donVi !== "m";
    if (donViCay && c.matDoHa) {
      theoMatDo.push({ ts: c, dong: { ten: c.ten, maDonGia: c.maDonGia, donVi: c.donVi, donGia: c.donGia, soLuong: sl.v!, matDoHa: c.matDoHa } });
    } else khongMatDo.push({ ts: c, sl: sl.v! });
  }
  // VM-35: thửa đã có cây tính theo quỹ mật độ (trồng xen) → dòng không có mật độ phải được cán bộ chọn cách tính.
  const xen = theoMatDo.length > 0;
  const chon = t.cayXen?.khongMatDo;
  const lyDo = t.cayXen?.lyDoKhongMatDo?.trim() ?? "";
  for (const { ts: c, sl } of khongMatDo) {
    const d0 = cayTrong(cs, { ten: c.ten, maDonGia: c.maDonGia, donVi: (c.donVi as "cây" | "m²" | "trụ" | "m") ?? "cây", donGia: c.donGia, soLuong: sl });
    const kl = c.donVi === "m²" ? sl.toDecimalPlaces(2) : sl;
    if (!xen) {
      out.push({ dong: d0, bieu: [{ dvt: c.donVi, kl, heSo: D(1), donGia: D(c.donGia) }], cot: "BT_CAY", thuaId: t.id, taiSanId: c.id });
      continue;
    }
    const tyLeTu = chon === "TU_NHAP" && laSoMay(t.cayXen?.tyLeKhongMatDo ?? "") && D(t.cayXen!.tyLeKhongMatDo!).gte(0) && D(t.cayXen!.tyLeKhongMatDo!).lte(100) ? D(t.cayXen!.tyLeKhongMatDo!) : null;
    const heSo = chon === "TINH_30" ? D(cs.cayTrong.tyLePhanVuot) : chon === "TU_NHAP" ? (tyLeTu ? tyLeTu.div(100) : D(1)) : D(1);
    const daChon = !!chon && !!lyDo && (chon !== "TU_NHAP" || !!tyLeTu);
    const d: DongTinh = {
      ...d0,
      thanhTien: d0.thanhTien ? d0.thanhTien.mul(heSo) : d0.thanhTien,
      congThuc: chon === "TINH_30" || (chon === "TU_NHAP" && tyLeTu) ? `${d0.congThuc} × ${heSo.mul(100).toString()}%` : d0.congThuc,
      trangThai: daChon ? d0.trangThai : "CAN_XAC_NHAN",
      luaChon: daChon ? [...d0.luaChon, { ma: "VM-35", giaTri: chon === "TINH_30" ? "Tính 30% như số cây còn lại (k4 Đ5 PL VIII)" : chon === "TU_NHAP" ? `Tỷ lệ người dùng tự điền: ${heSo.mul(100).toString()}%` : "Tính 100% đơn giá", lyDo }] : d0.luaChon,
      canhBao: [
        ...d0.canhBao,
        ...(daChon
          ? []
          : [
              chon === "TU_NHAP" && !tyLeTu
                ? "Chọn tự điền tỷ lệ nhưng chưa nhập tỷ lệ hợp lệ (0–100%) cho cây không có mật độ trên thửa trồng xen (VM-35)"
                : chon
                ? "Đã chọn cách tính cây không có mật độ trên thửa trồng xen nhưng chưa ghi lý do (VM-35)"
                : "Thửa có cây trồng xen tính theo quỹ mật độ; dòng này không có mật độ quy định — chọn tính 100%, 30% hoặc tự điền tỷ lệ ở thẻ Thửa đất (VM-35)",
            ]),
      ],
    };
    out.push({ dong: d, bieu: [{ ...(chon === "TINH_30" || (chon === "TU_NHAP" && tyLeTu) ? { ghiChu: "Trồng xen, không có mật độ quy định" } : {}), dvt: c.donVi, kl, heSo, donGia: D(c.donGia) }], cot: "BT_CAY", thuaId: t.id, taiSanId: c.id });
  }
  if (theoMatDo.length) {
    const tuy = t.cayXen;
    const ds = theoMatDo.map((x) => x.dong);
    const kq = cayTrongXenCanh(cs, {
      dienTichM2: t.dienTichThuHoi || "0",
      dienTichTruM2: tuy?.dienTichTru || 0,
      lyDoTru: tuy?.lyDoTru,
      cachXep: tuy?.cachXep,
      thuTuChuSoHuu: ds,
      cay: ds,
    });
    kq.dong.forEach((d, i) => {
      const pc = kq.phanChia[i];
      const x = theoMatDo[i]!;
      const bieu = pc
        ? [
            ...(pc.du.gt(0) || pc.vuot.isZero() ? [{ dvt: x.dong.donVi, kl: pc.du, heSo: D(1), donGia: D(x.dong.donGia) }] : []),
            ...(pc.vuot.gt(0) ? [{ ghiChu: "Vượt mật độ quy định", dvt: x.dong.donVi, kl: pc.vuot, heSo: D(cs.cayTrong.tyLePhanVuot), donGia: D(x.dong.donGia) }] : []),
          ]
        : undefined;
      out.push({ dong: d, bieu, cot: "BT_CAY", thuaId: t.id, taiSanId: x.ts.id });
    });
  }
  return out;
}
