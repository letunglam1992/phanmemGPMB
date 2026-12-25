/**
 * 1.4.5 (S4) — ước tính kinh phí bồi thường về đất từ bản đồ: DT thu hồi theo ranh × giá NQ 152/2025 theo xã, loại đất;
 * đất ở chỉ nêu khoảng; khoản nhập phải có căn cứ; so sánh theo từng ranh; xuất Excel. Bản đồ tổng hợp trong kiểm thử.
 * (S5) so sánh hai bộ chính sách.
 */
import { expect, test, type Page } from "@playwright/test";
import { VietDgn } from "../../../packages/gis/test/viet-dgn";

test.setTimeout(120_000);
test.use({ viewport: { width: 1536, height: 900 } });
const loiTrang: string[] = [];
test.beforeEach(({ page }) => {
  loiTrang.length = 0;
  page.on("pageerror", (e) => loiTrang.push(e.message));
  void page.addInitScript(() => {
    const w = window as unknown as { __tep: Record<string, number>; showSaveFilePicker: unknown };
    w.__tep = {};
    w.showSaveFilePicker = async (o: { suggestedName: string }) => ({ name: o.suggestedName, createWritable: async () => ({ write: async (b: Blob) => { w.__tep[o.suggestedName] = b.size; }, close: async () => undefined }) });
  });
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


async function ranh(p: Page, csv: string) {
  await p.getByRole("button", { name: "Nạp tọa độ mốc…" }).click();
  await p.getByLabel("Tệp tọa độ mốc").setInputFiles({ name: "moc.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await p.locator(".hop-thoai").getByRole("button", { name: "Thêm 1 ranh hợp lệ" }).click();
}

test("ước tính kinh phí từ bản đồ: CLN có giá, ONT khoảng giá, khoản nhập cần căn cứ, so sánh 2 ranh, xuất Excel", async ({ page: p }) => {
  await vao(p);
  await p.keyboard.press("Alt+3");
  await p.locator("[role=tablist] button", { hasText: "Bản đồ" }).click();
  const v = new VietDgn(1000, 1, [0, 0]);
  for (let i = 0; i < 4; i++) {
    const x = 500000 + i * 20;
    v.duongGap({ lop: 10 }, [[x, 1350000], [x + 20, 1350000], [x + 20, 1350020], [x, 1350020], [x, 1350000]], 6).chu({ lop: 4 }, [x + 5, 1350008], String(i + 1)).chu({ lop: 5 }, [x + 5, 1350004], "7").chu({ lop: 13 }, [x + 12, 1350012], i < 2 ? "CLN" : "ONT");
  }
  await p.locator('input[type=file][accept=".dgn,.dxf,.dwg"]').first().setInputFiles({ name: "ut.dgn", mimeType: "application/octet-stream", buffer: Buffer.from(v.xuat()) });
  await p.getByRole("button", { name: "Để sau" }).click();
  // ranh 1: x 500003–500050 (thửa 1: 340 m², thửa 2: 400 m² CLN; thửa 3: 200 m² ONT); ranh 2: x 500010–500030
  await ranh(p, "Tên mốc,X,Y\nM1,1350000,500003\nM2,1350000,500050\nM3,1350020,500050\nM4,1350020,500003\n");
  await ranh(p, "Tên mốc,X,Y\nM1,1350000,500010\nM2,1350000,500030\nM3,1350020,500030\nM4,1350020,500010\n");
  await p.getByRole("button", { name: "Ước tính kinh phí…" }).click();
  const hop = p.locator(".hop-thoai");
  const bang = hop.locator("[data-bang-uoc-tinh]");
  await expect(bang.locator('tr[data-tt="CO_GIA"]')).toContainText("CLN");
  await expect(bang.locator('tr[data-tt="CO_GIA"]')).toContainText("740,0");
  await expect(bang.locator('tr[data-tt="CO_GIA"]')).toContainText(/NQ 152\/2025\/NQ-HĐND.*Bảng 0\d, STT \d+, Xã Chiềng Mung, CLN/);
  await expect(bang.locator('tr[data-tt="KHOANG"]')).toContainText("ONT");
  await expect(bang.locator('tr[data-tt="KHOANG"]')).toContainText("cần xác định tuyến, vị trí");
  const tongDat = (await hop.locator("[data-tong-dat]").innerText()).replace(/\D/g, "");
  expect(Number(tongDat)).toBeGreaterThan(0);
  await hop.getByRole("button", { name: "+ Thêm khoản" }).click();
  await hop.getByLabel("Nội dung khoản 1").fill("Cây trồng, tài sản (sơ bộ)");
  await hop.getByLabel("Số tiền khoản 1").fill("1000000");
  await expect(hop.getByText("1 khoản chưa ghi căn cứ — không cộng")).toBeVisible();
  await hop.getByLabel("Căn cứ khoản 1").fill("Biên bản điều tra sơ bộ giả định");
  await expect(hop.locator("[data-tong-uoc-tinh-chung]")).toContainText(new Intl.NumberFormat("vi-VN").format(Number(tongDat) + 1000000));
  await hop.getByRole("button", { name: "Lưu khoản nhập" }).click();
  await expect(hop.getByRole("button", { name: "Lưu khoản nhập" })).toBeDisabled();
  await hop.getByRole("button", { name: "So sánh theo từng ranh (2)" }).click();
  await expect(hop.locator("[data-so-sanh-ranh] tbody tr")).toHaveCount(2);
  await expect(hop.locator("[data-so-sanh-ranh] tbody tr").nth(1)).toContainText("400,0");
  await hop.getByRole("button", { name: "Xuất Excel" }).click();
  await expect.poll(() => p.evaluate(() => Object.keys((window as unknown as { __tep: Record<string, number> }).__tep).find((k) => k.startsWith("Uoc-tinh-kinh-phi_")))).toBeTruthy();
  await p.screenshot({ path: "test-results/uoc-tinh-kinh-phi.png" });
});

test("so sánh hai bộ chính sách có sẵn: có khác biệt, lọc theo nhóm, xuất Excel", async ({ page: p }) => {
  await vao(p);
  await p.getByRole("button", { name: "Cài đặt chung" }).first().click();
  await p.getByRole("button", { name: "Gói chính sách" }).click();
  await p.getByRole("button", { name: "So sánh hai bộ…" }).click();
  const hop = p.locator(".hop-thoai");
  await expect(hop.locator("[data-tom-tat-so-sanh]")).toContainText(/\d+ khác biệt: Tham số chính sách \d+/);
  await hop.getByLabel("Nhóm khác biệt").selectOption("Tham số chính sách");
  await expect(hop.locator("[data-bang-so-sanh-bo] tbody tr").first()).toContainText("Tham số chính sách");
  await hop.getByLabel("Bộ chính sách mới").selectOption({ index: 0 });
  await expect(hop.locator("[data-tom-tat-so-sanh]")).toContainText("Hai bộ giống nhau");
  await hop.getByLabel("Bộ chính sách mới").selectOption({ index: 1 });
  await hop.getByRole("button", { name: "Xuất Excel" }).click();
  await expect.poll(() => p.evaluate(() => Object.keys((window as unknown as { __tep: Record<string, number> }).__tep).find((k) => k.startsWith("So-sanh-bo-chinh-sach_")))).toBeTruthy();
});
