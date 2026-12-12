# Bỏ chức năng Thao tác ở menu Tất cả tài sản

- **Thời gian:** 2026-12-12 15:31
- **Loại:** Điều chỉnh UI
- **Tệp liên quan:** `templates/sodautu.html`, `static/ledger.js`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> menu"tất cả tài sản" bỏ chức năng "Thao Tác"

## 1. Nội dung hiện tại (trước khi sửa)

```html
<th class="ta-c">Thao tác</th>
```

```javascript
html += '<td><div class="actions">' +
  '<button data-sua="' + esc(r.id) + '" title="Sửa giao dịch">✎</button>' +
  '<button data-xoa="' + esc(r.id) + '" title="Xóa giao dịch">🗑</button>' +
  '</div></td>';
```

Phần Thao tác luôn được hiển thị cho mọi menu kênh, kể cả “Tất cả tài sản”.

## 2. Nội dung sau khi sửa

```html
<col id="ledger-actions-col" style="width:88px">
<th class="ta-c" id="ledger-actions-header">Thao tác</th>
```

```javascript
function capNhatCotThaoTac() {
  var cot = $('#ledger-actions-col');
  var dau = $('#ledger-actions-header');
  var an = !state.cat;
  if (cot) cot.hidden = an;
  if (dau) dau.hidden = an;
  if (an && state.editingId) state.editingId = null;
}

if (state.cat) {
  html += '<td><div class="actions">' +
    '<button data-sua="' + esc(r.id) + '" title="Sửa giao dịch">✎</button>' +
    '<button data-xoa="' + esc(r.id) + '" title="Xóa giao dịch">🗑</button>' +
    '</div></td>';
}
```

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Menu Tất cả tài sản | Hiển thị cột Thao tác và nút Sửa/Xóa | Ẩn cột Thao tác, không hiển thị nút Sửa/Xóa |
| Menu kênh cụ thể | Hiển thị cột Thao tác | Vẫn hiển thị đầy đủ nút Sửa/Xóa |

## 4. Kiểm chứng

Đã kiểm tra mã nguồn tại:

- `templates/sodautu.html`
- `static/ledger.js`

## 5. Ghi chú / việc còn lại

Cần tải lại trang bằng Ctrl+F5 để nhận thay đổi HTML/JavaScript mới.
