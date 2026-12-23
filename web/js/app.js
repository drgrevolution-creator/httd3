// app.js — khởi động, định tuyến theo hash, thanh điều hướng theo vai trò, xử lý phiên hết hạn.
window.HTTD3 = window.HTTD3 || {};
HTTD3.app = (function () {
  var ui = HTTD3.ui, api = HTTD3.api, el = ui.el;
  var trangThai = { nguoiDung: null, vaiTro: [], soDoDanhMuc: [], cauHinh: {}, daKhoiDong: false };
  var TUYEN = {
    '#/hom-nay': { ten: 'Hôm nay', bieuTuong: '🏠', vaiTro: ['*'], ve: function (goc) { return HTTD3.homNay.ve(goc, trangThai); } },
    '#/viec-cua-toi': { ten: 'Việc của tôi', bieuTuong: '✅', vaiTro: ['QUANTRI', 'CHUYENVIEN'], ve: function (goc) { return HTTD3.viecCuaToi.ve(goc, trangThai); } },
    '#/nhiem-vu': { ten: 'Nhiệm vụ', bieuTuong: '📋', vaiTro: ['*'], ve: function (goc) { return HTTD3.nhiemVu.ve(goc, trangThai); } },
    '#/bao-cao-ky': { ten: 'Báo cáo kỳ', bieuTuong: '📝', vaiTro: ['QUANTRI', 'CHUYENVIEN', 'DONVI'], ve: function (goc) { return HTTD3.baoCaoKy.ve(goc, trangThai); } },
    '#/duyet': { ten: 'Duyệt, tổng hợp', bieuTuong: '☑️', vaiTro: ['QUANTRI', 'KIEMDUYET', 'CHUYENVIEN', 'LANHDAO'], ve: function (goc) { return HTTD3.duyet.ve(goc, trangThai); } },
    '#/can-nhac': { ten: 'Cần nhắc', tenKhac: 'Cần cung cấp', bieuTuong: '🔔', vaiTro: ['QUANTRI', 'CHUYENVIEN', 'DONVI'], ve: function (goc) { return HTTD3.canNhac.ve(goc, trangThai); } },
    '#/so-lieu-ky': { ten: 'Số liệu kỳ', bieuTuong: '🔢', vaiTro: ['*'], ve: function (goc) { return HTTD3.soLieuKy.ve(goc, trangThai); } },
    '#/theo-doi-chi-tieu': { ten: 'Theo dõi chỉ tiêu', bieuTuong: '🎯', vaiTro: ['*'], ve: function (goc) { return HTTD3.theoDoiChiTieu.ve(goc, trangThai); } },
    '#/chi-tieu': { ten: 'Bộ chỉ tiêu', bieuTuong: '📊', vaiTro: ['*'], ve: function (goc) { return HTTD3.chiTieu.ve(goc, trangThai); } },
    '#/bao-cao': { ten: 'Báo cáo', bieuTuong: '📄', vaiTro: ['*'], ve: function (goc) { return HTTD3.baoCao.ve(goc, trangThai); } },
    '#/danh-muc': { ten: 'Danh mục', bieuTuong: '📚', vaiTro: ['QUANTRI'], ve: function (goc) { return HTTD3.danhMuc ? HTTD3.danhMuc.ve(goc, trangThai) : veDangXay(goc, 'Danh mục'); } },
    '#/nhat-ky': { ten: 'Nhật ký', bieuTuong: '🧾', vaiTro: ['QUANTRI', 'KIEMDUYET'], ve: function (goc) { return HTTD3.danhMuc && HTTD3.danhMuc.veNhatKy ? HTTD3.danhMuc.veNhatKy(goc, trangThai) : veDangXay(goc, 'Nhật ký'); } },
    '#/quan-tri': { ten: 'Quản trị', tenKhac: 'Tài khoản', bieuTuong: '⚙️', vaiTro: ['*'], ve: function (goc) { return HTTD3.quanTri.ve(goc, trangThai); } },
    // Không hiện trên thanh điều hướng: mở từ màn Bộ chỉ tiêu (nút "Nhập từ file", "Ghép theo bảng") hoặc gõ đường dẫn.
    '#/nhiem-vu/nhap': { ten: 'Nhập nhiệm vụ', bieuTuong: '📥', vaiTro: ['QUANTRI', 'CHUYENVIEN'], anMenu: true, ve: function (goc) { return HTTD3.nhapNhiemVu.ve(goc, trangThai); } },
    '#/quan-tri/chuyen-doi': { ten: 'Chuyển dữ liệu', bieuTuong: '🚚', vaiTro: ['QUANTRI'], anMenu: true, ve: function (goc) { return HTTD3.chuyenDoi.ve(goc, trangThai); } },
    '#/chi-tieu/nhap': { ten: 'Nhập bộ chỉ tiêu', bieuTuong: '📥', vaiTro: ['QUANTRI'], anMenu: true, ve: function (goc) { return HTTD3.nhapChiTieu.ve(goc, trangThai); } },
    '#/chi-tieu/ghep-bang': { ten: 'Ghép theo bảng', bieuTuong: '🔗', vaiTro: ['QUANTRI'], anMenu: true, ve: function (goc) { return HTTD3.ghepBang.ve(goc, trangThai); } }
  };

  function coQuyen(t) { return t.vaiTro[0] === '*' || t.vaiTro.some(function (v) { return trangThai.vaiTro.indexOf(v) >= 0; }); }
  function laQT() { return trangThai.vaiTro.indexOf('QUANTRI') >= 0; }
  // Màn mặc định khi vào không kèm đường dẫn màn: chuyên viên vào "Việc của tôi", người khác vào "Hôm nay".
  function manMacDinh() { return trangThai.vaiTro.indexOf('CHUYENVIEN') >= 0 ? '#/viec-cua-toi' : '#/hom-nay'; }

  function veDangXay(goc, ten) { goc.innerHTML = ''; goc.appendChild(el('div', { class: 'rong' }, [el('div', { class: 'bieu-tuong', text: '🚧' }), el('p', { text: ten + ' đang được xây dựng ở tác vụ kế tiếp.' })])); }

  // Bốn mục ở thanh dưới trên điện thoại, theo vai trò chính.
  function mucUuTien() {
    var v = trangThai.vaiTro, co = function (x) { return v.indexOf(x) >= 0; };
    if (co('CHUYENVIEN')) return ['#/hom-nay', '#/viec-cua-toi', '#/nhiem-vu', '#/can-nhac'];
    if (co('QUANTRI')) return ['#/hom-nay', '#/nhiem-vu', '#/duyet', '#/can-nhac'];
    if (co('DONVI')) return ['#/hom-nay', '#/bao-cao-ky', '#/so-lieu-ky', '#/nhiem-vu'];
    if (co('KIEMDUYET')) return ['#/hom-nay', '#/duyet', '#/nhiem-vu', '#/chi-tieu'];
    return ['#/hom-nay', '#/duyet', '#/nhiem-vu', '#/theo-doi-chi-tieu'];
  }
  // Vẽ thanh điều hướng theo vai trò.
  function veDieuHuong() {
    var nav = document.getElementById('dieu-huong'); nav.innerHTML = '';
    nav.appendChild(el('div', { class: 'ten-he-thong', text: 'HTTD 3.0' }));
    // Điện thoại: bốn mục hay dùng nhất của vai trò nằm ở thanh dưới, phần còn lại trong "Thêm" (ẩn/hiện bằng CSS; máy tính hiện đủ).
    var co = Object.keys(TUYEN).filter(function (h) { return coQuyen(TUYEN[h]) && !TUYEN[h].anMenu; }), uuTien = mucUuTien().filter(function (h) { return co.indexOf(h) >= 0; });
    co.forEach(function (h) { if (uuTien.length < 4 && uuTien.indexOf(h) < 0) uuTien.push(h); });
    var chinh = uuTien.slice(0, 4), phu = co.length > 5 ? co.filter(function (h) { return chinh.indexOf(h) < 0; }) : [];
    function tenMuc(h) { var chuTri = laQT() || (h === '#/can-nhac' && trangThai.vaiTro.indexOf('CHUYENVIEN') >= 0); return TUYEN[h].tenKhac && !chuTri ? TUYEN[h].tenKhac : TUYEN[h].ten; }
    co.forEach(function (h) {
      var t = TUYEN[h], laPhu = phu.indexOf(h) >= 0;
      nav.appendChild(el('a', { href: h, class: laPhu ? 'muc-phu' : null, 'data-test': 'menu-' + h.slice(2), 'aria-current': location.hash === h ? 'page' : null }, [el('span', { class: 'bieu-tuong', 'aria-hidden': 'true', text: t.bieuTuong }), el('span', { text: tenMuc(h) })]));
    });
    if (phu.length) nav.appendChild(el('button', { type: 'button', class: 'nut-them', 'data-test': 'nut-muc-khac', 'aria-current': phu.indexOf(location.hash) >= 0 ? 'page' : null, onclick: function () {
      ui.moTamTruot('Mục khác', el('nav', { class: 'menu-them', 'data-test': 'menu-them', 'aria-label': 'Mục khác' }, phu.map(function (h) {
        return el('a', { href: h, 'data-test': 'them-' + h.slice(2), 'aria-current': location.hash === h ? 'page' : null, onclick: function () { ui.dongTamTruot(); } }, [el('span', { class: 'bieu-tuong', 'aria-hidden': 'true', text: TUYEN[h].bieuTuong }), el('span', { text: tenMuc(h) })]);
      })));
    } }, [el('span', { class: 'bieu-tuong', 'aria-hidden': 'true', text: '☰' }), el('span', { text: 'Thêm' })]));
    nav.hidden = false;
  }

  // Định tuyến theo hash.
  var _hashDangMo = '';
  function dinhTuyen() {
    var goc = document.getElementById('noi-dung');
    if (!api.layPhien()) { document.getElementById('dieu-huong').hidden = true; HTTD3.dangNhap.veManDangNhap(goc, { khiThanhCong: khoiDong }); return; }
    if (!trangThai.daKhoiDong) { khoiDong(); return; }
    var h = location.hash || manMacDinh(), t = TUYEN[h];
    if (!t || !coQuyen(t)) { location.hash = manMacDinh(); return; }
    ui.datChuaLuu(null); _hashDangMo = h;
    veDieuHuong(); ui.dongTamTruot(); ui.dongTamTruot('tam-xem');
    t.ve(goc);
    window.scrollTo(0, 0);
  }

  // Tải dữ liệu khởi động sau khi có phiên.
  function khoiDong(kqDangNhap) {
    var goc = document.getElementById('noi-dung');
    goc.innerHTML = ''; goc.appendChild(el('p', { class: 'dang-tai', text: 'Đang tải…' }));
    return api.goiApi('heThong.khoiDong', {}, { khongThuLai: true }).then(function (d) {
      trangThai.nguoiDung = d.nguoiDung; trangThai.vaiTro = (d.phien && d.phien.vaiTro) || (d.nguoiDung && d.nguoiDung.vaiTro) || []; trangThai.soDoDanhMuc = d.soDoDanhMuc || []; trangThai.cauHinh = d.cauHinh || {}; trangThai.daKhoiDong = true;
      api.luuNguoiDung(d.nguoiDung);
      var conMatKhauTam = (kqDangNhap && kqDangNhap.batBuocDoiMatKhau) || (d.phien && d.phien.batBuocDoiMatKhau);
      if (conMatKhauTam) { if (trangThai.nguoiDung) trangThai.nguoiDung.batBuocDoiMatKhau = true; ui.thongBao('Bạn đang dùng mật khẩu tạm, hãy đổi mật khẩu', 'thuong'); location.hash = '#/quan-tri'; }
      else if (!location.hash || location.hash === '#/') location.hash = manMacDinh();
      dinhTuyen();
    }).catch(function (e) {
      if (e.ma === 'PHIEN_HET_HAN' || e.ma === 'KHONG_CO_QUYEN') { api.luuPhien(''); trangThai.daKhoiDong = false; dinhTuyen(); return; }
      goc.innerHTML = ''; goc.appendChild(el('div', { class: 'rong' }, [el('div', { class: 'bieu-tuong', text: '📡' }), el('p', { text: e.message }), el('button', { type: 'button', class: 'nut nut-chinh', text: 'Thử lại', onclick: function () { khoiDong(); } })]));
    });
  }

  function dangXuat() {
    api.goiApi('xacThuc.dangXuat', {}, { khongThuLai: true }).catch(function () { /* phiên có thể đã hết */ }).then(function () {
      ui.datChuaLuu(null); api.luuPhien(''); api.luuNguoiDung(null); trangThai = { nguoiDung: null, vaiTro: [], soDoDanhMuc: [], cauHinh: {}, daKhoiDong: false };
      location.hash = ''; dinhTuyen();
    });
  }

  // Phiên hết hạn giữa chừng: mở tấm trượt đăng nhập, xong thì gửi lại yêu cầu đang chờ.
  var _hangDoiThuLai = [];
  window.addEventListener('httd3:het-han', function (ev) {
    _hangDoiThuLai.push(ev.detail);
    if (document.querySelector('[data-test="tam-truot-dang-nhap"]')) return;
    var khung = el('div');
    // Vẽ vào lớp phủ RIÊNG (#dang-nhap-lai) để biểu mẫu đang mở trong #tam-truot không bị xóa.
    function huyHet() { _hangDoiThuLai.splice(0).forEach(function (d) { d.huy(); }); }
    // Đóng tấm mà không đăng nhập: báo lỗi cho các yêu cầu đang chờ để nút của chúng mở lại.
    ui.moTamTruot('Đăng nhập lại', khung, { test: 'tam-truot-dang-nhap', khongDongKhiBamNen: true, goc: 'dang-nhap-lai', khiDong: huyHet });
    HTTD3.dangNhap.veManDangNhap(khung, { gon: true, khiThanhCong: function (kq) {
      var cu = (trangThai.nguoiDung || {}).maNguoiDung, moi = ((kq && kq.nguoiDung) || {}).maNguoiDung;
      ui.dongTamTruot('dang-nhap-lai');
      // Người khác đăng nhập: không gửi thay việc dở của người trước, vẽ lại từ đầu theo quyền của người mới.
      if (cu && moi && cu !== moi) { huyHet(); ui.datChuaLuu(null); trangThai.daKhoiDong = false; khoiDong(kq); return; }
      _hangDoiThuLai.splice(0).forEach(function (d) { d.thuLai(); });
    } });
  });

  // Đổi màn (bấm menu, nút Quay lại): còn nội dung chưa lưu thì hỏi; không đồng ý thì trả đường dẫn về màn đang mở.
  window.addEventListener('hashchange', function () {
    if (_hashDangMo && location.hash !== _hashDangMo && !ui.choRoi()) { history.replaceState(null, '', _hashDangMo); return; }
    dinhTuyen();
  });
  document.addEventListener('DOMContentLoaded', function () { document.getElementById('ung-dung').dataset.trangThai = 'san-sang'; dinhTuyen(); });

  return { trangThai: function () { return trangThai; }, dinhTuyen: dinhTuyen, khoiDong: khoiDong, dangXuat: dangXuat, TUYEN: TUYEN };
})();
