import { describe, expect, it } from "vitest";
import cs0 from "../../../policy/goi/sonla-2026-03-31.json";
import { dinhDang, type BoChinhSach } from "@gpmb/core";
import { taoDuAnMau } from "../src/du-lieu-mau";
import { tinhHo } from "../src/tinh-ho";
import { taiLieuPhieuTraCuu } from "../src/van-ban/phieu-tra-cuu";
import { taoHtmlIn } from "../src/van-ban/tai-lieu-don-gian";

const cs = cs0 as unknown as BoChinhSach;

describe("M-3 — phiếu tra cứu cho hộ dân", () => {
  it("thửa, khoản theo nhóm, tổng được nhận khớp kết quả tính, tiến độ, nơi liên hệ, ghi chú tạm tính", () => {
    const { duAn, ho } = taoDuAnMau();
    const h = { ...ho[0]!, banGiao: { ngay: "2026-11-02" } } as typeof ho[0];
    const kq = tinhHo(cs, duAn, h);
    const tl = taiLieuPhieuTraCuu(duAn, h, kq, { ten: "UBND xã Thử", diaChi: "Bản A", dienThoai: "0212 000 000" } as never, new Date("2026-11-28T00:00:00"));
    const html = taoHtmlIn(tl);
    expect(html).toContain("PHIẾU THÔNG TIN BỒI THƯỜNG, HỖ TRỢ, TÁI ĐỊNH CƯ");
    expect(html).toContain(`mã hồ sơ ${h.ma}`);
    expect(html).toContain(dinhDang(kq.conLai, 0));
    expect(html).toContain("Thông báo thu hồi đất");
    expect(html).toContain("Đã bàn giao");
    expect(html).toContain("UBND xã Thử");
    expect(html).toContain("Điện thoại: 0212 000 000");
    expect(html).toContain("giá trị chính thức theo quyết định phê duyệt phương án");
    const bang = tl.khoi.find((k) => k.loai === "bang" && k.cot[0]!.ten === "Khoản");
    expect(bang && bang.loai === "bang" && bang.dong.length).toBeGreaterThan(1);
  });
  it("không có đơn vị sử dụng → ghi chung đơn vị thực hiện bồi thường", () => {
    const { duAn, ho } = taoDuAnMau();
    const tl = taiLieuPhieuTraCuu(duAn, ho[0]!, tinhHo(cs, duAn, ho[0]!), null);
    expect(taoHtmlIn(tl)).toContain("Đơn vị thực hiện bồi thường, hỗ trợ, tái định cư của dự án");
  });
});

describe("M-3 — phiếu dạng Word", () => {
  it("tạo được tệp Word, có tiêu đề phiếu", async () => {
    const PizZip = (await import("pizzip")).default;
    const { taoDocx } = await import("../src/van-ban/tai-lieu-don-gian");
    const { duAn, ho } = taoDuAnMau();
    const docx = taoDocx(taiLieuPhieuTraCuu(duAn, ho[0]!, tinhHo(cs, duAn, ho[0]!), null));
    expect(new PizZip(docx).file("word/document.xml")!.asText()).toContain("PHIẾU THÔNG TIN BỒI THƯỜNG");
  });
});
