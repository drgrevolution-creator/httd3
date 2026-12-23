/**
 * MinhChungGas — minh chứng (giai đoạn 4): tải file lên Drive (MinhChung/<năm>/<mã>), xem qua API theo phạm vi của người đăng nhập, xóa, quét thư mục.
 * Thư mục Drive không chia sẻ cho ai; người dùng xem file qua hệ thống nên không cần Gmail.
 */
var MinhChungGas = (function () {
  // Tham chiếu LƯỜI tới KhoDuLieu (Apps Script nạp file theo thứ tự tên).
  function _loi(ma, thongBao, chiTiet) { return KhoDuLieu._loi(ma, thongBao, chiTiet); }
  var BANG = 'MinhChung';
  var NGUON = { NhiemVu: 'NhiemVu', BaoCaoNhiemVu: 'BaoCaoNhiemVu', SoLieuChiTieu: 'SoLieuChiTieu', YeuCauDauVao: 'YeuCauDauVao' };
  function _co(phien, v) { return (phien.vaiTro || []).indexOf(v) >= 0; }
  function _nguoi(phien) { return phien.email || phien.maNguoiDung; }
  function _chung(a, b) { return a.some(function (x) { return b.indexOf(x) >= 0; }); }

  // Đối tượng gắn minh chứng → {r, nv, donVi (các đơn vị được xem), thuMuc}. Kiểm quyền xem; can = 'TAI' thì kiểm thêm quyền tải lên.
  function _doiTuong(loai, ma, phien, can) {
    if (!NGUON[loai]) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Không gắn được minh chứng cho loại đối tượng này');
    ma = String(ma || '').trim();
    var r = ma ? KhoDuLieu.timDong(NGUON[loai], ma) : null;
    if (!r || r.tinhTrang === 'Xóa mềm') throw _loi('KHONG_TIM_THAY', 'Không có ' + ma + ' trong hệ thống');
    var maNV = loai === 'NhiemVu' ? ma : loai === 'BaoCaoNhiemVu' ? r.ma : loai === 'YeuCauDauVao' ? r.maNhiemVu : '', nv = maNV ? KhoDuLieu.timDong('NhiemVu', maNV) : null;
    var dv = loai === 'NhiemVu' ? [r.coQuanChuTri].concat(NhiemVuThuan.tachDanhSach(r.coQuanPhoiHop)) : [loai === 'BaoCaoNhiemVu' ? r.donVi : loai === 'YeuCauDauVao' ? r.maDonVi : r.maDauMoi];
    var cua = phien.danhSachDonVi || [], cuaDV = _co(phien, 'DONVI') && _chung(dv, cua) && (!nv || BaoCaoThuan.coHieuLuc(nv));
    if (BaoCaoGas.chiDonVi(phien) && !cuaDV) throw _loi('KHONG_CO_QUYEN', 'Minh chứng này của đơn vị khác');
    var gh = _co(phien, 'CHUYENVIEN') ? NhiemVuGas.gioiHan(phien) : [];
    var tai = _co(phien, 'QUANTRI') || cuaDV || (_co(phien, 'CHUYENVIEN') && (!nv || !gh || gh.indexOf(nv.linhVucThucHien) >= 0));
    if (can === 'TAI' && !tai) throw _loi('KHONG_CO_QUYEN', 'Bạn chỉ xem được minh chứng ở đây, không tải lên được');
    return { r: r, nv: nv, duocTai: tai, thuMuc: maNV || r.maChiTieu };
  }

  function _goc() {
    var id = PropertiesService.getScriptProperties().getProperty('ID_THU_MUC_MINH_CHUNG');
    if (!id) throw _loi('CHUA_THIET_LAP', 'Chưa có thư mục MinhChung. Chạy lại chayThietLapLanDau.');
    return DriveApp.getFolderById(id);
  }
  function _con(cha, ten, tao) { var it = cha.getFoldersByName(ten); return it.hasNext() ? it.next() : tao ? cha.createFolder(ten) : null; }
  function _nam() { return KhoDuLieu.bayGioIso().slice(0, 4); }

  // Bản ghi trả cho trang: chỉ quản trị nhận liên kết Drive.
  function _ra(m, phien, nguon) {
    var o = { maMinhChung: m.maMinhChung, loaiDoiTuong: m.loaiDoiTuong, maDoiTuong: m.maDoiTuong, tenFile: m.tenFile, loaiFile: m.loaiFile, kichThuoc: m.kichThuoc, taiLenBoi: m.taiLenBoi, taiLenLuc: m.taiLenLuc, moTa: m.moTa || '', nguon: nguon || '', duocXoa: _co(phien, 'QUANTRI') || m.taiLenBoi === _nguoi(phien) };
    if (_co(phien, 'QUANTRI')) o.link = m.link;
    return o;
  }

  // minhChung.doc({loaiDoiTuong, maDoiTuong}). Với nhiệm vụ: gồm cả file của báo cáo kỳ và đầu vào thuộc nhiệm vụ đó.
  function doc(d, phien) {
    var dt = _doiTuong(d.loaiDoiTuong, d.maDoiTuong, phien), nguon = {}, chiDV = BaoCaoGas.chiDonVi(phien), cua = phien.danhSachDonVi || [];
    nguon[d.loaiDoiTuong + '|' + String(d.maDoiTuong).trim()] = '';
    if (d.loaiDoiTuong === 'NhiemVu') {
      var ten = {}; KhoDuLieu.docBang('DM_DonVi').forEach(function (x) { ten[x.maDonVi] = x.tenVietTat || x.maDonVi; });
      KhoDuLieu.docBang('BaoCaoNhiemVu').forEach(function (b) { if (b.ma === dt.thuMuc && (!chiDV || cua.indexOf(b.donVi) >= 0)) nguon['BaoCaoNhiemVu|' + b.maBanGhi] = 'Báo cáo ' + b.kyBaoCao + ': ' + (ten[b.donVi] || b.donVi); });
      KhoDuLieu.docBang('YeuCauDauVao').forEach(function (y) { if (y.maNhiemVu === dt.thuMuc && (!chiDV || cua.indexOf(y.maDonVi) >= 0)) nguon['YeuCauDauVao|' + y.maYeuCau] = 'Đầu vào: ' + (ten[y.maDonVi] || y.maDonVi); });
    }
    var ds = KhoDuLieu.docBang(BANG).filter(function (m) { return nguon.hasOwnProperty(m.loaiDoiTuong + '|' + m.maDoiTuong); });
    ds.sort(function (a, b) { return String(a.taiLenLuc) < String(b.taiLenLuc) ? 1 : -1; });
    return { minhChung: ds.map(function (m) { return _ra(m, phien, nguon[m.loaiDoiTuong + '|' + m.maDoiTuong]); }), duocTai: dt.duocTai, duocQuet: _co(phien, 'QUANTRI') };
  }

  // minhChung.dem({loaiDoiTuong, ds:[mã]}) → {dem: {mã: số file}} để hiện số cạnh nút.
  function dem(d, phien) {
    var can = {}, ra = {}, chiDV = BaoCaoGas.chiDonVi(phien);
    (d.ds || []).forEach(function (m) { if (chiDV) { try { _doiTuong(d.loaiDoiTuong, m, phien); } catch (e) { return; } } can[m] = 1; });
    KhoDuLieu.docBang(BANG).forEach(function (m) { if (m.loaiDoiTuong === d.loaiDoiTuong && can[m.maDoiTuong]) ra[m.maDoiTuong] = (ra[m.maDoiTuong] || 0) + 1; });
    return { dem: ra };
  }

  // minhChung.tai({loaiDoiTuong, maDoiTuong, tenFile, noiDung (base64), moTa}). Đơn vị tải file cho yêu cầu đầu vào thì yêu cầu thành Đã nhận.
  function tai(d, phien) {
    var dt = _doiTuong(d.loaiDoiTuong, d.maDoiTuong, phien, 'TAI'), ten = MinhChungThuan.tenSach(d.tenFile), bytes, nd = String(d.noiDung || '').replace(/^data:[^,]*,/, '');
    var sai = MinhChungThuan.kiemFile(ten, Math.floor(nd.length * 3 / 4));
    if (sai) throw _loi('DU_LIEU_KHONG_HOP_LE', sai, [{ khoa: 'file', thongBao: sai }]);
    try { bytes = Utilities.base64Decode(nd); } catch (e) { throw _loi('DU_LIEU_KHONG_HOP_LE', 'Nội dung file không đọc được, hãy chọn lại file'); }
    // Chỉ khóa lúc tìm/tạo thư mục (tránh hai thư mục trùng tên); tạo file ngoài khóa để người khác không phải chờ.
    var thuMuc = KhoDuLieu.khoa(function () { return _con(_con(_goc(), _nam(), true), dt.thuMuc, true); });
    var f = thuMuc.createFile(Utilities.newBlob(bytes, MinhChungThuan.loaiMime(ten), ten)), m;
    try {
      m = KhoDuLieu.themDong(BANG, { loaiDoiTuong: d.loaiDoiTuong, maDoiTuong: String(d.maDoiTuong).trim(), fileId: f.getId(), tenFile: ten, link: f.getUrl(), loaiFile: MinhChungThuan.loaiMime(ten), kichThuoc: bytes.length,
        taiLenBoi: _nguoi(phien), taiLenLuc: KhoDuLieu.bayGioIso(), moTa: String(d.moTa || '').trim().slice(0, 500) }, phien, 'Tải minh chứng');
    } catch (e2) { f.setTrashed(true); throw e2; }
    if (d.loaiDoiTuong === 'YeuCauDauVao' && dt.r.trangThai !== 'DA_NHAN') KhoDuLieu.capNhatDong('YeuCauDauVao', dt.r.maYeuCau, { trangThai: 'DA_NHAN', ngayNhan: KhoDuLieu.bayGioIso().slice(0, 10), fileNhan: ten }, phien, 'Đơn vị gửi file trên hệ thống');
    return { minhChung: _ra(m, phien) };
  }

  function _lay(ma) {
    var m = KhoDuLieu.timDong(BANG, String(ma || '').trim());
    if (!m || m.tinhTrang === 'Xóa mềm') throw _loi('KHONG_TIM_THAY', 'Không có minh chứng ' + (ma || '(trống)'));
    return m;
  }
  // minhChung.xem({maMinhChung}) → nội dung file dạng base64.
  function xem(d, phien) {
    var m = _lay(d.maMinhChung), f; _doiTuong(m.loaiDoiTuong, m.maDoiTuong, phien);
    if (Number(m.kichThuoc) > MinhChungThuan.TOI_DA) throw _loi('DU_LIEU_KHONG_HOP_LE', 'File lớn hơn 10 MB nên chỉ mở được trên Drive. Nhờ quản trị gửi file.');
    try { f = DriveApp.getFileById(m.fileId); if (f.isTrashed()) throw new Error('trashed'); } catch (e) { throw _loi('KHONG_TIM_THAY', 'File đã bị xóa khỏi Drive'); }
    return { maMinhChung: m.maMinhChung, tenFile: m.tenFile, loaiFile: MinhChungThuan.loaiMime(m.tenFile) || 'application/octet-stream', noiDung: Utilities.base64Encode(f.getBlob().getBytes()) };
  }
  // minhChung.xoa({maMinhChung, lyDo}): xóa mềm bản ghi, file vào thùng rác Drive (giữ 30 ngày).
  function xoa(d, phien) {
    if (!String(d.lyDo || '').trim()) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Cần ghi lý do xóa');
    var m = _lay(d.maMinhChung); _doiTuong(m.loaiDoiTuong, m.maDoiTuong, phien);
    if (!_co(phien, 'QUANTRI') && m.taiLenBoi !== _nguoi(phien)) throw _loi('KHONG_CO_QUYEN', 'Chỉ người tải lên hoặc quản trị xóa được file này');
    KhoDuLieu.capNhatDong(BANG, m.maMinhChung, { tinhTrang: 'Xóa mềm' }, phien, 'Xóa minh chứng — ' + d.lyDo, { hanhDong: 'NGUNG' });
    try { DriveApp.getFileById(m.fileId).setTrashed(true); } catch (e) { console.log('Không chuyển được file vào thùng rác: ' + e.message); }
    return { daXoa: m.maMinhChung };
  }
  // minhChung.quet({loaiDoiTuong, maDoiTuong}): quản trị kéo file lớn vào thư mục Drive rồi quét để đưa vào chỉ mục.
  function quet(d, phien) {
    if (!_co(phien, 'QUANTRI')) throw _loi('KHONG_CO_QUYEN', 'Chỉ quản trị quét thư mục Drive');
    var dt = _doiTuong(d.loaiDoiTuong, d.maDoiTuong, phien), co = {}, them = [], nay = null, nam = Number(_nam());
    KhoDuLieu.docBang(BANG, { baoGomXoaMem: true }).forEach(function (m) { co[m.fileId] = 1; });
    return KhoDuLieu.khoa(function () {
      nay = _con(_con(_goc(), String(nam), true), dt.thuMuc, true);
      [nay, _con(_con(_goc(), String(nam - 1), false) || nay, dt.thuMuc, false)].forEach(function (tm) {
        if (!tm) return; var it = tm.getFiles();
        while (it.hasNext()) { var f = it.next(); if (co[f.getId()]) continue; co[f.getId()] = 1;
          them.push({ loaiDoiTuong: d.loaiDoiTuong, maDoiTuong: String(d.maDoiTuong).trim(), fileId: f.getId(), tenFile: f.getName(), link: f.getUrl(), loaiFile: f.getMimeType(), kichThuoc: f.getSize(), taiLenBoi: _nguoi(phien), taiLenLuc: KhoDuLieu.bayGioIso(), moTa: 'Thêm từ thư mục Drive' }); }
      });
      if (them.length) KhoDuLieu.ghiLo(BANG, { them: them }, phien, 'Quét thư mục Drive', { capMa: true });
      return { soThem: them.length, link: nay.getUrl() };
    });
  }
  return { HANDLERS: { 'minhChung.doc': doc, 'minhChung.dem': dem, 'minhChung.tai': tai, 'minhChung.xem': xem, 'minhChung.xoa': xoa, 'minhChung.quet': quet } };
})();
