// Lỗi giao diện do lần soát độc lập 12/2026 tìm ra, phần khung: tấm trượt, phiên hết hạn, máy chủ lỗi, sao lưu, mật khẩu hàng loạt, chuyển dữ liệu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moi, dangNhapMatKhau } from './_trinhDuyet.mjs';
import { napNguon } from './_nguonHttd2.mjs';

const nguoi = (i, o) => ({ maNguoiDung: 'ND-000' + i, tenDangNhap: 'dv0' + i, hoTen: 'Đơn vị ' + i, email: '', vaiTro: ['DONVI'], danhSachDonVi: ['DV0' + i], matKhau: 'Abc12345', batBuocDoiMatKhau: false, soLanSai: 0, trangThai: 'Hoạt động', tinhTrang: 'Hoạt động', ...o });
async function san(vp = { width: 1280, height: 860 }) {
  const c = await moi(vp); c.loiTrang = []; c.page.on('pageerror', (e) => c.loiTrang.push(e.message));
  c.vao = async (tuyen, ten = 'quantri') => { await dangNhapMatKhau(c.page, c.url, ten); await c.page.waitForSelector('[data-test="dieu-huong"]:not([hidden])'); await c.page.goto(c.url + '/#/' + tuyen); };
  c.tin = (re) => c.page.waitForFunction((s) => new RegExp(s).test(document.querySelector('[data-test="thong-bao"]')?.textContent || ''), re.source);
  c.chan = (fn) => c.page.route('**/api', async (r) => { if (!(await fn(r.request().postDataJSON(), r))) await r.continue(); });
  return c;
}
const SAO_LUU_HONG = { json: { ok: true, duLieu: [{ tenFileGoc: 'HTTD3_NhatKy', ketQua: 'OK', ghiChu: '' }, { tenFileGoc: 'HTTD3_DuLieu', ketQua: 'LOI', ghiChu: 'Drive hết dung lượng' }] } };

test('chuyển dữ liệu: sao lưu hỏng một file thì dừng, nêu tên file, chưa chuyển gì', async () => {
  const { page, dong, mc, vao, chan } = await san();
  try {
    mc.goiThang('chuyenDoi.datNguon', { nguon: napNguon(mc) }); await vao('quan-tri/chuyen-doi'); await chan((d, r) => (d.action === 'lich.chayNgay' && r.fulfill(SAO_LUU_HONG).then(() => true))); page.on('dialog', (d) => d.accept());
    await page.click('[data-test="nut-chuyen-tat-ca"]'); await page.waitForSelector('[data-test="loi-chuyen"]'); assert.match(await page.innerText('[data-test="loi-chuyen"]'), /Chưa chuyển gì.*HTTD3_DuLieu.*Drive hết dung lượng/s); assert.equal(mc.kho.NhiemVu.length, 0); assert.equal(mc.kho.DoiChieuChuyenDoi.length, 0);
  } finally { await dong(); }
});

test('quản trị: "Chạy sao lưu ngay" có file hỏng thì báo lỗi, không báo xanh', async () => {
  const { page, dong, vao, chan, tin } = await san();
  try {
    await vao('quan-tri'); await chan((d, r) => (d.action === 'lich.chayNgay' && r.fulfill(SAO_LUU_HONG).then(() => true))); await page.click('[data-test="nut-chay-saoLuu"]'); await tin(/HTTD3_DuLieu.*Drive hết dung lượng/); assert.equal(await page.locator('[data-test="thong-bao"]').getAttribute('data-loai'), 'loi');
  } finally { await dong(); }
});

test('mật khẩu tạm hàng loạt: hiện dần, đợt mất phản hồi thì nêu tên và làm tiếp được, đóng thì hỏi, mở lại bỏ chọn người vừa đặt', async () => {
  const { page, dong, mc, vao, chan } = await san({ width: 390, height: 844 });
  try {
    for (let i = 2; i <= 9; i++) mc.kho.DM_NguoiDung.push(nguoi(i)); await vao('quan-tri'); let lan = 0; await chan(async (d, r) => { if (d.action !== 'nguoiDung.datLaiHangLoat' || ++lan !== 2) return false; await r.fetch(); await r.abort(); return true; });
    await page.click('[data-test="nut-dat-lai-hang-loat"]'); await page.click('[data-test="nut-chay-hang-loat"]'); await page.waitForSelector('[data-test="chua-ro"]'); const ds = page.locator('[data-test="ds-mat-khau-tam"]'); assert.equal((await ds.inputValue()).trim().split('\n').length, 5);
    assert.match(await page.innerText('[data-test="chua-ro"]'), /dv07[\s\S]*dv08[\s\S]*dv09/); assert.doesNotMatch(await page.innerText('[data-test="chua-ro"]'), /dv06/);
    let hoi = 0; const tuChoi = (d) => { hoi++; return d.dismiss(); }; page.on('dialog', tuChoi); await page.click('[data-test="tam-ds-mat-khau"] [aria-label="Đóng"]'); assert.equal(hoi, 1); assert.ok(await ds.isVisible());
    await page.evaluate(() => { location.hash = '#/hom-nay'; }); await page.waitForFunction(() => location.hash === '#/quan-tri'); assert.equal(hoi, 2); assert.ok(await ds.isVisible(), 'nút Quay lại cũng hỏi');
    await page.click('[data-test="nut-lam-tiep"]'); await page.waitForSelector('[data-test="xong-hang-loat"]'); const dong8 = (await ds.inputValue()).trim().split('\n'); assert.equal(dong8.length, 8);
    for (const x of dong8) { const [ten, , , mk] = x.split('\t'); assert.equal(mc.kho.DM_NguoiDung.find((u) => u.tenDangNhap === ten).matKhau, mk, 'mật khẩu trong danh sách là mật khẩu đang dùng'); }
    await page.click('text=Đã ghi lại, đóng'); assert.equal(hoi, 2); await page.click('[data-test="nut-dat-lai-hang-loat"]'); await page.waitForSelector('[data-test="tam-hang-loat"]'); assert.equal(await page.locator('[data-test="tam-hang-loat"] input[data-ma]:checked').count(), 0); assert.match(await page.innerText('[data-test="tam-hang-loat"]'), /vừa đặt/);
  } finally { await dong(); }
});

async function hetHan(page) {
  await page.waitForSelector('[data-test="vung-suc-khoe"] .nhan-trang-thai'); await page.evaluate(() => localStorage.setItem('httd3.phien', 'het'));
  for (const [o, v] of [['mat-khau-cu', 'Abc12345'], ['mat-khau-moi', 'Xyz98765'], ['mat-khau-lai', 'Xyz98765']]) await page.fill(`[data-test="${o}"]`, v); await page.click('[data-test="nut-doi-mat-khau"]'); await page.waitForSelector('[data-test="tam-truot-dang-nhap"]');
}
test('phiên hết hạn: đóng tấm "Đăng nhập lại" thì nút đang chờ mở lại và báo lỗi, không treo', async () => {
  const { page, dong, vao, tin } = await san();
  try {
    await vao('quan-tri'); await hetHan(page); await page.click('[data-test="tam-truot-dang-nhap"] [aria-label="Đóng"]'); await tin(/hết hạn/); assert.equal(await page.isDisabled('[data-test="nut-doi-mat-khau"]'), false); assert.equal(await page.inputValue('[data-test="mat-khau-moi"]'), 'Xyz98765');
    await page.click('[data-test="nut-doi-mat-khau"]'); await page.waitForSelector('[data-test="tam-truot-dang-nhap"]');
  } finally { await dong(); }
});
test('phiên hết hạn: người khác đăng nhập vào thì không gửi thay việc dở của người trước, trang vẽ lại theo người mới', async () => {
  const { page, dong, mc, vao } = await san();
  try {
    mc.kho.DM_NguoiDung.push(nguoi(2)); await vao('quan-tri'); await hetHan(page); const goi = []; page.on('request', (r) => { if (r.method() === 'POST') goi.push(r.postDataJSON().action); });
    await page.fill('[data-test="tam-truot-dang-nhap"] [data-test="ten-dang-nhap"]', 'dv02'); await page.fill('[data-test="tam-truot-dang-nhap"] [data-test="mat-khau"]', 'Abc12345'); await page.click('[data-test="tam-truot-dang-nhap"] [data-test="nut-dang-nhap"]');
    await page.waitForFunction(() => /Đơn vị 2/.test(document.querySelector('.dau-muc')?.textContent || '')); assert.ok(!goi.includes('xacThuc.doiMatKhau')); assert.equal(mc.kho.DM_NguoiDung.find((u) => u.tenDangNhap === 'dv02').matKhau, 'Abc12345'); assert.equal(await page.locator('[data-test="menu-danh-muc"]').count(), 0); assert.equal(await page.inputValue('[data-test="mat-khau-moi"]'), '');
  } finally { await dong(); }
});

test('máy chủ trả trang HTML thay vì dữ liệu: nói đúng nguyên nhân, không đổ cho mạng', async () => {
  const { page, dong, vao, chan } = await san();
  try {
    await vao('hom-nay'); await chan((d, r) => (d.action === 'nhiemVu.doc' && r.fulfill({ contentType: 'text/html', body: '<html>Service invoked too many times</html>' }).then(() => true))); await page.click('[data-test="menu-nhiem-vu"]'); await page.waitForSelector('#noi-dung .loi, #noi-dung .rong');
    const chu = await page.innerText('#noi-dung'); assert.match(chu, /Máy chủ trả về/); assert.doesNotMatch(chu, /Kiểm tra mạng/);
  } finally { await dong(); }
});

test('tấm trượt: bôi đen chữ kéo ra ngoài không làm đóng; bấm nền, phím Esc thì đóng, đang gõ dở thì hỏi', async () => {
  const { page, dong, vao } = await san();
  try {
    await vao('can-nhac'); const mo = async () => { await page.click('[data-test="nut-them-dau-vao"]'); await page.waitForSelector('[data-test="bieu-mau-dau-vao"]'); }, con = () => page.isVisible('#tam-truot'); await mo(); await page.waitForTimeout(250);
    const b = await page.locator('[data-test="dv-noi-dung"]').boundingBox(); await page.mouse.move(b.x + 40, b.y + 20); await page.mouse.down(); await page.mouse.move(100, b.y + 20, { steps: 4 }); await page.mouse.up(); assert.ok(await con(), 'kéo chuột từ trong ra không đóng');
    await page.keyboard.press('Escape'); assert.equal(await con(), false, 'Esc đóng'); await mo(); await page.mouse.click(100, 300); assert.equal(await con(), false, 'bấm nền đóng');
    await mo(); await page.fill('[data-test="dv-noi-dung"]', 'Đang gõ'); let hoi = 0; page.on('dialog', (d) => { hoi++; return d.dismiss(); }); await page.keyboard.press('Escape'); await page.mouse.click(100, 300); assert.equal(hoi, 2); assert.equal(await page.inputValue('[data-test="dv-noi-dung"]'), 'Đang gõ');
  } finally { await dong(); }
});

test('chuyển dữ liệu: "Chạy lại" gặp lỗi máy chủ thì báo gọn, không sinh lỗi trang, không hai dấu chấm', async () => {
  const { page, dong, mc, vao, chan, loiTrang } = await san();
  try {
    mc.goiThang('chuyenDoi.datNguon', { nguon: napNguon(mc) }); for (const b of mc.goiThang('chuyenDoi.doc').buoc) mc.goiThang('chuyenDoi.chay', { buoc: b.ma }); await vao('quan-tri/chuyen-doi'); await chan((d, r) => (d.action === 'chuyenDoi.chay' && r.fulfill({ json: { ok: false, loi: { ma: 'HE_THONG_BAN', thongBao: 'Hệ thống đang bận, thử lại sau.' } } }).then(() => true)));
    await page.locator('[data-test="buoc-nhiemVu"] button', { hasText: 'Chạy lại' }).click(); await page.waitForSelector('[data-test="loi-chuyen"]'); assert.doesNotMatch(await page.innerText('[data-test="loi-chuyen"]'), /\.\./); await page.waitForTimeout(100); assert.deepEqual(loiTrang, []);
  } finally { await dong(); }
});

test('chuyển dữ liệu: có số liệu, phân công nhập trước thì cho chọn dọn cả phần đó, dọn rồi nhắc chạy lại bước liên quan', async () => {
  const { page, dong, mc, vao, tin } = await san({ width: 390, height: 844 });
  try {
    mc.kho.DM_ChiTieu.push({ maChiTieu: 'CT-A', tenChiTieu: 'Tỷ lệ A', donViTinh: '%', loaiGiaTri: 'TY_LE', tinhTrang: 'Hoạt động' }); mc.goiThang('soLieu.luuPhanCong', { banGhi: { maChiTieu: 'CT-A', nhomDauMoiNhap: ['DV'], cachTongHop: 'Cộng tử số / cộng mẫu số', cauHoiTuSo: 'a', cauHoiMauSo: 'b', donViTinh: '%' } }); mc.goiThang('soLieu.gui', { kyBaoCao: 'Q4-2026', ds: [{ maChiTieu: 'CT-A', maDauMoi: 'DV01', tuSo: 1, mauSo: 2 }] });
    await vao('quan-tri/chuyen-doi'); assert.match(await page.innerText('[data-test="don-thu"]'), /\d+ dòng số liệu, phân công/); await page.click('[data-test="nut-xem-thu"]'); assert.equal(await page.isDisabled('[data-test="nut-don-thu"]'), true, 'chưa chọn gì để dọn');
    await page.check('[data-test="chon-don-so-lieu"]'); await page.click('[data-test="nut-don-thu"]'); await tin(/Đã dọn.*số liệu, phân công/); assert.deepEqual([...new Set(mc.kho.SoLieuChiTieu.concat(mc.kho.ChiTieu_PhanCong).map((r) => r.tinhTrang))], ['Xóa mềm']); assert.match(await page.innerText('[data-test="don-thu"]'), /Không còn/);
  } finally { await dong(); }
});
