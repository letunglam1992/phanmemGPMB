/**
 * 1.3.13 — nạp bản đồ lớn: màn chờ hiện các bước (đọc tệp → nhận dạng lớp → dựng thửa), nút "Hủy nạp tệp" dừng luồng nền,
 * bản đồ của dự án không đổi; nạp lại cùng tệp vẫn được. Bản vẽ tổng hợp 50 × 50 thửa (không phải dữ liệu thật).
 */
import { expect, test, type Page } from "@playwright/test";
import { VietDgn } from "../../../packages/gis/test/viet-dgn";

test.setTimeout(150_000);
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

function banDoLon(n = 50) {
  const v = new VietDgn(1000, 1, [0, 0]);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x = 500000 + i * 20, y = 1350000 + j * 20;
      v.duongGap({ lop: 10 }, [[x, y], [x + 20, y], [x + 20, y + 20], [x, y + 20], [x, y]], 6)
        .chu({ lop: 4 }, [x + 5, y + 8], String(i * n + j + 1))
        .chu({ lop: 13 }, [x + 12, y + 12], "ONT");
    }
  return Buffer.from(v.xuat());
}

test("nạp bản đồ lớn: màn chờ theo bước, Hủy giữ nguyên dự án, nạp lại được", async ({ page: p }) => {
  await vao(p);
  await p.keyboard.press("Alt+3");
  await p.locator("[role=tablist] button", { hasText: "Bản đồ" }).click();
  const tep = { name: "lon.dgn", mimeType: "application/octet-stream", buffer: banDoLon() };
  const o = p.locator('input[type=file][accept=".dgn,.dxf,.dwg"]').first();

  await o.setInputFiles(tep);
  const cho = p.getByRole("status", { name: "Đang nạp bản đồ" });
  await expect(cho).toContainText("Đang đọc bản đồ lon.dgn");
  await expect(cho.getByLabel("Các bước đọc bản đồ")).toContainText("Nhận dạng lớp");
  await p.getByRole("button", { name: "Hủy nạp tệp" }).click();
  await expect(p.getByText("Đã hủy nạp lon.dgn — bản đồ của dự án không thay đổi")).toBeVisible();
  await expect(cho).toHaveCount(0);
  await expect(p.getByText("Chưa nạp bản đồ", { exact: false }).first()).toBeVisible();

  // nạp lại cùng tệp: chạy hết các bước
  await o.setInputFiles(tep);
  await expect(p.getByRole("button", { name: "Để sau" })).toBeVisible({ timeout: 120_000 });
  await expect(p.getByText("lon.dgn ·")).toBeVisible();

  // 1.4.2: thu gọn cột phải — bản đồ rộng hết khung; dải bước mở lại cột phải đúng mục
  await p.getByRole("button", { name: "Để sau" }).click();
  const khung = p.locator(".ban-do-khung canvas").first();
  const rong0 = (await khung.boundingBox())!.width;
  await p.getByRole("button", { name: "Thu gọn bảng bên phải" }).click();
  await expect(p.locator(".ben-phai")).toHaveCount(0);
  await expect.poll(async () => (await khung.boundingBox())!.width).toBeGreaterThan(rong0 + 300);
  await p.locator("[data-buoc-ban-do] button", { hasText: "Chọn phạm vi thu hồi" }).click();
  await expect(p.getByLabel("Phạm vi thu hồi")).toBeVisible();
  await p.getByRole("button", { name: "Thu gọn bảng bên phải" }).click();
  await p.getByRole("button", { name: "Mở bảng bên phải" }).click();
  await expect(p.locator(".ben-phai")).toBeVisible();
});

/** Tổng tuyến 2 tờ không ghi số tờ, mỗi tờ thửa 85, 73, 12; tờ đầu có diện tích trùng hồ sơ dự án mẫu (tờ 5). */
function tongTuyenHoSo() {
  const v = new VietDgn(1000, 1, [0, 0]);
  let x = 500000;
  for (const dt of [[9222.1, 443.2, 850.5], [400, 400, 400]])
    ["85", "73", "12"].forEach((so, i) => {
      const w = dt[i]! / 20;
      v.duongGap({ lop: 10 }, [[x, 1350000], [x + w, 1350000], [x + w, 1350020], [x, 1350020], [x, 1350000]], 6)
        .chu({ lop: 4 }, [x + 2, 1350008], so)
        .chu({ lop: 13 }, [x + 2, 1350014], "CLN");
      x += w;
    });
  return Buffer.from(v.xuat());
}

test("gợi ý chia tờ: số tờ theo hồ sơ (số thửa + diện tích khớp), điền vào đoạn chưa nhập", async ({ page: p }) => {
  await vao(p);
  await p.keyboard.press("Alt+3");
  await p.locator("[role=tablist] button", { hasText: "Bản đồ" }).click();
  await p.locator('input[type=file][accept=".dgn,.dxf,.dwg"]').first().setInputFiles({ name: "tt.dgn", mimeType: "application/octet-stream", buffer: tongTuyenHoSo() });
  await p.getByRole("button", { name: "Để sau" }).click();
  const the = p.getByLabel("Gợi ý chia tờ");
  await the.getByRole("button", { name: "Xem" }).click();
  const hang = the.locator("tbody tr");
  await expect(hang).toHaveCount(2);
  await expect(hang.nth(0)).toContainText("Tờ 5 (3/3 thửa khớp)");
  await expect(hang.nth(1)).toContainText("—");
  await the.getByRole("button", { name: "Điền số tờ theo hồ sơ (1 đoạn)" }).click();
  await expect(the.getByLabel("Số tờ đoạn 1")).toHaveValue("5");
  await expect(the.getByLabel("Số tờ đoạn 2")).toHaveValue("");
  await expect(the.getByRole("button", { name: "Gán số tờ cho 1 đoạn đã nhập" })).toBeEnabled();
});
