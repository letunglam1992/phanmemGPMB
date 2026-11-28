/**
 * BĐ-12 (docs/23): xuất phần thửa thu hồi (giao giữa thửa và ranh GPMB / thửa chọn) ra GeoJSON và DXF để trả đơn vị đo đạc,
 * chồng lên QGIS / MicroStation. Tọa độ giữ nguyên hệ của tệp bản đồ gốc (VN-2000, mét) — phần mềm không đổi hệ, không gán mã
 * EPSG: người mở tệp chọn hệ tọa độ đúng với tệp gốc.
 * Thuộc tính: tờ, thửa, loại đất trên bản đồ, DT hình học, DT thu hồi (hình học — đối chiếu, không thay số liệu trích đo được duyệt),
 * phạm vi, mã hồ sơ đã liên kết, hiện trạng GPMB. Không xuất họ tên, số định danh.
 */
import type { DienTichThuHoi, Diem, ThuaBanDo } from "@gpmb/gis";

export interface ThuaXuat {
  thua: ThuaBanDo;
  thuHoi: DienTichThuHoi;
  maHoSo?: string;
  hienTrang?: string;
}

const lam = (n: number, so = 3) => Number(n.toFixed(so));
const dongVong = (v: Diem[]): [number, number][] => {
  const ds = v.map((d) => [lam(d.x), lam(d.y)] as [number, number]);
  if (ds.length && (ds[0]![0] !== ds[ds.length - 1]![0] || ds[0]![1] !== ds[ds.length - 1]![1])) ds.push(ds[0]!);
  return ds;
};

/** Chỉ thửa có phần thu hồi > 0 và có hình. */
export const locThuHoi = (ds: ThuaXuat[]) => ds.filter((x) => x.thuHoi.dienTichThuHoi > 0 && x.thuHoi.vongThuHoi.some((p) => p[0]?.length));

export function geoJsonThuHoi(ds: ThuaXuat[], tenDuAn: string): string {
  const features = locThuHoi(ds).map((x) => ({
    type: "Feature",
    properties: {
      to: x.thua.soTo,
      thua: x.thua.soThua,
      loai_dat_bd: x.thua.loaiDatBanDo,
      dt_hinh_hoc: lam(x.thuHoi.dienTichHinhHoc, 1),
      dt_thu_hoi: lam(x.thuHoi.dienTichThuHoi, 1),
      pham_vi: x.thuHoi.phamVi,
      ma_ho_so: x.maHoSo ?? null,
      hien_trang: x.hienTrang ?? null,
    },
    geometry: { type: "MultiPolygon", coordinates: x.thuHoi.vongThuHoi.filter((p) => p[0]?.length).map((p) => p.map(dongVong)) },
  }));
  return JSON.stringify(
    {
      type: "FeatureCollection",
      name: `Thua thu hoi - ${tenDuAn}`,
      ghi_chu: "Tọa độ theo hệ của tệp bản đồ gốc (VN-2000, mét). DT thu hồi tính hình học để đối chiếu, không thay số liệu trích đo được duyệt.",
      features,
    },
    null,
    1,
  );
}

/** Chữ trong DXF R12: ký tự ngoài ASCII ghi dạng \U+XXXX (AutoCAD, MicroStation đọc được). */
export const chuDxf = (s: string) => [...s].map((c) => (c.charCodeAt(0) < 128 ? c : `\\U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`)).join("");

/** DXF chữ R12 (AC1009): lớp THU_HOI (đường bao phần thu hồi, khép kín) và THU_HOI_NHAN (tờ/thửa, mã hồ sơ, DT thu hồi). */
export function dxfThuHoi(ds: ThuaXuat[], coChu = 1.5): string {
  const o: string[] = [];
  const g = (ma: number, gt: string | number) => o.push(String(ma), String(gt));
  g(0, "SECTION"); g(2, "HEADER"); g(9, "$ACADVER"); g(1, "AC1009"); g(9, "$INSUNITS"); g(70, 6); g(0, "ENDSEC");
  g(0, "SECTION"); g(2, "TABLES"); g(0, "TABLE"); g(2, "LAYER"); g(70, 2);
  for (const [ten, mau] of [["THU_HOI", 1], ["THU_HOI_NHAN", 7]] as const) { g(0, "LAYER"); g(2, ten); g(70, 0); g(62, mau); g(6, "CONTINUOUS"); }
  g(0, "ENDTAB"); g(0, "ENDSEC");
  g(0, "SECTION"); g(2, "ENTITIES");
  for (const x of locThuHoi(ds)) {
    for (const p of x.thuHoi.vongThuHoi) for (const v of p) {
      if (v.length < 3) continue;
      g(0, "POLYLINE"); g(8, "THU_HOI"); g(66, 1); g(70, 1); g(10, 0); g(20, 0); g(30, 0);
      for (const d of v) { g(0, "VERTEX"); g(8, "THU_HOI"); g(10, lam(d.x)); g(20, lam(d.y)); g(30, 0); }
      g(0, "SEQEND"); g(8, "THU_HOI");
    }
    const nhan = [`${x.thua.soTo ?? "?"}/${x.thua.soThua ?? "?"}`, x.maHoSo, `${x.thuHoi.dienTichThuHoi.toFixed(1)} m2`].filter(Boolean).join(" ");
    g(0, "TEXT"); g(8, "THU_HOI_NHAN"); g(10, lam(x.thua.tamNhan.x)); g(20, lam(x.thua.tamNhan.y)); g(30, 0); g(40, coChu); g(1, chuDxf(nhan));
  }
  g(0, "ENDSEC"); g(0, "EOF");
  return o.join("\r\n") + "\r\n";
}
