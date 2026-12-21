import { useState } from "react";
import { useUngDung } from "../ung-dung";
import { TOI_THIEU_QUAY_LAI, caiDatCapNhat, coCapNhat, docCaiDat, ghiCaiDat, kiemTraCapNhat, type KenhCapNhat, type KetQuaKiemTra } from "../cap-nhat";
import { PHIEN_BAN } from "../phien-ban";
import { mucMoiHon, tachThayDoi } from "../nhung-thay-doi";
import { DsThayDoi } from "./NhungThayDoi";

/** Thẻ "Cập nhật phần mềm" trong hộp Giới thiệu: kiểm tra, xem nội dung bản mới, sao lưu rồi cài đè, khởi động lại. */
export function TheCapNhat({ kqDau }: { kqDau?: KetQuaKiemTra | null }) {
  const { saoLuuTuDongNgay, quyen, bao } = useUngDung();
  const [kq, setKq] = useState<KetQuaKiemTra | null>(kqDau ?? null);
  const [dang, setDang] = useState<"" | "KIEM" | "CAI">("");
  const [loi, setLoi] = useState("");
  const [tienDo, setTienDo] = useState<{ pt: number | null; mb: number } | null>(null);
  const [tuDong, setTuDong] = useState(() => docCaiDat().tuDong);
  const [kenh, setKenh] = useState<KenhCapNhat>(() => docCaiDat().kenh ?? "on-dinh");
  // 1.4.3 (KT-6): cài lại một bản trước (bản mới lỗi) — vẫn kiểm chữ ký, sao lưu trước khi cài
  const [quayLai, setQuayLai] = useState("");
  const [laQuayLai, setLaQuayLai] = useState(false);
  if (!coCapNhat()) return <p className="chu-nho mo">Cập nhật phần mềm chỉ có trong bản cài đặt Windows.</p>;
  const kiem = async (ql?: string) => {
    setDang("KIEM");
    setLoi("");
    setLaQuayLai(!!ql);
    try {
      const r = await kiemTraCapNhat({ quayLai: ql });
      if (ql && r.san_sang && !r.ban_moi) throw new Error(`Không tìm thấy bản ${ql} có chữ ký trên trang phát hành`);
      setKq(r);
    } catch (e) {
      setLoi(String((e as Error).message ?? e));
    } finally {
      setDang("");
    }
  };
  const cai = async () => {
    if (!kq?.ban_moi) return;
    if (laQuayLai && !confirm(`Cài lại bản cũ ${kq.ban_moi.phien_ban} thay cho ${kq.ban_moi.hien_tai}?\n\nChỉ dùng khi bản mới bị lỗi. Dữ liệu nhập ở bản mới vẫn giữ, nhưng chức năng chỉ có ở bản mới sẽ không dùng được cho tới khi cập nhật lại.`)) return;
    if (!confirm(`Cài phiên bản ${kq.ban_moi.phien_ban}?\n\nPhần mềm sẽ sao lưu dữ liệu, tải bộ cài, kiểm tra chữ ký, cài đè lên bản đang dùng (giữ nguyên dữ liệu) rồi tự khởi động lại.\nCác máy khác trong mạng nội bộ nên đóng phần mềm trong lúc cài.`)) return;
    setDang("CAI");
    setLoi("");
    try {
      try {
        await saoLuuTuDongNgay();
        bao("Đã sao lưu dữ liệu trước khi cập nhật");
      } catch (e) {
        if (!confirm(`Không sao lưu tự động được: ${String((e as Error).message ?? e)}\n\nVẫn tiếp tục cập nhật? (nên bấm Hủy, vào Quản trị → Sao lưu, khôi phục để sao lưu tay trước)`)) return;
      }
      await caiDatCapNhat((pt, daTai) => setTienDo({ pt, mb: daTai / 1048576 }));
    } catch (e) {
      setLoi(String((e as Error).message ?? e));
    } finally {
      setDang("");
    }
  };
  return (
    <div className="the-cap-nhat" aria-label="Cập nhật phần mềm">
      <div className="nhom-nut" style={{ alignItems: "center" }}>
        <b>Cập nhật phần mềm</b>
        <span className="mo chu-nho">đang dùng {PHIEN_BAN}</span>
        <button className="nut nut-nho" disabled={!!dang} onClick={() => void kiem()}>{dang === "KIEM" ? "Đang kiểm tra…" : "Kiểm tra cập nhật"}</button>
        <label className="chu-nho">Kênh{" "}
          <select aria-label="Kênh cập nhật" value={kenh} disabled={!!dang} onChange={(e) => { const k = e.target.value as KenhCapNhat; setKenh(k); ghiCaiDat({ ...docCaiDat(), kenh: k }); setKq(null); }}>
            <option value="on-dinh">Ổn định (khuyến nghị)</option>
            <option value="thu-nghiem">Thử nghiệm (nhận bản mới sớm)</option>
          </select>
        </label>
        <label className="chu-nho"><input type="checkbox" checked={tuDong} onChange={(e) => { setTuDong(e.target.checked); ghiCaiDat({ ...docCaiDat(), tuDong: e.target.checked }); }} /> Tự kiểm tra khi mở phần mềm</label>
      </div>
      {loi && <div className="thong-bao thong-bao-do chu-nho mt-8">{loi}</div>}
      {kq && !kq.san_sang && <div className="thong-bao thong-bao-vang chu-nho mt-8">Bản cài này chưa gắn khóa ký cập nhật — chưa cập nhật trong phần mềm được. Cài bản mới bằng bộ cài (chạy đè lên, không cần gỡ bản cũ, dữ liệu giữ nguyên).</div>}
      {kq?.san_sang && !kq.ban_moi && <div className="thong-bao thong-bao-xanh chu-nho mt-8" role="status">Đang dùng bản mới nhất ({kq.hien_tai}).</div>}
      {kq?.ban_moi && (
        <div className="thong-bao thong-bao-xanh mt-8" role="status">
          <b>{laQuayLai ? `Bản ${kq.ban_moi.phien_ban} (cài lại bản trước)` : `Có bản mới ${kq.ban_moi.phien_ban}`}</b>{kq.ban_moi.ngay ? ` (phát hành ${kq.ban_moi.ngay.split("-").reverse().join("/")})` : ""} — đang dùng {kq.ban_moi.hien_tai}.
          {kq.ban_moi.ghi_chu && (() => {
            // 1.0.11: ghi chú có các mục "## X.Y.Z" → hiện mọi bản mới hơn bản đang dùng; ghi chú cũ (một đoạn) hiện nguyên văn
            const muc = tachThayDoi(kq.ban_moi.ghi_chu);
            const moi = muc && mucMoiHon(muc, kq.ban_moi.hien_tai, kq.ban_moi.phien_ban);
            return moi?.length ? <DsThayDoi muc={moi} /> : <pre className="cap-nhat-ghi-chu chu-nho">{kq.ban_moi.ghi_chu}</pre>;
          })()}
          <div className="nhom-nut mt-8" style={{ alignItems: "center" }}>
            <button className="nut nut-chinh nut-nho" disabled={!!dang || !quyen("CAI_DAT")} title={quyen("CAI_DAT") ? undefined : "Chỉ tài khoản Quản trị được cập nhật phần mềm"} onClick={() => void cai()}>{dang === "CAI" ? "Đang cập nhật…" : laQuayLai ? "Sao lưu và cài lại bản này" : "Sao lưu và cập nhật"}</button>
            {!dang && <button className="nut nut-chu nut-nho" onClick={() => { ghiCaiDat({ ...docCaiDat(), boQua: kq.ban_moi!.phien_ban }); setKq({ ...kq, ban_moi: null }); }}>Để sau</button>}
            {tienDo && <span className="chu-nho">Đã tải {tienDo.mb.toFixed(1).replace(".", ",")} MB{tienDo.pt !== null ? ` (${tienDo.pt}%)` : ""}</span>}
          </div>
        </div>
      )}
      {quyen("CAI_DAT") && (
        <details className="mt-8 chu-nho" data-quay-lai>
          <summary>Bản mới bị lỗi? Cài lại bản trước</summary>
          <div className="nhom-nut mt-8" style={{ alignItems: "center" }}>
            <input aria-label="Phiên bản cài lại" placeholder={`VD: ${TOI_THIEU_QUAY_LAI}`} value={quayLai} onChange={(e) => setQuayLai(e.target.value.trim())} style={{ width: 110 }} />
            <button className="nut nut-nho" disabled={!!dang || !/^\d+\.\d+\.\d+$/.test(quayLai)} onClick={() => void kiem(quayLai)}>Tìm bản này</button>
          </div>
          <p className="mo mb-0">Từ bản {TOI_THIEU_QUAY_LAI} trở lên; vẫn kiểm chữ ký số và sao lưu trước khi cài. Xem số phiên bản ở mục Những thay đổi.</p>
        </details>
      )}
      <p className="chu-nho mo mb-0 mt-8">Chỉ cài bản có chữ ký số của tác giả. Kiểm tra cập nhật chỉ tải tệp thông tin phiên bản công khai trên GitHub — không gửi dữ liệu hồ sơ.</p>
    </div>
  );
}
