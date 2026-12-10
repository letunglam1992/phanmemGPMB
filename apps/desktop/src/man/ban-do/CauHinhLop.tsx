import { useMemo, useState } from "react";
import { thongKeLop, tenLopPl21, type CauHinhLop, type TruongNut } from "@gpmb/gis";
import { HopThoai, O } from "../../thanh-phan/chung";
import { type DuLieuBanDo } from "./du-lieu";

export const TEN_TRUONG_NUT: Record<TruongNut, string> = {
  soTo: "Số tờ",
  soThua: "Số thửa",
  loaiDat: "Loại đất",
  dienTich: "Diện tích",
  chuSuDung: "Chủ sử dụng",
  chuSuDung2: "Người đồng sử dụng",
  diaChi: "Địa chỉ",
  ghiChu: "Ghi chú",
};

type KhoaDoiTuong = "ranhThua" | "nhanThua" | "soThua" | "soTo" | "chuSuDung" | "ranhGpmb" | "nhanHienTrang" | "loaiDat" | "dienTich";
/** Đối tượng thể hiện trên bản đồ — mỗi đối tượng chọn một hay nhiều lớp. `hinh`: đối tượng là đường/vùng (còn lại là chữ). */
const DOI_TUONG: { k: KhoaDoiTuong; ten: string; ngan: string; hinh?: boolean }[] = [
  { k: "ranhThua", ten: "Ranh thửa", ngan: "Ranh thửa", hinh: true },
  { k: "ranhGpmb", ten: "Ranh GPMB / thửa thu hồi", ngan: "Ranh GPMB", hinh: true },
  { k: "nhanThua", ten: "Nhãn thửa (nhiều nội dung)", ngan: "Nhãn thửa" },
  { k: "soThua", ten: "Số thửa (riêng)", ngan: "Số thửa" },
  { k: "soTo", ten: "Số tờ (riêng)", ngan: "Số tờ" },
  { k: "loaiDat", ten: "Loại đất (riêng)", ngan: "Loại đất" },
  { k: "dienTich", ten: "Diện tích (riêng)", ngan: "Diện tích" },
  { k: "chuSuDung", ten: "Chủ sử dụng (riêng)", ngan: "Chủ SD" },
  { k: "nhanHienTrang", ten: "Nhãn hiện trạng GPMB", ngan: "Hiện trạng" },
];

/** 1.3.5: số tờ nhập tay của tệp — chữ, số, dấu cách . / - (vd. "TĐ 52-2025"), ≤ 24 ký tự. */
export const loiSoToTep = (s: string) => (s.trim() && !/^[\p{L}\d][\p{L}\d ./-]{0,23}$/u.test(s.trim()) ? "Số tờ chỉ gồm chữ, số, dấu cách, dấu . / - (≤ 24 ký tự)" : null);

export const dsLop = (x: string) => [...new Set(x.split(/[,;\s]+/).filter(Boolean).map(Number).filter((n) => Number.isInteger(n) && n >= 0))];

/**
 * 0.9.27 — ngay sau khi nạp bản đồ: chọn để phần mềm tự nhận diện lớp (gợi ý theo cấu trúc tệp, như trước) hoặc tự chọn lớp
 * cho từng đối tượng (mở Cấu hình lớp); nhập số tờ của tệp khi bản đồ không ghi số tờ trong thửa.
 */
export function HopCachGanLop(p: { tep: string; soThua: number; thieuSoTo: number; soTo: string; chon: (cach: "TU_DONG" | "CHON", soTo: string) => void; dong: () => void }) {
  const [cach, setCach] = useState<"TU_DONG" | "CHON">("TU_DONG");
  const [soTo, setSoTo] = useState(p.soTo);
  const loiSoTo = loiSoToTep(soTo);
  return (
    <HopThoai tieuDe={`Đã nạp bản đồ: ${p.tep}`} dong={p.dong} rong={620} chan={<><button className="nut" onClick={p.dong}>Để sau</button><button className="nut nut-chinh" disabled={!!loiSoTo} onClick={() => p.chon(cach, soTo)}>Tiếp tục</button></>}>
      <p className="mt-0">Phần mềm dựng được <b>{p.soThua}</b> thửa{p.thieuSoTo ? <>, trong đó <b>{p.thieuSoTo}</b> thửa không đọc được số tờ</> : ""}. Chọn cách gán lớp (level) của bản đồ cho từng đối tượng:</p>
      <label className="khoi-chon" style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 8 }}>
        <input type="radio" name="cach-gan-lop" checked={cach === "TU_DONG"} onChange={() => setCach("TU_DONG")} />
        <span><b>Để phần mềm tự nhận diện</b><br /><span className="mo chu-nho">Gợi ý theo cấu trúc tệp (lớp có nhiều đường khép thửa, lớp chữ số thửa, loại đất…). Xem lại và chốt sau ở “Cấu hình lớp”.</span></span>
      </label>
      <label style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
        <input type="radio" name="cach-gan-lop" checked={cach === "CHON"} onChange={() => setCach("CHON")} />
        <span><b>Tự chọn lớp cho từng đối tượng</b><br /><span className="mo chu-nho">Bản đồ không theo quy chuẩn lớp: tích lớp nào là ranh thửa, nhãn thửa, số thửa, số tờ, loại đất, diện tích, chủ sử dụng, ranh GPMB — có chữ mẫu từng lớp để đối chiếu.</span></span>
      </label>
      <O nhan="Số tờ bản đồ của tệp" goiY="Số tờ ghi ở khung tờ bản đồ (vd. TĐ 52-2025) — áp cho mọi thửa của tệp, không phải nhận dạng; bỏ trống thì đọc số tờ theo lớp chữ. Sửa được ở “Cấu hình lớp”, “Tờ bản đồ”." className="mt-10">
        <input value={soTo} aria-label="Số tờ bản đồ của tệp" className={loiSoTo ? "loi-nhap" : ""} placeholder="vd. TĐ 52-2025" onChange={(e) => setSoTo(e.target.value)} />
      </O>
      {loiSoTo && <div className="thong-bao thong-bao-do chu-nho">{loiSoTo}</div>}
    </HopThoai>
  );
}

/** Cấu hình lớp: thống kê lớp trong tệp để cán bộ chọn; gợi ý tự động chỉ là điểm xuất phát. */
export function HopCauHinhLop(p: { dl: DuLieuBanDo; sua: boolean; soTo: string; coTepGhep: boolean; apDung: (ch: CauHinhLop | null, soTo: string) => void; dong: () => void }) {
  const [soTo, setSoTo] = useState(p.soTo);
  const loiSoTo = loiSoToTep(soTo);
  const tk = useMemo(() => thongKeLop(p.dl.ban), [p.dl.ban]);
  const c0 = p.dl.cauHinh;
  const [f, setF] = useState(() => ({
    ranhThua: c0.ranhThua.join(", "),
    nhanThua: c0.nhanThua.join(", "),
    soThua: c0.soThua.join(", "),
    soTo: c0.soTo.join(", "),
    chuSuDung: c0.chuSuDung.join(", "),
    ranhGpmb: c0.ranhGpmb.join(", "),
    nhanHienTrang: (c0.nhanHienTrang ?? []).join(", "),
    loaiDat: (c0.loaiDat ?? []).join(", "),
    dienTich: (c0.dienTich ?? []).join(", "),
    dienTichToiThieu: String(c0.dienTichToiThieu),
    lechPhanTram: String(Math.round(c0.lechDienTichChoPhep * 1000) / 10),
    lopNut: c0.nutThuocTinh?.lop.join(", ") ?? "",
    dong: Object.fromEntries((Object.keys(TEN_TRUONG_NUT) as TruongNut[]).map((k) => [k, c0.nutThuocTinh?.dong[k] !== undefined ? String(c0.nutThuocTinh.dong[k]! + 1) : ""])) as Record<TruongNut, string>,
    dungSaiNoi: c0.dungSaiNoi ? String(c0.dungSaiNoi).replace(".", ",") : "",
    // BĐ-22 (1.3.11): tỷ lệ bản đồ, lớp nét đo vượt ranh thu hồi (khoản 3 Điều 15 TT 26/2024)
    tyLe: String(c0.tyLeBanDo ?? 1000),
    doVuot: (c0.doVuotRanh ?? []).join(", "),
    // BĐ-11: lọc màu / kiểu nét trong lớp ranh thửa, ranh GPMB
    mauRanhThua: (c0.locRanhThua?.mau ?? []).join(", "),
    netRanhThua: (c0.locRanhThua?.kieuNet ?? []).join(", "),
    mauRanhGpmb: (c0.locRanhGpmb?.mau ?? []).join(", "),
    netRanhGpmb: (c0.locRanhGpmb?.kieuNet ?? []).join(", "),
  }));
  const dat = (k: keyof typeof f, v: string) => setF({ ...f, [k]: v });
  const dtMin = Number(f.dienTichToiThieu.replace(",", "."));
  const lech = Number(f.lechPhanTram.replace(",", "."));
  const dungSai = f.dungSaiNoi.trim() ? Number(f.dungSaiNoi.replace(",", ".")) : 0;
  const loi: string[] = [];
  if (!dsLop(f.ranhThua).length) loi.push("Chưa có lớp ranh thửa.");
  if (!(dtMin >= 0)) loi.push("Diện tích tối thiểu không hợp lệ.");
  if (!(lech > 0 && lech < 100)) loi.push("Tỷ lệ lệch diện tích phải trong khoảng (0; 100) %.");
  if (!(dungSai >= 0 && dungSai <= 1)) loi.push("Dung sai nối đầu mút phải từ 0 đến 1 m.");
  const tyLe = Number(f.tyLe.replace(/[.\s]/g, ""));
  if (!(Number.isInteger(tyLe) && tyLe >= 100 && tyLe <= 100000)) loi.push("Tỷ lệ bản đồ 1/… phải là số nguyên từ 100 đến 100.000.");
  const lopNut = dsLop(f.lopNut);
  const dongNut: Partial<Record<TruongNut, number>> = {};
  for (const [k, v] of Object.entries(f.dong)) {
    if (!v.trim()) continue;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1) loi.push(`Dòng của “${TEN_TRUONG_NUT[k as TruongNut]}” phải là số nguyên ≥ 1.`);
    else dongNut[k as TruongNut] = n - 1;
  }
  if (new Set(Object.values(dongNut)).size !== Object.values(dongNut).length) loi.push("Hai trường của nút thuộc tính trùng dòng.");
  if (lopNut.length && !Object.keys(dongNut).length) loi.push("Đã chọn lớp nút thuộc tính nhưng chưa chọn dòng nào.");
  if (loiSoTo) loi.push(loiSoTo);
  const ketQua = (): CauHinhLop => ({
    ranhThua: dsLop(f.ranhThua),
    nhanThua: dsLop(f.nhanThua),
    soThua: dsLop(f.soThua),
    soTo: dsLop(f.soTo),
    chuSuDung: dsLop(f.chuSuDung),
    ranhGpmb: dsLop(f.ranhGpmb),
    nhanHienTrang: dsLop(f.nhanHienTrang),
    ...(dsLop(f.loaiDat).length ? { loaiDat: dsLop(f.loaiDat) } : {}),
    ...(dsLop(f.dienTich).length ? { dienTich: dsLop(f.dienTich) } : {}),
    dienTichToiThieu: dtMin,
    lechDienTichChoPhep: lech / 100,
    nutThuocTinh: lopNut.length ? { lop: lopNut, dong: dongNut } : null,
    ...(dungSai > 0 ? { dungSaiNoi: dungSai } : {}),
    tyLeBanDo: tyLe,
    doVuotRanh: dsLop(f.doVuot),
    ...(dsLop(f.mauRanhThua).length || dsLop(f.netRanhThua).length ? { locRanhThua: { mau: dsLop(f.mauRanhThua), kieuNet: dsLop(f.netRanhThua) } } : {}),
    ...(dsLop(f.mauRanhGpmb).length || dsLop(f.netRanhGpmb).length ? { locRanhGpmb: { mau: dsLop(f.mauRanhGpmb), kieuNet: dsLop(f.netRanhGpmb) } } : {}),
  });
  /** 0.9.27: tích chọn lớp cho từng đối tượng ngay trên bảng thống kê lớp (đồng bộ với ô nhập). */
  const coLop = (k: KhoaDoiTuong, lop: number) => dsLop(f[k]).includes(lop);
  const tich = (k: KhoaDoiTuong, lop: number, bat: boolean) => {
    const ds = dsLop(f[k]).filter((x) => x !== lop);
    setF({ ...f, [k]: (bat ? [...ds, lop].sort((a, b) => a - b) : ds).join(", ") });
  };
  // N-13 (docs/24): nhóm lớp theo vai trò ở cấu hình lúc mở hộp (giữ nguyên chỗ khi cán bộ tích, hàng không nhảy nhóm)
  const nhomLop = useMemo(() => {
    const vai = (lop: number) =>
      c0.ranhThua.includes(lop) ? 0 : c0.ranhGpmb.includes(lop) ? 1
        : [c0.nhanThua, c0.soThua, c0.soTo, c0.chuSuDung, c0.loaiDat ?? [], c0.dienTich ?? [], c0.nhanHienTrang ?? [], c0.nutThuocTinh?.lop ?? []].some((d) => d.includes(lop)) ? 2 : 3;
    const TEN = ["Ranh thửa", "Ranh GPMB / thửa thu hồi", "Nhãn (số thửa, số tờ, loại đất, diện tích, chủ sử dụng, nút thuộc tính)", "Không dùng (bỏ qua khi dựng thửa)"];
    return TEN.map((ten, i) => ({ ten, ds: tk.filter((x) => vai(x.lop) === i) })).filter((n) => n.ds.length);
  }, [tk, c0]);
  const truong = (k: KhoaDoiTuong, nhan: string, goiY: string) => (
    <O nhan={nhan} goiY={goiY}><input value={f[k]} onChange={(e) => dat(k, e.target.value)} disabled={!p.sua} /></O>
  );
  return (
    <HopThoai
      tieuDe="Cấu hình lớp bản đồ"
      rong={1100}
      dong={p.dong}
      chan={
        <>
          {!p.dl.laGoiY && p.sua && <button className="nut" disabled={!!loiSoTo} onClick={() => p.apDung(null, soTo)}>Bỏ chốt, dùng gợi ý</button>}
          <button className="nut" onClick={p.dong}>Đóng</button>
          {p.sua && <button className="nut nut-chinh" disabled={loi.length > 0} onClick={() => p.apDung(ketQua(), soTo)}>Chốt cấu hình và dựng lại thửa</button>}
        </>
      }
    >
      <div className="luoi" style={{ gap: 16, alignItems: "start", gridTemplateColumns: "minmax(0, 1fr)" }}>
        <div style={{ display: "grid", gap: 10, minWidth: 0 }}>
          <details className="mo chu-nho"><summary style={{ cursor: "pointer" }}>Tích lớp cho từng đối tượng ở bảng bên phải (cột “Theo PL 21 TT 26/2024” cho biết lớp đó theo quy chuẩn là gì), hoặc gõ số lớp. <u>Hướng dẫn chi tiết…</u></summary><b>Nhãn kép</b> (dạng phân số: loại đất bên cạnh, số thửa trên gạch ngang, diện tích dưới gạch ngang — vd. “CLN”, “16” trên “14308,9”; không có chủ sử dụng, số tờ): nếu ba phần ở ba lớp riêng thì chọn Loại đất (riêng), Số thửa (riêng), Diện tích (riêng); nếu cùng một lớp thì chọn lớp đó làm Nhãn thửa — chữ cái là loại đất, số thập phân / số gần diện tích hình học là diện tích, số còn lại là số thửa (chữ từ hai từ trở lên, nếu có, là chủ sử dụng). Số tờ ghi ở khung tờ → nhập ở “Số tờ bản đồ của tệp”. {p.dl.laGoiY ? "Các giá trị đang là gợi ý từ cấu trúc tệp — cán bộ đối chiếu bảng thống kê bên phải trước khi chốt." : "Cấu hình đã được chốt cho tệp này."}</details>
          <O nhan={p.coTepGhep ? "Số tờ bản đồ của tệp chính" : "Số tờ bản đồ của tệp"} goiY={`Ghi ở khung tờ bản đồ (vd. TĐ 52-2025) — áp cho mọi thửa của tệp, không phải nhận dạng; bỏ trống thì đọc số tờ theo lớp “Số tờ”.${p.coTepGhep ? " Tờ ghép: nhập ở “Tờ bản đồ”." : ""}`}>
            <input value={soTo} aria-label="Số tờ bản đồ của tệp" className={loiSoTo ? "loi-nhap" : ""} placeholder="vd. TĐ 52-2025" onChange={(e) => setSoTo(e.target.value)} disabled={!p.sua} />
          </O>
          <div className="luoi" style={{ gap: 8, gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
            {truong("ranhThua", "Ranh thửa", "đường khép thửa")}
            {truong("nhanThua", "Nhãn thửa", "loại đất, số thửa, DT")}
            {truong("ranhGpmb", "Ranh GPMB / thửa thu hồi", "vùng khép kín")}
            {truong("soThua", "Số thửa (riêng)", "")}
            {truong("soTo", "Số tờ (riêng)", "bỏ trống khi đã nhập số tờ của tệp")}
            {truong("chuSuDung", "Chủ sử dụng (riêng)", "")}
            {truong("loaiDat", "Loại đất (riêng)", "vd. CLN tách khỏi số thửa")}
            {truong("dienTich", "Diện tích (riêng)", "nhận cả số nguyên")}
            {truong("nhanHienTrang", "Nhãn hiện trạng GPMB", "chỉ đối chiếu")}
          </div>
          <div className="the" style={{ padding: 10 }}>
            <b className="chu-nho">Nút chữ thuộc tính thửa (gCadas)</b>
            <div className="mo chu-nho" style={{ margin: "2px 0 8px" }}>Nút chữ nhiều dòng đặt trong thửa; nút được gán cho thửa chứa dòng đầu. Để trống lớp nếu tệp không có.</div>
            <div className="luoi" style={{ gap: 8, gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
              <O nhan="Lớp nút" className="ca-hang"><input value={f.lopNut} onChange={(e) => dat("lopNut", e.target.value)} disabled={!p.sua} /></O>
              {(Object.keys(TEN_TRUONG_NUT) as TruongNut[]).map((k) => (
                <O key={k} nhan={`${TEN_TRUONG_NUT[k]}: dòng`}>
                  <input value={f.dong[k]} inputMode="numeric" onChange={(e) => setF({ ...f, dong: { ...f.dong, [k]: e.target.value } })} disabled={!p.sua || !lopNut.length} />
                </O>
              ))}
            </div>
          </div>
          <div className="luoi" style={{ gap: 8, gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
            <O nhan="Bỏ vùng nhỏ hơn (m²)" goiY="mảnh vụn do vẽ chồng nét"><input value={f.dienTichToiThieu} onChange={(e) => dat("dienTichToiThieu", e.target.value)} disabled={!p.sua} /></O>
            <O nhan="Cờ lệch DT ghi/hình học (%)"><input value={f.lechPhanTram} onChange={(e) => dat("lechPhanTram", e.target.value)} disabled={!p.sua} /></O>
            <O nhan="Nối đầu mút hở (m)" goiY={`bản vẽ không bắt điểm: đầu mút cách đường khác không quá giá trị này thì nối vào (vd. 0,05); trống = không nối. Hiện có ${p.dl.kq.dauTreo?.length ?? 0} đầu mút treo (vòng đỏ trên bản đồ)`}><input value={f.dungSaiNoi} aria-label="Dung sai nối đầu mút" inputMode="decimal" placeholder="trống = không nối" onChange={(e) => dat("dungSaiNoi", e.target.value)} disabled={!p.sua} /></O>
            <O nhan="Tỷ lệ bản đồ 1/…" goiY="mẫu số tỷ lệ (vd. 1000) — tính độ dài đo vượt ranh thu hồi 1,5–2,0 cm trên bản đồ (khoản 3 Điều 15 TT 26/2024)"><input value={f.tyLe} aria-label="Tỷ lệ bản đồ" inputMode="numeric" onChange={(e) => dat("tyLe", e.target.value)} disabled={!p.sua} /></O>
            <O nhan="Lớp nét đo vượt ranh thu hồi" goiY="nét hở nối từ ranh thửa ra ngoài phạm vi thu hồi (đo không trọn thửa — khoản 3 Điều 15 TT 26/2024): không dùng làm ranh thửa; thửa có nét này lệch DT ghi thì gắn cờ “Đo không trọn thửa”"><input value={f.doVuot} aria-label="Lớp nét đo vượt ranh thu hồi" placeholder="vd. 9, 23" onChange={(e) => dat("doVuot", e.target.value)} disabled={!p.sua} /></O>
          </div>
          <div className="luoi" style={{ gap: 8, gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }} title="BĐ-11: bản đồ dồn nhiều loại đường vào một lớp — chỉ lấy đường có màu / kiểu nét này (số, cách dấu phẩy); trống = lấy tất cả">
            <O nhan="Ranh thửa: chỉ màu"><input aria-label="Ranh thửa chỉ màu" value={f.mauRanhThua} onChange={(e) => dat("mauRanhThua", e.target.value)} disabled={!p.sua} placeholder="vd. 3, 7" /></O>
            <O nhan="Ranh thửa: chỉ kiểu nét"><input aria-label="Ranh thửa chỉ kiểu nét" value={f.netRanhThua} onChange={(e) => dat("netRanhThua", e.target.value)} disabled={!p.sua} /></O>
            <O nhan="Ranh GPMB: chỉ màu"><input aria-label="Ranh GPMB chỉ màu" value={f.mauRanhGpmb} onChange={(e) => dat("mauRanhGpmb", e.target.value)} disabled={!p.sua} /></O>
            <O nhan="Ranh GPMB: chỉ kiểu nét"><input aria-label="Ranh GPMB chỉ kiểu nét" value={f.netRanhGpmb} onChange={(e) => dat("netRanhGpmb", e.target.value)} disabled={!p.sua} /></O>
          </div>
          {loi.length > 0 && <div className="thong-bao thong-bao-do chu-nho">{loi.join(" ")}</div>}
          {p.dl.ghiChuGoiY.length > 0 && <div className="mo chu-nho">Gợi ý: {p.dl.ghiChuGoiY.join(" ")}</div>}
        </div>
        <div className="bang-cuon" style={{ maxHeight: 360 }}>
          <table className="bang">
            <thead><tr><th className="so">Lớp</th><th>{p.dl.ban.tenLop ? "Tên lớp (trong tệp) / PL 21 TT 26/2024" : "Theo PL 21 TT 26/2024"}</th><th className="so">Đường</th><th className="so">Vùng</th><th className="so">Chữ</th><th className="so">Nút</th><th>Chữ mẫu</th>{DOI_TUONG.map((d) => <th key={d.k} className="giua chu-nho" title={d.ten} style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", padding: "4px 2px" }}>{d.ngan}</th>)}</tr></thead>
            {nhomLop.map((n) => (
            <tbody key={n.ten} data-nhom-lop={n.ten}>
              <tr className="hang-nhom"><td colSpan={7 + DOI_TUONG.length}><b>{n.ten}</b> <span className="mo">· {n.ds.length} lớp</span></td></tr>
              {n.ds.map((x) => (
                <tr key={x.lop}>
                  <td className="so"><b>{x.lop}</b></td>
                  <td className="chu-nho mo">{p.dl.ban.tenLop?.[x.lop] ? <b>{p.dl.ban.tenLop[x.lop]}</b> : tenLopPl21(x.lop) ?? "(lớp trống — địa phương dùng)"}</td>
                  <td className="so">{x.soDuong || ""}</td>
                  <td className="so">{x.soVung || ""}</td>
                  <td className="so">{x.soChu || ""}</td>
                  <td className="so">{x.soNut || ""}</td>
                  <td className="chu-nho mo" style={{ maxWidth: 240, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={x.mau.join(" · ")}>{x.mau.join(" · ")}</td>
                  {DOI_TUONG.map((d) => (
                    <td key={d.k} className="giua">
                      <input type="checkbox" aria-label={`Lớp ${x.lop} là ${d.ten}`} disabled={!p.sua || (d.hinh ? !(x.soDuong || x.soVung) : !x.soChu)} checked={coLop(d.k, x.lop)} onChange={(e) => tich(d.k, x.lop, e.target.checked)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            ))}
          </table>
        </div>
      </div>
    </HopThoai>
  );
}
