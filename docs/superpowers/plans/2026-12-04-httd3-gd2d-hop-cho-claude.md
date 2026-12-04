# Đợt 2d — Cổng Claude: Hộp chờ trên Google Sheets — Kế hoạch thực hiện

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Claude nối một phiếu JSON vào sheet `HopCho` của file `HTTD3_HopThuClaude`; lịch Apps Script 5 phút kiểm tra bằng bộ kiểm tra 2a rồi ghi nhiệm vụ ở trạng thái chờ xác nhận, ghi kết quả vào chính dòng đó; Mr. Nobody xác nhận hoặc bỏ trên giao diện.

**Architecture:** Lớp thuần mới `HopChoThuan` (đọc hợp đồng, ánh xạ, kiểm tra, dựng kết quả, dựng sheet `DanhMuc`) dùng lại `NhiemVuThuan`. Lớp kết nối mới `HopChoGas` (lịch 5 phút, đọc/ghi file hộp chờ, ghi `NhiemVu`/`YeuCauDauVao`/`HopThuClaude` qua `KhoDuLieu`). API xác nhận đặt trong `NhiemVuGas`; giao diện sửa `viec-cua-toi.js`, `nhiem-vu.js`. File hộp chờ nằm ngoài `SoDo.FILE` nên không vào sao lưu đêm.

**Tech Stack:** Google Apps Script (V8), Node `node:test` với dịch vụ giả `gas/test/_gia.js`, vanilla JS, Playwright, Python không đổi.

**Spec:** `docs/superpowers/specs/2026-12-04-httd3-cong-claude-hop-cho-sheets-design.md` (bản 0.3). Đọc kèm thiết kế 2a `docs/superpowers/specs/2026-12-01-httd3-gd2a-giao-nhiem-vu-design.md` (bộ kiểm tra L1–L12, N1–N7).

## Global Constraints

- Quy tắc `CLAUDE.md`: commit `Claude <noreply@anthropic.com>` kèm hai dòng ghi công; không tên mô hình trong mã; không ghi ID file, tên thật, email vào kho; làm trên nhánh `gd2d-cong-claude-hop-cho`; không gộp `main`, không đẩy khi chưa có đồng ý rõ.
- Kiểm thử trước khi báo xong: `npm run test:all` và `python3 -I scripts/chuyen-doi/test_chuyen_doi.py`. Sửa `gas/thuan/NhiemVuThuan.gs` xong phải chạy `npm run dong-bo-thuan`.
- Tên cố định: file `HTTD3_HopThuClaude`; Script Property `ID_HTTD3_HopThuClaude`; sheet `HopCho`, `DanhMuc`; hàm lịch toàn cục `xuLyHopCho`, mỗi 5 phút.
- Cột `HopCho` đúng thứ tự: `maPhieu`, `thoiDiemGhi`, `nguonPhieu`, `hopDongJson`, `trangThai`, `thoiDiemXuLy`, `maDaCap`, `loiCanhBao`. Dòng 1 mã cột, dòng 2 tên cột, dữ liệu từ dòng 3.
- Cột `DanhMuc`: `loai`, `ma`, `ten`, `tenDayDu`, `nhom`, `dangHoatDong`, `capNhatLuc`; `loai` ∈ `DON_VI`, `LINH_VUC`, `MUC_DO_UU_TIEN`, `LOAI_SAN_PHAM`, `LOAI_NGUON_PHAT_SINH`, `CHUONG_TRINH`.
- `trangThai` phiếu: `CHO_NHAP` (Claude ghi) → `DA_NHAP` / `CANH_BAO` / `LOI`. `nguonPhieu` ∈ `QLVB`, `CHUOI_VB`, `CHAT`.
- `maPhieu` khớp `^CL-\d{8}-\d{6}-[0-9A-Za-z]{2,}$`, dùng một lần (kể cả phiếu `LOI`).
- `hopDongJson` tối đa 50.000 ký tự; `phienBanHopDong` ∈ {1, 2}; tối đa 50 nhiệm vụ một phiếu.
- Mã lỗi/nhắc: L1–L12, N1–N7 giữ nghĩa 2a; thêm H1–H4, L13, N8, N9 (spec 9.3); thêm **N10** (nhắc) "Phiếu được hoàn tất sau lần chạy bị dừng; kiểm tra lại yêu cầu đầu vào".
- `maDaCap`: JSON `[{"viTri", "maNgoai", "maNhiemVu", "daCo"?}]`; `loiCanhBao`: JSON `[{"viTri", "maNgoai", "ma", "khoa", "thongBao"}]`; `viTri` từ 1, `0` = cả phiếu / văn bản nguồn.
- Nhiệm vụ do Claude tạo: `nhapTu = claude`, `trangThai = CHO_XAC_NHAN`, `trangThaiXacNhan = cho_xac_nhan`, `maLienKet = maNgoai`, `maPhieuClaude = maPhieu`, `ghiChuClaude`, `taoBoi = claude`. Chống trùng `maNgoai` chỉ so với nhiệm vụ `nhapTu = claude`.
- Xác nhận: `da_xac_nhan`, trạng thái `CHO_XAC_NHAN` → `CHUA_TRIEN_KHAI`, ghi `xacNhanBoi` (email người bấm), `xacNhanLuc`. Bỏ: bắt lý do, `trangThaiXacNhan = bo`, `trangThai = HUY`, `lyDoKetThuc = lý do`.
- Mỗi lần chạy lịch xử lý tối đa 20 phiếu, cũ trước. Không có phiếu `CHO_NHAP` và không cần chép `DanhMuc` thì không lấy khóa, thoát ngay.
- Văn bản nguồn: loại mặc định `Công văn`; `maQLVB` ghi vào `ghiChu` của `DM_VanBan` dạng `Mã QLVB: <mã>`.

## Review Focus

1. **Sheets tự đổi kiểu ô Claude ghi:** `thoiDiemGhi` thành Date, `maPhieu`/`trangThai` có khoảng trắng hoặc chữ thường (`cho_nhap `) → vẫn xử lý đúng. Test: Task 4.
2. **Người sắp xếp/xóa dòng HopCho giữa lúc đọc và lúc ghi kết quả** → kết quả ghi đúng dòng có `maPhieu` đó (tìm lại ngay trước khi ghi); không còn dòng thì chỉ ghi nhật ký `HopThuClaude`. Test: Task 4.
3. **Hợp đồng bọc trong khối mã** (```` ```json … ``` ````) hoặc có khoảng trắng/BOM đầu chuỗi → bỏ khoảng trắng/BOM; khối mã báo H2 với thông báo "bỏ dấu ```". Test: Task 3.
4. **Hai nhiệm vụ cùng `maNgoai` trong một phiếu** → lỗi L11 ở nhiệm vụ sau, phiếu `LOI`. Test: Task 3.
5. **Phiếu quá lớn** (hơn 50 nhiệm vụ, hoặc chuỗi quá 50.000 ký tự) → H4/H2 kèm lời "chia thành nhiều phiếu", không chạy chậm tới giới hạn 6 phút. Test: Task 3.

---

### Task 1: Chặn chữ thành công thức khi ghi Sheets

**Files:**
- Modify: `gas/thuan/Bang.gs` (`thanhDong`), `gas/ketnoi/KhoDuLieu.gs` (`_ghiDong`, `_ghiKhoi`), `gas/test/_gia.js` (`Range.setValues`)
- Test: `gas/test/Bang.test.js`, `gas/test/KetNoi.test.js`

**Interfaces:**
- Produces: `Bang.thanhDong(tenBang, banGhi)` trả ô chữ bắt đầu bằng `=`, `+`, `-`, `@` thành `"'" + giá trị`; `Bang.CAN_NHAY_DON = /^[=+\-@]/`. `KhoDuLieu` đặt định dạng `'General'` cho riêng ô có giá trị bắt đầu bằng `'`, các ô khác giữ như cũ (`'@'` cho cột chữ).

- [ ] **Bước 1: Dịch vụ giả mô phỏng Sheets:** trong `_gia.js`, `Range.setValues` lưu chuỗi bắt đầu bằng `'` thành phần sau dấu `'`; chuỗi bắt đầu bằng `=`, `+`, `-`, `@` (không có `'`) lưu thành `'#ERROR!'`.
- [ ] **Bước 2: Test thất bại:**
  - `Bang.test.js` — `thanhDong('NhiemVu', {tenNhiemVu: '- Báo cáo', noiDung: '+ ý', sanPhamDauRa: '=1+1', ketQua: '@ai', sttTrongVanBan: '5a'})` → bốn ô đầu có tiền tố `'`, `'5a'` giữ nguyên; số, ngày `2026-12-31`, JSON `[...]` không đổi.
  - `KetNoi.test.js` — `'2d: ghi chữ bắt đầu bằng - + = @ giữ nguyên văn (themDong, capNhatDong, ghiLo)'`: thêm nhiệm vụ tên `- Báo cáo thử` qua `nhiemVu.luu`, sửa `noiDung` thành `+ ý`, nhập file có dòng tên `= Lập kế hoạch` → `docMoi` trả đúng nguyên văn, không có `#ERROR!`, không có `'`.
- [ ] **Bước 3:** `npm test` → các test mới **và** các test cũ dùng `loMau` (ô `- Tỉnh, thành phố`, `+ Bộ Công an`) FAIL với `#ERROR!`.
- [ ] **Bước 4:** Sửa `Bang.thanhDong` và định dạng ô trong `KhoDuLieu`.
- [ ] **Bước 5:** `npm run test:all` → PASS.
- [ ] **Bước 6:** Commit `fix: chữ bắt đầu bằng - + = @ không thành công thức khi ghi Sheets`.

### Task 2: Sơ đồ hai cột mới, lĩnh vực nhận tên, kiểm tra văn bản dùng chung, Việc của tôi đếm chờ xác nhận

**Files:**
- Modify: `gas/thuan/SoDo.gs`, `gas/thuan/NhiemVuThuan.gs`, `web/js/thuan/NhiemVuThuan.js` (sinh lại)
- Test: `gas/test/SoDo.test.js`, `gas/test/NhiemVuThuan.test.js`, `gas/test/KetNoi.test.js`

**Interfaces:**
- Produces:
  - `NhiemVu` thêm sau `lyDoKetThuc`: `c('maPhieuClaude', 'Mã phiếu Claude')`, `ta('ghiChuClaude', 'Ghi chú của Claude')`.
  - `NhiemVuThuan.kiemTraVanBan(vanBan, nc) -> {loi: [{dong: 0, ma, khoa, thongBao}], banGhi, maChuongTrinh, maVanBan, thayDoi}` — đúng phần văn bản đang nằm trong `keHoachNhap` (L9, chuẩn hóa `capBanHanh`/`loaiVanBan` theo `nc.tuyChon`, tìm văn bản cũ). Thêm `nc.loaiMacDinh` (mặc định `'Kế hoạch'`; hộp chờ truyền `'Công văn'`). `keHoachNhap` gọi hàm này, hành vi 2a không đổi.
  - `kiemTra` L2 nhận `maLinhVuc`, `tenLinhVuc`, `tenNgan` (không phân biệt hoa thường, NFC); `banGhi.linhVucThucHien` luôn là mã.
  - `viecCuaToi(...)` trả thêm `choXacNhan` (số), mỗi việc có `_choXacNhan` (true khi `trangThaiXacNhan === 'cho_xac_nhan'`).

- [ ] **Bước 1: Test thất bại:**
  - `SoDo.test.js`: hai cột mới đứng ngay sau `lyDoKetThuc`.
  - `NhiemVuThuan.test.js`:
    - `kiemTra` với `linhVucThucHien: 'Chuyển đổi số'`, `'cđs'`, `'CDS'` → không L2, `banGhi.linhVucThucHien === 'CDS'`; `'Đất đai'` → L2.
    - `kiemTraVanBan` thiếu ngày → L9 `dong: 0`; `nc.loaiMacDinh: 'Công văn'` → `banGhi.loaiVanBan === 'Công văn'`; văn bản cùng số + năm → `maVanBan` của văn bản cũ.
    - `viecCuaToi` có 1 việc `cho_xac_nhan` → `choXacNhan === 1`, `_choXacNhan === true`.
    - Mọi test `keHoachNhap` cũ vẫn đạt.
  - `KetNoi.test.js`: bảng `NhiemVu` kiểu 2a đã có dòng → chạy lại thiết lập chèn đúng hai cột, log "Đã bổ sung 2 cột cho NhiemVu".
- [ ] **Bước 2:** `npm test` → FAIL đúng các ca trên.
- [ ] **Bước 3:** Sửa `SoDo.gs`, `NhiemVuThuan.gs`; `npm run dong-bo-thuan`.
- [ ] **Bước 4:** `npm run test:all` → PASS.
- [ ] **Bước 5:** Commit `feat: NhiemVu thêm mã phiếu và ghi chú Claude; lĩnh vực nhận tên; kiểm tra văn bản dùng chung`.

### Task 3: Lớp thuần `HopChoThuan`

**Files:**
- Create: `gas/thuan/HopChoThuan.gs`, `gas/test/HopChoThuan.test.js`
- Modify: `.clasp.json` (thêm `thuan/HopChoThuan.gs` sau `thuan/DuLieuGieo.gs`)

**Interfaces:**
- Consumes: `NhiemVuThuan.kiemTra`, `kiemTraVanBan`, `nhanDonVi`, `chuanHoaNgay`, `tachDanhSach` (Task 2).
- Produces:
  - `HopChoThuan.COT_HOP_CHO`, `TEN_COT_HOP_CHO`, `COT_DANH_MUC`, `RE_MA_PHIEU`, `GIOI_HAN_KY_TU = 50000`, `GIOI_HAN_NHIEM_VU = 50`.
  - `docHopDong(chuoi) -> {hopDong: object|null, loi: [{viTri: 0, ma: 'H2'|'H3'|'H4', thongBao}]}`.
  - `keHoachPhieu(phieu, nc) -> {trangThai: 'LOI'|'CANH_BAO'|'DA_NHAP', loi, nhac, vanBan: {moi, maVanBan, banGhi}, them: [banGhi NhiemVu có __viTri], yeuCau: [{viTri, maDonVi, noiDung, hanCungCap}], boQua: [{viTri, maNgoai, maNhiemVu}]}`.
    - `phieu = {maPhieu, nguonPhieu, hopDongJson}`.
    - `nc` = ngữ cảnh `kiemTra` của 2a (`donVi, linhVuc, nguoiDung, chuongTrinh, homNay, tuyChon`) + `dsVanBan`, `dsNhiemVu`, `dsChiSo` (mảng mã), `maPhieuDaDung` (mảng).
    - `nc.tuyChon` có thêm `loaiSanPham`, `loaiNguonPhatSinh`, `nguon` (lấy từ sơ đồ ở Task 4).
  - `ketQuaDong(kq, maCap, bayGioIso) -> [trangThai, thoiDiemXuLy ('yyyy-mm-dd HH:mm'), maDaCap (chuỗi JSON), loiCanhBao (chuỗi JSON)]`; `maCap` = mảng mã `NV-…` theo thứ tự `them`.
  - `dongDanhMuc(dm, bayGioIso) -> mảng dòng 7 cột` từ `{donVi, linhVuc, chuongTrinh, tuyChon}`.

Quy tắc ánh xạ một nhiệm vụ của hợp đồng sang `NhiemVu`:
- Thiếu `nguon` thì `THUONG_XUYEN`; thiếu `loaiNguonPhatSinh` thì `van_ban`.
- `coQuanPhoiHop` là mảng hoặc chuỗi.
- `maNgoai` → `maLienKet`; `ghiChuClaude` giữ nguyên.
- `maChiSo` chỉ giữ mã có trong `nc.dsChiSo` (mã khác → N9).
- `lienKetNhiemVu` phải có trong `nc.dsNhiemVu` (không có → L11).
- `loaiSanPham`, `loaiNguonPhatSinh`, `nguon`, `mucDoUuTien` ngoài danh sách → L7 (không phân biệt hoa thường, chuẩn hóa về cách viết trong danh sách).

- [ ] **Bước 1: Test thất bại** (`HopChoThuan.test.js`, ngữ cảnh dựng từ `DuLieuGieo` như `NhiemVuThuan.test.js`):
  - Phiếu 3 nhiệm vụ hợp lệ (CCHC có người phụ trách, CDS không có) → `CANH_BAO` (N5 ở `viTri` 2), `them.length === 3`.
    - Mỗi bản ghi: `nhapTu 'claude'`, `trangThai 'CHO_XAC_NHAN'`, `trangThaiXacNhan 'cho_xac_nhan'`, `maPhieuClaude`, `maLienKet`, `ghiChuClaude`.
    - `vanBan.moi === true`, `vanBan.banGhi.loaiVanBan === 'Công văn'`, `ghiChu === 'Mã QLVB: 0000000'`.
  - Đơn vị chủ trì `Phòng Không Có` → `LOI`, lỗi `{viTri: 2, ma: 'L3'}` có gợi ý; `them` vẫn dựng nhưng `trangThai === 'LOI'`.
  - H1: `maPhieu` sai dạng; `maPhieu` có trong `maPhieuDaDung`.
  - H2: chuỗi không phải JSON; chuỗi 50.001 ký tự (thông báo có "chia thành nhiều phiếu"); khối mã ```` ```json ```` (thông báo có "bỏ dấu ```"). Có khoảng trắng hoặc BOM đầu chuỗi → đọc được.
  - H3: `phienBanHopDong: 3`. H4: `nhiemVu: []`; 51 nhiệm vụ.
  - Hợp đồng v1 (không `nguon`, không `loaiNguonPhatSinh`, không `maNgoai`) → hợp lệ, `nguon 'THUONG_XUYEN'`, `loaiNguonPhatSinh 'van_ban'`.
  - Lĩnh vực ghi `Chuyển đổi số` → `linhVucThucHien 'CDS'`.
  - `maNgoai` trùng một nhiệm vụ `nhapTu 'claude'` trong `dsNhiemVu` → N8, có trong `boQua` (kèm mã đã có), không có trong `them`. Cùng `maLienKet` nhưng `nhapTu 'excel'` → không N8.
  - Hai nhiệm vụ cùng `maNgoai` trong phiếu → L11 ở nhiệm vụ sau.
  - `maChiSo: ['CS-X']` khi `dsChiSo: []` → N9, bản ghi không có `maChiSo`.
  - `lienKetNhiemVu: 'NV-2026-9999'` → L11.
  - `yeuCauDauVao` đơn vị lạ → L13; thiếu nội dung → L13; `hanCungCap: '31/02/2026'` → L13.
  - `loaiSanPham: 'bao cao'` → L7; `loaiSanPham: 'BAO_CAO'` → hợp lệ, chuẩn hóa `bao_cao`.
  - Văn bản nguồn thiếu `ngayBanHanh` → L9 `viTri 0`. Văn bản cùng số + năm đã có trong `dsVanBan` → `moi === false`.
  - Tên nhiệm vụ `- Báo cáo` → giữ nguyên trong `them` (chặn công thức là việc của lớp ghi, Task 1).
  - `ketQuaDong`: `maDaCap` parse ra `[{viTri: 1, maNgoai: 'NV-20261203-01', maNhiemVu: 'NV-2026-0001'}, …]`, có thêm phần tử `daCo: true` cho `boQua`; `loiCanhBao` là JSON mảng.
  - `dongDanhMuc` trên danh mục gieo: 36 dòng `DON_VI`, 11 `LINH_VUC`, đủ 3 `MUC_DO_UU_TIEN`, 4 `CHUONG_TRINH`.
- [ ] **Bước 2:** `npm test` → FAIL ("HopChoThuan is not defined").
- [ ] **Bước 3:** Viết `HopChoThuan.gs` (không gọi `SpreadsheetApp`, không tự đọc dữ liệu; chỉ dùng `NhiemVuThuan`).
- [ ] **Bước 4:** `npm run test:all` → PASS.
- [ ] **Bước 5:** Commit `feat: lớp thuần hộp chờ — đọc hợp đồng, ánh xạ, kiểm tra, kết quả, danh mục`.

### Task 4: Lớp kết nối `HopChoGas`, thiết lập, lịch 5 phút, sheet `DanhMuc`

**Files:**
- Create: `gas/ketnoi/HopChoGas.gs`, `gas/test/HopCho.test.js`
- Modify:
  - `gas/ketnoi/ThietLap.gs` (tạo file, sheet, báo cáo, `kiemTraThietLap`);
  - `gas/ketnoi/LichDem.gs` (`caiDatLich` thêm `xuLyHopCho` mỗi 5 phút; `chayNgay` nhận `ten: 'hopCho'`);
  - `gas/ketnoi/DanhMucGas.gs` (đặt cờ khi thêm/sửa/ngừng `DM_DonVi`, `DM_LinhVuc`, `DM_ChuongTrinh`);
  - `gas/test/_gia.js` (`newTrigger(...).timeBased().everyMinutes(n)`, `Range.clearContent()`);
  - `gas/test/KetNoi.test.js` (ca kiểm lịch đổi mong đợi);
  - `.clasp.json` (thêm `ketnoi/HopChoGas.gs` trước `ketnoi/LichDem.gs`).

**Interfaces:**
- Consumes: Task 1–3; `KhoDuLieu.khoa`, `docBang`, `themDong`, `ghiLo` (`capMa`, `thamChieuThem`), `bayGioIso`.
- Produces:
  - `HopChoGas.xuLyHopCho() -> {soPhieu: number, ketQua: [{maPhieu, trangThai}], danhMuc: boolean}`;
  - `HopChoGas.ghiDanhMuc() -> số dòng`;
  - `HopChoGas.PHIEN_CLAUDE = {maNguoiDung: 'claude', email: 'claude', vaiTro: ['CLAUDE']}`;
  - hàm toàn cục `function xuLyHopCho()`;
  - Script Property `HOP_CHO_DANH_MUC_CU = '1'` (cờ), `HOP_CHO_DANH_MUC_NGAY = 'yyyy-mm-dd'`.

Thứ tự xử lý một phiếu, trong `KhoDuLieu.khoa`:
1. **Phục hồi lần chạy dở:** phiếu đã có nhiệm vụ mang `maPhieuClaude` này mà chưa có dòng nhật ký `HopThuClaude` → ghi kết quả `CANH_BAO` với mã đã có và N10, không ghi thêm nhiệm vụ.
2. `keHoachPhieu`.
3. `LOI` → không ghi dữ liệu.
4. Kiểm theo sơ đồ (`Bang.kiemTra`) văn bản, mọi nhiệm vụ, mọi yêu cầu, **trước khi ghi bất cứ gì**.
5. Ghi văn bản mới (`themDong 'DM_VanBan'`).
6. `ghiLo 'NhiemVu'` (`capMa`, `thamChieuThem: {DM_VanBan: [maVb]}`).
7. `ghiLo 'YeuCauDauVao'` (`capMa`, `thamChieuThem: {NhiemVu: maThem}`).
8. `themDong 'HopThuClaude'`: `maFile = maPhieu`, `tenFile = 'HopCho/' + nguonPhieu`, `ketQua` `OK`/`CANH_BAO`/`LOI`, `loi` = chữ tóm tắt.
9. Tìm lại dòng theo `maPhieu`, ghi 4 cột kết quả (định dạng `@`).

- [ ] **Bước 1: Test thất bại** (`HopCho.test.js`; helper `goi`, `thietLap`, `dangNhap` chép từ đầu `KetNoi.test.js`; Claude được mô phỏng bằng `sheet.appendRow([maPhieu, thoiDiem, nguon, json, 'CHO_NHAP'])`):
  - Thiết lập:
    - có `ID_HTTD3_HopThuClaude`; file nằm trong thư mục `HTTD3`; dòng 1 của `HopCho` đúng `COT_HOP_CHO`;
    - sheet `DanhMuc` có 36 dòng `DON_VI`;
    - lịch có `xuLyHopCho` mỗi 5 phút;
    - báo cáo thiết lập có dòng `File HTTD3_HopThuClaude: <id>`;
    - `kiemTraThietLap().thieu` rỗng; xóa property → thiếu `ID_HTTD3_HopThuClaude`.
  - Không có trong `SoDo.FILE`; `LichDem.saoLuuHangDem()` không sao lưu file hộp chờ.
  - Phiếu 3 nhiệm vụ hợp lệ → dòng thành `CANH_BAO`/`DA_NHAP`.
    - `maDaCap` có 3 mã `NV-…`; 3 nhiệm vụ đúng các trường Global Constraints, `taoBoi === 'claude'`.
    - `DM_VanBan` thêm một văn bản có `ghiChu 'Mã QLVB: 0000000'`; `YeuCauDauVao` có dòng trỏ đúng nhiệm vụ; `HopThuClaude` có dòng `maFile = maPhieu`.
  - Phiếu lỗi đơn vị → `LOI`; `NhiemVu`, `DM_VanBan`, `YeuCauDauVao` không thêm dòng; vẫn có dòng nhật ký `LOI`.
  - Ghi lại cùng `maPhieu` ở dòng mới → dòng mới `LOI` H1; không tạo trùng.
  - Phục hồi: nạp sẵn nhiệm vụ có `maPhieuClaude` của một phiếu `CHO_NHAP` chưa có nhật ký → `CANH_BAO` N10, không thêm nhiệm vụ.
  - (Review Focus 1) `thoiDiemGhi` là `Date`, `trangThai` là `' cho_nhap '` → vẫn xử lý.
  - (Review Focus 2) Trong test, bọc `ctx.HopChoThuan.keHoachPhieu` (như test lưới an toàn của 2a) để khi được gọi thì chèn hai dòng khác vào ngay dưới dòng tiêu đề của sheet `HopCho` (`sheet.rows.splice(2, 0, …)`) → kết quả vẫn ghi vào đúng dòng có `maPhieu`, hai dòng chèn không bị đụng. Một ca khác xóa hẳn dòng → chỉ có nhật ký `HopThuClaude`, không lỗi.
  - 21 phiếu → lần chạy đầu xử lý 20, lần sau 1.
  - Không có `CHO_NHAP`, cờ chưa bật, đã chép trong ngày → `__gia.lockCount` không tăng, `danhMuc === false`.
  - `danhMuc.sua` đổi `tenVietTat` một đơn vị → lần `xuLyHopCho` sau, sheet `DanhMuc` có tên mới; cờ bị xóa.
  - Tên nhiệm vụ `- Báo cáo thử` qua hộp chờ → `NhiemVu` đúng nguyên văn.
- [ ] **Bước 2:** `npm test` → FAIL.
- [ ] **Bước 3:** Viết `HopChoGas.gs`, sửa `ThietLap.gs`, `LichDem.gs`, `DanhMucGas.gs`, `_gia.js`, `.clasp.json`; sửa ca `KetNoi.test.js` kiểm danh sách lịch thành `['kiemTraToanVenHangDem@2', 'saoLuuHangDem@1', 'xuLyHopCho@5p']` (hoặc dạng tương đương Bước 1 chọn).
- [ ] **Bước 4:** `npm run test:all` → PASS.
- [ ] **Bước 5:** Commit `feat: hộp chờ trên Sheets — lịch 5 phút, ghi nhiệm vụ chờ xác nhận, sheet DanhMuc`.

### Task 5: API xác nhận, bỏ, xác nhận cả phiếu

**Files:**
- Modify: `gas/ketnoi/NhiemVuGas.gs`, `gas/thuan/PhanQuyen.gs`
- Test: `gas/test/HopCho.test.js`, `gas/test/DieuPhoi.test.js`

**Interfaces:**
- Produces:
  - `nhiemVu.xacNhan({maNhiemVu, quyetDinh: 'XAC_NHAN' | 'BO', lyDo}) -> {nhiemVu}`;
  - `nhiemVu.xacNhanPhieu({maPhieu}) -> {soXacNhan, boQua: [maNhiemVu], maDaXacNhan: [maNhiemVu]}`;
  - quyền cả hai: `['QUANTRI', 'CHUYENVIEN']`; chuyên viên chỉ trong lĩnh vực phụ trách (như `luu`).

- [ ] **Bước 1: Test thất bại:**
  - `HopCho.test.js` (nhiệm vụ tạo qua hộp chờ):
    - `XAC_NHAN` → `da_xac_nhan`, `CHUA_TRIEN_KHAI`, `xacNhanBoi` là email quản trị, `xacNhanLuc` có; nhật ký `SUA` căn cứ "Xác nhận nhiệm vụ do Claude tạo".
    - Xác nhận lần hai → `DU_LIEU_KHONG_HOP_LE`.
    - `BO` không lý do → lỗi `chiTiet [{khoa: 'lyDo'}]`; có lý do → `bo`, `HUY`, `lyDoKetThuc`.
    - `xacNhanPhieu` một phiếu 3 nhiệm vụ (1 đã bỏ) → `soXacNhan 2`.
    - Chuyên viên chỉ CDS gọi `xacNhanPhieu` phiếu có 1 CCHC, 1 CDS → `soXacNhan 1`, `boQua` có mã CCHC; `xacNhan` trên nhiệm vụ CCHC → `KHONG_CO_QUYEN`.
  - `DieuPhoi.test.js`: DONVI, KIEMDUYET gọi hai action → `KHONG_CO_QUYEN`.
- [ ] **Bước 2:** `npm test` → FAIL.
- [ ] **Bước 3:** Viết hai handler trong `NhiemVuGas.gs` (dùng `_layNhiemVu`, `_gioiHan`), thêm quyền trong `PhanQuyen.gs`.
- [ ] **Bước 4:** `npm run test:all` → PASS.
- [ ] **Bước 5:** Commit `feat: API xác nhận, bỏ, xác nhận cả phiếu nhiệm vụ do Claude tạo`.

### Task 6: Giao diện chờ xác nhận

**Files:**
- Modify: `web/js/viec-cua-toi.js`, `web/js/nhiem-vu.js`, `web/css/app.css`
- Test: `web/test/cho-xac-nhan.test.mjs` (mới), sửa `web/test/viec-cua-toi.test.mjs` (ô Chờ xác nhận nay có số)

**Interfaces:**
- Consumes: Task 2 (`viecCuaToi().choXacNhan`, `_choXacNhan`), Task 5 (hai action).
- `data-test`:
  - Việc của tôi: `o-cho-xac-nhan` (ô bấm lọc, `.gia-tri` là số; ô `o-can-nhac` vẫn ghi "Có ở đợt 2c");
  - màn Nhiệm vụ: `loc-xac-nhan` (giá trị `''` | `cho`), nhãn `nhan-cho-xac-nhan` trên dòng;
  - tấm chi tiết: `vung-xac-nhan` (ghi chú Claude, mã phiếu), `nut-xac-nhan`, `nut-bo`, `f-ly-do`, `nut-xac-nhan-bo`, `nut-xac-nhan-phieu` (chữ có số nhiệm vụ còn chờ của phiếu).

- [ ] **Bước 1: Test thất bại** (`cho-xac-nhan.test.mjs`; nạp sẵn bằng `mc.goiThang('nhiemVu.nhap', …)` rồi sửa thẳng `mc.kho.NhiemVu` thành nhiệm vụ Claude: `nhapTu 'claude'`, `trangThai 'CHO_XAC_NHAN'`, `trangThaiXacNhan 'cho_xac_nhan'`, `maPhieuClaude 'CL-20261204-090000-01'`, `ghiChuClaude 'Hạn 1.7.1'`):
  - Việc của tôi: `o-cho-xac-nhan .gia-tri` = 3; bấm → `ds-viec` còn 3 dòng.
  - Màn Nhiệm vụ: `loc-xac-nhan = cho` → 3 dòng, mỗi dòng có `nhan-cho-xac-nhan`.
  - Chi tiết: `vung-xac-nhan` có "Hạn 1.7.1" và mã phiếu.
    - `nut-xac-nhan` → trạng thái "Chưa triển khai", không còn `vung-xac-nhan`.
    - `nut-bo`: nút xác nhận bỏ khóa khi chưa ghi lý do; có lý do → "Hủy".
    - `nut-xac-nhan-phieu` trên nhiệm vụ còn lại → thông báo "Đã xác nhận 1 nhiệm vụ"; `loc-xac-nhan = cho` còn 0 dòng.
  - Tài khoản chỉ CHUYENVIEN CDS: nhiệm vụ CCHC chờ xác nhận không có `nut-xac-nhan`.
  - 390 px: không cuộn ngang.
- [ ] **Bước 2:** `npm run test:web` → FAIL.
- [ ] **Bước 3:** Sửa giao diện. Nhãn "Chờ xác nhận" dùng `ui.nhanTrangThai(…, 'tim')`.
- [ ] **Bước 4:** `npm run test:all` → PASS; chụp màn Việc của tôi và tấm chi tiết ở 390/1280 px (deviceScaleFactor 1) để tự xem.
- [ ] **Bước 5:** Commit `feat: giao diện chờ xác nhận — ô số, lọc, xác nhận, bỏ, xác nhận cả phiếu`.

### Task 7: Tài liệu vận hành, nghiệm thu, bàn giao cho phiên chat

**Files:**
- Create: `docs/van-hanh/11-hop-cho-claude.md`
- Modify: `docs/van-hanh/02-trien-khai-apps-script.md` (Phần 6, đoạn "Cập nhật đợt 2d"), `docs/van-hanh/10-giao-nhiem-vu.md` (lĩnh vực nhận tên; nhiệm vụ chờ xác nhận), `BAN_GIAO.md`

Tài liệu 11 gồm:
- Mục 1. Hộp chờ là gì, ai ghi gì.
- Mục 2. Cấu trúc sheet `HopCho`, `DanhMuc` (đúng tên, thứ tự cột).
- Mục 3. Hợp đồng v2 (ví dụ dùng số văn bản giả), tương thích v1.
- Mục 4. Bảng mã H1–H4, L13, N8–N10 và cách sửa.
- Mục 5. Xác nhận / Bỏ / Xác nhận tất cả phiếu.
- Mục 6. Nghiệm thu 9 mục theo spec mục 6 (bảng như tài liệu 09).
- Mục 7. "Bàn giao cho phiên chat": cần gì để cập nhật skill `xu-ly-van-ban-qlvb-hang-ngay` và viết skill `ghi-nhiem-vu-httd3`. Không ghi ID file; ID lấy từ báo cáo thiết lập, Mr. Nobody gửi trong phiên chat.

Tài liệu 02 Phần 6, đoạn "Cập nhật đợt 2d":
- `clasp push`;
- chạy lại `chayThietLapLanDau`: log có "Đã bổ sung 2 cột cho NhiemVu" (nếu bảng đã có dòng) và "File HTTD3_HopThuClaude: …" — chép ID gửi Claude trong phiên chat, **không** dán vào GitHub;
- `chayKiemTraThietLap` → `{"thieu":[]}`;
- triển khai phiên bản mới.

- [ ] **Bước 1:** Viết, đối chiếu từng tên nút, `data-test`, thông báo, mã lỗi với mã Task 3–6.
- [ ] **Bước 2:** `npm run test:all` và `python3 -I scripts/chuyen-doi/test_chuyen_doi.py` → PASS.
- [ ] **Bước 3:** Commit `docs: hộp chờ Claude — hướng dẫn, nghiệm thu, cập nhật đợt 2d, bàn giao`.
