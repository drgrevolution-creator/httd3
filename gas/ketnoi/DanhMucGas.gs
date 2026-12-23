/**
 * DanhMucGas — handler danh mục chung, người dùng và nhật ký.
 */
var DanhMucGas = (function () {
  // Tham chiếu LƯỜI tới KhoDuLieu: Apps Script nạp file theo thứ tự tên, KhoDuLieu có thể chưa tồn tại lúc file này nạp.
  function _loi(ma, thongBao, chiTiet) { return KhoDuLieu._loi(ma, thongBao, chiTiet); }
  var COT_KHONG_NHAN = { taoLuc: 1, taoBoi: 1, capNhatLuc: 1, capNhatBoi: 1, tinhTrang: 1, matKhauBam: 1, muoi: 1, phienBanBam: 1, soLanSai: 1, khoaDen: 1, lanDangNhapCuoi: 1, __dong: 1 };

  // Chỉ cho phép bảng nhóm danh mục; người dùng đi qua nguoiDung.*
  function _bangDanhMuc(bang) {
    var b = SoDo.BANG[bang];
    if (!b || b.nhom !== 'danhmuc') throw _loi('KHONG_TIM_THAY', 'Không có danh mục ' + bang);
    if (bang === 'DM_NguoiDung') throw _loi('KHONG_CO_QUYEN', 'Người dùng quản lý qua màn Quản trị');
    return b;
  }
  // Bỏ các cột hệ thống/nhạy cảm từ dữ liệu trang gửi lên.
  function _loc(o) { var r = {}; Object.keys(o || {}).forEach(function (k) { if (!COT_KHONG_NHAN[k]) r[k] = o[k]; }); return r; }
  function _anDS(bang, ds) { return ds.map(function (r) { return Bang.anCotNhayCam(bang, r); }); }

  // Đơn vị, lĩnh vực, chương trình đổi → bật cờ để lịch hộp chờ chép lại sheet DanhMuc ở lần chạy kế tiếp (đợt 2d).
  var BANG_HOP_CHO = { DM_DonVi: 1, DM_LinhVuc: 1, DM_ChuongTrinh: 1 };
  function _danhDauHopCho(bang) { if (BANG_HOP_CHO[bang]) PropertiesService.getScriptProperties().setProperty('HOP_CHO_DANH_MUC_CU', '1'); }
  function danhMucDoc(d) { _bangDanhMuc(d.bang); return _anDS(d.bang, KhoDuLieu.docBang(d.bang)); }
  function danhMucThem(d, phien) { _bangDanhMuc(d.bang); var r = KhoDuLieu.themDong(d.bang, _loc(d.banGhi), phien, d.canCu); _danhDauHopCho(d.bang); return Bang.anCotNhayCam(d.bang, r); }
  function danhMucSua(d, phien) {
    _bangDanhMuc(d.bang);
    if (!d.canCu || !String(d.canCu).trim()) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Cần ghi căn cứ khi sửa danh mục', [{ khoa: 'canCu' }]);
    var td = _loc(d.thayDoi); delete td[SoDo.khoaChinh(d.bang)];
    var r = KhoDuLieu.capNhatDong(d.bang, d.ma, td, phien, d.canCu); _danhDauHopCho(d.bang);
    return Bang.anCotNhayCam(d.bang, r);
  }
  function danhMucNgung(d, phien) {
    _bangDanhMuc(d.bang);
    if (!d.lyDo || !String(d.lyDo).trim()) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Cần ghi lý do ngừng', [{ khoa: 'lyDo' }]);
    var r = KhoDuLieu.capNhatDong(d.bang, d.ma, { tinhTrang: 'Ngừng' }, phien, d.lyDo, { hanhDong: 'NGUNG' }); _danhDauHopCho(d.bang);
    return Bang.anCotNhayCam(d.bang, r);
  }

  function _kiemTrung(banGhi, maBoQua) {
    var ds = KhoDuLieu.docBang('DM_NguoiDung');
    var ten = String(banGhi.tenDangNhap || '').toLowerCase(), email = String(banGhi.email || '').toLowerCase();
    ds.forEach(function (u) {
      if (u.maNguoiDung === maBoQua) return;
      if (ten && String(u.tenDangNhap || '').toLowerCase() === ten) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Tên đăng nhập đã có người dùng', [{ khoa: 'tenDangNhap' }]);
      if (email && String(u.email || '').toLowerCase() === email) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Email đã gắn với tài khoản khác', [{ khoa: 'email' }]);
    });
  }
  // Tài khoản vai trò Đơn vị mà không có đơn vị đại diện sẽ không thấy dữ liệu nào.
  function _kiemDonVi(r) {
    if ((r.vaiTro || []).indexOf('DONVI') >= 0 && !(r.danhSachDonVi || []).length) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Vai trò Đơn vị cần chọn ít nhất một đơn vị đại diện', [{ khoa: 'danhSachDonVi', thongBao: 'Chọn đơn vị mà tài khoản này đại diện' }]);
  }
  function nguoiDungDoc() { return _anDS('DM_NguoiDung', KhoDuLieu.docBang('DM_NguoiDung')); }
  // Thêm người dùng: sinh mật khẩu tạm, trả về một lần duy nhất.
  function nguoiDungThem(d, phien) {
    return KhoDuLieu.khoa(function () {   // kiểm trùng và ghi trong cùng một khóa: hai quản trị không tạo được trùng tên
    var r = _loc(d.banGhi); r.email = String(r.email || '').trim().toLowerCase(); r.tenDangNhap = String(r.tenDangNhap || '').trim();
    _kiemTrung(r); _kiemDonVi(r);
    var tam = XacThuc.taoMatKhauTam(), muoi = XacThuc.ngauNhienHex32();
    r.matKhauBam = MatKhau.bam(tam, muoi, XacThuc.sha256Hex); r.muoi = muoi; r.phienBanBam = 2; r.batBuocDoiMatKhau = true; r.soLanSai = 0; r.trangThai = r.trangThai || 'Hoạt động';
    var nd = KhoDuLieu.themDong('DM_NguoiDung', r, phien, d.canCu);
    return { nguoiDung: Bang.anCotNhayCam('DM_NguoiDung', nd), matKhauTam: tam };
    });
  }
  function nguoiDungSua(d, phien) {
    var td = _loc(d.thayDoi); delete td.maNguoiDung;
    if (td.email !== undefined) td.email = String(td.email).trim().toLowerCase();
    var kq = KhoDuLieu.khoa(function () {
      _kiemTrung(td, d.ma);
      if (td.vaiTro !== undefined || td.danhSachDonVi !== undefined) _kiemDonVi(Object.assign({}, KhoDuLieu.timDong('DM_NguoiDung', d.ma), td));
      return KhoDuLieu.capNhatDong('DM_NguoiDung', d.ma, td, phien, d.canCu || 'quản trị sửa'); });
    if (td.trangThai === 'Khóa') XacThuc.thuHoiMoiPhien(d.ma, phien);   // §10: khóa tài khoản thu hồi mọi phiên
    else if (td.vaiTro !== undefined || td.danhSachDonVi !== undefined || td.email !== undefined) XacThuc.capNhatMoiPhien(kq, phien);
    return Bang.anCotNhayCam('DM_NguoiDung', kq);
  }
  function nguoiDungDatLaiMatKhau(d, phien) { return { matKhauTam: XacThuc.datMatKhauTam(d.ma, phien, d.lyDo) }; }
  // nguoiDung.datLaiHangLoat({ds:[maNguoiDung]}): đặt mật khẩu tạm cho nhiều người, mỗi lần tối đa 10 (mỗi mật khẩu băm 5.000 vòng;
  // giao diện tự chia đợt). Mật khẩu tạm chỉ trả về một lần, không lưu, không ghi nhật ký.
  function nguoiDungDatLaiHangLoat(d, phien) {
    var ds = (d && d.ds) || [];
    if (!Array.isArray(ds) || !ds.length) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Chưa chọn người dùng nào');
    if (ds.length > 10) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Mỗi lần đặt lại tối đa 10 người dùng');
    if (ds.indexOf(phien.maNguoiDung) >= 0) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Không đặt lại mật khẩu của chính mình ở đây');
    var nd = ds.map(function (ma) { var u = KhoDuLieu.timDong('DM_NguoiDung', ma); if (!u) throw _loi('KHONG_TIM_THAY', 'Không tìm thấy người dùng ' + ma); return u; });
    return { ds: nd.map(function (u) { return { maNguoiDung: u.maNguoiDung, tenDangNhap: u.tenDangNhap, hoTen: u.hoTen, donVi: (u.danhSachDonVi || []).join(', '), matKhauTam: XacThuc.datMatKhauTam(u.maNguoiDung, phien, 'đặt lại mật khẩu hàng loạt') }; }) };
  }

  // Nhật ký mới nhất trước, lọc theo bảng và mã nếu có.
  function nhatKyDoc(d) {
    // Tìm theo một mã thì đọc cả bảng; còn lại chỉ đọc 3.000 dòng cuối (nhật ký chỉ thêm vào cuối, mỗi năm hàng chục nghìn dòng).
    var ds = d.ma ? KhoDuLieu.docBang('NhatKy', { baoGomXoaMem: true }) : KhoDuLieu.docCuoi('NhatKy', 3000);
    if (d.bang) ds = ds.filter(function (r) { return r.bang === d.bang; });
    if (d.ma) ds = ds.filter(function (r) { return String(r.ma) === String(d.ma); });
    // Mới nhất trước; cùng thời điểm (ghi trong cùng giây) thì dòng ghi sau đứng trước.
    ds.sort(function (a, b) { var c = String(b.thoiGian).localeCompare(String(a.thoiGian)); return c !== 0 ? c : (b.__dong || 0) - (a.__dong || 0); });
    return ds.slice(0, Math.min(Number(d.gioiHan) || 200, 1000)).map(function (r) { var o = Object.assign({}, r); delete o.__dong; return o; });
  }

  var HANDLERS = {
    'danhMuc.doc': danhMucDoc, 'danhMuc.them': danhMucThem, 'danhMuc.sua': danhMucSua, 'danhMuc.ngung': danhMucNgung,
    'nguoiDung.doc': nguoiDungDoc, 'nguoiDung.them': nguoiDungThem, 'nguoiDung.sua': nguoiDungSua, 'nguoiDung.datLaiMatKhau': nguoiDungDatLaiMatKhau, 'nguoiDung.datLaiHangLoat': nguoiDungDatLaiHangLoat,
    'nhatKy.doc': nhatKyDoc
  };
  return { HANDLERS: HANDLERS };
})();
