// so-lieu.js — giai đoạn 3: màn "Số liệu kỳ" (nhập, tiến độ, phân công, Excel) và màn "Theo dõi chỉ tiêu" (so với ngưỡng).
// Kiểm tra và tính giá trị bằng SoLieuThuan, cùng mã với máy chủ.
window.HTTD3 = window.HTTD3 || {};
(function () {
  var ui = HTTD3.ui, api = HTTD3.api, el = ui.el, S = function () { return window.SoLieuThuan; };
  function rong(v) { return v === undefined || v === null || String(v).trim() === ''; }
  function boDau(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
  function tenDV(d, ma) { var x = d.donVi.find(function (v) { return v.maDonVi === ma; }); return x ? x.tenVietTat || ma : ma; }
  function giaTriChu(gt, dv) { return rong(gt) ? '—' : ui.so(gt) + (dv ? (dv === '%' ? '%' : ' ' + dv) : ''); }
  function chonKy(d, khiDoi) {
    var ds = d.dsKy.slice().sort(function (a, b) { return a.denNgay < b.denNgay ? 1 : a.denNgay > b.denNgay ? -1 : 0; });
    return ui.oChon(ds.map(function (k) { return [k.maKy, k.tenKy]; }), d.ky.maKy, { class: 'o-loc', 'data-test': 'chon-ky', 'aria-label': 'Kỳ báo cáo', onchange: function (ev) { ui.doiNeuDuoc(ev, d.ky.maKy, khiDoi); } });
  }
  function hanChot(ky, homNay) { return ky.hanChot ? 'Hạn chốt ' + ui.ngayVN(ky.hanChot) + (homNay > ky.hanChot ? ' (đã qua, vẫn nhận)' : '') : ''; }

  // ===== Số liệu kỳ =====
  HTTD3.soLieuKy = (function () {
    var _ky = '', _tab = '', _dm = '', _d, _vung, _the = [], _nutTatCa;
    function duocSua() { var v = _d.toi.vaiTro; return v.indexOf('QUANTRI') >= 0 || v.indexOf('CHUYENVIEN') >= 0; }
    function duocNhap() { return duocSua() || _d.toi.vaiTro.indexOf('DONVI') >= 0; }
    function ve(goc) {
      goc.innerHTML = '';
      goc.appendChild(el('div', { class: 'dau-muc', 'data-test': 'man-so-lieu-ky' }, [el('h1', { text: 'Số liệu chỉ tiêu theo kỳ' })]));
      _vung = el('div'); goc.appendChild(_vung); return tai();
    }
    function goi() { return api.goiApi('soLieu.doc', _ky ? { kyBaoCao: _ky } : {}); }
    function tai() { return ui.taiVaVe(_vung, goi, veNoiDung); }
    // Đọc lại mà không xóa màn đang xem (sau khi lưu). Chụp nội dung đang gõ dở NGAY trước khi vẽ lại, nên gõ tiếp trong lúc chờ không mất;
    // khớp theo đầu mối và chỉ tiêu nên không đổ nhầm sang đầu mối khác.
    function taiEm() {
      var ky = _ky;
      return goi().then(function (d) {
        if (ky !== _ky || !_vung.isConnected) return;
        var giu = dangDo().map(function (t) { return t.gia(); }); veNoiDung(d); giu.forEach(khoiPhuc);
      });
    }
    function dangDo() { return _the.filter(function (t) { return t.daSua() && JSON.stringify(t.gia()) !== t.daGui; }); }
    function chuaGui() { var n = _vung.isConnected ? dangDo().length : 0; return n ? n + ' số liệu đã điền chưa gửi.' : ''; }
    function khoiPhuc(g) {
      var t = _the.find(function (x) { var y = x.gia(); return y.maChiTieu === g.maChiTieu && y.maDauMoi === g.maDauMoi; }); if (!t) return;
      [['sl-tu', g.tuSo], ['sl-mau', g.mauSo], ['sl-truc-tiep', g.giaTri], ['sl-nguon', g.nguonSoLieu], ['sl-ghi-chu', g.ghiChu], ['sl-ly-do', g.lyDo]].forEach(function (x) { var o = t.form.querySelector('[data-test="' + x[0] + '"]'); if (o) o.value = x[1]; });
      t.form.dispatchEvent(new Event('input'));
    }

    function veNoiDung(d) {
      _d = d; _vung.innerHTML = ''; _the = []; _nutTatCa = null; ui.datChuaLuu(chuaGui);
      var tab = [];
      if (duocNhap()) tab.push(['NHAP', 'Nhập số liệu', 'tab-nhap']);
      if (!BaoCaoChiDonVi()) tab.push(['TIEN_DO', 'Tiến độ, tổng hợp', 'tab-tien-do']);
      if (duocSua()) tab.push(['EXCEL', 'Nhập từ Excel', 'tab-excel'], ['PHAN_CONG', 'Phân công', 'tab-phan-cong']);
      if (!tab.some(function (t) { return t[0] === _tab; })) _tab = tab.length ? tab[0][0] : '';
      _vung.appendChild(el('div', { class: 'thanh-loc' }, [chonKy(d, function (v) { _ky = v; tai(); }), el('span', { class: 'phu', text: hanChot(d.ky, d.homNay) })]));
      if (tab.length > 1) _vung.appendChild(el('div', { class: 'tab', role: 'tablist' }, tab.map(function (t) { return el('button', { type: 'button', role: 'tab', 'data-test': t[2], 'aria-selected': _tab === t[0] ? 'true' : 'false', text: t[1], onclick: function () { if (_tab === t[0] || !ui.choRoi()) return; _tab = t[0]; veNoiDung(_d); } }); })));
      ({ NHAP: veNhap, TIEN_DO: veTienDo, EXCEL: veExcel, PHAN_CONG: vePhanCong }[_tab] || function () { _vung.appendChild(ui.rong('📊', 'Chưa có nội dung cho tài khoản của bạn.')); })();
    }
    function BaoCaoChiDonVi() { return _d.toi.vaiTro.every(function (v) { return v === 'DONVI'; }); }
    function chiTieuCua(p) { return { maChiTieu: p.maChiTieu, donViTinh: p.donViTinh, heSoNhan: p.heSo }; }   // heSo đã được máy chủ tính sẵn
    function phaiThu() { return _d.phanCong.filter(function (p) { return p.thuocKy; }); }

    // ----- Nhập -----
    function veNhap() {
      var co = {}; phaiThu().forEach(function (p) { p.dauMoi.forEach(function (m) { co[m] = 1; }); });
      var cua = _d.toi.danhSachDonVi, ds = duocSua() ? Object.keys(co).sort() : cua.filter(function (m) { return co[m]; });
      if (!ds.length) { _vung.appendChild(ui.rong('📭', duocSua() ? 'Chưa có chỉ tiêu nào được phân công nhập số liệu trong kỳ này. Mở thẻ "Phân công" để thêm.' : 'Đơn vị không có chỉ tiêu nào phải nhập trong kỳ này.')); return; }
      if (ds.indexOf(_dm) < 0) _dm = cua.find(function (m) { return ds.indexOf(m) >= 0; }) || ds[0];
      if (ds.length > 1) _vung.appendChild(el('div', { class: 'thanh-loc' }, [ui.oChon(ds.map(function (m) { return [m, tenDV(_d, m)]; }), _dm, { class: 'o-loc', 'data-test': 'chon-dau-moi', 'aria-label': 'Đầu mối nhập', onchange: function (ev) { ui.doiNeuDuoc(ev, _dm, function (v) { _dm = v; veNoiDung(_d); }); } })]));
      var sl = {}, truoc = {}, dsPC = phaiThu().filter(function (p) { return p.dauMoi.indexOf(_dm) >= 0; });
      _d.soLieu.forEach(function (s) { if (s.maDauMoi === _dm) sl[s.maChiTieu] = s; }); _d.kyTruoc.forEach(function (s) { if (s.maDauMoi === _dm) truoc[s.maChiTieu] = s; });
      var da = dsPC.filter(function (p) { return sl[p.maChiTieu] && !sl[p.maChiTieu].canGuiLai; }).length;
      _vung.appendChild(el('p', { class: 'phu', 'data-test': 'tien-do-nop' }, [el('strong', { text: 'Đã nộp ' + da + ' / ' + dsPC.length }), ' chỉ tiêu · ' + tenDV(_d, _dm)]));
      var bac = function (p) { var s = sl[p.maChiTieu]; return !s ? 1 : s.canGuiLai ? 0 : 2; };
      dsPC.sort(function (a, b) { return bac(a) - bac(b) || String(a.maChiTieu).localeCompare(b.maChiTieu, 'vi', { numeric: true }); });
      dsPC.forEach(function (p) { _vung.appendChild(theNhap(p, sl[p.maChiTieu], truoc[p.maChiTieu])); });
      _nutTatCa = el('button', { type: 'button', class: 'nut nut-chinh', 'data-test': 'nut-gui-tat-ca', hidden: true, onclick: function () { gui(_the.filter(function (t) { return t.daSua(); }), _nutTatCa); } });
      _vung.appendChild(el('div', { class: 'thanh-day' }, [_nutTatCa]));
    }
    function theNhap(p, s, truoc) {
      var tuMau = p.kieuNhap === 'TU_MAU', cu = s || {}, dm = _dm, chu = function (v) { return rong(v) ? '' : String(v).replace('.', ','); };
      function oSo(test, gt) { return el('input', { class: 'o-nhap', type: 'text', inputmode: 'decimal', autocomplete: 'off', 'data-test': test, value: chu(gt) }); }
      var tu = oSo('sl-tu', cu.tuSo), mau = oSo('sl-mau', cu.mauSo), gt = oSo('sl-truc-tiep', cu.giaTri), ng = el('input', { class: 'o-nhap', type: 'text', 'data-test': 'sl-nguon', value: cu.nguonSoLieu || '' }), gc = el('input', { class: 'o-nhap', type: 'text', 'data-test': 'sl-ghi-chu', value: cu.ghiChu || '' }), ld = el('input', { class: 'o-nhap', type: 'text', 'data-test': 'sl-ly-do' });
      var gia = function () { return { maChiTieu: p.maChiTieu, maDauMoi: dm, tuSo: tu.value, mauSo: mau.value, giaTri: gt.value, nguonSoLieu: ng.value, ghiChu: gc.value, lyDo: ld.value }; }, dau = JSON.stringify(gia());
      // So theo số chứ không theo chữ: "12,3450" và "12,345" là một.
      var boSo = function () { return [tu, mau, gt].map(function (o) { var n = S().docSo(o.value); return n === null ? 'chu:' + o.value : String(n); }).join('|'); }, soDau = boSo(), kqTinh = el('p', { class: 'gia-tri-tinh', 'data-test': 'sl-gia-tri' }), vungLyDo = ui.truong('Lý do sửa số đã nộp', ld, { khoa: 'lyDo', batBuoc: true }); vungLyDo.hidden = true;
      function tinh() {
        // Luôn cho thấy số hệ thống đọc được, để "1.200" và "1,2" không bị hiểu lầm mà không ai biết.
        var k = S().kiemSoLieu({ tuSo: tu.value, mauSo: mau.value, giaTri: gt.value, ghiChu: 'x' }, p, chiTieuCua(p), _d.loaiGiaTri), b = k.banGhi;
        if (k.loi.length) kqTinh.textContent = '';
        else if (tuMau) kqTinh.textContent = 'Giá trị: ' + (rong(b.giaTri) ? 'không tính (mẫu số bằng 0)' : giaTriChu(b.giaTri, p.donViTinh)) + ' (' + ui.so(b.tuSo, 6) + ' / ' + ui.so(b.mauSo, 6) + ')';
        else kqTinh.textContent = 'Hệ thống hiểu là: ' + ui.so(b.giaTri, 6) + (p.donViTinh ? (p.donViTinh === '%' ? '%' : ' ' + p.donViTinh) : '');
        vungLyDo.hidden = !(s && !s.canGuiLai && boSo() !== soDau);
        demSua();
      }
      var them = el('details', { open: !!(cu.ghiChu || cu.nguonSoLieu) }, [el('summary', { text: 'Nguồn số liệu, ghi chú' }), ui.truong('Nguồn số liệu', ng, { khoa: 'nguonSoLieu' }), ui.truong('Ghi chú', gc, { khoa: 'ghiChu' })]);
      var nut = el('button', { type: 'submit', class: 'nut nut-phu', 'data-test': 'nut-gui-so-lieu', text: s ? 'Lưu thay đổi' : 'Gửi số liệu' }), the = { gia: gia, p: p, coCu: !!s && !s.canGuiLai, doiSo: function () { return boSo() !== soDau; }, daSua: function () { return JSON.stringify(gia()) !== dau; } };
      var form = el('form', { class: 'the', novalidate: true, 'data-test': 'the-so-lieu', 'data-ma': p.maChiTieu, oninput: tinh, onsubmit: function (ev) { ev.preventDefault(); gui([the], nut); } }, [
        el('div', { class: 'dau-the' }, [el('h2', { text: p.tenChiTieu }), s ? (s.canGuiLai ? ui.nhanTrangThai('Cần gửi lại', 'do') : ui.nhanTrangThai('Đã nộp', 'xanh')) : ui.nhanTrangThai('Chưa nộp', null)]),
        el('p', { class: 'phu', text: [p.maChiTieu, truoc ? _d.tenKyTruoc + ': ' + (tuMau ? ui.so(truoc.tuSo) + '/' + ui.so(truoc.mauSo) + ' = ' : '') + giaTriChu(truoc.giaTri, p.donViTinh) : ''].filter(Boolean).join(' · ') }),
        s && s.canGuiLai ? el('p', { class: 'canh-bao-dong' }, [el('strong', { text: 'Cần gửi lại: ' }), s.lyDoGuiLai || '']) : null, p.ghiChuBieuMau ? el('p', { class: 'goi-y', text: p.ghiChuBieuMau }) : null,
        tuMau ? el('div', { class: 'luoi-truong' }, [ui.truong(p.cauHoiTuSo || 'Tử số', tu, { khoa: 'tuSo', batBuoc: true }), ui.truong(p.cauHoiMauSo || 'Mẫu số', mau, { khoa: 'mauSo', batBuoc: true })]) : ui.truong((p.cauHoiTuSo || 'Giá trị') + (p.donViTinh ? ' (' + p.donViTinh + ')' : ''), gt, { khoa: 'giaTri', batBuoc: true }),
        kqTinh, vungLyDo, them,
        el('div', { class: 'hang-nut' }, [nut, s ? HTTD3.minhChung.nut('SoLieuChiTieu', s.maBanGhi, p.tenChiTieu) : null, s ? el('button', { type: 'button', class: 'nut-lien-ket', text: 'Lịch sử', onclick: function () { moLichSu(s, p); } }) : null, s ? el('span', { class: 'phu', text: (s.nguoiNhap ? s.nguoiNhap + ' · ' : '') + ui.gioVN(s.thoiDiemGhiNhan) }) : null])]);
      the.form = form; the.them = them; _the.push(the); if (s) tinh(); return form;
    }
    function demSua() { if (!_nutTatCa) return; var n = _the.filter(function (t) { return t.daSua(); }).length; _nutTatCa.hidden = n < 2; _nutTatCa.textContent = 'Gửi ' + n + ' số liệu đã điền'; }
    function gui(ds, nut) {
      var hong = 0;
      ds.forEach(function (t) {
        var g = t.gia(), k = S().kiemSoLieu(g, t.p, chiTieuCua(t.p), _d.loaiGiaTri).loi;
        if (!k.length && t.coCu && t.doiSo() && !g.lyDo.trim()) k = [{ khoa: 'lyDo', thongBao: 'Số này đã nộp; ghi lý do sửa' }];
        if (k.some(function (l) { return l.khoa === 'ghiChu'; })) t.them.open = true;
        if (ui.datLoiTruong(t.form, k)) hong++;
      });
      if (hong) { ui.thongBao(hong + ' chỉ tiêu cần xem lại, ở ô báo đỏ', 'loi'); return; }
      ds.forEach(function (t) { t.daGui = JSON.stringify(t.gia()); });
      ui.ban(nut, api.goiApi('soLieu.gui', { kyBaoCao: _d.ky.maKy, ds: ds.map(function (t) { return t.gia(); }), cachNhap: _d.toi.danhSachDonVi.indexOf(_dm) >= 0 ? 'Web app' : 'Thủ công' })).then(function (r) {
        var tb = r.soThem + r.soSua ? 'Đã ghi ' + (r.soThem + r.soSua) + ' số liệu' : 'Số liệu không đổi';
        ui.thongBao(tb, 'thanh-cong');
        return taiEm().catch(function (e) { ui.thongBao(tb + '. Màn hình chưa tải lại được: ' + e.message, 'loi'); });
      }).catch(function (e) { ds.forEach(function (t) { t.daGui = ''; }); ui.thongBao(e.message, 'loi'); });
    }
    function moLichSu(s, p) {
      var khung = el('div'); ui.moTamTruot('Lịch sử số liệu', khung);
      ui.taiVaVe(khung, function () { return api.goiApi('soLieu.lichSu', { maBanGhi: s.maBanGhi }); }, function (r) {
        khung.appendChild(el('p', { text: p.tenChiTieu + ' · ' + tenDV(_d, s.maDauMoi) }));
        if (!r.lichSu.length) { khung.appendChild(el('p', { class: 'phu', text: 'Số này chưa bị sửa lần nào.' })); return; }
        khung.appendChild(ui.bangThe(['Thay lúc', 'Số cũ', 'Người sửa', 'Lý do'], r.lichSu.map(function (x) { return [ui.gioVN(x.thoiDiemBiThayThe), (rong(x.mauSo) ? '' : ui.so(x.tuSo) + '/' + ui.so(x.mauSo) + ' = ') + giaTriChu(x.giaTri, p.donViTinh), x.nguoiThayThe || '', x.lyDo || '']; })));
      });
    }

    // ----- Tiến độ, tổng hợp -----
    function veTienDo() {
      var ds = phaiThu(), th = {}, thieu = {}; _d.tongHop.forEach(function (t) { th[t.maChiTieu] = t; });
      if (!ds.length) { _vung.appendChild(ui.rong('📭', 'Kỳ này chưa có chỉ tiêu nào phải thu số liệu.')); return; }
      var phai = 0, da = 0, du = 0; ds.forEach(function (p) { var t = th[p.maChiTieu]; phai += t.dauMoiPhaiNop; da += t.dauMoiDaNop; if (t.dauMoiPhaiNop && t.dauMoiDaNop === t.dauMoiPhaiNop) du++; t.chuaNop.forEach(function (m) { (thieu[m] = thieu[m] || []).push(p); }); });
      var dsThieu = Object.keys(thieu).sort(function (a, b) { return thieu[b].length - thieu[a].length || a.localeCompare(b); });
      _vung.appendChild(el('div', { class: 'luoi-o-so' }, [ui.oSo('Chỉ tiêu thu trong kỳ', ds.length), ui.oSo('Đủ số liệu', du + ' / ' + ds.length), ui.oSo('Số liệu đã nhận', da + ' / ' + phai), ui.oSo('Đầu mối còn thiếu', dsThieu.length, dsThieu.length ? 'chu-y' : null)]));
      _vung.appendChild(el('section', { class: 'the' }, [el('h2', { text: 'Tổng hợp toàn xã' }), ui.bangThe(['Chỉ tiêu', 'Giá trị', 'Tử số / mẫu số', 'Đã nộp', 'Tình trạng', ''], ds.map(function (p) {
        var t = th[p.maChiTieu];
        return [el('span', {}, [p.tenChiTieu, el('span', { class: 'phu', text: ' (' + p.maChiTieu + ')' })]), el('strong', { text: giaTriChu(t.giaTriToanXa, t.donViTinh) }), rong(t.tongMauSo) ? '—' : ui.so(t.tongTuSo) + ' / ' + ui.so(t.tongMauSo), t.dauMoiDaNop + '/' + t.dauMoiPhaiNop,
          ui.nhanTrangThai(t.trangThaiThuThap, t.trangThaiThuThap === 'Đủ' ? 'xanh' : t.dauMoiDaNop ? 'vang' : 'do'), el('button', { type: 'button', class: 'nut-lien-ket', text: 'Xem từng đầu mối', onclick: function () { moDauMoi(p); } })];
      }), { 'data-test': 'bang-tong-hop-ct' })]));
      if (dsThieu.length) _vung.appendChild(el('section', { class: 'the' }, [el('h2', { text: 'Đầu mối còn thiếu số liệu' }), ui.bangThe(['Đầu mối', 'Còn thiếu', ''], dsThieu.map(function (m) {
        var tin = 'Kính gửi ' + ((_d.donVi.find(function (x) { return x.maDonVi === m; }) || {}).tenDayDu || m) + ', đề nghị đơn vị gửi số liệu ' + _d.ky.tenKy + ' của ' + thieu[m].length + ' chỉ tiêu: ' + thieu[m].map(function (p, i) { return (i + 1) + ') ' + p.tenChiTieu; }).join('; ') + '.' + (_d.ky.hanChot ? ' Hạn chốt: ' + ui.ngayVN(_d.ky.hanChot) + '.' : '') + ' Trân trọng cảm ơn.';
        return [tenDV(_d, m), thieu[m].length + ' chỉ tiêu', duocSua() ? el('button', { type: 'button', class: 'nut-lien-ket', text: 'Sao chép tin nhắn', onclick: function () { ui.saoChep(tin, 'Đã sao chép tin nhắc ' + tenDV(_d, m)); } }) : ''];
      }), { 'data-test': 'bang-thieu' })]));
    }
    function moDauMoi(p) {
      var sl = {}; _d.soLieu.forEach(function (s) { if (s.maChiTieu === p.maChiTieu) sl[s.maDauMoi] = s; });
      ui.moTamTruot('Số liệu từng đầu mối', el('div', {}, [el('p', { text: p.tenChiTieu + ' · ' + _d.ky.tenKy }), ui.bangThe(['Đầu mối', 'Giá trị', 'Tử số / mẫu số', 'Ghi chú', ''], p.dauMoi.map(function (m) {
        var s = sl[m]; if (!s) return [tenDV(_d, m), ui.nhanTrangThai('Chưa nộp', null), '', '', ''];
        return [tenDV(_d, m), s.canGuiLai ? ui.nhanTrangThai('Chờ gửi lại', 'do') : giaTriChu(s.giaTri, p.donViTinh), rong(s.mauSo) ? '' : ui.so(s.tuSo) + ' / ' + ui.so(s.mauSo), [s.canGuiLai ? 'Lý do: ' + s.lyDoGuiLai : '', s.ghiChu, s.nguonSoLieu ? 'Nguồn: ' + s.nguonSoLieu : ''].filter(Boolean).join(' · '),
          el('span', { class: 'hang-lien-ket' }, [duocSua() && !s.canGuiLai ? el('button', { type: 'button', class: 'nut-lien-ket', text: 'Yêu cầu gửi lại', onclick: function () {
            ui.hoiLyDo('Yêu cầu ' + tenDV(_d, m) + ' gửi lại', 'Số này không tính vào tổng hợp cho đến khi đầu mối gửi lại.', 'Gửi yêu cầu', function (lyDo) { return api.goiApi('soLieu.yeuCauGuiLai', { ds: [s.maBanGhi], lyDo: lyDo }).then(function () { ui.thongBao('Đã yêu cầu ' + tenDV(_d, m) + ' gửi lại', 'thanh-cong'); return taiEm(); }); });
          } }) : null, el('button', { type: 'button', class: 'nut-lien-ket', text: 'Lịch sử', onclick: function () { moLichSu(s, p); } })])];
      }), { 'data-test': 'chi-tiet-so-lieu' })]));
    }

    // ----- Phân công -----
    function vePhanCong() {
      _vung.appendChild(el('div', { class: 'hang-nut' }, [el('button', { type: 'button', class: 'nut nut-chinh', 'data-test': 'nut-them-phan-cong', text: '➕ Phân công chỉ tiêu', onclick: function () { moPhanCong(null); } })]));
      if (!_d.phanCong.length) { _vung.appendChild(ui.rong('🗂️', 'Chưa phân công chỉ tiêu nào. Mỗi chỉ tiêu cần biết ai nhập và cách cộng.')); return; }
      _vung.appendChild(ui.bangThe(['Chỉ tiêu', 'Nhóm đầu mối', 'Số đầu mối', 'Cách tổng hợp', 'Chu kỳ', ''], _d.phanCong.map(function (p) {
        var lech = !rong(p.soDauMoiPhaiNop) && Number(p.soDauMoiPhaiNop) !== p.dauMoi.length;
        return [el('span', {}, [p.tenChiTieu, el('span', { class: 'phu', text: ' (' + p.maChiTieu + ')' })]), p.nhomDauMoiNhap.map(function (n) { return TEN_NHOM[n] || n; }).join(', '), lech ? ui.nhanTrangThai(p.dauMoi.length + ' (hồ sơ ghi ' + p.soDauMoiPhaiNop + ')', 'vang') : p.dauMoi.length, p.cachTongHop || '', p.chuKyBaoCao || 'Mọi kỳ',
          el('span', { class: 'hang-lien-ket' }, [el('button', { type: 'button', class: 'nut-lien-ket', text: 'Sửa', onclick: function () { moPhanCong(p); } }), el('button', { type: 'button', class: 'nut-lien-ket', text: 'Ngừng', onclick: function () {
            ui.hoiLyDo('Ngừng thu số liệu', p.tenChiTieu + '. Số liệu đã nộp vẫn được giữ.', 'Ngừng', function (lyDo) { return api.goiApi('soLieu.ngungPhanCong', { maPhanCong: p.maPhanCong, lyDo: lyDo }).then(taiEm); });
          } })])];
      }), { 'data-test': 'bang-phan-cong' }));
    }
    var TEN_NHOM = { DV: 'Đơn vị thuộc xã', TH: 'Trường học', AP: 'Ấp', XA: 'Phòng Văn hóa – Xã hội nhập' };
    function moPhanCong(p) {
      var co = {}; _d.phanCong.forEach(function (x) { co[x.maChiTieu] = 1; });
      var ct = ui.oChon([['', '— chọn chỉ tiêu chuẩn —']].concat(_d.chiTieu.filter(function (c) { return !co[c.maChiTieu]; }).map(function (c) { return [c.maChiTieu, c.maChiTieu + ' — ' + c.tenChiTieu]; })), '', { 'data-test': 'pc-chi-tieu' });
      var nhom = el('div', { class: 'nhom-chon-dv', 'data-test': 'pc-nhom', role: 'group' }, Object.keys(TEN_NHOM).map(function (n) { return el('label', { class: 'chon-tat' }, [el('input', { type: 'checkbox', value: n, checked: !!(p && p.nhomDauMoiNhap.indexOf(n) >= 0) }), ' ' + TEN_NHOM[n]]); }));
      var cach = ui.oChon([['', '— chọn —'], [S().TU_MAU, 'Cộng tử số ÷ cộng mẫu số (tỷ lệ)'], [S().CONG_DON, 'Cộng dồn (số lượng)'], [S().TRUC_TIEP, 'Một đầu mối nhập thẳng kết quả']], p ? p.cachTongHop : '', { 'data-test': 'pc-cach' });
      var hTu = el('input', { class: 'o-nhap', type: 'text', value: p ? p.cauHoiTuSo || '' : '' }), hMau = el('input', { class: 'o-nhap', type: 'text', value: p ? p.cauHoiMauSo || '' : '' }), dvt = el('input', { class: 'o-nhap', type: 'text', 'data-test': 'pc-don-vi-tinh', value: p ? p.donViTinh || '' : '' }), gc = el('input', { class: 'o-nhap', type: 'text', value: p ? p.ghiChuBieuMau || '' : '' });
      ct.addEventListener('change', function () { var c = _d.chiTieu.find(function (x) { return x.maChiTieu === ct.value; }) || {}; if (!hTu.value) hTu.value = c.dinhNghiaTuSo || ''; if (!hMau.value) hMau.value = c.dinhNghiaMauSo || ''; if (!dvt.value) dvt.value = c.donViTinh || ''; });
      var loi = el('p', { class: 'loi', role: 'alert' }), nut = el('button', { type: 'submit', class: 'nut nut-chinh', 'data-test': 'nut-luu-phan-cong', text: 'Lưu' });
      var form = el('form', { class: 'bieu-mau', novalidate: true, onsubmit: function (ev) {
        ev.preventDefault(); loi.textContent = '';
        var b = { nhomDauMoiNhap: Array.prototype.map.call(nhom.querySelectorAll('input:checked'), function (i) { return i.value; }), cachTongHop: cach.value, cauHoiTuSo: hTu.value.trim(), cauHoiMauSo: hMau.value.trim(), donViTinh: dvt.value.trim(), ghiChuBieuMau: gc.value.trim() }, ds = [];
        if (!p) { b.maChiTieu = ct.value; if (!ct.value) ds.push({ khoa: 'maChiTieu', thongBao: 'Chọn chỉ tiêu' }); }
        if (!b.nhomDauMoiNhap.length) ds.push({ khoa: 'nhomDauMoiNhap', thongBao: 'Chọn ít nhất một nhóm' }); if (!b.cachTongHop) ds.push({ khoa: 'cachTongHop', thongBao: 'Chọn cách tổng hợp' });
        if (ui.datLoiTruong(form, ds)) return;
        ui.ban(nut, api.goiApi('soLieu.luuPhanCong', p ? { maPhanCong: p.maPhanCong, banGhi: b } : { banGhi: b })).then(function () { ui.dongTamTruot(); ui.thongBao('Đã lưu phân công', 'thanh-cong'); return taiEm(); }).catch(function (e) { loi.textContent = e.message; });
      } }, [p ? el('p', { class: 'ten-the', text: p.tenChiTieu }) : ui.truong('Chỉ tiêu', ct, { khoa: 'maChiTieu', batBuoc: true, goiY: 'Chỉ hiện chỉ tiêu chuẩn chưa phân công. Chưa thấy chỉ tiêu cần tìm thì ghép nó ở màn Bộ chỉ tiêu trước.' }), ui.truong('Ai nhập', nhom, { khoa: 'nhomDauMoiNhap', batBuoc: true }), ui.truong('Cách tổng hợp', cach, { khoa: 'cachTongHop', batBuoc: true }),
        ui.truong('Câu hỏi tử số (hoặc câu hỏi giá trị)', hTu, { khoa: 'cauHoiTuSo', goiY: 'Đơn vị đọc câu này khi nhập. Ví dụ: Số hồ sơ nộp trực tuyến trong kỳ?' }), ui.truong('Câu hỏi mẫu số', hMau, { khoa: 'cauHoiMauSo', goiY: 'Để trống nếu chỉ nhập một con số.' }), ui.truong('Đơn vị tính', dvt, { khoa: 'donViTinh' }), ui.truong('Ghi chú hiện trên biểu mẫu', gc, { khoa: 'ghiChuBieuMau' }), loi, el('div', { class: 'hang-nut' }, [nut])]);
      ui.moTamTruot(p ? 'Sửa phân công' : 'Phân công chỉ tiêu', form);
    }

    // ----- Excel -----
    var COT = ['maChiTieu', 'tenChiTieu', 'maDauMoi', 'tenDauMoi', 'tuSo', 'mauSo', 'giaTri', 'nguonSoLieu', 'ghiChu'];
    var TEN_COT = ['Mã chỉ tiêu (không sửa)', 'Tên chỉ tiêu', 'Mã đầu mối (không sửa)', 'Đầu mối', 'Tử số', 'Mẫu số', 'Giá trị (chỉ tiêu một con số)', 'Nguồn số liệu', 'Ghi chú'];
    function veExcel() {
      var kq = el('div'), oFile = el('input', { type: 'file', accept: '.xlsx', class: 'o-nhap', 'data-test': 'chon-file-so-lieu' });
      var nutTai = el('button', { type: 'button', class: 'nut nut-phu', 'data-test': 'nut-tai-bieu-mau', text: '⬇️ Tải biểu mẫu ' + _d.ky.tenKy, onclick: function () { ui.ban(nutTai, taiBieuMau()).catch(function (e) { ui.thongBao(e.message, 'loi'); }); } });
      _vung.appendChild(el('section', { class: 'the' }, [el('h2', { text: 'Bước 1. Tải biểu mẫu' }), el('p', { class: 'phu', text: 'Mỗi dòng là một chỉ tiêu của một đầu mối, đã có sẵn số đang lưu. Điền tử số và mẫu số, hoặc giá trị; dòng để trống thì bỏ qua.' }), nutTai]));
      _vung.appendChild(el('section', { class: 'the' }, [el('h2', { text: 'Bước 2. Chọn file đã điền' }), ui.truong('File số liệu (.xlsx)', oFile), kq]));
      oFile.addEventListener('change', function () {
        var f = oFile.files[0]; kq.innerHTML = ''; if (!f) return;
        docExcel(f).then(function (r) { veXemTruoc(kq, r); }).catch(function (e) { kq.innerHTML = ''; kq.appendChild(el('p', { class: 'loi', role: 'alert', text: e.message })); }); oFile.value = '';
      });
    }
    function taiBieuMau() {
      return HTTD3.nhapChiTieu.taiSheetJS().then(function (XLSX) {
        var sl = {}, dong = []; _d.soLieu.forEach(function (s) { sl[s.maChiTieu + '|' + s.maDauMoi] = s; });
        phaiThu().forEach(function (p) { p.dauMoi.forEach(function (m) { var s = sl[p.maChiTieu + '|' + m] || {}, c = function (v) { return rong(v) ? '' : String(v).replace('.', ','); }; dong.push([p.maChiTieu, p.tenChiTieu, m, tenDV(_d, m), c(s.tuSo), c(s.mauSo), p.kieuNhap === 'TU_MAU' ? '' : c(s.giaTri), s.nguonSoLieu || '', s.ghiChu || '']); }); });
        if (!dong.length) throw new Error('Kỳ này chưa có chỉ tiêu nào được phân công.');
        var ws = XLSX.utils.aoa_to_sheet([COT, TEN_COT].concat(dong)); ws['!cols'] = [16, 50, 12, 24, 12, 12, 14, 28, 28].map(function (w) { return { wch: w }; });
        // Ô số để dạng chữ: Excel không tự đổi "1.200" thành 1,2.
        for (var r = 2; r < dong.length + 2; r++) for (var c = 4; c < 7; c++) ws[XLSX.utils.encode_cell({ r: r, c: c })] = { t: 's', v: dong[r - 2][c], z: '@' };
        var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'SoLieu');
        // Ghi kỳ vào file để không tải nhầm file của kỳ khác.
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['kyBaoCao', _d.ky.maKy], ['tenKy', _d.ky.tenKy], ['', 'Không sửa trang này: hệ thống dùng để kiểm file đúng kỳ.']]), 'ThongTin'); XLSX.writeFile(wb, 'so-lieu-' + _d.ky.maKy + '.xlsx');
      });
    }
    function docExcel(f) {
      return Promise.all([HTTD3.nhapChiTieu.taiSheetJS(), f.arrayBuffer()]).then(function (x) {
        var wb; try { wb = x[0].read(new Uint8Array(x[1]), { type: 'array', dateNF: 'yyyy-mm-dd' }); } catch (e) { throw new Error('Không đọc được file Excel: ' + e.message); }
        if (!wb.Sheets.SoLieu) throw new Error('File không đúng biểu mẫu: cần sheet "SoLieu". Tải biểu mẫu ở bước 1.');
        var tt = wb.Sheets.ThongTin, kyFile = tt && tt.B1 ? String(tt.B1.v).trim() : '';
        if (kyFile && kyFile !== _d.ky.maKy) throw new Error('File này là biểu mẫu của ' + (tt.B2 ? tt.B2.v : kyFile) + ', còn màn hình đang chọn ' + _d.ky.tenKy + '. Chọn đúng kỳ ở đầu trang rồi chọn lại file.');
        var s = HTTD3.nhapChiTieu.docSheet(x[0], wb.Sheets.SoLieu, ['tuSo', 'mauSo', 'giaTri']), pc = {}, loi = [], ds = [], cu = {}, doi = 0;
        if (s.khoa.indexOf('maChiTieu') < 0 || s.khoa.indexOf('maDauMoi') < 0) throw new Error('Thiếu dòng 1 là mã cột (maChiTieu, maDauMoi…). Đừng sửa hoặc xóa dòng 1.');
        _d.phanCong.forEach(function (p) { pc[p.maChiTieu] = p; }); _d.soLieu.forEach(function (y) { cu[y.maChiTieu + '|' + y.maDauMoi] = y; });
        s.dong.forEach(function (r) {
          var b = r.banGhi, p = pc[String(b.maChiTieu || '').trim()], noi = 'Dòng ' + r.dongExcel + ': ';
          if (rong(b.tuSo) && rong(b.mauSo) && rong(b.giaTri)) return;
          if (!p) { loi.push(noi + 'chỉ tiêu "' + b.maChiTieu + '" chưa được phân công'); return; }
          if (p.dauMoi.indexOf(String(b.maDauMoi || '').trim()) < 0) { loi.push(noi + 'đầu mối "' + b.maDauMoi + '" không nhập chỉ tiêu này'); return; }
          var k = S().kiemSoLieu(b, p, chiTieuCua(p), _d.loaiGiaTri); if (k.loi.length) { loi.push(noi + k.loi.map(function (l) { return l.thongBao; }).join('; ')); return; }
          var c = cu[p.maChiTieu + '|' + String(b.maDauMoi).trim()], khac = c && ['tuSo', 'mauSo', 'giaTri'].some(function (q) { return String(rong(c[q]) ? '' : Number(c[q])) !== String(k.banGhi[q]); });
          if (khac) doi++;
          ds.push({ maChiTieu: p.maChiTieu, maDauMoi: String(b.maDauMoi).trim(), tuSo: b.tuSo, mauSo: b.mauSo, giaTri: b.giaTri, nguonSoLieu: b.nguonSoLieu, ghiChu: b.ghiChu, _gt: k.banGhi.giaTri, _p: p });
        });
        return { loi: loi, ds: ds, doi: doi };
      });
    }
    function veXemTruoc(kq, r) {
      kq.innerHTML = '';
      if (r.loi.length) kq.appendChild(el('div', { class: 'canh-bao-dong', 'data-test': 'loi-excel' }, [el('p', { text: r.loi.length + ' dòng cần sửa trong file rồi chọn lại:' }), el('ul', { class: 'ds-loi-nhap' }, r.loi.slice(0, 50).map(function (l) { return el('li', { text: l }); }))]));
      kq.appendChild(el('p', { text: r.ds.length + ' số liệu sẽ gửi vào ' + _d.ky.tenKy + (r.doi ? ', trong đó ' + r.doi + ' số khác với số đã nộp' : '') + '.' }));
      var ld = el('input', { class: 'o-nhap', type: 'text' }), loi = el('p', { class: 'loi', role: 'alert' });
      if (r.doi) kq.appendChild(ui.truong('Lý do sửa số đã nộp', ld, { khoa: 'lyDo', batBuoc: true }));
      var nut = el('button', { type: 'button', class: 'nut nut-chinh', 'data-test': 'nut-ghi-excel', text: 'Ghi vào ' + _d.ky.tenKy, disabled: !!r.loi.length || !r.ds.length, onclick: function () {
        if (r.doi && !ld.value.trim()) { ui.datLoiTruong(kq, [{ khoa: 'lyDo', thongBao: 'Ghi lý do sửa' }]); return; }
        ui.ban(nut, api.goiApi('soLieu.gui', { kyBaoCao: _d.ky.maKy, cachNhap: 'Excel', ds: r.ds.map(function (x) { var o = Object.assign({}, x, { lyDo: ld.value.trim() }); delete o._gt; delete o._p; return o; }) })).then(function (k) {
          return goi().then(function (d) { _d = d; kq.innerHTML = ''; kq.appendChild(el('p', { class: 'thanh-cong', text: 'Đã ghi ' + (k.soThem + k.soSua) + ' số liệu, ' + k.giuNguyen + ' số giữ nguyên.' })); });
        }).catch(function (e) { loi.textContent = e.message; });
      } });
      kq.appendChild(loi); kq.appendChild(el('div', { class: 'hang-nut' }, [nut]));
      if (r.ds.length) kq.appendChild(ui.bangThe(['Chỉ tiêu', 'Đầu mối', 'Giá trị'], r.ds.slice(0, 200).map(function (x) { return [x._p.tenChiTieu, tenDV(_d, x.maDauMoi), giaTriChu(x._gt, x._p.donViTinh)]; })));
    }
    return { ve: ve };
  })();

  // ===== Theo dõi chỉ tiêu =====
  HTTD3.theoDoiChiTieu = (function () {
    var _ky = '', _loc = '', _tim = '', _d, _vung;
    var TEN_CB = { LECH_NGUONG: 'Lệch ngưỡng trong cùng mốc', NHIEU_MOC: 'Nhiều mốc khác nhau', LECH_CO_QUAN: 'Lệch cơ quan chủ trì đo lường' };
    function ve(goc) {
      goc.innerHTML = '';
      goc.appendChild(el('div', { class: 'dau-muc', 'data-test': 'man-theo-doi-chi-tieu' }, [el('h1', { text: 'Theo dõi chỉ tiêu' })]));
      _vung = el('div'); goc.appendChild(_vung);
      return tai();
    }
    function tai() { return ui.taiVaVe(_vung, function () { return api.goiApi('soLieu.theoDoi', _ky ? { kyBaoCao: _ky } : {}); }, function (d) { _d = d; veTat(); }); }
    function nhomCua(x) { return x.danhGia ? { xanh: 'dat', vang: 'gan', do: 'chua' }[x.danhGia.mau] : 'thieu'; }
    function veTat() {
      _vung.innerHTML = '';
      var dem = { dat: 0, gan: 0, chua: 0, thieu: 0, canhBao: 0 }; _d.dong.forEach(function (x) { dem[nhomCua(x)]++; if (x.canhBao.length) dem.canhBao++; });
      function o(ma, nhan, muc, test) { return el('button', { type: 'button', class: 'o-so o-so-bam', 'data-test': test, 'data-muc': dem[ma] ? muc : null, 'aria-pressed': _loc === ma ? 'true' : 'false', onclick: function () { _loc = _loc === ma ? '' : ma; veTat(); } }, [el('div', { class: 'gia-tri', text: String(dem[ma]) }), el('div', { class: 'nhan', text: nhan })]); }
      _vung.appendChild(el('div', { class: 'luoi-o-so' }, [o('dat', 'Đạt ngưỡng', null, 'loc-dat'), o('gan', 'Gần đạt (80–99%)', 'chu-y', 'loc-gan'), o('chua', 'Chưa đạt (dưới 80%)', 'canh-bao', 'loc-chua'), o('thieu', 'Chưa đủ dữ liệu', null, 'loc-thieu')]));
      var tim = el('input', { class: 'o-nhap o-loc', type: 'search', placeholder: 'Tìm chỉ tiêu', 'aria-label': 'Tìm chỉ tiêu', value: _tim, oninput: function () { _tim = tim.value; veBang(); } }), khung = el('div');
      _vung.appendChild(el('div', { class: 'thanh-loc' }, [chonKy(_d, function (v) { _ky = v; tai(); }), tim, dem.canhBao ? el('label', { class: 'chon-tat' }, [el('input', { type: 'checkbox', 'data-test': 'loc-canh-bao', checked: _loc === 'canhBao', onchange: function (ev) { _loc = ev.target.checked ? 'canhBao' : ''; veTat(); } }), ' Chỉ hiện ' + dem.canhBao + ' chỉ tiêu có cảnh báo']) : null]));
      _vung.appendChild(khung); veBang();
      function veBang() {
        khung.innerHTML = '';
        var t = boDau(_tim), ds = _d.dong.filter(function (x) { return (!_loc || (_loc === 'canhBao' ? x.canhBao.length : nhomCua(x) === _loc)) && (!t || boDau(x.tenChiTieu + ' ' + x.maChiTieu).indexOf(t) >= 0); });
        if (!ds.length) { khung.appendChild(ui.rong('📭', _d.dong.length ? 'Không có chỉ tiêu nào trong nhóm này.' : 'Không có chỉ tiêu nào để theo dõi. Cần ghép chỉ tiêu có mục tiêu, hoặc phân công nhập số liệu.')); return; }
        khung.appendChild(ui.bangThe(['Chỉ tiêu', 'Giá trị kỳ', 'Ngưỡng', 'Mức đạt', 'Đánh giá', 'Lưu ý'], ds.map(function (x) {
          return [el('span', {}, [x.tenChiTieu, el('span', { class: 'phu', text: ' (' + x.maChiTieu + (x.cacBo.length ? ' · ' + x.cacBo.join(', ') : '') + ')' })]), giaTriChu(x.giaTri, x.donViTinh), x.nguong ? (/thấp/i.test(x.chieu) ? '≤ ' : '≥ ') + giaTriChu(x.nguong.so, x.donViTinh) + (x.nguong.nam ? ' (mốc ' + x.nguong.nam + ')' : '') : 'Chưa có mục tiêu',
            x.danhGia ? ui.so(x.danhGia.tyLeDat) + '%' : '—', x.danhGia ? ui.nhanTrangThai(x.danhGia.nhan, x.danhGia.mau) : ui.nhanTrangThai(rong(x.giaTri) ? x.thuThap : 'Chưa có ngưỡng', null),
            el('span', {}, [x.thuThap.indexOf('Thiếu') === 0 ? el('span', { class: 'phu', text: x.thuThap + '. ' }) : null].concat(x.canhBao.map(function (c) { return el('span', { class: 'canh-bao-nho', title: c.chiTiet, text: '⚠️ ' + TEN_CB[c.loai] + ': ' + c.chiTiet }); })))];
        }), { 'data-test': 'bang-theo-doi' }));
      }
    }
    return { ve: ve };
  })();
})();
