import { describe, expect, it } from "vitest";
import cs0 from "../../../policy/goi/sonla-2026-03-31.json";
import type { BoChinhSach } from "@gpmb/core";
import { taoDuAnMau } from "../src/du-lieu-mau";
import { tinhHo } from "../src/tinh-ho";
import { taiLieuBangTinh } from "../src/van-ban/bang-tinh-ho";
import { dongChiTiet } from "../src/xuat-excel/chung";
import { duLieuMauExcel } from "../src/xuat-excel/mau";
import { boMaNoiBo, chuoiCanCu } from "../src/ma-noi-bo";

const cs = cs0 as unknown as BoChinhSach;
const MA = /docs\/\d|\b(?:QD|VM)-\d/;

describe("N-03 (docs/24): biểu, văn bản xuất không mang mã nội bộ QD-xx, VM-xx, docs/", () => {
  it("boMaNoiBo bỏ mã trong ngoặc, đầu câu, giữa câu", () => {
    expect(boMaNoiBo("Hạn mức cộng dồn theo hộ (QD-49): còn 10 m²")).toBe("Hạn mức cộng dồn theo hộ: còn 10 m²");
    expect(boMaNoiBo("VM-28: nhập tiền sử dụng đất")).toBe("nhập tiền sử dụng đất");
    expect(boMaNoiBo("Lựa chọn của dự án: x (VM-36)")).toBe("Lựa chọn của dự án: x");
    expect(boMaNoiBo("Khoản 2 Điều 8 NĐ 88/2024")).toBe("Khoản 2 Điều 8 NĐ 88/2024");
    expect(chuoiCanCu([{ vanBan: "NQ 152/2025/NQ-HĐND", viTri: "Bảng 02" }, { vanBan: "Quyết định nghiệp vụ QD-02", viTri: "docs/06" }])).toBe("NQ 152/2025/NQ-HĐND, Bảng 02");
  });

  const { duAn, ho } = taoDuAnMau();
  const ds = ho.map((h) => ({ h, k: tinhHo(cs, duAn, h) }));

  it("Excel phương án chi tiết, biểu mẫu Excel của dự án mẫu", () => {
    for (const { h, k } of ds) for (const d of dongChiTiet(h, k)) expect(`${d.can_cu}\n${d.dien_giai}`).not.toMatch(MA);
    expect(JSON.stringify(duLieuMauExcel(duAn, ds))).not.toMatch(MA);
  });

  it("Bảng tính, giải trình hộ (Word/in)", () => {
    for (const { h, k } of ds) expect(JSON.stringify(taiLieuBangTinh(duAn, h, k).khoi)).not.toMatch(MA);
  });
});
