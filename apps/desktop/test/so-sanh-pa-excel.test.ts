import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import cs0 from "../../../policy/goi/sonla-2026-03-31.json";
import type { BoChinhSach } from "@gpmb/core";
import { taoDuAnMau } from "../src/du-lieu-mau";
import { chupHo, excelSoSanhPhuongAn, soSanh } from "../src/phuong-an";
import { tinhHo } from "../src/tinh-ho";

const cs = cs0 as unknown as BoChinhSach;

describe("M-2 — Excel so sánh hai bản phương án", () => {
  it("ba trang: theo hộ (có dòng tổng), theo cột tổng hợp, chi tiết khoản; số khớp kết quả so sánh", async () => {
    const { duAn, ho } = taoDuAnMau();
    const a = ho.map((h) => chupHo(h, tinhHo(cs, duAn, h)));
    const h2 = { ...ho[0]!, thua: ho[0]!.thua.map((t) => ({ ...t, dienTichThuHoi: String(Number(t.dienTichThuHoi || 0) + 10) })) };
    const b = [chupHo(h2, tinhHo(cs, duAn, h2)), ...a.slice(1)];
    const kq = soSanh(a, b);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load((await excelSoSanhPhuongAn(duAn.ten, "Bản 1", "Bản 2", kq)) as never);
    expect(wb.worksheets.map((w) => w.name)).toEqual(["Theo hộ", "Theo cột tổng hợp", "Chi tiết khoản"]);
    const ws = wb.getWorksheet("Theo hộ")!;
    expect(String(ws.getCell("A1").value)).toContain("Bản 1 → Bản 2");
    const cuoi = ws.getRow(ws.rowCount);
    expect(cuoi.getCell(2).value).toBe("Tổng cộng");
    expect(cuoi.getCell(5).value).toBe(Number(kq.chenh));
    const tongCot = wb.getWorksheet("Theo cột tổng hợp")!.getSheetValues().slice(2).reduce((s: number, r) => s + Number((r as unknown[])[2] ?? 0), 0);
    expect(tongCot).toBeCloseTo(Number(kq.chenh), 0);
  });
});
