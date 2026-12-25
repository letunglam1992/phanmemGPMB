/**
 * 1.4.5 (S3) — Gói tái lập phương án: bản phương án đã chốt/phê duyệt đóng thành MỘT tệp tự đủ để nhiều năm sau (thanh tra,
 * kiểm toán, quyết toán) mở lại và tính lại vẫn ra đúng từng đồng, kể cả khi phần mềm hay bộ chính sách đã thay đổi:
 * - bản phương án (dữ liệu hồ sơ từng hộ tại thời điểm chốt, kết quả từng khoản, mã băm của bản);
 * - NGUYÊN VĂN các bộ chính sách đã dùng (giá đất, đơn giá, tỷ lệ, căn cứ) — không chỉ mã bộ;
 * - tham số dự án dùng khi tính (xã, giá gạo, hạn mức, hệ số, làm tròn, lựa chọn mặc định, đợt thu hồi…);
 * - phiên bản phần mềm lập gói; mã băm SHA-256 của toàn bộ nội dung.
 * Kiểm tra gói: băm gói, băm bản phương án, rồi tính lại từng hộ bằng bộ chính sách TRONG GÓI và so với số đã chốt.
 * Gói chứa dữ liệu cá nhân của các hộ: chỉ lưu, chuyển theo quy định bảo vệ dữ liệu của đơn vị (phần mềm không gửi đi đâu).
 */
import type { BoChinhSach } from "@gpmb/core";
import type { DuAn } from "./mo-hinh";
import { kiemTraToanVen, sha256, type PhienBanPA } from "./phuong-an";
import { boCuaHo } from "./dot-thu-hoi";
import { tinhHoMoi, type CotTongHop } from "./tinh-ho";

export const LOAI_GOI_TAI_LAP = "GPMB_GOI_TAI_LAP";
export const PHIEN_BAN_GOI = 1;

export interface GoiTaiLap {
  loai: typeof LOAI_GOI_TAI_LAP;
  phienBanGoi: number;
  phanMem: string;
  luc: string;
  nguoi: string;
  duAn: DuAn;
  phuongAn: PhienBanPA;
  boChinhSach: Record<string, BoChinhSach>;
  bam: string;
}

const noiDungBam = (g: Omit<GoiTaiLap, "bam">) => JSON.stringify([g.loai, g.phienBanGoi, g.phanMem, g.luc, g.nguoi, g.duAn, g.phuongAn, g.boChinhSach]);

/** Dự án dùng để tính: bỏ phần không ảnh hưởng số tiền và nặng (bản đồ, các bản phương án, tài liệu). */
function duAnTinh(d: DuAn, p: PhienBanPA): DuAn {
  const { banDo: _b, phuongAn: _p, ...con } = d as DuAn & { banDo?: unknown; phuongAn?: unknown };
  return structuredClone({ ...con, ...p.thamSoDuAn, boChinhSach: p.boChinhSach }) as DuAn;
}

export async function taoGoiTaiLap(p: PhienBanPA, duAn: DuAn, layBo: (khoa: string) => BoChinhSach | undefined, o: { phanMem: string; nguoi: string; luc?: string }): Promise<GoiTaiLap> {
  const d = duAnTinh(duAn, p);
  const khoa = new Set([p.boChinhSach, ...p.ho.map((h) => boCuaHo(d, h.duLieu))]);
  const bo: Record<string, BoChinhSach> = {};
  for (const k of khoa) {
    const b = layBo(k);
    if (!b) throw new Error(`Máy này không có bộ chính sách "${k}" đã dùng khi chốt — không lập được gói tái lập đầy đủ.`);
    bo[k] = structuredClone(b);
  }
  const g = { loai: LOAI_GOI_TAI_LAP, phienBanGoi: PHIEN_BAN_GOI, phanMem: o.phanMem, luc: o.luc ?? new Date().toISOString(), nguoi: o.nguoi, duAn: d, phuongAn: structuredClone(p), boChinhSach: bo } as const;
  return { ...g, bam: await sha256(noiDungBam(g)) };
}

export interface KetQuaHoTaiLap {
  ma: string;
  ten: string;
  tongChot: string;
  tongTinhLai: string;
  khop: boolean;
  /** Các cột tổng hợp lệch (mã cột: số chốt → số tính lại). */
  lech: { cot: CotTongHop; chot: string; tinhLai: string }[];
}

export interface KetQuaKiemTraGoi {
  bamGoi: boolean;
  bamPhuongAn: boolean;
  ho: KetQuaHoTaiLap[];
  khop: boolean;
  phanMemLap: string;
  phanMemKiem: string;
}

export function docGoiTaiLap(chu: string): GoiTaiLap {
  let g: GoiTaiLap;
  try {
    g = JSON.parse(chu) as GoiTaiLap;
  } catch {
    throw new Error("Tệp không phải gói tái lập phương án (không đọc được JSON).");
  }
  if (g?.loai !== LOAI_GOI_TAI_LAP || !g.phuongAn || !g.boChinhSach || !g.duAn) throw new Error("Tệp không phải gói tái lập phương án.");
  if (g.phienBanGoi > PHIEN_BAN_GOI) throw new Error(`Gói lập bằng phiên bản mới hơn (${g.phanMem}) — cập nhật phần mềm để kiểm tra.`);
  return g;
}

/** Kiểm tra gói: toàn vẹn (băm) và tính lại từng hộ bằng bộ chính sách trong gói. */
export async function kiemTraGoiTaiLap(g: GoiTaiLap, phanMemKiem: string): Promise<KetQuaKiemTraGoi> {
  const { bam, ...con } = g;
  const bamGoi = (await sha256(noiDungBam(con))) === bam;
  const bamPhuongAn = await kiemTraToanVen(g.phuongAn);
  const ho: KetQuaHoTaiLap[] = g.phuongAn.ho.map((hc) => {
    const khoa = boCuaHo(g.duAn, hc.duLieu);
    const cs = g.boChinhSach[khoa];
    if (!cs) return { ma: hc.ma, ten: hc.ten, tongChot: hc.tong, tongTinhLai: "", khop: false, lech: [] };
    const k = tinhHoMoi(cs, { ...g.duAn, boChinhSach: khoa }, structuredClone(hc.duLieu));
    const lech = (Object.keys(hc.theoCot) as CotTongHop[])
      .map((cot) => ({ cot, chot: hc.theoCot[cot], tinhLai: (k.theoCot[cot] ?? null)?.toFixed() ?? "0" }))
      .filter((x) => x.chot !== x.tinhLai);
    const tongTinhLai = k.tong.tongLamTron.toFixed();
    return { ma: hc.ma, ten: hc.ten, tongChot: hc.tong, tongTinhLai, khop: tongTinhLai === hc.tong && !lech.length, lech };
  });
  return { bamGoi, bamPhuongAn, ho, khop: bamGoi && bamPhuongAn && ho.every((x) => x.khop), phanMemLap: g.phanMem, phanMemKiem };
}
