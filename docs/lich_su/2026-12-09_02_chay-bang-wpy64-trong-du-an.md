# Chạy thử bằng Python trong thư mục dự án

- **Thời gian:** 2026-12-09 10:50 *(ghi bổ sung 2026-12-10, giờ ước lượng)*
- **Loại:** Cấu hình môi trường
- **Tệp liên quan:** `WPy64-3.13.12.0/`, `db_connection.py`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> bạn dùng D:\00.NB\INV\WPy64-3.13.12.0 này nha

## 1. Nội dung hiện tại (trước khi sửa)

Trước đó dùng nhầm Python ngoài dự án: `D:\AAAAAAAAAA_WinPython\WPy64-3.13.12.0\python\python.exe`
— thiếu gói `supabase`, nên không chạy được `db_connection.py`.

## 2. Nội dung sau khi sửa

Dùng Python nằm ngay trong dự án:

```powershell
cd D:\00.NB\INV
.\WPy64-3.13.12.0\python\python.exe db_connection.py
```

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Python dùng để chạy | `D:\AAAAAAAAAA_WinPython\...` (thiếu `supabase`) | `D:\00.NB\INV\WPy64-3.13.12.0\python\python.exe` |
| Gói `supabase` | ModuleNotFoundError | có sẵn 2.31.0 |
| Kết quả | Lỗi import | Đọc được bảng, in ra 1 dòng |

## 4. Kiểm chứng

```
Đang kiểm tra kết nối đến Supabase...
Kết nối OK! Bảng TAIKHOAN có 1 dòng
```

## 5. Ghi chú / việc còn lại

- Python 3.13.12, `flask 3.1.3`, `supabase 2.31.0`, `requests 2.34.2` đều có sẵn trong bộ này.
