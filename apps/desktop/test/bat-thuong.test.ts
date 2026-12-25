import { describe, expect, it } from "vitest";
import { D } from "@gpmb/core";
import { chiMucThua, nguongTren, phanVi, ratSoatBatThuong } from "../src/bat-thuong";
import type { DuAn, Ho, TaiSan } from "../src/mo-hinh";
import type { KetQuaHo } from "../src/tinh-ho";

const duAn = (id: string, xa = "Xã Chiềng Mung", them: Partial<DuAn> = {}) => ({ id, ten: "Dự án " + id, xa, ...them }) as unknown as DuAn;
const ho = (id: string, duAnId: string, thua: { soTo: string; soThua: string; dt: string; loaiDat?: string; loaiDatBanDo?: string }[], taiSan: Partial<TaiSan>[] = []): Ho =>
  ({
    id, duAnId, ma: id, ten: "Hộ " + id, thua: thua.map((t, i) => ({ id: `${id}-t${i}`, soTo: t.soTo, soThua: t.soThua, loaiDat: t.loaiDat ?? "CLN", dienTich: t.dt, dienTichThuHoi: t.dt, ...(t.loaiDatBanDo ? { loaiDatBanDo: t.loaiDatBanDo } : {}) })),
    taiSan: taiSan.map((x, i) => ({ id: `${id}-ts${i}`, thuaId: `${id}-t0`, dot: 1, ten: "Xoài", loai: "CAY", maDonGia: "I.14.a", donVi: "cây", donGia: "100000", soLuong: "10", matDoHa: null, ...x })),
  }) as unknown as Ho;
const kq0 = { tatCa: [] } as unknown as KetQuaHo;
const voiTien = (tien: string) => ({ tatCa: [{ taiSanId: "x", dong: { thanhTien: D(tien) } }] }) as unknown as KetQuaHo;

describe("1.4.5 (S1) — rà soát bất thường", () => {
  it("phân vị, ngưỡng Q3 + 3×IQR; chưa đủ 8 mẫu hoặc IQR = 0 thì không xét", () => {
    expect(phanVi([1, 2, 3, 4, 5].map((x) => D(x)), 0.25).toString()).toBe("2");
    const ng = nguongTren([1, 2, 3, 4, 5, 6, 7, 8].map((x) => D(x)))!;
    expect(ng.q3.toString()).toBe("6.25");
    expect(ng.nguong.toString()).toBe("16.75");
    expect(nguongTren([1, 2, 3].map((x) => D(x)))).toBeNull();
    expect(nguongTren(Array(9).fill(D(5)))).toBeNull();
  });

  it("mật độ cây cao bất thường: 1 thửa 500 cây/100 m² giữa 9 thửa 9–13 cây/100 m²", () => {
    const d = duAn("A");
    const hs = [...Array(9).keys()].map((i) => ho(`h${i}`, "A", [{ soTo: "1", soThua: String(i + 1), dt: "100" }], [{ soLuong: String(9 + (i % 5)) }]));
    hs.push(ho("x", "A", [{ soTo: "1", soThua: "99", dt: "100" }], [{ soLuong: "500" }]));
    const r = ratSoatBatThuong(d, hs.map((h) => ({ h, k: kq0 })));
    expect(r.filter((x) => x.quyTac === "LECH_MAT_DO").map((x) => x.h.id)).toEqual(["x"]);
    expect(r[0]!.noiDung).toContain("50.000 cây/ha");
  });

  it("tài sản không bồi thường (khongBtHt) và cây tính theo m² không đưa vào so sánh mật độ", () => {
    const hs = [...Array(9).keys()].map((i) => ho(`h${i}`, "A", [{ soTo: "1", soThua: String(i + 1), dt: "100" }], [{ soLuong: String(9 + (i % 5)) }]));
    hs.push(ho("x", "A", [{ soTo: "1", soThua: "99", dt: "100" }], [{ soLuong: "500", khongBtHt: { lyDo: "Tạo lập vi phạm", canCu: "BB" } } as Partial<TaiSan>]));
    hs.push(ho("y", "A", [{ soTo: "1", soThua: "98", dt: "100" }], [{ soLuong: "500", donVi: "m²" }]));
    expect(ratSoatBatThuong(duAn("A"), hs.map((h) => ({ h, k: kq0 })))).toEqual([]);
  });

  it("giá trị tài sản / m² thu hồi cao bất thường", () => {
    const hs = [...Array(9).keys()].map((i) => ho(`h${i}`, "A", [{ soTo: "1", soThua: String(i + 1), dt: "1000" }]));
    const kq = hs.map((h, i) => ({ h, k: voiTien(String(1_000_000 + i * 100_000)) }));
    const x = ho("x", "A", [{ soTo: "1", soThua: "99", dt: "1000" }]);
    kq.push({ h: x, k: voiTien("90000000") });
    expect(ratSoatBatThuong(duAn("A"), kq).filter((y) => y.quyTac === "LECH_GIA_TRI").map((y) => y.h.id)).toEqual(["x"]);
  });

  it("thửa đã có ở dự án khác cùng xã (bỏ số 0 đầu, tiền tố xã); khác xã, dự án tập huấn, thùng rác thì không", () => {
    const A = duAn("A"), B = duAn("B", "Chiềng Mung"), C = duAn("C", "Xã Mường Bon"), T = duAn("T", "Xã Chiềng Mung", { tapHuan: true });
    const a = ho("a", "A", [{ soTo: "05", soThua: "12", dt: "100" }]);
    const b = ho("b", "B", [{ soTo: "5", soThua: "012", dt: "50" }]);
    const c = ho("c", "C", [{ soTo: "5", soThua: "12", dt: "50" }]);
    const t = ho("t", "T", [{ soTo: "5", soThua: "12", dt: "50" }]);
    const xoa = { ...ho("z", "B", [{ soTo: "5", soThua: "12", dt: "50" }]), daXoa: { luc: "", nguoi: "", lyDo: "" } } as unknown as Ho;
    const cm = chiMucThua([A, B, C, T], [a, b, c, t, xoa]);
    const r = ratSoatBatThuong(A, [{ h: a, k: kq0 }], cm);
    expect(r).toHaveLength(1);
    expect(r[0]!.quyTac).toBe("THUA_DU_AN_KHAC");
    expect(r[0]!.noiDung).toContain("Dự án B — b");
  });

  it("loại đất hồ sơ khác bản đồ", () => {
    const h = ho("a", "A", [{ soTo: "1", soThua: "1", dt: "100", loaiDat: "CLN", loaiDatBanDo: "hnk" }, { soTo: "1", soThua: "2", dt: "100", loaiDat: "LUC", loaiDatBanDo: "LUC" }]);
    const r = ratSoatBatThuong(duAn("A"), [{ h, k: kq0 }]);
    expect(r.map((x) => x.quyTac)).toEqual(["LOAI_DAT_BD"]);
    expect(r[0]!.noiDung).toContain("CLN, trên bản đồ HNK");
  });
});
