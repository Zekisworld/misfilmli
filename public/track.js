/* Werbe Messung (Meta Pixel). misfilmli.ch: Widerspruchslösung nach Schweizer Recht (läuft sofort, Ablehnen jederzeit).
   ourmoviegift.com: nur mit Einwilligung. Pixel IDs hier und in lib/site.ts eintragen. */
(function () {
  var host = location.hostname.replace(/^www\./, '');
  var en = /ourmoviegift\.com$/.test(host);
  var PIXEL = en ? '' : '1643388967046584'; // ourmoviegift.com : misfilmli.ch
  var q = [];
  var ready = false;
  window.mtrack = function (ev, data, opt) {
    if (ready && window.fbq) window.fbq('track', ev, data || {}, opt || {});
    else q.push([ev, data, opt]);
  };
  if (!PIXEL) return;
  var KEY = 'mf_consent';
  var get = function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  var set = function (v) { try { localStorage.setItem(KEY, v); } catch (e) {} };
  function load() {
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', PIXEL);
    window.fbq('track', 'PageView');
    ready = true;
    q.splice(0).forEach(function (x) { window.fbq('track', x[0], x[1] || {}, x[2] || {}); });
  }
  var c = get();
  if (c === 'no') return;
  if (c === 'yes') return load();
  var optout = !en; // Schweiz: Hinweis mit Widerspruch statt Einwilligung
  if (optout) load();
  var t = en
    ? { m: 'We use cookies to measure our ads and make them more relevant. Only with your consent.', y: 'Accept', n: 'Decline', p: '/privacy' }
    : { m: 'Wir nutzen Cookies, um zu messen, ob unsere Werbung ankommt. Du kannst das jederzeit ablehnen.', y: 'OK', n: 'Ablehnen', p: '/datenschutz' };
  function banner() {
    var d = document.createElement('div');
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Cookies');
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:560px;margin:0 auto;background:#2a1840;color:#fff;border-radius:18px;padding:16px 18px;box-shadow:0 12px 40px rgba(0,0,0,.35);font:600 14px/1.45 Nunito,system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:10px;align-items:center';
    d.innerHTML = '<p style="margin:0;flex:1 1 260px">' + t.m + ' <a href="' + t.p + '" style="color:#ffcc33">' + (en ? 'Privacy' : 'Datenschutz') + '</a></p>';
    var b = function (label, main, val) {
      var x = document.createElement('button');
      x.textContent = label;
      x.style.cssText = 'min-height:44px;padding:0 18px;border-radius:999px;font:800 15px Nunito,sans-serif;cursor:pointer;border:2px solid ' + (main ? '#d6215b' : '#fff') + ';background:' + (main ? '#d6215b' : 'transparent') + ';color:#fff';
      x.onclick = function () {
        set(val); d.remove();
        if (val === 'yes') load();
        else if (window.fbq) { window.fbq('consent', 'revoke'); ready = false; }
      };
      return x;
    };
    d.appendChild(b(t.n, false, 'no'));
    d.appendChild(b(t.y, true, 'yes'));
    document.body.appendChild(d);
  }
  if (document.body) banner(); else document.addEventListener('DOMContentLoaded', banner);
})();
