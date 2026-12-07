/**
 * 1.3.12 — Màn chờ khi đọc, dựng bản đồ (luồng nền): hiện số giây đã chạy, việc đang làm, ước lượng theo cỡ tệp — tránh để người
 * dùng tưởng phần mềm bị treo với bản đồ lớn (tổng tuyến hơn 1.000 thửa: lần đầu nhận dạng lớp mất vài giây đến vài chục giây).
 */
import { useEffect, useState } from "react";
import { TEN_BUOC_NAP, type BuocNap } from "./du-lieu";

export function ChoNapBanDo(p: { tenTep: string; nhanDangLai: boolean; dungLuong?: number; buoc?: BuocNap | null; huy?: () => void }) {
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
      {/* 1.3.13: các bước ở luồng nền — bước đang làm in đậm, bước đã qua đánh dấu ✓ */}
      <ol className="chu-nho" aria-label="Các bước đọc bản đồ" style={{ margin: 0, paddingLeft: 20, textAlign: "left" }}>
        {(p.nhanDangLai ? (["DOC", "NHAN_DANG", "DUNG"] as const) : (["DOC", "DUNG"] as const)).map((b, i, ds) => {
          const hienTai = p.buoc ? ds.indexOf(p.buoc as never) : -1;
          const trangThai = i < hienTai ? "xong" : i === hienTai ? "dang" : "cho";
          return (
            <li key={b} aria-current={trangThai === "dang" ? "step" : undefined} className={trangThai === "cho" ? "mo" : undefined} style={{ fontWeight: trangThai === "dang" ? 600 : 400 }}>
              {TEN_BUOC_NAP[b]}{trangThai === "xong" ? " ✓" : trangThai === "dang" ? "…" : ""}
            </li>
          );
        })}
      </ol>
      <div className="mo chu-nho" style={{ maxWidth: 560 }}>
        {p.nhanDangLai
          ? "Phần mềm đang nhận dạng các lớp bản đồ (Phụ lục 21, mẫu đơn vị tư vấn) và dựng thửa. Bản đồ lớn (hơn 1.000 thửa) có thể mất 5–15 giây ở lần mở đầu; kết quả được lưu lại nên những lần sau nhanh hơn."
          : "Đang dựng thửa theo cấu hình lớp đã lưu. Bản đồ lớn có thể mất vài giây."}
        {p.huy ? " Phần mềm vẫn hoạt động — có thể chuyển sang tab khác trong lúc chờ." : " Rời màn Bản đồ lúc này thì lần sau vào lại sẽ đọc lại từ đầu."}
      </div>
      {p.huy && (
        <button className="nut" onClick={p.huy} title="Dừng đọc tệp này; bản đồ hiện có của dự án giữ nguyên">
          Hủy nạp tệp
        </button>
      )}
    </div>
  );
}
