/** 1.4.3 (KT-1): hook React tách khỏi du-lieu.ts để đồ thị tính toán (tinh-ho) không phụ thuộc React. */
import { useEffect, useMemo, useState } from "react";
import { donGiaSanNeuCo, donGiaTheoBo, napDonGia, type DongDonGia } from "./du-lieu";

/** Hook: bảng đơn giá theo bộ; `null` trong lúc nạp. */
export function useDonGiaTheoBo(khoa?: string): DongDonGia[] | null {
  const [san, setSan] = useState<DongDonGia[] | null>(donGiaSanNeuCo);
  useEffect(() => {
    if (!san) void napDonGia().then(setSan);
  }, [san]);
  return useMemo(() => (san ? donGiaTheoBo(khoa, san) : null), [khoa, san]);
}
