/*
 * Foculine analytics: Google Analytics 4 (gtag.js), loaded ONLY after the visitor accepts.
 *
 * >>> TO ENABLE: replace the placeholder below with your real GA4 Measurement ID (G-XXXXXXXXXX).
 * >>> While the placeholder is in place this file does nothing: no banner, no script, no storage.
 *
 * Privacy rules enforced here:
 *  - gtag.js is not requested until consent is granted.
 *  - Nothing is recorded before consent. Events are dropped, not queued.
 *  - Event parameters are fixed, non-personal labels (button location, file name, section name).
 *  - This file never sends a "purchase" or "refund" event. Only Gumroad can confirm a sale
 *    (see ANALYTICS_SETUP.md).
 */
(function () {
  'use strict';
  if (window.__foculineAnalytics) return;      // never initialise twice
  window.__foculineAnalytics = true;

  var CONFIG = {
    measurementId: 'G-XXXXXXXXXX',             // <-- REPLACE with your GA4 Measurement ID
    gumroadDomains: ['gumroad.com'],           // cross-domain linker (checkout)
    consentKey: 'foculine_consent_v1',
    productId: 'junior-qa-portfolio-kit',
    productName: 'Junior QA Job-Ready Portfolio Kit'
  };

  var ID = CONFIG.measurementId;
  var CONFIGURED = /^G-[A-Z0-9]{6,12}$/.test(ID) && !/^G-X+$/.test(ID);
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];

  var state = { granted: false, loaded: false, observers: [], sent: {}, lastClick: {} };

  /* ---------- consent storage ---------- */
  function getChoice() {
    try { var v = window.localStorage.getItem(CONFIG.consentKey); return v === 'granted' || v === 'denied' ? v : null; }
    catch (e) { return null; }
  }
  function setChoice(v) { try { window.localStorage.setItem(CONFIG.consentKey, v); } catch (e) { /* storage blocked: choice lasts for this page only */ } }

  /* ---------- helpers ---------- */
  function once(key) { if (state.sent[key]) return false; state.sent[key] = true; return true; }
  function recently(key) {
    var now = Date.now();
    if (state.lastClick[key] && now - state.lastClick[key] < 1000) return true;   // ignore double-clicks
    state.lastClick[key] = now; return false;
  }
  function active() { return CONFIGURED && state.granted && state.loaded && typeof window.gtag === 'function'; }
  function send(name, params) { if (active()) window.gtag('event', name, params || {}); }
  function clean(t, n) { return String(t || '').replace(/\s+/g, ' ').trim().slice(0, n || 100); }

  function locationOf(el) {
    if (el.closest('.dock')) return 'mobile_bar';
    if (el.closest('.site-header')) return 'header';
    if (el.closest('.hero')) return 'hero';
    if (el.closest('.band')) return 'free_band';
    if (el.closest('.cmp')) return 'comparison_table';
    if (el.closest('.buy')) return 'pricing_panel';
    if (el.closest('footer')) return 'footer';
    return 'page';
  }

  /* ---------- Google tag ---------- */
  function loadGA() {
    if (state.loaded) return;
    state.loaded = true;
    var existing = document.querySelector('script[src*="googletagmanager.com/gtag/js"]') ||
      (window.google_tag_manager && window.google_tag_manager[ID]);
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    if (existing) {                             // another installation is present: do not add a second one
      if (window.console) console.warn('[Foculine analytics] gtag.js already on page; not loading it again.');
      return;
    }
    window.gtag('consent', 'default', {
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted'
    });
    window.gtag('js', new Date());
    var cfg = {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      linker: { domains: CONFIG.gumroadDomains }
    };
    if (/[?&]ga_debug=1(&|$)/.test(window.location.search)) cfg.debug_mode = true;   // GA4 DebugView
    window.gtag('config', ID, cfg);             // sends the single automatic page_view
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID);
    document.head.appendChild(s);
  }

  function expireCookie(name) {
    var host = window.location.hostname, p = '/';
    [host, '.' + host, ''].forEach(function (d) {
      document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=' + p + (d ? '; domain=' + d : '');
    });
  }
  function clearGaCookies() {
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (n === '_ga' || n.indexOf('_ga_') === 0 || n === '_gid' || n.indexOf('_gat') === 0) expireCookie(n);
    });
  }

  /* ---------- UTM forwarding to Gumroad (only with consent) ---------- */
  function utmFromUrl() {
    var out = {};
    try {
      var q = new URLSearchParams(window.location.search);
      UTM_KEYS.forEach(function (k) { var v = q.get(k); if (v) out[k] = clean(v, 100); });
    } catch (e) { /* old browser: skip */ }
    return out;
  }
  function gumroadLinks() { return [].slice.call(document.querySelectorAll('a[href*="gumroad.com"]')); }
  function forwardUtm() {
    var utm = utmFromUrl();
    if (!Object.keys(utm).length) return;
    gumroadLinks().forEach(function (a) {
      if (!a.hasAttribute('data-orig-href')) a.setAttribute('data-orig-href', a.getAttribute('href'));
      try {
        var u = new URL(a.getAttribute('data-orig-href'), window.location.href);
        Object.keys(utm).forEach(function (k) { if (!u.searchParams.has(k)) u.searchParams.set(k, utm[k]); });
        a.setAttribute('href', u.toString());
      } catch (e) { /* leave link untouched */ }
    });
  }
  function restoreLinks() {
    gumroadLinks().forEach(function (a) { if (a.hasAttribute('data-orig-href')) a.setAttribute('href', a.getAttribute('data-orig-href')); });
  }

  /* ---------- event: clicks (one delegated listener) ---------- */
  var SOCIAL = [
    ['facebook.com', 'facebook'], ['fb.com', 'facebook'], ['instagram.com', 'instagram'],
    ['linkedin.com', 'linkedin'], ['x.com', 'x'], ['twitter.com', 'x'],
    ['youtube.com', 'youtube'], ['youtu.be', 'youtube'], ['tiktok.com', 'tiktok'], ['pinterest.com', 'pinterest']
  ];
  function socialNetwork(host) {
    host = host.toLowerCase();
    for (var i = 0; i < SOCIAL.length; i++) {
      var d = SOCIAL[i][0];
      if (host === d || host.slice(-(d.length + 1)) === '.' + d) return SOCIAL[i][1];
    }
    return null;
  }
  function onClick(e) {
    if (!active()) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var url;
    try { url = new URL(a.href, window.location.href); } catch (err) { return; }
    var where = locationOf(a);

    if (url.hostname === 'gumroad.com' || url.hostname.slice(-12) === '.gumroad.com') {
      if (recently('buy|' + where)) return;
      send('click_buy', { button_location: where, destination: 'gumroad_checkout', product_id: CONFIG.productId, transport_type: 'beacon' });
      return;
    }
    var path = url.pathname.split('/').pop();
    if (url.origin === window.location.origin && /^Foculine_(Free_Sample\.zip|20_Minute_QA_Challenge\.pdf)$/.test(path)) {
      if (recently('free|' + where + '|' + path)) return;
      send('click_free_challenge', { button_location: where, destination: path, file_type: path.split('.').pop() });
      return;
    }
    var net = url.origin !== window.location.origin ? socialNetwork(url.hostname) : null;
    if (net) {
      if (recently('social|' + net + '|' + where)) return;
      send('click_social', { social_network: net, button_location: where, destination: url.origin + url.pathname, transport_type: 'beacon' });
    }
  }

  /* ---------- event: FAQ opened (details toggle does not bubble, so capture) ---------- */
  function onToggle(e) {
    var d = e.target;
    if (!d || d.tagName !== 'DETAILS' || !d.open || !d.closest('.faq')) return;
    var all = [].slice.call(document.querySelectorAll('.faq details'));
    var idx = all.indexOf(d) + 1;
    if (!once('faq|' + idx)) return;
    var sum = d.querySelector('summary');
    send('click_faq', { faq_question: clean(sum && sum.textContent, 100), faq_position: idx });
  }

  /* ---------- events: section reached + product viewed ---------- */
  var SECTIONS = [['kit', '#kit'], ['compare', '#compare'], ['pricing', '#get'], ['faq', '#faq']];
  function observeAll() {
    state.observers.forEach(function (o) { o.disconnect(); });
    state.observers = [];
    if (!('IntersectionObserver' in window)) return;
    // "Reached" = the section's top has scrolled into the upper 60% of the screen.
    var reach = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var name = en.target.getAttribute('data-section');
        if (!active() || !once('scroll|' + name)) return;
        send('scroll_depth', { section_name: name, section_id: en.target.id });
      });
    }, { rootMargin: '0px 0px -40% 0px', threshold: 0 });
    SECTIONS.forEach(function (s) {
      var el = document.querySelector(s[1]);
      if (el) { el.setAttribute('data-section', s[0]); reach.observe(el); }
    });
    state.observers.push(reach);

    var buy = document.querySelector('.buy');
    if (buy) {
      var view = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting || !active() || !once('view_product')) return;
          send('view_product', { product_id: CONFIG.productId, product_name: CONFIG.productName, view_location: 'pricing_panel' });
        });
      }, { threshold: 0.5 });
      view.observe(buy);
      state.observers.push(view);
    }
  }

  /* ---------- consent banner ---------- */
  var banner = null;
  function buildBanner() {
    if (banner) return banner;
    banner = document.createElement('div');
    banner.className = 'consent';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Analytics consent');
    banner.hidden = true;
    banner.innerHTML =
      '<p class="consent__text"><strong>Can we count visits?</strong> With your permission we use Google Analytics to see which pages and buttons are used. ' +
      'It sets cookies, and nothing is recorded unless you accept. We never collect names, emails or payment details. ' +
      '<a href="privacy.html">Privacy notice</a></p>' +
      '<div class="consent__actions">' +
      '<button type="button" class="btn btn--sm" data-consent="granted">Accept analytics</button>' +
      '<button type="button" class="btn btn--sm btn--line" data-consent="denied">Decline</button></div>';
    banner.addEventListener('click', function (e) {
      var b = e.target.closest('[data-consent]');
      if (b) choose(b.getAttribute('data-consent'));
    });
    document.body.appendChild(banner);
    return banner;
  }
  function showBanner() { buildBanner().hidden = false; }
  function hideBanner() { if (banner) banner.hidden = true; }

  function grant() {
    state.granted = true;
    if (!state.loaded) loadGA();
    else if (typeof window.gtag === 'function') { delete window['ga-disable-' + ID]; window.gtag('consent', 'update', { analytics_storage: 'granted' }); }
    forwardUtm();
    observeAll();                               // report sections already in view, once
  }
  function withdraw() {
    state.granted = false;
    window['ga-disable-' + ID] = true;          // official GA opt-out switch
    if (state.loaded && typeof window.gtag === 'function') window.gtag('consent', 'update', { analytics_storage: 'denied' });
    clearGaCookies();
    restoreLinks();
    state.observers.forEach(function (o) { o.disconnect(); });
    state.observers = [];
  }
  function choose(v) {
    setChoice(v);
    if (v === 'granted') grant(); else withdraw();
    hideBanner();
  }

  /* ---------- start ---------- */
  function init() {
    if (!CONFIGURED) return;                    // placeholder ID: analytics stays completely off
    var link = document.querySelector('[data-consent-open]');
    if (link) { link.hidden = false; link.addEventListener('click', function () { showBanner(); }); }
    document.addEventListener('click', onClick);
    document.addEventListener('toggle', onToggle, true);
    var c = getChoice();
    if (c === 'granted') grant();
    else if (c === 'denied') withdraw();
    else showBanner();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
