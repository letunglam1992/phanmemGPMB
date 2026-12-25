import { describe, expect, it } from "vitest";
import cs0 from "../../../policy/goi/sonla-2026-03-31.json";
import type { BoChinhSach } from "@gpmb/core";
import { taoDuAnMau } from "../src/du-lieu-mau";
import { chotPhuongAn } from "../src/phuong-an";
import { docGoiTaiLap, kiemTraGoiTaiLap, taoGoiTaiLap } from "../src/goi-tai-lap";
import { kiemTraSoChi, niemPhongDot, niemPhongHuy, type ChiTraHo, type DotChi } from "../src/chi-tra";

const cs = cs0 as unknown as BoChinhSach;
const O = { ten: "PA đợt 1", lyDo: "", nguoi: "Cán bộ A", luc: "2026-09-27T08:00:00.000Z" };

describe("1.4.5 (S3) — gói tái lập phương án", () => {
  it("gói chứa nguyên văn bộ chính sách, tham số tính; tính lại khớp từng đồng bằng bộ trong gói", async () => {
    const { duAn, ho } = taoDuAnMau();
    const p = await chotPhuongAn(cs, duAn, [ho[0]!], O);
    expect(p.thamSoDuAn).toHaveProperty("xa", duAn.xa);
    const g = await taoGoiTaiLap(p, duAn, () => cs, { phanMem: "1.4.5", nguoi: "Cán bộ A", luc: "2026-12-25T00:00:00.000Z" });
    expect(Object.keys(g.boChinhSach)).toEqual([duAn.boChinhSach]);
    expect((g.duAn as { banDo?: unknown }).banDo).toBeUndefined();
    const chu = JSON.stringify(g);
    // kiểm tra chỉ dùng nội dung trong gói (bộ chính sách, tham số dự án), không dùng bộ đang có trên máy
    const r = await kiemTraGoiTaiLap(docGoiTaiLap(chu), "9.9.9");
    expect(r).toMatchObject({ bamGoi: true, bamPhuongAn: true, khop: true, phanMemLap: "1.4.5", phanMemKiem: "9.9.9" });
    expect(r.ho[0]!.tongTinhLai).toBe(p.ho[0]!.tong);
  });

  it("sửa số trong gói → không khớp băm; sửa dữ liệu hộ và băm lại gói → tính lại lệch, chỉ rõ cột", async () => {
    const { duAn, ho } = taoDuAnMau();
    const p = await chotPhuongAn(cs, duAn, [ho[0]!], O);
    const g = await taoGoiTaiLap(p, duAn, () => cs, { phanMem: "1.4.5", nguoi: "A" });
    const sua = JSON.parse(JSON.stringify(g));
    sua.phuongAn.ho[0].tong = "1";
    expect((await kiemTraGoiTaiLap(sua, "1.4.5")).bamGoi).toBe(false);
    const sua2 = JSON.parse(JSON.stringify(g));
    sua2.phuongAn.ho[0].duLieu.thua[0].dienTichThuHoi = "1";
    const r = await kiemTraGoiTaiLap(sua2, "1.4.5");
    expect(r.khop).toBe(false);
    expect(r.ho[0]!.lech.map((x) => x.cot)).toContain("BT_DAT");
  });

  it("thiếu bộ chính sách trên máy thì không lập gói; tệp lạ bị từ chối", async () => {
    const { duAn, ho } = taoDuAnMau();
    const p = await chotPhuongAn(cs, duAn, [ho[0]!], O);
    await expect(taoGoiTaiLap(p, duAn, () => undefined, { phanMem: "1.4.5", nguoi: "A" })).rejects.toThrow(/không có bộ chính sách/);
    expect(() => docGoiTaiLap("{}")).toThrow(/không phải gói tái lập/);
    expect(() => docGoiTaiLap("x")).toThrow(/không đọc được/);
  });
});

describe("1.4.5 (S3) — sổ chi trả niêm phong", () => {
  const dot = (id: string, so: string): DotChi => ({ id, ngay: "2026-11-0" + id, soTien: so, hinhThuc: "CHUYEN_KHOAN", chungTu: "UNC " + id, nguoiGhi: "Kế toán" });
  const ghi = async (ds: [string, string][], dau: DotChi[] = []) => {
    let ct: ChiTraHo = { dot: dau };
    for (const [id, so] of ds) { const x = await niemPhongDot(ct, dot(id, so)); ct = { ...ct, dot: [...ct.dot, x.dot], niemPhong: x.niemPhong }; }
    return ct;
  };
  it("chuỗi khớp; đợt cũ không niêm phong không kết luận", async () => {
    const ct = await ghi([["2", "100"], ["3", "200"]], [dot("1", "50")]);
    expect(await kiemTraSoChi(ct)).toEqual({ daNiemPhong: 2, chuaNiemPhong: 1, loi: [] });
    const h = await niemPhongHuy(ct.dot[1]!, { luc: "2026-11-05T00:00:00Z", nguoi: "Kế toán", lyDo: "Nhầm số" });
    expect((await kiemTraSoChi({ ...ct, dot: [ct.dot[0]!, h, ct.dot[2]!] })).loi).toEqual([]);
  });
  it("phát hiện sửa số tiền, xóa đợt giữa, xóa đợt cuối, chèn đợt không niêm phong, sửa lý do hủy", async () => {
    const ct = await ghi([["1", "100"], ["2", "200"], ["3", "300"]]);
    const sua = { ...ct, dot: ct.dot.map((d, i) => (i === 1 ? { ...d, soTien: "20" } : d)) };
    expect((await kiemTraSoChi(sua)).loi.join()).toMatch(/đã bị sửa/);
    expect((await kiemTraSoChi({ ...ct, dot: [ct.dot[0]!, ct.dot[2]!] })).loi.join()).toMatch(/bị đứt/);
    expect((await kiemTraSoChi({ ...ct, dot: ct.dot.slice(0, 2) })).loi.join()).toMatch(/bị xóa ngoài phần mềm/);
    expect((await kiemTraSoChi({ ...ct, dot: [...ct.dot, dot("9", "5")] })).loi.join()).toMatch(/thêm ngoài phần mềm/);
    const h = await niemPhongHuy(ct.dot[0]!, { luc: "x", nguoi: "y", lyDo: "z" });
    expect((await kiemTraSoChi({ ...ct, dot: [{ ...h, huy: { ...h.huy!, lyDo: "khác" } }, ...ct.dot.slice(1)] })).loi.join()).toMatch(/thông tin hủy/);
  });
});
