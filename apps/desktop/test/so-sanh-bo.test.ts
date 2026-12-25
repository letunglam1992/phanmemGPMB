import { describe, expect, it } from "vitest";
import a from "../../../policy/goi/sonla-2026-03-31.json";
import b from "../../../policy/goi/sonla-2026-10-06.json";
import { soSanhBangGiaDat, soSanhDonGia, soSanhThamSo } from "../src/so-sanh-bo";
import type { BangGiaDat, DongDonGia } from "../src/du-lieu";

describe("1.4.5 (S5) — so sánh bộ chính sách", () => {
  it("hai bộ có sẵn: có khác biệt (QĐ 64/2026), không báo trường nhận diện bộ; cùng bộ không khác", () => {
    const ds = soSanhThamSo(a, b);
    expect(ds.length).toBeGreaterThan(0);
    expect(ds.some((d) => d.khoa === "ma" || d.khoa === "ten")).toBe(false);
    expect(ds.some((d) => /hieuLucTu/.test(d.khoa))).toBe(true);
    expect(soSanhThamSo(a, structuredClone(a))).toEqual([]);
  });
  it("đối tượng, mảng theo mã: thêm, bỏ, đổi", () => {
    const ds = soSanhThamSo({ x: { y: "1", z: [{ ma: "A", v: 1 }, { ma: "B", v: 2 }] } }, { x: { y: "2", z: [{ ma: "B", v: 3 }, { ma: "C", v: 1 }] }, moi: true });
    expect(ds.map((d) => `${d.loai} ${d.khoa}`).sort()).toEqual(["BO x.z[ma=A]", "DOI x.y", "DOI x.z[ma=B].v", "THEM moi", "THEM x.z[ma=C]"]);
  });
  it("đơn giá theo nguồn + mã; giá đất theo xã, loại đất / tuyến", () => {
    const r = (ma: string, donGia: number): DongDonGia => ({ nguon: "QĐ32", ma, nhom: "", ten: "Nhà " + ma, donVi: "m²", donGia, matDo: null, trang: 1 });
    expect(soSanhDonGia([r("1", 100), r("2", 5)], [r("1", 120), r("3", 7)]).map((d) => d.loai).sort()).toEqual(["BO", "DOI", "THEM"]);
    const bg = (gia: number, vt: number) => ({ van_ban: "", danh_muc_xa: [], dat_nong_nghiep: [{ bang: "02", stt: 1, xa: "Xã A", loai_dat: "CLN", gia }], dat_o: [{ bang: "05", loai_dat: "ONT", xa: "Xã A", stt: "1", nhom: "", tuyen: "QL6", vt: [vt, null], canh_bao: [] }], dat_tmdv: [], dat_skc: [], dat_kcn_ccn: [] }) as unknown as BangGiaDat;
    const ds = soSanhBangGiaDat(bg(54, 2000), bg(60, 2000));
    expect(ds).toEqual([{ nhom: "Giá đất nông nghiệp", khoa: "Xã A — CLN", loai: "DOI", cu: "54 nghìn đ/m²", moi: "60 nghìn đ/m²" }]);
    expect(soSanhBangGiaDat(bg(54, 2000), bg(54, 2100))[0]).toMatchObject({ nhom: "Giá đất ở", moi: "VT1 2100, VT2 —" });
  });
});
