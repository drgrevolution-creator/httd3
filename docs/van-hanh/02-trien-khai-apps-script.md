# 02. Triển khai API Apps Script và thiết lập lần đầu

Kết quả cuối: một địa chỉ `https://script.google.com/macros/s/.../exec` là API của hệ thống; ba file Sheets, thư mục Drive `HTTD3/`, tài khoản `quantri` và lịch đêm đã được tạo.

Có hai cách đưa mã lên Apps Script. **Cách A** dùng công cụ `clasp` (khuyên dùng, lặp lại được). **Cách B** dán tay từng file (khi máy không cài được Node).

## Phần 1. Tạo dự án Apps Script (cả hai cách)

1. Đăng nhập Gmail của HTTD, vào `https://script.google.com` → **New project**.
2. Bấm vào tên "Untitled project" ở góc trên trái, đổi thành `HTTD3 API` → **Rename**.
3. Bấm biểu tượng bánh răng **Project Settings**:
   - Tích **Show "appsscript.json" manifest file in editor**.
   - Mục **Script ID**: bấm **Copy**. Dán vào file `.clasp.json` trong kho mã, thay `DIEN_SAU_KHI_TAO`.
   - Mục **Script Properties** → **Add script property**, thêm ba dòng rồi **Save**:
     - `EMAIL_QUAN_TRI` = Gmail của bạn (tài khoản quản trị đầu tiên sẽ gắn với Gmail này)
     - `HO_TEN_QUAN_TRI` = họ tên bạn
     - `GOOGLE_CLIENT_ID` = Client ID từ tài liệu 01 (nếu chưa có, thêm sau)

## Phần 2A. Đẩy mã bằng clasp (khuyên dùng)

Làm trên máy tính của bạn, trong cửa sổ dòng lệnh (Windows: PowerShell; macOS: Terminal).

1. Cài Node.js bản LTS từ `https://nodejs.org` (bấm Next đến hết). Đóng rồi mở lại cửa sổ dòng lệnh.
2. Cài clasp: `npm install -g @google/clasp`
3. Bật Apps Script API cho tài khoản: mở `https://script.google.com/home/usersettings` → bật **Google Apps Script API**.
4. Đăng nhập clasp: `clasp login` → trình duyệt mở ra → chọn Gmail của HTTD → **Allow**. (Chỉ làm một lần; thông tin lưu ở file `.clasprc.json` trong thư mục người dùng, đã nằm trong `.gitignore`.)
5. Tải kho mã về máy (nếu chưa): `git clone https://github.com/<tên-github>/httd3.git` rồi `cd httd3`.
6. Đẩy mã: `clasp push`. Lần đầu clasp hỏi có ghi đè manifest không → gõ `y`. Kết quả in danh sách file đã đẩy (phải thấy `thuan/SoDo.gs`, `ketnoi/KhoDuLieu.gs`, `Main.gs`...; **không** được thấy file `test/`).
7. Mở lại trang Apps Script (F5): các file đã xuất hiện ở cột trái.

Mỗi lần Claude cập nhật mã trên GitHub, bạn chỉ cần: `git pull` rồi `clasp push`, sau đó làm **Phần 5** để cập nhật bản triển khai.

## Phần 2B. Dán tay (không dùng clasp)

Trong trang Apps Script, với **từng file** trong thư mục `gas/` của kho mã, **theo đúng thứ tự trong `filePushOrder` của `.clasp.json`** (các file `thuan/` trước, rồi `ketnoi/KhoDuLieu`, rồi các file `ketnoi/` còn lại, cuối cùng `Main`): bấm **+** cạnh "Files" → **Script** → đặt tên đúng (ví dụ `thuan/SoDo`, bỏ đuôi `.gs`) → xóa nội dung mặc định → dán toàn bộ nội dung file → Ctrl+S. Riêng `appsscript.json`: mở file manifest có sẵn, thay toàn bộ bằng nội dung trong kho. **Không** dán các file trong `gas/test/`.

## Phần 3. Chạy thiết lập lần đầu

1. Trong trang Apps Script, ở thanh công cụ chọn file `ketnoi/ThietLap`, ô chọn hàm (cạnh nút Run) chọn **chayThietLapLanDau**.
2. Bấm **Run**. Lần đầu Google hỏi quyền: **Review permissions** → chọn Gmail → nếu hiện "Google hasn't verified this app": bấm **Advanced** → **Go to HTTD3 API (unsafe)** → **Allow**. (Đây là ứng dụng của chính bạn, chạy trên tài khoản của bạn.)
3. Đợi 1–2 phút. Mở **Execution log** (dưới cùng). Phải thấy các dòng: thư mục Drive, ba file, gieo danh mục, và dòng **MẬT KHẨU TẠM (chỉ hiện một lần)** của tài khoản `quantri`. **Chép mật khẩu này ra giấy ngay.**
4. Vào Google Drive: có thư mục `HTTD3` chứa `HTTD3_DanhMuc`, `HTTD3_DuLieu`, `HTTD3_NhatKy` và các thư mục con. Mở `HTTD3_DuLieu` → sheet `NhiemVu`: dòng 1 phải có đủ 47 cột tiêu đề (cột cuối `tinhTrang`).
5. Kiểm tra: chọn hàm **chayKiemTraThietLap** → Run → log phải in `{"thieu":[]}`. Nếu thiếu `GOOGLE_CLIENT_ID`, thêm ở Script Properties rồi chạy lại.

Chạy lại `chayThietLapLanDau` là an toàn: hàm chỉ tạo phần còn thiếu, không ghi đè dữ liệu, không tạo lại tài khoản.

## Phần 4. Triển khai thành web app (lần đầu)

1. Góc trên phải bấm **Deploy** → **New deployment**.
2. Bấm bánh răng cạnh "Select type" → **Web app**.
3. Điền **Description**: `Giai đoạn 1`. **Execute as**: **Me**. **Who has access**: **Anyone**. (Bắt buộc là Anyone để trang trên GitHub Pages gọi được; mọi thao tác vẫn phải đăng nhập trong hệ thống.)
4. Bấm **Deploy** → **Authorize access** nếu được hỏi → sao chép **Web app URL** (kết thúc bằng `/exec`).
5. Trong kho mã, mở `web/config.js`, thay `DIEN_SAU_KHI_TRIEN_KHAI` bằng URL này. Commit, đẩy lên GitHub.
6. Thử ngay trên máy: `node scripts/kiem-tra-api.mjs "<URL>" quantri "<mật khẩu tạm>"` → mọi dòng phải **ĐẠT**. (Nếu dòng đăng nhập báo tài khoản chưa có mật khẩu, kiểm tra lại Phần 3.)

## Phần 5. Cập nhật mã sau này (giữ nguyên URL)

Sau khi `clasp push` (hoặc dán tay) bản mới: **Deploy** → **Manage deployments** → bấm biểu tượng bút chì cạnh bản đang dùng → **Version**: chọn **New version** → **Deploy**. URL không đổi, trang web dùng được ngay.

Nếu quen dòng lệnh: `clasp deployments` (lấy ID bản triển khai) rồi `clasp deploy -i <ID> -d "mô tả"`.

## Phần 6. Cập nhật lên giai đoạn mới (ví dụ giai đoạn 1b — Bộ chỉ tiêu)

Mỗi giai đoạn mới có thể thêm bảng (sheet) hoặc cột mới. Vì vậy, ngoài đẩy mã, cần **chạy lại thiết lập** để hệ thống tạo phần còn thiếu. Thực hiện như sau.

1. **Tải mã mới.** Mở `https://github.com/drgrevolution-creator/httd3` → nút xanh **Code** → **Download ZIP**. Giải nén, ví dụ vào `C:\Users\User\httd3\httd3-main`. Có thể ghi đè thư mục cũ; file `.clasp.json` trong ZIP đã có sẵn mã dự án Apps Script. (Nếu máy đã cài git và đã `git clone`, chỉ cần `git pull`.)
2. **Đẩy mã lên Apps Script.** Mở cửa sổ dòng lệnh (`cmd`) tại thư mục vừa giải nén:

   ```bash
   cd C:\Users\User\httd3\httd3-main
   ```

   ```bash
   clasp push
   ```

   Khi được hỏi ghi đè manifest thì gõ `y`. Danh sách file đẩy lên phải có thêm `thuan/BoChiTieu.gs` và `ketnoi/ChiTieuGas.gs`.
3. **Chạy lại thiết lập.** Trong trang Apps Script, mở file `ketnoi/ThietLap`, chọn hàm **chayThietLapLanDau**, bấm **Run**. Đọc **Execution log**:
   - Phải thấy dòng `Gieo DM_BoChiTieu: 5 dòng` và dòng `Tài khoản quản trị đã có, không tạo lại`. Lần chạy lại này **không** in mật khẩu tạm mới; mật khẩu đang dùng giữ nguyên.
   - Mở file `HTTD3_DuLieu` trên Drive: có sheet mới `ChiTieu_TrongBo`; sheet cũ `ChiTieu_NguonQuyDinh` (trống) không còn. File `HTTD3_DanhMuc` có sheet mới `DM_BoChiTieu` gồm 5 bộ.
   - Nếu bảng `DM_ChiTieu` đã có dòng từ giai đoạn 1, log có dòng **"Đã bổ sung 11 cột cho DM_ChiTieu (giữ nguyên dữ liệu): …"**. Đây là bình thường: hệ thống chèn cột mới đúng chỗ, dữ liệu cũ dịch theo, không mất gì.
   - Nếu có dòng **"CẢNH BÁO <tên bảng>: tiêu đề hiện có khác sơ đồ, không ghi đè vì sheet đã có dữ liệu"**: tiêu đề sheet đó đã bị sửa tay nên hệ thống không tự chuyển được. Để bảo vệ dữ liệu, mọi thao tác đọc/ghi bảng đó sẽ báo "có tiêu đề cột khác sơ đồ" cho đến khi được xử lý. Dừng lại, chụp log gửi Claude. Không tự sửa tiêu đề.
4. **Kiểm tra.** Chọn hàm **chayKiemTraThietLap** → **Run** → log phải in `{"thieu":[]}`. Hàm này kiểm cả tiêu đề từng sheet; nếu thấy `"tiêu đề <tên bảng>"` trong danh sách, xem lại bước 3.
5. **Triển khai phiên bản mới** theo Phần 5 (Manage deployments → bút chì → **New version** → Deploy). URL giữ nguyên.
6. **Trang web** trên GitHub Pages tự cập nhật sau khi Claude gộp mã vào nhánh `main`, thường trong 1–2 phút. Mở trang, bấm Ctrl+F5 (trên điện thoại: kéo xuống để tải lại). Menu phải có thêm mục **📊 Chỉ tiêu**.

Sau đó làm tiếp tài liệu 05 (nhập bộ chỉ tiêu) và 06 (nghiệm thu giai đoạn 1b).

**Cập nhật "Ghép theo bảng" (29/11/2026):** lần này không thêm bảng hay cột, nên **không cần** chạy lại thiết lập (bước 3, 4). Chỉ làm bước 1, 2 (`clasp push`; các file thay đổi: `thuan/BoChiTieu.gs`, `thuan/PhanQuyen.gs`, `ketnoi/ChiTieuGas.gs`), rồi bước 5 (triển khai phiên bản mới) và bước 6 (tải lại trang web). Sau đó làm tài liệu 05 mục 2 (nhập lại `LUAT-TK.xlsx`) và mục 4, rồi nghiệm thu theo tài liệu 08.

**Cập nhật giai đoạn 2a — Giao nhiệm vụ (01/12/2026):** lần này bảng `NhiemVu` có thêm 3 cột, nên **phải** chạy lại thiết lập. Làm như sau.

1. Bước 1, 2 như trên (`clasp push`). Danh sách file đẩy lên phải có thêm `thuan/NhiemVuThuan.gs` và `ketnoi/NhiemVuGas.gs`. Các file khác thay đổi: `Main.gs`, `ketnoi/KhoDuLieu.gs`, `thuan/SoDo.gs`, `thuan/PhanQuyen.gs`, `thuan/DieuPhoi.gs`.
2. Bước 3: chạy **chayThietLapLanDau**, đọc Execution log:
   - Nếu sheet `NhiemVu` (file `HTTD3_DuLieu`) **đã có dòng dữ liệu**: phải thấy dòng **"Đã bổ sung 3 cột cho NhiemVu (giữ nguyên dữ liệu): sttTrongVanBan, chuKyHan, lyDoKetThuc"**.
   - Nếu sheet `NhiemVu` **chưa có dữ liệu**: không có dòng trên; hệ thống ghi lại tiêu đề, sheet có thêm ba cột "Số thứ tự trong văn bản", "Chu kỳ hạn", "Lý do kết thúc / mở lại" ở cuối phần cột nghiệp vụ.
   - Không được có dòng "CẢNH BÁO NhiemVu". Nếu có, dừng lại, chụp log gửi Claude.
3. Bước 4: chạy **chayKiemTraThietLap**, log phải in `{"thieu":[]}`.
4. Bước 5: triển khai phiên bản mới (Manage deployments → bút chì → **New version** → Deploy).
5. Bước 6: tải lại trang web. Menu có thêm **✅ Việc của tôi** (quản trị, chuyên viên) và **📋 Nhiệm vụ** (mọi người).
6. Vào **⚙️ Quản trị**, kiểm tra mỗi chuyên viên đã có **Lĩnh vực phụ trách** đúng. Hệ thống dựa vào đó để tự gán người phụ trách khi nhập nhiệm vụ và để giới hạn chuyên viên chỉ sửa nhiệm vụ đúng lĩnh vực.

Sau đó dùng theo tài liệu 10 và nghiệm thu theo tài liệu 09.

**Cập nhật đợt 2d — Cổng Claude: hộp chờ trên Google Sheets (04/12/2026):** lần này có file Sheets mới, thêm 2 cột cho `NhiemVu` và một lịch mới, nên **phải** chạy lại thiết lập.

1. Bước 1, 2 như trên (`clasp push`). Danh sách file đẩy lên phải có thêm `thuan/HopChoThuan.gs` và `ketnoi/HopChoGas.gs`.
2. Bước 3: chạy **chayThietLapLanDau**, đọc Execution log:
   - Nếu sheet `NhiemVu` đã có dòng dữ liệu: có dòng **"Đã bổ sung 2 cột cho NhiemVu (giữ nguyên dữ liệu): maPhieuClaude, ghiChuClaude"** (nếu chưa cập nhật giai đoạn 2a thì là 5 cột, gồm cả ba cột của 2a).
   - Có dòng **"File HTTD3_HopThuClaude: …"**. Chép ID này gửi Claude trong phiên chat. **Không** dán vào GitHub hay tài liệu công khai.
   - Có dòng `Lịch: saoLuuHangDem 01:00, kiemTraToanVenHangDem 02:00, xuLyHopCho mỗi 5 phút`.
   - Nếu có dòng "CẢNH BÁO HTTD3_HopThuClaude: chưa chép được sheet DanhMuc…": một sheet danh mục đang lệch tiêu đề; xử lý như dòng "CẢNH BÁO <tên bảng>" ở bước 3 phía trên.
3. Mở Drive, thư mục `HTTD3`: có file mới `HTTD3_HopThuClaude` với hai sheet `HopCho`, `DanhMuc`. Sheet `DanhMuc` đã có danh sách đơn vị, lĩnh vực.
4. Bước 4: chạy **chayKiemTraThietLap**, log phải in `{"thieu":[]}`.
5. Bước 5: triển khai phiên bản mới. Bước 6: tải lại trang web.

Sau đó dùng và nghiệm thu theo tài liệu 11.

**Cập nhật lên bản 3.0.0 (23/12/2026):** làm theo tài liệu 15 Phần A. **Phải** chạy lại `chayThietLapLanDau` (bổ sung cấu hình, kỳ báo cáo năm 2027 và hai lịch mới 06:00, 07:30). Nếu chưa cập nhật các đợt trước thì chỉ cần làm một lần này, vì `clasp push` đẩy toàn bộ mã.

## Sự cố thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| `clasp push` báo `User has not enabled the Apps Script API` | Làm lại Phần 2A bước 3, đợi 1 phút |
| Chạy hàm báo `CHUA_THIET_LAP` | Chạy `chayThietLapLanDau` trước |
| Trang web báo "Không kết nối được máy chủ" | URL trong `web/config.js` sai hoặc chưa deploy; thử mở `<URL>?action=heThong.sucKhoe` trên trình duyệt, phải thấy JSON |
| Email nhắc không gửi | `batEmail` chưa là `Có`; người dùng chưa có email; hoặc hết hạn mức 100 thư/ngày của Gmail |
