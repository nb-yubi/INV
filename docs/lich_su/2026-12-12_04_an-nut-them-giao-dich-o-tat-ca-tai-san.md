# Ẩn nút “Thêm giao dịch” ở menu Tất cả tài sản

- **Thời gian:** 2026-12-12 11:06
- **Loại:** Điều chỉnh UI
- **Tệp liên quan:** `templates/sodautu.html`, `static/ledger.js`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> menu Tất cả tài sản loại bỏ nút "Thêm giao dịch", nút này chỉ được thao tác ở menu Cổ phiếu/Tiết keiekm, Chứng chỉ quỹ, Tự động sinh lời và Tiền mặt

## 1. Nội dung hiện tại (trước khi sửa)

Nút luôn hiển thị ở mọi bộ lọc:

```html
<!-- templates/sodautu.html -->
<button class="btn btn--primary" id="toggle-add-btn" type="button">+ Thêm giao dịch</button>
```

```javascript
// static/ledger.js — khi bấm vào menu kênh đầu tư
state.cat = nut.dataset.cat;
$$('[data-cat]', $('#rail-categories')).forEach(function (x) { x.classList.toggle('is-active', x === nut); });
dongRail();
renderBang();
```

Form thêm mới luôn mặc định là Cổ phiếu, kể cả khi đang ở kênh khác.

## 2. Nội dung sau khi sửa

```html
<!-- templates/sodautu.html: mặc định ẩn, JS sẽ hiện khi chọn kênh cụ thể -->
<button class="btn btn--primary" id="toggle-add-btn" type="button" hidden>+ Thêm giao dịch</button>
```

```javascript
// static/ledger.js — chỉ hiện nút khi đã chọn một kênh cụ thể
function capNhatNutThem() {
  var nut = $('#toggle-add-btn');
  if (!nut) return;
  var choPhep = !!state.cat;
  nut.hidden = !choPhep;
  if (!choPhep && !$('#inline-add-panel').hidden) dongFormThem();
}

function renderBang() {
  capNhatNutThem();
  ...
}
```

```javascript
// static/ledger.js — đổi menu thì đóng form đang mở
state.cat = nut.dataset.cat;
...
if (!$('#inline-add-panel').hidden) dongFormThem();
renderBang();
```

```javascript
// static/ledger.js — form thêm mới lấy đúng kênh đang chọn
function moFormThem(preset) {
  var macDinh = Object.assign({
    tx_date: homNayISO(), category: state.cat || 'Cổ phiếu', action: '', use_cash: false
  }, preset || {});
  if (!macDinh.action) macDinh.action = hanhDongCua(macDinh.category)[0] || '';
  ...
}
```

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Menu Tất cả tài sản | Có nút Thêm giao dịch | Ẩn nút |
| Menu Cổ phiếu | Có nút | Hiện nút, form mặc định Cổ phiếu · Mua |
| Menu Tiết kiệm | Có nút | Hiện nút, form mặc định Tiết kiệm · Gửi mới |
| Menu Chứng chỉ quỹ / Tự động sinh lời / Tiền mặt | Có nút | Hiện nút, form theo đúng kênh |
| Form đang mở khi đổi menu | Giữ nguyên | Tự đóng |
| Chưa có dữ liệu | Tự mở form ở Tất cả tài sản | Chỉ tự mở khi đang ở kênh cụ thể |

## 4. Kiểm chứng

Chạy giao diện bằng trình duyệt headless:

- Ở “Tất cả tài sản”: nút **Thêm giao dịch** ẩn.
- Chọn “Cổ phiếu”: nút hiện; bấm vào form có `Cổ phiếu` + `Mua`.
- Chuyển sang “Tiết kiệm”: form đang mở tự đóng; bấm thêm có `Tiết kiệm` + `Gửi mới`.
- Chuyển lại “Tất cả tài sản”: nút ẩn, form đóng.
- Không có lỗi console, không có request lỗi.

## 5. Ghi chú / việc còn lại

- Hai nút **Nạp tiền** / **Rút tiền** trên dải tiền mặt vẫn hoạt động độc lập.
- Cần tải lại trang (Ctrl + F5) để nhận JS mới.
