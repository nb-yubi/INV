# UI mới: màn hình Quản Lý Chi Tiêu

- **Thời gian:** 2026-12-11 09:35
- **Loại:** UI mới
- **Tệp liên quan:** `docs/3.quanlychitieu.md`, `chitieu.py`, `app.py`, `templates/quanlychitieu.html`, `static/expense.css`, `static/expense.js`, `templates/sodautu.html`, `templates/baocaoloilocophieu.html`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> bạn đọc file /docs/3.quanlychitieu.md để tạo UI mới giúp tôi

## 1. Nội dung hiện tại (trước khi sửa)

- Chưa có màn hình chi tiêu. Trong thanh điều hướng của hai màn hình đã có, mục này vẫn là liên kết chờ:

`templates/sodautu.html`, `templates/baocaoloilocophieu.html`

```html
<a class="rail__link" href="#" data-chua-xay="Quản lý chi tiêu">Quản lý chi tiêu <span aria-hidden="true">↗</span></a>
```

`app.py` chỉ đăng ký blueprint sổ đầu tư:

```python
app.register_blueprint(sodautu_bp, url_prefix="/sodautu")
```

Bảng `expense_transactions`, `expense_monthly_budgets`, `cross_ledger_sync_dismissals` đã có sẵn trong Supabase (đối chiếu thực tế: 5 bản ghi chi tiêu, 1 hạn mức `2026/12`, 0 bản ghi bỏ qua đồng bộ).

## 2. Nội dung sau khi sửa

- Blueprint mới `chitieu.py`, gắn tại `/sodautu/chi-tieu`.
- Trang `templates/quanlychitieu.html`: thanh điều hướng có bộ lọc thu chi + thanh ngân sách, 4 thẻ KPI, hàng 3 bảng phân tích (cơ cấu danh mục, nguồn tiền, hạn mức tháng), bảng 7 cột, ngăn kéo thêm/sửa 3 chế độ, hộp thoại xóa.
- `static/expense.css`, `static/expense.js` dùng chung token của `ledger.css`.
- Liên kết điều hướng hai màn hình cũ đã trỏ đúng:

```html
<a class="rail__link" href="{{ url_for('chitieu.trang_chu') }}">Quản lý chi tiêu <span aria-hidden="true">↗</span></a>
```

`app.py`

```python
from chitieu import bp as chitieu_bp
...
app.register_blueprint(sodautu_bp, url_prefix="/sodautu")
app.register_blueprint(chitieu_bp, url_prefix="/sodautu/chi-tieu")
```

API mới (đều dùng Supabase):

| Phương thức | Đường dẫn | Việc làm |
|---|---|---|
| GET | `/sodautu/chi-tieu/api/data` | Trả giao dịch, hạn mức, khoản rút từ đầu tư, danh mục/nguồn tiền |
| POST | `/sodautu/chi-tieu/api/records` | Thêm giao dịch |
| PATCH | `/sodautu/chi-tieu/api/records/<id>` | Sửa giao dịch |
| DELETE | `/sodautu/chi-tieu/api/records/<id>` | Xóa giao dịch |
| PUT | `/sodautu/chi-tieu/api/budget` | Lưu hạn mức tháng `YYYY/MM` |

Đồng bộ hai chiều với Sổ đầu tư:

- Sổ đầu tư → Chi tiêu: mọi khoản `Tiền mặt` + `Rút tiền` được tạo thành một bản ghi `Nạp tiền` (mã `sync-inv-<id>`, `linked_cash_flow_id` = mã khoản rút). Xóa bản ghi đồng bộ sẽ ghi vào `cross_ledger_sync_dismissals` để không tự tạo lại.
- Chi tiêu → Sổ đầu tư: khoản `Chuyển đầu tư` được ghi thành `Tiền mặt` / `Nạp tiền` trong `investment_transactions` (dùng lại `id` của giao dịch chi tiêu, `linked_expense_id` trỏ ngược). Xóa khoản chuyển thì bản ghi đầu tư tương ứng cũng bị gỡ.

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Màn hình chi tiêu | Chưa có | `/sodautu/chi-tieu` |
| Lưu trữ | Spec mô tả localStorage + SQL | Dùng thẳng Supabase, đồng bộ với `investment_transactions` |
| Đồng bộ khoản rút | Chưa có | Tự tạo `Nạp tiền`, có bảng chống tạo lại |
| Đồng bộ chuyển đầu tư | Chưa có | Tự ghi `Tiền mặt`/`Nạp tiền` |
| Bảng 7 cột | — | Không tràn ngang ở 1280px (bỏ `min-width: 1080px` kế thừa) |
| Ngăn kéo | — | Lưới 2 cột ở desktop, 1 cột ở mobile |

Ba lỗi phát hiện khi kiểm thử và đã sửa:

```css
/* static/expense.css — trước: kế thừa min-width 1080px của table.ledger */
.expense-table { min-width: 1000px; }

/* sau */
table.ledger.expense-table { min-width: 900px; }
```

```css
/* static/expense.css — trước: thanh tỷ lệ là <span> inline nên width/height bị bỏ qua */
.breakdown__bar { height: 100%; border-radius: 9999px; min-width: 2px; transition: width var(--t-enter); }

/* sau */
.breakdown__bar {
  display: block;
  height: 100%;
  border-radius: 9999px;
  min-width: 2px;
  transition: width var(--t-enter);
}
```

```python
# chitieu.py — trước: id vượt giới hạn 36 ký tự và upsert rỗng gây lỗi
"id": "tx-exp-" + str(tr["id"]),
...
supabase.table(BANG_DAU_TU).upsert(dong, on_conflict="id").execute()

# sau
"id": str(tr["id"]),
...
if dong:
    supabase.table(BANG_DAU_TU).upsert(dong, on_conflict="id").execute()
```

## 4. Kiểm chứng

- `node --check static/expense.js` và `ast.parse(chitieu.py)` đều đạt.
- Trình duyệt (Chromium headless) ở 1280px: 0 lỗi console, 0 request lỗi. Kiểm tra KPI, đổi tháng 11/2026 (1 giao dịch, nạp 20.000.000 ₫, rút từ đầu tư 20.000.000 ₫), lọc danh mục từ thanh điều hướng, lọc khoảng ngày, sắp xếp, tìm kiếm.
- Thêm → sửa → xóa giao dịch: số tiền KPI tăng/giảm đúng, dòng biến mất sau khi xóa.
- Ba chế độ ngăn kéo: `Thêm khoản chi`, `Nạp tiền vào quỹ`, `Chuyển tiền sang quỹ đầu tư` — danh mục và nguồn tiền mặc định đúng.
- Cập nhật hạn mức tháng: thanh ngân sách đổi từ 38% → 32% tương ứng 30.000.000 ₫.
- API thật qua Flask test client: POST/PATCH/DELETE/budget trả 200; danh mục sai trả 400; xóa lần hai trả 404.
- Đồng bộ: khoản rút `tx-11` sinh đúng 1 bản ghi `Nạp tiền` 20.000.000 ₫ tháng 11/2026, gọi lại không nhân đôi; xóa bản ghi đồng bộ thì ghi nhận bỏ qua và không tạo lại (đã dọn dữ liệu thử).
- Chuyển đầu tư 777.000 ₫ sinh đúng bản ghi `Tiền mặt`/`Nạp tiền` trong sổ đầu tư, xóa thì bản ghi đó cũng mất.
- Mobile 390px: 1 cột KPI, thanh điều hướng mở/đóng được, bảng cuộn ngang, ngăn kéo phủ toàn bộ chiều rộng, không tràn trang ngang.

## 5. Ghi chú / việc còn lại

- Dữ liệu Supabase hiện có thêm 1 bản ghi đồng bộ `sync-inv-tx-11` (Nạp tiền 20.000.000 ₫, 18/11/2026) do đồng bộ từ khoản rút thật `tx-11`. Đây là dữ liệu nghiệp vụ đúng, không phải dữ liệu thử; các bản ghi thử khác đã xóa sạch.
- Hạn mức tháng 12/2026 giữ nguyên 25.000.000 ₫ như ban đầu.
- Ô "Hạn mức" đang là `type="number"` nên hiển thị `25000000`; nếu muốn dấu phân cách nghìn khi nhập thì cần đổi sang định dạng tiền tệ — chưa làm trong lần này.
- Màn hình "Quản lý dòng tiền" vẫn là liên kết chờ.
