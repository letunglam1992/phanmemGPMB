import { describe, expect, it } from "vitest";
import { docExif, hienLucChup } from "../src/anh-exif";
import { jpegCoExif } from "./jpeg-exif-mau";

describe("1.4.5 (S2) — đọc EXIF ảnh hiện trường", () => {
  it("thời gian chụp + GPS (big-endian, sau APP0)", () => {
    const r = docExif(jpegCoExif({ lat: [21, 19, 30], lon: [103, 54, 36] }));
    expect(r.luc).toBe("2026-12-20T09:15:30");
    expect(r.lat).toBeCloseTo(21 + 19 / 60 + 30 / 3600, 9);
    expect(r.lon).toBeCloseTo(103 + 54 / 60 + 36 / 3600, 9);
    expect(hienLucChup(r.luc!)).toBe("09:15 20/12/2026");
  });
  it("little-endian, bán cầu Nam/Tây; chỉ có DateTime", () => {
    const r = docExif(jpegCoExif({ le: true, lat: [10, 0, 0], latRef: "S", lon: [20, 30, 0], lonRef: "W" }));
    expect(r.lat).toBeCloseTo(-10, 9);
    expect(r.lon).toBeCloseTo(-20.5, 9);
    expect(docExif(jpegCoExif({ chiDateTime: true, luc: "2025:01:02 03:04:05" }))).toEqual({ luc: "2025-01-02T03:04:05" });
  });
  it("không phải JPEG, JPEG không EXIF, EXIF hỏng, GPS 0/0 → không có thông tin", () => {
    expect(docExif(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toEqual({});
    expect(docExif(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2]))).toEqual({});
    const hong = jpegCoExif({ lat: [21, 0, 0], lon: [104, 0, 0] }).slice(0, 40);
    expect(docExif(hong)).toEqual({});
    expect(docExif(jpegCoExif({ lat: [0, 0, 0], lon: [0, 0, 0] })).lat).toBeUndefined();
  });
});
