-- =====================================================================
-- BẢO MẬT ĐĂNG NHẬP (tuỳ chọn, khuyến nghị)
-- Chạy toàn bộ file này trong Supabase -> SQL Editor.
-- Sau khi chạy: bỏ dấu # ở dòng AUTH_RPC=dang_nhap trong .env rồi khởi động lại app.
--
-- Mô hình: mật mã lưu dạng bcrypt (pgcrypto) trong cột pass;
-- client chỉ gọi hàm dang_nhap(), không đọc được bảng login.
-- =====================================================================

-- 1) Bật pgcrypto (Supabase để extension trong schema extensions)
create extension if not exists pgcrypto with schema extensions;

-- 2) Cột pass phải đủ dài để chứa chuỗi băm (bcrypt ~60, scrypt ~87 ký tự)
alter table public.login alter column pass type text;

-- 3) Hàm kiểm tra đăng nhập: chạy bằng quyền chủ bảng, không trả mật mã/hash
create or replace function public.dang_nhap(p_account text, p_pass text)
returns text
language sql
security definer
set search_path = public, extensions
as $$
  select l.account
  from public.login l
  where l.account = p_account
    and l.pass = extensions.crypt(p_pass, l.pass)
  limit 1;
$$;

revoke all on function public.dang_nhap(text, text) from public;
grant execute on function public.dang_nhap(text, text) to anon, authenticated;

-- 4) Chuyển mật mã thô hiện có sang bcrypt (bỏ qua giá trị đã là bcrypt/scrypt)
update public.login
set pass = extensions.crypt(pass, extensions.gen_salt('bf', 12))
where pass not like '$2%'
  and pass not like 'scrypt$%';

-- Nếu tài khoản đã bị app nâng cấp sang scrypt (không thể dịch ngược),
-- đặt lại mật mã trực tiếp bằng câu lệnh sau (đổi giá trị cho đúng):
-- update public.login
-- set pass = extensions.crypt('mat-khau-moi', extensions.gen_salt('bf', 12))
-- where account = 'pb.ngocbich';

-- 5) Chặn client đọc/ghi trực tiếp bảng login; chỉ dùng qua hàm dang_nhap()
do $$
declare p record;
begin
  for p in
    select policyname
    from pg_policies
    where schemaname = 'public' and tablename = 'login'
  loop
    execute format('drop policy %I on public.login', p.policyname);
  end loop;
end $$;

alter table public.login enable row level security;
revoke all on public.login from anon, authenticated;

-- 6) Nạp lại schema cache của PostgREST
notify pgrst, 'reload schema';
