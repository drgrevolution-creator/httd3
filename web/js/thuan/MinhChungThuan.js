/**
 * MinhChungThuan — quy tắc file minh chứng (giai đoạn 4, lớp thuần): loại file nhận, giới hạn, tên file, cách xem. Chạy cả trên trình duyệt.
 */
var MinhChungThuan = (function () {
  var TOI_DA = 10 * 1024 * 1024;   // 10 MB
  // Không nhận html, svg, script: mở trong trình duyệt có thể chạy mã.
  var DUOI = { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', txt: 'text/plain', csv: 'text/csv', zip: 'application/zip', rar: 'application/vnd.rar' };
  function _duoi(ten) { var m = /\.([A-Za-z0-9]{1,5})$/.exec(String(ten || '').trim()); return m ? m[1].toLowerCase() : ''; }
  function loaiMime(ten) { var d = _duoi(ten); return DUOI.hasOwnProperty(d) ? DUOI[d] : ''; }
  function kiemFile(ten, kichThuoc) {
    if (!_duoi(ten)) return 'Tên file phải có đuôi, ví dụ .pdf, .docx';
    if (!loaiMime(ten)) return 'Hệ thống không nhận file .' + _duoi(ten) + '. Nhận: PDF, Word, Excel, PowerPoint, ảnh, txt, csv, zip, rar';
    if (!(kichThuoc > 0)) return 'File rỗng';
    if (kichThuoc > TOI_DA) return 'File lớn hơn 10 MB. Nén lại, hoặc nhờ quản trị đưa vào thư mục Drive';
    return '';
  }
  function tenSach(ten) { return String(ten || '').normalize('NFC').replace(/[\\\/:*?"<>|\u0000-\u001f]+/g, '-').replace(/\s+/g, ' ').trim().slice(-150); }
  // Cách hiện trên trang: 'pdf', 'anh', hoặc '' (chỉ tải về).
  function cachXem(ten) { var m = loaiMime(ten); return m === 'application/pdf' ? 'pdf' : m.indexOf('image/') === 0 ? 'anh' : ''; }
  return { TOI_DA: TOI_DA, DUOI: DUOI, loaiMime: loaiMime, kiemFile: kiemFile, tenSach: tenSach, cachXem: cachXem };
})();
