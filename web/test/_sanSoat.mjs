// Dữ liệu và thao tác dùng chung cho các test soát độc lập phần nhập liệu.
import { moi, dangNhapMatKhau } from './_trinhDuyet.mjs';

export const KY = 'Q4-2026', TM = 'Cộng tử số / cộng mẫu số', DAI = 'Tenrấtdài' + 'x'.repeat(140);
export const ngay = (n) => new Date(Date.now() + 7 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const nguoi = (o) => ({ email: '', vaiTro: ['DONVI'], danhSachDonVi: ['DV01'], matKhau: 'Abc12345', batBuocDoiMatKhau: false, soLanSai: 0, trangThai: 'Hoạt động', tinhTrang: 'Hoạt động', ...o });
export async function san(vp = { width: 1280, height: 860 }) {
  const c = await moi(vp), g = c.mc.goiThang;
  c.mc.kho.CauHinh.find((x) => x.khoa === 'kyHienTai').giaTri = KY; c.mc.kho.DM_KyBaoCao.find((k) => k.maKy === KY).denNgay = '2099-12-31';
  c.mc.kho.DM_NguoiDung.push(nguoi({ maNguoiDung: 'ND-0002', tenDangNhap: 'vanphong', hoTen: 'Văn phòng' }), nguoi({ maNguoiDung: 'ND-0003', tenDangNhap: 'cv', hoTen: 'Chuyên viên CCHC', email: 'cv@test', vaiTro: ['CHUYENVIEN'], danhSachDonVi: ['DV03'], linhVucPhuTrach: ['CCHC'] }));
  c.nv = (o) => g('nhiemVu.luu', { banGhi: { linhVucThucHien: 'CCHC', thoiHanThucHien: '2030-12-31', nguon: 'THUONG_XUYEN', coQuanChuTri: 'DV01', ...o } }).nhiemVu.maNhiemVu;
  c.vao = async (ten, tuyen) => { await dangNhapMatKhau(c.page, c.url, ten); await c.page.waitForSelector('[data-test="dieu-huong"]:not([hidden])'); await c.page.goto(c.url + '/#/' + tuyen); };
  c.tin = (re) => c.page.waitForFunction((s) => new RegExp(s).test(document.querySelector('[data-test="thong-bao"]')?.textContent || ''), re.source);
  return c;
}
export function napSoLieu(mc, them = {}) {
  mc.kho.DM_ChiTieu.push({ maChiTieu: 'CT-A', tenChiTieu: 'Tỷ lệ hồ sơ trực tuyến', donViTinh: '%', chieuDanhGia: 'Càng cao càng tốt', loaiGiaTri: 'TY_LE', tinhTrang: 'Hoạt động' }, { maChiTieu: 'CT-B', tenChiTieu: 'Dung lượng dữ liệu đã số hóa', donViTinh: 'GB', chieuDanhGia: 'Càng cao càng tốt', tinhTrang: 'Hoạt động', ...them });
  mc.goiThang('soLieu.luuPhanCong', { banGhi: { maChiTieu: 'CT-A', nhomDauMoiNhap: ['DV'], cachTongHop: TM, cauHoiTuSo: 'Tử?', cauHoiMauSo: 'Mẫu?', donViTinh: '%' } });
  mc.goiThang('soLieu.luuPhanCong', { banGhi: { maChiTieu: 'CT-B', nhomDauMoiNhap: ['DV'], cachTongHop: 'Cộng dồn', cauHoiTuSo: 'Bao nhiêu GB?', donViTinh: 'GB' } });
}
export const theSL = (page, ma) => page.locator(`[data-test="the-so-lieu"][data-ma="${ma}"]`), theBC = (page, ma) => page.locator(`[data-test="the-bao-cao"][data-ma="${ma}"]`);
export async function dien(the, chu) { await the.locator('[data-test="bc-trang-thai"]').selectOption('DANG_THUC_HIEN'); await the.locator('[data-test="bc-phan-tram"]').fill('50'); await the.locator('[data-test="bc-ket-qua"]').fill(chu); }
