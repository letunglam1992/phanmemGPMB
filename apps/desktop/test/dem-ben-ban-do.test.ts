/** 1.4.3 (KT-5) — bộ nhớ đệm bền kết quả dựng bản đồ. */
import "fake-indexeddb/auto";
import { describe, expect, it, vi } from "vitest";
import { docDemBen, ghiDemBen, xoaDemBen, GIU } from "../src/man/ban-do/dem-ben";
import { khoaDemBen, type DuLieuBanDo } from "../src/man/ban-do/du-lieu";
import type { DuAn } from "../src/mo-hinh";

const gia = (n: number) => ({ kq: { thua: [{ ma: `T1-${n}` }] }, cauHinh: {}, laGoiY: false } as unknown as DuLieuBanDo);
const banDo = { ngayNhap: "2026-12-01T00:00:00Z", tenTep: "a.dgn" } as NonNullable<DuAn["banDo"]>;

describe("KT-5 — bộ nhớ đệm bền kết quả dựng bản đồ", () => {
  it("đọc lại đúng khóa; khóa khác (đổi cấu hình, nạp tệp khác) thì không dùng", async () => {
    const k = khoaDemBen(banDo);
    await ghiDemBen("da1", k, gia(1));
    expect((await docDemBen("da1", k))?.kq.thua[0]?.ma).toBe("T1-1");
    expect(await docDemBen("da1", khoaDemBen({ ...banDo, ngayNhap: "2026-12-02T00:00:00Z" }))).toBeNull();
    expect(await docDemBen("da1", khoaDemBen({ ...banDo, cauHinh: { lopRanh: [1] } as never }))).toBeNull();
    expect(khoaDemBen(banDo)).not.toBe(khoaDemBen({ ...banDo, tepGhep: [{ id: "g", tenTep: "b.dgn" } as never] }));
    await xoaDemBen("da1");
    expect(await docDemBen("da1", k)).toBeNull();
  });

  it(`chỉ giữ ${GIU} dự án mở gần nhất`, async () => {
    const k = khoaDemBen(banDo);
    for (let i = 0; i < GIU + 2; i++) {
      vi.setSystemTime(new Date(2026, 11, 1, 0, i));
      await ghiDemBen(`p${i}`, k, gia(i));
    }
    vi.useRealTimers();
    expect(await docDemBen("p0", k)).toBeNull();
    expect(await docDemBen("p1", k)).toBeNull();
    expect(await docDemBen(`p${GIU + 1}`, k)).not.toBeNull();
  });
});
