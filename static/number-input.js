/* ==========================================================================
   File: static/number-input.js
   Định dạng ô nhập kiểu số dùng chung cho toàn bộ giao diện.
   - Ô có data-so="1" sẽ tự chèn dấu chấm phân cách nghìn khi người dùng nhập.
   - data-thap-phan="0"  : chỉ nhận số nguyên (mặc định).
   - data-thap-phan="2"  : cho phép tối đa 2 chữ số sau dấu phẩy.
   - data-thap-phan="any": cho phép phần thập phân tuỳ ý.
   ========================================================================== */
(function () {
  'use strict';

  function laThapPhan(soLe) {
    return soLe === 'any' || (soLe !== undefined && soLe !== '' && Number(soLe) > 0);
  }

  /* Chuẩn hoá chuỗi người dùng nhập thành chuỗi số đã phân cách nghìn. */
  function chuanHoaChuoi(raw, soLe) {
    var thapPhan = laThapPhan(soLe);
    var s = String(raw === null || raw === undefined ? '' : raw).replace(/[^\d.,]/g, '');
    if (!s) return '';

    var nguyen = s;
    var le = '';
    var coLe = false;

    if (thapPhan) {
      var vtComma = s.lastIndexOf(',');
      var vtDot = s.lastIndexOf('.');
      var vt = -1;
      var dau = '';

      if (vtComma > vtDot) { vt = vtComma; dau = ','; }
      else if (vtDot >= 0) { vt = vtDot; dau = '.'; }

      if (vt >= 0) {
        var sau = s.slice(vt + 1).replace(/[.,]/g, '');
        // Dấu phẩy luôn là dấu thập phân. Dấu chấm chỉ là thập phân khi
        // phía sau có tối đa 2 chữ số (tránh nhầm với phân cách nghìn).
        if (dau === ',' || sau.length <= 2) {
          nguyen = s.slice(0, vt);
          le = sau;
          coLe = true;
        }
      }
    }

    nguyen = nguyen.replace(/[.,]/g, '').replace(/^0+(?=\d)/, '');
    var soNguyen = nguyen ? parseInt(nguyen, 10) : 0;
    var fmt = new Intl.NumberFormat('vi-VN').format(soNguyen);

    if (!thapPhan) return fmt;
    if (!coLe) return fmt;
    if (soLe !== 'any') le = le.slice(0, Number(soLe) || 0);
    return fmt + ',' + le;
  }

  /* Định dạng một giá trị số để hiển thị trong ô nhập. */
  function dinhDang(n, soLe) {
    if (n === '' || n === null || n === undefined) return '';
    var num = Number(n);
    if (!isFinite(num)) return '';
    var thapPhan = laThapPhan(soLe);
    var max = !thapPhan ? 0 : (soLe === 'any' ? 6 : Number(soLe));
    return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: max }).format(num);
  }

  /* Định dạng lại ngay tại ô đang nhập, giữ vị trí con trỏ tương đối. */
  function dinhDangO(input) {
    var soLe = input.dataset.thapPhan;
    var thapPhan = laThapPhan(soLe);
    var reTim = thapPhan ? /[\d,]/g : /\d/g;
    var reKyTu = thapPhan ? /[\d,]/ : /\d/;

    var rawCu = String(input.value);
    var pos = input.selectionStart;
    var coViTri = pos !== null && pos !== undefined;
    var truoc = coViTri ? rawCu.slice(0, pos) : rawCu;
    var demDich = (truoc.match(reTim) || []).length;

    var moi = chuanHoaChuoi(rawCu, soLe);
    input.value = moi;

    if (!coViTri) return;
    var dem = 0;
    var i = 0;
    for (; i < moi.length; i++) {
      if (reKyTu.test(moi[i])) {
        if (dem >= demDich) break;
        dem++;
      }
    }
    // Người dùng vừa gõ dấu thập phân (chấm hoặc phẩy): đặt con trỏ ra sau dấu phẩy.
    if (thapPhan && pos > 0 && /[.,]/.test(rawCu.charAt(pos - 1))) {
      if (moi.charAt(i) === ',') i++;
    }
    try { input.setSelectionRange(i, i); } catch (e) { /* bỏ qua */ }
  }

  function gan(input) {
    if (!input || input.dataset.soDaGan) return;
    input.dataset.soDaGan = '1';

    var soLe = input.dataset.thapPhan;
    var thapPhan = laThapPhan(soLe);
    if (!input.getAttribute('inputmode')) {
      input.setAttribute('inputmode', thapPhan ? 'decimal' : 'numeric');
    }

    input.addEventListener('input', function () { dinhDangO(input); });
    input.addEventListener('blur', function () {
      var v = input.value;
      if (thapPhan && /,$/.test(v)) input.value = v.slice(0, -1);
    });
  }

  function ganTatCa(root) {
    var phamVi = root || document;
    Array.prototype.slice.call(phamVi.querySelectorAll('[data-so]')).forEach(gan);
  }

  window.SoDinhDang = {
    dinhDang: dinhDang,
    dinhDangO: dinhDangO,
    gan: gan,
    ganTatCa: ganTatCa,
    chuanHoa: chuanHoaChuoi
  };
})();
