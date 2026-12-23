// chuyen-doi.js — màn Chuyển dữ liệu từ HTTD 2.0 (chỉ QUANTRI): chọn file cũ, dọn dữ liệu thử, chạy thử, chuyển từng bước, xem đối chiếu.
window.HTTD3 = window.HTTD3 || {};
HTTD3.chuyenDoi = (function () {
  var ui = HTTD3.ui, api = HTTD3.api, el = ui.el;

  function ve(goc) {
    goc.innerHTML = '';
    var man = el('div', { 'data-test': 'man-chuyen-doi' }); goc.appendChild(el('div', { class: 'dau-muc' }, [el('h1', { text: 'Chuyển dữ liệu từ HTTD 2.0' }), el('a', { href: '#/quan-tri', text: '← Quản trị' })])); goc.appendChild(man);
    return ui.taiVaVe(man, function () { return api.goiApi('chuyenDoi.doc'); }, function (d) { man.appendChild(veMan(d)); });
  }

  function veMan(d) {
    var ketQua = {}, vungBang = el('div'), vungTin = el('div', { class: 'tin-tien-do', 'aria-live': 'polite' }), dangChay = false;
    var nutThu = nut('nut-chay-thu', 'nut-phu', 'Chạy thử (không ghi)', chayThu), nutChuyen = nut('nut-chuyen-tat-ca', 'nut-chinh', 'Chuyển tất cả', chuyenTatCa);
    d.buoc.forEach(function (b) { if (b.bienBan) ketQua[b.ma] = { bienBan: b.bienBan, ketQua: b.bienBan.ketQua }; });

    function nut(test, lop, chu, khiBam) { return el('button', { type: 'button', class: 'nut ' + lop, 'data-test': test, text: chu, onclick: khiBam }); }
    function khoaNut(kh) { dangChay = kh; nutThu.disabled = nutChuyen.disabled = kh || !d.coNguon; veBangBuoc(); }

    // ----- 1. File nguồn -----
    function theNguon() {
      var oNguon = el('input', { class: 'o-nhap', type: 'url', autocomplete: 'off', 'data-test': 'o-nguon', placeholder: 'https://docs.google.com/spreadsheets/d/…' }), oBct = el('input', { class: 'o-nhap', type: 'url', autocomplete: 'off', 'data-test': 'o-nguon-bct' });
      var nutDat = el('button', { type: 'submit', class: 'nut ' + (d.coNguon ? 'nut-phu' : 'nut-chinh'), 'data-test': 'nut-dat-nguon', text: 'Dùng file này' }), ten = el('p', { 'data-test': 'ten-nguon' });
      function veTen() { ten.innerHTML = ''; if (d.coNguon) ten.appendChild(el('span', {}, ['Đang dùng: ', el('strong', { text: d.tenNguon }), d.tenBoChiTieu ? ' · Bộ chỉ tiêu: ' + d.tenBoChiTieu : ''])); else ten.appendChild(document.createTextNode('Chưa chọn file.')); }
      veTen();
      var form = el('form', { class: 'bieu-mau', novalidate: true, onsubmit: function (ev) {
        ev.preventDefault(); ui.datLoiTruong(form, []);
        ui.ban(nutDat, api.goiApi('chuyenDoi.datNguon', { nguon: oNguon.value, boChiTieu: oBct.value })).then(function (kq) { d.coNguon = true; d.tenNguon = kq.tenNguon; d.tenBoChiTieu = kq.tenBoChiTieu; veTen(); khoaNut(false); ui.thongBao('Đã chọn file ' + kq.tenNguon, 'thanh-cong'); })
          .catch(function (e) { if (e.chiTiet && e.chiTiet.length) ui.datLoiTruong(form, e.chiTiet); else ui.thongBao(e.message, 'loi'); });
      } }, [
        ui.truong('Đường dẫn file HTTD 2.0', oNguon, { khoa: 'nguon', batBuoc: true, goiY: 'Mở file Google Sheets của HTTD 2.0, sao chép cả đường dẫn trên thanh địa chỉ. Hệ thống chỉ đọc, không sửa file này.' }),
        el('details', {}, [el('summary', { text: 'Bộ chỉ tiêu nằm ở file riêng?' }), ui.truong('Đường dẫn file Bộ chỉ tiêu', oBct, { khoa: 'boChiTieu', goiY: 'Bỏ trống nếu file HTTD 2.0 đã có các sheet 2_DM_CHITIEU, 5_SOLIEU.' })]),
        el('div', { class: 'hang-nut' }, [nutDat])
      ]);
      return el('section', { class: 'the' }, [el('h2', { text: '1. File HTTD 2.0' }), ten, form]);
    }

    // ----- 2. Dọn dữ liệu thử -----
    function demThu(nv, ct) { return [nv ? nv + ' nhiệm vụ' : '', ct ? ct + ' chỉ tiêu' : ''].filter(Boolean).join(', '); }
    function theDonThu() {
      var the = el('section', { class: 'the', 'data-test': 'don-thu' });
      function veThe() {
        the.innerHTML = ''; the.appendChild(el('h2', { text: '2. Dọn dữ liệu thử' }));
        if (!d.soThu && !d.soChiTieuThu && !d.soSoLieuTruoc) { the.appendChild(el('p', { class: 'phu', text: 'Không còn nhiệm vụ, chỉ tiêu nào có tên bắt đầu bằng "[Thử]".' })); return; }
        if (d.soThu || d.soChiTieuThu) the.appendChild(el('p', { text: demThu(d.soThu, d.soChiTieuThu) + ' có tên bắt đầu bằng "[Thử]". Nên dọn trước khi giao hệ thống cho các đơn vị.' }));
        if (d.soSoLieuTruoc) the.appendChild(el('p', { text: 'Có ' + d.soSoLieuTruoc + ' dòng số liệu, phân công nhập trong HTTD 3.0 trước khi chuyển. Dòng trùng với HTTD 2.0 được giữ bản 3.0, nên số nhập thử sẽ làm sai số thật: nếu là nhập thử thì dọn trước khi bấm Chuyển.' }));
        the.appendChild(el('div', { class: 'hang-nut' }, [nut('nut-xem-thu', 'nut-phu', 'Xem danh sách và dọn', function (ev) { ui.ban(ev.currentTarget, api.goiApi('chuyenDoi.donThu', { thu: true })).then(moTam).catch(function (e) { ui.thongBao(e.message, 'loi'); }); })]));
      }
      function moTam(kq) {
        var tong = kq.soNhiemVu + (kq.soChiTieu || 0), oSL = d.soSoLieuTruoc ? el('input', { type: 'checkbox', 'data-test': 'chon-don-so-lieu', onchange: veNut }) : null;
        var nutDon = nut('nut-don-thu', 'nut-chinh', '', function () {
          var kem = !!(oSL && oSL.checked);
          ui.ban(nutDon, api.goiApi('chuyenDoi.donThu', kem ? { soLieu: true } : {})).then(function (r) {
            d.soThu = 0; d.soChiTieuThu = 0; if (kem) d.soSoLieuTruoc = 0; ui.dongTamTruot(); veThe();
            ui.thongBao('Đã dọn ' + [demThu(r.soNhiemVu, r.soChiTieu) ? demThu(r.soNhiemVu, r.soChiTieu) + ' thử' : '', r.soSoLieu ? r.soSoLieu + ' dòng số liệu, phân công' : ''].filter(Boolean).join(', ') + (r.soSoLieu && ketQua.soLieu ? '. Chạy lại bước Phân công và Số liệu.' : ''), 'thanh-cong');
          }).catch(function (e) { ui.thongBao(e.message, 'loi'); });
        });
        function veNut() { var c = [demThu(kq.soNhiemVu, kq.soChiTieu), oSL && oSL.checked ? d.soSoLieuTruoc + ' dòng số liệu, phân công' : ''].filter(Boolean).join(', '); nutDon.textContent = c ? 'Dọn ' + c : 'Chưa chọn gì để dọn'; nutDon.disabled = !c; }
        veNut();
        ui.moTamTruot('Dọn dữ liệu thử', el('div', {}, [el('p', { text: 'Mục được dọn chuyển sang trạng thái Xóa mềm, vẫn còn trong Google Sheets nếu cần lấy lại.' }),
          tong ? el('p', { text: demThu(kq.soNhiemVu, kq.soChiTieu) + ' và ' + kq.soLienQuan + ' mục liên quan (báo cáo, yêu cầu, số liệu, minh chứng, văn bản thử):' }) : null,
          el('ul', {}, kq.ten.map(function (t) { return el('li', { text: t }); })), tong > kq.ten.length ? el('p', { class: 'phu', text: '… và ' + (tong - kq.ten.length) + ' mục nữa' }) : null,
          oSL ? el('label', { class: 'chon-tat' }, [oSL, ' Dọn cả ' + d.soSoLieuTruoc + ' dòng số liệu, phân công nhập trước khi chuyển (toàn bộ, không chỉ dòng thử)']) : null,
          el('div', { class: 'hang-nut' }, [nutDon])]), { test: 'tam-don-thu' });
      }
      veThe(); return the;
    }

    // ----- 3. Chạy thử, chuyển, đối chiếu -----
    function nhan(kq) {
      if (!kq) return el('span', { class: 'phu', text: 'Chưa chạy' });
      if (kq.dang) return ui.nhanTrangThai('Đang chạy…', 'tim');
      if (kq.ketQua) return ui.nhanTrangThai(kq.ketQua === 'DAT' ? 'Đạt' : 'Lệch', kq.ketQua === 'DAT' ? 'xanh' : 'do');
      return ui.nhanTrangThai(kq.soLoi ? kq.soLoi + ' lỗi' : 'Thử: ổn', kq.soLoi ? 'do' : 'xanh');
    }
    // Kết quả vừa chạy có đủ số; mở lại trang thì chỉ còn biên bản đã lưu.
    function soLieu(kq) {
      if (!kq || kq.dang) return ['', '', '', ''];
      if (kq.nguon === undefined) return [kq.bienBan.nguon, '', kq.bienBan.dich, ''];
      return [String(kq.nguon), (kq.ketQua ? 'Đã thêm ' : 'Sẽ thêm ') + kq.soThem + (kq.soSua ? ', cập nhật ' + kq.soSua : ''), String(kq.daCo), [kq.soBoQua ? kq.soBoQua + ' bỏ qua' : '', kq.soLoi ? kq.soLoi + ' lỗi' : '', kq.soCanhBao ? kq.soCanhBao + ' lưu ý' : '', kq.soKhac ? kq.soKhac + ' đã sửa sau khi chuyển' : ''].filter(Boolean).join(', ')];
    }
    function coChiTiet(kq) { return !!kq && !kq.dang && (kq.nguon === undefined || !!(kq.soLoi || kq.soBoQua || kq.soCanhBao || kq.soKhac)); }
    function veBangBuoc() {
      vungBang.innerHTML = '';
      var b = ui.bangThe(['Bước', 'Dòng nguồn', 'Ghi vào 3.0', 'Đã có ở 3.0', 'Ghi chú', 'Kết quả', ''], d.buoc.map(function (x, i) {
        var kq = ketQua[x.ma], s = soLieu(kq);
        return [(i + 1) + '. ' + x.ten, s[0], s[1], s[2], s[3], nhan(kq), el('span', { class: 'nut-trong-bang' }, [
          coChiTiet(kq) ? el('button', { type: 'button', class: 'nut nut-phu', text: 'Chi tiết', onclick: function () { moChiTiet(x, kq); } }) : null,
          kq && kq.ketQua === 'LECH' ? el('button', { type: 'button', class: 'nut nut-phu', text: 'Chạy lại', disabled: dangChay || !d.coNguon, onclick: function () { khoaNut(true); motBuoc(x).catch(baoLoi(x)).catch(function () { /* đã báo trên màn */ }).finally(function () { khoaNut(false); }); } }) : null])];
      }), { 'data-test': 'bang-buoc' });
      Array.prototype.forEach.call(b.querySelectorAll('tbody tr'), function (tr, i) { tr.setAttribute('data-test', 'buoc-' + d.buoc[i].ma); });
      vungBang.appendChild(b);
    }
    function moChiTiet(b, kq) {
      function khoi(ten, ds, tong) { return ds && ds.length ? [el('h3', { text: ten + ' (' + (tong || ds.length) + ')' }), el('ul', {}, ds.map(function (x) { return el('li', { text: typeof x === 'string' ? x : (x.ma ? x.ma + ': ' : '') + x.lyDo }); }))] : []; }
      var con = kq.nguon === undefined ? [el('p', { class: 'phu', text: 'Biên bản lúc ' + ui.gioVN(kq.bienBan.thoiGian) }), el('p', { style: 'white-space:pre-line', text: kq.bienBan.chiTiet })]
        : [].concat(khoi('Lỗi, chưa chuyển được', kq.loi, kq.soLoi), khoi('Bỏ qua có lý do', kq.boQua, kq.soBoQua), khoi('Lưu ý', kq.canhBao, kq.soCanhBao), khoi('Đã sửa trong HTTD 3.0 sau khi chuyển (giữ bản 3.0)', kq.khac, kq.soKhac));
      ui.moTamTruot(b.ten, el('div', {}, con.length ? con : [el('p', { text: 'Không có gì cần lưu ý.' })]), { test: 'tam-buoc' });
    }
    function tin(phanTu) { vungTin.innerHTML = ''; if (phanTu) vungTin.appendChild(phanTu); }
    function baoLoi(b) { return function (e) { delete ketQua[b.ma]; veBangBuoc(); tin(el('p', { class: 'loi', role: 'alert', 'data-test': 'loi-chuyen', text: 'Dừng ở bước "' + b.ten + '": ' + ui.boCham(e.message) + '. Các bước trước đã ghi xong; bấm Chuyển tất cả để làm tiếp, dữ liệu đã chuyển không bị ghi lần hai.' })); throw e; }; }

    function chayThu() {
      khoaNut(true); tin(el('p', { class: 'dang-tai', text: 'Đang đọc file HTTD 2.0 và tính thử…' }));
      api.goiApi('chuyenDoi.thuTatCa').then(function (r) { r.buoc.forEach(function (x) { ketQua[x.ma] = x; }); var soLoi = r.buoc.reduce(function (t, x) { return t + x.soLoi; }, 0); tin(el('p', { 'data-test': 'xong-thu', text: soLoi ? 'Chạy thử xong: ' + soLoi + ' dòng có lỗi, xem Chi tiết từng bước. Chưa ghi gì.' : 'Chạy thử xong, không có lỗi. Chưa ghi gì.' })); })
        .catch(function (e) { tin(el('p', { class: 'loi', role: 'alert', text: e.message })); }).finally(function () { khoaNut(false); });
    }
    function motBuoc(b) { ketQua[b.ma] = { dang: true }; veBangBuoc(); return api.goiApi('chuyenDoi.chay', { buoc: b.ma }).then(function (kq) { ketQua[b.ma] = kq; veBangBuoc(); }); }
    // Sao lưu trước, rồi lần lượt từng bước (mỗi bước một yêu cầu để không vượt 6 phút của Apps Script). Bước báo lỗi máy chủ thì dừng.
    function chuyenTatCa() {
      if (!confirm('Chuyển dữ liệu từ "' + d.tenNguon + '" vào HTTD 3.0? Hệ thống sao lưu trước rồi chạy 14 bước, mất vài phút. Giữ trang này mở đến khi xong.')) return;
      khoaNut(true); tin(el('p', { class: 'dang-tai', text: 'Đang sao lưu HTTD 3.0…' }));
      var luot = api.goiApi('lich.chayNgay', { ten: 'saoLuu' }).then(function (kq) { var hong = fileHong(kq); if (hong) throw new Error(hong); }).catch(function (e) { tin(el('p', { class: 'loi', role: 'alert', 'data-test': 'loi-chuyen', text: 'Chưa chuyển gì vì sao lưu không thành công: ' + e.message })); throw e; });
      d.buoc.forEach(function (b, i) { luot = luot.then(function () { tin(el('p', { class: 'dang-tai', text: 'Bước ' + (i + 1) + '/' + d.buoc.length + ': ' + b.ten + '…' })); return motBuoc(b).catch(baoLoi(b)); }); });
      luot.then(function () {
        var dat = d.buoc.filter(function (b) { return ketQua[b.ma].ketQua === 'DAT'; }).length, het = dat === d.buoc.length;
        tin(el('div', { 'data-test': 'xong-chuyen' }, [el('p', {}, [el('strong', { text: 'Đã chuyển xong: ' + dat + '/' + d.buoc.length + ' bước khớp với bản cũ.' }), het ? '' : ' Mở Chi tiết ở bước Lệch để xem dòng chưa chuyển được, sửa trong file cũ rồi bấm Chạy lại.']),
          el('p', { text: 'Việc tiếp theo: vào Quản trị, đặt mật khẩu tạm cho các đơn vị và điền email thật để nhận nhắc hạn.' })]));
      }).catch(function () { /* đã báo ở trên */ }).finally(function () { khoaNut(false); });
    }

    khoaNut(false);
    return el('div', {}, [theNguon(), theDonThu(), el('section', { class: 'the' }, [el('h2', { text: '3. Chạy thử, chuyển và đối chiếu' }),
      el('p', { class: 'phu', text: 'Chạy thử trước để xem số dòng và lỗi. Chuyển nhiều lần không bị trùng: dòng đã có thì giữ nguyên bản trong HTTD 3.0.' }), el('div', { class: 'hang-nut' }, [nutChuyen, nutThu]), vungTin, vungBang])]);
  }

  // Kết quả sao lưu là danh sách từng file; file nào hỏng thì nêu tên và lý do. Không có → ''.
  function fileHong(kq) { return (Array.isArray(kq) ? kq : []).filter(function (x) { return x.ketQua === 'LOI'; }).map(function (x) { return (x.tenFileGoc ? x.tenFileGoc + ': ' : '') + (x.ghiChu || 'không rõ lý do'); }).join('; '); }

  return { ve: ve, fileHong: fileHong };
})();
