/**
 * ThietLap — thiết lập lần đầu: tạo ba file Sheets, mọi sheet, thư mục Drive, gieo danh mục,
 * tài khoản quản trị đầu tiên, khóa API Claude, lịch đêm. Chạy lại an toàn (chỉ thêm phần còn thiếu).
 *
 * CÁCH CHẠY (một lần, trong trình soạn Apps Script):
 *   1. Mở Project Settings → Script Properties, thêm EMAIL_QUAN_TRI = <Gmail của bạn>, HO_TEN_QUAN_TRI = <Họ tên>.
 *   2. Chọn hàm chayThietLapLanDau rồi bấm Run; cấp quyền khi được hỏi.
 *   3. Đọc Execution log: mật khẩu tạm của tài khoản 'quantri' in ra MỘT LẦN.
 */
var ThietLap = (function () {
  // Tham chiếu LƯỜI tới KhoDuLieu: Apps Script nạp file theo thứ tự tên, KhoDuLieu có thể chưa tồn tại lúc file này nạp.
  function _loi(ma, thongBao, chiTiet) { return KhoDuLieu._loi(ma, thongBao, chiTiet); }
  var KIEU_CHU = { text: 1, textarea: 1, email: 1, json: 1, multiselect: 1, date: 1, datetime: 1, select: 1, ref: 1 };
  function _props() { return PropertiesService.getScriptProperties(); }

  // Thư mục con theo đường dẫn trong thư mục gốc HTTD3; tạo nếu chưa có.
  function _thuMucCon(cha, ten) { var it = cha.getFoldersByName(ten); return it.hasNext() ? it.next() : cha.createFolder(ten); }

  // Tạo (hoặc lấy) sheet của một bảng với hai dòng tiêu đề, định dạng cột, đóng băng.
  function _taoSheet(ss, tenBang) {
    var sh = ss.getSheetByName(tenBang), moi = false;
    if (!sh) { sh = ss.insertSheet(tenBang); moi = true; }
    var cot = SoDo.BANG[tenBang].cot, td = Bang.dongTieuDe(tenBang);
    // Sheet đã có dữ liệu mà tiêu đề khác sơ đồ:
    //  - tiêu đề cũ là dãy con đúng thứ tự của sơ đồ mới (sơ đồ chỉ THÊM cột, ví dụ DM_ChiTieu ở giai đoạn 1b)
    //    → chèn cột còn thiếu đúng vị trí (dữ liệu dịch theo), ghi lại tiêu đề;
    //  - khác kiểu khác (sửa tay, đổi tên, đổi thứ tự) → KHÔNG ghi đè, chỉ cảnh báo; đọc/ghi bảng đó bị chặn (KhoDuLieu).
    if (!moi && sh.getLastRow() >= 3) {
      var cu = sh.getRange(1, 1, 1, sh.getMaxColumns()).getValues()[0].map(String);
      while (cu.length && cu[cu.length - 1] === '') cu.pop();
      var khop = td[0].every(function (k, i) { return cu[i] === k; });
      if (khop) return { moi: false };
      var j = 0, thieu = [];
      td[0].forEach(function (k, i) { if (j < cu.length && cu[j] === k) j++; else thieu.push(i); });
      if (!cu.length || j < cu.length) { var cb = 'CẢNH BÁO ' + tenBang + ': tiêu đề hiện có khác sơ đồ, không ghi đè vì sheet đã có dữ liệu'; console.log(cb); return { canhBao: cb }; }
      // Chèn theo thứ tự tăng dần: vị trí trong sơ đồ mới đúng bằng vị trí cần chèn sau các lần chèn trước; gộp cột liền nhau.
      for (var a = 0; a < thieu.length;) {
        var b = a; while (b + 1 < thieu.length && thieu[b + 1] === thieu[b] + 1) b++;
        var viTri = thieu[a] + 1, so = b - a + 1;
        if (viTri <= sh.getMaxColumns()) sh.insertColumnsBefore(viTri, so); else sh.insertColumnsAfter(sh.getMaxColumns(), so);
        a = b + 1;
      }
      sh.getRange(1, 1, 2, cot.length).setValues(td);
      thieu.forEach(function (i) { if (KIEU_CHU[cot[i].kieu]) sh.getRange(3, i + 1, Math.max(sh.getLastRow(), 5000), 1).setNumberFormat('@'); });
      var tb = 'Đã bổ sung ' + thieu.length + ' cột cho ' + tenBang + ' (giữ nguyên dữ liệu): ' + thieu.map(function (i) { return cot[i].khoa; }).join(', ');
      console.log(tb);
      return { canhBao: tb };
    }
    if (sh.getMaxColumns() < cot.length) sh.insertColumnsAfter(sh.getMaxColumns(), cot.length - sh.getMaxColumns());  // sheet mới chỉ có 26 cột
    sh.getRange(1, 1, 2, cot.length).setValues(td);
    sh.getRange(1, 1, 1, cot.length).setFontWeight('bold').setBackground('#e8eaed');
    sh.getRange(2, 1, 1, cot.length).setFontStyle('italic').setFontColor('#5f6368');
    sh.setFrozenRows(2);
    // Định dạng chữ cho cột chữ trên 5.000 dòng đầu (dòng ghi sau vẫn được đặt lại định dạng khi ghi).
    cot.forEach(function (c, i) { if (KIEU_CHU[c.kieu]) sh.getRange(3, i + 1, 5000, 1).setNumberFormat('@'); });
    return { moi: moi };
  }

  // Mở thứ đã có ID. Không mở được thì DỪNG: Google có thể chỉ lỗi tạm thời, tạo file mới sẽ làm hệ thống trỏ sang file trống.
  function moDaCo(mo, ten, khoa) {
    try { return mo(); } catch (e) {
      throw _loi('CHUA_THIET_LAP', 'Không mở được ' + ten + ' đang dùng (' + (e.message || e) + '). Chưa thay đổi gì. Đợi vài phút rồi chạy lại; nếu đã xóa hẳn trên Drive thì xóa thuộc tính ' + khoa + ' ở Project Settings → Script Properties rồi chạy lại');
    }
  }

  // Tạo hoặc lấy file Sheets theo tên; lưu ID vào Script Properties.
  function _taoFile(tenFile, thuMucGoc) {
    var id = _props().getProperty('ID_' + tenFile), ss;
    if (id) ss = moDaCo(function () { return SpreadsheetApp.openById(id); }, 'file ' + tenFile, 'ID_' + tenFile);
    if (!ss) {
      ss = SpreadsheetApp.create(tenFile);
      DriveApp.getFileById(ss.getId()).moveTo(thuMucGoc);
      _props().setProperty('ID_' + tenFile, ss.getId());
    }
    var cacBang = SoDo.danhSachBang().filter(function (t) { return SoDo.BANG[t].file === tenFile; });
    var canhBao = [];
    cacBang.forEach(function (t) { var kq = _taoSheet(ss, t); if (kq && kq.canhBao) canhBao.push(kq.canhBao); });
    // Bảng cũ đã bỏ khỏi sơ đồ: xóa nếu còn trống (chỉ có 2 dòng tiêu đề)
    ['ChiTieu_NguonQuyDinh'].forEach(function (ten) { var s = ss.getSheetByName(ten); if (s && s.getLastRow() <= 2 && ss.getSheets().length > 1) ss.deleteSheet(s); });
    ss.__canhBao = canhBao;
    // Xóa sheet mặc định "Sheet1"/"Trang tính1" nếu còn và không phải bảng
    ss.getSheets().forEach(function (s) { if (/^(Sheet1|Trang tính1)$/.test(s.getName()) && s.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s); });
    return ss;
  }

  // Gieo một bảng danh mục nếu bảng còn trống.
  function _gieo(tenBang, ds) {
    KhoDuLieu._xoaCache(tenBang);
    if (KhoDuLieu.kiemTieuDe(tenBang)) return 0;   // tiêu đề lệch đã được cảnh báo, không gieo vào
    if (KhoDuLieu.docBang(tenBang, { baoGomXoaMem: true }).length) return 0;
    var sh = KhoDuLieu._sheet(tenBang), gio = KhoDuLieu.bayGioIso(), cot = SoDo.BANG[tenBang].cot;
    var dong = ds.map(function (r) {
      var o = Object.assign({}, r); cot.forEach(function (c) { if (o[c.khoa] === undefined && c.macDinh !== undefined) o[c.khoa] = c.macDinh; });
      o.taoLuc = gio; o.taoBoi = 'thiet-lap'; o.capNhatLuc = gio; o.capNhatBoi = 'thiet-lap'; o.tinhTrang = 'Hoạt động';
      return Bang.thanhDong(tenBang, o);
    });
    if (dong.length) sh.getRange(3, 1, dong.length, cot.length).setValues(dong);
    KhoDuLieu._xoaCache(tenBang);
    return dong.length;
  }

  // Thêm các dòng có khóa chính chưa có trong bảng.
  function _boSung(tenBang, ds) {
    if (KhoDuLieu.kiemTieuDe(tenBang)) return 0;
    var kc = SoDo.khoaChinh(tenBang), co = {};
    KhoDuLieu.docBang(tenBang, { baoGomXoaMem: true }).forEach(function (r) { co[r[kc]] = 1; });
    var them = ds.filter(function (r) { return !co[r[kc]]; });
    if (them.length) KhoDuLieu.ghiLo(tenBang, { them: them }, null, 'bổ sung khi thiết lập lại');
    return them.length;
  }

  // Thêm các kỳ báo cáo còn thiếu của một năm.
  function boSungKy(nam) { return _boSung('DM_KyBaoCao', DuLieuGieo.kyCuaNam(nam)); }

  // Thiết lập lần đầu. tuyChon = {emailQuanTri, hoTenQuanTri}.
  function thietLapLanDau(tuyChon) {
    var emailQT = String((tuyChon && tuyChon.emailQuanTri) || _props().getProperty('EMAIL_QUAN_TRI') || '').trim().toLowerCase();
    var hoTenQT = (tuyChon && tuyChon.hoTenQuanTri) || _props().getProperty('HO_TEN_QUAN_TRI') || 'Quản trị hệ thống';
    if (!emailQT) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Cần EMAIL_QUAN_TRI (Script Properties) hoặc tuyChon.emailQuanTri');
    var baoCao = [];

    // 1. Thư mục Drive
    var goc; var idGoc = _props().getProperty('ID_THU_MUC_GOC');
    if (idGoc) goc = moDaCo(function () { return DriveApp.getFolderById(idGoc); }, 'thư mục HTTD3', 'ID_THU_MUC_GOC');
    if (!goc) { var it = DriveApp.getRootFolder().getFoldersByName('HTTD3'); goc = it.hasNext() ? it.next() : DriveApp.createFolder('HTTD3'); _props().setProperty('ID_THU_MUC_GOC', goc.getId()); }
    var mc = _thuMucCon(goc, 'MinhChung'), sl = _thuMucCon(goc, 'SaoLuu'), xd = _thuMucCon(goc, 'XuatDuLieu'), ht = _thuMucCon(goc, 'HopThuClaude');
    _props().setProperties({ ID_THU_MUC_MINH_CHUNG: mc.getId(), ID_THU_MUC_SAO_LUU: sl.getId(), ID_THU_MUC_XUAT: xd.getId(), ID_THU_MUC_HOP_THU: ht.getId(),
      ID_THU_MUC_HOP_THU_CHO_NHAP: _thuMucCon(ht, 'ChoNhap').getId(), ID_THU_MUC_HOP_THU_DA_NHAP: _thuMucCon(ht, 'DaNhap').getId(), ID_THU_MUC_HOP_THU_KET_QUA: _thuMucCon(ht, 'KetQua').getId() });
    baoCao.push('Thư mục Drive: HTTD3/' + goc.getId());

    // 2. Ba file Sheets và mọi bảng
    SoDo.FILE.forEach(function (ten) { var ss = _taoFile(ten, goc); baoCao.push('File ' + ten + ': ' + _props().getProperty('ID_' + ten)); (ss.__canhBao || []).forEach(function (cb) { baoCao.push(cb); }); });

    // 3. Gieo danh mục
    Object.keys(DuLieuGieo.BANG).forEach(function (t) { var n = _gieo(t, DuLieuGieo.BANG[t]); if (n) baoCao.push('Gieo ' + t + ': ' + n + ' dòng'); });
    var nCT = _gieo('DM_CauTruc', DuLieuGieo.cauTruc()); if (nCT) baoCao.push('Gieo DM_CauTruc: ' + nCT + ' dòng');
    // 3a. Bản cập nhật có thêm cấu hình, năm mới cần thêm kỳ báo cáo: bổ sung dòng còn thiếu, không đè dòng đã có
    var nam = Number(KhoDuLieu.bayGioIso().slice(0, 4));
    [['CauHinh', _boSung('CauHinh', DuLieuGieo.BANG.CauHinh)], ['DM_KyBaoCao', boSungKy(nam) + boSungKy(nam + 1)]].forEach(function (x) { if (x[1]) baoCao.push('Bổ sung ' + x[0] + ': ' + x[1] + ' dòng'); });
    // 3b. File hộp chờ Claude (đợt 2d): ngoài ba file dữ liệu, không sao lưu đêm. ID gửi Claude trong phiên chat, KHÔNG ghi vào kho mã.
    var hc = HopChoGas.thietLap(goc);
    baoCao.push('File ' + HopChoGas.TEN_FILE + ': ' + hc.id);
    if (hc.canhBao) baoCao.push(hc.canhBao);
    // emailQuanTri trong CauHinh
    var ch = KhoDuLieu.timDong('CauHinh', 'emailQuanTri');
    if (ch && ch.giaTri !== emailQT) KhoDuLieu.capNhatDong('CauHinh', 'emailQuanTri', { giaTri: emailQT }, null, 'thiết lập', { hanhDong: 'THIET_LAP' });

    // 4. Tài khoản quản trị đầu tiên
    var daCo = KhoDuLieu.docBang('DM_NguoiDung').some(function (u) { return String(u.email || '').toLowerCase() === emailQT || u.tenDangNhap === 'quantri'; });
    if (!daCo) {
      var tam = XacThuc.taoMatKhauTam(), muoi = XacThuc.ngauNhienHex32();
      KhoDuLieu.themDong('DM_NguoiDung', { tenDangNhap: 'quantri', hoTen: hoTenQT, email: emailQT, vaiTro: ['QUANTRI', 'CHUYENVIEN'], danhSachDonVi: ['DV03'], linhVucPhuTrach: ['CCHC', 'CDS', 'KHCN', 'DMST', 'SHTT', 'TDC', 'TTTT'],
        matKhauBam: MatKhau.bam(tam, muoi, XacThuc.sha256Hex), muoi: muoi, phienBanBam: 2, batBuocDoiMatKhau: true, soLanSai: 0, trangThai: 'Hoạt động' }, null, 'thiết lập lần đầu');
      baoCao.push('Tài khoản quantri (' + emailQT + ') — MẬT KHẨU TẠM (chỉ hiện một lần): ' + tam);
    } else baoCao.push('Tài khoản quản trị đã có, không tạo lại');

    // 5. Khóa API cho Claude (đường B) nếu chưa có
    if (!_props().getProperty('KHOA_API_CLAUDE')) { _props().setProperty('KHOA_API_CLAUDE', XacThuc.ngauNhienHex32() + XacThuc.ngauNhienHex32()); baoCao.push('Đã tạo KHOA_API_CLAUDE (xem trong Script Properties)'); }

    // 6. Lịch đêm
    baoCao.push('Lịch: ' + LichDem.caiDatLich().daCai.join(', '));
    KhoDuLieu.ghiNhatKy({ hanhDong: 'THIET_LAP', bang: '', ma: '', canCu: baoCao.filter(function (s) { return s.indexOf('MẬT KHẨU') < 0; }).join(' | ') });
    baoCao.forEach(function (s) { console.log(s); });
    return baoCao;
  }

  // Những gì còn thiếu để hệ thống chạy được. tuyChon.tieuDe = true: kiểm thêm tiêu đề từng sheet (chậm hơn; dùng khi chạy tay).
  function kiemTraThietLap(tuyChon) {
    var thieu = [];
    SoDo.FILE.forEach(function (ten) { if (!_props().getProperty('ID_' + ten)) thieu.push('ID_' + ten); });
    ['ID_THU_MUC_GOC', 'ID_THU_MUC_SAO_LUU', 'ID_THU_MUC_MINH_CHUNG', 'ID_THU_MUC_HOP_THU_CHO_NHAP', 'GOOGLE_CLIENT_ID', 'KHOA_API_CLAUDE', 'ID_HTTD3_HopThuClaude'].forEach(function (k) { if (!_props().getProperty(k)) thieu.push(k); });
    if (!thieu.some(function (k) { return k.indexOf('ID_HTTD3') === 0; })) {
      SoDo.danhSachBang().forEach(function (t) {
        try { KhoDuLieu._sheet(t); } catch (e) { thieu.push('sheet ' + t); return; }
        if (tuyChon && tuyChon.tieuDe && KhoDuLieu.kiemTieuDe(t)) thieu.push('tiêu đề ' + t);
      });
    }
    var cacTrigger = ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); });
    if (cacTrigger.indexOf('saoLuuHangDem') < 0) thieu.push('trigger saoLuuHangDem');
    if (cacTrigger.indexOf('kiemTraToanVenHangDem') < 0) thieu.push('trigger kiemTraToanVenHangDem');
    ['xuLyHopCho', 'capNhatTomTatHangSang', 'guiNhacHanHangSang'].forEach(function (f) { if (cacTrigger.indexOf(f) < 0) thieu.push('trigger ' + f); });
    return { thieu: thieu };
  }

  return { thietLapLanDau: thietLapLanDau, moDaCo: moDaCo, boSungKy: boSungKy, kiemTraThietLap: kiemTraThietLap };
})();

// Hàm toàn cục để chọn và Run trong trình soạn Apps Script.
function chayThietLapLanDau() { return ThietLap.thietLapLanDau(); }
function chayKiemTraThietLap() { var kq = ThietLap.kiemTraThietLap({ tieuDe: true }); console.log(JSON.stringify(kq)); return kq; }
