/**
 * NhiemVuThuan — nghiệp vụ nhiệm vụ (lớp thuần, giai đoạn 2a): quy đổi ngày, hạn hiện hành của nhiệm vụ định kỳ,
 * nhận tên đơn vị, gán người phụ trách, kiểm tra một nhiệm vụ (lỗi L1–L12, nhắc N1–N7), kế hoạch nhập file,
 * Việc của tôi.
 *
 * KHÔNG gọi module nào khác: cùng một tệp này chạy trên Apps Script (gas/thuan), trên trình duyệt (bản chép
 * web/js/thuan/NhiemVuThuan.js, test bắt buộc giống hệt) và trong máy chủ giả của test giao diện.
 * Mọi ngày là chuỗi 'YYYY-MM-DD'; "hôm nay" do nơi gọi truyền vào (giờ Việt Nam).
 */
var NhiemVuThuan = (function () {
  var CHU_KY = ['Tháng', 'Quý', '6 tháng', 'Năm'];
  var LA_MA = ['I', 'II', 'III', 'IV'];

  function _rong(v) { return v === undefined || v === null || String(v).trim() === ''; }
  function _dem(n) { return (n < 10 ? '0' : '') + n; }
  // So khớp tên: dựng sẵn (NFC), bỏ khoảng trắng thừa, chữ thường.
  function _chuan(s) { return String(s === undefined || s === null ? '' : s).normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase(); }
  function _ngayHopLe(y, m, d) {
    if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1) return null;
    var t = new Date(Date.UTC(y, m - 1, d));
    return (t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d) ? y + '-' + _dem(m) + '-' + _dem(d) : null;
  }
  function _cuoiThang(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }

  // Ngày → 'YYYY-MM-DD'; ô trống → ''; không đọc được hoặc ngày không tồn tại → null.
  // Nhận: 'YYYY-MM-DD' (cả 'YYYY-M-D'), 'd/m/yyyy', số seri ngày của Excel (20000–80000).
  function chuanHoaNgay(v) {
    if (_rong(v)) return '';
    var s = String(v).trim(), m;
    if (/^\d{5}$/.test(s) && +s >= 20000 && +s <= 80000) {
      var t = new Date(Date.UTC(1899, 11, 30) + Number(s) * 864e5);
      return t.getUTCFullYear() + '-' + _dem(t.getUTCMonth() + 1) + '-' + _dem(t.getUTCDate());
    }
    if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s))) return _ngayHopLe(+m[1], +m[2], +m[3]);
    if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s))) return _ngayHopLe(+m[3], +m[2], +m[1]);
    return null;
  }

  // Hạn hiện hành. Nhiệm vụ một lần: thoiHanThucHien. Nhiệm vụ định kỳ (có chuKyHan): ngày cuối kỳ đang chạy,
  // không vượt ngày kết thúc theo dõi (thoiHanThucHien); qua ngày đó thì hết theo dõi.
  function hanHienHanh(nv, homNay) {
    var ck = String((nv && nv.chuKyHan) || '').trim(), ket = chuanHoaNgay(nv && nv.thoiHanThucHien) || '';
    if (!ck) return { han: ket, nhanKy: '', dinhKy: false, hetTheoDoi: false };
    if (ket && homNay > ket) return { han: '', nhanKy: '', dinhKy: true, hetTheoDoi: true };
    var y = +homNay.slice(0, 4), mo = +homNay.slice(5, 7), mc, nhan;
    if (ck === 'Tháng') { mc = mo; nhan = 'Tháng ' + mo + '/' + y; }
    else if (ck === 'Quý') { var q = Math.ceil(mo / 3); mc = q * 3; nhan = 'Quý ' + LA_MA[q - 1] + '/' + y; }
    else if (ck === '6 tháng') { mc = mo <= 6 ? 6 : 12; nhan = '6 tháng ' + (mo <= 6 ? 'đầu' : 'cuối') + ' năm ' + y; }
    else { mc = 12; nhan = 'Năm ' + y; }
    var han = y + '-' + _dem(mc) + '-' + _dem(_cuoiThang(y, mc));
    if (ket && han > ket) han = ket;
    return { han: han, nhanKy: nhan, dinhKy: true, hetTheoDoi: false };
  }

  // Tách danh sách đơn vị: chuỗi ngăn bằng , hoặc ; (hoặc mảng) → mảng đã bỏ khoảng trắng và phần rỗng.
  function tachDanhSach(o) {
    var ds = Array.isArray(o) ? o : String(o === undefined || o === null ? '' : o).split(/[,;]/);
    return ds.map(function (x) { return String(x).trim(); }).filter(function (x) { return x !== ''; });
  }

  function _bigram(s) { var o = {}, t = ' ' + s + ' '; for (var i = 0; i < t.length - 1; i++) o[t.slice(i, i + 2)] = 1; return o; }
  function _giong(a, b) {
    var x = _bigram(a), y = _bigram(b), chung = 0, n = 0;
    Object.keys(x).forEach(function (k) { n++; if (y[k]) chung++; });
    Object.keys(y).forEach(function (k) { if (!x[k]) n++; });
    return n ? chung / n : 0;
  }

  // Nhận đơn vị từ mã, tên viết tắt hoặc tên đầy đủ (không phân biệt hoa thường, dựng sẵn/tổ hợp).
  // Không khớp → ma null, goiY: tối đa 3 tên viết tắt gần nhất.
  function nhanDonVi(chu, dsDonVi) {
    var k = _chuan(chu), ds = dsDonVi || [];
    for (var i = 0; i < ds.length; i++) {
      var d = ds[i];
      if (k && (k === _chuan(d.maDonVi) || k === _chuan(d.tenVietTat) || k === _chuan(d.tenDayDu))) return { ma: d.maDonVi, goiY: [] };
    }
    var diem = ds.map(function (d) { return { t: d.tenVietTat || d.maDonVi, s: Math.max(_giong(k, _chuan(d.tenVietTat)), _giong(k, _chuan(d.tenDayDu))) }; })
      .filter(function (x) { return x.s > 0.2; }).sort(function (a, b) { return b.s - a.s; });
    return { ma: null, goiY: diem.slice(0, 3).map(function (x) { return x.t; }) };
  }

  function _ds(v) { return Array.isArray(v) ? v : tachDanhSach(v); }

  // Người phụ trách theo lĩnh vực: đúng một tài khoản đang hoạt động (CHUYENVIEN hoặc QUANTRI) phụ trách lĩnh vực đó.
  function ganNguoiPhuTrach(linhVuc, dsNguoiDung) {
    var hop = (dsNguoiDung || []).filter(function (u) {
      var vt = _ds(u.vaiTro);
      return u.trangThai === 'Hoạt động' && (vt.indexOf('CHUYENVIEN') >= 0 || vt.indexOf('QUANTRI') >= 0) && _ds(u.linhVucPhuTrach).indexOf(linhVuc) >= 0;
    });
    return hop.length === 1 ? { maNguoiDung: hop[0].maNguoiDung, email: hop[0].email || '' } : null;
  }

  function _them(ds, ma, khoa, thongBao) { ds.push({ ma: ma, khoa: khoa, thongBao: thongBao }); }

  // Kiểm tra một nhiệm vụ. nc = {donVi, linhVuc, nguoiDung, chuongTrinh, homNay, laMoi, gioiHanLinhVuc, tenCungVanBan}.
  // Trả {loi, nhac, banGhi}; banGhi đã chuẩn hóa (mã đơn vị, coQuanPhoiHop là mảng mã, ngày ISO, người phụ trách).
  function kiemTra(nv, nc) {
    nc = nc || {};
    var loi = [], nhac = [], b = {}, keHoach = nv.nguon !== 'THUONG_XUYEN';
    Object.keys(nv || {}).forEach(function (k) { b[k] = nv[k]; });
    if (_rong(b.tenNhiemVu)) _them(loi, 'L1', 'tenNhiemVu', 'Thiếu tên nhiệm vụ');
    else b.tenNhiemVu = String(b.tenNhiemVu).trim();

    var lv = null, klv = _chuan(b.linhVucThucHien);
    (nc.linhVuc || []).forEach(function (x) { if (klv && _chuan(x.maLinhVuc) === klv) lv = x.maLinhVuc; });
    if (_rong(b.linhVucThucHien)) _them(loi, 'L2', 'linhVucThucHien', 'Thiếu lĩnh vực');
    else if (!lv) _them(loi, 'L2', 'linhVucThucHien', 'Lĩnh vực "' + b.linhVucThucHien + '" không có trong danh mục');
    else b.linhVucThucHien = lv;
    if (lv && Array.isArray(nc.gioiHanLinhVuc) && nc.gioiHanLinhVuc.indexOf(lv) < 0) {
      _them(loi, 'L12', 'linhVucThucHien', 'Nhiệm vụ thuộc lĩnh vực ' + lv + ', ngoài lĩnh vực bạn phụ trách');
    }

    var donVi = nc.donVi || [], dv = {};
    donVi.forEach(function (d) { dv[d.maDonVi] = d; });
    var ct = tachDanhSach(b.coQuanChuTri), maCT = '';
    if (ct.length === 0) { if (keHoach) _them(loi, 'L3', 'coQuanChuTri', 'Thiếu đơn vị chủ trì'); }
    else if (ct.length > 1) _them(loi, 'L3', 'coQuanChuTri', 'Mỗi dòng một đơn vị chủ trì ("' + ct.join('; ') + '") — tách thành nhiều dòng');
    else {
      var n1 = nhanDonVi(ct[0], donVi);
      if (!n1.ma) _them(loi, 'L3', 'coQuanChuTri', 'Không có đơn vị "' + ct[0] + '" trong danh mục' + (n1.goiY.length ? '; có phải: ' + n1.goiY.join(', ') + '?' : ''));
      else maCT = n1.ma;
    }
    b.coQuanChuTri = maCT;
    var ph = [];
    tachDanhSach(b.coQuanPhoiHop).forEach(function (x) {
      var n = nhanDonVi(x, donVi);
      if (!n.ma) _them(loi, 'L4', 'coQuanPhoiHop', 'Đơn vị phối hợp "' + x + '" không có trong danh mục' + (n.goiY.length ? '; có phải: ' + n.goiY.join(', ') + '?' : ''));
      else if (ph.indexOf(n.ma) < 0) ph.push(n.ma);
    });
    b.coQuanPhoiHop = ph;
    if (maCT && ph.indexOf(maCT) >= 0) _them(loi, 'L5', 'coQuanPhoiHop', 'Đơn vị chủ trì ' + (dv[maCT] ? dv[maCT].tenVietTat : maCT) + ' cũng nằm trong danh sách phối hợp');

    var ck = String(b.chuKyHan || '').trim(), ngay = chuanHoaNgay(b.thoiHanThucHien);
    if (ck && CHU_KY.indexOf(ck) < 0) _them(loi, 'L7', 'chuKyHan', 'Chu kỳ "' + ck + '" không hợp lệ (Tháng, Quý, 6 tháng, Năm)');
    if (ngay === null) _them(loi, 'L7', 'thoiHanThucHien', 'Thời hạn "' + b.thoiHanThucHien + '" sai định dạng ngày (cần YYYY-MM-DD hoặc dd/mm/yyyy)');
    else b.thoiHanThucHien = ngay;
    if (!ck && ngay === '') _them(loi, 'L6', 'thoiHanThucHien', 'Không có thời hạn: ghi ngày hạn, hoặc chu kỳ nếu là nhiệm vụ định kỳ');
    b.chuKyHan = ck;

    if (keHoach && _rong(b.vanBanGiaoNhiemVu)) _them(loi, 'L9', 'vanBanGiaoNhiemVu', 'Nhiệm vụ kế hoạch chưa gắn văn bản giao');

    var nd = nc.nguoiDung || [], cv = String(b.chuyenVien || '').trim();
    if (cv) {
      var u = nd.filter(function (x) { return x.maNguoiDung === cv; })[0];
      if (!u) _them(loi, 'L10', 'chuyenVien', 'Không có người dùng mã ' + cv);
      else if (_rong(b.emailPhuTrach)) b.emailPhuTrach = u.email || '';
    } else if (lv) {
      var g = ganNguoiPhuTrach(lv, nd);
      if (g) { b.chuyenVien = g.maNguoiDung; b.emailPhuTrach = g.email; }
      else _them(nhac, 'N5', 'chuyenVien', 'Chưa gán được người phụ trách lĩnh vực ' + lv + ' (không có hoặc có nhiều người)');
    }

    if (keHoach && _rong(b.sanPhamDauRa)) _them(nhac, 'N1', 'sanPhamDauRa', 'Chưa có sản phẩm đầu ra');
    if (keHoach && maCT && ph.length === 0) _them(nhac, 'N2', 'coQuanPhoiHop', 'Chưa có đơn vị phối hợp');
    if (nc.laMoi && !ck && ngay && nc.homNay && ngay < nc.homNay) _them(nhac, 'N3', 'thoiHanThucHien', 'Thời hạn ' + ngay + ' đã qua');
    var kTen = _chuan(b.tenNhiemVu);
    if (kTen && (nc.tenCungVanBan || []).some(function (t) { return _chuan(t) === kTen; })) _them(nhac, 'N4', 'tenNhiemVu', 'Trùng tên với nhiệm vụ khác của cùng văn bản');
    [maCT].concat(ph).forEach(function (m) {
      if (m && dv[m] && dv[m].dangHoatDong === false) _them(nhac, 'N6', m === maCT ? 'coQuanChuTri' : 'coQuanPhoiHop', 'Đơn vị ' + dv[m].tenVietTat + ' đang ngừng hoạt động');
    });
    return { loi: loi, nhac: nhac, banGhi: b };
  }

  return { CHU_KY: CHU_KY, chuanHoaNgay: chuanHoaNgay, hanHienHanh: hanHienHanh, tachDanhSach: tachDanhSach, nhanDonVi: nhanDonVi,
    ganNguoiPhuTrach: ganNguoiPhuTrach, kiemTra: kiemTra };
})();
