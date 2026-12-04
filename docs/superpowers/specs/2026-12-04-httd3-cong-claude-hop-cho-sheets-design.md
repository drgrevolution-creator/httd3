# HTTD 3.0 — Đề xuất điều chỉnh mục 8.6 "Cổng Claude": Hộp chờ trên Google Sheets

Phiên bản 0.3 · 04/12/2026 · **Mr. Nobody đã duyệt hướng và chốt 4 điểm ở mục 8 (04/12/2026).** Bản 0.3 bổ sung kết quả soát với mã thật (mục 9) và bốn điều Mr. Nobody duyệt cùng ngày: thêm hai cột cho `NhiemVu`, chặn chữ thành công thức, chống trùng `maNgoai` chỉ trong nhiệm vụ do Claude tạo, sheet `DanhMuc` trong file hộp chờ (mục 8, dòng 6–9). Bước tiếp theo: kế hoạch đợt 2d.

Tài liệu này không thay thế thiết kế tổng thể. Nó đề xuất đổi **đường truyền** của Đường A (mục 8.6), giữ nguyên hợp đồng dữ liệu, trạng thái "chờ xác nhận", bảng `HopThuClaude` và bộ kiểm tra L1–L12/N1–N7 của giai đoạn 2a.

## 1. Bối cảnh

- Thiết kế tổng thể (14/11/2026, mục 4.2) chọn **Hộp thư Drive** làm đường ghi chính vì lúc đó: "Kết nối Google Drive của Claude tạo được file mới trên Drive nhưng không ghi ô vào Sheets đang có."
- **Điều kiện này đã thay đổi:** từ 12/2026 Claude có kết nối Google Sheets đọc, ghi ô trực tiếp. Skill `xu-ly-van-ban-qlvb-hang-ngay` đang ghi hằng ngày vào Sổ theo dõi văn bản đến bằng kết nối này.
- Nhu cầu mới (Mr. Nobody duyệt 04/12/2026, "phương án A"): nhiệm vụ phát sinh tách từ văn bản đến trên QLVB phải vào được HTTD 3.0 sớm, không đợi giai đoạn 4.
- Lịch Claude chạy định kỳ trên đám mây (nhắc việc Thứ Hai, báo cáo Thứ Sáu) đọc được Sheets, nên chiều đọc cũng nên đi qua Sheets.

## 2. Mục tiêu

1. Claude ghi nhiệm vụ phát sinh vào HTTD 3.0 từ mọi phiên (chat, lịch định kỳ, Claude Code) mà không cần khóa API, không cần gọi `script.google.com`.
2. Claude **không bao giờ** ghi thẳng vào `HTTD3_DuLieu`. Mọi bản ghi đi qua lớp kiểm tra của hệ thống và ở trạng thái `cho_xac_nhan`.
3. Claude đọc lại được kết quả (mã đã cấp, lỗi, cảnh báo) ngay trên cùng hộp chờ.
4. Dùng lại tối đa mã 2a: bộ kiểm tra thuần, quy tắc nhận tên đơn vị, cách tìm văn bản giao theo số ký hiệu + năm.

## 3. Các phương án đã xét

| Phương án | Cách làm | Đánh giá | Đề xuất |
|---|---|---|---|
| A. Hộp thư Drive (thiết kế cũ) | Claude tạo file JSON trong `HTTD3/HopThuClaude/ChoNhap`; lịch 5 phút đọc file | Chạy được, nhưng thêm bước file, thư mục, file kết quả; Claude phải tìm và đọc file kết quả | Giữ làm dự phòng |
| **A'. Hộp chờ trên Sheets** | Claude nối một dòng (một hợp đồng JSON) vào file `HTTD3_HopThuClaude`; lịch Apps Script xử lý, ghi kết quả vào chính dòng đó | Ít bước nhất; đọc kết quả bằng một lệnh; lịch định kỳ trên mây dùng được | **Đề xuất làm đường chính** |
| B. Gọi thẳng API (`doPost` + khóa) | Như thiết kế cũ | Phiên trên mây bị chặn `script.google.com` | Giữ tùy chọn |
| C. Dán tay | Màn "Nhập từ Claude" | Dự phòng khi các đường khác lỗi | Giữ |
| Ghi thẳng bảng `NhiemVu` | Claude ghi vào `HTTD3_DuLieu` | Bỏ qua kiểm tra, bộ đếm mã, nhật ký; rủi ro hỏng dữ liệu | **Loại** |

## 4. Thiết kế

### 4.1. File hộp chờ

- File Sheets riêng **`HTTD3_HopThuClaude`** trong thư mục `HTTD3`, **tách khỏi ba file dữ liệu**. Claude chỉ được dặn ghi vào file này; lỗi ghi của Claude (nếu có) không chạm dữ liệu chính.
- ID lưu ở Script Properties khóa `ID_HTTD3_HopThuClaude` (theo cách `ThietLap` đang làm). **Không ghi ID vào kho công khai.**
- `ThietLap.thietLapLanDau` tạo file nếu chưa có và ghi ID vào báo cáo thiết lập để Mr. Nobody gửi cho Claude một lần.
- **Không** đưa file này vào sao lưu đêm (Mr. Nobody chốt 04/12/2026). Lý do: kết quả nhập đã nằm trong `HTTD3_DuLieu` (có sao lưu) và nhật ký `HopThuClaude`; phiếu chưa nhập có thể lập lại từ Sổ theo dõi QLVB.
- File có hai sheet: `HopCho` (4.2) và `DanhMuc` (4.7). Cả hai theo quy ước chung: dòng 1 là mã cột, dòng 2 là tên cột tiếng Việt, dữ liệu từ dòng 3.
- File **không** nằm trong danh sách ba file dữ liệu của sơ đồ (`SoDo.FILE`), nên sao lưu đêm, kiểm tra toàn vẹn và màn Danh mục không đụng tới.

### 4.2. Sheet `HopCho` (Claude ghi 5 cột đầu, hệ thống ghi phần còn lại)

| Cột | Ai ghi | Nội dung |
|---|---|---|
| `maPhieu` | Claude | `CL-yyyyMMdd-HHmmss-xx`, duy nhất; khóa chống nhập trùng |
| `thoiDiemGhi` | Claude | `yyyy-mm-dd HH:mm` (giờ Việt Nam) |
| `nguonPhieu` | Claude | `QLVB` (skill quét văn bản đến) · `CHUOI_VB` (chuỗi xử lý văn bản 4 giai đoạn) · `CHAT` (Mr. Nobody nhờ trong hội thoại) |
| `hopDongJson` | Claude | Một hợp đồng JSON (4.3), chuỗi bắt đầu bằng `{` nên Sheets giữ nguyên là chữ |
| `trangThai` | Claude ghi `CHO_NHAP`; hệ thống đổi | `CHO_NHAP` → `DA_NHAP` / `CANH_BAO` / `LOI` |
| `thoiDiemXuLy` | Hệ thống | Thời điểm xử lý |
| `maDaCap` | Hệ thống | Danh sách mã `NV-…` đã cấp, dạng JSON |
| `loiCanhBao` | Hệ thống | Lỗi, nhắc theo từng nhiệm vụ (mã ở 9.3) |

Định dạng hai cột kết quả (bản 0.3), để Claude đọc bằng máy:
- `maDaCap`: JSON `[{"viTri": 1, "maNgoai": "NV-20261203-01", "maNhiemVu": "NV-2026-0123"}]`. Nhiệm vụ không tạo vì trùng `maNgoai` ghi `"maNhiemVu"` là mã đã có, kèm `"daCo": true`.
- `loiCanhBao`: JSON `[{"viTri": 1, "maNgoai": "…", "ma": "L3", "khoa": "coQuanChuTri", "thongBao": "…"}]`. `viTri` là thứ tự nhiệm vụ trong phiếu (từ 1); `viTri: 0` là lỗi của cả phiếu hoặc của văn bản nguồn.
- Mỗi `maPhieu` chỉ dùng một lần, kể cả phiếu bị `LOI`. Phiếu sửa lại ghi thành dòng mới, mã mới.

### 4.3. Hợp đồng JSON phiên bản 2 (mở rộng hợp đồng mục 8.6)

```json
{
  "phienBanHopDong": 2,
  "nguoiTao": "claude",
  "nguon": {
    "soKyHieu": "1234/SNV-CCHC", "ngayBanHanh": "2026-12-03",
    "coQuanBanHanh": "Sở Nội vụ", "trichYeu": "…", "loaiVanBan": "Công văn",
    "maQLVB": "0000000", "linkFile": ""
  },
  "nhiemVu": [{
    "maNgoai": "NV-20261203-01",
    "tenNhiemVu": "…", "noiDung": "…",
    "nguon": "THUONG_XUYEN", "loaiNguonPhatSinh": "van_ban",
    "linhVucThucHien": "<mã hoặc tên trong DM_LinhVuc>",
    "coQuanChuTri": "<mã DVxx hoặc tên viết tắt trong DM_DonVi>",
    "coQuanPhoiHop": ["…"],
    "sanPhamDauRa": "…", "loaiSanPham": "bao_cao",
    "thoiHanThucHien": "2026-12-25", "mucDoUuTien": "Thường",
    "maChiSo": [], "lienKetNhiemVu": "",
    "yeuCauDauVao": [{ "maDonVi": "…", "noiDung": "…", "hanCungCap": "2026-12-20" }],
    "ghiChuClaude": "Hạn 1.7.1: …; căn cứ phân công: …"
  }]
}
```

Thay đổi so với mục 8.6: thêm `nguon.maQLVB`, `nguon.loaiVanBan`; thêm `maNgoai` (mã trên Sổ theo dõi QLVB, ghi vào cột `maLienKet`), `nguon`, `loaiNguonPhatSinh`, `sanPhamDauRa`, `ghiChuClaude`. Ngày luôn ở dạng `yyyy-mm-dd`.

### 4.4. Luồng xử lý

```
Claude (mọi phiên) ──append 1 dòng──► HTTD3_HopThuClaude / HopCho (CHO_NHAP)
                                            │ lịch Apps Script 5 phút (khóa LockService)
                                            ▼
        lớp thuần: đọc JSON → ánh xạ → bộ kiểm tra 2a (bỏ L3, L9 như việc phát sinh)
                                            │ có lỗi: không ghi gì, trangThai = LOI
                                            ▼
        lớp kết nối: tìm/tạo văn bản giao (số ký hiệu + năm) → ghi NhiemVu, YeuCauDauVao
        (nhapTu = claude, trangThaiXacNhan = cho_xac_nhan, maLienKet = maNgoai)
                                            ▼
        ghi kết quả vào dòng HopCho + một dòng nhật ký HopThuClaude (maFile = maPhieu)
                                            ▼
Mr. Nobody: màn Nhiệm vụ / Việc của tôi → ô "Chờ xác nhận" → Xác nhận / Bỏ
```

- **Chống trùng:** trước khi xử lý, bỏ qua `maPhieu` đã có trong bảng `HopThuClaude`; trong một phiếu, `maNgoai` đã có ở `maLienKet` của nhiệm vụ đang theo dõi thì báo nhắc, không tạo mới.
  - (0.3) Chỉ so `maNgoai` với nhiệm vụ do Claude tạo (`nhapTu = claude`), vì `maLienKet` còn nhận giá trị chuyển từ HTTD 2.0, có thể mang nghĩa khác.
  - (0.3) Nhiệm vụ lưu `maPhieuClaude`. Lịch chạy dở (đã ghi nhiệm vụ, chưa kịp ghi kết quả) thì lần sau thấy phiếu đã có nhiệm vụ: không ghi lại, chỉ ghi kết quả còn thiếu.
- **Nguyên tắc cũ giữ nguyên:** nhiệm vụ do Claude tạo luôn `cho_xac_nhan`. Có thêm nút **"Xác nhận tất cả phiếu này"** (Mr. Nobody chốt 04/12/2026) để không phải bấm từng nhiệm vụ.
- **Giới hạn ô:** một ô Sheets chứa tối đa 50.000 ký tự; phiếu dài hơn thì Claude chia thành nhiều phiếu.

### 4.5. Chiều đọc (thay file `tomtat_hom_nay.json`)

- Lịch 06:00 ghi sheet `TomTat` trong cùng file hộp chờ: việc quá hạn, đến hạn trong tuần, chờ xác nhận, yêu cầu đầu vào chưa nhận, theo từng chuyên viên.
- Lịch Claude "Nhắc việc đầu tuần" và "Báo cáo tuần và tồn đọng" sẽ đọc sheet này thay cho Sổ theo dõi QLVB khi HTTD 3.0 chạy chính thức.

### 4.6. Phía Claude

- Skill `xu-ly-van-ban-qlvb-hang-ngay`, Bước 7: sau khi Mr. Nobody duyệt, ngoài dòng `NHIEM_VU` của Sổ, Claude nối phiếu vào `HopCho`; lần quét sau đọc `trangThai`, `maDaCap` rồi đánh dấu cột R "Đã chuyển HTTD 3.0" = TRUE trên Sổ.
- Skill mới `ghi-nhiem-vu-httd3` (sản phẩm bàn giao đã nêu ở mục 8.6): cách lập hợp đồng v2, đọc `DM_DonVi`, `DM_LinhVuc` từ `HTTD3_DanhMuc` để ghi đúng mã, cách đọc kết quả.
- Đối chiếu tên đơn vị: ma trận phân công (skill `phan-cong-don-vi-ubnd-xa-phuoc-hai`) dùng tên đầy đủ, HTTD 3.0 dùng mã `DVxx`/tên viết tắt. Claude đọc sheet `DanhMuc` của file hộp chờ (4.7) trước mỗi lần lập phiếu, không đoán mã.

### 4.7. Sheet `DanhMuc` trong file hộp chờ (bổ sung 0.3, Mr. Nobody duyệt 04/12/2026)

- Hệ thống chép sang file hộp chờ những gì Claude cần để lập phiếu đúng mã, để skill của Claude **chỉ cần biết một file ID** và không phải mở `HTTD3_DanhMuc`.
- Cột: `loai`, `ma`, `ten`, `tenDayDu`, `nhom`, `dangHoatDong`, `capNhatLuc`.
- `loai` gồm: `DON_VI` (mã `DVxx`, `THxx`, `APxx`; `ten` là tên viết tắt), `LINH_VUC`, `MUC_DO_UU_TIEN`, `LOAI_SAN_PHAM`, `LOAI_NGUON_PHAT_SINH`, `CHUONG_TRINH`.
- Chép lại khi: chạy thiết lập; lần chạy lịch đầu tiên mỗi ngày; sau khi quản trị thêm hoặc sửa đơn vị, lĩnh vực, chương trình (lần chạy lịch kế tiếp).
- Danh mục chép là để tham khảo. Kiểm tra chính thức vẫn theo danh mục đang chạy trong `HTTD3_DanhMuc` lúc xử lý phiếu.

## 5. Phạm vi: đợt **2d**, hoàn thành trước khi kiểm thử 15/12/2026 (Mr. Nobody chốt 04/12/2026)

| Việc | Lớp |
|---|---|
| Hàm thuần `HopChoThuan`: đọc hợp đồng, kiểm tra phiên bản, ánh xạ sang dòng nhiệm vụ, gọi bộ kiểm tra 2a, dựng kết quả | `gas/thuan` + test Node |
| `HopChoGas`: tạo file/sheet, lịch 5 phút, đọc `CHO_NHAP`, ghi `NhiemVu`/`YeuCauDauVao`, ghi kết quả, nhật ký | `gas/ketnoi` |
| Ô "Chờ xác nhận" ở Việc của tôi (đã chừa chỗ), nút Xác nhận / Bỏ / Xác nhận tất cả phiếu | `web/js` + test Playwright |
| `ThietLap`: tạo `HTTD3_HopThuClaude`, khóa `ID_HTTD3_HopThuClaude`, cài lịch | `gas/ketnoi` |
| Tài liệu vận hành 11: kết nối Claude qua hộp chờ; nghiệm thu | `docs/van-hanh` |
| (0.3) Hai cột mới của `NhiemVu`: `maPhieuClaude`, `ghiChuClaude`; hiện trong tấm chi tiết | `gas/thuan` (`SoDo`), `web/js` |
| (0.3) Chặn chữ thành công thức khi ghi Sheets (`-`, `+`, `=`, `@` ở đầu ô) — áp dụng mọi đường ghi | `gas/thuan` (`Bang`), `gas/ketnoi` (`KhoDuLieu`) |
| (0.3) Sheet `DanhMuc` trong file hộp chờ (4.7) | `gas/thuan` + `gas/ketnoi` |

Sheet `TomTat` (4.5) có thể để đợt 2c (Nhắc hạn) vì dùng chung phép tính hạn.

## 6. Kịch bản nghiệm thu

1. Claude nối một phiếu 3 nhiệm vụ hợp lệ → sau ≤ 5 phút: `DA_NHAP`, 3 mã `NV-…`, 3 nhiệm vụ `cho_xac_nhan`, nhật ký có dòng.
2. Phiếu có một đơn vị sai tên → `LOI`, báo đúng dòng và gợi ý 3 tên gần nhất; không nhiệm vụ nào được ghi.
3. Ghi lại cùng `maPhieu` → không tạo trùng.
4. `maNgoai` đã có → nhắc, không tạo mới.
5. Mr. Nobody bấm "Xác nhận tất cả phiếu" → các nhiệm vụ thành `da_xac_nhan`, có `xacNhanBoi`, `xacNhanLuc`.
6. Lịch Claude trên mây (không có máy tính) ghi được phiếu và đọc được kết quả.
7. (0.3) Phiếu có nhiệm vụ tên bắt đầu bằng "- " → nhiệm vụ trong `HTTD3_DuLieu` đúng nguyên văn, không thành `#ERROR!`, không dính dấu `'`.
8. (0.3) Sheet `DanhMuc` có đủ mã đơn vị, lĩnh vực đang dùng; quản trị sửa tên viết tắt một đơn vị → sau lần chạy lịch kế tiếp, sheet `DanhMuc` đổi theo.
9. (0.3) Bấm **Bỏ** (ghi lý do) một nhiệm vụ chờ xác nhận → nhiệm vụ thành Hủy, rời Việc của tôi, nhật ký có lý do.

## 7. Rủi ro và "nếu sai thì sao"

| Rủi ro | Hậu quả | Cách giảm |
|---|---|---|
| Kết nối Sheets tự đổi chữ thành số hoặc ngày | Dữ liệu sai kiểu | Toàn bộ nội dung nằm trong một chuỗi JSON; ngày dạng `yyyy-mm-dd` bên trong JSON |
| Claude ghi nhầm sang file khác | Hỏng dữ liệu | File hộp chờ tách riêng; skill chỉ chứa ID file hộp chờ; dữ liệu chính vẫn có sao lưu đêm và kiểm tra toàn vẹn |
| Lịch 5 phút dùng hết hạn mức Apps Script | Chậm xử lý | Đọc chỉ các dòng `CHO_NHAP`; không có dòng mới thì thoát ngay |
| Nhiệm vụ trùng giữa Sổ QLVB và HTTD | Đếm hai lần | `maNgoai` ghi ở `maLienKet`; sau ngày chuyển, ngừng dùng tab `NHIEM_VU` của Sổ |
| Đề xuất này sai hướng | Tốn công đợt 2d | Đường A (Drive) và C (dán tay) vẫn còn trong thiết kế; hợp đồng giữ tương thích |

## 8. Quyết định đã chốt (Mr. Nobody, 04/12/2026)

| # | Nội dung | Quyết định |
|---|---|---|
| 1 | Đường ghi chính của Cổng Claude | **Hộp chờ trên Sheets (A')**. Hộp thư Drive (A) và dán tay (C) giữ làm dự phòng |
| 2 | Thời điểm làm | **Đợt 2d, xong trước 15/12/2026** |
| 3 | Sao lưu đêm file hộp chờ | **Không** đưa vào sao lưu đêm |
| 4 | Nút "Xác nhận tất cả phiếu này" | **Có** |
| 5 | Cách chuyển đề xuất sang phiên xây dựng | Mr. Nobody dán lời nhắn bàn giao và đính kèm tài liệu này |
| 6 | (0.3) Thêm hai cột `maPhieuClaude`, `ghiChuClaude` vào `NhiemVu` | **Đồng ý**. Lần cập nhật 2d phải chạy lại `chayThietLapLanDau` (vốn đã phải chạy để tạo file hộp chờ) |
| 7 | (0.3) Chặn chữ thành công thức ở lớp ghi chung | **Đồng ý**, làm trong 2d, áp dụng cả đường nhập file 2a |
| 8 | (0.3) Chống trùng `maNgoai` chỉ so với nhiệm vụ do Claude tạo | **Đồng ý** |
| 9 | (0.3) Sheet `DanhMuc` trong file hộp chờ | **Có** |

Nếu phiên xây dựng thấy cần đổi điểm nào khi soát với mã thật, trình lại Mr. Nobody kèm "nếu sai thì sao" trước khi lập kế hoạch.

## 9. Kết quả soát với mã (bản 0.3, 04/12/2026)

### 9.1. Mã hiện có dùng lại được

- Bộ kiểm tra `NhiemVuThuan.kiemTra` (L1–L12, N1–N6): việc phát sinh (`nguon = THUONG_XUYEN`) đã không bắt L3 thiếu chủ trì và L9; tự gán người phụ trách theo lĩnh vực; nhận đơn vị theo mã, tên viết tắt, tên đầy đủ, gợi ý ba tên gần nhất.
- Tìm văn bản giao theo số ký hiệu + năm (`timVanBan`); kiểm tra sheet văn bản của `keHoachNhap` (tách thành hàm dùng chung cho hộp chờ).
- `KhoDuLieu.ghiLo` cấp loạt mã `NV-…` trong một lần khóa, kiểm hết rồi mới ghi; lưới an toàn "kiểm theo sơ đồ trước khi ghi" của 2a.
- Bảng `HopThuClaude` (nhật ký, khóa `maFile`) và `YeuCauDauVao` có sẵn trong `HTTD3_DuLieu`. Trạng thái `CHO_XAC_NHAN` có sẵn trong `DM_TrangThai`; cột `trangThaiXacNhan` (`cho_xac_nhan`, `da_xac_nhan`, `bo`), `xacNhanBoi`, `xacNhanLuc`, `nhapTu = claude` có sẵn trong `NhiemVu`.

### 9.2. Điều chỉnh đã duyệt

Xem mục 8, dòng 6–9, và các đoạn đánh dấu (0.3) ở 4.1, 4.2, 4.4, 4.7, 5, 6.

### 9.3. Mã lỗi, nhắc dùng cho phiếu

- Giữ nguyên nghĩa L1–L12, N1–N7 của 2a cho từng nhiệm vụ và văn bản nguồn (L9 cho văn bản nguồn, `viTri: 0`).
- Thêm cho hộp chờ:
  - **H1** `maPhieu` thiếu, sai dạng hoặc đã dùng;
  - **H2** `hopDongJson` không đọc được, hoặc dài quá 50.000 ký tự;
  - **H3** `phienBanHopDong` không phải 1 hoặc 2;
  - **H4** phiếu không có nhiệm vụ nào;
  - **L13** yêu cầu đầu vào thiếu đơn vị hoặc nội dung, đơn vị không có trong danh mục, hoặc hạn cung cấp sai ngày;
  - **N8** (nhắc) `maNgoai` đã có ở nhiệm vụ do Claude tạo trước đó: không tạo lại;
  - **N9** (nhắc) mã chỉ số chưa có trong danh mục chỉ số (giai đoạn 6 mới có): bỏ mã đó, vẫn tạo nhiệm vụ.
- `trangThai` của phiếu: có lỗi (H, L) → `LOI`, không ghi gì; không lỗi, có nhắc → `CANH_BAO`, đã ghi; sạch → `DA_NHAP`.

### 9.4. Những điều người xây tự quyết (Claude báo Mr. Nobody ngày 04/12/2026)

- **Tương thích ngược:** nhận `phienBanHopDong` 1 và 2. Nhiệm vụ thiếu `nguon` coi là `THUONG_XUYEN`; thiếu `loaiNguonPhatSinh` coi là `van_ban`.
- **Lĩnh vực** nhận cả mã lẫn tên (`Chuyển đổi số`, `CĐS`), như hợp đồng ghi "mã hoặc tên". Bộ kiểm tra 2a hiện chỉ nhận mã; mở rộng này dùng chung cho nhập file.
- **Giá trị chọn** (`mucDoUuTien`, `loaiSanPham`, `loaiNguonPhatSinh`, `nguon`) kiểm ở bước xử lý phiếu (L7), không phân biệt hoa thường.
- **`lienKetNhiemVu`** phải là mã nhiệm vụ có thật (L11).
- **Văn bản nguồn** thêm vào `DM_VanBan` (loại mặc định "Công văn" nếu phiếu không ghi); `maQLVB` ghi vào ô Ghi chú của văn bản (`Mã QLVB: …`).
- **Nhiệm vụ do Claude tạo:** `nhapTu = claude`, `trangThai = CHO_XAC_NHAN`, `trangThaiXacNhan = cho_xac_nhan`, `maLienKet = maNgoai`, `maPhieuClaude = maPhieu`, `ghiChuClaude` theo phiếu.
- **Xác nhận** (QUANTRI, hoặc CHUYENVIEN đúng lĩnh vực): `trangThaiXacNhan = da_xac_nhan`, `trangThai = CHUA_TRIEN_KHAI`, ghi `xacNhanBoi`, `xacNhanLuc`. **Bỏ** (bắt ghi lý do): `trangThaiXacNhan = bo`, `trangThai = HUY`, lý do vào `lyDoKetThuc`. **Xác nhận tất cả phiếu này**: xác nhận mọi nhiệm vụ còn chờ của cùng `maPhieuClaude` mà người bấm có quyền; báo số nhiệm vụ bỏ qua vì ngoài lĩnh vực.
- **Việc của tôi:** ô "Chờ xác nhận" đếm nhiệm vụ của mình đang chờ xác nhận, bấm để lọc. Màn Nhiệm vụ thêm lọc "Chờ xác nhận" (mọi người), để quản trị thấy cả nhiệm vụ chưa gán được người.
- **Người thực hiện** khi lịch ghi: nhật ký và cột `taoBoi` ghi `claude`.
- **Mỗi lần chạy lịch** xử lý tối đa 20 phiếu, cũ trước; còn thì lần sau làm tiếp. Không có phiếu `CHO_NHAP` thì thoát ngay (chỉ chép `DanhMuc` khi cần).
- **Thời điểm ghi** (`thoiDiemGhi`) Sheets có thể tự đổi thành kiểu ngày: hệ thống đọc được cả chữ lẫn ngày.
- **Kết quả ghi theo `maPhieu`**, tìm lại dòng ngay trước khi ghi, để không ghi nhầm dòng nếu ai đó sắp xếp lại sheet.
- **Chặn chữ thành công thức:** ô chữ bắt đầu bằng `=`, `+`, `-`, `@` được ghi kèm dấu nháy đơn đầu ô và định dạng "Tự động" cho riêng ô đó (cách chuẩn của Google Sheets để giữ chữ); các ô khác giữ định dạng chữ như cũ. Nghiệm thu mục 6.7 kiểm trên Sheets thật rằng ô không dính dấu `'`.
- **Sheet `TomTat`** (4.5) để đợt 2c.
- (Soát cuối 04/12/2026) Văn bản nguồn không bắt buộc khi mọi nhiệm vụ là việc phát sinh (cuộc họp, chỉ đạo trong hội thoại), như việc phát sinh của 2a; nhiệm vụ kế hoạch vẫn bắt L9.
- (Soát cuối) Chống trùng `maNgoai` bỏ qua nhiệm vụ đã **Bỏ** (không còn "đang theo dõi", mục 4.4): phiếu sửa lại cùng mã ngoài được tạo lại.
- (Soát cuối) Mỗi phiếu xử lý riêng, mỗi phiếu một lần khóa, lượt chạy dừng nhận phiếu mới sau 4 phút; phiếu lỗi bất ngờ chỉ làm dòng đó `LOI` (hoặc `CANH_BAO` + N10 nếu đã có nhiệm vụ); phiếu đã có nhiệm vụ luôn được hoàn tất, không báo "đã dùng". `maPhieu` tối đa 30 ký tự; cột `loiCanhBao` cắt dưới 45.000 ký tự (mục cuối `CON_NUA`).

