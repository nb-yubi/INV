# Sửa tên menu Chi tiêu và Báo cáo

- **Thời gian:** 2026-12-12 15:41
- **Loại:** Điều chỉnh UI
- **Tệp liên quan:** `templates/sodautu.html`, `templates/quanlydongtien.html`, `templates/quanlychitieu.html`, `templates/baocaoloilocophieu.html`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> menu "Quản Lý chi tiêu" sửa thành "Chi Tiêu"
> menu "BÁO CÁO & QUẢN LÝ" sửa thành "BÁO CÁO"

## 1. Nội dung hiện tại (trước khi sửa)

```html
<a class="rail__link" href="{{ url_for('chitieu.trang_chu') }}">Quản lý chi tiêu <span aria-hidden="true">→</span></a>
<div class="rail__label">Báo cáo &amp; quản lý</div>
```

## 2. Nội dung sau khi sửa

```html
<a class="rail__link" href="{{ url_for('chitieu.trang_chu') }}">Chi tiêu <span aria-hidden="true">→</span></a>
<div class="rail__label">Báo cáo</div>
```

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Tên menu chi tiêu | `Quản lý chi tiêu` | `Chi tiêu` |
| Nhãn nhóm báo cáo | `Báo cáo & quản lý` | `Báo cáo` |

## 4. Kiểm chứng

Đã kiểm tra các tên menu trong bốn template thanh điều hướng.

## 5. Ghi chú / việc còn lại

Chỉ đổi tên hiển thị menu; tiêu đề trang Quản lý chi tiêu và logic điều hướng không thay đổi.
