//! Máy chủ mạng nội bộ (docs/11): HTTPS chứng chỉ tự ký, dữ liệu SQLite, đăng nhập, kiểm tra quyền
//! (QD-22) và các quy tắc nghiệp vụ không tin vào máy trạm. Chỉ nghe trong mạng nội bộ; không gửi dữ
//! liệu ra ngoài.

use axum::{
    body::Bytes,
    extract::{ConnectInfo, DefaultBodyLimit, Path, Query, State},
    http::{HeaderMap, StatusCode},
    response::{IntoResponse, Response},
    routing::{get, post, put},
    Json, Router,
};
use rusqlite::{params, Connection, OptionalExtension};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::net::SocketAddr;
use std::path::{Path as FsPath, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

pub const MA_TRAN_QUYEN: &str = include_str!("../../src/quyen.json");
const HET_PHIEN: Duration = Duration::from_secs(8 * 3600);
const VONG_LAP_TOI_THIEU: u64 = 100_000;

pub struct MayChu {
    db: Mutex<Connection>,
    phien: Mutex<HashMap<String, (String, Instant)>>,
    sai: Mutex<HashMap<String, (u32, Instant)>>,
    quyen: HashMap<String, Vec<String>>,
}

pub type St = Arc<MayChu>;

#[derive(Debug)]
pub struct Loi(pub StatusCode, pub String);
impl IntoResponse for Loi {
    fn into_response(self) -> Response {
        if self.0.is_server_error() {
            ghi_loi_he_thong(&format!("{} {}", self.0.as_u16(), self.1));
        }
        (self.0, Json(json!({ "loi": self.1 }))).into_response()
    }
}

/// 1.0.20 (C2): nhật ký sự cố của máy chủ — lỗi nội bộ (5xx) ghi vào bộ nhớ (200 dòng gần nhất) và tệp `<CSDL>.loi.log`
/// cạnh CSDL (quá 1 MB thì đổi tên thành `.loi.log.1`). Chỉ thông điệp lỗi kỹ thuật, không ghi nội dung hồ sơ; không gửi đi đâu.
static LOI_GAN_DAY: Mutex<std::collections::VecDeque<String>> = Mutex::new(std::collections::VecDeque::new());
static TEP_LOI: std::sync::OnceLock<PathBuf> = std::sync::OnceLock::new();
pub const SO_DONG_LOI: usize = 200;

pub fn ghi_loi_he_thong(thong_diep: &str) {
    let dong = format!("{} {}", bay_gio(), thong_diep.replace(['\r', '\n'], " "));
    if let Ok(mut q) = LOI_GAN_DAY.lock() {
        q.push_back(dong.clone());
        while q.len() > SO_DONG_LOI {
            q.pop_front();
        }
    }
    if let Some(p) = TEP_LOI.get() {
        if std::fs::metadata(p).map(|m| m.len() > 1_048_576).unwrap_or(false) {
            let _ = std::fs::rename(p, p.with_extension("log.1"));
        }
        use std::io::Write;
        if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(p) {
            let _ = writeln!(f, "{dong}");
        }
    }
}

pub fn loi_gan_day() -> Vec<String> {
    LOI_GAN_DAY.lock().map(|q| q.iter().cloned().collect()).unwrap_or_default()
}
fn loi(ma: StatusCode, s: impl Into<String>) -> Loi {
    Loi(ma, s.into())
}
fn loi_db(e: rusqlite::Error) -> Loi {
    loi(StatusCode::INTERNAL_SERVER_ERROR, format!("Lỗi cơ sở dữ liệu: {e}"))
}
type Kq<T> = Result<T, Loi>;

/// Ngày hôm nay theo giờ Việt Nam (UTC+7), dạng YYYY-MM-DD — so hạn mã kích hoạt.
pub fn hom_nay_vn() -> String {
    let d = SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_secs() as i64 + 7 * 3600;
    let ngay = d.div_euclid(86400);
    let z = ngay + 719468;
    let era = z.div_euclid(146097);
    let doe = z - era * 146097;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let dd = doy - (153 * mp + 2) / 5 + 1;
    let mm = if mp < 10 { mp + 3 } else { mp - 9 };
    let yy = yoe + era * 400 + if mm <= 2 { 1 } else { 0 };
    format!("{yy:04}-{mm:02}-{dd:02}")
}

/// Thời điểm dạng ISO như Date.toISOString() của giao diện.
pub fn bay_gio() -> String {
    iso_truoc(0)
}

/// Thời điểm ISO cách hiện tại `so_ngay` ngày về trước (so sánh chuỗi ISO được vì cùng định dạng).
pub fn iso_truoc(so_ngay: i64) -> String {
    let d = SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default();
    let (s, ms) = (d.as_secs() as i64 - so_ngay * 86400, d.subsec_millis());
    let (ngay, giay) = (s.div_euclid(86400), s.rem_euclid(86400));
    // civil_from_days (Howard Hinnant)
    let z = ngay + 719468;
    let era = z.div_euclid(146097);
    let doe = z - era * 146097;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let dd = doy - (153 * mp + 2) / 5 + 1;
    let mm = if mp < 10 { mp + 3 } else { mp - 9 };
    let yy = yoe + era * 400 + if mm <= 2 { 1 } else { 0 };
    format!("{yy:04}-{mm:02}-{dd:02}T{:02}:{:02}:{:02}.{ms:03}Z", giay / 3600, giay % 3600 / 60, giay % 60)
}

fn hex(b: &[u8]) -> String {
    b.iter().map(|x| format!("{x:02x}")).collect()
}
fn tu_hex(s: &str) -> Option<Vec<u8>> {
    if s.len() % 2 != 0 {
        return None;
    }
    (0..s.len()).step_by(2).map(|i| u8::from_str_radix(&s[i..i + 2], 16).ok()).collect()
}
fn ngau_nhien(n: usize) -> String {
    let mut b = vec![0u8; n];
    getrandom::getrandom(&mut b).expect("không lấy được số ngẫu nhiên");
    hex(&b)
}

/// Kiểm tra mật khẩu theo đúng cách băm của giao diện (PBKDF2-SHA256, muối và kết quả dạng hex).
pub fn dung_mat_khau(u: &Value, mat_khau: &str) -> bool {
    let (Some(muoi), Some(vong), Some(bam)) = (u["muoi"].as_str().and_then(tu_hex), u["vongLap"].as_u64(), u["bam"].as_str()) else {
        return false;
    };
    let mut out = [0u8; 32];
    pbkdf2::pbkdf2_hmac::<Sha256>(mat_khau.as_bytes(), &muoi, vong as u32, &mut out);
    let tinh = hex(&out);
    let mut khac = tinh.len() ^ bam.len();
    for (a, b) in tinh.bytes().zip(bam.bytes()) {
        khac |= (a ^ b) as usize;
    }
    khac == 0
}

/// Bỏ các trường băm mật khẩu trước khi gửi cho máy trạm.
fn an_bam(mut u: Value) -> Value {
    if let Some(o) = u.as_object_mut() {
        o.remove("muoi");
        o.remove("vongLap");
        o.remove("bam");
    }
    u
}

/// Dòng nhật ký hệ thống — mã băm tính giống hệt giao diện (src/nhat-ky.ts) để kiểm tra chéo được.
pub fn tinh_bam_nhat_ky(stt: i64, luc: &str, nguoi: &str, ho_ten: &str, hanh_dong: &str, chi_tiet: &str, bam_truoc: &str) -> String {
    let s = serde_json::to_string(&json!([stt, luc, nguoi, ho_ten, hanh_dong, chi_tiet, bam_truoc])).unwrap();
    hex(&Sha256::digest(s.as_bytes()))
}

// ---------------- Mã hóa CSDL (B2, 1.0.19) ----------------

/// Tệp khóa CSDL nằm cạnh tệp CSDL: `<tệp>.khoa` = 32 byte ngẫu nhiên bọc DPAPI của tài khoản Windows chạy phần mềm.
pub fn tep_khoa(duong_dan: &FsPath) -> PathBuf {
    let mut p = duong_dan.as_os_str().to_owned();
    p.push(".khoa");
    PathBuf::from(p)
}

/// Khóa mã hóa CSDL (SQLCipher, AES-256): đọc `<tệp>.khoa` (bọc DPAPI), chưa có thì sinh mới. Không phải Windows (môi
/// trường phát triển, kiểm thử) → None: không mã hóa. CSDL đã mã hóa mà mất tệp khóa → lỗi, khôi phục từ bản sao lưu .gpmb.
pub fn khoa_csdl(duong_dan: &FsPath) -> Result<Option<[u8; 32]>, String> {
    if !cfg!(windows) {
        return Ok(None);
    }
    let tk = tep_khoa(duong_dan);
    if let Ok(boc) = std::fs::read(&tk) {
        let k = crate::dpapi::chay(&boc, false).map_err(|e| format!("Không mở được tệp khóa CSDL {} ({e}) — tệp khóa chỉ dùng được trên đúng máy, đúng tài khoản Windows đã tạo", tk.display()))?;
        return <[u8; 32]>::try_from(k.as_slice()).map(Some).map_err(|_| format!("Tệp khóa CSDL {} hỏng", tk.display()));
    }
    if duong_dan.exists() && !la_csdl_khong_ma_hoa(duong_dan) {
        return Err(format!("CSDL {} đã mã hóa nhưng không thấy tệp khóa {} — khôi phục dữ liệu từ bản sao lưu .gpmb", duong_dan.display(), tk.display()));
    }
    let mut k = [0u8; 32];
    ring::rand::SecureRandom::fill(&ring::rand::SystemRandom::new(), &mut k).map_err(|_| "Không sinh được khóa CSDL".to_string())?;
    let boc = crate::dpapi::chay(&k, true)?;
    std::fs::write(&tk, boc).map_err(|e| format!("Không ghi được tệp khóa CSDL: {e}"))?;
    Ok(Some(k))
}

/// Tệp CSDL SQLite chưa mã hóa (đầu tệp "SQLite format 3\0"); tệp rỗng / chưa có → true.
pub fn la_csdl_khong_ma_hoa(duong_dan: &FsPath) -> bool {
    use std::io::Read;
    let mut dau = [0u8; 16];
    match std::fs::File::open(duong_dan) {
        Ok(mut f) => match f.read_exact(&mut dau) {
            Ok(()) => &dau == b"SQLite format 3\0",
            Err(_) => true,
        },
        Err(_) => true,
    }
}

fn dat_khoa(c: &Connection, k: &[u8; 32]) -> rusqlite::Result<()> {
    c.execute_batch(&format!("PRAGMA key = \"x'{}'\";", hex(k)))
}

/// CSDL cũ chưa mã hóa → chép sang tệp mã hóa (sqlcipher_export), thay tệp cũ; không để lại bản không mã hóa.
fn ma_hoa_csdl_cu(duong_dan: &FsPath, k: &[u8; 32]) -> Result<(), String> {
    let tam = PathBuf::from(format!("{}.dang-ma-hoa", duong_dan.display()));
    let _ = std::fs::remove_file(&tam);
    {
        let c = Connection::open(duong_dan).map_err(|e| e.to_string())?;
        c.execute_batch("PRAGMA wal_checkpoint(TRUNCATE);").map_err(|e| e.to_string())?;
        let v: i64 = c.query_row("PRAGMA user_version", [], |r| r.get(0)).map_err(|e| e.to_string())?;
        c.execute("ATTACH DATABASE ?1 AS ma_hoa KEY ?2", params![tam.to_string_lossy(), format!("x'{}'", hex(k))]).map_err(|e| e.to_string())?;
        c.query_row("SELECT sqlcipher_export('ma_hoa')", [], |_| Ok(())).map_err(|e| e.to_string())?;
        c.execute_batch(&format!("PRAGMA ma_hoa.user_version = {v}; DETACH DATABASE ma_hoa;")).map_err(|e| e.to_string())?;
    }
    // kiểm bản mã hóa mở được, đủ bảng rồi mới thay
    {
        let c = Connection::open(&tam).map_err(|e| e.to_string())?;
        dat_khoa(&c, k).map_err(|e| e.to_string())?;
        c.query_row("SELECT count(*) FROM sqlite_master", [], |r| r.get::<_, i64>(0)).map_err(|e| format!("Bản mã hóa không mở được: {e}"))?;
    }
    for duoi in ["-wal", "-shm"] {
        let _ = std::fs::remove_file(format!("{}{duoi}", duong_dan.display()));
    }
    std::fs::rename(&tam, duong_dan).map_err(|e| format!("Không thay được tệp CSDL: {e}"))
}

impl MayChu {
    /// Mở CSDL; bản cài Windows mã hóa bằng khóa trong `<tệp>.khoa` (B2).
    pub fn mo(duong_dan: &FsPath) -> Result<MayChu, String> {
        let k = khoa_csdl(duong_dan)?;
        MayChu::mo_khoa(duong_dan, k.as_ref())
    }

    /// Mở CSDL với khóa cho trước (None = không mã hóa). Tệp cũ chưa mã hóa mà có khóa → mã hóa lại trước khi mở.
    pub fn mo_khoa(duong_dan: &FsPath, k: Option<&[u8; 32]>) -> Result<MayChu, String> {
        if let Some(k) = k {
            if duong_dan.exists() && std::fs::metadata(duong_dan).map(|m| m.len() > 0).unwrap_or(false) && la_csdl_khong_ma_hoa(duong_dan) {
                ma_hoa_csdl_cu(duong_dan, k)?;
            }
        }
        let _ = TEP_LOI.set(duong_dan.with_extension("loi.log"));
        let c = Connection::open(duong_dan).map_err(|e| e.to_string())?;
        if let Some(k) = k {
            dat_khoa(&c, k).map_err(|e| e.to_string())?;
            c.query_row("SELECT count(*) FROM sqlite_master", [], |r| r.get::<_, i64>(0)).map_err(|_| "Khóa CSDL không đúng (tệp khóa không khớp tệp CSDL)".to_string())?;
        }
        MayChu::khoi_tao(c).map_err(|e| e.to_string())
    }

    fn khoi_tao(c: Connection) -> rusqlite::Result<MayChu> {
        c.execute_batch(
            "PRAGMA journal_mode=WAL;
             CREATE TABLE IF NOT EXISTS ban_ghi(loai TEXT NOT NULL, id TEXT NOT NULL, du_an_id TEXT, phien_ban INTEGER NOT NULL,
               noi_dung TEXT NOT NULL, sua_luc TEXT, sua_boi TEXT, PRIMARY KEY(loai, id));
             CREATE INDEX IF NOT EXISTS ix_ban_ghi_du_an ON ban_ghi(loai, du_an_id);
             CREATE TABLE IF NOT EXISTS tep(loai TEXT NOT NULL, id TEXT NOT NULL, meta TEXT NOT NULL, noi_dung BLOB NOT NULL, PRIMARY KEY(loai, id));
             CREATE TABLE IF NOT EXISTS nguoi_dung(ten TEXT PRIMARY KEY, noi_dung TEXT NOT NULL);
             CREATE TABLE IF NOT EXISTS nhat_ky(stt INTEGER PRIMARY KEY, noi_dung TEXT NOT NULL);
             CREATE TABLE IF NOT EXISTS cai_dat(khoa TEXT PRIMARY KEY, noi_dung TEXT NOT NULL);
             CREATE TABLE IF NOT EXISTS thay_doi(seq INTEGER PRIMARY KEY AUTOINCREMENT, loai TEXT, id TEXT, du_an_id TEXT, boi TEXT, luc TEXT);",
        )?;
        chuyen_doi_csdl(&c)?;
        don_lich_su(&c)?;
        let quyen: HashMap<String, Vec<String>> = serde_json::from_str(MA_TRAN_QUYEN).expect("quyen.json hỏng");
        Ok(MayChu { db: Mutex::new(c), phien: Mutex::new(HashMap::new()), sai: Mutex::new(HashMap::new()), quyen })
    }

    fn ghi_nhat_ky(&self, c: &Connection, nguoi: &str, ho_ten: &str, hanh_dong: &str, chi_tiet: &str) -> rusqlite::Result<()> {
        let truoc: Option<(i64, String)> = c
            .query_row("SELECT stt, noi_dung FROM nhat_ky ORDER BY stt DESC LIMIT 1", [], |r| Ok((r.get(0)?, r.get(1)?)))
            .optional()?;
        let (stt, bam_truoc) = match truoc {
            Some((s, nd)) => (s + 1, serde_json::from_str::<Value>(&nd).ok().and_then(|v| v["bam"].as_str().map(String::from)).unwrap_or_default()),
            None => (1, "0".repeat(64)),
        };
        let luc = bay_gio();
        let bam = tinh_bam_nhat_ky(stt, &luc, nguoi, ho_ten, hanh_dong, chi_tiet, &bam_truoc);
        let d = json!({ "stt": stt, "luc": luc, "nguoi": nguoi, "hoTen": ho_ten, "hanhDong": hanh_dong, "chiTiet": chi_tiet, "bamTruoc": bam_truoc, "bam": bam });
        c.execute("INSERT INTO nhat_ky(stt, noi_dung) VALUES (?1, ?2)", params![stt, d.to_string()])?;
        Ok(())
    }

    fn ghi_thay_doi(c: &Connection, loai: &str, id: &str, du_an_id: &str, boi: &str) -> rusqlite::Result<()> {
        c.execute("INSERT INTO thay_doi(loai, id, du_an_id, boi, luc) VALUES (?1, ?2, ?3, ?4, ?5)", params![loai, id, du_an_id, boi, bay_gio()])?;
        Ok(())
    }

    fn co_quyen(&self, vai_tro: &str, q: &str) -> bool {
        self.quyen.get(vai_tro).is_some_and(|ds| ds.iter().any(|x| x == q))
    }
}

// ---------------- Chuyển đổi cấu trúc CSDL (P2-6), lịch sử bản ghi (P1-5) ----------------

/// Phiên bản cấu trúc CSDL hiện tại (PRAGMA user_version). Mỗi bước chuyển đổi chạy một lần, trong một giao dịch.
pub const PHIEN_BAN_CSDL: i64 = 3;

pub fn chuyen_doi_csdl(c: &Connection) -> rusqlite::Result<()> {
    let v: i64 = c.query_row("PRAGMA user_version", [], |r| r.get(0))?;
    if v < 1 {
        // P1-5: bản cũ của bản ghi mỗi lần sửa / xóa hẳn / ghi đè khi khôi phục
        c.execute_batch(
            "BEGIN;
             CREATE TABLE IF NOT EXISTS lich_su(stt INTEGER PRIMARY KEY AUTOINCREMENT, loai TEXT NOT NULL, id TEXT NOT NULL, du_an_id TEXT,
               phien_ban INTEGER, noi_dung TEXT NOT NULL, sua_luc TEXT, sua_boi TEXT, luu_luc TEXT NOT NULL, luu_boi TEXT, ly_do TEXT);
             CREATE INDEX IF NOT EXISTS ix_lich_su_ban_ghi ON lich_su(loai, id);
             CREATE INDEX IF NOT EXISTS ix_lich_su_luc ON lich_su(luu_luc);
             PRAGMA user_version = 1;
             COMMIT;",
        )?;
    }
    if v < 2 {
        // P1-6: tách các bản phương án khỏi bản ghi dự án — mỗi bản một bản ghi loại "pa" { id, duAnId, pa }
        c.execute_batch("BEGIN")?;
        let r = (|| -> rusqlite::Result<()> {
            let ds: Vec<(String, String, i64)> = {
                let mut q = c.prepare("SELECT id, noi_dung, phien_ban FROM ban_ghi WHERE loai = 'duAn'")?;
                let x = q.query_map([], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))?.filter_map(|x| x.ok()).collect();
                x
            };
            for (id, nd, pb) in ds {
                let Ok(mut v) = serde_json::from_str::<Value>(&nd) else { continue };
                let Some(pas) = v.as_object_mut().and_then(|o| o.remove("phuongAn")) else { continue };
                for p in pas.as_array().cloned().unwrap_or_default() {
                    let Some(pid) = p["id"].as_str() else { continue };
                    let ban = json!({ "id": pid, "duAnId": id, "pa": p });
                    c.execute(
                        "INSERT OR REPLACE INTO ban_ghi(loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi) VALUES ('pa', ?1, ?2, 1, ?3, ?4, 'chuyen-doi')",
                        params![pid, id, ban.to_string(), bay_gio()],
                    )?;
                }
                c.execute("UPDATE ban_ghi SET noi_dung = ?1, phien_ban = ?2 WHERE loai = 'duAn' AND id = ?3", params![v.to_string(), pb + 1, id])?;
            }
            c.execute_batch("PRAGMA user_version = 2;")
        })();
        match r {
            Ok(()) => c.execute_batch("COMMIT")?,
            Err(e) => {
                let _ = c.execute_batch("ROLLBACK");
                return Err(e);
            }
        }
    }
    if v < 3 {
        // P2-7: tách tiến độ ("td") và chi trả ("ct") khỏi hồ sơ — mỗi phần một bản ghi con cùng mã hồ sơ, có phiên bản
        // riêng, để hai người sửa song song (vd. cán bộ cập nhật tiến độ, kế toán ghi chi trả) không xung đột
        c.execute_batch("BEGIN")?;
        let r = (|| -> rusqlite::Result<()> {
            let ds: Vec<(String, String, String, i64)> = {
                let mut q = c.prepare("SELECT id, du_an_id, noi_dung, phien_ban FROM ban_ghi WHERE loai = 'ho'")?;
                let x = q.query_map([], |r| Ok((r.get(0)?, r.get::<_, Option<String>>(1)?.unwrap_or_default(), r.get(2)?, r.get(3)?)))?.filter_map(|x| x.ok()).collect();
                x
            };
            for (id, da, nd, pb) in ds {
                let Ok(mut v) = serde_json::from_str::<Value>(&nd) else { continue };
                let Some(o) = v.as_object_mut() else { continue };
                let td = o.remove("tienDo");
                let ct = o.remove("chiTra");
                if let Some(td) = td {
                    let ban = json!({ "id": id, "duAnId": da, "tienDo": td, "nhatKy": [] });
                    c.execute("INSERT OR REPLACE INTO ban_ghi(loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi) VALUES ('td', ?1, ?2, 1, ?3, ?4, 'chuyen-doi')", params![id, da, ban.to_string(), bay_gio()])?;
                }
                if let Some(ct) = ct.filter(|x| !x.is_null()) {
                    let ban = json!({ "id": id, "duAnId": da, "chiTra": ct, "nhatKy": [] });
                    c.execute("INSERT OR REPLACE INTO ban_ghi(loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi) VALUES ('ct', ?1, ?2, 1, ?3, ?4, 'chuyen-doi')", params![id, da, ban.to_string(), bay_gio()])?;
                }
                c.execute("UPDATE ban_ghi SET noi_dung = ?1, phien_ban = ?2 WHERE loai = 'ho' AND id = ?3", params![v.to_string(), pb + 1, id])?;
            }
            c.execute_batch("PRAGMA user_version = 3;")
        })();
        match r {
            Ok(()) => c.execute_batch("COMMIT")?,
            Err(e) => {
                let _ = c.execute_batch("ROLLBACK");
                return Err(e);
            }
        }
    }
    Ok(())
}

/// Tách hồ sơ đầy đủ (dạng giao diện) thành bản ghi chính + tiến độ + chi trả (P2-7).
pub fn tach_ho(mut h: Value) -> (Value, Value, Option<Value>) {
    let (id, da) = (h["id"].clone(), h["duAnId"].clone());
    let (td, ct) = match h.as_object_mut() {
        Some(o) => (o.remove("tienDo").unwrap_or(json!({})), o.remove("chiTra").filter(|x| !x.is_null())),
        None => (json!({}), None),
    };
    (h, json!({ "id": id, "duAnId": da, "tienDo": td, "nhatKy": [] }), ct.map(|ct| json!({ "id": id, "duAnId": da, "chiTra": ct, "nhatKy": [] })))
}

/// Ghép bản ghi chính + tiến độ + chi trả thành hồ sơ đầy đủ; nhật ký gộp theo thời điểm.
pub fn ghep_ho(mut h: Value, td: Option<&Value>, ct: Option<&Value>) -> Value {
    let mut nk: Vec<Value> = h["nhatKy"].as_array().cloned().unwrap_or_default();
    for x in [td, ct].into_iter().flatten() {
        nk.extend(x["nhatKy"].as_array().cloned().unwrap_or_default());
    }
    nk.sort_by(|a, b| a["luc"].as_str().unwrap_or("").cmp(b["luc"].as_str().unwrap_or("")));
    if let Some(o) = h.as_object_mut() {
        o.insert("tienDo".into(), td.map(|x| x["tienDo"].clone()).unwrap_or(json!({})));
        if let Some(ct) = ct {
            o.insert("chiTra".into(), ct["chiTra"].clone());
        }
        o.insert("nhatKy".into(), Value::Array(nk));
    }
    h
}

/// Số năm giữ lịch sử bản ghi (cài đặt "giuLichSu": { soNam }); 0 hoặc chưa đặt = giữ không thời hạn.
pub fn so_nam_giu(c: &Connection) -> i64 {
    c.query_row("SELECT noi_dung FROM cai_dat WHERE khoa = 'giuLichSu'", [], |r| r.get::<_, String>(0))
        .ok()
        .and_then(|s| serde_json::from_str::<Value>(&s).ok())
        .and_then(|v| v["soNam"].as_i64())
        .unwrap_or(0)
        .max(0)
}

/// Xóa lịch sử cũ hơn thời hạn giữ. Trả về số dòng đã xóa.
pub fn don_lich_su(c: &Connection) -> rusqlite::Result<usize> {
    let n = so_nam_giu(c);
    if n == 0 {
        return Ok(0);
    }
    c.execute("DELETE FROM lich_su WHERE luu_luc < ?1", [iso_truoc(n * 365 + n / 4)])
}

/// Lưu bản hiện có của bản ghi vào lịch sử trước khi bị thay / xóa.
fn luu_lich_su(c: &Connection, loai: &str, id: &str, ly_do: &str, boi: &str) -> Kq<()> {
    c.execute(
        "INSERT INTO lich_su(loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi, luu_luc, luu_boi, ly_do)
         SELECT loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi, ?3, ?4, ?5 FROM ban_ghi WHERE loai = ?1 AND id = ?2",
        params![loai, id, bay_gio(), boi, ly_do],
    )
    .map_err(loi_db)?;
    Ok(())
}
fn luu_lich_su_du_an(c: &Connection, du_an_id: &str, ly_do: &str, boi: &str) -> Kq<()> {
    c.execute(
        "INSERT INTO lich_su(loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi, luu_luc, luu_boi, ly_do)
         SELECT loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi, ?2, ?3, ?4 FROM ban_ghi
         WHERE (loai = 'duAn' AND id = ?1) OR (loai IN ('ho', 'pa', 'td', 'ct') AND du_an_id = ?1)",
        params![du_an_id, bay_gio(), boi, ly_do],
    )
    .map_err(loi_db)?;
    Ok(())
}

mod kiem_tra;
mod xu_ly;
pub use kiem_tra::*;
pub use xu_ly::*;

pub fn ma_hoa_url(s: &str) -> String {
    s.bytes()
        .map(|b| if b.is_ascii_alphanumeric() || b"-_.~".contains(&b) { (b as char).to_string() } else { format!("%{b:02X}") })
        .collect()
}
pub fn giai_ma_url(s: &str) -> String {
    let b = s.as_bytes();
    let mut out = Vec::new();
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Ok(x) = u8::from_str_radix(std::str::from_utf8(&b[i + 1..i + 3]).unwrap_or(""), 16) {
                out.push(x);
                i += 3;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

pub fn dinh_tuyen(st: St) -> Router {
    Router::new()
        .route("/api/trang-thai", get(trang_thai))
        .route("/api/khoi-tao", post(khoi_tao))
        .route("/api/dang-nhap", post(dang_nhap))
        .route("/api/dang-xuat", post(dang_xuat))
        .route("/api/doi-mat-khau", post(doi_mat_khau))
        .route("/api/nguoi-dung", get(ds_nguoi_dung))
        .route("/api/can-bo", get(ds_can_bo))
        .route("/api/nguoi-dung/:ten", put(luu_nguoi_dung))
        .route("/api/du-an", get(ds_du_an))
        .route("/api/du-an/:id", put(luu_du_an).delete(xoa_du_an))
        .route("/api/ho", get(ds_ho))
        .route("/api/ho/:id", put(luu_ho).delete(xoa_ho))
        .route("/api/tep/:loai", get(ds_tep))
        .route("/api/tep/:loai/:id", get(doc_tep).put(luu_tep).delete(xoa_tep))
        .route("/api/nhat-ky", get(ds_nhat_ky).post(ghi_nhat_ky))
        .route("/api/nhat-ky-loi", get(ds_loi_he_thong))
        .route("/api/cai-dat/:khoa", get(doc_cai_dat).put(luu_cai_dat))
        .route("/api/so-van-ban", post(cap_so))
        .route("/api/xoa-tat-ca", post(xoa_tat_ca))
        .route("/api/lo", post(ghi_lo))
        .route("/api/thay-doi", get(thay_doi))
        .route("/api/doc", post(doc_nhieu))
        .route("/api/pa", get(api_ds_pa))
        .route("/api/ban-ghi", get(ds_ban_ghi_con))
        .route("/api/dinh-kem", get(ds_dinh_kem))
        .route("/api/lich-su", get(lich_su))
        .route("/api/lich-su/da-xoa", get(lich_su_da_xoa))
        .route("/api/lich-su/khoi-phuc", post(khoi_phuc_ban_ghi))
        .route("/api/lich-su/xuat", get(xuat_lich_su))
        .route("/api/lich-su/nap", post(nap_lich_su))
        .layer(DefaultBodyLimit::max(300 * 1024 * 1024))
        .with_state(st)
}

// ---------------- Máy đơn: cùng lõi SQLite, gọi trong tiến trình (không mở cổng mạng) ----------------

/// Mở CSDL máy đơn (thư mục dữ liệu ứng dụng\may-don) và trả bộ định tuyến để vỏ gọi trực tiếp (lệnh goi_noi_bo).
/// Ngoài các đường dẫn như máy chủ, có hai đường dẫn chỉ gọi được trong tiến trình (máy chủ mạng không có):
/// chuyển dữ liệu IndexedDB cũ vào CSDL trống, và xuất toàn bộ dữ liệu máy đơn để đưa lên máy chủ.
pub fn mo_may_don(thu_muc: PathBuf) -> Result<Router, String> {
    std::fs::create_dir_all(&thu_muc).map_err(|e| format!("Không tạo được thư mục dữ liệu: {e}"))?;
    let st = Arc::new(MayChu::mo(&thu_muc.join("gpmb-may-don.sqlite")).map_err(|e| format!("Không mở được CSDL máy đơn: {e}"))?);
    let noi_bo = Router::new()
        .route("/api/noi-bo/chuyen-du-lieu", post(chuyen_du_lieu))
        .route("/api/noi-bo/xuat", get(xuat_noi_bo))
        .layer(DefaultBodyLimit::max(1024 * 1024 * 1024))
        .with_state(st.clone());
    Ok(dinh_tuyen(st).merge(noi_bo))
}

/// Chuyển dữ liệu máy đơn cũ (IndexedDB) vào CSDL SQLite TRỐNG — một giao dịch; giữ nguyên tài khoản (băm mật khẩu),
/// nhật ký hệ thống (chuỗi băm), cài đặt, bản đồ, mẫu; phương án tách thành bản ghi riêng.
async fn chuyen_du_lieu(State(st): State<St>, b: Bytes) -> Kq<Json<Value>> {
    use base64::Engine;
    let v = tach(&b)?;
    let ds = |k: &str| v[k].as_array().cloned().unwrap_or_default();
    let mut c = st.db.lock().unwrap();
    let (n_nd, n_bg): (i64, i64) = c
        .query_row("SELECT (SELECT COUNT(*) FROM nguoi_dung), (SELECT COUNT(*) FROM ban_ghi)", [], |r| Ok((r.get(0)?, r.get(1)?)))
        .map_err(loi_db)?;
    if n_nd + n_bg > 0 {
        return Err(loi(StatusCode::CONFLICT, "CSDL máy đơn đã có dữ liệu — không chuyển đổi lại"));
    }
    let tx = c.transaction().map_err(loi_db)?;
    let luc = bay_gio();
    for u in ds("nguoiDung") {
        let ten = u["ten"].as_str().unwrap_or("").to_string();
        if !ten.is_empty() {
            tx.execute("INSERT OR REPLACE INTO nguoi_dung(ten, noi_dung) VALUES (?1, ?2)", params![ten, u.to_string()]).map_err(loi_db)?;
        }
    }
    let mut nk = ds("nhatKy");
    nk.sort_by_key(|x| x["stt"].as_i64().unwrap_or(0));
    for d in &nk {
        tx.execute("INSERT OR REPLACE INTO nhat_ky(stt, noi_dung) VALUES (?1, ?2)", params![d["stt"].as_i64().unwrap_or(0), d.to_string()]).map_err(loi_db)?;
    }
    for x in ds("caiDat") {
        if let Some(k) = x["khoa"].as_str() {
            tx.execute("INSERT OR REPLACE INTO cai_dat(khoa, noi_dung) VALUES (?1, ?2)", params![k, x["giaTri"].to_string()]).map_err(loi_db)?;
        }
    }
    let ghi = |loai: &str, id: &str, du_an: &str, v: &Value| -> Kq<()> {
        tx.execute(
            "INSERT OR REPLACE INTO ban_ghi(loai, id, du_an_id, phien_ban, noi_dung, sua_luc, sua_boi) VALUES (?1, ?2, ?3, 1, ?4, ?5, 'chuyen-doi-may-don')",
            params![loai, id, du_an, v.to_string(), luc],
        )
        .map_err(loi_db)?;
        Ok(())
    };
    let (mut so_da, mut so_ho, mut so_pa) = (0, 0, 0);
    for mut d in ds("duAn") {
        let id = d["id"].as_str().unwrap_or("").to_string();
        if id.is_empty() {
            continue;
        }
        let pas = d.as_object_mut().and_then(|o| o.remove("phuongAn")).and_then(|x| x.as_array().cloned()).unwrap_or_default();
        for p in pas {
            if let Some(pid) = p["id"].as_str() {
                ghi("pa", pid, &id, &json!({ "id": pid, "duAnId": id, "pa": p }))?;
                so_pa += 1;
            }
        }
        ghi("duAn", &id, &id, &d)?;
        so_da += 1;
    }
    for h in ds("ho") {
        let (id, da) = (h["id"].as_str().unwrap_or("").to_string(), h["duAnId"].as_str().unwrap_or("").to_string());
        if !id.is_empty() {
            let (loi_ho, td, ct) = tach_ho(h);
            ghi("ho", &id, &da, &loi_ho)?;
            ghi("td", &id, &da, &td)?;
            if let Some(ct) = ct {
                ghi("ct", &id, &da, &ct)?;
            }
            so_ho += 1;
        }
    }
    let mut so_tep = 0;
    for t in ds("tep") {
        let (loai, id) = (t["loai"].as_str().unwrap_or(""), t["id"].as_str().unwrap_or(""));
        let noi_dung = base64::engine::general_purpose::STANDARD.decode(t["noiDung"].as_str().unwrap_or("")).map_err(|e| loi(StatusCode::BAD_REQUEST, format!("Tệp {loai}/{id}: {e}")))?;
        tx.execute("INSERT OR REPLACE INTO tep(loai, id, meta, noi_dung) VALUES (?1, ?2, ?3, ?4)", params![loai, id, t["meta"].as_str().unwrap_or("{}"), noi_dung]).map_err(loi_db)?;
        so_tep += 1;
    }
    let tom_tat = format!("{so_da} dự án, {so_ho} hồ sơ, {so_pa} bản phương án, {so_tep} tệp, {} tài khoản, {} dòng nhật ký", ds("nguoiDung").len(), nk.len());
    st.ghi_nhat_ky(&tx, "he-thong", "Phần mềm", "Chuyển dữ liệu máy đơn từ IndexedDB sang SQLite", &tom_tat).map_err(loi_db)?;
    tx.commit().map_err(loi_db)?;
    Ok(Json(json!({ "tomTat": tom_tat })))
}

/// Xuất toàn bộ dữ liệu máy đơn (để đưa lên máy chủ khi chuyển sang chế độ mạng nội bộ) — phương án ghép lại vào dự án.
async fn xuat_noi_bo(State(st): State<St>) -> Kq<Json<Value>> {
    use base64::Engine;
    let c = st.db.lock().unwrap();
    let doc = |sql: &str| -> Kq<Vec<Value>> {
        let mut q = c.prepare(sql).map_err(loi_db)?;
        let ds = q.query_map([], |r| r.get::<_, String>(0)).map_err(loi_db)?.filter_map(|x| x.ok().and_then(|s| serde_json::from_str(&s).ok())).collect();
        Ok(ds)
    };
    let pa = doc("SELECT noi_dung FROM ban_ghi WHERE loai = 'pa'")?;
    let mut du_an = doc("SELECT noi_dung FROM ban_ghi WHERE loai = 'duAn'")?;
    for d in du_an.iter_mut() {
        let ds: Vec<Value> = pa.iter().filter(|p| p["duAnId"] == d["id"]).map(|p| p["pa"].clone()).collect();
        d["phuongAn"] = Value::Array(ds);
    }
    let mut q = c.prepare("SELECT loai, id, meta, noi_dung FROM tep").map_err(loi_db)?;
    let tep: Vec<Value> = q
        .query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?, r.get::<_, String>(2)?, r.get::<_, Vec<u8>>(3)?)))
        .map_err(loi_db)?
        .filter_map(|x| x.ok())
        .map(|(l, i, m, b)| json!({ "loai": l, "id": i, "meta": m, "noiDung": base64::engine::general_purpose::STANDARD.encode(b) }))
        .collect();
    let mut q = c.prepare("SELECT khoa, noi_dung FROM cai_dat").map_err(loi_db)?;
    let cai_dat: Vec<Value> = q
        .query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?)))
        .map_err(loi_db)?
        .filter_map(|x| x.ok())
        .map(|(k, v)| json!({ "khoa": k, "giaTri": serde_json::from_str::<Value>(&v).unwrap_or(Value::Null) }))
        .collect();
    let td = doc("SELECT noi_dung FROM ban_ghi WHERE loai = 'td'")?;
    let ct = doc("SELECT noi_dung FROM ban_ghi WHERE loai = 'ct'")?;
    let ho: Vec<Value> = doc("SELECT noi_dung FROM ban_ghi WHERE loai = 'ho'")?
        .into_iter()
        .map(|h| {
            let (a, b) = (td.iter().find(|x| x["id"] == h["id"]), ct.iter().find(|x| x["id"] == h["id"]));
            ghep_ho(h, a, b)
        })
        .collect();
    Ok(Json(json!({
        "duAn": du_an, "ho": ho, "tep": tep, "caiDat": cai_dat,
        "nguoiDung": doc("SELECT noi_dung FROM nguoi_dung")?, "nhatKy": doc("SELECT noi_dung FROM nhat_ky ORDER BY stt")?
    })))
}

// ---------------- Chứng chỉ, khởi chạy ----------------

pub struct ChungChi {
    pub cert_pem: String,
    pub key_pem: String,
    pub van_tay: String,
}

/// SHA-256 của chứng chỉ (DER), dạng AB:CD:… — cán bộ đối chiếu giữa máy chủ và máy trạm.
pub fn van_tay(der: &[u8]) -> String {
    Sha256::digest(der).iter().map(|b| format!("{b:02X}")).collect::<Vec<_>>().join(":")
}

pub fn chung_chi(thu_muc: &FsPath) -> Result<ChungChi, String> {
    let (pc, pk) = (thu_muc.join("chung-chi.pem"), thu_muc.join("khoa-rieng.pem"));
    let (cert_pem, key_pem) = if pc.exists() && pk.exists() {
        (std::fs::read_to_string(&pc).map_err(|e| e.to_string())?, std::fs::read_to_string(&pk).map_err(|e| e.to_string())?)
    } else {
        let ck = rcgen::generate_simple_self_signed(vec!["gpmb-may-chu".into(), "localhost".into()]).map_err(|e| e.to_string())?;
        let (c, k) = (ck.cert.pem(), ck.key_pair.serialize_pem());
        std::fs::write(&pc, &c).map_err(|e| e.to_string())?;
        std::fs::write(&pk, &k).map_err(|e| e.to_string())?;
        (c, k)
    };
    let der = pem_der(&cert_pem).ok_or("Chứng chỉ máy chủ hỏng")?;
    Ok(ChungChi { van_tay: van_tay(&der), cert_pem, key_pem })
}

fn pem_der(pem: &str) -> Option<Vec<u8>> {
    let b64: String = pem.lines().filter(|l| !l.starts_with("-----")).collect();
    giai_base64(&b64)
}

fn giai_base64(s: &str) -> Option<Vec<u8>> {
    const B: &[u8] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = Vec::new();
    let (mut buf, mut bits) = (0u32, 0);
    for ch in s.bytes().filter(|c| !c.is_ascii_whitespace() && *c != b'=') {
        buf = (buf << 6) | B.iter().position(|x| *x == ch)? as u32;
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            out.push((buf >> bits) as u8);
        }
    }
    Some(out)
}

pub struct DangChay {
    pub handle: axum_server::Handle,
    pub cong: u16,
    pub van_tay: String,
}

/// Khởi động máy chủ HTTPS trên mọi địa chỉ của máy, cổng `cong`.
pub async fn khoi_dong(thu_muc: PathBuf, cong: u16) -> Result<DangChay, String> {
    let _ = rustls::crypto::ring::default_provider().install_default();
    std::fs::create_dir_all(&thu_muc).map_err(|e| format!("Không tạo được thư mục máy chủ: {e}"))?;
    let cc = chung_chi(&thu_muc)?;
    let st = Arc::new(MayChu::mo(&thu_muc.join("gpmb-may-chu.sqlite")).map_err(|e| format!("Không mở được CSDL: {e}"))?);
    let cfg = axum_server::tls_rustls::RustlsConfig::from_pem(cc.cert_pem.into_bytes(), cc.key_pem.into_bytes()).await.map_err(|e| e.to_string())?;
    let handle = axum_server::Handle::new();
    let dia_chi = SocketAddr::from(([0, 0, 0, 0], cong));
    // mở cổng ngay tại đây (báo lỗi cổng bận; máy trạm gọi được ngay khi hàm trả về)
    let nghe = std::net::TcpListener::bind(dia_chi).map_err(|e| format!("Không mở được cổng {cong}: {e}"))?;
    nghe.set_nonblocking(true).map_err(|e| e.to_string())?;
    let app = dinh_tuyen(st);
    let h2 = handle.clone();
    tokio::spawn(async move {
        let _ = axum_server::from_tcp_rustls(nghe, cfg).handle(h2).serve(app.into_make_service_with_connect_info::<SocketAddr>()).await;
    });
    Ok(DangChay { handle, cong, van_tay: cc.van_tay })
}

/// Các địa chỉ IPv4 trong mạng nội bộ của máy (để máy trạm nhập).
pub fn dia_chi_noi_bo() -> Vec<String> {
    if_addrs::get_if_addrs()
        .unwrap_or_default()
        .into_iter()
        .filter(|i| !i.is_loopback())
        .filter_map(|i| match i.ip() {
            std::net::IpAddr::V4(v) if v.is_private() => Some(v.to_string()),
            _ => None,
        })
        .collect()
}
