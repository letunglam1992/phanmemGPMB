/**
 * 1.3.12 — Màn chờ khi đọc, dựng bản đồ (luồng nền): hiện số giây đã chạy, việc đang làm, ước lượng theo cỡ tệp — tránh để người
 * dùng tưởng phần mềm bị treo với bản đồ lớn (tổng tuyến hơn 1.000 thửa: lần đầu nhận dạng lớp mất 10–30 giây).
 */
import { useEffect, useState } from "react";

export function ChoNapBanDo(p: { tenTep: string; nhanDangLai: boolean; dungLuong?: number }) {
  const [giay, setGiay] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const h = setInterval(() => setGiay(Math.floor((Date.now() - t0) / 1000)), 500);
    return () => clearInterval(h);
  }, []);
  return (
    <div className="the the-than trong" role="status" aria-live="polite" aria-label="Đang nạp bản đồ" style={{ textAlign: "center", padding: 40, display: "grid", gap: 8, justifyItems: "center" }}>
      <div className="cho-xoay" aria-hidden="true" />
      <div>Đang đọc bản đồ {p.tenTep}… <b>{giay} giây</b></div>
      <div className="mo chu-nho" style={{ maxWidth: 560 }}>
        {p.nhanDangLai
          ? "Phần mềm đang nhận dạng các lớp bản đồ (Phụ lục 21, mẫu đơn vị tư vấn) và dựng thửa. Bản đồ lớn (hơn 1.000 thửa) có thể mất 10–30 giây ở lần mở đầu; kết quả được lưu lại nên những lần sau nhanh hơn. Phần mềm vẫn hoạt động — có thể chuyển sang tab khác trong lúc chờ."
          : "Đang dựng thửa theo cấu hình lớp đã lưu. Bản đồ lớn có thể mất vài giây."}
      </div>
    </div>
  );
}
