const test = require('node:test');
const assert = require('node:assert/strict');
const { taiThuan } = require('./_moiTruong');

// Hộp chờ Claude (đợt 2d) — lớp thuần. Dữ liệu tự tạo, số văn bản giả.
const j = (x) => JSON.parse(JSON.stringify(x));
function nguCanh(T, o) {
  const B = T.DuLieuGieo.BANG, S = T.SoDo;
  return Object.assign({
    donVi: B.DM_DonVi, linhVuc: B.DM_LinhVuc, chuongTrinh: B.DM_ChuongTrinh,
    nguoiDung: [{ maNguoiDung: 'ND-0001', email: 'qt@test.local', vaiTro: ['QUANTRI', 'CHUYENVIEN'], linhVucPhuTrach: ['CCHC'], trangThai: 'Hoạt động' }],
    homNay: '2026-12-04',
    tuyChon: { mucDoUuTien: S.cot('NhiemVu', 'mucDoUuTien').tuyChon, loaiSanPham: S.cot('NhiemVu', 'loaiSanPham').tuyChon,
      loaiNguonPhatSinh: S.cot('NhiemVu', 'loaiNguonPhatSinh').tuyChon, nguon: S.cot('NhiemVu', 'nguon').tuyChon,
      capBanHanh: S.cot('DM_VanBan', 'capBanHanh').tuyChon, loaiVanBan: S.cot('DM_VanBan', 'loaiVanBan').tuyChon },
    dsVanBan: [], dsNhiemVu: [], dsChiSo: [], maPhieuDaDung: []
  }, o || {});
}
const NGUON = { soKyHieu: '1234/SNV-CCHC', ngayBanHanh: '2026-12-03', coQuanBanHanh: 'Sở Nội vụ', trichYeu: 'Về việc thử nghiệm hộp chờ', loaiVanBan: 'Công văn', maQLVB: '0000000', linkFile: '' };
const nv = (i, o) => Object.assign({ maNgoai: 'NV-20261203-0' + i, tenNhiemVu: 'Nhiệm vụ thử ' + i, noiDung: 'Nội dung ' + i, nguon: 'THUONG_XUYEN', loaiNguonPhatSinh: 'van_ban',
  linhVucThucHien: 'CCHC', coQuanChuTri: 'PVHXH', coQuanPhoiHop: ['VP'], sanPhamDauRa: 'Báo cáo', loaiSanPham: 'bao_cao', thoiHanThucHien: '2026-12-25',
  mucDoUuTien: 'Thường', maChiSo: [], lienKetNhiemVu: '', yeuCauDauVao: [], ghiChuClaude: 'Căn cứ phân công: thử ' + i }, o || {});
const hopDong = (dsNv, o) => JSON.stringify(Object.assign({ phienBanHopDong: 2, nguoiTao: 'claude', nguon: NGUON, nhiemVu: dsNv }, o || {}));
const phieu = (dsNv, o, ma) => ({ maPhieu: ma || 'CL-20261204-090000-01', nguonPhieu: 'QLVB', hopDongJson: typeof dsNv === 'string' ? dsNv : hopDong(dsNv, o) });
const maLoi = (kq) => kq.loi.map((l) => [l.viTri, l.ma]);

test('hộp chờ: phiếu 3 nhiệm vụ hợp lệ → ghi được, đủ trường Claude; văn bản nguồn mới loại Công văn, ghi chú mã QLVB', () => {
  const T = taiThuan(), H = T.HopChoThuan;
  const yc = [{ maDonVi: 'TTPVHCC', noiDung: 'Số liệu hồ sơ', hanCungCap: '2026-12-20' }];
  const kq = j(H.keHoachPhieu(phieu([nv(1, { yeuCauDauVao: yc }), nv(2, { linhVucThucHien: 'CDS' }), nv(3)]), nguCanh(T)));
  assert.deepEqual(kq.loi, []);
  assert.equal(kq.trangThai, 'CANH_BAO');
  assert.deepEqual(kq.nhac.map((l) => [l.viTri, l.ma]), [[2, 'N5']]);
  assert.equal(kq.them.length, 3);
  const r = kq.them[0];
  assert.deepEqual([r.nhapTu, r.trangThai, r.trangThaiXacNhan, r.maPhieuClaude, r.maLienKet, r.ghiChuClaude, r.coQuanChuTri, r.chuyenVien, r.nguon, r.__viTri],
    ['claude', 'CHO_XAC_NHAN', 'cho_xac_nhan', 'CL-20261204-090000-01', 'NV-20261203-01', 'Căn cứ phân công: thử 1', 'DV03', 'ND-0001', 'THUONG_XUYEN', 1]);
  assert.deepEqual(r.coQuanPhoiHop, ['DV01']);
  assert.equal(kq.vanBan.moi, true);
  assert.equal(kq.vanBan.banGhi.loaiVanBan, 'Công văn'); assert.equal(kq.vanBan.banGhi.ghiChu, 'Mã QLVB: 0000000');
  assert.deepEqual(kq.yeuCau, [{ viTri: 1, maDonVi: 'DV04', noiDung: 'Số liệu hồ sơ', hanCungCap: '2026-12-20' }]);
  const sach = j(H.keHoachPhieu(phieu([nv(1)]), nguCanh(T)));
  assert.equal(sach.trangThai, 'DA_NHAP');
});

test('hộp chờ: đơn vị chủ trì sai → LOI đúng vị trí, có gợi ý; văn bản nguồn thiếu ngày → L9 vị trí 0', () => {
  const T = taiThuan(), H = T.HopChoThuan;
  const kq = j(H.keHoachPhieu(phieu([nv(1), nv(2, { coQuanChuTri: 'Phòng Không Có' })]), nguCanh(T)));
  assert.equal(kq.trangThai, 'LOI');
  assert.deepEqual(maLoi(kq), [[2, 'L3']]);
  assert.match(kq.loi[0].thongBao, /có phải/);
  assert.equal(kq.loi[0].maNgoai, 'NV-20261203-02');
  const vb = j(H.keHoachPhieu(phieu([nv(1)], { nguon: Object.assign({}, NGUON, { ngayBanHanh: '' }) }), nguCanh(T)));
  assert.ok(vb.loi.some((l) => l.viTri === 0 && l.ma === 'L9' && /Văn bản nguồn/.test(l.thongBao)), JSON.stringify(vb.loi));
  const cu = j(H.keHoachPhieu(phieu([nv(1)]), nguCanh(T, { dsVanBan: [{ maVanBan: 'VB-0007', soKyHieu: '1234/SNV-CCHC', ngayBanHanh: '2026-12-03', trichYeu: 'x' }] })));
  assert.equal(cu.vanBan.moi, false); assert.equal(cu.vanBan.maVanBan, 'VB-0007'); assert.equal(cu.them[0].vanBanGiaoNhiemVu, 'VB-0007');
});

test('hộp chờ: lỗi cả phiếu H1 (mã phiếu, nguồn phiếu), H2 (JSON, độ dài, khối mã), H3 (phiên bản), H4 (số nhiệm vụ)', () => {
  const T = taiThuan(), H = T.HopChoThuan, nc = nguCanh(T, { maPhieuDaDung: ['CL-20261204-080000-01'] });
  const ma = (p) => j(H.keHoachPhieu(p, nc)).loi.map((l) => l.ma);
  assert.deepEqual(ma(phieu([nv(1)], null, 'CL-2026-1')), ['H1']);
  assert.deepEqual(ma(phieu([nv(1)], null, 'CL-20261204-080000-01')), ['H1']);
  assert.deepEqual(ma(Object.assign(phieu([nv(1)]), { nguonPhieu: 'KHAC' })), ['H1']);
  assert.deepEqual(ma(phieu('{khong phai json')), ['H2']);
  const dai = j(H.keHoachPhieu(phieu(hopDong([nv(1, { noiDung: 'x'.repeat(50001) })])), nc));
  assert.deepEqual(dai.loi.map((l) => l.ma), ['H2']); assert.match(dai.loi[0].thongBao, /chia thành nhiều phiếu/);
  const khoiMa = j(H.keHoachPhieu(phieu('```json\n' + hopDong([nv(1)]) + '\n```'), nc));
  assert.deepEqual(khoiMa.loi.map((l) => l.ma), ['H2']); assert.match(khoiMa.loi[0].thongBao, /bỏ dấu ```/);
  assert.deepEqual(ma(phieu('﻿  ' + hopDong([nv(1)]) + '\n')), []);
  assert.deepEqual(ma(phieu([nv(1)], { phienBanHopDong: 3 })), ['H3']);
  assert.deepEqual(ma(phieu([])), ['H4']);
  const nhieu = j(H.keHoachPhieu(phieu(Array.from({ length: 51 }, (_, i) => nv(i + 10, { maNgoai: 'X-' + i }))), nc));
  assert.deepEqual(nhieu.loi.map((l) => l.ma), ['H4']); assert.match(nhieu.loi[0].thongBao, /chia thành nhiều phiếu/);
  assert.equal(j(H.keHoachPhieu(phieu('{x'), nc)).trangThai, 'LOI');
});

test('hộp chờ: hợp đồng phiên bản 1 (không nguon, loaiNguonPhatSinh, maNgoai) vẫn nhận; lĩnh vực ghi tên; giá trị chọn chuẩn hóa hoặc L7', () => {
  const T = taiThuan(), H = T.HopChoThuan;
  const v1 = nv(1); delete v1.nguon; delete v1.loaiNguonPhatSinh; delete v1.maNgoai;
  const kq = j(H.keHoachPhieu(phieu([v1, nv(2, { linhVucThucHien: 'Cải cách hành chính', loaiSanPham: 'BAO_CAO', mucDoUuTien: 'cao' })], { phienBanHopDong: 1 }), nguCanh(T)));
  assert.deepEqual(kq.loi, []);
  assert.deepEqual([kq.them[0].nguon, kq.them[0].loaiNguonPhatSinh, kq.them[0].maLienKet], ['THUONG_XUYEN', 'van_ban', '']);
  assert.deepEqual([kq.them[1].linhVucThucHien, kq.them[1].loaiSanPham, kq.them[1].mucDoUuTien], ['CCHC', 'bao_cao', 'Cao']);
  const sai = j(H.keHoachPhieu(phieu([nv(1, { loaiSanPham: 'bao cao' }), nv(2, { loaiNguonPhatSinh: 'email' }), nv(3, { nguon: 'KHAC' })]), nguCanh(T)));
  assert.deepEqual(sai.loi.map((l) => [l.viTri, l.ma, l.khoa]), [[1, 'L7', 'loaiSanPham'], [2, 'L7', 'loaiNguonPhatSinh'], [3, 'L7', 'nguon']]);
});

test('hộp chờ: maNgoai đã có ở nhiệm vụ Claude tạo → N8, bỏ qua; trùng trong phiếu → L11; mã chỉ số lạ → N9; liên kết lạ → L11; yêu cầu đầu vào sai → L13', () => {
  const T = taiThuan(), H = T.HopChoThuan;
  const ds = [{ maNhiemVu: 'NV-2026-0005', maLienKet: 'NV-20261203-01', nhapTu: 'claude' }, { maNhiemVu: 'NV-2026-0006', maLienKet: 'NV-20261203-02', nhapTu: 'excel' }];
  const kq = j(H.keHoachPhieu(phieu([nv(1), nv(2), nv(3)]), nguCanh(T, { dsNhiemVu: ds })));
  assert.deepEqual(kq.loi, []);
  assert.deepEqual(kq.nhac.map((l) => [l.viTri, l.ma]), [[1, 'N8']]);
  assert.deepEqual(kq.boQua, [{ viTri: 1, maNgoai: 'NV-20261203-01', maNhiemVu: 'NV-2026-0005' }]);
  assert.deepEqual(kq.them.map((r) => r.__viTri), [2, 3]);
  const trung = j(H.keHoachPhieu(phieu([nv(1), nv(2, { maNgoai: 'NV-20261203-01' })]), nguCanh(T)));
  assert.deepEqual(maLoi(trung), [[2, 'L11']]);
  const khac = j(H.keHoachPhieu(phieu([nv(1, { maChiSo: ['CS-X'], lienKetNhiemVu: '' }), nv(2, { lienKetNhiemVu: 'NV-2026-9999' })]), nguCanh(T)));
  assert.deepEqual(maLoi(khac), [[2, 'L11']]);
  assert.deepEqual(khac.nhac.map((l) => [l.viTri, l.ma]), [[1, 'N9']]);
  assert.deepEqual(khac.them[0].maChiSo, []);
  const yc = j(H.keHoachPhieu(phieu([nv(1, { yeuCauDauVao: [{ maDonVi: 'Phòng Lạ', noiDung: 'x' }, { maDonVi: 'VP', noiDung: '' }, { maDonVi: 'VP', noiDung: 'y', hanCungCap: '31/02/2026' }] })]), nguCanh(T)));
  assert.deepEqual(maLoi(yc), [[1, 'L13'], [1, 'L13'], [1, 'L13']]);
});

test('hộp chờ: tên bắt đầu bằng "- " giữ nguyên (chặn công thức là việc của lớp ghi)', () => {
  const T = taiThuan(), H = T.HopChoThuan;
  assert.equal(j(H.keHoachPhieu(phieu([nv(1, { tenNhiemVu: '- Báo cáo kết quả' })]), nguCanh(T))).them[0].tenNhiemVu, '- Báo cáo kết quả');
});

test('hộp chờ: ketQuaDong dựng 4 ô kết quả (JSON); dongDanhMuc đủ đơn vị, lĩnh vực, giá trị chọn, chương trình', () => {
  const T = taiThuan(), H = T.HopChoThuan;
  assert.deepEqual([...H.COT_HOP_CHO], ['maPhieu', 'thoiDiemGhi', 'nguonPhieu', 'hopDongJson', 'trangThai', 'thoiDiemXuLy', 'maDaCap', 'loiCanhBao']);
  assert.deepEqual([...H.COT_DANH_MUC], ['loai', 'ma', 'ten', 'tenDayDu', 'nhom', 'dangHoatDong', 'capNhatLuc']);
  const ds = [{ maNhiemVu: 'NV-2026-0005', maLienKet: 'NV-20261203-01', nhapTu: 'claude' }];
  const kq = H.keHoachPhieu(phieu([nv(1), nv(2, { linhVucThucHien: 'CDS' })]), nguCanh(T, { dsNhiemVu: ds }));
  const o = H.ketQuaDong(kq, ['NV-2026-0010'], '2026-12-04T09:05:30+07:00');
  assert.equal(o[0], 'CANH_BAO'); assert.equal(o[1], '2026-12-04 09:05');
  assert.deepEqual(JSON.parse(o[2]), [{ viTri: 1, maNgoai: 'NV-20261203-01', maNhiemVu: 'NV-2026-0005', daCo: true }, { viTri: 2, maNgoai: 'NV-20261203-02', maNhiemVu: 'NV-2026-0010' }]);
  assert.deepEqual(JSON.parse(o[3]).map((l) => [l.viTri, l.ma]), [[1, 'N8'], [2, 'N5']]);
  const dm = H.dongDanhMuc({ donVi: T.DuLieuGieo.BANG.DM_DonVi, linhVuc: T.DuLieuGieo.BANG.DM_LinhVuc, chuongTrinh: T.DuLieuGieo.BANG.DM_ChuongTrinh,
    tuyChon: nguCanh(T).tuyChon }, '2026-12-04T09:05:30+07:00');
  const dem = (l) => dm.filter((d) => d[0] === l).length;
  assert.deepEqual([dem('DON_VI'), dem('LINH_VUC'), dem('MUC_DO_UU_TIEN'), dem('CHUONG_TRINH'), dem('LOAI_SAN_PHAM'), dem('LOAI_NGUON_PHAT_SINH')], [36, 11, 3, 4, 8, 4]);
  const dv03 = dm.find((d) => d[0] === 'DON_VI' && d[1] === 'DV03');
  assert.deepEqual(dv03.slice(0, 5), ['DON_VI', 'DV03', 'PVHXH', 'Phòng Văn hóa - Xã hội', 'DV']);
  assert.equal(dv03[6], '2026-12-04 09:05');
  assert.ok(dm.every((d) => d.length === 7));
});

// ---------- Soát cuối 2d ----------
test('soát C1: mã phiếu quá 30 ký tự → H1; mã đã dùng → chỉ H1, không kiểm lại hợp đồng; kết quả lỗi dài được cắt dưới 45.000 ký tự', () => {
  const T = taiThuan(), H = T.HopChoThuan, nc = nguCanh(T, { maPhieuDaDung: ['CL-20261204-080000-01'] });
  deqMa(H.keHoachPhieu(phieu([nv(1)], null, 'CL-20261204-090000-abcdefghijkl'), nc), ['H1']);
  deqMa(H.keHoachPhieu(phieu('{khong phai json', null, 'CL-20261204-080000-01'), nc), ['H1']);
  const loi = Array.from({ length: 400 }, (_, i) => ({ viTri: 1 + (i % 50), maNgoai: 'NV-1', ma: 'L4', khoa: 'coQuanPhoiHop', thongBao: 'x'.repeat(200) }));
  const o = H.ketQuaDong({ trangThai: 'LOI', loi, nhac: [], them: [], boQua: [] }, [], '2026-12-04T09:00:00+07:00');
  assert.ok(o[3].length <= 45000, String(o[3].length));
  const ds = JSON.parse(o[3]);
  assert.match(ds[ds.length - 1].thongBao, /và \d+ lỗi\/nhắc khác/);
  assert.ok(ds.length > 100);
});
function deqMa(kq, ma) { assert.deepEqual(j(kq).loi.map((l) => l.ma), ma); }

test('soát I2: maNgoai trùng nhiệm vụ Claude tạo nhưng đã Bỏ → tạo lại, không N8', () => {
  const T = taiThuan(), H = T.HopChoThuan;
  const ds = [{ maNhiemVu: 'NV-2026-0005', maLienKet: 'NV-20261203-01', nhapTu: 'claude', trangThaiXacNhan: 'bo', trangThai: 'HUY' }];
  const kq = j(H.keHoachPhieu(phieu([nv(1)]), nguCanh(T, { dsNhiemVu: ds })));
  assert.deepEqual(kq.nhac.filter((l) => l.ma === 'N8'), []);
  assert.deepEqual(kq.boQua, []); assert.equal(kq.them.length, 1);
});

test('soát (việc không có văn bản): phiếu không có văn bản nguồn vẫn nhận việc phát sinh; nhiệm vụ kế hoạch thì L9', () => {
  const T = taiThuan(), H = T.HopChoThuan;
  const khongVb = (ds, nguon) => JSON.stringify(Object.assign({ phienBanHopDong: 2, nguoiTao: 'claude', nhiemVu: ds }, nguon === undefined ? {} : { nguon }));
  const kq = j(H.keHoachPhieu(phieu(khongVb([nv(1, { loaiNguonPhatSinh: 'hop' })])), nguCanh(T)));
  assert.deepEqual(kq.loi, []);
  assert.equal(kq.vanBan.khongCo, true); assert.equal(kq.them[0].vanBanGiaoNhiemVu, '');
  assert.deepEqual(j(H.keHoachPhieu(phieu(khongVb([nv(1)], {})), nguCanh(T))).loi, []);
  assert.ok(j(H.keHoachPhieu(phieu(khongVb([nv(1, { nguon: 'KE_HOACH' })])), nguCanh(T))).loi.some((l) => l.viTri === 1 && l.ma === 'L9'));
  assert.ok(j(H.keHoachPhieu(phieu(khongVb([nv(1)], { soKyHieu: '1/CV' })), nguCanh(T))).loi.some((l) => l.viTri === 0 && l.ma === 'L9'));
});
