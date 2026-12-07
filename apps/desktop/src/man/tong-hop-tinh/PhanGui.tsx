/** Cấp xã: gửi gói dữ liệu lên tỉnh (tệp hoặc cổng), cài đặt cổng — K-4: tách từ man/TongHopTinh.tsx. */
import { KHOA_SO_VB, type SoVanBanDi, type VanBanDi } from "../../so-van-ban";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { layTienDoNen, ngheTinhNen, tinhNen, type ViecTinh } from "../../tinh-nen";
import { TienDoTinhNen } from "../../thanh-phan/CongTinhNen";
import { ChonTep } from "../../thanh-phan/ChonTep";
import { useUngDung } from "../../ung-dung";
import { taiXuong } from "../../tai-xuong";
import { taoId } from "../../mo-hinh";
import { donViSuDung } from "../../don-vi";
import { PHIEN_BAN } from "../../phien-ban";
import { DUOI_GOI, DUOI_KHOA, KHOA_CD_GUI, KHOA_CD_KHOA_TINH, LoiGoiTinh, docTepKhoa, kiemVanTay, nhomVanTay, tenTepGoi, tomTatDuAn, type KhoaCongKhaiTinh } from "../../tong-hop-tinh/goi-tinh";
import { chuanDiaChi, docCauHinhCong, guiGoiLenCong, kiemTraCong, luuCauHinhCong, nhacCapNhatCong, xoaCauHinhCong, type CauHinhCong, type VaiTroCong } from "../../tong-hop-tinh/cong-tinh";
import { SU_KIEN_TU_GUI, lanTuGuiTiep, taoGoiTheoCaiDat, type CaiDatGui } from "../../tong-hop-tinh/tu-gui";
import { homNay, loiChu, ngayGio } from "./chung";

export function PhanGui() {
  const { kho, dsDuAn, hoCua, quyen, taiKhoan, dsDonVi, bao, ghiNhatKy, lich, chinhSach } = useUngDung();
  const [khoa, setKhoa] = useState<KhoaCongKhaiTinh | null>(null);
  const [gui, setGui] = useState<CaiDatGui | null>(null);
  const [dang, setDang] = useState("");
  const [soTep, setSoTep] = useState<Map<string, number>>(new Map());
  const [soDi, setSoDi] = useState<VanBanDi[]>([]);
  const [cong, setCong] = useState<CauHinhCong | null>(() => docCauHinhCong("XA"));
  useEffect(() => {
    void (async () => {
      setKhoa(await kho.docCaiDat<KhoaCongKhaiTinh>(KHOA_CD_KHOA_TINH));
      const g = await kho.docCaiDat<CaiDatGui>(KHOA_CD_GUI);
      setGui(g ?? { maGui: taoId(), ten: donViSuDung(dsDonVi)?.ten ?? "" });
      const m = new Map<string, number>();
      for (const d of dsDuAn) m.set(d.id, (await kho.dsDinhKem(d.id)).filter((x) => !x.daXoa && !x.thayBoi).length);
      setSoTep(m);
      setSoDi((await kho.docCaiDat<SoVanBanDi>(KHOA_SO_VB).catch(() => null))?.ds ?? []);
    })();
  }, [kho, dsDuAn, dsDonVi]);
  const kemTep = gui?.kemTep ?? true;
  const kemBanDo = gui?.kemBanDo ?? true;
  const dsChon = useMemo(() => dsDuAn.filter((d) => !d.tapHuan && !gui?.boQua?.includes(d.id)), [dsDuAn, gui?.boQua]);
  // 1.3.0 (D): dữ liệu lớn chưa tính → tính nền theo lát (tinh-nen.ts), xem trước tóm tắt hiện khi xong — không đứng giao diện
  const lanNen = useSyncExternalStore(ngheTinhNen, () => layTienDoNen().lan);
  const dangTinhNen = useMemo(
    () => tinhNen(dsChon.flatMap((d) => { const cs = chinhSach(d); return hoCua(d.id).map((h): ViecTinh => [cs, d, h]); })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- lanNen: kiểm lại khi một lần tính nền xong
    [dsChon, hoCua, chinhSach, lanNen],
  );
  const tomTat = useMemo(() => (dangTinhNen ? null : tomTatDuAn(dsChon, dsChon.flatMap((d) => hoCua(d.id)), (id) => soTep.get(id) ?? 0, homNay(), lich, soDi)), [dangTinhNen, dsChon, hoCua, soTep, lich, soDi]);
  const coQuyenGui = quyen("SAO_LUU");

  const nhapKhoa = async (f: File | undefined) => {
    if (!f) return;
    try {
      const { congKhai } = docTepKhoa(await f.text());
      if (!(await kiemVanTay(congKhai))) throw new LoiGoiTinh("Tệp khóa hỏng (vân tay không khớp khóa).");
      await kho.luuCaiDat(KHOA_CD_KHOA_TINH, congKhai);
      setKhoa(congKhai);
      await ghiNhatKy("Nhập khóa công khai cấp tỉnh", `${congKhai.donVi} · vân tay ${nhomVanTay(congKhai.vanTay)}`);
      bao("Đã nhập khóa của tỉnh — gọi điện đối chiếu vân tay với cấp tỉnh trước khi gửi");
    } catch (e) {
      bao(loiChu(e), "loi");
    }
  };
  const luuGui = async (g: CaiDatGui) => {
    setGui(g);
    await kho.luuCaiDat(KHOA_CD_GUI, g).catch(() => undefined);
  };
  /** Đổi một phần cài đặt gửi và lưu ngay (tự gửi định kỳ dùng đúng lựa chọn này). */
  const doiGui = (x: Partial<CaiDatGui>) =>
    gui && void luuGui({ ...gui, ...x }).then(() => { if (x.tuDong) window.dispatchEvent(new Event(SU_KIEN_TU_GUI)); }); // bật/đổi chu kỳ: kiểm tra ngay
  const taoGoi = async () => {
    if (!khoa || !gui) throw new LoiGoiTinh("Chưa có khóa của tỉnh");
    return taoGoiTheoCaiDat(kho, gui, { khoaTinh: khoa, ungDung: PHIEN_BAN, nguoiXuat: taiKhoan ? `${taiKhoan.hoTen} (${taiKhoan.ten})` : "" });
  };
  const ghiLanGui = async (cach: string, chiTiet: string) => {
    const { loiTuGui: _bo, ...con } = gui!;
    const g = { ...con, lanGui: { luc: new Date().toISOString(), cach } };
    await luuGui(g);
    await ghiNhatKy(`Gửi dữ liệu lên tỉnh (${cach})`, chiTiet);
  };
  const xuatTep = async () => {
    setDang("Đang tạo gói…");
    try {
      const g = await taoGoi();
      const noi = await taiXuong(g.bytes, tenTepGoi(g.thongTin.donViGui, g.thongTin.luc), "application/octet-stream");
      if (!noi) return;
      await ghiLanGui("tệp", `${g.thongTin.soDuAn} dự án, ${g.thongTin.soHo} hồ sơ, ${g.thongTin.soDinhKem} tệp đính kèm, ${g.thongTin.soBanDo} bản đồ · ${(g.bytes.length / 1048576).toFixed(1)} MB · ${noi}`);
      bao("Đã xuất gói — gửi tệp này cho cấp tỉnh (thư điện tử công vụ, Zalo, USB…). Chỉ máy cấp tỉnh mở được.");
    } catch (e) {
      bao(loiChu(e), "loi");
    } finally {
      setDang("");
    }
  };
  const guiCong = async () => {
    if (!cong) return;
    setDang("Đang tạo gói và gửi lên cổng…");
    try {
      const g = await taoGoi();
      const r = await guiGoiLenCong(cong, g.bytes);
      await ghiLanGui("cổng Cloudflare", `${g.thongTin.soDuAn} dự án, ${g.thongTin.soHo} hồ sơ · ${(r.kichThuoc / 1048576).toFixed(1)} MB`);
      bao(`Đã gửi lên cổng của tỉnh lúc ${ngayGio(r.luc)}`);
    } catch (e) {
      bao(loiChu(e), "loi");
    } finally {
      setDang("");
    }
  };

  if (!gui) return <div className="trong">Đang tải…</div>;
  return (
    <div className="tht-luoi">
      <div className="the">
        <div className="the-dau"><h3>1. Khóa của tỉnh</h3></div>
        <div className="the-than luoi" style={{ gap: 10 }}>
          {khoa ? (
            <>
              <div>Gói chỉ mở được bằng khóa của: <b>{khoa.donVi}</b></div>
              <div>Vân tay khóa: <span className="tht-van-tay" aria-label="Vân tay khóa tỉnh">{nhomVanTay(khoa.vanTay)}</span></div>
              <div className="mo chu-nho">Gọi điện cho cấp tỉnh đọc đối chiếu vân tay này một lần (tránh nhận nhầm tệp khóa giả).</div>
            </>
          ) : (
            <div className="thong-bao thong-bao-vang chu-nho" style={{ margin: 0 }}>Chưa có khóa của tỉnh. Cấp tỉnh gửi tệp <code>{DUOI_KHOA}</code> (Tổng hợp tỉnh → Xuất khóa công khai gửi các xã); nhập tệp đó tại đây một lần.</div>
          )}
          {quyen("CAI_DAT") ? (
            <div className="chu-nho tht-o">{khoa ? "Thay bằng tệp khóa khác" : "Nhập tệp khóa của tỉnh"}
              <ChonTep accept={`${DUOI_KHOA},.json`} aria-label="Chọn tệp khóa của tỉnh" onChange={(e) => void nhapKhoa(e.target.files?.[0])} />
            </div>
          ) : <div className="mo chu-nho">Cần tài khoản quản trị hoặc lãnh đạo để nhập khóa.</div>}
        </div>
      </div>

      <div className="the">
        <div className="the-dau"><h3>2. Nội dung gửi</h3></div>
        <div className="the-than luoi" style={{ gap: 10 }}>
          <label className="chu-nho tht-o">Tên đơn vị gửi
            <input aria-label="Tên đơn vị gửi" value={gui.ten} placeholder="vd. UBND xã Chiềng Mung" onChange={(e) => setGui({ ...gui, ten: e.target.value })} onBlur={() => void luuGui(gui)} />
          </label>
          <div className="chu-nho">Dự án gửi ({dsChon.length}/{dsDuAn.length}):</div>
          <div style={{ maxHeight: 220, overflow: "auto", border: "1px solid var(--vien)", borderRadius: 8, padding: 8 }}>
            {dsDuAn.map((d) => (
              <label key={d.id} className="chu-nho" style={{ display: "flex", gap: 6, padding: "2px 0" }}>
                <input type="checkbox" checked={!gui.boQua?.includes(d.id)} onChange={(e) => { const bo = new Set(gui.boQua ?? []); if (e.target.checked) bo.delete(d.id); else bo.add(d.id); doiGui({ boQua: [...bo] }); }} />
                <span>{d.ten}{d.xa ? ` · ${d.xa}` : ""} · {hoCua(d.id).length} hồ sơ</span>
              </label>
            ))}
            {!dsDuAn.length && <div className="mo">Chưa có dự án.</div>}
          </div>
          <label className="chu-nho"><input type="checkbox" checked={kemTep} onChange={(e) => doiGui({ kemTep: e.target.checked })} /> Kèm tệp đính kèm, tài liệu dự án ({[...soTep.entries()].filter(([id]) => dsChon.some((d) => d.id === id)).reduce((s, [, n]) => s + n, 0)} tệp)</label>
          <label className="chu-nho"><input type="checkbox" checked={kemBanDo} onChange={(e) => doiGui({ kemBanDo: e.target.checked })} /> Kèm bản đồ địa chính (DGN, DXF) đã nạp</label>
          <div className="mo chu-nho">Gói gồm đầy đủ dữ liệu các dự án chọn (hồ sơ hộ, kiểm đếm, phương án, tiến độ, văn bản đã ghi số){kemTep ? ", tệp đính kèm" : ""}{kemBanDo ? ", bản đồ" : ""} — không gồm tài khoản, mật khẩu, nhật ký hệ thống.</div>
        </div>
      </div>

      <div className="the">
        <div className="the-dau"><h3>3. Gửi</h3></div>
        <div className="the-than luoi" style={{ gap: 10 }}>
          {tomTat ? (
            <div className="tht-chi-so">
              <div><b>{tomTat.length}</b><span>dự án</span></div>
              <div><b>{tomTat.reduce((s, x) => s + x.soHo, 0)}</b><span>hồ sơ</span></div>
              <div><b>{tomTat.reduce((s, x) => s + (x.theoTrangThai.HOAN_THANH ?? 0), 0)}</b><span>đã bàn giao</span></div>
            </div>
          ) : <TienDoTinhNen ghiChu="Số liệu xem trước của gói hiện khi tính xong; vẫn xuất gói được trong lúc chờ (gói chứa dữ liệu gốc, tỉnh tự tính)." />}
          {gui.lanGui && <div className="chu-nho">Lần gửi gần nhất: <b>{ngayGio(gui.lanGui.luc)}</b> ({gui.lanGui.cach})</div>}
          {!coQuyenGui && <div className="thong-bao thong-bao-vang chu-nho" style={{ margin: 0 }}>Tài khoản không có quyền sao lưu, xuất dữ liệu — không gửi được.</div>}
          <div className="nhom-nut">
            <button className="nut nut-chinh" disabled={!khoa || !coQuyenGui || !dsChon.length || !gui.ten.trim() || !!dang} onClick={() => void xuatTep()}>Xuất gói gửi tỉnh ({DUOI_GOI})</button>
            {cong && <button className="nut" disabled={!khoa || !coQuyenGui || !dsChon.length || !gui.ten.trim() || !!dang} onClick={() => void guiCong()}>Gửi lên cổng của tỉnh</button>}
          </div>
          {dang && <div className="mo" role="status">{dang}</div>}
          <div className="mo chu-nho">Gói được mã hóa (AES-256) bằng khóa của tỉnh: người chuyển tệp, hộp thư, Zalo hay cổng Cloudflare đều không đọc được nội dung. Gửi lại bất kỳ lúc nào — tỉnh luôn giữ bản mới nhất.</div>
          {cong && (
            <div className="tht-tu-gui" aria-label="Tự động gửi định kỳ">
              <label className="chu-nho" style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                <input type="checkbox" aria-label="Bật tự động gửi" checked={!!gui.tuDong?.bat} disabled={!coQuyenGui || !khoa} onChange={(e) => doiGui({ tuDong: { bat: e.target.checked, soNgay: gui.tuDong?.soNgay ?? 0 }, loiTuGui: undefined })} />
                Tự động gửi lên cổng của tỉnh, mỗi
                <input type="number" min={1} max={365} aria-label="Chu kỳ tự gửi (ngày)" style={{ width: 70 }} value={gui.tuDong?.soNgay || ""} placeholder="số" onChange={(e) => doiGui({ tuDong: { bat: !!gui.tuDong?.bat, soNgay: Math.max(0, Math.floor(Number(e.target.value) || 0)) } })} />
                ngày
              </label>
              {gui.tuDong?.bat && !(gui.tuDong.soNgay >= 1) && <div className="chu-nho" style={{ color: "var(--do)" }}>Nhập số ngày giữa hai lần gửi.</div>}
              {(() => {
                const tiep = lanTuGuiTiep(gui);
                return tiep ? <div className="chu-nho">Lần tự gửi tiếp theo: <b>{tiep.getTime() <= Date.now() ? "ngay khi phần mềm đang mở (trong vài phút)" : ngayGio(tiep.toISOString())}</b>. Gửi theo lựa chọn dự án, tệp đính kèm, bản đồ ở mục 2; chỉ chạy khi phần mềm đang mở (máy đơn hoặc máy chủ).</div> : null;
              })()}
              {gui.loiTuGui && <div className="chu-nho" style={{ color: "var(--do)" }}>Lần tự gửi {ngayGio(gui.loiTuGui.luc)} không thành công: {gui.loiTuGui.loi} — phần mềm thử lại sau 1 giờ.</div>}
            </div>
          )}
          <CaiDatCong vaiTro="XA" cong={cong} datCong={setCong} />
        </div>
      </div>
    </div>
  );
}

/** Cài đặt cổng Cloudflare (địa chỉ + mã truy cập) — xã dùng mã do tỉnh cấp; tỉnh dùng mã quản trị. */
export function CaiDatCong({ vaiTro, cong, datCong }: { vaiTro: VaiTroCong; cong: CauHinhCong | null; datCong: (c: CauHinhCong | null) => void }) {
  const { bao, quyen } = useUngDung();
  const [mo, setMo] = useState(false);
  const [diaChi, setDiaChi] = useState(cong?.diaChi ?? "");
  const [ma, setMa] = useState("");
  const [maMoi, setMaMoi] = useState("");
  const luu = async () => {
    try {
      chuanDiaChi(diaChi);
      const c = await luuCauHinhCong(vaiTro, diaChi, ma);
      const tt = await kiemTraCong(c).catch((e) => {
        xoaCauHinhCong(vaiTro);
        throw e;
      });
      if (tt.vaiTro !== vaiTro) {
        xoaCauHinhCong(vaiTro);
        throw new Error(vaiTro === "XA" ? "Đây là mã quản trị của tỉnh — xã dùng mã truy cập được tỉnh cấp riêng" : "Đây là mã của một xã — cần mã quản trị của cổng");
      }
      datCong(c);
      setMa("");
      const nhac = nhacCapNhatCong(tt);
      bao(`${vaiTro === "XA" ? `Đã kết nối cổng — mã của ${tt.ten ?? tt.ma}` : "Đã kết nối cổng với quyền quản trị"}${nhac ? `. ${nhac}` : ""}`, nhac ? "loi" : undefined);
    } catch (e) {
      bao(loiChu(e), "loi");
    }
  };
  if (!quyen("CAI_DAT")) return cong ? <div className="mo chu-nho">Đã cài đặt cổng: {cong.diaChi}</div> : null;
  return (
    <div style={{ borderTop: "1px solid var(--vien)", paddingTop: 10 }}>
      <button className="nut nut-chu nut-nho tht-cong-nut" aria-expanded={mo} onClick={() => setMo(!mo)}>{mo ? "▾" : "▸"} Cổng Cloudflare của tỉnh {cong ? `(đã kết nối: ${cong.diaChi})` : "(tùy chọn)"}</button>
      {mo && (
        <div className="luoi" style={{ gap: 8, marginTop: 8 }}>
          <div className="mo chu-nho">
            {vaiTro === "XA"
              ? "Cấp tỉnh gửi cho xã: địa chỉ cổng và một mã truy cập riêng của xã (bấm \"Cấp mã\" ở phần Tổng hợp tỉnh). Dán vào đây một lần; sau đó bấm \"Gửi lên cổng của tỉnh\"."
              : "Địa chỉ Worker sau khi triển khai (docs/21, mục 4) và mã quản trị đã đặt bằng lệnh wrangler secret put MA_QUAN_TRI."}
          </div>
          <label className="chu-nho tht-o">Địa chỉ cổng<input aria-label={`Địa chỉ cổng ${vaiTro}`} value={diaChi} placeholder="https://gpmb-cong-tinh.<tai-khoan>.workers.dev" onChange={(e) => setDiaChi(e.target.value)} /></label>
          <label className="chu-nho tht-o">{vaiTro === "XA" ? "Mã truy cập của xã" : "Mã quản trị"}<input type="password" autoComplete="off" aria-label={`Mã truy cập cổng ${vaiTro}`} value={ma} placeholder={cong ? "•••••• (đã lưu — dán mã mới để thay)" : ""} onChange={(e) => setMa(e.target.value)} /></label>
          <div className="nhom-nut">
            <button className="nut nut-chinh nut-nho" disabled={!diaChi.trim() || !ma.trim()} onClick={() => void luu()}>Lưu và kiểm tra kết nối</button>
            {cong && <button className="nut nut-nho" onClick={() => void kiemTraCong(cong).then((t) => { const nhac = nhacCapNhatCong(t); bao(`Kết nối tốt (${t.vaiTro === "TINH" ? "quản trị" : t.ten ?? t.ma}${t.phienBanCong ? `, mã Worker bản ${t.phienBanCong}` : ""})${nhac ? `. ${nhac}` : ""}`, nhac ? "loi" : undefined); }, (e) => bao(loiChu(e), "loi"))}>Kiểm tra lại</button>}
            {cong && <button className="nut nut-nguy nut-nho" onClick={() => { if (confirm("Xóa cài đặt cổng khỏi máy này?")) { xoaCauHinhCong(vaiTro); datCong(null); } }}>Xóa cài đặt cổng</button>}
            {vaiTro === "TINH" && <button className="nut nut-nho" onClick={() => { const u = crypto.getRandomValues(new Uint8Array(32)); setMaMoi(btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")); }}>Tạo mã quản trị ngẫu nhiên</button>}
          </div>
          {maMoi && <div className="chu-nho">Mã quản trị mới (dùng cho lệnh <code>wrangler secret put MA_QUAN_TRI</code>, rồi dán vào ô trên; cất giữ như mật khẩu):<div className="tht-ma">{maMoi}</div></div>}
          <div className="mo chu-nho">Mã lưu trên máy này{vaiTro === "XA" ? "" : ""}, mã hóa bằng tài khoản Windows khi dùng bản cài.</div>
        </div>
      )}
    </div>
  );
}

/* ================================ CẤP TỈNH ================================ */
