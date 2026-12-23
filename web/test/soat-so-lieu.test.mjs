// Lỗi giao diện do lần soát độc lập 12/2026 tìm ra, phần số liệu kỳ và nội dung chưa gửi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { san, napSoLieu, theSL, theBC, dien, ngay, KY, DAI } from './_sanSoat.mjs';
const require = createRequire(import.meta.url), XLSX = require('../js/lib/xlsx.full.min.js');

test('một con số: hiện "Hệ thống hiểu là" ngay khi gõ; số lẻ đã lưu, chỉ sửa ghi chú thì không đòi lý do', async () => {
  const { page, dong, mc, vao } = await san();
  try {
    napSoLieu(mc); await vao('vanphong', 'so-lieu-ky'); const the = theSL(page, 'CT-B'), hieu = the.locator('[data-test="sl-gia-tri"]');
    await the.locator('[data-test="sl-truc-tiep"]').fill('1.200'); assert.match(await hieu.textContent(), /Hệ thống hiểu là: 1\.200 GB/);
    await the.locator('[data-test="sl-truc-tiep"]').fill('12,345'); assert.match(await hieu.textContent(), /Hệ thống hiểu là: 12,345 GB/);
    await the.locator('[data-test="nut-gui-so-lieu"]').click(); await the.locator('text=Đã nộp').first().waitFor(); assert.equal(mc.kho.SoLieuChiTieu[0].giaTri, 12.345);
    await the.locator('summary').click(); await the.locator('[data-test="sl-ghi-chu"]').fill('theo sổ kho'); await the.locator('[data-test="sl-truc-tiep"]').fill('12,3450'); assert.equal(await the.locator('[data-test="sl-ly-do"]').isVisible(), false);
    await the.locator('[data-test="nut-gui-so-lieu"]').click(); await page.waitForFunction(() => /Đã ghi 1/.test(document.querySelector('[data-test="thong-bao"]')?.textContent || '')); assert.equal(mc.kho.SoLieuChiTieu[0].ghiChu, 'theo sổ kho');
  } finally { await dong(); }
});

test('Excel: ô kiểu số lấy đúng số gốc, không lấy số đã làm tròn để hiện; ô 75% hiểu là 75; file của kỳ khác bị chặn; nút ghi rõ kỳ', async () => {
  const { page, dong, mc, vao } = await san();
  try {
    napSoLieu(mc); await vao('quantri', 'so-lieu-ky'); await page.click('[data-test="tab-excel"]');
    const [tai] = await Promise.all([page.waitForEvent('download'), page.click('[data-test="nut-tai-bieu-mau"]')]), goc = fs.readFileSync(await tai.path());
    const file = (sua) => { const wb = XLSX.read(goc), ws = wb.Sheets.SoLieu, m = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' }); sua(ws, m); return { name: 'a.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from(XLSX.write(wb, { type: 'array', bookType: 'xlsx' })) }; };
    const o = (m, ma, dv, khoa) => XLSX.utils.encode_cell({ r: m.findIndex((x) => x[0] === ma && x[2] === dv), c: m[0].indexOf(khoa) });
    await page.setInputFiles('[data-test="chon-file-so-lieu"]', file((ws, m) => { ws[o(m, 'CT-B', 'DV01', 'giaTri')] = { t: 'n', v: 12.345, z: '0.0' }; ws[o(m, 'CT-B', 'DV02', 'giaTri')] = { t: 'n', v: 1200, z: '#,##0' }; ws[o(m, 'CT-B', 'DV03', 'giaTri')] = { t: 'n', v: 0.75, z: '0%' }; }));
    await page.waitForSelector('text=3 số liệu sẽ gửi'); assert.match(await page.textContent('[data-test="nut-ghi-excel"]'), /Ghi vào Quý IV\/2026/);
    await page.click('[data-test="nut-ghi-excel"]'); await page.waitForSelector('text=Đã ghi 3 số liệu'); assert.deepEqual(mc.kho.SoLieuChiTieu.map((s) => [s.maDauMoi, s.giaTri]), [['DV01', 12.345], ['DV02', 1200], ['DV03', 75]]);
    await page.selectOption('[data-test="chon-ky"]', 'Q3-2026'); await page.waitForSelector('text=Tải biểu mẫu Quý III/2026');
    await page.setInputFiles('[data-test="chon-file-so-lieu"]', file((ws, m) => { ws[o(m, 'CT-B', 'DV01', 'giaTri')] = { t: 'n', v: 5 }; })); await page.waitForSelector('text=/biểu mẫu của Quý IV\\/2026/'); assert.equal(await page.locator('[data-test="nut-ghi-excel"]').count(), 0);
  } finally { await dong(); }
});

test('số liệu kỳ: đang chờ máy chủ mà gõ tiếp chỉ tiêu khác thì nội dung vừa gõ còn nguyên', async () => {
  const { page, dong, mc, vao } = await san();
  try {
    napSoLieu(mc); await vao('vanphong', 'so-lieu-ky'); await page.route('**/api', async (r) => { if (r.request().postDataJSON().action === 'soLieu.gui') await new Promise((k) => setTimeout(k, 500)); return r.continue(); });
    await theSL(page, 'CT-B').locator('[data-test="sl-truc-tiep"]').fill('7'); await theSL(page, 'CT-B').locator('[data-test="nut-gui-so-lieu"]').click();
    await theSL(page, 'CT-A').locator('[data-test="sl-tu"]').fill('30'); await theSL(page, 'CT-B').locator('text=Đã nộp').first().waitFor(); assert.equal(await theSL(page, 'CT-A').locator('[data-test="sl-tu"]').inputValue(), '30');
  } finally { await dong(); }
});

test('rời màn khi còn nội dung chưa gửi: hỏi lại; không đồng ý thì ở nguyên màn, giữ nội dung', async () => {
  const { page, dong, mc, vao, nv } = await san();
  try {
    napSoLieu(mc); const a = nv({ tenNhiemVu: 'Việc một' }); let traLoi = false; const hoi = []; page.on('dialog', (d) => { hoi.push(d.message()); return traLoi ? d.accept() : d.dismiss(); });
    await vao('vanphong', 'bao-cao-ky'); await theBC(page, a).waitFor(); const roi = () => page.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; });
    assert.equal(await roi(), false); await dien(theBC(page, a), 'Đang soạn'); assert.equal(await roi(), true, 'đóng trang thì trình duyệt hỏi');
    await page.click('[data-test="menu-so-lieu-ky"]'); await page.waitForFunction(() => location.hash === '#/bao-cao-ky'); assert.match(hoi[0], /1 báo cáo.*chưa gửi/); assert.equal(await theBC(page, a).locator('[data-test="bc-ket-qua"]').inputValue(), 'Đang soạn');
    await page.selectOption('[data-test="chon-ky"]', 'Q3-2026'); assert.equal(hoi.length, 2); assert.equal(await page.inputValue('[data-test="chon-ky"]'), KY); assert.equal(await theBC(page, a).locator('[data-test="bc-ket-qua"]').inputValue(), 'Đang soạn');
    traLoi = true; await page.click('[data-test="menu-so-lieu-ky"]'); await theSL(page, 'CT-B').waitFor(); assert.equal(await roi(), false);
    traLoi = false; await theSL(page, 'CT-B').locator('[data-test="sl-truc-tiep"]').fill('9'); await page.selectOption('[data-test="chon-ky"]', 'Q3-2026'); assert.match(hoi.at(-1), /1 số liệu.*chưa gửi/); assert.equal(await page.inputValue('[data-test="chon-ky"]'), KY); assert.equal(await theSL(page, 'CT-B').locator('[data-test="sl-truc-tiep"]').inputValue(), '9');
  } finally { await dong(); }
});

test('số liệu kỳ của quản trị: đổi thẻ, đổi đầu mối khi đang gõ dở thì hỏi lại', async () => {
  const { page, dong, mc, vao } = await san();
  try {
    napSoLieu(mc); let hoi = 0; page.on('dialog', (d) => { hoi++; return d.dismiss(); }); await vao('quantri', 'so-lieu-ky'); await theSL(page, 'CT-B').locator('[data-test="sl-truc-tiep"]').fill('9'); const dm = await page.inputValue('[data-test="chon-dau-moi"]');
    await page.click('[data-test="tab-tien-do"]'); assert.equal(hoi, 1); await page.selectOption('[data-test="chon-dau-moi"]', 'DV05'); assert.equal(hoi, 2); assert.equal(await page.inputValue('[data-test="chon-dau-moi"]'), dm); assert.equal(await theSL(page, 'CT-B').locator('[data-test="sl-truc-tiep"]').inputValue(), '9');
  } finally { await dong(); }
});

test('điện thoại: tên dài không có dấu cách không làm tràn ngang ở báo cáo kỳ, cần nhắc, duyệt, số liệu; liên kết đủ cao để bấm', async () => {
  const { page, url, dong, mc, vao, nv } = await san({ width: 360, height: 740 });
  try {
    napSoLieu(mc, { tenChiTieu: DAI }); const a = nv({ tenNhiemVu: DAI }); mc.goiThang('dauVao.luu', { banGhi: { maNhiemVu: a, dsDonVi: ['DV01'], noiDung: DAI, hanCungCap: ngay(1) } }); mc.goiThang('baoCao.gui', { kyBaoCao: KY, ds: [{ ma: a, donVi: 'DV01', trangThai: 'DANG_THUC_HIEN', phanTram: 30, ketQua: DAI }] });
    await vao('quantri', 'can-nhac'); for (const [t, s] of [['can-nhac', 'the-can-nhac'], ['duyet', 'muc-duyet'], ['so-lieu-ky', 'the-so-lieu']]) { await page.goto(url + '/#/' + t); await page.waitForSelector(`[data-test="${s}"]`); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), t + ' tràn ngang'); }
    await page.evaluate(() => localStorage.clear()); await page.goto('about:blank'); await vao('vanphong', 'bao-cao-ky'); await theBC(page, a).waitFor(); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'bao-cao-ky tràn ngang');
    const thap = await page.locator('.nut-lien-ket:visible').evaluateAll((ds) => ds.filter((x) => x.getBoundingClientRect().height < 32).map((x) => x.textContent)); assert.deepEqual(thap, []);
  } finally { await dong(); }
});
