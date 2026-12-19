/**
 * 1.4.3 (KT-5) — Bộ nhớ đệm bền kết quả dựng bản đồ (IndexedDB riêng "gpmb-dem-ban-do", không thuộc dữ liệu nghiệp vụ,
 * không vào bản sao lưu, xóa lúc nào cũng được). Mở lại bản đồ đã dựng: không đọc tệp, không phân tích, không dựng lại
 * thửa — chỉ đọc kết quả đã lưu. Khóa gồm: phiên bản phần mềm (đổi cách dựng thì tự bỏ), các tệp đang dựng
 * (khoaTepBanDo: lần nạp, tờ ghép, bật/tắt, số tờ), cấu hình lớp đã chốt / gốc / gợi ý đã lưu. Chỉ giữ GIU bản mới nhất.
 * Không có IndexedDB (kiểm thử Node) hoặc lỗi đọc/ghi → coi như không có bản đệm, dựng như cũ.
 */
import type { DuLieuBanDo } from "./du-lieu";

const TEN = "gpmb-dem-ban-do";
const KHO = "ketQua";
export const GIU = 4;

let moSan: Promise<IDBDatabase | null> | null = null;
function mo(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return (moSan ??= new Promise((xong) => {
    try {
      const r = indexedDB.open(TEN, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(KHO);
      r.onsuccess = () => xong(r.result);
      r.onerror = () => xong(null);
    } catch {
      xong(null);
    }
  }));
}

interface MucDem { khoa: string; luc: number; d: DuLieuBanDo }

const yeuCau = <T,>(r: IDBRequest<T>) => new Promise<T>((xong, loi) => { r.onsuccess = () => xong(r.result); r.onerror = () => loi(r.error); });

export async function docDemBen(duAnId: string, khoa: string): Promise<DuLieuBanDo | null> {
  try {
    const db = await mo();
    if (!db) return null;
    const m = await yeuCau<MucDem | undefined>(db.transaction(KHO).objectStore(KHO).get(duAnId));
    return m && m.khoa === khoa ? m.d : null;
  } catch {
    return null;
  }
}

export async function ghiDemBen(duAnId: string, khoa: string, d: DuLieuBanDo): Promise<void> {
  try {
    const db = await mo();
    if (!db) return;
    const s = db.transaction(KHO, "readwrite").objectStore(KHO);
    await yeuCau(s.put({ khoa, luc: Date.now(), d } satisfies MucDem, duAnId));
    // chỉ giữ GIU dự án mở gần nhất (bản vẽ tuyến dài có thể vài chục MB)
    const tx = db.transaction(KHO, "readwrite").objectStore(KHO);
    const [khoa2, ds] = await Promise.all([yeuCau(tx.getAllKeys()), yeuCau<MucDem[]>(tx.getAll())]);
    const thua = khoa2.map((k, i) => ({ k, luc: ds[i]!.luc })).sort((a, b) => b.luc - a.luc).slice(GIU);
    for (const x of thua) tx.delete(x.k);
  } catch {
    /* hết chỗ / bị chặn: bỏ qua, lần sau dựng lại */
  }
}

export async function xoaDemBen(duAnId?: string): Promise<void> {
  try {
    const db = await mo();
    if (!db) return;
    const s = db.transaction(KHO, "readwrite").objectStore(KHO);
    await yeuCau(duAnId ? s.delete(duAnId) : s.clear());
  } catch {
    /* bỏ qua */
  }
}
