/**
 * 1.3.9: nạp lịch nghỉ 2027 theo thông báo; BĐ-9 ranh GPMB từ tim tuyến + bề rộng mỗi bên. Dữ liệu mẫu ẩn danh.
 */
import { expect, test, type Page } from "@playwright/test";
import { VietDgn } from "../../../packages/gis/test/viet-dgn";

test.setTimeout(90_000);
test.use({ viewport: { width: 1536, height: 900 } });
const loiTrang: string[] = [];
test.beforeEach(({ page }) => {
  loiTrang.length = 0;
  page.on("pageerror", (e) => loiTrang.push(e.message));
  page.on("dialog", (d) => void d.accept());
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

test("nạp lịch nghỉ 2027 theo thông báo, không tự xác nhận đủ", async ({ page: p }) => {
  await vao(p);
  await p.getByRole("button", { name: "Cài đặt chung" }).first().click();
  await p.locator(".tab button", { hasText: "Lịch ngày nghỉ" }).click();
  await p.getByLabel("Năm của lịch nghỉ").fill("2027");
  await p.getByRole("button", { name: "Nạp lịch nghỉ theo thông báo năm 2027" }).click();
  await expect(p.locator("[data-ket-qua-nap-lich]")).toContainText("Đã thêm 12 ngày");
  await expect(p.locator("[data-ket-qua-nap-lich]")).toContainText("27/7");
  await expect(p.getByText("Nghỉ bù Ngày Quốc tế lao động 01/5 (thứ Bảy)", { exact: false })).toBeVisible();
  await expect(p.getByText("Chưa xác nhận danh mục năm 2027")).toBeVisible();
  await p.getByRole("button", { name: "Lưu lịch" }).click();
  await p.getByRole("button", { name: "Nạp lịch nghỉ theo thông báo năm 2027" }).click();
  await expect(p.locator("[data-ket-qua-nap-lich]")).toContainText("đã có sẵn");
});

/** 4 thửa 20 × 20 m liền nhau theo hướng Đông, tờ 7. */
function banDo() {
  const v = new VietDgn(1000, 1, [0, 0]);
  for (let i = 0; i < 4; i++) {
    const x = 500000 + i * 20;
    v.duongGap({ lop: 10 }, [[x, 1350000], [x + 20, 1350000], [x + 20, 1350020], [x, 1350020], [x, 1350000]], 6)
      .chu({ lop: 4 }, [x + 5, 1350008], String(i + 1))
      .chu({ lop: 5 }, [x + 5, 1350004], "7")
      .chu({ lop: 13 }, [x + 12, 1350012], "ONT")
      .chu({ lop: 6 }, [x + 3, 1350016], `Chu ${i + 1}`);
  }
  return Buffer.from(v.xuat());
}

test("BĐ-9: ranh từ tim tuyến + bề rộng mỗi bên → DT thu hồi từng thửa", async ({ page: p }) => {
  await vao(p);
  await p.keyboard.press("Alt+3");
  await p.locator("[role=tablist] button", { hasText: "Bản đồ" }).click();
  await p.locator('input[type=file][accept=".dgn,.dxf,.dwg"]').first().setInputFiles({ name: "thu.dgn", mimeType: "application/octet-stream", buffer: banDo() });
  await expect(p.getByText("thu.dgn ·")).toBeVisible();
  await p.getByRole("button", { name: "Để sau" }).click();
  await p.getByRole("button", { name: "Từ tim tuyến + bề rộng…" }).click();
  const hop = p.locator(".hop-thoai");
  // tim đi từ Tây sang Đông ở y = 1350010 (X = Bắc); trái (Bắc) 6 m, phải (Nam) 4 m → dải y 1350006–1350016
  await hop.getByLabel("Tệp tọa độ tim tuyến").setInputFiles({ name: "tim.csv", mimeType: "text/csv", buffer: Buffer.from("Tên điểm,X,Y\nT1,1350010,500000\nT2,1350010,500080\n") });
  await hop.getByLabel("Bề rộng bên trái").fill("6");
  await hop.getByLabel("Bề rộng bên phải").fill("4");
  await expect(hop.getByLabel("Kết quả dựng ranh từ tim tuyến")).toContainText("800,0");
  await expect(hop.getByRole("button", { name: "Thêm 1 ranh" })).toBeDisabled(); // thiếu căn cứ
  await hop.getByLabel("Căn cứ bề rộng").fill("Bản vẽ mặt cắt ngang điển hình (thử)");
  await hop.getByRole("button", { name: "Thêm 1 ranh" }).click();
  const ds = p.getByLabel("Ranh GPMB đã nhập");
  await expect(ds).toContainText("tim tuyến + bề rộng (tim.csv) · trái 6 m, phải 4 m — Bản vẽ mặt cắt ngang điển hình (thử)");
  const bang = p.locator(".the.gian table");
  for (const t of ["7-1", "7-2", "7-3", "7-4"]) await expect(bang.locator("tr", { hasText: t })).toContainText("200,0");

  // 1.3.12 (BĐ-9): bề rộng theo đoạn lý trình — 0–40 m: 6 + 4; 40 m–cuối: 2 + 2 → 40 × 10 + 40 × 4 = 560 m²
  await p.getByRole("button", { name: "Từ tim tuyến + bề rộng…" }).click();
  await hop.getByLabel("Tệp tọa độ tim tuyến").setInputFiles({ name: "tim2.csv", mimeType: "text/csv", buffer: Buffer.from("Tên điểm,X,Y\nT1,1350010,500000\nT2,1350010,500080\n") });
  await hop.getByText("Bề rộng thay đổi theo đoạn lý trình").click();
  await hop.getByLabel("Đến lý trình đoạn 1").fill("40");
  await hop.getByLabel("Bề rộng trái đoạn 1").fill("6");
  await hop.getByLabel("Bề rộng phải đoạn 1").fill("4");
  await hop.getByRole("button", { name: "Thêm đoạn" }).click();
  await expect(hop.getByLabel("Từ lý trình đoạn 2")).toHaveValue("40");
  await hop.getByLabel("Bề rộng trái đoạn 2").fill("2");
  await hop.getByLabel("Bề rộng phải đoạn 2").fill("2");
  await expect(hop.getByLabel("Kết quả dựng ranh từ tim tuyến")).toContainText("560,0");
  await hop.getByLabel("Căn cứ bề rộng").fill("Mặt cắt ngang từng đoạn (thử)");
  await hop.getByRole("button", { name: "Thêm 1 ranh" }).click();
  await expect(ds).toContainText("tim tuyến + bề rộng (tim2.csv) · bề rộng theo 2 đoạn lý trình — Mặt cắt ngang từng đoạn (thử)");
});
