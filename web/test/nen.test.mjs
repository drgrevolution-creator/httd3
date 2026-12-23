import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moi, dangNhapMatKhau } from './_trinhDuyet.mjs';

test('nền: máy chủ chưa có action mới → báo rõ "máy chủ chưa cập nhật" thay vì tên action khó hiểu', async () => {
  const { page, url, dong } = await moi({ width: 390, height: 800 });
  try {
    await page.route('**/api', async (r) => {
      const yc = JSON.parse(r.request().postData());
      if (yc.action === 'nhiemVu.doc') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, loi: { ma: 'ACTION_KHONG_TON_TAI', thongBao: 'Không có action nhiemVu.doc' } }) });
      return r.fallback();
    });
    await dangNhapMatKhau(page, url); await page.waitForSelector('[data-test="man-hom-nay"], [data-test="man-viec-cua-toi"]');
    await page.goto(url + '/#/nhiem-vu'); await page.waitForSelector('.vung-nhiem-vu .loi');
    const s = await page.textContent('.vung-nhiem-vu .loi');
    assert.match(s, /Máy chủ chưa được cập nhật/); assert.match(s, /Deploy/); assert.match(s, /nhiemVu\.doc/);
  } finally { await dong(); }
});

test('nền: thư viện Excel phục vụ từ chính trang, không gọi CDN ngoài', async () => {
  const { page, url, dong } = await moi({ width: 1280, height: 800 });
  try {
    const ngoai = []; page.on('request', (r) => { if (/cdnjs|jsdelivr|unpkg/.test(r.url())) ngoai.push(r.url()); });
    await dangNhapMatKhau(page, url); await page.waitForSelector('[data-test="dieu-huong"]:not([hidden])');
    assert.equal(await page.evaluate(() => HTTD3.nhapChiTieu.taiSheetJS().then((X) => (X || window.XLSX).version)), '0.18.5');
    assert.deepEqual(ngoai, []);
  } finally { await dong(); }
});

test('nền: nhiệm vụ chờ xác nhận không hiện nút Cập nhật tiến độ và Kết thúc', async () => {
  const { page, url, dong, mc } = await moi({ width: 1280, height: 800 });
  try {
    mc.goiThang('nhiemVu.luu', { banGhi: { tenNhiemVu: 'Việc nháp', linhVucThucHien: 'CCHC', thoiHanThucHien: '2030-01-01', nguon: 'THUONG_XUYEN' } });
    mc.kho.NhiemVu[0].trangThaiXacNhan = 'cho_xac_nhan';
    await dangNhapMatKhau(page, url); await page.waitForSelector('[data-test="dieu-huong"]:not([hidden])');
    await page.goto(url + '/#/nhiem-vu'); await page.click('[data-test="ds-nhiem-vu"] [data-ma]');
    await page.waitForSelector('[data-test="nut-xac-nhan"]');
    assert.equal(await page.locator('[data-test="nut-cap-nhat"], [data-test="nut-ket-thuc"]').count(), 0);
  } finally { await dong(); }
});

test('điện thoại: thanh dưới có tối đa 4 mục và nút Thêm; Thêm mở các mục còn lại; máy tính hiện đủ, không có nút Thêm', async () => {
  const { page, url, dong } = await moi({ width: 360, height: 740 });
  try {
    await dangNhapMatKhau(page, url); await page.waitForSelector('[data-test="dieu-huong"]:not([hidden])');
    assert.equal(await page.locator('.dieu-huong a:visible').count(), 4);
    await page.click('[data-test="nut-muc-khac"]'); await page.waitForSelector('[data-test="menu-them"]');
    await page.click('[data-test="menu-them"] [data-test="them-danh-muc"]');
    await page.waitForSelector('[data-test="man-danh-muc"]');
    assert.equal(await page.isVisible('[data-test="menu-them"]'), false);
    assert.equal(await page.getAttribute('[data-test="nut-muc-khac"]', 'aria-current'), 'page', 'đang ở mục nằm trong Thêm');
    await page.setViewportSize({ width: 1280, height: 800 });
    assert.equal(await page.isVisible('[data-test="nut-muc-khac"]'), false);
    assert.ok(await page.locator('.dieu-huong a:visible').count() >= 8);
  } finally { await dong(); }
});
