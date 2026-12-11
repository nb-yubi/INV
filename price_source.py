# -*- coding: utf-8 -*-
# File: price_source.py
# Lấy giá hiện tại của cổ phiếu từ nguồn công khai, không cần gói hay khoá API.
#
# Vì sao không dùng vnstock: gói `vnstock` đã bị gỡ khỏi PyPI (mọi đường dẫn
# đều 404, pip không tìm thấy bản nào để cài), bản 4.0.8 còn trong máy đã ngừng
# hoạt động từ 10/11/2026 và khi bị import còn tự ghi vào AGENTS.md.
#
# Nguồn dùng ở đây:
#   1. SSI iBoard  — matchedPrice (đơn vị đồng)
#   2. VNDirect    — close (đơn vị nghìn đồng, nhân 1000)
#
# Cả hai đều là API công khai, không cần đăng ký.

from __future__ import annotations

import requests

TIMEOUT = 12
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}


class KhongLayDuocGia(Exception):
    """Không lấy được giá — kèm hướng dẫn cho người dùng."""


def thong_tin_nguon() -> dict:
    """Mô tả ngắn nguồn giá, để giao diện hiển thị cho người dùng."""
    return {
        "nguon": "SSI iBoard",
        "du_phong": "VNDirect",
        "san_sang": True,
        "chi_tiet": "Nguồn công khai, không cần cài thêm gói hay khoá API.",
    }


def _so(v) -> float | None:
    try:
        so = float(v)
    except (TypeError, ValueError):
        return None
    return so if so > 0 else None


def _tu_ssi(ma: str) -> float | None:
    """Giá khớp gần nhất từ SSI iBoard (đơn vị đồng)."""
    r = requests.get(
        f"https://iboard-query.ssi.com.vn/stock/{ma}", timeout=TIMEOUT, headers=UA
    )
    r.raise_for_status()
    d = (r.json() or {}).get("data") or {}
    for khoa in ("matchedPrice", "lastMatchedPrice", "closePrice", "refPrice"):
        gia = _so(d.get(khoa))
        if gia:
            return gia
    return None


def _tu_vndirect(ma: str) -> float | None:
    """Giá đóng cửa gần nhất từ VNDirect (API trả đơn vị nghìn đồng)."""
    r = requests.get(
        "https://api-finfo.vndirect.com.vn/v4/stock_prices",
        params={"sort": "date:desc", "q": f"code:{ma}", "size": 1},
        timeout=TIMEOUT,
        headers=UA,
    )
    r.raise_for_status()
    dong = (r.json() or {}).get("data") or []
    if not dong:
        return None
    gia = _so(dong[0].get("close"))
    return round(gia * 1000, 2) if gia else None


def lay_gia(ma_cp: list[str]) -> tuple[dict[str, float], dict[str, str], dict[str, str]]:
    """Trả về (giá, lỗi, nguồn đã dùng cho từng mã)."""
    if not ma_cp:
        raise KhongLayDuocGia("Chưa có mã cổ phiếu nào để cập nhật.")

    gia: dict[str, float] = {}
    loi: dict[str, str] = {}
    nguon: dict[str, str] = {}

    for ma in ma_cp:
        da_thu = []
        for ten, ham in (("SSI iBoard", _tu_ssi), ("VNDirect", _tu_vndirect)):
            try:
                g = ham(ma)
                if g:
                    gia[ma] = round(g, 2)
                    nguon[ma] = ten
                    break
                da_thu.append(f"{ten}: không có giá")
            except Exception as e:  # lỗi mạng / mã sai / nguồn đổi định dạng
                da_thu.append(f"{ten}: {type(e).__name__}")
        else:
            loi[ma] = "Không lấy được giá (" + "; ".join(da_thu) + ")."

    return gia, loi, nguon
