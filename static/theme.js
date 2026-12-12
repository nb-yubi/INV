/* ==========================================================================
   File: static/theme.js
   Chọn giữa giao diện sáng hiện tại và giao diện tối; nhớ lựa chọn.
   ========================================================================== */
(function () {
  'use strict';

  var KHOA = 'giao-dien';
  var GOC = document.documentElement;

  function apDung(cheDo) {
    var toi = cheDo === 'toi';
    if (toi) GOC.setAttribute('data-theme', 'dark');
    else GOC.removeAttribute('data-theme');
    try { localStorage.setItem(KHOA, toi ? 'toi' : 'sang'); } catch (e) { /* bỏ qua */ }

    Array.prototype.forEach.call(document.querySelectorAll('.theme-select'), function (o) {
      o.value = toi ? 'toi' : 'sang';
    });
  }

  function gan() {
    Array.prototype.forEach.call(document.querySelectorAll('.theme-select'), function (o) {
      o.addEventListener('change', function () { apDung(o.value); });
    });
    apDung(GOC.getAttribute('data-theme') === 'dark' ? 'toi' : 'sang');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', gan);
  else gan();

  window.GiaoDien = { apDung: apDung };
})();
