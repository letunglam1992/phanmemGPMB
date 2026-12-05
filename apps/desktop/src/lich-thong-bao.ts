/**
 * 1.3.9 — Lịch nghỉ lễ, Tết theo thông báo đã công bố (nút "Nạp lịch nghỉ theo thông báo" ở Cài đặt → Lịch ngày nghỉ).
 * Mỗi bộ ghi rõ nguồn; phần mềm chỉ gộp vào danh mục khi cán bộ bấm nạp, cán bộ vẫn tự đánh dấu "đã nhập đủ" sau khi
 * đối chiếu văn bản chính thức (thông báo của Bộ Nội vụ / UBND tỉnh). Không tự suy ra ngày nghỉ chưa được công bố.
 */
import type { NgayDacBiet } from "./lich-lam-viec";

export interface BoLichThongBao {
  ma: string;
  nam: number;
  nguon: string;
  nghi: NgayDacBiet[];
  lamBu: NgayDacBiet[];
  /** Điểm còn chưa có trong nguồn — cán bộ tự đối chiếu */
  luuY: string[];
}

const NGUON_2027 = "Bài \"Lịch nghỉ Tết, nghỉ lễ 2027\", Cổng TTĐT Chính phủ (xaydungchinhsach.chinhphu.vn), 04/12/2026";
const g = (ten: string) => `${ten} (theo lịch nghỉ 2027 — Cổng TTĐT Chính phủ)`;

export const CAC_BO_LICH: BoLichThongBao[] = [
  {
    ma: "CP-2027",
    nam: 2027,
    nguon: NGUON_2027,
    nghi: [
      { ngay: "2027-01-01", ten: g("Tết Dương lịch") },
      ...["04", "05", "08", "09", "10"].map((d) => ({ ngay: `2027-02-${d}`, ten: g("Tết Âm lịch") })),
      { ngay: "2027-04-16", ten: g("Giỗ Tổ Hùng Vương (10/3 âm lịch)") },
      { ngay: "2027-04-30", ten: g("Ngày Chiến thắng") },
      { ngay: "2027-05-03", ten: g("Nghỉ bù Ngày Quốc tế lao động 01/5 (thứ Bảy)") },
      { ngay: "2027-09-02", ten: g("Quốc khánh") },
      { ngay: "2027-09-03", ten: g("Ngày liền kề Quốc khánh") },
      { ngay: "2027-11-24", ten: g("Ngày Văn hóa Việt Nam") },
    ],
    lamBu: [],
    luuY: [
      "Nguồn chưa nêu lịch nghỉ ngày 27/7 (ngày lễ mới theo Luật sửa đổi được Quốc hội thông qua 21/11/2026) — đối chiếu thông báo chính thức rồi nhập tay nếu có.",
      "Đối chiếu thông báo của UBND tỉnh (khối cơ quan hành chính, sự nghiệp) trước khi đánh dấu đã nhập đủ.",
    ],
  },
];

/** Gộp một bộ vào danh mục: bỏ ngày đã có (giữ nguyên nội dung cán bộ đã nhập). Trả về danh mục mới và số ngày thêm. */
export function gopBoLich<T extends { nghi: NgayDacBiet[]; lamBu: NgayDacBiet[] }>(lich: T, bo: BoLichThongBao): { lich: T; them: number } {
  const co = new Set([...lich.nghi, ...lich.lamBu].map((x) => x.ngay));
  const nghi = bo.nghi.filter((x) => !co.has(x.ngay));
  const lamBu = bo.lamBu.filter((x) => !co.has(x.ngay));
  return { lich: { ...lich, nghi: [...lich.nghi, ...nghi], lamBu: [...lich.lamBu, ...lamBu] }, them: nghi.length + lamBu.length };
}
