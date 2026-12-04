// viec-cua-toi.js — màn "Việc của tôi" (giai đoạn 2a): nhiệm vụ mình phụ trách, chưa kết thúc, sắp theo hạn hiện hành.
// Bốn ô số: Quá hạn, Đến hạn trong 3 ngày (bấm để lọc); Chờ xác nhận, Cần nhắc (có ở đợt 2b/2c).
// Dùng NhiemVuThuan.viecCuaToi — cùng quy tắc hạn với máy chủ. Màn mặc định sau đăng nhập của CHUYENVIEN.
window.HTTD3 = window.HTTD3 || {};
HTTD3.viecCuaToi = (function () {
  var ui = HTTD3.ui, api = HTTD3.api, el = ui.el;
  var _loc = '';

  // Hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD.
  function homNay() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
  function ngayVN(iso) { iso = String(iso || ''); return /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : iso; }

  function oBam(nhan, giaTri, muc, test, khiBam, dangChon) {
    return el('button', { type: 'button', class: 'o-so o-so-bam', 'data-muc': muc || null, 'data-test': test, 'aria-pressed': dangChon ? 'true' : 'false', onclick: khiBam },
      [el('div', { class: 'gia-tri', text: String(giaTri) }), el('div', { class: 'nhan', text: nhan })]);
  }
  function oSau(nhan, test, dot) {
    return el('div', { class: 'o-so o-so-sau', 'data-test': test, title: 'Chức năng có ở đợt ' + dot }, [el('div', { class: 'gia-tri', text: '—' }), el('div', { class: 'nhan', text: nhan + ' · Có ở đợt ' + dot })]);
  }

  function ve(goc) {
    goc.innerHTML = '';
    var hn = homNay();
    goc.appendChild(el('div', { class: 'dau-muc', 'data-test': 'man-viec-cua-toi' }, [
      el('h1', { text: 'Việc của tôi' }),
      el('span', { class: 'phu', text: 'Hôm nay ' + ngayVN(hn) })
    ]));
    var vung = el('div', {}, [el('p', { class: 'dang-tai', text: 'Đang tải…' })]);
    goc.appendChild(vung);
    return api.goiApi('nhiemVu.doc', {}).then(function (kq) { veNoiDung(vung, kq, hn); })
      .catch(function (e) { vung.innerHTML = ''; vung.appendChild(el('p', { class: 'loi', text: e.message })); });
  }

  function veNoiDung(vung, kq, hn) {
    var NV = window.NhiemVuThuan, dm = kq.danhMuc || {};
    var vc = NV.viecCuaToi(kq.nhiemVu || [], kq.toi || {}, hn, dm.trangThai || []);
    var tenTT = {}, tenDV = {};
    (dm.trangThai || []).forEach(function (t) { tenTT[t.maTrangThai] = t.tenTrangThai; });
    (dm.donVi || []).forEach(function (d) { tenDV[d.maDonVi] = d.tenVietTat || d.maDonVi; });
    function chon(loc) { _loc = _loc === loc ? '' : loc; veNoiDung(vung, kq, hn); }
    vung.innerHTML = '';
    vung.appendChild(el('div', { class: 'luoi-o-so' }, [
      oBam('Quá hạn', vc.quaHan, vc.quaHan ? 'canh-bao' : null, 'o-qua-han', function () { chon('qua-han'); }, _loc === 'qua-han'),
      oBam('Đến hạn trong 3 ngày', vc.denHan3, vc.denHan3 ? 'chu-y' : null, 'o-den-han', function () { chon('den-han'); }, _loc === 'den-han'),
      oBam('Chờ xác nhận', vc.choXacNhan, vc.choXacNhan ? 'chu-y' : null, 'o-cho-xac-nhan', function () { chon('cho-xac-nhan'); }, _loc === 'cho-xac-nhan'),
      oSau('Cần nhắc', 'o-can-nhac', '2c')
    ]));
    var ds = vc.ds.filter(function (n) { return _loc === 'qua-han' ? n._quaHan : _loc === 'den-han' ? n._denHan : _loc === 'cho-xac-nhan' ? n._choXacNhan : true; });
    var tenLoc = { 'qua-han': 'quá hạn', 'den-han': 'đến hạn trong 3 ngày', 'cho-xac-nhan': 'chờ xác nhận (do Claude tạo)' };
    vung.appendChild(el('p', { class: 'phu', text: _loc ? 'Đang lọc: ' + tenLoc[_loc] + ' · bấm lại ô số để bỏ lọc' : vc.ds.length + ' việc đang theo dõi, sắp theo hạn' }));
    var ul = el('ul', { class: 'ds-nhiem-vu', 'data-test': 'ds-viec' });
    if (!ds.length) ul.appendChild(el('li', { class: 'rong' }, [el('div', { class: 'bieu-tuong', text: '🎉' }), el('p', { text: _loc ? 'Không có việc nào trong nhóm này.' : 'Chưa có việc nào giao cho bạn. Nhiệm vụ được gán theo lĩnh vực bạn phụ trách.' })]));
    ds.forEach(function (n) {
      var mau = n._quaHan ? 'do' : n._denHan ? 'vang' : null;
      ul.appendChild(el('li', {}, [el('button', { type: 'button', class: 'dong-nv', 'data-ma': n.maNhiemVu, onclick: function () { HTTD3.nhiemVu.moKhiVao(n.maNhiemVu); location.hash = '#/nhiem-vu'; } }, [
        el('span', { class: 'ten-nv', text: n.tenNhiemVu }),
        el('span', { class: 'o-nv' }, [el('span', { class: 'an-doc', text: 'Chủ trì: ' }), n.coQuanChuTri ? (tenDV[n.coQuanChuTri] || n.coQuanChuTri) : '—']),
        el('span', { class: 'o-nv han-nv', 'data-qua-han': n._quaHan ? 'true' : null }, [el('span', { class: 'an-doc', text: 'Hạn: ' }), n._han ? ngayVN(n._han) + (n._nhanKy ? ' · ' + n._nhanKy : '') : 'Không hạn']),
        el('span', { class: 'o-nv' }, [ui.nhanTrangThai(n._quaHan ? 'Quá hạn' : n._denHan ? 'Đến hạn' : (tenTT[n.trangThai] || n.trangThai || 'Chưa có trạng thái'), mau)]),
        el('span', { class: 'o-nv', text: n.maNhiemVu })
      ])]));
    });
    vung.appendChild(el('div', { class: 'dau-ds-nv', 'aria-hidden': 'true' }, [el('span', { text: 'Việc' }), el('span', { text: 'Chủ trì' }), el('span', { text: 'Hạn hiện hành' }), el('span', { text: 'Tình trạng' }), el('span', { text: 'Mã' })]));
    vung.appendChild(ul);
  }

  return { ve: ve };
})();
