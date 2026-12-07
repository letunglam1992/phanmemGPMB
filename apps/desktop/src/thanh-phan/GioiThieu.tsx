import { HopThoai } from "./chung";
import { BAN_QUYEN, MA_BUILD, NGAY_BUILD, PHIEN_BAN } from "../phien-ban";
import { TheCapNhat } from "./CapNhat";
import type { KetQuaKiemTra } from "../cap-nhat";
import { taiXuong } from "../tai-xuong";
import { taoBieuMauThu } from "../bieu-mau-thu";
import { TheGiayPhep } from "./GiayPhep";
import { tachThayDoi } from "../nhung-thay-doi";
import { DsThayDoi } from "./NhungThayDoi";
import { useEffect, useState } from "react";
import { useUngDung } from "../ung-dung";
import { docCheDo, laKhoMang } from "../kho-mang";
import { docLoi, taoTepNhatKy, xoaLoi } from "../nhat-ky-loi";

const TEN_CHE_DO = { MAY_DON: "Máy đơn", MAY_CHU: "Máy chủ mạng nội bộ", MAY_TRAM: "Máy trạm" } as const;

/** 1.0.20 (C2): nhật ký sự cố trên máy — xuất ra tệp để gửi tác giả khi cần hỗ trợ (không tự gửi đi). */
function TheNhatKyLoi() {
  const { kho, quyen, bao } = useUngDung();
  const [so, setSo] = useState(() => docLoi().length);
  const xuat = async () => {
    const cd = docCheDo().cheDo;
    let mayChu: string[] | string | undefined;
    if (laKhoMang(kho) && quyen("XEM_NHAT_KY")) {
      try {
        mayChu = await kho.loiMayChu();
      } catch (e) {
        mayChu = `(không đọc được: ${String((e as Error)?.message ?? e)})`;
      }
    }
    const ngay = new Date().toISOString().slice(0, 10);
    await taiXuong(new TextEncoder().encode(taoTepNhatKy({ cheDo: TEN_CHE_DO[cd], mayChu })), `Nhat-ky-su-co_${PHIEN_BAN}_${ngay}.txt`, "text/plain");
  };
  return (
    <div className="the mt-8" data-nhat-ky-loi>
      <div className="the-than chu-nho" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <span style={{ flex: 1, minWidth: 260 }}>
          <b>Nhật ký sự cố:</b> <span data-so-loi>{so}</span> lỗi ghi trên máy này{laKhoMang(kho) && quyen("XEM_NHAT_KY") ? " (kèm lỗi máy chủ khi xuất)" : ""}. Chỉ thông điệp kỹ thuật, đã che số định danh, điện thoại — không tự gửi đi; khi cần hỗ trợ, xuất tệp và gửi tác giả.
        </span>
        <button className="nut nut-nho" onClick={() => void xuat()}>Xuất nhật ký lỗi</button>
        <button className="nut nut-nho" disabled={!so} onClick={() => { if (confirm("Xóa nhật ký sự cố trên máy này?")) { xoaLoi(); setSo(0); bao("Đã xóa nhật ký sự cố"); } }}>Xóa</button>
      </div>
    </div>
  );
}

/** Giới thiệu phần mềm, phiên bản, bản quyền, liên hệ. */
/** 1.3.13 (K-3): nội dung docs/nhung-thay-doi.md (~30 KB) nạp khi mở hộp Giới thiệu, không nằm trong khối chính. */
function ThayDoiGanDay() {
  const [md, setMd] = useState<string | null>(null);
  useEffect(() => {
    let huy = false;
    void import("../../../../docs/nhung-thay-doi.md?raw").then((m) => !huy && setMd(m.default));
    return () => {
      huy = true;
    };
  }, []);
  return md === null ? <div className="mo chu-nho">Đang nạp…</div> : <DsThayDoi muc={(tachThayDoi(md) ?? []).slice(0, 5)} />;
}

export function HopGioiThieu({ dong, kqCapNhat }: { dong: () => void; kqCapNhat?: KetQuaKiemTra | null }) {
  return (
    <HopThoai tieuDe="Giới thiệu, bản quyền" rong={620} dong={dong} chan={<>
      <button className="nut" title="Danh sách việc cần thử trên máy thật (theo từng phiên bản) kèm cột Đạt / Không đạt / Ghi chú — điền rồi gửi lại tác giả" onClick={async () => void taiXuong(await taoBieuMauThu(), `Bieu-ghi-ket-qua-thu_${PHIEN_BAN}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}>Biểu ghi kết quả thử (Excel)</button>
      <button className="nut nut-chinh" onClick={dong}>Đóng</button>
    </>}>
      <div className="gt-dau">
        <span className="gt-logo" aria-hidden>
          <svg width="56" height="38" viewBox="0 0 44 30" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round"><path d="M2 27L15 7l7 10 5-6 15 16z" /><path d="M11 27l7-9 5 6" /></svg>
        </span>
        <div>
          <div className="gt-ten">Phần mềm hỗ trợ bồi thường, hỗ trợ, tái định cư</div>
          <div className="mo">Ủy ban nhân dân tỉnh Sơn La · dùng cho đơn vị thực hiện bồi thường, GPMB và cơ quan chuyên môn</div>
        </div>
      </div>
      <table className="bang gt-bang">
        <tbody>
          <tr><th>Phiên bản</th><td><b>{PHIEN_BAN}</b>{NGAY_BUILD && <> · bản dựng ngày {NGAY_BUILD.split("-").reverse().join("/")}</>}{MA_BUILD && <span className="mo"> · mã {MA_BUILD}</span>}</td></tr>
          <tr><th>Tác giả, bản quyền</th><td><b>{BAN_QUYEN.tacGia}</b> – {BAN_QUYEN.donVi}</td></tr>
          <tr><th>Liên hệ</th><td>Điện thoại: <b>{BAN_QUYEN.dienThoai}</b></td></tr>
          <tr><th>Bộ chính sách</th><td>Sơn La, hiệu lực 31/3/2026 (QĐ 106/2025, QĐ 14/2026, QĐ 32/2025, NQ 152/2025); từ 06/10/2026 theo QĐ 64/2026/QĐ-UBND sửa đổi QĐ 106/2025, QĐ 14/2026</td></tr>
        </tbody>
      </table>
      <TheGiayPhep />
      <TheCapNhat kqDau={kqCapNhat} />
      <TheNhatKyLoi />
      <details className="mt-8">
        <summary className="chu-nho">Những thay đổi của các phiên bản gần đây</summary>
        <ThayDoiGanDay />
      </details>
      <p className="chu-nho mb-0">
        <b>© {BAN_QUYEN.nam} {BAN_QUYEN.tacGia}. All rights reserved.</b>
        <br />
        Phần mềm được bảo hộ quyền tác giả. Nghiêm cấm sao chép, sửa đổi, phân phối, dịch ngược hoặc khai thác thương mại khi chưa được chủ sở hữu cho phép.
      </p>
      <p className="chu-nho mo mb-0">
        Phần mềm hỗ trợ tính toán, theo dõi và soạn thảo; số liệu, văn bản do phần mềm lập là dự thảo — cán bộ có thẩm quyền kiểm tra, phê duyệt theo quy định.
        Dữ liệu hồ sơ lưu trên máy (hoặc máy chủ mạng nội bộ của đơn vị), không gửi ra ngoài.
      </p>
    </HopThoai>
  );
}
