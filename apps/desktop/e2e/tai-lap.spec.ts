/**
 * 1.4.5 (S3): gói tái lập phương án (xuất, kiểm tra khớp, phát hiện sửa); sổ chi trả niêm phong. Dữ liệu mẫu ẩn danh.
 */
import { expect, test, type Page } from "@playwright/test";

test.setTimeout(90_000);
test.use({ viewport: { width: 1536, height: 900 } });
const loiTrang: string[] = [];
test.beforeEach(async ({ page }) => {
  loiTrang.length = 0;
  page.on("pageerror", (e) => loiTrang.push(e.message));
  page.on("dialog", (d) => void d.accept());
  await page.clock.setFixedTime(new Date("2026-11-28T09:00:00+07:00"));
  await page.addInitScript(() => {
    const w = window as unknown as { __tep: Record<string, string>; showSaveFilePicker: unknown };
    w.__tep = {};
    w.showSaveFilePicker = async (o: { suggestedName: string }) => ({
      name: o.suggestedName,
      createWritable: async () => ({
        write: async (bl: Blob) => {
          const u = new Uint8Array(await bl.arrayBuffer());
          let s = "";
          for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
          w.__tep[o.suggestedName] = btoa(s);
        },
        close: async () => undefined,
      }),
    });
  });
});
test.afterEach(() => expect(loiTrang).toEqual([]));

async function vao(p: Page, mau = true) {
  await p.goto("/");
  const o = p.locator("form input");
  await o.nth(0).fill("quantri");
  await o.nth(1).fill("Quản trị");
  await p.locator("input[type=password]").nth(0).fill("matkhau123");
  await p.locator("input[type=password]").nth(1).fill("matkhau123");
  await p.click("button[type=submit]");
  if (mau) {
    await p.getByText("Nạp dữ liệu mẫu (ẩn danh)").click();
    await expect(p.getByText(/Đang theo dõi 1 dự án/)).toBeVisible();
  }
}
async function tep(p: Page, dau: string): Promise<{ ten: string; buf: Buffer }> {
  await expect.poll(() => p.evaluate((d) => Object.keys((window as unknown as { __tep: Record<string, string> }).__tep).find((k) => k.startsWith(d)), dau)).toBeTruthy();
  const [ten, b64] = await p.evaluate((d) => { const t = (window as unknown as { __tep: Record<string, string> }).__tep; const k = Object.keys(t).find((x) => x.startsWith(d))!; return [k, t[k]!]; }, dau);
  return { ten, buf: Buffer.from(b64, "base64") };
}

test("gói tái lập: xuất bản đã phê duyệt, kiểm tra khớp; gói bị sửa báo không khớp; sổ chi niêm phong", async ({ page: p }) => {
  await vao(p);
  await p.keyboard.press("Alt+3");
  await p.getByRole("button", { name: "Chốt phương án…" }).click();
  const chot = p.locator("[role=dialog]", { hasText: "Chốt phương án" });
  await chot.getByLabel("Chọn tất cả hộ đủ điều kiện").check();
  await chot.getByRole("button", { name: "Chốt, đóng băng số liệu" }).click();
  await expect(chot).toHaveCount(0);
  await p.getByRole("button", { name: "Phê duyệt…" }).first().click();
  await p.locator("[role=dialog]").getByRole("button", { name: "Ghi nhận phê duyệt" }).click();
  await p.getByRole("button", { name: "Gói tái lập" }).first().click();
  const g = await tep(p, "Goi-tai-lap_");
  expect(g.ten.endsWith(".gpmbtl")).toBe(true);
  const chon = p.getByLabel("Chọn gói tái lập phương án");
  await chon.setInputFiles({ name: g.ten, mimeType: "application/json", buffer: g.buf });
  const kq = p.locator("[data-ket-qua-goi]");
  await expect(kq).toContainText(/Khớp: gói nguyên vẹn, tính lại \d+ hộ/);
  await p.locator("[role=dialog]").getByRole("button", { name: "Đóng" }).last().click();
  const sua = JSON.parse(g.buf.toString());
  sua.phuongAn.ho[0].tong = "1";
  await chon.setInputFiles({ name: "sua.gpmbtl", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(sua)) });
  await expect(kq).toContainText("Mã băm gói không khớp");
  await p.locator("[role=dialog]").getByRole("button", { name: "Đóng" }).last().click();

  // sổ chi trả niêm phong
  await p.locator("[role=tablist] button", { hasText: "Hộ, cá nhân" }).click();
  await p.locator("tr[data-ho-id]").first().click();
  await p.locator("[role=tab]", { hasText: "Chi trả" }).click();
  const o = (nhan: string) => p.locator(".o-nhap", { has: p.locator(`label:text-is("${nhan}")`) }).locator("input");
  await o("Số tiền (đ)").fill("1.000.000");
  await o("Chứng từ").fill("UNC 1");
  await p.getByRole("button", { name: "Thêm đợt chi" }).click();
  await expect(p.locator("[data-so-chi]")).toContainText("1 đợt đã niêm phong, khớp");
});
