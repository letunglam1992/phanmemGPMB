/**
 * BĐ-25 (1.3.12) — Thẻ "Gợi ý chia tờ": bản đồ tổng tuyến ghép nhiều tờ, không ghi số tờ, số thửa lặp → gợi ý các đoạn (mỗi đoạn
 * một tờ, không lặp số thửa); cán bộ xem từng đoạn trên bản đồ, nhập số tờ rồi gán (lưu như "Gán số tờ" theo quét khung).
 */
import { useMemo, useState } from "react";
import { goiYChiaTo, soThuaLap, type ThuaBanDo } from "@gpmb/gis";
import type { DuLieuBanDo } from "./du-lieu";
import { goiYSoToTheoHoSo, type ThuaHoSoTo } from "./so-to-ho-so";

export function TheChiaTo(p: { dl: DuLieuBanDo; chon: (ds: ThuaBanDo[]) => void; gan?: (nhom: { ds: ThuaBanDo[]; soTo: string }[]) => void; hoSo?: ThuaHoSoTo[] }) {
  const chuaTo = useMemo(() => p.dl.kq.thua.filter((t) => !t.soTo), [p.dl]);
  const lap = useMemo(() => soThuaLap(chuaTo), [chuaTo]);
  const doan = useMemo(() => (lap.length >= 3 ? goiYChiaTo(chuaTo) : []), [chuaTo, lap]);
  // 1.3.13: số tờ gợi ý theo hồ sơ hộ đã nhập (số thửa + diện tích khớp)
  const theoHoSo = useMemo(() => (doan.length >= 2 && p.hoSo?.length ? goiYSoToTheoHoSo(doan.map((d) => d.thua.map((k) => chuaTo[k]!)), p.hoSo) : []), [doan, chuaTo, p.hoSo]);
  const [mo, setMo] = useState(false);
  const [so, setSo] = useState<Record<number, string>>({});
  if (doan.length < 2) return null;
  const thuaCua = (i: number) => doan[i]!.thua.map((k) => chuaTo[k]!);
  const daNhap = doan.map((_, i) => i).filter((i) => so[i]?.trim());
  const coGoiY = theoHoSo.map((g, i) => (g && !so[i]?.trim() ? i : -1)).filter((i) => i >= 0);
  return (
    <div className="the co-dinh" aria-label="Gợi ý chia tờ">
      <div className="the-dau">
        <h3>Gợi ý chia tờ</h3>
        <span className="nhan nhan-vang">{doan.length} đoạn · {lap.length} số thửa lặp</span>
        <div className="phai"><button className="nut nut-chu nut-nho" aria-expanded={mo} onClick={() => setMo(!mo)}>{mo ? "Thu gọn" : "Xem"}</button></div>
      </div>
      {mo && (
        <div className="the-than chu-nho" style={{ display: "grid", gap: 6 }}>
          <div className="mo">Bản vẽ ghép nhiều tờ không ghi số tờ. Phần mềm xếp thửa dọc tuyến, chia thành ít đoạn nhất sao cho mỗi đoạn không lặp số thửa, cắt ở chỗ số thửa đánh lại từ nhỏ. Chỉ là gợi ý: bấm “Chọn” để xem đoạn trên bản đồ (tuyến cong, các tờ nằm song song có thể chia sai — khi đó quét khung từng tờ), nhập số tờ theo hồ sơ đo đạc rồi gán.{theoHoSo.length > 0 && " Cột “Theo hồ sơ”: tờ có nhiều thửa trùng cả số thửa lẫn diện tích (lệch ≤ 5%) với hồ sơ hộ đã nhập — chỉ là căn cứ tham khảo."}</div>
          <table className="bang">
            <thead><tr><th>Đoạn</th><th>Số thửa</th><th>Số thửa đất</th>{theoHoSo.length > 0 && <th>Theo hồ sơ</th>}<th>Số tờ</th><th></th></tr></thead>
            <tbody>
              {doan.map((d, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>{d.soNho}–{d.soLon}</td>
                  <td>{d.thua.length}</td>
                  {theoHoSo.length > 0 && (
                    <td title={theoHoSo[i]?.thuHai ? `Tờ ${theoHoSo[i]!.thuHai!.soTo}: ${theoHoSo[i]!.thuHai!.khop} thửa khớp` : undefined}>
                      {theoHoSo[i] ? <>Tờ {theoHoSo[i]!.soTo} <span className="mo">({theoHoSo[i]!.khop}/{theoHoSo[i]!.tong} thửa khớp)</span></> : <span className="mo">—</span>}
                    </td>
                  )}
                  <td><input aria-label={`Số tờ đoạn ${i + 1}`} value={so[i] ?? ""} maxLength={10} style={{ width: 70 }} onChange={(e) => setSo({ ...so, [i]: e.target.value })} /></td>
                  <td><button className="nut nut-chu nut-nho" onClick={() => p.chon(thuaCua(i))}>Chọn</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {p.gan ? (
            <div className="nhom-nut">
              {coGoiY.length > 0 && (
                <button className="nut nut-nho" title="Điền số tờ gợi ý vào các đoạn chưa nhập — kiểm tra lại trước khi gán" onClick={() => setSo({ ...so, ...Object.fromEntries(coGoiY.map((i) => [i, theoHoSo[i]!.soTo])) })}>
                  Điền số tờ theo hồ sơ ({coGoiY.length} đoạn)
                </button>
              )}
              <button className="nut nut-nho" disabled={!daNhap.length} onClick={() => p.gan!(daNhap.map((i) => ({ ds: thuaCua(i), soTo: so[i]!.trim() })))}>Gán số tờ cho {daNhap.length} đoạn đã nhập</button>
            </div>
          ) : <span className="mo">Tài khoản không có quyền sửa bản đồ.</span>}
        </div>
      )}
    </div>
  );
}
