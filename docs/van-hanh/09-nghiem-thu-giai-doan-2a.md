# 09. Bảng kiểm nghiệm thu: Giai đoạn 2a — Giao nhiệm vụ

Người nghiệm thu: Mr. Nobody. Thực hiện trên bản triển khai thật, sau khi:

- đã cập nhật Apps Script theo tài liệu 02 Phần 6, đoạn "Cập nhật giai đoạn 2a" (`clasp push`, **chạy lại `chayThietLapLanDau`**, triển khai phiên bản mới);
- đã tải lại trang web (Ctrl+F5). Menu có thêm **✅ Việc của tôi** và **📋 Nhiệm vụ**;
- tài khoản của Mr. Nobody có vai trò CHUYENVIEN và "Lĩnh vực phụ trách" gồm **CCHC** (Quản trị → sửa tài khoản), để các nhiệm vụ thử CCHC được tự gán;
- đã tải bốn file thử ở `data/nhiem-vu/` trên GitHub (mở file → nút **Download raw file**).

**Dữ liệu thử.** Các file thử dùng văn bản giả `01/KH-THU`, `02/KH-THU`, tên nhiệm vụ bắt đầu bằng "[Thử]". Hệ thống chưa có chức năng xóa nhiệm vụ. Sau nghiệm thu, lọc theo kế hoạch `01/KH-THU`, `02/KH-THU` và **Kết thúc → Hủy** từng nhiệm vụ với lý do "Dữ liệu nghiệm thu". Hoặc báo Claude hướng dẫn dọn sheet trước ngày chuyển chính thức.

Ở cột **Kết quả** ghi ĐẠT hoặc LỖI. Tám mục dưới đây đúng với bản thiết kế `2026-12-01-httd3-gd2a-giao-nhiem-vu-design.md`, mục 10. Thao tác chi tiết xem tài liệu 10.

| # | Việc kiểm tra | Cách làm | Mong đợi | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| 1 | Nhập file mẫu | **📋 Nhiệm vụ** → **📥 Nhập từ file** → chọn `nghiem-thu-20-co-loi.xlsx`. Sau đó chọn `nghiem-thu-20.xlsx` → **Ghi vào hệ thống** | Lần đầu: **Lỗi 2**, đúng hai dòng "Dòng 5: L3 …" (đơn vị "Phòng Không Có Thật") và "Dòng 9: L5 …"; nút Ghi bị khóa. Lần hai: **Thêm 20 · Sửa 0 · Giữ nguyên 0 · Lỗi 0**; thông báo "Đã nhập 20 nhiệm vụ của 01/KH-THU …". Màn Nhiệm vụ có 20 nhiệm vụ "[Thử] …". **Danh mục → Văn bản căn cứ** có `01/KH-THU` | | |
| 2 | Nhập lại file đã sửa | Mở "[Thử] Nhiệm vụ nghiệm thu số 1" → **Cập nhật tiến độ**: Đang thực hiện, 30% → **Lưu tiến độ**. Rồi nhập `nghiem-thu-20-sua.xlsx` (đổi hạn STT 3, bỏ STT 20) → Ghi | Xem trước: **Thêm 0 · Sửa 1 · Giữ nguyên 18**, một lời nhắc N7 nêu mã nhiệm vụ STT 20. Ghi xong: nhiệm vụ số 1 vẫn "Đang thực hiện", 30%. Nhiệm vụ số 3 có hạn 30/06/2027. Nhiệm vụ số 20 vẫn còn | | |
| 3 | Biểu mẫu | **➕ Nhiệm vụ kế hoạch**: chọn văn bản `01/KH-THU`, ghi tên, lĩnh vực CCHC, ngày hạn, **để trống chủ trì** → **Lưu**. Đóng, rồi **➕ Việc phát sinh**: chỉ ghi tên "[Thử] Việc phát sinh", lĩnh vực, hạn → **Lưu** | Lần đầu: báo ngay "Lỗi L3: Thiếu đơn vị chủ trì", không lưu. Lần hai: "Đã lưu nhiệm vụ NV-…". **🧾 Nhật ký** (Mọi bảng) có dòng THEM của nhiệm vụ đó | | |
| 4 | Nhiệm vụ định kỳ | Tìm "[Thử] Báo cáo tình hình hằng quý" ở màn Nhiệm vụ | Hạn hiện hành **31/12/2026 · Quý IV/2026** (khi nghiệm thu trong tháng 10–12/2026). Phần "đổi ngày sang 05/01/2027 thì hạn thành 31/03/2027 · Quý I/2027" đã có test tự động; nếu muốn tự xem, đổi ngày giờ máy tính rồi tải lại trang, xem xong **trả ngày về như cũ** | | |
| 5 | Việc của tôi | Mở **✅ Việc của tôi**. So với màn Nhiệm vụ, lọc người phụ trách là mình và **Mọi thời hạn → Quá hạn** | Ô **Quá hạn**, **Đến hạn trong 3 ngày** đúng số việc của mình. Bấm ô nào thì danh sách chỉ còn việc của ô đó; bấm lại thì bỏ lọc. Hai ô Chờ xác nhận, Cần nhắc ghi "Có ở đợt 2b", "Có ở đợt 2c" | | |
| 6 | Tách đơn vị | Nhập `nghiem-thu-cac-ap.xlsx` (Claude lập từ một dòng chủ trì "UBND các ấp"). Sau đó mở `nghiem-thu-20.xlsx` bằng Excel, ở dòng 3 sửa ô chủ trì thành `VP, PKT`, lưu thành file khác và chọn file đó ở màn Nhập | File các ấp: **Thêm 11**, số thứ tự 5a…5k, mỗi ấp chủ trì một nhiệm vụ; ghi được. File sửa tay: báo **L3** ở "Dòng 3: … Mỗi dòng một đơn vị chủ trì" | | |
| 7 | Kết thúc, mở lại, quyền | Mở một nhiệm vụ thử CCHC đang có trong Việc của tôi → **Kết thúc** → **Hoàn thành**, ghi lý do → **Xác nhận kết thúc**. Rồi **Mở lại** (ghi lý do). Sau đó đăng nhập một tài khoản thử chỉ có CHUYENVIEN, lĩnh vực phụ trách CDS | Chưa ghi lý do thì nút xác nhận bị khóa. Hoàn thành: nhiệm vụ rời Việc của tôi; Nhật ký có dòng kèm lý do. Mở lại: về "Đang thực hiện", hiện lại trong Việc của tôi. Tài khoản CDS: không thấy nút **✏️ Sửa** ở nhiệm vụ CCHC; nhập `nghiem-thu-20.xlsx` báo **L12** ở các dòng CCHC | | |
| 8 | Một kế hoạch thật | Gửi Claude một kế hoạch thật có phụ lục nhiệm vụ (tài liệu 10 mục 1). Nhập file Claude gửi lại | Xem trước không lỗi; ghi được. Mr. Nobody chọn 5 nhiệm vụ bất kỳ, so với phụ lục: tên, chủ trì, phối hợp, thời hạn khớp | | |

**Nếu có mục LỖI:** chụp màn hình (chỉ dữ liệu thử hoặc dữ liệu công khai) và gửi Claude kèm số mục. Lỗi nhập file luôn ghi rõ số dòng trong Excel; còn lỗi thì hệ thống không ghi dòng nào.
