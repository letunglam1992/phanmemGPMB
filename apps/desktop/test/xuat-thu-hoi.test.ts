import { describe, expect, it } from "vitest";
import { CAU_HINH_MAC_DINH, docDgn, dungThua, type DienTichThuHoi, type ThuaBanDo } from "@gpmb/gis";
import { chuDxf, dxfThuHoi, geoJsonThuHoi, type ThuaXuat } from "../src/man/ban-do/xuat-thu-hoi";

const vuong = (x: number, y: number, a: number) => [{ x, y }, { x: x + a, y }, { x: x + a, y: y + a }, { x, y: y + a }];
const thua = (ma: string, soThua: string, x: number): ThuaBanDo => ({
  ma, soTo: "12", soThua, loaiDatBanDo: "LUC", dienTichGhi: null, dienTichHinhHoc: 400, chuSuDung: "Nguyễn Văn A", vong: [vuong(x, 0, 20)], tamNhan: { x: x + 10, y: 10 }, nhan: [], co: [],
});
const th = (ma: string, dt: number, x: number, a: number): DienTichThuHoi => ({ ma, dienTichHinhHoc: 400, dienTichThuHoi: dt, phamVi: dt >= 400 ? "TOAN_BO" : "MOT_PHAN", vongThuHoi: dt ? [[vuong(x, 0, a)]] : [] });
const ds: ThuaXuat[] = [
  { thua: thua("T12-5", "5", 0), thuHoi: th("T12-5", 100, 0, 10), maHoSo: "HS001", hienTrang: "Đã kiểm đếm" },
  { thua: thua("T12-6", "6", 100), thuHoi: th("T12-6", 400, 100, 20) },
  { thua: thua("T12-7", "7", 200), thuHoi: th("T12-7", 0, 200, 0) },
];

describe("BĐ-12 — xuất thửa thu hồi GeoJSON, DXF", () => {
  it("GeoJSON: chỉ thửa có phần thu hồi; thuộc tính; vòng khép kín; không có họ tên", () => {
    const g = JSON.parse(geoJsonThuHoi(ds, "Dự án A"));
    expect(g.type).toBe("FeatureCollection");
    expect(g.features).toHaveLength(2);
    expect(g.features[0].properties).toEqual({ to: "12", thua: "5", loai_dat_bd: "LUC", dt_hinh_hoc: 400, dt_thu_hoi: 100, pham_vi: "MOT_PHAN", ma_ho_so: "HS001", hien_trang: "Đã kiểm đếm" });
    const vong = g.features[0].geometry.coordinates[0][0];
    expect(vong).toHaveLength(5);
    expect(vong[0]).toEqual(vong[4]);
    expect(JSON.stringify(g)).not.toContain("Nguyễn");
  });
  it("DXF R12 đọc lại được bằng bộ đọc của phần mềm: 2 vùng thu hồi dựng lại đúng diện tích", () => {
    const chu = dxfThuHoi(ds);
    expect(chu).toContain("AC1009");
    const ban = docDgn(new TextEncoder().encode(chu));
    const lop = (ban as { tenLop?: Record<number, string> }).tenLop ?? {};
    const soLop = Number(Object.entries(lop).find(([, t]) => t === "THU_HOI")?.[0]);
    const vung = ban.phanTu.filter((p) => p.lop === soLop && p.loai !== "CHU");
    expect(vung).toHaveLength(2);
    const kq = dungThua(ban, { ...CAU_HINH_MAC_DINH, ranhThua: [soLop], nhanThua: [], soThua: [], soTo: [], chuSuDung: [], ranhGpmb: [] });
    const dt = kq.thua.map((t) => Math.round(t.dienTichHinhHoc)).sort((a, b) => a - b);
    expect(dt).toEqual([100, 400]);
  });
  it("chữ tiếng Việt ghi dạng \\U+XXXX", () => {
    expect(chuDxf("Thửa 5")).toBe("Th\\U+1EED\\U+0061 5".replace("\\U+0061", "a"));
  });
});
