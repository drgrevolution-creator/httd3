// Màn Hôm nay theo vai (tongQuan.doc) và dán hợp đồng JSON của Claude (claude.nhap) — giai đoạn 4.
const test = require('node:test');
const assert = require('node:assert/strict');
const { taiTatCa } = require('./_moiTruong');
const j = (x) => JSON.parse(JSON.stringify(x));
const loi = (ma) => (e) => e.ma === ma;
const QT = { maNguoiDung: 'ND-0001', email: 'qt@gmail.com', vaiTro: ['QUANTRI'], danhSachDonVi: ['DV03'] };
const DV1 = { maNguoiDung: 'ND-DV1', email: 'dv1@x', vaiTro: ['DONVI'], danhSachDonVi: ['DV01'] }, LD = { maNguoiDung: 'ND-LD', email: 'ld@x', vaiTro: ['LANHDAO'], danhSachDonVi: [] };
const ngay = (n) => new Date(Date.now() + 7 * 36e5 + n * 864e5).toISOString().slice(0, 10);
function moi() {
  const ctx = taiTatCa(); ctx.PropertiesService.getScriptProperties().setProperty('GOOGLE_CLIENT_ID', 'CID'); ctx.ThietLap.thietLapLanDau({ emailQuanTri: 'qt@gmail.com' });
  const K = ctx.KhoDuLieu, them = (o) => K.themDong('NhiemVu', { nguon: 'KE_HOACH', linhVucThucHien: 'CDS', trangThai: 'DANG_THUC_HIEN', trangThaiXacNhan: 'da_xac_nhan', ...o }, QT).maNhiemVu;
  return { ctx, K, them, tq: (p) => j(ctx.TongQuanGas.HANDLERS['tongQuan.doc']({}, p || QT)), nhap: (d, p) => j(ctx.HopChoGas.HANDLERS['claude.nhap'](d, p || QT)) };
}
const so = (d, ma) => (d.o.find((x) => x.ma === ma) || {}).so;

test('quản trị: quá hạn, đến hạn 3 ngày, chờ xác nhận, cần nhắc; việc gấp xếp trước; tiến độ nộp báo cáo kỳ', () => {
  const { K, them, tq } = moi();
  const a = them({ tenNhiemVu: 'Trễ', coQuanChuTri: 'DV01', thoiHanThucHien: ngay(-2) }); them({ tenNhiemVu: 'Sắp hạn', coQuanChuTri: 'DV03', thoiHanThucHien: ngay(2) }); them({ tenNhiemVu: 'Nháp', coQuanChuTri: 'DV03', trangThaiXacNhan: 'cho_xac_nhan', thoiHanThucHien: ngay(-9) });
  K.themDong('YeuCauDauVao', { maNhiemVu: a, maDonVi: 'DV02', noiDung: 'x', hanCungCap: ngay(-1), trangThai: 'DA_GUI' }, QT);
  const d = tq(); assert.deepEqual([so(d, 'QUA_HAN'), so(d, 'DEN_HAN'), so(d, 'CHO_XAC_NHAN'), so(d, 'CAN_NHAC')], [1, 1, 1, 1]);
  assert.deepEqual(d.viec.map((v) => v.tenNhiemVu), ['Trễ', 'Sắp hạn']); assert.equal(d.baoCao.phai, 2); assert.equal(d.baoCao.da, 0); assert.deepEqual(d.baoCao.chuaNop.map((x) => x.maDonVi).sort(), ['DV01', 'DV03']);
});

test('đơn vị: chỉ số của mình, đầu vào còn nợ; lãnh đạo: chờ duyệt, đơn vị chưa nộp, không có mục của chuyên viên', () => {
  const { K, them, tq } = moi();
  const a = them({ tenNhiemVu: 'Của VP', coQuanChuTri: 'DV01', thoiHanThucHien: ngay(-2) }); them({ tenNhiemVu: 'Của Phòng', coQuanChuTri: 'DV03', thoiHanThucHien: ngay(-2) });
  K.themDong('YeuCauDauVao', { maNhiemVu: a, maDonVi: 'DV01', noiDung: 'Danh sách tổ CNSCĐ', hanCungCap: ngay(3), trangThai: 'DA_GUI' }, QT); K.themDong('YeuCauDauVao', { maNhiemVu: a, maDonVi: 'DV02', noiDung: 'khác', trangThai: 'DA_GUI' }, QT);
  const d = tq(DV1); assert.equal(so(d, 'QUA_HAN'), 1); assert.equal(so(d, 'CHUA_BAO_CAO'), 1); assert.equal(so(d, 'DAU_VAO'), 1); assert.deepEqual(d.dauVao.map((y) => y.noiDung), ['Danh sách tổ CNSCĐ']); assert.equal(so(d, 'CHO_XAC_NHAN'), undefined); assert.ok(!JSON.stringify(d).includes('Của Phòng'));
  const l = tq(LD); assert.equal(so(l, 'QUA_HAN'), 2); assert.equal(so(l, 'CHO_DUYET'), 0); assert.equal(so(l, 'CHO_XAC_NHAN'), undefined);
});

const HD = { phienBanHopDong: 2, nguon: { soKyHieu: '99/CV-UBND', ngayBanHanh: '2026-12-20', coQuanBanHanh: 'UBND TP', trichYeu: 'Triển khai', capBanHanh: 'Thành phố' }, nhiemVu: [{ tenNhiemVu: 'Tổng hợp số liệu Đề án 06', linhVucThucHien: 'CDS', thoiHanThucHien: ngay(9), coQuanChuTri: 'DV03', nguon: 'KE_HOACH' }] };
test('dán hợp đồng: xem trước không ghi gì; ghi thì nhiệm vụ luôn chờ xác nhận và có mã phiếu; dán lại cùng nội dung có mã ngoài thì không tạo trùng', () => {
  const { K, nhap } = moi(), s = JSON.stringify({ ...HD, nhiemVu: [{ ...HD.nhiemVu[0], maNgoai: 'x-1' }] });
  const x = nhap({ hopDong: s, cheDo: 'xemTruoc' }); assert.notEqual(x.trangThai, 'LOI', JSON.stringify(x.loi)); assert.equal(x.nhiemVu.length, 1); assert.equal(x.nhiemVu[0].tenNhiemVu, 'Tổng hợp số liệu Đề án 06'); assert.equal(K.docBang('NhiemVu').length, 0); assert.equal(K.docBang('HopThuClaude').length, 0);
  const g = nhap({ hopDong: s, cheDo: 'ghi' }); assert.equal(g.maNhiemVu.length, 1); const n = K.timDong('NhiemVu', g.maNhiemVu[0]); assert.equal(n.trangThaiXacNhan, 'cho_xac_nhan'); assert.equal(n.maPhieuClaude, g.maPhieu); assert.equal(n.nhapTu, 'claude'); assert.equal(K.docBang('HopThuClaude').length, 1);
  assert.equal(nhap({ hopDong: s, cheDo: 'ghi' }).maNhiemVu.length, 0); assert.equal(K.docBang('NhiemVu').length, 1);
});
test('dán hợp đồng: bọc trong khối mã ``` vẫn đọc được; JSON sai báo lỗi, không ghi', () => {
  const { K, nhap } = moi(); assert.notEqual(nhap({ hopDong: '```json\n' + JSON.stringify(HD) + '\n```', cheDo: 'xemTruoc' }).trangThai, 'LOI');
  const x = nhap({ hopDong: '{sai', cheDo: 'xemTruoc' }); assert.equal(x.trangThai, 'LOI'); assert.ok(x.loi.length);
  const y = nhap({ hopDong: '{sai', cheDo: 'ghi' }); assert.equal(y.trangThai, 'LOI'); assert.equal(K.docBang('NhiemVu').length, 0); assert.throws(() => nhap({ hopDong: '' }), loi('DU_LIEU_KHONG_HOP_LE'));
});
