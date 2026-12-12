/* ==========================================================================
   File: static/pnl-report.js
   Báo Cáo Lời Lỗ Cổ Phiếu (docs/2.baocaoloilocophieu.md)
   Dữ liệu: /sodautu/api/data (investment_transactions + stock_market_prices)
   ========================================================================== */
(function () {
  'use strict';

  var GOC = (window.PNL_GOC || '/sodautu').replace(/\/+$/, '');
  var API = {
    data: GOC + '/api/data',
    refresh: GOC + '/api/prices/refresh',
    prices: GOC + '/api/prices'
  };

  var state = {
    records: [],
    prices: {},
    meta: null,
    all: [],
    status: '',
    search: '',
    sort: 'pnl-desc',
    from: '',
    to: '',
    expanded: {}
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
      /* "5.5" => giữ nguyên dấu chấm thập phân */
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

  function dauTien(n) {
    return (n > 0 ? '+' : n < 0 ? '−' : '') + soGon(Math.abs(n));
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

  function maCua(r) {
    return String(r.asset || '').trim().toUpperCase();
  }

  /* --------------------------- Gom nhóm theo mã --------------------------- */
  function tinhMa(ma, list) {
    var buyQty = 0, sellQty = 0, buyCost = 0, fees = 0;
    var realized = 0, target = 0;
    var buyVal = 0, sellVal = 0, sellRef = 0;
    var lastTarget = 0, lastTargetDate = '';
    var txMua = 0, txBan = 0;

    list.forEach(function (r) {
      var qty = so(r.quantity), price = so(r.unit_price), phi = so(r.fee_amount), ref = so(r.ref_price);
      fees += phi;

      if (r.action === 'Mua') {
        txMua++;
        buyQty += qty;
        buyVal += qty * price;
        buyCost += so(r.total_amount);
        if (ref > 0 && String(r.tx_date || '') >= lastTargetDate) {
          lastTarget = ref;
          lastTargetDate = String(r.tx_date || '');
        }
      } else if (r.action === 'Bán') {
        txBan++;
        sellQty += qty;
        sellVal += qty * price;
        if (ref > 0) {
          realized += (price - ref) * qty - phi;
          if (!sellRef) sellRef = ref;
        }
      } else if (r.action === 'Nhận lãi' || r.action === 'Cổ tức') {
        // Cổ tức bằng cổ phiếu: quantity > 0, không có tiền -> tăng số lượng nắm giữ.
        if (r.action === 'Cổ tức' && qty > 0 && so(r.total_amount) === 0) {
          buyQty += qty;
        } else {
          realized += so(r.total_amount);
        }
      }
    });

    /* Kỳ vọng của các lệnh mua có giá bán mục tiêu */
    list.forEach(function (r) {
      if (r.action === 'Mua' && so(r.ref_price) > 0) {
        target += (so(r.ref_price) - so(r.unit_price)) * so(r.quantity) - so(r.fee_amount);
      }
    });

    var closed = sellQty > 0 && buyQty <= sellQty;
    var avgBuyPrice = buyQty > 0 ? Math.round(buyVal / buyQty) : sellRef;
    var refOrSellPrice = closed
      ? (sellQty > 0 ? Math.round(sellVal / sellQty) : sellRef)
      : lastTarget;

    var netPnl = closed ? realized : realized + target;
    var holdingQty = Math.max(0, buyQty - sellQty);

    return {
      ticker: ma,
      list: list,
      txCount: txMua + txBan,
      txMua: txMua,
      txBan: txBan,
      buyQty: buyQty,
      sellQty: sellQty,
      holdingQty: holdingQty,
      buyCost: buyCost,
      fees: fees,
      realized: realized,
      target: target,
      avgBuyPrice: avgBuyPrice,
      refOrSellPrice: refOrSellPrice,
      netPnl: netPnl,
      status: closed ? 'closed' : 'open',
      roiPct: buyCost > 0 ? (netPnl / buyCost) * 100 : 0
    };
  }

  function gop() {
    var tu = ngayISO(state.from);
    var den = ngayISO(state.to);
    var map = {};

    state.records.forEach(function (r) {
      if (r.category !== 'Cổ phiếu') return;
      var d = String(r.tx_date || '').slice(0, 10);
      if (tu && d < tu) return;
      if (den && d > den) return;
      var ma = maCua(r);
      if (!ma) return;
      if (!map[ma]) map[ma] = [];
      map[ma].push(r);
    });

    return Object.keys(map).map(function (ma) { return tinhMa(ma, map[ma]); });
  }

  function curPrice(p) {
    var q = state.prices[p.ticker];
    var gia = q ? so(q.current_price) : 0;
    return gia > 0 ? gia : null;
  }

  function sapXep(ds) {
    var s = state.sort;
    ds.sort(function (a, b) {
      if (s === 'pnl-asc') return a.netPnl - b.netPnl;
      if (s === 'cost-desc') return b.buyCost - a.buyCost;
      if (s === 'ticker-asc') return a.ticker.localeCompare(b.ticker);
      return b.netPnl - a.netPnl;
    });
    return ds;
  }

  function locThem(ds) {
    var q = state.search.trim().toLowerCase();
    if (!q) return ds;
    return ds.filter(function (p) { return p.ticker.toLowerCase().indexOf(q) !== -1; });
  }

  /* ------------------------------- Render ------------------------------- */
  function renderRail(all) {
    var open = all.filter(function (p) { return p.status === 'open'; }).length;
    var closed = all.length - open;
    var thang = all.filter(function (p) { return p.netPnl > 0; }).length;
    var pctThang = all.length ? Math.round((thang / all.length) * 100) : 0;

    $$('#status-filter [data-count]').forEach(function (el) {
      el.textContent = el.dataset.count === 'all' ? all.length
        : el.dataset.count === 'open' ? open : closed;
    });

    $('#rail-win-rate').textContent = pctThang + '%';
    $('#rail-win-bar').style.width = pctThang + '%';
    $('#rail-loss-bar').style.width = (100 - pctThang) + '%';
  }

  function renderKPI(ds) {
    var buy = 0, realized = 0, target = 0, fees = 0, thang = 0, mo = 0, dong = 0;

    ds.forEach(function (p) {
      buy += p.buyCost;
      realized += p.realized;
      fees += p.fees;
      if (p.status === 'open') { target += p.target; mo++; } else { dong++; }
      if (p.netPnl > 0) thang++;
    });

    $('#kpi-buy-cost').textContent = tien(buy);
    $('#kpi-buy-cost-meta').textContent = ds.length ? ds.length + ' mã · ' + mo + ' đang giữ' : 'Chưa có lệnh mua';

    var realEl = $('#kpi-realized');
    realEl.textContent = tien(realized);
    realEl.className = 'kpi__value ' + (realized > 0 ? 'kpi__value--pos' : realized < 0 ? 'neg' : '');
    $('#kpi-realized-meta').textContent = dong ? dong + ' mã đã chốt' : 'Cổ tức & lệnh bán';

    var targetEl = $('#kpi-target');
    targetEl.textContent = tien(target);
    targetEl.className = 'kpi__value ' + (target > 0 ? 'kpi__value--pos' : target < 0 ? 'neg' : '');
    $('#kpi-target-meta').textContent = mo ? 'Trên ' + mo + ' mã đang nắm giữ' : 'Chưa có giá bán mục tiêu';

    $('#kpi-fees').textContent = tien(fees);
    $('#kpi-fees-meta').textContent = ds.length ? 'Trung bình ' + tien(fees / ds.length) + '/mã' : 'Chưa có giao dịch';
  }

  function renderChart(ds) {
    var hop = $('#pnl-bar-chart');
    if (!ds.length) {
      hop.innerHTML = '<div class="chart__empty">Chưa có dữ liệu cổ phiếu trong khoảng đã chọn.</div>';
      return;
    }

    var sapXepDS = ds.slice().sort(function (a, b) { return b.netPnl - a.netPnl; });
    var maxAbs = sapXepDS.reduce(function (m, p) { return Math.max(m, Math.abs(p.netPnl)); }, 0) || 1;

    hop.innerHTML = sapXepDS.map(function (p) {
      var w = p.netPnl === 0 ? 0 : Math.max(2, Math.round((Math.abs(p.netPnl) / maxAbs) * 100));
      var loai = p.netPnl > 0 ? 'pos' : p.netPnl < 0 ? 'neg' : 'zero';
      return '<div class="chart__row">' +
        '<span class="chart__ticker" title="' + esc(p.ticker) + '">' + esc(p.ticker) + '</span>' +
        '<span class="chart__track"><span class="chart__bar chart__bar--' + loai + '" style="width:' + w + '%"></span></span>' +
        '<span class="chart__val ' + (loai === 'zero' ? 'muted' : loai) + '">' + dauTien(p.netPnl) + ' ₫</span>' +
        '</div>';
    }).join('');

    $('#chart-hint').textContent = ds.length + ' mã · sắp xếp giảm dần theo lời / lỗ ròng';
  }

  function renderHighlights(ds) {
    if (!ds.length) {
      $('#highlight-best-ticker').textContent = '—';
      $('#highlight-best-val').textContent = '—';
      $('#highlight-worst-ticker').textContent = '—';
      $('#highlight-worst-val').textContent = '—';
      $('#highlight-tx-count').textContent = '0';
      $('#highlight-win-pct').textContent = '0%';
      return;
    }

    var best = ds.reduce(function (a, b) { return b.netPnl > a.netPnl ? b : a; });
    var worst = ds.reduce(function (a, b) { return b.netPnl < a.netPnl ? b : a; });

    $('#highlight-best-ticker').textContent = best.ticker;
    $('#highlight-best-val').textContent = dauTien(best.netPnl) + ' ₫';
    $('#highlight-worst-ticker').textContent = worst.ticker;
    $('#highlight-worst-val').textContent = dauTien(worst.netPnl) + ' ₫';

    var txMua = 0, txBan = 0, thang = 0;
    ds.forEach(function (p) {
      txMua += p.txMua;
      txBan += p.txBan;
      if (p.netPnl > 0) thang++;
    });

    $('#highlight-tx-count').textContent = (txMua + txBan) + ' (' + txMua + ' mua · ' + txBan + ' bán)';
    $('#highlight-win-pct').textContent = Math.round((thang / ds.length) * 100) + '%';
  }

  function dongHTML(p) {
    var cur = curPrice(p);
    var giaHien = cur !== null ? cur : p.avgBuyPrice;
    var q = state.prices[p.ticker];
    var nhanGia = cur !== null
      ? (q && q.price_source ? q.price_source : 'Thị trường') + (q && q.updated_at ? ' · ' + ngayHien(q.updated_at) : '')
      : 'Giá vốn (chưa có giá)';

    var qtySpread = p.status === 'open' ? p.holdingQty : p.sellQty;
    var chenh = (giaHien - p.avgBuyPrice) * qtySpread;
    var moiCp = giaHien - p.avgBuyPrice;
    var pct = p.avgBuyPrice > 0 ? (moiCp / p.avgBuyPrice) * 100 : 0;

    var moRong = !!state.expanded[p.ticker];
    var lai = p.netPnl;

    var html = '<tr class="ticker-row' + (moRong ? ' is-open' : '') + '" data-ticker-row data-ticker="' + esc(p.ticker) + '">';

    html += '<td><div class="cell-ticker">' +
      '<button class="ticker-toggle' + (moRong ? ' is-open' : '') + '" type="button" data-toggle-ticker="' + esc(p.ticker) + '" ' +
      'aria-expanded="' + (moRong ? 'true' : 'false') + '" aria-label="' + (moRong ? 'Thu gọn' : 'Mở rộng') + ' chi tiết ' + esc(p.ticker) + '">' +
      '<svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"></polyline></svg></button>' +
      '<span class="cell-ticker__text"><b>' + esc(p.ticker) + '</b>' +
      '<span class="sub">' + p.txCount + ' lệnh</span></span>' +
      '</div></td>';

    html += '<td><span class="status-pill status-pill--' + (p.status === 'open' ? 'open' : 'closed') + '">' +
      '<i></i>' + (p.status === 'open' ? 'Đang giữ' : 'Đã chốt') + '</span></td>';

    html += '<td class="ta-r qty-cell">' + soGon(p.buyQty) + ' / ' + soGon(p.sellQty) +
      '<span class="sub">giữ ' + soGon(p.holdingQty) + '</span></td>';

    html += '<td class="ta-r cell-num">' + (p.avgBuyPrice ? soGon(p.avgBuyPrice) : '—') + '</td>';

    html += '<td class="ta-r cell-num"><span class="price-cell" data-gia="' + esc(p.ticker) + '" title="Bấm để nhập giá thủ công">' +
      (giaHien ? soGon(giaHien) : '—') + '</span><span class="sub">' + esc(nhanGia) + '</span></td>';

    html += '<td class="ta-r cell-num">' + (p.refOrSellPrice ? soGon(p.refOrSellPrice) : '—') +
      '<span class="sub">' + (p.status === 'closed' ? 'Giá bán TB' : 'Giá mục tiêu') + '</span></td>';

    html += '<td class="ta-r cell-num ' + (chenh > 0 ? 'pos' : chenh < 0 ? 'neg' : 'muted') + '">' +
      (qtySpread ? dauTien(chenh) : '—') +
      '<span class="sub">' + (qtySpread
        ? phanTram(pct) + ' · ' + dauTien(moiCp) + '/CP'
        : 'không còn vị thế') + '</span></td>';

    html += '<td class="ta-r cell-num">' + (p.fees ? soGon(p.fees) : '—') + '</td>';

    html += '<td class="ta-r cell-num ' + (lai > 0 ? 'pos' : lai < 0 ? 'neg' : 'muted') + '"><b>' +
      dauTien(lai) + ' ₫</b><span class="sub">' + (p.status === 'open' ? 'gồm kỳ vọng' : 'đã chốt') + '</span></td>';

    html += '<td class="ta-r cell-num ' + (p.roiPct > 0 ? 'pos' : p.roiPct < 0 ? 'neg' : 'muted') + '">' +
      phanTram(p.roiPct) + '</td>';

    html += '</tr>';

    if (moRong) {
      html += '<tr class="detail-row"><td colspan="10">' + chiTietHTML(p) + '</td></tr>';
    }
    return html;
  }

  function chiTietHTML(p) {
    var list = p.list.slice().sort(function (a, b) {
      return String(a.tx_date || '').localeCompare(String(b.tx_date || ''));
    });

    var dong = list.map(function (r) {
      var qty = so(r.quantity);
      var donVi = (r.action === 'Mua' || r.action === 'Bán') ? soGon(qty) + ' CP'
        : (r.action === 'Cổ tức' && qty > 0) ? soGon(qty) + ' CP' : '—';
      var gia = so(r.unit_price) ? soGon(r.unit_price) + ' ₫' : '—';
      var phi = so(r.fee_amount) ? soGon(r.fee_amount) + ' ₫' : '—';
      var thanh = so(r.total_amount) ? soGon(r.total_amount) + ' ₫' : '—';
      return '<li>' +
        '<span class="tx-date">' + esc(ngayHien(r.tx_date)) + '</span>' +
        '<span class="tx-action" data-act="' + esc(r.action) + '">' + esc(r.action) + '</span>' +
        '<span class="tx-detail">' + donVi + ' · giá ' + gia + ' · phí ' + phi + '</span>' +
        '<span class="tx-total">' + thanh + '</span>' +
        '</li>';
    }).join('');

    return '<ul class="tx-list">' + dong + '</ul>';
  }

  function renderTable(ds) {
    var tbody = $('#report-tbody');
    if (!ds.length) {
      tbody.innerHTML = '<tr><td colspan="10" class="empty"><b>Chưa có mã cổ phiếu nào</b>Thử đổi bộ lọc hoặc khoảng ngày.</td></tr>';
      $('#report-total-spread').textContent = '0 ₫';
      $('#report-total-spread').className = 'ta-r mono';
      $('#report-count').textContent = '0 mã';
      return;
    }

    var tongChenh = 0;
    ds.forEach(function (p) {
      var cur = curPrice(p);
      var giaHien = cur !== null ? cur : p.avgBuyPrice;
      var qty = p.status === 'open' ? p.holdingQty : p.sellQty;
      tongChenh += (giaHien - p.avgBuyPrice) * qty;
    });

    tbody.innerHTML = ds.map(dongHTML).join('');

    var el = $('#report-total-spread');
    el.textContent = dauTien(tongChenh) + ' ₫';
    el.className = 'ta-r mono ' + (tongChenh > 0 ? 'pos' : tongChenh < 0 ? 'neg' : '');

    $('#report-count').textContent = ds.length + ' / ' + state.all.length + ' mã';
  }

  function renderNote() {
    var vn = state.meta && state.meta.nguon_gia;
    var goiY = !vn ? '' : vn.san_sang
      ? 'Nguồn giá: ' + vn.nguon + (vn.du_phong ? ' · dự phòng ' + vn.du_phong : '') + ' — bấm vào ô giá để nhập tay.'
      : 'Chưa lấy được giá tự động — bấm vào ô giá để nhập tay.';
    $('#report-price-note').textContent = goiY;
  }

  function renderTatCa() {
    state.all = gop();
    renderRail(state.all);

    var theoTrangThai = state.status
      ? state.all.filter(function (p) { return p.status === state.status; })
      : state.all;

    renderKPI(theoTrangThai);
    renderChart(theoTrangThai);
    renderHighlights(theoTrangThai);
    renderTable(locThem(sapXep(theoTrangThai.slice())));
    renderNote();
  }

  /* ------------------------------ Nạp dữ liệu ------------------------------ */
  function nap() {
    return goiAPI(API.data).then(function (kq) {
      if (!kq.ok) throw new Error(kq.error || 'Không đọc được dữ liệu.');
      state.records = kq.records || [];
      state.prices = kq.prices || {};
      state.meta = kq.meta || {};
      renderTatCa();
    }).catch(function (e) {
      toast('<b>Không tải được dữ liệu.</b><br>' + esc(e.message), 'loi');
    });
  }

  /* -------------------------------- Hành vi -------------------------------- */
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
      nut.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-refresh"></use></svg>Làm mới giá';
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

  function dongRail() {
    $('#category-rail').classList.remove('is-open');
    $('#rail-overlay').classList.remove('is-open');
  }

  function ganSuKien() {
    $('#hom-nay').textContent = ngayHien(homNayISO());

    $('#status-filter').addEventListener('click', function (e) {
      var nut = e.target.closest('[data-status]');
      if (!nut) return;
      state.status = nut.dataset.status;
      $$('[data-status]', $('#status-filter')).forEach(function (x) {
        x.classList.toggle('is-active', x === nut);
      });
      dongRail();
      renderTatCa();
    });

    var henTimer = null;
    $('#report-search').addEventListener('input', function (e) {
      clearTimeout(henTimer);
      var v = e.target.value;
      henTimer = setTimeout(function () { state.search = v; renderTatCa(); }, 120);
    });

    $('#report-sort').addEventListener('change', function (e) {
      state.sort = e.target.value;
      renderTatCa();
    });

    var tu = $('#rep-date-from');
    var den = $('#rep-date-to');
    if (typeof flatpickr === 'function') {
      flatpickr(tu, { dateFormat: 'Y/m/d', allowInput: true, disableMobile: true });
      flatpickr(den, { dateFormat: 'Y/m/d', allowInput: true, disableMobile: true });
    }
    tu.addEventListener('change', function () { state.from = tu.value; renderTatCa(); });
    den.addEventListener('change', function () { state.to = den.value; renderTatCa(); });
    $('#rep-date-clear').addEventListener('click', function () {
      tu.value = ''; den.value = ''; state.from = ''; state.to = '';
      renderTatCa();
    });

    $('#refresh-prices-btn').addEventListener('click', lamMoiGia);

    $('#report-tbody').addEventListener('click', function (e) {
      var nut = e.target.closest('[data-toggle-ticker]');
      if (nut) {
        var ma = nut.dataset.toggleTicker;
        state.expanded[ma] = !state.expanded[ma];
        renderTatCa();
        return;
      }
      var gia = e.target.closest('[data-gia]');
      if (gia) suaGiaTaiCho(gia);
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
    nap();
  });
})();
