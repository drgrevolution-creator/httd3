// Chuyển dữ liệu một lần từ HTTD 2.0 (giai đoạn 5): lớp thuần ChuyenDoiThuan và lớp kết nối ChuyenDoiGas.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { taiThuan, taiTatCa } = require('./_moiTruong');
const T = taiThuan(), C = T.ChuyenDoiThuan, G = T.DuLieuGieo.BANG;
const j = (x) => JSON.parse(JSON.stringify(x));
const sha = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');

// Bộ dữ liệu HTTD 2.0 rút gọn, đúng cấu trúc cột thật (nội dung bịa).
function nguon() {
  return {
    '1_DM_VANBAN': [['Mã VB', 'Số hiệu', 'Ngày ban hành', 'Cấp ban hành', 'Trích yếu', 'Tình trạng', 'Phạm vi / giai đoạn', 'Ghi chú'],
      ['VB01', '1266/QĐ-TTg', '14/7/2026', 'Thủ tướng Chính phủ', 'Chiến lược quốc gia về chuyển đổi số', 'Đã ban hành', '2026 - 2030', 'Văn bản khung'],
      ['VB03', 'Dự thảo QĐ', '', 'Thủ tướng Chính phủ', 'Chương trình phát triển kinh tế số', 'Dự thảo', '', '']],
    DM_KeHoach: [['MaKH', 'SoKyHieu', 'NgayBanHanh', 'TrichYeu', 'LinhVuc', 'VBChiDaoGoc', 'TrangThai'],
      ['KH09', '09/KH-UBND', '08/01/2026', 'Cải cách hành chính năm 2026', 'CCHC', 'KH-UBND'], ['KH92', 'KH92', '', '', 'CĐS', 'KH-UBND'], ['KH77', '77/KH-UBND', '05/03/2026', 'Kế hoạch mới', 'CĐS', '']],
    DM_NhiemVu: [['Ma', 'MaKH', 'LinhVuc', 'NoiDung', 'ChiTieuGiao', 'SanPham', 'VBChiDaoGoc', 'DonViChuTri', 'DonViPhoiHop', 'ChuyenVien', 'EmailPhuTrach', 'ThoiHan', 'KyBaoCao', 'MaLienKet', 'MaIndex', 'TrangThai', 'PhanTram', 'KetQua', 'VuongMac', 'BaoCaoDonVi', 'TrangThaiDuyet', 'CapNhatCuoi', 'MaCDS', 'MaCDS_HoTro', 'ThoiHanGoc', 'NgungTheoDoi'],
      ['NV01', 'KH09', 'CCHC', 'Kiểm tra CCHC;\nĐề án 06', 'Tối thiểu 30%', 'Kế hoạch;\nBáo cáo', 'Thông báo số 17', 'PVHXH', 'VP; PKT', '', 'thu@gmail.com', new Date(2026, 11, 31), '', 'LK-ATTT', '', 'Chưa triển khai', 0, '', '', '', '', '', '', '', 'Hằng quý', ''],
      ['NV02', 'KH92', 'CĐS', 'Số hóa hồ sơ', '', '', '', 'TTPVHCC; PVHXH', 'MN Lộc An; Lộc An; Sở KHCN', '', '', '01/06/2026', 'Quý III/2026', '', '', 'Hoàn thành', 100, 'Xong', '', '', 'Chờ duyệt', '28/09/2026 09:21:33 — Đơn vị', '', '', 'Thường xuyên', ''],
      ['NV03', 'KH99', 'XYZ', 'Việc có lỗi', '', '', '', 'Sở KHCN', '', '', '', '35/13/2026', '', '', '', 'Lạ', 0],
      ['NV04', 'KH09', 'CCHC', 'Tuyên truyền CCHC', '', '', '', 'PVHXH', '', '', '', new Date(2026, 2, 31), '', '', '', 'Chưa triển khai', 0, 'Hoàn thành.\nĐã ban hành kế hoạch']],
    CapNhat_TienDo: [['ThoiGian', 'Loai', 'Ma', 'DonViBaoCao', 'KyBaoCao', 'TrangThai', 'PhanTram', 'KetQua', 'VuongMac', 'HoTenNguoiCapNhat', 'Email', 'VaiTro', 'GhiChu', 'TrangThaiDuyet'],
      [new Date(2026, 8, 28, 9, 21, 33), 'NV', 'NV02', 'Trung tâm Phục vụ HCC', 'Quý III/2026', 'Hoàn thành', 100, 'Xong', '', 'Đơn vị 4', 'thu4@gmail.com', 'NhapLieu', '', 'Chờ duyệt']],
    NhatKy_HeThong: [['ThoiGian', 'Email', 'HoTen', 'VaiTro', 'HanhDong', 'DoiTuong', 'TruocKhiSua', 'SauKhiSua'],
      ['05/07/2026 22:30:06', 'thu@gmail.com', 'Quản trị', 'QuanTri', 'DangNhap', 'WebApp'], ['05/07/2026 22:31:00', 'thu@gmail.com', 'Quản trị', 'QuanTri', 'NhapExcel_CapNhat', 'DM_NhiemVu:NV01', '{"PhanTram":"0"}', 'chữ thường']],
    '4_NHATKY': [['NHẬT KÝ THAY ĐỔI'], ['Thời điểm', 'Người thực hiện', 'Sheet', 'Ô', 'Loại thay đổi', 'Mã chỉ tiêu / Mã VB', 'Giá trị cũ', 'Giá trị mới', 'Căn cứ / ghi chú'],
      [new Date(2026, 7, 28, 22, 30, 0), 'cv@...', '3_NGUON_QUYDINH', 'L45', 'Sửa nguồn quy định', 'CPS-01', 'Còn hiệu lực', 'Hết hiệu lực', 'thử']],
    '2_DM_CHITIEU': [['Mã chỉ tiêu', 'Tên chỉ tiêu (chuẩn hóa)', 'Nhóm', 'Đơn vị tính', 'Chiều đánh giá', 'Mức liên quan cấp xã', 'Đơn vị chủ trì tại xã', 'Đơn vị phối hợp', 'Nguồn số liệu tại xã', 'Tần suất theo dõi', 'Ghi chú / khác biệt giữa các văn bản'],
      ['CPS-01', 'Tỷ lệ hồ sơ số hóa', 'Chính quyền số', '%', 'Càng cao càng tốt', 'A', 'TTPVHCC', 'PVHXH, các cơ sở giáo dục', 'Hệ thống TTHC', 'Hằng tháng', 'Lưu ý'],
      ['KTS-04', 'Số doanh nghiệp số', 'Kinh tế số', 'Doanh nghiệp', 'Càng cao càng tốt', 'C', '—', '—', '', 'Hằng học kỳ', '']],
    '2B_PHANCONG': [['PHÂN CÔNG NHẬP LIỆU'], ['Mã chỉ tiêu', 'Tên chỉ tiêu', 'Nhóm đầu mối nhập', 'Số đầu mối phải nộp', 'Cách tổng hợp', 'Câu hỏi TỬ SỐ trên biểu mẫu', 'Câu hỏi MẪU SỐ trên biểu mẫu', 'Đơn vị tính', 'Ghi chú hiện trên biểu mẫu'],
      ['CPS-01', 'Tỷ lệ hồ sơ số hóa', 'DV,TH', 23, 'Cộng tử số / cộng mẫu số', 'Số hồ sơ số hóa', 'Tổng hồ sơ', '%', ''], ['KTS-04', 'Số doanh nghiệp số', 'XA', 1, 'Đầu mối nhập trực tiếp', '', '', 'Doanh nghiệp', '']],
    '3_NGUON_QUYDINH': [['Mã chỉ tiêu', 'Mã VB', 'Số hiệu văn bản', 'Vị trí trong văn bản', 'Nguyên văn chỉ tiêu theo văn bản', 'Ngưỡng (nguyên văn)', 'Ngưỡng (số)', 'Đơn vị tính', 'Mốc hoàn thành (năm)', 'Cơ quan chủ trì đo lường (Trung ương)', 'Ghi chú', 'Tình trạng hiệu lực', 'Bị thay thế bởi (mã VB)', 'Ngày cập nhật'],
      ['CPS-01', 'VB01', '1266/QĐ-TTg', 'Phụ lục I', '100% hồ sơ được số hóa', 'Trên 95%', 95, '%', 2030, 'Bộ Tư pháp', 'x', 'Còn hiệu lực', ''], ['CPS-01', 'VB01', '1266/QĐ-TTg', 'Phụ lục II', '80% hồ sơ', '80%', '80', '%', '2027', 'Bộ Tư pháp', '', 'Hết hiệu lực', 'VB03']],
    '5_SOLIEU': [['SỐ LIỆU CHI TIẾT'], ['Mã chỉ tiêu', 'Mã đầu mối', 'Tên đầu mối', 'Nhóm', 'Kỳ báo cáo', 'Ngày chốt số liệu', 'Tử số', 'Mẫu số', 'Giá trị', 'Đơn vị tính', 'Nguồn số liệu', 'Người nhập', 'Ghi chú', 'Cách nhập', 'Thời điểm ghi nhận', 'Mã bản ghi'],
      ['CPS-01', 'DV02', 'Phòng Kinh tế', 'DV', 'Quý III/2026', new Date(2026, 8, 26), 1, 3, 33.3333, '%', '', 'Quản trị', '', 'Web app', new Date(2026, 8, 26, 10, 43, 47), 'SL-000003'],
      ['CPS-01', 'DV04', 'TTPVHCC', 'DV', 'Quý III/2026', new Date(2026, 8, 26), 3, 5, 60, '%', '', 'Quản trị', '', 'Web app', new Date(2026, 8, 26, 10, 43, 47), 'SL-000004']],
    '5X_LICHSU': [['LỊCH SỬ'], ['Mã chỉ tiêu', 'Mã đầu mối', 'Tên đầu mối', 'Nhóm', 'Kỳ báo cáo', 'Ngày chốt số liệu', 'Tử số', 'Mẫu số', 'Giá trị', 'Đơn vị tính', 'Nguồn số liệu', 'Người nhập', 'Ghi chú', 'Cách nhập', 'Thời điểm ghi nhận', 'Mã bản ghi', 'Thời điểm bị thay thế', 'Bị thay thế bởi (mã bản ghi)', 'Người thay thế', 'Lý do'],
      ['CPS-01', 'DV02', 'Phòng Kinh tế', 'DV', 'Quý III/2026', '30/09/2026', '18', '22', '81,82', '%', '', 'CV', 'DÒNG VÍ DỤ - xóa sau', 'Thủ công', '', 'SL-000001', '', 'SL-000003', 'dv02', 'x'],
      ['CPS-01', 'DV02', 'Phòng Kinh tế', 'DV', 'Quý III/2026', '30/09/2026', '1', '4', '25,5', '%', '', 'CV', '', 'Thủ công', '25/09/2026 08:00', 'SL-000002', new Date(2026, 8, 26, 10, 43, 47), 'SL-000003', 'dv02', 'Gửi lại']],
    BC_NHIEMVU: [['MaBanGhi', 'DonVi', 'Loai', 'Ma', 'VaiTroDonVi', 'KyBaoCao', 'NgayBaoCao', 'TrangThai', 'PhanTram', 'KetQua', 'VuongMac', 'SanPham', 'NguoiGui', 'ThoiDiem', 'TrangThaiDuyet', 'NguoiDuyet', 'ThoiDiemDuyet', 'GhiChuDuyet'],
      ['BC-000001', 'Trung tâm Phục vụ HCC', 'NV', 'NV02', 'Chủ trì', 'Quý III/2026', new Date(2026, 8, 28), 'Hoàn thành', 100, 'Xong', '', '', 'dv04', new Date(2026, 8, 28, 9, 21, 33), 'Chờ duyệt'],
      ['BC-000002', 'Trung tâm Phục vụ HCC', 'CT', 'CTX', 'Chủ trì', 'Quý III/2026', '', 'Hoàn thành', 100, 'x', '', '', 'dv04', '', 'Chờ duyệt']],
    BC_NHIEMVU_LICHSU: [['MaBanGhi', 'DonVi', 'Loai', 'Ma', 'VaiTroDonVi', 'KyBaoCao', 'NgayBaoCao', 'TrangThai', 'PhanTram', 'KetQua', 'VuongMac', 'SanPham', 'NguoiGui', 'ThoiDiem', 'TrangThaiDuyet', 'NguoiDuyet', 'ThoiDiemDuyet', 'GhiChuDuyet', 'ThoiDiemThayThe', 'NguoiThayThe', 'MaBanGhiMoi', 'LyDo']],
    CauHinh: [['BCT_SPREADSHEET', 'x'], ['Khóa', 'Giá trị', '', 'Mã lĩnh vực'], ['TenCoQuan', 'ỦY BAN NHÂN DÂN XÃ PHƯỚC HẢI'], ['SoNgayNhacHan', 5], ['ChiTinhSoLieuDaDuyet', 'Có'], ['KyHienTai', 'Quý III/2026'], ['EmailQuanTri', 'thu@gmail.com']],
    '0A_TAIKHOAN': [['TÀI KHOẢN'], ['Tên đăng nhập', 'Họ tên', 'Vai trò', 'Mã đầu mối', 'Mật khẩu (băm SHA-256)', 'Muối', 'Trạng thái', 'Lần đăng nhập cuối', 'Số lần sai liên tiếp', 'Khóa đến', 'Ghi chú', 'Email', 'Đơn vị (phân hệ nhiệm vụ)', 'Lĩnh vực phụ trách', 'Bắt buộc đổi mật khẩu'],
      ['quantri', 'Quản trị', 'QUANTRI', '', sha('m1' + 'Xacu1234'), 'm1', 'Hoạt động', '', 0, '', '', 'thu@gmail.com'], ['dv02', 'Phòng Kinh tế', 'NHAPLIEU', 'DV02', sha('m2' + 'Matkhau22'), 'm2', 'Hoạt động', '28/09/2026 09:31', 0, '', '', 'thu2@gmail.com', 'Phòng Kinh tế'],
      ['th01', 'Trường Mầm non Lộc An', 'DAUMOI', 'TH01', '', '', 'Khóa'], ['kiemduyet', 'Kiểm tra', 'KIEMDUYET', '', sha('x'), 'm4', 'Hoạt động'], ['lanhdao', 'Lãnh đạo', 'LANHDAO', '', sha('x'), 'm5', 'Hoạt động'], ['la', 'Vai lạ', 'XEMCHOI', '', '', '', 'Hoạt động']]
  };
}
// Như ChuyenDoiGas đọc: ngày của Sheets thành chữ ISO không múi giờ.
const ISO = (d) => { const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };
const phang = (m) => m.map((r) => r.map((v) => (v instanceof Date ? ISO(v) : v)));
function nguonThuan() { const n = nguon(), r = {}; Object.keys(n).forEach((k) => { r[k] = phang(n[k]); }); return r; }
const dich = (o) => ({ ...j(G), DM_VanBan: [], DM_ChiTieu: [], ChiTieu_PhanCong: [], ChiTieu_TrongBo: [], SoLieuChiTieu: [], SoLieuChiTieu_LichSu: [], NhiemVu: [], BaoCaoNhiemVu: [], BaoCaoNhiemVu_LichSu: [], NhatKy: [], DM_NguoiDung: [], ...o });
const kh = (b, o, n) => j(C.keHoach(b, n || nguonThuan(), dich(o)));

test('đọc sheet cũ: tự tìm dòng tiêu đề (có thể có dòng tựa phía trên), bỏ dòng trống, giữ số dòng; thiếu sheet hoặc thiếu tiêu đề thì báo rõ', () => {
  const d = j(C.docSheet([['TỰA'], ['Mã chỉ tiêu', 'Tên'], ['A', 'x'], ['', ''], ['B', 'y']], 'Mã chỉ tiêu'));
  assert.deepEqual(d.map((r) => [r['Mã chỉ tiêu'], r.__dong]), [['A', 3], ['B', 5]]);
  assert.throws(() => C.docSheet([['x']], 'Mã chỉ tiêu'), /không thấy cột "Mã chỉ tiêu"/); assert.throws(() => C.keHoach('nhiemVu', {}, dich()), /Thiếu sheet DM_NhiemVu/);
  const n = nguonThuan(); n['0A_TAIKHOAN'][1][4] = 'Mat khau'; assert.throws(() => C.keHoach('nguoiDung', n, dich()), /Sheet 0A_TAIKHOAN.*thiếu cột "Mật khẩu \(băm"/);
  assert.deepEqual(j(C.BUOC.map((b) => b.ma)), ['vanBan', 'keHoach', 'nguoiDung', 'donViDo', 'chiTieu', 'phanCong', 'nguonQuyDinh', 'soLieu', 'lichSuSoLieu', 'nhiemVu', 'baoCao', 'lichSuBaoCao', 'nhatKy', 'cauHinh']);
});

test('văn bản và kế hoạch: cấp, loại, hiệu lực; kế hoạch thành văn bản giao; đã có theo số ký hiệu thì không thêm', () => {
  const r = kh('vanBan'); assert.equal(r.nguon, 5); assert.equal(r.them.length, 5);
  const v = r.them[0]; assert.deepEqual([v.soKyHieu, v.ngayBanHanh, v.capBanHanh, v.coQuanBanHanh, v.loaiVanBan, v.tinhTrangHieuLuc], ['1266/QĐ-TTg', '2026-07-14', 'Trung ương', 'Thủ tướng Chính phủ', 'Quyết định', 'Còn hiệu lực']);
  assert.equal(r.them[1].tinhTrangHieuLuc, 'Dự thảo'); assert.deepEqual([r.them[2].soKyHieu, r.them[2].capBanHanh, r.them[2].loaiVanBan], ['09/KH-UBND', 'Xã', 'Kế hoạch']);
  assert.match(r.them[3].trichYeu, /KH92/); assert.ok(r.them.every((x) => !x.maVanBan));
  const co = r.them.map((x, i) => ({ ...x, maVanBan: 'VB-000' + i, tinhTrang: 'Hoạt động' })), r2 = kh('vanBan', { DM_VanBan: co }); assert.equal(r2.them.length, 0); assert.equal(r2.daCo, 5);
  const k = kh('keHoach', { DM_VanBan: co }); assert.deepEqual(k.them.map((x) => [x.maChuongTrinh, x.tenChuongTrinh, x.vanBanPheDuyet, x.linhVucCongTac]), [['KH77', 'Kế hoạch mới', 'VB-0004', 'CDS']]);
  assert.deepEqual(k.sua, [{ ma: 'KH09', thayDoi: { vanBanPheDuyet: 'VB-0002' } }, { ma: 'KH92', thayDoi: { vanBanPheDuyet: 'VB-0003' } }]);
});

test('tài khoản: giữ băm và muối, buộc đổi mật khẩu, KHÔNG chuyển email thử, tài khoản đã có thì giữ; vai lạ báo lỗi', () => {
  const r = kh('nguoiDung', { DM_NguoiDung: [{ maNguoiDung: 'ND-0001', tenDangNhap: 'quantri', email: 'that@x.vn' }] });
  assert.equal(r.daCo, 1); assert.deepEqual(r.them.map((u) => [u.tenDangNhap, u.vaiTro, u.danhSachDonVi, u.trangThai]), [['dv02', ['DONVI'], ['DV02'], 'Hoạt động'], ['th01', ['DONVI'], ['TH01'], 'Khóa'], ['kiemduyet', ['KIEMDUYET'], [], 'Hoạt động'], ['lanhdao', ['LANHDAO'], [], 'Hoạt động']]);
  const u = r.them[0]; assert.equal(u.phienBanBam, 1); assert.equal(u.muoi, 'm2'); assert.equal(u.matKhauBam, sha('m2Matkhau22')); assert.equal(u.batBuocDoiMatKhau, true); assert.ok(!u.email); assert.equal(r.loi[0].ma, 'la'); assert.match(r.loi[0].lyDo, /vai trò/i);
  assert.ok(r.canhBao.some((c) => /email/i.test(c))); assert.doesNotMatch(JSON.stringify([r.canhBao, r.loi]), /@|m2/);
});

test('chỉ tiêu: đơn vị đo còn thiếu được thêm; tần suất thành chu kỳ; phần không nhận ra giữ ở ghi chú', () => {
  const d = kh('donViDo'); assert.deepEqual(d.them.map((x) => [x.maDonViDo, x.tenDonViDo]), [['DOANH_NGHIEP', 'Doanh nghiệp']]); assert.equal(d.daCo, 1);
  const DVD = [...G.DM_DonViDo, ...d.them], r = kh('chiTieu', { DM_DonViDo: DVD }), a = r.them[0], b = r.them[1];
  assert.deepEqual([a.maChiTieu, a.donViTinh, a.chuKyBaoCao, a.donViChuTriTaiXa, a.donViPhoiHop, a.capDuLieu, a.loaiGiaTri, a.dinhNghiaMauSo], ['CPS-01', 'PT', 'Tháng', 'DV04', ['DV03'], 'Xã', 'TY_LE', 'Tổng hồ sơ']);
  assert.match(a.ghiChuKhacBiet, /Lưu ý[\s\S]*các cơ sở giáo dục/); assert.deepEqual([b.donViTinh, b.chuKyBaoCao, b.donViChuTriTaiXa, b.capDuLieu], ['DOANH_NGHIEP', '6 tháng', '', 'Trung ương']);
  const p = kh('phanCong', { DM_ChiTieu: r.them }); assert.deepEqual(p.them.map((x) => [x.maChiTieu, x.nhomDauMoiNhap, x.soDauMoiPhaiNop, x.cauHoiTuSo, x.cauHoiMauSo]), [['CPS-01', ['DV', 'TH'], 25, 'Số hồ sơ số hóa', 'Tổng hồ sơ'], ['KTS-04', ['XA'], 1, '', '']]); assert.ok(p.canhBao.some((c) => /23.*25/.test(c)));
});

test('nguồn quy định thành dòng của bộ CDS-HN: mã duy nhất, mục tiêu theo mốc, ghép sẵn chỉ tiêu', () => {
  const r = kh('nguonQuyDinh', { DM_ChiTieu: [{ maChiTieu: 'CPS-01' }] }), a = r.them[0], b = r.them[1];
  assert.deepEqual([a.maTrongBo, a.maBo, a.maGoc, a.maChiTieu, a.nhomTen, a.tinhTrangHieuLuc], ['CDS-HN:CPS-01.VB01', 'CDS-HN', 'CPS-01.VB01', 'CPS-01', '1266/QĐ-TTg', 'Còn hiệu lực']);
  assert.equal(b.maTrongBo, 'CDS-HN:CPS-01.VB01.2'); assert.equal(b.tinhTrangHieuLuc, 'Hết hiệu lực'); assert.match(b.ghiChu, /VB03/);
  assert.deepEqual(a.mucTieu.map((m) => [m.giaiDoan, m.nguyenVan, m.so]), [['2030', 'Trên 95%', 95]]);
  assert.deepEqual(j(T.SoLieuThuan.nguong(r.them, 2027, 'Càng cao càng tốt')), { nam: 2030, so: 95, nguon: 'CDS-HN:CPS-01.VB01' });
});

test('số liệu, lịch sử: kỳ theo tên, số kiểu Việt Nam, bỏ dòng ví dụ, mã trùng thì cấp mã mới', () => {
  const CT = [{ maChiTieu: 'CPS-01' }], r = kh('soLieu', { DM_ChiTieu: CT }), a = r.them[0];
  assert.deepEqual([a.maBanGhi, a.maChiTieu, a.maDauMoi, a.kyBaoCao, a.ngayChotSoLieu, a.tuSo, a.mauSo, a.thoiDiemGhiNhan, a.cachNhap], ['SL-000003', 'CPS-01', 'DV02', 'Q3-2026', '2026-09-26', 1, 3, '2026-09-26T10:43:47+07:00', 'Web app']);
  assert.ok(!kh('soLieu', { DM_ChiTieu: CT, SoLieuChiTieu: [{ maBanGhi: 'SL-000003', maChiTieu: 'X', maDauMoi: 'Y', kyBaoCao: 'Q4-2026' }] }).them[0].maBanGhi);
  assert.equal(kh('soLieu', { DM_ChiTieu: CT, SoLieuChiTieu: [{ ...a, maBanGhi: 'SL-000099' }] }).daCo, 1);
  const l = kh('lichSuSoLieu', { DM_ChiTieu: CT }); assert.equal(l.them.length, 1); assert.deepEqual([l.them[0].giaTri, l.them[0].thoiDiemGhiNhan, l.them[0].lyDo], [25.5, '2026-09-25T08:00:00+07:00', 'Gửi lại']);
  assert.match(l.boQua[0].lyDo, /ví dụ/i); assert.equal(kh('lichSuSoLieu', { DM_ChiTieu: CT, SoLieuChiTieu_LichSu: l.them }).them.length, 0);
  assert.match(kh('soLieu').loi[0].lyDo, /CPS-01/);
});

test('nhiệm vụ: giữ mã, đồng chủ trì, đơn vị ngoài danh mục, hạn gốc thành chu kỳ, bỏ email thử, dòng hỏng báo lỗi', () => {
  const VB = [{ maVanBan: 'VB-0002', soKyHieu: '09/KH-UBND' }, { maVanBan: 'VB-0003', soKyHieu: 'KH92' }];
  const r = kh('nhiemVu', { DM_VanBan: VB, DM_NguoiDung: [{ maNguoiDung: 'ND-0001', tenDangNhap: 'quantri', vaiTro: ['CHUYENVIEN'], linhVucPhuTrach: ['CCHC'], trangThai: 'Hoạt động', email: 'that@x.vn' }] }), a = r.them[0], b = r.them[1];
  assert.deepEqual([a.maNhiemVu, a.tenNhiemVu, a.linhVucThucHien, a.chuongTrinhLienQuan, a.vanBanGiaoNhiemVu, a.coQuanChuTri, a.coQuanPhoiHop, a.thoiHanThucHien, a.chuKyHan, a.nguon, a.nhapTu, a.trangThaiXacNhan, a.trangThai], ['NV01', 'Kiểm tra CCHC; Đề án 06', 'CCHC', 'KH09', 'VB-0002', 'DV03', ['DV01', 'DV02'], '2026-12-31', 'Quý', 'KE_HOACH', 'chuyen_doi', 'da_xac_nhan', 'CHUA_TRIEN_KHAI']);
  assert.equal(a.chuyenVien, 'ND-0001'); assert.equal(a.emailPhuTrach, 'that@x.vn'); assert.equal(a.sanPhamDauRa, 'Kế hoạch; Báo cáo'); assert.match(a.noiDung, /Thông báo số 17/);
  assert.deepEqual([b.coQuanChuTri, b.coQuanPhoiHop, b.trangThai, b.phanTram, b.ketQua, b.thoiHanThucHien, b.chuKyHan, b.thoiHanGoc], ['DV04', ['DV03', 'TH01', 'AP01'], 'HOAN_THANH', 100, 'Xong', '2026-06-01', '', 'Thường xuyên']);
  assert.match(b.noiDung, /Đồng chủ trì.*PVHXH/); assert.match(b.noiDung, /Sở KHCN/); assert.equal(b.hoanThanhLuc, '2026-09-28T09:21:33+07:00'); assert.equal(b.emailPhuTrach, '');
  assert.ok(r.canhBao.some((c) => /1 nhiệm vụ.*Kết quả ghi "Hoàn thành".*NV04/.test(c))); assert.equal(r.them[2].trangThai, 'CHUA_TRIEN_KHAI');
  assert.equal(r.them.length, 3); assert.equal(r.loi[0].ma, 'NV03'); assert.match(r.loi[0].lyDo, /lĩnh vực.*XYZ/i); assert.match(r.loi[0].lyDo, /35\/13\/2026/); assert.match(r.loi[0].lyDo, /chủ trì/);
  assert.ok(r.canhBao.some((c) => /1 nhiệm vụ.*nhiều đơn vị chủ trì/.test(c)));
  assert.equal(kh('nhiemVu', { DM_VanBan: VB, NhiemVu: r.them }).daCo, 3); assert.deepEqual(kh('nhiemVu', { DM_VanBan: VB, NhiemVu: [{ ...a, tenNhiemVu: 'Đã sửa' }, b] }).khac, ['NV01']);
  const dai = nguonThuan(); dai.DM_NhiemVu[1][3] = 'Câu một rất dài. '.repeat(40); const d = kh('nhiemVu', { DM_VanBan: VB }, dai).them[0]; assert.ok(d.tenNhiemVu.length <= 300); assert.ok(d.noiDung.includes('Câu một rất dài. Câu một'));
});

test('báo cáo tiến độ: đơn vị theo tên cũ, trạng thái duyệt; loại khác nhiệm vụ thì bỏ qua có lý do', () => {
  const r = kh('baoCao', { NhiemVu: [{ maNhiemVu: 'NV02', coQuanChuTri: 'DV04' }] });
  assert.deepEqual(r.them.map((x) => [x.maBanGhi, x.donVi, x.ma, x.vaiTroDonVi, x.kyBaoCao, x.trangThai, x.trangThaiDuyet, x.thoiDiem]), [['BC-000001', 'DV04', 'NV02', 'Chủ trì', 'Q3-2026', 'HOAN_THANH', 'CHO_DUYET', '2026-09-28T09:21:33+07:00']]);
  assert.equal(r.boQua[0].ma, 'BC-000002'); assert.match(r.boQua[0].lyDo, /CTX/); assert.match(kh('baoCao').loi[0].lyDo, /NV02/);
});

test('nhật ký: gộp ba nguồn, mã cố định nên chạy lại không trùng, gắn được vào nhiệm vụ', () => {
  const r = kh('nhatKy'); assert.equal(r.nguon, 4); assert.equal(r.them.length, 4); assert.equal(new Set(r.them.map((x) => x.maNhatKy)).size, 4);
  const s = r.them.find((x) => /NhapExcel_CapNhat/.test(x.canCu)); assert.deepEqual([s.hanhDong, s.bang, s.ma, s.thoiGian], ['SUA', 'NhiemVu', 'NV01', '2026-07-05T22:31:00+07:00']);
  assert.deepEqual(JSON.parse(s.truocKhiSua), { PhanTram: '0' }); assert.deepEqual(JSON.parse(s.sauKhiSua), { giaTri: 'chữ thường' });
  assert.equal(r.them.find((x) => /DangNhap/.test(x.canCu)).hanhDong, 'DANG_NHAP'); assert.equal(r.them.find((x) => x.ma === 'CPS-01').bang, 'ChiTieu_TrongBo'); assert.equal(kh('nhatKy', { NhatKy: r.them }).daCo, 4);
});

test('cấu hình: chỉ chuyển ba khóa quy tắc, không đụng email quản trị và kỳ hiện tại', () => {
  const r = kh('cauHinh'); assert.deepEqual(r.sua, [{ ma: 'soNgayNhacHan', thayDoi: { giaTri: '5' } }, { ma: 'chiTinhSoLieuDaDuyet', thayDoi: { giaTri: 'Có' } }]);
});

test('mọi bản ghi sinh ra đều qua được kiểm tra sơ đồ', () => {
  const d = dich({ DM_DonViDo: [...G.DM_DonViDo, ...kh('donViDo').them], DM_ChiTieu: [{ maChiTieu: 'CPS-01' }, { maChiTieu: 'KTS-04' }], NhiemVu: [{ maNhiemVu: 'NV02', coQuanChuTri: 'DV04' }], DM_VanBan: [] }), tc = {};
  Object.keys(d).forEach((b) => { if (T.SoDo.BANG[b]) tc[b] = d[b].map((r) => r[T.SoDo.khoaChinh(b)]); });
  for (const b of C.BUOC) { const r = C.keHoach(b.ma, nguonThuan(), d), kc = T.SoDo.khoaChinh(b.bang); for (const x of r.them) { const k = T.Bang.kiemTra(b.bang, { [kc]: 'TAM', ...x }, { thamChieu: tc }); assert.deepEqual(j(k.loi), [], b.ma + ' ' + JSON.stringify(x)); } }
});

// ----- Lớp kết nối -----
function dungGas() {
  const ctx = taiTatCa(); const p = ctx.PropertiesService.getScriptProperties(); p.setProperty('GOOGLE_CLIENT_ID', 'CID');
  ctx.ThietLap.thietLapLanDau({ emailQuanTri: 'qt@gmail.com' });
  const ss = ctx.SpreadsheetApp.create('HTTD_2_0'), n = nguon(); Object.keys(n).forEach((k) => { ss.insertSheet(k).rows = n[k]; });
  const H = ctx.ChuyenDoiGas.HANDLERS, qt = { maNguoiDung: 'ND-0001', email: 'qt@gmail.com', vaiTro: ['QUANTRI'], danhSachDonVi: [] };
  return { ctx, ss, qt, K: ctx.KhoDuLieu, goi: (a, d) => j(H['chuyenDoi.' + a](d || {}, qt)) };
}

test('nguồn: nhận đường dẫn hoặc mã file, kiểm đúng file HTTD 2.0, chỉ quản trị; chưa đặt thì báo rõ', () => {
  const { ctx, ss, goi } = dungGas(), lac = ctx.SpreadsheetApp.create('File khác');
  assert.equal(goi('doc').coNguon, false); assert.throws(() => goi('chay', { buoc: 'nhiemVu', thu: true }), (e) => e.ma === 'CHUA_THIET_LAP');
  assert.throws(() => goi('datNguon', { nguon: lac.getId() }), (e) => e.ma === 'DU_LIEU_KHONG_HOP_LE' && /DM_NhiemVu/.test(e.thongBao)); assert.throws(() => goi('datNguon', { nguon: 'khong-co' }), (e) => e.ma === 'DU_LIEU_KHONG_HOP_LE');
  const kq = goi('datNguon', { nguon: 'https://docs.google.com/spreadsheets/d/' + ss.getId() + '/edit?gid=0#gid=0' }); assert.equal(kq.tenNguon, 'HTTD_2_0'); assert.equal(goi('doc').coNguon, true);
  assert.doesNotMatch(JSON.stringify(goi('doc')), new RegExp(ss.getId())); assert.deepEqual(j(ctx.PhanQuyen.BANG['chuyenDoi.chay']), ['QUANTRI']);
});

test('chạy thử không ghi gì; chuyển thật đủ các bước, ghi biên bản, chạy lại không nhân đôi; file cũ không bị sửa', () => {
  const { ctx, ss, K, goi } = dungGas(); goi('datNguon', { nguon: ss.getId() }); const cu = JSON.stringify(ss.getSheets().map((s) => s.rows));
  const dem = () => ['NhiemVu', 'DM_VanBan', 'DM_NguoiDung', 'SoLieuChiTieu', 'NhatKy'].map((b) => { K._xoaCache(b); return K.docBang(b).length; }), truoc = dem();
  const t = goi('chay', { buoc: 'nhiemVu', thu: true }); assert.equal(t.nguon, 4); assert.equal(t.soThem, 3); assert.deepEqual(dem(), truoc); assert.equal(K.docBang('DoiChieuChuyenDoi').length, 0);
  const kq = {}; for (const b of goi('doc').buoc) kq[b.ma] = goi('chay', { buoc: b.ma });
  for (const m of ['vanBan', 'keHoach', 'donViDo', 'chiTieu', 'phanCong', 'nguonQuyDinh', 'soLieu', 'lichSuSoLieu', 'baoCao', 'lichSuBaoCao', 'nhatKy', 'cauHinh']) assert.equal(kq[m].ketQua, 'DAT', m + ' ' + JSON.stringify(kq[m]));
  assert.equal(kq.nhiemVu.ketQua, 'LECH'); assert.match(kq.nhiemVu.loi[0].lyDo, /XYZ/); assert.equal(kq.nguoiDung.ketQua, 'LECH');
  assert.deepEqual(j(K.docBang('NhiemVu').map((n) => n.maNhiemVu)), ['NV01', 'NV02', 'NV04']); assert.equal(K.docBang('NhiemVu')[0].vanBanGiaoNhiemVu, K.docBang('DM_VanBan').find((v) => v.soKyHieu === '09/KH-UBND').maVanBan);
  const th = K.docBang('TongHopChiTieuKy').find((x) => x.maChiTieu === 'CPS-01'); assert.deepEqual([th.kyBaoCao, th.tongTuSo, th.tongMauSo, th.giaTriToanXa], ['Q3-2026', 4, 8, 50]); assert.equal(K.docBang('TongHopNhiemVuKy').length, 1);
  assert.equal(K.docCauHinh().soNgayNhacHan, '5'); assert.equal(K.docCauHinh().emailQuanTri, 'qt@gmail.com');
  const sau = dem(); for (const b of goi('doc').buoc) assert.equal(goi('chay', { buoc: b.ma }).soThem, 0, b.ma); const sau2 = dem(); assert.deepEqual(sau2.slice(0, 4), sau.slice(0, 4));
  const bb = goi('doc').buoc.find((b) => b.ma === 'soLieu').bienBan; assert.equal(bb.ketQua, 'DAT'); assert.equal(bb.nguon, '2'); assert.equal(JSON.stringify(ss.getSheets().map((s) => s.rows)), cu);
  assert.doesNotMatch(JSON.stringify(K.docBang('DoiChieuChuyenDoi')), /thu\d?@gmail/); assert.deepEqual(j(ctx.ToanVen.kiemTra({ NhiemVu: K.docBang('NhiemVu'), DM_DonVi: K.docBang('DM_DonVi'), DM_VanBan: K.docBang('DM_VanBan') })), []);
});

test('Bộ chỉ tiêu ở file riêng: các bước chỉ tiêu đọc file đó, thiếu sheet thì dùng file chính', () => {
  const { ctx, ss, goi } = dungGas(), bct = ctx.SpreadsheetApp.create('BCT'); bct.insertSheet('2_DM_CHITIEU').rows = nguon()['2_DM_CHITIEU'].slice(0, 2);
  goi('datNguon', { nguon: ss.getId(), boChiTieu: bct.getId() }); assert.equal(goi('chay', { buoc: 'chiTieu', thu: true }).nguon, 1); assert.equal(goi('chay', { buoc: 'phanCong', thu: true }).nguon, 2);
});

test('đăng nhập bằng mật khẩu HTTD 2.0 sau khi chuyển; đổi mật khẩu xong thì băm theo cách mới', () => {
  const { ctx, ss, K, goi } = dungGas(); goi('datNguon', { nguon: ss.getId() }); goi('chay', { buoc: 'nguoiDung' });
  const X = ctx.XacThuc.HANDLERS; assert.throws(() => X['xacThuc.dangNhapMatKhau']({ tenDangNhap: 'dv02', matKhau: 'sai' }), (e) => e.ma === 'KHONG_CO_QUYEN');
  const kq = X['xacThuc.dangNhapMatKhau']({ tenDangNhap: 'dv02', matKhau: 'Matkhau22' }); assert.equal(kq.batBuocDoiMatKhau, true);
  const nd = K.docBang('DM_NguoiDung').find((u) => u.tenDangNhap === 'dv02'); X['xacThuc.doiMatKhau']({ matKhauCu: 'Matkhau22', matKhauMoi: 'MoiHon123' }, { maNguoiDung: nd.maNguoiDung, email: '', vaiTro: ['DONVI'], maPhien: kq.maPhien || 'x' });
  K._xoaCache('DM_NguoiDung'); const m = K.timDong('DM_NguoiDung', nd.maNguoiDung); assert.equal(m.phienBanBam, 2); assert.ok(X['xacThuc.dangNhapMatKhau']({ tenDangNhap: 'dv02', matKhau: 'MoiHon123' }));
});

test('các công thức băm cũ thường gặp đều được thử; phiên bản 2 không chấp nhận băm cũ', () => {
  const M = T.MatKhau; for (const s of ['m' + 'p', 'p' + 'm', 'm:p', 'p:m', 'm::p', 'p::m', 'm|p', 'p|m', 'm$p']) assert.ok(M.khop('p', 'm', sha(s), sha, 1), s);
  let h = 'p'; for (let i = 0; i < 1000; i++) h = sha(h + 'm'); assert.ok(M.khop('p', 'm', h, sha, 1)); assert.ok(!M.khop('p', 'm', sha('mp'), sha, 2)); assert.ok(!M.khop('x', 'm', sha('mp'), sha, 1)); assert.ok(!M.khop('p', 'm', '', sha, 1));
});

test('dọn dữ liệu thử: nhiệm vụ "[Thử]" cùng báo cáo, yêu cầu, minh chứng liên quan thành Xóa mềm; việc thật không đụng', () => {
  const { K, goi, qt } = dungGas(); const nv = (t) => ({ tenNhiemVu: t, nguon: 'THUONG_XUYEN', trangThai: 'CHUA_TRIEN_KHAI', coQuanChuTri: 'DV03' });
  const m = K.ghiLo('NhiemVu', { them: [nv('[Thử] A'), nv('Việc thật'), nv(' [thử] B')] }, qt, 'x', { capMa: true }).maThem;
  K.ghiLo('BaoCaoNhiemVu', { them: [{ ma: m[0], donVi: 'DV03', kyBaoCao: 'Q4-2026' }, { ma: m[1], donVi: 'DV03', kyBaoCao: 'Q4-2026' }] }, qt, 'x', { capMa: true });
  assert.equal(goi('doc').soThu, 2); const t = goi('donThu', { thu: true }); assert.equal(t.soNhiemVu, 2); assert.equal(t.soLienQuan, 1); assert.equal(K.docBang('NhiemVu').length, 3);
  goi('donThu'); assert.deepEqual(j(K.docBang('NhiemVu').map((n) => n.tenNhiemVu)), ['Việc thật']); assert.equal(K.docBang('BaoCaoNhiemVu').length, 1); assert.equal(goi('doc').soThu, 0);
});

test('chạy thử tất cả: mô phỏng lần lượt từng bước trong bộ nhớ nên bước sau thấy kết quả bước trước, không ghi gì', () => {
  const { ss, K, goi } = dungGas(); goi('datNguon', { nguon: ss.getId() }); const truoc = K.docBang('NhatKy').length;
  const kq = goi('thuTatCa').buoc, theo = Object.fromEntries(kq.map((b) => [b.ma, b])); assert.equal(kq.length, 14);
  assert.deepEqual([theo.phanCong.soThem, theo.nguonQuyDinh.soThem, theo.soLieu.soThem, theo.baoCao.soThem, theo.keHoach.soThem], [2, 2, 2, 1, 1]); assert.deepEqual(theo.phanCong.loi, []); assert.equal(theo.nhiemVu.loi.length, 1);
  assert.equal(K.docBang('NhatKy').length, truoc); assert.equal(K.docBang('DM_ChiTieu').length, 0);
});

test('đặt mật khẩu tạm hàng loạt: mỗi lần tối đa 10 người, không tự đặt lại cho mình, đăng nhập được bằng mật khẩu tạm', () => {
  const { ctx, ss, K, qt, goi } = dungGas(); goi('datNguon', { nguon: ss.getId() }); goi('chay', { buoc: 'nguoiDung' });
  const N = ctx.DanhMucGas.HANDLERS['nguoiDung.datLaiHangLoat'], ds = K.docBang('DM_NguoiDung').filter((u) => u.maNguoiDung !== qt.maNguoiDung).map((u) => u.maNguoiDung), kq = j(N({ ds }, qt)).ds;
  assert.equal(kq.length, ds.length); const d2 = kq.find((x) => x.tenDangNhap === 'dv02'); assert.deepEqual(Object.keys(d2).sort(), ['donVi', 'hoTen', 'maNguoiDung', 'matKhauTam', 'tenDangNhap']); assert.equal(new Set(kq.map((x) => x.matKhauTam)).size, kq.length);
  assert.equal(ctx.XacThuc.HANDLERS['xacThuc.dangNhapMatKhau']({ tenDangNhap: 'dv02', matKhau: d2.matKhauTam }).batBuocDoiMatKhau, true);
  assert.throws(() => N({ ds: [qt.maNguoiDung] }, qt), (e) => e.ma === 'DU_LIEU_KHONG_HOP_LE' && /chính mình/.test(e.thongBao)); assert.throws(() => N({ ds: Array(11).fill('ND-0002') }, qt), (e) => /10/.test(e.thongBao)); assert.throws(() => N({ ds: ['ND-9999'] }, qt), (e) => e.ma === 'KHONG_TIM_THAY');
  assert.ok(!JSON.stringify(K.docBang('NhatKy')).includes(d2.matKhauTam)); assert.deepEqual(j(ctx.PhanQuyen.BANG['nguoiDung.datLaiHangLoat']), ['QUANTRI']);
});

// ----- Lỗi do lần soát độc lập ngày 23/12/2026 tìm ra -----
const dongSL = (n, ma, dm, tu, mau) => { const r = n['5_SOLIEU'][2].slice(); r[1] = dm; r[6] = tu; r[7] = mau; r[8] = tu / mau * 100; r[15] = ma; return r; };

test('mã cấp mới không trùng mã ghi sẵn của dòng khác trong cùng lô', () => {
  const { K, qt } = dungGas(); K.themDong('DM_ChiTieu', { maChiTieu: 'CPS-01', tenChiTieu: 'x', chieuDanhGia: 'Càng cao càng tốt' }, qt);
  const d = (o) => ({ maChiTieu: 'CPS-01', kyBaoCao: 'Q3-2026', ...o }), r = K.ghiLo('SoLieuChiTieu', { them: [d({ maDauMoi: 'DV01' }), d({ maDauMoi: 'DV02', maBanGhi: 'SL-000001' }), d({ maDauMoi: 'DV04', maBanGhi: 'SL-000007' })] }, qt, 'x', { capMa: true });
  assert.equal(new Set(r.maThem).size, 3); assert.equal(K.docBang('SoLieuChiTieu').find((s) => s.maDauMoi === 'DV01').maBanGhi, 'SL-000008');
});

test('lịch sử trỏ đúng bản ghi hiện hành cùng chỉ tiêu, đầu mối, kỳ dù bản ghi được cấp mã mới; không có thì để trống', () => {
  const { ss, K, goi, qt } = dungGas(); goi('datNguon', { nguon: ss.getId() }); ['vanBan', 'donViDo', 'chiTieu', 'phanCong'].forEach((b) => goi('chay', { buoc: b }));
  K.ghiLo('SoLieuChiTieu', { them: [{ maBanGhi: 'SL-000003', maChiTieu: 'KTS-04', maDauMoi: 'DV03', kyBaoCao: 'Q4-2026', giaTri: 5 }] }, qt, 'x', { capMa: true });
  goi('chay', { buoc: 'soLieu' }); goi('chay', { buoc: 'lichSuSoLieu' }); const l = K.docBang('SoLieuChiTieu_LichSu')[0], h = K.docBang('SoLieuChiTieu').find((s) => s.maChiTieu === 'CPS-01' && s.maDauMoi === 'DV02');
  assert.notEqual(h.maBanGhi, 'SL-000003'); assert.equal(l.biThayTheBoi, h.maBanGhi);
  assert.equal(kh('lichSuSoLieu', { DM_ChiTieu: [{ maChiTieu: 'CPS-01' }] }).them[0].biThayTheBoi, '');
  const n = nguonThuan(); n.BC_NHIEMVU_LICHSU.push([...n.BC_NHIEMVU[1], '2026-09-29T08:00:00', 'dv04', 'BC-000001', 'Gửi lại']);
  const NV = [{ maNhiemVu: 'NV02', coQuanChuTri: 'DV04' }]; assert.equal(kh('lichSuBaoCao', { NhiemVu: NV, BaoCaoNhiemVu: [{ maBanGhi: 'BC-000009', ma: 'NV02', donVi: 'DV04', kyBaoCao: 'Q3-2026' }] }, n).them[0].maBanGhiMoi, 'BC-000009');
});

test('dòng nguồn thiếu mã, trùng khóa khác số, trùng mã đều vào danh sách lỗi; trùng y hệt thì bỏ qua có lý do', () => {
  const CT = [{ maChiTieu: 'CPS-01' }], n = nguonThuan(); n['5_SOLIEU'].push(['', 'DV05', '', 'DV', 'Quý III/2026', '', 7, 9, 77.8]); let r = kh('soLieu', { DM_ChiTieu: CT }, n);
  assert.equal(r.nguon, 3); assert.equal(r.them.length, 2); assert.match(r.loi[0].ma, /5_SOLIEU dòng 5/); assert.match(r.loi[0].lyDo, /Mã chỉ tiêu/);
  const n2 = nguonThuan(); n2['5_SOLIEU'].push(phang([dongSL(nguon(), 'SL-000010', 'DV02', 2, 3)])[0], n2['5_SOLIEU'][3].slice()); r = kh('soLieu', { DM_ChiTieu: CT }, n2);
  assert.equal(r.them.length, 2); assert.equal(r.loi.length, 1); assert.match(r.loi[0].lyDo, /DV02.*Q3-2026.*khác số/); assert.equal(r.boQua.length, 1); assert.match(r.boQua[0].lyDo, /lặp lại/i);
  assert.equal(kh('soLieu', { DM_ChiTieu: CT, SoLieuChiTieu: r.them }, n2).loi.length, 1);
  const n3 = nguonThuan(); n3.DM_NhiemVu.push(n3.DM_NhiemVu[4].slice(), [...n3.DM_NhiemVu[1]]); n3.DM_NhiemVu[6][3] = 'Việc khác hẳn'; r = kh('nhiemVu', { DM_VanBan: [] }, n3);
  assert.equal(r.them.length, 3); assert.ok(r.loi.some((x) => x.ma === 'NV01' && /trùng mã/i.test(x.lyDo))); assert.ok(r.boQua.some((x) => x.ma === 'NV04'));
  const n4 = nguonThuan(); n4.CauHinh.push(['', '', '', 'CCHC']); n4.NhatKy_HeThong.push(['', 'a', 'b']); assert.equal(kh('cauHinh', {}, n4).loi.length, 0); r = kh('nhatKy', {}, n4); assert.equal(r.loi.length, 0); assert.equal(r.boQua.length, 1);
});

test('dòng không đúng sơ đồ bị báo lỗi ngay từ lúc chạy thử, không làm hỏng cả bước khi ghi thật', () => {
  const { ss, goi, K } = dungGas(); ss.getSheetByName('DM_NhiemVu').rows[1][17] = 'x'.repeat(49900); goi('datNguon', { nguon: ss.getId() });
  const t = goi('thuTatCa').buoc.find((b) => b.ma === 'nhiemVu'); assert.ok(t.loi.some((x) => x.ma === 'NV01' && /quá dài/.test(x.lyDo)));
  ['vanBan', 'keHoach', 'nhiemVu'].forEach((b) => goi('chay', { buoc: b })); assert.deepEqual(j(K.docBang('NhiemVu').map((x) => x.maNhiemVu)), ['NV02', 'NV04']);
});

test('số liệu nhập trước lần chuyển đầu khác HTTD 2.0: biên bản ghi LỆCH cho tới khi dọn; sửa sau khi chuyển thì không', () => {
  const { ss, K, goi, qt } = dungGas(); goi('datNguon', { nguon: ss.getId() }); ['donViDo', 'chiTieu'].forEach((b) => goi('chay', { buoc: b }));
  K.ghiLo('ChiTieu_PhanCong', { them: [{ maChiTieu: 'CPS-01', nhomDauMoiNhap: ['DV'], cachTongHop: 'Cộng dồn' }] }, qt, 'x', { capMa: true });
  K.ghiLo('SoLieuChiTieu', { them: [{ maChiTieu: 'CPS-01', maDauMoi: 'DV02', kyBaoCao: 'Q3-2026', tuSo: 9, mauSo: 9, giaTri: 100 }] }, qt, 'x', { capMa: true });
  assert.ok(goi('thuTatCa').buoc.find((b) => b.ma === 'soLieu').canhBao.some((c) => /có sẵn.*khác/i.test(c))); assert.equal(goi('doc').soSoLieuTruoc, 2);
  let r = goi('chay', { buoc: 'soLieu' }); assert.equal(r.ketQua, 'LECH'); assert.equal(goi('chay', { buoc: 'soLieu' }).ketQua, 'LECH'); assert.equal(goi('chay', { buoc: 'phanCong' }).ketQua, 'LECH');
  assert.ok(goi('donThu', { soLieu: true }).soSoLieu >= 3); for (const b of ['phanCong', 'soLieu']) assert.equal(goi('chay', { buoc: b }).ketQua, 'DAT', b); assert.deepEqual(j(K.docBang('SoLieuChiTieu').map((s) => s.tuSo)).sort(), [1, 3]);
  const { ss: s2, K: K2, goi: g2, qt: q2 } = dungGas(); g2('datNguon', { nguon: s2.getId() }); ['donViDo', 'chiTieu'].forEach((b) => g2('chay', { buoc: b }));
  K2.ghiLo('SoLieuChiTieu', { them: [{ maChiTieu: 'CPS-01', maDauMoi: 'DV02', kyBaoCao: 'Q3-2026', tuSo: 9, mauSo: 9, giaTri: 100 }] }, q2, 'x', { capMa: true });
  assert.equal(g2('donThu', { thu: true, soLieu: true }).soSoLieu, 1); assert.equal(K2.docBang('SoLieuChiTieu').length, 1); g2('donThu', { soLieu: true }); assert.equal(K2.docBang('SoLieuChiTieu').length, 0);
  assert.equal(g2('chay', { buoc: 'phanCong' }).ketQua, 'DAT'); assert.equal(g2('chay', { buoc: 'soLieu' }).ketQua, 'DAT'); assert.equal(K2.docBang('SoLieuChiTieu').length, 2);
  K2.capNhatDong('SoLieuChiTieu', K2.docBang('SoLieuChiTieu')[0].maBanGhi, { tuSo: 2 }, q2); r = g2('chay', { buoc: 'soLieu' }); assert.equal(r.ketQua, 'DAT'); assert.equal(r.soKhac, 1);
  assert.equal(g2('doc').soSoLieuTruoc, 0); assert.throws(() => g2('donThu', { soLieu: true }), (e) => /đã chuyển/i.test(e.thongBao)); assert.equal(K2.docBang('SoLieuChiTieu').length, 2);
});

test('tài khoản: chỉ trạng thái "Hoạt động" mới mở, mọi cách ghi khác đều Khóa và có cảnh báo', () => {
  const n = nguonThuan(), D = n['0A_TAIKHOAN']; D[3][6] = 'Khoá'; [['a1', 'Đã khoá'], ['a2', 'Khóa'.normalize('NFD')], ['a3', 'Ngừng sử dụng'], ['a4', ''], ['a5', 'hoạt động '.normalize('NFD')]].forEach(([t, tt], i) => D.push([t, t, 'DAUMOI', 'AP0' + (i + 1), '', '', tt]));
  const r = kh('nguoiDung', {}, n), tt = Object.fromEntries(r.them.map((u) => [u.tenDangNhap, u.trangThai])); assert.deepEqual([tt.dv02, tt.a1, tt.a2, tt.a3, tt.a4, tt.a5], ['Khóa', 'Khóa', 'Khóa', 'Khóa', 'Khóa', 'Hoạt động']);
  assert.ok(r.canhBao.some((c) => /trạng thái/i.test(c) && /a3/.test(c) && /a4/.test(c) && !/a1/.test(c)));
});

test('nhật ký cũ về tài khoản, mật khẩu, PIN: giữ dòng nhưng bỏ giá trị trước, sau', () => {
  const n = nguonThuan(), b = sha('m1Xacu1234'); n['4_NHATKY'].push(['2026-08-29T08:00:00', 'cv', '0A_TAIKHOAN', 'E3', 'Sửa', 'quantri', b, 'moi', 'PIN 2468']);
  n.NhatKy_HeThong.push(['06/07/2026 08:00:00', 'x', 'y', 'QuanTri', 'DatPin', 'PhanQuyen:dv02', '', '4321'], ['06/07/2026 08:00:01', 'x', 'y', 'QuanTri', 'Sua', 'DM_NhiemVu:NV01', '', '{"ghiChu":"' + b + '"}']);
  const s = JSON.stringify(kh('nhatKy', {}, n).them); assert.equal(kh('nhatKy', {}, n).them.length, 7); assert.ok(!s.includes(b)); assert.doesNotMatch(s, /4321|2468/); assert.match(s, /không chuyển/);
});

test('văn bản trùng số ký hiệu nhưng khác năm ban hành là hai văn bản', () => {
  const co = [{ maVanBan: 'VB-0001', soKyHieu: '09/KH-UBND', ngayBanHanh: '2025-01-10' }], r = kh('vanBan', { DM_VanBan: co }); assert.ok(r.them.some((v) => v.soKyHieu === '09/KH-UBND' && v.ngayBanHanh === '2026-01-08'));
  const ca = [...co, { maVanBan: 'VB-0002', soKyHieu: '09/KH-UBND', ngayBanHanh: '2026-01-08' }]; assert.equal(kh('vanBan', { DM_VanBan: ca }).them.length, 4); assert.equal(kh('nhiemVu', { DM_VanBan: ca }).them[0].vanBanGiaoNhiemVu, 'VB-0002');
  assert.equal(kh('vanBan', { DM_VanBan: [{ maVanBan: 'VB-0001', soKyHieu: '09/KH-UBND', ngayBanHanh: '' }] }).them.length, 4);
});

test('chạy lại bước cấu hình không đè giá trị đã sửa trong HTTD 3.0; phân công nhập thẳng cho nhiều đầu mối bị báo lỗi', () => {
  const { ss, K, goi, qt } = dungGas(); goi('datNguon', { nguon: ss.getId() }); goi('chay', { buoc: 'cauHinh' }); K.capNhatDong('CauHinh', 'soNgayNhacHan', { giaTri: '10' }, qt);
  assert.equal(goi('chay', { buoc: 'cauHinh' }).ketQua, 'DAT'); assert.equal(K.docCauHinh().soNgayNhacHan, '10');
  const n = nguonThuan(); n['2B_PHANCONG'][3][2] = 'DV'; assert.match(kh('phanCong', { DM_ChiTieu: [{ maChiTieu: 'CPS-01' }, { maChiTieu: 'KTS-04' }] }, n).loi[0].lyDo, /một đầu mối/);
});
