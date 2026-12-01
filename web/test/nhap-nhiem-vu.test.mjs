import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { moi, dangNhapMatKhau } from './_trinhDuyet.mjs';

const require = createRequire(import.meta.url);
const XLSX = require('xlsx');
const NV = require('../../gas/test/_moiTruong.js').taiThuan().NhiemVuThuan;

// File kế hoạch tự tạo (dữ liệu công khai, không lấy từ văn bản thật): 20 nhiệm vụ.
const VB = { soKyHieu: '92/KH-UBND', ngayBanHanh: '15/03/2026', capBanHanh: 'Xã', coQuanBanHanh: 'UBND xã', trichYeu: 'Kế hoạch chuyển đổi số năm 2026', maChuongTrinh: 'KH92' };
const DV = ['VP', 'PVHXH', 'PKT', 'TTPVHCC'];
function dongMau(i) {
  return { sttTrongVanBan: String(i + 1), tenNhiemVu: 'Nhiệm vụ thử số ' + (i + 1), linhVucThucHien: i % 2 ? 'CDS' : 'CCHC', coQuanChuTri: DV[i % 4],
    coQuanPhoiHop: DV[(i + 1) % 4], sanPhamDauRa: 'Báo cáo', thoiHanThucHien: '31/12/2026' };
}
function taoFile(dong, { boSheetNhiemVu = false } = {}) {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([NV.COT_VAN_BAN, NV.COT_VAN_BAN.map((k) => NV.TEN_COT[k]), NV.COT_VAN_BAN.map((k) => VB[k] || '')]), 'VanBan');
  if (!boSheetNhiemVu) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([NV.COT_NHIEM_VU, NV.COT_NHIEM_VU.map((k) => NV.TEN_COT[k])].concat(dong.map((r) => NV.COT_NHIEM_VU.map((k) => r[k] || '')))), 'NhiemVu');
  return { name: 'ke-hoach-92.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) };
}
async function moManNhap(page, url) {
  await dangNhapMatKhau(page, url); await page.waitForSelector('[data-test="man-hom-nay"], [data-test="man-viec-cua-toi"]');
  await page.goto(url + '/#/nhiem-vu/nhap'); await page.waitForSelector('[data-test="man-nhap-nhiem-vu"]');
}

test('nhập nhiệm vụ: lỗi ghi đúng dòng Excel và khóa nút Ghi; file đã sửa → Thêm 20, ghi được', async () => {
  const { page, url, dong, mc } = await moi({ width: 1280, height: 800 });
  try {
    await moManNhap(page, url);
    const ds = Array.from({ length: 20 }, (_, i) => dongMau(i));
    const loi = ds.map((r) => ({ ...r }));
    loi[2].coQuanChuTri = 'Phòng Không Có';                       // dòng Excel 5
    loi[6].coQuanChuTri = 'PVHXH'; loi[6].coQuanPhoiHop = 'VP, PVHXH'; // dòng Excel 9: chủ trì trùng phối hợp
    await page.setInputFiles('[data-test="chon-file"]', taoFile(loi));
    await page.waitForSelector('[data-test="loi-nhap"] li');
    const dsLoi = await page.$$eval('[data-test="loi-nhap"] li', (li) => li.map((x) => x.textContent));
    assert.ok(dsLoi.some((t) => /^Dòng 5:/.test(t)), dsLoi.join(' | '));
    assert.ok(dsLoi.some((t) => /^Dòng 9:/.test(t) && /L5/.test(t)), dsLoi.join(' | '));
    assert.equal(dsLoi.length, 2, dsLoi.join(' | '));
    assert.equal(await page.isDisabled('[data-test="nut-ghi"]'), true);

    await page.setInputFiles('[data-test="chon-file"]', taoFile(ds));
    await page.waitForFunction(() => /Thêm 20/.test(document.querySelector('[data-test="tom-tat"]')?.textContent || ''));
    assert.equal(await page.locator('[data-test="loi-nhap"] li').count(), 0);
    assert.equal(await page.isDisabled('[data-test="nut-ghi"]'), false);
    await page.click('[data-test="nut-ghi"]');
    await page.waitForFunction(() => /Đã nhập 20 nhiệm vụ/.test(document.querySelector('[data-test="thong-bao"]')?.textContent || ''));
    assert.equal(mc.kho.NhiemVu.length, 20);
    assert.equal(mc.kho.DM_VanBan.filter((v) => v.soKyHieu === '92/KH-UBND').length, 1);
    assert.ok(mc.kho.NhiemVu.every((n) => n.nhapTu === 'excel' && n.nguon === 'KE_HOACH'));
  } finally { await dong(); }
});

test('nhập nhiệm vụ: file thiếu sheet NhiemVu báo lỗi ngay, không gọi máy chủ; tải file mẫu trống đúng cột', async () => {
  const { page, url, dong } = await moi({ width: 390, height: 800 });
  try {
    await moManNhap(page, url);
    let goiNhap = 0;
    page.on('request', (r) => { if (r.method() === 'POST' && (r.postData() || '').includes('nhiemVu.nhap')) goiNhap++; });
    await page.setInputFiles('[data-test="chon-file"]', taoFile([], { boSheetNhiemVu: true }));
    await page.waitForSelector('[data-test="loi-file"]');
    assert.match(await page.textContent('[data-test="loi-file"]'), /NhiemVu/);
    assert.equal(goiNhap, 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);

    const [tai] = await Promise.all([page.waitForEvent('download'), page.click('[data-test="nut-tai-mau"]')]);
    const wb = XLSX.readFile(await tai.path());
    for (const s of ['VanBan', 'NhiemVu', 'HuongDan']) assert.ok(wb.SheetNames.includes(s), 'thiếu sheet ' + s);
    const dong1 = XLSX.utils.sheet_to_json(wb.Sheets.NhiemVu, { header: 1 })[0];
    assert.deepEqual(dong1, [...NV.COT_NHIEM_VU]);
    assert.deepEqual(XLSX.utils.sheet_to_json(wb.Sheets.VanBan, { header: 1 })[0], [...NV.COT_VAN_BAN]);
  } finally { await dong(); }
});
