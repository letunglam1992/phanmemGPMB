import { useMemo, useState } from "react";
import { ChonTep } from "../../thanh-phan/ChonTep";
import { docDgn, docToaDoMoc, kiemTraVung, ranhTuTimTuyen, ranhTuTimTuyenTheoDoan, thongKeLop, vungTuLop, type DienTichThuHoi, type Diem, type DoanBeRong, type KetQuaDocDgn, type ThuaBanDo, type VungUngVien } from "@gpmb/gis";
import { useUngDung } from "../../ung-dung";
import { taoId, type DuAn, type Ho, type RanhNhap, type Thua } from "../../mo-hinh";
import { HopThoai, O } from "../../thanh-phan/chung";
import { Chon } from "../../thanh-phan/Chon";
import { tenDayDu } from "../../van-ban/loai-dat";
import { type DuLieuBanDo } from "./du-lieu";
import { apDtVaoHoSo, canhBaoConLai, dongCapNhatDt } from "./ranh";

const so = (v: number, le = 1) => v.toLocaleString("vi-VN", { minimumFractionDigits: le, maximumFractionDigits: le });
const TEN_NGUON: Record<RanhNhap["nguon"], string> = { EXCEL: "bảng tọa độ mốc", DGN: "tệp bản đồ khác (DGN, DXF)", VE: "vẽ trên bản đồ", TIM_TUYEN: "tim tuyến + bề rộng" };

/** Vùng có nằm (ít nhất một phần) trong phạm vi bản đồ không — phát hiện nhầm trục X/Y, nhầm hệ tọa độ. */
function trongPhamVi(vong: Diem[], pham: DuLieuBanDo["pham"]): boolean {
  const le = Math.max(pham.maxX - pham.minX, pham.maxY - pham.minY) * 0.5 + 50;
  return vong.some((d) => d.x >= pham.minX - le && d.x <= pham.maxX + le && d.y >= pham.minY - le && d.y <= pham.maxY + le);
}

export async function docBang(f: File): Promise<unknown[][]> {
  const ten = f.name.toLowerCase();
  if (ten.endsWith(".xlsx")) {
    const { default: Excel } = await import("exceljs");
    const wb = new Excel.Workbook();
    await wb.xlsx.load(await f.arrayBuffer());
    const ws = wb.worksheets[0];
    if (!ws) return [];
    const out: unknown[][] = [];
    ws.eachRow({ includeEmpty: true }, (r, i) => {
      const v = (r.values as unknown[]).slice(1).map((x) => (x && typeof x === "object" && "result" in x ? (x as { result: unknown }).result : x && typeof x === "object" && "richText" in x ? (x as { richText: { text: string }[] }).richText.map((t) => t.text).join("") : x));
      out[i - 1] = v;
    });
    return Array.from(out, (x) => x ?? []);
  }
  const chu = await f.text();
  // Tab hoặc chấm phẩy (số kiểu Việt "2352123,45") trước; không có thì phẩy (số kiểu "2352123.45")
  return chu.split(/\r?\n/).map((d) => (d.trim() ? d.split(d.includes("\t") ? "\t" : d.includes(";") ? ";" : ",").map((x) => x.trim()) : []));
}

/** Thẻ "Cách 3 — Ranh GPMB nhập ngoài": danh sách ranh đã nhập, nạp bảng mốc, lấy từ DGN khác, vẽ trên bản đồ. */
export function TheRanhNhap(p: { duAn: DuAn; dl: DuLieuBanDo; veRanh: boolean; batVe: () => void; moCapNhat: () => void; soDaLienKet: number }) {
  const { luuDuAn, quyen, bao, nguoiDung } = useUngDung();
  const [hop, setHop] = useState<"EXCEL" | "DGN" | "TIM" | null>(null);
  const ds = p.duAn.banDo?.ranhNhap ?? [];
  const sua = quyen("SUA_HO_SO");
  const luu = (moi: RanhNhap[]) => p.duAn.banDo && luuDuAn({ ...p.duAn, banDo: { ...p.duAn.banDo, ranhNhap: moi } });
  const them = async (x: Omit<RanhNhap, "id" | "ngay" | "nguoi">[]) => {
    await luu([...ds, ...x.map((r) => ({ ...r, id: taoId(), ngay: new Date().toISOString(), nguoi: nguoiDung }))]);
    bao(`Đã thêm ${x.length} ranh GPMB — diện tích thu hồi từng thửa đã tính lại`);
    setHop(null);
  };
  return (
    <>
      <div className="mo chu-nho mt-4">Cách 3 — ranh GPMB nhập ngoài (tọa độ mốc, tệp DGN/DXF khác, vẽ trên bản đồ): phần mềm tự cắt thửa theo ranh, tính DT thu hồi và DT còn lại từng thửa.</div>
      <div className="nhom-nut">
        <button className="nut nut-nho" disabled={!sua} onClick={() => setHop("EXCEL")}>Nạp tọa độ mốc…</button>
        <button className="nut nut-nho" disabled={!sua} onClick={() => setHop("DGN")}>Lấy từ tệp DGN, DXF khác…</button>
        <button className="nut nut-nho" disabled={!sua} onClick={() => setHop("TIM")} title="BĐ-9: bảng tọa độ tim tuyến + bề rộng mỗi bên theo hồ sơ thiết kế">Từ tim tuyến + bề rộng…</button>
        <button className={`nut nut-nho ${p.veRanh ? "nut-chinh" : ""}`} disabled={!sua} onClick={p.batVe} title="Bấm các đỉnh ranh trên bản đồ; bấm đúp để khép; bấm “Dùng làm ranh GPMB”">{p.veRanh ? "Đang vẽ ranh…" : "Vẽ ranh trên bản đồ"}</button>
      </div>
      {ds.length > 0 && (
        <div className="ds-vung" aria-label="Ranh GPMB đã nhập">
          {ds.map((r) => (
            <div key={r.id} className="nhom-nut giua-doc">
              <span style={{ flex: 1 }}>
                <b>{r.ten}</b> · {so(r.dienTich)} m² <span className="mo chu-nho">· {TEN_NGUON[r.nguon]}{r.tep ? ` (${r.tep})` : ""}{r.timTuyen ? ` · ${r.timTuyen.doan?.length ? `bề rộng theo ${r.timTuyen.doan.length} đoạn lý trình` : `trái ${r.timTuyen.traiM} m, phải ${r.timTuyen.phaiM} m`} — ${r.timTuyen.canCu}` : ""} · {new Date(r.ngay).toLocaleDateString("vi-VN")}</span>
              </span>
              <button className="nut nut-chu nut-nguy nut-nho" disabled={!sua} aria-label={`Xóa ranh ${r.ten}`} onClick={() => confirm(`Xóa ranh "${r.ten}"? Diện tích thu hồi trong hồ sơ không tự đổi — dùng “Cập nhật DT vào hồ sơ” nếu cần.`) && void luu(ds.filter((x) => x.id !== r.id))}>✕</button>
            </div>
          ))}
        </div>
      )}
      {p.soDaLienKet > 0 && <button className="nut nut-nho" disabled={!sua} onClick={p.moCapNhat}>Cập nhật DT thu hồi vào hồ sơ ({p.soDaLienKet} thửa đã gắn hồ sơ)…</button>}
      {hop === "EXCEL" && <HopNapMoc dl={p.dl} dong={() => setHop(null)} them={them} />}
      {hop === "DGN" && <HopRanhDgn dl={p.dl} dong={() => setHop(null)} them={them} />}
      {hop === "TIM" && <HopTimTuyen dl={p.dl} dong={() => setHop(null)} them={them} />}
    </>
  );
}

function XemVung({ ds, pham }: { ds: { ten: string; diem: Diem[]; soMoc?: number; soCung?: number }[]; pham: DuLieuBanDo["pham"] }) {
  return (
    <table className="bang">
      <thead><tr><th>Ranh</th><th className="so">Số mốc</th><th className="so">Diện tích (m²)</th><th>Kiểm tra</th></tr></thead>
      <tbody>
        {ds.map((v, i) => {
          const k = kiemTraVung(v.diem);
          const ngoai = k.hopLe && !trongPhamVi(k.vong, pham);
          return (
            <tr key={i}>
              <td>{v.ten}</td>
              <td className="so">{v.soMoc ?? (k.vong.length > 0 ? Math.max(k.vong.length - (k.hopLe ? 1 : 0), 0) : v.diem.length)}{v.soCung ? ` (${v.soCung} cung)` : ""}</td>
              <td className="so">{k.hopLe ? so(k.dienTich) : "—"}</td>
              <td className="chu-nho" style={{ color: k.loi || ngoai ? "var(--do)" : undefined }}>{k.loi ?? (ngoai ? "Nằm ngoài phạm vi bản đồ — kiểm tra hệ tọa độ, thứ tự X/Y" : "Hợp lệ")}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function HopNapMoc(p: { dl: DuLieuBanDo; dong: () => void; them: (x: Omit<RanhNhap, "id" | "ngay" | "nguoi">[]) => Promise<void> }) {
  const [kq, setKq] = useState<{ tep: string; vung: { ten: string; diem: Diem[]; soMoc?: number; soCung?: number }[]; doiTruc: boolean; canhBao: string[] } | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const hopLe = (kq?.vung ?? []).map((v) => ({ v, k: kiemTraVung(v.diem) })).filter(({ k }) => k.hopLe && trongPhamVi(k.vong, p.dl.pham));
  return (
    <HopThoai tieuDe="Nạp tọa độ mốc ranh GPMB" dong={p.dong} rong={720} chan={<><button className="nut" onClick={p.dong}>Hủy</button><button className="nut nut-chinh" disabled={!hopLe.length} onClick={() => void p.them(hopLe.map(({ v, k }) => ({ ten: v.ten, nguon: "EXCEL", tep: kq!.tep, vong: [k.vong], dienTich: k.dienTich })))}>Thêm {hopLe.length} ranh hợp lệ</button></>}>
      <p className="mt-0 chu-nho">Tệp Excel (.xlsx) hoặc CSV/TXT: các cột <b>Tên mốc · X · Y</b> (tọa độ VN-2000, mét), cột <b>Vùng</b> nếu có nhiều ranh; hoặc để một dòng trống giữa các ranh. Theo quy ước trắc địa, X là tọa độ Bắc — phần mềm tự nhận và đổi trục cho khớp bản đồ. Mốc theo thứ tự đi vòng quanh ranh. Đoạn ranh là cung tròn: ghi cột <b>R</b> (bán kính, m) ở mốc đầu cung — R dương khi cung lồi sang phải theo chiều đi tới mốc sau (nhìn bản đồ hướng Bắc lên trên), R âm khi lồi sang trái; hoặc thêm một dòng điểm trên cung giữa hai mốc với cột <b>Loại</b> ghi "giữa cung". Cung được chia thành đoạn thẳng với sai số dây cung không quá 2 mm.</p>
      <ChonTep aria-label="Tệp tọa độ mốc" accept=".xlsx,.csv,.txt" onChange={async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        setLoi(null);
        try {
          const r = docToaDoMoc(await docBang(f));
          if (!r.vung.length) throw new Error(r.canhBao.join("; ") || "Không đọc được mốc nào");
          setKq({ tep: f.name, ...r });
        } catch (er) {
          setKq(null);
          setLoi((er as Error).message);
        }
      }} />
      {loi && <div className="thong-bao thong-bao-do">{loi}</div>}
      {kq && (
        <>
          <div className="mo chu-nho mt-8">{kq.doiTruc ? "Cột X là tọa độ Bắc (quy ước VN-2000) — đã đổi trục." : "Cột X là tọa độ Đông — giữ nguyên."} {kq.canhBao.join(" ")}</div>
          <XemVung ds={kq.vung} pham={p.dl.pham} />
        </>
      )}
    </HopThoai>
  );
}

/** BĐ-9: ranh GPMB từ tim tuyến (bảng tọa độ cùng dạng bảng mốc) + bề rộng mỗi bên do cán bộ nhập theo hồ sơ thiết kế. */
function HopTimTuyen(p: { dl: DuLieuBanDo; dong: () => void; them: (x: Omit<RanhNhap, "id" | "ngay" | "nguoi">[]) => Promise<void> }) {
  const [bang, setBang] = useState<{ tep: string; tuyen: { ten: string; diem: Diem[] }[]; doiTruc: boolean; canhBao: string[] } | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [trai, setTrai] = useState("");
  const [phai, setPhai] = useState("");
  const [goc, setGoc] = useState<"TRON" | "VAT">("TRON");
  const [canCu, setCanCu] = useState("");
  // 1.3.12 (BĐ-9): bề rộng thay đổi theo đoạn lý trình (m tính dọc tim từ điểm đầu tuyến)
  const [theoDoan, setTheoDoan] = useState(false);
  const [dsDoan, setDsDoan] = useState<{ tu: string; den: string; trai: string; phai: string }[]>([{ tu: "0", den: "", trai: "", phai: "" }]);
  const soM = (s: string) => (s.trim() === "" ? NaN : Number(s.trim().replace(",", ".")));
  const [tM, pM] = [soM(trai), soM(phai)];
  const doan: DoanBeRong[] = dsDoan.map((d) => ({ tuM: soM(d.tu), denM: d.den.trim() ? soM(d.den) : null, traiM: soM(d.trai), phaiM: soM(d.phai) }));
  const coRong = theoDoan ? doan.every((d) => Number.isFinite(d.tuM) && Number.isFinite(d.traiM) && Number.isFinite(d.phaiM) && (d.denM === null || Number.isFinite(d.denM))) : Number.isFinite(tM) && Number.isFinite(pM);
  const kq = bang && coRong ? bang.tuyen.map((t) => ({ t, r: theoDoan ? ranhTuTimTuyenTheoDoan(t.diem, doan, goc) : ranhTuTimTuyen(t.diem, tM, pM, goc) })) : [];
  const suaDoan = (i: number, k: "tu" | "den" | "trai" | "phai", v: string) => setDsDoan(dsDoan.map((d, j) => (j === i ? { ...d, [k]: v } : j === i + 1 && k === "den" ? { ...d, tu: v } : d)));
  const hopLe = kq.flatMap(({ t, r }) => r.vung.map((v, i) => ({ ten: r.vung.length > 1 ? `${t.ten} (phần ${i + 1})` : t.ten, v, chieuDai: r.chieuDai }))).filter((x) => trongPhamVi(x.v.vong[0]!, p.dl.pham));
  const thieuCanCu = !canCu.trim();
  return (
    <HopThoai tieuDe="Ranh GPMB từ tim tuyến và bề rộng mỗi bên" dong={p.dong} rong={760} chan={<><button className="nut" onClick={p.dong}>Hủy</button><button className="nut nut-chinh" disabled={!hopLe.length || thieuCanCu} title={thieuCanCu ? "Nhập căn cứ bề rộng (hồ sơ thiết kế)" : undefined} onClick={() => void p.them(hopLe.map((x) => ({ ten: x.ten, nguon: "TIM_TUYEN", tep: bang!.tep, vong: x.v.vong, dienTich: x.v.dienTich, timTuyen: theoDoan ? { traiM: doan[0]!.traiM, phaiM: doan[0]!.phaiM, goc, chieuDai: x.chieuDai, canCu: canCu.trim(), doan } : { traiM: tM, phaiM: pM, goc, chieuDai: x.chieuDai, canCu: canCu.trim() } })))}>Thêm {hopLe.length} ranh</button></>}>
      <p className="mt-0 chu-nho">Bảng tọa độ <b>tim tuyến</b> cùng dạng bảng mốc (cột <b>Tên điểm · X · Y</b>, VN-2000; cột <b>Vùng</b> hoặc dòng trống để tách nhiều tuyến; cột <b>R</b> cho đoạn cong). Điểm ghi theo <b>chiều đi của tuyến</b> — bên trái/phải tính theo chiều này. Bề rộng mỗi bên lấy theo hồ sơ thiết kế (phạm vi chiếm dụng, chỉ giới GPMB); phần mềm không tự đặt. Hai đầu tuyến cắt vuông góc với tim.</p>
      <ChonTep aria-label="Tệp tọa độ tim tuyến" accept=".xlsx,.csv,.txt" onChange={async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        setLoi(null);
        try {
          const r = docToaDoMoc(await docBang(f));
          if (!r.vung.length) throw new Error(r.canhBao.join("; ") || "Không đọc được điểm nào");
          setBang({ tep: f.name, tuyen: r.vung, doiTruc: r.doiTruc, canhBao: r.canhBao });
        } catch (er) {
          setBang(null);
          setLoi((er as Error).message);
        }
      }} />
      <div className="luoi luoi-2 mt-8">
        {!theoDoan && <O nhan="Bề rộng bên trái tim (m)"><input aria-label="Bề rộng bên trái" inputMode="decimal" value={trai} onChange={(e) => setTrai(e.target.value)} /></O>}
        {!theoDoan && <O nhan="Bề rộng bên phải tim (m)"><input aria-label="Bề rộng bên phải" inputMode="decimal" value={phai} onChange={(e) => setPhai(e.target.value)} /></O>}
        <O nhan="Góc ngoặt phía ngoài">
          <Chon aria-label="Góc ngoặt" value={goc} onChange={(e) => setGoc(e.target.value as "TRON" | "VAT")}>
            <option value="TRON">Bo tròn — mọi điểm ranh cách tim đúng bề rộng</option>
            <option value="VAT">Kéo dài hai cạnh đến giao nhau (góc nhọn)</option>
          </Chon>
        </O>
        <O nhan="Căn cứ bề rộng (bắt buộc)"><input aria-label="Căn cứ bề rộng" className={thieuCanCu ? "loi-nhap" : ""} placeholder="vd. Hồ sơ TKBVTC, bản vẽ mặt cắt ngang điển hình…" value={canCu} onChange={(e) => setCanCu(e.target.value)} /></O>
      </div>
      <label className="chu-nho mt-8" style={{ display: "block" }}><input type="checkbox" checked={theoDoan} onChange={(e) => setTheoDoan(e.target.checked)} /> Bề rộng thay đổi theo đoạn lý trình (mặt cắt ngang từng đoạn trong hồ sơ thiết kế)</label>
      {theoDoan && (
        <table className="bang mt-8" aria-label="Bề rộng theo đoạn lý trình">
          <thead><tr><th>Đoạn</th><th>Từ lý trình (m)</th><th>Đến lý trình (m)</th><th>Trái (m)</th><th>Phải (m)</th><th></th></tr></thead>
          <tbody>
            {dsDoan.map((d, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td><input aria-label={`Từ lý trình đoạn ${i + 1}`} inputMode="decimal" value={d.tu} disabled={i > 0} onChange={(e) => suaDoan(i, "tu", e.target.value)} style={{ width: 90 }} /></td>
                <td><input aria-label={`Đến lý trình đoạn ${i + 1}`} inputMode="decimal" placeholder={i === dsDoan.length - 1 ? "cuối tuyến" : ""} value={d.den} onChange={(e) => suaDoan(i, "den", e.target.value)} style={{ width: 90 }} /></td>
                <td><input aria-label={`Bề rộng trái đoạn ${i + 1}`} inputMode="decimal" value={d.trai} onChange={(e) => suaDoan(i, "trai", e.target.value)} style={{ width: 70 }} /></td>
                <td><input aria-label={`Bề rộng phải đoạn ${i + 1}`} inputMode="decimal" value={d.phai} onChange={(e) => suaDoan(i, "phai", e.target.value)} style={{ width: 70 }} /></td>
                <td>{dsDoan.length > 1 && <button className="nut nut-chu nut-nho" aria-label={`Xóa đoạn ${i + 1}`} onClick={() => setDsDoan(dsDoan.filter((_, j) => j !== i).map((x, j, a) => (j > 0 ? { ...x, tu: a[j - 1]!.den } : { ...x, tu: "0" })))}>Xóa</button>}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td colSpan={6}><button className="nut nut-chu nut-nho" onClick={() => setDsDoan([...dsDoan, { tu: dsDoan[dsDoan.length - 1]!.den, den: "", trai: "", phai: "" }])}>Thêm đoạn</button> <span className="mo chu-nho">Lý trình tính dọc tim từ điểm đầu tuyến; đoạn cuối để trống "Đến" nếu đến hết tuyến. Chỗ đổi bề rộng là bậc vuông góc với tim.</span></td></tr></tfoot>
        </table>
      )}
      {loi && <div className="thong-bao thong-bao-do">{loi}</div>}
      {bang && (
        <>
          <div className="mo chu-nho mt-8">{bang.doiTruc ? "Cột X là tọa độ Bắc (quy ước VN-2000) — đã đổi trục." : "Cột X là tọa độ Đông — giữ nguyên."} {bang.canhBao.join(" ")}</div>
          <table className="bang" aria-label="Kết quả dựng ranh từ tim tuyến">
            <thead><tr><th>Tuyến</th><th className="so">Số điểm</th><th className="so">Chiều dài tim (m)</th><th className="so">Diện tích ranh (m²)</th><th>Kiểm tra</th></tr></thead>
            <tbody>
              {bang.tuyen.map((t, i) => {
                const r = kq[i]?.r;
                const ngoai = r && !r.loi && !r.vung.some((v) => trongPhamVi(v.vong[0]!, p.dl.pham));
                return (
                  <tr key={i}>
                    <td>{t.ten}</td>
                    <td className="so">{t.diem.length}</td>
                    <td className="so">{r ? so(r.chieuDai) : "—"}</td>
                    <td className="so">{r && !r.loi ? so(r.vung.reduce((s, v) => s + v.dienTich, 0)) : "—"}</td>
                    <td className="chu-nho" style={{ color: r?.loi || ngoai || !coRong ? "var(--do)" : undefined }}>{!coRong ? (theoDoan ? "Nhập đủ lý trình, bề rộng từng đoạn" : "Nhập bề rộng hai bên (0 nếu không có)") : r?.loi ?? (ngoai ? "Nằm ngoài phạm vi bản đồ — kiểm tra hệ tọa độ, thứ tự X/Y" : r && r.vung.length > 1 ? `Hợp lệ — tách thành ${r.vung.length} vùng` : "Hợp lệ")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
    </HopThoai>
  );
}

function HopRanhDgn(p: { dl: DuLieuBanDo; dong: () => void; them: (x: Omit<RanhNhap, "id" | "ngay" | "nguoi">[]) => Promise<void> }) {
  const [ban, setBan] = useState<{ tep: string; ban: KetQuaDocDgn } | null>(null);
  const [lop, setLop] = useState<number | null>(null);
  const [chon, setChon] = useState<Set<string>>(new Set());
  const [loi, setLoi] = useState<string | null>(null);
  const tk = useMemo(() => (ban ? thongKeLop(ban.ban).filter((x) => x.soVung + x.soDuong > 0) : []), [ban]);
  const vung: VungUngVien[] = useMemo(() => (ban && lop !== null ? vungTuLop(ban.ban, lop) : []), [ban, lop]);
  const dsChon = vung.filter((v) => chon.has(v.ma));
  return (
    <HopThoai tieuDe="Lấy ranh GPMB từ tệp bản đồ khác (DGN, DXF)" dong={p.dong} rong={760} chan={<><button className="nut" onClick={p.dong}>Hủy</button><button className="nut nut-chinh" disabled={!dsChon.length} onClick={() => void p.them(dsChon.map((v, i) => ({ ten: `Lớp ${lop} – vùng ${i + 1}`, nguon: "DGN", tep: ban!.tep, vong: v.vong, dienTich: v.dienTich })))}>Thêm {dsChon.length} vùng làm ranh</button></>}>
      <p className="mt-0 chu-nho">Tệp ranh thu hồi đo đạc riêng (điểm k khoản 1 Điều 16 TT 26/2024 — tách khu vực thu hồi thành mảnh đo đạc bổ sung), cùng hệ tọa độ VN-2000 với bản đồ đang xem. Chọn lớp chứa ranh rồi chọn vùng.</p>
      <ChonTep aria-label="Tệp DGN chứa ranh" accept=".dgn,.dxf,.dwg" onChange={async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        setLoi(null);
        try {
          setBan({ tep: f.name, ban: docDgn(new Uint8Array(await f.arrayBuffer())) });
          setLop(null);
          setChon(new Set());
        } catch (er) {
          setLoi((er as Error).message);
        }
      }} />
      {loi && <div className="thong-bao thong-bao-do">{loi}</div>}
      {ban && (
        <div className="nhom-nut mt-8">
          {tk.map((x) => (
            <button key={x.lop} className={`nut nut-nho ${lop === x.lop ? "nut-chinh" : ""}`} onClick={() => { setLop(x.lop); setChon(new Set()); }}>
              Lớp {x.lop} <span className="mo">· {x.soVung} vùng, {x.soDuong} đường</span>
            </button>
          ))}
          {!tk.length && <span className="mo">Tệp không có đường, vùng nào.</span>}
        </div>
      )}
      {lop !== null && (
        <>
          {!vung.length && <div className="thong-bao thong-bao-vang">Lớp {lop} không có vùng khép kín.</div>}
          {vung.length > 0 && <button className="nut nut-nho mt-8" onClick={() => setChon(new Set(vung.map((v) => v.ma)))}>Chọn tất cả {vung.length} vùng</button>}
          <div className="ds-vung">
            {vung.map((v) => {
              const ngoai = !trongPhamVi(v.vong[0]!, p.dl.pham);
              return (
                <label key={v.ma} className="nhom-nut giua-doc">
                  <input type="checkbox" checked={chon.has(v.ma)} onChange={(e) => { const s = new Set(chon); if (e.target.checked) s.add(v.ma); else s.delete(v.ma); setChon(s); }} />
                  <span><b>{so(v.dienTich)} m²</b> <span className="mo chu-nho">· chu vi {so(v.chuVi)} m · {v.nguon === "VUNG_KHEP_KIN" ? "vùng khép kín" : v.nguon === "NOI_HAI_DAU" ? "nối đầu mút hai nét mép tuyến" : "khép từ đường"}</span>{ngoai && <span className="chu-nho" style={{ color: "var(--do)" }}> · ngoài phạm vi bản đồ</span>}</span>
                </label>
              );
            })}
          </div>
        </>
      )}
    </HopThoai>
  );
}

/** So DT thu hồi trong hồ sơ với DT tính theo ranh; cán bộ chọn dòng để cập nhật (ghi chú thửa, nhật ký hộ). */
export function HopCapNhatDt(p: { duAn: DuAn; dl: DuLieuBanDo; thuHoi: Map<string, DienTichThuHoi>; khoaThua: (t: ThuaBanDo) => string; hos: Ho[]; dong: () => void }) {
  const { luuHo, quyen, bao, nguoiDung } = useUngDung();
  const ds = useMemo(() => dongCapNhatDt(p.dl.kq.thua, p.thuHoi, p.khoaThua, p.hos), [p]);
  const [chon, setChon] = useState<Set<string>>(() => new Set(ds.filter((d) => d.khac).map((d) => d.thua.id)));
  const [dang, setDang] = useState(false);
  const moTa = [p.duAn.banDo?.tenTep, ...(p.duAn.banDo?.ranhNhap ?? []).map((r) => r.ten)].filter(Boolean).join(", ");
  const apDung = async () => {
    if (!quyen("SUA_HO_SO")) return bao("Tài khoản không có quyền sửa hồ sơ", "loi");
    setDang(true);
    try {
      const moi = apDtVaoHoSo(ds, chon, nguoiDung, moTa);
      for (const h of moi) await luuHo(h);
      bao(`Đã cập nhật DT thu hồi ${chon.size} thửa của ${moi.length} hồ sơ`);
      p.dong();
    } finally {
      setDang(false);
    }
  };
  return (
    <HopThoai tieuDe="Cập nhật diện tích thu hồi vào hồ sơ" dong={p.dong} rong={920} chan={<><button className="nut" onClick={p.dong}>Đóng</button><button className="nut nut-chinh" disabled={!chon.size || dang} onClick={() => void apDung()}>Cập nhật {chon.size} thửa</button></>}>
      <p className="mt-0 chu-nho">DT thu hồi = phần giao giữa thửa và ranh GPMB (làm tròn 0,1 m²); thửa thu hồi toàn bộ giữ DT thửa trong hồ sơ. DT còn lại = DT thửa (hồ sơ) − DT thu hồi. Số liệu hình học để đối chiếu — diện tích lập phương án theo hồ sơ đo đạc, trích đo được duyệt; cán bộ chọn dòng cần cập nhật.</p>
      <div className="bang-cuon" style={{ maxHeight: "55vh" }}>
        <table className="bang">
          <thead><tr><th><input type="checkbox" aria-label="Chọn tất cả" checked={chon.size === ds.length && ds.length > 0} onChange={(e) => setChon(new Set(e.target.checked ? ds.map((d) => d.thua.id) : []))} /></th><th>Hồ sơ</th><th>Tờ-thửa</th><th className="so">DT thửa (hồ sơ)</th><th className="so">DT thu hồi (hồ sơ)</th><th className="so">DT thu hồi theo ranh</th><th className="so">DT còn lại</th><th>Phạm vi</th></tr></thead>
          <tbody>
            {ds.map((d) => (
              <tr key={d.thua.id} className={d.khac ? "" : "mo"}>
                <td><input type="checkbox" aria-label={`Cập nhật thửa ${d.thua.soTo}-${d.thua.soThua}`} checked={chon.has(d.thua.id)} onChange={(e) => { const s = new Set(chon); if (e.target.checked) s.add(d.thua.id); else s.delete(d.thua.id); setChon(s); }} /></td>
                <td>{d.h.ma} · {d.h.ten}</td>
                <td>{d.thua.soTo}-{d.thua.soThua}</td>
                <td className="so">{d.thua.dienTich}</td>
                <td className="so">{d.thua.dienTichThuHoi || "0"}</td>
                <td className="so"><b>{d.moi}</b></td>
                <td className="so">{so(Math.max(d.conLai, 0))}</td>
                <td className="chu-nho">{d.th.phamVi === "TOAN_BO" ? "Toàn bộ" : d.th.phamVi === "MOT_PHAN" ? "Một phần" : "Ngoài ranh"}{d.khac ? "" : " · không đổi"}</td>
              </tr>
            ))}
            {!ds.length && <tr><td colSpan={8} className="trong">Chưa có thửa nào của bản đồ gắn với hồ sơ.</td></tr>}
          </tbody>
        </table>
      </div>
    </HopThoai>
  );
}

/**
 * Cảnh báo phần đất còn lại nhỏ hơn diện tích tối thiểu tách thửa (Điều 13–16 PL I QĐ 106/2025). Bộ chính sách chưa có
 * nguyên văn → cán bộ nhập ngưỡng cho dự án kèm căn cứ; chưa nhập → "Thiếu căn cứ". Phần mềm không tự kết luận thu hồi.
 */
export function TheConLai(p: { duAn: DuAn; dl: DuLieuBanDo; thuHoi: Map<string, DienTichThuHoi>; khoaThua: (t: ThuaBanDo) => string; hos: Ho[]; chonThua: (t: ThuaBanDo) => void }) {
  const { chinhSach, luuDuAn, quyen } = useUngDung();
  const cs = chinhSach(p.duAn);
  const hoSo = useMemo(() => {
    const m = new Map<string, Thua>();
    for (const h of p.hos) for (const t of h.thua) if (t.maBanDo) m.set(t.maBanDo, t);
    return m;
  }, [p.hos]);
  const ds = canhBaoConLai(cs, p.duAn, p.dl.kq.thua, p.thuHoi, p.khoaThua, hoSo);
  const [moNguong, setMoNguong] = useState(false);
  const [nguong, setNguong] = useState(p.duAn.tachThuaToiThieu ?? []);
  const nho = ds.filter((x) => x.muc !== "THIEU_CAN_CU"), thieu = ds.filter((x) => x.muc === "THIEU_CAN_CU");
  const coCs = !!cs.tachThuaToiThieu?.muc.length;
  return (
    <div style={{ marginTop: 8, borderTop: "1px solid var(--vien)", paddingTop: 8 }} aria-label="Phần đất còn lại">
      <div className="nhom-nut giua-doc">
        <b className="chu-nho" style={{ flex: 1 }}>Phần còn lại sau thu hồi (tách thửa tối thiểu — Điều 13–16 PL I QĐ 106/2025)</b>
        <button className="nut nut-chu nut-nho" onClick={() => setMoNguong(!moNguong)}>{moNguong ? "Ẩn" : "Ngưỡng"}</button>
      </div>
      {!coCs && <div className="chu-nho mo">Bộ chính sách {cs.ma} chưa có nguyên văn Điều 13–16 Phụ lục I QĐ 106/2025 — dùng ngưỡng cán bộ nhập cho dự án (bắt buộc căn cứ).</div>}
      {coCs && <div className="chu-nho mo">Ngưỡng theo Điều 13–16 PL I QĐ 106/2025 (bộ chính sách {cs.ma}); loại đất không có trong các điều này dùng ngưỡng cán bộ nhập cho dự án.</div>}
      {nho.map((x) => (
        <div key={x.tb.ma} className="thong-bao thong-bao-vang chu-nho" style={{ margin: "4px 0" }}>
          Thửa <button className="nut nut-chu nut-nho" onClick={() => p.chonThua(x.tb)}>{x.tb.soTo ?? "?"}-{x.tb.soThua ?? "?"}</button> ({tenDayDu(x.loaiDat)}): còn lại <b>{so(x.conLai)} m²</b>
          {x.muc === "NHO" && <> &lt; {so(x.nguong!.dienTich, 0)} m² — {x.nguong!.moTa} ({x.nguong!.canCu})</>}
          {x.muc === "CAN_VI_TRI" && <> — cần xác định vị trí thửa ({x.nguong!.canCu})</>}
          {x.muc === "HEP" && <> — không bảo đảm kích thước tối thiểu ({x.nguong!.canCu})</>}
          . Xem xét thu hồi phần còn lại theo quy định; cán bộ xác nhận căn cứ.
          {x.ghiChu.length > 0 && <ul style={{ margin: "2px 0 0 16px" }}>{x.ghiChu.map((g) => <li key={g}>{g}</li>)}</ul>}
        </div>
      ))}
      {thieu.length > 0 && <div className="chu-nho" style={{ color: "var(--do)" }}>Thiếu căn cứ ngưỡng cho {thieu.length} thửa thu hồi một phần (loại đất: {[...new Set(thieu.map((x) => x.loaiDat || "chưa rõ"))].join(", ")}).</div>}
      {!ds.length && <div className="chu-nho mo">Không có thửa thu hồi một phần nào có phần còn lại dưới ngưỡng.</div>}
      {moNguong && (
        <div className="luoi" style={{ gap: 4, marginTop: 6 }}>
          {nguong.map((x, i) => (
            <div key={x.id} className="nhom-nut">
              <input style={{ width: 90 }} aria-label="Loại đất (ký hiệu)" placeholder="ONT, ODT" value={x.loaiDat} onChange={(e) => setNguong(nguong.map((y, j) => (j === i ? { ...y, loaiDat: e.target.value } : y)))} />
              <input style={{ width: 80 }} aria-label="Diện tích tối thiểu (m²)" placeholder="m²" value={x.dienTich} onChange={(e) => setNguong(nguong.map((y, j) => (j === i ? { ...y, dienTich: e.target.value.replace(",", ".") } : y)))} />
              <input style={{ flex: 1 }} aria-label="Căn cứ ngưỡng tách thửa" className={x.canCu.trim() ? "" : "loi-nhap"} placeholder="Căn cứ: Điều, khoản PL I QĐ 106/2025 *" value={x.canCu} onChange={(e) => setNguong(nguong.map((y, j) => (j === i ? { ...y, canCu: e.target.value } : y)))} />
              <button className="nut nut-chu nut-nho" aria-label="Xóa ngưỡng" onClick={() => setNguong(nguong.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
          <div className="nhom-nut">
            <button className="nut nut-nho" onClick={() => setNguong([...nguong, { id: taoId(), loaiDat: "", dienTich: "", canCu: "" }])}>+ Ngưỡng</button>
            <button className="nut nut-nho nut-chinh" disabled={!quyen("SUA_HO_SO")} onClick={() => void luuDuAn({ ...p.duAn, tachThuaToiThieu: nguong.filter((x) => x.loaiDat.trim() && Number(x.dienTich) > 0) })}>Lưu ngưỡng của dự án</button>
          </div>
          <div className="chu-nho mo">Ngưỡng thiếu căn cứ không được dùng. Nhập đúng theo nguyên văn văn bản (loại đất, khu vực xã/phường).</div>
        </div>
      )}
    </div>
  );
}
