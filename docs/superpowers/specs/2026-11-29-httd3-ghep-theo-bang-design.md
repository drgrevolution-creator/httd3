# HTTD 3.0 — Ghép theo bảng và bổ sung ô còn trống của chỉ tiêu chuẩn (thiết kế ngắn)

Phiên bản 0.2 · 29/11/2026 · Mr. Nobody duyệt 0.1 (29/11/2026); 0.2 đổi cách cấp năm mục LUAT-TK (Claude quyết, báo khi trình kế hoạch)

## Ý định
Mr. Nobody đã duyệt ghép nội hàm: mọi cặp trong `de-xuat-ghep-TT148.xlsx` (điểm 1) và các cặp TU-699 có điểm giống tên 0,88–1 trong `de-xuat-ghep.xlsx`, với tám điều chỉnh (mục "Dữ liệu ghép"). Gom lại được khoảng 150 nhóm, mỗi nhóm thành một chỉ tiêu chuẩn. Ghép từng dòng trên tấm chi tiết sẽ cần khoảng 353 thao tác. Ngoài ra, chức năng ghép hiện tại chỉ sao dữ liệu từ dòng gốc, nên tử số/mẫu số đã duyệt của TU-699 và thông tin cấp xã bị mất ở chỉ tiêu chuẩn. Giai đoạn 3 cần đúng các thông tin này: số liệu kỳ gắn vào chỉ tiêu chuẩn, màn nhập số liệu dùng tử số/mẫu số.

## Cách đã cân nhắc
- **Ghép theo bảng kèm bổ sung ô còn trống (Mr. Nobody chọn 29/11/2026):** một lần tải file, xem trước, ghép; chỉ tiêu chuẩn nhận đủ thông tin của cả nhóm. Cần cập nhật Apps Script một lần.
- **Ghép tay theo bảng:** không phải sửa mã, nhưng mất nhiều giờ, và vẫn phải sửa tay tử số/mẫu số, mức liên quan cấp xã trong danh mục chỉ tiêu chuẩn. Đã loại.

## Đã chốt
1. **File bảng ghép** (Claude lập, sheet `BangGhep`, dòng 1 là khóa, dòng 2 là tên cột, dữ liệu từ dòng 3): `maChiTieu` (mã chỉ tiêu chuẩn), `tenChiTieu`, `maTrongBo`, `vaiTro` (`Gốc` hoặc `Ghép theo`), cùng các cột chỉ để đọc (tên dòng, bộ, ghi chú). Mỗi mã chuẩn có đúng một dòng `Gốc`.
   - Dòng gốc là dòng của văn bản cao nhất trong nhóm: `LUAT-TK`, rồi `TT148-TINH` (và các thông tư khác), rồi `TT148-XA`, rồi `TU-699`.
   - Mã chuẩn đặt theo mã dòng gốc: `QG-<mã>` khi gốc thuộc Luật Thống kê (ví dụ `QG-0111`); mã gốc khi gốc thuộc TT148 (`T0813`, `X0209`).
   - Tên chuẩn là tên dòng gốc.
2. **Màn Chỉ tiêu có thêm nút "🔗 Ghép theo bảng"** (chỉ Quản trị): chọn file → **Xem trước** (số chỉ tiêu chuẩn sẽ tạo, số dòng sẽ ghép, số dòng giữ nguyên vì đã ghép đúng mã, danh sách lỗi) → **Ghép**.
3. **Quy tắc gộp thông tin vào chỉ tiêu chuẩn:** lấy từ dòng gốc trước. Ô nào còn trống thì lấy từ các dòng ghép theo, theo thứ tự trong bảng; không ghi đè ô đã có.
   - Cấp dữ liệu được mở rộng: nhóm có dòng Thành phố và dòng Xã → "Thành phố/Xã".
   - Mức liên quan cấp xã là "A" nếu nhóm có dòng cấp xã.
   - Quy tắc này áp dụng cả khi ghép từng dòng trên tấm chi tiết.
4. **An toàn:**
   - Kiểm tra toàn bộ rồi mới ghi; có lỗi thì không ghi dòng nào.
   - Dòng đã ghép với mã khác → báo lỗi, không tự chuyển.
   - Chạy lại cùng file không tạo trùng (mã đã có → ghép vào mã có sẵn, dòng đã đúng mã → giữ nguyên).
   - Mọi thay đổi ghi nhật ký với căn cứ.
5. **Dữ liệu kèm theo:**
   - Bảng ghép đã áp tám điều chỉnh: Claude gửi trong phiên chat, vì có dữ liệu TU-699 nội bộ.
   - Năm mục (trích NĐ 94/2022/NĐ-CP) cho các dòng gốc thuộc Luật Thống kê: nạp thẳng vào `LUAT-TK.xlsx` công khai, cho mọi chỉ tiêu quốc gia mà TT148 cấp tỉnh tham chiếu (137 chỉ tiêu). Cùng quy tắc "nạp theo bộ tham chiếu" như TT148-TINH đang dùng.
     - Mọi dòng gốc Luật Thống kê trong bảng ghép đều thuộc 137 chỉ tiêu này (các cặp TU-699 với Luật Thống kê đều đi qua một chỉ tiêu TT148).
     - Không cần file bổ sung riêng. Nhập lại `LUAT-TK.xlsx` về sau cũng không xóa nội dung.

   Thứ tự thực hiện: nhập lại `LUAT-TK.xlsx` mới (xem trước phải là "Sửa 137, Hết hiệu lực 0") → Ghép theo bảng.

## Dữ liệu ghép (tám điều chỉnh đã duyệt 29/11/2026)
Một chỉ tiêu chuẩn chỉ chứa một dãy số liệu, nên bỏ các cặp gộp số liệu khác bản chất:
1. Kết hôn: bỏ T0111–0111, T0112–0111. Còn {T0111, X0104}; T0112 và LUAT 0111 để riêng.
2. Ly hôn: bỏ T0113–0112, T0114–0112. Còn {T0113, X0105}; T0114 và LUAT 0112 để riêng.
3. Bác sĩ, giường bệnh: bỏ T1501–1601, T1501–1602; ba dòng để riêng.
4. BHXH: bỏ T0704–0713 (số người với tỷ lệ).
5. BHYT: bỏ T0705–0714, X0316–T0705 và cặp TU-699 với T0705. Còn {0714, X0316, TU-699:82}.
6. BHTN: bỏ T0706–0715.
7. Thu nhập bình quân: bỏ X0318–T1704 (năm với tháng). Còn {1804, T1704} và {X0318, TU-699:13}.
8. Bỏ cặp TU-699:11 (tốc độ tăng) – X0209 (giá trị).

Các cặp bỏ liên quan TU-699 ghi trong `data/rieng/` (không đưa lên kho công khai).

## Không làm
- Nút hoàn tác: thay bằng bước xem trước, nhật ký và bản sao lưu hằng đêm.
- Ghép tự động không qua bảng đã duyệt.
- Gộp hai chỉ tiêu chuẩn kèm số liệu: thuộc giai đoạn 3 (quyết định 29/11/2026).

## Để người xây tự quyết
- Màn "Ghép theo bảng" là màn riêng hay dùng chung khung màn "Nhập từ file".
- Ghi bằng bộ ghi hàng loạt hiện có (`KhoDuLieu.ghiLo`), trong một lần khóa.
- Ghép từng dòng mà mức liên quan đang là "C" và dòng mới có cấp xã: nâng lên "A". "C" nghĩa là chỉ cấp Thành phố, mâu thuẫn với dòng mới; "B" thì giữ nguyên.
- Cập nhật tài liệu 05 (mục ghép), kèm sửa các con số đã cũ trong đó; thêm tài liệu nghiệm thu.

## Nghiệm thu
1. Nhập lại `LUAT-TK.xlsx` mới: Sửa 137, Hết hiệu lực 0.
2. Ghép theo bảng, xem trước: Tạo ≈150 chỉ tiêu chuẩn, không lỗi. Ghép xong, chạy lại cùng file: Tạo 0, giữ nguyên toàn bộ.
3. Mở chỉ tiêu chuẩn của nhóm "Tỷ lệ che phủ rừng" (gốc LUAT-TK 2102): năm mục theo NĐ 94; tử số/mẫu số, hệ số theo TU-699:122; cấp dữ liệu và mức liên quan đúng; mục "Cùng nội hàm ở các bộ khác" hiện đủ ba dòng.
4. Nhóm kết hôn: `T0111` và `X0104` chung một mã; `T0112`, `LUAT-TK:0111` chưa ghép.
