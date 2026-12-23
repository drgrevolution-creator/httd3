// File HTTD 2.0 rút gọn (nội dung bịa): đủ mọi sheet để cả 14 bước chạy.
export function napNguon(mc) {
  const ss = mc.gia.G.SpreadsheetApp.create('HTTD_2_0_THU'), S = mc.T.ChuyenDoiThuan.SHEET, dl = {
    DM_KeHoach: [{ MaKH: 'KH09', SoKyHieu: '09/KH-UBND', NgayBanHanh: '08/01/2026', TrichYeu: 'Cải cách hành chính', LinhVuc: 'CCHC' }],
    '1_DM_VANBAN': [{ 'Mã VB': 'VB01', 'Số hiệu': '1266/QĐ-TTg', 'Ngày ban hành': '14/7/2026', 'Cấp ban hành': 'Thủ tướng Chính phủ', 'Trích yếu': 'Chiến lược chuyển đổi số', 'Tình trạng': 'Đã ban hành' }],
    '0A_TAIKHOAN': [{ 'Tên đăng nhập': 'dv02', 'Họ tên': 'Phòng Kinh tế', 'Vai trò': 'NHAPLIEU', 'Mã đầu mối': 'DV02', 'Trạng thái': 'Hoạt động' }],
    '2_DM_CHITIEU': [{ 'Mã chỉ tiêu': 'CPS-01', 'Tên chỉ tiêu': 'Tỷ lệ hồ sơ số hóa', 'Đơn vị tính': '%', 'Mức liên quan cấp xã': 'A', 'Đơn vị chủ trì tại xã': 'TTPVHCC', 'Tần suất theo dõi': 'Hằng quý' }],
    '2B_PHANCONG': [{ 'Mã chỉ tiêu': 'CPS-01', 'Tên chỉ tiêu': 'Tỷ lệ hồ sơ số hóa', 'Nhóm đầu mối nhập': 'XA', 'Số đầu mối phải nộp': 1, 'Cách tổng hợp': 'Đầu mối nhập trực tiếp', 'Đơn vị tính': '%' }],
    DM_NhiemVu: [{ Ma: 'NV01', MaKH: 'KH09', LinhVuc: 'CCHC', NoiDung: 'Kiểm tra CCHC', DonViChuTri: 'PVHXH', ThoiHan: '31/12/2026', TrangThai: 'Chưa triển khai' }, { Ma: 'NV02', MaKH: 'KH09', LinhVuc: 'XYZ', NoiDung: 'Dòng hỏng', DonViChuTri: 'PVHXH' }],
    CauHinh: [{ 'Khóa': 'SoNgayNhacHan', 'Giá trị': '7' }] };
  for (const ten of Object.keys(S)) { const cot = S[ten].split('|'); ss.insertSheet(ten).rows = [cot, ...(dl[ten] || []).map((r) => cot.map((c) => r[c] ?? ''))]; }
  return ss.getId();
}
