# 10. Giao nhiệm vụ: nhập kế hoạch, việc phát sinh, theo dõi tiến độ

Tài liệu cho giai đoạn 2a. Người dùng: Mr. Nobody (quản trị) và chuyên viên. Trước khi dùng, Apps Script phải được cập nhật theo tài liệu 02, Phần 6, đoạn "Cập nhật giai đoạn 2a".

Có ba cách đưa nhiệm vụ vào hệ thống:

| Cách | Dùng khi | Màn hình |
|---|---|---|
| Nhập từ file | Kế hoạch có phụ lục nhiệm vụ (ví dụ KH09, KH92) | **📋 Nhiệm vụ** → **📥 Nhập từ file** |
| Biểu mẫu nhiệm vụ kế hoạch | Thêm hoặc sửa từng nhiệm vụ của một kế hoạch đã nhập | **📋 Nhiệm vụ** → **➕ Nhiệm vụ kế hoạch** |
| Biểu mẫu việc phát sinh | Việc giao miệng, theo công văn, cuộc họp, việc tự phát sinh | **📋 Nhiệm vụ** → **➕ Việc phát sinh** |

Chỉ tài khoản có vai trò **QUANTRI** hoặc **CHUYENVIEN** mới thấy các nút này. Chuyên viên chỉ thao tác được nhiệm vụ thuộc **lĩnh vực mình phụ trách**. Quản trị thao tác được mọi lĩnh vực.

## 1. Gửi kế hoạch cho Claude, nhận file nhiệm vụ

1. Gửi văn bản kế hoạch (PDF hoặc Word, có phụ lục nhiệm vụ) vào phiên chat với Claude. Ghi kèm:
   - lĩnh vực chính của kế hoạch (CCHC, CDS, KHCN…);
   - mã chương trình công tác nếu có (KH09, KH92, KHDTI, KHNQ57);
   - ngày kết thúc kế hoạch, nếu văn bản không ghi rõ (để quy đổi nhiệm vụ "Thường xuyên").
2. Claude đọc phụ lục, lập file `.xlsx` đúng mẫu bằng script `scripts/chuyen-doi/nhiem_vu_mau.py`, tự kiểm tra trước bằng đúng bộ quy tắc của hệ thống, rồi gửi lại file qua phiên chat.
3. Mở file, đọc cột **Ghi chú của Claude** (cột cuối của sheet `NhiemVu`). Cột này ghi những chỗ Claude chưa chắc, ví dụ đơn vị chưa khớp danh mục, hoặc phụ lục ghi "các cơ quan, đơn vị". Sửa thẳng trong file nếu cần. Hệ thống bỏ qua cột này khi nhập.

**Không** mở file bằng Excel rồi lưu lại nếu Excel tự đổi định dạng ô (ví dụ số thứ tự `01` thành `1`). Nếu cần sửa, sửa bằng Excel nhưng giữ định dạng ô là **Text**.

### Cấu trúc file

- Sheet `VanBan`: dòng 1 là mã cột, dòng 2 là tên cột, **dòng 3** là thông tin văn bản giao. Bắt buộc: số ký hiệu, ngày ban hành (`dd/mm/yyyy`), trích yếu.
- Sheet `NhiemVu`: dòng 1 mã cột, dòng 2 tên cột, **từ dòng 3** mỗi dòng một nhiệm vụ.
- Sheet `HuongDan`: quy ước ngắn. Hệ thống không đọc sheet này.

Không sửa, không xóa dòng 1 và dòng 2. Muốn có file trống để tự điền: màn Nhập → **⬇️ Tải file mẫu trống**.

## 2. Nhập file, xem trước, ghi

1. **📋 Nhiệm vụ** → **📥 Nhập từ file** → chọn file.
2. Hệ thống đọc file ngay trên máy, so với danh mục và nhiệm vụ đang có, rồi hiện **xem trước**:
   - dòng tóm tắt **Thêm N · Sửa M · Giữ nguyên K · Lỗi · Nhắc**;
   - văn bản giao: "văn bản mới, sẽ được thêm vào danh mục" hoặc "văn bản đã có (VB-…)";
   - danh sách **lỗi** và **nhắc**, mỗi dòng bắt đầu bằng "Dòng <số dòng trong Excel>:";
   - các nhiệm vụ sẽ sửa, kèm cột thay đổi; nhiệm vụ có trong hệ thống mà không có trong file; người phụ trách được tự gán;
   - bảng các dòng của file (dòng lỗi tô đỏ).
3. Còn **lỗi** thì nút **Ghi vào hệ thống** bị khóa. Sửa file theo bảng ở mục 3, rồi chọn lại file.
4. Hết lỗi thì bấm **Ghi vào hệ thống**. Thông báo: "Đã nhập N nhiệm vụ của <số ký hiệu> (thêm …, sửa …, giữ nguyên …)."
   - Ô **Căn cứ** để trống thì nhật ký ghi "Nhập kế hoạch <số ký hiệu>".
   - Nhiệm vụ mới có trạng thái **Chưa triển khai**.

**Nhập lại cùng văn bản** (văn bản được nhận theo số ký hiệu + năm ban hành):
- dòng có ô **Mã nhiệm vụ** thì khớp theo mã; không có mã thì khớp theo **số thứ tự trong văn bản**;
- chỉ sửa các cột có trong file; cột bị xóa khỏi file thì giá trị đang có **giữ nguyên**. Trạng thái, phần trăm, kết quả, vướng mắc đã cập nhật cũng **giữ nguyên**;
- nhiệm vụ đang chưa có người phụ trách thì được tự gán (như khi thêm mới); đổi người phụ trách thì email phụ trách đổi theo;
- ô **Người phụ trách** và **Mức độ ưu tiên** để trống không xóa giá trị đang có;
- nhiệm vụ không còn trong file **không bị xóa**, chỉ hiện ở lời nhắc N7.

## 3. Lỗi và lời nhắc

**Lỗi** chặn ghi. Có một lỗi là không ghi dòng nào.

| Mã | Nghĩa là gì | Sửa thế nào |
|---|---|---|
| L1 | Thiếu tên nhiệm vụ | Ghi tên nhiệm vụ |
| L2 | Thiếu lĩnh vực, hoặc lĩnh vực không có trong danh mục | Ghi mã lĩnh vực (CCHC, CDS, KHCN…) hoặc tên đúng như Danh mục → Lĩnh vực (`Cải cách hành chính`, `CĐS`…); hệ thống lưu thành mã |
| L3 | Thiếu đơn vị chủ trì; đơn vị không có trong danh mục; hoặc một ô có nhiều đơn vị chủ trì | Ghi đúng **một** đơn vị: mã (`DV03`), tên viết tắt (`PVHXH`) hoặc tên đầy đủ như danh mục. Lời báo có gợi ý tên gần nhất. Nhiều đơn vị chủ trì thì tách thành nhiều dòng `5a`, `5b`… (mục 7) |
| L4 | Một đơn vị phối hợp không có trong danh mục | Sửa tên đơn vị đó (lời báo nêu đúng tên sai). Nhiều đơn vị cách nhau bằng dấu phẩy |
| L5 | Đơn vị chủ trì cũng nằm trong danh sách phối hợp | Bỏ đơn vị chủ trì khỏi ô phối hợp |
| L6 | Không có thời hạn | Nhiệm vụ một lần: ghi ngày hạn. Nhiệm vụ định kỳ: ghi chu kỳ (mục 6) |
| L7 | Ngày sai định dạng, ngày không có thật (31/02); chu kỳ lạ; mức độ ưu tiên lạ | Ghi ngày dạng `dd/mm/yyyy` hoặc `yyyy-mm-dd` (ô Excel để dạng Text). Chu kỳ chỉ nhận: Tháng, Quý, 6 tháng, Năm. Mức độ ưu tiên: Cao, Thường, Thấp |
| L8 | Thiếu số thứ tự; trùng số thứ tự trong cùng file; hoặc số thứ tự đang là của nhiệm vụ khác của văn bản (không có trong file) | Mỗi dòng một số thứ tự riêng (`1`, `2`, `5a`, `II.3`…). Đổi chỗ số thứ tự giữa hai nhiệm vụ thì đưa cả hai vào file |
| L9 | Sheet `VanBan` thiếu số ký hiệu, ngày ban hành hoặc trích yếu; cấp ban hành hoặc loại văn bản không thuộc danh sách; mã chương trình không có trong danh mục; nhiệm vụ kế hoạch chưa gắn văn bản | Điền đủ dòng 3 sheet `VanBan`. Cấp ban hành: Trung ương, Thành phố, Sở ngành, Xã, Khác. Mã chương trình để trống hoặc ghi đúng mã trong Danh mục → Chương trình công tác, kế hoạch |
| L10 | Ô người phụ trách ghi mã người dùng không có | Để trống (hệ thống tự gán theo lĩnh vực) hoặc ghi đúng mã `ND-…` |
| L11 | Ô mã nhiệm vụ ghi mã không có trong hệ thống; mã thuộc văn bản khác; hoặc hai dòng cùng khớp một nhiệm vụ | Để trống ô mã khi thêm mới. Mỗi nhiệm vụ chỉ một dòng. Nhiệm vụ của văn bản khác thì sửa bằng file của văn bản đó |
| L12 | Chuyên viên nhập (hoặc sửa qua file) nhiệm vụ thuộc lĩnh vực mình không phụ trách — tính cả lĩnh vực đang lưu của nhiệm vụ đã có | Bỏ dòng đó khỏi file, hoặc nhờ quản trị nhập |

**Nhắc** không chặn ghi, nên xem lại:

| Mã | Nghĩa là gì |
|---|---|
| N1 | Nhiệm vụ kế hoạch chưa có sản phẩm đầu ra |
| N2 | Nhiệm vụ kế hoạch chưa có đơn vị phối hợp |
| N3 | Nhiệm vụ mới có hạn đã qua |
| N4 | Trùng tên với nhiệm vụ khác của cùng văn bản |
| N5 | Chưa gán được người phụ trách: lĩnh vực này không có ai, hoặc có từ hai người phụ trách. Gán tay sau ở biểu mẫu Sửa, hoặc sửa "Lĩnh vực phụ trách" của tài khoản ở **Quản trị** |
| N6 | Đơn vị đang ngừng hoạt động |
| N7 | Nhập lại: có nhiệm vụ của văn bản này trong hệ thống mà không có trong file. Hệ thống không xóa, không đổi gì |

## 4. Biểu mẫu một nhiệm vụ

**➕ Nhiệm vụ kế hoạch** có đủ trường như cột file:
- **Văn bản giao** chọn trong danh sách văn bản đã có. Kế hoạch mới thì nhập file trước, văn bản được tạo cùng lúc.
- **Đơn vị chủ trì**: gõ tên viết tắt hoặc tên đầy đủ, chọn trong danh sách gợi ý. **Đơn vị phối hợp**: nhiều đơn vị cách nhau bằng dấu phẩy.
- **Kiểu thời hạn**: "Một lần" (ghi ngày hạn) hoặc "Định kỳ" (chọn chu kỳ, ghi ngày kết thúc theo dõi, có thể để trống).
- **Người phụ trách** để "tự gán theo lĩnh vực" thì hệ thống gán người duy nhất phụ trách lĩnh vực đó.

**➕ Việc phát sinh** chỉ bắt buộc ba ô: **tên**, **lĩnh vực**, **hạn**. Bấm "Thông tin thêm (không bắt buộc)" để ghi chủ trì, phối hợp, sản phẩm, nhiệm vụ kế hoạch mà việc này phục vụ, loại nguồn (văn bản, chỉ đạo, họp, tự phát sinh).

Bấm **Lưu**: hệ thống kiểm tra ngay trên trình duyệt bằng cùng bảng lỗi ở mục 3 (kể cả L8 khi số thứ tự đã dùng cho nhiệm vụ khác của cùng văn bản). Lỗi hiện ở đầu biểu mẫu và dưới ô sai, chưa gửi gì lên máy chủ. Hết lỗi thì máy chủ kiểm tra lại rồi lưu; thông báo "Đã lưu nhiệm vụ NV-…".

**Sửa** một nhiệm vụ: bấm vào dòng trong danh sách → **✏️ Sửa**. Ô **Căn cứ sửa** ghi vào nhật ký cùng giá trị trước và sau.

## 5. Cập nhật tiến độ, kết thúc, mở lại

Bấm vào một nhiệm vụ để mở tấm chi tiết. Các nút chỉ hiện với quản trị và chuyên viên đúng lĩnh vực. Mọi thao tác đều ghi nhật ký trước/sau.

- **Cập nhật tiến độ**: chọn trạng thái (Chưa triển khai, Đang thực hiện, Chờ đầu vào từ đơn vị, Chờ ký, Tạm dừng…), ghi phần trăm 0–100, kết quả, vướng mắc → **Lưu tiến độ**.
- **Kết thúc**: chọn một trong ba kiểu, ghi **lý do** (bắt buộc; chưa ghi thì nút **Xác nhận kết thúc** bị khóa):
  - **Hoàn thành**: trạng thái Hoàn thành, 100%, ghi giờ hoàn thành;
  - **Hủy**: trạng thái Hủy;
  - **Ngừng theo dõi**: giữ trạng thái, thôi hiện ở Việc của tôi và thôi nhắc hạn.
- **Mở lại** (khi kết thúc nhầm): ghi lý do → **Xác nhận mở lại**. Nhiệm vụ về "Đang thực hiện" và được theo dõi lại.

Muốn đặt Hoàn thành hoặc Hủy thì dùng **Kết thúc**, không chọn ở Cập nhật tiến độ.

## 6. Thời hạn và nhiệm vụ định kỳ

Nhiệm vụ **một lần** có một ngày hạn. Nhiệm vụ **định kỳ** có chu kỳ và ngày kết thúc theo dõi. Mỗi kỳ có hạn riêng là **ngày cuối kỳ** (cuối tháng; 31/3, 30/6, 30/9, 31/12; 30/6 và 31/12; 31/12). Danh sách ghi thêm tên kỳ, ví dụ "31/12/2026 · Quý IV/2026". Qua ngày kết thúc theo dõi thì nhiệm vụ hiện "Hết kỳ theo dõi". Nhiệm vụ định kỳ không bị tính là quá hạn ở giai đoạn 2a.

Claude quy đổi thời hạn ghi trong văn bản như sau:

| Văn bản ghi | Ngày hạn / ngày kết thúc theo dõi | Chu kỳ |
|---|---|---|
| "Trước ngày 15/3/2026", "15/3/2026" | 15/03/2026 | |
| "Tháng 6/2026" | 30/06/2026 | |
| "Quý II/2026" | 30/06/2026 | |
| "6 tháng đầu năm 2026" | 30/06/2026 | |
| "Năm 2026" | 31/12/2026 | |
| "Hằng tháng" | ngày kết thúc kế hoạch | Tháng |
| "Hằng quý" | ngày kết thúc kế hoạch | Quý |
| "Hằng năm" | ngày kết thúc kế hoạch | Năm |
| "Thường xuyên" | ngày kết thúc kế hoạch | **Quý** (mặc định, sửa được từng nhiệm vụ) |
| "Giai đoạn 2026–2030" | 31/12/2030 | |

Thời hạn nguyên văn luôn được giữ ở cột **Thời hạn ghi trong văn bản**. Trường hợp Claude không quy đổi được (ví dụ "Khi có yêu cầu") thì để trống và ghi chú để Mr. Nobody quyết định.

## 7. Nhiều đơn vị chủ trì, nhóm đơn vị

Mỗi nhiệm vụ chỉ có **một** đơn vị chủ trì, để mỗi đơn vị báo cáo phần mình (đợt 2b) và được nhắc đúng phần mình (đợt 2c).

- Phụ lục ghi nhiều đơn vị chủ trì (ví dụ "Phòng KT; Phòng VH-XH"): Claude tách thành nhiều dòng cùng tên, phối hợp, thời hạn, sản phẩm. Số thứ tự thêm chữ: `5a`, `5b`… (sau `z` là `aa`, `ab`…).
- Đơn vị chủ trì của dòng tách được bỏ khỏi ô phối hợp của chính dòng đó.
- Nhóm đơn vị được bung như sau:

| Văn bản ghi | Bung thành |
|---|---|
| "UBND các ấp", "Các ấp" | 11 ấp đang hoạt động (nhóm `AP`) |
| "Các trường", "Các trường học" | Các trường đang hoạt động (nhóm `TH`) |
| "Các phòng chuyên môn" | VP, PKT, PVHXH |
| "Các đơn vị", "Các cơ quan, đơn vị" (không nêu tên) | **Không tự bung.** Claude ghi chú để Mr. Nobody chọn |

Trước khi đề xuất đơn vị chủ trì, Claude tra bảng phân công đơn vị của UBND xã. Ba ranh giới hay nhầm: an toàn thông tin → Văn phòng; an ninh mạng → Công an xã; số hóa hồ sơ thủ tục hành chính → Trung tâm Phục vụ hành chính công.

## 8. Màn Nhiệm vụ và màn Việc của tôi

**📋 Nhiệm vụ**: danh sách mọi nhiệm vụ, sắp theo hạn hiện hành. Lọc theo kế hoạch (chương trình công tác như KH09 — gom mọi văn bản cùng chương trình; văn bản giao nếu nhiệm vụ không thuộc chương trình nào; hoặc "Việc phát sinh"), lĩnh vực, đơn vị (chủ trì hoặc phối hợp), người phụ trách, thời hạn (Quá hạn, Đến hạn trong 7 ngày); ô tìm theo tên hoặc mã. Tài khoản đơn vị (DONVI) chỉ thấy nhiệm vụ đơn vị mình chủ trì hoặc phối hợp.

**✅ Việc của tôi**: nhiệm vụ mình phụ trách, chưa kết thúc, chưa ngừng theo dõi, sắp theo hạn.
- Ô **Quá hạn**: nhiệm vụ một lần có hạn trước hôm nay.
- Ô **Đến hạn trong 3 ngày**: hạn hiện hành từ hôm nay đến 3 ngày tới, gồm cả nhiệm vụ định kỳ.
- Bấm một ô để lọc danh sách; bấm lại để bỏ lọc.
- Ô **Chờ xác nhận**: nhiệm vụ do Claude tạo chưa xác nhận (đợt 2d). Ô **Cần nhắc** có ở đợt 2c.
- Bấm một việc để mở chi tiết ở màn Nhiệm vụ (cập nhật tiến độ, kết thúc).

Tài khoản có vai trò **CHUYENVIEN** mở trang (không kèm đường dẫn màn) thì vào thẳng **Việc của tôi**. Tài khoản khác vào **Hôm nay**.

**Nhiệm vụ do Claude tạo (đợt 2d):** Claude ghi nhiệm vụ phát sinh qua hộp chờ trên Google Sheets; nhiệm vụ ở trạng thái **Chờ xác nhận** (nhãn tím). Ô **Chờ xác nhận** ở Việc của tôi có số và bấm để lọc; màn Nhiệm vụ có bộ lọc **Chờ xác nhận (Claude tạo)**. Cách xác nhận, bỏ, xác nhận cả phiếu: tài liệu 11, mục 5.
