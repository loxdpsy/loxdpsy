/* Runtime hotfix: strip box aero + load free prop catalog + CSS overrides */
(function () {
  'use strict';

  function injectScript(src) {
    try {
      if (document.querySelector('script[data-src="' + src + '"]')) return;
      var s = document.createElement('script');
      s.src = src;
      s.defer = true;
      s.setAttribute('data-src', src);
      document.head.appendChild(s);
    } catch (e) {}
  }

  function injectCss(href) {
    try {
      if (document.querySelector('link[data-nitrous-overrides]')) return;
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = href;
      l.setAttribute('data-nitrous-overrides', '1');
      document.head.appendChild(l);
    } catch (e) {}
  }

  function stripBoxAero(root) {
    if (!root || !root.traverse) return;
    var kill = [];
    root.traverse(function (o) {
      if (!o.isMesh || !o.geometry) return;
      var t = o.geometry.type || '';
      if (t === 'BoxGeometry' || t === 'PlaneGeometry') {
        var p = o.position || {};
        if ((p.y && p.y > 0.9) || (p.z && Math.abs(p.z) > 1.8)) kill.push(o);
      }
    });
    kill.forEach(function (o) {
      if (o.parent) o.parent.remove(o);
    });
  }

  injectCss('css/mg-nitrous-overrides.css?v=67');
  injectScript('js/mg-nitrous-props.js?v=67');
  injectScript('js/mg-nitrous-coin.js?v=67');

  var n = 0;
  var id = setInterval(function () {
    try {
      if (window.__nitrousPlayerRig) stripBoxAero(window.__nitrousPlayerRig);
      // Also strip from scene if exposed
      if (window.__nitrousScene) stripBoxAero(window.__nitrousScene);
    } catch (e) {}
    if (++n > 50) clearInterval(id);
  }, 400);
})();
