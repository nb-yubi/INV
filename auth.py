# File: auth.py
# Xác thực đăng nhập dựa trên bảng login (Supabase).
# Các file khác chỉ cần: from auth import kiem_tra_dang_nhap
#
# Mật mã được lưu dưới dạng băm scrypt (không lưu mật mã thô).
# Dữ liệu cũ dạng plaintext vẫn đăng nhập được và sẽ tự động được nâng cấp
# sang dạng băm ngay sau lần đăng nhập thành công đầu tiên.
#
# Chế độ an toàn hơn (khuyến nghị): chạy db/bao_mat_dang_nhap.sql (bcrypt + RPC),
# sau đó bỏ comment AUTH_RPC=dang_nhap trong .env.

from __future__ import annotations

import base64
import hashlib
import hmac
import os
import secrets
import time
from collections import defaultdict

from db_connection import supabase

# --- TÊN BẢNG / CỘT (đổi ở đây hoặc qua biến môi trường nếu DB khác) ---
BANG_TAIKHOAN = os.getenv("AUTH_TABLE", "login")
COT_TAIKHOAN = os.getenv("AUTH_USER_COLUMN", "account")
COT_MATMA = os.getenv("AUTH_PASS_COLUMN", "pass")
AUTH_RPC = (os.getenv("AUTH_RPC") or "").strip()

# --- THAM SỐ BĂM MẬT MÃ (scrypt) ---
_N, _R, _P, _DAI_KHOA = 2**14, 8, 1, 32
_GIOTI_HAN_BO_NHO = 64 * 1024 * 1024
_TIEN_TO = "scrypt"

# Nếu tên cột chưa đúng, tự dò cột trông giống tài khoản / mật khẩu trong bảng.
_GOI_Y_TAIKHOAN = (
    "account", "username", "user_name", "user", "account_name",
    "taikhoan", "ten_dang_nhap", "email", "login",
)
_GOI_Y_MATMA = ("pass", "password", "matma", "passwd", "password_hash", "hash")

_COT_TU_DONG: tuple[str, str] | None = None

# --- Chống dò mật mã: sai quá N lần trong cửa sổ thời gian thì tạm khoá ---
GIOI_HAN_SAI = 5
CUA_SO_GIAY = 300


class LoiKetNoiDuLieu(Exception):
    """Không đọc được bảng login (mạng/Supabase/RPC...)."""


def _bang_nhau(a: bytes, b: bytes) -> bool:
    """So sánh kiểu hằng thời gian để không lộ thông tin qua thời gian phản hồi."""
    return hmac.compare_digest(a, b)


# --- BĂM / KIỂM TRA MẬT MÃ ---
def bam_matma(matma: str) -> str:
    """Trả về chuỗi băm scrypt: scrypt$n$r$p$salt$hash (base64)."""
    salt = os.urandom(16)
    dk = hashlib.scrypt(
        matma.encode("utf-8"),
        salt=salt,
        n=_N,
        r=_R,
        p=_P,
        dklen=_DAI_KHOA,
        maxmem=_GIOTI_HAN_BO_NHO,
    )
    return "$".join(
        (
            _TIEN_TO,
            str(_N),
            str(_R),
            str(_P),
            base64.b64encode(salt).decode("ascii"),
            base64.b64encode(dk).decode("ascii"),
        )
    )


def kiem_tra_matma(matma: str, luu: str) -> bool | None:
    """Kiểm tra mật mã với chuỗi đã lưu.

    Trả về True/False nếu chuỗi đã lưu là dạng băm scrypt,
    trả về None nếu là định dạng khác (plaintext cũ, bcrypt...).
    """
    phan = (luu or "").split("$")
    if len(phan) != 6 or phan[0] != _TIEN_TO:
        return None
    try:
        n, r, p = int(phan[1]), int(phan[2]), int(phan[3])
        salt = base64.b64decode(phan[4])
        mong_doi = base64.b64decode(phan[5])
        dk = hashlib.scrypt(
            matma.encode("utf-8"),
            salt=salt,
            n=n,
            r=r,
            p=p,
            dklen=len(mong_doi),
            maxmem=_GIOTI_HAN_BO_NHO,
        )
    except (TypeError, ValueError):
        return False
    return hmac.compare_digest(dk, mong_doi)


# --- ĐỌC DỮ LIỆU ĐĂNG NHẬP ---
def _do_cot() -> tuple[str, str]:
    """Trả về (cột tài khoản, cột mật mã) — đọc 1 dòng mẫu để tự dò nếu cần."""
    global _COT_TU_DONG
    if _COT_TU_DONG is not None:
        return _COT_TU_DONG

    cot_taikhoan, cot_matma = COT_TAIKHOAN, COT_MATMA
    try:
        res = supabase.table(BANG_TAIKHOAN).select("*").limit(1).execute()
        if res.data:
            ten_cot = [str(k) for k in (res.data[0] or {}).keys()]
            theo_chu_thuong = {c.lower(): c for c in ten_cot}
            cot_taikhoan = next(
                (theo_chu_thuong[k] for k in _GOI_Y_TAIKHOAN if k in theo_chu_thuong),
                cot_taikhoan,
            )
            cot_matma = next(
                (theo_chu_thuong[k] for k in _GOI_Y_MATMA if k in theo_chu_thuong),
                cot_matma,
            )
    except Exception:
        # Bảng chưa tồn tại / lỗi mạng: để _doc_tai_khoan báo lỗi có ngữ cảnh.
        pass

    _COT_TU_DONG = (cot_taikhoan, cot_matma)
    return _COT_TU_DONG


def _doc_tai_khoan(taikhoan: str) -> dict | None:
    """Lấy 1 dòng theo tài khoản. Trả về None nếu không có."""
    cot_taikhoan, cot_matma = _do_cot()
    try:
        res = (
            supabase.table(BANG_TAIKHOAN)
            .select(f"{cot_taikhoan},{cot_matma}")
            .eq(cot_taikhoan, taikhoan)
            .limit(1)
            .execute()
        )
    except Exception as e:  # lỗi mạng, sai URL/key, bảng không tồn tại...
        print("[LOGIN-DB-ERROR]", repr(e))
        raise LoiKetNoiDuLieu(str(e)) from e

    rows = res.data or []
    return rows[0] if rows else None


def _nang_cap_matma(taikhoan: str, matma: str) -> None:
    """Băm lại mật mã đang lưu dạng thô (chạy 1 lần cho mỗi tài khoản)."""
    cot_taikhoan, cot_matma = _do_cot()
    try:
        supabase.table(BANG_TAIKHOAN).update({cot_matma: bam_matma(matma)}).eq(
            cot_taikhoan, taikhoan
        ).execute()
    except Exception as e:  # thiếu quyền ghi (RLS) cũng không được chặn đăng nhập
        thong_diep = str(e)
        if "22001" in thong_diep or "too long" in thong_diep:
            print(
                "[AUTH-UPGRADE] Cột mật mã quá ngắn để chứa chuỗi băm. Chạy lệnh sau:\n"
                f"  alter table public.{BANG_TAIKHOAN} "
                f"alter column {cot_matma} type text;"
            )
        else:
            print("[AUTH-UPGRADE-ERROR]", repr(e))


def _dang_nhap_qua_rpc(taikhoan: str, matma: str) -> str | None:
    """Đăng nhập qua hàm RPC (bcrypt phía Postgres, không trả mật mã về client)."""
    try:
        res = supabase.rpc(AUTH_RPC, {"p_account": taikhoan, "p_pass": matma}).execute()
    except Exception as e:
        print("[LOGIN-RPC-ERROR]", repr(e))
        raise LoiKetNoiDuLieu(str(e)) from e

    du_lieu = res.data
    if isinstance(du_lieu, list):
        du_lieu = du_lieu[0] if du_lieu else None
    if isinstance(du_lieu, dict):
        du_lieu = du_lieu.get(COT_TAIKHOAN) or next(iter(du_lieu.values()), None)
    if not du_lieu:
        return None
    return str(du_lieu)


def kiem_tra_dang_nhap(taikhoan: str, matma: str) -> str | None:
    """Kiểm tra tài khoản/mật mã.

    Trả về TÊN TÀI KHOẢN đúng (đã chuẩn hoá theo DB) nếu hợp lệ, ngược lại None.
    Ném LoiKetNoiDuLieu nếu không truy vấn được DB.
    """
    taikhoan = (taikhoan or "").strip()
    matma = matma or ""
    if not taikhoan or not matma:
        return None

    if AUTH_RPC:
        return _dang_nhap_qua_rpc(taikhoan, matma)

    row = _doc_tai_khoan(taikhoan)
    if not row:
        return None

    cot_taikhoan, cot_matma = _do_cot()
    luu = str(row.get(cot_matma) or "")
    if not luu:
        return None

    hop_le = kiem_tra_matma(matma, luu)
    if hop_le is None:
        if luu.startswith("$2"):
            # Hash bcrypt của Postgres: phải xác thực qua RPC.
            print("[AUTH] Cột mật mã là bcrypt; hãy bật AUTH_RPC trong .env")
            raise LoiKetNoiDuLieu("Cần AUTH_RPC để xác thực mật mã bcrypt")
        # Dữ liệu cũ dạng plaintext.
        hop_le = _bang_nhau(matma.encode("utf-8"), luu.encode("utf-8"))
        if hop_le:
            _nang_cap_matma(taikhoan, matma)

    if not hop_le:
        return None
    return str(row.get(cot_taikhoan) or taikhoan)


# --- Đếm số lần nhập sai theo IP (lưu trong RAM, reset khi khởi động lại app) ---
_LAN_SAI: dict[str, list[float]] = defaultdict(list)


def _don_cu(ip: str) -> list[float]:
    moc = time.time() - CUA_SO_GIAY
    con_lai = [t for t in _LAN_SAI[ip] if t >= moc]
    _LAN_SAI[ip] = con_lai
    return con_lai


def so_giay_bi_khoa(ip: str) -> int:
    """Số giây còn bị khoá (0 = không bị khoá)."""
    con_lai = _don_cu(ip)
    if len(con_lai) < GIOI_HAN_SAI:
        return 0
    return max(1, int(CUA_SO_GIAY - (time.time() - con_lai[0])))


def ghi_nhan_sai(ip: str) -> None:
    _don_cu(ip).append(time.time())


def xoa_lan_sai(ip: str) -> None:
    _LAN_SAI.pop(ip, None)


# --- CSRF token cho form đăng nhập ---
def tao_csrf(session) -> str:
    token = session.get("_csrf_token")
    if not token:
        token = secrets.token_urlsafe(32)
        session["_csrf_token"] = token
    return token


def csrf_hop_le(session, token: str) -> bool:
    that = session.get("_csrf_token") or ""
    if not that or not token:
        return False
    return hmac.compare_digest(str(that), str(token))


# --- TIỆN ÍCH: TẠO CHUỖI BĂM ĐỂ CẬP NHẬT THỦ CÔNG ---
def _in_chuoi_bam(taikhoan: str) -> None:
    import getpass

    while True:
        lan_1 = getpass.getpass("Mật mã mới: ")
        if not lan_1:
            print("Mật mã rỗng, thử lại.")
            continue
        lan_2 = getpass.getpass("Nhập lại mật mã: ")
        if lan_1 != lan_2:
            print("Hai lần nhập không khớp, thử lại.")
            continue
        break

    chuoi_bam = bam_matma(lan_1)
    print("\nChạy câu SQL sau trong Supabase SQL Editor:\n")
    print(
        f"update public.{BANG_TAIKHOAN} "
        f"set {COT_MATMA} = '{chuoi_bam}' "
        f"where {COT_TAIKHOAN} = '{taikhoan}';"
    )
    print()


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(
        description="Tạo chuỗi băm scrypt để cập nhật mật mã trong bảng đăng nhập."
    )
    parser.add_argument("--account", default="", help="Tên tài khoản cần cập nhật")
    args = parser.parse_args()

    ten = args.account or input("Tên tài khoản: ").strip()
    _in_chuoi_bam(ten)
