import { ONgay } from "../thanh-phan/ONgay";
import { TheQd64 } from "../thanh-phan/Qd64";
import { TheNq28 } from "../thanh-phan/Nq28";
import { GOI_MOI_NHAT } from "../goi-chinh-sach";
import { TheBatDau } from "../thanh-phan/BatDau";
import { useEffect, useRef, useState } from "react";
import { BangLuaChonMacDinh, docLuaChonDonVi } from "../thanh-phan/LuaChonMacDinh";
import { TheVuongMac } from "../thanh-phan/BangVuongMac";
import { TienDoTinhNen } from "../thanh-phan/CongTinhNen";
import { homNayIso } from "../trang-thai";
import { NhacGiayPhep } from "../thanh-phan/GiayPhep";
import { D, TEN_VI_TRI_HAN_MUC, hanMucDatOPl1, hanMucDieu7TheoNhom, laPhuong, type ViTriHanMuc } from "@gpmb/core";
import { useUngDung } from "../ung-dung";
import { TEN_CACH_LAM_TRON } from "../tinh-ho";
import { TEN_LOAI_DU_AN, TEN_TRANG_THAI_DU_AN, taoId, type DuAn } from "../mo-hinh";
import { CAC_CHANG, THU_TU_TRANG_THAI, TT_GPMB, type TrangThaiGpmb } from "../trang-thai";
import { useTongHop, type MucCanhBao } from "../thanh-phan/dung-canh-bao";
import { BieuTuong, PhanBoTrangThai, VongTienDo } from "../thanh-phan/BieuDo";
import { taoDuAnMau } from "../du-lieu-mau";
import { BO_CHINH_SACH, DANH_MUC_XA } from "../du-lieu";
import { HopThoai, O, ngayVN, tien } from "../thanh-phan/chung";
import { Chon } from "../thanh-phan/Chon";
import { OSo } from "../thanh-phan/OSo";

type TongKpi = "xanh" | "vang" | "do" | "duong";

/** Thẻ chỉ số điều hành: ô biểu tượng + tên, số / mẫu số, thanh đo + %, dòng phụ; bấm để xem danh sách chi tiết. */
function TheKpi(p: { bt: string; nhan: string; gt: number; ms: number; tong: TongKpi; phu: string; bam: () => void }) {
  const pt = p.ms ? Math.round((p.gt / p.ms) * 100) : 0;
  return (
    <button className={`tq-kpi ${p.tong}`} onClick={p.bam} title="Bấm để xem danh sách chi tiết">
      <div className="tq-kpi-dau"><span className="bt"><BieuTuong ten={p.bt} co={21} /></span><span className="ten">{p.nhan}</span></div>
      <div className="tq-kpi-so"><b>{p.gt.toLocaleString("vi-VN")}</b><small> / {p.ms.toLocaleString("vi-VN")}</small></div>
      <div className="tq-kpi-thanh"><div className="thanh"><span style={{ width: `${pt}%` }} /></div><span>{pt}%</span></div>
      <div className="chu-nho mo">{p.phu}</div>
    </button>
  );
}

export function TongQuan() {
  const { dsDuAn, di, taiLai, kho, dangTai, quyen } = useUngDung();
  const [taoMoi, setTaoMoi] = useState(false);
  const { duLieu, canhBao, mo, dangTinh } = useTongHop();
  const dsRef = useRef<HTMLDivElement>(null);

  const napMau = async () => {
    if (!quyen("SUA_HO_SO")) return;
    const { duAn, ho } = taoDuAnMau();
    await kho.ghiLo({ duAn: [duAn], ho }); // một lô (P0-6); tải lại để có cả hồ sơ (P1-2: lưu dự án không tải lại)
    await taiLai();
  };

  const cong = (f: (x: (typeof duLieu)[number]) => number) => duLieu.reduce((s, x) => s + f(x), 0);
  const soHo = cong((x) => x.tk.soHo);
  const dem = Object.fromEntries(THU_TU_TRANG_THAI.map((t) => [t, cong((x) => x.tk.theoTrangThai[t])])) as Record<TrangThaiGpmb, number>;
  const tienDo = soHo ? cong((x) => x.tk.tienDoChung * x.tk.soHo) / soHo : 0;
  const chang = CAC_CHANG.map((c, i) => ({ ten: c.ten, buoc: c.buoc, soHo: cong((x) => x.tk.chang[i]!.soHo) }));
  const capNhat = duLieu.map((x) => x.tk.capNhatCuoi).filter(Boolean).sort().at(-1);
  const tongTien = duLieu.reduce((s, x) => s.plus(x.tong), D(0));
  const cao = canhBao.filter((c) => c.muc === "CAO");
  const theoDoi = canhBao.filter((c) => c.muc !== "CAO");
  const tachTieuDe = (nd: string) => {
    const i = nd.indexOf(": ");
    return i > 0 && i < 60 ? { dau: nd.slice(0, i), sau: nd.slice(i + 2) } : { dau: "", sau: nd };
  };
  const dongCB = (c: MucCanhBao, i: number) => (
    <div key={i} className="canh-bao-dong" onClick={() => mo(c)}>
      <span className={`cb-bt cb-${c.muc}`}>{c.muc === "THONG_TIN" ? "i" : "!"}</span>
      <div>{c.noiDung}{c.canCu && <div className="can-cu">{c.canCu}</div>}</div>
    </div>
  );
  const mucTq = (c: MucCanhBao, i: number) => {
    const t = tachTieuDe(c.noiDung);
    return (
      <button key={i} className="tq-viec" onClick={() => mo(c)}>
        <span className="bt"><BieuTuong ten={c.hoId ? "nguoi" : c.duAnId ? "danhSach" : c.saoLuu ? "saoLuu" : "vanBan"} co={20} /></span>
        <span className="nd"><b>{t.sau}</b><small>{[t.dau, c.canCu].filter(Boolean).join(" · ")}</small></span>
        <BieuTuong ten="phai" co={16} />
      </button>
    );
  };
  const cuonXuong = () => dsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="trang">
      <div className="dong-tieu-de">
        <div>
          <div className="nhan-trang">Tổng quan điều hành</div>
          <h1>Tình hình bồi thường, giải phóng mặt bằng</h1>
          <div className="mo-ta">Hiện trạng từng hồ sơ, tiến độ theo quy trình Sổ tay QĐ 1966 và các việc cần xử lý.</div>
        </div>
        <div className="phai">
          <span className="cap-nhat"><BieuTuong ten="dongHo" co={16} />Cập nhật cuối: {capNhat ? new Date(capNhat).toLocaleString("vi-VN") : "—"}</span>
          {dsDuAn.length === 0 && !dangTai && quyen("SUA_HO_SO") && <button className="nut" onClick={napMau}>Nạp dữ liệu mẫu (ẩn danh)</button>}
          {quyen("SUA_HO_SO") && <button className="nut nut-chinh nut-lon" onClick={() => setTaoMoi(true)}><BieuTuong ten="cong" co={17} /> Dự án mới</button>}
        </div>
      </div>

      <NhacGiayPhep homNay={homNayIso()} />
      {dangTinh && <TienDoTinhNen />}
      <TheBatDau taoDuAn={() => setTaoMoi(true)} />
      <TheQd64 />
      <TheNq28 />
      <section className="the tq-tinh-trang" aria-label="Tình trạng chung">
        <div className="tq-tt-dau">
          <span className="bt"><BieuTuong ten="baoCao" co={30} /></span>
          <div>
            <h2>Tình trạng chung</h2>
            <p>
              Đang theo dõi <button className="lien-ket" onClick={() => di({ ten: "du-an" })}><b>{dsDuAn.length} dự án</b></button> với <button className="lien-ket" onClick={() => di({ ten: "ds-ho" })}><b>{soHo} hồ sơ</b></button>, giá trị bồi thường, hỗ trợ tạm tính <b>{tien(tongTien)} đ</b>.
              {dem.VUONG_MAC > 0 && <> Có <button className="lien-ket" onClick={() => di({ ten: "ds-ho", trangThai: "VUONG_MAC" })}><b>{dem.VUONG_MAC} hồ sơ vướng mắc</b></button>.</>}
            </p>
            <p className="mo">{cao.length > 0 ? `Có ${cao.length} việc cần xử lý ngay; ${theoDoi.length} việc cần theo dõi.` : `Không có việc quá hạn; ${theoDoi.length} việc cần theo dõi.`}</p>
          </div>
        </div>
        <div className="tq-hai">
          <div className="tq-panel vang">
            <div className="tq-panel-dau"><span className="tron">!</span><h3>Việc cần theo dõi</h3><span className="dem">({theoDoi.length})</span>{theoDoi.length > 3 && <button className="nut nut-chu nut-nho day-phai" onClick={cuonXuong}>Xem tất cả</button>}</div>
            <div className="tq-panel-than">
              {theoDoi.slice(0, 3).map(mucTq)}
              {theoDoi.length === 0 && <div className="tq-trong"><BieuTuong ten="hopThu" co={40} /><span>Không có việc sắp đến hạn.</span></div>}
            </div>
          </div>
          <div className={`tq-panel ${cao.length ? "do" : "on"}`}>
            <div className="tq-panel-dau"><BieuTuong ten={cao.length ? "canhBao" : "pheDuyet"} co={22} /><h3>Việc cần xử lý ngay</h3><span className="dem">({cao.length})</span>{cao.length > 3 && <button className="nut nut-chu nut-nho day-phai" onClick={cuonXuong}>Xem tất cả</button>}</div>
            <div className="tq-panel-than">
              {cao.slice(0, 3).map(mucTq)}
              {cao.length === 0 && <div className="tq-trong"><BieuTuong ten="pheDuyet" co={40} /><span>Không có việc quá hạn,<br />vướng mắc cần xử lý ngay.</span></div>}
            </div>
          </div>
        </div>
      </section>

      <div className="tq-muc-dau">
        <span className="bt"><BieuTuong ten="bieuDo" co={20} /></span>
        <div><h2>Chỉ số điều hành</h2><div className="mo">Các chỉ số tổng quan về tình hình thực hiện bồi thường, giải phóng mặt bằng trên địa bàn tỉnh. Bấm vào chỉ số để xem danh sách hồ sơ.</div></div>
      </div>
      <div className="luoi" style={{ marginBottom: 16, gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))" }}>
        <TheKpi bt="thua" nhan="Mặt bằng đã bàn giao (m²)" gt={Math.round(cong((x) => x.tk.dtDaBanGiao))} ms={Math.round(cong((x) => x.tk.dtThuHoi))} tong="xanh" phu="Diện tích đã bàn giao / diện tích thu hồi" bam={() => di({ ten: "ds-ho", trangThai: "HOAN_THANH" })} />
        <TheKpi bt="nguoi" nhan="Hộ đã hoàn thành GPMB" gt={dem.HOAN_THANH} ms={soHo} tong="xanh" phu={`Đã bàn giao mặt bằng · ${dem.CHO_BAN_GIAO} hộ đã chi trả, chờ bàn giao`} bam={() => di({ ten: "ds-ho", trangThai: "HOAN_THANH" })} />
        <TheKpi bt="hoSo" nhan="Hồ sơ đang xử lý" gt={dem.DANG_XU_LY} ms={soHo} tong="vang" phu="Từ lập phương án đến chi trả" bam={() => di({ ten: "ds-ho", trangThai: "DANG_XU_LY" })} />
        <TheKpi bt="canhBao" nhan="Vướng mắc cần ưu tiên" gt={dem.VUONG_MAC} ms={soHo} tong="do" phu="Ghi vướng mắc, thiếu căn cứ, quá hạn" bam={() => di({ ten: "ds-ho", trangThai: "VUONG_MAC" })} />
        <TheKpi bt="thua" nhan="Thửa đất đã kiểm đếm" gt={cong((x) => x.tk.soThuaDaKiemDem)} ms={cong((x) => x.tk.soThua)} tong="duong" phu={`Giá trị tạm tính: ${tien(tongTien)} đ`} bam={() => di({ ten: "ds-ho", chang: "4" })} />
      </div>

      <div className="the tq-quy-trinh">
        <div className="tq-qt-dau"><span className="bt"><BieuTuong ten="phuongAn" co={18} /></span><h2>Quy trình bồi thường, GPMB</h2><span className="mo chu-nho">Số hộ đã hoàn thành từng chặng · bấm để xem danh sách</span></div>
        <div className="tq-chang">
          {chang.map((c, i) => {
            const pt = soHo ? Math.round((c.soHo / soHo) * 100) : 0;
            return (
              <button key={c.buoc} className="tq-chang-muc" onClick={() => di({ ten: "ds-ho", chang: c.buoc })} title={`Xem các hộ đã qua chặng ${c.ten}`}>
                <div className="tq-chang-dong">
                  <span className="so">{i + 1}</span>
                  <span className="bt"><BieuTuong ten={["hoSo", "kiemDem", "phuongAn", "pheDuyet", "chiTra", "banGiao"][i]!} co={20} /></span>
                  <span className="nd"><b>{c.ten}</b><small>{c.soHo} / {soHo} hộ</small></span>
                  {i < chang.length - 1 && <span className="mui"><BieuTuong ten="phai" co={16} /></span>}
                </div>
                <div className="tq-kpi-thanh"><div className="thanh"><span style={{ width: `${pt}%` }} /></div><span>{pt}%</span></div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="luoi luoi-2" style={{ marginBottom: 20 }} ref={dsRef}>
        <div className="the the-cb do">
          <div className="the-dau"><h3><BieuTuong ten="canhBao" co={16} /> Cần xử lý ngay</h3><span className="dem-cb">{cao.length}</span></div>
          <div className="bang-cuon" style={{ maxHeight: 330 }}>{cao.map(dongCB)}{cao.length === 0 && <div className="trong">Không có việc quá hạn, vướng mắc cần xử lý ngay.</div>}</div>
        </div>
        <div className="the the-cb vang">
          <div className="the-dau"><h3><BieuTuong ten="dongHo" co={16} /> Cần theo dõi</h3><span className="dem-cb">{theoDoi.length}</span></div>
          <div className="bang-cuon" style={{ maxHeight: 330 }}>{theoDoi.map(dongCB)}{theoDoi.length === 0 && <div className="trong">Không có việc sắp đến hạn.</div>}</div>
        </div>
      </div>

      <div className="luoi" style={{ gridTemplateColumns: "360px minmax(0,1fr)" }}>
        <div className="luoi" style={{ alignContent: "start" }}>
          <div className="the">
            <div className="the-dau"><h3>Hiện trạng hồ sơ</h3><span className="mo chu-nho">{soHo} hộ · bấm để xem</span></div>
            <div className="the-than"><PhanBoTrangThai dem={dem} tong={soHo} chon={(t) => di({ ten: "ds-ho", trangThai: t })} /></div>
          </div>
          <div className="the">
            <div className="the-dau"><h3>Tiến độ chung</h3></div>
            <div className="the-than"><VongTienDo tyLe={tienDo} nhan="Số bước đã xong / tổng số bước của mọi hộ" /></div>
          </div>
          <TheVuongMac />
        </div>

        <div className="the" style={{ alignSelf: "start" }}>
          <div className="the-dau"><h2>Dự án</h2><span className="mo chu-nho">{dsDuAn.length}</span><div className="phai"><button className="nut nut-nho" onClick={() => di({ ten: "du-an" })}>Mở danh sách dự án</button></div></div>
          <div className="the-than luoi" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))" }}>
            {duLieu.length === 0 && <div className="trong">{dangTai ? "Đang tải…" : dangTinh ? "Đang tính số liệu các dự án…" : "Chưa có dự án. Tạo dự án mới hoặc nạp dữ liệu mẫu để xem thử."}</div>}
            {duLieu.map(({ d, tk, tong, cb }) => (
              <div key={d.id} className="the the-du-an" data-du-an-id={d.id} onClick={() => di({ ten: "du-an", duAnId: d.id })}>
                <div className="bang-dk-dau">
                  <h3 className="gian">{d.ten}</h3>
                  {cb.some((c) => c.muc === "CAO") && <span className="nhan nhan-do">{cb.filter((c) => c.muc === "CAO").length} cảnh báo</span>}
                </div>
                <div className="dong"><span>{d.xa} · {tk.soHo} hộ · {tk.soThua} thửa</span><b style={{ color: "var(--chu)" }}>{tien(tong)} đ</b></div>
                <PhanBoTrangThaiGon dem={tk.theoTrangThai} tong={tk.soHo} />
                <div className="dong"><span>Tiến độ chung {Math.round(tk.tienDoChung * 100)}%</span><span>TB thu hồi: {ngayVN(d.ngayThongBao) || "—"}</span></div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {taoMoi && <HopTaoDuAn dong={() => setTaoMoi(false)} />}
    </div>
  );
}

export function PhanBoTrangThaiGon({ dem, tong }: { dem: Record<TrangThaiGpmb, number>; tong: number }) {
  return (
    <div className="thanh-xep" style={{ height: 8, margin: "10px 0 6px" }} title={THU_TU_TRANG_THAI.map((t) => `${TT_GPMB[t].ten}: ${dem[t]}`).join(" · ")}>
      {tong === 0 && <span style={{ flex: 1, background: "var(--xam-nen)" }} />}
      {THU_TU_TRANG_THAI.filter((t) => dem[t] > 0).map((t) => <span key={t} style={{ flex: dem[t], background: TT_GPMB[t].mau }} />)}
    </div>
  );
}

export function HopTaoDuAn({ dong, duAn }: { dong: () => void; duAn?: DuAn }) {
  const { luuDuAn, di, kho } = useUngDung();
  const [d, setD] = useState<DuAn>(
    duAn ?? {
      id: taoId(), ten: "", xa: "", chuDauTu: "", canCuThuHoi: "", ngayThongBao: "", boChinhSach: GOI_MOI_NHAT,
      giaGao: null, hanMucNN: null, heSoGiaDat: null, banDo: null, taoLuc: new Date().toISOString(),
    },
  );
  const { hopLe, heSoKhac1, thieuLyDoLamTron } = kiemTraDuAn(d);
  // K-9: dự án mới nhận bộ lựa chọn mặc định của đơn vị
  useEffect(() => {
    if (duAn) return;
    void docLuaChonDonVi(kho).then((l) => l && setD((x) => (x.luaChonMacDinh ? x : { ...x, luaChonMacDinh: l })));
  }, [duAn, kho]);
  return (
    <HopThoai
      tieuDe={duAn ? "Thông tin dự án" : "Dự án mới"}
      dong={dong}
      rong={760}
      chan={
        <>
          <button className="nut" onClick={dong}>Hủy</button>
          <button className="nut nut-chinh" disabled={!hopLe || (!!heSoKhac1 && !d.heSoGiaDat?.vanBan) || thieuLyDoLamTron} onClick={async () => { if (!(await luuDuAn(d))) return; dong(); if (!duAn) di({ ten: "du-an", duAnId: d.id, tab: "thong-tin" }); }}>Lưu</button>
        </>
      }
    >
      {duAn ? <FormDuAn d={d} setD={setD} /> : (
        // N-09 (docs/24): dự án mới chỉ cần thông tin chung (bắt buộc Tên, Xã); định mức, cách tính điền sau
        <>
          <div className="thong-bao thong-bao-xanh chu-nho">Chỉ bắt buộc <b>Tên dự án</b> và <b>Xã, phường</b>. Các mục khác có thể điền sau ở thẻ <b>Thông tin dự án</b>.</div>
          <FormDuAn d={d} setD={setD} phan="chung" />
          <details className="muc-gon mt-8" data-du-an-moi-them>
            <summary>Định mức, cách tính của dự án (điền sau cũng được)</summary>
            <FormDuAn d={d} setD={setD} phan="dinhMuc" />
            <FormDuAn d={d} setD={setD} phan="tinhToan" />
          </details>
        </>
      )}
    </HopThoai>
  );
}

export function kiemTraDuAn(d: DuAn) {
  const hopLe = !!(d.ten.trim() && d.xa);
  const heSoKhac1 = !!(d.heSoGiaDat && d.heSoGiaDat.heSo && d.heSoGiaDat.heSo !== "1");
  const thieuLyDoLamTron = !!d.lamTron && !d.lamTron.lyDo.trim();
  return { hopLe, heSoKhac1, thieuLyDoLamTron, luuDuoc: hopLe && (!heSoKhac1 || !!d.heSoGiaDat?.vanBan) && !thieuLyDoLamTron };
}

/** Các trường thông tin dự án (dùng trong hộp "Dự án mới" và thẻ Thông tin dự án ở không gian Hồ sơ). */
/** `phan`: chỉ hiện một nhóm trường (trang Thông tin dự án chia mục thu gọn); không truyền = đủ các trường (hộp "Dự án mới"). */
export type PhanFormDuAn = "chung" | "dinhMuc" | "tinhToan";
export function FormDuAn({ d, setD, phan }: { d: DuAn; setD: (d: DuAn) => void; phan?: PhanFormDuAn }) {
  const hien = (x: PhanFormDuAn) => !phan || phan === x;
  const { heSoKhac1, thieuLyDoLamTron } = kiemTraDuAn(d);
  const cs = BO_CHINH_SACH[d.boChinhSach] ?? BO_CHINH_SACH[GOI_MOI_NHAT];
  const phuong = laPhuong(d.xa);
  const dieu7 = cs ? hanMucDieu7TheoNhom(cs, d.xa) : null;
  const nho100 = (v: string) => (Number(v) < 100 ? "Nhỏ hơn 100 m² — kiểm tra đơn vị (m², không phải ha) và cách ghi số" : null);
  const datNNL = (k: "hangNam" | "lauNam" | "rung" | "canCu", v: string) => {
    const c = { canCu: "", ...d.hanMucNNLoai, [k]: k === "canCu" ? v : v || undefined };
    setD({ ...d, hanMucNNLoai: !c.hangNam && !c.lauNam && !c.rung && !c.canCu.trim() ? undefined : c });
  };
  const vt = d.hanMucDatO?.viTri;
  const vtHien: ViTriHanMuc | undefined = phuong && vt === "DUONG_XA" ? "CON_LAI" : vt;
  const hmO = (() => {
    if (!vtHien || !cs?.hanMucPl1) return null;
    const a = hanMucDatOPl1(cs, { loai: "CONG_NHAN", ngaySuDung: "1980-01-01", xa: d.xa, viTri: vtHien });
    const b = hanMucDatOPl1(cs, { loai: "CONG_NHAN", ngaySuDung: "1990-01-01", xa: d.xa, viTri: vtHien });
    const g = hanMucDatOPl1(cs, { loai: "GIAO", ngaySuDung: "2000-01-01", xa: d.xa, viTri: vtHien });
    return a && b && g ? { cn1980: a.m2, mt1980: a.moTa, cn1993: b.m2, mt1993: b.moTa, giao: g.m2, mtGiao: g.moTa } : null;
  })();
  return (
      <div className="luoi luoi-2">
        {hien("chung") && (<>
        <O nhan="Tên dự án *" className="ca-hang"><input value={d.ten} onChange={(e) => setD({ ...d, ten: e.target.value })} /></O>
        <O nhan="Loại dự án" goiY="Dùng cho biểu tượng, lọc danh sách">
          <Chon value={d.loaiDuAn ?? ""} onChange={(e) => setD({ ...d, loaiDuAn: (e.target.value || undefined) as DuAn["loaiDuAn"] })}>
            <option value="">— Chọn —</option>
            {(Object.keys(TEN_LOAI_DU_AN) as (keyof typeof TEN_LOAI_DU_AN)[]).map((k) => <option key={k} value={k}>{TEN_LOAI_DU_AN[k]}</option>)}
          </Chon>
        </O>
        <O nhan="Trạng thái dự án">
          <Chon value={d.trangThaiDuAn ?? "DANG_TRIEN_KHAI"} onChange={(e) => setD({ ...d, trangThaiDuAn: e.target.value as NonNullable<DuAn["trangThaiDuAn"]> })}>
            {(Object.keys(TEN_TRANG_THAI_DU_AN) as (keyof typeof TEN_TRANG_THAI_DU_AN)[]).map((k) => <option key={k} value={k}>{TEN_TRANG_THAI_DU_AN[k]}</option>)}
          </Chon>
        </O>
        <O nhan="Xã, phường *" goiY="Danh mục 75 xã, phường theo NQ 152/2025">
          <Chon value={d.xa} onChange={(e) => setD({ ...d, xa: e.target.value })}>
            <option value="">— Chọn —</option>
            {DANH_MUC_XA.map((x) => <option key={x}>{x}</option>)}
          </Chon>
        </O>
        <O nhan="Chủ đầu tư"><input value={d.chuDauTu} onChange={(e) => setD({ ...d, chuDauTu: e.target.value })} /></O>
        <O nhan="Căn cứ thu hồi (thông báo, kế hoạch)"><input value={d.canCuThuHoi} onChange={(e) => setD({ ...d, canCuThuHoi: e.target.value })} /></O>
        <O nhan="Ngày thông báo thu hồi đất" goiY="Dùng xác định mốc hỗ trợ nhà, công trình (QĐ 14/2026)"><ONgay value={d.ngayThongBao} onChange={(e) => setD({ ...d, ngayThongBao: e.target.value })} />
          <label className="chu-nho" title="Khoản 3 Điều 28 NĐ 102/2024 (NĐ 49/2026 bổ sung): thông báo cũ hết hiệu lực, ban hành lại thông báo — QĐ thu hồi theo thông báo ban hành lại không phải chờ 60/120 ngày"><input type="checkbox" aria-label="Thông báo ban hành lại" checked={!!d.thongBaoBanHanhLai} onChange={(e) => setD({ ...d, thongBaoBanHanhLai: e.target.checked || undefined })} /> Thông báo ban hành lại (thông báo cũ hết hiệu lực)</label></O>
        </>)}
        {hien("dinhMuc") && (<>
        <O nhan="Giá gạo tẻ trung bình (đ/kg)" goiY="Theo văn bản của Sở Tài chính (TL-26)">
          <OSo canhBao={(v) => (Number(v) < 1000 ? "Nhỏ hơn 1.000 đ/kg — kiểm tra cách ghi số" : null)} value={d.giaGao?.dongKg ?? ""} onChange={(v) => setD({ ...d, giaGao: v ? { dongKg: v, nguon: d.giaGao?.nguon ?? "" } : null })} />
        </O>
        <O nhan="Văn bản giá gạo"><input value={d.giaGao?.nguon ?? ""} disabled={!d.giaGao} onChange={(e) => setD({ ...d, giaGao: { dongKg: d.giaGao!.dongKg, nguon: e.target.value } })} /></O>
        {/* 1.3.5 (QD-46): hạn mức đất nông nghiệp theo nhóm loại đất (khoản 1 Điều 7 Phụ lục I QĐ 106/2025) */}
        <div className="ca-hang" data-han-muc-nn>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <b className="chu-nho">Hạn mức đất nông nghiệp theo loại đất (m²)</b>
            <button className="nut nut-nho" disabled={!d.xa || !dieu7} title={d.xa ? "Điền mức khoản 1 Điều 7 Phụ lục I QĐ 106/2025 theo xã/phường của dự án — sửa được" : "Chọn xã, phường trước"} onClick={() => dieu7 && setD({ ...d, hanMucNNLoai: { hangNam: dieu7.m2.HANG_NAM, lauNam: dieu7.m2.LAU_NAM, rung: dieu7.m2.RUNG, canCu: dieu7.canCu } })}>Điền theo Điều 7 Phụ lục I ({phuong ? "phường" : "xã"})</button>
          </div>
          <div className="goi-y">Thửa đất áp theo nhóm loại đất của thửa: hỗ trợ chuyển đổi nghề, bồi thường đất không có giấy tờ (Điều 12 NĐ 88), đất nông lâm trường, chênh lệch giá đất. Hỗ trợ chuyển đổi nghề dẫn hạn mức giao đất nông nghiệp theo Điều 176 Luật Đất đai (khoản 3 Điều 22 NĐ 88) — đối chiếu, sửa mức và căn cứ nếu áp dụng khác.</div>
        </div>
        <O nhan="a) Đất trồng cây hằng năm, nuôi trồng thủy sản"><OSo aria-label="Hạn mức đất NN cây hằng năm, NTS" canhBao={nho100} value={d.hanMucNNLoai?.hangNam ?? ""} onChange={(v) => datNNL("hangNam", v)} /></O>
        <O nhan="b) Đất trồng cây lâu năm"><OSo aria-label="Hạn mức đất NN cây lâu năm" canhBao={nho100} value={d.hanMucNNLoai?.lauNam ?? ""} onChange={(v) => datNNL("lauNam", v)} /></O>
        <O nhan="c) Đất rừng sản xuất là rừng trồng; đất rừng phòng hộ (mỗi loại)"><OSo aria-label="Hạn mức đất NN rừng" canhBao={nho100} value={d.hanMucNNLoai?.rung ?? ""} onChange={(v) => datNNL("rung", v)} /></O>
        <O nhan="Căn cứ hạn mức theo loại đất"><input aria-label="Căn cứ hạn mức đất NN theo loại" value={d.hanMucNNLoai?.canCu ?? ""} disabled={!d.hanMucNNLoai} onChange={(e) => datNNL("canCu", e.target.value)} /></O>
        <O nhan="Loại đất NN khác / hạn mức chung (m²)" goiY="Dùng cho loại đất không thuộc a, b, c (vd. rừng đặc dụng, đất NN khác) hoặc khi ô a, b, c để trống">
          <OSo aria-label="Hạn mức đất NN chung" canhBao={nho100} value={d.hanMucNN?.m2 ?? ""} onChange={(v) => setD({ ...d, hanMucNN: v ? { m2: v, canCu: d.hanMucNN?.canCu ?? "" } : null })} />
        </O>
        <O nhan="Căn cứ hạn mức chung"><input value={d.hanMucNN?.canCu ?? ""} disabled={!d.hanMucNN} onChange={(e) => setD({ ...d, hanMucNN: { m2: d.hanMucNN!.m2, canCu: e.target.value } })} /></O>
        {/* 1.3.5 (QD-46): hạn mức đất ở theo vị trí — Điều 3, 4 (công nhận), Điều 5, 6 (giao) Phụ lục I QĐ 106/2025 */}
        <O nhan="Vị trí đất ở để tính hạn mức (Phụ lục I QĐ 106/2025)" className="ca-hang" goiY={`Một lựa chọn cho cả dự án; thửa chọn vị trí riêng ở chi tiết thửa thì theo thửa. Tại ${phuong ? "phường" : "xã"}.`}>
          <Chon aria-label="Vị trí hạn mức đất ở của dự án" value={vtHien ?? ""} onChange={(e) => setD({ ...d, hanMucDatO: { congNhan: d.hanMucDatO?.congNhan ?? "", giao: d.hanMucDatO?.giao ?? "", canCu: d.hanMucDatO?.canCu ?? "", viTri: (e.target.value || undefined) as ViTriHanMuc | undefined } })}>
            <option value="">Tự nhập số hạn mức (không theo Phụ lục I)</option>
            {(phuong ? (["TRUNG_TAM", "CON_LAI"] as const) : (["TRUNG_TAM", "DUONG_XA", "CON_LAI"] as const)).map((v) => <option key={v} value={v}>{TEN_VI_TRI_HAN_MUC[phuong ? "PHUONG" : "XA"][v]}</option>)}
          </Chon>
        </O>
        {vtHien && (
          <div className="ca-hang thong-bao thong-bao-xanh chu-nho" data-han-muc-dat-o style={{ marginBottom: 0 }}>
            {hmO ? (
              <>
                <div><b>Hạn mức công nhận đất ở</b> (khoản 5 Điều 141 LĐĐ): sử dụng trước 18/12/1980 — <b>{hmO.cn1980} m²</b> ({hmO.mt1980}); từ 18/12/1980 đến trước 15/10/1993 — <b>{hmO.cn1993} m²</b> ({hmO.mt1993}).</div>
                <div><b>Hạn mức giao đất ở</b> (khoản 2 Điều {phuong ? "196" : "195"} LĐĐ): <b>{hmO.giao} m²</b> ({hmO.mtGiao}) — không áp dụng với giao đất qua đấu giá, giao đất ở tái định cư, dự án nhà ở theo quy hoạch chi tiết, thửa nhỏ hẹp xen kẹt ({phuong ? "khoản 2 Điều 6" : "khoản 3 Điều 5"} Phụ lục I).</div>
                <div className="mo">Mỗi thửa lấy mức theo thời điểm sử dụng ổn định ghi ở chi tiết thửa (Thửa đất → bồi thường đất không có giấy tờ).</div>
              </>
            ) : "Bộ chính sách của dự án chưa có Phụ lục I — chọn \"Tự nhập số hạn mức\"."}
          </div>
        )}
        {!vtHien && (
          <>
            <O nhan="Hạn mức công nhận đất ở (m²)" goiY="k5 Đ141 LĐĐ — dùng cho đất có nhà ở không có giấy tờ trước 15/10/1993 (Điều 8, 9 NĐ 88)">
              <OSo aria-label="Hạn mức công nhận đất ở" value={d.hanMucDatO?.congNhan ?? ""} onChange={(v) => setD({ ...d, hanMucDatO: { ...d.hanMucDatO, congNhan: v, giao: d.hanMucDatO?.giao ?? "", canCu: d.hanMucDatO?.canCu ?? "" } })} />
            </O>
            <O nhan="Hạn mức giao đất ở (m²)" goiY="k2 Đ195, k2 Đ196 LĐĐ — dùng cho giai đoạn 15/10/1993 đến trước 01/7/2014">
              <OSo aria-label="Hạn mức giao đất ở" value={d.hanMucDatO?.giao ?? ""} onChange={(v) => setD({ ...d, hanMucDatO: { ...d.hanMucDatO, congNhan: d.hanMucDatO?.congNhan ?? "", giao: v, canCu: d.hanMucDatO?.canCu ?? "" } })} />
            </O>
            <O nhan="Căn cứ hạn mức đất ở (QĐ của UBND tỉnh)"><input aria-label="Căn cứ hạn mức đất ở" value={d.hanMucDatO?.canCu ?? ""} disabled={!d.hanMucDatO} onChange={(e) => setD({ ...d, hanMucDatO: { ...d.hanMucDatO!, canCu: e.target.value } })} /></O>
          </>
        )}
        </>)}
        {hien("tinhToan") && (<>
        <O nhan="Hệ số điều chỉnh giá đất" goiY="Mặc định 1. Khác 1 phải ghi văn bản (QD-02)">
          <OSo className="o-so" value={d.heSoGiaDat?.heSo ?? "1"} onChange={(v) => setD({ ...d, heSoGiaDat: { heSo: v, vanBan: d.heSoGiaDat?.vanBan ?? "" } })} />
        </O>
        <O nhan="Làm tròn tổng tiền từng hộ" goiY="Mặc định QD-03: làm tròn lên đến 1.000 đ (VM-36)">
          <Chon value={d.lamTron?.cach ?? ""} onChange={(e) => setD({ ...d, lamTron: e.target.value ? { cach: e.target.value as NonNullable<DuAn["lamTron"]>["cach"], lyDo: d.lamTron?.lyDo ?? "" } : undefined })}>
            <option value="">Theo bộ chính sách (làm tròn lên đến 1.000 đ)</option>
            {(Object.keys(TEN_CACH_LAM_TRON) as (keyof typeof TEN_CACH_LAM_TRON)[]).map((k) => <option key={k} value={k}>{TEN_CACH_LAM_TRON[k]}{k === "KHONG" ? "" : " đến 1.000 đ"}</option>)}
          </Chon>
        </O>
        <O nhan="Lý do, căn cứ cách làm tròn"><input className={thieuLyDoLamTron ? "loi-nhap" : ""} value={d.lamTron?.lyDo ?? ""} disabled={!d.lamTron} onChange={(e) => setD({ ...d, lamTron: { cach: d.lamTron!.cach, lyDo: e.target.value } })} /></O>
        <O nhan="Văn bản quyết định hệ số"><input className={heSoKhac1 && !d.heSoGiaDat?.vanBan ? "loi-nhap" : ""} value={d.heSoGiaDat?.vanBan ?? ""} onChange={(e) => setD({ ...d, heSoGiaDat: { heSo: d.heSoGiaDat?.heSo ?? "1", vanBan: e.target.value } })} /></O>
      <details className="mt-8" open={!!d.luaChonMacDinh}>
        <summary className="chu-nho"><b>Lựa chọn mặc định của dự án (K-9)</b> — hộ chưa chọn riêng thì tính theo lựa chọn này</summary>
        <BangLuaChonMacDinh gt={d.luaChonMacDinh} doi={(l) => setD({ ...d, luaChonMacDinh: l })} />
        <NutApBoDonVi ap={(l) => setD({ ...d, luaChonMacDinh: l })} />
      </details>
        </>)}
      </div>
  );
}

/** K-9: áp bộ lựa chọn mặc định của đơn vị cho dự án (dự án tạo trước 1.3.7 hoặc khi đơn vị đổi bộ). */
function NutApBoDonVi({ ap }: { ap: (l: NonNullable<DuAn["luaChonMacDinh"]>) => void }) {
  const { kho, bao } = useUngDung();
  return (
    <button className="nut nut-nho mt-6" type="button" onClick={async () => {
      const l = await docLuaChonDonVi(kho);
      if (!l) return bao("Đơn vị chưa đặt bộ lựa chọn mặc định (Cài đặt chung → Lựa chọn mặc định)", "loi");
      ap(l);
      bao("Đã áp bộ lựa chọn của đơn vị — bấm Lưu để ghi vào dự án");
    }}>Áp bộ lựa chọn của đơn vị</button>
  );
}
