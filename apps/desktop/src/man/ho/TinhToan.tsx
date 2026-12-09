import { Fragment, useState } from "react";
import { tenDayDu } from "../../van-ban/loai-dat";
import { hienSo } from "../../so";
import { D } from "@gpmb/core";
import type Decimal from "decimal.js";
import type { DuAn, Ho } from "../../mo-hinh";
import type { DongKetQua, KetQuaHo } from "../../tinh-ho";
import { GiaiTrinh, NhanDong, lopDong, tien } from "../../thanh-phan/chung";
import { xuatExcelHo } from "../../xuat-excel";
import { useMauExcel } from "../../thanh-phan/MauExcel";
import { taiLieuBangTinh } from "../../van-ban/bang-tinh-ho";
import { inTaiLieu, taoDocx } from "../../van-ban/tai-lieu-don-gian";
import { taiLieuPhieuTraCuu } from "../../van-ban/phieu-tra-cuu";
import { donViSuDung } from "../../don-vi";
import { taoPdfTaiLieu } from "../../van-ban/pdf-tai-lieu";
import { napPhong, taoPdfChu } from "../../van-ban/pdf-chu";
import { taiXuong } from "../../tai-xuong";
import { tenTep } from "../../ten-tep";
import { useUngDung } from "../../ung-dung";
import { chuoiCanCu, laCanCuNoiBo } from "../../ma-noi-bo";

const KHOA_MO_GT = "gpmb-mo-giai-trinh";

export function TabTinhToan({ h, duAn, kq }: { h: Ho; duAn: DuAn; kq: KetQuaHo }) {
  const docMauExcel = useMauExcel();
  const { bao, dsDonVi } = useUngDung();
  // 1.0.3: khung giải trình thu gọn được — màn hẹp (laptop 1366) bảng tính dùng hết chiều ngang; bấm dòng thì mở
  const [moGt, setMoGt] = useState(() => {
    try {
      const v = localStorage.getItem(KHOA_MO_GT);
      return v === null ? window.innerWidth >= 1600 : v === "1";
    } catch {
      return true;
    }
  });
  const datMoGt = (v: boolean) => {
    setMoGt(v);
    try {
      localStorage.setItem(KHOA_MO_GT, v ? "1" : "0");
    } catch {
      /* bỏ qua */
    }
  };
  const [chon, setChon] = useState<DongKetQua | null>(kq.tatCa.find((x) => x.dong.trangThai !== "TAM_TINH") ?? kq.tatCa[0] ?? null);
  const chonHienTai = chon && kq.tatCa.find((x) => x.dong.noiDung === chon.dong.noiDung && x.taiSanId === chon.taiSanId && x.thuaId === chon.thuaId);
  const cong = (ds: DongKetQua[]) => ds.reduce((s, x) => (x.dong.trangThai === "TAM_TINH" && x.dong.thanhTien ? s.plus(x.dong.thanhTien) : s), D(0) as Decimal);
  const tenThua = (id?: string) => {
    const t = h.thua.find((x) => x.id === id);
    return t ? `Thửa ${t.soThua}, tờ ${t.soTo} (${tenDayDu(t.loaiDat)}, ${hienSo(t.dienTichThuHoi)} m²)` : "Chung cho hộ";
  };
  const phanA = kq.nhom.filter((n) => n.ma.startsWith("A"));
  const phanB = kq.nhom.filter((n) => n.ma.startsWith("B"));
  let stt = 0;
  const veNhom = (ds: typeof kq.nhom, chu: string, ten: string) => (
    <>
      <tr className="nhom"><td>{chu}</td><td colSpan={2}>{ten}</td><td className="so">{tien(cong(ds.flatMap((n) => n.dong)))}</td><td colSpan={2} /></tr>
      {ds.map((n) => {
        const theoThua = [...new Set(n.dong.map((x) => x.thuaId))];
        return (
          <Fragment key={n.ma}>
            <tr className="nhom-con"><td>{n.ma.split(".")[1]}</td><td colSpan={2}>{n.ten}</td><td className="so">{tien(cong(n.dong))}</td><td colSpan={2} /></tr>
            {theoThua.map((tid) => (
              <Fragment key={tid ?? "chung"}>
                {theoThua.length > 1 || tid ? <tr><td /><td colSpan={5} className="chu-nho mo" style={{ paddingTop: 8 }}>{tenThua(tid)}</td></tr> : null}
                {n.dong.filter((x) => x.thuaId === tid).map((x, j) => {
                  stt++;
                  const ts = Object.entries(x.dong.thamSo).slice(0, 2).map(([k, v]) => `${k}: ${v}`).join(" · ");
                  return (
                    <tr key={j} data-phim-chon className={`co-the-chon ${lopDong(x.dong)} ${chonHienTai === x ? "dang-chon" : ""}`} onClick={() => { setChon(x); if (!moGt) datMoGt(true); }}>
                      <td className="mo">{stt}</td>
                      <td>{x.dong.noiDung}</td>
                      <td className="chu-nho mo" style={{ maxWidth: 360 }}>{ts || x.dong.canhBao[0]}</td>
                      <td className="so">{tien(x.dong.thanhTien)}</td>
                      <td className="can-cu">{chuoiCanCu(x.dong.canCu.filter((c) => !laCanCuNoiBo(c)).slice(0, 2), " – ")}</td>
                      <td><NhanDong d={x.dong} /></td>
                    </tr>
                  );
                })}
              </Fragment>
            ))}
          </Fragment>
        );
      })}
    </>
  );

  return (
    <div className="luoi" style={{ gridTemplateColumns: moGt ? "minmax(0,1fr) 400px" : "minmax(0,1fr)" }}>
      <div className="the">
        <div className="the-dau">
          <h2>Bảng tính chi tiết</h2>
          <span className="nhom-nut chu-nho">
            <span className="nhan nhan-xanh" title="Đã tính đủ theo căn cứ — được cộng vào tổng; số chính thức theo phương án được phê duyệt">Tạm tính</span><span className="nhan nhan-vang" title="Thiếu thông tin hoặc vượt ngưỡng (vd. mật độ cây, khấu hao) — mở dòng, nhập/xác nhận; chưa cộng vào tổng, chặn chốt phương án">Cần xác nhận</span><span className="nhan nhan-do" title="Phần mềm không có căn cứ để tính — nhập kèm căn cứ (số văn bản) hoặc xử lý ngoài phần mềm; chưa cộng vào tổng">Thiếu căn cứ</span><span className="nhan nhan-tim" title="Cán bộ đã chọn một cách xử lý (kèm lý do) — kiểm tra thống nhất giữa các hộ ở Soát phương án">Có lựa chọn</span>
          </span>
          <div className="phai">
            {!moGt && <button className="nut nut-nho" title="Mở khung giải trình bên phải (hoặc bấm một dòng)" onClick={() => datMoGt(true)}>Giải trình ‹</button>}
            {/* N-06 (docs/24): hai nhóm — phương án chi tiết (cơ quan) và phiếu cho hộ dân */}
            <span className="nhan-nhom-nut chu-nho mo">Phương án chi tiết:</span>
            <button className="nut nut-nho" aria-label="Xuất Excel phương án chi tiết" title="Biểu Excel phương án chi tiết của hộ (theo mẫu Excel của xã nếu có)" onClick={async () => xuatExcelHo(duAn, h, kq, await docMauExcel(duAn.xa))}>Excel</button>
            <button className="nut nut-nho" title="Bảng tính chi tiết kèm giải trình từng khoản (công thức, tham số, căn cứ) — tệp Word" onClick={async () => {
              const tl = taiLieuBangTinh(duAn, h, kq);
              if (await taiXuong(taoDocx(tl), tenTep(`Bang-tinh-giai-trinh_${h.ma} ${h.ten}.docx`), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")) bao("Đã xuất Word bảng tính, giải trình");
            }} aria-label="Xuất Word (kèm giải trình)">Word</button>
            <button className="nut nut-nho" title="In bảng tính kèm giải trình; chọn máy in “Microsoft Print to PDF” để lưu PDF" aria-label="In / PDF" onClick={() => inTaiLieu(taiLieuBangTinh(duAn, h, kq))}>In</button>
            <button className="nut nut-nho" title="Tạo tệp PDF trực tiếp (không cần hộp in, máy in PDF) — chữ chọn, tìm được (phông Liberation Serif nhúng kèm)" onClick={async () => {
              try {
                const tl = taiLieuBangTinh(duAn, h, kq);
                // 1.0.6: PDF có chữ (nhúng phông Liberation Serif); không nạp được phông thì tạo PDF dạng ảnh
                const pdf = await napPhong().then((bo) => taoPdfChu(tl, bo)).catch(() => taoPdfTaiLieu(tl));
                if (await taiXuong(pdf, tenTep(`Bang-tinh-giai-trinh_${h.ma} ${h.ten}.pdf`), "application/pdf")) bao("Đã lưu PDF bảng tính, giải trình");
              } catch (e) {
                bao(`Không tạo được PDF: ${e instanceof Error ? e.message : String(e)}`);
              }
            }} aria-label="Lưu PDF">PDF</button>
            <span className="nhan-nhom-nut chu-nho mo">Phiếu cho hộ dân:</span>
            <button className="nut nut-nho" aria-label="Phiếu cho hộ dân" title="M-3: phiếu một trang cho hộ dân — thửa, các khoản tạm tính theo nhóm, căn cứ chính, tiến độ, nơi liên hệ (chỉ in, không gửi ra ngoài)" onClick={() => inTaiLieu(taiLieuPhieuTraCuu(duAn, h, kq, donViSuDung(dsDonVi)))}>In phiếu</button>
            <button className="nut nut-nho" aria-label="Phiếu (Word)" title="Phiếu thông tin cho hộ dân dạng Word (sửa được trước khi in)" onClick={async () => { if (await taiXuong(taoDocx(taiLieuPhieuTraCuu(duAn, h, kq, donViSuDung(dsDonVi))), tenTep(`Phieu-thong-tin_${h.ma} ${h.ten}.docx`), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")) bao("Đã xuất Word phiếu thông tin"); }}>Word</button>
          </div>
        </div>
        <div className="bang-cuon">
          <table className="bang">
            <thead><tr><th style={{ width: 40 }}>STT</th><th>Khoản</th><th>Tham số chính</th><th className="so">Thành tiền (đ)</th><th>Căn cứ</th><th>Trạng thái</th></tr></thead>
            <tbody>
              {phanA.length > 0 && veNhom(phanA, "A", "GIÁ TRỊ BỒI THƯỜNG")}
              {phanB.length > 0 && veNhom(phanB, "B", "GIÁ TRỊ HỖ TRỢ")}
              {kq.tatCa.length === 0 && <tr><td colSpan={6} className="trong">Chưa có khoản nào. Nhập thửa đất, kiểm đếm tài sản và chọn hỗ trợ.</td></tr>}
              <tr className="tong"><td /><td colSpan={2}>Tổng cộng (A + B) — chưa làm tròn</td><td className="so">{tien(kq.tong.tongChuaLamTron.toDecimalPlaces(0))}</td><td colSpan={2} className="chu-nho mo">{kq.tong.tongChuaLamTron.isInteger() ? "" : hienSo(kq.tong.tongChuaLamTron.toString())}</td></tr>
              <tr className="tong"><td /><td colSpan={2}>Tổng sau làm tròn — {kq.moTaLamTron}</td><td className="so">{tien(kq.tong.tongLamTron)}</td><td colSpan={2} className="chu-nho mo">Chênh lệch làm tròn: {hienSo(kq.tong.chenhLechLamTron.toDecimalPlaces(2).toString())} đ</td></tr>
              <tr><td /><td colSpan={2}>Khấu trừ nghĩa vụ tài chính</td><td className="so">{tien(kq.khauTru)}</td><td colSpan={2} /></tr>
              <tr className="tong"><td /><td colSpan={2}>Số tiền thực nhận</td><td className="so">{tien(kq.conLai)}</td><td colSpan={2}>{kq.tong.duocChot ? <span className="nhan nhan-xanh">Đủ điều kiện chốt</span> : <span className="nhan nhan-vang">Chưa chốt được</span>}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      {moGt && (
        <div className="the" style={{ alignSelf: "start", position: "sticky", top: 10 }}>
          <div className="the-dau"><h3>Giải trình khoản tính</h3><div className="phai"><button className="nut nut-chu nut-nho" title="Thu gọn để bảng tính rộng hơn" aria-label="Thu gọn giải trình" onClick={() => datMoGt(false)}>Thu gọn ›</button></div></div>
          <div className="the-than">{chonHienTai ? <GiaiTrinh d={chonHienTai.dong} /> : <div className="trong">Chọn một dòng để xem giải trình.</div>}</div>
        </div>
      )}
    </div>
  );
}
