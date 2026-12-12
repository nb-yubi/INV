# Ẩn nút “Làm mới giá” ở các kênh không phải cổ phiếu

- **Thời gian:** 2026-12-12 11:24
- **Loại:** Điều chỉnh UI
- **Tệp liên quan:** `static/ledger.js`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> Tiết kiệm, Chứng chỉ quỹ, Tự động sinh lời và Tiền mặt không cần nút "Làm mới giá"

## 1. Nội dung hiện tại (trước khi sửa)

Nút nằm cố định trong thanh lọc và luôn hiện ở mọi kênh:

```html
<!-- templates/sodautu.html -->
<button class="btn btn--ghost btn--sm" type="button" id="refresh-prices-btn">Làm mới giá</button>
```

```javascript
// static/ledger.js — renderBang()
function renderBang() {
  capNhatNutThem();
  var ds = locVaSapXep();
  ...
}
```

## 2. Nội dung sau khi sửa

```javascript
// static/ledger.js
/* Nút "Làm mới giá" chỉ có ý nghĩa với cổ phiếu. */
function capNhatNutGiaMoi() {
  var nut = $('#refresh-prices-btn');
  if (!nut) return;
  nut.hidden = !(state.cat === '' || state.cat === 'Cổ phiếu');
}
```

```javascript
// static/ledger.js — renderBang()
function renderBang() {
  capNhatNutThem();
  capNhatNutGiaMoi();
  var ds = locVaSapXep();
  ...
}
```

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Tất cả tài sản | Có nút | Có nút (vẫn có cổ phiếu trong danh sách) |
| Cổ phiếu | Có nút | Có nút |
| Tiết kiệm | Có nút | Ẩn |
| Chứng chỉ quỹ | Có nút | Ẩn |
| Tự động sinh lời | Có nút | Ẩn |
| Tiền mặt | Có nút | Ẩn |

## 4. Kiểm chứng

Chạy giao diện bằng trình duyệt headless và lần lượt chọn từng kênh:

| Kênh | Nút bị ẩn? |
|---|---|
| Tất cả tài sản | Không |
| Cổ phiếu | Không |
| Tiết kiệm | Có |
| Chứng chỉ quỹ | Có |
| Tự động sinh lời | Có |
| Tiền mặt | Có |
| Quay lại Tất cả tài sản | Không |

Không có lỗi console, không có request lỗi.

## 5. Ghi chú / việc còn lại

- Báo cáo lời lỗ cổ phiếu (`baocaoloilocophieu.html`) vẫn giữ nút “Làm mới giá” vì trang đó chỉ có cổ phiếu.
- Cần tải lại trang (Ctrl + F5) để nhận JS mới.
