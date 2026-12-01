"""File nhiệm vụ (.xlsx) do Claude lập từ văn bản kế hoạch — giai đoạn 2a.

Claude đọc phụ lục nhiệm vụ của kế hoạch (skill trích xuất nhiệm vụ, skill phân công đơn vị), rồi dùng các hàm dưới đây:
  - quy_doi_thoi_han: đổi thời hạn nguyên văn ("Quý II/2026", "Thường xuyên"…) thành (ngày hạn, chu kỳ) theo spec 5.2;
  - bung_don_vi / tach_dong: bung nhóm đơn vị ("UBND các ấp"…) và tách mỗi đơn vị chủ trì thành một dòng (5a, 5b…) theo 5.5;
  - ghi: ghi đúng mẫu (sheet VanBan, NhiemVu, HuongDan; dòng 1 khóa cột, dòng 2 tên cột; mọi ô định dạng chữ "@");
  - kiem_tra: chạy CHÍNH bộ kiểm tra của hệ thống (NhiemVuThuan.keHoachNhap qua node) với danh mục gieo sẵn.

Bước xem trước trên hệ thống (danh mục thật đang chạy) mới là kiểm tra chính thức; kiem_tra ở đây giúp sửa lỗi sớm.
Danh sách cột, tên cột lấy thẳng từ gas/thuan/NhiemVuThuan.gs, danh mục đơn vị từ gas/thuan/DuLieuGieo.gs (một nguồn sự thật).
"""
import calendar
import datetime
import functools
import json
import os
import re
import subprocess
import unicodedata

import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill

GOC = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CHU_KY = ['Tháng', 'Quý', '6 tháng', 'Năm']
LA_MA = {'I': 1, 'II': 2, 'III': 3, 'IV': 4}

_JS_COT = (
    "const T=require('./gas/test/_moiTruong.js').taiThuan();"
    "process.stdout.write(JSON.stringify({COT_VAN_BAN:T.NhiemVuThuan.COT_VAN_BAN,COT_NHIEM_VU:T.NhiemVuThuan.COT_NHIEM_VU,"
    "TEN_COT:T.NhiemVuThuan.TEN_COT,donVi:T.DuLieuGieo.BANG.DM_DonVi}));"
)
# Đọc {vanBan, dong, homNay} từ stdin, chạy keHoachNhap với danh mục gieo; không có người dùng nên mọi dòng sẽ nhắc N5.
_JS_KIEM = (
    "const T=require('./gas/test/_moiTruong.js').taiThuan();let s='';process.stdin.on('data',c=>s+=c);"
    "process.stdin.on('end',()=>{const d=JSON.parse(s),B=T.DuLieuGieo.BANG;"
    "const tc=(b,k)=>{const c=T.SoDo.BANG[b].cot.find(x=>x.khoa===k);return c&&c.tuyChon?c.tuyChon:null;};"
    "const kh=T.NhiemVuThuan.keHoachNhap(d.vanBan,d.dong,{donVi:B.DM_DonVi,linhVuc:B.DM_LinhVuc,nguoiDung:[],"
    "chuongTrinh:B.DM_ChuongTrinh,homNay:d.homNay,dsVanBan:[],dsNhiemVu:[],"
    "tuyChon:{mucDoUuTien:tc('NhiemVu','mucDoUuTien'),capBanHanh:tc('DM_VanBan','capBanHanh'),loaiVanBan:tc('DM_VanBan','loaiVanBan')}});"
    "process.stdout.write(JSON.stringify({loi:kh.loi,nhac:kh.nhac,soThem:kh.them.length}));});"
)

_HUONG_DAN = [
    'Hướng dẫn file nhiệm vụ HTTD 3.0 (do Claude lập từ văn bản)',
    '1. Không sửa, không xóa dòng 1 (mã cột) và dòng 2 (tên cột). Dữ liệu bắt đầu từ dòng 3. Mọi ô là chữ.',
    '2. Sheet VanBan: một dòng cho văn bản giao. Bắt buộc số ký hiệu, ngày ban hành (dd/mm/yyyy), trích yếu.',
    '3. Sheet NhiemVu: mỗi dòng một nhiệm vụ, mỗi dòng MỘT đơn vị chủ trì. Phụ lục ghi nhiều đơn vị đã được tách 5a, 5b…',
    '4. Nhiệm vụ định kỳ ("Thường xuyên", "Hằng quý"…): cột chu kỳ có giá trị, cột thời hạn là ngày kết thúc theo dõi.',
    '5. Cột ghiChuClaude: điểm Claude chưa chắc (đơn vị chưa khớp, nhóm "các cơ quan, đơn vị"…). Hệ thống bỏ qua cột này.',
    '6. Tải file lên màn "Nhập nhiệm vụ từ file", xem trước (kiểm tra chính thức) rồi mới ghi.',
]


@functools.lru_cache(maxsize=1)
def _du_lieu():
    kq = subprocess.run(['node', '-e', _JS_COT], cwd=GOC, capture_output=True, text=True, check=True)
    return json.loads(kq.stdout)


def cot():
    """{COT_VAN_BAN, COT_NHIEM_VU, TEN_COT} đọc từ NhiemVuThuan."""
    d = _du_lieu()
    return {'COT_VAN_BAN': list(d['COT_VAN_BAN']), 'COT_NHIEM_VU': list(d['COT_NHIEM_VU']), 'TEN_COT': dict(d['TEN_COT'])}


def don_vi_gieo():
    """Danh mục đơn vị gieo sẵn (DuLieuGieo.BANG.DM_DonVi)."""
    return [dict(x) for x in _du_lieu()['donVi']]


# ---------- Thời hạn (spec 5.2) ----------
def _iso(y, m, d):
    try:
        return datetime.date(int(y), int(m), int(d)).isoformat()
    except ValueError:
        return ''


def _cuoi_thang(y, m):
    return _iso(y, m, calendar.monthrange(int(y), int(m))[1])


def quy_doi_thoi_han(nguyen_van, ngay_ket_thuc=''):
    """Thời hạn nguyên văn → (thoiHanThucHien 'YYYY-MM-DD' hoặc '', chuKyHan hoặc '').

    Nhiệm vụ định kỳ ("Hằng tháng/quý/năm", "Thường xuyên" → mặc định Quý): ngày = ngày kết thúc kế hoạch (ngay_ket_thuc).
    Không nhận ra → ('', '') để Claude ghi chú cho Mr. Nobody.
    """
    s = unicodedata.normalize('NFC', str(nguyen_van or '')).strip()
    t = s.lower()
    ket = str(ngay_ket_thuc or '').strip()
    for mau, ck in ((r'h[ằà]ng\s+tháng', 'Tháng'), (r'h[ằà]ng\s+quý', 'Quý'), (r'(h[ằà]ng\s+)?6\s+tháng\s+(một|1)\s+lần|h[ằà]ng\s+6\s+tháng', '6 tháng'),
                    (r'h[ằà]ng\s+năm', 'Năm'), (r'thường\s+xuyên', 'Quý')):
        if re.search(mau, t):
            return ket, ck
    m = re.search(r'giai\s+đoạn\s+(\d{4})\s*[-–—]\s*(\d{4})', t) or re.search(r'^(\d{4})\s*[-–—]\s*(\d{4})$', t)
    if m:
        return _iso(m.group(2), 12, 31), ''
    # Ngày đủ: "15/3/2026" hoặc "ngày 15 tháng 3 năm 2026". Có từ hai ngày trở lên thì không đoán (để Claude ghi chú).
    ngay = re.findall(r'(\d{1,2})\s*/\s*(\d{1,2})\s*/\s*(\d{4})', t) + re.findall(r'ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})\s+năm\s+(\d{4})', t)
    if len(ngay) > 1:
        return '', ''
    if ngay:
        d, mo, y = ngay[0]
        return _iso(y, mo, d), ''
    m = re.search(r'tháng\s+(\d{1,2})\s*(?:/|\s+năm\s+)\s*(\d{4})', t)
    if m and 1 <= int(m.group(1)) <= 12:
        return _cuoi_thang(m.group(2), m.group(1)), ''
    m = re.search(r'quý\s+(iv|iii|ii|i|[1-4])\s*(?:/|\s+năm\s+)\s*(\d{4})', t)
    if m:
        q = LA_MA.get(m.group(1).upper()) or int(m.group(1))
        return _cuoi_thang(m.group(2), q * 3), ''
    m = re.search(r'6\s+tháng\s+(đầu|cuối)\s+năm\s+(\d{4})', t)
    if m:
        return (_iso(m.group(2), 6, 30) if m.group(1) == 'đầu' else _iso(m.group(2), 12, 31)), ''
    # Cả năm: chỉ khi cả cụm là "năm Y" (có thể kèm "trong", "cả", "cuối", "hết", "đến hết"), tránh bắt nhầm "năm" giữa câu.
    m = re.fullmatch(r'(?:(?:trong|cả|cuối|hết|đến\s+hết)\s+)?năm\s+(\d{4})', t) or re.fullmatch(r'(\d{4})', t)
    if m:
        return _iso(m.group(1), 12, 31), ''
    return '', ''


# ---------- Đơn vị (spec 5.5) ----------
def _khoa(s):
    """Khóa so khớp: bỏ dấu, đ→d, chữ thường, chỉ giữ chữ và số."""
    s = unicodedata.normalize('NFD', str(s or '')).replace('đ', 'd').replace('Đ', 'D')
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^0-9a-z]', '', s.lower())


_DUOI = ['xaphuochai', 'phuochai', 'xa']
# Tên gọi thường gặp trong văn bản → mã đơn vị (bổ sung cho mã, tên viết tắt, tên đầy đủ, chữ cái đầu).
_BI_DANH = {
    'vanphonghdndvaubnd': 'DV01', 'vanphonghdndubnd': 'DV01', 'vanphongubnd': 'DV01', 'vanphong': 'DV01', 'vp': 'DV01',
    'vanphonghoidongnhandanvauybannhandan': 'DV01',
    'phongvanhoaxahoi': 'DV03', 'phongvhxh': 'DV03', 'phongkinhte': 'DV02',
    'trungtamphucvuhanhchinhcong': 'DV04', 'bophanmotcua': 'DV04',
    'tramyte': 'DV05', 'trungtamcungungdichvucong': 'DV06', 'banquanlyduan': 'DV07',
    'congan': 'DV08', 'banchihuyquansu': 'DV09',
}
_NHOM = [
    (('ubndcacap', 'cacap', 'uybannhandancacap', 'cacapkhupho'), 'AP'),
    (('cactruong', 'cactruonghoc', 'cactruongmamnontieuhocthcs'), 'TH'),
]
_PHONG_CHUYEN_MON = ('cacphongchuyenmon', 'cacphongchuyenmonthuocubnd', 'cacphongchuyenmonubnd')
_KHONG_BUNG = ('cacdonvi', 'caccoquandonvi', 'caccoquan', 'cacdonvilienquan', 'caccoquandonvilienquan', 'cacbanganhdoanthe',
               'cacnganhdoanthe', 'cacdonvicoquan')


def _ung_vien(d):
    ten = str(d.get('tenDayDu') or '')
    c = {_khoa(d.get('maDonVi')), _khoa(d.get('tenVietTat')), _khoa(ten)}
    k = _khoa(ten)
    for duoi in _DUOI:
        if k.endswith(duoi) and len(k) > len(duoi):
            c.add(k[:-len(duoi)])
    chu = [w for w in re.split(r'[\s\-–]+', unicodedata.normalize('NFC', ten)) if w]
    if chu:
        c.add(_khoa(''.join(w[0] for w in chu)))
    c.discard('')
    return c


def _bien_the(chu):
    k = _khoa(chu)
    ra = {k}
    if k.startswith('phong') and len(k) > 5:
        ra.add('p' + k[5:])
    for duoi in _DUOI:
        if k.endswith(duoi) and len(k) > len(duoi):
            ra.add(k[:-len(duoi)])
    ra.discard('')
    return ra


def _mot_don_vi(chu, ds):
    bt = _bien_the(chu)
    hop = [d['maDonVi'] for d in ds if bt & _ung_vien(d)]
    if len(hop) == 1:
        return hop[0]
    for b in bt:
        if b in _BI_DANH and any(d['maDonVi'] == _BI_DANH[b] for d in ds):
            return _BI_DANH[b]
    return None


def bung_don_vi(chu, ds_don_vi):
    """Chữ trong ô đơn vị → (danh sách mã đơn vị theo thứ tự, ghi chú cho Mr. Nobody).

    Nhận mã, tên viết tắt, tên đầy đủ, tên gọi thường gặp; nhóm "UBND các ấp", "Các trường", "Các phòng chuyên môn"
    được bung; "Các cơ quan, đơn vị" không tự bung (ghi chú). Nhiều đơn vị ngăn bằng ";" hoặc ",".
    """
    ma, ghi_chu = [], []
    dang = [d for d in ds_don_vi if d.get('dangHoatDong') is not False]

    def them(m):
        if m not in ma:
            ma.append(m)

    def mot_phan(p):
        k = _khoa(p)
        if not k:
            return True
        for ten_nhom, nhom in _NHOM:
            if k in ten_nhom:
                for d in sorted((x for x in dang if x.get('nhom') == nhom), key=lambda x: x['maDonVi']):
                    them(d['maDonVi'])
                return True
        if k in _PHONG_CHUYEN_MON:
            for m in ('DV01', 'DV02', 'DV03'):
                them(m)
            return True
        if k in _KHONG_BUNG:
            ghi_chu.append('Không tự bung "%s": Mr. Nobody chọn đơn vị cụ thể' % p.strip())
            return True
        m = _mot_don_vi(p, ds_don_vi)
        if m:
            them(m)
            return True
        return False

    for doan in re.split(r'[;\n]+', str(chu or '')):
        if mot_phan(doan):
            continue
        for p in re.split(r',|\s+và\s+', doan):
            if not mot_phan(p):
                ghi_chu.append('Chưa khớp đơn vị: "%s"' % p.strip())
    return ma, '; '.join(ghi_chu)


def hau_to(i):
    """Hậu tố thứ i (0 → a, 25 → z, 26 → aa, 27 → ab…)."""
    s = ''
    i += 1
    while i > 0:
        i, r = divmod(i - 1, 26)
        s = chr(97 + r) + s
    return s


def _ten_hien(ma, ds):
    """Tên ghi vào file: viết tắt nếu không trùng đơn vị khác, ngược lại dùng mã."""
    d = next((x for x in ds if x['maDonVi'] == ma), None)
    if not d or not d.get('tenVietTat'):
        return ma
    k = _khoa(d['tenVietTat'])
    trung = sum(1 for x in ds if k in (_khoa(x.get('tenVietTat')), _khoa(x.get('tenDayDu')), _khoa(x.get('maDonVi'))))
    return d['tenVietTat'] if trung == 1 else ma


def tach_dong(dong, ds_don_vi):
    """Một dòng phụ lục → các dòng file: mỗi đơn vị chủ trì một dòng (STT thêm a, b…), bỏ chủ trì khỏi phối hợp của dòng.

    Chủ trì không nhận ra hoặc "Các cơ quan, đơn vị": giữ nguyên chữ (hệ thống sẽ báo L3) và ghi ghiChuClaude.
    Phối hợp không nhận ra: giữ nguyên chữ (hệ thống báo L4); nhóm không tự bung: bỏ ra, ghi ghiChuClaude.
    """
    goc = dict(dong)
    ma_ct, gc_ct = bung_don_vi(goc.get('coQuanChuTri', ''), ds_don_vi)
    ma_ph, gc_ph = bung_don_vi(goc.get('coQuanPhoiHop', ''), ds_don_vi)
    chua_khop_ph = [p for p in re.findall(r'Chưa khớp đơn vị: "([^"]*)"', gc_ph)]
    ghi_chu = [x for x in [str(goc.get('ghiChuClaude') or '').strip(), ('Chủ trì: ' + gc_ct) if gc_ct else '',
                           ('Phối hợp: ' + gc_ph) if gc_ph else ''] if x]
    if not ma_ct:
        r = dict(goc)
        r['coQuanPhoiHop'] = ', '.join([_ten_hien(m, ds_don_vi) for m in ma_ph] + chua_khop_ph)
        r['ghiChuClaude'] = ' | '.join(ghi_chu) or 'Thiếu đơn vị chủ trì'
        return [r]
    ra = []
    for i, m in enumerate(ma_ct):
        r = dict(goc)
        if len(ma_ct) > 1:
            r['sttTrongVanBan'] = str(goc.get('sttTrongVanBan', '')).strip() + hau_to(i)
        r['coQuanChuTri'] = _ten_hien(m, ds_don_vi)
        r['coQuanPhoiHop'] = ', '.join([_ten_hien(x, ds_don_vi) for x in ma_ph if x != m] + chua_khop_ph)
        if ghi_chu:
            r['ghiChuClaude'] = ' | '.join(ghi_chu)
        ra.append(r)
    return ra


# ---------- Ghi file, kiểm tra ----------
def _chu(v):
    if v is None:
        return ''
    if isinstance(v, (list, tuple)):
        return ', '.join(str(x) for x in v)
    return str(v)


def _ghi_sheet(ws, khoa, ten, dongs):
    to_dau = PatternFill('solid', fgColor='DDE7F7')
    for j, k in enumerate(khoa, 1):
        c1 = ws.cell(1, j, k)
        c1.number_format = '@'
        c1.font = Font(color='6B7280', size=9)
        c2 = ws.cell(2, j, ten.get(k, k))
        c2.number_format = '@'
        c2.font = Font(bold=True)
        c2.fill = to_dau
        c2.alignment = Alignment(wrap_text=True, vertical='top')
        ws.column_dimensions[openpyxl.utils.get_column_letter(j)].width = 48 if k in ('tenNhiemVu', 'trichYeu', 'noiDung', 'ghiChuClaude') else 18
    for i, d in enumerate(dongs, 3):
        for j, k in enumerate(khoa, 1):
            c = ws.cell(i, j, _chu(d.get(k, '')))
            c.number_format = '@'
            c.alignment = Alignment(wrap_text=True, vertical='top')
    ws.freeze_panes = 'C3' if 'tenNhiemVu' in khoa else 'A3'


def ghi(duong_dan, van_ban, dongs):
    """Ghi file nhiệm vụ đúng mẫu. Báo ValueError nếu có cột lạ."""
    c = cot()
    for d in [van_ban] + list(dongs):
        la = [k for k in d if k not in c['COT_VAN_BAN'] and k not in c['COT_NHIEM_VU']]
        if la:
            raise ValueError('Cột không có trong mẫu: ' + ', '.join(la))
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = 'VanBan'
    _ghi_sheet(ws, c['COT_VAN_BAN'], c['TEN_COT'], [van_ban])
    _ghi_sheet(wb.create_sheet('NhiemVu'), c['COT_NHIEM_VU'], c['TEN_COT'], dongs)
    hd = wb.create_sheet('HuongDan')
    for i, s in enumerate(_HUONG_DAN, 1):
        hd.cell(i, 1, s).font = Font(bold=(i == 1))
    hd.column_dimensions['A'].width = 120
    os.makedirs(os.path.dirname(os.path.abspath(duong_dan)), exist_ok=True)
    wb.save(duong_dan)


def _hom_nay():
    return (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=7)).date().isoformat()


def kiem_tra(van_ban, dongs, hom_nay=None):
    """Chạy NhiemVuThuan.keHoachNhap (cùng quy tắc với hệ thống) với danh mục gieo → {loi, nhac, soThem}.

    Mỗi lỗi/nhắc có 'dong' (1 = dòng dữ liệu đầu, 0 = sheet VanBan) và 'dongExcel' (dòng trong file, từ 3).
    Không có danh sách người dùng nên nhắc N5 (chưa gán người phụ trách) là bình thường ở bước này.
    """
    vao = json.dumps({'vanBan': {k: _chu(v) for k, v in van_ban.items()},
                      'dong': [{k: _chu(v) for k, v in d.items()} for d in dongs], 'homNay': hom_nay or _hom_nay()}, ensure_ascii=False)
    kq = subprocess.run(['node', '-e', _JS_KIEM], cwd=GOC, input=vao, capture_output=True, text=True, check=True)
    ra = json.loads(kq.stdout)
    for x in ra['loi'] + ra['nhac']:
        x['dongExcel'] = x['dong'] + 2 if x.get('dong') else 0
    return ra


# ---------- Bộ file nghiệm thu giai đoạn 2a (dữ liệu tự tạo, công khai) ----------
_VB_THU = {'soKyHieu': '01/KH-THU', 'ngayBanHanh': '01/12/2026', 'capBanHanh': 'Xã', 'coQuanBanHanh': 'UBND xã (dữ liệu thử)',
           'trichYeu': '[Thử] Kế hoạch dùng để nghiệm thu giai đoạn 2a', 'loaiVanBan': 'Kế hoạch', 'phamViGiaiDoan': '2026'}
_CHU_TRI_THU = ['VP', 'PVHXH', 'PKT', 'TTPVHCC']


def _dong_thu(i):
    """Dòng thứ i (0..19) của kế hoạch thử: CCHC/CDS xen kẽ, đủ chủ trì, phối hợp, sản phẩm."""
    r = {'sttTrongVanBan': str(i + 1), 'tenNhiemVu': '[Thử] Nhiệm vụ nghiệm thu số %d' % (i + 1),
         'linhVucThucHien': 'CCHC' if i % 2 == 0 else 'CDS', 'coQuanChuTri': _CHU_TRI_THU[i % 4],
         'coQuanPhoiHop': _CHU_TRI_THU[(i + 1) % 4], 'sanPhamDauRa': 'Báo cáo kết quả', 'thoiHanGoc': 'Quý I/2027',
         'thoiHanThucHien': '2027-03-31', 'mucDoUuTien': 'Thường'}
    if i == 1:
        r.update(tenNhiemVu='[Thử] Báo cáo tình hình hằng quý', thoiHanGoc='Hằng quý', thoiHanThucHien='2030-12-31', chuKyHan='Quý')
    if i == 3:
        r.update(thoiHanGoc='Trước ngày 15/12/2026', thoiHanThucHien='2026-12-15')
    return r


def lap_mau_nghiem_thu(thu_muc):
    """Ghi 4 file cho tài liệu 09 vào thu_muc, trả danh sách đường dẫn.

    - nghiem-thu-20-co-loi.xlsx: 20 nhiệm vụ, lỗi ở dòng Excel 5 (đơn vị lạ, L3) và 9 (chủ trì nằm trong phối hợp, L5);
    - nghiem-thu-20.xlsx: bản đã sửa, không lỗi;
    - nghiem-thu-20-sua.xlsx: đổi thời hạn STT 3, bỏ STT 20 (nhập lại: Sửa 1, Giữ nguyên 18, nhắc N7);
    - nghiem-thu-cac-ap.xlsx: văn bản thử khác, một dòng chủ trì "UBND các ấp" đã tách thành 5a…5k.
    """
    dv = don_vi_gieo()
    dung = [_dong_thu(i) for i in range(20)]
    co_loi = [dict(r) for r in dung]
    co_loi[2]['coQuanChuTri'] = 'Phòng Không Có Thật'
    co_loi[6].update(coQuanChuTri='PVHXH', coQuanPhoiHop='VP, PVHXH')
    sua = [dict(r) for r in dung[:19]]
    sua[2].update(thoiHanGoc='Quý II/2027', thoiHanThucHien='2027-06-30')
    vb_ap = dict(_VB_THU, soKyHieu='02/KH-THU', trichYeu='[Thử] Kế hoạch có nhiệm vụ giao các ấp (nghiệm thu 2a)')
    ap = tach_dong({'sttTrongVanBan': '5', 'tenNhiemVu': '[Thử] Tuyên truyền chuyển đổi số tại ấp', 'linhVucThucHien': 'CDS',
                    'coQuanChuTri': 'UBND các ấp', 'coQuanPhoiHop': 'PVHXH', 'sanPhamDauRa': 'Báo cáo kết quả',
                    'thoiHanGoc': 'Quý I/2027', 'thoiHanThucHien': '2027-03-31'}, dv)
    ra = []
    for ten, vb, ds in (('nghiem-thu-20-co-loi.xlsx', _VB_THU, co_loi), ('nghiem-thu-20.xlsx', _VB_THU, dung),
                        ('nghiem-thu-20-sua.xlsx', _VB_THU, sua), ('nghiem-thu-cac-ap.xlsx', vb_ap, ap)):
        p = os.path.join(thu_muc, ten)
        ghi(p, vb, ds)
        ra.append(p)
    return ra


if __name__ == '__main__':
    import sys
    if len(sys.argv) == 3 and sys.argv[1] == '--mau-nghiem-thu':
        for f in lap_mau_nghiem_thu(sys.argv[2]):
            print('Đã ghi', os.path.relpath(f, GOC))
    else:
        print('Cách dùng: python3 -I scripts/chuyen-doi/nhiem_vu_mau.py --mau-nghiem-thu data/nhiem-vu')
