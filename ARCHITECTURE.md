# ARCHITECTURE — kiến trúc HTTD 3.0

Bản 3.0.0, 23/12/2026. Thiết kế đầy đủ: `docs/superpowers/specs/2026-11-14-httd3-design.md`; phần hoàn thiện để vận hành: `docs/superpowers/specs/2026-12-23-httd3-hoan-thien-van-hanh-design.md`. Cấu trúc bảng: `DATA_SCHEMA.md`.

## 1. Thành phần

```
Trình duyệt (điện thoại, máy tính)
   │  trang tĩnh: HTML, CSS, JavaScript thuần (web/)            ← GitHub Pages
   │
   │  POST {phien, action, duLieu}  →  {ok, duLieu} | {ok:false, loi:{ma, thongBao}}
   ▼
API một cửa: Google Apps Script (gas/Main.gs)                    ← chạy bằng tài khoản chủ hệ thống
   ├── gas/thuan/    lớp THUẦN: quy tắc nghiệp vụ, không gọi dịch vụ Google
   └── gas/ketnoi/   lớp KẾT NỐI: Sheets, Drive, Mail, Trigger
   ▼
Google Sheets: HTTD3_DanhMuc · HTTD3_DuLieu · HTTD3_NhatKy       (+ HTTD3_HopThuClaude: hộp chờ)
Google Drive:  HTTD3/MinhChung · SaoLuu · XuatDuLieu · HopThuClaude
```

## 2. Luồng dữ liệu chính

1. **Nhiệm vụ** (nhập từ file, việc phát sinh, phiếu Claude) → đơn vị **báo cáo kỳ** → **duyệt / trả lại** → tổng hợp kỳ, và khi duyệt báo cáo của chủ trì ở kỳ mới nhất thì chép trạng thái sang nhiệm vụ.
2. **Yêu cầu đầu vào** gắn với nhiệm vụ → màn Cần nhắc, email 07:30 → đơn vị gửi file (minh chứng) → tự thành Đã nhận.
3. **Chỉ tiêu trong bộ** (nguyên văn từng văn bản) → ghép vào **chỉ tiêu chuẩn** → **phân công** nhóm đầu mối → **số liệu kỳ** → tổng hợp, so ngưỡng → bảng theo dõi.
4. Dữ liệu ba luồng trên → **báo cáo** tuần, tháng, quý… soạn nháp trên máy chủ; file .docx do trình duyệt tạo (`web/js/docx.js`).
5. **Cổng Claude**: phiếu JSON (hợp đồng bản 2) vào sheet `HopCho` → lịch 5 phút hoặc màn "Dán từ Claude" → nhiệm vụ luôn ở trạng thái `cho_xac_nhan` cho đến khi người có quyền xác nhận.
6. **Chuyển đổi HTTD 2.0**: đọc file cũ (chỉ đọc) → 14 bước, chạy lại được → biên bản `DoiChieuChuyenDoi`.

## 3. Giao tiếp

- Mọi thao tác là một `action` dạng `nhóm.hànhĐộng`. Bảng quyền đầy đủ: `gas/thuan/PhanQuyen.gs`. Mỗi module kết nối xuất `HANDLERS`; `Main.gs` gom lại, `DieuPhoi.xuLy` kiểm phiên, quyền rồi gọi `handler(duLieu, phien)`.
- Mã lỗi: `DU_LIEU_KHONG_HOP_LE`, `KHONG_CO_QUYEN`, `KHONG_TIM_THAY`, `ACTION_KHONG_TON_TAI`, `PHIEN_HET_HAN`, `CHUA_THIET_LAP`, `HE_THONG_BAN`, `LOI_HE_THONG`.
- Mỗi màn gọi một API đọc trả đủ dữ liệu, vì mỗi lần gọi Apps Script mất 1–3 giây.
- Năm module thuần (`NhiemVuThuan`, `BaoCaoThuan`, `NhacHanThuan`, `SoLieuThuan`, `MinhChungThuan`) dùng chung cho trình duyệt: bản chép ở `web/js/thuan/`, sửa bản gốc xong chạy `npm run dong-bo-thuan`.
- Ghi dữ liệu chỉ qua `KhoDuLieu` (`themDong`, `capNhatDong`, `ghiLo`): có khóa, có nhật ký, chặn chữ biến thành công thức, kiểm tiêu đề sheet trước khi đọc, ghi.

| Module kết nối | Nhóm action |
|---|---|
| `XacThuc`, `DanhMucGas` | `xacThuc`, `heThong`, `danhMuc`, `nguoiDung`, `nhatKy` |
| `ChiTieuGas`, `SoLieuGas` | `chiTieu`, `soLieu` |
| `NhiemVuGas`, `BaoCaoGas`, `NhacHanGas` | `nhiemVu`, `baoCao`, `dauVao` |
| `MinhChungGas`, `SinhBaoCaoGas`, `TongQuanGas` | `minhChung`, `sinhBaoCao`, `tongQuan` |
| `HopChoGas` | `claude`, lịch hộp chờ |
| `ChuyenDoiGas`, `LichDem`, `ThietLap`, `ThuGas` | `chuyenDoi`, `lich`, thiết lập, gửi thư |

## 4. Phân quyền, bảo mật

- Đăng nhập bằng Google (email phải có trong `DM_NguoiDung`) hoặc mật khẩu. Băm SHA-256 nhiều vòng kèm muối; sai nhiều lần thì khóa 15 phút; mật khẩu tạm buộc đổi.
- Quyền kiểm ở máy chủ, không dựa vào việc ẩn nút. Đơn vị chỉ đọc, ghi phần của mình; chuyên viên chỉ sửa đúng lĩnh vực phụ trách.
- Web app mở cho mọi người gọi (`ANYONE_ANONYMOUS`) nên **mọi** action, trừ đăng nhập và kiểm tra sức khỏe rút gọn, đều đòi phiên.
- Thư mục Drive không chia sẻ cho ai; file minh chứng xem qua API theo quyền.
- Bí mật và mã file nằm trong **Script Properties** của Apps Script (ví dụ `ID_HTTD3_DuLieu`, `ID_HTTD3_HopThuClaude`, `GOOGLE_CLIENT_ID`, khóa API Claude). Không ghi giá trị vào kho mã.

## 5. Phụ thuộc bên ngoài

- Google Identity Services (nút đăng nhập Google), Google Fonts.
- SheetJS 0.18.5, lưu sẵn trong `web/js/lib/`. Bản này có hai lỗ hổng đã công bố khi đọc file độc hại (CVE-2023-30533, CVE-2024-22363). Chỉ quản trị, chuyên viên và đơn vị đã đăng nhập mới mở file, và file mở trên máy của chính họ. Bản vá 0.20.x chỉ phát hành trên trang của SheetJS; thay khi tải được.
- Không có bước dựng (build): sửa file là chạy.

## 6. Giới hạn nền tảng

| Giới hạn | Cách xử lý |
|---|---|
| Mỗi lần chạy Apps Script tối đa 6 phút | Chuyển đổi chia 14 bước; mật khẩu hàng loạt chia đợt 5 người |
| Khoảng 30 lần chạy đồng thời | Khóa ghi; báo "Hệ thống đang bận" để thử lại |
| Gmail miễn phí 100 thư/ngày | Mỗi người một thư gộp; dừng ở `gioiHanThuMoiNgay` |
| Một ô Sheets tối đa 50.000 ký tự | Báo cáo lưu tối đa 49.500 ký tự |
| Nhật ký lớn dần | Khi không lọc theo mã, chỉ đọc 3.000 dòng cuối |

## 7. Quyết định kiến trúc

| Mã | Quyết định | Lý do | Ngày |
|---|---|---|---|
| KT-1 | GitHub Pages + Apps Script + Sheets + Drive | Miễn phí, dữ liệu ở lại Google, người mới lập trình bảo trì được | 14/11/2026 |
| KT-2 | Mã Apps Script chia lớp thuần và lớp kết nối | Lớp thuần kiểm thử được bằng Node | 15/11/2026 |
| KT-3 | Tách "chỉ tiêu trong bộ" và "chỉ tiêu chuẩn" | Một dãy số liệu phục vụ nhiều văn bản | 19/11/2026 |
| KT-4 | Claude ghi qua hộp chờ Sheets, luôn chờ xác nhận | Không để máy tự giao việc | 04/12/2026 |
| KT-5 | Không thêm cột cho đợt hoàn thiện; bảng tổng hợp tính lại, không sửa tay | Cập nhật dễ, số liệu luôn khớp nguồn | 23/12/2026 |
| KT-6 | Báo cáo Word tạo ở trình duyệt, không cần thư viện | Không tốn thời gian chạy Apps Script, không thêm phụ thuộc | 23/12/2026 |
| KT-7 | Chuyển đổi 2.0 chạy lại được, dòng đã có giữ bản 3.0 | Thử nhiều lần không hỏng dữ liệu | 23/12/2026 |
