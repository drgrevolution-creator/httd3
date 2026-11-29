# 08. Bảng kiểm nghiệm thu: Ghép theo bảng

Người nghiệm thu: Mr. Nobody. Thực hiện trên bản triển khai thật, sau khi:

- đã cập nhật Apps Script theo tài liệu 02 Phần 6, đoạn "Cập nhật Ghép theo bảng" (`clasp push`, triển khai phiên bản mới);
- đã tải lại trang web (Ctrl+F5);
- đã nhập các bộ `TU-699` (bản có tử số, mẫu số), `TT148-TINH`, `TT148-XA` theo tài liệu 05 mục 2.

Ở cột **Kết quả** ghi ĐẠT hoặc LỖI. Năm mục dưới đây đúng với bản thiết kế `2026-11-29-httd3-ghep-theo-bang-design.md`, mục "Nghiệm thu". Các con số ở mục 2 đúng khi chưa ghép tay cặp nào trước đó.

| # | Việc kiểm tra | Cách làm | Mong đợi | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| 1 | LUAT-TK có năm mục cho dòng gốc | Nhập lại `LUAT-TK.xlsx` mới trên GitHub (tài liệu 05 mục 2). Sau khi ghi, mở chỉ tiêu `2102` "Tỷ lệ che phủ rừng" của bộ LUAT-TK | Xem trước: **Thêm 0 · Sửa 137 · Hết hiệu lực 0**. Tấm chi tiết của 2102 có đủ năm mục; Ghi chú "Nội dung trích Phụ lục NĐ 94/2022/NĐ-CP" | | |
| 2 | Xem trước và ghép theo bảng | **Chỉ tiêu** → **🔗 Ghép theo bảng** → chọn `bang-ghep.xlsx`. Xem tóm tắt rồi bấm **Ghép**. Sau đó chọn lại đúng file đó | Lần đầu: **Tạo mới 152 · Bổ sung chuẩn 0 · Ghép 339 dòng · Giữ nguyên 0**, không lỗi; thông báo "Đã ghép 339 dòng vào 152 chỉ tiêu chuẩn mới." Lần chọn lại: **Tạo mới 0 · Ghép 0 dòng · Giữ nguyên 339**, nút Ghép bị khóa | | |
| 3 | Chỉ tiêu chuẩn nhận đủ thông tin của nhóm | Thẻ **Chỉ tiêu chuẩn** → mở `QG-2102` "Tỷ lệ che phủ rừng" | Số bộ 3 (LUAT-TK, TT148-TINH, TU-699). Năm mục theo NĐ 94. Mục **Cách tính**: loại "Tỷ lệ (tử số/mẫu số)", tử số, mẫu số đúng như file tử/mẫu đã duyệt, "Giá trị = Tử số ÷ Mẫu số × 100 (%)". Trong **Danh mục** → Chỉ tiêu phát triển KT-XH, dòng `QG-2102`: cấp dữ liệu "Thành phố/Xã", mức liên quan cấp xã "A" | | |
| 4 | Tám điều chỉnh được áp đúng | Thẻ **Chỉ tiêu chuẩn**: tìm `T0111`. Ở thẻ **Theo bộ**, mở `TT148-TINH:T0112` và `LUAT-TK:0111` | `T0111` "Số cuộc kết hôn" gồm hai dòng: `TT148-TINH:T0111`, `TT148-XA:X0104`. `T0112` và `LUAT-TK:0111` chưa ghép: mục **Cùng nội hàm ở các bộ khác** ghi "Chưa ghép với chỉ tiêu chuẩn nào." | | |
| 5 | Nhập lại bộ không làm mất liên kết | Nhập lại `TT148-XA.xlsx`, `TT148-TINH.xlsx` (bản trên GitHub). Mở lại `TT148-XA:X0104` | Mỗi bộ: "Thêm 0 · Sửa 0 · Hết hiệu lực 0"; nút Ghi bị khóa. X0104 vẫn ghép `T0111` | | |

**Nếu mục 2 báo lỗi:** chụp phần lỗi gửi Claude. Lỗi ghi rõ số dòng trong file Excel. Hệ thống không ghép dòng nào khi còn lỗi.
