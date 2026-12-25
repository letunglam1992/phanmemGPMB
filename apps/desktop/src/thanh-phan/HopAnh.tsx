/**
 * Hộp ảnh hiện trường dùng chung (0.9.27 ghi chú bản đồ; 1.4.5 (S2) tài sản kiểm đếm): ảnh lưu như tệp đính kèm (của hộ, hoặc
 * tài liệu chung của dự án nhóm "Bản đồ, trích đo"), nên có trong bản sao lưu và thùng rác tệp; nơi gọi giữ mã tệp.
 * Thời gian chụp, tọa độ GPS đọc từ EXIF lúc thêm (anh-exif.ts), lưu ở `DinhKem.chup`.
 */
import { useEffect, useState } from "react";
import { useUngDung } from "../ung-dung";
import { taoId, type DuAn } from "../mo-hinh";
import { HopThoai } from "./chung";
import { taiXuong } from "../tai-xuong";
import type { DinhKem } from "../kho";
import { xoaMemTep } from "../dinh-kem-thung-rac";
import { laAnhXemDuoc, loiTepDinhKem } from "./DinhKemHo";
import { docExif, hienLucChup } from "../anh-exif";

/** Ảnh hiện trường nhận được (xem trước trong phần mềm trừ HEIC). */
export const DUOI_ANH_GHI_CHU = [".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"];
export const laTepAnh = (ten: string) => DUOI_ANH_GHI_CHU.some((d) => ten.toLowerCase().endsWith(d));

/** Tệp ảnh → bản ghi đính kèm (kèm thông tin chụp EXIF nếu có). */
export async function taoTepAnh(f: File, o: { duAnId: string; hoId?: string; nguoi: string; ghiChu: string }): Promise<{ meta: DinhKem; bytes: Uint8Array }> {
  const bytes = new Uint8Array(await f.arrayBuffer());
  const chup = docExif(bytes);
  const meta: DinhKem = { id: taoId(), hoId: o.hoId ?? "", duAnId: o.duAnId, buoc: "", ten: f.name, loai: f.type || "image/jpeg", kichThuoc: f.size, luc: new Date().toISOString(), nguoi: o.nguoi, ghiChu: o.ghiChu.slice(0, 300), ...(o.hoId ? {} : { nhom: "BAN_DO" }), ...(chup.luc || chup.lat !== undefined ? { chup } : {}) };
  return { meta, bytes };
}

export function HopAnh(p: { duAn: DuAn; hoId?: string; tieuDe: string; ghiChuTep: string; anh: string[]; sua: boolean; doiAnh: (anh: string[], moi: DinhKem[]) => Promise<unknown>; dong: () => void; moTa?: string }) {
  const { kho, nguoiDung, ghiNhatKy, bao } = useUngDung();
  const [ds, setDs] = useState<{ meta: DinhKem; url: string | null }[] | null>(null);
  const [dang, setDang] = useState(false);
  const anh = p.anh;
  useEffect(() => {
    let huy = false;
    const urls: string[] = [];
    void (async () => {
      const tep = (await kho.dsDinhKem(p.duAn.id)).filter((x) => anh.includes(x.id) && !x.daXoa);
      const out = await Promise.all(tep.map(async (meta) => {
        const b = laAnhXemDuoc(meta.ten) ? await kho.docDinhKem(meta.id) : null;
        const url = b ? URL.createObjectURL(new Blob([b.slice()], { type: meta.loai || "image/jpeg" })) : null;
        if (url) urls.push(url);
        return { meta, url };
      }));
      if (!huy) setDs(out);
    })().catch(() => !huy && setDs([]));
    return () => {
      huy = true;
      for (const u of urls) URL.revokeObjectURL(u);
    };
  }, [kho, p.duAn.id, anh.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  const them = async (ts: FileList) => {
    const loi = [...ts].map((f) => (!DUOI_ANH_GHI_CHU.some((d) => f.name.toLowerCase().endsWith(d)) ? `"${f.name}": chỉ nhận ảnh ${DUOI_ANH_GHI_CHU.join(", ")}` : loiTepDinhKem(f.name, f.size))).filter(Boolean);
    if (loi.length) return bao(`Không thêm được ảnh: ${loi.join("; ")}`, "loi");
    setDang(true);
    try {
      const lo = await Promise.all([...ts].map((f) => taoTepAnh(f, { duAnId: p.duAn.id, hoId: p.hoId, nguoi: nguoiDung, ghiChu: p.ghiChuTep })));
      await kho.ghiLo({ dinhKem: lo });
      await p.doiAnh([...anh, ...lo.map((x) => x.meta.id)], lo.map((x) => x.meta));
      await ghiNhatKy("Thêm ảnh hiện trường", `${p.duAn.ten}: ${p.ghiChuTep} — ${lo.map((x) => x.meta.ten).join(", ")}`);
      bao(`Đã thêm ${lo.length} ảnh`);
    } catch (e) {
      bao(`Không thêm được ảnh: ${(e as Error).message}`, "loi");
    } finally {
      setDang(false);
    }
  };
  const bo = async (x: DinhKem) => {
    if (!confirm(`Bỏ ảnh "${x.ten}" khỏi ghi chú? Tệp chuyển vào "Tệp đã xóa", khôi phục được.`)) return;
    await xoaMemTep(kho, x, nguoiDung);
    await p.doiAnh(anh.filter((id) => id !== x.id), []);
  };
  return (
    <HopThoai tieuDe={p.tieuDe} dong={p.dong} rong={760} chan={<button className="nut" onClick={p.dong}>Đóng</button>}>
      <p className="mo chu-nho mt-0">{p.moTa ?? `Ảnh lưu cùng tệp đính kèm ${p.hoId ? "của hồ sơ hộ" : "chung của dự án (Tài liệu, văn bản → Bản đồ, trích đo)"}`}; có trong bản sao lưu; tối đa 20 MB mỗi ảnh. Thời gian chụp, tọa độ GPS đọc từ ảnh JPEG (nếu máy ảnh có ghi). Ảnh HEIC (iPhone): tải về mở bằng ứng dụng Ảnh.</p>
      {p.sua && (
        <label className={`nut nut-chinh ${dang ? "tat" : ""}`}>
          {dang ? "Đang lưu…" : "Thêm ảnh…"}
          <input type="file" multiple aria-label="Chọn ảnh hiện trường" accept={DUOI_ANH_GHI_CHU.join(",")} className="an" disabled={dang} onChange={(e) => { const f = e.target.files; if (f?.length) void them(f); e.target.value = ""; }} />
        </label>
      )}
      {ds === null ? <div className="trong">Đang tải…</div> : !ds.length ? <div className="trong">Chưa có ảnh.</div> : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 10, marginTop: 10 }}>
          {ds.map(({ meta, url }) => (
            <figure key={meta.id} style={{ margin: 0, border: "1px solid var(--vien)", borderRadius: 6, padding: 6 }}>
              {url ? <img src={url} alt={meta.ten} style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 4 }} /> : <div className="trong" style={{ height: 150 }}>Không xem trước được</div>}
              <figcaption className="chu-nho" style={{ display: "flex", gap: 4, alignItems: "center", marginTop: 4 }}>
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={meta.ten}>{meta.ten}</span>
                <button className="nut nut-chu nut-nho" onClick={async () => { const b = await kho.docDinhKem(meta.id); if (b) await taiXuong(b, meta.ten, meta.loai); }}>Tải</button>
                {p.sua && <button className="nut nut-chu nut-nguy nut-nho" aria-label={`Bỏ ảnh ${meta.ten}`} onClick={() => void bo(meta)}>✕</button>}
              </figcaption>
              {meta.chup && (meta.chup.luc || meta.chup.lat !== undefined) && (
                <div className="chu-nho mo" data-thong-tin-chup>
                  {meta.chup.luc && <>Chụp {hienLucChup(meta.chup.luc)}</>}
                  {meta.chup.lat !== undefined && <> · GPS {meta.chup.lat.toFixed(6)}, {meta.chup.lon!.toFixed(6)}</>}
                </div>
              )}
            </figure>
          ))}
        </div>
      )}
    </HopThoai>
  );
}
