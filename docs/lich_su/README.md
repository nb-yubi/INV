# Lịch sử trao đổi & thay đổi

Thư mục này ghi lại **mọi yêu cầu** của người dùng và **kết quả đã làm**, để sau này tra cứu lại
mà không phải đọc lại toàn bộ hội thoại.

## Quy ước

**Mỗi yêu cầu = một tệp riêng.** Không gộp nhiều yêu cầu vào một tệp.

```
docs/lich_su/YYYY-MM-DD_NN_<slug-ngan-gon>.md
```

- `YYYY-MM-DD` — ngày yêu cầu
- `NN` — số thứ tự trong ngày (01, 02, 03…)
- `<slug>` — mô tả ngắn, không dấu, nối bằng `-`

Ví dụ: `2026-12-10_04_chinh-mau-nut-dang-nhap.md`

**Với yêu cầu điều chỉnh UI, tệp ghi nhận bắt buộc có 2 phần đối chiếu:**

1. **Nội dung hiện tại** — trạng thái *trước* khi sửa (chép nguyên đoạn mã/CSS cũ).
2. **Nội dung sau khi sửa** — trạng thái *sau* khi sửa (chép nguyên đoạn mã/CSS mới).

Kèm ảnh chụp nếu cần (`docs/lich_su/anh/`).

## Mẫu ghi nhận

```markdown
# <Tiêu đề ngắn>

- **Thời gian:** YYYY-MM-DD HH:MM
- **Loại:** Kiểm tra / Sửa lỗi / UI mới / Điều chỉnh UI / Dữ liệu / Tài liệu
- **Tệp liên quan:** `đường/dẫn/tệp`
- **Trạng thái:** Hoàn tất / Một phần / Chờ người dùng

## Yêu cầu (nguyên văn)

> ...

## 1. Nội dung hiện tại (trước khi sửa)

...

## 2. Nội dung sau khi sửa

...

## 3. Thay đổi chi tiết

| Hạng mục | Trước | Sau |
|---|---|---|
| ... | ... | ... |

## 4. Kiểm chứng

...

## 5. Ghi chú / việc còn lại

...
```

## Cách tra cứu

- Xem **mục lục** bên dưới để tìm theo ngày.
- Tìm theo từ khoá:

```powershell
cd D:\00.NB\INV
Select-String -Path docs\lich_su\*.md -Pattern "đăng nhập" | Select-Object Path,LineNumber,Line
```

- Chỉ xem các lần sửa UI:

```powershell
Select-String -Path docs\lich_su\*.md -Pattern "Loại:\*\* Điều chỉnh UI|UI mới"
```

## Mục lục

| # | Thời gian | Nội dung | Tệp |
|---|---|---|---|
| 1 | 2026-12-09 10:30 | Kiểm tra `db_connection.py` có kết nối được Supabase | [01](2026-12-09_01_kiem-tra-ket-noi-supabase.md) |
| 2 | 2026-12-09 10:50 | Chuyển sang chạy bằng Python trong thư mục dự án | [02](2026-12-09_02_chay-bang-wpy64-trong-du-an.md) |
| 3 | 2026-12-09 11:00 | Sửa lỗi in tiếng Việt (UnicodeEncodeError cp950) | [03](2026-12-09_03_sua-loi-utf8-console.md) |
| 4 | 2026-12-09 11:20 | **UI mới:** màn hình đăng nhập + logic kiểm tra đăng nhập | [04](2026-12-09_04_ui-dang-nhap.md) |
| 5 | 2026-12-09 11:30 | Hướng dẫn chạy lệnh ở đâu | [05](2026-12-09_05_huong-dan-chay-lenh.md) |
| 6 | 2026-12-10 14:45 | Đọc `docs/Cau_truc_table.md` + đối chiếu schema với DB thật | [06](2026-12-10_01_doc-cau-truc-table-va-doi-chieu-db.md) |
| 7 | 2026-12-10 15:00 | Bỏ bảng `TAIKHOAN` khỏi phạm vi dự án | [07](2026-12-10_02_bo-pham-vi-taikhoan.md) |
| 8 | 2026-12-10 15:04 | Lập hệ thống ghi nhận lịch sử trao đổi | [08](2026-12-10_03_lap-lich-su-trao-doi.md) |
| 9 | 2026-12-10 15:12 | Thêm quy tắc ghi nhận lịch sử vào `AGENTS.md` | [09](2026-12-10_04_them-quy-tac-ghi-nhan.md) |
| 10 | 2026-12-10 15:35 | **UI mới:** màn hình Sổ Đầu Tư — Quản Lý Danh Mục (Supabase) | [10](2026-12-10_05_so-dau-tu-quan-ly-danh-muc.md) |
| 11 | 2026-12-10 15:54 | Sửa "Làm mới giá" không lấy được giá (bỏ vnstock, dùng SSI/VNDirect) | [11](2026-12-10_06_sua-loi-lam-moi-gia.md) |
| 12 | 2026-12-11 09:10 | **UI mới:** màn hình Báo Cáo Lời Lỗ Cổ Phiếu | [12](2026-12-11_01_ui-bao-cao-loi-lo-co-phieu.md) |
| 13 | 2026-12-11 09:35 | **UI mới:** màn hình Quản Lý Chi Tiêu (+ đồng bộ Sổ đầu tư) | [13](2026-12-11_02_ui-quan-ly-chi-tieu.md) |
| 14 | 2026-12-11 09:55 | **UI mới:** màn hình Quản Lý Dòng Tiền & Tiền Mặt (+ đồng bộ Chi tiêu) | [14](2026-12-11_03_ui-quan-ly-dong-tien.md) |
| 15 | 2026-12-12 10:37 | Định dạng số khi nhập liệu toàn bộ UI + tự in hoa Mã/Tên tài sản khi chọn Cổ phiếu | [15](2026-12-12_01_dinh-dang-so-va-in-hoa-ma-tai-san.md) |
| 16 | 2026-12-12 10:51 | Kiểm tra form Sửa giao dịch chưa thấy định dạng số (nguyên nhân: JS cũ trong trình duyệt) | [16](2026-12-12_02_kiem-tra-dinh-dang-cac-cot-so.md) |
| 17 | 2026-12-12 10:56 | Giải thích cột Số tiền (VNĐ) âm khi mua cổ phiếu: đó là dòng tiền ra, không phải lỗ | [17](2026-12-12_03_giai-thich-so-tien-am-khi-mua-co-phieu.md) |
| 18 | 2026-12-12 11:06 | Ẩn nút “Thêm giao dịch” ở menu Tất cả tài sản; chỉ hiện ở các kênh cụ thể | [18](2026-12-12_04_an-nut-them-giao-dich-o-tat-ca-tai-san.md) |
| 19 | 2026-12-12 11:12 | Khóa loại đầu tư theo kênh + chặn chuyển menu khi đang thêm giao dịch (có thông báo) | [19](2026-12-12_05_khoa-loai-dau-tu-va-chan-doi-menu.md) |
| 20 | 2026-12-12 11:24 | Ẩn nút “Làm mới giá” ở các kênh Tiết kiệm, Chứng chỉ quỹ, Tự động sinh lời, Tiền mặt | [20](2026-12-12_06_an-nut-lam-moi-gia-o-kenh-khac.md) |
| 21 | 2026-12-12 11:39 | Bổ sung chức năng Cổ tức cho kênh Cổ phiếu (tiền mặt & cổ phiếu) | [21](2026-12-12_07_bo-sung-co-tuc-co-phieu.md) |
| 22 | 2026-12-12 15:18 | Xác định vị trí tên menu trong các tệp template HTML | [22](2026-12-12_22_xem-ten-menu.md) |
| 23 | 2026-12-12 15:25 | Di chuyển menu `Tất cả tài sản` lên trên nhãn `Kênh đầu tư` | [23](2026-12-12_23_di-chuyen-tat-ca-tai-san.md) |
| 24 | 2026-12-12 15:27 | Giao tiếp bằng tiếng Việt trong các yêu cầu tiếp theo | [24](2026-12-12_24_giao-tiep-bang-tieng-viet.md) |
| 25 | 2026-12-12 15:31 | Bỏ cột Thao tác ở menu `Tất cả tài sản`; giữ cột ở các kênh cụ thể | [25](2026-12-12_25_bo-thao-tac-o-tat-ca-tai-san.md) |
| 26 | 2026-12-12 15:34 | Bỏ triệt để cột Thao tác khỏi bảng ở menu `Tất cả tài sản` | [26](2026-12-12_26_xoa-triet-de-cot-thao-tac.md) |
| 27 | 2026-12-12 15:39 | Thêm nhãn `Thu chi` và đặt `Quản lý chi tiêu` sau `Tiền mặt` | [27](2026-12-12_27_them-nhom-thu-chi.md) |
| 28 | 2026-12-12 15:41 | Đổi menu `Quản lý chi tiêu` thành `Chi tiêu` và nhãn `Báo cáo & quản lý` thành `Báo cáo` | [28](2026-12-12_28_sua-ten-menu-chi-tieu-bao-cao.md) |

> Các mục 1–7 được ghi bổ sung vào ngày 2026-12-10; giờ là thời điểm ước lượng theo
> thời gian tạo/sửa tệp và log máy chủ, vì lúc đó chưa bật ghi nhận.
