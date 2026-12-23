# BÀN GIAO PHIÊN LÀM VIỆC – [Tên dự án] – Lần [N]

> **HD:** Mẫu bàn giao giữa các phiên Claude Code cho dự án xây dựng phần mềm, lập khi ngữ cảnh sắp đầy để chuyển sang phiên mới. Mẫu phiên bản 1.0 (12/12/2026). Quy trình sử dụng: xem `docs/ban-giao/HUONG_DAN_BAN_GIAO.md`.
>
> **Quy tắc điền:**
> 1. Mỗi dự án chỉ có MỘT file `BAN_GIAO.md` hiện hành, đặt ở thư mục gốc. Bản cũ xem lại qua lịch sử Git.
> 2. Thông tin về Git, phiên bản, ID, kết quả kiểm thử phải lấy từ lệnh hoặc file thật; không ghi theo trí nhớ.
> 3. Gắn nhãn cho mọi dòng có số liệu, phiên bản, ID, quyết định, nguyên nhân lỗi:
>    - **[Đã kiểm]**: đã đối chiếu với nguồn gốc (lệnh, file, hệ thống) trong lúc lập file;
>    - **[Cần xác minh]**: theo trí nhớ của phiên, chưa đối chiếu;
>    - **[Giả định]**: suy luận, chưa có xác nhận.
> 4. Mục không áp dụng ghi "Không có"; không xóa mục.
> 5. Tuyệt đối không ghi mật khẩu, token, khóa API, chuỗi kết nối, dữ liệu cá nhân thật. Chỉ ghi TÊN biến và NƠI lưu.
> 6. Nội dung dài (kiến trúc, cấu trúc dữ liệu chi tiết) để ở tài liệu ổn định (mục 17); ở đây chỉ tóm tắt và dẫn chiếu.
> 7. ★ = bắt buộc, kể cả khi bàn giao gấp; ☆ = điền khi có thông tin hoặc khi đủ thời gian.
> 8. Độ dài khuyến nghị: Phần A dưới 120 dòng; cả file dưới 400 dòng.
> 9. Điền xong, xóa toàn bộ các khối hướng dẫn bắt đầu bằng "**HD:**" (cả khối, kể cả khối này). Giữ lại khối "PHIÊN MỚI ĐỌC TRƯỚC" và Phụ lục.

| Thông tin | Nội dung |
|---|---|
| Dự án | [Tên dự án] – thư mục: `[đường dẫn thư mục gốc]` |
| Lần bàn giao | [N] – lập lúc [hh:mm, dd/mm/yyyy] |
| Loại bàn giao | [Đầy đủ / Rút gọn (chỉ các mục ★)] |
| Phiên nguồn | [tên phiên do người dùng đặt] – mở lại để tra cứu: `claude --resume [tên phiên]` |
| Mức ngữ cảnh khi lập | [người dùng cung cấp theo `/context`, ví dụ 82%] |
| Thay đổi so với lần trước | [1–3 dòng, hoặc "Lần đầu"] |
| Tình trạng duyệt | [Chưa duyệt / Đã duyệt lúc hh:mm, dd/mm/yyyy] |

> **PHIÊN MỚI ĐỌC TRƯỚC:**
> 1. Đọc hết Phần A (mục 0–5) trước khi làm bất cứ việc gì.
> 2. Chạy các lệnh ở mục 3.3, đối chiếu với mục 3; báo ngay nếu có chỗ lệch.
> 3. Dòng gắn **[Cần xác minh]** hoặc **[Giả định]** là chưa chắc chắn: kiểm tra nguồn gốc trước khi dựa vào.
> 4. Tuân thủ tuyệt đối mục 1 (Vùng nguy hiểm).
> 5. Tóm tắt lại cho người dùng và CHỜ XÁC NHẬN; chưa sửa file nào.

---

# PHẦN A – ĐỌC NGAY

## 0. Tóm tắt nhanh ★

> **HD:** Tối đa 6 dòng. Người đọc chỉ đọc mục này cũng phải biết việc đầu tiên cần làm.

- **Đang làm:** [giai đoạn, chức năng đang xây dựng]
- **Dừng ở:** [file – hàm – bước cụ thể]
- **Tình trạng mã nguồn:** [Chạy được / Chạy được một phần / Chưa chạy được – lý do]
- **Bản đang chạy chính thức:** [phiên bản] – commit `[mã]` – [nhãn]
- **Việc đầu tiên cần làm:** [một việc cụ thể]
- **Cảnh báo quan trọng nhất:** [một dòng]

## 1. Vùng nguy hiểm và thao tác phải xin phép ★

> **HD:** Danh sách lâu dài để trong `CLAUDE.md`; ở đây ghi lại các mục đặc biệt nhạy cảm trong giai đoạn này, kể cả mục đã có trong `CLAUDE.md`.

**Tuyệt đối không làm:**

| Đối tượng | Không được làm gì | Lý do |
|---|---|---|
| [ví dụ: bảng tính dữ liệu thật] | [chạy hàm xóa hoặc khởi tạo lại dữ liệu] | [mất dữ liệu đang sử dụng] |

**Phải hỏi người dùng trước khi làm:**

- [ví dụ: triển khai bản chính thức; thay đổi cấu trúc dữ liệu; xóa file; gửi email, thông báo đến người dùng thật; cài thêm thư viện]

## 2. Trạng thái công việc và bước tiếp theo ★

### 2.1. Tiến độ theo hạng mục

| Hạng mục, chức năng | Trạng thái | Ghi chú |
|---|---|---|
| | Xong / Đang làm / Chưa bắt đầu / Tạm dừng | |

### 2.2. Đã hoàn thành trong phiên này

- [Việc] – commit `[mã]` – [nhãn]

### 2.3. Việc đang dở

> **HD:** Đây là mục khó khôi phục nhất nếu bị mất. Ghi đủ để người khác làm tiếp mà không phải đoán.

- **File – hàm:**
- **Đã làm được:**
- **Còn thiếu:**
- **Giả thuyết hoặc hướng đang thử:**
- **Đang bị chặn bởi:** [Không có / vấn đề ở mục 13]

### 2.4. Bước tiếp theo

| TT | Việc | Đầu vào | Kết quả mong đợi | Cách kiểm tra đã xong |
|---|---|---|---|---|
| 1 | | | | |

## 3. Trạng thái mã nguồn (Git) ★

### 3.1. Thông tin kho mã

| Thông tin | Giá trị | Nhãn |
|---|---|---|
| Nhánh hiện tại | | |
| Commit mã nguồn được bàn giao | `[mã]` – [mô tả] – [thời gian] | |
| Kho từ xa (remote) | [địa chỉ / Không có] – đã đẩy lên: [Rồi / Chưa] | |
| Thay đổi chưa commit | [Không có / liệt kê] | |
| Thay đổi cất tạm (stash) | [Không có / liệt kê] | |
| Bản chuẩn của mã | [Trên máy / Trên máy chủ, ví dụ trình soạn Apps Script] | |

### 3.2. Các nhánh đang mở ☆

| Nhánh | Mục đích | Trạng thái | Ghi chú |
|---|---|---|---|
| | | | |

### 3.3. Lệnh đối chiếu cho phiên mới

```
git status
git branch
git log -3 --oneline
git stash list
```

> **HD:** Ghi kết quả mong đợi để phiên mới so sánh, ví dụ: "Không có thay đổi chưa commit; dòng trên cùng là commit bàn giao, dòng thứ hai là commit `[mã]` ở mục 3.1".

- **Kết quả mong đợi:**

## 4. Triển khai và môi trường đang chạy ★

### 4.1. Các môi trường

| Môi trường | Địa chỉ / ID | Phiên bản đang chạy | Ứng với commit | Cập nhật lần cuối | Nhãn |
|---|---|---|---|---|---|
| Chính thức (người dùng thật) | | | | | |
| Thử nghiệm | | | | | |

> **HD:** Với Apps Script: ghi Script ID, Deployment ID, số phiên bản triển khai. Đường dẫn kết thúc bằng `/dev` luôn chạy mã mới nhất; bản triển khai có số phiên bản giữ nguyên cho đến khi triển khai lại.

### 4.2. Cách triển khai và quay lại bản cũ

- **Cách triển khai:** [lệnh, thao tác, hoặc dẫn chiếu mục trong `CLAUDE.md`]
- **Cách quay lại bản trước:**
- **Sao lưu dữ liệu gần nhất:** [thời điểm – nơi lưu / Chưa có]

### 4.3. Tác vụ tự động đang chạy ☆

| Tên (trigger, lịch chạy) | Hàm, lệnh | Tần suất | Môi trường | Ghi chú |
|---|---|---|---|---|
| | | | | |

### 4.4. Tiến trình nền của phiên cũ

> **HD:** Máy chủ thử nghiệm, lệnh theo dõi... chạy nền trong phiên cũ sẽ không được khôi phục ở phiên mới.

- [Không có / tên tiến trình – đã dừng hay còn chạy]

## 5. Thứ tự đọc tài liệu ★

**Đọc trước, theo thứ tự:**

1. `CLAUDE.md` – quy tắc, lệnh, vùng nguy hiểm (thường đã tự nạp khi mở phiên)
2. [file] – lý do cần đọc
3. [file] – lý do cần đọc

**Không đọc toàn bộ, chỉ tra phần cần thiết:**

- [file lớn, nhật ký, dữ liệu mẫu] – lý do

---

# PHẦN B – BỐI CẢNH (đọc khi bắt đầu làm việc)

## 6. Mục tiêu, phạm vi, tiêu chí hoàn thành ★

- **Mục tiêu hệ thống:** [1–2 câu]
- **Mục tiêu giai đoạn hiện tại:**
- **Sản phẩm của giai đoạn:**
- **Tiêu chí hoàn thành (kiểm chứng được):**
  - [ ]
  - [ ]
- **Ngoài phạm vi (không làm trong giai đoạn này):**
- **Người dùng hệ thống:**
- **Căn cứ, yêu cầu nghiệp vụ:** [văn bản, yêu cầu – dẫn chiếu file]
- **Thời hạn, mốc:**
- **Người duyệt sản phẩm:**

## 7. Kiến trúc và dữ liệu ☆

> **HD:** Chỉ tóm tắt; chi tiết ở `ARCHITECTURE.md` và `DATA_SCHEMA.md`. Trọng tâm là những gì THAY ĐỔI trong phiên này.

### 7.1. Sơ đồ tóm tắt

```
[ví dụ: index.html → google.script.run → Code.gs → Google Sheets]
```

### 7.2. Cấu trúc thư mục chính

```
[chỉ các thư mục, file quan trọng]
```

### 7.3. Thay đổi kiến trúc trong phiên này

- [Không có / liệt kê] – đã cập nhật `ARCHITECTURE.md`: [Rồi / Chưa]

### 7.4. Thay đổi giao tiếp giữa các phần

> **HD:** Hàm, tham số, dữ liệu trả về mà phần khác đang gọi. Ghi rõ thay đổi nào sẽ làm hỏng phần gọi cũ nếu không sửa đồng bộ.

| Hàm, điểm gọi | Thay đổi | Phần bị ảnh hưởng | Đã sửa đồng bộ |
|---|---|---|---|
| | | | |

### 7.5. Thay đổi cấu trúc dữ liệu chưa hoàn tất

| Thay đổi | Đã áp dụng ở | Cách áp dụng | Cách hoàn tác |
|---|---|---|---|
| | Thử nghiệm / Chính thức / Chưa | | |

## 8. Quyết định đã chốt ★

> **HD:** Quyết định lâu dài, ảnh hưởng kiến trúc thì ghi thêm vào `ARCHITECTURE.md`.

| Mã | Quyết định | Lý do | Phương án đã cân nhắc | Người chốt, ngày | Nhãn |
|---|---|---|---|---|---|
| QĐ-01 | | | | | |

## 9. Cách đã thử và bị loại ☆

| Cách làm | Lý do loại | Có thể xem lại khi |
|---|---|---|
| | | |

## 10. Lỗi đang mở và bẫy đã gặp ★

### 10.1. Lỗi đang mở

| Mã | Hiện tượng | Cách tái hiện | Nguyên nhân | Mức độ | Nhãn |
|---|---|---|---|---|---|
| L-01 | | | [Đã biết / Nghi ngờ: ...] | Cao / Trung bình / Thấp | |

### 10.2. Bẫy đã gặp

| Hiện tượng | Nguyên nhân | Cách tránh |
|---|---|---|
| | | |

## 11. Kiểm thử ☆

- **Cách chạy kiểm thử tự động:** [lệnh / Chưa có]
- **Kết quả gần nhất:** [x/y đạt – thời điểm – commit `[mã]`] – [nhãn]
- **Phép thử đang lỗi:** [Không có / tên – nguyên nhân]
- **Dữ liệu thử:** [vị trí; không dùng dữ liệu thật]
- **Kiểm thử thủ công sau mỗi lần sửa:**
  - [ ] [luồng chính 1]
  - [ ] [luồng chính 2]

## 12. Nợ kỹ thuật và cách làm tạm ☆

| Vị trí (file – hàm) | Cách làm tạm | Lý do | Cách sửa đúng | Ưu tiên |
|---|---|---|---|---|
| | | | | |

## 13. Vấn đề chờ quyết định ☆

| Mã | Vấn đề | Các phương án | Đề xuất | Người quyết | Hạn | Ảnh hưởng nếu chậm |
|---|---|---|---|---|---|---|
| VĐ-01 | | | | | | |

---

# PHẦN C – THAM CHIẾU (tra khi cần)

## 14. Bảo mật, bí mật, dữ liệu cá nhân ☆

> **HD:** Chỉ ghi TÊN và NƠI LƯU; tuyệt đối không ghi giá trị. Quy tắc 5 ở khối hướng dẫn đầu file luôn áp dụng, kể cả khi bỏ qua mục này.

| Tên biến, khóa | Dùng để | Nơi lưu | Nhãn |
|---|---|---|---|
| [ví dụ: API_KEY_DICH_VU] | | [Script Properties / file `.env` không đưa lên Git] | |

- **Dữ liệu cá nhân hệ thống xử lý:** [loại dữ liệu – quy tắc xử lý / Không có]
- **Phân quyền truy cập:** [ai được dùng; ứng dụng chạy dưới quyền ai – với Apps Script: thiết lập "Execute as", "Who has access"]
- **Quyền ứng dụng yêu cầu:** [ví dụ: Sheets, Drive, Gmail]
- **File không được đưa lên Git:** [đã khai báo trong `.gitignore`: Rồi / Chưa]

## 15. Phụ thuộc và tích hợp ☆

| Thành phần | Loại (thư viện / API / dịch vụ) | Phiên bản | Dùng để | Giới hạn, lưu ý |
|---|---|---|---|---|
| | | | | |

## 16. Cấu hình Claude Code của dự án ☆

| Thành phần | Tình trạng |
|---|---|
| `CLAUDE.md` | Có mục "Compact Instructions": [Có / Chưa] – cập nhật trong phiên này: [Có / Không] |
| `.claude/settings.json` (quyền, hook) | |
| `.mcp.json`, kết nối MCP cần bật | |
| Skill dùng cho dự án | [tên skill – dùng ở bước nào] |
| Subagent riêng (`.claude/agents/`) | |
| Kế hoạch (plan mode) đang theo | [đường dẫn file / Không có] |
| Mô hình khuyến nghị cho bước tiếp theo | [Opus / Sonnet – lý do] |

## 17. Tài liệu ổn định

| File | Nội dung | Cập nhật trong phiên này |
|---|---|---|
| `CLAUDE.md` | Quy tắc, quy ước viết mã, lệnh, vùng nguy hiểm | [Có / Không] |
| `ARCHITECTURE.md` | Thành phần, luồng dữ liệu, giao tiếp, phân quyền, giới hạn nền tảng | [Có / Không / Chưa có file] |
| `DATA_SCHEMA.md` | Cấu trúc sheet, bảng, cột, khóa, ràng buộc | [Có / Không / Chưa có file] |
| `CHANGELOG.md` | Lịch sử phiên bản | [Có / Không / Chưa có file] |

## 18. Thuật ngữ, viết tắt ☆

| Viết tắt | Nghĩa |
|---|---|
| | |

## 19. Nhật ký bàn giao

> **HD:** Giữ 5 lần gần nhất; các lần cũ hơn gộp thành một dòng tóm tắt.

| Lần | Thời điểm | Phiên nguồn | Commit mã nguồn | Tóm tắt |
|---|---|---|---|---|
| | | | | |

---

## Phụ lục: Tự kiểm trước khi đóng phiên cũ

> **HD:** Claude ở phiên cũ tự đánh dấu; người dùng kiểm tra lại trước khi duyệt.

- [ ] Mã nguồn đã commit; mục 3 khớp với kết quả `git status`, `git log`
- [ ] Mục 0 có việc đầu tiên cụ thể; mục 1 đã rà
- [ ] Mục 2.3 đủ để làm tiếp mà không phải đoán
- [ ] Mọi dòng có số liệu, phiên bản, ID, quyết định đều có nhãn
- [ ] Không có mật khẩu, token, khóa API, dữ liệu cá nhân thật trong file
- [ ] Tài liệu ổn định đã cập nhật nếu có thay đổi (mục 17)
- [ ] Tiến trình nền đã dừng hoặc đã ghi rõ (mục 4.4)
- [ ] Mục không áp dụng đã ghi "Không có"
- [ ] Đã xóa các khối hướng dẫn "HD"
- [ ] Người dùng đã đọc và duyệt
