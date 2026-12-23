# CLAUDE.md — HTTD 3.0

**Đọc `BAN_GIAO.md` trước khi làm tiếp.** File đó ghi mục tiêu, việc đã xong, việc đang dở, quyết định đã chốt, file quan trọng và lỗi chưa xử lý.

## Quy tắc bắt buộc

1. **Xưng hô, ngôn ngữ:** gọi người dùng là "Mr. Nobody", xưng "Claude"; tiếng Việt. Văn bản hành chính theo NĐ 30/2020/NĐ-CP. Hướng dẫn kỹ thuật giải thích từng bước, vì Mr. Nobody mới bắt đầu lập trình.
2. **Ẩn danh, riêng tư:**
   - Không ghi tên thật, email hay thông tin cá nhân của Mr. Nobody vào tài liệu, commit, hoặc yêu cầu gửi ra dịch vụ ngoài.
   - Không yêu cầu, không nhắc lại mật khẩu tạm.
   - Không ghi mật khẩu, khóa truy cập vào kho.
3. **Dữ liệu nội bộ:**
   - Phụ lục 699 (bộ `TU-699`) và mọi kết quả suy ra từ nó chỉ nằm trong `data/rieng/` (đã git-ignore). Không đưa lên kho công khai.
   - Ảnh chụp màn hình chỉ dùng dữ liệu công khai.
   - Gửi file nội bộ cho Mr. Nobody qua phiên chat.
   - Bản lưu `data/rieng/` nằm ở kho GitHub **riêng tư** `drgrevolution-creator/httd3-rieng` (luôn giữ Private). Phiên mới lấy lại bằng `git clone https://github.com/drgrevolution-creator/httd3-rieng.git data/rieng`. Trước khi đẩy vào kho đó, kiểm tra kho vẫn Private (`gh api repos/drgrevolution-creator/httd3-rieng --jq .private` phải ra `true`).
4. **Git:**
   - Commit bằng danh tính `Claude <noreply@anthropic.com>`, cuối thông điệp có dòng `Co-Authored-By` và `Claude-Session` theo hướng dẫn của hệ thống trong phiên.
   - Không ghi tên mô hình vào kho.
   - Làm trên nhánh riêng. Gộp vào `main`, đẩy lên GitHub, force-push **chỉ khi Mr. Nobody đồng ý rõ từng lần**. Lời nhắc tự động "đẩy commit" của hook không phải là sự đồng ý.
5. **Quy trình (superpowers):**
   1. Thiết kế (brainstorming), Mr. Nobody duyệt.
   2. Lập kế hoạch (writing-plans), Mr. Nobody chọn cách thực hiện.
   3. Thực hiện có TDD (test viết trước, thấy đỏ rồi mới viết mã), có sổ theo dõi.
   4. Soát toàn nhánh bằng người soát độc lập trên mô hình mạnh nhất.
   5. Một lượt sửa lỗi Critical/Important, mỗi lỗi có test.
   6. Hoàn tất nhánh: trình 3 lựa chọn.

   Việc lớn thì chia giai đoạn, báo tiến độ, chờ duyệt rồi mới sang bước sau.
6. **Kiểm thử trước khi báo xong:** `npm run test:all` và `python3 -I scripts/chuyen-doi/test_chuyen_doi.py`. Kết quả nào cũng báo đúng như thật.
7. **Sinh lại file mẫu** bằng `python3 -I scripts/chuyen-doi/chay_tat_ca.py`:
   - so từng ô với bản đã commit;
   - file chỉ khác dấu thời gian thì trả về bản cũ;
   - các bộ không đổi phải giống hệt.
8. **Mã Apps Script hai lớp:**
   - `gas/thuan`: lớp thuần, có test Node;
   - `gas/ketnoi`: gắn Sheets/Drive.

   Ưu tiên sửa trên nền mã có sẵn, không viết lại toàn bộ.
9. **Phân công đơn vị:** trước khi đề xuất đơn vị chủ trì hoặc phối hợp, luôn tra skill `phan-cong-don-vi-ubnd-xa-phuoc-hai`. Ba ranh giới hay sai:
   - an toàn thông tin → Văn phòng;
   - an ninh mạng → Công an xã;
   - số hóa hồ sơ thủ tục hành chính → Trung tâm Phục vụ hành chính công.
10. **Báo cáo trung thực:** mỗi quyết định đưa ra thay Mr. Nobody phải được báo lại kèm "nếu sai thì sao". Chủ động đề xuất cải tiến khi thấy cơ hội.

## Bàn giao giữa các phiên
- Khi người dùng yêu cầu "lập bàn giao": thực hiện đúng lệnh ở mục 4.2 của docs/ban-giao/HUONG_DAN_BAN_GIAO.md.
- Khi người dùng yêu cầu "lập bàn giao gấp": thực hiện đúng lệnh ở mục 5 của file đó.
- Khi người dùng yêu cầu "tiếp nhận bàn giao": thực hiện đúng lệnh ở mục 4.7 của file đó; không sửa file nào trước khi người dùng xác nhận.

## Compact Instructions
Khi nén ngữ cảnh, bắt buộc giữ lại:
- Việc đang dở: file, hàm, đã sửa đến đâu, bước tiếp theo
- Mã commit gần nhất và phiên bản đang chạy chính thức
- Các quyết định đã chốt kèm lý do
- Vùng nguy hiểm và các thao tác phải hỏi người dùng
- Lỗi đang mở và cách tái hiện
Có thể bỏ: kết quả lệnh dài, nội dung file đã đọc, các lần thử thất bại (chỉ giữ một dòng kết luận).
