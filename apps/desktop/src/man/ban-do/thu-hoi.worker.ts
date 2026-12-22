/// <reference lib="webworker" />
/**
 * 1.4.4 (M6) — Tính diện tích thu hồi ở luồng nền cho tuyến lớn (thu-hoi-nen.ts): giữ danh sách thửa trong luồng nền,
 * mỗi lần đổi phạm vi chỉ gửi vùng ranh. Dữ liệu không rời máy.
 */
import { tinhDienTichThuHoi, type Diem, type ThuaBanDo } from "@gpmb/gis";

export type ViecThuHoi = { loai: "THUA"; thua: ThuaBanDo[] } | { loai: "TINH"; id: number; ranh: Diem[][][] };

let thua: ThuaBanDo[] = [];
self.onmessage = (e: MessageEvent<ViecThuHoi>) => {
  const v = e.data;
  if (v.loai === "THUA") {
    thua = v.thua;
    return;
  }
  try {
    postMessage({ id: v.id, kq: tinhDienTichThuHoi(thua, v.ranh) });
  } catch (er) {
    postMessage({ id: v.id, loi: (er as Error).message || String(er) });
  }
};
