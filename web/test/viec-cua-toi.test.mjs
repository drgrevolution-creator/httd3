import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moi, dangNhapMatKhau } from './_trinhDuyet.mjs';

// Hôm nay của trang: 29/12/2026. Người đăng nhập "quantri" phụ trách lĩnh vực CCHC (tự gán khi nhập).
const VB = { soKyHieu: '09/KH-UBND', ngayBanHanh: '10/01/2026', trichYeu: 'Kế hoạch CCHC năm 2026' };
const DONG = [
  { sttTrongVanBan: '1', tenNhiemVu: 'Việc đã quá hạn', linhVucThucHien: 'CCHC', coQuanChuTri: 'VP', coQuanPhoiHop: 'PKT', sanPhamDauRa: 'BC', thoiHanThucHien: '2026-12-20' },
  { sttTrongVanBan: '2', tenNhiemVu: 'Báo cáo quý', linhVucThucHien: 'CCHC', coQuanChuTri: 'VP', coQuanPhoiHop: 'PKT', sanPhamDauRa: 'BC', thoiHanThucHien: '2030-12-31', chuKyHan: 'Quý' },
  { sttTrongVanBan: '3', tenNhiemVu: 'Việc sắp đến hạn', linhVucThucHien: 'CCHC', coQuanChuTri: 'VP', coQuanPhoiHop: 'PKT', sanPhamDauRa: 'BC', thoiHanThucHien: '2026-12-30' },
  { sttTrongVanBan: '4', tenNhiemVu: 'Việc còn xa', linhVucThucHien: 'CCHC', coQuanChuTri: 'VP', coQuanPhoiHop: 'PKT', sanPhamDauRa: 'BC', thoiHanThucHien: '2027-03-01' },
  { sttTrongVanBan: '5', tenNhiemVu: 'Việc của người khác', linhVucThucHien: 'CDS', coQuanChuTri: 'TTPVHCC', coQuanPhoiHop: 'VP', sanPhamDauRa: 'BC', thoiHanThucHien: '2026-12-20' }
];
const giaTri = (page, t) => page.textContent(`[data-test="${t}"] .gia-tri`);

test('Việc của tôi: đếm quá hạn, đến hạn 3 ngày; bấm ô lọc danh sách', async () => {
  const { page, url, dong, mc } = await moi({ width: 390, height: 800 });
  try {
    assert.equal(mc.goiThang('nhiemVu.nhap', { vanBan: VB, dong: DONG, cheDo: 'ghi' }).soThem, 5);
    await page.clock.setFixedTime(new Date('2026-12-29T08:00:00+07:00'));
    await dangNhapMatKhau(page, url); await page.waitForSelector('[data-test="man-hom-nay"], [data-test="man-viec-cua-toi"]');
    await page.goto(url + '/#/viec-cua-toi'); await page.waitForSelector('[data-test="ds-viec"] [data-ma]');
    assert.equal((await giaTri(page, 'o-qua-han')).trim(), '1');
    assert.equal((await giaTri(page, 'o-den-han')).trim(), '2');
    assert.equal(await page.locator('[data-test="ds-viec"] [data-ma]').count(), 4, 'chỉ việc của mình, chưa kết thúc');
    await page.click('[data-test="o-qua-han"]');
    assert.equal(await page.locator('[data-test="ds-viec"] [data-ma]').count(), 1);
    assert.match(await page.textContent('[data-test="ds-viec"]'), /Việc đã quá hạn/);
    assert.equal((await page.textContent('[data-test="o-cho-xac-nhan"] .gia-tri')).trim(), '0', 'đợt 2d: ô Chờ xác nhận có số');
    assert.equal((await page.textContent('[data-test="o-can-nhac"] .gia-tri')).trim(), '0', 'đợt 2c: ô Cần nhắc có số');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    // Bấm một việc → mở chi tiết nhiệm vụ.
    await page.click('[data-test="ds-viec"] [data-ma]');
    await page.waitForSelector('[data-test="tam-nhiem-vu"]');
    assert.match(await page.textContent('[data-test="tam-nhiem-vu"]'), /Việc đã quá hạn/);
  } finally { await dong(); }
});

test('đăng nhập tài khoản chuyên viên (không có đường dẫn màn) → vào thẳng Việc của tôi', async () => {
  const { page, url, dong, mc } = await moi({ width: 1280, height: 800 });
  try {
    mc.kho.DM_NguoiDung.push({ maNguoiDung: 'ND-0002', tenDangNhap: 'cvcds', hoTen: 'Chuyên viên CĐS', email: '', vaiTro: ['CHUYENVIEN'], danhSachDonVi: [], linhVucPhuTrach: ['CDS'], matKhau: 'Abc12345', batBuocDoiMatKhau: false, soLanSai: 0, khoaDen: '', trangThai: 'Hoạt động', tinhTrang: 'Hoạt động' });
    await page.goto(url + '/'); await page.waitForSelector('[data-test="nut-dang-nhap"]');
    await page.fill('[data-test="ten-dang-nhap"]', 'cvcds'); await page.fill('[data-test="mat-khau"]', 'Abc12345');
    await page.click('[data-test="nut-dang-nhap"]');
    await page.waitForSelector('[data-test="man-viec-cua-toi"]');
    assert.equal(await page.evaluate(() => location.hash), '#/viec-cua-toi');
    assert.equal(await page.isVisible('[data-test="menu-viec-cua-toi"]'), true);
  } finally { await dong(); }
});
