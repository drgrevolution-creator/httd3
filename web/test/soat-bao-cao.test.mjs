// Lỗi giao diện do lần soát độc lập 12/2026 tìm ra, phần báo cáo kỳ, duyệt, bản báo cáo, cần nhắc, minh chứng.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { san, theBC, dien, ngay, KY } from './_sanSoat.mjs';

test('báo cáo kỳ: gửi xong một thẻ mà đọc lại bị đứt mạng thì nội dung thẻ khác vẫn còn', async () => {
  const { page, dong, mc, vao, nv, tin } = await san();
  try {
    const a = nv({ tenNhiemVu: 'Việc một' }), b = nv({ tenNhiemVu: 'Việc hai' }); await vao('vanphong', 'bao-cao-ky'); await theBC(page, a).waitFor(); await dien(theBC(page, a), 'Xong phần một'); await dien(theBC(page, b), 'Nội dung dài đang soạn');
    let dut = true; await page.route('**/api', (r) => (r.request().postDataJSON().action === 'baoCao.doc' && dut ? r.abort() : r.continue()));
    await theBC(page, a).locator('[data-test="nut-gui"]').click(); await tin(/Đã gửi 1 báo cáo.*chưa tải lại/); assert.equal(mc.kho.BaoCaoNhiemVu.length, 1); assert.equal(await theBC(page, b).locator('[data-test="bc-ket-qua"]').inputValue(), 'Nội dung dài đang soạn');
    dut = false; await theBC(page, b).locator('[data-test="nut-gui"]').click(); await page.waitForFunction(() => /2\s*\/\s*2/.test(document.querySelector('[data-test="tien-do-nop"]')?.textContent || '')); assert.equal(mc.kho.BaoCaoNhiemVu.length, 2);
  } finally { await dong(); }
});

test('bản báo cáo: gõ thêm trong lúc đang lưu thì vẫn ghi "Chưa lưu"; rời màn thì hỏi', async () => {
  const { page, dong, vao, nv } = await san();
  try {
    nv({ tenNhiemVu: 'Việc một' }); await vao('quantri', 'bao-cao'); await page.click('[data-test="nut-tao-bao-cao"]'); await page.click('[data-test="nut-sua-noi-dung"]');
    await page.route('**/api', async (r) => { if (r.request().postDataJSON().action === 'sinhBaoCao.luu') await new Promise((k) => setTimeout(k, 400)); return r.continue(); });
    await page.click('[data-test="nut-luu-bao-cao"]'); await page.locator('[data-test="o-noi-dung"]').press('End'); await page.locator('[data-test="o-noi-dung"]').pressSequentially(' thêm'); await page.waitForFunction(() => /Đã lưu báo cáo/.test(document.querySelector('[data-test="thong-bao"]')?.textContent || ''));
    assert.equal(await page.textContent('[data-test="trang-thai-luu"]'), 'Chưa lưu'); let hoi = ''; page.once('dialog', (d) => { hoi = d.message(); return d.dismiss(); }); await page.click('[data-test="menu-hom-nay"]'); await page.waitForFunction(() => location.hash === '#/bao-cao'); assert.match(hoi, /chưa lưu/);
    await page.click('[data-test="nut-luu-bao-cao"]'); await page.waitForFunction(() => document.querySelector('[data-test="trang-thai-luu"]').textContent === 'Đã lưu'); await page.click('[data-test="menu-hom-nay"]'); await page.waitForSelector('[data-test="man-hom-nay"]');
  } finally { await dong(); }
});

test('duyệt: đơn vị gửi lại bản mới sau khi người duyệt mở trang thì không duyệt nhầm, báo rõ và hiện bản mới', async () => {
  const { page, dong, mc, vao, nv, tin } = await san();
  try {
    const a = nv({ tenNhiemVu: 'Việc một' }), vp = { maNguoiDung: 'ND-0002', email: '', vaiTro: ['DONVI'], danhSachDonVi: ['DV01'] }; void vp;
    mc.goiThang('baoCao.gui', { kyBaoCao: KY, ds: [{ ma: a, donVi: 'DV01', trangThai: 'DANG_THUC_HIEN', phanTram: 30, ketQua: 'Bản đầu' }] }); await vao('quantri', 'duyet'); await page.click('[data-test="muc-duyet"] input'); 
    Object.assign(mc.kho.BaoCaoNhiemVu[0], { ketQua: 'Bản gửi lại', thoiDiem: '2099-01-01T00:00:00+07:00' }); await page.click('[data-test="nut-duyet"]'); await tin(/1 báo cáo.*gửi lại/); assert.equal(mc.kho.BaoCaoNhiemVu[0].trangThaiDuyet, 'CHO_DUYET');
    await page.waitForSelector('text=Bản gửi lại'); await page.click('[data-test="muc-duyet"] input'); await page.click('[data-test="nut-duyet"]'); await tin(/Đã duyệt 1/); assert.equal(mc.kho.BaoCaoNhiemVu[0].trangThaiDuyet, 'DA_DUYET');
  } finally { await dong(); }
});

test('báo cáo kỳ: gõ "45,5" được 45,5%; bản đã duyệt không sửa gì mà bấm Gửi lại thì không gửi', async () => {
  const { page, dong, mc, vao, nv, tin } = await san();
  try {
    const a = nv({ tenNhiemVu: 'Việc một' }); await vao('vanphong', 'bao-cao-ky'); await theBC(page, a).locator('[data-test="bc-trang-thai"]').selectOption('DANG_THUC_HIEN'); await theBC(page, a).locator('[data-test="bc-phan-tram"]').pressSequentially('45,5'); await theBC(page, a).locator('[data-test="bc-ket-qua"]').fill('Đã làm');
    await theBC(page, a).locator('[data-test="nut-gui"]').click(); await tin(/Đã gửi 1/); assert.equal(mc.kho.BaoCaoNhiemVu[0].phanTram, 45.5); mc.goiThang('baoCao.duyet', { ds: [mc.kho.BaoCaoNhiemVu[0].maBanGhi], quyetDinh: 'DUYET' });
    await page.reload(); await theBC(page, a).waitFor(); assert.equal(await theBC(page, a).locator('[data-test="bc-phan-tram"]').inputValue(), '45,5'); await theBC(page, a).locator('[data-test="nut-gui"]').click(); await tin(/chưa sửa gì/); assert.equal(mc.kho.BaoCaoNhiemVu[0].trangThaiDuyet, 'DA_DUYET');
  } finally { await dong(); }
});

test('cập nhật tiến độ nhiệm vụ: gõ "45,5" được 45,5%', async () => {
  const { page, dong, mc, vao, nv, tin } = await san();
  try {
    const a = nv({ tenNhiemVu: 'Việc một' }); await vao('quantri', 'nhiem-vu'); await page.click(`text=Việc một`); await page.click('[data-test="nut-cap-nhat"]'); await page.locator('[data-test="f-phan-tram"]').pressSequentially('45,5'); await page.click('[data-test="nut-luu-tien-do"]'); await tin(/Đã cập nhật tiến độ/); assert.equal(mc.kho.NhiemVu.find((n) => n.maNhiemVu === a).phanTram, 45.5);
  } finally { await dong(); }
});

test('cần nhắc: yêu cầu của lĩnh vực khác chỉ để xem, không có nút sửa', async () => {
  const { page, dong, mc, vao, nv } = await san();
  try {
    const a = nv({ tenNhiemVu: 'Việc CCHC', coQuanChuTri: 'DV03' }), b = nv({ tenNhiemVu: 'Việc của người khác', linhVucThucHien: 'KHCN', coQuanChuTri: 'DV02' });
    for (const [m, t] of [[a, 'Số liệu của tôi'], [b, 'Số liệu lĩnh vực khác']]) mc.goiThang('dauVao.luu', { banGhi: { maNhiemVu: m, dsDonVi: ['DV01'], noiDung: t, hanCungCap: ngay(1) } });
    await vao('cv', 'can-nhac'); await page.click('text=/Tất cả yêu cầu đầu vào/'); const muc = (t) => page.locator('[data-test="muc-tat-ca"]', { hasText: t });
    assert.equal(await muc('Số liệu của tôi').locator('[data-test="nut-da-nhan"]').count(), 1); await muc('Số liệu lĩnh vực khác').waitFor(); assert.equal(await muc('Số liệu lĩnh vực khác').locator('button').count(), 0);
  } finally { await dong(); }
});

test('đơn vị gửi ba file, file giữa lỗi: hai file kia vẫn lên, báo tên file hỏng; mục đã cung cấp vẫn xem và gửi thêm được', async () => {
  const { page, dong, mc, vao, nv, tin } = await san({ width: 390, height: 844 });
  try {
    const a = nv({ tenNhiemVu: 'Báo cáo quý' }), y = mc.goiThang('dauVao.luu', { banGhi: { maNhiemVu: a, dsDonVi: ['DV01'], noiDung: 'Danh sách tổ công nghệ số', hanCungCap: ngay(1) } }); void y;
    await vao('vanphong', 'can-nhac'); await page.waitForSelector('[data-test="muc-dau-vao"]'); await page.route('**/api', (r) => { const d = r.request().postDataJSON(); return d.action === 'minhChung.tai' && d.duLieu.tenFile === 'hai.pdf' ? r.fulfill({ json: { ok: false, loi: { ma: 'HE_THONG_BAN', thongBao: 'Hệ thống đang bận' } } }) : r.continue(); });
    const f = (t) => ({ name: t, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 ' + t) }); await page.setInputFiles('[data-test="muc-dau-vao"] [data-test="chon-file"]', ['mot.pdf', 'hai.pdf', 'ba.pdf'].map(f)); await tin(/hai\.pdf.*đang bận/);
    assert.deepEqual(mc.kho.MinhChung.map((m) => m.tenFile), ['mot.pdf', 'ba.pdf']); const da = page.locator('[data-test="muc-da-cung-cap"]'); await da.waitFor(); assert.match(await da.textContent(), /Danh sách tổ công nghệ số/); assert.match(await da.textContent(), /mot\.pdf[\s\S]*ba\.pdf|ba\.pdf[\s\S]*mot\.pdf/);
    await page.setInputFiles('[data-test="muc-da-cung-cap"] [data-test="chon-file"]', [f('bon.pdf')]); await tin(/Đã tải lên 1 file/); await page.waitForFunction(() => /bon\.pdf/.test(document.querySelector('[data-test="muc-da-cung-cap"]').textContent)); assert.equal(mc.kho.MinhChung.length, 3);
  } finally { await dong(); }
});

