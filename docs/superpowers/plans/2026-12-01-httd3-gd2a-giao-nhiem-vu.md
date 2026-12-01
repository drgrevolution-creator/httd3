# Giai đoạn 2a — Giao nhiệm vụ kế hoạch, việc phát sinh, Việc của tôi — Kế hoạch thực hiện

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nhiệm vụ kế hoạch vào hệ thống đúng và đủ ngay lần đầu, qua file Claude lập và bộ kiểm tra dùng chung. Đi kèm biểu mẫu một nhiệm vụ, cập nhật tiến độ, kết thúc/mở lại, và màn Việc của tôi.

**Architecture:**
- Một module thuần mới `NhiemVuThuan` (không phụ thuộc module khác) gồm:
  - quy đổi ngày, hạn hiện hành, nhận đơn vị, gán người phụ trách;
  - kiểm tra một nhiệm vụ, kế hoạch nhập file, Việc của tôi.
- Module này chạy ở ba nơi: Apps Script (`gas/thuan/`), trình duyệt (bản chép `web/js/thuan/`, có test bắt buộc giống hệt) và máy chủ giả.
- Lớp kết nối `NhiemVuGas` gồm 6 action.
- `KhoDuLieu.ghiLo` được mở rộng để cấp loạt mã tự sinh trong một lần khóa.
- Ba màn web: Nhiệm vụ, Nhập nhiệm vụ, Việc của tôi.
- Script Python lập file mẫu từ dữ liệu Claude trích, có tách và bung đơn vị.

**Tech Stack:** Apps Script V8 (test Node `node:test`), vanilla JS + SheetJS 0.18.5 (cdnjs), Playwright, Python 3 + openpyxl.

**Spec:** `docs/superpowers/specs/2026-12-01-httd3-gd2a-giao-nhiem-vu-design.md` (0.2)

## Global Constraints
- Quy tắc của `CLAUDE.md` giữ nguyên: commit `Claude <noreply@anthropic.com>` kèm hai dòng ghi công; không tên mô hình; không đẩy khi chưa được đồng ý; dữ liệu thật chỉ ở `data/rieng/`.
- Ba cột mới của `NhiemVu` đặt **sau** `hoanThanhLuc`, trước các cột hệ thống:
  - `sttTrongVanBan` (chữ, "Số thứ tự trong văn bản");
  - `chuKyHan` (chọn `Tháng`, `Quý`, `6 tháng`, `Năm`; "Chu kỳ hạn");
  - `lyDoKetThuc` (chữ, "Lý do kết thúc / mở lại").
- Mã lỗi `L1`…`L12`, mã nhắc `N1`…`N7` đúng nghĩa như spec mục 6. Mỗi lỗi/nhắc là `{ma, khoa, thongBao}`; khi nhập file có thêm `dong` (thứ tự 1 trong `dong` gửi lên).
- Ngày lưu dạng `YYYY-MM-DD`. Nhận vào: `YYYY-MM-DD`, `d/m/yyyy`, `dd/mm/yyyy`. Ngày không tồn tại (31/02) là L7. "Hôm nay" tính theo `Asia/Ho_Chi_Minh`.
- Thứ tự trạng thái kết thúc: `HOAN_THANH`, `HUY` (trạng thái có `yNghiaQuanLy = 'Kết thúc'` trong `DM_TrangThai`). Ngừng theo dõi = `ngungTheoDoi = true`.
- Bung nhóm đơn vị (spec 5.5):
  - "UBND các ấp" / "Các ấp" → nhóm `AP` đang hoạt động;
  - "Các trường" / "Các trường học" → nhóm `TH` đang hoạt động;
  - "Các phòng chuyên môn" → `DV01`, `DV02`, `DV03`;
  - "Các đơn vị", "Các cơ quan, đơn vị" → không bung, ghi `ghiChuClaude`.
- Hậu tố tách dòng: `a`…`z`, sau đó `aa`, `ab`…
- Căn cứ nhật ký mặc định khi nhập: `Nhập kế hoạch <soKyHieu>`.
- Quyền:
  - `nhiemVu.doc`: `@`.
  - `nhiemVu.luu`, `nhiemVu.nhap`, `nhiemVu.capNhatTienDo`, `nhiemVu.ketThuc`, `nhiemVu.moLai`: `QUANTRI`, `CHUYENVIEN`.
  - Người chỉ có `CHUYENVIEN` (không `QUANTRI`) bị giới hạn theo `linhVucPhuTrach` (L12; nút ẩn trên giao diện).

## Review Focus
1. **Ô ngày từ Excel** dạng số seri, chuỗi `5/3/2026` hay `2026-3-5` → chuẩn hóa đúng hoặc báo L7; ngày 31/02 → L7. Test: Task 1.
2. **Tên viết tắt có dấu**, khác hoa thường hoặc dạng tổ hợp (NFD): `ttcưdvc`, `mn lộc an`, `PVHXH ` → nhận đúng mã. Test: Task 1.
3. **Hạn hiện hành quanh ranh giới kỳ:**
   - ngày cuối quý → chính ngày đó;
   - 01/01 → cuối quý I;
   - tháng 2 năm nhuận → 29/02;
   - qua ngày kết thúc theo dõi → `hetTheoDoi`.

   Test: Task 1.
4. **Nhập lại:** ô `chuyenVien` trống không xóa người đang gán; cột theo dõi (`trangThai`, `phanTram`, `ketQua`, `vuongMac`) không bị đụng; nhiệm vụ đã Kết thúc vẫn khớp và chỉ sửa cột file. Test: Task 2, Task 4.
5. **DONVI** chỉ nhận nhiệm vụ đơn vị mình chủ trì hoặc phối hợp trong `nhiemVu.doc`; người chỉ có `CHUYENVIEN` nhập file lẫn lĩnh vực → L12 đúng dòng. Test: Task 4.

---

### Task 1: Sơ đồ và module thuần `NhiemVuThuan` (ngày, hạn, đơn vị, người, kiểm tra một nhiệm vụ)

**Files:**
- Modify: `gas/thuan/SoDo.gs` (3 cột mới của `NhiemVu`), `.clasp.json` (`filePushOrder` thêm `thuan/NhiemVuThuan.gs`)
- Create: `gas/thuan/NhiemVuThuan.gs`, `gas/test/NhiemVuThuan.test.js`
- Test: `gas/test/SoDo.test.js` (thêm ca)

**Interfaces — Produces** (`var NhiemVuThuan = (function(){…})()`, không gọi module khác):
- `CHU_KY = ['Tháng', 'Quý', '6 tháng', 'Năm']`
- `chuanHoaNgay(v) -> 'YYYY-MM-DD' | '' | null`:
  - rỗng → `''`;
  - không đọc được hoặc không tồn tại → `null`;
  - số nguyên 20000–80000 coi là số seri Excel.
- `hanHienHanh(nv, homNay) -> {han, nhanKy, dinhKy, hetTheoDoi}`:
  - `homNay` là `'YYYY-MM-DD'`;
  - `nhanKy` ví dụ `'Quý IV/2026'`, `'Tháng 12/2026'`, `'6 tháng cuối năm 2026'`, `'Năm 2026'`.
- `nhanDonVi(chu, dsDonVi) -> {ma, goiY}`:
  - `dsDonVi` là `[{maDonVi, tenVietTat, tenDayDu, nhom, dangHoatDong}]`;
  - so khớp mã hoặc tên viết tắt sau `trim`, `normalize('NFC')`, `toLowerCase()`;
  - không khớp → `ma = null`, `goiY` tối đa 3 tên viết tắt gần nhất.
- `tachDanhSach(o) -> string[]`: tách theo `,` hoặc `;`, bỏ phần rỗng.
- `ganNguoiPhuTrach(linhVuc, dsNguoiDung) -> {maNguoiDung, email} | null`:
  - `dsNguoiDung` là `[{maNguoiDung, email, vaiTro[], linhVucPhuTrach[], trangThai}]`;
  - chỉ xét người có `trangThai = 'Hoạt động'`, có vai trò `CHUYENVIEN` hoặc `QUANTRI`;
  - đúng một người thì trả người đó, ngược lại `null`.
- `kiemTra(nv, nc) -> {loi, nhac, banGhi}`:
  - `nc = {donVi, linhVuc, nguoiDung, chuongTrinh, homNay, laMoi, gioiHanLinhVuc (null = không giới hạn | string[]), tenCungVanBan (string[] tên của các nhiệm vụ khác cùng văn bản)}`;
  - `banGhi` đã chuẩn hóa: mã đơn vị, ngày `YYYY-MM-DD`, `coQuanPhoiHop` là mảng mã, `chuyenVien`/`emailPhuTrach` được gán nếu trống và gán được;
  - quy tắc theo `nv.nguon`: `KE_HOACH` áp dụng L3, L9 (phần nhiệm vụ: `vanBanGiaoNhiemVu` trống); `THUONG_XUYEN` bỏ L3, L9.

- [ ] **Bước 1: Test thất bại** (`NhiemVuThuan.test.js`, mỗi ý một `test`):
  - `chuanHoaNgay`:
    - `'2026-03-05'`, `'5/3/2026'`, `'05/03/2026'` → `'2026-03-05'`;
    - `46086` → `'2026-03-05'` (số seri Excel);
    - `'31/02/2026'` → `null`; `'abc'` → `null`; `''` → `''`.
  - `hanHienHanh`:
    - một lần: `{thoiHanThucHien: '2026-06-30'}` với `homNay '2026-12-01'` → `{han: '2026-06-30', dinhKy: false}`;
    - `{chuKyHan: 'Quý', thoiHanThucHien: '2030-12-31'}`:
      - `homNay '2026-12-01'` → `han '2026-12-31'`, `nhanKy 'Quý IV/2026'`;
      - `'2027-01-01'` → `'2027-03-31'`;
      - `'2026-03-31'` → `'2026-03-31'`;
    - `{chuKyHan: 'Tháng'}`, `'2028-02-10'` → `'2028-02-29'`;
    - `{chuKyHan: '6 tháng'}`, `'2026-07-01'` → `'2026-12-31'`;
    - `{chuKyHan: 'Năm', thoiHanThucHien: '2026-12-31'}`, `'2027-01-02'` → `hetTheoDoi true`, `han ''`.
  - `nhanDonVi`: với danh mục gieo, `'DV03'`, `'pvhxh'`, `' PVHXH '`, `'ttcưdvc'`, `'mn lộc an'.normalize('NFD')` → đúng mã; `'Công an'` → `ma null`, `goiY` chứa `'CAX'`.
  - `ganNguoiPhuTrach`: một CV có `['CDS']` → người đó; hai người cùng `CDS` → `null`; người `Khóa` không tính.
  - `kiemTra`:
    - Mỗi lỗi L1–L7, L10, L12 và nhắc N1–N6 có một ca, assert đúng `ma`.
    - L3 có thêm ca ô chủ trì `'DV02; DV03'`, thông báo chứa "tách thành nhiều dòng".
    - L5: chủ trì `DV03`, phối hợp `'PKT, PVHXH'` → L5.
    - Việc phát sinh chỉ có tên, lĩnh vực, hạn → `loi` rỗng.
    - Nhiệm vụ một lần với `thoiHanThucHien '2026-01-01'`, `laMoi true`, `homNay '2026-12-01'` → nhắc N3, không lỗi.
- [ ] **Bước 2:** `npm test` → các test mới FAIL (module chưa có).
- [ ] **Bước 3:**
  - Viết `NhiemVuThuan.gs`.
  - Thêm 3 cột vào `NhiemVu` trong `SoDo.gs` theo Global Constraints.
  - Thêm `thuan/NhiemVuThuan.gs` vào `filePushOrder` (sắp xếp như các file thuần khác).
  - Test `SoDo.test.js`: `SoDo.cot('NhiemVu', 'chuKyHan').tuyChon` đúng bốn giá trị; thứ tự cột cũ là dãy con của cột mới.
- [ ] **Bước 4:** `npm test` → đạt.
- [ ] **Bước 5:** Commit `feat: module thuần nhiệm vụ — ngày, hạn hiện hành, đơn vị, người phụ trách, kiểm tra`.

### Task 2: `NhiemVuThuan` — kế hoạch nhập file và Việc của tôi

**Files:** Modify `gas/thuan/NhiemVuThuan.gs`, `gas/test/NhiemVuThuan.test.js`

**Interfaces — Consumes:** Task 1.

**Produces:**
- `COT_VAN_BAN = ['soKyHieu', 'ngayBanHanh', 'capBanHanh', 'coQuanBanHanh', 'trichYeu', 'loaiVanBan', 'phamViGiaiDoan', 'linkFile', 'maChuongTrinh']`
- `COT_NHIEM_VU = ['sttTrongVanBan', 'tenNhiemVu', 'linhVucThucHien', 'coQuanChuTri', 'coQuanPhoiHop', 'sanPhamDauRa', 'thoiHanGoc', 'thoiHanThucHien', 'chuKyHan', 'mucDoUuTien', 'noiDung', 'chuyenVien', 'maNhiemVu', 'ghiChuClaude']`
- `TEN_COT`: `{khóa: tên cột tiếng Việt}` cho hai danh sách trên.
- `timVanBan(vb, dsVanBan) -> maVanBan | null`: khớp `soKyHieu` (bỏ mọi khoảng trắng, chữ thường) và năm của `ngayBanHanh`.
- `keHoachNhap(vanBan, dong, nc) -> {vanBan: {moi, maVanBan, banGhi, thayDoi}, them, sua, giuNguyen, loi, nhac, vangMat, ganNguoi}`:
  - `nc` = như `kiemTra` cộng `{dsVanBan, dsNhiemVu}`;
  - `them`: bản ghi chưa có mã, có `nguon: 'KE_HOACH'`, `nhapTu: 'excel'`, `trangThai: 'CHUA_TRIEN_KHAI'`, `trangThaiXacNhan: 'da_xac_nhan'`, `chuongTrinhLienQuan` khi có;
  - `sua`: `[{ma, thayDoi}]`, chỉ cột trong `COT_NHIEM_VU` (trừ `maNhiemVu`, `ghiChuClaude`) và `chuongTrinhLienQuan`; `chuyenVien` trống không vào `thayDoi`;
  - `vangMat`: mã nhiệm vụ của văn bản đã có mà file không có (N7);
  - `ganNguoi`: `[{dong, maNguoiDung}]`.
- `viecCuaToi(dsNhiemVu, toi, homNay, dsTrangThai) -> {ds, quaHan, denHan3}`:
  - `toi = {maNguoiDung, email}`;
  - `ds` sắp theo `han` tăng dần, mỗi phần tử có thêm `_han`, `_nhanKy`, `_quaHan`, `_denHan`;
  - bỏ nhiệm vụ đã kết thúc hoặc `ngungTheoDoi`.

- [ ] **Bước 1: Test thất bại:**
  - Văn bản mới: 3 dòng → `vanBan.moi true`, `them.length 3`, mỗi bản ghi có `nguon 'KE_HOACH'`, `nhapTu 'excel'`.
  - Văn bản `09/KH-UBND` ngày `2026-01-10` đã có; file ghi `09 / kh-ubnd` ngày `2026-02-01` → khớp. Cùng số nhưng ngày `2027-01-05` → `moi true`.
  - Nhập lại:
    - dòng đổi `thoiHanThucHien` → `sua` 1 với đúng một khóa;
    - dòng giống hệt → `giuNguyen`;
    - dòng có `chuyenVien` trống, bản đang có `chuyenVien 'ND-0002'` → không có khóa `chuyenVien` trong `thayDoi`;
    - nhiệm vụ đang có `trangThai 'DANG_THUC_HIEN'`, `phanTram 40` → không xuất hiện trong `thayDoi`.
  - Nhiệm vụ của văn bản đã có mà file không có → `vangMat` chứa mã đó, `nhac` có N7.
  - L8: hai dòng STT `'5'` → lỗi ở dòng thứ hai. L11: `maNhiemVu 'NV-2026-9999'` không có → lỗi. L9: văn bản thiếu `ngayBanHanh` → lỗi `dong 0`.
  - N4: hai dòng cùng tên → nhắc.
  - `viecCuaToi`:
    - 4 nhiệm vụ của mình: một quá hạn, một hạn trong 2 ngày, một định kỳ Quý (homNay `2026-12-29`), một đã `HOAN_THANH`;
    - một của người khác;
    - kết quả: `ds.length 3`, `quaHan 1`, `denHan3 2`, phần tử đầu là nhiệm vụ quá hạn.
- [ ] **Bước 2:** `npm test` → FAIL.
- [ ] **Bước 3:** Viết `COT_*`, `TEN_COT`, `timVanBan`, `keHoachNhap`, `viecCuaToi`. Mỗi dòng gọi `kiemTra` của Task 1, rồi dồn `loi`/`nhac` kèm `dong`.
- [ ] **Bước 4:** `npm test` → đạt.
- [ ] **Bước 5:** Commit `feat: module thuần nhiệm vụ — kế hoạch nhập file, Việc của tôi`.

### Task 3: `KhoDuLieu.ghiLo` cấp loạt mã tự sinh

**Files:** Modify `gas/ketnoi/KhoDuLieu.gs`, `gas/test/KetNoi.test.js`

**Interfaces — Produces:**
- `ghiLo(tenBang, lo, phien, canCu, tuyChon)` nhận thêm `tuyChon.capMa = true` cho bảng không phải `TU_NHAP`:
  - mỗi dòng `them` thiếu khóa chính được cấp mã liên tiếp theo `MaSo.sinh`;
  - đọc `BoDem` một lần; chỉ ghi `BoDem` sau khi dữ liệu đã ghi xong;
  - trả `{soThem, soSua, maThem: [mã theo thứ tự them]}`.
- Bảng không phải `TU_NHAP` mà không có `capMa` vẫn báo lỗi như cũ.

- [ ] **Bước 1: Test thất bại:**
  - Ghi lô 3 nhiệm vụ vào `NhiemVu` với `capMa` → `maThem` là `NV-<năm>-0001..0003`. Tiếp theo `themDong` một nhiệm vụ → `NV-<năm>-0004`.
  - Một khóa (`lockCount` tăng 1).
  - Lô có một dòng lỗi (lĩnh vực lạ) → ném `DU_LIEU_KHONG_HOP_LE`, không ghi dòng nào, `BoDem` không đổi.
- [ ] **Bước 2:** `npm test` → FAIL.
- [ ] **Bước 3:** Viết phần cấp mã trong `ghiLo` (hàm nội bộ `_capLoatMa(tenBang, n) -> {ma: [], luu: function}`).
- [ ] **Bước 4:** `npm test` → đạt (cả các test `ghiLo` cũ).
- [ ] **Bước 5:** Commit `feat: ghiLo cấp loạt mã tự sinh trong một lần khóa`.

### Task 4: Lớp kết nối `NhiemVuGas`, quyền, thiết lập

**Files:**
- Create: `gas/ketnoi/NhiemVuGas.gs`
- Modify: `gas/Main.gs` (thêm `NhiemVuGas.HANDLERS` vào danh sách), `gas/thuan/PhanQuyen.gs`, `.clasp.json` (`ketnoi/NhiemVuGas.gs`), `gas/test/KetNoi.test.js`, `gas/test/DieuPhoi.test.js`

**Interfaces — Consumes:** Task 1–3.

**Produces (action):**
- `nhiemVu.doc({}) -> {nhiemVu, danhMuc, toi}`:
  - `danhMuc` = `{donVi, linhVuc, trangThai, vanBan, chuongTrinh, nguoiPhuTrach}`;
  - `nguoiPhuTrach` chỉ có `{maNguoiDung, hoTen, email, vaiTro, linhVucPhuTrach, trangThai}`, không cột ẩn;
  - `toi` = `{maNguoiDung, email, vaiTro, gioiHanLinhVuc}`;
  - `DONVI` (không có vai trò khác) chỉ nhận nhiệm vụ có `coQuanChuTri` hoặc `coQuanPhoiHop` thuộc `danhSachDonVi`.
- `nhiemVu.luu({banGhi, maNhiemVu?, canCu}) -> {nhiemVu, nhac}`:
  - không có `maNhiemVu` thì thêm (`nguon` lấy từ `banGhi.nguon`, `nhapTu 'tay'`);
  - có lỗi thì ném `DU_LIEU_KHONG_HOP_LE`, kèm `chiTiet = loi`.
- `nhiemVu.nhap({vanBan, dong, cheDo, canCu})`:
  - xem trước → `{kiemTra: {hopLe, loi, nhac}, keHoach: {soThem, soSua, giuNguyen}, vanBan: {moi, maVanBan}, chiTietSua, vangMat, ganNguoi}`;
  - ghi → `{maVanBan, soThem, soSua, giuNguyen}`;
  - ghi trong một khóa: thêm hoặc sửa văn bản (`themDong` / `capNhatDong` `DM_VanBan`), rồi `ghiLo('NhiemVu', …, {capMa: true, thamChieuThem: {DM_VanBan: [mã]}})`.
- `nhiemVu.capNhatTienDo({maNhiemVu, trangThai, phanTram, ketQua, vuongMac, canCu})`:
  - trạng thái phải áp dụng cho Nhiệm vụ và không phải "Kết thúc";
  - `phanTram` 0–100.
- `nhiemVu.ketThuc({maNhiemVu, kieu: 'HOAN_THANH' | 'HUY' | 'NGUNG', lyDo})`: `lyDo` bắt buộc; giá trị ghi theo spec 7.5.
- `nhiemVu.moLai({maNhiemVu, lyDo})`: `ngungTheoDoi false`, `trangThai 'DANG_THUC_HIEN'`, `lyDoKetThuc = lyDo`.
- Mọi action ghi: người chỉ có `CHUYENVIEN` mà nhiệm vụ ngoài `linhVucPhuTrach` → `KHONG_CO_QUYEN` (L12 khi nhập file).

- [ ] **Bước 1: Test thất bại** (`KetNoi.test.js`, dùng `quanTri`, `goi`, `docMoi`):
  - nhập xem trước 3 dòng, không ghi;
  - ghi → `NV-<năm>-0001..0003`, `DM_VanBan` có một dòng, nhật ký 3 dòng `THEM` căn cứ `Nhập kế hoạch 09/KH-UBND`;
  - nhập lại sau khi `capNhatTienDo` một nhiệm vụ (`DANG_THUC_HIEN`, 40) và đổi hạn nhiệm vụ khác → `soSua 1`, trạng thái và phần trăm giữ nguyên;
  - `luu` việc phát sinh ba trường → được; nhiệm vụ kế hoạch thiếu chủ trì → `DU_LIEU_KHONG_HOP_LE` có L3;
  - `ketThuc` thiếu lý do → lỗi; `HOAN_THANH` → `phanTram 100`, `hoanThanhLuc`; `moLai` → `DANG_THUC_HIEN`;
  - tài khoản chỉ `CHUYENVIEN` lĩnh vực `CDS`: `luu` nhiệm vụ `CCHC` → `KHONG_CO_QUYEN`; nhập file có một dòng `CCHC` → lỗi L12 đúng dòng;
  - tài khoản `DONVI` của `DV03`: `nhiemVu.doc` chỉ nhận nhiệm vụ có `DV03`;
  - `danhMuc.nguoiPhuTrach` không có khóa `matKhauBam`;
  - `ThietLap`: bảng `NhiemVu` đã có dữ liệu theo tiêu đề cũ → chạy lại thiết lập chèn 3 cột, giữ dữ liệu.
  - `DieuPhoi.test.js`: sáu action có trong bảng quyền đúng vai trò.
- [ ] **Bước 2:** `npm test` → FAIL.
- [ ] **Bước 3:** Viết `NhiemVuGas.gs` (khuôn như `ChiTieuGas.gs`; tham chiếu lười `KhoDuLieu`; hôm nay lấy bằng `Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd')`); đăng ký handler; thêm quyền; thêm file vào `filePushOrder`.
- [ ] **Bước 4:** `npm test` → đạt.
- [ ] **Bước 5:** Commit `feat: API nhiệm vụ — đọc, lưu, nhập file, cập nhật tiến độ, kết thúc, mở lại`.

### Task 5: Màn Nhiệm vụ (danh sách, chi tiết, biểu mẫu, cập nhật, kết thúc)

**Files:**
- Create:
  - `web/js/thuan/NhiemVuThuan.js` (bản chép, sinh bằng `scripts/dong-bo-thuan.mjs`);
  - `scripts/dong-bo-thuan.mjs`;
  - `web/js/nhiem-vu.js`;
  - `web/test/nhiem-vu.test.mjs`.
- Modify:
  - `web/index.html` (thêm hai script);
  - `web/js/app.js` (tuyến `#/nhiem-vu`, menu "📋 Nhiệm vụ", mọi vai trò);
  - `web/test/may-chu-gia.mjs` (6 handler giả dùng `T.NhiemVuThuan`, cấp mã `NV-2026-xxxx`);
  - `package.json` (`"dong-bo-thuan": "node scripts/dong-bo-thuan.mjs"`);
  - `gas/test/NhiemVuThuan.test.js` (test bản chép giống hệt bản gốc).

**Interfaces — Consumes:** Task 4. Trên trình duyệt, `window.NhiemVuThuan` là module Task 1–2.

**Produces:** `HTTD3.nhiemVu.ve(goc, trangThai)`, `HTTD3.nhiemVu.lamMoi()`.

**`data-test`:**
- màn: `man-nhiem-vu`; danh sách: `ds-nhiem-vu` (mỗi dòng `data-ma`);
- lọc: `loc-ke-hoach`, `loc-linh-vuc`, `loc-don-vi`, `loc-nguoi`, `loc-han`, `o-tim`;
- nút: `nut-nhap-file`, `nut-them-ke-hoach`, `nut-them-phat-sinh`;
- tấm chi tiết: `tam-nhiem-vu`, `nut-sua`, `nut-cap-nhat`, `nut-ket-thuc`, `nut-mo-lai`;
- biểu mẫu: `bieu-mau-nhiem-vu`; lỗi trong biểu mẫu: `loi-bieu-mau` (mỗi `li` có `data-ma` là mã L/N).

- [ ] **Bước 1: Test thất bại** (`nhiem-vu.test.mjs`, nạp sẵn dữ liệu qua `mc.goiThang('nhiemVu.nhap', …)`):
  - Danh sách: 3 nhiệm vụ; một nhiệm vụ định kỳ hiện "Quý IV/2026".
  - Lọc lĩnh vực → còn đúng số dòng.
  - Ô tìm khớp theo tên.
  - Biểu mẫu nhiệm vụ kế hoạch:
    - bỏ trống chủ trì, bấm Lưu → `loi-bieu-mau li[data-ma="L3"]` hiện ngay, máy chủ giả chưa nhận `nhiemVu.luu`;
    - chọn chủ trì PVHXH và phối hợp có PVHXH → L5.
  - Việc phát sinh ba trường → lưu được, dòng mới có trong danh sách.
  - Cập nhật tiến độ 40% → chi tiết hiện 40%.
  - Kết thúc → Hoàn thành không ghi lý do → nút xác nhận khóa; ghi lý do → nhiệm vụ hiện trạng thái Hoàn thành; Mở lại → Đang thực hiện.
  - Tài khoản chỉ CHUYENVIEN lĩnh vực CDS: không thấy `nut-sua` trên nhiệm vụ CCHC.
  - Ở 390 px không cuộn ngang trang.
  - `NhiemVuThuan.test.js`: `fs.readFileSync(web/js/thuan/NhiemVuThuan.js)` giống hệt `gas/thuan/NhiemVuThuan.gs`.
- [ ] **Bước 2:** `npm run test:all` → FAIL.
- [ ] **Bước 3:** Viết `dong-bo-thuan.mjs` (chép nguyên văn), chạy nó, viết `nhiem-vu.js`, các handler giả, tuyến, menu.
- [ ] **Bước 4:** `npm run test:all` → đạt. Chụp màn danh sách và biểu mẫu ở 390 px và 1280 px (deviceScaleFactor 1) để tự xem.
- [ ] **Bước 5:** Commit `feat: màn Nhiệm vụ — danh sách, chi tiết, biểu mẫu, cập nhật tiến độ, kết thúc`.

### Task 6: Màn Nhập nhiệm vụ và màn Việc của tôi

**Files:**
- Create: `web/js/nhap-nhiem-vu.js`, `web/js/viec-cua-toi.js`, `web/test/nhap-nhiem-vu.test.mjs`, `web/test/viec-cua-toi.test.mjs`
- Modify: `web/index.html`, `web/js/app.js` (tuyến `#/nhiem-vu/nhap` cho QUANTRI, CHUYENVIEN, ẩn menu; `#/viec-cua-toi` menu "✅ Việc của tôi" cho QUANTRI, CHUYENVIEN; sau đăng nhập người có `CHUYENVIEN` vào `#/viec-cua-toi`), `web/test/may-chu-gia.mjs`

**Interfaces — Consumes:**
- Task 4 `nhiemVu.nhap`, `nhiemVu.doc`;
- `HTTD3.nhapChiTieu.taiSheetJS`, `docSheet`;
- `NhiemVuThuan.COT_VAN_BAN`, `COT_NHIEM_VU`, `TEN_COT`, `viecCuaToi`.

**`data-test`:**
- màn Nhập: `man-nhap-nhiem-vu`, `chon-file`, `o-canCu`, `tom-tat` (chữ "Thêm N · Sửa M · Giữ nguyên K"), `loi-nhap` và `nhac-nhap` (mỗi `li` bắt đầu "Dòng <dòng Excel>:"), `chi-tiet-sua`, `vang-mat`, `nut-ghi`, `nut-tai-mau`;
- màn Việc của tôi: `man-viec-cua-toi`, `o-qua-han`, `o-den-han`, `o-cho-xac-nhan`, `o-can-nhac`, `ds-viec`.

- [ ] **Bước 1: Test thất bại:**
  - **Nhập:**
    - file tạo trong test bằng gói `xlsx` (sheet `VanBan`, `NhiemVu`, dòng 1 khóa, dòng 2 tên cột), 20 dòng, 2 dòng lỗi (đơn vị lạ ở dòng Excel 5; chủ trì trùng phối hợp ở dòng Excel 9) → `loi-nhap` có đúng "Dòng 5:", "Dòng 9:", `nut-ghi` khóa;
    - file sửa → "Thêm 20", ghi → thông báo "Đã nhập 20 nhiệm vụ";
    - file thiếu sheet `NhiemVu` → thông báo lỗi chứa "NhiemVu", không gọi máy chủ;
    - `nut-tai-mau` tải về file có sheet `VanBan`, `NhiemVu`, `HuongDan`, dòng 1 đúng `COT_NHIEM_VU`.
  - **Việc của tôi** (đặt hôm nay của trang bằng `page.clock` là `2026-12-29`):
    - `o-qua-han` = 1, `o-den-han` = 2;
    - bấm `o-qua-han` → `ds-viec` còn 1 dòng;
    - `o-cho-xac-nhan` ghi "Có ở đợt 2b".
  - **Đăng nhập** tài khoản CHUYENVIEN → vào `#/viec-cua-toi`.
- [ ] **Bước 2:** `npm run test:all` → FAIL.
- [ ] **Bước 3:** Viết hai màn (khuôn màn Nhập bộ chỉ tiêu); mẫu trống sinh bằng `XLSX.utils.aoa_to_sheet`; hôm nay lấy theo `Asia/Ho_Chi_Minh` (`Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Ho_Chi_Minh'})`).
- [ ] **Bước 4:** `npm run test:all` → đạt; chụp hai màn ở 390 px và 1280 px.
- [ ] **Bước 5:** Commit `feat: màn Nhập nhiệm vụ và Việc của tôi`.

### Task 7: Script lập file nhiệm vụ cho Claude

**Files:** Create `scripts/chuyen-doi/nhiem_vu_mau.py`; Modify `scripts/chuyen-doi/test_chuyen_doi.py`

**Interfaces — Consumes:** `NhiemVuThuan.COT_VAN_BAN`, `COT_NHIEM_VU`, `TEN_COT`, `keHoachNhap` (gọi qua `node`, như `mau_chuan.py` đọc sơ đồ); danh mục gieo `DuLieuGieo.BANG`.

**Produces:**
- `quy_doi_thoi_han(nguyen_van: str, ngay_ket_thuc: str) -> tuple[str, str]`: trả `(thoiHanThucHien, chuKyHan)` theo bảng spec 5.2; không nhận ra → `('', '')`.
- `bung_don_vi(chu: str, ds_don_vi: list[dict]) -> tuple[list[str], str]`: trả `(danh sách mã chủ trì, ghi chú)` theo bảng 5.5; nhận cả tên viết tắt, tên đầy đủ, mã; không nhận ra → `([], 'Chưa khớp đơn vị: …')`.
- `tach_dong(dong: dict, ds_don_vi) -> list[dict]`: một dòng nhiều chủ trì → nhiều dòng, STT thêm hậu tố theo Global Constraints, bỏ chủ trì của dòng khỏi phối hợp.
- `ghi(duong_dan, van_ban: dict, dongs: list[dict])`: sheet `VanBan`, `NhiemVu`, `HuongDan`, mọi ô định dạng `@`.
- `kiem_tra(van_ban, dongs) -> dict`: chạy `keHoachNhap` với danh mục gieo, trả `{loi, nhac}`.

- [ ] **Bước 1: Test thất bại** (ca `nhiệm vụ: quy đổi hạn, bung và tách đơn vị, ghi và kiểm tra`):
  - `quy_doi_thoi_han`:
    - `'Quý II/2026'` → `('2026-06-30', '')`;
    - `'Trước ngày 15/3/2026'` → `('2026-03-15', '')`;
    - `'Thường xuyên'` với kết thúc `'2026-12-31'` → `('2026-12-31', 'Quý')`;
    - `'Hằng tháng'` → `(…, 'Tháng')`;
    - `'Giai đoạn 2026–2030'` → `('2030-12-31', '')`.
  - `bung_don_vi`:
    - `'UBND các ấp'` → 11 mã `AP…`;
    - `'Các phòng chuyên môn'` → `['DV01', 'DV02', 'DV03']`;
    - `'Phòng KT; Phòng VH-XH'` → `['DV02', 'DV03']`;
    - `'Các cơ quan, đơn vị'` → `([], …)` có ghi chú.
  - `tach_dong` dòng STT `'5'`, chủ trì 11 ấp → 11 dòng `5a`…`5k`.
  - `ghi` rồi đọc lại: dòng 1 sheet `NhiemVu` đúng `COT_NHIEM_VU`.
  - `kiem_tra` file 3 dòng đúng → `loi` rỗng; thêm dòng chủ trì `'DV99'` → có L3.
- [ ] **Bước 2:** `python3 -I scripts/chuyen-doi/test_chuyen_doi.py` → ca mới LỖI.
- [ ] **Bước 3:** Viết `nhiem_vu_mau.py`.
- [ ] **Bước 4:** Test Python và `npm run test:all` → đạt.
- [ ] **Bước 5:** Commit `feat: script lập file nhiệm vụ — quy đổi hạn, bung và tách đơn vị, tự kiểm tra`.

### Task 8: Tài liệu vận hành, nghiệm thu, bàn giao

**Files:** Create `docs/van-hanh/09-nghiem-thu-giai-doan-2a.md`, `docs/van-hanh/10-giao-nhiem-vu.md`; Modify `docs/van-hanh/02-trien-khai-apps-script.md`, `BAN_GIAO.md`

**Nội dung:**
- **Tài liệu 10** (hướng dẫn):
  - gửi kế hoạch cho Claude;
  - nhận file;
  - nhập, xem trước, xử lý lỗi theo bảng L1–L12 (mỗi mã một dòng "nghĩa là gì, sửa thế nào");
  - biểu mẫu;
  - cập nhật tiến độ, kết thúc, mở lại;
  - Việc của tôi;
  - quy đổi thời hạn;
  - tách và bung đơn vị.
- **Tài liệu 09:** bảng kiểm 8 mục theo spec mục 10, mẫu như tài liệu 07, 08.
- **Tài liệu 02 Phần 6:** đoạn "Cập nhật giai đoạn 2a": `clasp push`, chạy lại `chayThietLapLanDau` (log "Đã bổ sung 3 cột cho NhiemVu"), `chayKiemTraThietLap`, triển khai phiên bản mới.
- **`BAN_GIAO.md`:** cập nhật mục 2, 3, 6.

- [ ] **Bước 1:** Viết, đối chiếu từng tên nút, `data-test`, thông báo với mã đã viết ở Task 5, 6.
- [ ] **Bước 2:** `npm run test:all` và test Python → đạt.
- [ ] **Bước 3:** Commit `docs: hướng dẫn giao nhiệm vụ, nghiệm thu giai đoạn 2a, cập nhật bàn giao`.
