/* ==========================================================================
   File: static/cashflow.js
   Quản Lý Dòng Tiền & Tiền Mặt (docs/4.quanlydongtien_tienmat.md)
   Dữ liệu: /api/data (investment_transactions + cash_flow_transactions)
   ========================================================================== */
(function () {
  'use strict';

  var GOC = (window.CASH_GOC || '/sodautu/dong-tien').replace(/\/+$/, '');
  var SO_DAU_TU = window.CASH_SO_DAU_TU || '/sodautu';
  var API = { data: GOC + '/api/data', records: GOC + '/api/records' };

  var NHAN_LOAI = { inflow: 'Tiền vào', reinvest: 'Tái đầu tư', withdraw: 'Rút ra' };
  var MAU_LOAI = { inflow: '#137333', reinvest: '#1b4965', withdraw: '#9a5b00' };
  var MAU_NGUON = {
    'Cổ phiếu': '#1b4965',
    'Tiết kiệm': '#006a60',
    'Chứng chỉ quỹ': '#4b3f8f',
    'Tự động sinh lời': '#b26a00',
    'Tiền mặt': '#5c6670'
  };
  var NGUON_GOI_Y = ['TK Chứng khoán VPS', 'Ví tiền mặt', 'Tài khoản ngân hàng'];

  var state = {
    events: [],
    summary: { inflow: 0, reinvest: 0, withdraw: 0, balance: 0, invested: 0, ratio: 0 },
    meta: { hanh_dong: ['Nạp tiền', 'Tái đầu tư', 'Rút tiền'] },
    flow: 'all',
    search: '',
    sort: 'date-desc',
    from: '',
    to: '',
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

  function gonTrieu(n) {
    var v = so(n);
    if (Math.abs(v) >= 1e9) return (v / 1e9).toFixed(1).replace('.', ',') + ' tỷ';
    if (Math.abs(v) >= 1e6) return Math.round(v / 1e6) + 'tr';
    return soGon(v);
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

  /* ------------------------------ Lọc bảng ------------------------------ */
  function dongTheoBoLoc() {
    var tu = ngayISO(state.from);
    var den = ngayISO(state.to);
    var ds = state.events.slice();

    if (state.flow !== 'all') {
      ds = ds.filter(function (r) { return r.flow_type === state.flow; });
    }

    if (tu || den) {
      ds = ds.filter(function (r) {
        var d = String(r.tx_date || '').slice(0, 10);
        if (tu && d < tu) return false;
        if (den && d > den) return false;
        return true;
      });
    }

    var q = state.search.trim().toLowerCase();
    if (q) {
      ds = ds.filter(function (r) {
        var kho = [r.source, r.category, r.action, r.flow_label, r.note, ngayHien(r.tx_date)].join(' ').toLowerCase();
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
  function renderRail() {
    var count = { all: state.events.length, inflow: 0, reinvest: 0, withdraw: 0 };
    state.events.forEach(function (r) { count[r.flow_type] = (count[r.flow_type] || 0) + 1; });

    $$('#rail-flow-filters [data-count]').forEach(function (el) {
      el.textContent = count[el.dataset.count] || 0;
    });
    $('#rail-flow-count').textContent = count.all;

    var s = state.summary;
    var ratio = Math.max(0, Math.min(100, so(s.ratio)));
    $('#rail-cash-ratio').textContent = ratio.toFixed(1).replace('.', ',') + '%';
    $('#rail-cash-bar').style.width = ratio.toFixed(2) + '%';
    $('#rail-invested-bar').style.width = (100 - ratio).toFixed(2) + '%';
    $('#rail-cash-amount').textContent = tien(s.balance);
    $('#rail-invested-amount').textContent = tien(s.invested);
  }

  function renderKPI() {
    var s = state.summary;
    var dem = { inflow: 0, reinvest: 0, withdraw: 0 };
    state.events.forEach(function (r) { dem[r.flow_type] = (dem[r.flow_type] || 0) + 1; });

    $('#kpi-cash-balance').textContent = tien(s.balance);
    $('#kpi-balance-meta').textContent = 'Vào ' + gonTrieu(s.inflow) + ' − ra ' + gonTrieu(s.reinvest + s.withdraw);

    $('#kpi-cash-inflow').textContent = tien(s.inflow);
    $('#kpi-inflow-meta').textContent = dem.inflow + ' khoản tiền vào';

    $('#kpi-cash-reinvested').textContent = tien(s.reinvest);
    $('#kpi-reinvest-meta').textContent = dem.reinvest + ' khoản tái đầu tư';

    $('#kpi-cash-withdrawn').textContent = tien(s.withdraw);
    $('#kpi-withdraw-meta').textContent = dem.withdraw + ' khoản rút ra';
  }

  function veBreakdown(hop, ds) {
    if (!ds.length) {
      hop.innerHTML = '<div class="breakdown__empty">Chưa có dữ liệu.</div>';
      return;
    }
    var tong = ds.reduce(function (s, x) { return s + so(x.tien); }, 0) || 1;
    hop.innerHTML = ds.map(function (x) {
      var pct = (so(x.tien) / tong) * 100;
      var rong = x.tien > 0 ? Math.max(1, pct) : 0;
      return '<div class="breakdown__row">' +
        '<span class="breakdown__label"><i style="background:' + x.mau + '"></i><span>' + esc(x.ten) + '</span></span>' +
        '<span class="breakdown__val">' + soGon(x.tien) + ' ₫<small>' + pct.toFixed(1).replace('.', ',') + '%</small></span>' +
        '<span class="breakdown__track"><span class="breakdown__bar' + (rong ? '' : ' is-zero') + '" style="width:' + rong.toFixed(2) + '%;background:' + x.mau + '"></span></span>' +
        '</div>';
    }).join('');
  }

  function renderBreakdowns() {
    var s = state.summary;
    var tongDong = s.inflow + s.reinvest + s.withdraw;

    $('#flow-breakdown-hint').textContent = state.events.length + ' sự kiện · ' + gonTrieu(tongDong) + ' ₫ luân chuyển';
    veBreakdown($('#flow-breakdown-list'), [
      { ten: 'Tiền vào quỹ', tien: s.inflow, mau: MAU_LOAI.inflow },
      { ten: 'Tái đầu tư', tien: s.reinvest, mau: MAU_LOAI.reinvest },
      { ten: 'Rút ra ngoài', tien: s.withdraw, mau: MAU_LOAI.withdraw }
    ]);

    var vao = state.events.filter(function (r) { return r.flow_type === 'inflow'; });
    var nhom = {};
    vao.forEach(function (r) {
      var k = r.category || 'Khác';
      nhom[k] = (nhom[k] || 0) + so(r.amount);
    });
    var theoNguon = Object.keys(nhom).map(function (k) {
      return { ten: k, tien: nhom[k], mau: MAU_NGUON[k] || '#72787e' };
    }).sort(function (a, b) { return b.tien - a.tien; });

    var soNguon = theoNguon.filter(function (x) { return x.tien > 0; }).length;
    $('#source-summary-hint').textContent = soNguon + ' nguồn · ' + vao.length + ' khoản';
    veBreakdown($('#source-summary-list'), theoNguon);
  }

  function dauTien(r) {
    var a = so(r.amount);
    if (r.flow_type === 'inflow') return { lop: 'amount-cell--in', chu: '+' + soGon(a) + ' ₫' };
    if (r.flow_type === 'reinvest') return { lop: 'amount-cell--reinvest', chu: '−' + soGon(a) + ' ₫' };
    return { lop: 'amount-cell--withdraw', chu: '−' + soGon(a) + ' ₫' };
  }

  function dongHTML(r) {
    var tienHien = dauTien(r);
    var html = '<tr data-id="' + esc(r.id) + '">';

    html += '<td class="cell-date">' + esc(ngayHien(r.tx_date)) + '</td>';
    html += '<td><span class="flow-badge" data-flow="' + esc(r.flow_type) + '"><i></i>' + esc(NHAN_LOAI[r.flow_type] || r.flow_type) + '</span></td>';

    html += '<td class="cell-source"><b>' + esc(r.source || '—') + '</b>' +
      '<div class="ghi-chu">' + esc(r.category) + '</div></td>';

    html += '<td><span class="action-tag">' + esc(r.flow_label) + '</span>' +
      (r.origin === 'expense'
        ? '<div class="action-sub">Từ Quản lý chi tiêu</div>'
        : (r.sync_to_expense ? '<div class="action-sub">Đã đồng bộ chi tiêu</div>' : '')) +
      '</td>';
    html += '<td class="ta-r amount-cell ' + tienHien.lop + '">' + tienHien.chu + '</td>';
    html += '<td class="cell-note">' + esc(r.note || '—') + '</td>';

    if (r.origin === 'investment') {
      html += '<td class="ta-c"><a class="row-link" href="' + SO_DAU_TU + '" title="Mở Sổ giao dịch">' +
        '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-link"></use></svg>Từ Sổ GD</a></td>';
    } else {
      html += '<td class="ta-c"><div class="actions">' +
        '<button class="icon-btn icon-btn--sm" type="button" data-xoa="' + esc(r.id) + '" title="Xóa dòng tiền">🗑</button>' +
        '</div></td>';
    }

    html += '</tr>';
    return html;
  }

  function renderTable() {
    var ds = dongTheoBoLoc();
    var tbody = $('#cash-tbody');

    tbody.innerHTML = ds.length
      ? ds.map(dongHTML).join('')
      : '<tr><td colspan="7" class="empty"><b>Chưa có dòng tiền nào</b>Ghi nhận khoản nạp, tái đầu tư hoặc rút tiền ở phía trên.</td></tr>';

    var vao = 0, ra = 0;
    ds.forEach(function (r) {
      if (r.flow_type === 'inflow') vao += so(r.amount);
      else ra += so(r.amount);
    });

    var netEl = $('#tfoot-net');
    netEl.textContent = tien(vao - ra);
    netEl.className = 'ta-r mono ' + (vao - ra > 0 ? 'amount-cell--in' : (vao - ra < 0 ? 'amount-cell--withdraw' : ''));
    $('#tfoot-detail').textContent = 'Vào +' + soGon(vao) + ' ₫ · Ra −' + soGon(ra) + ' ₫';
    $('#cash-count').textContent = ds.length + ' / ' + state.events.length + ' dòng tiền';

    var coDongBo = state.events.filter(function (r) { return r.sync_to_expense; }).length;
    $('#cash-sync-note').textContent = 'Tiền mặt trích từ Sổ đầu tư · ' + coDongBo + ' khoản rút đã đồng bộ chi tiêu' +
      (state.from || state.to ? ' · đang lọc theo khoảng ngày' : '');
  }

  function renderAll() {
    renderRail();
    renderKPI();
    renderBreakdowns();
    renderTable();
  }

  /* ------------------------------ Nạp dữ liệu ------------------------------ */
  function dienGoiYNguon() {
    var tap = {};
    NGUON_GOI_Y.forEach(function (n) { tap[n] = 1; });
    state.events.forEach(function (r) { if (r.source) tap[r.source] = 1; });
    $('#source-options').innerHTML = Object.keys(tap).map(function (n) {
      return '<option value="' + esc(n) + '"></option>';
    }).join('');
  }

  function nap() {
    return goiAPI(API.data).then(function (kq) {
      if (!kq.ok) throw new Error(kq.error || 'Không đọc được dữ liệu.');
      state.events = kq.events || [];
      state.summary = kq.summary || state.summary;
      state.meta = kq.meta || state.meta;
      dienGoiYNguon();
      renderAll();
    }).catch(function (e) {
      toast('<b>Không tải được dữ liệu.</b><br>' + esc(e.message), 'loi');
    });
  }

  /* -------------------------------- Biểu mẫu -------------------------------- */
  function dongBoCheDo() {
    var rut = $('#cf-action').value === 'Rút tiền';
    $('#cf-sync-wrap').hidden = !rut;
  }

  function datNhanh(action) {
    $('#cf-action').value = action;
    dongBoCheDo();
    $('#cf-amount').focus();
    $('#cf-amount').select();
  }

  function guiForm(e) {
    e.preventDefault();
    var action = $('#cf-action').value;
    var du = {
      tx_date: ngayISO($('#cf-date').value) || homNayISO(),
      action: action,
      source: $('#cf-source').value.trim(),
      amount: so($('#cf-amount').value),
      note: $('#cf-note').value.trim(),
      sync_to_expense: action === 'Rút tiền' && $('#cf-sync-expense').checked
    };

    if (!du.source) return hienLoi('Chưa nhập nguồn / tài khoản tiền mặt.');
    if (du.amount < 1000) return hienLoi('Số tiền tối thiểu là 1.000 ₫.');

    $('#cf-save').disabled = true;
    $('#cf-hint').textContent = 'Đang lưu…';
    $('#cf-hint').className = 'form-hint cash-form__hint';

    goiAPI(API.records, { method: 'POST', body: JSON.stringify(du) }).then(function (kq) {
      if (!kq.ok) return hienLoi(kq.error || 'Không lưu được.');
      toast('Đã ghi nhận <b>' + esc(du.action.toLowerCase()) + '</b> ' + tien(du.amount) + '.', 'ok');
      $('#cf-amount').value = '';
      $('#cf-note').value = '';
      $('#cf-hint').textContent = '';
      nap();
    }).catch(function (err) {
      hienLoi(err.message);
    }).then(function () { $('#cf-save').disabled = false; });
  }

  function hienLoi(chu) {
    $('#cf-hint').textContent = chu;
    $('#cf-hint').className = 'form-hint cash-form__hint form-hint--loi';
  }

  /* ------------------------------ Xóa dòng tiền ------------------------------ */
  function xacNhanXoa(id) {
    var r = state.events.filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    state.xoaId = id;
    var phu = '';
    if (r.origin === 'expense') {
      phu = '<br><span class="muted">Khoản Chuyển đầu tư bên Quản lý chi tiêu vẫn được giữ; bản ghi tiền mặt này sẽ không tự tạo lại.</span>';
    } else if (r.sync_to_expense) {
      phu = '<br><span class="muted">Khoản Nạp tiền tương ứng bên Quản lý chi tiêu cũng sẽ bị gỡ.</span>';
    }
    $('#delete-text').innerHTML = 'Sẽ xóa <b>' + esc(r.flow_label) + '</b> ' + esc(r.action) +
      ' ngày ' + esc(ngayHien(r.tx_date)) + ', số tiền <b>' + tien(r.amount) + '</b>.' + phu;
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
      toast('Đã xóa dòng tiền.', 'ok');
      nap();
    });
  }

  /* ------------------------------ Gắn sự kiện ------------------------------ */
  function dongRail() {
    $('#category-rail').classList.remove('is-open');
    $('#rail-overlay').classList.remove('is-open');
  }

  function dongBoLocLoai() {
    $$('[data-flow-filter]', $('#rail-flow-filters')).forEach(function (x) {
      x.classList.toggle('is-active', x.dataset.flowFilter === state.flow);
    });
    $('#flow-select').value = state.flow;
  }

  function ganSuKien() {
    $('#hom-nay').textContent = ngayHien(homNayISO());

    $('#cf-action').addEventListener('change', dongBoCheDo);
    $('#cash-form').addEventListener('submit', guiForm);
    if (window.SoDinhDang) window.SoDinhDang.ganTatCa($('#cash-form'));
    $$('[data-quick]').forEach(function (b) {
      b.addEventListener('click', function () { datNhanh(b.dataset.quick); });
    });

    var ngay = $('#cf-date');
    if (typeof flatpickr === 'function') {
      flatpickr(ngay, { dateFormat: 'Y/m/d', defaultDate: homNayISO(), allowInput: true, disableMobile: true });
    } else {
      ngay.value = ngayHien(homNayISO());
    }

    $('#rail-flow-filters').addEventListener('click', function (e) {
      var nut = e.target.closest('[data-flow-filter]');
      if (!nut) return;
      state.flow = nut.dataset.flowFilter;
      dongBoLocLoai();
      dongRail();
      renderTable();
    });

    $('#flow-select').addEventListener('change', function (e) {
      state.flow = e.target.value;
      dongBoLocLoai();
      renderTable();
    });

    $('#sort-select').addEventListener('change', function (e) {
      state.sort = e.target.value;
      renderTable();
    });

    var henTimer = null;
    $('#search-input').addEventListener('input', function (e) {
      clearTimeout(henTimer);
      var v = e.target.value;
      henTimer = setTimeout(function () { state.search = v; renderTable(); }, 120);
    });

    var tu = $('#cf-date-from');
    var den = $('#cf-date-to');
    if (typeof flatpickr === 'function') {
      flatpickr(tu, { dateFormat: 'Y/m/d', allowInput: true, disableMobile: true });
      flatpickr(den, { dateFormat: 'Y/m/d', allowInput: true, disableMobile: true });
    }
    tu.addEventListener('change', function () { state.from = tu.value; renderTable(); });
    den.addEventListener('change', function () { state.to = den.value; renderTable(); });
    $('#cf-date-clear').addEventListener('click', function () {
      tu.value = ''; den.value = ''; state.from = ''; state.to = '';
      renderTable();
    });

    $('#cash-tbody').addEventListener('click', function (e) {
      var xoa = e.target.closest('[data-xoa]');
      if (xoa) xacNhanXoa(xoa.dataset.xoa);
    });

    $('#confirm-delete-btn').addEventListener('click', thucHienXoa);
    $('#cancel-delete-btn').addEventListener('click', dongXoa);
    $('#delete-modal').addEventListener('click', function (e) {
      if (e.target.id === 'delete-modal') dongXoa();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#delete-modal').hidden) dongXoa();
    });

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
    dongBoCheDo();
    nap();
  });
})();
