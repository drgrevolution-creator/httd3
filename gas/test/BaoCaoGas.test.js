// Báo cáo tiến độ theo kỳ (đợt 2b) — lớp kết nối, chạy với dịch vụ Google giả.
const test = require('node:test');
const assert = require('node:assert/strict');
const { taiTatCa } = require('./_moiTruong');
const j = (x) => JSON.parse(JSON.stringify(x));
const QT = { maNguoiDung: 'ND-0001', email: 'qt@gmail.com', vaiTro: ['QUANTRI', 'CHUYENVIEN'], danhSachDonVi: ['DV03'] };
const VP = { maNguoiDung: 'ND-0002', email: 'vp@gmail.com', vaiTro: ['DONVI'], danhSachDonVi: ['DV01'] };
const KD = { maNguoiDung: 'ND-0003', email: 'kd@gmail.com', vaiTro: ['KIEMDUYET'], danhSachDonVi: [] };

function moi() {
  const ctx = taiTatCa();
  ctx.PropertiesService.getScriptProperties().setProperty('GOOGLE_CLIENT_ID', 'CID');
  ctx.ThietLap.thietLapLanDau({ emailQuanTri: 'qt@gmail.com', hoTenQuanTri: 'QT' });
  const K = ctx.KhoDuLieu;
  K.themDong('DM_NguoiDung', { tenDangNhap: 'vp', hoTen: 'VP', email: 'vp@gmail.com', vaiTro: ['DONVI'], danhSachDonVi: ['DV01'], trangThai: 'Hoạt động' }, QT);
  const a = K.themDong('NhiemVu', { tenNhiemVu: 'Việc A', linhVucThucHien: 'CCHC', nguon: 'KE_HOACH', coQuanChuTri: 'DV01', coQuanPhoiHop: ['DV03'], thoiHanThucHien: '2026-12-30', trangThai: 'DANG_THUC_HIEN' }, QT).maNhiemVu;
  const b = K.themDong('NhiemVu', { tenNhiemVu: 'Việc B', linhVucThucHien: 'CDS', nguon: 'KE_HOACH', coQuanChuTri: 'DV02', thoiHanThucHien: '2026-12-30', trangThai: 'DANG_THUC_HIEN' }, QT).maNhiemVu;
  const goi = (act, d, p) => j(ctx.BaoCaoGas.HANDLERS['baoCao.' + act](d, p || QT));
  const batEmail = () => K.capNhatDong('CauHinh', 'batEmail', { giaTri: 'Có' }, QT);
  return { ctx, K, a, b, goi, batEmail };
}
const GUI = (ma, o) => ({ kyBaoCao: 'Q4-2026', ds: [{ ma, donVi: 'DV01', trangThai: 'DANG_THUC_HIEN', phanTram: 70, ketQua: 'Đã xong bước 1', ...o }] });

test('báo cáo: đơn vị gửi → chờ duyệt, tổng hợp kỳ tính ngay, có nhật ký', () => {
  const { K, a, goi } = moi();
  const kq = goi('gui', GUI(a), VP);
  assert.equal(kq.soGui, 1);
  const bc = K.docBang('BaoCaoNhiemVu')[0];
  assert.deepEqual([bc.donVi, bc.vaiTroDonVi, bc.trangThaiDuyet, bc.phanTram, bc.nguoiGui], ['DV01', 'Chủ trì', 'CHO_DUYET', 70, 'vp@gmail.com']);
  const th = K.docBang('TongHopNhiemVuKy')[0];
  assert.deepEqual([th.ma, th.soDonViPhaiBC, th.soDonViDaBC, th.phanTramChung], [a, 2, 1, 70]);
  assert.ok(K.docBang('NhatKy', { baoGomXoaMem: true }).some((r) => r.bang === 'BaoCaoNhiemVu' && r.hanhDong === 'THEM'));
});

test('báo cáo: đơn vị chỉ gửi cho đơn vị mình và nhiệm vụ mình tham gia; sai một dòng thì không ghi dòng nào', () => {
  const { K, a, b, goi } = moi();
  assert.throws(() => goi('gui', GUI(a, { donVi: 'DV03' }), VP), (e) => e.ma === 'KHONG_CO_QUYEN');
  assert.throws(() => goi('gui', GUI(b), VP), (e) => e.ma === 'DU_LIEU_KHONG_HOP_LE' && /không tham gia/.test(e.thongBao));
  assert.throws(() => goi('gui', { kyBaoCao: 'Q4-2026', ds: [GUI(a).ds[0], GUI(a, { phanTram: 300 }).ds[0]] }, VP), (e) => e.ma === 'DU_LIEU_KHONG_HOP_LE');
  assert.throws(() => goi('gui', { ...GUI(a), kyBaoCao: 'Q9' }, VP), (e) => e.ma === 'KHONG_TIM_THAY');
  assert.equal(K.docBang('BaoCaoNhiemVu').length, 0);
});

test('báo cáo: gửi lại → bản cũ vào lịch sử, bản hiện hành giữ mã, về chờ duyệt', () => {
  const { K, a, goi } = moi();
  goi('gui', GUI(a), VP); const ma = K.docBang('BaoCaoNhiemVu')[0].maBanGhi;
  goi('duyet', { ds: [ma], quyetDinh: 'DUYET' }, KD);
  goi('gui', GUI(a, { phanTram: 90, ketQua: 'Đã xong bước 2' }), VP);
  const ds = K.docBang('BaoCaoNhiemVu');
  assert.equal(ds.length, 1); assert.deepEqual([ds[0].maBanGhi, ds[0].phanTram, ds[0].trangThaiDuyet, ds[0].nguoiDuyet || ''], [ma, 90, 'CHO_DUYET', '']);
  const ls = goi('lichSu', { maBanGhi: ma }, VP).lichSu;
  assert.equal(ls.length, 1); assert.deepEqual([ls[0].phanTram, ls[0].maBanGhiMoi, ls[0].trangThaiDuyet], [70, ma, 'DA_DUYET']);
});

test('duyệt báo cáo chủ trì → cập nhật nhiệm vụ; báo hoàn thành → nhiệm vụ kết thúc', () => {
  const { K, a, goi } = moi();
  goi('gui', GUI(a), VP);
  assert.equal(K.timDong('NhiemVu', a).phanTram || '', '', 'chưa duyệt thì chưa đổi nhiệm vụ');
  goi('duyet', { ds: [K.docBang('BaoCaoNhiemVu')[0].maBanGhi], quyetDinh: 'DUYET' }, KD);
  assert.deepEqual([K.timDong('NhiemVu', a).phanTram, K.timDong('NhiemVu', a).ketQua], [70, 'Đã xong bước 1']);
  goi('gui', GUI(a, { trangThai: 'HOAN_THANH', phanTram: 100, ketQua: 'Xong' }), VP);
  const kq = goi('duyet', { ds: [K.docBang('BaoCaoNhiemVu')[0].maBanGhi], quyetDinh: 'DUYET' }, KD);
  assert.deepEqual(kq.ketThuc, [a]);
  assert.equal(K.timDong('NhiemVu', a).trangThai, 'HOAN_THANH');
});

test('trả lại: bắt buộc lý do; email cho đơn vị chỉ khi bật email', () => {
  const { ctx, K, a, goi, batEmail } = moi();
  goi('gui', GUI(a), VP); const ma = K.docBang('BaoCaoNhiemVu')[0].maBanGhi;
  assert.throws(() => goi('duyet', { ds: [ma], quyetDinh: 'TRA_LAI', ghiChu: ' ' }, KD), (e) => /lý do/.test(e.thongBao));
  const truoc = ctx.__gia.mail.length;
  goi('duyet', { ds: [ma], quyetDinh: 'TRA_LAI', ghiChu: 'Thiếu số liệu' }, KD);
  assert.equal(ctx.__gia.mail.length, truoc, 'email mặc định tắt');
  assert.equal(K.docBang('TongHopNhiemVuKy')[0].soDonViDaBC, 0);
  batEmail();
  goi('gui', GUI(a), VP); const kq = goi('duyet', { ds: [ma], quyetDinh: 'TRA_LAI', ghiChu: 'Thiếu số liệu' }, KD);
  assert.equal(kq.soThu, 1);
  const m = ctx.__gia.mail[ctx.__gia.mail.length - 1];
  assert.match(JSON.stringify(m), /vp@gmail\.com/); assert.match(JSON.stringify(m), /Thiếu số liệu/);
});

test('duyệt: bản không còn chờ duyệt thì báo bỏ qua, không đổi', () => {
  const { K, a, goi } = moi();
  goi('gui', GUI(a), VP); const ma = K.docBang('BaoCaoNhiemVu')[0].maBanGhi;
  goi('duyet', { ds: [ma], quyetDinh: 'DUYET' }, KD);
  const kq = goi('duyet', { ds: [ma], quyetDinh: 'TRA_LAI', ghiChu: 'x' }, KD);
  assert.deepEqual([kq.soXuLy, kq.boQua], [0, [ma]]);
});

test('đọc kỳ: đơn vị chỉ thấy việc và báo cáo của mình; quản trị thấy toàn xã; kỳ mặc định', () => {
  const { a, b, goi } = moi();
  goi('gui', GUI(a), VP);
  goi('gui', { kyBaoCao: 'Q4-2026', ds: [{ ma: a, donVi: 'DV03', trangThai: 'DANG_THUC_HIEN', phanTram: 10, ketQua: 'phối hợp' }] }, QT);
  const vp = goi('doc', {}, VP);
  assert.equal(vp.ky.maKy, 'Q4-2026');
  assert.deepEqual(vp.nhiemVu.map((n) => n.maNhiemVu), [a]);
  assert.deepEqual(vp.nhiemVu[0].donViPhai.map((x) => x.ma), ['DV01', 'DV03']);
  assert.deepEqual(vp.baoCao.map((x) => x.donVi), ['DV01']);
  const qt = goi('doc', { kyBaoCao: 'Q4-2026' }, QT);
  assert.deepEqual(qt.nhiemVu.map((n) => n.maNhiemVu).sort(), [a, b].sort());
  assert.equal(qt.baoCao.length, 2); assert.equal(qt.tongHop.length, 1);
  assert.ok(qt.dsKy.length >= 6);
});

test('phân quyền báo cáo', () => {
  const { ctx } = moi(); const P = ctx.PhanQuyen;
  assert.equal(P.duocPhep(['DONVI'], 'baoCao.gui'), true); assert.equal(P.duocPhep(['LANHDAO'], 'baoCao.gui'), false);
  assert.equal(P.duocPhep(['KIEMDUYET'], 'baoCao.duyet'), true); assert.equal(P.duocPhep(['CHUYENVIEN'], 'baoCao.duyet'), false);
  assert.equal(P.duocPhep(['LANHDAO'], 'baoCao.doc'), true);
});

test('nhiemVu.doc trả danh sách nhiệm vụ định kỳ đã báo cáo kỳ hiện tại', () => {
  const { ctx, K, goi } = moi();
  const hn = K.bayGioIso().slice(0, 10), nam = +hn.slice(0, 4), q = Math.ceil(+hn.slice(5, 7) / 3), maKy = 'Q' + q + '-' + nam;
  const c = K.themDong('NhiemVu', { tenNhiemVu: 'Định kỳ', linhVucThucHien: 'CCHC', nguon: 'KE_HOACH', coQuanChuTri: 'DV01', chuKyHan: 'Quý', trangThai: 'DANG_THUC_HIEN' }, QT).maNhiemVu;
  goi('gui', { ...GUI(c), kyBaoCao: maKy }, VP);
  assert.deepEqual(j(ctx.NhiemVuGas.HANDLERS['nhiemVu.doc']({}, QT).daBaoCaoKy), [c]);
});

test('thiết lập: chạy lại thì bổ sung cấu hình còn thiếu và kỳ báo cáo năm nay, năm sau; không đè giá trị đã sửa', () => {
  const { ctx, K } = moi();
  assert.equal(ctx.KhoDuLieu.docCauHinh().batEmail, 'Không');
  K.capNhatDong('CauHinh', 'batEmail', { giaTri: 'Có' }, QT);
  ctx.ThietLap.thietLapLanDau({ emailQuanTri: 'qt@gmail.com' });
  assert.equal(K.docCauHinh().batEmail, 'Có');
  const nam = +K.bayGioIso().slice(0, 4), ky = K.docBang('DM_KyBaoCao').map((k) => k.maKy);
  for (const m of ['T01-' + nam, 'Q2-' + (nam + 1), 'N-' + (nam + 1)]) assert.ok(ky.includes(m), m);
  assert.equal(new Set(ky).size, ky.length);
});

test('cấu hình phoiHopPhaiBaoCao = Không: chỉ chủ trì phải báo cáo; phối hợp gửi tự nguyện vẫn được, mọi màn đếm giống nhau', () => {
  const { ctx, K, a, goi } = moi(), PV = { maNguoiDung: 'ND-0009', email: 'pv@gmail.com', vaiTro: ['DONVI'], danhSachDonVi: ['DV03'] };
  const phai = () => goi('doc', { kyBaoCao: 'Q4-2026' }).nhiemVu.find((n) => n.maNhiemVu === a).donViPhai.map((p) => p.ma), tq = (p) => j(ctx.TongQuanGas.HANDLERS['tongQuan.doc']({}, p)).baoCao;
  assert.deepEqual(phai(), ['DV01', 'DV03']); assert.equal(tq(QT).phai, 3);
  K.capNhatDong('CauHinh', 'phoiHopPhaiBaoCao', { giaTri: 'Không' }, QT);
  assert.deepEqual(phai(), ['DV01']); assert.equal(tq(QT).phai, 2);
  assert.equal(j(ctx.NhacHanGas.HANDLERS['dauVao.doc']({}, QT)).chuaBaoCao.some((x) => x.maDonVi === 'DV03'), false);
  assert.deepEqual(goi('doc', { kyBaoCao: 'Q4-2026' }, PV).nhiemVu, []);
  goi('gui', GUI(a, { donVi: 'DV03' }), PV);
  assert.equal(goi('doc', { kyBaoCao: 'Q4-2026' }, PV).nhiemVu.length, 1, 'đã tự nguyện gửi thì vẫn thấy để sửa');
  goi('gui', GUI(a), VP);
  const th = K.docBang('TongHopNhiemVuKy')[0]; assert.deepEqual([th.soDonViPhaiBC, th.soDonViDaBC, th.donViChuaBC], [1, 1, '']);
});

test('phoiHopPhaiBaoCao = Không nhưng chủ trì là đơn vị ngoài xã: phối hợp vẫn phải báo cáo, để không việc nào bị bỏ trống', () => {
  const { BaoCaoThuan: B } = taiTatCa(), DV = [{ maDonVi: 'NG1', nhom: 'NGOAI' }, { maDonVi: 'DV01', nhom: 'DV' }];
  assert.deepEqual(j(B.donViPhaiBaoCao({ coQuanChuTri: 'NG1', coQuanPhoiHop: ['DV01'] }, DV, true)), [{ ma: 'DV01', vaiTro: 'Phối hợp' }]);
});
