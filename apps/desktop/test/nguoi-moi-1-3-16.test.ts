/** docs/24 — N-07: chữ "dự án" lặp khi tên dự án bắt đầu bằng "Dự án"; Thông báo thu hồi không tự dẫn chính nó làm căn cứ. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import PizZip from "pizzip";
import cs0 from "../../../policy/goi/sonla-2026-03-31.json";
import type { BoChinhSach } from "@gpmb/core";
import { tinhHo } from "../src/tinh-ho";
import { taoDuAnMau } from "../src/du-lieu-mau";
import { DANH_MUC_MAU, tepMau } from "../src/van-ban/danh-muc";
import { ghepDuLieu, thongTinChungMacDinh } from "../src/van-ban/du-lieu";
import { boLapDuAn, dienMau } from "../src/van-ban/dien-mau";

const cs = cs0 as unknown as BoChinhSach;
const chu = (u8: Uint8Array) => new PizZip(u8).file("word/document.xml")!.asText().replace(/<[^>]+>/g, "");

describe("N-07 (docs/24)", () => {
  it("boLapDuAn: bỏ chữ lặp trong cùng đoạn, giữ nguyên khi khác đoạn văn", () => {
    expect(boLapDuAn("<w:t>thực hiện dự án Dự án mẫu</w:t>")).toBe("<w:t>thực hiện dự án mẫu</w:t>");
    expect(boLapDuAn('<w:t>dự án</w:t></w:r><w:r><w:t xml:space="preserve"> Dự án Đường nối</w:t>')).toBe('<w:t>dự án</w:t></w:r><w:r><w:t xml:space="preserve"> Đường nối</w:t>');
    expect(boLapDuAn("<w:t>TÊN DỰ ÁN</w:t></w:r></w:p><w:p><w:r><w:t> Dự án A</w:t>")).toContain("Dự án A");
    expect(boLapDuAn("<w:t>các dự án khác</w:t>")).toBe("<w:t>các dự án khác</w:t>");
  });

  const { duAn, ho } = taoDuAnMau();
  const ds = ho.map((h) => ({ h, k: tinhHo(cs, duAn, h) }));
  for (const ma of ["01", "08"])
    it(`Mẫu ${ma}: không còn "dự án Dự án"${ma === "01" ? ", không tự dẫn Thông báo thu hồi" : ""}`, async () => {
      const m = DANH_MUC_MAU.find((x) => x.ma === ma)!;
      const du = ghepDuLieu({ mau: m, duAn, ds, ho: ma === "01" ? ds[0] : undefined, chung: thongTinChungMacDinh(duAn), rieng: {}, so: "", ngayKy: "" });
      const t = chu(await dienMau(readFileSync(new URL(`../public/mau-van-ban/${tepMau(m)}`, import.meta.url)), du));
      expect(t).not.toMatch(/dự án Dự án/i);
      if (ma === "01") expect(t).not.toMatch(/Căn cứ Thông báo thu hồi đất/);
    });
});
