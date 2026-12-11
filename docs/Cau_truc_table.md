-- ============================================================================
-- CẤU TRÚC BẢNG SQL TOÀN BỘ HỆ THỐNG — SỔ ĐẦU TƯ & QUẢN LÝ TÀI CHÍNH GIA ĐÌNH
-- Bao gồm 4 phân hệ:
--   1. Sổ Đầu Tư (investment_transactions)
--   2. Báo Cáo Lời Lỗ Cổ Phiếu (stock_market_prices, v_stock_pnl_report)
--   3. Quản Lý Dòng Tiền & Tiền Mặt (cash_flow_transactions, v_cash_pool_summary)
--   4. Quản Lý Chi Tiêu (expense_transactions, expense_monthly_budgets, v_expense_monthly_summary)
--   5. Đồng bộ hai chiều Dòng tiền <-> Chi tiêu (cross_ledger_sync_dismissals)
--
-- Quy ước định dạng thời gian:
--   - Lưu trữ chuẩn DATE (YYYY-MM-DD) để tối ưu tìm kiếm theo khoảng ngày (Từ ... Đến ...).
--   - Hiển thị trên toàn bộ UI theo định dạng năm/tháng/ngày (YYYY/MM/DD) và năm/tháng (YYYY/MM).
-- Tương thích: PostgreSQL 14+ / MySQL 8.0+ / SQLite 3.35+
-- ============================================================================


-- ============================================================================
-- 1. SỔ ĐẦU TƯ — BẢNG GIAO DỊCH ĐA KÊNH (investment_transactions)
-- Dùng cho màn hình: Sổ Đầu Tư — Quản Lý Danh Mục (SoDauTu.html)
-- Chức năng: Lưu toàn bộ giao dịch Mua, Bán, Gửi mới, Rút gốc, Nhận lãi,
--            Nạp tiền, Rút tiền trên 5 kênh tài sản.
-- ============================================================================
BEGIN;
CREATE TABLE investment_transactions (
    id                  VARCHAR(36)     PRIMARY KEY,
    tx_date             DATE            NOT NULL,               -- Ngày giao dịch (hiển thị YYYY/MM/DD)
    category            VARCHAR(32)     NOT NULL
                        CHECK (category IN (
                            'Cổ phiếu',
                            'Tiết kiệm',
                            'Chứng chỉ quỹ',
                            'Tự động sinh lời',
                            'Tiền mặt'
                        )),
    action              VARCHAR(24)     NOT NULL
                        CHECK (action IN (
                            'Mua', 'Bán', 'Nhận lãi',
                            'Gửi mới', 'Rút gốc',
                            'Nạp tiền', 'Tái đầu tư', 'Rút tiền'
                        )),
    asset               VARCHAR(120)    NOT NULL,               -- Mã CP (FPT, HPG), tên sổ TK, mã CCQ, ví...

    -- Nhóm trường chi tiết cho Cổ phiếu & Chứng chỉ quỹ
    quantity            DECIMAL(15, 4)  NULL DEFAULT 0
                        CHECK (quantity >= 0),                  -- Số lượng CP / CCQ
    unit_price          DECIMAL(15, 2)  NULL DEFAULT 0
                        CHECK (unit_price >= 0),                -- Giá khớp / NAV (VNĐ)
    fee_pct             DECIMAL(6, 3)   NULL DEFAULT 0,         -- Tỷ lệ phí & thuế (%)
    fee_amount          DECIMAL(15, 2)  NULL DEFAULT 0,         -- Tiền phí & thuế (VNĐ)
    ref_price           DECIMAL(15, 2)  NULL,                   -- Giá bán mục tiêu (Mua) hoặc Giá vốn TB (Bán)

    -- Nhóm trường chi tiết cho Tiết kiệm & Tự động sinh lời
    institution_name    VARCHAR(100)    NULL,                   -- Ngân hàng (bank) hoặc Nền tảng/Ví (platform)
    term_months         INTEGER         NULL
                        CHECK (term_months IS NULL OR term_months > 0), -- Kỳ hạn (tháng)
    interest_rate       DECIMAL(5, 2)   NULL
                        CHECK (interest_rate IS NULL OR interest_rate >= 0), -- Lãi suất (%/năm)
    renewal_type        VARCHAR(40)     NULL,                   -- Tái tục gốc / Tái tục gốc & lãi / Tất toán cuối kỳ
    interest_cycle      VARCHAR(40)     NULL,                   -- Hàng ngày / Hàng tháng / Nhập gốc tự động
    liquidity_type      VARCHAR(40)     NULL,                   -- Linh hoạt rút 24/7 / T+0 / Khóa ngắn hạn

    -- Nhóm trường chi tiết cho Tiền mặt
    cash_source         VARCHAR(120)    NULL,                   -- Nguồn / Tài khoản tiền mặt
    cash_purpose        VARCHAR(80)     NULL,                   -- Rút ra không còn đầu tư / Chờ tái đầu tư / Nạp thêm vốn

    -- Thông tin tổng hợp & hiển thị
    detail_summary      VARCHAR(255)    NULL,                   -- Chuỗi mô tả chi tiết hiển thị trên bảng
    total_amount        DECIMAL(18, 2)  NOT NULL DEFAULT 0,     -- Tổng thanh toán / giá trị giao dịch (VNĐ)
    yield_text          VARCHAR(32)     NULL,                   -- Hiệu suất / lãi suất hiển thị (VD: +14,8%, 5,8%/năm)
    note                TEXT            NULL,                   -- Ghi chú cá nhân
    linked_expense_id   VARCHAR(36)     NULL,                   -- Mã liên kết nếu đồng bộ từ Quản lý chi tiêu

    created_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_inv_tx_date     ON investment_transactions (tx_date DESC);
CREATE INDEX idx_inv_category    ON investment_transactions (category);
CREATE INDEX idx_inv_action      ON investment_transactions (action);
CREATE INDEX idx_inv_asset       ON investment_transactions (asset);

comment on table  investment_transactions.tx_date            	is 'Ngày giao dịch (hiển thị YYYY/MM/DD)';
comment on table  investment_transactions.asset            		is 'Mã CP';
comment on table  investment_transactions.quantity            	is 'Số lượng CP / CCQ';
comment on table  investment_transactions.unit_price            is 'Giá khớp / NAV (VNĐ)';
comment on table  investment_transactions.fee_pct            	is 'Tỷ lệ phí & thuế (%)';
comment on table  investment_transactions.fee_amount            is 'Tiền phí & thuế (VNĐ)';
comment on table  investment_transactions.ref_price            is 'Giá bán mục tiêu (Mua) hoặc Giá vốn TB (Bán)';
comment on table  investment_transactions.institution_name            is 'Ngân hàng (bank) hoặc Nền tảng/Ví (platform)';
comment on table  investment_transactions.term_months            is 'Kỳ hạn (tháng)';
comment on table  investment_transactions.interest_rate            is 'Lãi suất (%/năm)';
comment on table  investment_transactions.renewal_type            is ' Tái tục gốc / Tái tục gốc & lãi / Tất toán cuối kỳ';
comment on table  investment_transactions.interest_cycle            is 'Hàng ngày / Hàng tháng / Nhập gốc tự động';
comment on table  investment_transactions.liquidity_type            is 'Linh hoạt rút 24/7 / T+0 / Khóa ngắn hạn';
comment on table  investment_transactions.cash_source            is 'Nguồn / Tài khoản tiền mặ';
comment on table  investment_transactions.cash_purpose            is 'Rút ra không còn đầu tư / Chờ tái đầu tư / Nạp thêm vốn';
comment on table  investment_transactions.detail_summary            is 'Chuỗi mô tả chi tiết hiển thị trên bảng';
comment on table  investment_transactions.total_amount            is 'Tổng thanh toán / giá trị giao dịch (VNĐ)';
comment on table  investment_transactions.yield_text            is 'Hiệu suất / lãi suất hiển thị (VD: +14,8%, 5,8%/năm)';
comment on table  investment_transactions.note            is 'Ghi chú cá nhân';
comment on table  investment_transactions.linked_expense_id            is 'Mã liên kết nếu đồng bộ từ Quản lý chi tiêu';
COMMIT;

-- ============================================================================
-- 2. BÁO CÁO LỜI LỖ CỔ PHIẾU (stock_market_prices & v_stock_pnl_report)
-- Dùng cho màn hình: Báo Cáo Lời Lỗ Cổ Phiếu (BaoCaoLoiLoCoPhieu.html)
-- Chức năng: Lưu giá thị trường cập nhật theo mã CP và tổng hợp SL Mua/Bán,
--            giá vốn TB, phí & thuế, lãi/lỗ đã chốt và lãi/lỗ mục tiêu.
-- ============================================================================
CREATE TABLE stock_market_prices (
    ticker              VARCHAR(16)     PRIMARY KEY,            -- Mã cổ phiếu viết hoa (FPT, HPG, VCB...)
    current_price       DECIMAL(15, 2)  NOT NULL DEFAULT 0,     -- Giá hiện tại / Giá đóng cửa (VNĐ)
    price_source        VARCHAR(40)     NULL DEFAULT 'Thủ công',-- Nguồn giá (VNDirect / SSI / Thủ công)
    updated_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE VIEW v_stock_pnl_report AS
SELECT
    t.asset                                                         AS ticker,
    SUM(CASE WHEN t.action = 'Mua' THEN t.quantity ELSE 0 END)      AS buy_qty,
    SUM(CASE WHEN t.action = 'Bán' THEN t.quantity ELSE 0 END)      AS sell_qty,
    SUM(CASE WHEN t.action = 'Mua' THEN t.quantity ELSE 0 END)
      - SUM(CASE WHEN t.action = 'Bán' THEN t.quantity ELSE 0 END)  AS holding_qty,
    CASE
        WHEN SUM(CASE WHEN t.action = 'Mua' THEN t.quantity ELSE 0 END) > 0
        THEN ROUND(
            SUM(CASE WHEN t.action = 'Mua' THEN t.quantity * t.unit_price ELSE 0 END)
            / SUM(CASE WHEN t.action = 'Mua' THEN t.quantity ELSE 0 END),
            0
        )
        ELSE MAX(CASE WHEN t.action = 'Bán' THEN COALESCE(t.ref_price, 0) ELSE 0 END)
    END                                                             AS avg_buy_price,
    COALESCE(p.current_price, 0)                                    AS current_price,
    SUM(CASE WHEN t.action = 'Mua' THEN t.total_amount ELSE 0 END)  AS total_buy_cost,
    SUM(CASE WHEN t.action = 'Bán' THEN t.total_amount ELSE 0 END)  AS total_sell_proceeds,
    SUM(COALESCE(t.fee_amount, 0))                                  AS total_fees,
    SUM(CASE
        WHEN t.action = 'Bán' AND COALESCE(t.ref_price, 0) > 0
            THEN ROUND((t.unit_price - t.ref_price) * t.quantity - COALESCE(t.fee_amount, 0), 0)
        WHEN t.action = 'Nhận lãi'
            THEN t.total_amount
        ELSE 0
    END)                                                            AS realized_pnl,
    SUM(CASE
        WHEN t.action = 'Mua' AND COALESCE(t.ref_price, 0) > 0
            THEN ROUND((t.ref_price - t.unit_price) * t.quantity - COALESCE(t.fee_amount, 0), 0)
        ELSE 0
    END)                                                            AS target_pnl,
    CASE
        WHEN SUM(CASE WHEN t.action = 'Bán' THEN t.quantity ELSE 0 END) > 0
         AND SUM(CASE WHEN t.action = 'Mua' THEN t.quantity ELSE 0 END)
          <= SUM(CASE WHEN t.action = 'Bán' THEN t.quantity ELSE 0 END)
        THEN 'closed'
        ELSE 'open'
    END                                                             AS position_status
FROM investment_transactions t
LEFT JOIN stock_market_prices p ON p.ticker = t.asset
WHERE t.category = 'Cổ phiếu'
GROUP BY t.asset, p.current_price;


-- ============================================================================
-- 3. QUẢN LÝ DÒNG TIỀN & TIỀN MẶT (cash_flow_transactions & v_cash_pool_summary)
-- Dùng cho màn hình: Quản Lý Dòng Tiền & Tiền Mặt (QuanLyDongTien.html)
-- Chức năng: Theo dõi quỹ tiền mặt chờ đầu tư (Tiền vào quỹ, Tái đầu tư,
--            Rút ra ngoài) và đồng bộ khi rút tiền sang Quản lý chi tiêu.
-- ============================================================================
CREATE TABLE cash_flow_transactions (
    id                      VARCHAR(36)     PRIMARY KEY,
    tx_date                 DATE            NOT NULL,           -- Ngày phát sinh (hiển thị YYYY/MM/DD)
    flow_type               VARCHAR(16)     NOT NULL
                            CHECK (flow_type IN ('inflow', 'reinvest', 'withdraw')),
    source_category         VARCHAR(32)     NOT NULL,           -- Cổ phiếu / Tiết kiệm / Tiền mặt / Chi tiêu...
    source_account          VARCHAR(120)    NOT NULL,           -- TK Chứng khoán VPS, Ví tiền mặt, ACB...
    action_label            VARCHAR(32)     NOT NULL,           -- Bán / Nhận lãi / Nạp tiền / Tái đầu tư / Rút tiền
    amount                  DECIMAL(18, 2)  NOT NULL DEFAULT 0
                            CHECK (amount >= 0),
    note                    TEXT            NULL,
    sync_to_expense         BOOLEAN         NOT NULL DEFAULT FALSE, -- TRUE nếu rút tiền đẩy sang quỹ chi tiêu
    linked_investment_id    VARCHAR(36)     NULL,               -- FK tham chiếu investment_transactions(id)
    linked_expense_id       VARCHAR(36)     NULL,               -- FK tham chiếu expense_transactions(id)
    created_at              TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_cf_tx_date     ON cash_flow_transactions (tx_date DESC);
CREATE INDEX idx_cf_flow_type   ON cash_flow_transactions (flow_type);

CREATE VIEW v_cash_pool_summary AS
SELECT
    SUM(CASE WHEN flow_type = 'inflow'   THEN amount ELSE 0 END) AS total_inflow,
    SUM(CASE WHEN flow_type = 'reinvest' THEN amount ELSE 0 END) AS total_reinvested,
    SUM(CASE WHEN flow_type = 'withdraw' THEN amount ELSE 0 END) AS total_withdrawn,
    SUM(CASE WHEN flow_type = 'inflow'   THEN amount ELSE 0 END)
      - SUM(CASE WHEN flow_type = 'reinvest' THEN amount ELSE 0 END)
      - SUM(CASE WHEN flow_type = 'withdraw' THEN amount ELSE 0 END) AS cash_balance
FROM cash_flow_transactions;


-- ============================================================================
-- 4. QUẢN LÝ CHI TIÊU (expense_transactions, expense_monthly_budgets)
-- Dùng cho màn hình: Quản Lý Chi Tiêu (QuanLyChiTieu.html)
-- Chức năng: Ghi nhận Nạp tiền vào quỹ, Chuyển sang đầu tư, các khoản chi
--            theo danh mục và kiểm soát hạn mức ngân sách theo tháng.
-- ============================================================================
CREATE TABLE expense_transactions (
    id                      VARCHAR(36)     PRIMARY KEY,
    tx_date                 DATE            NOT NULL,           -- Ngày giao dịch (hiển thị YYYY/MM/DD)
    record_type             VARCHAR(20)     NOT NULL DEFAULT 'expense'
                            CHECK (record_type IN ('income', 'transfer_invest', 'expense')),
    category                VARCHAR(40)     NOT NULL
                            CHECK (category IN (
                                'Nạp tiền',
                                'Chuyển đầu tư',
                                'Ăn uống',
                                'Nhà cửa',
                                'Di chuyển',
                                'Mua sắm',
                                'Gia đình & Khác'
                            )),
    tx_group                VARCHAR(32)     NOT NULL
                            CHECK (tx_group IN ('Thiết yếu', 'Linh hoạt', 'Thu nhập', 'Đầu tư')),
    title                   VARCHAR(200)    NOT NULL,           -- Nội dung khoản thu / chi
    payment_source          VARCHAR(80)     NOT NULL,           -- Tài khoản ngân hàng / Thẻ tín dụng / Ví tiền mặt / Tiền rút từ đầu tư
    amount                  DECIMAL(18, 2)  NOT NULL DEFAULT 0
                            CHECK (amount >= 0),
    note                    TEXT            NULL,
    linked_cash_flow_id     VARCHAR(36)     NULL,               -- Mã liên kết đồng bộ hai chiều với Dòng tiền
    created_at              TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_exp_tx_date    ON expense_transactions (tx_date DESC);
CREATE INDEX idx_exp_category   ON expense_transactions (category);
CREATE INDEX idx_exp_type       ON expense_transactions (record_type);

CREATE TABLE expense_monthly_budgets (
    budget_month            CHAR(7)         PRIMARY KEY,        -- Định dạng YYYY/MM (VD: '2026/12')
    limit_amount            DECIMAL(18, 2)  NOT NULL DEFAULT 25000000
                            CHECK (limit_amount > 0),
    updated_at              TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE VIEW v_expense_monthly_summary AS
SELECT
    SUBSTR(CAST(e.tx_date AS CHAR(10)), 1, 7)                       AS tx_month,
    COALESCE(b.limit_amount, 25000000)                              AS budget_limit,
    SUM(CASE WHEN e.record_type = 'expense'         THEN e.amount ELSE 0 END) AS total_spent,
    SUM(CASE WHEN e.record_type = 'income'          THEN e.amount ELSE 0 END) AS total_topup,
    SUM(CASE WHEN e.record_type = 'transfer_invest' THEN e.amount ELSE 0 END) AS total_transfer_invest,
    COALESCE(b.limit_amount, 25000000)
      - SUM(CASE WHEN e.record_type = 'expense' THEN e.amount ELSE 0 END)     AS budget_remaining
FROM expense_transactions e
LEFT JOIN expense_monthly_budgets b
       ON REPLACE(b.budget_month, '/', '-') = SUBSTR(CAST(e.tx_date AS CHAR(10)), 1, 7)
GROUP BY SUBSTR(CAST(e.tx_date AS CHAR(10)), 1, 7), b.limit_amount;


-- ============================================================================
-- 5. BẢNG THEO DÕI BỎ QUA ĐỒNG BỘ HAI CHIỀU (cross_ledger_sync_dismissals)
-- Chức năng: Ngăn tái tạo bản ghi đồng bộ nếu người dùng đã xóa thủ công
--            bản ghi được sinh tự động giữa Quản lý dòng tiền và Chi tiêu.
-- ============================================================================
CREATE TABLE cross_ledger_sync_dismissals (
    source_ledger           VARCHAR(20)     NOT NULL
                            CHECK (source_ledger IN ('cash_flow', 'expense')),
    source_record_id        VARCHAR(36)     NOT NULL,
    dismissed_at            TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (source_ledger, source_record_id)
);


-- ============================================================================
-- 6. DỮ LIỆU MẪU KHỞI TẠO (INSERT INTO)
-- ============================================================================
INSERT INTO investment_transactions
    (id, tx_date, category, action, asset, quantity, unit_price, fee_pct, fee_amount, ref_price, institution_name, term_months, interest_rate, renewal_type, interest_cycle, liquidity_type, cash_source, cash_purpose, total_amount, yield_text, note)
VALUES
    ('tx-1',  '2026-12-05', 'Cổ phiếu',         'Mua',       'FPT',                     500,  135000, 0.150, 101250, 155000, NULL,          NULL, NULL, NULL,                 NULL,                 NULL,                 NULL,                 NULL,                        67601250,  '+14,8%',   'Tích sản công nghệ dài hạn'),
    ('tx-2',  '2026-12-02', 'Tự động sinh lời', 'Gửi mới',   'Ví Sinh Lời Techcombank', 0,    0,      0,     0,      NULL,   'Techcombank', NULL, 4.50, NULL,                 'Trả lãi hàng ngày',  'Linh hoạt rút 24/7', NULL,                 NULL,                        120000000, '4,5%/năm', 'Quỹ dự phòng thanh khoản'),
    ('tx-3',  '2026-11-28', 'Chứng chỉ quỹ',    'Mua',       'DCDS (Dragon Capital)',   1800, 72500,  0.500, 652500, 80500,  NULL,          NULL, NULL, NULL,                 NULL,                 NULL,                 NULL,                 NULL,                        130500000, '+11,2%',   'Định kỳ hàng tháng (DCA)'),
    ('tx-4',  '2026-11-20', 'Tiết kiệm',        'Gửi mới',   'Sổ Tiết Kiệm ACB 12T',    0,    0,      0,     0,      NULL,   'ACB',         12,   5.80, 'Tái tục gốc',        NULL,                 NULL,                 NULL,                 NULL,                        350000000, '5,8%/năm', 'Tiết kiệm an toàn gia đình'),
    ('tx-5',  '2026-11-15', 'Cổ phiếu',         'Bán',       'HPG',                     2000, 28400,  0.250, 142000, 25800,  NULL,          NULL, NULL, NULL,                 NULL,                 NULL,                 NULL,                 NULL,                        56658000,  '+9,8%',    'Chốt lời 50% vị thế thép'),
    ('tx-6',  '2026-11-10', 'Cổ phiếu',         'Mua',       'VCB',                     1200, 91500,  0.150, 164700, 97500,  NULL,          NULL, NULL, NULL,                 NULL,                 NULL,                 NULL,                 NULL,                        109964700, '+6,6%',    'Cổ phiếu ngân hàng đầu ngành'),
    ('tx-11', '2026-11-18', 'Tiền mặt',         'Rút tiền',  'TK Chứng khoán VPS',      0,    0,      0,     0,      NULL,   NULL,          NULL, NULL, NULL,                 NULL,                 NULL,                 'TK Chứng khoán VPS', 'Rút ra không còn đầu tư',   20000000,  '—',        'Rút một phần tiền bán HPG ra chi tiêu');

INSERT INTO stock_market_prices (ticker, current_price, price_source)
VALUES
    ('FPT', 148500, 'Thị trường'),
    ('HPG', 28400,  'Thị trường'),
    ('VCB', 94200,  'Thị trường');

INSERT INTO expense_monthly_budgets (budget_month, limit_amount)
VALUES
    ('2026/12', 25000000);

INSERT INTO expense_transactions
    (id, tx_date, record_type, category, tx_group, title, payment_source, amount, note)
VALUES
    ('ex-0', '2026-12-01', 'income',  'Nạp tiền', 'Thu nhập',  'Lương tháng 12 chuyển vào quỹ chi tiêu', 'Tài khoản ngân hàng', 25000000, 'Ngân sách sinh hoạt gia đình tháng 12'),
    ('ex-1', '2026-12-08', 'expense', 'Ăn uống',  'Thiết yếu', 'Đi siêu thị WinMart cuối tuần',          'Thẻ tín dụng',        1450000,  'Thực phẩm tươi sống và đồ dùng bếp'),
    ('ex-2', '2026-12-06', 'expense', 'Nhà cửa',  'Thiết yếu', 'Tiền điện, nước & Internet tháng 12',    'Tài khoản ngân hàng', 2180000,  'Thanh toán tự động qua Techcombank'),
    ('ex-3', '2026-12-05', 'expense', 'Di chuyển','Thiết yếu', 'Đổ xăng & phí gửi xe tháng',             'Ví tiền mặt',         1650000,  'Phí gửi xe chung cư + 2 lần đổ xăng'),
    ('ex-4', '2026-12-03', 'expense', 'Mua sắm',  'Linh hoạt', 'Mua thiết bị lọc không khí phòng ngủ',   'Tiền rút từ đầu tư',  4200000,  'Dùng từ khoản rút bán HPG');
