/**
 * 1.4.3 (KT-2) — Kiểm thử bất biến cho tiền: sinh ngẫu nhiên (có hạt giống, lặp lại được) hàng trăm hồ sơ rồi kiểm các
 * điều PHẢI luôn đúng, bất kể số liệu. Khi một ca sai, thông báo ghi số hạt giống để dựng lại đúng ca đó.
 */
import { describe, expect, it } from "vitest";
import Decimal from "decimal.js";
import cs0 from "../../../policy/goi/sonla-2026-10-06.json";
import type { BoChinhSach } from "@gpmb/core";
import { tinhHoMoi, type CotTongHop, type KetQuaHo } from "../src/tinh-ho";
import { taoDuAnMau } from "../src/du-lieu-mau";
import type { Ho, Thua } from "../src/mo-hinh";

const cs = cs0 as unknown as BoChinhSach;
const SO_CA = 150;

/** Bộ sinh số giả ngẫu nhiên mulberry32 — cùng hạt giống cho cùng dãy số. */
function taoNgauNhien(hat: number) {
  let a = hat >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const nguyen = (min: number, max: number) => min + Math.floor(r() * (max - min + 1));
  const chon = <T,>(ds: readonly T[]) => ds[Math.floor(r() * ds.length)]!;
  return { r, nguyen, chon };
}

const LOAI_DAT = ["CLN", "HNK", "LUC", "BHK", "NTS", "RSX"] as const;

function sinhHo(hat: number): Ho {
  const g = taoNgauNhien(hat);
  const mau = taoDuAnMau().ho[0]!;
  const soThua = g.nguyen(1, 6);
  const thua: Thua[] = Array.from({ length: soThua }, (_, i) => {
    const dt = new Decimal(g.nguyen(100, 80000)).div(10); // 10,0 – 8.000,0 m², một chữ số thập phân
    const th = g.r() < 0.5 ? dt : dt.mul(g.nguyen(1, 100)).div(100).toDecimalPlaces(1, Decimal.ROUND_DOWN);
    return {
      id: `t${hat}-${i}`, soTo: String(g.nguyen(1, 40)), soThua: String(100 + i), loaiDat: g.chon(LOAI_DAT),
      dienTich: dt.toString(), dienTichThuHoi: (th.gt(0) ? th : dt).toString(), nguonGoc: "Nhà nước giao",
      gia: { giaNghinDong: String(g.nguyen(15, 250)), nguon: "Sinh ngẫu nhiên (kiểm thử)" },
    } as Thua;
  });
  const taiSan = Array.from({ length: g.nguyen(0, 5) }, (_, i) => ({
    id: `ts${hat}-${i}`, thuaId: g.chon(thua).id, dot: 1, loai: "KHAC" as const, ten: `Tài sản ${i}`, donVi: "m",
    khoiLuong: String(g.nguyen(1, 500)), heSo: "1", donGia: String(g.nguyen(1, 2000) * 1000), canCu: "Kiểm thử", phan: g.r() < 0.5 ? "HO_TRO" : "BOI_THUONG",
  }));
  return { ...mau, id: `h${hat}`, thua, taiSan: taiSan as Ho["taiSan"], hoTro: { chuyenDoiNghe: g.r() < 0.7 }, khauTru: String(g.nguyen(0, 3) * 1_000_000) };
}

const tongTamTinh = (kq: KetQuaHo) => kq.tatCa.filter((x) => x.dong.trangThai === "TAM_TINH" && x.dong.thanhTien).reduce((s, x) => s.plus(x.dong.thanhTien!), new Decimal(0));
const tongCot = (kq: KetQuaHo) => Object.values(kq.theoCot).reduce((s, v) => s.plus(v), new Decimal(0));
const COT: CotTongHop[] = ["BT_DAT", "BT_CAY", "BT_TAI_SAN", "HT_DAT", "HT_TAI_SAN", "HT_CAY", "HT_CDN", "HT_KHAC"];

/** Chạy `kiem` trên SO_CA hồ sơ ngẫu nhiên; lỗi đầu tiên được ghi kèm hạt giống. */
function moiCa(kiem: (ho: Ho, hat: number) => void) {
  for (let hat = 1; hat <= SO_CA; hat++) {
    try {
      kiem(sinhHo(hat), hat);
    } catch (e) {
      throw new Error(`Hạt giống ${hat}: ${(e as Error).message}`);
    }
  }
}

describe("KT-2 — bất biến tiền (hồ sơ sinh ngẫu nhiên)", () => {
  const { duAn } = taoDuAnMau();
  const buoc = new Decimal(cs.lamTron.tienBuoc);

  it("dữ liệu sinh ra phủ các cột chính (để các bất biến dưới đây có ý nghĩa)", () => {
    const co = new Set<string>();
    moiCa((ho) => { const kq = tinhHoMoi(cs, duAn, ho); for (const c of COT) if (kq.theoCot[c].gt(0)) co.add(c); });
    for (const c of ["BT_DAT", "BT_TAI_SAN", "HT_TAI_SAN", "HT_CDN"]) expect([...co]).toContain(c);
  });

  it("tính hai lần cho cùng kết quả (tất định)", () => {
    moiCa((ho) => {
      const a = tinhHoMoi(cs, duAn, ho), b = tinhHoMoi(cs, duAn, structuredClone(ho));
      expect(b.tong.tongLamTron.toString()).toBe(a.tong.tongLamTron.toString());
      for (const c of COT) expect(b.theoCot[c].toString()).toBe(a.theoCot[c].toString());
    });
  });

  it("tổng chưa làm tròn = cộng các dòng tạm tính = cộng các cột = bồi thường + hỗ trợ", () => {
    moiCa((ho) => {
      const kq = tinhHoMoi(cs, duAn, ho);
      const t = tongTamTinh(kq);
      expect(kq.tong.tongChuaLamTron.toString()).toBe(t.toString());
      expect(tongCot(kq).toString()).toBe(t.toString());
      expect(kq.tongBoiThuong.plus(kq.tongHoTro).toString()).toBe(t.toString());
    });
  });

  it("không có dòng tiền âm; mọi dòng có tiền đều ghi căn cứ", () => {
    moiCa((ho) => {
      for (const x of tinhHoMoi(cs, duAn, ho).tatCa) {
        if (x.dong.thanhTien) expect(x.dong.thanhTien.isNeg(), x.dong.noiDung).toBe(false);
        if (x.dong.thanhTien && x.dong.trangThai === "TAM_TINH") expect(x.dong.canCu.length, x.dong.noiDung).toBeGreaterThan(0);
      }
    });
  });

  it("làm tròn: bội số của bước làm tròn, lệch dưới một bước; còn lại = tổng làm tròn − khấu trừ", () => {
    moiCa((ho) => {
      const kq = tinhHoMoi(cs, duAn, ho);
      expect(kq.tong.tongLamTron.mod(buoc).isZero()).toBe(true);
      expect(kq.tong.tongLamTron.minus(kq.tong.tongChuaLamTron).abs().lt(buoc)).toBe(true);
      expect(kq.tong.chenhLechLamTron.toString()).toBe(kq.tong.tongLamTron.minus(kq.tong.tongChuaLamTron).toString());
      expect(kq.conLai.toString()).toBe(kq.tong.tongLamTron.minus(kq.khauTru).toString());
    });
  });

  it("đổi thứ tự thửa không đổi tiền từng cột, kể cả HT_CDN (hạn mức chia theo tỷ lệ diện tích — K-1, QD-52)", () => {
    moiCa((ho, hat) => {
      const g = taoNgauNhien(hat * 7919);
      const dao = { ...ho, thua: [...ho.thua].sort(() => g.r() - 0.5) };
      // hạn mức hẹp (2.000 m²) để phần lớn hồ sơ vượt hạn mức, buộc chia hạn mức giữa các thửa
      for (const da of [duAn, { ...duAn, hanMucNN: { m2: "2000", canCu: "Kiểm thử" } }]) {
        const a = tinhHoMoi(cs, da, ho), b = tinhHoMoi(cs, da, dao);
        for (const c of COT) expect(b.theoCot[c].toString(), c).toBe(a.theoCot[c].toString());
      }
    });
  });

  it("thu hồi một phần không lớn hơn thu hồi toàn bộ thửa (từng cột đất và tổng)", () => {
    moiCa((ho) => {
      const toanBo = { ...ho, thua: ho.thua.map((t) => ({ ...t, dienTichThuHoi: t.dienTich })) };
      const a = tinhHoMoi(cs, duAn, ho), b = tinhHoMoi(cs, duAn, toanBo);
      for (const c of ["BT_DAT", "HT_DAT", "HT_CDN"] as const) expect(a.theoCot[c].lte(b.theoCot[c]), c).toBe(true);
      expect(a.tong.tongChuaLamTron.lte(b.tong.tongChuaLamTron)).toBe(true);
    });
  });

  it("bồi thường đất = Σ diện tích thu hồi × giá đất (nghìn đồng/m² × 1.000), đúng tới đồng", () => {
    moiCa((ho) => {
      const kq = tinhHoMoi(cs, duAn, ho);
      const mongDoi = ho.thua.reduce((s, t) => s.plus(new Decimal(t.dienTichThuHoi).mul(t.gia!.giaNghinDong).mul(1000)), new Decimal(0));
      expect(kq.theoCot.BT_DAT.toString()).toBe(mongDoi.toString());
    });
  });
});
