const test = require('node:test');
const assert = require('node:assert/strict');
const { taiTatCa } = require('./_moiTruong');

// Dữ liệu chéo vùng (vm) → so qua JSON.
const j = (x) => JSON.parse(JSON.stringify(x));
const deq = (a, b, m) => assert.deepEqual(j(a), j(b), m);

// Hộp chờ Claude (đợt 2d) — lớp kết nối với dịch vụ Google giả. Claude được mô phỏng bằng appendRow vào sheet HopCho.
function goi(ctx, yeuCau) { return JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(yeuCau) } }).getContent()); }
function thietLap() {
  const ctx = taiTatCa();
  ctx.PropertiesService.getScriptProperties().setProperty('GOOGLE_CLIENT_ID', 'CID-TEST');
  const bc = ctx.ThietLap.thietLapLanDau({ emailQuanTri: 'qt@gmail.com', hoTenQuanTri: 'QT' });
  return { ctx, bc, matKhauTam: bc.find((s) => /MẬT KHẨU TẠM/.test(s)).split(': ').pop().trim() };
}
function quanTri() {
  const { ctx, bc, matKhauTam } = thietLap();
  const dn = goi(ctx, { action: 'xacThuc.dangNhapMatKhau', duLieu: { tenDangNhap: 'quantri', matKhau: matKhauTam } });
  const phien = dn.duLieu.maPhien;
  assert.equal(goi(ctx, { phien, action: 'xacThuc.doiMatKhau', duLieu: { matKhauCu: matKhauTam, matKhauMoi: 'Moi12345' } }).ok, true);
  return { ctx, bc, phien };
}
const docMoi = (ctx, bang) => { ctx.KhoDuLieu._xoaCache(bang); return ctx.KhoDuLieu.docBang(bang); };
const fileHopCho = (ctx) => ctx.SpreadsheetApp.openById(ctx.__gia.props.ID_HTTD3_HopThuClaude);
const hopCho = (ctx) => fileHopCho(ctx).getSheetByName('HopCho');
const NGUON = { soKyHieu: '1234/SNV-CCHC', ngayBanHanh: '2026-12-03', coQuanBanHanh: 'Sở Nội vụ', trichYeu: 'Về việc thử hộp chờ', loaiVanBan: 'Công văn', maQLVB: '0000000' };
const nv = (i, o) => Object.assign({ maNgoai: 'NV-20261203-0' + i, tenNhiemVu: 'Nhiệm vụ thử ' + i, linhVucThucHien: 'CCHC', coQuanChuTri: 'PVHXH', coQuanPhoiHop: ['VP'],
  sanPhamDauRa: 'Báo cáo', thoiHanThucHien: '2026-12-25', ghiChuClaude: 'Thử ' + i }, o || {});
const hopDong = (ds, o) => JSON.stringify(Object.assign({ phienBanHopDong: 2, nguoiTao: 'claude', nguon: NGUON, nhiemVu: ds }, o || {}));
const ghiPhieu = (ctx, ma, ds, o, them) => hopCho(ctx).appendRow([ma, '2026-12-04 09:00', 'QLVB', typeof ds === 'string' ? ds : hopDong(ds, o), 'CHO_NHAP'].concat(them || []));
const dongCua = (ctx, ma) => hopCho(ctx).rows.filter((r) => r[0] === ma);

test('2d hộp chờ: thiết lập tạo file riêng (ngoài sao lưu), sheet HopCho đúng cột, DanhMuc, lịch 5 phút; kiểm tra thiết lập', () => {
  const { ctx, bc } = thietLap();
  const id = ctx.__gia.props.ID_HTTD3_HopThuClaude;
  assert.ok(id, 'thiếu ID_HTTD3_HopThuClaude');
  assert.ok(bc.includes('File HTTD3_HopThuClaude: ' + id), bc.join('\n'));
  assert.equal(ctx.__gia.files[id].folderId, ctx.__gia.props.ID_THU_MUC_GOC);
  deq(hopCho(ctx).rows[0], [...ctx.HopChoThuan.COT_HOP_CHO]);
  const dm = fileHopCho(ctx).getSheetByName('DanhMuc');
  deq(dm.rows[0], [...ctx.HopChoThuan.COT_DANH_MUC]);
  assert.equal(dm.rows.filter((r) => r[0] === 'DON_VI').length, 36);
  assert.ok(ctx.__gia.triggers.some((t) => t.fn === 'xuLyHopCho' && t.phut === 5), JSON.stringify(ctx.__gia.triggers));
  assert.ok(!ctx.SoDo.FILE.includes('HTTD3_HopThuClaude'));
  deq(ctx.ThietLap.kiemTraThietLap().thieu, []);
  const kq = ctx.LichDem.saoLuuHangDem();
  deq(kq.map((d) => d.tenFileGoc).sort(), [...ctx.SoDo.FILE].sort());
  ctx.PropertiesService.getScriptProperties().setProperty('ID_HTTD3_HopThuClaude', '');
  assert.ok(ctx.ThietLap.kiemTraThietLap().thieu.includes('ID_HTTD3_HopThuClaude'));
});

test('2d hộp chờ: phiếu hợp lệ → nhiệm vụ chờ xác nhận, văn bản nguồn, yêu cầu đầu vào, nhật ký, kết quả trên dòng', () => {
  const { ctx } = quanTri();
  const yc = [{ maDonVi: 'TTPVHCC', noiDung: 'Số liệu hồ sơ', hanCungCap: '2026-12-20' }];
  ghiPhieu(ctx, 'CL-20261204-090000-01', [nv(1, { yeuCauDauVao: yc }), nv(2, { linhVucThucHien: 'Chuyển đổi số' }), nv(3, { tenNhiemVu: '- Báo cáo thử' })]);
  const kq = ctx.HopChoGas.xuLyHopCho();
  deq(kq.ketQua, [{ maPhieu: 'CL-20261204-090000-01', trangThai: 'DA_NHAP' }]);
  const [d] = dongCua(ctx, 'CL-20261204-090000-01');
  assert.equal(d[4], 'DA_NHAP');
  const cap = JSON.parse(d[6]);
  assert.equal(cap.length, 3); assert.ok(cap.every((c) => /^NV-\d{4}-\d{4}$/.test(c.maNhiemVu)), d[6]);
  const ds = docMoi(ctx, 'NhiemVu');
  assert.equal(ds.length, 3);
  for (const r of ds) {
    deq([r.nhapTu, r.trangThai, r.trangThaiXacNhan, r.maPhieuClaude, r.taoBoi], ['claude', 'CHO_XAC_NHAN', 'cho_xac_nhan', 'CL-20261204-090000-01', 'claude']);
  }
  assert.equal(ds.find((r) => r.maLienKet === 'NV-20261203-03').tenNhiemVu, '- Báo cáo thử');
  assert.equal(ds.find((r) => r.maLienKet === 'NV-20261203-02').linhVucThucHien, 'CDS');
  const vb = docMoi(ctx, 'DM_VanBan');
  assert.equal(vb.length, 1); assert.equal(vb[0].ghiChu, 'Mã QLVB: 0000000'); assert.equal(vb[0].loaiVanBan, 'Công văn');
  assert.ok(ds.every((r) => r.vanBanGiaoNhiemVu === vb[0].maVanBan));
  const y = docMoi(ctx, 'YeuCauDauVao');
  deq(y.map((r) => [r.maNhiemVu, r.maDonVi, r.hanCungCap]), [[cap[0].maNhiemVu, 'DV04', '2026-12-20']]);
  const nk = docMoi(ctx, 'HopThuClaude');
  deq(nk.map((r) => [r.maFile, r.ketQua, r.soNhiemVuTao]), [['CL-20261204-090000-01', 'OK', 3]]);
});

test('2d hộp chờ: phiếu lỗi không ghi dữ liệu; mã phiếu dùng lại → H1, không tạo trùng; maNgoai đã có → N8', () => {
  const { ctx } = quanTri();
  ghiPhieu(ctx, 'CL-20261204-090000-01', [nv(1), nv(2, { coQuanChuTri: 'Phòng Không Có' })]);
  ctx.HopChoGas.xuLyHopCho();
  const [d] = dongCua(ctx, 'CL-20261204-090000-01');
  assert.equal(d[4], 'LOI');
  deq(JSON.parse(d[7]).map((l) => [l.viTri, l.ma]), [[2, 'L3']]);
  assert.equal(docMoi(ctx, 'NhiemVu').length, 0); assert.equal(docMoi(ctx, 'DM_VanBan').length, 0); assert.equal(docMoi(ctx, 'YeuCauDauVao').length, 0);
  deq(docMoi(ctx, 'HopThuClaude').map((r) => r.ketQua), ['LOI']);

  ghiPhieu(ctx, 'CL-20261204-090000-01', [nv(1)]);
  ghiPhieu(ctx, 'CL-20261204-091000-01', [nv(1), nv(2)]);
  ctx.HopChoGas.xuLyHopCho();
  const hai = dongCua(ctx, 'CL-20261204-090000-01');
  deq(hai.map((r) => r[4]), ['LOI', 'LOI']);
  deq(JSON.parse(hai[1][7]).map((l) => l.ma), ['H1']);
  assert.equal(dongCua(ctx, 'CL-20261204-091000-01')[0][4], 'DA_NHAP');
  ghiPhieu(ctx, 'CL-20261204-092000-01', [nv(2), nv(3)]);
  ctx.HopChoGas.xuLyHopCho();
  const [d3] = dongCua(ctx, 'CL-20261204-092000-01');
  assert.equal(d3[4], 'CANH_BAO');
  deq(JSON.parse(d3[7]).map((l) => [l.viTri, l.ma]), [[1, 'N8']]);
  assert.equal(JSON.parse(d3[6]).find((c) => c.viTri === 1).daCo, true);
  assert.equal(docMoi(ctx, 'NhiemVu').length, 3);
});

test('nghiệm thu mục 3: ghi lại ở dòng mới mã phiếu đã DA_NHAP → LOI H1, không trả lại mã nhiệm vụ, dòng gốc giữ nguyên', () => {
  const { ctx } = quanTri();
  const ma = 'CL-20261213-181600-01';
  ghiPhieu(ctx, ma, [nv(1), nv(2)]);
  ctx.HopChoGas.xuLyHopCho();
  const goc = j(dongCua(ctx, ma)[0]);
  assert.equal(goc[4], 'DA_NHAP');
  ghiPhieu(ctx, ma, [nv(3)]);
  deq(ctx.HopChoGas.xuLyHopCho().ketQua, [{ maPhieu: ma, trangThai: 'LOI' }]);
  const ds = dongCua(ctx, ma);
  deq(ds[0], goc, 'dòng gốc bị đổi');
  assert.equal(ds[1][4], 'LOI'); assert.match(ds[1][7], /H1/); deq(JSON.parse(ds[1][6]), []);
  assert.equal(docMoi(ctx, 'NhiemVu').length, 2);
  assert.equal(docMoi(ctx, 'HopThuClaude').length, 1);
});

test('nghiệm thu mục 3: hai dòng cùng mã chờ trong một lượt → dòng đầu nhập, dòng sau LOI H1', () => {
  const { ctx } = quanTri();
  const ma = 'CL-20261213-181600-02';
  ghiPhieu(ctx, ma, [nv(1)]); ghiPhieu(ctx, ma, [nv(2)]);
  deq(ctx.HopChoGas.xuLyHopCho().ketQua.map((k) => k.trangThai), ['DA_NHAP', 'LOI']);
  const ds = dongCua(ctx, ma);
  assert.match(ds[1][7], /H1/);
  assert.equal(docMoi(ctx, 'NhiemVu').length, 1);
});

test('nghiệm thu mục 3: dòng trùng mã mà bước kiểm tra ném lỗi → LOI_HE_THONG, không nhận nhiệm vụ của dòng gốc', () => {
  const { ctx } = quanTri();
  const ma = 'CL-20261213-181600-03';
  ghiPhieu(ctx, ma, [nv(1)]);
  ctx.HopChoGas.xuLyHopCho();
  const goc = j(dongCua(ctx, ma)[0]);
  ghiPhieu(ctx, ma, [nv(2)]);
  const cu = ctx.HopChoThuan.keHoachPhieu;
  ctx.HopChoThuan.keHoachPhieu = () => { throw new Error('lỗi thử'); };
  try { ctx.HopChoGas.xuLyHopCho(); } finally { ctx.HopChoThuan.keHoachPhieu = cu; }
  const ds = dongCua(ctx, ma);
  deq(ds[0], goc);
  assert.equal(ds[1][4], 'LOI'); assert.match(ds[1][7], /LOI_HE_THONG/); deq(JSON.parse(ds[1][6]), []);
});

test('nghiệm thu mục 3: phiếu gốc LOI_HE_THONG (chưa có nhật ký), ghi lại cùng mã → H1, chưa tạo gì', () => {
  const { ctx } = quanTri();
  const ma = 'CL-20261213-181600-04';
  ghiPhieu(ctx, ma, [nv(1)]);
  const cu = ctx.HopChoThuan.keHoachPhieu;
  ctx.HopChoThuan.keHoachPhieu = () => { throw new Error('lỗi thử'); };
  try { ctx.HopChoGas.xuLyHopCho(); } finally { ctx.HopChoThuan.keHoachPhieu = cu; }
  assert.match(dongCua(ctx, ma)[0][7], /LOI_HE_THONG/);
  ghiPhieu(ctx, ma, [nv(1)]);
  ctx.HopChoGas.xuLyHopCho();
  assert.match(dongCua(ctx, ma)[1][7], /H1/);
  assert.equal(docMoi(ctx, 'NhiemVu').length, 0);
  assert.equal(docMoi(ctx, 'HopThuClaude').length, 0);
});

test('nghiệm thu mục 3: phiếu gốc CANH_BAO N10 (không ghi được nhật ký), ghi lại cùng mã → H1 chứ không phải N8', () => {
  const { ctx } = quanTri();
  const ma = 'CL-20261213-181600-05';
  ghiPhieu(ctx, ma, [nv(1), nv(2)]);
  const cu = ctx.KhoDuLieu.themDong;
  ctx.KhoDuLieu.themDong = function (bang) { if (bang === 'HopThuClaude') throw new Error('lỗi thử'); return cu.apply(this, arguments); };
  try { ctx.HopChoGas.xuLyHopCho(); } finally { ctx.KhoDuLieu.themDong = cu; }
  assert.equal(dongCua(ctx, ma)[0][4], 'CANH_BAO');
  ghiPhieu(ctx, ma, [nv(1), nv(2)]);
  ctx.HopChoGas.xuLyHopCho();
  const d = dongCua(ctx, ma)[1];
  assert.equal(d[4], 'LOI'); assert.match(d[7], /H1/);
  assert.equal(docMoi(ctx, 'NhiemVu').length, 2);
});

test('soát C1: lỗi khi ghi nhật ký sau khi đã ghi nhiệm vụ → phiếu hoàn tất CANH_BAO N10 ngay, phiếu sau vẫn chạy', () => {
  const { ctx } = quanTri();
  ghiPhieu(ctx, 'CL-20261204-100000-01', [nv(1), nv(2)]);
  ghiPhieu(ctx, 'CL-20261204-101000-01', [nv(3)]);
  const goc = ctx.KhoDuLieu.themDong;
  ctx.KhoDuLieu.themDong = function (bang, r) { if (bang === 'HopThuClaude' && r.maFile === 'CL-20261204-100000-01') throw new Error('Mất kết nối giữa chừng'); return goc.apply(this, arguments); };
  try { ctx.HopChoGas.xuLyHopCho(); } finally { ctx.KhoDuLieu.themDong = goc; }
  const [d] = dongCua(ctx, 'CL-20261204-100000-01');
  assert.equal(d[4], 'CANH_BAO');
  assert.ok(JSON.parse(d[7]).some((l) => l.ma === 'N10'), d[7]);
  assert.equal(JSON.parse(d[6]).length, 2);
  assert.equal(dongCua(ctx, 'CL-20261204-101000-01')[0][4], 'DA_NHAP');
  assert.equal(docMoi(ctx, 'NhiemVu').length, 3);
});

test('soát C1: lỗi bất ngờ trước khi ghi → phiếu LOI_HE_THONG, phiếu sau vẫn chạy; kết quả quá 50.000 ký tự được cắt', () => {
  const { ctx } = quanTri();
  ghiPhieu(ctx, 'CL-20261204-102000-01', [nv(1)]);
  ghiPhieu(ctx, 'CL-20261204-103000-01', [nv(2)]);
  const goc = ctx.HopChoThuan.keHoachPhieu;
  ctx.HopChoThuan.keHoachPhieu = function (p) { if (p.maPhieu === 'CL-20261204-102000-01') throw new Error('Lỗi lạ'); return goc.apply(this, arguments); };
  try { ctx.HopChoGas.xuLyHopCho(); } finally { ctx.HopChoThuan.keHoachPhieu = goc; }
  const [d] = dongCua(ctx, 'CL-20261204-102000-01');
  assert.equal(d[4], 'LOI'); deq(JSON.parse(d[7]).map((l) => l.ma), ['LOI_HE_THONG']);
  assert.equal(dongCua(ctx, 'CL-20261204-103000-01')[0][4], 'DA_NHAP');
  const sai = Array.from({ length: 50 }, (_, i) => nv(1, { maNgoai: 'X-' + i, coQuanChuTri: 'Phòng Không Có Thật Số ' + i,
    coQuanPhoiHop: ['Ban Không Có A', 'Ban Không Có B', 'Ban Không Có C', 'Ban Không Có D', 'Ban Không Có E', 'Ban Không Có F', 'Ban Không Có G', 'Ban Không Có H'] }));
  ghiPhieu(ctx, 'CL-20261204-104000-01', sai);
  ghiPhieu(ctx, 'CL-20261204-105000-01', [nv(4)]);
  ctx.HopChoGas.xuLyHopCho();
  const [d2] = dongCua(ctx, 'CL-20261204-104000-01');
  assert.equal(d2[4], 'LOI'); assert.ok(d2[7].length <= 45000, String(d2[7].length));
  assert.equal(dongCua(ctx, 'CL-20261204-105000-01')[0][4], 'DA_NHAP');
});

test('soát I1: nhật ký đã ghi mà ô kết quả mất → lần sau CANH_BAO với mã đã cấp (không LOI H1), không ghi nhật ký trùng; chưa có nhật ký → ghi bù', () => {
  const { ctx } = quanTri();
  ghiPhieu(ctx, 'CL-20261204-110000-02', [nv(1), nv(2)]);
  ctx.HopChoGas.xuLyHopCho();
  const sh = hopCho(ctx), hang = sh.rows.findIndex((r) => r[0] === 'CL-20261204-110000-02');
  const datLai = () => { sh.rows[hang].splice(4, 4, 'CHO_NHAP', '', '', ''); };
  datLai();
  ctx.HopChoGas.xuLyHopCho();
  let d = sh.rows[hang];
  assert.equal(d[4], 'CANH_BAO'); assert.equal(JSON.parse(d[6]).length, 2);
  assert.ok(JSON.parse(d[7]).some((l) => l.ma === 'N10'));
  assert.ok(!JSON.parse(d[7]).some((l) => l.ma === 'H1'), d[7]);
  assert.equal(docMoi(ctx, 'NhiemVu').length, 2); assert.equal(docMoi(ctx, 'HopThuClaude').length, 1);
  const nk = ctx.KhoDuLieu._sheet('HopThuClaude'); nk.rows.splice(2); ctx.KhoDuLieu._xoaCache('HopThuClaude');
  datLai();
  ctx.HopChoGas.xuLyHopCho();
  d = sh.rows[hang];
  assert.equal(d[4], 'CANH_BAO');
  deq(docMoi(ctx, 'HopThuClaude').map((r) => [r.maFile, r.ketQua]), [['CL-20261204-110000-02', 'CANH_BAO']]);
  assert.equal(docMoi(ctx, 'NhiemVu').length, 2);
});

test('soát I3: mỗi phiếu một lần khóa; giới hạn thời gian mỗi lượt; lượt rỗi chỉ đọc cột mã và trạng thái', () => {
  const { ctx } = quanTri();
  for (let i = 0; i < 3; i++) ghiPhieu(ctx, 'CL-20261204-12' + i + '000-01', [nv(1, { maNgoai: 'K-' + i })]);
  const k0 = ctx.__gia.lockCount;
  assert.equal(ctx.HopChoGas.xuLyHopCho().soPhieu, 3);
  assert.equal(ctx.__gia.lockCount - k0, 3);
  for (let i = 3; i < 5; i++) ghiPhieu(ctx, 'CL-20261204-12' + i + '000-01', [nv(1, { maNgoai: 'K-' + i })]);
  assert.equal(ctx.HopChoGas.xuLyHopCho({ gioiHanMs: -1 }).soPhieu, 1);
  assert.equal(ctx.HopChoGas.xuLyHopCho().soPhieu, 1);
  ctx.__gia.docLog.length = 0;
  ctx.HopChoGas.xuLyHopCho();
  const docCotD = ctx.__gia.docLog.filter((x) => x.ten === 'HopCho' && x.c <= 4 && x.c + x.nc - 1 >= 4);
  deq(docCotD, []);
});

test('soát (việc không có văn bản): phiếu không có văn bản nguồn ghi việc phát sinh, không thêm văn bản', () => {
  const { ctx } = quanTri();
  ghiPhieu(ctx, 'CL-20261204-130000-02', JSON.stringify({ phienBanHopDong: 2, nguoiTao: 'claude', nhiemVu: [nv(1, { loaiNguonPhatSinh: 'hop' })] }));
  ctx.HopChoGas.xuLyHopCho();
  assert.equal(dongCua(ctx, 'CL-20261204-130000-02')[0][4], 'DA_NHAP');
  assert.equal(docMoi(ctx, 'DM_VanBan').length, 0);
  const [r] = docMoi(ctx, 'NhiemVu');
  deq([r.vanBanGiaoNhiemVu, r.loaiNguonPhatSinh, r.trangThaiXacNhan], ['', 'hop', 'cho_xac_nhan']);
});

test('2d hộp chờ (Review Focus 1, 2): ô Sheets đổi kiểu; dòng bị chèn hoặc xóa giữa lúc đọc và lúc ghi kết quả', () => {
  const { ctx } = quanTri();
  hopCho(ctx).appendRow(['CL-20261204-110000-01', new Date(), 'qlvb', hopDong([nv(1)]), ' cho_nhap ']);
  const goc = ctx.HopChoThuan.keHoachPhieu;
  ctx.HopChoThuan.keHoachPhieu = function () { hopCho(ctx).rows.splice(2, 0, ['CL-X-1', '', 'QLVB', '{}', 'DA_NHAP'], ['CL-X-2', '', 'QLVB', '{}', 'DA_NHAP']); return goc.apply(this, arguments); };
  try { ctx.HopChoGas.xuLyHopCho(); } finally { ctx.HopChoThuan.keHoachPhieu = goc; }
  assert.equal(dongCua(ctx, 'CL-20261204-110000-01')[0][4], 'DA_NHAP');
  deq(hopCho(ctx).rows.slice(2, 4).map((r) => [r[0], r[4], r.length]), [['CL-X-1', 'DA_NHAP', 5], ['CL-X-2', 'DA_NHAP', 5]]);
  ghiPhieu(ctx, 'CL-20261204-111000-01', [nv(2)]);
  ctx.HopChoThuan.keHoachPhieu = function () { const sh = hopCho(ctx); sh.rows = sh.rows.filter((r) => r[0] !== 'CL-20261204-111000-01'); return goc.apply(this, arguments); };
  try { ctx.HopChoGas.xuLyHopCho(); } finally { ctx.HopChoThuan.keHoachPhieu = goc; }
  deq(docMoi(ctx, 'HopThuClaude').map((r) => r.maFile).sort(), ['CL-20261204-110000-01', 'CL-20261204-111000-01']);
});

test('2d hộp chờ: mỗi lần chạy tối đa 20 phiếu; không có phiếu chờ thì không lấy khóa; sửa danh mục đơn vị → chép lại DanhMuc', () => {
  const { ctx, phien } = quanTri();
  for (let i = 0; i < 21; i++) ghiPhieu(ctx, 'CL-20261204-12' + String(i).padStart(2, '0') + '00-01', [nv(1, { maNgoai: 'M-' + i })]);
  assert.equal(ctx.HopChoGas.xuLyHopCho().soPhieu, 20);
  assert.equal(ctx.HopChoGas.xuLyHopCho().soPhieu, 1);
  const khoa = ctx.__gia.lockCount;
  const rong = ctx.HopChoGas.xuLyHopCho();
  deq([rong.soPhieu, rong.danhMuc, ctx.__gia.lockCount], [0, false, khoa]);
  const s = goi(ctx, { phien, action: 'danhMuc.sua', duLieu: { bang: 'DM_DonVi', ma: 'DV03', thayDoi: { tenVietTat: 'VHXH' }, canCu: 'đổi tên thử' } });
  assert.equal(s.ok, true, JSON.stringify(s));
  const lan = ctx.HopChoGas.xuLyHopCho();
  assert.equal(lan.danhMuc, true);
  assert.equal(fileHopCho(ctx).getSheetByName('DanhMuc').rows.find((r) => r[0] === 'DON_VI' && r[1] === 'DV03')[2], 'VHXH');
  assert.equal(ctx.HopChoGas.xuLyHopCho().danhMuc, false);
});

function taiKhoan(ctx, phien, ten, o) {
  const t = goi(ctx, { phien, action: 'nguoiDung.them', duLieu: { banGhi: Object.assign({ tenDangNhap: ten, hoTen: ten }, o) } });
  assert.equal(t.ok, true, JSON.stringify(t));
  const p = goi(ctx, { action: 'xacThuc.dangNhapMatKhau', duLieu: { tenDangNhap: ten, matKhau: t.duLieu.matKhauTam } }).duLieu.maPhien;
  assert.equal(goi(ctx, { phien: p, action: 'xacThuc.doiMatKhau', duLieu: { matKhauCu: t.duLieu.matKhauTam, matKhauMoi: 'Moi12345' } }).ok, true);
  return p;
}
const maCua = (ctx, maNgoai) => docMoi(ctx, 'NhiemVu').find((r) => r.maLienKet === maNgoai).maNhiemVu;

test('2d xác nhận: XAC_NHAN đổi trạng thái, ghi người và lúc; BO bắt lý do thành Hủy; xác nhận cả phiếu; không xác nhận hai lần', () => {
  const { ctx, phien } = quanTri();
  ghiPhieu(ctx, 'CL-20261204-130000-01', [nv(1), nv(2), nv(3, { linhVucThucHien: 'CDS' })]);
  ghiPhieu(ctx, 'CL-20261204-131000-01', [nv(4)]);
  ctx.HopChoGas.xuLyHopCho();
  const xn = (d) => goi(ctx, { phien, action: 'nhiemVu.xacNhan', duLieu: d });
  const m4 = maCua(ctx, 'NV-20261203-04');
  const r4 = xn({ maNhiemVu: m4, quyetDinh: 'XAC_NHAN' });
  assert.equal(r4.ok, true, JSON.stringify(r4));
  const n4 = docMoi(ctx, 'NhiemVu').find((r) => r.maNhiemVu === m4);
  assert.deepEqual([n4.trangThaiXacNhan, n4.trangThai, n4.xacNhanBoi], ['da_xac_nhan', 'CHUA_TRIEN_KHAI', 'qt@gmail.com']);
  assert.ok(n4.xacNhanLuc);
  assert.ok(docMoi(ctx, 'NhatKy').some((k) => k.bang === 'NhiemVu' && k.ma === m4 && k.canCu === 'Xác nhận nhiệm vụ do Claude tạo'));
  assert.equal(xn({ maNhiemVu: m4, quyetDinh: 'XAC_NHAN' }).loi.ma, 'DU_LIEU_KHONG_HOP_LE');
  const m2 = maCua(ctx, 'NV-20261203-02');
  const khongLyDo = xn({ maNhiemVu: m2, quyetDinh: 'BO' });
  assert.equal(khongLyDo.ok, false); deq(khongLyDo.loi.chiTiet.map((l) => l.khoa), ['lyDo']);
  assert.equal(xn({ maNhiemVu: m2, quyetDinh: 'BO', lyDo: 'Trùng việc đã giao' }).ok, true);
  const n2 = docMoi(ctx, 'NhiemVu').find((r) => r.maNhiemVu === m2);
  deq([n2.trangThaiXacNhan, n2.trangThai, n2.lyDoKetThuc], ['bo', 'HUY', 'Trùng việc đã giao']);
  const p = goi(ctx, { phien, action: 'nhiemVu.xacNhanPhieu', duLieu: { maPhieu: 'CL-20261204-130000-01' } });
  assert.equal(p.ok, true, JSON.stringify(p));
  deq([p.duLieu.soXacNhan, p.duLieu.boQua], [2, []]);
  deq([...p.duLieu.maDaXacNhan].sort(), [maCua(ctx, 'NV-20261203-01'), maCua(ctx, 'NV-20261203-03')].sort());
  assert.equal(goi(ctx, { phien, action: 'nhiemVu.xacNhanPhieu', duLieu: { maPhieu: 'CL-20261204-130000-01' } }).duLieu.soXacNhan, 0);
});

test('2d xác nhận: chuyên viên chỉ phụ trách CĐS — xác nhận cả phiếu bỏ qua nhiệm vụ CCHC; xác nhận lẻ nhiệm vụ CCHC bị từ chối', () => {
  const { ctx, phien } = quanTri();
  ghiPhieu(ctx, 'CL-20261204-140000-01', [nv(6), nv(7, { linhVucThucHien: 'CDS' })]);
  ctx.HopChoGas.xuLyHopCho();
  const pCV = taiKhoan(ctx, phien, 'cvcds', { vaiTro: ['CHUYENVIEN'], linhVucPhuTrach: ['CDS'] });
  const m6 = maCua(ctx, 'NV-20261203-06'), m7 = maCua(ctx, 'NV-20261203-07');
  assert.equal(goi(ctx, { phien: pCV, action: 'nhiemVu.xacNhan', duLieu: { maNhiemVu: m6, quyetDinh: 'XAC_NHAN' } }).loi.ma, 'KHONG_CO_QUYEN');
  const p = goi(ctx, { phien: pCV, action: 'nhiemVu.xacNhanPhieu', duLieu: { maPhieu: 'CL-20261204-140000-01' } });
  assert.equal(p.ok, true, JSON.stringify(p));
  deq([p.duLieu.soXacNhan, p.duLieu.boQua, p.duLieu.maDaXacNhan], [1, [m6], [m7]]);
});
