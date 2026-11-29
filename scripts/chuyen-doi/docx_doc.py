"""Đọc nội dung .docx theo đúng thứ tự trong văn bản: đoạn văn và bảng.

Chỉ dùng thư viện chuẩn (zipfile + xml). Chấp nhận file có tên phần dùng dấu "\\"
(một số file văn bản hợp nhất được nén như vậy).
"""
import re
import zipfile
import xml.etree.ElementTree as ET

W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'


def _xml_tai_lieu(duong_dan):
    with zipfile.ZipFile(duong_dan) as z:
        ten = {n.replace('\\', '/'): n for n in z.namelist()}
        return z.read(ten['word/document.xml'])


M = '{http://schemas.openxmlformats.org/officeDocument/2006/math}'
DAU_CONG_THUC = '[công thức – xem văn bản gốc]'   # đối tượng nhúng (OLE, ảnh công thức) không có chữ


def _boc(s):
    """Bọc ngoặc khi biểu thức có nhiều hơn một từ/ký hiệu, để viết một dòng không sai nghĩa."""
    s = s.strip()
    return s if not s or re.fullmatch(r'[\w.,%]+', s) else '(' + s + ')'


def _toan(el):
    """Công thức Word (OMML) → chữ một dòng: a/b, √(x), (x)^(1/n), x^2, chỉ số dưới viết liền (TGTSP0)."""
    tag = el.tag
    if not tag.startswith(M):
        return (el.text or '') if tag == W + 't' else ''.join(_toan(c) for c in el)
    ten = tag[len(M):]

    def r(k):
        x = el.find(M + k)
        return _toan(x) if x is not None else ''

    def val(pr, k, mac_dinh):
        x = el.find(M + pr + '/' + M + k) if el.find(M + pr) is not None else None
        return mac_dinh if x is None else x.get(M + 'val', '')

    if ten == 't':
        return el.text or ''
    if ten.endswith('Pr'):
        return ''
    if ten == 'f':
        return _boc(r('num')) + '/' + _boc(r('den'))
    if ten == 'rad':
        bac = r('deg').strip()
        return _boc(r('e')) + '^(1/' + bac + ')' if bac else '√' + '(' + r('e').strip() + ')'
    if ten == 'sSub':
        return r('e') + r('sub')
    if ten == 'sSup':
        return r('e') + '^' + _boc(r('sup'))
    if ten == 'sSubSup':
        return r('e') + r('sub') + '^' + _boc(r('sup'))
    if ten == 'sPre':
        return r('sub') + r('sup') + r('e')
    if ten == 'd':
        return (val('dPr', 'begChr', '(') + val('dPr', 'sepChr', '|').join(_toan(e) for e in el.findall(M + 'e'))
                + val('dPr', 'endChr', ')'))
    if ten == 'nary':
        duoi, tren = r('sub').strip(), r('sup').strip()
        gioi = '…'.join(x for x in (duoi, tren) if x)
        return val('naryPr', 'chr', '∫') + ('(' + gioi + ')' if gioi else '') + ' ' + r('e').strip()
    if ten == 'eqArr':
        return ' '.join(_toan(e).strip() for e in el.findall(M + 'e'))
    if ten == 'oMathPara':
        return ' '.join(_toan(e) for e in el.findall(M + 'oMath'))
    if ten == 'func':
        return r('fName') + ' ' + r('e')
    if ten == 'm':
        return '[' + '; '.join(', '.join(_toan(e) for e in mr.findall(M + 'e')) for mr in el.findall(M + 'mr')) + ']'
    return ''.join(_toan(c) for c in el)


def _chu_doan(p):
    phan = []

    def di(el):
        tag = el.tag
        if tag == W + 't':
            phan.append(el.text or '')
        elif tag == W + 'tab':
            phan.append('\t')
        elif tag in (W + 'br', W + 'cr'):
            phan.append('\n')
        elif tag in (M + 'oMath', M + 'oMathPara'):
            phan.append(_toan(el))
        elif tag == W + 'object':
            chu = _chu_doan(el)
            phan.append(chu if chu.strip() else DAU_CONG_THUC)
        else:
            for c in el:
                di(c)
    for c in p:
        di(c)
    return ''.join(phan)


def doc_khoi(duong_dan):
    """Trả danh sách khối theo thứ tự: ('p', chữ) hoặc ('tbl', [[ô, ...], ...])."""
    goc = ET.fromstring(_xml_tai_lieu(duong_dan))
    than = goc.find(W + 'body')
    khoi = []
    for el in than:
        if el.tag == W + 'p':
            khoi.append(('p', _chu_doan(el)))
        elif el.tag == W + 'tbl':
            bang = []
            for tr in el.iter(W + 'tr'):
                dong = []
                for tc in tr.findall(W + 'tc'):
                    dong.append('\n'.join(_chu_doan(p) for p in tc.findall('.//' + W + 'p')).strip())
                bang.append(dong)
            khoi.append(('tbl', bang))
        elif el.tag == W + 'sdt':
            for p in el.iter(W + 'p'):
                khoi.append(('p', _chu_doan(p)))
    return khoi


def doc_dong(duong_dan):
    """Phẳng hóa thành danh sách dòng chữ: đoạn văn giữ nguyên, mỗi dòng bảng nối các ô bằng ' ¦ '."""
    ra = []
    for loai, nd in doc_khoi(duong_dan):
        if loai == 'p':
            ra.extend(nd.split('\n'))
        else:
            for dong in nd:
                ra.append(' ¦ '.join(dong))
    return ra
