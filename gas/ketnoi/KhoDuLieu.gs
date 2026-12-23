/**
 * KhoDuLieu — lớp kết nối Google Sheets: đọc bảng, thêm, cập nhật, cấp mã, ghi nhật ký.
 * Mọi ghi vào bảng nghiệp vụ/danh mục đi qua khóa LockService 30 giây.
 */
var KhoDuLieu = (function () {
  var _cacheSS = {}, _cacheBang = {};
  var KIEU_CHU = { text: 1, textarea: 1, email: 1, json: 1, multiselect: 1, date: 1, datetime: 1, select: 1, ref: 1 };

  function _loi(ma, thongBao, chiTiet) { var e = new Error(ma + ': ' + thongBao); e.ma = ma; e.thongBao = thongBao; if (chiTiet) e.chiTiet = chiTiet; return e; }
  function _props() { return PropertiesService.getScriptProperties(); }

  // ID spreadsheet theo tên file, lưu trong Script Properties khóa ID_<tenFile>.
  function idFile(tenFile) {
    var id = _props().getProperty('ID_' + tenFile);
    if (!id) throw _loi('CHUA_THIET_LAP', 'Chưa thiết lập file ' + tenFile + '. Chạy ThietLap.thietLapLanDau trước.');
    return id;
  }
  function _ss(tenFile) { if (!_cacheSS[tenFile]) _cacheSS[tenFile] = SpreadsheetApp.openById(idFile(tenFile)); return _cacheSS[tenFile]; }
  function _sheet(tenBang) {
    var b = SoDo.BANG[tenBang]; if (!b) throw _loi('KHONG_TIM_THAY', 'Không có bảng ' + tenBang);
    var sh = _ss(b.file).getSheetByName(tenBang);
    if (!sh) throw _loi('CHUA_THIET_LAP', 'Thiếu sheet ' + tenBang + ' trong ' + b.file);
    return sh;
  }

  // Thời điểm hiện tại dạng ISO +07:00.
  function bayGioIso() { return ThoiGian.tuMs(Date.now()); }

  // Chạy fn dưới khóa toàn cục 30 giây. Tái nhập được: nếu lần chạy này đang giữ khóa thì chạy thẳng.
  var _dangGiuKhoa = false;
  function khoa(fn) {
    if (_dangGiuKhoa) return fn();
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(30000)) throw _loi('HE_THONG_BAN', 'Hệ thống đang bận, vui lòng thử lại sau ít giây');
    _dangGiuKhoa = true;
    // Đẩy hết dữ liệu xuống Sheets TRƯỚC khi nhả khóa: Apps Script ghi trễ, nhả sớm thì lần chạy khác đọc getLastRow cũ và ghi đè.
    try { var kq = fn(); SpreadsheetApp.flush(); return kq; }
    catch (e) { try { SpreadsheetApp.flush(); } catch (e2) { console.error('flush: ' + e2); } throw e; }
    finally { _dangGiuKhoa = false; lock.releaseLock(); }
  }

  // Tiêu đề dòng 1 phải khớp sơ đồ (cột thừa ở cuối được bỏ qua). Lệch → trả thông báo, khớp → null.
  // Ghi theo thứ tự cột sơ đồ vào sheet lệch tiêu đề sẽ làm lệch dữ liệu, nên mọi đọc/ghi bảng đó phải dừng.
  function _lechTieuDe(tenBang, hang1) {
    var cot = SoDo.BANG[tenBang].cot;
    for (var i = 0; i < cot.length; i++) {
      if (String(hang1[i] === undefined ? '' : hang1[i]) !== cot[i].khoa) {
        return 'Sheet ' + tenBang + ' có tiêu đề cột khác sơ đồ (cột ' + (i + 1) + ': "' + (hang1[i] === undefined ? '' : hang1[i]) + '" thay vì "' + cot[i].khoa + '"). Chạy lại chayThietLapLanDau; nếu vẫn báo, liên hệ quản trị.';
      }
    }
    return null;
  }
  function kiemTieuDe(tenBang) {
    var sh = _sheet(tenBang);
    if (sh.getLastRow() < 1) return null;
    return _lechTieuDe(tenBang, sh.getRange(1, 1, 1, SoDo.BANG[tenBang].cot.length).getValues()[0]);
  }

  // Đọc toàn bộ bản ghi của bảng (cache trong một lần chạy). tuyChon.baoGomXoaMem = true để lấy cả bản ghi xóa mềm.
  function docBang(tenBang, tuyChon) {
    if (!_cacheBang[tenBang]) {
      var sh = _sheet(tenBang);
      var gt = sh.getLastRow() >= 1 ? sh.getRange(1, 1, Math.max(sh.getLastRow(), 2), SoDo.BANG[tenBang].cot.length).getValues() : [[], []];
      var lech = sh.getLastRow() >= 1 ? _lechTieuDe(tenBang, gt[0]) : null;
      if (lech) throw _loi('CHUA_THIET_LAP', lech);
      _cacheBang[tenBang] = Bang.tuMaTran(tenBang, gt).banGhi;
    }
    var ds = _cacheBang[tenBang];
    return (tuyChon && tuyChon.baoGomXoaMem) ? ds.slice() : ds.filter(function (r) { return r.tinhTrang !== 'Xóa mềm'; });
  }
  function _xoaCache(tenBang) { delete _cacheBang[tenBang]; }

  // Tìm một bản ghi theo khóa chính (kể cả xóa mềm). Trả null nếu không có.
  function timDong(tenBang, ma) {
    var kc = SoDo.khoaChinh(tenBang);
    return docBang(tenBang, { baoGomXoaMem: true }).filter(function (r) { return String(r[kc]) === String(ma); })[0] || null;
  }

  // Bản đồ tham chiếu {bang: [mã...]} cho các cột ref/multiselect của bảng.
  function thamChieuCua(tenBang) {
    var tc = {};
    SoDo.BANG[tenBang].cot.forEach(function (c) {
      if (c.thamChieu && !tc[c.thamChieu]) { var kc = SoDo.khoaChinh(c.thamChieu); tc[c.thamChieu] = docBang(c.thamChieu).map(function (r) { return r[kc]; }); }
    });
    return tc;
  }

  // Bảo đảm sheet có ít nhất dongCuoi dòng. Lưới của sheet có số dòng cố định (5.002 sau lần thiết lập); ghi vào dòng ngoài lưới
  // sẽ báo lỗi, nên nới thêm mỗi lần ít nhất 1.000 dòng.
  function _baoDamDong(sh, dongCuoi) {
    var max = sh.getMaxRows();
    if (dongCuoi > max) sh.insertRowsAfter(max, Math.max(dongCuoi - max, 1000));
  }

  // Định dạng ô của một dòng đã qua Bang.thanhDong: cột chữ là '@' để Sheets không tự đổi kiểu; riêng ô bắt đầu bằng
  // dấu nháy đơn (chữ mở đầu bằng = + - @) để General, vì dấu nháy là cách chuẩn giữ chữ ở định dạng này.
  function _dinhDang(cot, dong) {
    return cot.map(function (c, i) { return (typeof dong[i] === 'string' && dong[i].charAt(0) === "'") ? 'General' : (KIEU_CHU[c.kieu] ? '@' : 'General'); });
  }
  // Định dạng ô của một dòng: cột chữ là '@' để Sheets không tự đổi kiểu.
  function _ghiDong(sh, viTri, tenBang, banGhi) {
    var cot = SoDo.BANG[tenBang].cot;
    _baoDamDong(sh, viTri);
    var rg = sh.getRange(viTri, 1, 1, cot.length), dong = Bang.thanhDong(tenBang, banGhi);
    rg.setNumberFormats([_dinhDang(cot, dong)]);
    rg.setValues([dong]);
  }

  // Cấp mã tiếp theo cho bảng từ sheet BoDem (gọi bên trong khóa).
  function capMa(tenBang) {
    var cap = _capLoatMa(tenBang, 1);
    cap.luu();
    return cap.ma[0];
  }

  // Cấp n mã liên tiếp (gọi bên trong khóa). maGhiSan: mã đã ghi sẵn ở các dòng khác của cùng lô, mã mới phải lớn hơn. Chưa ghi BoDem: gọi luu() sau khi dữ liệu đã ghi xong, để lô lỗi không làm nhảy số.
  function _capLoatMa(tenBang, n, maGhiSan) {
    var b = SoDo.BANG[tenBang];
    var sh = _sheet('BoDem'), gt = sh.getLastRow() >= 3 ? sh.getRange(3, 1, sh.getLastRow() - 2, 3).getValues() : [];
    var nam = new Date().getFullYear(), viTri = -1, soHienTai = 0, namLuu = nam;
    for (var i = 0; i < gt.length; i++) if (String(gt[i][0]) === b.tienToMa) { viTri = i + 3; namLuu = Number(gt[i][1]) || nam; soHienTai = Number(gt[i][2]) || 0; break; }
    // Bộ đếm có thể thấp hơn mã thật (lần ghi trước đứt giữa chừng, sheet sửa tay): lấy số lớn hơn giữa bộ đếm và mã đang có.
    var kc = SoDo.khoaChinh(tenBang), lonNhat = MaSo.soLonNhat(tenBang, docBang(tenBang, { baoGomXoaMem: true }).map(function (r) { return r[kc]; }).concat(maGhiSan || []), nam);
    if (b.dinhDangMa === 'NAM-4' && namLuu !== nam) { soHienTai = 0; namLuu = nam; }
    if (lonNhat > soHienTai) soHienTai = lonNhat;
    var ma = [], kq = null;
    for (var k = 0; k < n; k++) {
      kq = MaSo.sinh(tenBang, { soHienTai: soHienTai, nam: namLuu, namHienTai: nam });
      ma.push(kq.ma); soHienTai = kq.soMoi; namLuu = kq.nam || nam;
    }
    return { ma: ma, luu: function () {
      if (!kq) return;
      if (viTri < 0) sh.appendRow([b.tienToMa, kq.nam || nam, kq.soMoi]); else sh.getRange(viTri, 2, 1, 2).setValues([[kq.nam || nam, kq.soMoi]]);
    } };
  }

  // Mã theo thời gian (nhật ký, phiên…): <tiền tố>-<yyyyMMddHHmmss>-<8 ký tự ngẫu nhiên>. Nhớ các mã đã cấp trong lần chạy
  // này để hai lô ghi liền nhau trong cùng một giây (ví dụ ghép theo bảng: lô chỉ tiêu chuẩn rồi lô dòng) không bao giờ trùng.
  var _maDaCap = {};
  function maThoiGian(tenBang) {
    var t = bayGioIso().replace(/[-:T]/g, '').slice(0, 14), ma;
    do { ma = SoDo.BANG[tenBang].tienToMa + '-' + t + '-' + Utilities.getUuid().replace(/-/g, '').slice(0, 8).toLowerCase(); } while (_maDaCap[ma]);
    _maDaCap[ma] = true;
    return ma;
  }

  // Thêm dòng không kiểm tra sơ đồ (nhật ký, phiên, lịch sử), nhưng vẫn dưới khóa để hai lần ghi đồng thời không đè nhau.
  function themDongThang(tenBang, banGhi) {
    var kc = SoDo.khoaChinh(tenBang), r = Object.assign({}, banGhi);
    if (!r[kc]) r[kc] = maThoiGian(tenBang);
    if (!r.tinhTrang) r.tinhTrang = 'Hoạt động';
    if (!r.taoLuc) r.taoLuc = bayGioIso();
    return khoa(function () {
      var sh = _sheet(tenBang);
      _ghiDong(sh, sh.getLastRow() + 1, tenBang, r);
      _xoaCache(tenBang);
      return r;
    });
  }

  // Ghi nhiều dòng một lần, không kiểm tra sơ đồ (kết quả toàn vẹn, lịch sử, biên bản chuyển đổi).
  function themNhieuThang(tenBang, ds) {
    if (!ds || !ds.length) return 0;
    var kc = SoDo.khoaChinh(tenBang), gio = bayGioIso();
    var dong = ds.map(function (r0) { var r = Object.assign({ tinhTrang: 'Hoạt động', taoLuc: gio }, r0); if (!r[kc]) r[kc] = maThoiGian(tenBang); return r; });
    return khoa(function () {
      var sh = _sheet(tenBang);
      _ghiKhoi(sh, sh.getLastRow() + 1, tenBang, dong);
      _xoaCache(tenBang);
      return dong.length;
    });
  }

  // Đọc tối đa n dòng CUỐI của bảng lớn chỉ thêm vào cuối (nhật ký, sao lưu…), không đọc cả bảng.
  function docCuoi(tenBang, n) {
    var sh = _sheet(tenBang), cuoi = sh.getLastRow(), soCot = SoDo.BANG[tenBang].cot.length;
    if (cuoi < 3) return [];
    var hang1 = sh.getRange(1, 1, 1, soCot).getValues()[0], lech = _lechTieuDe(tenBang, hang1);
    if (lech) throw _loi('CHUA_THIET_LAP', lech);
    var dau = Math.max(3, cuoi - n + 1);
    return Bang.tuMaTran(tenBang, [hang1, []].concat(sh.getRange(dau, 1, cuoi - dau + 1, soCot).getValues())).banGhi
      .map(function (r) { r.__dong += dau - 3; return r; });
  }

  // Xóa hẳn các dòng thỏa điều kiện. CHỈ dùng cho bảng kỹ thuật (phiên đăng nhập, kết quả toàn vẹn cũ); dữ liệu nghiệp vụ dùng Xóa mềm.
  function xoaDong(tenBang, dieuKien) {
    if (tenBang !== 'PhienDangNhap' && tenBang !== 'KiemTraToanVen') throw _loi('LOI_HE_THONG', 'Không được xóa dòng của bảng ' + tenBang);
    return khoa(function () {
      _xoaCache(tenBang);
      var so = docBang(tenBang, { baoGomXoaMem: true }).filter(dieuKien).map(function (r) { return r.__dong; }).sort(function (a, b) { return b - a; });
      var sh = _sheet(tenBang), conLai = sh.getMaxRows() - so.length;
      if (so.length && conLai <= 2) sh.insertRowsAfter(sh.getMaxRows(), 1000);   // Sheets không cho xóa hết các dòng không cố định
      for (var i = 0; i < so.length;) {                    // gộp các dòng liền nhau, xóa từ dưới lên
        var k = i; while (k + 1 < so.length && so[k + 1] === so[k] - 1) k++;
        sh.deleteRows(so[k], k - i + 1);
        i = k + 1;
      }
      _xoaCache(tenBang);
      return so.length;
    });
  }

  // Ghi một dòng nhật ký hệ thống.
  function ghiNhatKy(o) {
    var d = NhatKy.dong(Object.assign({ bayGioIso: bayGioIso() }, o));
    return themDongThang('NhatKy', d);
  }

  // Điền giá trị mặc định của sơ đồ cho cột còn trống.
  function _dienMacDinh(tenBang, r) {
    SoDo.BANG[tenBang].cot.forEach(function (c) { if ((r[c.khoa] === undefined || r[c.khoa] === '') && c.macDinh !== undefined) r[c.khoa] = c.macDinh; });
    return r;
  }

  // Người thực hiện ghi vào Tạo bởi, Cập nhật bởi: tài khoản chưa có email thì ghi mã người dùng.
  function nguoiCua(phien) { return (phien && (phien.email || phien.maNguoiDung)) || 'he-thong'; }

  // Kiểm bản ghi sau khi sửa. Ô tham chiếu giữ nguyên giá trị cũ thì không kiểm lại: danh mục có thể đã ngừng mã đó,
  // không vì thế mà chặn việc sửa các cột khác.
  function _kiemSua(tenBang, cu, moi, tc) {
    var kt = Bang.kiemTra(tenBang, moi, { thamChieu: tc });
    var loi = kt.loi.filter(function (l) { var c = SoDo.cot(tenBang, l.khoa); return !(c && c.thamChieu && JSON.stringify(cu[l.khoa]) === JSON.stringify(moi[l.khoa])); });
    return { hopLe: !loi.length, loi: loi };
  }

  // Thêm bản ghi có kiểm tra, cấp mã, nhật ký. Trả bản ghi đã ghi.
  function themDong(tenBang, banGhi, phien, canCu) {
    var b = SoDo.BANG[tenBang], kc = SoDo.khoaChinh(tenBang), gio = bayGioIso();
    return khoa(function () {
      _xoaCache(tenBang);
      var r = _dienMacDinh(tenBang, Object.assign({}, banGhi));
      if (b.dinhDangMa !== 'TU_NHAP') r[kc] = capMa(tenBang);
      else {
        if (!MaSo.hopLe(tenBang, String(r[kc] || ''))) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Mã "' + (r[kc] || '') + '" không hợp lệ (2–30 ký tự chữ, số, . _ -)', [{ khoa: kc }]);
        if (timDong(tenBang, r[kc])) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Mã ' + r[kc] + ' đã tồn tại', [{ khoa: kc }]);
      }
      r.taoLuc = gio; r.taoBoi = nguoiCua(phien); r.capNhatLuc = gio; r.capNhatBoi = r.taoBoi; r.tinhTrang = 'Hoạt động';
      var kt = Bang.kiemTra(tenBang, r, { thamChieu: thamChieuCua(tenBang) });
      if (!kt.hopLe) throw _loi('DU_LIEU_KHONG_HOP_LE', kt.loi.map(function (l) { return l.thongBao; }).join('; '), kt.loi);
      var sh = _sheet(tenBang);
      _ghiDong(sh, sh.getLastRow() + 1, tenBang, r);
      _xoaCache(tenBang);
      ghiNhatKy({ phien: phien, hanhDong: 'THEM', bang: tenBang, ma: r[kc], sau: r, canCu: canCu || '' });
      return r;
    });
  }

  // Cập nhật một phần bản ghi theo khóa chính; ghi nhật ký khác biệt. tuyChon.hanhDong mặc định 'SUA'.
  function capNhatDong(tenBang, ma, thayDoi, phien, canCu, tuyChon) {
    var kc = SoDo.khoaChinh(tenBang), gio = bayGioIso();
    return khoa(function () {
      _xoaCache(tenBang);
      var cu = timDong(tenBang, ma);
      if (!cu) throw _loi('KHONG_TIM_THAY', 'Không tìm thấy ' + tenBang + ' có mã ' + ma);
      var moi = Object.assign({}, cu, thayDoi);
      moi[kc] = cu[kc]; moi.taoLuc = cu.taoLuc; moi.taoBoi = cu.taoBoi; moi.capNhatLuc = gio; moi.capNhatBoi = nguoiCua(phien);
      delete moi.__dong;
      var kt = _kiemSua(tenBang, cu, moi, thamChieuCua(tenBang));
      if (!kt.hopLe) throw _loi('DU_LIEU_KHONG_HOP_LE', kt.loi.map(function (l) { return l.thongBao; }).join('; '), kt.loi);
      _ghiDong(_sheet(tenBang), cu.__dong, tenBang, moi);
      _xoaCache(tenBang);
      ghiNhatKy({ phien: phien, hanhDong: (tuyChon && tuyChon.hanhDong) || 'SUA', bang: tenBang, ma: ma, truoc: cu, sau: moi, canCu: canCu || '' });
      return moi;
    });
  }

  // Ghi nhiều bản ghi liền nhau bằng MỘT lần setValues (định dạng ô như _ghiDong).
  function _ghiKhoi(sh, viTri, tenBang, dsBanGhi) {
    if (!dsBanGhi.length) return;
    var cot = SoDo.BANG[tenBang].cot;
    _baoDamDong(sh, viTri + dsBanGhi.length - 1);
    var rg = sh.getRange(viTri, 1, dsBanGhi.length, cot.length), dong = dsBanGhi.map(function (r) { return Bang.thanhDong(tenBang, r); });
    rg.setNumberFormats(dong.map(function (d) { return _dinhDang(cot, d); }));
    rg.setValues(dong);
  }

  // Ghi một lô vào bảng tự nhập mã: lo = {them:[banGhi], sua:[{ma, thayDoi, hanhDong?}]}.
  // Một khóa; kiểm tra MỌI dòng trước khi ghi (một dòng lỗi → không ghi gì); thêm bằng một setValues khối;
  // sửa theo __dong, các dòng liền nhau gộp một setValues; nhật ký một dòng mỗi bản ghi, ghi một khối.
  // Mã không qua MaSo.hopLe: bảng dùng ghiLo (ChiTieu_TrongBo) có khóa dạng <maBo>:<maGoc> do BoChiTieu kiểm tra.
  // tuyChon.thamChieuThem = {bang: [mã]} — mã sẽ có trong cùng lần khóa (ví dụ bộ sắp được thêm).
  function ghiLo(tenBang, lo, phien, canCu, tuyChon) {
    var b = SoDo.BANG[tenBang], kc = SoDo.khoaChinh(tenBang), gio = bayGioIso();
    var nguoi = nguoiCua(phien);
    var them = (lo && lo.them) || [], sua = (lo && lo.sua) || [];
    var capMaTuDong = !!(tuyChon && tuyChon.capMa);
    if (!b || (b.dinhDangMa !== 'TU_NHAP' && !capMaTuDong)) throw _loi('LOI_HE_THONG', 'ghiLo chỉ dùng cho bảng tự nhập mã (hoặc truyền tuyChon.capMa): ' + tenBang);
    return khoa(function () {
      _xoaCache(tenBang);
      // Bảng mã tự sinh (giai đoạn 2a, NhiemVu): cấp loạt mã cho các dòng thêm thiếu khóa, trước khi kiểm tra tham chiếu.
      var capLo = null, maThem = [];
      if (capMaTuDong && b.dinhDangMa !== 'TU_NHAP') {
        var canCap = them.filter(function (r) { return !r[kc]; }).length, k = 0;
        capLo = _capLoatMa(tenBang, canCap, them.map(function (r) { return r[kc]; }).filter(Boolean));
        them = them.map(function (r) { var o = Object.assign({}, r); if (!o[kc]) o[kc] = capLo.ma[k++]; return o; });
      }
      maThem = them.map(function (r) { return String(r[kc] || ''); });
      var hienCo = {}; docBang(tenBang, { baoGomXoaMem: true }).forEach(function (r) { hienCo[String(r[kc])] = r; });
      var tc = thamChieuCua(tenBang);
      if (tc[tenBang]) tc[tenBang] = tc[tenBang].concat(them.map(function (r) { return String(r[kc] || ''); }));
      var them2 = (tuyChon && tuyChon.thamChieuThem) || {};
      Object.keys(them2).forEach(function (bg) { if (tc[bg]) tc[bg] = tc[bg].concat(them2[bg]); });
      var loi = [], dongThem = [], capNhat = [], nk = [], trongLo = {};
      function _baoLoi(viTri, ma, ds) { ds.forEach(function (l) { loi.push({ dong: viTri, ma: ma, khoa: l.khoa, thongBao: (ma ? ma + ': ' : '') + l.thongBao }); }); }
      them.forEach(function (r0, i) {
        var r = _dienMacDinh(tenBang, Object.assign({}, r0)), ma = String(r[kc] || '');
        delete r.__dong;
        if (!ma) return _baoLoi(i + 1, '', [{ khoa: kc, thongBao: 'Thiếu mã' }]);
        if (hienCo[ma] || trongLo[ma]) return _baoLoi(i + 1, ma, [{ khoa: kc, thongBao: 'Mã đã tồn tại' }]);
        trongLo[ma] = true;
        r.taoLuc = gio; r.taoBoi = nguoi; r.capNhatLuc = gio; r.capNhatBoi = nguoi; r.tinhTrang = 'Hoạt động';
        _baoLoi(i + 1, ma, Bang.kiemTra(tenBang, r, { thamChieu: tc }).loi);
        dongThem.push(r);
        nk.push({ phien: phien, hanhDong: 'THEM', bang: tenBang, ma: ma, sau: r, canCu: canCu || '' });
      });
      sua.forEach(function (s, i) {
        var cu = hienCo[String(s.ma)];
        if (!cu) return _baoLoi(them.length + i + 1, String(s.ma), [{ khoa: kc, thongBao: 'Không tìm thấy bản ghi' }]);
        var moi = Object.assign({}, cu, s.thayDoi);
        moi[kc] = cu[kc]; moi.taoLuc = cu.taoLuc; moi.taoBoi = cu.taoBoi; moi.capNhatLuc = gio; moi.capNhatBoi = nguoi;
        delete moi.__dong;
        _baoLoi(them.length + i + 1, String(s.ma), _kiemSua(tenBang, cu, moi, tc).loi);
        capNhat.push({ dong: cu.__dong, banGhi: moi });
        nk.push({ phien: phien, hanhDong: s.hanhDong || 'SUA', bang: tenBang, ma: String(s.ma), truoc: cu, sau: moi, canCu: canCu || '' });
      });
      if (loi.length) throw _loi('DU_LIEU_KHONG_HOP_LE', loi.length + ' lỗi: ' + loi.slice(0, 5).map(function (l) { return l.thongBao; }).join('; '), loi);
      var sh = _sheet(tenBang);
      _ghiKhoi(sh, sh.getLastRow() + 1, tenBang, dongThem);
      capNhat.sort(function (x, y) { return x.dong - y.dong; });
      for (var i = 0; i < capNhat.length;) {
        var j = i; while (j + 1 < capNhat.length && capNhat[j + 1].dong === capNhat[j].dong + 1) j++;
        _ghiKhoi(sh, capNhat[i].dong, tenBang, capNhat.slice(i, j + 1).map(function (c) { return c.banGhi; }));
        i = j + 1;
      }
      _xoaCache(tenBang);
      if (nk.length) {
        var kcNk = SoDo.khoaChinh('NhatKy'), daCap = {};
        var dongNk = nk.map(function (o) {
          var d = NhatKy.dong(Object.assign({ bayGioIso: gio }, o)), ma;
          do { ma = maThoiGian('NhatKy'); } while (daCap[ma]);
          daCap[ma] = true;
          d[kcNk] = ma; d.tinhTrang = 'Hoạt động'; d.taoLuc = gio;
          return d;
        });
        var shNk = _sheet('NhatKy');
        _ghiKhoi(shNk, shNk.getLastRow() + 1, 'NhatKy', dongNk);
        _xoaCache('NhatKy');
      }
      if (capLo) capLo.luu();
      return { soThem: dongThem.length, soSua: capNhat.length, maThem: maThem };
    });
  }

  // Cấu hình chung dạng {khoa: giaTri}.
  function docCauHinh() {
    var o = {}; docBang('CauHinh').forEach(function (r) { o[r.khoa] = r.giaTri; }); return o;
  }

  return { idFile: idFile, bayGioIso: bayGioIso, khoa: khoa, docBang: docBang, timDong: timDong, thamChieuCua: thamChieuCua, capMa: capMa, maThoiGian: maThoiGian, nguoiCua: nguoiCua,
    themDongThang: themDongThang, themNhieuThang: themNhieuThang, docCuoi: docCuoi, xoaDong: xoaDong, ghiNhatKy: ghiNhatKy, themDong: themDong, capNhatDong: capNhatDong, ghiLo: ghiLo, docCauHinh: docCauHinh, kiemTieuDe: kiemTieuDe, _sheet: _sheet, _ss: _ss, _xoaCache: _xoaCache, _loi: _loi };
})();
