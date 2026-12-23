/**
 * SinhBaoCaoThuan — sinh nội dung báo cáo từ dữ liệu nhiệm vụ, báo cáo kỳ, chỉ tiêu (giai đoạn 4, lớp thuần).
 * Nội dung là chữ sửa được: "# " đề mục lớn, "## " đề mục nhỏ, "- " gạch đầu dòng, "| a | b |" dòng bảng (dòng đầu là tiêu đề),
 * "[Điền: …]" chỗ người lập phải bổ sung. Trang web vẽ và xuất .docx từ đúng chuỗi này.
 */
var SinhBaoCaoThuan = (function () {
  var LOAI = { TUAN: 'tuần', THANG: 'tháng', QUY: 'quý', '6THANG': '6 tháng', NAM: 'năm', TUY_CHON: 'kỳ', CHUYEN_DE: 'kỳ' };
  var SAN_PHAM = [['bao_cao', 'Báo cáo'], ['cong_van', 'Công văn'], ['ke_hoach', 'Kế hoạch'], ['quyet_dinh', 'Quyết định'], ['to_trinh', 'Tờ trình'], ['gop_y', 'Góp ý văn bản'], ['minh_chung', 'Minh chứng'], ['khac', 'Việc khác']];
  var LA_MA = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];
  function _rong(v) { return v === undefined || v === null || String(v).trim() === ''; }
  function _tim(ds, khoa, ma) { for (var i = 0; i < (ds || []).length; i++) if (ds[i][khoa] === ma) return ds[i]; return null; }
  function _vn(iso) { var s = String(iso || ''); return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : ''; }
  function _cong(iso, n) { return new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) + n * 864e5).toISOString().slice(0, 10); }
  function _cuoiThang(y, m) { return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); }   // m từ 1, có thể quá 12
  function _soNgay(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); }
  function _mot(s) { return String(s === undefined || s === null ? '' : s).replace(/\s*\r?\n\s*/g, '; ').replace(/\s+/g, ' ').trim(); }
  function _cat(s, n) { s = _mot(s); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; }
  function _o(s) { return _mot(s).replace(/\|/g, '/'); }
  function _dong(ds) { return '| ' + ds.map(_o).join(' | ') + ' |'; }
  function _so(v) { return _rong(v) ? '' : String(v).replace('.', ','); }

  // Tuần chứa ngày homNay; ngayDau: 0 = Chủ nhật … 6 = thứ Bảy.
  function khoangTuan(homNay, ngayDau) {
    var thu = new Date(Date.parse(homNay)).getUTCDay(), lui = (thu - Number(ngayDau) + 7) % 7, tu = _cong(homNay, -lui);
    return { tuNgay: tu, denNgay: _cong(tu, 6) };
  }
  // Ngày cuối của kỳ liền sau, để lấy nhiệm vụ kỳ tới.
  function _cuoiKySau(loai, tu, den) {
    var y = +den.slice(0, 4), m = +den.slice(5, 7), them = { THANG: 1, QUY: 3, '6THANG': 6, NAM: 12 }[loai];
    return them ? _cuoiThang(y, m + them) : _cong(den, _soNgay(tu, den) + 1);
  }

  // Phân loại nhiệm vụ trong khoảng ngày. Trạng thái lấy theo hiện tại của nhiệm vụ.
  function phanLoai(yc, dl) {
    var ngan = ['TUAN', 'THANG', 'TUY_CHON'].indexOf(yc.loai) >= 0, den = yc.denNgay, tu = yc.tuNgay, moc = dl.homNay && dl.homNay < den ? dl.homNay : den, sau = _cuoiKySau(yc.loai, tu, den), ky = {}, daBC = {}, coBC = {};
    (dl.dsKy || []).forEach(function (k) { ky[k.maKy] = k; });
    var hl = (dl.nhiemVu || []).filter(BaoCaoThuan.coHieuLuc), hoan = [], sauKy = {}, dinhKy = [], dang = [], ton = [], toi = [], vm = [], con = [];
    BaoCaoThuan.daBaoCaoKy(hl, dl.baoCao, dl.dsKy, moc).forEach(function (m) { daBC[m] = 1; });
    // Báo cáo có giá trị gửi trong khoảng; mỗi nhiệm vụ lấy của chủ trì, không có thì bản mới nhất.
    var trong = (dl.baoCao || []).filter(function (b) { var n = String(b.thoiDiem || '').slice(0, 10); return b.trangThaiDuyet !== 'TRA_LAI' && n >= tu && n <= den; }).sort(function (a, b) { return a.thoiDiem < b.thoiDiem ? 1 : -1; });
    hl.forEach(function (n) {
      var cua = trong.filter(function (b) { return b.ma === n.maNhiemVu; }), bc = _tim(cua, 'donVi', n.coQuanChuTri) || cua[0], xong = n.trangThai === 'HOAN_THANH', luc = String(n.hoanThanhLuc || '').slice(0, 10), daGiao = _rong(n.ngayGiao) || String(n.ngayGiao).slice(0, 10) <= den;
      if (bc) coBC[n.maNhiemVu] = bc;
      cua.concat(xong ? [] : [n]).forEach(function (x) { if (!_rong(x.vuongMac)) { var c = _mot(x.vuongMac); if (!vm.some(function (v) { return v.chu === c; })) vm.push({ chu: c, n: n }); } });
      if (xong && luc && luc < tu) return;
      // Không ghi ngày hoàn thành (dữ liệu cũ): chỉ báo cáo quý trở lên tính. Duyệt muộn nhưng chủ trì đã báo hoàn thành ở kỳ trong khoảng: vẫn là hoàn thành trong kỳ.
      if (xong && (luc ? luc <= den || (dl.baoCao || []).some(function (b) { var q = ky[b.kyBaoCao]; return b.ma === n.maNhiemVu && b.donVi === n.coQuanChuTri && b.trangThai === 'HOAN_THANH' && b.trangThaiDuyet !== 'TRA_LAI' && q && q.denNgay >= tu && q.denNgay <= den; }) : true)) { if (luc || !ngan) hoan.push(n); return; }
      if (xong) sauKy[n.maNhiemVu] = luc;   // hoàn thành sau kỳ: đến cuối kỳ vẫn là việc đang làm
      else if (BaoCaoThuan.laKetThuc(n.trangThai, dl.trangThai)) return;
      if (daGiao) con.push(n);
      if (bc) (bc.trangThai === 'HOAN_THANH' ? dinhKy : dang).push({ n: n, bc: bc });
      var h = NhiemVuThuan.hanHienHanh(n, moc).han;
      if (!h || daBC[n.maNhiemVu]) return;
      if (h < moc) ton.push({ n: n, han: h, tre: _soNgay(h, moc) }); else if (h <= sau) toi.push({ n: n, han: h });
    });
    var theoHan = function (a, b) { return a.han < b.han ? -1 : a.han > b.han ? 1 : 0; };
    return { hoanThanh: hoan, dinhKy: dinhKy, dangLam: dang, tonDong: ton.sort(theoHan), kyToi: toi.sort(theoHan), vuongMac: vm, con: con, sauKy: sauKy, baoCao: coBC, moc: moc };
  }

  function _tenDV(dl, ma) { var d = _tim(dl.donVi, 'maDonVi', ma); return (d && (d.tenVietTat || d.tenDayDu)) || ma || ''; }
  function _vbDi(n) { var v = n.ketQuaVanBan; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = null; } } if (!v || _rong(v.so)) return ''; return 'số ' + v.so + (v.ngay ? ' ngày ' + _vn(v.ngay) : ''); }
  function _dienKienNghi() { return ['[Điền: kiến nghị, đề xuất với cấp trên; không có thì xóa mục này]']; }

  function _mucTonDong(pl, dl) { return pl.tonDong.length ? pl.tonDong.map(function (x) { return '- ' + _mot(x.n.tenNhiemVu) + ' (chủ trì: ' + _tenDV(dl, x.n.coQuanChuTri) + '; hạn ' + _vn(x.han) + ', quá ' + x.tre + ' ngày).'; }) : ['Không có nhiệm vụ quá hạn.']; }
  function _mucKyToi(pl, dl) { return pl.kyToi.length ? pl.kyToi.map(function (x) { return '- ' + _mot(x.n.tenNhiemVu) + ' (chủ trì: ' + _tenDV(dl, x.n.coQuanChuTri) + '; hạn ' + _vn(x.han) + ').'; }) : ['Không có nhiệm vụ đến hạn trong kỳ tới.', '[Điền: nhiệm vụ trọng tâm khác của kỳ tới, nếu có]']; }
  function _mucKhoKhan(pl) { return pl.vuongMac.length ? pl.vuongMac.map(function (v) { return '- ' + _mot(v.n.tenNhiemVu) + ': ' + v.chu.replace(/[.;]\s*$/, '') + '.'; }) : ['[Điền: khó khăn, vướng mắc; không có thì ghi "Không có"]']; }

  function _mucHoanThanh(pl, ten) {
    var d = [], n = pl.hoanThanh.length;
    if (!n && !pl.dinhKy.length && !pl.dangLam.length) return ['Không có nhiệm vụ hoàn thành hoặc cập nhật trong ' + ten + '.'];
    d.push('Trong ' + ten + ', đã hoàn thành ' + n + ' nhiệm vụ' + (pl.dinhKy.length ? ', thực hiện xong kỳ này của ' + pl.dinhKy.length + ' nhiệm vụ định kỳ' : '') + (pl.dangLam.length ? ', cập nhật tiến độ ' + pl.dangLam.length + ' nhiệm vụ đang triển khai' : '') + '.');
    SAN_PHAM.forEach(function (sp) {
      var ds = pl.hoanThanh.filter(function (x) { return (x.loaiSanPham || 'khac') === sp[0]; }); if (!ds.length) return;
      d.push('## ' + sp[1] + ' (' + ds.length + ')');
      ds.forEach(function (x) { var vb = _vbDi(x), kq = _cat((pl.baoCao[x.maNhiemVu] || {}).ketQua || x.ketQua, 400); d.push('- ' + _mot(x.tenNhiemVu) + (vb ? ' (' + vb + ')' : '') + (kq ? ': ' + kq.replace(/[.;]\s*$/, '') : '') + '.'); });
    });
    [['Nhiệm vụ định kỳ', pl.dinhKy], ['Nhiệm vụ đang triển khai', pl.dangLam]].forEach(function (g) {
      if (!g[1].length) return; d.push('## ' + g[0] + ' (' + g[1].length + ')');
      g[1].forEach(function (x) { d.push('- ' + _mot(x.n.tenNhiemVu) + (_rong(x.bc.phanTram) || x.bc.trangThai === 'HOAN_THANH' ? '' : ' (đạt ' + _so(x.bc.phanTram) + '%)') + (_rong(x.bc.ketQua) ? '' : ': ' + _cat(x.bc.ketQua, 400).replace(/[.;]\s*$/, '')) + '.'); });
    });
    return d;
  }

  function _bangNhiemVu(yc, dl, pl) {
    var ds = pl.hoanThanh.concat(pl.con), nhom = {}, thuTu = [], d = [], ky = {};
    if (!ds.length) return ['Không có nhiệm vụ trong phạm vi báo cáo.'];
    (dl.dsKy || []).forEach(function (k) { ky[k.maKy] = k; });
    ds.forEach(function (n) { var k = n.vanBanGiaoNhiemVu || ''; if (!nhom[k]) { nhom[k] = []; thuTu.push(k); } nhom[k].push(n); });
    thuTu.sort(function (a, b) { return (a === '') - (b === '') || (a < b ? -1 : 1); }).forEach(function (k, i) {
      var vb = _tim(dl.vanBan, 'maVanBan', k);
      d.push('## ' + (i + 1) + '. ' + (vb ? 'Theo ' + vb.soKyHieu + (vb.ngayBanHanh ? ' ngày ' + _vn(vb.ngayBanHanh) : '') + (vb.trichYeu ? ' (' + _cat(vb.trichYeu, 200) + ')' : '') : 'Nhiệm vụ phát sinh, không gắn văn bản giao'));
      d.push(_dong(['TT', 'Nhiệm vụ', 'Chủ trì', 'Thời hạn', 'Tiến độ', 'Kết quả']));
      nhom[k].forEach(function (n, j) {
        // Kết quả lấy từ báo cáo của chủ trì ở kỳ mới nhất kết thúc trong khoảng; chưa có thì theo nhiệm vụ.
        var bc = (dl.baoCao || []).filter(function (b) { var q = ky[b.kyBaoCao]; return b.ma === n.maNhiemVu && b.donVi === n.coQuanChuTri && b.trangThaiDuyet !== 'TRA_LAI' && q && q.denNgay >= yc.tuNgay && q.denNgay <= yc.denNgay; })
          .sort(function (a, b) { return ky[a.kyBaoCao].denNgay < ky[b.kyBaoCao].denNgay ? 1 : -1; })[0] || {};
        var tt = _tim(dl.trangThai, 'maTrangThai', bc.trangThai || n.trangThai), pt = _rong(bc.phanTram) ? n.phanTram : bc.phanTram, h = NhiemVuThuan.hanHienHanh(n, pl.moc);
        d.push(_dong([j + 1, n.tenNhiemVu, _tenDV(dl, n.coQuanChuTri), h.dinhKy ? h.nhanKy || 'Định kỳ' : _vn(h.han), pl.sauKy[n.maNhiemVu] ? 'Hoàn thành sau kỳ (' + _vn(pl.sauKy[n.maNhiemVu]) + ')' : (tt ? tt.tenTrangThai : '') + (_rong(pt) ? '' : ' ' + _so(pt) + '%'), _cat(bc.ketQua || n.ketQua, 400)]));
      });
    });
    return d;
  }
  function _bangChiTieu(dl) {
    var ds = dl.chiTieu || [];
    if (!ds.length) return ['Chưa có số liệu chỉ tiêu trong phạm vi báo cáo.'];
    return [_dong(['TT', 'Chỉ tiêu', 'Đơn vị tính', 'Kết quả', 'Mục tiêu', 'Đánh giá'])].concat(ds.map(function (x, i) {
      return _dong([i + 1, x.tenChiTieu, x.donViTinh, _rong(x.giaTri) ? 'Chưa có' : _so(x.giaTri), x.nguong ? _so(x.nguong.so) + (x.nguong.nam ? ' (năm ' + x.nguong.nam + ')' : '') : '', x.danhGia ? x.danhGia.nhan : _rong(x.giaTri) ? x.thuThap : '']);
    }));
  }
  function _tinhHinhChung(pl, yc) {
    var xong = pl.hoanThanh.length, tong = xong + pl.con.length, chua = pl.con.filter(function (n) { return n.trangThai === 'CHUA_TRIEN_KHAI'; }).length;
    return ['Đến ngày ' + _vn(pl.moc) + ', tổng số nhiệm vụ theo dõi trong kỳ là ' + tong + '; trong đó hoàn thành ' + xong + (tong ? ' (' + _so(Math.round(xong / tong * 1000) / 10) + '%)' : '') + ', đang thực hiện ' + (pl.con.length - chua) + ', chưa triển khai ' + chua + ', quá hạn ' + pl.tonDong.length + '.'];
  }

  // yc = {loai, tuNgay, denNgay, tenKy, tieuDe, phamVi, khung, kemChiTieu}; dl = {nhiemVu, baoCao, dsKy, donVi, trangThai, vanBan, chiTieu, homNay}. → {tieuDe, noiDung}
  function sinh(yc, dl) {
    var pl = phanLoai(yc, dl), ten = LOAI[yc.loai], khoang = 'từ ngày ' + _vn(yc.tuNgay) + ' đến ngày ' + _vn(yc.denNgay), muc, tenKy = yc.tenKy ? yc.tenKy.charAt(0).toLowerCase() + yc.tenKy.slice(1) : '';
    var td = yc.tieuDe || (yc.loai === 'TUAN' ? 'Kết quả công tác tuần (' + khoang + ')' : yc.loai === 'THANG' ? 'Kết quả công tác ' + (tenKy || 'tháng ' + yc.denNgay.slice(5, 7) + '/' + yc.denNgay.slice(0, 4)) : 'Kết quả thực hiện nhiệm vụ ' + (tenKy || '(' + khoang + ')')) + (yc.phamVi ? ' ' + yc.phamVi : '');
    var ngan = ['TUAN', 'THANG', 'TUY_CHON'].indexOf(yc.loai) >= 0, khung = yc.loai === 'CHUYEN_DE' ? String(yc.khung || '').split(/\r?\n|;/).map(function (s) { return s.replace(/^\s*(?:[-+•]|[IVX]+[.)]|\d+[.)])\s*/, '').trim(); }).filter(Boolean) : [];
    if (khung.length) {
      muc = khung.map(function (k) { return [k, ['[Điền: ' + k.charAt(0).toLowerCase() + k.slice(1) + ']']]; });
      muc.push(['Số liệu thực hiện nhiệm vụ', _tinhHinhChung(pl, yc).concat(_bangNhiemVu(yc, dl, pl))]); if ((dl.chiTieu || []).length) muc.push(['Số liệu chỉ tiêu', _bangChiTieu(dl)]);
    } else if (ngan) {
      muc = [['Kết quả thực hiện', _mucHoanThanh(pl, ten)], ['Nhiệm vụ tồn đọng, quá hạn', _mucTonDong(pl, dl)], ['Nhiệm vụ trọng tâm ' + ten + ' tới', _mucKyToi(pl, dl)], ['Khó khăn, vướng mắc', _mucKhoKhan(pl)], ['Kiến nghị, đề xuất', _dienKienNghi()]];
      if ((dl.chiTieu || []).length) muc.splice(1, 0, ['Kết quả thực hiện chỉ tiêu', _bangChiTieu(dl)]);
    } else {
      muc = [['Tình hình chung', _tinhHinhChung(pl, yc)], ['Kết quả thực hiện nhiệm vụ', _bangNhiemVu(yc, dl, pl)], ['Kết quả thực hiện chỉ tiêu', _bangChiTieu(dl)], ['Tồn tại, khó khăn, vướng mắc', ['## 1. Nhiệm vụ quá hạn'].concat(_mucTonDong(pl, dl), ['## 2. Khó khăn, vướng mắc'], _mucKhoKhan(pl))],
        ['Nhiệm vụ trọng tâm kỳ tới', _mucKyToi(pl, dl)], ['Kiến nghị, đề xuất', _dienKienNghi()]];
    }
    return { tieuDe: td, noiDung: muc.map(function (m, i) { return '# ' + (LA_MA[i] || i + 1) + '. ' + m[0].toUpperCase() + '\n' + m[1].join('\n'); }).join('\n\n') };
  }
  return { LOAI: LOAI, khoangTuan: khoangTuan, phanLoai: phanLoai, sinh: sinh };
})();
