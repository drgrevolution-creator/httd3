/**
 * PhanQuyen — bảng action → vai trò được phép. Lớp thuần.
 * '*' = không cần phiên; '@' = cần phiên, bất kỳ vai trò; còn lại là danh sách vai trò.
 */
var PhanQuyen = (function () {
  var BANG = {
    'xacThuc.dangNhapGoogle': ['*'],
    'xacThuc.dangNhapMatKhau': ['*'],
    'xacThuc.dangXuat': ['@'],
    'xacThuc.doiMatKhau': ['@'],
    'heThong.khoiDong': ['@'],
    'heThong.sucKhoe': ['*'],
    'danhMuc.doc': ['@'],
    'danhMuc.them': ['QUANTRI'],
    'danhMuc.sua': ['QUANTRI'],
    'danhMuc.ngung': ['QUANTRI'],
    'nguoiDung.doc': ['QUANTRI'],
    'nguoiDung.them': ['QUANTRI'],
    'nguoiDung.sua': ['QUANTRI'],
    'nguoiDung.datLaiMatKhau': ['QUANTRI'],
    'nguoiDung.datLaiHangLoat': ['QUANTRI'],
    'nhatKy.doc': ['QUANTRI', 'KIEMDUYET'],
    'lich.chayNgay': ['QUANTRI'],
    // Giai đoạn 1b: bộ chỉ tiêu
    'chiTieu.doc': ['@'],
    'chiTieu.chiTiet': ['@'],
    'chiTieu.nhap': ['QUANTRI'],
    'chiTieu.ghep': ['QUANTRI'],
    'chiTieu.ghepBang': ['QUANTRI'],
    // Giai đoạn 2a: nhiệm vụ (chuyên viên chỉ thao tác trong lĩnh vực phụ trách — kiểm ở NhiemVuGas)
    'nhiemVu.doc': ['@'],
    'nhiemVu.luu': ['QUANTRI', 'CHUYENVIEN'],
    'nhiemVu.nhap': ['QUANTRI', 'CHUYENVIEN'],
    'nhiemVu.capNhatTienDo': ['QUANTRI', 'CHUYENVIEN'],
    'nhiemVu.ketThuc': ['QUANTRI', 'CHUYENVIEN'],
    'nhiemVu.moLai': ['QUANTRI', 'CHUYENVIEN'],
    'nhiemVu.xacNhan': ['QUANTRI', 'CHUYENVIEN'],
    'nhiemVu.xacNhanPhieu': ['QUANTRI', 'CHUYENVIEN'],
    // Đợt 2b: báo cáo tiến độ theo kỳ (người gửi phải đại diện đơn vị — kiểm ở BaoCaoGas)
    'baoCao.doc': ['@'],
    'baoCao.gui': ['QUANTRI', 'CHUYENVIEN', 'DONVI'],
    'baoCao.duyet': ['QUANTRI', 'KIEMDUYET'],
    'baoCao.lichSu': ['@'],
    // Đợt 2c: yêu cầu đầu vào, cần nhắc
    'dauVao.doc': ['QUANTRI', 'CHUYENVIEN', 'DONVI'],
    'dauVao.luu': ['QUANTRI', 'CHUYENVIEN'],
    'dauVao.danhDau': ['QUANTRI', 'CHUYENVIEN'],
    'dauVao.xoa': ['QUANTRI', 'CHUYENVIEN'],
    // Giai đoạn 3: số liệu chỉ tiêu
    'soLieu.doc': ['@'],
    'soLieu.gui': ['QUANTRI', 'CHUYENVIEN', 'DONVI'],
    'soLieu.yeuCauGuiLai': ['QUANTRI', 'CHUYENVIEN'],
    'soLieu.lichSu': ['@'],
    'soLieu.luuPhanCong': ['QUANTRI', 'CHUYENVIEN'],
    'soLieu.ngungPhanCong': ['QUANTRI', 'CHUYENVIEN'],
    'soLieu.theoDoi': ['@'],
    'chiTieu.gop': ['QUANTRI'],
    // Giai đoạn 4: minh chứng, sinh báo cáo, màn Hôm nay, dán hợp đồng Claude (phạm vi dữ liệu kiểm trong từng hàm)
    'minhChung.doc': ['@'],
    'minhChung.dem': ['@'],
    'minhChung.tai': ['QUANTRI', 'CHUYENVIEN', 'DONVI'],
    'minhChung.xem': ['@'],
    'minhChung.xoa': ['QUANTRI', 'CHUYENVIEN', 'DONVI'],
    'minhChung.quet': ['QUANTRI'],
    'sinhBaoCao.doc': ['@'],
    'sinhBaoCao.sinh': ['@'],
    'sinhBaoCao.mo': ['@'],
    'sinhBaoCao.luu': ['@'],
    'sinhBaoCao.xoa': ['@'],
    'tongQuan.doc': ['@'],
    'claude.nhap': ['QUANTRI', 'CHUYENVIEN'],
    // Chuyển dữ liệu một lần từ HTTD 2.0 (giai đoạn 5).
    'chuyenDoi.doc': ['QUANTRI'],
    'chuyenDoi.datNguon': ['QUANTRI'],
    'chuyenDoi.thuTatCa': ['QUANTRI'],
    'chuyenDoi.chay': ['QUANTRI'],
    'chuyenDoi.donThu': ['QUANTRI']
  };

  // Action có trong bảng không.
  function tonTai(action) { return Object.prototype.hasOwnProperty.call(BANG, action); }

  // Action có cần phiên đăng nhập không.
  function canPhien(action) { return tonTai(action) && BANG[action][0] !== '*'; }

  // Người có các vai trò vaiTro được gọi action không.
  function duocPhep(vaiTro, action) {
    if (!tonTai(action)) return false;
    var q = BANG[action];
    if (q[0] === '*' || q[0] === '@') return true;
    var ds = Array.isArray(vaiTro) ? vaiTro : [];
    return ds.some(function (v) { return q.indexOf(v) >= 0; });
  }

  return { BANG: BANG, tonTai: tonTai, canPhien: canPhien, duocPhep: duocPhep };
})();
