# 11. Cổng Claude: hộp chờ trên Google Sheets

Tài liệu cho đợt 2d (thiết kế `docs/superpowers/specs/2026-12-04-httd3-cong-claude-hop-cho-sheets-design.md`, bản 0.3). Trước khi dùng, Apps Script phải được cập nhật theo tài liệu 02, Phần 6, đoạn "Cập nhật đợt 2d".

## 1. Hộp chờ là gì

- File Google Sheets riêng **`HTTD3_HopThuClaude`** trong thư mục `HTTD3` trên Drive, tách khỏi ba file dữ liệu.
- Claude (mọi phiên: chat, lịch chạy định kỳ trên mây, Claude Code) dùng kết nối Google Sheets để **nối một dòng** (một "phiếu") vào sheet `HopCho`. Claude **không bao giờ** ghi thẳng vào `HTTD3_DuLieu`.
- Cứ **5 phút**, lịch Apps Script `xuLyHopCho` đọc các phiếu `CHO_NHAP`:
  1. kiểm tra bằng cùng bộ quy tắc của nhập file (tài liệu 10, mục 3) và các mã ở mục 4 dưới đây;
  2. phiếu hợp lệ thì ghi văn bản nguồn, nhiệm vụ và yêu cầu đầu vào vào `HTTD3_DuLieu`. Nhiệm vụ luôn ở trạng thái **Chờ xác nhận**;
  3. ghi kết quả vào chính dòng phiếu: mã đã cấp, lỗi, nhắc.
- Mr. Nobody (hoặc chuyên viên đúng lĩnh vực) **Xác nhận** hoặc **Bỏ** từng nhiệm vụ trên giao diện (mục 5).
- File hộp chờ **không** có trong sao lưu đêm (Mr. Nobody chốt 04/12/2026). Kết quả nhập đã nằm trong `HTTD3_DuLieu` (có sao lưu) và nhật ký `HopThuClaude`.
- **ID file** hiện trong báo cáo thiết lập. Mr. Nobody gửi ID cho Claude trong phiên chat, **không** dán vào GitHub.

## 2. Cấu trúc file

Hai sheet, cùng quy ước: dòng 1 là mã cột, dòng 2 là tên cột tiếng Việt, dữ liệu từ dòng 3. Không sửa, không xóa hai dòng đầu.

### Sheet `HopCho`

| # | Cột | Ai ghi | Nội dung |
|---|---|---|---|
| A | `maPhieu` | Claude | `CL-yyyyMMdd-HHmmss-xx` (phần cuối 2–11 chữ hoặc số), ví dụ `CL-20261204-090000-01`. Mỗi mã **dùng một lần**, kể cả phiếu bị lỗi |
| B | `thoiDiemGhi` | Claude | `yyyy-mm-dd HH:mm` (giờ Việt Nam). Sheets có tự đổi thành kiểu ngày cũng không sao |
| C | `nguonPhieu` | Claude | `QLVB` (quét văn bản đến), `CHUOI_VB` (chuỗi xử lý văn bản 4 giai đoạn), `CHAT` (nhờ trong hội thoại) |
| D | `hopDongJson` | Claude | Một hợp đồng JSON (mục 3), tối đa 50.000 ký tự. Không bọc trong dấu ``` |
| E | `trangThai` | Claude ghi `CHO_NHAP`; hệ thống đổi | `CHO_NHAP` → `DA_NHAP` (sạch) / `CANH_BAO` (đã ghi, có nhắc) / `LOI` (không ghi gì) |
| F | `thoiDiemXuLy` | Hệ thống | `yyyy-mm-dd HH:mm` |
| G | `maDaCap` | Hệ thống | JSON `[{"viTri": 1, "maNgoai": "…", "maNhiemVu": "NV-2026-0123"}]`; nhiệm vụ không tạo vì đã có ghi thêm `"daCo": true` |
| H | `loiCanhBao` | Hệ thống | JSON `[{"viTri": 1, "maNgoai": "…", "ma": "L3", "khoa": "coQuanChuTri", "thongBao": "…"}]`; `viTri` là thứ tự nhiệm vụ trong phiếu (từ 1), `0` là cả phiếu hoặc văn bản nguồn. Quá dài cho một ô thì chỉ giữ các mục đầu, mục cuối có mã `CON_NUA` ghi số lỗi/nhắc còn lại |

Mỗi lần chạy xử lý tối đa 20 phiếu theo thứ tự dòng trong sheet (dòng trên trước), và dừng nhận phiếu mới sau khoảng 4 phút; phiếu còn lại để lần chạy sau. Mỗi phiếu được xử lý riêng: một phiếu lỗi bất ngờ chỉ làm dòng đó `LOI` (hoặc `CANH_BAO` nếu đã kịp ghi nhiệm vụ), các phiếu sau vẫn chạy. Kết quả được ghi vào đúng dòng có `maPhieu` đó, kể cả khi ai đó sắp xếp lại sheet.

### Sheet `DanhMuc` (hệ thống ghi, Claude chỉ đọc)

| Cột | Nội dung |
|---|---|
| `loai` | `DON_VI`, `LINH_VUC`, `MUC_DO_UU_TIEN`, `LOAI_SAN_PHAM`, `LOAI_NGUON_PHAT_SINH`, `CHUONG_TRINH` |
| `ma` | Mã dùng trong hợp đồng (`DV03`, `AP01`, `CCHC`, `bao_cao`, `KH09`…) |
| `ten` | Tên viết tắt của đơn vị (`PVHXH`), tên ngắn của lĩnh vực (`CĐS`) |
| `tenDayDu` | Tên đầy đủ |
| `nhom` | Nhóm đơn vị: `DV` (cơ quan, đơn vị), `TH` (trường), `AP` (ấp) |
| `dangHoatDong` | `TRUE` / `FALSE` |
| `capNhatLuc` | Lần chép gần nhất |

Hệ thống chép lại sheet này khi chạy thiết lập, ở lần chạy lịch đầu tiên mỗi ngày, và sau khi quản trị thêm, sửa hoặc ngừng một đơn vị, lĩnh vực, chương trình. Đây là bản tham khảo; kiểm tra chính thức vẫn theo danh mục đang chạy lúc xử lý phiếu.

## 3. Hợp đồng JSON phiên bản 2

```json
{
  "phienBanHopDong": 2,
  "nguoiTao": "claude",
  "nguon": {
    "soKyHieu": "1234/SNV-CCHC", "ngayBanHanh": "2026-12-03",
    "coQuanBanHanh": "Sở Nội vụ", "trichYeu": "Về việc …", "loaiVanBan": "Công văn",
    "maQLVB": "0000000", "linkFile": ""
  },
  "nhiemVu": [{
    "maNgoai": "NV-20261203-01",
    "tenNhiemVu": "…", "noiDung": "…",
    "nguon": "THUONG_XUYEN", "loaiNguonPhatSinh": "van_ban",
    "linhVucThucHien": "CCHC",
    "coQuanChuTri": "VP",
    "coQuanPhoiHop": ["PKT"],
    "sanPhamDauRa": "Báo cáo", "loaiSanPham": "bao_cao",
    "thoiHanThucHien": "2026-12-25", "mucDoUuTien": "Thường",
    "maChiSo": [], "lienKetNhiemVu": "",
    "yeuCauDauVao": [{ "maDonVi": "TTPVHCC", "noiDung": "…", "hanCungCap": "2026-12-20" }],
    "ghiChuClaude": "Hạn theo mục …; căn cứ phân công: …"
  }]
}
```

- **Văn bản nguồn** (`nguon`) không bắt buộc khi mọi nhiệm vụ là việc phát sinh (`THUONG_XUYEN`), ví dụ việc giao trong cuộc họp hoặc chỉ đạo trong hội thoại: bỏ hẳn khóa `nguon`. Đã ghi `nguon` thì bắt buộc số ký hiệu, ngày ban hành, trích yếu (lỗi L9). Nhiệm vụ kế hoạch (`KE_HOACH`) luôn cần văn bản. Văn bản đã có (cùng số ký hiệu + năm ban hành) thì dùng lại; chưa có thì thêm vào **Văn bản căn cứ**, loại mặc định "Công văn", ô Ghi chú ghi `Mã QLVB: …`.
- **Lĩnh vực** ghi mã (`CCHC`) hoặc tên (`Cải cách hành chính`, `Chuyển đổi số`, `CĐS`).
- **Đơn vị** ghi mã (`DV03`) hoặc tên viết tắt (`PVHXH`) hoặc tên đầy đủ, đúng như sheet `DanhMuc`. Mỗi nhiệm vụ **một** đơn vị chủ trì.
- **Giá trị chọn** (không phân biệt hoa thường):
  - `nguon`: `KE_HOACH`, `THUONG_XUYEN`;
  - `loaiNguonPhatSinh`: `van_ban`, `chi_dao`, `hop`, `tu_phat_sinh`;
  - `loaiSanPham`: `bao_cao`, `cong_van`, `ke_hoach`, `quyet_dinh`, `to_trinh`, `gop_y`, `minh_chung`, `khac`;
  - `mucDoUuTien`: `Cao`, `Thường`, `Thấp`;
  - `loaiVanBan`: `Luật`, `Nghị định`, `Quyết định`, `Kế hoạch`, `Công văn`, `Chỉ thị`, `Thông báo`, `Hướng dẫn`, `Khác`.
- **Ngày** luôn dạng `yyyy-mm-dd` bên trong JSON.
- **`maNgoai`** là mã trên Sổ theo dõi QLVB (`NV-yyyymmdd-xx`), lưu vào cột `maLienKet`. Nhiệm vụ có `maNgoai` đã có ở một nhiệm vụ do Claude tạo trước đó thì **không tạo lại** (N8) — trừ khi nhiệm vụ cũ đã bị **Bỏ**: khi đó phiếu sửa lại cùng `maNgoai` tạo nhiệm vụ mới.
- **Tương thích phiên bản 1** (hợp đồng mục 8.6 thiết kế tổng thể): vẫn nhận `"phienBanHopDong": 1`. Thiếu `nguon` coi là `THUONG_XUYEN`, thiếu `loaiNguonPhatSinh` coi là `van_ban`, thiếu `maNgoai` thì không chống trùng theo mã ngoài.
- Tối đa **50 nhiệm vụ** một phiếu; dài hơn thì chia nhiều phiếu.

## 4. Mã lỗi và nhắc của phiếu

L1–L12 và N1–N7 giữ đúng nghĩa ở tài liệu 10, mục 3. Riêng hộp chờ:

| Mã | Loại | Nghĩa là gì | Sửa thế nào |
|---|---|---|---|
| H1 | Lỗi | `maPhieu` sai dạng hoặc đã dùng (kể cả khi ghi lại ở dòng mới mã của một phiếu đã có kết quả; dòng gốc giữ nguyên kết quả); `nguonPhieu` không thuộc `QLVB`, `CHUOI_VB`, `CHAT` | Ghi phiếu mới, mã mới đúng dạng |
| H2 | Lỗi | `hopDongJson` không đọc được, bọc trong dấu ```, hoặc dài quá 50.000 ký tự | Chỉ ghi chuỗi JSON; dài thì chia nhiều phiếu |
| H3 | Lỗi | `phienBanHopDong` không phải 1 hoặc 2 | Ghi 2 |
| H4 | Lỗi | Phiếu không có nhiệm vụ, hoặc quá 50 nhiệm vụ | Chia nhiều phiếu |
| L13 | Lỗi | Yêu cầu đầu vào thiếu đơn vị hoặc nội dung, đơn vị không có trong danh mục, hạn cung cấp sai ngày | Sửa theo `DanhMuc`; ngày dạng `yyyy-mm-dd` |
| N8 | Nhắc | `maNgoai` đã có ở nhiệm vụ do Claude tạo trước đó (chưa bị Bỏ): không tạo lại | Không cần làm gì; `maDaCap` ghi mã đã có kèm `"daCo": true` |
| N9 | Nhắc | Mã chỉ số chưa có trong danh mục chỉ số (giai đoạn 6 mới có) | Mã đó bị bỏ, nhiệm vụ vẫn được tạo |
| N10 | Nhắc | Phiếu được hoàn tất sau một lần chạy bị dừng giữa chừng, hoặc lỗi xảy ra sau khi đã ghi nhiệm vụ (ví dụ chưa ghi được yêu cầu đầu vào hoặc nhật ký) (chỉ khi chưa dòng nào cùng mã có kết quả) | Mở các nhiệm vụ trong `maDaCap`, kiểm tra yêu cầu đầu vào. **Không** ghi lại phiếu |
| LOI_HE_THONG | Lỗi | Lỗi khi ghi, không do nội dung phiếu (ví dụ Sheets bận) | Ghi lại phiếu với mã mới; lặp lại thì báo Claude |

**Hai điều Claude phải nhớ khi ghi phiếu:** không xóa dòng đã có kết quả; và trước khi gửi lại một phiếu, xem đã có dòng cùng mã ở trạng thái `DA_NHAP` hoặc `CANH_BAO` chưa. Có rồi nghĩa là phiếu đã nhập: đọc mã nhiệm vụ ở cột G, không gửi lại. Phiếu `LOI` thì sửa rồi ghi **dòng mới với mã phiếu mới**.

Có một lỗi là cả phiếu `LOI`, không ghi dòng nào. Phiếu sửa lại phải ghi thành **dòng mới, mã mới**.

## 5. Xác nhận, bỏ, xác nhận cả phiếu

- **✅ Việc của tôi:** ô **Chờ xác nhận** đếm nhiệm vụ của mình do Claude tạo, chưa xác nhận. Bấm ô để lọc.
- **📋 Nhiệm vụ:** bộ lọc **Chờ xác nhận (Claude tạo)** hiện mọi nhiệm vụ đang chờ, kể cả nhiệm vụ chưa gán được người phụ trách. Dòng có nhãn tím "Chờ xác nhận".
- Bấm vào nhiệm vụ: tấm chi tiết có khối **"Do Claude tạo, chờ xác nhận"** ghi mã phiếu và ghi chú của Claude. Xem lại tên, đơn vị, hạn; cần thì bấm **✏️ Sửa** trước.
  - **✅ Xác nhận:** nhiệm vụ thành "Chưa triển khai", ghi người và lúc xác nhận.
  - **Bỏ:** ghi lý do (bắt buộc), bấm **Xác nhận bỏ**. Nhiệm vụ thành "Hủy", rời Việc của tôi, nhật ký ghi lý do.
  - **Xác nhận tất cả phiếu này (N):** hiện khi phiếu còn từ 2 nhiệm vụ chờ trở lên; xác nhận mọi nhiệm vụ còn chờ của cùng phiếu. Chuyên viên chỉ xác nhận được nhiệm vụ đúng lĩnh vực phụ trách; số còn lại được báo "bỏ qua".
- Chỉ quản trị và chuyên viên đúng lĩnh vực thấy các nút này.

## 6. Nghiệm thu

Người nghiệm thu: Mr. Nobody, trên bản triển khai thật, sau khi cập nhật Apps Script theo tài liệu 02 Phần 6 (đoạn "Cập nhật đợt 2d") và tải lại trang web. Ở cột **Kết quả** ghi ĐẠT hoặc LỖI.

Có thể tự dán một phiếu thử vào dòng mới của sheet `HopCho`: cột A mã phiếu mới (ví dụ `CL-20261210-090000-01`), B thời điểm, C `CHAT`, D chuỗi JSON (ví dụ mục 3, thay số liệu thử, tên nhiệm vụ bắt đầu bằng "[Thử]"), E `CHO_NHAP`. Chờ tới 5 phút, hoặc vào Apps Script chạy hàm `xuLyHopCho`.

| # | Việc kiểm tra | Mong đợi | Kết quả | Ghi chú |
|---|---|---|---|---|
| 1 | Claude nối một phiếu 3 nhiệm vụ hợp lệ | Sau ≤ 5 phút: `DA_NHAP` (hoặc `CANH_BAO` nếu có nhắc), `maDaCap` có 3 mã `NV-…`; 3 nhiệm vụ "Chờ xác nhận"; **🧾 Nhật ký** có dòng | | |
| 2 | Phiếu có một đơn vị sai tên | `LOI`, `loiCanhBao` báo đúng `viTri` và gợi ý 3 tên gần nhất; không nhiệm vụ nào được ghi | | |
| 3 | Ghi lại cùng `maPhieu` ở dòng mới | Dòng mới `LOI` với H1; không tạo trùng | | |
| 4 | Phiếu có `maNgoai` đã nhập trước đó | `CANH_BAO` với N8; không tạo nhiệm vụ mới cho mã đó | | |
| 5 | Mở một nhiệm vụ của phiếu ở mục 1, bấm **Xác nhận tất cả phiếu này** | Các nhiệm vụ thành "Chưa triển khai", có người và lúc xác nhận | | |
| 6 | Lịch Claude trên mây (không có máy tính) ghi phiếu và đọc kết quả | Phiếu được ghi, Claude báo lại đúng mã đã cấp | | |
| 7 | Phiếu có nhiệm vụ tên bắt đầu bằng "- " | Nhiệm vụ trong `HTTD3_DuLieu` đúng nguyên văn, không thành `#ERROR!`, không dính dấu `'` | | |
| 8 | Xem sheet `DanhMuc`; ở **Danh mục → Đơn vị, đầu mối**, sửa tên viết tắt một đơn vị (ghi căn cứ) | `DanhMuc` có đủ đơn vị, lĩnh vực; sau lần chạy lịch kế tiếp, tên mới hiện trong `DanhMuc`. Sửa lại tên cũ sau khi thử | | |
| 9 | Bấm **Bỏ** (ghi lý do) một nhiệm vụ chờ xác nhận | Nhiệm vụ thành "Hủy", rời Việc của tôi, nhật ký có lý do | | |

Nhiệm vụ thử sau nghiệm thu: **Bỏ** (lý do "Dữ liệu nghiệm thu"), hoặc Kết thúc → Hủy nếu đã xác nhận.

## 7. Bàn giao cho phiên chat (cập nhật skill)

Phiên chat tự động hóa (skill `xu-ly-van-ban-qlvb-hang-ngay`, skill mới `ghi-nhiem-vu-httd3`) cần:

1. **ID file `HTTD3_HopThuClaude`**: lấy ở báo cáo thiết lập, Mr. Nobody gửi trong phiên chat. Không ghi vào kho mã, không ghi vào skill công khai.
2. **Tên sheet và thứ tự cột:**
   - `HopCho`: `maPhieu`, `thoiDiemGhi`, `nguonPhieu`, `hopDongJson`, `trangThai`, `thoiDiemXuLy`, `maDaCap`, `loiCanhBao` (Claude ghi 5 cột đầu, cột E là `CHO_NHAP`; ghi từ dòng 3, nối cuối);
   - `DanhMuc`: `loai`, `ma`, `ten`, `tenDayDu`, `nhom`, `dangHoatDong`, `capNhatLuc`.
3. **Phiên bản hợp đồng:** 2 (mục 3); vẫn nhận 1.
4. **Mã đơn vị, lĩnh vực:** đọc sheet `DanhMuc` của file hộp chờ trước mỗi lần lập phiếu, không đoán mã.
5. **Đọc kết quả:** lần quét sau, đọc cột E, G, H của dòng có `maPhieu` mình đã ghi. `DA_NHAP`/`CANH_BAO`: lấy `maNhiemVu` theo `maNgoai` trong cột G, đánh dấu cột R "Đã chuyển HTTD 3.0" = TRUE trên Sổ theo dõi. `LOI`: đọc cột H, sửa, ghi **phiếu mới**.
6. **Quy tắc giữ nguyên:**
   - nhiệm vụ do Claude tạo luôn chờ xác nhận;
   - trước khi đề xuất đơn vị chủ trì, tra skill `phan-cong-don-vi-ubnd-xa-phuoc-hai` (an toàn thông tin → Văn phòng; an ninh mạng → Công an xã; số hóa hồ sơ thủ tục hành chính → Trung tâm Phục vụ hành chính công).
