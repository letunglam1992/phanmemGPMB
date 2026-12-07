/** Hàm dùng chung của màn Gửi tỉnh / Tổng hợp tỉnh (K-4: tách từ man/TongHopTinh.tsx). */


export const ngayGio = (iso: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  const h = (n: number) => String(n).padStart(2, "0");
  return `${h(d.getDate())}/${h(d.getMonth() + 1)}/${d.getFullYear()} ${h(d.getHours())}:${h(d.getMinutes())}`;
};
export const homNay = () => new Date().toISOString().slice(0, 10);
export const loiChu = (e: unknown) => String((e as Error)?.message ?? e);
export const docTep = (f: File) => f.arrayBuffer().then((b) => new Uint8Array(b));
