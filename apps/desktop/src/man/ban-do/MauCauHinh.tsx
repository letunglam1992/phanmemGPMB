/**
 * BĐ-27 (1.3.12) — Thẻ "Mẫu cấu hình bản đồ": các mẫu theo đơn vị tư vấn (BĐ-23) đã lưu và mẫu có sẵn; xuất ra tệp .json để dùng
 * ở xã, máy khác; nhập tệp mẫu; xóa mẫu. Mẫu lưu trong kho (máy chủ mạng nội bộ: dùng chung cho mọi máy trạm).
 */
import { useEffect, useRef, useState } from "react";
import { useUngDung } from "../../ung-dung";
import { taiXuong } from "../../tai-xuong";
import { tenTep } from "../../ten-tep";
import { docMauCauHinh, ghiMauCauHinh, MA_MAU_CAU_HINH, MAU_CO_SAN, nhapMauCauHinh, xuatMauCauHinh, type MauCauHinh } from "./du-lieu";

export function TheMauCauHinh() {
  const { kho, quyen, bao } = useUngDung();
  const [mo, setMo] = useState(false);
  const [ds, setDs] = useState<MauCauHinh[]>([]);
  const [lan, setLan] = useState(0);
  const tep = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!mo) return;
    let huy = false;
    void (async () => {
      const kq: MauCauHinh[] = [];
      for (const ma of (await kho.dsMauTuy()).filter((m) => m.startsWith(`${MA_MAU_CAU_HINH}@`))) {
        const x = await kho.docMau(ma);
        try {
          if (x) kq.push(docMauCauHinh(ma.slice(MA_MAU_CAU_HINH.length + 1), x.bytes));
        } catch { /* mẫu hỏng: bỏ qua */ }
      }
      if (!huy) setDs(kq);
    })();
    return () => { huy = true; };
  }, [mo, lan, kho]);
  const sua = quyen("SUA_HO_SO");
  const xuat = async (m: MauCauHinh) => {
    if (await taiXuong(xuatMauCauHinh(m), tenTep(`Mau-cau-hinh-ban-do - ${m.ten}.json`), "application/json")) bao(`Đã xuất mẫu “${m.ten}”`);
  };
  const nhap = async (f: File) => {
    try {
      const m = nhapMauCauHinh(f.name, new Uint8Array(await f.arrayBuffer()));
      if (ds.some((x) => x.ten === m.ten) && !confirm(`Đã có mẫu “${m.ten}”. Ghi đè?`)) return;
      await kho.luuMau(`${MA_MAU_CAU_HINH}@${m.ten}`, ghiMauCauHinh(m), `${m.ten}.json`);
      bao(`Đã nhập mẫu “${m.ten}”${m.donVi ? ` — ${m.donVi}` : ""}`);
      setLan((x) => x + 1);
    } catch (e) {
      bao(`Không nhập được mẫu: ${(e as Error).message}`, "loi");
    } finally {
      if (tep.current) tep.current.value = "";
    }
  };
  const xoa = async (m: MauCauHinh) => {
    if (!confirm(`Xóa mẫu “${m.ten}”? Bản đồ đã nạp không đổi; lần nạp sau không dùng mẫu này.`)) return;
    await kho.xoaMau(`${MA_MAU_CAU_HINH}@${m.ten}`);
    bao(`Đã xóa mẫu “${m.ten}”`);
    setLan((x) => x + 1);
  };
  const lop = (m: MauCauHinh) => `chủ ${m.cauHinh.chuSuDung.join(", ") || "—"}; GPMB ${m.cauHinh.ranhGpmb.join(", ") || "—"}; đo vượt ${m.cauHinh.doVuotRanh?.join(", ") || "—"}`;
  return (
    <div className="the co-dinh" aria-label="Mẫu cấu hình bản đồ">
      <div className="the-dau">
        <h3>Mẫu cấu hình bản đồ</h3>
        <div className="phai"><button className="nut nut-chu nut-nho" aria-expanded={mo} onClick={() => setMo(!mo)}>{mo ? "Thu gọn" : "Xem"}</button></div>
      </div>
      {mo && (
        <div className="the-than chu-nho" style={{ display: "grid", gap: 6 }}>
          <div className="mo">Mẫu theo đơn vị tư vấn đo đạc (lưu ở trình nhập bản đồ). Khi nạp bản đồ, phần mềm thử các mẫu và chọn mẫu dựng được nhiều thửa đủ số thửa nhất. Xuất mẫu ra tệp để dùng ở xã khác.</div>
          <table className="bang">
            <thead><tr><th>Mẫu</th><th>Đơn vị tư vấn</th><th>Lớp</th><th>Lớp lệch PL 21</th><th></th></tr></thead>
            <tbody>
              {[...ds, ...MAU_CO_SAN].map((m) => (
                <tr key={`${m.coSan ? "s" : "k"}-${m.ten}`}>
                  <td>{m.ten}{m.coSan ? " (có sẵn)" : ""}</td>
                  <td>{m.donVi ?? "—"}</td>
                  <td>{lop(m)}</td>
                  <td>{m.lechDaXacNhan?.length ?? 0}</td>
                  <td className="nhom-nut">
                    <button className="nut nut-chu nut-nho" aria-label={`Xuất mẫu ${m.ten}`} onClick={() => void xuat(m)}>Xuất</button>
                    {sua && !m.coSan && <button className="nut nut-chu nut-nho" aria-label={`Xóa mẫu ${m.ten}`} onClick={() => void xoa(m)}>Xóa</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {sua && (
            <label className="nut nut-nho" style={{ justifySelf: "start" }}>
              Nhập mẫu (.json)
              <input ref={tep} type="file" accept=".json,application/json" aria-label="Tệp mẫu cấu hình" hidden onChange={(e) => e.target.files?.[0] && void nhap(e.target.files[0])} />
            </label>
          )}
        </div>
      )}
    </div>
  );
}
