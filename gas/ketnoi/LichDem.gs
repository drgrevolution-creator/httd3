/**
 * LichDem — việc chạy theo lịch: sao lưu 01:00, kiểm tra toàn vẹn 02:00, và cài đặt lịch.
 */
var LichDem = (function () {
  // Tham chiếu LƯỜI tới KhoDuLieu: Apps Script nạp file theo thứ tự tên, KhoDuLieu có thể chưa tồn tại lúc file này nạp.
  function _loi(ma, thongBao, chiTiet) { return KhoDuLieu._loi(ma, thongBao, chiTiet); }
  var TEN_HAM_SAO_LUU = 'saoLuuHangDem', TEN_HAM_TOAN_VEN = 'kiemTraToanVenHangDem', TEN_HAM_HOP_CHO = 'xuLyHopCho', TEN_HAM_TOM_TAT = 'capNhatTomTatHangSang', TEN_HAM_NHAC_HAN = 'guiNhacHanHangSang';

  function _props() { return PropertiesService.getScriptProperties(); }
  function _thuMuc(khoa) {
    var id = _props().getProperty(khoa);
    if (!id) throw _loi('CHUA_THIET_LAP', 'Chưa có thư mục ' + khoa + '. Chạy ThietLap.thietLapLanDau.');
    return DriveApp.getFolderById(id);
  }
  // Gửi email cảnh báo cho quản trị nếu có cấu hình emailQuanTri; không ném lỗi.
  function _baoQuanTri(tieuDe, noiDung) {
    try {
      var email = KhoDuLieu.docCauHinh().emailQuanTri;
      if (email) MailApp.sendEmail(email, '[HTTD 3.0] ' + tieuDe, noiDung);
    } catch (e) { console.error('Không gửi được email cảnh báo: ' + e); }
  }

  // Sao lưu ba file Sheets vào HTTD3/SaoLuu, dọn bản cũ theo quy tắc SaoLuu.canXoa. Trả danh sách kết quả.
  function saoLuuHangDem() {
    var kq = [], homNay = KhoDuLieu.bayGioIso(), thuMuc = null;
    try { thuMuc = _thuMuc('ID_THU_MUC_SAO_LUU'); } catch (e) {
      SoDo.FILE.forEach(function (ten) { var d = { thoiGian: homNay, tenFileGoc: ten, tenFileSaoLuu: '', fileId: '', ketQua: 'LOI', ghiChu: 'Không mở được thư mục sao lưu: ' + (e.thongBao || e.message) }; KhoDuLieu.themDongThang('SaoLuu', d); kq.push(d); });
      _baoQuanTri('Sao lưu đêm thất bại: không mở được thư mục sao lưu', String(e.thongBao || e.message));
      return kq;
    }
    SoDo.FILE.forEach(function (ten) {
      var dong = { thoiGian: homNay, tenFileGoc: ten, tenFileSaoLuu: SaoLuu.tenFile(ten, homNay), fileId: '', ketQua: 'OK', ghiChu: '' };
      try {
        var f = DriveApp.getFileById(KhoDuLieu.idFile(ten)).makeCopy(dong.tenFileSaoLuu, thuMuc);
        dong.fileId = f.getId();
      } catch (e) { dong.ketQua = 'LOI'; dong.ghiChu = String(e && e.message || e); }
      // Ghi sổ sao lưu hỏng (hệ thống đang bận) thì vẫn sao lưu các file còn lại và báo quản trị.
      try { KhoDuLieu.themDongThang('SaoLuu', dong); } catch (e2) { dong.ketQua = 'LOI'; dong.ghiChu = (dong.ghiChu ? dong.ghiChu + '; ' : '') + 'Không ghi được bảng SaoLuu: ' + (e2.thongBao || e2.message); }
      kq.push(dong);
    });
    // Dọn bản cũ
    try {
      var files = [], it = thuMuc.getFiles();
      while (it.hasNext()) { var x = it.next(); files.push({ ten: x.getName(), file: x }); }
      SaoLuu.canXoa(files, homNay).forEach(function (f) { f.file.setTrashed(true); });
    } catch (e) { kq.push({ ketQua: 'LOI', ghiChu: 'Dọn bản cũ: ' + e }); }
    var loi = kq.filter(function (d) { return d.ketQua === 'LOI'; });
    if (loi.length) _baoQuanTri('Sao lưu đêm có lỗi', loi.map(function (d) { return (d.tenFileGoc || '') + ': ' + d.ghiChu; }).join('\n'));
    KhoDuLieu.ghiNhatKy({ hanhDong: 'SAO_LUU', bang: 'SaoLuu', ma: homNay.slice(0, 10), canCu: loi.length ? loi.length + ' lỗi' : 'OK' });
    try { donDepHangDem(); } catch (e) { console.error('Dọn dẹp đêm: ' + (e.thongBao || e.message)); }
    return kq;
  }

  // Dọn bảng kỹ thuật sau khi sao lưu: phiên hết hạn quá 1 ngày, kết quả toàn vẹn cũ hơn 90 ngày. Không đụng nhật ký và dữ liệu nghiệp vụ.
  function donDepHangDem() {
    var gio = KhoDuLieu.bayGioIso(), hom = ThoiGian.cong(gio, -864e5), cu90 = ThoiGian.cong(gio, -90 * 864e5);
    var soPhien = KhoDuLieu.xoaDong('PhienDangNhap', function (p) { return !p.hetHanLuc || ThoiGian.truoc(p.hetHanLuc, hom); });
    var soTv = KhoDuLieu.xoaDong('KiemTraToanVen', function (r) { return !!r.thoiGian && ThoiGian.truoc(r.thoiGian, cu90); });
    // Từ tháng 11 chuẩn bị sẵn kỳ báo cáo của năm sau.
    var soKy = Number(gio.slice(5, 7)) >= 11 ? ThietLap.boSungKy(Number(gio.slice(0, 4)) + 1) : 0;
    return { soPhienXoa: soPhien, soToanVenXoa: soTv, soKyThem: soKy };
  }

  // Kiểm tra toàn vẹn mọi bảng danh mục và nghiệp vụ; ghi KiemTraToanVen; email nếu lệch.
  function kiemTraToanVenHangDem() {
    var gio = KhoDuLieu.bayGioIso(), duLieu = {};
    SoDo.danhSachBang('danhmuc').concat(SoDo.danhSachBang('nghiepvu')).forEach(function (t) {
      if (t === 'BoDem') return;
      try { duLieu[t] = KhoDuLieu.docBang(t, { baoGomXoaMem: true }); } catch (e) { /* bảng thiếu sẽ do kiemTraThietLap báo */ }
    });
    var lech = ToanVen.kiemTra(duLieu);
    KhoDuLieu.themDongThang('KiemTraToanVen', { thoiGian: gio, quanHe: 'TONG_KET', bang: '', ma: '', giaTriHienTai: String(lech.length), giaTriDung: '0', ketQua: lech.length ? 'LECH' : 'DAT', ghiChu: 'Lần chạy ' + gio + ' — ' + lech.length + ' chỗ lệch' });
    KhoDuLieu.themNhieuThang('KiemTraToanVen', lech.slice(0, 500).map(function (l) { return Object.assign({ thoiGian: gio }, l); }));
    if (lech.length) _baoQuanTri('Kiểm tra toàn vẹn: ' + lech.length + ' chỗ lệch', lech.slice(0, 50).map(function (l) { return l.quanHe + ' ' + l.bang + ' ' + l.ma + ': ' + l.giaTriHienTai + ' (đúng: ' + l.giaTriDung + ')'; }).join('\n'));
    KhoDuLieu.ghiNhatKy({ hanhDong: 'TOAN_VEN', bang: 'KiemTraToanVen', ma: gio.slice(0, 10), canCu: lech.length + ' chỗ lệch' });
    return { soLech: lech.length, lech: lech.slice(0, 50) };
  }

  // Xóa trigger cũ của các hàm rồi tạo lại: sao lưu 01:00, toàn vẹn 02:00, tóm tắt cho Claude 06:00, nhắc hạn 07:30; hộp chờ Claude mỗi 5 phút.
  function caiDatLich() {
    var ten = [TEN_HAM_SAO_LUU, TEN_HAM_TOAN_VEN, TEN_HAM_HOP_CHO, TEN_HAM_TOM_TAT, TEN_HAM_NHAC_HAN];
    ScriptApp.getProjectTriggers().forEach(function (t) { if (ten.indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger(TEN_HAM_SAO_LUU).timeBased().everyDays(1).atHour(1).create();
    ScriptApp.newTrigger(TEN_HAM_TOAN_VEN).timeBased().everyDays(1).atHour(2).create();
    ScriptApp.newTrigger(TEN_HAM_HOP_CHO).timeBased().everyMinutes(5).create();
    ScriptApp.newTrigger(TEN_HAM_TOM_TAT).timeBased().everyDays(1).atHour(6).create();
    ScriptApp.newTrigger(TEN_HAM_NHAC_HAN).timeBased().everyDays(1).atHour(7).nearMinute(30).create();
    return { daCai: [TEN_HAM_SAO_LUU + ' 01:00', TEN_HAM_TOAN_VEN + ' 02:00', TEN_HAM_HOP_CHO + ' mỗi 5 phút', TEN_HAM_TOM_TAT + ' 06:00', TEN_HAM_NHAC_HAN + ' 07:30'] };
  }

  // Quản trị chạy tay một việc theo lịch.
  function chayNgay(d, phien) {
    if (d.ten === 'saoLuu') return saoLuuHangDem();
    if (d.ten === 'toanVen') return kiemTraToanVenHangDem();
    if (d.ten === 'caiDatLich') return caiDatLich();
    if (d.ten === 'hopCho') return HopChoGas.xuLyHopCho();
    if (d.ten === 'tomTat') return NhacHanGas.capNhatTomTat();
    if (d.ten === 'nhacHan') return NhacHanGas.guiNhacHan();
    throw _loi('DU_LIEU_KHONG_HOP_LE', 'ten phải là saoLuu, toanVen, caiDatLich, hopCho, tomTat hoặc nhacHan');
  }

  var HANDLERS = { 'lich.chayNgay': chayNgay };
  return { HANDLERS: HANDLERS, saoLuuHangDem: saoLuuHangDem, kiemTraToanVenHangDem: kiemTraToanVenHangDem, caiDatLich: caiDatLich, donDepHangDem: donDepHangDem };
})();

// Hai hàm toàn cục để trigger gọi được theo tên.
function saoLuuHangDem() { return LichDem.saoLuuHangDem(); }
function kiemTraToanVenHangDem() { return LichDem.kiemTraToanVenHangDem(); }
