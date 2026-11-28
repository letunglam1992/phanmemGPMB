/**
 * K-6 (docs/23): tạo "Tra nhanh theo nhóm" cho docs/09 — mỗi dòng bảng chức năng (mục 2) xếp vào một nhóm theo từ khóa,
 * tìm dòng đầy đủ bằng Ctrl+F theo tiêu đề. Chạy lại sau khi thêm dòng: node tools/muc-luc-09.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";

const TEP = new URL("../docs/09-ung-dung-desktop.md", import.meta.url);
const s = readFileSync(TEP, "utf8");
const DAU = "<!-- muc-luc-09: bat dau -->";
const CUOI = "<!-- muc-luc-09: ket thuc -->";
const NHOM = [
  ["Bản đồ, GIS", /bản đồ|BĐ-|DGN|DXF|ranh|thửa bản đồ|vệ tinh|GeoJSON|sơ đồ thửa/i],
  ["Văn bản, mẫu Word", /văn bản|mẫu (T\d|R\d|\d{2})|Word|tờ trình|biên bản|ký số|phiếu/i],
  ["Chi trả, kinh phí, quyết toán", /chi trả|kinh phí|quyết toán|kế hoạch vốn|chậm trả|giải ngân/i],
  ["Thời hạn, tiến độ, cảnh báo", /thời hạn|tiến độ|cảnh báo|quá hạn|ngày làm việc|lịch|thông báo thu hồi|đối thoại|niêm yết|vướng mắc/i],
  ["Tính toán bồi thường, hỗ trợ", /tính|hạn mức|bồi thường|hỗ trợ|giá đất|đơn giá|chính sách|lựa chọn/i],
  ["Nhập, xuất Excel, báo cáo", /Excel|báo cáo|nhập|xuất/i],
  ["Tổng hợp tỉnh, mạng, dữ liệu", /tỉnh|mạng|máy chủ|sao lưu|khôi phục|tài khoản|đồng bộ|lịch sử|cài đặt/i],
];
const dong = s.slice(s.indexOf("## 2. Tình trạng chức năng")).split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| Chức năng") && !l.startsWith("|---"));
const nhom = new Map(NHOM.map(([t]) => [t, []]));
nhom.set("Khác", []);
dong.forEach((l, i) => {
  const o = l.split("|")[1] ?? "";
  const ten = (/\*\*(.+?)\*\*/.exec(o)?.[1] ?? o).replace(/\s+/g, " ").trim().slice(0, 90);
  const tt = /\*\*(Đã kiểm thử|Đã chạy)\*\*|Đã chạy|Hạn chế/.exec(l.split("|")[2] ?? "")?.[0]?.replace(/\*/g, "") ?? "";
  const g = NHOM.find(([, re]) => re.test(o))?.[0] ?? "Khác";
  nhom.get(g).push(`${ten}${tt ? ` — ${tt}` : ""}`);
});
const muc = [DAU, "### Tra nhanh theo nhóm (tự tạo bằng `node tools/muc-luc-09.mjs`; tìm dòng đầy đủ bằng Ctrl+F theo tiêu đề)", ""];
for (const [t, ds] of nhom) if (ds.length) muc.push(`<details><summary><b>${t}</b> (${ds.length})</summary>`, "", ...ds.map((x) => `- ${x}`), "", "</details>", "");
muc.push(CUOI);
const khoi = muc.join("\n");
const moi = s.includes(DAU) ? s.slice(0, s.indexOf(DAU)) + khoi + s.slice(s.indexOf(CUOI) + CUOI.length) : s.replace("## 2. Tình trạng chức năng\n", `## 2. Tình trạng chức năng\n\n${khoi}\n`);
writeFileSync(TEP, moi);
console.log(`${dong.length} dòng → ${[...nhom].filter(([, d]) => d.length).map(([t, d]) => `${t}: ${d.length}`).join("; ")}`);
