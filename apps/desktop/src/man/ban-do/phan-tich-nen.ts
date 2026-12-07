/**
 * 1.3.6 (BĐ-10) — Gọi phân tích bản đồ ở luồng nền (Web Worker); môi trường không có Worker (kiểm thử Node) thì chạy trực tiếp.
 * Mỗi lần gọi một worker riêng, xong thì đóng — không giữ bản vẽ trong bộ nhớ luồng nền.
 */
import { CAU_HINH_MAC_DINH, goiYCauHinh, type CauHinhLop, type KetQuaDocDgn } from "@gpmb/gis";
import { dungLai, phanTichNhieu, type BuocNap, type DuLieuBanDo, type MauCauHinh } from "./du-lieu";
import type { ViecNen } from "./phan-tich.worker";
import type { GoiYLuu } from "../../mo-hinh";

/** 1.3.13: theo dõi bước đang làm; hủy giữa chừng (dừng luồng nền, lời hứa bị từ chối với lỗi tên "AbortError"). */
export interface TuyChonNen { baoBuoc?: (b: BuocNap) => void; huy?: AbortSignal }
const loiHuy = () => Object.assign(new Error("Đã hủy đọc bản đồ"), { name: "AbortError" });

function chay(v: ViecNen, tc: TuyChonNen = {}): Promise<DuLieuBanDo> {
  if (tc.huy?.aborted) return Promise.reject(loiHuy());
  if (typeof Worker === "undefined") {
    if (v.loai === "NHIEU") return Promise.resolve(phanTichNhieu(v.ds, v.daChot, v.mau ?? [], v.goc, v.goiYSan, tc.baoBuoc));
    const g = goiYCauHinh(v.ban, CAU_HINH_MAC_DINH, v.tenTep);
    return Promise.resolve({ ...dungLai(v.ban, g.cauHinh, true, g.ghiChu), khung: { soToGoiY: g.soToGoiY, dienTichGpmbGhi: g.dienTichGpmbGhi, lopThuaNgoai: g.lopThuaNgoai } });
  }
  return new Promise((xong, loi) => {
    const w = new Worker(new URL("./phan-tich.worker.ts", import.meta.url), { type: "module" });
    const dung = () => {
      w.terminate();
      loi(loiHuy());
    };
    tc.huy?.addEventListener("abort", dung, { once: true });
    w.onmessage = (e: MessageEvent<{ ok?: DuLieuBanDo; loi?: string; buoc?: BuocNap }>) => {
      if (e.data.buoc) return tc.baoBuoc?.(e.data.buoc);
      tc.huy?.removeEventListener("abort", dung);
      w.terminate();
      if (e.data.ok) xong(e.data.ok);
      else loi(new Error(e.data.loi ?? "Lỗi đọc bản đồ"));
    };
    w.onerror = (e) => {
      tc.huy?.removeEventListener("abort", dung);
      w.terminate();
      loi(new Error(e.message || "Lỗi luồng nền khi đọc bản đồ"));
    };
    w.postMessage(v);
  });
}

export const phanTichNen = (ds: { khoa?: string; ten: string; bytes: Uint8Array; soTo?: string }[], daChot?: CauHinhLop, mau: MauCauHinh[] = [], goc?: CauHinhLop, goiYSan?: GoiYLuu, tc?: TuyChonNen) => chay({ loai: "NHIEU", ds, daChot, mau, goc, goiYSan }, tc);
export const goiYNen = (ban: KetQuaDocDgn, tenTep: string) => chay({ loai: "GOI_Y", ban, tenTep });
