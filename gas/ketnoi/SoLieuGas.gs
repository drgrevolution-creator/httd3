/**
 * SoLieuGas — số liệu chỉ tiêu theo kỳ (giai đoạn 3): phân công, nhập, yêu cầu gửi lại, lịch sử, tổng hợp, theo dõi ngưỡng,
 * gộp hai chỉ tiêu chuẩn. Số liệu có hiệu lực ngay khi nhập, không qua bước duyệt. Nghiệp vụ nằm ở SoLieuThuan.
 */
var SoLieuGas = (function () {
  // Tham chiếu LƯỜI tới KhoDuLieu (Apps Script nạp file theo thứ tự tên).
  function _loi(ma, thongBao, chiTiet) { return KhoDuLieu._loi(ma, thongBao, chiTiet); }
  var BANG = 'SoLieuChiTieu', LICH_SU = 'SoLieuChiTieu_LichSu', TH = 'TongHopChiTieuKy', PC = 'ChiTieu_PhanCong', CT = 'DM_ChiTieu', DONG = 'ChiTieu_TrongBo';
  function _rong(v) { return v === undefined || v === null || String(v).trim() === ''; }
  function _dung(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
  function _sach(r) { var o = Object.assign({}, r); delete o.__dong; return o; }
  function _chon(r, ds) { var o = {}; ds.forEach(function (k) { o[k] = r[k]; }); return o; }
  function _nguoi(phien) { return phien.email || phien.maNguoiDung; }
  function _theoMa(bang, khoa) { var o = {}; KhoDuLieu.docBang(bang).forEach(function (r) { o[r[khoa]] = r; }); return o; }
  function _dangDung(p) { return p.tinhTrang !== 'Ngừng'; }
  function _duocNhapThay(phien) { var v = phien.vaiTro || []; return v.indexOf('QUANTRI') >= 0 || v.indexOf('CHUYENVIEN') >= 0; }
  function _kyMacDinh(d) {
    var dsKy = BaoCaoGas.dsKyCua('Chỉ tiêu');
    var ky = d && d.kyBaoCao ? BaoCaoGas.layKy(d.kyBaoCao) : BaoCaoThuan.kyMacDinh(dsKy, KhoDuLieu.bayGioIso().slice(0, 10), KhoDuLieu.docCauHinh().kyHienTai);
    if (!ky) throw _loi('CHUA_THIET_LAP', 'Chưa có kỳ báo cáo nào trong danh mục Kỳ báo cáo');
    return { dsKy: dsKy, ky: _chon(ky, ['maKy', 'tenKy', 'loaiKy', 'nam', 'tuNgay', 'denNgay', 'hanChot']) };
  }
  function _donVi() { return KhoDuLieu.docBang('DM_DonVi').map(function (r) { return _chon(r, ['maDonVi', 'tenVietTat', 'tenDayDu', 'nhom', 'dangHoatDong', 'tinhTrang']); }); }

  // soLieu.doc({kyBaoCao?}): phân công (kèm đầu mối, kiểu nhập, hệ số), số liệu kỳ này và kỳ liền trước, tổng hợp.
  function doc(d, phien) {
    var k = _kyMacDinh(d), ky = k.ky, dv = _donVi(), ct = _theoMa(CT, 'maChiTieu'), loai = KhoDuLieu.docBang('DM_LoaiGiaTri'), het = KhoDuLieu.docBang(BANG);
    var gh = _duocNhapThay(phien) || !BaoCaoGas.chiDonVi(phien) ? null : phien.danhSachDonVi || [];
    var truoc = k.dsKy.filter(function (x) { return x.loaiKy === ky.loaiKy && x.denNgay < ky.tuNgay; }).sort(function (a, b) { return a.denNgay < b.denNgay ? 1 : -1; })[0];
    var trongKy = het.filter(function (s) { return s.kyBaoCao === ky.maKy; });
    var pc = KhoDuLieu.docBang(PC).filter(function (p) { return _dangDung(p) && ct[p.maChiTieu]; }).map(function (p) {
      var c = ct[p.maChiTieu], o = _sach(p);
      o.tenChiTieu = c.tenChiTieu; o.kieuNhap = SoLieuThuan.kieuNhap(p); o.heSo = SoLieuThuan.heSo(c, p, loai); o.donViTinh = SoLieuThuan.donViTinh(c, p); o.nhomDauMoiNhap = SoLieuThuan.nhom(p);
      o.dauMoi = SoLieuThuan.dauMoi(p, dv); o.thuocKy = SoLieuThuan.thuocKy(c, ky); o.chuKyBaoCao = c.chuKyBaoCao || ''; o.nhomChiTieu = c.nhom || ''; o.heSoNhan = c.heSoNhan; o.loaiGiaTri = c.loaiGiaTri; return o;
    });
    if (gh) pc = pc.filter(function (p) { return p.dauMoi.some(function (m) { return gh.indexOf(m) >= 0; }); });
    var loc = function (s) { return !gh || gh.indexOf(s.maDauMoi) >= 0; };
    return { dsKy: k.dsKy, ky: ky, homNay: KhoDuLieu.bayGioIso().slice(0, 10), phanCong: pc, soLieu: trongKy.filter(loc).map(_sach),
      kyTruoc: !truoc ? [] : het.filter(function (s) { return s.kyBaoCao === truoc.maKy && loc(s); }).map(function (s) { return _chon(s, ['maChiTieu', 'maDauMoi', 'kyBaoCao', 'tuSo', 'mauSo', 'giaTri']); }), tenKyTruoc: truoc ? truoc.tenKy : '',
      tongHop: gh ? [] : pc.map(function (p) { return SoLieuThuan.tongHop(p, ct[p.maChiTieu], trongKy, dv, loai); }), donVi: dv, loaiGiaTri: loai.map(function (l) { return _chon(l, ['maLoaiGiaTri', 'coTuSoMauSo', 'heSoNhanMacDinh']); }),
      chiTieu: gh ? [] : Object.keys(ct).map(function (m) { return _chon(ct[m], ['maChiTieu', 'tenChiTieu', 'donViTinh', 'dinhNghiaTuSo', 'dinhNghiaMauSo']); }),
      toi: { vaiTro: phien.vaiTro || [], danhSachDonVi: phien.danhSachDonVi || [] } };
  }

  // Ghi lại sheet tổng hợp của các chỉ tiêu dsMa trong một kỳ (khớp chỉ tiêu + kỳ).
  function _ghiTongHop(dsMa, ky, phien) {
    var dv = _donVi(), ct = _theoMa(CT, 'maChiTieu'), loai = KhoDuLieu.docBang('DM_LoaiGiaTri'), cu = {}, them = [], sua = [], coPC = {};
    var trongKy = KhoDuLieu.docBang(BANG).filter(function (s) { return s.kyBaoCao === ky.maKy; });
    KhoDuLieu.docBang(TH).forEach(function (t) { if (t.kyBaoCao === ky.maKy) cu[t.maChiTieu] = t; });
    KhoDuLieu.docBang(PC).filter(_dangDung).forEach(function (p) {
      if (dsMa.indexOf(p.maChiTieu) < 0 || !ct[p.maChiTieu] || coPC[p.maChiTieu]) return;
      coPC[p.maChiTieu] = 1;
      var t = SoLieuThuan.tongHop(p, ct[p.maChiTieu], trongKy, dv, loai); delete t.chuaNop;
      t.tenChiTieu = ct[p.maChiTieu].tenChiTieu; t.kyBaoCao = ky.maKy; t.ngayChot = ky.hanChot || '';
      if (cu[p.maChiTieu]) sua.push({ ma: cu[p.maChiTieu].maTongHop, thayDoi: t }); else them.push(t);
    });
    if (them.length || sua.length) KhoDuLieu.ghiLo(TH, { them: them, sua: sua }, phien, 'Tổng hợp chỉ tiêu ' + (ky.tenKy || ky.maKy), { capMa: true });
  }

  // soLieu.gui({kyBaoCao, cachNhap, ds:[{maChiTieu, maDauMoi, tuSo, mauSo, giaTri, nguonSoLieu, ghiChu, lyDo}]}).
  // Sửa số đã có thì phải ghi lý do (trừ khi đang bị yêu cầu gửi lại); bản cũ vào lịch sử. Một dòng sai thì không ghi gì.
  function gui(d, phien) {
    var ky = BaoCaoGas.layKy(d && d.kyBaoCao), ds = d.ds, cach = ['Web app', 'Thủ công', 'Excel', 'Claude'].indexOf(d.cachNhap) >= 0 ? d.cachNhap : 'Web app';
    if (!Array.isArray(ds) || !ds.length) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Chưa có số liệu nào để gửi');
    return KhoDuLieu.khoa(function () {
      var dv = _donVi(), ct = _theoMa(CT, 'maChiTieu'), loai = KhoDuLieu.docBang('DM_LoaiGiaTri'), pc = {}, cu = {}, tenDV = {}, gio = KhoDuLieu.bayGioIso(), them = [], sua = [], lichSu = [], loi = [], daCo = {}, dsMa = [], giuNguyen = 0;
      KhoDuLieu.docBang(PC).filter(_dangDung).forEach(function (p) { if (!pc[p.maChiTieu]) pc[p.maChiTieu] = p; });
      KhoDuLieu.docBang(BANG).forEach(function (s) { if (s.kyBaoCao === ky.maKy) cu[s.maChiTieu + '|' + s.maDauMoi] = s; });
      dv.forEach(function (x) { tenDV[x.maDonVi] = x; });
      ds.forEach(function (x, i) {
        var khoa = x.maChiTieu + '|' + x.maDauMoi, p = pc[x.maChiTieu], c = ct[x.maChiTieu], noi = 'Dòng ' + (i + 1) + ' (' + (x.maChiTieu || 'thiếu mã') + ', ' + (x.maDauMoi || 'thiếu đầu mối') + '): ';
        function bao(k, tb) { loi.push({ dong: i, khoa: k, thongBao: noi + tb }); }
        if (!_duocNhapThay(phien) && (phien.danhSachDonVi || []).indexOf(x.maDauMoi) < 0) throw _loi('KHONG_CO_QUYEN', noi + 'bạn không đại diện đầu mối này');
        if (!p || !c) return bao('maChiTieu', 'chỉ tiêu chưa có phân công nhập số liệu');
        if (SoLieuThuan.dauMoi(p, dv).indexOf(x.maDauMoi) < 0) return bao('maDauMoi', 'đầu mối không được phân công nhập chỉ tiêu này');
        if (daCo[khoa]) return bao('maDauMoi', 'trùng với một dòng phía trên'); daCo[khoa] = 1;
        var k = SoLieuThuan.kiemSoLieu(x, p, c, loai); k.loi.forEach(function (l) { bao(l.khoa, l.thongBao); });
        if (k.loi.length) return;
        var s = cu[khoa], lyDo = String(x.lyDo || '').trim(), gc = String(x.ghiChu || '').trim(), ng = String(x.nguonSoLieu || '').trim();
        var r = Object.assign(k.banGhi, { maChiTieu: x.maChiTieu, maDauMoi: x.maDauMoi, tenDauMoi: tenDV[x.maDauMoi].tenVietTat, nhom: tenDV[x.maDauMoi].nhom, kyBaoCao: ky.maKy, ngayChotSoLieu: ky.denNgay || '', donViTinh: SoLieuThuan.donViTinh(c, p),
          nguonSoLieu: ng, ghiChu: gc, nguoiNhap: _nguoi(phien), cachNhap: cach, thoiDiemGhiNhan: gio, canGuiLai: false, lyDoGuiLai: '' });
        if (s) {
          var guiLai = _dung(s.canGuiLai), doiSo = ['tuSo', 'mauSo', 'giaTri'].some(function (q) { return String(_rong(s[q]) ? '' : Number(s[q])) !== String(r[q]); });
          if (!doiSo && !guiLai && String(s.ghiChu || '') === gc && String(s.nguonSoLieu || '') === ng) { giuNguyen++; return; }
          if (doiSo && !guiLai && !lyDo) return bao('lyDo', 'số đã nộp là ' + (_rong(s.mauSo) ? s.giaTri : s.tuSo + '/' + s.mauSo) + '; ghi lý do sửa');
          lichSu.push(Object.assign(_sach(s), { maBanGhi: '', thoiDiemBiThayThe: gio, biThayTheBoi: s.maBanGhi, nguoiThayThe: _nguoi(phien), lyDo: lyDo || (guiLai ? 'Gửi lại theo yêu cầu: ' + s.lyDoGuiLai : 'Bổ sung ghi chú, nguồn số liệu') }));
          sua.push({ ma: s.maBanGhi, thayDoi: r });
        } else them.push(r);
        if (dsMa.indexOf(x.maChiTieu) < 0) dsMa.push(x.maChiTieu);
      });
      if (loi.length) throw _loi('DU_LIEU_KHONG_HOP_LE', loi.length + ' lỗi, chưa ghi số nào: ' + loi.slice(0, 5).map(function (l) { return l.thongBao; }).join('; '), loi);
      if (lichSu.length) KhoDuLieu.themNhieuThang(LICH_SU, lichSu);
      if (them.length || sua.length) { KhoDuLieu.ghiLo(BANG, { them: them, sua: sua }, phien, 'Số liệu chỉ tiêu ' + ky.tenKy + ' (' + cach + ')', { capMa: true }); _ghiTongHop(dsMa, ky, phien); }
      return { soThem: them.length, soSua: sua.length, giuNguyen: giuNguyen };
    });
  }

  // soLieu.yeuCauGuiLai({ds:[maBanGhi], lyDo}): số không tính vào tổng hợp cho đến khi đầu mối gửi lại.
  function yeuCauGuiLai(d, phien) {
    var lyDo = String((d && d.lyDo) || '').trim();
    if (!lyDo) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Ghi lý do để đơn vị biết cần sửa gì');
    if (!Array.isArray(d.ds) || !d.ds.length) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Chưa chọn số liệu nào');
    var bi = KhoDuLieu.khoa(function () {
      var ds = d.ds.map(function (ma) { var s = KhoDuLieu.timDong(BANG, ma); if (!s) throw _loi('KHONG_TIM_THAY', 'Không có số liệu ' + ma); return s; }), theoKy = {};
      KhoDuLieu.ghiLo(BANG, { sua: ds.map(function (s) { return { ma: s.maBanGhi, thayDoi: { canGuiLai: true, lyDoGuiLai: lyDo } }; }) }, phien, 'Yêu cầu gửi lại — ' + lyDo, { capMa: true });
      ds.forEach(function (s) { (theoKy[s.kyBaoCao] = theoKy[s.kyBaoCao] || []).push(s.maChiTieu); });
      Object.keys(theoKy).forEach(function (k) { _ghiTongHop(theoKy[k], BaoCaoGas.layKy(k), phien); });
      return ds;
    });
    var so = 0;
    if (ThuGas.dangBat()) {
      var ct = _theoMa(CT, 'maChiTieu'), theoDV = {}; bi.forEach(function (s) { (theoDV[s.maDauMoi] = theoDV[s.maDauMoi] || []).push('- ' + ((ct[s.maChiTieu] || {}).tenChiTieu || s.maChiTieu) + ' (' + s.kyBaoCao + ')'); });
      Object.keys(theoDV).forEach(function (m) { ThuGas.emailDonVi(m).forEach(function (e) { if (ThuGas.gui(e, 'Số liệu chỉ tiêu cần gửi lại', 'Các số liệu sau cần kiểm tra và gửi lại:\n' + theoDV[m].join('\n') + '\n\nLý do: ' + lyDo + '\n\nVào mục Số liệu kỳ để sửa.').daGui) so++; }); });
    }
    return { soYeuCau: bi.length, soThu: so };
  }

  // soLieu.lichSu({maBanGhi}): các bản đã bị thay thế, mới nhất trước.
  function lichSu(d, phien) {
    var s = KhoDuLieu.timDong(BANG, d && d.maBanGhi);
    if (!s) throw _loi('KHONG_TIM_THAY', 'Không có số liệu ' + (d && d.maBanGhi));
    if (BaoCaoGas.chiDonVi(phien) && (phien.danhSachDonVi || []).indexOf(s.maDauMoi) < 0) throw _loi('KHONG_CO_QUYEN', 'Số liệu này của đầu mối khác');
    return { lichSu: KhoDuLieu.docBang(LICH_SU).filter(function (x) { return x.biThayTheBoi === s.maBanGhi; }).map(_sach).sort(function (a, b) { return a.thoiDiemBiThayThe < b.thoiDiemBiThayThe ? 1 : -1; }) };
  }

  // soLieu.luuPhanCong({maPhanCong?, banGhi}): mỗi chỉ tiêu chuẩn chỉ có một phân công đang dùng.
  function luuPhanCong(d, phien) {
    var b0 = (d && d.banGhi) || {}, b = {}, loi = [];
    ['maChiTieu', 'nhomDauMoiNhap', 'cachTongHop', 'cauHoiTuSo', 'cauHoiMauSo', 'donViTinh', 'ghiChuBieuMau', 'soDauMoiPhaiNop'].forEach(function (k) { if (b0[k] !== undefined) b[k] = b0[k]; });
    return KhoDuLieu.khoa(function () {
      var cu = d.maPhanCong ? KhoDuLieu.timDong(PC, d.maPhanCong) : null;
      if (d.maPhanCong && (!cu || cu.tinhTrang === 'Xóa mềm')) throw _loi('KHONG_TIM_THAY', 'Không có phân công ' + d.maPhanCong);
      if (cu) delete b.maChiTieu;
      var hop = Object.assign({}, cu || {}, b), c = KhoDuLieu.timDong(CT, hop.maChiTieu);
      if (!c || c.tinhTrang === 'Xóa mềm') loi.push({ khoa: 'maChiTieu', thongBao: 'Chọn chỉ tiêu' });
      if (!SoLieuThuan.nhom(hop).length) loi.push({ khoa: 'nhomDauMoiNhap', thongBao: 'Chọn nhóm đầu mối nhập số liệu' });
      if (_rong(hop.cachTongHop)) loi.push({ khoa: 'cachTongHop', thongBao: 'Chọn cách tổng hợp' });
      else { var sai = SoLieuThuan.kiemCachTongHop(hop, c, _donVi()); if (sai) loi.push({ khoa: 'cachTongHop', thongBao: sai }); }
      if (loi.length) throw _loi('DU_LIEU_KHONG_HOP_LE', loi.map(function (l) { return l.thongBao; }).join('; '), loi);
      if (cu) return { phanCong: _sach(KhoDuLieu.capNhatDong(PC, cu.maPhanCong, b, phien, 'Sửa phân công nhập số liệu')) };
      if (KhoDuLieu.docBang(PC).some(function (p) { return _dangDung(p) && p.maChiTieu === b.maChiTieu; })) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Chỉ tiêu ' + b.maChiTieu + ' đã có phân công; mở phân công đó để sửa', [{ khoa: 'maChiTieu', thongBao: 'Đã có phân công' }]);
      b.tenChiTieu = c.tenChiTieu;
      return { phanCong: _sach(KhoDuLieu.themDong(PC, b, phien, 'Phân công nhập số liệu')) };
    });
  }
  function ngungPhanCong(d, phien) {
    if (_rong(d && d.lyDo)) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Cần ghi lý do ngừng');
    return KhoDuLieu.khoa(function () {
      if (!KhoDuLieu.timDong(PC, d.maPhanCong)) throw _loi('KHONG_TIM_THAY', 'Không có phân công ' + d.maPhanCong);
      KhoDuLieu.capNhatDong(PC, d.maPhanCong, { tinhTrang: 'Ngừng' }, phien, d.lyDo, { hanhDong: 'NGUNG' }); return { daNgung: d.maPhanCong };
    });
  }

  // soLieu.theoDoi({kyBaoCao?}): giá trị kỳ so với ngưỡng của các bộ đang ghép; chỉ tiêu có phân công, số liệu hoặc mục tiêu.
  function theoDoi(d) {
    var k = _kyMacDinh(d), ky = k.ky, dv = _donVi(), loai = KhoDuLieu.docBang('DM_LoaiGiaTri'), pc = {}, dongCua = {}, nam = Number(ky.nam) || Number(String(ky.denNgay).slice(0, 4));
    var trongKy = KhoDuLieu.docBang(BANG).filter(function (s) { return s.kyBaoCao === ky.maKy; });
    KhoDuLieu.docBang(PC).filter(_dangDung).forEach(function (p) { if (!pc[p.maChiTieu]) pc[p.maChiTieu] = p; });
    KhoDuLieu.docBang(DONG).forEach(function (r) { if (!_rong(r.maChiTieu)) (dongCua[r.maChiTieu] = dongCua[r.maChiTieu] || []).push(r); });
    var ra = [];
    KhoDuLieu.docBang(CT).forEach(function (c) {
      var p = pc[c.maChiTieu], ds = dongCua[c.maChiTieu] || [], ng = SoLieuThuan.nguong(ds, nam, c.chieuDanhGia);
      if (!p && !ng) return;
      var t = p ? SoLieuThuan.tongHop(p, c, trongKy, dv, loai) : null, gt = t ? t.giaTriToanXa : '';
      ra.push({ maChiTieu: c.maChiTieu, tenChiTieu: c.tenChiTieu, nhom: c.nhom || '', donViChuTri: c.donViChuTriTaiXa || '', donViTinh: SoLieuThuan.donViTinh(c, p), chieu: c.chieuDanhGia || 'Càng cao càng tốt', giaTri: gt, thuThap: t ? t.trangThaiThuThap : 'Chưa phân công nhập số liệu',
        nguong: ng, danhGia: SoLieuThuan.danhGia(gt, ng ? ng.so : null, c.chieuDanhGia), canhBao: SoLieuThuan.canhBao(ds), cacBo: ds.filter(function (r) { return r.tinhTrangHieuLuc !== 'Hết hiệu lực'; }).map(function (r) { return r.maBo; }).filter(function (x, i, a) { return a.indexOf(x) === i; }) });
    });
    return { dsKy: k.dsKy, ky: ky, dong: ra, donVi: dv };
  }

  // chiTieu.gop({giu, bo, lyDo}): gộp chỉ tiêu chuẩn `bo` vào `giu` khi hai mã cùng một nội hàm. Số liệu trùng kỳ và đầu mối thì dừng.
  function gop(d, phien) {
    d = d || {};
    if (_rong(d.lyDo)) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Cần ghi lý do gộp');
    if (_rong(d.giu) || _rong(d.bo) || d.giu === d.bo) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Chọn hai chỉ tiêu chuẩn khác nhau');
    return KhoDuLieu.khoa(function () {
      [d.giu, d.bo].forEach(function (m) { var c = KhoDuLieu.timDong(CT, m); if (!c || c.tinhTrang === 'Xóa mềm') throw _loi('KHONG_TIM_THAY', 'Không có chỉ tiêu chuẩn ' + m); });
      var canCu = 'Gộp ' + d.bo + ' vào ' + d.giu + ' — ' + d.lyDo, sl = KhoDuLieu.docBang(BANG), co = {}, theoKy = {};
      sl.forEach(function (s) { if (s.maChiTieu === d.giu) co[s.kyBaoCao + ' ' + s.maDauMoi] = 1; });
      var trung = sl.filter(function (s) { return s.maChiTieu === d.bo && co[s.kyBaoCao + ' ' + s.maDauMoi]; });
      if (trung.length) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Hai chỉ tiêu đều có số liệu ở: ' + trung.slice(0, 5).map(function (s) { return s.kyBaoCao + ' ' + s.maDauMoi; }).join('; ') + '. Xử lý các số này trước khi gộp.');
      function doi(bang, khoaMa, cot, loc) {
        var ds = KhoDuLieu.docBang(bang).filter(function (r) { return r[cot] === d.bo && (!loc || loc(r)); });
        if (ds.length) KhoDuLieu.ghiLo(bang, { sua: ds.map(function (r) { var t = {}; t[cot] = d.giu; return { ma: r[khoaMa], thayDoi: t }; }) }, phien, canCu, { capMa: true });
        return ds;
      }
      var nDong = doi(DONG, 'maTrongBo', 'maChiTieu').length, dsSL = doi(BANG, 'maBanGhi', 'maChiTieu');
      doi(LICH_SU, 'maBanGhi', 'maChiTieu'); doi(CT, 'maChiTieu', 'chaChiTieu', function (r) { return r.maChiTieu !== d.giu; });
      // Nhiệm vụ gắn chỉ tiêu bị gộp: đổi sang chỉ tiêu giữ lại, bỏ mã trùng.
      var dsNV = KhoDuLieu.docBang('NhiemVu').filter(function (n) { return (n.maCDS || []).indexOf(d.bo) >= 0; });
      if (dsNV.length) KhoDuLieu.ghiLo('NhiemVu', { sua: dsNV.map(function (n) { return { ma: n.maNhiemVu, thayDoi: { maCDS: n.maCDS.map(function (m) { return m === d.bo ? d.giu : m; }).filter(function (m, i, a) { return a.indexOf(m) === i; }) } }; }) }, phien, canCu, { capMa: true });
      var pcGiu = KhoDuLieu.docBang(PC).some(function (p) { return _dangDung(p) && p.maChiTieu === d.giu; }), pcBo = KhoDuLieu.docBang(PC).filter(function (p) { return p.maChiTieu === d.bo; });
      if (pcBo.length) KhoDuLieu.ghiLo(PC, { sua: pcBo.map(function (p, i) { return { ma: p.maPhanCong, thayDoi: pcGiu || i ? { tinhTrang: 'Xóa mềm' } : { maChiTieu: d.giu } }; }) }, phien, canCu, { capMa: true });
      var th = KhoDuLieu.docBang(TH).filter(function (t) { return t.maChiTieu === d.bo; });
      if (th.length) KhoDuLieu.ghiLo(TH, { sua: th.map(function (t) { return { ma: t.maTongHop, thayDoi: { tinhTrang: 'Xóa mềm' } }; }) }, phien, canCu, { capMa: true });
      if (KhoDuLieu.timDong(CT, d.giu).chaChiTieu === d.bo) KhoDuLieu.capNhatDong(CT, d.giu, { chaChiTieu: '' }, phien, canCu);
      KhoDuLieu.capNhatDong(CT, d.bo, { tinhTrang: 'Xóa mềm' }, phien, canCu, { hanhDong: 'NGUNG' });
      dsSL.forEach(function (s) { theoKy[s.kyBaoCao] = 1; });
      Object.keys(theoKy).forEach(function (k) { _ghiTongHop([d.giu], BaoCaoGas.layKy(k), phien); });
      return { giu: d.giu, bo: d.bo, dongTrongBo: nDong, soLieu: dsSL.length, phanCong: pcBo.length, nhiemVu: dsNV.length };
    });
  }

  var HANDLERS = { 'soLieu.doc': doc, 'soLieu.gui': gui, 'soLieu.yeuCauGuiLai': yeuCauGuiLai, 'soLieu.lichSu': lichSu, 'soLieu.luuPhanCong': luuPhanCong, 'soLieu.ngungPhanCong': ngungPhanCong, 'soLieu.theoDoi': theoDoi, 'chiTieu.gop': gop };
  return { HANDLERS: HANDLERS, ghiTongHop: _ghiTongHop };
})();
