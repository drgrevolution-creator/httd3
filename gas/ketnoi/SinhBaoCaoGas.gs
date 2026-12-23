/**
 * SinhBaoCaoGas — sinh, lưu, mở báo cáo định kỳ và chuyên đề (giai đoạn 4). Nội dung do SinhBaoCaoThuan dựng; file .docx tạo trên trình duyệt.
 * Phạm vi: quản trị, kiểm duyệt, lãnh đạo toàn xã; chuyên viên theo lĩnh vực; đơn vị phần của mình.
 */
var SinhBaoCaoGas = (function () {
  // Tham chiếu LƯỜI tới KhoDuLieu (Apps Script nạp file theo thứ tự tên).
  function _loi(ma, thongBao, chiTiet) { return KhoDuLieu._loi(ma, thongBao, chiTiet); }
  var BANG = 'BaoCaoDaSinh', GIOI_HAN = 49500;   // một ô Sheets chứa tối đa 50.000 ký tự
  function _rong(v) { return v === undefined || v === null || String(v).trim() === ''; }
  function _nguoi(phien) { return phien.email || phien.maNguoiDung; }
  function _qt(phien) { return (phien.vaiTro || []).indexOf('QUANTRI') >= 0; }
  function _ngay(v, khoa, ten) { var n = NhiemVuThuan.chuanHoaNgay(v); if (!n) throw _loi('DU_LIEU_KHONG_HOP_LE', ten + ' không hợp lệ', [{ khoa: khoa, thongBao: ten + ' không hợp lệ' }]); return n; }
  // Bản ghi lưu tiêu đề ở dòng đầu của nội dung ("! Tiêu đề").
  function _tach(s) { var m = /^! ([^\n]*)\n?/.exec(String(s || '')); return m ? { tieuDe: m[1], noiDung: String(s).slice(m[0].length) } : { tieuDe: '', noiDung: String(s || '') }; }

  function _theThuc(phien) {
    var ch = KhoDuLieu.docCauHinh(), luu = /Lưu:\s*VT,?\s*([^.;\n]+)/.exec(String(ch.noiNhanBaoCao || '')), coQuan = String(ch.tenDonViKy || '');
    if (BaoCaoGas.chiDonVi(phien) && (phien.danhSachDonVi || []).length) { var d = KhoDuLieu.timDong('DM_DonVi', phien.danhSachDonVi[0]); if (d) { coQuan = d.tenDayDu || d.tenVietTat; luu = [0, d.tenVietTat || d.maDonVi]; } }
    return { coQuanTren: String(ch.tenCoQuan || ''), coQuan: coQuan.toUpperCase(), kyHieu: '/BC-' + (luu ? luu[1].trim() : ''), diaDanh: String(ch.diaDanh || ''), chucVu: 'TRƯỞNG PHÒNG', noiNhan: String(ch.noiNhanBaoCao || '') };
  }

  // sinhBaoCao.doc(): dữ liệu cho màn Báo cáo (không kèm nội dung các báo cáo đã lưu).
  function doc(d, phien) {
    var ch = KhoDuLieu.docCauHinh(), hn = KhoDuLieu.bayGioIso().slice(0, 10), chiDV = BaoCaoGas.chiDonVi(phien), pv = NhiemVuGas.phamVi(phien), nd = Number(ch.ngayDauTuan);
    var chon = function (bang, ds) { return KhoDuLieu.docBang(bang).filter(function (r) { return r.tinhTrang !== 'Ngừng'; }).map(function (r) { var o = {}; ds.forEach(function (k) { o[k] = r[k]; }); return o; }); };
    return { homNay: hn, tuan: SinhBaoCaoThuan.khoangTuan(hn, isNaN(nd) || _rong(ch.ngayDauTuan) ? 6 : nd), ngayDauTuan: isNaN(nd) || _rong(ch.ngayDauTuan) ? 6 : nd, dsKy: BaoCaoGas.dsKyCua('Nhiệm vụ'), kyMacDinh: (BaoCaoThuan.kyMacDinh(BaoCaoGas.dsKyCua('Nhiệm vụ'), hn, ch.kyHienTai) || {}).maKy || '',
      linhVuc: chon('DM_LinhVuc', ['maLinhVuc', 'tenLinhVuc']).filter(function (l) { return !pv.linhVuc || pv.linhVuc.indexOf(l.maLinhVuc) >= 0; }),
      vanBan: chon('DM_VanBan', ['maVanBan', 'soKyHieu', 'trichYeu']), chuyenDe: chon('DM_LoaiBaoCaoChuyenDe', ['maLoaiBaoCao', 'tenLoaiBaoCao', 'phamViNoiDung']), theThuc: _theThuc(phien), chiDonVi: chiDV,
      daSinh: KhoDuLieu.docBang(BANG).filter(function (r) { return !chiDV || r.taoBoi === _nguoi(phien) || r.taoBoi === phien.maNguoiDung; }).map(function (r) {
        return { maBaoCao: r.maBaoCao, loaiBaoCao: r.loaiBaoCao, tuNgay: r.tuNgay, denNgay: r.denNgay, phamVi: r.phamVi, tieuDe: _tach(r.noiDung).tieuDe, taoBoi: r.taoBoi || '', taoLuc: r.taoLuc || '', suaLuc: r.capNhatLuc || '', duocSua: _qt(phien) || r.taoBoi === _nguoi(phien) || r.taoBoi === phien.maNguoiDung };
      }).sort(function (a, b) { return a.taoLuc < b.taoLuc ? 1 : -1; }).slice(0, 200) };
  }

  // sinhBaoCao.sinh({loai, tuNgay, denNgay, kyBaoCao, linhVuc[], vanBan, tieuDe, maChuyenDe, kemChiTieu}) → bản nháp, chưa lưu.
  function sinh(d, phien) {
    if (!d || !SinhBaoCaoThuan.LOAI[d.loai]) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Chọn loại báo cáo', [{ khoa: 'loai', thongBao: 'Chọn loại báo cáo' }]);
    var ky = _rong(d.kyBaoCao) ? null : BaoCaoGas.layKy(d.kyBaoCao), tu = ky ? ky.tuNgay : _ngay(d.tuNgay, 'tuNgay', 'Từ ngày'), den = ky ? ky.denNgay : _ngay(d.denNgay, 'denNgay', 'Đến ngày');
    if (den < tu) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Đến ngày phải sau Từ ngày', [{ khoa: 'denNgay', thongBao: 'Phải sau Từ ngày' }]);
    var pv = NhiemVuGas.phamVi(phien), lv = (d.linhVuc || []).filter(function (x) { return !_rong(x); }), hn = KhoDuLieu.bayGioIso().slice(0, 10), dsKy = BaoCaoGas.dsKyCua('Nhiệm vụ');
    var nv = KhoDuLieu.docBang('NhiemVu').filter(function (n) { return pv.thuoc(n) && (!lv.length || lv.indexOf(n.linhVucThucHien) >= 0) && (_rong(d.vanBan) || n.vanBanGiaoNhiemVu === d.vanBan); }), co = {}; nv.forEach(function (n) { co[n.maNhiemVu] = 1; });
    var bc = KhoDuLieu.docBang('BaoCaoNhiemVu').filter(function (b) { return co[b.ma] && (!pv.donVi || pv.donVi.indexOf(b.donVi) >= 0); }), cd = _rong(d.maChuyenDe) ? null : KhoDuLieu.timDong('DM_LoaiBaoCaoChuyenDe', d.maChuyenDe), chiTieu = [];
    if (d.kemChiTieu && !pv.donVi) {
      var kct = ky || dsKy.filter(function (k) { return k.loaiKy === 'Quý' && k.tuNgay <= den && k.denNgay >= den; })[0];
      if (kct) chiTieu = SoLieuGas.HANDLERS['soLieu.theoDoi']({ kyBaoCao: kct.maKy }, phien).dong;
    }
    var tenLV = {}, vb = _rong(d.vanBan) ? null : KhoDuLieu.timDong('DM_VanBan', d.vanBan), phamVi = [];
    KhoDuLieu.docBang('DM_LinhVuc').forEach(function (l) { tenLV[l.maLinhVuc] = l.tenLinhVuc; });
    if (lv.length) phamVi.push('lĩnh vực ' + lv.map(function (m) { return tenLV[m] || m; }).join(', ')); if (vb) phamVi.push('theo ' + vb.soKyHieu);
    if (pv.donVi) phamVi.push('của ' + pv.donVi.map(function (m) { var x = KhoDuLieu.timDong('DM_DonVi', m); return (x && x.tenDayDu) || m; }).join(', '));
    var kq = SinhBaoCaoThuan.sinh({ loai: d.loai, tuNgay: tu, denNgay: den, tenKy: ky ? ky.tenKy : '', tieuDe: String(d.tieuDe || '').trim() || (cd ? cd.tenLoaiBaoCao : ''), phamVi: phamVi.join(' '), khung: cd ? cd.phamViNoiDung : '' },
      { nhiemVu: nv, baoCao: bc, dsKy: dsKy, donVi: KhoDuLieu.docBang('DM_DonVi'), trangThai: KhoDuLieu.docBang('DM_TrangThai'), vanBan: KhoDuLieu.docBang('DM_VanBan'), chiTieu: chiTieu, homNay: hn });
    return { loai: d.loai, tuNgay: tu, denNgay: den, phamVi: phamVi.join('; ') || (pv.linhVuc ? 'Lĩnh vực phụ trách' : 'Toàn xã'), tieuDe: kq.tieuDe, noiDung: kq.noiDung };
  }

  function _lay(ma, phien, sua) {
    var r = KhoDuLieu.timDong(BANG, String(ma || '').trim());
    if (!r || r.tinhTrang === 'Xóa mềm') throw _loi('KHONG_TIM_THAY', 'Không có báo cáo ' + (ma || '(trống)'));
    var cua = r.taoBoi === _nguoi(phien) || r.taoBoi === phien.maNguoiDung;
    if (!cua && !_qt(phien) && (sua || BaoCaoGas.chiDonVi(phien))) throw _loi('KHONG_CO_QUYEN', sua ? 'Chỉ người lập hoặc quản trị sửa, xóa được báo cáo này' : 'Báo cáo này của người khác');
    return r;
  }
  function mo(d, phien) { var r = _lay(d.maBaoCao, phien), t = _tach(r.noiDung); return { maBaoCao: r.maBaoCao, loai: r.loaiBaoCao, tuNgay: r.tuNgay, denNgay: r.denNgay, phamVi: r.phamVi, tieuDe: t.tieuDe, noiDung: t.noiDung }; }
  // sinhBaoCao.luu({maBaoCao?, banGhi:{loai, tuNgay, denNgay, phamVi, tieuDe, noiDung}}).
  function luu(d, phien) {
    var b = d.banGhi || {}, td = String(b.tieuDe || '').replace(/\s+/g, ' ').trim(), nd = '! ' + td + '\n' + String(b.noiDung || '');
    if (!td) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Ghi tiêu đề báo cáo', [{ khoa: 'tieuDe', thongBao: 'Ghi tiêu đề báo cáo' }]);
    if (nd.length > GIOI_HAN) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Báo cáo quá dài để lưu (' + nd.length + ' ký tự, tối đa ' + GIOI_HAN + '). Tải file .docx về máy, hoặc lập riêng từng lĩnh vực.');
    if (d.maBaoCao) { var r = _lay(d.maBaoCao, phien, true); KhoDuLieu.capNhatDong(BANG, r.maBaoCao, { noiDung: nd }, phien, 'Sửa báo cáo'); return { maBaoCao: r.maBaoCao }; }
    if (!SinhBaoCaoThuan.LOAI[b.loai]) throw _loi('DU_LIEU_KHONG_HOP_LE', 'Thiếu loại báo cáo');
    return { maBaoCao: KhoDuLieu.themDong(BANG, { loaiBaoCao: b.loai, tuNgay: _ngay(b.tuNgay, 'tuNgay', 'Từ ngày'), denNgay: _ngay(b.denNgay, 'denNgay', 'Đến ngày'), phamVi: String(b.phamVi || ''), noiDung: nd }, phien, 'Lưu báo cáo').maBaoCao };
  }
  function xoa(d, phien) { var r = _lay(d.maBaoCao, phien, true); KhoDuLieu.capNhatDong(BANG, r.maBaoCao, { tinhTrang: 'Xóa mềm' }, phien, 'Xóa báo cáo đã lập', { hanhDong: 'NGUNG' }); return { daXoa: r.maBaoCao }; }
  return { HANDLERS: { 'sinhBaoCao.doc': doc, 'sinhBaoCao.sinh': sinh, 'sinhBaoCao.mo': mo, 'sinhBaoCao.luu': luu, 'sinhBaoCao.xoa': xoa } };
})();
