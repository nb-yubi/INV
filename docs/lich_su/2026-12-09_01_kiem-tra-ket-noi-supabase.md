# Kiểm tra kết nối Supabase của `db_connection.py`

- **Thời gian:** 2026-12-09 10:30 *(ghi bổ sung 2026-12-10, giờ ước lượng)*
- **Loại:** Kiểm tra
- **Tệp liên quan:** `db_connection.py`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> bạn kiểm tra xem file db_connection.py có kết nối được đến db không giúp tôi

## 1. Nội dung hiện tại (trước khi sửa)

`db_connection.py` (83 dòng) dùng `supabase.create_client`, tạo client 1 lần, có 4 hàm dùng chung:
`fetch_all`, `insert_row`, `update_row`, `delete_row`, và khối `__main__` đọc bảng `TAIKHOAN`.

```python
SUPABASE_URL = os.getenv("SUPABASE_URL", "https://yizfbtbsfhkuxitjlomn.supabase.co")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "sb_publishable_8FOmhSxm_DsVxQxbVhafWg_vq-8DmWd")
```

## 2. Nội dung sau khi sửa

**Không sửa gì.** Chỉ kiểm tra.

## 3. Kết quả kiểm tra

| Hạng mục | Kết quả |
|---|---|
| `GET /rest/v1/TAIKHOAN?select=*&limit=2` | HTTP 200 |
| URL + key trong tệp | Hợp lệ, đọc được dữ liệu |
| Python trên máy | `python`/`py` không có trong PATH (PATH trỏ `D:\WinPython\...` đã mất) |
| Python duy nhất còn dùng được | `D:\00.NB\INV\WPy64-3.13.12.0\python\python.exe` (3.13.12) — **thiếu gói `supabase`** |

Chạy thử tệp bằng Python đó → `ModuleNotFoundError: No module named 'supabase'`.

## 4. Kiểm chứng

- REST API trả 200 và dữ liệu bảng `TAIKHOAN`.
- Chạy `python db_connection.py` → lỗi import `supabase`.

## 5. Ghi chú / việc còn lại

- Đã hỏi người dùng có cài gói `supabase` không → **không cài**, chỉ cần kết quả kiểm tra.
- Phát hiện key hard-code trong mã nguồn → về sau đã chuyển sang `.env` (xem mục 2–3).
