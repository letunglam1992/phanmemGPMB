/** 1.3.11 — BĐ-19, BĐ-20, BĐ-23: chuẩn lớp PL 21 của bản đồ, chặn tạo hồ sơ khi lớp lệch chưa xác nhận, mẫu theo đơn vị tư vấn. */
import { describe, expect, test } from "vitest";
import { CAU_HINH_CU, CAU_HINH_MAC_DINH } from "@gpmb/gis";
import { cauHinhGoc, docMauCauHinh, ghiMauCauHinh, goiYDeLuu, khoaTepBanDo, mauKhop, MAU_CO_SAN, nhapMauCauHinh, phanTichNhieu, xuatMauCauHinh, type DuLieuBanDo } from "../src/man/ban-do/du-lieu";
import { taiLieuDoiChieuPl21 } from "../src/man/ban-do/bien-ban-pl21";
import { taoDocx } from "../src/van-ban/tai-lieu-don-gian";
import { VietDgn } from "../../../packages/gis/test/viet-dgn";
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

describe("BĐ-27: xuất, nhập mẫu cấu hình (.json)", () => {
  test("xuất rồi nhập lại giữ tên, đơn vị, cấu hình, lớp lệch", () => {
    const m = MAU_CO_SAN[0]!;
    const lai = nhapMauCauHinh("x.json", xuatMauCauHinh(m));
    expect(lai).toEqual({ ten: m.ten, donVi: m.donVi, cauHinh: m.cauHinh, lechDaXacNhan: m.lechDaXacNhan });
  });
  test("tệp sai: không phải JSON, thiếu lớp, lớp không phải số nguyên → báo lỗi; mẫu dạng cũ lấy tên theo tệp", () => {
    const e = (x: unknown) => new TextEncoder().encode(typeof x === "string" ? x : JSON.stringify(x));
    expect(() => nhapMauCauHinh("a.json", e("{khong"))).toThrow(/không phải JSON/);
    expect(() => nhapMauCauHinh("a.json", e({ phienBan: 2, cauHinh: { ...CAU_HINH_MAC_DINH, ranhThua: undefined } }))).toThrow(/ranhThua/);
    expect(() => nhapMauCauHinh("a.json", e({ ...CAU_HINH_MAC_DINH, chuSuDung: ["16"] }))).toThrow(/chuSuDung/);
    expect(nhapMauCauHinh("Don vi A.json", e(CAU_HINH_CU)).ten).toBe("Don vi A");
  });
});

describe("BĐ-26: phiếu đối chiếu Phụ lục 21 (Word)", () => {
  test("ghi lớp lệch, người xác nhận, căn cứ; tạo được .docx", () => {
    const dl2 = { cauHinh: TT, ban: { phanTu: [], bangMau: null }, kq: { thua: [], nhanNgoaiThua: [] } } as unknown as DuLieuBanDo;
    const da = duAn({ chuanLop: "PL21", tenTep: "tt.dgn", mauNhanDang: { ten: "Tổng tuyến", lech: [] }, xacNhanPl21: { lech: lechCanXacNhan(duAn({ chuanLop: "PL21" }), dl2).map((d) => d.khoa), ngay: "2026-12-07T00:00:00Z", nguoi: "Cán bộ A" } });
    (da as { ten: string }).ten = "Dự án thử";
    const tl = taiLieuDoiChieuPl21(da, dl2, "2026-12-07T08:00:00Z");
    const chu = JSON.stringify(tl);
    expect(chu).toMatch(/điểm d khoản 1 Điều 16/);
    expect(chu).toMatch(/đã được xác nhận là quy ước của đơn vị đo đạc — Cán bộ A/);
    expect(chu).toMatch(/Lệch PL 21/);
    expect(taoDocx(tl).length).toBeGreaterThan(1000);
  });
});

describe("1.3.12: lưu gợi ý cấu hình — mở lại bản đồ không nhận dạng lại", () => {
  test("goiYDeLuu chỉ khi chưa chốt; khóa theo tệp; phanTichNhieu dùng gợi ý đã lưu, vẫn là gợi ý chưa chốt", () => {
    const v = new VietDgn(1000, 1, [0, 0]);
    let x = 500000;
    for (let i = 0; i < 3; i++) {
      v.duongGap({ lop: 10 }, [[x, 1350000], [x + 20, 1350000], [x + 20, 1350020], [x, 1350020], [x, 1350000]], 6).chu({ lop: 4 }, [x + 5, 1350008], String(i + 1)).chu({ lop: 5 }, [x + 5, 1350004], "7");
      x += 20;
    }
    const bytes = new Uint8Array(v.xuat());
    const d = phanTichNhieu([{ ten: "a.dgn", bytes }]);
    const b = { tenTep: "a.dgn", ngayNhap: "2026-12-07T00:00:00Z", chuanLop: "PL21" } as never as NonNullable<DuAn["banDo"]>;
    const gy = goiYDeLuu(b, d)!;
    expect(gy.khoa).toBe(khoaTepBanDo(b));
    expect(gy.cauHinh.soTo).toEqual([5]);
    expect(goiYDeLuu({ ...b, cauHinh: gy.cauHinh }, d)).toBeNull(); // đã chốt
    expect(khoaTepBanDo({ ...b, tepGhep: [{ id: "t2" } as never] })).not.toBe(gy.khoa); // ghép tờ → tính lại
    const lai = phanTichNhieu([{ ten: "a.dgn", bytes }], undefined, [], undefined, { ...gy, ghiChu: ["ghi chú đã lưu"] });
    expect(lai.laGoiY).toBe(true);
    expect(lai.ghiChuGoiY).toEqual(["ghi chú đã lưu"]);
    expect(lai.kq.thua.map((t) => t.ma).sort()).toEqual(d.kq.thua.map((t) => t.ma).sort());
  });
});
