// ui.js — thành phần giao diện dùng chung: tạo phần tử, thông báo nổi, tấm trượt, bảng, biểu mẫu theo sơ đồ, ô số.
window.HTTD3 = window.HTTD3 || {};
HTTD3.ui = (function () {
  // Tạo phần tử: el('div', {class:'x', 'data-test':'y', onclick: fn}, [con...]).
  function el(tag, attrs, children) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === undefined || v === null || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.indexOf('on') === 0 && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, '');
      else e.setAttribute(k, v);
    });
    (Array.isArray(children) ? children : (children !== undefined ? [children] : [])).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return e;
  }

  // Thông báo nổi; loai: 'thanh-cong' | 'loi' | 'thuong'. Tự ẩn sau 6 giây (lỗi: 10 giây).
  function thongBao(noiDung, loai) {
    var goc = document.getElementById('thong-bao');
    var muc = el('div', { class: 'muc', 'data-loai': loai || 'thuong', 'data-test': 'thong-bao' }, [el('span', { text: noiDung }), el('button', { type: 'button', 'aria-label': 'Đóng', text: '×', onclick: function () { muc.remove(); } })]);
    goc.querySelectorAll('.muc').forEach(function (m) { m.remove(); });
    goc.appendChild(muc);
    setTimeout(function () { if (muc.parentNode) muc.remove(); }, loai === 'loi' ? 10000 : 6000);
    return muc;
  }

  // Tấm trượt: phải trên máy tính, toàn màn trên điện thoại. Trả phần tử nội dung.
  // tuyChon: {goc, test, khongDongKhiBamNen, hoiKhiDong: function → câu hỏi trước khi đóng hoặc '', khiDong: function chạy khi NGƯỜI DÙNG đóng}.
  function moTamTruot(tieuDe, phanTu, tuyChon) {
    tuyChon = tuyChon || {};
    var goc = document.getElementById(tuyChon.goc || 'tam-truot'), daGo = false, tuNen = false;
    // Người dùng đóng tấm. voTinh = bấm nền hoặc phím Esc: đang gõ dở thì hỏi lại; nút × là chủ ý nên chỉ hỏi khi tấm có hoiKhiDong.
    function nguoiDong(voTinh) {
      var cau = tuyChon.hoiKhiDong ? tuyChon.hoiKhiDong() : voTinh && daGo ? 'Đóng và bỏ nội dung đang nhập?' : '';
      if (cau && !window.confirm(cau)) return;
      dongTamTruot(goc.id); if (tuyChon.khiDong) tuyChon.khiDong();
    }
    goc.innerHTML = '';
    var noi = el('div', { class: 'noi', role: 'dialog', 'aria-modal': 'true', 'aria-label': tieuDe, 'data-test': tuyChon.test || 'tam-truot', oninput: function () { daGo = true; } }, [
      el('div', { class: 'dau' }, [el('h2', { text: tieuDe }), el('button', { type: 'button', class: 'nut nut-phu nut-bieu-tuong', 'aria-label': 'Đóng', text: '×', onclick: function () { nguoiDong(false); } })]),
      phanTu
    ]);
    goc.appendChild(noi);
    goc.hidden = false;
    // Chỉ đóng khi cả lúc nhấn xuống cũng ở nền: bôi đen chữ rồi thả chuột ra ngoài không phải là muốn đóng.
    goc.onmousedown = function (ev) { tuNen = ev.target === goc; };
    goc.onclick = function (ev) { if (ev.target === goc && tuNen && !tuyChon.khongDongKhiBamNen) nguoiDong(true); tuNen = false; };
    goc._khiEsc = tuyChon.khongDongKhiBamNen ? null : function () { nguoiDong(true); };
    var oDau = noi.querySelector('input, select, textarea, button.nut-chinh'); if (oDau) setTimeout(function () { oDau.focus(); }, 50);
    return noi;
  }
  // Đóng tấm trượt (mặc định #tam-truot; truyền id để đóng lớp phủ khác như #dang-nhap-lai).
  function dongTamTruot(id) { var goc = document.getElementById(id || 'tam-truot'); if (goc) { goc.hidden = true; goc.innerHTML = ''; goc._khiEsc = null; } }
  // Esc đóng tấm trên cùng. Đang gõ dấu tiếng Việt (isComposing) thì Esc là của bộ gõ.
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape' || ev.isComposing) return;
    var mo = ['dang-nhap-lai', 'tam-xem', 'tam-truot'].map(function (id) { return document.getElementById(id); }).filter(function (g) { return g && !g.hidden; })[0];
    if (mo && mo._khiEsc) { ev.preventDefault(); mo._khiEsc(); }
  });

  // ----- Nội dung chưa lưu -----
  // Màn đang mở đăng ký hàm trả câu mô tả phần chưa lưu ('' nếu không có). Dùng khi đổi màn, đổi kỳ/thẻ và khi đóng trang.
  var _chuaLuu = null;
  function datChuaLuu(fn) { _chuaLuu = fn || null; }
  function chuaLuu() { return _chuaLuu ? _chuaLuu() || '' : ''; }
  function choRoi() { var c = chuaLuu(); return !c || window.confirm(c + ' Rời đi và bỏ nội dung này?'); }
  window.addEventListener('beforeunload', function (ev) { if (chuaLuu()) { ev.preventDefault(); ev.returnValue = ''; } });
  // Ô chọn đổi phạm vi đang xem: không đồng ý bỏ nội dung thì trả ô về giá trị cũ.
  function doiNeuDuoc(ev, cu, lam) { if (!choRoi()) { ev.target.value = cu; return; } lam(ev.target.value); }

  // Hiển thị một giá trị theo kiểu cột.
  function hienThi(c, v, thamChieu) {
    if (v === undefined || v === null || v === '') return '';
    if (c.kieu === 'boolean') return v ? 'Có' : 'Không';
    if (c.kieu === 'multiselect') return (Array.isArray(v) ? v : [v]).map(function (x) { return tenThamChieu(c, x, thamChieu); }).join(', ');
    if (c.kieu === 'ref') return tenThamChieu(c, v, thamChieu);
    if (c.kieu === 'json') return typeof v === 'string' ? v : JSON.stringify(v);
    if (c.kieu === 'datetime') return String(v).replace('T', ' ').slice(0, 16);
    return String(v);
  }
  function tenThamChieu(c, ma, thamChieu) {
    var ds = c.thamChieu && thamChieu && thamChieu[c.thamChieu];
    if (!ds) return ma;
    var r = ds.find(function (x) { return x.ma === ma; });
    return r ? (r.ten + ' (' + ma + ')') : ma;
  }

  // Bảng dữ liệu: cot = cột của sơ đồ, dong = bản ghi, khiBamDong(banGhi).
  function veBang(o) {
    var cot = o.cot.filter(function (c) { return !c.heThong || c.khoa === 'tinhTrang'; });
    var thead = el('thead', {}, [el('tr', {}, cot.map(function (c) { return el('th', { text: c.ten, scope: 'col' }); }))]);
    var tbody = el('tbody', {}, o.dong.map(function (r) {
      return el('tr', { 'data-ma': r[o.khoaChinh], 'data-ngung': r.tinhTrang === 'Ngừng' ? 'true' : null, tabindex: '0', onclick: function () { o.khiBamDong && o.khiBamDong(r); }, onkeydown: function (ev) { if (ev.key === 'Enter') o.khiBamDong && o.khiBamDong(r); } },
        cot.map(function (c) { var v = hienThi(c, r[c.khoa], o.thamChieu); return el('td', { title: v, text: v }); }));
    }));
    if (!o.dong.length) return el('div', { class: 'rong' }, [el('div', { class: 'bieu-tuong', text: '📭' }), el('p', { text: o.thongBaoRong || 'Chưa có dữ liệu. Bấm "Thêm" để tạo dòng đầu tiên.' })]);
    return el('div', { class: 'cuon-ngang' }, [el('table', { class: 'bang', 'data-test': 'bang' }, [thead, tbody])]);
  }

  // Biểu mẫu sinh từ sơ đồ. Trả {phanTu, layGiaTri(), datLoi(khoa, thongBao), xoaLoi()}.
  function veBieuMau(o) {
    var cot = o.cot.filter(function (c) { return !c.heThong && !c.chiDoc && !(o.an && o.an.indexOf(c.khoa) >= 0); });
    var banGhi = o.banGhi || {}, truongTheoKhoa = {};
    var form = el('form', { class: 'bieu-mau', novalidate: true, onsubmit: function (ev) { ev.preventDefault(); o.khiGui && o.khiGui(); } });
    cot.forEach(function (c) {
      var id = 'o-' + c.khoa, dieuKhien, giaTri = banGhi[c.khoa];
      var khoaChinhDaCo = c.khoaChinh && o.suaBanGhi;
      if (c.kieu === 'select' || (c.kieu === 'ref' && o.thamChieu && o.thamChieu[c.thamChieu])) {
        var ds = c.kieu === 'select' ? (c.tuyChon || []).map(function (x) { return { ma: x, ten: x }; }) : o.thamChieu[c.thamChieu];
        dieuKhien = el('select', { id: id, name: c.khoa, 'data-test': 'o-' + c.khoa, disabled: khoaChinhDaCo }, [el('option', { value: '', text: '— chọn —' })].concat(ds.map(function (x) { return el('option', { value: x.ma, text: x.ma === x.ten ? x.ten : x.ten + ' (' + x.ma + ')', selected: giaTri === x.ma }); })));
      } else if (c.kieu === 'multiselect') {
        var tuy = c.tuyChon ? c.tuyChon.map(function (x) { return { ma: x, ten: x }; }) : ((o.thamChieu && o.thamChieu[c.thamChieu]) || []);
        var chon = Array.isArray(giaTri) ? giaTri : [];
        dieuKhien = el('div', { class: 'nhom-chon', id: id, 'data-test': 'o-' + c.khoa }, tuy.map(function (x) { return el('label', {}, [el('input', { type: 'checkbox', name: c.khoa, value: x.ma, checked: chon.indexOf(x.ma) >= 0 }), el('span', { text: x.ma === x.ten ? x.ten : x.ten + ' (' + x.ma + ')' })]); }));
      } else if (c.kieu === 'boolean') {
        dieuKhien = el('div', { class: 'nhom-chon', id: id, 'data-test': 'o-' + c.khoa }, [el('label', {}, [el('input', { type: 'checkbox', name: c.khoa, checked: !!giaTri }), el('span', { text: 'Có' })])]);
      } else if (c.kieu === 'textarea' || c.kieu === 'json') {
        dieuKhien = el('textarea', { id: id, name: c.khoa, 'data-test': 'o-' + c.khoa, text: c.kieu === 'json' && giaTri && typeof giaTri !== 'string' ? JSON.stringify(giaTri, null, 2) : (giaTri || '') });
      } else {
        var type = c.kieu === 'number' ? 'number' : c.kieu === 'date' ? 'date' : c.kieu === 'email' ? 'email' : c.kieu === 'datetime' ? 'datetime-local' : 'text';
        dieuKhien = el('input', { class: 'o-nhap', id: id, name: c.khoa, type: type, step: c.kieu === 'number' ? 'any' : null, value: giaTri === undefined || giaTri === null ? '' : (c.kieu === 'datetime' ? String(giaTri).slice(0, 16) : giaTri), 'data-test': 'o-' + c.khoa, readonly: khoaChinhDaCo, inputmode: c.kieu === 'number' ? 'decimal' : null });
      }
      var truong = el('div', { class: 'truong', 'data-khoa': c.khoa }, [
        el('label', { for: id }, [c.ten, c.batBuoc ? el('span', { class: 'bat-buoc', text: ' *', 'aria-hidden': 'true' }) : null]),
        dieuKhien,
        c.goiY ? el('div', { class: 'goi-y', text: c.goiY }) : null,
        el('div', { class: 'loi', 'data-loi': c.khoa })
      ]);
      truongTheoKhoa[c.khoa] = truong; form.appendChild(truong);
    });
    if (o.them) o.them.forEach(function (p) { form.appendChild(p); });
    function layGiaTri() {
      var r = {};
      cot.forEach(function (c) {
        var ten = c.khoa;
        if (c.kieu === 'multiselect') r[ten] = Array.prototype.map.call(form.querySelectorAll('input[name="' + ten + '"]:checked'), function (i) { return i.value; });
        else if (c.kieu === 'boolean') r[ten] = !!form.querySelector('input[name="' + ten + '"]').checked;
        else {
          var v = form.elements[ten] ? form.elements[ten].value : '';
          if (c.kieu === 'number') r[ten] = v === '' ? '' : Number(v);
          else if (c.kieu === 'json') { try { r[ten] = v ? JSON.parse(v) : ''; } catch (e) { r[ten] = v; } }
          else if (c.kieu === 'datetime' && v) r[ten] = v.length === 16 ? v + ':00+07:00' : v;
          else r[ten] = typeof v === 'string' ? v.trim() : v;
        }
      });
      return r;
    }
    function datLoi(khoa, thongBao) { var t = truongTheoKhoa[khoa] || form.querySelector('[data-khoa="' + khoa + '"]'); if (!t) return; t.classList.add('co-loi'); var l = t.querySelector('.loi'); if (l) l.textContent = thongBao; }
    function xoaLoi() { form.querySelectorAll('.truong.co-loi').forEach(function (t) { t.classList.remove('co-loi'); t.querySelector('.loi').textContent = ''; }); }
    return { phanTu: form, layGiaTri: layGiaTri, datLoi: datLoi, xoaLoi: xoaLoi };
  }

  // Áp lỗi API lên biểu mẫu: chiTiet = [{khoa, thongBao}].
  function apLoi(bieuMau, err) {
    bieuMau.xoaLoi();
    if (err && Array.isArray(err.chiTiet)) err.chiTiet.forEach(function (l) { bieuMau.datLoi(l.khoa, l.thongBao || err.message); });
    thongBao(err && err.message ? err.message : 'Có lỗi xảy ra', 'loi');
  }

  function oSo(nhan, giaTri, muc, test) { return el('div', { class: 'o-so', 'data-muc': muc || null, 'data-test': test || null }, [el('div', { class: 'gia-tri', text: String(giaTri) }), el('div', { class: 'nhan', text: nhan })]); }

  function nhanTrangThai(ten, mau) { return el('span', { class: 'nhan-trang-thai', 'data-mau': mau || null, text: ten }); }

  // Hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD.
  function homNay() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
  function ngayVN(iso) { iso = String(iso || ''); return /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : iso; }
  function gioVN(iso) { iso = String(iso || ''); return iso.length >= 16 ? iso.slice(11, 16) + ' ' + ngayVN(iso) : ngayVN(iso); }
  // Số kiểu Việt Nam: 1.234,5 (tối đa 2 chữ số thập phân, hoặc le chữ số).
  function so(v, le) { return v === '' || v === null || v === undefined || isNaN(Number(v)) ? '' : Number(v).toLocaleString('vi-VN', { maximumFractionDigits: le || 2 }); }
  // Bỏ dấu chấm cuối để ghép câu báo lỗi vào giữa câu khác.
  function boCham(s) { return String(s || '').replace(/[.\s]+$/, ''); }
  // Đếm số để đặt id cho nhãn–ô nhập không trùng nhau khi một màn có nhiều biểu mẫu.
  var _stt = 0;
  // Một trường: nhãn, điều khiển, gợi ý, chỗ báo lỗi. khoa để đặt lỗi bằng datLoiTruong.
  function truong(nhan, dieuKhien, tc) {
    tc = tc || {}; if (!dieuKhien.id) dieuKhien.id = 'dk-' + (++_stt);
    return el('div', { class: 'truong' + (tc.hep ? ' truong-hep' : ''), 'data-khoa': tc.khoa || null }, [el('label', { for: dieuKhien.id }, [nhan, tc.batBuoc ? el('span', { class: 'bat-buoc', text: ' *', 'aria-hidden': 'true' }) : null]), dieuKhien,
      tc.goiY ? el('div', { class: 'goi-y', text: tc.goiY }) : null, el('div', { class: 'loi', role: 'alert' })]);
  }
  // Đặt lỗi cho các trường trong khung: ds = [{khoa, thongBao}]; gọi với [] để xóa lỗi. Đưa con trỏ tới ô lỗi đầu tiên.
  function datLoiTruong(khung, ds) {
    khung.querySelectorAll('.truong.co-loi').forEach(function (t) { t.classList.remove('co-loi'); t.querySelector('.loi').textContent = ''; });
    var dau = null;
    (ds || []).forEach(function (l) { var t = khung.querySelector('.truong[data-khoa="' + l.khoa + '"]'); if (!t) return; t.classList.add('co-loi'); t.querySelector('.loi').textContent = l.thongBao; dau = dau || t; });
    if (dau) { var o = dau.querySelector('input, select, textarea'); if (o) o.focus(); }
    return !!dau;
  }
  // Danh sách chọn: ds = [[giaTri, nhan]].
  function oChon(ds, giaTri, attrs) {
    var s = el('select', attrs || {}, ds.map(function (x) { return el('option', { value: x[0], text: x[1] }); }));
    s.value = giaTri === undefined || giaTri === null ? '' : giaTri; return s;
  }
  // Bảng đơn giản: tieuDe = [chữ], dong = [[ô]] (ô là chữ hoặc phần tử). Trên điện thoại mỗi dòng thành một thẻ.
  function bangThe(tieuDe, dong, attrs) {
    return el('div', { class: 'cuon-ngang' }, [el('table', Object.assign({ class: 'bang bang-the' }, attrs || {}), [el('thead', {}, [el('tr', {}, tieuDe.map(function (t) { return el('th', { scope: 'col', text: t }); }))]),
      el('tbody', {}, dong.map(function (d) { return el('tr', {}, d.map(function (o, i) { return el('td', { 'data-nhan': tieuDe[i] }, [o === undefined || o === null ? '' : typeof o === 'number' ? String(o) : o]); })); }))])]);
  }
  function rong(bieuTuong, chu, con) { return el('div', { class: 'rong' }, [el('div', { class: 'bieu-tuong', text: bieuTuong }), el('p', { text: chu })].concat(con || [])); }
  // Hộp hỏi lý do: tiêu đề, giải thích, nút chỉ mở khi đã ghi. khiGui(lyDo) trả Promise.
  function hoiLyDo(tieuDe, giaiThich, chuNut, khiGui, testNut) {
    var o = el('textarea', { 'data-test': 'o-ly-do' }), loi = el('p', { class: 'loi', role: 'alert' }), nut = el('button', { type: 'submit', class: 'nut nut-chinh', 'data-test': testNut || 'nut-xac-nhan-ly-do', text: chuNut, disabled: true });
    o.addEventListener('input', function () { nut.disabled = !o.value.trim(); });
    // Xong mà khiGui đã mở tấm khác (ví dụ mở lại chi tiết) thì không đóng nhầm tấm đó.
    moTamTruot(tieuDe, el('form', { class: 'bieu-mau', onsubmit: function (ev) { ev.preventDefault(); loi.textContent = ''; ban(nut, khiGui(o.value.trim())).then(function () { if (o.isConnected) dongTamTruot(); }).catch(function (e) { loi.textContent = e.message; }); } },
      [giaiThich ? el('p', { class: 'goi-y', text: giaiThich }) : null, truong('Lý do', o, { batBuoc: true }), loi, el('div', { class: 'hang-nut' }, [nut])]), { test: 'tam-ly-do' });
  }
  // Sao chép chữ vào bộ nhớ tạm; trình duyệt cũ hoặc chặn quyền thì dùng cách chọn–sao chép.
  function saoChep(chu, thongDiep) {
    function cu() {
      var o = el('textarea', { style: 'position:fixed;top:0;left:0;opacity:0' }); o.value = chu; document.body.appendChild(o); o.select();
      var duoc = false; try { duoc = document.execCommand('copy'); } catch (e) { /* báo bên dưới */ } document.body.removeChild(o);
      if (!duoc) throw new Error('khong sao chep duoc');
    }
    return (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(chu).catch(cu) : Promise.resolve().then(cu))
      .then(function () { thongBao(thongDiep || 'Đã sao chép', 'thanh-cong'); return true; }).catch(function () { thongBao('Trình duyệt không cho sao chép tự động. Hãy bôi đen và sao chép tay.', 'loi'); return false; });
  }
  // Tải dữ liệu rồi vẽ; lỗi thì hiện câu báo và nút Thử lại.
  function taiVaVe(vung, layDuLieu, ve) {
    vung.innerHTML = ''; vung.appendChild(el('p', { class: 'dang-tai', text: 'Đang tải…' }));
    return layDuLieu().then(function (kq) { vung.innerHTML = ''; ve(kq); }).catch(function (e) {
      vung.innerHTML = ''; vung.appendChild(el('p', { class: 'loi', role: 'alert', text: e.message }));
      vung.appendChild(el('div', { class: 'hang-nut' }, [el('button', { type: 'button', class: 'nut nut-phu', text: 'Thử lại', onclick: function () { taiVaVe(vung, layDuLieu, ve); } })]));
      if (!e.ma) console.error(e);
    });
  }

  // Nút có trạng thái bận trong khi chờ Promise.
  function ban(nut, promise) { nut.setAttribute('aria-busy', 'true'); nut.disabled = true; return promise.finally(function () { nut.removeAttribute('aria-busy'); nut.disabled = false; }); }

  return { datChuaLuu: datChuaLuu, chuaLuu: chuaLuu, choRoi: choRoi, doiNeuDuoc: doiNeuDuoc, boCham: boCham, el: el, thongBao: thongBao, moTamTruot: moTamTruot, dongTamTruot: dongTamTruot, veBang: veBang, veBieuMau: veBieuMau, apLoi: apLoi, oSo: oSo, nhanTrangThai: nhanTrangThai, hienThi: hienThi, ban: ban,
    boDau: function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); },
    homNay: homNay, ngayVN: ngayVN, gioVN: gioVN, so: so, truong: truong, datLoiTruong: datLoiTruong, oChon: oChon, bangThe: bangThe, rong: rong, hoiLyDo: hoiLyDo, taiVaVe: taiVaVe, saoChep: saoChep };
})();
