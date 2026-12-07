/**
 * 1.3.11 — Bản đồ GPMB tổng tuyến (BĐ-15…18): tình huống gặp trên 2 tệp thật người dùng cung cấp (đọc tại chỗ, KHÔNG đưa vào
 * kho), dựng lại bằng bản vẽ tổng hợp (họ tên, số liệu giả).
 */
import { describe, expect, test } from "vitest";
import { docDgn, dungThua, goiYCauHinh, soThuaLap, CAU_HINH_MAC_DINH } from "../src/index.js";
import { ptChu, ptDuong, vietDgnV8 } from "./viet-dgn-v8.js";

const X0 = 500000, Y0 = 2350000;
const d = (x: number, y: number): [number, number] => [X0 + x, Y0 + y];
const XS = [0, 10, 25, 45], YS = [0, 10, 22];
/** 6 thửa, diện tích khác nhau: hàng dưới 100, 150, 200 m²; hàng trên 120, 180, 240 m². Thửa i: cột i % 3, hàng i / 3. */
const luoi = () => [
  ...YS.map((y) => ptDuong(3, [d(0, y), d(45, y)], { lop: 10 })),
  ...XS.map((x) => ptDuong(3, [d(x, 0), d(x, 22)], { lop: 10 })),
];
const tam = (i: number) => ({ x: (XS[i % 3]! + XS[(i % 3) + 1]!) / 2, y: (YS[Math.floor(i / 3)]! + YS[Math.floor(i / 3) + 1]!) / 2 });
const DT = [100, 150, 200, 120, 180, 240];
/** Bộ nhãn phân số lớp 13: số thửa trên, diện tích dưới, loại đất bên trái. */
const nhan = (so: string, dt: number, x: number, y: number) => [
  ptChu(so, X0 + x, Y0 + y + 0.6, { lop: 13 }),
  ptChu(dt.toFixed(1), X0 + x, Y0 + y - 0.6, { lop: 13 }),
  ptChu("LUC", X0 + x - 2, Y0 + y, { lop: 13 }),
];

describe("BĐ-16: nhãn đặt ngoài thửa — gán theo diện tích khớp", () => {
  test("nhãn thửa 6 đặt trong thửa 5: chuyển sang thửa 6 (chưa có nhãn, DT khớp), gắn cờ; thửa 5 giữ nhãn của mình", () => {
    const chu: Uint8Array[] = [];
    for (let i = 0; i < 5; i++) chu.push(...nhan(String(i + 1), DT[i]!, tam(i).x - 2, tam(i).y + 2));
    chu.push(...nhan("6", 240, 21, 13)); // trong thửa 5 (x 10–25, y 10–22), sát ranh thửa 6
    const ban = docDgn(vietDgnV8([luoi(), chu]));
    const t = dungThua(ban, CAU_HINH_MAC_DINH).thua;
    const theoDt = (v: number) => t.find((x) => Math.abs(x.dienTichHinhHoc - v) < 0.01)!;
    expect(theoDt(240)).toMatchObject({ soThua: "6", dienTichGhi: 240, loaiDatBanDo: "LUC" });
    expect(theoDt(240).co).toContain("NHAN_NGOAI_THUA");
    expect(theoDt(180)).toMatchObject({ soThua: "5", dienTichGhi: 180 });
    expect(theoDt(180).co).not.toContain("NHAN_NGOAI_THUA");
    expect(theoDt(180).co).not.toContain("LECH_DIEN_TICH");
  });

  test("nhãn ngoài mọi thửa có DT khớp đúng một thửa chưa nhãn trong 20 m → gán; DT không khớp, quá xa, hay chỉ là kích thước cạnh → không gán", () => {
    const chu: Uint8Array[] = [];
    for (let i = 0; i < 4; i++) chu.push(...nhan(String(i + 1), DT[i]!, tam(i).x - 2, tam(i).y + 2));
    chu.push(...nhan("5", 180, 18, 30)); // ngoài bản vẽ, cách thửa 5 khoảng 8 m
    chu.push(...nhan("6", 999, 36, 30)); // DT không khớp thửa nào
    chu.push(ptChu("5,45", X0 + 30, Y0 + 16, { lop: 13 })); // kích thước cạnh trong thửa 6: không có số thửa đi cặp
    const ban = docDgn(vietDgnV8([luoi(), chu]));
    const t = dungThua(ban, CAU_HINH_MAC_DINH).thua;
    const theoDt = (v: number) => t.find((x) => Math.abs(x.dienTichHinhHoc - v) < 0.01)!;
    expect(theoDt(180)).toMatchObject({ soThua: "5", dienTichGhi: 180 });
    expect(theoDt(180).co).toContain("NHAN_NGOAI_THUA");
    expect(theoDt(240).soThua).toBeNull();
    expect(theoDt(240).co).not.toContain("NHAN_NGOAI_THUA");

    // xa hơn 20 m thì không gán
    const xa = docDgn(vietDgnV8([luoi(), [...chu.slice(0, 12), ...nhan("5", 180, 18, 50)]]));
    expect(dungThua(xa, CAU_HINH_MAC_DINH).thua.find((x) => Math.abs(x.dienTichHinhHoc - 180) < 0.01)!.soThua).toBeNull();
  });

  test("hai bộ nhãn cùng khớp một thửa → không gán bộ nào (không đoán)", () => {
    const chu: Uint8Array[] = [];
    for (let i = 0; i < 5; i++) chu.push(...nhan(String(i + 1), DT[i]!, tam(i).x - 2, tam(i).y + 2));
    chu.push(...nhan("6", 240, 30, 30), ...nhan("7", 240, 40, 30));
    const ban = docDgn(vietDgnV8([luoi(), chu]));
    const t6 = dungThua(ban, CAU_HINH_MAC_DINH).thua.find((x) => Math.abs(x.dienTichHinhHoc - 240) < 0.01)!;
    expect(t6.soThua).toBeNull();
  });
});

describe("BĐ-15, BĐ-18: gợi ý lớp chủ sử dụng, lớp ranh GPMB nét hở", () => {
  test("tên chủ ở lớp 16 (lớp 6 mặc định trống) → nhận lớp 16; ranh GPMB lớp 14 là đoạn thẳng rời → khép vùng", () => {
    const chu: Uint8Array[] = [];
    for (let i = 0; i < 6; i++) {
      chu.push(...nhan(String(i + 1), DT[i]!, tam(i).x - 2, tam(i).y + 2));
      chu.push(ptChu(`Lò Văn Giả ${"ABCDEF"[i]}`, X0 + tam(i).x - 3, Y0 + tam(i).y - 3, { lop: 16, unicode: true }));
    }
    // ranh GPMB: 3 hình chữ nhật trong thửa 1, 2, 3 — mỗi cạnh là một đoạn thẳng riêng
    const gpmb: Uint8Array[] = [];
    for (const [x0, x1] of [[2, 8], [12, 23], [27, 43]] as const)
      for (const [a, b] of [[d(x0, 2), d(x1, 2)], [d(x1, 2), d(x1, 6)], [d(x1, 6), d(x0, 6)], [d(x0, 6), d(x0, 2)]] as const) gpmb.push(ptDuong(3, [a, b], { lop: 14 }));
    const ban = docDgn(vietDgnV8([luoi(), gpmb, chu]));
    const g = goiYCauHinh(ban);
    expect(g.cauHinh.chuSuDung).toEqual([16]);
    expect(g.ghiChu.join("\n")).toMatch(/Lớp 16 là tên chủ sử dụng/);
    expect(g.cauHinh.ranhGpmb).toEqual([14]);
    expect(g.ghiChu.join("\n")).toMatch(/nét hở trên lớp 14 khép được 3 vùng/);
    const kq = dungThua(ban, g.cauHinh);
    expect(kq.thua.find((t) => t.soThua === "1")!.chuSuDung).toBe("Lò Văn Giả A");
    expect(kq.vungGpmb.filter((v) => v.nguon === "KHEP_TU_DUONG")).toHaveLength(3);
  });
});

describe("BĐ-17: số thửa lặp (tổng tuyến ghép nhiều tờ)", () => {
  test("soThuaLap: chỉ số thửa lặp trong cùng tờ / cùng chưa có tờ", () => {
    expect(soThuaLap([{ soTo: null, soThua: "1" }, { soTo: null, soThua: "1" }, { soTo: null, soThua: "1" }, { soTo: null, soThua: "2" }, { soTo: null, soThua: "2" }, { soTo: null, soThua: "3" }])).toEqual(["1", "2"]);
    expect(soThuaLap([{ soTo: "5", soThua: "1" }, { soTo: "6", soThua: "1" }, { soTo: null, soThua: null }, { soTo: null, soThua: null }])).toEqual([]);
  });

  test("gợi ý cấu hình cảnh báo khi ≥ 3 số thửa lặp", () => {
    const chu: Uint8Array[] = [];
    ["1", "2", "3", "1", "2", "3"].forEach((so, i) => chu.push(...nhan(so, DT[i]!, tam(i).x - 2, tam(i).y + 2)));
    const g = goiYCauHinh(docDgn(vietDgnV8([luoi(), chu])));
    expect(g.ghiChu.join("\n")).toMatch(/3 số thửa lặp lại trên bản vẽ/);
  });
});
