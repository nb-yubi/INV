# Sửa lỗi "Làm mới giá" không lấy được giá cổ phiếu

- **Thời gian:** 2026-12-10 15:54
- **Loại:** Sửa lỗi
- **Tệp liên quan:** `price_source.py`, `sodautu.py`, `static/ledger.js`
- **Trạng thái:** Hoàn tất

## Yêu cầu (nguyên văn)

> sao giá hiện tại không lấy lên được vậy?

## 1. Nội dung hiện tại (trước khi sửa)

`price_source.py` chặn mọi trường hợp vnstock < 6 nên không bao giờ gọi được nguồn giá:

```python
MIN_VERSION = (6, 0, 0)

def lay_gia(ma_cp):
    ...
    if not pb:
        raise KhongLayDuocGia(
            "Chưa cài vnstock thế hệ 6. Cần: vnstock 6.0.1 + vnstock-oapi 0.1.2."
        )
    if tuple(int(x) for x in pb.split(".")) < MIN_VERSION:
        raise KhongLayDuocGia(
            f"vnstock đang cài là {pb} (bản cũ, đã ngừng hoạt động từ 10/11/2026). "
            "Cần nâng lên thế hệ 6: vnstock 6.0.1 + vnstock-oapi 0.1.2."
        )
```

`static/ledger.js` hiển thị gợi ý và nhãn nguồn theo vnstock:

```js
    var vn = state.meta && state.meta.vnstock;
    var goiY = !vn ? '' : vn.san_sang
      ? 'Nguồn giá: ' + vn.nguon + ' (vnstock ' + vn.vnstock + ')'
      : 'Chưa cấu hình vnstock thế hệ 6 — bấm vào ô giá để nhập tay.';
```

`sodautu.py` ghi cứng nhãn nguồn:

```python
                    "price_source": "vnstock",
```

## 2. Nội dung sau khi sửa

`price_source.py` lấy giá trực tiếp từ hai API công khai, không cần gói hay khoá:

```python
def thong_tin_nguon() -> dict:
    """Mô tả ngắn nguồn giá, để giao diện hiển thị cho người dùng."""
    return {
        "nguon": "SSI iBoard",
        "du_phong": "VNDirect",
        "san_sang": True,
        "chi_tiet": "Nguồn công khai, không cần cài thêm gói hay khoá API.",
    }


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
```

`static/ledger.js` — gợi ý và nhãn nguồn mới:

```js
    var vn = state.meta && state.meta.nguon_gia;
    var goiY = !vn ? '' : vn.san_sang
      ? 'Nguồn giá: ' + vn.nguon + (vn.du_phong ? ' · dự phòng ' + vn.du_phong : '')
      : 'Chưa lấy được giá tự động — bấm vào ô giá để nhập tay.';
```

`sodautu.py` — ghi đúng nguồn của từng mã:

```python
        try:
            gia, loi, nguon = price_source.lay_gia(ma_cp)
        ...
                    "price_source": nguon.get(ma, "Tự động"),
```

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| Nguồn giá | vnstock thế hệ 6 (không cài được) | SSI iBoard, dự phòng VNDirect |
| Điều kiện chạy | Cần `vnstock >= 6` + `VNSTOCK_SOURCE` | Không cần gói, không cần khoá |
| Nhãn trong bảng | `vnstock` | `SSI iBoard` (đúng nguồn từng mã) |
| Gợi ý chân bảng | "Chưa cấu hình vnstock thế hệ 6…" | "Nguồn giá: SSI iBoard · dự phòng VNDirect" |
| Khoá meta API | `meta.vnstock` | `meta.nguon_gia` |
| Phụ thuộc cũ | `import vnstock` (tự ghi vào `AGENTS.md`) | Không còn import vnstock |

## 4. Kiểm chứng

- `pip index versions vnstock` → **No matching distribution**; `https://pypi.org/simple/vnstock/` → **404**.
  Gói đã bị gỡ khỏi PyPI nên phương án nâng cấp vnstock 6 là bất khả thi.
- Kiểm tra mạng: SSI iBoard, VNDirect, CafeF đều 200.
- `price_source.lay_gia(["FPT","HPG","VCB"])` → `FPT 48.300`, `HPG 20.200`, `VCB 48.650`;
  mã không tồn tại (`ZZZ`) trả lỗi rõ ràng chứ không làm hỏng cả lượt.
- `POST /api/prices/refresh` → `ok: True`, cập nhật 4 mã (BSR, FPT, HPG, VCB), `lỗi: {}`,
  mỗi mã ghi `price_source = "SSI iBoard"`.
- Bấm nút "Làm mới giá" trên giao diện: toast "Đã cập nhật giá 4 mã.", nút trở về trạng thái thường,
  chân bảng hiện "Nguồn giá: SSI iBoard · dự phòng VNDirect", **0 lỗi console, 0 request lỗi**.
- `app.py` chạy lại: `/login` 200, `/sodautu/` 302 khi chưa đăng nhập.

## 5. Ghi chú / việc còn lại

- Sau khi cập nhật, cột chênh lệch của các dòng mẫu bị âm mạnh (FPT −64,2%, VCB −46,8%, HPG −21,7%)
  vì giá trong dữ liệu mẫu là giá cũ **trước điều chỉnh chia tách**, còn nguồn trả giá hiện tại.
  Đây là lệch dữ liệu mẫu, không phải lỗi tính toán.
- Dòng BSR (người dùng tự thêm, giá 10.000) hiện +125% so với giá thị trường 22.500 — nhiều khả năng là
  dòng nhập thử.
- Chỉ làm mới giá cho kênh **Cổ phiếu**; Chứng chỉ quỹ (DCDS) vẫn để trống giá.
- Không cài thêm gói nào, không đổi `.env`.
