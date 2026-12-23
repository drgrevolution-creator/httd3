// ghep-bang.js — màn Ghép theo bảng: đọc file bảng ghép (.xlsx) trên trình duyệt, xem trước, ghép nội hàm hàng loạt.
window.HTTD3 = window.HTTD3 || {};
HTTD3.ghepBang = (function () {
  var ui = HTTD3.ui, api = HTTD3.api, el = ui.el;
  var CAN_CU_MAC_DINH = 'Ghép nội hàm theo bảng ghép đã duyệt';
  var KHOA_CAN = ['maChiTieu', 'maTrongBo', 'vaiTro'];

  // Đọc file bảng ghép → {dong:[{maChiTieu, tenChiTieu, maTrongBo, vaiTro}], dongExcel}. Ném lỗi dễ hiểu nếu sai mẫu.
  function docFile(file) {
    var nc = HTTD3.nhapChiTieu;
    return Promise.all([nc.taiSheetJS(), file.arrayBuffer()]).then(function (kq) {
      var XLSX = kq[0], wb;
      try { wb = XLSX.read(new Uint8Array(kq[1]), { type: 'array', dateNF: 'yyyy-mm-dd' }); } catch (e) { throw new Error('Không đọc được file Excel: ' + e.message); }
      if (!wb.Sheets.BangGhep) throw new Error('File không phải bảng ghép: cần sheet "BangGhep" (file bảng ghép do Claude lập).');
      var s = nc.docSheet(XLSX, wb.Sheets.BangGhep);
      if (KHOA_CAN.some(function (k) { return s.khoa.indexOf(k) < 0; })) throw new Error('Sheet "BangGhep" thiếu dòng 1 là mã cột (maChiTieu, maTrongBo, vaiTro…). Đừng sửa hoặc xóa dòng 1.');
      if (!s.dong.length) throw new Error('Sheet "BangGhep" chưa có dòng nào (dữ liệu bắt đầu từ dòng 3).');
      return {
        dong: s.dong.map(function (d) { var r = d.banGhi; return { maChiTieu: r.maChiTieu, tenChiTieu: r.tenChiTieu || '', maTrongBo: r.maTrongBo, vaiTro: r.vaiTro }; }),
        dongExcel: s.dong.map(function (d) { return d.dongExcel; })
      };
    });
  }

  function chip(chu, so, test, mau) { return el('span', { class: 'nhan-trang-thai', 'data-mau': so ? (mau || 'xanh') : null, 'data-test': test, text: chu }); }

  function ve(goc) {
    goc.innerHTML = '';
    var trang = { file: null, duLieu: null, xemTruoc: null };
    var oFile = el('input', { type: 'file', accept: '.xlsx', id: 'chon-file-ghep', class: 'o-nhap', 'data-test': 'chon-file' });
    var oCanCu = el('input', { type: 'text', id: 'can-cu-ghep', class: 'o-nhap', 'data-test': 'o-canCu', value: CAN_CU_MAC_DINH });
    var nutGhep = el('button', { type: 'button', class: 'nut nut-chinh', 'data-test': 'nut-ghep', disabled: true, text: 'Ghép' });
    var vungKetQua = el('div', { 'data-test': 'ket-qua-xem-truoc' });

    goc.appendChild(el('div', { class: 'dau-muc', 'data-test': 'man-ghep-bang' }, [
      el('h1', { text: 'Ghép theo bảng' }),
      el('span', { class: 'phu', text: 'Từ file bảng ghép (.xlsx) · xem trước rồi mới ghép' })
    ]));
    goc.appendChild(el('section', { class: 'the' }, [
      el('p', { text: 'Chọn file bảng ghép đã duyệt (sheet "BangGhep"). Mỗi mã chỉ tiêu chuẩn có một dòng "Gốc": chỉ tiêu chuẩn lấy thông tin từ dòng Gốc, ô còn trống lấy từ các dòng "Ghép theo", không ghi đè ô đã có. Chưa ghép gì cho đến khi bấm "Ghép". Có lỗi thì không ghép dòng nào; chạy lại cùng file không tạo trùng.' }),
      el('div', { class: 'truong' }, [el('label', { for: 'chon-file-ghep', text: 'File bảng ghép' }), oFile]),
      el('div', { class: 'truong' }, [el('label', { for: 'can-cu-ghep', text: 'Căn cứ (ghi vào nhật ký)' }), oCanCu])
    ]));
    goc.appendChild(vungKetQua);
    goc.appendChild(el('div', { class: 'hang-nut' }, [nutGhep]));

    function datDangTai(chu) { vungKetQua.innerHTML = ''; vungKetQua.appendChild(el('p', { class: 'dang-tai', text: chu })); nutGhep.disabled = true; }
    function baoLoiChung(thongBao) { vungKetQua.innerHTML = ''; vungKetQua.appendChild(el('section', { class: 'the' }, [el('p', { class: 'loi', 'data-test': 'loi-file', text: thongBao })])); nutGhep.disabled = true; }

    function veXemTruoc() {
      var d = trang.duLieu, x = trang.xemTruoc, kh = x.keHoach, loi = x.kiemTra.loi || [];
      vungKetQua.innerHTML = '';
      vungKetQua.appendChild(el('section', { class: 'the' }, [
        el('h2', { text: trang.file.name }),
        el('p', { text: d.dong.length + ' dòng · ' + (x.nhom || []).length + ' chỉ tiêu chuẩn' }),
        el('div', { class: 'chip-loc', 'data-test': 'tom-tat' }, [
          chip('Tạo mới ' + kh.soTaoMoi, kh.soTaoMoi, 'so-tao-moi'), chip('Bổ sung chuẩn ' + kh.soBoSungChuan, kh.soBoSungChuan, 'so-bo-sung'),
          chip('Ghép ' + kh.soGhep + ' dòng', kh.soGhep, 'so-ghep'), chip('Giữ nguyên ' + kh.giuNguyen, kh.giuNguyen, 'so-giu')])
      ]));
      if (loi.length) {
        vungKetQua.appendChild(el('section', { class: 'the' }, [
          el('h2', { class: 'loi', text: loi.length + ' lỗi — sửa trong file rồi chọn lại' }),
          el('ul', { 'data-test': 'loi-ghep' }, loi.map(function (l) { return el('li', { text: 'Dòng ' + (d.dongExcel[l.dong - 1] || l.dong + 2) + ': ' + l.thongBao }); }))
        ]));
      } else vungKetQua.appendChild(el('ul', { 'data-test': 'loi-ghep', hidden: true }));
      vungKetQua.appendChild(el('div', { class: 'cuon-ngang the' }, [el('table', { class: 'bang', 'data-test': 'bang-nhom' }, [
        el('thead', {}, [el('tr', {}, ['Mã chuẩn', 'Tên chỉ tiêu chuẩn', 'Số dòng', 'Ghép mới', 'Trạng thái'].map(function (t) { return el('th', { scope: 'col', text: t }); }))]),
        el('tbody', {}, (x.nhom || []).map(function (n) {
          return el('tr', { 'data-ma': n.maChiTieu }, [el('td', { text: n.maChiTieu }), el('td', { text: n.tenChiTieu || '' }), el('td', { text: String(n.soDong) }),
            el('td', { text: String(n.soGhepMoi) }), el('td', { text: n.moi ? 'Tạo mới' : 'Đã có' })]);
        }))
      ])]));
      var coViec = kh.soTaoMoi + kh.soBoSungChuan + kh.soGhep > 0;
      nutGhep.disabled = !x.kiemTra.hopLe || !coViec;
      nutGhep.title = !x.kiemTra.hopLe ? 'Còn lỗi trong file' : (!coViec ? 'Các dòng đã ghép đúng bảng, không có gì để ghép' : '');
    }

    oFile.addEventListener('change', function () {
      var f = oFile.files && oFile.files[0]; if (!f) return;
      trang.file = f; trang.duLieu = null; trang.xemTruoc = null;
      datDangTai('Đang đọc file…');
      docFile(f).then(function (duLieu) {
        trang.duLieu = duLieu;
        datDangTai('Đang so với dữ liệu hiện có…');
        return api.goiApi('chiTieu.ghepBang', { dong: duLieu.dong, cheDo: 'xemTruoc' });
      }).then(function (x) { trang.xemTruoc = x; veXemTruoc(); })
        .catch(function (e) { baoLoiChung(e.message); });
    });

    nutGhep.addEventListener('click', function () {
      if (!trang.duLieu || !trang.xemTruoc) return;
      nutGhep.disabled = true; nutGhep.setAttribute('aria-busy', 'true');
      api.goiApi('chiTieu.ghepBang', { dong: trang.duLieu.dong, cheDo: 'ghi', canCu: oCanCu.value.trim() }).then(function (kq) {
        ui.thongBao('Đã ghép ' + kq.soGhep + ' dòng' + (kq.soTaoMoi ? ' vào ' + kq.soTaoMoi + ' chỉ tiêu chuẩn mới' : '') +
          (kq.soBoSungChuan ? ', bổ sung ' + kq.soBoSungChuan + ' chỉ tiêu chuẩn đã có' : '') + (kq.giuNguyen ? ', giữ nguyên ' + kq.giuNguyen + ' dòng' : '') + '.', 'thanh-cong');
        trang.duLieu = null; trang.xemTruoc = null; oFile.value = '';
        if (HTTD3.chiTieu) HTTD3.chiTieu.lamMoi();
        vungKetQua.innerHTML = '';
        vungKetQua.appendChild(el('section', { class: 'the' }, [el('p', { text: 'Đã ghép xong. Mở màn Chỉ tiêu → thẻ "Chỉ tiêu chuẩn" để xem kết quả.' })]));
      }).catch(function (e) { ui.thongBao(e.message, 'loi'); nutGhep.disabled = false; })
        .then(function () { nutGhep.removeAttribute('aria-busy'); });
    });
  }

  return { ve: ve, docFile: docFile };
})();
