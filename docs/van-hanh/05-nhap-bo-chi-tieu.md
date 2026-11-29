# 05. Nhập bộ chỉ tiêu và ghép nội hàm (giai đoạn 1b)

Người thực hiện: Mr. Nobody (tài khoản `quantri`). Claude hướng dẫn và chuẩn bị file. Cần khoảng 30–45 phút.

Trước khi làm, hệ thống phải đã được cập nhật lên giai đoạn 1b theo **tài liệu 02, Phần 6**.

## 1. Các file cần dùng

| File | Lấy ở đâu | Số chỉ tiêu | Ghi chú |
|---|---|---|---|
| `TU-699.xlsx` | Claude gửi trong phiên chat. Đây là dữ liệu nội bộ nên **không** có trên GitHub | 174 | Nạp đầy đủ |
| `TT13-BNV.xlsx` | GitHub: thư mục `data/bo-chi-tieu/` | 76 | Đủ năm mục cho 0101, 0203, 0205 |
| `TT45-BKHCN.xlsx` | GitHub: thư mục `data/bo-chi-tieu/` | 137 | Chỉ danh mục |
| `TT148-XA.xlsx` | GitHub: thư mục `data/bo-chi-tieu/` | 55 | Hệ thống chỉ tiêu thống kê **cấp xã** theo TT 148/2026/TT-BTC; đủ năm mục cho cả 55 chỉ tiêu |
| `TT148-TINH.xlsx` | GitHub: thư mục `data/bo-chi-tieu/` | 185 | Hệ thống chỉ tiêu thống kê cấp tỉnh theo TT 148/2026/TT-BTC; đủ năm mục cho 47 chỉ tiêu có chỉ tiêu xã tương ứng, còn lại chỉ danh mục |
| `de-xuat-ghep-TT148.xlsx` | GitHub: thư mục `data/bo-chi-tieu/` | 186 cặp | Đề xuất ghép **theo mã tương ứng ghi trong Thông tư** (xã → tỉnh → quốc gia), để duyệt |
| `LUAT-TK.xlsx` | GitHub: thư mục `data/bo-chi-tieu/` | 230 | Đủ năm mục cho 137 chỉ tiêu mà TT 148 cấp tỉnh ghi là tương ứng (dòng gốc khi ghép); các chỉ tiêu khác chỉ danh mục, ghi chú "Nội dung theo NĐ 94/2022/NĐ-CP" |
| `de-xuat-ghep.xlsx` | Claude gửi trong phiên chat | 192 dòng | Danh sách đề xuất ghép TU-699 với các bộ Trung ương (kể cả hai bộ TT148), để Mr. Nobody duyệt |
| `bang-ghep.xlsx` | Claude gửi trong phiên chat (nội bộ) | 152 chỉ tiêu chuẩn, 339 dòng | Bảng ghép đã duyệt, nạp ở màn **🔗 Ghép theo bảng** (mục 4) |

Các file `*-day-du.xlsx` trên GitHub có đủ năm mục cho mọi chỉ tiêu. Giai đoạn này **chưa nhập** các file đó (theo quy tắc ưu tiên đã chốt ngày 19/11/2026). Khi cần, chỉ việc nhập file đầy đủ của bộ đó: hệ thống tự cập nhật, không tạo trùng.

**Cách tải một file trên GitHub:** mở `https://github.com/drgrevolution-creator/httd3/tree/main/data/bo-chi-tieu` → bấm vào tên file → bấm nút **Download raw file** (biểu tượng mũi tên xuống, góc phải).

**Không mở rồi lưu lại các file này bằng Excel trước khi nhập.** Excel có thể đổi `0101` thành `101`. Nếu bắt buộc phải sửa, mở file, sửa, lưu đúng định dạng `.xlsx`, rồi kiểm tra cột "Mã gốc" trong bảng xem trước của màn Nhập.

## 2. Nhập các bộ chỉ tiêu

Làm lần lượt **TU-699 → TT13-BNV → TT45-BKHCN → LUAT-TK → TT148-XA → TT148-TINH**. Mỗi bộ làm như sau:

1. Mở trang HTTD 3.0, đăng nhập bằng `quantri`.
2. Bấm menu **📊 Chỉ tiêu**, rồi bấm nút **📥 Nhập từ file** ở góc phải.
3. Bấm **Chọn tệp**, chọn file của bộ. Chờ vài giây để hệ thống đọc file. Lần đầu mở màn này, trình duyệt tải thêm thư viện đọc Excel.
4. Xem phần tóm tắt. Lần nhập đầu phải thấy **Thêm N** (N là số chỉ tiêu ở bảng mục 1), **Sửa 0**, **Hết hiệu lực 0** và không có lỗi.
5. Ô **Căn cứ** đã điền sẵn "Nhập file …". Có thể sửa thành số, ký hiệu văn bản, ví dụ `Thông tư 13/2025/TT-BNV`.
6. Bấm **Ghi vào hệ thống**. Thông báo xanh hiện "Đã nhập N chỉ tiêu vào bộ …".
7. Quay lại màn **Chỉ tiêu**. Số bên cạnh tên bộ phải đúng bằng N.

**LUAT-TK đã nhập trước ngày 29/11/2026:** nhập lại file `LUAT-TK.xlsx` mới trên GitHub một lần. Tóm tắt phải là **Sửa 137**, Thêm 0, Hết hiệu lực 0. Đây là năm mục nội dung (trích NĐ 94/2022/NĐ-CP) của 137 chỉ tiêu quốc gia sẽ làm dòng gốc khi ghép.

Khi nhập lại một bộ đã có, bấm **Xem … dòng sẽ sửa** để thấy từng mã và cột thay đổi trước khi ghi. Nếu hiện khung đỏ **"… chỉ tiêu đã ghép nội hàm nhưng đổi tên"**: các dòng đó sẽ được **bỏ ghép**, để số liệu sau này không gắn nhầm chỉ tiêu. Trường hợp này hay gặp khi văn bản mới chèn thêm dòng không số làm mã các dòng sau dịch đi. Sau khi nhập, kiểm tra lại các dòng đó và ghép lại nếu vẫn cùng nội hàm.

**Nếu có lỗi:** danh sách lỗi ghi rõ **số dòng trong Excel** (ví dụ "Dòng 7 · tenNguyenVan: Thiếu tên chỉ tiêu"). Nút Ghi bị khóa cho đến khi file hết lỗi. Hãy chụp màn hình gửi Claude; Claude sửa file và gửi lại.

**Nếu thấy dòng đỏ "… chỉ tiêu sẽ chuyển Hết hiệu lực" kèm ô xác nhận:** file đang chọn **thiếu** một số chỉ tiêu so với bộ đã có trong hệ thống. Chỉ tích ô xác nhận khi chắc chắn đây là file đầy đủ, mới hơn của bộ, ví dụ văn bản mới bãi bỏ một số chỉ tiêu. Nếu không chắc, đừng ghi, hỏi Claude trước. Chỉ tiêu "Hết hiệu lực" không bị xóa; nhập lại file đầy đủ thì chúng trở lại "Còn hiệu lực".

## 3. Duyệt danh sách đề xuất ghép nội hàm

"Ghép nội hàm" nghĩa là xác nhận một chỉ tiêu của Thành phố (TU-699) và một chỉ tiêu Trung ương thực chất là **cùng một chỉ tiêu**. Sau khi ghép, hai chỉ tiêu dùng chung một mã chỉ tiêu chuẩn trong hệ thống. Hệ thống **không tự ghép**: chỉ ghép những cặp Mr. Nobody đã duyệt.

1. Mở file `de-xuat-ghep.xlsx`. Mỗi dòng là một chỉ tiêu TU-699, kèm gợi ý (nếu có) chỉ tiêu Trung ương có tên gần giống và điểm giống tên từ 0,6 đến 1.
2. Điền cột **Đồng ý** theo quy ước:
   - `C`: đồng ý ghép với gợi ý trên dòng đó;
   - một mã khác, ví dụ `LUAT-TK:0102`: muốn ghép với chỉ tiêu khác, không phải gợi ý. Nên điền cho cả những dòng không có gợi ý nếu Mr. Nobody biết chỉ tiêu tương ứng;
   - để trống: không ghép.
3. Chỉ có 25/174 chỉ tiêu được gợi ý tự động (tính cả hai bộ TT148), vì máy chỉ so được chữ trong tên. Những cặp giống về nghĩa nhưng khác chữ (ví dụ "Dân số trung bình" và "0102 Dân số, mật độ dân số") cần Mr. Nobody điền tay.
4. Lưu file, gửi lại Claude trong phiên chat.

**Đã duyệt 29/11/2026:** Mr. Nobody đồng ý các cặp có điểm giống tên từ 0,88 đến 1, trừ cặp "tốc độ tăng tổng giá trị sản phẩm" với "tổng giá trị sản phẩm" và cặp tỷ lệ tham gia BHYT với số người tham gia BHYT. Các cặp đã duyệt nằm trong `bang-ghep.xlsx`.

## 3b. Ghép theo Thông tư 148/2026/TT-BTC (bổ sung 29/11/2026)

Thông tư 148 ghi sẵn mã tương ứng: mỗi chỉ tiêu cấp xã ghi mã chỉ tiêu cấp tỉnh, mỗi chỉ tiêu cấp tỉnh ghi mã chỉ tiêu quốc gia. File `de-xuat-ghep-TT148.xlsx` liệt kê đủ các cặp đó:

- 47 cặp xã → tỉnh;
- 139 cặp tỉnh → quốc gia (Luật Thống kê). Chỉ tiêu T1501 "Số bác sĩ, số giường bệnh trên 10.000 dân" ứng với hai mã quốc gia (1601, 1602) nên có hai dòng.

Mỗi cặp có điểm 1 và căn cứ "TT 148/2026/TT-BTC". Mr. Nobody ghi `C` ở cột **Đồng ý** cho các cặp muốn ghép, để trống nếu không ghép, rồi gửi lại Claude. Mỗi chỉ tiêu cũng ghi sẵn mã tương ứng ở mục **Căn cứ, ghi chú** (ví dụ "Mã cấp tỉnh: T0101").

**Đã duyệt 29/11/2026:** đồng ý mọi cặp điểm 1, trừ tám trường hợp gộp số liệu khác bản chất (một chỉ tiêu chuẩn chỉ chứa một dãy số liệu):

- chỉ tiêu ghép hai nội dung: kết hôn (LUAT 0111 ↔ T0111, T0112), ly hôn (LUAT 0112 ↔ T0113, T0114), bác sĩ và giường bệnh (T1501 ↔ LUAT 1601, 1602). Đây cũng là các trường hợp hai chỉ tiêu tỉnh trỏ về một mã quốc gia;
- số người tham gia với tỷ lệ tham gia: BHXH (T0704 ↔ 0713), BHYT (T0705 ↔ 0714, X0316), BHTN (T0706 ↔ 0715);
- thu nhập bình quân theo năm (X0318) với theo tháng (T1704, LUAT 1804).

Các điều chỉnh đã áp trong `bang-ghep.xlsx`. Dòng gốc lấy theo thứ tự: chỉ tiêu quốc gia (`LUAT-TK`), rồi cấp tỉnh (`TT148-TINH`), rồi cấp xã (`TT148-XA`), rồi `TU-699`.

## 4. Ghép theo bảng (cập nhật 29/11/2026)

Trước khi ghép, các bộ trong bảng phải đã có trong hệ thống: `TU-699` (bản có tử số, mẫu số), `LUAT-TK` (bản mới, mục 2), `TT148-TINH`, `TT148-XA`.

1. Màn **📊 Chỉ tiêu** → nút **🔗 Ghép theo bảng** ở góc phải.
2. Bấm **Chọn tệp**, chọn `bang-ghep.xlsx`. Hệ thống đọc file ngay trên máy và so với dữ liệu đang có. **Chưa ghép gì** ở bước này.
3. Xem tóm tắt. Nếu chưa ghép tay cặp nào trước đó, phải thấy **Tạo mới 152 · Bổ sung chuẩn 0 · Ghép 339 dòng · Giữ nguyên 0** và không có lỗi. Bảng bên dưới liệt kê từng mã chỉ tiêu chuẩn, số dòng và trạng thái "Tạo mới" hay "Đã có".
4. Ô **Căn cứ** đã điền sẵn "Ghép nội hàm theo bảng ghép đã duyệt". Giữ nguyên hoặc sửa nếu cần.
5. Bấm **Ghép**. Thông báo xanh: "Đã ghép 339 dòng vào 152 chỉ tiêu chuẩn mới."
6. Kiểm tra: thẻ **Chỉ tiêu chuẩn** ở màn Chỉ tiêu hiện các mã mới, ví dụ `QG-2102` "Tỷ lệ che phủ rừng" với 3 bộ. Bấm vào mã để xem năm mục, mục **Cách tính** và các dòng đang ghép.

**Mã chỉ tiêu chuẩn** đặt theo mã của dòng gốc: `QG-` + mã quốc gia khi dòng gốc thuộc Luật Thống kê (ví dụ `QG-2102`); mã gốc khi dòng gốc thuộc TT148 (ví dụ `T0111`, `X0318`).

**Chỉ tiêu chuẩn lấy thông tin thế nào:**

- Lấy từ dòng **Gốc** trước: năm mục nội dung, tên.
- Ô nào còn trống thì lấy từ các dòng **Ghép theo**, theo thứ tự trong bảng; **không ghi đè** ô đã có. Ví dụ tử số, mẫu số, hệ số của TU-699 sang chỉ tiêu chuẩn có gốc là Luật Thống kê.
- Cấp dữ liệu được mở rộng: nhóm có dòng Thành phố và dòng Xã → "Thành phố/Xã".
- Mức liên quan cấp xã là **A** nếu nhóm có dòng cấp xã.

**An toàn:** có lỗi thì nút Ghép bị khóa và không dòng nào được ghép. Chọn lại cùng file sau khi đã ghép sẽ hiện "Giữ nguyên 339" và nút Ghép bị khóa, vì không có gì để ghép, không tạo trùng. Mọi thay đổi được ghi nhật ký kèm căn cứ. Không có nút hoàn tác. Nếu ghép nhầm, báo Claude: dữ liệu khôi phục được từ nhật ký và bản sao lưu hằng đêm.

### 4a. Ghép từng dòng (trường hợp lẻ)

Dùng khi cần ghép thêm một vài dòng ngoài bảng.

1. Mở chỉ tiêu trên màn **Chỉ tiêu**, bấm **🔗 Ghép nội hàm**.
2. Có hai cách:
   - Điền **Mã mới** để tạo chỉ tiêu chuẩn từ dòng này.
   - Chọn mã ở ô **Ghép với chỉ tiêu chuẩn có sẵn**.
3. Bấm **Ghép**.

Khi ghép vào mã có sẵn, ô còn trống của chỉ tiêu chuẩn cũng được bổ sung từ dòng vừa ghép, theo đúng quy tắc trên. Nhập lại file của bộ **không** xóa các liên kết đã ghép.

## 4b. Duyệt tử số, mẫu số cho TU-699 (bổ sung 27/11/2026)

Mục đích là ghi trước, cho từng chỉ tiêu, cách tính giá trị: loại giá trị, tử số là gì, mẫu số là gì, hệ số nhân. Màn **Nhập số liệu kỳ** ở giai đoạn 3 sẽ dùng các định nghĩa này để hỏi đúng người phụ trách.

1. Mở file `de-xuat-tu-mau-TU-699.xlsx` (Claude gửi trong phiên chat). Mỗi dòng là một chỉ tiêu, gồm loại giá trị, tử số, mẫu số, hệ số do Claude đề xuất, và ghi chú. Ghi chú "Cần xác nhận" là những chỗ nên xem kỹ.
2. Cần sửa gì thì ghi vào cột **Mr. Nobody sửa**, đúng dạng `loai=…; tuSo=…; mauSo=…; heSo=…`, chỉ ghi phần muốn đổi. Ví dụ:
   - `mauSo=Số hộ nghèo đầu kỳ`;
   - `loai=TOC_DO` (khi chỉ tiêu do Thống kê Thành phố tính, xã không có tử/mẫu).

   - ghi `bỏ` nếu không muốn nạp loại giá trị, tử số, mẫu số cho chỉ tiêu đó.

   Khóa viết có dấu hay không dấu đều được (`tử số=…` hoặc `tuSo=…`). Nội dung được phép chứa dấu `;`. Hệ số ghi `10.000` hay `10000` đều được hiểu là mười nghìn. Mã loại giá trị xem ở sheet `LoaiGiaTri` trong file. Không sửa các cột khác. Khi trộn, Claude sẽ báo lại những ô đã áp dụng và những ô không hiểu.
3. Lưu file với tên `tu-mau-TU-699-da-duyet.xlsx` rồi gửi lại Claude.
4. Claude gửi lại `TU-699.xlsx` đã trộn kết quả. Mr. Nobody nhập file này theo mục 2. Bước xem trước phải ra "Sửa N, Thêm 0, Hết hiệu lực 0", với N là số chỉ tiêu có loại giá trị.
5. Mở một chỉ tiêu % trên màn **Chỉ tiêu**: mục **Cách tính** hiện loại giá trị, tử số, mẫu số và công thức.

**Lưu ý:** sau khi đã nạp tử số/mẫu số, **đừng nhập lại bản `TU-699.xlsx` cũ** (bản chưa có bốn cột này), vì sẽ xóa các định nghĩa đã nạp. Nếu bước xem trước bất ngờ báo "Sửa" hàng loạt, hãy dừng và hỏi Claude.

Chỉ tiêu được giao theo kế hoạch mà chưa có quy định phương pháp tính thì để trống tử số và mẫu số. Hệ thống vẫn cho nhập, chỉ cảnh báo, và mục Cách tính ghi "Chưa quy định phương pháp tính".

**Thêm loại giá trị mới:** vào **Danh mục**, chọn **Loại giá trị chỉ tiêu**, bấm **Thêm**. Đánh dấu "Có tử số và mẫu số" nếu loại đó tính bằng tử ÷ mẫu, và ghi hệ số mặc định nếu có.

## 5. Sự cố thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| "Không tải được thư viện đọc Excel" | Mạng chặn `cdnjs.cloudflare.com`; thử mạng khác (4G) rồi chọn lại file |
| "File không đúng mẫu chuẩn: cần hai sheet Bo và ChiTieu" | Chọn nhầm file, ví dụ chọn `de-xuat-ghep.xlsx`; chỉ nhập file mẫu chuẩn |
| "File quá lớn để gửi một lần" | Báo Claude. **Không** tự tách một bộ thành nhiều file, vì những dòng không có trong file sẽ bị chuyển "Hết hiệu lực" |
| Cột Mã gốc hiện `101` thay vì `0101` | File đã bị Excel lưu lại; tải lại file gốc từ GitHub hoặc nhờ Claude gửi lại |
| "Hệ thống đang bận" | Có thao tác ghi khác đang chạy; đợi vài giây rồi bấm Ghi lại |
| "Không có chỉ tiêu chuẩn …" khi ghép | Mã gõ ở ô chọn chưa tồn tại; tạo mới bằng ô **Mã mới** trước |
| "File không phải bảng ghép: cần sheet BangGhep" | Chọn nhầm file ở màn Ghép theo bảng; chọn `bang-ghep.xlsx` |
| Ghép theo bảng báo "… đang ghép với …, không tự chuyển" | Dòng đó đã được ghép tay với mã khác. Chụp màn hình gửi Claude; Claude sửa bảng ghép |
| Ghép theo bảng báo "Không có chỉ tiêu …" | Bộ của dòng đó chưa được nhập; nhập bộ đó (mục 2) rồi chọn lại file |
| Ghép theo bảng báo "Dòng gốc … chưa có năm mục nội dung trong hệ thống, trong khi dòng ghép theo có" | Chưa nhập lại `LUAT-TK.xlsx` mới. Nhập lại theo mục 2 (Sửa 137), rồi chọn lại file bảng ghép. Hệ thống chặn để chỉ tiêu chuẩn không mang nhầm nội dung của văn bản cấp thấp hơn |
