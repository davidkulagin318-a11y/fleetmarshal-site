// get.html (fleetmarshalapp.com/get, the link in the crew invite text): send a
// phone to its app store, anything else to the app in the browser. Before the
// apps are in the stores, everyone goes to the browser version.
(function () {
  var cfg = window.FLEET_CONFIG || {};
  var ua = navigator.userAgent || '';
  var iPhone = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var android = /Android/i.test(ua);
  var ios = document.getElementById('ios');
  var play = document.getElementById('android');
  if (cfg.appStoreUrl) { ios.href = cfg.appStoreUrl; ios.classList.remove('hidden'); }
  if (cfg.playStoreUrl) { play.href = cfg.playStoreUrl; play.classList.remove('hidden'); }

  var target = iPhone && cfg.appStoreUrl ? cfg.appStoreUrl : android && cfg.playStoreUrl ? cfg.playStoreUrl : 'app/';
  // ?stay=1 shows the choices without moving on (for checking the page).
  if (new URLSearchParams(location.search).get('stay') === '1') return;
  document.getElementById('title').textContent = 'Opening Fleet Marshal…';
  location.replace(target);
})();
