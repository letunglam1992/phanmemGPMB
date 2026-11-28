import { describe, expect, it } from "vitest";
import cs0 from "../../../policy/goi/sonla-2026-03-31.json";
import type { BoChinhSach } from "@gpmb/core";
import { taoDuAnMau } from "../src/du-lieu-mau";
import type { DuAn, Ho, HoTroKhacHo } from "../src/mo-hinh";
import { tinhHo } from "../src/tinh-ho";
import { chuanHoaLuaChon } from "../src/thanh-phan/LuaChonMacDinh";

const cs = cs0 as unknown as BoChinhSach;
const { duAn, ho } = taoDuAnMau();
const h0 = ho[0]!;
const voi = (khac: HoTroKhacHo): Ho => ({ ...h0, hoTro: { ...h0.hoTro, khac } });
const b7 = (d: DuAn, h: Ho) => tinhHo(cs, d, h).nhom.find((x) => x.ma === "B.VII")?.dong.map((x) => x.dong) ?? [];
const k12 = { doiTuongCs: [{ id: "a", ten: "Thương binh", muc: "5000000", xacNhan: "XN 01" }], hoNgheo: { xacNhan: "QĐ hộ nghèo 3" }, khoan: [] };

describe("K-9 — lựa chọn mặc định của dự án cho điểm linh động", () => {
  it("VM-17: hộ chưa chọn → dùng mặc định của dự án, giải trình ghi nguồn; hộ chọn riêng → giữ lựa chọn của hộ", () => {
    const da: DuAn = { ...duAn, luaChonMacDinh: { vm17: { cach: "CAO_HON", lyDo: "Công văn hướng dẫn số 01 của đơn vị" } } };
    const md = b7(da, voi(k12));
    expect(md.map((d) => d.ma)).toEqual(["C14"]);
    expect(md[0]!.trangThai).not.toBe("CAN_XAC_NHAN");
    expect(md[0]!.luaChon[0]).toMatchObject({ ma: "VM-17", lyDo: "Mặc định của dự án (K-9): Công văn hướng dẫn số 01 của đơn vị" });
    const rieng = b7(da, voi({ ...k12, vm17: { cach: "CONG", lyDo: "Hai diện độc lập" } }));
    expect(rieng.map((d) => d.ma)).toEqual(["C14", "C15"]);
    expect(rieng[0]!.luaChon[0]!.lyDo).toBe("Hai diện độc lập");
  });
  it("mặc định thiếu lý do = chưa chọn (vẫn Cần xác nhận); không có mặc định → như trước", () => {
    const thieu: DuAn = { ...duAn, luaChonMacDinh: { vm17: { cach: "CONG", lyDo: "  " } } };
    expect(b7(thieu, voi(k12)).map((d) => d.trangThai)).toEqual(["CAN_XAC_NHAN", "CAN_XAC_NHAN"]);
    expect(b7(duAn, voi(k12)).map((d) => d.trangThai)).toEqual(["CAN_XAC_NHAN", "CAN_XAC_NHAN"]);
  });
  it("chuẩn hóa bộ lựa chọn: bỏ mục thiếu lý do, rỗng → undefined", () => {
    expect(chuanHoaLuaChon({ vm17: { cach: "CONG", lyDo: " a " }, conLai: { cach: "NN", lyDo: "" }, vm39: { lyDo: "b" } })).toEqual({ vm17: { cach: "CONG", lyDo: "a" }, vm39: { lyDo: "b" } });
    expect(chuanHoaLuaChon({ conLai: { cach: "KHONG", lyDo: " " } })).toBeUndefined();
    expect(chuanHoaLuaChon(null)).toBeUndefined();
  });
});
