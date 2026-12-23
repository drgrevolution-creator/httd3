# CHANGELOG — HTTD 3.0

## 3.0.0 – 23/12/2026

Bản đầu tiên đủ để vận hành thay HTTD 2.0 (giai đoạn 1–5). Cập nhật theo `docs/van-hanh/15-cap-nhat-3.0.0-va-chuyen-du-lieu.md`; **phải chạy lại `chayThietLapLanDau`**.

**Thêm mới**
- Báo cáo tiến độ kỳ của đơn vị, duyệt, trả lại, tổng hợp theo nhiệm vụ và theo đơn vị (`16b8982`).
- Yêu cầu đầu vào, màn Cần nhắc, tin nhắn soạn sẵn, email nhắc hạn 07:30, sheet `TomTat` cho Claude lúc 06:00.
- Phân công chỉ tiêu, nhập số liệu kỳ (màn hình và Excel), yêu cầu gửi lại, tổng hợp, theo dõi ngưỡng, gộp hai chỉ tiêu chuẩn.
- Minh chứng trên Drive; báo cáo tuần, tháng, quý, 6 tháng, năm, chuyên đề và file Word; dán phiếu từ Claude; màn Hôm nay theo vai trò (`8e24a4e`).
- Chuyển dữ liệu từ HTTD 2.0 có đối chiếu; đặt mật khẩu tạm hàng loạt; dọn dữ liệu thử (`cb34091`).
- Kỳ báo cáo của năm hiện tại và năm sau tự bổ sung khi chạy lại thiết lập, và tự thêm mỗi đêm từ tháng 11.
- Hỏi trước khi rời màn, đổi kỳ hoặc đóng trang nếu còn nội dung chưa gửi.
- Dòng "Hệ thống hiểu là…" dưới ô nhập số liệu.

**Thay đổi**
- Điện thoại: bốn mục ưu tiên theo vai trò và nút "Thêm".
- SheetJS lưu trong kho, không tải từ mạng ngoài.
- Đổi vai trò, khóa tài khoản có hiệu lực ngay với phiên đang mở.
- Đơn vị không còn thấy nhiệm vụ đang chờ xác nhận hoặc đã bỏ.
- `12,345` được hiểu là 12,345 (dấu phẩy là dấu thập phân); số nghìn viết `12.345` hoặc `12345`.

**Sửa lỗi**
- Hộp chờ Claude: phiếu lỗi H1 xử lý lại được sau khi sửa.
- Sheet hết dòng khi ghi nhiều; phiên hết hạn không được dọn; mã trùng khi bộ đếm lệch.
- Trang báo rõ khi máy chủ chưa được cập nhật bản mới, thay cho "Không có action…".
- Các lỗi do hai lượt soát độc lập (máy chủ, giao diện) tìm ra trước khi phát hành; lỗi nhỏ để lại ghi ở `BAN_GIAO.md` mục 7.

## Các bản dựng trước 3.0.0

| Ngày | Nội dung | Commit |
|---|---|---|
| 05/12/2026 | Đợt 2d: hộp chờ Claude trên Google Sheets | `85006d7` |
| 01/12/2026 | Giai đoạn 2a: giao nhiệm vụ, nhập kế hoạch từ file, Việc của tôi | `17fcbe7` |
| 29/11/2026 | Thông tư 148/2026/TT-BTC; ghép theo bảng | `4e98369` |
| 27/11/2026 | Tử số, mẫu số cho chỉ tiêu tỷ lệ | `e756da2` |
| 19–24/11/2026 | Giai đoạn 1b: bộ chỉ tiêu bốn tầng | |
| 15–18/11/2026 | Giai đoạn 1: nền tảng, đăng nhập, danh mục, sao lưu đêm | |
