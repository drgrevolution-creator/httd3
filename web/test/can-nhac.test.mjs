// Màn Cần nhắc, yêu cầu đầu vào trên chi tiết nhiệm vụ, ô Cần nhắc ở Việc của tôi (đợt 2c).
import test from 'node:test';
import assert from 'node:assert/strict';
import { moi, dangNhapMatKhau } from './_trinhDuyet.mjs';

const ngay = (n) => new Date(Date.now() + 7 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
async function san(vp) {
  const c = await moi(vp);
  c.mc.kho.DM_NguoiDung.push({ maNguoiDung: 'ND-0002', tenDangNhap: 'pkt', hoTen: 'Phòng KT', email: '', vaiTro: ['DONVI'], danhSachDonVi: ['DV02'], matKhau: 'Abc12345', batBuocDoiMatKhau: false, soLanSai: 0, trangThai: 'Hoạt động' });
  c.a = c.mc.goiThang('nhiemVu.luu', { banGhi: { tenNhiemVu: 'Báo cáo chuyển đổi số quý', linhVucThucHien: 'CDS', nguon: 'THUONG_XUYEN', coQuanChuTri: 'DV03', thoiHanThucHien: ngay(9) } }).nhiemVu.maNhiemVu;
  return c;
}

test('cần nhắc: thêm yêu cầu cho hai đơn vị, sao chép tin nhắn, đánh dấu đã nhắc, đã nhận, chưa đạt', async () => {
  const { page, url, dong, mc, a } = await san({ width: 1280, height: 860 });
  try {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await dangNhapMatKhau(page, url); await page.waitForSelector('[data-test="dieu-huong"]:not([hidden])');
    await page.click('[data-test="menu-can-nhac"]'); await page.waitForSelector('[data-test="man-can-nhac"]');
    await page.waitForSelector('text=Không có đầu vào nào cần nhắc');
    await page.click('[data-test="nut-them-dau-vao"]'); await page.waitForSelector('[data-test="bieu-mau-dau-vao"]');
    await page.click('[data-test="nut-luu-dau-vao"]');
    assert.ok(await page.isVisible('.truong[data-khoa="noiDung"].co-loi'));
    await page.selectOption('[data-test="dv-nhiem-vu"]', a);
    await page.check('[data-test="dv-don-vi"] input[value="DV01"]'); await page.check('[data-test="dv-don-vi"] input[value="DV02"]');
    await page.fill('[data-test="dv-noi-dung"]', 'Số liệu dịch vụ công trực tuyến'); await page.fill('[data-test="dv-han"]', ngay(2));
    await page.click('[data-test="nut-luu-dau-vao"]');
    await page.waitForSelector('[data-test="the-can-nhac"][data-ma="DV02"]'); assert.equal(await page.locator('[data-test="the-can-nhac"]').count(), 2);
    await page.click('[data-test="the-can-nhac"][data-ma="DV02"] [data-test="nut-sao-chep"]');
    await page.waitForFunction(() => navigator.clipboard.readText().then((t) => /Kính gửi Phòng Kinh tế/.test(t)));
    await page.click('[data-test="the-can-nhac"][data-ma="DV02"] [data-test="nut-da-nhac"]');
    await page.waitForSelector('[data-test="the-can-nhac"][data-ma="DV02"] >> text=đã nhắc 1 lần');
    await page.click('[data-test="the-can-nhac"][data-ma="DV02"] [data-test="nut-chua-dat"]');
    await page.fill('[data-test="o-ly-do"]', 'Thiếu số liệu tháng 11'); await page.click('[data-test="nut-xac-nhan-ly-do"]');
    await page.waitForSelector('[data-test="the-can-nhac"][data-ma="DV02"] >> text=Thiếu số liệu tháng 11');
    await page.click('[data-test="the-can-nhac"][data-ma="DV02"] [data-test="nut-da-nhan"]');
    await page.waitForFunction(() => !document.querySelector('[data-test="the-can-nhac"][data-ma="DV02"]'));
    assert.equal(mc.kho.YeuCauDauVao.find((y) => y.maDonVi === 'DV02').trangThai, 'DA_NHAN');
  } finally { await dong(); }
});

test('chi tiết nhiệm vụ: thấy đầu vào của nhiệm vụ và thêm ngay tại đó; ô Cần nhắc ở Việc của tôi mở màn Cần nhắc', async () => {
  const { page, url, dong, mc, a } = await san({ width: 360, height: 740 });
  try {
    mc.kho.NhiemVu[0].chuyenVien = mc.kho.DM_NguoiDung[0].maNguoiDung;
    mc.goiThang('dauVao.luu', { banGhi: { maNhiemVu: a, dsDonVi: ['DV01'], noiDung: 'Danh sách tổ công nghệ số', hanCungCap: ngay(-2) } });
    await dangNhapMatKhau(page, url); await page.waitForSelector('[data-test="dieu-huong"]:not([hidden])');
    await page.goto(url + '/#/viec-cua-toi'); await page.waitForSelector('[data-test="o-can-nhac"]');
    assert.match(await page.textContent('[data-test="o-can-nhac"]'), /^1/);
    await page.click('[data-test="ds-viec"] .dong-nv'); await page.waitForSelector('[data-test="dau-vao-nv"] >> text=Danh sách tổ công nghệ số');
    await page.click('[data-test="dau-vao-nv"] [data-test="nut-them-dau-vao"]'); await page.waitForSelector('[data-test="bieu-mau-dau-vao"]');
    assert.equal(await page.inputValue('[data-test="dv-nhiem-vu"]'), a, 'chọn sẵn nhiệm vụ đang xem');
    await page.goto(url + '/#/viec-cua-toi'); await page.click('[data-test="o-can-nhac"]'); await page.waitForSelector('[data-test="the-can-nhac"]');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'không cuộn ngang');
  } finally { await dong(); }
});

test('đơn vị: chỉ thấy đầu vào mình còn nợ, không có nút sửa, không thấy đơn vị khác', async () => {
  const { page, url, dong, mc, a } = await san({ width: 360, height: 740 });
  try {
    mc.goiThang('dauVao.luu', { banGhi: { maNhiemVu: a, dsDonVi: ['DV01', 'DV02'], noiDung: 'Số hộ kinh doanh có QR', hanCungCap: ngay(1) } });
    await dangNhapMatKhau(page, url, 'pkt'); await page.waitForSelector('[data-test="dieu-huong"]:not([hidden])');
    await page.goto(url + '/#/can-nhac'); await page.waitForSelector('[data-test="man-can-nhac"] h1');
    await page.waitForSelector('[data-test="muc-dau-vao"]');
    assert.equal(await page.locator('[data-test="muc-dau-vao"]').count(), 1);
    assert.equal(await page.locator('[data-test="nut-them-dau-vao"], [data-test="nut-da-nhan"], [data-test="nut-sao-chep"]').count(), 0);
  } finally { await dong(); }
});
