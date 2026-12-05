/**
 * 1.3.9 — Phiếu yêu cầu cấp mã kích hoạt: đơn vị điền tên, người liên hệ, điện thoại, số dự án cần dùng; phần mềm tạo một đoạn
 * chữ (kèm mã cài đặt, phiên bản) để chép gửi tác giả qua Zalo/email — tránh đọc sai mã cài đặt qua điện thoại.
 * Dòng cuối "#GPMB-YC1:<base64url(JSON)>#" (có dấu # kết thúc — đọc được cả khi ứng dụng nhắn tin tự xuống dòng) để công cụ cấp mã (tools/giay-phep/cap-ma.html) tự điền; phần chữ phía trên để người đọc.
 */
export interface YeuCauMa {
  v: 1;
  maCaiDat: string;
  donVi: string;
  nguoiLienHe: string;
  dienThoai: string;
  /** Số dự án đề nghị; null = không giới hạn / để tác giả quyết định */
  soDuAn: number | null;
  ghiChu: string;
  phienBan: string;
  /** YYYY-MM-DD */
  ngay: string;
}

const DAU = "#GPMB-YC1:";
const b64uMa = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64uGiai = (s: string) => {
  const t = s.replace(/-/g, "+").replace(/_/g, "/");
  return new TextDecoder().decode(Uint8Array.from(atob(t + "=".repeat((4 - (t.length % 4)) % 4)), (c) => c.charCodeAt(0)));
};

/** Lỗi nhập (null = hợp lệ). */
export function loiYeuCau(y: Pick<YeuCauMa, "maCaiDat" | "donVi" | "dienThoai" | "soDuAn">): string | null {
  if (!y.maCaiDat) return "Chưa có mã cài đặt (tài khoản Quản trị mở phần mềm để tạo)";
  if (!y.donVi.trim()) return "Nhập tên đơn vị sử dụng";
  if (!/^[0-9+().\s-]{8,}$/.test(y.dienThoai.trim())) return "Nhập số điện thoại liên hệ";
  if (y.soDuAn !== null && !(Number.isInteger(y.soDuAn) && y.soDuAn >= 1)) return "Số dự án phải là số nguyên ≥ 1 (để trống = không giới hạn)";
  return null;
}

export function taoPhieuYeuCau(y: YeuCauMa): string {
  const ngay = y.ngay.split("-").reverse().join("/");
  return [
    "YÊU CẦU CẤP MÃ KÍCH HOẠT — Phần mềm hỗ trợ bồi thường, hỗ trợ, TĐC tỉnh Sơn La",
    `Mã cài đặt: ${y.maCaiDat}`,
    `Đơn vị: ${y.donVi.trim()}`,
    `Người liên hệ: ${y.nguoiLienHe.trim() || "—"}`,
    `Điện thoại: ${y.dienThoai.trim()}`,
    `Số dự án đề nghị: ${y.soDuAn ?? "không giới hạn"}`,
    ...(y.ghiChu.trim() ? [`Ghi chú: ${y.ghiChu.trim()}`] : []),
    `Phiên bản: ${y.phienBan} · Ngày: ${ngay}`,
    `${DAU}${b64uMa(JSON.stringify(y))}#`,
  ].join("\n");
}

/** Đọc phiếu (dòng #GPMB-YC1:); null nếu không có hoặc hỏng. */
export function docPhieuYeuCau(chu: string): YeuCauMa | null {
  const i = chu.indexOf(DAU);
  if (i < 0) return null;
  const j = chu.indexOf("#", i + DAU.length);
  const ma = (j < 0 ? chu.slice(i + DAU.length) : chu.slice(i + DAU.length, j)).replace(/\s+/g, "");
  if (!/^[A-Za-z0-9_-]+$/.test(ma)) return null;
  try {
    const y = JSON.parse(b64uGiai(ma)) as YeuCauMa;
    return y && y.v === 1 && typeof y.maCaiDat === "string" && typeof y.donVi === "string" ? y : null;
  } catch {
    return null;
  }
}
