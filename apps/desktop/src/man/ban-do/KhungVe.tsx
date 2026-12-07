import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { NGUON_ANH_NEN, diemTrongThua, docKinhTuyen, ghiKinhTuyen, mauUrlHopLe, type Diem } from "@gpmb/gis";
import { THU_TU_TRANG_THAI, TT_GPMB } from "../../trang-thai";
import { Chon } from "../../thanh-phan/Chon";
import { boOLoi } from "./anh-nen";
import { chieuRanhXa, cungTenXa, napRanhXa, xaChua, type RanhXa } from "./ranh-xa";
import { TEN_KIEU_BAT, TEN_LOAI, batDiemNangCao, chieuDai, chuanBiVe, dienTich, hinhTuVong, khoangCach, mauLop, phamViToanBo, timPhanTu, type ChuVe, type HinhVe, type KieuBat } from "./hinh-hoc";
import { ANH_NEN_MAC_DINH, CONG_CU, so, docLuu, ghiLuu, KHOA_DONG_Y_ANH, nguonAnh, type CaiDatAnhNen, type CongCu, type KhungVeProps } from "./khung-ve-chung";
import { veBanDo } from "./ve-ban-do";
export { ANH_NEN_MAC_DINH, MAU_GHI_CHU, docCaiDatAnhNen, nguonAnh, type CaiDatAnhNen, type KhungVeProps } from "./khung-ve-chung";

/**
 * Trình xem bản đồ kiểu MicroStation (phục vụ GPMB, chỉ đọc): lăn chuột phóng to/thu nhỏ tại con trỏ (không cuộn trang),
 * kéo để di chuyển, phóng theo khung; bật/tắt từng lớp (level) của tệp DGN; công cụ thông tin phần tử, đo khoảng cách,
 * đo diện tích, lấy tọa độ; bắt điểm vào đỉnh; nền đen/sáng. Lớp phủ GPMB (thửa, ranh, tô màu) vẽ trên nền bản vẽ.
 */
export function KhungVe(p: KhungVeProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const khoa = `gpmb-ban-do-${p.khoaLuu ?? "chung"}`;
  const [cheDo, setCheDo] = useState<"HIEN_TRANG" | "PHAM_VI">("HIEN_TRANG");
  const [lop, setLop] = useState({ nen: true, thua: true, to: true, ranh: true, nhan: true, diaDanh: true, xa: docLuu<boolean>(`gpmb-ban-do-lop-xa`, true), tuyenGia: docLuu<boolean>(`gpmb-ban-do-lop-tuyen-gia`, true) });
  useEffect(() => { ghiLuu("gpmb-ban-do-lop-xa", lop.xa); }, [lop.xa]);
  useEffect(() => { ghiLuu("gpmb-ban-do-lop-tuyen-gia", lop.tuyenGia); }, [lop.tuyenGia]);
  const [lopAn, setLopAn] = useState<Set<number>>(() => new Set(docLuu<number[]>(`${khoa}-lop-an`, [])));
  const [nenToi, setNenToi] = useState<boolean>(() => docLuu(`${khoa}-nen-toi`, false));
  const [mauTheoLop, setMauTheoLop] = useState<boolean>(() => docLuu(`${khoa}-mau-lop`, true));
  const [kieuBat, setKieuBat] = useState<Set<KieuBat>>(() => new Set(docLuu<KieuBat[]>(`gpmb-ban-do-kieu-bat`, ["DINH"])));
  const bat = kieuBat.size > 0;
  const doiKieuBat = (k: KieuBat, co: boolean) => {
    const s2 = new Set(kieuBat);
    if (co) s2.add(k);
    else s2.delete(k);
    setKieuBat(s2);
    ghiLuu("gpmb-ban-do-kieu-bat", [...s2]);
  };
  const [cong, setCong] = useState<CongCu>("CHON");
  const [anhNen, setAnhNenS] = useState<CaiDatAnhNen>(() => ({ ...ANH_NEN_MAC_DINH, ...docLuu<Partial<CaiDatAnhNen>>(`${khoa}-anh-nen`, {}) }));
  const setAnhNen = (c: Partial<CaiDatAnhNen>) => {
    const moi = { ...anhNen, ...c };
    setAnhNenS(moi);
    ghiLuu(`${khoa}-anh-nen`, moi);
  };
  const [ktNhap, setKtNhap] = useState(() => ghiKinhTuyen(anhNen.kt));
  const [taiO, setTaiO] = useState(0);
  // Ranh giới xã, phường (tệp trong máy) đổi sang VN-2000 theo kinh tuyến trục đang dùng cho ảnh nền
  const [ranhXa, setRanhXa] = useState<RanhXa[] | null>(null);
  const [loiXa, setLoiXa] = useState("");
  useEffect(() => {
    if (!lop.xa) return;
    let huy = false;
    napRanhXa().then((t) => !huy && setRanhXa(chieuRanhXa(t, { kinhTuyenTruc: anhNen.kt, mui: anhNen.mui }))).catch((e) => !huy && setLoiXa(String((e as Error).message ?? e)));
    return () => { huy = true; };
  }, [lop.xa, anhNen.kt, anhNen.mui]);
  const [trangThaiAnh, setTrangThaiAnh] = useState<{ tong: number; loi: number; z: number; phongTo: number; mucThay: number } | null>(null);
  const choVe = useRef(false);
  const batAnhNen = (bat: boolean) => {
    if (bat && !docLuu(KHOA_DONG_Y_ANH, false)) {
      const host = (() => { try { return new URL(nguonAnh(anhNen).url.replace(/[{}]/g, "")).host; } catch { return "máy chủ ảnh"; } })();
      if (!confirm(`Bật ảnh vệ tinh: phần mềm tải ô ảnh từ ${host} qua Internet.\n\nChỉ gửi số hiệu ô ảnh (mức phóng z, cột x, hàng y) của khung đang xem — từ đó máy chủ biết khu vực đang xem; KHÔNG gửi hồ sơ, tên chủ, số liệu thửa, tệp bản đồ.\n\nĐồng ý bật?`)) return;
      ghiLuu(KHOA_DONG_Y_ANH, true);
    }
    boOLoi();
    setAnhNen({ bat });
  };
  // Bảng "Lớp bản đồ" (kiểu Level Manager): các mục mở/đóng độc lập; nhớ theo máy
  const [bangLop, setBangLop] = useState<Set<string>>(() => new Set(docLuu<string[]>(`${khoa}-muc`, ["GPMB", "CHU_GIAI"])));
  const [anBang, setAnBang] = useState<boolean>(() => docLuu(`${khoa}-an-bang`, false));
  // Thanh công cụ thu gọn về góc trái (nhớ theo máy như bảng lớp)
  const [anThanh, setAnThanh] = useState<boolean>(() => docLuu(`${khoa}-an-thanh`, false));
  const batMuc = (m: string) => {
    const s = new Set(bangLop);
    if (s.has(m)) s.delete(m);
    else s.add(m);
    setBangLop(s);
    ghiLuu(`${khoa}-muc`, [...s]);
  };
  useEffect(() => { ghiLuu(`${khoa}-an-bang`, anBang); }, [khoa, anBang]);
  useEffect(() => { ghiLuu(`${khoa}-an-thanh`, anThanh); }, [khoa, anThanh]);
  const [timLop, setTimLop] = useState("");
  const [nhin, setNhin] = useState<{ cx: number; cy: number; tyLe: number } | null>(null);
  const [toaDo, setToaDo] = useState<string>("");
  const [diemDo, setDiemDo] = useState<Diem[]>([]);
  const [xongDo, setXongDo] = useState(false);
  const [troDo, setTroDo] = useState<Diem | null>(null);
  const [batHien, setBatHien] = useState<(Diem & { kieu?: KieuBat }) | null>(null);
  const [khung, setKhung] = useState<{ a: Diem; b: Diem } | null>(null);
  const [thongTin, setThongTin] = useState<{ hinh?: HinhVe; chu?: ChuVe; diem?: Diem } | null>(null);
  const keo = useRef<{ x: number; y: number; cx: number; cy: number; di: boolean; giua: boolean } | null>(null);
  const nhinRef = useRef(nhin);
  useLayoutEffect(() => {
    nhinRef.current = nhin;
  }, [nhin]);
  const { pham } = p.dl;

  useEffect(() => { ghiLuu(`${khoa}-lop-an`, [...lopAn]); }, [khoa, lopAn]);
  useEffect(() => { ghiLuu(`${khoa}-nen-toi`, nenToi); }, [khoa, nenToi]);
  useEffect(() => { ghiLuu(`${khoa}-mau-lop`, mauTheoLop); }, [khoa, mauTheoLop]);

  const ve = useMemo(() => chuanBiVe(p.dl.ban), [p.dl]);
  const hinhHien = useMemo(() => ve.hinh.filter((h) => !lopAn.has(h.lop)), [ve, lopAn]);
  const chuHien = useMemo(() => ve.chu.filter((c) => !lopAn.has(c.lop)), [ve, lopAn]);
  const phamToanBo = useMemo(() => phamViToanBo(ve.hinh, ve.chu), [ve]);
  const hinhThua = useMemo(() => p.dl.kq.thua.map((t) => hinhTuVong(t.vong)), [p.dl]);

  const vuaKhung = (r: { minX: number; minY: number; maxX: number; maxY: number }) => {
    const cv = ref.current;
    if (!cv) return;
    const W = cv.clientWidth, H = cv.clientHeight;
    setNhin({ cx: (r.minX + r.maxX) / 2, cy: (r.minY + r.maxY) / 2, tyLe: Math.min(W / (r.maxX - r.minX), H / (r.maxY - r.minY)) * 0.92 });
  };

  // Lăn chuột: phóng/thu tại con trỏ. Gắn trực tiếp, không thụ động, để chặn cuộn trang.
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const f = (e: WheelEvent) => {
      e.preventDefault();
      const v = nhinRef.current;
      if (!v) return;
      const r = cv.getBoundingClientRect();
      const d = { x: (e.clientX - r.left - r.width / 2) / v.tyLe + v.cx, y: (r.height / 2 - (e.clientY - r.top)) / v.tyLe + v.cy };
      const k = Math.pow(1.0015, -e.deltaY * (e.deltaMode === 1 ? 33 : 1));
      const tyLe = Math.max(0.002, Math.min(400, v.tyLe * k));
      const moi = { tyLe, cx: d.x - (d.x - v.cx) * (v.tyLe / tyLe), cy: d.y - (d.y - v.cy) * (v.tyLe / tyLe) };
      nhinRef.current = moi; // nhiều nấc lăn liên tiếp trước khi vẽ lại vẫn cộng dồn đúng
      setNhin(moi);
    };
    cv.addEventListener("wheel", f, { passive: false });
    return () => cv.removeEventListener("wheel", f);
  }, []);

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDiemDo([]);
        setXongDo(false);
        setKhung(null);
        setThongTin(null);
      }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const veLai = () => veBanDo(cv, p, { cheDo, lop, nenToi, mauTheoLop, cong, anhNen, setTaiO, ranhXa, trangThaiAnh, setTrangThaiAnh, choVe, nhin, setNhin, diemDo, xongDo, troDo, batHien, khung, thongTin, pham, hinhHien, chuHien });
    veLai();
    const ro = new ResizeObserver(veLai);
    ro.observe(cv);
    return () => ro.disconnect();
  }, [nhin, hinhHien, chuHien, p.dl, p.thuHoi, p.vungChon.join("|"), p.thuaChon, p.chon, p.ttThua, p.khoaThua, pham, lop, cheDo, nenToi, mauTheoLop, diemDo, troDo, xongDo, khung, batHien, thongTin, cong, p.thuaQuet, p.ranhThem, p.lopPhu, anhNen, taiO, ranhXa, p.xaDuAn, p.khungIn, p.tuyenGia]); // eslint-disable-line react-hooks/exhaustive-deps

  const doiToaDo = (e: { clientX: number; clientY: number }): Diem => {
    const cv = ref.current!;
    const r = cv.getBoundingClientRect();
    const v = nhin!;
    return { x: (e.clientX - r.left - r.width / 2) / v.tyLe + v.cx, y: (r.height / 2 - (e.clientY - r.top)) / v.tyLe + v.cy };
  };
  const coBat = cong === "DO_DAI" || cong === "DO_DT" || cong === "TOA_DO" || cong === "GHI_CHU";
  const diemBat = (d: Diem): Diem & { kieu?: KieuBat } => {
    if (!bat || !coBat || !nhin) return d;
    const r = 10 / nhin.tyLe;
    const truoc = cong === "DO_DAI" || cong === "DO_DT" ? (diemDo.length && !xongDo ? diemDo[diemDo.length - 1] : null) : null;
    const kq = batDiemNangCao(d, hinhHien, r, kieuBat, truoc) ?? (lop.thua ? batDiemNangCao(d, hinhThua, r, kieuBat, truoc) : null);
    return kq ? { ...kq.d, kieu: kq.kieu } : d;
  };
  const doiCong = (c: CongCu) => {
    setCong(c);
    setDiemDo([]);
    setXongDo(false);
    setTroDo(null);
    setKhung(null);
    setBatHien(null);
    if (c !== "CHON" && c !== "TOA_DO") setThongTin(null);
  };
  // Tìm thửa/chủ: phóng tới thửa (nới 3 lần kích thước thửa, tối thiểu 60 m)
  useEffect(() => {
    const v = p.phongToi?.vong[0];
    if (!v?.length) return;
    const xs = v.map((d) => d.x), ys = v.map((d) => d.y);
    if (p.phongToi?.vua) return vuaKhung({ minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) });
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const r = Math.max(30, (Math.max(...xs) - Math.min(...xs)) * 1.5, (Math.max(...ys) - Math.min(...ys)) * 1.5);
    vuaKhung({ minX: cx - r, maxX: cx + r, minY: cy - r, maxY: cy + r });
  }, [p.phongToi?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  // Nút "Vẽ ranh trên bản đồ" ở ngoài: chuyển sang công cụ vẽ vùng
  useEffect(() => {
    if (p.batVeVung) doiCong("DO_DT");
  }, [p.batVeVung]);
  useEffect(() => {
    if (p.batGhiChu) doiCong("GHI_CHU");
  }, [p.batGhiChu]);

  const ketQuaDo = diemDo.length > 1 ? { dai: chieuDai(cong === "DO_DT" && xongDo ? [...diemDo, diemDo[0]!] : diemDo), dt: cong === "DO_DT" ? dienTich(diemDo) : 0 } : null;
  const dsLopLoc = ve.lop.filter((l) => !timLop || `${l.lop} ${l.ten ?? ""}`.toLowerCase().includes(timLop.toLowerCase()));

  return (
    <div className={`ban-do${nenToi ? " ban-do-toi" : ""}`}>
      <canvas
        ref={ref}
        data-cong-cu={cong}
        onContextMenu={(e) => {
          e.preventDefault();
          // 1.0.9 — chuột phải kiểu MicroStation khi đang dùng công cụ: kết thúc lệnh, không mở menu chung.
          // Đang đo dở → kết thúc phép đo (giữ kết quả); đang kéo khung → bỏ khung; không còn gì dở → về công cụ Chọn.
          if (cong === "CHON") return; // công cụ Chọn: để menu chuột phải chung hiện như cũ
          e.stopPropagation();
          if ((cong === "DO_DAI" || cong === "DO_DT") && diemDo.length && !xongDo) setXongDo(true);
          else if (khung) setKhung(null);
          else doiCong("CHON");
        }}
        onMouseDown={(e) => {
          if (!nhin) return;
          const giua = e.button === 1;
          if (e.button === 2) return;
          if ((cong === "PHONG_KHUNG" || cong === "QUET" || cong === "KHUNG_IN") && !giua) {
            const d = doiToaDo(e);
            setKhung({ a: d, b: d });
            return;
          }
          if (!giua && (cong === "DO_DAI" || cong === "DO_DT" || cong === "TOA_DO")) return;
          e.preventDefault();
          keo.current = { x: e.clientX, y: e.clientY, cx: nhin.cx, cy: nhin.cy, di: false, giua };
        }}
        onMouseMove={(e) => {
          if (!nhin) return;
          const d = doiToaDo(e);
          const xa = lop.xa && ranhXa ? xaChua(ranhXa, d) : undefined;
          setToaDo(`X ${so(d.y, 2)} · Y ${so(d.x, 2)}${xa ? ` · ${xa.ten}` : ""}`);
          if (khung) setKhung({ ...khung, b: d });
          if (coBat) {
            const b = diemBat(d);
            setBatHien(b !== d ? b : null);
            if ((cong === "DO_DAI" || cong === "DO_DT") && diemDo.length && !xongDo) setTroDo(b);
          }
          const k = keo.current;
          if (!k) return;
          const dx = e.clientX - k.x, dy = e.clientY - k.y;
          if (Math.abs(dx) + Math.abs(dy) > 3) k.di = true;
          if (k.di) setNhin({ ...nhin, cx: k.cx - dx / nhin.tyLe, cy: k.cy + dy / nhin.tyLe });
        }}
        onMouseUp={(e) => {
          if (!nhin || e.button === 2) return;
          if (khung) {
            const { a, b } = khung;
            setKhung(null);
            const r = { minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minY: Math.min(a.y, b.y), maxY: Math.max(a.y, b.y) };
            if (cong === "KHUNG_IN") {
              if (Math.abs(a.x - b.x) * nhin.tyLe > 8 && Math.abs(a.y - b.y) * nhin.tyLe > 8) p.datKhungIn?.(r);
              return;
            }
            if (cong === "QUET") {
              if (!p.quet) return;
              const ds = p.dl.kq.thua.filter((t) => t.tamNhan.x >= r.minX && t.tamNhan.x <= r.maxX && t.tamNhan.y >= r.minY && t.tamNhan.y <= r.maxY);
              p.quet(ds, e.shiftKey);
              return;
            }
            if (Math.abs(a.x - b.x) * nhin.tyLe > 8 && Math.abs(a.y - b.y) * nhin.tyLe > 8) vuaKhung(r);
            return;
          }
          const k = keo.current;
          keo.current = null;
          if (k?.di || k?.giua) return;
          const d = doiToaDo(e);
          if (cong === "DO_DAI" || cong === "DO_DT") {
            const b = diemBat(d);
            if (xongDo) {
              setDiemDo([b]);
              setXongDo(false);
            } else setDiemDo([...diemDo, b]);
            return;
          }
          if (cong === "TOA_DO") {
            setThongTin({ diem: diemBat(d) });
            return;
          }
          if (cong === "GHI_CHU") {
            p.themGhiChu?.("DIEM", [diemBat(d)]);
            return;
          }
          if (cong !== "CHON") return;
          const t = lop.thua ? p.dl.kq.thua.find((t) => diemTrongThua(d, t.vong)) : undefined;
          if (t && p.bamThua) p.bamThua(t);
          p.setChon(t ?? null);
          const pt = timPhanTu(d, hinhHien, chuHien, 6 / nhin.tyLe);
          setThongTin(pt);
        }}
        onDoubleClick={() => {
          if ((cong === "DO_DAI" || cong === "DO_DT") && diemDo.length > 1) {
            // bấm đúp thêm điểm trùng ở lần bấm thứ hai → bỏ
            const ds = diemDo.length > 2 && khoangCach(diemDo[diemDo.length - 1]!, diemDo[diemDo.length - 2]!) < 1e-9 ? diemDo.slice(0, -1) : diemDo;
            setDiemDo(ds);
            setXongDo(true);
            setTroDo(null);
          }
        }}
        onMouseLeave={() => {
          keo.current = null;
          setBatHien(null);
        }}
      />

      <div className={`bd-thanh${anThanh ? " thu-gon" : ""}`} role="toolbar" aria-label="Công cụ bản đồ">
        {anThanh ? (
          <button className="nut nut-nho bd-mo-thanh" aria-label="Mở thanh công cụ" aria-expanded={false} title={`Mở thanh công cụ — đang dùng: ${CONG_CU.find((c) => c.ma === cong)?.ten ?? ""}`} onClick={() => setAnThanh(false)}>
            <span aria-hidden>☰</span> <span aria-hidden>{CONG_CU.find((c) => c.ma === cong)?.ky}</span> ▸
          </button>
        ) : (
        <>
        <button className="nut nut-nho bd-mo-thanh" aria-label="Thu gọn thanh công cụ" aria-expanded title="Thu gọn thanh công cụ về góc trái" onClick={() => setAnThanh(true)}>◂</button>
        {CONG_CU.filter((c) => c.ma !== "KHUNG_IN" || p.datKhungIn).map((c) => (
          <button key={c.ma} className={`nut nut-nho${cong === c.ma ? " chon" : ""}`} aria-pressed={cong === c.ma} title={`${c.ten} — ${c.goiY}`} aria-label={c.ten} onClick={() => doiCong(c.ma)}>
            <span aria-hidden>{c.ky}</span><span className="bd-chu">{c.ten}</span>
          </button>
        ))}
        <span className="bd-vach" />
        <button className="nut nut-nho" title="Phóng to" aria-label="Phóng to" onClick={() => nhin && setNhin({ ...nhin, tyLe: nhin.tyLe * 1.4 })}>＋</button>
        <button className="nut nut-nho" title="Thu nhỏ" aria-label="Thu nhỏ" onClick={() => nhin && setNhin({ ...nhin, tyLe: nhin.tyLe / 1.4 })}>－</button>
        <button className="nut nut-nho" title="Vừa vùng thửa, ranh GPMB" aria-label="Vừa vùng thửa" onClick={() => setNhin(null)}>⤢<span className="bd-chu">Vùng thửa</span></button>
        <button className="nut nut-nho" title="Vừa toàn bộ bản vẽ" aria-label="Toàn bộ bản vẽ" disabled={!phamToanBo} onClick={() => phamToanBo && vuaKhung(phamToanBo)}>⛶<span className="bd-chu">Toàn bộ bản vẽ</span></button>
        {(() => { const x = ranhXa?.find((r) => cungTenXa(r.ten, p.xaDuAn)); return x && lop.xa ? <button className="nut nut-nho" title={`Vừa ranh giới ${x.ten} (xã của dự án)`} aria-label="Vừa ranh xã của dự án" onClick={() => vuaKhung(x.hop)}>▢<span className="bd-chu">{x.ten}</span></button> : null; })()}
        <span className="bd-vach" />
        <details className="bd-bat chu-nho" title="Bắt điểm khi đo, lấy tọa độ, ghi chú">
          <summary aria-label="Kiểu bắt điểm">Bắt: {bat ? [...kieuBat].map((k) => TEN_KIEU_BAT[k]).join(", ") : "tắt"}</summary>
          <div className="bd-bat-ds">
            {(Object.keys(TEN_KIEU_BAT) as KieuBat[]).map((k) => (
              <label key={k}><input type="checkbox" checked={kieuBat.has(k)} onChange={(e) => doiKieuBat(k, e.target.checked)} /> {TEN_KIEU_BAT[k]}{k === "VUONG_GOC" ? " (từ điểm đo trước)" : ""}</label>
            ))}
          </div>
        </details>
        <label className="chu-nho"><input type="checkbox" checked={nenToi} onChange={(e) => setNenToi(e.target.checked)} /> Nền đen</label>
        </>
        )}
      </div>

      <div className={`bd-bang${anBang ? " thu-gon" : ""}`} aria-label="Lớp bản đồ">
        <div className="bd-bang-tieu-de">
          <b>Lớp bản đồ</b>
          <button className="bd-nut-nho" title={anBang ? "Mở bảng lớp" : "Thu gọn bảng lớp"} aria-label={anBang ? "Mở bảng lớp" : "Thu gọn bảng lớp"} onClick={() => setAnBang(!anBang)}>{anBang ? "▸" : "▾"}</button>
        </div>
        {!anBang && (
        <div className="bd-bang-than">
        <button className="bd-muc" aria-expanded={bangLop.has("GPMB")} onClick={() => batMuc("GPMB")}>{bangLop.has("GPMB") ? "▾" : "▸"} Lớp GPMB</button>
        {bangLop.has("GPMB") && (
          <div className="bd-muc-than">
            {([
              ["ranh", "Ranh GPMB"],
              ["thua", "Thửa đất"],
              ["to", "Tô màu"],
              ["nhan", "Nhãn thửa"],
              ["nen", "Nền địa hình, hạ tầng", "Nét bản vẽ của các lớp DGN đang bật"],
              ["diaDanh", "Địa danh", "Chữ bản vẽ (tên đường, cánh đồng, ghi chú…) của các lớp DGN đang bật"],
              ["xa", "Ranh giới xã, phường", "Ranh 75 xã, phường tỉnh Sơn La (tệp tác giả cung cấp, tham khảo — không dùng xác định ranh giới hành chính); xã của dự án nét đậm; tên xã hiện khi thu nhỏ và ở thanh tọa độ"],
              ...(p.tuyenGia?.length ? [["tuyenGia", "Tuyến giá đất có tọa độ (NQ 28/2026)", "Điểm đầu, cuối, giữa tuyến ghi trong phụ biểu NQ 28/2026 (WGS-84, đổi sang VN-2000 theo kinh tuyến trục của ảnh nền) — tham khảo, không dùng xác định vị trí thửa"] as const] : []),
            ] as const).map(([k, ten, goiY]) => (
              <label key={k} title={goiY}><input type="checkbox" checked={lop[k]} onChange={(e) => setLop({ ...lop, [k]: e.target.checked })} /> {ten}</label>
            ))}
            <label title="Ảnh vệ tinh trực tuyến dưới bản đồ — cần Internet; chỉ gửi số hiệu ô ảnh của khung đang xem"><input type="checkbox" aria-label="Ảnh vệ tinh" checked={anhNen.bat} onChange={(e) => batAnhNen(e.target.checked)} /> Ảnh vệ tinh (trực tuyến)</label>
            <Chon value={cheDo} onChange={(e) => setCheDo(e.target.value as typeof cheDo)}>
              <option value="HIEN_TRANG">Tô theo hiện trạng GPMB</option>
              <option value="PHAM_VI">Tô theo phạm vi thu hồi</option>
            </Chon>
          </div>
        )}
        <button className="bd-muc" aria-expanded={bangLop.has("ANH")} aria-label="Cài đặt ảnh vệ tinh" onClick={() => batMuc("ANH")}>{bangLop.has("ANH") ? "▾" : "▸"} Ảnh vệ tinh{anhNen.bat ? " · bật" : ""}</button>
        {bangLop.has("ANH") && (
          <div className="bd-muc-than bd-anh">
            <label><input type="checkbox" checked={anhNen.bat} onChange={(e) => batAnhNen(e.target.checked)} /> Hiện ảnh nền trực tuyến</label>
            <Chon aria-label="Chọn nguồn ảnh nền" value={anhNen.nguon} onChange={(e) => setAnhNen({ nguon: e.target.value })}>
              {NGUON_ANH_NEN.map((n) => <option key={n.ma} value={n.ma}>{n.ten}</option>)}
              <option value="TUY_CHINH">Tùy chỉnh (URL XYZ)…</option>
            </Chon>
            {anhNen.nguon === "TUY_CHINH" && (
              <>
                <input aria-label="URL ô ảnh" placeholder="https://…/{z}/{x}/{y}" value={anhNen.url} onChange={(e) => setAnhNen({ url: e.target.value })} />
                {!mauUrlHopLe(anhNen.url) && <span className="chu-nho" style={{ color: "#c0392b" }}>URL https có {"{z}"}, {"{x}"}, {"{y}"} — dùng nguồn ảnh cơ quan có quyền sử dụng</span>}
              </>
            )}
            <label className="chu-nho">Độ đậm <input type="range" aria-label="Độ đậm ảnh" min={20} max={100} step={5} value={Math.round(anhNen.doMo * 100)} onChange={(e) => setAnhNen({ doMo: Number(e.target.value) / 100 })} /> {Math.round(anhNen.doMo * 100)}%</label>
            <div className="bd-anh-luoi chu-nho">
              <label>Kinh tuyến trục<input aria-label="Kinh tuyến trục" value={ktNhap} onChange={(e) => { setKtNhap(e.target.value); const v = docKinhTuyen(e.target.value); if (v !== null) setAnhNen({ kt: v }); }} onBlur={() => setKtNhap(ghiKinhTuyen(anhNen.kt))} /></label>
              <label>Múi chiếu<Chon aria-label="Múi chiếu" value={String(anhNen.mui)} onChange={(e) => setAnhNen({ mui: Number(e.target.value) as 3 | 6 })}><option value="3">3° (k0 0,9999)</option><option value="6">6° (k0 0,9996)</option></Chon></label>
              <label>Mức ảnh tối đa<Chon aria-label="Mức ảnh tối đa" value={String(anhNen.mucToiDa ?? 0)} onChange={(e) => setAnhNen({ mucToiDa: Number(e.target.value) })}><option value="0">Tự động</option>{[15, 16, 17, 18, 19, 20].map((z) => <option key={z} value={z}>{z}</option>)}</Chon></label>
              <span className="mo" style={{ alignSelf: "end" }}>Ô chưa có ảnh tự dùng mức thấp hơn</span>
              <label>Dịch Đông (m)<input aria-label="Dịch ảnh theo Đông" type="number" step={0.5} value={anhNen.dx} onChange={(e) => setAnhNen({ dx: Number(e.target.value) || 0 })} /></label>
              <label>Dịch Bắc (m)<input aria-label="Dịch ảnh theo Bắc" type="number" step={0.5} value={anhNen.dy} onChange={(e) => setAnhNen({ dy: Number(e.target.value) || 0 })} /></label>
            </div>
            <div className="mo chu-nho">VN-2000 → WGS-84 theo 7 tham số QĐ 05/2007/QĐ-BTNMT; kinh tuyến trục Sơn La 104°00′ (TT 973/2001/TT-TCĐC). Ảnh nền sai lệch vài mét — chỉ tham khảo trực quan, không dùng đo đạc; lệch thì chỉnh “Dịch”. Chỉ gửi số hiệu ô ảnh (z/x/y) của khung đang xem.</div>
          </div>
        )}
        <button className="bd-muc" aria-expanded={bangLop.has("DGN")} aria-label="Lớp bản vẽ DGN" onClick={() => batMuc("DGN")}>{bangLop.has("DGN") ? "▾" : "▸"} Lớp bản vẽ DGN (Level) · {ve.lop.length - [...lopAn].filter((l) => ve.lop.some((x) => x.lop === l)).length}/{ve.lop.length}</button>
        {bangLop.has("DGN") && (
          <div className="bd-muc-than bd-lop-dgn">
            <input placeholder="Tìm lớp (số, tên)…" value={timLop} onChange={(e) => setTimLop(e.target.value)} aria-label="Tìm lớp" />
            <div className="nhom-nut">
              <button className="nut nut-nho" onClick={() => setLopAn(new Set([...lopAn].filter((l) => !dsLopLoc.some((x) => x.lop === l))))}>Bật {timLop ? "lớp lọc" : "tất cả"}</button>
              <button className="nut nut-nho" onClick={() => setLopAn(new Set([...lopAn, ...dsLopLoc.map((x) => x.lop)]))}>Tắt {timLop ? "lớp lọc" : "tất cả"}</button>
            </div>
            <label className="chu-nho"><input type="checkbox" checked={mauTheoLop} onChange={(e) => setMauTheoLop(e.target.checked)} /> Màu theo lớp{p.dl.ban.bangMau ? "" : " (tệp không có bảng màu: luôn theo lớp)"}</label>
            <div className="bd-ds-lop">
              {dsLopLoc.map((l) => (
                <label key={l.lop} title={l.ten ?? "Lớp không có trong Phụ lục 21 TT 26/2024 (địa phương tận dụng)"} data-lop={l.lop}>
                  <input type="checkbox" checked={!lopAn.has(l.lop)} onChange={(e) => { const s = new Set(lopAn); if (e.target.checked) s.delete(l.lop); else s.add(l.lop); setLopAn(s); }} />
                  <i style={{ background: mauLop(l.lop, nenToi) }} />
                  <b>{l.lop}</b>
                  <span className="bd-ten-lop">{l.ten ?? "—"}</span>
                  <span className="mo">{l.soHinh ? `${l.soHinh} nét` : ""}{l.soHinh && l.soChu ? " · " : ""}{l.soChu ? `${l.soChu} chữ` : ""}</span>
                </label>
              ))}
              {!dsLopLoc.length && <span className="mo chu-nho">Không có lớp.</span>}
            </div>
            <div className="mo chu-nho">Tên lớp theo Phụ lục 21 TT 26/2024/TT-BTNMT (số lớp). Tệp V8: số lớp là mã lớp trong tệp.</div>
          </div>
        )}
        <button className="bd-muc" aria-expanded={bangLop.has("CHU_GIAI")} onClick={() => batMuc("CHU_GIAI")}>{bangLop.has("CHU_GIAI") ? "▾" : "▸"} Chú giải</button>
        {bangLop.has("CHU_GIAI") && (
          <div className="bd-muc-than chu-giai">
            {cheDo === "HIEN_TRANG" ? (
              <>
                {THU_TU_TRANG_THAI.map((t) => <span key={t}><i style={{ background: TT_GPMB[t].nen }} />{TT_GPMB[t].bieuTuong} {TT_GPMB[t].ten}</span>)}
                <span><i style={{ background: "rgba(170,181,176,0.22)" }} />Trong ranh, chưa lập hồ sơ</span>
                {(p.thuaDaGiaoCdt?.size ?? 0) > 0 && <span data-chu-giai-giao-cdt><i style={{ background: "#fff", borderColor: "#0b6b3a", borderWidth: 3 }} />Đã bàn giao đất trên thực địa cho chủ đầu tư ({p.thuaDaGiaoCdt!.size} thửa)</span>}
              </>
            ) : (
              <>
                <span><i style={{ background: "rgba(192,57,43,0.35)" }} />Thu hồi toàn bộ</span>
                <span><i style={{ background: "rgba(230,140,20,0.4)" }} />Thu hồi một phần</span>
              </>
            )}
            <span><i style={{ background: "#fff", borderColor: "#c0392b", borderWidth: 2 }} />Ranh GPMB đã chọn</span>
            {lop.xa && <span><i style={{ background: "#fff", borderColor: "#a03c8c", borderStyle: "dashed" }} />Ranh giới xã, phường{loiXa ? ` (lỗi: ${loiXa})` : ""}</span>}
            {lop.tuyenGia && (p.tuyenGia?.length ?? 0) > 0 && <span data-chu-giai-tuyen-gia><i style={{ background: "#d35400", transform: "rotate(45deg) scale(0.7)" }} />Điểm tuyến giá đất NQ 28/2026 ({p.tuyenGia!.length} tuyến)</span>}
            {p.thuaChon.size > 0 && <span><i style={{ background: "#fff", borderColor: "#c0392b", borderStyle: "dashed" }} />Thửa chọn tay</span>}
            <span><i style={{ background: "#fff", borderColor: "#6a3fb5", borderStyle: "dashed" }} />Ranh ứng viên</span>
          </div>
        )}
        </div>
        )}
      </div>

      {(ketQuaDo || (thongTin && (thongTin.hinh || thongTin.chu || thongTin.diem))) && (
        <div className="bd-ket-qua" role="status">
          {ketQuaDo && (
            <>
              <b>{cong === "DO_DT" ? "Đo diện tích" : "Đo khoảng cách"}</b>
              <div>{cong === "DO_DT" ? "Chu vi" : "Tổng chiều dài"}: <b>{so(ketQuaDo.dai)} m</b> · {diemDo.length} điểm</div>
              {cong === "DO_DAI" && diemDo.length > 1 && <div className="mo">Đoạn cuối: {so(khoangCach(diemDo[diemDo.length - 2]!, diemDo[diemDo.length - 1]!))} m</div>}
              {cong === "DO_DT" && diemDo.length > 2 && <div>Diện tích: <b>{so(ketQuaDo.dt)} m²</b> ({so(ketQuaDo.dt / 10000, 4)} ha)</div>}
              <div className="mo">{xongDo ? "Đã kết thúc — bấm để đo lại, Esc để xóa, chuột phải để thoát lệnh" : "Bấm đúp / chuột phải để kết thúc"}</div>
              {xongDo && (
                <div className="nhom-nut" style={{ marginTop: 4 }}>
                  {p.luuVung && cong === "DO_DT" && diemDo.length > 2 && <button className="nut nut-nho nut-chinh" onClick={() => { p.luuVung!(diemDo); doiCong("CHON"); }}>Dùng làm ranh GPMB</button>}
                  {p.luuDo && <button className="nut nut-nho" onClick={() => { p.luuDo!(cong === "DO_DT" ? "DT" : "DAI", diemDo, cong === "DO_DT" ? dienTich(diemDo) : chieuDai(diemDo)); doiCong(cong); }}>Lưu kết quả đo</button>}
                  {p.themGhiChu && cong === "DO_DAI" && <button className="nut nut-nho" onClick={() => { p.themGhiChu!("DUONG", diemDo); doiCong(cong); }}>Lưu làm ghi chú (đường)</button>}
                </div>
              )}
            </>
          )}
          {!ketQuaDo && thongTin?.diem && (
            <>
              <b>Tọa độ điểm (VN-2000)</b>
              <div>X = {so(thongTin.diem.y, 3)} · Y = {so(thongTin.diem.x, 3)}</div>
              <button className="nut nut-nho" onClick={() => void navigator.clipboard?.writeText(`${thongTin.diem!.y.toFixed(3)}\t${thongTin.diem!.x.toFixed(3)}`)}>Sao chép X, Y</button>
            </>
          )}
          {!ketQuaDo && thongTin?.hinh && (
            <>
              <b>{TEN_LOAI[thongTin.hinh.loai] ?? thongTin.hinh.loai}</b>{thongTin.hinh.nguon && <span className="mo"> · {thongTin.hinh.nguon}</span>}
              <div>Lớp {thongTin.hinh.lop}{ve.lop.find((l) => l.lop === thongTin.hinh!.lop)?.ten ? ` — ${ve.lop.find((l) => l.lop === thongTin.hinh!.lop)!.ten}` : ""}</div>
              <div>Chiều dài: <b>{so(thongTin.hinh.duong.reduce((s, d) => s + chieuDai(d), 0))} m</b> · {thongTin.hinh.duong.reduce((s, d) => s + d.length, 0)} đỉnh</div>
              {thongTin.hinh.kin && <div>Diện tích: <b>{so(dienTich(thongTin.hinh.duong.flat()))} m²</b></div>}
              <div className="mo">Phần tử số {thongTin.hinh.stt} trong tệp</div>
            </>
          )}
          {!ketQuaDo && thongTin?.chu && (
            <>
              <b>Chữ</b>{thongTin.chu.nguon && <span className="mo"> · {thongTin.chu.nguon}</span>}
              <div>“{thongTin.chu.chu}”</div>
              <div>Lớp {thongTin.chu.lop}{ve.lop.find((l) => l.lop === thongTin.chu!.lop)?.ten ? ` — ${ve.lop.find((l) => l.lop === thongTin.chu!.lop)!.ten}` : ""}</div>
            </>
          )}
        </div>
      )}

      <svg className="mui-ten-bac" width={40} height={52} viewBox="0 0 40 52" aria-label="Hướng Bắc">
        <circle cx={20} cy={30} r={17} fill="rgba(255,255,255,0.92)" stroke="#c4ccc8" />
        <path d="M20 14l7 22-7-5-7 5z" fill="#23302b" />
        <text x={20} y={10} textAnchor="middle" fontSize={11} fontWeight={700} fill={nenToi ? "#e8efe9" : "#23302b"}>B</text>
      </svg>
      {anhNen.bat && (
        <div className="bd-ghi-nguon chu-nho" role="status" aria-label="Ghi nguồn ảnh nền">
          {anhNen.nguon === "TUY_CHINH" && !mauUrlHopLe(anhNen.url) ? "Ảnh nền: URL chưa hợp lệ" : nguonAnh(anhNen).ghiNguon}
          {trangThaiAnh ? ` · mức ${trangThaiAnh.z}` : ""}
          {trangThaiAnh?.phongTo ? ` (ảnh mức ${trangThaiAnh.mucThay} phóng to)` : ""}
          {trangThaiAnh?.loi ? ` · không tải được ${trangThaiAnh.loi}/${trangThaiAnh.tong} ô (kiểm tra Internet)` : ""}
        </div>
      )}
      <div className="toa-do">{toaDo || "VN-2000"}{nhin ? ` · tỷ lệ màn hình ≈ 1:${Math.round(3780 / nhin.tyLe).toLocaleString("vi-VN")}` : ""}</div>
    </div>
  );
}

/* ------------------------- Tạo hồ sơ từ bản đồ ------------------------- */
