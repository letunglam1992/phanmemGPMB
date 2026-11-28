import { describe, expect, it } from "vitest";
import { taoDuAnMau } from "../src/du-lieu-mau";
import type { Ho } from "../src/mo-hinh";
import { CHUA_PHAN_LOAI, dsVuongMac, excelVuongMac, tenNhom, tongHopVuongMac } from "../src/vuong-mac";
import ExcelJS from "exceljs";

describe("M-5 — bảng điều khiển vướng mắc", () => {
  const { duAn, ho } = taoDuAnMau();
  const [a, b, c] = [ho[0]!, ho[1]!, ho[2] ?? { ...ho[0]!, id: "h3", ma: "H03" }];
  const hos: Ho[] = [
    { ...a, vuongMac: { noiDung: "Không nhất trí đơn giá", ngay: "2026-10-01", nhom: "GIA" } },
    { ...b, vuongMac: { noiDung: "Chưa nhận tiền", ngay: "2026-11-20", nhom: "CHUA_NHAN_TIEN" }, tienDo: { ...b.tienDo, "7": { trangThai: "DANG", vuongMac: "Đề nghị xem lại giá", vuongMacNgay: "2026-11-01", vuongMacNhom: "GIA" } } },
    { ...c, vuongMac: { noiDung: "Chưa rõ", ngay: "" } },
    { ...a, id: "da-ban-giao", ma: "H09", vuongMac: { noiDung: "x", ngay: "2026-01-01", nhom: "GIA" }, banGiao: { ngay: "2026-11-01" } } as Ho,
  ];
  const ds = dsVuongMac([duAn], () => hos, "2026-11-28");
  it("chỉ hộ chưa bàn giao; gồm vướng mắc của hộ và của bước; sắp tồn lâu nhất trước; không ngày ghi → không tính ngày", () => {
    expect(ds.map((d) => [d.ma, d.nhom, d.soNgayTon])).toEqual([
      [a.ma, "GIA", 58],
      [b.ma, "GIA", 27],
      [b.ma, "CHUA_NHAN_TIEN", 8],
      [c.ma, CHUA_PHAN_LOAI, null],
    ]);
    expect(ds[1]!.buoc).toBe("7. Lấy ý kiến, đối thoại");
  });
  it("tổng hợp theo nhóm: số hộ (không đếm trùng), tồn lâu nhất, trung bình; thứ tự nhóm cố định, chưa phân loại cuối", () => {
    expect(tongHopVuongMac(ds).map((x) => [tenNhom(x.nhom), x.soHo, x.tonLauNhat, x.tonTrungBinh])).toEqual([
      ["Giá đất, đơn giá bồi thường", 2, 58, 43],
      ["Chưa nhận tiền", 1, 8, 8],
      ["Chưa phân loại", 1, null, null],
    ]);
  });
  it("Excel: trang theo nhóm và chi tiết", async () => {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load((await excelVuongMac(ds, "2026-11-28")) as never);
    expect(wb.worksheets.map((w) => w.name)).toEqual(["Theo nhóm", "Chi tiết"]);
    expect(wb.getWorksheet("Theo nhóm")!.getCell("A3").value).toBe("Giá đất, đơn giá bồi thường");
    expect(wb.getWorksheet("Chi tiết")!.rowCount).toBe(1 + ds.length);
  });
});
