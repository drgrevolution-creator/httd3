// minh-chung.js — giai đoạn 4: khối minh chứng (danh sách file, tải lên, xem, tải về, xóa) dùng chung cho nhiệm vụ, báo cáo kỳ,
// số liệu chỉ tiêu và yêu cầu đầu vào. File đi qua API theo quyền của người đăng nhập, không cần chia sẻ thư mục Drive.
window.HTTD3 = window.HTTD3 || {};
HTTD3.minhChung = (function () {
  var ui = HTTD3.ui, api = HTTD3.api, el = ui.el;
  function M() { return window.MinhChungThuan; }
  function coChu(n) { n = Number(n) || 0; return n >= 1048576 ? ui.so(n / 1048576) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }

  function docBase64(file) {
    return new Promise(function (ok, hong) {
      var r = new FileReader(); r.onerror = function () { hong(new Error('Không đọc được file ' + file.name)); };
      r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.readAsDataURL(file);
    });
  }
  function thanhBlob(kq) { var s = atob(kq.noiDung), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return new Blob([b], { type: kq.loaiFile }); }
  function luuVe(blob, ten) { var u = URL.createObjectURL(blob), a = el('a', { href: u, download: ten }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }

  // Gửi lần lượt từng file; file sai loại hoặc quá lớn bị chặn ngay trên máy. Một file lỗi thì vẫn gửi các file sau và nêu tên file hỏng. → Promise(số file đã gửi).
  function guiFile(loai, ma, dsFile, bao) {
    var ds = Array.prototype.slice.call(dsFile), hong = [], loi = [], xong = 0;
    ds.forEach(function (f) { var s = M().kiemFile(f.name, f.size); if (s) hong.push(f.name + ': ' + s); });
    if (hong.length) { ui.thongBao(hong.join('; '), 'loi'); return Promise.resolve(0); }
    return ds.reduce(function (p, f, i) {
      return p.then(function () { bao('Đang tải lên ' + (i + 1) + '/' + ds.length + ': ' + f.name + '…'); return docBase64(f); })
        .then(function (nd) { return api.goiApi('minhChung.tai', { loaiDoiTuong: loai, maDoiTuong: ma, tenFile: f.name, noiDung: nd }); }).then(function () { xong++; }, function (e) { loi.push(f.name + ': ' + ui.boCham(e.message)); });
    }, Promise.resolve()).then(function () {
      if (loi.length) ui.thongBao((xong ? 'Đã tải lên ' + xong + '/' + ds.length + ' file. ' : '') + 'Chưa lên được, cần gửi lại: ' + loi.join('; ') + '.', 'loi'); else ui.thongBao('Đã tải lên ' + xong + ' file', 'thanh-cong');
      return xong;
    });
  }
  // Nút chọn file. sau(số file đã gửi).
  function nutChon(loai, ma, chu, sau) {
    var tt = el('span', { class: 'phu', role: 'status' }), o = el('input', { type: 'file', multiple: true, class: 'an-doc', 'data-test': 'chon-file', accept: Object.keys(M().DUOI).map(function (d) { return '.' + d; }).join(','), onchange: function () {
      if (!o.files.length) return; nhan.setAttribute('aria-busy', 'true'); o.disabled = true;
      guiFile(loai, ma, o.files, function (s) { tt.textContent = s; }).then(function (n) { tt.textContent = ''; o.value = ''; o.disabled = false; nhan.removeAttribute('aria-busy'); if (n) sau(n); });
    } });
    var nhan = el('label', { class: 'nut nut-phu nut-chon-file' }, [o, chu]);
    return el('div', { class: 'hang-nut' }, [nhan, tt]);
  }

  function xemFile(m, nut) {
    ui.ban(nut, api.goiApi('minhChung.xem', { maMinhChung: m.maMinhChung })).then(function (kq) {
      var b = thanhBlob(kq), cach = M().cachXem(kq.tenFile), u = URL.createObjectURL(b);
      ui.moTamTruot(m.tenFile, el('div', { class: 'xem-file' }, [
        cach === 'anh' ? el('img', { src: u, alt: m.tenFile }) : el('iframe', { src: u, title: m.tenFile }),
        el('div', { class: 'hang-nut' }, [el('a', { class: 'nut nut-phu', href: u, target: '_blank', rel: 'noopener', text: 'Mở ở thẻ mới' }), el('button', { type: 'button', class: 'nut nut-phu', text: 'Tải về', onclick: function () { luuVe(b, m.tenFile); } })])
      ]), { goc: 'tam-xem', test: 'tam-xem-file' });
    }).catch(function (e) { ui.thongBao(e.message, 'loi'); });
  }
  function taiFile(m, nut) { ui.ban(nut, api.goiApi('minhChung.xem', { maMinhChung: m.maMinhChung })).then(function (kq) { luuVe(thanhBlob(kq), m.tenFile); }).catch(function (e) { ui.thongBao(e.message, 'loi'); }); }

  // Vẽ khối minh chứng vào `vung`. moLai(): mở lại tấm đang xem sau hộp hỏi lý do (hộp này dùng chung tấm trượt).
  function veKhoi(vung, loai, ma, moLai) {
    function ve() {
      return ui.taiVaVe(vung, function () { return api.goiApi('minhChung.doc', { loaiDoiTuong: loai, maDoiTuong: ma }); }, function (d) {
        var khoi = el('section', { class: 'khoi-dau-vao', 'data-test': 'khoi-minh-chung' }, [el('h4', { text: 'Minh chứng' + (d.minhChung.length ? ' (' + d.minhChung.length + ')' : '') })]);
        if (d.minhChung.length) khoi.appendChild(el('ul', { class: 'ds-dau-vao' }, d.minhChung.map(function (m) { return dong(m, moLai || ve); })));
        else khoi.appendChild(el('p', { class: 'phu', text: 'Chưa có file nào.' }));
        if (d.duocTai) { khoi.appendChild(nutChon(loai, ma, '📎 Tải file lên', ve)); khoi.appendChild(el('p', { class: 'goi-y', text: 'PDF, Word, Excel, PowerPoint, ảnh, zip; mỗi file tối đa 10 MB.' })); }
        if (d.duocQuet) khoi.appendChild(el('details', {}, [el('summary', { text: 'File lớn hơn 10 MB' }), el('p', { class: 'goi-y', text: 'Bấm "Mở thư mục Drive", kéo file vào, rồi bấm lại nút này để file hiện trong danh sách.' }),
          el('button', { type: 'button', class: 'nut nut-phu', 'data-test': 'nut-quet', text: 'Mở thư mục Drive / cập nhật danh sách', onclick: function (ev) {
            ui.ban(ev.currentTarget, api.goiApi('minhChung.quet', { loaiDoiTuong: loai, maDoiTuong: ma })).then(function (r) {
              if (r.soThem) { ui.thongBao('Đã thêm ' + r.soThem + ' file từ Drive', 'thanh-cong'); return ve(); }
              ev.target.parentNode.appendChild(el('p', {}, [el('a', { href: r.link, target: '_blank', rel: 'noopener', text: 'Thư mục Drive của mục này' })]));
            }).catch(function (e) { ui.thongBao(e.message, 'loi'); });
          } })]));
        vung.appendChild(khoi);
      });
    }
    function dong(m, sauXoa) {
      return el('li', { 'data-test': 'muc-minh-chung', 'data-ma-mc': m.maMinhChung }, [
        el('p', { class: 'ten-file', text: m.tenFile }), el('p', { class: 'phu', text: [m.nguon, coChu(m.kichThuoc), 'tải lên ' + ui.gioVN(m.taiLenLuc), m.moTa].filter(Boolean).join(' · ') }),
        el('p', { class: 'hang-lien-ket' }, [
          M().cachXem(m.tenFile) ? el('button', { type: 'button', class: 'nut-lien-ket', 'data-test': 'nut-xem-file', text: 'Xem', onclick: function (ev) { xemFile(m, ev.currentTarget); } }) : null,
          el('button', { type: 'button', class: 'nut-lien-ket', 'data-test': 'nut-tai-file', text: 'Tải về', onclick: function (ev) { taiFile(m, ev.currentTarget); } }),
          m.link ? el('a', { href: m.link, target: '_blank', rel: 'noopener', class: 'nut-lien-ket', text: 'Mở trên Drive' }) : null,
          m.duocXoa ? el('button', { type: 'button', class: 'nut-lien-ket', 'data-test': 'nut-xoa-file', text: 'Xóa', onclick: function () {
            ui.hoiLyDo('Xóa minh chứng', m.tenFile + '. File vào thùng rác Drive, khôi phục được trong 30 ngày.', 'Xóa', function (lyDo) { return api.goiApi('minhChung.xoa', { maMinhChung: m.maMinhChung, lyDo: lyDo }).then(function () { ui.thongBao('Đã xóa ' + m.tenFile, 'thanh-cong'); return sauXoa(); }); });
          } }) : null])
      ]);
    }
    return ve();
  }
  // Mở tấm trượt chỉ có khối minh chứng.
  function moTam(loai, ma, ten) {
    var vung = el('div'); ui.moTamTruot('Minh chứng', el('div', {}, [ten ? el('p', { class: 'phu', text: ten }) : null, vung]));
    return veKhoi(vung, loai, ma, function () { moTam(loai, ma, ten); });
  }
  function nut(loai, ma, ten) { return el('button', { type: 'button', class: 'nut-lien-ket', 'data-test': 'nut-minh-chung', text: '📎 Minh chứng', onclick: function (ev) { ev.preventDefault(); moTam(loai, ma, ten); } }); }
  return { veKhoi: veKhoi, moTam: moTam, nut: nut, nutChon: nutChon, luuVe: luuVe };
})();
