# File nhiệm vụ thử (nghiệm thu giai đoạn 2a)

Dữ liệu **tự tạo**, không lấy từ văn bản thật. Văn bản giả `01/KH-THU`, `02/KH-THU`; tên nhiệm vụ bắt đầu bằng "[Thử]". Dùng theo tài liệu `docs/van-hanh/09-nghiem-thu-giai-doan-2a.md`.

| File | Dùng ở mục | Nội dung |
|---|---|---|
| `nghiem-thu-20-co-loi.xlsx` | 1 | 20 nhiệm vụ; dòng Excel 5 có đơn vị lạ (L3), dòng 9 có chủ trì nằm trong phối hợp (L5) |
| `nghiem-thu-20.xlsx` | 1, 7 | Bản đã sửa, không lỗi; có một nhiệm vụ "Hằng quý" (chu kỳ Quý, theo dõi đến 31/12/2030) |
| `nghiem-thu-20-sua.xlsx` | 2 | Đổi thời hạn STT 3, bỏ STT 20 |
| `nghiem-thu-cac-ap.xlsx` | 6 | Một dòng chủ trì "UBND các ấp" đã tách thành 11 dòng 5a…5k |

Sinh lại bằng lệnh (chạy ở thư mục gốc `httd3`):

```bash
python3 -I scripts/chuyen-doi/nhiem_vu_mau.py --mau-nghiem-thu data/nhiem-vu
```
