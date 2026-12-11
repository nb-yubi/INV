# Dựng màn hình Sổ Đầu Tư — Quản Lý Danh Mục

- **Thời gian:** 2026-12-10 15:35
- **Loại:** UI mới
- **Tệp liên quan:** `templates/sodautu.html`, `static/ledger.css`, `static/ledger.js`, `sodautu.py`, `price_source.py`, `app.py`, `templates/index.html`, `db/them_cot_use_cash.sql`
- **Trạng thái:** Hoàn tất (phần lấy giá tự động chờ nâng cấp vnstock)

## Yêu cầu (nguyên văn)

> (Theo đặc tả `docs/1.sodautu_quanlydanhmuc.md`) Dựng màn hình Sổ Đầu Tư — Quản Lý Danh Mục:
> thanh điều hướng trái có bộ đếm theo kênh + liên kết báo cáo + thanh phân bổ vốn, 4 thẻ KPI,
> dải tiền mặt còn giữ kèm Nạp tiền / Rút tiền, biểu mẫu thêm giao dịch tự đổi trường theo 5 kênh,
> bảng 9 cột có tìm kiếm / lọc / sắp xếp / khoảng ngày / sửa nội tuyến / xóa có xác nhận / làm mới giá.
> Ngày hiển thị `YYYY/MM/DD`, lưu `YYYY-MM-DD`.

Ba câu hỏi đã chốt với người dùng:

1. Lưu dữ liệu ở **Supabase** (bảng `investment_transactions`), không dùng `localStorage`.
2. **Không** làm lịch vạn niên / âm lịch — chỉ lịch dương.
3. Giá cổ phiếu lấy tự động qua **vnstock** khi bấm "Làm mới giá".

## 1. Nội dung hiện tại (trước khi sửa)

Trước yêu cầu này dự án chỉ có màn hình đăng nhập và một trang chủ tạm:

`templates/index.html`

```html
  <main class="workspace">
    <span class="badge">Đã đăng nhập</span>
    <h1>Xin chào, {{ user }}</h1>
    <p class="workspace__lead">Đây là màn hình tạm sau khi đăng nhập thành công bằng bảng login.</p>
  </main>
```

`app.py` chỉ có 4 route, chưa có màn hình nghiệp vụ nào:

```python
@app.route("/")
def root(): ...

@app.route("/login", methods=["GET", "POST"])
def login(): ...

@app.route("/index")
def index(): ...

@app.route("/logout", methods=["POST"])
def logout(): ...
```

Chưa có: bảng giao dịch, KPI, biểu mẫu nhập, bộ lọc, mã CSS/JS nào cho sổ đầu tư.

## 2. Nội dung sau khi sửa

### 2.1. Màn hình mới `templates/sodautu.html` (rút gọn phần đầu)

```html
  <aside class="rail" id="category-rail" aria-label="Bộ lọc kênh đầu tư">
    <div class="rail__head">
      <span class="rail__mark" aria-hidden="true">SĐ</span>
      <div>
        <div class="rail__name">Sổ Đầu Tư</div>
        <div class="rail__sub">Quản lý danh mục</div>
      </div>
      <button class="rail__close" id="rail-close" type="button" aria-label="Đóng thanh điều hướng">×</button>
    </div>

    <nav class="rail__group" id="rail-categories">
      <div class="rail__label">Kênh đầu tư</div>
      <button class="rail__item is-active" type="button" data-cat="">
        <span>Tất cả tài sản</span><span class="rail__count" data-count="all">0</span>
      </button>
      ...
    </nav>
```

4 thẻ KPI:

```html
      <section class="kpi-grid">
        <article class="kpi kpi--primary">
          <div class="kpi__label">Tổng vốn ròng</div>
          <div class="kpi__value" id="kpi-total">0 ₫</div>
          <div class="kpi__meta" id="kpi-total-meta">5 kênh tài sản</div>
        </article>
        ...
      </section>
```

Dải tiền mặt + nút thao tác nhanh:

```html
      <section class="cash-strip">
        <div class="cash-strip__main">
          <div class="cash-strip__label">Tiền mặt còn giữ (chờ đầu tư)</div>
          <div class="cash-strip__value" id="cash-balance">0 ₫</div>
          <div class="cash-strip__actions">
            <button class="btn btn--ghost btn--sm" type="button" data-nap-tien>Nạp tiền</button>
            <button class="btn btn--ghost btn--sm" type="button" data-rut-tien>Rút tiền</button>
          </div>
        </div>
```

Bảng 9 cột (giữ đúng thứ tự đặc tả §4.2):

```html
            <thead>
              <tr>
                <th>Ngày</th>
                <th>Loại đầu tư</th>
                <th>Tài sản &amp; chi tiết</th>
                <th class="ta-r">Giá hiện tại</th>
                <th class="ta-r">Chênh lệch</th>
                <th class="ta-r">Số tiền (VNĐ)</th>
                <th class="ta-r">Tổng chênh lệch</th>
                <th class="ta-r">Lãi / Kỳ vọng</th>
                <th class="ta-c">Thao tác</th>
              </tr>
            </thead>
```

### 2.2. CSS mới `static/ledger.css` — dùng token của `DESIGN.md`

```css
:root {
  --primary: #00324b;
  --primary-container: #1b4965;
  --on-primary-container: #c9e6ff;
  --secondary: #006a60;
  --success: #137333;
  --error: #ba1a1a;
  --surface: #f8f9fb;
  --surface-lowest: #ffffff;
  --outline-variant: #c1c7ce;

  --font-display: "Space Grotesk", "Segoe UI", system-ui, sans-serif;
  --font-body: "Commissioner", "Segoe UI", system-ui, sans-serif;
  --font-mono: "Space Mono", "Consolas", ui-monospace, monospace;
}
```

Ô ngày có biểu tượng lịch, lịch flatpickr đổi sang bảng màu của app:

```css
.field input[data-f="tx_date"],
#inv-ledger-date-from,
#inv-ledger-date-to {
  padding-right: 26px;
  background-image: url("data:image/svg+xml;charset=utf-8,...");
  background-repeat: no-repeat;
  background-position: right 8px center;
}
```

### 2.3. Backend `sodautu.py` (Blueprint, gắn vào app đăng nhập)

```python
bp = Blueprint("sodautu", __name__)

@bp.route("/")
def trang_chu():
    return render_template("sodautu.html")

@bp.route("/api/records/<ma>", methods=["PATCH", "PUT"])
def api_sua(ma: str): ...

def tao_app() -> Flask:
    """Tạo Flask app riêng để chạy độc lập màn hình này."""
    app = Flask(__name__)
    app.json.ensure_ascii = False
    app.register_blueprint(bp)
    return app
```

Trong `app.py`:

```python
from sodautu import bp as sodautu_bp
...
app.register_blueprint(sodautu_bp, url_prefix="/sodautu")


@app.before_request
def _chan_khi_chua_dang_nhap():
    """Màn hình sổ đầu tư chỉ dùng được sau khi đăng nhập."""
    if request.path.startswith("/sodautu") and not session.get("user"):
        return redirect(url_for("login"))
```

Trong `templates/index.html` thêm lối vào:

```html
    <p>
      <a class="btn btn--primary" href="{{ url_for('sodautu.trang_chu') }}">Mở Sổ đầu tư — Quản lý danh mục</a>
    </p>
```

### 2.4. Công thức tự tính đúng đặc tả §3.2 (`static/ledger.js`)

```js
      var phiTien = Math.round(qty * gia * phi / 100);
      var tong = act === 'Mua' ? Math.round(qty * gia + phiTien) : Math.max(0, Math.round(qty * gia - phiTien));
```

```js
    if (cat === 'Tiết kiệm') {
      var thang = ky || 12;
      var duKien = Math.round(tienGoc * (lai / 100) * (thang / 12));
      chu = 'Lãi dự kiến ' + thang + ' tháng: ' + tien(duKien) + ' (chưa tính thuế)';
    } else if (cat === 'Tự động sinh lời') {
      chu = 'Ước tính mỗi tháng: ' + tien(Math.round(tienGoc * (lai / 100) / 12)) + ' (chưa tính thuế)';
    }
```

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Màn hình sổ đầu tư | Không có | `templates/sodautu.html` đầy đủ theo đặc tả |
| Nơi truy cập | — | `http://127.0.0.1:5000/sodautu/` sau khi đăng nhập (hoặc chạy riêng `sodautu.py`) |
| Lưu dữ liệu | — | Supabase `investment_transactions` (thêm/sửa/xóa qua API) |
| Ngày | — | Lưu `YYYY-MM-DD`, hiển thị + lọc `YYYY/MM/DD` |
| KPI | — | 4 thẻ: tổng vốn ròng, cổ phiếu & CCQ, tiết kiệm & sinh lời, lãi đã ghi nhận |
| Tiền mặt | — | Dải riêng + nút Nạp tiền / Rút tiền mở sẵn biểu mẫu |
| Biểu mẫu nhập | — | Tự đổi trường theo 5 kênh, tự tính phí/thuế, tổng tiền, lãi dự kiến |
| Bảng | — | 9 cột, tìm kiếm, lọc kênh/hành động, sắp xếp, khoảng ngày, sửa nội tuyến, xóa có xác nhận |
| Giá cổ phiếu | — | Nút "Làm mới giá" gọi `price_source.lay_gia()`; bấm vào ô giá để nhập tay |
| Đăng nhập | Trang chủ tạm | Có thêm liên kết mở sổ đầu tư |

## 4. Kiểm chứng

Chạy `sodautu.py` (cổng 5001) và `app.py` (cổng 5000) rồi kiểm tra bằng trình duyệt headless:

- `/api/data` trả 7 giao dịch, 3 mã giá (FPT, HPG, VCB).
- Tải trang: **0 lỗi console, 0 request lỗi**; bộ đếm đúng `7 / 3 / 1 / 1 / 1 / 1`.
- KPI sau khi sửa công thức tiền mặt: tổng vốn ròng `758.065.950 ₫`, cổ phiếu & CCQ `251.407.950 ₫`,
  tiết kiệm & sinh lời `470.000.000 ₫`, lãi đã ghi nhận `5.058.000 ₫`, tiền mặt còn giữ `36.658.000 ₫`.
- Phân bổ vốn: Cổ phiếu 15,9% · Tiết kiệm 46,2% · CCQ 17,2% · Tự động sinh lời 15,8% · Tiền mặt 4,8%.
- Thêm giao dịch thử (cổ phiếu 100 CP × 150.000 ₫, phí 0,15%) → tiền phí `22.500 ₫`, tổng `15.022.500 ₫`;
  đổi sang Bán tự chuyển phí `0,25%` → `14.962.500 ₫`. Lưu thành công rồi xóa lại, dữ liệu về 7 dòng.
- Lọc theo kênh Cổ phiếu → 3 dòng; tìm "VCB" → 1 dòng; khoảng ngày 15–30/11 → 4 dòng; sắp xếp theo số tiền giảm dần đúng.
- Sửa nội tuyến đổi ghi chú rồi khôi phục; xóa có hộp thoại xác nhận hiển thị đúng nội dung.
- Giao diện 390×844: thanh điều hướng thu thành drawer, không tràn ngang (`scrollWidth = 390`), biểu mẫu 1 cột.
- Tích hợp: chưa đăng nhập `GET /sodautu/` → 302 sang `/login`; có phiên → 200, `LEDGER_GOC = "/sodautu/"`, tải đủ 7 dòng.
- Nút "Làm mới giá" khi chưa cấu hình vnstock: hiện cảnh báo vàng hướng dẫn nâng cấp, không vỡ giao diện.

## 5. Ghi chú / việc còn lại

- **vnstock hiện là 4.0.8 — đã ngừng hoạt động từ 10/11/2026**, lại tự ghi khối hướng dẫn vào `AGENTS.md`
  khi bị `import` (đã gỡ khối đó khỏi `AGENTS.md` ngay sau khi phát hiện). `price_source.py` vì vậy **không**
  import vnstock khi phiên bản < 6; cần nâng lên `vnstock 6.0.1 + vnstock-oapi 0.1.2` và đặt `VNSTOCK_SOURCE`
  trong `.env` thì nút "Làm mới giá" mới chạy tự động. Chưa cài gì thêm vì quy định dự án phải hỏi trước.
  → **Đã thay bằng nguồn công khai SSI/VNDirect ở mục [11](2026-12-10_06_sua-loi-lam-moi-gia.md).**
- Cột `use_cash` (ô "Trừ từ tiền mặt còn giữ") chưa có trong DB → ô này tự ẩn. Muốn bật, chạy
  `db/them_cot_use_cash.sql` trong Supabase SQL Editor.
- Đã bổ sung `detail_summary` còn trống cho 6 dòng dữ liệu cũ (chỉ điền chỗ NULL, không đổi số liệu).
- Lịch vạn niên / âm lịch không làm theo lựa chọn của người dùng.
- Ba liên kết "Báo cáo lời lỗ CP", "Quản lý dòng tiền", "Quản lý chi tiêu" hiện báo "chưa được xây dựng".
