// Màn Số liệu kỳ (nhập, tiến độ, phân công, Excel) và Theo dõi chỉ tiêu (giai đoạn 3).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { moi, dangNhapMatKhau } from './_trinhDuyet.mjs';
const require = createRequire(import.meta.url), XLSX = require('../js/lib/xlsx.full.min.js');

const TM = 'Cộng tử số / cộng mẫu số';
async function san(vp) {
  const c = await moi(vp), g = c.mc.goiThang;
  c.mc.kho.DM_NguoiDung.push({ maNguoiDung: 'ND-0002', tenDangNhap: 'vanphong', hoTen: 'Văn phòng', email: '', vaiTro: ['DONVI'], danhSachDonVi: ['DV01'], matKhau: 'Abc12345', batBuocDoiMatKhau: false, soLanSai: 0, trangThai: 'Hoạt động' });
  c.mc.kho.DM_ChiTieu.push({ maChiTieu: 'CT-A', tenChiTieu: 'Tỷ lệ hồ sơ trực tuyến', donViTinh: '', chieuDanhGia: 'Càng cao càng tốt', loaiGiaTri: 'TY_LE', tinhTrang: 'Hoạt động' }, { maChiTieu: 'CT-B', tenChiTieu: 'Số lớp tập huấn kỹ năng số', chieuDanhGia: 'Càng cao càng tốt', tinhTrang: 'Hoạt động' });
  g('soLieu.luuPhanCong', { banGhi: { maChiTieu: 'CT-A', nhomDauMoiNhap: ['DV'], cachTongHop: TM, cauHoiTuSo: 'Số hồ sơ nộp trực tuyến?', cauHoiMauSo: 'Tổng số hồ sơ tiếp nhận?', donViTinh: '%' } });
  return c;
}

test('đơn vị (điện thoại): nhập tử số, mẫu số thấy ngay giá trị; sai thì báo đúng ô; sửa số phải ghi lý do; bị yêu cầu gửi lại thì thấy lý do', async () => {
  const { page, url, dong, mc } = await san({ width: 360, height: 740 });
  try {
    await dangNhapMatKhau(page, url, 'vanphong'); await page.waitForSelector('[data-test="dieu-huong"]:not([hidden])');
    await page.click('[data-test="menu-so-lieu-ky"]'); await page.waitForSelector('[data-test="the-so-lieu"]');
    assert.equal(await page.locator('[data-test="the-so-lieu"]').count(), 1); assert.ok(await page.isVisible('text=Số hồ sơ nộp trực tuyến?'));
    await page.fill('[data-test="sl-tu"]', '30'); await page.click('[data-test="nut-gui-so-lieu"]');
    assert.ok(await page.isVisible('.truong[data-khoa="mauSo"].co-loi'));
    await page.fill('[data-test="sl-mau"]', '40'); assert.match(await page.textContent('[data-test="sl-gia-tri"]'), /75\s*%/);
    await page.click('[data-test="nut-gui-so-lieu"]'); await page.waitForSelector('[data-test="the-so-lieu"] >> text=Đã nộp');
    assert.equal(mc.kho.SoLieuChiTieu[0].giaTri, 75);
    await page.fill('[data-test="sl-tu"]', '32'); assert.ok(await page.isVisible('[data-test="sl-ly-do"]')); await page.click('[data-test="nut-gui-so-lieu"]');
    assert.ok(await page.isVisible('.truong[data-khoa="lyDo"].co-loi')); await page.fill('[data-test="sl-ly-do"]', 'đếm sót'); await page.click('[data-test="nut-gui-so-lieu"]');
    await page.waitForFunction(() => document.querySelector('[data-test="sl-tu"]').value === '32' && !document.querySelector('[data-test="sl-ly-do"]')?.offsetParent);
    assert.equal(mc.kho.SoLieuChiTieu_LichSu.length, 1);
    mc.goiThang('soLieu.yeuCauGuiLai', { ds: [mc.kho.SoLieuChiTieu[0].maBanGhi], lyDo: 'Mẫu số chưa gồm hồ sơ giấy' });
    await page.reload(); await page.waitForSelector('text=Mẫu số chưa gồm hồ sơ giấy');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'không cuộn ngang');
    assert.equal(await page.locator('[data-test="tab-phan-cong"]').count(), 0);
  } finally { await dong(); }
});

test('quản trị: xem tiến độ từng đầu mối, yêu cầu gửi lại, thêm phân công', async () => {
  const { page, url, dong, mc } = await san({ width: 1280, height: 860 });
  try {
    mc.goiThang('soLieu.gui', { kyBaoCao: 'Q4-2026', ds: [{ maChiTieu: 'CT-A', maDauMoi: 'DV01', tuSo: 30, mauSo: 40 }, { maChiTieu: 'CT-A', maDauMoi: 'DV02', tuSo: 10, mauSo: 60 }] });
    await dangNhapMatKhau(page, url); await page.waitForSelector('[data-test="dieu-huong"]:not([hidden])');
    await page.goto(url + '/#/so-lieu-ky'); await page.click('[data-test="tab-tien-do"]');
    await page.waitForSelector('[data-test="bang-tong-hop-ct"]'); assert.match(await page.textContent('[data-test="bang-tong-hop-ct"]'), /40\s*%.*2\/9/s);
    await page.click('[data-test="bang-tong-hop-ct"] >> text=Xem từng đầu mối'); await page.waitForSelector('[data-test="chi-tiet-so-lieu"]');
    await page.click('[data-test="chi-tiet-so-lieu"] tr:has-text("PKT") >> text=Yêu cầu gửi lại'); await page.fill('[data-test="o-ly-do"]', 'Số chưa khớp'); await page.click('[data-test="nut-xac-nhan-ly-do"]');
    await page.waitForFunction(() => /75\s*%/.test(document.querySelector('[data-test="bang-tong-hop-ct"]')?.textContent || ''));
    await page.click('[data-test="tab-phan-cong"]'); await page.click('[data-test="nut-them-phan-cong"]');
    await page.selectOption('[data-test="pc-chi-tieu"]', 'CT-B'); await page.check('[data-test="pc-nhom"] input[value="XA"]'); await page.selectOption('[data-test="pc-cach"]', 'Đầu mối nhập trực tiếp'); await page.fill('[data-test="pc-don-vi-tinh"]', 'lớp');
    await page.click('[data-test="nut-luu-phan-cong"]'); await page.waitForSelector('[data-test="bang-phan-cong"] >> text=Số lớp tập huấn kỹ năng số');
    assert.deepEqual([...mc.kho.ChiTieu_PhanCong[1].nhomDauMoiNhap], ['XA']);
  } finally { await dong(); }
});

test('Excel: tải biểu mẫu của kỳ, điền, tải lên, xem trước rồi ghi', async () => {
  const { page, url, dong, mc } = await san({ width: 1280, height: 860 });
  try {
    await dangNhapMatKhau(page, url); await page.waitForSelector('[data-test="dieu-huong"]:not([hidden])');
    await page.goto(url + '/#/so-lieu-ky'); await page.click('[data-test="tab-excel"]');
    const [tai] = await Promise.all([page.waitForEvent('download'), page.click('[data-test="nut-tai-bieu-mau"]')]);
    const wb = XLSX.read(fs.readFileSync(await tai.path())), ws = wb.Sheets.SoLieu, r = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
    assert.equal(r.length, 2 + 9); const cot = r[0]; const iTu = cot.indexOf('tuSo'), iMau = cot.indexOf('mauSo');
    r[2][iTu] = '1.200'; r[2][iMau] = '1.600'; r[3][iTu] = 'abc'; r[3][iMau] = '5';
    const ghi = (m) => { const w = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(w, XLSX.utils.aoa_to_sheet(m), 'SoLieu'); return { name: 'so-lieu.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from(XLSX.write(w, { type: 'array', bookType: 'xlsx' })) }; };
    await page.setInputFiles('[data-test="chon-file-so-lieu"]', ghi(r)); await page.waitForSelector('[data-test="loi-excel"]');
    assert.match(await page.textContent('[data-test="loi-excel"]'), /Dòng 4.*số/s); assert.ok(await page.isDisabled('[data-test="nut-ghi-excel"]'));
    r[3][iTu] = '1'; await page.setInputFiles('[data-test="chon-file-so-lieu"]', ghi(r)); await page.waitForSelector('text=2 số liệu sẽ gửi'); await page.click('[data-test="nut-ghi-excel"]');
    await page.waitForSelector('text=Đã ghi 2 số liệu'); assert.deepEqual(mc.kho.SoLieuChiTieu.map((s) => [s.giaTri, s.cachNhap]), [[75, 'Excel'], [20, 'Excel']]);
  } finally { await dong(); }
});

test('theo dõi chỉ tiêu: giá trị, ngưỡng, tỷ lệ đạt, lọc chưa đạt; đơn vị xem được', async () => {
  const { page, url, dong, mc } = await san({ width: 1280, height: 860 });
  try {
    mc.kho.ChiTieu_TrongBo.push({ maTrongBo: 'X:1', maBo: 'X', maGoc: '1', tenNguyenVan: 'a', maChiTieu: 'CT-A', mucTieu: [{ giaiDoan: '2027', nguyenVan: '80', phep: '=', so: 80 }], tinhTrangHieuLuc: 'Còn hiệu lực', tinhTrang: 'Hoạt động' });
    mc.goiThang('soLieu.gui', { kyBaoCao: 'Q4-2026', ds: [{ maChiTieu: 'CT-A', maDauMoi: 'DV01', tuSo: 30, mauSo: 60 }] });
    await dangNhapMatKhau(page, url, 'vanphong'); await page.waitForSelector('[data-test="dieu-huong"]:not([hidden])');
    await page.goto(url + '/#/theo-doi-chi-tieu'); await page.waitForSelector('[data-test="bang-theo-doi"]');
    const t = await page.textContent('[data-test="bang-theo-doi"]'); assert.match(t, /50\s*%/); assert.match(t, /80.*2027/s); assert.match(t, /62,5/); assert.match(t, /Chưa đạt/);
    await page.click('[data-test="loc-dat"]'); await page.waitForSelector('text=Không có chỉ tiêu nào');
  } finally { await dong(); }
});

test('gộp chỉ tiêu chuẩn: quản trị gộp từ màn Bộ chỉ tiêu, bắt buộc lý do', async () => {
  const { page, url, dong, mc } = await san({ width: 1280, height: 860 });
  try {
    await dangNhapMatKhau(page, url); await page.waitForSelector('[data-test="dieu-huong"]:not([hidden])');
    await page.goto(url + '/#/chi-tieu'); await page.click('[data-test="tab-chuan"]'); await page.click('[data-test="bang-chuan"] tr[data-ma="CT-B"]');
    await page.click('[data-test="nut-gop"]'); await page.selectOption('[data-test="gop-vao"]', 'CT-A'); await page.fill('[data-test="gop-ly-do"]', 'cùng nội hàm'); await page.click('[data-test="nut-xac-nhan-gop"]');
    await page.waitForFunction(() => !document.querySelector('[data-test="bang-chuan"] tr[data-ma="CT-B"]') && document.querySelector('[data-test="bang-chuan"] tr[data-ma="CT-A"]'));
    assert.equal(mc.kho.DM_ChiTieu.find((c) => c.maChiTieu === 'CT-B').tinhTrang, 'Xóa mềm');
  } finally { await dong(); }
});
