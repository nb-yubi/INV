# Di chuyển menu Tất cả tài sản

- **Thời gian:** 2026-12-12 15:25
- **Loại:** Điều chỉnh UI
- **Tệp liên quan:** `templates/sodautu.html`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> Menu "Tất cả tài sản" bạn di chuyển để lên trên menu KÊNH ĐẦU TƯ giúp tôi

## 1. Nội dung hiện tại (trước khi sửa)

```html
    <nav class="rail__group" id="rail-categories">
      <div class="rail__label">Kênh đầu tư</div>
      <button class="rail__item is-active" type="button" data-cat="">
        <span>Tất cả tài sản</span><span class="rail__count" data-count="all">0</span>
      </button>
      <button class="rail__item" type="button" data-cat="Cổ phiếu">
```

## 2. Nội dung sau khi sửa

```html
    <nav class="rail__group" id="rail-categories">
      <button class="rail__item is-active" type="button" data-cat="">
        <span>Tất cả tài sản</span><span class="rail__count" data-count="all">0</span>
      </button>
      <div class="rail__label">Kênh đầu tư</div>
      <button class="rail__item" type="button" data-cat="Cổ phiếu">
```

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Vị trí menu | `Tất cả tài sản` nằm sau nhãn `Kênh đầu tư` | `Tất cả tài sản` nằm trước nhãn `Kênh đầu tư` |

## 4. Kiểm chứng

Đã kiểm tra đoạn HTML trong `templates/sodautu.html`; thứ tự menu đã được cập nhật.

## 5. Ghi chú / việc còn lại

Chỉ thay đổi thứ tự hiển thị; dữ liệu, bộ lọc và trạng thái active của menu không thay đổi.
