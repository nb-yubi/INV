# -*- coding: utf-8 -*-
# File: chitieu.py
# Màn hình "Quản Lý Chi Tiêu" theo docs/3.quanlychitieu.md
# Dữ liệu: Supabase — expense_transactions + expense_monthly_budgets
#          đồng bộ hai chiều với investment_transactions (kênh Tiền mặt)
#
# Chạy:  .\WPy64-3.13.12.0\python\python.exe app.py
#         -> http://127.0.0.1:5000/sodautu/chi-tieu/

from __future__ import annotations

import datetime as dt
import re
import sys
import uuid

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
sys.stderr.reconfigure(encoding="utf-8", errors="replace")

from flask import Blueprint, jsonify, render_template, request

from db_connection import supabase

bp = Blueprint("chitieu", __name__)

BANG = "expense_transactions"
BANG_NGAN_SACH = "expense_monthly_budgets"
BANG_DAU_TU = "investment_transactions"
BANG_BO_QUA = "cross_ledger_sync_dismissals"

NGAN_SACH_MAC_DINH = 25_000_000

DANH_MUC = [
    "Nạp tiền",
    "Chuyển đầu tư",
    "Ăn uống",
    "Nhà cửa",
    "Di chuyển",
    "Mua sắm",
    "Gia đình & Khác",
]

NHOM = ("Thiết yếu", "Linh hoạt", "Thu nhập", "Đầu tư")

NHOM_MAC_DINH = {
    "Nạp tiền": "Thu nhập",
    "Chuyển đầu tư": "Đầu tư",
    "Ăn uống": "Thiết yếu",
    "Nhà cửa": "Thiết yếu",
    "Di chuyển": "Thiết yếu",
    "Mua sắm": "Linh hoạt",
    "Gia đình & Khác": "Linh hoạt",
}

NGUON_TIEN = [
    "Tài khoản ngân hàng",
    "Thẻ tín dụng",
    "Ví tiền mặt",
    "Tiền rút từ đầu tư",
]

LOAI = {"Nạp tiền": "income", "Chuyển đầu tư": "transfer_invest"}


# --------------------------------------------------------------------------
# Chuẩn hoá dữ liệu
# --------------------------------------------------------------------------
def _so(v):
    if v in (None, ""):
        return 0.0
    try:
        return float(v)
    except (TypeError, ValueError):
        return 0.0


def _chuan_hoa(row: dict) -> dict:
    ket_qua = dict(row)
    ket_qua["amount"] = _so(ket_qua.get("amount"))
    return ket_qua


def doc_chi_tieu() -> list[dict]:
    res = (
        supabase.table(BANG)
        .select("*")
        .order("tx_date", desc=True)
        .order("created_at", desc=True)
        .execute()
    )
    return [_chuan_hoa(r) for r in (res.data or [])]


def doc_ngan_sach() -> dict[str, float]:
    res = supabase.table(BANG_NGAN_SACH).select("*").execute()
    return {
        r["budget_month"]: _so(r.get("limit_amount"))
        for r in (res.data or [])
        if r.get("budget_month")
    }


def doc_rut_dau_tu() -> list[dict]:
    res = (
        supabase.table(BANG_DAU_TU)
        .select("id,tx_date,asset,cash_source,cash_purpose,total_amount,note")
        .eq("category", "Tiền mặt")
        .eq("action", "Rút tiền")
        .order("tx_date", desc=True)
        .execute()
    )
    ket_qua = []
    for r in res.data or []:
        ket_qua.append(
            {
                "id": r.get("id"),
                "tx_date": r.get("tx_date"),
                "source": r.get("cash_source") or r.get("asset") or "Sổ đầu tư",
                "purpose": r.get("cash_purpose"),
                "amount": _so(r.get("total_amount")),
                "note": r.get("note"),
                "sync_to_expense": True,
            }
        )
    return ket_qua


# --------------------------------------------------------------------------
# Đồng bộ hai chiều
# --------------------------------------------------------------------------
def _ma_bo_qua(source_ledger: str = "cash_flow") -> set[str]:
    try:
        res = supabase.table(BANG_BO_QUA).select("source_record_id").eq(
            "source_ledger", source_ledger
        ).execute()
        return {r.get("source_record_id") for r in (res.data or [])}
    except Exception as e:  # bảng có thể chưa được tạo
        print("Bỏ qua kiểm tra đồng bộ:", e)
        return set()


def _rut_khong_dong_bo() -> set[str]:
    """Khoản rút tiền mặt được đánh dấu không đẩy sang quỹ chi tiêu."""
    try:
        res = (
            supabase.table("cash_flow_transactions")
            .select("id")
            .eq("sync_to_expense", False)
            .execute()
        )
        return {r.get("id") for r in (res.data or [])}
    except Exception:
        return set()


def _dong_bo_rut_dau_tu() -> None:
    """Sổ đầu tư -> Chi tiêu: khoản Rút tiền (Tiền mặt) thành Nạp tiền vào quỹ."""
    try:
        rut = doc_rut_dau_tu()
        if not rut:
            return
        bo_qua = _ma_bo_qua("cash_flow") | _rut_khong_dong_bo()
        hien_co = {
            r.get("linked_cash_flow_id")
            for r in doc_chi_tieu()
            if r.get("record_type") == "income"
        }
        dong = []
        for w in rut:
            ma = w.get("id")
            if not ma or ma in bo_qua or ma in hien_co:
                continue
            dong.append(
                {
                    "id": str(ma),
                    "tx_date": w.get("tx_date") or dt.date.today().isoformat(),
                    "record_type": "income",
                    "category": "Nạp tiền",
                    "tx_group": "Thu nhập",
                    "title": "Rút tiền từ đầu tư · " + str(w.get("source") or ""),
                    "payment_source": "Tiền rút từ đầu tư",
                    "amount": w.get("amount") or 0,
                    "note": w.get("note") or w.get("purpose"),
                    "linked_cash_flow_id": str(ma),
                    "updated_at": dt.datetime.now().isoformat(timespec="seconds"),
                }
            )
        if dong:
            supabase.table(BANG).insert(dong).execute()
    except Exception as e:
        print("Lỗi đồng bộ rút đầu tư -> chi tiêu:", e)


def _dong_bo_chuyen_dau_tu() -> None:
    """Chi tiêu -> Sổ đầu tư: khoản Chuyển đầu tư thành Tiền mặt/Nạp tiền."""
    try:
        res = supabase.table(BANG).select("*").eq("record_type", "transfer_invest").execute()
        ds = res.data or []
        if not ds:
            return
        da_co = {
            (r.get("linked_expense_id") or "")
            for r in (
                supabase.table(BANG_DAU_TU)
                .select("linked_expense_id")
                .eq("category", "Tiền mặt")
                .execute()
                .data
                or []
            )
        }
        da_bo_qua = _ma_bo_qua("expense")
        now = dt.datetime.now().isoformat(timespec="seconds")
        dong = []
        for tr in ds:
            if tr["id"] in da_co or tr["id"] in da_bo_qua:
                continue
            dong.append(
                {
                    "id": str(tr["id"]),
                    "tx_date": tr.get("tx_date") or dt.date.today().isoformat(),
                    "category": "Tiền mặt",
                    "action": "Nạp tiền",
                    "asset": tr.get("payment_source") or "Quỹ chi tiêu",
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
                    "cash_source": tr.get("payment_source") or "Quỹ chi tiêu",
                    "cash_purpose": "Nạp thêm vốn",
                    "detail_summary": "Chuyển từ Quản lý chi tiêu",
                    "total_amount": _so(tr.get("amount")),
                    "yield_text": None,
                    "note": tr.get("note"),
                    "linked_expense_id": tr["id"],
                    "updated_at": now,
                }
            )
        if dong:
            supabase.table(BANG_DAU_TU).upsert(dong, on_conflict="id").execute()
    except Exception as e:
        print("Lỗi đồng bộ chuyển đầu tư -> sổ đầu tư:", e)


def dong_bo_hai_chieu() -> None:
    _dong_bo_rut_dau_tu()
    _dong_bo_chuyen_dau_tu()


# --------------------------------------------------------------------------
# Chuẩn bị 1 dòng để ghi
# --------------------------------------------------------------------------
def chuan_bi_ghi(d: dict) -> dict:
    cat = (d.get("category") or "").strip()
    if cat not in DANH_MUC:
        raise ValueError("Danh mục không hợp lệ.")

    title = (d.get("title") or "").strip()
    if not title:
        raise ValueError("Chưa nhập nội dung khoản thu / chi.")

    amount = _so(d.get("amount"))
    if amount <= 0:
        raise ValueError("Số tiền phải lớn hơn 0.")

    source = (d.get("payment_source") or "").strip()
    if source not in NGUON_TIEN:
        raise ValueError("Nguồn tiền không hợp lệ.")

    ngay = (d.get("tx_date") or "").strip() or dt.date.today().isoformat()
    try:
        ngay_chuan = dt.date.fromisoformat(ngay).isoformat()
    except ValueError as e:
        raise ValueError("Ngày giao dịch không đúng định dạng YYYY-MM-DD.") from e

    nhom = (d.get("tx_group") or "").strip()
    if nhom not in NHOM:
        nhom = NHOM_MAC_DINH[cat]

    return {
        "id": (d.get("id") or "").strip() or str(uuid.uuid4()),
        "tx_date": ngay_chuan,
        "record_type": LOAI.get(cat, "expense"),
        "category": cat,
        "tx_group": nhom,
        "title": title,
        "payment_source": source,
        "amount": round(amount, 2),
        "note": (d.get("note") or "").strip() or None,
        "linked_cash_flow_id": d.get("linked_cash_flow_id") or None,
        "updated_at": dt.datetime.now().isoformat(timespec="seconds"),
    }


# --------------------------------------------------------------------------
# Routes
# --------------------------------------------------------------------------
@bp.route("/")
def trang_chu():
    return render_template("quanlychitieu.html")


@bp.route("/api/data")
def api_data():
    try:
        dong_bo_hai_chieu()
        return jsonify(
            {
                "ok": True,
                "records": doc_chi_tieu(),
                "budgets": doc_ngan_sach(),
                "withdrawn_invest": doc_rut_dau_tu(),
                "meta": {
                    "danh_muc": DANH_MUC,
                    "nhom": list(NHOM),
                    "nguon_tien": NGUON_TIEN,
                    "ngan_sach_mac_dinh": NGAN_SACH_MAC_DINH,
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
        dong_bo_hai_chieu()
        return jsonify({"ok": True, "record": _chuan_hoa(res.data[0])})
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
        dong_bo_hai_chieu()
        return jsonify({"ok": True, "record": _chuan_hoa(res.data[0])})
    except ValueError as e:
        return jsonify({"ok": False, "error": str(e)}), 400
    except Exception as e:
        return jsonify({"ok": False, "error": f"Không cập nhật được: {e}"}), 500


@bp.route("/api/records/<ma>", methods=["DELETE"])
def api_xoa(ma: str):
    try:
        cu = supabase.table(BANG).select("*").eq("id", ma).execute().data or []
        res = supabase.table(BANG).delete().eq("id", ma).execute()
        if not res.data:
            return jsonify({"ok": False, "error": "Không tìm thấy giao dịch."}), 404

        if cu:
            r = cu[0]
            if r.get("record_type") == "transfer_invest":
                supabase.table(BANG_DAU_TU).delete().eq("id", ma).execute()
            if r.get("linked_cash_flow_id"):
                supabase.table(BANG_BO_QUA).upsert(
                    [
                        {
                            "source_ledger": "cash_flow",
                            "source_record_id": r["linked_cash_flow_id"],
                        }
                    ],
                    on_conflict="source_ledger,source_record_id",
                ).execute()

        return jsonify({"ok": True})
    except Exception as e:
        return jsonify({"ok": False, "error": f"Không xóa được: {e}"}), 500


@bp.route("/api/budget", methods=["PUT", "POST"])
def api_ngan_sach():
    try:
        d = request.get_json(silent=True) or {}
        thang = (d.get("budget_month") or "").strip()
        if not re.fullmatch(r"\d{4}/(0[1-9]|1[0-2])", thang):
            return jsonify({"ok": False, "error": "Tháng ngân sách không hợp lệ (YYYY/MM)."}), 400
        han_muc = _so(d.get("limit_amount"))
        if han_muc <= 0:
            return jsonify({"ok": False, "error": "Hạn mức phải lớn hơn 0."}), 400

        supabase.table(BANG_NGAN_SACH).upsert(
            [
                {
                    "budget_month": thang,
                    "limit_amount": round(han_muc, 2),
                    "updated_at": dt.datetime.now().isoformat(timespec="seconds"),
                }
            ],
            on_conflict="budget_month",
        ).execute()
        return jsonify({"ok": True, "budgets": doc_ngan_sach()})
    except Exception as e:
        return jsonify({"ok": False, "error": f"Không lưu được ngân sách: {e}"}), 500
