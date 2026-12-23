// Yêu cầu đầu vào, cần nhắc, email nhắc hạn, TomTat (đợt 2c).
const test = require('node:test');
const assert = require('node:assert/strict');
const { taiThuan, taiTatCa } = require('./_moiTruong');
const T = taiThuan(), N = T.NhacHanThuan;
const j = (x) => JSON.parse(JSON.stringify(x));
const DV = T.DuLieuGieo.BANG.DM_DonVi, TT = T.DuLieuGieo.BANG.DM_TrangThai, HN = '2026-12-23';
const CH = Object.fromEntries(T.DuLieuGieo.BANG.CauHinh.map((c) => [c.khoa, c.giaTri]));
const nv = (o) => ({ maNhiemVu: 'NV-1', tenNhiemVu: 'Báo cáo CĐS quý IV', trangThai: 'DANG_THUC_HIEN', trangThaiXacNhan: 'da_xac_nhan', vanBanGiaoNhiemVu: 'VB-1', ...o });
const yc = (o) => ({ maYeuCau: 'YC-1', maNhiemVu: 'NV-1', maDonVi: 'DV02', noiDung: 'Số liệu hộ kinh doanh', hanCungCap: '2026-12-25', trangThai: 'DA_GUI', ...o });
const VB = [{ maVanBan: 'VB-1', soKyHieu: '12/KH-UBND' }];
const nhom = (dsYC, dsNV) => N.nhomCanNhac(dsYC, dsNV || [nv()], { donVi: DV, trangThai: TT, vanBan: VB, homNay: HN, soNgay: 7 });

test('cần nhắc: chưa nhận và quá hạn, hoặc còn không quá 7 ngày, hoặc chưa ghi hạn', () => {
  assert.equal(nhom([yc()]).length, 1);
  assert.equal(nhom([yc({ hanCungCap: '2027-01-15' })]).length, 0);
  assert.equal(nhom([yc({ hanCungCap: '' })]).length, 1);
  assert.equal(nhom([yc({ trangThai: 'DA_NHAN' })]).length, 0);
  assert.equal(nhom([yc({ trangThai: 'NHAN_CHUA_DAT' })]).length, 1);
  for (const o of [{ trangThaiXacNhan: 'cho_xac_nhan' }, { trangThaiXacNhan: 'bo' }, { trangThai: 'HUY' }, { trangThai: 'HOAN_THANH' }, { ngungTheoDoi: true }]) assert.equal(nhom([yc()], [nv(o)]).length, 0, JSON.stringify(o));
  assert.equal(nhom([yc({ maNhiemVu: 'NV-9' })]).length, 0, 'nhiệm vụ không còn');
});

test('cần nhắc: gom theo đơn vị, đơn vị quá hạn xếp trước, đếm ngày', () => {
  const g = nhom([yc(), yc({ maYeuCau: 'YC-2', maDonVi: 'DV01', hanCungCap: '2026-12-20' }), yc({ maYeuCau: 'YC-3', maDonVi: 'DV01', hanCungCap: '2026-12-28' })]);
  assert.deepEqual(g.map((x) => [x.maDonVi, x.soQuaHan, x.muc.length]), [['DV01', 1, 2], ['DV02', 0, 1]]);
  assert.deepEqual(g[0].muc.map((m) => m.conNgay), [-3, 5]);
});

test('tin nhắn: đúng mẫu cấu hình, một mục và nhiều mục, thêm câu quá hạn, không có số văn bản thì bỏ cụm "theo …"', () => {
  const mot = N.soanTin(nhom([yc()])[0], CH);
  assert.equal(mot, 'Kính gửi Phòng Kinh tế, Phòng Văn hóa – Xã hội đề nghị đơn vị cung cấp: Số liệu hộ kinh doanh (phục vụ Báo cáo CĐS quý IV, theo 12/KH-UBND). Hạn gửi: 25/12/2026. Trân trọng cảm ơn.');
  const nhieu = N.soanTin(nhom([yc({ hanCungCap: '2026-12-20' }), yc({ maYeuCau: 'YC-2', noiDung: 'Danh sách tổ công nghệ số' })])[0], CH);
  assert.match(nhieu, /1\) Số liệu hộ kinh doanh \(hạn 20\/12\/2026\); 2\) Danh sách tổ công nghệ số \(hạn 25\/12\/2026\)/);
  assert.match(nhieu, /Hạn gửi: 20\/12\/2026\./); assert.match(nhieu, /chưa nhận được, mong đơn vị gửi sớm/);
  const kvb = N.soanTin(nhom([yc({ hanCungCap: '' })], [nv({ vanBanGiaoNhiemVu: '' })])[0], CH);
  assert.doesNotMatch(kvb, /theo \)|theo\)|undefined/); assert.match(kvb, /Hạn gửi: sớm nhất có thể/);
});

test('mốc gửi thư: trước hạn 7, 3, 1, 0 ngày; quá hạn 1, 3 ngày rồi mỗi 7 ngày (không gửi mỗi ngày)', () => {
  const co = [7, 3, 1, 0, -1, -3, -7, -14, -70], khong = [6, 5, 4, 2, -2, -4, -8, 30];
  for (const n of co) assert.equal(N.laMoc(n, 7), true, String(n));
  for (const n of khong) assert.equal(N.laMoc(n, 7), false, String(n));
});

const ND = [
  { maNguoiDung: 'ND-1', hoTen: 'A', email: 'a@x', vaiTro: ['CHUYENVIEN'], danhSachDonVi: ['DV03'], trangThai: 'Hoạt động' },
  { maNguoiDung: 'ND-2', hoTen: 'B', email: 'b@x', vaiTro: ['DONVI'], danhSachDonVi: ['DV02'], trangThai: 'Hoạt động' },
  { maNguoiDung: 'ND-3', hoTen: 'C', email: '', vaiTro: ['DONVI'], danhSachDonVi: ['DV02'], trangThai: 'Hoạt động' },
  { maNguoiDung: 'ND-4', hoTen: 'D', email: 'd@x', vaiTro: ['DONVI'], danhSachDonVi: ['DV01'], trangThai: 'Khóa' }];
const KY = { maKy: 'Q4-2026', tenKy: 'Quý IV/2026', loaiKy: 'Quý', tuNgay: '2026-10-01', denNgay: '2026-12-31', hanChot: '2026-12-26' };
const thu = (o) => N.soanThu({ nguoiDung: ND, nhiemVu: [], yeuCau: [], baoCao: [], dsKy: [KY], donVi: DV, trangThai: TT, vanBan: VB, homNay: HN, soNgay: 7, ...o });

test('soạn thư: mỗi người một thư gộp, chỉ khi có việc chạm mốc; quá hạn lên đầu', () => {
  const viec = [nv({ maNhiemVu: 'NV-1', chuyenVien: 'ND-1', thoiHanThucHien: '2026-12-24', coQuanChuTri: 'DV03' }), nv({ maNhiemVu: 'NV-2', tenNhiemVu: 'Việc quá hạn', chuyenVien: 'ND-1', thoiHanThucHien: '2026-12-19', coQuanChuTri: 'DV03' })];
  const t = thu({ nhiemVu: viec, dsKy: [] });
  assert.equal(t.length, 1); assert.equal(t[0].toi, 'a@x');
  assert.ok(t[0].noiDung.indexOf('Việc quá hạn') < t[0].noiDung.indexOf('Báo cáo CĐS quý IV'), 'quá hạn trước');
  assert.match(t[0].noiDung, /quá hạn 4 ngày/);
  assert.equal(thu({ nhiemVu: [viec[1]], dsKy: [] }).length, 0, 'quá hạn 4 ngày không phải mốc, không có việc nào khác chạm mốc');
});

test('soạn thư: đơn vị nhận nhắc đầu vào còn nợ và báo cáo kỳ còn thiếu trước hạn chốt 3 ngày, 1 ngày', () => {
  const t = thu({ nhiemVu: [nv({ coQuanChuTri: 'DV02' })], yeuCau: [yc({ hanCungCap: '2026-12-24' })] });
  assert.deepEqual(t.map((x) => x.toi), ['b@x'], 'không gửi cho người không có email hoặc bị khóa');
  assert.match(t[0].noiDung, /Số liệu hộ kinh doanh/); assert.match(t[0].noiDung, /Quý IV\/2026.*1 nhiệm vụ|1 nhiệm vụ.*Quý IV\/2026/s);
  assert.equal(thu({ nhiemVu: [nv({ coQuanChuTri: 'DV02' })], homNay: '2026-12-24' }).length, 0, 'còn 2 ngày: không phải mốc 3 hoặc 1');
  assert.equal(thu({ nhiemVu: [nv({ coQuanChuTri: 'DV02' })], baoCao: [{ ma: 'NV-1', donVi: 'DV02', kyBaoCao: 'Q4-2026', trangThaiDuyet: 'CHO_DUYET' }] }).length, 0, 'đã báo cáo');
});

test('tóm tắt cho Claude: số liệu tổng, quá hạn, sắp đến hạn, cần nhắc; không có email, không có nhiệm vụ chờ xác nhận hoặc đã bỏ', () => {
  const d = N.tomTat({ nhiemVu: [nv({ thoiHanThucHien: '2026-12-01', coQuanChuTri: 'DV03', emailPhuTrach: 'a@x' }), nv({ maNhiemVu: 'NV-2', tenNhiemVu: 'Sắp hạn', thoiHanThucHien: '2026-12-26' }), nv({ maNhiemVu: 'NV-3', tenNhiemVu: 'Nháp', trangThaiXacNhan: 'cho_xac_nhan', thoiHanThucHien: '2026-12-01' })],
    yeuCau: [yc()], baoCao: [], dsKy: [KY], donVi: DV, trangThai: TT, vanBan: VB, homNay: HN, soNgay: 7 });
  const s = JSON.stringify(d);
  assert.doesNotMatch(s, /@/); assert.doesNotMatch(s, /Nháp/);
  const theo = (n) => d.filter((r) => r[0] === n);
  assert.equal(theo('QUA_HAN').length, 1); assert.equal(theo('SAP_DEN_HAN').length, 1); assert.equal(theo('CAN_NHAC').length, 1);
  assert.ok(theo('TONG').some((r) => r[1] === 'cho_xac_nhan' && r[2] === '1'));
  assert.ok(d.every((r) => r.length === N.COT_TOM_TAT.length && r.every((c) => typeof c === 'string')));
});

// ---------- Lớp kết nối ----------
const QT = { maNguoiDung: 'ND-0001', email: 'qt@gmail.com', vaiTro: ['QUANTRI', 'CHUYENVIEN'], danhSachDonVi: ['DV03'] };
const PKT = { maNguoiDung: 'ND-0002', email: 'pkt@gmail.com', vaiTro: ['DONVI'], danhSachDonVi: ['DV02'] };
function moi() {
  const ctx = taiTatCa(); ctx.PropertiesService.getScriptProperties().setProperty('GOOGLE_CLIENT_ID', 'CID');
  ctx.ThietLap.thietLapLanDau({ emailQuanTri: 'qt@gmail.com' });
  const K = ctx.KhoDuLieu, hn = K.bayGioIso().slice(0, 10), cong = (n) => new Date(Date.parse(hn) + n * 864e5).toISOString().slice(0, 10);
  K.themDong('DM_NguoiDung', { tenDangNhap: 'pkt', hoTen: 'PKT', email: 'pkt@gmail.com', vaiTro: ['DONVI'], danhSachDonVi: ['DV02'], trangThai: 'Hoạt động' }, QT);
  K.themDong('DM_NguoiDung', { tenDangNhap: 'cv', hoTen: 'CV', email: 'cv@gmail.com', vaiTro: ['CHUYENVIEN'], linhVucPhuTrach: ['CDS'], trangThai: 'Hoạt động' }, QT);
  const a = K.themDong('NhiemVu', { tenNhiemVu: 'Việc A', linhVucThucHien: 'CCHC', nguon: 'KE_HOACH', coQuanChuTri: 'DV03', thoiHanThucHien: cong(1), trangThai: 'DANG_THUC_HIEN', chuyenVien: 'ND-0001' }, QT).maNhiemVu;
  const goi = (act, d, p) => j(ctx.NhacHanGas.HANDLERS['dauVao.' + act](d || {}, p || QT));
  return { ctx, K, a, goi, cong };
}

test('đầu vào: tạo cho nhiều đơn vị, đánh dấu đã nhắc, đã nhận, nhận chưa đạt; sửa; xóa mềm', () => {
  const { K, a, goi, cong } = moi();
  const r = goi('luu', { banGhi: { maNhiemVu: a, dsDonVi: ['DV01', 'DV02'], noiDung: 'Số liệu quý', hanCungCap: cong(2) } });
  assert.equal(r.maYeuCau.length, 2);
  goi('danhDau', { ds: [r.maYeuCau[1]], hanhDong: 'DA_NHAC' });
  let y = K.timDong('YeuCauDauVao', r.maYeuCau[1]);
  assert.deepEqual([y.trangThai, y.soLanNhac, !!y.ngayGui, !!y.lanNhacCuoi], ['DA_GUI', 1, true, true]);
  goi('danhDau', { ds: [r.maYeuCau[1]], hanhDong: 'DA_NHAC' }); assert.equal(K.timDong('YeuCauDauVao', r.maYeuCau[1]).soLanNhac, 2);
  assert.throws(() => goi('danhDau', { ds: [r.maYeuCau[1]], hanhDong: 'NHAN_CHUA_DAT' }), (e) => /thiếu gì/.test(e.thongBao));
  goi('danhDau', { ds: [r.maYeuCau[1]], hanhDong: 'DA_NHAN' });
  y = K.timDong('YeuCauDauVao', r.maYeuCau[1]); assert.equal(y.trangThai, 'DA_NHAN'); assert.ok(y.ngayNhan);
  goi('luu', { maYeuCau: r.maYeuCau[0], banGhi: { noiDung: 'Số liệu quý IV' } }); assert.equal(K.timDong('YeuCauDauVao', r.maYeuCau[0]).noiDung, 'Số liệu quý IV');
  goi('xoa', { maYeuCau: r.maYeuCau[0], lyDo: 'nhập nhầm' }); assert.equal(K.docBang('YeuCauDauVao').length, 1);
});

test('đầu vào: thiếu nội dung, thiếu đơn vị thì báo; chuyên viên ngoài lĩnh vực không được tạo', () => {
  const { a, goi } = moi();
  assert.throws(() => goi('luu', { banGhi: { maNhiemVu: a, dsDonVi: ['DV01'], noiDung: '' } }), (e) => e.ma === 'DU_LIEU_KHONG_HOP_LE');
  assert.throws(() => goi('luu', { banGhi: { maNhiemVu: a, dsDonVi: [], noiDung: 'x' } }), (e) => e.ma === 'DU_LIEU_KHONG_HOP_LE');
  assert.throws(() => goi('luu', { banGhi: { maNhiemVu: a, dsDonVi: ['DV01'], noiDung: 'x' } }, { maNguoiDung: 'ND-0003', vaiTro: ['CHUYENVIEN'], danhSachDonVi: [] }), (e) => e.ma === 'KHONG_CO_QUYEN');
});

test('đầu vào: đơn vị chỉ thấy yêu cầu của mình; quản trị thấy nhóm cần nhắc kèm tin nhắn và đơn vị chưa nộp báo cáo kỳ', () => {
  const { a, goi, cong } = moi();
  goi('luu', { banGhi: { maNhiemVu: a, dsDonVi: ['DV01', 'DV02'], noiDung: 'Số liệu quý', hanCungCap: cong(2) } });
  const dv = goi('doc', {}, PKT);
  assert.deepEqual(dv.yeuCau.map((y) => y.maDonVi), ['DV02']); assert.equal(dv.canNhac.length, 0); assert.equal(dv.nhiemVu.length, 0);
  const qt = goi('doc');
  assert.equal(qt.yeuCau.length, 2); assert.equal(qt.canNhac.length, 2); assert.match(qt.canNhac[0].tin, /Kính gửi/);
  assert.equal(qt.chuaBaoCao.find((x) => x.maDonVi === 'DV03').so, 1); assert.match(qt.chuaBaoCao[0].tin, /báo cáo tiến độ/);
});

test('email nhắc hạn 07:30: mặc định tắt; bật thì gửi gộp, ghi nhật ký; chạm giới hạn thì dừng', () => {
  const { ctx, K, a, goi, cong } = moi();
  goi('luu', { banGhi: { maNhiemVu: a, dsDonVi: ['DV02'], noiDung: 'Số liệu quý', hanCungCap: cong(1) } });
  assert.equal(ctx.NhacHanGas.guiNhacHan().soThu, 0); assert.equal(ctx.__gia.mail.length, 0);
  K.capNhatDong('CauHinh', 'batEmail', { giaTri: 'Có' }, QT);
  const kq = ctx.NhacHanGas.guiNhacHan();
  assert.equal(kq.soThu, 2); assert.deepEqual(ctx.__gia.mail.map((m) => m.to).sort(), ['pkt@gmail.com', 'qt@gmail.com']);
  assert.ok(K.docBang('NhatKy', { baoGomXoaMem: true }).some((r) => /Nhắc hạn/.test(r.canCu || '')));
  assert.equal(ctx.NhacHanGas.guiNhacHan().soThu, 0, 'chạy lại trong ngày không gửi lần hai');
  const b = moi(); b.goi('luu', { banGhi: { maNhiemVu: b.a, dsDonVi: ['DV02'], noiDung: 'x', hanCungCap: b.cong(1) } });
  b.K.capNhatDong('CauHinh', 'batEmail', { giaTri: 'Có' }, QT); b.K.capNhatDong('CauHinh', 'gioiHanThuMoiNgay', { giaTri: '1' }, QT);
  const kb = b.ctx.NhacHanGas.guiNhacHan(); assert.equal(kb.soThu, 1); assert.equal(kb.conLai, 1);
});

test('TomTat: ghi vào file hộp chờ, chạy lại thì thay nội dung cũ; lịch 06:00 và 07:30', () => {
  const { ctx } = moi();
  ctx.NhacHanGas.capNhatTomTat();
  const ss = ctx.SpreadsheetApp.openById(ctx.PropertiesService.getScriptProperties().getProperty('ID_HTTD3_HopThuClaude')), sh = ss.getSheetByName('TomTat');
  const n = sh.getLastRow(); assert.ok(n > 5); assert.equal(sh.getRange(1, 1, 1, 1).getValues()[0][0], 'nhom');
  ctx.NhacHanGas.capNhatTomTat(); assert.equal(sh.getLastRow(), n);
  const lich = ctx.__gia.triggers.map((t) => JSON.stringify(t)).join('|');
  assert.match(lich, /capNhatTomTatHangSang/); assert.match(lich, /guiNhacHanHangSang/);
});

test('đầu vào theo một nhiệm vụ; nhiemVu.doc trả số đầu vào cần nhắc của việc mình phụ trách', () => {
  const { ctx, K, a, goi, cong } = moi();
  const b = K.themDong('NhiemVu', { tenNhiemVu: 'Việc B', linhVucThucHien: 'CCHC', nguon: 'KE_HOACH', coQuanChuTri: 'DV03', trangThai: 'DANG_THUC_HIEN' }, QT).maNhiemVu;
  goi('luu', { banGhi: { maNhiemVu: a, dsDonVi: ['DV01', 'DV02'], noiDung: 'x', hanCungCap: cong(2) } }); goi('luu', { banGhi: { maNhiemVu: b, dsDonVi: ['DV01'], noiDung: 'y', hanCungCap: cong(2) } });
  assert.equal(goi('doc', { maNhiemVu: b }).yeuCau.length, 1);
  assert.equal(ctx.NhiemVuGas.HANDLERS['nhiemVu.doc']({}, QT).soCanNhac, 2, 'chỉ tính việc A do ND-0001 phụ trách');
});
