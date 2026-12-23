// Các lỗi do lần soát độc lập ngày 23/12/2026 tìm ra (lớp máy chủ). Mỗi test tái hiện một lỗi.
const test = require('node:test');
const assert = require('node:assert/strict');
const { taiThuan, taiTatCa } = require('./_moiTruong');
const T = taiThuan(), j = (x) => JSON.parse(JSON.stringify(x));
const QT = { maNguoiDung: 'ND-0001', email: 'qt@gmail.com', vaiTro: ['QUANTRI'], danhSachDonVi: ['DV03'] };
const VP = { maNguoiDung: 'ND-0002', email: '', vaiTro: ['DONVI'], danhSachDonVi: ['DV01'] };
function moi() {
  const ctx = taiTatCa(); ctx.PropertiesService.getScriptProperties().setProperty('GOOGLE_CLIENT_ID', 'CID');
  ctx.ThietLap.thietLapLanDau({ emailQuanTri: 'qt@gmail.com' });
  const goi = (act, d, p) => { for (const m of ['BaoCaoGas', 'SoLieuGas', 'SinhBaoCaoGas', 'NhiemVuGas', 'NhacHanGas', 'MinhChungGas']) if (ctx[m].HANDLERS[act]) return j(ctx[m].HANDLERS[act](d || {}, p || QT)); throw new Error('không có ' + act); };
  const nv = (o) => ctx.KhoDuLieu.themDong('NhiemVu', { tenNhiemVu: 'Việc A', linhVucThucHien: 'CCHC', nguon: 'KE_HOACH', coQuanChuTri: 'DV01', thoiHanThucHien: '2026-12-30', trangThai: 'DANG_THUC_HIEN', ...o }, QT).maNhiemVu;
  return { ctx, K: ctx.KhoDuLieu, goi, nv };
}
const BC = (ma, o) => ({ kyBaoCao: 'Q4-2026', ds: [{ ma, donVi: 'DV01', trangThai: 'DANG_THUC_HIEN', phanTram: 60, ketQua: 'Bước 1', ...o }] });

test('người dùng không có email vẫn thấy, mở, sửa, xóa được báo cáo mình lưu; nhật ký ghi mã người dùng', () => {
  const { K, goi } = moi(), b = { loai: 'TUAN', tuNgay: '2026-12-19', denNgay: '2026-12-25', tieuDe: 'Báo cáo tuần', noiDung: 'x' };
  const ma = goi('sinhBaoCao.luu', { banGhi: b }, VP).maBaoCao;
  assert.deepEqual(goi('sinhBaoCao.doc', {}, VP).daSinh.map((r) => [r.maBaoCao, r.duocSua]), [[ma, true]]);
  assert.equal(goi('sinhBaoCao.mo', { maBaoCao: ma }, VP).tieuDe, 'Báo cáo tuần'); goi('sinhBaoCao.luu', { maBaoCao: ma, banGhi: { ...b, noiDung: 'y' } }, VP);
  assert.equal(K.timDong('BaoCaoDaSinh', ma).capNhatBoi, 'ND-0002'); assert.equal(K.docBang('NhatKy').filter((n) => n.ma === ma).pop().email, 'ND-0002'); goi('sinhBaoCao.xoa', { maBaoCao: ma }, VP);
});

test('gộp chỉ tiêu: nhiệm vụ gắn chỉ tiêu bị gộp được đổi sang chỉ tiêu giữ lại', () => {
  const { K, goi, nv } = moi(); ['CT-A', 'CT-B'].forEach((m) => K.themDong('DM_ChiTieu', { maChiTieu: m, tenChiTieu: m, chieuDanhGia: 'Càng cao càng tốt' }, QT));
  const a = nv({ maCDS: ['CT-B'] }), b = nv({ maCDS: ['CT-A', 'CT-B'] }); const r = goi('chiTieu.gop', { giu: 'CT-A', bo: 'CT-B', lyDo: 'trùng' });
  assert.deepEqual([a, b].map((m) => j(K.timDong('NhiemVu', m).maCDS)), [['CT-A'], ['CT-A']]); assert.equal(r.nhiemVu, 2); K.capNhatDong('NhiemVu', a, { ketQua: 'x' }, QT);
});

test('mã tham chiếu cũ đã ngừng không chặn việc sửa cột khác; đổi sang mã không có thì vẫn chặn', () => {
  const { K, nv, goi } = moi(); K.themDong('DM_ChiTieu', { maChiTieu: 'CT-A', tenChiTieu: 'A', chieuDanhGia: 'Càng cao càng tốt' }, QT);
  const a = nv({ maCDS: ['CT-A'] }); K.capNhatDong('DM_ChiTieu', 'CT-A', { tinhTrang: 'Xóa mềm' }, QT);
  K.capNhatDong('NhiemVu', a, { ketQua: 'x' }, QT); K.ghiLo('NhiemVu', { sua: [{ ma: a, thayDoi: { vuongMac: 'y' } }] }, QT, 'x', { capMa: true });
  assert.throws(() => K.capNhatDong('NhiemVu', a, { maCDS: ['KHONG-CO'] }, QT), (e) => e.ma === 'DU_LIEU_KHONG_HOP_LE');
  goi('baoCao.gui', BC(a, { trangThai: 'HOAN_THANH', phanTram: 100 }), VP); goi('baoCao.duyet', { ds: [K.docBang('BaoCaoNhiemVu')[0].maBanGhi], quyetDinh: 'DUYET' });
  assert.equal(K.timDong('NhiemVu', a).trangThai, 'HOAN_THANH');
});

test('duyệt không đứt giữa chừng: nhiệm vụ không ghi được thì báo cáo vẫn ở Chờ duyệt', () => {
  const { K, goi, nv } = moi(), a = nv(); goi('baoCao.gui', BC(a), VP); const ma = K.docBang('BaoCaoNhiemVu')[0].maBanGhi, goc = K.ghiLo;
  K.ghiLo = function (b) { if (b === 'NhiemVu') throw K._loi('DU_LIEU_KHONG_HOP_LE', 'hỏng'); return goc.apply(this, arguments); };
  assert.throws(() => goi('baoCao.duyet', { ds: [ma], quyetDinh: 'DUYET' })); K.ghiLo = goc; K._xoaCache('BaoCaoNhiemVu');
  assert.equal(K.timDong('BaoCaoNhiemVu', ma).trangThaiDuyet, 'CHO_DUYET');
});

test('duyệt đúng bản đang xem: đơn vị gửi lại sau khi người duyệt mở trang thì bản mới không bị duyệt nhầm', () => {
  const { ctx, K, goi, nv } = moi(), a = nv(); goi('baoCao.gui', BC(a), VP); const b = j(K.docBang('BaoCaoNhiemVu')[0]), gio = ctx.KhoDuLieu.bayGioIso;
  ctx.KhoDuLieu.bayGioIso = () => '2099-01-01T00:00:00+07:00'; goi('baoCao.gui', BC(a, { trangThai: 'HOAN_THANH', phanTram: 100, ketQua: 'Xong' }), VP); ctx.KhoDuLieu.bayGioIso = gio;
  const moiNhat = K.docBang('BaoCaoNhiemVu')[0]; K.capNhatDong('BaoCaoNhiemVu', b.maBanGhi, { thoiDiem: '2099-01-01T00:00:00+07:00' }, QT);
  const r = goi('baoCao.duyet', { ds: [b.maBanGhi], quyetDinh: 'DUYET', thoiDiem: { [b.maBanGhi]: b.thoiDiem } });
  assert.deepEqual([r.soXuLy, r.daDoi], [0, [b.maBanGhi]]); assert.equal(K.timDong('NhiemVu', a).trangThai, 'DANG_THUC_HIEN');
  assert.equal(goi('baoCao.duyet', { ds: [b.maBanGhi], quyetDinh: 'DUYET', thoiDiem: { [b.maBanGhi]: '2099-01-01T00:00:00+07:00' } }).soXuLy, 1); void moiNhat;
});

test('ô quá dài: báo lỗi trước khi ghi; tổng hợp ghép và nhật ký tự cắt để không vượt 50.000 ký tự', () => {
  const { K, goi, nv } = moi(), a = nv({ coQuanPhoiHop: T.DuLieuGieo.BANG.DM_DonVi.filter((d) => d.nhom !== 'NGOAI' && d.maDonVi !== 'DV01').map((d) => d.maDonVi) }), dai = 'k'.repeat(4900);
  assert.throws(() => goi('baoCao.gui', BC(a, { ketQua: 'k'.repeat(5001) }), VP), (e) => e.ma === 'DU_LIEU_KHONG_HOP_LE' && /5\.?000/.test(e.thongBao));
  const dv = K.timDong('NhiemVu', a).coQuanPhoiHop; goi('baoCao.gui', { kyBaoCao: 'Q4-2026', ds: dv.map((m) => ({ ma: a, donVi: m, trangThai: 'DANG_THUC_HIEN', phanTram: 10, ketQua: dai })) });
  const th = K.docBang('TongHopNhiemVuKy')[0]; assert.ok(th.ketQuaGhep.length < 49000 && /cắt/.test(th.ketQuaGhep)); assert.equal(th.soDonViDaBC, dv.length);
  assert.throws(() => K.capNhatDong('NhiemVu', a, { noiDung: 'x'.repeat(50000) }, QT), (e) => /quá dài/.test(e.thongBao));
  goi('sinhBaoCao.luu', { banGhi: { loai: 'TUAN', tuNgay: '2026-12-19', denNgay: '2026-12-25', tieuDe: 'T', noiDung: '"\n'.repeat(24000) } });
  for (const n of K.docBang('NhatKy')) for (const k of ['truocKhiSua', 'sauKhiSua']) { const s = typeof n[k] === 'string' ? n[k] : JSON.stringify(n[k]); assert.ok(s.length < 49500, n.bang + ' ' + s.length); if (s) JSON.parse(s); }
});

test('thiết lập lại khi Google tạm không mở được file: dừng và báo, không tạo file trống thay thế', () => {
  const { ctx } = moi(), p = ctx.PropertiesService.getScriptProperties(), goc = ctx.SpreadsheetApp.openById, goc2 = ctx.DriveApp.getFolderById;
  for (const [ten, khoa] of [['HTTD3_DanhMuc', 'ID_HTTD3_DanhMuc'], ['HTTD3_HopThuClaude', 'ID_HTTD3_HopThuClaude']]) {
    const id = p.getProperty(khoa); ctx.SpreadsheetApp.openById = (i) => { if (i === id) throw new Error('Service unavailable'); return goc(i); };
    assert.throws(() => ctx.ThietLap.thietLapLanDau({ emailQuanTri: 'qt@gmail.com' }), (e) => new RegExp(ten).test(e.thongBao) && !e.thongBao.includes(id)); assert.equal(p.getProperty(khoa), id); ctx.SpreadsheetApp.openById = goc;
  }
  const idG = p.getProperty('ID_THU_MUC_GOC'); ctx.DriveApp.getFolderById = (i) => { if (i === idG) throw new Error('Service unavailable'); return goc2(i); };
  assert.throws(() => ctx.ThietLap.thietLapLanDau({ emailQuanTri: 'qt@gmail.com' }), /HTTD3/); ctx.DriveApp.getFolderById = goc2; ctx.ThietLap.thietLapLanDau({ emailQuanTri: 'qt@gmail.com' });
});

test('chỉ tiêu tính %: giá trị trên 100 phải giải thích; cách tổng hợp không cộng phần trăm của nhiều đầu mối', () => {
  const { K, goi } = moi(); K.themDong('DM_ChiTieu', { maChiTieu: 'CT-A', tenChiTieu: 'Tỷ lệ', chieuDanhGia: 'Càng cao càng tốt' }, QT);
  const pc = (o) => goi('soLieu.luuPhanCong', { banGhi: { maChiTieu: 'CT-A', nhomDauMoiNhap: ['XA'], cachTongHop: 'Đầu mối nhập trực tiếp', donViTinh: '%', ...o } });
  for (const o of [{ nhomDauMoiNhap: ['DV'] }, { nhomDauMoiNhap: ['DV'], donViTinh: 'lớp' }, { nhomDauMoiNhap: ['DV'], cachTongHop: 'Cộng dồn' }]) assert.throws(() => pc(o), (e) => e.chiTiet[0].khoa === 'cachTongHop', JSON.stringify(o));
  pc(); const gui = (o) => goi('soLieu.gui', { kyBaoCao: 'Q4-2026', ds: [{ maChiTieu: 'CT-A', maDauMoi: 'DV03', ...o }] });
  assert.throws(() => gui({ giaTri: '85.125' }), (e) => e.chiTiet[0].khoa === 'ghiChu' && /85125/.test(e.thongBao)); gui({ giaTri: '85,125' }); assert.equal(K.docBang('SoLieuChiTieu')[0].giaTri, 85.125);
  gui({ giaTri: '120', ghiChu: 'Vượt kế hoạch', lyDo: 'x' });
});

test('đọc số: một dấu phẩy hoặc phần nguyên bằng 0 là số thập phân; nhóm nghìn vẫn đọc đúng', () => {
  const d = T.SoLieuThuan.docSo; for (const [v, r] of [['0,125', 0.125], ['0.125', 0.125], ['-0.125', -0.125], ['12,345', 12.345], ['1.200', 1200], ['10,000', 10000], ['1.234.567', 1234567], ['1,234,567', 1234567], ['1.234,5', 1234.5], ['0,8', 0.8], ['1200.5', 1200.5], ['12a', null], ['', '']]) assert.equal(d(v), r, v);
});

const nvT = (o) => ({ maNhiemVu: 'NV-1', tenNhiemVu: 'Việc 1', trangThai: 'HOAN_THANH', phanTram: 100, trangThaiXacNhan: 'da_xac_nhan', coQuanChuTri: 'DV03', nguon: 'KE_HOACH', ...o });
test('báo cáo năm lập đầu năm sau: việc duyệt hoàn thành sau 31/12 và việc hoàn thành không ghi ngày vẫn có mặt; tổng khớp bảng', () => {
  const G = T.DuLieuGieo.BANG, ds = [nvT({ hoanThanhLuc: '2027-01-05T09:00:00+07:00' }), nvT({ maNhiemVu: 'NV-2', tenNhiemVu: 'Việc 2', hoanThanhLuc: '' }), nvT({ maNhiemVu: 'NV-3', tenNhiemVu: 'Việc 3', hoanThanhLuc: '2027-01-06T09:00:00+07:00' }), nvT({ maNhiemVu: 'NV-4', tenNhiemVu: 'Giao năm sau', trangThai: 'CHUA_TRIEN_KHAI', ngayGiao: '2027-01-04', thoiHanThucHien: '2027-02-01' }), nvT({ maNhiemVu: 'NV-5', tenNhiemVu: 'Xong năm trước', hoanThanhLuc: '2025-12-01T09:00:00+07:00' })];
  const bc = [{ maBanGhi: 'BC-1', ma: 'NV-1', donVi: 'DV03', kyBaoCao: 'Q4-2026', trangThai: 'HOAN_THANH', phanTram: 100, ketQua: 'Đã xong', trangThaiDuyet: 'DA_DUYET', thoiDiem: '2026-12-30T10:00:00+07:00' }];
  const n = T.SinhBaoCaoThuan.sinh({ loai: 'NAM', tuNgay: '2026-01-01', denNgay: '2026-12-31', tenKy: 'Năm 2026' }, { nhiemVu: ds, baoCao: bc, dsKy: G.DM_KyBaoCao, donVi: G.DM_DonVi, trangThai: G.DM_TrangThai, vanBan: [], chiTieu: [], homNay: '2027-01-10' }).noiDung;
  assert.match(n, /theo dõi trong kỳ là 3; trong đó hoàn thành 2 /); const bang = n.split('\n').filter((d) => /^\| \d/.test(d)); assert.equal(bang.length, 3);
  assert.match(bang.join('\n'), /Việc 1.*Hoàn thành/); assert.match(bang.join('\n'), /Việc 2.*Hoàn thành/); assert.match(bang.join('\n'), /Việc 3.*sau kỳ.*06\/01\/2027/i); assert.doesNotMatch(bang.join('\n'), /Giao năm sau|Xong năm trước/); assert.match(n.slice(n.indexOf('KỲ TỚI')), /Giao năm sau/);
});

test('nhắc hạn: lỗi khi soạn thư thì chưa tính là đã gửi trong ngày; giới hạn 0 thư là không gửi', () => {
  const { ctx, K } = moi(); K.capNhatDong('CauHinh', 'batEmail', { giaTri: 'Có' }, QT); const goc = ctx.NhacHanThuan.soanThu; ctx.NhacHanThuan.soanThu = () => { throw new Error('hỏng'); };
  assert.throws(() => ctx.NhacHanGas.guiNhacHan(), /hỏng/); ctx.NhacHanThuan.soanThu = goc; assert.equal(ctx.NhacHanGas.guiNhacHan().lyDo, ''); assert.match(ctx.NhacHanGas.guiNhacHan().lyDo, /đã gửi/);
  K.capNhatDong('CauHinh', 'gioiHanThuMoiNgay', { giaTri: '0' }, QT); assert.equal(ctx.ThuGas.conLai(), 0); K.capNhatDong('CauHinh', 'gioiHanThuMoiNgay', { giaTri: '' }, QT); assert.ok(ctx.ThuGas.conLai() > 0);
});

test('lịch đêm: không ghi được bảng SaoLuu vẫn sao lưu đủ ba file và báo quản trị; tự thêm kỳ của năm sau từ tháng 11', () => {
  const { ctx, K } = moi(), goc = K.themDongThang; K.themDongThang = function (b) { if (b === 'SaoLuu') throw K._loi('HE_THONG_BAN', 'bận'); return goc.apply(this, arguments); };
  const kq = ctx.LichDem.saoLuuHangDem(); K.themDongThang = goc; assert.equal(kq.filter((x) => x.fileId).length, 3); assert.ok(kq.some((x) => x.ketQua === 'LOI')); assert.ok(ctx.__gia.mail.some((m) => /Sao lưu/.test(m.subject)));
  const gio = K.bayGioIso; K.bayGioIso = () => '2027-11-02T01:00:00+07:00'; ctx.LichDem.donDepHangDem(); K.bayGioIso = gio; K._xoaCache('DM_KyBaoCao');
  assert.ok(K.timDong('DM_KyBaoCao', 'Q1-2028')); assert.equal(K.docBang('DM_KyBaoCao').filter((k) => k.maKy === 'Q1-2028').length, 1);
});

test('đầu vào: chuyên viên chỉ thấy và nhắc phần thuộc lĩnh vực mình, số ở Hôm nay khớp; đếm minh chứng theo phạm vi', () => {
  const { ctx, K, goi, nv } = moi(), a = nv(), b = nv({ linhVucThucHien: 'CDS', tenNhiemVu: 'Việc CĐS' });
  const CV = { maNguoiDung: K.themDong('DM_NguoiDung', { tenDangNhap: 'cv', hoTen: 'CV', vaiTro: ['CHUYENVIEN'], danhSachDonVi: ['DV03'], linhVucPhuTrach: ['CCHC'], trangThai: 'Hoạt động' }, QT).maNguoiDung, email: '', vaiTro: ['CHUYENVIEN'], danhSachDonVi: ['DV03'] };
  [a, b].forEach((m) => goi('dauVao.luu', { banGhi: { maNhiemVu: m, dsDonVi: ['DV02'], noiDung: 'Số liệu ' + m, hanCungCap: '2026-12-01' } })); const d = goi('dauVao.doc', {}, CV);
  const canNhac = d.canNhac || d.nhom || []; assert.equal(JSON.stringify(canNhac).includes('Số liệu ' + b), false); assert.ok(JSON.stringify(canNhac).includes('Số liệu ' + a));
  const ma = canNhac.flatMap((g) => g.muc.map((m) => m.maYeuCau || (m.yeuCau && m.yeuCau.maYeuCau))).filter(Boolean); goi('dauVao.danhDau', { ds: ma, hanhDong: 'DA_NHAC' }, CV);
  void ctx;
});
