/**
 * Thời hạn thủ tục theo khoản 9 Điều 3 NQ 254/2025/QH15 (hiệu lực từ 01/01/2026; Điều 13 khoản 3: NQ khác luật thì theo NQ)
 * — nguyên văn ở policy/nguon/nq254-2025-thao-go-luat-dat-dai.md.
 * Mốc chọn quy định áp dụng là ngày của chính việc đó (ngày thông báo, ngày bắt đầu niêm yết, ngày lấy ý kiến):
 * trước 01/01/2026 → Luật Đất đai 2024; từ 01/01/2026 → NQ 254. Thông báo ban hành theo Luật Đất đai còn hiệu lực thì tiếp tục
 * thực hiện theo thông báo đã ban hành (khoản 3 Điều 19 NĐ 49/2026/NĐ-CP).
 */
export const NGAY_HIEU_LUC_NQ254 = "2026-01-01";
const apDung = (ngay: string | undefined | null) => !!ngay && ngay >= NGAY_HIEU_LUC_NQ254;

export interface ThoiHan {
  soNgay: number;
  canCu: string;
}

export const CAN_CU_BAN_HANH_LAI = "khoản 3 Điều 28 NĐ 102/2024/NĐ-CP (bổ sung bởi điểm c khoản 2 Điều 13 NĐ 49/2026/NĐ-CP): thông báo ban hành lại không áp thời gian điểm a khoản 9 Điều 3 NQ 254/2025/QH15";

/** Thông báo thu hồi gửi chậm nhất trước khi ban hành QĐ thu hồi: đất nông nghiệp / có đất phi nông nghiệp; ban hành lại → 0. */
export function thoiHanThongBao(ngayTb: string, coPnn: boolean, banHanhLai = false): ThoiHan {
  if (banHanhLai && apDung(ngayTb)) return { soNgay: 0, canCu: CAN_CU_BAN_HANH_LAI };
  return apDung(ngayTb)
    ? { soNgay: coPnn ? 120 : 60, canCu: "điểm a khoản 9 Điều 3 NQ 254/2025/QH15" }
    : { soNgay: coPnn ? 180 : 90, canCu: "khoản 1 Điều 85 Luật Đất đai 2024 (thông báo trước 01/01/2026)" };
}

/** Thời hạn niêm yết công khai phương án bồi thường, hỗ trợ, tái định cư. */
export function thoiHanNiemYet(ngayBatDau: string | null | undefined): ThoiHan {
  return apDung(ngayBatDau)
    ? { soNgay: 10, canCu: "điểm b khoản 9 Điều 3 NQ 254/2025/QH15" }
    : { soNgay: 30, canCu: "điểm a khoản 3 Điều 87 Luật Đất đai 2024 (niêm yết trước 01/01/2026)" };
}

/** Thời hạn tổ chức đối thoại khi còn ý kiến không đồng ý, kể từ ngày tổ chức lấy ý kiến. */
export function thoiHanDoiThoai(ngayLay: string | null | undefined): ThoiHan {
  return apDung(ngayLay)
    ? { soNgay: 30, canCu: "điểm b khoản 9 Điều 3 NQ 254/2025/QH15 (không quá 30 ngày kể từ ngày tổ chức lấy ý kiến)" }
    : { soNgay: 60, canCu: "điểm a khoản 3 Điều 87 Luật Đất đai 2024 (lấy ý kiến trước 01/01/2026)" };
}
