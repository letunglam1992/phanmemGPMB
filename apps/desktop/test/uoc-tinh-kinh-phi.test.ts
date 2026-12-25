import { describe, expect, it } from "vitest";
import { tongKhoanNhap, uocTinhKinhPhiDat, xaTrongBang } from "../src/uoc-tinh-kinh-phi";
import type { BangGiaDat } from "../src/du-lieu";

// Bảng giá giả định (cấu trúc NQ 152, số liệu kiểm thử)
const bang = {
  van_ban: "NQ 152/2025/NQ-HĐND",
  danh_muc_xa: ["Xã A", "Phường B"],
  dat_nong_nghiep: [
    { bang: "02", stt: 1, xa: "Xã A", loai_dat: "CLN", gia: 54 },
    { bang: "01", stt: 2, xa: "Xã A", loai_dat: "LUC", gia: 60 },
    { bang: "01", stt: 3, xa: "Xã A", loai_dat: "HNK", gia: 50 },
  ],
  dat_o: [{ bang: "05", loai_dat: "ONT", xa: "Xã A", stt: "1", nhom: "", tuyen: "QL 6", vt: [2000, 1200, null, 500, 300], canh_bao: [] }],
  dat_tmdv: [], dat_skc: [], dat_kcn_ccn: [],
} as unknown as BangGiaDat;

describe("1.4.5 (S4) — ước tính kinh phí đất từ bản đồ", () => {
  it("đất NN có giá theo xã, loại đất (nghìn đ → đ), gom theo xã + loại; BHK dùng giá HNK", () => {
    const r = uocTinhKinhPhiDat([
      { loaiDat: "CLN", dienTich: 100, xa: "xã a" },
      { loaiDat: "cln", dienTich: 50.5, xa: "Xã A" },
      { loaiDat: "BHK", dienTich: 10, xa: "Xã A" },
    ], bang);
    const cln = r.nhom.find((n) => n.loaiDat === "CLN")!;
    expect(cln).toMatchObject({ xa: "Xã A", soThua: 2, trangThai: "CO_GIA" });
    expect(cln.donGia!.toFixed()).toBe("54000");
    expect(cln.thanhTien!.toFixed()).toBe("8127000");
    expect(cln.nguon).toMatch(/Bảng 02, STT 1, Xã A, CLN: 54 nghìn/);
    expect(r.nhom.find((n) => n.loaiDat === "BHK")!.thanhTien!.toFixed()).toBe("500000");
    expect(r.tongCoGia.toFixed()).toBe("8627000");
  });

  it("đất ở chỉ nêu khoảng (theo tuyến, vị trí), không cộng; loại không có giá, thiếu loại đất, xã lạ → Thiếu căn cứ", () => {
    const r = uocTinhKinhPhiDat([
      { loaiDat: "ONT", dienTich: 10, xa: "Xã A" },
      { loaiDat: "DGT", dienTich: 30, xa: "Xã A" },
      { loaiDat: null, dienTich: 5, xa: "Xã A" },
      { loaiDat: "CLN", dienTich: 7, xa: "Xã Z" },
      { loaiDat: "CLN", dienTich: 0, xa: "Xã A" },
    ], bang);
    const ont = r.nhom.find((n) => n.loaiDat === "ONT")!;
    expect(ont.trangThai).toBe("KHOANG");
    expect([ont.khoang!.tienMin.toFixed(), ont.khoang!.tienMax.toFixed()]).toEqual(["3000000", "20000000"]);
    expect(r.nhom.filter((n) => n.trangThai === "THIEU").map((n) => n.nguon.split(":")[0])).toEqual(["Thiếu căn cứ", "Thiếu căn cứ", "Thiếu căn cứ"]);
    expect(r.tongCoGia.toFixed()).toBe("0");
    expect(r.dtThieu.toFixed()).toBe("42");
  });

  it("hệ số điều chỉnh giá đất của dự án nhân vào đơn giá, ghi văn bản; hệ số 1 bỏ qua", () => {
    const hs = { heSo: "1.2", vanBan: "QĐ giả định" };
    const r = uocTinhKinhPhiDat([{ loaiDat: "CLN", dienTich: 10, xa: "Xã A" }], bang, hs);
    expect(r.nhom[0]!.donGia!.toFixed()).toBe("64800");
    expect(r.nhom[0]!.nguon).toMatch(/hệ số 1.2 \(QĐ giả định\)/);
    expect(uocTinhKinhPhiDat([{ loaiDat: "CLN", dienTich: 10, xa: "Xã A" }], bang, { heSo: "1", vanBan: "x" }).heSo).toBeUndefined();
  });

  it("khoản nhập: thiếu căn cứ không cộng; tên xã bỏ tiền tố", () => {
    expect(tongKhoanNhap([{ noiDung: "Tài sản", soTien: "1.000.000", canCu: "Biên bản sơ bộ" }, { noiDung: "Hỗ trợ", soTien: "500000", canCu: "" }])).toMatchObject({ thieuCanCu: 1 });
    expect(tongKhoanNhap([{ noiDung: "Tài sản", soTien: "1.000.000", canCu: "BB" }]).tong.toFixed()).toBe("1000000");
    expect(xaTrongBang(bang, "phường b")).toBe("Phường B");
    expect(xaTrongBang(bang, "A")).toBe("Xã A");
  });
});
