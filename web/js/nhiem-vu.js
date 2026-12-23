// nhiem-vu.js — màn Nhiệm vụ (giai đoạn 2a): danh sách có lọc, tấm chi tiết, biểu mẫu nhiệm vụ kế hoạch / việc phát sinh,
// cập nhật tiến độ, kết thúc, mở lại. Kiểm tra dữ liệu chạy NGAY trên trình duyệt bằng cùng lớp thuần với máy chủ
// (window.NhiemVuThuan — bản chép nguyên văn của gas/thuan/NhiemVuThuan.gs), máy chủ kiểm tra lại khi lưu.
window.HTTD3 = window.HTTD3 || {};
HTTD3.nhiemVu = (function () {
  var ui = HTTD3.ui, api = HTTD3.api, el = ui.el;
  var LOAI_NGUON = [['van_ban', 'Văn bản'], ['chi_dao', 'Chỉ đạo'], ['hop', 'Họp'], ['tu_phat_sinh', 'Tự phát sinh']];
  var KIEU_KET_THUC = [['HOAN_THANH', 'Hoàn thành'], ['HUY', 'Hủy'], ['NGUNG', 'Ngừng theo dõi']];
  var _d = null, _goc = null, _moSau = null;
  var _loc = { keHoach: '', linhVuc: '', donVi: '', nguoi: '', han: '', xacNhan: '', tim: '' };

  function NV() { return window.NhiemVuThuan; }
  function rong(v) { return v === undefined || v === null || String(v).trim() === '' || (Array.isArray(v) && !v.length); }
  function boDau(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
  // Hôm nay theo giờ Việt Nam (UTC+7), dạng YYYY-MM-DD — cùng quy ước với máy chủ.
  function homNay() { return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); }
  function congNgay(iso, n) { return new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function ngayVN(iso) { iso = String(iso || ''); return /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : iso; }
  function mang(v) { return NV().tachDanhSach(v); }
  function laBat(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
  function cat(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  // ----- Tra cứu danh mục -----
  function dm() { return (_d && _d.danhMuc) || {}; }
  function timTrong(ds, khoa, ma) { return (ds || []).find(function (x) { return x[khoa] === ma; }) || null; }
  function tenDV(ma) { var d = timTrong(dm().donVi, 'maDonVi', ma); return d ? (d.tenVietTat || d.maDonVi) : ma; }
  // Tên điền vào ô đơn vị khi sửa: viết tắt nếu không trùng đơn vị khác, ngược lại dùng mã (để nhận lại đúng đơn vị).
  function tenDeNhap(ma) {
    var d = timTrong(dm().donVi, 'maDonVi', ma); if (!d || !d.tenVietTat) return ma;
    var trung = (dm().donVi || []).filter(function (x) { return boDau(x.tenVietTat) === boDau(d.tenVietTat) || boDau(x.tenDayDu) === boDau(d.tenVietTat); }).length;
    return trung > 1 ? ma : d.tenVietTat;
  }
  function tenLV(ma) { var l = timTrong(dm().linhVuc, 'maLinhVuc', ma); return l ? (l.tenLinhVuc || l.tenNgan || ma) : ma; }
  function tenNguoi(ma) { var u = timTrong(dm().nguoiPhuTrach, 'maNguoiDung', ma); return u ? (u.hoTen || ma) : (ma || ''); }
  function trangThaiCua(ma) { return timTrong(dm().trangThai, 'maTrangThai', ma); }
  function vanBan(ma) { return timTrong(dm().vanBan, 'maVanBan', ma); }
  function tenVB(vb) { return vb ? vb.soKyHieu + (vb.trichYeu ? ' — ' + cat(vb.trichYeu, 60) : '') : ''; }
  function timNV(ma) { return (_d.nhiemVu || []).find(function (n) { return n.maNhiemVu === ma; }) || null; }

  // ----- Quyền (cùng quy tắc với máy chủ: QUANTRI mọi lĩnh vực; CHUYENVIEN chỉ lĩnh vực phụ trách) -----
  function vaiTro() { return (_d && _d.toi && _d.toi.vaiTro) || []; }
  function laQT() { return vaiTro().indexOf('QUANTRI') >= 0; }
  function duocGiao() { return laQT() || vaiTro().indexOf('CHUYENVIEN') >= 0; }
  function gioiHan() { return laQT() ? null : ((_d.toi && _d.toi.gioiHanLinhVuc) || []); }
  function coTheSua(n) { if (laQT()) return true; var gh = gioiHan(); return vaiTro().indexOf('CHUYENVIEN') >= 0 && gh.indexOf(n.linhVucThucHien) >= 0; }

  // ----- Hạn, trạng thái -----
  function han(n) { return NV().hanHienHanh(n, homNay()); }
  function daKetThuc(n) { var t = trangThaiCua(n.trangThai); return laBat(n.ngungTheoDoi) || !!(t && t.yNghiaQuanLy === 'Kết thúc'); }
  function quaHan(n, h) { return !daKetThuc(n) && !h.dinhKy && !!h.han && h.han < homNay(); }
  function choXacNhan(n) { return n.trangThaiXacNhan === 'cho_xac_nhan'; }
  function nhanTT(n) {
    if (choXacNhan(n)) { var nh = ui.nhanTrangThai('Chờ xác nhận', 'tim'); nh.setAttribute('data-test', 'nhan-cho-xac-nhan'); return nh; }
    var t = trangThaiCua(n.trangThai), ten = t ? t.tenTrangThai : (n.trangThai || 'Chưa có trạng thái');
    if (laBat(n.ngungTheoDoi)) return ui.nhanTrangThai(ten + ' · ngừng theo dõi');
    var h = han(n), mau = null;
    if (n.trangThai === 'HOAN_THANH') mau = 'xanh';
    else if (t && t.yNghiaQuanLy === 'Kết thúc') mau = null;
    else if (quaHan(n, h)) mau = 'do';
    else if ((t && t.yNghiaQuanLy === 'Cảnh báo') || (h.han && h.han <= congNgay(homNay(), 3))) mau = 'vang';
    return ui.nhanTrangThai(ten, mau);
  }
  function chuHan(n, h) {
    if (h.hetTheoDoi) return 'Hết kỳ theo dõi';
    if (!h.han) return h.dinhKy ? (h.nhanKy || 'Định kỳ') : 'Không hạn';
    return ngayVN(h.han) + (h.nhanKy ? ' · ' + h.nhanKy : '');
  }

  // ----- Lọc, sắp xếp -----
  // Nhóm "Kế hoạch" (thiết kế 5.4): theo chương trình công tác nếu có (gom các văn bản cùng chương trình, cả dữ liệu chuyển
  // từ HTTD 2.0), không có thì theo văn bản giao; việc phát sinh là một nhóm riêng.
  function khoaKeHoach(n) {
    if (n.nguon === 'THUONG_XUYEN') return '__PS';
    if (!rong(n.chuongTrinhLienQuan)) return 'CT:' + n.chuongTrinhLienQuan;
    return rong(n.vanBanGiaoNhiemVu) ? '' : 'VB:' + n.vanBanGiaoNhiemVu;
  }
  function tenKeHoach(k) {
    if (k === '__PS') return 'Việc phát sinh';
    var ma = k.slice(3);
    if (k.indexOf('CT:') === 0) { var ct = timTrong(dm().chuongTrinh, 'maChuongTrinh', ma); return cat(ma + (ct && ct.tenChuongTrinh ? ' — ' + ct.tenChuongTrinh : ''), 48); }
    var vb = vanBan(ma); return vb ? cat(vb.soKyHieu + (vb.trichYeu ? ' — ' + vb.trichYeu : ''), 48) : ma;
  }
  function khop(n) {
    if (_loc.keHoach && khoaKeHoach(n) !== _loc.keHoach) return false;
    if (_loc.linhVuc && n.linhVucThucHien !== _loc.linhVuc) return false;
    if (_loc.xacNhan === 'cho' && !choXacNhan(n)) return false;
    if (_loc.donVi && n.coQuanChuTri !== _loc.donVi && mang(n.coQuanPhoiHop).indexOf(_loc.donVi) < 0) return false;
    if (_loc.nguoi === '__CHUA') { if (!rong(n.chuyenVien)) return false; }
    else if (_loc.nguoi && n.chuyenVien !== _loc.nguoi) return false;
    if (_loc.han) {
      var h = han(n), hn = homNay();
      if (daKetThuc(n)) return false;
      if (_loc.han === 'qua-han' && !quaHan(n, h)) return false;
      if (_loc.han.indexOf('den-han-') === 0 && !(h.han && h.han >= hn && h.han <= congNgay(hn, Number(_loc.han.slice(8))))) return false;
    }
    if (_loc.tim) { var t = boDau(_loc.tim).trim(); if (boDau(n.tenNhiemVu).indexOf(t) < 0 && boDau(n.maNhiemVu).indexOf(t) < 0) return false; }
    return true;
  }
  function sapXep(a, b) {
    if (a.ket !== b.ket) return a.ket ? 1 : -1;
    var x = a.h.han || '9999', y = b.h.han || '9999';
    if (x !== y) return x < y ? -1 : 1;
    return String(a.n.maNhiemVu).localeCompare(String(b.n.maNhiemVu));
  }

  // ----- Màn chính -----
  function ve(goc) {
    _goc = goc; goc.innerHTML = '';
    var dau = el('div', { class: 'dau-muc', 'data-test': 'man-nhiem-vu' }, [el('h1', { text: 'Nhiệm vụ' }), el('span', { class: 'phu', 'data-test': 'dem-nhiem-vu' })]);
    goc.appendChild(dau);
    var vung = el('div', { class: 'vung-nhiem-vu' }, [el('p', { class: 'dang-tai', text: 'Đang tải…' })]);
    goc.appendChild(vung);
    return lamMoi();
  }

  function lamMoi() {
    if (!_goc) return Promise.resolve();
    return api.goiApi('nhiemVu.doc', {}).then(function (kq) {
      _d = kq; veToanBo();
      if (_moSau) { var ma = _moSau; _moSau = null; moChiTiet(ma); }
    }).catch(function (e) {
      var vung = _goc.querySelector('.vung-nhiem-vu'); if (!vung) return;
      vung.innerHTML = ''; vung.appendChild(el('p', { class: 'loi', text: e.message }));
    });
  }

  function veToanBo() {
    var dau = _goc.querySelector('[data-test="man-nhiem-vu"]'), vung = _goc.querySelector('.vung-nhiem-vu');
    if (!dau || !vung) return;
    var cu = dau.querySelector('.hang-nut'); if (cu) cu.remove();
    if (duocGiao()) dau.appendChild(el('div', { class: 'hang-nut' }, [
      el('a', { class: 'nut nut-phu', href: '#/nhiem-vu/nhap', 'data-test': 'nut-nhap-file', text: '📥 Nhập từ file' }),
      el('button', { type: 'button', class: 'nut nut-phu', 'data-test': 'nut-dan-claude', text: '🤖 Dán từ Claude', onclick: function () { HTTD3.danClaude.mo({ tenDV: tenDV, sau: lamMoi }); } }),
      el('button', { type: 'button', class: 'nut nut-phu', 'data-test': 'nut-them-ke-hoach', text: '➕ Nhiệm vụ kế hoạch', onclick: function () { moBieuMau('KE_HOACH'); } }),
      el('button', { type: 'button', class: 'nut nut-chinh', 'data-test': 'nut-them-phat-sinh', text: '➕ Việc phát sinh', onclick: function () { moBieuMau('THUONG_XUYEN'); } })
    ]));
    vung.innerHTML = '';
    vung.appendChild(veThanhLoc());
    vung.appendChild(el('div', { class: 'dau-ds-nv', 'aria-hidden': 'true' }, [el('span', { text: 'Nhiệm vụ' }), el('span', { text: 'Chủ trì' }), el('span', { text: 'Hạn hiện hành' }), el('span', { text: 'Trạng thái' }), el('span', { text: 'Người phụ trách' })]));
    vung.appendChild(el('ul', { class: 'ds-nhiem-vu', 'data-test': 'ds-nhiem-vu' }));
    veDanhSach();
  }

  function oChon(test, nhan, tuyChon, khoaLoc) {
    var s = el('select', { class: 'o-nhap o-loc', 'data-test': test, 'aria-label': nhan, onchange: function () { _loc[khoaLoc] = s.value; veDanhSach(); } },
      [el('option', { value: '', text: nhan })].concat(tuyChon.map(function (t) { return el('option', { value: t[0], text: t[1], selected: _loc[khoaLoc] === t[0] }); })));
    return s;
  }

  function veThanhLoc() {
    var ds = _d.nhiemVu || [], dungKh = {}, dungDv = {}, dungNguoi = {}, coChuaGan = false;
    ds.forEach(function (n) {
      var k = khoaKeHoach(n); if (k) dungKh[k] = 1;
      if (n.coQuanChuTri) dungDv[n.coQuanChuTri] = 1;
      mang(n.coQuanPhoiHop).forEach(function (m) { dungDv[m] = 1; });
      if (n.chuyenVien) dungNguoi[n.chuyenVien] = 1; else coChuaGan = true;
    });
    // Chương trình trước, rồi văn bản, cuối cùng là việc phát sinh.
    var tuyVb = Object.keys(dungKh).sort(function (a, b) { var t = function (k) { return k === '__PS' ? 2 : k.indexOf('CT:') === 0 ? 0 : 1; }; return t(a) - t(b) || a.localeCompare(b); })
      .map(function (k) { return [k, tenKeHoach(k)]; });
    var tuyNguoi = Object.keys(dungNguoi).map(function (m) { return [m, tenNguoi(m)]; });
    if (coChuaGan) tuyNguoi.push(['__CHUA', 'Chưa gán người']);
    var tim = el('input', { type: 'search', class: 'o-nhap o-loc o-tim', 'data-test': 'o-tim', placeholder: 'Tìm theo tên hoặc mã…', 'aria-label': 'Tìm nhiệm vụ', value: _loc.tim,
      oninput: function () { _loc.tim = tim.value; veDanhSach(); } });
    return el('div', { class: 'thanh-loc thanh-loc-nv', role: 'search' }, [
      tim,
      oChon('loc-ke-hoach', 'Mọi kế hoạch', tuyVb, 'keHoach'),
      oChon('loc-linh-vuc', 'Mọi lĩnh vực', (dm().linhVuc || []).map(function (l) { return [l.maLinhVuc, l.tenNgan || l.tenLinhVuc || l.maLinhVuc]; }), 'linhVuc'),
      oChon('loc-don-vi', 'Mọi đơn vị', Object.keys(dungDv).map(function (m) { return [m, tenDV(m)]; }).sort(function (a, b) { return a[1].localeCompare(b[1], 'vi'); }), 'donVi'),
      oChon('loc-nguoi', 'Mọi người phụ trách', tuyNguoi, 'nguoi'),
      oChon('loc-han', 'Mọi thời hạn', [['qua-han', 'Quá hạn'], ['den-han-3', 'Đến hạn trong 3 ngày'], ['den-han-7', 'Đến hạn trong 7 ngày']], 'han'),
      oChon('loc-xac-nhan', 'Mọi tình trạng xác nhận', [['cho', 'Chờ xác nhận (Claude tạo)']], 'xacNhan')
    ]);
  }

  function veDanhSach() {
    var ul = _goc && _goc.querySelector('[data-test="ds-nhiem-vu"]'); if (!ul) return;
    ul.innerHTML = '';
    var tat = (_d.nhiemVu || []), ds = tat.filter(khop).map(function (n) { return { n: n, h: han(n), ket: daKetThuc(n) }; }).sort(sapXep);
    var dem = _goc.querySelector('[data-test="dem-nhiem-vu"]'); if (dem) dem.textContent = ds.length === tat.length ? tat.length + ' nhiệm vụ' : ds.length + ' / ' + tat.length + ' nhiệm vụ';
    if (!ds.length) {
      ul.appendChild(el('li', { class: 'rong' }, [el('div', { class: 'bieu-tuong', text: '📭' }), el('p', { text: tat.length ? 'Không có nhiệm vụ khớp bộ lọc.' : 'Chưa có nhiệm vụ. Bấm "📥 Nhập từ file" để nhập kế hoạch, hoặc "➕" để tạo.' })]));
      return;
    }
    ds.forEach(function (x) {
      var n = x.n;
      ul.appendChild(el('li', {}, [el('button', { type: 'button', class: 'dong-nv', 'data-ma': n.maNhiemVu, 'data-ket-thuc': x.ket ? 'true' : null, onclick: function () { moChiTiet(n.maNhiemVu); } }, [
        el('span', { class: 'ten-nv', text: n.tenNhiemVu }),
        el('span', { class: 'o-nv', title: 'Chủ trì' }, [el('span', { class: 'an-doc', text: 'Chủ trì: ' }), n.coQuanChuTri ? tenDV(n.coQuanChuTri) : '—']),
        el('span', { class: 'o-nv han-nv', 'data-qua-han': quaHan(n, x.h) ? 'true' : null }, [el('span', { class: 'an-doc', text: 'Hạn: ' }), chuHan(n, x.h)]),
        el('span', { class: 'o-nv' }, [nhanTT(n)]),
        el('span', { class: 'o-nv', title: 'Người phụ trách' }, [el('span', { class: 'an-doc', text: 'Người phụ trách: ' }), n.chuyenVien ? tenNguoi(n.chuyenVien) : 'Chưa gán'])
      ])]));
    });
  }

  // Ghi bản ghi mới nhận từ máy chủ vào danh sách cục bộ rồi vẽ lại.
  function capNhatCucBo(r) {
    var ds = _d.nhiemVu, i = ds.findIndex(function (n) { return n.maNhiemVu === r.maNhiemVu; });
    if (i >= 0) ds[i] = r; else ds.push(r);
    veToanBo();
  }

  // ----- Tấm chi tiết -----
  function moChiTiet(ma) {
    var n = timNV(ma); if (!n) return;
    var khung = el('div', { class: 'chi-tiet-nv', 'data-test': 'tam-nhiem-vu' });
    ui.moTamTruot('Chi tiết nhiệm vụ', khung);
    veChiTiet(khung, n);
  }

  function dongTT(nhan, giaTri) { return rong(giaTri) ? null : el('div', { class: 'dong-tt' }, [el('span', { class: 'nhan-tt', text: nhan }), typeof giaTri === 'string' ? el('span', { class: 'noi-dung-chi-tieu', text: giaTri }) : giaTri]); }

  function veChiTiet(khung, n) {
    khung.innerHTML = '';
    var h = han(n), vb = vanBan(n.vanBanGiaoNhiemVu), ket = daKetThuc(n), ct = timTrong(dm().chuongTrinh, 'maChuongTrinh', n.chuongTrinhLienQuan);
    var lk = n.lienKetNhiemVu ? timNV(n.lienKetNhiemVu) : null, nguonPS = timTrong(LOAI_NGUON.map(function (x) { return { m: x[0], t: x[1] }; }), 'm', n.loaiNguonPhatSinh);
    khung.appendChild(el('h3', { class: 'ten-chi-tiet', text: n.tenNhiemVu }));
    khung.appendChild(el('p', { class: 'hang-trang-thai' }, [el('span', { 'data-test': 'trang-thai' }, [nhanTT(n)]), rong(n.phanTram) ? null : el('span', { class: 'phan-tram', 'data-test': 'phan-tram', text: 'Tiến độ ' + n.phanTram + '%' })]));
    var vbNut = vb ? (vb.linkFile ? el('a', { href: vb.linkFile, target: '_blank', rel: 'noopener', text: vb.soKyHieu + ' ngày ' + ngayVN(vb.ngayBanHanh) }) : vb.soKyHieu + ' ngày ' + ngayVN(vb.ngayBanHanh)) : null;
    [
      dongTT('Mã', n.maNhiemVu),
      dongTT('Nguồn', n.nguon === 'THUONG_XUYEN' ? 'Việc phát sinh' + (nguonPS ? ' (' + nguonPS.t.toLowerCase() + ')' : '') : 'Nhiệm vụ kế hoạch'),
      dongTT('Văn bản giao', vb ? el('span', {}, [vbNut, vb.trichYeu ? ' — ' + vb.trichYeu : '']) : n.vanBanGiaoNhiemVu),
      dongTT('STT trong văn bản', n.sttTrongVanBan),
      dongTT('Chương trình', ct ? ct.tenChuongTrinh + ' (' + ct.maChuongTrinh + ')' : n.chuongTrinhLienQuan),
      dongTT('Lĩnh vực', n.linhVucThucHien ? tenLV(n.linhVucThucHien) + ' (' + n.linhVucThucHien + ')' : ''),
      dongTT('Chủ trì', n.coQuanChuTri ? tenDV(n.coQuanChuTri) : ''),
      dongTT('Phối hợp', mang(n.coQuanPhoiHop).map(tenDV).join(', ')),
      dongTT('Sản phẩm đầu ra', n.sanPhamDauRa),
      dongTT('Hạn hiện hành', chuHan(n, h)),
      dongTT('Thời hạn (nguyên văn)', n.thoiHanGoc),
      dongTT('Chu kỳ', n.chuKyHan ? n.chuKyHan + (n.thoiHanThucHien ? ' · theo dõi đến ' + ngayVN(n.thoiHanThucHien) : '') : ''),
      dongTT('Phục vụ nhiệm vụ', lk ? lk.maNhiemVu + ' — ' + lk.tenNhiemVu : n.lienKetNhiemVu),
      dongTT('Người phụ trách', n.chuyenVien ? tenNguoi(n.chuyenVien) : 'Chưa gán'),
      dongTT('Mức độ ưu tiên', n.mucDoUuTien),
      dongTT('Nội dung', n.noiDung),
      dongTT('Kết quả', n.ketQua),
      dongTT('Vướng mắc', n.vuongMac),
      dongTT('Lý do kết thúc / mở lại', n.lyDoKetThuc),
      dongTT('Hoàn thành lúc', n.hoanThanhLuc ? String(n.hoanThanhLuc).replace('T', ' ').slice(0, 16) : ''),
      choXacNhan(n) ? null : dongTT('Ghi chú của Claude', n.ghiChuClaude),
      choXacNhan(n) ? null : dongTT('Mã phiếu Claude', n.maPhieuClaude)
    ].forEach(function (d) { if (d) khung.appendChild(d); });
    var vungTT = el('div', { class: 'vung-thao-tac' }), vungDV = el('div'), vungMC = el('div');
    function moLai() { moChiTiet(n.maNhiemVu); }
    if (choXacNhan(n)) khung.appendChild(veXacNhan(n, khung, vungTT));
    if (!coTheSua(n)) {
      if (duocGiao()) khung.appendChild(el('p', { class: 'goi-y', text: 'Nhiệm vụ thuộc lĩnh vực ngoài phạm vi bạn phụ trách: chỉ xem.' }));
      veDauVao(vungDV, n, khung, false); khung.appendChild(vungMC); HTTD3.minhChung.veKhoi(vungMC, 'NhiemVu', n.maNhiemVu, moLai); return;
    }
    var nut = [el('button', { type: 'button', class: 'nut nut-phu', 'data-test': 'nut-sua', text: '✏️ Sửa', onclick: function () { moBieuMau(n.nguon === 'THUONG_XUYEN' ? 'THUONG_XUYEN' : 'KE_HOACH', n); } })];
    if (choXacNhan(n)) { /* chưa xác nhận: chỉ Sửa, Xác nhận hoặc Bỏ */ }
    else if (!ket) {
      nut.push(el('button', { type: 'button', class: 'nut nut-chinh', 'data-test': 'nut-cap-nhat', text: 'Cập nhật tiến độ', onclick: function () { veCapNhat(vungTT, n, khung); } }));
      nut.push(el('button', { type: 'button', class: 'nut nut-phu', 'data-test': 'nut-ket-thuc', text: 'Kết thúc', onclick: function () { veKetThuc(vungTT, n, khung); } }));
    } else nut.push(el('button', { type: 'button', class: 'nut nut-phu', 'data-test': 'nut-mo-lai', text: 'Mở lại', onclick: function () { veMoLai(vungTT, n, khung); } }));
    khung.appendChild(el('div', { class: 'hang-nut' }, nut));
    khung.appendChild(vungTT);
    veDauVao(vungDV, n, khung, !ket);
    khung.appendChild(vungMC); HTTD3.minhChung.veKhoi(vungMC, 'NhiemVu', n.maNhiemVu, moLai);
  }
  // Đầu vào cần từ đơn vị (đợt 2c): tải riêng, chỉ với vai được xem và nhiệm vụ đã xác nhận.
  function veDauVao(vung, n, khung, suaDuoc) {
    if (choXacNhan(n) || !(duocGiao() || vaiTro().indexOf('DONVI') >= 0)) return;
    khung.appendChild(vung);
    HTTD3.canNhac.veTrongNhiemVu(vung, n.maNhiemVu, suaDuoc, function () { moChiTiet(n.maNhiemVu); });
  }

  // Khối "chờ xác nhận" của nhiệm vụ do Claude tạo (đợt 2d): ghi chú Claude, mã phiếu; nút Xác nhận / Bỏ / Xác nhận cả phiếu nếu có quyền.
  function veXacNhan(n, khung, vungTT) {
    var conCho = (_d.nhiemVu || []).filter(function (x) { return x.maPhieuClaude && x.maPhieuClaude === n.maPhieuClaude && choXacNhan(x); }).length;
    var khoi = el('section', { class: 'the canh-bao-vang vung-xac-nhan', 'data-test': 'vung-xac-nhan' }, [
      el('h2', { text: 'Do Claude tạo, chờ xác nhận' }),
      el('p', { text: 'Phiếu ' + (n.maPhieuClaude || '(không rõ)') + '. Xem lại tên, đơn vị, hạn rồi xác nhận; không đúng thì bấm Bỏ và ghi lý do.' }),
      n.ghiChuClaude ? el('p', { class: 'noi-dung-chi-tieu' }, [el('strong', { text: 'Ghi chú của Claude: ' }), n.ghiChuClaude]) : null
    ]);
    if (!coTheSua(n)) return khoi;
    var nut = [
      el('button', { type: 'button', class: 'nut nut-chinh', 'data-test': 'nut-xac-nhan', text: '✅ Xác nhận', onclick: function (ev) {
        ui.ban(ev.currentTarget, api.goiApi('nhiemVu.xacNhan', { maNhiemVu: n.maNhiemVu, quyetDinh: 'XAC_NHAN' }))
          .then(function (r) { sauKhiLuu(khung, r.nhiemVu, 'Đã xác nhận ' + n.maNhiemVu); }).catch(function (e) { ui.thongBao(e.message, 'loi'); });
      } }),
      el('button', { type: 'button', class: 'nut nut-phu', 'data-test': 'nut-bo', text: 'Bỏ', onclick: function () {
        veLyDo(vungTT, 'Bỏ nhiệm vụ do Claude tạo', [el('p', { class: 'goi-y', text: 'Nhiệm vụ chuyển sang Hủy, ghi lý do vào nhật ký.' })], 'nut-xac-nhan-bo', 'Xác nhận bỏ', null, function (lyDo) {
          return api.goiApi('nhiemVu.xacNhan', { maNhiemVu: n.maNhiemVu, quyetDinh: 'BO', lyDo: lyDo }).then(function (r) { sauKhiLuu(khung, r.nhiemVu, 'Đã bỏ ' + n.maNhiemVu); });
        });
        vungTT.querySelector('textarea').focus();
      } })
    ];
    if (n.maPhieuClaude && conCho > 1) nut.push(el('button', { type: 'button', class: 'nut nut-phu', 'data-test': 'nut-xac-nhan-phieu', text: 'Xác nhận tất cả phiếu này (' + conCho + ')', onclick: function (ev) {
      ui.ban(ev.currentTarget, api.goiApi('nhiemVu.xacNhanPhieu', { maPhieu: n.maPhieuClaude })).then(function (kq) {
        ui.thongBao('Đã xác nhận ' + kq.soXacNhan + ' nhiệm vụ' + (kq.boQua.length ? '; bỏ qua ' + kq.boQua.length + ' nhiệm vụ ngoài lĩnh vực bạn phụ trách' : ''), 'thanh-cong');
        _moSau = n.maNhiemVu; return lamMoi();
      }).catch(function (e) { ui.thongBao(e.message, 'loi'); });
    } }));
    khoi.appendChild(el('div', { class: 'hang-nut' }, nut));
    return khoi;
  }

  function truong(nhan, dieuKhien, goiY) { return el('div', { class: 'truong' }, [el('label', { for: dieuKhien.id, text: nhan }), dieuKhien, goiY ? el('div', { class: 'goi-y', text: goiY }) : null]); }
  function sauKhiLuu(khung, r, thongDiep) { capNhatCucBo(r); if (khung.isConnected) veChiTiet(khung, r); ui.thongBao(thongDiep, 'thanh-cong'); }

  function veCapNhat(vung, n, khung) {
    vung.innerHTML = '';
    var dsTT = (dm().trangThai || []).filter(function (t) { return t.apDungChoLoai === 'Nhiệm vụ' && t.yNghiaQuanLy !== 'Kết thúc'; });
    var chon = el('select', { id: 'f-trang-thai', 'data-test': 'f-trang-thai' }, [el('option', { value: '', text: '— giữ nguyên —' })].concat(dsTT.map(function (t) { return el('option', { value: t.maTrangThai, text: t.tenTrangThai, selected: n.trangThai === t.maTrangThai }); })));
    var pt = el('input', { class: 'o-nhap', id: 'f-phan-tram', type: 'text', inputmode: 'decimal', autocomplete: 'off', 'data-test': 'f-phan-tram', value: rong(n.phanTram) ? '' : String(n.phanTram).replace('.', ',') });
    var kq = el('textarea', { id: 'f-ket-qua', 'data-test': 'f-ket-qua', text: n.ketQua || '' });
    var vm = el('textarea', { id: 'f-vuong-mac', 'data-test': 'f-vuong-mac', text: n.vuongMac || '' });
    var loi = el('p', { class: 'loi', role: 'alert' });
    var luu = el('button', { type: 'submit', class: 'nut nut-chinh', 'data-test': 'nut-luu-tien-do', text: 'Lưu tiến độ' });
    var form = el('form', { class: 'bieu-mau', novalidate: true, onsubmit: function (ev) {
      ev.preventDefault(); loi.textContent = '';
      var so = pt.value.trim() === '' ? '' : Number(pt.value.trim().replace(',', '.'));
      if (so !== '' && !(so >= 0 && so <= 100)) { loi.textContent = 'Phần trăm phải từ 0 đến 100'; pt.focus(); return; }
      ui.ban(luu, api.goiApi('nhiemVu.capNhatTienDo', { maNhiemVu: n.maNhiemVu, trangThai: chon.value, phanTram: so, ketQua: kq.value, vuongMac: vm.value }))
        .then(function (r) { sauKhiLuu(khung, r.nhiemVu, 'Đã cập nhật tiến độ ' + n.maNhiemVu); })
        .catch(function (e) { loi.textContent = e.message; });
    } }, [el('h3', { text: 'Cập nhật tiến độ' }), truong('Trạng thái', chon, 'Muốn hoàn thành hoặc hủy thì bấm Kết thúc.'), truong('Phần trăm hoàn thành (0–100)', pt), truong('Kết quả', kq), truong('Vướng mắc', vm), loi,
      el('div', { class: 'hang-nut' }, [luu, el('button', { type: 'button', class: 'nut nut-phu', text: 'Thôi', onclick: function () { vung.innerHTML = ''; } })])]);
    vung.appendChild(form); chon.focus();
  }

  // Ô lý do bắt buộc: nút xác nhận chỉ mở khi đã ghi lý do (và đã chọn kiểu, nếu có).
  function veLyDo(vung, tieuDe, phanTruoc, testNut, chuNut, dieuKienThem, guiDi) {
    vung.innerHTML = '';
    var lyDo = el('textarea', { id: 'f-ly-do', 'data-test': 'f-ly-do', required: true });
    var loi = el('p', { class: 'loi', role: 'alert' });
    var nut = el('button', { type: 'submit', class: 'nut nut-chinh', 'data-test': testNut, text: chuNut, disabled: true });
    function capNhatNut() { nut.disabled = !(lyDo.value.trim() && (!dieuKienThem || dieuKienThem())); }
    var form = el('form', { class: 'bieu-mau', novalidate: true, oninput: capNhatNut, onchange: capNhatNut, onsubmit: function (ev) {
      ev.preventDefault(); capNhatNut(); if (nut.disabled) return; loi.textContent = '';
      ui.ban(nut, guiDi(lyDo.value.trim())).catch(function (e) { loi.textContent = e.message; }).then(capNhatNut);
    } }, [el('h3', { text: tieuDe })].concat(phanTruoc || []).concat([truong('Lý do (bắt buộc, ghi vào nhật ký)', lyDo), loi,
      el('div', { class: 'hang-nut' }, [nut, el('button', { type: 'button', class: 'nut nut-phu', text: 'Thôi', onclick: function () { vung.innerHTML = ''; } })])]));
    vung.appendChild(form);
    return form;
  }

  function veKetThuc(vung, n, khung) {
    var nhom = el('div', { class: 'nhom-chon', role: 'radiogroup', 'aria-label': 'Kiểu kết thúc' }, KIEU_KET_THUC.map(function (k) {
      return el('label', {}, [el('input', { type: 'radio', name: 'kieu-ket-thuc', value: k[0], 'data-test': 'kieu-' + k[0] }), el('span', { text: k[1] })]);
    }));
    var form = veLyDo(vung, 'Kết thúc nhiệm vụ', [el('div', { class: 'truong' }, [el('span', { class: 'nhan-tt', text: 'Kiểu kết thúc' }), nhom,
      el('div', { class: 'goi-y', text: 'Hoàn thành: đặt 100%. Hủy: không làm nữa. Ngừng theo dõi: giữ trạng thái, thôi nhắc hạn.' })])],
    'nut-xac-nhan-ket-thuc', 'Xác nhận kết thúc', function () { return !!nhom.querySelector('input:checked'); }, function (lyDo) {
      var kieu = nhom.querySelector('input:checked').value;
      return api.goiApi('nhiemVu.ketThuc', { maNhiemVu: n.maNhiemVu, kieu: kieu, lyDo: lyDo }).then(function (r) { sauKhiLuu(khung, r.nhiemVu, 'Đã kết thúc ' + n.maNhiemVu); });
    });
    form.querySelector('input').focus();
  }

  function veMoLai(vung, n, khung) {
    veLyDo(vung, 'Mở lại nhiệm vụ', [el('p', { class: 'goi-y', text: 'Dùng khi kết thúc nhầm: nhiệm vụ trở về "Đang thực hiện" và được theo dõi lại.' })], 'nut-xac-nhan-mo-lai', 'Xác nhận mở lại', null, function (lyDo) {
      return api.goiApi('nhiemVu.moLai', { maNhiemVu: n.maNhiemVu, lyDo: lyDo }).then(function (r) { sauKhiLuu(khung, r.nhiemVu, 'Đã mở lại ' + n.maNhiemVu); });
    });
    vung.querySelector('textarea').focus();
  }

  // ----- Biểu mẫu một nhiệm vụ (kế hoạch / việc phát sinh; thêm hoặc sửa) -----
  function moBieuMau(loai, n) {
    var keHoach = loai === 'KE_HOACH', bg = n || {}, gh = gioiHan();
    var o = {};
    function oNhap(id, nhan, thuocTinh, batBuoc, goiY, khoa) {
      var dk = el(thuocTinh.tag || 'input', Object.assign({ id: id, 'data-test': id, class: thuocTinh.tag ? null : 'o-nhap' }, thuocTinh, { tag: null }));
      o[id] = dk;
      return el('div', { class: 'truong', 'data-khoa': khoa || null }, [el('label', { for: id }, [nhan, batBuoc ? el('span', { class: 'bat-buoc', text: ' *', 'aria-hidden': 'true' }) : null]), dk, goiY ? el('div', { class: 'goi-y', text: goiY }) : null, el('div', { class: 'loi', 'data-loi': khoa || '' })]);
    }
    function oChonBM(id, nhan, tuyChon, giaTri, batBuoc, khoa, chuTrong, goiY) {
      var s = el('select', { id: id, 'data-test': id }, [el('option', { value: '', text: chuTrong || '— chọn —' })].concat(tuyChon.map(function (t) { return el('option', { value: t[0], text: t[1], selected: giaTri === t[0] }); })));
      o[id] = s;
      return el('div', { class: 'truong', 'data-khoa': khoa }, [el('label', { for: id }, [nhan, batBuoc ? el('span', { class: 'bat-buoc', text: ' *', 'aria-hidden': 'true' }) : null]), s, goiY ? el('div', { class: 'goi-y', text: goiY }) : null, el('div', { class: 'loi', 'data-loi': khoa }) ]);
    }
    var dsLV = (dm().linhVuc || []).filter(function (l) { return !gh || gh.indexOf(l.maLinhVuc) >= 0 || l.maLinhVuc === bg.linhVucThucHien; }).map(function (l) { return [l.maLinhVuc, l.tenLinhVuc && l.tenLinhVuc !== l.maLinhVuc ? l.tenLinhVuc + ' (' + l.maLinhVuc + ')' : l.maLinhVuc]; });
    var dsNguoi = (dm().nguoiPhuTrach || []).filter(function (u) { return !u.trangThai || u.trangThai === 'Hoạt động' || u.maNguoiDung === bg.chuyenVien; }).map(function (u) { return [u.maNguoiDung, u.hoTen || u.maNguoiDung]; });
    var dlDonVi = el('datalist', { id: 'dl-don-vi' }, (dm().donVi || []).filter(function (d) { return d.dangHoatDong !== false; }).map(function (d) { return el('option', { value: d.tenVietTat || d.maDonVi, label: d.tenDayDu || '' }); }));
    var chuTri = oNhap('f-chu-tri', 'Đơn vị chủ trì', { type: 'text', list: 'dl-don-vi', autocomplete: 'off', value: bg.coQuanChuTri ? tenDeNhap(bg.coQuanChuTri) : '' }, keHoach, 'Gõ tên viết tắt hoặc tên đầy đủ, chọn trong danh sách gợi ý. Mỗi nhiệm vụ một đơn vị chủ trì.', 'coQuanChuTri');
    var phoiHop = oNhap('f-phoi-hop', 'Đơn vị phối hợp', { type: 'text', autocomplete: 'off', value: mang(bg.coQuanPhoiHop).map(tenDeNhap).join(', ') }, false, 'Nhiều đơn vị cách nhau bằng dấu phẩy, ví dụ: VP, PKT.', 'coQuanPhoiHop');
    var sanPham = oNhap('f-san-pham', 'Sản phẩm đầu ra', { type: 'text', value: bg.sanPhamDauRa || '' }, false, null, 'sanPhamDauRa');
    var noiDung = oNhap('f-noi-dung', 'Nội dung', { tag: 'textarea', text: bg.noiDung || '' }, false, null, 'noiDung');
    var nguoi = oChonBM('f-nguoi', 'Người phụ trách', dsNguoi, bg.chuyenVien || '', false, 'chuyenVien', '— tự gán theo lĩnh vực —', 'Để trống: hệ thống gán người duy nhất phụ trách lĩnh vực.');
    var ten = oNhap('f-ten', 'Tên nhiệm vụ', { tag: 'textarea', rows: '2', text: bg.tenNhiemVu || '' }, true, null, 'tenNhiemVu');
    var linhVuc = oChonBM('f-linh-vuc', 'Lĩnh vực', dsLV, bg.linhVucThucHien || '', true, 'linhVucThucHien');
    var phan = [];
    if (keHoach) {
      var dsVb = (dm().vanBan || []).map(function (v) { return [v.maVanBan, cat(v.soKyHieu + (v.trichYeu ? ' — ' + v.trichYeu : ''), 70)]; });
      var dsCt = (dm().chuongTrinh || []).map(function (c) { return [c.maChuongTrinh, c.maChuongTrinh + ' — ' + cat(c.tenChuongTrinh, 50)]; });
      var dinhKy = !rong(bg.chuKyHan);
      var kieuHan = el('div', { class: 'nhom-chon', role: 'radiogroup', 'aria-label': 'Kiểu thời hạn' }, [
        el('label', {}, [el('input', { type: 'radio', name: 'kieu-han', value: 'mot-lan', 'data-test': 'f-kieu-han-mot-lan', checked: !dinhKy }), el('span', { text: 'Một lần' })]),
        el('label', {}, [el('input', { type: 'radio', name: 'kieu-han', value: 'dinh-ky', 'data-test': 'f-kieu-han-dinh-ky', checked: dinhKy }), el('span', { text: 'Định kỳ' })])
      ]);
      o.kieuHan = kieuHan;
      var chuKy = oChonBM('f-chu-ky', 'Chu kỳ', NV().CHU_KY.map(function (c) { return [c, c]; }), bg.chuKyHan || 'Quý', true, 'chuKyHan');
      var hanO = oNhap('f-han', 'Ngày hạn', { type: 'date', value: NV().chuanHoaNgay(bg.thoiHanThucHien) || '' }, true, null, 'thoiHanThucHien');
      var doiKieu = function () {
        var dk = kieuHan.querySelector('input:checked').value === 'dinh-ky';
        chuKy.hidden = !dk;
        hanO.querySelector('label').firstChild.textContent = dk ? 'Ngày kết thúc theo dõi' : 'Ngày hạn';
        hanO.querySelector('.bat-buoc').hidden = dk;
        hanO.querySelector('.goi-y') && hanO.querySelector('.goi-y').remove();
        if (dk) hanO.insertBefore(el('div', { class: 'goi-y', text: 'Mỗi kỳ có hạn riêng là ngày cuối kỳ. Để trống nếu theo dõi không thời hạn.' }), hanO.querySelector('.loi'));
      };
      kieuHan.addEventListener('change', doiKieu);
      phan = [
        oChonBM('f-van-ban', 'Văn bản giao', dsVb, bg.vanBanGiaoNhiemVu || '', true, 'vanBanGiaoNhiemVu', '— chọn —', dsVb.length ? null : 'Chưa có văn bản nào: hãy nhập kế hoạch từ file trước (văn bản được tạo cùng lúc).'),
        oNhap('f-stt', 'Số thứ tự trong văn bản', { type: 'text', value: bg.sttTrongVanBan || '', placeholder: 'VD: 5, II.3, 5a' }, false, 'Dùng để khớp khi nhập lại file của cùng văn bản.', 'sttTrongVanBan'),
        ten, linhVuc, chuTri, phoiHop, sanPham,
        oNhap('f-han-goc', 'Thời hạn (nguyên văn trong văn bản)', { type: 'text', value: bg.thoiHanGoc || '', placeholder: 'VD: Thường xuyên; Quý IV/2026' }, false, null, 'thoiHanGoc'),
        el('div', { class: 'truong' }, [el('span', { class: 'nhan-tt', text: 'Kiểu thời hạn' }), kieuHan]), chuKy, hanO,
        oChonBM('f-uu-tien', 'Mức độ ưu tiên', [['Cao', 'Cao'], ['Thường', 'Thường'], ['Thấp', 'Thấp']], bg.mucDoUuTien || 'Thường', false, 'mucDoUuTien'),
        oChonBM('f-chuong-trinh', 'Chương trình công tác liên quan', dsCt, bg.chuongTrinhLienQuan || '', false, 'chuongTrinhLienQuan', '— không —'),
        nguoi, noiDung
      ];
      doiKieu();
    } else {
      var dsLk = (_d.nhiemVu || []).filter(function (x) { return x.nguon !== 'THUONG_XUYEN' && x.maNhiemVu !== bg.maNhiemVu && (!daKetThuc(x) || x.maNhiemVu === bg.lienKetNhiemVu); })
        .map(function (x) { return [x.maNhiemVu, x.maNhiemVu + ' — ' + cat(x.tenNhiemVu, 60)]; });
      var them = el('details', { class: 'them-tuy-chon', open: !!(bg.coQuanChuTri || mang(bg.coQuanPhoiHop).length || bg.sanPhamDauRa || bg.lienKetNhiemVu || bg.loaiNguonPhatSinh || bg.noiDung) }, [
        el('summary', { text: 'Thông tin thêm (không bắt buộc)' }),
        chuTri, phoiHop, sanPham,
        oChonBM('f-lien-ket', 'Phục vụ nhiệm vụ kế hoạch', dsLk, bg.lienKetNhiemVu || '', false, 'lienKetNhiemVu', '— không —'),
        oChonBM('f-loai-nguon', 'Loại nguồn', LOAI_NGUON, bg.loaiNguonPhatSinh || '', false, 'loaiNguonPhatSinh', '— không ghi —'),
        nguoi, noiDung
      ]);
      phan = [ten, linhVuc, oNhap('f-han', 'Hạn', { type: 'date', value: NV().chuanHoaNgay(bg.thoiHanThucHien) || '' }, true, null, 'thoiHanThucHien'), them];
    }
    var dsLoi = el('ul', { class: 'ds-loi-bieu-mau', 'data-test': 'loi-bieu-mau', role: 'alert', hidden: true });
    var canCu = n ? oNhap('f-can-cu', 'Căn cứ sửa (ghi vào nhật ký)', { type: 'text', placeholder: 'VD: Theo Công văn số …' }, false, null, 'canCu') : null;
    var luu = el('button', { type: 'submit', class: 'nut nut-chinh', 'data-test': 'nut-luu', text: n ? 'Lưu thay đổi' : 'Lưu' });
    var form = el('form', { class: 'bieu-mau', 'data-test': 'bieu-mau-nhiem-vu', novalidate: true, onsubmit: function (ev) { ev.preventDefault(); gui(); } },
      [dlDonVi, dsLoi].concat(phan).concat([canCu, el('div', { class: 'hang-nut' }, [luu, el('button', { type: 'button', class: 'nut nut-phu', text: 'Thôi', onclick: function () { if (n) moChiTiet(n.maNhiemVu); else ui.dongTamTruot(); } })])]));
    ui.moTamTruot(n ? 'Sửa nhiệm vụ ' + n.maNhiemVu : (keHoach ? 'Thêm nhiệm vụ kế hoạch' : 'Thêm việc phát sinh'), form);

    function gt(id) { return o[id] ? String(o[id].value || '').trim() : ''; }
    function layBanGhi() {
      var r = { nguon: loai, tenNhiemVu: gt('f-ten'), linhVucThucHien: gt('f-linh-vuc'), coQuanChuTri: gt('f-chu-tri'), coQuanPhoiHop: gt('f-phoi-hop'),
        sanPhamDauRa: gt('f-san-pham'), noiDung: gt('f-noi-dung'), chuyenVien: gt('f-nguoi'), thoiHanThucHien: gt('f-han'),
        // Email luôn tính lại theo người phụ trách đang chọn (tránh giữ email của người cũ khi đổi người).
        emailPhuTrach: '' };
      if (keHoach) {
        var dk = o.kieuHan.querySelector('input:checked').value === 'dinh-ky';
        r.vanBanGiaoNhiemVu = gt('f-van-ban'); r.sttTrongVanBan = gt('f-stt'); r.thoiHanGoc = gt('f-han-goc'); r.mucDoUuTien = gt('f-uu-tien');
        r.chuongTrinhLienQuan = gt('f-chuong-trinh'); r.chuKyHan = dk ? gt('f-chu-ky') : '';
      } else { r.lienKetNhiemVu = gt('f-lien-ket'); r.loaiNguonPhatSinh = gt('f-loai-nguon'); r.chuKyHan = ''; }
      return r;
    }
    function hienLoi(loi, nhac) {
      form.querySelectorAll('.truong.co-loi').forEach(function (t) { t.classList.remove('co-loi'); });
      form.querySelectorAll('.truong .loi').forEach(function (l) { l.textContent = ''; });
      dsLoi.innerHTML = '';
      var tat = (loi || []).map(function (l) { return { l: l, loai: 'loi' }; }).concat((nhac || []).map(function (l) { return { l: l, loai: 'nhac' }; }));
      tat.forEach(function (x) {
        dsLoi.appendChild(el('li', { 'data-ma': x.l.ma || null, 'data-loai': x.loai, text: (x.loai === 'loi' ? 'Lỗi ' : 'Nhắc ') + (x.l.ma ? x.l.ma + ': ' : '') + x.l.thongBao }));
        if (x.loai === 'loi' && x.l.khoa) {
          var t = form.querySelector('.truong[data-khoa="' + x.l.khoa + '"]');
          if (t) { t.classList.add('co-loi'); var c = t.querySelector('.loi'); if (c && !c.textContent) c.textContent = x.l.thongBao; var d = t.closest('details'); if (d) d.open = true; }
        }
      });
      dsLoi.hidden = !tat.length;
      if (tat.length) dsLoi.scrollIntoView({ block: 'nearest' });
    }
    function gui() {
      var r = layBanGhi();
      var cung = rong(r.vanBanGiaoNhiemVu) ? [] : (_d.nhiemVu || []).filter(function (x) { return x.vanBanGiaoNhiemVu === r.vanBanGiaoNhiemVu && x.maNhiemVu !== bg.maNhiemVu; });
      var kt = NV().kiemTra(r, { donVi: dm().donVi, linhVuc: dm().linhVuc, nguoiDung: dm().nguoiPhuTrach, chuongTrinh: dm().chuongTrinh, homNay: homNay(), laMoi: !n, gioiHanLinhVuc: gh,
        tenCungVanBan: cung.map(function (x) { return x.tenNhiemVu; }), sttCungVanBan: cung.map(function (x) { return x.sttTrongVanBan; }).filter(function (x) { return !rong(x); }) });
      if (kt.loi.length) { hienLoi(kt.loi, kt.nhac); return; }
      hienLoi([], []);
      var duLieu = { banGhi: r, canCu: canCu ? gt('f-can-cu') : '' };
      if (n) duLieu.maNhiemVu = n.maNhiemVu;
      ui.ban(luu, api.goiApi('nhiemVu.luu', duLieu)).then(function (kq) {
        capNhatCucBo(kq.nhiemVu);
        var nhac = (kq.nhac || []).map(function (x) { return x.thongBao; });
        ui.thongBao('Đã lưu nhiệm vụ ' + kq.nhiemVu.maNhiemVu + (nhac.length ? ' · Nhắc: ' + nhac.join('; ') : ''), 'thanh-cong');
        if (n) moChiTiet(kq.nhiemVu.maNhiemVu); else ui.dongTamTruot();
      }).catch(function (e) {
        if (Array.isArray(e.chiTiet) && e.chiTiet.length) hienLoi(e.chiTiet, []);
        ui.thongBao(e.message, 'loi');
      });
    }
  }

  // Mở tấm chi tiết của nhiệm vụ `ma` ngay khi màn Nhiệm vụ tải xong (dùng từ màn Việc của tôi).
  function moKhiVao(ma) { _moSau = ma; }
  // Đặt bộ lọc trước khi vào màn (từ ô số ở màn Hôm nay): xóa lọc cũ, chỉ giữ lọc truyền vào.
  function locKhiVao(o) { Object.keys(_loc).forEach(function (k) { _loc[k] = o[k] || ''; }); }

  return { ve: ve, lamMoi: lamMoi, moKhiVao: moKhiVao, locKhiVao: locKhiVao };
})();
