/* ==========================================================================
   File: static/ledger.js
   Sổ Đầu Tư — Quản Lý Danh Mục (docs/1.sodautu_quanlydanhmuc.md)
   ========================================================================== */
(function () {
  'use strict';

  var GOC = (window.LEDGER_GOC || '/').replace(/\/+$/, '');
  var API = {
    data: GOC + '/api/data',
    records: GOC + '/api/records',
    refresh: GOC + '/api/prices/refresh',
    prices: GOC + '/api/prices'
  };

  var VAO = { 'Bán': 1, 'Rút gốc': 1, 'Nhận lãi': 1, 'Cổ tức': 1, 'Nạp tiền': 1 };
  var VON_VAO = { 'Mua': 1, 'Gửi mới': 1, 'Nạp tiền': 1, 'Tái đầu tư': 1 };
  var VON_RA = { 'Bán': 1, 'Rút gốc': 1, 'Rút tiền': 1 };

  var GOI_Y_TAI_SAN = {
    'Cổ phiếu': 'FPT, HPG, VCB…',
    'Chứng chỉ quỹ': 'DCDS, VESAF…',
    'Tiết kiệm': 'Sổ TK ACB 12T',
    'Tự động sinh lời': 'Ví Sinh Lời Techcombank',
    'Tiền mặt': 'TK Chứng khoán VPS'
  };

  var state = {
    records: [],
    prices: {},
    meta: null,
    cat: '',
    search: '',
    action: '',
    sort: 'date-desc',
    from: '',
    to: '',
    editingId: null,
    xoaId: null
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ------------------------------ Tiện ích ------------------------------ */
  function so(v) {
    if (v === null || v === undefined || v === '') return 0;
    if (typeof v === 'number') return isNaN(v) ? 0 : v;
    var s = String(v).trim().replace(/\s/g, '').replace(/₫/g, '');
    if (!s) return 0;
    // Có dấu phẩy => phẩy là phần thập phân, chấm là phân cách nghìn
    if (s.indexOf(',') >= 0) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else if (!/^\d{1,3}(\.\d{3})+$/.test(s) && s.indexOf('.') >= 0) {
      // "5.5", "0.15" => chấm là phần thập phân (giữ nguyên)
    } else {
      s = s.replace(/\./g, '');
    }
    var n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  }

  function tien(n) {
    return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(Math.round(so(n))) + ' ₫';
  }

  function soGon(n) {
    return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(Math.round(so(n)));
  }

  /* Định dạng số cho ô nhập: dùng helper chung nếu đã tải number-input.js. */
  function dinhDangSo(n, soLe) {
    if (n === '' || n === null || n === undefined) return '';
    if (window.SoDinhDang) return window.SoDinhDang.dinhDang(n, soLe);
    return new Intl.NumberFormat('vi-VN', {
      maximumFractionDigits: soLe === 'any' ? 6 : (Number(soLe) || 0)
    }).format(Number(n));
  }

  function phanTram(n, dau) {
    var s = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(Math.abs(n));
    return (dau === false ? '' : (n > 0 ? '+' : n < 0 ? '-' : '')) + s + '%';
  }

  function ngayHien(iso) {
    if (!iso) return '—';
    var phan = String(iso).slice(0, 10).split('-');
    return phan.length === 3 ? phan[0] + '/' + phan[1] + '/' + phan[2] : String(iso);
  }

  function ngayISO(chuoi) {
    if (!chuoi) return '';
    var s = String(chuoi).trim().replace(/[./]/g, '-');
    var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) return '';
    return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  }

  function homNayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function toast(thongBao, loai) {
    var hop = $('#toast-wrap');
    // Bấm lặp lại cùng một cảnh báo thì làm mới thông báo cũ, không xếp chồng.
    Array.prototype.slice.call(hop.children).forEach(function (cu) {
      if (cu.innerHTML === thongBao) cu.remove();
    });
    var el = document.createElement('div');
    el.className = 'toast toast--' + (loai || 'ok');
    el.innerHTML = thongBao;
    hop.appendChild(el);
    setTimeout(function () { el.remove(); }, loai === 'loi' ? 8000 : 5000);
  }

  var CHO_TOI_DA = 60000; // ms — quá thời gian này coi như máy chủ không phản hồi

  function goiAPI(url, tuyChon) {
    var dieuKhien = typeof AbortController === 'function' ? new AbortController() : null;
    var tuyChonDayDu = Object.assign({ headers: { 'Content-Type': 'application/json' } }, tuyChon || {});
    var hen = null;
    if (dieuKhien) {
      tuyChonDayDu.signal = dieuKhien.signal;
      hen = setTimeout(function () { dieuKhien.abort(); }, CHO_TOI_DA);
    }

    function xong() { if (hen) { clearTimeout(hen); hen = null; } }

    return fetch(url, tuyChonDayDu)
      .then(function (r) {
        xong();
        return r.text().then(function (chu) {
          try {
            return JSON.parse(chu);
          } catch (e) {
            return { ok: false, error: 'Máy chủ trả về dữ liệu không hợp lệ (HTTP ' + r.status + ').' };
          }
        });
      })
      .catch(function (e) {
        xong();
        if (e && e.name === 'AbortError') {
          throw new Error('Máy chủ không phản hồi sau ' + Math.round(CHO_TOI_DA / 1000) +
            ' giây. Kiểm tra cửa sổ chạy app.py còn mở và không bị treo, rồi thử lại.');
        }
        throw new Error('Không kết nối được máy chủ. Cửa sổ chạy app.py có thể đã bị đóng hoặc treo.');
      });
  }

  /* --------------------------- Tính toán hiển thị --------------------------- */
  function tienCoDau(r) {
    var amt = so(r.total_amount);
    return (VAO[r.action] ? amt : -amt);
  }

  function vonRong(r) {
    if (VON_VAO[r.action]) return so(r.total_amount);
    if (VON_RA[r.action]) return -so(r.total_amount);
    return 0;
  }

  function giaCua(r) {
    var p = state.prices[String(r.asset || '').toUpperCase()];
    return p ? so(p.current_price) : null;
  }

  function chenhLech(r) {
    if (r.category !== 'Cổ phiếu') return null;
    var gia = giaCua(r);
    if (gia === null || !gia) return null;
    var goc = 0;
    if (r.action === 'Mua') goc = so(r.unit_price);
    else if (r.action === 'Bán') goc = so(r.ref_price);
    if (!goc) return null;
    return { tien: gia - goc, pct: (gia - goc) / goc * 100, soLuong: so(r.quantity) };
  }

  function tongChenhLech(r) {
    var c = chenhLech(r);
    return c ? c.tien * c.soLuong : 0;
  }

  function laiDaGhiNhan(r) {
    if (r.action === 'Nhận lãi' || r.action === 'Cổ tức') return so(r.total_amount);
    if (r.category === 'Cổ phiếu' && r.action === 'Bán' && so(r.ref_price) > 0) {
      return (so(r.unit_price) - so(r.ref_price)) * so(r.quantity) - so(r.fee_amount);
    }
    return 0;
  }

  function tinhToan() {
    var net = {}, profit = 0;
    net['Cổ phiếu'] = net['Tiết kiệm'] = net['Chứng chỉ quỹ'] = net['Tự động sinh lời'] = net['Tiền mặt'] = 0;

    var cashIn = 0, cashReinvest = 0, cashOut = 0;

    state.records.forEach(function (r) {
      var cat = r.category;
      if (net[cat] === undefined) net[cat] = 0;
      net[cat] += vonRong(r);
      profit += laiDaGhiNhan(r);

      if (r.action === 'Nạp tiền' || r.action === 'Nhận lãi' || r.action === 'Cổ tức' || r.action === 'Bán' || r.action === 'Rút gốc') {
        cashIn += so(r.total_amount);
      }
      if (r.action === 'Tái đầu tư' || ((r.action === 'Mua' || r.action === 'Gửi mới') && r.use_cash)) {
        cashReinvest += so(r.total_amount);
      }
      if (r.action === 'Rút tiền') cashOut += so(r.total_amount);
    });

    var equity = net['Cổ phiếu'] + net['Chứng chỉ quỹ'];
    var fixed = net['Tiết kiệm'] + net['Tự động sinh lời'];
    var cashBalance = Math.max(0, cashIn - cashReinvest - cashOut);
    // Kênh Tiền mặt trong KPI/phân bổ dùng số dư tiền mặt thực tế, không dùng
    // tổng Nạp - Rút (vì tiền bán cổ phiếu / rút sổ cũng chảy vào quỹ tiền mặt).
    net['Tiền mặt'] = cashBalance;

    return {
      net: net,
      equity: equity,
      fixed: fixed,
      cash: cashBalance,
      total: equity + fixed + cashBalance,
      profit: profit,
      cashIn: cashIn,
      cashReinvest: cashReinvest,
      cashOut: cashOut,
      cashBalance: cashBalance
    };
  }

  /* ------------------------------- Bộ lọc ------------------------------- */
  function locVaSapXep() {
    var q = state.search.trim().toLowerCase();
    var tu = ngayISO(state.from);
    var den = ngayISO(state.to);

    var ds = state.records.filter(function (r) {
      if (state.cat && r.category !== state.cat) return false;
      if (state.action && r.action !== state.action) return false;
      if (tu && String(r.tx_date || '') < tu) return false;
      if (den && String(r.tx_date || '') > den) return false;
      if (!q) return true;
      var kho = [
        r.asset, r.category, r.action, r.detail_summary, r.note,
        r.institution_name, r.cash_source, r.cash_purpose, ngayHien(r.tx_date)
      ].join(' ').toLowerCase();
      return kho.indexOf(q) !== -1;
    });

    ds.sort(function (a, b) {
      if (state.sort === 'amount-desc') return so(b.total_amount) - so(a.total_amount);
      if (state.sort === 'amount-asc') return so(a.total_amount) - so(b.total_amount);
      if (state.sort === 'date-asc') return String(a.tx_date).localeCompare(String(b.tx_date));
      return String(b.tx_date).localeCompare(String(a.tx_date));
    });
    return ds;
  }

  /* ------------------------------ Biểu mẫu ------------------------------ */
  function truong(nhan, f, tuyChon) {
    var o = tuyChon || {};
    var input;
    if (o.kieu === 'select') {
      input = '<select data-f="' + f + '">' + (o.luaChon || []).map(function (x) {
        return '<option value="' + esc(x.v) + '"' + (x.v === o.giaTri ? ' selected' : '') + '>' + esc(x.t) + '</option>';
      }).join('') + '</select>';
    } else if (o.kieu === 'textarea') {
      input = '<textarea data-f="' + f + '" rows="2" placeholder="' + esc(o.goiY || '') + '">' + esc(o.giaTri || '') + '</textarea>';
    } else if (o.kieu === 'number') {
      var soLe = o.thapPhan === undefined ? '0' : String(o.thapPhan);
      var giaTriSo = (o.giaTri === undefined || o.giaTri === null || o.giaTri === '')
        ? '' : dinhDangSo(o.giaTri, soLe);
      input = '<input data-f="' + f + '" type="text" data-so="1" data-thap-phan="' + esc(soLe) + '"' +
        ' inputmode="' + (soLe === '0' ? 'numeric' : 'decimal') + '"' +
        (o.readonly ? ' readonly' : '') +
        ' class="' + (o.mono ? 'mono-input' : '') + '"' +
        ' value="' + esc(giaTriSo) + '"' +
        ' placeholder="' + esc(o.goiY || '') + '">';
    } else {
      input = '<input data-f="' + f + '" type="' + (o.kieu || 'text') + '"' +
        (o.buoc ? ' step="' + o.buoc + '"' : '') +
        (o.readonly ? ' readonly' : '') +
        ' class="' + (o.mono ? 'mono-input' : '') + '"' +
        ' value="' + esc(o.giaTri === undefined || o.giaTri === null ? '' : o.giaTri) + '"' +
        ' placeholder="' + esc(o.goiY || '') + '">';
    }
    return '<div class="field ' + (o.lop || '') + '"' + (o.nhom ? ' data-nhom="' + o.nhom + '"' : '') + '>' +
      '<label>' + esc(nhan) + '</label>' + input +
      (o.goiYDuoi ? '<span class="field__hint">' + esc(o.goiYDuoi) + '</span>' : '') +
      '</div>';
  }

  function hanhDongCua(cat) {
    return (state.meta && state.meta.hanh_dong[cat]) || [];
  }

  function formHTML(r, prefix) {
    var cat = r.category || 'Cổ phiếu';
    var act = r.action || hanhDongCua(cat)[0] || 'Mua';
    var isCP = cat === 'Cổ phiếu' || cat === 'Chứng chỉ quỹ';

    var luaChonCat = (state.meta.kenh || []).map(function (c) { return { v: c, t: c }; });
    var luaChonAct = hanhDongCua(cat).map(function (a) { return { v: a, t: a }; });

    var html = '<div class="form-grid" data-form="' + prefix + '" data-cat="' + esc(cat) + '">';

    html += truong('Ngày giao dịch', 'tx_date', {
      giaTri: ngayHien(r.tx_date || homNayISO()), goiY: 'YYYY/MM/DD', mono: true
    });
    html += truong('Loại đầu tư', 'category', {
      kieu: 'select', luaChon: luaChonCat, giaTri: cat
    });
    html += truong('Hành động', 'action', {
      kieu: 'select', luaChon: luaChonAct, giaTri: act
    });
    html += truong('Mã / Tên tài sản', 'asset', {
      giaTri: r.asset || '', goiY: GOI_Y_TAI_SAN[cat] || 'FPT, Sổ TK ACB 12T…', mono: cat === 'Cổ phiếu'
    });

    /* --- Cổ tức (chỉ Cổ phiếu) --- */
    html += truong('Hình thức cổ tức', 'dividend_type', {
      nhom: 'cotuc', kieu: 'select',
      luaChon: [{ v: 'Tiền mặt', t: 'Tiền mặt' }, { v: 'Cổ phiếu', t: 'Cổ phiếu' }],
      giaTri: (so(r.quantity) > 0 && !so(r.total_amount)) ? 'Cổ phiếu' : 'Tiền mặt'
    });

    /* --- Nhóm cổ phiếu / chứng chỉ quỹ --- */
    html += truong('Số lượng', 'quantity', {
      nhom: 'cp-sl', kieu: 'number', thapPhan: 'any', giaTri: r.quantity, goiY: '0'
    });
    html += truong('Giá mua / bán (₫)', 'unit_price', {
      nhom: 'cp-gia', kieu: 'number', thapPhan: 'any', giaTri: r.unit_price, goiY: '0'
    });
    html += truong('Phí & thuế (%)', 'fee_pct', {
      nhom: 'cp-phi', kieu: 'number', thapPhan: 2, giaTri: r.fee_pct,
      goiYDuoi: 'Mua 0,15% · Bán 0,25% · CCQ 0,50%'
    });
    html += truong('Giá bán MT / Giá vốn TB (₫)', 'ref_price', {
      nhom: 'cp-giavon', kieu: 'number', thapPhan: 'any', giaTri: r.ref_price, goiY: '0'
    });
    html += truong('Tiền phí (₫)', 'fee_amount', {
      nhom: 'cp-tienphi', kieu: 'number', thapPhan: 0, readonly: true, giaTri: r.fee_amount, goiY: 'tự tính'
    });

    /* --- Tiết kiệm --- */
    html += truong('Ngân hàng', 'institution_name', {
      nhom: 'tk', giaTri: r.institution_name, goiY: 'ACB, Techcombank…'
    });
    html += truong('Kỳ hạn (tháng)', 'term_months', {
      nhom: 'tk', kieu: 'number', thapPhan: 0, giaTri: r.term_months
    });
    html += truong('Hình thức tái tục', 'renewal_type', {
      nhom: 'tk', giaTri: r.renewal_type, goiY: 'Tái tục gốc'
    });

    /* --- Lãi suất dùng chung cho Tiết kiệm & Tự động sinh lời --- */
    html += truong('Lãi suất (%/năm)', 'interest_rate', {
      nhom: 'lai', kieu: 'number', thapPhan: 2, giaTri: r.interest_rate
    });

    /* --- Tự động sinh lời --- */
    html += truong('Nền tảng / Ví', 'institution_name_td', {
      nhom: 'td', giaTri: cat === 'Tự động sinh lời' ? r.institution_name : '', goiY: 'Ví Sinh Lời Techcombank'
    });
    html += truong('Chu kỳ trả lãi', 'interest_cycle', {
      nhom: 'td', giaTri: r.interest_cycle, goiY: 'Hàng ngày / Hàng tháng'
    });
    html += truong('Thanh khoản', 'liquidity_type', {
      nhom: 'td', giaTri: r.liquidity_type, goiY: 'Linh hoạt rút 24/7'
    });

    /* --- Tiền mặt --- */
    html += truong('Nguồn / Tài khoản', 'cash_source', {
      nhom: 'tm', giaTri: r.cash_source, goiY: 'TK Chứng khoán VPS'
    });
    html += truong('Mục đích dòng tiền', 'cash_purpose', {
      nhom: 'tm', giaTri: r.cash_purpose, goiY: 'Chờ tái đầu tư'
    });

    html += truong('Tổng thanh toán (VNĐ)', 'total_amount', {
      kieu: 'number', thapPhan: 0, giaTri: r.total_amount, goiY: '0'
    });
    html += truong('Lãi / Kỳ vọng', 'yield_text', {
      giaTri: r.yield_text, goiY: '+14,8% hoặc 5,8%/năm'
    });
    html += truong('Ghi chú', 'note', {
      lop: 'field--span2', giaTri: r.note, goiY: 'Ghi chú cá nhân'
    });

    var khoaTienMat = !(state.meta && state.meta.co_use_cash);
    if (!khoaTienMat) {
      html += '<label class="check" data-nhom="dungtien" title="Lệnh này lấy tiền từ quỹ tiền mặt còn giữ">' +
        '<input type="checkbox" data-f="use_cash"' + (r.use_cash ? ' checked' : '') + '>' +
        '<span>Trừ từ tiền mặt còn giữ (tái đầu tư)</span></label>';
    }

    html += '<div class="field field--span4 tinh-toan" hidden></div>';
    html += '</div>';
    return html;
  }

  /* Lãi dự kiến cho Tiết kiệm và ước tính mỗi tháng cho Tự động sinh lời */
  function capNhatTinhToan(scope) {
    var cat = scope.querySelector('[data-f="category"]').value;
    var o = scope.querySelector('.tinh-toan');
    if (!o) return;
    var tienGoc = so(scope.querySelector('[data-f="total_amount"]').value);
    var lai = so(scope.querySelector('[data-f="interest_rate"]').value);
    var ky = so(scope.querySelector('[data-f="term_months"]') ? scope.querySelector('[data-f="term_months"]').value : 0);

    if (!tienGoc || !lai) { o.hidden = true; o.textContent = ''; return; }

    var chu = '';
    if (cat === 'Tiết kiệm') {
      var thang = ky || 12;
      var duKien = Math.round(tienGoc * (lai / 100) * (thang / 12));
      chu = 'Lãi dự kiến ' + thang + ' tháng: ' + tien(duKien) + ' (chưa tính thuế)';
    } else if (cat === 'Tự động sinh lời') {
      chu = 'Ước tính mỗi tháng: ' + tien(Math.round(tienGoc * (lai / 100) / 12)) + ' (chưa tính thuế)';
    }
    o.hidden = !chu;
    o.textContent = chu;
  }

  function capNhatNhom(scope) {
    var cat = scope.querySelector('[data-f="category"]').value;
    var act = scope.querySelector('[data-f="action"]').value;
    var cpMuaBan = (cat === 'Cổ phiếu' || cat === 'Chứng chỉ quỹ') && (act === 'Mua' || act === 'Bán');
    var laCoTuc = cat === 'Cổ phiếu' && act === 'Cổ tức';
    var htEl = scope.querySelector('[data-f="dividend_type"]');
    var ht = htEl ? htEl.value : 'Tiền mặt';
    var coTucCP = laCoTuc && ht === 'Cổ phiếu';

    var bat = {
      'cp-sl': cpMuaBan || coTucCP,
      'cp-gia': cpMuaBan,
      'cp-phi': cpMuaBan,
      'cp-giavon': cpMuaBan,
      'cp-tienphi': cpMuaBan,
      cotuc: laCoTuc,
      tk: cat === 'Tiết kiệm',
      td: cat === 'Tự động sinh lời',
      tm: cat === 'Tiền mặt',
      lai: (cat === 'Tiết kiệm' || cat === 'Tự động sinh lời'),
      dungtien: (cat === 'Cổ phiếu' && !laCoTuc) || cat === 'Chứng chỉ quỹ' || cat === 'Tiết kiệm'
    };

    $$('[data-nhom]', scope).forEach(function (el) {
      el.hidden = !bat[el.dataset.nhom];
    });

    var tong = scope.querySelector('[data-f="total_amount"]');
    if (tong) {
      tong.readOnly = cpMuaBan;
      // Cổ tức bằng cổ phiếu: không có tiền về nên ẩn ô tổng tiền.
      var oTong = tong.closest('.field');
      if (oTong) oTong.hidden = coTucCP;
      var nhanTong = oTong && oTong.querySelector('label');
      if (nhanTong) nhanTong.textContent = laCoTuc ? 'Tiền cổ tức nhận (VNĐ)' : 'Tổng thanh toán (VNĐ)';
    }

    var oSoLuong = scope.querySelector('[data-f="quantity"]');
    var nhanSoLuong = oSoLuong && oSoLuong.closest('.field') && oSoLuong.closest('.field').querySelector('label');
    if (nhanSoLuong) nhanSoLuong.textContent = coTucCP ? 'Số CP cổ tức nhận' : 'Số lượng';
  }

  /* Cổ phiếu: mặc định mã / tên tài sản viết in hoa. */
  function capNhatInHoaTaiSan(scope) {
    var catEl = scope.querySelector('[data-f="category"]');
    var asset = scope.querySelector('[data-f="asset"]');
    if (!catEl || !asset || catEl.value !== 'Cổ phiếu') return;
    var chuHoa = asset.value.toLocaleUpperCase('vi');
    if (chuHoa === asset.value) return;
    var pos = asset.selectionStart;
    asset.value = chuHoa;
    if (pos !== null && pos !== undefined) {
      try { asset.setSelectionRange(pos, pos); } catch (e) { /* bỏ qua */ }
    }
  }

  function dienHanhDong(scope) {
    var cat = scope.querySelector('[data-f="category"]').value;
    var chonAct = scope.querySelector('[data-f="action"]');
    var cu = chonAct.value;
    var ds = hanhDongCua(cat);
    chonAct.innerHTML = ds.map(function (a) { return '<option value="' + esc(a) + '">' + esc(a) + '</option>'; }).join('');
    chonAct.value = ds.indexOf(cu) >= 0 ? cu : (ds[0] || '');
  }

  function tinhTienForm(scope) {
    var cat = scope.querySelector('[data-f="category"]').value;
    var act = scope.querySelector('[data-f="action"]').value;
    var laCoPhieu = (cat === 'Cổ phiếu' || cat === 'Chứng chỉ quỹ') && (act === 'Mua' || act === 'Bán');
    var laTietKiem = cat === 'Tiết kiệm';

    if (!laCoPhieu && !laTietKiem && cat !== 'Tự động sinh lời') {
      capNhatTinhToan(scope);
      return;
    }

    if (laCoPhieu) {
      var qty = so(scope.querySelector('[data-f="quantity"]').value);
      var gia = so(scope.querySelector('[data-f="unit_price"]').value);
      var phiO = scope.querySelector('[data-f="fee_pct"]');
      var phi = phiO.value === '' ? (cat === 'Cổ phiếu' ? (act === 'Mua' ? 0.15 : 0.25) : 0.5) : so(phiO.value);

      var phiTien = Math.round(qty * gia * phi / 100);
      var tong = act === 'Mua' ? Math.round(qty * gia + phiTien) : Math.max(0, Math.round(qty * gia - phiTien));

      scope.querySelector('[data-f="fee_amount"]').value = phiTien ? dinhDangSo(phiTien, 0) : '';
      scope.querySelector('[data-f="total_amount"]').value = tong ? dinhDangSo(tong, 0) : '';

      var laiO = scope.querySelector('[data-f="yield_text"]');
      var giaVon = so(scope.querySelector('[data-f="ref_price"]').value);
      if (laiO && !laiO.dataset.tuSua && gia > 0 && giaVon > 0) {
        laiO.value = phanTram((giaVon - gia) / gia * 100, true);
      }
    }

    capNhatTinhToan(scope);
  }

  function docForm(scope) {
    var d = {};
    $$('[data-f]', scope).forEach(function (el) {
      var f = el.dataset.f;
      if (f === 'use_cash') d.use_cash = el.checked;
      else if (el.dataset.so) d[f] = el.value === '' ? null : so(el.value);
      else d[f] = el.value;
    });

    d.tx_date = ngayISO(d.tx_date) || homNayISO();
    // Tiết kiệm và Tự động sinh lời dùng chung cột institution_name
    if (d.category === 'Tự động sinh lời' && d.institution_name_td) {
      d.institution_name = d.institution_name_td;
    }
    delete d.institution_name_td;
    return d;
  }

  function ganSuKienForm(scope) {
    scope.addEventListener('change', function (e) {
      var el = e.target.closest('[data-f]');
      if (!el) return;
      if (el.dataset.f === 'category') {
        dienHanhDong(scope);
        capNhatNhom(scope);
        capNhatInHoaTaiSan(scope);
        tinhTienForm(scope);
      } else if (el.dataset.f === 'action') {
        capNhatNhom(scope);
        var phi = scope.querySelector('[data-f="fee_pct"]');
        var cat = scope.querySelector('[data-f="category"]').value;
        if (phi) {
          var macDinh = cat === 'Cổ phiếu' ? (el.value === 'Mua' ? 0.15 : 0.25) : 0.5;
          var dangLa = so(phi.value);
          if (phi.value === '' || dangLa === 0.15 || dangLa === 0.25 || dangLa === 0.5) phi.value = macDinh;
        }
        tinhTienForm(scope);
      } else if (el.dataset.f === 'dividend_type') {
        capNhatNhom(scope);
      } else if (el.dataset.f === 'use_cash' || el.dataset.f === 'tx_date') {
        // không cần tính lại
      }
    });

    scope.addEventListener('input', function (e) {
      var el = e.target.closest('[data-f]');
      if (!el) return;
      if (el.dataset.f === 'asset') capNhatInHoaTaiSan(scope);
      if (el.dataset.f === 'yield_text') el.dataset.tuSua = '1';
      if (['quantity', 'unit_price', 'fee_pct', 'ref_price', 'total_amount', 'interest_rate', 'term_months'].indexOf(el.dataset.f) >= 0) {
        tinhTienForm(scope);
      }
    });

    if (window.SoDinhDang) window.SoDinhDang.ganTatCa(scope);
    khoiTaoLich(scope);
    capNhatNhom(scope);
    capNhatInHoaTaiSan(scope);
    tinhTienForm(scope);
  }

  function khoiTaoLich(scope) {
    if (typeof flatpickr !== 'function') return;
    $$('input[data-f="tx_date"]', scope).forEach(function (inp) {
      flatpickr(inp, { dateFormat: 'Y/m/d', allowInput: true, disableMobile: true });
    });
  }

  /* ------------------------------- Render ------------------------------- */
  function renderKPI(t) {
    $('#kpi-total').textContent = tien(t.total);
    $('#kpi-total-meta').textContent = 'Cổ phiếu · Tiết kiệm · Tiền mặt';

    $('#kpi-equity').textContent = tien(t.equity);
    var soCp = state.records.filter(function (r) { return r.category === 'Cổ phiếu'; }).length;
    var soCcq = state.records.filter(function (r) { return r.category === 'Chứng chỉ quỹ'; }).length;
    $('#kpi-equity-meta').textContent = soCp + ' lệnh CP · ' + soCcq + ' lệnh CCQ';

    $('#kpi-fixed').textContent = tien(t.fixed);
    var soTk = state.records.filter(function (r) { return r.category === 'Tiết kiệm'; }).length;
    var soTd = state.records.filter(function (r) { return r.category === 'Tự động sinh lời'; }).length;
    $('#kpi-fixed-meta').textContent = soTk + ' sổ TK · ' + soTd + ' ví sinh lời';

    $('#kpi-profit').textContent = tien(t.profit);
    $('#kpi-profit-meta').textContent = t.profit > 0 ? 'Đã chốt và ghi nhận' : 'Chưa có lãi ghi nhận';
  }

  function renderTienMat(t) {
    $('#cash-balance').textContent = tien(t.cashBalance);
    $('#cash-inflow').textContent = tien(t.cashIn);
    $('#cash-reinvested').textContent = tien(t.cashReinvest);
    $('#cash-withdrawn').textContent = tien(t.cashOut);
  }

  function renderSoLuong() {
    $('#rail-categories').querySelectorAll('[data-count]').forEach(function (el) {
      var k = el.dataset.count;
      el.textContent = k === 'all'
        ? state.records.length
        : state.records.filter(function (r) { return r.category === k; }).length;
    });
  }

  function renderPhanBo(t) {
    var thanh = $('#allocation-bar');
    var chuThich = $('#allocation-legend');
    var ds = (state.meta.kenh || []).map(function (c) { return { cat: c, giaTri: Math.max(0, t.net[c] || 0) }; });
    var tong = ds.reduce(function (s, x) { return s + x.giaTri; }, 0);

    thanh.innerHTML = ds.map(function (x) {
      if (!x.giaTri || !tong) return '';
      return '<span class="alloc__seg" data-cat="' + esc(x.cat) + '" style="width:' + (x.giaTri / tong * 100).toFixed(2) + '%"></span>';
    }).join('');

    var mau = {
      'Cổ phiếu': 'var(--cat-cp)', 'Chứng chỉ quỹ': 'var(--cat-ccq)', 'Tiết kiệm': 'var(--cat-tk)',
      'Tự động sinh lời': 'var(--cat-td)', 'Tiền mặt': 'var(--cat-tm)'
    };
    chuThich.innerHTML = ds.map(function (x) {
      var pct = tong ? (x.giaTri / tong * 100) : 0;
      return '<div><i style="background:' + mau[x.cat] + '"></i><span>' + esc(x.cat) + '</span><b>' +
        new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(pct) + '%</b></div>';
    }).join('');
  }

  function badge(cat) {
    return '<span class="badge-cat" data-cat="' + esc(cat) + '"><i></i>' + esc(cat) + '</span>';
  }

  function dongHTML(r) {
    var c = chenhLech(r);
    var amt = tienCoDau(r);
    var lai = so(r.yield_text) === 0 ? (r.yield_text || '—') : r.yield_text;
    var gia = giaCua(r);
    var p = state.prices[String(r.asset || '').toUpperCase()];

    var html = '<tr data-id="' + esc(r.id) + '"' + (state.editingId === r.id ? ' class="is-editing"' : '') + '>';

    html += '<td class="cell-date">' + esc(ngayHien(r.tx_date)) + '</td>';
    html += '<td>' + badge(r.category) + '</td>';

    html += '<td class="cell-asset"><b>' + esc(r.asset) + ' · ' + esc(r.action) + '</b>' +
      (r.detail_summary ? '<div class="chi-tiet">' + esc(r.detail_summary) + '</div>' : '') +
      (r.note ? '<div class="ghi-chu">' + esc(r.note) + '</div>' : '') + '</td>';

    if (r.category === 'Cổ phiếu') {
      html += '<td class="ta-r cell-num"><span class="gia-thu-cong" data-gia="' + esc(r.asset) + '" title="Bấm để nhập giá thủ công">' +
        (gia ? soGon(gia) : '—') + '</span>' +
        (p ? '<span class="sub">' + esc(p.price_source) + '</span>' : '<span class="sub">chưa có giá</span>') + '</td>';
    } else {
      html += '<td class="ta-r cell-num muted">—</td>';
    }

    if (c) {
      html += '<td class="ta-r cell-num ' + (c.tien >= 0 ? 'pos' : 'neg') + '">' +
        (c.tien >= 0 ? '+' : '−') + soGon(Math.abs(c.tien)) +
        '<span class="sub">' + phanTram(c.pct) + '</span></td>';
    } else {
      html += '<td class="ta-r cell-num muted">—</td>';
    }

    if (r.action === 'Cổ tức' && !so(r.total_amount)) {
      // Cổ tức bằng cổ phiếu: không có dòng tiền.
      html += '<td class="ta-r cell-num muted" title="Cổ tức bằng cổ phiếu, không có tiền về">—</td>';
    } else {
      html += '<td class="ta-r cell-num so-tien ' + (amt >= 0 ? 'so-tien--vao' : 'so-tien--ra') + '">' +
        (amt >= 0 ? '+' : '−') + soGon(Math.abs(amt)) + '</td>';
    }

    var tong = tongChenhLech(r);
    html += '<td class="ta-r cell-num ' + (tong > 0 ? 'pos' : tong < 0 ? 'neg' : 'muted') + '">' +
      (r.category === 'Cổ phiếu' && c ? (tong >= 0 ? '+' : '−') + soGon(Math.abs(tong)) : '—') + '</td>';

    html += '<td class="ta-r cell-num">' + esc(lai) + '</td>';

    if (state.cat) {
      html += '<td><div class="actions">' +
        '<button class="icon-btn icon-btn--sm" type="button" data-sua="' + esc(r.id) + '" title="Sửa giao dịch">✎</button>' +
        '<button class="icon-btn icon-btn--sm" type="button" data-xoa="' + esc(r.id) + '" title="Xóa giao dịch">🗑</button>' +
        '</div></td>';
    }
    html += '</tr>';

    if (state.cat && state.editingId === r.id) {
      html += '<tr class="edit-row"><td colspan="9"><div class="edit-card">' +
        '<div class="edit-card__head"><span>Sửa giao dịch</span>' +
        '<button class="icon-btn icon-btn--sm" type="button" data-huy-sua title="Đóng">×</button></div>' +
        formHTML(r, 'edit') +
        '<div class="form-actions">' +
        '<button class="btn btn--primary btn--sm" type="button" data-luu-sua>Lưu thay đổi</button>' +
        '<button class="btn btn--ghost btn--sm" type="button" data-huy-sua>Hủy bỏ</button>' +
        '<span class="form-hint" data-hint-sua></span></div>' +
        '</div></td></tr>';
    }
    return html;
  }

  /* Nút "Làm mới giá" chỉ có ý nghĩa với cổ phiếu. */
  function capNhatNutGiaMoi() {
    var nut = $('#refresh-prices-btn');
    if (!nut) return;
    nut.hidden = !(state.cat === '' || state.cat === 'Cổ phiếu');
  }

  /* Chỉ cho phép thêm giao dịch khi đã chọn một kênh cụ thể. */
  function capNhatNutThem() {
    var nut = $('#toggle-add-btn');
    if (!nut) return;
    var choPhep = !!state.cat;
    nut.hidden = !choPhep;
    if (!choPhep && !$('#inline-add-panel').hidden) dongFormThem();
  }

  function capNhatCotThaoTac() {
    var cot = $('#ledger-actions-col');
    var dau = $('#ledger-actions-header');
    var chan = $('#ledger-footer-tail');
    var an = !state.cat;
    if (cot) cot.style.display = an ? 'none' : '';
    if (dau) dau.style.display = an ? 'none' : '';
    if (chan) chan.colSpan = an ? 1 : 2;
    if (an && state.editingId) state.editingId = null;
  }

  function renderBang() {
    capNhatNutThem();
    capNhatNutGiaMoi();
    capNhatCotThaoTac();
    var ds = locVaSapXep();
    var tbody = $('#ledger-tbody');

    tbody.innerHTML = ds.length
      ? ds.map(dongHTML).join('')
      : '<tr><td colspan="' + (state.cat ? '9' : '8') + '" class="empty"><b>Chưa có giao dịch nào</b>Bấm “Thêm giao dịch” hoặc đổi bộ lọc.</td></tr>';

    var tongTien = 0, tongLech = 0;
    ds.forEach(function (r) { tongTien += tienCoDau(r); tongLech += tongChenhLech(r); });

    $('#tong-so-tien').textContent = (tongTien >= 0 ? '+' : '−') + soGon(Math.abs(tongTien));
    $('#tong-chenh-lech').textContent = (tongLech >= 0 ? '+' : '−') + soGon(Math.abs(tongLech));
    $('#tong-chenh-lech').className = 'ta-r mono ' + (tongLech > 0 ? 'pos' : tongLech < 0 ? 'neg' : '');
    $('#so-dong-hien-thi').textContent = ds.length + ' / ' + state.records.length + ' giao dịch';

    var vn = state.meta && state.meta.nguon_gia;
    var goiY = !vn ? '' : vn.san_sang
      ? 'Nguồn giá: ' + vn.nguon + (vn.du_phong ? ' · dự phòng ' + vn.du_phong : '')
      : 'Chưa lấy được giá tự động — bấm vào ô giá để nhập tay.';
    $('#goi-y-gia').textContent = goiY;

    // gắn sự kiện cho form sửa nội tuyến
    var scope = tbody.querySelector('[data-form="edit"]');
    if (scope) ganSuKienForm(scope);
  }

  function renderTatCa() {
    var t = tinhToan();
    renderKPI(t);
    renderTienMat(t);
    renderSoLuong();
    renderPhanBo(t);
    renderBang();
  }

  /* ------------------------------ Nạp dữ liệu ------------------------------ */
  function nap() {
    return goiAPI(API.data).then(function (kq) {
      if (!kq.ok) throw new Error(kq.error || 'Không đọc được dữ liệu.');
      state.records = kq.records || [];
      state.prices = kq.prices || {};
      state.meta = kq.meta || { kenh: [], hanh_dong: {} };

      var dsAct = [];
      state.records.forEach(function (r) { if (dsAct.indexOf(r.action) < 0) dsAct.push(r.action); });
      var chon = $('#action-filter');
      chon.innerHTML = '<option value="">Mọi hành động</option>' + dsAct.map(function (a) {
        return '<option value="' + esc(a) + '">' + esc(a) + '</option>';
      }).join('');
      chon.value = state.action;

      renderTatCa();
    }).catch(function (e) {
      toast('<b>Không tải được dữ liệu.</b><br>' + esc(e.message), 'loi');
    });
  }

  /* -------------------------------- Hành vi -------------------------------- */
  function dangMoFormThem() {
    return !$('#inline-add-panel').hidden;
  }

  function nhacLuuTruocKhiDoi() {
    toast('Bạn đang thêm giao dịch. Hãy bấm <b>Lưu giao dịch</b> hoặc <b>Hủy bỏ</b> trước khi chuyển kênh.', 'canh-bao');
  }

  function moFormThem(preset) {
    var panel = $('#inline-add-panel');
    if (!panel.hidden) {
      toast('Bạn đang thêm giao dịch. Hãy bấm <b>Lưu giao dịch</b> hoặc <b>Hủy bỏ</b> trước khi tạo giao dịch mới.', 'canh-bao');
      return;
    }
    var macDinh = Object.assign({
      tx_date: homNayISO(), category: state.cat || 'Cổ phiếu', action: '', use_cash: false
    }, preset || {});
    if (!macDinh.action) macDinh.action = hanhDongCua(macDinh.category)[0] || '';

    $('#add-form').innerHTML = formHTML(macDinh, 'add');
    // Khóa loại đầu tư theo kênh đang chọn — chỉ đổi được bằng cách Hủy và chọn kênh khác.
    var chonLoai = $('#add-form [data-f="category"]');
    if (chonLoai) {
      chonLoai.disabled = true;
      chonLoai.title = 'Đang thêm theo kênh ' + macDinh.category + '. Hãy Lưu hoặc Hủy để đổi kênh.';
    }
    $('#add-panel-title').textContent = 'Thêm giao dịch';
    $('#add-hint').textContent = '';
    panel.hidden = false;
    ganSuKienForm($('[data-form="add"]'));
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    var first = $('[data-form="add"] [data-f="asset"]');
    if (first) first.focus();
  }

  function dongFormThem() {
    $('#inline-add-panel').hidden = true;
    $('#add-form').innerHTML = '';
  }

  function luuThem() {
    var scope = $('[data-form="add"]');
    var du = docForm(scope);
    var nutLuu = $('#save-add-btn');
    var hint = $('#add-hint');
    if (nutLuu) nutLuu.disabled = true;
    hint.textContent = 'Đang lưu…';
    hint.className = 'form-hint';

    function moLaiNut() { if (nutLuu) nutLuu.disabled = false; }

    goiAPI(API.records, { method: 'POST', body: JSON.stringify(du) }).then(function (kq) {
      if (!kq.ok) {
        hint.textContent = kq.error || 'Không lưu được.';
        hint.className = 'form-hint form-hint--loi';
        moLaiNut();
        return;
      }
      hint.textContent = '';
      hint.className = 'form-hint';
      toast('Đã thêm giao dịch <b>' + esc(kq.record.asset) + '</b>.', 'ok');
      dongFormThem();
      nap();
    }).catch(function (e) {
      hint.textContent = e.message;
      hint.className = 'form-hint form-hint--loi';
      moLaiNut();
    });
  }

  function luuSua(id) {
    var scope = $('[data-form="edit"]');
    var du = docForm(scope);
    var hint = $('[data-hint-sua]', scope.closest('.edit-card'));
    if (hint) hint.textContent = 'Đang lưu…';

    goiAPI(API.records + '/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify(du) })
      .then(function (kq) {
        if (!kq.ok) {
          if (hint) { hint.textContent = kq.error || 'Không lưu được.'; hint.className = 'form-hint form-hint--loi'; }
          return;
        }
        toast('Đã cập nhật giao dịch.', 'ok');
        state.editingId = null;
        nap();
      })
      .catch(function (e) {
        if (hint) { hint.textContent = e.message; hint.className = 'form-hint form-hint--loi'; }
      });
  }

  function xacNhanXoa(id) {
    var r = state.records.filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    state.xoaId = id;
    $('#delete-text').innerHTML = 'Sẽ xóa <b>' + esc(r.asset) + '</b> — ' + esc(r.action) +
      ' ngày ' + esc(ngayHien(r.tx_date)) + ', số tiền <b>' + tien(r.total_amount) + '</b>.';
    $('#delete-modal').hidden = false;
  }

  function dongXoa() {
    state.xoaId = null;
    $('#delete-modal').hidden = true;
  }

  function thucHienXoa() {
    var id = state.xoaId;
    if (!id) return;
    goiAPI(API.records + '/' + encodeURIComponent(id), { method: 'DELETE' }).then(function (kq) {
      dongXoa();
      if (!kq.ok) return toast(kq.error || 'Không xóa được.', 'loi');
      toast('Đã xóa giao dịch.', 'ok');
      if (state.editingId === id) state.editingId = null;
      nap();
    });
  }

  function lamMoiGia() {
    var nut = $('#refresh-prices-btn');
    nut.disabled = true;
    nut.textContent = 'Đang lấy giá…';

    goiAPI(API.refresh, { method: 'POST', body: '{}' }).then(function (kq) {
      if (kq.prices) state.prices = kq.prices;
      if (!kq.ok) {
        toast('<b>Chưa lấy được giá tự động.</b><br>' + esc(kq.error || '') +
          '<br><span style="opacity:.8">Bạn vẫn có thể bấm vào ô giá để nhập tay.</span>', 'canh-bao');
        renderTatCa();
        return;
      }
      var soLoi = kq.lỗi ? Object.keys(kq.lỗi).length : 0;
      toast('Đã cập nhật giá ' + (kq.cập_nhật || []).length + ' mã.' +
        (soLoi ? ' ' + soLoi + ' mã lỗi.' : ''), soLoi ? 'canh-bao' : 'ok');
      renderTatCa();
    }).catch(function (e) {
      toast(esc(e.message), 'loi');
    }).then(function () {
      nut.disabled = false;
      nut.textContent = 'Làm mới giá';
    });
  }

  function suaGiaTaiCho(span) {
    var ma = span.dataset.gia;
    var p = state.prices[ma] || {};
    var cu = p.current_price ? dinhDangSo(Math.round(p.current_price), 0) : '';
    var o = document.createElement('span');
    o.className = 'gia-nhap';
    o.innerHTML = '<input type="text" inputmode="numeric" data-so="1" data-thap-phan="0" value="' + esc(cu) +
      '" aria-label="Giá ' + esc(ma) + '">';
    span.replaceWith(o);
    var inp = o.querySelector('input');
    if (window.SoDinhDang) window.SoDinhDang.gan(inp);
    inp.focus();
    inp.select();

    function huy() { o.replaceWith(span); }

    function luu() {
      var gia = so(inp.value);
      if (gia <= 0) return huy();
      goiAPI(API.prices, { method: 'PUT', body: JSON.stringify({ ticker: ma, current_price: gia }) })
        .then(function (kq) {
          if (!kq.ok) return toast(kq.error || 'Không lưu được giá.', 'loi');
          state.prices = kq.prices;
          toast('Đã lưu giá <b>' + esc(ma) + '</b> = ' + tien(gia) + '.', 'ok');
          renderTatCa();
        });
    }

    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); luu(); }
      if (e.key === 'Escape') huy();
    });
    inp.addEventListener('blur', huy);
  }

  /* ------------------------------ Gắn sự kiện ------------------------------ */
  function ganSuKien() {
    $('#hom-nay').textContent = ngayHien(homNayISO());

    $('#toggle-add-btn').addEventListener('click', function () {
      if ($('#inline-add-panel').hidden) moFormThem();
      else dongFormThem();
    });
    $('#close-add-btn').addEventListener('click', dongFormThem);
    $('#cancel-add-btn').addEventListener('click', dongFormThem);
    $('#save-add-btn').addEventListener('click', luuThem);

    $$('[data-nap-tien]').forEach(function (b) {
      b.addEventListener('click', function () { moFormThem({ category: 'Tiền mặt', action: 'Nạp tiền' }); });
    });
    $$('[data-rut-tien]').forEach(function (b) {
      b.addEventListener('click', function () { moFormThem({ category: 'Tiền mặt', action: 'Rút tiền' }); });
    });

    // Rail lọc theo kênh
    $('#rail-categories').addEventListener('click', function (e) {
      var nut = e.target.closest('[data-cat]');
      if (!nut) return;
      var catMoi = nut.dataset.cat;
      if (catMoi === state.cat) { dongRail(); return; }
      if (dangMoFormThem()) { nhacLuuTruocKhiDoi(); return; }
      state.cat = catMoi;
      $$('[data-cat]', $('#rail-categories')).forEach(function (x) { x.classList.toggle('is-active', x === nut); });
      dongRail();
      renderBang();
    });

    // Bảng: sửa / xóa / nhập giá
    $('#ledger-tbody').addEventListener('click', function (e) {
      var sua = e.target.closest('[data-sua]');
      if (sua) {
        state.editingId = state.editingId === sua.dataset.sua ? null : sua.dataset.sua;
        renderBang();
        return;
      }
      if (e.target.closest('[data-huy-sua]')) {
        state.editingId = null;
        renderBang();
        return;
      }
      var luu = e.target.closest('[data-luu-sua]');
      if (luu) { luuSua(state.editingId); return; }

      var xoa = e.target.closest('[data-xoa]');
      if (xoa) { xacNhanXoa(xoa.dataset.xoa); return; }

      var gia = e.target.closest('[data-gia]');
      if (gia) suaGiaTaiCho(gia);
    });

    $('#confirm-delete-btn').addEventListener('click', thucHienXoa);
    $('#cancel-delete-btn').addEventListener('click', dongXoa);
    $('#delete-modal').addEventListener('click', function (e) {
      if (e.target.id === 'delete-modal') dongXoa();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#delete-modal').hidden) dongXoa();
    });

    // Bộ lọc
    var henTimer = null;
    $('#search-input').addEventListener('input', function (e) {
      clearTimeout(henTimer);
      var v = e.target.value;
      henTimer = setTimeout(function () { state.search = v; renderBang(); }, 120);
    });

    $('#action-filter').addEventListener('change', function (e) {
      state.action = e.target.value;
      renderBang();
    });

    $('#sort-select').addEventListener('change', function (e) {
      state.sort = e.target.value;
      renderBang();
    });

    var tu = $('#inv-ledger-date-from');
    var den = $('#inv-ledger-date-to');
    if (typeof flatpickr === 'function') {
      flatpickr(tu, { dateFormat: 'Y/m/d', allowInput: true, disableMobile: true });
      flatpickr(den, { dateFormat: 'Y/m/d', allowInput: true, disableMobile: true });
    }
    tu.addEventListener('change', function () { state.from = tu.value; renderBang(); });
    den.addEventListener('change', function () { state.to = den.value; renderBang(); });
    $('#inv-ledger-date-clear').addEventListener('click', function () {
      tu.value = ''; den.value = ''; state.from = ''; state.to = '';
      renderBang();
    });

    $('#refresh-prices-btn').addEventListener('click', lamMoiGia);

    // Rail mobile
    $('#mobile-rail-toggle').addEventListener('click', function () {
      $('#category-rail').classList.add('is-open');
      $('#rail-overlay').classList.add('is-open');
    });
    $('#rail-close').addEventListener('click', dongRail);
    $('#rail-overlay').addEventListener('click', dongRail);

    // Không rời trang khi đang nhập dở giao dịch
    $$('.rail__link').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (!dangMoFormThem()) return;
        e.preventDefault();
        nhacLuuTruocKhiDoi();
      });
    });

    // Màn hình chưa xây dựng
    $$('[data-chua-xay]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        toast('Màn hình <b>' + esc(a.dataset.chuaXay) + '</b> chưa được xây dựng.', 'canh-bao');
      });
    });
  }

  function dongRail() {
    $('#category-rail').classList.remove('is-open');
    $('#rail-overlay').classList.remove('is-open');
  }

  /* --------------------------------- Chạy --------------------------------- */
  document.addEventListener('DOMContentLoaded', function () {
    ganSuKien();
    nap().then(function () {
      if (!$('#inline-add-panel').hidden) return;
      // chỉ tự mở form khi đang ở một kênh cụ thể và chưa có dữ liệu
      if (state.records.length === 0 && state.cat) moFormThem();
    });
  });
})();
