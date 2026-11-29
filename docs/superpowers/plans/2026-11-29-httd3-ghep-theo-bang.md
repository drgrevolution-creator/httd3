# Ghép theo bảng và bổ sung ô còn trống của chỉ tiêu chuẩn — Kế hoạch thực hiện

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quản trị tải một file bảng ghép, xem trước rồi ghép hàng loạt khoảng 150 nhóm. Chỉ tiêu chuẩn nhận đủ thông tin của cả nhóm (năm mục NĐ 94, tử số/mẫu số TU-699, cấp xã).

**Architecture:**
- Lớp thuần `BoChiTieu` lập kế hoạch ghép từ bảng (kiểm tra, tạo chuẩn, bổ sung ô trống), dùng chung cho ghép từng dòng và ghép theo bảng. Máy chủ thử của giao diện cũng gọi đúng lớp này.
- `ChiTieuGas` thêm action `chiTieu.ghepBang`: xem trước và ghi trong một lần khóa, bằng `KhoDuLieu.ghiLo`.
- Màn web mới `#/chi-tieu/ghep-bang` dùng lại bộ đọc Excel của màn Nhập.
- Script Python lập bảng ghép từ các file đã duyệt và tám điều chỉnh.
- `LUAT-TK.xlsx` nạp năm mục cho 137 chỉ tiêu mà TT148 tham chiếu.

**Tech Stack:** Apps Script (lớp thuần + lớp kết nối, test Node); web vanilla JS, SheetJS 0.18.5, Playwright; Python 3 + openpyxl.

**Spec:** `docs/superpowers/specs/2026-11-29-httd3-ghep-theo-bang-design.md` (0.2)

## Global Constraints
- Mọi ràng buộc của kế hoạch 1b, tử/mẫu và TT148 giữ nguyên.
- Dữ liệu TU-699 (kể cả bảng ghép và các cặp bỏ liên quan TU-699) chỉ nằm trong `data/rieng/` (git-ignore). Test Python cần dữ liệu này gọi `_can_699()` để bỏ qua khi thiếu.
- Vai trò: `Gốc`, `Ghép theo` (so sánh sau khi bỏ khoảng trắng hai đầu, không phân biệt hoa thường, NFC).
- Thứ tự ưu tiên dòng gốc: `LUAT-TK`, `TT148-TINH`, `TT13-BNV`, `TT45-BKHCN`, `TT148-XA`, `TU-699`, `CDS-HN`, rồi các bộ khác theo tên.
- Mã chuẩn: gốc `LUAT-TK` → `QG-<maGoc>`; gốc `TT148-TINH`, `TT148-XA` → `<maGoc>`; bộ khác → `maTrongBo` thay `:` bằng `-`. Mã phải khớp `^[A-Za-z0-9._-]{2,30}$`.
- Căn cứ mặc định khi ghép theo bảng: `Ghép nội hàm theo bảng ghép đã duyệt`.
- Quyền `chiTieu.ghepBang`: chỉ `QUANTRI`.
- Giao diện tiếng Việt, động từ ngắn; nút "🔗 Ghép theo bảng"; nút ghi "Ghép".
- Các file công khai khác (TT13, TT45, TT148, bản `-day-du`) sinh lại phải giống hệt từng ô.

## Review Focus
1. Số dòng lỗi hiện trên màn hình phải đúng dòng Excel (dữ liệu bắt đầu ở dòng 3) → test Task 5.
2. Vai trò gõ khác kiểu (" gốc ", "GHÉP THEO", chữ dựng sẵn hay tổ hợp) vẫn nhận đúng → test Task 3.
3. Lần ghi trước dừng giữa chừng (chuẩn đã tạo, dòng chưa ghép): chạy lại phải ghép tiếp, không báo "mã đã tồn tại" → test Task 3 (`chuanTheoMa` có mã, dòng chưa ghép → `suaDong` đủ, `taoMoi` rỗng).
4. Chỉ tiêu chuẩn đã có giá trị khác ở một ô: không bị ghi đè; chỉ ô trống được điền → test Task 3 và Task 4.
5. Dòng đã hết hiệu lực hoặc đã xóa mềm có trong bảng → báo lỗi, không ghép → test Task 3.

---

### Task 1: LUAT-TK.xlsx nạp năm mục cho chỉ tiêu quốc gia được TT148 tham chiếu

**Files:**
- Modify: `scripts/chuyen-doi/van_ban_tw.py`, `scripts/chuyen-doi/test_chuyen_doi.py`, `data/bo-chi-tieu/README.md`
- Output: `data/bo-chi-tieu/LUAT-TK.xlsx`

**Interfaces:**
- `CAU_HINH['LUAT-TK']` thêm `'nap_theo_bo': 'TT148-TINH'`.
- Dòng bản nạp có nội dung ghi `ghiChu` = `ghi_chu_day_du` của bộ (nếu có). LUAT-TK: `Nội dung trích Phụ lục NĐ 94/2022/NĐ-CP`. Dòng không nạp giữ `Nội dung theo NĐ 94/2022/NĐ-CP`.

- [ ] **Bước 1: Test thất bại.** Sửa ca `LUAT-TK: …` trong `test_chuyen_doi.py`:
  - tập dòng bản nạp có năm mục == tập mã QG đọc từ ghiChu `Mã QG: …` của `TT148-TINH` (137 mã, tách theo `, `);
  - `LUAT-TK:2102` có `khaiNiemPhuongPhapTinh` và ghiChu `Nội dung trích Phụ lục NĐ 94/2022/NĐ-CP`;
  - dòng không được tham chiếu đầu tiên (mã nhỏ nhất ngoài tập) có năm mục rỗng và ghiChu `Nội dung theo NĐ 94/2022/NĐ-CP`;
  - mọi dòng vẫn có `NĐ 94/2022/NĐ-CP` trong ghiChu.
- [ ] **Bước 2:** `python3 -I scripts/chuyen-doi/test_chuyen_doi.py` → ca LUAT-TK LỖI.
- [ ] **Bước 3:** Thêm `nap_theo_bo` vào LUAT-TK. Trong `chuyen()`, nhánh rút gọn: `rut['ghiChu']` = nối (`tuong_ung`, `ch.get('ghi_chu_day_du','')` nếu `co_noi_dung`, ngược lại `ch['ghi_chu_nap']`).
- [ ] **Bước 4:** Test Python, `npm run test:all` → đạt. Chạy `python3 -I scripts/chuyen-doi/chay_tat_ca.py`. So từng ô với HEAD (script so sánh trong scratchpad): chỉ `LUAT-TK.xlsx` khác, đúng 137 dòng. Trả các file chỉ khác dấu thời gian về bản HEAD. Đo JSON `{bo, dong}` của file mới < 900 000 ký tự. Cập nhật dòng LUAT-TK trong `data/bo-chi-tieu/README.md`.
- [ ] **Bước 5:** Commit `feat: LUAT-TK nạp năm mục cho 137 chỉ tiêu quốc gia được TT148 tham chiếu`.

### Task 2: Script lập bảng ghép

**Files:**
- Create: `scripts/chuyen-doi/bang_ghep.py`
- Modify: `scripts/chuyen-doi/chay_tat_ca.py`, `scripts/chuyen-doi/test_chuyen_doi.py`
- Output (không commit): `data/rieng/bo-cap-ghep.json`, `data/rieng/bang-ghep.xlsx`

**Interfaces:**
- `BO_CAP_TT148: set[frozenset]`: các cặp bỏ công khai của tám điều chỉnh (T0111–LUAT-TK:0111, T0112–0111, T0113–0112, T0114–0112, T1501–1601, T1501–1602, T0704–0713, T0705–0714, X0316–T0705, T0706–0715, X0318–T1704; ghi đủ `maTrongBo`).
- `cap_da_duyet(duong_tt148: str, duong_699: str | None, nguong=0.88) -> list[tuple[str, str]]`: lấy mọi cặp điểm 1 của TT148; lấy cặp TU-699 có gợi ý và `nguong <= điểm <= 1`.
- `doc_bo_cap(duong_json: str | None) -> set[frozenset]`: đọc `{"boCap": [[a, b], …]}`; thiếu file → tập rỗng.
- `lap_nhom(cap, bo_cap) -> list[list[str]]`: gom theo thành phần liên thông (union-find) sau khi bỏ cặp. Mỗi nhóm sắp theo thứ tự ưu tiên rồi `maTrongBo`; các nhóm sắp theo mã chuẩn.
- `nhom_trung_bo(nhom) -> list[list[str]]`: các nhóm có hai dòng cùng bộ.
- `chon_goc(nhom) -> str`
- `ma_chuan(ma_trong_bo: str) -> str`
- `lap_bang(nhom, dong_theo_ma) -> list[dict]`: mỗi dòng có khóa `maChiTieu, tenChiTieu, maTrongBo, vaiTro, tenNguyenVan, maBo, capDuLieu`; dòng gốc đứng đầu nhóm.
- `ghi(duong_dan, bang)`: sheet `BangGhep`, dòng 1 khóa, dòng 2 tên cột tiếng Việt, dữ liệu từ dòng 3, mọi ô định dạng chữ `@`.
- `main(argv) -> int`: `main([''])` dùng đường dẫn mặc định của kho; báo lỗi và trả 1 nếu `nhom_trung_bo` khác rỗng.

- [ ] **Bước 1: Test thất bại** `bảng ghép: tám điều chỉnh, gốc, mã chuẩn` (chỉ dùng dữ liệu công khai):
  - `nhom_trung_bo(lap_nhom(cap TT148, BO_CAP_TT148)) == []`;
  - nhóm chứa `TT148-XA:X0104` == `['TT148-TINH:T0111', 'TT148-XA:X0104']`;
  - không nhóm nào chứa `TT148-TINH:T0112`, `LUAT-TK:0111`, `TT148-TINH:T1501`, `TT148-TINH:T0705`;
  - có nhóm `['LUAT-TK:1804', 'TT148-TINH:T1704']` không chứa X0318;
  - `ma_chuan('LUAT-TK:2102') == 'QG-2102'`, `ma_chuan('TT148-TINH:T0813') == 'T0813'`, `ma_chuan('TU-699:13.1') == 'TU-699-13.1'`;
  - `lap_bang`: mỗi `maChiTieu` đúng một dòng `Gốc` và dòng đó đứng đầu; `ghi` rồi đọc lại bằng openpyxl giữ nguyên khóa dòng 1.

  Ca thứ hai `bảng ghép TU-699` (gọi `_can_699()`), dùng `data/rieng/bo-cap-ghep.json`:
  - nhóm của `TU-699:82` == {`LUAT-TK:0714`, `TT148-XA:X0316`, `TU-699:82`};
  - `TU-699:11` không thuộc nhóm nào;
  - nhóm của `TU-699:13` == {`TT148-XA:X0318`, `TU-699:13`};
  - không nhóm trùng bộ; số nhóm nằm trong 145–155.
- [ ] **Bước 2:** chạy test Python → hai ca mới LỖI.
- [ ] **Bước 3:** Viết `bang_ghep.py`. Tạo `data/rieng/bo-cap-ghep.json` với hai cặp TU-699 (`TU-699:82`–`TT148-TINH:T0705`, `TU-699:11`–`TT148-XA:X0209`) và một dòng `_ghiChu` nêu căn cứ (duyệt 29/11/2026). `chay_tat_ca.py` gọi `bang_ghep.main` sau bước đề xuất ghép, khi có file TU-699.
- [ ] **Bước 4:** Test Python, `npm run test:all` → đạt. Chạy `chay_tat_ca.py`, ghi lại số nhóm và số dòng in ra. Kiểm `git status`: không có file nào trong `data/rieng/` bị đưa vào.
- [ ] **Bước 5:** Commit `feat: script lập bảng ghép từ các cặp đã duyệt, áp tám điều chỉnh`.

### Task 3: Lớp thuần — tạo chuẩn, bổ sung ô trống, kế hoạch ghép theo bảng

**Files:**
- Modify: `gas/thuan/BoChiTieu.gs`, `gas/test/BoChiTieu.test.js`

**Interfaces (thêm vào giá trị trả của `BoChiTieu`):**
- `TRUONG_CHUAN`: mảng `[khóa dòng, khóa chuẩn]` cho `linhVucLon, thuocTinhTongHop, capDuLieu, kyBaoCaoXa`, năm trường (`nguonSoLieu` → `nguonSoLieuNoiDung`), `loaiGiaTri, dinhNghiaTuSo, dinhNghiaMauSo, heSoNhan`.
- `taoChuan(dong, maChiTieu, tenChiTieu, chaChiTieu) -> object`:
  - bản ghi `DM_ChiTieu` từ một dòng trong bộ, bỏ ô trống;
  - `tenChiTieu` trống → `dong.tenNguyenVan`;
  - `mucLienQuanCapXa = mucLienQuanTuCap(dong.capDuLieu)`;
  - có `chaChiTieu` thì ghi.
- `gopCapDuLieu(a, b) -> string`:
  - có Xã và (Thành phố hoặc Trung ương) → `Thành phố/Xã`;
  - chỉ Xã → `Xã`; có Thành phố → `Thành phố`; chỉ Trung ương → `Trung ương`; không có gì → `''`.
  - `Thành phố/Xã` tính là có cả hai.
- `boSungChuan(chuan, dong) -> object`: `thayDoi` theo khóa chuẩn.
  - Mỗi ô trong `TRUONG_CHUAN` (trừ `capDuLieu`) mà chuẩn trống và dòng có giá trị → lấy giá trị của dòng.
  - `capDuLieu` = `gopCapDuLieu`, chỉ ghi khi khác giá trị cũ.
  - Cấp sau khi gộp có Xã và `mucLienQuanCapXa` đang trống hoặc `C` → `A`. Đang trống và cấp có giá trị → `mucLienQuanTuCap(cap)`. `B` giữ nguyên.
- `keHoachGhep(bang, dongTheoMa, chuanTheoMa) -> {taoMoi, suaChuan, suaDong, giuNguyen, loi, nhom}`:
  - `bang`: `[{maChiTieu, tenChiTieu, maTrongBo, vaiTro}]`;
  - `dongTheoMa`: `{maTrongBo: dòng}`, gồm cả dòng hết hiệu lực;
  - `chuanTheoMa`: `{maChiTieu: chuẩn}`, gồm cả xóa mềm;
  - `taoMoi`: `[bản ghi chuẩn]`; `suaChuan`, `suaDong`: `[{ma, thayDoi}]`;
  - `loi`: `[{dong, ma, thongBao}]`, `dong` là chỉ số 1 trong `bang`;
  - `nhom`: `[{maChiTieu, tenChiTieu, moi, soDong, soGhepMoi}]`.
  - Thứ tự xử lý trong nhóm: dòng `Gốc` trước, rồi các dòng `Ghép theo` theo thứ tự trong bảng.
  - `chaChiTieu` của chuẩn mới = mã của dòng cha của dòng gốc: lấy mã đang ghép, hoặc mã sẽ ghép trong cùng bảng.

- [ ] **Bước 1: Test thất bại** (mỗi ý là một `test(...)`):
  - `gopCapDuLieu`:
    - (`''`, `Xã`) → `Xã`
    - (`Thành phố`, `Xã`) → `Thành phố/Xã`
    - (`Thành phố/Xã`, `Thành phố`) → `Thành phố/Xã`
    - (`Trung ương`, `''`) → `Trung ương`
    - (`''`, `''`) → `''`
  - `boSungChuan` với chuẩn `{capDuLieu:'Thành phố', mucLienQuanCapXa:'C', khaiNiemPhuongPhapTinh:'Cũ'}` và dòng TU-699 `{capDuLieu:'Xã', khaiNiemPhuongPhapTinh:'Mới', loaiGiaTri:'TY_LE', dinhNghiaTuSo:'T', dinhNghiaMauSo:'M', heSoNhan:100, nguonSoLieu:'N'}`:
    - kết quả `{capDuLieu:'Thành phố/Xã', mucLienQuanCapXa:'A', loaiGiaTri:'TY_LE', dinhNghiaTuSo:'T', dinhNghiaMauSo:'M', heSoNhan:100, nguonSoLieuNoiDung:'N'}`;
    - không có `khaiNiemPhuongPhapTinh`.
    - Cùng dòng ấy với chuẩn `mucLienQuanCapXa:'B'` → không đổi mức liên quan.
  - `taoChuan`:
    - từ dòng LUAT-TK `capDuLieu ''` → `mucLienQuanCapXa 'C'`, có `nguonSoLieuNoiDung`, không có khóa `nguonSoLieu`;
    - `tenChiTieu` trống thì lấy tên dòng.
  - `keHoachGhep` — nhóm mới, gốc `LUAT-TK:2102` (năm mục, cấp trống), ghép theo `TT148-TINH:T2003` (cấp `Thành phố`) và `TU-699:122` (cấp `Xã`, tử/mẫu, hệ số 100):
    - `taoMoi` một bản ghi `QG-2102` có năm mục của LUAT, tử/mẫu của TU-699, `capDuLieu 'Thành phố/Xã'`, `mucLienQuanCapXa 'A'`;
    - `suaDong` ba dòng `{maChiTieu:'QG-2102'}`; `suaChuan` rỗng; `loi` rỗng.
  - `keHoachGhep` chạy lại sau khi đã ghép (chuẩn có, ba dòng đã mang mã) → `taoMoi`, `suaChuan`, `suaDong` rỗng, `giuNguyen 3`.
  - Ghi dở (Review Focus 3): chuẩn đã có, dòng chưa ghép → `taoMoi` rỗng, `suaDong` 3.
  - Lỗi, mỗi lỗi đúng `dong`:
    - thiếu `Gốc`; hai `Gốc`;
    - `maTrongBo` lặp lại; `maTrongBo` không có;
    - dòng `Hết hiệu lực`; dòng `Xóa mềm`;
    - dòng đang ghép mã khác (thông báo nêu mã đang ghép);
    - `maChiTieu` sai mẫu (`'A'`); vai trò lạ (`'Chính'`);
    - chuẩn `Xóa mềm`.
  - Vai trò `' gốc '`, `'GHÉP THEO'` và dạng tổ hợp (`'Gốc'.normalize('NFD')`) được nhận.
  - Cha: dòng gốc có `chaTrongBo` là dòng gốc của nhóm khác trong cùng bảng → bản ghi tạo mới có `chaChiTieu` = mã nhóm đó.
- [ ] **Bước 2:** `npm test` → các test mới FAIL (hàm chưa có).
- [ ] **Bước 3:** Viết bốn hàm. `maChiTieu` kiểm bằng `MaSo.hopLe('DM_ChiTieu', ma)`: tham chiếu lười, như cách `ChiTieuGas` gọi `KhoDuLieu`.
- [ ] **Bước 4:** `npm test` → đạt.
- [ ] **Bước 5:** Commit `feat: lớp thuần ghép theo bảng — tạo chuẩn, bổ sung ô trống, kiểm tra bảng ghép`.

### Task 4: API `chiTieu.ghepBang` và ghép từng dòng bổ sung ô trống

**Files:**
- Modify: `gas/ketnoi/ChiTieuGas.gs`, `gas/thuan/PhanQuyen.gs`, `gas/test/KetNoi.test.js`, `gas/test/DieuPhoi.test.js`

**Interfaces:**
- Consumes: Task 3.
- Produces: `chiTieu.ghepBang({dong, cheDo: 'xemTruoc' | 'ghi', canCu})`.
  - Xem trước trả `{kiemTra: {hopLe, loi}, keHoach: {soTaoMoi, soBoSungChuan, soGhep, giuNguyen}, nhom}`.
  - Ghi trả `{soTaoMoi, soBoSungChuan, soGhep, giuNguyen}`.
  - Lỗi `DU_LIEU_KHONG_HOP_LE` (kèm `chiTiet` là danh sách lỗi) khi bảng có lỗi; khi `dong` rỗng; khi JSON vượt `GIOI_HAN_THAN`.
  - Ghép từng dòng (`chiTieu.ghep`) giữ nguyên tham số và kết quả.

- [ ] **Bước 1: Test thất bại** (`KetNoi.test.js`, dùng `quanTri`, `loMau`, `nhap`, `docMoi`, `goi`):
  - nhập ba dòng của ba bộ như ví dụ che phủ rừng ở Task 3;
  - xem trước → `keHoach {soTaoMoi:1, soBoSungChuan:0, soGhep:3, giuNguyen:0}`, không ghi dòng nào (`DM_ChiTieu` rỗng);
  - ghi → chuẩn `QG-2102` có tử/mẫu và `mucLienQuanCapXa 'A'`, ba dòng mang mã, `NhatKy` có căn cứ mặc định;
  - chạy lại → `{soTaoMoi:0, soGhep:0, giuNguyen:3}`;
  - bảng có một dòng lỗi → ghi bị từ chối, `DM_ChiTieu` và các dòng không đổi.
  - Ca riêng: `chiTieu.ghep` tạo chuẩn từ dòng LUAT-TK cấp trống (`mucLienQuanCapXa 'C'`), rồi ghép dòng TU-699 cấp `Xã` có tử/mẫu và `khaiNiemPhuongPhapTinh` khác → chuẩn có tử/mẫu, `capDuLieu 'Xã'`, `mucLienQuanCapXa 'A'`; `khaiNiemPhuongPhapTinh` giữ của LUAT-TK.
  - `DieuPhoi.test.js`: thêm `chiTieu.ghepBang` vào vòng kiểm "chỉ QUANTRI".
- [ ] **Bước 2:** `npm test` → FAIL.
- [ ] **Bước 3:** Hàm `ghepBang(d, phien)`, chạy trong `KhoDuLieu.khoa`:
  - đọc `ChiTieu_TrongBo` và `DM_ChiTieu` với `baoGomXoaMem: true`, lập hai bảng tra, gọi `BoChiTieu.keHoachGhep`;
  - chế độ ghi: `ghiLo('DM_ChiTieu', {them: taoMoi, sua: suaChuan})`, rồi `ghiLo('ChiTieu_TrongBo', {sua: suaDong}, …, {thamChieuThem: {DM_ChiTieu: mã tạo mới}})`.

  Trong `ghep`: nhánh `taoMoi` dùng `BoChiTieu.taoChuan`; nhánh ghép vào mã có sẵn gọi `boSungChuan` và `capNhatDong('DM_ChiTieu', …)` khi `thayDoi` khác rỗng. Thêm `'chiTieu.ghepBang': ['QUANTRI']` vào `PhanQuyen`, đăng ký handler.
- [ ] **Bước 4:** `npm test` → đạt.
- [ ] **Bước 5:** Commit `feat: API ghép theo bảng; ghép từng dòng bổ sung ô còn trống của chỉ tiêu chuẩn`.

### Task 5: Màn "Ghép theo bảng"

**Files:**
- Create: `web/js/ghep-bang.js`, `web/test/ghep-bang.test.mjs`
- Modify: `web/js/nhap-chi-tieu.js` (xuất thêm `docSheet`), `web/js/chi-tieu.js` (nút), `web/js/app.js` (route), `web/index.html` (script), `web/test/may-chu-gia.mjs` (handler giả `chiTieu.ghepBang` gọi `T.BoChiTieu.keHoachGhep`; `chiTieu.ghep` giả dùng `taoChuan`/`boSungChuan`)

**Interfaces:**
- Consumes: Task 4 (`chiTieu.ghepBang`), `HTTD3.nhapChiTieu.taiSheetJS`, `docSheet(XLSX, ws) -> {khoa, dong:[{banGhi, dongExcel}]}`.
- Produces: `HTTD3.ghepBang.ve(goc, trangThai)`; route `#/chi-tieu/ghep-bang` (`vaiTro ['QUANTRI']`, `anMenu: true`); nút `data-test="nut-ghep-bang"` ở đầu màn Chỉ tiêu, cạnh "📥 Nhập từ file".
- `data-test` của màn:
  - khung: `man-ghep-bang`; chọn file: `chon-file`; căn cứ: `o-canCu`;
  - tóm tắt: `tom-tat` (chữ "Tạo mới N · Bổ sung chuẩn M · Ghép K dòng · Giữ nguyên G");
  - lỗi: `loi-ghep` (mỗi `li` bắt đầu "Dòng <dòng Excel>:"); bảng nhóm: `bang-nhom`; nút: `nut-ghep`; thông báo: `thong-bao`.

- [ ] **Bước 1: Test thất bại** (`ghep-bang.test.mjs`):
  - Chuẩn bị dữ liệu: nạp sẵn dữ liệu qua `mc.goiThang('chiTieu.nhap', …)`. Tạo file bảng ghép trong thư mục tạm bằng gói `xlsx` (dòng 1 khóa, dòng 2 tên cột).
  - Bảng đúng:
    - tóm tắt có "Tạo mới 1" và "Ghép 3 dòng";
    - bấm Ghép → thông báo "Đã ghép 3 dòng vào 1 chỉ tiêu chuẩn mới";
    - `mc.kho.DM_ChiTieu` có `QG-2102`.
  - Chọn lại cùng file → "Giữ nguyên 3", nút Ghép bị khóa.
  - File có lỗi ở dòng dữ liệu thứ hai → `loi-ghep` có "Dòng 4:", nút Ghép bị khóa.
  - File thiếu sheet `BangGhep` → thông báo lỗi dễ hiểu, không gọi API.
  - Màn Chỉ tiêu của Quản trị có `nut-ghep-bang`.
- [ ] **Bước 2:** `npm run test:web` → FAIL.
- [ ] **Bước 3:** Viết màn theo khung màn Nhập. Đọc sheet `BangGhep`, kiểm có khóa `maChiTieu`, `maTrongBo`, `vaiTro`. Gửi `dong` (chỉ bốn khóa). Đổi `loi.dong` sang `dongExcel`. Căn cứ mặc định như Global Constraints.
- [ ] **Bước 4:** `npm run test:all` → đạt. Chụp một ảnh màn xem trước (deviceScaleFactor 1) để tự xem bố cục ở 390 px và 1280 px.
- [ ] **Bước 5:** Commit `feat: màn Ghép theo bảng`.

### Task 6: Tài liệu vận hành và nghiệm thu

**Files:**
- Modify: `docs/van-hanh/05-nhap-bo-chi-tieu.md`, `docs/van-hanh/02-trien-khai-apps-script.md`, `data/bo-chi-tieu/README.md`
- Create: `docs/van-hanh/08-nghiem-thu-ghep-theo-bang.md`

**Nội dung:**
- **Tài liệu 05:**
  - Mục 4 viết lại theo thứ tự: nhập lại `LUAT-TK.xlsx` mới (Sửa 137) → Ghép theo bảng (các bước, ý nghĩa tóm tắt, lỗi thường gặp) → ghép từng dòng còn dùng cho trường hợp lẻ.
  - Ghi quy tắc bổ sung ô trống.
  - Sửa con số cũ: `de-xuat-ghep.xlsx` hiện 192 dòng / 25 gợi ý; tiêu đề "Nhập bốn bộ" đổi theo số bộ thật.
  - Mục 3b thêm câu: các cặp nhiều-một và tám điều chỉnh đã xử lý trong bảng ghép.
- **Tài liệu 02 Phần 6:** thêm dòng "lần cập nhật ghép theo bảng không thêm bảng hay cột; chỉ cần `clasp push` và triển khai phiên bản mới (bước 2, 5)". Danh sách file đẩy lên có `ketnoi/ChiTieuGas.gs`, `thuan/BoChiTieu.gs`, `thuan/PhanQuyen.gs` đã đổi.
- **Tài liệu 08:** bảng kiểm theo mẫu tài liệu 07, đủ bốn mục "Nghiệm thu" của thiết kế, thêm mục 5 "nhập lại các bộ khác không đổi".
- [ ] **Bước 1:** Viết và đối chiếu từng con số với kết quả chạy thật ở Task 1, 2. Đọc soát văn phong.
- [ ] **Bước 2:** `npm run test:all` và test Python → đạt.
- [ ] **Bước 3:** Commit `docs: hướng dẫn ghép theo bảng và bảng kiểm nghiệm thu`.
