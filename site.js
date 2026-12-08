// Loaded first by every page (a plain script in <head>, no network).
//
// 1. No framing: a page shown inside someone else's frame is blanked, so the
//    dashboard's buttons can't be clicked through a disguise (clickjacking).
//    GitHub Pages can't send X-Frame-Options, so this is the guard.
// 2. App mode: the app opens the privacy policy (and the pages it links to)
//    with ?app=1. Those show no prices, no sign-up and no way to the sales
//    pages, and keep ?app=1 on the links between them.
(function () {
  var root = document.documentElement;
  if (window.top !== window.self) {
    root.style.display = 'none';
    document.addEventListener('DOMContentLoaded', function () {
      root.remove();
    });
    return;
  }

  var app = false;
  try {
    app = new URLSearchParams(location.search).get('app') === '1';
  } catch (e) {
    app = false;
  }
  if (!app) return;
  root.classList.add('app');
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('a[data-keep-app]').forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (href.indexOf('?') < 0 && href.indexOf('#') !== 0) a.setAttribute('href', href + '?app=1');
    });
    // The logo goes nowhere in app mode (the home page has prices).
    document.querySelectorAll('a.brand').forEach(function (a) {
      a.removeAttribute('href');
      a.setAttribute('aria-disabled', 'true');
    });
  });
})();
