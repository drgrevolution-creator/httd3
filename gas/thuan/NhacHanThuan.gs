/**
 * NhacHanThuan — cần nhắc đơn vị nào về đầu vào, soạn tin nhắn, soạn thư nhắc hạn gộp, tóm tắt cho Claude (đợt 2c, lớp thuần).
 * Gọi NhiemVuThuan (hạn hiện hành) và BaoCaoThuan (nhiệm vụ hiệu lực, thuộc kỳ, đơn vị phải báo cáo).
 */
var NhacHanThuan = (function () {
  function _rong(v) { return v === undefined || v === null || String(v).trim() === ''; }
  function _tim(ds, khoa, ma) { for (var i = 0; i < (ds || []).length; i++) if (ds[i][khoa] === ma) return ds[i]; return null; }
  function _ms(iso) { return Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)); }
  // Số ngày từ hôm nay tới hạn; âm = đã quá hạn.
  function conNgay(han, homNay) { return Math.round((_ms(han) - _ms(homNay)) / 864e5); }
  function _vn(iso) { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : ''; }
  function _dv(ds, ma) { var d = _tim(ds, 'maDonVi', ma); return d || { maDonVi: ma, tenDayDu: ma, tenVietTat: ma }; }
  function _duyNhat(ds) { var o = {}; return ds.filter(function (x) { if (_rong(x) || o[x]) return false; o[x] = 1; return true; }); }
  function chuHan(n) { return n < 0 ? 'quá hạn ' + (-n) + ' ngày' : n === 0 ? 'đến hạn hôm nay' : 'còn ' + n + ' ngày'; }

  // Gom yêu cầu đầu vào cần nhắc theo đơn vị. nc = {donVi, trangThai, vanBan, homNay, soNgay}.
  function nhomCanNhac(dsYeuCau, dsNhiemVu, nc) {
    var nv = {}, nhom = {};
    (dsNhiemVu || []).forEach(function (n) { if (BaoCaoThuan.coHieuLuc(n) && !BaoCaoThuan.laKetThuc(n.trangThai, nc.trangThai)) nv[n.maNhiemVu] = n; });
    (dsYeuCau || []).forEach(function (y) {
      var n = nv[y.maNhiemVu]; if (!n || y.trangThai === 'DA_NHAN' || y.tinhTrang === 'Xóa mềm') return;
      var con = _rong(y.hanCungCap) ? null : conNgay(y.hanCungCap, nc.homNay);
      if (con !== null && con > nc.soNgay) return;
      var vb = _tim(nc.vanBan, 'maVanBan', n.vanBanGiaoNhiemVu), g = nhom[y.maDonVi] = nhom[y.maDonVi] || { maDonVi: y.maDonVi, tenDonVi: _dv(nc.donVi, y.maDonVi).tenDayDu, tenVietTat: _dv(nc.donVi, y.maDonVi).tenVietTat, soQuaHan: 0, muc: [] };
      if (con !== null && con < 0) g.soQuaHan++;
      g.muc.push({ maYeuCau: y.maYeuCau, maNhiemVu: y.maNhiemVu, tenNhiemVu: n.tenNhiemVu, soKyHieu: (vb && vb.soKyHieu) || '', noiDung: y.noiDung, hanCungCap: y.hanCungCap || '', trangThai: y.trangThai,
        conNgay: con, soLanNhac: Number(y.soLanNhac) || 0, lanNhacCuoi: y.lanNhacCuoi || '', ghiChu: y.ghiChu || '' });
    });
    return Object.keys(nhom).map(function (k) { nhom[k].muc.sort(function (a, b) { return (a.hanCungCap || '9999') < (b.hanCungCap || '9999') ? -1 : 1; }); return nhom[k]; })
      .sort(function (a, b) { return b.soQuaHan - a.soQuaHan || (a.maDonVi < b.maDonVi ? -1 : 1); });
  }

  // Tin nhắn đôn đốc một đơn vị theo mẫu trong Cấu hình chung (mauTinNhac, mauTinNhacQuaHan).
  function soanTin(nhom, cauHinh) {
    var m = nhom.muc, nhieu = m.length > 1, han = m.map(function (x) { return x.hanCungCap; }).filter(Boolean).sort()[0];
    var so = _duyNhat(m.map(function (x) { return x.soKyHieu; })).join('; ');
    var t = { donVi: nhom.tenDonVi, tenDonViKy: cauHinh.tenDonViKy || '', danhSach: m.map(function (x, i) { return (nhieu ? (i + 1) + ') ' : '') + String(x.noiDung).trim() + (nhieu && x.hanCungCap ? ' (hạn ' + _vn(x.hanCungCap) + ')' : ''); }).join('; '),
      tieuDeViec: _duyNhat(m.map(function (x) { return x.tenNhiemVu; })).join('; '), soKyHieuVBGoc: so, han: han ? _vn(han) : 'sớm nhất có thể' };
    var s = String(cauHinh.mauTinNhac || 'Kính gửi {donVi}, {tenDonViKy} đề nghị đơn vị cung cấp: {danhSach} (phục vụ {tieuDeViec}). Hạn gửi: {han}. Trân trọng cảm ơn.');
    if (!so) s = s.replace(/,?\s*theo \{soKyHieuVBGoc\}/, '');
    s = s.replace(/\{(\w+)\}/g, function (x, k) { return t[k] === undefined ? x : t[k]; });
    if (nhom.soQuaHan && cauHinh.mauTinNhacQuaHan) {
      var them = String(cauHinh.mauTinNhacQuaHan).replace(/\{(\w+)\}/g, function (x, k) { return t[k] === undefined ? x : t[k]; });
      s = /\s*Trân trọng cảm ơn\.?\s*$/.test(s) ? s.replace(/\s*(Trân trọng cảm ơn\.?)\s*$/, ' ' + them + ' $1') : s + ' ' + them;
    }
    return s;
  }

  // Các đơn vị còn thiếu báo cáo tiến độ của kỳ → [{maDonVi, tenVietTat, tenDonVi, so, ten:[]}], thiếu nhiều xếp trước.
  function chuaBaoCao(dsNhiemVu, dsBaoCao, ky, nc) {
    if (!ky) return [];
    var co = {}, dv = {};
    (dsBaoCao || []).forEach(function (b) { if (b.kyBaoCao === ky.maKy && b.trangThaiDuyet !== 'TRA_LAI') co[b.ma + '|' + b.donVi] = 1; });
    (dsNhiemVu || []).forEach(function (n) {
      if (!BaoCaoThuan.thuocKy(n, ky, nc.trangThai)) return;
      BaoCaoThuan.donViPhaiBaoCao(n, nc.donVi, nc.chiChuTri).forEach(function (p) {
        if (co[n.maNhiemVu + '|' + p.ma]) return;
        var d = _dv(nc.donVi, p.ma), o = dv[p.ma] = dv[p.ma] || { maDonVi: p.ma, tenVietTat: d.tenVietTat, tenDonVi: d.tenDayDu, so: 0, ten: [] };
        o.so++; o.ten.push(n.tenNhiemVu);
      });
    });
    return Object.keys(dv).map(function (k) { return dv[k]; }).sort(function (a, b) { return b.so - a.so || (a.maDonVi < b.maDonVi ? -1 : 1); });
  }
  function soanTinBaoCao(x, ky, cauHinh) {
    return 'Kính gửi ' + x.tenDonVi + ', ' + (cauHinh.tenDonViKy || '') + ' đề nghị đơn vị gửi báo cáo tiến độ ' + ky.tenKy + ' (còn ' + x.so + ' nhiệm vụ chưa báo cáo) trên hệ thống HTTD 3.0' +
      (cauHinh.duongDanWeb ? ' ' + cauHinh.duongDanWeb : '') + '.' + (ky.hanChot ? ' Hạn chốt: ' + _vn(ky.hanChot) + '.' : '') + ' Trân trọng cảm ơn.';
  }

  // Ngày có gửi thư: trước hạn soNgay, 3, 1 ngày và đúng ngày; quá hạn 1, 3 ngày rồi cứ 7 ngày một lần.
  function laMoc(con, soNgay) { return con >= 0 ? (con === soNgay || con === 3 || con === 1 || con === 0) : (con === -1 || con === -3 || con % 7 === 0); }

  // Nhiệm vụ còn phải làm kèm hạn hiện hành: [{n, han, con}], chỉ lấy quá hạn hoặc còn không quá soNgay ngày. Định kỳ đã báo cáo kỳ này thì bỏ.
  function viecGanHan(dsNhiemVu, nc) {
    var daBC = {}; BaoCaoThuan.daBaoCaoKy(dsNhiemVu, nc.baoCao, nc.dsKy, nc.homNay).forEach(function (m) { daBC[m] = 1; });
    return (dsNhiemVu || []).filter(function (n) { return BaoCaoThuan.coHieuLuc(n) && !BaoCaoThuan.laKetThuc(n.trangThai, nc.trangThai) && !daBC[n.maNhiemVu]; })
      .map(function (n) { var h = NhiemVuThuan.hanHienHanh(n, nc.homNay); return { n: n, han: h.han, con: h.han ? conNgay(h.han, nc.homNay) : null }; })
      .filter(function (x) { return x.con !== null && x.con <= nc.soNgay; }).sort(function (a, b) { return a.con - b.con; });
  }

  // Thư nhắc hạn: mỗi người tối đa một thư gộp, chỉ khi có ít nhất một mục chạm mốc. Thư có việc quá hạn xếp trước.
  // nc = {nguoiDung, nhiemVu, yeuCau, baoCao, dsKy, donVi, trangThai, vanBan, homNay, soNgay, kyHienTai}.
  function soanThu(nc) {
    var viec = viecGanHan(nc.nhiemVu, nc), canNhac = nhomCanNhac(nc.yeuCau, nc.nhiemVu, nc);
    var ky = BaoCaoThuan.kyMacDinh(nc.dsKy, nc.homNay, nc.kyHienTai), conKy = ky && ky.hanChot ? conNgay(ky.hanChot, nc.homNay) : null;
    var thieu = conKy === 3 || conKy === 1 ? chuaBaoCao(nc.nhiemVu, nc.baoCao, ky, nc) : [], ra = [];
    (nc.nguoiDung || []).forEach(function (u) {
      if (u.trangThai !== 'Hoạt động' || _rong(u.email)) return;
      var vt = u.vaiTro || [], dv = u.danhSachDonVi || [], doan = [], quaHan = 0, cham = false;
      function them(tieuDe, ds) { if (ds.length) doan.push(tieuDe + '\n' + ds.join('\n')); }
      function xet(con) { if (con < 0) quaHan++; if (laMoc(con, nc.soNgay)) cham = true; }
      var laCV = vt.indexOf('CHUYENVIEN') >= 0 || vt.indexOf('QUANTRI') >= 0, laDV = vt.indexOf('DONVI') >= 0, cua = {};
      if (laCV) {
        them('VIỆC BẠN PHỤ TRÁCH', viec.filter(function (x) { return x.n.chuyenVien === u.maNguoiDung || (!_rong(x.n.emailPhuTrach) && String(x.n.emailPhuTrach).toLowerCase() === String(u.email).toLowerCase()); }).map(function (x) {
          cua[x.n.maNhiemVu] = 1; xet(x.con); return '- ' + x.n.tenNhiemVu + ' (' + x.n.maNhiemVu + ') — hạn ' + _vn(x.han) + ', ' + chuHan(x.con);
        }));
        var phuTrach = {}; (nc.nhiemVu || []).forEach(function (n) { if (n.chuyenVien === u.maNguoiDung) phuTrach[n.maNhiemVu] = 1; });
        them('ĐẦU VÀO CẦN NHẮC ĐƠN VỊ', [].concat.apply([], canNhac.map(function (g) { return g.muc.filter(function (m) { return phuTrach[m.maNhiemVu]; }).map(function (m) {
          if (m.conNgay !== null) xet(m.conNgay); return '- ' + g.tenVietTat + ': ' + m.noiDung + (m.conNgay === null ? '' : ' — hạn ' + _vn(m.hanCungCap) + ', ' + chuHan(m.conNgay));
        }); })));
      }
      if (laDV) {
        them('VIỆC ĐƠN VỊ CHỦ TRÌ', viec.filter(function (x) { return dv.indexOf(x.n.coQuanChuTri) >= 0 && !cua[x.n.maNhiemVu]; }).map(function (x) { xet(x.con); return '- ' + x.n.tenNhiemVu + ' (' + x.n.maNhiemVu + ') — hạn ' + _vn(x.han) + ', ' + chuHan(x.con); }));
        them('SỐ LIỆU, TÀI LIỆU ĐƠN VỊ CẦN CUNG CẤP', [].concat.apply([], canNhac.filter(function (g) { return dv.indexOf(g.maDonVi) >= 0; }).map(function (g) { return g.muc.map(function (m) {
          if (m.conNgay !== null) xet(m.conNgay); return '- ' + m.noiDung + ' (phục vụ ' + m.tenNhiemVu + ')' + (m.conNgay === null ? '' : ' — hạn ' + _vn(m.hanCungCap) + ', ' + chuHan(m.conNgay));
        }); })));
        them('BÁO CÁO TIẾN ĐỘ KỲ', thieu.filter(function (x) { return dv.indexOf(x.maDonVi) >= 0; }).map(function (x) { cham = true; return '- ' + x.tenVietTat + ' chưa gửi báo cáo ' + ky.tenKy + ' cho ' + x.so + ' nhiệm vụ — hạn chốt ' + _vn(ky.hanChot) + ', ' + chuHan(conKy); }));
      }
      if (!doan.length || !cham) return;
      ra.push({ toi: u.email, maNguoiDung: u.maNguoiDung, quaHan: quaHan, tieuDe: quaHan ? 'Nhắc việc ' + _vn(nc.homNay) + ': ' + quaHan + ' mục quá hạn' : 'Nhắc việc ' + _vn(nc.homNay), noiDung: 'Kính gửi ' + (u.hoTen || '') + ',\n\n' + doan.join('\n\n') });
    });
    return ra.sort(function (a, b) { return b.quaHan - a.quaHan; });
  }

  // Tóm tắt cho Claude (sheet TomTat trong file hộp chờ): mọi ô là chữ, không có email.
  var COT_TOM_TAT = ['nhom', 'ma', 'noiDung', 'donVi', 'han', 'tinhTrang', 'ghiChu'];
  var TEN_COT_TOM_TAT = { nhom: 'Nhóm', ma: 'Mã', noiDung: 'Nội dung', donVi: 'Đơn vị', han: 'Hạn', tinhTrang: 'Tình trạng', ghiChu: 'Ghi chú' };
  function tomTat(nc) {
    var d = [], tt = function (ma) { var t = _tim(nc.trangThai, 'maTrangThai', ma); return t ? t.tenTrangThai : ma || ''; }, viet = function (ma) { return ma ? _dv(nc.donVi, ma).tenVietTat : ''; };
    function dong(a) { d.push(COT_TOM_TAT.map(function (x, i) { return _rong(a[i]) ? '' : String(a[i]); })); }
    var hl = (nc.nhiemVu || []).filter(BaoCaoThuan.coHieuLuc), dang = hl.filter(function (n) { return !BaoCaoThuan.laKetThuc(n.trangThai, nc.trangThai); });
    var viec = viecGanHan(nc.nhiemVu, nc), qua = viec.filter(function (x) { return x.con < 0; }), sap = viec.filter(function (x) { return x.con >= 0; });
    var nhac = nhomCanNhac(nc.yeuCau, nc.nhiemVu, nc), ky = BaoCaoThuan.kyMacDinh(nc.dsKy, nc.homNay, nc.kyHienTai), thieu = chuaBaoCao(nc.nhiemVu, nc.baoCao, ky, nc);
    [['cap_nhat', nc.homNay], ['dang_theo_doi', dang.length], ['da_hoan_thanh', hl.length - dang.length], ['qua_han', qua.length], ['sap_den_han', sap.length],
      ['cho_xac_nhan', (nc.nhiemVu || []).filter(function (n) { return n.trangThaiXacNhan === 'cho_xac_nhan'; }).length], ['don_vi_can_nhac', nhac.length], ['ky_bao_cao', ky ? ky.tenKy : ''], ['don_vi_chua_bao_cao', thieu.length]].forEach(function (x) { dong(['TONG', x[0], x[1]]); });
    qua.forEach(function (x) { dong(['QUA_HAN', x.n.maNhiemVu, x.n.tenNhiemVu, viet(x.n.coQuanChuTri), x.han, tt(x.n.trangThai), chuHan(x.con)]); });
    sap.forEach(function (x) { dong(['SAP_DEN_HAN', x.n.maNhiemVu, x.n.tenNhiemVu, viet(x.n.coQuanChuTri), x.han, tt(x.n.trangThai), chuHan(x.con)]); });
    nhac.forEach(function (g) { g.muc.forEach(function (m) { dong(['CAN_NHAC', m.maYeuCau, m.noiDung, g.tenVietTat, m.hanCungCap, tt(m.trangThai), 'phục vụ ' + m.maNhiemVu + (m.soLanNhac ? '; đã nhắc ' + m.soLanNhac + ' lần' : '')]); }); });
    thieu.forEach(function (x) { dong(['CHUA_BAO_CAO', ky.maKy, x.so + ' nhiệm vụ chưa báo cáo ' + ky.tenKy, x.tenVietTat, ky.hanChot || '', '', '']); });
    return d;
  }

  return { conNgay: conNgay, chuHan: chuHan, nhomCanNhac: nhomCanNhac, soanTin: soanTin, chuaBaoCao: chuaBaoCao, soanTinBaoCao: soanTinBaoCao, laMoc: laMoc, viecGanHan: viecGanHan, soanThu: soanThu,
    COT_TOM_TAT: COT_TOM_TAT, TEN_COT_TOM_TAT: TEN_COT_TOM_TAT, tomTat: tomTat };
})();
