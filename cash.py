# -*- coding: utf-8 -*-
# File: cash.py
# Màn hình "Quản Lý Dòng Tiền & Tiền Mặt" theo docs/4.quanlydongtien_tienmat.md
# Dữ liệu: investment_transactions (kênh Tiền mặt + các giao dịch sinh tiền mặt)
#          + cash_flow_transactions (metadata đồng bộ chi tiêu)
#          + cross_ledger_sync_dismissals (chống tạo lại bản ghi đã xóa)
#
# Chạy:  .\WPy64-3.13.12.0\python\python.exe app.py
#         -> http://127.0.0.1:5000/sodautu/dong-tien/

from __future__ import annotations

import datetime as dt
import sys
import uuid

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
sys.stderr.reconfigure(encoding="utf-8", errors="replace")

from flask import Blueprint, jsonify, render_template, request

from db_connection import supabase

bp = Blueprint("cash", __name__)

BANG_DAU_TU = "investment_transactions"
BANG_DONG_TIEN = "cash_flow_transactions"
BANG_BO_QUA = "cross_ledger_sync_dismissals"
BANG_CHI_TIEU = "expense_transactions"

TIEN_MAT = "Tiền mặt"
HANH_DONG = ("Nạp tiền", "Tái đầu tư", "Rút tiền")

LOAI_DONG = {
    "Nạp tiền": "inflow",
    "Tái đầu tư": "reinvest",
    "Rút tiền": "withdraw",
}

NHAN_DONG = {
    "inflow": "Tiền vào",
    "reinvest": "Tái đầu tư",
    "withdraw": "Rút ra",
}

MUC_DICH = {
    "Nạp tiền": "Nạp thêm vốn",
    "Tái đầu tư": "Chờ tái đầu tư",
    "Rút tiền": "Rút ra không còn đầu tư",
}

_co_use_cash: bool | None = None


def co_use_cash() -> bool:
    """Cột use_cash có tồn tại không (xem db/them_cot_use_cash.sql)."""
    global _co_use_cash
    if _co_use_cash is None:
        try:
            supabase.table(BANG_DAU_TU).select("use_cash").limit(1).execute()
            _co_use_cash = True
        except Exception:
            _co_use_cash = False
    return _co_use_cash


def _so(v) -> float:
    if v in (None, ""):
        return 0.0
    try:
        return float(v)
    except (TypeError, ValueError):
        return 0.0


def _ma_bo_qua(source_ledger: str) -> set[str]:
    try:
        res = (
            supabase.table(BANG_BO_QUA)
            .select("source_record_id")
            .eq("source_ledger", source_ledger)
            .execute()
        )
        return {r.get("source_record_id") for r in (res.data or [])}
    except Exception:
        return set()


def _metadata_dong_tien() -> dict[str, dict]:
    try:
        res = supabase.table(BANG_DONG_TIEN).select("*").execute()
        return {r["id"]: r for r in (res.data or [])}
    except Exception as e:
        print("Không đọc được cash_flow_transactions:", e)
        return {}


# --------------------------------------------------------------------------
# Phân loại sự kiện dòng tiền
# --------------------------------------------------------------------------
def _phan_loai(row: dict, meta: dict | None) -> dict | None:
    category = (row.get("category") or "").strip()
    action = (row.get("action") or "").strip()
    co_use_cash_row = bool(row.get("use_cash"))

    if category == TIEN_MAT:
        flow = LOAI_DONG.get(action)
        if not flow:
            return None
        sync = True
        if meta is not None:
            sync = bool(meta.get("sync_to_expense", True))
        return {
            "flow_type": flow,
            "flow_label": "Nạp vốn mới" if flow == "inflow" else NHAN_DONG[flow],
            "origin": "expense" if row.get("linked_expense_id") else "cash",
            "sync_to_expense": sync if flow == "withdraw" else False,
        }

    if action in ("Bán", "Rút gốc"):
        return {
            "flow_type": "inflow",
            "flow_label": "Thu hồi từ bán / rút gốc",
            "origin": "investment",
            "sync_to_expense": False,
        }

    if action == "Nhận lãi":
        # Cổ tức bằng cổ phiếu: không có tiền về nên không tạo dòng tiền.
        if not _so(row.get("total_amount")):
            return None
        return {
            "flow_type": "inflow",
            "flow_label": "Lãi / Cổ tức nhận về",
            "origin": "investment",
            "sync_to_expense": False,
        }

    if co_use_cash_row:
        return {
            "flow_type": "reinvest",
            "flow_label": "Dùng tiền mặt mua / gửi mới",
            "origin": "investment",
            "sync_to_expense": False,
        }

    return None


def doc_su_kien() -> list[dict]:
    cot = "id,tx_date,category,action,asset,total_amount,cash_source,cash_purpose,note,linked_expense_id"
    if co_use_cash():
        cot += ",use_cash"
    res = supabase.table(BANG_DAU_TU).select(cot).order("tx_date", desc=True).execute()

    meta = _metadata_dong_tien()
    su_kien = []
    for row in res.data or []:
        phan = _phan_loai(row, meta.get(row["id"]))
        if not phan:
            continue
        su_kien.append(
            {
                "id": row["id"],
                "tx_date": row.get("tx_date"),
                "flow_type": phan["flow_type"],
                "flow_label": phan["flow_label"],
                "origin": phan["origin"],
                "sync_to_expense": phan["sync_to_expense"],
                "category": row.get("category"),
                "source": row.get("cash_source") or row.get("asset") or "",
                "action": row.get("action"),
                "amount": _so(row.get("total_amount")),
                "note": row.get("note") or row.get("cash_purpose"),
                "linked_expense_id": row.get("linked_expense_id"),
            }
        )
    return su_kien


def _tong_hop(su_kien: list[dict]) -> dict:
    inflow = sum(x["amount"] for x in su_kien if x["flow_type"] == "inflow")
    reinvest = sum(x["amount"] for x in su_kien if x["flow_type"] == "reinvest")
    withdraw = sum(x["amount"] for x in su_kien if x["flow_type"] == "withdraw")
    balance = max(0.0, inflow - reinvest - withdraw)

    # Vốn đã triển khai (ước tính): mua / gửi mới trừ đi bán / rút gốc.
    res = (
        supabase.table(BANG_DAU_TU)
        .select("category,action,total_amount")
        .neq("category", TIEN_MAT)
        .execute()
    )
    vao = 0.0
    ra = 0.0
    for r in res.data or []:
        act = (r.get("action") or "").strip()
        tien = _so(r.get("total_amount"))
        if act in ("Mua", "Gửi mới"):
            vao += tien
        elif act in ("Bán", "Rút gốc"):
            ra += tien
    invested = max(0.0, vao - ra)
    ratio = (balance / (invested + balance) * 100) if (invested + balance) > 0 else 0.0

    return {
        "inflow": inflow,
        "reinvest": reinvest,
        "withdraw": withdraw,
        "balance": balance,
        "invested": invested,
        "ratio": ratio,
    }


# --------------------------------------------------------------------------
# Ghi / xóa giao dịch tiền mặt
# --------------------------------------------------------------------------
def chuan_bi_ghi(d: dict) -> dict:
    action = (d.get("action") or "").strip()
    if action not in HANH_DONG:
        raise ValueError("Hành động không hợp lệ.")

    source = (d.get("source") or "").strip()
    if not source:
        raise ValueError("Chưa nhập nguồn / tài khoản tiền mặt.")

    amount = _so(d.get("amount"))
    if amount <= 0:
        raise ValueError("Số tiền phải lớn hơn 0.")

    ngay = (d.get("tx_date") or "").strip() or dt.date.today().isoformat()
    try:
        ngay = dt.date.fromisoformat(ngay).isoformat()
    except ValueError as e:
        raise ValueError("Ngày giao dịch không đúng định dạng YYYY-MM-DD.") from e

    note = (d.get("note") or "").strip() or None
    sync = bool(d.get("sync_to_expense")) if action == "Rút tiền" else False

    return {
        "id": str(uuid.uuid4()),
        "tx_date": ngay,
        "action": action,
        "source": source,
        "amount": round(amount, 2),
        "note": note,
        "sync_to_expense": sync,
        "purpose": MUC_DICH[action],
        "flow_type": LOAI_DONG[action],
    }


def ghi_giao_dich(du: dict) -> dict:
    now = dt.datetime.now().isoformat(timespec="seconds")
    mo_ta = " · ".join(
        p for p in (du["action"], du["source"], du["purpose"], du["note"]) if p
    )[:255]

    dong_dau_tu = {
        "id": du["id"],
        "tx_date": du["tx_date"],
        "category": TIEN_MAT,
        "action": du["action"],
        "asset": du["source"],
        "quantity": 0,
        "unit_price": 0,
        "fee_pct": 0,
        "fee_amount": 0,
        "ref_price": None,
        "institution_name": None,
        "term_months": None,
        "interest_rate": None,
        "renewal_type": None,
        "interest_cycle": None,
        "liquidity_type": None,
        "cash_source": du["source"],
        "cash_purpose": du["purpose"],
        "detail_summary": mo_ta,
        "total_amount": du["amount"],
        "yield_text": "—",
        "note": du["note"],
        "linked_expense_id": None,
        "updated_at": now,
    }
    if co_use_cash():
        dong_dau_tu["use_cash"] = False

    supabase.table(BANG_DAU_TU).insert(dong_dau_tu).execute()
    try:
        supabase.table(BANG_DONG_TIEN).insert(
            {
                "id": du["id"],
                "tx_date": du["tx_date"],
                "flow_type": du["flow_type"],
                "source_category": TIEN_MAT,
                "source_account": du["source"],
                "action_label": du["action"],
                "amount": du["amount"],
                "note": du["note"],
                "sync_to_expense": du["sync_to_expense"],
                "linked_investment_id": du["id"],
                "linked_expense_id": None,
                "updated_at": now,
            }
        ).execute()
    except Exception as e:
        # Không để lại bản ghi nửa vời nếu bảng metadata lỗi.
        supabase.table(BANG_DAU_TU).delete().eq("id", du["id"]).execute()
        raise RuntimeError(f"Không ghi được metadata dòng tiền: {e}") from e

    return {
        "id": du["id"],
        "tx_date": du["tx_date"],
        "flow_type": du["flow_type"],
        "flow_label": "Nạp vốn mới" if du["flow_type"] == "inflow" else NHAN_DONG[du["flow_type"]],
        "origin": "cash",
        "sync_to_expense": du["sync_to_expense"],
        "category": TIEN_MAT,
        "source": du["source"],
        "action": du["action"],
        "amount": du["amount"],
        "note": du["note"],
        "linked_expense_id": None,
    }


def xoa_giao_dich(ma: str) -> None:
    cu = supabase.table(BANG_DAU_TU).select("*").eq("id", ma).execute().data or []
    if not cu:
        raise LookupError("Không tìm thấy giao dịch.")
    row = cu[0]
    if (row.get("category") or "") != TIEN_MAT:
        raise PermissionError("Giao dịch này sinh từ Sổ đầu tư, chỉ xóa được tại Sổ giao dịch.")

    # Gỡ metadata và khoản nạp tiền tương ứng bên Quản lý chi tiêu (nếu có).
    try:
        supabase.table(BANG_DONG_TIEN).delete().eq("id", ma).execute()
    except Exception as e:
        print("Không xóa được metadata dòng tiền:", e)
    try:
        supabase.table(BANG_CHI_TIEU).delete().eq("linked_cash_flow_id", ma).execute()
    except Exception as e:
        print("Không xóa được bản ghi chi tiêu liên quan:", e)

    if row.get("linked_expense_id"):
        try:
            supabase.table(BANG_BO_QUA).upsert(
                [
                    {
                        "source_ledger": "expense",
                        "source_record_id": row["linked_expense_id"],
                    }
                ],
                on_conflict="source_ledger,source_record_id",
            ).execute()
        except Exception as e:
            print("Không ghi nhận bỏ qua đồng bộ:", e)

    res = supabase.table(BANG_DAU_TU).delete().eq("id", ma).execute()
    if not res.data:
        raise LookupError("Không xóa được giao dịch.")


# --------------------------------------------------------------------------
# Routes
# --------------------------------------------------------------------------
@bp.route("/")
def trang_chu():
    return render_template("quanlydongtien.html")


@bp.route("/api/data")
def api_data():
    try:
        su_kien = doc_su_kien()
        return jsonify(
            {
                "ok": True,
                "events": su_kien,
                "summary": _tong_hop(su_kien),
                "meta": {
                    "hanh_dong": list(HANH_DONG),
                    "loai_dong": NHAN_DONG,
                    "co_use_cash": co_use_cash(),
                },
            }
        )
    except Exception as e:
        return jsonify({"ok": False, "error": f"Không đọc được dữ liệu: {e}"}), 500


@bp.route("/api/records", methods=["POST"])
def api_them():
    try:
        du = chuan_bi_ghi(request.get_json(silent=True) or {})
        return jsonify({"ok": True, "record": ghi_giao_dich(du)})
    except ValueError as e:
        return jsonify({"ok": False, "error": str(e)}), 400
    except Exception as e:
        return jsonify({"ok": False, "error": f"Không lưu được: {e}"}), 500


@bp.route("/api/records/<ma>", methods=["DELETE"])
def api_xoa(ma: str):
    try:
        xoa_giao_dich(ma)
        return jsonify({"ok": True})
    except LookupError as e:
        return jsonify({"ok": False, "error": str(e)}), 404
    except PermissionError as e:
        return jsonify({"ok": False, "error": str(e)}), 403
    except Exception as e:
        return jsonify({"ok": False, "error": f"Không xóa được: {e}"}), 500
