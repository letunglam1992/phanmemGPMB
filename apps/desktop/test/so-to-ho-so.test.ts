import { describe, expect, test } from "vitest";
import type { ThuaBanDo } from "@gpmb/gis";
import { goiYSoToTheoHoSo } from "../src/man/ban-do/so-to-ho-so";

const t = (soThua: string, dt: number) => ({ soThua, dienTichGhi: dt, dienTichHinhHoc: dt }) as unknown as ThuaBanDo;

describe("Gợi ý số tờ theo hồ sơ (1.3.13)", () => {
  const hoSo = [
    { soTo: "12", soThua: "1", dienTich: "100.0" }, { soTo: "12", soThua: "2", dienTich: "250.5" }, { soTo: "12", soThua: "3", dienTich: "80" },
    { soTo: "13", soThua: "1", dienTich: "400" }, { soTo: "13", soThua: "2", dienTich: "251" }, { soTo: "13", soThua: "3", dienTich: "90" },
  ];
  test("chọn tờ theo số thửa + diện tích khớp, kèm số thửa khớp làm căn cứ", () => {
    const kq = goiYSoToTheoHoSo([[t("1", 101), t("2", 250), t("3", 80.5), t("4", 60)], [t("1", 398), t("3", 91)]], hoSo);
    expect(kq[0]).toMatchObject({ soTo: "12", khop: 3, tong: 4, thuHai: { soTo: "13", khop: 1 } });
    expect(kq[1]).toMatchObject({ soTo: "13", khop: 2, tong: 2 });
  });
  test("không đủ căn cứ (1 thửa khớp, hai tờ ngang nhau, diện tích lệch) → không gợi ý", () => {
    expect(goiYSoToTheoHoSo([[t("1", 100)]], hoSo)[0]).toBeNull();
    expect(goiYSoToTheoHoSo([[t("2", 250.8), t("1", 999)]], hoSo)[0]).toBeNull();
    expect(goiYSoToTheoHoSo([[t("1", 200), t("3", 200)]], hoSo)[0]).toBeNull();
    expect(goiYSoToTheoHoSo([[t("1", 100), t("2", 250)]], [])[0]).toBeNull();
  });
});
