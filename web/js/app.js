// app.js — khởi động, định tuyến theo hash, thanh điều hướng theo vai trò, xử lý phiên hết hạn.
window.HTTD3 = window.HTTD3 || {};
HTTD3.app = (function () {
  var ui = HTTD3.ui, api = HTTD3.api, el = ui.el;
  var trangThai = { nguoiDung: null, vaiTro: [], soDoDanhMuc: [], cauHinh: {}, daKhoiDong: false };
  var TUYEN = {
    '#/hom-nay': { ten: 'Hôm nay', bieuTuong: '🏠', vaiTro: ['*'], ve: veHomNay },
    '#/viec-cua-toi': { ten: 'Việc của tôi', bieuTuong: '✅', vaiTro: ['QUANTRI', 'CHUYENVIEN'], ve: function (goc) { return HTTD3.viecCuaToi.ve(goc, trangThai); } },
    '#/nhiem-vu': { ten: 'Nhiệm vụ', bieuTuong: '📋', vaiTro: ['*'], ve: function (goc) { return HTTD3.nhiemVu.ve(goc, trangThai); } },
    '#/bao-cao-ky': { ten: 'Báo cáo kỳ', bieuTuong: '📝', vaiTro: ['QUANTRI', 'CHUYENVIEN', 'DONVI'], ve: function (goc) { return HTTD3.baoCaoKy.ve(goc, trangThai); } },
    '#/duyet': { ten: 'Duyệt, tổng hợp', bieuTuong: '☑️', vaiTro: ['QUANTRI', 'KIEMDUYET', 'CHUYENVIEN', 'LANHDAO'], ve: function (goc) { return HTTD3.duyet.ve(goc, trangThai); } },
    '#/can-nhac': { ten: 'Cần nhắc', tenKhac: 'Cần cung cấp', bieuTuong: '🔔', vaiTro: ['QUANTRI', 'CHUYENVIEN', 'DONVI'], ve: function (goc) { return HTTD3.canNhac.ve(goc, trangThai); } },
    '#/so-lieu-ky': { ten: 'Số liệu kỳ', bieuTuong: '🔢', vaiTro: ['*'], ve: function (goc) { return HTTD3.soLieuKy.ve(goc, trangThai); } },
    '#/theo-doi-chi-tieu': { ten: 'Theo dõi chỉ tiêu', bieuTuong: '🎯', vaiTro: ['*'], ve: function (goc) { return HTTD3.theoDoiChiTieu.ve(goc, trangThai); } },
    '#/chi-tieu': { ten: 'Bộ chỉ tiêu', bieuTuong: '📊', vaiTro: ['*'], ve: function (goc) { return HTTD3.chiTieu.ve(goc, trangThai); } },
    '#/danh-muc': { ten: 'Danh mục', bieuTuong: '📚', vaiTro: ['QUANTRI'], ve: function (goc) { return HTTD3.danhMuc ? HTTD3.danhMuc.ve(goc, trangThai) : veDangXay(goc, 'Danh mục'); } },
    '#/nhat-ky': { ten: 'Nhật ký', bieuTuong: '🧾', vaiTro: ['QUANTRI', 'KIEMDUYET'], ve: function (goc) { return HTTD3.danhMuc && HTTD3.danhMuc.veNhatKy ? HTTD3.danhMuc.veNhatKy(goc, trangThai) : veDangXay(goc, 'Nhật ký'); } },
    '#/quan-tri': { ten: 'Quản trị', tenKhac: 'Tài khoản', bieuTuong: '⚙️', vaiTro: ['*'], ve: function (goc) { return HTTD3.quanTri.ve(goc, trangThai); } },
    // Không hiện trên thanh điều hướng: mở từ màn Bộ chỉ tiêu (nút "Nhập từ file", "Ghép theo bảng") hoặc gõ đường dẫn.
    '#/nhiem-vu/nhap': { ten: 'Nhập nhiệm vụ', bieuTuong: '📥', vaiTro: ['QUANTRI', 'CHUYENVIEN'], anMenu: true, ve: function (goc) { return HTTD3.nhapNhiemVu.ve(goc, trangThai); } },
    '#/chi-tieu/nhap': { ten: 'Nhập bộ chỉ tiêu', bieuTuong: '📥', vaiTro: ['QUANTRI'], anMenu: true, ve: function (goc) { return HTTD3.nhapChiTieu.ve(goc, trangThai); } },
    '#/chi-tieu/ghep-bang': { ten: 'Ghép theo bảng', bieuTuong: '🔗', vaiTro: ['QUANTRI'], anMenu: true, ve: function (goc) { return HTTD3.ghepBang.ve(goc, trangThai); } }
  };

  function coQuyen(t) { return t.vaiTro[0] === '*' || t.vaiTro.some(function (v) { return trangThai.vaiTro.indexOf(v) >= 0; }); }
  function laQT() { return trangThai.vaiTro.indexOf('QUANTRI') >= 0; }
  // Màn mặc định khi vào không kèm đường dẫn màn: chuyên viên vào "Việc của tôi", người khác vào "Hôm nay".
  function manMacDinh() { return trangThai.vaiTro.indexOf('CHUYENVIEN') >= 0 ? '#/viec-cua-toi' : '#/hom-nay'; }

  function veDangXay(goc, ten) { goc.innerHTML = ''; goc.appendChild(el('div', { class: 'rong' }, [el('div', { class: 'bieu-tuong', text: '🚧' }), el('p', { text: ten + ' đang được xây dựng ở tác vụ kế tiếp.' })])); }

  // Màn Hôm nay (giai đoạn 1): lời chào và bốn ô số từ sức khỏe hệ thống.
  function veHomNay(goc) {
    goc.innerHTML = '';
    var nd = trangThai.nguoiDung || {};
    goc.appendChild(el('div', { class: 'dau-muc', 'data-test': 'man-hom-nay' }, [el('h1', { text: 'Hôm nay' }), el('span', { class: 'phu', text: new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }) })]));
    goc.appendChild(el('p', { text: 'Xin chào ' + (nd.hoTen || '') + '. Giai đoạn 1 đang chạy: danh mục, người dùng, nhật ký, sao lưu.' }));
    var luoi = el('div', { class: 'luoi-o-so' }, [ui.oSo('Quá hạn', '–', null, 'o-qua-han'), ui.oSo('Đến hạn 3 ngày', '–', null, 'o-den-han'), ui.oSo('Chờ xác nhận', '–', null, 'o-cho-xac-nhan'), ui.oSo('Cần nhắc', '–', null, 'o-can-nhac')]);
    goc.appendChild(luoi);
    var the = el('section', { class: 'the', 'data-test': 'the-suc-khoe' }, [el('h2', { text: 'Hệ thống' }), el('p', { class: 'dang-tai', text: 'Đang kiểm tra…' })]);
    goc.appendChild(the);
    api.goiApi('heThong.sucKhoe').then(function (sk) {
      the.innerHTML = ''; the.appendChild(el('h2', { text: 'Hệ thống' }));
      the.appendChild(el('p', {}, ['Phiên bản ' + sk.phienBan + ' · giờ máy chủ ' + String(sk.gio).replace('T', ' ').slice(0, 16)]));
      the.appendChild(el('p', {}, ['Sao lưu gần nhất: ', sk.saoLuuCuoi ? ui.nhanTrangThai(String(sk.saoLuuCuoi.thoiGian).slice(0, 16).replace('T', ' ') + ' · ' + sk.saoLuuCuoi.ketQua, sk.saoLuuCuoi.ketQua === 'OK' ? 'xanh' : 'do') : ui.nhanTrangThai('chưa có', 'vang')]));
      the.appendChild(el('p', {}, ['Toàn vẹn gần nhất: ', sk.toanVenCuoi ? ui.nhanTrangThai(String(sk.toanVenCuoi.thoiGian).slice(0, 16).replace('T', ' ') + ' · ' + sk.toanVenCuoi.ketQua + ' (' + sk.toanVenCuoi.giaTriHienTai + ' lệch)', sk.toanVenCuoi.ketQua === 'DAT' ? 'xanh' : 'do') : ui.nhanTrangThai('chưa có', 'vang')]));
      if (sk.thieu && sk.thieu.length) the.appendChild(el('p', { class: 'loi', text: 'Thiếu thiết lập: ' + sk.thieu.join(', ') }));
    }).catch(function (e) { the.querySelector('.dang-tai').textContent = 'Không đọc được sức khỏe hệ thống: ' + e.message; });
  }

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
  function dinhTuyen() {
    var goc = document.getElementById('noi-dung');
    if (!api.layPhien()) { document.getElementById('dieu-huong').hidden = true; HTTD3.dangNhap.veManDangNhap(goc, { khiThanhCong: khoiDong }); return; }
    if (!trangThai.daKhoiDong) { khoiDong(); return; }
    var h = location.hash || manMacDinh(), t = TUYEN[h];
    if (!t || !coQuyen(t)) { location.hash = manMacDinh(); return; }
    veDieuHuong(); ui.dongTamTruot();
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
      api.luuPhien(''); api.luuNguoiDung(null); trangThai = { nguoiDung: null, vaiTro: [], soDoDanhMuc: [], cauHinh: {}, daKhoiDong: false };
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
    ui.moTamTruot('Đăng nhập lại', khung, { test: 'tam-truot-dang-nhap', khongDongKhiBamNen: true, goc: 'dang-nhap-lai' });
    HTTD3.dangNhap.veManDangNhap(khung, { gon: true, khiThanhCong: function () {
      ui.dongTamTruot('dang-nhap-lai');
      var ds = _hangDoiThuLai.splice(0); ds.forEach(function (d) { d.thuLai(); });
    } });
  });

  window.addEventListener('hashchange', dinhTuyen);
  document.addEventListener('DOMContentLoaded', function () { document.getElementById('ung-dung').dataset.trangThai = 'san-sang'; dinhTuyen(); });

  return { trangThai: function () { return trangThai; }, dinhTuyen: dinhTuyen, khoiDong: khoiDong, dangXuat: dangXuat, TUYEN: TUYEN };
})();
