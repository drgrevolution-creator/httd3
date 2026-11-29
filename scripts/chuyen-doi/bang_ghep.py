"""Lập BẢNG GHÉP từ các cặp đề xuất ghép Mr. Nobody đã duyệt, để nạp vào màn "Ghép theo bảng".

Chạy từ thư mục gốc kho mã:  python3 -I scripts/chuyen-doi/bang_ghep.py

Quy tắc duyệt (Mr. Nobody, 29/11/2026):
- data/bo-chi-tieu/de-xuat-ghep-TT148.xlsx: đồng ý mọi cặp có điểm 1;
- data/rieng/de-xuat-ghep.xlsx (TU-699, nội bộ): đồng ý các cặp có điểm giống tên từ 0,88 đến 1;
- bỏ các cặp gộp số liệu khác bản chất (tám điều chỉnh): BO_CAP_TT148 (công khai) và data/rieng/bo-cap-ghep.json.

Các cặp được gom thành nhóm (thành phần liên thông); mỗi nhóm là một chỉ tiêu chuẩn. Dòng gốc là dòng của văn bản cao
nhất trong nhóm (UU_TIEN); mã chuẩn đặt theo mã dòng gốc (ma_chuan). File ra: data/rieng/bang-ghep.xlsx (KHÔNG đưa
lên kho công khai vì có dữ liệu TU-699).
"""
import json
import os
import re
import sys

import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill

THU_MUC = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, THU_MUC)
import de_xuat_ghep  # noqa: E402
import mau_chuan  # noqa: E402

GOC = os.path.dirname(os.path.dirname(THU_MUC))
UU_TIEN = ['LUAT-TK', 'TT148-TINH', 'TT13-BNV', 'TT45-BKHCN', 'TT148-XA', 'TU-699', 'CDS-HN']
RE_MA = re.compile(r'^[A-Za-z0-9._-]{2,30}$')   # như MaSo.RE_TU_NHAP trong hệ thống

# Tám điều chỉnh đã duyệt 29/11/2026 — phần chỉ gồm chỉ tiêu Trung ương (công khai). Một chỉ tiêu chuẩn chỉ chứa một
# dãy số liệu: bỏ cặp ghép chỉ tiêu gộp hai nội dung, số lượng với tỷ lệ, theo tháng với theo năm.
BO_CAP_TT148 = {frozenset(c) for c in (
    ('TT148-TINH:T0111', 'LUAT-TK:0111'), ('TT148-TINH:T0112', 'LUAT-TK:0111'),   # kết hôn
    ('TT148-TINH:T0113', 'LUAT-TK:0112'), ('TT148-TINH:T0114', 'LUAT-TK:0112'),   # ly hôn
    ('TT148-TINH:T1501', 'LUAT-TK:1601'), ('TT148-TINH:T1501', 'LUAT-TK:1602'),   # bác sĩ, giường bệnh
    ('TT148-TINH:T0704', 'LUAT-TK:0713'),                                          # BHXH: số người / tỷ lệ
    ('TT148-TINH:T0705', 'LUAT-TK:0714'), ('TT148-XA:X0316', 'TT148-TINH:T0705'),  # BHYT
    ('TT148-TINH:T0706', 'LUAT-TK:0715'),                                          # BHTN
    ('TT148-XA:X0318', 'TT148-TINH:T1704'),                                        # thu nhập: năm / tháng
)}

COT_BANG = [('maChiTieu', 'Mã chỉ tiêu chuẩn', 16), ('tenChiTieu', 'Tên chỉ tiêu chuẩn', 46), ('maTrongBo', 'Mã trong bộ', 20),
            ('vaiTro', 'Vai trò (Gốc / Ghép theo)', 14), ('tenNguyenVan', 'Tên chỉ tiêu trong bộ (chỉ để đọc)', 46),
            ('maBo', 'Bộ (chỉ để đọc)', 12), ('capDuLieu', 'Cấp dữ liệu (chỉ để đọc)', 14)]


def _cot(cot, khoa):
    return [k for k, _, _ in cot].index(khoa)


def _doc_cap(duong_dan, cot, chon):
    ws = openpyxl.load_workbook(duong_dan, data_only=True).active
    i, j, d = _cot(cot, 'maTrongBo'), _cot(cot, 'goiY'), _cot(cot, 'diem')
    ra = []
    for r in ws.iter_rows(min_row=2, values_only=True):
        if r[i] and r[j] and r[d] is not None and chon(float(r[d])):
            ra.append((str(r[i]).strip(), str(r[j]).strip()))
    return ra


def cap_da_duyet(duong_tt148, duong_699, nguong=0.88):
    """Các cặp đã duyệt: mọi cặp điểm 1 của TT148; cặp TU-699 có gợi ý và nguong <= điểm <= 1."""
    cap = _doc_cap(duong_tt148, de_xuat_ghep.COT_VAN_BAN, lambda x: x == 1)
    if duong_699:
        cap += _doc_cap(duong_699, de_xuat_ghep.COT, lambda x: nguong <= x <= 1)
    return cap


def doc_bo_cap(duong_json):
    """{"boCap": [[a, b], …]} → tập frozenset; thiếu file → tập rỗng."""
    if not duong_json or not os.path.exists(duong_json):
        return set()
    with open(duong_json, encoding='utf-8') as f:
        return {frozenset(c) for c in json.load(f).get('boCap', [])}


def _khoa(ma):
    bo = ma.split(':', 1)[0]
    return (UU_TIEN.index(bo) if bo in UU_TIEN else len(UU_TIEN), bo, ma)


def chon_goc(nhom):
    return min(nhom, key=_khoa)


def ma_chuan(ma_trong_bo):
    bo, ma_goc = ma_trong_bo.split(':', 1)
    ma = 'QG-' + ma_goc if bo == 'LUAT-TK' else (ma_goc if bo in ('TT148-TINH', 'TT148-XA') else ma_trong_bo.replace(':', '-'))
    if not RE_MA.match(ma):
        raise ValueError('Mã chỉ tiêu chuẩn không hợp lệ: %s (từ %s)' % (ma, ma_trong_bo))
    return ma


def lap_nhom(cap, bo_cap):
    """Gom các cặp (trừ cặp bị bỏ) thành nhóm liên thông; nhóm sắp theo ưu tiên, các nhóm sắp theo mã chuẩn."""
    cha = {}

    def tim(x):
        cha.setdefault(x, x)
        while cha[x] != x:
            cha[x] = cha[cha[x]]
            x = cha[x]
        return x
    for a, b in cap:
        if frozenset((a, b)) in bo_cap or a == b:
            continue
        cha[tim(a)] = tim(b)
    nhom = {}
    for x in list(cha):
        nhom.setdefault(tim(x), []).append(x)
    ra = [sorted(v, key=_khoa) for v in nhom.values()]
    return sorted(ra, key=lambda n: ma_chuan(chon_goc(n)))


def nhom_trung_bo(nhom):
    return [n for n in nhom if len({m.split(':', 1)[0] for m in n}) < len(n)]


def lap_bang(nhom, dong_theo_ma):
    bang = []
    for n in nhom:
        goc = chon_goc(n)
        if goc not in dong_theo_ma:
            raise ValueError('Không có dòng %s trong các file bộ chỉ tiêu' % goc)
        ma, ten = ma_chuan(goc), dong_theo_ma[goc]['tenNguyenVan']
        for m in [goc] + [x for x in n if x != goc]:
            d = dong_theo_ma.get(m)
            if d is None:
                raise ValueError('Không có dòng %s trong các file bộ chỉ tiêu' % m)
            bang.append({'maChiTieu': ma, 'tenChiTieu': ten, 'maTrongBo': m, 'vaiTro': 'Gốc' if m == goc else 'Ghép theo',
                         'tenNguyenVan': d['tenNguyenVan'], 'maBo': d['maBo'], 'capDuLieu': d.get('capDuLieu', '')})
    return bang


def ghi(duong_dan, bang):
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = 'BangGhep'
    for j, (k, ten, rong) in enumerate(COT_BANG, 1):
        ws.cell(1, j, k).number_format = '@'
        o = ws.cell(2, j, ten)
        o.font = Font(bold=True)
        o.fill = PatternFill('solid', fgColor='DDEBF7')
        o.alignment = Alignment(wrap_text=True, vertical='top')
        ws.column_dimensions[openpyxl.utils.get_column_letter(j)].width = rong
    for i, r in enumerate(bang, 3):
        for j, (k, _, _) in enumerate(COT_BANG, 1):
            o = ws.cell(i, j, r.get(k) or None)
            o.number_format = '@'
            o.alignment = Alignment(wrap_text=True, vertical='top')
    ws.freeze_panes = 'D3'
    hd = wb.create_sheet('HuongDan')
    for dong in ('Bảng ghép nội hàm — nạp ở màn Chỉ tiêu → "🔗 Ghép theo bảng" (chỉ Quản trị).',
                 'Dòng 1 là mã cột, KHÔNG sửa. Dữ liệu từ dòng 3. Mỗi mã chỉ tiêu chuẩn có đúng một dòng "Gốc".',
                 'Chỉ tiêu chuẩn lấy thông tin từ dòng Gốc; ô còn trống lấy từ các dòng "Ghép theo" (không ghi đè).',
                 'Ba cột cuối chỉ để đọc. Muốn bỏ một dòng khỏi nhóm: xóa cả dòng đó.'):
        hd.append([dong])
    hd.column_dimensions['A'].width = 110
    wb.save(duong_dan)


def main(argv):
    bo_ct, rieng = os.path.join(GOC, 'data', 'bo-chi-tieu'), os.path.join(GOC, 'data', 'rieng')
    tu699 = os.path.join(rieng, 'TU-699.xlsx')
    if not os.path.exists(tu699):
        print('Bỏ qua bảng ghép: không có ' + tu699)
        return 0
    cap = cap_da_duyet(os.path.join(bo_ct, 'de-xuat-ghep-TT148.xlsx'), os.path.join(rieng, 'de-xuat-ghep.xlsx'))
    nhom = lap_nhom(cap, BO_CAP_TT148 | doc_bo_cap(os.path.join(rieng, 'bo-cap-ghep.json')))
    trung = nhom_trung_bo(nhom)
    if trung:
        print('LỖI bảng ghép: %d nhóm có hai dòng cùng một bộ (cần bỏ cặp): %s' % (len(trung), '; '.join(', '.join(n) for n in trung)))
        return 1
    dong = {}
    for ma in ('LUAT-TK', 'TT148-TINH', 'TT13-BNV', 'TT45-BKHCN', 'TT148-XA'):
        for d in mau_chuan.doc_mau(os.path.join(bo_ct, ma + '.xlsx'))[1]:
            dong[d['maTrongBo']] = d
    for d in mau_chuan.doc_mau(tu699)[1]:
        dong[d['maTrongBo']] = d
    bang = lap_bang(nhom, dong)
    dich = os.path.join(rieng, 'bang-ghep.xlsx')
    ghi(dich, bang)
    print('Đã ghi bang-ghep.xlsx: %d chỉ tiêu chuẩn, %d dòng (%d nhóm có TU-699)'
          % (len(nhom), len(bang), sum(1 for n in nhom if any(m.startswith('TU-699:') for m in n))))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
