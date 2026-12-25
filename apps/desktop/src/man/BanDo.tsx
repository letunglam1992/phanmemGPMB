import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { HopTimTuyen } from "../thanh-phan/TimTuyen";
import { TheLyTrinhBanDo } from "../thanh-phan/LyTrinh";
import { hienSo } from "../so";
import { diemTrongThua, doiChieuPl21, loaiHienTrangBanDo, thuaPhuBoiLop, type CauHinhLop, type DienTichThuHoi, type ThuaBanDo } from "@gpmb/gis";
import { useUngDung } from "../ung-dung";
import { type DuAn, type Ho } from "../mo-hinh";
import { HopThoai } from "../thanh-phan/chung";
import { tinhHo } from "../tinh-ho";
import { THU_TU_TRANG_THAI, TT_GPMB, homNayIso, trangThaiHo, type TrangThaiGpmb } from "../trang-thai";
import { dxfThuHoi, geoJsonThuHoi, locThuHoi, type ThuaXuat } from "./ban-do/xuat-thu-hoi";
import { PhanBoTrangThai } from "../thanh-phan/BieuDo";
import { Chon } from "../thanh-phan/Chon";
import { type BuocNap, type DuLieuBanDo, type MauCauHinh, MA_MAU_CAU_HINH, boNho, khoaDemBen, layDem, TEN_CO, dungLai, khoaNapBanDo, khoaTepGhep, napTatCa, thamChieuThieu, locThuaXoa, apDieuChinh, apSoToGan, docMauCauHinh, ghiMauCauHinh, goiYDeLuu, khoaTepBanDo } from "./ban-do/du-lieu";
import { phanTichNen } from "./ban-do/phan-tich-nen";
import { ghiDemBen, xoaDemBen } from "./ban-do/dem-ben";
import { useDienTichThuHoi } from "./ban-do/thu-hoi-nen";
import { HopNhanDien, type KetQuaNhanDien } from "./ban-do/NhanDien";
import { RaLoiNhanDien } from "./ban-do/RaLoi";
import { TheChiaTo } from "./ban-do/ChiaTo";
import { ChoNapBanDo } from "./ban-do/ChoNap";
import { TheMauCauHinh } from "./ban-do/MauCauHinh";
import { TheDoiChieuPl21, lechCanXacNhan } from "./ban-do/DoiChieuPl21";
import { TheThuaXoa } from "./ban-do/ThuaXoa";
import { HopCauHinhLop } from "./ban-do/CauHinhLop";
import { TomTatThuHoi, KiemTraBanDo, ChiTietThua } from "./ban-do/KiemTra";
import { KhungVe, docCaiDatAnhNen, nguonAnh } from "./ban-do/KhungVe";
import { HopUocTinh } from "./ban-do/UocTinh";
import { dungAnhNenIn } from "./ban-do/anh-nen-in";
import { HopTaoHo } from "./ban-do/TaoHo";
import { HopCapNhatDt, TheConLai, TheRanhNhap } from "./ban-do/RanhGpmb";
import { TheVungChon, TimThua, TomTatHo } from "./ban-do/VungChon";
import { phamViKhung, xuatPdfBanDo, KHO_GIAY, type KhoGiay, type NoiDungIn } from "./ban-do/xuat-pdf";
import { HopGhiChu, HopSoSanh, HopTepGhep, MAU_SO_SANH, TheDiemDo, TheGhiChu, TheKetQuaDo, taoKetQuaDo } from "./ban-do/LopPhu";
import type { SoSanhThua } from "@gpmb/gis";
import { taiXuong } from "../tai-xuong";
import { tenTep } from "../ten-tep";
import { kiemTraVung } from "@gpmb/gis";
import { taoId } from "../mo-hinh";
import { tenDayDu } from "../van-ban/loai-dat";
import { napSuaNq28 } from "../du-lieu";
import type { SuaBangGia } from "../bang-gia-nq28";
import { tuyenCoToaDo, tuyenGanNhat } from "./ban-do/tuyen-gia";
import { docLuu, ghiLuu } from "./ban-do/khung-ve-chung";
/** Nạp bản đồ đã lưu của dự án (dùng lại bộ nhớ đệm) — cho bản đồ nhỏ ở màn Dự án. */
export async function napBanDoDuAn(kho: { docBanDo(id: string): Promise<Uint8Array | null> }, duAn: DuAn): Promise<DuLieuBanDo | null> {
  if (!duAn.banDo) return null;
  const co = layDem(duAn);
  if (co) return co;
  const d = await napTatCa(kho, duAn);
  if (!d) return null;
  boNho.set(duAn.id, { ngayNhap: khoaNapBanDo(duAn.banDo), d });
  return d;
}
export type { DuLieuBanDo };
/** Thửa cần phóng tới khi mở màn Bản đồ (từ hồ sơ hộ: "Xem trên bản đồ" → "Mở màn Bản đồ tại thửa này"). */
export const choPhongThua = new Map<string, string>();

export function BanDo({ duAnId }: { duAnId: string }) {
  const { dsDuAn, kho, luuDuAn, hoCua, di, chinhSach, quyen, bao, nguoiDung } = useUngDung();
  const duAn = dsDuAn.find((d) => d.id === duAnId);
  // Bản đồ đang hiển thị luôn lấy theo lần nạp hiện tại của dự án (không giữ bản của tệp trước / dự án trước)
  const [, setPhien] = useState(0);
  const veLai = () => setPhien((x) => x + 1);
  const dl = duAn ? layDem(duAn) : null;
  const [loi, setLoi] = useState<string | null>(null);
  const [dangDoc, setDangDoc] = useState(false);
  const [tepDangDoc, setTepDangDoc] = useState(""); // 1.3.12: tên tệp đang nạp — màn chờ có đếm giây
  const [buocNap, setBuocNap] = useState<BuocNap | null>(null); // 1.3.13: bước đang làm ở luồng nền
  const huyNap = useRef<AbortController | null>(null);
  const [chon, setChon] = useState<ThuaBanDo | null>(null);
  const [loc, setLoc] = useState<"TRONG_RANH" | "TAT_CA" | "CO_CO">("TRONG_RANH");
  const [taoHo, setTaoHo] = useState(false);
  const [moCauHinh, setMoCauHinh] = useState(false);
  /** 1.3.6: trình nhập bản đồ từng bước, mở ngay sau khi nạp tệp */
  const [hoiNhanDien, setHoiNhanDien] = useState<string | null>(null);
  const [cheDoChonThua, setCheDoChonThua] = useState(false);
  const [veRanh, setVeRanh] = useState(0);
  const [capNhatDt, setCapNhatDt] = useState(false);
  const [uocTinh, setUocTinh] = useState(false);
  const [quet, setQuet] = useState<Set<string>>(new Set());
  const [moTimTuyen, setMoTimTuyen] = useState(false);
  const [ghiChuMoi, setGhiChuMoi] = useState<{ loai: "DIEM" | "DUONG"; diem: import("@gpmb/gis").Diem[] } | null>(null);
  const [batGhiChu, setBatGhiChu] = useState(0);
  const [hopPhu, setHopPhu] = useState<"GHEP" | "SO_SANH" | null>(null);
  const [soSanh, setSoSanh] = useState<{ tep: string; ds: SoSanhThua[] } | null>(null);
  const [khoGiay, setKhoGiay] = useState<KhoGiay>("A3");
  const [phamViIn, setPhamViIn] = useState<"RANH" | "KHUNG" | "VE">("RANH");
  // 1.0.9: PDF có nền ảnh vệ tinh (dùng nguồn ảnh, kinh tuyến trục, độ dịch đã chỉnh ở mục Ảnh vệ tinh của bản đồ)
  const [nenVeTinh, setNenVeTinh] = useState(false);
  const [khungIn, setKhungIn] = useState<{ minX: number; minY: number; maxX: number; maxY: number } | null>(null);
  const khungNhin = useRef<{ minX: number; minY: number; maxX: number; maxY: number } | null>(null);
  const [dangPdf, setDangPdf] = useState(false);
  /** Thửa vừa xem chi tiết — khi quay lại danh sách thì cuộn tới, tô dòng */
  const [xemLai, setXemLai] = useState<string | null>(null);
  useEffect(() => {
    if (!xemLai) return;
    requestAnimationFrame(() => document.querySelector(`[data-ma-thua="${CSS.escape(xemLai)}"]`)?.scrollIntoView({ block: "center" }));
  }, [xemLai]);
  // Chọn thửa (danh sách, bản đồ, hộp tạo hồ sơ) → cuộn thẻ chi tiết vào tầm nhìn ở cột phải
  useEffect(() => {
    if (chon) requestAnimationFrame(() => document.querySelector("[data-chi-tiet-thua]")?.scrollIntoView({ block: "nearest" }));
  }, [chon]);
  /** Hộp tạo hồ sơ đang tạm ẩn để xem một thửa trên bản đồ */
  const [taoHoAn, setTaoHoAn] = useState<ThuaBanDo | null>(null);
  const [phongToi, setPhongToi] = useState<{ vong: import("@gpmb/gis").Diem[][]; n: number; vua?: boolean } | null>(null);
  const inputTep = useRef<HTMLInputElement>(null);
  const khoaNap = duAn?.banDo ? `${duAnId}|${khoaNapBanDo(duAn.banDo)}` : "";

  // Đổi dự án hoặc đổi bản đồ: bỏ thửa đang chọn, chế độ chọn thửa, lỗi của lần nạp trước
  useEffect(() => {
    setChon(null);
    setCheDoChonThua(false);
    setLoi(null);
    setQuet(new Set());
  }, [khoaNap]);

  useEffect(() => {
    if (dl || !duAn?.banDo || dangDoc) return;
    const banDo = duAn.banDo;
    let huy = false;
    const ac = new AbortController(); // rời tab / đổi dự án giữa chừng: dừng luồng nền
    setBuocNap(null);
    napTatCa(kho, duAn, { huy: ac.signal, baoBuoc: (b) => !huy && setBuocNap(b) })
      .then((d) => {
        if (huy) return;
        if (!d) return setLoi("Không tìm thấy tệp bản đồ đã nạp của dự án. Hãy xóa bản đồ và nạp lại tệp DGN.");
        boNho.set(duAnId, { ngayNhap: khoaNapBanDo(banDo), d });
        veLai();
        // 1.3.12: lưu gợi ý cấu hình (chưa chốt) — lần mở sau không phải nhận dạng lại
        const gy = goiYDeLuu(banDo, d);
        if (gy && banDo.goiYLuu?.khoa !== gy.khoa && quyen("SUA_HO_SO")) void luuDuAn({ ...duAn, banDo: { ...banDo, goiYLuu: gy } });
      })
      .catch((e) => !huy && setLoi((e as Error).message));
    return () => {
      huy = true;
      ac.abort();
    };
  }, [duAnId, duAn?.banDo, dl, dangDoc, kho]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mở từ hồ sơ hộ: phóng tới, chọn thửa đã yêu cầu
  useEffect(() => {
    const ma = choPhongThua.get(duAnId);
    if (!dl || !ma) return;
    choPhongThua.delete(duAnId);
    const t = dl.kq.thua.find((x) => x.ma === ma);
    if (t) {
      setChon(t);
      setPhongToi({ vong: t.vong, n: Date.now() });
    }
  }, [dl, duAnId]);

  // Phạm vi thu hồi = hợp các vùng ranh / vùng thửa thu hồi đã chọn ∪ các thửa chọn trực tiếp
  const maVungChon = duAn?.banDo?.vungChonDs ?? (duAn?.banDo?.vungChon ? [duAn.banDo.vungChon] : []);
  const vungDs = dl ? dl.kq.vungGpmb.filter((v) => maVungChon.includes(v.ma)) : [];
  // 1.3.6: thửa không bị lớp tô "ngoài phạm vi GPMB" phủ (bật ở trình nhập bản đồ) ∪ thửa chọn tay
  const lopNgoai = duAn?.banDo?.thuaNgoaiTheoLop;
  const thuaTheoLop = useMemo(() => {
    if (!dl || lopNgoai === undefined) return [] as string[];
    const phu = thuaPhuBoiLop(dl.ban, dl.kq.thua, lopNgoai);
    return dl.kq.thua.filter((t) => !phu.has(t)).map((t) => t.ma);
  }, [dl, lopNgoai]);
  const thuaChon = useMemo(() => new Set([...(duAn?.banDo?.thuaChon ?? []), ...thuaTheoLop]), [duAn?.banDo?.thuaChon, thuaTheoLop]);
  // N-01 (docs/24): mỗi vùng ranh GPMB nằm trong thửa nào (tờ, thửa, chủ) — để cán bộ biết đang chọn gì, không chỉ m²
  const thuaCuaVung = useMemo(() => {
    const m = new Map<string, ThuaBanDo>();
    if (!dl) return m;
    for (const v of dl.kq.vungGpmb) {
      const d = v.vong[0];
      if (!d?.length) continue;
      const tam = { x: d.reduce((a, p) => a + p.x, 0) / d.length, y: d.reduce((a, p) => a + p.y, 0) / d.length };
      const t = dl.kq.thua.find((t) => diemTrongThua(tam, t.vong));
      if (t) m.set(v.ma, t);
    }
    return m;
  }, [dl]);
  // N-12 (docs/24): cột phải chia mục gập — mặc định mở Kiểm tra bản đồ, Phạm vi thu hồi; gập công cụ phụ; cán bộ mở/đóng thì giữ theo ý cán bộ
  const soLechPl21 = useMemo(() => (dl && duAn ? lechCanXacNhan(duAn, dl).length : 0), [dl, duAn]);
  const [moMuc, setMoMuc] = useState<Record<string, boolean>>({});
  // 1.4.2: thu gọn cả cột phải để bản đồ rộng hết khung (nhớ theo máy, như thanh công cụ, bảng lớp bên trái)
  const [anPhai, setAnPhai] = useState<boolean>(() => docLuu("gpmb-ban-do-an-phai", false));
  useEffect(() => { ghiLuu("gpmb-ban-do-an-phai", anPhai); }, [anPhai]);
  const ranhNhap = useMemo(() => duAn?.banDo?.ranhNhap ?? [], [duAn?.banDo?.ranhNhap]);
  const ranhVe = useMemo(() => ranhNhap.map((r) => r.vong), [ranhNhap]);
  // 1.4.4 (M6): tuyến lớn tính diện tích thu hồi ở luồng nền (thu-hoi-nen.ts)
  const ranhThuHoi = useMemo(() => [...vungDs.map((v) => v.vong), ...ranhNhap.map((r) => r.vong)], [dl, maVungChon.join("|"), ranhNhap]); // eslint-disable-line react-hooks/exhaustive-deps
  const { r: thuHoiHinh, dangTinh: dangTinhThuHoi } = useDienTichThuHoi(dl?.kq.thua ?? null, ranhThuHoi);
  const thuHoi = useMemo(() => {
    const ranh = ranhThuHoi;
    if (!dl || (!ranh.length && !thuaChon.size)) return new Map<string, DienTichThuHoi>();
    const r = ranh.length ? thuHoiHinh : null;
    return new Map(
      dl.kq.thua.map((t, i) => {
        const g = r?.[i];
        const toanBo: DienTichThuHoi = { ma: t.ma, dienTichHinhHoc: t.dienTichHinhHoc, dienTichThuHoi: t.dienTichHinhHoc, phamVi: "TOAN_BO", vongThuHoi: [t.vong] };
        const kq: DienTichThuHoi = thuaChon.has(t.ma) && (!g || g.phamVi === "NGOAI") ? toanBo : g ?? { ...toanBo, dienTichThuHoi: 0, phamVi: "NGOAI", vongThuHoi: [] };
        return [t.ma + "#" + i, kq];
      }),
    );
  }, [dl, ranhThuHoi, thuHoiHinh, thuaChon]);
  const lopPhu = useMemo(
    () => ({
      ghiChu: duAn?.banDo?.ghiChu ?? [],
      diemDo: duAn?.banDo?.diemDo ?? [],
      ketQuaDo: duAn?.banDo?.ketQuaDo ?? [],
      soSanh: (soSanh?.ds ?? []).filter((x) => x.trangThai !== "GIONG").map((x) => ({ vong: (x.vongMoi ?? x.vongCu)!, mau: MAU_SO_SANH[x.trangThai], net: x.trangThai === "MAT" ? [6, 4] : undefined })),
    }),
    [duAn?.banDo?.ghiChu, duAn?.banDo?.diemDo, duAn?.banDo?.ketQuaDo, soSanh],
  );
  // 1.3.1: điểm tọa độ tuyến giá đất trong phụ biểu NQ 28/2026 của xã dự án (đổi theo kinh tuyến trục của ảnh nền)
  const [suaNq28, setSuaNq28] = useState<SuaBangGia | null>(null);
  useEffect(() => { void napSuaNq28().then(setSuaNq28); }, []);
  const anhNenHe = docCaiDatAnhNen(duAnId);
  const tuyenGia = useMemo(() => (suaNq28 && duAn ? tuyenCoToaDo(suaNq28, duAn.xa, { kinhTuyenTruc: anhNenHe.kt, mui: anhNenHe.mui }) : []), [suaNq28, duAn?.xa, anhNenHe.kt, anhNenHe.mui]); // eslint-disable-line react-hooks/exhaustive-deps
  const coPhamVi = vungDs.length > 0 || thuaChon.size > 0 || ranhNhap.length > 0;
  const luuRanhVe = (diem: import("@gpmb/gis").Diem[]) => {
    const k = kiemTraVung(diem);
    if (!k.hopLe || !duAn?.banDo) return bao(k.loi ?? "Vùng không hợp lệ", "loi");
    const ten = `Ranh vẽ ${ranhNhap.filter((r) => r.nguon === "VE").length + 1}`;
    void luuDuAn({ ...duAn, banDo: { ...duAn.banDo, ranhNhap: [...ranhNhap, { id: taoId(), ten, nguon: "VE", vong: [k.vong], dienTich: k.dienTich, ngay: new Date().toISOString(), nguoi: nguoiDung }] } });
    bao(`Đã thêm ${ten} (${k.dienTich.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} m²)`);
  };
  const khoaThua = (t: ThuaBanDo) => t.ma + "#" + dl!.kq.thua.indexOf(t);
  const [thieuPhamVi, setThieuPhamVi] = useState(false);
  const luuBanDoDa = (p: Partial<NonNullable<DuAn["banDo"]>>) => duAn?.banDo && luuDuAn({ ...duAn, banDo: { ...duAn.banDo, ...p } });
  // sửa danh sách thửa chọn → lưu thành danh sách chọn tay (bỏ quy tắc theo lớp nếu đang dùng)
  const doiThuaChon = (ds: string[]) => void luuBanDoDa({ thuaChon: ds, thuaNgoaiTheoLop: undefined });
  /** Xóa thửa khỏi bản đồ của phần mềm (tệp DGN giữ nguyên, khôi phục được); hồ sơ hộ đã gắn giữ nguyên. */
  const xoaThua = async (ds: ThuaBanDo[]) => {
    if (!dl || !duAn?.banDo || !ds.length) return;
    if (!quyen("SUA_HO_SO")) return bao("Tài khoản không có quyền sửa bản đồ", "loi");
    const gan = ds.filter((t) => daLienKet.has(t.ma));
    const ten = ds.slice(0, 8).map((t) => `${t.soTo ?? "?"}/${t.soThua ?? "?"}`).join(", ") + (ds.length > 8 ? "…" : "");
    const lyDo = prompt(
      `Xóa ${ds.length} thửa khỏi bản đồ (tờ/thửa: ${ten})?\n\nChỉ bỏ khỏi bản đồ của phần mềm — tệp DGN giữ nguyên, khôi phục được ở thẻ "Thửa đã xóa khỏi bản đồ".` +
        (gan.length ? `\n\nLƯU Ý: ${gan.length} thửa đang gắn hồ sơ hộ (${gan.map((t) => daLienKet.get(t.ma)!.ten).slice(0, 5).join(", ")}) — hồ sơ giữ nguyên, chỉ mất vị trí trên bản đồ.` : "") +
        "\n\nLý do xóa (thửa dựng sai, trùng, ngoài phạm vi…):",
      "",
    );
    if (lyDo === null) return;
    const ngay = new Date().toISOString();
    const moi = [...(duAn.banDo.thuaXoa ?? []), ...ds.map((t) => ({ ma: t.ma, tam: t.tamNhan, soTo: t.soTo, soThua: t.soThua, dienTich: Math.round(t.dienTichHinhHoc * 100) / 100, ngay, nguoi: nguoiDung, lyDo: lyDo.trim() || undefined }))];
    const ma = new Set(ds.map((t) => t.ma));
    const banDo = { ...duAn.banDo, thuaXoa: moi, thuaChon: (duAn.banDo.thuaChon ?? []).filter((m) => !ma.has(m)) };
    boNho.set(duAnId, { ngayNhap: khoaNapBanDo(banDo), d: locThuaXoa(dl, moi) });
    setChon(null);
    setQuet(new Set());
    await luuDuAn({ ...duAn, banDo });
    bao(`Đã xóa ${ds.length} thửa khỏi bản đồ`);
  };
  // 1.3.11 (BĐ-17): gán số tờ cho các thửa quét khung (bản đồ tổng tuyến ghép nhiều tờ, không ghi số tờ)
  // BĐ-25 (1.3.12): gán nhiều nhóm một lần (thẻ Gợi ý chia tờ)
  const ganSoTo = async (ds: ThuaBanDo[], soTo: string) => ganSoToNhieu([{ ds, soTo }]);
  const ganSoToNhieu = async (nhomVao: { ds: ThuaBanDo[]; soTo: string }[]) => {
    const nhom = nhomVao.map((x) => ({ ds: x.ds, v: x.soTo.trim() })).filter((x) => x.ds.length && x.v);
    if (!dl || !duAn?.banDo || !nhom.length) return;
    if (!quyen("SUA_HO_SO")) return bao("Tài khoản không có quyền sửa bản đồ", "loi");
    const ds = nhom.flatMap((x) => x.ds);
    const v = nhom.map((x) => x.v).join(", ");
    const gan = ds.filter((t) => daLienKet.has(t.ma));
    if (gan.length && !confirm(`${gan.length} thửa đang gắn hồ sơ hộ — đổi số tờ làm đổi mã thửa bản đồ, các hồ sơ này sẽ mất liên kết vị trí (cần gắn lại). Tiếp tục?`)) return;
    const moi = [...(duAn.banDo.soToGan ?? []).filter((x) => !ds.some((t) => t.soThua === x.soThua && Math.hypot(t.tamNhan.x - x.tam.x, t.tamNhan.y - x.tam.y) < 1)), ...nhom.flatMap((n) => n.ds.map((t) => ({ tam: t.tamNhan, soThua: t.soThua, soTo: n.v })))];
    const banDo = { ...duAn.banDo, soToGan: moi };
    boNho.set(duAnId, { ngayNhap: khoaNapBanDo(banDo), d: apSoToGan(dl, moi) });
    setChon(null);
    setQuet(new Set());
    await luuDuAn({ ...duAn, banDo });
    bao(`Đã gán số tờ ${v} cho ${ds.length} thửa`);
  };
  const khoiPhucThua = async (giu: (x: import("../mo-hinh").ThuaXoa) => boolean) => {
    if (!duAn?.banDo) return;
    boNho.delete(duAnId); // dựng lại từ tệp để có lại thửa
    await luuDuAn({ ...duAn, banDo: { ...duAn.banDo, thuaXoa: (duAn.banDo.thuaXoa ?? []).filter(giu) } });
    bao("Đã khôi phục thửa lên bản đồ");
  };
  const batTatThua = (t: ThuaBanDo) => { const s = new Set(thuaChon); if (s.has(t.ma)) s.delete(t.ma); else s.add(t.ma); doiThuaChon([...s]); };

  const hos = hoCua(duAnId);
  const thuaHoSo = useMemo(() => hos.flatMap((h) => h.thua), [hos]); // 1.3.13: gợi ý số tờ theo hồ sơ
  // 1.2.0 (D1): thửa của dự án (đợt) đã có mốc bàn giao đất trên thực địa cho chủ đầu tư
  const thuaDaGiaoCdt = useMemo(() => {
    const s = new Set<string>();
    const ds = duAn?.banGiaoThucDia ?? [];
    if (!duAn || !ds.length) return s;
    const caDuAn = ds.some((x) => !x.dotId);
    const dot = new Set(ds.map((x) => x.dotId).filter(Boolean));
    for (const h of hos) if (caDuAn || (h.dotId && dot.has(h.dotId))) for (const t of h.thua) if (t.maBanDo && Number(t.dienTichThuHoi || 0) > 0) s.add(t.maBanDo);
    return s;
  }, [duAn, hos]);
  const ttThua = useMemo(() => {
    const m = new Map<string, TrangThaiGpmb>();
    if (!duAn) return m;
    const homNay = homNayIso();
    for (const h of hos) {
      const tt = trangThaiHo(duAn, h, tinhHo(chinhSach(duAn), duAn, h), homNay);
      for (const t of h.thua) if (t.maBanDo) m.set(t.maBanDo, tt);
    }
    return m;
  }, [hos, duAn, chinhSach]);
  const daLienKet = useMemo(() => {
    const m = new Map<string, Ho>();
    for (const h of hos) for (const t of h.thua) if (t.maBanDo) m.set(t.maBanDo, h);
    return m;
  }, [hos]);

  if (!duAn) return <div className="trang trong">Không tìm thấy dự án.</div>;

  const napTep = async (f: File) => {
    if (!quyen("SUA_HO_SO")) return bao("Tài khoản không có quyền nạp bản đồ", "loi");
    setDangDoc(true);
    setTepDangDoc(f.name);
    setLoi(null);
    setChon(null);
    setCheDoChonThua(false);
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      // 1.3.6: mẫu cấu hình lớp của đơn vị (lưu ở trình nhập bản đồ) — thử trước gợi ý tự động; đọc, dựng ở luồng nền
      const mau: MauCauHinh[] = [];
      try {
        for (const ma of (await kho.dsMauTuy()).filter((m) => m.startsWith(`${MA_MAU_CAU_HINH}@`))) {
          const x = await kho.docMau(ma);
          if (x) mau.push(docMauCauHinh(ma.slice(MA_MAU_CAU_HINH.length + 1), x.bytes));
        }
      } catch { /* không đọc được mẫu: dùng gợi ý tự động */ }
      huyNap.current = new AbortController();
      const d = await phanTichNen([{ khoa: "", ten: f.name, bytes }], undefined, mau, undefined, undefined, { huy: huyNap.current.signal, baoBuoc: setBuocNap });
      const ngayNhap = new Date().toISOString();
      await kho.luuBanDo(duAnId, bytes);
      boNho.set(duAnId, { ngayNhap: ngayNhap, d });
      // Bản đồ mới: bỏ phạm vi thu hồi, thửa chọn và cấu hình lớp đã chốt của tệp cũ
      // Ranh GPMB nhập ngoài (tọa độ tuyệt đối VN-2000) giữ lại
      // Nạp tệp khác thay toàn bộ bản vẽ: bỏ các tệp ghép cũ
      for (const t of duAn.banDo?.tepGhep ?? []) await kho.xoaBanDo(khoaTepGhep(duAnId, t.id));
      const banDoMoi: NonNullable<DuAn["banDo"]> = { tenTep: f.name, ngayNhap, chuanLop: "PL21", ...(d.khung?.mauKhop ? { mauNhanDang: d.khung.mauKhop } : {}), vungChon: null, vungChonDs: [], thuaChon: [], ranhNhap: duAn.banDo?.ranhNhap ?? [], ghiChu: duAn.banDo?.ghiChu, diemDo: duAn.banDo?.diemDo, ketQuaDo: duAn.banDo?.ketQuaDo };
      const gy = goiYDeLuu(banDoMoi, d);
      const daLuu = { ...banDoMoi, ...(gy ? { goiYLuu: gy } : {}) };
      await luuDuAn({ ...duAn, banDo: daLuu });
      void ghiDemBen(duAnId, khoaDemBen(daLuu, gy ?? undefined), d); // 1.4.4 (M6): lần mở sau đọc bản đệm, không dựng lại
      bao(`Đã nạp bản đồ ${f.name}: ${d.kq.thua.length} thửa`);
      setHoiNhanDien(f.name);
    } catch (e) {
      // 1.3.13: cán bộ bấm Hủy — tệp chưa được lưu, bản đồ cũ (nếu có) giữ nguyên
      if ((e as Error).name === "AbortError") bao(`Đã hủy nạp ${f.name} — bản đồ của dự án không thay đổi`);
      else setLoi((e as Error).message);
    } finally {
      huyNap.current = null;
      setBuocNap(null);
      setDangDoc(false);
      setTepDangDoc("");
      if (inputTep.current) inputTep.current.value = ""; // chọn lại cùng tệp vẫn nạp được
    }
  };

  const xoaBanDo = async () => {
    if (!duAn.banDo) return;
    if (!quyen("SUA_HO_SO")) return bao("Tài khoản không có quyền xóa bản đồ", "loi");
    const soLienKet = daLienKet.size;
    if (
      !confirm(
        `Xóa bản đồ "${duAn.banDo.tenTep}" khỏi dự án?\n\n` +
          "Sẽ xóa: tệp DGN đã nạp, cấu hình lớp đã chốt, phạm vi thu hồi và các thửa đã chọn trên bản đồ.\n" +
          `Giữ nguyên: toàn bộ hồ sơ hộ và số liệu thửa đã tạo${soLienKet ? ` (${soLienKet} thửa đang liên kết bản đồ sẽ liên kết lại khi nạp bản đồ có cùng số tờ, số thửa)` : ""}.`,
      )
    )
      return;
    setDangDoc(true);
    try {
      await kho.xoaBanDo(duAnId);
      for (const t of duAn.banDo.tepGhep ?? []) await kho.xoaBanDo(khoaTepGhep(duAnId, t.id));
      boNho.delete(duAnId);
      void xoaDemBen(duAnId); // 1.4.3 (KT-5): bỏ cả kết quả dựng đã lưu trên máy
      setChon(null);
      setCheDoChonThua(false);
      setLoi(null);
      await luuDuAn({ ...duAn, banDo: null });
      bao("Đã xóa bản đồ. Có thể nạp tệp DGN mới.");
    } catch (e) {
      setLoi((e as Error).message);
    } finally {
      setDangDoc(false);
    }
  };

  const apDungCauHinh = async (ch: CauHinhLop | null, soTo?: string) => {
    if (!dl || !duAn.banDo) return;
    // 1.3.5: đổi số tờ của tệp chính → lưu cùng cấu hình; khóa bộ nhớ bản đồ đổi nên tệp được đọc lại với số tờ mới
    const soToMoi = soTo === undefined ? duAn.banDo.soTo : soTo.trim() || undefined;
    if (soToMoi !== duAn.banDo.soTo) {
      const { cauHinh: _c, ...con } = duAn.banDo;
      await luuDuAn({ ...duAn, banDo: ch ? { ...con, soTo: soToMoi, cauHinh: ch } : { ...con, soTo: soToMoi } });
      setMoCauHinh(false);
      setChon(null);
      bao(ch ? "Đã chốt cấu hình lớp, số tờ của tệp — đang dựng lại thửa" : "Đã quay về cấu hình gợi ý, lưu số tờ của tệp — đang dựng lại thửa");
      return;
    }
    if (!ch) {
      // bỏ chốt: dựng lại theo gợi ý ở luồng nền (gợi ý trên tệp lớn mất vài giây)
      const { cauHinh: _c, ...con } = duAn.banDo;
      boNho.delete(duAnId);
      await luuDuAn({ ...duAn, banDo: con });
      setMoCauHinh(false);
      setChon(null);
      bao("Đã quay về cấu hình gợi ý — đang dựng lại thửa");
      return;
    }
    const goc = { ...dungLai(dl.ban, ch, false, []), tep: dl.tep, khung: dl.khung };
    const d = apDieuChinh(goc, duAn.banDo);
    boNho.set(duAnId, { ngayNhap: khoaNapBanDo(duAn.banDo), d });
    veLai();
    setChon(null);
    const { cauHinh: _bo, ...banDo } = duAn.banDo;
    const vungChon = d.kq.vungGpmb.some((v) => v.ma === banDo.vungChon) ? banDo.vungChon : null;
    const vungChonDs = (banDo.vungChonDs ?? []).filter((m) => d.kq.vungGpmb.some((v) => v.ma === m));
    const banDoLuu = ch ? { ...banDo, vungChon, vungChonDs, cauHinh: ch } : { ...banDo, vungChon, vungChonDs };
    await luuDuAn({ ...duAn, banDo: banDoLuu });
    if (ch) void ghiDemBen(duAnId, khoaDemBen(banDoLuu), goc); // 1.4.4 (M6): cấu hình đã chốt — lưu bản dựng mới
    setMoCauHinh(false);
    bao(ch ? "Đã chốt cấu hình lớp và dựng lại thửa" : "Đã quay về cấu hình gợi ý");
  };

  /** 1.3.6: chốt kết quả trình nhập bản đồ — cấu hình lớp, số tờ, phạm vi thu hồi gợi ý; lưu mẫu cấu hình nếu chọn. */
  const chotNhanDien = async (kq: KetQuaNhanDien) => {
    if (!duAn.banDo) return;
    setHoiNhanDien(null);
    if (kq.tenMau) {
      try {
        await kho.luuMau(`${MA_MAU_CAU_HINH}@${kq.tenMau}`, ghiMauCauHinh({ cauHinh: kq.cauHinh, ...(kq.donVi ? { donVi: kq.donVi } : {}), lechDaXacNhan: doiChieuPl21(kq.cauHinh).filter((d) => d.trangThai === "LECH").map((d) => d.khoa) }), `${kq.tenMau}.json`);
        bao(`Đã lưu mẫu cấu hình “${kq.tenMau}”`);
      } catch (e) {
        bao(`Không lưu được mẫu cấu hình — ${(e as Error).message}`, "loi");
      }
    }
    boNho.delete(duAnId); // dựng lại thửa ở luồng nền theo cấu hình đã chốt
    setChon(null);
    await luuDuAn({
      ...duAn,
      banDo: {
        ...duAn.banDo,
        cauHinh: kq.cauHinh,
        soTo: kq.soTo.trim() || undefined,
        ...(kq.vungChon ? { vungChonDs: kq.vungChon, vungChon: null } : {}),
        ...(kq.thuaNgoaiTheoLop !== undefined ? { thuaNgoaiTheoLop: kq.thuaNgoaiTheoLop } : {}),
      },
    });
    bao("Đã chốt cấu hình bản đồ — đang dựng lại thửa");
  };

  const dsThua = dl
    ? dl.kq.thua.filter((t) => {
        if (loc === "CO_CO") return t.co.length > 0;
        if (loc === "TRONG_RANH") return !coPhamVi || (thuHoi.get(khoaThua(t))?.phamVi ?? "NGOAI") !== "NGOAI";
        return true;
      })
    : [];

  return (
    <div className="trang" style={{ maxWidth: "none" }}>
      <div className="duong-dan">
        <button onClick={() => di({ ten: "tong-quan" })}>Tổng quan</button> / <button onClick={() => di({ ten: "du-an", duAnId })}>{duAn.ten}</button> / Bản đồ
      </div>
      <div className="dong-tieu-de">
        <div>
          <div className="nhan-trang">Bản đồ</div>
          <h1>Bản đồ địa chính khu đất thu hồi</h1>
          <div className="mo-ta">
            {duAn.banDo ? `${duAn.banDo.tenTep} · nạp ${new Date(duAn.banDo.ngayNhap).toLocaleDateString("vi-VN")}` : "Chưa nạp bản đồ"} · Tọa độ VN-2000 · Xử lý hoàn toàn trên máy
          </div>
        </div>
        <div className="phai">
          {dl && <button className="nut" onClick={() => setMoCauHinh(true)}>Cấu hình lớp{dl.laGoiY ? " (gợi ý)" : ""}</button>}
          <label className="nut" aria-disabled={dangDoc}>
            {dangDoc ? "Đang đọc…" : duAn.banDo ? "Nạp tệp khác" : "Nạp tệp bản đồ (DGN, DXF)"}
            <input ref={inputTep} type="file" accept=".dgn,.dxf,.dwg" disabled={dangDoc} className="an" onChange={(e) => e.target.files?.[0] && void napTep(e.target.files[0])} />
          </label>
          {duAn.banDo && (
            <button className="nut nut-nguy" disabled={dangDoc || !quyen("SUA_HO_SO")} onClick={() => void xoaBanDo()} title="Xóa tệp bản đồ đã nạp để nạp bản đồ mới; hồ sơ hộ giữ nguyên">
              Xóa bản đồ
            </button>
          )}
          {dl && <button className="nut" onClick={() => setHopPhu("GHEP")} title="Các tờ bản đồ, mảnh trích đo của dự án: thêm tờ, chọn tờ dùng, phóng tới tờ">Tờ bản đồ{duAn.banDo?.tepGhep?.length ? ` (${duAn.banDo.tepGhep.filter((t) => !t.an).length + (duAn.banDo.anTepChinh ? 0 : 1)}/${duAn.banDo.tepGhep.length + 1})` : ""}…</button>}
          {dl && <button className="nut" onClick={() => setHopPhu("SO_SANH")} title="So sánh với bản trích đo khác: thửa đổi diện tích, hình dạng, thửa mới/không còn">So sánh bản đồ…</button>}
          {dl && (
            <span className="nhom-nut" style={{ gap: 4 }}>
              <span className="chu-nho mo" style={{ alignSelf: "center" }}>In PDF — khổ:</span>
              <Chon value={khoGiay} onChange={(e) => setKhoGiay(e.target.value as KhoGiay)} aria-label="Khổ giấy PDF"><option value="A3">A3 ngang</option><option value="A4">A4 ngang</option></Chon>
              <span className="chu-nho mo" style={{ alignSelf: "center" }}>phạm vi:</span>
              <Chon value={phamViIn} onChange={(e) => setPhamViIn(e.target.value as "RANH" | "KHUNG" | "VE")} aria-label="Phạm vi in" title="Theo ranh thu hồi (mặc định), đúng khung đang xem, hoặc khung vẽ bằng công cụ “Vẽ khung in” (⎙) trên thanh công cụ bản đồ"><option value="RANH">Theo ranh thu hồi</option><option value="KHUNG">Khung đang xem</option><option value="VE" disabled={!khungIn}>Khung đã vẽ{khungIn ? "" : " (chưa vẽ)"}</option></Chon>
              {khungIn && <button className="nut nut-chu nut-nho" title="Bỏ khung in đã vẽ" onClick={() => { setKhungIn(null); if (phamViIn === "VE") setPhamViIn("RANH"); }}>Bỏ khung in</button>}
              <label className="chu-nho" title="Dùng ảnh vệ tinh trực tuyến làm nền bản in (nguồn, kinh tuyến trục, độ dịch theo mục “Ảnh vệ tinh” trong bảng lớp bản đồ) — cần Internet; chỉ gửi số hiệu ô ảnh"><input type="checkbox" aria-label="Nền ảnh vệ tinh khi xuất PDF" checked={nenVeTinh} onChange={(e) => setNenVeTinh(e.target.checked)} /> Nền ảnh vệ tinh</label>
              <button className="nut" disabled={dangPdf || dangTinhThuHoi} title="Bản đồ tiến độ GPMB tô màu theo hiện trạng hồ sơ, có khung, chú giải, tỷ lệ — dùng báo cáo, họp (không phải trích lục thửa)" onClick={async () => {
                setDangPdf(true);
                try {
                  const nd: NoiDungIn = { dl, tieuDe: "BẢN ĐỒ TIẾN ĐỘ BỒI THƯỜNG, GIẢI PHÓNG MẶT BẰNG", phuDe: `Dự án: ${duAn.ten} — ${duAn.xa}`, ttThua, thuHoi, khoaThua, ranh: [...vungDs.map((v) => v.vong), ...ranhVe], ngay: new Date().toLocaleDateString("vi-VN"), thuaDaGiaoCdt, phamVi: phamViIn === "KHUNG" ? (khungNhin.current ?? undefined) : phamViIn === "VE" ? (khungIn ?? undefined) : undefined };
                  if (nenVeTinh) {
                    const c = docCaiDatAnhNen(duAnId);
                    // Chỉ dùng khi đã bật ảnh vệ tinh trên bản đồ (đã đồng ý dùng ảnh trực tuyến, đã chỉnh khớp)
                    if (!c.bat) throw new Error("Bật “Ảnh vệ tinh (trực tuyến)” trên bản đồ, kiểm tra ảnh khớp thửa, rồi xuất lại");
                    const ng = nguonAnh(c);
                    nd.anhNen = await dungAnhNenIn(phamViKhung(nd, KHO_GIAY[khoGiay]), { url: ng.url, ghiNguon: ng.ghiNguon, mucToiDa: c.mucToiDa ? Math.min(c.mucToiDa, ng.mucToiDa) : ng.mucToiDa, he: { kinhTuyenTruc: c.kt, mui: c.mui }, dx: c.dx, dy: c.dy, doMo: c.doMo });
                    if (nd.anhNen.soThieu) bao(`${nd.anhNen.soThieu}/${nd.anhNen.soO} ô ảnh không tải được — để trắng`, "loi");
                  }
                  const pdf = await xuatPdfBanDo(nd, khoGiay);
                  if (await taiXuong(pdf, `Ban-do-tien-do_${tenTep(duAn.ten, 60)}_${khoGiay}${phamViIn !== "RANH" ? "_vung-chon" : ""}${nd.anhNen ? "_ve-tinh" : ""}.pdf`, "application/pdf")) bao("Đã xuất PDF bản đồ tiến độ");
                } catch (e) {
                  bao((e as Error).message, "loi");
                } finally {
                  setDangPdf(false);
                }
              }}>{dangPdf ? "Đang xuất…" : "Xuất PDF tiến độ"}</button>
            </span>
          )}
          {dl && thuHoi.size > 0 && !dangTinhThuHoi && (() => {
            // BĐ-12: phần thửa thu hồi kèm thuộc tính, tọa độ giữ hệ của tệp gốc — trả đơn vị đo đạc, chồng lên QGIS / MicroStation
            const dsX: ThuaXuat[] = dl.kq.thua.map((t, i) => ({ thua: t, thuHoi: thuHoi.get(t.ma + "#" + i)!, maHoSo: daLienKet.get(t.ma)?.ma, hienTrang: ttThua.has(t.ma) ? TT_GPMB[ttThua.get(t.ma)!].ten : undefined })).filter((x) => x.thuHoi);
            if (!locThuHoi(dsX).length) return null;
            const ten = `Thua-thu-hoi_${tenTep(duAn.ten, 60)}`;
            return (
              <span className="nhom-nut" title="Phần thửa thu hồi (giao với ranh GPMB / thửa đã chọn) kèm tờ, thửa, mã hồ sơ, DT thu hồi, hiện trạng; tọa độ theo hệ của tệp bản đồ gốc — không gồm họ tên">
                <button className="nut nut-nho" onClick={() => void taiXuong(new TextEncoder().encode(geoJsonThuHoi(dsX, duAn.ten)), `${ten}.geojson`, "application/geo+json")}>Xuất GeoJSON</button>
                <button className="nut nut-nho" onClick={() => void taiXuong(new TextEncoder().encode(dxfThuHoi(dsX)), `${ten}.dxf`, "application/dxf")}>Xuất DXF</button>
              </span>
            );
          })()}
          {dl && <button className="nut nut-chinh" disabled={dangTinhThuHoi} title={dangTinhThuHoi ? "Đang tính diện tích thu hồi theo phạm vi vừa chọn — chờ vài giây" : undefined} onClick={() => (coPhamVi ? setTaoHo(true) : setThieuPhamVi(true))}>Tạo hồ sơ từ thửa thu hồi</button>}
        </div>
      </div>
      {loi && <div className="thong-bao thong-bao-do">{loi}</div>}
      {dl && (() => {
        // N-02 (docs/24): dải 5 bước cho người mới — làm theo thứ tự, bấm để mở đúng chỗ
        const lech = soLechPl21;
        const cuon = (nhan: string, muc: string) => {
          setAnPhai(false);
          setMoMuc((m) => ({ ...m, [muc]: true }));
          setTimeout(() => document.querySelector(`[aria-label="${nhan}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
        };
        const buoc: { ten: string; xong: boolean; goiY: string; bam?: () => void }[] = [
          { ten: "Nạp tờ bản đồ", xong: true, goiY: "Đã nạp. Nhiều tờ: nút “Tờ bản đồ…” → Thêm tờ bản đồ", bam: () => setHopPhu("GHEP") },
          { ten: "Chốt cấu hình lớp", xong: !dl.laGoiY, goiY: dl.laGoiY ? "Cấu hình lớp đang là gợi ý — mở, kiểm tra từng vai trò lớp rồi Lưu" : "Đã chốt", bam: () => setMoCauHinh(true) },
          { ten: "Đối chiếu Phụ lục 21", xong: lech === 0, goiY: lech ? `Còn ${lech} lớp lệch Phụ lục 21 chưa xác nhận` : "Không còn lớp lệch chưa xác nhận", bam: () => cuon("Đối chiếu Phụ lục 21", "kiem-tra") },
          { ten: "Chọn phạm vi thu hồi", xong: coPhamVi, goiY: coPhamVi ? "Đã có phạm vi thu hồi" : "Chọn vùng ranh GPMB hoặc chọn thửa ở thẻ Phạm vi thu hồi", bam: () => cuon("Phạm vi thu hồi", "pham-vi") },
          { ten: "Tạo hồ sơ", xong: daLienKet.size > 0, goiY: daLienKet.size ? `${daLienKet.size} thửa đã có hồ sơ` : "Tạo hồ sơ hộ từ các thửa thu hồi", bam: () => dangTinhThuHoi ? undefined : (coPhamVi ? setTaoHo(true) : setThieuPhamVi(true)) },
        ];
        const dau = buoc.findIndex((b) => !b.xong);
        return (
          <ol className="buoc-ban-do" aria-label="Các bước làm trên bản đồ" data-buoc-ban-do>
            {buoc.map((b, i) => (
              <li key={b.ten} className={b.xong ? "xong" : i === dau ? "hien-tai" : ""}>
                <button type="button" title={b.goiY} onClick={b.bam}><span className="so">{b.xong ? "✓" : i + 1}</span>{b.ten}</button>
              </li>
            ))}
          </ol>
        );
      })()}
      {dl && duAn.banDo && thamChieuThieu(dl, duAn.banDo).length > 0 && (
        <div className="thong-bao thong-bao-vang" style={{ marginBottom: 12 }}>
          Bản đồ nhắc tới tệp chưa nạp (có thể là tờ tham chiếu — phần mềm không dựng tham chiếu ngoài): {thamChieuThieu(dl, duAn.banDo).map((x) => x.ten).join(", ")}.{" "}
          <button className="nut nut-chu nut-nho" onClick={() => setHopPhu("GHEP")}>Thêm tờ bản đồ…</button>
        </div>
      )}
      {dl && dl.laGoiY && dl.ghiChuGoiY.length > 0 && (
        <details className="thong-bao thong-bao-vang" style={{ marginBottom: 12 }}>
          <summary style={{ cursor: "pointer" }}>
            <b>Cấu hình lớp đang dùng là gợi ý, chưa được chốt</b> — phần mềm tự đoán lớp nào là ranh thửa, số thửa, ranh thu hồi; cán bộ kiểm tra rồi chốt.{" "}
            <button className="nut nut-chu nut-nho" onClick={(e) => { e.preventDefault(); setMoCauHinh(true); }}>Xem và chốt</button>{" "}
            <span className="mo chu-nho">(bấm để xem {dl.ghiChuGoiY.length} ghi chú nhận dạng)</span>
          </summary>
          <ul className="mt-4 mb-0">{dl.ghiChuGoiY.map((g, i) => <li key={i}>{g}</li>)}</ul>
        </details>
      )}
      {dangDoc && tepDangDoc && <ChoNapBanDo key={tepDangDoc} tenTep={tepDangDoc} nhanDangLai buoc={buocNap} huy={() => huyNap.current?.abort()} />}
      {!dl && !loi && duAn.banDo && !tepDangDoc && <ChoNapBanDo tenTep={duAn.banDo.tenTep} nhanDangLai={!duAn.banDo.cauHinh && duAn.banDo.goiYLuu?.khoa !== khoaTepBanDo(duAn.banDo)} buoc={buocNap} />}
      {!dl && !loi && !duAn.banDo && (
        <div className="the the-than" style={{ textAlign: "center", padding: 50 }}>
          <h2>Nạp bản đồ DGN (MicroStation V7, V8/V8i) hoặc DXF (AutoCAD)</h2>
          <p className="mo">Phần mềm khép thửa từ đường ranh, đọc nhãn số tờ, số thửa, loại đất, diện tích, chủ sử dụng (phông TCVN3 hoặc Unicode). Kết quả là dữ liệu đề xuất để cán bộ kiểm tra.</p>
          <p className="mo chu-nho">Lớp mặc định: ranh thửa 10 · nhãn thửa 13 · số thửa 4 · số tờ 5 · chủ sử dụng 6 · ranh GPMB 30. Bản đồ lập bằng gCadas: phần mềm tự nhận nút thuộc tính thửa; cán bộ xem và chốt ở “Cấu hình lớp”.</p>
          <p className="mo chu-nho">Tệp DXF: lớp tên là số (“10”, “Level 10”) giữ số đó, lớp tên chữ đánh số từ 1000 (xem tên ở “Cấu hình lớp”). Tệp DWG chưa đọc trực tiếp — lưu sang DXF (AutoCAD: Save As → DXF, hoặc ODA File Converter) rồi nạp.</p>
        </div>
      )}
      {dl && (
        <div className={`ban-do-khung${anPhai ? " an-phai" : ""}`}>
          <KhungVe key={khoaNap} khungNhin={khungNhin} khungIn={khungIn} datKhungIn={(r) => { setKhungIn(r); if (r) setPhamViIn("VE"); }} xaDuAn={duAn.xa} dl={dl} vungChon={maVungChon} thuHoi={thuHoi} khoaThua={khoaThua} chon={chon} setChon={setChon} daLienKet={daLienKet} ttThua={ttThua} thuaDaGiaoCdt={thuaDaGiaoCdt} bamThua={cheDoChonThua && quyen("SUA_HO_SO") ? batTatThua : undefined} thuaChon={thuaChon} khoaLuu={duAnId} ranhThem={ranhVe} luuVung={quyen("SUA_HO_SO") ? luuRanhVe : undefined} batVeVung={veRanh} quet={(ds, them) => setQuet(new Set([...(them ? quet : []), ...ds.map(khoaThua)]))} thuaQuet={quet} phongToi={phongToi} lopPhu={lopPhu} batGhiChu={batGhiChu} tuyenGia={tuyenGia}
            themGhiChu={quyen("SUA_HO_SO") ? (loai, diem) => setGhiChuMoi({ loai, diem }) : undefined}
            luuDo={quyen("SUA_HO_SO") ? (loai, diem, giaTri) => void luuBanDoDa({ ketQuaDo: [...lopPhu.ketQuaDo, taoKetQuaDo(lopPhu.ketQuaDo, loai, diem, giaTri, nguoiDung)] }) : undefined} />
          {anPhai ? (
            <button type="button" className="nut nut-nho bd-mo-phai" aria-label="Mở bảng bên phải" aria-expanded={false} title="Mở bảng bên phải (tìm thửa, kiểm tra bản đồ, phạm vi thu hồi, danh sách thửa)" onClick={() => setAnPhai(false)}>
              <span aria-hidden>◂</span><span className="bd-mo-phai-chu">Bảng thông tin</span>
            </button>
          ) : (
          <div className="ben-phai">
            <div className="nhom-nut">
              <button type="button" className="nut nut-nho" aria-label="Thu gọn bảng bên phải" aria-expanded title="Thu gọn bảng bên phải — bản đồ rộng hết khung" onClick={() => setAnPhai(true)}>▸</button>
              <TimThua dl={dl} daLienKet={daLienKet} chon={(t) => { setChon(t); setPhongToi({ vong: t.vong, n: Date.now() }); }} /></div>
            {quet.size > 0 && <TheVungChon xoa={quyen("SUA_HO_SO") ? (ds) => void xoaThua(ds) : undefined} ganSoTo={quyen("SUA_HO_SO") ? (ds, v) => void ganSoTo(ds, v) : undefined} duAn={duAn} dl={dl} chon={quet} boChon={() => setQuet(new Set())} thuHoi={thuHoi} khoaThua={khoaThua} daLienKet={daLienKet} ttThua={ttThua} />}
            {(duAn.banDo?.thuaXoa?.length ?? 0) > 0 && <TheThuaXoa ds={duAn.banDo!.thuaXoa!} sua={quyen("SUA_HO_SO")} khoiPhuc={(id) => void khoiPhucThua(id === null ? () => false : (x) => x.ma + x.ngay !== id)} />}
            <MucBenPhai ma="ly-trinh" ten="Tim tuyến, lý trình" tomTat="tính lý trình từ tim tuyến, chọn thửa theo lý trình" mo={moMuc} datMo={setMoMuc} macDinh={false}>
            {quyen("SUA_HO_SO") && (
              <div className="the co-dinh" aria-label="Tim tuyến">
                <div className="the-dau"><h3>Tim tuyến → lý trình</h3><div className="phai"><button className="nut nut-nho" onClick={() => setMoTimTuyen(true)}>Tính lý trình từ tim tuyến…</button></div></div>
              </div>
            )}
            {moTimTuyen && <HopTimTuyen dl={dl} hos={hos} dong={() => setMoTimTuyen(false)} />}
            <TheLyTrinhBanDo hos={hos} chonThuaBanDo={(dsHs) => {
              const so = (x: string | null | undefined) => (x ?? "").trim().replace(/^0+(?=\d)/, "");
              const theoMa = new Set(dsHs.map((x) => x.maBanDo).filter(Boolean));
              const theoSo = new Set(dsHs.filter((x) => !x.maBanDo).map((x) => `${so(x.soTo)}/${so(x.soThua)}`));
              const ds = dl.kq.thua.filter((t) => theoMa.has(t.ma) || theoSo.has(`${so(t.soTo)}/${so(t.soThua)}`));
              setQuet(new Set(ds.map(khoaThua)));
              if (ds.length) setPhongToi({ vong: ds.flatMap((t) => t.vong), n: Date.now() });
              return ds.length;
            }} />
            </MucBenPhai>
            <MucBenPhai ma="kiem-tra" ten="Kiểm tra bản đồ" tomTat={dl.laGoiY ? "cấu hình lớp chưa chốt" : soLechPl21 ? `${soLechPl21} lớp lệch Phụ lục 21 chưa xác nhận` : "đã chốt cấu hình lớp, không còn lớp lệch"} mo={moMuc} datMo={setMoMuc} macDinh>
            <KiemTraBanDo dl={dl} coPhamVi={coPhamVi} soVung={dl.kq.vungGpmb.length} moCauHinh={() => setMoCauHinh(true)} ttThua={ttThua} tongThuHoi={coPhamVi ? [...thuHoi.values()].reduce((a, x) => a + x.dienTichThuHoi, 0) : null} />
            <TheDoiChieuPl21 duAn={duAn} dl={dl} xacNhan={quyen("SUA_HO_SO") ? (lech) => void luuBanDoDa({ xacNhanPl21: { lech, ngay: new Date().toISOString(), nguoi: nguoiDung } }) : undefined} />
            <TheChiaTo dl={dl} chon={(ds) => { setQuet(new Set(ds.map(khoaThua))); setPhongToi({ vong: ds.map((t) => t.vong[0]!), n: Date.now(), vua: true }); }} gan={quyen("SUA_HO_SO") ? (n) => void ganSoToNhieu(n) : undefined} hoSo={thuaHoSo} />
            <TheMauCauHinh />
            <RaLoiNhanDien dl={dl} thuHoi={coPhamVi ? thuHoi : null} khoaThua={khoaThua} xemThua={(t) => { setChon(t); setPhongToi({ vong: t.vong, n: Date.now() }); }} xemDiem={(d) => setPhongToi({ vong: [[{ x: d.x - 8, y: d.y - 8 }, { x: d.x + 8, y: d.y - 8 }, { x: d.x + 8, y: d.y + 8 }, { x: d.x - 8, y: d.y + 8 }]], n: Date.now(), vua: true })} moNhanDien={duAn.banDo ? () => setHoiNhanDien(duAn.banDo!.tenTep) : undefined} />
            </MucBenPhai>
            <MucBenPhai ma="pham-vi" ten="Phạm vi thu hồi" tomTat={(coPhamVi ? `${maVungChon.length} vùng · ${thuaChon.size} thửa chọn tay · ${ranhNhap.length} ranh nhập` : "chưa chọn") + (dangTinhThuHoi ? " · đang tính diện tích thu hồi…" : "")} mo={moMuc} datMo={setMoMuc} macDinh>
            <div className="the co-dinh" aria-label="Phạm vi thu hồi">
              <div className="the-dau"><h3>Phạm vi thu hồi</h3><span className="mo chu-nho">{vungDs.length} vùng · {ranhNhap.length} ranh nhập · {thuaChon.size} thửa chọn{lopNgoai !== undefined ? ` (${thuaTheoLop.length} thửa không thuộc lớp ${lopNgoai})` : " tay"}</span></div>
              <div className="the-than" style={{ display: "grid", gap: 6 }}>
                <div className="mo chu-nho">Cách 1 — chọn các vùng ranh GPMB / vùng thửa thu hồi (lớp {dl.cauHinh.ranhGpmb.join(", ")}): phần mềm tính phần giao, phân biệt thu hồi toàn bộ / một phần. Phần mềm không tự chọn — cán bộ chọn theo hồ sơ được duyệt.</div>
                {dl.kq.vungGpmb.length > 0 && (
                  <div className="nhom-nut">
                    <button className="nut nut-nho" disabled={!quyen("SUA_HO_SO")} title="Chỉ chọn tất cả khi toàn bộ vùng trên lớp này đều thuộc phạm vi thu hồi theo hồ sơ được duyệt" onClick={() => { if (dl.kq.vungGpmb.length <= 20 || confirm(`Chọn cả ${dl.kq.vungGpmb.length} vùng trên lớp ${dl.cauHinh.ranhGpmb.join(", ")} làm phạm vi thu hồi?\n\nChỉ đồng ý khi đã đối chiếu: mọi vùng của lớp này đều thuộc phạm vi thu hồi theo hồ sơ được duyệt. Có thể chọn từng vùng bên dưới (bấm “Xem” để xem vị trí).`)) void luuBanDoDa({ vungChonDs: dl.kq.vungGpmb.map((v) => v.ma), vungChon: null }); }}>Chọn tất cả {dl.kq.vungGpmb.length} vùng</button>
                    <button className="nut nut-nho" disabled={!maVungChon.length || !quyen("SUA_HO_SO")} onClick={() => void luuBanDoDa({ vungChonDs: [], vungChon: null })}>Bỏ chọn</button>
                  </div>
                )}
                <div className="ds-vung">
                  {dl.kq.vungGpmb.map((v) => (
                    <label key={v.ma} className="nhom-nut giua-doc">
                      <input type="checkbox" disabled={!quyen("SUA_HO_SO")} checked={maVungChon.includes(v.ma)} onChange={(e) => void luuBanDoDa({ vungChonDs: e.target.checked ? [...maVungChon, v.ma] : maVungChon.filter((m) => m !== v.ma), vungChon: null })} />
                      <span>
                        {(() => { const t = thuaCuaVung.get(v.ma); return t ? <span className="chu-nho" data-vung-thua>Tờ {t.soTo ?? "?"}, thửa {t.soThua ?? "?"}{t.chuSuDung ? ` — ${t.chuSuDung}` : ""} · </span> : <span className="chu-nho mo">Ngoài thửa đã dựng · </span>; })()}
                        <b>{v.dienTich.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} m²</b>{" "}
                        <span className="mo chu-nho">· chu vi {v.chuVi.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} m · {v.nguon === "VUNG_KHEP_KIN" ? "vùng khép kín" : v.nguon === "NOI_HAI_DAU" ? "nối đầu mút hai nét mép tuyến — cán bộ xác nhận" : "khép từ đường"}</span>
                      </span>
                      <button type="button" className="nut nut-chu nut-nho" title="Xem vùng này trên bản đồ" onClick={(e) => { e.preventDefault(); setPhongToi({ vong: v.vong, n: Date.now() }); }}>Xem</button>
                    </label>
                  ))}
                </div>
                {dl.kq.vungGpmb.length === 0 && <div className="thong-bao thong-bao-vang mb-0">Không có vùng khép kín trên lớp {dl.cauHinh.ranhGpmb.join(", ")}. Chọn lớp khác ở <button className="nut nut-chu nut-nho" onClick={() => setMoCauHinh(true)}>Cấu hình lớp</button> hoặc dùng cách 2.</div>}
                <div className="mo chu-nho mt-4">Cách 2 — chọn thửa trực tiếp (thu hồi toàn bộ thửa; thửa thu hồi một phần sửa diện tích trong hồ sơ):</div>
                <div className="nhom-nut">
                  <button className={`nut nut-nho ${cheDoChonThua ? "nut-chinh" : ""}`} disabled={!quyen("SUA_HO_SO")} onClick={() => setCheDoChonThua(!cheDoChonThua)}>{cheDoChonThua ? "Đang chọn thửa — bấm để xong" : "Chọn thửa trên bản đồ"}</button>
                  {dl.kq.thua.some((t) => loaiHienTrangBanDo(t.hienTrangBanDo) === "CHUA") && <button className="nut nut-nho" disabled={!quyen("SUA_HO_SO")} onClick={() => doiThuaChon([...new Set([...thuaChon, ...dl.kq.thua.filter((t) => loaiHienTrangBanDo(t.hienTrangBanDo) === "CHUA").map((t) => t.ma)])])}>+ Thửa ghi "Chưa GPMB/NQH"</button>}
                  {dl.kq.thua.some((t) => loaiHienTrangBanDo(t.hienTrangBanDo)) && <button className="nut nut-nho" disabled={!quyen("SUA_HO_SO")} onClick={() => doiThuaChon([...new Set([...thuaChon, ...dl.kq.thua.filter((t) => loaiHienTrangBanDo(t.hienTrangBanDo)).map((t) => t.ma)])])}>+ Mọi thửa có nhãn hiện trạng</button>}
                  {thuaChon.size > 0 && <button className="nut nut-nho" disabled={!quyen("SUA_HO_SO")} onClick={() => doiThuaChon([])}>Bỏ {thuaChon.size} thửa chọn tay</button>}
                </div>
                {cheDoChonThua && <div className="thong-bao thong-bao-xanh chu-nho mb-0">Bấm vào thửa trên bản đồ (hoặc ô ở bảng thửa) để thêm / bỏ khỏi phạm vi thu hồi.</div>}
                <TheRanhNhap duAn={duAn} dl={dl} veRanh={false} batVe={() => setVeRanh((x) => x + 1)} moCapNhat={() => setCapNhatDt(true)} soDaLienKet={daLienKet.size} />
                {coPhamVi && <TomTatThuHoi thuHoi={thuHoi} />}
                {coPhamVi && <button className="nut nut-nho mt-6" title="Ước tính tiền bồi thường về đất (lập dự án, so sánh tuyến): DT thu hồi × giá NQ 152/2025 theo xã, loại đất trên bản đồ" onClick={() => setUocTinh(true)}>Ước tính kinh phí…</button>}
                {coPhamVi && <TheConLai duAn={duAn} dl={dl} thuHoi={thuHoi} khoaThua={khoaThua} hos={hos} chonThua={setChon} />}
                {coPhamVi && (() => {
                  const trong = dl.kq.thua.filter((t) => (thuHoi.get(khoaThua(t))?.phamVi ?? "NGOAI") !== "NGOAI");
                  const dem = Object.fromEntries(THU_TU_TRANG_THAI.map((t) => [t, 0])) as Record<TrangThaiGpmb, number>;
                  let chuaHoSo = 0;
                  for (const t of trong) { const tt = ttThua.get(t.ma); if (tt) dem[tt]++; else chuaHoSo++; }
                  return (
                    <div style={{ marginTop: 8, borderTop: "1px solid var(--vien)", paddingTop: 8 }}>
                      <div className="chu-nho mo" style={{ marginBottom: 4 }}>Hiện trạng GPMB theo thửa trong ranh ({trong.length} thửa; {chuaHoSo} thửa chưa lập hồ sơ)</div>
                      <PhanBoTrangThai dem={dem} tong={trong.length - chuaHoSo} donVi="thửa" />
                    </div>
                  );
                })()}
              </div>
            </div>
            </MucBenPhai>
            <MucBenPhai ma="ghi-chu" ten="Ghi chú, điểm đo, kết quả đo" tomTat={`${lopPhu.ketQuaDo.length} kết quả đo`} mo={moMuc} datMo={setMoMuc} macDinh={false}>
            <TheGhiChu duAn={duAn} hos={hos} dl={dl} daLienKet={daLienKet} luu={luuBanDoDa} phongToi={(v) => setPhongToi({ vong: v, n: Date.now() })} batCongCu={() => setBatGhiChu((x) => x + 1)} />
            <TheDiemDo duAn={duAn} dl={dl} daLienKet={daLienKet} hos={hos} luu={luuBanDoDa} phongToi={(v) => setPhongToi({ vong: v, n: Date.now() })} />
            <TheKetQuaDo duAn={duAn} luu={luuBanDoDa} phongToi={(v) => setPhongToi({ vong: v, n: Date.now() })} />
            </MucBenPhai>
            {soSanh && (
              <div className="the co-dinh" aria-label="Kết quả so sánh bản đồ">
                <div className="the-dau"><h3>So sánh với {soSanh.tep}</h3><div className="phai"><button className="nut nut-chu nut-nho" onClick={() => setSoSanh(null)}>Tắt</button></div></div>
                <div className="the-than chu-nho">{soSanh.ds.filter((x) => x.trangThai !== "GIONG").length} thửa thay đổi (tô viền trên bản đồ: cam đổi diện tích, vàng đổi hình, xanh thửa mới, đỏ nét đứt thửa không còn) · {soSanh.ds.filter((x) => x.trangThai === "GIONG").length} thửa không đổi</div>
              </div>
            )}
            {!chon && <div className="the gian">
              <div className="the-dau">
                <h3>Thửa</h3>
                <span className="mo chu-nho">{dsThua.length}/{dl.kq.thua.length}</span>
                <div className="phai">
                  <Chon value={loc} onChange={(e) => setLoc(e.target.value as typeof loc)}>
                    <option value="TRONG_RANH">Trong ranh</option>
                    <option value="TAT_CA">Tất cả</option>
                    <option value="CO_CO">Có nghi vấn</option>
                  </Chon>
                </div>
              </div>
              <div className="bang-cuon">
                <table className="bang">
                  <thead><tr><th title="Chọn tay là thửa thu hồi">TH</th><th>Tờ-thửa</th><th>Loại</th><th className="so">DT ghi</th><th className="so">Thu hồi</th><th>Chủ SD</th></tr></thead>
                  <tbody>
                    {dsThua.slice(0, 800).map((t) => {
                      const th = thuHoi.get(khoaThua(t));
                      return (
                        <tr key={khoaThua(t)} data-phim-chon data-ma-thua={t.ma} className={`co-the-chon ${xemLai === t.ma ? "dang-chon" : ""}`} title="Bấm để xem chi tiết và phóng tới thửa trên bản đồ" onClick={() => { setChon(t); setPhongToi({ vong: t.vong, n: Date.now() }); }}>
                          <td onClick={(e) => e.stopPropagation()}><input type="checkbox" disabled={!quyen("SUA_HO_SO")} checked={thuaChon.has(t.ma)} onChange={() => batTatThua(t)} aria-label={`Chọn thửa ${t.soTo ?? "?"}-${t.soThua ?? "?"} là thửa thu hồi`} title="Chọn tay là thửa thu hồi" /></td>
                          <td className="khong-xuong-dong" title={t.soToNhapTay ? "Số tờ nhập tay cho tệp (bản đồ không ghi)" : undefined}>{t.soTo ?? "?"}{t.soToNhapTay ? "*" : ""}-{t.soThua ?? "?"}{t.co.length > 0 && <span className="nhan nhan-vang" style={{ marginLeft: 4 }} title={t.co.map((c) => TEN_CO[c]).join(", ")}>!</span>}</td>
                          <td title={t.loaiDatBanDo ?? undefined}>{t.loaiDatBanDo ? tenDayDu(t.loaiDatBanDo) : "—"}</td>
                          <td className="so">{t.dienTichGhi ?? "—"}</td>
                          <td className="so">{th ? (th.phamVi === "NGOAI" ? "—" : hienSo(th.dienTichThuHoi.toFixed(1))) : ""}</td>
                          <td className="chu-nho">{t.chuSuDung ?? "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>}
            {chon && <ChiTietThua quayLai={() => { setXemLai(chon.ma); setChon(null); }} xoa={quyen("SUA_HO_SO") ? () => void xoaThua([chon]) : undefined} t={chon} th={thuHoi.get(khoaThua(chon))} ho={daLienKet.get(chon.ma)} tt={ttThua.get(chon.ma)} moHo={(h) => di({ ten: "ho", duAnId, hoId: h.id, tab: "thua" })} goiYTuyen={(() => { const g = tuyenGanNhat(tuyenGia, chon.tamNhan); return g ? `${g.t.tuyen} — cách điểm ghi trong phụ biểu NQ 28/2026 khoảng ${Math.round(g.m)} m; giá đất ở ${g.t.vt.map((v, i) => `VT${i + 1} ${v ?? "—"}`).join(", ")} nghìn đ/m² (tham khảo — xác nhận vị trí, tuyến theo hồ sơ địa chính)` : undefined; })()} tomTat={daLienKet.get(chon.ma) ? <TomTatHo duAn={duAn} h={daLienKet.get(chon.ma)!} tt={ttThua.get(chon.ma)} moHo={() => di({ ten: "ho", duAnId, hoId: daLienKet.get(chon.ma)!.id })} /> : undefined} />}
          </div>
          )}
        </div>
      )}
      {dl && dl.ban.canhBao.length > 0 && <div className="mo chu-nho mt-8">Ghi chú đọc tệp: {dl.ban.canhBao.join(" ")}</div>}
      {hoiNhanDien && dl && duAn.banDo && (
        <HopNhanDien
          dl={dl}
          tep={hoiNhanDien}
          soTo={duAn.banDo.soTo ?? ""}
          sua={quyen("SUA_HO_SO")}
          dong={() => setHoiNhanDien(null)}
          moCauHinh={() => { setHoiNhanDien(null); setMoCauHinh(true); }}
          xong={(kq) => void chotNhanDien(kq)}
        />
      )}
      {moCauHinh && dl && duAn.banDo && <HopCauHinhLop dl={dl} sua={quyen("SUA_HO_SO")} soTo={duAn.banDo.soTo ?? ""} coTepGhep={!!duAn.banDo.tepGhep?.length} apDung={(ch, soTo) => void apDungCauHinh(ch, soTo)} dong={() => setMoCauHinh(false)} />}
      {thieuPhamVi && dl && (
        <HopThoai tieuDe="Chưa xác định thửa thu hồi" dong={() => setThieuPhamVi(false)} rong={640} chan={<button className="nut nut-chinh" onClick={() => setThieuPhamVi(false)}>Đã hiểu</button>}>
          <p className="mt-0">Để tạo hồ sơ, phần mềm cần biết thửa nào thuộc diện thu hồi. Chọn một trong hai cách ở mục <b>Phạm vi thu hồi</b> (cột bên phải):</p>
          <ol style={{ lineHeight: 1.7 }}>
            <li><b>Chọn vùng ranh GPMB / vùng thửa thu hồi</b> — {dl.kq.vungGpmb.length ? <>lớp {dl.cauHinh.ranhGpmb.join(", ")} đang có {dl.kq.vungGpmb.length} vùng; tích các vùng cần tính (hoặc "Chọn tất cả").</> : <>lớp {dl.cauHinh.ranhGpmb.join(", ")} chưa có vùng khép kín; mở <b>Cấu hình lớp</b> để chọn lớp chứa ranh GPMB hoặc thửa thu hồi (xem bảng thống kê lớp).</>}</li>
            <li><b>Chọn thửa trực tiếp</b> — bấm "Chọn thửa trên bản đồ" rồi bấm từng thửa, hoặc tích ô ở bảng thửa{dl.kq.thua.some((t) => loaiHienTrangBanDo(t.hienTrangBanDo)) ? ', hoặc thêm các thửa có nhãn "Chưa GPMB/NQH"' : ""}.</li>
          </ol>
          <p className="mo chu-nho">Diện tích thu hồi của thửa chọn trực tiếp mặc định bằng cả thửa; thửa thu hồi một phần sửa trong hồ sơ theo trích đo được duyệt.</p>
        </HopThoai>
      )}
      {ghiChuMoi && dl && <HopGhiChu dl={dl} loai={ghiChuMoi.loai} diem={ghiChuMoi.diem} daLienKet={daLienKet} hos={hos} dong={() => setGhiChuMoi(null)} luu={(g) => void luuBanDoDa({ ghiChu: [...lopPhu.ghiChu, { ...g, id: taoId(), ngay: new Date().toISOString(), nguoi: nguoiDung }] })} />}
      {hopPhu === "GHEP" && duAn.banDo && <HopTepGhep duAn={duAn} dl={dl} dong={() => setHopPhu(null)} phongToi={(r) => setPhongToi({ vong: [[{ x: r.minX, y: r.minY }, { x: r.maxX, y: r.minY }, { x: r.maxX, y: r.maxY }, { x: r.minX, y: r.maxY }]], n: Date.now(), vua: true })} />}
      {hopPhu === "SO_SANH" && dl && <HopSoSanh duAn={duAn} dl={dl} ketQua={setSoSanh} dong={() => setHopPhu(null)} luu={quyen("SUA_HO_SO") ? async (ds) => luuBanDoDa({ soSanh: ds }) : undefined} />}
      {uocTinh && dl && <HopUocTinh duAn={duAn} dl={dl} thuHoi={thuHoi} khoaThua={khoaThua} ranh={[...vungDs.map((v, i) => ({ ten: `Vùng thu hồi trên bản đồ ${i + 1} (${v.ma})`, vong: v.vong })), ...ranhNhap.map((r) => ({ ten: r.ten, vong: r.vong }))]} dong={() => setUocTinh(false)} />}
      {capNhatDt && dl && <HopCapNhatDt duAn={duAn} dl={dl} thuHoi={thuHoi} khoaThua={khoaThua} hos={hos} dong={() => setCapNhatDt(false)} />}
      {taoHo && dl && coPhamVi && (
        <div style={taoHoAn ? { display: "none" } : undefined}>
          <HopTaoHo duAn={duAn} dl={dl} thuHoi={thuHoi} khoaThua={khoaThua} daLienKet={daLienKet} dong={() => { setTaoHo(false); setTaoHoAn(null); }}
            xemThua={(t) => { setTaoHoAn(t); setChon(t); setPhongToi({ vong: t.vong, n: Date.now() }); }} />
        </div>
      )}
      {taoHo && taoHoAn && (
        <div className="thanh-quay-lai" role="status">
          Đang xem thửa <b>{taoHoAn.soTo ?? "?"}-{taoHoAn.soThua ?? "?"}</b>{taoHoAn.chuSuDung ? ` · ${taoHoAn.chuSuDung}` : ""} trên bản đồ
          <button className="nut nut-chinh nut-nho" onClick={() => setTaoHoAn(null)}>← Quay lại danh sách tạo hồ sơ</button>
        </div>
      )}
    </div>
  );
}

/** N-12 (docs/24): một mục gập của cột phải trang Bản đồ — trạng thái mở do cán bộ chọn được giữ, chưa chọn thì theo mặc định của mục. */
function MucBenPhai({ ma, ten, tomTat, macDinh, mo, datMo, children }: { ma: string; ten: string; tomTat?: string; macDinh: boolean; mo: Record<string, boolean>; datMo: (f: (m: Record<string, boolean>) => Record<string, boolean>) => void; children: ReactNode }) {
  const dangMo = mo[ma] ?? macDinh;
  return (
    <details className="muc-gon muc-ben-phai" data-muc-ban-do={ma} open={dangMo} onToggle={(e) => { const o = e.currentTarget.open; if (o !== dangMo) datMo((m) => ({ ...m, [ma]: o })); }}>
      <summary><span className="muc-gon-ten">{ten}</span>{tomTat && <span className="muc-gon-tom-tat chu-nho">{tomTat}</span>}</summary>
      <div className="muc-ben-phai-than">{children}</div>
    </details>
  );
}
