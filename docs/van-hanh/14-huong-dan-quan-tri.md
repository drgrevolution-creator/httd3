# 14. Hướng dẫn quản trị hệ thống

## 1. Tài khoản

Vào **⚙️ Quản trị → Người dùng**.

- **Thêm người dùng**: tên đăng nhập, họ tên, vai trò, đơn vị đại diện. Tài khoản đơn vị bắt buộc có đơn vị đại diện; chuyên viên cần **Lĩnh vực phụ trách**. Hệ thống hiện mật khẩu tạm **một lần duy nhất**.
- **Email**: chỉ điền địa chỉ thật, đúng người. Ai giữ hộp thư đó sẽ đăng nhập được bằng Google và nhận thư nhắc.
- **Đặt mật khẩu tạm hàng loạt**: dùng khi mới mở hệ thống. Mặc định chọn sẵn người chưa đăng nhập lần nào. Chạy xong, bấm **Sao chép danh sách**, dán vào Excel, gửi riêng từng người rồi xóa file. Đóng tấm danh sách là không xem lại được; lỡ đóng thì đặt lại. Danh sách hiện dần theo từng đợt; mất mạng giữa chừng thì phần đã xong vẫn còn, các tài khoản "chưa rõ đã đổi hay chưa" được nêu tên, bấm **Đặt tiếp … người còn lại**.
- **Khóa tài khoản** khi người dùng chuyển công tác, không xóa. Đổi vai trò hay khóa có hiệu lực ngay, kể cả với phiên đang mở.

| Vai trò | Dùng cho |
|---|---|
| QUANTRI | Người quản lý hệ thống |
| CHUYENVIEN | Chuyên viên Phòng; chỉ sửa nhiệm vụ đúng lĩnh vực phụ trách |
| KIEMDUYET | Người duyệt báo cáo kỳ |
| DONVI | Phòng, đơn vị, trường, ấp; chỉ thấy phần của mình |
| LANHDAO | Chỉ xem |

Một người có thể có nhiều vai trò.

## 2. Cấu hình chung

Vào **📚 Danh mục → Cấu hình chung**. Các dòng hay dùng:

| Khóa | Ý nghĩa | Mặc định |
|---|---|---|
| `batEmail` | Gửi thư cho người dùng: nhắc hạn 07:30, trả lại báo cáo, yêu cầu gửi lại số liệu | Không |
| `soNgayNhacHan` | Bắt đầu nhắc trước hạn mấy ngày | 7 |
| `chiTinhSoLieuDaDuyet` | "Có": tổng hợp chỉ tính báo cáo đã duyệt | Không |
| `phoiHopPhaiBaoCao` | "Có": đơn vị phối hợp cũng phải gửi báo cáo kỳ. "Không": chỉ đơn vị chủ trì | Có |
| `kyHienTai` | Mã kỳ mặc định khi mở màn báo cáo (ví dụ `Q1-2027`). Kỳ này đã qua 15 ngày thì hệ thống tự chọn quý hiện tại | Q4-2026 |
| `noiNhanBaoCao` | Nơi nhận in cuối báo cáo Word | |
| `gioiHanThuMoiNgay` | Dừng gửi khi đạt số thư này (Gmail miễn phí cho 100 thư/ngày); 0 là không gửi thư nào | 90 |

**Bật email** chỉ sau khi đã điền email thật cho người dùng: đổi `batEmail` thành `Có`. Mỗi người nhận tối đa một thư nhắc mỗi ngày, vào các mốc trước hạn 7, 3, 1, 0 ngày và quá hạn 1, 3, 10, 17… ngày. Khi `batEmail` là `Không`, quản trị vẫn nhận cảnh báo sao lưu hỏng hoặc dữ liệu lệch.

## 3. Các lịch chạy tự động

| Giờ | Việc |
|---|---|
| 01:00 | Sao lưu ba file dữ liệu vào Drive `HTTD3/SaoLuu`; dọn phiên đăng nhập hết hạn |
| 02:00 | Kiểm tra toàn vẹn dữ liệu, có lệch thì gửi thư cho quản trị |
| 06:00 | Ghi số liệu tóm tắt vào file hộp chờ để Claude đọc |
| 07:30 | Gửi thư nhắc hạn (nếu đã bật email) |
| Mỗi 5 phút | Nhập phiếu Claude từ hộp chờ |

Thẻ **Sức khỏe hệ thống** ở màn Quản trị cho biết lần sao lưu, kiểm tra gần nhất. Nút **Cài lại lịch đêm** dùng khi lịch không chạy.

## 4. Mỗi tuần, mỗi quý, mỗi năm

- **Mỗi tuần**: nhìn thẻ Sức khỏe hệ thống. Sao lưu gần nhất phải là hôm nay hoặc hôm qua.
- **Đầu quý**: kiểm tra Danh mục → Kỳ báo cáo có quý mới và đúng hạn chốt (mặc định ngày 20 của tháng cuối quý). Hạn khác thì sửa ngay ở đó.
- **Cuối năm**: từ tháng 11 hệ thống tự thêm kỳ báo cáo của năm sau mỗi đêm. Đầu tháng 12 mở Danh mục → Kỳ báo cáo xem đã có đủ chưa; thiếu thì chạy lại hàm `chayThietLapLanDau` trong Apps Script (an toàn, chỉ thêm phần thiếu).
- **Mỗi năm một lần**: thử khôi phục một bản sao lưu theo mục 5.

## 5. Khôi phục từ bản sao lưu

Dùng khi dữ liệu bị sửa hỏng hàng loạt. Nên làm cùng Claude.

1. Báo mọi người tạm ngừng dùng.
2. Trong Drive `HTTD3/SaoLuu`, mở bản sao của đúng file, đúng ngày.
3. Chỉ hỏng một sheet: trong file đang chạy, đổi tên sheet hỏng (thêm chữ `_hong`); ở bản sao lưu, bấm phải tên sheet → **Sao chép sang** → **Bảng tính hiện có** → chọn file đang chạy; đổi tên sheet vừa sang về đúng tên cũ.
4. Hỏng cả file: chép **mã file** của bản sao lưu (đoạn giữa `/d/` và `/edit` trên thanh địa chỉ), vào Apps Script → **Project Settings** → **Script Properties**, sửa dòng `ID_HTTD3_DuLieu` (hoặc `ID_HTTD3_DanhMuc`, `ID_HTTD3_NhatKy`) thành mã đó.
5. Chạy hàm **chayKiemTraThietLap**; log phải in `{"thieu":[]}`. Mở trang web, bấm **Chạy kiểm tra toàn vẹn ngay** ở màn Quản trị.

## 6. Việc không nên làm

- Không sửa hai dòng tiêu đề, không chèn hoặc xóa cột trong các file Google Sheets. Cần sửa số liệu thì sửa trên trang web, để có nhật ký.
- Không chia sẻ thư mục `HTTD3` trên Drive cho người khác. Mọi người xem file minh chứng qua trang web.
- Không gửi mã file, URL Apps Script, mật khẩu tạm lên nơi công khai.

## 7. Khi có sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| Trang báo "Máy chủ chưa cập nhật" | Đã đẩy mã nhưng chưa triển khai phiên bản mới: tài liệu 15, bước 4 |
| "Hệ thống đang bận" | Nhiều người ghi cùng lúc; đợi vài giây, bấm lại |
| "Sheet … có tiêu đề cột khác sơ đồ" | Có người sửa tiêu đề trong Google Sheets. Mở **Tệp → Nhật ký phiên bản** của file, khôi phục bản trước đó |
| Không ai nhận được thư nhắc | `batEmail` chưa là `Có`; người dùng chưa có email; hoặc đã chạm hạn mức trong ngày |
| Người dùng báo không đăng nhập được | Xem Nhật ký, lọc theo tên; mở khóa hoặc đặt lại mật khẩu |
