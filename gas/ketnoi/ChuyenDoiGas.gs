/**
 * ChuyenDoiGas — chuyển dữ liệu một lần từ HTTD 2.0 (giai đoạn 5). File cũ chỉ ĐỌC, không bao giờ ghi.
 * Từng bước do ChuyenDoiThuan lập kế hoạch; ở đây đọc file cũ, ghi vào HTTD 3.0, lập lại kế hoạch để đối chiếu và ghi biên bản.
 * ID file cũ nằm ở Script Properties (ID_HTTD2_NGUON, ID_HTTD2_BO_CHI_TIEU), không trả về trình duyệt.
 */
var ChuyenDoiGas = (function () {
  // Tham chiếu LƯỜI tới KhoDuLieu (Apps Script nạp file theo thứ tự tên).
  function _loi(ma, thongBao, chiTiet) { return KhoDuLieu._loi(ma, thongBao, chiTiet); }
  var P_NGUON = 'ID_HTTD2_NGUON', P_BO_CHI_TIEU = 'ID_HTTD2_BO_CHI_TIEU', LA_THU = /^\s*\[thử\]/i, TOI_DA = 100;
  var BANG_DOC = ['DM_VanBan', 'DM_ChuongTrinh', 'DM_NguoiDung', 'DM_DonViDo', 'DM_DonVi', 'DM_LinhVuc', 'DM_KyBaoCao', 'DM_TrangThai', 'DM_ChiTieu', 'ChiTieu_PhanCong', 'ChiTieu_TrongBo', 'SoLieuChiTieu', 'SoLieuChiTieu_LichSu', 'NhiemVu', 'BaoCaoNhiemVu', 'BaoCaoNhiemVu_LichSu', 'NhatKy', 'CauHinh'];
  function _props() { return PropertiesService.getScriptProperties(); }
  function _mo(id) { try { return SpreadsheetApp.openById(id); } catch (e) { return null; } }
  function _laNgay(v) { return Object.prototype.toString.call(v) === '[object Date]'; }

  // Nhận đường dẫn Google Sheets hoặc mã file.
  function _tachId(v) { var s = String(v || '').trim(), m = /\/d\/([\w-]+)/.exec(s); return m ? m[1] : s; }

  function _moNguon() {
    var id = _props().getProperty(P_NGUON), ss = id ? _mo(id) : null, idBct = _props().getProperty(P_BO_CHI_TIEU);
    if (!id) throw _loi('CHUA_THIET_LAP', 'Chưa chọn file HTTD 2.0 để chuyển');
    if (!ss) throw _loi('CHUA_THIET_LAP', 'Không mở được file HTTD 2.0 (đã xóa, hoặc tài khoản chạy hệ thống không có quyền xem)');
    return { chinh: ss, boChiTieu: idBct ? _mo(idBct) : null };
  }

  // Đọc các sheet cũ cần dùng. Ngày thành chữ theo múi giờ của file; số hiện dạng phần trăm ("80%") lấy theo chữ hiển thị (Sheets lưu 0,8).
  function _docNguon() {
    var ng = _moNguon(), kq = {};
    Object.keys(ChuyenDoiThuan.SHEET).forEach(function (ten) {
      var sh = null, ss = ng.chinh;
      if (ng.boChiTieu && ChuyenDoiThuan.SHEET_BO_CHI_TIEU.indexOf(ten) >= 0) { sh = ng.boChiTieu.getSheetByName(ten); if (sh) ss = ng.boChiTieu; }
      if (!sh) sh = ng.chinh.getSheetByName(ten);
      if (!sh || !sh.getLastRow()) return;
      var rg = sh.getDataRange(), gt = rg.getValues(), hien = rg.getDisplayValues(), tz = ss.getSpreadsheetTimeZone();
      kq[ten] = gt.map(function (r, i) { return r.map(function (v, k) {
        if (_laNgay(v)) return Utilities.formatDate(v, tz, "yyyy-MM-dd'T'HH:mm:ss");
        return typeof v === 'number' && /%\s*$/.test(hien[i][k]) ? hien[i][k] : v;
      }); });
    });
    return kq;
  }

  // Biên bản các lần chuyển thật, cũ trước mới sau, kèm mã bước.
  function _bienBan() {
    return KhoDuLieu.docBang('DoiChieuChuyenDoi').map(function (r) { var m = /^DC-([A-Za-z]+)-/.exec(r.maDoiChieu); return m ? Object.assign({ buoc: m[1] }, r) : null; }).filter(Boolean)
      .sort(function (a, b) { return a.thoiGian < b.thoiGian ? -1 : 1; });
  }

  // Dòng đã có sẵn và khác HTTD 2.0 ngay từ lần chuyển đầu: thường là số nhập thử, không được coi là khớp. Các lần chạy sau đọc lại
  // danh sách này trong biên bản đầu tiên; dòng sửa trong HTTD 3.0 SAU khi chuyển thì không tính.
  var CO_SAN = 'Có sẵn trước khi chuyển, khác HTTD 2.0: ';
  function _dongCoSan(r) { return String(r.chiTiet || '').split('\n').filter(function (x) { return x.indexOf(CO_SAN) === 0; })[0] || ''; }
  function _khacTruoc(maBuoc, khac) {
    if (maBuoc === 'cauHinh' || !khac.length) return [];
    var bb = _bienBan().filter(function (r) { return r.buoc === maBuoc; }); if (!bb.length) return khac.slice();
    if (bb.some(function (r) { return r.ketQua === 'DAT'; })) return [];
    var dong = _dongCoSan(bb[0]), ds = dong ? dong.slice(CO_SAN.length).split(', ') : [];
    return khac.filter(function (m) { return ds.indexOf(String(m)) >= 0; });
  }
  function _baoKhac(ds) { return ds.length + ' dòng đã có sẵn trong HTTD 3.0 từ trước khi chuyển và khác HTTD 2.0 (' + ds.slice(0, 20).join(', ') + (ds.length > 20 ? '…' : '') + '). Hệ thống giữ bản HTTD 3.0. Nếu đó là dữ liệu nhập thử thì dọn ở khối "Dọn dữ liệu thử" rồi chạy lại bước này.'; }

  function _docDich(bang) {
    var d = {}; (bang || BANG_DOC).forEach(function (b) { KhoDuLieu._xoaCache(b); d[b] = KhoDuLieu.docBang(b, { baoGomXoaMem: true }); });
    d.__daChuyen = {}; _bienBan().forEach(function (r) { if (r.ketQua === 'DAT') d.__daChuyen[r.buoc] = 1; });
    // Người dùng, nhiệm vụ, chỉ tiêu đã xóa mềm vẫn giữ mã nên vẫn tính là "đã có"; các bảng khác lớp thuần tự lọc.
    return d;
  }
  function _buoc(ma) { var b = ChuyenDoiThuan.BUOC.filter(function (x) { return x.ma === ma; })[0]; if (!b) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Không có bước chuyển "' + ma + '"'); return b; }
  function _tomTat(b, kq) {
    var cat = function (ds) { return ds.slice(0, TOI_DA); };
    return { ma: b.ma, ten: b.ten, nguon: kq.nguon, soThem: kq.them.length, soSua: kq.sua.length, daCo: kq.daCo, khac: cat(kq.khac), soKhac: kq.khac.length, boQua: cat(kq.boQua), soBoQua: kq.boQua.length, loi: cat(kq.loi), soLoi: kq.loi.length, canhBao: cat(kq.canhBao), soCanhBao: kq.canhBao.length };
  }

  // Chạy thử trong bộ nhớ đến hết bước denBuoc (không truyền = tất cả). Một bước hỏng (thiếu sheet) không chặn các bước sau.
  function _thu(denBuoc) {
    var ng = _docNguon(), d = _docDich(), ds = [];
    for (var i = 0; i < ChuyenDoiThuan.BUOC.length; i++) {
      var b = ChuyenDoiThuan.BUOC[i];
      try { var kq = ChuyenDoiThuan.keHoach(b.ma, ng, d), kt = _khacTruoc(b.ma, kq.khac); if (kt.length) kq.canhBao.unshift(_baoKhac(kt)); ds.push(_tomTat(b, kq)); d = ChuyenDoiThuan.apDung(d, b.bang, kq); }
      catch (e) { if (!e.thongBao) throw e; ds.push(_tomTat(b, { nguon: 0, them: [], sua: [], daCo: 0, khac: [], boQua: [], loi: [{ ma: '', lyDo: e.thongBao }], canhBao: [] })); }
      if (b.ma === denBuoc) break;
    }
    return ds;
  }

  function _ghi(b, kq, phien) {
    var canCu = 'Chuyển từ HTTD 2.0: ' + b.ten;
    if (['SoLieuChiTieu_LichSu', 'BaoCaoNhiemVu_LichSu', 'NhatKy'].indexOf(b.bang) >= 0) { KhoDuLieu.themNhieuThang(b.bang, kq.them); return; }
    if (kq.them.length || kq.sua.length) KhoDuLieu.ghiLo(b.bang, { them: kq.them, sua: kq.sua }, phien, canCu, { capMa: true });
    // Bảng tổng hợp không chép từ bản cũ mà tính lại từ số liệu, báo cáo vừa chuyển.
    var theoKy = {}, cot = b.bang === 'SoLieuChiTieu' ? 'maChiTieu' : b.bang === 'BaoCaoNhiemVu' ? 'ma' : '';
    if (cot) kq.them.forEach(function (r) { var t = theoKy[r.kyBaoCao] = theoKy[r.kyBaoCao] || []; if (t.indexOf(r[cot]) < 0) t.push(r[cot]); });
    Object.keys(theoKy).forEach(function (k) { var ky = KhoDuLieu.timDong('DM_KyBaoCao', k); if (cot === 'ma') BaoCaoGas.tinhTongHop(theoKy[k], ky, phien); else SoLieuGas.ghiTongHop(theoKy[k], ky, phien); });
  }

  // chuyenDoi.chay({buoc, thu}): thu = chạy thử, không ghi. Chạy thật thì ghi, đối chiếu lại và lưu biên bản.
  function chay(d, phien) {
    var b = _buoc(d && d.buoc);
    if (d.thu) { _moNguon(); return _thu(b.ma).pop(); }
    var ng = _docNguon();
    return KhoDuLieu.khoa(function () {
      var truoc = ChuyenDoiThuan.keHoach(b.ma, ng, _docDich()), coSan = _khacTruoc(b.ma, truoc.khac); if (coSan.length) truoc.canhBao.unshift(_baoKhac(coSan)); _ghi(b, truoc, phien);
      var sau = ChuyenDoiThuan.keHoach(b.ma, ng, _docDich()), kq = _tomTat(b, sau), dat = !sau.them.length && !sau.sua.length && !sau.loi.length && !coSan.length, gio = KhoDuLieu.bayGioIso();
      kq.soThem = truoc.them.length; kq.soSua = truoc.sua.length; kq.canhBao = truoc.canhBao.slice(0, TOI_DA); kq.soCanhBao = truoc.canhBao.length; kq.ketQua = dat ? 'DAT' : 'LECH';
      var chiTiet = ['Thêm ' + truoc.them.length + ', cập nhật ' + truoc.sua.length, 'bỏ qua ' + sau.boQua.length, 'lỗi ' + sau.loi.length].join(', ') + (coSan.length ? '\n' + CO_SAN + coSan.join(', ') : '')
        + sau.boQua.concat(sau.loi).slice(0, 30).map(function (x) { return '\n' + x.ma + ': ' + x.lyDo; }).join('');
      kq.bienBan = { maDoiChieu: 'DC-' + b.ma + '-' + KhoDuLieu.maThoiGian('NhatKy').slice(3), thoiGian: gio, sheet: b.bang, hangMuc: b.ten, nguon: String(sau.nguon), dich: String(sau.daCo), ketQua: kq.ketQua, chiTiet: chiTiet };
      KhoDuLieu.themDongThang('DoiChieuChuyenDoi', Object.assign({}, kq.bienBan));
      return kq;
    });
  }

  function thuTatCa() { return { buoc: _thu() }; }

  // chuyenDoi.datNguon({nguon, boChiTieu}): đường dẫn hoặc mã file HTTD 2.0; boChiTieu chỉ cần khi Bộ chỉ tiêu để ở file riêng.
  function datNguon(d) {
    var id = _tachId(d && d.nguon), idBct = _tachId(d && d.boChiTieu), ss = id ? _mo(id) : null;
    function sai(khoa, tb) { throw _loi('DU_LIEU_KHONG_HOP_LE', tb, [{ khoa: khoa, thongBao: tb }]); }
    if (!ss) sai('nguon', 'Không mở được file này. Dán đường dẫn Google Sheets của HTTD 2.0 và bảo đảm tài khoản chạy hệ thống xem được file');
    if (!ss.getSheetByName('DM_NhiemVu')) sai('nguon', 'File "' + ss.getName() + '" không có sheet DM_NhiemVu, không phải dữ liệu HTTD 2.0');
    var bct = idBct ? _mo(idBct) : null;
    if (idBct && !(bct && bct.getSheetByName('2_DM_CHITIEU'))) sai('boChiTieu', 'File Bộ chỉ tiêu không mở được hoặc không có sheet 2_DM_CHITIEU');
    _props().setProperty(P_NGUON, id); _props().setProperty(P_BO_CHI_TIEU, idBct);
    return { tenNguon: ss.getName(), tenBoChiTieu: bct ? bct.getName() : '' };
  }

  function _dsThu() { return KhoDuLieu.docBang('NhiemVu').filter(function (n) { return LA_THU.test(String(n.tenNhiemVu || '').normalize('NFC')); }); }

  // Chỉ tiêu chuẩn thử: tên bắt đầu "[Thử]" và chưa ghép vào bộ chỉ tiêu nào.
  function _dsChiTieuThu() {
    var dung = {}; KhoDuLieu.docBang('ChiTieu_TrongBo').forEach(function (t) { if (t.maChiTieu) dung[t.maChiTieu] = 1; });
    return KhoDuLieu.docBang('DM_ChiTieu').filter(function (c) { return LA_THU.test(String(c.tenChiTieu || '').normalize('NFC')) && !dung[c.maChiTieu]; });
  }

  // Số liệu, phân công nhập trong HTTD 3.0 trước khi chuyển (thường là nhập thử). Bước Số liệu đã chuyển xong thì không dọn hàng loạt nữa,
  // trừ khi biên bản ghi rõ còn dòng có sẵn khác HTTD 2.0 (dọn rồi chuyển lại từ đầu).
  function _daChuyenSoLieu() {
    var bb = _bienBan().filter(function (r) { return r.buoc === 'soLieu'; });
    return bb.some(function (r) { return r.ketQua === 'DAT' || (!/^thêm 0,/i.test(String(r.chiTiet)) && !_dongCoSan(r)); });
  }
  function _soLieuTruoc() { return ['ChiTieu_PhanCong', 'SoLieuChiTieu', 'SoLieuChiTieu_LichSu', 'TongHopChiTieuKy'].map(function (b) { var kc = SoDo.khoaChinh(b); return { bang: b, ma: KhoDuLieu.docBang(b).map(function (r) { return r[kc]; }) }; }); }

  function doc() {
    var id = _props().getProperty(P_NGUON), idBct = _props().getProperty(P_BO_CHI_TIEU), ss = id ? _mo(id) : null, bct = idBct ? _mo(idBct) : null, cuoi = {};
    _bienBan().forEach(function (r) { cuoi[r.buoc] = r; });
    return { coNguon: !!ss, tenNguon: ss ? ss.getName() : '', tenBoChiTieu: bct ? bct.getName() : '', soThu: _dsThu().length, soChiTieuThu: _dsChiTieuThu().length, soSoLieuTruoc: _daChuyenSoLieu() ? 0 : _soLieuTruoc().reduce(function (a, x) { return a + x.ma.length; }, 0),
      buoc: ChuyenDoiThuan.BUOC.map(function (b) { var r = cuoi[b.ma]; return { ma: b.ma, ten: b.ten, bienBan: r ? { thoiGian: r.thoiGian, nguon: r.nguon, dich: r.dich, ketQua: r.ketQua, chiTiet: r.chiTiet } : null }; }) };
  }

  // chuyenDoi.donThu({thu}): nhiệm vụ và chỉ tiêu chuẩn tên bắt đầu bằng "[Thử]" cùng báo cáo, yêu cầu, số liệu, phân công, tổng hợp, minh chứng liên quan → Xóa mềm (khôi phục được trong Sheets).
  // Văn bản có trích yếu "[Thử]" cũng dọn nếu không còn nhiệm vụ thật nào dùng.
  // soLieu: true → dọn cả MỌI số liệu, phân công nhập trong HTTD 3.0 trước khi chuyển; đã chuyển rồi thì từ chối.
  function donThu(d, phien) {
    return KhoDuLieu.khoa(function () {
      if (d && d.soLieu && _daChuyenSoLieu()) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Số liệu đã chuyển từ HTTD 2.0 nên không dọn hàng loạt được nữa. Sửa hoặc xóa từng dòng.');
      ['NhiemVu', 'BaoCaoNhiemVu', 'YeuCauDauVao', 'TongHopNhiemVuKy', 'MinhChung', 'DM_VanBan', 'DM_ChiTieu', 'ChiTieu_TrongBo', 'ChiTieu_PhanCong', 'SoLieuChiTieu', 'TongHopChiTieuKy', 'BaoCaoNhiemVu_LichSu', 'SoLieuChiTieu_LichSu'].forEach(KhoDuLieu._xoaCache);
      var nv = {}, ct = {}, dem = 0, viec = [], ds = _dsThu(), dsCT = _dsChiTieuThu(), doiTuong = {};
      dsCT.forEach(function (c) { ct[c.maChiTieu] = 1; });
      ds.forEach(function (n) { nv[n.maNhiemVu] = 1; doiTuong['NhiemVu|' + n.maNhiemVu] = 1; });
      function them(bang, loc) { var kc = SoDo.khoaChinh(bang), r = KhoDuLieu.docBang(bang).filter(loc); if (r.length) viec.push({ bang: bang, ma: r.map(function (x) { return x[kc]; }) }); return r; }
      function dem2(bang, loc) { var r = them(bang, loc); dem += r.length; r.forEach(function (x) { doiTuong[bang + '|' + x[SoDo.khoaChinh(bang)]] = 1; }); }
      dem2('BaoCaoNhiemVu', function (r) { return nv[r.ma]; }); dem2('YeuCauDauVao', function (r) { return nv[r.maNhiemVu]; }); dem2('TongHopNhiemVuKy', function (r) { return nv[r.ma]; });
      dem2('BaoCaoNhiemVu_LichSu', function (r) { return nv[r.ma]; });   // còn bản lịch sử trỏ tới nhiệm vụ đã dọn thì kiểm tra đêm báo lệch mãi
      ['ChiTieu_PhanCong', 'SoLieuChiTieu', 'SoLieuChiTieu_LichSu', 'TongHopChiTieuKy'].forEach(function (b) { dem2(b, function (r) { return ct[r.maChiTieu]; }); });
      dem2('MinhChung', function (r) { return doiTuong[r.loaiDoiTuong + '|' + r.maDoiTuong]; });
      them('NhiemVu', function (r) { return nv[r.maNhiemVu]; }); them('DM_ChiTieu', function (r) { return ct[r.maChiTieu]; });
      var dung = {}; KhoDuLieu.docBang('NhiemVu').forEach(function (n) { if (!nv[n.maNhiemVu]) dung[n.vanBanGiaoNhiemVu] = 1; });
      dem2('DM_VanBan', function (v) { return LA_THU.test(String(v.trichYeu || '').normalize('NFC')) && !dung[v.maVanBan]; });
      var soSL = 0;
      if (d && d.soLieu) _soLieuTruoc().forEach(function (x) {
        var v = viec.filter(function (y) { return y.bang === x.bang; })[0]; if (!v) viec.push(v = { bang: x.bang, ma: [] });
        x.ma.forEach(function (m) { if (v.ma.indexOf(m) < 0) { v.ma.push(m); soSL++; } });
      });
      viec = viec.filter(function (v) { return v.ma.length; });
      if (!(d && d.thu)) viec.forEach(function (v) { KhoDuLieu.ghiLo(v.bang, { sua: v.ma.map(function (m) { return { ma: m, thayDoi: { tinhTrang: 'Xóa mềm' }, hanhDong: 'NGUNG' }; }) }, phien, 'Dọn dữ liệu thử trước khi vận hành', { capMa: true }); });
      return { soNhiemVu: ds.length, soChiTieu: dsCT.length, soLienQuan: dem, soSoLieu: soSL, ten: ds.map(function (n) { return n.maNhiemVu + ' ' + n.tenNhiemVu; }).concat(dsCT.map(function (c) { return c.maChiTieu + ' ' + c.tenChiTieu; })).slice(0, TOI_DA) };
    });
  }

  var HANDLERS = { 'chuyenDoi.doc': doc, 'chuyenDoi.datNguon': datNguon, 'chuyenDoi.thuTatCa': thuTatCa, 'chuyenDoi.chay': chay, 'chuyenDoi.donThu': donThu };
  return { HANDLERS: HANDLERS };
})();
