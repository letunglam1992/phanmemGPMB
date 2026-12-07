/** Cấp tỉnh: nhận gói, bảng tổng hợp theo xã, bản trước — K-4: tách từ man/TongHopTinh.tsx. */
import { ThePhanCapTinh } from "../../thanh-phan/PhanCapTinh";
import { TheLienXaTinh } from "../../thanh-phan/LienXaTinh";
import { moTaDemBanPA } from "../../phuong-an";
import { HopThoai } from "../../thanh-phan/chung";
import { TheDienBienTinh } from "../../thanh-phan/DienBienTinh";
import { dienBienTinh } from "../../tong-hop-tinh/dien-bien";
import { gomLienXa, type DoanTinh, type TuyenLienXa } from "../../tong-hop-tinh/lien-xa";
import { useEffect, useMemo, useState } from "react";
import { ChonTep } from "../../thanh-phan/ChonTep";
import { D, dinhDang } from "@gpmb/core";
import { useUngDung } from "../../ung-dung";
import { taiXuong } from "../../tai-xuong";
import { donViSuDung } from "../../don-vi";
import { TT_GPMB } from "../../trang-thai";
import { tenTep } from "../../ten-tep";
import { DUOI_GOI, THU_TU_TT, nhomVanTay, type KhoaTinh, type TomTatDuAn } from "../../tong-hop-tinh/goi-tinh";
import { LoiDoiKhoaKy, type KetQuaNhap, type BanCu, docBanCu, dsBanCuTatCa, GIU_BAN_CU, docKhoaTinh, dsGoi, dsNhanGoi, dsTuyen, moGoiDaLuu, nhapGoi, xoaGoi, type BanGhiGoi, type DongNhanGoi } from "../../tong-hop-tinh/kho-tinh";
import { docCauHinhCong, dsGoiTrenCong, dsXaTrenCong, kiemTraCong, nhacCapNhatCong, type CauHinhCong, type GoiTrenCong, type XaTrenCong } from "../../tong-hop-tinh/cong-tinh";
import { moPhienXem, taoKhoXem } from "../../tong-hop-tinh/xem-xa";
import { docNguong, dsChamGui, ghiNguong, moTaCham, soNgayTu } from "../../tong-hop-tinh/canh-bao";
import { HopBaoCaoTinh } from "../../thanh-phan/HopBaoCaoTinh";
import { taoExcelTinh } from "../../tong-hop-tinh/excel-tinh";
import { RaoLoi } from "../../thanh-phan/RaoLoi";
import { SU_KIEN_GOI_MOI, chuaTai, datChoNhan, datKhoaMo, layKhoaMo, taiGoiMoi, taiBanCu } from "../../tong-hop-tinh/phien-tinh";
import { docTep, homNay, loiChu, ngayGio } from "./chung";
import { CaiDatCong } from "./PhanGui";
import { MaXa, TheKhoa, ThietLapKhoa } from "./Khoa";

interface DongTongHop extends TomTatDuAn {
  goi: BanGhiGoi;
}

export function PhanTinh({ daCoKhoa }: { daCoKhoa: () => void }) {
  const { quyen, taiKhoan, bao, ghiNhatKy, dsDonVi } = useUngDung();
  const [khoa, setKhoa] = useState<KhoaTinh | null | undefined>(undefined);
  const [moKhoa, setMoKhoa] = useState(!!layKhoaMo());
  const [ds, setDs] = useState<BanGhiGoi[]>([]);
  const [tuyen, setTuyen] = useState<TuyenLienXa[]>([]);
  const [nhan, setNhan] = useState<DongNhanGoi[]>([]);
  const [cong, setCong] = useState<CauHinhCong | null>(() => docCauHinhCong("TINH"));
  const [dang, setDang] = useState("");
  const [tienDo, setTienDo] = useState<{ xong: number; tong: number } | null>(null);
  const [loc, setLoc] = useState({ xa: "", tim: "" });
  const [ketQua, setKetQua] = useState<string[]>([]);
  const [taoMoi, setTaoMoi] = useState(false);
  const [banCu, setBanCu] = useState<BanCu[]>([]);
  const [moBanCu, setMoBanCu] = useState<string | null>(null);
  const [nguong, setNguong] = useState<number | null>(docNguong);
  const [xaCong, setXaCong] = useState<XaTrenCong[]>([]);
  const [hopBc, setHopBc] = useState(false);
  const [xemQuaHan, setXemQuaHan] = useState<typeof hien | null>(null);
  const [nhacCong, setNhacCong] = useState<string | null>(null);
  useEffect(() => {
    setNhacCong(null);
    if (!cong) return setXaCong([]);
    let bo = false;
    dsXaTrenCong(cong).then((x) => { if (!bo) setXaCong(x); }, () => undefined);
    kiemTraCong(cong).then((t) => { if (!bo) setNhacCong(nhacCapNhatCong(t)); }, () => undefined);
    return () => { bo = true; };
  }, [cong]);
  /** Gói trên cổng chưa tải về máy này (hiện nhắc khi đang khóa). */
  const [choNhan, setChoNhan] = useState<GoiTrenCong[]>([]);
  useEffect(() => {
    if (!cong || moKhoa) {
      setChoNhan([]);
      return;
    }
    let bo = false;
    dsGoiTrenCong(cong).then(
      (ds) => { if (!bo) { setChoNhan(chuaTai(ds)); datChoNhan(chuaTai(ds)); } },
      () => undefined,
    );
    return () => { bo = true; };
  }, [cong, moKhoa]);
  const napLai = async () => {
    setTuyen(await dsTuyen());
    setDs((await dsGoi()).sort((a, b) => a.donViGui.localeCompare(b.donViGui, "vi")));
    setNhan(await dsNhanGoi());
    setBanCu(await dsBanCuTatCa());
  };
  useEffect(() => {
    const f = () => void napLai();
    window.addEventListener(SU_KIEN_GOI_MOI, f);
    return () => window.removeEventListener(SU_KIEN_GOI_MOI, f);
  }, []);
  useEffect(() => {
    void docKhoaTinh().then((k) => {
      setKhoa(k);
      if (k && layKhoaMo()?.vanTay !== k.vanTay) datKhoaMo(null);
      setMoKhoa(!!layKhoaMo());
    });
    void napLai();
  }, []);
  const dong = useMemo<DongTongHop[]>(() => ds.flatMap((g) => g.tomTat.map((t) => ({ ...t, goi: g }))), [ds]);
  const doanTinh = (x: DongTongHop[]): DoanTinh[] => x.map((d) => ({ ...d, maGui: d.goi.maGui, donViGui: d.goi.donViGui, luc: d.goi.thongTin.luc }));
  const dsXa = useMemo(() => [...new Set(dong.map((d) => d.xa || "(Chưa ghi xã, phường)"))].sort((a, b) => a.localeCompare(b, "vi")), [dong]);
  const hien = useMemo(() => {
    const q = loc.tim.trim().toLowerCase();
    return dong.filter((d) => (!loc.xa || (d.xa || "(Chưa ghi xã, phường)") === loc.xa) && (!q || `${d.ten} ${d.chuDauTu} ${d.goi.donViGui}`.toLowerCase().includes(q)));
  }, [dong, loc]);
  const nhom = useMemo(() => {
    const m = new Map<string, DongTongHop[]>();
    for (const d of hien) {
      const x = d.xa || "(Chưa ghi xã, phường)";
      m.set(x, [...(m.get(x) ?? []), d]);
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], "vi"));
  }, [hien]);
  const cham = useMemo(() => dsChamGui(ds, xaCong, nguong, new Date()), [ds, xaCong, nguong]);

  if (!quyen("CAI_DAT")) return <div className="thong-bao thong-bao-vang">Phần tổng hợp cấp tỉnh dành cho tài khoản quản trị hoặc lãnh đạo.</div>;
  if (khoa === undefined) return <div className="trong">Đang tải…</div>;
  if (!khoa) return <ThietLapKhoa xong={(k) => { setKhoa(k); daCoKhoa(); }} tenMacDinh={donViSuDung(dsDonVi)?.ten ?? ""} />;
  if (taoMoi)
    return (
      <ThietLapKhoa
        khoaCu={khoa}
        huy={() => setTaoMoi(false)}
        xong={(k) => {
          datKhoaMo(null);
          setMoKhoa(false);
          setKhoa(k);
          setTaoMoi(false);
        }}
        tenMacDinh={khoa.donVi}
      />
    );

  const canMo = () => {
    const km = layKhoaMo();
    if (!km) {
      bao("Nhập mật khẩu khóa cấp tỉnh và bấm \"Mở khóa\" trước", "loi");
      return null;
    }
    return { tinh: khoa, biMat: km.biMat };
  };
  /** 1.3.0 (D): tóm tắt gói lớn tính theo lát — hiện số hộ đã tính, thanh tiến độ. */
  const tienDoTinh = (ten: string) => (xong: number, tong: number) => {
    setDang(`Đang tính tóm tắt gói ${ten}: ${xong.toLocaleString("vi-VN")}/${tong.toLocaleString("vi-VN")} hộ`);
    setTienDo(xong >= tong ? null : { xong, tong });
  };
  const nhapBytes = async (bytes: Uint8Array, nguon: "TEP" | "CONG", ten: string): Promise<string> => {
    const k = canMo();
    if (!k) return `${ten}: chưa mở khóa`;
    try {
      let r: KetQuaNhap;
      try {
        r = await nhapGoi(bytes, k, nguon, { homNay: homNay(), tienDo: tienDoTinh(ten) });
      } catch (e) {
        if (!(e instanceof LoiDoiKhoaKy)) throw e;
        if (!confirm(`${e.message}\n\nKhóa ký cũ: ${nhomVanTay(e.vanTayCu)}\nKhóa ký mới: ${nhomVanTay(e.thongTin.khoaKy.vanTay)}\n\nĐã xác minh với đơn vị gửi và chấp nhận gói này?`)) return `${ten}: từ chối (khóa ký đổi, chưa xác minh)`;
        r = await nhapGoi(bytes, k, nguon, { homNay: homNay(), chapNhanDoiKhoa: true, tienDo: tienDoTinh(ten) });
      }
      if ("banGhi" in r) {
        await ghiNhatKy("Nhận gói dữ liệu gửi tỉnh", `${r.banGhi.donViGui} · xuất ${ngayGio(r.banGhi.thongTin.luc)} · ${r.banGhi.thongTin.soDuAn} dự án, ${r.banGhi.thongTin.soHo} hồ sơ · ${nguon === "CONG" ? "cổng" : "tệp"}`);
        return `${r.banGhi.donViGui}: ${r.loai === "MOI" ? "nhận mới" : "cập nhật"} — số liệu đến ${ngayGio(r.banGhi.thongTin.luc)} (${r.banGhi.thongTin.soDuAn} dự án, ${r.banGhi.thongTin.soHo} hồ sơ)`;
      }
      return `${r.thongTin.donViGui}: ${r.loai === "TRUNG" ? "đã có gói này" : "cũ hơn gói đang có"} — không nhập`;
    } catch (e) {
      return `${ten}: ${loiChu(e)}`;
    }
  };
  const nhapTep = async (fs: FileList | null) => {
    if (!fs?.length || !canMo()) return;
    setDang("Đang nhận gói…");
    const kq: string[] = [];
    for (const f of [...fs]) kq.push(await nhapBytes(await docTep(f), "TEP", f.name));
    setKetQua(kq);
    setDang("");
    setTienDo(null);
    await napLai();
  };
  const taiTuCong = async () => {
    const k = cong ? canMo() : null;
    if (!cong || !k) return;
    setDang("Đang tải gói từ cổng…");
    let kq: string[] = [];
    try {
      const r = await taiGoiMoi(cong, k, {
        homNay: homNay(),
        tienDo: (ten) => setDang(`Đang tải gói của ${ten}…`),
        xacNhanDoiKhoa: (e) => confirm(`${e.message}\n\nKhóa ký cũ: ${nhomVanTay(e.vanTayCu)}\nKhóa ký mới: ${nhomVanTay(e.thongTin.khoaKy.vanTay)}\n\nĐã xác minh với đơn vị gửi và chấp nhận gói này?`),
        khiNhan: (x) => ghiNhatKy("Nhận gói dữ liệu gửi tỉnh", `${x.banGhi.donViGui} · xuất ${ngayGio(x.banGhi.thongTin.luc)} · ${x.banGhi.thongTin.soDuAn} dự án, ${x.banGhi.thongTin.soHo} hồ sơ · cổng`),
      });
      kq = r.ketQua;
      if (!r.tongTrenCong) kq.push("Cổng chưa có gói nào.");
      else if (!kq.length) kq.push("Không có gói mới trên cổng.");
    } catch (e) {
      kq.push(loiChu(e));
    }
    setKetQua(kq);
    setDang("");
    await napLai();
  };
  /** 1.0.5: tải các bản cũ cổng còn giữ (tối đa 5 bản/xã) → các bản trước để xem diễn biến. */
  const taiBanCuTuCong = async () => {
    const k = cong ? canMo() : null;
    if (!cong || !k) return;
    setDang("Đang tải các bản trên cổng…");
    let kq: string[] = [];
    try {
      const r = await taiBanCu(cong, k, { homNay: homNay(), tienDo: (ten) => setDang(`Đang tải các bản của ${ten}…`) });
      kq = r.ketQua.length ? r.ketQua : ["Không có bản nào mới so với dữ liệu trên máy."];
      if (r.soBan) await ghiNhatKy("Tải các bản cũ từ cổng", `${r.soBan} bản`);
    } catch (e) {
      kq.push(loiChu(e).replace("Không tìm thấy (kiểm tra địa chỉ cổng)", "Cổng chưa có chức năng tải bản cũ — dán lại mã Worker mới (docs/21 mục 4)"));
    }
    setKetQua(kq);
    setDang("");
    await napLai();
  };
  const xem = async (g: BanGhiGoi, duAnId?: string, cu = false) => {
    const k = canMo();
    if (!k || !taiKhoan) return;
    setDang(`Đang mở dữ liệu ${g.donViGui}…`);
    try {
      const ban = await moGoiDaLuu(g, k);
      const khoXem = await taoKhoXem(ban);
      await ghiNhatKy("Xem dữ liệu đơn vị gửi lên tỉnh", `${g.donViGui} · số liệu đến ${ngayGio(g.thongTin.luc)}`);
      moPhienXem({ kho: khoXem, nhan: `${g.donViGui} (${cu ? "bản cũ — " : ""}số liệu đến ${ngayGio(g.thongTin.luc)})`, manDau: duAnId ? { ten: "du-an", duAnId } : undefined, quayVe: { taiKhoan, man: { ten: "tong-hop-tinh", tab: "tinh" } } });
    } catch (e) {
      bao(loiChu(e), "loi");
    } finally {
      setDang("");
    }
  };
  const xuatExcel = async () => {
    const bytes = await taoExcelTinh(hien.map((d) => ({ ...d, maGui: d.goi.maGui, donViGui: d.goi.donViGui, luc: d.goi.thongTin.luc })), khoa.donVi, false, tuyen);
    await taiXuong(bytes, tenTep(`Tong-hop-GPMB-toan-tinh_${homNay()}.xlsx`), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  };

  const tong = (f: (d: DongTongHop) => number) => hien.reduce((s, d) => s + f(d), 0);
  // 1.2.0 (B1): đơn khiếu nại quá hạn của các đơn vị (gói từ 1.2.0 — chỉ ngày nhận, khâu, hạn, căn cứ)
  const donQuaHan = hien.filter((d) => d.quaHan?.some((q) => q.doiTuong.startsWith("Đơn "))).map((d) => ({ ...d, quaHan: d.quaHan!.filter((q) => q.doiTuong.startsWith("Đơn ")) }));
  const tongTien = hien.reduce((s, d) => s.plus(D(d.tongTamTinh)), D(0));

  return (
    <div className="luoi" style={{ gap: 16 }}>
      {cham.length > 0 && (
        <div className="thong-bao thong-bao-do" role="alert" aria-label="Cảnh báo chậm gửi" style={{ margin: 0 }}>
          <b>{cham.length} đơn vị quá {nguong} ngày chưa gửi số liệu mới:</b>{" "}
          {cham.slice(0, 8).map((c) => `${c.ten} — ${moTaCham(c)}`).join("; ")}{cham.length > 8 ? `; … và ${cham.length - 8} đơn vị khác` : ""}.
        </div>
      )}
      {!moKhoa && choNhan.length > 0 && (
        <div className="thong-bao thong-bao-vang" role="status" aria-label="Gói chờ nhận" style={{ margin: 0 }}>
          Có <b>{choNhan.length} gói mới</b> trên cổng ({choNhan.map((g) => `${g.ten}, ${ngayGio(g.luc)}`).join("; ")}) — nhập mật khẩu khóa, bấm <b>Mở khóa</b> để nhận.
        </div>
      )}
      <div className="tht-luoi">
        <RaoLoi ten="khung Khóa cấp tỉnh">
          <TheKhoa
            khoa={khoa}
            moKhoa={moKhoa}
            datMo={(v) => {
              setMoKhoa(v);
              if (v && cong) void taiTuCong(); // mở khóa xong: tự tải gói mới từ cổng
            }}
            taoMoi={quyen("TAI_KHOAN") ? () => setTaoMoi(true) : undefined}
          />
        </RaoLoi>
        <div className="the">
          <div className="the-dau"><h3>Nhận gói của xã, phường</h3></div>
          <div className="the-than luoi" style={{ gap: 10 }}>
            <div className="chu-nho tht-o">Chọn tệp gói ({DUOI_GOI}, chọn được nhiều tệp)
              <ChonTep multiple accept={DUOI_GOI} aria-label="Chọn gói dữ liệu của xã" disabled={!moKhoa || !!dang} onChange={(e) => { void nhapTep(e.target.files); e.target.value = ""; }} />
            </div>
            {cong && <button className="nut" disabled={!moKhoa || !!dang} onClick={() => void taiTuCong()}>Tải gói mới từ cổng Cloudflare</button>}
            {cong && <button className="nut" disabled={!moKhoa || !!dang} title="Cổng giữ 5 bản gần nhất của mỗi xã — tải các bản máy này chưa có vào “các bản trước” để xem diễn biến" onClick={() => void taiBanCuTuCong()}>Tải các bản cũ trên cổng</button>}
            {!moKhoa && !choNhan.length && <div className="mo chu-nho">Mở khóa cấp tỉnh trước khi nhận gói.</div>}
            {dang && <div className="mo" role="status">{dang}</div>}
            {dang && tienDo && <progress aria-label="Tiến độ tính tóm tắt gói" max={tienDo.tong} value={tienDo.xong} style={{ width: "100%" }} />}
            {ketQua.length > 0 && <ul className="chu-nho" aria-label="Kết quả nhận gói" style={{ margin: 0, paddingLeft: 18 }}>{ketQua.map((k, i) => <li key={i}>{k}</li>)}</ul>}
            <div className="mo chu-nho">Mỗi đơn vị gửi giữ gói mới nhất; gói cũ hơn hoặc trùng bị bỏ qua. Gói bị sửa, sai chữ ký, mã hóa cho khóa khác đều bị từ chối.</div>
          </div>
        </div>
        <div className="the">
          <div className="the-dau"><h3>Cổng Cloudflare (tùy chọn)</h3></div>
          <div className="the-than luoi" style={{ gap: 10 }}>
            <div className="mo chu-nho">Các xã gửi gói (đã mã hóa) lên cổng của tỉnh thay cho gửi tệp. Cách triển khai: docs/21, mục 4 (một lần, miễn phí trong hạn mức của Cloudflare).</div>
            {nhacCong && <div className="thong-bao-vang chu-nho" role="status" style={{ padding: "6px 10px" }}>{nhacCong}</div>}
            <RaoLoi ten="phần cổng Cloudflare">
              <CaiDatCong vaiTro="TINH" cong={cong} datCong={setCong} />
              {cong && <MaXa cong={cong} />}
            </RaoLoi>
          </div>
        </div>
      </div>

      <div className="the">
        <div className="the-dau" style={{ flexWrap: "wrap", gap: 8 }}>
          <h3>Tổng hợp tiến độ GPMB theo xã, phường</h3>
          <div className="nhom-nut">
            <select aria-label="Lọc xã, phường" value={loc.xa} onChange={(e) => setLoc({ ...loc, xa: e.target.value })}>
              <option value="">Mọi xã, phường ({dsXa.length})</option>
              {dsXa.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
            <input aria-label="Tìm dự án" placeholder="Tìm dự án, chủ đầu tư, đơn vị gửi…" value={loc.tim} onChange={(e) => setLoc({ ...loc, tim: e.target.value })} />
            <button className="nut nut-nho" disabled={!hien.length} onClick={() => void xuatExcel()}>Xuất Excel</button>
            <button className="nut nut-nho nut-chinh" disabled={!hien.length} onClick={() => setHopBc(true)}>Báo cáo Word</button>
            <label className="chu-nho" title="Đơn vị quá số ngày này chưa gửi số liệu mới thì cảnh báo. Để trống = không cảnh báo." style={{ display: "flex", gap: 4, alignItems: "center" }}>
              Cảnh báo chậm gửi sau
              <input type="number" min={1} max={365} aria-label="Số ngày cảnh báo chậm gửi" style={{ width: 64 }} placeholder="—" value={nguong ?? ""} onChange={(e) => { const n = Math.floor(Number(e.target.value)); const v = n > 0 ? n : null; setNguong(v); ghiNguong(v); }} />
              ngày
            </label>
          </div>
        </div>
        <div className="the-than">
          <div className="tht-chi-so" aria-label="Chỉ số toàn tỉnh">
            <div><b>{new Set(hien.map((d) => d.goi.maGui)).size}</b><span>đơn vị gửi</span></div>
            <div><b>{new Set(hien.map((d) => d.xa)).size}</b><span>xã, phường</span></div>
            <div title="Dự án liên xã đếm một lần theo mã dùng chung"><b>{gomLienXa(doanTinh(hien), tuyen).soDuAn}</b><span>dự án</span></div>
            <div><b>{tong((d) => d.soHo)}</b><span>hộ, tổ chức</span></div>
            <div><b>{tong((d) => d.theoTrangThai.HOAN_THANH ?? 0)}</b><span>đã bàn giao mặt bằng</span></div>
            <div><b>{tong((d) => d.soVuongMac)}</b><span>hộ có vướng mắc</span></div>
            <div><b>{dinhDang(tongTien.div(1e9), 2)}</b><span>tỷ đồng tạm tính</span></div>
            {hien.some((d) => d.khieuNai?.tong) && <div data-tong-khieu-nai className={donQuaHan.length ? "co-the-chon" : undefined} role={donQuaHan.length ? "button" : undefined} tabIndex={donQuaHan.length ? 0 : undefined} onClick={() => donQuaHan.length && setXemQuaHan(donQuaHan)} onKeyDown={(e) => e.key === "Enter" && donQuaHan.length && setXemQuaHan(donQuaHan)} title={`Đã giải quyết ${tong((d) => d.khieuNai?.daGiaiQuyet ?? 0)} đơn (gói từ bản 1.0.20)${donQuaHan.length ? " — bấm để xem đơn quá hạn (không có tên hộ; gói từ bản 1.2.0)" : ""}`}><b style={tong((d) => d.khieuNai?.quaHan ?? 0) ? { color: "var(--do-to)" } : undefined}>{tong((d) => d.khieuNai?.dangGiaiQuyet ?? 0)}</b><span>đơn khiếu nại, kiến nghị đang giải quyết{tong((d) => d.khieuNai?.quaHan ?? 0) ? ` (${tong((d) => d.khieuNai?.quaHan ?? 0)} quá hạn)` : ""}{tong((d) => d.khieuNai?.tamDinhChi ?? 0) ? ` (${tong((d) => d.khieuNai?.tamDinhChi ?? 0)} tạm đình chỉ — gói từ bản 1.1.0)` : ""}</span></div>}
            {hien.some((d) => d.banGiaoThucDia) && <div data-tong-ban-giao-thuc-dia title="Mẫu 06 NĐ 102/2024/NĐ-CP (gói từ bản 1.1.0)"><b>{hien.filter((d) => d.banGiaoThucDia).length}</b><span>dự án đã bàn giao đất trên thực địa cho chủ đầu tư</span></div>}
            {hien.some((d) => d.cuongChe) && <div data-tong-cuong-che title={`Cưỡng chế kiểm đếm ${tong((d) => d.cuongChe?.kiemDem ?? 0)}, cưỡng chế thu hồi ${tong((d) => d.cuongChe?.thuHoi ?? 0)} hồ sơ`}><b>{tong((d) => d.cuongChe?.dangThucHien ?? 0)}</b><span>hồ sơ cưỡng chế đang thực hiện{tong((d) => d.cuongChe?.duKien30Ngay ?? 0) ? ` (${tong((d) => d.cuongChe?.duKien30Ngay ?? 0)} dự kiến trong 30 ngày tới)` : ""}</span></div>}
            {hien.some((d) => d.quaHan?.length) && <div className="co-the-chon" role="button" tabIndex={0} data-tong-qua-han title="Bấm để xem chi tiết" onClick={() => setXemQuaHan(hien.filter((d) => d.quaHan?.length))} onKeyDown={(e) => e.key === "Enter" && setXemQuaHan(hien.filter((d) => d.quaHan?.length))}><b style={{ color: "var(--do-to)" }}>{tong((d) => d.quaHan?.length ?? 0)}</b><span>khâu thủ tục quá hạn</span></div>}
          </div>
          {!dong.length ? <div className="trong">Chưa nhận gói nào. Gửi tệp khóa công khai cho các xã, phường; khi nhận được gói, chọn tệp ở ô "Nhận gói".</div> : (
            <div style={{ overflowX: "auto" }}>
              <table className="bang tht-bang" aria-label="Bảng tổng hợp tỉnh">
                <thead>
                  <tr>
                    <th>Dự án</th><th>Đơn vị gửi · số liệu đến</th><th className="so">Số hộ</th><th>Hiện trạng</th><th className="so">Đã bàn giao</th><th className="so">Vướng mắc</th><th className="so">Đã duyệt PA</th><th className="so">Tạm tính (đồng)</th><th className="so">DT thu hồi (m²)</th>
                  </tr>
                </thead>
                <tbody>
                  {nhom.map(([xa, dsx]) => [
                    <tr key={`x-${xa}`} className="tht-xa">
                      <td colSpan={2}>{xa} · {dsx.length} dự án</td>
                      <td className="so">{dsx.reduce((s, d) => s + d.soHo, 0)}</td>
                      <td />
                      <td className="so">{dsx.reduce((s, d) => s + (d.theoTrangThai.HOAN_THANH ?? 0), 0)}</td>
                      <td className="so">{dsx.reduce((s, d) => s + d.soVuongMac, 0)}</td>
                      <td className="so">{dsx.reduce((s, d) => s + d.soHoDaDuyetPA, 0)}</td>
                      <td className="so">{dinhDang(dsx.reduce((s, d) => s.plus(D(d.tongTamTinh)), D(0)), 0)}</td>
                      <td className="so">{dinhDang(dsx.reduce((s, d) => s.plus(D(d.dienTichThuHoi)), D(0)), 1)}</td>
                    </tr>,
                    ...dsx.map((d) => (
                      <tr key={`${d.goi.maGui}-${d.id}`}>
                        <td><button className="nut-chu" title="Xem chi tiết dự án như cấp xã (chỉ xem)" disabled={!moKhoa} onClick={() => void xem(d.goi, d.id)}>{d.ten}</button>{d.lienXa?.ma && <span className="nhan nhan-tim" style={{ marginLeft: 6 }} title="Dự án liên xã — xem thẻ Dự án liên xã">{d.lienXa.ma}</span>}{d.chuDauTu && <div className="mo chu-nho">{d.chuDauTu}</div>}</td>
                        <td className="chu-nho">{d.goi.donViGui}<div className="mo">{ngayGio(d.goi.thongTin.luc)}</div></td>
                        <td className="so">{d.soHo}</td>
                        <td>
                          <div className="tht-thanh" title={THU_TU_TT.filter((t) => d.theoTrangThai[t]).map((t) => `${TT_GPMB[t].ten}: ${d.theoTrangThai[t]}`).join("\n")}>
                            {THU_TU_TT.map((t) => (d.theoTrangThai[t] ? <span key={t} style={{ flex: d.theoTrangThai[t], background: TT_GPMB[t].mau }} /> : null))}
                          </div>
                        </td>
                        <td className="so">{d.theoTrangThai.HOAN_THANH ?? 0}{d.soHo ? ` (${dinhDang(D(d.theoTrangThai.HOAN_THANH ?? 0).div(d.soHo).times(100), 0)}%)` : ""}</td>
                        <td className="so">{d.soVuongMac}</td>
                        <td className="so" title={moTaDemBanPA(d.banPA) || undefined}>{d.soHoDaDuyetPA}{d.quaHan?.length ? <div><button className="nhan nhan-do chu-nho nut-chu" data-qua-han-da={d.id} title="Xem khâu thủ tục quá hạn" onClick={() => setXemQuaHan([d])}>{d.quaHan.length} khâu quá hạn</button></div> : null}</td>
                        <td className="so">{dinhDang(d.tongTamTinh, 0)}</td>
                        <td className="so">{dinhDang(d.dienTichThuHoi, 1)}</td>
                      </tr>
                    )),
                  ])}
                </tbody>
              </table>
            </div>
          )}
          <div className="mo chu-nho" style={{ marginTop: 8 }}>Hiện trạng tính theo cùng quy tắc như cấp xã (tại ngày nhận gói); giá trị "tạm tính" là tổng các khoản phần mềm tính, chưa phải số đã phê duyệt. Bấm tên dự án để xem chi tiết (hồ sơ hộ, kiểm đếm, phương án, bản đồ, văn bản, tệp đính kèm) — chỉ xem.</div>
        </div>
      </div>

      <RaoLoi ten="khung Kết quả phân cấp">
        <ThePhanCapTinh dong={hien} goi={ds} />
      </RaoLoi>
      <RaoLoi ten="khung Diễn biến theo tháng">
        <TheDienBienTinh ds={ds} banCu={banCu} />
      </RaoLoi>

      <RaoLoi ten="khung Dự án liên xã">
        <TheLienXaTinh doan={doanTinh(dong)} dsTuyen={tuyen} napLai={napLai} sua={quyen("CAI_DAT")} xaGoiY={dsXa} />
      </RaoLoi>

      <div className="the">
        <div className="the-dau"><h3>Đơn vị đã gửi ({ds.length})</h3></div>
        <div className="the-than" style={{ overflowX: "auto" }}>
          {!ds.length ? <div className="trong">Chưa có.</div> : (
            <table className="bang tht-bang" aria-label="Đơn vị đã gửi">
              <thead><tr><th>Đơn vị gửi</th><th>Số liệu đến</th><th className="so">Số ngày</th><th>Nhận lúc</th><th>Nguồn</th><th className="so">Dự án</th><th className="so">Hồ sơ</th><th className="so">Tệp</th><th>Khóa ký</th><th /></tr></thead>
              <tbody>
                {ds.map((g) => {
                  const cu = banCu.filter((b) => b.maGui === g.maGui).sort((a, b) => b.thongTin.luc.localeCompare(a.thongTin.luc));
                  const soNgay = soNgayTu(g.thongTin.luc, new Date());
                  return [
                  <tr key={g.maGui}>
                    <td>{g.donViGui}<div className="mo chu-nho">{g.thongTin.tenDuAn.slice(0, 3).join("; ")}{g.thongTin.tenDuAn.length > 3 ? "…" : ""}</div></td>
                    <td>{ngayGio(g.thongTin.luc)}</td>
                    <td className="so" style={nguong && soNgay > nguong ? { color: "var(--do)", fontWeight: 700 } : undefined} title={nguong && soNgay > nguong ? `Quá ${nguong} ngày chưa gửi số liệu mới` : undefined}>{soNgay}</td>
                    <td>{ngayGio(g.nhanLuc)}</td>
                    <td>{g.nguon === "CONG" ? "Cổng" : "Tệp"}</td>
                    <td className="so">{g.thongTin.soDuAn}</td>
                    <td className="so">{g.thongTin.soHo}</td>
                    <td className="so">{g.thongTin.soDinhKem}</td>
                    <td className="tht-van-tay chu-nho">{nhomVanTay(g.thongTin.khoaKy.vanTay)}</td>
                    <td className="nhom-nut">
                      <button className="nut nut-nho" disabled={!moKhoa || !!dang} onClick={() => void xem(g)}>Xem chi tiết</button>
                      <button className="nut nut-nho" disabled={!cu.length} aria-expanded={moBanCu === g.maGui} onClick={() => setMoBanCu(moBanCu === g.maGui ? null : g.maGui)}>Các bản trước ({cu.length})</button>
                      <button className="nut nut-nho nut-nguy" onClick={async () => { if (!confirm(`Xóa dữ liệu "${g.donViGui}" (kể cả các bản trước) khỏi máy tổng hợp? (Đơn vị gửi lại thì nhận lại được)`)) return; await xoaGoi(g.maGui); await ghiNhatKy("Xóa gói dữ liệu gửi tỉnh", g.donViGui); await napLai(); }}>Xóa</button>
                    </td>
                  </tr>,
                  moBanCu === g.maGui && (
                    <tr key={`${g.maGui}-cu`}>
                      <td colSpan={10} style={{ background: "var(--be-mat-2, transparent)" }}>
                        <BangBanTruoc hienTai={g} cu={cu} xem={(id) => void docBanCu(id).then((b) => (b ? xem(b, undefined, true) : bao("Không còn bản này", "loi")))} moKhoa={moKhoa && !dang} />
                      </td>
                    </tr>
                  ),
                  ];
                })}
              </tbody>
            </table>
          )}
          {nhan.length > 0 && (
            <details style={{ marginTop: 10 }}>
              <summary className="chu-nho">Lịch sử nhận gói ({nhan.length})</summary>
              <table className="bang tht-bang"><tbody>{nhan.slice(0, 200).map((n) => <tr key={n.stt}><td>{ngayGio(n.luc)}</td><td>{n.donViGui}</td><td>xuất {ngayGio(n.lucXuat)}</td><td>{n.nguon === "CONG" ? "cổng" : "tệp"}</td><td>{n.ketQua}</td></tr>)}</tbody></table>
            </details>
          )}
        </div>
      </div>
      {xemQuaHan && (
        <HopThoai tieuDe="Khâu thủ tục quá hạn" dong={() => setXemQuaHan(null)} rong={900}>
          <p className="mo chu-nho mt-0">Theo số liệu các đơn vị gửi (hạn tính theo lịch ngày nghỉ đi kèm gói). Đơn vị gửi từ bản cũ (trước 1.0.15) không có chi tiết này.</p>
          <table className="bang" aria-label="Chi tiết khâu quá hạn">
            <thead><tr><th>Xã, phường</th><th>Dự án</th><th>Đơn vị gửi</th><th>Bản / đợt</th><th>Khâu</th><th>Hạn</th><th>Căn cứ</th></tr></thead>
            <tbody>
              {xemQuaHan.flatMap((d) => (d.quaHan ?? []).map((q, i) => (
                <tr key={`${d.goi.maGui}-${d.id}-${i}`}>
                  <td>{d.xa}</td><td>{d.ten}</td><td className="chu-nho">{d.goi.donViGui}</td><td>{q.doiTuong}</td><td>{q.khau}</td>
                  <td>{q.han.split("-").reverse().join("/")}</td><td className="chu-nho mo">{q.canCu}</td>
                </tr>
              )))}
            </tbody>
          </table>
        </HopThoai>
      )}
      {hopBc && (
        <HopBaoCaoTinh
          dong={() => setHopBc(false)}
          tenCoQuan={khoa.donVi}
          dong_={hien.map((d) => ({ ...d, maGui: d.goi.maGui, donViGui: d.goi.donViGui, luc: d.goi.thongTin.luc }))}
          tuyen={tuyen}
          phamVi={loc.xa || "tỉnh"}
          soDonVi={new Set(hien.map((d) => d.goi.maGui)).size}
          cham={cham}
          nguong={nguong}
          dienBien={dienBienTinh([...ds, ...banCu].map((b) => ({ maGui: b.maGui, luc: b.thongTin.luc, tomTat: b.tomTat })), loc.xa ? { loai: "XA", xa: loc.xa } : { loai: "TINH" })}
        />
      )}
    </div>
  );
}

/** So sánh bản hiện tại với các bản gửi trước của một đơn vị (số liệu tóm tắt, không cần mở khóa). */
function BangBanTruoc({ hienTai, cu, xem, moKhoa }: { hienTai: BanGhiGoi; cu: BanCu[]; xem: (id: number) => void; moKhoa: boolean }) {
  const tong = (b: { tomTat: TomTatDuAn[] }) => ({
    soDuAn: b.tomTat.length,
    soHo: b.tomTat.reduce((s, d) => s + d.soHo, 0),
    banGiao: b.tomTat.reduce((s, d) => s + (d.theoTrangThai.HOAN_THANH ?? 0), 0),
    vuongMac: b.tomTat.reduce((s, d) => s + d.soVuongMac, 0),
    duyet: b.tomTat.reduce((s, d) => s + d.soHoDaDuyetPA, 0),
    tien: b.tomTat.reduce((s, d) => s.plus(D(d.tongTamTinh)), D(0)),
  });
  const ht = tong(hienTai);
  const lech = (a: number, b: number) => (a === b ? "" : ` (${a > b ? "+" : ""}${a - b})`);
  return (
    <div className="luoi" style={{ gap: 6 }}>
      <div className="chu-nho"><b>Các bản gửi của {hienTai.donViGui}</b> — máy này giữ tối đa {GIU_BAN_CU} bản gần nhất; số trong ngoặc là thay đổi của bản mới nhất so với bản đó.</div>
      <table className="bang tht-bang chu-nho" aria-label="Các bản trước">
        <thead><tr><th>Số liệu đến</th><th>Nhận lúc</th><th className="so">Dự án</th><th className="so">Hồ sơ</th><th className="so">Đã bàn giao</th><th className="so">Vướng mắc</th><th className="so">Đã duyệt PA</th><th className="so">Tạm tính (đồng)</th><th /></tr></thead>
        <tbody>
          <tr style={{ fontWeight: 600 }}>
            <td>{ngayGio(hienTai.thongTin.luc)} (mới nhất)</td><td>{ngayGio(hienTai.nhanLuc)}</td>
            <td className="so">{ht.soDuAn}</td><td className="so">{ht.soHo}</td><td className="so">{ht.banGiao}</td><td className="so">{ht.vuongMac}</td><td className="so">{ht.duyet}</td><td className="so">{dinhDang(ht.tien, 0)}</td><td />
          </tr>
          {cu.map((b) => {
            const t = tong(b);
            return (
              <tr key={b.id}>
                <td>{ngayGio(b.thongTin.luc)}</td><td>{ngayGio(b.nhanLuc)}</td>
                <td className="so">{t.soDuAn}</td><td className="so">{t.soHo}</td>
                <td className="so">{t.banGiao}<span className="mo">{lech(ht.banGiao, t.banGiao)}</span></td>
                <td className="so">{t.vuongMac}<span className="mo">{lech(ht.vuongMac, t.vuongMac)}</span></td>
                <td className="so">{t.duyet}<span className="mo">{lech(ht.duyet, t.duyet)}</span></td>
                <td className="so">{dinhDang(t.tien, 0)}</td>
                <td><button className="nut nut-nho" disabled={!moKhoa} onClick={() => xem(b.id)}>Xem chi tiết</button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Tạo khóa cấp tỉnh lần đầu; hoặc tạo khóa mới thay khóa cũ (`khoaCu`: quên mật khẩu khóa, nghi lộ khóa). */
