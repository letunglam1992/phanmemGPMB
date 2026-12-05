/**
 * 1.3.8: không có mã kích hoạt hợp lệ → phần mềm khóa hoàn toàn (không còn mức dùng thử): chỉ màn nhập mã, mã cài đặt, liên hệ
 * tác giả, sao lưu dữ liệu. Mã kích hoạt ký bằng khóa KIỂM THỬ (e2e/khoa-kiem-thu.json) — chỉ hợp lệ với bản build kiểm thử
 * giao diện (VITE_GPMB_E2E=1 trong trình duyệt), không mở được bản cài thật.
 */
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const loiTrang: string[] = [];
test.beforeEach(async ({ page }) => {
  loiTrang.length = 0;
  page.on("pageerror", (e) => loiTrang.push(e.message));
  page.on("dialog", (d) => void d.accept());
  await page.addInitScript(() => window.localStorage.setItem("gpmb-e2e-khoa", "1"));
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
}

/** Ký mã kích hoạt bằng khóa riêng kiểm thử (cùng định dạng GPMB1 của công cụ cấp mã). */
async function kyMa(maCaiDat: string): Promise<string> {
  const { ghiChu: _g, ...jwk } = JSON.parse(readFileSync(new URL("./khoa-kiem-thu.json", import.meta.url), "utf8")) as JsonWebKey & { ghiChu: string };
  void _g;
  const k = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const than = new TextEncoder().encode(JSON.stringify({ v: 1, donVi: "Đơn vị kiểm thử", maCaiDat, soDuAn: null, hetHan: null, cap: "2026-11-29" }));
  const ky = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, than));
  const b64 = (b: Uint8Array) => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `GPMB1.${b64(than)}.${b64(ky)}`;
}

test("chưa kích hoạt: khóa hoàn toàn — không vào được phần mềm, không tạo dự án; có mã cài đặt, liên hệ, sao lưu; mã sai báo lỗi; mã đúng mở khóa", async ({ page: p }) => {
  await vao(p);
  const khoa = p.locator("[data-man-khoa]");
  await expect(khoa).toBeVisible();
  await expect(khoa).toContainText("Phần mềm chưa được kích hoạt");
  await expect(khoa).toContainText("0987559092");
  await expect(p.getByText("Nạp dữ liệu mẫu (ẩn danh)")).toHaveCount(0);
  await expect(p.getByRole("button", { name: "Dự án mới" })).toHaveCount(0);
  const maCaiDat = (await khoa.getByLabel("Mã cài đặt").innerText()).trim();
  expect(maCaiDat).toMatch(/^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/);
  // 1.3.9: phiếu yêu cầu cấp mã kèm mã cài đặt
  await khoa.getByRole("button", { name: "Tạo phiếu yêu cầu cấp mã…" }).click();
  await khoa.getByLabel("Đơn vị yêu cầu").fill("UBND xã Thử");
  await khoa.getByLabel("Điện thoại liên hệ").fill("0912 000 111");
  await expect(khoa.getByLabel("Nội dung phiếu yêu cầu")).toHaveValue(new RegExp(`Mã cài đặt: ${maCaiDat}[\\s\\S]*#GPMB-YC1:[A-Za-z0-9_-]+#`));
  // sao lưu dữ liệu vẫn mở được
  await khoa.getByRole("button", { name: "Sao lưu dữ liệu…" }).click();
  const hop = p.locator("[role=dialog]", { hasText: "Sao lưu, khôi phục dữ liệu" });
  await expect(hop).toBeVisible();
  await hop.getByRole("button", { name: "Đóng" }).first().click();
  await expect(hop).toHaveCount(0);
  // mã sai
  await khoa.getByLabel("Mã kích hoạt").fill("GPMB1.abc.def");
  await khoa.getByRole("button", { name: "Kích hoạt" }).click();
  await expect(p.getByText(/không hợp lệ|không dùng được|không đúng/).first()).toBeVisible();
  await expect(khoa).toBeVisible();
  // mã cấp cho máy khác
  await khoa.getByLabel("Mã kích hoạt").fill(await kyMa("ZZZZ-ZZZZ-ZZZZ-ZZZZ"));
  await khoa.getByRole("button", { name: "Kích hoạt" }).click();
  await expect(p.getByText(/cấp cho máy khác/).first()).toBeVisible();
  await expect(khoa).toBeVisible();
  // mã đúng cho máy này → vào được phần mềm
  await khoa.getByLabel("Mã kích hoạt").fill(await kyMa(maCaiDat));
  await khoa.getByRole("button", { name: "Kích hoạt" }).click();
  await expect(khoa).toHaveCount(0);
  await expect(p.getByText("Nạp dữ liệu mẫu (ẩn danh)")).toBeVisible();
  // mở lại phần mềm: vẫn đã kích hoạt
  await p.reload();
  await expect(p.locator("[data-man-khoa]")).toHaveCount(0);
});
