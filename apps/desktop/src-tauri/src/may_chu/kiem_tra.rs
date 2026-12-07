//! Máy chủ mạng nội bộ — kiểm tra cấu trúc bản ghi, quyền, bước quy trình (tách từ may_chu.rs, không đổi xử lý).
use super::*;

// ---------------- Kiểm tra cấu trúc bản ghi (P1-8) ----------------

pub(super) fn la_so_may(s: &str) -> bool {
    let s = s.strip_prefix('-').unwrap_or(s);
    let (a, b) = s.split_once('.').unwrap_or((s, "0"));
    !a.is_empty() && !b.is_empty() && a.bytes().all(|x| x.is_ascii_digit()) && b.bytes().all(|x| x.is_ascii_digit())
}

/// Các ô số của bản ghi (đường dẫn, giá trị) — đồng bộ với truongSoHo / truongSoDuAn (src/so.ts).
pub(super) fn o_so(loai: &str, v: &Value) -> Vec<(String, Value)> {
    let mut out = vec![];
    let mut them = |duong: String, x: &Value| {
        if !x.is_null() {
            out.push((duong, x.clone()));
        }
    };
    if loai == "duAn" {
        them("giaGao.dongKg".into(), &v["giaGao"]["dongKg"]);
        them("hanMucNN.m2".into(), &v["hanMucNN"]["m2"]);
        for k in ["hangNam", "lauNam", "rung"] {
            them(format!("hanMucNNLoai.{k}"), &v["hanMucNNLoai"][k]);
        }
        them("hanMucDatO.congNhan".into(), &v["hanMucDatO"]["congNhan"]);
        them("hanMucDatO.giao".into(), &v["hanMucDatO"]["giao"]);
        them("heSoGiaDat.heSo".into(), &v["heSoGiaDat"]["heSo"]);
        return out;
    }
    for (i, t) in v["thua"].as_array().into_iter().flatten().enumerate() {
        for k in ["dienTich", "dienTichThuHoi"] {
            them(format!("thua[{i}].{k}"), &t[k]);
        }
        them(format!("thua[{i}].gia.giaNghinDong"), &t["gia"]["giaNghinDong"]);
        for (j, l) in t["phanLop"]["lop"].as_array().into_iter().flatten().enumerate() {
            them(format!("thua[{i}].phanLop.lop[{j}].dienTich"), &l["dienTich"]);
            them(format!("thua[{i}].phanLop.lop[{j}].giaTuyChinh"), &l["giaTuyChinh"]);
        }
        them(format!("thua[{i}].gcn.dienTich"), &t["gcn"]["dienTich"]);
        them(format!("thua[{i}].gcn.dtThuHoiCoGcn"), &t["gcn"]["dtThuHoiCoGcn"]);
        them(format!("thua[{i}].cayXen.dienTichTru"), &t["cayXen"]["dienTichTru"]);
        them(format!("thua[{i}].chenhLech.giaHienTrang"), &t["chenhLech"]["giaHienTrang"]);
        them(format!("thua[{i}].chenhLech.hanMuc"), &t["chenhLech"]["hanMuc"]);
        for k in ["soTien", "conLaiNam", "thoiHanNam"] {
            them(format!("thua[{i}].chiPhiDauTu.{k}"), &t["chiPhiDauTu"][k]);
        }
        them(format!("thua[{i}].hanhLang.dienTich"), &t["hanhLang"]["dienTich"]);
        let kg = &t["khongGiayTo"];
        for k in ["dtXayDung", "dtSxkd", "hanMuc", "tienSdd"] {
            them(format!("thua[{i}].khongGiayTo.{k}"), &kg[k]);
        }
        them(format!("thua[{i}].khongGiayTo.hoTroK7.soTien"), &kg["hoTroK7"]["soTien"]);
        them(format!("thua[{i}].khongGiayTo.giaSxkd.giaNghinDong"), &kg["giaSxkd"]["giaNghinDong"]);
        them(format!("thua[{i}].khongGiayTo.giaConLai.giaNghinDong"), &kg["giaConLai"]["giaNghinDong"]);
    }
    for (i, ts) in v["taiSan"].as_array().into_iter().flatten().enumerate() {
        for k in ["donGia", "heSo", "T", "T1", "matDoHa", "quangDuongKm", "soTien"] {
            them(format!("taiSan[{i}].{k}"), &ts[k]);
        }
    }
    them("hoTro.onDinh.dienTichNNDangSuDung".into(), &v["hoTro"]["onDinh"]["dienTichNNDangSuDung"]);
    them("hoTro.onDinh.nhanKhau".into(), &v["hoTro"]["onDinh"]["nhanKhau"]);
    let tdc = &v["hoTro"]["taiDinhCu"];
    for k in ["dienTichGiao", "donGia", "tienSddPhaiNop"] {
        them(format!("hoTro.taiDinhCu.{k}"), &tdc[k]);
    }
    for (i, k) in tdc["khoanKhac"].as_array().into_iter().flatten().enumerate() {
        them(format!("hoTro.taiDinhCu.khoanKhac[{i}].soTien"), &k["soTien"]);
    }
    let khac = &v["hoTro"]["khac"];
    for (i, d) in khac["doiTuongCs"].as_array().into_iter().flatten().enumerate() {
        them(format!("hoTro.khac.doiTuongCs[{i}].muc"), &d["muc"]);
    }
    for (i, k) in khac["khoan"].as_array().into_iter().flatten().enumerate() {
        them(format!("hoTro.khac.khoan[{i}].soTien"), &k["soTien"]);
    }
    them("hoTro.khac.onDinhSanXuat.soTien".into(), &khac["onDinhSanXuat"]["soTien"]);
    for k in ["hnDt", "hnDinhMuc", "lnDt", "lnChiPhi"] {
        them(format!("hoTro.khac.onDinhSanXuat.dinhMuc.{k}"), &khac["onDinhSanXuat"]["dinhMuc"][k]);
    }
    for k in ["soThang", "nhanKhau"] {
        them(format!("hoTro.khac.nhaNhaNuoc.{k}"), &khac["nhaNhaNuoc"][k]);
    }
    for k in ["thuNhap", "doanhThu"] {
        them(format!("hoTro.khac.sxkd.{k}"), &khac["sxkd"][k]);
    }
    them("khauTru".into(), &v["khauTru"]);
    out
}

/// 1.0.7 — Trường con của tiến độ (bản đồ mã bước → bước), chi trả, hỗ trợ: đúng kiểu, giá trị liệt kê hợp lệ. Áp dụng cả
/// khi khôi phục từ sao lưu (chỉ kiểm cấu trúc, không kiểm giá trị số). Trường vắng/null được bỏ qua (dữ liệu cũ).
pub(super) fn kiem_tien_do(td: &Value, ten: &str) -> Result<(), String> {
    let Some(o) = td.as_object() else { return Err(format!("Trường \"{ten}\" phải là đối tượng")) };
    for (ma, b) in o {
        let Some(b) = b.as_object() else { return Err(format!("{ten}: bước {ma} phải là đối tượng")) };
        match b.get("trangThai") {
            None | Some(Value::Null) => {}
            Some(Value::String(t)) if matches!(t.as_str(), "CHUA" | "DANG" | "XONG" | "CHO_DUYET" | "KHONG_AP_DUNG") => {}
            Some(x) => return Err(format!("{ten}: bước {ma} có trạng thái không hợp lệ ({x})")),
        }
        for k in ["ngay", "ghiChu", "guiBoi", "duyetBoi", "mocHan", "vuongMac", "vuongMacNgay"] {
            if b.get(k).is_some_and(|x| !x.is_null() && !x.is_string()) {
                return Err(format!("{ten}: bước {ma}, trường \"{k}\" phải là chuỗi"));
            }
        }
        if b.get("rieng").is_some_and(|x| !x.is_null() && !x.is_boolean()) {
            return Err(format!("{ten}: bước {ma}, trường \"rieng\" phải là đúng/sai"));
        }
        match b.get("khongTinh") {
            None | Some(Value::Null) => {}
            Some(Value::Array(ds)) => {
                for (i, k) in ds.iter().enumerate() {
                    if !k.is_object() || !k["tu"].is_string() || !k["lyDo"].is_string() || !(k["den"].is_null() || k["den"].is_string()) {
                        return Err(format!("{ten}: bước {ma}, khoảng không tính thứ {} không đúng cấu trúc", i + 1));
                    }
                }
            }
            Some(_) => return Err(format!("{ten}: bước {ma}, trường \"khongTinh\" phải là danh sách")),
        }
    }
    Ok(())
}

pub(super) fn kiem_chi_tra(ct: &Value) -> Result<(), String> {
    let o = ct.as_object().ok_or("Trường \"chiTra\" phải là đối tượng")?;
    match o.get("dot") {
        None | Some(Value::Null) => {}
        Some(Value::Array(ds)) => {
            for (i, d) in ds.iter().enumerate() {
                let chuoi_hoac_trong = |k: &str| d[k].is_null() || d[k].is_string();
                let dung = d.is_object() && d["id"].is_string() && chuoi_hoac_trong("ngay") && chuoi_hoac_trong("hinhThuc") && chuoi_hoac_trong("chungTu") && (chuoi_hoac_trong("soTien") || d["soTien"].is_number()) && (d["huy"].is_null() || d["huy"].is_object());
                if !dung {
                    return Err(format!("Chi trả: đợt chi thứ {} không đúng cấu trúc", i + 1));
                }
            }
        }
        Some(_) => return Err("Chi trả: trường \"dot\" phải là danh sách".into()),
    }
    if let Some(n) = o.get("nguyenNhanCham").filter(|x| !x.is_null()) {
        if !matches!(n.as_str(), Some("DO_CO_QUAN" | "DO_NGUOI_DAN" | "")) {
            return Err("Chi trả: nguyên nhân chậm không hợp lệ".into());
        }
    }
    Ok(())
}

pub(super) fn kiem_ho_tro(ht: &Value) -> Result<(), String> {
    let o = ht.as_object().ok_or("Trường \"hoTro\" phải là đối tượng")?;
    if o.get("chuyenDoiNghe").is_some_and(|x| !x.is_null() && !x.is_boolean()) {
        return Err("Hỗ trợ: \"chuyenDoiNghe\" phải là đúng/sai".into());
    }
    for k in ["onDinh", "tamCu", "moMa", "taiDinhCu", "khac"] {
        if o.get(k).is_some_and(|x| !x.is_null() && !x.is_object()) {
            return Err(format!("Hỗ trợ: \"{k}\" phải là đối tượng"));
        }
    }
    let tdc = &ht["taiDinhCu"];
    if tdc.is_object() {
        if !matches!(tdc["hinhThuc"].as_str(), Some("DAT_O" | "NHA_O" | "TU_LO" | "TAI_CHO")) {
            return Err("Hỗ trợ tái định cư: hình thức không hợp lệ".into());
        }
        if !(tdc["khoanKhac"].is_null() || tdc["khoanKhac"].is_array()) {
            return Err("Hỗ trợ tái định cư: \"khoanKhac\" phải là danh sách".into());
        }
    }
    let tc = &ht["tamCu"];
    if tc.is_object() && !(tc["soThang"].is_null() || tc["soThang"].is_number()) {
        return Err("Hỗ trợ tạm cư: số tháng phải là số".into());
    }
    let khac = &ht["khac"];
    for k in ["doiTuongCs", "khoan"] {
        if khac.is_object() && !(khac[k].is_null() || khac[k].is_array()) {
            return Err(format!("Hỗ trợ khác: \"{k}\" phải là danh sách"));
        }
    }
    Ok(())
}

/// Kiểm tra cấu trúc trước khi ghi: kiểu dữ liệu, trường bắt buộc, ô số đúng chuẩn máy ("1234.5").
/// Giá trị số sai đã có sẵn trong bản cũ (dữ liệu trước P0-2) không chặn việc lưu thay đổi khác — chỉ chặn giá trị sai mới.
/// `kiem_so` = false (khôi phục từ tệp sao lưu): chỉ kiểm cấu trúc, giữ nguyên giá trị như bản sao lưu.
pub fn kiem_luoc_do(loai: &str, cu: Option<&Value>, v: &Value, kiem_so: bool) -> Result<(), String> {
    let o = v.as_object().ok_or("Bản ghi phải là đối tượng")?;
    let chuoi = |k: &str, bat_buoc: bool| -> Result<(), String> {
        match o.get(k) {
            Some(Value::String(s)) if bat_buoc && s.trim().is_empty() => Err(format!("Trường \"{k}\" không được để trống")),
            Some(Value::String(_)) => Ok(()),
            None | Some(Value::Null) if !bat_buoc => Ok(()),
            _ => Err(format!("Trường \"{k}\" phải là chuỗi")),
        }
    };
    let mang = |k: &str| -> Result<(), String> { if o.get(k).is_some_and(|x| x.is_array()) { Ok(()) } else { Err(format!("Trường \"{k}\" phải là danh sách")) } };
    let doi_tuong = |k: &str| -> Result<(), String> { if o.get(k).is_some_and(|x| x.is_object()) { Ok(()) } else { Err(format!("Trường \"{k}\" phải là đối tượng")) } };
    chuoi("id", true)?;
    match loai {
        "ho" => {
            chuoi("duAnId", true)?;
            chuoi("ma", false)?;
            chuoi("ten", false)?;
            if !matches!(o.get("loai").and_then(|x| x.as_str()), Some("HO_GIA_DINH" | "CA_NHAN" | "TO_CHUC")) {
                return Err("Loại đối tượng không hợp lệ".into());
            }
            for k in ["nhanKhau", "thua", "taiSan", "nhatKy"] {
                mang(k)?;
            }
            doi_tuong("hoTro")?;
            kiem_ho_tro(&v["hoTro"])?;
            if o.get("tienDo").is_some_and(|x| !x.is_null()) || o.get("chiTra").is_some_and(|x| !x.is_null()) {
                return Err("Bản ghi hồ sơ không chứa tiến độ, chi trả (từ phiên bản 0.7.0 là bản ghi con riêng) — cập nhật phần mềm trên máy này".into());
            }
            for (i, t) in v["thua"].as_array().into_iter().flatten().enumerate() {
                if !t.is_object() || !t["id"].is_string() {
                    return Err(format!("Thửa thứ {} không đúng cấu trúc", i + 1));
                }
            }
            for (i, t) in v["taiSan"].as_array().into_iter().flatten().enumerate() {
                if !t.is_object() || !t["id"].is_string() || !matches!(t["loai"].as_str(), Some("NHA_CT" | "CAY" | "VAT_NUOI" | "KHAC" | "SUA_CHUA")) {
                    return Err(format!("Tài sản thứ {} không đúng cấu trúc", i + 1));
                }
            }
        }
        "duAn" => {
            chuoi("ten", false)?;
            // 1.0.20 (D2): đánh dấu dự án tập huấn chỉ đặt khi tạo — không đổi về sau (tránh lách thùng rác khi xóa)
            if let Some(cu) = cu {
                if cu["tapHuan"] == json!(true) || v["tapHuan"] == json!(true) {
                    if (cu["tapHuan"] == json!(true)) != (v["tapHuan"] == json!(true)) {
                        return Err("Không đổi được đánh dấu \"dự án tập huấn\" của dự án đã có".into());
                    }
                }
            }
            if o.get("tienDoChung").is_some_and(|x| !x.is_null()) {
                kiem_tien_do(&v["tienDoChung"], "Tiến độ chung")?;
            }
            for (i, d) in v["dotThuHoi"].as_array().into_iter().flatten().enumerate() {
                if d.get("tienDoChung").is_some_and(|x| !x.is_null()) {
                    kiem_tien_do(&d["tienDoChung"], &format!("Tiến độ chung đợt {}", i + 1))?;
                }
            }
            if o.get("phuongAn").is_some_and(|x| !x.is_null()) {
                return Err("Bản ghi dự án không chứa phương án (từ phiên bản 0.6.0 mỗi bản phương án là một bản ghi riêng) — cập nhật phần mềm trên máy này".into());
            }
        }
        "td" | "ct" => {
            chuoi("duAnId", true)?;
            doi_tuong(if loai == "td" { "tienDo" } else { "chiTra" })?;
            if loai == "td" {
                kiem_tien_do(&v["tienDo"], "Tiến độ")?;
            } else {
                kiem_chi_tra(&v["chiTra"])?;
            }
            if o.get("nhatKy").is_some_and(|x| !x.is_array()) {
                return Err("Trường \"nhatKy\" phải là danh sách".into());
            }
            return Ok(());
        }
        "pa" => {
            chuoi("duAnId", true)?;
            let p = o.get("pa").and_then(|x| x.as_object()).ok_or("Bản phương án thiếu nội dung")?;
            if p.get("id").and_then(|x| x.as_str()) != o.get("id").and_then(|x| x.as_str()) {
                return Err("Mã bản phương án không khớp".into());
            }
            if !matches!(p.get("trangThai").and_then(|x| x.as_str()), Some("DA_CHOT" | "DA_PHE_DUYET" | "DA_HUY")) {
                return Err("Trạng thái bản phương án không hợp lệ".into());
            }
            return Ok(());
        }
        _ => return Err("Loại bản ghi không hợp lệ".into()),
    }
    if !kiem_so {
        return Ok(());
    }
    let cu_so: Vec<(String, Value)> = cu.map(|c| o_so(loai, c)).unwrap_or_default();
    for (duong, x) in o_so(loai, v) {
        let dung = match &x {
            Value::String(s) => s.trim().is_empty() || la_so_may(s.trim()),
            Value::Number(_) => true,
            _ => false,
        };
        if !dung && !cu_so.iter().any(|(d, y)| d == &duong && y == &x) {
            return Err(format!("Ô số \"{duong}\" = {x} không đúng định dạng số (chuẩn máy: 1234.5)"));
        }
    }
    Ok(())
}

/// Người dùng của phiên (đọc lại từ CSDL mỗi yêu cầu: tài khoản bị khóa / đổi vai trò có hiệu lực ngay).
#[derive(Clone, Debug)]
pub struct NguoiGoi {
    pub ten: String,
    pub ho_ten: String,
    pub vai_tro: String,
}

pub(super) fn xac_thuc(st: &MayChu, h: &HeaderMap) -> Kq<NguoiGoi> {
    let token = h
        .get("authorization")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "))
        .ok_or_else(|| loi(StatusCode::UNAUTHORIZED, "Chưa đăng nhập"))?;
    let ten = {
        let mut p = st.phien.lock().unwrap();
        let Some((ten, cuoi)) = p.get_mut(token) else {
            return Err(loi(StatusCode::UNAUTHORIZED, "Phiên đăng nhập đã hết — đăng nhập lại"));
        };
        if cuoi.elapsed() > HET_PHIEN {
            p.remove(token);
            return Err(loi(StatusCode::UNAUTHORIZED, "Phiên đăng nhập đã hết — đăng nhập lại"));
        }
        *cuoi = Instant::now();
        ten.clone()
    };
    let c = st.db.lock().unwrap();
    let u: Option<String> = c.query_row("SELECT noi_dung FROM nguoi_dung WHERE ten = ?1", [&ten], |r| r.get(0)).optional().map_err(loi_db)?;
    let u: Value = u.and_then(|s| serde_json::from_str(&s).ok()).ok_or_else(|| loi(StatusCode::UNAUTHORIZED, "Tài khoản không còn"))?;
    if !u["hoatDong"].as_bool().unwrap_or(false) {
        return Err(loi(StatusCode::FORBIDDEN, "Tài khoản đã bị khóa"));
    }
    Ok(NguoiGoi { ten, ho_ten: u["hoTen"].as_str().unwrap_or("").into(), vai_tro: u["vaiTro"].as_str().unwrap_or("").into() })
}

pub(super) fn can(st: &MayChu, u: &NguoiGoi, q: &str) -> Kq<()> {
    if st.co_quyen(&u.vai_tro, q) {
        Ok(())
    } else {
        Err(loi(StatusCode::FORBIDDEN, format!("Tài khoản \"{}\" không có quyền {q}", u.ten)))
    }
}

// ---------------- Quy tắc nghiệp vụ kiểm tra lại ở máy chủ ----------------

/// Tiến độ hồ sơ (bản ghi "td", P2-7): tách người gửi – người duyệt bước; máy chủ tự ghi tài khoản gửi/duyệt.
pub fn kiem_tra_ho(st: &MayChu, cu: Option<&Value>, moi: &mut Value, u: &NguoiGoi) -> Kq<()> {
    if cu.is_none() && u.vai_tro == "QUAN_TRI" {
        return Ok(()); // quản trị khôi phục / đưa dữ liệu lên: giữ nguyên lịch sử người gửi, người duyệt
    }
    let buoc_cu = cu.map(|c| c["tienDo"].clone()).unwrap_or(json!({}));
    kiem_tra_buoc(st, &buoc_cu, moi.get_mut("tienDo"), u)
}

/// Bước tùy chọn được đánh dấu "Không áp dụng" (đồng bộ với CAC_BUOC.tuyChon ở mo-hinh.ts).
pub(super) const BUOC_TUY_CHON: &[&str] = &["14"];

/// Chuyển trạng thái bước (của hộ hoặc bước chung cấp dự án): gửi duyệt cần GUI_DUYET, xác nhận hoàn thành /
/// mở lại bước đã xong cần DUYET_BUOC, người gửi không tự xác nhận; máy chủ tự ghi người gửi/duyệt.
pub(super) fn kiem_tra_buoc(st: &MayChu, buoc_cu: &Value, moi: Option<&mut Value>, u: &NguoiGoi) -> Kq<()> {
    let Some(td) = moi.and_then(|v| v.as_object_mut()) else {
        return Ok(());
    };
    for (ma, b) in td.iter_mut() {
        let tt = b["trangThai"].as_str().unwrap_or("CHUA").to_string();
        let tt_cu = buoc_cu[ma]["trangThai"].as_str().unwrap_or("CHUA").to_string();
        if tt == tt_cu {
            // giữ nguyên dấu người gửi/duyệt đã có
            for k in ["guiBoi", "duyetBoi"] {
                match buoc_cu[ma].get(k) {
                    Some(v) => b[k] = v.clone(),
                    None => {
                        if let Some(o) = b.as_object_mut() {
                            o.remove(k);
                        }
                    }
                }
            }
            continue;
        }
        if tt == "KHONG_AP_DUNG" {
            // P1-3: chỉ bước tùy chọn (mo-hinh.ts CAC_BUOC.tuyChon), cần quyền xác nhận bước, bắt buộc lý do
            if !BUOC_TUY_CHON.contains(&ma.as_str()) {
                return Err(loi(StatusCode::BAD_REQUEST, format!("Bước {ma} không phải bước tùy chọn — không đánh dấu \"Không áp dụng\"")));
            }
            can(st, u, "DUYET_BUOC").map_err(|_| loi(StatusCode::FORBIDDEN, format!("Bước {ma}: cần quyền xác nhận bước để đánh dấu Không áp dụng")))?;
            if b["ghiChu"].as_str().unwrap_or("").trim().is_empty() {
                return Err(loi(StatusCode::BAD_REQUEST, format!("Bước {ma}: Không áp dụng phải ghi lý do")));
            }
            b["duyetBoi"] = json!(u.ten);
        } else if tt == "XONG" {
            can(st, u, "DUYET_BUOC").map_err(|_| loi(StatusCode::FORBIDDEN, format!("Bước {ma}: tài khoản không có quyền xác nhận hoàn thành — dùng \"Gửi duyệt\"")))?;
            if tt_cu == "CHO_DUYET" && buoc_cu[ma]["guiBoi"].as_str() == Some(&u.ten) {
                return Err(loi(StatusCode::FORBIDDEN, format!("Bước {ma}: người gửi duyệt không tự xác nhận bước của mình")));
            }
            b["duyetBoi"] = json!(u.ten);
            if let Some(g) = buoc_cu[ma].get("guiBoi") {
                b["guiBoi"] = g.clone();
            }
        } else if tt == "CHO_DUYET" {
            can(st, u, "GUI_DUYET")?;
            b["guiBoi"] = json!(u.ten);
            if let Some(o) = b.as_object_mut() {
                o.remove("duyetBoi");
            }
        } else if tt_cu == "XONG" || tt_cu == "KHONG_AP_DUNG" {
            can(st, u, "DUYET_BUOC").map_err(|_| loi(StatusCode::FORBIDDEN, format!("Bước {ma}: chỉ người có quyền duyệt mới mở lại bước đã hoàn thành")))?;
        }
    }
    Ok(())
}

// ---------------- Xóa mềm, thùng rác (P0-4) ----------------

/// Số ngày tối thiểu trong thùng rác trước khi được xóa hẳn (QD-25).
pub const THOI_HAN_THUNG_RAC: i64 = 30;

pub(super) fn co_chi_tra(h: &Value) -> bool {
    h["chiTra"]["dot"].as_array().is_some_and(|ds| ds.iter().any(|d| d.get("huy").is_none_or(|x| x.is_null())))
}
pub(super) fn ds_pa(c: &Connection, du_an_id: &str) -> Kq<Vec<Value>> {
    let mut q = c.prepare("SELECT noi_dung FROM ban_ghi WHERE loai = 'pa' AND du_an_id = ?1").map_err(loi_db)?;
    let ds = q.query_map([du_an_id], |r| r.get::<_, String>(0)).map_err(loi_db)?.filter_map(|x| x.ok().and_then(|s| serde_json::from_str::<Value>(&s).ok())).map(|v| v["pa"].clone()).collect();
    Ok(ds)
}
pub(super) fn co_trong_pa(ds: &[Value], ho_id: &str) -> Option<String> {
    ds.iter().find_map(|p| {
        let tt = p["trangThai"].as_str().unwrap_or("");
        let co = p["ho"].as_array().is_some_and(|ds| ds.iter().any(|x| x["hoId"].as_str() == Some(ho_id)));
        (tt != "DA_HUY" && co).then(|| format!("có trong bản phương án số {} {}", p["so"], if tt == "DA_PHE_DUYET" { "đã phê duyệt" } else { "đã chốt" }))
    })
}
pub(super) fn doc_json(c: &Connection, loai: &str, id: &str) -> Kq<Option<Value>> {
    let s: Option<String> = c.query_row("SELECT noi_dung FROM ban_ghi WHERE loai = ?1 AND id = ?2", params![loai, id], |r| r.get(0)).optional().map_err(loi_db)?;
    Ok(s.and_then(|x| serde_json::from_str(&x).ok()))
}

/// Đưa vào thùng rác (đặt `daXoa`): máy chủ ghi người, thời điểm; chặn khi hộ có trong phương án đã chốt/duyệt hoặc
/// đã chi trả, dự án có phương án đã duyệt hoặc hộ đã chi trả. Dấu xóa đã có không sửa được.
pub(super) fn kiem_tra_xoa_mem(c: &Connection, st: &MayChu, u: &NguoiGoi, loai: &str, id: &str, cu: Option<&Value>, moi: &mut Value) -> Kq<()> {
    let co = |v: &Value| v.get("daXoa").is_some_and(|x| !x.is_null());
    let cu_xoa = cu.filter(|c| co(c)).map(|c| c["daXoa"].clone());
    if !co(moi) {
        return Ok(()); // chưa xóa hoặc khôi phục từ thùng rác
    }
    if let Some(d) = cu_xoa {
        moi["daXoa"] = d;
        return Ok(());
    }
    let ly_do = moi["daXoa"]["lyDo"].as_str().unwrap_or("").trim().to_string();
    if ly_do.is_empty() {
        return Err(loi(StatusCode::BAD_REQUEST, "Xóa cần ghi lý do"));
    }
    let mut chan: Vec<String> = vec![];
    if loai == "ho" {
        if doc_json(c, "ct", id)?.is_some_and(|x| co_chi_tra(&x)) {
            chan.push("đã ghi chi trả".into());
        }
        chan.extend(co_trong_pa(&ds_pa(c, moi["duAnId"].as_str().unwrap_or(""))?, id));
    } else {
        can(st, u, "XOA_DU_AN")?;
        if ds_pa(c, id)?.iter().any(|p| p["trangThai"] == "DA_PHE_DUYET") {
            chan.push("có bản phương án đã phê duyệt".into());
        }
        let mut q = c
            .prepare("SELECT h.noi_dung, t.noi_dung FROM ban_ghi h JOIN ban_ghi t ON t.loai = 'ct' AND t.id = h.id WHERE h.loai = 'ho' AND h.du_an_id = ?1")
            .map_err(loi_db)?;
        let n = q
            .query_map([id], |r| Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?)))
            .map_err(loi_db)?
            .filter_map(|x| x.ok())
            .filter_map(|(h, t)| Some((serde_json::from_str::<Value>(&h).ok()?, serde_json::from_str::<Value>(&t).ok()?)))
            .filter(|(h, t)| !co(h) && co_chi_tra(t))
            .count();
        if n > 0 {
            chan.push(format!("{n} hộ đã ghi chi trả"));
        }
    }
    if !chan.is_empty() {
        return Err(loi(StatusCode::CONFLICT, format!("Không xóa được: {}", chan.join("; "))));
    }
    moi["daXoa"] = json!({ "luc": bay_gio(), "nguoi": u.ten, "lyDo": ly_do });
    Ok(())
}

/// Xóa hẳn (khỏi thùng rác): quyền XOA_HAN, bản ghi đã trong thùng rác đủ THOI_HAN_THUNG_RAC ngày.
/// 1.0.20 (D2): bản ghi thuộc dự án tập huấn (đánh dấu `tapHuan` khi tạo, không đổi được về sau).
pub(super) fn la_tap_huan(c: &Connection, loai: &str, v: &Value) -> Kq<bool> {
    if loai == "duAn" {
        return Ok(v["tapHuan"] == json!(true));
    }
    let Some(da) = v["duAnId"].as_str() else { return Ok(false) };
    Ok(doc_json(c, "duAn", da)?.is_some_and(|d| d["tapHuan"] == json!(true)))
}

pub(super) fn kiem_tra_xoa_han(c: &Connection, st: &MayChu, u: &NguoiGoi, loai: &str, id: &str) -> Kq<()> {
    let Some(v) = doc_json(c, loai, id)? else { return can(st, u, "XOA_HAN") };
    // Dự án tập huấn: dọn sạch ngay sau buổi tập huấn, không qua thùng rác (người có quyền xóa dự án)
    if la_tap_huan(c, loai, &v)? {
        return can(st, u, "XOA_DU_AN");
    }
    can(st, u, "XOA_HAN")?;
    let luc = v["daXoa"]["luc"].as_str().ok_or_else(|| loi(StatusCode::CONFLICT, "Chỉ xóa hẳn được bản ghi đã nằm trong thùng rác"))?;
    if luc > iso_truoc(THOI_HAN_THUNG_RAC).as_str() {
        return Err(loi(StatusCode::CONFLICT, format!("Bản ghi mới vào thùng rác lúc {luc} — chỉ xóa hẳn sau {THOI_HAN_THUNG_RAC} ngày")));
    }
    Ok(())
}

pub(super) fn bo_truong(v: &Value, truong: &[&str]) -> Value {
    let mut v = v.clone();
    if let Some(o) = v.as_object_mut() {
        for t in truong {
            o.remove(*t);
        }
    }
    v
}

/// Dự án: bản phương án đã phê duyệt/hủy không sửa, không xóa; chuyển trạng thái đúng quyền.
pub fn kiem_tra_du_an(st: &MayChu, cu: Option<&Value>, moi: &mut Value, u: &NguoiGoi) -> Kq<()> {
    // Bước chung (1–4) của dự án: cùng quy tắc gửi – duyệt như bước của hộ
    if !(cu.is_none() && u.vai_tro == "QUAN_TRI") {
        let chung_cu = cu.map(|c| c["tienDoChung"].clone()).unwrap_or(json!({}));
        kiem_tra_buoc(st, &chung_cu, moi.get_mut("tienDoChung"), u)?;
        // P3-1: bước chung riêng của từng đợt thu hồi — cùng quy tắc, so với bản cũ của đúng đợt (theo id)
        let dot_cu: Vec<Value> = cu.and_then(|c| c["dotThuHoi"].as_array().cloned()).unwrap_or_default();
        if let Some(ds) = moi.get_mut("dotThuHoi").and_then(|x| x.as_array_mut()) {
            for d in ds.iter_mut() {
                let id = d["id"].as_str().unwrap_or("").to_string();
                let cu_d = dot_cu.iter().find(|x| x["id"].as_str() == Some(&id)).map(|x| x["tienDoChung"].clone()).unwrap_or(json!({}));
                kiem_tra_buoc(st, &cu_d, d.get_mut("tienDoChung"), u)?;
            }
        }
    }
    kiem_tra_quy_tdc(moi)?;
    Ok(())
}

/// P3-3: quỹ tái định cư của dự án — mỗi lô/căn (khu + số lô) là duy nhất và chỉ giao cho một hộ (cấu trúc `giao` một hộ);
/// lô có giá phải ghi căn cứ giá (giá do đơn vị nhập). Một hộ nhận nhiều lô không bị chặn ở đây (có trường hợp luật định,
/// Điều 111 Luật Đất đai 2024) — phần mềm cảnh báo để cán bộ kiểm tra.
pub fn kiem_tra_quy_tdc(moi: &Value) -> Kq<()> {
    let Some(lo) = moi["quyTdc"]["lo"].as_array() else { return Ok(()) };
    let mut ma = std::collections::HashSet::<String>::new();
    for l in lo {
        let ten = format!("{} – lô {}", l["khu"].as_str().unwrap_or(""), l["soLo"].as_str().unwrap_or(""));
        if !l["id"].is_string() {
            return Err(loi(StatusCode::BAD_REQUEST, "Lô tái định cư thiếu mã"));
        }
        let khoa = format!("{}|{}", l["khu"].as_str().unwrap_or("").trim().to_lowercase(), l["soLo"].as_str().unwrap_or("").trim().to_lowercase());
        if !ma.insert(khoa) {
            return Err(loi(StatusCode::BAD_REQUEST, format!("Trùng lô tái định cư: {ten}")));
        }
        if l["gia"].as_str().is_some_and(|g| !g.trim().is_empty()) && l["canCuGia"].as_str().is_none_or(|c| c.trim().is_empty()) {
            return Err(loi(StatusCode::BAD_REQUEST, format!("{ten}: giá lô phải ghi căn cứ")));
        }
        if !l["giao"].is_null() && !l["giao"]["hoId"].is_string() {
            return Err(loi(StatusCode::BAD_REQUEST, format!("{ten}: thông tin giao lô thiếu hộ")));
        }
    }
    Ok(())
}

/// Bản phương án (P1-6, bản ghi riêng): bản đã phê duyệt/hủy không sửa; bản đã chốt chỉ được ghi nhận phê duyệt hoặc
/// hủy (đúng quyền), số liệu đã chốt không đổi; bản mới phải ở trạng thái Đã chốt, quyền CHOT_PA.
pub fn kiem_tra_pa(st: &MayChu, cu: Option<&Value>, moi: &Value, u: &NguoiGoi) -> Kq<()> {
    let q = &moi["pa"];
    let so = q["so"].clone();
    match cu {
        Some(c) => {
            let p = &c["pa"];
            if c["duAnId"] != moi["duAnId"] {
                return Err(loi(StatusCode::FORBIDDEN, format!("Bản phương án {so}: không được chuyển sang dự án khác")));
            }
            if p == q {
                return Ok(());
            }
            let tt = p["trangThai"].as_str().unwrap_or("");
            if tt != "DA_CHOT" {
                return Err(loi(StatusCode::FORBIDDEN, format!("Bản phương án {so} đã {} — không sửa được", if tt == "DA_HUY" { "hủy" } else { "phê duyệt" })));
            }
            let (quyen, thay): (&str, &[&str]) = match q["trangThai"].as_str().unwrap_or("") {
                "DA_PHE_DUYET" => ("PHE_DUYET_PA", &["trangThai", "pheDuyet"]),
                "DA_HUY" => ("HUY_PA", &["trangThai", "huy"]),
                // 1.0.11: ghi nhận / bổ sung kết quả thẩm định — ô đã ghi không sửa (bản đã thẩm định khóa)
                "DA_CHOT" => {
                    if let Some(o) = p["thamDinh"].as_object() {
                        for (k, v) in o {
                            if v.as_str().is_some_and(|x| !x.is_empty()) && q["thamDinh"][k] != *v {
                                return Err(loi(StatusCode::FORBIDDEN, format!("Bản phương án {so}: kết quả thẩm định đã ghi không sửa được — lập bản mới")));
                            }
                        }
                    }
                    ("PHE_DUYET_PA", &["thamDinh"])
                }
                _ => return Err(loi(StatusCode::FORBIDDEN, format!("Bản phương án {so}: chỉ được ghi nhận thẩm định, phê duyệt hoặc hủy"))),
            };
            can(st, u, quyen)?;
            if bo_truong(p, thay) != bo_truong(q, thay) {
                return Err(loi(StatusCode::FORBIDDEN, format!("Bản phương án {so}: số liệu đã chốt không được sửa")));
            }
            Ok(())
        }
        None if u.vai_tro == "QUAN_TRI" => Ok(()), // khôi phục dữ liệu
        None => {
            can(st, u, "CHOT_PA")?;
            if q["trangThai"].as_str() != Some("DA_CHOT") {
                return Err(loi(StatusCode::FORBIDDEN, "Bản phương án mới phải ở trạng thái Đã chốt"));
            }
            Ok(())
        }
    }
}
