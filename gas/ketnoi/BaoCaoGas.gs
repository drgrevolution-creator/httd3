/**
 * BaoCaoGas — báo cáo tiến độ theo kỳ (đợt 2b): đơn vị gửi, kiểm duyệt duyệt hoặc trả lại, tổng hợp từng nhiệm vụ.
 * Nghiệp vụ nằm ở BaoCaoThuan.
 */
var BaoCaoGas = (function () {
  // Tham chiếu LƯỜI tới KhoDuLieu (Apps Script nạp file theo thứ tự tên).
  function _loi(ma, thongBao, chiTiet) { return KhoDuLieu._loi(ma, thongBao, chiTiet); }
  var BANG = 'BaoCaoNhiemVu', LICH_SU = 'BaoCaoNhiemVu_LichSu', TH = 'TongHopNhiemVuKy';
  var COT_NV = ['maNhiemVu', 'tenNhiemVu', 'linhVucThucHien', 'coQuanChuTri', 'coQuanPhoiHop', 'thoiHanThucHien', 'chuKyHan', 'trangThai', 'phanTram', 'ketQua', 'vuongMac', 'sanPhamDauRa', 'vanBanGiaoNhiemVu', 'hoanThanhLuc'];

  function _sach(r) { var o = Object.assign({}, r); delete o.__dong; return o; }
  function _chon(r, ds) { var o = {}; ds.forEach(function (k) { o[k] = r[k]; }); return o; }
  // Cấu hình phoiHopPhaiBaoCao = Không: chỉ đơn vị chủ trì phải báo cáo kỳ.
  function chiChuTri() { return /^không$/i.test(String(KhoDuLieu.docCauHinh().phoiHopPhaiBaoCao || '').normalize('NFC').trim()); }
  function _chiDaDuyet() { return /^có$/i.test(String(KhoDuLieu.docCauHinh().chiTinhSoLieuDaDuyet || '').normalize('NFC').trim()); }
  function chiDonVi(phien) { var v = phien.vaiTro || []; return v.length > 0 && v.every(function (x) { return x === 'DONVI'; }); }
  function layKy(ma) { var k = KhoDuLieu.timDong('DM_KyBaoCao', String(ma || '').trim()); if (!k) throw _loi('KHONG_TIM_THAY', 'Không có kỳ báo cáo ' + (ma || '(trống)')); return k; }
  // Kỳ dùng cho nhiệm vụ (cotApDung = 'Nhiệm vụ') hoặc chỉ tiêu ('Chỉ tiêu').
  function dsKyCua(loai) {
    return KhoDuLieu.docBang('DM_KyBaoCao').filter(function (k) { return k.tinhTrang !== 'Ngừng' && k.loaiKy !== 'Tuần' && (!k.apDungCho || k.apDungCho === 'Cả hai' || k.apDungCho === loai); })
      .map(function (k) { return _chon(k, ['maKy', 'tenKy', 'loaiKy', 'nam', 'tuNgay', 'denNgay', 'hanChot']); });
  }

  // baoCao.doc({kyBaoCao?}): mọi thứ màn Báo cáo kỳ và Duyệt cần, trong một lần gọi.
  function doc(d, phien) {
    var dsKy = dsKyCua('Nhiệm vụ'), hn = KhoDuLieu.bayGioIso().slice(0, 10);
    var ky = d && d.kyBaoCao ? layKy(d.kyBaoCao) : BaoCaoThuan.kyMacDinh(dsKy, hn, KhoDuLieu.docCauHinh().kyHienTai);
    if (!ky) throw _loi('CHUA_THIET_LAP', 'Chưa có kỳ báo cáo nào trong danh mục Kỳ báo cáo');
    var donVi = KhoDuLieu.docBang('DM_DonVi').map(function (r) { return _chon(r, ['maDonVi', 'tenVietTat', 'tenDayDu', 'nhom', 'dangHoatDong', 'tinhTrang']); });
    var tt = KhoDuLieu.docBang('DM_TrangThai').map(function (r) { return _chon(r, ['maTrangThai', 'tenTrangThai', 'yNghiaQuanLy', 'apDungChoLoai']); });
    var bc = KhoDuLieu.docBang(BANG).filter(function (b) { return b.kyBaoCao === ky.maKy; }).map(_sach), coBC = {};
    bc.forEach(function (b) { coBC[b.ma] = 1; });
    var gh = chiDonVi(phien) ? phien.danhSachDonVi || [] : null, vb = {}, chiCT = chiChuTri();
    KhoDuLieu.docBang('DM_VanBan').forEach(function (v) { vb[v.maVanBan] = v.soKyHieu; });
    var nv = KhoDuLieu.docBang('NhiemVu').filter(function (n) { return coBC[n.maNhiemVu] || BaoCaoThuan.thuocKy(n, ky, tt); }).map(function (n) {
      var o = _chon(n, COT_NV); o.donViPhai = BaoCaoThuan.donViPhaiBaoCao(n, donVi, chiCT);
      // Đơn vị phối hợp tự nguyện gửi: vẫn cho chính đơn vị đó thấy để sửa, gửi lại.
      if (gh && chiCT) bc.forEach(function (b) { if (b.ma === n.maNhiemVu && gh.indexOf(b.donVi) >= 0 && !o.donViPhai.some(function (p) { return p.ma === b.donVi; })) o.donViPhai.push({ ma: b.donVi, vaiTro: 'Phối hợp' }); });
      o.soKyHieu = vb[n.vanBanGiaoNhiemVu] || ''; return o;
    });
    if (gh) {
      nv = nv.filter(function (n) { return n.donViPhai.some(function (p) { return gh.indexOf(p.ma) >= 0; }); });
      bc = bc.filter(function (b) { return gh.indexOf(b.donVi) >= 0; });
    }
    return { dsKy: dsKy, ky: _chon(ky, ['maKy', 'tenKy', 'loaiKy', 'nam', 'tuNgay', 'denNgay', 'hanChot']), homNay: hn, nhiemVu: nv, baoCao: bc,
      tongHop: gh ? [] : KhoDuLieu.docBang(TH).filter(function (t) { return t.kyBaoCao === ky.maKy; }).map(_sach), donVi: donVi, trangThai: tt,
      toi: { vaiTro: phien.vaiTro || [], danhSachDonVi: phien.danhSachDonVi || [] } };
  }

  // Tính lại tổng hợp của các nhiệm vụ dsMa trong một kỳ, ghi thêm hoặc cập nhật (khớp nhiệm vụ + kỳ).
  function _tinhTongHop(dsMa, ky, phien) {
    var donVi = KhoDuLieu.docBang('DM_DonVi'), bc = KhoDuLieu.docBang(BANG), tc = { donVi: donVi, chiDaDuyet: _chiDaDuyet(), chiChuTri: chiChuTri() }, cu = {}, them = [], sua = [];
    KhoDuLieu.docBang(TH).forEach(function (t) { if (t.kyBaoCao === ky.maKy) cu[t.ma] = t; });
    KhoDuLieu.docBang('NhiemVu').forEach(function (n) {
      if (dsMa.indexOf(n.maNhiemVu) < 0) return;
      var t = BaoCaoThuan.tongHop(n, bc, ky, tc), c = cu[n.maNhiemVu];
      if (c) sua.push({ ma: c.maTongHop, thayDoi: t }); else them.push(t);
    });
    if (them.length || sua.length) KhoDuLieu.ghiLo(TH, { them: them, sua: sua }, phien, 'Tổng hợp ' + ky.tenKy, { capMa: true });
  }

  // baoCao.gui({kyBaoCao, ds:[{ma, donVi, trangThai, phanTram, ketQua, vuongMac, sanPham}]}): gửi hoặc gửi lại. Một dòng sai thì không ghi gì.
  function gui(d, phien) {
    var ky = layKy(d && d.kyBaoCao), ds = d.ds;
    if (!Array.isArray(ds) || !ds.length) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Chưa có báo cáo nào để gửi');
    var qt = (phien.vaiTro || []).indexOf('QUANTRI') >= 0;
    return KhoDuLieu.khoa(function () {
      var tt = KhoDuLieu.docBang('DM_TrangThai'), donVi = KhoDuLieu.docBang('DM_DonVi'), gio = KhoDuLieu.bayGioIso(), loi = [], them = [], sua = [], lichSu = [], cu = {}, dsMa = [], daCo = {};
      KhoDuLieu.docBang(BANG).forEach(function (b) { if (b.kyBaoCao === ky.maKy) cu[b.ma + '|' + b.donVi] = b; });
      ds.forEach(function (x, i) {
        var n = KhoDuLieu.timDong('NhiemVu', x.ma), noi = 'Dòng ' + (i + 1) + (n ? ' (' + n.maNhiemVu + ')' : '') + ': ', khoa = x.ma + '|' + x.donVi;
        if (!qt && (phien.danhSachDonVi || []).indexOf(x.donVi) < 0) throw _loi('KHONG_CO_QUYEN', noi + 'bạn không đại diện đơn vị ' + (x.donVi || '(trống)'));
        if (!n || !BaoCaoThuan.coHieuLuc(n)) { loi.push({ dong: i, khoa: 'ma', thongBao: noi + 'nhiệm vụ không còn hiệu lực' }); return; }
        var vt = BaoCaoThuan.donViPhaiBaoCao(n, donVi).filter(function (p) { return p.ma === x.donVi; })[0];
        if (!vt) { loi.push({ dong: i, khoa: 'donVi', thongBao: noi + 'đơn vị ' + x.donVi + ' không tham gia nhiệm vụ này' }); return; }
        if (daCo[khoa]) { loi.push({ dong: i, khoa: 'ma', thongBao: noi + 'trùng với một dòng phía trên' }); return; }
        daCo[khoa] = 1;
        var k = BaoCaoThuan.kiemBaoCao(x, tt);
        k.loi.forEach(function (l) { loi.push({ dong: i, khoa: l.khoa, thongBao: noi + l.thongBao }); });
        var r = Object.assign(k.banGhi, { donVi: x.donVi, loai: 'Nhiệm vụ', ma: n.maNhiemVu, vaiTroDonVi: vt.vaiTro, kyBaoCao: ky.maKy, ngayBaoCao: gio.slice(0, 10), nguoiGui: phien.email || phien.maNguoiDung,
          thoiDiem: gio, trangThaiDuyet: 'CHO_DUYET', nguoiDuyet: '', thoiDiemDuyet: '', ghiChuDuyet: '' }), c = cu[khoa];
        if (c) {
          lichSu.push(Object.assign(_sach(c), { maBanGhi: '', thoiDiemThayThe: gio, nguoiThayThe: phien.email || phien.maNguoiDung, maBanGhiMoi: c.maBanGhi, lyDo: c.trangThaiDuyet === 'TRA_LAI' ? 'Gửi lại sau khi bị trả lại' : 'Đơn vị gửi lại' }));
          sua.push({ ma: c.maBanGhi, thayDoi: r });
        } else them.push(r);
        if (dsMa.indexOf(n.maNhiemVu) < 0) dsMa.push(n.maNhiemVu);
      });
      if (loi.length) throw _loi('DU_LIEU_KHONG_HOP_LE', loi.slice(0, 5).map(function (l) { return l.thongBao; }).join('; '), loi);
      KhoDuLieu.themNhieuThang(LICH_SU, lichSu);
      KhoDuLieu.ghiLo(BANG, { them: them, sua: sua }, phien, 'Báo cáo tiến độ ' + ky.tenKy, { capMa: true });
      _tinhTongHop(dsMa, ky, phien);
      return { soGui: ds.length, soGuiLai: sua.length, noiMuon: !!ky.hanChot && gio.slice(0, 10) > ky.hanChot };
    });
  }

  // baoCao.duyet({ds:[maBanGhi], quyetDinh:'DUYET'|'TRA_LAI', ghiChu, thoiDiem:{maBanGhi: thời điểm của bản đang xem}}): chỉ xử lý bản đang
  // chờ duyệt; bản khác báo ở boQua. Đơn vị đã gửi lại sau khi người duyệt mở trang thì không xử lý, báo ở daDoi.
  function duyet(d, phien) {
    d = d || {};
    var qd = d.quyetDinh, ghiChu = String(d.ghiChu || '').trim();
    if (qd !== 'DUYET' && qd !== 'TRA_LAI') throw _loi('DU_LIEU_KHONG_HOP_LE', 'quyetDinh phải là DUYET hoặc TRA_LAI');
    if (qd === 'TRA_LAI' && !ghiChu) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Trả lại thì phải ghi lý do để đơn vị sửa', [{ khoa: 'ghiChu', thongBao: 'Ghi lý do trả lại' }]);
    if (!Array.isArray(d.ds) || !d.ds.length) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Chưa chọn báo cáo nào');
    var tra = [], kq = KhoDuLieu.khoa(function () {
      var gio = KhoDuLieu.bayGioIso(), tatCa = KhoDuLieu.docBang(BANG), dsKy = KhoDuLieu.docBang('DM_KyBaoCao'), sua = [], boQua = [], daDoi = [], theoKy = {}, dongBo = [], ketThuc = [];
      d.ds.forEach(function (ma) {
        var b = tatCa.filter(function (x) { return x.maBanGhi === ma; })[0];
        if (!b || b.trangThaiDuyet !== 'CHO_DUYET') { boQua.push(ma); return; }
        if (d.thoiDiem && d.thoiDiem[ma] && d.thoiDiem[ma] !== b.thoiDiem) { daDoi.push(ma); return; }
        sua.push({ ma: ma, thayDoi: { trangThaiDuyet: qd === 'DUYET' ? 'DA_DUYET' : 'TRA_LAI', nguoiDuyet: phien.email || phien.maNguoiDung, thoiDiemDuyet: gio, ghiChuDuyet: ghiChu } });
        (theoKy[b.kyBaoCao] = theoKy[b.kyBaoCao] || []).push(b.ma);
        if (qd === 'TRA_LAI') { tra.push(b); return; }
        var n = KhoDuLieu.timDong('NhiemVu', b.ma), td = n && BaoCaoThuan.dongBo(n, b, tatCa, dsKy, gio);
        if (td) { dongBo.push({ ma: b.ma, thayDoi: td }); if (td.hoanThanhLuc) ketThuc.push(b.ma); }
      });
      // Ghi nhiệm vụ trước: nhiệm vụ không ghi được thì báo cáo vẫn ở Chờ duyệt, sửa xong duyệt lại được.
      if (dongBo.length) KhoDuLieu.ghiLo('NhiemVu', { sua: dongBo }, phien, 'Cập nhật theo báo cáo kỳ đã duyệt', { capMa: true });
      if (sua.length) KhoDuLieu.ghiLo(BANG, { sua: sua }, phien, qd === 'DUYET' ? 'Duyệt báo cáo' : 'Trả lại báo cáo — ' + ghiChu, { capMa: true });
      Object.keys(theoKy).forEach(function (k) { _tinhTongHop(theoKy[k], layKy(k), phien); });
      return { soXuLy: sua.length, boQua: boQua, daDoi: daDoi, ketThuc: ketThuc, capNhatNhiemVu: dongBo.length };
    });
    kq.soThu = _thuTraLai(tra, ghiChu);
    return kq;
  }

  // Một thư gộp cho mỗi đơn vị có báo cáo bị trả lại.
  function _thuTraLai(ds, ghiChu) {
    if (!ds.length || !ThuGas.dangBat()) return 0;
    var theo = {}, so = 0; ds.forEach(function (b) { (theo[b.donVi] = theo[b.donVi] || []).push(b); });
    Object.keys(theo).forEach(function (dv) {
      var dong = theo[dv].map(function (b) { var n = KhoDuLieu.timDong('NhiemVu', b.ma); return '- ' + (n ? n.tenNhiemVu : b.ma) + ' (' + b.ma + ')'; });
      ThuGas.emailDonVi(dv).forEach(function (e) {
        if (ThuGas.gui(e, 'Báo cáo tiến độ cần bổ sung', 'Báo cáo tiến độ của đơn vị được trả lại để bổ sung:\n' + dong.join('\n') + '\n\nLý do: ' + ghiChu + '\n\nVào mục Báo cáo kỳ để sửa và gửi lại.').daGui) so++;
      });
    });
    return so;
  }

  // baoCao.lichSu({maBanGhi}): các bản đã bị thay thế, mới nhất trước.
  function lichSu(d, phien) {
    var b = KhoDuLieu.timDong(BANG, d && d.maBanGhi);
    if (!b) throw _loi('KHONG_TIM_THAY', 'Không có báo cáo ' + (d && d.maBanGhi));
    if (chiDonVi(phien) && (phien.danhSachDonVi || []).indexOf(b.donVi) < 0) throw _loi('KHONG_CO_QUYEN', 'Báo cáo này của đơn vị khác');
    return { lichSu: KhoDuLieu.docBang(LICH_SU).filter(function (x) { return x.maBanGhiMoi === b.maBanGhi; }).map(_sach).sort(function (x, y) { return x.thoiDiemThayThe < y.thoiDiemThayThe ? 1 : -1; }) };
  }

  var HANDLERS = { 'baoCao.doc': doc, 'baoCao.gui': gui, 'baoCao.duyet': duyet, 'baoCao.lichSu': lichSu };
  return { HANDLERS: HANDLERS, tinhTongHop: _tinhTongHop, layKy: layKy, dsKyCua: dsKyCua, chiDonVi: chiDonVi, chiChuTri: chiChuTri };
})();
