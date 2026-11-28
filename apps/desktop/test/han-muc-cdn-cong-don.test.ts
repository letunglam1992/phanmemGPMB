/** 1.3.6 (QD-49, VM-42): hạn mức hỗ trợ đào tạo, chuyển đổi nghề cộng dồn theo hộ, riêng từng nhóm loại đất (Điều 7 PL I QĐ 106/2025). */
import { describe, expect, it } from "vitest";
import cs0 from "../../../policy/goi/sonla-2026-10-06.json";
import { D, type BoChinhSach } from "@gpmb/core";
import { taoDuAnMau } from "../src/du-lieu-mau";
import { tinhHo } from "../src/tinh-ho";
import type { DuAn } from "../src/mo-hinh";

const cs = cs0 as unknown as BoChinhSach;

describe("Hạn mức chuyển đổi nghề cộng dồn theo hộ", () => {
  const { duAn: da0, ho } = taoDuAnMau();
  const duAn: DuAn = { ...da0, hanMucNN: null, hanMucNNLoai: { hangNam: "1000", lauNam: "2000", canCu: "khoản 1 Điều 7 Phụ lục I QĐ 106/2025/QĐ-UBND (thử)" } };
  const h0 = ho.find((h) => h.hoTro.chuyenDoiNghe && h.thua.some((t) => t.gia))!;
  const mau = h0.thua.find((t) => t.gia)!;
  const thua = (id: string, loaiDat: string, dt: string) => ({ ...mau, id, soThua: id, loaiDat, dienTich: dt, dienTichThuHoi: dt, chenhLech: undefined, khongGiayTo: undefined, phanLop: undefined });
  const c06 = (h: typeof h0) => tinhHo(cs, duAn, h).tatCa.filter((x) => x.dong.ma === "C06").map((x) => x.dong);
  const dtTinh = (d: { thamSo: Record<string, string> }) => d.thamSo["Diện tích tính"];

  it("K-1 (QD-52): hai thửa cùng nhóm vượt hạn mức (LUC 700 + LUK 600, hạn mức 1.000) → phân bổ theo tỷ lệ diện tích", () => {
    const ds = c06({ ...h0, thua: [thua("a", "LUC", "700"), thua("b", "LUK", "600")] });
    // 1.000 × 700/1.300 = 538,46…; 1.000 × 600/1.300 = 461,53…; phần 0,01 do làm tròn dồn cho thửa lớn hơn
    expect(ds.map(dtTinh)).toEqual(["538,47 m²", "461,53 m²"]);
    expect(ds[0]!.thamSo["Tổng DT thu hồi cùng nhóm đất của hộ"]).toBe("1.300,00 m²");
    expect(ds[1]!.thamSo["Phần hạn mức phân bổ cho thửa"]).toBe("461,53 m²");
    expect(ds[1]!.thamSo["Hạn mức đã tính cho thửa khác của hộ"]).toBeUndefined();
    expect(ds[1]!.canhBao.join(" ")).toMatch(/phân bổ theo tỷ lệ diện tích \(QD-52\).*phần 138,47 m² không tính/);
    // tổng diện tích tính = hạn mức
    const gia = D(mau.gia!.giaNghinDong).mul(1000);
    const tong = ds.reduce((s, d) => s.plus(d.thanhTien!), D(0));
    const heSo = ds[0]!.thanhTien!.div(gia.mul("538.47"));
    expect(tong.toString()).toBe(heSo.mul(gia).mul(1000).toString());
  });

  it("K-1: đổi thứ tự thửa không đổi kết quả từng thửa", () => {
    const xuoi = c06({ ...h0, thua: [thua("a", "LUC", "1200"), thua("b", "BHK", "100"), thua("c", "LUK", "333.33")] });
    const nguoc = c06({ ...h0, thua: [thua("c", "LUK", "333.33"), thua("b", "BHK", "100"), thua("a", "LUC", "1200")] });
    const theoThua = (ds: typeof xuoi) => Object.fromEntries(ds.map((d) => [d.noiDung, d.thanhTien!.toString()]));
    expect(theoThua(nguoc)).toEqual(theoThua(xuoi));
    expect(xuoi.map(dtTinh)).toEqual(["734,70 m²", "61,22 m²", "204,08 m²"]);
  });

  it("chưa vượt hạn mức → mỗi thửa tính đủ; khác nhóm loại đất thì hạn mức riêng", () => {
    const ds = c06({ ...h0, thua: [thua("a", "LUC", "600"), thua("b", "BHK", "400"), thua("c", "CLN", "1500")] });
    expect(ds.map(dtTinh)).toEqual(["600,00 m²", "400,00 m²", "1.500,00 m²"]);
    expect(ds.every((d) => !d.thamSo["Phần hạn mức phân bổ cho thửa"])).toBe(true);
  });

  it("hộ khác không dùng chung hạn mức", () => {
    const h1 = { ...h0, thua: [thua("a", "LUC", "900")] };
    c06({ ...h0, thua: [thua("x", "LUC", "900")] });
    expect(c06(h1).map(dtTinh)).toEqual(["900,00 m²"]);
  });
});
