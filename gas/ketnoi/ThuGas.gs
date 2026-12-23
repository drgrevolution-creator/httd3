/**
 * ThuGas — gửi email của hệ thống tới người dùng. Chỉ gửi khi Cấu hình chung có batEmail = Có; dừng khi chạm
 * gioiHanThuMoiNgay hoặc hết hạn mức Google trong ngày. Không bao giờ ném lỗi: email hỏng không làm hỏng việc đang ghi.
 */
var ThuGas = (function () {
  var KHOA_DEM = 'DEM_THU_TRONG_NGAY';
  function _props() { return PropertiesService.getScriptProperties(); }
  function _co(v) { return /^(có|co|true|1)$/i.test(String(v || '').normalize('NFC').trim()); }
  function dangBat() { return _co(KhoDuLieu.docCauHinh().batEmail); }
  function _daGui() { var p = String(_props().getProperty(KHOA_DEM) || '').split('|'); return p[0] === KhoDuLieu.bayGioIso().slice(0, 10) ? Number(p[1]) || 0 : 0; }

  // Còn gửi được bao nhiêu thư hôm nay.
  function conLai() {
    var v = String(KhoDuLieu.docCauHinh().gioiHanThuMoiNgay || '').trim(), gh = v === '' || isNaN(Number(v)) ? 90 : Number(v), n = gh - _daGui();
    try { n = Math.min(n, MailApp.getRemainingDailyQuota()); } catch (e) { /* không đọc được hạn mức thì dùng giới hạn cấu hình */ }
    return Math.max(0, n);
  }

  // Gửi một thư. Trả {daGui, lyDo}.
  function gui(toi, tieuDe, noiDung) {
    try {
      if (!toi) return { daGui: false, lyDo: 'Không có email' };
      if (!dangBat()) return { daGui: false, lyDo: 'Email đang tắt (Cấu hình chung: batEmail)' };
      if (conLai() <= 0) return { daGui: false, lyDo: 'Đã hết hạn mức thư trong ngày' };
      var web = KhoDuLieu.docCauHinh().duongDanWeb;
      MailApp.sendEmail(toi, '[HTTD 3.0] ' + tieuDe, noiDung + (web ? '\n\nMở hệ thống: ' + web : '') + '\n\n(Thư tự động, không cần trả lời.)');
      _props().setProperty(KHOA_DEM, KhoDuLieu.bayGioIso().slice(0, 10) + '|' + (_daGui() + 1));
      return { daGui: true };
    } catch (e) { console.error('Không gửi được email: ' + e); return { daGui: false, lyDo: String(e && e.message || e) }; }
  }

  // Email các tài khoản đang hoạt động đại diện một đơn vị (vai trò DONVI trước; không có thì mọi tài khoản của đơn vị).
  function emailDonVi(maDonVi) {
    var ds = KhoDuLieu.docBang('DM_NguoiDung').filter(function (u) { return u.trangThai === 'Hoạt động' && u.email && (u.danhSachDonVi || []).indexOf(maDonVi) >= 0; });
    var dv = ds.filter(function (u) { return (u.vaiTro || []).indexOf('DONVI') >= 0; });
    var kq = []; (dv.length ? dv : ds).forEach(function (u) { if (kq.indexOf(u.email) < 0) kq.push(u.email); });
    return kq;
  }

  return { dangBat: dangBat, conLai: conLai, gui: gui, emailDonVi: emailDonVi };
})();
