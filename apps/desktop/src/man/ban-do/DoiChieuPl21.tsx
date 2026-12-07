/**
 * BĐ-20, BĐ-21 (1.3.11, QD-55) — Thẻ "Đối chiếu Phụ lục 21": cấu hình lớp đang dùng so với mục I Phụ lục số 21 Thông tư số
 * 26/2024/TT-BTNMT; quan hệ "nằm trong đường bao thửa" của nhãn. Lớp lệch chuẩn: cán bộ xác nhận trước khi tạo hồ sơ từ bản đồ.
 */
import { useState } from "react";
import { doiChieuPl21, lechChuaXacNhan, thongKeMauRanh, TEN_VAI_TRO } from "@gpmb/gis";
import type { DuAn } from "../../mo-hinh";
import { taiXuong } from "../../tai-xuong";
import { tenTep } from "../../ten-tep";
import { taoDocx } from "../../van-ban/tai-lieu-don-gian";
import { taiLieuDoiChieuPl21 } from "./bien-ban-pl21";
import type { DuLieuBanDo } from "./du-lieu";

const TEN_TT = { DUNG: "Đúng PL 21", TAN_DUNG: "Tận dụng lớp trống", LECH: "Lệch PL 21" } as const;
const MAU_TT = { DUNG: "nhan-xanh", TAN_DUNG: "nhan-xanh", LECH: "nhan-vang" } as const;

/** Lớp lệch PL 21 chưa xác nhận — chỉ chặn với bản đồ nạp từ 1.3.11 (chuẩn PL 21); bản đồ cũ chỉ hiện để tham khảo. */
export function lechCanXacNhan(duAn: DuAn, dl: DuLieuBanDo) {
  if (duAn.banDo?.chuanLop !== "PL21") return [];
  return lechChuaXacNhan(doiChieuPl21(dl.cauHinh), duAn.banDo.xacNhanPl21?.lech);
}

export function TheDoiChieuPl21(p: { duAn: DuAn; dl: DuLieuBanDo; xacNhan?: (lech: string[]) => void }) {
  const [mo, setMo] = useState(false);
  const ds = doiChieuPl21(p.dl.cauHinh);
  const lech = ds.filter((d) => d.trangThai === "LECH");
  const chua = lechChuaXacNhan(ds, p.duAn.banDo?.xacNhanPl21?.lech);
  const nhanNgoai = p.dl.kq.nhanNgoaiThua.length;
  const thuaNhanNgoai = p.dl.kq.thua.filter((t) => t.co.includes("NHAN_NGOAI_THUA") || t.co.includes("GAN_THEO_KHOANG_CACH")).length;
  // BĐ-24: màu nét ranh — đỏ là ranh theo giấy tờ / quy hoạch / chỉnh lý (điểm d mục 3 PL 22); PL 21 đặt ranh giấy tờ ở lớp 61
  const mauRanh = mo ? thongKeMauRanh(p.dl.ban, p.dl.cauHinh) : [];
  const thuaDo = p.dl.kq.thua.filter((t) => t.co.includes("RANH_DO")).length;
  const xn = p.duAn.banDo?.xacNhanPl21;
  // BĐ-23: mẫu của đơn vị tư vấn khớp khi nạp — lớp lệch mẫu đã ghi nhận vẫn do cán bộ bấm xác nhận
  const mau = p.duAn.banDo?.mauNhanDang;
  const theoMau = mau ? chua.filter((d) => mau.lech.includes(d.khoa)) : [];
  return (
    <div className="the co-dinh" aria-label="Đối chiếu Phụ lục 21">
      <div className="the-dau">
        <h3>Đối chiếu Phụ lục 21</h3>
        <span className={`nhan ${chua.length ? "nhan-vang" : "nhan-xanh"}`}>{chua.length ? `${chua.length} lớp lệch chưa xác nhận` : lech.length ? "Lớp lệch đã xác nhận" : "Đúng PL 21"}</span>
        <div className="phai"><button className="nut nut-chu nut-nho" aria-expanded={mo} onClick={() => setMo(!mo)}>{mo ? "Thu gọn" : "Xem"}</button></div>
      </div>
      {mo && (
        <div className="the-than chu-nho" style={{ display: "grid", gap: 6 }}>
          <div className="mo">Mục I Phụ lục số 21 Thông tư số 26/2024/TT-BTNMT (điểm d khoản 1 Điều 16). Lớp không có trong PL 21 được tận dụng cho thông tin khác của thửa đất; lớp đã có nghĩa khác là lệch chuẩn — thường do quy ước của đơn vị đo đạc.</div>
          <table className="bang">
            <thead><tr><th>Vai trò</th><th>Lớp</th><th>Đối chiếu</th><th>Ghi chú</th></tr></thead>
            <tbody>
              {ds.map((d) => (
                <tr key={d.khoa}>
                  <td>{TEN_VAI_TRO[d.vaiTro]}</td>
                  <td>{d.lop}</td>
                  <td><span className={`nhan ${MAU_TT[d.trangThai]}`}>{TEN_TT[d.trangThai]}</span></td>
                  <td>{d.ghiChu}</td>
                </tr>
              ))}
              {mauRanh.filter((m) => m.do > 0 || m.lop === 61).map((m) => {
                const lech = m.lop === 61 ? m.khac > 0 : m.do > 0;
                return (
                  <tr key={`mau-${m.lop}`}>
                    <td>Màu nét ranh</td>
                    <td>{m.lop}</td>
                    <td><span className={`nhan ${lech ? "nhan-vang" : "nhan-xanh"}`}>{lech ? "Cần xem" : "Đúng PL 22"}</span></td>
                    <td>{m.do} nét đỏ, {m.khac} nét màu khác. {m.lop === 61 ? "Lớp 61 (ranh theo giấy tờ — PL 21) thể hiện màu đỏ (điểm d mục 3 PL 22)." : `Nét đỏ là ranh theo giấy tờ, quy hoạch hoặc chỉnh lý (điểm d mục 3 PL 22, k4 Đ17) — ${thuaDo} thửa có cờ "Ranh thửa màu đỏ" để cán bộ đối chiếu hồ sơ giấy tờ.`}</td>
                  </tr>
                );
              })}
              <tr>
                <td>Nhãn trong đường bao thửa</td>
                <td>—</td>
                <td><span className={`nhan ${nhanNgoai + thuaNhanNgoai ? "nhan-vang" : "nhan-xanh"}`}>{nhanNgoai + thuaNhanNgoai ? "Có nhãn ngoài thửa" : "Đúng PL 21"}</span></td>
                <td>PL 21: loại đất, diện tích “nằm trong đường bao thửa” — {thuaNhanNgoai} thửa nhận nhãn đặt ngoài thửa (đã gán, có cờ), {nhanNgoai} nhãn chưa gán được thửa nào</td>
              </tr>
            </tbody>
          </table>
          {mau && (
            <div className="thong-bao chu-nho">
              Khớp mẫu “{mau.ten}”{mau.donVi ? ` — ${mau.donVi}` : ""}.{" "}
              {theoMau.length ? `${theoMau.length}/${chua.length} lớp lệch chưa xác nhận đã được ghi nhận là quy ước trong mẫu.` : "Mẫu không ghi nhận thêm lớp lệch nào cần xác nhận."}
            </div>
          )}
          <div className="nhom-nut">
            <button className="nut nut-nho" title="Phiếu đối chiếu lớp bản đồ (Word) — kèm hồ sơ kiểm tra bản đồ" onClick={() => void taiXuong(taoDocx(taiLieuDoiChieuPl21(p.duAn, p.dl)), tenTep(`Doi-chieu-PL21 - ${p.duAn.ten}.docx`), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}>Phiếu đối chiếu (Word)</button>
          </div>
          {lech.length > 0 && (
            <div className="nhom-nut">
              {xn && !chua.length ? (
                <span className="mo">Đã xác nhận {xn.lech.length} lớp lệch — {xn.nguoi}, {new Date(xn.ngay).toLocaleDateString("vi-VN")}</span>
              ) : p.xacNhan ? (
                <button className="nut nut-nho" onClick={() => p.xacNhan!(lech.map((d) => d.khoa))}>Xác nhận các lớp lệch là quy ước của đơn vị đo đạc</button>
              ) : (
                <span className="mo">Tài khoản không có quyền xác nhận.</span>
              )}
              {p.duAn.banDo?.chuanLop !== "PL21" && <span className="mo">Bản đồ nạp trước 1.3.11: chỉ để tham khảo, không chặn tạo hồ sơ.</span>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
