/**
 * Kiểm thử giao diện (P1-9): chạy trên bản build (vite preview), Chromium. Trong CI: `npx playwright install chromium`;
 * trên máy có Chromium sẵn: đặt PW_CHROMIUM=<đường dẫn chrome>.
 */
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: (Number(process.env.PW_WORKERS) || (process.env.CI ? 2 : 1)) > 1 ? 150_000 : 90_000,
  retries: 0,
  // K-8 (docs/23): song song theo tệp — mỗi kịch bản một ngữ cảnh trình duyệt riêng (IndexedDB riêng), dùng chung máy chủ xem trước.
  // Trong CI: số luồng theo PW_WORKERS (mặc định 2 — 4 luồng làm kịch bản bản đồ nặng quá thời gian); trên máy: 1 trừ khi đặt PW_WORKERS.
  workers: Number(process.env.PW_WORKERS) || (process.env.CI ? 2 : 1),
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:4173",
    viewport: { width: 1536, height: 864 },
    launchOptions: process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  },
  webServer: {
    command: "npx vite build && npx vite preview --port 4173 --strictPort",
    // 1.3.8: bản kiểm thử giao diện — khóa giấy phép kiểm thử, bỏ qua màn khóa trừ kịch bản khoa-giay-phep (giay-phep-kiem-thu.ts)
    env: { VITE_GPMB_E2E: "1" },
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
