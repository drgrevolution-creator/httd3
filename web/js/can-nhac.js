// can-nhac.js — đợt 2c: màn "Cần nhắc" (đầu vào cần đôn đốc, đơn vị chưa nộp báo cáo kỳ), biểu mẫu yêu cầu đầu vào,
// khối "Đầu vào cần từ đơn vị" trên chi tiết nhiệm vụ. Đơn vị vào màn này thấy những gì mình còn phải cung cấp.
window.HTTD3 = window.HTTD3 || {};
HTTD3.canNhac = (function () {
  var ui = HTTD3.ui, api = HTTD3.api, el = ui.el;
  var _d, _vung, _tatCa = false;
  function duocSua() { return _d.toi.vaiTro.indexOf('QUANTRI') >= 0 || _d.toi.vaiTro.indexOf('CHUYENVIEN') >= 0; }
  function tenDV(d, ma) { var x = d.donVi.find(function (v) { return v.maDonVi === ma; }); return x ? x.tenVietTat || ma : ma; }
  function tenTT(d, ma) { var x = d.trangThai.find(function (v) { return v.maTrangThai === ma; }); return x ? x.tenTrangThai : ma || ''; }
  function conNgay(han, hn) { return NhacHanThuan.conNgay(han, hn); }
  function nhanHan(han, hn) { if (!han) return ui.nhanTrangThai('Chưa ghi hạn', null); var n = conNgay(han, hn); return ui.nhanTrangThai('Hạn ' + ui.ngayVN(han) + ' · ' + NhacHanThuan.chuHan(n), n < 0 ? 'do' : n <= 2 ? 'vang' : null); }

  function ve(goc) {
    goc.innerHTML = '';
    var dau = el('div', { class: 'dau-muc', 'data-test': 'man-can-nhac' }, [el('h1', { text: 'Cần nhắc' })]);
    goc.appendChild(dau); _vung = el('div'); goc.appendChild(_vung);
    return ui.taiVaVe(_vung, function () { return api.goiApi('dauVao.doc', {}); }, function (d) {
      _d = d; dau.innerHTML = '';
      dau.appendChild(el('h1', { text: duocSua() ? 'Cần nhắc' : 'Số liệu, tài liệu cần cung cấp' }));
      if (duocSua()) dau.appendChild(el('div', { class: 'hang-nut' }, [el('button', { type: 'button', class: 'nut nut-chinh', 'data-test': 'nut-them-dau-vao', text: '➕ Yêu cầu đầu vào', onclick: function () { moBieuMau(_d, null, tai); } })]));
      if (duocSua()) veDonDoc(); else veDonVi();
    });
  }
  function tai() { return api.goiApi('dauVao.doc', {}).then(function (d) { _d = d; _vung.innerHTML = ''; veDonDoc(); }); }

  // ----- Đơn vị: mình còn nợ gì -----
  function veDonVi() {
    var con = _d.yeuCau.filter(function (y) { return y.trangThai !== 'DA_NHAN' && !y.ketThuc; }).sort(function (a, b) { return (a.hanCungCap || '9') < (b.hanCungCap || '9') ? -1 : 1; });
    var xong = _d.yeuCau.filter(function (y) { return y.trangThai === 'DA_NHAN'; });
    if (!con.length) { _vung.appendChild(ui.rong('🎉', 'Đơn vị không còn đầu vào nào phải cung cấp.')); }
    con.forEach(function (y) {
      _vung.appendChild(el('article', { class: 'the', 'data-test': 'muc-dau-vao', 'data-ma': y.maYeuCau }, [el('div', { class: 'dau-the' }, [el('h2', { text: y.noiDung }), nhanHan(y.hanCungCap, _d.homNay)]),
        el('p', { class: 'phu', text: 'Phục vụ: ' + y.tenNhiemVu + (y.soKyHieu ? ' (' + y.soKyHieu + ')' : '') + ' · ' + tenDV(_d, y.maDonVi) }),
        y.trangThai === 'NHAN_CHUA_DAT' ? el('p', { class: 'canh-bao-dong' }, [el('strong', { text: 'Cần bổ sung: ' }), y.ghiChu || '']) : y.ghiChu ? el('p', { class: 'phu', text: y.ghiChu }) : null,
        HTTD3.minhChung.nutChon('YeuCauDauVao', y.maYeuCau, '📎 Gửi file trả lời', function () { ve(_vung.parentNode); })]));
    });
    // Đã cung cấp: vẫn xem lại file đã gửi và gửi thêm được, vì gửi file đầu tiên là yêu cầu đã chuyển sang Đã nhận.
    if (xong.length) {
      _vung.appendChild(el('h2', { text: 'Đã cung cấp (' + xong.length + ')' }));
      xong.sort(function (a, b) { return String(b.ngayNhan || '').localeCompare(String(a.ngayNhan || '')); }).slice(0, 20).forEach(function (y) {
        var ten = (y.dsFile && y.dsFile.length ? y.dsFile : [y.fileNhan || '']).join(', ');
        _vung.appendChild(el('article', { class: 'the', 'data-test': 'muc-da-cung-cap', 'data-ma': y.maYeuCau }, [el('div', { class: 'dau-the' }, [el('h2', { text: y.noiDung }), ui.nhanTrangThai('Đã nhận ' + ui.ngayVN(y.ngayNhan), 'xanh')]),
          el('p', { class: 'phu', text: 'Phục vụ: ' + y.tenNhiemVu }), ten ? el('p', { class: 'ten-file', text: 'File đã gửi: ' + ten }) : null,
          el('p', { class: 'hang-lien-ket' }, [HTTD3.minhChung.nut('YeuCauDauVao', y.maYeuCau, y.noiDung)]), y.ketThuc ? null : HTTD3.minhChung.nutChon('YeuCauDauVao', y.maYeuCau, '📎 Gửi thêm file', function () { ve(_vung.parentNode); })]));
      });
      if (xong.length > 20) _vung.appendChild(el('p', { class: 'phu', text: '… và ' + (xong.length - 20) + ' mục cũ hơn.' }));
    }
  }

  // ----- Chuyên viên, quản trị: đôn đốc -----
  function veDonDoc() {
    if (!_d.canNhac.length) _vung.appendChild(ui.rong('🎉', 'Không có đầu vào nào cần nhắc trong ' + 'những ngày tới.'));
    else _vung.appendChild(el('p', { class: 'phu', text: _d.canNhac.length + ' đơn vị cần nhắc. Bấm "Sao chép tin nhắn", dán vào Zalo hoặc email, rồi bấm "Đã nhắc".' }));
    _d.canNhac.forEach(function (g) { _vung.appendChild(theDonVi(g)); });
    if (_d.chuaBaoCao.length) _vung.appendChild(el('section', { class: 'the', 'data-test': 'chua-bao-cao' }, [el('h2', { text: 'Chưa gửi báo cáo tiến độ ' + _d.ky.tenKy }), _d.ky.hanChot ? el('p', { class: 'phu', text: 'Hạn chốt ' + ui.ngayVN(_d.ky.hanChot) + ' · ' + NhacHanThuan.chuHan(conNgay(_d.ky.hanChot, _d.homNay)) }) : null,
      ui.bangThe(['Đơn vị', 'Còn thiếu', ''], _d.chuaBaoCao.map(function (x) { return [x.tenVietTat, x.so + ' nhiệm vụ', el('button', { type: 'button', class: 'nut-lien-ket', text: 'Sao chép tin nhắn', onclick: function () { ui.saoChep(x.tin, 'Đã sao chép tin nhắc ' + x.tenVietTat); } })]; }))]));
    veTatCa();
  }
  function theDonVi(g) {
    var ds = g.muc.map(function (m) { return m.maYeuCau; });
    return el('article', { class: 'the', 'data-test': 'the-can-nhac', 'data-ma': g.maDonVi }, [
      el('div', { class: 'dau-the' }, [el('h2', { text: g.tenDonVi }), g.soQuaHan ? ui.nhanTrangThai(g.soQuaHan + ' quá hạn', 'do') : null]),
      el('ul', { class: 'ds-dau-vao' }, g.muc.map(function (m) { return dongYeuCau(m, _d, tai); })),
      el('details', {}, [el('summary', { text: 'Xem tin nhắn' }), el('p', { class: 'noi-dung-chi-tieu tin-nhan', text: g.tin })]),
      el('div', { class: 'hang-nut' }, [el('button', { type: 'button', class: 'nut nut-chinh', 'data-test': 'nut-sao-chep', text: '📋 Sao chép tin nhắn', onclick: function () { ui.saoChep(g.tin, 'Đã sao chép. Gửi xong thì bấm "Đã nhắc".'); } }),
        el('button', { type: 'button', class: 'nut nut-phu', 'data-test': 'nut-da-nhac', text: 'Đã nhắc', onclick: function (ev) { danhDau(ev.currentTarget, ds, 'DA_NHAC', 'Đã ghi một lần nhắc ' + g.tenVietTat, tai); } })])
    ]);
  }
  function danhDau(nut, ds, hanhDong, tb, sau) {
    return ui.ban(nut, api.goiApi('dauVao.danhDau', { ds: ds, hanhDong: hanhDong })).then(function () { ui.thongBao(tb, 'thanh-cong'); return sau(); }).catch(function (e) { ui.thongBao(e.message, 'loi'); });
  }
  // Một yêu cầu với các thao tác; dùng ở thẻ đơn vị, danh sách tất cả và chi tiết nhiệm vụ. d cần homNay, trangThai, donVi.
  function dongYeuCau(m, d, sau, tc) {
    tc = tc || {};
    var nhan = m.trangThai === 'DA_NHAN', chiXem = tc.chiXem || m.duocSua === false;   // yêu cầu thuộc lĩnh vực người khác thì chỉ xem
    return el('li', { 'data-test': 'muc-dau-vao', 'data-ma': m.maYeuCau }, [
      el('p', {}, [tc.hienDonVi ? el('strong', { text: tenDV(d, m.maDonVi) + ': ' }) : null, m.noiDung]),
      el('p', { class: 'hang-nhan' }, [nhan ? ui.nhanTrangThai('Đã nhận ' + ui.ngayVN(m.ngayNhan), 'xanh') : nhanHan(m.hanCungCap, d.homNay), nhan ? null : ui.nhanTrangThai(tenTT(d, m.trangThai), m.trangThai === 'NHAN_CHUA_DAT' ? 'do' : null),
        el('span', { class: 'phu', text: [tc.anNhiemVu ? '' : 'Phục vụ: ' + m.tenNhiemVu, m.soLanNhac ? 'đã nhắc ' + m.soLanNhac + ' lần' + (m.lanNhacCuoi ? ', gần nhất ' + ui.ngayVN(m.lanNhacCuoi) : '') : ''].filter(Boolean).join(' · ') })]),
      m.ghiChu ? el('p', { class: 'phu', text: 'Ghi chú: ' + m.ghiChu }) : null,
      chiXem || nhan ? null : el('p', { class: 'hang-lien-ket' }, [
        el('button', { type: 'button', class: 'nut-lien-ket', 'data-test': 'nut-da-nhan', text: 'Đã nhận', onclick: function (ev) { danhDau(ev.currentTarget, [m.maYeuCau], 'DA_NHAN', 'Đã nhận đầu vào', sau); } }),
        el('button', { type: 'button', class: 'nut-lien-ket', 'data-test': 'nut-chua-dat', text: 'Nhận, chưa đạt', onclick: function () { ui.hoiLyDo('Nhận nhưng chưa đạt', 'Ghi còn thiếu gì; đơn vị sẽ thấy câu này.', 'Lưu', function (lyDo) { return api.goiApi('dauVao.danhDau', { ds: [m.maYeuCau], hanhDong: 'NHAN_CHUA_DAT', ghiChu: lyDo }).then(sau); }); } }),
        el('button', { type: 'button', class: 'nut-lien-ket', text: 'Sửa', onclick: function () { moBieuMau(d, m, sau); } }),
        el('button', { type: 'button', class: 'nut-lien-ket', text: 'Xóa', onclick: function () { ui.hoiLyDo('Xóa yêu cầu đầu vào', m.noiDung, 'Xóa', function (lyDo) { return api.goiApi('dauVao.xoa', { maYeuCau: m.maYeuCau, lyDo: lyDo }).then(sau); }); } })])
    ]);
  }
  function veTatCa() {
    var ds = _d.yeuCau.filter(function (y) { return !y.ketThuc; }).sort(function (a, b) { return (a.trangThai === 'DA_NHAN') - (b.trangThai === 'DA_NHAN') || ((a.hanCungCap || '9') < (b.hanCungCap || '9') ? -1 : 1); });
    if (!ds.length) return;
    var khung = el('details', { class: 'the', open: _tatCa, ontoggle: function () { _tatCa = khung.open; } }, [el('summary', { text: 'Tất cả yêu cầu đầu vào (' + ds.length + ')' }), el('ul', { class: 'ds-dau-vao' }, ds.map(function (y) { var li = dongYeuCau(y, _d, tai, { hienDonVi: true }); li.setAttribute('data-test', 'muc-tat-ca'); return li; }))]);
    _vung.appendChild(khung);
  }

  // ----- Biểu mẫu: thêm cho nhiều đơn vị, hoặc sửa một yêu cầu -----
  // d: dữ liệu dauVao.doc; y: yêu cầu đang sửa; tc.maNhiemVu: chọn sẵn nhiệm vụ.
  function moBieuMau(d, y, sau, tc) {
    tc = tc || {};
    var nv = el('select', { 'data-test': 'dv-nhiem-vu' }, [el('option', { value: '', text: '— chọn nhiệm vụ —' })].concat(d.nhiemVu.map(function (n) { return el('option', { value: n.maNhiemVu, text: n.tenNhiemVu + ' (' + n.maNhiemVu + ')' }); })));
    nv.value = y ? y.maNhiemVu : tc.maNhiemVu || '';
    var nhom = { DV: 'Đơn vị thuộc xã', TH: 'Trường học', AP: 'Ấp' }, dsDV = el('div', { class: 'nhom-chon-dv', 'data-test': 'dv-don-vi', role: 'group', 'aria-label': 'Đơn vị cung cấp' });
    ['DV', 'TH', 'AP'].forEach(function (k) {
      var ds = d.donVi.filter(function (x) { return x.nhom === k; }); if (!ds.length) return;
      dsDV.appendChild(el('details', { open: k === 'DV' }, [el('summary', { text: nhom[k] + ' (' + ds.length + ')' }), el('div', { class: 'luoi-chon' }, [k === 'DV' ? null : el('label', { class: 'chon-tat' }, [el('input', { type: 'checkbox', onchange: function (ev) { ev.target.closest('details').querySelectorAll('input[value]').forEach(function (i) { if (i.value !== 'on') i.checked = ev.target.checked; }); } }), ' Tất cả'])].concat(ds.map(function (x) {
        return el('label', { class: 'chon-tat', title: x.tenDayDu }, [el('input', { type: 'checkbox', value: x.maDonVi }), ' ' + (x.tenVietTat || x.maDonVi)]);
      })))]));
    });
    var nd = el('textarea', { rows: '3', 'data-test': 'dv-noi-dung', text: y ? y.noiDung : '' }), han = el('input', { class: 'o-nhap', type: 'date', 'data-test': 'dv-han', value: y ? y.hanCungCap || '' : '' }), gc = el('input', { class: 'o-nhap', type: 'text', value: y ? y.ghiChu || '' : '' });
    var loi = el('p', { class: 'loi', role: 'alert' }), nut = el('button', { type: 'submit', class: 'nut nut-chinh', 'data-test': 'nut-luu-dau-vao', text: 'Lưu' });
    var form = el('form', { class: 'bieu-mau', novalidate: true, 'data-test': 'bieu-mau-dau-vao', onsubmit: function (ev) {
      ev.preventDefault(); loi.textContent = '';
      var b = { maNhiemVu: nv.value, dsDonVi: Array.prototype.map.call(dsDV.querySelectorAll('input[value]:checked'), function (i) { return i.value; }).filter(function (v) { return v !== 'on'; }), noiDung: nd.value.trim(), hanCungCap: han.value, ghiChu: gc.value.trim() }, ds = [];
      if (!y && !b.maNhiemVu) ds.push({ khoa: 'maNhiemVu', thongBao: 'Chọn nhiệm vụ cần đầu vào này' });
      if (!y && !b.dsDonVi.length) ds.push({ khoa: 'dsDonVi', thongBao: 'Chọn ít nhất một đơn vị' });
      if (!b.noiDung) ds.push({ khoa: 'noiDung', thongBao: 'Ghi nội dung cần đơn vị cung cấp' });
      if (ui.datLoiTruong(form, ds)) return;
      ui.ban(nut, api.goiApi('dauVao.luu', y ? { maYeuCau: y.maYeuCau, banGhi: b } : { banGhi: b })).then(function () { ui.dongTamTruot(); ui.thongBao(y ? 'Đã sửa yêu cầu' : 'Đã thêm yêu cầu cho ' + b.dsDonVi.length + ' đơn vị', 'thanh-cong'); return sau(); }).catch(function (e) { loi.textContent = e.message; });
    } }, [y ? el('p', { class: 'phu', text: y.tenNhiemVu + ' · ' + tenDV(d, y.maDonVi) }) : ui.truong('Phục vụ nhiệm vụ', nv, { khoa: 'maNhiemVu', batBuoc: true }), y ? null : ui.truong('Đơn vị cung cấp', dsDV, { khoa: 'dsDonVi', batBuoc: true }),
      ui.truong('Nội dung cần cung cấp', nd, { khoa: 'noiDung', batBuoc: true, goiY: 'Ví dụ: số liệu hồ sơ trực tuyến quý IV; danh sách thành viên tổ công nghệ số.' }), ui.truong('Hạn cung cấp', han, { khoa: 'hanCungCap', goiY: 'Nên sớm hơn hạn của nhiệm vụ vài ngày để kịp tổng hợp.' }), ui.truong('Ghi chú', gc, { khoa: 'ghiChu' }), loi, el('div', { class: 'hang-nut' }, [nut])]);
    ui.moTamTruot(y ? 'Sửa yêu cầu đầu vào' : 'Yêu cầu đầu vào', form);
  }

  // Khối trên chi tiết nhiệm vụ: đầu vào của nhiệm vụ này. quayLai() mở lại chi tiết sau khi lưu (biểu mẫu dùng chung tấm trượt).
  function veTrongNhiemVu(vung, maNhiemVu, suaDuoc, quayLai) {
    ui.taiVaVe(vung, function () { return api.goiApi('dauVao.doc', { maNhiemVu: maNhiemVu }); }, function (d) {
      var khoi = el('section', { class: 'khoi-dau-vao', 'data-test': 'dau-vao-nv' }, [el('h4', { text: 'Đầu vào cần từ đơn vị' })]);
      if (d.yeuCau.length) khoi.appendChild(el('ul', { class: 'ds-dau-vao' }, d.yeuCau.map(function (y) { return dongYeuCau(y, d, quayLai, { hienDonVi: true, anNhiemVu: true, chiXem: !suaDuoc }); })));
      else khoi.appendChild(el('p', { class: 'phu', text: 'Chưa có yêu cầu nào.' }));
      if (suaDuoc) khoi.appendChild(el('button', { type: 'button', class: 'nut-lien-ket', 'data-test': 'nut-them-dau-vao', text: '➕ Thêm yêu cầu', onclick: function () { moBieuMau(d, null, quayLai, { maNhiemVu: maNhiemVu }); } }));
      vung.appendChild(khoi);
    });
  }
  return { ve: ve, veTrongNhiemVu: veTrongNhiemVu };
})();
