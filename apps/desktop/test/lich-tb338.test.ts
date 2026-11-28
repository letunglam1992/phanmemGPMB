import { describe, expect, it } from "vitest";
import { deXuatNgayNghi, hanChot, hanChotNgay, laNgayLamViec, namThieuLich, soNgayLamViec, type LichLamViec } from "../src/lich-lam-viec";
import { hanDoiThoai } from "../src/doi-thoai";

/**
 * Lịch nghỉ theo Thông báo 338/TB-UBND ngày 23/11/2026 của UBND tỉnh Sơn La (khối cơ quan hành chính, đơn vị sự nghiệp):
 * - Ngày Văn hóa Việt Nam: nghỉ 24/11/2026 (thứ Ba);
 * - Tết Âm lịch 2027: 07 ngày liên tục từ thứ Năm 04/02/2027 đến hết thứ Tư 10/02/2027 (gồm 02 ngày nghỉ bù);
 * - Quốc khánh 2027: 02/9 (thứ Năm) và 03/9/2027 (thứ Sáu), cùng 04–05/9 nghỉ hằng tuần.
 * Đây là dữ liệu cán bộ nhập ở Cài đặt → Lịch ngày nghỉ; kiểm thử dùng đúng các ngày này.
 */
const TB338: LichLamViec = {
  nghi: [
    { ngay: "2026-11-24", ten: "Ngày Văn hóa Việt Nam (TB 338/TB-UBND)" },
    ...["04", "05", "08", "09", "10"].map((d) => ({ ngay: `2027-02-${d}`, ten: "Tết Âm lịch 2027 (TB 338/TB-UBND)" })),
    { ngay: "2027-09-02", ten: "Quốc khánh (TB 338/TB-UBND)" },
    { ngay: "2027-09-03", ten: "Ngày liền kề Quốc khánh (TB 338/TB-UBND)" },
  ],
  lamBu: [],
  namDaDu: [2026],
};

describe("Lịch nghỉ theo TB 338/TB-UBND ngày 23/11/2026", () => {
  it("ngày nghỉ, ngày làm việc liền trước/sau", () => {
    expect(laNgayLamViec("2026-11-23", TB338)).toBe(true);
    expect(laNgayLamViec("2026-11-24", TB338)).toBe(false);
    for (let d = 4; d <= 10; d++) expect(laNgayLamViec(`2027-02-${String(d).padStart(2, "0")}`, TB338)).toBe(false); // 07 ngày liên tục
    expect(laNgayLamViec("2027-02-03", TB338)).toBe(true);
    expect(laNgayLamViec("2027-02-11", TB338)).toBe(true);
    for (let d = 2; d <= 5; d++) expect(laNgayLamViec(`2027-09-0${d}`, TB338)).toBe(false); // 04 ngày liên tục
    expect(laNgayLamViec("2027-09-06", TB338)).toBe(true);
  });

  it("hạn theo ngày làm việc qua các kỳ nghỉ", () => {
    // 03 ngày làm việc từ thứ Hai 23/11/2026: 25, 26, 27/11 (bỏ 24/11)
    expect(hanChot("2026-11-23", 3, "NLV", TB338)).toBe("2026-11-27");
    // 05 ngày làm việc từ thứ Tư 03/02/2027: 11, 12, 15, 16, 17/02
    expect(hanChot("2027-02-03", 5, "NLV", TB338)).toBe("2027-02-17");
    expect(soNgayLamViec("2027-02-03", "2027-02-17", TB338)).toBe(5);
    // 03 ngày làm việc từ thứ Tư 01/9/2027: 06, 07, 08/9
    expect(hanChot("2027-09-01", 3, "NLV", TB338)).toBe("2027-09-08");
  });

  it("hạn theo ngày: ngày cuối rơi vào kỳ nghỉ thì sang ngày làm việc tiếp theo (k5 Đ148 BLDS)", () => {
    // 10 ngày từ 28/01/2027 → 07/02 (Chủ nhật, trong kỳ nghỉ Tết) → 11/02
    expect(hanChotNgay("2027-01-28", 10, TB338)).toBe("2027-02-11");
    // đối thoại 30 ngày (NQ 254) lấy ý kiến 05/01/2027 → 04/02 (nghỉ Tết) → 11/02
    expect(hanDoiThoai("2027-01-05", TB338)).toBe("2027-02-11");
  });

  it("đề xuất của phần mềm nằm trong kỳ nghỉ của thông báo; năm 2027 chưa xác nhận đủ thì vẫn báo thiếu lịch", () => {
    const dx = deXuatNgayNghi(2027).map((x) => x.ngay);
    for (const d of ["2027-02-06", "2027-02-07", "2027-02-08", "2027-09-02"]) expect(dx).toContain(d);
    for (const d of dx.filter((x) => x >= "2027-02-04" && x <= "2027-02-10")) expect(laNgayLamViec(d, TB338)).toBe(false);
    // TB 338 chưa nêu Tết Dương lịch, 30/4, 1/5, Giỗ Tổ năm 2027 → cán bộ chưa tích "đủ danh mục 2027"
    expect(namThieuLich("2027-01-01", "2027-12-31", TB338)).toEqual([2027]);
  });
});
