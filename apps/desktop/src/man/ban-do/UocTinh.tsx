/**
 * 1.4.5 (S4) — Hộp "Ước tính kinh phí GPMB từ bản đồ" (lập dự án, so sánh phương án tuyến). Tính ở uoc-tinh-kinh-phi.ts.
 * Xã của từng thửa: theo ranh giới xã (sau sắp xếp 2025) chứa tâm thửa; không nạp được ranh xã → xã của dự án.
 * So sánh theo ranh: mỗi ranh (vùng thu hồi trên bản đồ, ranh nhập) tính riêng — dùng để so tuyến A/B khi nhập mỗi phương án tuyến là một ranh.
 */
import { useEffect, useMemo, useState } from "react";
import { D, dinhDang } from "@gpmb/core";
import { tinhDienTichThuHoi, type DienTichThuHoi, type Diem, type ThuaBanDo } from "@gpmb/gis";
import type Decimal from "decimal.js";
import type ExcelJS from "exceljs";
import { HopThoai } from "../../thanh-phan/chung";
import { useUngDung } from "../../ung-dung";
import type { DuAn } from "../../mo-hinh";
import { napBangGiaDatTheoBo, type BangGiaDat } from "../../du-lieu";
import { homNayIso } from "../../trang-thai";
import { tenDayDu } from "../../van-ban/loai-dat";
import { tongKhoanNhap, uocTinhKinhPhiDat, type KetQuaUocTinh, type KhoanNhapUocTinh, type ThuaUocTinh } from "../../uoc-tinh-kinh-phi";
import { taiVe, tenAnToan } from "../../xuat-excel/chung";
import { chieuRanhXa, napRanhXa, xaChua, type RanhXa } from "./ranh-xa";
import { docCaiDatAnhNen } from "./khung-ve-chung";
import type { DuLieuBanDo } from "./du-lieu";

const d0 = (x: Decimal) => dinhDang(x, 0);
const TEN_TT = { CO_GIA: "Có giá", KHOANG: "Khoảng giá (theo tuyến, vị trí)", THIEU: "Thiếu căn cứ" } as const;

export function HopUocTinh(p: { duAn: DuAn; dl: DuLieuBanDo; thuHoi: Map<string, DienTichThuHoi>; khoaThua: (t: ThuaBanDo) => string; ranh: { ten: string; vong: Diem[][] }[]; dong: () => void }) {
  const { luuDuAn, quyen } = useUngDung();
  const [bang, setBang] = useState<BangGiaDat | null>(null);
  const [ranhXa, setRanhXa] = useState<RanhXa[] | null | "LOI">(null);
  const [loi, setLoi] = useState("");
  const [khoan, setKhoan] = useState<KhoanNhapUocTinh[]>(p.duAn.uocTinhKinhPhi?.khoan ?? []);
  const [theoRanh, setTheoRanh] = useState<{ ten: string; kq: KetQuaUocTinh }[] | null>(null);
  const [dangTinh, setDangTinh] = useState(false);
  useEffect(() => {
    let huy = false;
    napBangGiaDatTheoBo(p.duAn.boChinhSach, homNayIso()).then((b) => !huy && setBang(b)).catch((e) => !huy && setLoi(String((e as Error).message ?? e)));
    const he = docCaiDatAnhNen(p.duAn.id);
    napRanhXa().then((t) => !huy && setRanhXa(chieuRanhXa(t, { kinhTuyenTruc: he.kt, mui: he.mui }))).catch(() => !huy && setRanhXa("LOI"));
    return () => { huy = true; };
  }, [p.duAn.boChinhSach, p.duAn.id]);

  const xaCua = useMemo(() => (t: ThuaBanDo) => (Array.isArray(ranhXa) ? xaChua(ranhXa, t.tamNhan)?.ten : undefined) ?? p.duAn.xa, [ranhXa, p.duAn.xa]);
  const dsThua = (th: (t: ThuaBanDo, i: number) => DienTichThuHoi | undefined): ThuaUocTinh[] =>
    p.dl.kq.thua.flatMap((t, i) => { const x = th(t, i); return x && x.phamVi !== "NGOAI" && x.dienTichThuHoi > 0 ? [{ loaiDat: t.loaiDatBanDo, dienTich: x.dienTichThuHoi, xa: xaCua(t) }] : []; });
  const kq = useMemo(() => (bang && ranhXa ? uocTinhKinhPhiDat(dsThua((t) => p.thuHoi.get(p.khoaThua(t))), bang, p.duAn.heSoGiaDat) : null), [bang, ranhXa, p.thuHoi]); // eslint-disable-line react-hooks/exhaustive-deps
  const nhap = tongKhoanNhap(khoan);

  const soSanh = () => {
    if (!bang) return;
    setDangTinh(true);
    setTimeout(() => {
      setTheoRanh(p.ranh.map((r) => { const th = tinhDienTichThuHoi(p.dl.kq.thua, [r.vong]); return { ten: r.ten, kq: uocTinhKinhPhiDat(dsThua((_t, i) => th[i]), bang, p.duAn.heSoGiaDat) }; }));
      setDangTinh(false);
    }, 0);
  };
  const luuKhoan = async () => { if (await luuDuAn({ ...p.duAn, uocTinhKinhPhi: { khoan } })) setLoi(""); };
  const daDoi = JSON.stringify(khoan) !== JSON.stringify(p.duAn.uocTinhKinhPhi?.khoan ?? []);

  const xuat = async () => {
    if (!kq || !bang) return;
    const { default: Excel } = await import("exceljs");
    const wb: ExcelJS.Workbook = new Excel.Workbook();
    wb.creator = "GPMB Sơn La";
    const ws = wb.addWorksheet("Uoc tinh", { pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    ws.addRow([`ƯỚC TÍNH KINH PHÍ BỒI THƯỜNG VỀ ĐẤT TỪ BẢN ĐỒ — ${p.duAn.ten}`]).font = { bold: true, size: 13 };
    ws.addRow([`Bảng giá: ${bang.van_ban}; ngày ước tính ${homNayIso().split("-").reverse().join("/")}. Số liệu THAM KHẢO cho lập dự án — không thay phương án bồi thường.`]).font = { italic: true };
    ws.addRow([]);
    ws.addRow(["Xã, phường", "Loại đất", "Số thửa", "DT thu hồi (m²)", "Đơn giá (đ/m²)", "Thành tiền (đ)", "Tình trạng", "Nguồn giá / ghi chú"]).font = { bold: true };
    for (const n of kq.nhom) ws.addRow([n.xa, `${n.loaiDat} – ${tenDayDu(n.loaiDat)}`, n.soThua, n.dienTich.toNumber(), n.donGia?.toNumber() ?? (n.khoang ? `${d0(n.khoang.min)} – ${d0(n.khoang.max)}` : ""), n.thanhTien?.toNumber() ?? (n.khoang ? `${d0(n.khoang.tienMin)} – ${d0(n.khoang.tienMax)}` : ""), TEN_TT[n.trangThai], n.nguon]);
    ws.addRow([]);
    ws.addRow(["Cộng đất có giá", "", "", kq.dtCoGia.toNumber(), "", kq.tongCoGia.toNumber()]).font = { bold: true };
    if (kq.dtKhoang.gt(0)) ws.addRow(["Đất theo tuyến, vị trí (khoảng)", "", "", kq.dtKhoang.toNumber(), "", `${d0(kq.khoangMin)} – ${d0(kq.khoangMax)}`]);
    if (kq.dtThieu.gt(0)) ws.addRow(["Thiếu căn cứ (không cộng)", "", "", kq.dtThieu.toNumber()]);
    ws.addRow([]);
    ws.addRow(["Khoản người dùng nhập (tài sản, hỗ trợ, TĐC, chi phí…)", "", "", "", "", "Số tiền (đ)", "Căn cứ"]).font = { bold: true };
    for (const k of khoan) ws.addRow([k.noiDung, "", "", "", "", k.soTien ? D(k.soTien.replace(/\./g, "").replace(",", ".")).toNumber() : "", k.canCu || "Thiếu căn cứ — không cộng"]);
    ws.addRow(["Tổng ước tính (đất có giá + khoản có căn cứ)", "", "", "", "", kq.tongCoGia.plus(nhap.tong).toNumber()]).font = { bold: true };
    if (theoRanh) {
      const w2 = wb.addWorksheet("So sanh theo ranh");
      w2.addRow(["Ranh / phương án tuyến", "DT có giá (m²)", "Tiền đất có giá (đ)", "DT theo tuyến, vị trí (m²)", "Khoảng (đ)", "DT thiếu căn cứ (m²)"]).font = { bold: true };
      for (const r of theoRanh) w2.addRow([r.ten, r.kq.dtCoGia.toNumber(), r.kq.tongCoGia.toNumber(), r.kq.dtKhoang.toNumber(), r.kq.dtKhoang.gt(0) ? `${d0(r.kq.khoangMin)} – ${d0(r.kq.khoangMax)}` : "", r.kq.dtThieu.toNumber()]);
      w2.columns.forEach((c) => (c.width = 22));
    }
    [16, 26, 8, 14, 16, 18, 22, 70].forEach((w, i) => (ws.getColumn(i + 1).width = w));
    [4, 5, 6].forEach((c) => (ws.getColumn(c).numFmt = "#,##0"));
    await taiVe(wb, `Uoc-tinh-kinh-phi_${tenAnToan(p.duAn.ten)}.xlsx`);
  };

  return (
    <HopThoai tieuDe="Ước tính kinh phí bồi thường về đất từ bản đồ" dong={p.dong} rong={1100}>
      <div className="thong-bao thong-bao-xanh chu-nho" data-uoc-tinh-luu-y>
        Số liệu <b>tham khảo</b> cho lập, so sánh dự án: diện tích thu hồi hình học × giá đất {bang?.van_ban ?? "NQ 152/2025/NQ-HĐND"} theo xã, loại đất ghi trên bản đồ{p.duAn.heSoGiaDat && !D(p.duAn.heSoGiaDat.heSo).eq(1) ? ` × hệ số ${p.duAn.heSoGiaDat.heSo} (${p.duAn.heSoGiaDat.vanBan})` : ""}.
        Đất ở, TMDV, SXKD giá theo tuyến, vị trí — chỉ nêu khoảng của xã. Tài sản, cây trồng, hỗ trợ, TĐC không tự ước tính theo tỷ lệ (không có căn cứ) — nhập số tiền kèm căn cứ ở dưới.
        {ranhXa === "LOI" && " Không nạp được ranh giới xã — mọi thửa tính theo xã của dự án."}
      </div>
      {loi && <div className="thong-bao thong-bao-do">{loi}</div>}
      {!kq ? <div className="trong">Đang nạp bảng giá đất, ranh giới xã…</div> : (
        <>
          <div className="bang-cuon" style={{ maxHeight: "36vh" }}>
            <table className="bang" data-bang-uoc-tinh>
              <thead><tr><th>Xã, phường</th><th>Loại đất</th><th className="so">Số thửa</th><th className="so">DT thu hồi (m²)</th><th className="so">Đơn giá (đ/m²)</th><th className="so">Thành tiền (đ)</th><th>Nguồn giá / ghi chú</th></tr></thead>
              <tbody>
                {kq.nhom.map((n) => (
                  <tr key={n.xa + n.loaiDat} data-tt={n.trangThai}>
                    <td>{n.xa}</td><td>{n.loaiDat} – {tenDayDu(n.loaiDat)}</td><td className="so">{n.soThua}</td><td className="so">{dinhDang(n.dienTich, 1)}</td>
                    <td className="so">{n.donGia ? d0(n.donGia) : n.khoang ? `${d0(n.khoang.min)} – ${d0(n.khoang.max)}` : "—"}</td>
                    <td className="so">{n.thanhTien ? d0(n.thanhTien) : n.khoang ? `${d0(n.khoang.tienMin)} – ${d0(n.khoang.tienMax)}` : <span className="nhan nhan-do">Thiếu căn cứ</span>}</td>
                    <td className="chu-nho">{n.nguon}</td>
                  </tr>
                ))}
                {!kq.nhom.length && <tr><td colSpan={7} className="trong">Chưa có thửa trong phạm vi thu hồi</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="luoi luoi-3 mt-10" data-tong-uoc-tinh>
            <div><div className="chu-nho mo">Đất có giá ({dinhDang(kq.dtCoGia, 1)} m²)</div><b data-tong-dat>{d0(kq.tongCoGia)} đ</b></div>
            <div><div className="chu-nho mo">Đất theo tuyến, vị trí ({dinhDang(kq.dtKhoang, 1)} m²) — khoảng, không cộng</div><b>{kq.dtKhoang.gt(0) ? `${d0(kq.khoangMin)} – ${d0(kq.khoangMax)} đ` : "—"}</b></div>
            <div><div className="chu-nho mo">Thiếu căn cứ (không cộng)</div><b>{dinhDang(kq.dtThieu, 1)} m²</b></div>
          </div>
          <h4 className="mt-10 mb-0">Khoản nhập kèm căn cứ (tài sản, cây trồng, hỗ trợ, TĐC, chi phí tổ chức…)</h4>
          <table className="bang">
            <tbody>
              {khoan.map((k, i) => (
                <tr key={i}>
                  <td><input aria-label={`Nội dung khoản ${i + 1}`} value={k.noiDung} onChange={(e) => setKhoan(khoan.map((x, j) => (j === i ? { ...x, noiDung: e.target.value } : x)))} /></td>
                  <td><input aria-label={`Số tiền khoản ${i + 1}`} className="o-so" value={k.soTien} placeholder="đồng" onChange={(e) => setKhoan(khoan.map((x, j) => (j === i ? { ...x, soTien: e.target.value } : x)))} /></td>
                  <td style={{ width: "45%" }}><input aria-label={`Căn cứ khoản ${i + 1}`} value={k.canCu} placeholder="Văn bản, cơ sở số liệu (bắt buộc để cộng)" onChange={(e) => setKhoan(khoan.map((x, j) => (j === i ? { ...x, canCu: e.target.value } : x)))} /></td>
                  <td><button className="nut nut-nho" aria-label={`Xóa khoản ${i + 1}`} onClick={() => setKhoan(khoan.filter((_, j) => j !== i))}>✕</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-6" style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
            <button className="nut nut-nho" onClick={() => setKhoan([...khoan, { noiDung: "", soTien: "", canCu: "" }])}>+ Thêm khoản</button>
            <button className="nut nut-nho" disabled={!daDoi || !quyen("SUA_HO_SO")} onClick={() => void luuKhoan()}>Lưu khoản nhập</button>
            {nhap.thieuCanCu > 0 && <span className="chu-nho nhan nhan-do">{nhap.thieuCanCu} khoản chưa ghi căn cứ — không cộng</span>}
          </div>
          <p className="mt-10"><b data-tong-uoc-tinh-chung>Tổng ước tính: {d0(kq.tongCoGia.plus(nhap.tong))} đ</b> <span className="chu-nho mo">(đất có giá + khoản có căn cứ; chưa gồm đất theo tuyến, vị trí và đất thiếu căn cứ)</span></p>
          {p.ranh.length > 1 && (
            <>
              <button className="nut nut-nho" disabled={dangTinh} onClick={soSanh}>{dangTinh ? "Đang tính…" : `So sánh theo từng ranh (${p.ranh.length})`}</button>
              {theoRanh && (
                <table className="bang mt-6" data-so-sanh-ranh>
                  <thead><tr><th>Ranh / phương án tuyến</th><th className="so">DT có giá (m²)</th><th className="so">Tiền đất có giá (đ)</th><th className="so">Theo tuyến, vị trí (đ)</th><th className="so">Thiếu căn cứ (m²)</th></tr></thead>
                  <tbody>{theoRanh.map((r, i) => <tr key={i}><td>{r.ten}</td><td className="so">{dinhDang(r.kq.dtCoGia, 1)}</td><td className="so">{d0(r.kq.tongCoGia)}</td><td className="so">{r.kq.dtKhoang.gt(0) ? `${d0(r.kq.khoangMin)} – ${d0(r.kq.khoangMax)}` : "—"}</td><td className="so">{dinhDang(r.kq.dtThieu, 1)}</td></tr>)}</tbody>
                </table>
              )}
            </>
          )}
          <div className="mt-10" style={{ display: "flex", gap: 6 }}><button className="nut nut-chinh" onClick={() => void xuat()}>Xuất Excel</button></div>
        </>
      )}
    </HopThoai>
  );
}
