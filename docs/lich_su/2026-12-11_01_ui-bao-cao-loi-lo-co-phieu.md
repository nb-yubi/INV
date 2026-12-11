# Dựng màn hình Báo Cáo Lời Lỗ Cổ Phiếu

- **Thời gian:** 2026-12-11 09:10
- **Loại:** UI mới
- **Tệp liên quan:** `templates/baocaoloilocophieu.html`, `static/pnl-report.css`, `static/pnl-report.js`, `sodautu.py`, `templates/sodautu.html`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> bạn đọc file /docs/2.baocaoloilocophieu.md để tạo UI mới giúp tôi

Triển khai đúng đặc tả `docs/2.baocaoloilocophieu.md` trên nền dự án Flask hiện có
(màn hình Sổ Đầu Tư), dùng lại dữ liệu Supabase và API sẵn có.

## 1. Nội dung hiện tại (trước khi sửa)

Màn hình báo cáo chỉ là một liên kết "chưa xây dựng" trong thanh điều hướng trái
của `templates/sodautu.html`:

```html
<a class="rail__link" href="#" data-chua-xay="Báo cáo lời lỗ cổ phiếu">Báo cáo lời lỗ CP <span aria-hidden="true">↗</span></a>
```

`sodautu.py` chưa có route báo cáo:

```python
@bp.route("/")
def trang_chu():
    return render_template("sodautu.html")
```

Chưa có template, CSS hay JavaScript nào cho màn hình báo cáo.

## 2. Nội dung sau khi sửa

### 2.1. Route mới trong `sodautu.py`

```python
@bp.route("/bao-cao-loi-lo")
def bao_cao_loi_lo():
    """Báo cáo lời lỗ cổ phiếu (docs/2.baocaoloilocophieu.md)."""
    return render_template("baocaoloilocophieu.html")
```

URL: `http://127.0.0.1:5000/sodautu/bao-cao-loi-lo` (đã nằm trong vùng yêu cầu đăng nhập).

### 2.2. Liên kết trong `templates/sodautu.html`

```html
<a class="rail__link" href="{{ url_for('sodautu.bao_cao_loi_lo') }}">Báo cáo lời lỗ CP <span aria-hidden="true">↗</span></a>
```

### 2.3. Template mới `templates/baocaoloilocophieu.html`

Bố cục theo đặc tả: rail trái + vùng làm việc chính.

- **Rail trái:** điều hướng 4 màn hình (Sổ giao dịch đang liên kết thật, báo cáo đang
  chọn, 2 màn hình còn lại báo "chưa xây dựng"); bộ lọc trạng thái vị thế
  `Tất cả mã` / `Đang nắm giữ` / `Đã chốt lời / lỗ` kèm số đếm; khối tỷ lệ mã có lãi
  (`#rail-win-rate`, `#rail-win-bar`, `#rail-loss-bar`) và ghi chú đã trừ phí &amp; thuế bán 0,1%.
- **4 thẻ KPI:** `#kpi-buy-cost`, `#kpi-realized`, `#kpi-target`, `#kpi-fees`.
- **Hàng phân tích:** biểu đồ thanh ngang `#pnl-bar-chart` + thẻ "Chỉ số hiệu suất"
  (`#highlight-best-*`, `#highlight-worst-*`, `#highlight-tx-count`, `#highlight-win-pct`).
- **Bảng 10 cột** (`#report-tbody`): Mã CP (nút mở rộng), Trạng thái, SL mua/bán,
  Giá vốn TB, Giá hiện tại, Giá bán/MT, Tổng chênh lệch, Phí &amp; Thuế, Lời/Lỗ ròng,
  Hiệu suất; dòng `tfoot` cộng tổng chênh lệch; dòng chi tiết mở rộng liệt kê từng lệnh.
- **Bộ lọc:** `#report-search`, `#report-sort` (4 kiểu), khoảng ngày
  `#rep-date-from` / `#rep-date-to` / `#rep-date-clear` dùng flatpickr, nút `#refresh-prices-btn`.

### 2.4. CSS mới `static/pnl-report.css`

Kế thừa toàn bộ token, rail, KPI, panel, bảng, toast từ `static/ledger.css`; bổ sung:

- style trạng thái rail đang chọn, khối tỷ lệ mã có lãi;
- lưới phân tích `analysis-grid`, biểu đồ thanh ngang, thẻ highlight;
- nút mở rộng dòng, dòng chi tiết dạng danh sách lệnh;
- responsive: 1 cột dưới 1180px, thu gọn biểu đồ và chi tiết dưới 720px.

### 2.5. JavaScript mới `static/pnl-report.js`

- Nạp dữ liệu từ `/sodautu/api/data` (dùng chung `investment_transactions` + `stock_market_prices`).
- `gop()` lọc `category = 'Cổ phiếu'` theo khoảng ngày rồi gom theo `ticker`;
  `tinhMa()` tính `buyQty/sellQty`, `buyCost`, `avgBuyPrice`, `realized`, `target`,
  `refOrSellPrice`, `netPnl`, `status` (`open`/`closed`), `roiPct` theo đúng mục 2 của đặc tả.
- `renderKPI` / `renderRail` / `renderChart` / `renderHighlights` / `renderTable`.
- Mở rộng/thu gọn chi tiết mã, lọc trạng thái, tìm mã, sắp xếp, khoảng ngày.
- "Làm mới giá" gọi `/sodautu/api/prices/refresh`; bấm vào ô giá để nhập tay qua
  `/sodautu/api/prices` (giữ hành vi như màn hình Sổ Đầu Tư).

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Route báo cáo | Không có | `GET /sodautu/bao-cao-loi-lo` |
| Liên kết rail | `href="#"` + thông báo chưa xây dựng | `url_for('sodautu.bao_cao_loi_lo')` |
| Template | Không có | `templates/baocaoloilocophieu.html` |
| CSS | Không có | `static/pnl-report.css` |
| JavaScript | Không có | `static/pnl-report.js` |
| Dữ liệu | — | Dùng lại `/api/data` và `/api/prices/*` sẵn có |

## 4. Kiểm chứng

Chạy một máy chủ Flask tạm (dữ liệu giả) rồi mở bằng trình duyệt headless:

- Trang trả về HTTP 200, tiêu đề đúng, **0 lỗi console, 0 request lỗi**.
- Với 4 mã mẫu (FPT, HPG đã chốt, VCB đang giữ, MWG đã chốt lỗ):
  - KPI: vốn 70.605.750 ₫; lãi đã chốt 1.730.500 ₫; kỳ vọng 4.462.500 ₫; phí 175.250 ₫.
  - Tỷ lệ mã có lãi 50%; biểu đồ và highlight đúng thứ tự (FPT cao nhất, MWG thấp nhất).
  - Bảng hiển thị đủ 10 cột ở khung 1440px (`clientWidth = scrollWidth = 1150`).
- Tương tác đã thử: mở rộng mã FPT (3 lệnh), lọc "Đang nắm giữ" còn 2 mã,
  tìm "VCB" còn 1 mã, sắp xếp A–Z cho thứ tự FPT, HPG, MWG, VCB.
- Mobile 390px: rail mở/đóng bằng nút, KPI và phân tích xếp 1 cột, bảng cuộn ngang.

## 5. Ghi chú / việc còn lại

- Khi chưa có giá thị trường, ô "Giá hiện tại" dùng giá vốn và ghi chú
  "Giá vốn (chưa có giá)"; bấm vào ô để nhập giá tay.
- Mã đang giữ nhưng không nhập "Giá bán MT" sẽ có kỳ vọng 0 và hiệu suất 0% —
  đúng theo công thức trong đặc tả.
- Hai màn hình "Quản lý dòng tiền" và "Quản lý chi tiêu" vẫn chưa xây dựng.
