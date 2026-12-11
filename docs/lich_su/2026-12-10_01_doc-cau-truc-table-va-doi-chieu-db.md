# Đọc `Cau_truc_table.md` và đối chiếu với DB thật

- **Thời gian:** 2026-12-10 14:45
- **Loại:** Tài liệu / Kiểm tra
- **Tệp liên quan:** `docs/Cau_truc_table.md`, `db_connection.py`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> bạn đọc file docs/Cau_truc_table.md để hiểu cấu trúc table trước, sau đó tôi sẽ yêu cầu viết chương trình

## 1. Nội dung hiện tại (trước khi sửa)

Chưa đọc tài liệu. Chưa biết DB thật có khớp schema trong tài liệu hay không.

## 2. Nội dung sau khi sửa

**Không sửa mã nguồn.** Đã đọc 304 dòng tài liệu và truy vấn thử Supabase để đối chiếu.

Schema tài liệu gồm:

| # | Bảng / View | Vai trò |
|---|---|---|
| 1 | `investment_transactions` | Sổ đầu tư 5 kênh, 8 hành động |
| 2 | `stock_market_prices` + `v_stock_pnl_report` | Giá thị trường & lời/lỗ cổ phiếu |
| 3 | `cash_flow_transactions` + `v_cash_pool_summary` | Quỹ tiền mặt chờ đầu tư |
| 4 | `expense_transactions`, `expense_monthly_budgets`, `v_expense_monthly_summary` | Chi tiêu & ngân sách tháng |
| 5 | `cross_ledger_sync_dismissals` | Chặn tái tạo bản ghi đồng bộ đã xoá tay |

## 3. Kết quả đối chiếu DB

Project đang nối: `qleyhjemwvfpdqgkuwnc.supabase.co` (cấu hình trong `.env`).

| Đối tượng | Trạng thái | Số dòng |
|---|---|---|
| `investment_transactions` | đủ 25 cột | 7 |
| `stock_market_prices` | đủ | 3 |
| `expense_transactions` | đủ | 5 |
| `expense_monthly_budgets` | đủ | 1 |
| `cash_flow_transactions` | đủ | 0 |
| `cross_ledger_sync_dismissals` | đủ | 0 |
| `v_stock_pnl_report` | chạy được | 3 mã |
| `v_cash_pool_summary` | chạy được | 1 |
| `v_expense_monthly_summary` | chạy được | 1 |

→ Schema DB **khớp 100%** với tài liệu.

## 4. Điểm cần nhớ khi lập trình

- `category` và `action` là CHECK constraint, phải đúng **dấu tiếng Việt**.
- Cột dùng theo `category`: Cổ phiếu/CCQ → `quantity`, `unit_price`, `fee_pct`, `fee_amount`,
  `ref_price`; Tiết kiệm/TĐSL → `institution_name`, `term_months`, `interest_rate`,
  `renewal_type`, `interest_cycle`, `liquidity_type`; Tiền mặt → `cash_source`, `cash_purpose`.
- `id` là `VARCHAR(36)` do ứng dụng sinh, DB không tự tăng.
- Không có trigger `updated_at` → khi update phải tự set.
- `v_stock_pnl_report`: `realized_pnl` phụ thuộc `ref_price`; nếu `ref_price` NULL thì lãi đã chốt = 0.
- `budget_month` dạng `YYYY/MM`, còn `tx_date` dạng `YYYY-MM-DD`; view tự `REPLACE` khi join.
- `v_cash_pool_summary`: `cash_balance = inflow − reinvest − withdraw`.

## 5. Ghi chú / việc còn lại

- Phát hiện project mới **không còn bảng `TAIKHOAN`** → đã báo cho người dùng (mục 7).
