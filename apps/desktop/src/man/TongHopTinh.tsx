/**
 * Gửi tỉnh, tổng hợp tỉnh (docs/21-tong-hop-cap-tinh.md).
 * - Cấp xã ("Gửi lên tỉnh"): nhập khóa công khai của tỉnh → chọn dự án → xuất gói .gpmbtinh (mã hóa cho tỉnh, ký bằng
 *   khóa của bản cài) để gửi bằng thư điện tử, Zalo, USB…; hoặc gửi thẳng lên cổng Cloudflare của tỉnh.
 * - Cấp tỉnh ("Tổng hợp tỉnh"): tạo khóa cấp tỉnh, nhận gói (tệp hoặc tải từ cổng), bảng tổng hợp theo xã, phường,
 *   xem chi tiết từng dự án như cấp xã (chỉ xem), xuất Excel; quản lý mã truy cập cổng của các xã.
 */
import { useEffect, useState } from "react";
import { useUngDung } from "../ung-dung";
import { docKhoaTinh } from "../tong-hop-tinh/kho-tinh";
import { PhanGui } from "./tong-hop-tinh/PhanGui";
import { PhanTinh } from "./tong-hop-tinh/PhanTinh";

export function TongHopTinh() {
  const { man, di } = useUngDung();
  const [coKhoaTinh, setCoKhoaTinh] = useState<boolean | null>(null);
  useEffect(() => void docKhoaTinh().then((k) => setCoKhoaTinh(!!k), () => setCoKhoaTinh(false)), []);
  const tab = man.ten === "tong-hop-tinh" && man.tab ? man.tab : coKhoaTinh ? "tinh" : "gui";
  if (coKhoaTinh === null) return <div className="trang"><div className="trong">Đang tải…</div></div>;
  return (
    <div className="trang" style={{ maxWidth: 1400 }}>
      <div className="dong-tieu-de">
        <div>
          <div className="nhan-trang">Công cụ</div>
          <h1>Gửi tỉnh, tổng hợp tỉnh</h1>
          <div className="mo-ta">Xã, phường gửi dữ liệu dự án lên tỉnh (tệp mã hóa hoặc cổng Cloudflare); cấp tỉnh tổng hợp tiến độ GPMB theo từng xã, xem chi tiết từng dự án như cấp xã.</div>
        </div>
        <div className="phai nhom-nut">
          <div className="hd-che-do" role="tablist" aria-label="Cấp sử dụng">
            <button role="tab" aria-selected={tab === "gui"} className={tab === "gui" ? "chon" : ""} onClick={() => di({ ten: "tong-hop-tinh", tab: "gui" })}>Gửi lên tỉnh (cấp xã)</button>
            <button role="tab" aria-selected={tab === "tinh"} className={tab === "tinh" ? "chon" : ""} onClick={() => di({ ten: "tong-hop-tinh", tab: "tinh" })}>Tổng hợp tỉnh (cấp tỉnh)</button>
          </div>
        </div>
      </div>
      {tab === "gui" ? <PhanGui /> : <PhanTinh daCoKhoa={() => setCoKhoaTinh(true)} />}
    </div>
  );
}

/* ================================ CẤP XÃ ================================ */
