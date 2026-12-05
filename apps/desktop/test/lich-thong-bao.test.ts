import { describe, expect, it } from "vitest";
import { CAC_BO_LICH, gopBoLich } from "../src/lich-thong-bao";
import { laNgayLamViec, LICH_TRONG } from "../src/lich-lam-viec";

const bo = CAC_BO_LICH.find((b) => b.ma === "CP-2027")!;

describe("Lịch nghỉ 2027 theo thông báo", () => {
  it("ngày nghỉ đều là ngày thường, đúng các kỳ nghỉ", () => {
    for (const x of bo.nghi) expect([0, 6]).not.toContain(new Date(`${x.ngay}T00:00:00Z`).getUTCDay());
    const { lich } = gopBoLich(LICH_TRONG, bo);
    for (let d = 4; d <= 10; d++) expect(laNgayLamViec(`2027-02-${String(d).padStart(2, "0")}`, lich)).toBe(false);
    expect(laNgayLamViec("2027-02-11", lich)).toBe(true);
    expect(laNgayLamViec("2027-05-03", lich)).toBe(false);
    expect(laNgayLamViec("2027-04-16", lich)).toBe(false);
    expect(lich.namDaDu).toEqual([]); // không tự xác nhận đủ
  });
  it("gộp không ghi đè ngày cán bộ đã nhập", () => {
    const co = { ...LICH_TRONG, nghi: [{ ngay: "2027-09-02", ten: "Quốc khánh (TB 338/TB-UBND)" }] };
    const { lich, them } = gopBoLich(co, bo);
    expect(them).toBe(bo.nghi.length - 1);
    expect(lich.nghi.filter((x) => x.ngay === "2027-09-02")).toEqual([{ ngay: "2027-09-02", ten: "Quốc khánh (TB 338/TB-UBND)" }]);
    expect(gopBoLich(lich, bo).them).toBe(0);
  });
});
