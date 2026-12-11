# -*- coding: utf-8 -*-
# File: app.py
# Web app tối giản: màn hình đăng nhập + trang chủ tạm sau khi đăng nhập.
# Chạy:  WPy64-3.13.12.0\python\python.exe app.py  ->  http://127.0.0.1:5000

import os
import sys
from datetime import timedelta
from dotenv import load_dotenv
from flask import Flask, render_template
from supabase import create_client

load_dotenv()  # đọc file .env khi chạy trên máy bạn

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY")
supabase = create_client(SUPABASE_URL, SUPABASE_KEY)


sys.stdout.reconfigure(encoding="utf-8", errors="replace")
sys.stderr.reconfigure(encoding="utf-8", errors="replace")

from flask import Flask, redirect, render_template, request, session, url_for

import auth
from db_connection import get_supabase  # noqa: F401  (khởi tạo kết nối 1 lần)
from chitieu import bp as chitieu_bp
from cash import bp as cash_bp
from sodautu import bp as sodautu_bp

THU_MUC_GOC = os.path.dirname(os.path.abspath(__file__))
TEP_SECRET = os.path.join(THU_MUC_GOC, ".secret_key")


def _secret_key() -> str:
    """Ưu tiên biến môi trường; nếu không có thì lưu 1 khoá ngẫu nhiên vào .secret_key."""
    key = os.getenv("FLASK_SECRET_KEY")
    if key:
        return key
    if os.path.exists(TEP_SECRET):
        with open(TEP_SECRET, encoding="utf-8") as f:
            key = f.read().strip()
        if key:
            return key
    key = os.urandom(32).hex()
    with open(TEP_SECRET, "w", encoding="utf-8") as f:
        f.write(key)
    return key


app = Flask(__name__)
app.secret_key = _secret_key()
app.permanent_session_lifetime = timedelta(hours=12)
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=False,  # đổi thành True khi chạy HTTPS
)
app.json.ensure_ascii = False
app.register_blueprint(sodautu_bp, url_prefix="/sodautu")
app.register_blueprint(chitieu_bp, url_prefix="/sodautu/chi-tieu")
app.register_blueprint(cash_bp, url_prefix="/sodautu/dong-tien")


@app.before_request
def _chan_khi_chua_dang_nhap():
    """Màn hình sổ đầu tư chỉ dùng được sau khi đăng nhập."""
    if request.path.startswith("/sodautu") and not session.get("user"):
        return redirect(url_for("login"))

ERR_SAI = "Tài khoản hay mật mã không đúng, xin kiểm tra lại."
ERR_TRONG = "Vui lòng nhập đủ tài khoản và mật mã."
ERR_HET_PHIEN = "Phiên làm việc đã hết hạn, vui lòng tải lại trang và thử lại."
ERR_KET_NOI = "Không kết nối được tới Supabase. Vui lòng thử lại sau ít phút."


@app.route("/")
def root():
    return redirect(url_for("index") if session.get("user") else url_for("login"))


@app.route("/login", methods=["GET", "POST"])
def login():
    if session.get("user"):
        return redirect(url_for("index"))

    error = None
    taikhoan = ""

    if request.method == "POST":
        taikhoan = (request.form.get("taikhoan") or "").strip()
        matma = request.form.get("matma") or ""

        if not auth.csrf_hop_le(session, request.form.get("csrf_token", "")):
            error = ERR_HET_PHIEN
        elif not taikhoan or not matma:
            error = ERR_TRONG
        else:
            ip = request.remote_addr or "unknown"
            con_lai = auth.so_giay_bi_khoa(ip)
            if con_lai:
                error = (
                    f"Bạn đã nhập sai {auth.GIOI_HAN_SAI} lần. "
                    f"Vui lòng thử lại sau {con_lai} giây."
                )
            else:
                try:
                    ten = auth.kiem_tra_dang_nhap(taikhoan, matma)
                except auth.LoiKetNoiDuLieu:
                    error = ERR_KET_NOI
                else:
                    if ten:
                        auth.xoa_lan_sai(ip)
                        session.clear()
                        session.permanent = True
                        session["user"] = ten
                        return redirect(url_for("index"))
                    auth.ghi_nhan_sai(ip)
                    error = ERR_SAI

    return render_template(
        "login.html",
        error=error,
        taikhoan=taikhoan,
        csrf_token=auth.tao_csrf(session),
    )


@app.route("/index")
def index():
    if not session.get("user"):
        return redirect(url_for("login"))
    return render_template(
        "index.html", user=session["user"], csrf_token=auth.tao_csrf(session)
    )


@app.route("/logout", methods=["POST"])
def logout():
    if auth.csrf_hop_le(session, request.form.get("csrf_token", "")):
        session.clear()
    return redirect(url_for("login"))


if __name__ == "__main__":
    print("Mở http://127.0.0.1:5000 trên trình duyệt")
    app.run(host="127.0.0.1", port=5000, debug=False)
