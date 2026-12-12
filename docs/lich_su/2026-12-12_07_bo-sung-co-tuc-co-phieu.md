# Bổ sung chức năng Cổ tức cho kênh Cổ phiếu

- **Thời gian:** 2026-12-12 11:39
- **Loại:** Điều chỉnh UI
- **Tệp liên quan:** `sodautu.py`, `static/ledger.js`, `static/pnl-report.js`, `static/pnl-report.css`, `cash.py`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> Menu Cổ phiếu thì phải có chức năng cổ tức, bạn bổ sung vô giúp tôi

Người dùng chọn hình thức: **cả cổ tức tiền mặt và cổ tức bằng cổ phiếu**.

## 1. Nội dung hiện tại (trước khi sửa)

Kênh Cổ phiếu chỉ có 3 hành động, không có cổ tức riêng:

```python
# sodautu.py
HANH_DONG = {
    "Cổ phiếu": ["Mua", "Bán", "Nhận lãi"],
    ...
}
```

Form không có ô hình thức cổ tức; mọi khoản "Nhận lãi" chỉ nhập một ô tổng tiền:

```javascript
// static/ledger.js — capNhatNhom()
var isCP = (cat === 'Cổ phiếu' || cat === 'Chứng chỉ quỹ') && (act === 'Mua' || act === 'Bán');
var bat = { cp: isCP, tk: ..., td: ..., tm: ..., lai: false };
```

Báo cáo lời lỗ chỉ cộng `Nhận lãi` vào lãi đã chốt, không cộng số lượng cổ phiếu được chia:

```javascript
// static/pnl-report.js
} else if (r.action === 'Nhận lãi') {
  realized += so(r.total_amount);
}
```

## 2. Nội dung sau khi sửa

### 2.1. Hành động mới

```python
# sodautu.py
HANH_DONG = {
    "Cổ phiếu": ["Mua", "Bán", "Cổ tức"],
    ...
}
```

### 2.2. Lưu xuống DB thế nào

Bảng `investment_transactions` có ràng buộc `CHECK` cho cột `action` (chỉ cho
`Mua, Bán, Nhận lãi, Gửi mới, Rút gốc, Nạp tiền, Tái đầu tư, Rút tiền`), nên
không thêm giá trị mới vào DB. Cổ tức được lưu thành `Nhận lãi` và phân biệt
bằng dữ liệu:

| Hình thức | `action` trong DB | `quantity` | `total_amount` |
|---|---|---|---|
| Cổ tức tiền mặt | `Nhận lãi` | 0 | số tiền nhận |
| Cổ tức bằng cổ phiếu | `Nhận lãi` | số CP nhận | 0 |

```python
# sodautu.py — chuan_bi_ghi()
"action": "Nhận lãi" if act == "Cổ tức" else act,
...
elif act == "Cổ tức":
    qty = _so(d.get("quantity")) or 0
    tong = _so(d.get("total_amount")) or 0
    if qty <= 0 and tong <= 0:
        raise ValueError("Nhập số tiền cổ tức hoặc số lượng cổ phiếu được nhận.")
    if tong > 0:
        row["total_amount"] = tong
    else:
        row.update(quantity=qty, total_amount=0.0)
```

Khi đọc lên, kênh Cổ phiếu đổi `Nhận lãi` thành `Cổ tức` để hiển thị:

```python
# sodautu.py — _chuan_hoa_doc()
if ket_qua.get("category") == "Cổ phiếu" and ket_qua.get("action") == "Nhận lãi":
    ket_qua["action"] = "Cổ tức"
    mo_ta = ket_qua.get("detail_summary") or ""
    if mo_ta.startswith("Nhận lãi"):
        ket_qua["detail_summary"] = "Cổ tức tiền mặt" + mo_ta[len("Nhận lãi"):]
```

Mô tả tự sinh:

```python
# sodautu.py — _tao_mo_ta()
if act == "Nhận lãi":
    if cat == "Cổ phiếu":
        so_luong = _so(row.get("quantity")) or 0
        if so_luong > 0 and not (_so(row.get("total_amount")) or 0):
            return _gop(f"Cổ tức cổ phiếu {_tien(so_luong)} CP")
        return _gop("Cổ tức tiền mặt", f"{_tien(row['total_amount'] or 0)} ₫")
    return _gop("Nhận lãi", ...)
```

### 2.3. Form nhập

```javascript
// static/ledger.js — formHTML()
html += truong('Hình thức cổ tức', 'dividend_type', {
  nhom: 'cotuc', kieu: 'select',
  luaChon: [{ v: 'Tiền mặt', t: 'Tiền mặt' }, { v: 'Cổ phiếu', t: 'Cổ phiếu' }],
  giaTri: (so(r.quantity) > 0 && !so(r.total_amount)) ? 'Cổ phiếu' : 'Tiền mặt'
});
```

```javascript
// static/ledger.js — capNhatNhom()
var laCoTuc = cat === 'Cổ phiếu' && act === 'Cổ tức';
var coTucCP = laCoTuc && ht === 'Cổ phiếu';
...
'cp-sl': cpMuaBan || coTucCP,   // Số lượng chỉ hiện khi cổ tức bằng CP
cotuc: laCoTuc,
dungtien: (cat === 'Cổ phiếu' && !laCoTuc) || cat === 'Chứng chỉ quỹ' || cat === 'Tiết kiệm'
...
// Cổ tức bằng cổ phiếu: không có tiền về nên ẩn ô tổng tiền.
oTong.hidden = coTucCP;
nhanTong.textContent = laCoTuc ? 'Tiền cổ tức nhận (VNĐ)' : 'Tổng thanh toán (VNĐ)';
```

- Cổ tức tiền mặt: hiện ô **Tiền cổ tức nhận (VNĐ)**, ẩn Số lượng.
- Cổ tức cổ phiếu: hiện ô **Số CP cổ tức nhận**, ẩn ô tiền.
- Ẩn luôn ô **Trừ từ tiền mặt** (cổ tức là tiền về, không phải tiền ra).

### 2.4. Bảng và báo cáo

```javascript
// static/ledger.js
var VAO = { 'Bán': 1, 'Rút gốc': 1, 'Nhận lãi': 1, 'Cổ tức': 1, 'Nạp tiền': 1 };
...
if (r.action === 'Cổ tức' && !so(r.total_amount)) {
  // Cổ tức bằng cổ phiếu: không có dòng tiền.
  html += '<td class="ta-r cell-num muted" ...>—</td>';
}
```

```javascript
// static/pnl-report.js — tinhMa()
} else if (r.action === 'Nhận lãi' || r.action === 'Cổ tức') {
  if (r.action === 'Cổ tức' && qty > 0 && so(r.total_amount) === 0) {
    buyQty += qty;          // chia cổ phiếu: tăng số lượng nắm giữ
  } else {
    realized += so(r.total_amount);
  }
}
```

```css
/* static/pnl-report.css */
.tx-list .tx-action[data-act="Cổ tức"] { background: var(--success-container); color: var(--on-success-container); }
```

```python
# cash.py — _phan_loai(): cổ tức bằng cổ phiếu không tạo dòng tiền
if action == "Nhận lãi":
    if not _so(row.get("total_amount")):
        return None
```

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Hành động kênh Cổ phiếu | Mua, Bán, Nhận lãi | Mua, Bán, **Cổ tức** |
| Form cổ tức | Không có | Chọn Tiền mặt / Cổ phiếu |
| Cổ tức tiền mặt | — | Nhập tiền nhận, hiện `+500.000` ở cột Số tiền |
| Cổ tức cổ phiếu | — | Nhập số CP nhận, cột Số tiền hiện `—` |
| Lãi đã chốt | Chỉ tiền | Tiền cổ tức + lãi bán |
| SL nắm giữ (báo cáo) | Không đổi | Cộng CP được chia |
| Dòng tiền | — | Chỉ ghi cổ tức tiền mặt |

## 4. Kiểm chứng

Kiểm tra hàm thuần bằng Python:

- Cổ tức tiền mặt `500.000` → `action=Nhận lãi`, `total=500.000`, mô tả `Cổ tức tiền mặt · 500.000 ₫`.
- Cổ tức cổ phiếu `100 CP` → `action=Nhận lãi`, `quantity=100`, `total=0`, mô tả `Cổ tức cổ phiếu 100 CP`.
- Bỏ trống cả hai → báo lỗi `Nhập số tiền cổ tức hoặc số lượng cổ phiếu được nhận.`
- Bản ghi cũ `Nhận lãi` của Cổ phiếu → hiển thị thành `Cổ tức`.

Chạy giao diện bằng trình duyệt headless:

- Kênh Cổ phiếu có đủ 3 hành động `Mua / Bán / Cổ tức`.
- Chọn Cổ tức → hiện ô Hình thức cổ tức; mặc định Tiền mặt, hiện ô tiền, ẩn Số lượng.
- Đổi sang Cổ phiếu → hiện `Số CP cổ tức nhận`, ẩn ô tiền; gõ `1500` → `1.500`.
- Ô `Trừ từ tiền mặt` bị ẩn khi là cổ tức.
- Bảng: dòng cổ tức tiền mặt hiện `+500.000`; dòng cổ tức cổ phiếu hiện `—`.
- Báo cáo lời lỗ: lãi đã chốt `500.000 ₫`; FPT hiện `110 / 0 · giữ 110` (100 mua + 10 cổ tức).
- Không có lỗi console, không có request lỗi.

## 5. Ghi chú / việc còn lại

- Không đổi cấu trúc bảng DB; không cần chạy SQL.
- Cổ tức bằng cổ phiếu làm giảm giá vốn bình quân (chia đều chi phí mua cho tổng CP), đúng bản chất kế toán.
- Cần tải lại trang (Ctrl + F5) và khởi động lại `app.py` để nhận mã Python mới.
