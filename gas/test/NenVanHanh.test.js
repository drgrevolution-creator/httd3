// Nền vận hành (23/12/2026): lỗi chỉ lộ ra khi hệ thống chạy lâu hoặc nhiều người dùng cùng lúc.
const test = require('node:test');
const assert = require('node:assert/strict');
const { taiTatCa } = require('./_moiTruong');

const j = (x) => JSON.parse(JSON.stringify(x));
function goi(ctx, yeuCau) { return JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(yeuCau) } }).getContent()); }
const PHIEN = { maNguoiDung: 'ND-0001', email: 'qt@gmail.com', vaiTro: ['QUANTRI', 'CHUYENVIEN'], danhSachDonVi: ['DV03'] };
function thietLap() {
  const ctx = taiTatCa();
  ctx.PropertiesService.getScriptProperties().setProperty('GOOGLE_CLIENT_ID', 'CID-TEST');
  const bc = ctx.ThietLap.thietLapLanDau({ emailQuanTri: 'qt@gmail.com', hoTenQuanTri: 'QT' });
  return { ctx, mk: bc.find((s) => /MẬT KHẨU TẠM/.test(s)).split(': ').pop().trim(), goi: (action, d, p) => ctx[action.split('.')[0] === 'nhiemVu' ? 'NhiemVuGas' : 'DanhMucGas'].HANDLERS[action](d, p || PHIEN) };
}
const NV = { tenNhiemVu: 'Việc thử', linhVucThucHien: 'CCHC', thoiHanThucHien: '2026-12-30', nguon: 'THUONG_XUYEN' };

test('nền: sheet đầy 5.002 dòng vẫn ghi tiếp được (nhật ký, thêm dòng, ghi lô)', () => {
  const { ctx } = thietLap();
  for (const t of ['NhatKy', 'NhiemVu', 'DM_LinhVuc']) { const sh = ctx.KhoDuLieu._sheet(t); while (sh.rows.length < sh.maxRows) sh.rows.push([]); }
  const nk = ctx.KhoDuLieu._sheet('NhatKy'), truoc = nk.rows.length;
  ctx.KhoDuLieu.ghiNhatKy({ hanhDong: 'KHAC', bang: 'X', ma: '1' });
  assert.equal(nk.rows.length, truoc + 1);
  assert.equal(ctx.KhoDuLieu.themDong('DM_LinhVuc', { maLinhVuc: 'THU', tenLinhVuc: 'Thử' }, PHIEN).maLinhVuc, 'THU');
  const kq = ctx.KhoDuLieu.ghiLo('NhiemVu', { them: [{ ...NV, nguon: 'KE_HOACH' }, { ...NV, nguon: 'KE_HOACH' }] }, PHIEN, 'thử', { capMa: true });
  assert.equal(kq.soThem, 2);
});

test('nền: dữ liệu được đẩy xuống Sheets TRƯỚC khi nhả khóa (hai người ghi cùng lúc không đè dòng của nhau)', () => {
  const { ctx } = thietLap();
  ctx.__gia.nhaKhoaChuaFlush = 0;
  ctx.KhoDuLieu.themDong('DM_LinhVuc', { maLinhVuc: 'THU', tenLinhVuc: 'Thử' }, PHIEN);
  assert.equal(ctx.__gia.nhaKhoaChuaFlush, 0);
});

test('nền: bộ đếm mã bị lùi (lỗi giữa chừng, sửa tay) không cấp lại mã đã có', () => {
  const { ctx } = thietLap();
  const a = ctx.KhoDuLieu.themDong('NhiemVu', NV, PHIEN).maNhiemVu, b = ctx.KhoDuLieu.themDong('NhiemVu', NV, PHIEN).maNhiemVu;
  const bd = ctx.KhoDuLieu._sheet('BoDem'); bd.rows.find((r) => r[0] === 'NV')[2] = 0;
  const c = ctx.KhoDuLieu.themDong('NhiemVu', NV, PHIEN).maNhiemVu;
  assert.notEqual(c, a); assert.notEqual(c, b);
  assert.equal(c.slice(-4), '0003');
  assert.equal(ctx.KhoDuLieu.ghiLo('NhiemVu', { them: [NV] }, PHIEN, 'x', { capMa: true }).maThem[0].slice(-4), '0004');
});

test('nền: chữ mở đầu bằng dấu nháy đơn giữ nguyên khi ghi', () => {
  const { ctx } = thietLap();
  const ma = ctx.KhoDuLieu.themDong('NhiemVu', { ...NV, tenNhiemVu: "'Tháng hành động' về kỹ năng số" }, PHIEN).maNhiemVu;
  assert.equal(ctx.KhoDuLieu.timDong('NhiemVu', ma).tenNhiemVu, "'Tháng hành động' về kỹ năng số");
});

test('nền: sucKhoe không có phiên chỉ trả thông tin tối thiểu; có phiên thì trả đủ', () => {
  const { ctx, mk } = thietLap();
  const kin = goi(ctx, { action: 'heThong.sucKhoe' }).duLieu;
  assert.deepEqual(Object.keys(kin).sort(), ['daThietLap', 'gio', 'phienBan']);
  const quaGet = JSON.parse(ctx.doGet({ parameter: { action: 'heThong.sucKhoe' } }).getContent()).duLieu;
  assert.deepEqual(Object.keys(quaGet).sort(), ['daThietLap', 'gio', 'phienBan']);
  const phien = goi(ctx, { action: 'xacThuc.dangNhapMatKhau', duLieu: { tenDangNhap: 'quantri', matKhau: mk } }).duLieu.maPhien;
  assert.ok('saoLuuCuoi' in goi(ctx, { phien, action: 'heThong.sucKhoe' }).duLieu);
  assert.equal('saoLuuCuoi' in goi(ctx, { phien: 'maphiengia', action: 'heThong.sucKhoe' }).duLieu, false);
});

test('nền: đăng nhập sai không để lộ tài khoản có tồn tại hay chưa có mật khẩu', () => {
  const { ctx } = thietLap();
  ctx.KhoDuLieu.themDong('DM_NguoiDung', { tenDangNhap: 'chigoogle', hoTen: 'A', email: 'a@gmail.com', vaiTro: ['DONVI'], trangThai: 'Hoạt động' }, PHIEN);
  const dn = (t) => goi(ctx, { action: 'xacThuc.dangNhapMatKhau', duLieu: { tenDangNhap: t, matKhau: 'saiSAI123' } }).loi.thongBao;
  assert.equal(dn('chigoogle'), dn('khongco')); assert.equal(dn('quantri'), dn('khongco'));
});

test('nền: dọn đêm xóa phiên đã hết hạn hoặc bị thu hồi quá 1 ngày, giữ phiên còn hạn; không động nhật ký', () => {
  const { ctx, mk } = thietLap();
  const con = goi(ctx, { action: 'xacThuc.dangNhapMatKhau', duLieu: { tenDangNhap: 'quantri', matKhau: mk } }).duLieu.maPhien;
  for (let i = 0; i < 3; i++) ctx.KhoDuLieu.themDongThang('PhienDangNhap', { maPhien: 'cu' + i, maNguoiDung: 'ND-0001', taoLuc: '2026-01-01T00:00:00+07:00', hetHanLuc: '2026-01-01T12:00:00+07:00', trangThaiPhien: 'hoatDong' });
  const nk = ctx.KhoDuLieu.docBang('NhatKy').length;
  const kq = ctx.LichDem.donDepHangDem();
  assert.equal(kq.soPhienXoa, 3);
  assert.deepEqual(ctx.KhoDuLieu.docBang('PhienDangNhap').map((p) => p.maPhien).join(), con);
  assert.ok(ctx.KhoDuLieu.docBang('NhatKy').length >= nk);
  assert.equal(goi(ctx, { phien: con, action: 'heThong.khoiDong' }).ok, true);
});

test('nền: kiểm tra toàn vẹn nhiều chỗ lệch ghi gộp một lần, không ghi từng dòng', () => {
  const { ctx } = thietLap();
  for (let i = 0; i < 30; i++) ctx.KhoDuLieu.themDongThang('NhiemVu', { maNhiemVu: 'NV-2026-1' + (100 + i), tenNhiemVu: 'x', linhVucThucHien: 'KHONGCO', nguon: 'KE_HOACH' });
  ctx.__gia.setValuesDem.KiemTraToanVen = 0;
  const kq = ctx.LichDem.kiemTraToanVenHangDem();
  assert.ok(kq.soLech >= 30);
  assert.equal(ctx.KhoDuLieu.docBang('KiemTraToanVen').length, kq.soLech + 1);
  assert.ok(ctx.__gia.setValuesDem.KiemTraToanVen <= 2, 'số lần ghi: ' + ctx.__gia.setValuesDem.KiemTraToanVen);
});

test('nền: màn Nhật ký chỉ đọc các dòng cuối của bảng lớn', () => {
  const { ctx } = thietLap();
  const ds = Array.from({ length: 4000 }, (_, i) => ({ thoiGian: '2026-12-01T00:00:00+07:00', hanhDong: 'KHAC', bang: 'X', ma: String(i) }));
  ctx.KhoDuLieu.themNhieuThang('NhatKy', ds);
  ctx.__gia.docLog.length = 0; ctx.KhoDuLieu._xoaCache('NhatKy');
  const kq = ctx.DanhMucGas.HANDLERS['nhatKy.doc']({ gioiHan: 200 }, PHIEN);
  assert.equal(kq.length, 200);
  assert.ok(Math.max(...ctx.__gia.docLog.filter((x) => x.ten === 'NhatKy').map((x) => x.nr)) <= 3000);
  assert.equal(ctx.DanhMucGas.HANDLERS['nhatKy.doc']({ bang: 'X', ma: '5' }, PHIEN).length, 1, 'tìm theo mã vẫn thấy dòng cũ');
});

// ----- Vòng đời nhiệm vụ -----
test('nền: nhiệm vụ đã kết thúc không cập nhật tiến độ được; mở lại xóa thời điểm hoàn thành và 100%', () => {
  const { ctx, goi: g } = thietLap();
  const ma = g('nhiemVu.luu', { banGhi: NV }).nhiemVu.maNhiemVu;
  g('nhiemVu.ketThuc', { maNhiemVu: ma, kieu: 'HOAN_THANH', lyDo: 'xong' });
  assert.throws(() => g('nhiemVu.capNhatTienDo', { maNhiemVu: ma, phanTram: 10 }), (e) => e.ma === 'DU_LIEU_KHONG_HOP_LE' && /Mở lại/.test(e.thongBao));
  const r = g('nhiemVu.moLai', { maNhiemVu: ma, lyDo: 'nhầm' }).nhiemVu;
  assert.equal(r.trangThai, 'DANG_THUC_HIEN'); assert.equal(r.hoanThanhLuc || '', ''); assert.notEqual(Number(r.phanTram || 0), 100);
  g('nhiemVu.ketThuc', { maNhiemVu: ma, kieu: 'NGUNG', lyDo: 'dừng' });
  assert.throws(() => g('nhiemVu.capNhatTienDo', { maNhiemVu: ma, phanTram: 10 }), (e) => e.ma === 'DU_LIEU_KHONG_HOP_LE');
  void ctx;
});

test('nền: nhiệm vụ chờ xác nhận phải Xác nhận hoặc Bỏ trước khi cập nhật, kết thúc; mở lại nhiệm vụ đã Bỏ thì coi như đã xác nhận', () => {
  const { ctx, goi: g } = thietLap();
  const them = (x) => ctx.KhoDuLieu.themDong('NhiemVu', { ...NV, trangThai: 'CHUA_TRIEN_KHAI', trangThaiXacNhan: 'cho_xac_nhan', maPhieuClaude: 'P1', ...x }, PHIEN).maNhiemVu;
  const a = them(), b = them({ trangThai: 'HUY' }), c = them();
  for (const h of [['nhiemVu.ketThuc', { kieu: 'HUY', lyDo: 'x' }], ['nhiemVu.capNhatTienDo', { phanTram: 5 }]]) {
    assert.throws(() => g(h[0], { maNhiemVu: a, ...h[1] }), (e) => e.ma === 'DU_LIEU_KHONG_HOP_LE' && /[Xx]ác nhận/.test(e.thongBao), h[0]);
  }
  const kq = g('nhiemVu.xacNhanPhieu', { maPhieu: 'P1' });
  assert.deepEqual(j(kq.maDaXacNhan), [a, c], 'không xác nhận nhiệm vụ đã Hủy');
  assert.equal(ctx.KhoDuLieu.timDong('NhiemVu', b).trangThaiXacNhan, 'cho_xac_nhan');
  assert.equal(ctx.KhoDuLieu.timDong('NhiemVu', a).trangThaiXacNhan, 'da_xac_nhan');
  const d = them({ maPhieuClaude: 'P2' });
  g('nhiemVu.xacNhan', { maNhiemVu: d, quyetDinh: 'BO', lyDo: 'trùng' });
  assert.equal(g('nhiemVu.moLai', { maNhiemVu: d, lyDo: 'cần lại' }).nhiemVu.trangThaiXacNhan, 'da_xac_nhan');
});

test('nền: tài khoản đơn vị không thấy nhiệm vụ nháp chờ xác nhận hoặc đã bỏ', () => {
  const { ctx, goi: g } = thietLap();
  const kh = { ...NV, coQuanChuTri: 'DV03' };
  const a = ctx.KhoDuLieu.themDong('NhiemVu', { ...kh, trangThaiXacNhan: 'da_xac_nhan' }, PHIEN).maNhiemVu;
  ctx.KhoDuLieu.themDong('NhiemVu', { ...kh, trangThaiXacNhan: 'cho_xac_nhan' }, PHIEN);
  ctx.KhoDuLieu.themDong('NhiemVu', { ...kh, trangThaiXacNhan: 'bo' }, PHIEN);
  const ds = g('nhiemVu.doc', {}, { maNguoiDung: 'ND-9', vaiTro: ['DONVI'], danhSachDonVi: ['DV03'] }).nhiemVu;
  assert.deepEqual(j(ds.map((n) => n.maNhiemVu)), [a]);
});

test('nền: link file của văn bản chỉ nhận http/https; thiếu https:// thì tự thêm', () => {
  const { ctx, goi: g } = thietLap();
  const vb = (l) => ({ vanBan: { soKyHieu: '1/KH', ngayBanHanh: '2026-01-01', trichYeu: 'x', linkFile: l }, dong: [{ sttTrongVanBan: '1', tenNhiemVu: 'a', linhVucThucHien: 'CCHC', coQuanChuTri: 'VP', thoiHanThucHien: '2026-12-31' }] });
  assert.ok(g('nhiemVu.nhap', vb('javascript:alert(1)')).kiemTra.loi.some((l) => l.khoa === 'linkFile'));
  assert.equal(g('nhiemVu.nhap', vb('drive.google.com/abc')).vanBan.banGhi.linkFile, 'https://drive.google.com/abc');
  assert.throws(() => ctx.KhoDuLieu.themDong('DM_VanBan', { soKyHieu: '2', ngayBanHanh: '2026-01-01', trichYeu: 'y', loaiVanBan: 'Kế hoạch', linkFile: 'javascript:1' }, PHIEN), (e) => /http/.test(e.thongBao));
});

test('nền: xem trước file nhập không giữ khóa ghi', () => {
  const { ctx, goi: g } = thietLap();
  const truoc = ctx.__gia.lockCount;
  g('nhiemVu.nhap', { vanBan: { soKyHieu: '1/KH', ngayBanHanh: '2026-01-01', trichYeu: 'x' }, dong: [{ sttTrongVanBan: '1', tenNhiemVu: 'a', linhVucThucHien: 'CCHC', coQuanChuTri: 'VP', thoiHanThucHien: '2026-12-31' }], cheDo: 'xemTruoc' });
  assert.equal(ctx.__gia.lockCount, truoc);
});

test('nền: đơn vị đã Ngừng ghi là không hoạt động trong sheet DanhMuc của hộp chờ', () => {
  const { ctx } = thietLap();
  const dong = ctx.HopChoThuan.dongDanhMuc({ donVi: [{ maDonVi: 'DV99', tenVietTat: 'X', tenDayDu: 'X', dangHoatDong: true, tinhTrang: 'Ngừng' }], linhVuc: [{ maLinhVuc: 'L1', tenLinhVuc: 'L', tinhTrang: 'Ngừng' }], chuongTrinh: [], nguoiDung: [], tuyChon: {} });
  assert.equal(dong.filter((d) => d[1] === 'DV99' || d[1] === 'L1').every((d) => d.some((x) => x === 'FALSE' || x === false)), true, JSON.stringify(dong));
});

test('nền: đổi vai trò hoặc đơn vị của người dùng có hiệu lực ngay với phiên đang mở', () => {
  const { ctx, mk } = thietLap();
  const phien = goi(ctx, { action: 'xacThuc.dangNhapMatKhau', duLieu: { tenDangNhap: 'quantri', matKhau: mk } }).duLieu.maPhien;
  const ma = ctx.XacThuc.layPhien(phien).maNguoiDung;
  ctx.DanhMucGas.HANDLERS['nguoiDung.sua']({ ma, thayDoi: { vaiTro: ['DONVI'], danhSachDonVi: ['DV02'] } }, PHIEN);
  assert.deepEqual(j(ctx.XacThuc.layPhien(phien).vaiTro), ['DONVI']);
  assert.deepEqual(j(ctx.XacThuc.layPhien(phien).danhSachDonVi), ['DV02']);
});

test('nền: MaSo.soLonNhat chỉ tính mã đúng dạng và đúng năm', () => {
  const { ctx } = thietLap();
  assert.equal(ctx.MaSo.soLonNhat('NhiemVu', ['NV01', 'NV-2025-0900', 'NV-2026-0007', 'NV-2026-0012', 'NV-2026-x'], 2026), 12);
  assert.equal(ctx.MaSo.soLonNhat('DM_VanBan', ['VB01', 'VB-0004'], 2026), 4);
});

test('dọn phiên khi mọi dòng của lưới đều hết hạn: Sheets không cho xóa hết dòng không cố định, phải nới lưới trước', () => {
  const ctx = taiTatCa(); ctx.PropertiesService.getScriptProperties().setProperty('GOOGLE_CLIENT_ID', 'CID'); ctx.ThietLap.thietLapLanDau({ emailQuanTri: 'qt@gmail.com' });
  const K = ctx.KhoDuLieu, sh = K._sheet('PhienDangNhap');
  for (let i = 0; i < 3; i++) K.themDongThang('PhienDangNhap', { maPhien: 'P' + i, maNguoiDung: 'ND-0001', taoLuc: '2026-01-01T00:00:00+07:00', hetHanLuc: '2026-01-02T00:00:00+07:00' });
  sh.maxRows = sh.getLastRow(); assert.equal(K.docBang('PhienDangNhap').length, 3);
  assert.equal(K.xoaDong('PhienDangNhap', () => true), 3); assert.equal(K.docBang('PhienDangNhap').length, 0);
});
