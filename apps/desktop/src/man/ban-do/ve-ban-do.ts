/** Hàm vẽ khung bản đồ — K-4: tách từ KhungVe.tsx. */
import { mauUrlHopLe, oNenTrongKhung, urlO, type Diem } from "@gpmb/gis";
import { TT_GPMB } from "../../trang-thai";
import { layO } from "./anh-nen";
import { cungTenXa, type RanhXa } from "./ranh-xa";
import { khoangCach, mauLop, type ChuVe, type HinhVe, type KieuBat } from "./hinh-hoc";
import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import { MAU_GHI_CHU, so, nguonAnh, type CaiDatAnhNen, type CongCu, type KhungVeProps } from "./khung-ve-chung";

/** Trạng thái màn xem bản đồ cần để vẽ một khung hình. */
export interface TrangThaiVe {
  cheDo: "HIEN_TRANG" | "PHAM_VI";
  lop: { nen: boolean; thua: boolean; to: boolean; ranh: boolean; nhan: boolean; diaDanh: boolean; xa: boolean; tuyenGia: boolean };
  nenToi: boolean;
  mauTheoLop: boolean;
  cong: CongCu;
  anhNen: CaiDatAnhNen;
  setTaiO: Dispatch<SetStateAction<number>>;
  ranhXa: RanhXa[] | null;
  trangThaiAnh: { tong: number; loi: number; z: number; phongTo: number; mucThay: number } | null;
  setTrangThaiAnh: Dispatch<SetStateAction<{ tong: number; loi: number; z: number; phongTo: number; mucThay: number } | null>>;
  choVe: MutableRefObject<boolean>;
  nhin: { cx: number; cy: number; tyLe: number } | null;
  setNhin: Dispatch<SetStateAction<{ cx: number; cy: number; tyLe: number } | null>>;
  diemDo: Diem[];
  xongDo: boolean;
  troDo: Diem | null;
  batHien: (Diem & { kieu?: KieuBat }) | null;
  khung: { a: Diem; b: Diem } | null;
  thongTin: { hinh?: HinhVe; chu?: ChuVe; diem?: Diem } | null;
  pham: { minX: number; minY: number; maxX: number; maxY: number };
  hinhHien: HinhVe[];
  chuHien: ChuVe[];
}

/** Vẽ toàn bộ khung bản đồ lên canvas (nền ảnh, bản vẽ DGN, lớp GPMB, đo, ghi chú, thước tỷ lệ) — K-4: tách từ effect vẽ của KhungVe.tsx. */
export function veBanDo(cv: HTMLCanvasElement, p: KhungVeProps, s: TrangThaiVe) {
  const { cheDo, lop, nenToi, mauTheoLop, cong, anhNen, setTaiO, ranhXa, trangThaiAnh, setTrangThaiAnh, choVe, nhin, setNhin, diemDo, xongDo, troDo, batHien, khung, thongTin, pham, hinhHien, chuHien } = s;
  const dpr = window.devicePixelRatio || 1;
  const W = cv.clientWidth, H = cv.clientHeight;
  cv.width = W * dpr;
  cv.height = H * dpr;
  const v = nhin ?? { cx: (pham.minX + pham.maxX) / 2, cy: (pham.minY + pham.maxY) / 2, tyLe: Math.min(W / (pham.maxX - pham.minX), H / (pham.maxY - pham.minY)) * 0.92 };
  if (!nhin) setNhin(v);
  const ctx = cv.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = nenToi ? "#0b0d0c" : "#fbfcfb";
  ctx.fillRect(0, 0, W, H);
  const sx = (x: number) => (x - v.cx) * v.tyLe + W / 2;
  const sy = (y: number) => H / 2 - (y - v.cy) * v.tyLe;
  // phạm vi đang nhìn (tọa độ bản đồ) để bỏ phần tử ngoài màn hình
  const nx0 = v.cx - W / 2 / v.tyLe, nx1 = v.cx + W / 2 / v.tyLe, ny0 = v.cy - H / 2 / v.tyLe, ny1 = v.cy + H / 2 / v.tyLe;
  if (p.khungNhin) p.khungNhin.current = { minX: nx0, minY: ny0, maxX: nx1, maxY: ny1 };
  // 0. Ảnh vệ tinh (trực tuyến, khi bật): ô Web Mercator đặt theo VN-2000 bằng biến đổi affine từng ô
  const coAnh = anhNen.bat && (anhNen.nguon !== "TUY_CHINH" || mauUrlHopLe(anhNen.url));
  if (coAnh) {
    const ng = nguonAnh(anhNen);
    const ds = oNenTrongKhung({ minX: nx0 - anhNen.dx, maxX: nx1 - anhNen.dx, minY: ny0 - anhNen.dy, maxY: ny1 - anhNen.dy }, v.tyLe, { kinhTuyenTruc: anhNen.kt, mui: anhNen.mui }, anhNen.mucToiDa ? Math.min(anhNen.mucToiDa, ng.mucToiDa) : ng.mucToiDa);
    ctx.fillStyle = "#1d2321";
    ctx.fillRect(0, 0, W, H);
    let loi = 0, phongTo = 0, mucThay = 99;
    const veLaiKhiTai = () => {
      if (choVe.current) return;
      choVe.current = true;
      requestAnimationFrame(() => { choVe.current = false; setTaiO((x) => x + 1); });
    };
    ctx.save();
    ctx.globalAlpha = Math.max(0.2, Math.min(1, anhNen.doMo));
    /** Vẽ phần [ox, oy, k] (ô con thứ ox, oy trong lưới 2^k × 2^k) của ảnh vào vị trí ô o */
    const veO = (img: HTMLImageElement, goc: [Diem, Diem, Diem], ox: number, oy: number, k: number) => {
      const [tl, tr, bl] = goc.map((d) => ({ x: sx(d.x + anhNen.dx), y: sy(d.y + anhNen.dy) })) as [Diem, Diem, Diem];
      ctx.setTransform(dpr * ((tr.x - tl.x) / 256), dpr * ((tr.y - tl.y) / 256), dpr * ((bl.x - tl.x) / 256), dpr * ((bl.y - tl.y) / 256), dpr * tl.x, dpr * tl.y);
      const n = 2 ** k, w = img.naturalWidth / n, h = img.naturalHeight / n;
      ctx.drawImage(img, ox * w, oy * h, w, h, 0, 0, 256.6, 256.6);
    };
    for (const o of ds) {
      const e = layO(urlO(ng.url, o), veLaiKhiTai)!;
      if (e.tt === "OK") {
        veO(e.img, o.goc, 0, 0, 0);
        continue;
      }
      // Chưa có ảnh ở mức này (ô xám "Map data not yet available"), lỗi, hoặc đang tải: dùng ảnh mức thấp hơn phóng to.
      // Đang tải thì chỉ dùng ô đã có trong bộ đệm; ô trống/lỗi thì tải dần các mức cha.
      const canCha = e.tt !== "TAI";
      let xong = false;
      for (let k = 1; k <= 8 && o.z - k >= 0; k++) {
        const c = { z: o.z - k, x: o.x >> k, y: o.y >> k };
        const ec = layO(urlO(ng.url, c), veLaiKhiTai, canCha);
        if (ec?.tt === "OK") {
          veO(ec.img, o.goc, o.x - (c.x << k), o.y - (c.y << k), k);
          if (canCha) { phongTo++; mucThay = Math.min(mucThay, c.z); }
          xong = true;
          break;
        }
        if (ec?.tt === "TAI") break;
      }
      if (!xong && e.tt === "LOI") loi++;
    }
    ctx.restore();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const tt = { tong: ds.length, loi, z: ds[0]?.z ?? 0, phongTo, mucThay };
    if (trangThaiAnh?.tong !== tt.tong || trangThaiAnh.loi !== tt.loi || trangThaiAnh.z !== tt.z || trangThaiAnh.phongTo !== tt.phongTo || trangThaiAnh.mucThay !== tt.mucThay) queueMicrotask(() => setTrangThaiAnh(tt));
  }
  const duong = (ds: Diem[]) => {
    ctx.moveTo(sx(ds[0]!.x), sy(ds[0]!.y));
    for (let i = 1; i < ds.length; i++) ctx.lineTo(sx(ds[i]!.x), sy(ds[i]!.y));
  };
  const chuMau = nenToi ? "#e8efe9" : "#23302b";
  // 1. Bản vẽ DGN theo lớp
  if (lop.nen) {
    const theoMau = new Map<string, HinhVe[]>();
    for (const h of hinhHien) {
      if (h.hop.maxX < nx0 || h.hop.minX > nx1 || h.hop.maxY < ny0 || h.hop.minY > ny1) continue;
      const m = !mauTheoLop && p.dl.ban.bangMau && h.mau ? p.dl.ban.bangMau[h.mau] ?? mauLop(h.lop, nenToi) : mauLop(h.lop, nenToi);
      const ds = theoMau.get(m);
      if (ds) ds.push(h);
      else theoMau.set(m, [h]);
    }
    ctx.lineWidth = 0.8;
    for (const [m, ds] of theoMau) {
      ctx.strokeStyle = m;
      ctx.beginPath();
      for (const h of ds) for (const d of h.duong) duong(d);
      ctx.stroke();
    }
  }
  // 1b. Ranh giới xã, phường (nét đứt tím); xã của dự án nét đậm
  const xaHien = lop.xa && ranhXa ? ranhXa.filter((x) => !(x.hop.maxX < nx0 || x.hop.minX > nx1 || x.hop.maxY < ny0 || x.hop.minY > ny1)) : [];
  for (const x of xaHien) {
    const cua = cungTenXa(x.ten, p.xaDuAn);
    ctx.beginPath();
    for (const pg of x.da_giac) for (const v of pg) { duong(v); ctx.closePath(); }
    ctx.setLineDash(cua ? [10, 4] : [7, 5]);
    ctx.lineWidth = cua ? 2.8 : 1.6;
    ctx.strokeStyle = coAnh ? "#ff8ee6" : "#a03c8c";
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // 1c. 1.3.1: điểm tọa độ tuyến giá đất (phụ biểu NQ 28/2026) — hình thoi cam, tên tuyến
  if (lop.tuyenGia && p.tuyenGia?.length) {
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    for (const t of p.tuyenGia) {
      ctx.fillStyle = "#d35400";
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.2;
      t.diem.forEach((d, i) => {
        const x = sx(d.x), y = sy(d.y);
        ctx.beginPath();
        ctx.moveTo(x, y - 6); ctx.lineTo(x + 6, y); ctx.lineTo(x, y + 6); ctx.lineTo(x - 6, y); ctx.closePath();
        ctx.fill(); ctx.stroke();
        if (i === 0) { ctx.fillStyle = coAnh ? "#ffd29e" : "#a04000"; ctx.fillText(t.nhan, x + 8, y - 6); ctx.fillStyle = "#d35400"; }
      });
    }
  }
  // 2. Thửa (tô màu theo hiện trạng / phạm vi)
  for (const t of p.dl.kq.thua) {
    if (!lop.thua) break;
    const th = p.thuHoi.get(p.khoaThua(t));
    const trongRanh = th && th.phamVi !== "NGOAI";
    let to: string | null = null;
    if (lop.to && cheDo === "HIEN_TRANG") {
      const tt = p.ttThua.get(t.ma);
      if (tt) to = TT_GPMB[tt].nen;
      else if (trongRanh) to = "rgba(170,181,176,0.22)";
    } else if (lop.to) {
      if (th?.phamVi === "TOAN_BO") to = "rgba(192,57,43,0.20)";
      else if (th?.phamVi === "MOT_PHAN") to = "rgba(230,140,20,0.26)";
    }
    ctx.beginPath();
    for (const vg of t.vong) {
      duong(vg);
      ctx.closePath();
    }
    if (to) {
      ctx.fillStyle = to;
      ctx.fill("evenodd");
    }
    ctx.lineWidth = coAnh ? 1.2 : 0.8;
    ctx.strokeStyle = coAnh ? "#ffe066" : nenToi ? "#9fb0a9" : "#6f7d77";
    ctx.stroke();
    if (cheDo === "HIEN_TRANG" && p.thuaDaGiaoCdt?.has(t.ma)) {
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = coAnh ? "#7dffb0" : "#0b6b3a";
      ctx.stroke();
    }
  }
  // 3. Ranh GPMB
  for (const vg of lop.ranh ? p.dl.kq.vungGpmb : []) {
    const laChon = p.vungChon.includes(vg.ma);
    ctx.beginPath();
    duong(vg.vong[0]!);
    ctx.closePath();
    ctx.setLineDash(laChon ? [] : [6, 4]);
    ctx.lineWidth = laChon ? 2.4 : 1.2;
    ctx.strokeStyle = laChon ? "#e0493a" : "#8a5fd6";
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const vg of lop.ranh ? (p.ranhThem ?? []) : []) {
    ctx.beginPath();
    for (const r of vg) { duong(r); ctx.closePath(); }
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "#e0493a";
    ctx.stroke();
  }
  if (p.thuaChon.size) {
    ctx.setLineDash([5, 3]);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "#e0493a";
    for (const t of p.dl.kq.thua) {
      if (!p.thuaChon.has(t.ma)) continue;
      ctx.beginPath();
      for (const vg of t.vong) { duong(vg); ctx.closePath(); }
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  // Lớp phủ: so sánh bản đồ, kết quả đo đã lưu, ghi chú hiện trường, điểm đo hiện trạng
  if (p.lopPhu) {
    for (const x of p.lopPhu.soSanh) {
      ctx.beginPath();
      for (const vg of x.vong) { duong(vg); ctx.closePath(); }
      ctx.setLineDash(x.net ?? []);
      ctx.lineWidth = 2;
      ctx.strokeStyle = x.mau;
      ctx.stroke();
    }
    ctx.setLineDash([4, 3]);
    for (const k of p.lopPhu.ketQuaDo) {
      ctx.beginPath();
      duong(k.diem);
      if (k.loai === "DT") ctx.closePath();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "#8e44ad";
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    for (const g of p.lopPhu.ghiChu) {
      const mau = g.daXuLy ? "#7f8c8d" : MAU_GHI_CHU[g.nhom];
      ctx.strokeStyle = mau;
      ctx.fillStyle = mau;
      if (g.loai === "DUONG") {
        ctx.beginPath();
        duong(g.diem);
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      const d0 = g.diem[0]!;
      const x = sx(d0.x), y = sy(d0.y);
      ctx.beginPath();
      ctx.arc(x, y - 9, 6, 0, Math.PI * 2);
      ctx.moveTo(x - 4, y - 6);
      ctx.lineTo(x, y);
      ctx.lineTo(x + 4, y - 6);
      ctx.fill();
      if (v.tyLe > 1.5) ctx.fillText(g.noiDung.slice(0, 40), x + 8, y - 8);
    }
    ctx.strokeStyle = "#0b7a75";
    ctx.fillStyle = "#0b7a75";
    ctx.lineWidth = 1.5;
    for (const d of p.lopPhu.diemDo) {
      const x = sx(d.x), y = sy(d.y);
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x + 5, y);
      ctx.moveTo(x, y - 5);
      ctx.lineTo(x, y + 5);
      ctx.stroke();
      if (v.tyLe > 2) ctx.fillText(d.ten, x + 6, y - 4);
    }
  }
  if (p.thuaQuet?.size) {
    ctx.fillStyle = "rgba(47,127,214,0.22)";
    ctx.strokeStyle = "#2f7fd6";
    ctx.lineWidth = 1.6;
    for (const t of p.dl.kq.thua) {
      if (!p.thuaQuet.has(p.khoaThua(t))) continue;
      ctx.beginPath();
      for (const vg of t.vong) { duong(vg); ctx.closePath(); }
      ctx.fill("evenodd");
      ctx.stroke();
    }
  }
  if (p.chon) {
    ctx.beginPath();
    for (const vg of p.chon.vong) {
      duong(vg);
      ctx.closePath();
    }
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "#2f7fd6";
    ctx.stroke();
  }
  // phần tử đang xem thông tin
  if (thongTin?.hinh) {
    ctx.beginPath();
    for (const d of thongTin.hinh.duong) duong(d);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#f2b01e";
    ctx.stroke();
  }
  // 4. Chữ của bản vẽ theo lớp (khi đủ lớn để đọc)
  if (lop.diaDanh) {
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    for (const c of chuHien) {
      if (c.x < nx0 - 50 || c.x > nx1 + 50 || c.y < ny0 - 50 || c.y > ny1 + 50) continue;
      const px = c.cao > 0 ? c.cao * v.tyLe : v.tyLe > 2 ? 11 : 0;
      if (px < 5) continue;
      ctx.save();
      ctx.translate(sx(c.x), sy(c.y));
      if (c.xoay) ctx.rotate((-c.xoay * Math.PI) / 180);
      ctx.font = `${Math.min(px, 40)}px Segoe UI, sans-serif`;
      ctx.fillStyle = mauTheoLop ? mauLop(c.lop, nenToi) : (c.mau && p.dl.ban.bangMau?.[c.mau]) || chuMau;
      ctx.fillText(c.chu, 0, 0);
      ctx.restore();
    }
  }
  // 5. Nhãn thửa (số thửa, loại đất, DT) do phần mềm dựng
  if (lop.nhan && v.tyLe > 1.2) {
    ctx.font = `${Math.min(13, 7 + v.tyLe * 1.2)}px Segoe UI, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = coAnh ? "#ffffff" : chuMau;
    if (coAnh) { ctx.shadowColor = "rgba(0,0,0,.9)"; ctx.shadowBlur = 3; }
    for (const t of p.dl.kq.thua) {
      const x = sx(t.tamNhan.x), y = sy(t.tamNhan.y);
      if (x < -50 || y < -20 || x > W + 50 || y > H + 20) continue;
      ctx.fillText(`${t.soThua ?? "?"}${t.loaiDatBanDo ? " " + t.loaiDatBanDo : ""}`, x, y);
      if (v.tyLe > 3 && t.dienTichGhi) {
        ctx.fillStyle = coAnh ? "#e8efe9" : nenToi ? "#aab8b2" : "#5d6b66";
        ctx.fillText(String(t.dienTichGhi), x, y + 12);
        ctx.fillStyle = coAnh ? "#ffffff" : chuMau;
      }
    }
    ctx.shadowBlur = 0;
    ctx.shadowColor = "transparent";
  }
  // 5b. Tên xã, phường (khi nhìn rộng; nhìn gần chỉ hiện ở thanh tọa độ)
  if (xaHien.length && v.tyLe < 0.6) {
    ctx.font = "600 13px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.strokeStyle = coAnh ? "rgba(0,0,0,.75)" : "rgba(255,255,255,.9)";
    ctx.fillStyle = coAnh ? "#ffd6f5" : "#7a2868";
    for (const x of xaHien) {
      const tx = sx(x.nhan.x), ty = sy(x.nhan.y);
      if (tx < 0 || ty < 0 || tx > W || ty > H) continue;
      ctx.strokeText(x.ten, tx, ty);
      ctx.fillText(x.ten, tx, ty);
    }
  }
  // 5b. 1.3.6: đầu mút treo của ranh thửa (chỗ hở, nét thừa) — vòng đỏ, để cán bộ rà
  if (lop.thua && p.dl.kq.dauTreo?.length) {
    ctx.strokeStyle = "#d62728";
    ctx.lineWidth = 2;
    for (const d of p.dl.kq.dauTreo) {
      const x = sx(d.x), y = sy(d.y);
      if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // 6. Đo đạc
  const dsDo = xongDo || !troDo ? diemDo : [...diemDo, troDo];
  if (dsDo.length) {
    ctx.beginPath();
    duong(dsDo);
    if (cong === "DO_DT" && dsDo.length > 2) {
      ctx.closePath();
      ctx.fillStyle = "rgba(47,127,214,0.16)";
      ctx.fill();
    }
    ctx.setLineDash([]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#2f7fd6";
    ctx.stroke();
    ctx.fillStyle = "#2f7fd6";
    for (const d of diemDo) ctx.fillRect(sx(d.x) - 3, sy(d.y) - 3, 6, 6);
    // nhãn chiều dài từng đoạn
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    for (let i = 1; i < dsDo.length; i++) {
      const a = dsDo[i - 1]!, b = dsDo[i]!;
      const l = khoangCach(a, b);
      if (l * v.tyLe < 40) continue;
      const x = (sx(a.x) + sx(b.x)) / 2, y = (sy(a.y) + sy(b.y)) / 2 - 4;
      ctx.fillStyle = nenToi ? "rgba(0,0,0,.7)" : "rgba(255,255,255,.85)";
      const s = `${so(l)} m`;
      ctx.fillRect(x - ctx.measureText(s).width / 2 - 3, y - 11, ctx.measureText(s).width + 6, 14);
      ctx.fillStyle = "#1f5fa8";
      ctx.fillText(s, x, y);
    }
  }
  if (thongTin?.diem) {
    const d = thongTin.diem;
    ctx.strokeStyle = "#e0493a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx(d.x) - 8, sy(d.y));
    ctx.lineTo(sx(d.x) + 8, sy(d.y));
    ctx.moveTo(sx(d.x), sy(d.y) - 8);
    ctx.lineTo(sx(d.x), sy(d.y) + 8);
    ctx.stroke();
  }
  // 1.0.7: khung in đã vẽ
  if (p.khungIn) {
    const k = p.khungIn;
    ctx.setLineDash([8, 4]);
    ctx.strokeStyle = "#e07b00";
    ctx.lineWidth = 2;
    ctx.strokeRect(sx(k.minX), sy(k.maxY), sx(k.maxX) - sx(k.minX), sy(k.minY) - sy(k.maxY));
    ctx.setLineDash([]);
    ctx.fillStyle = "#e07b00";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Khung in", sx(k.minX) + 4, sy(k.maxY) + 14);
  }
  // khung phóng
  if (khung) {
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = "#2f7fd6";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(sx(khung.a.x), sy(khung.a.y), sx(khung.b.x) - sx(khung.a.x), sy(khung.b.y) - sy(khung.a.y));
    ctx.setLineDash([]);
  }
  // điểm bắt
  if (batHien) {
    ctx.strokeStyle = "#f2b01e";
    ctx.lineWidth = 2;
    const bx = sx(batHien.x), by = sy(batHien.y);
    ctx.beginPath();
    if (batHien.kieu === "TRUNG_DIEM") (ctx.moveTo(bx, by - 7), ctx.lineTo(bx + 7, by + 6), ctx.lineTo(bx - 7, by + 6), ctx.closePath());
    else if (batHien.kieu === "GIAO_DIEM") (ctx.moveTo(bx - 7, by - 7), ctx.lineTo(bx + 7, by + 7), ctx.moveTo(bx + 7, by - 7), ctx.lineTo(bx - 7, by + 7));
    else if (batHien.kieu === "VUONG_GOC") (ctx.moveTo(bx - 7, by + 6), ctx.lineTo(bx + 7, by + 6), ctx.moveTo(bx, by + 6), ctx.lineTo(bx, by - 7));
    else if (batHien.kieu === "TAM") (ctx.arc(bx, by, 7, 0, Math.PI * 2), ctx.moveTo(bx - 3, by), ctx.lineTo(bx + 3, by), ctx.moveTo(bx, by - 3), ctx.lineTo(bx, by + 3));
    else if (batHien.kieu === "GAN_NHAT") (ctx.moveTo(bx - 7, by - 7), ctx.lineTo(bx + 7, by - 7), ctx.lineTo(bx - 7, by + 7), ctx.lineTo(bx + 7, by + 7), ctx.closePath());
    else ctx.rect(bx - 6, by - 6, 12, 12);
    ctx.stroke();
  }
  // thước tỷ lệ
  const m = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((m) => m * v.tyLe > 70) ?? 10000;
  // thước tỷ lệ: giữa cạnh dưới
  const dai = m * v.tyLe, x0 = W / 2 - dai / 2, y0 = H - 22;
  ctx.fillStyle = coAnh ? "#ffffff" : chuMau;
  ctx.fillRect(x0, y0, dai, 3);
  ctx.fillRect(x0, y0 - 4, 1.5, 7);
  ctx.fillRect(x0 + dai - 1.5, y0 - 4, 1.5, 7);
  ctx.font = "11px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${m >= 1000 ? `${m / 1000} km` : `${m} m`}`, W / 2, y0 - 6);
}
