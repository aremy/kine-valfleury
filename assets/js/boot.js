/* Consent (CNIL), analytics, map and service worker.
   Nothing here may contact a third party before the visitor agrees to it. */
(function () {
  'use strict';

  const GA_ID = document.currentScript.dataset.gaId;
  const KEY = 'cookie-consent';
  const SIX_MONTHS = 180 * 24 * 60 * 60; // seconds

  /* ---- Stored choice: accept and refuse are both kept 6 months ---- */
  function readChoice() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      const age = Date.now() - saved.date;
      if (typeof saved.analytics === 'boolean' && age >= 0 && age < SIX_MONTHS * 1000) return saved.analytics;
    } catch (e) { /* nothing saved, or storage unavailable */ }
    return null;
  }
  function saveChoice(analytics) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ analytics, date: Date.now() }));
    } catch (e) { /* storage unavailable: the banner will show again */ }
  }

  /* ---- Google Analytics: only after consent ----------------------- */
  let gaLoaded = false;

  function enableAnalytics() {
    window['ga-disable-' + GA_ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    if (gaLoaded) return;
    gaLoaded = true;
    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: SIX_MONTHS,
      cookie_update: false, // do not extend the lifetime at each visit
    });
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
  }

  function disableAnalytics() {
    window['ga-disable-' + GA_ID] = true;
    window.gtag = undefined;
    /* Also removes cookies set before the banner existed */
    const labels = location.hostname.split('.');
    document.cookie.split('; ').map(c => c.split('=')[0]).filter(n => /^_ga(_|$)/.test(n)).forEach(name => {
      const expired = name + '=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      document.cookie = expired;
      labels.forEach((_, i) => {
        document.cookie = expired + '; domain=' + labels.slice(i).join('.');
      });
    });
  }

  const choice = readChoice();
  if (choice) enableAnalytics();
  else disableAnalytics();

  /* ---- Consent banner --------------------------------------------- */
  const banner = document.getElementById('consent');
  let opener = null;

  function choose(analytics) {
    saveChoice(analytics);
    if (analytics) enableAnalytics();
    else disableAnalytics();
    banner.hidden = true;
    if (opener) opener.focus();
    opener = null;
  }

  if (banner) {
    document.getElementById('consent-refuse').addEventListener('click', () => choose(false));
    document.getElementById('consent-accept').addEventListener('click', () => choose(true));
    document.querySelectorAll('[data-consent-open]').forEach(btn => {
      btn.addEventListener('click', () => {
        opener = btn;
        banner.hidden = false;
        banner.focus();
      });
    });
    if (choice === null) banner.hidden = false;
  }

  /* ---- Map: OpenStreetMap is contacted only on request ------------ */
  const mapLoad = document.getElementById('map-load');
  if (mapLoad) {
    mapLoad.addEventListener('click', () => {
      const placeholder = document.getElementById('map-placeholder');
      const iframe = document.createElement('iframe');
      iframe.title = placeholder.dataset.title;
      iframe.src = placeholder.dataset.src;
      iframe.allowFullscreen = true;
      iframe.tabIndex = 0;
      placeholder.replaceWith(iframe);
      iframe.focus();
      const overlay = document.getElementById('map-overlay');
      if (overlay) overlay.classList.add('dismissed');
    });
  }

  /* ---- Service worker --------------------------------------------- */
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
}());
