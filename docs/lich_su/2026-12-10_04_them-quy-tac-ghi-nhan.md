# Thêm quy tắc ghi nhận lịch sử vào `AGENTS.md`

- **Thời gian:** 2026-12-10 15:12
- **Loại:** Quy trình
- **Tệp liên quan:** `AGENTS.md`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> đồng ý

(Đồng ý với đề xuất thêm mục "Ghi nhận lịch sử" vào `AGENTS.md` để các phiên sau tự tuân thủ.)

## 1. Nội dung hiện tại (trước khi sửa)

`AGENTS.md` — 12 dòng:

```markdown
# Quy tắc chung

- Trả lời bằng tiếng Việt.
- Hiển thị lệnh và hỏi trước khi cài gói, tạo môi trường hoặc ghi tệp cho vnstock.
- Không hỏi, đọc, in hay lưu API key. Người dùng tự nhập khóa trong terminal của họ.
- Không khuyến nghị mua, bán hay giữ một mã chứng khoán.

# Đọc thêm khi cần

- Làm giao diện: đọc `DESIGN.md` và làm theo.
- Cài đặt, cập nhật, gỡ lỗi hoặc viết mã dùng `vnstock`: đọc `docs/vnstock.md` trước.
- Việc khác: không cần đọc `docs/vnstock.md`.
```

## 2. Nội dung sau khi sửa

`AGENTS.md` — thêm mục mới giữa "Quy tắc chung" và "Đọc thêm khi cần":

```markdown
# Ghi nhận lịch sử

- Mỗi yêu cầu của người dùng: tạo 1 tệp trong `docs/lich_su/` theo mẫu `YYYY-MM-DD_NN_slug.md`.
- Yêu cầu điều chỉnh UI phải ghi rõ thời gian, nội dung trước khi sửa và sau khi sửa (chép nguyên đoạn HTML/CSS cũ và mới).
- Làm xong: cập nhật mục lục trong `docs/lich_su/README.md`.
- Đọc `docs/lich_su/README.md` để biết quy ước và mẫu đầy đủ.
```

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| `AGENTS.md` | 12 dòng, 2 mục | 19 dòng, 3 mục |
| Quy tắc ghi lịch sử | chỉ nằm trong hội thoại | nằm trong `AGENTS.md`, mọi phiên đều đọc |
| Điểm vào tài liệu | không có | trỏ tới `docs/lich_su/README.md` |

## 4. Kiểm chứng

- Đã đọc lại `AGENTS.md`: nội dung cũ giữ nguyên, mục mới nằm đúng vị trí.
- `docs/lich_su/README.md` đã có quy ước + mẫu tương ứng.

## 5. Ghi chú / việc còn lại

- Không thay đổi mã nguồn, không ảnh hưởng chương trình.
