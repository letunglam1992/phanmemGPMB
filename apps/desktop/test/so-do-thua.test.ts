import { describe, expect, it } from "vitest";
import type { ThuaBanDo } from "@gpmb/gis";
import type { DuAn } from "../src/mo-hinh";
import type { DuLieuBanDo } from "../src/man/ban-do/du-lieu";
import { GHI_CHU_SO_DO, canhThua, soDoThuaSvg, thuHoiCuaThua } from "../src/man/ban-do/so-do-thua";

const vong = [{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 20 }, { x: 0, y: 20 }, { x: 0, y: 0 }];
const tb: ThuaBanDo = { ma: "T1-5", soTo: "1", soThua: "5", loaiDatBanDo: "ONT", dienTichGhi: null, dienTichHinhHoc: 600, chuSuDung: null, vong: [vong], tamNhan: { x: 15, y: 10 }, nhan: [], co: [] };
const dl = { kq: { thua: [tb], vungGpmb: [] } } as unknown as DuLieuBanDo;
const da = (banDo: Partial<NonNullable<DuAn["banDo"]>>) => ({ banDo }) as unknown as DuAn;

describe("BĐ-13 — sơ đồ thửa của hộ", () => {
  it("cạnh vòng ngoài: bỏ điểm trùng cuối, số hiệu đỉnh, chiều dài", () => {
    expect(canhThua(vong).map((c) => [c.tu, c.den, c.dai])).toEqual([[1, 2, 30], [2, 3, 20], [3, 4, 30], [4, 1, 20]]);
  });
  it("phần thu hồi: giao với ranh nhập; thửa đã chọn = toàn bộ; không có ranh = null", () => {
    const r = thuHoiCuaThua(dl, da({ ranhNhap: [{ id: "r", ten: "x", vong: [[{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 20 }, { x: 0, y: 20 }, { x: 0, y: 0 }]] }] as never }), tb);
    expect(Math.round(r!.dienTichThuHoi)).toBe(200);
    expect(r!.phamVi).toBe("MOT_PHAN");
    expect(thuHoiCuaThua(dl, da({ thuaChon: ["T1-5"] }), tb)!.phamVi).toBe("TOAN_BO");
    expect(thuHoiCuaThua(dl, da({}), tb)).toBeNull();
  });
  it("SVG có tiêu đề, diện tích, chiều dài cạnh, phần thu hồi và ghi chú không phải trích lục", () => {
    const th = thuHoiCuaThua(dl, da({ ranhNhap: [{ id: "r", ten: "x", vong: [[{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 20 }, { x: 0, y: 20 }, { x: 0, y: 0 }]] }] as never }), tb);
    const s = soDoThuaSvg(tb, th, { tieuDe: "Sơ đồ thửa 5 tờ 1 — Hộ HS001" });
    expect(s.startsWith("<svg")).toBe(true);
    expect(s).toContain("Sơ đồ thửa 5 tờ 1 — Hộ HS001");
    expect(s).toContain("DT hình học 600,0 m²; phần thu hồi (hình học) 200,0 m²");
    expect(s).toContain(">30,00<");
    expect(s).toContain(">20,00<");
    expect(s).toContain('fill="url(#gach)"');
    expect(s).toContain(GHI_CHU_SO_DO);
  });
});

describe("BĐ-13 — nối sơ đồ vào cuối văn bản Word", () => {
  it("sang trang, tiêu đề, mỗi ảnh một đoạn; XML hợp lệ; không có ảnh thì giữ nguyên", async () => {
    const { readFileSync, readdirSync } = await import("node:fs");
    const PizZip = (await import("pizzip")).default;
    const { noiAnhCuoiDocx } = await import("../src/van-ban/chen-anh");
    const thuMuc = new URL("../public/mau-van-ban/", import.meta.url);
    const ten = readdirSync(thuMuc).find((f) => f.endsWith(".docx"))!;
    const docx = new Uint8Array(readFileSync(new URL(ten, thuMuc)));
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
    expect(noiAnhCuoiDocx(docx, [])).toBe(docx);
    const out = noiAnhCuoiDocx(docx, [{ png, rongCm: 16, caoCm: 12, ten: "a" }, { png, rongCm: 16, caoCm: 12, ten: "b" }], "SƠ ĐỒ THỬA ĐẤT");
    const z = new PizZip(out);
    const xml = z.file("word/document.xml")!.asText();
    expect(xml).toContain('<w:br w:type="page"/>');
    expect(xml).toContain("SƠ ĐỒ THỬA ĐẤT");
    expect(xml.match(/<w:drawing>/g)!.length).toBeGreaterThanOrEqual(2);
    expect(xml).not.toContain("SO_DO_THUA_");
    expect(xml.lastIndexOf("<w:drawing>")).toBeLessThan(xml.lastIndexOf("<w:sectPr"));
    const { DOMParser } = await import("@xmldom/xmldom");
    const loi: string[] = [];
    new DOMParser({ onError: (_l: string, m: string) => void loi.push(m) }).parseFromString(xml, "text/xml");
    expect(loi).toEqual([]);
  });
});
