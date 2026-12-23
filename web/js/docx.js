// docx.js — tạo file Word (.docx) từ nội dung báo cáo ngay trên trình duyệt, không dùng thư viện ngoài. Thể thức theo Nghị định 30/2020/NĐ-CP:
// A4, lề 20-20-30-20 mm, Times New Roman 14, bảng cỡ 13, số trang giữa lề trên (trang đầu không đánh số).
window.HTTD3 = window.HTTD3 || {};
HTTD3.docx = (function () {
  var RONG = 9071;   // bề rộng vùng chữ, đơn vị 1/20 điểm
  function x(s) { return String(s === undefined || s === null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  // ----- Đoạn, chữ -----
  function chay(chu, o) {
    o = o || {};
    return '<w:r><w:rPr>' + (o.dam ? '<w:b/><w:bCs/>' : '') + (o.nghieng ? '<w:i/><w:iCs/>' : '') + (o.ep ? '<w:spacing w:val="-' + o.ep + '"/>' : '') + '<w:sz w:val="' + (o.co || 28) + '"/><w:szCs w:val="' + (o.co || 28) + '"/>' + (o.to ? '<w:highlight w:val="yellow"/>' : '') + '</w:rPr><w:t xml:space="preserve">' + x(chu) + '</w:t></w:r>';
  }
  // Chỗ [Điền: …] tô nền vàng.
  function chuCoDien(chu, o) { return String(chu).split(/(\[Điền:[^\]]*\])/).filter(Boolean).map(function (p) { return chay(p, Object.assign({}, o, { to: /^\[Điền:/.test(p) })); }).join(''); }
  // o: canh, dong (lùi đầu dòng), sau, giuDuoi, trai, phai, ke (kẻ dưới), dam, nghieng, co
  function doan(chu, o) {
    o = o || {};
    return '<w:p><w:pPr>' + (o.giuDuoi ? '<w:keepNext/>' : '') + (o.ke ? '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="000000"/></w:pBdr>' : '') + '<w:spacing w:before="0" w:after="' + (o.sau === undefined ? 120 : o.sau) + '" w:line="240" w:lineRule="auto"/>' +
      (o.trai || o.phai || o.dong ? '<w:ind' + (o.trai ? ' w:left="' + o.trai + '"' : '') + (o.phai ? ' w:right="' + o.phai + '"' : '') + (o.dong ? ' w:firstLine="' + o.dong + '"' : '') + '/>' : '') + '<w:jc w:val="' + (o.canh || 'both') + '"/>' + '</w:pPr>' + (chu ? chuCoDien(chu, o) : '') + '</w:p>';
  }
  function ke(trai, phai) { return doan('', { ke: true, trai: trai, phai: phai, sau: 120, co: 4 }).replace('w:line="240" w:lineRule="auto"', 'w:line="60" w:lineRule="exact"'); }

  // ----- Bảng không viền cho phần đầu, phần cuối -----
  function bangKhung(rong, hang, lui) {
    return '<w:tbl><w:tblPr><w:tblW w:w="' + rong.reduce(function (a, b) { return a + b; }, 0) + '" w:type="dxa"/>' + (lui ? '<w:tblInd w:w="' + lui + '" w:type="dxa"/>' : '') + '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
      rong.map(function (r) { return '<w:gridCol w:w="' + r + '"/>'; }).join('') + '</w:tblGrid>' + hang.map(function (o) { return '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + o.map(function (nd, i) { return '<w:tc><w:tcPr><w:tcW w:w="' + rong[i] + '" w:type="dxa"/></w:tcPr>' + nd + '</w:tc>'; }).join('') + '</w:tr>'; }).join('') + '</w:tbl>';
  }
  function phanDau(t, ngay) {
    var g = { canh: 'center', sau: 0 }, tren = String(t.coQuanTren || '').replace(/ (XÃ|PHƯỜNG|ĐẶC KHU|THÀNH PHỐ|TỈNH) /, '\n$1 ').split('\n').filter(Boolean);
    // Cơ quan cấp trên in thường nét, cơ quan ban hành in đậm; không có đơn vị soạn thì UBND xã là cơ quan ban hành.
    var trai = t.coQuan ? tren.map(function (c) { return doan(c, Object.assign({ co: 26 }, g)); }).join('') + doan(t.coQuan, Object.assign({ co: 26, dam: true }, g)) : tren.map(function (c) { return doan(c, Object.assign({ co: 26, dam: true }, g)); }).join('');
    var thang = Number(ngay.slice(5, 7));
    return bangKhung([4530, 5388], [
      [trai + ke(1560, 1560), doan('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', Object.assign({ co: 26, dam: true, ep: 6 }, g)) + doan('Độc lập - Tự do - Hạnh phúc', Object.assign({ co: 28, dam: true }, g)) + ke(1000, 1000)],
      [doan('Số:        ' + (t.kyHieu || '/BC-'), Object.assign({ co: 26 }, g)), doan((t.diaDanh ? t.diaDanh + ', ' : '') + 'ngày       tháng ' + (thang < 3 ? '0' : '') + thang + ' năm ' + ngay.slice(0, 4), Object.assign({ co: 28, nghieng: true }, g))]
    ], -567) + doan('', { sau: 120, co: 28 });
  }
  function phanCuoi(t) {
    var nn = String(t.noiNhan || '- Lưu: VT.').split(/\r?\n/).filter(function (d) { return d.trim(); });
    return bangKhung([4530, 4531], [[doan('Nơi nhận:', { canh: 'left', sau: 0, co: 24, dam: true, nghieng: true }) + nn.map(function (d) { return doan(d.trim(), { canh: 'left', sau: 0, co: 22 }); }).join(''),
      doan(t.chucVu || 'THỦ TRƯỞNG', { canh: 'center', sau: 0, dam: true }) + [1, 2, 3, 4].map(function () { return doan('', { sau: 0 }); }).join('') + doan('[Điền: họ và tên người ký]', { canh: 'center', sau: 0, dam: true })]]);
  }

  // ----- Bảng số liệu -----
  function oCuaDong(d) { return d.replace(/^\|\s?/, '').replace(/\s?\|\s*$/, '').split(/\s?\|\s?/); }
  // Bề rộng cột: đủ chứa từ dài nhất (ước theo cỡ 13), phần còn lại chia theo độ dài chữ trung bình.
  function rongChu(t, dam) { var w = 0; for (var i = 0; i < t.length; i++) w += /[A-ZĐÀ-ỸƠƯ]/.test(t.charAt(i)) && t.charAt(i) !== t.charAt(i).toLowerCase() ? 195 : /[.,;:\/|()il]/.test(t.charAt(i)) ? 80 : 132; return w * (dam ? 1.06 : 1); }
  function doRong(hang) {
    var it = hang[0].map(function (_, c) { var m = 0; hang.forEach(function (h, i) { String(h[c] || '').split(/\s+/).forEach(function (t) { m = Math.max(m, Math.min(1900, rongChu(t, !i))); }); }); return Math.ceil(m) + 170; });
    var dai = hang[0].map(function (_, c) { return hang.reduce(function (a, h) { return a + Math.min(160, String(h[c] || '').length); }, 0) / hang.length; }).map(function (v) { return Math.pow(v, 1.5); }), tongIt = it.reduce(function (a, b) { return a + b; }, 0), tongDai = dai.reduce(function (a, b) { return a + b; }, 0) || 1, du = RONG - tongIt;
    var r = it.map(function (v, c) { return Math.floor(du >= 0 ? v + du * dai[c] / tongDai : v * RONG / tongIt); }); r[r.indexOf(Math.max.apply(null, r))] += RONG - r.reduce(function (a, b) { return a + b; }, 0);
    return r;
  }
  function hangCua(dong) { var h = dong.map(oCuaDong), n = h[0].length; return h.map(function (x) { while (x.length < n) x.push(''); return x.slice(0, n); }); }
  function bang(dong, rong) {
    var hang = hangCua(dong), ngan = hang[0].map(function (_, c) { return hang.every(function (h) { return h[c].length <= 12; }); });   // cột chữ ngắn (TT, ngày, mã) canh giữa
    var vien = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (v) { return '<w:' + v + ' w:val="single" w:sz="4" w:space="0" w:color="000000"/>'; }).join('');
    return '<w:tbl><w:tblPr><w:tblW w:w="' + RONG + '" w:type="dxa"/><w:tblBorders>' + vien + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="70" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + rong.map(function (r) { return '<w:gridCol w:w="' + r + '"/>'; }).join('') + '</w:tblGrid>' +
      hang.map(function (h, i) { return '<w:tr><w:trPr><w:cantSplit/>' + (i ? '' : '<w:tblHeader/>') + '</w:trPr>' + h.map(function (o, c) { return '<w:tc><w:tcPr><w:tcW w:w="' + rong[c] + '" w:type="dxa"/>' + (i ? '' : '<w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/>') + '<w:vAlign w:val="center"/></w:tcPr>' +
        doan(o, { co: 26, dam: !i, sau: 0, canh: !i || ngan[c] ? 'center' : 'left' }) + '</w:tc>'; }).join('') + '</w:tr>'; }).join('') + '</w:tbl>' + doan('', { sau: 60, co: 12 });
  }

  // Tách nội dung thành khối: {loai:'muc1'|'muc2'|'gach'|'doan'|'bang', chu | dong[]}. Trang xem trước dùng chung.
  function tachKhoi(noiDung) {
    var ra = [];
    String(noiDung || '').split(/\r?\n/).forEach(function (d) {
      d = d.trim(); if (!d) return;
      if (d.charAt(0) === '|') { var c = ra[ra.length - 1]; if (/^\|[\s|:-]+\|?$/.test(d) && c && c.loai === 'bang') return; if (c && c.loai === 'bang') c.dong.push(d); else ra.push({ loai: 'bang', dong: [d] }); return; }
      ra.push(/^# /.test(d) ? { loai: 'muc1', chu: d.slice(2).trim() } : /^## /.test(d) ? { loai: 'muc2', chu: d.slice(3).trim() } : /^[-+•] /.test(d) ? { loai: 'gach', chu: d.slice(2).trim() } : { loai: 'doan', chu: d });
    });
    return ra;
  }

  // ----- Đóng gói zip (không nén) -----
  var BANG_CRC = null;
  function crc32(b) {
    if (!BANG_CRC) { BANG_CRC = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; BANG_CRC[n] = c >>> 0; } }
    var r = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) r = BANG_CRC[(r ^ b[i]) & 255] ^ (r >>> 8); return (r ^ 0xFFFFFFFF) >>> 0;
  }
  function zip(files) {
    var ma = new TextEncoder(), phan = [], muc = [], vt = 0;
    function so(ds) { var b = [], i; ds.forEach(function (p) { for (i = 0; i < p[1]; i++) b.push((p[0] >>> (8 * i)) & 255); }); return new Uint8Array(b); }
    function them(b) { phan.push(b); vt += b.length; }
    files.forEach(function (f) {
      var ten = ma.encode(f[0]), nd = ma.encode(f[1]), crc = crc32(nd), dau = vt, chung = [[20, 2], [0x0800, 2], [0, 2], [0, 2], [0x5A21, 2], [crc, 4], [nd.length, 4], [nd.length, 4], [ten.length, 2], [0, 2]];
      them(so([[0x04034b50, 4]].concat(chung))); them(ten); them(nd); muc.push([so([[0x02014b50, 4], [20, 2]].concat(chung, [[0, 2], [0, 2], [0, 2], [0, 4], [dau, 4]])), ten]);
    });
    var dauMuc = vt; muc.forEach(function (m) { them(m[0]); them(m[1]); });
    them(so([[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [vt - dauMuc, 4], [dauMuc, 4], [0, 2]]));
    var ra = new Uint8Array(vt), p = 0; phan.forEach(function (b) { ra.set(b, p); p += b.length; }); return ra;
  }

  // o = {tieuDe, noiDung, theThuc, kemTheThuc, ngay 'YYYY-MM-DD'} → Uint8Array của file .docx.
  function tao(o) {
    var W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"', XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', t = o.theThuc || {};
    var khoi = tachKhoi(o.noiDung), cuoi = khoi.length - 1, theoDau = {};
    // Các bảng cùng dòng tiêu đề dùng chung bề rộng cột cho thẳng hàng.
    khoi.forEach(function (k) { if (k.loai === 'bang') theoDau[k.dong[0]] = theoDau[k.dong[0]] ? theoDau[k.dong[0]].concat(hangCua(k.dong).slice(1)) : hangCua(k.dong); });
    var than = (o.kemTheThuc ? phanDau(t, o.ngay) : '') + doan('BÁO CÁO', { canh: 'center', dam: true, sau: 0 }) + doan(o.tieuDe, { canh: 'center', dam: true, sau: 0 }) + ke(3300, 3300) +
      khoi.map(function (k, i) {
        var ket = i === cuoi && o.kemTheThuc && k.loai !== 'bang' && k.loai !== 'muc1' && k.loai !== 'muc2';   // câu kết cùng trang với chữ ký
        if (k.loai === 'bang') return bang(k.dong, doRong(theoDau[k.dong[0]]));
        if (k.loai === 'muc1' || k.loai === 'muc2') return doan(k.chu, { dam: true, dong: 720, giuDuoi: true });
        return doan((k.loai === 'gach' ? '- ' : '') + (ket ? k.chu.replace(/[.\s]+$/, '') + './.' : k.chu), { dong: 720, giuDuoi: ket });
      }).join('') + (o.kemTheThuc ? phanCuoi(t) : '');
    var doc = XML + '<w:document ' + W + '><w:body>' + than + (o.kemTheThuc ? doan('', { sau: 0, co: 4 }) : '') + '<w:sectPr><w:headerReference w:type="default" r:id="rId2"/><w:headerReference w:type="first" r:id="rId3"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1701" w:header="567" w:footer="567" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>';
    var fon = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/>';
    var truongSo = ['begin', '', 'end'].map(function (k) { return '<w:r><w:rPr><w:sz w:val="28"/></w:rPr>' + (k ? '<w:fldChar w:fldCharType="' + k + '"/>' : '<w:instrText xml:space="preserve"> PAGE </w:instrText>') + '</w:r>'; }).join('');
    var LK = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/', GOI = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
    return zip([
      ['[Content_Types].xml', XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="' + GOI + 'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="' + GOI + 'styles+xml"/><Override PartName="/word/header1.xml" ContentType="' + GOI + 'header+xml"/><Override PartName="/word/header2.xml" ContentType="' + GOI + 'header+xml"/></Types>'],
      ['_rels/.rels', XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + LK + 'officeDocument" Target="word/document.xml"/></Relationships>'],
      ['word/_rels/document.xml.rels', XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + LK + 'styles" Target="styles.xml"/><Relationship Id="rId2" Type="' + LK + 'header" Target="header1.xml"/><Relationship Id="rId3" Type="' + LK + 'header" Target="header2.xml"/></Relationships>'],
      ['word/styles.xml', XML + '<w:styles ' + W + '><w:docDefaults><w:rPrDefault><w:rPr>' + fon + '<w:color w:val="000000"/><w:sz w:val="28"/><w:szCs w:val="28"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>'],
      ['word/header1.xml', XML + '<w:hdr ' + W + '><w:p><w:pPr><w:jc w:val="center"/></w:pPr>' + truongSo + '</w:p></w:hdr>'],
      ['word/header2.xml', XML + '<w:hdr ' + W + '><w:p/></w:hdr>'],
      ['word/document.xml', doc]
    ]);
  }
  return { tao: tao, tachKhoi: tachKhoi, oCuaDong: oCuaDong };
})();
