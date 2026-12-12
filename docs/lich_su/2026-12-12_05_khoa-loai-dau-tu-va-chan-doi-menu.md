# Khóa loại đầu tư theo kênh và chặn chuyển menu khi đang thêm giao dịch

- **Thời gian:** 2026-12-12 11:12
- **Loại:** Điều chỉnh UI
- **Tệp liên quan:** `static/ledger.js`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> khi chọn menu nào thì mặc định loại đầu tư đó luôn và không cho user chọn lại, khi thêm mới ở menu nào thì user không thể click chọn sang menu khác trước khi nhấn nút lưu hay hủy bỏ, cần có thông báo nhắc nhở

## 1. Nội dung hiện tại (trước khi sửa)

Form thêm mới lấy đúng kênh đang chọn, nhưng ô **Loại đầu tư** vẫn cho phép
chọn lại tự do:

```javascript
// static/ledger.js — moFormThem()
$('#add-form').innerHTML = formHTML(macDinh, 'add');
$('#add-panel-title').textContent = 'Thêm giao dịch';
```

Đổi menu kênh đầu tư thì form đang mở bị đóng im lặng, không có cảnh báo:

```javascript
// static/ledger.js — bấm menu kênh
state.cat = nut.dataset.cat;
$$('[data-cat]', $('#rail-categories')).forEach(function (x) { x.classList.toggle('is-active', x === nut); });
dongRail();
if (!$('#inline-add-panel').hidden) dongFormThem();
renderBang();
```

## 2. Nội dung sau khi sửa

Ô **Loại đầu tư** bị khóa theo kênh đang chọn:

```javascript
// static/ledger.js — moFormThem()
$('#add-form').innerHTML = formHTML(macDinh, 'add');
// Khóa loại đầu tư theo kênh đang chọn — chỉ đổi được bằng cách Hủy và chọn kênh khác.
var chonLoai = $('#add-form [data-f="category"]');
if (chonLoai) {
  chonLoai.disabled = true;
  chonLoai.title = 'Đang thêm theo kênh ' + macDinh.category + '. Hãy Lưu hoặc Hủy để đổi kênh.';
}
$('#add-panel-title').textContent = 'Thêm giao dịch';
```

Chặn đổi menu khi form đang mở và hiện thông báo nhắc nhở:

```javascript
// static/ledger.js
function dangMoFormThem() {
  return !$('#inline-add-panel').hidden;
}

function nhacLuuTruocKhiDoi() {
  toast('Bạn đang thêm giao dịch. Hãy bấm <b>Lưu giao dịch</b> hoặc <b>Hủy bỏ</b> trước khi chuyển kênh.', 'canh-bao');
}
```

```javascript
// static/ledger.js — bấm menu kênh
var catMoi = nut.dataset.cat;
if (catMoi === state.cat) { dongRail(); return; }
if (dangMoFormThem()) { nhacLuuTruocKhiDoi(); return; }
state.cat = catMoi;
...
```

Chặn cả việc rời trang và tạo giao dịch nhanh (Nạp/Rút tiền) khi form đang mở:

```javascript
// static/ledger.js — moFormThem()
if (!panel.hidden) {
  toast('Bạn đang thêm giao dịch. Hãy bấm <b>Lưu giao dịch</b> hoặc <b>Hủy bỏ</b> trước khi tạo giao dịch mới.', 'canh-bao');
  return;
}
```

```javascript
// static/ledger.js — thanh menu trái
$$('.rail__link').forEach(function (a) {
  a.addEventListener('click', function (e) {
    if (!dangMoFormThem()) return;
    e.preventDefault();
    nhacLuuTruocKhiDoi();
  });
});
```

Thông báo trùng nội dung không xếp chồng nữa, chỉ làm mới thông báo cũ:

```javascript
// static/ledger.js — toast()
Array.prototype.slice.call(hop.children).forEach(function (cu) {
  if (cu.innerHTML === thongBao) cu.remove();
});
```

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Ô Loại đầu tư khi thêm mới | Chọn lại tự do | Khóa theo kênh đang chọn |
| Bấm menu kênh khác khi đang thêm | Form đóng im lặng | Bị chặn + thông báo nhắc Lưu/Hủy |
| Bấm link sang trang khác | Rời trang, mất dữ liệu | Bị chặn + thông báo nhắc |
| Bấm Nạp tiền / Rút tiền khi đang thêm | Mở thêm form mới | Bị chặn + thông báo nhắc |
| Bấm lại nhiều lần | Thông báo xếp chồng | Chỉ 1 thông báo, tự làm mới |
| Sau khi Lưu hoặc Hủy | — | Chuyển menu bình thường |

## 4. Kiểm chứng

Chạy giao diện bằng trình duyệt headless:

- Vào “Cổ phiếu”, bấm **Thêm giao dịch** → ô Loại đầu tư hiển thị `Cổ phiếu` và bị khóa (`disabled`).
- Bấm “Tiết kiệm” khi form đang mở → menu không đổi, hiện thông báo nhắc Lưu/Hủy.
- Bấm link “Quản lý dòng tiền” → không rời trang, hiện thông báo.
- Bấm **Nạp tiền** khi form đang mở → không mở form mới, hiện thông báo.
- Bấm **Hủy bỏ** rồi chọn “Tiết kiệm” → chuyển kênh bình thường; thêm mới cho `Tiết kiệm · Gửi mới`, ô loại vẫn khóa.
- Thông báo trùng nội dung không xếp chồng.
- Không có lỗi console, không có request lỗi.

## 5. Ghi chú / việc còn lại

- Muốn đổi kênh phải **Lưu giao dịch** hoặc **Hủy bỏ** trước — đúng theo yêu cầu.
- Cần tải lại trang (Ctrl + F5) để nhận JS mới.
