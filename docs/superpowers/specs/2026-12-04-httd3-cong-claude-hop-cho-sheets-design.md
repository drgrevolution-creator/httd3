# HTTD 3.0 — Đề xuất điều chỉnh mục 8.6 "Cổng Claude": Hộp chờ trên Google Sheets

Phiên bản 0.2 · 04/12/2026 · **Mr. Nobody đã duyệt hướng và chốt 4 điểm ở mục 8 (04/12/2026).** Phiên xây dựng còn phải soát đề xuất với mã thật trước khi lập kế hoạch (quy trình mục 5 của `BAN_GIAO.md`: thiết kế → duyệt → kế hoạch → TDD).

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
| `loiCanhBao` | Hệ thống | Lỗi (L1–L12) hoặc nhắc (N1–N7) theo từng dòng nhiệm vụ |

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
- **Nguyên tắc cũ giữ nguyên:** nhiệm vụ do Claude tạo luôn `cho_xac_nhan`. Có thêm nút **"Xác nhận tất cả phiếu này"** (Mr. Nobody chốt 04/12/2026) để không phải bấm từng nhiệm vụ.
- **Giới hạn ô:** một ô Sheets chứa tối đa 50.000 ký tự; phiếu dài hơn thì Claude chia thành nhiều phiếu.

### 4.5. Chiều đọc (thay file `tomtat_hom_nay.json`)

- Lịch 06:00 ghi sheet `TomTat` trong cùng file hộp chờ: việc quá hạn, đến hạn trong tuần, chờ xác nhận, yêu cầu đầu vào chưa nhận, theo từng chuyên viên.
- Lịch Claude "Nhắc việc đầu tuần" và "Báo cáo tuần và tồn đọng" sẽ đọc sheet này thay cho Sổ theo dõi QLVB khi HTTD 3.0 chạy chính thức.

### 4.6. Phía Claude

- Skill `xu-ly-van-ban-qlvb-hang-ngay`, Bước 7: sau khi Mr. Nobody duyệt, ngoài dòng `NHIEM_VU` của Sổ, Claude nối phiếu vào `HopCho`; lần quét sau đọc `trangThai`, `maDaCap` rồi đánh dấu cột R "Đã chuyển HTTD 3.0" = TRUE trên Sổ.
- Skill mới `ghi-nhiem-vu-httd3` (sản phẩm bàn giao đã nêu ở mục 8.6): cách lập hợp đồng v2, đọc `DM_DonVi`, `DM_LinhVuc` từ `HTTD3_DanhMuc` để ghi đúng mã, cách đọc kết quả.
- Đối chiếu tên đơn vị: ma trận phân công (skill `phan-cong-don-vi-ubnd-xa-phuoc-hai`) dùng tên đầy đủ, HTTD 3.0 dùng mã `DVxx`/tên viết tắt. Claude đọc `DM_DonVi` trước mỗi lần lập phiếu, không đoán mã.

## 5. Phạm vi: đợt **2d**, hoàn thành trước khi kiểm thử 15/12/2026 (Mr. Nobody chốt 04/12/2026)

| Việc | Lớp |
|---|---|
| Hàm thuần `HopChoThuan`: đọc hợp đồng, kiểm tra phiên bản, ánh xạ sang dòng nhiệm vụ, gọi bộ kiểm tra 2a, dựng kết quả | `gas/thuan` + test Node |
| `HopChoGas`: tạo file/sheet, lịch 5 phút, đọc `CHO_NHAP`, ghi `NhiemVu`/`YeuCauDauVao`, ghi kết quả, nhật ký | `gas/ketnoi` |
| Ô "Chờ xác nhận" ở Việc của tôi (đã chừa chỗ), nút Xác nhận / Bỏ / Xác nhận tất cả phiếu | `web/js` + test Playwright |
| `ThietLap`: tạo `HTTD3_HopThuClaude`, khóa `ID_HTTD3_HopThuClaude`, cài lịch | `gas/ketnoi` |
| Tài liệu vận hành 11: kết nối Claude qua hộp chờ; nghiệm thu | `docs/van-hanh` |

Sheet `TomTat` (4.5) có thể để đợt 2c (Nhắc hạn) vì dùng chung phép tính hạn.

## 6. Kịch bản nghiệm thu

1. Claude nối một phiếu 3 nhiệm vụ hợp lệ → sau ≤ 5 phút: `DA_NHAP`, 3 mã `NV-…`, 3 nhiệm vụ `cho_xac_nhan`, nhật ký có dòng.
2. Phiếu có một đơn vị sai tên → `LOI`, báo đúng dòng và gợi ý 3 tên gần nhất; không nhiệm vụ nào được ghi.
3. Ghi lại cùng `maPhieu` → không tạo trùng.
4. `maNgoai` đã có → nhắc, không tạo mới.
5. Mr. Nobody bấm "Xác nhận tất cả phiếu" → các nhiệm vụ thành `da_xac_nhan`, có `xacNhanBoi`, `xacNhanLuc`.
6. Lịch Claude trên mây (không có máy tính) ghi được phiếu và đọc được kết quả.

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

Nếu phiên xây dựng thấy cần đổi điểm nào khi soát với mã thật, trình lại Mr. Nobody kèm "nếu sai thì sao" trước khi lập kế hoạch.
