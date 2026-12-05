import { describe, expect, it } from "vitest";
import { docPhieuYeuCau, loiYeuCau, taoPhieuYeuCau, type YeuCauMa } from "../src/yeu-cau-ma";

const y: YeuCauMa = { v: 1, maCaiDat: "ABCD-EFGH-JKLM-NPQR", donVi: "UBND xã Thử (giả định)", nguoiLienHe: "Nguyễn Văn A", dienThoai: "0912 345 678", soDuAn: 5, ghiChu: "Dùng cho 2 máy", phienBan: "1.3.9", ngay: "2026-12-05" };

describe("1.3.9 — phiếu yêu cầu cấp mã", () => {
  it("phần chữ đọc được; dòng mã hóa đọc lại đúng (kể cả tiếng Việt), chịu được xuống dòng khi dán qua Zalo", () => {
    const p = taoPhieuYeuCau(y);
    expect(p).toContain("Mã cài đặt: ABCD-EFGH-JKLM-NPQR");
    expect(p).toContain("Số dự án đề nghị: 5");
    expect(p).toContain("Ngày: 05/12/2026");
    expect(docPhieuYeuCau(p)).toEqual(y);
    expect(docPhieuYeuCau(`Chào anh,\n${p}\nCảm ơn`.replace(/(#GPMB-YC1:.{20})/, "$1\n"))).toEqual(y);
    expect(docPhieuYeuCau("không có phiếu")).toBeNull();
    expect(docPhieuYeuCau("#GPMB-YC1:@@@")).toBeNull();
  });
  it("kiểm nhập: mã cài đặt, đơn vị, điện thoại, số dự án", () => {
    expect(loiYeuCau(y)).toBeNull();
    expect(loiYeuCau({ ...y, maCaiDat: "" })).toMatch(/mã cài đặt/);
    expect(loiYeuCau({ ...y, donVi: " " })).toMatch(/đơn vị/);
    expect(loiYeuCau({ ...y, dienThoai: "12" })).toMatch(/điện thoại/);
    expect(loiYeuCau({ ...y, soDuAn: 0 })).toMatch(/Số dự án/);
    expect(loiYeuCau({ ...y, soDuAn: null })).toBeNull();
  });
});
