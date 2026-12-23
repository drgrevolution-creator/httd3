// Báo cáo tiến độ theo kỳ (đợt 2b) — lớp thuần.
const test = require('node:test');
const assert = require('node:assert/strict');
const { taiThuan } = require('./_moiTruong');
const { BaoCaoThuan: B, DuLieuGieo } = taiThuan();

const DV = DuLieuGieo.BANG.DM_DonVi.concat([{ maDonVi: 'NG01', tenVietTat: 'STTTT', nhom: 'NGOAI', dangHoatDong: true }]);
const TT = DuLieuGieo.BANG.DM_TrangThai;
const Q4 = DuLieuGieo.BANG.DM_KyBaoCao.find((k) => k.maKy === 'Q4-2026');
const nv = (o) => ({ maNhiemVu: 'NV-1', coQuanChuTri: 'DV03', coQuanPhoiHop: ['DV01', 'NG01'], trangThai: 'DANG_THUC_HIEN', trangThaiXacNhan: 'da_xac_nhan', ...o });

test('báo cáo: đơn vị phải báo cáo = chủ trì + phối hợp, bỏ đơn vị ngoài xã và đơn vị ngừng', () => {
  assert.deepEqual(B.donViPhaiBaoCao(nv(), DV), [{ ma: 'DV03', vaiTro: 'Chủ trì' }, { ma: 'DV01', vaiTro: 'Phối hợp' }]);
  assert.deepEqual(B.donViPhaiBaoCao(nv({ coQuanPhoiHop: ['DV03'] }), DV).length, 1);
  const ngung = DV.map((d) => (d.maDonVi === 'DV01' ? { ...d, dangHoatDong: false } : d));
  assert.equal(B.donViPhaiBaoCao(nv(), ngung).length, 1);
});

test('báo cáo: nhiệm vụ thuộc kỳ', () => {
  const co = (o) => B.thuocKy(nv(o), Q4, TT);
  assert.equal(co({}), true);
  assert.equal(co({ trangThaiXacNhan: 'cho_xac_nhan' }), false);
  assert.equal(co({ trangThai: 'HUY' }), false);
  assert.equal(co({ ngungTheoDoi: true }), false);
  assert.equal(co({ trangThai: 'HOAN_THANH', hoanThanhLuc: '2026-09-15T08:00:00+07:00' }), false);
  assert.equal(co({ trangThai: 'HOAN_THANH', hoanThanhLuc: '2026-11-15T08:00:00+07:00' }), true, 'hoàn thành trong kỳ vẫn báo cáo kỳ đó');
  assert.equal(co({ chuKyHan: 'Quý', thoiHanThucHien: '2026-09-30' }), false, 'định kỳ đã hết thời gian theo dõi');
  assert.equal(co({ thoiHanThucHien: '2026-09-30' }), true, 'một lần quá hạn vẫn phải báo cáo');
  assert.equal(co({ taoLuc: '2027-01-05T08:00:00+07:00' }), false, 'giao sau khi kỳ kết thúc');
  assert.equal(co({ taoLuc: '2027-01-05T08:00:00+07:00', nhapTu: 'chuyen_doi' }), true, 'chuyển từ HTTD 2.0 thì ngày tạo không nói lên ngày giao');
});

test('báo cáo: kỳ mặc định theo cấu hình; kỳ đã qua quá 15 ngày thì tự chọn quý hiện tại', () => {
  const ds = DuLieuGieo.BANG.DM_KyBaoCao.concat(DuLieuGieo.kyCuaNam(2027));
  assert.equal(B.kyMacDinh(ds, '2026-12-23', 'Q4-2026').maKy, 'Q4-2026');
  assert.equal(B.kyMacDinh(ds, '2027-01-10', 'Q4-2026').maKy, 'Q4-2026');
  assert.equal(B.kyMacDinh(ds, '2027-02-01', 'Q4-2026').maKy, 'Q1-2027');
  assert.equal(B.kyMacDinh(ds, '2027-02-01', '').maKy, 'Q1-2027');
  assert.equal(B.kyMacDinh([], '2027-02-01', ''), null);
});

test('kỳ của một năm: 12 tháng, 4 quý, 6 tháng, 9 tháng, năm; hạn chốt ngày 20 (năm: 20/11)', () => {
  const ds = DuLieuGieo.kyCuaNam(2027);
  assert.equal(ds.length, 19);
  const t = Object.fromEntries(ds.map((k) => [k.maKy, k]));
  assert.deepEqual([t['T02-2027'].tuNgay, t['T02-2027'].denNgay, t['T02-2027'].hanChot, t['T02-2027'].tenKy], ['2027-02-01', '2027-02-28', '2027-02-20', 'Tháng 2/2027']);
  assert.deepEqual([t['Q1-2027'].tenKy, t['Q1-2027'].denNgay, t['Q1-2027'].hanChot], ['Quý I/2027', '2027-03-31', '2027-03-20']);
  assert.equal(t['6T-2027'].tenKy, '6 tháng đầu năm 2027'); assert.equal(t['6C-2027'], undefined);
  assert.equal(t['N-2027'].hanChot, '2027-11-20');
});

const bc = (o) => ({ maBanGhi: 'BC-1', ma: 'NV-1', donVi: 'DV03', vaiTroDonVi: 'Chủ trì', kyBaoCao: 'Q4-2026', trangThai: 'DANG_THUC_HIEN', phanTram: 60, ketQua: 'Đã làm A', vuongMac: '', trangThaiDuyet: 'CHO_DUYET', ...o });

test('tổng hợp kỳ: phần trăm chung theo đơn vị chủ trì, ghép kết quả theo đơn vị, nêu đơn vị chưa báo cáo', () => {
  const t = B.tongHop(nv(), [bc()], Q4, { donVi: DV, chiDaDuyet: false });
  assert.deepEqual([t.ma, t.kyBaoCao, t.soDonViPhaiBC, t.soDonViDaBC, t.donViChuaBC, t.phanTramChung, t.trangThaiChung, t.trangThaiDuyet], ['NV-1', 'Q4-2026', 2, 1, 'VP', 60, 'DANG_THUC_HIEN', 'CHO_DUYET']);
  assert.equal(t.ketQuaGhep, '[PVHXH] Đã làm A');
  const ca2 = B.tongHop(nv(), [bc({ trangThaiDuyet: 'DA_DUYET' }), bc({ donVi: 'DV01', vaiTroDonVi: 'Phối hợp', phanTram: 100, ketQua: 'Xong B', vuongMac: 'Thiếu người', trangThaiDuyet: 'DA_DUYET' })], Q4, { donVi: DV });
  assert.deepEqual([ca2.soDonViDaBC, ca2.donViChuaBC, ca2.phanTramChung, ca2.trangThaiDuyet], [2, '', 60, 'DA_DUYET']);
  assert.equal(ca2.vuongMacGhep, '[VP] Thiếu người');
});

test('tổng hợp kỳ: chưa có chủ trì thì lấy trung bình; bản trả lại không tính; chỉ tính đã duyệt khi cấu hình', () => {
  const ph = nv({ coQuanPhoiHop: ['DV01', 'DV02'] });
  const t = B.tongHop(ph, [bc({ donVi: 'DV01', vaiTroDonVi: 'Phối hợp', phanTram: 40 }), bc({ donVi: 'DV02', vaiTroDonVi: 'Phối hợp', phanTram: 61 })], Q4, { donVi: DV });
  assert.equal(t.phanTramChung, 50.5);
  const tl = B.tongHop(nv(), [bc({ trangThaiDuyet: 'TRA_LAI' })], Q4, { donVi: DV });
  assert.deepEqual([tl.soDonViDaBC, tl.phanTramChung, tl.trangThaiDuyet, tl.ketQuaGhep], [0, '', 'TRA_LAI', '']);
  assert.equal(B.tongHop(nv(), [bc()], Q4, { donVi: DV, chiDaDuyet: true }).soDonViDaBC, 0);
});

test('kiểm tra một báo cáo: trạng thái, phần trăm, kết quả', () => {
  const k = (o) => B.kiemBaoCao({ trangThai: 'DANG_THUC_HIEN', phanTram: 50, ketQua: 'x', ...o }, TT);
  assert.deepEqual(k({}).loi, []);
  assert.equal(k({ trangThai: 'CHO_DUYET' }).loi[0].khoa, 'trangThai');
  assert.equal(k({ phanTram: 120 }).loi[0].khoa, 'phanTram');
  assert.equal(k({ ketQua: ' ' }).loi[0].khoa, 'ketQua');
  assert.equal(k({ trangThai: 'HOAN_THANH', phanTram: '' }).banGhi.phanTram, 100);
  assert.equal(k({ trangThai: 'CHUA_TRIEN_KHAI', phanTram: '', ketQua: '', vuongMac: 'Chưa có kinh phí' }).loi.length, 0, 'chưa triển khai: chỉ cần nêu vướng mắc');
  assert.equal(k({ trangThai: 'CHUA_TRIEN_KHAI', phanTram: '', ketQua: '', vuongMac: '' }).loi.length, 1);
});

test('đồng bộ về nhiệm vụ khi duyệt: chỉ báo cáo chủ trì của kỳ mới nhất; hoàn thành thì kết thúc nhiệm vụ một lần', () => {
  const dsKy = DuLieuGieo.BANG.DM_KyBaoCao, gio = '2026-12-23T08:00:00+07:00';
  const d = (n, b, ds) => B.dongBo(n, b, ds || [b], dsKy, gio);
  assert.deepEqual(d(nv(), bc()), { trangThai: 'DANG_THUC_HIEN', phanTram: 60, ketQua: 'Đã làm A', vuongMac: '' });
  assert.equal(d(nv(), bc({ donVi: 'DV01', vaiTroDonVi: 'Phối hợp' })), null);
  assert.equal(d(nv(), bc({ kyBaoCao: 'Q3-2026' }), [bc({ kyBaoCao: 'Q3-2026' }), bc({ maBanGhi: 'BC-2' })]), null, 'đã có báo cáo kỳ sau');
  const ht = d(nv(), bc({ trangThai: 'HOAN_THANH', phanTram: 100 }));
  assert.deepEqual([ht.trangThai, ht.phanTram, ht.hoanThanhLuc], ['HOAN_THANH', 100, gio]);
  assert.match(ht.lyDoKetThuc, /báo cáo kỳ Quý IV\/2026/);
  const dk = d(nv({ chuKyHan: 'Quý' }), bc({ trangThai: 'HOAN_THANH', phanTram: 100 }));
  assert.equal(dk.trangThai, 'DANG_THUC_HIEN'); assert.equal('hoanThanhLuc' in dk, false);
  assert.equal(d(nv({ trangThai: 'HOAN_THANH' }), bc()), null, 'nhiệm vụ đã kết thúc thì không mở lại');
});

test('nhiệm vụ định kỳ đã báo cáo kỳ hiện tại', () => {
  const dsKy = DuLieuGieo.BANG.DM_KyBaoCao, n = nv({ chuKyHan: 'Quý' });
  assert.deepEqual(B.daBaoCaoKy([n], [bc()], dsKy, '2026-12-23'), ['NV-1']);
  assert.deepEqual(B.daBaoCaoKy([n], [bc({ trangThaiDuyet: 'TRA_LAI' })], dsKy, '2026-12-23'), []);
  assert.deepEqual(B.daBaoCaoKy([n], [bc({ kyBaoCao: 'Q3-2026' })], dsKy, '2026-12-23'), []);
  assert.deepEqual(B.daBaoCaoKy([nv()], [bc()], dsKy, '2026-12-23'), [], 'nhiệm vụ một lần không tính');
});
