/** Khóa cấp tỉnh, mã xã trên cổng — K-4: tách từ man/TongHopTinh.tsx. */
import { useEffect, useState } from "react";
import { ChonTep } from "../../thanh-phan/ChonTep";
import { useUngDung } from "../../ung-dung";
import { taiXuong } from "../../tai-xuong";
import { DANH_MUC_XA } from "../../du-lieu";
import { loiMatKhau } from "../../ma-hoa";
import { DUOI_KHOA, LoiGoiTinh, docTepKhoa, moKhoaTinh, nhomVanTay, taoKhoaTinh, tepDuPhongKhoa, tepKhoaCongKhai, type KhoaTinh } from "../../tong-hop-tinh/goi-tinh";
import { luuKhoaTinh } from "../../tong-hop-tinh/kho-tinh";
import { capMaXa, dsXaTrenCong, maTuTen, thuHoiXa, type CauHinhCong, type XaTrenCong } from "../../tong-hop-tinh/cong-tinh";
import { datKhoaMo } from "../../tong-hop-tinh/phien-tinh";
import { loiChu, ngayGio } from "./chung";

export function ThietLapKhoa({ xong, tenMacDinh, khoaCu, huy }: { xong: (k: KhoaTinh) => void; tenMacDinh: string; khoaCu?: KhoaTinh; huy?: () => void }) {
  const { taiKhoan, bao, ghiNhatKy, quyen } = useUngDung();
  const [ten, setTen] = useState(tenMacDinh);
  const [mk, setMk] = useState("");
  const [mk2, setMk2] = useState("");
  const [dang, setDang] = useState(false);
  const loi = mk ? loiMatKhau(mk) : null;
  const tao = async () => {
    if (khoaCu && !confirm(`Thay khóa cấp tỉnh (vân tay ${nhomVanTay(khoaCu.vanTay)}) bằng khóa mới?\n\n- Các gói đã nhận vẫn giữ số liệu tổng hợp, nhưng KHÔNG xem chi tiết được nữa (mã hóa cho khóa cũ).\n- Các gói trên cổng chưa tải về cũng không mở được.\n- Phải gửi khóa công khai MỚI cho các xã; các xã nhập lại khóa rồi gửi lại gói.\n\nTiếp tục?`)) return;
    setDang(true);
    try {
      const k = await taoKhoaTinh(mk, ten, taiKhoan?.ten ?? "");
      await luuKhoaTinh(k);
      await ghiNhatKy(khoaCu ? "Thay khóa cấp tỉnh (tạo khóa mới)" : "Tạo khóa cấp tỉnh (tổng hợp dữ liệu các xã)", `${k.donVi} · vân tay ${nhomVanTay(k.vanTay)}${khoaCu ? ` · thay khóa ${nhomVanTay(khoaCu.vanTay)}` : ""}`);
      bao(khoaCu ? "Đã tạo khóa mới — xuất khóa công khai mới gửi các xã, xuất bản dự phòng khóa và cất giữ" : "Đã tạo khóa cấp tỉnh — xuất bản dự phòng khóa và cất giữ an toàn");
      xong(k);
    } catch (e) {
      bao(loiChu(e), "loi");
    } finally {
      setDang(false);
    }
  };
  const khoiPhuc = async (f: File | undefined) => {
    if (!f) return;
    try {
      const { duPhong } = docTepKhoa(await f.text());
      if (!duPhong) throw new LoiGoiTinh("Đây là tệp khóa công khai (gửi các xã) — cần tệp DỰ PHÒNG khóa (có khóa bí mật).");
      if (khoaCu && duPhong.vanTay !== khoaCu.vanTay && !confirm(`Thay khóa hiện tại (${nhomVanTay(khoaCu.vanTay)}) bằng khóa trong bản dự phòng (${nhomVanTay(duPhong.vanTay)})?`)) return;
      await luuKhoaTinh(duPhong);
      await ghiNhatKy("Khôi phục khóa cấp tỉnh từ bản dự phòng", `${duPhong.donVi} · vân tay ${nhomVanTay(duPhong.vanTay)}`);
      xong(duPhong);
    } catch (e) {
      bao(loiChu(e), "loi");
    }
  };
  if (!quyen("TAI_KHOAN")) return <div className="thong-bao thong-bao-vang">Máy này chưa có khóa cấp tỉnh. Tài khoản quản trị tạo khóa (làm một lần trên máy tổng hợp của tỉnh).</div>;
  return (
    <div className="tht-luoi">
      <div className="the">
        <div className="the-dau"><h3>{khoaCu ? "Tạo khóa mới (thay khóa cũ)" : "Tạo khóa cấp tỉnh (làm một lần)"}</h3></div>
        <div className="the-than luoi" style={{ gap: 10 }}>
          {khoaCu && (
            <div className="thong-bao thong-bao-do chu-nho" style={{ margin: 0 }}>
              Dùng khi quên mật khẩu khóa hoặc nghi khóa bị lộ. Khóa hiện tại: <b className="tht-van-tay">{nhomVanTay(khoaCu.vanTay)}</b>. Sau khi thay: gói đã nhận chỉ còn số liệu tổng hợp (không xem chi tiết được); phải gửi <b>khóa công khai mới</b> cho các xã, các xã nhập lại khóa và gửi lại gói.
            </div>
          )}
          <div className="chu-nho">Khóa gồm hai phần: <b>khóa công khai</b> gửi cho các xã để mã hóa gói; <b>khóa bí mật</b> ở lại máy này, bảo vệ bằng mật khẩu khóa — chỉ máy này (khi nhập đúng mật khẩu) mở được gói của xã.</div>
          <label className="chu-nho tht-o">Tên đơn vị tổng hợp<input aria-label="Tên đơn vị tổng hợp" value={ten} placeholder="vd. Sở Nông nghiệp và Môi trường tỉnh Sơn La" onChange={(e) => setTen(e.target.value)} /></label>
          <label className="chu-nho tht-o">Mật khẩu khóa<input type="password" aria-label="Mật khẩu khóa mới" value={mk} onChange={(e) => setMk(e.target.value)} /></label>
          <label className="chu-nho tht-o">Nhập lại mật khẩu<input type="password" aria-label="Nhập lại mật khẩu khóa" value={mk2} onChange={(e) => setMk2(e.target.value)} /></label>
          {loi && <div className="chu-nho" style={{ color: "var(--do)" }}>{loi}</div>}
          {mk2 && mk !== mk2 && <div className="chu-nho" style={{ color: "var(--do)" }}>Hai lần nhập không khớp</div>}
          <div className="thong-bao thong-bao-vang chu-nho" style={{ margin: 0 }}>Quên mật khẩu khóa hoặc mất máy mà không có bản dự phòng: không mở được các gói đã nhận — phải tạo khóa mới và các xã gửi lại.</div>
          <div className="nhom-nut">
            <button className="nut nut-chinh" disabled={dang || !ten.trim() || !mk || !!loi || mk !== mk2} onClick={() => void tao()}>{dang ? "Đang tạo khóa…" : khoaCu ? "Tạo khóa mới" : "Tạo khóa cấp tỉnh"}</button>
            {huy && <button className="nut" disabled={dang} onClick={huy}>Hủy, giữ khóa cũ</button>}
          </div>
        </div>
      </div>
      <div className="the">
        <div className="the-dau"><h3>Hoặc khôi phục khóa đã có</h3></div>
        <div className="the-than luoi" style={{ gap: 10 }}>
          <div className="mo chu-nho">Chuyển sang máy tổng hợp mới: chọn tệp dự phòng khóa đã xuất trước đây ({DUOI_KHOA}, loại "dự phòng").</div>
          <ChonTep accept={`${DUOI_KHOA},.json`} aria-label="Chọn tệp dự phòng khóa" onChange={(e) => void khoiPhuc(e.target.files?.[0])} />
        </div>
      </div>
    </div>
  );
}

export function TheKhoa({ khoa, moKhoa, datMo, taoMoi }: { khoa: KhoaTinh; moKhoa: boolean; datMo: (v: boolean) => void; taoMoi?: () => void }) {
  const { bao, ghiNhatKy } = useUngDung();
  const [mk, setMk] = useState("");
  const [dang, setDang] = useState(false);
  const mo = async () => {
    setDang(true);
    const bm = await moKhoaTinh(khoa, mk);
    setDang(false);
    if (!bm) return bao("Mật khẩu khóa không đúng", "loi");
    datKhoaMo({ vanTay: khoa.vanTay, biMat: bm });
    setMk("");
    datMo(true);
  };
  const ten = khoa.donVi.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").replace(/[^A-Za-z0-9]+/g, "-").slice(0, 40);
  return (
    <div className="the">
      <div className="the-dau"><h3>Khóa cấp tỉnh</h3><span className={`nhan ${moKhoa ? "nhan-xanh" : ""}`}>{moKhoa ? "Đã mở khóa" : "Đang khóa"}</span></div>
      <div className="the-than luoi" style={{ gap: 10 }}>
        <div>{khoa.donVi}</div>
        <div>Vân tay: <span className="tht-van-tay" aria-label="Vân tay khóa cấp tỉnh">{nhomVanTay(khoa.vanTay)}</span></div>
        {moKhoa ? (
          <button className="nut nut-nho" onClick={() => { datKhoaMo(null); datMo(false); }}>Khóa lại</button>
        ) : (
          <div className="nhom-nut">
            <input type="password" aria-label="Mật khẩu khóa cấp tỉnh" placeholder="Mật khẩu khóa" value={mk} onChange={(e) => setMk(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void mo()} />
            <button className="nut nut-chinh" disabled={!mk || dang} onClick={() => void mo()}>{dang ? "Đang mở…" : "Mở khóa"}</button>
          </div>
        )}
        <div className="nhom-nut">
          <button className="nut nut-nho" onClick={async () => { if (await taiXuong(new TextEncoder().encode(tepKhoaCongKhai(khoa)), `Khoa-cong-khai_${ten}${DUOI_KHOA}`, "application/json")) await ghiNhatKy("Xuất khóa công khai cấp tỉnh", nhomVanTay(khoa.vanTay)); }}>Xuất khóa công khai gửi các xã</button>
          <button className="nut nut-nho" onClick={async () => { if (!confirm("Bản dự phòng chứa khóa bí mật (đã mã hóa bằng mật khẩu khóa). Chỉ cất vào USB, két — KHÔNG gửi cho xã. Tiếp tục?")) return; if (await taiXuong(new TextEncoder().encode(tepDuPhongKhoa(khoa)), `DU-PHONG-khoa-tinh_${ten}${DUOI_KHOA}`, "application/json")) await ghiNhatKy("Xuất bản dự phòng khóa cấp tỉnh", nhomVanTay(khoa.vanTay)); }}>Xuất bản dự phòng khóa</button>
        </div>
        <div className="mo chu-nho">Gửi tệp khóa công khai cho các xã (thư điện tử, Zalo…) và đọc vân tay qua điện thoại để xã đối chiếu. Khóa công khai không bí mật; mật khẩu khóa không bao giờ rời máy này.</div>
        {taoMoi && (
          <div className="chu-nho" style={{ borderTop: "1px solid var(--vien)", paddingTop: 8 }}>
            Quên mật khẩu khóa? <button className="nut nut-nho nut-nguy" onClick={taoMoi}>Tạo khóa mới (thay khóa cũ)…</button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Quản lý mã truy cập cổng của các xã (cấp mới, cấp lại, thu hồi). */
export function MaXa({ cong }: { cong: CauHinhCong }) {
  const { bao, ghiNhatKy } = useUngDung();
  const [ds, setDs] = useState<XaTrenCong[] | null>(null);
  const [ten, setTen] = useState("");
  const [moi, setMoi] = useState<{ ten: string; token: string } | null>(null);
  const napLai = () => dsXaTrenCong(cong).then(setDs, (e) => bao(loiChu(e), "loi"));
  useEffect(() => void napLai(), [cong]); // eslint-disable-line react-hooks/exhaustive-deps
  const cap = async () => {
    const ma = maTuTen(ten);
    if (ma.length < 2) return bao("Tên xã không hợp lệ", "loi");
    if (ds?.some((x) => x.ma === ma && !x.thuHoi) && !confirm(`"${ten}" đã có mã. Cấp lại sẽ làm mã cũ hết hiệu lực. Tiếp tục?`)) return;
    try {
      const r = await capMaXa(cong, ma, ten.trim());
      setMoi({ ten: ten.trim(), token: r.token });
      await ghiNhatKy("Cấp mã truy cập cổng tỉnh cho xã", `${ten.trim()} (${ma})`);
      setTen("");
      await napLai();
    } catch (e) {
      bao(loiChu(e), "loi");
    }
  };
  return (
    <div className="luoi" style={{ gap: 8 }}>
      <div className="chu-nho"><b>Mã truy cập của các xã</b></div>
      <div className="nhom-nut">
        <input aria-label="Xã cấp mã" list="ds-xa-cong" placeholder="Chọn hoặc nhập tên xã, phường" value={ten} onChange={(e) => setTen(e.target.value)} />
        <datalist id="ds-xa-cong">{(DANH_MUC_XA as string[]).map((x) => <option key={x} value={x} />)}</datalist>
        <button className="nut nut-nho nut-chinh" disabled={!ten.trim()} onClick={() => void cap()}>Cấp mã</button>
      </div>
      {moi && (
        <div className="thong-bao chu-nho" style={{ margin: 0 }}>
          Mã truy cập của <b>{moi.ten}</b> (chỉ hiện một lần — gửi cho xã cùng địa chỉ cổng <code>{cong.diaChi}</code>):
          <div className="tht-ma" aria-label="Mã truy cập vừa cấp">{moi.token}</div>
          <button className="nut nut-nho" onClick={() => void navigator.clipboard?.writeText(`Địa chỉ cổng: ${cong.diaChi}\nMã truy cập: ${moi.token}`).then(() => bao("Đã sao chép"))}>Sao chép địa chỉ và mã</button>
        </div>
      )}
      {ds && ds.length > 0 && (
        <table className="bang tht-bang chu-nho">
          <tbody>
            {ds.map((x) => (
              <tr key={x.ma}>
                <td>{x.ten}</td>
                <td>{x.thuHoi ? `Đã thu hồi ${ngayGio(x.thuHoi)}` : x.goiCuoi ? `Gửi lần cuối ${ngayGio(x.goiCuoi)}` : "Chưa gửi"}</td>
                <td>{!x.thuHoi && <button className="nut nut-nho nut-nguy" onClick={async () => { if (!confirm(`Thu hồi mã của ${x.ten}? Xã không gửi lên cổng được nữa cho đến khi cấp mã mới.`)) return; try { await thuHoiXa(cong, x.ma); await ghiNhatKy("Thu hồi mã truy cập cổng tỉnh của xã", x.ten); await napLai(); } catch (e) { bao(loiChu(e), "loi"); } }}>Thu hồi</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
