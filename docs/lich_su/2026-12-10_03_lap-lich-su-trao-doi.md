# Lập hệ thống ghi nhận lịch sử trao đổi

- **Thời gian:** 2026-12-10 15:04
- **Loại:** Tài liệu / Quy trình
- **Tệp liên quan:** `docs/lich_su/`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> những gì tôi yêu cầu bạn làm thì ghi nhận lại lịch sử trao đổi để sau này còn dể truy xuất khi có
> nhu cầu, mỗi UI tôi yêu cầu bạn điều chỉnh thì bạn ghi nhận thành một file, trong file ghi nhận đó
> có ghi nhận thời gian ,nội dung hiện tại và nội dung sau khi sửa

## 1. Nội dung hiện tại (trước khi sửa)

Không có bất kỳ bản ghi lịch sử nào. Muốn biết đã làm gì phải đọc lại toàn bộ hội thoại.

## 2. Nội dung sau khi sửa

Tạo thư mục `docs/lich_su/`:

```
docs/lich_su/
  README.md                                              quy ước + mẫu + mục lục
  2026-12-09_01_kiem-tra-ket-noi-supabase.md
  2026-12-09_02_chay-bang-wpy64-trong-du-an.md
  2026-12-09_03_sua-loi-utf8-console.md
  2026-12-09_04_ui-dang-nhap.md                          ← bản ghi UI mẫu, có trước/sau
  2026-12-09_05_huong-dan-chay-lenh.md
  2026-12-10_01_doc-cau-truc-table-va-doi-chieu-db.md
  2026-12-10_02_bo-pham-vi-taikhoan.md
  2026-12-10_03_lap-lich-su-trao-doi.md                  ← tệp này
```

### Quy ước áp dụng từ nay

- Mỗi yêu cầu → **một tệp riêng**, tên `YYYY-MM-DD_NN_slug.md`.
- Nội dung tệp luôn có: **thời gian**, **yêu cầu nguyên văn**, **nội dung hiện tại (trước khi sửa)**,
  **nội dung sau khi sửa**, **thay đổi chi tiết**, **kiểm chứng**, **việc còn lại**.
- Yêu cầu điều chỉnh UI: bắt buộc chép lại đoạn HTML/CSS cũ và mới để so sánh.
- Cuối mỗi lần làm xong: cập nhật **mục lục trong `README.md`**.
- Không sửa lại bản ghi cũ; chỉ thêm ghi chú ngày mới nếu trạng thái thay đổi.

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Nơi tra cứu lịch sử | chỉ có hội thoại | `docs/lich_su/` |
| Mỗi yêu cầu | không lưu | 1 tệp riêng, có thời gian |
| Trước/sau khi sửa UI | không có | cột/bảng so sánh cũ–mới |
| Mục lục | không có | `README.md` có bảng liên kết |
| Tìm kiếm | không có | `Select-String` theo từ khoá |

## 4. Kiểm chứng

- Đã tạo 8 tệp, mục lục liên kết đúng tên tệp.
- Đã kiểm tra đường dẫn trong bảng mục lục khớp với tệp thực tế.

## 5. Ghi chú / việc còn lại

- Giờ của các mục 1–7 là ước lượng (ghi bổ sung), đã đánh dấu rõ trong từng tệp và trong `README.md`.
- Đề xuất (chưa làm): thêm 1 quy tắc vào `AGENTS.md` để các phiên sau tự động tuân thủ.
