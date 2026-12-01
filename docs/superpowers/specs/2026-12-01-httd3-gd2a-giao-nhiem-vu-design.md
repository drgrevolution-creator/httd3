# HTTD 3.0 — Giai đoạn 2a: Giao nhiệm vụ kế hoạch, nhiệm vụ phát sinh, Việc của tôi

Phiên bản 0.2 · 01/12/2026 · Mr. Nobody duyệt hướng và các điểm chính (01/12/2026); 0.2 bổ sung theo soát của người xây: cập nhật tiến độ và kết thúc, tách nhiều đơn vị chủ trì (Mr. Nobody chọn), năm điểm Claude quyết

## 1. Ý định và lý do

Giai đoạn 2 (Nhiệm vụ) của thiết kế tổng thể (`2026-11-14-httd3-design.md`, mục 8.1, 12) được chia ba đợt (Mr. Nobody đồng ý 01/12/2026):

| Đợt | Nội dung |
|---|---|
| **2a** (tài liệu này) | Giao nhiệm vụ kế hoạch; nhiệm vụ phát sinh hằng ngày; màn Nhiệm vụ; màn Việc của tôi |
| 2b | Đơn vị báo cáo theo kỳ; kiểm duyệt |
| 2c | Email nhắc hạn; yêu cầu đầu vào và đôn đốc |

**Điểm đau Mr. Nobody nêu:** tạo nhiệm vụ kế hoạch từng cái trên màn hình vừa tốn công vừa dễ sót. Chỗ sót nằm **trong từng nhiệm vụ**, tức là sót hoặc nhầm đơn vị chủ trì, phối hợp, thời hạn, sản phẩm; không phải sót cả nhiệm vụ.

**Nguồn dữ liệu:** các kế hoạch như KH09 CCHC, KH92 đã ghi sẵn chủ trì, phối hợp, thời hạn của từng nhiệm vụ, thường trong bảng phụ lục. Sai sót sinh ra ở bước chép tay từ bảng phụ lục vào hệ thống.

**Mục đích của 2a:** nhiệm vụ kế hoạch vào hệ thống **đúng và đủ thông tin ngay lần đầu**. Sai ở bước giao sẽ làm báo cáo kỳ gửi sai đơn vị, email nhắc nhầm người, tổng hợp kỳ lệch (các đợt 2b, 2c).

## 2. Mục tiêu, không phải mục tiêu, phản mục tiêu

**Mục tiêu**

1. Một kế hoạch vài chục nhiệm vụ vào hệ thống qua **một file** do Claude lập từ văn bản. Mr. Nobody chỉ xem trước và bấm Ghi.
2. Hệ thống **kiểm tra từng nhiệm vụ trước khi ghi** (mục 6). Lỗi và lời nhắc hiện theo đúng số dòng Excel. Còn lỗi thì không ghi dòng nào.
3. Nhập lại file đã sửa thì **cập nhật** nhiệm vụ cũ, không tạo trùng, không mất dữ liệu theo dõi (trạng thái, phần trăm, kết quả).
4. Tạo hoặc sửa một nhiệm vụ trên màn hình, dùng **cùng bộ kiểm tra**.
5. Nhiệm vụ phát sinh hằng ngày tạo nhanh với ba trường: tên, lĩnh vực, hạn.
6. Nhiệm vụ "Thường xuyên", "Hằng quý"… có **hạn riêng cho mỗi kỳ**, nên vẫn hiện "đến hạn" (Mr. Nobody quyết 01/12/2026).
7. Màn **Việc của tôi**: nhiệm vụ mình phụ trách, sắp theo hạn, có ô số Quá hạn và Đến hạn trong 3 ngày.
8. Trong tấm chi tiết nhiệm vụ có **Cập nhật tiến độ** (trạng thái, phần trăm, kết quả, vướng mắc) và **Kết thúc** (Hoàn thành, Hủy, Ngừng theo dõi; bắt ghi lý do). Danh sách việc nhờ đó ngắn lại được. Mr. Nobody chọn 01/12/2026.
9. Phụ lục ghi nhiều đơn vị chủ trì, hoặc một nhóm đơn vị, thì **tách thành nhiều nhiệm vụ**, mỗi đơn vị chủ trì một nhiệm vụ. Mr. Nobody chọn 01/12/2026.

**Không phải mục tiêu của 2a**
- Báo cáo kỳ, kiểm duyệt (2b).
- Email nhắc hạn, yêu cầu đầu vào, màn Cần nhắc (2c).
- Claude ghi thẳng vào hệ thống qua Hộp thư Drive (giai đoạn 4).
- Hệ thống tự đọc văn bản Word/PDF.
- Chuyển 200 nhiệm vụ từ HTTD 2.0. Việc này làm cuối giai đoạn 2, dùng lại đúng định dạng file và chức năng nhập của 2a.

**Phản mục tiêu** (chạy đúng kỹ thuật vẫn là thất bại nếu xảy ra)
- Nhập lại file làm mất trạng thái, phần trăm, kết quả đã cập nhật của nhiệm vụ.
- Nhập một file lỗi mà vẫn ghi được một phần.
- Kiểm tra quá chặt, chặn cả trường hợp hợp lệ (ví dụ kế hoạch đang thực hiện có hạn đã qua): những trường hợp đó chỉ được nhắc, không chặn.
- Nhầm "nhiệm vụ định kỳ" (hạn theo chu kỳ) với "nhiệm vụ phát sinh" (nguồn `THUONG_XUYEN`). Hai khái niệm phải tách rõ cả trên giao diện lẫn trong dữ liệu.

## 3. Ràng buộc

- Giữ kiến trúc hiện có:
  - Apps Script hai lớp: `gas/thuan` thuần, có test Node; `gas/ketnoi` gắn Sheets.
  - Giao diện vanilla JS trên GitHub Pages; SheetJS 0.18.5 tải lười từ cdnjs, như màn Nhập bộ chỉ tiêu.
  - Test giao diện bằng Playwright với máy chủ giả dùng lớp thuần thật.
- Bảng `NhiemVu` đã có từ giai đoạn 1, mã sinh tự động dạng `NV-<năm>-<4 số>` (định dạng `NAM-4`). Hai trường thời hạn đã có:
  - `thoiHanThucHien`: kiểu ngày;
  - `thoiHanGoc`: chữ, ghi nguyên văn.
- `DM_VanBan` (mã `VB-0001`, sinh tự động) đang trống trên hệ thống thật.
- `KhoDuLieu.ghiLo` (ghi hàng loạt trong một lần khóa, kiểm hết rồi mới ghi) hiện **chỉ nhận bảng có mã tự nhập**. Nhập nhiệm vụ cần cấp một loạt mã tự sinh trong cùng lần khóa.
- Thêm cột vào bảng đã có dữ liệu: `ThietLap` đã tự chèn cột khi tiêu đề cũ là dãy con đúng thứ tự (đã dùng ở đợt tử/mẫu).
- Giới hạn một lần gửi khoảng 900.000 ký tự; Apps Script 6 phút mỗi lần chạy.
- Quyền (theo thiết kế tổng thể, mục 6.2):
  - Tạo, sửa, nhập, cập nhật tiến độ, kết thúc nhiệm vụ: `QUANTRI` (mọi lĩnh vực) và `CHUYENVIEN` (**chỉ nhiệm vụ thuộc lĩnh vực mình phụ trách**, `linhVucPhuTrach`).
  - Xem: mọi vai trò. `DONVI` chỉ thấy nhiệm vụ mà đơn vị mình chủ trì hoặc phối hợp.
- **Riêng tư:**
  - Văn bản kế hoạch thật và file nhiệm vụ lập từ đó để trong `data/rieng/` (lưu ở kho riêng tư `httd3-rieng`) cho tới khi Mr. Nobody xác nhận văn bản đó công khai.
  - Test, ảnh chụp chỉ dùng dữ liệu tự tạo hoặc công khai.

## 4. Các cách đã cân nhắc

| Cách | Mô tả | Được/mất | Kết quả |
|---|---|---|---|
| **1. Claude lập file từ văn bản, hệ thống kiểm tra rồi mới ghi** | Claude trích bảng phụ lục thành file Excel mẫu chuẩn; màn Nhập xem trước, kiểm tra, ghi. Kèm biểu mẫu một nhiệm vụ dùng chung bộ kiểm tra | Giải quyết cả tốn công lẫn sót. Dùng lại quy trình đã chạy tốt với bộ chỉ tiêu. Làm nền cho chuyển đổi HTTD 2.0 và Hộp thư Claude. Mỗi kế hoạch mới cần một lượt làm việc với Claude | **Mr. Nobody chọn (01/12/2026)** |
| 2. Chỉ cải tiến biểu mẫu trên màn hình | Chọn đơn vị từ danh sách, kiểm tra ngay, sao chép nhiệm vụ trước | Không cần Claude, nhưng vẫn gõ từng cái: hết sót nhưng không hết tốn công | Loại |
| 3. Hộp thư Drive (Claude ghi thẳng) | Đường A của giai đoạn 4 | Kéo lịch chạy và thư mục Drive vào 2a, phạm vi gấp đôi. Về sau dùng lại mẫu file và bộ kiểm tra của cách 1 | Để giai đoạn 4 |

## 5. Dữ liệu

### 5.1. Cột thêm vào `NhiemVu`

| Cột | Kiểu | Ý nghĩa |
|---|---|---|
| `sttTrongVanBan` | chữ | Số thứ tự của nhiệm vụ trong phụ lục, ví dụ `5`, `II.3`. Cùng với `vanBanGiaoNhiemVu` làm khóa khớp khi nhập lại |
| `chuKyHan` | chọn: `Tháng`, `Quý`, `6 tháng`, `Năm` | Có giá trị thì đây là **nhiệm vụ định kỳ** |
| `lyDoKetThuc` | chữ | Lý do khi bấm Kết thúc (Hoàn thành, Hủy, Ngừng theo dõi) hoặc Mở lại |

Các cột khác dùng như đã có. Cột thêm đặt cuối bảng, để `ThietLap` tự chèn khi chạy lại thiết lập.

### 5.2. Thời hạn

- **Nhiệm vụ một lần:** `thoiHanThucHien` = ngày hạn; `thoiHanGoc` = nguyên văn.
- **Nhiệm vụ định kỳ:**
  - `chuKyHan` có giá trị;
  - `thoiHanThucHien` = **ngày kết thúc theo dõi**, ví dụ hết thời gian của kế hoạch; để trống nếu không xác định;
  - `thoiHanGoc` = nguyên văn.
- **Hạn hiện hành** (hàm thuần, tính lúc xem, không lưu):
  - Nhiệm vụ một lần: `thoiHanThucHien`.
  - Nhiệm vụ định kỳ: ngày cuối của kỳ đang chạy theo `chuKyHan`:
    - Tháng → cuối tháng;
    - Quý → 31/3, 30/6, 30/9, 31/12;
    - 6 tháng → 30/6, 31/12;
    - Năm → 31/12.

    Nếu ngày kết thúc theo dõi đã qua thì không còn hạn kỳ mới: nhiệm vụ hiện "Hết thời gian theo dõi".
- **Quy đổi khi Claude lập file** (Claude tính sẵn; hệ thống chỉ kiểm tra kết quả):

| Nguyên văn | `thoiHanThucHien` | `chuKyHan` |
|---|---|---|
| "Trước ngày 15/3/2026", "15/3/2026" | 2026-03-15 | |
| "Tháng 6/2026" | 2026-06-30 | |
| "Quý II/2026" | 2026-06-30 | |
| "6 tháng đầu năm 2026" | 2026-06-30 | |
| "Năm 2026" | 2026-12-31 | |
| "Hằng tháng" | ngày kết thúc kế hoạch | Tháng |
| "Hằng quý" | ngày kết thúc kế hoạch | Quý |
| "Hằng năm" | ngày kết thúc kế hoạch | Năm |
| "Thường xuyên" | ngày kết thúc kế hoạch | **Quý** (mặc định, sửa được từng nhiệm vụ) |
| "Giai đoạn 2026–2030" | 2030-12-31 | |

### 5.3. Người phụ trách

- `chuyenVien` lưu **mã người dùng** (`ND-…`); `emailPhuTrach` lưu email của người đó nếu có.
- **Gán tự động khi nhập** (cả file lẫn biểu mẫu, nếu ô để trống): lấy các tài khoản đang hoạt động, có vai trò `CHUYENVIEN` hoặc `QUANTRI`, có `linhVucPhuTrach` chứa lĩnh vực của nhiệm vụ.
  - Đúng một người → gán người đó.
  - Không có ai, hoặc có từ hai người → để trống, kèm lời nhắc ở bước xem trước.
- "Việc của tôi" = nhiệm vụ có `chuyenVien` là mình, hoặc `emailPhuTrach` trùng email của mình.

### 5.4. Văn bản giao

- Mỗi file nhập gắn với **một văn bản** (sheet `VanBan`).
- Hệ thống tìm văn bản đã có theo **số ký hiệu + năm ban hành**. Số ký hiệu so sánh sau khi bỏ khoảng trắng, không phân biệt hoa thường. Lý do thêm năm: số văn bản đánh lại hằng năm, nên "09/KH-UBND" năm 2027 không được khớp nhầm vào kế hoạch năm 2026. Vì vậy **ngày ban hành là bắt buộc**.
  - Có thì dùng lại, cập nhật các ô khác nếu file khác.
  - Chưa có thì thêm vào `DM_VanBan` (loại mặc định "Kế hoạch").
- **Chương trình công tác:** sheet `VanBan` có cột `maChuongTrinh` (không bắt buộc), trỏ tới `DM_ChuongTrinh`. Danh mục này đã gieo sẵn KH09, KH92, KHDTI, KHNQ57.
  - Có giá trị thì mọi nhiệm vụ trong file được ghi `chuongTrinhLienQuan` bằng mã đó.
  - Màn Nhiệm vụ lọc "Kế hoạch" theo `chuongTrinhLienQuan`; nhiệm vụ chưa có thì theo văn bản giao.
  - Nhờ đó nhiệm vụ nhập mới và nhiệm vụ chuyển từ HTTD 2.0 nhóm chung theo một kế hoạch.

### 5.5. Nhiều đơn vị chủ trì, nhóm đơn vị

Mr. Nobody chọn 01/12/2026: **mỗi đơn vị chủ trì một nhiệm vụ**. Mỗi đơn vị báo cáo phần của mình (2b) và được nhắc đúng phần của mình (2c).

- Mỗi dòng file, mỗi nhiệm vụ chỉ có **một** đơn vị chủ trì.
- Phụ lục ghi nhiều đơn vị ("Phòng KT; Phòng VH-XH") thì Claude **tách thành nhiều dòng** khi lập file:
  - cùng tên, phối hợp, thời hạn, sản phẩm;
  - số thứ tự thêm chữ: `5a`, `5b`…
- Nhóm đơn vị: Claude bung theo bảng nhóm dưới đây. Trường hợp chưa chắc thì ghi `ghiChuClaude` để Mr. Nobody xem.

| Văn bản ghi | Bung thành |
|---|---|
| "UBND các ấp", "Các ấp" | Đơn vị nhóm `AP` đang hoạt động (11 ấp) |
| "Các trường", "Các trường học" | Đơn vị nhóm `TH` đang hoạt động |
| "Các phòng chuyên môn" | `VP`, `PKT`, `PVHXH` |
| "Các đơn vị", "Các cơ quan, đơn vị" (không nêu tên) | Không tự bung. Ghi `ghiChuClaude`, để Mr. Nobody quyết |

- Một ô chủ trì chứa nhiều đơn vị là **lỗi L3**: "Mỗi dòng một đơn vị chủ trì — tách thành nhiều dòng".
- Đơn vị chủ trì của dòng tách không được đồng thời nằm trong phối hợp (L5).

## 6. Bộ kiểm tra (một hàm thuần, dùng chung cho file và biểu mẫu)

**Lỗi** (chặn ghi):

| # | Trường hợp |
|---|---|
| L1 | Thiếu tên nhiệm vụ |
| L2 | Thiếu lĩnh vực, hoặc lĩnh vực không có trong `DM_LinhVuc` |
| L3 | Nhiệm vụ kế hoạch thiếu đơn vị chủ trì; chủ trì không có trong `DM_DonVi`; hoặc ô chủ trì có nhiều hơn một đơn vị (5.5) |
| L4 | Một đơn vị phối hợp không có trong `DM_DonVi` (báo đúng tên hoặc mã sai) |
| L5 | Đơn vị chủ trì nằm trong danh sách phối hợp |
| L6 | Không có thời hạn: nhiệm vụ một lần thiếu `thoiHanThucHien`, nhiệm vụ định kỳ thiếu `chuKyHan` |
| L7 | Ngày sai định dạng (cần `yyyy-mm-dd` hoặc `dd/mm/yyyy`), hoặc chu kỳ không thuộc bốn giá trị |
| L8 | Trong một file, số thứ tự phụ lục bị trùng |
| L9 | Nhiệm vụ kế hoạch không gắn văn bản giao; sheet `VanBan` thiếu số ký hiệu, ngày ban hành hoặc trích yếu; `maChuongTrinh` không có trong `DM_ChuongTrinh` |
| L10 | `chuyenVien` ghi mã người dùng không tồn tại |
| L11 | Dòng ghi `maNhiemVu` không có trong hệ thống |
| L12 | Người nhập có vai trò `CHUYENVIEN` (không có `QUANTRI`) mà nhiệm vụ thuộc lĩnh vực ngoài `linhVucPhuTrach` của mình |

**Nhắc** (vẫn cho ghi):

| # | Trường hợp |
|---|---|
| N1 | Thiếu sản phẩm đầu ra |
| N2 | Không có đơn vị phối hợp |
| N3 | Nhiệm vụ mới có hạn đã qua |
| N4 | Trùng tên với nhiệm vụ khác của cùng văn bản |
| N5 | Chưa gán được người phụ trách (5.3) |
| N6 | Đơn vị đang "ngừng hoạt động" |
| N7 | Nhập lại: có nhiệm vụ của văn bản này trong hệ thống mà không có trong file. Hệ thống **không** xóa, không đổi trạng thái; chỉ liệt kê |

**Nhận tên đơn vị:** ô đơn vị nhận **mã** (`DV03`) hoặc **tên viết tắt** đúng như danh mục (`PVHXH`). Không phân biệt hoa thường; dấu tiếng Việt chuẩn hóa NFC. Phối hợp ngăn bằng dấu phẩy hoặc chấm phẩy. Tên không khớp là lỗi L3/L4; lời báo gợi ý tối đa ba tên gần nhất.

## 7. Chức năng

### 7.1. File mẫu nhiệm vụ (.xlsx)

- **Sheet `VanBan`:** dòng 1 là khóa, dòng 2 là tên cột, dòng 3 là dữ liệu. Các cột: `soKyHieu`, `ngayBanHanh`, `capBanHanh`, `coQuanBanHanh`, `trichYeu`, `loaiVanBan`, `phamViGiaiDoan`, `linkFile`, `maChuongTrinh`.
- **Sheet `NhiemVu`:** dòng 1 khóa, dòng 2 tên cột tiếng Việt, dữ liệu từ dòng 3. Các cột:
  - `sttTrongVanBan`, `tenNhiemVu`, `linhVucThucHien`, `coQuanChuTri`, `coQuanPhoiHop`, `sanPhamDauRa`;
  - `thoiHanGoc`, `thoiHanThucHien`, `chuKyHan`, `mucDoUuTien`, `noiDung`, `chuyenVien`;
  - `maNhiemVu`: để trống khi thêm mới;
  - `ghiChuClaude`: chỉ để đọc, hệ thống bỏ qua.
- Mọi ô định dạng chữ, để giữ `0101`, `II.3`.
- **Sheet `HuongDan`:** quy ước ngắn.
- Màn Nhập có nút **Tải file mẫu trống**.
- Claude lập file bằng một script trong `scripts/`:
  - ghi đúng mẫu;
  - tự kiểm tra trước bằng **cùng quy tắc mục 6**, đọc từ lớp thuần qua Node như `mau_chuan.py` đang làm;
  - tách và bung đơn vị theo 5.5.

  Claude dùng skill trích xuất nhiệm vụ và skill phân công đơn vị sẵn có để đọc văn bản.
- Kiểm tra của Claude dựa trên danh mục gieo sẵn, cộng danh sách Mr. Nobody gửi nếu có. **Bước xem trước trên hệ thống mới là kiểm tra chính thức**, theo danh mục thật đang chạy.
- Đợt 2a **không** có chức năng xuất nhiệm vụ ra file. Nhập lại khớp theo (văn bản, số thứ tự) nên không cần mã. Việc chuyển dữ liệu từ HTTD 2.0 sẽ có bộ chuyển đổi riêng, sinh file theo đúng mẫu này.

### 7.2. Nhập nhiệm vụ từ file

Action `nhiemVu.nhap({vanBan, dong, cheDo: 'xemTruoc' | 'ghi', canCu})`.

- **Xem trước** trả về:
  - tóm tắt: Thêm N · Sửa M · Giữ nguyên K · Lỗi · Nhắc;
  - danh sách lỗi và nhắc theo số dòng Excel;
  - các dòng sẽ sửa, kèm cột thay đổi;
  - văn bản: thêm mới hay dùng lại;
  - người phụ trách được gán.
- **Khớp khi nhập lại:**
  - dòng có `maNhiemVu` → khớp theo mã;
  - không có mã → khớp theo (văn bản, `sttTrongVanBan`).
- **Sửa:** chỉ các cột có trong file. Cột theo dõi (`trangThai`, `phanTram`, `ketQua`, `vuongMac`, `minhChung`…) không nằm trong file nên **giữ nguyên**. Ô trống trong file không xóa giá trị đang có của `chuyenVien` và `emailPhuTrach`.
- **Ghi:**
  - một lần khóa: văn bản trước, nhiệm vụ sau;
  - cấp loạt mã `NV-…` liên tiếp;
  - nhật ký mỗi nhiệm vụ một dòng, căn cứ mặc định "Nhập kế hoạch <số ký hiệu>";
  - còn lỗi thì không ghi gì.
- Nhiệm vụ nhập từ file: `nguon = KE_HOACH`, `nhapTu = excel`, `trangThai = CHUA_TRIEN_KHAI` (nếu thêm mới), `trangThaiXacNhan = da_xac_nhan` (vì đã xem trước).

### 7.3. Màn "Nhiệm vụ"

- Danh sách nhiệm vụ, lọc theo văn bản (kế hoạch), lĩnh vực, đơn vị (chủ trì hoặc phối hợp), người phụ trách, hạn (quá hạn, đến hạn trong 7 ngày), có ô tìm. Sắp theo hạn hiện hành.
- Mỗi dòng: tên, đơn vị chủ trì, hạn hiện hành (nhiệm vụ định kỳ ghi thêm "Quý IV/2026"), trạng thái, người phụ trách.
- Bấm vào dòng mở **tấm chi tiết**: đủ thông tin; thời hạn nguyên văn; văn bản giao. Các nút **Sửa**, **Cập nhật tiến độ**, **Kết thúc** / **Mở lại** chỉ hiện cho QUANTRI và CHUYENVIEN đúng lĩnh vực (7.5).
- Nút **📥 Nhập từ file**, **➕ Nhiệm vụ kế hoạch**, **➕ Việc phát sinh** (chỉ QUANTRI, CHUYENVIEN).
- Điện thoại: thẻ xếp dọc, không cuộn ngang trang.

### 7.4. Biểu mẫu một nhiệm vụ

- **Nhiệm vụ kế hoạch:** đủ trường như cột file.
  - Đơn vị chọn từ danh sách có ô tìm theo tên hoặc viết tắt.
  - Thời hạn có hai lựa chọn: "Một lần" (ngày) hoặc "Định kỳ" (chu kỳ + ngày kết thúc theo dõi).
  - Kiểm tra mục 6 chạy ngay trên trình duyệt (cùng mã lớp thuần, nạp như máy chủ giả đang làm) và chạy lại ở máy chủ.
- **Việc phát sinh** (nguồn `THUONG_XUYEN`): ba ô bắt buộc tên, lĩnh vực, hạn. Thêm, không bắt buộc: chủ trì, phối hợp, sản phẩm, **phục vụ nhiệm vụ kế hoạch** (`lienKetNhiemVu`), loại nguồn (văn bản, chỉ đạo, họp, tự phát sinh). Lỗi L3, L9 không áp dụng.
- Sửa nhiệm vụ: cùng biểu mẫu; nhật ký ghi trước/sau.

### 7.5. Cập nhật tiến độ, kết thúc, mở lại

Mr. Nobody chọn 01/12/2026. Chỉ QUANTRI và CHUYENVIEN đúng lĩnh vực dùng được; mọi thao tác đều ghi nhật ký trước/sau. Sang đợt 2b, báo cáo kỳ của đơn vị sẽ cập nhật thêm vào cùng các trường này.

- **Cập nhật tiến độ:**
  - trạng thái: chọn trong `DM_TrangThai` áp dụng cho Nhiệm vụ, trừ các trạng thái "Kết thúc";
  - phần trăm: 0–100;
  - kết quả, vướng mắc.
- **Kết thúc** (bắt buộc ghi lý do, lưu ở `lyDoKetThuc` và căn cứ nhật ký):
  - **Hoàn thành:** `trangThai = HOAN_THANH`, `phanTram = 100`, `hoanThanhLuc` = lúc bấm.
  - **Hủy:** `trangThai = HUY`.
  - **Ngừng theo dõi:** `ngungTheoDoi = true`; trạng thái giữ nguyên.
- **Mở lại** (bắt buộc ghi lý do): bỏ `ngungTheoDoi`, đưa trạng thái về `DANG_THUC_HIEN`. Dùng khi kết thúc nhầm.
- Nhiệm vụ định kỳ ở đợt 2a vẫn hiện "đến hạn" cho tới hết kỳ. Sang 2b, đơn vị đã gửi báo cáo kỳ đó thì thôi hiện.

### 7.6. Màn "Việc của tôi"

- Nhiệm vụ của người đăng nhập (5.3), chưa kết thúc (trạng thái có `yNghiaQuanLy` khác "Kết thúc", và `ngungTheoDoi` khác true), sắp theo hạn hiện hành.
- Bốn ô số:
  - **Quá hạn:** nhiệm vụ một lần có hạn < hôm nay. Nhiệm vụ định kỳ không bao giờ quá hạn ở 2a.
  - **Đến hạn trong 3 ngày:** hạn hiện hành từ hôm nay đến hôm nay + 3, gồm cả nhiệm vụ định kỳ.
  - **Chờ xác nhận**, **Cần nhắc:** hiện ô, ghi "Có ở đợt 2b/2c".
- Bấm ô số thì lọc danh sách. Trở thành màn mặc định sau đăng nhập cho `CHUYENVIEN` (thay "Hôm nay").

## 8. Đã quyết định

| Ai | Quyết định |
|---|---|
| Mr. Nobody | Chia 2a/2b/2c theo thứ tự trên; 2a theo cách 1; nhiệm vụ định kỳ có hạn riêng mỗi kỳ; ý chung mục 7.3–7.6; lỗi là sót hoặc nhầm thông tin trong từng nhiệm vụ; văn bản đã ghi sẵn chủ trì, phối hợp, thời hạn; **có Cập nhật tiến độ và Kết thúc ở 2a (7.5); tách mỗi đơn vị chủ trì một nhiệm vụ, bung nhóm đơn vị (5.5)** |
| Claude (có thể bác) | Tên "nhiệm vụ định kỳ"; "Thường xuyên" mặc định chu kỳ Quý; gán người phụ trách theo lĩnh vực; khớp nhập lại theo (văn bản, STT); bảng lỗi/nhắc ở mục 6; nhận mã hoặc tên viết tắt đơn vị; không xóa nhiệm vụ vắng trong file; Việc của tôi làm màn mặc định cho CHUYENVIEN; khớp văn bản theo số ký hiệu + năm (ngày ban hành bắt buộc); cột `maChuongTrinh` trong sheet VanBan; CHUYENVIEN giới hạn theo lĩnh vực (theo thiết kế tổng thể 6.2); mã nhiệm vụ lạ trong file là lỗi, không có chức năng xuất ra file; xem trước trên hệ thống là kiểm tra chính thức; bảng bung nhóm đơn vị ở 5.5; nút Mở lại |

## 9. Để người xây tự quyết

- Mở rộng `ghiLo` để cấp loạt mã tự sinh, hay viết hàm ghi lô riêng cho `NhiemVu`. Yêu cầu: một lần khóa, kiểm hết rồi mới ghi.
- Tách file JS giao diện (`nhiem-vu.js`, `nhap-nhiem-vu.js`, `viec-cua-toi.js`) hay gộp.
- Cách nạp hàm kiểm tra thuần lên trình duyệt (chép tự động khi xây, hay một file `gas/thuan/KiemTraNhiemVu.gs` được phục vụ thêm cho web).
- Ngưỡng "gần đúng" khi gợi ý tên đơn vị.
- Cách phân trang danh sách khi vượt 500 nhiệm vụ.

## 10. Nghiệm thu (tài liệu 09 sẽ lập theo các mục này)

1. **Nhập file mẫu:** nhập file 20 nhiệm vụ có 2 dòng lỗi (đơn vị lạ; chủ trì trùng phối hợp). Xem trước báo đúng 2 lỗi với đúng số dòng Excel; nút Ghi khóa. Sửa file, nhập lại: Thêm 20, không lỗi; ghi xong danh sách có 20 nhiệm vụ, kế hoạch hiện trong Danh mục → Văn bản căn cứ.
2. **Nhập lại file đã sửa:** trước đó, dùng **Cập nhật tiến độ** đổi trạng thái và phần trăm của một nhiệm vụ. Rồi đổi thời hạn 1 nhiệm vụ khác, bỏ 1 nhiệm vụ khỏi file. Xem trước: Sửa 1, Giữ nguyên 18, một lời nhắc N7. Trạng thái và phần trăm đã cập nhật vẫn giữ nguyên.
3. **Biểu mẫu:** tạo một nhiệm vụ kế hoạch thiếu chủ trì → báo lỗi ngay, không lưu được. Tạo việc phát sinh chỉ với tên, lĩnh vực, hạn → lưu được, nhật ký có dòng THEM.
4. **Nhiệm vụ định kỳ:** một nhiệm vụ "Hằng quý" hiện hạn 31/12/2026, ghi "Quý IV/2026". Đổi ngày máy (test) sang 05/01/2027 thì hạn thành 31/3/2027.
5. **Việc của tôi:** ô Quá hạn và Đến hạn trong 3 ngày đúng số; bấm ô thì lọc đúng.
6. **Tách đơn vị:** file có một dòng chủ trì "UBND các ấp" do Claude lập thành 11 dòng (`5a`…`5k`). Nhập ra 11 nhiệm vụ, mỗi ấp một nhiệm vụ. File gõ tay để một ô chủ trì có hai đơn vị → lỗi L3.
7. **Kết thúc:** bấm Kết thúc → Hoàn thành (ghi lý do) trên một nhiệm vụ: nhiệm vụ rời Việc của tôi, nhật ký có dòng kèm lý do. Mở lại thì quay về. Đăng nhập tài khoản CHUYENVIEN chỉ phụ trách CĐS: không thấy nút Sửa trên nhiệm vụ CCHC, và nhập file có nhiệm vụ CCHC thì báo lỗi L12.
8. **Một kế hoạch thật:** Claude lập file từ một kế hoạch thật Mr. Nobody gửi; nhập không lỗi; Mr. Nobody soát 5 nhiệm vụ bất kỳ khớp với phụ lục.
