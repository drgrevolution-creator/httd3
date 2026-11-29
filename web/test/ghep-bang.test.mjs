import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { moi, dangNhapMatKhau } from './_trinhDuyet.mjs';

const require = createRequire(import.meta.url);
const XLSX = require('xlsx');

// File bảng ghép giống file Claude lập: dòng 1 khóa, dòng 2 tên cột, dữ liệu từ dòng 3.
const KHOA = ['maChiTieu', 'tenChiTieu', 'maTrongBo', 'vaiTro', 'tenNguyenVan', 'maBo', 'capDuLieu'];
const TEN = ['Mã chỉ tiêu chuẩn', 'Tên chỉ tiêu chuẩn', 'Mã trong bộ', 'Vai trò (Gốc / Ghép theo)', 'Tên chỉ tiêu trong bộ', 'Bộ', 'Cấp dữ liệu'];
function fileBang(dong, tenSheet = 'BangGhep') {
  const ws = XLSX.utils.aoa_to_sheet([KHOA, TEN, ...dong.map((r) => KHOA.map((k) => r[k] || ''))]);
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, tenSheet);
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ghep-bang-')), 'bang-ghep.xlsx');
  XLSX.writeFile(wb, f);
  return f;
}
const dongBang = (maTrongBo, vaiTro, maChiTieu = 'QG-2102') => ({ maChiTieu, tenChiTieu: 'Tỷ lệ che phủ rừng', maTrongBo, vaiTro });
const BANG_DUNG = [dongBang('LUAT-TK:2102', 'Gốc'), dongBang('TT148-TINH:T2003', 'Ghép theo'), dongBang('TU-699:122', 'Ghép theo')];

function napSan(mc) {
  const dong = (maBo, maGoc, o = {}) => ({ maTrongBo: maBo + ':' + maGoc, maBo, maGoc, sttTrongBo: '1', nhomMa: '21', nhomTen: 'Môi trường', tenNguyenVan: 'Tỷ lệ che phủ rừng', ...o });
  const nap = (maBo, ds) => mc.goiThang('chiTieu.nhap', { bo: { maBo }, dong: ds, cheDo: 'ghi', canCu: 'nạp' });
  nap('LUAT-TK', [dong('LUAT-TK', '2102', { khaiNiemPhuongPhapTinh: 'KN LUAT' }), dong('LUAT-TK', '0101', { tenNguyenVan: 'Dân số', nhomMa: '01' })]);
  nap('TT148-TINH', [dong('TT148-TINH', 'T2003', { capDuLieu: 'Thành phố' })]);
  nap('TU-699', [dong('TU-699', '122', { capDuLieu: 'Xã', loaiGiaTri: 'TY_LE', dinhNghiaTuSo: 'Diện tích rừng', dinhNghiaMauSo: 'Diện tích tự nhiên', heSoNhan: '100' })]);
}
const chu = (page, sel) => page.textContent(`[data-test="${sel}"]`);

test('ghép theo bảng: nút ở màn Chỉ tiêu; xem trước; Ghép tạo chuẩn và ghép 3 dòng; chọn lại cùng file thì giữ nguyên, khóa nút', async () => {
  const { page, url, dong, mc } = await moi({ width: 1280, height: 800 });
  try {
    napSan(mc);
    await dangNhapMatKhau(page, url); await page.waitForSelector('[data-test="man-hom-nay"]');
    await page.goto(url + '/#/chi-tieu'); await page.waitForSelector('[data-test="man-chi-tieu"]');
    await page.click('[data-test="nut-ghep-bang"]');
    await page.waitForSelector('[data-test="man-ghep-bang"]');
    assert.equal(await page.inputValue('[data-test="o-canCu"]'), 'Ghép nội hàm theo bảng ghép đã duyệt');
    const f = fileBang(BANG_DUNG);
    await page.setInputFiles('[data-test="chon-file"]', f);
    await page.waitForSelector('[data-test="bang-nhom"] tbody tr');
    assert.match(await chu(page, 'tom-tat'), /Tạo mới 1/); assert.match(await chu(page, 'tom-tat'), /Ghép 3 dòng/);
    assert.equal(await page.locator('[data-test="bang-nhom"] tr[data-ma="QG-2102"]').count(), 1);
    assert.equal(await page.locator('[data-test="loi-ghep"] li').count(), 0);
    assert.equal(await page.isDisabled('[data-test="nut-ghep"]'), false);
    await page.click('[data-test="nut-ghep"]');
    await page.waitForFunction(() => /Đã ghép 3 dòng vào 1 chỉ tiêu chuẩn mới/.test(document.querySelector('[data-test="thong-bao"]')?.textContent || ''));
    const c = mc.kho.DM_ChiTieu.find((x) => x.maChiTieu === 'QG-2102');
    assert.equal(c.loaiGiaTri, 'TY_LE'); assert.equal(c.capDuLieu, 'Thành phố/Xã'); assert.equal(c.mucLienQuanCapXa, 'A'); assert.equal(c.khaiNiemPhuongPhapTinh, 'KN LUAT');
    assert.equal(mc.kho.ChiTieu_TrongBo.filter((r) => r.maChiTieu === 'QG-2102').length, 3);

    await page.setInputFiles('[data-test="chon-file"]', f);
    await page.waitForFunction(() => /Giữ nguyên 3/.test(document.querySelector('[data-test="tom-tat"]')?.textContent || ''));
    assert.match(await chu(page, 'tom-tat'), /Tạo mới 0/);
    assert.equal(await page.isDisabled('[data-test="nut-ghep"]'), true, 'không có gì để ghép thì khóa nút');
  } finally { await dong(); }
});

test('ghép theo bảng: lỗi hiện đúng dòng Excel và khóa nút; file không có sheet BangGhep báo rõ, không gọi máy chủ', async () => {
  const { page, url, dong, mc } = await moi({ width: 390, height: 800 });
  try {
    napSan(mc);
    let goiGhep = 0;
    page.on('request', (r) => { if (r.method() === 'POST' && (r.postData() || '').includes('chiTieu.ghepBang')) goiGhep++; });
    await dangNhapMatKhau(page, url); await page.waitForSelector('[data-test="man-hom-nay"]');
    await page.goto(url + '/#/chi-tieu/ghep-bang'); await page.waitForSelector('[data-test="man-ghep-bang"]');
    await page.setInputFiles('[data-test="chon-file"]', fileBang([dongBang('LUAT-TK:0101', 'Gốc', 'QG-0101'), dongBang('TU-699:9999', 'Gốc', 'QG-9999')]));
    await page.waitForSelector('[data-test="loi-ghep"] li');
    const loi = await page.$$eval('[data-test="loi-ghep"] li', (ds) => ds.map((x) => x.textContent));
    assert.equal(loi.length, 1); assert.match(loi[0], /^Dòng 4: /); assert.match(loi[0], /TU-699:9999/);
    assert.equal(await page.isDisabled('[data-test="nut-ghep"]'), true);
    assert.equal(goiGhep, 1);
    await page.setInputFiles('[data-test="chon-file"]', fileBang(BANG_DUNG, 'Sheet1'));
    await page.waitForSelector('[data-test="loi-file"]');
    assert.match(await chu(page, 'loi-file'), /BangGhep/);
    assert.equal(goiGhep, 1, 'file sai mẫu: không gọi máy chủ');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'không cuộn ngang ở 390 px');
  } finally { await dong(); }
});
