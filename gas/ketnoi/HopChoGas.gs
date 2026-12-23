/**
 * HopChoGas — Cổng Claude, đường hộp chờ trên Google Sheets (đợt 2d). Lớp kết nối:
 * tạo file HTTD3_HopThuClaude (sheet HopCho, DanhMuc) khi thiết lập; lịch 5 phút đọc dòng CHO_NHAP, kiểm tra bằng
 * HopChoThuan, ghi NhiemVu / DM_VanBan / YeuCauDauVao qua KhoDuLieu (nhiệm vụ luôn chờ xác nhận), ghi nhật ký
 * HopThuClaude và 4 ô kết quả vào chính dòng phiếu. File hộp chờ nằm ngoài SoDo.FILE: không sao lưu đêm.
 * ID file chỉ ở Script Properties (ID_HTTD3_HopThuClaude), không ghi vào kho mã.
 */
var HopChoGas = (function () {
  function _loi(ma, thongBao, chiTiet) { return KhoDuLieu._loi(ma, thongBao, chiTiet); }
  var TEN_FILE = 'HTTD3_HopThuClaude', KHOA_ID = 'ID_HTTD3_HopThuClaude', SHEET_HOP_CHO = 'HopCho', SHEET_DANH_MUC = 'DanhMuc';
  var KHOA_CO_DANH_MUC = 'HOP_CHO_DANH_MUC_CU', KHOA_NGAY_DANH_MUC = 'HOP_CHO_DANH_MUC_NGAY';
  var TOI_DA_MOI_LAN = 20, DONG_DAU = 3, GIOI_HAN_MS = 4 * 60 * 1000;   // dừng nhận phiếu mới sau 4 phút (Apps Script cắt ở 6 phút)
  var PHIEN_CLAUDE = { maNguoiDung: 'claude', email: 'claude', vaiTro: ['CLAUDE'] };
  var KET_QUA_NHAT_KY = { DA_NHAP: 'OK', CANH_BAO: 'CANH_BAO', LOI: 'LOI' };

  function _props() { return PropertiesService.getScriptProperties(); }
  function _ss() {
    var id = _props().getProperty(KHOA_ID);
    if (!id) throw _loi('CHUA_THIET_LAP', 'Chưa có file ' + TEN_FILE + '. Chạy ThietLap.thietLapLanDau.');
    return SpreadsheetApp.openById(id);
  }
  function _homNay() { return KhoDuLieu.bayGioIso().slice(0, 10); }
  function _chu(v) {
    if (v instanceof Date) return ThoiGian.tuMs(v.getTime()).slice(0, 16).replace('T', ' ');
    return v === undefined || v === null ? '' : String(v);
  }

  // Sheet có hai dòng tiêu đề (mã cột, tên cột). Sheet mới hoặc trống thì ghi tiêu đề; đã có dữ liệu thì giữ nguyên.
  function _sheetTieuDe(ss, ten, cot, tenCot) {
    var sh = ss.getSheetByName(ten) || ss.insertSheet(ten);
    if (sh.getLastRow() < 1 || String(sh.getRange(1, 1, 1, 1).getValues()[0][0]) === '') {
      sh.getRange(1, 1, 2, cot.length).setValues([cot.slice(), cot.map(function (k) { return tenCot[k] || k; })]);
      sh.getRange(1, 1, 1, cot.length).setFontWeight('bold').setBackground('#e8eaed');
      sh.getRange(DONG_DAU, 1, 5000, cot.length).setNumberFormat('@');
      sh.setFrozenRows(2);
    }
    return sh;
  }

  // Thiết lập: tạo (hoặc mở lại) file hộp chờ trong thư mục gốc HTTD3, hai sheet, chép DanhMuc. Trả {id, moi, canhBao}.
  // Chép DanhMuc lỗi (ví dụ sheet danh mục bị sửa tiêu đề tay) thì không làm hỏng thiết lập: trả cảnh báo, bật cờ để lịch thử lại.
  function thietLap(thuMucGoc) {
    var id = _props().getProperty(KHOA_ID), ss = null, moi = false;
    if (id) ss = ThietLap.moDaCo(function () { return SpreadsheetApp.openById(id); }, 'file ' + TEN_FILE, KHOA_ID);
    if (!ss) {
      ss = SpreadsheetApp.create(TEN_FILE); moi = true;
      DriveApp.getFileById(ss.getId()).moveTo(thuMucGoc);
      _props().setProperty(KHOA_ID, ss.getId());
    }
    _sheetTieuDe(ss, SHEET_HOP_CHO, HopChoThuan.COT_HOP_CHO, HopChoThuan.TEN_COT_HOP_CHO);
    _sheetTieuDe(ss, SHEET_DANH_MUC, HopChoThuan.COT_DANH_MUC, HopChoThuan.TEN_COT_DANH_MUC);
    ss.getSheets().forEach(function (s) { if (/^(Sheet1|Trang tính1)$/.test(s.getName()) && s.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s); });
    var canhBao = '';
    try { ghiDanhMuc(ss); } catch (e) {
      _props().setProperty(KHOA_CO_DANH_MUC, '1');
      canhBao = 'CẢNH BÁO ' + TEN_FILE + ': chưa chép được sheet DanhMuc (' + (e.thongBao || e.message) + '); lịch sẽ thử lại sau khi sửa';
      console.log(canhBao);
    }
    return { id: ss.getId(), moi: moi, canhBao: canhBao };
  }

  // Giá trị chọn lấy từ sơ đồ (một nguồn sự thật).
  function _tuyChon() {
    var lay = function (bang, khoa) { var c = SoDo.cot(bang, khoa); return c && c.tuyChon ? c.tuyChon.slice() : null; };
    return { mucDoUuTien: lay('NhiemVu', 'mucDoUuTien'), loaiSanPham: lay('NhiemVu', 'loaiSanPham'), loaiNguonPhatSinh: lay('NhiemVu', 'loaiNguonPhatSinh'),
      nguon: lay('NhiemVu', 'nguon'), capBanHanh: lay('DM_VanBan', 'capBanHanh'), loaiVanBan: lay('DM_VanBan', 'loaiVanBan') };
  }

  // Chép danh mục sang sheet DanhMuc (xóa dữ liệu cũ, ghi lại). Trả số dòng.
  function ghiDanhMuc(ss) {
    ss = ss || _ss();
    var sh = ss.getSheetByName(SHEET_DANH_MUC) || _sheetTieuDe(ss, SHEET_DANH_MUC, HopChoThuan.COT_DANH_MUC, HopChoThuan.TEN_COT_DANH_MUC);
    var dong = HopChoThuan.dongDanhMuc({ donVi: KhoDuLieu.docBang('DM_DonVi'), linhVuc: KhoDuLieu.docBang('DM_LinhVuc'), chuongTrinh: KhoDuLieu.docBang('DM_ChuongTrinh'),
      tuyChon: _tuyChon() }, KhoDuLieu.bayGioIso());
    if (sh.getLastRow() >= DONG_DAU) sh.getRange(DONG_DAU, 1, sh.getLastRow() - DONG_DAU + 1, HopChoThuan.COT_DANH_MUC.length).clearContent();
    if (dong.length) sh.getRange(DONG_DAU, 1, dong.length, HopChoThuan.COT_DANH_MUC.length).setValues(dong);
    _props().setProperty(KHOA_NGAY_DANH_MUC, _homNay());
    _props().setProperty(KHOA_CO_DANH_MUC, '0');
    return dong.length;
  }
  function _canChepDanhMuc() { return _props().getProperty(KHOA_CO_DANH_MUC) === '1' || _props().getProperty(KHOA_NGAY_DANH_MUC) !== _homNay(); }

  // Các dòng phiếu đang chờ: chỉ đọc cột mã phiếu (A) và trạng thái (E), không đọc cột hợp đồng (rất dài).
  // Đọc lại mỗi lần, vì người có thể sắp xếp/xóa dòng. Trạng thái so không phân biệt hoa thường, bỏ khoảng trắng.
  function _cacDong(sh) {
    var n = sh.getLastRow() - DONG_DAU + 1, ra = [];
    if (n <= 0) return ra;
    var ma = sh.getRange(DONG_DAU, 1, n, 1).getValues(), tt = sh.getRange(DONG_DAU, 5, n, 1).getValues();
    for (var i = 0; i < n; i++) {
      ra.push({ hang: DONG_DAU + i, maPhieu: _chu(ma[i][0]).trim(), trangThai: String(tt[i][0] === undefined || tt[i][0] === null ? '' : tt[i][0]).trim().toUpperCase() });
    }
    return ra;
  }
  function _phieuCho(sh) {
    return _cacDong(sh).filter(function (d) { return d.trangThai === 'CHO_NHAP'; }).map(function (d) { return { hang: d.hang, maPhieu: d.maPhieu }; });
  }
  // Mã phiếu đã có một dòng mang kết quả: dòng CHO_NHAP mới cùng mã là ghi trùng (H1), không phải phục hồi.
  function _daCoKetQua(sh, maPhieu) {
    return _cacDong(sh).some(function (d) { return d.maPhieu === maPhieu && d.trangThai !== '' && d.trangThai !== 'CHO_NHAP'; });
  }
  // Đọc đủ 4 cột Claude ghi của một dòng.
  function _docPhieu(sh, d) {
    var r = sh.getRange(d.hang, 1, 1, 4).getValues()[0];
    return { hang: d.hang, maPhieu: _chu(r[0]).trim(), thoiDiemGhi: _chu(r[1]), nguonPhieu: _chu(r[2]).trim(), hopDongJson: _chu(r[3]) };
  }

  // Ghi 4 ô kết quả vào dòng còn CHO_NHAP có đúng maPhieu (tìm lại ngay trước khi ghi). Không còn dòng → bỏ qua.
  function _ghiKetQua(sh, maPhieu, o) {
    var dong = _phieuCho(sh).filter(function (d) { return d.maPhieu === maPhieu; })[0];
    if (!dong) return false;
    var rg = sh.getRange(dong.hang, 5, 1, 4);
    rg.setNumberFormats([['@', '@', '@', '@']]);
    rg.setValues([o]);
    return true;
  }

  function _nguoiPhuTrach() {
    return KhoDuLieu.docBang('DM_NguoiDung').map(function (u) {
      return { maNguoiDung: u.maNguoiDung, hoTen: u.hoTen, email: u.email, vaiTro: u.vaiTro, linhVucPhuTrach: u.linhVucPhuTrach, trangThai: u.trangThai };
    }).filter(function (u) { var vt = NhiemVuThuan.tachDanhSach(u.vaiTro); return vt.indexOf('CHUYENVIEN') >= 0 || vt.indexOf('QUANTRI') >= 0; });
  }

  // Lưới an toàn: kiểm theo sơ đồ mọi bản ghi sắp ghi, TRƯỚC khi ghi bất cứ gì (không bao giờ ghi văn bản rồi mới lỗi ở nhiệm vụ).
  function _kiemSoDo(kq) {
    var loi = [], maVb = kq.vanBan.maVanBan || 'VB-0000';
    if (kq.vanBan.moi) {
      var vb = {}; Object.keys(kq.vanBan.banGhi).forEach(function (k) { vb[k] = kq.vanBan.banGhi[k]; }); vb.maVanBan = maVb;
      Bang.kiemTra('DM_VanBan', vb, {}).loi.forEach(function (l) { loi.push('văn bản nguồn: ' + l.thongBao); });
    }
    kq.them.forEach(function (r) {
      var o = _boTam(r); o.maNhiemVu = 'NV-0000-0000'; o.vanBanGiaoNhiemVu = kq.vanBan.khongCo ? '' : maVb;
      Bang.kiemTra('NhiemVu', o, {}).loi.forEach(function (l) { loi.push('nhiệm vụ ' + r.__viTri + ': ' + l.thongBao); });
    });
    kq.yeuCau.forEach(function (y) {
      Bang.kiemTra('YeuCauDauVao', { maYeuCau: 'YC-0000-0000', maNhiemVu: 'NV-0000-0000', maDonVi: y.maDonVi, noiDung: y.noiDung, hanCungCap: y.hanCungCap, trangThai: 'CHUA_GUI' }, {})
        .loi.forEach(function (l) { loi.push('yêu cầu đầu vào của nhiệm vụ ' + y.viTri + ': ' + l.thongBao); });
    });
    return loi;
  }
  function _boTam(r) { var o = {}; Object.keys(r).forEach(function (k) { if (k !== '__viTri') o[k] = r[k]; }); return o; }

  function _loiHeThong(kq, thongBao) { kq.loi.push({ viTri: 0, maNgoai: '', ma: 'LOI_HE_THONG', khoa: '', thongBao: thongBao }); kq.trangThai = 'LOI'; }

  // Ghi dữ liệu của một phiếu hợp lệ. Trả mã nhiệm vụ đã cấp theo thứ tự kq.them.
  function _ghiDuLieu(kq, maPhieu) {
    var canCu = 'Hộp chờ Claude, phiếu ' + maPhieu, maCap = [];
    var loiSoDo = _kiemSoDo(kq);
    if (loiSoDo.length) { _loiHeThong(kq, 'Chưa ghi gì: ' + loiSoDo.slice(0, 5).join('; ')); return maCap; }
    var maVb = kq.vanBan.maVanBan;
    try {
      if (!maVb && !kq.vanBan.khongCo) {
        var vb = {}; Object.keys(kq.vanBan.banGhi).forEach(function (k) { var v = kq.vanBan.banGhi[k]; if (v !== '' && v !== undefined && v !== null) vb[k] = v; });
        maVb = KhoDuLieu.themDong('DM_VanBan', vb, PHIEN_CLAUDE, canCu).maVanBan;
      }
      if (kq.them.length) {
        var them = kq.them.map(function (r) { var o = _boTam(r); o.vanBanGiaoNhiemVu = maVb || ''; return o; });
        maCap = KhoDuLieu.ghiLo('NhiemVu', { them: them }, PHIEN_CLAUDE, canCu, { capMa: true, thamChieuThem: maVb ? { DM_VanBan: [maVb] } : {} }).maThem || [];
      }
    } catch (e) { _loiHeThong(kq, 'Ghi không thành công, chưa ghi nhiệm vụ nào: ' + (e.thongBao || e.message)); return []; }
    try {
      var yc = kq.yeuCau.map(function (y) {
        var i = kq.them.map(function (r) { return r.__viTri; }).indexOf(y.viTri);
        return { maNhiemVu: maCap[i], maDonVi: y.maDonVi, noiDung: y.noiDung, hanCungCap: y.hanCungCap, trangThai: 'CHUA_GUI' };
      }).filter(function (y) { return y.maNhiemVu; });
      if (yc.length) KhoDuLieu.ghiLo('YeuCauDauVao', { them: yc }, PHIEN_CLAUDE, canCu, { capMa: true, thamChieuThem: { NhiemVu: maCap } });
    } catch (e2) {
      kq.nhac.push({ viTri: 0, maNgoai: '', ma: 'N10', khoa: 'yeuCauDauVao', thongBao: 'Đã ghi nhiệm vụ nhưng chưa ghi được yêu cầu đầu vào (' + (e2.thongBao || e2.message) + '); kiểm tra lại yêu cầu đầu vào' });
      if (kq.trangThai === 'DA_NHAP') kq.trangThai = 'CANH_BAO';
    }
    return maCap;
  }

  function _nhatKy(maPhieu, nguonPhieu, kq, soTao) {
    var tom = kq.loi.concat(kq.nhac).slice(0, 20).map(function (l) { return (l.viTri ? '#' + l.viTri + ' ' : '') + l.ma + ': ' + l.thongBao; }).join('\n');
    KhoDuLieu.themDong('HopThuClaude', { maFile: maPhieu, tenFile: 'HopCho/' + (nguonPhieu || ''), thoiDiemDoc: KhoDuLieu.bayGioIso(), soNhiemVuTao: soTao,
      ketQua: KET_QUA_NHAT_KY[kq.trangThai], loi: tom }, PHIEN_CLAUDE, 'Hộp chờ Claude');
  }

  // Kết quả cho phiếu đã có nhiệm vụ trong hệ thống (lần chạy trước dừng giữa chừng, hoặc lỗi sau khi đã ghi nhiệm vụ).
  function _kqPhucHoi(cuaPhieu, thongBao) {
    return { trangThai: 'CANH_BAO', loi: [], boQua: [], vanBan: {}, yeuCau: [],
      nhac: [{ viTri: 0, maNgoai: '', ma: 'N10', khoa: '', thongBao: thongBao }],
      them: cuaPhieu.map(function (n, i) { return { __viTri: i + 1, maLienKet: n.maLienKet || '' }; }) };
  }
  function _cuaPhieu(maPhieu) {
    if (!HopChoThuan.RE_MA_PHIEU.test(maPhieu)) return [];
    KhoDuLieu._xoaCache('NhiemVu');
    return KhoDuLieu.docBang('NhiemVu').filter(function (n) { return n.maPhieuClaude === maPhieu; });
  }

  function _nguCanhPhieu(daDung) {
    return { donVi: KhoDuLieu.docBang('DM_DonVi'), linhVuc: KhoDuLieu.docBang('DM_LinhVuc'), chuongTrinh: KhoDuLieu.docBang('DM_ChuongTrinh'),
      nguoiDung: _nguoiPhuTrach(), homNay: _homNay(), tuyChon: _tuyChon(), dsVanBan: KhoDuLieu.docBang('DM_VanBan'), dsNhiemVu: KhoDuLieu.docBang('NhiemVu'),
      dsChiSo: KhoDuLieu.docBang('DM_ChiSo').map(function (c) { return c.maChiSo; }), maPhieuDaDung: daDung };
  }

  // Xử lý một phiếu (trong khóa). Trả {maPhieu, trangThai}.
  function _xuLyPhieu(sh, d) {
    var daDung = KhoDuLieu.docBang('HopThuClaude', { baoGomXoaMem: true }).map(function (r) { return String(r.maFile); });
    var dsNV = KhoDuLieu.docBang('NhiemVu');
    var maHopLe = HopChoThuan.RE_MA_PHIEU.test(d.maPhieu), kq, maCap = [];
    var ghiTrung = maHopLe && _daCoKetQua(sh, d.maPhieu);
    if (ghiTrung && daDung.indexOf(d.maPhieu) < 0) daDung.push(d.maPhieu);
    var cuaPhieu = (maHopLe && !ghiTrung) ? dsNV.filter(function (n) { return n.maPhieuClaude === d.maPhieu; }) : [];
    if (cuaPhieu.length) {
      // Phiếu đã có nhiệm vụ (lần chạy trước dừng trước khi ghi nhật ký hoặc ô kết quả): chỉ ghi phần còn thiếu, không ghi thêm nhiệm vụ.
      kq = _kqPhucHoi(cuaPhieu, 'Phiếu được hoàn tất sau lần chạy bị dừng; kiểm tra lại yêu cầu đầu vào');
      maCap = cuaPhieu.map(function (n) { return n.maNhiemVu; });
    } else {
      kq = HopChoThuan.keHoachPhieu({ maPhieu: d.maPhieu, nguonPhieu: d.nguonPhieu, hopDongJson: d.hopDongJson }, _nguCanhPhieu(daDung));
      if (kq.trangThai !== 'LOI') maCap = _ghiDuLieu(kq, d.maPhieu);
    }
    var o = HopChoThuan.ketQuaDong(kq, maCap, KhoDuLieu.bayGioIso());
    var dungMa = maHopLe && !ghiTrung && daDung.indexOf(d.maPhieu) < 0;
    if (dungMa) _nhatKy(d.maPhieu, d.nguonPhieu, kq, maCap.length);
    _ghiKetQua(sh, d.maPhieu, o);
    return { maPhieu: d.maPhieu, trangThai: kq.trangThai };
  }

  // Một phiếu lỗi bất ngờ không được chặn cả hộp chờ: ghi kết quả cho dòng đó rồi làm tiếp phiếu sau.
  function _xuLyAnToan(sh, d) {
    try { return _xuLyPhieu(sh, d); } catch (e) {
      var tb = String((e && (e.thongBao || e.message)) || e).slice(0, 500);
      try {
        var cua = _daCoKetQua(sh, d.maPhieu) ? [] : _cuaPhieu(d.maPhieu), kq;
        if (cua.length) kq = _kqPhucHoi(cua, 'Đã ghi nhiệm vụ nhưng lỗi khi hoàn tất phiếu (' + tb + '); kiểm tra lại yêu cầu đầu vào');
        else kq = { trangThai: 'LOI', nhac: [], them: [], boQua: [], loi: [{ viTri: 0, maNgoai: '', ma: 'LOI_HE_THONG', khoa: '', thongBao: 'Lỗi khi xử lý phiếu, chưa ghi nhiệm vụ nào: ' + tb }] };
        _ghiKetQua(sh, d.maPhieu, HopChoThuan.ketQuaDong(kq, cua.map(function (n) { return n.maNhiemVu; }), KhoDuLieu.bayGioIso()));
        return { maPhieu: d.maPhieu, trangThai: kq.trangThai };
      } catch (e2) {
        console.error('Hộp chờ: không ghi được kết quả phiếu ' + d.maPhieu + ': ' + e2);
        return { maPhieu: d.maPhieu, trangThai: 'LOI' };
      }
    }
  }

  // Lịch 5 phút. Không có phiếu chờ và không cần chép DanhMuc → thoát ngay, không lấy khóa.
  // Mỗi phiếu một lần khóa (người dùng web không phải chờ cả lượt); quá tuyChon.gioiHanMs (mặc định 4 phút) thì để phiếu còn lại cho lượt sau.
  function xuLyHopCho(tuyChon) {
    var batDau = Date.now(), gioiHan = (tuyChon && typeof tuyChon.gioiHanMs === 'number') ? tuyChon.gioiHanMs : GIOI_HAN_MS;
    var ss = _ss(), sh = ss.getSheetByName(SHEET_HOP_CHO);
    if (!sh) throw _loi('CHUA_THIET_LAP', 'Thiếu sheet ' + SHEET_HOP_CHO + ' trong ' + TEN_FILE);
    var canDM = _canChepDanhMuc();
    if (!_phieuCho(sh).length && !canDM) return { soPhieu: 0, ketQua: [], danhMuc: false };
    if (canDM) KhoDuLieu.khoa(function () { ghiDanhMuc(ss); });
    var ketQua = [], daXem = {};
    var chuaXem = function (x) { return !daXem[x.hang + '|' + x.maPhieu]; };
    for (var lan = 0; lan < TOI_DA_MOI_LAN; lan++) {
      if (lan > 0 && Date.now() - batDau > gioiHan) break;
      if (!_phieuCho(sh).filter(chuaXem).length) break;
      var kq = KhoDuLieu.khoa(function () {
        var d = _phieuCho(sh).filter(chuaXem)[0];
        if (!d) return null;
        daXem[d.hang + '|' + d.maPhieu] = true;
        return _xuLyAnToan(sh, _docPhieu(sh, d));
      });
      if (!kq) break;
      ketQua.push(kq);
    }
    return { soPhieu: ketQua.length, ketQua: ketQua, danhMuc: canDM };
  }

  // claude.nhap({hopDong, cheDo:'xemTruoc'|'ghi'}): dán hợp đồng JSON ngay trên web (đường C), cùng bộ kiểm tra và cách ghi với hộp chờ.
  function nhapTrucTiep(d, phien) {
    var s = String((d && d.hopDong) || '').trim().replace(/^```[a-zA-Z]*\s*/, '').replace(/\s*```$/, '');
    if (!s) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Chưa dán nội dung hợp đồng JSON');
    var ghi = d.cheDo === 'ghi';
    return (ghi ? KhoDuLieu.khoa : function (fn) { return fn(); })(function () {
      var gio = KhoDuLieu.bayGioIso().replace(/[-:]/g, ''), ma = 'CL-' + gio.slice(0, 8) + '-' + gio.slice(9, 15) + '-W' + Utilities.getUuid().replace(/-/g, '').slice(0, 6), maCap = [];
      var kq = HopChoThuan.keHoachPhieu({ maPhieu: ma, nguonPhieu: 'CHAT', hopDongJson: s }, _nguCanhPhieu([]));
      if (ghi && kq.trangThai !== 'LOI') { maCap = _ghiDuLieu(kq, ma); _nhatKy(ma, 'dán trên web bởi ' + (phien.email || phien.maNguoiDung), kq, maCap.length); }
      return { maPhieu: ghi && maCap.length ? ma : '', trangThai: kq.trangThai, loi: kq.loi, nhac: kq.nhac, boQua: kq.boQua, maNhiemVu: maCap, vanBan: kq.vanBan.khongCo ? null : { moi: !!kq.vanBan.moi, soKyHieu: (kq.vanBan.banGhi || {}).soKyHieu || '', trichYeu: (kq.vanBan.banGhi || {}).trichYeu || '' },
        nhiemVu: kq.them.map(function (n) { return { tenNhiemVu: n.tenNhiemVu, linhVucThucHien: n.linhVucThucHien || '', coQuanChuTri: n.coQuanChuTri || '', thoiHanThucHien: n.thoiHanThucHien || '', soDauVao: kq.yeuCau.filter(function (y) { return y.viTri === n.__viTri; }).length }; }) };
    });
  }

  // Sheet phụ trong file hộp chờ (TomTat), có hai dòng tiêu đề.
  function sheetPhu(ten, cot, tenCot) { return _sheetTieuDe(_ss(), ten, cot, tenCot); }

  return { TEN_FILE: TEN_FILE, sheetPhu: sheetPhu, KHOA_ID: KHOA_ID, KHOA_CO_DANH_MUC: KHOA_CO_DANH_MUC, PHIEN_CLAUDE: PHIEN_CLAUDE, TOI_DA_MOI_LAN: TOI_DA_MOI_LAN,
    thietLap: thietLap, ghiDanhMuc: ghiDanhMuc, xuLyHopCho: xuLyHopCho, HANDLERS: { 'claude.nhap': nhapTrucTiep } };
})();

// Hàm toàn cục để lịch (trigger) gọi theo tên.
function xuLyHopCho() { return HopChoGas.xuLyHopCho(); }
