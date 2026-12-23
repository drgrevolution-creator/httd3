import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moi, dangNhapMatKhau } from './_trinhDuyet.mjs';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
function napSan(mc) {
  const ma = mc.goiThang('nhiemVu.luu', { banGhi: { tenNhiemVu: 'Số hóa hồ sơ', linhVucThucHien: 'CCHC', thoiHanThucHien: '2030-12-31', nguon: 'THUONG_XUYEN', coQuanChuTri: 'DV01' } }).nhiemVu.maNhiemVu;
  mc.kho.DM_NguoiDung.push({ maNguoiDung: 'ND-0002', tenDangNhap: 'vanphong', hoTen: 'Văn phòng', email: 'vp@test', vaiTro: ['DONVI'], danhSachDonVi: ['DV01'], matKhau: 'Abc12345', batBuocDoiMatKhau: false, soLanSai: 0, trangThai: 'Hoạt động', tinhTrang: 'Hoạt động' });
  return ma;
}
async function vao(page, url, ten, tuyen) { await dangNhapMatKhau(page, url, ten); await page.waitForSelector('[data-test="dieu-huong"]:not([hidden])'); await page.goto(url + '/#/' + tuyen); }

test('đơn vị (điện thoại): tải ảnh lên nhiệm vụ, xem lại, file sai loại bị chặn ngay trên máy', async () => {
  const { page, url, dong, mc } = await moi({ width: 360, height: 740 });
  try {
    const ma = napSan(mc); await vao(page, url, 'vanphong', 'nhiem-vu'); await page.click(`[data-ma="${ma}"]`);
    const khoi = page.locator('[data-test="khoi-minh-chung"]'); await khoi.locator('[data-test="chon-file"]').waitFor({ state: 'attached' });
    await khoi.locator('[data-test="chon-file"]').setInputFiles({ name: 'trang.html', mimeType: 'text/html', buffer: Buffer.from('<b>') });
    await page.waitForSelector('[data-test="thong-bao"][data-loai="loi"], [data-loai="loi"]'); assert.equal(mc.kho.MinhChung.length, 0);
    await khoi.locator('[data-test="chon-file"]').setInputFiles([{ name: 'ảnh nghiệm thu.png', mimeType: 'image/png', buffer: PNG }, { name: 'bien-ban.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') }]);
    await page.waitForFunction(() => document.querySelectorAll('[data-test="muc-minh-chung"]').length === 2); assert.equal(mc.kho.MinhChung.length, 2);
    await khoi.locator('[data-test="muc-minh-chung"]', { hasText: 'ảnh nghiệm thu.png' }).locator('[data-test="nut-xem-file"]').click();
    await page.waitForSelector('[data-test="tam-xem-file"] img'); assert.ok(await page.evaluate(() => { const i = document.querySelector('[data-test="tam-xem-file"] img'); return i.decode().then(() => i.naturalWidth === 1); }));
    await page.click('[data-test="tam-xem-file"] [aria-label="Đóng"]'); assert.ok(await page.locator('[data-test="tam-nhiem-vu"]').isVisible(), 'vẫn ở chi tiết nhiệm vụ');
    const [tai] = await Promise.all([page.waitForEvent('download'), khoi.locator('[data-test="muc-minh-chung"]', { hasText: 'bien-ban.pdf' }).locator('[data-test="nut-tai-file"]').click()]); assert.equal(tai.suggestedFilename(), 'bien-ban.pdf');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  } finally { await dong(); }
});

test('đơn vị: gửi file trả lời yêu cầu đầu vào thì mục chuyển sang đã cung cấp', async () => {
  const { page, url, dong, mc } = await moi({ width: 360, height: 740 });
  try {
    const ma = napSan(mc); mc.goiThang('dauVao.luu', { banGhi: { maNhiemVu: ma, dsDonVi: ['DV01'], noiDung: 'Danh sách tổ công nghệ số', hanCungCap: '2030-01-01' } });
    await vao(page, url, 'vanphong', 'can-nhac'); await page.waitForSelector('[data-test="muc-dau-vao"]');
    await page.locator('[data-test="muc-dau-vao"] [data-test="chon-file"]').setInputFiles({ name: 'ds.xlsx', mimeType: 'application/vnd.ms-excel', buffer: Buffer.from('x') });
    await page.waitForFunction(() => !document.querySelector('[data-test="muc-dau-vao"]')); assert.equal(mc.kho.YeuCauDauVao[0].trangThai, 'DA_NHAN'); assert.equal(mc.kho.YeuCauDauVao[0].fileNhan, 'ds.xlsx');
  } finally { await dong(); }
});

test('báo cáo kỳ: đơn vị đính kèm vào báo cáo; người duyệt mở xem từ màn Duyệt; quản trị xóa phải có lý do', async () => {
  const { page, url, dong, mc } = await moi({ width: 1280, height: 860 });
  try {
    const ma = napSan(mc); mc.kho.CauHinh.find((x) => x.khoa === 'kyHienTai').giaTri = 'Q4-2026'; mc.kho.DM_KyBaoCao.find((k) => k.maKy === 'Q4-2026').denNgay = '2099-12-31';
    mc.goiThang('baoCao.gui', { kyBaoCao: 'Q4-2026', ds: [{ ma, donVi: 'DV01', trangThai: 'DANG_THUC_HIEN', phanTram: 40, ketQua: 'Đang làm' }] });
    await vao(page, url, 'vanphong', 'bao-cao-ky'); await page.click('[data-test="the-bao-cao"] [data-test="nut-minh-chung"]');
    await page.locator('[data-test="khoi-minh-chung"] [data-test="chon-file"]').setInputFiles({ name: 'kq.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF') });
    await page.waitForSelector('[data-test="muc-minh-chung"]'); assert.equal(mc.kho.MinhChung[0].loaiDoiTuong, 'BaoCaoNhiemVu');
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await page.goto('about:blank');
    await vao(page, url, 'quantri', 'duyet'); await page.click('[data-test="muc-duyet"] [data-test="nut-minh-chung"]');
    const muc = page.locator('[data-test="muc-minh-chung"]', { hasText: 'kq.pdf' }); await muc.waitFor(); await muc.locator('[data-test="nut-xoa-file"]').click();
    await page.fill('[data-test="o-ly-do"]', 'nhầm file'); await page.click('[data-test="nut-xac-nhan-ly-do"]'); await page.waitForFunction(() => document.querySelector('[data-test="khoi-minh-chung"]') && !document.querySelector('[data-test="muc-minh-chung"]'));
    assert.equal(mc.kho.MinhChung[0].tinhTrang, 'Xóa mềm');
  } finally { await dong(); }
});
