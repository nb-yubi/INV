# -*- coding: utf-8 -*-
# File: sodautu.py
# Màn hình "Sổ Đầu Tư — Quản Lý Danh Mục" theo docs/1.sodautu_quanlydanhmuc.md
# Dữ liệu: Supabase — bảng investment_transactions + stock_market_prices
#
# Chạy:  .\WPy64-3.13.12.0\python\python.exe sodautu.py
#         -> http://127.0.0.1:5000

from __future__ import annotations

import datetime as dt
import os
import sys
import uuid

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
sys.stderr.reconfigure(encoding="utf-8", errors="replace")

from flask import Blueprint, Flask, jsonify, render_template, request

import price_source
from db_connection import supabase

bp = Blueprint("sodautu", __name__)

BANG = "investment_transactions"
BANG_GIA = "stock_market_prices"

KENH = ["Cổ phiếu", "Tiết kiệm", "Chứng chỉ quỹ", "Tự động sinh lời", "Tiền mặt"]

HANH_DONG = {
    "Cổ phiếu": ["Mua", "Bán", "Cổ tức"],
    "Tiết kiệm": ["Gửi mới", "Rút gốc", "Nhận lãi"],
    "Chứng chỉ quỹ": ["Mua", "Bán", "Nhận lãi"],
    "Tự động sinh lời": ["Nạp tiền", "Rút tiền", "Nhận lãi", "Tái đầu tư"],
    "Tiền mặt": ["Nạp tiền", "Rút tiền", "Tái đầu tư"],
}

PHI_MAC_DINH = {("Cổ phiếu", "Mua"): 0.15, ("Cổ phiếu", "Bán"): 0.25}
PHI_MAC_DINH_KHAC = 0.50

COT_SO = (
    "quantity", "unit_price", "fee_pct", "fee_amount", "ref_price",
    "interest_rate", "total_amount",
)

# --- Dò cột tuỳ chọn use_cash (chỉ dò 1 lần) ---
_co_use_cash: bool | None = None


def co_use_cash() -> bool:
    """Cột use_cash có tồn tại không (xem db/them_cot_use_cash.sql)."""
    global _co_use_cash
    if _co_use_cash is None:
        try:
            supabase.table(BANG).select("use_cash").limit(1).execute()
            _co_use_cash = True
        except Exception:
            _co_use_cash = False
    return _co_use_cash


# --------------------------------------------------------------------------
# Định dạng số kiểu Việt Nam
# --------------------------------------------------------------------------
def _tien(x) -> str:
    return f"{float(x):,.0f}".replace(",", ".")


def _phan_tram(x) -> str:
    return f"{float(x):.2f}".rstrip("0").rstrip(".").replace(".", ",")


def _gop(*phan) -> str:
    return " · ".join(str(p).strip() for p in phan if p not in (None, "", "None"))


# --------------------------------------------------------------------------
# Đọc / chuẩn hoá dữ liệu
# --------------------------------------------------------------------------
def _so(v):
    if v in (None, ""):
        return None
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def _so_nguyen(v):
    s = _so(v)
    return None if s is None else int(s)


def _chuan_hoa_doc(row: dict) -> dict:
    """Chuyển numeric Decimal -> float để JSON trả về được."""
    ket_qua = dict(row)
    for cot in COT_SO:
        if cot not in ket_qua:
            continue
        so = _so(ket_qua[cot])
        ket_qua[cot] = so if cot == "ref_price" else (so or 0.0)
    if not co_use_cash():
        ket_qua["use_cash"] = False
    # Cổ phiếu: "Nhận lãi" chính là cổ tức -> hiển thị thành hành động "Cổ tức".
    if ket_qua.get("category") == "Cổ phiếu" and ket_qua.get("action") == "Nhận lãi":
        ket_qua["action"] = "Cổ tức"
        mo_ta = ket_qua.get("detail_summary") or ""
        if mo_ta.startswith("Nhận lãi"):
            ket_qua["detail_summary"] = "Cổ tức tiền mặt" + mo_ta[len("Nhận lãi"):]
    return ket_qua


def doc_giao_dich() -> list[dict]:
    res = (
        supabase.table(BANG)
        .select("*")
        .order("tx_date", desc=True)
        .order("created_at", desc=True)
        .execute()
    )
    return [_chuan_hoa_doc(r) for r in (res.data or [])]


def doc_bang_gia() -> dict:
    res = supabase.table(BANG_GIA).select("*").execute()
    return {
        r["ticker"]: {
            "current_price": _so(r.get("current_price")) or 0.0,
            "price_source": r.get("price_source") or "Thủ công",
            "updated_at": r.get("updated_at"),
        }
        for r in (res.data or [])
    }


# --------------------------------------------------------------------------
# Chuẩn bị 1 dòng để ghi xuống DB (tính phí, tổng tiền, mô tả, hiệu suất)
# --------------------------------------------------------------------------
def _tao_mo_ta(row: dict) -> str:
    cat, act = row["category"], row["action"]

    if cat in ("Cổ phiếu", "Chứng chỉ quỹ") and act in ("Mua", "Bán"):
        don_vi = "CP" if cat == "Cổ phiếu" else "CCQ"
        return _gop(
            f"{act} {_tien(row['quantity'] or 0)} {don_vi}",
            f"giá {_tien(row['unit_price'] or 0)} ₫",
            f"phí {_phan_tram(row['fee_pct'] or 0)}% ({_tien(row['fee_amount'] or 0)} ₫)",
        )

    if act == "Nhận lãi":
        if cat == "Cổ phiếu":
            so_luong = _so(row.get("quantity")) or 0
            if so_luong > 0 and not (_so(row.get("total_amount")) or 0):
                return _gop(f"Cổ tức cổ phiếu {_tien(so_luong)} CP")
            return _gop("Cổ tức tiền mặt", f"{_tien(row['total_amount'] or 0)} ₫")
        return _gop("Nhận lãi", f"{_tien(row['total_amount'] or 0)} ₫", row.get("institution_name"))

    if cat == "Tiết kiệm":
        return _gop(
            f"{act} {_tien(row['total_amount'] or 0)} ₫",
            row.get("institution_name"),
            f"kỳ hạn {row['term_months']} tháng" if row.get("term_months") else None,
            f"{_phan_tram(row['interest_rate'])}%/năm" if row.get("interest_rate") else None,
            row.get("renewal_type"),
        )

    if cat == "Tự động sinh lời":
        return _gop(
            row.get("institution_name"),
            f"{_phan_tram(row['interest_rate'])}%/năm" if row.get("interest_rate") else None,
            row.get("interest_cycle"),
            row.get("liquidity_type"),
        )

    if cat == "Tiền mặt":
        return _gop(
            f"{act} {_tien(row['total_amount'] or 0)} ₫",
            row.get("cash_source"),
            row.get("cash_purpose"),
        )

    return _gop(act, row.get("asset"))


def _tao_hieu_suat(row: dict) -> str | None:
    cat, act = row["category"], row["action"]
    if cat in ("Cổ phiếu", "Chứng chỉ quỹ") and act in ("Mua", "Bán"):
        gia = row.get("unit_price") or 0
        gia_von = row.get("ref_price") or 0
        if gia > 0 and gia_von > 0:
            pct = (gia_von - gia) / gia * 100
            return f"{pct:+.1f}%".replace(".", ",")
    if row.get("interest_rate"):
        return f"{_phan_tram(row['interest_rate'])}%/năm"
    return None


def chuan_bi_ghi(d: dict) -> dict:
    """Chuẩn hoá payload từ UI thành 1 dòng của investment_transactions."""
    cat = (d.get("category") or "").strip()
    act = (d.get("action") or "").strip()

    if cat not in KENH:
        raise ValueError("Loại đầu tư không hợp lệ.")
    if act not in HANH_DONG[cat]:
        raise ValueError("Hành động không hợp lệ với kênh đã chọn.")

    asset = (d.get("asset") or "").strip()
    if not asset:
        raise ValueError("Chưa nhập mã / tên tài sản.")

    ngay = (d.get("tx_date") or "").strip() or dt.date.today().isoformat()
    try:
        ngay_chuan = dt.date.fromisoformat(ngay).isoformat()
    except ValueError as e:
        raise ValueError("Ngày giao dịch không đúng định dạng YYYY-MM-DD.") from e

    row = {
        "id": (d.get("id") or "").strip() or str(uuid.uuid4()),
        "tx_date": ngay_chuan,
        "category": cat,
        # DB chỉ nhận 'Nhận lãi': cổ tức cổ phiếu lưu cùng nhóm này,
        # phân biệt bằng quantity (cổ tức cổ phiếu) và total_amount (tiền mặt).
        "action": "Nhận lãi" if act == "Cổ tức" else act,
        "asset": asset,
        "quantity": None,
        "unit_price": None,
        "fee_pct": None,
        "fee_amount": None,
        "ref_price": None,
        "institution_name": None,
        "term_months": None,
        "interest_rate": None,
        "renewal_type": None,
        "interest_cycle": None,
        "liquidity_type": None,
        "cash_source": None,
        "cash_purpose": None,
        "total_amount": 0.0,
        "yield_text": (d.get("yield_text") or "").strip() or None,
        "note": (d.get("note") or "").strip() or None,
        "linked_expense_id": d.get("linked_expense_id") or None,
        "updated_at": dt.datetime.now().isoformat(timespec="seconds"),
    }
    if co_use_cash():
        row["use_cash"] = bool(d.get("use_cash"))

    # --- Nhóm Cổ phiếu / Chứng chỉ quỹ ---
    if cat in ("Cổ phiếu", "Chứng chỉ quỹ"):
        if act in ("Mua", "Bán"):
            qty = _so(d.get("quantity")) or 0
            gia = _so(d.get("unit_price")) or 0
            if qty <= 0 or gia <= 0:
                raise ValueError("Số lượng và giá phải lớn hơn 0.")

            phi = _so(d.get("fee_pct"))
            if phi is None:
                phi = PHI_MAC_DINH.get((cat, act), PHI_MAC_DINH_KHAC)

            phi_tien = round(qty * gia * phi / 100)
            if act == "Mua":
                tong = round(qty * gia + phi_tien)
            else:
                tong = max(0, round(qty * gia - phi_tien))

            row.update(
                quantity=qty,
                unit_price=gia,
                fee_pct=phi,
                fee_amount=phi_tien,
                ref_price=_so(d.get("ref_price")),
                total_amount=tong,
            )
        elif act == "Cổ tức":
            # Cổ tức tiền mặt (total_amount) hoặc cổ tức bằng cổ phiếu (quantity).
            qty = _so(d.get("quantity")) or 0
            tong = _so(d.get("total_amount")) or 0
            if qty <= 0 and tong <= 0:
                raise ValueError("Nhập số tiền cổ tức hoặc số lượng cổ phiếu được nhận.")
            if tong > 0:
                row["total_amount"] = tong
            else:
                row.update(quantity=qty, total_amount=0.0)
        else:  # Nhận lãi (lãi quỹ)
            row["total_amount"] = _so(d.get("total_amount")) or 0

    # --- Nhóm Tiết kiệm: amount do người dùng nhập ---
    elif cat == "Tiết kiệm":
        row.update(
            institution_name=(d.get("institution_name") or "").strip() or None,
            term_months=_so_nguyen(d.get("term_months")),
            interest_rate=_so(d.get("interest_rate")),
            renewal_type=(d.get("renewal_type") or "").strip() or None,
            total_amount=_so(d.get("total_amount")) or 0,
        )

    # --- Nhóm Tự động sinh lời ---
    elif cat == "Tự động sinh lời":
        row.update(
            institution_name=(d.get("institution_name") or "").strip() or None,
            interest_rate=_so(d.get("interest_rate")),
            interest_cycle=(d.get("interest_cycle") or "").strip() or None,
            liquidity_type=(d.get("liquidity_type") or "").strip() or None,
            total_amount=_so(d.get("total_amount")) or 0,
        )

    # --- Nhóm Tiền mặt ---
    else:
        row.update(
            cash_source=(d.get("cash_source") or "").strip() or None,
            cash_purpose=(d.get("cash_purpose") or "").strip() or None,
            total_amount=_so(d.get("total_amount")) or 0,
        )

    if not row["yield_text"]:
        row["yield_text"] = _tao_hieu_suat(row)
    row["detail_summary"] = _tao_mo_ta(row)
    return row


# --------------------------------------------------------------------------
# Routes
# --------------------------------------------------------------------------
@bp.route("/")
def trang_chu():
    return render_template("sodautu.html")


@bp.route("/bao-cao-loi-lo")
def bao_cao_loi_lo():
    """Báo cáo lời lỗ cổ phiếu (docs/2.baocaoloilocophieu.md)."""
    return render_template("baocaoloilocophieu.html")


@bp.route("/api/data")
def api_data():
    try:
        return jsonify(
            {
                "ok": True,
                "records": doc_giao_dich(),
                "prices": doc_bang_gia(),
                "meta": {
                    "kenh": KENH,
                    "hanh_dong": HANH_DONG,
                    "phi_mac_dinh": {
                        "Cổ phiếu": {"Mua": 0.15, "Bán": 0.25},
                        "Chứng chỉ quỹ": {"Mua": 0.5, "Bán": 0.5},
                    },
                    "co_use_cash": co_use_cash(),
                    "nguon_gia": price_source.thong_tin_nguon(),
                },
            }
        )
    except Exception as e:
        return jsonify({"ok": False, "error": f"Không đọc được dữ liệu: {e}"}), 500


@bp.route("/api/records", methods=["POST"])
def api_them():
    try:
        row = chuan_bi_ghi(request.get_json(silent=True) or {})
        res = supabase.table(BANG).insert(row).execute()
        return jsonify({"ok": True, "record": _chuan_hoa_doc(res.data[0])})
    except ValueError as e:
        return jsonify({"ok": False, "error": str(e)}), 400
    except Exception as e:
        return jsonify({"ok": False, "error": f"Không lưu được: {e}"}), 500


@bp.route("/api/records/<ma>", methods=["PATCH", "PUT"])
def api_sua(ma: str):
    try:
        payload = request.get_json(silent=True) or {}
        payload["id"] = ma
        row = chuan_bi_ghi(payload)
        row.pop("id", None)
        res = supabase.table(BANG).update(row).eq("id", ma).execute()
        if not res.data:
            return jsonify({"ok": False, "error": "Không tìm thấy giao dịch."}), 404
        return jsonify({"ok": True, "record": _chuan_hoa_doc(res.data[0])})
    except ValueError as e:
        return jsonify({"ok": False, "error": str(e)}), 400
    except Exception as e:
        return jsonify({"ok": False, "error": f"Không cập nhật được: {e}"}), 500


@bp.route("/api/records/<ma>", methods=["DELETE"])
def api_xoa(ma: str):
    try:
        res = supabase.table(BANG).delete().eq("id", ma).execute()
        if not res.data:
            return jsonify({"ok": False, "error": "Không tìm thấy giao dịch."}), 404
        return jsonify({"ok": True})
    except Exception as e:
        return jsonify({"ok": False, "error": f"Không xóa được: {e}"}), 500


@bp.route("/api/prices/refresh", methods=["POST"])
def api_lam_moi_gia():
    try:
        ma_cp = sorted(
            {
                str(r.get("asset") or "").strip().upper()
                for r in doc_giao_dich()
                if r.get("category") == "Cổ phiếu"
            }
            - {""}
        )
        if not ma_cp:
            return jsonify({"ok": False, "error": "Chưa có mã cổ phiếu nào để cập nhật."}), 400

        try:
            gia, loi, nguon = price_source.lay_gia(ma_cp)
        except price_source.KhongLayDuocGia as e:
            return jsonify({"ok": False, "error": str(e), "prices": doc_bang_gia()})

        if gia:
            now = dt.datetime.now().isoformat(timespec="seconds")
            dong = [
                {
                    "ticker": ma,
                    "current_price": round(g, 2),
                    "price_source": nguon.get(ma, "Tự động"),
                    "updated_at": now,
                }
                for ma, g in gia.items()
            ]
            supabase.table(BANG_GIA).upsert(dong, on_conflict="ticker").execute()

        return jsonify(
            {
                "ok": bool(gia),
                "cập_nhật": list(gia),
                "lỗi": loi,
                "prices": doc_bang_gia(),
            }
        )
    except Exception as e:
        return jsonify({"ok": False, "error": f"Không cập nhật được giá: {e}"}), 500


@bp.route("/api/prices", methods=["PUT", "POST"])
def api_gia_thu_cong():
    """Nhập giá thủ công cho 1 mã (dùng khi chưa cấu hình được vnstock)."""
    try:
        d = request.get_json(silent=True) or {}
        ma = (d.get("ticker") or "").strip().upper()
        gia = _so(d.get("current_price"))
        if not ma or gia is None or gia < 0:
            return jsonify({"ok": False, "error": "Mã cổ phiếu hoặc giá không hợp lệ."}), 400
        supabase.table(BANG_GIA).upsert(
            [
                {
                    "ticker": ma,
                    "current_price": round(gia, 2),
                    "price_source": "Thủ công",
                    "updated_at": dt.datetime.now().isoformat(timespec="seconds"),
                }
            ],
            on_conflict="ticker",
        ).execute()
        return jsonify({"ok": True, "prices": doc_bang_gia()})
    except Exception as e:
        return jsonify({"ok": False, "error": f"Không lưu được giá: {e}"}), 500


def tao_app() -> Flask:
    """Tạo Flask app riêng để chạy độc lập màn hình này."""
    app = Flask(__name__)
    app.json.ensure_ascii = False
    app.register_blueprint(bp)
    return app


if __name__ == "__main__":
    cong = int(os.getenv("PORT") or 5000)
    print(f"Mở http://127.0.0.1:{cong} trên trình duyệt")
    tao_app().run(host="127.0.0.1", port=cong, debug=False)
