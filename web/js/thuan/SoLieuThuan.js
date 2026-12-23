/**
 * SoLieuThuan — số liệu chỉ tiêu theo kỳ (giai đoạn 3, lớp thuần): đầu mối phải nộp, kiểm và tính một số liệu, tổng hợp toàn xã,
 * ngưỡng theo mục tiêu của các bộ, đánh giá, cảnh báo lệch. Chạy cả trên trình duyệt; không gọi module khác.
 */
var SoLieuThuan = (function () {
  var TU_MAU = 'Cộng tử số / cộng mẫu số', CONG_DON = 'Cộng dồn', TRUC_TIEP = 'Đầu mối nhập trực tiếp';
  var DAU_MOI_XA = 'DV03';   // nhóm XA: Phòng Văn hóa – Xã hội nhập trực tiếp
  function _rong(v) { return v === undefined || v === null || String(v).trim() === ''; }
  function _dung(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
  function _tim(ds, khoa, ma) { for (var i = 0; i < (ds || []).length; i++) if (ds[i][khoa] === ma) return ds[i]; return null; }
  function _tron(x) { return Math.round((x + (x < 0 ? -1 : 1) * 1e-9) * 1e4) / 1e4; }

  // Đọc số người dùng nhập theo kiểu Việt Nam: chấm ngăn nghìn ("1.200"), phẩy là thập phân ("0,8", "12,345"). Trống → ''; không đọc được → null.
  // Phần nguyên bằng 0 thì chấm cũng là thập phân ("0.125"); "10,000" và "1,234,567" là nghìn kiểu Anh vì không ai ghi thập phân như vậy.
  function docSo(v) {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    if (_rong(v)) return '';
    var t = String(v).replace(/\s/g, '');
    if (/^-?0[.,]\d+$/.test(t)) t = t.replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(,\d{3}){2,}$|^-?\d{1,3},000$/.test(t)) t = t.replace(/,/g, '');
    else t = t.replace(',', '.');
    return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
  }

  function nhom(pc) { var v = pc.nhomDauMoiNhap; return Array.isArray(v) ? v : _rong(v) ? [] : String(v).split(/[;,]/).map(function (x) { return x.trim(); }).filter(Boolean); }
  // Mã các đầu mối phải nộp của một phân công.
  function dauMoi(pc, dsDonVi) {
    var n = nhom(pc), kq = [];
    (dsDonVi || []).forEach(function (d) {
      if (d.dangHoatDong === false || d.tinhTrang === 'Ngừng') return;
      if (n.indexOf(d.nhom) >= 0 || (n.indexOf('XA') >= 0 && d.maDonVi === DAU_MOI_XA)) kq.push(d.maDonVi);
    });
    return kq;
  }
  // Chu kỳ của chỉ tiêu có rơi vào cuối kỳ này không (Năm: kỳ kết thúc tháng 12…). Chưa ghi chu kỳ thì kỳ nào cũng thu.
  function thuocKy(ct, ky) {
    var buoc = { 'Quý': 3, '6 tháng': 6, 'Năm': 12 }[(ct || {}).chuKyBaoCao];
    return !buoc || _rong(ky.denNgay) || Number(String(ky.denNgay).slice(5, 7)) % buoc === 0;
  }
  function kieuNhap(pc) { return pc.cachTongHop === TU_MAU || (pc.cachTongHop === TRUC_TIEP && !_rong(pc.cauHoiMauSo)) ? 'TU_MAU' : 'GIA_TRI'; }
  function donViTinh(ct, pc) { return !_rong(pc && pc.donViTinh) ? pc.donViTinh : (ct && ct.donViTinh) || ''; }
  function heSo(ct, pc, dsLoai) {
    if (ct && !_rong(ct.heSoNhan)) return Number(ct.heSoNhan);
    var l = ct && _tim(dsLoai, 'maLoaiGiaTri', ct.loaiGiaTri), dv = String(donViTinh(ct, pc)).trim();
    if (l && _dung(l.coTuSoMauSo) && !_rong(l.heSoNhanMacDinh)) return Number(l.heSoNhanMacDinh);
    return dv === '%' || /^(phần trăm|PT|PHAN_TRAM)$/i.test(dv) ? 100 : 1;
  }

  function laPhanTram(ct, pc) { var dv = String(donViTinh(ct, pc)).trim(); return /^%/.test(dv) || /^(phần trăm|PT|PHAN_TRAM)$/i.test(dv); }
  // Phân công nhập thẳng một con số mà giao nhiều đầu mối: "Đầu mối nhập trực tiếp" chỉ cho một đầu mối, phần trăm không cộng dồn được. Đúng → ''.
  function kiemCachTongHop(pc, ct, dsDonVi) {
    var so = dauMoi(pc, dsDonVi).length; if (so < 2 || kieuNhap(pc) !== 'GIA_TRI') return '';
    if (pc.cachTongHop === TRUC_TIEP) return '"' + TRUC_TIEP + '" chỉ dùng khi một đầu mối nhập (nhóm XA). Đang giao ' + so + ' đầu mối: chọn "' + TU_MAU + '" hoặc "' + CONG_DON + '"';
    return laPhanTram(ct, pc) ? 'Không cộng dồn được phần trăm của ' + so + ' đầu mối: chọn "' + TU_MAU + '"' : '';
  }

  // Kiểm một số liệu nhập → {loi:[{khoa, thongBao}], banGhi:{tuSo, mauSo, giaTri}}.
  function kiemSoLieu(d, pc, ct, dsLoai) {
    var loi = [], b = { tuSo: '', mauSo: '', giaTri: '' };
    function so(khoa, ten) {
      var v = docSo(d[khoa]);
      if (v === '') loi.push({ khoa: khoa, thongBao: 'Nhập ' + ten + ' (không có thì ghi 0)' });
      else if (v === null) loi.push({ khoa: khoa, thongBao: ten + ' phải là số, ví dụ 1200 hoặc 0,8' });
      else if (v < 0 && khoa !== 'giaTri') loi.push({ khoa: khoa, thongBao: ten + ' không được âm' });
      else b[khoa] = v;
    }
    if (kieuNhap(pc) === 'TU_MAU') {
      so('tuSo', 'tử số'); so('mauSo', 'mẫu số');
      if (!loi.length) {
        var hs = heSo(ct, pc, dsLoai);
        if (b.mauSo === 0 && b.tuSo > 0) loi.push({ khoa: 'mauSo', thongBao: 'Có tử số thì mẫu số phải lớn hơn 0' });
        else if (hs === 100 && b.tuSo > b.mauSo && _rong(d.ghiChu)) loi.push({ khoa: 'ghiChu', thongBao: 'Tử số lớn hơn mẫu số: kiểm tra lại, nếu đúng thì giải thích ở Ghi chú' });
        if (b.mauSo > 0) b.giaTri = _tron(b.tuSo / b.mauSo * hs);
      }
    } else {
      so('giaTri', 'giá trị');
      if (!loi.length && laPhanTram(ct, pc) && b.giaTri > 100 && _rong(d.ghiChu)) loi.push({ khoa: 'ghiChu', thongBao: 'Giá trị ' + String(b.giaTri).replace('.', ',') + '% lớn hơn 100: số lẻ ghi bằng dấu phẩy (ví dụ 85,125); nếu đúng thì giải thích ở Ghi chú' });
    }
    return { loi: loi, banGhi: b };
  }

  // Tổng hợp toàn xã một chỉ tiêu trong một kỳ. dsSoLieu: số liệu của kỳ đó. Số bị yêu cầu gửi lại coi như chưa nộp.
  function tongHop(pc, ct, dsSoLieu, dsDonVi, dsLoai) {
    var phai = dauMoi(pc, dsDonVi), co = {}, tu = 0, mau = 0, tong = 0, coGiaTri = false;
    (dsSoLieu || []).forEach(function (s) {
      if (s.maChiTieu !== pc.maChiTieu || _dung(s.canGuiLai) || co[s.maDauMoi] || phai.indexOf(s.maDauMoi) < 0) return;
      co[s.maDauMoi] = 1;
      tu += Number(s.tuSo) || 0; mau += Number(s.mauSo) || 0;
      if (!_rong(s.giaTri)) { tong += Number(s.giaTri); coGiaTri = true; }
    });
    var tuMau = kieuNhap(pc) === 'TU_MAU', chua = phai.filter(function (m) { return !co[m]; }), da = phai.length - chua.length;
    return { maChiTieu: pc.maChiTieu, tongTuSo: tuMau && da ? _tron(tu) : '', tongMauSo: tuMau && da ? _tron(mau) : '',
      giaTriToanXa: tuMau ? (mau > 0 ? _tron(tu / mau * heSo(ct, pc, dsLoai)) : '') : coGiaTri ? _tron(tong) : '',
      donViTinh: donViTinh(ct, pc), dauMoiDaNop: da, dauMoiPhaiNop: phai.length, chuaNop: chua,
      trangThaiThuThap: !phai.length ? 'Chưa phân công đầu mối' : !da ? 'Chưa có số liệu' : chua.length ? 'Thiếu ' + chua.length + ' đầu mối' : 'Đủ' };
  }

  // Các mốc mục tiêu của một dòng trong bộ → [{nam, so}] (mốc "2026-2030" lấy năm cuối; không ghi năm thì nam = null).
  function _moc(r) {
    var ds = r.mucTieu;
    if (typeof ds === 'string') { try { ds = ds.trim() ? JSON.parse(ds) : []; } catch (e) { ds = []; } }
    return (Array.isArray(ds) ? ds : []).filter(function (m) { return m && !_rong(m.so) && isFinite(Number(m.so)); }).map(function (m) {
      var n = String(m.giaiDoan || '').match(/(19|20)\d{2}/g);
      return { nam: n ? Number(n[n.length - 1]) : null, so: Number(m.so), ma: r.maTrongBo };
    });
  }
  function _conHieuLuc(r) { return r.tinhTrangHieuLuc !== 'Hết hiệu lực' && r.tinhTrang !== 'Xóa mềm'; }
  function _thap(chieu) { return /thấp/i.test(String(chieu || '').normalize('NFC')); }

  // Ngưỡng áp dụng của năm: mốc gần nhất chưa qua (mọi mốc đã qua thì lấy mốc cuối); trong mốc lấy mức chặt nhất.
  function nguong(cacDong, nam, chieu) {
    var ds = []; (cacDong || []).filter(_conHieuLuc).forEach(function (r) { ds = ds.concat(_moc(r)); });
    if (!ds.length) return null;
    var coNam = ds.filter(function (m) { return m.nam !== null; }), toi = coNam.filter(function (m) { return m.nam >= nam; }), chon;
    if (toi.length) chon = Math.min.apply(null, toi.map(function (m) { return m.nam; }));
    else if (coNam.length) chon = Math.max.apply(null, coNam.map(function (m) { return m.nam; }));
    else chon = null;
    var trong = ds.filter(function (m) { return m.nam === chon; }).sort(function (a, b) { return _thap(chieu) ? a.so - b.so : b.so - a.so; });
    return { nam: chon, so: trong[0].so, nguon: trong[0].ma };
  }

  // Tỷ lệ đạt ngưỡng và màu (DM_MucDo: từ 100% xanh, 80–99% vàng, dưới 80% đỏ). Thiếu số liệu hoặc ngưỡng → null.
  function danhGia(giaTri, ng, chieu) {
    if (_rong(giaTri) || _rong(ng)) return null;
    var g = Number(giaTri), n = Number(ng), t;
    if (_thap(chieu)) t = g <= n ? (g > 0 ? n / g * 100 : 100) : n / g * 100;
    else t = n > 0 ? g / n * 100 : g >= n ? 100 : 0;
    var mau = t >= 100 ? 'xanh' : t >= 80 ? 'vang' : 'do';
    return { tyLeDat: Math.floor(t * 10 + 1e-6) / 10, mau: mau, nhan: { xanh: 'Đạt', vang: 'Gần đạt', do: 'Chưa đạt' }[mau] };
  }

  // Cảnh báo khi một chỉ tiêu nằm ở nhiều bộ: lệch ngưỡng trong cùng mốc, nhiều mốc khác nhau, lệch cơ quan chủ trì đo lường.
  function canhBao(cacDong) {
    var ds = (cacDong || []).filter(_conHieuLuc), theoNam = {}, kq = [], cq = {};
    if (ds.length < 2) return kq;
    ds.forEach(function (r) {
      _moc(r).forEach(function (m) { if (m.nam !== null) (theoNam[m.nam] = theoNam[m.nam] || []).push({ bo: r.maBo, so: m.so }); });
      var c = String(r.coQuanChuTriThuThap || '').normalize('NFC').trim(); if (c) { var k = c.toLowerCase().replace(/\s+/g, ' '); (cq[k] = cq[k] || { ten: c, bo: [] }).bo.push(r.maBo); }
    });
    var nam = Object.keys(theoNam).sort();
    nam.forEach(function (n) {
      var so = {}; theoNam[n].forEach(function (x) { so[x.so] = 1; });
      if (Object.keys(so).length > 1) kq.push({ loai: 'LECH_NGUONG', chiTiet: 'Mốc ' + n + ': ' + theoNam[n].map(function (x) { return x.so + ' (' + x.bo + ')'; }).join(', ') });
    });
    if (nam.length > 1 && ds.some(function (r) { return _moc(r).length !== nam.length; })) kq.push({ loai: 'NHIEU_MOC', chiTiet: 'Các bộ đặt mốc khác nhau: ' + nam.join(', ') });
    var k = Object.keys(cq);
    if (k.length > 1) kq.push({ loai: 'LECH_CO_QUAN', chiTiet: k.map(function (x) { return cq[x].ten + ' (' + cq[x].bo.join(', ') + ')'; }).join('; ') });
    return kq;
  }

  return { TU_MAU: TU_MAU, CONG_DON: CONG_DON, TRUC_TIEP: TRUC_TIEP, DAU_MOI_XA: DAU_MOI_XA, docSo: docSo, nhom: nhom, dauMoi: dauMoi, thuocKy: thuocKy, kieuNhap: kieuNhap, kiemCachTongHop: kiemCachTongHop, donViTinh: donViTinh, heSo: heSo,
    kiemSoLieu: kiemSoLieu, tongHop: tongHop, nguong: nguong, danhGia: danhGia, canhBao: canhBao };
})();
