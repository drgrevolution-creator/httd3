// bao-cao-ky.js — đợt 2b: màn "Báo cáo kỳ" (đơn vị báo cáo tiến độ từng nhiệm vụ) và màn "Duyệt, tổng hợp".
// Quy tắc (nhiệm vụ thuộc kỳ, đơn vị phải báo cáo, kiểm tra) dùng BaoCaoThuan, cùng mã với máy chủ.
window.HTTD3 = window.HTTD3 || {};
(function () {
  var ui = HTTD3.ui, api = HTTD3.api, el = ui.el;
  var NHAN_DUYET = { CHO_DUYET: ['Chờ duyệt', 'vang'], DA_DUYET: ['Đã duyệt', 'xanh'], TRA_LAI: ['Trả lại', 'do'] };
  function tenDV(d, ma) { var x = d.donVi.find(function (v) { return v.maDonVi === ma; }); return x ? x.tenVietTat || x.maDonVi : ma; }
  function tenTT(d, ma) { var x = d.trangThai.find(function (v) { return v.maTrangThai === ma; }); return x ? x.tenTrangThai : ma || ''; }
  function chonKy(d, khiDoi) {
    var ds = d.dsKy.slice().sort(function (a, b) { return a.denNgay < b.denNgay ? 1 : a.denNgay > b.denNgay ? -1 : 0; });
    return ui.oChon(ds.map(function (k) { return [k.maKy, k.tenKy]; }), d.ky.maKy, { class: 'o-loc', 'data-test': 'chon-ky', 'aria-label': 'Kỳ báo cáo', onchange: function (ev) { ui.doiNeuDuoc(ev, d.ky.maKy, khiDoi); } });
  }
  function hanChot(d) {
    if (!d.ky.hanChot) return '';
    return 'Hạn chốt ' + ui.ngayVN(d.ky.hanChot) + (d.homNay > d.ky.hanChot ? ' (đã qua, vẫn nhận báo cáo muộn)' : '');
  }

  // ===== Báo cáo kỳ =====
  HTTD3.baoCaoKy = (function () {
    var _ky = '', _dv = '', _d, _vung, _the = [], _loc = { tim: '', vaiTro: '', tinhTrang: '' };
    var NHIEU = 5;   // trên bấy nhiêu nhiệm vụ thì thu gọn biểu mẫu và hiện thanh lọc

    function ve(goc) {
      goc.innerHTML = '';
      goc.appendChild(el('div', { class: 'dau-muc', 'data-test': 'man-bao-cao-ky' }, [el('h1', { text: 'Báo cáo tiến độ kỳ' })]));
      _vung = el('div'); goc.appendChild(_vung);
      return tai();
    }
    function goi() { return api.goiApi('baoCao.doc', _ky ? { kyBaoCao: _ky } : {}); }
    function tai() { return ui.taiVaVe(_vung, goi, veNoiDung); }
    // Đọc lại sau khi gửi mà không xóa màn đang xem. Chụp nội dung đang gõ dở NGAY trước khi vẽ lại, nên gõ tiếp trong lúc chờ không mất;
    // đọc lại bị lỗi thì màn cũ còn nguyên.
    function taiEm() {
      var ky = _ky;
      return goi().then(function (d) {
        if (ky !== _ky || !_vung.isConnected) return;
        var giu = _the.filter(function (t) { return t.daSua() && JSON.stringify(t.gia()) !== t.daGui; }).map(function (t) { return t.gia(); });
        _vung.innerHTML = ''; veNoiDung(d); giu.forEach(khoiPhuc); demSua();
      });
    }
    function chuaGui() { var n = _vung.isConnected ? _the.filter(function (t) { return t.daSua() && JSON.stringify(t.gia()) !== t.daGui; }).length : 0; return n ? n + ' báo cáo đã điền chưa gửi.' : ''; }

    // Đơn vị người dùng được gửi thay: quản trị chọn mọi đơn vị có việc trong kỳ, người khác chỉ đơn vị mình đại diện.
    function dsDonVi() {
      var co = {}; _d.nhiemVu.forEach(function (n) { n.donViPhai.forEach(function (p) { co[p.ma] = 1; }); });
      var cua = _d.toi.danhSachDonVi || [], qt = _d.toi.vaiTro.indexOf('QUANTRI') >= 0;
      var ds = qt ? Object.keys(co).sort() : cua.filter(function (m) { return co[m]; });
      cua.forEach(function (m) { if (ds.indexOf(m) < 0) ds.push(m); });
      return ds;
    }

    function veNoiDung(d) {
      _d = d; _the = []; ui.datChuaLuu(chuaGui);
      var dv = dsDonVi(), cua = d.toi.danhSachDonVi || [];
      if (dv.indexOf(_dv) < 0) _dv = cua.find(function (m) { return dv.indexOf(m) >= 0; }) || dv[0] || '';
      var loc = [chonKy(d, function (v) { _ky = v; tai(); })];   // chonKy tự hỏi khi còn nội dung chưa gửi
      if (dv.length > 1) loc.push(ui.oChon(dv.map(function (m) { return [m, tenDV(d, m)]; }), _dv, { class: 'o-loc', 'data-test': 'chon-don-vi', 'aria-label': 'Đơn vị báo cáo', onchange: function (ev) { ui.doiNeuDuoc(ev, _dv, function (v) { _dv = v; _vung.innerHTML = ''; veNoiDung(_d); }); } }));
      _vung.appendChild(el('div', { class: 'thanh-loc' }, loc));
      if (!_dv) { _vung.appendChild(ui.rong('🏢', 'Tài khoản chưa gắn với đơn vị nào. Nhờ quản trị thêm đơn vị đại diện trong mục Quản trị.')); return; }
      var ds = d.nhiemVu.filter(function (n) { return n.donViPhai.some(function (p) { return p.ma === _dv; }); });
      var bc = {}; d.baoCao.forEach(function (b) { if (b.donVi === _dv) bc[b.ma] = b; });
      var daNop = ds.filter(function (n) { return bc[n.maNhiemVu] && bc[n.maNhiemVu].trangThaiDuyet !== 'TRA_LAI'; }).length;
      _vung.appendChild(el('p', { class: 'phu', 'data-test': 'tien-do-nop' }, [el('strong', { text: 'Đã gửi ' + daNop + ' / ' + ds.length }), ' nhiệm vụ · ' + d.ky.tenKy + (hanChot(d) ? ' · ' + hanChot(d) : '')]));
      if (!ds.length) { _vung.appendChild(ui.rong('📭', 'Đơn vị không có nhiệm vụ nào phải báo cáo trong kỳ này.')); return; }
      // Bị trả lại, chưa gửi lên trước; cùng tình trạng thì việc chủ trì trước, rồi theo hạn.
      var thuTu = function (n) { var b = bc[n.maNhiemVu]; return !b ? 1 : b.trangThaiDuyet === 'TRA_LAI' ? 0 : b.trangThaiDuyet === 'CHO_DUYET' ? 2 : 3; };
      var phu = function (n) { return n.coQuanChuTri === _dv ? 0 : 1; }, gon = ds.length > NHIEU;
      ds.sort(function (a, b) { return thuTu(a) - thuTu(b) || phu(a) - phu(b) || String(a.thoiHanThucHien || '9').localeCompare(String(b.thoiHanThucHien || '9')); });
      if (gon) _vung.appendChild(thanhLoc());
      ds.forEach(function (n) { _vung.appendChild(veThe(n, bc[n.maNhiemVu], gon)); });
      _vung._rong = el('p', { class: 'phu', 'data-test': 'loc-rong', hidden: true, text: 'Không có nhiệm vụ nào khớp bộ lọc.' }); _vung.appendChild(_vung._rong);
      if (gon) apLoc();
      var nut = el('button', { type: 'button', class: 'nut nut-chinh', 'data-test': 'nut-gui-tat-ca', hidden: true, onclick: function () { gui(_the.filter(function (t) { return t.daSua(); }), nut); } });
      _vung.appendChild(el('div', { class: 'thanh-day' }, [nut])); _vung._nutTatCa = nut;
    }

    // Lọc chỉ ẩn, hiện thẻ nên nội dung đang gõ dở không mất.
    function thanhLoc() {
      function o(khoa, ds, nhan, test) { return ui.oChon(ds, _loc[khoa], { class: 'o-loc', 'data-test': test, 'aria-label': nhan, onchange: function (ev) { _loc[khoa] = ev.target.value; apLoc(); } }); }
      return el('div', { class: 'thanh-loc thanh-loc-nv' }, [
        el('input', { type: 'search', class: 'o-nhap o-loc o-tim', placeholder: 'Tìm theo tên hoặc mã…', 'aria-label': 'Tìm nhiệm vụ', 'data-test': 'o-tim', value: _loc.tim, oninput: function (ev) { _loc.tim = ev.target.value; apLoc(); } }),
        o('vaiTro', [['', 'Chủ trì và phối hợp'], ['Chủ trì', 'Chủ trì'], ['Phối hợp', 'Phối hợp']], 'Vai trò của đơn vị', 'loc-vai-tro'),
        o('tinhTrang', [['', 'Mọi tình trạng'], ['CHUA', 'Chưa gửi, bị trả lại'], ['CHO_DUYET', 'Chờ duyệt'], ['DA_DUYET', 'Đã duyệt']], 'Tình trạng báo cáo', 'loc-tinh-trang')]);
    }
    function apLoc() {
      var t = ui.boDau(_loc.tim).trim(), so = 0;
      _the.forEach(function (x) {
        var hien = (!t || ui.boDau(x.n.tenNhiemVu + ' ' + x.n.maNhiemVu).indexOf(t) >= 0) && (!_loc.vaiTro || x.vaiTro === _loc.vaiTro) && (!_loc.tinhTrang || x.tinhTrang === _loc.tinhTrang);
        x.form.hidden = !hien; if (hien) so++;
      });
      _vung._rong.hidden = so > 0;
    }

    function veThe(n, b, gon) {
      var chuTri = n.coQuanChuTri === _dv, ma = n.maNhiemVu;
      // Kỳ đầu chưa có báo cáo: chủ trì được điền sẵn tiến độ đang ghi ở nhiệm vụ để sửa, không phải gõ lại.
      var cu = b || {}, dsTT = _d.trangThai.filter(function (t) { return t.apDungChoLoai === 'Nhiệm vụ' && ['HUY', 'QUA_HAN', 'CHO_XAC_NHAN'].indexOf(t.maTrangThai) < 0; });
      var tt = ui.oChon([['', '— chọn —']].concat(dsTT.map(function (t) { return [t.maTrangThai, t.tenTrangThai]; })), cu.trangThai, { 'data-test': 'bc-trang-thai' });
      var pt = el('input', { class: 'o-nhap', type: 'text', inputmode: 'decimal', autocomplete: 'off', 'data-test': 'bc-phan-tram', value: cu.phanTram === undefined || cu.phanTram === '' ? '' : String(cu.phanTram).replace('.', ',') });
      var kq = el('textarea', { rows: '3', 'data-test': 'bc-ket-qua', text: cu.ketQua || '' }), vm = el('textarea', { rows: '2', 'data-test': 'bc-vuong-mac', text: cu.vuongMac || '' });
      var sp = el('input', { class: 'o-nhap', type: 'text', 'data-test': 'bc-san-pham', value: cu.sanPham || '' });
      var gia = function () { return { ma: ma, donVi: _dv, trangThai: tt.value, phanTram: pt.value, ketQua: kq.value, vuongMac: vm.value, sanPham: sp.value }; }, dau = JSON.stringify(gia());
      var nut = el('button', { type: 'submit', class: 'nut nut-phu', 'data-test': 'nut-gui', text: b ? 'Gửi lại' : 'Gửi báo cáo' });
      var the = { n: n, bc: b, vaiTro: chuTri ? 'Chủ trì' : 'Phối hợp', tinhTrang: !b || b.trangThaiDuyet === 'TRA_LAI' ? 'CHUA' : b.trangThaiDuyet, gia: gia, daSua: function () { return JSON.stringify(gia()) !== dau; } };
      var than = el('div', { hidden: !!gon }), nutMo = gon ? el('button', { type: 'button', class: 'nut nut-phu', 'data-test': 'nut-mo-the', 'aria-label': (b ? 'Xem, sửa: ' : 'Nhập báo cáo: ') + n.tenNhiemVu, text: b ? 'Xem, sửa' : 'Nhập báo cáo', onclick: function () { the.mo(); tt.focus(); } }) : null;
      the.mo = function () { than.hidden = false; if (nutMo) nutMo.hidden = true; };
      var nhan = b ? NHAN_DUYET[b.trangThaiDuyet] : ['Chưa báo cáo', null];
      var form = el('form', { class: 'the the-bao-cao', novalidate: true, 'data-test': 'the-bao-cao', 'data-ma': ma, onsubmit: function (ev) { ev.preventDefault(); gui([the], nut); }, oninput: demSua, onchange: demSua }, [
        el('div', { class: 'dau-the' }, [el('h2', { text: n.tenNhiemVu }), ui.nhanTrangThai(nhan[0], nhan[1])]),
        el('p', { class: 'phu', text: [ma, chuTri ? 'Chủ trì' : 'Phối hợp', n.soKyHieu, n.thoiHanThucHien ? 'Hạn ' + ui.ngayVN(n.thoiHanThucHien) : '', n.chuKyHan ? 'Định kỳ: ' + n.chuKyHan.toLowerCase() : ''].filter(Boolean).join(' · ') }),
        n.sanPhamDauRa ? el('p', { class: 'phu', text: 'Sản phẩm phải có: ' + n.sanPhamDauRa }) : null,
        b && b.trangThaiDuyet === 'TRA_LAI' ? el('p', { class: 'canh-bao-dong', 'data-test': 'ly-do-tra-lai' }, [el('strong', { text: 'Cần bổ sung: ' }), b.ghiChuDuyet || '(không ghi lý do)']) : null,
        nutMo, than
      ]);
      [el('div', { class: 'luoi-truong' }, [ui.truong('Trạng thái', tt, { khoa: 'trangThai', batBuoc: true }), ui.truong('Phần trăm hoàn thành', pt, { khoa: 'phanTram', batBuoc: true })]),
        ui.truong('Kết quả trong kỳ', kq, { khoa: 'ketQua', batBuoc: true }), ui.truong('Vướng mắc, kiến nghị', vm, { khoa: 'vuongMac' }), ui.truong('Sản phẩm (số văn bản, tên tài liệu)', sp, { khoa: 'sanPham' }),
        el('div', { class: 'hang-nut' }, [nut, HTTD3.minhChung.nut(b ? 'BaoCaoNhiemVu' : 'NhiemVu', b ? b.maBanGhi : ma, n.tenNhiemVu), b ? el('button', { type: 'button', class: 'nut-lien-ket', text: 'Xem các lần gửi trước', onclick: function () { moLichSu(b, n); } }) : null, b ? el('span', { class: 'phu', text: 'Gửi lúc ' + ui.gioVN(b.thoiDiem) }) : null])
      ].forEach(function (x) { than.appendChild(x); });
      tt.addEventListener('change', function () { if (tt.value === 'HOAN_THANH') pt.value = '100'; else if (tt.value === 'CHUA_TRIEN_KHAI') pt.value = '0'; });
      the.form = form; _the.push(the); return form;
    }

    function demSua() {
      var n = _the.filter(function (t) { return t.daSua(); }).length, nut = _vung._nutTatCa; if (!nut) return;
      nut.hidden = n < 2; nut.textContent = 'Gửi ' + n + ' báo cáo đã điền';
    }

    function gui(ds, nut) {
      var hong = 0, cu = ds.filter(function (t) { return t.bc && t.bc.trangThaiDuyet !== 'TRA_LAI' && !t.daSua(); });
      // Gửi lại đúng bản cũ chỉ làm bản đã duyệt quay về Chờ duyệt. Bản bị trả lại thì được: có thể đơn vị chỉ bổ sung minh chứng.
      if (cu.length) { ui.thongBao('Báo cáo này chưa sửa gì so với bản đã gửi nên không gửi lại.', 'loi'); return; }
      ds.forEach(function (t) { var k = BaoCaoThuan.kiemBaoCao(t.gia(), _d.trangThai); if (ui.datLoiTruong(t.form, k.loi)) { hong++; t.mo(); } });
      if (hong) { ui.thongBao(hong + ' báo cáo còn thiếu thông tin, xem ô báo đỏ', 'loi'); return; }
      ds.forEach(function (t) { t.daGui = JSON.stringify(t.gia()); });
      ui.ban(nut, api.goiApi('baoCao.gui', { kyBaoCao: _d.ky.maKy, ds: ds.map(function (t) { return t.gia(); }) })).then(function (r) {
        var tb = 'Đã gửi ' + r.soGui + ' báo cáo, chờ duyệt' + (r.noiMuon ? ' (sau hạn chốt)' : '');
        ui.thongBao(tb, 'thanh-cong');
        return taiEm().catch(function (e) { ui.thongBao(tb + '. Màn hình chưa tải lại được: ' + e.message, 'loi'); });
      }).catch(function (e) { ds.forEach(function (t) { t.daGui = ''; }); ui.thongBao(e.message, 'loi'); });
    }
    function khoiPhuc(g) {
      var t = _the.find(function (x) { var y = x.gia(); return y.ma === g.ma && y.donVi === g.donVi; }); if (!t) return; t.mo();
      [['bc-trang-thai', g.trangThai], ['bc-phan-tram', g.phanTram], ['bc-ket-qua', g.ketQua], ['bc-vuong-mac', g.vuongMac], ['bc-san-pham', g.sanPham]].forEach(function (x) { t.form.querySelector('[data-test="' + x[0] + '"]').value = x[1]; });
    }

    function moLichSu(b, n) {
      var khung = el('div'); ui.moTamTruot('Các lần gửi trước', khung);
      ui.taiVaVe(khung, function () { return api.goiApi('baoCao.lichSu', { maBanGhi: b.maBanGhi }); }, function (r) {
        khung.appendChild(el('p', { text: n.tenNhiemVu }));
        if (!r.lichSu.length) { khung.appendChild(el('p', { class: 'phu', text: 'Mới gửi một lần, chưa có bản cũ.' })); return; }
        r.lichSu.forEach(function (x) {
          khung.appendChild(el('section', { class: 'the' }, [el('p', {}, [el('strong', { text: 'Gửi ' + ui.gioVN(x.thoiDiem) }), ' · ' + tenTT(_d, x.trangThai) + ' ' + ui.so(x.phanTram) + '%']),
            el('p', { class: 'noi-dung-chi-tieu', text: x.ketQua || '' }), x.vuongMac ? el('p', { class: 'noi-dung-chi-tieu', text: 'Vướng mắc: ' + x.vuongMac }) : null, x.ghiChuDuyet ? el('p', { class: 'phu', text: 'Ý kiến duyệt: ' + x.ghiChuDuyet }) : null]));
        });
      });
    }
    return { ve: ve, moKy: function (ky) { _ky = ky || ''; } };
  })();

  // ===== Duyệt, tổng hợp =====
  HTTD3.duyet = (function () {
    var _ky = '', _tab = '', _d, _vung, _locDV = '';
    function ve(goc) {
      goc.innerHTML = '';
      goc.appendChild(el('div', { class: 'dau-muc', 'data-test': 'man-duyet' }, [el('h1', { text: 'Duyệt, tổng hợp báo cáo kỳ' })]));
      _vung = el('div'); goc.appendChild(_vung);
      return tai();
    }
    function tai() { return ui.taiVaVe(_vung, function () { return api.goiApi('baoCao.doc', _ky ? { kyBaoCao: _ky } : {}); }, veNoiDung); }
    function duocDuyet() { return _d.toi.vaiTro.indexOf('QUANTRI') >= 0 || _d.toi.vaiTro.indexOf('KIEMDUYET') >= 0; }

    function veNoiDung(d) {
      _d = d; _vung.innerHTML = '';
      var dem = { CHO_DUYET: 0, DA_DUYET: 0, TRA_LAI: 0 }; d.baoCao.forEach(function (b) { dem[b.trangThaiDuyet]++; });
      if (!_tab) _tab = duocDuyet() ? 'CHO_DUYET' : 'TONG_HOP';
      _vung.appendChild(el('div', { class: 'thanh-loc' }, [chonKy(d, function (v) { _ky = v; tai(); }), el('span', { class: 'phu', text: hanChot(d) })]));
      _vung.appendChild(el('div', { class: 'tab', role: 'tablist' }, [['CHO_DUYET', 'Chờ duyệt (' + dem.CHO_DUYET + ')', 'tab-cho-duyet'], ['TRA_LAI', 'Trả lại (' + dem.TRA_LAI + ')', 'tab-tra-lai'], ['DA_DUYET', 'Đã duyệt (' + dem.DA_DUYET + ')', 'tab-da-duyet'], ['TONG_HOP', 'Tổng hợp', 'tab-tong-hop']].map(function (t) {
        return el('button', { type: 'button', role: 'tab', 'aria-selected': _tab === t[0] ? 'true' : 'false', 'data-test': t[2], text: t[1], onclick: function () { _tab = t[0]; veNoiDung(_d); } });
      })));
      if (_tab === 'TONG_HOP') veTongHop(); else veDanhSach(_tab);
    }

    function veDanhSach(loai) {
      var nv = {}; _d.nhiemVu.forEach(function (n) { nv[n.maNhiemVu] = n; });
      var ds = _d.baoCao.filter(function (b) { return b.trangThaiDuyet === loai; }).sort(function (a, b) { return a.donVi === b.donVi ? String(a.ma).localeCompare(b.ma) : String(a.donVi).localeCompare(b.donVi); });
      if (!ds.length) { _vung.appendChild(ui.rong(loai === 'CHO_DUYET' ? '🎉' : '📭', loai === 'CHO_DUYET' ? 'Không còn báo cáo nào chờ duyệt.' : 'Không có báo cáo nào ở mục này.')); return; }
      var chon = {}, sua = duocDuyet() && loai === 'CHO_DUYET', nutD, nutT, tat;
      function capNhat() { var n = Object.keys(chon).length; nutD.disabled = nutT.disabled = !n; nutD.textContent = n ? 'Duyệt ' + n + ' báo cáo' : 'Duyệt'; tat.checked = n === ds.length; }
      if (sua) {
        nutD = el('button', { type: 'button', class: 'nut nut-chinh', 'data-test': 'nut-duyet', text: 'Duyệt', disabled: true, onclick: function () { guiDuyet('DUYET', '', nutD); } });
        nutT = el('button', { type: 'button', class: 'nut nut-phu', 'data-test': 'nut-tra-lai', text: 'Trả lại…', disabled: true, onclick: function () {
          ui.hoiLyDo('Trả lại ' + Object.keys(chon).length + ' báo cáo', 'Đơn vị thấy lý do này ở màn Báo cáo kỳ và qua email (nếu đã bật email).', 'Trả lại', function (lyDo) { return guiDuyet('TRA_LAI', lyDo); }, 'nut-xac-nhan-tra-lai');
        } });
        tat = el('input', { type: 'checkbox', 'data-test': 'chon-tat-ca', onchange: function () { chon = {}; if (tat.checked) ds.forEach(function (b) { chon[b.maBanGhi] = b.thoiDiem; }); _vung.querySelectorAll('[data-test="muc-duyet"] input').forEach(function (i) { i.checked = tat.checked; }); capNhat(); } });
        _vung.appendChild(el('div', { class: 'hang-nut hang-dinh' }, [el('label', { class: 'chon-tat' }, [tat, ' Chọn tất cả']), nutD, nutT]));
      }
      ds.forEach(function (b) {
        var n = nv[b.ma] || { tenNhiemVu: b.ma };
        _vung.appendChild(el('article', { class: 'the muc-duyet', 'data-test': 'muc-duyet', 'data-ma': b.ma }, [
          el('label', { class: 'dau-the' }, [sua ? el('input', { type: 'checkbox', 'aria-label': 'Chọn báo cáo ' + b.ma, onchange: function (ev) { if (ev.target.checked) chon[b.maBanGhi] = b.thoiDiem; else delete chon[b.maBanGhi]; capNhat(); } }) : null, el('span', { class: 'ten-the', text: n.tenNhiemVu })]),
          el('p', { class: 'phu', text: [b.ma, tenDV(_d, b.donVi) + ' (' + String(b.vaiTroDonVi || '').toLowerCase() + ')', 'gửi ' + ui.gioVN(b.thoiDiem)].join(' · ') }),
          el('p', {}, [ui.nhanTrangThai(tenTT(_d, b.trangThai) + (b.phanTram === '' || b.phanTram === undefined ? '' : ' · ' + ui.so(b.phanTram) + '%'), b.trangThai === 'HOAN_THANH' ? 'xanh' : null)]),
          b.ketQua ? el('p', { class: 'noi-dung-chi-tieu', text: b.ketQua }) : null, b.vuongMac ? el('p', { class: 'noi-dung-chi-tieu' }, [el('strong', { text: 'Vướng mắc: ' }), b.vuongMac]) : null, b.sanPham ? el('p', { class: 'phu', text: 'Sản phẩm: ' + b.sanPham }) : null,
          el('p', { class: 'hang-lien-ket' }, [HTTD3.minhChung.nut('NhiemVu', b.ma, n.tenNhiemVu)]),
          b.ghiChuDuyet ? el('p', { class: 'phu', text: 'Ý kiến: ' + b.ghiChuDuyet }) : null, b.nguoiDuyet ? el('p', { class: 'phu', text: (loai === 'DA_DUYET' ? 'Duyệt ' : 'Trả lại ') + ui.gioVN(b.thoiDiemDuyet) }) : null
        ]));
      });
      function guiDuyet(qd, lyDo, nut) {
        // Gửi kèm thời điểm của từng bản đang xem: đơn vị đã gửi lại bản khác thì máy chủ không xử lý, trả ở daDoi.
        var p = api.goiApi('baoCao.duyet', { ds: Object.keys(chon), quyetDinh: qd, ghiChu: lyDo, thoiDiem: chon }).then(function (r) {
          var doi = (r.daDoi || []).length;
          ui.thongBao((doi ? doi + ' báo cáo vừa được đơn vị gửi lại nên chưa xử lý, xem bản mới bên dưới. ' : '') + (qd === 'DUYET' ? 'Đã duyệt ' : 'Đã trả lại ') + r.soXuLy + ' báo cáo' + (r.ketThuc.length ? '; ' + r.ketThuc.length + ' nhiệm vụ chuyển sang Hoàn thành' : '') + (r.soThu ? '; đã gửi ' + r.soThu + ' email' : '') + (r.boQua.length ? '; bỏ qua ' + r.boQua.length + ' báo cáo đã được xử lý trước đó' : ''), doi ? 'loi' : 'thanh-cong');
          return tai();
        });
        return nut ? ui.ban(nut, p).catch(function (e) { ui.thongBao(e.message, 'loi'); }) : p;
      }
    }

    function veTongHop() {
      var th = {}; _d.tongHop.forEach(function (t) { th[t.ma] = t; });
      var bc = {}; _d.baoCao.forEach(function (b) { if (b.trangThaiDuyet !== 'TRA_LAI') bc[b.ma + '|' + b.donVi] = b; });
      // Theo đơn vị: phải nộp, đã nộp, còn thiếu.
      var dv = {};
      _d.nhiemVu.forEach(function (n) { n.donViPhai.forEach(function (p) { var o = dv[p.ma] = dv[p.ma] || { phai: 0, da: 0 }; o.phai++; if (bc[n.maNhiemVu + '|' + p.ma]) o.da++; }); });
      var dsDV = Object.keys(dv).sort(function (a, b) { return (dv[b].phai - dv[b].da) - (dv[a].phai - dv[a].da) || a.localeCompare(b); });
      var tongPhai = dsDV.reduce(function (a, m) { return a + dv[m].phai; }, 0), tongDa = dsDV.reduce(function (a, m) { return a + dv[m].da; }, 0);
      _vung.appendChild(el('div', { class: 'luoi-o-so' }, [ui.oSo('Nhiệm vụ trong kỳ', _d.nhiemVu.length), ui.oSo('Báo cáo đã nhận', tongDa + ' / ' + tongPhai), ui.oSo('Đơn vị nộp đủ', dsDV.filter(function (m) { return dv[m].da === dv[m].phai; }).length + ' / ' + dsDV.length), ui.oSo('Đơn vị còn thiếu', dsDV.filter(function (m) { return dv[m].da < dv[m].phai; }).length, 'chu-y')]));
      _vung.appendChild(el('section', { class: 'the' }, [el('h2', { text: 'Theo đơn vị' }), dsDV.length ? ui.bangThe(['Đơn vị', 'Phải báo cáo', 'Đã gửi', 'Còn thiếu', ''], dsDV.map(function (m) {
        var o = dv[m]; return [tenDV(_d, m), o.phai, o.da, o.phai - o.da ? ui.nhanTrangThai(String(o.phai - o.da), 'do') : ui.nhanTrangThai('Đủ', 'xanh'), el('button', { type: 'button', class: 'nut-lien-ket', 'aria-pressed': _locDV === m ? 'true' : 'false', text: _locDV === m ? 'Bỏ lọc' : 'Xem nhiệm vụ', onclick: function () { _locDV = _locDV === m ? '' : m; veNoiDung(_d); } })];
      }), { 'data-test': 'bang-don-vi' }) : el('p', { class: 'phu', text: 'Chưa có nhiệm vụ trong kỳ.' })]));
      var ds = _d.nhiemVu.filter(function (n) { return !_locDV || n.donViPhai.some(function (p) { return p.ma === _locDV; }); });
      _vung.appendChild(el('section', { class: 'the' }, [el('h2', { text: 'Theo nhiệm vụ' + (_locDV ? ' · ' + tenDV(_d, _locDV) : '') }), ui.bangThe(['Nhiệm vụ', 'Chủ trì', 'Đã / phải', 'Chưa báo cáo', 'Tiến độ chung', 'Kết quả ghép'], ds.map(function (n) {
        var t = th[n.maNhiemVu] || { soDonViDaBC: 0, soDonViPhaiBC: n.donViPhai.length, donViChuaBC: n.donViPhai.map(function (p) { return tenDV(_d, p.ma); }).join(', ') };
        return [el('span', {}, [n.tenNhiemVu, el('span', { class: 'phu', text: ' (' + n.maNhiemVu + ')' })]), n.coQuanChuTri ? tenDV(_d, n.coQuanChuTri) : '—', t.soDonViDaBC + '/' + t.soDonViPhaiBC, t.donViChuaBC || '—',
          t.phanTramChung === '' || t.phanTramChung === undefined ? '—' : ui.nhanTrangThai(ui.so(t.phanTramChung) + '% · ' + tenTT(_d, t.trangThaiChung), t.phanTramChung >= 80 ? 'xanh' : t.phanTramChung >= 50 ? 'vang' : 'do'), el('span', { class: 'noi-dung-chi-tieu', text: [t.ketQuaGhep, t.vuongMacGhep ? 'Vướng mắc:\n' + t.vuongMacGhep : ''].filter(Boolean).join('\n') || '—' })];
      }), { 'data-test': 'bang-tong-hop' })]));
    }
    return { ve: ve };
  })();
})();
