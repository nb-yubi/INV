/* ==========================================================================
   File: static/expense.js
   Quản Lý Chi Tiêu (docs/3.quanlychitieu.md)
   Dữ liệu: /api/data (expense_transactions + expense_monthly_budgets)
   ========================================================================== */
(function () {
  'use strict';

  var GOC = (window.EXPENSE_GOC || '/sodautu/chi-tieu').replace(/\/+$/, '');
  var API = {
    data: GOC + '/api/data',
    records: GOC + '/api/records',
    budget: GOC + '/api/budget'
  };

  var NHOM_MAC_DINH = {
    'Nạp tiền': 'Thu nhập',
    'Chuyển đầu tư': 'Đầu tư',
    'Ăn uống': 'Thiết yếu',
    'Nhà cửa': 'Thiết yếu',
    'Di chuyển': 'Thiết yếu',
    'Mua sắm': 'Linh hoạt',
    'Gia đình & Khác': 'Linh hoạt'
  };

  var MAU_DANH_MUC = {
    'Ăn uống': '#b26a00',
    'Nhà cửa': '#006a60',
    'Di chuyển': '#4b3f8f',
    'Mua sắm': '#a43a6b',
    'Gia đình & Khác': '#5c6670'
  };

  var MAU_NGUON = {
    'Tài khoản ngân hàng': '#1b4965',
    'Thẻ tín dụng': '#b26a00',
    'Ví tiền mặt': '#006a60',
    'Tiền rút từ đầu tư': '#4b3f8f'
  };

  var state = {
    records: [],
    budgets: {},
    withdrawals: [],
    meta: { danh_muc: [], nhom: [], nguon_tien: [], ngan_sach_mac_dinh: 25000000 },
    month: thangHienTai(),
    cat: 'all',
    search: '',
    sort: 'date-desc',
    from: '',
    to: '',
    editingId: null,
    editingLinkedCash: null,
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
    if (s.indexOf(',') >= 0) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else if (!/^\d{1,3}(\.\d{3})+$/.test(s) && s.indexOf('.') >= 0) {
      /* giữ dấu chấm thập phân */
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

  function thangHienTai() {
    var d = new Date();
    return d.getFullYear() + '/' + ('0' + (d.getMonth() + 1)).slice(-2);
  }

  function thangCua(r) {
    return String(r.tx_date || '').slice(0, 7).replace('-', '/');
  }

  function thangNhan(key) {
    if (key === 'all') return 'Tất cả các tháng';
    var phan = String(key).split('/');
    return phan.length === 2 ? 'Tháng ' + phan[1] + '/' + phan[0] : key;
  }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function toast(thongBao, loai) {
    var hop = $('#toast-wrap');
    var el = document.createElement('div');
    el.className = 'toast toast--' + (loai || 'ok');
    el.innerHTML = thongBao;
    hop.appendChild(el);
    setTimeout(function () { el.remove(); }, loai === 'loi' ? 8000 : 5000);
  }

  function goiAPI(url, tuyChon) {
    return fetch(url, Object.assign({ headers: { 'Content-Type': 'application/json' } }, tuyChon || {}))
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'Phản hồi không hợp lệ.' }; }); });
  }

  /* ------------------------------ Bộ lọc ------------------------------ */
  function banGhiThang() {
    if (state.month === 'all') return state.records.slice();
    return state.records.filter(function (r) { return thangCua(r) === state.month; });
  }

  function thangNganSach() {
    return state.month === 'all' ? thangHienTai() : state.month;
  }

  function nganSachCua(thang) {
    var b = state.budgets[thang];
    return b && so(b) > 0 ? so(b) : so(state.meta.ngan_sach_mac_dinh || 25000000);
  }

  function banGhiBang() {
    var tu = ngayISO(state.from);
    var den = ngayISO(state.to);
    var ds = state.records.slice();

    if (tu || den) {
      ds = ds.filter(function (r) {
        var d = String(r.tx_date || '').slice(0, 10);
        if (tu && d < tu) return false;
        if (den && d > den) return false;
        return true;
      });
    } else if (state.month !== 'all') {
      ds = ds.filter(function (r) { return thangCua(r) === state.month; });
    }

    if (state.cat !== 'all') {
      ds = ds.filter(function (r) { return r.category === state.cat; });
    }

    var q = state.search.trim().toLowerCase();
    if (q) {
      ds = ds.filter(function (r) {
        var kho = [r.title, r.category, r.payment_source, r.note, ngayHien(r.tx_date)].join(' ').toLowerCase();
        return kho.indexOf(q) !== -1;
      });
    }

    ds.sort(function (a, b) {
      if (state.sort === 'amount-desc') return so(b.amount) - so(a.amount);
      if (state.sort === 'amount-asc') return so(a.amount) - so(b.amount);
      if (state.sort === 'date-asc') return String(a.tx_date).localeCompare(String(b.tx_date));
      return String(b.tx_date).localeCompare(String(a.tx_date));
    });
    return ds;
  }

  /* ------------------------------- Render ------------------------------- */
  function renderRail(dsThang) {
    var countAll = dsThang.length;
    var count = {};
    dsThang.forEach(function (r) { count[r.category] = (count[r.category] || 0) + 1; });

    $$('#rail-expense-filters [data-count]').forEach(function (el) {
      var k = el.dataset.count;
      el.textContent = k === 'all' ? countAll : (count[k] || 0);
    });

    $('#rail-expense-count').textContent = countAll;

    var spent = dsThang.reduce(function (s, r) {
      return r.record_type === 'expense' ? s + so(r.amount) : s;
    }, 0);
    var budget = nganSachCua(thangNganSach());
    var ratio = budget > 0 ? (spent / budget) * 100 : 0;
    var pct = Math.min(100, ratio);

    $('#rail-budget-pct').textContent = Math.round(pct) + '%';
    $('#rail-budget-pct').classList.toggle('is-over', ratio > 100);
    $('#rail-budget-bar').style.width = pct.toFixed(2) + '%';
    $('#rail-budget-bar').classList.toggle('is-over', ratio > 100);
    $('#rail-budget-cap').innerHTML = soGon(spent) + ' / ' + soGon(budget) + ' ₫';
  }

  function renderKPI(dsThang) {
    var spent = 0, topup = 0, transfer = 0, soChi = 0;
    dsThang.forEach(function (r) {
      var a = so(r.amount);
      if (r.record_type === 'expense') { spent += a; soChi++; }
      else if (r.record_type === 'income') topup += a;
      else if (r.record_type === 'transfer_invest') transfer += a;
    });

    var budget = nganSachCua(thangNganSach());
    var remaining = budget - spent;

    $('#kpi-total-spent').textContent = tien(spent);
    $('#kpi-spent-meta').textContent = soChi ? soChi + ' khoản chi trong kỳ' : 'Chưa có khoản chi';

    var remEl = $('#kpi-budget-remaining');
    remEl.textContent = tien(remaining);
    remEl.className = 'kpi__value ' + (remaining < 0 ? 'neg' : 'kpi__value--pos');

    var badge = $('#kpi-budget-badge');
    badge.textContent = remaining < 0 ? 'Vượt hạn mức' : 'Trong hạn mức';
    badge.className = 'pill ' + (remaining < 0 ? 'pill--danger' : 'pill--ok');

    $('#kpi-total-topup').textContent = tien(topup);
    var fund = topup - spent - transfer;
    $('#kpi-topup-sub').textContent = 'Số dư quỹ: ' + tien(fund);

    var rut = state.withdrawals.filter(function (w) {
      return state.month === 'all' || String(w.tx_date || '').slice(0, 7).replace('-', '/') === state.month;
    });
    var tongRut = rut.reduce(function (s, w) { return s + so(w.amount); }, 0);
    $('#kpi-withdrawn-invest').textContent = tien(tongRut);
    $('#kpi-withdrawn-sub').textContent = rut.length ? rut.length + ' khoản từ sổ đầu tư' : 'Từ sổ đầu tư';

    var nh = $('#kpi-withdrawn-invest');
    nh.className = 'kpi__value ' + (tongRut > 0 ? 'kpi__value--pos' : '');
  }

  function veBreakdown(hop, ds, loai) {
    if (!ds.length) {
      hop.innerHTML = '<div class="breakdown__empty">Chưa có dữ liệu trong kỳ đã chọn.</div>';
      return;
    }
    var tong = ds.reduce(function (s, x) { return s + x.tien; }, 0) || 1;
    hop.innerHTML = ds.map(function (x) {
      var pct = (x.tien / tong) * 100;
      var rong = x.tien > 0 ? Math.max(1, pct) : 0;
      return '<div class="breakdown__row">' +
        '<span class="breakdown__label"><i style="background:' + x.mau + '"></i><span>' + esc(x.ten) + '</span></span>' +
        '<span class="breakdown__val">' + soGon(x.tien) + ' ₫<small>' + pct.toFixed(1).replace('.', ',') + '%</small></span>' +
        '<span class="breakdown__track"><span class="breakdown__bar' + (rong ? '' : ' is-zero') + '" style="width:' + rong.toFixed(2) + '%;background:' + x.mau + '"></span></span>' +
        '</div>';
    }).join('');
  }

  function renderBreakdowns(dsThang) {
    var chi = dsThang.filter(function (r) { return r.record_type === 'expense'; });

    var nhomChi = ['Ăn uống', 'Nhà cửa', 'Di chuyển', 'Mua sắm', 'Gia đình & Khác'];
    var theoDM = nhomChi.map(function (c) {
      return {
        ten: c,
        mau: MAU_DANH_MUC[c] || '#72787e',
        tien: chi.reduce(function (s, r) { return r.category === c ? s + so(r.amount) : s; }, 0)
      };
    });

    var soNhom = theoDM.filter(function (x) { return x.tien > 0; }).length;
    $('#category-breakdown-hint').textContent = chi.length + ' khoản chi · ' + soNhom + '/' + nhomChi.length + ' nhóm';
    veBreakdown($('#category-breakdown-list'), theoDM, 'danh mục');

    var nguon = state.meta.nguon_tien || [];
    var theoTen = nguon.map(function (n) {
      return {
        ten: n,
        mau: MAU_NGUON[n] || '#72787e',
        tien: chi.reduce(function (s, r) { return r.payment_source === n ? s + so(r.amount) : s; }, 0)
      };
    });

    var soNguon = theoTen.filter(function (x) { return x.tien > 0; }).length;
    $('#source-breakdown-hint').textContent = soNguon + ' nguồn đã dùng';
    veBreakdown($('#source-breakdown-list'), theoTen, 'nguồn');
  }

  function renderBudget(dsThang) {
    var key = thangNganSach();
    var budget = nganSachCua(key);
    var spent = dsThang.reduce(function (s, r) {
      return r.record_type === 'expense' ? s + so(r.amount) : s;
    }, 0);

    $('#budget-month-label').textContent = thangNhan(state.month === 'all' ? key : state.month);
    var inp = $('#budget-input');
    if (document.activeElement !== inp) inp.value = dinhDangSo(Math.round(budget), 0);
    $('#budget-spent').textContent = tien(spent);

    var left = budget - spent;
    var leftEl = $('#budget-left');
    leftEl.textContent = tien(left);
    leftEl.className = left < 0 ? 'neg' : '';
  }

  function badge(r) {
    return '<span class="cat-badge" data-cat="' + esc(r.category) + '"><i></i>' + esc(r.category) + '</span>';
  }

  function dauTien(r) {
    var a = so(r.amount);
    if (r.record_type === 'income') return { lop: 'amount-cell--income', chu: '+' + soGon(a) + ' ₫' };
    if (r.record_type === 'transfer_invest') return { lop: 'amount-cell--transfer', chu: '−' + soGon(a) + ' ₫' };
    return { lop: 'amount-cell--expense', chu: soGon(a) + ' ₫' };
  }

  function dongHTML(r) {
    var tienHien = dauTien(r);
    var html = '<tr data-id="' + esc(r.id) + '">';

    html += '<td class="cell-date">' + esc(ngayHien(r.tx_date)) + '</td>';
    html += '<td>' + badge(r) + '</td>';

    html += '<td class="cell-title"><b>' + esc(r.title) +
      (r.linked_cash_flow_id ? '<span class="sync-tag">đồng bộ</span>' : '') + '</b>' +
      (r.note ? '<div class="ghi-chu">' + esc(r.note) + '</div>' : '') + '</td>';

    html += '<td><span class="group-pill" data-group="' + esc(r.tx_group) + '">' + esc(r.tx_group) + '</span></td>';
    html += '<td class="cell-source">' + esc(r.payment_source) + '</td>';
    html += '<td class="ta-r amount-cell ' + tienHien.lop + '">' + tienHien.chu + '</td>';

    html += '<td><div class="actions">' +
      '<button class="icon-btn icon-btn--sm" type="button" data-sua="' + esc(r.id) + '" title="Sửa giao dịch">✎</button>' +
      '<button class="icon-btn icon-btn--sm" type="button" data-xoa="' + esc(r.id) + '" title="Xóa giao dịch">🗑</button>' +
      '</div></td>';

    html += '</tr>';
    return html;
  }

  function renderTable() {
    var ds = banGhiBang();
    var tbody = $('#expense-tbody');

    tbody.innerHTML = ds.length
      ? ds.map(dongHTML).join('')
      : '<tr><td colspan="7" class="empty"><b>Chưa có giao dịch nào</b>Bấm “Thêm khoản chi” hoặc đổi bộ lọc.</td></tr>';

    var tong = ds.reduce(function (s, r) {
      return r.record_type === 'expense' ? s + so(r.amount) : s;
    }, 0);

    $('#tfoot-total-amount').textContent = tien(tong);
    $('#expense-count').textContent = ds.length + ' / ' + state.records.length + ' giao dịch';

    var soRut = state.withdrawals.filter(function (w) {
      return state.month === 'all' || String(w.tx_date || '').slice(0, 7).replace('-', '/') === state.month;
    }).length;
    $('#expense-sync-note').textContent = 'Đồng bộ 2 chiều với Sổ đầu tư · ' + soRut + ' khoản rút' +
      (state.from || state.to ? ' · đang lọc theo khoảng ngày' : '');
  }

  function renderAll() {
    var dsThang = banGhiThang();
    renderRail(dsThang);
    renderKPI(dsThang);
    renderBreakdowns(dsThang);
    renderBudget(dsThang);
    renderTable();
  }

  /* ------------------------------ Nạp dữ liệu ------------------------------ */
  function dienChonThang() {
    var months = {};
    state.records.forEach(function (r) {
      var k = thangCua(r);
      if (k) months[k] = 1;
    });
    var ds = Object.keys(months).sort().reverse();
    if (!ds.length) ds.push(thangHienTai());

    if (state.month !== 'all' && ds.indexOf(state.month) < 0) {
      state.month = ds.indexOf(thangHienTai()) >= 0 ? thangHienTai() : ds[0];
    }

    var sel = $('#month-select');
    sel.innerHTML = '<option value="all">Tất cả các tháng</option>' + ds.map(function (k) {
      return '<option value="' + esc(k) + '">' + esc(k) + '</option>';
    }).join('');
    sel.value = state.month;
  }

  function dienLuaChonForm() {
    $('#ef-category').innerHTML = (state.meta.danh_muc || []).map(function (c) {
      return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
    }).join('');
    $('#ef-group').innerHTML = (state.meta.nhom || []).map(function (g) {
      return '<option value="' + esc(g) + '">' + esc(g) + '</option>';
    }).join('');
    $('#ef-source').innerHTML = (state.meta.nguon_tien || []).map(function (n) {
      return '<option value="' + esc(n) + '">' + esc(n) + '</option>';
    }).join('');
  }

  function nap() {
    return goiAPI(API.data).then(function (kq) {
      if (!kq.ok) throw new Error(kq.error || 'Không đọc được dữ liệu.');
      state.records = kq.records || [];
      state.budgets = kq.budgets || {};
      state.withdrawals = kq.withdrawn_invest || [];
      state.meta = kq.meta || state.meta;
      dienChonThang();
      dienLuaChonForm();
      renderAll();
    }).catch(function (e) {
      toast('<b>Không tải được dữ liệu.</b><br>' + esc(e.message), 'loi');
    });
  }

  /* -------------------------------- Drawer -------------------------------- */
  function moDrawer(mode, r) {
    state.editingId = r ? r.id : null;
    state.editingLinkedCash = r ? (r.linked_cash_flow_id || null) : null;

    var macDinh = {
      tx_date: homNayISO(),
      category: 'Ăn uống',
      payment_source: 'Tài khoản ngân hàng',
      title: '',
      amount: '',
      note: ''
    };

    if (mode === 'topup') {
      macDinh.category = 'Nạp tiền';
      macDinh.payment_source = 'Tài khoản ngân hàng';
      $('#drawer-title').textContent = 'Nạp tiền vào quỹ';
    } else if (mode === 'transfer') {
      macDinh.category = 'Chuyển đầu tư';
      macDinh.payment_source = 'Tài khoản ngân hàng';
      $('#drawer-title').textContent = 'Chuyển tiền sang quỹ đầu tư';
    } else if (r) {
      $('#drawer-title').textContent = 'Sửa giao dịch';
    } else {
      $('#drawer-title').textContent = 'Thêm khoản chi';
    }

    var d = r ? Object.assign({}, macDinh, {
      tx_date: r.tx_date,
      category: r.category,
      payment_source: r.payment_source,
      title: r.title,
      amount: r.amount,
      note: r.note || '',
      tx_group: r.tx_group
    }) : Object.assign({}, macDinh, { tx_group: NHOM_MAC_DINH[macDinh.category] });

    $('#ef-id').value = r ? r.id : '';
    $('#ef-date').value = ngayHien(d.tx_date);
    $('#ef-category').value = d.category;
    $('#ef-group').value = d.tx_group || NHOM_MAC_DINH[d.category] || 'Thiết yếu';
    $('#ef-source').value = d.payment_source;
    $('#ef-title').value = d.title;
    $('#ef-amount').value = d.amount === '' ? '' : dinhDangSo(Math.round(so(d.amount)), 0);
    $('#ef-note').value = d.note || '';
    $('#ef-hint').textContent = '';
    $('#ef-hint').className = 'form-hint';

    var drawer = $('#expense-drawer');
    drawer.hidden = false;
    requestAnimationFrame(function () { drawer.classList.add('is-open'); });
    setTimeout(function () { $('#ef-title').focus(); }, 120);
  }

  function dongDrawer() {
    var drawer = $('#expense-drawer');
    drawer.classList.remove('is-open');
    setTimeout(function () { drawer.hidden = true; }, 200);
    state.editingId = null;
    state.editingLinkedCash = null;
  }

  function luuForm(e) {
    e.preventDefault();
    var du = {
      id: $('#ef-id').value || undefined,
      tx_date: ngayISO($('#ef-date').value),
      category: $('#ef-category').value,
      tx_group: $('#ef-group').value,
      payment_source: $('#ef-source').value,
      title: $('#ef-title').value.trim(),
      amount: so($('#ef-amount').value),
      note: $('#ef-note').value.trim(),
      linked_cash_flow_id: state.editingLinkedCash || undefined
    };

    if (!du.tx_date) du.tx_date = homNayISO();
    if (!du.title) return hienLoi('Chưa nhập nội dung khoản thu / chi.');
    if (du.amount < 1000) return hienLoi('Số tiền tối thiểu là 1.000 ₫.');

    var laSua = !!state.editingId;
    var url = laSua ? API.records + '/' + encodeURIComponent(state.editingId) : API.records;

    $('#ef-save').disabled = true;
    $('#ef-hint').textContent = 'Đang lưu…';
    $('#ef-hint').className = 'form-hint';

    goiAPI(url, { method: laSua ? 'PATCH' : 'POST', body: JSON.stringify(du) }).then(function (kq) {
      if (!kq.ok) return hienLoi(kq.error || 'Không lưu được.');
      toast(laSua ? 'Đã cập nhật giao dịch.' : 'Đã thêm giao dịch <b>' + esc(du.title) + '</b>.', 'ok');
      dongDrawer();
      nap();
    }).catch(function (err) {
      hienLoi(err.message);
    }).then(function () { $('#ef-save').disabled = false; });
  }

  function hienLoi(chu) {
    $('#ef-hint').textContent = chu;
    $('#ef-hint').className = 'form-hint form-hint--loi';
  }

  /* ------------------------------ Xóa giao dịch ------------------------------ */
  function xacNhanXoa(id) {
    var r = state.records.filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    state.xoaId = id;
    $('#delete-text').innerHTML = 'Sẽ xóa <b>' + esc(r.title) + '</b> — ' + esc(r.category) +
      ' ngày ' + esc(ngayHien(r.tx_date)) + ', số tiền <b>' + tien(r.amount) + '</b>.' +
      (r.linked_cash_flow_id ? '<br><span class="muted">Khoản này được đồng bộ từ Sổ đầu tư; lần sau sẽ không tự tạo lại.</span>' : '') +
      (r.record_type === 'transfer_invest' ? '<br><span class="muted">Bản ghi tiền mặt tương ứng trong Sổ đầu tư cũng sẽ bị gỡ.</span>' : '');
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
      nap();
    });
  }

  /* ------------------------------ Ngân sách ------------------------------ */
  function luuNganSach(e) {
    e.preventDefault();
    var thang = thangNganSach();
    var hanMuc = so($('#budget-input').value);
    if (hanMuc <= 0) {
      $('#budget-hint').textContent = 'Hạn mức phải lớn hơn 0.';
      $('#budget-hint').className = 'form-hint form-hint--loi';
      return;
    }

    $('#budget-hint').textContent = 'Đang lưu…';
    $('#budget-hint').className = 'form-hint';

    goiAPI(API.budget, {
      method: 'PUT',
      body: JSON.stringify({ budget_month: thang, limit_amount: hanMuc })
    }).then(function (kq) {
      if (!kq.ok) {
        $('#budget-hint').textContent = kq.error || 'Không lưu được.';
        $('#budget-hint').className = 'form-hint form-hint--loi';
        return;
      }
      state.budgets = kq.budgets || state.budgets;
      $('#budget-hint').textContent = 'Đã cập nhật hạn mức ' + thangNhan(thang) + '.';
      $('#budget-hint').className = 'form-hint';
      renderAll();
      toast('Đã lưu hạn mức ngân sách ' + esc(thangNhan(thang)) + '.', 'ok');
    });
  }

  /* ------------------------------ Gắn sự kiện ------------------------------ */
  function dongRail() {
    $('#category-rail').classList.remove('is-open');
    $('#rail-overlay').classList.remove('is-open');
  }

  function dongBoLocDanhMuc() {
    $$('[data-cat-filter]', $('#rail-expense-filters')).forEach(function (x) {
      x.classList.toggle('is-active', x.dataset.catFilter === state.cat);
    });
    $('#category-select').value = state.cat;
  }

  function ganSuKien() {
    $('#hom-nay').textContent = ngayHien(homNayISO());

    $('#btn-open-expense').addEventListener('click', function () { moDrawer('expense'); });
    $('#btn-open-topup').addEventListener('click', function () { moDrawer('topup'); });
    $('#btn-open-invest-transfer').addEventListener('click', function () { moDrawer('transfer'); });

    $$('[data-drawer-close]').forEach(function (el) {
      el.addEventListener('click', dongDrawer);
    });
    $('#expense-form').addEventListener('submit', luuForm);
    $('#budget-form').addEventListener('submit', luuNganSach);
    if (window.SoDinhDang) {
      window.SoDinhDang.ganTatCa($('#expense-form'));
      window.SoDinhDang.ganTatCa($('#budget-form'));
    }

    $('#ef-category').addEventListener('change', function () {
      var cat = this.value;
      if (NHOM_MAC_DINH[cat]) $('#ef-group').value = NHOM_MAC_DINH[cat];
    });

    // Rail lọc
    $('#rail-expense-filters').addEventListener('click', function (e) {
      var nut = e.target.closest('[data-cat-filter]');
      if (!nut) return;
      state.cat = nut.dataset.catFilter;
      dongBoLocDanhMuc();
      dongRail();
      renderTable();
    });

    // Tháng
    $('#month-select').addEventListener('change', function (e) {
      state.month = e.target.value;
      renderAll();
    });

    // Danh mục (đồng bộ rail)
    $('#category-select').addEventListener('change', function (e) {
      state.cat = e.target.value;
      dongBoLocDanhMuc();
      renderTable();
    });

    // Sắp xếp
    $('#sort-select').addEventListener('change', function (e) {
      state.sort = e.target.value;
      renderTable();
    });

    // Tìm kiếm
    var henTimer = null;
    $('#search-input').addEventListener('input', function (e) {
      clearTimeout(henTimer);
      var v = e.target.value;
      henTimer = setTimeout(function () { state.search = v; renderTable(); }, 120);
    });

    // Khoảng ngày
    var tu = $('#exp-ledger-date-from');
    var den = $('#exp-ledger-date-to');
    if (typeof flatpickr === 'function') {
      flatpickr(tu, { dateFormat: 'Y/m/d', allowInput: true, disableMobile: true });
      flatpickr(den, { dateFormat: 'Y/m/d', allowInput: true, disableMobile: true });
    }
    tu.addEventListener('change', function () { state.from = tu.value; renderTable(); });
    den.addEventListener('change', function () { state.to = den.value; renderTable(); });
    $('#exp-ledger-date-clear').addEventListener('click', function () {
      tu.value = ''; den.value = ''; state.from = ''; state.to = '';
      renderTable();
    });

    // Bảng
    $('#expense-tbody').addEventListener('click', function (e) {
      var sua = e.target.closest('[data-sua]');
      if (sua) {
        var r = state.records.filter(function (x) { return x.id === sua.dataset.sua; })[0];
        if (r) moDrawer('edit', r);
        return;
      }
      var xoa = e.target.closest('[data-xoa]');
      if (xoa) xacNhanXoa(xoa.dataset.xoa);
    });

    $('#confirm-delete-btn').addEventListener('click', thucHienXoa);
    $('#cancel-delete-btn').addEventListener('click', dongXoa);
    $('#delete-modal').addEventListener('click', function (e) {
      if (e.target.id === 'delete-modal') dongXoa();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!$('#delete-modal').hidden) dongXoa();
      else if (!$('#expense-drawer').hidden) dongDrawer();
    });

    // Rail mobile
    $('#mobile-rail-toggle').addEventListener('click', function () {
      $('#category-rail').classList.add('is-open');
      $('#rail-overlay').classList.add('is-open');
    });
    $('#rail-close').addEventListener('click', dongRail);
    $('#rail-overlay').addEventListener('click', dongRail);

    $$('[data-chua-xay]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        toast('Màn hình <b>' + esc(a.dataset.chuaXay) + '</b> chưa được xây dựng.', 'canh-bao');
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    ganSuKien();
    nap();
  });
})();
