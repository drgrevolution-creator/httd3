import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moi, dangNhapMatKhau } from './_trinhDuyet.mjs';

// Dữ liệu công khai tự tạo: một kế hoạch 3 nhiệm vụ (một nhiệm vụ định kỳ Quý, một nhiệm vụ CDS).
const VB = { soKyHieu: '09/KH-UBND', ngayBanHanh: '10/01/2026', trichYeu: 'Kế hoạch CCHC năm 2026', maChuongTrinh: 'KH09' };
const DONG = [
  { sttTrongVanBan: '1', tenNhiemVu: 'Rà soát thủ tục hành chính', linhVucThucHien: 'CCHC', coQuanChuTri: 'PVHXH', coQuanPhoiHop: 'VP', sanPhamDauRa: 'Báo cáo', thoiHanThucHien: '2026-12-31' },
  { sttTrongVanBan: '2', tenNhiemVu: 'Báo cáo tình hình CCHC hằng quý', linhVucThucHien: 'CCHC', coQuanChuTri: 'VP', coQuanPhoiHop: 'PVHXH', sanPhamDauRa: 'Báo cáo quý', thoiHanGoc: 'Hằng quý', thoiHanThucHien: '2030-12-31', chuKyHan: 'Quý' },
  { sttTrongVanBan: '3', tenNhiemVu: 'Số hóa hồ sơ', linhVucThucHien: 'CDS', coQuanChuTri: 'TTPVHCC', coQuanPhoiHop: 'VP', sanPhamDauRa: 'Kho dữ liệu', thoiHanThucHien: '2026-12-15' }
];
async function moMan(viewport, taiKhoan) {
  const ctx = await moi(viewport);
  try { await napSan(ctx, taiKhoan); } catch (e) { await ctx.dong(); throw e; }
  return ctx;
}
async function napSan(ctx, taiKhoan) {
  const { mc, page, url } = ctx;
  const kq = mc.goiThang('nhiemVu.nhap', { vanBan: VB, dong: DONG, cheDo: 'ghi', canCu: 'nạp thử' });
  assert.equal(kq.soThem, 3);
  if (taiKhoan) mc.kho.DM_NguoiDung.push(Object.assign({ hoTen: 'Chuyên viên CĐS', email: '', danhSachDonVi: [], matKhau: 'Abc12345', batBuocDoiMatKhau: false, soLanSai: 0, khoaDen: '', trangThai: 'Hoạt động', tinhTrang: 'Hoạt động' }, taiKhoan));
  await page.clock.setFixedTime(new Date('2026-12-01T09:00:00+07:00'));
  await dangNhapMatKhau(page, url, taiKhoan ? taiKhoan.tenDangNhap : 'quantri');
  await page.waitForSelector('[data-test="man-hom-nay"], [data-test="man-viec-cua-toi"]');
  await page.goto(url + '/#/nhiem-vu'); await page.waitForSelector('[data-test="ds-nhiem-vu"] [data-ma]');
}
const soDong = (page) => page.locator('[data-test="ds-nhiem-vu"] [data-ma]').count();
const moChiTiet = async (page, ten) => { await page.click(`[data-test="ds-nhiem-vu"] [data-ma]:has-text("${ten}")`); await page.waitForSelector('[data-test="tam-nhiem-vu"]'); };

test('màn Nhiệm vụ: danh sách, nhãn kỳ của nhiệm vụ định kỳ, lọc lĩnh vực, tìm theo tên', async () => {
  const { page, dong } = await moMan({ width: 1280, height: 800 });
  try {
    assert.equal(await soDong(page), 3);
    assert.match(await page.textContent('[data-test="ds-nhiem-vu"] [data-ma]:has-text("hằng quý")'), /Quý IV\/2026/);
    await page.selectOption('[data-test="loc-linh-vuc"]', 'CDS');
    assert.equal(await soDong(page), 1);
    await page.selectOption('[data-test="loc-linh-vuc"]', '');
    await page.fill('[data-test="o-tim"]', 'rà soát');
    assert.equal(await soDong(page), 1);
  } finally { await dong(); }
});

test('màn Nhiệm vụ: biểu mẫu báo lỗi ngay (L3, L5) không gọi máy chủ; việc phát sinh ba trường lưu được', async () => {
  const { page, dong, mc } = await moMan({ width: 1280, height: 800 });
  try {
    let goiLuu = 0;
    page.on('request', (r) => { if (r.method() === 'POST' && (r.postData() || '').includes('nhiemVu.luu')) goiLuu++; });
    await page.click('[data-test="nut-them-ke-hoach"]'); await page.waitForSelector('[data-test="bieu-mau-nhiem-vu"]');
    await page.fill('[data-test="f-ten"]', 'Nhiệm vụ thử');
    await page.selectOption('[data-test="f-linh-vuc"]', 'CCHC');
    await page.fill('[data-test="f-han"]', '2026-12-20');
    await page.selectOption('[data-test="f-van-ban"]', { index: 1 });
    await page.click('[data-test="nut-luu"]');
    await page.waitForSelector('[data-test="loi-bieu-mau"] li[data-ma="L3"]');
    assert.equal(goiLuu, 0, 'lỗi phát hiện trên trình duyệt, chưa gọi máy chủ');
    await page.fill('[data-test="f-chu-tri"]', 'PVHXH'); await page.fill('[data-test="f-phoi-hop"]', 'VP, PVHXH');
    await page.click('[data-test="nut-luu"]');
    await page.waitForSelector('[data-test="loi-bieu-mau"] li[data-ma="L5"]');
    assert.equal(goiLuu, 0);
    await page.click('[data-test="tam-truot"] button[aria-label="Đóng"]');
    await page.click('[data-test="nut-them-phat-sinh"]'); await page.waitForSelector('[data-test="bieu-mau-nhiem-vu"]');
    await page.fill('[data-test="f-ten"]', 'Góp ý dự thảo quy chế');
    await page.selectOption('[data-test="f-linh-vuc"]', 'CDS');
    await page.fill('[data-test="f-han"]', '2026-12-10');
    await page.click('[data-test="nut-luu"]');
    await page.waitForFunction(() => /Đã lưu nhiệm vụ/.test(document.querySelector('[data-test="thong-bao"]')?.textContent || ''));
    assert.equal(goiLuu, 1);
    assert.ok(mc.kho.NhiemVu.some((n) => n.tenNhiemVu === 'Góp ý dự thảo quy chế' && n.nguon === 'THUONG_XUYEN'));
    assert.equal(await soDong(page), 4);
  } finally { await dong(); }
});

test('màn Nhiệm vụ: cập nhật tiến độ, kết thúc cần lý do, mở lại', async () => {
  const { page, dong } = await moMan({ width: 1280, height: 800 });
  try {
    await moChiTiet(page, 'Rà soát thủ tục');
    await page.click('[data-test="nut-cap-nhat"]');
    await page.selectOption('[data-test="f-trang-thai"]', 'DANG_THUC_HIEN');
    await page.fill('[data-test="f-phan-tram"]', '40');
    await page.click('[data-test="nut-luu-tien-do"]');
    await page.waitForFunction(() => /40\s*%/.test(document.querySelector('[data-test="tam-nhiem-vu"]')?.textContent || ''));
    await page.click('[data-test="nut-ket-thuc"]');
    await page.check('[data-test="kieu-HOAN_THANH"]');
    assert.equal(await page.isDisabled('[data-test="nut-xac-nhan-ket-thuc"]'), true, 'chưa có lý do thì khóa');
    await page.fill('[data-test="f-ly-do"]', 'Đã hoàn thành rà soát');
    await page.click('[data-test="nut-xac-nhan-ket-thuc"]');
    await page.waitForFunction(() => /Hoàn thành/.test(document.querySelector('[data-test="tam-nhiem-vu"] [data-test="trang-thai"]')?.textContent || ''));
    await page.click('[data-test="nut-mo-lai"]');
    await page.fill('[data-test="f-ly-do"]', 'Kết thúc nhầm');
    await page.click('[data-test="nut-xac-nhan-mo-lai"]');
    await page.waitForFunction(() => /Đang thực hiện/.test(document.querySelector('[data-test="tam-nhiem-vu"] [data-test="trang-thai"]')?.textContent || ''));
  } finally { await dong(); }
});

test('màn Nhiệm vụ: chuyên viên chỉ phụ trách CĐS không thấy nút Sửa ở nhiệm vụ CCHC; điện thoại không cuộn ngang', async () => {
  const { page, dong } = await moMan({ width: 390, height: 800 }, { maNguoiDung: 'ND-0002', tenDangNhap: 'cvcds', vaiTro: ['CHUYENVIEN'], linhVucPhuTrach: ['CDS'] });
  try {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await moChiTiet(page, 'Rà soát thủ tục');
    assert.equal(await page.locator('[data-test="nut-sua"]').count(), 0);
    await page.click('[data-test="tam-truot"] button[aria-label="Đóng"]');
    await moChiTiet(page, 'Số hóa hồ sơ');
    assert.equal(await page.locator('[data-test="nut-sua"]').count(), 1);
  } finally { await dong(); }
});

test('soát I6: lọc Kế hoạch theo chương trình công tác (gom các văn bản cùng chương trình); văn bản không có chương trình lọc theo văn bản', async () => {
  const { page, dong, mc, url } = await moMan({ width: 1280, height: 800 });
  try {
    const VB2 = { soKyHieu: '15/KH-UBND', ngayBanHanh: '01/03/2026', trichYeu: 'Kế hoạch bổ sung CCHC', maChuongTrinh: 'KH09' };
    const VB3 = { soKyHieu: '20/KH-UBND', ngayBanHanh: '01/04/2026', trichYeu: 'Kế hoạch không thuộc chương trình' };
    assert.equal(mc.goiThang('nhiemVu.nhap', { vanBan: VB2, dong: [DONG[0]], cheDo: 'ghi' }).soThem, 1);
    const g3 = mc.goiThang('nhiemVu.nhap', { vanBan: VB3, dong: [DONG[0]], cheDo: 'ghi' });
    await page.goto(url + '/#/hom-nay'); await page.goto(url + '/#/nhiem-vu'); await page.waitForSelector('[data-test="ds-nhiem-vu"] [data-ma]');
    assert.equal(await soDong(page), 5);
    await page.selectOption('[data-test="loc-ke-hoach"]', 'CT:KH09');
    assert.equal(await soDong(page), 4, 'ba nhiệm vụ của 09/KH và một của 15/KH cùng chương trình KH09');
    await page.selectOption('[data-test="loc-ke-hoach"]', 'VB:' + g3.maVanBan);
    assert.equal(await soDong(page), 1);
  } finally { await dong(); }
});
