-- =====================================================================
-- Cột tuỳ chọn cho màn hình Sổ Đầu Tư — Quản Lý Danh Mục
-- Dùng cho ô "Trừ từ tiền mặt còn giữ (tái đầu tư)".
-- Chạy 1 lần trong Supabase -> SQL Editor. Nếu chưa chạy, màn hình vẫn
-- hoạt động nhưng ô này bị khoá và KPI "Đã tái đầu tư" chỉ tính lệnh Tái đầu tư.
-- =====================================================================

alter table public.investment_transactions
    add column if not exists use_cash boolean not null default false;

comment on column public.investment_transactions.use_cash is
    'TRUE nếu lệnh Mua/Gửi mới được trừ từ quỹ tiền mặt còn giữ (tái đầu tư)';

notify pgrst, 'reload schema';
