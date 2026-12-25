/** 1.4.5 (S5) — Hộp so sánh hai bộ chính sách: tham số, đơn giá, giá đất (so-sanh-bo.ts); xuất Excel. */
import { useEffect, useState } from "react";
import { HopThoai } from "./chung";
import { Chon } from "./Chon";
import { BO_CHINH_SACH, donGiaTheoBo, napBangGiaDatTheoBo, napDonGia } from "../du-lieu";
import { tenBoChinhSach } from "../goi-chinh-sach";
import { TEN_LOAI_KHAC, soSanhBangGiaDat, soSanhDonGia, soSanhThamSo, type DongKhac } from "../so-sanh-bo";
import { taiVe, tenAnToan } from "../xuat-excel/chung";

export function HopSoSanhBo({ dong }: { dong: () => void }) {
  const ds = Object.keys(BO_CHINH_SACH);
  const [a, setA] = useState(ds[0] ?? "");
  const [b, setB] = useState(ds[ds.length - 1] ?? "");
  const [kq, setKq] = useState<DongKhac[] | null>(null);
  const [loc, setLoc] = useState("");
  const [nhom, setNhom] = useState("");
  useEffect(() => {
    let huy = false;
    setKq(null);
    void (async () => {
      const san = await napDonGia();
      const [ga, gb] = await Promise.all([napBangGiaDatTheoBo(a), napBangGiaDatTheoBo(b)]);
      const r = [...soSanhThamSo(BO_CHINH_SACH[a], BO_CHINH_SACH[b]), ...soSanhDonGia(donGiaTheoBo(a, san), donGiaTheoBo(b, san)), ...(ga === gb ? [] : soSanhBangGiaDat(ga, gb))];
      if (!huy) setKq(r);
    })();
    return () => { huy = true; };
  }, [a, b]);
  const dsNhom = kq ? [...new Set(kq.map((d) => d.nhom))] : [];
  const hienThi = (kq ?? []).filter((d) => (!nhom || d.nhom === nhom) && (!loc || `${d.khoa} ${d.cu} ${d.moi}`.toLowerCase().includes(loc.toLowerCase())));
  const xuat = async () => {
    if (!kq) return;
    const { default: Excel } = await import("exceljs");
    const wb = new Excel.Workbook();
    wb.creator = "GPMB Sơn La";
    const ws = wb.addWorksheet("So sanh bo chinh sach");
    ws.addRow([`SO SÁNH BỘ CHÍNH SÁCH: ${tenBoChinhSach(a)} (${a}) → ${tenBoChinhSach(b)} (${b})`]).font = { bold: true, size: 13 };
    ws.addRow(["Dữ liệu trong phần mềm — đối chiếu văn bản gốc trước khi áp dụng."]).font = { italic: true };
    ws.addRow(["Nhóm", "Mục", "Loại", "Bộ cũ", "Bộ mới"]).font = { bold: true };
    for (const d of kq) ws.addRow([d.nhom, d.khoa, TEN_LOAI_KHAC[d.loai], d.cu, d.moi]);
    [24, 50, 12, 60, 60].forEach((w, i) => (ws.getColumn(i + 1).width = w));
    await taiVe(wb, `So-sanh-bo-chinh-sach_${tenAnToan(a)}_${tenAnToan(b)}.xlsx`);
  };
  return (
    <HopThoai tieuDe="So sánh hai bộ chính sách" dong={dong} rong={1150}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <Chon aria-label="Bộ chính sách cũ" value={a} onChange={(e) => setA(e.target.value)}>{ds.map((k) => <option key={k} value={k}>{tenBoChinhSach(k)} ({k})</option>)}</Chon>
        <span>→</span>
        <Chon aria-label="Bộ chính sách mới" value={b} onChange={(e) => setB(e.target.value)}>{ds.map((k) => <option key={k} value={k}>{tenBoChinhSach(k)} ({k})</option>)}</Chon>
        <Chon aria-label="Nhóm khác biệt" value={nhom} onChange={(e) => setNhom(e.target.value)}><option value="">Mọi nhóm</option>{dsNhom.map((n) => <option key={n}>{n}</option>)}</Chon>
        <input aria-label="Lọc khác biệt" placeholder="Lọc theo mục, giá trị…" value={loc} onChange={(e) => setLoc(e.target.value)} />
        <button className="nut nut-nho" disabled={!kq?.length} onClick={() => void xuat()}>Xuất Excel</button>
      </div>
      {!kq ? <div className="trong">Đang so sánh…</div> : (
        <>
          <p className="chu-nho mo" data-tom-tat-so-sanh>
            {kq.length ? `${kq.length} khác biệt: ${dsNhom.map((n) => `${n} ${kq.filter((d) => d.nhom === n).length}`).join(" · ")}` : "Hai bộ giống nhau (tham số, đơn giá, giá đất)."} Dữ liệu trong phần mềm — đối chiếu văn bản gốc trước khi áp dụng; chênh lệch tiền từng hộ xem ở Thông tin dự án → Chuyển sang bộ khác.
          </p>
          <div className="bang-cuon" style={{ maxHeight: "58vh" }}>
            <table className="bang" data-bang-so-sanh-bo>
              <thead><tr><th>Nhóm</th><th>Mục</th><th>Loại</th><th>Bộ cũ</th><th>Bộ mới</th></tr></thead>
              <tbody>
                {hienThi.slice(0, 1000).map((d, i) => (
                  <tr key={i}><td className="chu-nho">{d.nhom}</td><td className="chu-nho" style={{ wordBreak: "break-word" }}>{d.khoa}</td><td><span className={`nhan ${d.loai === "BO" ? "nhan-do" : d.loai === "THEM" ? "nhan-xanh" : "nhan-vang"}`}>{TEN_LOAI_KHAC[d.loai]}</span></td><td className="chu-nho" style={{ wordBreak: "break-word" }}>{d.cu}</td><td className="chu-nho" style={{ wordBreak: "break-word" }}>{d.moi}</td></tr>
                ))}
              </tbody>
            </table>
            {hienThi.length > 1000 && <p className="mo chu-nho">Hiện 1.000/{hienThi.length} dòng — lọc thêm hoặc xuất Excel để xem đủ.</p>}
          </div>
        </>
      )}
    </HopThoai>
  );
}
