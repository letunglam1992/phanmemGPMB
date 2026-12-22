/**
 * 1.4.4 (M6) — tuyến lớn (≥ 2.000 thửa): diện tích thu hồi tính ở luồng nền; chọn vùng ranh GPMB vẫn ra đúng số thửa
 * trong ranh; mở lại bản đồ (tải lại trang) đọc bản dựng đã lưu. Bản vẽ tổng hợp 50 × 50 thửa (không phải dữ liệu thật).
 */
import { expect, test, type Page } from "@playwright/test";
import { VietDgn } from "../../../packages/gis/test/viet-dgn";

test.setTimeout(180_000);
const loiTrang: string[] = [];
test.beforeEach(({ page }) => {
  loiTrang.length = 0;
  page.on("pageerror", (e) => loiTrang.push(e.message));
});
test.afterEach(() => expect(loiTrang).toEqual([]));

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

/** 50 × 50 thửa 20 × 20 m; vùng ranh GPMB (lớp 30 — PL 21) phủ trọn 10 × 10 thửa đầu và một nửa cột thứ 11. */
function tuyenLon(n = 50) {
  const v = new VietDgn(1000, 1, [0, 0]);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x = 500000 + i * 20, y = 1350000 + j * 20;
      v.duongGap({ lop: 10 }, [[x, y], [x + 20, y], [x + 20, y + 20], [x, y + 20], [x, y]], 6)
        .chu({ lop: 4 }, [x + 5, y + 8], String(i * n + j + 1))
        .chu({ lop: 13 }, [x + 12, y + 12], "ONT");
    }
  v.duongGap({ lop: 30 }, [[500000, 1350000], [500210, 1350000], [500210, 1350200], [500000, 1350200], [500000, 1350000]], 6);
  return Buffer.from(v.xuat());
}

test("tuyến lớn: diện tích thu hồi ở luồng nền, mở lại đọc bản dựng đã lưu", async ({ page: p }) => {
  await vao(p);
  await p.keyboard.press("Alt+3");
  await p.locator("[role=tablist] button", { hasText: "Bản đồ" }).click();
  await p.locator('input[type=file][accept=".dgn,.dxf,.dwg"]').first().setInputFiles({ name: "tuyen.dgn", mimeType: "application/octet-stream", buffer: tuyenLon() });
  await p.getByRole("button", { name: "Để sau" }).click({ timeout: 120_000 });
  await p.getByRole("button", { name: /^Chọn tất cả \d+ vùng$/ }).click();
  const pv = p.locator('[data-muc-ban-do="pham-vi"]');
  await expect(pv).not.toContainText("đang tính diện tích thu hồi", { timeout: 30_000 });
  // 100 thửa trọn + 10 thửa một nửa (cột 11) nằm trong ranh
  await expect(p.getByText(/Hiện trạng GPMB theo thửa trong ranh \(110 thửa/)).toBeVisible();
  await expect(p.getByRole("button", { name: "Tạo hồ sơ từ thửa thu hồi" })).toBeEnabled();

  // mở lại sau khi tải lại trang: đọc bản dựng đã lưu (IndexedDB gpmb-dem-ban-do), không qua bước đọc tệp, dựng thửa
  const soMuc = () => p.evaluate(() => new Promise<number>((ok) => {
    const r = indexedDB.open("gpmb-dem-ban-do");
    r.onsuccess = () => { const q = r.result.transaction("ketQua").objectStore("ketQua").count(); q.onsuccess = () => ok(q.result); };
    r.onerror = () => ok(-1);
  }));
  await expect.poll(soMuc).toBe(1);
  await p.reload();
  await p.getByPlaceholder("Nhập tên đăng nhập").fill("quantri");
  await p.getByPlaceholder("Nhập mật khẩu").fill("matkhau123");
  await p.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(p.getByText(/Đang theo dõi 1 dự án/)).toBeVisible();
  await p.keyboard.press("Alt+3");
  await p.locator("[role=tablist] button", { hasText: "Bản đồ" }).click();
  await expect(p.getByText("tuyen.dgn ·")).toBeVisible();
  await expect(p.getByText(/Hiện trạng GPMB theo thửa trong ranh \(110 thửa/)).toBeVisible({ timeout: 30_000 });
});
