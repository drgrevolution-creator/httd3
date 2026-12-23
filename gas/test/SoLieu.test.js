// Số liệu chỉ tiêu theo kỳ: phân công, nhập, yêu cầu gửi lại, tổng hợp, ngưỡng, cảnh báo, gộp chỉ tiêu (giai đoạn 3).
const test = require('node:test');
const assert = require('node:assert/strict');
const { taiThuan, taiTatCa } = require('./_moiTruong');
const T = taiThuan(), S = T.SoLieuThuan;
const j = (x) => JSON.parse(JSON.stringify(x));
const DV = T.DuLieuGieo.BANG.DM_DonVi, LOAI = T.DuLieuGieo.BANG.DM_LoaiGiaTri;
const TM = 'Cộng tử số / cộng mẫu số';
const pc = (o) => ({ maPhanCong: 'PC-1', maChiTieu: 'CT-1', nhomDauMoiNhap: ['DV'], cachTongHop: TM, donViTinh: '%', ...o });
const ct = (o) => ({ maChiTieu: 'CT-1', tenChiTieu: 'Tỷ lệ', donViTinh: '%', chieuDanhGia: 'Càng cao càng tốt', ...o });
const sl = (o) => ({ maBanGhi: 'SL-1', maChiTieu: 'CT-1', maDauMoi: 'DV01', kyBaoCao: 'Q4-2026', tuSo: 1, mauSo: 2, giaTri: 50, ...o });

test('đọc số kiểu Việt Nam', () => {
  assert.deepEqual(['1.200', '0,8', '10', '1.924.469,5', ' 12 ', '', '10,000', 7].map(S.docSo), [1200, 0.8, 10, 1924469.5, 12, '', 10000, 7]);
  assert.equal(S.docSo('abc'), null); assert.equal(S.docSo('1.2.3'), null);
});

test('đầu mối phải nộp: theo nhóm, nhiều nhóm, nhóm XA là Phòng Văn hóa – Xã hội, bỏ đơn vị ngừng', () => {
  assert.equal(S.dauMoi(pc(), DV).length, 9); assert.equal(S.dauMoi(pc({ nhomDauMoiNhap: ['DV', 'TH'] }), DV).length, 25);
  assert.deepEqual(j(S.dauMoi(pc({ nhomDauMoiNhap: ['XA'] }), DV)), ['DV03']); assert.deepEqual(j(S.dauMoi(pc({ nhomDauMoiNhap: ['XA', 'DV'] }), DV)).filter((x) => x === 'DV03').length, 1);
  assert.equal(S.dauMoi(pc(), DV.map((d) => d.maDonVi === 'DV09' ? { ...d, dangHoatDong: false } : d)).length, 8);
});

test('chỉ tiêu phải nộp trong kỳ theo chu kỳ báo cáo; chưa ghi chu kỳ thì kỳ nào cũng thu', () => {
  const q3 = { loaiKy: 'Quý', denNgay: '2026-09-30' }, q4 = { loaiKy: 'Quý', denNgay: '2026-12-31' }, q2 = { loaiKy: 'Quý', denNgay: '2026-06-30' }, t10 = { loaiKy: 'Tháng', denNgay: '2026-10-31' };
  assert.deepEqual(['Tháng', 'Quý', '6 tháng', 'Năm', ''].map((c) => [t10, q2, q3, q4].map((k) => +S.thuocKy(ct({ chuKyBaoCao: c }), k)).join('')), ['1111', '0111', '0101', '0001', '1111']);
});

test('kiểu nhập và hệ số: tử/mẫu hay một giá trị; hệ số của chỉ tiêu, của loại giá trị, 100 khi đơn vị là %', () => {
  assert.equal(S.kieuNhap(pc()), 'TU_MAU'); assert.equal(S.kieuNhap(pc({ cachTongHop: 'Cộng dồn' })), 'GIA_TRI');
  assert.equal(S.kieuNhap(pc({ cachTongHop: 'Đầu mối nhập trực tiếp' })), 'GIA_TRI'); assert.equal(S.kieuNhap(pc({ cachTongHop: 'Đầu mối nhập trực tiếp', cauHoiMauSo: 'Tổng số hồ sơ' })), 'TU_MAU');
  assert.equal(S.heSo(ct(), pc(), LOAI), 100); assert.equal(S.heSo(ct({ donViTinh: 'người/bác sĩ' }), pc({ donViTinh: '' }), LOAI), 1);
  assert.equal(S.heSo(ct({ heSoNhan: 10000 }), pc(), LOAI), 10000); assert.equal(S.heSo(ct({ donViTinh: 'x', loaiGiaTri: 'TY_LE' }), pc({ donViTinh: '' }), LOAI), 100);
});

test('kiểm số liệu: tính giá trị; mẫu 0 thì không có giá trị; tử lớn hơn mẫu phải giải thích; số âm, chữ thì báo đúng ô', () => {
  const k = (d, p) => S.kiemSoLieu(d, p || pc(), ct(), LOAI);
  assert.equal(k({ tuSo: '1.200', mauSo: '1.600' }).banGhi.giaTri, 75);
  assert.equal(k({ tuSo: 1, mauSo: 3 }).banGhi.giaTri, 33.3333);
  const khong = k({ tuSo: 0, mauSo: 0 }); assert.equal(khong.loi.length, 0); assert.equal(khong.banGhi.giaTri, '');
  assert.equal(k({ tuSo: 2, mauSo: 0 }).loi[0].khoa, 'mauSo'); assert.equal(k({ tuSo: '', mauSo: 5 }).loi[0].khoa, 'tuSo'); assert.equal(k({ tuSo: 'x', mauSo: 5 }).loi[0].khoa, 'tuSo'); assert.equal(k({ tuSo: -1, mauSo: 5 }).loi[0].khoa, 'tuSo');
  assert.equal(k({ tuSo: 6, mauSo: 5 }).loi[0].khoa, 'ghiChu'); assert.equal(k({ tuSo: 6, mauSo: 5, ghiChu: 'vượt kế hoạch' }).loi.length, 0);
  assert.equal(k({ giaTri: '12,5' }, pc({ cachTongHop: 'Cộng dồn' })).banGhi.giaTri, 12.5); assert.equal(k({ giaTri: '' }, pc({ cachTongHop: 'Cộng dồn' })).loi[0].khoa, 'giaTri');
});

test('tổng hợp: tổng tử chia tổng mẫu (không lấy trung bình); số bị yêu cầu gửi lại không tính; đơn vị nhập 0/0 vẫn là đã nộp', () => {
  const ds = [sl({ tuSo: 1, mauSo: 10, giaTri: 10 }), sl({ maDauMoi: 'DV02', tuSo: 90, mauSo: 90, giaTri: 100 }), sl({ maDauMoi: 'DV03', tuSo: 0, mauSo: 0, giaTri: '' }), sl({ maDauMoi: 'DV04', tuSo: 5, mauSo: 100, canGuiLai: true })];
  const t = j(S.tongHop(pc(), ct(), ds, DV, LOAI));
  assert.deepEqual([t.tongTuSo, t.tongMauSo, t.giaTriToanXa, t.dauMoiDaNop, t.dauMoiPhaiNop], [91, 100, 91, 3, 9]);
  assert.ok(t.chuaNop.includes('DV04') && t.chuaNop.length === 6); assert.equal(t.trangThaiThuThap, 'Thiếu 6 đầu mối');
  assert.equal(j(S.tongHop(pc({ cachTongHop: 'Cộng dồn' }), ct(), [sl({ giaTri: 3 }), sl({ maDauMoi: 'DV02', giaTri: 4 })], DV, LOAI)).giaTriToanXa, 7);
  assert.equal(j(S.tongHop(pc(), ct(), [], DV, LOAI)).giaTriToanXa, ''); assert.equal(j(S.tongHop(pc(), ct(), [], DV, LOAI)).trangThaiThuThap, 'Chưa có số liệu');
  assert.equal(j(S.tongHop(pc({ nhomDauMoiNhap: ['XA'], cachTongHop: 'Đầu mối nhập trực tiếp' }), ct(), [sl({ maDauMoi: 'DV03', giaTri: 88 })], DV, LOAI)).trangThaiThuThap, 'Đủ');
});

const mt = (...a) => a.map(([giaiDoan, so]) => ({ giaiDoan, nguyenVan: String(so), phep: '=', so }));
const dong = (o) => ({ maTrongBo: 'A:1', maBo: 'A', maChiTieu: 'CT-1', tinhTrangHieuLuc: 'Còn hiệu lực', ...o });
test('ngưỡng: mốc gần nhất chưa qua; trong mốc lấy cao nhất (chiều thấp lấy thấp nhất); bỏ dòng hết hiệu lực; mốc dạng khoảng lấy năm cuối', () => {
  const ds = [dong({ mucTieu: mt(['2027', 80], ['2030', 100]) }), dong({ maTrongBo: 'B:1', maBo: 'B', mucTieu: mt(['2027', 90]) }), dong({ maTrongBo: 'C:1', maBo: 'C', tinhTrangHieuLuc: 'Hết hiệu lực', mucTieu: mt(['2026', 5]) })];
  assert.deepEqual(j(S.nguong(ds, 2026, 'Càng cao càng tốt')), { nam: 2027, so: 90, nguon: 'B:1' });
  assert.equal(S.nguong(ds, 2026, 'Càng thấp càng tốt').so, 80); assert.equal(S.nguong(ds, 2028, '').so, 100); assert.equal(S.nguong(ds, 2035, '').nam, 2030, 'mọi mốc đã qua: lấy mốc cuối');
  assert.equal(S.nguong([dong({ mucTieu: mt(['2026-2030', 70]) })], 2027, '').nam, 2030); assert.equal(S.nguong([dong({ mucTieu: [] })], 2026, ''), null);
  assert.equal(S.nguong([dong({ mucTieu: JSON.stringify(mt(['2027', 70])) })], 2026, '').so, 70);
});

test('đánh giá: tỷ lệ đạt và màu; chiều thấp thì đảo; thiếu số liệu hoặc ngưỡng thì không đánh giá', () => {
  assert.deepEqual(j(S.danhGia(90, 90, 'Càng cao càng tốt')), { tyLeDat: 100, mau: 'xanh', nhan: 'Đạt' }); assert.equal(S.danhGia(80, 100, '').mau, 'vang'); assert.equal(S.danhGia(79.9, 100, '').mau, 'do');
  assert.equal(S.danhGia(5, 10, 'Càng thấp càng tốt').mau, 'xanh'); assert.equal(S.danhGia(20, 10, 'Càng thấp càng tốt').tyLeDat, 50); assert.equal(S.danhGia(0, 10, 'Càng thấp càng tốt').mau, 'xanh');
  assert.equal(S.danhGia('', 10, ''), null); assert.equal(S.danhGia(5, null, ''), null);
});

test('cảnh báo: lệch ngưỡng cùng mốc, nhiều mốc khác nhau, lệch cơ quan chủ trì đo lường', () => {
  const c = j(S.canhBao([dong({ mucTieu: mt(['2027', 80]), coQuanChuTriThuThap: 'Bộ KH&CN' }), dong({ maTrongBo: 'B:1', maBo: 'B', mucTieu: mt(['2027', 90], ['2030', 100]), coQuanChuTriThuThap: 'Bộ Nội vụ' })]));
  assert.deepEqual(c.map((x) => x.loai), ['LECH_NGUONG', 'NHIEU_MOC', 'LECH_CO_QUAN']); assert.match(c[0].chiTiet, /2027.*80.*90/);
  assert.equal(S.canhBao([dong({ mucTieu: mt(['2027', 80]), coQuanChuTriThuThap: 'Bộ Nội vụ' }), dong({ maBo: 'B', mucTieu: mt(['2027', 80]), coQuanChuTriThuThap: ' bộ nội vụ ' })]).length, 0);
});

// ---------- Lớp kết nối ----------
const QT = { maNguoiDung: 'ND-0001', email: 'qt@gmail.com', vaiTro: ['QUANTRI'], danhSachDonVi: ['DV03'] };
const VP = { maNguoiDung: 'ND-0002', email: 'vp@gmail.com', vaiTro: ['DONVI'], danhSachDonVi: ['DV01'] };
const CV = { maNguoiDung: 'ND-0003', email: 'cv@gmail.com', vaiTro: ['CHUYENVIEN'], danhSachDonVi: ['DV03'] };
function moi() {
  const ctx = taiTatCa(); ctx.PropertiesService.getScriptProperties().setProperty('GOOGLE_CLIENT_ID', 'CID');
  ctx.ThietLap.thietLapLanDau({ emailQuanTri: 'qt@gmail.com' });
  const K = ctx.KhoDuLieu;
  K.themDong('DM_ChiTieu', { maChiTieu: 'CT-A', tenChiTieu: 'Tỷ lệ hồ sơ trực tuyến', donViTinh: '', chieuDanhGia: 'Càng cao càng tốt', loaiGiaTri: 'TY_LE' }, QT);
  K.themDong('DM_ChiTieu', { maChiTieu: 'CT-B', tenChiTieu: 'Số lớp tập huấn', chieuDanhGia: 'Càng cao càng tốt' }, QT);
  const goi = (act, d, p) => j(ctx.SoLieuGas.HANDLERS['soLieu.' + act](d || {}, p || QT));
  goi('luuPhanCong', { banGhi: { maChiTieu: 'CT-A', nhomDauMoiNhap: ['DV'], cachTongHop: TM, cauHoiTuSo: 'Số hồ sơ trực tuyến?', cauHoiMauSo: 'Tổng hồ sơ?', donViTinh: '%' } });
  goi('luuPhanCong', { banGhi: { maChiTieu: 'CT-B', nhomDauMoiNhap: ['XA'], cachTongHop: 'Đầu mối nhập trực tiếp', donViTinh: 'lớp' } });
  return { ctx, K, goi };
}
const Q4 = 'Q4-2026', loi = (ma) => (e) => e.ma === ma;

test('phân công: chọn nhiều nhóm, một chỉ tiêu một phân công, sửa, ngừng', () => {
  const { K, goi } = moi();
  assert.throws(() => goi('luuPhanCong', { banGhi: { maChiTieu: 'CT-A', nhomDauMoiNhap: ['DV'], cachTongHop: TM } }), (e) => /đã có phân công/.test(e.thongBao));
  assert.throws(() => goi('luuPhanCong', { banGhi: { maChiTieu: 'CT-9', nhomDauMoiNhap: ['DV'], cachTongHop: TM } }), loi('DU_LIEU_KHONG_HOP_LE'));
  const ma = K.docBang('ChiTieu_PhanCong')[0].maPhanCong;
  goi('luuPhanCong', { maPhanCong: ma, banGhi: { nhomDauMoiNhap: ['DV', 'TH'] } }); assert.deepEqual(j(K.timDong('ChiTieu_PhanCong', ma).nhomDauMoiNhap), ['DV', 'TH']);
  goi('ngungPhanCong', { maPhanCong: ma, lyDo: 'gộp chỉ tiêu' }); assert.equal(goi('doc', { kyBaoCao: Q4 }).phanCong.length, 1);
});

test('nhập số liệu: đơn vị chỉ nhập cho mình; tính giá trị; tổng hợp kỳ được ghi; một dòng sai thì không ghi gì', () => {
  const { K, goi } = moi();
  assert.throws(() => goi('gui', { kyBaoCao: Q4, ds: [{ maChiTieu: 'CT-A', maDauMoi: 'DV02', tuSo: 1, mauSo: 2 }] }, VP), loi('KHONG_CO_QUYEN'));
  assert.throws(() => goi('gui', { kyBaoCao: Q4, ds: [{ maChiTieu: 'CT-A', maDauMoi: 'DV01', tuSo: 1, mauSo: 2 }, { maChiTieu: 'CT-A', maDauMoi: 'DV02', tuSo: 'x', mauSo: 2 }] }), (e) => e.chiTiet[0].dong === 1 && e.chiTiet[0].khoa === 'tuSo');
  assert.equal(K.docBang('SoLieuChiTieu').length, 0);
  const r = goi('gui', { kyBaoCao: Q4, ds: [{ maChiTieu: 'CT-A', maDauMoi: 'DV01', tuSo: '30', mauSo: '40', nguonSoLieu: 'Hệ thống giải quyết TTHC' }] }, VP);
  assert.deepEqual([r.soThem, r.soSua, r.giuNguyen], [1, 0, 0]);
  const b = K.docBang('SoLieuChiTieu')[0]; assert.deepEqual([b.giaTri, b.nhom, b.nguoiNhap, b.cachNhap], [75, 'DV', 'vp@gmail.com', 'Web app']);
  const t = K.docBang('TongHopChiTieuKy')[0]; assert.deepEqual([t.giaTriToanXa, t.dauMoiDaNop, t.dauMoiPhaiNop], [75, 1, 9]);
  assert.throws(() => goi('gui', { kyBaoCao: Q4, ds: [{ maChiTieu: 'CT-B', maDauMoi: 'DV01', giaTri: 1 }] }, VP), (e) => /không được phân công/.test(e.thongBao));
});

test('sửa số: phải ghi lý do, bản cũ vào lịch sử; nhập y hệt thì giữ nguyên; bị yêu cầu gửi lại thì không cần lý do', () => {
  const { K, goi } = moi(), g = (o, p) => goi('gui', { kyBaoCao: Q4, ds: [{ maChiTieu: 'CT-A', maDauMoi: 'DV01', tuSo: 30, mauSo: 40, ...o }] }, p || VP);
  g(); assert.equal(g().giuNguyen, 1);
  assert.throws(() => g({ tuSo: 32 }), (e) => e.chiTiet[0].khoa === 'lyDo');
  g({ tuSo: 32, lyDo: 'đếm sót 2 hồ sơ' });
  const ma = K.docBang('SoLieuChiTieu')[0].maBanGhi, ls = goi('lichSu', { maBanGhi: ma }, VP).lichSu;
  assert.equal(ls.length, 1); assert.deepEqual([ls[0].tuSo, ls[0].lyDo, ls[0].nguoiThayThe], [30, 'đếm sót 2 hồ sơ', 'vp@gmail.com']);
  assert.throws(() => goi('yeuCauGuiLai', { ds: [ma], lyDo: '' }), loi('DU_LIEU_KHONG_HOP_LE'));
  goi('yeuCauGuiLai', { ds: [ma], lyDo: 'mẫu số chưa đúng' }, CV);
  assert.equal(K.docBang('TongHopChiTieuKy')[0].dauMoiDaNop, 0, 'số bị yêu cầu gửi lại không tính');
  g({ tuSo: 32, mauSo: 45 }); const s = K.timDong('SoLieuChiTieu', ma); assert.deepEqual([s.canGuiLai, s.lyDoGuiLai, s.mauSo], [false, '', 45]);
});

test('soLieu.doc: đơn vị chỉ thấy chỉ tiêu và số của mình, kèm số kỳ trước; quản trị thấy tất cả và tiến độ', () => {
  const { goi } = moi();
  goi('gui', { kyBaoCao: 'Q3-2026', ds: [{ maChiTieu: 'CT-A', maDauMoi: 'DV01', tuSo: 10, mauSo: 40 }] }); goi('gui', { kyBaoCao: Q4, ds: [{ maChiTieu: 'CT-A', maDauMoi: 'DV02', tuSo: 1, mauSo: 2 }] });
  const d = goi('doc', { kyBaoCao: Q4 }, VP);
  assert.deepEqual(d.phanCong.map((p) => p.maChiTieu), ['CT-A']); assert.equal(d.soLieu.length, 0); assert.deepEqual([d.kyTruoc[0].tuSo, d.kyTruoc[0].giaTri], [10, 25]); assert.equal(d.tongHop.length, 0);
  const q = goi('doc', { kyBaoCao: Q4 }); assert.equal(q.phanCong.length, 2); assert.equal(q.phanCong[0].kieuNhap, 'TU_MAU'); assert.equal(q.tongHop.find((t) => t.maChiTieu === 'CT-A').giaTriToanXa, 50);
});

test('theo dõi ngưỡng: ghép giá trị kỳ với mục tiêu của các bộ, có đánh giá và cảnh báo', () => {
  const { K, goi } = moi();
  K.themDong('DM_BoChiTieu', { maBo: 'BO-X', tenBo: 'Bộ X', loaiHeThong: 'Địa phương' }, QT);
  K.ghiLo('ChiTieu_TrongBo', { them: [{ maTrongBo: 'BO-X:1', maBo: 'BO-X', maGoc: '1', sttTrongBo: '1', tenNguyenVan: 'Hồ sơ trực tuyến', maChiTieu: 'CT-A', mucTieu: mt(['2027', 60]), tinhTrangHieuLuc: 'Còn hiệu lực' }] }, QT, 'thử');
  goi('gui', { kyBaoCao: Q4, ds: [{ maChiTieu: 'CT-A', maDauMoi: 'DV01', tuSo: 30, mauSo: 40 }] });
  const r = goi('theoDoi', { kyBaoCao: Q4 }), a = r.dong.find((x) => x.maChiTieu === 'CT-A');
  assert.deepEqual([a.giaTri, a.nguong.so, a.danhGia.mau, a.danhGia.tyLeDat], [75, 60, 'xanh', 125]); assert.equal(r.dong.find((x) => x.maChiTieu === 'CT-B').danhGia, null);
});

test('gộp hai chỉ tiêu chuẩn: chuyển dòng trong bộ, phân công, số liệu, lịch sử; trùng số liệu cùng kỳ cùng đầu mối thì không gộp', () => {
  const { ctx, K, goi } = moi(), gop = (d) => j(ctx.SoLieuGas.HANDLERS['chiTieu.gop'](d, QT));
  K.themDong('DM_ChiTieu', { maChiTieu: 'CT-C', tenChiTieu: 'Hồ sơ trực tuyến (bản hai)', chaChiTieu: '' }, QT); K.themDong('DM_ChiTieu', { maChiTieu: 'CT-D', tenChiTieu: 'con của C', chaChiTieu: 'CT-C' }, QT);
  goi('luuPhanCong', { banGhi: { maChiTieu: 'CT-C', nhomDauMoiNhap: ['DV'], cachTongHop: TM, donViTinh: '%' } });
  goi('gui', { kyBaoCao: 'Q3-2026', ds: [{ maChiTieu: 'CT-C', maDauMoi: 'DV01', tuSo: 1, mauSo: 2 }] }); goi('gui', { kyBaoCao: Q4, ds: [{ maChiTieu: 'CT-A', maDauMoi: 'DV01', tuSo: 1, mauSo: 2 }] });
  assert.throws(() => gop({ giu: 'CT-A', bo: 'CT-C', lyDo: '' }), loi('DU_LIEU_KHONG_HOP_LE')); assert.throws(() => gop({ giu: 'CT-A', bo: 'CT-A', lyDo: 'x' }), loi('DU_LIEU_KHONG_HOP_LE'));
  const r = gop({ giu: 'CT-A', bo: 'CT-C', lyDo: 'cùng nội hàm' });
  assert.equal(r.soLieu, 1); assert.equal(K.docBang('SoLieuChiTieu').every((x) => x.maChiTieu === 'CT-A'), true); assert.equal(K.timDong('DM_ChiTieu', 'CT-D').chaChiTieu, 'CT-A');
  assert.equal(K.docBang('DM_ChiTieu').some((c) => c.maChiTieu === 'CT-C'), false); assert.equal(K.docBang('ChiTieu_PhanCong').filter((p) => p.maChiTieu === 'CT-C').length, 0);
  assert.equal(goi('doc', { kyBaoCao: 'Q3-2026' }).tongHop.find((t) => t.maChiTieu === 'CT-A').giaTriToanXa, 50);
  K.themDong('DM_ChiTieu', { maChiTieu: 'CT-E', tenChiTieu: 'E' }, QT); goi('luuPhanCong', { banGhi: { maChiTieu: 'CT-E', nhomDauMoiNhap: ['DV'], cachTongHop: TM } });
  goi('gui', { kyBaoCao: Q4, ds: [{ maChiTieu: 'CT-E', maDauMoi: 'DV01', tuSo: 1, mauSo: 3 }] });
  assert.throws(() => gop({ giu: 'CT-A', bo: 'CT-E', lyDo: 'x' }), (e) => /Q4-2026.*DV01/.test(e.thongBao));
});
