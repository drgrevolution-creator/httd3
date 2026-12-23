// nhap-nhiem-vu.js — màn Nhập nhiệm vụ kế hoạch từ file mẫu (.xlsx, sheet VanBan + NhiemVu): đọc trên trình duyệt,
// xem trước (máy chủ chạy cùng bộ kiểm tra L1–L12, N1–N7), ghi một lần. Có lỗi thì không ghi dòng nào.
window.HTTD3 = window.HTTD3 || {};
HTTD3.nhapNhiemVu = (function () {
  var ui = HTTD3.ui, api = HTTD3.api, el = ui.el;
  var DONG_DAU_DU_LIEU = 3;
  var SO_DONG_MAU = 200;   // số dòng định dạng chữ sẵn trong file mẫu trống

  function NV() { return window.NhiemVuThuan; }
  function nhap() { return HTTD3.nhapChiTieu; }

  // Đọc file → {vanBan, dong, dongExcel}. Ném lỗi dễ hiểu nếu file không đúng mẫu (chưa gọi máy chủ).
  function docFile(file) {
    return Promise.all([nhap().taiSheetJS(), file.arrayBuffer()]).then(function (kq) {
      var XLSX = kq[0], wb;
      try { wb = XLSX.read(new Uint8Array(kq[1]), { type: 'array', dateNF: 'yyyy-mm-dd' }); } catch (e) { throw new Error('Không đọc được file Excel: ' + e.message); }
      var thieu = ['VanBan', 'NhiemVu'].filter(function (s) { return !wb.Sheets[s]; });
      if (thieu.length) throw new Error('File không đúng mẫu nhiệm vụ: thiếu sheet ' + thieu.map(function (s) { return '"' + s + '"'; }).join(' và ') + '. Bấm "Tải file mẫu trống" để lấy đúng mẫu.');
      var vb = nhap().docSheet(XLSX, wb.Sheets.VanBan), nv = nhap().docSheet(XLSX, wb.Sheets.NhiemVu);
      if (vb.khoa.indexOf('soKyHieu') < 0) throw new Error('Sheet "VanBan" thiếu dòng 1 là mã cột (soKyHieu, ngayBanHanh…). Đừng sửa hoặc xóa dòng 1.');
      if (nv.khoa.indexOf('tenNhiemVu') < 0 || nv.khoa.indexOf('sttTrongVanBan') < 0) throw new Error('Sheet "NhiemVu" thiếu dòng 1 là mã cột (sttTrongVanBan, tenNhiemVu…). Đừng sửa hoặc xóa dòng 1.');
      if (!vb.dong.length) throw new Error('Sheet "VanBan" chưa có thông tin văn bản ở dòng 3.');
      if (!nv.dong.length) throw new Error('Sheet "NhiemVu" chưa có dòng nhiệm vụ nào (từ dòng 3).');
      return { vanBan: vb.dong[0].banGhi, dong: nv.dong.map(function (d) { return d.banGhi; }), dongExcel: nv.dong.map(function (d) { return d.dongExcel; }) };
    });
  }

  // File mẫu trống: dòng 1 khóa, dòng 2 tên cột; các ô dữ liệu định dạng chữ để giữ "0101", "II.3".
  function taiMau() {
    return nhap().taiSheetJS().then(function (XLSX) {
      var nv = NV(), wb = XLSX.utils.book_new();
      function sheet(cot, soDong) {
        var ws = XLSX.utils.aoa_to_sheet([cot, cot.map(function (k) { return nv.TEN_COT[k] || k; })]);
        for (var r = DONG_DAU_DU_LIEU - 1; r < DONG_DAU_DU_LIEU - 1 + soDong; r++) {
          for (var c = 0; c < cot.length; c++) ws[XLSX.utils.encode_cell({ r: r, c: c })] = { t: 's', v: '', z: '@' };
        }
        ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: DONG_DAU_DU_LIEU - 2 + soDong, c: cot.length - 1 } });
        ws['!cols'] = cot.map(function (k) { return { wch: k === 'tenNhiemVu' || k === 'trichYeu' || k === 'noiDung' ? 48 : 18 }; });
        return ws;
      }
      XLSX.utils.book_append_sheet(wb, sheet(nv.COT_VAN_BAN, 1), 'VanBan');
      XLSX.utils.book_append_sheet(wb, sheet(nv.COT_NHIEM_VU, SO_DONG_MAU), 'NhiemVu');
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
        ['Hướng dẫn điền file nhiệm vụ HTTD 3.0'],
        ['1. Không sửa, không xóa dòng 1 (mã cột) và dòng 2 (tên cột). Dữ liệu bắt đầu từ dòng 3.'],
        ['2. Sheet VanBan: một dòng cho văn bản giao nhiệm vụ. Bắt buộc: số ký hiệu, ngày ban hành (dd/mm/yyyy), trích yếu.'],
        ['3. Sheet NhiemVu: mỗi dòng một nhiệm vụ, mỗi dòng MỘT đơn vị chủ trì (nhiều đơn vị chủ trì thì tách dòng 5a, 5b…).'],
        ['4. Số thứ tự trong văn bản (sttTrongVanBan) bắt buộc, không trùng; nhập lại cùng văn bản sẽ khớp theo số thứ tự.'],
        ['5. Đơn vị ghi tên viết tắt hoặc tên đầy đủ như danh mục; nhiều đơn vị phối hợp cách nhau bằng dấu phẩy.'],
        ['6. Thời hạn: ghi ngày (dd/mm/yyyy). Nhiệm vụ định kỳ: ghi chu kỳ (Tháng, Quý, 6 tháng, Năm) và ngày kết thúc theo dõi (có thể để trống).'],
        ['7. Lĩnh vực ghi mã (CCHC, CDS, KHCN…). Để trống người phụ trách: hệ thống tự gán người phụ trách lĩnh vực.'],
        ['8. Mã nhiệm vụ để trống khi thêm mới. Cột ghiChuClaude chỉ để đọc, hệ thống bỏ qua.'],
        ['9. Định dạng ô là chữ (Text). Không mở bằng Excel rồi lưu lại nếu Excel tự đổi định dạng ô.']
      ]), 'HuongDan');
      XLSX.writeFile(wb, 'mau-nhiem-vu-trong.xlsx');
    });
  }

  function chip(nhan, so, test, mau) { return el('span', { class: 'nhan-trang-thai', 'data-mau': so ? (mau || 'xanh') : null, 'data-test': test, text: nhan + ' ' + so }); }

  function ve(goc) {
    goc.innerHTML = '';
    var trang = { file: null, duLieu: null, xemTruoc: null, tenNguoi: {} };
    var oFile = el('input', { type: 'file', accept: '.xlsx', id: 'chon-file-nv', class: 'o-nhap', 'data-test': 'chon-file' });
    var oCanCu = el('input', { type: 'text', id: 'can-cu-nhap-nv', class: 'o-nhap', 'data-test': 'o-canCu', placeholder: 'Để trống: "Nhập kế hoạch <số ký hiệu>"' });
    var nutGhi = el('button', { type: 'button', class: 'nut nut-chinh', 'data-test': 'nut-ghi', disabled: true, text: 'Ghi vào hệ thống' });
    var nutMau = el('button', { type: 'button', class: 'nut nut-phu', 'data-test': 'nut-tai-mau', text: '⬇️ Tải file mẫu trống' });
    var vungKetQua = el('div', { 'data-test': 'ket-qua-xem-truoc' });

    goc.appendChild(el('div', { class: 'dau-muc', 'data-test': 'man-nhap-nhiem-vu' }, [
      el('h1', { text: 'Nhập nhiệm vụ từ file' }),
      el('span', { class: 'phu', text: 'Kế hoạch có phụ lục nhiệm vụ · xem trước rồi mới ghi' })
    ]));
    goc.appendChild(el('section', { class: 'the' }, [
      el('p', { text: 'Chọn file mẫu nhiệm vụ có hai sheet "VanBan" và "NhiemVu". Hệ thống đọc file ngay trên máy, kiểm tra từng dòng theo danh mục đang dùng và cho xem trước; chưa ghi gì cho đến khi bấm "Ghi vào hệ thống". Nhập lại cùng văn bản là cập nhật theo số thứ tự; nhiệm vụ không còn trong file được giữ nguyên.' }),
      el('div', { class: 'hang-nut' }, [nutMau, el('a', { class: 'nut nut-phu', href: '#/nhiem-vu', text: '📋 Về danh sách nhiệm vụ' })]),
      el('div', { class: 'truong', style: 'margin-top: var(--space-3)' }, [el('label', { for: 'chon-file-nv', text: 'File nhiệm vụ (.xlsx)' }), oFile]),
      el('div', { class: 'truong' }, [el('label', { for: 'can-cu-nhap-nv', text: 'Căn cứ (ghi vào nhật ký)' }), oCanCu])
    ]));
    goc.appendChild(vungKetQua);
    goc.appendChild(el('div', { class: 'hang-nut' }, [nutGhi]));

    // Tên người phụ trách để hiện ở phần "gán người" (không bắt buộc; lỗi thì hiện mã).
    api.goiApi('nhiemVu.doc', {}).then(function (kq) {
      ((kq.danhMuc && kq.danhMuc.nguoiPhuTrach) || []).forEach(function (u) { trang.tenNguoi[u.maNguoiDung] = u.hoTen || u.maNguoiDung; });
    }).catch(function () { /* chỉ dùng để hiện tên */ });

    nutMau.addEventListener('click', function () { ui.ban(nutMau, taiMau()).catch(function (e) { ui.thongBao(e.message, 'loi'); }); });

    function datDangTai(chu) { vungKetQua.innerHTML = ''; vungKetQua.appendChild(el('p', { class: 'dang-tai', text: chu })); nutGhi.disabled = true; }
    function baoLoiChung(thongBao) { vungKetQua.innerHTML = ''; vungKetQua.appendChild(el('section', { class: 'the' }, [el('p', { class: 'loi', 'data-test': 'loi-file', text: thongBao })])); nutGhi.disabled = true; }
    function noiDong(l) { return l.dong ? 'Dòng ' + (trang.duLieu.dongExcel[l.dong - 1] || l.dong + DONG_DAU_DU_LIEU - 1) : 'Văn bản'; }
    function chuMuc(l, tenCot) { return noiDong(l) + ': ' + (l.ma ? l.ma + ' · ' : '') + (l.khoa && tenCot[l.khoa] ? tenCot[l.khoa] + ' — ' : '') + l.thongBao; }

    function veXemTruoc() {
      var d = trang.duLieu, x = trang.xemTruoc, kh = x.keHoach, loi = x.kiemTra.loi || [], nhac = x.kiemTra.nhac || [], tenCot = x.tenCot || {};
      var vb = x.vanBan || {}, bgVb = vb.banGhi || d.vanBan;
      vungKetQua.innerHTML = '';
      vungKetQua.appendChild(el('section', { class: 'the' }, [
        el('h2', { text: (bgVb.soKyHieu || '(chưa có số ký hiệu)') + (bgVb.trichYeu ? ' — ' + bgVb.trichYeu : '') }),
        el('p', { text: trang.file.name + ' · ' + d.dong.length + ' dòng nhiệm vụ · ' + (vb.moi ? 'văn bản mới, sẽ được thêm vào danh mục' : 'văn bản đã có (' + vb.maVanBan + ')') }),
        el('div', { class: 'chip-loc', 'data-test': 'tom-tat' }, [chip('Thêm', kh.soThem, 'so-them'), chip('Sửa', kh.soSua, 'so-sua'), chip('Giữ nguyên', kh.giuNguyen, 'so-giu'),
          chip('Lỗi', loi.length, 'so-loi', 'do'), chip('Nhắc', nhac.length, 'so-nhac', 'vang')])
      ]));
      if (loi.length) {
        vungKetQua.appendChild(el('section', { class: 'the' }, [
          el('h2', { class: 'loi', text: loi.length + ' lỗi — sửa trong file rồi chọn lại (chưa ghi dòng nào)' }),
          el('ul', { 'data-test': 'loi-nhap', class: 'ds-loi-nhap' }, loi.map(function (l) { return el('li', { text: chuMuc(l, tenCot) }); }))
        ]));
      } else vungKetQua.appendChild(el('ul', { 'data-test': 'loi-nhap', hidden: true }));
      if (nhac.length) {
        vungKetQua.appendChild(el('section', { class: 'the canh-bao-vang' }, [
          el('h2', { text: nhac.length + ' nhắc — vẫn ghi được, nên xem lại' }),
          el('ul', { 'data-test': 'nhac-nhap', class: 'ds-loi-nhap' }, nhac.map(function (l) { return el('li', { text: chuMuc(l, tenCot) }); }))
        ]));
      }
      if (x.chiTietSua && x.chiTietSua.length) {
        vungKetQua.appendChild(el('details', { class: 'the', 'data-test': 'chi-tiet-sua' }, [
          el('summary', { text: 'Xem ' + kh.soSua + ' nhiệm vụ sẽ sửa và cột thay đổi' }),
          el('ul', {}, x.chiTietSua.map(function (s) { return el('li', { text: 'Dòng ' + (d.dongExcel[s.dong - 1] || s.dong) + ' · ' + s.ma + ': ' + s.cot.map(function (k) { return tenCot[k] || k; }).join(', ') }); }))
        ]));
      }
      if (x.vangMat && x.vangMat.length) {
        vungKetQua.appendChild(el('section', { class: 'the', 'data-test': 'vang-mat' }, [
          el('p', { text: x.vangMat.length + ' nhiệm vụ của văn bản này có trong hệ thống nhưng không có trong file — giữ nguyên, không xóa: ' + x.vangMat.join(', ') })
        ]));
      }
      if (x.ganNguoi && x.ganNguoi.length) {
        var theoNguoi = {};
        x.ganNguoi.forEach(function (g) { (theoNguoi[g.maNguoiDung] = theoNguoi[g.maNguoiDung] || []).push(d.dongExcel[g.dong - 1] || g.dong); });
        vungKetQua.appendChild(el('details', { class: 'the', 'data-test': 'gan-nguoi' }, [
          el('summary', { text: 'Tự gán người phụ trách theo lĩnh vực cho ' + x.ganNguoi.length + ' dòng' }),
          el('ul', {}, Object.keys(theoNguoi).map(function (m) { return el('li', { text: (trang.tenNguoi[m] || m) + ': dòng ' + theoNguoi[m].join(', ') }); }))
        ]));
      }
      var COT = [['sttTrongVanBan', 'STT'], ['tenNhiemVu', 'Tên nhiệm vụ'], ['linhVucThucHien', 'Lĩnh vực'], ['coQuanChuTri', 'Chủ trì'], ['coQuanPhoiHop', 'Phối hợp'],
        ['thoiHanThucHien', 'Thời hạn'], ['chuKyHan', 'Chu kỳ'], ['thoiHanGoc', 'Thời hạn nguyên văn']];
      var dongLoi = {}; loi.forEach(function (l) { if (l.dong) dongLoi[l.dong] = true; });
      vungKetQua.appendChild(el('div', { class: 'cuon-ngang the' }, [el('table', { class: 'bang', 'data-test': 'bang-xem-truoc' }, [
        el('thead', {}, [el('tr', {}, [el('th', { scope: 'col', text: 'Dòng' })].concat(COT.map(function (c) { return el('th', { scope: 'col', text: c[1] }); })))]),
        el('tbody', {}, d.dong.map(function (r, i) {
          return el('tr', { 'data-loi': dongLoi[i + 1] ? 'true' : null }, [el('td', { text: String(d.dongExcel[i]) })].concat(COT.map(function (c) {
            var v = r[c[0]] === undefined ? '' : String(r[c[0]]);
            return el('td', { 'data-cot': c[0], title: v, text: v });
          })));
        }))
      ])]));
      var coGiDeGhi = kh.soThem + kh.soSua > 0 || vb.moi;
      nutGhi.disabled = !x.kiemTra.hopLe || !coGiDeGhi;
      nutGhi.title = !x.kiemTra.hopLe ? 'Còn lỗi trong file' : (!coGiDeGhi ? 'File giống hệt dữ liệu đang có, không có gì để ghi' : '');
    }

    oFile.addEventListener('change', function () {
      var f = oFile.files && oFile.files[0]; if (!f) return;
      trang.file = f; trang.duLieu = null; trang.xemTruoc = null;
      datDangTai('Đang đọc file…');
      docFile(f).then(function (duLieu) {
        trang.duLieu = duLieu;
        datDangTai('Đang kiểm tra với danh mục và nhiệm vụ đang có…');
        return api.goiApi('nhiemVu.nhap', { vanBan: duLieu.vanBan, dong: duLieu.dong, cheDo: 'xemTruoc' });
      }).then(function (x) { trang.xemTruoc = x; veXemTruoc(); })
        .catch(function (e) { baoLoiChung(e.message); });
    });

    nutGhi.addEventListener('click', function () {
      if (!trang.duLieu || !trang.xemTruoc) return;
      var d = trang.duLieu;
      nutGhi.disabled = true; nutGhi.setAttribute('aria-busy', 'true');
      api.goiApi('nhiemVu.nhap', { vanBan: d.vanBan, dong: d.dong, cheDo: 'ghi', canCu: oCanCu.value.trim() }).then(function (kq) {
        var so = d.vanBan.soKyHieu || kq.maVanBan;
        ui.thongBao('Đã nhập ' + (kq.soThem + kq.soSua) + ' nhiệm vụ của ' + so + ' (thêm ' + kq.soThem + ', sửa ' + kq.soSua + ', giữ nguyên ' + kq.giuNguyen + ').', 'thanh-cong');
        trang.duLieu = null; trang.xemTruoc = null; oFile.value = '';
        vungKetQua.innerHTML = '';
        vungKetQua.appendChild(el('section', { class: 'the' }, [el('p', {}, ['Đã ghi kế hoạch ' + so + ' (' + kq.maVanBan + '). ', el('a', { href: '#/nhiem-vu', text: 'Xem danh sách nhiệm vụ' }), ' hoặc chọn file khác để nhập tiếp.'])]));
      }).catch(function (e) { ui.thongBao(e.message, 'loi'); nutGhi.disabled = false; })
        .then(function () { nutGhi.removeAttribute('aria-busy'); });
    });
  }

  return { ve: ve, docFile: docFile, taiMau: taiMau };
})();
