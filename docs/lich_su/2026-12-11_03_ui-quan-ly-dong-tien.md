# UI mới: màn hình Quản Lý Dòng Tiền & Tiền Mặt

- **Thời gian:** 2026-12-11 09:55
- **Loại:** UI mới
- **Tệp liên quan:** `docs/4.quanlydongtien_tienmat.md`, `cash.py` (mới), `app.py`, `templates/quanlydongtien.html` (mới), `static/cashflow.css` (mới), `static/cashflow.js` (mới), `chitieu.py`, `templates/sodautu.html`, `templates/baocaoloilocophieu.html`, `templates/quanlychitieu.html`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> bạn đọc file /docs/4.quanlydongtien_tienmat.md để tạo UI mới giúp tôi

## 1. Nội dung hiện tại (trước khi sửa)

- Chưa có màn hình dòng tiền. Mục này trong thanh điều hướng của ba màn hình đã có vẫn là liên kết chờ:

```html
<a class="rail__link" href="#" data-chua-xay="Quản lý dòng tiền">Quản lý dòng tiền <span aria-hidden="true">↗</span></a>
```

`app.py` chỉ đăng ký hai blueprint:

```python
app.register_blueprint(sodautu_bp, url_prefix="/sodautu")
app.register_blueprint(chitieu_bp, url_prefix="/sodautu/chi-tieu")
```

Trong Supabase đã có sẵn ba bảng liên quan (đối chiếu thực tế: `cash_flow_transactions` 0 dòng, `v_cash_pool_summary` 1 dòng, `cross_ledger_sync_dismissals` 0 dòng). Cột tùy chọn `investment_transactions.use_cash` **chưa tồn tại** trong DB (đã kiểm tra: `column investment_transactions.use_cash does not exist`), dù `sodautu.py` có hàm dò cột này.

## 2. Nội dung sau khi sửa

- Blueprint mới `cash.py`, gắn tại `/sodautu/dong-tien`.
- Trang `templates/quanlydongtien.html`: thanh điều hướng 4 màn hình + lọc 4 loại dòng tiền + thanh tỷ trọng tiền mặt; 4 thẻ KPI; khối ghi nhận biến động (3 nút nạp nhanh + biểu mẫu thu gọn); 2 bảng phân tích (cơ cấu vào/ra, nguồn tiền phát sinh); bảng lịch sử 7 cột; hộp thoại xóa.
- `static/cashflow.css`, `static/cashflow.js` dùng chung token/component của `ledger.css`.
- Liên kết điều hướng ở các màn hình cũ trỏ đúng:

```html
<a class="rail__link" href="{{ url_for('cash.trang_chu') }}">Quản lý dòng tiền <span aria-hidden="true">→</span></a>
```

`app.py`

```python
from cash import bp as cash_bp
...
app.register_blueprint(chitieu_bp, url_prefix="/sodautu/chi-tieu")
app.register_blueprint(cash_bp, url_prefix="/sodautu/dong-tien")
```

API mới:

| Phương thức | Đường dẫn | Việc làm |
|---|---|---|
| GET | `/sodautu/dong-tien/api/data` | Trả sự kiện dòng tiền, tổng hợp KPI, metadata |
| POST | `/sodautu/dong-tien/api/records` | Ghi Nạp tiền / Tái đầu tư / Rút tiền |
| DELETE | `/sodautu/dong-tien/api/records/<id>` | Xóa dòng tiền mặt trực tiếp |

Phân loại sự kiện (theo mục 2 của đặc tả):

| Nguồn | Hành động | Nhóm | Nhãn | Xóa tại đây |
|---|---|---|---|---|
| `Tiền mặt` | Nạp tiền | `inflow` | Nạp vốn mới | Có |
| `Tiền mặt` | Tái đầu tư | `reinvest` | Tái đầu tư | Có |
| `Tiền mặt` | Rút tiền | `withdraw` | Rút ra ngoài | Có |
| Kênh khác | Bán / Rút gốc | `inflow` | Thu hồi từ bán / rút gốc | Không (link Từ Sổ GD) |
| Kênh khác | Nhận lãi | `inflow` | Lãi / Cổ tức nhận về | Không (link Từ Sổ GD) |
| Kênh khác | Mua / Gửi mới + `use_cash` | `reinvest` | Dùng tiền mặt mua / gửi mới | Không (link Từ Sổ GD) |

Công thức KPI bám đúng đặc tả: `balance = max(0, inflow − reinvest − withdraw)`, `ratio = balance / (invested + balance) × 100%`, với `invested = Σ(Mua, Gửi mới) − Σ(Bán, Rút gốc)` trên các kênh khác `Tiền mặt`.

Đồng bộ hai chiều:

- **Dòng tiền → Chi tiêu:** khi lưu `Rút tiền` có tick `#cf-sync-expense`, `cash_flow_transactions` lưu `sync_to_expense = true`; màn hình Chi tiêu đọc khoản rút và tạo bản ghi `Nạp tiền` (mã = UUID khoản rút, `linked_cash_flow_id` trỏ ngược), chỉ tạo một lần.
- **Chi tiêu → Dòng tiền:** khoản `Chuyển đầu tư` được ghi vào `investment_transactions` dưới dạng `Tiền mặt` / `Nạp tiền` và xuất hiện trong sự kiện `inflow` với nhãn phụ "Từ Quản lý chi tiêu".
- Xóa sự kiện đồng bộ ghi vào `cross_ledger_sync_dismissals` để không tự tạo lại; xóa khoản rút sẽ gỡ luôn bản ghi chi tiêu tương ứng.

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Màn hình dòng tiền | Chưa có | `/sodautu/dong-tien` |
| Lưu trữ | Đặc tả dùng localStorage | Đọc/ghi thẳng Supabase, metadata ở `cash_flow_transactions` |
| Xóa giao dịch sinh từ Sổ đầu tư | — | API trả 403, giao diện hiện link "Từ Sổ GD" thay nút xóa |
| Đồng bộ khoản rút sang chi tiêu | — | Tạo bản ghi `Nạp tiền`, chống nhân đôi và chống tạo lại |
| Bảng 7 cột | — | Cuộn ngang trong khung ở màn hình hẹp, không tràn trang |
| Nạp nhanh | — | 3 chip Nạp tiền / Tái đầu tư / Rút tiền đổi hành động và hiện tick đồng bộ đúng lúc |

Ba lỗi phát hiện khi kiểm thử và đã sửa:

```python
# chitieu.py — trước: id vượt giới hạn 36 ký tự của expense_transactions.id
"id": "sync-inv-" + str(ma),

# sau: dùng chính UUID khoản rút (36 ký tự)
"id": str(ma),
```

```javascript
// static/cashflow.js — trước: luôn gửi tick đồng bộ dù hành động là Nạp tiền / Tái đầu tư
sync_to_expense: $('#cf-sync-expense').checked

// sau
sync_to_expense: action === 'Rút tiền' && $('#cf-sync-expense').checked
```

```javascript
// static/cashflow.js — trước: nhãn phụ chỉ hiện ở cột thao tác, cột Hành động không rõ nguồn
html += '<td><span class="action-tag">' + esc(r.flow_label) + '</span></td>';

// sau: thêm dòng nhãn phụ dưới nhãn hành động
html += '<td><span class="action-tag">' + esc(r.flow_label) + '</span>' +
  (r.origin === 'expense'
    ? '<div class="action-sub">Từ Quản lý chi tiêu</div>'
    : (r.sync_to_expense ? '<div class="action-sub">Đã đồng bộ chi tiêu</div>' : '')) +
  '</td>';
```

```css
/* static/cashflow.css — bổ sung cho nhãn phụ ở trên */
.action-sub {
  margin-top: 2px;
  font-size: 10px;
  color: var(--on-surface-variant);
}

/* trước: bảng kế thừa min-width 1080px của table.ledger, tràn khung ở 1280px */
/* sau */
table.ledger.cash-table { min-width: 940px; }
```

## 4. Kiểm chứng

- `node --check static/cashflow.js`, `ast.parse(cash.py)`, `ast.parse(chitieu.py)` đều đạt.
- Flask test client với Supabase thật: trang 200; API 200 (2 sự kiện: HPG Bán 56.658.000 ₫ + khoản rút `tx-11` 20.000.000 ₫); thêm Nạp tiền 1.234.000 ₫ ghi đúng cả `investment_transactions` và metadata; xóa sạch cả hai.
- Validate: hành động sai → 400, thiếu nguồn → 400, số tiền 0 → 400, ngày sai định dạng → 400; xóa lần hai → 404; xóa giao dịch sinh từ Sổ đầu tư (`tx-5`) → 403.
- Đồng bộ khoản rút 2.222.000 ₫: tạo đúng **1** bản ghi `Nạp tiền` bên chi tiêu (`linked_cash_flow_id` khớp), gọi lại API chi tiêu không nhân đôi; xóa khoản rút thì bản ghi chi tiêu cũng mất.
- Đồng bộ chuyển đầu tư 777.000 ₫: sinh đúng bản ghi `Tiền mặt`/`Nạp tiền` (mã = mã giao dịch chi tiêu), hiện trong dòng tiền với nhãn "Từ Quản lý chi tiêu"; xóa tại màn hình dòng tiền thì bản ghi đầu tư mất, ghi nhận bỏ qua và không tạo lại khi tải lại chi tiêu.
- Trình duyệt (Chromium headless): 1280, 1024, 820, 768 và 390px — 0 lỗi console, 0 request lỗi, không tràn trang ngang; bảng tự cuộn trong khung; form không tràn.
- Tương tác: lọc theo thanh điều hướng + ô chọn đều đúng (Rút ra → 1 dòng), tìm "HPG" → 2 dòng, lọc khoảng ngày 01–06/12 → 3 dòng, xóa khoảng ngày về 7 dòng, sắp xếp theo số tiền đúng, trạng thái rỗng hiện đúng thông báo.
- Thêm khoản nạp 4.321.000 ₫ → KPI tiền vào tăng 65.858.000 → 70.179.000 ₫, dòng mới xuất hiện; mở hộp thoại xóa hiện đúng nội dung; xóa xong về 7 dòng.
- Mobile 390px: thanh điều hướng ẩn ngoài màn hình (x = −240), mở ra x = 0 rộng 240px, chạm vùng mờ đóng lại về −240; rail hiện đủ thanh tỷ trọng.
- Dữ liệu sau kiểm thử: `investment_transactions` 8 dòng, `expense_transactions` 6 dòng, `cash_flow_transactions` 0 dòng, `cross_ledger_sync_dismissals` 0 dòng — không còn dữ liệu thử.

## 5. Ghi chú / việc còn lại

- Đặc tả có nhắc lịch vạn niên kèm **âm lịch 1950–2060**; bản này dùng flatpickr dương lịch giống các màn hình đã có, chưa có âm lịch.
- Cột `use_cash` chưa có trong Supabase nên nhóm "Dùng tiền mặt mua / gửi mới" chưa xuất hiện với dữ liệu hiện tại. `sodautu.py` và `cash.py` đều đã dò cột và tự bỏ qua khi thiếu; muốn bật thì chạy `db/them_cot_use_cash.sql` (cần người dùng đồng ý trước khi đổi schema).
- Ô "Số tiền" vẫn là `type="number"` nên chưa có dấu phân cách nghìn khi nhập.
- `app.py` đang chạy (tiến trình cũ) cần khởi động lại để nhận route mới.
