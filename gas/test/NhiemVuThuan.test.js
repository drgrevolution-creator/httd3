const test = require('node:test');
const assert = require('node:assert/strict');
const { taiThuan } = require('./_moiTruong');

// Dữ liệu chéo vùng (vm) → so bằng JSON.
const j = (x) => JSON.parse(JSON.stringify(x));
function nguCanh(T, o) {
  const B = T.DuLieuGieo.BANG;
  return Object.assign({
    donVi: B.DM_DonVi, linhVuc: B.DM_LinhVuc, chuongTrinh: B.DM_ChuongTrinh,
    nguoiDung: [
      { maNguoiDung: 'ND-0001', email: 'qt@test.local', vaiTro: ['QUANTRI', 'CHUYENVIEN'], linhVucPhuTrach: ['CCHC'], trangThai: 'Hoạt động' },
      { maNguoiDung: 'ND-0002', email: 'cv@test.local', vaiTro: ['CHUYENVIEN'], linhVucPhuTrach: ['CDS'], trangThai: 'Hoạt động' }
    ],
    homNay: '2026-12-01', laMoi: true, gioiHanLinhVuc: null, tenCungVanBan: []
  }, o || {});
}
const nvKH = (o) => Object.assign({
  nguon: 'KE_HOACH', tenNhiemVu: 'Rà soát thủ tục hành chính', linhVucThucHien: 'CCHC', coQuanChuTri: 'DV03', coQuanPhoiHop: 'DV01, DV04',
  sanPhamDauRa: 'Báo cáo', thoiHanThucHien: '2026-12-31', vanBanGiaoNhiemVu: 'VB-0001'
}, o || {});
const maLoi = (kq) => kq.loi.map((l) => l.ma);
const maNhac = (kq) => kq.nhac.map((l) => l.ma);

test('nhiệm vụ: chuanHoaNgay nhận ISO, d/m/yyyy, số seri Excel; ngày không tồn tại là null', () => {
  const { NhiemVuThuan: N } = taiThuan();
  for (const v of ['2026-03-05', '5/3/2026', '05/03/2026', 46086, '46086', '2026-3-5']) assert.equal(N.chuanHoaNgay(v), '2026-03-05', String(v));
  for (const v of ['31/02/2026', 'abc', '5/3/26', '2026-13-01']) assert.equal(N.chuanHoaNgay(v), null, String(v));
  assert.equal(N.chuanHoaNgay(''), ''); assert.equal(N.chuanHoaNgay(null), ''); assert.equal(N.chuanHoaNgay(undefined), '');
});

test('nhiệm vụ: hanHienHanh — một lần, định kỳ Quý/Tháng/6 tháng/Năm, ranh giới kỳ, hết thời gian theo dõi', () => {
  const { NhiemVuThuan: N } = taiThuan();
  assert.deepEqual(j(N.hanHienHanh({ thoiHanThucHien: '2026-06-30' }, '2026-12-01')), { han: '2026-06-30', nhanKy: '', dinhKy: false, hetTheoDoi: false });
  const q = { chuKyHan: 'Quý', thoiHanThucHien: '2030-12-31' };
  assert.deepEqual(j(N.hanHienHanh(q, '2026-12-01')), { han: '2026-12-31', nhanKy: 'Quý IV/2026', dinhKy: true, hetTheoDoi: false });
  assert.equal(N.hanHienHanh(q, '2027-01-01').han, '2027-03-31');
  assert.equal(N.hanHienHanh(q, '2027-01-01').nhanKy, 'Quý I/2027');
  assert.equal(N.hanHienHanh(q, '2026-03-31').han, '2026-03-31');
  assert.equal(N.hanHienHanh({ chuKyHan: 'Tháng' }, '2028-02-10').han, '2028-02-29');
  assert.equal(N.hanHienHanh({ chuKyHan: 'Tháng' }, '2028-02-10').nhanKy, 'Tháng 2/2028');
  assert.equal(N.hanHienHanh({ chuKyHan: '6 tháng' }, '2026-07-01').han, '2026-12-31');
  assert.equal(N.hanHienHanh({ chuKyHan: '6 tháng' }, '2026-07-01').nhanKy, '6 tháng cuối năm 2026');
  assert.equal(N.hanHienHanh({ chuKyHan: '6 tháng' }, '2026-02-01').nhanKy, '6 tháng đầu năm 2026');
  assert.equal(N.hanHienHanh({ chuKyHan: 'Năm' }, '2026-02-01').nhanKy, 'Năm 2026');
  assert.deepEqual(j(N.hanHienHanh({ chuKyHan: 'Năm', thoiHanThucHien: '2026-12-31' }, '2027-01-02')), { han: '', nhanKy: '', dinhKy: true, hetTheoDoi: true });
  // Kỳ cuối cùng bị cắt ở ngày kết thúc theo dõi
  assert.equal(N.hanHienHanh({ chuKyHan: 'Quý', thoiHanThucHien: '2026-11-15' }, '2026-10-05').han, '2026-11-15');
});

test('nhiệm vụ: nhanDonVi nhận mã, tên viết tắt khác hoa thường, có khoảng trắng, dạng tổ hợp; không khớp thì gợi ý', () => {
  const T = taiThuan(), N = T.NhiemVuThuan, ds = T.DuLieuGieo.BANG.DM_DonVi;
  for (const [chu, ma] of [['DV03', 'DV03'], ['pvhxh', 'DV03'], [' PVHXH ', 'DV03'], ['ttcưdvc', 'DV06'], ['mn lộc an'.normalize('NFD'), 'TH01'], ['Công an xã Phước Hải', 'DV08']]) {
    assert.equal(N.nhanDonVi(chu, ds).ma, ma, chu);
  }
  const kq = j(N.nhanDonVi('Công an', ds));
  assert.equal(kq.ma, null); assert.ok(kq.goiY.includes('CAX'), JSON.stringify(kq)); assert.ok(kq.goiY.length <= 3);
  assert.deepEqual(j(N.tachDanhSach('DV01, DV04;DV05 ; ')), ['DV01', 'DV04', 'DV05']);
  assert.deepEqual(j(N.tachDanhSach(['DV01', ' DV02 '])), ['DV01', 'DV02']);
});

test('nhiệm vụ: ganNguoiPhuTrach — đúng một người đang hoạt động của lĩnh vực', () => {
  const T = taiThuan(), N = T.NhiemVuThuan, nc = nguCanh(T);
  assert.deepEqual(j(N.ganNguoiPhuTrach('CDS', nc.nguoiDung)), { maNguoiDung: 'ND-0002', email: 'cv@test.local' });
  const hai = nc.nguoiDung.concat([{ maNguoiDung: 'ND-0003', email: '', vaiTro: ['CHUYENVIEN'], linhVucPhuTrach: ['CDS'], trangThai: 'Hoạt động' }]);
  assert.equal(N.ganNguoiPhuTrach('CDS', hai), null);
  const khoa = nc.nguoiDung.concat([{ maNguoiDung: 'ND-0003', vaiTro: ['CHUYENVIEN'], linhVucPhuTrach: ['CDS'], trangThai: 'Khóa' }]);
  assert.equal(N.ganNguoiPhuTrach('CDS', khoa).maNguoiDung, 'ND-0002');
  assert.equal(N.ganNguoiPhuTrach('KHCN', nc.nguoiDung), null);
});

test('nhiệm vụ: kiemTra — nhiệm vụ đúng thì không lỗi, chuẩn hóa mã đơn vị và ngày, tự gán người', () => {
  const T = taiThuan(), N = T.NhiemVuThuan;
  const kq = j(N.kiemTra(nvKH({ coQuanChuTri: 'pvhxh', coQuanPhoiHop: 'VP; ttpvhcc', thoiHanThucHien: '31/12/2026' }), nguCanh(T)));
  assert.deepEqual(kq.loi, []);
  assert.equal(kq.banGhi.coQuanChuTri, 'DV03'); assert.deepEqual(kq.banGhi.coQuanPhoiHop, ['DV01', 'DV04']);
  assert.equal(kq.banGhi.thoiHanThucHien, '2026-12-31'); assert.equal(kq.banGhi.chuyenVien, 'ND-0001'); assert.equal(kq.banGhi.emailPhuTrach, 'qt@test.local');
});

test('nhiệm vụ: kiemTra — từng mã lỗi L1–L7, L10, L12', () => {
  const T = taiThuan(), N = T.NhiemVuThuan, nc = nguCanh(T);
  const ca = [
    ['L1', { tenNhiemVu: '  ' }], ['L2', { linhVucThucHien: '' }], ['L2', { linhVucThucHien: 'XYZ' }],
    ['L3', { coQuanChuTri: '' }], ['L3', { coQuanChuTri: 'Phòng Tài chính' }], ['L3', { coQuanChuTri: 'DV02; DV03' }],
    ['L4', { coQuanPhoiHop: 'DV01, Hội Nông dân' }], ['L5', { coQuanChuTri: 'DV03', coQuanPhoiHop: 'PKT, PVHXH' }],
    ['L6', { thoiHanThucHien: '' }], ['L7', { thoiHanThucHien: '31/02/2026' }], ['L7', { chuKyHan: 'Tuần' }],
    ['L10', { chuyenVien: 'ND-9999' }]
  ];
  for (const [ma, o] of ca) assert.ok(maLoi(N.kiemTra(nvKH(o), nc)).includes(ma), ma + ' ' + JSON.stringify(o));
  const nhieu = j(N.kiemTra(nvKH({ coQuanChuTri: 'DV02; DV03' }), nc)).loi.find((l) => l.ma === 'L3');
  assert.match(nhieu.thongBao, /tách thành nhiều dòng/);
  assert.match(j(N.kiemTra(nvKH({ coQuanChuTri: 'Công an' }), nc)).loi[0].thongBao, /CAX/);
  assert.ok(maLoi(N.kiemTra(nvKH(), nguCanh(T, { gioiHanLinhVuc: ['CDS'] }))).includes('L12'));
  assert.deepEqual(maLoi(N.kiemTra(nvKH(), nguCanh(T, { gioiHanLinhVuc: ['CCHC'] }))), []);
  assert.ok(maLoi(N.kiemTra(nvKH({ vanBanGiaoNhiemVu: '' }), nc)).includes('L9'));
  // Định kỳ: có chu kỳ thì không cần ngày
  assert.deepEqual(maLoi(N.kiemTra(nvKH({ thoiHanThucHien: '', chuKyHan: 'Quý' }), nc)), []);
});

test('nhiệm vụ: kiemTra — nhắc N1–N6, nhắc không chặn', () => {
  const T = taiThuan(), N = T.NhiemVuThuan, nc = nguCanh(T);
  const ca = [
    ['N1', nvKH({ sanPhamDauRa: '' }), nc], ['N2', nvKH({ coQuanPhoiHop: '' }), nc],
    ['N3', nvKH({ thoiHanThucHien: '2026-01-01' }), nc], ['N4', nvKH(), nguCanh(T, { tenCungVanBan: ['rà soát THỦ TỤC hành chính '] })],
    ['N5', nvKH({ linhVucThucHien: 'KHCN' }), nc]
  ];
  for (const [ma, nv, c] of ca) { const kq = N.kiemTra(nv, c); assert.ok(maNhac(kq).includes(ma), ma); assert.deepEqual(maLoi(kq), [], ma); }
  const ngung = nguCanh(T, { donVi: T.DuLieuGieo.BANG.DM_DonVi.map((d) => (d.maDonVi === 'DV04' ? Object.assign({}, d, { dangHoatDong: false }) : d)) });
  assert.ok(maNhac(N.kiemTra(nvKH(), ngung)).includes('N6'));
  assert.ok(!maNhac(N.kiemTra(nvKH({ thoiHanThucHien: '2026-01-01' }), nguCanh(T, { laMoi: false }))).includes('N3'), 'nhiệm vụ cũ không nhắc N3');
});

test('nhiệm vụ: kiemTra — việc phát sinh chỉ cần tên, lĩnh vực, hạn; chủ trì ghi sai vẫn là lỗi', () => {
  const T = taiThuan(), N = T.NhiemVuThuan, nc = nguCanh(T);
  const ps = { nguon: 'THUONG_XUYEN', tenNhiemVu: 'Góp ý dự thảo', linhVucThucHien: 'CDS', thoiHanThucHien: '2026-12-10' };
  assert.deepEqual(maLoi(N.kiemTra(ps, nc)), []);
  assert.deepEqual(maNhac(N.kiemTra(ps, nc)), []);
  assert.ok(maLoi(N.kiemTra(Object.assign({}, ps, { coQuanChuTri: 'XYZ' }), nc)).includes('L3'));
  assert.ok(maLoi(N.kiemTra(Object.assign({}, ps, { thoiHanThucHien: '' }), nc)).includes('L6'));
});
