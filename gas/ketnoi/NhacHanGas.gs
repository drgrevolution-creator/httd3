/**
 * NhacHanGas — yêu cầu đầu vào của nhiệm vụ, danh sách cần nhắc, thư nhắc hạn 07:30, sheet TomTat 06:00 (đợt 2c).
 */
var NhacHanGas = (function () {
  // Tham chiếu LƯỜI tới KhoDuLieu (Apps Script nạp file theo thứ tự tên).
  function _loi(ma, thongBao, chiTiet) { return KhoDuLieu._loi(ma, thongBao, chiTiet); }
  var BANG = 'YeuCauDauVao', KHOA_NGAY = 'NGAY_NHAC_HAN_CUOI', SHEET_TOM_TAT = 'TomTat';
  function _rong(v) { return v === undefined || v === null || String(v).trim() === ''; }
  function _sach(r) { var o = Object.assign({}, r); delete o.__dong; return o; }
  function _homNay() { return KhoDuLieu.bayGioIso().slice(0, 10); }

  // Ngữ cảnh đủ cho NhacHanThuan.
  function nguCanh() {
    var ch = KhoDuLieu.docCauHinh();
    return { nhiemVu: KhoDuLieu.docBang('NhiemVu'), yeuCau: KhoDuLieu.docBang(BANG), baoCao: KhoDuLieu.docBang('BaoCaoNhiemVu'), dsKy: BaoCaoGas.dsKyCua('Nhiệm vụ'), donVi: KhoDuLieu.docBang('DM_DonVi'),
      trangThai: KhoDuLieu.docBang('DM_TrangThai'), vanBan: KhoDuLieu.docBang('DM_VanBan'), homNay: _homNay(), soNgay: Number(ch.soNgayNhacHan) || 7, kyHienTai: ch.kyHienTai, cauHinh: ch, chiChuTri: BaoCaoGas.chiChuTri() };
  }

  // dauVao.doc({maNhiemVu?}): đơn vị chỉ nhận yêu cầu của mình; chuyên viên, quản trị nhận thêm danh sách cần nhắc kèm tin nhắn soạn sẵn.
  function doc(d, phien) {
    var nc = nguCanh(), chiDV = BaoCaoGas.chiDonVi(phien), cua = phien.danhSachDonVi || [], nv = {}, vb = {};
    nc.vanBan.forEach(function (v) { vb[v.maVanBan] = v.soKyHieu; });
    nc.nhiemVu.forEach(function (n) { if (BaoCaoThuan.coHieuLuc(n)) nv[n.maNhiemVu] = n; });
    var yc = nc.yeuCau.filter(function (y) { return nv[y.maNhiemVu] && (!(d && d.maNhiemVu) || y.maNhiemVu === d.maNhiemVu) && (!chiDV || cua.indexOf(y.maDonVi) >= 0); }).map(function (y) {
      var o = _sach(y), n = nv[y.maNhiemVu]; o.tenNhiemVu = n.tenNhiemVu; o.soKyHieu = vb[n.vanBanGiaoNhiemVu] || ''; o.ketThuc = BaoCaoThuan.laKetThuc(n.trangThai, nc.trangThai); return o;
    });
    var kq = { homNay: nc.homNay, yeuCau: yc, donVi: nc.donVi.filter(function (x) { return x.dangHoatDong !== false && x.tinhTrang !== 'Ngừng'; }).map(function (x) { return { maDonVi: x.maDonVi, tenVietTat: x.tenVietTat, tenDayDu: x.tenDayDu, nhom: x.nhom }; }),
      trangThai: nc.trangThai.filter(function (t) { return t.apDungChoLoai === 'Yêu cầu đầu vào'; }).map(function (t) { return { maTrangThai: t.maTrangThai, tenTrangThai: t.tenTrangThai }; }),
      canNhac: [], chuaBaoCao: [], nhiemVu: [], toi: { vaiTro: phien.vaiTro || [], danhSachDonVi: cua } };
    if (chiDV) {   // đơn vị thấy tên các file mình đã gửi cho từng yêu cầu
      var file = {}; KhoDuLieu.docBang('MinhChung').forEach(function (m) { if (m.loaiDoiTuong === 'YeuCauDauVao') (file[m.maDoiTuong] = file[m.maDoiTuong] || []).push(m.tenFile); });
      yc.forEach(function (y) { y.dsFile = file[y.maYeuCau] || []; });
      return kq;
    }
    // Chuyên viên chỉ nhắc phần việc trong phạm vi của mình (khớp số ở Hôm nay và quyền ghi Đã nhắc).
    var pv = NhiemVuGas.phamVi(phien), cuaToi = nc.nhiemVu.filter(pv.thuoc), trong = {}; cuaToi.forEach(function (n) { trong[n.maNhiemVu] = 1; });
    kq.yeuCau = yc.map(function (y) { y.duocSua = !!trong[y.maNhiemVu]; return y; });
    kq.canNhac = NhacHanThuan.nhomCanNhac(nc.yeuCau, cuaToi, nc).map(function (g) { g.tin = NhacHanThuan.soanTin(g, nc.cauHinh); return g; });
    var ky = BaoCaoThuan.kyMacDinh(nc.dsKy, nc.homNay, nc.kyHienTai);
    kq.ky = ky; kq.chuaBaoCao = NhacHanThuan.chuaBaoCao(cuaToi, nc.baoCao, ky, nc).map(function (x) { return { maDonVi: x.maDonVi, tenVietTat: x.tenVietTat, so: x.so, tin: NhacHanThuan.soanTinBaoCao(x, ky, nc.cauHinh) }; });
    var gh = NhiemVuGas.gioiHan(phien);
    kq.nhiemVu = Object.keys(nv).map(function (k) { return nv[k]; }).filter(function (n) { return !BaoCaoThuan.laKetThuc(n.trangThai, nc.trangThai) && (!gh || gh.indexOf(n.linhVucThucHien) >= 0); })
      .map(function (n) { return { maNhiemVu: n.maNhiemVu, tenNhiemVu: n.tenNhiemVu, thoiHanThucHien: n.thoiHanThucHien || '', coQuanChuTri: n.coQuanChuTri || '', coQuanPhoiHop: n.coQuanPhoiHop || [] }; });
    return kq;
  }

  function _layYeuCau(ma, phien) {
    var y = KhoDuLieu.timDong(BANG, String(ma || '').trim());
    if (!y || y.tinhTrang === 'Xóa mềm') throw _loi('KHONG_TIM_THAY', 'Không có yêu cầu đầu vào ' + (ma || '(trống)'));
    NhiemVuGas.layNhiemVu(y.maNhiemVu, phien);   // kiểm quyền theo lĩnh vực của nhiệm vụ
    return y;
  }

  // dauVao.luu({maYeuCau?, banGhi:{maNhiemVu, dsDonVi, noiDung, hanCungCap, ghiChu}}): thêm (mỗi đơn vị một yêu cầu) hoặc sửa một yêu cầu.
  function luu(d, phien) {
    var b = (d && d.banGhi) || {}, loi = [], nd = String(b.noiDung || '').trim(), han = NhiemVuThuan.chuanHoaNgay(b.hanCungCap);
    if (!nd) loi.push({ khoa: 'noiDung', thongBao: 'Ghi nội dung cần đơn vị cung cấp' });
    if (han === null) loi.push({ khoa: 'hanCungCap', thongBao: 'Hạn cung cấp không phải ngày hợp lệ' });
    if (!d.maYeuCau && (!Array.isArray(b.dsDonVi) || !b.dsDonVi.length)) loi.push({ khoa: 'dsDonVi', thongBao: 'Chọn ít nhất một đơn vị' });
    if (loi.length) throw _loi('DU_LIEU_KHONG_HOP_LE', loi.map(function (l) { return l.thongBao; }).join('; '), loi);
    return KhoDuLieu.khoa(function () {
      if (d.maYeuCau) {
        var y = _layYeuCau(d.maYeuCau, phien), td = { noiDung: nd };
        if (b.hanCungCap !== undefined) td.hanCungCap = han;
        if (b.ghiChu !== undefined) td.ghiChu = String(b.ghiChu);
        return { yeuCau: _sach(KhoDuLieu.capNhatDong(BANG, y.maYeuCau, td, phien, 'Sửa yêu cầu đầu vào')) };
      }
      var n = NhiemVuGas.layNhiemVu(b.maNhiemVu, phien);
      if (!BaoCaoThuan.coHieuLuc(n) || BaoCaoThuan.laKetThuc(n.trangThai)) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Nhiệm vụ ' + n.maNhiemVu + ' chưa xác nhận hoặc đã kết thúc');
      var ds = b.dsDonVi.filter(function (x, i) { return b.dsDonVi.indexOf(x) === i; });
      var kq = KhoDuLieu.ghiLo(BANG, { them: ds.map(function (dv) { return { maNhiemVu: n.maNhiemVu, maDonVi: dv, noiDung: nd, hanCungCap: han, trangThai: 'CHUA_GUI', soLanNhac: 0, ghiChu: String(b.ghiChu || '') }; }) }, phien, 'Thêm yêu cầu đầu vào', { capMa: true });
      return { maYeuCau: kq.maThem };
    });
  }

  // dauVao.danhDau({ds:[maYeuCau], hanhDong:'DA_NHAC'|'DA_NHAN'|'NHAN_CHUA_DAT', ghiChu}).
  function danhDau(d, phien) {
    var hd = d && d.hanhDong, ghiChu = String((d && d.ghiChu) || '').trim();
    if (['DA_NHAC', 'DA_NHAN', 'NHAN_CHUA_DAT'].indexOf(hd) < 0) throw _loi('DU_LIEU_KHONG_HOP_LE', 'hanhDong phải là DA_NHAC, DA_NHAN hoặc NHAN_CHUA_DAT');
    if (!Array.isArray(d.ds) || !d.ds.length) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Chưa chọn yêu cầu nào');
    if (hd === 'NHAN_CHUA_DAT' && !ghiChu) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Ghi rõ còn thiếu gì để nhắn lại đơn vị', [{ khoa: 'ghiChu', thongBao: 'Ghi rõ còn thiếu gì' }]);
    return KhoDuLieu.khoa(function () {
      var gio = KhoDuLieu.bayGioIso(), sua = d.ds.map(function (ma) {
        var y = _layYeuCau(ma, phien), td = {};
        if (hd === 'DA_NHAC') {
          td.soLanNhac = (Number(y.soLanNhac) || 0) + 1; td.lanNhacCuoi = gio;
          if (y.trangThai === 'CHUA_GUI') { td.trangThai = 'DA_GUI'; td.ngayGui = gio.slice(0, 10); }
        } else { td.trangThai = hd; td.ngayNhan = gio.slice(0, 10); if (ghiChu) td.ghiChu = ghiChu; }
        return { ma: y.maYeuCau, thayDoi: td };
      });
      KhoDuLieu.ghiLo(BANG, { sua: sua }, phien, { DA_NHAC: 'Đã nhắc đơn vị', DA_NHAN: 'Đã nhận đầu vào', NHAN_CHUA_DAT: 'Nhận nhưng chưa đạt' }[hd], { capMa: true });
      return { soSua: sua.length };
    });
  }

  // dauVao.xoa({maYeuCau, lyDo}): xóa mềm.
  function xoa(d, phien) {
    if (_rong(d && d.lyDo)) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Cần ghi lý do xóa');
    return KhoDuLieu.khoa(function () { var y = _layYeuCau(d.maYeuCau, phien); KhoDuLieu.capNhatDong(BANG, y.maYeuCau, { tinhTrang: 'Xóa mềm' }, phien, 'Xóa yêu cầu đầu vào — ' + d.lyDo, { hanhDong: 'NGUNG' }); return { daXoa: y.maYeuCau }; });
  }

  // Thư nhắc hạn trong ngày. Tắt email thì không làm gì; mỗi ngày chỉ chạy một lượt gửi.
  function guiNhacHan() {
    if (!ThuGas.dangBat()) return { soThu: 0, conLai: 0, lyDo: 'Email đang tắt (Cấu hình chung: batEmail)' };
    var p = PropertiesService.getScriptProperties(), hn = _homNay();
    if (p.getProperty(KHOA_NGAY) === hn) return { soThu: 0, conLai: 0, lyDo: 'Hôm nay đã gửi' };
    var nc = nguCanh(); nc.nguoiDung = KhoDuLieu.docBang('DM_NguoiDung');
    var ds = NhacHanThuan.soanThu(nc), so = 0;
    p.setProperty(KHOA_NGAY, hn);   // đánh dấu sau khi soạn xong: đọc dữ liệu lỗi thì chạy lại được trong ngày
    for (var i = 0; i < ds.length && ThuGas.conLai() > 0; i++) if (ThuGas.gui(ds[i].toi, ds[i].tieuDe, ds[i].noiDung).daGui) so++;
    KhoDuLieu.ghiNhatKy({ hanhDong: 'KHAC', bang: 'Email', ma: hn, canCu: 'Nhắc hạn: gửi ' + so + '/' + ds.length + ' thư' });
    return { soThu: so, conLai: ds.length - so, lyDo: '' };
  }

  // Ghi lại sheet TomTat trong file hộp chờ (Claude trong phiên chat đọc sheet này).
  function capNhatTomTat() {
    var dong = NhacHanThuan.tomTat(nguCanh()), cot = NhacHanThuan.COT_TOM_TAT;
    var sh = HopChoGas.sheetPhu(SHEET_TOM_TAT, cot, NhacHanThuan.TEN_COT_TOM_TAT), cuoi = sh.getLastRow();
    if (cuoi >= 3) sh.getRange(3, 1, cuoi - 2, cot.length).clearContent();
    if (dong.length + 2 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), dong.length + 2 - sh.getMaxRows());
    // Ô bắt đầu bằng = + - @ ' được thêm dấu nháy để Sheets không coi là công thức.
    if (dong.length) sh.getRange(3, 1, dong.length, cot.length).setNumberFormat('@').setValues(dong.map(function (r) { return r.map(function (v) { return /^[=+\-@']/.test(v) ? "'" + v : v; }); }));
    return { soDong: dong.length };
  }

  var HANDLERS = { 'dauVao.doc': doc, 'dauVao.luu': luu, 'dauVao.danhDau': danhDau, 'dauVao.xoa': xoa };
  return { HANDLERS: HANDLERS, nguCanh: nguCanh, guiNhacHan: guiNhacHan, capNhatTomTat: capNhatTomTat };
})();

// Hàm toàn cục cho lịch 06:00 và 07:30.
function capNhatTomTatHangSang() { return NhacHanGas.capNhatTomTat(); }
function guiNhacHanHangSang() { return NhacHanGas.guiNhacHan(); }
