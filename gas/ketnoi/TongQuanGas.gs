/**
 * TongQuanGas — số liệu cho màn Hôm nay theo vai người đăng nhập (giai đoạn 4): bốn ô số, việc gấp, tình hình nộp báo cáo kỳ, đầu vào đơn vị còn nợ.
 */
var TongQuanGas = (function () {
  function doc(d, phien) {
    var nc = NhacHanGas.nguCanh(), pv = NhiemVuGas.phamVi(phien), vt = phien.vaiTro || [], co = function (v) { return vt.indexOf(v) >= 0; }, ten = {}, vb = {};
    nc.donVi.forEach(function (x) { ten[x.maDonVi] = x.tenVietTat || x.maDonVi; }); nc.vanBan.forEach(function (v) { vb[v.maVanBan] = v.soKyHieu; });
    var nv = nc.nhiemVu.filter(pv.thuoc), viec = NhacHanThuan.viecGanHan(nv, nc), qua = viec.filter(function (x) { return x.con < 0; }).length, den = viec.filter(function (x) { return x.con >= 0 && x.con <= 3; }).length;
    var ky = BaoCaoThuan.kyMacDinh(nc.dsKy, nc.homNay, nc.kyHienTai), phai = 0, choDuyet = 0, trong = {}, thieu = [];
    if (ky) {
      nv.forEach(function (n) { trong[n.maNhiemVu] = 1; if (BaoCaoThuan.thuocKy(n, ky, nc.trangThai)) phai += BaoCaoThuan.donViPhaiBaoCao(n, nc.donVi, nc.chiChuTri).filter(function (p) { return !pv.donVi || pv.donVi.indexOf(p.ma) >= 0; }).length; });
      thieu = NhacHanThuan.chuaBaoCao(nv, nc.baoCao, ky, nc).filter(function (x) { return !pv.donVi || pv.donVi.indexOf(x.maDonVi) >= 0; });
      choDuyet = nc.baoCao.filter(function (b) { return trong[b.ma] && b.trangThaiDuyet === 'CHO_DUYET' && (!pv.donVi || pv.donVi.indexOf(b.donVi) >= 0); }).length;
    }
    var chua = thieu.reduce(function (a, x) { return a + x.so; }, 0), dauVao = [];
    var o = [{ ma: 'QUA_HAN', nhan: 'Quá hạn', so: qua, muc: 'canh-bao', link: '#/nhiem-vu' }, { ma: 'DEN_HAN', nhan: 'Đến hạn trong 3 ngày', so: den, muc: 'chu-y', link: '#/nhiem-vu' }];
    if (pv.donVi) {
      var theo = {}; nv.forEach(function (n) { theo[n.maNhiemVu] = n; }); nc.nhiemVu.forEach(function (n) { if (BaoCaoThuan.coHieuLuc(n)) theo[n.maNhiemVu] = n; });
      dauVao = nc.yeuCau.filter(function (y) { var n = theo[y.maNhiemVu]; return n && pv.donVi.indexOf(y.maDonVi) >= 0 && y.trangThai !== 'DA_NHAN' && !BaoCaoThuan.laKetThuc(n.trangThai, nc.trangThai); })
        .map(function (y) { return { maYeuCau: y.maYeuCau, noiDung: y.noiDung, hanCungCap: y.hanCungCap || '', trangThai: y.trangThai, ghiChu: y.ghiChu || '' }; }).sort(function (a, b) { return (a.hanCungCap || '9') < (b.hanCungCap || '9') ? -1 : 1; });
      o.push({ ma: 'CHUA_BAO_CAO', nhan: 'Báo cáo kỳ chưa gửi', so: chua, muc: 'chu-y', link: '#/bao-cao-ky' }, { ma: 'DAU_VAO', nhan: 'Đầu vào còn nợ', so: dauVao.length, muc: 'chu-y', link: '#/can-nhac' });
    } else if (co('QUANTRI') || co('CHUYENVIEN')) {
      o.push({ ma: 'CHO_XAC_NHAN', nhan: 'Chờ xác nhận', so: nv.filter(function (n) { return n.trangThaiXacNhan === 'cho_xac_nhan'; }).length, muc: 'chu-y', link: '#/nhiem-vu' },
        { ma: 'CAN_NHAC', nhan: 'Cần nhắc', so: NhacHanThuan.nhomCanNhac(nc.yeuCau, nv, nc).reduce(function (a, g) { return a + g.muc.length; }, 0), muc: 'chu-y', link: '#/can-nhac' });
    } else o.push({ ma: 'CHO_DUYET', nhan: 'Báo cáo chờ duyệt', so: choDuyet, muc: 'chu-y', link: '#/duyet' }, { ma: 'DON_VI_THIEU', nhan: 'Đơn vị chưa nộp đủ báo cáo kỳ', so: thieu.length, muc: 'chu-y', link: '#/duyet' });
    return { homNay: nc.homNay, chiDonVi: !!pv.donVi, o: o, dauVao: dauVao.slice(0, 10),
      viec: viec.slice(0, 10).map(function (x) { return { maNhiemVu: x.n.maNhiemVu, tenNhiemVu: x.n.tenNhiemVu, chuTri: ten[x.n.coQuanChuTri] || '', soKyHieu: vb[x.n.vanBanGiaoNhiemVu] || '', han: x.han, con: x.con }; }), soViec: viec.length,
      baoCao: ky ? { maKy: ky.maKy, tenKy: ky.tenKy, hanChot: ky.hanChot || '', phai: phai, da: phai - chua, choDuyet: choDuyet, chuaNop: thieu.map(function (x) { return { maDonVi: x.maDonVi, tenVietTat: x.tenVietTat, so: x.so }; }) } : null };
  }
  return { HANDLERS: { 'tongQuan.doc': doc } };
})();
