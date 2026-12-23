// hom-nay.js — màn Hôm nay (giai đoạn 4): bốn ô số theo vai (bấm được), việc gấp, đầu vào đơn vị còn nợ, tình hình nộp báo cáo kỳ, sức khỏe hệ thống (quản trị).
window.HTTD3 = window.HTTD3 || {};
HTTD3.homNay = (function () {
  var ui = HTTD3.ui, api = HTTD3.api, el = ui.el;
  var LOC = { QUA_HAN: { han: 'qua-han' }, DEN_HAN: { han: 'den-han-3' }, CHO_XAC_NHAN: { xacNhan: 'cho' } };
  function nhanHan(han, con) { return ui.nhanTrangThai(ui.ngayVN(han) + ' · ' + NhacHanThuan.chuHan(con), con < 0 ? 'do' : con <= 3 ? 'vang' : null); }

  function ve(goc, trangThai) {
    goc.innerHTML = ''; var nd = trangThai.nguoiDung || {}, vt = trangThai.vaiTro || [], vung = el('div');
    goc.appendChild(el('div', { class: 'dau-muc', 'data-test': 'man-hom-nay' }, [el('h1', { text: 'Hôm nay' }), el('span', { class: 'phu', text: (nd.hoTen ? 'Xin chào ' + nd.hoTen + ' · ' : '') + new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }) })]));
    goc.appendChild(vung); if (vt.indexOf('QUANTRI') >= 0) goc.appendChild(veHeThong());
    return ui.taiVaVe(vung, function () { return api.goiApi('tongQuan.doc', {}); }, function (d) { veNoiDung(vung, d); });
  }

  function veNoiDung(vung, d) {
    vung.appendChild(el('div', { class: 'luoi-o-so' }, d.o.map(function (o) {
      return el('button', { type: 'button', class: 'o-so o-so-bam', 'data-muc': o.so ? o.muc : null, 'data-test': 'o-' + o.ma.toLowerCase().replace(/_/g, '-'), onclick: function () { if (LOC[o.ma]) HTTD3.nhiemVu.locKhiVao(LOC[o.ma]); location.hash = o.link; } },
        [el('div', { class: 'gia-tri', text: ui.so(o.so) || '0' }), el('div', { class: 'nhan', text: o.nhan })]);
    })));
    if (d.dauVao.length) vung.appendChild(el('section', { class: 'the', 'data-test': 'dau-vao-con-no' }, [el('h2', { text: 'Đơn vị còn phải cung cấp' }), el('ul', { class: 'ds-dau-vao' }, d.dauVao.map(function (y) {
      return el('li', {}, [el('p', { text: y.noiDung }), el('p', { class: 'hang-nhan' }, [y.hanCungCap ? nhanHan(y.hanCungCap, NhacHanThuan.conNgay(y.hanCungCap, d.homNay)) : ui.nhanTrangThai('Chưa ghi hạn'), y.trangThai === 'NHAN_CHUA_DAT' ? ui.nhanTrangThai('Cần bổ sung', 'do') : null, y.trangThai === 'NHAN_CHUA_DAT' && y.ghiChu ? el('span', { class: 'phu', text: y.ghiChu }) : null])]);
    })), el('a', { href: '#/can-nhac', text: 'Gửi file, xem chi tiết' })]));
    var viec = el('section', { class: 'the', 'data-test': 'viec-gap' }, [el('h2', { text: 'Quá hạn và sắp đến hạn' + (d.soViec > d.viec.length ? ' (' + d.viec.length + '/' + d.soViec + ')' : '') })]);
    if (!d.viec.length) viec.appendChild(el('p', { class: 'phu', text: 'Không có việc nào quá hạn hoặc sắp đến hạn. 🎉' }));
    else viec.appendChild(el('ul', { class: 'ds-dau-vao' }, d.viec.map(function (v) {
      return el('li', {}, [el('button', { type: 'button', class: 'muc-bam', 'data-ma': v.maNhiemVu, onclick: function () { HTTD3.nhiemVu.moKhiVao(v.maNhiemVu); location.hash = '#/nhiem-vu'; } }, [el('span', { class: 'ten-the', text: v.tenNhiemVu }), el('span', { class: 'hang-nhan' }, [nhanHan(v.han, v.con), el('span', { class: 'phu', text: [v.chuTri, v.soKyHieu].filter(Boolean).join(' · ') })])])]);
    })));
    vung.appendChild(viec);
    if (d.baoCao && d.baoCao.phai) vung.appendChild(veBaoCao(d));
  }
  function veBaoCao(d) {
    var b = d.baoCao, pt = Math.round(b.da / b.phai * 100);
    return el('section', { class: 'the', 'data-test': 'tinh-hinh-nop' }, [el('h2', { text: 'Báo cáo tiến độ ' + b.tenKy }),
      el('p', {}, [el('strong', { text: 'Đã gửi ' + b.da + ' / ' + b.phai }), ' lượt báo cáo' + (b.choDuyet ? ' · ' + b.choDuyet + ' chờ duyệt' : '') + (b.hanChot ? ' · hạn chốt ' + ui.ngayVN(b.hanChot) : '')]),
      el('div', { class: 'thanh-tien-do', role: 'progressbar', 'aria-valuenow': String(pt), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': 'Tỷ lệ đã gửi báo cáo' }, [el('span', { style: 'width:' + pt + '%' })]),
      !d.chiDonVi && b.chuaNop.length ? el('p', { class: 'phu', text: 'Còn thiếu: ' + b.chuaNop.map(function (x) { return x.tenVietTat + ' (' + x.so + ')'; }).join(', ') }) : null,
      el('a', { href: d.chiDonVi ? '#/bao-cao-ky' : '#/duyet', text: d.chiDonVi ? 'Gửi báo cáo' : 'Xem, duyệt báo cáo' })]);
  }

  // Thẻ sức khỏe hệ thống: phiên bản, sao lưu, toàn vẹn.
  function veHeThong() {
    var the = el('section', { class: 'the', 'data-test': 'the-suc-khoe' }, [el('h2', { text: 'Hệ thống' }), el('p', { class: 'dang-tai', text: 'Đang kiểm tra…' })]);
    api.goiApi('heThong.sucKhoe').then(function (sk) {
      the.innerHTML = ''; the.appendChild(el('h2', { text: 'Hệ thống' }));
      the.appendChild(el('p', {}, ['Phiên bản ' + sk.phienBan + ' · giờ máy chủ ' + String(sk.gio).replace('T', ' ').slice(0, 16)]));
      the.appendChild(el('p', {}, ['Sao lưu gần nhất: ', sk.saoLuuCuoi ? ui.nhanTrangThai(String(sk.saoLuuCuoi.thoiGian).slice(0, 16).replace('T', ' ') + ' · ' + sk.saoLuuCuoi.ketQua, sk.saoLuuCuoi.ketQua === 'OK' ? 'xanh' : 'do') : ui.nhanTrangThai('chưa có', 'vang')]));
      the.appendChild(el('p', {}, ['Toàn vẹn gần nhất: ', sk.toanVenCuoi ? ui.nhanTrangThai(String(sk.toanVenCuoi.thoiGian).slice(0, 16).replace('T', ' ') + ' · ' + sk.toanVenCuoi.ketQua + ' (' + sk.toanVenCuoi.giaTriHienTai + ' lệch)', sk.toanVenCuoi.ketQua === 'DAT' ? 'xanh' : 'do') : ui.nhanTrangThai('chưa có', 'vang')]));
      if (sk.thieu && sk.thieu.length) the.appendChild(el('p', { class: 'loi', text: 'Thiếu thiết lập: ' + sk.thieu.join(', ') }));
    }).catch(function (e) { the.querySelector('.dang-tai').textContent = 'Không đọc được sức khỏe hệ thống: ' + e.message; });
    return the;
  }
  return { ve: ve };
})();
