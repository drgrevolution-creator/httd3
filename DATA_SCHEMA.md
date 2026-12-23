# DATA_SCHEMA — cấu trúc dữ liệu HTTD 3.0

> File này do máy sinh từ `gas/thuan/SoDo.gs` bằng lệnh `npm run lap-data-schema`. Không sửa tay; đổi sơ đồ xong thì chạy lại lệnh.

## Quy ước chung

- Mỗi bảng là một sheet. Dòng 1 là khóa cột (tên máy đọc), dòng 2 là tên tiếng Việt, dữ liệu từ dòng 3. Không chèn, xóa, đổi tên cột bằng tay.
- Ngày lưu dạng chữ `yyyy-MM-dd`, ngày giờ `yyyy-MM-ddTHH:mm:ss+07:00`. Danh sách nhiều giá trị lưu dạng JSON.
- Năm cột chung ở cuối hầu hết các bảng: `taoLuc`, `taoBoi`, `capNhatLuc`, `capNhatBoi`, `tinhTrang`. Xóa là xóa mềm: `tinhTrang` = "Xóa mềm".
- Mã bản ghi do `BoDem` cấp, không dùng lại. Cột "ẩn" (băm mật khẩu, muối) không bao giờ trả ra giao diện hay ghi vào nhật ký.
- Thêm cột: sửa `SoDo.gs`, đẩy mã, chạy lại `chayThietLapLanDau`; hệ thống chèn cột mới và giữ nguyên dữ liệu.

## File `HTTD3_DanhMuc`

| Bảng | Tên | Tiền tố mã | Số cột |
|---|---|---|---|
| [DM_MucTieu](#dm_muctieu) | Mục tiêu phát triển | MT | 20 |
| [DM_ChiTieu](#dm_chitieu) | Chỉ tiêu phát triển KT-XH | CT | 44 |
| [DM_ChiSo](#dm_chiso) | KPI, chỉ số đánh giá | CS | 23 |
| [DM_ChuongTrinh](#dm_chuongtrinh) | Chương trình công tác, kế hoạch | CTR | 23 |
| [DM_TrangThai](#dm_trangthai) | Trạng thái thực hiện | TT | 15 |
| [DM_LoaiBaoCaoDinhKy](#dm_loaibaocaodinhky) | Loại báo cáo định kỳ | LBC | 21 |
| [DM_LoaiBaoCaoChuyenDe](#dm_loaibaocaochuyende) | Loại báo cáo chuyên đề | LCD | 22 |
| [DM_NguonDuLieu](#dm_nguondulieu) | Nguồn dữ liệu đầu vào | NDL | 13 |
| [DM_DonViDo](#dm_donvido) | Đơn vị đo lường | DVD | 16 |
| [DM_MucDo](#dm_mucdo) | Mức độ, cấp độ đánh giá | MD | 22 |
| [DM_KichBan](#dm_kichban) | Kịch bản điều hành, phát triển | KB | 20 |
| [DM_MoHinh](#dm_mohinh) | Mô hình phân tích, dự báo | MH | 24 |
| [DM_LoaiGiaTri](#dm_loaigiatri) | Loại giá trị chỉ tiêu | LGT | 11 |
| [DM_BoChiTieu](#dm_bochitieu) | Bộ chỉ tiêu | BO | 20 |
| [DM_DonVi](#dm_donvi) | Đơn vị, đầu mối | DV | 17 |
| [DM_LinhVuc](#dm_linhvuc) | Lĩnh vực | LV | 12 |
| [DM_VanBan](#dm_vanban) | Văn bản căn cứ | VB | 18 |
| [DM_KyBaoCao](#dm_kybaocao) | Kỳ báo cáo | KY | 15 |
| [DM_NguoiDung](#dm_nguoidung) | Người dùng | ND | 22 |
| [DM_CauTruc](#dm_cautruc) | Cấu trúc danh mục | CAU | 15 |
| [CauHinh](#cauhinh) | Cấu hình chung | CH | 9 |

### DM_MucTieu

Mục tiêu phát triển.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maMucTieu` | Mã mục tiêu phát triển | text | **khóa chính** |
| `tenMucTieu` | Tên mục tiêu phát triển | text | bắt buộc |
| `giaiDoanApDung` | Giai đoạn áp dụng | text |  |
| `capMucTieu` | Cấp mục tiêu | select |  |
| `linhVucPhatTrien` | Lĩnh vực phát triển | select |  |
| `nhomMucTieu` | Nhóm mục tiêu | select |  |
| `noiDungMoTa` | Nội dung mô tả mục tiêu | textarea |  |
| `coQuanChuTriTheoDoi` | Cơ quan chủ trì theo dõi | ref | → `DM_DonVi` |
| `coQuanPhoiHop` | Cơ quan phối hợp thực hiện | multiselect | → `DM_DonVi` |
| `vanBanCanCu` | Văn bản định hướng/căn cứ pháp lý | ref | → `DM_VanBan` |
| `phamViApDung` | Phạm vi áp dụng | text |  |
| `hieuLucTu` | Thời điểm bắt đầu áp dụng | date |  |
| `hieuLucDen` | Thời điểm kết thúc áp dụng | date |  |
| `tinhTrangApDung` | Tình trạng áp dụng | select | mặc định: "Đang áp dụng" |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_ChiTieu

Chỉ tiêu phát triển KT-XH.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maChiTieu` | Mã chỉ tiêu | text | **khóa chính** |
| `tenChiTieu` | Tên chỉ tiêu | text | bắt buộc |
| `giaiDoanApDung` | Giai đoạn áp dụng | text |  |
| `linhVucThongKe` | Lĩnh vực thống kê | select |  |
| `nhomChiTieu` | Nhóm chỉ tiêu | select |  |
| `donViTinh` | Đơn vị tính | ref | → `DM_DonViDo` |
| `giaTriMucTieu` | Giá trị mục tiêu (Kế hoạch) | number |  |
| `giaTriThucHien` | Giá trị thực hiện | number | chỉ đọc |
| `coQuanChuTriTheoDoi` | Cơ quan chủ trì theo dõi, tổng hợp | ref | → `DM_DonVi` |
| `nguonSoLieu` | Nguồn số liệu thống kê | ref | → `DM_NguonDuLieu` |
| `chuKyBaoCao` | Chu kỳ báo cáo | select |  |
| `phamViApDung` | Phạm vi áp dụng | text |  |
| `vanBanQuyDinh` | Văn bản quy định/phê duyệt chỉ tiêu | ref | → `DM_VanBan` |
| `apDungTu` | Thời điểm bắt đầu áp dụng | date |  |
| `apDungDen` | Thời điểm kết thúc áp dụng | date |  |
| `tinhTrangApDung` | Tình trạng áp dụng | select | mặc định: "Đang áp dụng" |
| `nhom` | Nhóm (CĐS) | select |  |
| `chieuDanhGia` | Chiều đánh giá | select |  |
| `mucLienQuanCapXa` | Mức liên quan cấp xã | select |  |
| `donViChuTriTaiXa` | Đơn vị chủ trì tại xã | ref | → `DM_DonVi` |
| `donViPhoiHop` | Đơn vị phối hợp | multiselect | → `DM_DonVi` |
| `tanSuatTheoDoi` | Tần suất theo dõi | text |  |
| `ghiChuKhacBiet` | Ghi chú / khác biệt giữa các văn bản | textarea |  |
| `chaChiTieu` | Thuộc chỉ tiêu cha | ref | → `DM_ChiTieu` |
| `linhVucLon` | Lĩnh vực lớn | select |  |
| `thuocTinhTongHop` | Thuộc tính tổng hợp | select |  |
| `capDuLieu` | Cấp dữ liệu | select |  |
| `kyBaoCaoXa` | Kỳ báo cáo cấp xã | text |  |
| `khaiNiemPhuongPhapTinh` | 1. Khái niệm, phương pháp tính | textarea |  |
| `phanToChuYeu` | 2. Phân tổ chủ yếu | textarea |  |
| `kyCongBo` | 3. Kỳ công bố | text |  |
| `nguonSoLieuNoiDung` | 4. Nguồn số liệu | textarea |  |
| `coQuanChuTriThuThap` | 5. Cơ quan thu thập, tổng hợp — Chủ trì | textarea |  |
| `coQuanPhoiHopThuThap` | 5. Cơ quan thu thập, tổng hợp — Phối hợp | textarea |  |
| `loaiGiaTri` | Loại giá trị | ref | → `DM_LoaiGiaTri` |
| `dinhNghiaTuSo` | Tử số là gì | textarea |  |
| `dinhNghiaMauSo` | Mẫu số là gì | textarea |  |
| `heSoNhan` | Hệ số nhân | number |  |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_ChiSo

KPI, chỉ số đánh giá.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maChiSo` | Mã KPI/chỉ số đánh giá | text | **khóa chính** |
| `tenChiSo` | Tên KPI/chỉ số đánh giá | text | bắt buộc |
| `linhVucDanhGia` | Lĩnh vực đánh giá | select |  |
| `mucTieuDoLuong` | Mục tiêu đo lường | select |  |
| `donViDoLuong` | Đơn vị đo lường | ref | → `DM_DonViDo` |
| `nguongDanhGia` | Ngưỡng đánh giá | text |  |
| `chuKyDanhGia` | Chu kỳ đánh giá | select |  |
| `coQuanChuTriTheoDoi` | Cơ quan chủ trì theo dõi | ref | → `DM_DonVi` |
| `nguonDuLieuDauVao` | Nguồn dữ liệu đầu vào | ref | → `DM_NguonDuLieu` |
| `vanBanQuyDinh` | Văn bản quy định/phê duyệt KPI | ref | → `DM_VanBan` |
| `apDungTu` | Thời điểm bắt đầu áp dụng | date |  |
| `apDungDen` | Thời điểm kết thúc áp dụng | date |  |
| `tinhTrangApDung` | Tình trạng áp dụng | select | mặc định: "Đang áp dụng" |
| `boChiSo` | Bộ chỉ số | select |  |
| `chaChiSo` | Thuộc tiêu chí cha | ref | → `DM_ChiSo` |
| `thuTu` | Thứ tự | number |  |
| `diemToiDa` | Điểm tối đa | number |  |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_ChuongTrinh

Chương trình công tác, kế hoạch.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maChuongTrinh` | Mã chương trình công tác | text | **khóa chính** |
| `tenChuongTrinh` | Tên chương trình công tác | text | bắt buộc |
| `capChuongTrinh` | Cấp chương trình | select |  |
| `giaiDoanThucHien` | Giai đoạn thực hiện | text |  |
| `linhVucCongTac` | Lĩnh vực công tác | ref | → `DM_LinhVuc` |
| `coQuanChuTri` | Cơ quan chủ trì chương trình | ref | → `DM_DonVi` |
| `coQuanPhoiHop` | Cơ quan phối hợp | multiselect | → `DM_DonVi` |
| `mucTieuChuongTrinh` | Mục tiêu chương trình | textarea |  |
| `vanBanPheDuyet` | Văn bản phê duyệt chương trình | ref | → `DM_VanBan` |
| `phamViThucHien` | Phạm vi thực hiện | text |  |
| `thoiDiemBatDau` | Thời điểm bắt đầu | date |  |
| `thoiDiemKetThuc` | Thời điểm kết thúc | date |  |
| `tinhTrangApDung` | Tình trạng áp dụng | select | mặc định: "Đang áp dụng" |
| `soKyHieu` | Số ký hiệu | text |  |
| `ngayBanHanh` | Ngày ban hành | date |  |
| `trichYeu` | Trích yếu | text |  |
| `vbChiDaoGoc` | Văn bản chỉ đạo gốc | text |  |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_TrangThai

Trạng thái thực hiện.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maTrangThai` | Mã trạng thái | text | **khóa chính** |
| `tenTrangThai` | Tên trạng thái | text | bắt buộc |
| `moTa` | Mô tả trạng thái | text |  |
| `mucDoHoanThanh` | Mức độ hoàn thành (%) | number |  |
| `yNghiaQuanLy` | Ý nghĩa quản lý | select |  |
| `apDungChoLoai` | Áp dụng cho loại | select |  |
| `apDungTu` | Thời điểm bắt đầu áp dụng | date |  |
| `apDungDen` | Thời điểm kết thúc áp dụng | date |  |
| `tinhTrangApDung` | Tình trạng áp dụng | select | mặc định: "Đang áp dụng" |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_LoaiBaoCaoDinhKy

Loại báo cáo định kỳ.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maLoaiBaoCao` | Mã loại báo cáo định kỳ | text | **khóa chính** |
| `tenLoaiBaoCao` | Tên loại báo cáo định kỳ | text | bắt buộc |
| `capBaoCao` | Cấp báo cáo | select |  |
| `linhVucBaoCao` | Lĩnh vực báo cáo | ref | → `DM_LinhVuc` |
| `chuKyBaoCao` | Chu kỳ báo cáo | select |  |
| `thoiHanNop` | Thời hạn nộp báo cáo | text |  |
| `coQuanLap` | Cơ quan lập báo cáo | ref | → `DM_DonVi` |
| `coQuanNhan` | Cơ quan nhận báo cáo | text |  |
| `hinhThucBaoCao` | Hình thức báo cáo | select |  |
| `nguonDuLieuChinh` | Nguồn dữ liệu đầu vào chính | ref | → `DM_NguonDuLieu` |
| `mucDoCongKhai` | Mức độ công khai | select |  |
| `apDungTu` | Thời điểm bắt đầu áp dụng | date |  |
| `apDungDen` | Thời điểm kết thúc áp dụng | date |  |
| `tinhTrangApDung` | Tình trạng áp dụng | select | mặc định: "Đang áp dụng" |
| `mauSinh` | Mẫu sinh báo cáo trong hệ thống | text |  |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_LoaiBaoCaoChuyenDe

Loại báo cáo chuyên đề.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maLoaiBaoCao` | Mã loại báo cáo chuyên đề | text | **khóa chính** |
| `tenLoaiBaoCao` | Tên loại báo cáo chuyên đề | text | bắt buộc |
| `linhVucBaoCao` | Lĩnh vực báo cáo | ref | → `DM_LinhVuc` |
| `mucTieu` | Mục tiêu báo cáo chuyên đề | text |  |
| `phamViNoiDung` | Phạm vi nội dung báo cáo | textarea |  |
| `capYeuCau` | Cấp yêu cầu báo cáo | select |  |
| `coQuanChuTri` | Cơ quan chủ trì thực hiện báo cáo | ref | → `DM_DonVi` |
| `coQuanPhoiHop` | Cơ quan phối hợp | multiselect | → `DM_DonVi` |
| `hinhThucBaoCao` | Hình thức báo cáo | select |  |
| `nguonDuLieuDauVao` | Nguồn dữ liệu đầu vào | ref | → `DM_NguonDuLieu` |
| `thoiHanHoanThanh` | Thời hạn hoàn thành báo cáo | date |  |
| `vanBanYeuCau` | Văn bản giao nhiệm vụ/yêu cầu báo cáo | ref | → `DM_VanBan` |
| `mucDoCongKhai` | Mức độ công khai | select |  |
| `apDungTu` | Thời điểm bắt đầu áp dụng | date |  |
| `apDungDen` | Thời điểm kết thúc áp dụng | date |  |
| `tinhTrangApDung` | Tình trạng áp dụng | select | mặc định: "Đang áp dụng" |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_NguonDuLieu

Nguồn dữ liệu đầu vào.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maNguon` | Mã nguồn dữ liệu | text | **khóa chính** |
| `tenNguon` | Tên nguồn dữ liệu | text | bắt buộc |
| `coQuanChuQuan` | Cơ quan chủ quản nguồn dữ liệu | text |  |
| `donViCungCap` | Đơn vị cung cấp dữ liệu | ref | → `DM_DonVi` |
| `tanSuatCapNhat` | Tần suất cập nhật dữ liệu | select |  |
| `phuongThucTichHop` | Phương thức tích hợp dữ liệu | select |  |
| `mucDichSuDung` | Mục đích sử dụng dữ liệu | select |  |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_DonViDo

Đơn vị đo lường.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maDonViDo` | Mã đơn vị đo lường | text | **khóa chính** |
| `tenDonViDo` | Tên đơn vị đo lường | text | bắt buộc |
| `kyHieu` | Ký hiệu đơn vị đo lường | text |  |
| `nhomDonViDo` | Nhóm đơn vị đo lường | select |  |
| `loaiDuLieu` | Loại dữ liệu áp dụng | select |  |
| `moTa` | Mô tả đơn vị đo lường | text |  |
| `heDoLuong` | Hệ đo lường áp dụng | select |  |
| `donViGoc` | Đơn vị đo lường gốc/tương đương | ref | → `DM_DonViDo` |
| `heSoQuyDoi` | Hệ số quy đổi | number |  |
| `tinhTrangApDung` | Tình trạng áp dụng | select | mặc định: "Đang áp dụng" |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_MucDo

Mức độ, cấp độ đánh giá.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maMucDo` | Mã mức độ/cấp độ | text | **khóa chính** |
| `tenMucDo` | Tên mức độ/cấp độ | text | bắt buộc |
| `loaiMucDoApDung` | Loại mức độ áp dụng | select |  |
| `thuTu` | Thứ tự mức độ | number |  |
| `giaTriDinhLuong` | Giá trị định lượng tương ứng | number |  |
| `khoangGiaTri` | Khoảng giá trị áp dụng | text |  |
| `yNghiaQuanLy` | Ý nghĩa quản lý | select |  |
| `mauSacHienThi` | Màu sắc hiển thị | select |  |
| `mucDoUuTienXuLy` | Mức độ ưu tiên xử lý | select |  |
| `hanhDongGoiY` | Hành động điều hành gợi ý | text |  |
| `phamViApDung` | Phạm vi áp dụng | text |  |
| `doiTuongApDung` | Đối tượng áp dụng | select |  |
| `canCu` | Căn cứ quy định/chuẩn áp dụng | text |  |
| `apDungTu` | Thời điểm bắt đầu áp dụng | date |  |
| `apDungDen` | Thời điểm kết thúc áp dụng | date |  |
| `tinhTrangApDung` | Tình trạng áp dụng | select | mặc định: "Đang áp dụng" |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_KichBan

Kịch bản điều hành, phát triển.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maKichBan` | Mã kịch bản | text | **khóa chính** |
| `tenKichBan` | Tên kịch bản | text | bắt buộc |
| `linhVuc` | Lĩnh vực điều hành, phát triển | text |  |
| `dieuKienKichHoat` | Điều kiện kích hoạt | textarea |  |
| `mucTieuDieuHanh` | Mục tiêu điều hành | text |  |
| `phamViApDung` | Phạm vi áp dụng | text |  |
| `capDoDieuHanh` | Cấp độ điều hành | text |  |
| `coQuanChuTri` | Cơ quan chủ trì điều hành | ref | → `DM_DonVi` |
| `moTa` | Mô tả | textarea |  |
| `thoiGianApDungDuKien` | Thời gian áp dụng dự kiến | text |  |
| `nguonDuLieuTheoDoi` | Nguồn dữ liệu theo dõi, đánh giá | text |  |
| `vanBanCanCu` | Văn bản chỉ đạo/căn cứ xây dựng kịch bản | ref | → `DM_VanBan` |
| `thoiDiemBanHanh` | Thời điểm ban hành kịch bản | date |  |
| `tinhTrangKichBan` | Tình trạng kịch bản | select |  |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_MoHinh

Mô hình phân tích, dự báo.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maMoHinh` | Mã mô hình phân tích/dự báo | text | **khóa chính** |
| `tenMoHinh` | Tên mô hình phân tích/dự báo | text | bắt buộc |
| `linhVucApDung` | Lĩnh vực áp dụng | text |  |
| `mucTieu` | Mục tiêu phân tích/dự báo | text |  |
| `phamViApDung` | Phạm vi áp dụng | text |  |
| `capDoSuDung` | Cấp độ sử dụng | select |  |
| `phuongPhap` | Phương pháp/kỹ thuật sử dụng | select |  |
| `nguonDuLieuDauVao` | Nguồn dữ liệu đầu vào chính | text |  |
| `thoiGianDuLieuDauVao` | Thời gian dữ liệu đầu vào | select |  |
| `chuKyChay` | Chu kỳ chạy mô hình | select |  |
| `ketQuaDauRa` | Kết quả đầu ra chính | select |  |
| `doTinCay` | Độ tin cậy/mức độ kiểm định | text |  |
| `coQuanChuTriXayDung` | Cơ quan chủ trì xây dựng mô hình | text |  |
| `donViVanHanh` | Đơn vị vận hành/khai thác mô hình | text |  |
| `heThongTrienKhai` | Hệ thống thông tin triển khai mô hình | text |  |
| `vanBanCanCu` | Văn bản phê duyệt/căn cứ xây dựng mô hình | ref | → `DM_VanBan` |
| `thoiDiemSuDung` | Thời điểm đưa vào sử dụng | date |  |
| `tinhTrangMoHinh` | Tình trạng mô hình | select |  |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_LoaiGiaTri

Loại giá trị chỉ tiêu.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maLoaiGiaTri` | Mã loại giá trị | text | **khóa chính** |
| `tenLoaiGiaTri` | Tên loại giá trị | text | bắt buộc |
| `coTuSoMauSo` | Có tử số và mẫu số | boolean | mặc định: false |
| `heSoNhanMacDinh` | Hệ số nhân mặc định | number |  |
| `ghiChu` | Ghi chú | textarea |  |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_BoChiTieu

Bộ chỉ tiêu.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maBo` | Mã bộ | text | **khóa chính** |
| `tenBo` | Tên bộ chỉ tiêu | text | bắt buộc |
| `loaiHeThong` | Loại hệ thống | select | bắt buộc |
| `vanBanBanHanh` | Văn bản ban hành | ref | → `DM_VanBan` |
| `soKyHieuVanBan` | Số ký hiệu văn bản | text |  |
| `coQuanBanHanh` | Cơ quan ban hành | text |  |
| `capApDung` | Cấp áp dụng | select |  |
| `giaiDoan` | Giai đoạn | text |  |
| `hieuLucTu` | Hiệu lực từ | date |  |
| `hieuLucDen` | Hiệu lực đến | date |  |
| `thayTheBo` | Thay thế bộ | ref | → `DM_BoChiTieu` |
| `tinhTrangApDung` | Tình trạng áp dụng | select | mặc định: "Đang áp dụng" |
| `soChiTieu` | Số chỉ tiêu | number |  |
| `ghiChu` | Ghi chú | textarea |  |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_DonVi

Đơn vị, đầu mối.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maDonVi` | Mã đầu mối | text | **khóa chính** |
| `tenDayDu` | Tên đầy đủ | text | bắt buộc |
| `tenVietTat` | Tên viết tắt | text | bắt buộc |
| `nhom` | Nhóm | select | bắt buộc |
| `phanLoai` | Phân loại | text |  |
| `nguoiLienHe` | Người phụ trách | text |  |
| `email` | Email | email |  |
| `dienThoai` | Điện thoại | text |  |
| `dangHoatDong` | Đang hoạt động | boolean | mặc định: true |
| `thuTu` | Thứ tự | number |  |
| `ghiChu` | Ghi chú | text |  |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_LinhVuc

Lĩnh vực.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maLinhVuc` | Mã lĩnh vực | text | **khóa chính** |
| `tenLinhVuc` | Tên lĩnh vực | text | bắt buộc |
| `tenNgan` | Tên ngắn | text |  |
| `thuTu` | Thứ tự | number |  |
| `mau` | Màu nhãn | text |  |
| `ghiChu` | Ghi chú | text |  |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_VanBan

Văn bản căn cứ.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maVanBan` | Mã văn bản | text | **khóa chính** |
| `soKyHieu` | Số ký hiệu | text | bắt buộc |
| `ngayBanHanh` | Ngày ban hành | date |  |
| `capBanHanh` | Cấp ban hành | select |  |
| `coQuanBanHanh` | Cơ quan ban hành | text |  |
| `trichYeu` | Trích yếu | text | bắt buộc |
| `loaiVanBan` | Loại văn bản | select |  |
| `tinhTrangHieuLuc` | Tình trạng hiệu lực | select | mặc định: "Còn hiệu lực" |
| `biThayTheBoi` | Bị thay thế bởi | ref | → `DM_VanBan` |
| `phamViGiaiDoan` | Phạm vi / giai đoạn | text |  |
| `linkFile` | Link file | text |  |
| `ghiChu` | Ghi chú | text |  |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_KyBaoCao

Kỳ báo cáo.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maKy` | Mã kỳ | text | **khóa chính** |
| `tenKy` | Tên kỳ | text | bắt buộc |
| `loaiKy` | Loại kỳ | select | bắt buộc |
| `nam` | Năm | number |  |
| `tuNgay` | Từ ngày | date |  |
| `denNgay` | Đến ngày | date |  |
| `hanChot` | Hạn chốt | date |  |
| `apDungCho` | Áp dụng cho | select | mặc định: "Cả hai" |
| `laKyHienTai` | Là kỳ hiện tại | boolean | mặc định: false |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_NguoiDung

Người dùng.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maNguoiDung` | Mã người dùng | text | **khóa chính** |
| `tenDangNhap` | Tên đăng nhập | text | bắt buộc |
| `hoTen` | Họ tên | text | bắt buộc |
| `email` | Email Google | email |  |
| `vaiTro` | Vai trò | multiselect | bắt buộc |
| `danhSachDonVi` | Đơn vị, đầu mối đại diện | multiselect | → `DM_DonVi` |
| `linhVucPhuTrach` | Lĩnh vực phụ trách | multiselect | → `DM_LinhVuc` |
| `matKhauBam` | Mật khẩu (băm) | text | ẩn |
| `muoi` | Muối | text | ẩn |
| `phienBanBam` | Phiên bản băm | number | ẩn |
| `batBuocDoiMatKhau` | Bắt buộc đổi mật khẩu | boolean | mặc định: true |
| `soLanSai` | Số lần sai liên tiếp | number |  |
| `khoaDen` | Khóa đến | datetime |  |
| `lanDangNhapCuoi` | Lần đăng nhập cuối | datetime |  |
| `trangThai` | Trạng thái tài khoản | select | mặc định: "Hoạt động" |
| `ghiChu` | Ghi chú | text |  |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### DM_CauTruc

Cấu trúc danh mục.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maCauTruc` | Mã | text | **khóa chính** |
| `bang` | Bảng | text | bắt buộc |
| `khoa` | Khóa cột | text | bắt buộc |
| `ten` | Tên hiển thị | text |  |
| `kieu` | Kiểu | text |  |
| `batBuoc` | Bắt buộc | boolean |  |
| `tuyChon` | Tùy chọn | json |  |
| `thamChieu` | Tham chiếu | text |  |
| `thuTu` | Thứ tự | number |  |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

### CauHinh

Cấu hình chung.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `khoa` | Khóa | text | **khóa chính** |
| `giaTri` | Giá trị | textarea |  |
| `moTa` | Mô tả | text |  |
| `maThanhPho` | Mã do Thành phố cấp | text |  |

## File `HTTD3_DuLieu`

| Bảng | Tên | Tiền tố mã | Số cột |
|---|---|---|---|
| [NhiemVu](#nhiemvu) | Nhiệm vụ | NV | 52 |
| [YeuCauDauVao](#yeucaudauvao) | Yêu cầu đầu vào | YC | 17 |
| [BaoCaoNhiemVu](#baocaonhiemvu) | Báo cáo tiến độ nhiệm vụ | BC | 24 |
| [BaoCaoNhiemVu_LichSu](#baocaonhiemvu_lichsu) | Lịch sử báo cáo tiến độ | BC | 28 |
| [TongHopNhiemVuKy](#tonghopnhiemvuky) | Tổng hợp nhiệm vụ theo kỳ | TH | 17 |
| [ChiTieu_TrongBo](#chitieu_trongbo) | Chỉ tiêu trong bộ | TB | 38 |
| [ChiTieu_PhanCong](#chitieu_phancong) | Phân công nhập số liệu chỉ tiêu | PC | 15 |
| [SoLieuChiTieu](#solieuchitieu) | Số liệu chỉ tiêu theo đầu mối | SL | 24 |
| [SoLieuChiTieu_LichSu](#solieuchitieu_lichsu) | Lịch sử số liệu chỉ tiêu | SL | 28 |
| [TongHopChiTieuKy](#tonghopchitieuky) | Tổng hợp chỉ tiêu theo kỳ | THC | 17 |
| [ChiSo_TuDanhGia](#chiso_tudanhgia) | Tự đánh giá bộ chỉ số | TDG | 15 |
| [MinhChung](#minhchung) | Chỉ mục minh chứng | MC | 16 |
| [BaoCaoDaSinh](#baocaodasinh) | Báo cáo đã sinh | BCS | 13 |
| [HopThuClaude](#hopthuclaude) | Hộp thư Claude | HT | 11 |
| [BoDem](#bodem) | Bộ đếm mã | BD | 8 |

### NhiemVu

Nhiệm vụ.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maNhiemVu` | Mã nhiệm vụ | text | **khóa chính** |
| `tenNhiemVu` | Tên nhiệm vụ | text | bắt buộc |
| `linhVucThucHien` | Lĩnh vực thực hiện | ref | → `DM_LinhVuc` |
| `chuongTrinhLienQuan` | Chương trình công tác liên quan | ref | → `DM_ChuongTrinh` |
| `coQuanChuTri` | Cơ quan chủ trì thực hiện | ref | → `DM_DonVi` |
| `coQuanPhoiHop` | Cơ quan phối hợp thực hiện | multiselect | → `DM_DonVi` |
| `mucTieuNhiemVu` | Mục tiêu nhiệm vụ | ref | → `DM_MucTieu` |
| `sanPhamDauRa` | Sản phẩm đầu ra | text |  |
| `thoiHanThucHien` | Thời hạn thực hiện | date |  |
| `vanBanGiaoNhiemVu` | Văn bản giao nhiệm vụ | ref | → `DM_VanBan` |
| `mucDoUuTien` | Mức độ ưu tiên | select | mặc định: "Thường" |
| `phamViThucHien` | Phạm vi thực hiện | text |  |
| `tinhTrangApDung` | Tình trạng áp dụng | select | mặc định: "Đang áp dụng" |
| `nguon` | Nguồn | select | bắt buộc |
| `loaiNguonPhatSinh` | Loại nguồn phát sinh | select |  |
| `nguoiGiao` | Người giao | text |  |
| `ngayGiao` | Ngày giao | date |  |
| `loaiSanPham` | Loại sản phẩm | select |  |
| `noiDung` | Nội dung | textarea |  |
| `chiTieuGiao` | Chỉ tiêu giao | text |  |
| `kyBaoCao` | Kỳ báo cáo | ref | → `DM_KyBaoCao` |
| `maLienKet` | Mã liên kết | text |  |
| `maIndex` | Mã index | text |  |
| `maCDS` | Chỉ tiêu CĐS liên quan | multiselect | → `DM_ChiTieu` |
| `maCDS_HoTro` | Chỉ tiêu CĐS hỗ trợ | text |  |
| `thoiHanGoc` | Thời hạn gốc | text |  |
| `ngungTheoDoi` | Ngừng theo dõi | boolean | mặc định: false |
| `chuyenVien` | Chuyên viên | text |  |
| `emailPhuTrach` | Email phụ trách | email |  |
| `trangThai` | Trạng thái | ref | → `DM_TrangThai` |
| `phanTram` | Phần trăm | number |  |
| `ketQua` | Kết quả | textarea |  |
| `vuongMac` | Vướng mắc | textarea |  |
| `ketQuaVanBan` | Văn bản đi (số, ngày, link) | json |  |
| `minhChung` | Thư mục minh chứng (Drive) | text |  |
| `maChiSo` | Là minh chứng cho tiêu chí | multiselect | → `DM_ChiSo` |
| `lienKetNhiemVu` | Phục vụ nhiệm vụ kế hoạch | ref | → `NhiemVu` |
| `nhapTu` | Nhập từ | select | mặc định: "tay" |
| `trangThaiXacNhan` | Trạng thái xác nhận | select | mặc định: "da_xac_nhan" |
| `xacNhanBoi` | Xác nhận bởi | text |  |
| `xacNhanLuc` | Xác nhận lúc | datetime |  |
| `hoanThanhLuc` | Hoàn thành lúc | datetime |  |
| `sttTrongVanBan` | Số thứ tự trong văn bản | text |  |
| `chuKyHan` | Chu kỳ hạn | select |  |
| `lyDoKetThuc` | Lý do kết thúc / mở lại | text |  |
| `maPhieuClaude` | Mã phiếu Claude | text |  |
| `ghiChuClaude` | Ghi chú của Claude | textarea |  |

### YeuCauDauVao

Yêu cầu đầu vào.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maYeuCau` | Mã yêu cầu | text | **khóa chính** |
| `maNhiemVu` | Nhiệm vụ | ref | bắt buộc; → `NhiemVu` |
| `maDonVi` | Đơn vị | ref | bắt buộc; → `DM_DonVi` |
| `noiDung` | Nội dung cần cung cấp | text | bắt buộc |
| `hanCungCap` | Hạn cung cấp | date |  |
| `trangThai` | Trạng thái | select | mặc định: "CHUA_GUI" |
| `ngayGui` | Ngày gửi | date |  |
| `ngayNhan` | Ngày nhận | date |  |
| `lanNhacCuoi` | Lần nhắc cuối | datetime |  |
| `soLanNhac` | Số lần nhắc | number |  |
| `fileNhan` | File nhận (Drive) | text |  |
| `ghiChu` | Ghi chú | text |  |

### BaoCaoNhiemVu

Báo cáo tiến độ nhiệm vụ.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maBanGhi` | Mã bản ghi | text | **khóa chính** |
| `donVi` | Đơn vị | ref | → `DM_DonVi` |
| `loai` | Loại | text |  |
| `ma` | Mã nhiệm vụ | ref | → `NhiemVu` |
| `vaiTroDonVi` | Vai trò đơn vị | select |  |
| `kyBaoCao` | Kỳ báo cáo | ref | → `DM_KyBaoCao` |
| `ngayBaoCao` | Ngày báo cáo | date |  |
| `trangThai` | Trạng thái | ref | → `DM_TrangThai` |
| `phanTram` | Phần trăm | number |  |
| `ketQua` | Kết quả | textarea |  |
| `vuongMac` | Vướng mắc | textarea |  |
| `sanPham` | Sản phẩm | text |  |
| `nguoiGui` | Người gửi | text |  |
| `thoiDiem` | Thời điểm | datetime |  |
| `trangThaiDuyet` | Trạng thái duyệt | select | mặc định: "CHO_DUYET" |
| `nguoiDuyet` | Người duyệt | text |  |
| `thoiDiemDuyet` | Thời điểm duyệt | datetime |  |
| `ghiChuDuyet` | Ghi chú duyệt | text |  |
| `minhChung` | Thư mục minh chứng (Drive) | text |  |

### BaoCaoNhiemVu_LichSu

Lịch sử báo cáo tiến độ.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maBanGhi` | Mã bản ghi | text | **khóa chính** |
| `donVi` | Đơn vị | ref | → `DM_DonVi` |
| `loai` | Loại | text |  |
| `ma` | Mã nhiệm vụ | ref | → `NhiemVu` |
| `vaiTroDonVi` | Vai trò đơn vị | select |  |
| `kyBaoCao` | Kỳ báo cáo | ref | → `DM_KyBaoCao` |
| `ngayBaoCao` | Ngày báo cáo | date |  |
| `trangThai` | Trạng thái | ref | → `DM_TrangThai` |
| `phanTram` | Phần trăm | number |  |
| `ketQua` | Kết quả | textarea |  |
| `vuongMac` | Vướng mắc | textarea |  |
| `sanPham` | Sản phẩm | text |  |
| `nguoiGui` | Người gửi | text |  |
| `thoiDiem` | Thời điểm | datetime |  |
| `trangThaiDuyet` | Trạng thái duyệt | select | mặc định: "CHO_DUYET" |
| `nguoiDuyet` | Người duyệt | text |  |
| `thoiDiemDuyet` | Thời điểm duyệt | datetime |  |
| `ghiChuDuyet` | Ghi chú duyệt | text |  |
| `minhChung` | Thư mục minh chứng (Drive) | text |  |
| `thoiDiemThayThe` | Thời điểm thay thế | datetime |  |
| `nguoiThayThe` | Người thay thế | text |  |
| `maBanGhiMoi` | Mã bản ghi mới | text |  |
| `lyDo` | Lý do | text |  |

### TongHopNhiemVuKy

Tổng hợp nhiệm vụ theo kỳ.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maTongHop` | Mã tổng hợp | text | **khóa chính** |
| `loai` | Loại | text |  |
| `ma` | Mã nhiệm vụ | ref | → `NhiemVu` |
| `kyBaoCao` | Kỳ báo cáo | ref | → `DM_KyBaoCao` |
| `soDonViPhaiBC` | Số đơn vị phải báo cáo | number |  |
| `soDonViDaBC` | Số đơn vị đã báo cáo | number |  |
| `donViChuaBC` | Đơn vị chưa báo cáo | text |  |
| `phanTramChung` | Phần trăm chung | number |  |
| `trangThaiChung` | Trạng thái chung | text |  |
| `trangThaiDuyet` | Trạng thái duyệt | text |  |
| `ketQuaGhep` | Kết quả ghép | textarea |  |
| `vuongMacGhep` | Vướng mắc ghép | textarea |  |

### ChiTieu_TrongBo

Chỉ tiêu trong bộ.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maTrongBo` | Mã trong bộ | text | **khóa chính** |
| `maBo` | Bộ chỉ tiêu | ref | bắt buộc; → `DM_BoChiTieu` |
| `maGoc` | Mã gốc trong văn bản | text |  |
| `sttTrongBo` | Số thứ tự trong văn bản | text |  |
| `nhomMa` | Mã nhóm | text |  |
| `nhomTen` | Tên nhóm | text |  |
| `chaTrongBo` | Thuộc chỉ tiêu cha | ref | → `ChiTieu_TrongBo` |
| `tenNguyenVan` | Tên chỉ tiêu (nguyên văn) | textarea | bắt buộc |
| `khaiNiemPhuongPhapTinh` | 1. Khái niệm, phương pháp tính | textarea |  |
| `phanToChuYeu` | 2. Phân tổ chủ yếu | textarea |  |
| `kyCongBo` | 3. Kỳ công bố | text |  |
| `nguonSoLieu` | 4. Nguồn số liệu | textarea |  |
| `coQuanChuTriThuThap` | 5. Cơ quan thu thập, tổng hợp — Chủ trì | textarea |  |
| `coQuanPhoiHopThuThap` | 5. Cơ quan thu thập, tổng hợp — Phối hợp | textarea |  |
| `donViTinh` | Đơn vị tính | text |  |
| `thuocTinhTongHop` | Thuộc tính tổng hợp | select |  |
| `capDuLieu` | Cấp dữ liệu | select |  |
| `kyBaoCaoTP` | Kỳ báo cáo cấp Thành phố | text |  |
| `kyBaoCaoXa` | Kỳ báo cáo cấp xã | text |  |
| `thoiDiemChotSoLieu` | Thời điểm chốt số liệu | text |  |
| `mucTieu` | Mục tiêu theo giai đoạn | json |  |
| `viTriTrongVanBan` | Vị trí trong văn bản | text |  |
| `canCuNguyenVan` | Căn cứ (nguyên văn) | textarea |  |
| `coQuanXacNhanSoLieu` | Cơ quan xác nhận số liệu | textarea |  |
| `maChiTieu` | Chỉ tiêu chuẩn (cùng nội hàm) | ref | → `DM_ChiTieu` |
| `linhVucLon` | Lĩnh vực lớn | select |  |
| `tinhTrangHieuLuc` | Tình trạng hiệu lực | select | mặc định: "Còn hiệu lực" |
| `biThayTheBoi` | Bị thay thế bởi | ref | → `ChiTieu_TrongBo` |
| `ghiChu` | Ghi chú | textarea |  |
| `loaiGiaTri` | Loại giá trị | ref | → `DM_LoaiGiaTri` |
| `dinhNghiaTuSo` | Tử số là gì | textarea |  |
| `dinhNghiaMauSo` | Mẫu số là gì | textarea |  |
| `heSoNhan` | Hệ số nhân | number |  |

### ChiTieu_PhanCong

Phân công nhập số liệu chỉ tiêu.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maPhanCong` | Mã | text | **khóa chính** |
| `maChiTieu` | Mã chỉ tiêu | ref | bắt buộc; → `DM_ChiTieu` |
| `tenChiTieu` | Tên chỉ tiêu | text |  |
| `nhomDauMoiNhap` | Nhóm đầu mối nhập | multiselect |  |
| `soDauMoiPhaiNop` | Số đầu mối phải nộp | number |  |
| `cachTongHop` | Cách tổng hợp | select |  |
| `cauHoiTuSo` | Câu hỏi TỬ SỐ | text |  |
| `cauHoiMauSo` | Câu hỏi MẪU SỐ | text |  |
| `donViTinh` | Đơn vị tính | text |  |
| `ghiChuBieuMau` | Ghi chú hiện trên biểu mẫu | text |  |

### SoLieuChiTieu

Số liệu chỉ tiêu theo đầu mối.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maBanGhi` | Mã bản ghi | text | **khóa chính** |
| `maChiTieu` | Mã chỉ tiêu | ref | bắt buộc; → `DM_ChiTieu` |
| `maDauMoi` | Mã đầu mối | ref | bắt buộc; → `DM_DonVi` |
| `tenDauMoi` | Tên đầu mối | text |  |
| `nhom` | Nhóm | text |  |
| `kyBaoCao` | Kỳ báo cáo | ref | → `DM_KyBaoCao` |
| `ngayChotSoLieu` | Ngày chốt số liệu | date |  |
| `tuSo` | Tử số | number |  |
| `mauSo` | Mẫu số | number |  |
| `giaTri` | Giá trị | number |  |
| `donViTinh` | Đơn vị tính | text |  |
| `nguonSoLieu` | Nguồn số liệu | text |  |
| `nguoiNhap` | Người nhập | text |  |
| `ghiChu` | Ghi chú | text |  |
| `cachNhap` | Cách nhập | select |  |
| `thoiDiemGhiNhan` | Thời điểm ghi nhận | datetime |  |
| `canGuiLai` | Cần gửi lại | boolean | mặc định: false |
| `lyDoGuiLai` | Lý do yêu cầu gửi lại | text |  |
| `minhChung` | Thư mục minh chứng (Drive) | text |  |

### SoLieuChiTieu_LichSu

Lịch sử số liệu chỉ tiêu.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maBanGhi` | Mã bản ghi | text | **khóa chính** |
| `maChiTieu` | Mã chỉ tiêu | ref | bắt buộc; → `DM_ChiTieu` |
| `maDauMoi` | Mã đầu mối | ref | bắt buộc; → `DM_DonVi` |
| `tenDauMoi` | Tên đầu mối | text |  |
| `nhom` | Nhóm | text |  |
| `kyBaoCao` | Kỳ báo cáo | ref | → `DM_KyBaoCao` |
| `ngayChotSoLieu` | Ngày chốt số liệu | date |  |
| `tuSo` | Tử số | number |  |
| `mauSo` | Mẫu số | number |  |
| `giaTri` | Giá trị | number |  |
| `donViTinh` | Đơn vị tính | text |  |
| `nguonSoLieu` | Nguồn số liệu | text |  |
| `nguoiNhap` | Người nhập | text |  |
| `ghiChu` | Ghi chú | text |  |
| `cachNhap` | Cách nhập | select |  |
| `thoiDiemGhiNhan` | Thời điểm ghi nhận | datetime |  |
| `canGuiLai` | Cần gửi lại | boolean | mặc định: false |
| `lyDoGuiLai` | Lý do yêu cầu gửi lại | text |  |
| `minhChung` | Thư mục minh chứng (Drive) | text |  |
| `thoiDiemBiThayThe` | Thời điểm bị thay thế | datetime |  |
| `biThayTheBoi` | Bị thay thế bởi (mã bản ghi) | text |  |
| `nguoiThayThe` | Người thay thế | text |  |
| `lyDo` | Lý do | text |  |

### TongHopChiTieuKy

Tổng hợp chỉ tiêu theo kỳ.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maTongHop` | Mã tổng hợp | text | **khóa chính** |
| `maChiTieu` | Mã chỉ tiêu | ref | → `DM_ChiTieu` |
| `tenChiTieu` | Tên chỉ tiêu | text |  |
| `kyBaoCao` | Kỳ báo cáo | ref | → `DM_KyBaoCao` |
| `ngayChot` | Ngày chốt | date |  |
| `tongTuSo` | Tổng tử số | number |  |
| `tongMauSo` | Tổng mẫu số | number |  |
| `giaTriToanXa` | Giá trị toàn xã | number |  |
| `donViTinh` | Đơn vị tính | text |  |
| `dauMoiDaNop` | Đầu mối đã nộp | number |  |
| `dauMoiPhaiNop` | Đầu mối phải nộp | number |  |
| `trangThaiThuThap` | Trạng thái thu thập | text |  |

### ChiSo_TuDanhGia

Tự đánh giá bộ chỉ số.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maTuDanhGia` | Mã | text | **khóa chính** |
| `maChiSo` | Tiêu chí | ref | bắt buộc; → `DM_ChiSo` |
| `ky` | Năm đánh giá | number |  |
| `diemToiDa` | Điểm tối đa | number |  |
| `diemTuDanhGia` | Điểm tự đánh giá | number |  |
| `diemCongBo` | Điểm công bố | number |  |
| `tinhTrangMinhChung` | Tình trạng minh chứng | select |  |
| `minhChung` | Thư mục minh chứng (Drive) | text |  |
| `nhiemVuLienQuan` | Nhiệm vụ liên quan | multiselect | → `NhiemVu` |
| `ghiChu` | Ghi chú | text |  |

### MinhChung

Chỉ mục minh chứng.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maMinhChung` | Mã minh chứng | text | **khóa chính** |
| `loaiDoiTuong` | Loại đối tượng | select |  |
| `maDoiTuong` | Mã đối tượng | text | bắt buộc |
| `fileId` | ID file Drive | text | bắt buộc |
| `tenFile` | Tên file | text | bắt buộc |
| `link` | Link | text |  |
| `loaiFile` | Loại file | text |  |
| `kichThuoc` | Kích thước (byte) | number |  |
| `taiLenBoi` | Tải lên bởi | text |  |
| `taiLenLuc` | Tải lên lúc | datetime |  |
| `moTa` | Mô tả | text |  |

### BaoCaoDaSinh

Báo cáo đã sinh.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maBaoCao` | Mã báo cáo | text | **khóa chính** |
| `loaiBaoCao` | Loại báo cáo | text |  |
| `tuNgay` | Từ ngày | date |  |
| `denNgay` | Đến ngày | date |  |
| `phamVi` | Phạm vi | text |  |
| `noiDung` | Nội dung | textarea |  |
| `fileDocx` | File .docx (Drive) | text |  |
| `ghiChu` | Ghi chú | text |  |

### HopThuClaude

Hộp thư Claude.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maFile` | ID file | text | **khóa chính** |
| `tenFile` | Tên file | text |  |
| `thoiDiemDoc` | Thời điểm đọc | datetime |  |
| `soNhiemVuTao` | Số nhiệm vụ tạo | number |  |
| `ketQua` | Kết quả | select |  |
| `loi` | Lỗi / cảnh báo | textarea |  |

### BoDem

Bộ đếm mã.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `tienTo` | Tiền tố | text | **khóa chính** |
| `nam` | Năm | number |  |
| `soHienTai` | Số hiện tại | number |  |

## File `HTTD3_NhatKy`

| Bảng | Tên | Tiền tố mã | Số cột |
|---|---|---|---|
| [NhatKy](#nhatky) | Nhật ký hệ thống | NK | 16 |
| [PhienDangNhap](#phiendangnhap) | Phiên đăng nhập | PH | 14 |
| [KiemTraToanVen](#kiemtratoanven) | Kiểm tra toàn vẹn | TV | 14 |
| [SaoLuu](#saoluu) | Sao lưu | SLU | 12 |
| [DoiChieuChuyenDoi](#doichieuchuyendoi) | Đối chiếu chuyển đổi | DC | 13 |

### NhatKy

Nhật ký hệ thống.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maNhatKy` | Mã | text | **khóa chính** |
| `thoiGian` | Thời gian | datetime |  |
| `maNguoiDung` | Mã người dùng | text |  |
| `email` | Email | text |  |
| `vaiTro` | Vai trò | json |  |
| `hanhDong` | Hành động | select |  |
| `bang` | Bảng | text |  |
| `ma` | Mã bản ghi | text |  |
| `truocKhiSua` | Trước khi sửa | json |  |
| `sauKhiSua` | Sau khi sửa | json |  |
| `canCu` | Căn cứ / ghi chú | text |  |

### PhienDangNhap

Phiên đăng nhập.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maPhien` | Mã phiên | text | **khóa chính** |
| `maNguoiDung` | Mã người dùng | text |  |
| `email` | Email | text |  |
| `vaiTro` | Vai trò | json |  |
| `danhSachDonVi` | Đơn vị đại diện | json |  |
| `hetHanLuc` | Hết hạn lúc | datetime |  |
| `thietBi` | Thiết bị | text |  |
| `trangThaiPhien` | Trạng thái phiên | select | mặc định: "hoatDong" |
| `batBuocDoiMatKhau` | Còn mật khẩu tạm | boolean | mặc định: false |

### KiemTraToanVen

Kiểm tra toàn vẹn.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maKiemTra` | Mã | text | **khóa chính** |
| `thoiGian` | Thời gian | datetime |  |
| `quanHe` | Quan hệ | text |  |
| `bang` | Bảng | text |  |
| `ma` | Mã bản ghi | text |  |
| `giaTriHienTai` | Giá trị hiện tại | text |  |
| `giaTriDung` | Giá trị đúng | text |  |
| `ketQua` | Kết quả | select |  |
| `ghiChu` | Ghi chú | text |  |

### SaoLuu

Sao lưu.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maSaoLuu` | Mã | text | **khóa chính** |
| `thoiGian` | Thời gian | datetime |  |
| `tenFileGoc` | File gốc | text |  |
| `tenFileSaoLuu` | File sao lưu | text |  |
| `fileId` | ID file sao lưu | text |  |
| `ketQua` | Kết quả | select |  |
| `ghiChu` | Ghi chú | text |  |

### DoiChieuChuyenDoi

Đối chiếu chuyển đổi.

| Cột | Tên | Kiểu | Ghi chú |
|---|---|---|---|
| `maDoiChieu` | Mã | text | **khóa chính** |
| `thoiGian` | Thời gian | datetime |  |
| `sheet` | Sheet | text |  |
| `hangMuc` | Hạng mục | text |  |
| `nguon` | Nguồn | text |  |
| `dich` | Đích | text |  |
| `ketQua` | Kết quả | select |  |
| `chiTiet` | Chi tiết | textarea |  |
