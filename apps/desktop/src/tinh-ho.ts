/**
 * Điều phối tính toán cho một hộ/đối tượng: gọi các hàm của lõi (@gpmb/core) theo dữ liệu hồ sơ,
 * nhóm kết quả theo cấu trúc biểu áp giá (A. Bồi thường, B. Hỗ trợ) và theo thửa.
 * Không chứa quy tắc pháp lý riêng — mọi mức, hệ số lấy từ bộ chính sách.
 */
import { datTheoPhanLop, chuyenDoiNghe, hanMucConLaiCdn, D, diDoiVatNuoi, dinhDang, dong, moMa, onDinhDoiSong, tamCu, nhomDatNN, tongHo, type BoChinhSach, type DongTinh } from "@gpmb/core";
import type Decimal from "decimal.js";
import { thuTinh } from "./bieu-thuc";
import { type DuAn, type Ho, type TaiSan } from "./mo-hinh";
import { laSoMay, truongLoi, truongSoDuAn, truongSoHo } from "./so";
import { boCuaHo, duAnCuaHo } from "./dot-thu-hoi";
import { BO_CHINH_SACH } from "./du-lieu";
import { tenDayDu } from "./van-ban/loai-dat";
import { type CotTongHop, type DongBieu, type DongKetQua, type KetQuaHo, type NhomKetQua, TEN_COT, laDatNN, nhanThua, nhomPhanLop, soLuong, thieu } from "./tinh-ho/chung";
import { TEN_TRUONG_HOP_ON_DINH, dongChenhLech, dongChiPhiDauTu, dongHanhLang, dongHoTroKhac, dongSuaChua, dongTaiDinhCu, khauOnDinh, phanBoHanMucCdn, tienBoiThuongDatO } from "./tinh-ho/ho-tro";
import { dongCayThua, dongDat, dongNhaCongTrinh, nongLamTruong } from "./tinh-ho/boi-thuong";
import { dongKhongGiayTo, hanMucNNDuAn, moTaLamTron } from "./tinh-ho/khong-giay-to";
export * from "./tinh-ho/chung";
export * from "./tinh-ho/boi-thuong";
export * from "./tinh-ho/ho-tro";
export * from "./tinh-ho/khong-giay-to";

/**
 * Tính một hộ. Không bao giờ ném lỗi (P0-1): giá trị số không đọc được (vd. "9222,1" từ dữ liệu cũ) → dòng
 * "Thiếu căn cứ" nêu đúng trường, giá trị; phần còn lại tính trên bản sao đã bỏ giá trị lỗi. Tổng không được chốt
 * khi còn dòng này (tongHo: duocChot = false). Lỗi bất ngờ trong khi tính cũng trả về dòng "Thiếu căn cứ".
 */
/**
 * Bộ nhớ đệm kết quả tính (P1-1): hồ sơ, dự án, bộ chính sách là dữ liệu bất biến trong giao diện (mỗi lần sửa tạo đối
 * tượng mới) nên kết quả được ghi nhớ theo bộ ba tham chiếu; đối tượng cũ bị thu hồi thì mục đệm tự mất (WeakMap).
 * Nơi sửa trực tiếp đối tượng rồi tính lại (không tạo đối tượng mới) phải dùng `tinhHoMoi`.
 */
const DEM = new WeakMap<Ho, WeakMap<DuAn, WeakMap<BoChinhSach, KetQuaHo>>>();
export function tinhHo(cs: BoChinhSach, duAn: DuAn, ho: Ho): KetQuaHo {
  let a = DEM.get(ho);
  if (!a) DEM.set(ho, (a = new WeakMap()));
  let b = a.get(duAn);
  if (!b) a.set(duAn, (b = new WeakMap()));
  let k = b.get(cs);
  if (!k) b.set(cs, (k = tinhHoMoi(cs, duAn, ho)));
  return k;
}

/** 1.0.7 — Đã có kết quả trong bộ nhớ đệm chưa (để tính nền phần còn thiếu, tinh-nen.ts). */
export const daTinh = (cs: BoChinhSach, duAn: DuAn, ho: Ho): boolean => !!DEM.get(ho)?.get(duAn)?.has(cs);

/** Tính không qua bộ nhớ đệm. */
export function tinhHoMoi(cs0: BoChinhSach, duAn0: DuAn, ho: Ho): KetQuaHo {
  // 1.0.11: hộ / đợt có bộ chính sách riêng (chuyen-bo.ts) → tính theo bộ đó; máy chưa có bộ đó thì giữ bộ được truyền vào
  const khoa = boCuaHo(duAn0, ho);
  const rieng = khoa !== duAn0.boChinhSach ? BO_CHINH_SACH[khoa] : undefined;
  const cs = rieng ?? cs0;
  const duAn = rieng ? { ...duAn0, boChinhSach: khoa } : duAn0;
  const loiHo = truongLoi(truongSoHo(ho));
  const loiDa = truongLoi(truongSoDuAn(duAn));
  let hoTinh = ho, daTinh = duAn;
  if (loiHo.length) {
    hoTinh = structuredClone(ho);
    for (const x of truongLoi(truongSoHo(hoTinh))) x.dat("");
  }
  if (loiDa.length) {
    daTinh = structuredClone(duAn);
    for (const x of truongLoi(truongSoDuAn(daTinh))) x.dat("");
  }
  const dongLoi: DongKetQua[] = [...loiDa, ...loiHo].map((x) => ({
    dong: thieu("DL", x.nhan, `Giá trị không hợp lệ: "${x.gt}" — nhập lại số (dấu chấm phân cách nghìn, dấu phẩy thập phân)`),
    cot: "HT_KHAC",
  }));
  let kq: KetQuaHo;
  try {
    kq = tinhHoGoc(cs, daTinh, hoTinh);
  } catch (e) {
    kq = tinhHoGoc(cs, daTinh, { ...hoTinh, thua: [], taiSan: [], hoTro: { chuyenDoiNghe: false }, khauTru: "" });
    dongLoi.push({ dong: thieu("DL", "Lỗi khi tính hồ sơ", `Không tính được: ${(e as Error).message} — kiểm tra số liệu vừa nhập`), cot: "HT_KHAC" });
  }
  if (!dongLoi.length) return kq;
  const tatCa = [...dongLoi, ...kq.tatCa];
  const lt = duAn.lamTron?.lyDo?.trim() ? duAn.lamTron : null;
  const csTong: BoChinhSach = lt ? { ...cs, lamTron: { ...cs.lamTron, cach: lt.cach } } : cs;
  const tong = tongHo(csTong, tatCa.map((x) => x.dong));
  return { ...kq, nhom: [{ ma: "DL", ten: "Dữ liệu nhập chưa hợp lệ", dong: dongLoi }, ...kq.nhom], tatCa, tong, conLai: tong.tongLamTron.minus(kq.khauTru) };
}

function tinhHoGoc(cs: BoChinhSach, duAn: DuAn, ho: Ho): KetQuaHo {
  const nhom: NhomKetQua[] = [
    { ma: "A.I", ten: "Bồi thường về đất", dong: [] },
    { ma: "A.II", ten: "Bồi thường nhà, công trình, vật kiến trúc", dong: [] },
    { ma: "A.III", ten: "Bồi thường cây trồng, vật nuôi", dong: [] },
    { ma: "B.I", ten: "Hỗ trợ về đất", dong: [] },
    { ma: "B.II", ten: "Hỗ trợ tài sản, vật kiến trúc", dong: [] },
    { ma: "B.III", ten: "Hỗ trợ cây trồng", dong: [] },
    { ma: "B.IV", ten: "Hỗ trợ đào tạo, chuyển đổi nghề và tìm kiếm việc làm", dong: [] },
    { ma: "B.V", ten: "Hỗ trợ ổn định đời sống, tạm cư, di dời", dong: [] },
    { ma: "B.VI", ten: "Hỗ trợ tái định cư", dong: [] },
    { ma: "B.VII", ten: "Hỗ trợ khác (Điều 6 QĐ 14/2026; Phụ lục II QĐ 106/2025)", dong: [] },
  ];
  const n = (ma: string) => nhom.find((x) => x.ma === ma)!;
  // 1.3.6 (QD-49): hạn mức hỗ trợ chuyển đổi nghề cộng dồn theo hộ, riêng từng nhóm loại đất (khoản 1 Điều 7 PL I QĐ 106/2025);
  // K-1 (QD-52, người dùng quyết định 28/11/2026): nhóm vượt hạn mức thì phân bổ hạn mức theo tỷ lệ diện tích (phanBoHanMucCdn),
  // không phụ thuộc thứ tự thửa; nhóm chưa vượt thì mỗi thửa tính đủ diện tích.
  const hmCdnDaDung = new Map<string, Decimal>();
  const phanBoCdn = phanBoHanMucCdn(duAn, ho);

  for (const t of ho.thua) {
    const khoaCdn = nhomDatNN(t.loaiDat) ?? "KHAC";
    const daDungCdn = hmCdnDaDung.get(khoaCdn) ?? D(0);
    const b13 = nongLamTruong(cs, duAn, t);
    if (b13 && D(t.dienTichThuHoi || "0").gt(0)) {
      n("B.I").dong.push({ dong: b13.dat, bieu: b13.bieu, cot: "HT_DAT", thuaId: t.id });
    } else if (t.khongGiayTo && D(t.dienTichThuHoi || "0").gt(0)) {
      for (const x of dongKhongGiayTo(cs, duAn, t)) n(x.nhom).dong.push(x.kq);
    } else if (D(t.dienTichThuHoi || "0").gt(0)) {
      const hs = duAn.heSoGiaDat && !D(duAn.heSoGiaDat.heSo).eq(1) ? { heSo: duAn.heSoGiaDat.heSo, vanBan: duAn.heSoGiaDat.vanBan } : undefined;
      if (t.phanLop && t.phanLop.lop.length) {
        const pl = t.phanLop;
        const kq = datTheoPhanLop(cs, {
          loaiDat: `${tenDayDu(t.loaiDat)} – ${nhanThua(t)}`,
          nhom: nhomPhanLop(pl.tuyen.bang),
          nguonTuyen: `Bảng ${pl.tuyen.bang}, ${pl.tuyen.xa}, STT ${pl.tuyen.stt} (${pl.tuyen.tuyen})`,
          dienTichThuHoiM2: t.dienTichThuHoi,
          heSoDuAn: hs,
          lop: pl.lop.map((l) => ({
            lop: l.lop,
            viTri: l.viTri,
            giaViTriNghinDong: pl.tuyen.vt[l.viTri - 1] ?? 0,
            dienTichM2: l.dienTich || "0",
            giaTuyChinhNghinDong: l.giaTuyChinh,
            lyDo: l.lyDo,
          })),
        });
        const bieu = kq.chiTiet.map((x) => ({
          ghiChu: `Lớp ${x.lop}, VT${x.viTri}`,
          dvt: "m²",
          kl: x.dienTich,
          heSo: x.giaViTri.isZero() ? null : x.giaApDung.div(x.giaViTri).mul(hs ? D(hs.heSo) : 1),
          donGia: x.giaViTri,
        }));
        n("A.I").dong.push({ dong: kq.dong, bieu, cot: "BT_DAT", thuaId: t.id });
      } else {
        const d = dongDat(duAn, t);
        const bieu = t.gia && d.thanhTien ? [{ dvt: "m²", kl: D(t.dienTichThuHoi).toDecimalPlaces(2), heSo: hs ? D(hs.heSo) : D(1), donGia: D(t.gia.giaNghinDong).mul(1000) }] : undefined;
        n("A.I").dong.push({ dong: d, bieu, cot: "BT_DAT", thuaId: t.id });
      }
    }
    if (t.chiPhiDauTu) n("A.I").dong.push({ dong: dongChiPhiDauTu(cs, ho, t), cot: "BT_DAT", thuaId: t.id });
    if (t.hanhLang) n("A.I").dong.push({ dong: dongHanhLang(cs, duAn, t), cot: "BT_DAT", thuaId: t.id });
    if (t.chenhLech && D(t.dienTichThuHoi || "0").gt(0)) for (const x of dongChenhLech(cs, duAn, ho, t, daDungCdn, phanBoCdn.get(t.id))) n(x.nhom).dong.push(x.kq);
    const tsThua = ho.taiSan.filter((x) => x.thuaId === t.id);
    for (const ts of tsThua) {
      if (ts.khongBtHt) {
        // Tài sản không được bồi thường, hỗ trợ: giữ dòng trong bảng tính (thành tiền 0) kèm lý do, căn cứ do cán bộ ghi
        const lyDo = ts.khongBtHt.lyDo.trim(), cc = ts.khongBtHt.canCu.trim();
        const kl = ts.loai === "CAY" ? ts.soLuong : ts.loai === "SUA_CHUA" ? "" : "khoiLuong" in ts ? ts.khoiLuong : "";
        const dvt = ts.loai === "CAY" || ts.loai === "NHA_CT" || ts.loai === "KHAC" ? ts.donVi : "";
        const d = dong({
          ma: "A00",
          noiDung: `Không bồi thường, hỗ trợ – ${ts.ten}`,
          thamSo: { ...(kl ? { "Khối lượng / số lượng": `${kl.replace(/^=/, "")} ${dvt}`.trim() } : {}), "Lý do": lyDo || "(chưa ghi)" },
          congThuc: "Không bồi thường, hỗ trợ",
          thanhTien: D(0),
          canCu: [{ vanBan: cc || "Chưa ghi căn cứ", viTri: "" }],
          trangThai: lyDo && cc ? "TAM_TINH" : "CAN_XAC_NHAN",
          canhBao: lyDo && cc ? [] : ["Tài sản không bồi thường, hỗ trợ: ghi lý do và căn cứ (vd. tạo lập vi phạm, tạo lập sau thông báo thu hồi đất)"],
        });
        if (ts.loai === "CAY") n("B.III").dong.push({ dong: d, cot: "HT_CAY", thuaId: t.id, taiSanId: ts.id });
        else n("B.II").dong.push({ dong: d, cot: "HT_TAI_SAN", thuaId: t.id, taiSanId: ts.id });
        continue;
      }
      if (ts.loai === "NHA_CT") {
        const d = dongNhaCongTrinh(cs, ts, duAnCuaHo(duAn, ho).ngayThongBao);
        const kl = thuTinh(ts.khoiLuong).giaTri;
        const bieu = kl && d.thanhTien
          ? [{ dvt: ts.donVi, kl: kl.toDecimalPlaces(2), heSo: ts.cachTinh === "HE_SO" ? D(ts.heSo || "1") : null, donGia: D(ts.donGia || "0"), ghiChu: ts.cachTinh === "THIET_HAI_THUC_TE" ? "Thiệt hại thực tế (T, T1)" : undefined }]
          : undefined;
        const dNha = b13 && b13.ma.startsWith("9.1") ? { ...d, canhBao: [...d.canhBao, `Thửa nguồn gốc nông, lâm trường (${b13.ma}): nhà, công trình phục vụ sản xuất nông nghiệp hỗ trợ 100% mức bồi thường; không phục vụ sản xuất nông nghiệp hỗ trợ theo điểm 3.2 k3 Đ6 QĐ 14/2026 — kiểm tra lựa chọn "Bồi thường/Hỗ trợ"`] } : d;
        const laBoiThuong = ts.cachTinh === "HANH_LANG" ? ts.hanhLang?.diem !== "b" : ts.phan === "BOI_THUONG" && ts.cachTinh !== "MOC_K3";
        if (laBoiThuong) n("A.II").dong.push({ dong: dNha, bieu, cot: "BT_TAI_SAN", thuaId: t.id, taiSanId: ts.id });
        else n("B.II").dong.push({ dong: dNha, bieu, cot: "HT_TAI_SAN", thuaId: t.id, taiSanId: ts.id });
      } else if (ts.loai === "KHAC") {
        const kl = soLuong(ts, ts.khoiLuong, "A03");
        const d =
          kl.loi ??
          dong({
            ma: ts.phan === "BOI_THUONG" ? "A03" : "A11",
            noiDung: `${ts.phan === "BOI_THUONG" ? "Bồi thường" : "Hỗ trợ"} – ${ts.ten}`,
            thamSo: {
              "Khối lượng": `${dinhDang(kl.v!, 2)} ${ts.donVi}`,
              "Hệ số / mức hỗ trợ": dinhDang(D(ts.heSo || "1"), 2),
              "Đơn giá": `${dinhDang(D(ts.donGia || "0"))} đ/${ts.donVi}`,
            },
            congThuc: "Khối lượng × Hệ số × Đơn giá",
            thanhTien: kl.v!.mul(ts.heSo || "1").mul(ts.donGia || "0"),
            canCu: [{ vanBan: ts.canCu || "Chưa ghi căn cứ", viTri: "" }],
            trangThai: ts.canCu ? "TAM_TINH" : "CAN_XAC_NHAN",
            canhBao: ts.canCu ? ["Đơn giá ngoài danh mục: cán bộ kiểm tra căn cứ"] : ["Đơn giá ngoài danh mục chưa ghi căn cứ"],
          });
        const bieu = kl.v ? [{ dvt: ts.donVi, kl: kl.v, heSo: D(ts.heSo || "1"), donGia: D(ts.donGia || "0") }] : undefined;
        if (ts.phan === "BOI_THUONG") n("A.II").dong.push({ dong: d, bieu, cot: "BT_TAI_SAN", thuaId: t.id, taiSanId: ts.id });
        else n("B.II").dong.push({ dong: d, bieu, cot: "HT_TAI_SAN", thuaId: t.id, taiSanId: ts.id });
      } else if (ts.loai === "SUA_CHUA") {
        n("A.II").dong.push({ dong: dongSuaChua(ho, ts), cot: "BT_TAI_SAN", thuaId: t.id, taiSanId: ts.id });
      } else if (ts.loai === "VAT_NUOI") {
        const kl = soLuong(ts, ts.khoiLuong, "C09");
        const d = kl.loi ?? diDoiVatNuoi(cs, { loaiDuong: ts.loaiDuong, loaiVatNuoi: ts.loaiVatNuoi, khoiLuong: kl.v!, quangDuongKm: ts.quangDuongKm || "0" });
        n("B.V").dong.push({ dong: d, cot: "HT_KHAC", thuaId: t.id, taiSanId: ts.id });
      }
    }
    const cay = tsThua.filter((x): x is Extract<TaiSan, { loai: "CAY" }> => x.loai === "CAY" && !x.khongBtHt);
    if (cay.length) {
      let ds = dongCayThua(cs, t, cay);
      // VM-11 (QD-31): đơn giá đồng/ha/năm (Biểu 03 mục VIII PL VIII) nhân diện tích — khối lượng = số năm còn lại × DT (ha).
      ds = ds.map((x) => {
        const c = cay.find((y) => y.id === x.taiSanId);
        return c && /ha\/\s*năm/i.test(c.donVi) ? { ...x, dong: { ...x.dong, canhBao: [...x.dong.canhBao, "Đơn giá đồng/ha/năm: khối lượng = (tổng số năm được giao chăm sóc, bảo vệ − số năm đã chăm sóc, bảo vệ) × diện tích (ha), vd. =(10-4)*0,5 (VM-11, QD-31)"] } } : x;
      });
      const k7 = cs.hoTroKhac?.cayKhongDuDieuKien;
      if (t.cayK7 && b13) ds = ds.map((x) => ({ ...x, dong: { ...x.dong, canhBao: [...x.dong.canhBao, `Thửa có nguồn gốc nông, lâm trường (${b13.ma}) — cây trồng tính theo khoản 9, không áp dụng khoản 7 Điều 6`] } }));
      if (t.cayK7 && !b13 && k7) {
        const tyLe = D(t.cayK7 === "A" ? k7.tyLeA : k7.tyLeB);
        const cc = t.cayK7 === "A" ? k7.canCuA : k7.canCuB;
        n("B.III").dong.push(
          ...ds.map((x) => ({
            ...x,
            cot: "HT_CAY" as const,
            bieu: x.bieu?.map((b) => ({ ...b, heSo: b.heSo ? b.heSo.mul(tyLe) : tyLe })),
            dong: {
              ...x.dong,
              noiDung: x.dong.noiDung.replace(/^Cây trồng/, "Hỗ trợ cây trồng"),
              congThuc: tyLe.eq(1) ? x.dong.congThuc : `(${x.dong.congThuc}) × ${tyLe.mul(100).toString()}%`,
              thanhTien: x.dong.thanhTien ? x.dong.thanhTien.mul(tyLe) : x.dong.thanhTien,
              canCu: [...cc, ...x.dong.canCu],
              canhBao: [...x.dong.canhBao, `Khoản 7 Điều 6: ${k7.dieuKien} — cán bộ xác nhận`],
            },
          })),
        );
      } else if (t.cayK7 && !b13) {
        n("A.III").dong.push(...ds.map((x) => ({ ...x, dong: { ...x.dong, trangThai: "CAN_XAC_NHAN" as const, canhBao: [...x.dong.canhBao, `Bộ chính sách ${cs.ma} không có mức hỗ trợ cây trồng khoản 7 Điều 6 QĐ 14/2026`] } })));
      } else if (b13?.cayHoTro)
        n("B.III").dong.push(
          ...ds.map((x) => ({
            ...x,
            cot: "HT_CAY" as const,
            dong: { ...x.dong, noiDung: x.dong.noiDung.replace(/^Cây trồng/, "Hỗ trợ cây trồng"), canCu: [...b13.canCu, ...x.dong.canCu] },
          })),
        );
      else n("A.III").dong.push(...ds);
    }

    if (ho.hoTro.chuyenDoiNghe && laDatNN(t.loaiDat) && D(t.dienTichThuHoi || "0").gt(0)) {
      let d: DongTinh;
      const hmNN = hanMucNNDuAn(duAn, t.loaiDat);
      if (!hmNN || !laSoMay(hmNN.m2)) d = thieu("C06", `Hỗ trợ chuyển đổi nghề – ${tenDayDu(t.loaiDat)} – ${nhanThua(t)}`, "Chưa nhập hạn mức giao đất nông nghiệp của dự án cho loại đất này (Thông tin dự án — PL I QĐ 106, TL-24)");
      else if (!t.gia) d = thieu("C06", `Hỗ trợ chuyển đổi nghề – ${tenDayDu(t.loaiDat)} – ${nhanThua(t)}`, "Chưa chọn giá đất nông nghiệp cùng loại");
      else
        d = chuyenDoiNghe(cs, {
          xa: duAn.xa,
          loaiDat: `${tenDayDu(t.loaiDat)} – ${nhanThua(t)}`,
          dienTichThuHoiM2: t.dienTichThuHoi,
          hanMucM2: hmNN.m2,
          canCuHanMuc: hmNN.canCu,
          giaDatNNNghinDong: t.gia.giaNghinDong,
          thon: t.thonBan,
          hanMucDaDungM2: daDungCdn,
          phanBo: phanBoCdn.get(t.id),
        });
      if (hmNN && laSoMay(hmNN.m2)) {
        const con = hanMucConLaiCdn(hmNN.m2, daDungCdn);
        const dt = D(t.dienTichThuHoi).toDecimalPlaces(2);
        hmCdnDaDung.set(khoaCdn, daDungCdn.plus(dt.lt(con) ? dt : con));
      }
      let bieu: DongBieu[] | undefined;
      if (d.thanhTien && d.thanhTien.gt(0) && hmNN && laSoMay(hmNN.m2) && t.gia) {
        const dt = D(t.dienTichThuHoi).toDecimalPlaces(2);
        const pb = phanBoCdn.get(t.id);
        const con = pb ? D(pb.phanM2) : hanMucConLaiCdn(hmNN.m2, daDungCdn);
        const dtTinh = dt.lt(con) ? dt : con;
        const gia = D(t.gia.giaNghinDong).mul(1000);
        bieu = [{ dvt: "m²", kl: dtTinh, heSo: d.thanhTien.div(dtTinh.mul(gia)), donGia: gia }];
      }
      if (b13) {
        const gc = cs.nongLamTruong?.truongHop[b13.ma as keyof NonNullable<BoChinhSach["nongLamTruong"]>["truongHop"]]?.ghiChuChuyenDoiNghe;
        d = { ...d, canCu: [...d.canCu, ...b13.canCu], canhBao: gc ? [...d.canhBao, gc] : d.canhBao };
      }
      n("B.IV").dong.push({ dong: d, bieu, cot: "HT_CDN", thuaId: t.id });
    }
  }

  if (ho.hoTro.moMa && ho.hoTro.moMa.xay + ho.hoTro.moMa.khongXay > 0)
    n("A.II").dong.push({ dong: moMa(cs, { soMoXay: ho.hoTro.moMa.xay, soMoKhongXay: ho.hoTro.moMa.khongXay }), cot: "BT_TAI_SAN" });

  const od = ho.hoTro.onDinh;
  const thuaB13 = ho.thua.filter((t) => t.nongLamTruong && D(t.dienTichThuHoi || "0").gt(0));
  if (!od && thuaB13.length && cs.nongLamTruong) {
    // VM-38: k9 Đ6 QĐ 14/2026 có hỗ trợ ổn định đời sống theo tỷ lệ đất NN bị thu hồi — phải xác định, không bỏ qua im lặng.
    n("B.V").dong.push({
      dong: dong({
        ma: "C01",
        noiDung: "Hỗ trợ ổn định đời sống (đất nguồn gốc nông, lâm trường)",
        congThuc: "Theo tỷ lệ DT đất NN thu hồi / DT đất NN đang sử dụng",
        thanhTien: null,
        canCu: [...new Map(thuaB13.flatMap((t) => cs.nongLamTruong!.truongHop[t.nongLamTruong!.truongHop].canCu).map((c) => [c.viTri, c])).values(), ...cs.onDinhDoiSong.canCu],
        trangThai: "CAN_XAC_NHAN",
        canhBao: ["Chưa nhập DT đất NN đang sử dụng ở thẻ Hỗ trợ để xác định tỷ lệ thu hồi (dưới 10% thì không hỗ trợ) — VM-38"],
      }),
      cot: "HT_KHAC",
    });
  }
  if (od) {
    const dtNN = ho.thua.filter((t) => laDatNN(t.loaiDat)).reduce((s, t) => s.plus(t.dienTichThuHoi || "0"), D(0));
    let d: DongTinh;
    if (!duAn.giaGao) d = thieu("C01", "Hỗ trợ ổn định đời sống", "Chưa nhập giá gạo tẻ trung bình (TL-26)");
    else if (!od.dienTichNNDangSuDung || D(od.dienTichNNDangSuDung).lte(0)) d = thieu("C01", "Hỗ trợ ổn định đời sống", "Chưa nhập diện tích đất NN đang sử dụng");
    else if (khauOnDinh(ho) <= 0 || !Number.isInteger(khauOnDinh(ho))) d = thieu("C01", "Hỗ trợ ổn định đời sống", "Chưa có nhân khẩu");
    else
      d = onDinhDoiSong(cs, {
        dienTichNNThuHoi: dtNN,
        dienTichNNDangSuDung: od.dienTichNNDangSuDung,
        diChuyen: od.diChuyen,
        nhanKhau: khauOnDinh(ho),
        giaGaoDongKg: duAn.giaGao.dongKg,
        nguonGiaGao: duAn.giaGao.nguon,
        chonNhom: od.chonNhom,
      });
    if (d.thanhTien) {
      // B4 (1.0.21): DT thu hồi theo từng dự án, trong phạm vi xã, không cộng dồn dự án trước (điểm b k1 Đ19 NĐ 88);
      // hộ không đủ điều kiện bồi thường về đất, nhận giao khoán: mức tương đương (k2 Đ19 NĐ 88; k2 Điều 12 PL II QĐ 106).
      const thamSo: Record<string, string> = { ...d.thamSo, "DT đất NN thu hồi tính hỗ trợ": `${dinhDang(dtNN, 1)} m² — thửa đất NN của hộ trong dự án này, không cộng dồn dự án trước (điểm b k1 Đ19 NĐ 88/2024)` };
      const canCu = [...d.canCu, { vanBan: "NĐ 88/2024/NĐ-CP", viTri: "điểm b khoản 1 Điều 19" }];
      if (od.truongHop) {
        thamSo["Trường hợp"] = `${TEN_TRUONG_HOP_ON_DINH[od.truongHop]} — mức tương đương k1 Đ19 NĐ 88 và k1 Điều 12 PL II (k2 Điều 12 PL II QĐ 106/2025; k2 Đ19 NĐ 88/2024)`;
        canCu.push({ vanBan: "NĐ 88/2024/NĐ-CP", viTri: "khoản 2 Điều 19" }, { vanBan: "QĐ 106/2025/QĐ-UBND", viTri: "khoản 2 Điều 12 Phụ lục II" });
      }
      d = { ...d, thamSo, canCu };
    }
    if (od.nhanKhau?.trim() && d.thanhTien) d = { ...d, thamSo: { ...d.thamSo, "Nhân khẩu được hỗ trợ": `${khauOnDinh(ho)} (người có chung quyền sử dụng đất — điểm d k1 Đ19 NĐ 88 bổ sung bởi NĐ 226/2025; điểm b k1 Điều 12 PL II QĐ 106; hồ sơ có ${ho.nhanKhau.length})` } };
    n("B.V").dong.push({ dong: d, cot: "HT_KHAC" });
  }
  if (ho.hoTro.tamCu && ho.hoTro.tamCu.soThang > 0)
    n("B.V").dong.push({
      dong: tamCu(cs, { xa: duAn.xa, nhanKhau: Math.max(ho.nhanKhau.length, 1), soThang: ho.hoTro.tamCu.soThang, tdcBangDat: ho.hoTro.tamCu.tdcBangDat }),
      cot: "HT_KHAC",
    });

  if (ho.hoTro.khac) for (const d of dongHoTroKhac(cs, duAn, ho, ho.hoTro.khac)) n("B.VII").dong.push({ dong: d, cot: "HT_KHAC" });

  const tdc = ho.hoTro.taiDinhCu;
  if (tdc) for (const d of dongTaiDinhCu(cs, duAn, ho, tdc, tienBoiThuongDatO(ho, n("A.I").dong))) n("B.VI").dong.push({ dong: d, cot: "HT_KHAC" });

  const tatCa = nhom.flatMap((x) => x.dong);
  const lt = duAn.lamTron?.lyDo?.trim() ? duAn.lamTron : null;
  const csTong: BoChinhSach = lt ? { ...cs, lamTron: { ...cs.lamTron, cach: lt.cach } } : cs;
  const tong = tongHo(csTong, tatCa.map((x) => x.dong));
  const theoCot = Object.fromEntries(Object.keys(TEN_COT).map((k) => [k, D(0)])) as Record<CotTongHop, Decimal>;
  for (const x of tatCa) if (x.dong.trangThai === "TAM_TINH" && x.dong.thanhTien) theoCot[x.cot] = theoCot[x.cot].plus(x.dong.thanhTien);
  const tongBoiThuong = theoCot.BT_DAT.plus(theoCot.BT_CAY).plus(theoCot.BT_TAI_SAN);
  const tongHoTro = theoCot.HT_DAT.plus(theoCot.HT_TAI_SAN).plus(theoCot.HT_CAY).plus(theoCot.HT_CDN).plus(theoCot.HT_KHAC);
  const khauTru = D(ho.khauTru || "0");
  return {
    moTaLamTron: moTaLamTron(csTong.lamTron.cach, csTong.lamTron.tienBuoc, lt?.lyDo),
    nhom: nhom.filter((x) => x.dong.length),
    tatCa,
    tong,
    theoCot,
    tongBoiThuong,
    tongHoTro,
    khauTru,
    conLai: tong.tongLamTron.minus(khauTru),
  };
}
