/** K-2 (docs/23): hồi quy thao tác xóa/chèn dòng — tránh lỗi ExcelJS 4.4.0 spliceRows(tu, so, …) sót dòng khi xóa nhiều hơn chèn. */
import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { spliceDong } from "../src/mau-excel";

const bang = (n: number) => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("A");
  for (let i = 1; i <= n; i++) ws.addRow([`d${i}`, i]);
  return ws;
};
const cot = (ws: ExcelJS.Worksheet) => Array.from({ length: ws.rowCount }, (_, i) => ws.getCell(i + 1, 1).value ?? null);

describe("K-2 — spliceDong (xóa rồi chèn dòng)", () => {
  const ca: [number, number, number, number][] = [
    // [số dòng, từ dòng, số xóa, số chèn]
    [10, 3, 4, 0],
    [10, 3, 4, 1],
    [10, 3, 4, 6],
    [10, 8, 3, 0], // xóa đến cuối bảng
    [10, 8, 3, 5],
    [6, 2, 5, 2], // số xóa > số chèn + số dòng phía dưới (trường hợp ExcelJS sót dòng)
    [5, 2, 0, 3], // chỉ chèn
  ];
  it.each(ca)("bảng %i dòng, từ dòng %i xóa %i chèn %i: thứ tự dòng còn lại đúng, dòng chèn trống", (n, tu, so, chen) => {
    const ws = bang(n);
    spliceDong(ws, tu, so, chen);
    const goc = Array.from({ length: n }, (_, i) => `d${i + 1}`);
    const mong: (string | null)[] = [...goc.slice(0, tu - 1), ...Array(chen).fill(null), ...goc.slice(tu - 1 + so)];
    expect(cot(ws).slice(0, mong.length)).toEqual(mong);
    expect(cot(ws).slice(mong.length).every((v) => v === null)).toBe(true);
  });
});
