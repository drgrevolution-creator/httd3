/**
 * HopChoThuan — Cổng Claude, đường hộp chờ trên Google Sheets (đợt 2d, thiết kế 2026-12-04 bản 0.3). Lớp thuần:
 * đọc hợp đồng JSON của một phiếu, ánh xạ sang bản ghi NhiemVu / YeuCauDauVao, kiểm tra bằng bộ kiểm tra 2a
 * (NhiemVuThuan), dựng 4 ô kết quả và các dòng sheet DanhMuc. Không đọc, không ghi Sheets.
 *
 * Mã lỗi/nhắc riêng của phiếu: H1–H4, L13, N8, N9 (thiết kế 9.3); L1–L12, N1–N7 giữ nghĩa 2a.
 * NhiemVuThuan được tham chiếu LƯỜI (trong hàm) vì Apps Script nạp file theo thứ tự tên.
 */
var HopChoThuan = (function () {
  var COT_HOP_CHO = ['maPhieu', 'thoiDiemGhi', 'nguonPhieu', 'hopDongJson', 'trangThai', 'thoiDiemXuLy', 'maDaCap', 'loiCanhBao'];
  var TEN_COT_HOP_CHO = {
    maPhieu: 'Mã phiếu (CL-yyyyMMdd-HHmmss-xx)', thoiDiemGhi: 'Thời điểm ghi', nguonPhieu: 'Nguồn phiếu (QLVB, CHUOI_VB, CHAT)',
    hopDongJson: 'Hợp đồng JSON', trangThai: 'Trạng thái (CHO_NHAP → DA_NHAP / CANH_BAO / LOI)', thoiDiemXuLy: 'Thời điểm xử lý',
    maDaCap: 'Mã đã cấp (JSON)', loiCanhBao: 'Lỗi / nhắc (JSON)'
  };
  var COT_DANH_MUC = ['loai', 'ma', 'ten', 'tenDayDu', 'nhom', 'dangHoatDong', 'capNhatLuc'];
  var TEN_COT_DANH_MUC = { loai: 'Loại', ma: 'Mã', ten: 'Tên (viết tắt)', tenDayDu: 'Tên đầy đủ', nhom: 'Nhóm', dangHoatDong: 'Đang hoạt động', capNhatLuc: 'Cập nhật lúc' };
  var NGUON_PHIEU = ['QLVB', 'CHUOI_VB', 'CHAT'];
  // Hậu tố 2–11 ký tự: cả mã tối đa 30 ký tự, vừa khóa maFile của nhật ký HopThuClaude.
  var RE_MA_PHIEU = /^CL-\d{8}-\d{6}-[0-9A-Za-z]{2,11}$/;
  var GIOI_HAN_KY_TU = 50000, GIOI_HAN_NHIEM_VU = 50, GIOI_HAN_KET_QUA = 45000;

  function _rong(v) { return v === undefined || v === null || String(v).trim() === '' || (Array.isArray(v) && !v.length); }
  function _chuan(s) { return String(s === undefined || s === null ? '' : s).normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase(); }
  function _chonTrong(v, ds) { var k = _chuan(v); for (var i = 0; i < (ds || []).length; i++) if (_chuan(ds[i]) === k) return ds[i]; return null; }
  function _gio(iso) { return String(iso || '').slice(0, 16).replace('T', ' '); }

  // Đọc chuỗi hợp đồng → {hopDong, loi}. Lỗi cả phiếu mang viTri 0.
  function docHopDong(chuoi) {
    var loi = [], s = String(chuoi === undefined || chuoi === null ? '' : chuoi).replace(/^﻿/, '').trim();
    var bao = function (ma, tb) { loi.push({ viTri: 0, maNgoai: '', ma: ma, khoa: 'hopDongJson', thongBao: tb }); return { hopDong: null, loi: loi }; };
    if (s.length > GIOI_HAN_KY_TU) return bao('H2', 'Hợp đồng dài ' + s.length + ' ký tự, quá giới hạn ' + GIOI_HAN_KY_TU + ' ký tự của một ô: chia thành nhiều phiếu');
    if (s.indexOf('```') === 0) return bao('H2', 'Hợp đồng đang bọc trong khối mã: bỏ dấu ``` ở đầu và cuối, chỉ ghi chuỗi JSON');
    var hd;
    try { hd = JSON.parse(s); } catch (e) { return bao('H2', 'Hợp đồng không phải JSON hợp lệ: ' + e.message); }
    if (!hd || typeof hd !== 'object' || Array.isArray(hd)) return bao('H2', 'Hợp đồng phải là một đối tượng JSON {…}');
    var pb = Number(hd.phienBanHopDong);
    if (pb !== 1 && pb !== 2) return bao('H3', 'phienBanHopDong "' + (hd.phienBanHopDong === undefined ? '' : hd.phienBanHopDong) + '" không được hỗ trợ (chỉ 1 hoặc 2)');
    if (!Array.isArray(hd.nhiemVu) || !hd.nhiemVu.length) return bao('H4', 'Phiếu không có nhiệm vụ nào (nhiemVu phải là mảng có ít nhất một phần tử)');
    if (hd.nhiemVu.length > GIOI_HAN_NHIEM_VU) return bao('H4', 'Phiếu có ' + hd.nhiemVu.length + ' nhiệm vụ, quá ' + GIOI_HAN_NHIEM_VU + ': chia thành nhiều phiếu');
    return { hopDong: hd, loi: loi };
  }

  // Kế hoạch xử lý một phiếu. phieu = {maPhieu, nguonPhieu, hopDongJson}.
  // nc = ngữ cảnh kiemTra 2a (donVi, linhVuc, nguoiDung, chuongTrinh, homNay, tuyChon) + dsVanBan, dsNhiemVu, dsChiSo, maPhieuDaDung.
  function keHoachPhieu(phieu, nc) {
    var NV = NhiemVuThuan;
    nc = nc || {}; phieu = phieu || {};
    var loi = [], nhac = [], them = [], yeuCau = [], boQua = [], tc = nc.tuyChon || {};
    var ketQua = function (vanBan) {
      return { trangThai: loi.length ? 'LOI' : (nhac.length ? 'CANH_BAO' : 'DA_NHAP'), loi: loi, nhac: nhac, vanBan: vanBan || { moi: false, maVanBan: null, banGhi: {} }, them: them, yeuCau: yeuCau, boQua: boQua };
    };
    var maPhieu = String(phieu.maPhieu === undefined || phieu.maPhieu === null ? '' : phieu.maPhieu).trim();
    if (!RE_MA_PHIEU.test(maPhieu)) loi.push({ viTri: 0, maNgoai: '', ma: 'H1', khoa: 'maPhieu', thongBao: 'Mã phiếu "' + maPhieu + '" sai dạng (cần CL-yyyyMMdd-HHmmss-xx)' });
    else if ((nc.maPhieuDaDung || []).indexOf(maPhieu) >= 0) {
      // Mã đã dùng: dừng ngay, không kiểm lại hợp đồng (tránh lặp lại hàng trăm lỗi của phiếu cũ).
      loi.push({ viTri: 0, maNgoai: '', ma: 'H1', khoa: 'maPhieu', thongBao: 'Mã phiếu ' + maPhieu + ' đã dùng; phiếu sửa lại phải ghi dòng mới với mã mới' });
      return ketQua();
    }
    var nguonPhieu = String(phieu.nguonPhieu || '').trim().toUpperCase();
    if (NGUON_PHIEU.indexOf(nguonPhieu) < 0) loi.push({ viTri: 0, maNgoai: '', ma: 'H1', khoa: 'nguonPhieu', thongBao: 'Nguồn phiếu "' + (phieu.nguonPhieu || '') + '" không hợp lệ (' + NGUON_PHIEU.join(', ') + ')' });
    var dh = docHopDong(phieu.hopDongJson);
    dh.loi.forEach(function (l) { loi.push(l); });
    if (!dh.hopDong) return ketQua();
    var hd = dh.hopDong, nguon = (hd.nguon && typeof hd.nguon === 'object' && !Array.isArray(hd.nguon)) ? hd.nguon : {};
    var coNguon = Object.keys(nguon).some(function (k) { return !_rong(nguon[k]); });

    // Văn bản nguồn (dùng chung kiểm tra văn bản của 2a; loại mặc định Công văn). Phiếu không có văn bản nguồn
    // (việc từ cuộc họp, chỉ đạo trong hội thoại) vẫn nhận việc phát sinh; nhiệm vụ kế hoạch khi đó bị L9 như 2a.
    var kv = { maVanBan: null }, vanBan = { moi: false, maVanBan: null, banGhi: {}, khongCo: true };
    if (coNguon) {
      var ncVb = {}; Object.keys(nc).forEach(function (k) { ncVb[k] = nc[k]; });
      ncVb.loaiMacDinh = 'Công văn'; ncVb.tienToVanBan = 'Văn bản nguồn: ';
      kv = NV.kiemTraVanBan(nguon, ncVb);
      kv.loi.forEach(function (l) { loi.push({ viTri: 0, maNgoai: '', ma: l.ma, khoa: l.khoa, thongBao: l.thongBao }); });
      var bgVb = {}; Object.keys(kv.banGhi).forEach(function (k) { bgVb[k] = kv.banGhi[k]; });
      if (!_rong(nguon.maQLVB)) bgVb.ghiChu = 'Mã QLVB: ' + String(nguon.maQLVB).trim();
      vanBan = { moi: !kv.maVanBan, maVanBan: kv.maVanBan, banGhi: bgVb };
    }

    // Chống trùng: maNgoai so với nhiệm vụ do Claude tạo (maLienKet); mã nhiệm vụ, mã chỉ số đang có.
    var daClaude = {}, coNV = {}, coChiSo = {}, ngoaiTrongPhieu = {}, tenTruoc = [];
    (nc.dsNhiemVu || []).forEach(function (n) {
      coNV[n.maNhiemVu] = 1;
      // Nhiệm vụ đã Bỏ không còn "đang theo dõi" (thiết kế 4.4): phiếu sửa lại cùng mã ngoài được tạo lại.
      if (n.nhapTu === 'claude' && !_rong(n.maLienKet) && n.trangThaiXacNhan !== 'bo') daClaude[_chuan(n.maLienKet)] = n.maNhiemVu;
    });
    (nc.dsChiSo || []).forEach(function (m) { coChiSo[m] = 1; });

    hd.nhiemVu.forEach(function (t0, i) {
      var viTri = i + 1, t = (t0 && typeof t0 === 'object' && !Array.isArray(t0)) ? t0 : {};
      var maNgoai = _rong(t.maNgoai) ? '' : String(t.maNgoai).trim();
      var L = function (ma, khoa, tb) { loi.push({ viTri: viTri, maNgoai: maNgoai, ma: ma, khoa: khoa, thongBao: tb }); };
      var N = function (ma, khoa, tb) { nhac.push({ viTri: viTri, maNgoai: maNgoai, ma: ma, khoa: khoa, thongBao: tb }); };
      if (t !== t0) { L('L1', 'tenNhiemVu', 'Nhiệm vụ thứ ' + viTri + ' không phải đối tượng JSON {…}'); return; }
      if (maNgoai) {
        var k = _chuan(maNgoai);
        if (ngoaiTrongPhieu[k]) { L('L11', 'maNgoai', 'Nhiệm vụ này và nhiệm vụ thứ ' + ngoaiTrongPhieu[k] + ' cùng mã ngoài ' + maNgoai); return; }
        ngoaiTrongPhieu[k] = viTri;
        if (daClaude[k]) {
          boQua.push({ viTri: viTri, maNgoai: maNgoai, maNhiemVu: daClaude[k] });
          N('N8', 'maNgoai', 'Mã ngoài ' + maNgoai + ' đã có ở nhiệm vụ ' + daClaude[k] + ' do Claude tạo trước đó: không tạo lại');
          return;
        }
      }
      var chon = function (khoa, giaTri, ds) {
        if (_rong(giaTri)) return '';
        var v = _chonTrong(giaTri, ds);
        if (v === null) { L('L7', khoa, 'Giá trị "' + giaTri + '" của ' + khoa + ' không thuộc danh sách (' + (ds || []).join(', ') + ')'); return ''; }
        return v;
      };
      var dsNguon = tc.nguon || ['KE_HOACH', 'THUONG_XUYEN'];
      var nguonNv = chon('nguon', _rong(t.nguon) ? 'THUONG_XUYEN' : t.nguon, dsNguon) || 'THUONG_XUYEN';
      var loaiNguon = chon('loaiNguonPhatSinh', _rong(t.loaiNguonPhatSinh) ? 'van_ban' : t.loaiNguonPhatSinh, tc.loaiNguonPhatSinh || ['van_ban', 'chi_dao', 'hop', 'tu_phat_sinh']);
      var loaiSp = chon('loaiSanPham', t.loaiSanPham, tc.loaiSanPham || []);

      var vao = { nguon: nguonNv, tenNhiemVu: t.tenNhiemVu, noiDung: t.noiDung, linhVucThucHien: t.linhVucThucHien, coQuanChuTri: t.coQuanChuTri,
        coQuanPhoiHop: t.coQuanPhoiHop, sanPhamDauRa: t.sanPhamDauRa, thoiHanThucHien: t.thoiHanThucHien, mucDoUuTien: t.mucDoUuTien,
        vanBanGiaoNhiemVu: coNguon ? (kv.maVanBan || '(mới)') : '' };
      var nc1 = {}; Object.keys(nc).forEach(function (x) { nc1[x] = nc[x]; });
      nc1.laMoi = true; nc1.gioiHanLinhVuc = null; nc1.tenCungVanBan = tenTruoc.slice(); nc1.sttCungVanBan = [];
      var kt = NV.kiemTra(vao, nc1);
      kt.loi.forEach(function (l) { L(l.ma, l.khoa, l.thongBao); });
      kt.nhac.forEach(function (l) { N(l.ma, l.khoa, l.thongBao); });
      tenTruoc.push(t.tenNhiemVu);

      var lienKet = _rong(t.lienKetNhiemVu) ? '' : String(t.lienKetNhiemVu).trim();
      if (lienKet && !coNV[lienKet]) L('L11', 'lienKetNhiemVu', 'Không có nhiệm vụ mã ' + lienKet + ' để liên kết');
      var chiSo = NV.tachDanhSach(t.maChiSo), giuChiSo = chiSo.filter(function (m) { return coChiSo[m]; });
      var boChiSo = chiSo.filter(function (m) { return !coChiSo[m]; });
      if (boChiSo.length) N('N9', 'maChiSo', 'Bỏ qua mã chỉ số chưa có trong danh mục: ' + boChiSo.join(', '));

      (Array.isArray(t.yeuCauDauVao) ? t.yeuCauDauVao : []).forEach(function (y0, jdx) {
        var y = y0 || {}, so = 'Yêu cầu đầu vào thứ ' + (jdx + 1) + ': ';
        var dv = _rong(y.maDonVi) ? { ma: null, goiY: [] } : NV.nhanDonVi(y.maDonVi, nc.donVi || []);
        var han = NV.chuanHoaNgay(y.hanCungCap), coLoi = false;
        if (!dv.ma) { coLoi = true; L('L13', 'yeuCauDauVao', so + (_rong(y.maDonVi) ? 'thiếu đơn vị' : 'không có đơn vị "' + y.maDonVi + '" trong danh mục' + (dv.goiY.length ? '; có phải: ' + dv.goiY.join(', ') + '?' : ''))); }
        if (_rong(y.noiDung)) { coLoi = true; L('L13', 'yeuCauDauVao', so + 'thiếu nội dung cần cung cấp'); }
        if (han === null) { coLoi = true; L('L13', 'yeuCauDauVao', so + 'hạn cung cấp "' + y.hanCungCap + '" sai ngày'); }
        if (!coLoi) yeuCau.push({ viTri: viTri, maDonVi: dv.ma, noiDung: String(y.noiDung).trim(), hanCungCap: han || '' });
      });

      var b = kt.banGhi;
      them.push({
        tenNhiemVu: b.tenNhiemVu, noiDung: _rong(t.noiDung) ? '' : String(t.noiDung), nguon: nguonNv, loaiNguonPhatSinh: loaiNguon, loaiSanPham: loaiSp,
        linhVucThucHien: b.linhVucThucHien, coQuanChuTri: b.coQuanChuTri, coQuanPhoiHop: b.coQuanPhoiHop, sanPhamDauRa: _rong(t.sanPhamDauRa) ? '' : String(t.sanPhamDauRa),
        thoiHanThucHien: b.thoiHanThucHien, chuKyHan: '', mucDoUuTien: _rong(b.mucDoUuTien) ? 'Thường' : b.mucDoUuTien,
        chuyenVien: b.chuyenVien || '', emailPhuTrach: b.emailPhuTrach || '', lienKetNhiemVu: lienKet, maChiSo: giuChiSo,
        vanBanGiaoNhiemVu: kv.maVanBan || '', maLienKet: maNgoai, maPhieuClaude: maPhieu, ghiChuClaude: _rong(t.ghiChuClaude) ? '' : String(t.ghiChuClaude),
        nhapTu: 'claude', trangThai: 'CHO_XAC_NHAN', trangThaiXacNhan: 'cho_xac_nhan', __viTri: viTri
      });
    });
    return ketQua(vanBan);
  }

  // 4 ô kết quả của dòng HopCho: [trangThai, thoiDiemXuLy, maDaCap (JSON), loiCanhBao (JSON)]. maCap theo thứ tự kq.them.
  function ketQuaDong(kq, maCap, bayGioIso) {
    var theoViTri = function (a, b) { return a.viTri - b.viTri; };
    var daCap = kq.trangThai === 'LOI' ? [] : kq.them.map(function (r, i) { return { viTri: r.__viTri, maNgoai: r.maLienKet || '', maNhiemVu: (maCap || [])[i] || '' }; })
      .concat(kq.boQua.map(function (x) { return { viTri: x.viTri, maNgoai: x.maNgoai, maNhiemVu: x.maNhiemVu, daCo: true }; }));
    var thongBao = kq.loi.concat(kq.nhac).map(function (l) { return { viTri: l.viTri, maNgoai: l.maNgoai || '', ma: l.ma, khoa: l.khoa || '', thongBao: l.thongBao }; });
    // sắp ổn định theo viTri
    var sapOnDinh = function (ds) { return ds.map(function (x, i) { return [x, i]; }).sort(function (a, b) { return theoViTri(a[0], b[0]) || a[1] - b[1]; }).map(function (x) { return x[0]; }); };
    return [kq.trangThai, _gio(bayGioIso), JSON.stringify(sapOnDinh(daCap)), _jsonVuaO(sapOnDinh(thongBao))];
  }

  // Chuỗi JSON vừa một ô Sheets: quá GIOI_HAN_KET_QUA ký tự thì giữ các mục đầu, thêm một mục tóm tắt số còn lại.
  function _jsonVuaO(ds) {
    var s = JSON.stringify(ds);
    if (s.length <= GIOI_HAN_KET_QUA) return s;
    var giu = [], dai = 2;
    for (var i = 0; i < ds.length; i++) {
      var m = JSON.stringify(ds[i]).length + 1;
      if (dai + m + 400 > GIOI_HAN_KET_QUA) break;
      giu.push(ds[i]); dai += m;
    }
    giu.push({ viTri: 0, maNgoai: '', ma: 'CON_NUA', khoa: '', thongBao: '… và ' + (ds.length - giu.length) + ' lỗi/nhắc khác (quá dài để ghi vào một ô); sửa các lỗi trên rồi ghi phiếu mới' });
    return JSON.stringify(giu);
  }

  // Các dòng sheet DanhMuc (7 cột) từ danh mục đang chạy: đơn vị, lĩnh vực, chương trình, giá trị chọn.
  function dongDanhMuc(dm, bayGioIso) {
    dm = dm || {};
    var gio = _gio(bayGioIso), ra = [], tc = dm.tuyChon || {};
    (dm.donVi || []).forEach(function (d) { ra.push(['DON_VI', d.maDonVi, d.tenVietTat || '', d.tenDayDu || '', d.nhom || '', d.dangHoatDong !== false && d.tinhTrang !== 'Ngừng', gio]); });
    (dm.linhVuc || []).forEach(function (l) { ra.push(['LINH_VUC', l.maLinhVuc, l.tenNgan || '', l.tenLinhVuc || '', '', l.dangHoatDong !== false && l.tinhTrang !== 'Ngừng', gio]); });
    (dm.chuongTrinh || []).forEach(function (c) { ra.push(['CHUONG_TRINH', c.maChuongTrinh, c.maChuongTrinh, c.tenChuongTrinh || '', '', c.tinhTrang !== 'Ngừng', gio]); });
    [['MUC_DO_UU_TIEN', 'mucDoUuTien'], ['LOAI_SAN_PHAM', 'loaiSanPham'], ['LOAI_NGUON_PHAT_SINH', 'loaiNguonPhatSinh']].forEach(function (p) {
      (tc[p[1]] || []).forEach(function (v) { ra.push([p[0], v, v, '', '', true, gio]); });
    });
    return ra;
  }

  return { COT_HOP_CHO: COT_HOP_CHO, TEN_COT_HOP_CHO: TEN_COT_HOP_CHO, COT_DANH_MUC: COT_DANH_MUC, TEN_COT_DANH_MUC: TEN_COT_DANH_MUC, NGUON_PHIEU: NGUON_PHIEU,
    RE_MA_PHIEU: RE_MA_PHIEU, GIOI_HAN_KY_TU: GIOI_HAN_KY_TU, GIOI_HAN_NHIEM_VU: GIOI_HAN_NHIEM_VU,
    docHopDong: docHopDong, keHoachPhieu: keHoachPhieu, ketQuaDong: ketQuaDong, dongDanhMuc: dongDanhMuc };
})();
