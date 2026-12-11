# Bỏ bảng `TAIKHOAN` khỏi phạm vi dự án

- **Thời gian:** 2026-12-10 15:00
- **Loại:** Phạm vi dự án
- **Tệp liên quan:** `app.py`, `auth.py`, `templates/login.html`, `templates/index.html`, `run_web.bat`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> bảng TAIKHOAN sử dụng ở project khác nên bạn không cần quan tâm nữa nha

## 1. Nội dung hiện tại (trước khi sửa)

- `db_connection.py` đã chuyển sang đọc `.env` và nối project mới `qleyhjemwvfpdqgkuwnc`.
- Project mới **không có bảng `TAIKHOAN`** → phần đăng nhập cũ sẽ lỗi khi bấm Đăng nhập.
- Bản ghi kết quả kiểm tra vẫn ghi "TAIKHOAN có 1 dòng" (theo project cũ) → gây hiểu nhầm.

## 2. Nội dung sau khi sửa

- Không sửa/xoá tệp nào.
- Chốt phạm vi: **không kiểm tra, không sửa, không phụ thuộc `TAIKHOAN`** trong dự án này.
- Ghi rõ trạng thái của phần đăng nhập: UI còn nguyên, nhưng sẽ không chạy được nếu thiếu bảng
  xác thực của project tương ứng.

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Bảng `TAIKHOAN` | trong phạm vi kiểm tra | ngoài phạm vi |
| Tệp đăng nhập | coi là "đang chạy được" | chỉ là UI mẫu, dùng lại khi có bảng xác thực |
| Xoá tệp | — | không xoá, chờ người dùng quyết định |

## 4. Kiểm chứng

- Đã xác nhận lại bằng REST: `TAIKHOAN` trả 404 `PGRST205` trên project mới.
- `investment_transactions` và các bảng mới đọc bình thường.

## 5. Ghi chú / việc còn lại

- Nếu người dùng muốn dọn: xoá `app.py`, `auth.py`, `templates/`, `static/favicon.svg`,
  `run_web.bat`, `.secret_key` — nhưng **chưa làm**, chờ yêu cầu.
- Người dùng sau đó tự nâng cấp `auth.py` sang bảng `login` + scrypt (xem `db/bao_mat_dang_nhap.sql`).
