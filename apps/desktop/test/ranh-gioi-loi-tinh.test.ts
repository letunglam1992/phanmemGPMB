// @vitest-environment node
/**
 * 1.4.3 (KT-1) — Ranh giới lõi tính toán: toàn bộ mã mà `tinhHo` dùng tới (đồ thị import từ src/tinh-ho.ts) phải là
 * hàm thuần — không React, không Tauri, không kho dữ liệu, không DOM/IndexedDB/localStorage. Nhờ vậy cùng một mã tính
 * chạy được ngoài giao diện (Node, Web Worker, cổng tổng hợp cấp tỉnh) để kiểm chứng lại số liệu của xã.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import cs0 from "../../../policy/goi/sonla-2026-10-06.json";
import type { BoChinhSach } from "@gpmb/core";
import { tinhHoMoi } from "../src/tinh-ho";
import { taoDuAnMau } from "../src/du-lieu-mau";

const SRC = resolve(__dirname, "../src");
const CAM_GOI = [/^react(-dom)?(\/|$)/, /^@tauri-apps\//, /(^|\/)kho(-mang)?$/, /(^|\/)ung-dung(\/|$)/, /\.tsx$/];
const CAM_MA = [/\bwindow\./, /\bdocument\./, /\bindexedDB\b/, /\blocalStorage\b/, /\bsessionStorage\b/];

function giaiDuong(tu: string, spec: string): string | null {
  const g = resolve(dirname(tu), spec);
  for (const c of [`${g}.ts`, `${g}.tsx`, join(g, "index.ts"), g]) if (existsSync(c) && statSync(c).isFile()) return c;
  return null;
}

function doThi(goc: string) {
  const da = new Map<string, string[]>();
  const hang = [goc];
  while (hang.length) {
    const f = hang.pop()!;
    if (da.has(f)) continue;
    const ma = readFileSync(f, "utf8");
    // Import chỉ lấy kiểu (`import type …`, `import { type A, type B }`) bị xóa khi biên dịch — không tính là phụ thuộc
    const chiKieu = (c: string) => /^\s*(import|export)\s+type\s/.test(c) || /^\s*import\s*\{([^}]*)\}/.exec(c)?.[1]!.split(",").every((x) => !x.trim() || /^\s*type\s/.test(x)) === true;
    const spec = [...ma.matchAll(/^\s*(?:import|export)\s[^;]*?from\s+"([^"]+)"/gms)].filter((m) => !chiKieu(m[0])).map((m) => m[1]!)
      .concat([...ma.matchAll(/import\("([^"]+)"\)(?!\.[A-Z])/g)] /* `import("./x").Kieu` là kiểu, bỏ qua */.map((m) => m[1]!));
    da.set(f, spec);
    for (const s of spec) if (s.startsWith(".") && !s.endsWith(".json")) { const r = giaiDuong(f, s); if (r) hang.push(r); }
  }
  return da;
}

describe("KT-1 — lõi tính toán thuần", () => {
  const g = doThi(join(SRC, "tinh-ho.ts"));

  it("đồ thị import của tinh-ho không chạm React, Tauri, kho dữ liệu, tệp giao diện", () => {
    const vi: string[] = [];
    for (const [f, ds] of g) for (const s of ds) if (CAM_GOI.some((r) => r.test(s))) vi.push(`${relative(SRC, f)} → ${s}`);
    expect(vi).toEqual([]);
    expect(g.size).toBeGreaterThan(10);
  });

  it("không dùng DOM, IndexedDB, localStorage", () => {
    const vi: string[] = [];
    for (const f of g.keys()) {
      const ma = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
      for (const r of CAM_MA) if (r.test(ma)) vi.push(`${relative(SRC, f)}: ${r}`);
    }
    expect(vi).toEqual([]);
  });

  it("tính được trong Node (không trình duyệt), kết quả như trên giao diện", () => {
    const { duAn, ho } = taoDuAnMau();
    const kq = tinhHoMoi(cs0 as unknown as BoChinhSach, duAn, ho[0]!);
    expect(kq.theoCot.BT_DAT.toString()).toBe("521926200");
    expect(kq.tong.tongLamTron.mod(1000).toNumber()).toBe(0);
  });
});
