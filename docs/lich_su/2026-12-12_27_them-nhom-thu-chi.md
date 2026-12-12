# Thêm nhóm Thu chi vào thanh điều hướng

- **Thời gian:** 2026-12-12 15:39
- **Loại:** Điều chỉnh UI
- **Tệp liên quan:** `templates/sodautu.html`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> Thêm tên menu THU CHI phía trên menu Tiền Mặt, đồng thời di chuyển Quản Lý Chi Tiêu để sau menu Tiền Mặt

## 1. Nội dung hiện tại (trước khi sửa)

```html
      <button class="rail__item" type="button" data-cat="Tự động sinh lời">
        <span>Tự động sinh lời</span><span class="rail__count" data-count="Tự động sinh lời">0</span>
      </button>
      <button class="rail__item" type="button" data-cat="Tiền mặt">
        <span>Tiền mặt</span><span class="rail__count" data-count="Tiền mặt">0</span>
      </button>
    </nav>

    <div class="rail__group">
      <div class="rail__label">Báo cáo &amp; quản lý</div>
      <a class="rail__link" href="{{ url_for('sodautu.bao_cao_loi_lo') }}">Báo cáo lời lỗ CP <span aria-hidden="true">↗</span></a>
      <a class="rail__link" href="{{ url_for('cash.trang_chu') }}">Quản lý dòng tiền <span aria-hidden="true">→</span></a>
      <a class="rail__link" href="{{ url_for('chitieu.trang_chu') }}">Quản lý chi tiêu <span aria-hidden="true">↗</span></a>
    </div>
```

## 2. Nội dung sau khi sửa

```html
      <button class="rail__item" type="button" data-cat="Tự động sinh lời">
        <span>Tự động sinh lời</span><span class="rail__count" data-count="Tự động sinh lời">0</span>
      </button>
      <div class="rail__label">Thu chi</div>
      <button class="rail__item" type="button" data-cat="Tiền mặt">
        <span>Tiền mặt</span><span class="rail__count" data-count="Tiền mặt">0</span>
      </button>
      <a class="rail__link" href="{{ url_for('chitieu.trang_chu') }}">Quản lý chi tiêu <span aria-hidden="true">↗</span></a>
    </nav>

    <div class="rail__group">
      <div class="rail__label">Báo cáo &amp; quản lý</div>
      <a class="rail__link" href="{{ url_for('sodautu.bao_cao_loi_lo') }}">Báo cáo lời lỗ CP <span aria-hidden="true">↗</span></a>
      <a class="rail__link" href="{{ url_for('cash.trang_chu') }}">Quản lý dòng tiền <span aria-hidden="true">→</span></a>
    </div>
```

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Nhóm Thu chi | Chưa có | Thêm nhãn `Thu chi` phía trên `Tiền mặt` |
| Vị trí Quản lý chi tiêu | Trong nhóm `Báo cáo & quản lý` | Ngay sau `Tiền mặt`, trong cùng nhóm kênh/thu chi |
| Chức năng lọc Tiền mặt | Giữ nguyên | Không thay đổi |
| Liên kết Quản lý chi tiêu | Giữ nguyên | Không thay đổi |

## 4. Kiểm chứng

Đã kiểm tra thứ tự HTML trong `templates/sodautu.html`.

## 5. Ghi chú / việc còn lại

Cần tải lại trang bằng Ctrl+F5 để nhận thay đổi giao diện mới.
