import { useEffect, useState } from "react";
import { useUngDung } from "../ung-dung";
import { BAN_QUYEN } from "../phien-ban";
import { SU_KIEN_GIOI_HAN, demDuAnTinh, moTaGiayPhep } from "../giay-phep";
import { HopThoai, O } from "./chung";
import { loiYeuCau, taoPhieuYeuCau } from "../yeu-cau-ma";
import { PHIEN_BAN } from "../phien-ban";
import { taiXuong } from "../tai-xuong";

/** 1.0.10 — Trạng thái bản quyền sử dụng: dùng thử / đã kích hoạt; mã cài đặt; nhập mã kích hoạt; liên hệ tác giả. */
export function TheGiayPhep() {
  const { giayPhep, maCaiDat, kichHoat, quyen, dsDuAn, bao } = useUngDung();
  const [ma, setMa] = useState("");
  const [dang, setDang] = useState(false);
  const co = demDuAnTinh(dsDuAn);
  const hopLe = giayPhep.loai === "HOP_LE";
  return (
    <div className="the" data-giay-phep={giayPhep.loai}>
      <div className="the-dau"><h3>Bản quyền sử dụng</h3><span className={`nhan ${hopLe ? "nhan-xanh" : "nhan-vang"}`}>{hopLe ? "Đã kích hoạt" : "Chưa kích hoạt"}</span></div>
      <div className="the-than" style={{ display: "grid", gap: 8 }}>
        <div aria-label="Trạng thái bản quyền">{moTaGiayPhep(giayPhep)}. Đang dùng <b>{co}</b>{Number.isFinite(giayPhep.gioiHan) ? `/${giayPhep.gioiHan}` : ""} dự án <span className="mo chu-nho">(không tính dự án mẫu, dự án trong thùng rác)</span>.</div>
        {!hopLe && (
          <div className="chu-nho">
            Phần mềm chỉ dùng được khi có mã kích hoạt hợp lệ cho máy này. Gửi <b>mã cài đặt</b> dưới đây cho tác giả <b>{BAN_QUYEN.tacGia}</b> – {BAN_QUYEN.donVi}, điện thoại <b>{BAN_QUYEN.dienThoai}</b> để được cấp mã kích hoạt.
          </div>
        )}
        <div className="nhom-nut" style={{ alignItems: "center" }}>
          <span>Mã cài đặt của máy này: <b style={{ fontFamily: "monospace", fontSize: 15 }} aria-label="Mã cài đặt">{maCaiDat ?? "— (tài khoản Quản trị mở phần mềm để tạo)"}</b></span>
          {maCaiDat && <button className="nut nut-nho" onClick={() => void navigator.clipboard?.writeText(maCaiDat).then(() => bao("Đã chép mã cài đặt"), () => undefined)}>Chép</button>}
        </div>
        {quyen("CAI_DAT") ? (
          <div className="nhom-nut">
            <input aria-label="Mã kích hoạt" className="gian" placeholder="Dán mã kích hoạt (GPMB1.…)" value={ma} onChange={(e) => setMa(e.target.value)} />
            <button className="nut nut-chinh" disabled={!ma.trim() || dang} onClick={async () => {
              setDang(true);
              try {
                if (await kichHoat(ma)) {
                  setMa("");
                  bao("Đã kích hoạt phần mềm");
                }
              } finally {
                setDang(false);
              }
            }}>Kích hoạt</button>
          </div>
        ) : <div className="mo chu-nho">Tài khoản Quản trị (hoặc có quyền cài đặt) nhập mã kích hoạt.</div>}
        {(!hopLe || giayPhep.gp.hetHan) && <PhieuYeuCauMa />}
        <div className="mo chu-nho">Mã cài đặt gắn với máy này (hoặc máy chủ mạng nội bộ); không đi theo bản sao lưu. Không có mã kích hoạt hợp lệ (chưa kích hoạt, hết hạn, cấp cho máy khác) thì phần mềm bị khóa — dữ liệu vẫn giữ nguyên trên máy, sao lưu được.</div>
      </div>
    </div>
  );
}

/** Hộp mở khi thêm dự án vượt mức (sự kiện từ ung-dung luuDuAn / khôi phục sao lưu). */
export function HopGioiHanDuAn() {
  const [noiDung, setNoiDung] = useState<string | null>(null);
  useEffect(() => {
    const f = (e: Event) => setNoiDung((e as CustomEvent<string>).detail);
    window.addEventListener(SU_KIEN_GIOI_HAN, f);
    return () => window.removeEventListener(SU_KIEN_GIOI_HAN, f);
  }, []);
  if (!noiDung) return null;
  return (
    <HopThoai tieuDe="Dùng thêm dự án" rong={640} dong={() => setNoiDung(null)} chan={<button className="nut nut-chinh" onClick={() => setNoiDung(null)}>Đóng</button>}>
      <div className="thong-bao thong-bao-vang" role="alert">{noiDung}</div>
      <TheGiayPhep />
    </HopThoai>
  );
}

/** Số ngày còn lại đến hạn (YYYY-MM-DD) tính từ hôm nay; âm = đã quá hạn. */
export const soNgayConLai = (han: string, homNay: string) => Math.round((Date.parse(`${han}T00:00:00Z`) - Date.parse(`${homNay}T00:00:00Z`)) / 86400000);

/** 1.0.10 — Tổng quan: nhắc mã kích hoạt sắp hết hạn (≤ 30 ngày) hoặc đã hết hạn. */
export function NhacGiayPhep({ homNay }: { homNay: string }) {
  const { giayPhep } = useUngDung();
  if (giayPhep.loai === "HET_HAN")
    return (
      <div className="thong-bao thong-bao-do" data-nhac-giay-phep="het">
        {moTaGiayPhep(giayPhep)}. Liên hệ tác giả {BAN_QUYEN.tacGia} ({BAN_QUYEN.dienThoai}) để gia hạn.{" "}
        <button className="nut nut-chu nut-nho" onClick={() => baoGioiHanThongTin()}>Nhập mã gia hạn…</button>
      </div>
    );
  if (giayPhep.loai !== "HOP_LE" || !giayPhep.gp.hetHan) return null;
  const con = soNgayConLai(giayPhep.gp.hetHan, homNay);
  if (con > 30) return null;
  return (
    <div className="thong-bao thong-bao-vang" data-nhac-giay-phep="sap">
      Mã kích hoạt hết hạn ngày {giayPhep.gp.hetHan.split("-").reverse().join("/")} (còn {con} ngày). Liên hệ tác giả {BAN_QUYEN.tacGia} ({BAN_QUYEN.dienThoai}) để gia hạn.{" "}
      <button className="nut nut-chu nut-nho" onClick={() => baoGioiHanThongTin()}>Nhập mã gia hạn…</button>
    </div>
  );
}

const baoGioiHanThongTin = () => window.dispatchEvent(new CustomEvent(SU_KIEN_GIOI_HAN, { detail: "Gia hạn: dán mã kích hoạt mới (cùng mã cài đặt) rồi bấm Kích hoạt." }));

/**
 * 1.3.8 — Màn khóa: máy không có mã kích hoạt hợp lệ thì không vào được phần mềm (không mở, không tạo dự án nào).
 * Chỉ còn: mã cài đặt + nhập mã kích hoạt (tài khoản có quyền cài đặt), liên hệ tác giả, sao lưu dữ liệu đã có, đăng xuất.
 */
export function ManKhoa() {
  const { quyen, moSaoLuu, dangXuat, dsDuAn } = useUngDung();
  return (
    <div className="trang" data-man-khoa style={{ maxWidth: 760, margin: "40px auto", display: "grid", gap: 12 }}>
      <h1 style={{ margin: 0 }}>Phần mềm chưa được kích hoạt</h1>
      <div className="thong-bao thong-bao-vang" role="alert">
        Bản này chỉ dùng được khi máy (hoặc máy chủ mạng nội bộ) có mã kích hoạt hợp lệ. Liên hệ tác giả <b>{BAN_QUYEN.tacGia}</b> – {BAN_QUYEN.donVi},
        điện thoại <b>{BAN_QUYEN.dienThoai}</b>, gửi <b>mã cài đặt</b> dưới đây để được cấp mã kích hoạt.
        {dsDuAn.length > 0 && <> Dữ liệu đã có trên máy vẫn được giữ nguyên; sau khi kích hoạt sẽ dùng tiếp bình thường.</>}
      </div>
      <TheGiayPhep />
      <div className="nhom-nut">
        {(quyen("SAO_LUU") || quyen("KHOI_PHUC")) && <button className="nut" onClick={() => moSaoLuu(true)}>Sao lưu dữ liệu…</button>}
        <button className="nut" onClick={() => dangXuat()}>Đăng xuất</button>
      </div>
    </div>
  );
}

/** 1.3.9 — Phiếu yêu cầu cấp mã: tạo đoạn chữ kèm mã cài đặt để chép gửi tác giả (Zalo, email) hoặc lưu tệp. */
function PhieuYeuCauMa() {
  const { maCaiDat, bao, dsDonVi } = useUngDung();
  const dv = dsDonVi.find((d) => d.suDung);
  const [f, setF] = useState({ donVi: dv?.ten ?? "", nguoiLienHe: "", dienThoai: dv?.dienThoai ?? "", soDuAn: "", ghiChu: "" });
  const [mo, setMo] = useState(false);
  const so = f.soDuAn.trim() ? Number(f.soDuAn) : null;
  const y = { v: 1 as const, maCaiDat: maCaiDat ?? "", donVi: f.donVi, nguoiLienHe: f.nguoiLienHe, dienThoai: f.dienThoai, soDuAn: so, ghiChu: f.ghiChu, phienBan: PHIEN_BAN, ngay: new Date().toISOString().slice(0, 10) };
  const loi = loiYeuCau(y);
  const phieu = loi ? "" : taoPhieuYeuCau(y);
  if (!mo) return <div><button className="nut" data-mo-yeu-cau onClick={() => setMo(true)}>Tạo phiếu yêu cầu cấp mã…</button></div>;
  return (
    <div className="the" style={{ padding: 10 }} data-phieu-yeu-cau>
      <b>Phiếu yêu cầu cấp mã kích hoạt</b> <span className="mo chu-nho">— điền rồi chép gửi tác giả qua Zalo, email (kèm sẵn mã cài đặt, không phải đọc qua điện thoại)</span>
      <div className="luoi luoi-2 mt-6">
        <O nhan="Đơn vị sử dụng *"><input aria-label="Đơn vị yêu cầu" value={f.donVi} onChange={(e) => setF({ ...f, donVi: e.target.value })} /></O>
        <O nhan="Người liên hệ"><input aria-label="Người liên hệ" value={f.nguoiLienHe} onChange={(e) => setF({ ...f, nguoiLienHe: e.target.value })} /></O>
        <O nhan="Điện thoại *"><input aria-label="Điện thoại liên hệ" value={f.dienThoai} onChange={(e) => setF({ ...f, dienThoai: e.target.value })} /></O>
        <O nhan="Số dự án cần dùng" goiY="trống = không giới hạn"><input aria-label="Số dự án đề nghị" inputMode="numeric" value={f.soDuAn} onChange={(e) => setF({ ...f, soDuAn: e.target.value.replace(/\D/g, "") })} /></O>
      </div>
      <O nhan="Ghi chú"><input aria-label="Ghi chú yêu cầu" value={f.ghiChu} onChange={(e) => setF({ ...f, ghiChu: e.target.value })} /></O>
      {loi ? <div className="chu-do chu-nho mt-6">{loi}</div> : <textarea aria-label="Nội dung phiếu yêu cầu" readOnly rows={8} value={phieu} style={{ width: "100%", fontFamily: "monospace", fontSize: 12, marginTop: 6 }} />}
      <div className="nhom-nut mt-6">
        <button className="nut nut-chinh" disabled={!!loi} onClick={() => void navigator.clipboard?.writeText(phieu).then(() => bao("Đã chép phiếu yêu cầu — dán gửi tác giả"), () => bao("Không chép được — bôi đen nội dung rồi chép tay", "loi"))}>Chép phiếu</button>
        <button className="nut" disabled={!!loi} onClick={() => void taiXuong(new TextEncoder().encode(phieu), `Yeu-cau-cap-ma_${(maCaiDat ?? "").replace(/-/g, "")}.txt`, "text/plain")}>Lưu tệp (.txt)</button>
      </div>
    </div>
  );
}
