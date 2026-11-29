"""Chuyển văn bản Trung ương (.docx) sang mẫu nhập chuẩn: danh mục chỉ tiêu + năm mục nội dung.

Chạy: python3 -I scripts/chuyen-doi/van_ban_tw.py <maBo> <thư mục văn bản nguồn> <thư mục đích>
  maBo ∈ TT13-BNV, TT45-BKHCN, LUAT-TK. Ghi hai file: <maBo>.xlsx (theo quy tắc nạp giai đoạn 1b)
  và <maBo>-day-du.xlsx (đủ năm mục cho mọi chỉ tiêu).

Năm mục: 1. Khái niệm, phương pháp tính · 2. Phân tổ chủ yếu · 3. Kỳ công bố · 4. Nguồn số liệu ·
5. Cơ quan (đơn vị) chịu trách nhiệm thu thập, tổng hợp — có "- Chủ trì:" thì tách Chủ trì / Phối hợp,
không có thì toàn bộ vào Chủ trì. Nội dung lưu nguyên văn, giữ xuống dòng.
"""
import os
import re
import sys
import unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import docx_doc  # noqa: E402
import mau_chuan  # noqa: E402

CAU_HINH = {
    'TT13-BNV': {
        'danh_muc': 'TT13-2025-BNV.docx', 'ds_tu': r'^PHỤ LỤC 1$', 'ds_den': r'^PHỤ LỤC 2$',
        'noi_dung': ['TT13-2025-BNV.docx'], 'nd_tu': r'^PHỤ LỤC 2$', 'nd_den': None,
        # Quy tắc nạp 1b: chỉ ba chỉ tiêu có phân tổ đến cấp xã được nạp năm mục.
        'nap_noi_dung': {'0101', '0203', '0205'}, 'ghi_chu_nap': '',
    },
    'TT45-BKHCN': {
        'danh_muc': 'TT45-2025-BKHCN.docx', 'ds_tu': r'^I\. DANH MỤC CHỈ TIÊU', 'ds_den': r'^II\. NỘI DUNG CHỈ TIÊU',
        'noi_dung': ['TT45-2025-BKHCN.docx'], 'nd_tu': r'^II\. NỘI DUNG CHỈ TIÊU', 'nd_den': r'^Phụ lục II$',
        'nap_noi_dung': set(), 'ghi_chu_nap': '',
    },
    'LUAT-TK': {
        'danh_muc': 'LUAT-TK-VBHN37.docx', 'ds_tu': r'^DANH MỤC CHỈ TIÊU THỐNG KÊ QUỐC GIA$', 'ds_den': None,
        'noi_dung': ['ND94-2022-phan%d.docx' % i for i in (1, 2, 3, 4)], 'nd_tu': None, 'nd_den': r'^Phụ lục II$',
        # Năm mục nạp cho các chỉ tiêu quốc gia mà TT 148 cấp tỉnh ghi là tương ứng ("Mã QG"): đó là dòng gốc
        # khi ghép theo bảng (quyết định 29/11/2026), chỉ tiêu chuẩn sao năm mục từ dòng gốc.
        'nap_noi_dung': set(), 'nap_theo_bo': 'TT148-TINH', 'ghi_chu_nap': 'Nội dung theo NĐ 94/2022/NĐ-CP',
        'ghi_chu_day_du': 'Nội dung trích Phụ lục NĐ 94/2022/NĐ-CP',
    },
    # Thông tư 148/2026/TT-BTC: hai hệ thống (cấp tỉnh — Phụ lục I, cấp xã — Phụ lục II), mã có chữ đầu T…/X…,
    # danh mục 4 cột (STT ¦ mã ¦ mã tương ứng ¦ tên).
    'TT148-TINH': {
        'danh_muc': 'TT148-2026-BTC.docx', 'ds_tu': r'^I\. DANH MỤC HỆ THỐNG CHỈ TIÊU THỐNG KÊ CẤP TỈNH',
        'ds_den': r'^II\. NỘI DUNG HỆ THỐNG CHỈ TIÊU THỐNG KÊ CẤP TỈNH',
        'noi_dung': ['TT148-2026-BTC.docx'], 'nd_tu': r'^II\. NỘI DUNG HỆ THỐNG CHỈ TIÊU THỐNG KÊ CẤP TỈNH', 'nd_den': r'^Phụ lục II$',
        'tien_to': 'T', 'nhan_tuong_ung': 'Mã QG', 'cap_du_lieu': 'Thành phố',
        # Quy tắc nạp: đủ năm mục cho chỉ tiêu tỉnh được Phụ lục II (cấp xã) ghi là tương ứng.
        'nap_noi_dung': set(), 'nap_theo_bo': 'TT148-XA', 'ghi_chu_nap': 'Nội dung theo TT 148/2026/TT-BTC',
    },
    'TT148-XA': {
        'danh_muc': 'TT148-2026-BTC.docx', 'ds_tu': r'^I\. DANH MỤC HỆ THỐNG CHỈ TIÊU THỐNG KÊ CẤP XÃ',
        'ds_den': r'^II\. NỘI DUNG HỆ THỐNG CHỈ TIÊU THỐNG KÊ CẤP XÃ',
        'noi_dung': ['TT148-2026-BTC.docx'], 'nd_tu': r'^II\. NỘI DUNG HỆ THỐNG CHỈ TIÊU THỐNG KÊ CẤP XÃ', 'nd_den': None,
        'tien_to': 'X', 'nhan_tuong_ung': 'Mã cấp tỉnh', 'cap_du_lieu': 'Xã',
        'nap_tat_ca': True, 'nap_noi_dung': set(), 'ghi_chu_nap': '',
    },
}

NAM_TRUONG = ['khaiNiemPhuongPhapTinh', 'phanToChuYeu', 'kyCongBo', 'nguonSoLieu',
              'coQuanChuTriThuThap', 'coQuanPhoiHopThuThap']
# Nhận mục theo TỪ KHÓA, không theo số: NĐ 94 có chỉ tiêu bỏ mục "Phân tổ" nên các mục sau lùi số
# (0506: "2. Kỳ công bố", "3. Nguồn số liệu", "4. Cơ quan..."); số thứ tự lồng trong mục 1 ("2. Dân số trung bình")
# không trùng từ khóa nên không bị nhận nhầm.
_MUC = [
    (r'Khái niệm', 'khaiNiemPhuongPhapTinh'),
    (r'Phân tổ', 'phanToChuYeu'),
    (r'Kỳ công bố', 'kyCongBo'),
    (r'Nguồn số liệu', 'nguonSoLieu'),
    (r'(?:Cơ quan|Đơn vị) chịu trách nhiệm', 'muc5'),
]
_RE_MUC = re.compile(r'^[1-6]\.\s*([^:]*?)\s*(?::\s*(.*))?$')
# Dòng danh mục: STT ¦ mã ¦ [mã tương ứng ¦] tên. Mã có thể có chữ đầu (T0101, X0101).
# Ô mã tương ứng có thể trống hoặc ghi nhiều mã (TT 148, T1501: "1601, 1602")
_RE_CHI_TIEU_DS = re.compile(r'^(\d*)\s*¦\s*([A-Z]?\d{4})\s*¦\s*(?:((?:[A-Z]?\d{4})(?:\s*[,;]\s*[A-Z]?\d{4})*)?\s*¦\s*)?(.+)$', re.S)
_RE_NHOM_DS = re.compile(r'^(?:¦\s*)?(\d{2})(?:\.|\s*¦)\s*(.+)$')
_RE_TIEU_DE = re.compile(r'^([A-Z]?\d{4})\.\s+(.+)$')
_RE_NHOM = re.compile(r'^(\d{2})\.\s+(.+)$')


def _sach(s):
    # NFC: một số đoạn trong văn bản gốc lưu chữ Việt dạng tổ hợp (NFD) — so khớp từ khóa sẽ trượt nếu không chuẩn hóa.
    return unicodedata.normalize('NFC', s).replace('\xa0', ' ').strip()


def _rut(s):
    """So tên không phân biệt hoa thường, khoảng trắng."""
    return re.sub(r'\s+', ' ', s).strip().lower()


def doc_danh_muc(duong_dan, ds_tu, ds_den):
    """Danh mục: [{stt, ma, maTuongUng, ten, nhomMa, nhomTen}] theo thứ tự văn bản."""
    dong = [_sach(x) for x in docx_doc.doc_dong(duong_dan)]
    ra, nhom, trong = [], ('', ''), False
    for s in dong:
        if not trong:
            trong = bool(re.match(ds_tu, s))
            continue
        if ds_den and re.match(ds_den, s):
            break
        s = re.sub(r'\s*¦\s*$', '', s)   # ô trống thừa ở cuối dòng nhóm ("06. Tài chính công ¦ ")
        m = _RE_CHI_TIEU_DS.match(s)
        if m:
            ra.append({'stt': m.group(1), 'ma': m.group(2), 'maTuongUng': ', '.join(re.split(r'\s*[,;]\s*', m.group(3) or '')),
                       'ten': re.sub(r'\s*\n\s*', ' ', m.group(4)).strip(), 'nhomMa': nhom[0], 'nhomTen': nhom[1]})
            continue
        m = _RE_NHOM_DS.match(s)
        if m and '¦' not in m.group(2):
            nhom = (m.group(1), m.group(2).strip())
    if not ra:
        raise ValueError('Không tìm thấy danh mục chỉ tiêu trong ' + duong_dan)
    return ra


def _tach_muc5(dong):
    """Tách dòng mục 5 thành (chủ trì, phối hợp)."""
    chu_tri, phoi_hop, dang = [], [], None
    for s in dong:
        m = re.match(r'^-?\s*Chủ trì\s*:\s*(.*)$', s)
        if m:
            dang = chu_tri
            if m.group(1):
                chu_tri.append(m.group(1))
            continue
        m = re.match(r'^-?\s*Phối hợp\s*:\s*(.*)$', s)
        if m:
            dang = phoi_hop
            if m.group(1):
                phoi_hop.append(m.group(1))
            continue
        (dang if dang is not None else chu_tri).append(s)
    return '\n'.join(chu_tri), '\n'.join(phoi_hop)


_RE_PHAN = re.compile(r'^([IVX]+)\.\s+(.+)$')                 # "I. Dân số", "II. Mật độ dân số"
_RE_MUC_CON = re.compile(r'^(\d+)\.([1-6])\.\s*([^:]*?)\s*(?::\s*(.*))?$')   # "1.2. Phân tổ chủ yếu: Giới tính."
_RE_SO_DAU = re.compile(r'^(\d+)\.\s+(.+)$')
_KHAI_NIEM_KHONG_SO = re.compile(r'Khái niệm, phương pháp tính:?')


def _truong_cua(tieu_de):
    return next((t for k, t in _MUC if re.match(k, tieu_de)), None)


def _nhan_muc(s):
    """Dòng là tiêu đề mục (số hoặc số.số, có từ khóa) → (trường, nội dung cùng dòng); không phải → None."""
    m = _RE_MUC_CON.match(s)
    if m and _truong_cua(m.group(3)):
        return _truong_cua(m.group(3)), (m.group(4) or '').strip()
    m = _RE_MUC.match(s)
    if m and _truong_cua(m.group(1)):
        return _truong_cua(m.group(1)), (m.group(2) or '').strip()
    return None


def la_tieu_de_muc(s):
    """Dòng tiêu đề (mục, phần I./II., mục 1 không số) — bộ đọc chuyển thành nhãn, không chép nguyên dòng."""
    s = s.strip()
    return bool(_nhan_muc(s) or _RE_PHAN.match(s) or _KHAI_NIEM_KHONG_SO.fullmatch(s))


def _gom_khoi(cac_duong_dan, ma_hop_le, nhom_hop_le, nd_tu, nd_den, tien_to=''):
    """Lượt 1: gom các dòng thô của từng chỉ tiêu → ({ma: [dòng]}, {ma: tên ở phần nội dung})."""
    dong = []
    for p in cac_duong_dan:
        dong.extend(_sach(x) for x in docx_doc.doc_dong(p))
    khoi, ten, hien, trong = {}, {}, None, nd_tu is None
    for s in dong:
        if not trong:
            trong = bool(re.match(nd_tu, s))
            continue
        if nd_den and khoi and re.match(nd_den, s):
            break
        if not s:
            continue
        m = _RE_TIEU_DE.match(s)
        ma = m.group(1) if m else ''
        if m and tien_to and ma not in ma_hop_le and (tien_to + ma) in ma_hop_le:
            ma = tien_to + ma   # tiêu đề thiếu tiền tố trong văn bản (TT 148: "0813." thay cho "T0813.")
        if m and ma in ma_hop_le and ma not in khoi:
            hien = khoi.setdefault(ma, [])
            ten[ma] = m.group(2).strip()
            continue
        m = _RE_NHOM.match(s)
        if m and m.group(1) in nhom_hop_le and _rut(m.group(2)).startswith(nhom_hop_le[m.group(1)][:12]):
            hien = None
            continue
        if hien is not None:
            hien.append(s)
    return khoi, ten


def _mot_phan(dong):
    """Chỉ tiêu một phần: nhận mục theo từ khóa. Dòng trước mục đầu tiên là nội dung mục 1 khi văn bản không có
    tiêu đề mục 1 (NĐ 94: 1505) hoặc ghi tiêu đề mục 1 không số (TT 148: T0109…)."""
    h, muc = {}, None
    co_muc1 = any(_KHAI_NIEM_KHONG_SO.fullmatch(s) or (_nhan_muc(s) or ('',))[0] == 'khaiNiemPhuongPhapTinh' for s in dong)
    for s in dong:
        if muc is None and _KHAI_NIEM_KHONG_SO.fullmatch(s):
            muc = 'khaiNiemPhuongPhapTinh'
            h.setdefault(muc, [])
            continue
        nm = _nhan_muc(s)
        if nm and not _RE_MUC_CON.match(s):
            muc = nm[0]
            h.setdefault(muc, [])
            if nm[1]:
                h[muc].append(nm[1])
            continue
        if muc:
            h[muc].append(s)
        elif not co_muc1:
            h.setdefault('khaiNiemPhuongPhapTinh', []).append(s)
    r = {k: '\n'.join(h.get(k, [])) for k in NAM_TRUONG[:4]}
    r['coQuanChuTriThuThap'], r['coQuanPhoiHopThuThap'] = _tach_muc5(h.get('muc5', []))
    return r


def _nhieu_phan(dong):
    """Chỉ tiêu nhiều phần ("I. …", "II. …", có thể có chỉ tiêu con "1. …" với mục "1.1. …"): mỗi mục ghi kèm nhãn
    phần/chỉ tiêu con để không lẫn; mục 5 tách Chủ trì/Phối hợp theo từng phần."""
    h = {k: [] for k in NAM_TRUONG[:4]}
    khoi5 = []           # [(nhãn, [dòng])]
    phan = con = ''
    muc, dich = None, None
    for i, s in enumerate(dong):
        m = _RE_PHAN.match(s)
        if m:
            phan, con, muc, dich = s, '', None, None
            continue
        sau = next((x for x in dong[i + 1:] if x.strip()), '')
        m = _RE_SO_DAU.match(s)
        if m and not _nhan_muc(s) and re.match(r'^%s\.[1-6]\.' % m.group(1), sau):
            con, muc, dich = s, None, None      # chỉ tiêu con, ví dụ "1. Dân số thời điểm"
            continue
        nm = _nhan_muc(s)
        if nm and con and not _RE_MUC_CON.match(s):
            con = ''        # mục một cấp số sau các chỉ tiêu con là mục của cả phần (X0102: "3. Cơ quan …")
        nhan = ' — '.join(x for x in (phan, con) if x)
        if nm or (muc is None and _KHAI_NIEM_KHONG_SO.fullmatch(s)):
            muc, noi = nm if nm else ('khaiNiemPhuongPhapTinh', '')
            if muc == 'muc5':
                khoi5.append((nhan, [noi] if noi else []))
                dich = khoi5[-1][1]
            else:
                if noi:
                    h[muc].append((nhan + ': ' if nhan else '') + noi)
                    dich = h[muc]
                else:
                    if nhan:
                        h[muc].append(nhan)
                    dich = h[muc]
            continue
        if dich is not None:
            dich.append(s)
        else:   # lời dẫn của phần (trước mục đầu tiên của phần) → mục 1, kèm nhãn
            if nhan and (not h['khaiNiemPhuongPhapTinh'] or h['khaiNiemPhuongPhapTinh'][-1] != nhan) and nhan not in h['khaiNiemPhuongPhapTinh']:
                h['khaiNiemPhuongPhapTinh'].append(nhan)
            h['khaiNiemPhuongPhapTinh'].append(s)
    r = {k: '\n'.join(h[k]) for k in NAM_TRUONG[:4]}
    ct, ph = [], []
    for nhan, d in khoi5:
        a, b = _tach_muc5(d)
        if a:
            ct.append((nhan + ': ' if nhan else '') + a)
        if b:
            ph.append((nhan + ': ' if nhan else '') + b)
    r['coQuanChuTriThuThap'], r['coQuanPhoiHopThuThap'] = '\n'.join(ct), '\n'.join(ph)
    return r


def doc_noi_dung(cac_duong_dan, ma_hop_le, nhom_hop_le, nd_tu, nd_den, tien_to=''):
    """Nội dung năm mục: {ma: {truong: chữ, 'tenTrongNoiDung': ...}}; mỗi mã lấy lần xuất hiện đầu."""
    khoi, ten = _gom_khoi(cac_duong_dan, ma_hop_le, nhom_hop_le, nd_tu, nd_den, tien_to)
    kq = {}
    for ma, dong in khoi.items():
        r = _nhieu_phan(dong) if any(_RE_PHAN.match(x) for x in dong) else _mot_phan(dong)
        r['tenTrongNoiDung'] = ten[ma]
        for k in NAM_TRUONG:
            r[k] = re.sub(r'\s*/\.$', '', r[k]).strip()  # dấu kết thúc văn bản "./." → "."
        kq[ma] = r
    return kq


def doc_khoi_noi_dung(ma_bo, thu_muc_nguon, ds):
    """Các dòng thô phần nội dung của từng chỉ tiêu (để kiểm tra không mất dòng)."""
    ch = CAU_HINH[ma_bo]
    nhom = {}
    for d in ds:
        nhom.setdefault(d['nhomMa'], _rut(d['nhomTen']))
    return _gom_khoi([os.path.join(thu_muc_nguon, p) for p in ch['noi_dung']], {d['ma'] for d in ds}, nhom,
                     ch['nd_tu'], ch['nd_den'], ch.get('tien_to', ''))[0]


def chuyen(ma_bo, thu_muc_nguon):
    """→ (bo, dongs_day_du, dongs_nap) cho một bộ Trung ương."""
    ch = CAU_HINH[ma_bo]
    ds = doc_danh_muc(os.path.join(thu_muc_nguon, ch['danh_muc']), ch['ds_tu'], ch['ds_den'])
    ma_hop_le = {d['ma'] for d in ds}
    if len(ma_hop_le) != len(ds):
        raise ValueError('%s: mã trùng trong danh mục' % ma_bo)
    nhom_hop_le = {}
    for d in ds:
        nhom_hop_le.setdefault(d['nhomMa'], _rut(d['nhomTen']))
    nd = doc_noi_dung([os.path.join(thu_muc_nguon, p) for p in ch['noi_dung']], ma_hop_le, nhom_hop_le,
                      ch['nd_tu'], ch['nd_den'], ch.get('tien_to', ''))
    ma_nap = set(ch['nap_noi_dung'])
    if ch.get('nap_tat_ca'):
        ma_nap = set(ma_hop_le)
    if ch.get('nap_theo_bo'):
        ch2 = CAU_HINH[ch['nap_theo_bo']]
        ma_nap |= {x for d in doc_danh_muc(os.path.join(thu_muc_nguon, ch2['danh_muc']), ch2['ds_tu'], ch2['ds_den'])
                   for x in d['maTuongUng'].split(', ') if x}
    day_du, nap = [], []
    for d in ds:
        n = nd.get(d['ma'], {})
        tuong_ung = ('%s: %s' % (ch['nhan_tuong_ung'], d['maTuongUng'])) if d.get('maTuongUng') and ch.get('nhan_tuong_ung') else ''
        ghi_chu = '\n'.join(x for x in (ch.get('ghi_chu_day_du', ''), tuong_ung) if x)
        if n.get('tenTrongNoiDung') and _rut(n['tenTrongNoiDung']) != _rut(d['ten']):
            ghi_chu = (ghi_chu + '\n' if ghi_chu else '') + 'Tên ở phần nội dung: ' + n['tenTrongNoiDung']
        dong = {
            'maTrongBo': '%s:%s' % (ma_bo, d['ma']), 'maBo': ma_bo, 'maGoc': d['ma'], 'sttTrongBo': d['stt'],
            'nhomMa': d['nhomMa'], 'nhomTen': d['nhomTen'], 'chaTrongBo': '', 'tenNguyenVan': d['ten'],
            'tinhTrangHieuLuc': 'Còn hiệu lực', 'ghiChu': ghi_chu,
        }
        if ch.get('cap_du_lieu'):
            dong['capDuLieu'] = ch['cap_du_lieu']
        for k in NAM_TRUONG:
            dong[k] = n.get(k, '')
        day_du.append(dong)
        rut = dict(dong)
        co_noi_dung = d['ma'] in ma_nap
        if not co_noi_dung:
            for k in NAM_TRUONG:
                rut[k] = ''
        rut['ghiChu'] = '\n'.join(x for x in (tuong_ung, ch.get('ghi_chu_day_du', '') if co_noi_dung else ch['ghi_chu_nap']) if x)
        nap.append(rut)
    bo = mau_chuan.bo_gieo(ma_bo)
    bo['soChiTieu'] = len(ds)
    return bo, day_du, nap


def main(argv):
    if len(argv) != 4 or argv[1] not in CAU_HINH:
        print(__doc__)
        return 2
    bo, day_du, nap = chuyen(argv[1], argv[2])
    mau_chuan.ghi_mau(os.path.join(argv[3], argv[1] + '.xlsx'), bo, nap)
    mau_chuan.ghi_mau(os.path.join(argv[3], argv[1] + '-day-du.xlsx'), bo, day_du)
    thieu = [d['maGoc'] for d in day_du if not d['khaiNiemPhuongPhapTinh']]
    print('%s: %d chỉ tiêu, %d nhóm; thiếu nội dung: %s' % (argv[1], len(day_du), len({d['nhomMa'] for d in day_du}),
                                                          ', '.join(thieu) or 'không'))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
