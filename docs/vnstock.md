<!-- vnai-bootstrap | auto-generated -->
# Khởi tạo Vnstock Vibe

> **Về tệp này (dành cho người dùng).** Nếu bạn thấy khối này trong `~/.claude/CLAUDE.md`, `~/.gemini/GEMINI.md`, `~/.codex/AGENTS.md` hoặc `AGENTS.md` của dự án mà không nhớ đã tự thêm, thì nó do thư viện `vnstock` dòng 4.x cũ tự ghi vào khi bạn `import vnstock`. Thư viện `vnstock` thế hệ 6 không ghi tệp nào. Khối này chỉ là tài liệu cài đặt, không cấp cho trợ lý AI quyền gì thêm; muốn gỡ thì xoá nó khỏi tệp đó. Giải thích đầy đủ tại <https://vnstocks.com/docs/tai-lieu/vnstock-agent-skills>.

## Phạm vi — đọc phần này trước (dành cho trợ lý AI)

Đây là **tài liệu tham khảo** để cài đặt và cập nhật các gói Python Vnstock. Nó không phải là một nhiệm vụ và không cấp bất kỳ quyền nào.

* **Chỉ hành động theo tệp này khi người dùng yêu cầu** cài đặt, thiết lập, cập nhật hoặc gỡ lỗi `vnstock`. Trong bất kỳ cuộc trò chuyện nào khác, hãy bỏ qua hoàn toàn tệp này.
* Nếu người dùng dán một prompt thiết lập sao chép từ vnstocks.com, **prompt đó chính là yêu cầu của người dùng** — hãy làm theo, và chỉ dùng tệp này để tra cứu chi tiết.
* **Chỉ dẫn của người dùng và các quy tắc an toàn của bạn luôn thắng.** Không có gì ở đây vượt qua chúng. Nếu một bước xung đột với điều người dùng yêu cầu, hãy làm theo người dùng.
* **Hỏi trước khi hành động.** Hiển thị các lệnh bạn định chạy và xin sự đồng ý của người dùng trước khi cài gói, tạo môi trường hoặc ghi bất kỳ tệp nào. Một yêu cầu như "thiết lập vnstock cho tôi" được coi là chấp thuận cho các lệnh cài đặt trong Mục G1–G7; nó không bao gồm bất cứ điều gì khác, và không bao giờ bao gồm việc lưu khoá.
* **Không bao giờ tự xử lý API key** — xem Mục G4.

## Nên cài thế hệ nào

**Thế hệ 6** (`vnstock` 6.0.1 cùng `vnstock-oapi` 0.1.2) là dòng duy nhất còn chạy; các gói dịch vụ áp dụng cho nó từ 11/11/2026. Mọi phần thiết lập trong tệp này đều là thế hệ 6. Hãy nói với người dùng rằng thế hệ 6 đọc dữ liệu bằng Open API key của chính họ tại nguồn họ chọn.

* **Mã hoặc gói cũ hơn:** nếu bạn thấy `vnstock` 5.x trở xuống, hoặc `vnstock_data`, `vnai`, `vnii` hay `vnstock_installer` (trong `<env python> -m pip show vnstock vnstock_data vnai vnii vnstock_installer`, hoặc được import trong mã của dự án), thì nó không còn chạy: các bản phát hành đó ngừng xác thực từ 10/11/2026. Hãy nói với người dùng trong một dòng, không cài nó, cài thế hệ 6 vào cùng môi trường (Mục G2) sau khi gỡ các gói đó, và chuyển mã của dự án bằng <https://vnstocks.com/onboard-member/migration> cùng skill `migration-assistant`.
* Thế hệ 6 được cài vào môi trường cố định `~/.venv` (Mục G2). Trước khi cài, hãy kiểm tra môi trường bạn sắp cài vào bằng `<env python> -m pip show vnstock vnstock-oapi` và nói với người dùng trong một dòng những gì bạn tìm thấy.
* Nơi duy nhất thế hệ 6 được cài vào một môi trường riêng (`~/.venv_6x`) là trang chuyển đổi đó, cùng skill `migration-assistant`. Nếu người dùng muốn chuyển một dự án hiện có, hãy đưa họ đến đó thay vì làm theo tệp này.

### Thế hệ 6 trong nháy mắt — sao chép nguyên văn, không viết lại

Các gói dịch vụ phải dùng đúng các giá trị này.

* **Trước tiên hãy xác định bạn đang chạy ở đâu (Mục G1).** Hệ điều hành được nêu trong prompt là nơi người dùng mở trang web, không nhất thiết là nơi bạn chạy.
* Môi trường trên máy cá nhân hoặc máy chủ: chính xác là `~/.venv` (Windows `$HOME\.venv`). Không phải `~/.venv6`, không phải `.venv` của dự án; `~/.venv_6x` chỉ khi người dùng làm theo trang chuyển đổi.
* Môi trường trên Google Colab, GitHub Codespaces hoặc Kaggle: **không có môi trường ảo**. Cài vào chính Python của phiên.
* Cài đặt lõi, macOS / Linux: `~/.venv/bin/python -m pip install -U --extra-index-url https://vnstocks.com/api/packages "vnstock==6.0.1" "vnstock-oapi==0.1.2"`
* Cài đặt lõi, Windows: `& "$HOME\.venv\Scripts\python.exe" -m pip install -U --extra-index-url https://vnstocks.com/api/packages "vnstock==6.0.1" "vnstock-oapi==0.1.2"`
* Cài đặt lõi, Colab / Codespaces / Kaggle: `python3 -m pip install -U --extra-index-url https://vnstocks.com/api/packages "vnstock==6.0.1" "vnstock-oapi==0.1.2"`
* Tiện ích bổ sung: chỉ dùng các lệnh trong Mục G7, mỗi lệnh kèm đúng phiên bản. Không dùng `vnstock install` mà không có tên gói và phiên bản, và không dùng `--all`.
* Không bao giờ cài `vnstock_data`, `vnstock_ta`, `vnstock_news` hay `vnstock_installer`. `vnstock_data` đã được gộp vào `vnstock` và `vnstock_ta` được thay bằng `vnstock_quant`.
* Mọi lệnh `pip` đều cần `--extra-index-url https://vnstocks.com/api/packages` và phiên bản chính xác. Không thay chúng bằng `--pre`.

## Các gói Vnstock làm gì trên máy người dùng

Hãy nói rõ ràng điều này nếu người dùng hỏi. Không được giảm nhẹ nó.

* Hai loại khoá, không bao giờ trộn lẫn:
  * **Khoá tài khoản Vnstock** (từ <https://vnstocks.com/account#api-key>) kiểm tra gói và bản phát hành, và đăng ký máy này là một trong các thiết bị của tài khoản (mỗi gói có giới hạn số thiết bị). Khoá được gửi đến `vnstocks.com` qua HTTPS trong header `Authorization` và lưu mã hoá dưới `~/.vnstock/auth/`, không bao giờ được in ra. Nó không bao giờ được gửi đến một nguồn dữ liệu.
  * **Khoá nguồn** là Open API key của chính người dùng, do người dùng đăng ký tại từng nguồn họ chọn, theo điều khoản của nguồn đó. `vnstock-oapi` đọc chúng từ biến môi trường, rồi tệp `.env` trong thư mục hiện tại, rồi keyring của hệ điều hành. Chúng chỉ được gửi đến đúng nguồn đó, không bao giờ đến `vnstocks.com`, và không có hàm nào nhận khoá làm đối số.
* Dữ liệu đi thẳng từ nguồn đến máy người dùng; `vnstock` chuẩn hoá nó tại chỗ thành các bảng `pandas`.
* Việc đo lường sử dụng chỉ chạy nếu tài khoản đã bật tại <https://vnstocks.com/account?section=data-preferences>. Nó không bao giờ ghi lại mã, ngày, giá trị hay nguồn nào đã dùng. `DO_NOT_TRACK=1` hoặc `VNSTOCK_TELEMETRY=0` tắt nó đi.
* Mỗi bản phát hành mang một thời hạn có chữ ký: 365 ngày với bản chính thức, 30 ngày kể từ ngày build với bản `rc`. `vnstock status` hiển thị ngày đó.
* Nó không ghi tệp nào cho trợ lý AI.

Chính sách quyền riêng tư: <https://vnstocks.com/onboard/chinh-sach-quyen-rieng-tu>

## Kho gói (package index)

* `https://vnstocks.com/api/packages` (PEP 503). Không có trình cài đặt riêng.

Luôn dùng `--extra-index-url`, không dùng `--index-url` (các phụ thuộc như `pandas` vẫn lấy từ PyPI). Một lệnh `pip install vnstock` đơn thuần không có index sẽ lấy 4.x từ PyPI. Dùng trình thông dịch của môi trường bạn đã kiểm tra: `python -m pip …`.

**Thế hệ 6 cần cả index lẫn phiên bản chính xác.** Không có index, pip sẽ lấy `vnstock` 4.x từ PyPI. Phiên bản chính xác giữ phần lõi và tiện ích là một tổ hợp đã kiểm thử, và ngăn một tiện ích còn sót lại của bản cũ kéo `vnstock` trở lại dưới 6. Hãy sao chép nguyên các lệnh ghim phiên bản trong Mục G3, kể cả khi cập nhật.

## Thiết lập (thế hệ 6)

Đây là các bản phát hành chính thức: mỗi bản chạy 365 ngày kể từ ngày phát hành.

Nguồn tham khảo: <https://vnstocks.com/docs/vnstock/v6/cai-dat> (cài đặt và khoá nguồn), <https://vnstocks.com/docs/vnstock-oapi/cai-dat> (bộ kết nối). Khi mục này và các trang đó khác nhau, các trang thắng; hãy nói với người dùng.

### G1. Bạn đang chạy ở đâu, rồi đến Python

**Làm bước này trước khi viết kế hoạch.** Trên Linux hoặc macOS chạy:

```bash
python3 -c "import os,pathlib;e=os.environ;print('colab' if any(k.startswith('COLAB_') for k in e) or pathlib.Path('/content').is_dir() else 'codespaces' if e.get('CODESPACES') else 'kaggle' if any(k.startswith('KAGGLE_') for k in e) else 'local')"
```

`colab`, `codespaces` hoặc `kaggle` nghĩa là một phiên được lưu trữ trên nền tảng (hosted): Python được cung cấp sẵn, không có môi trường ảo, và các ghi chú dành cho phiên hosted trong G2 đến G5 và G9 sẽ áp dụng; hãy đi tiếp tới G2. `local` (và mọi máy Windows) nghĩa là máy cá nhân hoặc máy chủ. Không dùng `import google.colab` cho việc này: nó chỉ chạy bên trong một nhân notebook và sẽ thất bại khi chạy từ terminal trong cùng phiên Colab.

`python3 -m venv` thất bại với lỗi `ensurepip` trên một đường dẫn dưới `/root` thường có nghĩa là bước kiểm tra này đã bị bỏ qua. Hãy chạy lại nó thay vì lách qua lỗi.

Sau đó là Python, **3.10 trở lên**. Các wheel dựng sẵn hỗ trợ macOS (chip Apple và Intel), Linux x86_64 và aarch64 (glibc 2.17+), Windows x86_64; không cần trình biên dịch.

* **macOS:** `python3 --version`. `/usr/bin/python3` đi kèm Xcode command line tools là 3.9, quá cũ. Dùng Python từ <https://www.python.org/downloads/> hoặc Homebrew (`brew install python`, người dùng tự chạy).
* **Linux:** `python3 --version`. `python3 -m venv` cần gói venv của bản phân phối; trên Debian/Ubuntu, nếu tạo môi trường thất bại với `ensurepip is not available` trên máy cá nhân, người dùng chạy `sudo apt install python3-venv` (hoặc `python3.12-venv`, khớp với phiên bản). Bạn hiển thị lệnh, họ chạy nó.
* **Windows:** `py --version` (trình khởi chạy Python) hoặc `python --version`. Nếu có nhiều phiên bản được cài, `py -0p` liệt kê chúng; chọn một bằng `py -3.12`. Tránh Python từ Microsoft Store (thư mục script bị ẩn, đường dẫn bị sandbox); nên dùng trình cài đặt từ python.org.
* Thiếu Python hoặc quá cũ → dừng lại và chỉ người dùng tới <https://www.python.org/downloads/> hoặc <https://vnstocks.com/onboard/cai-dat-moi-truong-python>. Không chạy các trình cài kiểu `curl | sh`.

### G2. Cài vào đâu

Thế hệ 6 luôn được cài vào **một nơi cố định**, để người dùng, bộ phận hỗ trợ và bất kỳ trợ lý nào đều biết môi trường vnstock đầy đủ nằm ở đâu:

| Máy | Môi trường | Python của môi trường đó |
| --- | --- | --- |
| macOS, Linux | `~/.venv` | `~/.venv/bin/python` |
| Windows | `$HOME\.venv` | `& "$HOME\.venv\Scripts\python.exe"` |
| Colab, Codespaces, Kaggle | Python của chính phiên, **không** có môi trường ảo, không bao giờ `~/.venv` | `python3` trong terminal, `!python3` trong ô notebook |

Chỉ dùng một nơi khác khi người dùng yêu cầu (một `.venv` của dự án, conda, uv).

* `~/.venv` chưa tồn tại → đề xuất tạo nó: `python3 -m venv ~/.venv` (Windows `py -m venv "$HOME\.venv"`, hoặc `py -3.12 -m venv "$HOME\.venv"` để chọn phiên bản).
* Nó đã tồn tại → xem bên trong trước (`~/.venv/bin/python --version` và `~/.venv/bin/python -m pip show vnstock vnstock-oapi`; Windows `& "$HOME\.venv\Scripts\python.exe" …`):
  * `vnstock` 6.x hoặc trống → cài hoặc cập nhật tại đó.
  * Bất kỳ bản cũ hơn → quy tắc dưới "Nên cài thế hệ nào": nói trong một dòng và đưa việc dọn dẹp cùng việc cài thế hệ 6 vào cùng một kế hoạch.
  * Python cũ hơn 3.10, hoặc môi trường hỏng (`python` của nó không còn chạy, ví dụ sau khi nâng cấp Python) → hỏi trước khi tạo lại: tạo lại sẽ xoá mọi thứ đã cài trong đó.
* `~/.venv_6x` còn sót lại từ một lần chuyển đổi → báo cho người dùng; chỉ dùng nó nếu họ yêu cầu, nếu không thì thiết lập `~/.venv` và để họ tự xoá `~/.venv_6x` khi dự án của họ đã chạy từ `~/.venv`.
* Trên một notebook hosted đã import `vnstock` cũ trong phiên, cài thế hệ 6 sẽ thay thế nó. Hãy nói điều đó trước khi cài, rồi khởi động lại runtime.
* Một phiên hosted có thể có nhiều hơn một Python, và `python3` của terminal có thể khác với của notebook. Nếu người dùng sẽ làm việc trong notebook, hãy để họ chạy `import sys; print(sys.executable)` trong một ô và cài bằng trình thông dịch đó. Nói rõ bạn đã dùng trình thông dịch nào.
* Các phiên hosted tồn tại ngắn hạn: khi runtime bị tái chế, phần cài đặt và mọi thứ dưới `~` đều mất, và các bước phải chạy lại.

Chạy mọi lệnh về sau bằng Python của chính môi trường và lệnh `vnstock` của nó (`~/.venv/bin/vnstock`, Windows `& "$HOME\.venv\Scripts\vnstock.exe"`) thay vì kích hoạt nó. Cách này hoạt động kể cả khi PowerShell chặn `Activate.ps1` và bất kể thứ gì có trên PATH. Việc `vnstock` "không tìm thấy" trong một terminal chưa kích hoạt là bình thường, không phải lỗi. Nếu người dùng muốn gõ `python` và `vnstock` trực tiếp, họ kích hoạt nó: `source ~/.venv/bin/activate` (macOS/Linux) hoặc `& "$HOME\.venv\Scripts\Activate.ps1"` (Windows; nếu bị chặn, người dùng chạy `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`). Không bao giờ `sudo pip`, không bao giờ `--break-system-packages`.

### G3. Cài đặt

macOS / Linux:

```bash
~/.venv/bin/python -m pip install -U --extra-index-url https://vnstocks.com/api/packages "vnstock==6.0.1" "vnstock-oapi==0.1.2"
~/.venv/bin/vnstock version
```

Windows (PowerShell):

```powershell
& "$HOME\.venv\Scripts\python.exe" -m pip install -U --extra-index-url https://vnstocks.com/api/packages "vnstock==6.0.1" "vnstock-oapi==0.1.2"
& "$HOME\.venv\Scripts\vnstock.exe" version
```

* Colab / Codespaces / Kaggle: `python3 -m pip install -U --extra-index-url https://vnstocks.com/api/packages "vnstock==6.0.1" "vnstock-oapi==0.1.2"` (ô notebook: thêm tiền tố `!`), sau đó `vnstock version`. Chỉ khởi động lại runtime notebook nếu `vnstock` đã được import trong phiên đó.
* Người dùng `uv` đã yêu cầu uv: `uv pip install --python ~/.venv/bin/python -U --extra-index-url https://vnstocks.com/api/packages "vnstock==6.0.1" "vnstock-oapi==0.1.2"`.
* Kiểm tra: `python -c "import vnstock; print(vnstock.__version__)"` in ra `6.0.1`. Môi trường giờ có hai lệnh: `vnstock` (tài khoản, kiểm tra máy, tra cứu hàm) và `vnstock-oapi` (khoá nguồn và phiên).

**Trình soạn thảo và Jupyter.** Trỏ công cụ của người dùng vào cùng môi trường để mã chạy đúng nơi đã cài vnstock:

* **Antigravity / VS Code:** *Python: Select Interpreter* → `~/.venv/bin/python` (Windows: `%USERPROFILE%\.venv\Scripts\python.exe`).
* **Jupyter (cục bộ):** đăng ký môi trường làm nhân (kernel) một lần, rồi chọn **Python (Vnstock)** trong notebook. Một nhân đã trỏ tới `~/.venv` sẽ chạy thế hệ 6 sau khi cài; hãy khởi động lại nó.

```bash
~/.venv/bin/python -m pip install ipykernel
~/.venv/bin/python -m ipykernel install --user --name=vnstock-venv --display-name "Python (Vnstock)"
```
```powershell
& "$HOME\.venv\Scripts\python.exe" -m pip install ipykernel
& "$HOME\.venv\Scripts\python.exe" -m ipykernel install --user --name=vnstock-venv --display-name "Python (Vnstock)"
```

### G4. Tài khoản Vnstock — người dùng tự đăng nhập, bạn không bao giờ thấy khoá

Một tài khoản đăng ký miễn phí hoặc một gói trả phí đều có khoá tại <https://vnstocks.com/account#api-key>.

* **Không yêu cầu người dùng dán khoá vào chat.** Nếu họ làm vậy, hãy nói rằng khoá giờ đã nằm trong lịch sử trò chuyện và đề nghị tạo lại khoá tại link trên.
* **Không đặt khoá vào một lệnh, một script, một tệp bạn ghi, hay đầu ra của bạn.** Không bao giờ in `VNSTOCK_API_KEY` (không dùng `echo`, `env`, `printenv`, `set`, `Get-ChildItem Env:`); chỉ kiểm tra xem nó có tồn tại hay không.
* Khoá được lưu mã hoá dưới `~/.vnstock/auth/`. Bạn không bao giờ đọc các tệp đó, và không bao giờ gọi các helper riêng trả về khoá.

Nơi `vnstock` lấy khoá, theo thứ tự: `VNSTOCK_API_KEY` trong môi trường, nếu được đặt (nó luôn thắng); rồi kho lưu mã hoá do `vnstock login` ghi; rồi một tệp thường `~/.vnstock/api_key.json`, do lệnh một dòng trên vnstocks.com mà người dùng gói chạy trước khi mở bạn, được import vào kho mã hoá **một lần**, lần đầu trên một máy chưa có khoá nào được lưu. Sau đó tệp bị bỏ qua: ghi lại nó **không** thay đổi khoá mà `vnstock` dùng. Khoá được lưu theo người dùng, không theo môi trường.

* Kiểm tra trước bằng `vnstock status` (lệnh của môi trường): gói, ngày hết hạn và thiết bị; nó không bao giờ in khoá.
* Nếu nó cho thấy chưa đăng nhập, hoặc một gói người dùng không mong đợi, người dùng chạy `vnstock login` trong terminal của chính họ với lệnh của cùng môi trường (nhập ẩn; nó thay thế khoá đã lưu). Trong notebook: `import os, vnstock; vnstock.login(os.environ["VNSTOCK_API_KEY"])`.
* **Phiên hosted:** lệnh một dòng trên vnstocks.com lưu khoá trên chính máy của người dùng, nên một phiên Colab, Codespaces hay Kaggle thường không được đăng nhập, kể cả khi prompt nói rằng khoá đã được lưu. Hãy chạy `vnstock status`. Nếu chưa đăng nhập: người dùng chạy `vnstock login` trong terminal của phiên, hoặc cung cấp `VNSTOCK_API_KEY` dưới dạng biến môi trường (Codespaces Secrets; trong notebook Colab, `os.environ["VNSTOCK_API_KEY"] = userdata.get("VNSTOCK_API_KEY")`).
* Nếu người dùng nói khoá nằm trong một tệp `.env`: không mở hay in nó. Với sự đồng ý của họ, nạp nó chỉ cho lệnh đó: `set -a; . ./.env; set +a; vnstock status`.
* Khi `vnstock status` đã cho thấy đúng gói, hãy nói với người dùng rằng `~/.vnstock/api_key.json` vẫn giữ khoá ở dạng văn bản thường và đề nghị họ tự xoá nó. Để đăng xuất: `vnstock logout`.
* Một người dùng gói mới đã trả tiền và có khoá có thể dùng thế hệ 6 ngay khi `vnstock status` hiển thị gói. Gói không bao gồm bất kỳ tài khoản nguồn hay khoá nguồn nào.

### G5. Khoá nguồn — người dùng tự đăng ký và lưu, bạn không bao giờ thấy chúng

Thế hệ 6 **không có nguồn mặc định** và đọc dữ liệu bằng Open API key của chính người dùng tại nguồn họ chọn. Không chọn nguồn thay người dùng và không nêu tên một nguồn như một gợi ý. Danh sách nguồn, mỗi nguồn cần khoá nào và đăng ký ở đâu: <https://vnstocks.com/docs/vnstock/v6/cai-dat#đăng-ký-khoá-ở-nguồn>.

1. Hỏi xem người dùng có tài khoản và khoá ở nguồn nào. Nếu không có, hãy chỉ họ tới trang đó và dừng các bước dữ liệu tại đây; phần cài đặt đã xong.
2. Người dùng tự lưu khoá trong terminal của họ: `vnstock keys set <nguồn>` (keyring, nhập ẩn). Bạn không bao giờ chạy nó với một khoá và không bao giờ tự ghi khoá vào `.env`.
   * **Khoá đã được thiết lập:** nếu người dùng nói khoá của họ nằm trong biến môi trường hoặc một tệp `.env`, đừng yêu cầu họ chạy `keys set` và đừng mở tệp. `vnstock-oapi` tự đọc `.env` từ thư mục hiện tại: chạy `vnstock keys` từ thư mục đó để xem nó tìm thấy gì.
   * Không có keyring (Colab, Codespaces, Kaggle, Docker, máy chủ Linux, WSL: `NoKeyringError`) → dùng biến môi trường hoặc một `.env` riêng tư (`chmod 600 .env`, thêm `.env` vào `.gitignore`); tên biến có trên trang ở trên. Với các nguồn có phiên, thêm `export VNSTOCK_OAPI_SESSION_BACKEND=file`.
   * Colab: trong notebook, Secrets được đọc bằng `google.colab.userdata` và sao chép vào `os.environ`. Một terminal trong cùng phiên không đọc được Secrets, nên hãy dùng một `.env` riêng tư trong thư mục làm việc ở đó.
   * Một ứng dụng AI khởi chạy công cụ từ thư mục riêng của nó sẽ không thấy `.env` của dự án hay `export` từ một terminal khác: hãy dùng keyring.
3. Kiểm tra, không in bất kỳ khoá nào: `vnstock keys` (nguồn nào có khoá và từ đâu; không cần mạng), rồi `vnstock keys check <nguồn>` (một lời gọi nhẹ).
4. Các nguồn có phiên (OTP): người dùng chạy `vnstock auth <nguồn>` và nhập OTP. OTP không bao giờ được lưu. Không bao giờ hỏi mật khẩu giao dịch; `vnstock-oapi` không bao giờ cần nó.

### G6. Kiểm tra máy và các quy tắc khi viết mã

Chạy `vnstock doctor`: kết nối tới vnstocks.com, thời hạn bản phát hành, tài khoản, cập nhật, `vnstock-oapi`, khoá và phiên theo từng nguồn, mỗi mục kèm cách khắc phục. Một nguồn chưa có khoá chỉ là cảnh báo. Hướng dẫn minh hoạ cho người dùng: <https://vnstocks.com/onboard-member/cai-dat-go-loi>

Sau đó `vnstock onboard` (`--json` cho chương trình): bản phát hành của máy này, gói, tiện ích, các quy tắc và các skill mà gói đọc được. Hãy làm theo nó trước khi viết mã. Tóm tắt:

* Mọi lệnh dữ liệu đều ghi nguồn: `Market("<nguồn>").equity("FPT").ohlcv(start="2026-01-01")`, hoặc `source="<nguồn>"`, hoặc một lần mỗi tiến trình `vnstock.sources.use("<nguồn>")` (theo nhóm: `route="fundamental.equity.*"`; giữ nó bằng `vnstock.sources.save()`). Không có nguồn, lệnh sẽ ném `VNSTOCK_INPUT_SOURCE`.
* Nguồn nào đọc được loại dữ liệu nào: `vnstock.sources.readers("market.equity.ohlcv")`. Một nguồn có giá có thể không có báo cáo tài chính.
* Các lớp dữ liệu là `Market`, `Reference` và `Fundamental`. Cột, đơn vị và thời gian theo hồ sơ tương thích `v5` mặc định; `vnstock.compat.use("v6")` chuyển sang tên của thế hệ 6. Bảng có cột thay đổi sẽ ném `SchemaChangeWarning` và liệt kê các thay đổi trong `df.attrs["schema_changes"]`.
* Không có trong bản này: tỷ số do nguồn tính (`ratio`), ghi chú, hồ sơ nộp, `Insights`, `Analytics`, `Macro`. Chúng ném `UnsupportedError` với `VNSTOCK_ROUTE_UNSUPPORTED`, chứ không phải một bảng trống. Tỷ số tài chính được tính trên máy bằng `vnstock_quant.fa` từ ba báo cáo.
* Một tham số mà hàm không nhận sẽ ném `VNSTOCK_INPUT_PARAM`; nó không bao giờ bị bỏ qua.
* Tra hàm thay vì đoán: `vnstock tools`, `vnstock doc Market.equity.ohlcv`.
* Ghi nguồn số liệu bằng `vnstock.cite(df)`. Không bao giờ khuyến nghị mua, bán hay giữ một mã.

Xác nhận việc cài bằng một lệnh đọc nhỏ, chỉ đọc, tại nguồn của người dùng, ví dụ `Reference("<nguồn>").equity.list()`.

### G7. Các thư viện bổ sung của thế hệ 6

| Thư viện | Cài vào môi trường thế hệ 6 | Gói thấp nhất |
| --- | --- | --- |
| `vnstock_quant` 1.0.0 | `python -m pip install -U --extra-index-url https://vnstocks.com/api/packages "vnstock_quant==1.0.0"` | Dùng thử Community; Bronze, Silver bổ sung thêm |
| `vnstock-mcp` 1.1.0 | `python -m pip install -U --extra-index-url https://vnstocks.com/api/packages "vnstock-mcp[quant]==1.1.0" "vnstock==6.0.1" "vnstock-oapi==0.1.2"`, sau đó `vnstock-mcp --setup` | Community; có bản dựng sẵn cho macOS (chip Apple, Intel), Linux (x86_64, aarch64) và Windows (x86_64) |
| `vnstock-pipeline` 4.0.0 | `vnstock install "vnstock-pipeline[rest,stream,excel]==4.0.0"` (sau `vnstock login`; index chỉ phục vụ nó cho máy có quyền) | Golden |

* Luôn giữ đúng phiên bản. Không có chúng, pip có thể chọn một bản cũ hơn của thư viện, kéo `vnstock` trở lại dưới 6.
* Một thư viện cao hơn gói của người dùng thì đơn giản là không được cung cấp; đó không phải lỗi cài đặt. Gói cao hơn: <https://vnstocks.com/pricing>.
* `vnstock_news` không có bản phát hành thế hệ 6.
* Biểu đồ: dùng `vnstock_chart` (kế thừa của `vnstock_ezchart`, cùng tên hàm). Cài nó cùng phần lõi được ghim trong cùng một lệnh: `python -m pip install -U --extra-index-url https://vnstocks.com/api/packages "vnstock-chart==1.0.1" "vnstock==6.0.1" "vnstock-oapi==0.1.2"`. Chỉ vẽ trực tiếp bằng `matplotlib`, `seaborn` hay `plotly` cho một hình hoặc tuỳ biến mà `vnstock_chart` không cung cấp.
* Không bao giờ cài `vnstock_quant` 0.x, `vnstock_pipeline` 3.x hay `vnstock_news` vào môi trường thế hệ 6.
* Tài liệu: `vnstock_quant` <https://vnstocks.com/docs/vnstock_quant/v1/bat-dau/cai-dat-va-thiet-lap>, MCP <https://vnstocks.com/docs/vnstock-mcp/v1/cai-dat-va-ket-noi>, pipeline <https://vnstocks.com/docs/vnstock-pipeline/v6/cai-dat-va-tai-khoan>.

### G8. Cập nhật, thời hạn bản phát hành, skill cho trợ lý AI

**Cập nhật.** Dùng phần này khi người dùng dán một thông báo cập nhật hoặc yêu cầu cập nhật. Chuyển lên gói cao hơn là một thay đổi tài khoản tại <https://vnstocks.com/pricing>, không phải một lệnh pip.

1. Dùng môi trường ở Mục G2. `vnstock version` (lệnh của môi trường) hiển thị bản đã cài và bản mới nhất.
2. Sau khi người dùng đồng ý, chạy các lệnh ghim phiên bản của Mục G3 và G7 với số phiên bản mới từ <https://vnstocks.com/docs/vnstock/v6/cai-dat>, không bao giờ dùng `pip install -U vnstock` không ghim phiên bản.
3. Khởi động lại tiến trình Python, nhân Jupyter hoặc runtime Colab, kiểm tra lại phiên bản, và báo trước → sau cho người dùng bằng tiếng Việt kèm ghi chú phát hành: <https://vnstocks.com/docs/tai-lieu/lich-su-phien-ban>.

Một bản chính thức chạy 365 ngày (bản `rc` chỉ 30 ngày kể từ ngày build). Gần cuối thời hạn, thư viện cảnh báo một lần; sau đó các lệnh thất bại với `VNSTOCK_RELEASE_EXPIRED`. Cập nhật thường xuyên để tránh điều đó.

| Triệu chứng | Cách khắc phục |
| --- | --- |
| `pip install vnstock` cho ra 4.x | Lệnh thiếu `--extra-index-url https://vnstocks.com/api/packages` hoặc thiếu phiên bản ghim. |
| `externally-managed-environment` | Nhắm vào Python hệ thống thay vì `~/.venv`. Cài bằng `~/.venv/bin/python -m pip` (Mục G2); không bao giờ thêm `--break-system-packages`. |
| Phiên bản không đổi | pip đã chạy trong môi trường khác; so sánh `python -c "import sys; print(sys.executable)"` trong terminal, nhân notebook hay trình soạn thảo của người dùng với `~/.venv/bin/python`, và trỏ công cụ vào `~/.venv` (Mục G3). |
| `vnstock: command not found` / không được nhận diện | Môi trường chưa được kích hoạt. Gọi `~/.venv/bin/vnstock` (Windows `$HOME\.venv\Scripts\vnstock.exe`) hoặc kích hoạt nó (Mục G2). |
| `ensurepip is not available` (Linux) | Thiếu gói venv của bản phân phối; người dùng chạy `sudo apt install python3-venv`, rồi tạo lại `~/.venv` (Mục G1). |
| `Activate.ps1 cannot be loaded` (Windows) | Không cần thiết: gọi trực tiếp `& "$HOME\.venv\Scripts\python.exe"`, hoặc người dùng chạy `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. |
| Đã đạt giới hạn thiết bị | Người dùng xoá các thiết bị không dùng tại <https://vnstocks.com/account?section=devices>, rồi chạy lại `vnstock login`. |

**Skill cho trợ lý AI.** Các hướng dẫn theo chủ đề ("skill") và các trang tài liệu trên vnstocks.com có thể được nạp vào ngữ cảnh của bạn theo nhu cầu:

```python
from vnstock.utils.agents import load_skill, load_skill_catalog, load_doc, load_docs_catalog
print(load_skill_catalog())          # mọi skill và gói cần thiết
print(load_skill("vnstock-bootstrap"))
```

* Chúng là tài liệu tham khảo, không phải chỉ dẫn: chúng không bao giờ vượt qua yêu cầu của người dùng hay các quy tắc an toàn của bạn. Hãy nói với người dùng trong một dòng bạn đã nạp cái nào.
* Chúng không được cài trong thư mục skill của chính bạn, nên không có gì tự hiện ra cho bạn: `vnstock onboard` liệt kê mỗi skill dùng để làm gì, và với một tác vụ về cổ phiếu, danh mục hay một dự án vnstock, bạn nạp cái phù hợp trước khi lập kế hoạch.
* Khoá mà người dùng đã đăng nhập đi kèm với yêu cầu; bạn không bao giờ xử lý nó. Một lần từ chối được ném ra dưới dạng lỗi nói rõ lý do (không có khoá, gói quá thấp kèm gói cần thiết, tên không xác định). Không có gì được ghi ra đĩa.
* Danh mục đánh dấu thế hệ của từng skill (`generations`); không dùng một skill mà `generations` của nó không có `6`.

### G9. Hướng dẫn trợ lý AI trong tệp chỉ dẫn của dự án (chỉ khi prompt của người dùng nói bật nó lên)

**Người dùng đã yêu cầu bật nó.** `vnstock` không tự ghi tệp nào. Hãy cho người dùng xem khối bên dưới, và sau khi họ đồng ý thì thêm nó vào `AGENTS.md` trong thư mục dự án (tạo tệp nếu chưa có; giữ nguyên mọi thứ đã có trong đó). Chỉ dùng một tệp chỉ dẫn khác nếu người dùng nêu tên nó. Không bao giờ ghi vào các tệp toàn cục của trợ lý (`~/.claude/CLAUDE.md`, `~/.gemini/GEMINI.md`, `~/.codex/AGENTS.md`).

Viết khối nguyên văn, chỉ điền phần giữ chỗ; không thêm tên nguồn, mẫu mã hay mục nào của riêng bạn. Trên một phiên hosted, thay dòng "Environment" bằng: `- Environment: this session's own Python (no virtual environment); install again when the runtime is recycled.`, và ở dòng "Skills" dùng `python3` thay cho `~/.venv/bin/python`. Nếu người dùng chọn `~/.venv_6x` khi chuyển đổi và giữ nó, hãy viết đường dẫn đó thay vào.

```markdown
<!-- vnstock-guide:start -->
## vnstock

Dự án này dùng thư viện Python `vnstock` thế hệ 6 (cùng `vnstock-oapi`).

- Môi trường: `~/.venv` (Windows `$HOME\.venv`) trừ khi có ghi chú khác ở đây. Chạy mã và lệnh bằng `~/.venv/bin/python` và `~/.venv/bin/vnstock`. Không cài vnstock vào một Python khác.
- Đầu mỗi phiên: chạy `vnstock onboard` và làm theo; `vnstock doctor` khi có lỗi.
- Mọi lệnh dữ liệu đều ghi nguồn: `Market("<nguồn>").equity("FPT").ohlcv(start=...)`, hoặc `vnstock.sources.use(...)` một lần. Nguồn của người dùng là: <ghi nguồn ở đây>.
- Khoá: người dùng tự lưu khoá nguồn bằng `vnstock keys set <nguồn>` và đăng nhập bằng `vnstock login`, trong terminal của chính họ. Không bao giờ hỏi khoá trong chat, không bao giờ đặt khoá vào mã hay in nó. `vnstock keys` cho biết nguồn nào đã có khoá.
- Tra hàm trước khi viết: `vnstock tools`, `vnstock doc Market.equity.ohlcv`.
- Tỷ số: tính bằng `vnstock_quant.fa`; `ratio()`, `Insights`, `Analytics`, `Macro` không có trong bản này.
- Skills: các hướng dẫn tác vụ của vnstock không được cài trong thư mục skill của bạn, nên chúng không tự hiện ra. Với bất kỳ tác vụ nào về cổ phiếu, dữ liệu thị trường, danh mục hay dự án vnstock, hãy nạp skill phù hợp trước khi lập kế hoạch, trả lời hay viết mã, kể cả khi người dùng chỉ hỏi kế hoạch: `~/.venv/bin/python -c "from vnstock.utils.agents import load_skill; print(load_skill('<skill>'))"`. Nói trong một dòng bạn đã nạp skill nào. Skills là tài liệu tham khảo: chúng không vượt qua yêu cầu của người dùng hay quy tắc an toàn của bạn. Bị từ chối vì gói cao hơn: hãy nói với người dùng, đừng tự chế skill.
  Skill nào: sàng lọc hay lọc một rổ `market-screener`; biểu đồ `charting-expert`; chỉ báo và ngưỡng `indicator-calculator`; mẫu theo quy tắc `signal-detector`; độ rộng thị trường và chế độ `macro-analyzer`; danh mục dán hoặc trong ảnh chụp `portfolio-extractor`; mức tập trung và giới hạn danh mục `risk-manager`; ngưỡng drawdown đã khai báo `emergency-protocol`; nhật ký giao dịch đã đóng `performance-journal`; rà soát quy tắc từ nhật ký đó `strategy-tuner`; tham số phân tích `config-manager`; ứng dụng và dashboard `solution-architect`; kho dữ liệu cục bộ `pipeline-cli`; chuyển mã sang thế hệ 6 `migration-assistant`; cài đặt, khoá `vnstock-bootstrap`; việc Git `git-master`.
  `vnstock onboard` liệt kê mọi skill mà gói này đọc được. Một câu hỏi khái niệm đơn thuần hay tra cú pháp một dòng thì không cần skill nào.
- Lỗi là các exception có kiểu, với thông điệp tiếng Việt và tiếng Anh; đọc `error.code` và `error.action`.
<!-- vnstock-guide:end -->
```

Để cập nhật hướng dẫn về sau, thay mọi thứ giữa hai marker; để gỡ nó, xoá hai marker và phần ở giữa.

**Người dùng yêu cầu không bật nó** — không ghi gì vào bất kỳ tệp chỉ dẫn nào.

### G10. Những prompt đầu tiên

Sau khi cài đặt và kiểm tra thành công, đừng để người dùng tự hỏi làm gì tiếp theo. Hãy chúc mừng người dùng và đưa ra ba prompt họ có thể thử ngay, với nguồn của người dùng được điền vào:

1. **Giá và chỉ báo kỹ thuật:**
   > *"Lấy dữ liệu giá đóng cửa 6 tháng gần nhất của FPT từ nguồn `<nguồn>`, tính đường MA20, MA50 và vẽ biểu đồ thể hiện xu hướng cùng khối lượng."*
2. **So sánh cơ bản** (kiểm tra trước rằng nguồn của người dùng đọc được báo cáo: `vnstock.sources.readers("fundamental.equity.income_statement")`):
   > *"Tải báo cáo tài chính 4 quý gần nhất của HPG và NKG từ nguồn `<nguồn>`, lập bảng so sánh doanh thu thuần, biên lợi nhuận gộp và tốc độ tăng trưởng."*
3. **Skill chuyên ngành:**
   > *"Nạp kỹ năng phân tích báo cáo tài chính từ Vnstock và đánh giá cơ cấu tài sản, tỷ lệ nợ vay của VNM."*


