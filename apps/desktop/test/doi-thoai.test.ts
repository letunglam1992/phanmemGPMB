import { describe, expect, it } from "vitest";
import { demYKien, hanDoiThoai, trangThaiDoiThoai } from "../src/doi-thoai";
import { LICH_TRONG } from "../src/lich-lam-viec";

describe("Ý kiến về phương án, đối thoại — điểm a khoản 3 Điều 87 LĐĐ 2024 (1.0.6)", () => {
  it("lấy ý kiến trước 01/01/2026: hạn 60 ngày (điểm a k3 Đ87 LĐĐ); ngày cuối rơi vào ngày nghỉ thì sang ngày làm việc tiếp theo", () => {
    expect(hanDoiThoai("2025-09-05", LICH_TRONG)).toBe("2025-11-04"); // thứ Ba
    expect(hanDoiThoai("2025-09-02", LICH_TRONG)).toBe("2025-11-03"); // 01/11/2025 thứ Bảy → thứ Hai 03/11
    expect(hanDoiThoai("2025-12-31", LICH_TRONG)).toBe("2026-03-02"); // 01/3/2026 Chủ nhật → thứ Hai
  });
  it("lấy ý kiến từ 01/01/2026: không quá 30 ngày (điểm b k9 Đ3 NQ 254/2025/QH15)", () => {
    expect(hanDoiThoai("2026-01-01", LICH_TRONG)).toBe("2026-02-02"); // 31/01/2026 thứ Bảy → thứ Hai 02/02
    expect(hanDoiThoai("2026-09-05", LICH_TRONG)).toBe("2026-10-05"); // thứ Hai
    expect(hanDoiThoai("2026-09-01", LICH_TRONG)).toBe("2026-10-01"); // thứ Năm
    expect(hanDoiThoai("2026-09-03", LICH_TRONG)).toBe("2026-10-05"); // 03/10 thứ Bảy → thứ Hai 05/10
  });
  it("trạng thái: chưa ghi, không cần (đồng ý/ý kiến khác), cần đối thoại, quá hạn, đã đối thoại", () => {
    expect(trangThaiDoiThoai(undefined, "2026-10-01", LICH_TRONG).tt).toBe("CHUA_GHI");
    expect(trangThaiDoiThoai({ ngayLay: "2026-09-01" }, "2026-10-01", LICH_TRONG).tt).toBe("CHUA_GHI");
    expect(trangThaiDoiThoai({ loai: "DONG_Y" }, "2026-10-01", LICH_TRONG).tt).toBe("KHONG_CAN");
    expect(trangThaiDoiThoai({ loai: "KHAC" }, "2026-10-01", LICH_TRONG).tt).toBe("KHONG_CAN");
    const kd = { loai: "KHONG_DONG_Y" as const, ngayLay: "2026-09-01" };
    expect(trangThaiDoiThoai(kd, "2026-10-01", LICH_TRONG)).toEqual({ tt: "CAN_DOI_THOAI", han: "2026-10-01" });
    expect(trangThaiDoiThoai(kd, "2026-10-02", LICH_TRONG).tt).toBe("QUA_HAN");
    expect(trangThaiDoiThoai({ loai: "KHONG_DONG_Y" }, "2027-01-01", LICH_TRONG).tt).toBe("CAN_DOI_THOAI"); // chưa có ngày lấy ý kiến → chưa tính hạn
    expect(trangThaiDoiThoai({ ...kd, doiThoai: [{ ngay: "2026-09-10", ketQua: "CON_Y_KIEN" }, { ngay: "2026-09-25", ketQua: "THONG_NHAT" }] }, "2026-12-01", LICH_TRONG).tt).toBe("DA_THONG_NHAT");
    expect(trangThaiDoiThoai({ ...kd, doiThoai: [{ ngay: "2026-09-25", ketQua: "THONG_NHAT" }, { ngay: "2026-09-10", ketQua: "CON_Y_KIEN" }] }, "2026-12-01", LICH_TRONG).tt).toBe("DA_THONG_NHAT"); // lấy lần muộn nhất
  });
  it("đếm ý kiến cho biên bản lấy ý kiến", () => {
    expect(demYKien([{ yKienPA: { loai: "DONG_Y" } }, { yKienPA: { loai: "KHONG_DONG_Y" } }, { yKienPA: { loai: "KHAC" } }, { yKienPA: { ngayLay: "2026-09-01" } }, {}])).toEqual({ dongY: 1, khongDongY: 1, khac: 1, chuaGhi: 2 });
  });
});
