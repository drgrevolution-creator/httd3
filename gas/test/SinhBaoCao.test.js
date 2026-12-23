// Sinh báo cáo tuần, tháng, quý, chuyên đề; lưu; phạm vi theo vai (giai đoạn 4).
const test = require('node:test');
const assert = require('node:assert/strict');
const { taiThuan, taiTatCa } = require('./_moiTruong');
const T = taiThuan(), S = T.SinhBaoCaoThuan;
const j = (x) => JSON.parse(JSON.stringify(x));
const loi = (ma) => (e) => e.ma === ma;
const DV = T.DuLieuGieo.BANG.DM_DonVi, TT = T.DuLieuGieo.BANG.DM_TrangThai, KY = T.DuLieuGieo.BANG.DM_KyBaoCao;
const nv = (o) => ({ maNhiemVu: 'NV-1', tenNhiemVu: 'Báo cáo CĐS', trangThai: 'DANG_THUC_HIEN', trangThaiXacNhan: 'da_xac_nhan', coQuanChuTri: 'DV03', nguon: 'KE_HOACH', ...o });
const dl = (o) => ({ nhiemVu: [], baoCao: [], dsKy: KY, donVi: DV, trangThai: TT, vanBan: [{ maVanBan: 'VB-1', soKyHieu: '12/KH-UBND', trichYeu: 'Chuyển đổi số năm 2026' }], chiTieu: [], ...o });
const TUAN = { loai: 'TUAN', tuNgay: '2026-12-19', denNgay: '2026-12-25' };

test('tuần tính từ thứ Bảy đến thứ Sáu', () => {
  assert.deepEqual(j(S.khoangTuan('2026-12-23', 6)), { tuNgay: '2026-12-19', denNgay: '2026-12-25' });
  assert.deepEqual(j(S.khoangTuan('2026-12-19', 6)), { tuNgay: '2026-12-19', denNgay: '2026-12-25' }); assert.deepEqual(j(S.khoangTuan('2026-12-25', 6)), { tuNgay: '2026-12-19', denNgay: '2026-12-25' });
  assert.deepEqual(j(S.khoangTuan('2026-12-23', 1)), { tuNgay: '2026-12-21', denNgay: '2026-12-27' });
});

test('báo cáo tuần: hoàn thành gom theo loại sản phẩm, tồn đọng, kỳ tới, khó khăn; không lẫn việc chờ xác nhận, đã bỏ', () => {
  const ds = [nv({ maNhiemVu: 'A', tenNhiemVu: 'Công văn triển khai Đề án 06', trangThai: 'HOAN_THANH', hoanThanhLuc: '2026-12-21T09:00:00+07:00', loaiSanPham: 'cong_van', ketQua: 'Đã trình ký', ketQuaVanBan: { so: '45/UBND', ngay: '2026-12-21' } }),
    nv({ maNhiemVu: 'B', tenNhiemVu: 'Báo cáo tháng', trangThai: 'HOAN_THANH', hoanThanhLuc: '2026-12-22T09:00:00+07:00', loaiSanPham: 'bao_cao' }), nv({ maNhiemVu: 'C', tenNhiemVu: 'Xong tuần trước', trangThai: 'HOAN_THANH', hoanThanhLuc: '2026-12-10T09:00:00+07:00' }),
    nv({ maNhiemVu: 'D', tenNhiemVu: 'Việc trễ', thoiHanThucHien: '2026-12-20', vuongMac: 'Chưa có số liệu của Trạm Y tế' }), nv({ maNhiemVu: 'E', tenNhiemVu: 'Việc tuần tới', thoiHanThucHien: '2026-12-30' }), nv({ maNhiemVu: 'F', tenNhiemVu: 'Còn xa', thoiHanThucHien: '2027-03-30' }),
    nv({ maNhiemVu: 'G', tenNhiemVu: 'Nháp Claude', thoiHanThucHien: '2026-12-20', trangThaiXacNhan: 'cho_xac_nhan' }), nv({ maNhiemVu: 'H', tenNhiemVu: 'Đã bỏ', trangThai: 'HUY', trangThaiXacNhan: 'bo' })];
  const r = S.sinh(TUAN, dl({ nhiemVu: ds })), n = r.noiDung;
  assert.match(r.tieuDe, /tuần.*19\/12\/2026.*25\/12\/2026/i); assert.match(n, /hoàn thành 2 nhiệm vụ/); assert.match(n, /## Báo cáo[\s\S]*Báo cáo tháng/); assert.match(n, /Công văn triển khai Đề án 06.*45\/UBND/);
  const phan = (a, b) => n.slice(n.indexOf(a), b ? n.indexOf(b) : undefined);
  assert.match(phan('# II.', '# III.'), /Việc trễ.*20\/12\/2026/); assert.match(phan('# III.', '# IV.'), /Việc tuần tới/); assert.doesNotMatch(phan('# III.', '# IV.'), /Còn xa/); assert.match(phan('# IV.'), /Trạm Y tế/);
  for (const x of ['Xong tuần trước', 'Nháp Claude', 'Đã bỏ']) assert.ok(!n.includes(x), x);
});

test('báo cáo tuần: định kỳ đã báo cáo kỳ trong tuần thì tính là đã làm, không nằm ở tồn đọng', () => {
  const ds = [nv({ chuKyHan: 'Quý', tenNhiemVu: 'Báo cáo CCHC quý' })], bc = [{ maBanGhi: 'BC-1', ma: 'NV-1', donVi: 'DV03', kyBaoCao: 'Q4-2026', trangThai: 'HOAN_THANH', phanTram: 100, ketQua: 'Đã gửi Sở', trangThaiDuyet: 'DA_DUYET', thoiDiem: '2026-12-22T10:00:00+07:00' }];
  const n = S.sinh(TUAN, dl({ nhiemVu: ds, baoCao: bc })).noiDung; assert.match(n.slice(0, n.indexOf('# II.')), /Báo cáo CCHC quý.*Đã gửi Sở/s); assert.doesNotMatch(n.slice(n.indexOf('# II.')), /Báo cáo CCHC quý/);
});

test('không có gì thì ghi câu rõ ràng, chỗ thiếu dùng [Điền: …]', () => {
  const n = S.sinh(TUAN, dl()).noiDung; assert.doesNotMatch(n, /undefined|null|NaN/); assert.match(n, /Không có nhiệm vụ/); assert.match(n, /\[Điền: /);
});

test('báo cáo quý: số chung, bảng nhiệm vụ theo văn bản giao lấy từ báo cáo kỳ, bảng chỉ tiêu; ô bảng không vỡ vì dấu | hoặc xuống dòng', () => {
  const ds = [nv({ vanBanGiaoNhiemVu: 'VB-1', tenNhiemVu: 'Số hóa | hồ sơ', thoiHanThucHien: '2026-12-31', phanTram: 20 }), nv({ maNhiemVu: 'NV-2', tenNhiemVu: 'Việc phát sinh', nguon: 'THUONG_XUYEN', thoiHanThucHien: '2026-11-01' })];
  const bc = [{ maBanGhi: 'BC-1', ma: 'NV-1', donVi: 'DV03', kyBaoCao: 'Q4-2026', trangThai: 'DANG_THUC_HIEN', phanTram: 60, ketQua: 'Dòng 1\nDòng 2', trangThaiDuyet: 'DA_DUYET', thoiDiem: '2026-12-22T10:00:00+07:00' }];
  const r = S.sinh({ loai: 'QUY', tuNgay: '2026-10-01', denNgay: '2026-12-31', tenKy: 'Quý IV/2026' }, dl({ nhiemVu: ds, baoCao: bc, chiTieu: [{ maChiTieu: 'CT-A', tenChiTieu: 'Tỷ lệ', donViTinh: '%', giaTri: 75, nguong: { so: 80, nam: 2027 }, danhGia: { nhan: 'Gần đạt', tyLeDat: 93.7 }, thuThap: 'Đủ' }] })), n = r.noiDung;
  assert.match(r.tieuDe, /quý IV\/2026/i); assert.match(n, /12\/KH-UBND/); assert.match(n, /\| 1 \| Số hóa \/ hồ sơ \|.*31\/12\/2026.*60%.*Dòng 1; Dòng 2/); assert.match(n, /\| Tỷ lệ \| % \| 75 \| 80 \(năm 2027\) \| Gần đạt/); assert.match(n, /quá hạn 1/i);
  const bang = n.split('\n').filter((d) => d.startsWith('|')); for (const d of bang) assert.ok([6, 7].includes(d.split('|').length - 2), d);
});

test('chuyên đề: khung lấy từ phạm vi nội dung của loại báo cáo, tiêu đề tự đặt', () => {
  const r = S.sinh({ loai: 'CHUYEN_DE', tuNgay: '2026-01-01', denNgay: '2026-12-31', tieuDe: 'Kết quả triển khai Đề án 06', khung: 'Công tác chỉ đạo\nKết quả triển khai' }, dl());
  assert.equal(r.tieuDe, 'Kết quả triển khai Đề án 06'); assert.match(r.noiDung, /# I\. CÔNG TÁC CHỈ ĐẠO/); assert.match(r.noiDung, /# II\. KẾT QUẢ TRIỂN KHAI/);
});

const QT = { maNguoiDung: 'ND-0001', email: 'qt@gmail.com', vaiTro: ['QUANTRI'], danhSachDonVi: ['DV03'] };
const DV1 = { maNguoiDung: 'ND-DV1', email: 'dv1@x', vaiTro: ['DONVI'], danhSachDonVi: ['DV01'] };
function moi() {
  const ctx = taiTatCa(); ctx.PropertiesService.getScriptProperties().setProperty('GOOGLE_CLIENT_ID', 'CID'); ctx.ThietLap.thietLapLanDau({ emailQuanTri: 'qt@gmail.com' });
  const K = ctx.KhoDuLieu, them = (o) => K.themDong('NhiemVu', { nguon: 'KE_HOACH', trangThai: 'DANG_THUC_HIEN', trangThaiXacNhan: 'da_xac_nhan', ...o }, QT).maNhiemVu;
  them({ tenNhiemVu: 'Việc của Văn phòng', linhVucThucHien: 'CCHC', coQuanChuTri: 'DV01', thoiHanThucHien: '2026-01-05' }); them({ tenNhiemVu: 'Việc của Phòng', linhVucThucHien: 'CDS', coQuanChuTri: 'DV03', thoiHanThucHien: '2026-01-05' });
  const cv = K.themDong('DM_NguoiDung', { tenDangNhap: 'cv', hoTen: 'CV', vaiTro: ['CHUYENVIEN'], linhVucPhuTrach: ['CDS'], trangThai: 'Hoạt động' }, QT).maNguoiDung;
  const goi = (a, d, p) => j(ctx.SinhBaoCaoGas.HANDLERS['sinhBaoCao.' + a](d || {}, p || QT));
  return { ctx, K, goi, CV: { maNguoiDung: cv, email: 'cv@x', vaiTro: ['CHUYENVIEN'], danhSachDonVi: [] } };
}
const THANG = { loai: 'TUY_CHON', tuNgay: '2026-01-01', denNgay: '2026-01-31' };

test('phạm vi: quản trị toàn xã, chuyên viên theo lĩnh vực, đơn vị phần của mình; ngày sai bị chặn', () => {
  const { goi, CV } = moi();
  const a = goi('sinh', THANG).noiDung; assert.match(a, /Việc của Văn phòng/); assert.match(a, /Việc của Phòng/);
  const b = goi('sinh', THANG, CV).noiDung; assert.doesNotMatch(b, /Việc của Văn phòng/); assert.match(b, /Việc của Phòng/);
  const c = goi('sinh', THANG, DV1).noiDung; assert.match(c, /Việc của Văn phòng/); assert.doesNotMatch(c, /Việc của Phòng/);
  assert.doesNotMatch(goi('sinh', { ...THANG, linhVuc: ['CCHC'] }).noiDung, /Việc của Phòng/);
  assert.throws(() => goi('sinh', { ...THANG, denNgay: '2025-01-01' }), loi('DU_LIEU_KHONG_HOP_LE')); assert.throws(() => goi('sinh', { loai: 'LA' }), loi('DU_LIEU_KHONG_HOP_LE'));
});

test('lưu, mở, sửa, xóa; danh sách không kèm nội dung; đơn vị chỉ thấy báo cáo mình lập; quá dài thì báo rõ', () => {
  const { goi, K } = moi(), r = goi('sinh', THANG), g = { ...THANG, phamVi: r.phamVi, tieuDe: r.tieuDe, noiDung: r.noiDung };
  const ma = goi('luu', { banGhi: g }).maBaoCao; const d = goi('doc'); assert.equal(d.daSinh.length, 1); assert.equal(d.daSinh[0].tieuDe, r.tieuDe); assert.equal(d.daSinh[0].noiDung, undefined);
  assert.deepEqual([goi('mo', { maBaoCao: ma }).tieuDe, goi('mo', { maBaoCao: ma }).noiDung], [r.tieuDe, r.noiDung]);
  goi('luu', { maBaoCao: ma, banGhi: { ...g, tieuDe: 'Tên mới', noiDung: '# I. A\n=1+1' } }); assert.equal(goi('mo', { maBaoCao: ma }).tieuDe, 'Tên mới'); assert.equal(goi('mo', { maBaoCao: ma }).noiDung, '# I. A\n=1+1');
  assert.equal(goi('doc', {}, DV1).daSinh.length, 0); assert.throws(() => goi('mo', { maBaoCao: ma }, DV1), loi('KHONG_CO_QUYEN'));
  assert.throws(() => goi('luu', { banGhi: { ...g, noiDung: 'x'.repeat(50001) } }), (e) => /quá dài/.test(e.thongBao)); assert.throws(() => goi('luu', { banGhi: { ...g, tieuDe: '' } }), loi('DU_LIEU_KHONG_HOP_LE'));
  assert.throws(() => goi('xoa', { maBaoCao: ma }, DV1), loi('KHONG_CO_QUYEN')); goi('xoa', { maBaoCao: ma }); assert.equal(K.docBang('BaoCaoDaSinh').length, 0);
  assert.match(d.theThuc.coQuanTren, /ỦY BAN NHÂN DÂN/); assert.equal(d.theThuc.diaDanh, 'Phước Hải');
});
