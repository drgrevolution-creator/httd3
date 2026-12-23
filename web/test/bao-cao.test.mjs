import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { moi, dangNhapMatKhau } from './_trinhDuyet.mjs';

function napSan(mc) {
  const t = (o) => mc.goiThang('nhiemVu.luu', { banGhi: { linhVucThucHien: 'CCHC', nguon: 'THUONG_XUYEN', coQuanChuTri: 'DV01', ...o } }).nhiemVu.maNhiemVu;
  const a = t({ tenNhiemVu: 'Công văn triển khai <Đề án 06> & CCHC', thoiHanThucHien: '2026-12-22', loaiSanPham: 'cong_van' }); t({ tenNhiemVu: 'Việc quá hạn', thoiHanThucHien: '2026-12-01' });
  Object.assign(mc.kho.NhiemVu.find((n) => n.maNhiemVu === a), { trangThai: 'HOAN_THANH', hoanThanhLuc: '2026-12-22T09:00:00+07:00' });
}
async function vao(page, url, ten, tuyen) { await dangNhapMatKhau(page, url, ten); await page.waitForSelector('[data-test="dieu-huong"]:not([hidden])'); await page.goto(url + '/#/' + tuyen); }
async function docx(page, dich) { const [tai] = await Promise.all([page.waitForEvent('download'), page.click('[data-test="nut-tai-docx"]')]); await tai.saveAs(dich); return tai.suggestedFilename(); }
const doc = (f) => execFileSync('python3', ['-I', '-c', 'import sys,json,zipfile,docx\nz=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None\nd=docx.Document(sys.argv[1]); s=d.sections[0]\nprint(json.dumps({"p":[p.text for p in d.paragraphs],"t":[[[c.text for c in r.cells] for r in t.rows] for t in d.tables],"le":[s.left_margin.twips,s.right_margin.twips,s.top_margin.twips,s.bottom_margin.twips],"xml":z.read("word/document.xml").decode()}))', f], { encoding: 'utf8', maxBuffer: 1e8 });

test('lập báo cáo tuần trên điện thoại: tạo, xem trước, sửa, lưu, mở lại', async () => {
  const { page, url, dong, mc } = await moi({ width: 360, height: 740 });
  try {
    napSan(mc); await page.clock.setFixedTime(new Date('2026-12-23T08:00:00+07:00')); await vao(page, url, 'quantri', 'bao-cao'); await page.waitForSelector('[data-test="man-bao-cao"]');
    await page.selectOption('[data-test="bcs-loai"]', 'TUY_CHON'); await page.fill('[data-test="bcs-tu-ngay"]', '2026-12-19'); await page.fill('[data-test="bcs-den-ngay"]', '2026-12-25'); await page.click('[data-test="nut-tao-bao-cao"]');
    await page.waitForSelector('[data-test="xem-truoc"]'); const x = await page.textContent('[data-test="xem-truoc"]'); assert.match(x, /Công văn triển khai <Đề án 06> & CCHC/); assert.match(x, /Việc quá hạn/); assert.ok(await page.locator('[data-test="xem-truoc"] mark').count() > 0, 'chỗ [Điền] được tô');
    await page.click('[data-test="nut-sua-noi-dung"]'); const o = page.locator('[data-test="o-noi-dung"]'); await o.fill((await o.inputValue()) + '\n- Ý thêm tay'); await page.fill('[data-test="o-tieu-de"]', 'Kết quả tuần 51');
    await page.click('[data-test="nut-xem-truoc"]'); assert.match(await page.textContent('[data-test="xem-truoc"]'), /Ý thêm tay/);
    await page.click('[data-test="nut-luu-bao-cao"]'); await page.waitForSelector('[data-loai="thanh-cong"]'); assert.equal(mc.kho.BaoCaoDaSinh.length, 1);
    await page.click('[data-test="nut-ve-danh-sach"]'); await page.click('[data-test="muc-bao-cao"] [data-test="nut-mo-bao-cao"]'); await page.waitForSelector('[data-test="xem-truoc"]'); assert.match(await page.textContent('[data-test="xem-truoc"]'), /Ý thêm tay/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  } finally { await dong(); }
});

test('tải .docx: mở được bằng python-docx, đúng lề, Quốc hiệu, nơi nhận, bảng nhiệm vụ, ký tự đặc biệt', async () => {
  const { page, url, dong, mc } = await moi({ width: 1280, height: 860 });
  try {
    napSan(mc); await vao(page, url, 'quantri', 'bao-cao'); await page.selectOption('[data-test="bcs-loai"]', 'QUY'); await page.selectOption('[data-test="bcs-ky"]', 'Q4-2026'); await page.click('[data-test="nut-tao-bao-cao"]'); await page.waitForSelector('[data-test="xem-truoc"] table');
    const f = `/tmp/httd3-bc-${process.pid}.docx`; assert.match(await docx(page, f), /\.docx$/); const d = JSON.parse(doc(f)); fs.rmSync(f);
    assert.deepEqual(d.le, [1701, 1134, 1134, 1134]); assert.ok(d.p.includes('BÁO CÁO')); assert.ok(d.p.some((p) => /quý IV\/2026/i.test(p))); assert.ok(d.p.some((p) => /^I\. TÌNH HÌNH CHUNG/.test(p)));
    const dau = JSON.stringify(d.t[0]); assert.match(dau, /CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM/); assert.match(dau, /Độc lập - Tự do - Hạnh phúc/); assert.match(dau, /PHƯỚC HẢI/); assert.match(dau, /Số:/);
    assert.match(JSON.stringify(d.t[d.t.length - 1]), /Nơi nhận:.*Lưu: VT/); assert.ok(d.t.some((t) => t[0][1] === 'Nhiệm vụ' && t.some((r) => r[1] === 'Công văn triển khai <Đề án 06> & CCHC'))); assert.match(d.xml, /w:tblHeader/); assert.match(d.xml, /w:highlight w:val="yellow"/);
    // Bỏ phần đầu, phần cuối: chỉ còn nội dung.
    await page.uncheck('[data-test="chon-the-thuc"]'); await docx(page, f); const k = JSON.parse(doc(f)); fs.rmSync(f); assert.doesNotMatch(JSON.stringify(k.t), /CỘNG HÒA|Nơi nhận/);
  } finally { await dong(); }
});

test('đơn vị: lập được báo cáo phần của mình, không có lựa chọn chỉ tiêu và không thấy báo cáo người khác', async () => {
  const { page, url, dong, mc } = await moi({ width: 360, height: 740 });
  try {
    napSan(mc); mc.goiThang('sinhBaoCao.luu', { banGhi: { loai: 'TUAN', tuNgay: '2026-12-19', denNgay: '2026-12-25', tieuDe: 'Của quản trị', noiDung: 'x' } });
    mc.kho.DM_NguoiDung.push({ maNguoiDung: 'ND-0002', tenDangNhap: 'ktxa', hoTen: 'KT', email: 'kt@test', vaiTro: ['DONVI'], danhSachDonVi: ['DV02'], matKhau: 'Abc12345', batBuocDoiMatKhau: false, soLanSai: 0, trangThai: 'Hoạt động', tinhTrang: 'Hoạt động' });
    await vao(page, url, 'ktxa', 'bao-cao'); await page.waitForSelector('[data-test="bcs-loai"]'); assert.equal(await page.locator('[data-test="muc-bao-cao"]').count(), 0); assert.equal(await page.locator('[data-test="bcs-chi-tieu"]').count(), 0);
    await page.click('[data-test="nut-tao-bao-cao"]'); await page.waitForSelector('[data-test="xem-truoc"]'); assert.doesNotMatch(await page.textContent('[data-test="xem-truoc"]'), /Việc quá hạn/);
  } finally { await dong(); }
});
