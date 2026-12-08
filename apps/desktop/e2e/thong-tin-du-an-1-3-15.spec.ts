/** 1.3.15: Thông tin dự án chia mục thu gọn — mặc định đóng, bấm tên mục mới mở; dòng tóm tắt; nhớ mục đang mở. Dữ liệu mẫu ẩn danh. */
import { expect, test, type Page } from "@playwright/test";

async function vao(p: Page) {
  await p.goto("/");
  const o = p.locator("form input");
  await o.nth(0).fill("quantri");
  await o.nth(1).fill("Quản trị");
  await p.locator("input[type=password]").nth(0).fill("matkhau123");
  await p.locator("input[type=password]").nth(1).fill("matkhau123");
  await p.click("button[type=submit]");
  await p.getByText("Nạp dữ liệu mẫu (ẩn danh)").click();
  await expect(p.getByText(/Đang theo dõi 1 dự án/)).toBeVisible();
}
const the = (p: Page, ten: string) => p.locator("[role=tablist] button", { hasText: ten });
const loiTrang: string[] = [];
test.beforeEach(({ page }) => {
  loiTrang.length = 0;
  page.on("pageerror", (e) => loiTrang.push(e.message));
});
test.afterEach(() => expect(loiTrang).toEqual([]));

test("Thông tin dự án: các mục thu gọn, bấm mới mở, nhớ khi quay lại", async ({ page: p }) => {
  await vao(p);
  await p.keyboard.press("Alt+3");
  await the(p, "Thông tin dự án").click();
  const ds = p.getByLabel("Các mục thông tin dự án");
  await expect(ds.locator("details.muc-gon")).toHaveCount(9);
  await expect(ds.locator("details.muc-gon[open]")).toHaveCount(0);
  await expect(p.getByLabel("Thông báo ban hành lại")).toBeHidden();
  const chung = ds.locator('details[data-muc="chung"]');
  await expect(chung.locator("summary")).toContainText("Đang triển khai");
  await chung.locator("summary").click();
  await expect(p.getByLabel("Thông báo ban hành lại")).toBeVisible();
  await expect(p.getByLabel("Hạn mức đất NN cây lâu năm")).toBeHidden();
  // quay lại thẻ khác rồi vào lại: mục đã mở vẫn mở
  await the(p, "Tổng quan dự án").click();
  await the(p, "Thông tin dự án").click();
  await expect(ds.locator("details.muc-gon[open]")).toHaveCount(1);
  await p.getByRole("button", { name: "Thu gọn tất cả" }).click();
  await expect(ds.locator("details.muc-gon[open]")).toHaveCount(0);
  await p.getByRole("button", { name: "Mở tất cả", exact: true }).click();
  await expect(ds.locator("details.muc-gon[open]")).toHaveCount(9);
});
