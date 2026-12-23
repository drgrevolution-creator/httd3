/**
 * ChuyenDoiThuan — ánh xạ dữ liệu HTTD 2.0 sang sơ đồ HTTD 3.0 (giai đoạn 5, chuyển một lần). Lớp thuần: không đọc, không ghi Sheets.
 * Mỗi bước nhận các sheet cũ (ma trận ô, ngày đã đổi thành chữ "yyyy-MM-ddTHH:mm:ss") và dữ liệu đang có của HTTD 3.0,
 * trả kế hoạch {nguon, them, sua, daCo, khac, boQua:[{ma, lyDo}], loi:[{ma, lyDo}], canhBao}. Dòng đã chuyển được nhận ra theo mã
 * hoặc khóa tự nhiên nên chạy lại không nhân đôi; sau khi ghi, lập lại kế hoạch mà không còn gì để thêm nghĩa là đã khớp.
 */
var ChuyenDoiThuan = (function () {
  var MA_BO = 'CDS-HN', DAI_TEN = 300;
  // sheet: tên sheet cũ; cot: tiêu đề nhận ra dòng tiêu đề; boChiTieu: sheet thuộc file Bộ chỉ tiêu (nếu để file riêng).
  var BUOC = [
    { ma: 'vanBan', ten: 'Văn bản', bang: 'DM_VanBan' }, { ma: 'keHoach', ten: 'Kế hoạch', bang: 'DM_ChuongTrinh' }, { ma: 'nguoiDung', ten: 'Tài khoản', bang: 'DM_NguoiDung' },
    { ma: 'donViDo', ten: 'Đơn vị đo', bang: 'DM_DonViDo' }, { ma: 'chiTieu', ten: 'Chỉ tiêu', bang: 'DM_ChiTieu' }, { ma: 'phanCong', ten: 'Phân công nhập số liệu', bang: 'ChiTieu_PhanCong' },
    { ma: 'nguonQuyDinh', ten: 'Nguồn quy định, ngưỡng', bang: 'ChiTieu_TrongBo' }, { ma: 'soLieu', ten: 'Số liệu chỉ tiêu', bang: 'SoLieuChiTieu' }, { ma: 'lichSuSoLieu', ten: 'Lịch sử số liệu', bang: 'SoLieuChiTieu_LichSu' },
    { ma: 'nhiemVu', ten: 'Nhiệm vụ', bang: 'NhiemVu' }, { ma: 'baoCao', ten: 'Báo cáo tiến độ', bang: 'BaoCaoNhiemVu' }, { ma: 'lichSuBaoCao', ten: 'Lịch sử báo cáo', bang: 'BaoCaoNhiemVu_LichSu' },
    { ma: 'nhatKy', ten: 'Nhật ký cũ', bang: 'NhatKy' }, { ma: 'cauHinh', ten: 'Cấu hình', bang: 'CauHinh' }
  ];
  // Cột cần đọc của từng sheet cũ; cột đầu dùng để tìm dòng tiêu đề. Tiêu đề thật có thể dài hơn (chú thích phía sau) nên khớp theo phần đầu.
  // Thiếu cột nào thì báo lỗi, không lặng lẽ để trống.
  var SO_LIEU = 'Mã chỉ tiêu|Mã đầu mối|Kỳ báo cáo|Ngày chốt số liệu|Tử số|Mẫu số|Giá trị|Đơn vị tính|Nguồn số liệu|Người nhập|Ghi chú|Cách nhập|Thời điểm ghi nhận|Mã bản ghi', BAO_CAO = 'MaBanGhi|DonVi|Loai|Ma|KyBaoCao|NgayBaoCao|TrangThai|PhanTram|KetQua|VuongMac|SanPham|NguoiGui|ThoiDiem|TrangThaiDuyet|NguoiDuyet|ThoiDiemDuyet|GhiChuDuyet';
  var SHEET = {
    '1_DM_VANBAN': 'Mã VB|Số hiệu|Ngày ban hành|Cấp ban hành|Trích yếu|Tình trạng|Phạm vi / giai đoạn|Ghi chú', DM_KeHoach: 'MaKH|SoKyHieu|NgayBanHanh|TrichYeu|LinhVuc|VBChiDaoGoc',
    '0A_TAIKHOAN': 'Tên đăng nhập|Họ tên|Vai trò|Mã đầu mối|Mật khẩu (băm|Muối|Trạng thái|Email|Đơn vị (phân hệ nhiệm vụ)|Lĩnh vực phụ trách',
    '2_DM_CHITIEU': 'Mã chỉ tiêu|Tên chỉ tiêu|Nhóm|Đơn vị tính|Chiều đánh giá|Mức liên quan cấp xã|Đơn vị chủ trì tại xã|Đơn vị phối hợp|Nguồn số liệu tại xã|Tần suất theo dõi|Ghi chú',
    '2B_PHANCONG': 'Mã chỉ tiêu|Tên chỉ tiêu|Nhóm đầu mối nhập|Số đầu mối phải nộp|Cách tổng hợp|Câu hỏi TỬ SỐ|Câu hỏi MẪU SỐ|Đơn vị tính|Ghi chú',
    '3_NGUON_QUYDINH': 'Mã chỉ tiêu|Mã VB|Số hiệu văn bản|Vị trí trong văn bản|Nguyên văn chỉ tiêu|Ngưỡng (nguyên văn)|Ngưỡng (số)|Đơn vị tính|Mốc hoàn thành|Cơ quan chủ trì đo lường|Ghi chú|Tình trạng hiệu lực|Bị thay thế bởi',
    '5_SOLIEU': SO_LIEU, '5X_LICHSU': SO_LIEU + '|Thời điểm bị thay thế|Bị thay thế bởi|Người thay thế|Lý do',
    DM_NhiemVu: 'Ma|MaKH|LinhVuc|NoiDung|ChiTieuGiao|SanPham|VBChiDaoGoc|DonViChuTri|DonViPhoiHop|EmailPhuTrach|ThoiHan|KyBaoCao|MaLienKet|MaIndex|TrangThai|PhanTram|KetQua|VuongMac|CapNhatCuoi|MaCDS|MaCDS_HoTro|ThoiHanGoc|NgungTheoDoi',
    BC_NHIEMVU: BAO_CAO, BC_NHIEMVU_LICHSU: BAO_CAO + '|ThoiDiemThayThe|NguoiThayThe|MaBanGhiMoi|LyDo',
    CapNhat_TienDo: 'ThoiGian|Loai|Ma|DonViBaoCao|KyBaoCao|TrangThai|PhanTram|KetQua|VuongMac|HoTenNguoiCapNhat|Email|VaiTro|GhiChu|TrangThaiDuyet', NhatKy_HeThong: 'ThoiGian|Email|VaiTro|HanhDong|DoiTuong|TruocKhiSua|SauKhiSua',
    '4_NHATKY': 'Thời điểm|Người thực hiện|Sheet|Ô|Loại thay đổi|Mã chỉ tiêu|Giá trị cũ|Giá trị mới|Căn cứ', CauHinh: 'Khóa|Giá trị'
  };
  // Sheet nguồn của từng bước, để báo các dòng có dữ liệu mà thiếu mã (cột đầu trống).
  var NGUON_BUOC = { vanBan: ['1_DM_VANBAN', 'DM_KeHoach'], nguoiDung: ['0A_TAIKHOAN'], chiTieu: ['2_DM_CHITIEU'], phanCong: ['2B_PHANCONG'], nguonQuyDinh: ['3_NGUON_QUYDINH'], soLieu: ['5_SOLIEU'], lichSuSoLieu: ['5X_LICHSU'],
    nhiemVu: ['DM_NhiemVu'], baoCao: ['BC_NHIEMVU'], lichSuBaoCao: ['BC_NHIEMVU_LICHSU'], nhatKy: ['CapNhat_TienDo', 'NhatKy_HeThong', '4_NHATKY'] };
  var SHEET_BO_CHI_TIEU = ['1_DM_VANBAN', '2_DM_CHITIEU', '2B_PHANCONG', '3_NGUON_QUYDINH', '4_NHATKY', '5_SOLIEU', '5X_LICHSU'];

  function _chu(v) { return v === undefined || v === null ? '' : String(v).trim(); }
  function _motDong(v) { return _chu(v).replace(/;?\s*[\r\n]+\s*/g, '; ').replace(/\s+/g, ' ').trim(); }   // ô nhiều dòng → một dòng, các ý cách nhau "; "
  function _chuan(v) { return _chu(v).normalize('NFC').toLowerCase().replace(/&/g, 'và').replace(/[–—]/g, '-').replace(/\s*-\s*/g, '-').replace(/\s+/g, ' '); }
  function _gach(v) { var s = _chu(v); return /^[-–—]$/.test(s) ? '' : s; }
  function _khongDau(v) { return _chu(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D'); }
  function _so(v) { if (typeof v === 'number') return v; var s = _chu(v).replace(/%$/, '').trim(); if (!s) return ''; var n = SoLieuThuan.docSo(s); return n === null ? null : n; }
  function _co(v) { return v === true || /^(có|true|x|1)$/i.test(_chu(v)); }
  function _dem2(n) { return (n < 10 ? '0' : '') + Number(n); }
  // Ngày → "yyyy-MM-dd"; trống → ''; không đọc được → null.
  function _ngay(v) { var s = _chu(v); if (!s) return ''; var m = /^(\d{4}-\d{2}-\d{2})T/.exec(s) || /^(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4})(?:\s|$)/.exec(s); return NhiemVuThuan.chuanHoaNgay(m ? m[1].replace(/^(\d{1,2})[.-](\d{1,2})[.-]/, '$1/$2/') : s); }
  // Thời điểm (giờ Việt Nam ghi trong sheet) → ISO +07:00; không đọc được → ''.
  function _luc(v) {
    var s = _chu(v), n = _ngay(s); if (!n) return '';
    var g = /[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(s);
    return n + 'T' + (g ? _dem2(g[1]) + ':' + g[2] + ':' + (g[3] || '00') : '00:00:00') + '+07:00';
  }
  function _tim(ds, khoa, ma) { return (ds || []).filter(function (r) { return String(r[khoa]) === String(ma); })[0] || null; }
  function _conDung(ds) { return (ds || []).filter(function (r) { return r.tinhTrang !== 'Xóa mềm'; }); }
  function _loi(thongBao) { var e = new Error('DU_LIEU_KHONG_HOP_LE: ' + thongBao); e.ma = 'DU_LIEU_KHONG_HOP_LE'; e.thongBao = thongBao; return e; }

  // Ma trận ô → danh sách dòng {tên cột: giá trị, __dong}. dsCot: các cột cần đọc (chuỗi cách nhau "|", hoặc một tên); cột đầu dùng để tìm
  // dòng tiêu đề trong 8 dòng đầu (phía trên có thể có dòng tựa). Khớp đúng tên trước, rồi tới tiêu đề bắt đầu bằng tên đó.
  // thieuMa (mảng, không bắt buộc): nhận số thứ tự các dòng có dữ liệu mà cột đầu trống.
  function docSheet(maTran, dsCot, tenSheet, thieuMa) {
    var can = dsCot.split('|');
    for (var i = 0; i < Math.min(8, (maTran || []).length); i++) {
      var td = maTran[i].map(_motDong); if (td.indexOf(can[0]) < 0) continue;
      var viTri = can.map(function (c) { var k = td.indexOf(c); if (k < 0) td.some(function (t, j) { if (t.indexOf(c) === 0) { k = j; return true; } return false; }); return k; });
      var thieu = can.filter(function (c, j) { return viTri[j] < 0; });
      if (thieu.length) throw _loi('Sheet ' + (tenSheet || '') + ' thiếu cột "' + thieu.join('", "') + '"');
      var dau = i;
      var ds = maTran.slice(i + 1).map(function (r, j) { var o = {}; can.forEach(function (c, x) { var v = r[viTri[x]]; o[c] = v === undefined || v === null ? '' : v; }); o.__dong = dau + 2 + j; return o; });
      if (thieuMa) ds.forEach(function (o) { if (!_chu(o[can[0]]) && can.some(function (c) { return !/^(0|false)?$/i.test(_chu(o[c])); })) thieuMa.push(o.__dong); });
      return ds.filter(function (o) { return _chu(o[can[0]]) !== ''; });
    }
    throw _loi('Sheet ' + (tenSheet || '') + ' không thấy cột "' + can[0] + '"');
  }
  // Dòng lặp lại cùng mã trong sheet cũ: giữ dòng đầu; giống hệt thì bỏ qua, khác nội dung thì báo lỗi để xem lại ở HTTD 2.0.
  function _boTrung(kq, ds, cot) {
    var co = {}, chu = function (r) { return Object.keys(r).filter(function (k) { return k !== '__dong'; }).map(function (k) { return _chu(r[k]); }).join('|'); };
    return ds.filter(function (r) {
      var k = _chuan(r[cot]), t = co[k]; if (!t) { co[k] = r; return true; }
      if (chu(t) === chu(r)) kq.boQua.push({ ma: _chu(r[cot]), lyDo: 'Dòng ' + r.__dong + ' lặp lại y hệt dòng ' + t.__dong }); else kq.loi.push({ ma: _chu(r[cot]), lyDo: 'Trùng mã với dòng ' + t.__dong + ' nhưng khác nội dung (dòng ' + r.__dong + '), chỉ chuyển dòng đầu' });
      return false;
    });
  }
  function _doc(ng, ten) { if (!ng[ten]) throw _loi('Thiếu sheet ' + ten + ' trong file HTTD 2.0'); return docSheet(ng[ten], SHEET[ten], ten); }

  // ----- Nhận mã theo tên cũ -----
  var DON_VI_CU = { 'trung tâm phục vụ hcc': 'DV04', 'trung tâm cung ứng dvc': 'DV06', 'văn phòng hđnd và ubnd xã': 'DV01', 'văn phòng': 'DV01', 'công an xã': 'DV08', 'trạm y tế xã': 'DV05', 'trạm y tế': 'DV05', 'ban chỉ huy quân sự xã': 'DV09', 'ban quản lý dự án': 'DV07' };
  function donVi(ten, ds) {
    var k = _chuan(ten); if (!k) return null;
    var m = NhiemVuThuan.nhanDonVi(ten, ds).ma; if (m) return m;
    var x = (ds || []).filter(function (d) { return [d.maDonVi, d.tenVietTat, d.tenDayDu].some(function (t) { return _chuan(t) === k; }); })[0]; if (x) return x.maDonVi;
    return DON_VI_CU[k] && _tim(ds, 'maDonVi', DON_VI_CU[k]) ? DON_VI_CU[k] : null;
  }
  // Danh sách đơn vị cách nhau ";" hoặc "," → {ma: [], la: [tên không nhận ra]}.
  function _dsDonVi(chu, ds) {
    var kq = { ma: [], la: [] };
    _motDong(chu).split(/[;,]/).map(_gach).filter(Boolean).forEach(function (t) { var m = donVi(t, ds); if (!m) kq.la.push(t); else if (kq.ma.indexOf(m) < 0) kq.ma.push(m); });
    return kq;
  }
  function linhVuc(v, ds) { var k = _khongDau(v).toUpperCase(); var x = (ds || []).filter(function (l) { return String(l.maLinhVuc).toUpperCase() === k || _chuan(l.tenLinhVuc) === _chuan(v); })[0]; return x ? x.maLinhVuc : null; }
  function kyBaoCao(ten, ds) { var k = _chuan(ten); var x = (ds || []).filter(function (r) { return _chuan(r.tenKy) === k || _chuan(r.maKy) === k; })[0]; return x ? x.maKy : null; }
  function trangThai(ten, ds, loai) { var k = _chuan(ten); if (!k) return ''; var x = (ds || []).filter(function (t) { return (!loai || t.apDungChoLoai === loai) && _chuan(t.tenTrangThai) === k; })[0]; return x ? x.maTrangThai : null; }
  function _soVB(v) { return _khongDau(v).toUpperCase().replace(/\s+/g, ''); }
  // Tìm văn bản theo số ký hiệu. Biết ngày của cả hai bên thì phải cùng năm (số văn bản đánh lại từ đầu mỗi năm).
  function vanBan(so, ds, ngay) {
    var k = _soVB(so), nam = _chu(ngay).slice(0, 4), cung = k ? _conDung(ds).filter(function (v) { return _soVB(v.soKyHieu) === k; }) : [];
    if (!nam) return cung[0] || null;
    return cung.filter(function (v) { return _chu(v.ngayBanHanh).slice(0, 4) === nam; })[0] || cung.filter(function (v) { return !_chu(v.ngayBanHanh); })[0] || null;
  }
  function chuKy(tanSuat) { var s = _chuan(tanSuat); return /tháng/.test(s) && /6|sáu/.test(s) ? '6 tháng' : /học kỳ/.test(s) ? '6 tháng' : /tháng/.test(s) ? 'Tháng' : /quý/.test(s) ? 'Quý' : /năm/.test(s) ? 'Năm' : ''; }
  // Chỉ "Hằng tháng/quý/năm" mới là hạn định kỳ; "Thường xuyên", "Quý III/2026" giữ nguyên ở hạn gốc.
  function _chuKyHan(v) { var s = _chuan(v); return /^(hằng|hàng) (tháng|quý|6 tháng|năm)$/.test(s) ? chuKy(s) : ''; }

  function _kq(b, dong) { return { buoc: b, nguon: dong.length, them: [], sua: [], daCo: 0, khac: [], boQua: [], loi: [], canhBao: [] }; }
  // So các cột đã chuyển với bản đang có: khác nghĩa là đã được sửa trong HTTD 3.0 sau khi chuyển (hoặc file cũ đổi).
  function _coRoi(kq, ma, co, moi, cot) {
    kq.daCo++;
    var s = function (v) { return Array.isArray(v) ? v.slice().sort().join('|') : v === undefined || v === null || v === false ? '' : String(v); };
    if (moi && cot.some(function (c) { return s(co[c]) !== s(moi[c]); })) kq.khac.push(ma);
  }

  // ----- Từng bước -----
  var LAP = {
    vanBan: function (ng, d) {
      var a = _doc(ng, '1_DM_VANBAN').map(function (r) {
        var cap = _chu(r['Cấp ban hành']), c = _chuan(cap), so = _chu(r['Số hiệu']) || _chu(r['Mã VB']);
        return { ma: _chu(r['Mã VB']), b: { soKyHieu: so, ngayBanHanh: _ngay(r['Ngày ban hành']), capBanHanh: /xã|phước hải/.test(c) ? 'Xã' : /sở/.test(c) ? 'Sở ngành' : /thành phố|thành ủy|tp/.test(c) ? 'Thành phố' : 'Trung ương', coQuanBanHanh: cap,
          trichYeu: _motDong(r['Trích yếu']) || so, loaiVanBan: _loaiVB(so), tinhTrangHieuLuc: /dự thảo/i.test(_chu(r['Tình trạng'])) ? 'Dự thảo' : /hết/i.test(_chu(r['Tình trạng'])) ? 'Hết hiệu lực' : 'Còn hiệu lực', phamViGiaiDoan: _motDong(r['Phạm vi / giai đoạn']), ghiChu: _motDong(r['Ghi chú']) } };
      });
      var b = _doc(ng, 'DM_KeHoach').map(function (r) {
        var ma = _chu(r.MaKH), so = _chu(r.SoKyHieu) || ma, co = _tim(d.DM_ChuongTrinh, 'maChuongTrinh', ma);
        return { ma: ma, b: { soKyHieu: so, ngayBanHanh: _ngay(r.NgayBanHanh), capBanHanh: 'Xã', coQuanBanHanh: 'UBND xã Phước Hải', trichYeu: _motDong(r.TrichYeu) || (co && co.tenChuongTrinh) || 'Kế hoạch ' + so, loaiVanBan: 'Kế hoạch', tinhTrangHieuLuc: 'Còn hiệu lực', phamViGiaiDoan: '', ghiChu: 'Mã kế hoạch HTTD 2.0: ' + ma } };
      });
      var kq = _kq('vanBan', a.concat(b)), trongLo = [];
      a.concat(b).forEach(function (x) {
        if (vanBan(x.b.soKyHieu, d.DM_VanBan, x.b.ngayBanHanh)) return void _coRoi(kq, x.ma, {}, null);
        if (vanBan(x.b.soKyHieu, trongLo, x.b.ngayBanHanh)) return void kq.boQua.push({ ma: x.ma, lyDo: 'Trùng số ký hiệu ' + x.b.soKyHieu + ' với dòng phía trên' });
        if (x.b.ngayBanHanh === null) { kq.canhBao.push(x.ma + ': không đọc được ngày ban hành, để trống'); x.b.ngayBanHanh = ''; }
        trongLo.push(x.b); kq.them.push(x.b);
      });
      return kq;
    },

    keHoach: function (ng, d) {
      var ds = _doc(ng, 'DM_KeHoach'), kq = _kq('keHoach', ds);
      _boTrung(kq, ds, 'MaKH').forEach(function (r) {
        var ma = _chu(r.MaKH), so = _chu(r.SoKyHieu) || ma, vb = vanBan(so, d.DM_VanBan, _ngay(r.NgayBanHanh)), co = _tim(d.DM_ChuongTrinh, 'maChuongTrinh', ma), ty = _motDong(r.TrichYeu);
        if (co) { _coRoi(kq, ma, {}, null); if (vb && !_chu(co.vanBanPheDuyet)) kq.sua.push({ ma: ma, thayDoi: { vanBanPheDuyet: vb.maVanBan } }); return; }
        kq.them.push({ maChuongTrinh: ma, tenChuongTrinh: ty || 'Kế hoạch ' + so, capChuongTrinh: 'Xã', linhVucCongTac: linhVuc(r.LinhVuc, d.DM_LinhVuc) || '', coQuanChuTri: 'DV03', vanBanPheDuyet: vb ? vb.maVanBan : '', tinhTrangApDung: 'Đang áp dụng',
          soKyHieu: so, ngayBanHanh: _ngay(r.NgayBanHanh) || '', trichYeu: ty, vbChiDaoGoc: _motDong(r.VBChiDaoGoc) });
      });
      return kq;
    },

    nguoiDung: function (ng, d) {
      var VAI = { quantri: 'QUANTRI', lanhdao: 'LANHDAO', kiemduyet: 'KIEMDUYET', nhaplieu: 'DONVI', daumoi: 'DONVI', xembaocao: 'LANHDAO', chuyenvien: 'CHUYENVIEN' }, ds = _doc(ng, '0A_TAIKHOAN'), kq = _kq('nguoiDung', ds), soEmail = 0, soTrongMK = 0, laTT = [];
      _boTrung(kq, ds, 'Tên đăng nhập').forEach(function (r) {
        var ten = _chu(r['Tên đăng nhập']), vai = VAI[_khongDau(r['Vai trò']).toLowerCase().replace(/[^a-z]/g, '')], dv = _chu(r['Mã đầu mối']) || donVi(r['Đơn vị (phân hệ nhiệm vụ)'], d.DM_DonVi) || '', co = (d.DM_NguoiDung || []).filter(function (u) { return _chuan(u.tenDangNhap) === _chuan(ten); })[0];
        if (co) return void _coRoi(kq, ten, {}, null);
        if (!vai) return void kq.loi.push({ ma: ten, lyDo: 'Vai trò "' + _chu(r['Vai trò']) + '" không có trong HTTD 3.0' });
        if (vai === 'DONVI' && !_tim(d.DM_DonVi, 'maDonVi', dv)) return void kq.loi.push({ ma: ten, lyDo: 'Không nhận ra đầu mối "' + (dv || 'trống') + '"' });
        // Chỉ "Hoạt động" mới mở tài khoản; chữ khác (Khoá, Ngừng, trống…) đều khóa để không vô tình mở quyền.
        var mo = _chuan(r['Trạng thái']) === 'hoạt động'; if (!mo && !/kh(óa|oá)/.test(_chuan(r['Trạng thái']))) laTT.push(ten);
        if (_chu(r.Email)) soEmail++;
        var bam = _chu(r['Mật khẩu (băm']); if (!bam) soTrongMK++;
        kq.them.push({ tenDangNhap: ten, hoTen: _motDong(r['Họ tên']) || ten, email: '', vaiTro: [vai], danhSachDonVi: vai === 'DONVI' ? [dv] : [], linhVucPhuTrach: _motDong(r['Lĩnh vực phụ trách']).split(/[;,]/).map(function (x) { return linhVuc(x, d.DM_LinhVuc); }).filter(Boolean),
          matKhauBam: bam, muoi: _chu(r['Muối']), phienBanBam: 1, batBuocDoiMatKhau: true, soLanSai: 0, khoaDen: '', trangThai: mo ? 'Hoạt động' : 'Khóa', ghiChu: 'Chuyển từ HTTD 2.0' });
      });
      if (soEmail) kq.canhBao.push(soEmail + ' tài khoản có email trong HTTD 2.0: không chuyển, vì đó là email thử nghiệm và ai giữ hộp thư đó sẽ đăng nhập được bằng Google. Điền email thật ở Quản trị → Người dùng.');
      if (laTT.length) kq.canhBao.push(laTT.length + ' tài khoản có trạng thái không phải "Hoạt động" hay "Khóa", chuyển thành Khóa: ' + laTT.join(', ') + '. Mở lại ở Quản trị → Người dùng nếu cần.');
      if (soTrongMK) kq.canhBao.push(soTrongMK + ' tài khoản chưa có mật khẩu: đặt lại mật khẩu trước khi giao cho đơn vị.');
      return kq;
    },

    donViDo: function (ng, d) {
      var ten = [], ds = _doc(ng, '2_DM_CHITIEU'); ds.forEach(function (r) { var t = _gach(r['Đơn vị tính']); if (t && ten.indexOf(t) < 0) ten.push(t); });
      var kq = _kq('donViDo', ten);
      ten.forEach(function (t) {
        if (_donViDo(t, d.DM_DonViDo)) return void _coRoi(kq, t, {}, null);
        kq.them.push({ maDonViDo: _khongDau(t.replace(/%/g, 'PT ')).toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30), tenDonViDo: t, kyHieu: t, nhomDonViDo: /%/.test(t) ? 'Tỷ lệ' : 'Số lượng', heDoLuong: 'Quy ước thống kê', loaiDuLieu: /%|lần/i.test(t) ? 'Số thực' : 'Số nguyên', tinhTrangApDung: 'Đang áp dụng' });
      });
      return kq;
    },

    chiTieu: function (ng, d) {
      var ds = _doc(ng, '2_DM_CHITIEU'), pc = {}, kq = _kq('chiTieu', ds); _doc(ng, '2B_PHANCONG').forEach(function (r) { pc[_chu(r['Mã chỉ tiêu'])] = r; });
      _boTrung(kq, ds, 'Mã chỉ tiêu').forEach(function (r) {
        var ma = _chu(r['Mã chỉ tiêu']), dvd = _donViDo(_gach(r['Đơn vị tính']), d.DM_DonViDo), p = pc[ma] || {}, ph = _dsDonVi(r['Đơn vị phối hợp'], d.DM_DonVi), ct = _gach(r['Đơn vị chủ trì tại xã']), maCT = ct ? donVi(ct, d.DM_DonVi) : '', muc = _chu(r['Mức liên quan cấp xã']).toUpperCase().charAt(0);
        if (ct && !maCT) return void kq.loi.push({ ma: ma, lyDo: 'Không nhận ra đơn vị chủ trì "' + ct + '"' });
        if (_gach(r['Đơn vị tính']) && !dvd) return void kq.loi.push({ ma: ma, lyDo: 'Đơn vị đo "' + _chu(r['Đơn vị tính']) + '" chưa có, chạy bước Đơn vị đo trước' });
        if (ph.la.length) kq.canhBao.push(ma + ': phối hợp "' + ph.la.join(', ') + '" không phải một đơn vị cụ thể, giữ ở Ghi chú');
        var mau = _motDong(p['Câu hỏi MẪU SỐ']), b = { maChiTieu: ma, tenChiTieu: _motDong(r['Tên chỉ tiêu']), donViTinh: dvd ? dvd.maDonViDo : '', coQuanChuTriTheoDoi: maCT || '', chuKyBaoCao: chuKy(r['Tần suất theo dõi']), tinhTrangApDung: 'Đang áp dụng', nhom: _chu(r['Nhóm']),
          chieuDanhGia: /thấp/i.test(_chu(r['Chiều đánh giá'])) ? 'Càng thấp càng tốt' : 'Càng cao càng tốt', mucLienQuanCapXa: /[ABC]/.test(muc) ? muc : '', donViChuTriTaiXa: maCT || '', donViPhoiHop: ph.ma, tanSuatTheoDoi: _chu(r['Tần suất theo dõi']),
          ghiChuKhacBiet: [_chu(r['Ghi chú']), ph.la.length ? 'Phối hợp (HTTD 2.0): ' + ph.la.join(', ') : ''].filter(Boolean).join('\n'), capDuLieu: { A: 'Xã', B: 'Thành phố/Xã', C: 'Trung ương' }[muc] || '', nguonSoLieuNoiDung: _chu(r['Nguồn số liệu tại xã']),
          loaiGiaTri: mau && dvd && dvd.maDonViDo === 'PT' ? 'TY_LE' : dvd && dvd.maDonViDo === 'THU_HANG' ? 'XEP_HANG' : '', dinhNghiaTuSo: _motDong(p['Câu hỏi TỬ SỐ']), dinhNghiaMauSo: mau };
        var co = _tim(d.DM_ChiTieu, 'maChiTieu', ma);
        if (co) _coRoi(kq, ma, co, b, ['tenChiTieu', 'donViTinh', 'donViChuTriTaiXa', 'chieuDanhGia', 'mucLienQuanCapXa']); else kq.them.push(b);
      });
      return kq;
    },

    phanCong: function (ng, d) {
      var ds = _doc(ng, '2B_PHANCONG'), kq = _kq('phanCong', ds), lech = {};
      _boTrung(kq, ds, 'Mã chỉ tiêu').forEach(function (r) {
        var ma = _chu(r['Mã chỉ tiêu']), nhom = _chu(r['Nhóm đầu mối nhập']).toUpperCase().split(/[;,]/).map(_chu).filter(function (x) { return ['DV', 'TH', 'AP', 'XA'].indexOf(x) >= 0; }), cach = _motDong(r['Cách tổng hợp']);
        if (!_tim(d.DM_ChiTieu, 'maChiTieu', ma)) return void kq.loi.push({ ma: ma, lyDo: 'Chỉ tiêu ' + ma + ' chưa có trong Danh mục chỉ tiêu' });
        if (!nhom.length) return void kq.loi.push({ ma: ma, lyDo: 'Nhóm đầu mối nhập "' + _chu(r['Nhóm đầu mối nhập']) + '" không đúng' });
        cach = ['Cộng tử số / cộng mẫu số', 'Cộng dồn', 'Đầu mối nhập trực tiếp'].filter(function (c) { return _chuan(c) === _chuan(cach); })[0];
        if (!cach) return void kq.loi.push({ ma: ma, lyDo: 'Cách tổng hợp "' + _chu(r['Cách tổng hợp']) + '" không đúng' });
        var b = { maChiTieu: ma, tenChiTieu: _motDong(r['Tên chỉ tiêu']), nhomDauMoiNhap: nhom, cachTongHop: cach, cauHoiTuSo: _motDong(r['Câu hỏi TỬ SỐ']), cauHoiMauSo: _motDong(r['Câu hỏi MẪU SỐ']), donViTinh: _gach(r['Đơn vị tính']), ghiChuBieuMau: _motDong(r['Ghi chú']) }, cu = _so(r['Số đầu mối phải nộp']);
        var co = _conDung(d.ChiTieu_PhanCong).filter(function (p) { return p.maChiTieu === ma; })[0]; if (co) return void _coRoi(kq, ma, co, b, ['nhomDauMoiNhap', 'cachTongHop']);
        var saiCach = SoLieuThuan.kiemCachTongHop(b, _tim(d.DM_ChiTieu, 'maChiTieu', ma), d.DM_DonVi); if (saiCach) return void kq.loi.push({ ma: ma, lyDo: saiCach });
        b.soDauMoiPhaiNop = SoLieuThuan.dauMoi(b, d.DM_DonVi).length;
        if (cu && cu !== b.soDauMoiPhaiNop) { var k = nhom.join(',') + ': HTTD 2.0 là ' + cu + ' đầu mối, HTTD 3.0 là ' + b.soDauMoiPhaiNop; lech[k] = (lech[k] || 0) + 1; }
        kq.them.push(b);
      });
      Object.keys(lech).forEach(function (k) { kq.canhBao.push('Nhóm ' + k + ' (' + lech[k] + ' chỉ tiêu), do danh mục đơn vị mới có thêm đầu mối'); });
      return kq;
    },

    nguonQuyDinh: function (ng, d) {
      var ds = _doc(ng, '3_NGUON_QUYDINH'), kq = _kq('nguonQuyDinh', ds), dem = {};
      ds.forEach(function (r, i) {
        var ct = _chu(r['Mã chỉ tiêu']), vb = _chu(r['Mã VB']), goc = ct + '.' + vb; dem[goc] = (dem[goc] || 0) + 1; if (dem[goc] > 1) goc += '.' + dem[goc];
        var ma = BoChiTieu.khoa(MA_BO, goc), nv = _chu(r['Ngưỡng (nguyên văn)']), so = _so(r['Ngưỡng (số)']), moc = _chu(r['Mốc hoàn thành']), thay = _chu(r['Bị thay thế bởi']);
        if (!_tim(d.DM_ChiTieu, 'maChiTieu', ct)) return void kq.loi.push({ ma: goc, lyDo: 'Chỉ tiêu ' + ct + ' chưa có trong Danh mục chỉ tiêu' });
        if (so === null) { kq.canhBao.push(goc + ': ngưỡng "' + _chu(r['Ngưỡng (số)']) + '" không phải số, chỉ giữ nguyên văn'); so = ''; }
        var b = { maTrongBo: ma, maBo: MA_BO, maGoc: goc, sttTrongBo: String(i + 1), nhomMa: vb, nhomTen: _chu(r['Số hiệu văn bản']), tenNguyenVan: _chu(r['Nguyên văn chỉ tiêu']) || goc, donViTinh: _gach(r['Đơn vị tính']), mucTieu: nv || so !== '' ? [{ giaiDoan: moc, nguyenVan: nv, phep: '>=', so: so }] : [],
          viTriTrongVanBan: _motDong(r['Vị trí trong văn bản']), coQuanChuTriThuThap: _motDong(r['Cơ quan chủ trì đo lường']), maChiTieu: ct, tinhTrangHieuLuc: /hết/i.test(_chu(r['Tình trạng hiệu lực'])) ? 'Hết hiệu lực' : 'Còn hiệu lực', ghiChu: [_chu(r['Ghi chú']), thay ? 'Bị thay thế bởi văn bản ' + thay : ''].filter(Boolean).join('\n') };
        var co = _tim(d.ChiTieu_TrongBo, 'maTrongBo', ma);
        if (co) _coRoi(kq, goc, co, b, ['tenNguyenVan', 'maChiTieu', 'tinhTrangHieuLuc']); else kq.them.push(b);
      });
      return kq;
    },

    soLieu: function (ng, d) { return _soLieu('soLieu', _doc(ng, '5_SOLIEU'), d, false); },
    lichSuSoLieu: function (ng, d) { return _soLieu('lichSuSoLieu', _doc(ng, '5X_LICHSU'), d, true); },

    nhiemVu: function (ng, d) {
      var ds = _doc(ng, 'DM_NhiemVu'), kq = _kq('nhiemVu', ds), nhieuCT = 0, lechTT = [], vbKH = {}, email = {};
      _doc(ng, 'DM_KeHoach').forEach(function (r) { var v = vanBan(_chu(r.SoKyHieu) || r.MaKH, d.DM_VanBan, _ngay(r.NgayBanHanh)); if (v) vbKH[_chu(r.MaKH)] = v.maVanBan; });
      _conDung(d.DM_NguoiDung).forEach(function (u) { if (_chu(u.email)) email[_chu(u.email).toLowerCase()] = u; });
      _boTrung(kq, ds, 'Ma').forEach(function (r) {
        var ma = _chu(r.Ma), loi = [], lv = linhVuc(r.LinhVuc, d.DM_LinhVuc), ct = _dsDonVi(r.DonViChuTri, d.DM_DonVi), ph = _dsDonVi(r.DonViPhoiHop, d.DM_DonVi), han = _ngay(r.ThoiHan), tt = trangThai(r.TrangThai, d.DM_TrangThai, 'Nhiệm vụ'), kh = _chu(r.MaKH), pt = _so(r.PhanTram), ky = _chu(r.KyBaoCao) ? kyBaoCao(r.KyBaoCao, d.DM_KyBaoCao) : '';
        if (!lv) loi.push('không nhận ra lĩnh vực "' + _chu(r.LinhVuc) + '"');
        if (han === null) loi.push('thời hạn "' + _chu(r.ThoiHan) + '" không phải ngày');
        if (_chu(r.DonViChuTri) && !ct.ma.length) loi.push('không nhận ra đơn vị chủ trì "' + _motDong(r.DonViChuTri) + '"');
        if (tt === null) loi.push('không nhận ra trạng thái "' + _chu(r.TrangThai) + '"');
        if (loi.length) return void kq.loi.push({ ma: ma, lyDo: loi.join('; ') });
        if (ky === null) { kq.canhBao.push(ma + ': kỳ báo cáo "' + _chu(r.KyBaoCao) + '" chưa có trong danh mục, để trống'); ky = ''; }
        if (kh && !_tim(d.DM_ChuongTrinh, 'maChuongTrinh', kh)) kq.canhBao.push(ma + ': kế hoạch ' + kh + ' chưa có trong danh mục, để trống');
        if (ct.ma.length > 1) nhieuCT++;
        var nd = _chu(r.NoiDung), ten = _motDong(nd), goc = _motDong(r.ThoiHanGoc), xong = tt === 'HOAN_THANH', cu = email[_chu(r.EmailPhuTrach).toLowerCase()], gan = cu || NhiemVuThuan.ganNguoiPhuTrach(lv, d.DM_NguoiDung), la = ct.la.concat(ph.la);
        if (/^\d{4}-\d{2}-\d{2}T/.test(goc)) goc = _ngay(goc).split('-').reverse().join('/');
        var ghi = [ten.length > DAI_TEN ? nd : '', ct.ma.length > 1 ? 'Đồng chủ trì theo HTTD 2.0: ' + _motDong(r.DonViChuTri) : '', la.length ? 'Đơn vị ngoài danh mục (HTTD 2.0): ' + la.join('; ') : '', _chu(r.VBChiDaoGoc) ? 'Căn cứ, ghi chú từ HTTD 2.0: ' + _chu(r.VBChiDaoGoc) : ''].filter(Boolean).join('\n');
        var b = { maNhiemVu: ma, tenNhiemVu: ten.length > DAI_TEN ? _catTen(ten) : ten, linhVucThucHien: lv, chuongTrinhLienQuan: _tim(d.DM_ChuongTrinh, 'maChuongTrinh', kh) ? kh : '', coQuanChuTri: ct.ma[0] || '', coQuanPhoiHop: ct.ma.slice(1).concat(ph.ma).filter(function (x, i, ds2) { return x !== ct.ma[0] && ds2.indexOf(x) === i; }),
          sanPhamDauRa: _motDong(r.SanPham), thoiHanThucHien: han, vanBanGiaoNhiemVu: vbKH[kh] || '', mucDoUuTien: 'Thường', tinhTrangApDung: 'Đang áp dụng', nguon: 'KE_HOACH', noiDung: ghi, chiTieuGiao: _motDong(r.ChiTieuGiao), kyBaoCao: ky, maLienKet: _chu(r.MaLienKet), maIndex: _chu(r.MaIndex),
          maCDS: _motDong(r.MaCDS).split(/[;,]/).map(_chu).filter(function (x) { return x && _tim(d.DM_ChiTieu, 'maChiTieu', x); }), maCDS_HoTro: _motDong(r.MaCDS_HoTro), thoiHanGoc: goc, ngungTheoDoi: _co(r.NgungTheoDoi), chuyenVien: gan ? gan.maNguoiDung : '', emailPhuTrach: gan ? gan.email || '' : '',
          trangThai: tt || 'CHUA_TRIEN_KHAI', phanTram: xong ? 100 : pt || 0, ketQua: _chu(r.KetQua), vuongMac: _chu(r.VuongMac), nhapTu: 'chuyen_doi', trangThaiXacNhan: 'da_xac_nhan', hoanThanhLuc: xong ? _luc(r.CapNhatCuoi) : '', chuKyHan: _chuKyHan(goc) };
        if (!xong && /^hoàn thành/i.test(b.ketQua.normalize('NFC'))) lechTT.push(ma);
        var co = _tim(d.NhiemVu, 'maNhiemVu', ma);
        if (co) _coRoi(kq, ma, co, b, ['tenNhiemVu', 'linhVucThucHien', 'coQuanChuTri', 'coQuanPhoiHop', 'thoiHanThucHien', 'trangThai', 'phanTram']); else kq.them.push(b);
      });
      if (lechTT.length) kq.canhBao.push(lechTT.length + ' nhiệm vụ có Kết quả ghi "Hoàn thành" nhưng trạng thái chưa phải Hoàn thành, chuyển đúng như bản cũ; mở từng việc để kết thúc nếu đã xong: ' + lechTT.join(', '));
      if (nhieuCT) kq.canhBao.push(nhieuCT + ' nhiệm vụ ghi nhiều đơn vị chủ trì: đơn vị đầu tiên làm chủ trì, các đơn vị còn lại thành phối hợp (ghi rõ "Đồng chủ trì" ở Nội dung)');
      return kq;
    },

    baoCao: function (ng, d) { return _baoCao('baoCao', _doc(ng, 'BC_NHIEMVU'), d, false); },
    lichSuBaoCao: function (ng, d) { return _baoCao('lichSuBaoCao', _doc(ng, 'BC_NHIEMVU_LICHSU'), d, true); },

    nhatKy: function (ng, d) {
      var ds = [], co = {};
      _doc(ng, 'CapNhat_TienDo').forEach(function (r) { ds.push(_nk('A', r, r.ThoiGian, r.Email || r.HoTenNguoiCapNhat, r.VaiTro, 'CapNhatTienDo', _chu(r.Loai) + ':' + _chu(r.Ma), '', JSON.stringify({ donVi: _chu(r.DonViBaoCao), kyBaoCao: _chu(r.KyBaoCao), trangThai: _chu(r.TrangThai), phanTram: _chu(r.PhanTram), ketQua: _chu(r.KetQua), vuongMac: _chu(r.VuongMac), trangThaiDuyet: _chu(r.TrangThaiDuyet) }), r.GhiChu)); });
      _doc(ng, 'NhatKy_HeThong').forEach(function (r) { ds.push(_nk('B', r, r.ThoiGian, r.Email, r.VaiTro, r.HanhDong, r.DoiTuong, r.TruocKhiSua, r.SauKhiSua, '')); });
      _doc(ng, '4_NHATKY').forEach(function (r) { ds.push(_nk('C', r, r['Thời điểm'], r['Người thực hiện'], '', r['Loại thay đổi'], _chu(r.Sheet) + ':' + _chu(r['Mã chỉ tiêu']), r['Giá trị cũ'], r['Giá trị mới'], [_chu(r['Ô']) ? 'ô ' + _chu(r['Ô']) : '', _chu(r['Căn cứ'])].filter(Boolean).join(', '))); });
      var kq = _kq('nhatKy', ds); (d.NhatKy || []).forEach(function (n) { co[n.maNhatKy] = 1; });
      ds.forEach(function (n) { if (co[n.maNhatKy]) kq.daCo++; else kq.them.push(n); });
      return kq;
    },

    // Chỉ ba khóa quy tắc. Email quản trị, kỳ hiện tại, tên cơ quan của HTTD 3.0 giữ nguyên.
    cauHinh: function (ng, d) {
      var KHOA = { SoNgayNhacHan: 'soNgayNhacHan', ChiTinhSoLieuDaDuyet: 'chiTinhSoLieuDaDuyet', NoiNhanBaoCao: 'noiNhanBaoCao' }, ds = _doc(ng, 'CauHinh').filter(function (r) { return KHOA[_chu(r['Khóa'])]; }), kq = _kq('cauHinh', ds);
      ds.forEach(function (r) { var k = KHOA[_chu(r['Khóa'])], v = _chu(r['Giá trị']), co = _tim(d.CauHinh, 'khoa', k); kq.daCo++; if (!co || !v || _chu(co.giaTri) === v) return; if ((d.__daChuyen || {}).cauHinh) kq.khac.push(k); else kq.sua.push({ ma: k, thayDoi: { giaTri: v } }); });   // chuyển rồi thì giữ giá trị sửa trong HTTD 3.0
      return kq;
    }
  };

  function _loaiVB(so) { var s = _khongDau(so).toUpperCase(); return /(^|\W)QD(\W|$)/.test(s) ? 'Quyết định' : /ND-CP/.test(s) ? 'Nghị định' : /(^|\W)KH(\W|$)/.test(s) ? 'Kế hoạch' : /QH\d*/.test(s) ? 'Luật' : /(^|\W)CT(\W|$)/.test(s) ? 'Chỉ thị' : /(^|\W)TB(\W|$)/.test(s) ? 'Thông báo' : /(^|\W)HD(\W|$)/.test(s) ? 'Hướng dẫn' : 'Khác'; }
  function _donViDo(t, ds) { if (!t) return null; if (t === '%') return _tim(ds, 'maDonViDo', 'PT'); var k = _chuan(t); return (ds || []).filter(function (x) { return _chuan(x.tenDonViDo) === k || _chuan(x.kyHieu) === k; })[0] || null; }
  // Cắt tên dài ở cuối câu hoặc cuối từ; toàn văn giữ ở Nội dung.
  function _catTen(s) { var c = s.slice(0, DAI_TEN - 1), i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('; ')); return i > 80 ? c.slice(0, i) : c.slice(0, c.lastIndexOf(' ')) + '…'; }

  // Hai dòng nguồn cùng khóa: giống nhau thì bỏ qua, khác thì báo lỗi (chỉ dòng đầu được chuyển). true = đã xử lý.
  function _lapNguon(kq, ma, trongNguon, khoa, b, cot, moTa) {
    var t = trongNguon[khoa]; if (!t) { trongNguon[khoa] = { ma: ma, b: Object.assign({}, b) }; return false; }
    if (cot.every(function (c) { return String(t.b[c]) === String(b[c]); })) kq.boQua.push({ ma: ma, lyDo: 'Lặp lại ' + t.ma }); else kq.loi.push({ ma: ma, lyDo: 'Trùng ' + moTa + ' với ' + t.ma + ': chỉ chuyển dòng đầu, xem lại ở HTTD 2.0' });
    return true;
  }

  function _soLieu(buoc, ds, d, lichSu) {
    var kq = _kq(buoc, ds), bang = lichSu ? d.SoLieuChiTieu_LichSu : d.SoLieuChiTieu, maCo = {}, khoaCo = {}, trongNguon = {}, hienHanh = {};
    var khoaGoc = function (s) { return [s.maChiTieu, s.maDauMoi, s.kyBaoCao].join('|'); };
    var khoa = function (s) { return khoaGoc(s) + (lichSu ? '|' + [s.thoiDiemBiThayThe, s.thoiDiemGhiNhan, s.tuSo, s.mauSo, s.giaTri].join('|') : ''); };
    if (lichSu) _conDung(d.SoLieuChiTieu).forEach(function (s) { hienHanh[khoaGoc(s)] = s.maBanGhi; });
    (bang || []).forEach(function (s) { maCo[s.maBanGhi] = 1; if (s.tinhTrang !== 'Xóa mềm') khoaCo[khoa(s)] = s; });
    ds.forEach(function (r) {
      var ct = _chu(r['Mã chỉ tiêu']), ma = _chu(r['Mã bản ghi']) || 'dòng ' + r.__dong, dm = _chu(r['Mã đầu mối']), dv = _tim(d.DM_DonVi, 'maDonVi', dm), ky = kyBaoCao(r['Kỳ báo cáo'], d.DM_KyBaoCao), tu = _so(r['Tử số']), mau = _so(r['Mẫu số']), gt = _so(r['Giá trị']), loi = [];
      if (/dòng ví dụ/i.test(_chu(r['Ghi chú']).normalize('NFC'))) return void kq.boQua.push({ ma: ma, lyDo: 'Dòng ví dụ của HTTD 2.0' });
      if (!_tim(d.DM_ChiTieu, 'maChiTieu', ct)) loi.push('chỉ tiêu ' + ct + ' chưa có trong danh mục');
      if (dm === 'XA' && !dv) { dm = SoLieuThuan.DAU_MOI_XA; dv = _tim(d.DM_DonVi, 'maDonVi', dm); }
      if (!dv) loi.push('không nhận ra đầu mối "' + dm + '"');
      if (!ky) loi.push('kỳ "' + _chu(r['Kỳ báo cáo']) + '" chưa có trong danh mục Kỳ báo cáo');
      if (tu === null || mau === null || gt === null) loi.push('tử số, mẫu số hoặc giá trị không phải số');
      if (loi.length) return void kq.loi.push({ ma: ma, lyDo: loi.join('; ') });
      var cach = _chu(r['Cách nhập']), b = { maBanGhi: ma, maChiTieu: ct, maDauMoi: dm, tenDauMoi: dv.tenVietTat, nhom: dv.nhom, kyBaoCao: ky, ngayChotSoLieu: _ngay(r['Ngày chốt số liệu']) || '', tuSo: tu, mauSo: mau, giaTri: gt, donViTinh: _gach(r['Đơn vị tính']), nguonSoLieu: _motDong(r['Nguồn số liệu']),
        nguoiNhap: _chu(r['Người nhập']), ghiChu: _motDong(r['Ghi chú']), cachNhap: ['Web app', 'Thủ công', 'Biểu mẫu', 'Excel'].indexOf(cach) >= 0 ? cach : 'Thủ công', thoiDiemGhiNhan: _luc(r['Thời điểm ghi nhận']) };
      if (lichSu) { b.thoiDiemBiThayThe = _luc(r['Thời điểm bị thay thế']); b.biThayTheBoi = hienHanh[khoaGoc(b)] || ''; b.nguoiThayThe = _chu(r['Người thay thế']); b.lyDo = _motDong(r['Lý do']); }
      if (_lapNguon(kq, ma, trongNguon, khoa(b), b, ['tuSo', 'mauSo', 'giaTri'], 'số liệu ' + ct + ', ' + dm + ', ' + ky + ' khác số')) return;
      var co = khoaCo[khoa(b)];
      if (co) return void _coRoi(kq, ma, co, b, ['tuSo', 'mauSo', 'giaTri']);
      if (maCo[b.maBanGhi] || !/^SL-\d{6,}$/.test(b.maBanGhi)) delete b.maBanGhi; else maCo[b.maBanGhi] = 1;   // mã đã dùng trong HTTD 3.0 → cấp mã mới
      khoaCo[khoa(b)] = b; kq.them.push(b);
    });
    return kq;
  }

  function _baoCao(buoc, ds, d, lichSu) {
    var kq = _kq(buoc, ds), bang = lichSu ? d.BaoCaoNhiemVu_LichSu : d.BaoCaoNhiemVu, maCo = {}, khoaCo = {}, trongNguon = {}, hienHanh = {};
    var khoaGoc = function (s) { return [s.ma, s.donVi, s.kyBaoCao].join('|'); };
    var khoa = function (s) { return khoaGoc(s) + (lichSu ? '|' + [s.thoiDiemThayThe, s.thoiDiem, s.trangThai, s.phanTram, _motDong(s.ketQua)].join('|') : ''); };
    if (lichSu) _conDung(d.BaoCaoNhiemVu).forEach(function (s) { hienHanh[khoaGoc(s)] = s.maBanGhi; });
    (bang || []).forEach(function (s) { maCo[s.maBanGhi] = 1; if (s.tinhTrang !== 'Xóa mềm') khoaCo[khoa(s)] = s; });
    ds.forEach(function (r) {
      var ma = _chu(r.MaBanGhi), nv = _chu(r.Ma), n = _tim(d.NhiemVu, 'maNhiemVu', nv), dv = donVi(r.DonVi, d.DM_DonVi), ky = kyBaoCao(r.KyBaoCao, d.DM_KyBaoCao), tt = trangThai(r.TrangThai, d.DM_TrangThai, 'Nhiệm vụ'), du = trangThai(r.TrangThaiDuyet, d.DM_TrangThai, 'Duyệt'), pt = _so(r.PhanTram), loi = [];
      if (_chu(r.Loai) && _chu(r.Loai).toUpperCase() !== 'NV') return void kq.boQua.push({ ma: ma, lyDo: 'Báo cáo của mục "' + _chu(r.Loai) + '" (' + nv + '), không phải nhiệm vụ' });
      if (!n) loi.push('nhiệm vụ ' + nv + ' chưa được chuyển'); if (!dv) loi.push('không nhận ra đơn vị "' + _chu(r.DonVi) + '"'); if (!ky) loi.push('kỳ "' + _chu(r.KyBaoCao) + '" chưa có trong danh mục'); if (tt === null) loi.push('không nhận ra trạng thái "' + _chu(r.TrangThai) + '"');
      if (loi.length) return void kq.loi.push({ ma: ma, lyDo: loi.join('; ') });
      var b = { maBanGhi: ma, donVi: dv, loai: 'Nhiệm vụ', ma: nv, vaiTroDonVi: n.coQuanChuTri === dv ? 'Chủ trì' : 'Phối hợp', kyBaoCao: ky, ngayBaoCao: _ngay(r.NgayBaoCao) || '', trangThai: tt || '', phanTram: pt || 0, ketQua: _chu(r.KetQua), vuongMac: _chu(r.VuongMac), sanPham: _motDong(r.SanPham), nguoiGui: _chu(r.NguoiGui),
        thoiDiem: _luc(r.ThoiDiem), trangThaiDuyet: du || 'CHO_DUYET', nguoiDuyet: _chu(r.NguoiDuyet), thoiDiemDuyet: _luc(r.ThoiDiemDuyet), ghiChuDuyet: _motDong(r.GhiChuDuyet) };
      if (lichSu) { b.thoiDiemThayThe = _luc(r.ThoiDiemThayThe); b.nguoiThayThe = _chu(r.NguoiThayThe); b.maBanGhiMoi = hienHanh[khoaGoc(b)] || ''; b.lyDo = _motDong(r.LyDo); }
      if (_lapNguon(kq, ma, trongNguon, khoa(b), b, ['trangThai', 'phanTram', 'ketQua', 'vuongMac'], 'báo cáo ' + nv + ', ' + dv + ', ' + ky + ' khác nội dung')) return;
      var co = khoaCo[khoa(b)];
      if (co) return void _coRoi(kq, ma, co, b, ['trangThai', 'phanTram', 'ketQua']);
      if (maCo[ma] || !/^BC-\d{6,}$/.test(ma)) delete b.maBanGhi; else maCo[ma] = 1;
      khoaCo[khoa(b)] = b; kq.them.push(b);
    });
    return kq;
  }

  var HANH_DONG = { dangnhap: 'DANG_NHAP', dangxuat: 'DANG_XUAT', datpin: 'DAT_LAI_MAT_KHAU', nhapexcelthemmoi: 'THEM', nhapexcelcapnhat: 'SUA', capnhattiendo: 'SUA', guibaocaonhiemvu: 'SUA' };
  var SHEET_BANG = { '3_NGUON_QUYDINH': 'ChiTieu_TrongBo', '1_DM_VANBAN': 'DM_VanBan', '2_DM_CHITIEU': 'DM_ChiTieu', '2B_PHANCONG': 'ChiTieu_PhanCong', '5_SOLIEU': 'SoLieuChiTieu', '1B_DM_DAUMOI': 'DM_DonVi', DM_NhiemVu: 'NhiemVu', NV: 'NhiemVu', DM_KeHoach: 'DM_ChuongTrinh', KH: 'DM_ChuongTrinh', BC_NHIEMVU: 'BaoCaoNhiemVu', PhanQuyen: 'DM_NguoiDung' };
  function _nk(nguon, r, luc, nguoi, vai, hanhDong, doiTuong, truoc, sau, ghiChu) {
    var hd = _chu(hanhDong), k = _khongDau(hd).toLowerCase().replace(/[^a-z]/g, ''), dt = _chu(doiTuong), m = /^([^:]+):(.*)$/.exec(dt), so = ('00000' + r.__dong).slice(-6);
    // Dòng về tài khoản, mật khẩu, PIN hoặc chứa chuỗi băm: chỉ giữ ai làm gì lúc nào, không chép giá trị sang.
    if (/pin|matkhau|taikhoan/.test(k) || /TAIKHOAN|PhanQuyen|NguoiDung/i.test(m ? m[1] : '') || [truoc, sau, ghiChu].some(function (x) { return /[0-9a-f]{64}/i.test(_chu(x)); })) { truoc = ''; sau = '(dữ liệu tài khoản, không chuyển)'; ghiChu = ''; }
    return { maNhatKy: 'NK-HTTD2-' + nguon + '-' + so, thoiGian: _luc(luc), maNguoiDung: '', email: _chu(nguoi), vaiTro: JSON.stringify(_chu(vai) ? [_chu(vai)] : []), hanhDong: HANH_DONG[k] || (/^(sua|danhdau)/.test(k) ? 'SUA' : /^them/.test(k) ? 'THEM' : 'KHAC'), bang: (m && SHEET_BANG[m[1].trim()]) || '', ma: m ? m[2].trim() : dt,
      truocKhiSua: _json(truoc), sauKhiSua: _json(sau), canCu: ['HTTD 2.0: ' + hd, m && !SHEET_BANG[m[1].trim()] ? m[1].trim() : '', _motDong(ghiChu)].filter(Boolean).join(' · ') };
  }
  // Cột nhật ký là JSON: giữ JSON cũ, chữ thường gói thành {giaTri}.
  function _json(v) { var s = _chu(v); if (!s) return ''; try { var o = JSON.parse(s); if (o && typeof o === 'object') return s; } catch (e) { /* chữ thường */ } return JSON.stringify({ giaTri: s.length > 20000 ? s.slice(0, 20000) + '… (cắt bớt)' : s }); }

  function keHoach(maBuoc, ng, d) {
    if (!LAP[maBuoc]) throw _loi('Không có bước chuyển "' + maBuoc + '"');
    var kq = LAP[maBuoc](ng, d), bang = _tim(BUOC, 'ma', maBuoc).bang;
    (NGUON_BUOC[maBuoc] || []).forEach(function (ten) {
      var thieu = [], cot = SHEET[ten].split('|')[0]; docSheet(ng[ten], SHEET[ten], ten, thieu); kq.nguon += thieu.length;
      thieu.forEach(function (n) { (maBuoc === 'nhatKy' ? kq.boQua : kq.loi).push({ ma: 'Sheet ' + ten + ' dòng ' + n, lyDo: 'Có dữ liệu nhưng trống cột "' + cot + '"' }); });
    });
    // Dòng không đúng sơ đồ (quá dài, sai kiểu…) đưa vào danh sách lỗi: để lại thì cả bước sẽ bị từ chối khi ghi.
    if (bang !== 'NhatKy') kq.them = kq.them.filter(function (r, i) {
      var sai = Bang.kiemTra(bang, Object.assign({}, r, _thieuKhoa(bang, r)), {}).loi; if (!sai.length) return true;
      kq.loi.push({ ma: r[SoDo.khoaChinh(bang)] || r.soKyHieu || r.tenDangNhap || r.maChiTieu || 'dòng thêm ' + (i + 1), lyDo: sai.map(function (x) { return x.thongBao; }).join('; ') }); return false;
    });
    return kq;
  }
  function _thieuKhoa(bang, r) { var kc = SoDo.khoaChinh(bang), o = {}; if (!r[kc]) o[kc] = 'TAM'; return o; }

  // Áp kế hoạch vào bản sao dữ liệu trong bộ nhớ (chạy thử): bước sau thấy kết quả bước trước. Mã tự sinh dùng mã tạm.
  function apDung(d, bang, kq) {
    var kc = SoDo.khoaChinh(bang), moi = Object.assign({}, d);
    moi[bang] = (d[bang] || []).map(function (r) { var s = _tim(kq.sua, 'ma', r[kc]); return s ? Object.assign({}, r, s.thayDoi) : r; })
      .concat(kq.them.map(function (r, i) { var o = Object.assign({ tinhTrang: 'Hoạt động' }, r); if (!o[kc]) o[kc] = 'TAM-' + bang + '-' + (i + 1); return o; }));
    return moi;
  }

  return { BUOC: BUOC, SHEET: SHEET, SHEET_BO_CHI_TIEU: SHEET_BO_CHI_TIEU, docSheet: docSheet, keHoach: keHoach, apDung: apDung, donVi: donVi };
})();
