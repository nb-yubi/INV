# File: db_connection.py
# Module kết nối tập trung đến Supabase (PostgreSQL trên Supabase)
# Các file khác chỉ cần: from db_connection import supabase, get_supabase
#
# Cấu hình đọc từ file .env cùng thư mục (hoặc biến môi trường của hệ thống):
#   SUPABASE_URL=...
#   SUPABASE_KEY=...
# Không hard-code khoá trong mã nguồn nữa.

import os
import sys

# Console Windows đôi khi dùng codepage không hỗ trợ tiếng Việt (vd cp950) -> ép UTF-8 để print không lỗi.
for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):
        pass

from supabase import create_client, Client
from supabase.lib.client_options import SyncClientOptions

# Thời gian chờ tối đa cho 1 truy vấn PostgREST (giây). Mặc định của thư viện là
# 120 giây — quá lâu, giao diện sẽ đứng ở "Đang lưu…" nếu mạng/DB treo.
try:
    _TG_CHO_SUPABASE = int(os.getenv("SUPABASE_TIMEOUT") or 30)
except ValueError:
    _TG_CHO_SUPABASE = 30

THU_MUC_GOC = os.path.dirname(os.path.abspath(__file__))


def _bo_ngoac(value: str) -> str:
    """Bỏ nháy bao ngoài nếu có (giữ nguyên nội dung bên trong)."""
    if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
        return value[1:-1]
    return value


def nap_dotenv(duong_dan: str | None = None) -> None:
    """Nạp .env đơn giản (không cần thư viện ngoài).

    Không ghi đè biến môi trường đã có sẵn của hệ thống.
    """
    path = duong_dan or os.path.join(THU_MUC_GOC, ".env")
    try:
        with open(path, encoding="utf-8") as f:
            for raw in f:
                dong = raw.strip()
                if not dong or dong.startswith("#") or "=" not in dong:
                    continue
                khoa, _, gia_tri = dong.partition("=")
                khoa = khoa.strip()
                if khoa.startswith("export "):
                    khoa = khoa[len("export "):].strip()
                if not khoa:
                    continue
                os.environ.setdefault(khoa, _bo_ngoac(gia_tri.strip()))
    except FileNotFoundError:
        pass


nap_dotenv()

# --- CẤU HÌNH KẾT NỐI ---
SUPABASE_URL = (os.getenv("SUPABASE_URL") or "").strip()
SUPABASE_KEY = (os.getenv("SUPABASE_KEY") or "").strip()

if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError(
        "Thiếu SUPABASE_URL hoặc SUPABASE_KEY.\n"
        f"Tạo file {os.path.join(THU_MUC_GOC, '.env')} với nội dung:\n"
        "  SUPABASE_URL=https://<project>.supabase.co\n"
        "  SUPABASE_KEY=<publishable key>"
    )

_client: Client | None = None


def get_supabase() -> Client:
    """Trả về client Supabase (tạo 1 lần duy nhất, tái sử dụng cho toàn app)."""
    global _client
    if _client is None:
        _client = create_client(
            SUPABASE_URL,
            SUPABASE_KEY,
            options=SyncClientOptions(postgrest_client_timeout=_TG_CHO_SUPABASE),
        )
    return _client


# Dùng trực tiếp nếu muốn (khuyến nghị: get_supabase())
supabase: Client = get_supabase()


# --- CÁC HÀM DÙNG CHUNG ---
def fetch_all(table: str, columns: str = "*") -> list[dict]:
    """Đọc toàn bộ dữ liệu từ một bảng."""
    try:
        res = supabase.table(table).select(columns).execute()
        return res.data or []
    except Exception as e:
        print(f"Lỗi khi đọc bảng '{table}':", e)
        return []


def insert_row(table: str, data: dict) -> list[dict] | None:
    """Thêm 1 dòng vào bảng."""
    try:
        res = supabase.table(table).insert(data).execute()
        return res.data
    except Exception as e:
        print(f"Lỗi khi thêm dữ liệu vào '{table}':", e)
        return None


def update_row(table: str, match_column: str, match_value, data: dict) -> list[dict] | None:
    """Cập nhật các dòng thỏa điều kiện match_column = match_value."""
    try:
        res = (
            supabase.table(table)
            .update(data)
            .eq(match_column, match_value)
            .execute()
        )
        return res.data
    except Exception as e:
        print(f"Lỗi khi cập nhật '{table}':", e)
        return None


def delete_row(table: str, match_column: str, match_value) -> list[dict] | None:
    """Xóa các dòng thỏa điều kiện match_column = match_value."""
    try:
        res = supabase.table(table).delete().eq(match_column, match_value).execute()
        return res.data
    except Exception as e:
        print(f"Lỗi khi xóa dữ liệu trong '{table}':", e)
        return None


# --- KIỂM TRA KẾT NỐI KHI CHẠY TRỰC TIẾP FILE NÀY ---
if __name__ == "__main__":
    print("Đang kiểm tra kết nối đến Supabase...")
    data = fetch_all("investment_transactions")
    if data:
        print(f"Kết nối OK! Bảng investment_transactions có {len(data)} dòng:")
        for row in data:
            print(row)
    else:
        print("Không có dữ liệu hoặc có lỗi kết nối (xem thông báo ở trên).")
