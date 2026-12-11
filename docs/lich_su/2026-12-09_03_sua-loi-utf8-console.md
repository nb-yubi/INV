# Sửa lỗi in tiếng Việt (UnicodeEncodeError cp950)

- **Thời gian:** 2026-12-09 11:00 *(ghi bổ sung 2026-12-10, giờ ước lượng)*
- **Loại:** Sửa lỗi
- **Tệp liên quan:** `db_connection.py`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> thêm vô giúp tôi

## 1. Nội dung hiện tại (trước khi sửa)

```python
import os
from supabase import create_client, Client
```

Chạy trực tiếp tệp thì chết ngay ở dòng `print()` tiếng Việt:

```
UnicodeEncodeError: 'cp950' codec can't encode character '\u0110' in position 0
```

Nguyên nhân: console Windows dùng codepage **cp950** (Trung văn) nên không in được chữ "Đ".

## 2. Nội dung sau khi sửa

```python
import os
import sys

# Console Windows đôi khi dùng codepage không hỗ trợ tiếng Việt (vd cp950) -> ép UTF-8 để print không lỗi.
for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):
        pass

from supabase import create_client, Client
```

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Encoding stdout/stderr | theo codepage hệ thống (cp950) | ép UTF-8, `errors="replace"` |
| Chạy `python db_connection.py` | crash ở `print()` | chạy bình thường |
| Cần `$env:PYTHONIOENCODING="utf-8"` | Có | Không cần nữa |

## 4. Kiểm chứng

Chạy lại không set biến môi trường:

```
Đang kiểm tra kết nối đến Supabase...
Kết nối OK! Bảng TAIKHOAN có 1 dòng
```

## 5. Ghi chú / việc còn lại

- Khi chạy qua Flask/Jupyter hoặc ghi log ra tệp, vẫn nên set `PYTHONIOENCODING=utf-8` trong
  tệp `.bat` khởi chạy. Đã áp dụng điều này trong `run_web.bat`.
- *2026-12-10 15:12:* quy tắc ghi nhận lịch sử đã được thêm vào `AGENTS.md` — xem
  [mục 9](2026-12-10_04_them-quy-tac-ghi-nhan.md).
