/**
 * NhiemVuGas — handler nhiệm vụ (giai đoạn 2a): đọc danh sách kèm danh mục, lưu một nhiệm vụ, nhập kế hoạch từ file,
 * cập nhật tiến độ, kết thúc, mở lại. Nghiệp vụ nằm ở NhiemVuThuan (lớp thuần, dùng chung với giao diện).
 */
var NhiemVuGas = (function () {
  // Tham chiếu LƯỜI tới KhoDuLieu (Apps Script nạp file theo thứ tự tên).
  function _loi(ma, thongBao, chiTiet) { return KhoDuLieu._loi(ma, thongBao, chiTiet); }
  var BANG = 'NhiemVu';
  var GIOI_HAN_THAN = 900000;
  // Trường được sửa qua biểu mẫu (nhiemVu.luu). Tiến độ đi qua capNhatTienDo; kết thúc đi qua ketThuc/moLai.
  var KHOA_LUU = ['sttTrongVanBan', 'tenNhiemVu', 'linhVucThucHien', 'coQuanChuTri', 'coQuanPhoiHop', 'sanPhamDauRa', 'thoiHanGoc', 'thoiHanThucHien',
    'chuKyHan', 'mucDoUuTien', 'noiDung', 'chuyenVien', 'emailPhuTrach', 'vanBanGiaoNhiemVu', 'chuongTrinhLienQuan', 'lienKetNhiemVu',
    'loaiNguonPhatSinh', 'loaiSanPham', 'nguon'];
  var KIEU_KET_THUC = { HOAN_THANH: 'Hoàn thành', HUY: 'Hủy', NGUNG: 'Ngừng theo dõi' };

  function _sach(r) { if (!r) return r; var o = Object.assign({}, r); delete o.__dong; return o; }
  function _rong(v) { return v === undefined || v === null || String(v).trim() === '' || (Array.isArray(v) && !v.length); }
  function _homNay() { return KhoDuLieu.bayGioIso().slice(0, 10); }
  function _mang(v) { return Array.isArray(v) ? v : NhiemVuThuan.tachDanhSach(v); }

  // null = không giới hạn (có QUANTRI); mảng = các lĩnh vực người chỉ có CHUYENVIEN được thao tác.
  function _gioiHan(phien) {
    if ((phien.vaiTro || []).indexOf('QUANTRI') >= 0) return null;
    var u = KhoDuLieu.timDong('DM_NguoiDung', phien.maNguoiDung);
    return _mang(u && u.linhVucPhuTrach);
  }

  // Phạm vi dữ liệu theo vai: {donVi: mảng|null, linhVuc: mảng|null, thuoc(n)}. Đơn vị: việc mình chủ trì/phối hợp đã có hiệu lực;
  // chuyên viên (không kiêm quản trị, kiểm duyệt, lãnh đạo): lĩnh vực mình; còn lại toàn xã.
  function phamVi(phien) {
    var vt = phien.vaiTro || [], co = function (v) { return vt.indexOf(v) >= 0; }, dv = BaoCaoGas.chiDonVi(phien) ? phien.danhSachDonVi || [] : null;
    var lv = !dv && co('CHUYENVIEN') && !co('KIEMDUYET') && !co('LANHDAO') ? _gioiHan(phien) : null;
    return { donVi: dv, linhVuc: lv, thuoc: function (n) {
      if (dv) return BaoCaoThuan.coHieuLuc(n) && (dv.indexOf(n.coQuanChuTri) >= 0 || _mang(n.coQuanPhoiHop).some(function (m) { return dv.indexOf(m) >= 0; }));
      return !lv || lv.indexOf(n.linhVucThucHien) >= 0 || (!!n.chuyenVien && n.chuyenVien === phien.maNguoiDung);
    } };
  }

  // Danh mục dùng cho biểu mẫu và kiểm tra (không lộ cột ẩn của người dùng).
  function _danhMuc() {
    var chon = function (bang, khoa) { return KhoDuLieu.docBang(bang).map(function (r) { var o = {}; khoa.forEach(function (k) { o[k] = r[k]; }); return o; }); };
    return {
      donVi: chon('DM_DonVi', ['maDonVi', 'tenVietTat', 'tenDayDu', 'nhom', 'dangHoatDong']),
      linhVuc: chon('DM_LinhVuc', ['maLinhVuc', 'tenLinhVuc', 'tenNgan']),
      trangThai: chon('DM_TrangThai', ['maTrangThai', 'tenTrangThai', 'yNghiaQuanLy', 'apDungChoLoai', 'mucDoHoanThanh']),
      vanBan: chon('DM_VanBan', ['maVanBan', 'soKyHieu', 'ngayBanHanh', 'capBanHanh', 'coQuanBanHanh', 'trichYeu', 'loaiVanBan', 'phamViGiaiDoan', 'linkFile']),
      chuongTrinh: chon('DM_ChuongTrinh', ['maChuongTrinh', 'tenChuongTrinh']),
      nguoiPhuTrach: chon('DM_NguoiDung', ['maNguoiDung', 'hoTen', 'email', 'vaiTro', 'linhVucPhuTrach', 'trangThai']).filter(function (u) {
        var vt = _mang(u.vaiTro); return vt.indexOf('CHUYENVIEN') >= 0 || vt.indexOf('QUANTRI') >= 0;
      })
    };
  }
  // Danh sách giá trị chọn lấy từ sơ đồ, để bộ kiểm tra thuần báo lỗi ngay ở xem trước (không đợi lúc ghi).
  function _tuyChon() {
    var lay = function (bang, khoa) { var c = SoDo.BANG[bang].cot.filter(function (x) { return x.khoa === khoa; })[0]; return c && c.tuyChon ? c.tuyChon.slice() : null; };
    return { mucDoUuTien: lay(BANG, 'mucDoUuTien'), capBanHanh: lay('DM_VanBan', 'capBanHanh'), loaiVanBan: lay('DM_VanBan', 'loaiVanBan') };
  }
  function _nguCanh(dm, phien, them) {
    var nc = { donVi: dm.donVi, linhVuc: dm.linhVuc, nguoiDung: dm.nguoiPhuTrach, chuongTrinh: dm.chuongTrinh, homNay: _homNay(), gioiHanLinhVuc: _gioiHan(phien),
      tuyChon: _tuyChon() };
    Object.keys(them || {}).forEach(function (k) { nc[k] = them[k]; });
    return nc;
  }
  function _kiemQuyen(gh, linhVuc) {
    if (gh && gh.indexOf(linhVuc) < 0) throw _loi('KHONG_CO_QUYEN', 'Nhiệm vụ thuộc lĩnh vực ' + (linhVuc || '(trống)') + ', ngoài lĩnh vực bạn phụ trách');
  }
  function _layNhiemVu(ma, phien) {
    var r = KhoDuLieu.timDong(BANG, String(ma || '').trim());
    if (!r || r.tinhTrang === 'Xóa mềm') throw _loi('KHONG_TIM_THAY', 'Không có nhiệm vụ ' + (ma || '(trống)'));
    _kiemQuyen(_gioiHan(phien), r.linhVucThucHien);
    return r;
  }

  function _laKetThuc(n) {
    if (n.ngungTheoDoi === true || String(n.ngungTheoDoi).toUpperCase() === 'TRUE') return true;
    var t = KhoDuLieu.timDong('DM_TrangThai', n.trangThai);
    return !!t && t.yNghiaQuanLy === 'Kết thúc';
  }
  function _phaiDaXacNhan(n) {
    if (n.trangThaiXacNhan === 'cho_xac_nhan') throw _loi('DU_LIEU_KHONG_HOP_LE', 'Nhiệm vụ ' + n.maNhiemVu + ' do Claude tạo đang chờ xác nhận: bấm Xác nhận hoặc Bỏ trước');
  }

  // nhiemVu.doc: danh sách (DONVI chỉ thấy nhiệm vụ đơn vị mình chủ trì/phối hợp), danh mục, thông tin người đăng nhập.
  function doc(d, phien) {
    var ds = KhoDuLieu.docBang(BANG).map(_sach), vt = phien.vaiTro || [];
    // Đơn vị chỉ thấy nhiệm vụ đã có hiệu lực: không thấy bản nháp Claude tạo đang chờ xác nhận, hoặc đã bỏ.
    if (vt.length && vt.every(function (v) { return v === 'DONVI'; })) {
      var cua = phien.danhSachDonVi || [];
      ds = ds.filter(function (n) { return n.trangThaiXacNhan !== 'cho_xac_nhan' && n.trangThaiXacNhan !== 'bo'; });
      ds = ds.filter(function (n) { return cua.indexOf(n.coQuanChuTri) >= 0 || _mang(n.coQuanPhoiHop).some(function (m) { return cua.indexOf(m) >= 0; }); });
    }
    // Số đầu vào cần nhắc của các việc người này phụ trách (ô "Cần nhắc" ở Việc của tôi).
    var cuaToi = ds.filter(function (n) { return n.chuyenVien && n.chuyenVien === phien.maNguoiDung; }), soCanNhac = !cuaToi.length ? 0 : NhacHanThuan.nhomCanNhac(KhoDuLieu.docBang('YeuCauDauVao'), cuaToi,
      { donVi: [], trangThai: KhoDuLieu.docBang('DM_TrangThai'), vanBan: [], homNay: _homNay(), soNgay: Number(KhoDuLieu.docCauHinh().soNgayNhacHan) || 7 }).reduce(function (a, g) { return a + g.muc.length; }, 0);
    return { nhiemVu: ds, danhMuc: _danhMuc(), soCanNhac: soCanNhac, daBaoCaoKy: BaoCaoThuan.daBaoCaoKy(ds, KhoDuLieu.docBang('BaoCaoNhiemVu'), KhoDuLieu.docBang('DM_KyBaoCao'), _homNay()), toi: { maNguoiDung: phien.maNguoiDung, email: phien.email || '', vaiTro: vt, gioiHanLinhVuc: _gioiHan(phien) } };
  }

  // nhiemVu.luu({banGhi, maNhiemVu?, canCu}): thêm (không có mã) hoặc sửa một nhiệm vụ, cùng bộ kiểm tra với nhập file.
  function luu(d, phien) {
    d = d || {};
    var bg = d.banGhi || {}, ma = String(d.maNhiemVu || '').trim();
    return KhoDuLieu.khoa(function () {
      var gh = _gioiHan(phien), cu = ma ? _layNhiemVu(ma, phien) : null;
      var nv = cu ? _sach(cu) : { nguon: 'KE_HOACH' };
      KHOA_LUU.forEach(function (k) { if (bg[k] !== undefined) nv[k] = bg[k]; });
      _kiemQuyen(gh, String(nv.linhVucThucHien || '').trim().toUpperCase());
      var cung = _rong(nv.vanBanGiaoNhiemVu) ? [] : KhoDuLieu.docBang(BANG).filter(function (n) { return n.vanBanGiaoNhiemVu === nv.vanBanGiaoNhiemVu && n.maNhiemVu !== ma; });
      var kt = NhiemVuThuan.kiemTra(nv, _nguCanh(_danhMuc(), phien, { laMoi: !cu, tenCungVanBan: cung.map(function (n) { return n.tenNhiemVu; }),
        sttCungVanBan: cung.map(function (n) { return n.sttTrongVanBan; }).filter(function (x) { return !_rong(x); }) }));
      if (kt.loi.length) throw _loi('DU_LIEU_KHONG_HOP_LE', kt.loi.map(function (l) { return l.thongBao; }).join('; '), kt.loi);
      var b = kt.banGhi, canCu = String(d.canCu || '').trim();
      if (cu) {
        var td = {};
        KHOA_LUU.forEach(function (k) { if (b[k] !== undefined && JSON.stringify(b[k]) !== JSON.stringify(cu[k] === undefined ? '' : cu[k])) td[k] = b[k]; });
        var r = Object.keys(td).length ? KhoDuLieu.capNhatDong(BANG, ma, td, phien, canCu || 'Sửa nhiệm vụ') : cu;
        return { nhiemVu: _sach(r), nhac: kt.nhac };
      }
      var moi = {};
      KHOA_LUU.forEach(function (k) { if (!_rong(b[k])) moi[k] = b[k]; });
      moi.nhapTu = 'tay'; moi.trangThai = 'CHUA_TRIEN_KHAI'; moi.trangThaiXacNhan = 'da_xac_nhan';
      return { nhiemVu: _sach(KhoDuLieu.themDong(BANG, moi, phien, canCu || 'Tạo nhiệm vụ')), nhac: kt.nhac };
    });
  }

  // nhiemVu.nhap({vanBan, dong, cheDo:'xemTruoc'|'ghi', canCu}): nhập kế hoạch từ file; có lỗi thì không ghi gì.
  function nhap(d, phien) {
    d = d || {};
    if (JSON.stringify(d).length > GIOI_HAN_THAN) throw _loi('DU_LIEU_KHONG_HOP_LE', 'File quá lớn để gửi một lần (tối đa khoảng 900 000 ký tự)');
    if (!Array.isArray(d.dong) || !d.dong.length) throw _loi('DU_LIEU_KHONG_HOP_LE', 'File không có dòng nhiệm vụ nào (sheet NhiemVu, từ dòng 3)');
    // Xem trước chỉ đọc nên không giữ khóa ghi; Ghi thì tính lại toàn bộ trong khóa.
    return (d.cheDo === 'ghi' ? KhoDuLieu.khoa : function (fn) { return fn(); })(function () {
      var dm = _danhMuc();
      var kh = NhiemVuThuan.keHoachNhap(d.vanBan || {}, d.dong, _nguCanh(dm, phien, { dsVanBan: dm.vanBan, dsNhiemVu: KhoDuLieu.docBang(BANG) }));
      var tomTat = { soThem: kh.them.length, soSua: kh.sua.length, giuNguyen: kh.giuNguyen };
      if (d.cheDo !== 'ghi') {
        var tenCot = {}; SoDo.BANG[BANG].cot.forEach(function (c) { tenCot[c.khoa] = c.ten; });
        return { kiemTra: { hopLe: kh.loi.length === 0, loi: kh.loi, nhac: kh.nhac }, keHoach: tomTat,
          vanBan: { moi: kh.vanBan.moi, maVanBan: kh.vanBan.maVanBan, banGhi: kh.vanBan.banGhi },
          chiTietSua: kh.sua.slice(0, 500).map(function (s) { return { ma: s.ma, dong: s.dong, cot: Object.keys(s.thayDoi) }; }),
          vangMat: kh.vangMat, ganNguoi: kh.ganNguoi, tenCot: tenCot };
      }
      if (kh.loi.length) throw _loi('DU_LIEU_KHONG_HOP_LE', kh.loi.length + ' lỗi, chưa ghi dòng nào: ' + kh.loi.slice(0, 5).map(function (l) {
        return (l.dong ? 'dòng ' + l.dong + ': ' : '') + l.thongBao; }).join('; '), kh.loi);
      _kiemSoDoTruocKhiGhi(kh);
      var canCu = String(d.canCu || '').trim() || ('Nhập kế hoạch ' + kh.vanBan.banGhi.soKyHieu), maVb = kh.vanBan.maVanBan;
      if (!maVb) {
        var vb = {}; Object.keys(kh.vanBan.banGhi).forEach(function (k) { if (!_rong(kh.vanBan.banGhi[k])) vb[k] = kh.vanBan.banGhi[k]; });
        maVb = KhoDuLieu.themDong('DM_VanBan', vb, phien, canCu).maVanBan;
      } else if (Object.keys(kh.vanBan.thayDoi).length) KhoDuLieu.capNhatDong('DM_VanBan', maVb, kh.vanBan.thayDoi, phien, canCu);
      var them = kh.them.map(function (r) {
        var o = {}; Object.keys(r).forEach(function (k) { if (k !== '__dong' && !_rong(r[k])) o[k] = r[k]; });
        o.vanBanGiaoNhiemVu = maVb;
        return o;
      });
      var sua = kh.sua.map(function (s) { return { ma: s.ma, thayDoi: s.thayDoi }; });
      var kq = (them.length || sua.length) ? KhoDuLieu.ghiLo(BANG, { them: them, sua: sua }, phien, canCu, { capMa: true, thamChieuThem: { DM_VanBan: [maVb] } }) : { soThem: 0 };
      return { maVanBan: maVb, soThem: kq.soThem, soSua: sua.length, giuNguyen: kh.giuNguyen };
    });
  }

  // Lưới an toàn: kiểm văn bản và từng nhiệm vụ (thêm mới, và bản sau khi sửa) theo sơ đồ TRƯỚC khi ghi bất cứ gì,
  // để không bao giờ ghi văn bản rồi mới lỗi ở nhiệm vụ. Mã chưa cấp dùng mã tạm; tham chiếu đã kiểm ở bộ kiểm tra thuần.
  function _kiemSoDoTruocKhiGhi(kh) {
    var loi = [], maVb = kh.vanBan.maVanBan || 'VB-0000', theoMa = {};
    var vb = {}; Object.keys(kh.vanBan.banGhi).forEach(function (k) { vb[k] = kh.vanBan.banGhi[k]; }); vb.maVanBan = maVb;
    Bang.kiemTra('DM_VanBan', vb, {}).loi.forEach(function (l) { loi.push('văn bản: ' + l.thongBao); });
    kh.them.forEach(function (r) {
      var o = {}; Object.keys(r).forEach(function (k) { if (k !== '__dong') o[k] = r[k]; });
      o.maNhiemVu = 'NV-0000-0000'; o.vanBanGiaoNhiemVu = maVb;
      Bang.kiemTra(BANG, o, {}).loi.forEach(function (l) { loi.push('dòng ' + r.__dong + ': ' + l.thongBao); });
    });
    if (kh.sua.length) KhoDuLieu.docBang(BANG).forEach(function (n) { theoMa[n.maNhiemVu] = n; });
    kh.sua.forEach(function (s) {
      var o = _sach(theoMa[s.ma]) || {}; Object.keys(s.thayDoi).forEach(function (k) { o[k] = s.thayDoi[k]; });
      Bang.kiemTra(BANG, o, {}).loi.forEach(function (l) { loi.push('dòng ' + s.dong + ': ' + l.thongBao); });
    });
    if (loi.length) throw _loi('DU_LIEU_KHONG_HOP_LE', loi.length + ' lỗi, chưa ghi dòng nào: ' + loi.slice(0, 5).join('; '));
  }

  // nhiemVu.capNhatTienDo({maNhiemVu, trangThai, phanTram, ketQua, vuongMac, canCu}).
  function capNhatTienDo(d, phien) {
    d = d || {};
    return KhoDuLieu.khoa(function () {
      var r = _layNhiemVu(d.maNhiemVu, phien), td = {};
      _phaiDaXacNhan(r);
      if (_laKetThuc(r)) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Nhiệm vụ ' + r.maNhiemVu + ' đã kết thúc; bấm Mở lại trước khi cập nhật tiến độ');
      if (!_rong(d.trangThai)) {
        var t = KhoDuLieu.docBang('DM_TrangThai').filter(function (x) { return x.maTrangThai === d.trangThai; })[0];
        if (!t || t.apDungChoLoai !== 'Nhiệm vụ' || t.yNghiaQuanLy === 'Kết thúc') {
          throw _loi('DU_LIEU_KHONG_HOP_LE', 'Trạng thái "' + d.trangThai + '" không dùng ở đây; muốn hoàn thành hoặc hủy thì bấm Kết thúc', [{ khoa: 'trangThai' }]);
        }
        td.trangThai = d.trangThai;
      }
      if (!_rong(d.phanTram)) {
        var p = Number(d.phanTram);
        if (!(p >= 0 && p <= 100)) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Phần trăm phải từ 0 đến 100', [{ khoa: 'phanTram' }]);
        td.phanTram = p;
      }
      ['ketQua', 'vuongMac'].forEach(function (k) { if (d[k] !== undefined && d[k] !== null) td[k] = String(d[k]); });
      if (!Object.keys(td).length) return { nhiemVu: _sach(r) };
      return { nhiemVu: _sach(KhoDuLieu.capNhatDong(BANG, r.maNhiemVu, td, phien, String(d.canCu || '').trim() || 'Cập nhật tiến độ')) };
    });
  }

  function _batBuocLyDo(lyDo) {
    var s = String(lyDo === undefined || lyDo === null ? '' : lyDo).trim();
    if (!s) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Cần ghi lý do', [{ khoa: 'lyDo' }]);
    return s;
  }

  // nhiemVu.ketThuc({maNhiemVu, kieu: HOAN_THANH | HUY | NGUNG, lyDo}).
  function ketThuc(d, phien) {
    d = d || {};
    var lyDo = _batBuocLyDo(d.lyDo), kieu = String(d.kieu || '');
    if (!KIEU_KET_THUC[kieu]) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Kiểu kết thúc không hợp lệ (HOAN_THANH, HUY, NGUNG)', [{ khoa: 'kieu' }]);
    return KhoDuLieu.khoa(function () {
      var r = _layNhiemVu(d.maNhiemVu, phien), td = { lyDoKetThuc: lyDo };
      _phaiDaXacNhan(r);
      if (kieu === 'HOAN_THANH') { td.trangThai = 'HOAN_THANH'; td.phanTram = 100; td.hoanThanhLuc = KhoDuLieu.bayGioIso(); }
      else if (kieu === 'HUY') td.trangThai = 'HUY';
      else td.ngungTheoDoi = true;
      return { nhiemVu: _sach(KhoDuLieu.capNhatDong(BANG, r.maNhiemVu, td, phien, 'Kết thúc: ' + KIEU_KET_THUC[kieu] + ' — ' + lyDo)) };
    });
  }

  // nhiemVu.moLai({maNhiemVu, lyDo}): dùng khi kết thúc nhầm.
  function moLai(d, phien) {
    d = d || {};
    var lyDo = _batBuocLyDo(d.lyDo);
    return KhoDuLieu.khoa(function () {
      var r = _layNhiemVu(d.maNhiemVu, phien);
      _phaiDaXacNhan(r);
      var td = { ngungTheoDoi: false, trangThai: 'DANG_THUC_HIEN', lyDoKetThuc: lyDo, hoanThanhLuc: '' };
      if (Number(r.phanTram) >= 100) td.phanTram = '';
      if (r.trangThaiXacNhan === 'bo') td.trangThaiXacNhan = 'da_xac_nhan';   // người mở lại chịu trách nhiệm xác nhận
      return { nhiemVu: _sach(KhoDuLieu.capNhatDong(BANG, r.maNhiemVu, td, phien, 'Mở lại — ' + lyDo)) };
    });
  }

  // ----- Đợt 2d: xác nhận nhiệm vụ do Claude tạo (trangThaiXacNhan = cho_xac_nhan) -----
  function _thayDoiXacNhan(r, quyetDinh, lyDo, phien) {
    var td = { xacNhanBoi: phien.email || phien.maNguoiDung || '', xacNhanLuc: KhoDuLieu.bayGioIso() };
    if (quyetDinh === 'XAC_NHAN') {
      td.trangThaiXacNhan = 'da_xac_nhan';
      if (_rong(r.trangThai) || r.trangThai === 'CHO_XAC_NHAN') td.trangThai = 'CHUA_TRIEN_KHAI';
    } else { td.trangThaiXacNhan = 'bo'; td.trangThai = 'HUY'; td.lyDoKetThuc = lyDo; }
    return td;
  }
  function _ghiXacNhan(r, quyetDinh, lyDo, phien) {
    return KhoDuLieu.capNhatDong(BANG, r.maNhiemVu, _thayDoiXacNhan(r, quyetDinh, lyDo, phien), phien, quyetDinh === 'XAC_NHAN' ? 'Xác nhận nhiệm vụ do Claude tạo' : 'Bỏ nhiệm vụ do Claude tạo — ' + lyDo);
  }

  // nhiemVu.xacNhan({maNhiemVu, quyetDinh: 'XAC_NHAN' | 'BO', lyDo}) — BO bắt ghi lý do.
  function xacNhan(d, phien) {
    d = d || {};
    var qd = String(d.quyetDinh || '').trim().toUpperCase();
    if (qd !== 'XAC_NHAN' && qd !== 'BO') throw _loi('DU_LIEU_KHONG_HOP_LE', 'quyetDinh phải là XAC_NHAN hoặc BO', [{ khoa: 'quyetDinh' }]);
    var lyDo = qd === 'BO' ? _batBuocLyDo(d.lyDo) : '';
    return KhoDuLieu.khoa(function () {
      var r = _layNhiemVu(d.maNhiemVu, phien);
      if (r.trangThaiXacNhan !== 'cho_xac_nhan') throw _loi('DU_LIEU_KHONG_HOP_LE', 'Nhiệm vụ ' + r.maNhiemVu + ' không còn chờ xác nhận');
      return { nhiemVu: _sach(_ghiXacNhan(r, qd, lyDo, phien)) };
    });
  }

  // nhiemVu.xacNhanPhieu({maPhieu}) — xác nhận mọi nhiệm vụ còn chờ của phiếu mà người bấm có quyền; báo các nhiệm vụ bỏ qua.
  function xacNhanPhieu(d, phien) {
    var ma = String((d && d.maPhieu) || '').trim();
    if (!ma) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Thiếu mã phiếu', [{ khoa: 'maPhieu' }]);
    return KhoDuLieu.khoa(function () {
      var gh = _gioiHan(phien), xong = [], boQua = [], sua = [];
      var cuaPhieu = KhoDuLieu.docBang(BANG).filter(function (n) { return n.maPhieuClaude === ma; });
      if (!cuaPhieu.length) throw _loi('KHONG_TIM_THAY', 'Không có nhiệm vụ nào của phiếu ' + ma);
      cuaPhieu.filter(function (n) { return n.trangThaiXacNhan === 'cho_xac_nhan' && n.trangThai !== 'HUY'; }).forEach(function (n) {
        if (gh && gh.indexOf(n.linhVucThucHien) < 0) { boQua.push(n.maNhiemVu); return; }
        sua.push({ ma: n.maNhiemVu, thayDoi: _thayDoiXacNhan(n, 'XAC_NHAN', '', phien) }); xong.push(n.maNhiemVu);
      });
      if (sua.length) KhoDuLieu.ghiLo(BANG, { sua: sua }, phien, 'Xác nhận nhiệm vụ do Claude tạo (cả phiếu ' + ma + ')', { capMa: true });
      return { soXacNhan: xong.length, boQua: boQua, maDaXacNhan: xong };
    });
  }

  var HANDLERS = { 'nhiemVu.doc': doc, 'nhiemVu.luu': luu, 'nhiemVu.nhap': nhap, 'nhiemVu.capNhatTienDo': capNhatTienDo, 'nhiemVu.ketThuc': ketThuc, 'nhiemVu.moLai': moLai,
    'nhiemVu.xacNhan': xacNhan, 'nhiemVu.xacNhanPhieu': xacNhanPhieu };
  return { HANDLERS: HANDLERS, gioiHan: _gioiHan, layNhiemVu: _layNhiemVu, phamVi: phamVi };
})();
