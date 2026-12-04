const test = require('node:test');
const assert = require('node:assert/strict');
const { taiThuan } = require('./_moiTruong');
const GIO = '2026-11-15T08:00:00+07:00';
const PHIEN_OK = (vaiTro, email) => ({ hetHanLuc: '2026-11-15T20:00:00+07:00', trangThaiPhien: 'hoatDong', vaiTro, email: email || 'u@x.com' });

test('PhanQuyen: *, @ và vai trò cụ thể', () => {
  const { PhanQuyen } = taiThuan();
  assert.ok(PhanQuyen.duocPhep([], 'heThong.sucKhoe'));
  assert.ok(PhanQuyen.duocPhep(['DONVI'], 'danhMuc.doc'));
  assert.ok(!PhanQuyen.duocPhep(['DONVI'], 'danhMuc.them'));
  assert.ok(PhanQuyen.duocPhep(['DONVI', 'QUANTRI'], 'danhMuc.them'));
  assert.ok(PhanQuyen.duocPhep(['KIEMDUYET'], 'nhatKy.doc'));
  assert.ok(!PhanQuyen.duocPhep(['CHUYENVIEN'], 'nguoiDung.doc'));
  assert.equal(PhanQuyen.canPhien('heThong.sucKhoe'), false);
  assert.equal(PhanQuyen.canPhien('danhMuc.doc'), true);
});

test('action không tồn tại', () => {
  const { DieuPhoi } = taiThuan();
  const r = DieuPhoi.xuLy({ action: 'x.y' }, { handlers: {}, layPhien: () => null, bayGioIso: GIO });
  assert.equal(r.ok, false);
  assert.equal(r.loi.ma, 'ACTION_KHONG_TON_TAI');
});

test('thiếu phiên hoặc hết hạn', () => {
  const { DieuPhoi } = taiThuan();
  const nc = { handlers: { 'danhMuc.doc': () => [] }, layPhien: (m) => (m === 'het' ? { hetHanLuc: '2026-11-15T07:00:00+07:00', trangThaiPhien: 'hoatDong', vaiTro: ['QUANTRI'] } : null), bayGioIso: GIO };
  assert.equal(DieuPhoi.xuLy({ action: 'danhMuc.doc' }, nc).loi.ma, 'PHIEN_HET_HAN');
  assert.equal(DieuPhoi.xuLy({ action: 'danhMuc.doc', phien: 'het' }, nc).loi.ma, 'PHIEN_HET_HAN');
  assert.equal(DieuPhoi.xuLy({ action: 'danhMuc.doc', phien: 'khong-co' }, nc).loi.ma, 'PHIEN_HET_HAN');
});

test('không có quyền và có quyền; handler nhận (duLieu, phien)', () => {
  const { DieuPhoi } = taiThuan();
  const nc = { handlers: { 'danhMuc.them': (d, p) => ({ da: true, boi: p.email, bang: d.bang }) }, layPhien: () => PHIEN_OK(['DONVI']), bayGioIso: GIO };
  assert.equal(DieuPhoi.xuLy({ action: 'danhMuc.them', phien: 'p', duLieu: { bang: 'DM_LinhVuc' } }, nc).loi.ma, 'KHONG_CO_QUYEN');
  nc.layPhien = () => PHIEN_OK(['QUANTRI'], 'q@x.com');
  assert.deepEqual(DieuPhoi.xuLy({ action: 'danhMuc.them', phien: 'p', duLieu: { bang: 'DM_LinhVuc' } }, nc), { ok: true, duLieu: { da: true, boi: 'q@x.com', bang: 'DM_LinhVuc' } });
});

test('action * chạy không cần phiên; lỗi handler được bao gói', () => {
  const { DieuPhoi } = taiThuan();
  const nc = { handlers: { 'heThong.sucKhoe': () => { const e = new Error('x'); e.ma = 'KHONG_TIM_THAY'; throw e; }, 'xacThuc.dangNhapMatKhau': () => { throw new TypeError('bug'); } }, layPhien: () => null, bayGioIso: GIO };
  assert.equal(DieuPhoi.xuLy({ action: 'heThong.sucKhoe' }, nc).loi.ma, 'KHONG_TIM_THAY');
  const r = DieuPhoi.xuLy({ action: 'xacThuc.dangNhapMatKhau', duLieu: {} }, nc);
  assert.equal(r.loi.ma, 'LOI_HE_THONG');
  assert.ok(!/bug/.test(r.loi.thongBao) || r.loi.thongBao.length < 200);
});

test('yêu cầu thiếu action hoặc không phải đối tượng', () => {
  const { DieuPhoi } = taiThuan();
  const nc = { handlers: {}, layPhien: () => null, bayGioIso: GIO };
  assert.equal(DieuPhoi.xuLy(null, nc).loi.ma, 'DU_LIEU_KHONG_HOP_LE');
  assert.equal(DieuPhoi.xuLy({}, nc).loi.ma, 'DU_LIEU_KHONG_HOP_LE');
});

test('lỗi hệ thống được ghi console.error kèm action để chẩn đoán trên Execution log', () => {
  const { DieuPhoi } = taiThuan();
  const daGhi = []; const cu = console.error; console.error = (...a) => daGhi.push(a.join(' '));
  try { DieuPhoi.xuLy({ action: 'heThong.sucKhoe' }, { handlers: { 'heThong.sucKhoe': () => { throw new TypeError('sheet thiếu cột'); } }, layPhien: () => null, bayGioIso: GIO }); }
  finally { console.error = cu; }
  assert.equal(daGhi.length, 1); assert.match(daGhi[0], /heThong\.sucKhoe/); assert.match(daGhi[0], /sheet thiếu cột/);
});

test('phiên còn mật khẩu tạm chỉ được đổi mật khẩu, đăng xuất, khởi động, sức khỏe', () => {
  const { DieuPhoi } = taiThuan();
  const nc = { handlers: { 'danhMuc.doc': () => [], 'xacThuc.doiMatKhau': () => ({ daDoi: true }), 'heThong.khoiDong': () => ({}) }, layPhien: () => ({ hetHanLuc: '2026-11-15T20:00:00+07:00', trangThaiPhien: 'hoatDong', vaiTro: ['QUANTRI'], batBuocDoiMatKhau: true }), bayGioIso: GIO };
  const r = DieuPhoi.xuLy({ action: 'danhMuc.doc', phien: 'p', duLieu: {} }, nc);
  assert.equal(r.loi.ma, 'KHONG_CO_QUYEN'); assert.match(r.loi.thongBao, /đổi mật khẩu/);
  assert.equal(DieuPhoi.xuLy({ action: 'xacThuc.doiMatKhau', phien: 'p', duLieu: {} }, nc).ok, true);
  assert.equal(DieuPhoi.xuLy({ action: 'heThong.khoiDong', phien: 'p', duLieu: {} }, nc).ok, true);
});

test('1b: bốn action chiTieu.* có trong bảng quyền đúng vai trò', () => {
  const { PhanQuyen } = taiThuan();
  for (const a of ['chiTieu.doc', 'chiTieu.chiTiet', 'nhiemVu.doc']) {
    assert.ok(PhanQuyen.tonTai(a), a); assert.ok(PhanQuyen.duocPhep(['DONVI'], a), a); assert.equal(PhanQuyen.canPhien(a), true);
  }
  for (const a of ['nhiemVu.luu', 'nhiemVu.nhap', 'nhiemVu.capNhatTienDo', 'nhiemVu.ketThuc', 'nhiemVu.moLai', 'nhiemVu.xacNhan', 'nhiemVu.xacNhanPhieu']) {
    assert.ok(PhanQuyen.tonTai(a), a);
    for (const v of ['QUANTRI', 'CHUYENVIEN']) assert.ok(PhanQuyen.duocPhep([v], a), a + ' ' + v);
    for (const v of ['DONVI', 'KIEMDUYET', 'LANHDAO']) assert.ok(!PhanQuyen.duocPhep([v], a), a + ' ' + v);
  }
  for (const a of ['chiTieu.nhap', 'chiTieu.ghep', 'chiTieu.ghepBang']) {
    assert.ok(PhanQuyen.tonTai(a), a); assert.ok(PhanQuyen.duocPhep(['QUANTRI'], a), a);
    for (const v of ['CHUYENVIEN', 'DONVI', 'KIEMDUYET']) assert.ok(!PhanQuyen.duocPhep([v], a), a + ' ' + v);
  }
});

test('2a: lỗi có chiTiet (danh sách lỗi theo trường/dòng) được chuyển tiếp về giao diện', () => {
  const { DieuPhoi } = taiThuan();
  const nc = { layPhien: () => ({ vaiTro: ['QUANTRI'], hetHanLuc: '2099-01-01T00:00:00+07:00', trangThaiPhien: 'hoatDong' }), bayGioIso: '2026-12-01T08:00:00+07:00',
    handlers: { 'nhiemVu.luu': () => { const e = new Error('DU_LIEU_KHONG_HOP_LE: x'); e.ma = 'DU_LIEU_KHONG_HOP_LE'; e.thongBao = 'x'; e.chiTiet = [{ ma: 'L3', khoa: 'coQuanChuTri' }]; throw e; } } };
  const r = DieuPhoi.xuLy({ action: 'nhiemVu.luu', phien: 'p', duLieu: {} }, nc);
  assert.equal(r.ok, false); assert.equal(r.loi.ma, 'DU_LIEU_KHONG_HOP_LE'); assert.equal(r.loi.chiTiet[0].ma, 'L3');
  const r2 = DieuPhoi.xuLy({ action: 'nhiemVu.doc', phien: 'p', duLieu: {} }, Object.assign({}, nc, { handlers: { 'nhiemVu.doc': () => { const e = new Error('KHONG_CO_QUYEN: y'); e.ma = 'KHONG_CO_QUYEN'; throw e; } } }));
  assert.equal('chiTiet' in r2.loi, false, 'không có chiTiet thì không thêm khóa');
});
