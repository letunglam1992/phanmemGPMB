/**
 * 1.3.8 — Khóa giấy phép cho bản KIỂM THỬ GIAO DIỆN (Playwright) — không dùng cho bản cài.
 * Chỉ có hiệu lực khi build với VITE_GPMB_E2E=1 (playwright.config.ts) VÀ chạy trong trình duyệt (không phải vỏ Tauri):
 * - kiểm mã kích hoạt bằng khóa công khai kiểm thử (khóa riêng tương ứng ở e2e/khoa-kiem-thu.json — chỉ ký được mã cho bản
 *   kiểm thử, không mở được bản cài thật);
 * - bỏ qua màn khóa để các kịch bản khác chạy như trước, trừ khi trang đặt localStorage "gpmb-e2e-khoa" = "1"
 *   (kịch bản kiểm màn khóa).
 * Bản cài Windows (Tauri) luôn dùng khóa thật trong giay-phep-khoa.ts.
 */
export const KHOA_CONG_KIEM_THU: JsonWebKey = {
  kty: "EC",
  crv: "P-256",
  x: "njNnfakw4IbYWRTmXmbKqGAbQbn7beWBHaFoPRBZXcU",
  y: "oxbloz05FDGx94hPxjErvQpsDm7LqXvdnB0aTuEqtCU",
};

export function laBanKiemThuGiaoDien(): boolean {
  return import.meta.env?.VITE_GPMB_E2E === "1" && typeof window !== "undefined" && !("__TAURI_INTERNALS__" in window);
}

export function boQuaKhoaKiemThu(): boolean {
  if (!laBanKiemThuGiaoDien()) return false;
  try {
    return window.localStorage.getItem("gpmb-e2e-khoa") !== "1";
  } catch {
    return true;
  }
}
