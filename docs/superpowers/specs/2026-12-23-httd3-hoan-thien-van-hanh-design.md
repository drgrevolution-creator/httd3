# HTTD 3.0 — Hoàn thiện để vận hành (đợt 2b, 2c, giai đoạn 3, 4, 5)

Ngày 23/12/2026. Mr. Nobody yêu cầu bỏ các bước duyệt, Claude tự kiểm tra và tự quyết, xây xong webapp để vận hành trước ngày chuyển 04/01/2027.
Nền: `2026-11-14-httd3-design.md` (mục 7.5, 8, 9.1, 11). Tài liệu này chỉ ghi phần cụ thể hóa và các điểm Claude tự quyết.
Giai đoạn 6 (Bộ chỉ số, tự đánh giá DTI/PAR INDEX) làm sau ngày chuyển.

## 1. Nguyên tắc chung

- Mỗi mảng có một module thuần (`gas/thuan`) và một module kết nối (`gas/ketnoi`); giao diện chỉ hiển thị, không tính lại nghiệp vụ.
- Không thêm cột vào sheet đã có. Các bảng cho đợt này đều đã được tạo sẵn từ lần thiết lập đầu.
- Mỗi màn gọi một API "đọc" trả đủ dữ liệu để vẽ, vì một lần gọi Apps Script mất 1–3 giây.
- Email chỉ gửi khi quản trị bật (`batEmail` = Có trong Cấu hình chung). Mặc định tắt, để thử nghiệm không làm phiền đơn vị.

## 2. Báo cáo tiến độ kỳ và duyệt (2b)

| Việc | Quy tắc |
|---|---|
| Đơn vị phải báo cáo | Chủ trì và phối hợp của nhiệm vụ; bỏ đơn vị ngoài xã (nhóm NGOAI) và đơn vị ngừng hoạt động |
| Nhiệm vụ thuộc kỳ | Đã xác nhận; chưa hủy, chưa ngừng theo dõi; chưa hoàn thành trước ngày đầu kỳ; định kỳ thì chưa hết thời gian theo dõi; tạo sau khi kỳ kết thúc thì không tính, trừ khi đã có báo cáo |
| Gửi | Mỗi đơn vị một bản ghi cho mỗi nhiệm vụ, mỗi kỳ. Gửi lại: bản cũ vào `BaoCaoNhiemVu_LichSu`, bản mới về Chờ duyệt |
| Duyệt / trả lại | KIEMDUYET, QUANTRI. Trả lại phải ghi lý do; gửi email cho tài khoản của đơn vị (nếu bật email) |
| Phần trăm chung | Theo đơn vị chủ trì; chủ trì chưa báo cáo thì lấy trung bình các đơn vị đã báo cáo |
| Báo cáo có hiệu lực | Mọi bản trừ bản bị trả lại; nếu `chiTinhSoLieuDaDuyet` = Có thì chỉ bản đã duyệt |
| Cập nhật nhiệm vụ | Khi DUYỆT báo cáo của đơn vị chủ trì ở kỳ mới nhất: chép trạng thái, phần trăm, kết quả, vướng mắc sang nhiệm vụ. Đơn vị báo Hoàn thành và được duyệt thì nhiệm vụ một lần kết thúc; nhiệm vụ định kỳ vẫn theo dõi tiếp |
| Nhiệm vụ định kỳ | Đã có báo cáo của chủ trì cho kỳ hiện tại thì không còn hiện "đến hạn" |
| Kỳ mặc định | `kyHienTai` trong Cấu hình; nếu kỳ đó đã kết thúc quá 15 ngày thì tự chọn quý hiện tại |

## 3. Yêu cầu đầu vào, Cần nhắc, nhắc hạn (2c)

- Yêu cầu đầu vào gắn với nhiệm vụ: đơn vị, nội dung, hạn, trạng thái. Chuyên viên tạo ngay trên nhiệm vụ; màn "Cần nhắc" gom theo đơn vị, có tin nhắn soạn sẵn để sao chép sang Zalo.
- "Cần nhắc" = chưa nhận đủ, và (quá hạn, hoặc còn không quá `soNgayNhacHan` ngày, hoặc chưa ghi hạn). Không tính nhiệm vụ chờ xác nhận, đã bỏ, đã kết thúc.
- Đơn vị thấy mục "Đầu vào đơn vị tôi còn nợ" trên màn Hôm nay.
- Email 07:30 (lịch 7 giờ): mỗi người một thư gộp, quá hạn lên đầu; nhắc nộp báo cáo kỳ trước hạn chốt 3 ngày và 1 ngày; dừng khi chạm `gioiHanThuMoiNgay` hoặc hạn mức còn lại của Google.
- 06:00 ghi sheet `TomTat` trong file hộp chờ (số liệu tổng, việc quá hạn, sắp đến hạn, cần nhắc) để Claude trong phiên chat đọc.

## 4. Số liệu chỉ tiêu (giai đoạn 3)

- `ChiTieu_PhanCong`: chỉ tiêu → nhóm đầu mối nhập (chọn nhiều, vì HTTD 2.0 có "DV,TH"), cách tổng hợp, câu hỏi tử/mẫu. Nhóm XA nghĩa là Phòng Văn hóa - Xã hội nhập trực tiếp (đầu mối `DV03`).
- `soDauMoiPhaiNop` để trống: đếm đầu mối đang hoạt động trong nhóm; có số thì chỉ dùng để cảnh báo lệch.
- Số liệu có hiệu lực ngay, không duyệt. QUANTRI/CHUYENVIEN "Yêu cầu gửi lại" kèm lý do. Sửa số: bản cũ vào lịch sử, phải ghi lý do.
- Tổng hợp: cộng tử ÷ cộng mẫu × hệ số (mặc định 100 khi đơn vị tính là %, còn lại 1); mẫu 0 thì không có giá trị (không coi là 0%). Cộng dồn: tổng giá trị. Nhập trực tiếp: lấy số của đầu mối.
- Ngưỡng: từ `ChiTieu_TrongBo.mucTieu` của mọi bộ còn hiệu lực ghép vào chỉ tiêu; lấy mốc gần nhất chưa qua, trong mốc lấy ngưỡng cao nhất (chiều "Càng thấp càng tốt" thì lấy thấp nhất). Tỷ lệ đạt = giá trị ÷ ngưỡng; màu theo `DM_MucDo`.
- Cảnh báo: lệch ngưỡng trong cùng một mốc; nhiều mốc khác nhau; lệch cơ quan chủ trì đo lường.
- Nhập từ Excel: tải biểu mẫu của kỳ, điền, tải lên; xem trước rồi ghi.

## 5. Minh chứng, báo cáo, bảng điều khiển (giai đoạn 4)

- Minh chứng: tải lên tối đa 10 MB, lưu Drive `MinhChung/<năm>/<mã>`; không mở chia sẻ công khai, xem và tải qua API theo quyền.
- Báo cáo tuần (thứ Bảy–thứ Sáu), tháng, quý, 6 tháng, năm, khoảng ngày tự chọn, chuyên đề theo lĩnh vực. Máy soạn nháp từ dữ liệu, người dùng sửa được, lưu `BaoCaoDaSinh`, sao chép hoặc tải .docx (Times New Roman 14, khổ A4, lề theo Nghị định 30/2020/NĐ-CP). File .docx do trình duyệt tự tạo, không cần thư viện ngoài.
- "Nhập từ Claude": dán JSON hợp đồng bản 2; xem trước, ghi. Nhiệm vụ luôn ở trạng thái `cho_xac_nhan`.
- "Hôm nay" theo vai trò: bốn ô số bấm được, việc sắp đến hạn, tình hình nộp báo cáo kỳ, đầu vào còn nợ.
- Điện thoại: bốn mục và nút "Thêm".

## 6. Chuyển đổi HTTD 2.0 (giai đoạn 5)

- ID file nguồn để trong Script Properties (`ID_HTTD2_NGUON`, `ID_HTTD2_BO_CHI_TIEU`), không ghi vào kho mã. Chỉ đọc file nguồn.
- Chạy từng bước, chạy lại được: bản ghi đã chuyển thì bỏ qua (khớp theo mã). Có "Chạy thử" chỉ đếm và báo lỗi, không ghi.
- Giữ mã `NVxx`, mã bản ghi, băm mật khẩu và muối (đăng nhập lần đầu dùng mật khẩu cũ), nhật ký cũ.
- Mỗi bước ghi biên bản `DoiChieuChuyenDoi`: số dòng nguồn, số dòng đích, ĐẠT/LỆCH, dòng không chuyển được và lý do.
- Tạo tài khoản hàng loạt từ danh sách; mật khẩu tạm chỉ hiện một lần cho quản trị.

## 7. Kế hoạch

1. #26 `BaoCaoThuan` + `BaoCaoGas` + màn Báo cáo kỳ, Duyệt.
2. #27 `NhacHanThuan` + `NhacHanGas` + màn Cần nhắc + lịch 06:00, 07:30.
3. #28 `SoLieuThuan` + `SoLieuGas` + màn Số liệu kỳ, Theo dõi ngưỡng, Phân công.
4. #29 `MinhChungGas`, `BaoCaoSinhThuan` + màn Báo cáo, Nhập từ Claude, Hôm nay, điều hướng điện thoại.
5. #30 `ChuyenDoiThuan` + `ChuyenDoiGas`, tài khoản hàng loạt, kỳ năm mới.
6. #31 tài liệu, soát độc lập, sửa lỗi, gộp `main`.

Mỗi phần: test viết trước và thấy đỏ, viết mã, chạy đủ bộ kiểm thử, commit và đẩy nhánh.
