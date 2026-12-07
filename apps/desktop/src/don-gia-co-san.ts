/**
 * Bảng đơn giá có sẵn trong phần mềm: QĐ 32/2025/QĐ-UBND (nhà, công trình), Phụ lục VIII (cây trồng, thủy sản) và Phụ lục V
 * (di dời vật nuôi) QĐ 106/2025/QĐ-UBND — đọc từ policy/nguon (đã trích xuất, đối chiếu, docs/07).
 * 1.3.13 (K-3): tách khỏi khối chính, nạp khi cần qua `napDonGia()` (du-lieu.ts).
 */
import qd32 from "../../../policy/nguon/qd32-2025-don-gia-nha-cong-trinh.json";
import pl8 from "../../../policy/nguon/qd106-2025-pl8-cay-trong-thuy-san.json";
import pl5 from "../../../policy/nguon/qd106-2025-pl5-di-doi-vat-nuoi.json";
import type { DongDonGia } from "./du-lieu";

type Qd32 = { phu_luc: string; tt: string; stt_trong_o: number; nhom: string; nhom_con?: string; ten: string; don_vi: string; don_gia: number; trang: number };
type Pl = { phu_luc: string; bieu: string | null; ma: string; nhom: string; ten: string; don_vi: string; don_gia: number; mat_do_toi_da: number | null; trang: number };

export const DON_GIA: DongDonGia[] = [
  ...(qd32 as Qd32[]).map((r) => ({
    nguon: "QĐ32" as const,
    ma: `QĐ32/PL-${r.phu_luc}/${r.tt}/${r.stt_trong_o}`,
    nhom: [r.nhom, r.nhom_con].filter(Boolean).join(" › "),
    ten: r.ten,
    donVi: r.don_vi.replace(/^đồng\//i, ""),
    donGia: r.don_gia,
    matDo: null,
    trang: r.trang,
  })),
  ...(pl8 as Pl[]).map((r) => ({
    nguon: "PL VIII" as const,
    ma: `PL VIII/B${r.bieu}/${r.ma}`,
    nhom: r.nhom,
    ten: r.ten,
    donVi: r.don_vi.replace(/^đồng\//i, ""),
    donGia: r.don_gia,
    matDo: r.mat_do_toi_da,
    trang: r.trang,
  })),
  ...(pl5 as Pl[]).map((r) => ({
    nguon: "PL V" as const,
    ma: `PL V/${r.ma}`,
    nhom: r.nhom,
    ten: r.ten,
    donVi: r.don_vi,
    donGia: r.don_gia,
    matDo: null,
    trang: r.trang,
  })),
];
