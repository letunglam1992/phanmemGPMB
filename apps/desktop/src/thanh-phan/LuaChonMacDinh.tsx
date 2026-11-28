/**
 * K-9 (docs/23): bộ lựa chọn mặc định cho các điểm "linh động" mang tính cách hiểu văn bản — giống nhau giữa các hộ.
 * Đơn vị đặt một lần ở Cài đặt chung; khi tạo dự án, bộ này được sao vào dự án (sửa được ở Thông tin dự án).
 * Hộ chưa chọn riêng thì tính theo mặc định của dự án, giải trình ghi "Mặc định của dự án (K-9): <lý do>".
 * Phần mềm không tự chọn: mỗi lựa chọn phải có lý do; để trống lý do = chưa chọn (dòng tính vẫn "Cần xác nhận").
 */
import { useEffect, useState } from "react";
import type { Kho } from "../kho";
import type { LuaChonMacDinh } from "../mo-hinh";
import { useUngDung } from "../ung-dung";
import { O } from "./chung";
import { Chon } from "./Chon";

export const KHOA_LUA_CHON_MAC_DINH = "luaChonMacDinh";

export async function docLuaChonDonVi(kho: Pick<Kho, "docCaiDat">): Promise<LuaChonMacDinh | null> {
  try {
    return (await kho.docCaiDat<LuaChonMacDinh>(KHOA_LUA_CHON_MAC_DINH)) ?? null;
  } catch {
    return null;
  }
}

/** Bỏ các lựa chọn không có lý do; rỗng → undefined. */
export function chuanHoaLuaChon(l: LuaChonMacDinh | undefined | null): LuaChonMacDinh | undefined {
  if (!l) return undefined;
  const r: LuaChonMacDinh = {};
  if (l.vm17?.lyDo.trim()) r.vm17 = { cach: l.vm17.cach, lyDo: l.vm17.lyDo.trim() };
  if (l.conLai?.lyDo.trim()) r.conLai = { cach: l.conLai.cach, lyDo: l.conLai.lyDo.trim() };
  if (l.vm39?.lyDo.trim()) r.vm39 = { lyDo: l.vm39.lyDo.trim() };
  return Object.keys(r).length ? r : undefined;
}

export function BangLuaChonMacDinh({ gt, doi, sua = true }: { gt: LuaChonMacDinh | undefined; doi: (l: LuaChonMacDinh) => void; sua?: boolean }) {
  const l = gt ?? {};
  const thieu = (x?: { lyDo: string }) => !!x && !x.lyDo.trim();
  return (
    <div className="luoi luoi-2" data-lua-chon-mac-dinh>
      <O nhan="VM-17: hộ vừa có đối tượng chính sách vừa là hộ nghèo (Điều 6 QĐ 14/2026)">
        <Chon aria-label="Lựa chọn VM-17" disabled={!sua} value={l.vm17?.cach ?? ""} onChange={(e) => doi({ ...l, vm17: e.target.value ? { cach: e.target.value as "CONG" | "CAO_HON", lyDo: l.vm17?.lyDo ?? "" } : undefined })}>
          <option value="">Chưa đặt — cán bộ chọn từng hộ</option>
          <option value="CONG">Cộng cả hai khoản k1, k2</option>
          <option value="CAO_HON">Chỉ lấy khoản cao hơn</option>
        </Chon>
      </O>
      <O nhan="Lý do, căn cứ (VM-17)"><input aria-label="Lý do VM-17" className={thieu(l.vm17) ? "loi-nhap" : ""} disabled={!sua || !l.vm17} value={l.vm17?.lyDo ?? ""} onChange={(e) => doi({ ...l, vm17: { cach: l.vm17!.cach, lyDo: e.target.value } })} /></O>
      <O nhan="VM-40: phần DT thu hồi còn lại sau phần được bồi thường (Điều 9 NĐ 88)">
        <Chon aria-label="Lựa chọn VM-40" disabled={!sua} value={l.conLai?.cach ?? ""} onChange={(e) => doi({ ...l, conLai: e.target.value ? { cach: e.target.value as "NN" | "KHONG", lyDo: l.conLai?.lyDo ?? "" } : undefined })}>
          <option value="">Chưa đặt — cán bộ chọn từng thửa</option>
          <option value="NN">Tính theo loại đất nông nghiệp</option>
          <option value="KHONG">Không bồi thường về đất</option>
        </Chon>
      </O>
      <O nhan="Lý do, căn cứ (VM-40)"><input aria-label="Lý do VM-40" className={thieu(l.conLai) ? "loi-nhap" : ""} disabled={!sua || !l.conLai} value={l.conLai?.lyDo ?? ""} onChange={(e) => doi({ ...l, conLai: { cach: l.conLai!.cach, lyDo: e.target.value } })} /></O>
      <O nhan="VM-39: điểm b khoản 1 Điều 8 NĐ 88 — bồi thường đất ở toàn bộ DT thu hồi">
        <label className="chu-nho"><input type="checkbox" aria-label="Áp dụng VM-39" disabled={!sua} checked={!!l.vm39} onChange={(e) => doi({ ...l, vm39: e.target.checked ? { lyDo: l.vm39?.lyDo ?? "" } : undefined })} /> Áp dụng cách hiểu này cho các thửa của dự án</label>
      </O>
      <O nhan="Lý do, căn cứ (VM-39)"><input aria-label="Lý do VM-39" className={thieu(l.vm39) ? "loi-nhap" : ""} disabled={!sua || !l.vm39} value={l.vm39?.lyDo ?? ""} onChange={(e) => doi({ ...l, vm39: { lyDo: e.target.value } })} /></O>
    </div>
  );
}

/** Thẻ trong Cài đặt chung: bộ lựa chọn mặc định của đơn vị (sao vào dự án mới). */
export function TheLuaChonMacDinhDonVi() {
  const { kho, quyen, bao, ghiNhatKy } = useUngDung();
  const [gt, setGt] = useState<LuaChonMacDinh | undefined>();
  const [goc, setGoc] = useState<string>("");
  // Khóa ô nhập đến khi đọc xong bộ đã lưu — tránh kết quả đọc (chậm) ghi đè phần cán bộ vừa sửa
  const [daNap, setDaNap] = useState(false);
  useEffect(() => {
    void docLuaChonDonVi(kho).then((l) => { setGt(l ?? undefined); setGoc(JSON.stringify(l ?? null)); setDaNap(true); });
  }, [kho]);
  const sua = quyen("CAI_DAT") && daNap;
  const daSua = JSON.stringify(gt ?? null) !== goc;
  return (
    <div>
      <p className="mo mt-0">
        Lựa chọn của đơn vị tại các điểm văn bản chưa quy định rõ (sổ vướng mắc VM-17, VM-39, VM-40). Bộ này được <b>sao vào dự án mới</b>;
        mỗi dự án sửa được ở Thông tin dự án, mỗi hộ vẫn chọn riêng được. Lựa chọn thiếu lý do coi như chưa đặt.
      </p>
      <BangLuaChonMacDinh gt={gt} doi={setGt} sua={sua} />
      {quyen("CAI_DAT") ? (
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
          <button className="nut nut-chinh" disabled={!daSua} onClick={async () => {
            const v = chuanHoaLuaChon(gt) ?? null;
            await kho.luuCaiDat(KHOA_LUA_CHON_MAC_DINH, v);
            setGoc(JSON.stringify(v));
            setGt(v ?? undefined);
            await ghiNhatKy("Đặt lựa chọn mặc định của đơn vị (K-9)", v ? JSON.stringify(v) : "bỏ");
            bao("Đã lưu — áp dụng cho dự án tạo mới");
          }}>Lưu lựa chọn</button>
        </div>
      ) : <p className="mo chu-nho">Chỉ tài khoản Lãnh đạo hoặc Quản trị sửa được cài đặt.</p>}
    </div>
  );
}
