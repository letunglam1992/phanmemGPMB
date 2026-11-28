import { describe, expect, it } from "vitest";
import cs0 from "../../../policy/goi/sonla-2026-03-31.json";
import type { BoChinhSach } from "@gpmb/core";
import { D } from "@gpmb/core";
import { taoDuAnMau } from "../src/du-lieu-mau";
import { chotPhuongAn, pheDuyet } from "../src/phuong-an";
import type { DuAn, Ho } from "../src/mo-hinh";
import { excelKeHoachVon, tinhKeHoachVon } from "../src/ke-hoach-von";
import { canhBaoDuAn } from "../src/trang-thai";
import { tinhHo } from "../src/tinh-ho";
import ExcelJS from "exceljs";

const cs = cs0 as unknown as BoChinhSach;

async function duLieu() {
  const { duAn, ho } = taoDuAnMau();
  const h1 = ho[0]!;
  const p = pheDuyet(await chotPhuongAn(cs, duAn, [h1], { ten: "B1", lyDo: "", nguoi: "x" }), { so: "1/QĐ", ngay: "2026-10-01", coQuan: "" }, "x");
  const phai = D(p.ho[0]!.conLai);
  const a: Ho = {
    ...h1,
    chiTra: {
      dot: [
        { id: "d1", ngay: "2026-12-10", soTien: "1000000", hinhThuc: "TIEN_MAT", chungTu: "PC1", nguoiGhi: "a" },
        { id: "d2", ngay: "2027-01-12", soTien: "2000000", hinhThuc: "CHUYEN_KHOAN", chungTu: "UNC1", nguoiGhi: "a" },
        { id: "d3", ngay: "2026-12-11", soTien: "9000000", hinhThuc: "TIEN_MAT", chungTu: "sai", nguoiGhi: "a", huy: { luc: "x", nguoi: "a", lyDo: "nhầm" } },
      ],
    },
  };
  const da: DuAn = {
    ...duAn,
    phuongAn: [p],
    kinhPhi: { khoan: [{ id: "k", loai: "TO_CHUC", noiDung: "Tổ chức", soTien: "500000", canCu: "Dự toán" }], giaiNgan: [{ id: "g", ngay: "2026-12-20", soTien: "300000", noiDung: "x", chungTu: "PC" }] },
  };
  return { da, hos: [a], phai };
}

describe("M-1 — kinh phí GPMB theo kế hoạch vốn", () => {
  it("chưa nhập kế hoạch vốn: chỉ nhắc, vẫn tính nhu cầu và giải ngân", async () => {
    const { da, hos, phai } = await duLieu();
    const r = tinhKeHoachVon(da, hos, [], "2027-02-01");
    expect(r.pheDuyet.toFixed()).toBe(phai.toFixed());
    expect(r.nhuCau.toFixed()).toBe(phai.plus(500000).toFixed());
    expect(r.daChiTra.toFixed()).toBe("3000000"); // bỏ đợt đã hủy
    expect(r.daGiaiNgan.toFixed()).toBe("3300000");
    expect(r.tyLeGiaiNgan).toBeNull();
    expect(r.canhBao.map((c) => c.muc)).toEqual(["THONG_TIN"]);
  });
  it("vốn theo năm, vượt vốn, thiếu số quyết định", async () => {
    const { da, hos, phai } = await duLieu();
    const von: DuAn = {
      ...da,
      keHoachVon: [
        { id: "1", nam: 2026, soTien: "1200000", soQd: "100/QĐ-UBND", ngayQd: "2026-03-01" },
        { id: "2", nam: 2027, soTien: "1000000", soQd: "", ngayQd: "" },
      ],
    };
    const r = tinhKeHoachVon(von, hos, [], "2027-02-01");
    expect(r.tongVon.toFixed()).toBe("2200000");
    expect(r.thieuVon.toFixed()).toBe(phai.plus(500000).minus(2200000).toFixed());
    expect(r.conLaiVon.toFixed()).toBe("-1100000");
    expect(r.theoNam.map((x) => [x.nam, x.von.toFixed(), x.giaiNgan.toFixed()])).toEqual([[2026, "1200000", "1300000"], [2027, "1000000", "2000000"]]);
    const nd = r.canhBao.map((c) => c.noiDung).join("\n");
    expect(nd).toContain("vượt vốn đã bố trí");
    expect(nd).toContain("Đã giải ngân 3.300.000 đ vượt tổng vốn đã bố trí 2.200.000 đ");
    expect(nd).toContain("Năm 2026: giải ngân 1.300.000 đ vượt vốn giao trong năm 1.200.000 đ");
    expect(nd).toContain("1 dòng kế hoạch vốn chưa ghi số, ngày quyết định giao");
  });
  it("đủ vốn: không cảnh báo; điều chỉnh giảm bằng số âm", async () => {
    const { da, hos, phai } = await duLieu();
    const du = phai.plus(10_000_000).toFixed();
    const von: DuAn = { ...da, keHoachVon: [{ id: "1", nam: 2026, soTien: du, soQd: "1", ngayQd: "2026-03-01" }, { id: "2", nam: 2027, soTien: "5000000", soQd: "2", ngayQd: "2027-01-02" }, { id: "3", nam: 2027, soTien: "-1000000", soQd: "3 (điều chỉnh giảm)", ngayQd: "2027-01-20" }] };
    const r = tinhKeHoachVon(von, hos, [], "2027-02-01");
    expect(r.canhBao).toEqual([]);
    expect(r.theoNam.find((x) => x.nam === 2027)!.von.toFixed()).toBe("4000000");
    expect(r.tyLeGiaiNgan).toBeGreaterThan(0);
  });
  it("cảnh báo vốn lên chuông (cảnh báo dự án) chỉ khi đã nhập kế hoạch vốn; Excel ba trang", async () => {
    const { da, hos } = await duLieu();
    const ds = hos.map((h) => ({ h, k: tinhHo(cs, da, h) }));
    expect(canhBaoDuAn(da, ds, "2027-02-01").some((c) => c.noiDung.startsWith("Kế hoạch vốn"))).toBe(false);
    const von: DuAn = { ...da, keHoachVon: [{ id: "1", nam: 2026, soTien: "1000", soQd: "1", ngayQd: "2026-03-01" }] };
    const cb = canhBaoDuAn(von, ds, "2027-02-01").filter((c) => c.noiDung.startsWith("Kế hoạch vốn"));
    expect(cb.map((c) => c.muc)).toContain("CAO");
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load((await excelKeHoachVon(von, tinhKeHoachVon(von, hos, [], "2027-02-01"))) as never);
    expect(wb.worksheets.map((w) => w.name)).toEqual(["Tổng hợp", "Theo năm", "Quyết định giao vốn"]);
    expect(wb.getWorksheet("Tổng hợp")!.getCell("B2").value).toBe(1000);
  });
});
