import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moi, dangNhapMatKhau } from './_trinhDuyet.mjs';

const ngay = (n) => new Date(Date.now() + 7 * 36e5 + n * 864e5).toISOString().slice(0, 10);
function napSan(mc) {
  const t = (o) => mc.goiThang('nhiemVu.luu', { banGhi: { linhVucThucHien: 'CCHC', nguon: 'THUONG_XUYEN', coQuanChuTri: 'DV01', ...o } }).nhiemVu.maNhiemVu;
  const a = t({ tenNhiemVu: 'Việc trễ', thoiHanThucHien: ngay(-3) }); t({ tenNhiemVu: 'Việc gần', thoiHanThucHien: ngay(2) }); t({ tenNhiemVu: 'Việc xa', thoiHanThucHien: ngay(90) });
  mc.goiThang('dauVao.luu', { banGhi: { maNhiemVu: a, dsDonVi: ['DV01'], noiDung: 'Danh sách tổ công nghệ số', hanCungCap: ngay(1) } });
  mc.kho.DM_NguoiDung.push({ maNguoiDung: 'ND-0002', tenDangNhap: 'vanphong', hoTen: 'Văn phòng', email: 'vp@test', vaiTro: ['DONVI'], danhSachDonVi: ['DV01'], matKhau: 'Abc12345', batBuocDoiMatKhau: false, soLanSai: 0, trangThai: 'Hoạt động', tinhTrang: 'Hoạt động' });
  return a;
}
const so = async (page, t) => (await page.textContent(`[data-test="${t}"] .gia-tri`)).trim();

test('Hôm nay của quản trị: bốn ô có số thật; bấm ô Quá hạn mở danh sách đã lọc; bấm việc gấp mở chi tiết', async () => {
  const { page, url, dong, mc } = await moi({ width: 390, height: 800 });
  try {
    napSan(mc); await dangNhapMatKhau(page, url); await page.waitForSelector('[data-test="viec-gap"]');
    assert.equal(await so(page, 'o-qua-han'), '1'); assert.equal(await so(page, 'o-den-han'), '1'); assert.equal(await so(page, 'o-cho-xac-nhan'), '0'); assert.equal(await so(page, 'o-can-nhac'), '1');
    assert.match(await page.textContent('[data-test="viec-gap"]'), /Việc trễ[\s\S]*Việc gần/); assert.doesNotMatch(await page.textContent('#noi-dung'), /Giai đoạn 1/); await page.waitForSelector('[data-test="the-suc-khoe"] .nhan-trang-thai');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await page.click('[data-test="viec-gap"] [data-ma]'); await page.waitForSelector('[data-test="tam-nhiem-vu"]'); assert.match(await page.textContent('[data-test="tam-nhiem-vu"]'), /Việc trễ/);
    await page.goto(url + '/#/hom-nay'); await page.click('[data-test="o-qua-han"]'); await page.waitForSelector('[data-test="ds-nhiem-vu"] [data-ma]'); assert.equal(await page.locator('[data-test="ds-nhiem-vu"] [data-ma]').count(), 1);
    await page.goto(url + '/#/hom-nay'); await page.click('[data-test="o-den-han"]'); await page.waitForFunction(() => /Việc gần/.test((document.querySelector('[data-test="ds-nhiem-vu"]') || {}).textContent || '')); assert.equal(await page.locator('[data-test="ds-nhiem-vu"] [data-ma]').count(), 1);
  } finally { await dong(); }
});

test('Hôm nay của đơn vị: đầu vào còn nợ, báo cáo kỳ chưa gửi, không có thẻ Hệ thống', async () => {
  const { page, url, dong, mc } = await moi({ width: 390, height: 800 });
  try {
    napSan(mc); await dangNhapMatKhau(page, url, 'vanphong'); await page.waitForSelector('[data-test="dau-vao-con-no"]');
    assert.equal(await so(page, 'o-dau-vao'), '1'); assert.equal(await so(page, 'o-chua-bao-cao'), '3'); assert.match(await page.textContent('[data-test="dau-vao-con-no"]'), /Danh sách tổ công nghệ số/); assert.equal(await page.locator('[data-test="the-suc-khoe"]').count(), 0);
    await page.click('[data-test="o-dau-vao"]'); await page.waitForSelector('[data-test="man-can-nhac"]');
  } finally { await dong(); }
});

test('Dán từ Claude: kiểm tra, xem trước, ghi thành nhiệm vụ chờ xác nhận; JSON sai báo lỗi và không cho ghi', async () => {
  const { page, url, dong, mc } = await moi({ width: 390, height: 800 });
  try {
    await dangNhapMatKhau(page, url); await page.waitForSelector('[data-test="dieu-huong"]:not([hidden])'); await page.goto(url + '/#/nhiem-vu'); await page.click('[data-test="nut-dan-claude"]');
    await page.fill('[data-test="o-hop-dong"]', '{sai'); await page.click('[data-test="nut-kiem-hop-dong"]'); await page.waitForSelector('[data-test="kq-hop-dong"] .loi, [data-test="kq-hop-dong"][data-loi="true"]'); assert.equal(await page.locator('[data-test="nut-ghi-hop-dong"]').count(), 0);
    const hd = { phienBanHopDong: 2, nguon: { soKyHieu: '99/CV-UBND', ngayBanHanh: '2026-12-20', coQuanBanHanh: 'UBND TP', trichYeu: 'Triển khai', capBanHanh: 'Thành phố' }, nhiemVu: [{ tenNhiemVu: 'Tổng hợp số liệu Đề án 06', linhVucThucHien: 'CCHC', thoiHanThucHien: '2030-01-05', coQuanChuTri: 'DV03', nguon: 'KE_HOACH' }] };
    await page.fill('[data-test="o-hop-dong"]', JSON.stringify(hd)); await page.click('[data-test="nut-kiem-hop-dong"]'); await page.waitForSelector('[data-test="nut-ghi-hop-dong"]'); assert.match(await page.textContent('[data-test="kq-hop-dong"]'), /Tổng hợp số liệu Đề án 06/); assert.equal(mc.kho.NhiemVu.length, 0);
    await page.click('[data-test="nut-ghi-hop-dong"]'); await page.waitForSelector('[data-test="ds-nhiem-vu"] [data-ma]'); assert.equal(mc.kho.NhiemVu[0].trangThaiXacNhan, 'cho_xac_nhan');
  } finally { await dong(); }
});
