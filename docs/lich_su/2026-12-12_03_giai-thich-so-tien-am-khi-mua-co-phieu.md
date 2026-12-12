# Giải thích cột Số tiền (VNĐ) bị âm khi mua cổ phiếu

- **Thời gian:** 2026-12-12 10:56
- **Loại:** Kiểm tra
- **Tệp liên quan:** `static/ledger.js`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> tại sao số tiền này lại bị âm - 10015000, tôi đang lời sao hiển thị số âm?

## 1. Nội dung hiện tại (trước khi kiểm tra)

Dòng giao dịch `BSR · Mua`, 500 CP giá 20.000 ₫, phí 15.000 ₫ hiển thị cột
**Số tiền (VNĐ)** là `−10.015.000`, trong khi cột **Tổng chênh lệch** là
`+1.250.000`.

## 2. Nội dung sau khi kiểm tra

Đây là cách hiển thị đúng theo thiết kế: cột **Số tiền (VNĐ)** thể hiện
**dòng tiền ra/vào**, không phải lãi/lỗ.

```javascript
var VAO = { 'Bán': 1, 'Rút gốc': 1, 'Nhận lãi': 1, 'Nạp tiền': 1 };

function tienCoDau(r) {
  var amt = so(r.total_amount);
  return VAO[r.action] ? amt : -amt;   // Mua => âm
}
```

Với lệnh mua:

```text
Số tiền = Số lượng × Giá mua + Tiền phí
        = 500 × 20.000 + 15.000
        = 10.015.000  → hiển thị −10.015.000
```

Lãi/lỗ nằm ở cột khác:

```text
Chênh lệch mỗi CP = Giá hiện tại − Giá mua = 22.500 − 20.000 = +2.500
Tổng chênh lệch   = 2.500 × 500 = +1.250.000
```

## 3. Thay đổi chi tiết

Không sửa mã. Bảng hiện tại đang hiển thị đúng:
- `−10.015.000`: tiền đã bỏ ra để mua.
- `+2.500` và `+1.250.000`: lãi tạm tính theo giá hiện tại.

## 4. Kiểm chứng

Đối chiếu số liệu trong ảnh:

| Hạng mục | Giá trị |
|---|---|
| Số lượng | 500 CP |
| Giá mua | 20.000 ₫ |
| Tiền hàng | 10.000.000 ₫ |
| Phí 0,15% | 15.000 ₫ |
| Dòng tiền ra | −10.015.000 ₫ |
| Giá hiện tại | 22.500 ₫ |
| Lãi tạm tính | +1.250.000 ₫ |

## 5. Ghi chú / việc còn lại

- Dấu `−` ở cột Số tiền không có nghĩa là lỗ; đó là tiền rời tài khoản để mua.
- Lệnh Bán, Nhận lãi, Nạp tiền, Rút gốc sẽ hiển thị dấu `+`.
- Lãi/lỗ thực tế nằm ở các cột **Chênh lệch** và **Tổng chênh lệch**.
