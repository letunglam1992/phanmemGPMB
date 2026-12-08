/**
 * 1.3.7: lựa chọn mặc định (K-9), thông báo ban hành lại, kế hoạch vốn (M-1), vướng mắc theo nhóm (M-5), phiếu cho hộ dân
 * (M-3), mẫu kiểm đếm hiện trường (M-4), xuất thửa thu hồi GeoJSON/DXF (BĐ-12), sơ đồ thửa (BĐ-13). Dữ liệu mẫu ẩn danh /
 * dự án tập huấn — không dùng dữ liệu thật.
 */
import { expect, test, type Page } from "@playwright/test";
import ExcelJS from "exceljs";
import PizZip from "pizzip";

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
const the = (p: Page, ten: string) => p.locator("[role=tablist] button", { hasText: ten });
const trangExcel = async (buf: Buffer) => {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf as never);
  return wb.worksheets.map((w) => w.name);
};

test("K-9 lựa chọn mặc định của đơn vị → áp cho dự án; thông báo ban hành lại", async ({ page: p }) => {
  await vao(p);
  await p.getByRole("button", { name: "Cài đặt chung" }).first().click();
  await p.locator(".tab button", { hasText: "Lựa chọn mặc định" }).click();
  await p.getByLabel("Lựa chọn VM-17").selectOption("CAO_HON");
  await p.getByLabel("Lý do VM-17").fill("Công văn hướng dẫn số 01 (thử)");
  await p.getByRole("button", { name: "Lưu lựa chọn" }).click();
  await expect(p.getByText("Đã lưu — áp dụng cho dự án tạo mới")).toBeVisible();
  await p.keyboard.press("Escape");
  await p.keyboard.press("Alt+3");
  await the(p, "Thông tin dự án").click();
  await p.getByRole("button", { name: "Mở tất cả", exact: true }).click();
  await p.getByText("Lựa chọn mặc định của dự án (K-9)").click();
  await p.getByRole("button", { name: "Áp bộ lựa chọn của đơn vị" }).click();
  await expect(p.getByLabel("Lựa chọn VM-17")).toHaveValue("CAO_HON");
  await p.getByLabel("Thông báo ban hành lại").check();
  await p.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(p.getByText("Đã lưu thông tin dự án")).toBeVisible();
  await the(p, "Thông tin dự án").click();
  await p.getByRole("button", { name: "Mở tất cả", exact: true }).click();
  await expect(p.getByLabel("Thông báo ban hành lại")).toBeChecked();
});

test("M-1 kế hoạch vốn: thêm, lưu, cảnh báo, Excel", async ({ page: p }) => {
  await vao(p);
  await p.keyboard.press("Alt+3");
  await the(p, "Chi trả, kinh phí").click();
  const v = p.locator("[data-ke-hoach-von]");
  await expect(v).toContainText("Chưa nhập kế hoạch vốn");
  await v.getByLabel("Năm kế hoạch vốn").fill("2026");
  await v.getByLabel("Số vốn").fill("1000");
  await v.getByLabel("Số quyết định giao vốn").fill("100/QĐ-UBND");
  await v.getByLabel("Ngày quyết định giao vốn").fill("01/03/2026");
  await v.getByLabel("Ngày quyết định giao vốn").press("Tab");
  await v.getByRole("button", { name: "Thêm" }).click();
  await v.getByRole("button", { name: "Lưu kế hoạch vốn" }).click();
  await expect(p.getByText("Đã lưu kế hoạch vốn")).toBeVisible();
  await expect(v).toContainText("100/QĐ-UBND");
  await expect(v.getByText("Tổng vốn đã bố trí")).toBeVisible();
  await v.getByRole("button", { name: "Xuất Excel" }).click();
  expect(await trangExcel((await tep(p, "Ke-hoach-von_")).buf)).toEqual(["Tổng hợp", "Theo năm", "Quyết định giao vốn"]);
});

test("M-5 vướng mắc theo nhóm ở Tổng quan, Excel; M-3 phiếu Word; M-4 mẫu kiểm đếm hiện trường", async ({ page: p }) => {
  await vao(p);
  await p.keyboard.press("Alt+3");
  await the(p, "Hộ, cá nhân").click();
  await p.locator("tr[data-ho-id]").first().click();
  await expect(p.locator(".trang-ho h1")).toBeVisible();
  await p.getByPlaceholder("Để trống nếu không có").first().fill("Không nhất trí đơn giá (thử)");
  await p.getByLabel("Nhóm nguyên nhân vướng mắc", { exact: true }).selectOption("GIA");
  await p.getByRole("button", { name: "Lưu hồ sơ" }).click();
  // M-3: phiếu cho hộ dân (Word)
  await the(p, "Tính toán").click();
  await p.getByRole("button", { name: "Phiếu (Word)" }).click();
  const w = await tep(p, "Phieu-thong-tin_");
  expect(new PizZip(w.buf).file("word/document.xml")!.asText()).toContain("PHIẾU THÔNG TIN BỒI THƯỜNG");
  // M-5
  await p.keyboard.press("Alt+1");
  const vm = p.locator("[data-bang-vuong-mac]");
  await expect(vm).toContainText("Giá đất, đơn giá bồi thường");
  await expect(vm).toContainText("Không nhất trí đơn giá (thử)");
  await vm.getByRole("button", { name: "Xuất Excel" }).click();
  expect(await trangExcel((await tep(p, "Vuong-mac_")).buf)).toEqual(["Theo nhóm", "Chi tiết"]);
  // M-4
  await p.keyboard.press("Alt+3");
  await p.getByRole("button", { name: "Thêm" }).first().click();
  await p.getByRole("menuitem", { name: "Nhập hồ sơ từ Excel…" }).click();
  await p.getByRole("button", { name: "Mẫu kiểm đếm hiện trường" }).click();
  const m = await tep(p, "Mau-kiem-dem-hien-truong_");
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(m.buf as never);
  expect(wb.getWorksheet("KiemDem")!.rowCount).toBeGreaterThan(1);
});

test("BĐ-12, BĐ-13: dự án tập huấn — xuất thửa thu hồi GeoJSON/DXF; sơ đồ thửa của hộ (PNG)", async ({ page: p }) => {
  await vao(p, false);
  await p.getByRole("button", { name: "Dự án", exact: true }).click();
  await p.locator("[data-tao-tap-huan]").click();
  await expect(p.locator("[data-du-an-tap-huan]")).toBeVisible();
  await the(p, "Bản đồ").click();
  // tập huấn: cán bộ tự chọn vùng ranh GPMB
  await p.getByRole("button", { name: /^Chọn tất cả \d+ vùng$/ }).click();
  await p.getByRole("button", { name: "Xuất GeoJSON" }).click();
  const g = JSON.parse((await tep(p, "Thua-thu-hoi_")).buf.toString());
  expect(g.features.length).toBeGreaterThan(0);
  expect(g.features[0].properties.dt_thu_hoi).toBeGreaterThan(0);
  await p.getByRole("button", { name: "Xuất DXF" }).click();
  await expect.poll(() => p.evaluate(() => Object.keys((window as unknown as { __tep: Record<string, string> }).__tep).some((k) => k.endsWith(".dxf")))).toBe(true);
  // sơ đồ thửa của hộ có thửa liên kết bản đồ
  await the(p, "Hộ, cá nhân").click();
  await p.locator("tr[data-ho-id]").first().click();
  await the(p, "Thửa đất").click();
  await p.getByRole("button", { name: /^Xem thửa .* trên bản đồ/ }).first().click();
  await p.getByRole("button", { name: "Tải sơ đồ thửa (PNG)" }).click();
  const png = await tep(p, "So-do-thua_");
  expect([...png.buf.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
});
