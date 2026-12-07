/** 1.3.11 — BĐ-19, BĐ-20, BĐ-23: chuẩn lớp PL 21 của bản đồ, chặn tạo hồ sơ khi lớp lệch chưa xác nhận, mẫu theo đơn vị tư vấn. */
import { describe, expect, test } from "vitest";
import { CAU_HINH_CU, CAU_HINH_MAC_DINH } from "@gpmb/gis";
import { cauHinhGoc, docMauCauHinh, ghiMauCauHinh, mauKhop, MAU_CO_SAN, type DuLieuBanDo } from "../src/man/ban-do/du-lieu";
import { lechCanXacNhan } from "../src/man/ban-do/DoiChieuPl21";
import type { DuAn } from "../src/mo-hinh";

const TT = MAU_CO_SAN[0]!.cauHinh;
const dl = { cauHinh: TT } as unknown as DuLieuBanDo;
const duAn = (banDo: Record<string, unknown>) => ({ banDo }) as unknown as DuAn;

describe("BĐ-19: cấu hình gốc theo chuẩn lớp của bản đồ", () => {
  test("bản đồ mới / chuẩn PL21 → mặc định PL 21; bản đồ nạp trước 1.3.11 → bố trí cũ", () => {
    expect(cauHinhGoc(undefined)).toBe(CAU_HINH_MAC_DINH);
    expect(cauHinhGoc({ chuanLop: "PL21" } as never)).toBe(CAU_HINH_MAC_DINH);
    expect(cauHinhGoc({} as never)).toBe(CAU_HINH_CU);
  });
});

describe("BĐ-20: lớp lệch PL 21 phải xác nhận trước khi tạo hồ sơ", () => {
  test("chỉ chặn bản đồ chuẩn PL21; xác nhận đủ thì hết chặn", () => {
    const lech = lechCanXacNhan(duAn({ chuanLop: "PL21" }), dl).map((d) => d.khoa);
    expect(lech).toEqual(expect.arrayContaining(["CHU_SU_DUNG:16", "RANH_GPMB:14"]));
    expect(lechCanXacNhan(duAn({}), dl)).toEqual([]);
    expect(lechCanXacNhan(duAn({ chuanLop: "PL21", xacNhanPl21: { lech, ngay: "2026-12-07", nguoi: "cb" } }), dl)).toEqual([]);
  });
});

describe("BĐ-23: mẫu cấu hình theo đơn vị tư vấn", () => {
  test("đọc được mẫu dạng cũ và dạng 1.3.11 (đơn vị, lớp lệch đã ghi nhận)", () => {
    const cu = docMauCauHinh("A", new TextEncoder().encode(JSON.stringify(CAU_HINH_CU)));
    expect(cu).toEqual({ ten: "A", cauHinh: CAU_HINH_CU });
    const moi = docMauCauHinh("B", ghiMauCauHinh({ cauHinh: TT, donVi: "Đơn vị X", lechDaXacNhan: ["CHU_SU_DUNG:16"] }));
    expect(moi).toEqual({ ten: "B", cauHinh: TT, donVi: "Đơn vị X", lechDaXacNhan: ["CHU_SU_DUNG:16"] });
  });

  test("mẫu tổng tuyến có sẵn: khớp khi cùng lớp chủ, ranh GPMB và lớp đo vượt nằm trong mẫu", () => {
    expect(MAU_CO_SAN[0]!.lechDaXacNhan).toEqual(expect.arrayContaining(["CHU_SU_DUNG:16", "RANH_GPMB:14"]));
    expect(mauKhop({ ...CAU_HINH_MAC_DINH, chuSuDung: [16], ranhGpmb: [14], doVuotRanh: [9] }, MAU_CO_SAN)?.coSan).toBe(true);
    expect(mauKhop({ ...CAU_HINH_MAC_DINH, chuSuDung: [16], ranhGpmb: [14], doVuotRanh: [52] }, MAU_CO_SAN)).toBeUndefined();
    expect(mauKhop(CAU_HINH_MAC_DINH, MAU_CO_SAN)).toBeUndefined();
  });
});
