/**
 * BaoCaoThuan — báo cáo tiến độ nhiệm vụ theo kỳ (đợt 2b, lớp thuần): đơn vị phải báo cáo, nhiệm vụ thuộc kỳ, kỳ mặc định,
 * kiểm tra một báo cáo, tổng hợp theo nhiệm vụ, đồng bộ về nhiệm vụ khi duyệt.
 * Chạy cả trên trình duyệt (bản chép web/js/thuan/BaoCaoThuan.js). Chỉ gọi NhiemVuThuan.
 */
var BaoCaoThuan = (function () {
  var DAI_O = 5000, DAI_GHEP = 45000;   // độ dài một ô đơn vị nhập; độ dài ô ghép của mọi đơn vị (ô Sheets tối đa 50.000)
  function _rong(v) { return v === undefined || v === null || String(v).trim() === ''; }
  function _dung(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
  function _tim(ds, khoa, ma) { for (var i = 0; i < (ds || []).length; i++) if (ds[i][khoa] === ma) return ds[i]; return null; }
  function laKetThuc(ma, dsTrangThai) { var t = _tim(dsTrangThai, 'maTrangThai', ma); return t ? t.yNghiaQuanLy === 'Kết thúc' : (ma === 'HOAN_THANH' || ma === 'HUY'); }
  // Nhiệm vụ đang có hiệu lực: không chờ xác nhận, không bị bỏ, không hủy, không ngừng theo dõi.
  function coHieuLuc(nv) {
    return nv.trangThaiXacNhan !== 'cho_xac_nhan' && nv.trangThaiXacNhan !== 'bo' && nv.trangThai !== 'HUY' && nv.trangThai !== 'CHO_XAC_NHAN' && !_dung(nv.ngungTheoDoi) && nv.tinhTrang !== 'Xóa mềm';
  }

  // Chủ trì + phối hợp; bỏ trùng, đơn vị ngoài xã (nhóm NGOAI), đơn vị ngừng hoạt động, mã lạ.
  // chiChuTri (cấu hình phoiHopPhaiBaoCao = Không): chỉ chủ trì, trừ khi chủ trì không báo cáo được (ngoài xã, ngừng) thì vẫn lấy phối hợp.
  function donViPhaiBaoCao(nv, dsDonVi, chiChuTri) {
    var kq = [], co = {};
    function them(ma, vaiTro) {
      var d = _tim(dsDonVi, 'maDonVi', ma);
      if (!d || co[ma] || d.nhom === 'NGOAI' || d.dangHoatDong === false || d.tinhTrang === 'Ngừng') return;
      co[ma] = 1; kq.push({ ma: ma, vaiTro: vaiTro });
    }
    them(nv.coQuanChuTri, 'Chủ trì');
    if (chiChuTri && kq.length) return kq;
    NhiemVuThuan.tachDanhSach(nv.coQuanPhoiHop).forEach(function (m) { them(m, 'Phối hợp'); });
    return kq;
  }

  // Nhiệm vụ có phải báo cáo trong kỳ không (chưa xét đã có báo cáo hay chưa).
  function thuocKy(nv, ky, dsTrangThai) {
    if (!coHieuLuc(nv)) return false;
    if (laKetThuc(nv.trangThai, dsTrangThai)) {
      if (_rong(nv.hoanThanhLuc) || String(nv.hoanThanhLuc).slice(0, 10) < ky.tuNgay) return false;
    }
    if (!_rong(nv.chuKyHan) && !_rong(nv.thoiHanThucHien) && nv.thoiHanThucHien < ky.tuNgay) return false;
    // Giao sau khi kỳ kết thúc thì không đòi báo cáo kỳ đó. Bản ghi chuyển từ HTTD 2.0: ngày tạo là ngày chuyển, bỏ qua điều kiện này.
    if (nv.nhapTu !== 'chuyen_doi' && !_rong(nv.taoLuc) && String(nv.taoLuc).slice(0, 10) > ky.denNgay) return false;
    return true;
  }

  function _congNgay(iso, n) { return new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) + n * 864e5).toISOString().slice(0, 10); }

  // Kỳ mặc định: kỳ ghi trong Cấu hình; kỳ đó kết thúc quá 15 ngày (hoặc không có) thì lấy quý của ngày cách đây 15 ngày.
  function kyMacDinh(dsKy, homNay, maCauHinh) {
    var moc = _congNgay(homNay, -15), k = _tim(dsKy, 'maKy', maCauHinh);
    if (k && k.denNgay >= moc) return k;
    var q = (dsKy || []).filter(function (x) { return x.loaiKy === 'Quý' && x.tuNgay <= moc && x.denNgay >= moc; })[0];
    return q || k || (dsKy || []).slice().sort(function (a, b) { return a.denNgay < b.denNgay ? 1 : -1; })[0] || null;
  }

  // Kiểm một báo cáo do đơn vị nhập → {loi:[{khoa, thongBao}], banGhi}.
  function kiemBaoCao(d, dsTrangThai) {
    var loi = [], b = { trangThai: String(d.trangThai || '').trim(), phanTram: '', ketQua: String(d.ketQua || '').trim(), vuongMac: String(d.vuongMac || '').trim(), sanPham: String(d.sanPham || '').trim() };
    var t = _tim(dsTrangThai, 'maTrangThai', b.trangThai);
    if (!t || t.apDungChoLoai !== 'Nhiệm vụ' || ['HUY', 'QUA_HAN', 'CHO_XAC_NHAN'].indexOf(b.trangThai) >= 0) loi.push({ khoa: 'trangThai', thongBao: 'Chọn trạng thái thực hiện' });
    if (!_rong(d.phanTram)) {
      var p = Number(String(d.phanTram).replace(',', '.'));
      if (!(p >= 0 && p <= 100)) loi.push({ khoa: 'phanTram', thongBao: 'Phần trăm phải từ 0 đến 100' }); else b.phanTram = p;
    } else if (b.trangThai === 'HOAN_THANH') b.phanTram = 100;
    else if (b.trangThai === 'CHUA_TRIEN_KHAI') b.phanTram = 0;
    else loi.push({ khoa: 'phanTram', thongBao: 'Nhập phần trăm hoàn thành (0–100)' });
    if (b.trangThai === 'CHUA_TRIEN_KHAI') { if (!b.ketQua && !b.vuongMac) loi.push({ khoa: 'vuongMac', thongBao: 'Chưa triển khai thì nêu lý do ở ô Vướng mắc' }); }
    else if (!b.ketQua) loi.push({ khoa: 'ketQua', thongBao: 'Ghi kết quả thực hiện trong kỳ' });
    [['ketQua', 'Kết quả'], ['vuongMac', 'Vướng mắc'], ['sanPham', 'Sản phẩm']].forEach(function (x) { if (b[x[0]].length > DAI_O) loi.push({ khoa: x[0], thongBao: x[1] + ' dài ' + b[x[0]].length + ' ký tự, tối đa 5000: tóm tắt lại, phần chi tiết gửi ở Minh chứng' }); });
    return { loi: loi, banGhi: b };
  }

  function _tinhVao(bc, chiDaDuyet) { return bc.trangThaiDuyet !== 'TRA_LAI' && (!chiDaDuyet || bc.trangThaiDuyet === 'DA_DUYET'); }

  // Tổng hợp một nhiệm vụ trong một kỳ từ báo cáo các đơn vị. tc = {donVi, chiDaDuyet}.
  function tongHop(nv, dsBaoCao, ky, tc) {
    var phai = donViPhaiBaoCao(nv, tc.donVi, tc.chiChuTri), ten = function (ma) { var d = _tim(tc.donVi, 'maDonVi', ma); return (d && d.tenVietTat) || ma; };
    var cua = dsBaoCao.filter(function (b) { return b.ma === nv.maNhiemVu && b.kyBaoCao === ky.maKy; });
    var tinh = cua.filter(function (b) { return _tinhVao(b, tc.chiDaDuyet); }), theo = {};
    tinh.forEach(function (b) { theo[b.donVi] = b; });
    // Thứ tự ghép: chủ trì trước, rồi phối hợp; đơn vị đã báo cáo nhưng nay không còn trong nhiệm vụ xếp cuối.
    var thuTu = phai.map(function (p) { return p.ma; }); tinh.forEach(function (b) { if (thuTu.indexOf(b.donVi) < 0) thuTu.push(b.donVi); });
    var co = thuTu.filter(function (m) { return theo[m]; }).map(function (m) { return theo[m]; });
    var ct = theo[nv.coQuanChuTri], so = co.filter(function (b) { return !_rong(b.phanTram); }).map(function (b) { return Number(b.phanTram); });
    var pt = ct && !_rong(ct.phanTram) ? Number(ct.phanTram) : (so.length ? Math.round(so.reduce(function (a, b) { return a + b; }, 0) / so.length * 100) / 100 : '');
    var tt = ct ? ct.trangThai : !co.length ? '' : co.every(function (b) { return b.trangThai === 'HOAN_THANH'; }) ? 'HOAN_THANH' : 'DANG_THUC_HIEN';
    var coDuyet = function (x) { return cua.some(function (b) { return b.trangThaiDuyet === x; }); };
    var ghep = function (k) { return co.filter(function (b) { return !_rong(b[k]); }).map(function (b) { return '[' + ten(b.donVi) + '] ' + String(b[k]).trim(); }).join('\n'); }, cat = function (s) { return s.length > DAI_GHEP ? s.slice(0, DAI_GHEP) + '\n… (cắt bớt, xem đủ ở báo cáo của từng đơn vị)' : s; };
    return { loai: 'Nhiệm vụ', ma: nv.maNhiemVu, kyBaoCao: ky.maKy, soDonViPhaiBC: phai.length, soDonViDaBC: phai.filter(function (p) { return theo[p.ma]; }).length,
      donViChuaBC: phai.filter(function (p) { return !theo[p.ma]; }).map(function (p) { return ten(p.ma); }).join(', '), phanTramChung: pt, trangThaiChung: tt,
      trangThaiDuyet: coDuyet('TRA_LAI') ? 'TRA_LAI' : coDuyet('CHO_DUYET') ? 'CHO_DUYET' : coDuyet('DA_DUYET') ? 'DA_DUYET' : '', ketQuaGhep: cat(ghep('ketQua')), vuongMacGhep: cat(ghep('vuongMac')) };
  }

  // Thay đổi cần ghi vào nhiệm vụ khi duyệt báo cáo bc; null = không ghi (không phải chủ trì, có báo cáo kỳ sau, nhiệm vụ đã kết thúc).
  function dongBo(nv, bc, dsBaoCao, dsKy, bayGioIso) {
    if (bc.donVi !== nv.coQuanChuTri || !coHieuLuc(nv) || laKetThuc(nv.trangThai)) return null;
    var ky = _tim(dsKy, 'maKy', bc.kyBaoCao); if (!ky) return null;
    var coSau = dsBaoCao.some(function (b) {
      if (b.ma !== nv.maNhiemVu || b.donVi !== bc.donVi || b.trangThaiDuyet === 'TRA_LAI') return false;
      var k = _tim(dsKy, 'maKy', b.kyBaoCao); return !!k && k.denNgay > ky.denNgay;
    });
    if (coSau) return null;
    var td = { trangThai: bc.trangThai, phanTram: bc.phanTram, ketQua: bc.ketQua || '', vuongMac: bc.vuongMac || '' };
    if (bc.trangThai === 'HOAN_THANH') {
      if (!_rong(nv.chuKyHan)) td.trangThai = 'DANG_THUC_HIEN';     // định kỳ: xong một kỳ, vẫn theo dõi kỳ sau
      else { td.phanTram = 100; td.hoanThanhLuc = bayGioIso; td.lyDoKetThuc = 'Đơn vị chủ trì báo hoàn thành, đã duyệt báo cáo kỳ ' + ky.tenKy; }
    }
    return td;
  }

  // Mã các nhiệm vụ định kỳ mà đơn vị chủ trì đã báo cáo cho kỳ đang chạy (kỳ báo cáo có cùng ngày kết thúc với kỳ của hạn).
  function daBaoCaoKy(dsNhiemVu, dsBaoCao, dsKy, homNay) {
    var ketThucKy = {}; (dsKy || []).forEach(function (k) { ketThucKy[k.maKy] = k.denNgay; });
    var co = {}; (dsBaoCao || []).forEach(function (b) { if (b.trangThaiDuyet !== 'TRA_LAI') co[b.ma + '|' + b.donVi + '|' + ketThucKy[b.kyBaoCao]] = 1; });
    return (dsNhiemVu || []).filter(function (n) {
      if (_rong(n.chuKyHan)) return false;
      var h = NhiemVuThuan.hanHienHanh({ chuKyHan: n.chuKyHan }, homNay);   // không truyền ngày kết thúc: lấy đúng ngày cuối kỳ
      return !!co[n.maNhiemVu + '|' + n.coQuanChuTri + '|' + h.han];
    }).map(function (n) { return n.maNhiemVu; });
  }

  return { laKetThuc: laKetThuc, coHieuLuc: coHieuLuc, donViPhaiBaoCao: donViPhaiBaoCao, thuocKy: thuocKy, kyMacDinh: kyMacDinh, kiemBaoCao: kiemBaoCao,
    tongHop: tongHop, dongBo: dongBo, daBaoCaoKy: daBaoCaoKy };
})();
