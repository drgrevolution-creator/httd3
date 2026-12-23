// Kịch bản xuyên suốt theo tài liệu 16: mọi bước đi qua doPost như trình duyệt gọi, có đăng nhập và phân quyền thật.
const test = require('node:test'), assert = require('node:assert');
const { taiTatCa } = require('./_moiTruong.js');

function dung() {
  const ctx = taiTatCa();
  ctx.PropertiesService.getScriptProperties().setProperty('GOOGLE_CLIENT_ID', 'CID');
  ctx.ThietLap.thietLapLanDau({ emailQuanTri: 'qt@gmail.com' });
  const tho = (phien, action, duLieu) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ phien, action, duLieu: duLieu || {} }) } }).getContent());
  const goi = (phien, action, duLieu) => { const r = tho(phien, action, duLieu); assert.ok(r.ok, action + ': ' + JSON.stringify(r.loi)); return r.duLieu; };
  const loi = (phien, action, duLieu, ma) => { const r = tho(phien, action, duLieu); assert.equal(r.ok, false, action + ' phải bị từ chối'); assert.equal(r.loi.ma, ma, action + ': ' + JSON.stringify(r.loi)); return r.loi; };
  // Quản trị: đặt lại mật khẩu tạm rồi đăng nhập, đổi mật khẩu như người dùng thật
  const vao = (ten, tam) => { const p = goi(null, 'xacThuc.dangNhapMatKhau', { tenDangNhap: ten, matKhau: tam }).maPhien; goi(p, 'xacThuc.doiMatKhau', { matKhauCu: tam, matKhauMoi: 'MatKhau2027' }); return p; };
  const qtTam = ctx.XacThuc.datMatKhauTam(ctx.KhoDuLieu.docBang('DM_NguoiDung').find((u) => u.tenDangNhap === 'quantri').maNguoiDung, null, 'test');
  const qt = vao('quantri', qtTam);
  const tao = (ten, vaiTro, dv) => vao(ten, goi(qt, 'nguoiDung.them', { banGhi: { tenDangNhap: ten, hoTen: 'Thử ' + ten, vaiTro: [vaiTro], danhSachDonVi: dv || [] } }).matKhauTam);
  return { ctx, tho, goi, loi, qt, tao };
}
const ngay = (n) => new Date(Date.now() + 7 * 36e5 + n * 864e5).toISOString().slice(0, 10);

test('kịch bản tài liệu 16: giao việc → đầu vào → báo cáo → trả lại → gửi lại → duyệt → số liệu → báo cáo Word → lãnh đạo → dọn thử', () => {
  const { ctx, goi, loi, qt, tao } = dung();
  const dv = tao('thu.donvi', 'DONVI', ['DV02']), khac = tao('thu.khac', 'DONVI', ['DV04']), duyet = tao('thu.duyet', 'KIEMDUYET'), ld = tao('thu.lanhdao', 'LANHDAO');

  // 2–3. Quản trị giao việc phát sinh, yêu cầu đầu vào
  const nv = goi(qt, 'nhiemVu.luu', { banGhi: { nguon: 'THUONG_XUYEN', tenNhiemVu: '[Thử] Báo cáo CĐS', linhVucThucHien: 'CDS', coQuanChuTri: 'DV02', coQuanPhoiHop: ['DV03'], thoiHanThucHien: ngay(5) } }).nhiemVu.maNhiemVu;
  const yc = goi(qt, 'dauVao.luu', { banGhi: { maNhiemVu: nv, dsDonVi: ['DV02'], noiDung: 'Số liệu hồ sơ', hanCungCap: ngay(1) } }).maYeuCau[0];
  assert.ok(goi(qt, 'dauVao.doc').yeuCau.some((y) => y.maYeuCau === yc));

  // 5–6. Đơn vị chỉ thấy phần của mình; gửi file thì yêu cầu thành Đã nhận
  assert.deepEqual(goi(dv, 'nhiemVu.doc').nhiemVu.map((n) => n.maNhiemVu), [nv]);
  assert.deepEqual(goi(khac, 'nhiemVu.doc').nhiemVu, []);
  loi(khac, 'minhChung.tai', { loaiDoiTuong: 'YeuCauDauVao', maDoiTuong: yc, tenFile: 'a.pdf', noiDung: Buffer.from('%PDF-1').toString('base64') }, 'KHONG_CO_QUYEN');
  goi(dv, 'minhChung.tai', { loaiDoiTuong: 'YeuCauDauVao', maDoiTuong: yc, tenFile: 'so-lieu.pdf', noiDung: Buffer.from('%PDF-1').toString('base64') });
  assert.equal(ctx.KhoDuLieu.timDong('YeuCauDauVao', yc).trangThai, 'DA_NHAN');

  // 7–10. Báo cáo, trả lại, gửi lại, duyệt
  const ky = goi(dv, 'baoCao.doc').ky.maKy, bc = (pt) => ({ kyBaoCao: ky, ds: [{ ma: nv, donVi: 'DV02', trangThai: 'DANG_THUC_HIEN', phanTram: pt, ketQua: 'Đã lập dự thảo' }] });
  goi(dv, 'baoCao.gui', bc(60));
  loi(khac, 'baoCao.gui', bc(10), 'KHONG_CO_QUYEN');
  const ma = goi(duyet, 'baoCao.doc', { kyBaoCao: ky }).baoCao[0].maBanGhi;
  loi(dv, 'baoCao.duyet', { ds: [ma], quyetDinh: 'DUYET' }, 'KHONG_CO_QUYEN');
  goi(duyet, 'baoCao.duyet', { ds: [ma], quyetDinh: 'TRA_LAI', ghiChu: 'Thiếu số văn bản' });
  assert.match(JSON.stringify(goi(dv, 'baoCao.doc', { kyBaoCao: ky }).baoCao), /Thiếu số văn bản/);
  goi(dv, 'baoCao.gui', bc(70));
  assert.equal(goi(dv, 'baoCao.lichSu', { maBanGhi: ma }).lichSu.length, 1);
  assert.equal(goi(duyet, 'baoCao.duyet', { ds: [ma], quyetDinh: 'DUYET' }).capNhatNhiemVu, 1);
  assert.equal(ctx.KhoDuLieu.timDong('NhiemVu', nv).phanTram, 70);

  // 11–13. Phân công chỉ tiêu, đơn vị nhập, theo dõi
  goi(qt, 'danhMuc.them', { bang: 'DM_ChiTieu', banGhi: { maChiTieu: 'CT-THU', tenChiTieu: '[Thử] Tỷ lệ hồ sơ trực tuyến' } });
  goi(qt, 'soLieu.luuPhanCong', { banGhi: { maChiTieu: 'CT-THU', nhomDauMoiNhap: ['DV'], cachTongHop: 'Cộng tử số / cộng mẫu số', cauHoiTuSo: 'Số hồ sơ trực tuyến?', cauHoiMauSo: 'Tổng hồ sơ?', donViTinh: '%' } });
  const kyS = goi(dv, 'soLieu.doc').ky.maKy;
  goi(dv, 'soLieu.gui', { kyBaoCao: kyS, ds: [{ maChiTieu: 'CT-THU', maDauMoi: 'DV02', tuSo: 7, mauSo: 10, nguonSoLieu: 'Cổng dịch vụ công' }] });
  goi(dv, 'soLieu.gui', { kyBaoCao: kyS, ds: [{ maChiTieu: 'CT-THU', maDauMoi: 'DV02', tuSo: 8, mauSo: 10, nguonSoLieu: 'Cổng dịch vụ công', lyDo: 'Nhập nhầm' }] });
  const td = goi(qt, 'soLieu.theoDoi', { kyBaoCao: kyS }).dong.find((x) => x.maChiTieu === 'CT-THU');
  assert.match(JSON.stringify(td), /80/);

  // 14. Sinh báo cáo tuần có nhiệm vụ vừa làm; 15. lãnh đạo xem được, không sửa được
  const tuan = goi(qt, 'sinhBaoCao.doc').tuan;
  const bcs = goi(qt, 'sinhBaoCao.sinh', { loai: 'TUAN', tuNgay: tuan.tuNgay, denNgay: tuan.denNgay });
  assert.match(bcs.noiDung, /Báo cáo CĐS/);
  for (const a of ['tongQuan.doc', 'nhiemVu.doc', 'baoCao.doc', 'soLieu.theoDoi', 'sinhBaoCao.doc', 'minhChung.dem']) goi(ld, a, a === 'minhChung.dem' ? { loaiDoiTuong: 'NhiemVu', ds: [nv] } : {});
  for (const [a, d] of [['nhiemVu.luu', {}], ['baoCao.gui', bc(1)], ['soLieu.gui', {}], ['nguoiDung.doc', {}], ['chuyenDoi.chay', {}]]) loi(ld, a, d, 'KHONG_CO_QUYEN');

  // 17–18. Lịch đêm chạy sạch; dọn dữ liệu thử; khóa tài khoản thì phiên mất hiệu lực ngay
  assert.deepEqual(goi(qt, 'lich.chayNgay', { ten: 'toanVen' }).lech, []);
  goi(qt, 'lich.chayNgay', { ten: 'saoLuu' }); goi(qt, 'lich.chayNgay', { ten: 'tomTat' });
  goi(qt, 'chuyenDoi.donThu', { thu: false });
  assert.deepEqual(goi(qt, 'nhiemVu.doc').nhiemVu, []);
  for (const b of ['DM_ChiTieu', 'ChiTieu_PhanCong', 'SoLieuChiTieu', 'TongHopChiTieuKy', 'MinhChung', 'YeuCauDauVao', 'BaoCaoNhiemVu']) assert.deepEqual(JSON.stringify(ctx.KhoDuLieu.docBang(b)), '[]', b + ' còn dữ liệu thử');
  assert.deepEqual(goi(qt, 'lich.chayNgay', { ten: 'toanVen' }).lech, []);
  const u = ctx.KhoDuLieu.docBang('DM_NguoiDung').find((x) => x.tenDangNhap === 'thu.donvi');
  goi(qt, 'nguoiDung.sua', { ma: u.maNguoiDung, thayDoi: { trangThai: 'Khóa' } });
  loi(dv, 'nhiemVu.doc', {}, 'PHIEN_HET_HAN');
});

test('tài khoản Đơn vị phải chọn đơn vị đại diện, cả khi tạo và khi đổi vai trò', () => {
  const { goi, loi, qt, ctx } = dung();
  const bg = { tenDangNhap: 'thieu.dv', hoTen: 'Thiếu', vaiTro: ['DONVI'] };
  assert.match(loi(qt, 'nguoiDung.them', { banGhi: bg }, 'DU_LIEU_KHONG_HOP_LE').thongBao, /đơn vị/i);
  goi(qt, 'nguoiDung.them', { banGhi: Object.assign({}, bg, { vaiTro: ['LANHDAO'] }) });
  const ma = ctx.KhoDuLieu.docBang('DM_NguoiDung').find((u) => u.tenDangNhap === 'thieu.dv').maNguoiDung;
  loi(qt, 'nguoiDung.sua', { ma, thayDoi: { vaiTro: ['DONVI'] } }, 'DU_LIEU_KHONG_HOP_LE');
  goi(qt, 'nguoiDung.sua', { ma, thayDoi: { vaiTro: ['DONVI'], danhSachDonVi: ['DV02'] } });
  loi(qt, 'nguoiDung.sua', { ma, thayDoi: { danhSachDonVi: [] } }, 'DU_LIEU_KHONG_HOP_LE');
  goi(qt, 'nguoiDung.sua', { ma, thayDoi: { ghiChu: 'x' } });
});

test('không có phiên thì chỉ đăng nhập và sức khỏe rút gọn chạy được; sức khỏe không lộ thông tin nội bộ', () => {
  const { ctx, tho } = dung();
  const cong = ['xacThuc.dangNhapGoogle', 'xacThuc.dangNhapMatKhau', 'heThong.sucKhoe'];
  const ds = Object.keys(ctx.PhanQuyen.BANG); assert.ok(ds.length > 50);
  ds.filter((a) => !cong.includes(a)).forEach((a) => assert.equal(tho(null, a, {}).loi.ma, 'PHIEN_HET_HAN', a));
  assert.deepEqual(Object.keys(tho(null, 'heThong.sucKhoe').duLieu).sort(), ['daThietLap', 'gio', 'phienBan']);
});

test('mọi action trong bảng quyền đều có handler, và ngược lại', () => {
  const { ctx, tho } = dung();
  const qt = ctx.KhoDuLieu.docBang('DM_NguoiDung')[0]; assert.ok(qt);
  const co = {}; ['XacThuc', 'DanhMucGas', 'ChiTieuGas', 'NhiemVuGas', 'BaoCaoGas', 'NhacHanGas', 'SoLieuGas', 'MinhChungGas', 'SinhBaoCaoGas', 'TongQuanGas', 'HopChoGas', 'ChuyenDoiGas', 'LichDem'].forEach((m) => Object.keys(ctx[m].HANDLERS).forEach((k) => { co[k] = 1; }));
  assert.deepEqual(Object.keys(co).sort(), Object.keys(ctx.PhanQuyen.BANG).sort());
  assert.equal(tho(null, 'khong.co').loi.ma, 'ACTION_KHONG_TON_TAI');
});
