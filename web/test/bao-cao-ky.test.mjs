import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moi, dangNhapMatKhau } from './_trinhDuyet.mjs';

const KY = 'Q4-2026';
function napSan(mc) {
  const t = (o) => mc.goiThang('nhiemVu.luu', { banGhi: { linhVucThucHien: 'CCHC', thoiHanThucHien: '2030-12-31', nguon: 'THUONG_XUYEN', coQuanChuTri: 'DV01', ...o } }).nhiemVu.maNhiemVu;
  const a = t({ tenNhiemVu: 'Số hóa hồ sơ', coQuanPhoiHop: ['DV03'] }), b = t({ tenNhiemVu: 'Rà soát thủ tục' }), c = t({ tenNhiemVu: 'Việc của Phòng Kinh tế', coQuanChuTri: 'DV02' });
  mc.kho.DM_NguoiDung.push({ maNguoiDung: 'ND-0002', tenDangNhap: 'vanphong', hoTen: 'Văn phòng', email: 'vp@test', vaiTro: ['DONVI'], danhSachDonVi: ['DV01'], matKhau: 'Abc12345', batBuocDoiMatKhau: false, trangThai: 'Hoạt động', tinhTrang: 'Hoạt động' });
  mc.kho.DM_NguoiDung.push({ maNguoiDung: 'ND-0003', tenDangNhap: 'lanhdao', hoTen: 'Lãnh đạo', email: 'ld@test', vaiTro: ['LANHDAO'], danhSachDonVi: [], matKhau: 'Abc12345', batBuocDoiMatKhau: false, trangThai: 'Hoạt động', tinhTrang: 'Hoạt động' });
  mc.kho.CauHinh.find((x) => x.khoa === 'kyHienTai').giaTri = KY;
  mc.kho.DM_KyBaoCao.find((k) => k.maKy === KY).denNgay = '2099-12-31';   // giữ kỳ thử luôn còn hiệu lực
  return { a, b, c };
}

test('đơn vị (điện thoại): thấy việc của mình, gửi báo cáo, gửi thiếu thì báo lỗi đúng ô, trả lại thì thấy lý do', async () => {
  const { page, url, dong, mc } = await moi({ width: 360, height: 740 });
  try {
    const { a, b } = napSan(mc);
    await dangNhapMatKhau(page, url, 'vanphong'); await page.waitForSelector('[data-test="man-hom-nay"]');
    await page.goto(url + '/#/bao-cao-ky'); await page.waitForSelector('[data-test="man-bao-cao-ky"]');
    await page.waitForSelector(`[data-test="the-bao-cao"][data-ma="${a}"]`);
    assert.equal(await page.locator('[data-test="the-bao-cao"]').count(), 2);
    assert.match(await page.textContent('[data-test="tien-do-nop"]'), /0\s*\/\s*2/);
    const the = page.locator(`[data-test="the-bao-cao"][data-ma="${a}"]`);
    await the.locator('[data-test="bc-trang-thai"]').selectOption('DANG_THUC_HIEN');
    await the.locator('[data-test="nut-gui"]').click();
    await the.locator('.truong.co-loi[data-khoa="ketQua"]').waitFor();
    assert.equal(mc.kho.BaoCaoNhiemVu.length, 0);
    await the.locator('[data-test="bc-phan-tram"]').fill('45'); await the.locator('[data-test="bc-ket-qua"]').fill('Đã số hóa 450 hồ sơ');
    await the.locator('[data-test="nut-gui"]').click();
    await page.waitForFunction((m) => /Chờ duyệt/.test(document.querySelector(`[data-ma="${m}"] .nhan-trang-thai`)?.textContent || ''), a);
    assert.match(await page.textContent('[data-test="tien-do-nop"]'), /1\s*\/\s*2/);
    assert.equal(mc.kho.BaoCaoNhiemVu[0].phanTram, 45);
    mc.goiThang('baoCao.duyet', { ds: [mc.kho.BaoCaoNhiemVu[0].maBanGhi], quyetDinh: 'TRA_LAI', ghiChu: 'Bổ sung danh sách' });
    await page.goto(url + '/#/hom-nay'); await page.goto(url + '/#/bao-cao-ky');
    await page.waitForSelector(`[data-ma="${a}"] [data-test="ly-do-tra-lai"]`);
    assert.match(await page.textContent(`[data-ma="${a}"] [data-test="ly-do-tra-lai"]`), /Bổ sung danh sách/);
    assert.equal(await page.inputValue(`[data-ma="${a}"] [data-test="bc-ket-qua"]`), 'Đã số hóa 450 hồ sơ', 'giữ nội dung cũ để sửa');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'không tràn ngang');
    void b;
  } finally { await dong(); }
});

test('gửi nhiều báo cáo một lần', async () => {
  const { page, url, dong, mc } = await moi({ width: 1280, height: 900 });
  try {
    napSan(mc);
    await dangNhapMatKhau(page, url, 'vanphong'); await page.waitForSelector('[data-test="man-hom-nay"]');
    await page.goto(url + '/#/bao-cao-ky'); await page.waitForSelector('[data-test="the-bao-cao"]');
    for (const i of [0, 1]) {
      const t = page.locator('[data-test="the-bao-cao"]').nth(i);
      await t.locator('[data-test="bc-trang-thai"]').selectOption('DANG_THUC_HIEN'); await t.locator('[data-test="bc-phan-tram"]').fill('50'); await t.locator('[data-test="bc-ket-qua"]').fill('Kết quả ' + i);
    }
    assert.match(await page.textContent('[data-test="nut-gui-tat-ca"]'), /2/);
    await page.click('[data-test="nut-gui-tat-ca"]');
    await page.waitForFunction(() => /2\s*\/\s*2/.test(document.querySelector('[data-test="tien-do-nop"]')?.textContent || ''));
    assert.equal(mc.kho.BaoCaoNhiemVu.length, 2);
  } finally { await dong(); }
});

test('duyệt: duyệt nhiều mục, trả lại bắt buộc lý do, tổng hợp theo nhiệm vụ và theo đơn vị', async () => {
  const { page, url, dong, mc } = await moi({ width: 1280, height: 900 });
  try {
    const { a, b } = napSan(mc);
    mc.goiThang('baoCao.gui', { kyBaoCao: KY, ds: [{ ma: a, donVi: 'DV01', trangThai: 'DANG_THUC_HIEN', phanTram: 70, ketQua: 'Xong bước 1' }, { ma: b, donVi: 'DV01', trangThai: 'HOAN_THANH', phanTram: 100, ketQua: 'Xong' }] });
    await dangNhapMatKhau(page, url); await page.waitForSelector('[data-test="dieu-huong"]:not([hidden])');
    await page.goto(url + '/#/duyet'); await page.waitForSelector('[data-test="man-duyet"]');
    await page.waitForSelector('[data-test="muc-duyet"]');
    assert.equal(await page.locator('[data-test="muc-duyet"]').count(), 2);
    assert.equal(await page.isDisabled('[data-test="nut-duyet"]'), true);
    await page.locator(`[data-test="muc-duyet"][data-ma="${b}"] input[type="checkbox"]`).check();
    await page.click('[data-test="nut-duyet"]');
    await page.waitForFunction(() => document.querySelectorAll('[data-test="muc-duyet"]').length === 1);
    assert.equal(mc.kho.NhiemVu.find((n) => n.maNhiemVu === b).trangThai, 'HOAN_THANH');
    await page.locator('[data-test="muc-duyet"] input[type="checkbox"]').check();
    await page.click('[data-test="nut-tra-lai"]'); await page.waitForSelector('[data-test="o-ly-do"]');
    assert.equal(await page.isDisabled('[data-test="nut-xac-nhan-tra-lai"]'), true);
    await page.fill('[data-test="o-ly-do"]', 'Thiếu phụ lục'); await page.click('[data-test="nut-xac-nhan-tra-lai"]');
    await page.waitForFunction(() => document.querySelectorAll('[data-test="muc-duyet"]').length === 0);
    assert.equal(mc.kho.BaoCaoNhiemVu.find((x) => x.ma === a).trangThaiDuyet, 'TRA_LAI');
    await page.click('[data-test="tab-tong-hop"]'); await page.waitForSelector('[data-test="bang-tong-hop"]');
    assert.match(await page.textContent('[data-test="bang-tong-hop"]'), /Rà soát thủ tục/);
    assert.match(await page.textContent('[data-test="bang-don-vi"]'), /VP/);
  } finally { await dong(); }
});

test('lãnh đạo xem tổng hợp, không có nút duyệt; đơn vị không vào được màn Duyệt', async () => {
  const { page, url, dong, mc } = await moi({ width: 1280, height: 900 });
  try {
    napSan(mc);
    await dangNhapMatKhau(page, url, 'lanhdao'); await page.waitForSelector('[data-test="man-hom-nay"]');
    await page.goto(url + '/#/duyet'); await page.waitForSelector('[data-test="bang-tong-hop"]');
    assert.equal(await page.locator('[data-test="nut-duyet"]').count(), 0);
    assert.equal(await page.locator('[data-test="menu-bao-cao-ky"]').count(), 0);
  } finally { await dong(); }
});

test('đơn vị nhiều nhiệm vụ (điện thoại): danh sách thu gọn, chủ trì trước, lọc và tìm không mất nội dung đang gõ', async () => {
  const { page, url, dong, mc } = await moi({ width: 360, height: 740 });
  try {
    napSan(mc);
    for (let i = 1; i <= 8; i++) mc.goiThang('nhiemVu.luu', { banGhi: { tenNhiemVu: 'Phối hợp việc ' + i, linhVucThucHien: 'CCHC', thoiHanThucHien: '2030-01-0' + i, nguon: 'THUONG_XUYEN', coQuanChuTri: 'DV02', coQuanPhoiHop: ['DV01'] } });
    await dangNhapMatKhau(page, url, 'vanphong'); await page.waitForSelector('[data-test="man-hom-nay"]');
    await page.goto(url + '/#/bao-cao-ky'); await page.waitForSelector('[data-test="the-bao-cao"]');
    const the = page.locator('[data-test="the-bao-cao"]'), hien = () => page.locator('[data-test="the-bao-cao"]:visible').count();
    assert.equal(await hien(), 10); assert.equal(await page.locator('[data-test="bc-ket-qua"]:visible').count(), 0, 'biểu mẫu thu gọn');
    assert.match(await the.nth(0).innerText(), /Chủ trì/); assert.match(await the.nth(1).innerText(), /Chủ trì/); assert.match(await the.nth(2).innerText(), /Phối hợp/);
    await the.nth(0).locator('[data-test="nut-mo-the"]').click(); await the.nth(0).locator('[data-test="bc-ket-qua"]').fill('Đang gõ dở');
    await page.selectOption('[data-test="loc-vai-tro"]', 'Phối hợp'); assert.equal(await hien(), 8);
    await page.fill('[data-test="o-tim"]', 'viec 3'); assert.equal(await hien(), 1, 'tìm không cần dấu');
    await page.fill('[data-test="o-tim"]', 'không có'); assert.equal(await hien(), 0); assert.ok(await page.locator('[data-test="loc-rong"]').isVisible());
    await page.fill('[data-test="o-tim"]', ''); await page.selectOption('[data-test="loc-vai-tro"]', ''); assert.equal(await hien(), 10);
    assert.equal(await the.nth(0).locator('[data-test="bc-ket-qua"]').inputValue(), 'Đang gõ dở');
    // Gửi một mục: danh sách tải lại, giữ bộ lọc
    await page.selectOption('[data-test="loc-tinh-trang"]', 'CHUA'); const t = the.nth(0);
    await t.locator('[data-test="bc-trang-thai"]').selectOption('DANG_THUC_HIEN'); await t.locator('[data-test="bc-phan-tram"]').fill('50'); await t.locator('[data-test="nut-gui"]').click();
    await page.waitForFunction(() => /1\s*\/\s*10/.test(document.querySelector('[data-test="tien-do-nop"]')?.textContent || '')); assert.equal(await hien(), 9);
    assert.equal(await page.inputValue('[data-test="loc-tinh-trang"]'), 'CHUA');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'không tràn ngang');
  } finally { await dong(); }
});
