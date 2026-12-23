// bao-cao.js — giai đoạn 4: màn "Báo cáo": lập báo cáo tuần, tháng, quý, 6 tháng, năm, khoảng ngày, chuyên đề từ dữ liệu; sửa, lưu, sao chép, tải .docx.
window.HTTD3 = window.HTTD3 || {};
HTTD3.baoCao = (function () {
  var ui = HTTD3.ui, api = HTTD3.api, el = ui.el;
  var LOAI = [['TUAN', 'Báo cáo tuần'], ['THANG', 'Báo cáo tháng'], ['QUY', 'Báo cáo quý'], ['6THANG', 'Báo cáo 6 tháng'], ['NAM', 'Báo cáo năm'], ['TUY_CHON', 'Khoảng ngày tự chọn'], ['CHUYEN_DE', 'Báo cáo chuyên đề']], LOAI_KY = { QUY: 'Quý', '6THANG': '6 tháng', NAM: 'Năm' };
  var _vung, _d, _loai = 'TUAN';
  function congNgay(iso, n) { return new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function cuoiThang(ym) { return new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).toISOString().slice(0, 10); }

  function ve(goc) {
    goc.innerHTML = ''; goc.appendChild(el('div', { class: 'dau-muc', 'data-test': 'man-bao-cao' }, [el('h1', { text: 'Báo cáo' })])); _vung = el('div'); goc.appendChild(_vung); return tai();
  }
  function tai() { return ui.taiVaVe(_vung, function () { return api.goiApi('sinhBaoCao.doc', {}); }, function (d) { _d = d; _vung.appendChild(veLap()); _vung.appendChild(veDaLuu()); }); }

  // ----- Lập mới -----
  function veLap() {
    var vungKy = el('div'), lay = null, loi = el('p', { class: 'loi', role: 'alert' });
    var loai = ui.oChon(LOAI, _loai, { 'data-test': 'bcs-loai', onchange: function () { _loai = loai.value; veKy(); } });
    var lv = _d.linhVuc.length > 1 ? el('div', { class: 'luoi-chon', role: 'group', 'aria-label': 'Lĩnh vực' }, _d.linhVuc.map(function (l) { return el('label', { class: 'chon-tat' }, [el('input', { type: 'checkbox', value: l.maLinhVuc }), ' ' + l.tenLinhVuc]); })) : null;
    var vb = ui.oChon([['', 'Mọi văn bản giao']].concat(_d.vanBan.map(function (v) { return [v.maVanBan, v.soKyHieu + (v.trichYeu ? ' — ' + v.trichYeu.slice(0, 70) : '')]; })), '', { 'data-test': 'bcs-van-ban' });
    var ct = _d.chiDonVi ? null : el('input', { type: 'checkbox', 'data-test': 'bcs-chi-tieu' }), nut = el('button', { type: 'submit', class: 'nut nut-chinh', 'data-test': 'nut-tao-bao-cao', text: 'Tạo báo cáo' });
    function oNgay(test, v) { return el('input', { class: 'o-nhap', type: 'date', 'data-test': test, value: v || '' }); }
    function veKy() {
      vungKy.innerHTML = ''; if (ct) ct.checked = !!LOAI_KY[_loai];
      if (_loai === 'TUAN') {
        var ds = []; for (var i = 0; i < 9; i++) { var tu = congNgay(_d.tuan.tuNgay, -7 * i), den = congNgay(tu, 6); ds.push([tu + '|' + den, (i === 0 ? 'Tuần này: ' : i === 1 ? 'Tuần trước: ' : '') + ui.ngayVN(tu) + ' – ' + ui.ngayVN(den)]); }
        var t = ui.oChon(ds, ds[0][0], { 'data-test': 'bcs-tuan' }); vungKy.appendChild(ui.truong('Tuần', t, { khoa: 'tuNgay' })); lay = function () { var p = t.value.split('|'); return { tuNgay: p[0], denNgay: p[1] }; };
      } else if (_loai === 'THANG') {
        var th = el('input', { class: 'o-nhap', type: 'month', 'data-test': 'bcs-thang', value: _d.homNay.slice(0, 7) }); vungKy.appendChild(ui.truong('Tháng', th, { khoa: 'tuNgay' })); lay = function () { return /^\d{4}-\d{2}$/.test(th.value) ? { tuNgay: th.value + '-01', denNgay: cuoiThang(th.value) } : {}; };
      } else if (LOAI_KY[_loai]) {
        var k = _d.dsKy.filter(function (q) { return q.loaiKy === LOAI_KY[_loai]; }).sort(function (a, b) { return a.denNgay < b.denNgay ? 1 : -1; }), dang = k.filter(function (q) { return q.tuNgay <= _d.homNay && q.denNgay >= _d.homNay; })[0];
        if (!k.length) { vungKy.appendChild(el('p', { class: 'goi-y', text: 'Chưa có kỳ loại này trong danh mục Kỳ báo cáo. Nhờ quản trị thêm, hoặc chọn "Khoảng ngày tự chọn".' })); lay = function () { return {}; }; return; }
        var ky = ui.oChon(k.map(function (q) { return [q.maKy, q.tenKy]; }), dang ? dang.maKy : k[0].maKy, { 'data-test': 'bcs-ky' }); vungKy.appendChild(ui.truong('Kỳ', ky, { khoa: 'kyBaoCao' })); lay = function () { return { kyBaoCao: ky.value }; };
      } else {
        var a = oNgay('bcs-tu-ngay', _d.homNay.slice(0, 8) + '01'), b = oNgay('bcs-den-ngay', _d.homNay), cd = null, td = null;
        if (_loai === 'CHUYEN_DE') {
          td = el('input', { class: 'o-nhap', type: 'text', 'data-test': 'bcs-tieu-de', placeholder: 'Ví dụ: Kết quả triển khai Đề án 06 năm 2026' });
          if (_d.chuyenDe.length) { cd = ui.oChon([['', '— không theo mẫu —']].concat(_d.chuyenDe.map(function (c) { return [c.maLoaiBaoCao, c.tenLoaiBaoCao]; })), '', { 'data-test': 'bcs-chuyen-de' }); vungKy.appendChild(ui.truong('Loại chuyên đề', cd, { khoa: 'maChuyenDe', goiY: 'Khung đề mục lấy từ cột "Phạm vi nội dung" của danh mục này.' })); }
          vungKy.appendChild(ui.truong('Tiêu đề báo cáo', td, { khoa: 'tieuDe' }));
        }
        vungKy.appendChild(el('div', { class: 'luoi-truong' }, [ui.truong('Từ ngày', a, { khoa: 'tuNgay' }), ui.truong('Đến ngày', b, { khoa: 'denNgay' })]));
        lay = function () { return { tuNgay: a.value, denNgay: b.value, maChuyenDe: cd ? cd.value : '', tieuDe: td ? td.value : '' }; };
      }
    }
    veKy();
    var form = el('form', { class: 'the', novalidate: true, onsubmit: function (ev) {
      ev.preventDefault(); loi.textContent = '';
      var yc = Object.assign({ loai: _loai, linhVuc: lv ? Array.prototype.map.call(lv.querySelectorAll('input:checked'), function (i) { return i.value; }) : [], vanBan: vb.value, kemChiTieu: !!(ct && ct.checked) }, lay());
      ui.ban(nut, api.goiApi('sinhBaoCao.sinh', yc)).then(function (r) { veSoan(r); }).catch(function (e) { if (!ui.datLoiTruong(form, e.chiTiet || [])) loi.textContent = e.message; });
    } }, [el('h2', { text: 'Lập báo cáo' }), ui.truong('Loại báo cáo', loai, { khoa: 'loai' }), vungKy,
      el('details', {}, [el('summary', { text: 'Thu hẹp phạm vi' }), lv ? ui.truong('Lĩnh vực (không chọn là tất cả)', lv, { khoa: 'linhVuc' }) : null, ui.truong('Văn bản giao', vb, { khoa: 'vanBan' })]),
      ct ? el('label', { class: 'chon-tat' }, [ct, ' Kèm bảng số liệu chỉ tiêu']) : null, loi, el('div', { class: 'hang-nut' }, [nut]),
      el('p', { class: 'goi-y', text: 'Báo cáo lấy từ nhiệm vụ, báo cáo kỳ và số liệu đang có. Chỗ cần tự viết có nền vàng [Điền: …].' })]);
    return form;
  }

  function veDaLuu() {
    var khung = el('section', {}, [el('h2', { text: 'Báo cáo đã lưu' })]);
    if (!_d.daSinh.length) { khung.appendChild(el('p', { class: 'phu', text: 'Chưa có báo cáo nào được lưu.' })); return khung; }
    _d.daSinh.forEach(function (r) {
      var ten = (LOAI.find(function (l) { return l[0] === r.loaiBaoCao; }) || ['', r.loaiBaoCao])[1];
      khung.appendChild(el('article', { class: 'the', 'data-test': 'muc-bao-cao', 'data-ma': r.maBaoCao }, [el('p', { class: 'ten-the', text: r.tieuDe }), el('p', { class: 'phu', text: [ten, ui.ngayVN(r.tuNgay) + ' – ' + ui.ngayVN(r.denNgay), r.phamVi, 'lưu ' + ui.gioVN(r.suaLuc || r.taoLuc)].filter(Boolean).join(' · ') }),
        el('p', { class: 'hang-lien-ket' }, [el('button', { type: 'button', class: 'nut-lien-ket', 'data-test': 'nut-mo-bao-cao', text: 'Mở', onclick: function (ev) { ui.ban(ev.currentTarget, api.goiApi('sinhBaoCao.mo', { maBaoCao: r.maBaoCao })).then(function (b) { b.chiXem = !r.duocSua; veSoan(b); }).catch(function (e) { ui.thongBao(e.message, 'loi'); }); } }),
          r.duocSua ? el('button', { type: 'button', class: 'nut-lien-ket', 'data-test': 'nut-xoa-bao-cao', text: 'Xóa', onclick: function (ev) { if (!window.confirm('Xóa báo cáo "' + r.tieuDe + '"?')) return; ui.ban(ev.currentTarget, api.goiApi('sinhBaoCao.xoa', { maBaoCao: r.maBaoCao })).then(tai).catch(function (e) { ui.thongBao(e.message, 'loi'); }); } }) : null])]));
    });
    return khung;
  }

  // ----- Xem, sửa một báo cáo -----
  function chuCoDien(chu) { return String(chu).split(/(\[Điền:[^\]]*\])/).filter(Boolean).map(function (p) { return /^\[Điền:/.test(p) ? el('mark', { text: p }) : p; }); }
  function veNoiDung(noiDung) {
    var ra = el('div', { class: 'xem-bao-cao', 'data-test': 'xem-truoc' }), ul = null;
    HTTD3.docx.tachKhoi(noiDung).forEach(function (k) {
      if (k.loai === 'gach') { if (!ul) { ul = el('ul'); ra.appendChild(ul); } ul.appendChild(el('li', {}, chuCoDien(k.chu))); return; }
      ul = null;
      if (k.loai === 'bang') { var h = k.dong.map(HTTD3.docx.oCuaDong); ra.appendChild(ui.bangThe(h[0], h.slice(1))); }
      else ra.appendChild(el(k.loai === 'muc1' ? 'h3' : k.loai === 'muc2' ? 'h4' : 'p', {}, chuCoDien(k.chu)));
    });
    return ra;
  }
  function veSoan(b) {
    _vung.innerHTML = '';
    var luuRoi = !!b.maBaoCao, td = el('input', { class: 'o-nhap', type: 'text', 'data-test': 'o-tieu-de', value: b.tieuDe, readonly: b.chiXem || null, oninput: danhDau }), nd = el('textarea', { class: 'o-nhap o-soan', rows: '24', 'data-test': 'o-noi-dung', readonly: b.chiXem || null, oninput: danhDau });
    nd.value = b.noiDung;
    var than = el('div'), nhan = el('span', { class: 'phu', 'data-test': 'trang-thai-luu' }), kem = el('input', { type: 'checkbox', checked: true, 'data-test': 'chon-the-thuc' }), sua = false;
    var nutXem = el('button', { type: 'button', role: 'tab', 'data-test': 'nut-xem-truoc', text: 'Xem', onclick: function () { sua = false; veThan(); } }), nutSua = el('button', { type: 'button', role: 'tab', 'data-test': 'nut-sua-noi-dung', text: 'Sửa nội dung', onclick: function () { sua = true; veThan(); } });
    function danhDau() { luuRoi = false; hienLuu(); }
    function hienLuu() { nhan.textContent = b.chiXem ? 'Báo cáo của người khác, chỉ xem' : luuRoi ? 'Đã lưu' : 'Chưa lưu'; }
    function veThan() {
      nutXem.setAttribute('aria-selected', sua ? 'false' : 'true'); nutSua.setAttribute('aria-selected', sua ? 'true' : 'false'); than.innerHTML = '';
      if (!sua) { than.appendChild(veNoiDung(nd.value)); return; }
      than.appendChild(el('p', { class: 'goi-y', text: 'Dòng bắt đầu bằng "# " là đề mục lớn, "## " là đề mục nhỏ, "- " là gạch đầu dòng, "| a | b |" là dòng bảng.' })); than.appendChild(nd);
    }
    function laiCo() { return { tieuDe: td.value.trim(), noiDung: nd.value }; }
    var nutLuu = b.chiXem ? null : el('button', { type: 'button', class: 'nut nut-chinh', 'data-test': 'nut-luu-bao-cao', text: 'Lưu', onclick: function () {
      var gui = laiCo();
      ui.ban(nutLuu, api.goiApi('sinhBaoCao.luu', { maBaoCao: b.maBaoCao || '', banGhi: Object.assign({ loai: b.loai, tuNgay: b.tuNgay, denNgay: b.denNgay, phamVi: b.phamVi }, gui) })).then(function (r) { b.maBaoCao = r.maBaoCao; luuRoi = JSON.stringify(laiCo()) === JSON.stringify(gui); hienLuu(); ui.thongBao('Đã lưu báo cáo', 'thanh-cong'); }).catch(function (e) { ui.thongBao(e.message, 'loi'); });
    } });
    _vung.appendChild(el('p', {}, [el('button', { type: 'button', class: 'nut-lien-ket', 'data-test': 'nut-ve-danh-sach', text: '← Danh sách báo cáo', onclick: function () { if (ui.choRoi()) tai(); } }), ' ', nhan]));
    _vung.appendChild(el('section', { class: 'the' }, [ui.truong('Trích yếu (dòng dưới chữ BÁO CÁO)', td, { khoa: 'tieuDe' }), el('div', { class: 'tab', role: 'tablist' }, b.chiXem ? [nutXem] : [nutXem, nutSua]), than,
      el('label', { class: 'chon-tat' }, [kem, ' File Word có Quốc hiệu, số ký hiệu, nơi nhận, chỗ ký']),
      el('div', { class: 'hang-nut' }, [nutLuu, el('button', { type: 'button', class: 'nut nut-phu', 'data-test': 'nut-tai-docx', text: '⬇ Tải file Word (.docx)', onclick: function () {
        var g = laiCo(), f = HTTD3.docx.tao({ tieuDe: g.tieuDe, noiDung: g.noiDung, theThuc: _d.theThuc, kemTheThuc: kem.checked, ngay: _d.homNay });
        HTTD3.minhChung.luuVe(new Blob([f], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), 'BC - ' + window.MinhChungThuan.tenSach(g.tieuDe).slice(0, 100) + '.docx');
      } }), el('button', { type: 'button', class: 'nut nut-phu', text: '📋 Sao chép chữ', onclick: function () { var g = laiCo(); ui.saoChep(g.tieuDe + '\n\n' + g.noiDung.replace(/^#+ /gm, ''), 'Đã sao chép báo cáo'); } })])]));
    ui.datChuaLuu(function () { return luuRoi || b.chiXem || !td.isConnected ? '' : 'Báo cáo chưa lưu.'; });
    hienLuu(); veThan(); window.scrollTo(0, 0);
  }
  return { ve: ve };
})();
