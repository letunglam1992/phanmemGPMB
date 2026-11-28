/** M-5 (docs/23): bảng điều khiển vướng mắc — hộ chưa bàn giao mặt bằng có vướng mắc, theo nhóm nguyên nhân (cán bộ chọn), số ngày tồn. */
import { useMemo, useState } from "react";
import { useUngDung } from "../ung-dung";
import { homNayIso } from "../trang-thai";
import { dsVuongMac, excelVuongMac, tenNhom, tongHopVuongMac, type NhomHienThi } from "../vuong-mac";
import { taiXuong } from "../tai-xuong";

export function TheVuongMac() {
  const { dsDuAn, hoCua, di } = useUngDung();
  const homNay = homNayIso();
  const ds = useMemo(() => dsVuongMac(dsDuAn, hoCua, homNay), [dsDuAn, hoCua, homNay]);
  const th = useMemo(() => tongHopVuongMac(ds), [ds]);
  const [loc, setLoc] = useState<NhomHienThi | null>(null);
  if (!ds.length) return null;
  const hien = (loc ? ds.filter((d) => d.nhom === loc) : ds).slice(0, 12);
  return (
    <div className="the" data-bang-vuong-mac>
      <div className="the-dau"><h3>Vướng mắc chưa bàn giao</h3><span className="mo chu-nho">{ds.length} vướng mắc · nhóm do cán bộ chọn khi ghi</span><span style={{ flex: 1 }} /><button className="nut nut-nho" onClick={async () => taiXuong(await excelVuongMac(ds, homNay), `Vuong-mac_${homNay}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}>Xuất Excel</button></div>
      <div className="the-than">
        <table className="bang">
          <thead><tr><th>Nhóm nguyên nhân</th><th className="so">Hộ</th><th className="so">Tồn lâu nhất</th><th className="so">TB (ngày)</th></tr></thead>
          <tbody>
            {th.map((x) => (
              <tr key={x.nhom} onClick={() => setLoc(loc === x.nhom ? null : x.nhom)} style={{ cursor: "pointer", fontWeight: loc === x.nhom ? 700 : undefined }}>
                <td>{tenNhom(x.nhom)}</td><td className="so">{x.soHo}</td><td className="so">{x.tonLauNhat ?? "—"}</td><td className="so">{x.tonTrungBinh ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="chu-nho mo mt-8">{loc ? `${tenNhom(loc)} — ` : ""}tồn lâu nhất trước (bấm để mở hồ sơ):</div>
        <ul className="chu-nho" style={{ margin: "4px 0 0", paddingLeft: 18 }}>
          {hien.map((d, i) => (
            <li key={i}><a href="#" onClick={(e) => { e.preventDefault(); di({ ten: "ho", duAnId: d.duAnId, hoId: d.hoId, tab: d.buoc ? "tien-do" : "thong-tin" }); }}>{d.ma} · {d.ten}</a> — {d.noiDung}{d.buoc ? ` (bước ${d.buoc})` : ""}{d.soNgayTon !== null ? ` · ${d.soNgayTon} ngày` : ""} <span className="mo">[{d.tenDuAn}]</span></li>
          ))}
        </ul>
      </div>
    </div>
  );
}
