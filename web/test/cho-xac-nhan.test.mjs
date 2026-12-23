import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moi, dangNhapMatKhau } from './_trinhDuyet.mjs';

// Nhiệm vụ do Claude tạo (đợt 2d): nạp bằng nhập file rồi sửa thẳng kho của máy chủ giả thành trạng thái chờ xác nhận.
const VB = { soKyHieu: '1234/SNV-CCHC', ngayBanHanh: '03/12/2026', trichYeu: 'Về việc thử hộp chờ' };
const DONG = [1, 2, 3, 4].map((i) => ({ sttTrongVanBan: String(i), tenNhiemVu: 'Việc Claude ' + i, linhVucThucHien: i === 4 ? 'CDS' : 'CCHC',
  coQuanChuTri: 'VP', coQuanPhoiHop: 'PKT', sanPhamDauRa: 'BC', thoiHanThucHien: '2026-12-25' }));
const PHIEU = 'CL-20261204-090000-01';
async function moMan(viewport, taiKhoan) {
  const ctx = await moi(viewport);
  try {
    const { mc, page, url } = ctx;
    assert.equal(mc.goiThang('nhiemVu.nhap', { vanBan: VB, dong: DONG, cheDo: 'ghi' }).soThem, 4);
    for (const n of mc.kho.NhiemVu) Object.assign(n, { nhapTu: 'claude', trangThai: 'CHO_XAC_NHAN', trangThaiXacNhan: 'cho_xac_nhan', maPhieuClaude: PHIEU, ghiChuClaude: 'Hạn 1.7.1; căn cứ phân công' });
    if (taiKhoan) mc.kho.DM_NguoiDung.push(Object.assign({ hoTen: 'Chuyên viên CĐS', email: '', danhSachDonVi: [], matKhau: 'Abc12345', batBuocDoiMatKhau: false, soLanSai: 0, khoaDen: '', trangThai: 'Hoạt động', tinhTrang: 'Hoạt động' }, taiKhoan));
    await page.clock.setFixedTime(new Date('2026-12-04T09:00:00+07:00'));
    await dangNhapMatKhau(page, url, taiKhoan ? taiKhoan.tenDangNhap : 'quantri');
    await page.waitForSelector('[data-test="man-hom-nay"], [data-test="man-viec-cua-toi"]');
  } catch (e) { await ctx.dong(); throw e; }
  return ctx;
}
const soDong = (page) => page.locator('[data-test="ds-nhiem-vu"] [data-ma]').count();
const moChiTiet = async (page, ten) => { await page.click(`[data-test="ds-nhiem-vu"] [data-ma]:has-text("${ten}")`); await page.waitForSelector('[data-test="tam-nhiem-vu"]'); };
const dongTam = (page) => page.click('[data-test="tam-truot"] button[aria-label="Đóng"]');
const trangThai = (page, chu) => page.waitForFunction((c) => (document.querySelector('[data-test="tam-nhiem-vu"] [data-test="trang-thai"]')?.textContent || '').includes(c), chu);

test('chờ xác nhận: ô số ở Việc của tôi, lọc ở màn Nhiệm vụ, xác nhận, bỏ có lý do, xác nhận cả phiếu', async () => {
  const { page, url, dong } = await moMan({ width: 1280, height: 800 });
  try {
    await page.goto(url + '/#/viec-cua-toi'); await page.waitForSelector('[data-test="ds-viec"] [data-ma]');
    assert.equal((await page.textContent('[data-test="o-cho-xac-nhan"] .gia-tri')).trim(), '3');
    await page.click('[data-test="o-cho-xac-nhan"]');
    assert.equal(await page.locator('[data-test="ds-viec"] [data-ma]').count(), 3);
    assert.equal((await page.textContent('[data-test="o-can-nhac"] .gia-tri')).trim(), '0');

    await page.goto(url + '/#/nhiem-vu'); await page.waitForSelector('[data-test="ds-nhiem-vu"] [data-ma]');
    await page.selectOption('[data-test="loc-xac-nhan"]', 'cho');
    assert.equal(await soDong(page), 4);
    assert.equal(await page.locator('[data-test="ds-nhiem-vu"] [data-ma] [data-test="nhan-cho-xac-nhan"]').count(), 4);

    await moChiTiet(page, 'Việc Claude 1');
    const vung = await page.textContent('[data-test="vung-xac-nhan"]');
    assert.match(vung, /Hạn 1\.7\.1/); assert.match(vung, new RegExp(PHIEU));
    await page.click('[data-test="nut-xac-nhan"]');
    await trangThai(page, 'Chưa triển khai');
    assert.equal(await page.locator('[data-test="vung-xac-nhan"]').count(), 0);
    await dongTam(page);

    await moChiTiet(page, 'Việc Claude 2');
    await page.click('[data-test="nut-bo"]');
    assert.equal(await page.isDisabled('[data-test="nut-xac-nhan-bo"]'), true);
    await page.fill('[data-test="f-ly-do"]', 'Trùng việc đã giao');
    await page.click('[data-test="nut-xac-nhan-bo"]');
    await trangThai(page, 'Hủy');
    await dongTam(page);

    await moChiTiet(page, 'Việc Claude 3');
    assert.match(await page.textContent('[data-test="nut-xac-nhan-phieu"]'), /\(2\)/);
    await page.click('[data-test="nut-xac-nhan-phieu"]');
    await page.waitForFunction(() => /Đã xác nhận 2 nhiệm vụ/.test(document.querySelector('[data-test="thong-bao"]')?.textContent || ''));
    await dongTam(page);
    await page.selectOption('[data-test="loc-xac-nhan"]', 'cho');
    assert.equal(await soDong(page), 0);
  } finally { await dong(); }
});

test('chờ xác nhận: chuyên viên chỉ phụ trách CĐS không thấy nút xác nhận ở nhiệm vụ CCHC; điện thoại không cuộn ngang', async () => {
  const { page, url, dong } = await moMan({ width: 390, height: 800 }, { maNguoiDung: 'ND-0002', tenDangNhap: 'cvcds', vaiTro: ['CHUYENVIEN'], linhVucPhuTrach: ['CDS'] });
  try {
    await page.goto(url + '/#/nhiem-vu'); await page.waitForSelector('[data-test="ds-nhiem-vu"] [data-ma]');
    await moChiTiet(page, 'Việc Claude 1');
    assert.equal(await page.locator('[data-test="vung-xac-nhan"]').count(), 1);
    assert.equal(await page.locator('[data-test="nut-xac-nhan"]').count(), 0);
    await dongTam(page);
    await moChiTiet(page, 'Việc Claude 4');
    assert.equal(await page.locator('[data-test="nut-xac-nhan"]').count(), 1);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  } finally { await dong(); }
});
