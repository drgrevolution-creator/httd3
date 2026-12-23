# 15. Cập nhật lên bản 3.0.0, chuyển dữ liệu từ HTTD 2.0 và ngày chuyển

Các bước đánh dấu 👤 chỉ Mr. Nobody làm được, vì cần tài khoản Google của chủ hệ thống. Tổng thời gian thao tác khoảng một giờ.

## Phần A. Cập nhật Apps Script (làm trước, 15 phút) 👤

1. **Tải mã mới**: mở `https://github.com/drgrevolution-creator/httd3` → **Code** → **Download ZIP**, giải nén đè lên thư mục cũ (hoặc `git pull` nếu đã cài git).
2. **Đẩy mã**. Mở cửa sổ dòng lệnh tại thư mục đó, gõ:

   ```bash
   clasp push
   ```

   Danh sách file phải có thêm: `ChuyenDoiThuan`, `BaoCaoThuan`, `NhacHanThuan`, `SoLieuThuan`, `MinhChungThuan`, `SinhBaoCaoThuan` (thư mục `thuan`) và `ThuGas`, `BaoCaoGas`, `NhacHanGas`, `SoLieuGas`, `MinhChungGas`, `SinhBaoCaoGas`, `TongQuanGas`, `ChuyenDoiGas` (thư mục `ketnoi`).
3. **Chạy lại thiết lập**. Trong trang Apps Script, mở `ketnoi/ThietLap`, chọn hàm **chayThietLapLanDau**, bấm **Run**. Google có thể hỏi cấp quyền lại, bấm đồng ý. Đọc **Execution log**:
   - Có dòng `Bổ sung CauHinh: … dòng` và `Bổ sung DM_KyBaoCao: … dòng` (kỳ của năm 2027).
   - Dòng `Lịch: …` có đủ 01:00, 02:00, 06:00, 07:30 và mỗi 5 phút.
   - Không có dòng "CẢNH BÁO". Nếu có, dừng lại, chụp log gửi Claude.
   - Chạy tiếp hàm **chayKiemTraThietLap**: log phải in `{"thieu":[]}`.
4. **Triển khai**: **Deploy → Manage deployments** → biểu tượng bút chì → ô Version chọn **New version** → **Deploy**. Không tạo deployment mới, vì sẽ đổi địa chỉ API.
5. **Kiểm tra**: mở trang web, bấm Ctrl + F5, đăng nhập. Vào **⚙️ Quản trị**, thẻ Sức khỏe hệ thống phải ghi **Phiên bản 3.0.0**.

## Phần B. Chạy thử việc chuyển dữ liệu (10 phút) 👤

1. Vào **⚙️ Quản trị → Mở màn chuyển dữ liệu**.
2. Mở file Google Sheets của HTTD 2.0, sao chép cả đường dẫn trên thanh địa chỉ, dán vào ô **Đường dẫn file HTTD 2.0**, bấm **Dùng file này**. Hệ thống chỉ đọc file này, không sửa.
3. Mục **Dọn dữ liệu thử**: bấm **Xem danh sách và dọn**, xem kỹ danh sách rồi mới xác nhận. Nếu trước đó đã nhập thử số liệu hoặc phân công chỉ tiêu trong 3.0, thẻ này hiện số dòng và ô "Dọn cả … dòng số liệu, phân công". Đánh dấu ô đó khi các số ấy chỉ là số thử; nếu không, dòng đã có trong 3.0 được giữ lại và bước tương ứng báo **Lệch**.
4. Bấm **Chạy thử (không ghi)**. So cột số dòng nguồn với trang tính "1. So bang chay thu" trong file `ra-soat-truoc-khi-chuyen-HTTD2.xlsx` (Claude gửi trong phiên chat; file nội bộ, không để trong kho công khai). Số lớn hơn là bình thường nếu file 2.0 đã có thêm dữ liệu. Có dòng "lỗi" thì mở **Chi tiết**, sửa trong file 2.0, chạy thử lại.
5. Cũng trong file đó, rà ba trang tính còn lại **trước ngày chuyển**: việc đã xong mà chưa kết thúc, việc nhiều đơn vị chủ trì, việc có hạn 31/12/2026.

## Phần C. Chuyển thật 👤

> **Chỉ chuyển thật khi đã ngừng nhập ở HTTD 2.0.** Dòng nào đã chuyển thì lần chạy sau giữ bản trong 3.0, không lấy lại thay đổi mới bên 2.0. Màn hình có báo số dòng "đã sửa sau khi chuyển".

1. Trong Drive, bấm phải file HTTD 2.0 → **Chia sẻ**: chuyển mọi người khác về quyền **Người xem**. Nếu web app 2.0 còn mở, vào Apps Script của 2.0 → **Manage deployments** → **Archive**.
2. Bấm **Chuyển tất cả**. Hệ thống tự sao lưu rồi chạy 14 bước, mất vài phút. Sao lưu hỏng file nào thì dừng ngay, chưa chuyển gì, và báo tên file. Giữ trang mở. Dừng giữa chừng thì bấm lại, không bị ghi trùng.
3. Mọi bước phải là **Đạt**. Bước **Lệch** có dòng chưa chuyển được, bấm **Chi tiết** để xem lý do.
4. Vào **📋 Nhiệm vụ** và **🔢 Số liệu kỳ**, so ngẫu nhiên năm nhiệm vụ, ba số liệu với file cũ.

**Những điều cần biết về dữ liệu đã chuyển:**

- **Nhiệm vụ ghi nhiều đơn vị chủ trì**: HTTD 3.0 chỉ có một đơn vị chủ trì. Đơn vị ghi đầu tiên làm chủ trì, các đơn vị còn lại thành phối hợp; danh sách gốc giữ ở ô Nội dung ("Đồng chủ trì theo HTTD 2.0: …"). Cần rà lại.
- **Trạng thái chuyển đúng như bản cũ.** Việc có ô Kết quả ghi "Hoàn thành" nhưng trạng thái vẫn "Chưa triển khai" thì sang 3.0 vẫn là chưa triển khai. Việc nào đã xong thì mở ra bấm **Kết thúc**.
- **Việc có hạn 31/12/2026** chưa kết thúc sẽ hiện "Quá hạn" từ ngày 01/01/2027. Trước ngày chuyển nên kết thúc việc đã xong, lùi hạn việc còn làm tiếp.
- Ba kế hoạch KH92, KHDTI, KHNQ57 trong 2.0 chưa có số ký hiệu và ngày ban hành. Bổ sung ở **📚 Danh mục → Văn bản** để báo cáo in đúng.
- **Tài khoản cũ không ghi đúng "Hoạt động"** thì sang 3.0 ở trạng thái Khóa. Mở lại ở Quản trị → Người dùng nếu vẫn dùng.
- **Email thử nghiệm không được chuyển.** Tài khoản đơn vị chưa có email; điền email thật khi có.

## Phần D. Mở cho các đơn vị 👤

1. **Mật khẩu**: tài khoản cũ được giữ mật khẩu HTTD 2.0 nếu hệ thống đọc được. Claude không có mã nguồn phần mật khẩu của 2.0, nên **chưa xác minh được trên dữ liệu thật**. Thử bằng một tài khoản đơn vị mà bạn biết mật khẩu:
   - Vào được: đơn vị dùng mật khẩu cũ, hệ thống bắt đổi ngay lần đầu.
   - Không vào được: dùng **Quản trị → Đặt mật khẩu tạm hàng loạt**, gửi riêng cho từng đơn vị.
2. Thêm tài khoản cho chuyên viên khác (nếu có), điền **Lĩnh vực phụ trách**.
3. Gửi đơn vị tài liệu 12 và địa chỉ trang.
4. Làm theo kịch bản thử ở tài liệu 16 với một phòng, một trường, một ấp trước khi gửi rộng.
5. Khi đã có email thật và muốn gửi thư nhắc: Danh mục → Cấu hình chung → `batEmail` = `Có`.

## Phần E. Lịch đề xuất đến ngày chuyển 04/01/2027

| Ngày | Việc |
|---|---|
| 24–25/12 | Phần A, Phần B; thử theo tài liệu 16 |
| 28–30/12 | Rà ba trang tính trong file rà soát, sửa ngay trong file 2.0; mời ba đơn vị dùng thử |
| 31/12 | Thông báo ngừng nhập ở 2.0 từ 17:00 |
| 04/01 sáng | Phần C, Phần D; đặt `kyHienTai` = `Q1-2027` |
| 04–08/01 | Đơn vị đăng nhập, đổi mật khẩu; chuyên viên hỗ trợ qua Zalo |
| 11/01 | Rà lại: đơn vị nào chưa đăng nhập, sao lưu đêm có chạy đều |

**Phương án lùi:** file HTTD 2.0 giữ nguyên, chỉ khóa quyền sửa. Nếu trong tuần đầu có trục trặc lớn, mở lại quyền sửa file 2.0 là dùng tiếp như cũ.
