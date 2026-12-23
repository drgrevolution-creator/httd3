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

// ---------- Task 2: kế hoạch nhập file, Việc của tôi ----------
const VB = { soKyHieu: '09/KH-UBND', ngayBanHanh: '10/01/2026', trichYeu: 'Kế hoạch CCHC năm 2026', coQuanBanHanh: 'UBND xã Phước Hải', maChuongTrinh: 'KH09' };
const dongF = (stt, o) => Object.assign({ sttTrongVanBan: stt, tenNhiemVu: 'Nhiệm vụ ' + stt, linhVucThucHien: 'CCHC', coQuanChuTri: 'PVHXH', coQuanPhoiHop: 'VP', sanPhamDauRa: 'Báo cáo', thoiHanThucHien: '2026-12-31' }, o || {});
const vbCo = { maVanBan: 'VB-0001', soKyHieu: '09/KH-UBND', ngayBanHanh: '2026-01-10', trichYeu: 'Kế hoạch CCHC năm 2026', coQuanBanHanh: 'UBND xã Phước Hải', loaiVanBan: 'Kế hoạch' };
const nvCo = (stt, o) => Object.assign({ maNhiemVu: 'NV-2026-000' + stt, vanBanGiaoNhiemVu: 'VB-0001', nguon: 'KE_HOACH', sttTrongVanBan: String(stt), tenNhiemVu: 'Nhiệm vụ ' + stt,
  linhVucThucHien: 'CCHC', coQuanChuTri: 'DV03', coQuanPhoiHop: ['DV01'], sanPhamDauRa: 'Báo cáo', thoiHanThucHien: '2026-12-31', chuKyHan: '', thoiHanGoc: '', mucDoUuTien: 'Thường', noiDung: '',
  chuyenVien: 'ND-0001', emailPhuTrach: 'qt@test.local', chuongTrinhLienQuan: 'KH09', trangThai: 'CHUA_TRIEN_KHAI', phanTram: 0 }, o || {});

test('nhiệm vụ: COT_* và TEN_COT có đủ khóa; timVanBan khớp số ký hiệu (bỏ khoảng trắng, hoa thường) và năm ban hành', () => {
  const { NhiemVuThuan: N } = taiThuan();
  assert.deepEqual(j(N.COT_VAN_BAN), ['soKyHieu', 'ngayBanHanh', 'capBanHanh', 'coQuanBanHanh', 'trichYeu', 'loaiVanBan', 'phamViGiaiDoan', 'linkFile', 'maChuongTrinh']);
  assert.deepEqual(j(N.COT_NHIEM_VU), ['sttTrongVanBan', 'tenNhiemVu', 'linhVucThucHien', 'coQuanChuTri', 'coQuanPhoiHop', 'sanPhamDauRa', 'thoiHanGoc', 'thoiHanThucHien', 'chuKyHan', 'mucDoUuTien', 'noiDung', 'chuyenVien', 'maNhiemVu', 'ghiChuClaude']);
  for (const k of N.COT_VAN_BAN.concat(N.COT_NHIEM_VU)) assert.ok(N.TEN_COT[k], k);
  assert.equal(N.timVanBan({ soKyHieu: '09 / kh-ubnd', ngayBanHanh: '2026-02-01' }, [vbCo]), 'VB-0001');
  assert.equal(N.timVanBan({ soKyHieu: '09/KH-UBND', ngayBanHanh: '05/01/2027' }, [vbCo]), null);
  assert.equal(N.timVanBan({ soKyHieu: '09/KH-UBND', ngayBanHanh: '' }, [vbCo]), null);
});

test('nhiệm vụ: keHoachNhap — văn bản mới, 3 dòng thêm mới đủ trường mặc định, chương trình liên quan, gán người', () => {
  const T = taiThuan(), N = T.NhiemVuThuan;
  const kh = j(N.keHoachNhap(VB, [dongF('1'), dongF('2'), dongF('3', { linhVucThucHien: 'CDS' })], nguCanh(T, { dsVanBan: [], dsNhiemVu: [] })));
  assert.deepEqual(kh.loi, []);
  assert.equal(kh.vanBan.moi, true); assert.equal(kh.vanBan.maVanBan, null);
  assert.equal(kh.vanBan.banGhi.ngayBanHanh, '2026-01-10'); assert.equal(kh.vanBan.banGhi.loaiVanBan, 'Kế hoạch');
  assert.equal(kh.them.length, 3); assert.deepEqual([kh.sua.length, kh.giuNguyen], [0, 0]);
  const t = kh.them[0];
  assert.deepEqual([t.nguon, t.nhapTu, t.trangThai, t.trangThaiXacNhan, t.chuongTrinhLienQuan, t.coQuanChuTri, t.mucDoUuTien],
    ['KE_HOACH', 'excel', 'CHUA_TRIEN_KHAI', 'da_xac_nhan', 'KH09', 'DV03', 'Thường']);
  assert.deepEqual(t.coQuanPhoiHop, ['DV01']); assert.equal('maNhiemVu' in t, false); assert.equal('ghiChuClaude' in t, false);
  assert.deepEqual(kh.ganNguoi, [{ dong: 1, maNguoiDung: 'ND-0001' }, { dong: 2, maNguoiDung: 'ND-0001' }, { dong: 3, maNguoiDung: 'ND-0002' }]);
});

test('nhiệm vụ: keHoachNhap — nhập lại: sửa đúng cột, giữ nguyên, ô người phụ trách trống không xóa, cột theo dõi không đụng, vắng mặt N7', () => {
  const T = taiThuan(), N = T.NhiemVuThuan;
  const co = [nvCo(1), nvCo(2, { chuyenVien: 'ND-0002', trangThai: 'DANG_THUC_HIEN', phanTram: 40 }), nvCo(3), nvCo(4)];
  const file = [dongF('1', { thoiHanThucHien: '2026-11-30' }), dongF('2', { chuyenVien: '' }), dongF('3')];
  const kh = j(N.keHoachNhap(VB, file, nguCanh(T, { dsVanBan: [vbCo], dsNhiemVu: co, laMoi: undefined })));
  assert.deepEqual(kh.loi, []);
  assert.equal(kh.vanBan.moi, false); assert.equal(kh.vanBan.maVanBan, 'VB-0001');
  assert.deepEqual(kh.sua, [{ ma: 'NV-2026-0001', dong: 1, thayDoi: { thoiHanThucHien: '2026-11-30' } }]);
  assert.equal(kh.giuNguyen, 2); assert.equal(kh.them.length, 0);
  assert.deepEqual(kh.vangMat, ['NV-2026-0004']);
  assert.ok(kh.nhac.some((n) => n.ma === 'N7' && n.dong === 0), JSON.stringify(kh.nhac));
});

test('nhiệm vụ: keHoachNhap — lỗi L8 (thiếu/trùng STT), L9 (văn bản), L11 (mã lạ); nhắc N4 trùng tên; lỗi mang đúng dòng', () => {
  const T = taiThuan(), N = T.NhiemVuThuan, nc = nguCanh(T, { dsVanBan: [], dsNhiemVu: [] });
  const kh = j(N.keHoachNhap(VB, [dongF('5'), dongF('5'), dongF(''), dongF('7', { maNhiemVu: 'NV-2026-9999' })], nc));
  const l = kh.loi.map((x) => x.ma + '@' + x.dong);
  assert.ok(l.includes('L8@2') && l.includes('L8@3') && l.includes('L11@4'), JSON.stringify(kh.loi));
  assert.ok(!l.includes('L8@1'));
  const khVb = j(N.keHoachNhap(Object.assign({}, VB, { ngayBanHanh: '' }), [dongF('1')], nc));
  assert.ok(khVb.loi.some((x) => x.ma === 'L9' && x.dong === 0), JSON.stringify(khVb.loi));
  assert.ok(j(N.keHoachNhap(Object.assign({}, VB, { maChuongTrinh: 'KH99' }), [dongF('1')], nc)).loi.some((x) => x.ma === 'L9' && x.dong === 0));
  const trung = j(N.keHoachNhap(VB, [dongF('1', { tenNhiemVu: 'A' }), dongF('2', { tenNhiemVu: 'a ' })], nc));
  assert.ok(trung.nhac.some((x) => x.ma === 'N4' && x.dong === 2), JSON.stringify(trung.nhac));
  const l12 = j(N.keHoachNhap(VB, [dongF('1'), dongF('2', { linhVucThucHien: 'CDS' })], nguCanh(T, { dsVanBan: [], dsNhiemVu: [], gioiHanLinhVuc: ['CDS'] })));
  assert.deepEqual(l12.loi.map((x) => x.ma + '@' + x.dong), ['L12@1']);
});

test('nhiệm vụ: viecCuaToi — của mình, chưa kết thúc, sắp theo hạn; đếm quá hạn và đến hạn 3 ngày (gồm định kỳ)', () => {
  const T = taiThuan(), N = T.NhiemVuThuan, tt = T.DuLieuGieo.BANG.DM_TrangThai;
  const ds = [
    nvCo(1, { thoiHanThucHien: '2026-12-20' }),                     // quá hạn
    nvCo(2, { thoiHanThucHien: '2026-12-31' }),                     // còn 2 ngày
    nvCo(3, { thoiHanThucHien: '2030-12-31', chuKyHan: 'Quý' }),    // định kỳ: hạn 31/12
    nvCo(4, { thoiHanThucHien: '2026-12-01', trangThai: 'HOAN_THANH' }),
    nvCo(5, { chuyenVien: 'ND-0002', emailPhuTrach: 'cv@test.local' }),
    nvCo(6, { thoiHanThucHien: '2026-12-01', ngungTheoDoi: true }),
    nvCo(7, { chuyenVien: '', emailPhuTrach: 'QT@test.local', thoiHanThucHien: '2027-02-01' })
  ];
  const kq = j(N.viecCuaToi(ds, { maNguoiDung: 'ND-0001', email: 'qt@test.local' }, '2026-12-29', tt));
  assert.deepEqual(kq.ds.map((x) => x.maNhiemVu), ['NV-2026-0001', 'NV-2026-0002', 'NV-2026-0003', 'NV-2026-0007']);
  assert.deepEqual([kq.quaHan, kq.denHan3], [1, 2]);
  assert.equal(kq.ds[0]._quaHan, true); assert.equal(kq.ds[2]._nhanKy, 'Quý IV/2026'); assert.equal(kq.ds[2]._quaHan, false);
});

test('mọi module dùng chung trong web/js/thuan đều giống hệt bản gas/thuan', () => {
  const fs = require('node:fs'), path = require('node:path');
  const goc = path.join(__dirname, '..', '..'), ds = fs.readdirSync(path.join(goc, 'web', 'js', 'thuan'));
  assert.ok(ds.includes('BaoCaoThuan.js'));
  for (const f of ds) assert.equal(fs.readFileSync(path.join(goc, 'web', 'js', 'thuan', f), 'utf8'), fs.readFileSync(path.join(goc, 'gas', 'thuan', f.replace(/\.js$/, '.gs')), 'utf8'), f);
});

test('nhiệm vụ: bản chép cho trình duyệt (web/js/thuan/NhiemVuThuan.js) giống hệt bản Apps Script — chạy npm run dong-bo-thuan sau khi sửa', () => {
  const fs = require('node:fs'), path = require('node:path'), goc = path.join(__dirname, '..', '..');
  const a = fs.readFileSync(path.join(goc, 'gas', 'thuan', 'NhiemVuThuan.gs'), 'utf8');
  const b = fs.existsSync(path.join(goc, 'web', 'js', 'thuan', 'NhiemVuThuan.js')) ? fs.readFileSync(path.join(goc, 'web', 'js', 'thuan', 'NhiemVuThuan.js'), 'utf8') : '';
  assert.ok(a === b, 'bản chép khác bản gốc');
});

// ---------- Soát cuối (01/12/2026): các lỗi người soát độc lập tìm ra ----------
test('soát C1: CHUYENVIEN nhập lại không sửa được nhiệm vụ đang thuộc lĩnh vực khác (khớp theo STT hoặc theo mã) → L12', () => {
  const T = taiThuan(), N = T.NhiemVuThuan;
  const nc = nguCanh(T, { dsVanBan: [vbCo], dsNhiemVu: [nvCo(1), nvCo(2, { linhVucThucHien: 'CDS' })], gioiHanLinhVuc: ['CDS'] });
  const theoStt = j(N.keHoachNhap(VB, [dongF('1', { linhVucThucHien: 'CDS', tenNhiemVu: 'Đổi tên' })], nc));
  assert.ok(theoStt.loi.some((l) => l.ma === 'L12' && l.dong === 1 && /NV-2026-0001/.test(l.thongBao)), JSON.stringify(theoStt.loi));
  const theoMa = j(N.keHoachNhap(VB, [dongF('9', { maNhiemVu: 'NV-2026-0001', linhVucThucHien: 'CDS' })], nc));
  assert.ok(theoMa.loi.some((l) => l.ma === 'L12' && l.dong === 1), JSON.stringify(theoMa.loi));
  // Nhiệm vụ đúng lĩnh vực của mình thì vẫn sửa được.
  const dung = j(N.keHoachNhap(VB, [dongF('2', { linhVucThucHien: 'CDS', tenNhiemVu: 'Đổi tên' })], nc));
  assert.deepEqual(dung.loi.filter((l) => l.ma === 'L12'), []);
});

test('soát I1: đổi người phụ trách thì email phụ trách theo người mới (biểu mẫu và nhập lại)', () => {
  const T = taiThuan(), N = T.NhiemVuThuan;
  const kt = j(N.kiemTra(nvKH({ chuyenVien: 'ND-0002', emailPhuTrach: 'nguoi-cu@test.local' }), nguCanh(T)));
  assert.equal(kt.banGhi.emailPhuTrach, 'cv@test.local');
  const kh = j(N.keHoachNhap(VB, [dongF('1', { chuyenVien: 'ND-0002' })], nguCanh(T, { dsVanBan: [vbCo], dsNhiemVu: [nvCo(1)] })));
  assert.deepEqual(kh.sua, [{ ma: 'NV-2026-0001', dong: 1, thayDoi: { chuyenVien: 'ND-0002', emailPhuTrach: 'cv@test.local' } }]);
});

test('soát I4: nhiệm vụ đã có nhưng chưa có người phụ trách, ô trống trong file → nhập lại gán người như xem trước báo', () => {
  const T = taiThuan(), N = T.NhiemVuThuan;
  const kh = j(N.keHoachNhap(VB, [dongF('1')], nguCanh(T, { dsVanBan: [vbCo], dsNhiemVu: [nvCo(1, { chuyenVien: '', emailPhuTrach: '' })] })));
  assert.deepEqual(kh.ganNguoi, [{ dong: 1, maNguoiDung: 'ND-0001' }]);
  assert.deepEqual(kh.sua, [{ ma: 'NV-2026-0001', dong: 1, thayDoi: { chuyenVien: 'ND-0001', emailPhuTrach: 'qt@test.local' } }]);
});

test('soát I5: khớp nhiệm vụ có kiểm tra — hai dòng cùng khớp, mã thuộc văn bản khác, STT trùng nhiệm vụ khác của văn bản', () => {
  const T = taiThuan(), N = T.NhiemVuThuan;
  const co = [nvCo(1), nvCo(2), nvCo(5, { vanBanGiaoNhiemVu: 'VB-0002', sttTrongVanBan: '1' })];
  const nc = nguCanh(T, { dsVanBan: [vbCo], dsNhiemVu: co });
  const hai = j(N.keHoachNhap(VB, [dongF('1'), dongF('9', { maNhiemVu: 'NV-2026-0001' })], nc));
  assert.ok(hai.loi.some((l) => l.ma === 'L11' && l.dong === 2 && /dòng 1/.test(l.thongBao)), JSON.stringify(hai.loi));
  const khacVb = j(N.keHoachNhap(VB, [dongF('7', { maNhiemVu: 'NV-2026-0005' })], nc));
  assert.ok(khacVb.loi.some((l) => l.ma === 'L11' && l.dong === 1 && /văn bản khác/.test(l.thongBao)), JSON.stringify(khacVb.loi));
  const vbMoi = j(N.keHoachNhap(Object.assign({}, VB, { soKyHieu: '99/KH-UBND' }), [dongF('1', { maNhiemVu: 'NV-2026-0001' })], nc));
  assert.ok(vbMoi.loi.some((l) => l.ma === 'L11' && l.dong === 1), JSON.stringify(vbMoi.loi));
  const trungStt = j(N.keHoachNhap(VB, [dongF('2', { maNhiemVu: 'NV-2026-0001' })], nc));
  assert.ok(trungStt.loi.some((l) => l.ma === 'L8' && l.dong === 1 && /NV-2026-0002/.test(l.thongBao)), JSON.stringify(trungStt.loi));
  // Đổi chỗ số thứ tự của hai nhiệm vụ trong cùng file là hợp lệ.
  const doiCho = j(N.keHoachNhap(VB, [dongF('2', { maNhiemVu: 'NV-2026-0001' }), dongF('1', { maNhiemVu: 'NV-2026-0002' })], nc));
  assert.deepEqual(doiCho.loi, []);
  // Biểu mẫu: số thứ tự đã dùng cho nhiệm vụ khác của cùng văn bản → L8.
  const kt = j(N.kiemTra(nvKH({ sttTrongVanBan: '2' }), nguCanh(T, { sttCungVanBan: ['1', ' 2 '] })));
  assert.ok(kt.loi.some((l) => l.ma === 'L8'), JSON.stringify(kt.loi));
  assert.deepEqual(j(N.kiemTra(nvKH({ sttTrongVanBan: '3' }), nguCanh(T, { sttCungVanBan: ['1', '2'] }))).loi, []);
});

test('soát I2: giá trị chọn ngoài danh sách báo lỗi ngay ở xem trước (đúng dòng), chữ hoa thường được chuẩn hóa', () => {
  const T = taiThuan(), N = T.NhiemVuThuan;
  const tuyChon = { mucDoUuTien: ['Cao', 'Thường', 'Thấp'], capBanHanh: ['Trung ương', 'Thành phố', 'Sở ngành', 'Xã', 'Khác'], loaiVanBan: ['Quyết định', 'Kế hoạch', 'Khác'] };
  const nc = nguCanh(T, { dsVanBan: [], dsNhiemVu: [], tuyChon });
  const kh = j(N.keHoachNhap(Object.assign({}, VB, { capBanHanh: 'xã', loaiVanBan: 'kế hoạch' }), [dongF('1', { mucDoUuTien: 'cao' }), dongF('2', { mucDoUuTien: 'Rất cao' })], nc));
  assert.equal(kh.vanBan.banGhi.capBanHanh, 'Xã'); assert.equal(kh.vanBan.banGhi.loaiVanBan, 'Kế hoạch');
  assert.equal(kh.them[0].mucDoUuTien, 'Cao');
  assert.deepEqual(kh.loi.map((l) => [l.dong, l.ma, l.khoa]), [[2, 'L7', 'mucDoUuTien']]);
  const vbSai = j(N.keHoachNhap(Object.assign({}, VB, { capBanHanh: 'UBND xã' }), [dongF('1')], nc));
  assert.ok(vbSai.loi.some((l) => l.dong === 0 && l.ma === 'L9' && l.khoa === 'capBanHanh'), JSON.stringify(vbSai.loi));
});

test('soát M2: cột không có trong file thì giữ nguyên giá trị đang có (không xóa, nhiệm vụ định kỳ không thành một lần)', () => {
  const T = taiThuan(), N = T.NhiemVuThuan;
  const co = [nvCo(1, { chuKyHan: 'Quý', thoiHanThucHien: '2030-12-31', thoiHanGoc: 'Hằng quý', noiDung: 'Nội dung cũ' })];
  const dong = { sttTrongVanBan: '1', tenNhiemVu: 'Nhiệm vụ 1 (sửa tên)', linhVucThucHien: 'CCHC', coQuanChuTri: 'PVHXH', coQuanPhoiHop: 'VP', sanPhamDauRa: 'Báo cáo', thoiHanThucHien: '2030-12-31' };
  const kh = j(N.keHoachNhap(VB, [dong], nguCanh(T, { dsVanBan: [vbCo], dsNhiemVu: co })));
  assert.deepEqual(kh.loi, []);
  assert.deepEqual(kh.sua, [{ ma: 'NV-2026-0001', dong: 1, thayDoi: { tenNhiemVu: 'Nhiệm vụ 1 (sửa tên)' } }]);
});

// ---------- Đợt 2d ----------
test('2d: kiemTra — lĩnh vực nhận mã, tên đầy đủ, tên ngắn (không phân biệt hoa thường); lưu lại là mã', () => {
  const T = taiThuan(), N = T.NhiemVuThuan;
  for (const lv of ['Chuyển đổi số', 'cđs', 'CDS', ' chuyển đổi số ']) {
    const kt = j(N.kiemTra(nvKH({ linhVucThucHien: lv }), nguCanh(T)));
    assert.deepEqual(kt.loi.filter((l) => l.ma === 'L2'), [], lv);
    assert.equal(kt.banGhi.linhVucThucHien, 'CDS', lv);
  }
  assert.ok(j(N.kiemTra(nvKH({ linhVucThucHien: 'Đất đai' }), nguCanh(T))).loi.some((l) => l.ma === 'L2'));
});

test('2d: kiemTraVanBan — dùng chung cho nhập file và hộp chờ: L9 dòng 0, loại mặc định, tìm văn bản cũ, chương trình', () => {
  const T = taiThuan(), N = T.NhiemVuThuan;
  const nc = nguCanh(T, { dsVanBan: [vbCo] });
  const thieu = j(N.kiemTraVanBan(Object.assign({}, VB, { ngayBanHanh: '' }), nc));
  assert.ok(thieu.loi.some((l) => l.dong === 0 && l.ma === 'L9' && l.khoa === 'ngayBanHanh'), JSON.stringify(thieu.loi));
  const cv = j(N.kiemTraVanBan({ soKyHieu: '1234/SNV-CCHC', ngayBanHanh: '2026-12-03', trichYeu: 'Về việc thử' }, Object.assign({}, nc, { loaiMacDinh: 'Công văn' })));
  assert.deepEqual(cv.loi, []); assert.equal(cv.banGhi.loaiVanBan, 'Công văn'); assert.equal(cv.maVanBan, null);
  const cu = j(N.kiemTraVanBan(VB, nc));
  assert.equal(cu.maVanBan, 'VB-0001'); assert.equal(cu.maChuongTrinh, 'KH09'); assert.equal(cu.banGhi.loaiVanBan, 'Kế hoạch');
  assert.deepEqual(cu.thayDoi, {});
});

test('2d: viecCuaToi — đếm và đánh dấu việc đang chờ xác nhận', () => {
  const T = taiThuan(), N = T.NhiemVuThuan;
  const ds = [nvCo(1), nvCo(2, { trangThai: 'CHO_XAC_NHAN', trangThaiXacNhan: 'cho_xac_nhan' })];
  const vc = j(N.viecCuaToi(ds, { maNguoiDung: 'ND-0001' }, '2026-12-01', T.DuLieuGieo.BANG.DM_TrangThai));
  assert.equal(vc.choXacNhan, 1);
  assert.deepEqual(vc.ds.map((x) => [x.maNhiemVu, x._choXacNhan]), [['NV-2026-0001', false], ['NV-2026-0002', true]]);
});

test('Việc của tôi: nhiệm vụ định kỳ đã báo cáo kỳ này không còn "đến hạn"', () => {
  const ds = [{ maNhiemVu: 'NV-1', chuyenVien: 'ND-1', chuKyHan: 'Quý', trangThai: 'DANG_THUC_HIEN' }, { maNhiemVu: 'NV-2', chuyenVien: 'ND-1', chuKyHan: 'Quý', trangThai: 'DANG_THUC_HIEN' }];
  const vc = NhiemVuThuan.viecCuaToi(ds, { maNguoiDung: 'ND-1' }, '2026-12-30', [], ['NV-1']);
  assert.equal(vc.denHan3, 1);
  assert.equal(vc.ds.find((n) => n.maNhiemVu === 'NV-1')._daBaoCaoKy, true);
  assert.equal(vc.ds[vc.ds.length - 1].maNhiemVu, 'NV-1', 'việc đã báo cáo xếp sau');
});
