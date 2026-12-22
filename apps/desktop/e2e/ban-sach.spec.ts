/**
 * Nhánh bản sạch (claude/ban-sach): không màn khóa, không giới hạn số dự án, không ghi tác giả/bản quyền, không thẻ cập nhật.
 * Bật chế độ kiểm màn khóa ("gpmb-e2e-khoa" = "1") vẫn vào thẳng phần mềm.
 */
import { expect, test } from "@playwright/test";

const loiTrang: string[] = [];
test.beforeEach(async ({ page }) => {
  loiTrang.length = 0;
  page.on("pageerror", (e) => loiTrang.push(e.message));
  await page.addInitScript(() => window.localStorage.setItem("gpmb-e2e-khoa", "1"));
});
test.afterEach(() => expect(loiTrang).toEqual([]));

test("bản sạch: không khóa, không ghi bản quyền, không tự cập nhật", async ({ page: p }) => {
  await p.goto("/");
  await expect(p.locator("body")).not.toContainText("©");
  const o = p.locator("form input");
  await o.nth(0).fill("quantri");
  await o.nth(1).fill("Quản trị");
  await p.locator("input[type=password]").nth(0).fill("matkhau123");
  await p.locator("input[type=password]").nth(1).fill("matkhau123");
  await p.click("button[type=submit]");
  await expect(p.locator("[data-man-khoa]")).toHaveCount(0);
  await p.getByText("Nạp dữ liệu mẫu (ẩn danh)").click();
  await expect(p.getByText(/Đang theo dõi 1 dự án/)).toBeVisible();
  await expect(p.locator("body")).not.toContainText(/bản quyền|©|Tùng Lâm|0987559092|kích hoạt/i);
  await p.getByRole("button", { name: "Giới thiệu", exact: true }).click();
  const hop = p.locator("[role=dialog]", { hasText: "Phần mềm hỗ trợ bồi thường" });
  await expect(hop).toBeVisible();
  await expect(hop).toBeVisible();
  // bỏ qua mục "Những thay đổi" (ghi chú phiên bản có thể nhắc tới cập nhật, kích hoạt — không phải chức năng của bản sạch)
  const chu = await hop.evaluate((e) => {
    const c = e.cloneNode(true) as HTMLElement;
    for (const d of c.querySelectorAll("details")) if (d.querySelector("summary")?.textContent?.includes("Những thay đổi")) d.remove();
    return c.textContent ?? "";
  });
  expect(chu).toContain("Phiên bản");
  expect(chu).not.toMatch(/bản quyền|©|Tùng Lâm|0987559092|kích hoạt|Cập nhật phần mềm/i);
  await expect(hop.locator(".the-cap-nhat")).toHaveCount(0);
});
