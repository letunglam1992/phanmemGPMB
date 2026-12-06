/** K-3: tách khỏi ranh.ts để màn hồ sơ không kéo thư viện hình học (jsts) vào khối chính. */
import type { Thua } from "../../mo-hinh";

/** Trường hợp tách thửa đặc thù (PL I QĐ 106/2025) — cán bộ chọn ở chi tiết thửa, bắt buộc căn cứ. */
export const TRUONG_HOP_TACH_THUA: Record<NonNullable<Thua["tachThua"]>["truongHop"], { ten: string; canCu: string; khongApDung?: boolean }> = {
  D14_K1: { ten: "Tách đất ở gắn liền với đất nông nghiệp trong cùng thửa đất ở — phần đất ở theo Điều 13; đất NN gắn liền không áp dụng; thửa NN còn lại theo Điều 13", canCu: "khoản 1 Điều 14 Phụ lục I QĐ 106/2025/QĐ-UBND" },
  D14_K2: { ten: "Tách đất nông nghiệp trong cùng thửa có đất ở — chuyển mục đích sang đất ở; thửa tách ra và thửa còn lại theo Điều 13", canCu: "khoản 2 Điều 14 Phụ lục I QĐ 106/2025/QĐ-UBND" },
  D17_K1: { ten: "Thừa kế, tặng cho — không làm thủ tục chia tách thửa (cấp GCN theo k2 Đ135 LĐĐ)", canCu: "khoản 1 Điều 17 Phụ lục I QĐ 106/2025/QĐ-UBND", khongApDung: true },
  D17_K2: { ten: "Tách thửa để tặng cho Nhà nước, cộng đồng dân cư, mở rộng công trình công cộng — không áp dụng", canCu: "khoản 2 Điều 17 Phụ lục I QĐ 106/2025/QĐ-UBND", khongApDung: true },
  D17_K3: { ten: "Dự án phát triển KT-XH qua thỏa thuận về QSDĐ hoặc đang có QSDĐ (Điều 127 LĐĐ) — không áp dụng", canCu: "khoản 3 Điều 17 Phụ lục I QĐ 106/2025/QĐ-UBND", khongApDung: true },
};
