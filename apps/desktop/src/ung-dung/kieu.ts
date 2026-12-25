/** Kiểu dữ liệu ngữ cảnh chung của ứng dụng (tách từ ung-dung.tsx, không đổi nội dung). */
import type { BoChinhSach } from "@gpmb/core";
import type { CauHinhThamQuyen } from "../van-ban/tham-quyen";
import type { CaiDatTuDong } from "../tu-dong-sao-luu";
import type { LanCatNgoai } from "../cat-ngoai";
import type { CanBo, Kho } from "../kho";
import type { HoSoNguoi, NhanKhauNguoi } from "../nguoi-co-dat";
import type { DuAn, Ho } from "../mo-hinh";
import type { KhoaKhoiPhuc } from "../ma-hoa";
import type { LichLamViec } from "../lich-lam-viec";
import type { GiaiDoanTyLe } from "../chi-tra";
import type { KyBaoCao } from "../ky-bao-cao";
import type { DonVi } from "../don-vi";
import type { NguongLechDt } from "../doi-chieu-dt";
import type { GoiDaNap } from "../goi-chinh-sach";
import type { TrangThaiGiayPhep } from "../giay-phep";
import type { NguoiDung, Quyen } from "../tai-khoan";

export type Man =
  | { ten: "tong-quan" }
  | { ten: "du-an"; duAnId?: string; tab?: string; ma?: string; hoId?: string }
  | { ten: "ho"; duAnId: string; hoId: string; tab?: string; /** 1.0.4: thửa cần làm nổi ở thẻ Thửa đất */ thuaId?: string }
  | { ten: "ban-do"; duAnId: string }
  | { ten: "van-ban"; duAnId: string; ma?: string; hoId?: string }
  | { ten: "tra-cuu"; tim?: string }
  | { ten: "doc-scan" }
  | { ten: "kiem-tra-pa" }
  | { ten: "thung-rac" }
  | { ten: "ra-soat-so" }
  | { ten: "bao-cao" }
  | { ten: "don-vi" }
  | { ten: "huong-dan" }
  /** Hỏi đáp AI: nội bộ (không dùng mạng) hoặc Gemini API (khóa của người dùng). */
  | { ten: "hoi-dap" }
  /** Gửi dữ liệu lên tỉnh (cấp xã) / tổng hợp các đơn vị gửi lên (cấp tỉnh) — docs/21. */
  | { ten: "tong-hop-tinh"; tab?: "gui" | "tinh" }
  /** P3-4: hồ sơ được phân công cho tài khoản đang đăng nhập. */
  | { ten: "viec-cua-toi" }
  /** P3-2: người có đất có nhiều hồ sơ (khớp số định danh). */
  | { ten: "nguoi-co-dat" }
  /** Danh sách hồ sơ (mọi dự án hoặc một dự án) lọc theo hiện trạng, chặng quy trình, từ khóa — đích khi bấm vào các chỉ số. */
  | { ten: "ds-ho"; duAnId?: string; trangThai?: string; chang?: string; tim?: string };

/** Phiên xem dữ liệu đơn vị gửi lên tỉnh (tong-hop-tinh/xem-xa.ts): tài khoản chỉ xem, không tự sao lưu. */
export interface CheDoChiXem {
  taiKhoan: NguoiDung;
  nhan: string;
  manDau?: Man;
  thoat: () => void;
}

export interface NguCanh {
  kho: Kho;
  /** Đang xem dữ liệu đơn vị gửi lên tỉnh (chỉ xem) */
  chiXem?: { nhan: string; thoat: () => void };
  /** Dự án đang dùng (không gồm dự án trong thùng rác). */
  dsDuAn: DuAn[];
  /** Hồ sơ của dự án (không gồm hồ sơ trong thùng rác; `kemDaXoa` = gồm cả — dùng khi kiểm trùng mã). */
  hoCua: (duAnId: string, kemDaXoa?: boolean) => Ho[];
  /** Thùng rác (P0-4): dự án, hồ sơ đã xóa mềm. */
  thungRac: { duAn: DuAn[]; ho: Ho[] };
  man: Man;
  di: (m: Man) => void;
  /** Quay lại màn trước (nút Quay lại, Alt + ←, nút lùi của chuột). */
  quayLai: () => void;
  coTheQuayLai: boolean;
  /** Thiết lập đơn vị (Công cụ). */
  dsDonVi: DonVi[];
  /** Ảnh nền thanh tiêu đề do đơn vị chọn (data URL); null = ảnh núi đồi mặc định. */
  anhNen: string | null;
  /** Khóa khôi phục cho sao lưu (P0-5); null = quản trị chưa đặt mật khẩu khôi phục. */
  khoaKhoiPhuc: KhoaKhoiPhuc | null;
  luuKhoaKhoiPhuc: (k: KhoaKhoiPhuc) => Promise<void>;
  luuAnhNen: (url: string | null) => Promise<void>;
  luuDonVi: (ds: DonVi[]) => Promise<void>;
  /** Lưu dự án; mặc định cần quyền SUA_HO_SO (chốt/duyệt phương án truyền quyền riêng). */
  /** false: không lưu (thiếu quyền, vượt giới hạn dự án của bản dùng thử / mã kích hoạt) */
  luuDuAn: (d: DuAn, quyen?: Quyen) => Promise<boolean>;
  luuHo: (h: Ho, nhatKy?: string) => Promise<void>;
  /** Lưu nhiều hồ sơ (cập nhật hàng loạt), tải lại một lần; trả về số hồ sơ lưu được và lỗi từng hồ sơ. */
  luuNhieuHo: (ds: { h: Ho; nhatKy: string }[]) => Promise<{ daLuu: number; loi: string[] }>;
  /** Ghi dự án và các hồ sơ hộ trong một giao dịch (P3-3 giao lô TĐC, bốc thăm); false nếu bị chặn/lỗi (đã báo). */
  ghiDuAnVaHo: (d: DuAn, ds: { h: Ho; nhatKy: string }[], nhatKyDuAn?: [string, string]) => Promise<boolean>;
  /** Xóa mềm (vào thùng rác) — chặn khi có phương án đã chốt/duyệt, chi trả. Trả false nếu bị chặn/lỗi. */
  xoaHo: (id: string, lyDo: string) => Promise<boolean>;
  /**
   * Xóa mềm nhiều hồ sơ (vào thùng rác) trong một lô: hộ có phương án đã chốt/duyệt hoặc đã chi trả bị chặn, kèm lý do.
   * null = không ghi được (lỗi đã báo).
   */
  xoaNhieuHo: (ids: string[], lyDo: string) => Promise<{ daXoa: Ho[]; biChan: { h: Ho; lyDo: string[] }[] } | null>;
  xoaDuAn: (id: string, lyDo: string) => Promise<boolean>;
  khoiPhucHo: (id: string) => Promise<void>;
  khoiPhucDuAn: (id: string) => Promise<void>;
  /** Xóa hẳn khỏi thùng rác: quyền XOA_HAN, sau THOI_HAN_THUNG_RAC ngày. */
  xoaHanHo: (id: string) => Promise<void>;
  xoaHanDuAn: (id: string) => Promise<void>;
  /** 1.0.20 (D2): tạo dự án tập huấn (dữ liệu, bản đồ giả lập) → mã dự án; xóa sạch dự án tập huấn (không qua thùng rác). */
  taoTapHuan: () => Promise<string | null>;
  xoaTapHuan: (id: string) => Promise<boolean>;
  chinhSach: (d: DuAn) => BoChinhSach;
  dangTai: boolean;
  nguoiDung: string;
  /** Nạp lại toàn bộ dữ liệu từ kho (sau khôi phục). */
  taiLai: () => Promise<void>;
  hopSaoLuu: boolean;
  moSaoLuu: (mo: boolean) => void;
  lanSaoLuu: string | null;
  /** 1.0.19 (B3): lần cất bản sao lưu ra thiết bị khác gần nhất (theo máy) */
  catNgoai: LanCatNgoai | null;
  datCatNgoai: (x: LanCatNgoai) => void;
  datLanSaoLuu: (luc: string) => void;
  /** Tài khoản đang đăng nhập (null = chưa đăng nhập). */
  taiKhoan: NguoiDung | null;
  coTaiKhoan: boolean | null;
  quyen: (q: Quyen) => boolean;
  dangNhap: (ten: string, matKhau: string) => Promise<string | null>;
  dangXuat: () => Promise<void>;
  khoiTaoQuanTri: (v: { ten: string; hoTen: string; chucVu: string; matKhau: string }) => Promise<void>;
  capNhatTaiKhoan: (u: NguoiDung) => void;
  ghiNhatKy: (hanhDong: string, chiTiet?: string) => Promise<void>;
  /** Thông báo ngắn góc màn hình. */
  bao: (noiDung: string, loai?: "ok" | "loi") => void;
  thongBao: { noiDung: string; loai: "ok" | "loi"; id: number } | null;
  /** Lịch ngày nghỉ, làm bù (VM-25). */
  lich: LichLamViec;
  luuLich: (l: LichLamViec) => Promise<void>;
  hopCaiDat: boolean;
  moCaiDat: (mo: boolean) => void;
  /** Tỷ lệ tiền chậm nộp theo giai đoạn (điểm b k3 Đ94 LĐĐ) do cán bộ nhập kèm căn cứ. */
  tyLeCham: GiaiDoanTyLe[];
  luuTyLeCham: (ds: GiaiDoanTyLe[]) => Promise<void>;
  tuDong: CaiDatTuDong;
  luuTuDong: (c: CaiDatTuDong) => Promise<void>;
  /** Các kỳ báo cáo đã chốt số liệu (src/ky-bao-cao.ts). */
  kyBaoCao: KyBaoCao[];
  /** Thêm kỳ đã chốt — quyền CAI_DAT (lãnh đạo, quản trị). */
  themKyBaoCao: (k: KyBaoCao) => Promise<void>;
  xoaKyBaoCao: (id: string, lyDo: string) => Promise<void>;
  /** Sao lưu tự động ngay (bỏ qua chu kỳ). */
  saoLuuTuDongNgay: () => Promise<CaiDatTuDong>;
  /** P1-5: khôi phục hồ sơ về bản trong lịch sử (quyền KHOI_PHUC_BAN_GHI — quản trị); trả false nếu bị chặn/lỗi. */
  khoiPhucLichSu: (stt: number, lyDo: string) => Promise<boolean>;
  /** Số năm giữ lịch sử bản ghi (0 = không thời hạn) — quản trị đặt. */
  giuLichSu: number;
  luuGiuLichSu: (soNam: number) => Promise<void>;
  /** §11.3: ngưỡng lệch diện tích do đơn vị đặt (null = chưa đặt). */
  nguongLechDt: NguongLechDt | null;
  luuNguongLechDt: (n: NguongLechDt | null) => Promise<void>;
  /** 1.3.0 (A3): văn bản phân cấp thẩm quyền đang áp dụng (null = mặc định QĐ 27/2026) */
  thamQuyen: CauHinhThamQuyen;
  luuThamQuyen: (c: CauHinhThamQuyen | null) => Promise<void>;
  /** P3-2: chỉ mục số định danh → hồ sơ ở mọi dự án (người có đất dùng chung). */
  nguoiCoDat: Map<string, HoSoNguoi[]>;
  /** 1.4.5 (S1): chỉ mục xã|tờ/thửa → hồ sơ ở mọi dự án (bat-thuong.ts — thửa trùng dự án khác). */
  thuaMoiDuAn: Map<string, HoSoNguoi[]>;
  /** 1.0.7: chỉ mục số định danh của nhân khẩu. */
  nhanKhauCoDinhDanh: Map<string, NhanKhauNguoi[]>;
  /** P3-4: cán bộ để phân công phụ trách hồ sơ. */
  dsCanBo: CanBo[];
  /** P2-1: gói chính sách đã nạp (ngoài bộ có sẵn). */
  goiDaNap: GoiDaNap[];
  napGoi: (g: Omit<GoiDaNap, "napLuc" | "napBoi">) => Promise<boolean>;
  /** Chuyển dự án sang bộ chính sách khác (bản phương án đã chốt/duyệt giữ bộ cũ). */
  chuyenBoChinhSach: (duAnId: string, khoa: string, tomTat: string) => Promise<boolean>;
  /** 1.0.10: bản dùng thử / mã kích hoạt */
  giayPhep: TrangThaiGiayPhep;
  maCaiDat: string | null;
  kichHoat: (ma: string) => Promise<boolean>;
  /** Kiểm trước khi thêm `them` dự án (không phải mẫu); vượt mức thì mở hộp "Dùng thêm dự án" và trả false. */
  duocThemDuAn: (them: number, dsSau?: DuAn[]) => boolean;
}
