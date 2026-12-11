# Hướng dẫn chạy web ở đâu

- **Thời gian:** 2026-12-09 11:30 *(ghi bổ sung 2026-12-10, giờ ước lượng)*
- **Loại:** Hướng dẫn
- **Tệp liên quan:** `run_web.bat`, `app.py`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> TAIKHOAN cd D:\00.NB\INV
> .\WPy64-3.13.12.0\python\python.exe app.py
> tôi chạy lệnh này ở đâu?

## 1. Nội dung hiện tại (trước khi sửa)

Không có thay đổi mã nguồn. Chỉ giải thích cách chạy.

## 2. Nội dung sau khi sửa

Hai cách chạy:

1. **Bấm đúp** `D:\00.NB\INV\run_web.bat`.
2. **PowerShell:**

```powershell
cd D:\00.NB\INV
.\WPy64-3.13.12.0\python\python.exe app.py
```

Sau đó mở `http://127.0.0.1:5000`.

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Cách khởi chạy | chỉ gõ lệnh | thêm `run_web.bat` bấm đúp, có set `PYTHONIOENCODING=utf-8` |

## 4. Kiểm chứng

- `run_web.bat` chạy được, in "Mở http://127.0.0.1:5000 trên trình duyệt".

## 5. Ghi chú / việc còn lại

- Nếu cổng 5000 bận: đóng cửa sổ PowerShell cũ, hoặc đổi `port=5000` ở cuối `app.py`.
