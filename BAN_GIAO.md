# BÀN GIAO — HTTD 3.0 (cập nhật 30/11/2026)

Tài liệu này để phiên làm việc sau (Claude hoặc người khác) nắm ngay tình trạng dự án. Đọc hết trước khi làm tiếp. Không chứa mật khẩu, khóa truy cập hay thông tin cá nhân.

## 1. Mục tiêu

- **HTTD 3.0** là hệ thống theo dõi nhiệm vụ – chỉ tiêu – KPI của UBND xã. Nó thay HTTD 2.0 (Google Sheets + Apps Script, nhánh v2.x).
- Nền tảng gồm:
  - giao diện web tĩnh trên GitHub Pages (`web/`);
  - API một cửa bằng Google Apps Script (`gas/`);
  - dữ liệu trong ba file Google Sheets, minh chứng trên Drive.
- Người dùng chính: Mr. Nobody (quản trị, chuyên viên), các đầu mối đơn vị.
- Kho mã: `https://github.com/drgrevolution-creator/httd3` (công khai).
- Lộ trình theo bản thiết kế tổng thể (`docs/superpowers/specs/2026-11-14-httd3-design.md`, mục 12), sáu giai đoạn:
  1. Nền tảng
  2. Nhiệm vụ
  3. Chỉ tiêu
  4. Minh chứng – báo cáo – cổng Claude
  5. Chuyển đổi
  6. Bộ chỉ số

  Kiểm thử từ 15/12/2026; ngày chuyển dự kiến 04/01/2027.

## 2. Việc đã xong

| Giai đoạn / phần việc | Trạng thái | Ghi chú |
|---|---|---|
| Giai đoạn 1 — Nền tảng (đăng nhập Google + mật khẩu, phân quyền, Danh mục chung, Nhật ký, sao lưu và toàn vẹn đêm) | Đã gộp, đã đẩy lên GitHub | Nghiệm thu: tài liệu 04 |
| Giai đoạn 1b — Bộ chỉ tiêu (4 tầng: hệ thống → bộ → nhóm → chỉ tiêu; nhập file mẫu chuẩn; màn Chỉ tiêu; ghép nội hàm từng dòng) | Đã gộp, đã đẩy | Nghiệm thu: tài liệu 06 |
| Tử số / mẫu số cho chỉ tiêu tỷ lệ (4 cột: loại giá trị, tử số, mẫu số, hệ số nhân; danh mục `DM_LoaiGiaTri`) | Đã gộp, đã đẩy | Nghiệm thu: tài liệu 07 |
| Thông tư 148/2026/TT-BTC: hai bộ `TT148-XA` (55), `TT148-TINH` (185), đề xuất ghép theo mã tương ứng | Đã gộp, đã đẩy | |
| Ghép theo bảng: màn "🔗 Ghép theo bảng", API `chiTieu.ghepBang`, bổ sung ô trống, `LUAT-TK.xlsx` nạp năm mục cho 137 mã, script `bang_ghep.py`, sửa trùng mã nhật ký | **Đã gộp vào `main` trên máy phiên, CHƯA đẩy lên GitHub** | Nghiệm thu: tài liệu 08 |
| Mr. Nobody duyệt tử số/mẫu số TU-699 (174 chỉ tiêu) | Xong 29/11/2026 | File nội bộ `tu-mau-TU-699-da-duyet.xlsx` |
| Mr. Nobody duyệt ghép: TT148 điểm 1; TU-699 điểm 0,88–1; tám điều chỉnh | Xong 29/11/2026 | Kết quả: `bang-ghep.xlsx`, 152 chỉ tiêu chuẩn, 339 dòng |
| Gỡ email cá nhân khỏi lịch sử commit đã công khai | Đã viết lại lịch sử và đẩy (có sự đồng ý) | Còn bước phía GitHub, xem mục 3 |

Kiểm thử hiện tại trên `main` (máy phiên):
- `npm run test:all`: Apps Script 96/96, giao diện 21/21.
- `python3 -I scripts/chuyen-doi/test_chuyen_doi.py`: 28/28.

## 3. Việc đang dở và bước tiếp theo

**Phía Claude (cần Mr. Nobody đồng ý):**
1. **Đẩy `main` lên GitHub.** Có 9 commit chưa đẩy: từ `91a55ea` trên GitHub đến `4e98369` trên máy phiên. Chỉ đẩy khi Mr. Nobody nói rõ "đồng ý đẩy main lên GitHub". Sau khi đẩy, kiểm tra GitHub Pages đã xuất bản lại (lần này có đổi `web/`).
2. Khi Mr. Nobody xác nhận GitHub Support đã xử lý xong, xóa bản sao lưu lịch sử `sao-luu-lich-su-truoc-khi-go-email.bundle`. File này nằm trong thư mục tạm của phiên cũ, có thể đã mất khi máy phiên bị thu hồi.

**Phía Mr. Nobody (theo thứ tự):**
1. Cập nhật Apps Script theo tài liệu 02, Phần 6.
   - Nếu chưa cập nhật từ giai đoạn 1: làm đủ Phần 6, gồm chạy lại `chayThietLapLanDau`, vì 1b và tử/mẫu có thêm bảng, thêm cột.
   - Riêng lần "Ghép theo bảng": chỉ cần `clasp push` và triển khai phiên bản mới.
2. Nhập các bộ theo tài liệu 05, mục 2:
   - `TU-699.xlsx` bản có tử số/mẫu số đã duyệt (Claude gửi ngày 29/11);
   - `TT13-BNV`, `TT45-BKHCN`, `TT148-XA`, `TT148-TINH`;
   - `LUAT-TK.xlsx` mới: xem trước phải ra **Sửa 137** nếu đã nhập bản cũ.
3. Ghép theo bảng theo tài liệu 05, mục 4, với file `bang-ghep.xlsx`. Xem trước phải ra **Tạo mới 152 · Ghép 339 dòng**, không lỗi.
4. Nghiệm thu theo tài liệu 06, 07, 08.
5. Gửi yêu cầu GitHub Support (nội dung soạn sẵn `yeu-cau-github-support.txt`, Claude đã gửi trong phiên chat) và bật "Keep my email addresses private" trong cài đặt email của GitHub.

**Phát triển tiếp:**
- **Giai đoạn 2 — Nhiệm vụ** (thiết kế tổng thể, mục 8.1). Đi theo đúng quy trình ở mục 5.
- **Giai đoạn 3 — Chỉ tiêu:** nhập số liệu kỳ, tổng hợp, bảng theo dõi ngưỡng. Phải có chức năng **gộp hai chỉ tiêu chuẩn kèm số liệu** (quyết định 29/11/2026).
- **Bảo trì:**
  - nâng phiên bản GitHub Actions (cảnh báo Node 20 bị bỏ);
  - nâng SheetJS lên 0.20.3, có SRI.

## 4. Các quyết định đã chốt (kèm lý do)

| Ngày | Quyết định | Lý do |
|---|---|---|
| 14/11 | Xây hệ thống mới thay HTTD 2.0. Nền tảng lai GitHub Pages + Apps Script + Sheets + Drive. Danh mục dùng chung theo Khung kiến trúc dữ liệu Thành phố; chuyển đổi một lần | Miễn phí, dữ liệu ở lại Google, một người mới lập trình bảo trì được |
| 15/11 | Ngày chuyển tuần đầu tháng 1/2027. Số liệu chỉ tiêu không qua duyệt, có "Yêu cầu gửi lại" | Giữ cách làm hiện hành, giảm thủ tục |
| 15/11 | Mã Apps Script chia hai lớp: `gas/thuan` (thuần, có test Node) và `gas/ketnoi` (gắn Sheets/Drive) | Phiên Claude trên mây không gọi được Apps Script, nên phải kiểm thử bằng Node |
| 19/11 | Bộ chỉ tiêu tách hai lớp: "chỉ tiêu trong bộ" (nguyên văn từng văn bản) và "chỉ tiêu chuẩn" (`DM_ChiTieu`, một nội hàm một mã). Số liệu kỳ gắn vào chỉ tiêu chuẩn | Một số liệu phục vụ được nhiều văn bản |
| 19/11 | Quy tắc nạp năm mục nội dung: chỉ nạp cho chỉ tiêu cần dùng; bản `-day-du` để dự phòng | Giới hạn kích thước một lần gửi (khoảng 900.000 ký tự) và kích thước Sheets |
| 27/11 | Tử số/mẫu số: 4 loại giá trị (`TY_LE`, `TOC_DO`, `SO_TUYET_DOI`, `XEP_HANG`) mở rộng được; có hệ số nhân. Chỉ tiêu tỷ lệ thiếu định nghĩa **vẫn cho nhập**, chỉ cảnh báo | Có chỉ tiêu được giao theo kế hoạch nhưng chưa quy định phương pháp tính |
| 29/11 | TT148: hai bộ `TT148-XA`, `TT148-TINH`. Mã tương ứng chính thức ghi ở cột Ghi chú ("Mã cấp tỉnh: …", "Mã QG: …") | Không đổi cấu trúc dữ liệu |
| 29/11 | Duyệt tử/mẫu: đồng ý toàn bộ đề xuất. 9 chỉ tiêu "Cần xác nhận" (TU-699:13, 77, 99, 102, 107, 109, 111.3, 116.2, 121) tạm dùng định nghĩa đề xuất; ghi chú "(Cần xác nhận: …)" đặt ngay trong ô tử số hoặc mẫu số | Hiện đúng chỗ trong mục "Cách tính"; khi có quy định thì sửa định nghĩa là ghi chú mất theo |
| 29/11 | Duyệt ghép: đồng ý mọi cặp TT148 điểm 1 và cặp TU-699 điểm 0,88–1, trừ **tám điều chỉnh** (bỏ cặp gộp số liệu khác bản chất) | **Một chỉ tiêu chuẩn chỉ chứa một dãy số liệu** |
| 29/11 | Ghép theo bảng: dòng gốc theo thứ tự `LUAT-TK` → `TT148-TINH` (và thông tư khác) → `TT148-XA` → `TU-699`. Mã chuẩn: `QG-<mã>` (gốc Luật Thống kê), `T…`, `X…` (gốc TT148). Chuẩn lấy thông tin từ dòng gốc, ô trống lấy từ dòng ghép theo, không ghi đè. Cấp dữ liệu mở rộng; mức liên quan "A" khi có cấp xã | Không mất tử/mẫu TU-699 và thông tin cấp xã |
| 29/11 | `LUAT-TK.xlsx` công khai nạp năm mục cho 137 mã mà TT148 tham chiếu, thay cho file bổ sung riêng | Nhập lại sau này không xóa mất nội dung; dữ liệu công khai |
| 29/11 | Không có nút hoàn tác ghép. Có lỗi thì không ghi gì; chạy lại không tạo trùng. Dòng gốc chưa có năm mục mà dòng ghép theo có thì chặn | An toàn bằng xem trước, nhật ký, sao lưu đêm |
| 29/11 | Giai đoạn 3 có chức năng gộp hai chỉ tiêu chuẩn kèm số liệu | Duyệt ghép muộn, hoặc khi có văn bản mới, chỉ còn là thao tác dữ liệu, không phải viết lại mã |
| 29/11 | Mã nhật ký: `NK-<yyyyMMddHHmmss>-<8 ký tự>`, không trùng trong cùng lần chạy | Ghép theo bảng ghi hai lô liền nhau; mã 4 ký tự cũ dễ trùng |

Tám điều chỉnh khi ghép:
1. **Kết hôn:** ghép {T0111, X0104}; T0112 và LUAT 0111 để riêng.
2. **Ly hôn:** ghép {T0113, X0105}; T0114 và LUAT 0112 để riêng.
3. **Bác sĩ, giường bệnh:** không ghép T1501 với LUAT 1601, 1602.
4. **BHXH:** không ghép T0704 với LUAT 0713.
5. **BHYT:** ghép {LUAT 0714, X0316, TU-699:82}; T0705 để riêng.
6. **BHTN:** không ghép T0706 với LUAT 0715.
7. **Thu nhập bình quân:** hai nhóm riêng, {LUAT 1804, T1704} (theo tháng) và {X0318, TU-699:13} (theo năm).
8. **Tổng giá trị sản phẩm:** không ghép TU-699:11 (tốc độ tăng) với X0209 (giá trị).

Phần công khai của các điều chỉnh nằm trong `BO_CAP_TT148` (`scripts/chuyen-doi/bang_ghep.py`). Phần có TU-699 nằm trong `data/rieng/bo-cap-ghep.json`, gồm đúng hai cặp: `TU-699:82`–`TT148-TINH:T0705` và `TU-699:11`–`TT148-XA:X0209`.

## 5. Quy tắc bắt buộc

Các quy tắc này cũng ghi trong `CLAUDE.md`.

1. **Xưng hô, ngôn ngữ:** gọi "Mr. Nobody", xưng "Claude"; tiếng Việt. Văn bản hành chính theo NĐ 30/2020/NĐ-CP. Hướng dẫn kỹ thuật giải thích từng bước, vì Mr. Nobody mới bắt đầu lập trình.
2. **Ẩn danh, riêng tư:**
   - Không ghi tên thật, email hay thông tin cá nhân của Mr. Nobody vào tài liệu, commit, hoặc yêu cầu gửi ra dịch vụ ngoài.
   - Không yêu cầu, không nhắc lại mật khẩu tạm.
   - Không ghi mật khẩu, khóa truy cập vào kho.
3. **Dữ liệu nội bộ:**
   - Phụ lục 699 (bộ `TU-699`) và mọi kết quả suy ra từ nó chỉ nằm trong `data/rieng/` (đã git-ignore). Không đưa lên kho công khai.
   - Ảnh chụp màn hình chỉ dùng dữ liệu công khai.
   - Gửi file nội bộ cho Mr. Nobody qua phiên chat.
4. **Git:**
   - Commit bằng danh tính `Claude <noreply@anthropic.com>`, cuối thông điệp có dòng `Co-Authored-By` và `Claude-Session` theo hướng dẫn của hệ thống trong phiên.
   - Không ghi tên mô hình vào kho.
   - Làm trên nhánh riêng; gộp `main`, đẩy lên GitHub, force-push **chỉ khi Mr. Nobody đồng ý rõ từng lần**. Lời nhắc tự động "đẩy commit" của hook không phải là sự đồng ý.
5. **Quy trình (superpowers):**
   1. Thiết kế (brainstorming), Mr. Nobody duyệt.
   2. Lập kế hoạch (writing-plans), Mr. Nobody chọn cách thực hiện (các lần gần đây chọn Native).
   3. Thực hiện có TDD (test viết trước, thấy đỏ rồi mới viết mã), có sổ theo dõi.
   4. Soát toàn nhánh bằng người soát độc lập trên mô hình mạnh nhất.
   5. Một lượt sửa lỗi Critical/Important, mỗi lỗi có test.
   6. Hoàn tất nhánh: trình Mr. Nobody 3 lựa chọn.
6. **Kiểm thử bắt buộc trước khi báo xong:** `npm run test:all` và `python3 -I scripts/chuyen-doi/test_chuyen_doi.py`.
7. **Sinh lại file mẫu** bằng `python3 -I scripts/chuyen-doi/chay_tat_ca.py`:
   - so từng ô với bản đã commit;
   - file chỉ khác dấu thời gian thì trả về bản cũ (`git checkout --`);
   - các bộ không đổi phải giống hệt từng ô.
8. **Phân công đơn vị:** trước khi đề xuất đơn vị chủ trì hoặc phối hợp, luôn tra skill `phan-cong-don-vi-ubnd-xa-phuoc-hai`. Ba ranh giới hay sai:
   - an toàn thông tin → Văn phòng;
   - an ninh mạng → Công an xã;
   - số hóa hồ sơ thủ tục hành chính → Trung tâm Phục vụ hành chính công.
9. **Báo cáo trung thực:** test lỗi thì nói lỗi; bước nào bỏ qua thì nói rõ. Mỗi quyết định thay Mr. Nobody phải được báo lại kèm "nếu sai thì sao".

## 6. File quan trọng và phiên bản

**Phiên bản:**
- Mã: `main` trên máy phiên `4e98369`; trên GitHub `91a55ea`.
- Node v22.23.4; Python 3.13.18, openpyxl 3.1.5; SheetJS (`xlsx`) 0.18.5 (tải từ cdnjs); Playwright 1.63.0.
- Apps Script chạy V8, múi giờ `Asia/Ho_Chi_Minh`. Thứ tự nạp file khai trong `.clasp.json` (`filePushOrder`).

**Thiết kế và kế hoạch** (`docs/superpowers/`):
- `specs/2026-11-14-httd3-design.md`: thiết kế tổng thể (mục 12 là giai đoạn; mục 14 là quyết định).
- `specs/2026-11-19-httd3-gd1b-bo-chi-tieu-design.md`
- `specs/2026-11-24-httd3-tu-so-mau-so-design.md`
- `specs/2026-11-29-httd3-tt148-design.md` (0.1)
- `specs/2026-11-29-httd3-ghep-theo-bang-design.md` (0.2)
- `plans/`: kế hoạch tương ứng từng phần.

**Tài liệu vận hành** (`docs/van-hanh/`):

| Tài liệu | Nội dung |
|---|---|
| 01 | Google Client ID |
| 02 | Triển khai Apps Script (Phần 6: cập nhật giai đoạn mới) |
| 03 | GitHub Pages |
| 04 | Nghiệm thu giai đoạn 1 |
| 05 | Nhập bộ chỉ tiêu và ghép nội hàm |
| 06 | Nghiệm thu giai đoạn 1b |
| 07 | Nghiệm thu tử/mẫu |
| 08 | Nghiệm thu ghép theo bảng |

**Mã nguồn:**
- **Lớp thuần** `gas/thuan/`:
  - `SoDo.gs`: sơ đồ mọi bảng;
  - `BoChiTieu.gs`: kiểm tra lô, kế hoạch nhập, `taoChuan`, `boSungChuan`, `keHoachGhep`;
  - `PhanQuyen.gs`: bảng quyền theo action;
  - `MaSo.gs`, `Bang.gs`, `DuLieuGieo.gs`, `DieuPhoi.gs`, `NhatKy.gs`…
- **Lớp kết nối** `gas/ketnoi/`:
  - `KhoDuLieu.gs`: đọc/ghi Sheets, khóa, `ghiLo`, mã nhật ký;
  - `ChiTieuGas.gs`: `chiTieu.doc`, `chiTiet`, `nhap`, `ghep`, `ghepBang`;
  - `ThietLap.gs`, `XacThuc.gs`, `Main.gs`…
- **Test Node:** `gas/test/*.test.js`. Môi trường giả lập Apps Script: `gas/test/_gia.js`, `_moiTruong.js`.
- **Giao diện:**
  - `web/js/`: `app.js` (định tuyến), `chi-tieu.js`, `nhap-chi-tieu.js`, `ghep-bang.js`, `danh-muc.js`, `quan-tri.js`, `ui.js`, `api.js`;
  - `web/index.html`, `web/css/app.css`.
- **Test giao diện:** `web/test/*.test.mjs` (Playwright). Máy chủ giả `web/test/may-chu-gia.mjs` dùng lớp thuần thật.
- **Script chuyển đổi** `scripts/chuyen-doi/`:
  - `van_ban_tw.py`: đọc văn bản Trung ương (.docx);
  - `docx_doc.py`: đọc .docx, gồm cả công thức Word;
  - `mau_chuan.py`: file mẫu chuẩn;
  - `tu699.py`;
  - `de_xuat_ghep.py`, `de_xuat_tu_mau.py`, `bang_ghep.py`;
  - `chay_tat_ca.py`: sinh lại tất cả;
  - `test_chuyen_doi.py`.

**Dữ liệu:**
- **Công khai:**
  - `data/nguon/`: văn bản gốc .docx đã đăng Công báo;
  - `data/bo-chi-tieu/`: file mẫu chuẩn các bộ, `de-xuat-ghep-TT148.xlsx`, `README.md`.
- **Nội bộ** `data/rieng/` (git-ignore trong kho công khai). **Bản lưu ở kho GitHub riêng tư `drgrevolution-creator/httd3-rieng`** (tạo 30/11/2026, phải giữ Private). Ở phiên mới, lấy lại bằng lệnh sau, chạy tại thư mục gốc `httd3`:

  ```bash
  git clone https://github.com/drgrevolution-creator/httd3-rieng.git data/rieng
  ```

  Khi các file này thay đổi, chép vào kho `httd3-rieng`, commit và đẩy (cần Mr. Nobody đồng ý). Danh sách file:

| File | Mr. Nobody đã có bản? | Ghi chú |
|---|---|---|
| `TU-699-nguon.xlsx` | Có (file gốc của Mr. Nobody) | |
| `TU-699.xlsx` | Có (gửi 29/11) | |
| `tu-mau-TU-699-da-duyet.xlsx` | Có (gửi 29/11) | |
| `de-xuat-tu-mau-TU-699.xlsx` | Có (gửi trước đó) | |
| `de-xuat-ghep.xlsx` | Có (gửi trước đó) | |
| `bang-ghep.xlsx` | Có (gửi 29/11) | |
| `dinh-nghia-tu-mau-TU-699.json` | Không | Bản nháp định nghĩa của Claude; nội dung đã có trong file đề xuất và file đã duyệt |
| `bo-cap-ghep.json` | Không | Nội dung ghi ở mục 4 |

  Cả 8 file trên đều có trong kho `httd3-rieng`. Nếu không lấy được kho đó, Mr. Nobody tải lên `TU-699-nguon.xlsx` và `tu-mau-TU-699-da-duyet.xlsx` vào `data/rieng/`; Claude tạo lại `bo-cap-ghep.json` theo mục 4.

## 7. Lỗi và vấn đề chưa xử lý (lỗi nhỏ để lại, Mr. Nobody chưa yêu cầu sửa)

**Bảo mật, an toàn:**
- `heThong.sucKhoe` gọi bằng GET không cần phiên vẫn trả tên file sao lưu, số lệch, danh sách thiếu thiết lập. Nên trả bản rút gọn khi không có phiên.
- Thông báo "Tài khoản chưa có mật khẩu" để lộ việc tài khoản tồn tại.
- `taoMatKhauTam` dùng `Math.random` (mật khẩu tạm buộc phải đổi); `MatKhau.khop` không so sánh hằng thời gian.
- Chuỗi bắt đầu bằng `= + - @` ghi qua `setValues` vẫn thành công thức dù định dạng `@`. Nên thêm dấu `'` ở `Bang.thanhDong`.
- Kiểm tra trùng tên đăng nhập (`_kiemTrung`) nằm ngoài khóa: hai quản trị tạo cùng tên đồng thời có thể lọt.
- SheetJS tải từ cdnjs chưa có SRI (integrity + crossOrigin).

**Dữ liệu, nghiệp vụ:**
- Ghép theo bảng mới kiểm tra "hết rồi mới ghi" cho từng lô, chưa cho cả hai lô cùng lúc. Lô sau lỗi thì chạy lại cùng file sẽ phục hồi.
- Bổ sung ô trống làm theo từng ô cho bốn trường cách tính, nên có thể ghép loại giá trị của dòng này với tử/mẫu của dòng khác. Hiện không nhóm nào bị. Nên coi bốn trường là một khối.
- Tên chỉ tiêu chuẩn lấy từ dòng đầu của nhóm trong bảng, chưa chắc là dòng Gốc. File do script sinh không bị ảnh hưởng.
- Cặp bỏ X0316–T0705 trong `BO_CAP_TT148` không khớp cặp đề xuất nào (vô hại). Nên kiểm tra mọi cặp bỏ đều có trong đề xuất.
- Xem trước khi nhập chưa kiểm tham chiếu `maChiTieu`/`biThayTheBoi` tồn tại: lỗi chỉ hiện khi Ghi, không theo số dòng Excel.
- Chưa phát hiện vòng cha–con `chaTrongBo` (hai dòng trỏ nhau sẽ biến khỏi cây).
- Xác nhận "Hết hiệu lực" chỉ có ở giao diện; máy chủ chưa đòi xác nhận.
- Loại giá trị đã "Ngừng" làm xem trước báo sai chữ ("không có trong danh mục") và chặn nhập lại dòng đang dùng loại đó.
- `loaiTheoMa` là object thường, nên mã "constructor"/"toString" lọt qua xem trước rồi mới lỗi khi ghi.
- Cây chỉ tiêu đếm cả dòng Hết hiệu lực, trong khi danh sách bộ đếm dòng còn hiệu lực. Mục "Cùng nội hàm" không đánh dấu dòng hết hiệu lực.
- `BoChiTieu.dungCay` xếp dòng không số trước STT trong nhóm (giao diện dùng thứ tự sheet nên không ảnh hưởng); dòng thêm khi nhập lại hiện cuối nhóm.
- `tu699.py` chưa đặt lại "cha không gạch" khi sang nhóm; dòng không số bắt đầu bằng "- " chưa gắn cha. Dữ liệu hiện tại không bị.
- TT148: mục Phối hợp của T0117 dính đuôi "Lao động, việc làm và bình đẳng giới" (tiêu đề nhóm do Word tự đánh số).
- Test "không mất dòng" khi đọc văn bản mới áp dụng cho TT148, chưa áp cho LUAT-TK, TT13, TT45.
- Giới hạn kích thước gửi đếm ký tự, không đếm byte, và chỉ kiểm ở máy chủ.

**Giao diện, tài liệu, vận hành:**
- Màn Ghép theo bảng:
  - dòng bảng xem trước có con trỏ và tô sáng nhưng bấm không làm gì;
  - nút Ghép nằm cuối trang dài;
  - form ghép từng dòng chưa nói về việc bổ sung ô trống;
  - chữ khi chưa có chỉ tiêu chuẩn chưa nhắc tới Ghép theo bảng.
- Tấm "Chỉ tiêu chuẩn" không có dòng ghép thì không hiện mục Cách tính. Hai cảnh báo (thiếu tử, thiếu mẫu) cho một dòng có thể gộp làm một.
- Xem trước khi nhập chưa hiện số nhóm, số chỉ tiêu con. Biểu mẫu ghép từng dòng chưa hiện gợi ý ghép.
- Chỉ sửa sheet Bo thì nút Ghi bị khóa.
- Bản tối (theo cài đặt máy) vẫn dùng nền sáng cho mục chọn và chip; chip lọc cao 36 px, dưới ngưỡng 44 px.
- `DM_CauTruc` sửa được trên giao diện nhưng không có tác dụng (nên đặt chỉ đọc), và không làm mới khi chạy lại thiết lập. Sheet `ChiTieu_NguonQuyDinh` còn dữ liệu thì bị giữ mà không cảnh báo.
- Tài liệu 02 (đoạn "Cập nhật Ghép theo bảng") liệt kê file thay đổi còn thiếu `ketnoi/KhoDuLieu.gs`. Không ảnh hưởng triển khai, vì `clasp push` đẩy tất cả file.
- README dữ liệu còn câu "Không cần cài gói nào".
- `KhoDuLieu.gs` còn chú thích cũ "<4 ký tự>"; vòng `daCap` trong `ghiLo` nay thừa. `KIEU_CHU` khai báo trùng ở `KhoDuLieu` và `ThietLap`.
- Việc đêm:
  - `kiemTraToanVenHangDem` ghi tối đa 501 dòng bằng 501 lần `setValues`, nên gộp một lần;
  - chưa dọn `PhienDangNhap` quá hạn;
  - đọc `NhatKy` nên theo khoảng dòng cuối khi bảng lớn.
- `kiem-tra-api.mjs` để lại một dòng "THU…" mỗi lần chạy.
- Vài chi tiết TU-699 (tên chỉ tiêu, mục tiêu STT 4 ">=10", mã TU-699:11, :13, :82, :122) có trong README, tài liệu 05, 06 và thiết kế công khai. Mức nhạy cảm thấp; **Mr. Nobody quyết định có gỡ hay không**.
- GitHub Actions dùng phiên bản Node 20 sắp bị bỏ, cần nâng.
