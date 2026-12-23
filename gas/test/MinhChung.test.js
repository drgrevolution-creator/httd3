// Minh chứng: tải lên, xem, xóa, phạm vi theo vai, trả lời yêu cầu đầu vào bằng file, quét thư mục (giai đoạn 4).
const test = require('node:test');
const assert = require('node:assert/strict');
const { taiThuan, taiTatCa } = require('./_moiTruong');
const T = taiThuan(), M = T.MinhChungThuan;
const j = (x) => JSON.parse(JSON.stringify(x));
const loi = (ma) => (e) => e.ma === ma;

test('tên file và loại file: chỉ nhận tài liệu văn phòng, PDF, ảnh, nén; tối đa 10 MB; tên được làm sạch', () => {
  assert.equal(M.kiemFile('Báo cáo quý IV.pdf', 1000), ''); assert.equal(M.kiemFile('ảnh.JPG', 1000), '');
  for (const t of ['x.html', 'x.svg', 'x.exe', 'x.js', 'khongduoi', 'x.pdf.exe']) assert.match(M.kiemFile(t, 10), /không nhận|đuôi/i, t);
  assert.match(M.kiemFile('x.pdf', 10 * 1024 * 1024 + 1), /10 MB/); assert.match(M.kiemFile('x.pdf', 0), /rỗng/);
  assert.equal(M.tenSach(' a/b\\c:*?"<>|.pdf '), 'a-b-c-.pdf'); assert.equal(M.loaiMime('a.PDF'), 'application/pdf');
  assert.equal(M.cachXem('a.pdf'), 'pdf'); assert.equal(M.cachXem('a.png'), 'anh'); assert.equal(M.cachXem('a.docx'), '');
});

const QT = { maNguoiDung: 'ND-0001', email: 'qt@gmail.com', vaiTro: ['QUANTRI'], danhSachDonVi: ['DV03'] };
const DV1 = { maNguoiDung: 'ND-DV1', email: 'dv1@x', vaiTro: ['DONVI'], danhSachDonVi: ['DV01'] }, DV2 = { ...DV1, maNguoiDung: 'ND-DV2', danhSachDonVi: ['DV02'] }, LD = { maNguoiDung: 'ND-LD', email: 'ld@x', vaiTro: ['LANHDAO'], danhSachDonVi: [] };
function moi() {
  const ctx = taiTatCa(); ctx.PropertiesService.getScriptProperties().setProperty('GOOGLE_CLIENT_ID', 'CID'); ctx.ThietLap.thietLapLanDau({ emailQuanTri: 'qt@gmail.com' });
  const K = ctx.KhoDuLieu, nv = K.themDong('NhiemVu', { tenNhiemVu: 'Số hóa hồ sơ', nguon: 'KE_HOACH', linhVucThucHien: 'CDS', coQuanChuTri: 'DV01', trangThai: 'DANG_THUC_HIEN', trangThaiXacNhan: 'da_xac_nhan' }, QT).maNhiemVu;
  const goi = (a, d, p) => j(ctx.MinhChungGas.HANDLERS['minhChung.' + a](d, p || QT));
  const tai = (o, p) => goi('tai', { loaiDoiTuong: 'NhiemVu', maDoiTuong: nv, tenFile: 'kq.pdf', noiDung: Buffer.from('%PDF-abc').toString('base64'), ...o }, p);
  return { ctx, K, nv, goi, tai };
}

test('tải lên: file nằm ở MinhChung/<năm>/<mã nhiệm vụ>, xem lại đúng nội dung, không lộ mã file Drive cho đơn vị', () => {
  const { ctx, K, nv, goi, tai } = moi();
  const r = tai({ moTa: 'bản ký' }, DV1).minhChung; assert.equal(r.tenFile, 'kq.pdf'); assert.equal(r.kichThuoc, 8);
  const f = Object.values(ctx.__gia.files).find((x) => x.name.includes('kq.pdf')), td = ctx.__gia.folders[f.folderId], nam = ctx.__gia.folders[td.parent];
  assert.equal(td.name, nv); assert.match(nam.name, /^20\d\d$/); assert.equal(ctx.__gia.folders[nam.parent].name, 'MinhChung');
  tai({ tenFile: 'kq2.pdf' }); assert.equal(Object.values(ctx.__gia.folders).filter((x) => x.name === nv).length, 1, 'dùng lại thư mục');
  const ds = goi('doc', { loaiDoiTuong: 'NhiemVu', maDoiTuong: nv }, DV1); assert.equal(ds.minhChung.length, 2); assert.equal(ds.duocTai, true);
  assert.equal(ds.minhChung[0].fileId, undefined); assert.equal(ds.minhChung[0].link, undefined);
  const x = goi('xem', { maMinhChung: r.maMinhChung }, DV1); assert.equal(Buffer.from(x.noiDung, 'base64').toString(), '%PDF-abc'); assert.equal(x.loaiFile, 'application/pdf');
  assert.equal(K.docBang('NhatKy').filter((n) => n.bang === 'MinhChung').length, 2);
});

test('phạm vi: đơn vị khác không xem, không tải; lãnh đạo xem được nhưng không tải; file sai loại bị chặn trước khi tạo', () => {
  const { ctx, nv, goi, tai } = moi(); const ma = tai({}).minhChung.maMinhChung;
  assert.throws(() => goi('xem', { maMinhChung: ma }, DV2), loi('KHONG_CO_QUYEN')); assert.throws(() => goi('doc', { loaiDoiTuong: 'NhiemVu', maDoiTuong: nv }, DV2), loi('KHONG_CO_QUYEN')); assert.throws(() => tai({}, DV2), loi('KHONG_CO_QUYEN'));
  assert.equal(goi('doc', { loaiDoiTuong: 'NhiemVu', maDoiTuong: nv }, LD).duocTai, false); assert.ok(goi('xem', { maMinhChung: ma }, LD).noiDung); assert.throws(() => tai({}, LD), loi('KHONG_CO_QUYEN'));
  const n = Object.keys(ctx.__gia.files).length;
  assert.throws(() => tai({ tenFile: 'a.html' }), loi('DU_LIEU_KHONG_HOP_LE')); assert.throws(() => tai({ noiDung: '###' }), loi('DU_LIEU_KHONG_HOP_LE')); assert.throws(() => tai({ loaiDoiTuong: 'ChiSo' }), loi('DU_LIEU_KHONG_HOP_LE'));
  assert.throws(() => tai({ maDoiTuong: 'NV-9999-0001' }), loi('KHONG_TIM_THAY')); assert.equal(Object.keys(ctx.__gia.files).length, n);
});

test('xóa: người tải lên hoặc quản trị, phải có lý do; file vào thùng rác; không xem được nữa', () => {
  const { ctx, K, goi, tai } = moi(); const ma = tai({}).minhChung.maMinhChung;
  assert.throws(() => goi('xoa', { maMinhChung: ma, lyDo: 'nhầm' }, DV1), loi('KHONG_CO_QUYEN')); assert.throws(() => goi('xoa', { maMinhChung: ma }), loi('DU_LIEU_KHONG_HOP_LE'));
  goi('xoa', { maMinhChung: ma, lyDo: 'nhầm file' }); assert.throws(() => goi('xem', { maMinhChung: ma }), loi('KHONG_TIM_THAY'));
  assert.ok(Object.values(ctx.__gia.files).find((f) => f.name.includes('kq.pdf')).trashed); assert.equal(K.docBang('MinhChung').length, 0);
});

test('đầu vào: đơn vị gửi file thì yêu cầu thành Đã nhận; hồ sơ nhiệm vụ gồm cả file của báo cáo và đầu vào; đơn vị chỉ thấy phần mình', () => {
  const { K, nv, goi, tai } = moi();
  const yc = K.themDong('YeuCauDauVao', { maNhiemVu: nv, maDonVi: 'DV02', noiDung: 'Danh sách', trangThai: 'DA_GUI' }, QT).maYeuCau;
  tai({ loaiDoiTuong: 'YeuCauDauVao', maDoiTuong: yc, tenFile: 'ds.xlsx' }, DV2);
  const y = K.timDong('YeuCauDauVao', yc); assert.equal(y.trangThai, 'DA_NHAN'); assert.equal(y.fileNhan, 'ds.xlsx'); assert.match(y.ngayNhan, /^\d{4}-/);
  assert.throws(() => tai({ loaiDoiTuong: 'YeuCauDauVao', maDoiTuong: yc }, DV1), loi('KHONG_CO_QUYEN'));
  tai({}); assert.deepEqual(goi('doc', { loaiDoiTuong: 'NhiemVu', maDoiTuong: nv }).minhChung.map((m) => [m.tenFile, m.nguon]).sort(), [['ds.xlsx', 'Đầu vào: PKT'], ['kq.pdf', '']]);
  assert.deepEqual(goi('doc', { loaiDoiTuong: 'NhiemVu', maDoiTuong: nv }, DV1).minhChung.map((m) => m.tenFile), ['kq.pdf']);
});

test('số liệu và báo cáo kỳ: file gắn đúng bản ghi; đơn vị khác bị chặn', () => {
  const { K, nv, goi, tai } = moi();
  K.themDong('DM_ChiTieu', { maChiTieu: 'CT-A', tenChiTieu: 'Tỷ lệ', chieuDanhGia: 'Càng cao càng tốt' }, QT);
  const sl = K.themDong('SoLieuChiTieu', { maChiTieu: 'CT-A', maDauMoi: 'DV02', kyBaoCao: 'Q4-2026', giaTri: 5 }, QT).maBanGhi, bc = K.themDong('BaoCaoNhiemVu', { ma: nv, donVi: 'DV01', kyBaoCao: 'Q4-2026', trangThai: 'DANG_THUC_HIEN', phanTram: 5 }, QT).maBanGhi;
  tai({ loaiDoiTuong: 'SoLieuChiTieu', maDoiTuong: sl }, DV2); tai({ loaiDoiTuong: 'BaoCaoNhiemVu', maDoiTuong: bc }, DV1);
  assert.throws(() => goi('doc', { loaiDoiTuong: 'SoLieuChiTieu', maDoiTuong: sl }, DV1), loi('KHONG_CO_QUYEN'));
  assert.deepEqual(goi('dem', { loaiDoiTuong: 'SoLieuChiTieu', ds: [sl, 'SL-khong-co'] }, DV2).dem, { [sl]: 1 });
});

test('quét thư mục Drive (file lớn kéo tay): chỉ quản trị; thêm file chưa có trong chỉ mục, chạy lại không thêm trùng', () => {
  const { ctx, nv, goi, tai } = moi(); tai({});
  const f = Object.values(ctx.__gia.files).find((x) => x.name.includes('kq.pdf')); ctx.__gia.files.tay = { id: 'tay', name: 'video.zip', kind: 'blob', folderId: f.folderId, bytes: Buffer.alloc(5), mime: 'application/zip' };
  assert.throws(() => goi('quet', { loaiDoiTuong: 'NhiemVu', maDoiTuong: nv }, DV1), loi('KHONG_CO_QUYEN'));
  const r = goi('quet', { loaiDoiTuong: 'NhiemVu', maDoiTuong: nv }); assert.equal(r.soThem, 1); assert.match(r.link, /^https:/);
  assert.equal(goi('quet', { loaiDoiTuong: 'NhiemVu', maDoiTuong: nv }).soThem, 0);
});
