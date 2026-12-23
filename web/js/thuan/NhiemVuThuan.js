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
  // Giá trị chọn: khớp danh sách không phân biệt hoa thường, trả đúng cách viết trong danh sách; không có thì null.
  function _chonTrong(v, ds) { var k = _chuan(v); for (var i = 0; i < ds.length; i++) if (_chuan(ds[i]) === k) return ds[i]; return null; }

  // Kiểm tra một nhiệm vụ. nc = {donVi, linhVuc, nguoiDung, chuongTrinh, homNay, laMoi, gioiHanLinhVuc, tenCungVanBan,
  //   sttCungVanBan (số thứ tự của các nhiệm vụ KHÁC cùng văn bản), tuyChon ({mucDoUuTien: [...]} lấy từ sơ đồ)}.
  // Trả {loi, nhac, banGhi}; banGhi đã chuẩn hóa (mã đơn vị, coQuanPhoiHop là mảng mã, ngày ISO, người phụ trách).
  function kiemTra(nv, nc) {
    nc = nc || {};
    var loi = [], nhac = [], b = {}, keHoach = nv.nguon !== 'THUONG_XUYEN';
    Object.keys(nv || {}).forEach(function (k) { b[k] = nv[k]; });
    if (_rong(b.tenNhiemVu)) _them(loi, 'L1', 'tenNhiemVu', 'Thiếu tên nhiệm vụ');
    else b.tenNhiemVu = String(b.tenNhiemVu).trim();

    var lv = null, klv = _chuan(b.linhVucThucHien);
    // Nhận mã trước, rồi tên đầy đủ, tên ngắn (CĐS…) — hợp đồng Cổng Claude cho ghi "mã hoặc tên".
    (nc.linhVuc || []).forEach(function (x) { if (klv && _chuan(x.maLinhVuc) === klv) lv = x.maLinhVuc; });
    if (!lv) (nc.linhVuc || []).forEach(function (x) { if (!lv && klv && (_chuan(x.tenLinhVuc) === klv || _chuan(x.tenNgan) === klv)) lv = x.maLinhVuc; });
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
    var kst = _khoaStt(b.sttTrongVanBan);
    if (kst && (nc.sttCungVanBan || []).some(function (x) { return _khoaStt(x) === kst; })) {
      _them(loi, 'L8', 'sttTrongVanBan', 'Số thứ tự "' + String(b.sttTrongVanBan).trim() + '" đã dùng cho nhiệm vụ khác của cùng văn bản');
    }
    var tc = nc.tuyChon || {};
    if (!_rong(b.mucDoUuTien) && Array.isArray(tc.mucDoUuTien)) {
      var md = _chonTrong(b.mucDoUuTien, tc.mucDoUuTien);
      if (md === null) _them(loi, 'L7', 'mucDoUuTien', 'Mức độ ưu tiên "' + b.mucDoUuTien + '" không hợp lệ (' + tc.mucDoUuTien.join(', ') + ')');
      else b.mucDoUuTien = md;
    }

    var nd = nc.nguoiDung || [], cv = String(b.chuyenVien || '').trim();
    if (cv) {
      var u = nd.filter(function (x) { return x.maNguoiDung === cv; })[0];
      if (!u) _them(loi, 'L10', 'chuyenVien', 'Không có người dùng mã ' + cv);
      else b.emailPhuTrach = u.email || '';   // email luôn theo người phụ trách hiện tại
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

  // ---------- File nhập (sheet VanBan, NhiemVu) ----------
  var COT_VAN_BAN = ['soKyHieu', 'ngayBanHanh', 'capBanHanh', 'coQuanBanHanh', 'trichYeu', 'loaiVanBan', 'phamViGiaiDoan', 'linkFile', 'maChuongTrinh'];
  var COT_NHIEM_VU = ['sttTrongVanBan', 'tenNhiemVu', 'linhVucThucHien', 'coQuanChuTri', 'coQuanPhoiHop', 'sanPhamDauRa', 'thoiHanGoc', 'thoiHanThucHien',
    'chuKyHan', 'mucDoUuTien', 'noiDung', 'chuyenVien', 'maNhiemVu', 'ghiChuClaude'];
  var TEN_COT = {
    soKyHieu: 'Số ký hiệu', ngayBanHanh: 'Ngày ban hành (dd/mm/yyyy)', capBanHanh: 'Cấp ban hành', coQuanBanHanh: 'Cơ quan ban hành', trichYeu: 'Trích yếu',
    loaiVanBan: 'Loại văn bản', phamViGiaiDoan: 'Phạm vi / giai đoạn', linkFile: 'Link file', maChuongTrinh: 'Mã chương trình công tác (KH09, KH92…)',
    sttTrongVanBan: 'STT trong phụ lục', tenNhiemVu: 'Tên nhiệm vụ', linhVucThucHien: 'Lĩnh vực (mã)', coQuanChuTri: 'Đơn vị chủ trì (một đơn vị)',
    coQuanPhoiHop: 'Đơn vị phối hợp (ngăn bằng dấu phẩy)', sanPhamDauRa: 'Sản phẩm đầu ra', thoiHanGoc: 'Thời hạn ghi trong văn bản',
    thoiHanThucHien: 'Thời hạn (ngày) / ngày kết thúc theo dõi', chuKyHan: 'Chu kỳ hạn (Tháng, Quý, 6 tháng, Năm)', mucDoUuTien: 'Mức độ ưu tiên',
    noiDung: 'Nội dung', chuyenVien: 'Người phụ trách (mã)', maNhiemVu: 'Mã nhiệm vụ (để trống khi thêm mới)', ghiChuClaude: 'Ghi chú của Claude (chỉ để đọc)'
  };
  // Cột file dùng để sửa nhiệm vụ đã có; ô trống của các cột dưới đây giữ giá trị đang có.
  var COT_SUA = COT_NHIEM_VU.filter(function (k) { return k !== 'maNhiemVu' && k !== 'ghiChuClaude'; });
  var GIU_KHI_TRONG = { chuyenVien: 1, mucDoUuTien: 1 };

  function _khoaSo(s) { return String(s || '').replace(/\s+/g, '').toLowerCase(); }
  function _khoaStt(s) { return String(s === undefined || s === null ? '' : s).trim().toLowerCase(); }

  // Văn bản đã có: cùng số ký hiệu (bỏ khoảng trắng, chữ thường) và cùng năm ban hành.
  function timVanBan(vb, dsVanBan) {
    var ngay = chuanHoaNgay(vb && vb.ngayBanHanh), k = _khoaSo(vb && vb.soKyHieu);
    if (!ngay || !k) return null;
    var hop = (dsVanBan || []).filter(function (x) { return _khoaSo(x.soKyHieu) === k && String(chuanHoaNgay(x.ngayBanHanh) || '').slice(0, 4) === ngay.slice(0, 4); });
    return hop.length ? hop[0].maVanBan : null;
  }

  function _gtSoSanh(v) { return Array.isArray(v) ? v.join(',') : (v === undefined || v === null ? '' : String(v).trim()); }

  // Kế hoạch nhập một file. nc = như kiemTra + {dsVanBan, dsNhiemVu}. Lỗi/nhắc mang dong (1 = dòng dữ liệu đầu; 0 = sheet VanBan).
  // Kiểm tra văn bản giao (sheet VanBan của file nhập, hoặc văn bản nguồn của phiếu hộp chờ). Dùng chung cho hai đường.
  // nc như keHoachNhap + loaiMacDinh (mặc định 'Kế hoạch'), tienToVanBan (mặc định 'Sheet VanBan: ').
  // Trả {loi (dong 0), banGhi (đã chuẩn hóa, không có maChuongTrinh), maChuongTrinh, maVanBan (văn bản cũ cùng số + năm, hoặc null), thayDoi}.
  function kiemTraVanBan(vanBan, nc) {
    nc = nc || {};
    var loi = [], vb = {}, tt = nc.tienToVanBan || 'Sheet VanBan: ';
    COT_VAN_BAN.forEach(function (k) { if (k !== 'maChuongTrinh') vb[k] = _rong(vanBan && vanBan[k]) ? '' : String(vanBan[k]).trim(); });
    var ngayVb = chuanHoaNgay(vb.ngayBanHanh);
    if (!vb.soKyHieu) loi.push({ dong: 0, ma: 'L9', khoa: 'soKyHieu', thongBao: tt + 'thiếu số ký hiệu' });
    if (!ngayVb) loi.push({ dong: 0, ma: 'L9', khoa: 'ngayBanHanh', thongBao: tt + 'thiếu hoặc sai ngày ban hành' });
    else vb.ngayBanHanh = ngayVb;
    if (!vb.trichYeu) loi.push({ dong: 0, ma: 'L9', khoa: 'trichYeu', thongBao: tt + 'thiếu trích yếu' });
    if (!vb.loaiVanBan) vb.loaiVanBan = nc.loaiMacDinh || 'Kế hoạch';
    // Liên kết: chỉ nhận http/https; ghi thiếu "https://" (drive.google.com/…) thì tự thêm.
    if (vb.linkFile && !/^https?:\/\//i.test(vb.linkFile)) {
      if (/^[\w-]+(\.[\w-]+)+([\/?#]|$)/.test(vb.linkFile)) vb.linkFile = 'https://' + vb.linkFile;
      else loi.push({ dong: 0, ma: 'L9', khoa: 'linkFile', thongBao: tt + 'link file phải bắt đầu bằng http:// hoặc https://' });
    }
    var tc = nc.tuyChon || {};
    ['capBanHanh', 'loaiVanBan'].forEach(function (k) {
      if (!vb[k] || !Array.isArray(tc[k])) return;
      var v = _chonTrong(vb[k], tc[k]);
      if (v === null) loi.push({ dong: 0, ma: 'L9', khoa: k, thongBao: tt + TEN_COT[k] + ' "' + vb[k] + '" không thuộc danh sách (' + tc[k].join(', ') + ')' });
      else vb[k] = v;
    });
    var maCtr = _rong(vanBan && vanBan.maChuongTrinh) ? '' : String(vanBan.maChuongTrinh).trim();
    if (maCtr && !(nc.chuongTrinh || []).some(function (c) { return c.maChuongTrinh === maCtr; })) {
      loi.push({ dong: 0, ma: 'L9', khoa: 'maChuongTrinh', thongBao: tt + 'không có chương trình công tác "' + maCtr + '"' });
    }
    var maVb = timVanBan(vb, nc.dsVanBan), thayDoiVb = {};
    if (maVb) {
      var vbCu = (nc.dsVanBan || []).filter(function (x) { return x.maVanBan === maVb; })[0];
      Object.keys(vb).forEach(function (k) { if (vb[k] !== '' && _gtSoSanh(vb[k]) !== _gtSoSanh(vbCu[k])) thayDoiVb[k] = vb[k]; });
    }
    return { loi: loi, banGhi: vb, maChuongTrinh: maCtr, maVanBan: maVb, thayDoi: thayDoiVb };
  }

  function keHoachNhap(vanBan, dong, nc) {
    nc = nc || {};
    var kv = kiemTraVanBan(vanBan, nc), loi = kv.loi.slice(), nhac = [], vb = kv.banGhi, maCtr = kv.maChuongTrinh, maVb = kv.maVanBan, thayDoiVb = kv.thayDoi;
    var cuaVb = maVb ? (nc.dsNhiemVu || []).filter(function (n) { return n.vanBanGiaoNhiemVu === maVb; }) : [];
    var theoStt = {}; cuaVb.forEach(function (n) { theoStt[_khoaStt(n.sttTrongVanBan)] = n; });
    var theoMa = {}; (nc.dsNhiemVu || []).forEach(function (n) { theoMa[n.maNhiemVu] = n; });

    var them = [], sua = [], giuNguyen = 0, ganNguoi = [], daKhop = {}, daStt = {}, dsDong = [];
    (dong || []).forEach(function (d0, i) {
      d0 = d0 || {};
      var so = i + 1, r = { nguon: 'KE_HOACH' }, cu = null;
      // Cột có trong file (kể cả ô trống) khác với cột không có trong file: cột vắng giữ nguyên giá trị đang có.
      var coCot = function (k) { return Object.prototype.hasOwnProperty.call(d0, k) && d0[k] !== undefined && d0[k] !== null; };
      var ma = _rong(d0.maNhiemVu) ? '' : String(d0.maNhiemVu).trim(), ks = _khoaStt(d0.sttTrongVanBan);
      if (!ks) loi.push({ dong: so, ma: 'L8', khoa: 'sttTrongVanBan', thongBao: 'Thiếu số thứ tự trong phụ lục' });
      else if (daStt[ks]) loi.push({ dong: so, ma: 'L8', khoa: 'sttTrongVanBan', thongBao: 'Số thứ tự "' + String(d0.sttTrongVanBan).trim() + '" trùng với dòng ' + daStt[ks] });
      else daStt[ks] = so;
      if (ma) {
        cu = theoMa[ma] || null;
        if (!cu) loi.push({ dong: so, ma: 'L11', khoa: 'maNhiemVu', thongBao: 'Không có nhiệm vụ mã ' + ma });
        else if (!maVb || cu.vanBanGiaoNhiemVu !== maVb) {
          loi.push({ dong: so, ma: 'L11', khoa: 'maNhiemVu', thongBao: 'Nhiệm vụ ' + ma + ' thuộc văn bản khác (' + (cu.vanBanGiaoNhiemVu || 'không có văn bản giao') + '); bỏ mã hoặc nhập bằng file của văn bản đó' });
          cu = null;
        }
      } else if (ks && theoStt[ks]) cu = theoStt[ks];
      if (cu) {
        if (daKhop[cu.maNhiemVu]) loi.push({ dong: so, ma: 'L11', khoa: 'maNhiemVu', thongBao: 'Dòng này và dòng ' + daKhop[cu.maNhiemVu] + ' cùng khớp nhiệm vụ ' + cu.maNhiemVu + '; mỗi nhiệm vụ chỉ một dòng' });
        else daKhop[cu.maNhiemVu] = so;
        if (Array.isArray(nc.gioiHanLinhVuc) && nc.gioiHanLinhVuc.indexOf(cu.linhVucThucHien) < 0) {
          loi.push({ dong: so, ma: 'L12', khoa: 'linhVucThucHien', thongBao: 'Nhiệm vụ ' + cu.maNhiemVu + ' đang thuộc lĩnh vực ' + (cu.linhVucThucHien || '(trống)') + ', ngoài lĩnh vực bạn phụ trách' });
        }
      }
      COT_SUA.forEach(function (k) { r[k] = coCot(k) ? d0[k] : (cu && cu[k] !== undefined && cu[k] !== null ? cu[k] : ''); });
      dsDong.push({ so: so, ks: ks, ma: cu ? cu.maNhiemVu : '' });
      var tuDongNguoi = _rong(r.chuyenVien);
      if (cu && tuDongNguoi && !_rong(cu.chuyenVien)) { r.chuyenVien = cu.chuyenVien; r.emailPhuTrach = cu.emailPhuTrach || ''; tuDongNguoi = false; }
      r.vanBanGiaoNhiemVu = maVb || '(mới)';
      var khac = (dong || []).filter(function (x, j) { return j !== i; }).map(function (x) { return x && x.tenNhiemVu; });
      var nc1 = {}; Object.keys(nc).forEach(function (k) { nc1[k] = nc[k]; });
      nc1.laMoi = !cu; nc1.tenCungVanBan = i > 0 ? khac.slice(0, i) : [];
      var kt = kiemTra(r, nc1);
      kt.loi.forEach(function (l) { loi.push({ dong: so, ma: l.ma, khoa: l.khoa, thongBao: l.thongBao }); });
      kt.nhac.forEach(function (l) { nhac.push({ dong: so, ma: l.ma, khoa: l.khoa, thongBao: l.thongBao }); });
      var b = kt.banGhi;
      if (maCtr) b.chuongTrinhLienQuan = maCtr;
      if (tuDongNguoi && !_rong(b.chuyenVien)) ganNguoi.push({ dong: so, maNguoiDung: b.chuyenVien });
      if (cu) {
        var td = {};
        COT_SUA.forEach(function (k) {
          if (!coCot(k) && !(k === 'chuyenVien' && _rong(cu.chuyenVien))) return;   // cột vắng: giữ nguyên (trừ gán người còn trống)
          if (GIU_KHI_TRONG[k] && _rong(d0[k]) && !_rong(cu[k])) return;            // ô trống: giữ người phụ trách / mức độ đang có
          if (_gtSoSanh(b[k]) !== _gtSoSanh(cu[k])) td[k] = b[k];
        });
        if (maCtr && _gtSoSanh(b.chuongTrinhLienQuan) !== _gtSoSanh(cu.chuongTrinhLienQuan)) td.chuongTrinhLienQuan = b.chuongTrinhLienQuan;
        if (td.chuyenVien !== undefined) td.emailPhuTrach = b.emailPhuTrach || '';   // đổi người thì đổi email theo
        if (Object.keys(td).length) sua.push({ ma: cu.maNhiemVu, dong: so, thayDoi: td }); else giuNguyen++;
      } else {
        var moi = {};
        COT_SUA.forEach(function (k) { moi[k] = b[k]; });
        moi.emailPhuTrach = b.emailPhuTrach || '';
        if (_rong(moi.mucDoUuTien)) moi.mucDoUuTien = 'Thường';
        moi.nguon = 'KE_HOACH'; moi.nhapTu = 'excel'; moi.trangThai = 'CHUA_TRIEN_KHAI'; moi.trangThaiXacNhan = 'da_xac_nhan';
        moi.vanBanGiaoNhiemVu = maVb || '';
        if (maCtr) moi.chuongTrinhLienQuan = maCtr;
        moi.__dong = so;
        them.push(moi);
      }
    });
    // Số thứ tự của dòng khớp theo mã không được trùng nhiệm vụ khác của văn bản mà file không nhắc tới (đổi chỗ trong file thì được).
    var sttConLai = {};
    cuaVb.forEach(function (n) { if (!daKhop[n.maNhiemVu]) sttConLai[_khoaStt(n.sttTrongVanBan)] = n.maNhiemVu; });
    dsDong.forEach(function (x) {
      if (x.ks && sttConLai[x.ks] && sttConLai[x.ks] !== x.ma) {
        loi.push({ dong: x.so, ma: 'L8', khoa: 'sttTrongVanBan', thongBao: 'Số thứ tự đang là của nhiệm vụ ' + sttConLai[x.ks] + ' (không có trong file); đổi số khác hoặc đưa nhiệm vụ đó vào file' });
      }
    });
    var vangMat = cuaVb.filter(function (n) { return !daKhop[n.maNhiemVu]; }).map(function (n) { return n.maNhiemVu; });
    if (vangMat.length) nhac.push({ dong: 0, ma: 'N7', khoa: 'maNhiemVu', thongBao: vangMat.length + ' nhiệm vụ của văn bản này có trong hệ thống nhưng không có trong file (không xóa, không đổi): ' + vangMat.join(', ') });
    return { vanBan: { moi: !maVb, maVanBan: maVb, banGhi: vb, thayDoi: thayDoiVb }, them: them, sua: sua, giuNguyen: giuNguyen, loi: loi, nhac: nhac, vangMat: vangMat, ganNguoi: ganNguoi };
  }

  function _congNgay(iso, n) { var t = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) + n * 864e5); return t.getUTCFullYear() + '-' + _dem(t.getUTCMonth() + 1) + '-' + _dem(t.getUTCDate()); }

  // Việc của tôi: nhiệm vụ mình phụ trách (mã người dùng hoặc email), chưa kết thúc, không ngừng theo dõi; sắp theo hạn hiện hành.
  // daBaoCaoKy: mã các nhiệm vụ định kỳ mà chủ trì đã báo cáo kỳ này (nhiemVu.doc trả) — không tính là đến hạn, xếp cuối.
  function viecCuaToi(dsNhiemVu, toi, homNay, dsTrangThai, daBaoCaoKy) {
    var ketThuc = {}, daBC = {}; (daBaoCaoKy || []).forEach(function (m) { daBC[m] = 1; });
    (dsTrangThai && dsTrangThai.length ? dsTrangThai : [{ maTrangThai: 'HOAN_THANH', yNghiaQuanLy: 'Kết thúc' }, { maTrangThai: 'HUY', yNghiaQuanLy: 'Kết thúc' }])
      .forEach(function (t) { if (t.yNghiaQuanLy === 'Kết thúc') ketThuc[t.maTrangThai] = 1; });
    var email = _chuan(toi && toi.email), het3 = _congNgay(homNay, 3);
    var ds = (dsNhiemVu || []).filter(function (n) {
      var cuaToi = (toi && toi.maNguoiDung && n.chuyenVien === toi.maNguoiDung) || (email && _chuan(n.emailPhuTrach) === email);
      return cuaToi && !ketThuc[n.trangThai] && !(n.ngungTheoDoi === true || String(n.ngungTheoDoi).toUpperCase() === 'TRUE');
    }).map(function (n) {
      var h = hanHienHanh(n, homNay), o = {};
      Object.keys(n).forEach(function (k) { o[k] = n[k]; });
      o._han = h.han; o._nhanKy = h.nhanKy; o._dinhKy = h.dinhKy;
      o._quaHan = !h.dinhKy && !!h.han && h.han < homNay;
      o._daBaoCaoKy = h.dinhKy && !!daBC[n.maNhiemVu];
      o._denHan = !o._daBaoCaoKy && !!h.han && h.han >= homNay && h.han <= het3;
      o._choXacNhan = n.trangThaiXacNhan === 'cho_xac_nhan';
      return o;
    });
    ds.sort(function (a, b) { if (a._daBaoCaoKy !== b._daBaoCaoKy) return a._daBaoCaoKy ? 1 : -1; return (a._han || '9999') < (b._han || '9999') ? -1 : (a._han || '9999') > (b._han || '9999') ? 1 : 0; });
    return { ds: ds, quaHan: ds.filter(function (x) { return x._quaHan; }).length, denHan3: ds.filter(function (x) { return x._denHan; }).length,
      choXacNhan: ds.filter(function (x) { return x._choXacNhan; }).length };
  }

  return { CHU_KY: CHU_KY, chuanHoaNgay: chuanHoaNgay, hanHienHanh: hanHienHanh, tachDanhSach: tachDanhSach, nhanDonVi: nhanDonVi,
    ganNguoiPhuTrach: ganNguoiPhuTrach, kiemTra: kiemTra, COT_VAN_BAN: COT_VAN_BAN, COT_NHIEM_VU: COT_NHIEM_VU, TEN_COT: TEN_COT,
    timVanBan: timVanBan, kiemTraVanBan: kiemTraVanBan, keHoachNhap: keHoachNhap, viecCuaToi: viecCuaToi };
})();
