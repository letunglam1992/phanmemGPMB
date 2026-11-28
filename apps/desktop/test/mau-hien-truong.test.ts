import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { taoDuAnMau } from "../src/du-lieu-mau";
import { docTepNhap, taoMauHienTruong } from "../src/nhap-excel";

describe("M-4 — mẫu kiểm đếm hiện trường, ảnh kèm", () => {
  it("mẫu điền sẵn mã hộ, tờ, thửa có DT thu hồi; nhập lại: dòng chưa điền bỏ qua, dòng đã điền thành tài sản, ảnh theo tên tệp", async () => {
    const { duAn, ho } = taoDuAnMau();
    const mau = await taoMauHienTruong(duAn, ho);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(mau as never);
    const ws = wb.getWorksheet("KiemDem")!;
    const soThuaTh = ho.flatMap((h) => h.thua).filter((t) => Number(t.dienTichThuHoi || 0) > 0).length;
    expect(ws.rowCount).toBe(1 + soThuaTh);
    expect(String(ws.getCell(1, 8).value)).toContain("Ảnh hiện trường");
    // tổ kiểm đếm ghi một dòng: mã đơn giá lấy từ danh mục trong chính tệp mẫu
    const dm = wb.getWorksheet("DanhMucDonGia")!;
    const maDg = String(dm.getCell(2, 1).value);
    const r2 = ws.getRow(2);
    r2.getCell(4).value = maDg;
    r2.getCell(5).value = 3;
    r2.getCell(8).value = "IMG_001.jpg; IMG_002.jpg";
    const kq = await docTepNhap(new Uint8Array(await wb.xlsx.writeBuffer()), duAn, ho, "hien-truong.xlsx");
    expect(kq.loi.filter((l) => l.muc === "LOI")).toEqual([]);
    expect(kq.dem.kiemDem).toBe(1);
    expect(kq.anh).toEqual([{ maHo: String(r2.getCell(1).value), ten: "IMG_001.jpg", dong: 2 }, { maHo: String(r2.getCell(1).value), ten: "IMG_002.jpg", dong: 2 }]);
  });
});
