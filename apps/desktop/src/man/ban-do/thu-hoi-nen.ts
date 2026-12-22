/**
 * 1.4.4 (M6) — Diện tích thu hồi theo phạm vi đang chọn. Tuyến nhỏ (< NGUONG_NEN thửa): tính ngay trên luồng giao diện
 * (vài chục mili giây). Tuyến lớn (vài trăm km, hàng chục nghìn thửa — khoảng 0,1 s / 1.000 thửa): tính ở luồng nền để
 * màn hình không đứng khi chọn vùng; trong lúc tính vẫn hiện kết quả trước, `dangTinh = true`.
 * Không có Worker (kiểm thử Node): tính ngay.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { tinhDienTichThuHoi, type DienTichThuHoi, type Diem, type ThuaBanDo } from "@gpmb/gis";
import type { ViecThuHoi } from "./thu-hoi.worker";

export const NGUONG_NEN = 2000;

export const nenTinhNen = (soThua: number) => soThua >= NGUONG_NEN && typeof Worker !== "undefined";

export function useDienTichThuHoi(thua: ThuaBanDo[] | null, ranh: Diem[][][]): { r: DienTichThuHoi[] | null; dangTinh: boolean } {
  const nen = !!thua && nenTinhNen(thua.length);
  const ngay = useMemo(() => (!nen && thua && ranh.length ? tinhDienTichThuHoi(thua, ranh) : null), [nen, thua, ranh]);
  const [kqNen, setKqNen] = useState<{ thua: ThuaBanDo[]; ranh: Diem[][][]; r: DienTichThuHoi[] } | null>(null);
  const [dangTinh, setDangTinh] = useState(false);
  const w = useRef<{ w: Worker; thua: ThuaBanDo[] | null; id: number } | null>(null);

  useEffect(() => () => { w.current?.w.terminate(); w.current = null; }, []);
  useEffect(() => {
    if (!nen || !thua || !ranh.length) {
      setDangTinh(false);
      return;
    }
    if (!w.current) w.current = { w: new Worker(new URL("./thu-hoi.worker.ts", import.meta.url), { type: "module" }), thua: null, id: 0 };
    const c = w.current;
    if (c.thua !== thua) {
      c.w.postMessage({ loai: "THUA", thua } satisfies ViecThuHoi);
      c.thua = thua;
    }
    const id = ++c.id;
    setDangTinh(true);
    c.w.onmessage = (e: MessageEvent<{ id: number; kq?: DienTichThuHoi[]; loi?: string }>) => {
      if (e.data.id !== c.id) return; // đã có yêu cầu mới hơn
      setDangTinh(false);
      if (e.data.kq) setKqNen({ thua, ranh, r: e.data.kq });
    };
    c.w.postMessage({ loai: "TINH", id, ranh } satisfies ViecThuHoi);
  }, [nen, thua, ranh]);

  if (!thua || !ranh.length) return { r: null, dangTinh: false };
  if (!nen) return { r: ngay, dangTinh: false };
  // kết quả nền của đúng danh sách thửa này (phạm vi cũ trong lúc chờ phạm vi mới)
  return { r: kqNen && kqNen.thua === thua ? kqNen.r : null, dangTinh };
}
