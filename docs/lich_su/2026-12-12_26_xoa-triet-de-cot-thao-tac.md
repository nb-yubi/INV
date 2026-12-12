# Xóa triệt để cột Thao tác

- **Thời gian:** 2026-12-12 15:34
- **Loại:** Điều chỉnh UI
- **Tệp liên quan:** `templates/sodautu.html`, `static/ledger.js`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> ý là bỏ luôn cột này

## 1. Nội dung hiện tại (trước khi sửa)

Cột Thao tác vẫn còn vùng trống và cấu trúc footer chưa loại bỏ hoàn toàn tại menu
Tất cả tài sản.

## 2. Nội dung sau khi sửa

```javascript
function capNhatCotThaoTac() {
  var cot = $('#ledger-actions-col');
  var dau = $('#ledger-actions-header');
  var chan = $('#ledger-footer-tail');
  var an = !state.cat;
  if (cot) cot.style.display = an ? 'none' : '';
  if (dau) dau.style.display = an ? 'none' : '';
  if (chan) chan.colSpan = an ? 1 : 2;
  if (an && state.editingId) state.editingId = null;
}
```

```html
<td id="ledger-footer-tail" colspan="2"></td>
```

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Menu Tất cả tài sản | Còn vùng cột Thao tác và ô trống | Cột hoàn toàn không hiển thị |
| Footer bảng | Luôn dùng hai ô trống cuối | Tự điều chỉnh theo số cột hiện có |
| Menu kênh cụ thể | Không thay đổi | Cột Thao tác tiếp tục hiển thị |

## 4. Kiểm chứng

Đã kiểm tra cấu trúc bảng và JavaScript điều khiển cột.

## 5. Ghi chú / việc còn lại

Cần tải lại trang bằng Ctrl+F5 để nhận thay đổi mới.
