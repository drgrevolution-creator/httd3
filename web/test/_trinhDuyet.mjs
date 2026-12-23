// Tiện ích chung cho test giao diện: mở trình duyệt, máy chủ giả, đăng nhập nhanh.
import { createRequire } from 'node:module';
import { khoiDong } from './may-chu-gia.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

export async function moi(viewport = { width: 360, height: 740 }) {
  const mc = await khoiDong();
  const browser = await chromium.launch({ env: { ...process.env, LC_ALL: 'C.UTF-8' } });   // tên file tải về có dấu tiếng Việt
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  page.setDefaultTimeout(Number(process.env.HTTD3_CHO_MS) || 8000);
  await page.route(/accounts\.google\.com|fonts\.g(oogleapis|static)\.com/, (r) => r.abort());
  await page.route(/cdnjs\.cloudflare\.com|jsdelivr\.net|unpkg\.com/, (r) => r.abort());   // trang không được phụ thuộc CDN ngoài
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));
  const dong = async () => { await browser.close(); await mc.dung(); };
  return { mc, browser, page, dong, url: mc.url };
}

export async function dangNhapMatKhau(page, url, ten = 'quantri', mk = 'Abc12345') {
  await page.goto(url + '/#/hom-nay');
  await page.fill('[data-test="ten-dang-nhap"]', ten);
  await page.fill('[data-test="mat-khau"]', mk);
  await page.click('[data-test="nut-dang-nhap"]');
}
