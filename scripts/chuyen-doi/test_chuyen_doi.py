"""Test script chuyển đổi bộ chỉ tiêu. Chạy: python3 -I scripts/chuyen-doi/test_chuyen_doi.py

Assert thuần, không cần pytest. Test TU-699 cần file nội bộ data/rieng/TU-699-nguon.xlsx
(không có trong kho công khai): thiếu file thì bỏ qua, có ghi rõ.
"""
import json
import os
import re
import subprocess
import sys
import tempfile

import openpyxl

THU_MUC = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, THU_MUC)
GOC = os.path.dirname(os.path.dirname(THU_MUC))
NGUON = os.path.join(GOC, 'data', 'nguon')
NGUON_699 = os.path.join(GOC, 'data', 'rieng', 'TU-699-nguon.xlsx')

import mau_chuan  # noqa: E402
import tu699  # noqa: E402
import van_ban_tw  # noqa: E402
import de_xuat_ghep  # noqa: E402
import de_xuat_tu_mau  # noqa: E402
import docx_doc  # noqa: E402

NAM_TRUONG = ['khaiNiemPhuongPhapTinh', 'phanToChuYeu', 'kyCongBo', 'nguonSoLieu',
              'coQuanChuTriThuThap', 'coQuanPhoiHopThuThap']
KET_QUA = []


def ca(ten):
    def boc(f):
        def chay():
            try:
                f()
                KET_QUA.append((ten, 'ĐẠT', ''))
            except _BoQua as e:
                KET_QUA.append((ten, 'BỎ QUA', str(e)))
            except Exception as e:  # noqa: BLE001
                KET_QUA.append((ten, 'LỖI', '%s: %s' % (type(e).__name__, e)))
        chay.ten = ten
        DS_CA.append(chay)
        return chay
    return boc


class _BoQua(Exception):
    pass


DS_CA = []


def _theo_ma(dongs):
    return {d['maTrongBo']: d for d in dongs}


def _ghi_doc_lai(bo, dongs):
    with tempfile.TemporaryDirectory() as t:
        p = os.path.join(t, 'x.xlsx')
        mau_chuan.ghi_mau(p, bo, dongs)
        return mau_chuan.doc_mau(p)


# ---------- Mẫu chuẩn ----------
@ca('mẫu chuẩn: dòng 1 là khóa cột đúng ChiTieu_TrongBo, dòng 2 là tên hiển thị, mã giữ số 0 đầu')
def _():
    cot = mau_chuan.cot_bang('ChiTieu_TrongBo')
    assert cot[0]['khoa'] == 'maTrongBo' and 'coQuanPhoiHopThuThap' in [c['khoa'] for c in cot]
    assert all(not c['khoa'].startswith(('taoLuc', 'capNhatLuc', 'nguoiTao', 'nguoiCapNhat', 'daXoa')) for c in cot)
    bo = dict(mau_chuan.bo_gieo('TT13-BNV'))
    dongs = [{'maTrongBo': 'TT13-BNV:0101', 'maBo': 'TT13-BNV', 'maGoc': '0101', 'tenNguyenVan': 'Số đơn vị hành chính',
              'mucTieu': [{'giaiDoan': '2026', 'nguyenVan': '>=1.924.469'}], 'coQuanPhoiHopThuThap': '+ A;\n+ B.'}]
    with tempfile.TemporaryDirectory() as t:
        p = os.path.join(t, 'x.xlsx')
        mau_chuan.ghi_mau(p, bo, dongs)
        import openpyxl
        wb = openpyxl.load_workbook(p)
        ws = wb['ChiTieu']
        assert [c.value for c in ws[1]][:3] == ['maTrongBo', 'maBo', 'maGoc'], [c.value for c in ws[1]][:3]
        assert ws.cell(2, 1).value == 'Mã trong bộ'
        assert ws.cell(3, 3).value == '0101' and ws.cell(3, 3).number_format == '@'
        assert wb['Bo'].cell(1, 1).value == 'maBo' and wb['Bo'].cell(3, 1).value == 'TT13-BNV'
        bo2, d2 = mau_chuan.doc_mau(p)
    assert d2[0]['maGoc'] == '0101'
    assert json.loads(d2[0]['mucTieu'])[0]['nguyenVan'] == '>=1.924.469'
    assert d2[0]['coQuanPhoiHopThuThap'] == '+ A;\n+ B.'
    assert bo2['maBo'] == 'TT13-BNV'


@ca('mẫu chuẩn: giá trị chọn ngoài danh sách bị từ chối khi ghi')
def _():
    try:
        mau_chuan.ghi_mau(os.path.join(tempfile.gettempdir(), 'khong-ghi.xlsx'), dict(mau_chuan.bo_gieo('TT13-BNV')),
                          [{'maTrongBo': 'TT13-BNV:1', 'maBo': 'TT13-BNV', 'tenNguyenVan': 'x', 'capDuLieu': 'Huyện'}])
    except ValueError as e:
        assert 'capDuLieu' in str(e)
        return
    raise AssertionError('phải báo lỗi capDuLieu')


# ---------- TU-699 ----------
def _can_699():
    if not os.path.exists(NGUON_699):
        raise _BoQua('thiếu ' + NGUON_699)


@ca('TU-699: 174 dòng chỉ tiêu, số dòng cấp xã đúng bằng đếm trực tiếp')
def _():
    _can_699()
    bo, dongs = tu699.chuyen(NGUON_699)
    assert len(dongs) == 174, len(dongs)
    assert bo['maBo'] == 'TU-699' and bo['soChiTieu'] == 174
    import openpyxl
    ws = openpyxl.load_workbook(NGUON_699, data_only=True).worksheets[0]
    dem = 0
    for r in ws.iter_rows(min_row=4, values_only=True):
        a = str(r[0] or '').strip()
        if r[1] and not (a and not a.isdigit()) and 'Xã' in str(r[5] or ''):
            dem += 1
    assert dem > 0
    assert sum(1 for d in dongs if 'Xã' in d.get('capDuLieu', '')) == dem
    assert all(d['tenNguyenVan'] for d in dongs)
    assert all('[bổ sung thông tin]' not in ' '.join(str(v) for v in d.values()) for d in dongs)
    assert {d['nhomMa'] for d in dongs} == {'I', 'II', 'III', 'IV', 'V', 'VI'}
    assert {d['linhVucLon'] for d in dongs if d['nhomMa'] == 'VI'} == {'Quốc phòng – an ninh'}


@ca('TU-699: mục tiêu 2026 và 2026-2030 của STT 4, cha con "Trong đó" và "- "')
def _():
    _can_699()
    _, dongs = tu699.chuyen(NGUON_699)
    m = _theo_ma(dongs)
    mt = m['TU-699:4']['mucTieu']
    assert [x['giaiDoan'] for x in mt] == ['2026', '2026-2030'], mt
    assert mt[0]['nguyenVan'] == '>=10' and mt[0]['phep'] == '>=' and mt[0]['so'] == 10, mt
    con = [d for d in dongs if d['tenNguyenVan'] == 'Trong đó: công nghiệp']
    assert len(con) == 1 and con[0]['chaTrongBo'] == 'TU-699:6', con
    assert m['TU-699:5']['chaTrongBo'] == 'TU-699:4' and m['TU-699:8']['chaTrongBo'] == 'TU-699:4'
    assert m['TU-699:4']['chaTrongBo'] == ''
    for d in dongs:
        if d['chaTrongBo']:
            assert d['chaTrongBo'] in m, d['chaTrongBo']
    assert len(m) == len(dongs), 'khóa trùng'
    assert 'Thuộc:' in m['TU-699:4']['ghiChu'] and 'NQĐH TP' in m['TU-699:4']['ghiChu']


@ca('TU-699: chạy hai lần ra khóa giống hệt, đọc lại từ file mẫu không đổi')
def _():
    _can_699()
    _, a = tu699.chuyen(NGUON_699)
    _, b = tu699.chuyen(NGUON_699)
    assert [d['maTrongBo'] for d in a] == [d['maTrongBo'] for d in b]
    bo, c = _ghi_doc_lai(*tu699.chuyen(NGUON_699))
    assert [d['maTrongBo'] for d in c] == [d['maTrongBo'] for d in a]
    assert json.loads(_theo_ma(c)['TU-699:4']['mucTieu'])[1]['giaiDoan'] == '2026-2030'


# ---------- Văn bản Trung ương ----------
_CACHE = {}


def _tw(ma):
    if ma not in _CACHE:
        _CACHE[ma] = van_ban_tw.chuyen(ma, NGUON)
    return _CACHE[ma]


@ca('TT13-BNV: 76 dòng, chỉ 3 dòng có năm trường (0101, 0203, 0205); 0101 chủ trì đúng, phối hợp rỗng')
def _():
    bo, day_du, nap = _tw('TT13-BNV')
    assert len(nap) == 76 and len(day_du) == 76
    co = sorted(d['maGoc'] for d in nap if any(d.get(k) for k in NAM_TRUONG))
    assert co == ['0101', '0203', '0205'], co
    d = _theo_ma(nap)['TT13-BNV:0101']
    assert d['coQuanChuTriThuThap'] == 'Vụ Chính quyền địa phương, Bộ Nội vụ.', repr(d['coQuanChuTriThuThap'])
    assert d['coQuanPhoiHopThuThap'] == ''
    assert d['kyCongBo'] == 'Năm' and d['khaiNiemPhuongPhapTinh'].startswith('- Các đơn vị hành chính')
    assert d['nhomMa'] == '01' and d['sttTrongBo'] == '1' and d['tenNguyenVan'] == 'Số đơn vị hành chính'
    assert len({x['nhomMa'] for x in nap}) == 8


@ca('TT45-BKHCN: 137 dòng, 9 nhóm, bản nạp không có năm trường; bản đầy đủ có đủ mục 1 và 5')
def _():
    bo, day_du, nap = _tw('TT45-BKHCN')
    assert len(nap) == 137 and len({d['nhomMa'] for d in nap}) == 9
    assert not any(d.get(k) for d in nap for k in NAM_TRUONG)
    thieu = [d['maGoc'] for d in day_du if not (d['khaiNiemPhuongPhapTinh'] and d['coQuanChuTriThuThap'])]
    assert not thieu, thieu
    assert _theo_ma(day_du)['TT45-BKHCN:0101']['coQuanChuTriThuThap'] == 'Cục Thông tin, Thống kê.'
    assert _theo_ma(day_du)['TT45-BKHCN:0101']['kyCongBo'] == 'Năm.'


@ca('LUAT-TK: 230 dòng, 21 nhóm, năm mục nạp cho 137 mã TT148 tham chiếu, ghi chú NĐ 94; bản đầy đủ 0103 tách chủ trì/phối hợp')
def _():
    bo, day_du, nap = _tw('LUAT-TK')
    assert len(nap) == 230 and len({d['nhomMa'] for d in nap}) == 21
    # Năm mục nạp đúng cho các mã QG mà TT148 cấp tỉnh tham chiếu (dòng gốc khi ghép theo bảng)
    qg = set()
    for d in _tw('TT148-TINH')[2]:
        m = re.search(r'Mã QG: (\d{4}(?:, \d{4})*)', d['ghiChu'])
        if m:
            qg |= set(m.group(1).split(', '))
    assert len(qg) == 137, len(qg)
    co_nd = {d['maGoc'] for d in nap if any(d.get(k) for k in NAM_TRUONG)}
    assert co_nd == qg, sorted(co_nd ^ qg)[:10]
    assert all(d['khaiNiemPhuongPhapTinh'] and d['coQuanChuTriThuThap'] for d in nap if d['maGoc'] in qg)
    r = _theo_ma(nap)['LUAT-TK:2102']
    assert r['khaiNiemPhuongPhapTinh'] and r['ghiChu'] == 'Nội dung trích Phụ lục NĐ 94/2022/NĐ-CP', r['ghiChu']
    khong = min(d['maGoc'] for d in nap if d['maGoc'] not in qg)
    r = _theo_ma(nap)['LUAT-TK:' + khong]
    assert not any(r[k] for k in NAM_TRUONG) and r['ghiChu'] == 'Nội dung theo NĐ 94/2022/NĐ-CP', (khong, r['ghiChu'])
    assert all('NĐ 94/2022/NĐ-CP' in d['ghiChu'] for d in nap)
    assert nap[-1]['maGoc'] == '2111' and nap[0]['maGoc'] == '0101'
    thieu = [d['maGoc'] for d in day_du if not (d['khaiNiemPhuongPhapTinh'] and d['coQuanChuTriThuThap'])]
    assert thieu == [], thieu  # 1505: Công báo NĐ 94 không in tiêu đề mục 1, nội dung đứng ngay sau tên chỉ tiêu
    assert not [d['maGoc'] for d in day_du if not d['kyCongBo']]
    ky = _theo_ma(day_du)['LUAT-TK:0506']['kyCongBo']  # chỉ tiêu hai phần, không có mục Phân tổ
    assert ky.startswith('I. Tiêu dùng cuối cùng của Nhà nước: Quý'), ky
    assert 'II. Tiêu dùng cuối cùng của hộ dân cư: Quý' in ky, ky
    d = _theo_ma(day_du)['LUAT-TK:0103']
    assert d['coQuanChuTriThuThap'].startswith('Bộ Kế hoạch và Đầu tư'), d['coQuanChuTriThuThap']
    dong = d['coQuanPhoiHopThuThap'].split('\n')
    i = [k for k, s in enumerate(dong) if 'Bộ Công an' in s]
    j = [k for k, s in enumerate(dong) if 'Bộ Tư pháp' in s]
    assert i and j and i[0] != j[0], dong
    cuoi = _theo_ma(day_du)['LUAT-TK:2111']
    assert 'Phụ lục' not in cuoi['coQuanChuTriThuThap'] and not cuoi['coQuanChuTriThuThap'].endswith('/.')


@ca('TW: hai lần chạy ra cùng khóa; ghi rồi đọc lại giữ nguyên năm trường nhiều dòng')
def _():
    a = van_ban_tw.chuyen('TT13-BNV', NGUON)[1]
    assert [d['maTrongBo'] for d in a] == [d['maTrongBo'] for d in _tw('TT13-BNV')[1]]
    bo, day_du, _ = _tw('LUAT-TK')
    _, c = _ghi_doc_lai(bo, day_du)
    assert _theo_ma(c)['LUAT-TK:0103']['coQuanPhoiHopThuThap'] == _theo_ma(day_du)['LUAT-TK:0103']['coQuanPhoiHopThuThap']


# ---------- Đề xuất ghép ----------
def _goi_y_js(ten, ds):
    js = ("require('./gas/test/_moiTruong.js').taiThuan();"
          "const a=JSON.parse(process.argv[1]);process.stdout.write(JSON.stringify(BoChiTieu.goiYGhep(a[0],a[1])));")
    out = subprocess.run(['node', '-e', js, json.dumps([ten, ds], ensure_ascii=False)], cwd=GOC,
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out)


@ca('đề xuất ghép: Python cho kết quả giống BoChiTieu.goiYGhep (JS) trên 5 cặp mẫu')
def _():
    ds = [{'maChiTieu': 'A', 'tenChiTieu': 'Dân số trung bình'},
          {'maChiTieu': 'B', 'tenChiTieu': 'Tỷ lệ hồ sơ được số hóa'},
          {'maChiTieu': 'C', 'tenChiTieu': 'Tuổi thọ trung bình tính từ lúc sinh'},
          {'maChiTieu': 'D', 'tenChiTieu': 'Số vụ tai nạn giao thông'},
          {'maChiTieu': 'E', 'tenChiTieu': 'Tỷ trọng kinh tế số trong GRDP'}]
    mau = ['Dân số trung bình năm', 'Tỷ lệ hồ sơ TTHC được số hóa', 'Tuổi thọ trung bình tính từ lúc sinh',
           'Số vụ tai nạn giao thông đường bộ', 'Số vụ cháy, nổ cấp III']
    for ten in mau:
        assert de_xuat_ghep.goi_y(ten, ds) == _goi_y_js(ten, ds), ten
    assert de_xuat_ghep.chuan_hoa_ten('Tỷ lệ hồ sơ được số hóa!') == 'ho so duoc hoa'


@ca('đề xuất ghép: Python = JS trên toàn bộ tên TU-699 so với ba bộ Trung ương')
def _():
    _can_699()
    _, d699 = tu699.chuyen(NGUON_699)
    tw = _tw('LUAT-TK')[2] + _tw('TT13-BNV')[2] + _tw('TT45-BKHCN')[2]
    ds = [{'maChiTieu': d['maTrongBo'], 'tenChiTieu': d['tenNguyenVan']} for d in tw]
    ten = [d['tenNguyenVan'] for d in d699]
    js = ("require('./gas/test/_moiTruong.js').taiThuan();const a=JSON.parse(require('fs').readFileSync(0,'utf8'));"
          "process.stdout.write(JSON.stringify(a.n.map(t=>BoChiTieu.goiYGhep(t,a.ds))));")
    ra = json.loads(subprocess.run(['node', '-e', js], input=json.dumps({'n': ten, 'ds': ds}, ensure_ascii=False),
                                   cwd=GOC, capture_output=True, text=True, check=True).stdout)
    py = [de_xuat_ghep.goi_y(t, ds) for t in ten]
    khac = [t for t, a, b in zip(ten, ra, py) if a != b]
    assert not khac, khac[:3]
    assert sum(bool(x) for x in py) >= 10


@ca('đề xuất ghép: mỗi chỉ tiêu TU-699 có ít nhất một dòng, cột Đồng ý để trống')
def _():
    _can_699()
    _, d699 = tu699.chuyen(NGUON_699)
    tw = _tw('LUAT-TK')[2] + _tw('TT13-BNV')[2] + _tw('TT45-BKHCN')[2]
    bang = de_xuat_ghep.lap_bang(d699, tw)
    assert {r['maTrongBo'] for r in bang} == {d['maTrongBo'] for d in d699}
    assert all(r['dongY'] == '' for r in bang)
    tuoi_tho = [r for r in bang if r['ten'] == 'Tuổi thọ trung bình tính từ lúc sinh']
    assert tuoi_tho and tuoi_tho[0]['goiY'] == 'LUAT-TK:0109' and tuoi_tho[0]['diem'] == 1, tuoi_tho[:1]
    assert all(r['diem'] == '' or 0.6 <= r['diem'] <= 1 for r in bang)


# ---------- Tử số / mẫu số ----------
DINH_NGHIA = os.path.join(GOC, 'data', 'rieng', 'dinh-nghia-tu-mau-TU-699.json')


@ca('tử/mẫu: quy tắc phân loại mặc định')
def _():
    p = de_xuat_tu_mau.phan_loai
    assert p('Tốc độ tăng trưởng GRDP', '%') == ('TOC_DO', None)
    assert p('Tỷ lệ hồ sơ giải quyết đúng hạn', '%') == ('TY_LE', 100)
    assert p('Số bác sĩ/10.000 dân', 'Bác sĩ') == ('TY_LE', 10000)
    assert p('Thu nhập bình quân đầu người', 'VND/người') == ('TY_LE', 1)
    assert p('Xếp hạng Chỉ số năng lực cạnh tranh cấp tỉnh', 'Hạng') == ('XEP_HANG', None)
    assert p('Tổng vốn đầu tư thực hiện trên địa bàn', 'Tỷ đồng') == ('SO_TUYET_DOI', None)


@ca('tử/mẫu: đề xuất đủ 174 dòng; 77 dòng % là tỷ lệ hoặc tốc độ; mọi tỷ lệ có định nghĩa; tốc độ tăng không thành tỷ lệ')
def _():
    _can_699()
    if not os.path.exists(DINH_NGHIA):
        raise _BoQua('thiếu ' + DINH_NGHIA)
    _, d = tu699.chuyen(NGUON_699)
    dx = de_xuat_tu_mau.lap_de_xuat(d, de_xuat_tu_mau.doc_dinh_nghia(DINH_NGHIA))
    assert len(dx) == 174
    m = {r['maTrongBo']: r for r in dx}
    phan_tram = [r for r in dx if r['donViTinh'].startswith('%')]
    assert len(phan_tram) == 77
    assert all(r['loaiGiaTri'] in ('TY_LE', 'TOC_DO') for r in phan_tram)
    thieu = [r['maTrongBo'] for r in dx if r['loaiGiaTri'] == 'TY_LE' and not (r['dinhNghiaTuSo'] and r['dinhNghiaMauSo'])]
    assert not thieu, thieu
    assert m['TU-699:4']['loaiGiaTri'] == 'TOC_DO'
    assert m['TU-699:6.4']['loaiGiaTri'] == 'TOC_DO'  # "Tố độ" (lỗi chính tả trong văn bản)
    assert m['TU-699:56']['loaiGiaTri'] == 'TOC_DO'  # chỉ số giá
    assert m['TU-699:79']['heSoNhan'] == 10000 and m['TU-699:12']['heSoNhan'] == 1
    assert m['TU-699:128']['loaiGiaTri'] == 'XEP_HANG'
    assert all(r['MrNobodySua'] == '' for r in dx)


@ca('tử/mẫu: trộn file duyệt vào tu699; không có file duyệt thì bốn cột rỗng')
def _():
    _can_699()
    _, d = tu699.chuyen(NGUON_699)
    assert all(r['loaiGiaTri'] == '' and r['dinhNghiaTuSo'] == '' and r['heSoNhan'] == '' for r in d)
    dx = [{'maTrongBo': 'TU-699:124', 'tenNguyenVan': 'x', 'donViTinh': '%', 'capDuLieu': '', 'loaiGiaTri': 'TY_LE',
           'dinhNghiaTuSo': 'Số hồ sơ đúng hạn', 'dinhNghiaMauSo': 'Tổng số hồ sơ', 'heSoNhan': 100, 'ghiChuClaude': '',
           'MrNobodySua': 'tuSo=X; heSo=1'},
          {'maTrongBo': 'TU-699:4', 'tenNguyenVan': 'y', 'donViTinh': '%', 'capDuLieu': '', 'loaiGiaTri': 'TOC_DO',
           'dinhNghiaTuSo': '', 'dinhNghiaMauSo': '', 'heSoNhan': '', 'ghiChuClaude': '', 'MrNobodySua': ''}]
    with tempfile.TemporaryDirectory() as t:
        f = os.path.join(t, 'duyet.xlsx')
        de_xuat_tu_mau.ghi(f, dx)
        _, d2 = tu699.chuyen(NGUON_699, tu_mau=f)
    m = _theo_ma(d2)
    assert m['TU-699:124']['dinhNghiaTuSo'] == 'X' and m['TU-699:124']['dinhNghiaMauSo'] == 'Tổng số hồ sơ'
    assert m['TU-699:124']['heSoNhan'] == '1' and m['TU-699:124']['loaiGiaTri'] == 'TY_LE'
    assert m['TU-699:4']['loaiGiaTri'] == 'TOC_DO' and m['TU-699:4']['heSoNhan'] == ''
    assert m['TU-699:1']['loaiGiaTri'] == ''


# ---------- Thông tư 148/2026/TT-BTC ----------
def _x_tham_chieu_t():
    """Tập mã tỉnh được Phụ lục II tham chiếu — đếm thẳng từ văn bản."""
    import docx_doc
    import re as _re
    dong = docx_doc.doc_dong(os.path.join(NGUON, 'TT148-2026-BTC.docx'))
    ra = set()
    for s in dong:
        m = _re.match(r'^\s*\d+\s*¦\s*X\d{4}\s*¦\s*(T\d{4})\s*¦', s)
        if m:
            ra.add(m.group(1))
    return ra


@ca('TT148-XA: 55 dòng, 3 nhóm, đủ năm mục; X0101 chủ trì/phối hợp; ghi chú mã cấp tỉnh')
def _():
    bo, day_du, nap = _tw('TT148-XA')
    assert bo['maBo'] == 'TT148-XA' and bo['loaiHeThong'] == 'Địa phương'
    assert len(nap) == 55 and len({d['nhomMa'] for d in nap}) == 3
    thieu = [d['maGoc'] for d in nap if not (d['khaiNiemPhuongPhapTinh'] and d['coQuanChuTriThuThap'])]
    assert not thieu, thieu
    d = _theo_ma(nap)['TT148-XA:X0101']
    assert d['coQuanChuTriThuThap'] == 'Văn phòng Đăng ký đất đai;', repr(d['coQuanChuTriThuThap'])
    assert d['coQuanPhoiHopThuThap'] == 'Ủy ban nhân dân cấp xã.', repr(d['coQuanPhoiHopThuThap'])
    assert 'Mã cấp tỉnh: T0101' in d['ghiChu'], d['ghiChu']
    assert 'Mã cấp tỉnh' not in _theo_ma(nap)['TT148-XA:X0106']['ghiChu']
    assert d['maGoc'] == 'X0101' and d['sttTrongBo'] == '1'


@ca('TT148-TINH: 185 dòng, 20 nhóm; T0813 có nội dung; bản nạp chỉ đủ năm mục cho chỉ tiêu được Phụ lục II tham chiếu')
def _():
    bo, day_du, nap = _tw('TT148-TINH')
    assert len(nap) == 185 and len({d['nhomMa'] for d in nap}) == 20, (len(nap), len({d['nhomMa'] for d in nap}))
    assert _theo_ma(day_du)['TT148-TINH:T0813']['khaiNiemPhuongPhapTinh'].startswith('Diện tích mặt nước nuôi trồng')
    tham_chieu = _x_tham_chieu_t()
    assert len(tham_chieu) > 30
    co = {d['maGoc'] for d in nap if any(d.get(k) for k in NAM_TRUONG)}
    assert co == tham_chieu, sorted(co ^ tham_chieu)
    for d in nap:
        if d['maGoc'] not in tham_chieu:
            assert 'Nội dung theo TT 148/2026/TT-BTC' in d['ghiChu'], d
    assert 'Mã QG: 0101' in _theo_ma(nap)['TT148-TINH:T0101']['ghiChu']
    assert 'Mã QG' not in _theo_ma(nap)['TT148-TINH:T0103']['ghiChu']
    thieu = [d['maGoc'] for d in day_du if not d['khaiNiemPhuongPhapTinh']]
    assert not thieu, thieu  # T0109, T0505, T1506, T1803, T2008: mục 1 không có số trong văn bản
    assert _theo_ma(day_du)['TT148-TINH:T0109']['khaiNiemPhuongPhapTinh'].startswith('Người di cư')


@ca('soát TT148 1: chỉ tiêu nhiều phần (I., II., mục n.m.) không mất dòng, không lẫn mục')
def _():
    _, _, xa = _tw('TT148-XA')
    m = _theo_ma(xa)
    x2 = m['TT148-XA:X0102']
    assert 'Thôn/ấp/bản/tổ dân phố' in x2['phanToChuYeu'], x2['phanToChuYeu']
    assert 'Dân số là tập hợp người' in x2['khaiNiemPhuongPhapTinh']
    assert 'II. Mật độ dân số' in x2['khaiNiemPhuongPhapTinh']
    assert 'Mật độ' not in x2['coQuanPhoiHopThuThap'], x2['coQuanPhoiHopThuThap']
    assert 'I. Dân số: Thống kê tỉnh;' in x2['coQuanChuTriThuThap'], x2['coQuanChuTriThuThap']
    assert 'II. Mật độ dân số: Thống kê tỉnh.' in x2['coQuanChuTriThuThap'], x2['coQuanChuTriThuThap']
    x26 = m['TT148-XA:X0226']
    ct = x26['coQuanChuTriThuThap'].split('\n')
    assert 'II. Số lượng siêu thị, trung tâm thương mại' not in ct, ct   # tiêu đề phần II không bị nuốt vào mục 5 phần I
    assert ct == ['I. Số lượng chợ: Ủy ban nhân dân cấp xã.',
                  'II. Số lượng siêu thị, trung tâm thương mại: Ủy ban nhân dân cấp xã.'], ct
    assert 'I. Số lượng chợ' in x26['kyCongBo'] and 'II. Số lượng siêu thị' in x26['kyCongBo'], x26['kyCongBo']
    # Không dòng nội dung nào bị bỏ: mọi dòng nguồn (trừ tiêu đề mục/phần) có mặt trong năm trường
    for ma_bo in ('TT148-XA', 'TT148-TINH'):
        ch = van_ban_tw.CAU_HINH[ma_bo]
        ds = van_ban_tw.doc_danh_muc(os.path.join(NGUON, ch['danh_muc']), ch['ds_tu'], ch['ds_den'])
        khoi = van_ban_tw.doc_khoi_noi_dung(ma_bo, NGUON, ds)
        _, day_du, _ = _tw(ma_bo)
        theo = _theo_ma(day_du)
        mat = []
        for ma, dong in khoi.items():
            gop = '\n'.join(theo[ma_bo + ':' + ma][k] for k in NAM_TRUONG)
            for l in dong:
                if van_ban_tw.la_tieu_de_muc(l) or not l.strip():
                    continue
                l = re.sub(r'^-?\s*(Chủ trì|Phối hợp)\s*:\s*', '', l)   # tiền tố này tách thành hai cột
                l = re.sub(r'\s*/\.$', '', l).strip()                     # dấu kết thúc văn bản "./."
                if l and l not in gop:
                    mat.append((ma, l[:60]))
        assert not mat, mat[:8]


@ca('soát TT148 2: ô mã tương ứng có nhiều mã (T1501: "1601, 1602"); không có ¦ trong tên')
def _():
    _, _, tinh = _tw('TT148-TINH')
    m = _theo_ma(tinh)
    t = m['TT148-TINH:T1501']
    assert t['tenNguyenVan'] == 'Số bác sĩ, số giường bệnh trên 10.000 dân', t['tenNguyenVan']
    assert 'Mã QG: 1601, 1602' in t['ghiChu'], t['ghiChu']
    for ma_bo in ('TT148-XA', 'TT148-TINH', 'LUAT-TK', 'TT13-BNV', 'TT45-BKHCN'):
        bad = [d['maTrongBo'] for d in _tw(ma_bo)[2] if '¦' in d['tenNguyenVan']]
        assert not bad, (ma_bo, bad)
    import docx_doc
    import re as _re
    co_o3 = sum(1 for l in docx_doc.doc_dong(os.path.join(NGUON, 'TT148-2026-BTC.docx'))
                if _re.match(r'^\s*\d+\s*¦\s*T\d{4}\s*¦\s*[^¦\s][^¦]*¦', l))
    assert co_o3 == sum(1 for d in tinh if 'Mã QG: ' in d['ghiChu']), co_o3
    bang = de_xuat_ghep.lap_bang_theo_van_ban(_tw('TT148-XA')[2], tinh, _tw('LUAT-TK')[2])
    cap = {(r['maTrongBo'], r['goiY']) for r in bang}
    assert ('TT148-TINH:T1501', 'LUAT-TK:1601') in cap and ('TT148-TINH:T1501', 'LUAT-TK:1602') in cap


@ca('soát TT148 3: công thức Word (phương trình, đối tượng nhúng) không bị bỏ trống')
def _():
    _, _, xa = _tw('TT148-XA')
    k = _theo_ma(xa)['TT148-XA:X0209']['khaiNiemPhuongPhapTinh']
    assert 'Tốc độ tăng TGTSP bình quân năm (%)=((TGTSPn/TGTSP0)^(1/n)-1)×100' in k, k[-1500:]
    assert '(Tốc độ tăng năm 1+100) x (Tốc độ tăng năm 2+100) x… x (Tốc độ tăng năm n+100)' in k, k[-1500:]
    assert not re.search(r'bình quân năm ¦ = ¦\s*¦', k), k[-1500:]   # ô chứa công thức không còn trống
    # Đối tượng nhúng (OLE, ảnh công thức) không có chữ: có dấu nhắc xem văn bản gốc thay vì bỏ trống
    so = sum(d['khaiNiemPhuongPhapTinh'].count(docx_doc.DAU_CONG_THUC) for d in xa + _tw('TT148-TINH')[1])
    assert so > 0, so


@ca('docx_doc: đọc công thức Word (phân số, căn, chỉ số, ngoặc, tổng) và đối tượng nhúng')
def _():
    M = 'xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"'
    than = ('<w:p><w:r><w:t>Mật độ = </w:t></w:r><m:oMath><m:f><m:num><m:r><m:t>Dân số</m:t></m:r></m:num>'
            '<m:den><m:r><m:t>S</m:t></m:r></m:den></m:f></m:oMath></w:p>'
            '<w:p><m:oMathPara><m:oMath><m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e><m:sSup><m:e><m:r><m:t>a</m:t></m:r></m:e>'
            '<m:sup><m:r><m:t>2</m:t></m:r></m:sup></m:sSup></m:e></m:rad><m:r><m:t>+</m:t></m:r>'
            '<m:d><m:dPr><m:begChr m:val="["/><m:endChr m:val="]"/></m:dPr><m:e><m:sSub><m:e><m:r><m:t>P</m:t></m:r></m:e>'
            '<m:sub><m:r><m:t>0</m:t></m:r></m:sub></m:sSub></m:e></m:d><m:r><m:t>+</m:t></m:r>'
            '<m:nary><m:naryPr><m:chr m:val="∑"/></m:naryPr><m:sub><m:r><m:t>i=1</m:t></m:r></m:sub><m:sup><m:r><m:t>n</m:t></m:r></m:sup>'
            '<m:e><m:r><m:t>t</m:t></m:r></m:e></m:nary></m:oMath></m:oMathPara></w:p>'
            '<w:p><w:r><w:t>Công thức: </w:t></w:r><w:r><w:object><v:shape xmlns:v="urn:schemas-microsoft-com:vml"/></w:object></w:r></w:p>')
    xml = ('<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
           + M + '><w:body>' + than + '</w:body></w:document>')
    with tempfile.TemporaryDirectory() as td:
        f = os.path.join(td, 'ct.docx')
        import zipfile
        with zipfile.ZipFile(f, 'w') as z:
            z.writestr('word/document.xml', xml)
        assert docx_doc.doc_dong(f) == ['Mật độ = (Dân số)/S', '√(a^2)+[P0]+∑(i=1…n) t',
                                        'Công thức: ' + docx_doc.DAU_CONG_THUC], docx_doc.doc_dong(f)


@ca('soát TT148 4: mọi chỉ tiêu TT148-XA có cấp dữ liệu Xã')
def _():
    _, _, xa = _tw('TT148-XA')
    assert all(d['capDuLieu'] == 'Xã' for d in xa)


@ca('TT148: đề xuất ghép theo mã tương ứng của văn bản (X→T, T→LUAT-TK)')
def _():
    _, _, xa = _tw('TT148-XA')
    _, _, tinh = _tw('TT148-TINH')
    _, _, luat = _tw('LUAT-TK')
    bang = de_xuat_ghep.lap_bang_theo_van_ban(xa, tinh, luat)
    cap = {(r['maTrongBo'], r['goiY']) for r in bang}
    assert ('TT148-XA:X0101', 'TT148-TINH:T0101') in cap
    assert ('TT148-XA:X0104', 'TT148-TINH:T0111') in cap
    assert ('TT148-TINH:T0101', 'LUAT-TK:0101') in cap
    assert ('TT148-TINH:T0104', 'LUAT-TK:0103') in cap
    so_x_co_t = sum(1 for d in xa if 'Mã cấp tỉnh: ' in d['ghiChu'])
    assert sum(1 for r in bang if r['maTrongBo'].startswith('TT148-XA:')) == so_x_co_t
    assert all(r['goiY'] for r in bang)
    ma_dich = {d['maTrongBo'] for d in tinh + luat}
    assert all(r['goiY'] in ma_dich for r in bang), [r['goiY'] for r in bang if r['goiY'] not in ma_dich][:5]
    assert all(r['diem'] == 1 and r['canCu'] == 'TT 148/2026/TT-BTC' and r['dongY'] == '' for r in bang)
    assert not any(r['maTrongBo'] == 'TT148-XA:X0106' for r in bang)


@ca('bảng ghép: tám điều chỉnh, gốc, mã chuẩn (dữ liệu công khai)')
def _():
    import collections
    import bang_ghep
    cap = bang_ghep.cap_da_duyet(os.path.join(GOC, 'data', 'bo-chi-tieu', 'de-xuat-ghep-TT148.xlsx'), None)
    assert len(cap) == 186, len(cap)
    nhom = bang_ghep.lap_nhom(cap, bang_ghep.BO_CAP_TT148)
    assert bang_ghep.nhom_trung_bo(nhom) == [], bang_ghep.nhom_trung_bo(nhom)
    cua = {m: n for n in nhom for m in n}
    assert cua['TT148-XA:X0104'] == ['TT148-TINH:T0111', 'TT148-XA:X0104'], cua['TT148-XA:X0104']
    for m in ('TT148-TINH:T0112', 'LUAT-TK:0111', 'TT148-TINH:T1501', 'TT148-TINH:T0705'):
        assert m not in cua, (m, cua.get(m))
    assert ['LUAT-TK:1804', 'TT148-TINH:T1704'] in nhom, cua.get('LUAT-TK:1804')
    assert bang_ghep.ma_chuan('LUAT-TK:2102') == 'QG-2102'
    assert bang_ghep.ma_chuan('TT148-TINH:T0813') == 'T0813'
    assert bang_ghep.ma_chuan('TU-699:13.1') == 'TU-699-13.1'
    assert bang_ghep.chon_goc(['TT148-XA:X0322', 'TU-699:116']) == 'TT148-XA:X0322'
    dong = {d['maTrongBo']: d for ma in ('LUAT-TK', 'TT148-TINH', 'TT148-XA') for d in _tw(ma)[2]}
    bang = bang_ghep.lap_bang(nhom, dong)
    assert len(bang) == sum(len(n) for n in nhom)
    goc = collections.Counter(r['maChiTieu'] for r in bang if r['vaiTro'] == 'Gốc')
    assert len(goc) == len(nhom) and set(goc.values()) == {1}
    dau = {}
    for r in bang:
        dau.setdefault(r['maChiTieu'], r['vaiTro'])
    assert set(dau.values()) == {'Gốc'}, 'dòng gốc đứng đầu nhóm'
    r = [r for r in bang if r['maTrongBo'] == 'LUAT-TK:2102'][0]
    assert (r['maChiTieu'], r['vaiTro'], r['tenChiTieu']) == ('QG-2102', 'Gốc', 'Tỷ lệ che phủ rừng'), r
    assert [x['maTrongBo'] for x in bang if x['maChiTieu'] == 'QG-2102'] == ['LUAT-TK:2102', 'TT148-TINH:T2003']
    with tempfile.TemporaryDirectory() as td:
        f = os.path.join(td, 'bang-ghep.xlsx')
        bang_ghep.ghi(f, bang)
        ws = openpyxl.load_workbook(f)['BangGhep']
        assert [c.value for c in ws[1]][:4] == ['maChiTieu', 'tenChiTieu', 'maTrongBo', 'vaiTro']
        assert ws.cell(3, 1).value == bang[0]['maChiTieu'] and ws.max_row == len(bang) + 2


@ca('bảng ghép TU-699: BHYT, tốc độ tăng TGTSP, thu nhập bình quân năm')
def _():
    _can_699()
    import bang_ghep
    rieng = os.path.join(GOC, 'data', 'rieng')
    cap = bang_ghep.cap_da_duyet(os.path.join(GOC, 'data', 'bo-chi-tieu', 'de-xuat-ghep-TT148.xlsx'),
                                 os.path.join(rieng, 'de-xuat-ghep.xlsx'))
    assert len(cap) == 186 + 18, len(cap)
    nhom = bang_ghep.lap_nhom(cap, bang_ghep.BO_CAP_TT148 | bang_ghep.doc_bo_cap(os.path.join(rieng, 'bo-cap-ghep.json')))
    cua = {m: n for n in nhom for m in n}
    assert set(cua['TU-699:82']) == {'LUAT-TK:0714', 'TT148-XA:X0316', 'TU-699:82'}, cua['TU-699:82']
    assert 'TU-699:11' not in cua
    assert set(cua['TU-699:13']) == {'TT148-XA:X0318', 'TU-699:13'}, cua['TU-699:13']
    assert bang_ghep.nhom_trung_bo(nhom) == []
    assert 145 <= len(nhom) <= 155, len(nhom)
    assert bang_ghep.doc_bo_cap(None) == set() and bang_ghep.doc_bo_cap(os.path.join(rieng, 'khong-co.json')) == set()


@ca('soát tử/mẫu 2: đọc cột MrNobodySua — có dấu, "bỏ", dấu ; trong nội dung, đổi loại, hệ số kiểu Việt Nam, báo cáo')
def _():
    goc = {'tenNguyenVan': 'x', 'donViTinh': '%', 'capDuLieu': '', 'ghiChuClaude': ''}
    def dong(ma, sua, **kw):
        r = dict(goc, maTrongBo=ma, loaiGiaTri='TY_LE', dinhNghiaTuSo='Tử cũ', dinhNghiaMauSo='Mẫu cũ', heSoNhan=100, MrNobodySua=sua)
        r.update(kw)
        return r
    bang = [dong('TU-699:1', 'Tử số = X'), dong('TU-699:2', 'bỏ'), dong('TU-699:3', 'tuSo=Số hộ nghèo; cận nghèo'),
            dong('TU-699:4', 'loai = toc_do'), dong('TU-699:5', 'heSo=10.000'), dong('TU-699:6', 'heso=1,5'),
            dong('TU-699:7', 'abc; mauSo=Y'), dong('TU-699:8', '')]
    bc = []
    with tempfile.TemporaryDirectory() as t:
        f = os.path.join(t, 'duyet.xlsx')
        de_xuat_tu_mau.ghi(f, bang)
        m = de_xuat_tu_mau.doc_da_duyet(f, bao_cao=bc)
    assert m['TU-699:1']['dinhNghiaTuSo'] == 'X' and m['TU-699:1']['dinhNghiaMauSo'] == 'Mẫu cũ'
    assert m['TU-699:2'] == {'loaiGiaTri': '', 'dinhNghiaTuSo': '', 'dinhNghiaMauSo': '', 'heSoNhan': ''}
    assert m['TU-699:3']['dinhNghiaTuSo'] == 'Số hộ nghèo; cận nghèo', m['TU-699:3']
    assert m['TU-699:4'] == {'loaiGiaTri': 'TOC_DO', 'dinhNghiaTuSo': '', 'dinhNghiaMauSo': '', 'heSoNhan': ''}, m['TU-699:4']
    assert m['TU-699:5']['heSoNhan'] == '10000' and m['TU-699:6']['heSoNhan'] == '1.5'
    assert m['TU-699:7']['dinhNghiaMauSo'] == 'Y'
    assert m['TU-699:8']['heSoNhan'] == '100' and m['TU-699:8']['dinhNghiaTuSo'] == 'Tử cũ'
    chu = '\n'.join(bc)
    assert 'TU-699:7' in chu and 'abc' in chu, chu   # phần không hiểu được báo lại
    assert 'TU-699:1' in chu                          # phần đã áp dụng cũng được báo


@ca('soát tử/mẫu 2: file duyệt có mã không tồn tại thì báo lỗi, không bỏ qua')
def _():
    _can_699()
    bang = [{'maTrongBo': 'TU-699:999', 'tenNguyenVan': 'x', 'donViTinh': '%', 'capDuLieu': '', 'loaiGiaTri': 'TY_LE',
             'dinhNghiaTuSo': 'a', 'dinhNghiaMauSo': 'b', 'heSoNhan': 100, 'ghiChuClaude': '', 'MrNobodySua': ''}]
    with tempfile.TemporaryDirectory() as t:
        f = os.path.join(t, 'duyet.xlsx')
        de_xuat_tu_mau.ghi(f, bang)
        try:
            tu699.chuyen(NGUON_699, tu_mau=f)
        except ValueError as e:
            assert 'TU-699:999' in str(e)
            return
    raise AssertionError('phải báo mã không tồn tại')


@ca('soát tử/mẫu 3: ghi TU-699 khi CHƯA có file duyệt thì thông báo rõ')
def _():
    _can_699()
    import chay_tat_ca
    with tempfile.TemporaryDirectory() as t:
        tb = chay_tat_ca.ghi_tu699(NGUON_699, os.path.join(t, 'TU-699.xlsx'), os.path.join(t, 'khong-co.xlsx'))
    assert 'CHƯA' in tb and 'tử số' in tb, tb



# ---------- Giai đoạn 2a: file nhiệm vụ do Claude lập ----------
@ca('nhiệm vụ: quy đổi hạn, bung và tách đơn vị, ghi và kiểm tra')
def _():
    import nhiem_vu_mau as nv
    q = nv.quy_doi_thoi_han
    assert q('Quý II/2026') == ('2026-06-30', ''), q('Quý II/2026')
    assert q('Trước ngày 15/3/2026') == ('2026-03-15', ''), q('Trước ngày 15/3/2026')
    assert q('15/3/2026') == ('2026-03-15', '')
    assert q('Tháng 2/2028') == ('2028-02-29', ''), q('Tháng 2/2028')
    assert q('6 tháng đầu năm 2026') == ('2026-06-30', '')
    assert q('Năm 2026') == ('2026-12-31', '')
    assert q('Thường xuyên', '2026-12-31') == ('2026-12-31', 'Quý')
    assert q('Hằng tháng', '2026-12-31') == ('2026-12-31', 'Tháng')
    assert q('Hàng quý', '') == ('', 'Quý')
    assert q('Hằng năm', '2030-12-31') == ('2030-12-31', 'Năm')
    assert q('Giai đoạn 2026–2030') == ('2030-12-31', ''), q('Giai đoạn 2026–2030')
    assert q('Khi có yêu cầu') == ('', '')

    dv = nv.don_vi_gieo()
    ma, gc = nv.bung_don_vi('UBND các ấp', dv)
    assert len(ma) == 11 and all(m.startswith('AP') for m in ma), ma
    assert nv.bung_don_vi('Các ấp', dv)[0] == ma
    assert nv.bung_don_vi('Các phòng chuyên môn', dv)[0] == ['DV01', 'DV02', 'DV03']
    assert nv.bung_don_vi('Phòng KT; Phòng VH-XH', dv)[0] == ['DV02', 'DV03']
    assert nv.bung_don_vi('Văn phòng HĐND và UBND xã', dv)[0] == ['DV01'], nv.bung_don_vi('Văn phòng HĐND và UBND xã', dv)
    assert nv.bung_don_vi('Công an xã', dv)[0] == ['DV08']
    assert nv.bung_don_vi('TTPVHCC', dv)[0] == ['DV04']
    assert nv.bung_don_vi('Trung tâm Phục vụ hành chính công', dv)[0] == ['DV04']
    th = nv.bung_don_vi('Các trường học', dv)[0]
    assert len(th) == 16 and all(m.startswith('TH') for m in th), th
    ma, gc = nv.bung_don_vi('Các cơ quan, đơn vị', dv)
    assert ma == [] and gc, (ma, gc)
    ma, gc = nv.bung_don_vi('Phòng Không Có', dv)
    assert ma == [] and 'Chưa khớp' in gc, (ma, gc)

    dong = {'sttTrongVanBan': '5', 'tenNhiemVu': 'Tuyên truyền chuyển đổi số', 'linhVucThucHien': 'CDS',
            'coQuanChuTri': 'UBND các ấp', 'coQuanPhoiHop': 'PVHXH; Lộc An', 'sanPhamDauRa': 'Báo cáo', 'thoiHanThucHien': '2026-12-31'}
    tach = nv.tach_dong(dong, dv)
    assert [d['sttTrongVanBan'] for d in tach] == ['5' + c for c in 'abcdefghijk'], [d['sttTrongVanBan'] for d in tach]
    assert len({d['coQuanChuTri'] for d in tach}) == 11
    for d in tach:
        assert d['coQuanChuTri'] not in [x.strip() for x in d['coQuanPhoiHop'].split(',')], d
        assert d['tenNhiemVu'] == dong['tenNhiemVu'] and d['thoiHanThucHien'] == '2026-12-31'
    assert nv.hau_to(26) == 'aa' and nv.hau_to(27) == 'ab'
    mot = nv.tach_dong(dict(dong, coQuanChuTri='Phòng KT'), dv)
    assert len(mot) == 1 and mot[0]['sttTrongVanBan'] == '5'
    khong = nv.tach_dong(dict(dong, coQuanChuTri='Các cơ quan, đơn vị'), dv)
    assert len(khong) == 1 and khong[0]['ghiChuClaude'], khong

    vb = {'soKyHieu': '92/KH-UBND', 'ngayBanHanh': '15/03/2026', 'trichYeu': 'Kế hoạch chuyển đổi số năm 2026', 'maChuongTrinh': 'KH92'}
    ba = [{'sttTrongVanBan': str(i + 1), 'tenNhiemVu': 'Nhiệm vụ ' + str(i + 1), 'linhVucThucHien': 'CDS', 'coQuanChuTri': 'VP',
           'coQuanPhoiHop': 'PKT', 'sanPhamDauRa': 'Báo cáo', 'thoiHanThucHien': '2026-12-31'} for i in range(3)]
    with tempfile.TemporaryDirectory() as t:
        f = os.path.join(t, 'nv.xlsx')
        nv.ghi(f, vb, ba + [{'sttTrongVanBan': '01', 'tenNhiemVu': 'Giữ số 0', 'linhVucThucHien': 'CDS', 'coQuanChuTri': 'VP'}])
        wb = openpyxl.load_workbook(f)
        assert wb.sheetnames == ['VanBan', 'NhiemVu', 'HuongDan'], wb.sheetnames
        ws = wb['NhiemVu']
        assert [c.value for c in ws[1]] == nv.cot()['COT_NHIEM_VU'], [c.value for c in ws[1]]
        assert ws.cell(6, 1).value == '01' and ws.cell(6, 1).number_format == '@'
        assert [c.value for c in wb['VanBan'][1]] == nv.cot()['COT_VAN_BAN']
    kq = nv.kiem_tra(vb, ba)
    assert kq['loi'] == [], kq['loi']
    kq = nv.kiem_tra(vb, ba + [dict(ba[0], sttTrongVanBan='4', coQuanChuTri='DV99')])
    assert any(l['ma'] == 'L3' and l['dong'] == 4 for l in kq['loi']), kq['loi']



@ca('nhiệm vụ: bộ file nghiệm thu 2a — lỗi đúng dòng 5 và 9, bản sửa sạch, bản bỏ 1 dòng, bản các ấp 11 dòng')
def _():
    import nhiem_vu_mau as nv
    with tempfile.TemporaryDirectory() as t:
        ds = nv.lap_mau_nghiem_thu(t)
        assert sorted(os.path.basename(f) for f in ds) == sorted(['nghiem-thu-20-co-loi.xlsx', 'nghiem-thu-20.xlsx', 'nghiem-thu-20-sua.xlsx', 'nghiem-thu-cac-ap.xlsx']), ds

        def doc(ten):
            wb = openpyxl.load_workbook(os.path.join(t, ten))
            def sh(n):
                h = list(wb[n].iter_rows(values_only=True))
                return [{k: ('' if r[j] is None else str(r[j])) for j, k in enumerate(h[0])} for r in h[2:] if any(r)]
            return sh('VanBan')[0], sh('NhiemVu')
        vb, d = doc('nghiem-thu-20-co-loi.xlsx')
        assert len(d) == 20 and all(r['tenNhiemVu'].startswith('[Thử]') for r in d)
        kq = nv.kiem_tra(vb, d)
        assert sorted((l['dongExcel'], l['ma']) for l in kq['loi']) == [(5, 'L3'), (9, 'L5')], kq['loi']
        vb, d = doc('nghiem-thu-20.xlsx')
        assert len(d) == 20 and nv.kiem_tra(vb, d)['loi'] == []
        assert any(r['chuKyHan'] == 'Quý' and r['thoiHanGoc'] == 'Hằng quý' for r in d)
        vb2, d2 = doc('nghiem-thu-20-sua.xlsx')
        assert vb2 == vb and len(d2) == 19 and nv.kiem_tra(vb2, d2)['loi'] == []
        khac = [r for r in d2 if r != next(x for x in d if x['sttTrongVanBan'] == r['sttTrongVanBan'])]
        assert len(khac) == 1 and khac[0]['thoiHanThucHien'] != '', khac
        vb3, d3 = doc('nghiem-thu-cac-ap.xlsx')
        assert [r['sttTrongVanBan'] for r in d3] == ['5' + c for c in 'abcdefghijk'] and nv.kiem_tra(vb3, d3)['loi'] == []



@ca('soát I3: quy đổi thời hạn viết kiểu văn bản hành chính, không đoán bừa khi có nhiều ngày hoặc chữ "năm" lẫn trong câu')
def _():
    import nhiem_vu_mau as nv
    q = nv.quy_doi_thoi_han
    for vao, ra in (('Trước ngày 30 tháng 6 năm 2026', '2026-06-30'), ('ngày 15 tháng 3 năm 2026', '2026-03-15'),
                    ('Tháng 6 năm 2026', '2026-06-30'), ('Hoàn thành trong tháng 6 năm 2026', '2026-06-30'),
                    ('Trong năm 2026', '2026-12-31'), ('Cuối năm 2026', '2026-12-31'), ('Đến hết năm 2026', '2026-12-31'),
                    ('Năm 2026', '2026-12-31'), ('Quý II năm 2026', '2026-06-30')):
        assert q(vao) == (ra, ''), (vao, q(vao))
    for vao in ('30/6/2026 và 31/12/2026', 'Năm học 2026-2027', 'Theo tiến độ dự án năm 2026 của tỉnh', 'Ngày 31 tháng 2 năm 2026'):
        assert q(vao) == ('', ''), (vao, q(vao))


@ca('soát I2: tự kiểm tra của script báo giá trị chọn sai (mức độ ưu tiên, cấp ban hành) như hệ thống')
def _():
    import nhiem_vu_mau as nv
    vb = {'soKyHieu': '92/KH-UBND', 'ngayBanHanh': '15/03/2026', 'trichYeu': 'Kế hoạch', 'capBanHanh': 'UBND xã'}
    d = [{'sttTrongVanBan': '1', 'tenNhiemVu': 'A', 'linhVucThucHien': 'CDS', 'coQuanChuTri': 'VP', 'coQuanPhoiHop': 'PKT',
          'sanPhamDauRa': 'BC', 'thoiHanThucHien': '2026-12-31', 'mucDoUuTien': 'Rất cao'}]
    kq = nv.kiem_tra(vb, d)
    assert sorted((l['dong'], l['ma'], l['khoa']) for l in kq['loi']) == [(0, 'L9', 'capBanHanh'), (1, 'L7', 'mucDoUuTien')], kq['loi']


if __name__ == '__main__':
    for f in DS_CA:
        f()
    loi = 0
    for ten, kq, ct in KET_QUA:
        print('%-7s %s%s' % (kq, ten, (' — ' + ct) if ct else ''))
        loi += kq == 'LỖI'
    print('\n%d ca: %d đạt, %d bỏ qua, %d lỗi' % (len(KET_QUA), sum(k == 'ĐẠT' for _, k, _ in KET_QUA),
                                             sum(k == 'BỎ QUA' for _, k, _ in KET_QUA), loi))
    sys.exit(1 if loi else 0)
