//! Máy chủ mạng nội bộ — các hàm xử lý yêu cầu API (tách từ may_chu.rs, không đổi xử lý).
use super::*;

// ---------------- Xử lý yêu cầu ----------------

pub(super) fn tach(b: &Bytes) -> Kq<Value> {
    serde_json::from_slice(b).map_err(|e| loi(StatusCode::BAD_REQUEST, format!("Dữ liệu không đúng dạng: {e}")))
}

pub(super) async fn trang_thai(State(st): State<St>) -> Kq<Json<Value>> {
    let c = st.db.lock().unwrap();
    let n: i64 = c.query_row("SELECT COUNT(*) FROM nguoi_dung", [], |r| r.get(0)).map_err(loi_db)?;
    Ok(Json(json!({ "coTaiKhoan": n > 0, "phienBan": env!("CARGO_PKG_VERSION") })))
}

pub(super) fn mo_phien(st: &MayChu, u: &Value) -> Value {
    let token = ngau_nhien(32);
    st.phien.lock().unwrap().insert(token.clone(), (u["ten"].as_str().unwrap_or("").into(), Instant::now()));
    json!({ "token": token, "nguoiDung": an_bam(u.clone()) })
}

/// Tạo tài khoản quản trị đầu tiên — chỉ khi chưa có tài khoản và yêu cầu đến từ chính máy chủ.
pub(super) async fn khoi_tao(State(st): State<St>, ConnectInfo(dc): ConnectInfo<SocketAddr>, b: Bytes) -> Kq<Json<Value>> {
    if !dc.ip().is_loopback() {
        return Err(loi(StatusCode::FORBIDDEN, "Chỉ tạo tài khoản quản trị đầu tiên trên chính máy chủ"));
    }
    let u = tach(&b)?;
    let c = st.db.lock().unwrap();
    let n: i64 = c.query_row("SELECT COUNT(*) FROM nguoi_dung", [], |r| r.get(0)).map_err(loi_db)?;
    if n > 0 {
        return Err(loi(StatusCode::CONFLICT, "Máy chủ đã có tài khoản — đăng nhập để tiếp tục"));
    }
    if u["vaiTro"].as_str() != Some("QUAN_TRI") || u["vongLap"].as_u64().unwrap_or(0) < VONG_LAP_TOI_THIEU {
        return Err(loi(StatusCode::BAD_REQUEST, "Tài khoản đầu tiên phải là Quản trị, mật khẩu băm đủ số vòng"));
    }
    let ten = u["ten"].as_str().unwrap_or("").to_string();
    c.execute("INSERT INTO nguoi_dung(ten, noi_dung) VALUES (?1, ?2)", params![ten, u.to_string()]).map_err(loi_db)?;
    st.ghi_nhat_ky(&c, &ten, u["hoTen"].as_str().unwrap_or(""), "Khởi tạo tài khoản quản trị đầu tiên (máy chủ)", "").map_err(loi_db)?;
    Ok(Json(mo_phien(&st, &u)))
}

pub(super) async fn dang_nhap(State(st): State<St>, ConnectInfo(dc): ConnectInfo<SocketAddr>, b: Bytes) -> Kq<Json<Value>> {
    let v = tach(&b)?;
    let ten = v["ten"].as_str().unwrap_or("").trim().to_lowercase();
    let mk = v["matKhau"].as_str().unwrap_or("");
    {
        let s = st.sai.lock().unwrap();
        if let Some((lan, den)) = s.get(&ten) {
            if *lan >= 5 && den.elapsed() < Duration::from_secs(30) {
                return Err(loi(StatusCode::TOO_MANY_REQUESTS, "Nhập sai nhiều lần — thử lại sau 30 giây"));
            }
        }
    }
    let c = st.db.lock().unwrap();
    let u: Option<Value> = c
        .query_row("SELECT noi_dung FROM nguoi_dung WHERE ten = ?1", [&ten], |r| r.get::<_, String>(0))
        .optional()
        .map_err(loi_db)?
        .and_then(|s| serde_json::from_str(&s).ok());
    let hoat_dong = u.as_ref().is_some_and(|u| u["hoatDong"].as_bool().unwrap_or(false));
    let dung = hoat_dong && u.as_ref().is_some_and(|u| dung_mat_khau(u, mk));
    if !dung {
        let mut s = st.sai.lock().unwrap();
        let e = s.entry(ten.clone()).or_insert((0, Instant::now()));
        e.0 += 1;
        e.1 = Instant::now();
        st.ghi_nhat_ky(&c, &ten, "", "Đăng nhập không thành công", &format!("từ {}{}", dc.ip(), if u.is_some() && !hoat_dong { "; tài khoản đã khóa" } else { "" })).map_err(loi_db)?;
        return Err(loi(StatusCode::UNAUTHORIZED, if u.is_some() && !hoat_dong { "Tài khoản đã bị khóa — liên hệ quản trị" } else { "Sai tên đăng nhập hoặc mật khẩu" }));
    }
    st.sai.lock().unwrap().remove(&ten);
    let mut u = u.unwrap();
    u["dangNhapCuoi"] = json!(bay_gio());
    c.execute("UPDATE nguoi_dung SET noi_dung = ?2 WHERE ten = ?1", params![ten, u.to_string()]).map_err(loi_db)?;
    st.ghi_nhat_ky(&c, &ten, u["hoTen"].as_str().unwrap_or(""), "Đăng nhập", &format!("từ {}", dc.ip())).map_err(loi_db)?;
    Ok(Json(mo_phien(&st, &u)))
}

pub(super) async fn dang_xuat(State(st): State<St>, h: HeaderMap) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    if let Some(t) = h.get("authorization").and_then(|v| v.to_str().ok()).and_then(|v| v.strip_prefix("Bearer ")) {
        st.phien.lock().unwrap().remove(t);
    }
    let c = st.db.lock().unwrap();
    st.ghi_nhat_ky(&c, &u.ten, &u.ho_ten, "Đăng xuất", "").map_err(loi_db)?;
    Ok(Json(json!({})))
}

pub(super) async fn doi_mat_khau(State(st): State<St>, h: HeaderMap, b: Bytes) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    let v = tach(&b)?;
    let c = st.db.lock().unwrap();
    let cu: Value = c
        .query_row("SELECT noi_dung FROM nguoi_dung WHERE ten = ?1", [&u.ten], |r| r.get::<_, String>(0))
        .map_err(loi_db)
        .and_then(|s| serde_json::from_str(&s).map_err(|e| loi(StatusCode::INTERNAL_SERVER_ERROR, e.to_string())))?;
    if !dung_mat_khau(&cu, v["matKhauCu"].as_str().unwrap_or("")) {
        return Err(loi(StatusCode::FORBIDDEN, "Mật khẩu hiện tại không đúng"));
    }
    let m = &v["moi"];
    if m["vongLap"].as_u64().unwrap_or(0) < VONG_LAP_TOI_THIEU || m["muoi"].as_str().is_none() || m["bam"].as_str().is_none() {
        return Err(loi(StatusCode::BAD_REQUEST, "Mật khẩu mới không đúng dạng"));
    }
    let mut moi = cu.clone();
    for k in ["muoi", "vongLap", "bam"] {
        moi[k] = m[k].clone();
    }
    moi["phaiDoiMatKhau"] = json!(false);
    c.execute("UPDATE nguoi_dung SET noi_dung = ?2 WHERE ten = ?1", params![u.ten, moi.to_string()]).map_err(loi_db)?;
    Ok(Json(an_bam(moi)))
}

pub(super) async fn ds_nguoi_dung(State(st): State<St>, h: HeaderMap) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    let c = st.db.lock().unwrap();
    let mut q = c.prepare("SELECT noi_dung FROM nguoi_dung ORDER BY ten").map_err(loi_db)?;
    let ds: Vec<Value> = q
        .query_map([], |r| r.get::<_, String>(0))
        .map_err(loi_db)?
        .filter_map(|x| x.ok().and_then(|s| serde_json::from_str::<Value>(&s).ok()))
        .filter(|x| st.co_quyen(&u.vai_tro, "TAI_KHOAN") || x["ten"].as_str() == Some(&u.ten))
        .map(an_bam)
        .collect();
    Ok(Json(Value::Array(ds)))
}

/// P3-4: danh sách cán bộ để phân công phụ trách hồ sơ — mọi tài khoản đã đăng nhập đọc được, chỉ gồm tên đăng nhập,
/// họ tên, chức vụ, vai trò, trạng thái (không có muối, mã băm mật khẩu, lần đăng nhập).
pub(super) async fn ds_can_bo(State(st): State<St>, h: HeaderMap) -> Kq<Json<Value>> {
    xac_thuc(&st, &h)?;
    let c = st.db.lock().unwrap();
    let mut q = c.prepare("SELECT noi_dung FROM nguoi_dung ORDER BY ten").map_err(loi_db)?;
    let ds: Vec<Value> = q
        .query_map([], |r| r.get::<_, String>(0))
        .map_err(loi_db)?
        .filter_map(|x| x.ok().and_then(|s| serde_json::from_str::<Value>(&s).ok()))
        .map(|u| json!({ "ten": u["ten"], "hoTen": u["hoTen"], "chucVu": u["chucVu"], "vaiTro": u["vaiTro"], "hoatDong": u["hoatDong"] }))
        .collect();
    Ok(Json(Value::Array(ds)))
}

pub(super) async fn luu_nguoi_dung(State(st): State<St>, h: HeaderMap, Path(ten): Path<String>, b: Bytes) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    can(&st, &u, "TAI_KHOAN")?;
    let mut moi = tach(&b)?;
    if moi["ten"].as_str() != Some(ten.as_str()) {
        return Err(loi(StatusCode::BAD_REQUEST, "Tên tài khoản không khớp"));
    }
    let c = st.db.lock().unwrap();
    let cu: Option<Value> = c
        .query_row("SELECT noi_dung FROM nguoi_dung WHERE ten = ?1", [&ten], |r| r.get::<_, String>(0))
        .optional()
        .map_err(loi_db)?
        .and_then(|s| serde_json::from_str(&s).ok());
    if moi["bam"].as_str().is_none() {
        // cập nhật vai trò/khóa: giữ băm mật khẩu cũ
        let Some(cu) = &cu else { return Err(loi(StatusCode::BAD_REQUEST, "Tài khoản mới phải có mật khẩu")) };
        for k in ["muoi", "vongLap", "bam"] {
            moi[k] = cu[k].clone();
        }
    } else if moi["vongLap"].as_u64().unwrap_or(0) < VONG_LAP_TOI_THIEU {
        return Err(loi(StatusCode::BAD_REQUEST, "Mật khẩu băm chưa đủ số vòng"));
    }
    // luôn còn ít nhất một quản trị hoạt động
    let mut q = c.prepare("SELECT noi_dung FROM nguoi_dung").map_err(loi_db)?;
    let mut ds: Vec<Value> = q.query_map([], |r| r.get::<_, String>(0)).map_err(loi_db)?.filter_map(|x| x.ok().and_then(|s| serde_json::from_str(&s).ok())).collect();
    ds.retain(|x: &Value| x["ten"].as_str() != Some(ten.as_str()));
    ds.push(moi.clone());
    if !ds.iter().any(|x| x["hoatDong"].as_bool() == Some(true) && x["vaiTro"].as_str() == Some("QUAN_TRI")) {
        return Err(loi(StatusCode::CONFLICT, "Phải còn ít nhất một tài khoản Quản trị đang hoạt động"));
    }
    c.execute("INSERT OR REPLACE INTO nguoi_dung(ten, noi_dung) VALUES (?1, ?2)", params![ten, moi.to_string()]).map_err(loi_db)?;
    if moi["hoatDong"].as_bool() == Some(false) {
        st.phien.lock().unwrap().retain(|_, (t, _)| t != &ten);
    }
    Ok(Json(an_bam(moi)))
}

#[derive(serde::Deserialize)]
pub(super) struct LocDuAn {
    #[serde(rename = "duAn")]
    du_an: Option<String>,
}

pub(super) fn doc_ban_ghi(c: &Connection, loai: &str, du_an: Option<&str>) -> Kq<Value> {
    let mut q = c.prepare("SELECT noi_dung, phien_ban FROM ban_ghi WHERE loai = ?1 AND (?2 IS NULL OR du_an_id = ?2)").map_err(loi_db)?;
    let ds: Vec<Value> = q
        .query_map(params![loai, du_an], |r| Ok((r.get::<_, String>(0)?, r.get::<_, i64>(1)?)))
        .map_err(loi_db)?
        .filter_map(|x| x.ok())
        .map(|(s, pb)| json!({ "duLieu": serde_json::from_str::<Value>(&s).unwrap_or(Value::Null), "phienBan": pb }))
        .collect();
    Ok(Value::Array(ds))
}

pub(super) async fn ds_du_an(State(st): State<St>, h: HeaderMap) -> Kq<Json<Value>> {
    xac_thuc(&st, &h)?;
    Ok(Json(doc_ban_ghi(&st.db.lock().unwrap(), "duAn", None)?))
}

pub(super) async fn ds_ho(State(st): State<St>, h: HeaderMap, Query(l): Query<LocDuAn>) -> Kq<Json<Value>> {
    xac_thuc(&st, &h)?;
    Ok(Json(doc_ban_ghi(&st.db.lock().unwrap(), "ho", l.du_an.as_deref())?))
}

/// Ghi bản ghi có kiểm tra phiên bản (khóa lạc quan): người lưu sau gặp xung đột, không ghi đè im lặng.
pub(super) fn luu_ban_ghi(st: &MayChu, u: &NguoiGoi, loai: &str, id: &str, b: &Bytes) -> Kq<Json<Value>> {
    can(st, u, "SUA_HO_SO")?;
    let v = tach(b)?;
    let moi = v["duLieu"].clone();
    if moi["id"].as_str() != Some(id) {
        return Err(loi(StatusCode::BAD_REQUEST, "Mã bản ghi không khớp"));
    }
    let truoc = v["phienBanTruoc"].as_i64();
    let c = st.db.lock().unwrap();
    let (moi, pb) = ghi_ban_ghi(&c, st, u, loai, id, moi, truoc, false)?;
    Ok(Json(json!({ "duLieu": moi, "phienBan": pb })))
}

/// Kiểm tra phiên bản, quy tắc nghiệp vụ rồi ghi một bản ghi. Dùng chung cho PUT từng bản ghi và POST /api/lo
/// (khi đó `c` là giao dịch — lỗi ở bất kỳ bản ghi nào thì không bản ghi nào được ghi).
/// `ghi_de`: bỏ kiểm tra phiên bản (khôi phục dữ liệu, cần quyền KHOI_PHUC — kiểm ở nơi gọi).
#[allow(clippy::too_many_arguments)]
pub(super) fn ghi_ban_ghi(c: &Connection, st: &MayChu, u: &NguoiGoi, loai: &str, id: &str, mut moi: Value, truoc: Option<i64>, ghi_de: bool) -> Kq<(Value, i64)> {
    let cu: Option<(String, i64, Option<String>, Option<String>)> = c
        .query_row("SELECT noi_dung, phien_ban, sua_boi, sua_luc FROM ban_ghi WHERE loai = ?1 AND id = ?2", params![loai, id], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)))
        .optional()
        .map_err(loi_db)?;
    let cu_v = cu.as_ref().and_then(|x| serde_json::from_str::<Value>(&x.0).ok());
    match (&cu, truoc) {
        _ if ghi_de => {}
        (Some((_, pb, boi, luc)), Some(t)) if *pb != t => {
            return Err(loi(StatusCode::CONFLICT, format!("Dữ liệu đã được \"{}\" sửa lúc {} — đã tải lại bản mới nhất, nhập lại thay đổi của anh/chị", boi.clone().unwrap_or_default(), luc.clone().unwrap_or_default())));
        }
        (None, Some(_)) => return Err(loi(StatusCode::CONFLICT, "Bản ghi đã bị người khác xóa")),
        (Some((_, _, boi, luc)), None) if u.vai_tro != "QUAN_TRI" => {
            return Err(loi(StatusCode::CONFLICT, format!("Mã bản ghi đã tồn tại (\"{}\" lưu lúc {})", boi.clone().unwrap_or_default(), luc.clone().unwrap_or_default())));
        }
        _ => {}
    }
    kiem_luoc_do(loai, cu_v.as_ref(), &moi, !ghi_de).map_err(|e| loi(StatusCode::BAD_REQUEST, e))?;
    match loai {
        "td" => kiem_tra_ho(st, cu_v.as_ref(), &mut moi, u)?,
        "ho" | "ct" => {}
        "pa" => kiem_tra_pa(st, cu_v.as_ref(), &moi, u)?,
        _ => kiem_tra_du_an(st, cu_v.as_ref(), &mut moi, u)?,
    }
    if !ghi_de && (loai == "ho" || loai == "duAn") {
        kiem_tra_xoa_mem(c, st, u, loai, id, cu_v.as_ref(), &mut moi)?;
    }
    if loai == "duAn" {
        // 1.0.10: giới hạn dự án của bản dùng thử / mã kích hoạt (cùng quy tắc với giao diện)
        crate::giay_phep::kiem_ghi_du_an(c, cu_v.as_ref(), &moi, &hom_nay_vn()).map_err(|e| loi(StatusCode::FORBIDDEN, e))?;
    }
    if cu_v.as_ref() == Some(&moi) {
        // không có gì thay đổi: không tăng phiên bản, không ghi lịch sử
        return Ok((moi, cu.as_ref().map(|x| x.1).unwrap_or(1)));
    }
    let pb = cu.as_ref().map(|x| x.1 + 1).unwrap_or(1);
    let du_an_id = if loai == "duAn" { id.to_string() } else { moi["duAnId"].as_str().unwrap_or("").to_string() };
    // P0-3: mã hồ sơ duy nhất trong dự án — chặn khi tạo mới hoặc đổi sang mã đã dùng (mã trùng có sẵn từ dữ liệu cũ
    // không chặn các sửa đổi khác; khôi phục dữ liệu giữ nguyên như bản sao lưu)
    if loai == "ho" && !ghi_de {
        let chuan = |v: &Value| v["ma"].as_str().unwrap_or("").trim().to_uppercase();
        let ma = chuan(&moi);
        if !ma.is_empty() && cu_v.as_ref().map(chuan).as_deref() != Some(ma.as_str()) {
            let mut q = c.prepare("SELECT noi_dung FROM ban_ghi WHERE loai = 'ho' AND du_an_id = ?1 AND id <> ?2").map_err(loi_db)?;
            let ds = q.query_map(params![du_an_id, id], |r| r.get::<_, String>(0)).map_err(loi_db)?;
            for x in ds.filter_map(|x| x.ok()).filter_map(|x| serde_json::from_str::<Value>(&x).ok()) {
                if chuan(&x) == ma {
                    return Err(loi(StatusCode::CONFLICT, format!("Mã hồ sơ {ma} đã dùng cho \"{}\" trong dự án", x["ten"].as_str().unwrap_or(""))));
                }
            }
        }
    }
    if cu.is_some() {
        luu_lich_su(c, loai, id, if ghi_de { "Ghi đè khi khôi phục dữ liệu" } else { "Sửa" }, &u.ten)?;
    }
    c.execute(
        "INSERT OR REPLACE INTO ban_ghi(loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
        params![loai, id, du_an_id, pb, moi.to_string(), bay_gio(), u.ten],
    )
    .map_err(loi_db)?;
    MayChu::ghi_thay_doi(c, loai, id, &du_an_id, &u.ten).map_err(loi_db)?;
    Ok((moi, pb))
}

/// Ghi nhiều bản ghi trong MỘT giao dịch SQLite (P0-6, "không nhập dở"): nhập Excel, tạo hồ sơ từ bản đồ,
/// cập nhật bước hàng loạt, xóa dự án, khôi phục dữ liệu. Một bản ghi sai phiên bản / vi phạm quy tắc → 409/4xx,
/// không ghi gì; lỗi nêu bản ghi gây lỗi.
/// Thân: { xoaTatCa?, ghiDe?, xoaDuAn?: [id], xoaHo?: [id], ghi?: [{ loai: "duAn"|"ho", duLieu, phienBanTruoc }],
///         tep?: [{ loai, id, meta, noiDung: base64 | null }] }
pub(super) async fn ghi_lo(State(st): State<St>, h: HeaderMap, b: Bytes) -> Kq<Json<Value>> {
    use base64::Engine;
    let u = xac_thuc(&st, &h)?;
    let v = tach(&b)?;
    let ds = |k: &str| v[k].as_array().cloned().unwrap_or_default();
    let (xoa_tat_ca, ghi_de) = (v["xoaTatCa"].as_bool().unwrap_or(false), v["ghiDe"].as_bool().unwrap_or(false));
    let (xoa_du_an, xoa_ho, ghi, tep) = (ds("xoaDuAn"), ds("xoaHo"), ds("ghi"), ds("tep"));
    if xoa_tat_ca || ghi_de {
        can(&st, &u, "KHOI_PHUC")?;
    }
    if !ghi.is_empty() {
        can(&st, &u, "SUA_HO_SO")?;
    }
    for t in &tep {
        can(&st, &u, loai_tep(t["loai"].as_str().unwrap_or(""))?)?;
    }
    let mut c = st.db.lock().unwrap();
    let tx = c.transaction().map_err(loi_db)?;
    if xoa_tat_ca {
        tx.execute(
            "INSERT INTO lich_su(loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi, luu_luc, luu_boi, ly_do)
             SELECT loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi, ?1, ?2, 'Khôi phục kiểu thay thế toàn bộ' FROM ban_ghi",
            params![bay_gio(), u.ten],
        )
        .map_err(loi_db)?;
        tx.execute_batch("DELETE FROM ban_ghi; DELETE FROM tep;").map_err(loi_db)?;
        MayChu::ghi_thay_doi(&tx, "tatCa", "", "", &u.ten).map_err(loi_db)?;
    }
    for id in xoa_du_an.iter().filter_map(|x| x.as_str()) {
        kiem_tra_xoa_han(&tx, &st, &u, "duAn", id)?;
        luu_lich_su_du_an(&tx, id, "Xóa hẳn", &u.ten)?;
        tx.execute("DELETE FROM ban_ghi WHERE (loai = 'duAn' AND id = ?1) OR (loai IN ('ho', 'pa', 'td', 'ct') AND du_an_id = ?1)", [id]).map_err(loi_db)?;
        tx.execute("DELETE FROM tep WHERE (loai = 'banDo' AND (id = ?1 OR id LIKE ?1 || '#%')) OR (loai = 'dinhKem' AND json_extract(meta, '$.duAnId') = ?1)", [id]).map_err(loi_db)?;
        MayChu::ghi_thay_doi(&tx, "duAn", id, id, &u.ten).map_err(loi_db)?;
    }
    for id in xoa_ho.iter().filter_map(|x| x.as_str()) {
        kiem_tra_xoa_han(&tx, &st, &u, "ho", id)?;
        let du_an: Option<String> = tx.query_row("SELECT du_an_id FROM ban_ghi WHERE loai = 'ho' AND id = ?1", [id], |r| r.get(0)).optional().map_err(loi_db)?;
        for l in ["ho", "td", "ct"] {
            luu_lich_su(&tx, l, id, "Xóa hẳn", &u.ten)?;
        }
        tx.execute("DELETE FROM ban_ghi WHERE loai IN ('ho', 'td', 'ct') AND id = ?1", [id]).map_err(loi_db)?;
        tx.execute("DELETE FROM tep WHERE loai = 'dinhKem' AND json_extract(meta, '$.hoId') = ?1", [id]).map_err(loi_db)?;
        MayChu::ghi_thay_doi(&tx, "ho", id, &du_an.unwrap_or_default(), &u.ten).map_err(loi_db)?;
    }
    let mut phien_ban = Vec::with_capacity(ghi.len());
    for g in &ghi {
        let loai = match g["loai"].as_str() {
            Some(l @ ("duAn" | "ho" | "pa" | "td" | "ct")) => l,
            _ => return Err(loi(StatusCode::BAD_REQUEST, "Loại bản ghi không hợp lệ")),
        };
        let moi = g["duLieu"].clone();
        let id = moi["id"].as_str().ok_or_else(|| loi(StatusCode::BAD_REQUEST, "Bản ghi thiếu mã"))?.to_string();
        let nhan = moi["ma"].as_str().map(|m| format!("Hồ sơ {m}")).or_else(|| moi["ten"].as_str().map(|t| format!("\"{t}\""))).unwrap_or_else(|| id.clone());
        let (du_lieu, pb) = ghi_ban_ghi(&tx, &st, &u, loai, &id, moi, g["phienBanTruoc"].as_i64(), ghi_de).map_err(|Loi(ma, s)| Loi(ma, format!("{nhan}: {s}")))?;
        phien_ban.push(json!({ "loai": loai, "id": id, "phienBan": pb, "duLieu": du_lieu }));
    }
    for t in &tep {
        let (loai, id) = (t["loai"].as_str().unwrap_or(""), t["id"].as_str().unwrap_or(""));
        match t["noiDung"].as_str() {
            None => {
                tx.execute("DELETE FROM tep WHERE loai = ?1 AND id = ?2", params![loai, id]).map_err(loi_db)?;
            }
            Some(b64) => {
                let noi_dung = base64::engine::general_purpose::STANDARD.decode(b64).map_err(|e| loi(StatusCode::BAD_REQUEST, format!("Tệp {loai}/{id} không đúng dạng: {e}")))?;
                let meta = t["meta"].as_str().unwrap_or("{}");
                kiem_tep(loai, meta, noi_dung.len())?;
                tx.execute("INSERT OR REPLACE INTO tep(loai, id, meta, noi_dung) VALUES (?1, ?2, ?3, ?4)", params![loai, id, meta, noi_dung]).map_err(loi_db)?;
            }
        }
    }
    tx.commit().map_err(loi_db)?;
    Ok(Json(json!({ "phienBan": phien_ban })))
}

pub(super) async fn luu_du_an(State(st): State<St>, h: HeaderMap, Path(id): Path<String>, b: Bytes) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    luu_ban_ghi(&st, &u, "duAn", &id, &b)
}
pub(super) async fn luu_ho(State(st): State<St>, h: HeaderMap, Path(id): Path<String>, b: Bytes) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    luu_ban_ghi(&st, &u, "ho", &id, &b)
}

pub(super) async fn xoa_du_an(State(st): State<St>, h: HeaderMap, Path(id): Path<String>) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    let mut c = st.db.lock().unwrap();
    kiem_tra_xoa_han(&c, &st, &u, "duAn", &id)?;
    let tx = c.transaction().map_err(loi_db)?;
    luu_lich_su_du_an(&tx, &id, "Xóa hẳn", &u.ten)?;
    tx.execute("DELETE FROM ban_ghi WHERE (loai = 'duAn' AND id = ?1) OR (loai IN ('ho', 'pa', 'td', 'ct') AND du_an_id = ?1)", [&id]).map_err(loi_db)?;
    tx.execute("DELETE FROM tep WHERE (loai = 'banDo' AND (id = ?1 OR id LIKE ?1 || '#%')) OR (loai = 'dinhKem' AND json_extract(meta, '$.duAnId') = ?1)", [&id]).map_err(loi_db)?;
    MayChu::ghi_thay_doi(&tx, "duAn", &id, &id, &u.ten).map_err(loi_db)?;
    tx.commit().map_err(loi_db)?;
    Ok(Json(json!({})))
}

pub(super) async fn xoa_ho(State(st): State<St>, h: HeaderMap, Path(id): Path<String>) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    let c = st.db.lock().unwrap();
    kiem_tra_xoa_han(&c, &st, &u, "ho", &id)?;
    let du_an: Option<String> = c.query_row("SELECT du_an_id FROM ban_ghi WHERE loai = 'ho' AND id = ?1", [&id], |r| r.get(0)).optional().map_err(loi_db)?;
    for l in ["ho", "td", "ct"] {
        luu_lich_su(&c, l, &id, "Xóa hẳn", &u.ten)?;
    }
    c.execute("DELETE FROM ban_ghi WHERE loai IN ('ho', 'td', 'ct') AND id = ?1", [&id]).map_err(loi_db)?;
    c.execute("DELETE FROM tep WHERE loai = 'dinhKem' AND json_extract(meta, '$.hoId') = ?1", [&id]).map_err(loi_db)?;
    MayChu::ghi_thay_doi(&c, "ho", &id, &du_an.unwrap_or_default(), &u.ten).map_err(loi_db)?;
    Ok(Json(json!({})))
}

/// Tệp đính kèm (P2-2): tối đa 20 MB mỗi tệp; thông tin kèm theo phải có dự án và trường hồ sơ (rỗng = tài liệu cấp dự án). Trả mã dự án.
pub const TOI_DA_DINH_KEM: usize = 20 * 1024 * 1024;
pub(super) fn kiem_tep(loai: &str, meta: &str, co: usize) -> Kq<String> {
    if loai != "dinhKem" {
        return Ok(String::new());
    }
    if co > TOI_DA_DINH_KEM {
        return Err(loi(StatusCode::PAYLOAD_TOO_LARGE, "Tệp đính kèm tối đa 20 MB"));
    }
    let m: Value = serde_json::from_str(meta).map_err(|_| loi(StatusCode::BAD_REQUEST, "Thông tin tệp đính kèm không đúng dạng"))?;
    // hoId rỗng = tài liệu chung của dự án (văn bản pháp lý chung); thiếu hẳn hoId hoặc duAnId → từ chối
    match (m["hoId"].as_str(), m["duAnId"].as_str()) {
        (Some(_), Some(d)) if !d.is_empty() => Ok(d.to_string()),
        _ => Err(loi(StatusCode::BAD_REQUEST, "Tệp đính kèm thiếu hồ sơ, dự án")),
    }
}

#[derive(serde::Deserialize)]
pub(super) struct LocDinhKem {
    #[serde(rename = "duAn")]
    du_an: String,
}

/// Danh sách tệp đính kèm (chỉ thông tin, không nội dung) của một dự án.
pub(super) async fn ds_dinh_kem(State(st): State<St>, h: HeaderMap, Query(l): Query<LocDinhKem>) -> Kq<Json<Value>> {
    xac_thuc(&st, &h)?;
    let c = st.db.lock().unwrap();
    let mut q = c.prepare("SELECT meta FROM tep WHERE loai = 'dinhKem' AND json_extract(meta, '$.duAnId') = ?1").map_err(loi_db)?;
    let ds: Vec<Value> = q.query_map([&l.du_an], |r| r.get::<_, String>(0)).map_err(loi_db)?.filter_map(|x| x.ok().and_then(|s| serde_json::from_str(&s).ok())).collect();
    Ok(Json(Value::Array(ds)))
}

pub(super) fn loai_tep(loai: &str) -> Kq<&'static str> {
    match loai {
        "banDo" => Ok("SUA_HO_SO"),
        "mau" => Ok("THAY_MAU"),
        "dinhKem" => Ok("SUA_HO_SO"),
        _ => Err(loi(StatusCode::NOT_FOUND, "Không có loại tệp này")),
    }
}

pub(super) async fn ds_tep(State(st): State<St>, h: HeaderMap, Path(loai): Path<String>) -> Kq<Json<Value>> {
    xac_thuc(&st, &h)?;
    loai_tep(&loai)?;
    let c = st.db.lock().unwrap();
    let mut q = c.prepare("SELECT id FROM tep WHERE loai = ?1").map_err(loi_db)?;
    let ds: Vec<String> = q.query_map([&loai], |r| r.get(0)).map_err(loi_db)?.filter_map(|x| x.ok()).collect();
    Ok(Json(json!(ds)))
}

pub(super) async fn doc_tep(State(st): State<St>, h: HeaderMap, Path((loai, id)): Path<(String, String)>) -> Kq<Response> {
    xac_thuc(&st, &h)?;
    loai_tep(&loai)?;
    let c = st.db.lock().unwrap();
    let r: Option<(String, Vec<u8>)> = c.query_row("SELECT meta, noi_dung FROM tep WHERE loai = ?1 AND id = ?2", params![loai, id], |r| Ok((r.get(0)?, r.get(1)?))).optional().map_err(loi_db)?;
    match r {
        Some((meta, b)) => Ok(([("x-meta", ma_hoa_url(&meta))], b).into_response()),
        None => Err(loi(StatusCode::NOT_FOUND, "Không có tệp")),
    }
}

pub(super) async fn luu_tep(State(st): State<St>, h: HeaderMap, Path((loai, id)): Path<(String, String)>, b: Bytes) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    can(&st, &u, loai_tep(&loai)?)?;
    let meta = h.get("x-meta").and_then(|v| v.to_str().ok()).map(giai_ma_url).unwrap_or_else(|| "{}".into());
    let du_an = kiem_tep(&loai, &meta, b.len())?;
    let c = st.db.lock().unwrap();
    c.execute("INSERT OR REPLACE INTO tep(loai, id, meta, noi_dung) VALUES (?1, ?2, ?3, ?4)", params![loai, id, meta, b.to_vec()]).map_err(loi_db)?;
    MayChu::ghi_thay_doi(&c, &loai, &id, if loai == "banDo" { &id } else { &du_an }, &u.ten).map_err(loi_db)?;
    Ok(Json(json!({})))
}

pub(super) async fn xoa_tep(State(st): State<St>, h: HeaderMap, Path((loai, id)): Path<(String, String)>) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    can(&st, &u, loai_tep(&loai)?)?;
    let c = st.db.lock().unwrap();
    c.execute("DELETE FROM tep WHERE loai = ?1 AND id = ?2", params![loai, id]).map_err(loi_db)?;
    MayChu::ghi_thay_doi(&c, &loai, &id, "", &u.ten).map_err(loi_db)?;
    Ok(Json(json!({})))
}

pub(super) async fn ds_nhat_ky(State(st): State<St>, h: HeaderMap) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    can(&st, &u, "XEM_NHAT_KY")?;
    let c = st.db.lock().unwrap();
    let mut q = c.prepare("SELECT noi_dung FROM nhat_ky ORDER BY stt").map_err(loi_db)?;
    let ds: Vec<Value> = q.query_map([], |r| r.get::<_, String>(0)).map_err(loi_db)?.filter_map(|x| x.ok().and_then(|s| serde_json::from_str(&s).ok())).collect();
    Ok(Json(Value::Array(ds)))
}

/// 1.0.20 (C2): Quản trị xem lỗi nội bộ gần đây của máy chủ (để gửi tác giả khi cần hỗ trợ).
pub(super) async fn ds_loi_he_thong(State(st): State<St>, h: HeaderMap) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    can(&st, &u, "XEM_NHAT_KY")?;
    Ok(Json(json!(loi_gan_day())))
}

/// Máy trạm ghi nhật ký: người thực hiện lấy theo phiên đăng nhập, không theo nội dung gửi lên.
pub(super) async fn ghi_nhat_ky(State(st): State<St>, h: HeaderMap, b: Bytes) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    let v = tach(&b)?;
    let c = st.db.lock().unwrap();
    st.ghi_nhat_ky(&c, &u.ten, &u.ho_ten, v["hanhDong"].as_str().unwrap_or(""), v["chiTiet"].as_str().unwrap_or("")).map_err(loi_db)?;
    let d: String = c.query_row("SELECT noi_dung FROM nhat_ky ORDER BY stt DESC LIMIT 1", [], |r| r.get(0)).map_err(loi_db)?;
    Ok(Json(serde_json::from_str(&d).unwrap_or(Value::Null)))
}

pub(super) async fn doc_cai_dat(State(st): State<St>, h: HeaderMap, Path(khoa): Path<String>) -> Kq<Json<Value>> {
    xac_thuc(&st, &h)?;
    let c = st.db.lock().unwrap();
    let r: Option<String> = c.query_row("SELECT noi_dung FROM cai_dat WHERE khoa = ?1", [&khoa], |r| r.get(0)).optional().map_err(loi_db)?;
    Ok(Json(r.and_then(|s| serde_json::from_str(&s).ok()).unwrap_or(Value::Null)))
}

pub(super) async fn luu_cai_dat(State(st): State<St>, h: HeaderMap, Path(khoa): Path<String>, b: Bytes) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    can(&st, &u, "CAI_DAT")?;
    let v = tach(&b)?;
    let c = st.db.lock().unwrap();
    if khoa == "goiChinhSach" {
        // P2-1: nạp gói chính sách chỉ quản trị (quyết định cách tính của mọi dự án dùng gói)
        can(&st, &u, "NAP_CHINH_SACH")?;
        // 1.0.18 (B1b): gói có chữ ký thì kiểm lại chữ ký, đối chiếu nội dung đã ký (gói chưa ký: máy trạm đã cảnh báo)
        let cu: Option<Value> = c.query_row("SELECT noi_dung FROM cai_dat WHERE khoa = ?1", [&khoa], |r| r.get::<_, String>(0)).optional().map_err(loi_db)?.and_then(|s| serde_json::from_str(&s).ok());
        crate::giay_phep::kiem_ds_goi(&v, cu.as_ref(), crate::giay_phep::KHOA_X, crate::giay_phep::KHOA_Y).map_err(|e| loi(StatusCode::BAD_REQUEST, e))?;
    }
    if khoa == "giuLichSu" {
        // thời hạn giữ lịch sử quyết định dữ liệu bị xóa vĩnh viễn: chỉ quản trị
        can(&st, &u, "KHOI_PHUC_BAN_GHI")?;
        if !v["soNam"].as_i64().is_some_and(|n| (0..=100).contains(&n)) {
            return Err(loi(StatusCode::BAD_REQUEST, "Số năm giữ lịch sử phải từ 0 (không thời hạn) đến 100"));
        }
    }
    c.execute("INSERT OR REPLACE INTO cai_dat(khoa, noi_dung) VALUES (?1, ?2)", params![khoa, v.to_string()]).map_err(loi_db)?;
    MayChu::ghi_thay_doi(&c, "caiDat", &khoa, "", &u.ten).map_err(loi_db)?;
    if khoa == "giuLichSu" {
        let n = don_lich_su(&c).map_err(loi_db)?;
        st.ghi_nhat_ky(&c, &u.ten, &u.ho_ten, "Đặt thời hạn giữ lịch sử bản ghi", &format!("{} năm; đã xóa {n} bản cũ hơn thời hạn", v["soNam"])).map_err(loi_db)?;
        return Ok(Json(json!({ "daXoa": n })));
    }
    Ok(Json(json!({})))
}

/// 1.2.0 (C1): sổ văn bản đi của đơn vị — ghi số đã cấp. Kiểm trùng (ký hiệu, năm, số) và ghi trong cùng khóa CSDL nên hai máy trạm
/// cấp cùng lúc không bị ghi đè; số trùng vẫn ghi (văn bản đã tạo) nhưng trả danh sách trùng để máy trạm cảnh báo.
pub(super) async fn cap_so(State(st): State<St>, h: HeaderMap, b: Bytes) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    can(&st, &u, "SUA_HO_SO")?;
    let v = tach(&b)?;
    let moi = v["ds"].as_array().cloned().ok_or_else(|| loi(StatusCode::BAD_REQUEST, "Thiếu danh sách văn bản"))?;
    if moi.len() > 5000 {
        return Err(loi(StatusCode::BAD_REQUEST, "Quá nhiều văn bản trong một lần ghi"));
    }
    let c = st.db.lock().unwrap();
    let mut so: Value = c
        .query_row("SELECT noi_dung FROM cai_dat WHERE khoa = 'soVanBanDi'", [], |r| r.get::<_, String>(0))
        .optional()
        .map_err(loi_db)?
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_else(|| json!({ "ds": [] }));
    if !so["ds"].is_array() {
        so = json!({ "ds": [] });
    }
    let khoa = |x: &Value| -> Option<String> {
        let n = x["so"].as_i64()?;
        Some(format!("{}|{}|{n}", x["kyHieu"].as_str().unwrap_or(""), x["ngay"].as_str().unwrap_or("").get(0..4).unwrap_or("")))
    };
    let mut trung = vec![];
    let mut da_ghi = vec![];
    let ds = so["ds"].as_array_mut().unwrap();
    for mut x in moi {
        if !x.is_object() || !x["soDayDu"].is_string() {
            return Err(loi(StatusCode::BAD_REQUEST, "Văn bản thiếu số"));
        }
        if let Some(k) = khoa(&x) {
            if let Some(y) = ds.iter().find(|y| khoa(y).as_deref() == Some(k.as_str())) {
                trung.push(json!({ "soDayDu": x["soDayDu"], "daCap": y }));
            }
        }
        x["nguoi"] = json!(u.ten);
        x["luc"] = json!(bay_gio());
        ds.push(x.clone());
        da_ghi.push(x);
    }
    c.execute("INSERT OR REPLACE INTO cai_dat(khoa, noi_dung) VALUES ('soVanBanDi', ?1)", params![so.to_string()]).map_err(loi_db)?;
    MayChu::ghi_thay_doi(&c, "caiDat", "soVanBanDi", "", &u.ten).map_err(loi_db)?;
    Ok(Json(json!({ "ds": da_ghi, "trung": trung })))
}

pub(super) async fn xoa_tat_ca(State(st): State<St>, h: HeaderMap) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    can(&st, &u, "KHOI_PHUC")?;
    let c = st.db.lock().unwrap();
    c.execute(
        "INSERT INTO lich_su(loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi, luu_luc, luu_boi, ly_do)
         SELECT loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi, ?1, ?2, 'Khôi phục kiểu thay thế toàn bộ' FROM ban_ghi",
        params![bay_gio(), u.ten],
    )
    .map_err(loi_db)?;
    c.execute_batch("DELETE FROM ban_ghi; DELETE FROM tep;").map_err(loi_db)?;
    MayChu::ghi_thay_doi(&c, "tatCa", "", "", &u.ten).map_err(loi_db)?;
    Ok(Json(json!({})))
}

#[derive(serde::Deserialize)]
pub(super) struct Sau {
    sau: Option<i64>,
}

/// Danh sách thay đổi sau số thứ tự `sau` — máy trạm hỏi định kỳ để cập nhật.
pub(super) async fn thay_doi(State(st): State<St>, h: HeaderMap, Query(s): Query<Sau>) -> Kq<Json<Value>> {
    xac_thuc(&st, &h)?;
    let c = st.db.lock().unwrap();
    let cuoi: i64 = c.query_row("SELECT COALESCE(MAX(seq), 0) FROM thay_doi", [], |r| r.get(0)).map_err(loi_db)?;
    let sau = s.sau.unwrap_or(cuoi);
    let mut q = c.prepare("SELECT seq, loai, id, du_an_id, boi, luc FROM thay_doi WHERE seq > ?1 ORDER BY seq LIMIT 500").map_err(loi_db)?;
    let ds: Vec<Value> = q
        .query_map([sau], |r| {
            Ok(json!({ "seq": r.get::<_, i64>(0)?, "loai": r.get::<_, String>(1)?, "id": r.get::<_, String>(2)?, "duAnId": r.get::<_, Option<String>>(3)?, "boi": r.get::<_, String>(4)?, "luc": r.get::<_, String>(5)? }))
        })
        .map_err(loi_db)?
        .filter_map(|x| x.ok())
        .collect();
    Ok(Json(json!({ "seq": cuoi, "ds": ds })))
}

/// Đọc lại một số bản ghi theo danh sách (P1-2: máy trạm chỉ tải bản ghi vừa đổi). Bản ghi không còn → duLieu null.
pub(super) async fn doc_nhieu(State(st): State<St>, h: HeaderMap, b: Bytes) -> Kq<Json<Value>> {
    xac_thuc(&st, &h)?;
    let v = tach(&b)?;
    let c = st.db.lock().unwrap();
    let mut out = vec![];
    for x in v["ds"].as_array().into_iter().flatten().take(5000) {
        let (loai, id) = (x["loai"].as_str().unwrap_or(""), x["id"].as_str().unwrap_or(""));
        let r: Option<(String, i64)> = c
            .query_row("SELECT noi_dung, phien_ban FROM ban_ghi WHERE loai = ?1 AND id = ?2", params![loai, id], |r| Ok((r.get(0)?, r.get(1)?)))
            .optional()
            .map_err(loi_db)?;
        out.push(match r {
            Some((nd, pb)) => json!({ "loai": loai, "id": id, "duLieu": serde_json::from_str::<Value>(&nd).unwrap_or(Value::Null), "phienBan": pb }),
            None => json!({ "loai": loai, "id": id, "duLieu": null, "phienBan": null }),
        });
    }
    Ok(Json(Value::Array(out)))
}

#[derive(serde::Deserialize)]
pub(super) struct LocLoai {
    loai: String,
    #[serde(rename = "duAn")]
    du_an: Option<String>,
}

/// Danh sách bản ghi con (tiến độ "td", chi trả "ct") theo dự án (P2-7).
pub(super) async fn ds_ban_ghi_con(State(st): State<St>, h: HeaderMap, Query(l): Query<LocLoai>) -> Kq<Json<Value>> {
    xac_thuc(&st, &h)?;
    if !matches!(l.loai.as_str(), "td" | "ct" | "pa") {
        return Err(loi(StatusCode::BAD_REQUEST, "Loại bản ghi không hợp lệ"));
    }
    Ok(Json(doc_ban_ghi(&st.db.lock().unwrap(), &l.loai, l.du_an.as_deref())?))
}

pub(super) async fn api_ds_pa(State(st): State<St>, h: HeaderMap, Query(l): Query<LocDuAn>) -> Kq<Json<Value>> {
    xac_thuc(&st, &h)?;
    Ok(Json(doc_ban_ghi(&st.db.lock().unwrap(), "pa", l.du_an.as_deref())?))
}

#[derive(serde::Deserialize)]
pub(super) struct LocLichSu {
    loai: Option<String>,
    id: Option<String>,
    #[serde(rename = "duAn")]
    du_an: Option<String>,
}

pub(super) fn dong_lich_su(r: &rusqlite::Row) -> rusqlite::Result<Value> {
    Ok(json!({
        "stt": r.get::<_, i64>(0)?, "loai": r.get::<_, String>(1)?, "id": r.get::<_, String>(2)?, "duAnId": r.get::<_, Option<String>>(3)?,
        "phienBan": r.get::<_, Option<i64>>(4)?, "duLieu": serde_json::from_str::<Value>(&r.get::<_, String>(5)?).unwrap_or(Value::Null),
        "suaLuc": r.get::<_, Option<String>>(6)?, "suaBoi": r.get::<_, Option<String>>(7)?, "luuLuc": r.get::<_, String>(8)?,
        "luuBoi": r.get::<_, Option<String>>(9)?, "lyDo": r.get::<_, Option<String>>(10)?
    }))
}
pub(super) const COT_LICH_SU: &str = "stt, loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi, luu_luc, luu_boi, ly_do";

/// Các bản cũ của một bản ghi, mới nhất trước (P1-5).
pub(super) async fn lich_su(State(st): State<St>, h: HeaderMap, Query(l): Query<LocLichSu>) -> Kq<Json<Value>> {
    xac_thuc(&st, &h)?;
    let c = st.db.lock().unwrap();
    let mut q = c.prepare(&format!("SELECT {COT_LICH_SU} FROM lich_su WHERE loai = ?1 AND id = ?2 ORDER BY stt DESC LIMIT 500")).map_err(loi_db)?;
    let ds: Vec<Value> = q.query_map(params![l.loai.unwrap_or_default(), l.id.unwrap_or_default()], dong_lich_su).map_err(loi_db)?.filter_map(|x| x.ok()).collect();
    Ok(Json(json!({ "ds": ds, "soNamGiu": so_nam_giu(&c) })))
}

/// 0.9.27: toàn bộ lịch sử (hoặc của một dự án) để đưa vào tệp sao lưu — quyền sao lưu.
pub(super) async fn xuat_lich_su(State(st): State<St>, h: HeaderMap, Query(l): Query<LocLichSu>) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    can(&st, &u, "SAO_LUU")?;
    let c = st.db.lock().unwrap();
    let ds: Vec<Value> = match l.du_an {
        Some(da) => {
            let mut q = c.prepare(&format!("SELECT {COT_LICH_SU} FROM lich_su WHERE du_an_id = ?1 ORDER BY stt")).map_err(loi_db)?;
            let r = q.query_map([da], dong_lich_su).map_err(loi_db)?.filter_map(|x| x.ok()).collect();
            r
        }
        None => {
            let mut q = c.prepare(&format!("SELECT {COT_LICH_SU} FROM lich_su ORDER BY stt")).map_err(loi_db)?;
            let r = q.query_map([], dong_lich_su).map_err(loi_db)?.filter_map(|x| x.ok()).collect();
            r
        }
    };
    Ok(Json(Value::Array(ds)))
}

/// 0.9.27: nạp lịch sử từ tệp sao lưu (quyền khôi phục) — bỏ qua bản đã có (cùng loại, mã, phiên bản, thời điểm, lý do, nội dung);
/// số thứ tự mới theo máy này. Không đổi dữ liệu hiện hành.
pub(super) async fn nap_lich_su(State(st): State<St>, h: HeaderMap, b: Bytes) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    can(&st, &u, "KHOI_PHUC")?;
    let v = tach(&b)?;
    let ds = v["ds"].as_array().ok_or_else(|| loi(StatusCode::BAD_REQUEST, "Thiếu danh sách lịch sử"))?;
    let mut c = st.db.lock().unwrap();
    let tx = c.transaction().map_err(loi_db)?;
    let mut them = 0;
    for x in ds {
        let (Some(loai), Some(id), Some(luu_luc)) = (x["loai"].as_str(), x["id"].as_str(), x["luuLuc"].as_str()) else {
            return Err(loi(StatusCode::BAD_REQUEST, "Bản lịch sử thiếu loại, mã hoặc thời điểm"));
        };
        if !matches!(loai, "ho" | "duAn" | "pa" | "td" | "ct") || !x["duLieu"].is_object() {
            return Err(loi(StatusCode::BAD_REQUEST, format!("Bản lịch sử không hợp lệ: {loai} {id}")));
        }
        let (pb, ly_do) = (x["phienBan"].as_i64(), x["lyDo"].as_str());
        let co = {
            let mut q = tx.prepare("SELECT noi_dung FROM lich_su WHERE loai = ?1 AND id = ?2 AND phien_ban IS ?3 AND luu_luc = ?4 AND ly_do IS ?5").map_err(loi_db)?;
            let ds: Vec<String> = q.query_map(params![loai, id, pb, luu_luc, ly_do], |r| r.get(0)).map_err(loi_db)?.filter_map(|r| r.ok()).collect();
            ds.iter().any(|nd| serde_json::from_str::<Value>(nd).ok().as_ref() == Some(&x["duLieu"]))
        };
        if co {
            continue;
        }
        tx.execute(
            "INSERT INTO lich_su(loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi, luu_luc, luu_boi, ly_do) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            params![loai, id, x["duAnId"].as_str(), pb, x["duLieu"].to_string(), x["suaLuc"].as_str(), x["suaBoi"].as_str(), luu_luc, x["luuBoi"].as_str(), ly_do],
        )
        .map_err(loi_db)?;
        them += 1;
    }
    if them > 0 {
        st.ghi_nhat_ky(&tx, &u.ten, &u.ho_ten, "Nạp lịch sử thay đổi từ bản sao lưu", &format!("{them} bản")).map_err(loi_db)?;
    }
    tx.commit().map_err(loi_db)?;
    Ok(Json(json!({ "them": them })))
}

/// Hồ sơ đã xóa hẳn (còn trong lịch sử) của một dự án — bản cuối trước khi xóa.
pub(super) async fn lich_su_da_xoa(State(st): State<St>, h: HeaderMap, Query(l): Query<LocLichSu>) -> Kq<Json<Value>> {
    xac_thuc(&st, &h)?;
    let c = st.db.lock().unwrap();
    let mut q = c
        .prepare(&format!(
            "SELECT {COT_LICH_SU} FROM lich_su ls WHERE loai = 'ho' AND du_an_id = ?1 AND ly_do = 'Xóa hẳn'
             AND stt = (SELECT MAX(stt) FROM lich_su x WHERE x.loai = 'ho' AND x.id = ls.id)
             AND NOT EXISTS (SELECT 1 FROM ban_ghi b WHERE b.loai = 'ho' AND b.id = ls.id) ORDER BY stt DESC LIMIT 500"
        ))
        .map_err(loi_db)?;
    let ds: Vec<Value> = q.query_map([l.du_an.unwrap_or_default()], dong_lich_su).map_err(loi_db)?.filter_map(|x| x.ok()).collect();
    Ok(Json(Value::Array(ds)))
}

/// Khôi phục một hồ sơ về bản trong lịch sử (P1-5) — chỉ Quản trị (KHOI_PHUC_BAN_GHI), bắt buộc lý do. Bản hiện có
/// được lưu vào lịch sử trước; ghi nhật ký hồ sơ và nhật ký hệ thống.
pub(super) async fn khoi_phuc_ban_ghi(State(st): State<St>, h: HeaderMap, b: Bytes) -> Kq<Json<Value>> {
    let u = xac_thuc(&st, &h)?;
    can(&st, &u, "KHOI_PHUC_BAN_GHI")?;
    let v = tach(&b)?;
    let ly_do = v["lyDo"].as_str().unwrap_or("").trim().to_string();
    if ly_do.is_empty() {
        return Err(loi(StatusCode::BAD_REQUEST, "Khôi phục cần ghi lý do"));
    }
    let stt = v["stt"].as_i64().ok_or_else(|| loi(StatusCode::BAD_REQUEST, "Thiếu số thứ tự bản lịch sử"))?;
    let mut c = st.db.lock().unwrap();
    let ls = c
        .query_row(&format!("SELECT {COT_LICH_SU} FROM lich_su WHERE stt = ?1"), [stt], dong_lich_su)
        .optional()
        .map_err(loi_db)?
        .ok_or_else(|| loi(StatusCode::NOT_FOUND, "Không còn bản lịch sử này"))?;
    let id = ls["id"].as_str().unwrap_or("").to_string();
    match ls["loai"].as_str().unwrap_or("") {
        "ho" => {}
        l @ ("td" | "ct" | "duAn") => return khoi_phuc_phan(&st, &u, &mut c, l, &id, &ls, &ly_do).map(Json),
        _ => return Err(loi(StatusCode::BAD_REQUEST, "Chỉ khôi phục được hồ sơ (phần chính, tiến độ, chi trả) và thông tin dự án")),
    }
    // bản trước 0.7.0 còn tiến độ, chi trả nhúng: chỉ khôi phục phần hồ sơ chính (tiến độ, chi trả có lịch sử riêng)
    let (mut moi, _, _) = tach_ho(ls["duLieu"].clone());
    let du_an_id = moi["duAnId"].as_str().unwrap_or("").to_string();
    if doc_json(&c, "duAn", &du_an_id)?.is_none() {
        return Err(loi(StatusCode::CONFLICT, "Dự án của hồ sơ không còn — không khôi phục được"));
    }
    kiem_luoc_do("ho", None, &moi, false).map_err(|e| loi(StatusCode::BAD_REQUEST, e))?;
    let ma = moi["ma"].as_str().unwrap_or("").trim().to_uppercase();
    {
        let mut q = c.prepare("SELECT noi_dung FROM ban_ghi WHERE loai = 'ho' AND du_an_id = ?1 AND id <> ?2").map_err(loi_db)?;
        let trung = q
            .query_map(params![du_an_id, id], |r| r.get::<_, String>(0))
            .map_err(loi_db)?
            .filter_map(|x| x.ok().and_then(|s| serde_json::from_str::<Value>(&s).ok()))
            .find(|x| !ma.is_empty() && x["ma"].as_str().unwrap_or("").trim().to_uppercase() == ma);
        if let Some(x) = trung {
            return Err(loi(StatusCode::CONFLICT, format!("Mã hồ sơ {ma} đang dùng cho \"{}\" — đổi mã hồ sơ đó trước khi khôi phục", x["ten"].as_str().unwrap_or(""))));
        }
    }
    let luc = bay_gio();
    let mo_ta = format!("Quản trị khôi phục về phiên bản {} (lưu lúc {}): {ly_do}", ls["phienBan"], ls["suaLuc"].as_str().unwrap_or(""));
    if let Some(nk) = moi["nhatKy"].as_array_mut() {
        nk.push(json!({ "luc": luc, "nguoi": format!("{} ({})", u.ho_ten, u.ten), "noiDung": mo_ta }));
    }
    let tx = c.transaction().map_err(loi_db)?;
    let pb_cu: Option<i64> = tx.query_row("SELECT phien_ban FROM ban_ghi WHERE loai = 'ho' AND id = ?1", [&id], |r| r.get(0)).optional().map_err(loi_db)?;
    if pb_cu.is_some() {
        luu_lich_su(&tx, "ho", &id, &format!("Trước khi khôi phục về phiên bản {}", ls["phienBan"]), &u.ten)?;
    }
    let pb = pb_cu.unwrap_or(0) + 1;
    tx.execute(
        "INSERT OR REPLACE INTO ban_ghi(loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi) VALUES ('ho', ?1, ?2, ?3, ?4, ?5, ?6)",
        params![id, du_an_id, pb, moi.to_string(), luc, u.ten],
    )
    .map_err(loi_db)?;
    MayChu::ghi_thay_doi(&tx, "ho", &id, &du_an_id, &u.ten).map_err(loi_db)?;
    if pb_cu.is_none() {
        // hồ sơ đã xóa hẳn: khôi phục cả tiến độ, chi trả từ bản lưu lúc xóa (nếu có)
        for l in ["td", "ct"] {
            let r: Option<(String, Option<i64>)> = tx
                .query_row("SELECT noi_dung, phien_ban FROM lich_su WHERE loai = ?1 AND id = ?2 AND ly_do = 'Xóa hẳn' ORDER BY stt DESC LIMIT 1", params![l, id], |r| Ok((r.get(0)?, r.get(1)?)))
                .optional()
                .map_err(loi_db)?;
            if let Some((nd, pb)) = r {
                tx.execute(
                    "INSERT OR REPLACE INTO ban_ghi(loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                    params![l, id, du_an_id, pb.unwrap_or(0) + 1, nd, luc, u.ten],
                )
                .map_err(loi_db)?;
                MayChu::ghi_thay_doi(&tx, l, &id, &du_an_id, &u.ten).map_err(loi_db)?;
            }
        }
    }
    st.ghi_nhat_ky(&tx, &u.ten, &u.ho_ten, "Khôi phục hồ sơ về phiên bản cũ", &format!("{} · {} — {mo_ta}", moi["ma"].as_str().unwrap_or(""), moi["ten"].as_str().unwrap_or(""))).map_err(loi_db)?;
    tx.commit().map_err(loi_db)?;
    Ok(Json(json!({ "loai": "ho", "id": id, "duLieu": moi, "phienBan": pb })))
}

/// 0.9.27: khôi phục tiến độ ("td"), chi trả ("ct") của hồ sơ hoặc thông tin dự án ("duAn") về bản trong lịch sử.
/// Quản trị, bắt buộc lý do; bản đang có vào lịch sử trước. Bản ghi phải còn (hồ sơ, dự án đã xóa hẳn khôi phục ở Thùng rác).
/// Dự án: giữ nguyên dấu thùng rác hiện tại; phương án là bản ghi riêng ("pa") nên không bị đổi (bản cũ còn nhúng thì bỏ).
/// Như khôi phục hồ sơ, giữ nguyên người gửi/duyệt bước đã ghi trong bản cũ (không chạy lại quy tắc gửi – duyệt).
pub(super) fn khoi_phuc_phan(st: &MayChu, u: &NguoiGoi, c: &mut Connection, loai: &str, id: &str, ls: &Value, ly_do: &str) -> Kq<Value> {
    let mut moi = ls["duLieu"].clone();
    let hien = doc_json(c, loai, id)?;
    let du_an_id = if loai == "duAn" { id.to_string() } else { moi["duAnId"].as_str().unwrap_or("").to_string() };
    let ho = if loai == "duAn" { None } else { doc_json(c, "ho", id)? };
    if loai == "duAn" && hien.is_none() {
        return Err(loi(StatusCode::CONFLICT, "Dự án không còn — không khôi phục được"));
    }
    if loai != "duAn" && ho.is_none() {
        return Err(loi(StatusCode::CONFLICT, "Hồ sơ không còn — khôi phục hồ sơ ở Thùng rác trước"));
    }
    if let Some(o) = moi.as_object_mut() {
        if loai == "duAn" {
            o.remove("phuongAn");
            match hien.as_ref().and_then(|h| h.get("daXoa")).filter(|x| !x.is_null()) {
                Some(x) => o.insert("daXoa".into(), x.clone()),
                None => o.remove("daXoa"),
            };
        }
    }
    kiem_luoc_do(loai, None, &moi, false).map_err(|e| loi(StatusCode::BAD_REQUEST, e))?;
    if loai == "duAn" {
        kiem_tra_quy_tdc(&moi)?;
    }
    let luc = bay_gio();
    let ten_phan = match loai { "td" => "tiến độ", "ct" => "chi trả", _ => "thông tin dự án" };
    let mo_ta = format!("Quản trị khôi phục {ten_phan} về phiên bản {} (lưu lúc {}): {ly_do}", ls["phienBan"], ls["suaLuc"].as_str().unwrap_or(""));
    if loai != "duAn" {
        if moi.get("nhatKy").is_none_or(|x| !x.is_array()) {
            moi["nhatKy"] = json!([]);
        }
        if let Some(nk) = moi["nhatKy"].as_array_mut() {
            nk.push(json!({ "luc": luc, "nguoi": format!("{} ({})", u.ho_ten, u.ten), "noiDung": mo_ta }));
        }
    }
    let tx = c.transaction().map_err(loi_db)?;
    let pb_cu: Option<i64> = tx.query_row("SELECT phien_ban FROM ban_ghi WHERE loai = ?1 AND id = ?2", params![loai, id], |r| r.get(0)).optional().map_err(loi_db)?;
    if pb_cu.is_some() {
        luu_lich_su(&tx, loai, id, &format!("Trước khi khôi phục về phiên bản {}", ls["phienBan"]), &u.ten)?;
    }
    let pb = pb_cu.unwrap_or(0) + 1;
    tx.execute(
        "INSERT OR REPLACE INTO ban_ghi(loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
        params![loai, id, du_an_id, pb, moi.to_string(), luc, u.ten],
    )
    .map_err(loi_db)?;
    MayChu::ghi_thay_doi(&tx, loai, id, &du_an_id, &u.ten).map_err(loi_db)?;
    let doi_tuong = match (&ho, &hien) {
        (Some(h), _) => format!("{} · {}", h["ma"].as_str().unwrap_or(""), h["ten"].as_str().unwrap_or("")),
        (None, Some(d)) => d["ten"].as_str().unwrap_or("").to_string(),
        _ => String::new(),
    };
    st.ghi_nhat_ky(&tx, &u.ten, &u.ho_ten, &format!("Khôi phục {ten_phan} về phiên bản cũ"), &format!("{doi_tuong} — {mo_ta}")).map_err(loi_db)?;
    tx.commit().map_err(loi_db)?;
    Ok(json!({ "loai": loai, "id": id, "duLieu": moi, "phienBan": pb }))
}
