# HƯỚNG DẪN BÀN GIAO GIỮA CÁC PHIÊN CLAUDE CODE

Áp dụng cho dự án xây dựng phần mềm; dùng kèm mẫu `BAN_GIAO_MAU.md`. Phiên bản 1.0 – 12/12/2026.

## 1. Mục đích và nguyên tắc

Khi ngữ cảnh của phiên làm việc sắp đầy, lập file bàn giao rồi mở phiên mới để làm tiếp với ngữ cảnh trống, thay vì để hệ thống tự nén và tự quyết định điều gì được giữ lại.

| Nguyên tắc | Nội dung |
|---|---|
| Mang trạng thái, không mang lịch sử | Phiên mới cần biết đang ở đâu, đã chốt gì, làm gì tiếp; không cần biết từng bước đã đi qua |
| Hai lớp tài liệu | Lớp ổn định (`CLAUDE.md`, `ARCHITECTURE.md`, `DATA_SCHEMA.md`, `CHANGELOG.md`) nằm lâu dài trong dự án; `BAN_GIAO.md` chỉ ghi trạng thái và dẫn chiếu |
| Neo bằng Git | Mã commit là căn cứ khách quan để phiên mới đối chiếu, không dựa vào lời mô tả |
| Phân biệt mức tin cậy | Mọi số liệu, ID, quyết định gắn nhãn [Đã kiểm] / [Cần xác minh] / [Giả định] |
| Một nguồn duy nhất | Mỗi dự án một file `BAN_GIAO.md` hiện hành; từ lúc chuyển, phiên cũ chỉ dùng để tra cứu |
| Người dùng duyệt | File bàn giao chỉ có hiệu lực sau khi người dùng đọc và duyệt |

## 2. Cài đặt một lần cho mỗi dự án

### Bước 1. Đặt file vào thư mục dự án

```
[thư mục dự án]/
├── CLAUDE.md
├── ARCHITECTURE.md            (lập theo Phụ lục nếu chưa có)
├── DATA_SCHEMA.md             (lập theo Phụ lục nếu chưa có)
├── CHANGELOG.md               (lập theo Phụ lục nếu chưa có)
├── BAN_GIAO.md                (tạo ra ở lần bàn giao đầu tiên)
└── docs/
    └── ban-giao/
        ├── BAN_GIAO_MAU.md
        └── HUONG_DAN_BAN_GIAO.md
```

Lưu một bản gốc của mẫu và hướng dẫn trên Google Drive để sao chép cho các dự án khác.

### Bước 2. Bổ sung vào cuối `CLAUDE.md`

Dán nguyên văn đoạn sau, hoặc yêu cầu Claude dán giúp:

```markdown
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
```

Tác dụng của đoạn trên:

- Từ các phiên mở **sau khi** bổ sung, chỉ cần gõ "lập bàn giao", "lập bàn giao gấp" hoặc "tiếp nhận bàn giao" thay vì dán lệnh dài.
- Mục "Compact Instructions" là lớp bảo vệ dự phòng: nếu phiên tự nén trước khi kịp bàn giao, bản tóm tắt vẫn ưu tiên giữ các thông tin trên.

Lưu ý: `CLAUDE.md` được nạp khi bắt đầu phiên, nên phiên đang mở có thể chưa nhận đoạn vừa thêm. Với phiên đang mở, dán lệnh đầy đủ ở mục 4.2.

### Bước 3. Bảo đảm dự án dùng Git

Mở terminal tại thư mục dự án, chạy:

```
git status
```

- Nếu hiện danh sách file, hoặc dòng "nothing to commit": dự án đã dùng Git, bỏ qua bước này.
- Nếu báo "not a git repository": gửi Claude yêu cầu sau:

> Khởi tạo Git cho dự án này. Trước khi commit, tạo file .gitignore loại trừ các file chứa bí mật (.env, credentials.json và các file tương tự), cho tôi xem danh sách file sẽ được commit, chờ tôi đồng ý rồi mới commit lần đầu. Giải thích từng lệnh trước khi chạy.

Nếu đưa mã nguồn lên GitHub: để kho ở chế độ **Private**, vì file bàn giao chứa thông tin nội bộ.

### Bước 4. Lập tài liệu ổn định (nếu chưa có)

Việc này phải đọc nhiều mã nguồn, nên làm ở một phiên còn nhiều ngữ cảnh trống. Gửi Claude yêu cầu:

> Đọc mã nguồn dự án và lập ARCHITECTURE.md, DATA_SCHEMA.md, CHANGELOG.md theo khung ở Phụ lục của docs/ban-giao/HUONG_DAN_BAN_GIAO.md. Chỉ ghi điều kiểm chứng được từ mã nguồn; chỗ không chắc chắn ghi [Cần xác minh]. Không ghi giá trị bí mật.

## 3. Khi nào lập bàn giao

Xem mức ngữ cảnh bằng lệnh `/context`, hoặc bảng Context trong ứng dụng.

| Tình huống | Cách làm |
|---|---|
| Vừa xong một giai đoạn hoặc chức năng, việc tiếp theo tương đối độc lập | Thời điểm tốt nhất; bàn giao đầy đủ (mục 4) |
| Ngữ cảnh khoảng 70–80% | Hoàn thành bước nhỏ đang làm, rồi bàn giao đầy đủ |
| Claude bắt đầu quên quy tắc, lặp lại lỗi đã sửa | Bàn giao ngay, kể cả khi ngữ cảnh chưa cao |
| Còn dưới khoảng 100 nghìn token trước ngưỡng tự nén | Bàn giao gấp (mục 5) |
| Chuyển sang việc không liên quan | Không cần bàn giao; dùng `/clear` hoặc mở phiên mới |

Không nên chờ đến sát ngưỡng: bản thân việc lập bàn giao cũng tiêu tốn ngữ cảnh (chạy lệnh, đọc file, viết file).

## 4. Quy trình bàn giao đầy đủ (7 bước)

### 4.1. Bước 1 – Đặt tên phiên cũ

- **Trên terminal:** gõ trong phiên cũ (thay tên cho phù hợp):

  ```
  /rename ten-du-an-ban-giao-lan-N
  ```

- **Trên ứng dụng Claude (máy tính):** đổi tên phiên trong danh sách phiên.

Tên này được ghi vào file bàn giao để mở lại phiên cũ khi cần tra cứu.

### 4.2. Bước 2 – Yêu cầu phiên cũ lập bàn giao

Thay hai chỗ trong ngoặc vuông, rồi dán nguyên văn:

```
Lập bàn giao để chuyển sang phiên mới. Tên phiên này: [tên đã đặt ở Bước 1]. Mức ngữ cảnh hiện tại: [xem bằng /context].
Thực hiện theo thứ tự:
1. Dừng ở điểm ổn định. Nếu có tiến trình đang chạy nền (máy chủ thử nghiệm, lệnh theo dõi), liệt kê và hỏi tôi có dừng không.
2. Chạy git status. Nếu còn thay đổi chưa commit: liệt kê, rà để chắc chắn không có file chứa bí mật, đề xuất mô tả commit và CHỜ TÔI ĐỒNG Ý mới commit. Nếu mã đang dở, chưa chạy được thì mô tả commit bắt đầu bằng "WIP:".
3. Lấy thông tin thật bằng lệnh: git branch -a, git log -5 --oneline, git stash list. Nếu dự án dùng clasp thì liệt kê thêm các bản triển khai (deployment) bằng clasp. Không ghi thông tin Git, phiên bản, ID theo trí nhớ.
4. Đọc docs/ban-giao/BAN_GIAO_MAU.md và điền vào BAN_GIAO.md ở thư mục gốc. Nếu BAN_GIAO.md đã có: ghi đè, chuyển tóm tắt lần trước vào mục 19.
5. Tuân thủ các quy tắc trong khối hướng dẫn đầu mẫu: gắn nhãn; mục không áp dụng ghi "Không có"; không ghi mật khẩu, token, khóa API, dữ liệu cá nhân thật.
6. Nếu trong phiên này kiến trúc, cấu trúc dữ liệu, quy tắc hoặc phiên bản có thay đổi: cập nhật ARCHITECTURE.md, DATA_SCHEMA.md, CLAUDE.md, CHANGELOG.md tương ứng. File nào chưa có thì ghi "Chưa có file" ở mục 17, không lập mới lúc này.
7. Tự đánh dấu danh sách ở Phụ lục của BAN_GIAO.md, rồi xóa các khối hướng dẫn "HD".
8. Báo cáo cho tôi: các dòng [Cần xác minh] và [Giả định]; các mục ghi "Không có" vì thiếu thông tin; các tài liệu đã cập nhật. CHƯA commit file bàn giao.
```

### 4.3. Bước 3 – Người dùng duyệt file bàn giao

| Kiểm tra | Cách làm |
|---|---|
| Phần A (mục 0–5) | Đọc kỹ; mục 0 phải nêu được việc đầu tiên cụ thể |
| Dòng [Cần xác minh], [Giả định] | Yêu cầu phiên cũ đối chiếu lại với file gốc, hoặc tự kiểm tra; kiểm xong thì đổi nhãn |
| Thông tin bí mật | Mở file, tìm (Ctrl+F) các từ: password, mật khẩu, token, key, secret; không được có giá trị thật |
| Mục 2.3 (việc đang dở) | Tự hỏi: người khác đọc mục này có làm tiếp được không? |
| Các mục ghi "Không có" | Xác nhận đúng là không có, không phải do bỏ sót |

Duyệt xong, ghi "Đã duyệt lúc ..." ở dòng Tình trạng duyệt đầu file (hoặc yêu cầu Claude ghi).

### 4.4. Bước 4 – Commit file bàn giao

**Cách 1 (khuyến nghị):** yêu cầu phiên cũ:

> Commit BAN_GIAO.md và các tài liệu vừa cập nhật với mô tả "Ban giao lan [N]", rồi chạy git log -2 --oneline.

**Cách 2:** tự chạy trong terminal, tại thư mục dự án:

```
git status
git add -A
git commit -m "Ban giao lan N"
git log -2 --oneline
```

| Lệnh | Tác dụng |
|---|---|
| `git status` | Liệt kê file thay đổi. Chỉ nên thấy các file tài liệu (`BAN_GIAO.md`, `CLAUDE.md`...); nếu thấy file mã nguồn hoặc file lạ thì dừng lại, hỏi Claude |
| `git add -A` | Đưa các thay đổi vào danh sách chờ lưu |
| `git commit -m "..."` | Lưu thành một mốc, kèm mô tả |
| `git log -2 --oneline` | Hiện hai mốc gần nhất: dòng trên là commit bàn giao vừa tạo; dòng dưới phải trùng mã commit ghi ở mục 3.1 của file bàn giao |

Nếu có kho từ xa, chạy thêm `git push`. Phiên chạy trên đám mây: **bắt buộc** đẩy lên kho từ xa hoặc tải file về trước khi đóng phiên.

### 4.5. Bước 5 – Đóng phiên cũ

- **Trên terminal:** gõ `/exit`. Trên ứng dụng: đóng phiên hoặc chuyển sang phiên mới.
- **Tùy chọn (trên terminal):** trước khi đóng, gõ `/export ten-file.txt` để lưu toàn văn hội thoại làm tư liệu lâu dài. Không đưa file này vào phiên mới.

Lưu ý: phiên cũ được lưu trên máy, mặc định khoảng 30 ngày (thiết lập `cleanupPeriodDays`). Mở lại một phiên dài để tra cứu sẽ tốn hạn mức sử dụng tương ứng với độ dài phiên, nên chỉ mở khi thật cần. File bàn giao và lịch sử Git mới là hồ sơ lâu dài.

### 4.6. Bước 6 – Mở phiên mới trong cùng thư mục

- **Trên terminal:**

  ```
  cd [đường dẫn thư mục dự án]
  claude -n ten-du-an-lan-N-cong-1
  ```

  Tham số `-n` đặt tên cho phiên mới ngay khi mở.

- **Trên ứng dụng Claude (máy tính):** tạo phiên Claude Code mới, chọn đúng thư mục dự án.
- Chọn mô hình theo mục 16 của file bàn giao bằng lệnh `/model`.
- Gõ `/context` để kiểm tra: ngữ cảnh ban đầu phải ở mức thấp.

### 4.7. Bước 7 – Phiên mới tiếp nhận bàn giao

Dán nguyên văn:

```
Đây là phiên tiếp nối theo BAN_GIAO.md. Thực hiện theo thứ tự, CHƯA sửa file nào:
1. Đọc Phần A của BAN_GIAO.md (mục 0–5).
2. Chạy các lệnh ở mục 3.3, đối chiếu với mục 3; báo mọi chỗ lệch.
3. Đọc tài liệu theo đúng thứ tự ở mục 5; với các file thuộc danh sách "chỉ tra phần cần thiết", không đọc toàn bộ.
4. Đọc Phần B. Phần C chỉ tra khi cần.
5. Tóm tắt cho tôi: mục tiêu giai đoạn; việc đang dở và bước tiếp theo; vùng nguy hiểm; các dòng [Cần xác minh], [Giả định] và cách kiểm tra từng dòng.
6. Nêu câu hỏi về điểm chưa rõ, rồi chờ tôi xác nhận.
```

Sau đó hỏi 2–3 câu mà người dùng biết chắc đáp án. Câu hỏi và đáp án **không ghi vào file bàn giao**. Ví dụ:

- Bản nào đang chạy chính thức, ứng với commit nào?
- Vì sao không dùng [một cách đã bị loại]?
- Hàm hoặc dữ liệu nào tuyệt đối không được động vào?

| Kết quả | Xử lý |
|---|---|
| Trả lời đúng | Xác nhận cho làm tiếp; việc đầu tiên là kiểm tra các dòng [Cần xác minh] |
| Trả lời sai hoặc thiếu | Cung cấp thông tin đúng, yêu cầu phiên mới bổ sung vào `BAN_GIAO.md` và commit; ghi nhận chỗ thiếu để cải tiến mẫu (mục 6) |

## 5. Bàn giao gấp

Dùng khi còn dưới khoảng 100 nghìn token trước ngưỡng tự nén. Vẫn đặt tên phiên trước (Bước 1), rồi dán nguyên văn:

```
Lập bàn giao GẤP theo docs/ban-giao/BAN_GIAO_MAU.md. Tên phiên này: [tên đã đặt].
1. Chạy git status; cho tôi xem danh sách file thay đổi, xác nhận không có file chứa bí mật, chờ tôi đồng ý rồi commit (mô tả bắt đầu bằng "WIP:" nếu mã đang dở).
2. Chỉ điền các mục ★, theo thứ tự ưu tiên: mục 2.3 (việc đang dở), mục 10 (lỗi đang mở), mục 0, mục 1, mục 3, rồi các mục ★ còn lại.
3. Ghi "Loại bàn giao: Rút gọn". Không cập nhật tài liệu ổn định.
4. Báo cáo cho tôi các dòng [Cần xác minh].
```

Mục 2.3 và mục 10 được ưu tiên vì đây là hai mục khó khôi phục nhất sau khi phiên cũ bị nén; các mục khác có thể dựng lại ở phiên mới từ mã nguồn và Git.

Ở phiên mới sau một lần bàn giao gấp: việc đầu tiên là bổ sung các mục ☆ từ mã nguồn và Git, rồi mới làm tiếp công việc.

## 6. Lưu ý

| Tình huống | Cách xử lý |
|---|---|
| Phiên cũ đã tự nén trước khi kịp bàn giao | Vẫn lập bàn giao; gắn [Cần xác minh] cho mọi chi tiết xảy ra trước lúc nén; dựa nhiều hơn vào Git và mã nguồn |
| Hai phiên cùng sửa một dự án | Không làm. Từ lúc chuyển, phiên cũ chỉ để tra cứu |
| Phiên chạy trên đám mây | Đẩy lên kho từ xa hoặc tải file về trước khi đóng phiên |
| Mã Apps Script được sửa trực tiếp trên trình soạn web | Ghi rõ bản chuẩn ở mục 3.1 của file bàn giao; trước khi sửa tiếp, nhờ Claude hướng dẫn đồng bộ hai bên |
| Nhiều dự án song song | Mỗi dự án một `BAN_GIAO.md` trong thư mục của dự án đó |
| Cải tiến mẫu | Mỗi lần phiên mới trả lời sai ở Bước 7 hoặc thiếu thông tin: ghi lại nguyên nhân, bổ sung mẫu, tăng số phiên bản mẫu |

## Phụ lục: Khung tài liệu ổn định

### `CLAUDE.md`

1. Giới thiệu dự án (2–3 dòng)
2. Công nghệ sử dụng, cấu trúc thư mục
3. Lệnh: cài đặt, chạy, kiểm thử, triển khai
4. Quy ước viết mã (ví dụ: sửa trên nền mã có sẵn, không viết lại toàn bộ; quy ước đặt tên)
5. Vùng nguy hiểm và các thao tác phải hỏi người dùng
6. Bàn giao giữa các phiên (đoạn ở mục 2, Bước 2)
7. Compact Instructions (đoạn ở mục 2, Bước 2)

### `ARCHITECTURE.md`

1. Tổng quan, sơ đồ thành phần
2. Luồng dữ liệu chính
3. Giao tiếp giữa các phần: hàm, tham số, dữ liệu trả về
4. Phân quyền, bảo mật (chỉ ghi tên và nơi lưu bí mật)
5. Phụ thuộc, tích hợp với hệ thống khác
6. Giới hạn nền tảng (ví dụ: mỗi lần chạy Apps Script tối đa 6 phút)
7. Các quyết định kiến trúc quan trọng: mã, nội dung, lý do, ngày

### `DATA_SCHEMA.md`

1. Danh sách sheet, bảng và mục đích
2. Từng sheet, bảng: dòng tiêu đề; từng cột (tên, kiểu dữ liệu, bắt buộc hay không, ví dụ); khóa
3. Quan hệ giữa các sheet, bảng
4. Quy tắc kiểm tra dữ liệu
5. Lịch sử thay đổi cấu trúc

### `CHANGELOG.md`

Mỗi phiên bản một mục: số phiên bản – ngày – Thêm mới / Thay đổi / Sửa lỗi – commit tương ứng.
