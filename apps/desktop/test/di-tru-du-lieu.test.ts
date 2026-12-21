/**
 * 1.4.3 (KT-4) — Kiểm thử di trú dữ liệu: mỗi phiên bản để lại một bản sao lưu mẫu cố định (dữ liệu mẫu ẩn danh) trong
 * test/mau-sao-luu/ kèm số tiền đã tính lúc đó. Mọi phiên bản sau phải đọc được, khôi phục được các tệp này và tính ra
 * ĐÚNG số tiền cũ — nâng cấp phần mềm không được làm mất hồ sơ hay lặng lẽ đổi số đã trình duyệt.
 * Không xóa tệp mẫu cũ. Thêm tệp mẫu cho phiên bản mới: GPMB_TAO_SAO_LUU_MAU=1 npx vitest run test/di-tru-du-lieu.test.ts
 * Nếu một thay đổi chính sách CÓ CHỦ Ý làm đổi số tiền: sửa tệp .json kỳ vọng kèm ghi chú căn cứ ở trường "ghiChu".
 */
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { taoKhoBoNho } from "../src/kho";
import { taoDuAnMau } from "../src/du-lieu-mau";
import { dienTapKhoiPhuc, docBanSaoLuu, khoiPhuc, taoBanSaoLuu } from "../src/sao-luu";
import { BO_CHINH_SACH } from "../src/du-lieu";
import { tinhHoMoi, type CotTongHop } from "../src/tinh-ho";
import goiUngDung from "../package.json";

const THU_MUC = join(__dirname, "mau-sao-luu");
interface KyVong { ungDung: string; ghiChu?: string; ho: { ma: string; tongLamTron: string; theoCot: Record<CotTongHop, string> }[] }

async function tinhTuBanSaoLuu(bytes: Uint8Array) {
  const kho = taoKhoBoNho();
  await khoiPhuc(kho, await docBanSaoLuu(bytes), "THAY_THE");
  const kq: KyVong["ho"] = [];
  for (const d of await kho.dsDuAn()) {
    const cs = BO_CHINH_SACH[d.boChinhSach];
    if (!cs) throw new Error(`Không còn bộ chính sách "${d.boChinhSach}" mà dự án trong bản sao lưu cũ dùng`);
    for (const h of (await kho.dsHo(d.id)).sort((a, b) => a.ma.localeCompare(b.ma))) {
      const r = tinhHoMoi(cs, d, h);
      kq.push({ ma: h.ma, tongLamTron: r.tong.tongLamTron.toString(), theoCot: Object.fromEntries(Object.entries(r.theoCot).map(([k, v]) => [k, v.toString()])) as KyVong["ho"][number]["theoCot"] });
    }
  }
  return kq;
}

describe("KT-4 — di trú dữ liệu từ bản sao lưu của các phiên bản trước", () => {
  if (process.env.GPMB_TAO_SAO_LUU_MAU === "1") {
    it("tạo bản sao lưu mẫu cho phiên bản hiện tại", async () => {
      const kho = taoKhoBoNho();
      const { duAn, ho } = taoDuAnMau();
      await kho.luuDuAn(duAn);
      for (const h of ho) await kho.luuHo(h);
      await kho.luuBanDo(duAn.id, new Uint8Array([8, 9, 1, 2]));
      const { bytes } = await taoBanSaoLuu(kho, goiUngDung.version);
      const ten = `v${goiUngDung.version}`;
      writeFileSync(join(THU_MUC, `${ten}.gpmb`), bytes);
      const kv: KyVong = { ungDung: goiUngDung.version, ho: await tinhTuBanSaoLuu(bytes) };
      writeFileSync(join(THU_MUC, `${ten}.json`), JSON.stringify(kv, null, 2) + "\n");
    });
  }

  const tep = existsSync(THU_MUC) ? readdirSync(THU_MUC).filter((f) => f.endsWith(".gpmb")).sort() : [];
  it("có ít nhất một bản sao lưu mẫu", () => expect(tep.length).toBeGreaterThan(0));

  for (const f of tep) {
    it(`${f}: đọc, khôi phục, diễn tập khôi phục được và tính ra đúng số tiền cũ`, async () => {
      const bytes = new Uint8Array(readFileSync(join(THU_MUC, f)));
      const kv = JSON.parse(readFileSync(join(THU_MUC, f.replace(/\.gpmb$/, ".json")), "utf8")) as KyVong;
      const ban = await docBanSaoLuu(bytes);
      await dienTapKhoiPhuc(bytes, ban.thongTin);
      expect(await tinhTuBanSaoLuu(bytes)).toEqual(kv.ho);
    });
  }
});

describe("KT-4 — diễn tập khôi phục", () => {
  it("khớp số bản ghi thì trả kết quả; tệp bị sửa hoặc số bản ghi lệch thì báo lỗi", async () => {
    const kho = taoKhoBoNho();
    const { duAn, ho } = taoDuAnMau();
    await kho.luuDuAn(duAn);
    for (const h of ho) await kho.luuHo(h);
    const { bytes, thongTin } = await taoBanSaoLuu(kho);
    expect(await dienTapKhoiPhuc(bytes, thongTin)).toEqual({ soDuAn: 1, soHo: 2, soBanDo: 0 });
    await expect(dienTapKhoiPhuc(bytes, { ...thongTin, soHo: 3 })).rejects.toThrow(/không khớp: soHo 2\/3/);
    const hong = bytes.slice(); hong[Math.floor(hong.length / 2)]! ^= 0xff;
    await expect(dienTapKhoiPhuc(hong, thongTin)).rejects.toThrow();
  });
});
