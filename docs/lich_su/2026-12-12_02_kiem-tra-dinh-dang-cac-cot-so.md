# Kiểm tra các cột số chưa thấy định dạng trong form Sửa giao dịch

- **Thời gian:** 2026-12-12 10:51
- **Loại:** Kiểm tra
- **Tệp liên quan:** `static/ledger.js`, `static/number-input.js`, `templates/sodautu.html`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> còn những cột này sao tôi thấy không có định dạng số
> (kèm ảnh form Sửa giao dịch: Số lượng 100, Giá mua/bán 30000, Phí & thuế 0.15,
> Tiền phí 4500, Tổng thanh toán 3004500)

## 1. Nội dung hiện tại (trước khi kiểm tra)

Người dùng thấy các ô trong form Sửa giao dịch vẫn ở dạng số thô.

## 2. Nội dung sau khi kiểm tra

Mã hiện tại đã định dạng đúng các cột này:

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

Kết quả đúng khi mở form Sửa với dữ liệu trong ảnh:

| Cột | Giá trị đúng |
|---|---|
| Số lượng | `100` |
| Giá mua / bán | `30.000` |
| Phí & thuế (%) | `0,15` |
| Tiền phí | `4.500` |
| Tổng thanh toán | `3.004.500` |

## 3. Thay đổi chi tiết

Không sửa mã. Ảnh chụp đang dùng `ledger.js` cũ còn nằm trong tab trình duyệt
(form Sửa được dựng từ trước khi cập nhật). Cần tải lại trang rồi bấm biểu tượng
✎ để dựng lại form.

## 4. Kiểm chứng

Chạy giao diện với dữ liệu mẫu và mở form Sửa:

- Số lượng: `100`
- Giá mua / bán: `125.000`
- Phí & thuế: `0,15`
- Tiền phí: `18.750`
- Tổng thanh toán: `12.518.750`

Gõ phím thực tế cũng cho kết quả tương tự; không có lỗi console.

## 5. Ghi chú / việc còn lại

- `Số lượng 100` hiển thị `100` là đúng vì chưa cần dấu phân cách nghìn.
- Nếu sau khi tải lại vẫn thấy số thô: dừng và chạy lại `app.py` (đang `debug=False`
  nên template được giữ trong bộ nhớ), rồi nhấn `Ctrl+F5`.
