/**
 * 1.3.12 — bản đồ tổng tuyến: Gợi ý chia tờ (BĐ-25), phiếu đối chiếu Phụ lục 21 Word (BĐ-26), Mẫu cấu hình bản đồ xuất/nhập
 * (BĐ-27). Bản vẽ tổng hợp: 3 tờ liền nhau dọc tuyến, mỗi tờ 4 thửa đánh số 1–4, không ghi số tờ (bố cục lớp cũ).
 */
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { VietDgn } from "../../../packages/gis/test/viet-dgn";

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

function tongTuyen() {
  const v = new VietDgn(1000, 1, [0, 0]);
  let x = 500000;
  for (let to = 0; to < 3; to++)
    for (let i = 0; i < 4; i++) {
      v.duongGap({ lop: 10 }, [[x, 1350000], [x + 20, 1350000], [x + 20, 1350020], [x, 1350020], [x, 1350000]], 6)
        .chu({ lop: 4 }, [x + 5, 1350008], String(i + 1))
        .chu({ lop: 13 }, [x + 10, 1350012], "ONT");
      x += 20;
    }
  return Buffer.from(v.xuat());
}

test("tổng tuyến: gợi ý chia 3 tờ, nhập số tờ, gán một lần; phiếu đối chiếu PL 21 (Word); xuất, nhập mẫu cấu hình", async ({ page: p }) => {
  // tải tệp bằng liên kết (không mở hộp chọn nơi lưu của trình duyệt — tai-xuong.ts)
  await p.addInitScript(() => localStorage.setItem("gpmb-hoi-noi-luu", "0"));
  await vao(p);
  await p.keyboard.press("Alt+3");
  await p.locator("[role=tablist] button", { hasText: "Bản đồ" }).click();
  await p.locator('input[type=file][accept=".dgn,.dxf,.dwg"]').first().setInputFiles({ name: "tong-tuyen.dgn", mimeType: "application/octet-stream", buffer: tongTuyen() });
  await expect(p.getByText("tong-tuyen.dgn ·")).toBeVisible();
  await p.getByRole("button", { name: "Để sau" }).click();

  // BĐ-25
  const ct = p.getByLabel("Gợi ý chia tờ");
  await expect(ct).toContainText("3 đoạn · 4 số thửa lặp");
  await ct.getByRole("button", { name: "Xem" }).click();
  await ct.getByRole("button", { name: "Chọn" }).first().click();
  await expect(p.getByLabel("Vùng thửa đang chọn")).toContainText("4 thửa");
  for (const [i, so] of ["11", "12", "13"].entries()) await ct.getByLabel(`Số tờ đoạn ${i + 1}`).fill(so);
  await ct.getByRole("button", { name: "Gán số tờ cho 3 đoạn đã nhập" }).click();
  await expect(p.getByText("Đã gán số tờ 11, 12, 13 cho 12 thửa")).toBeVisible();
  await expect(ct).toHaveCount(0); // hết số thửa lặp

  // BĐ-26
  const dc = p.getByLabel("Đối chiếu Phụ lục 21");
  await dc.getByRole("button", { name: "Xem" }).click();
  const w = p.waitForEvent("download");
  await dc.getByRole("button", { name: "Phiếu đối chiếu (Word)" }).click();
  expect(readFileSync((await (await w).path())!).subarray(0, 2).toString()).toBe("PK");

  // BĐ-27
  const mau = p.getByLabel("Mẫu cấu hình bản đồ");
  await mau.getByRole("button", { name: "Xem" }).click();
  await expect(mau).toContainText("Tổng tuyến (chủ lớp 16, ranh GPMB 14, đo vượt 9, 23, 46) (có sẵn)");
  const x = p.waitForEvent("download");
  await mau.getByRole("button", { name: /^Xuất mẫu Tổng tuyến/ }).click();
  const json = JSON.parse(readFileSync((await (await x).path())!, "utf8")) as { ten: string; cauHinh: { chuSuDung: number[] } };
  expect(json.cauHinh.chuSuDung).toEqual([16]);
  await mau.getByLabel("Tệp mẫu cấu hình").setInputFiles({ name: "don-vi-a.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ ...json, ten: "Đơn vị A", donVi: "Công ty đo đạc A" })) });
  await expect(p.getByText("Đã nhập mẫu “Đơn vị A” — Công ty đo đạc A")).toBeVisible();
  await expect(mau).toContainText("Công ty đo đạc A");
  p.once("dialog", (d) => void d.accept());
  await mau.getByRole("button", { name: "Xóa mẫu Đơn vị A" }).click();
  await expect(mau).not.toContainText("Công ty đo đạc A");
  await mau.getByLabel("Tệp mẫu cấu hình").setInputFiles({ name: "hong.json", mimeType: "application/json", buffer: Buffer.from("{}") });
  await expect(p.getByText(/Không nhập được mẫu: Mẫu thiếu hoặc sai lớp/)).toBeVisible();
});
