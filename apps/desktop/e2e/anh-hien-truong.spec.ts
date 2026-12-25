/**
 * 1.4.5 (S2) — ảnh hiện trường: ảnh JPEG có GPS đặt thành ghi chú đúng thửa trên bản đồ; ảnh không có GPS báo lại;
 * ảnh tài sản kiểm đếm hiện thời gian chụp, tọa độ đọc từ EXIF. Ảnh tổng hợp trong kiểm thử, không phải ảnh thật.
 */
import { expect, test, type Page } from "@playwright/test";
import { VietDgn } from "../../../packages/gis/test/viet-dgn";
import { nguocTm } from "../../../packages/gis/src/vn2000";
import { jpegCoExif } from "../test/jpeg-exif-mau";

test.setTimeout(120_000);
test.use({ viewport: { width: 1536, height: 900 } });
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

const dms = (v: number): [number, number, number] => { const d = Math.floor(v), m = Math.floor((v - d) * 60); return [d, m, Math.round(((v - d) * 60 - m) * 60 * 100) / 100]; };

test("ảnh có tọa độ → ghi chú đúng thửa; ảnh không GPS báo lại; ảnh tài sản kiểm đếm hiện thông tin chụp", async ({ page: p }) => {
  await vao(p);
  await p.keyboard.press("Alt+3");
  await p.locator("[role=tablist] button", { hasText: "Bản đồ" }).click();
  const v = new VietDgn(1000, 1, [0, 0]);
  for (let i = 0; i < 3; i++) {
    const x = 500000 + i * 20;
    v.duongGap({ lop: 10 }, [[x, 1350000], [x + 20, 1350000], [x + 20, 1350020], [x, 1350020], [x, 1350000]], 6).chu({ lop: 4 }, [x + 5, 1350008], String(i + 1)).chu({ lop: 13 }, [x + 12, 1350012], "ONT");
  }
  await p.locator('input[type=file][accept=".dgn,.dxf,.dwg"]').first().setInputFiles({ name: "anh.dgn", mimeType: "application/octet-stream", buffer: Buffer.from(v.xuat()) });
  await p.getByRole("button", { name: "Để sau" }).click();
  // tâm thửa 2 (500030, 1350010) → kinh, vĩ độ theo kinh tuyến trục mặc định 104°, múi 3°
  const ll = nguocTm({ x: 500030, y: 1350010 }, { kinhTuyenTruc: 104, mui: 3 });
  const coGps = Buffer.from(jpegCoExif({ lat: dms(ll.lat), lon: dms(ll.lon), luc: "2026:12:20 09:15:30" }));
  const khongGps = Buffer.from(jpegCoExif({ luc: "2026:12:20 10:00:00" }));
  await p.locator('[data-muc-ban-do="ghi-chu"]').evaluate((e) => { (e as HTMLDetailsElement).open = true; });
  const gc = p.getByLabel("Danh sách ghi chú hiện trường");
  await gc.getByLabel("Chọn ảnh có tọa độ GPS").setInputFiles([
    { name: "hien-truong-1.jpg", mimeType: "image/jpeg", buffer: coGps },
    { name: "khong-gps.jpg", mimeType: "image/jpeg", buffer: khongGps },
  ]);
  await expect(p.getByText(/Đã đặt 1 ảnh lên bản đồ theo tọa độ chụp; 1 ảnh không có tọa độ GPS \(khong-gps\.jpg\)/)).toBeVisible();
  await expect(gc).toContainText("Ảnh hien-truong-1.jpg — chụp 09:15 20/12/2026 — thửa 2 tờ");
  await gc.getByRole("button", { name: /^Ảnh ghi chú Ảnh hien-truong-1/ }).click();
  const hop = p.locator(".hop-thoai");
  await expect(hop.locator("[data-thong-tin-chup]")).toContainText("Chụp 09:15 20/12/2026 · GPS");
  await hop.getByRole("button", { name: "Đóng" }).last().click();

  // ảnh tài sản kiểm đếm (hồ sơ mẫu)
  await p.locator("[role=tablist] button", { hasText: "Hộ, cá nhân" }).click();
  await p.locator("tr[data-ho-id]").first().click();
  await p.locator("[role=tablist] button", { hasText: "Kiểm đếm" }).click();
  await p.getByRole("button", { name: /^Ảnh tài sản / }).first().click();
  await hop.getByLabel("Chọn ảnh hiện trường").setInputFiles({ name: "cay.jpg", mimeType: "image/jpeg", buffer: coGps });
  await expect(hop.locator("[data-thong-tin-chup]")).toContainText("Chụp 09:15 20/12/2026");
  await hop.getByRole("button", { name: "Đóng" }).last().click();
  await expect(p.getByRole("button", { name: /^Ảnh tài sản / }).first()).toContainText("📷 1");
});
