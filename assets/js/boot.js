/* Kept out of the HTML so the Content-Security-Policy can forbid inline scripts */
(function () {
  'use strict';

  /* ---- Icon font: applied from JS to avoid render blocking ---- */
  const icons = document.getElementById('icon-font');
  if (icons) icons.rel = 'stylesheet';

  /* ---- Google Analytics: loaded after the page ---------------- */
  const gaId = document.currentScript.dataset.gaId;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', gaId);
  window.addEventListener('load', () => {
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(gaId);
    document.head.appendChild(s);
  });

  /* ---- Service worker ----------------------------------------- */
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
}());
