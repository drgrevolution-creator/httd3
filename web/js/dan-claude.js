// dan-claude.js — giai đoạn 4: dán hợp đồng JSON do Claude soạn ngay trên web, kiểm tra rồi ghi thành nhiệm vụ chờ xác nhận (cùng quy tắc với hộp chờ).
window.HTTD3 = window.HTTD3 || {};
HTTD3.danClaude = (function () {
  var ui = HTTD3.ui, api = HTTD3.api, el = ui.el;
  // mo({tenDV(ma), tenLV(ma), sau()})
  function mo(o) {
    var chu = el('textarea', { rows: '10', 'data-test': 'o-hop-dong', placeholder: '{ "phienBanHopDong": 2, "nguon": { … }, "nhiemVu": [ … ] }', oninput: function () { kq.innerHTML = ''; kq.removeAttribute('data-loi'); } }), kq = el('div', { 'data-test': 'kq-hop-dong', 'aria-live': 'polite' });
    var kiem = el('button', { type: 'submit', class: 'nut nut-phu', 'data-test': 'nut-kiem-hop-dong', text: 'Kiểm tra' });
    function goi(cheDo) { return api.goiApi('claude.nhap', { hopDong: chu.value, cheDo: cheDo }); }
    function dongLoi(l) { return el('li', { text: [l.viTri ? 'Nhiệm vụ ' + l.viTri : '', l.thongBao].filter(Boolean).join(': ') }); }
    function ve(r) {
      kq.innerHTML = ''; if (r.trangThai === 'LOI') kq.setAttribute('data-loi', 'true'); else kq.removeAttribute('data-loi');
      if (r.loi.length) kq.appendChild(el('div', { class: 'canh-bao-dong', role: 'alert' }, [el('strong', { text: 'Không ghi được, sửa các lỗi sau (có thể dán lại cho Claude sửa):' }), el('ul', {}, r.loi.map(dongLoi))]));
      if (r.trangThai === 'LOI') return;
      if (r.vanBan) kq.appendChild(el('p', {}, ['Văn bản: ', el('strong', { text: r.vanBan.soKyHieu }), r.vanBan.trichYeu ? ' — ' + r.vanBan.trichYeu : '', r.vanBan.moi ? ' (sẽ thêm vào danh mục)' : ' (đã có)']));
      if (r.nhiemVu.length) kq.appendChild(ui.bangThe(['Nhiệm vụ', 'Chủ trì', 'Hạn', 'Đầu vào cần'], r.nhiemVu.map(function (n) { return [n.tenNhiemVu, n.coQuanChuTri ? o.tenDV(n.coQuanChuTri) : '', ui.ngayVN(n.thoiHanThucHien), n.soDauVao || '']; })));
      if (r.boQua.length) kq.appendChild(el('p', { class: 'phu', text: 'Bỏ qua ' + r.boQua.length + ' nhiệm vụ đã có trong hệ thống.' }));
      if (r.nhac.length) kq.appendChild(el('details', { open: true }, [el('summary', { text: 'Cần xem lại (' + r.nhac.length + ')' }), el('ul', {}, r.nhac.map(dongLoi))]));
      if (!r.nhiemVu.length) return;
      var ghi = el('button', { type: 'button', class: 'nut nut-chinh', 'data-test': 'nut-ghi-hop-dong', text: 'Ghi ' + r.nhiemVu.length + ' nhiệm vụ (chờ xác nhận)', onclick: function () {
        ui.ban(ghi, goi('ghi')).then(function (g) {
          if (g.trangThai === 'LOI') { ve(g); return; }
          ui.dongTamTruot(); ui.thongBao('Đã ghi ' + g.maNhiemVu.length + ' nhiệm vụ, phiếu ' + g.maPhieu + '. Xem lại rồi bấm Xác nhận.', 'thanh-cong'); return o.sau();
        }).catch(function (e) { ui.thongBao(e.message, 'loi'); });
      } });
      kq.appendChild(el('div', { class: 'hang-nut' }, [ghi]));
    }
    ui.moTamTruot('Dán từ Claude', el('form', { class: 'bieu-mau', novalidate: true, onsubmit: function (ev) {
      ev.preventDefault(); if (!chu.value.trim()) { ui.thongBao('Dán nội dung hợp đồng JSON vào ô trước', 'loi'); return; }
      ui.ban(kiem, goi('xemTruoc')).then(ve).catch(function (e) { ui.thongBao(e.message, 'loi'); });
    } }, [el('p', { class: 'goi-y', text: 'Dùng khi hộp chờ tự động chưa chạy, hoặc khi soạn trong phiên trò chuyện không nối được Google Drive. Sao chép khối JSON Claude soạn, dán vào đây.' }), ui.truong('Hợp đồng JSON', chu, { khoa: 'hopDong' }), el('div', { class: 'hang-nut' }, [kiem]), kq]));
  }
  return { mo: mo };
})();
