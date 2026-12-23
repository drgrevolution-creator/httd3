// Màn Chuyển dữ liệu từ HTTD 2.0 và đặt mật khẩu tạm hàng loạt (giai đoạn 5).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moi, dangNhapMatKhau } from './_trinhDuyet.mjs';

// File HTTD 2.0 rút gọn (nội dung bịa): đủ mọi sheet để cả 14 bước chạy.
export function napNguon(mc) {
  const ss = mc.gia.G.SpreadsheetApp.create('HTTD_2_0_THU'), S = mc.T.ChuyenDoiThuan.SHEET, dl = {
    DM_KeHoach: [{ MaKH: 'KH09', SoKyHieu: '09/KH-UBND', NgayBanHanh: '08/01/2026', TrichYeu: 'Cải cách hành chính', LinhVuc: 'CCHC' }],
    '1_DM_VANBAN': [{ 'Mã VB': 'VB01', 'Số hiệu': '1266/QĐ-TTg', 'Ngày ban hành': '14/7/2026', 'Cấp ban hành': 'Thủ tướng Chính phủ', 'Trích yếu': 'Chiến lược chuyển đổi số', 'Tình trạng': 'Đã ban hành' }],
    '0A_TAIKHOAN': [{ 'Tên đăng nhập': 'dv02', 'Họ tên': 'Phòng Kinh tế', 'Vai trò': 'NHAPLIEU', 'Mã đầu mối': 'DV02', 'Trạng thái': 'Hoạt động' }],
    '2_DM_CHITIEU': [{ 'Mã chỉ tiêu': 'CPS-01', 'Tên chỉ tiêu': 'Tỷ lệ hồ sơ số hóa', 'Đơn vị tính': '%', 'Mức liên quan cấp xã': 'A', 'Đơn vị chủ trì tại xã': 'TTPVHCC', 'Tần suất theo dõi': 'Hằng quý' }],
    '2B_PHANCONG': [{ 'Mã chỉ tiêu': 'CPS-01', 'Tên chỉ tiêu': 'Tỷ lệ hồ sơ số hóa', 'Nhóm đầu mối nhập': 'XA', 'Số đầu mối phải nộp': 1, 'Cách tổng hợp': 'Đầu mối nhập trực tiếp', 'Đơn vị tính': '%' }],
    DM_NhiemVu: [{ Ma: 'NV01', MaKH: 'KH09', LinhVuc: 'CCHC', NoiDung: 'Kiểm tra CCHC', DonViChuTri: 'PVHXH', ThoiHan: '31/12/2026', TrangThai: 'Chưa triển khai' }, { Ma: 'NV02', MaKH: 'KH09', LinhVuc: 'XYZ', NoiDung: 'Dòng hỏng', DonViChuTri: 'PVHXH' }],
    CauHinh: [{ 'Khóa': 'SoNgayNhacHan', 'Giá trị': '7' }] };
  for (const ten of Object.keys(S)) { const cot = S[ten].split('|'); ss.insertSheet(ten).rows = [cot, ...(dl[ten] || []).map((r) => cot.map((c) => r[c] ?? ''))]; }
  return ss.getId();
}
async function vao(page, url, tuyen) { await dangNhapMatKhau(page, url, 'quantri'); await page.waitForSelector('[data-test="dieu-huong"]:not([hidden])'); await page.goto(url + '/#/' + tuyen); }
const dongBuoc = (page, ma) => page.locator(`[data-test="buoc-${ma}"]`);

test('chọn file cũ, chạy thử, chuyển tất cả từng bước, thấy lệch và lý do; điện thoại', async () => {
  const { page, url, dong, mc } = await moi({ width: 360, height: 740 });
  try {
    const id = napNguon(mc); await vao(page, url, 'quan-tri'); await page.click('[data-test="mo-chuyen-doi"]'); await page.waitForSelector('[data-test="man-chuyen-doi"]');
    assert.equal(await page.locator('[data-test="nut-chay-thu"]').isDisabled(), true); await page.fill('[data-test="o-nguon"]', 'https://docs.google.com/spreadsheets/d/khong-co/edit'); await page.click('[data-test="nut-dat-nguon"]');
    await page.waitForFunction(() => /Không mở được/.test(document.querySelector('[data-khoa="nguon"] .loi').textContent)); await page.fill('[data-test="o-nguon"]', `https://docs.google.com/spreadsheets/d/${id}/edit`); await page.click('[data-test="nut-dat-nguon"]');
    await page.waitForFunction(() => /HTTD_2_0_THU/.test(document.querySelector('[data-test="ten-nguon"]')?.textContent || ''));
    await page.click('[data-test="nut-chay-thu"]'); await page.waitForSelector('[data-test="buoc-nhiemVu"] .nhan-trang-thai'); assert.match(await dongBuoc(page, 'nhiemVu').innerText(), /Sẽ thêm\s*1/); assert.equal(mc.kho.NhiemVu.length, 0);
    page.on('dialog', (d) => d.accept()); await page.click('[data-test="nut-chuyen-tat-ca"]'); await page.waitForSelector('[data-test="xong-chuyen"]');
    assert.equal(mc.kho.NhiemVu[0].maNhiemVu, 'NV01'); assert.match(await dongBuoc(page, 'chiTieu').innerText(), /Đạt/); assert.match(await dongBuoc(page, 'nhiemVu').innerText(), /Lệch/); assert.match(await page.innerText('[data-test="xong-chuyen"]'), /13.*14/);
    await dongBuoc(page, 'nhiemVu').locator('button', { hasText: 'Chi tiết' }).click(); assert.match(await page.innerText('[data-test="tam-buoc"]'), /NV02[\s\S]*XYZ/); await page.click('[data-test="tam-buoc"] [aria-label="Đóng"]');
    await page.reload(); await page.waitForSelector('[data-test="buoc-nhiemVu"]'); assert.match(await dongBuoc(page, 'nhiemVu').innerText(), /Lệch/); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
  } finally { await dong(); }
});

test('một bước lỗi máy chủ thì dừng, nói rõ bước nào và chạy lại được', async () => {
  const { page, url, dong, mc } = await moi({ width: 1280, height: 800 });
  try {
    mc.goiThang('chuyenDoi.datNguon', { nguon: napNguon(mc) }); await vao(page, url, 'quan-tri/chuyen-doi'); await page.waitForSelector('[data-test="man-chuyen-doi"]'); let lan = 0;
    await page.route('**/api', (r) => { const d = r.request().postDataJSON(); return d.action === 'chuyenDoi.chay' && d.duLieu.buoc === 'chiTieu' && !lan++ ? r.fulfill({ json: { ok: false, loi: { ma: 'HE_THONG_BAN', thongBao: 'Hệ thống đang bận' } } }) : r.continue(); });
    page.on('dialog', (d) => d.accept()); await page.click('[data-test="nut-chuyen-tat-ca"]'); await page.waitForSelector('[data-test="loi-chuyen"]'); assert.match(await page.innerText('[data-test="loi-chuyen"]'), /Chỉ tiêu.*đang bận/); assert.equal(mc.kho.NhiemVu.length, 0);
    await page.click('[data-test="nut-chuyen-tat-ca"]'); await page.waitForSelector('[data-test="xong-chuyen"]'); assert.equal(mc.kho.NhiemVu.length, 1); assert.equal(mc.kho.DM_VanBan.length, 2);
  } finally { await dong(); }
});

test('dọn nhiệm vụ "[Thử]": xem danh sách rồi mới dọn', async () => {
  const { page, url, dong, mc } = await moi({ width: 390, height: 844 });
  try {
    for (const t of ['[Thử] Việc nháp', 'Việc thật']) mc.goiThang('nhiemVu.luu', { banGhi: { tenNhiemVu: t, linhVucThucHien: 'CCHC', nguon: 'THUONG_XUYEN', coQuanChuTri: 'DV03', thoiHanThucHien: '2026-12-30' } });
    await vao(page, url, 'quan-tri/chuyen-doi'); await page.click('[data-test="nut-xem-thu"]'); const tam = await page.innerText('[data-test="tam-don-thu"]'); assert.match(tam, /Việc nháp/); assert.doesNotMatch(tam, /Việc thật/);
    await page.click('[data-test="nut-don-thu"]'); await page.waitForFunction(() => /Không còn/.test(document.querySelector('[data-test="don-thu"]').textContent)); assert.deepEqual(mc.kho.NhiemVu.map((n) => n.tinhTrang), ['Xóa mềm', 'Hoạt động']);
  } finally { await dong(); }
});

test('đặt mật khẩu tạm hàng loạt: chọn người, chạy theo đợt, danh sách hiện một lần và sao chép được', async () => {
  const { page, url, dong, mc } = await moi({ width: 390, height: 844 });
  try {
    for (let i = 2; i <= 9; i++) mc.kho.DM_NguoiDung.push({ maNguoiDung: 'ND-000' + i, tenDangNhap: 'dv0' + i, hoTen: 'Đơn vị ' + i, email: '', vaiTro: ['DONVI'], danhSachDonVi: ['DV0' + i], matKhau: 'Abc12345', batBuocDoiMatKhau: true, soLanSai: 0, trangThai: i === 8 ? 'Khóa' : 'Hoạt động', tinhTrang: 'Hoạt động', lanDangNhapCuoi: i === 2 ? '2026-12-01T08:00:00+07:00' : '' });
    await vao(page, url, 'quan-tri'); await page.click('[data-test="nut-dat-lai-hang-loat"]'); await page.waitForSelector('[data-test="tam-hang-loat"]');
    const o = page.locator('[data-test="tam-hang-loat"] input[type="checkbox"][data-ma]'); assert.deepEqual(await o.evaluateAll((ds) => ds.map((x) => [x.dataset.ma, x.checked])), [['ND-0002', false], ['ND-0003', true], ['ND-0004', true], ['ND-0005', true], ['ND-0006', true], ['ND-0007', true], ['ND-0009', true]]);
    await page.click('[data-test="nut-chay-hang-loat"]'); await page.waitForSelector('[data-test="ds-mat-khau-tam"]'); const chu = await page.inputValue('[data-test="ds-mat-khau-tam"]'); assert.equal(chu.trim().split('\n').length, 6); assert.match(chu, /dv03\tĐơn vị 3\tDV03\tMoi/); assert.equal(mc.kho.DM_NguoiDung.find((u) => u.tenDangNhap === 'dv02').matKhau, 'Abc12345');
  } finally { await dong(); }
});
