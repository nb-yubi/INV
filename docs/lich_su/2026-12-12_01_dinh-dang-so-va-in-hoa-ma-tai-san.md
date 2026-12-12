# Định dạng số khi nhập liệu & in hoa Mã/Tên tài sản cho Cổ phiếu

- **Thời gian:** 2026-12-12 10:37
- **Loại:** Điều chỉnh UI
- **Tệp liên quan:** `static/number-input.js` (mới), `static/ledger.js`, `static/cashflow.js`, `static/expense.js`, `static/pnl-report.js`, `templates/sodautu.html`, `templates/quanlydongtien.html`, `templates/quanlychitieu.html`, `templates/baocaoloilocophieu.html`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> tất cả các UI, khi user nhập dữ liệu cột nào là số thì phải định dạng kiểu số luôn, ngoài ra nếu user chọn loại là Cổ Phiếu thì mặc định cột Mã/Tên tài sản phải viết In Hoa

## 1. Nội dung hiện tại (trước khi sửa)

Các ô nhập số dùng `type="number"` nên hiển thị số thô, không có dấu phân cách nghìn:

```html
<!-- templates/quanlydongtien.html -->
<input id="cf-amount" type="number" min="1000" step="1000" placeholder="0">

<!-- templates/quanlychitieu.html -->
<input id="budget-input" type="number" min="0" step="1000" placeholder="25.000.000">
<input id="ef-amount" type="number" min="1000" step="1000" placeholder="0">
```

```javascript
// static/ledger.js — hàm truong()
} else {
  input = '<input data-f="' + f + '" type="' + (o.kieu || 'text') + '"' +
    (o.buoc ? ' step="' + o.buoc + '"' : '') +
    (o.readonly ? ' readonly' : '') +
    ' value="' + esc(o.giaTri === undefined || o.giaTri === null ? '' : o.giaTri) + '"' +
    ' placeholder="' + esc(o.goiY || '') + '">';
}
```

Cột Mã/Tên tài sản giữ nguyên chữ người dùng gõ, không tự in hoa khi chọn Cổ phiếu.

## 2. Nội dung sau khi sửa

Thêm helper dùng chung `static/number-input.js`:

```javascript
// Ô có data-so="1" tự chèn dấu chấm phân cách nghìn khi nhập.
// data-thap-phan="0" | "2" | "any" quy định số chữ số thập phân.
function chuanHoaChuoi(raw, soLe) { /* ... */ }
function dinhDangO(input) { /* ... giữ vị trí con trỏ ... */ }
function ganTatCa(root) { /* gắn cho mọi [data-so] */ }
window.SoDinhDang = { dinhDang, dinhDangO, gan, ganTatCa, chuanHoa };
```

```html
<!-- templates/quanlydongtien.html -->
<input id="cf-amount" type="text" inputmode="numeric" data-so="1" data-thap-phan="0" placeholder="0">

<!-- templates/quanlychitieu.html -->
<input id="budget-input" type="text" inputmode="numeric" data-so="1" data-thap-phan="0" placeholder="25.000.000">
<input id="ef-amount" type="text" inputmode="numeric" data-so="1" data-thap-phan="0" placeholder="0">
```

```javascript
// static/ledger.js — hàm truong()
} else if (o.kieu === 'number') {
  var soLe = o.thapPhan === undefined ? '0' : String(o.thapPhan);
  var giaTriSo = (o.giaTri === undefined || o.giaTri === null || o.giaTri === '')
    ? '' : dinhDangSo(o.giaTri, soLe);
  input = '<input data-f="' + f + '" type="text" data-so="1" data-thap-phan="' + esc(soLe) + '"' +
    ' inputmode="' + (soLe === '0' ? 'numeric' : 'decimal') + '"' +
    (o.readonly ? ' readonly' : '') +
    ' value="' + esc(giaTriSo) + '"' +
    ' placeholder="' + esc(o.goiY || '') + '">';
}
```

```javascript
// static/ledger.js — tự in hoa Mã/Tên tài sản khi loại là Cổ phiếu
function capNhatInHoaTaiSan(scope) {
  var catEl = scope.querySelector('[data-f="category"]');
  var asset = scope.querySelector('[data-f="asset"]');
  if (!catEl || !asset || catEl.value !== 'Cổ phiếu') return;
  var chuHoa = asset.value.toLocaleUpperCase('vi');
  if (chuHoa === asset.value) return;
  var pos = asset.selectionStart;
  asset.value = chuHoa;
  if (pos !== null && pos !== undefined) {
    try { asset.setSelectionRange(pos, pos); } catch (e) { /* bỏ qua */ }
  }
}
```

Các trang nạp thêm `number-input.js` trước script nghiệp vụ tương ứng.

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Ô nhập số ở Sổ đầu tư | `type="number"`, số thô | `type="text"` + `data-so`, tự chèn dấu chấm khi gõ |
| Ô số tiền Dòng tiền / Chi tiêu / Hạn mức | `type="number"` | Tự định dạng `50.000.000`, `1.250.000` |
| Ô giá thủ công (báo cáo lời lỗ) | `type="number"` | Ô text định dạng nghìn |
| Giá trị đã lưu khi mở form Sửa | `125000`, `0.15` | `125.000`, `0,15` |
| Tổng thanh toán / tiền phí tự tính | số thô | có phân cách nghìn |
| Mã/Tên tài sản khi loại = Cổ phiếu | giữ nguyên chữ gõ | tự in hoa (`fpt` → `FPT`) |
| Loại khác (Tiết kiệm, CCQ…) | giữ nguyên | giữ nguyên, không ép in hoa |

## 4. Kiểm chứng

Chạy thử giao diện bằng trình duyệt headless với dữ liệu mẫu:

- Gõ phím thực tế `125000` vào ô giá → hiển thị `125.000`.
- Gõ `1500` vào Số lượng → `1.500`.
- Gõ `0.15` vào Phí & thuế → `0,15`.
- Tổng thanh toán tự tính → `187.781.250`; tiền phí → `281.250`.
- Sửa giữa chuỗi `125.000` (thêm số sau chữ số đầu) → giữ đúng vị trí con trỏ, ra `1.925.000`.
- Mở form Sửa bản ghi cũ: giá `125.000`, phí `0,15`, mã `fpt` hiển thị `FPT`.
- Chuyển loại sang Tiết kiệm, nhập `So TK ACB 12T` → không bị in hoa.
- Hạn mức chi tiêu hiển thị `25.000.000`; số tiền chi `1.250.000`; dòng tiền `50.000.000`.
- Không có lỗi console, không có request lỗi.

## 5. Ghi chú / việc còn lại

- Ô "Lãi / Kỳ vọng" vẫn là chuỗi tự do (`+14,8%`, `5,8%/năm`) nên không ép định dạng số.
- Số thập phân dùng dấu phẩy theo kiểu Việt Nam; dấu chấm là phân cách nghìn.
