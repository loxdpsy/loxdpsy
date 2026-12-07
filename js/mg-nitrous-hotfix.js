/* Runtime hotfix: strip bolted box aero (wing/fin/struts) from player car after GLB mounts */
(function () {
  'use strict';
  function stripBoxAero(root) {
    if (!root || !root.traverse) return;
    var kill = [];
    root.traverse(function (o) {
      if (!o.isMesh || !o.geometry) return;
      var t = o.geometry.type || '';
      // Only remove obvious box/plane add-ons that are not the main GLB body
      if (t === 'BoxGeometry' || t === 'PlaneGeometry') {
        var p = o.position || {};
        // High Y or far Z add-ons (wings, fins, bars)
        if ((p.y && p.y > 0.9) || (p.z && Math.abs(p.z) > 1.8)) kill.push(o);
      }
    });
    kill.forEach(function (o) {
      if (o.parent) o.parent.remove(o);
    });
  }
  function tick() {
    try {
      var hub = window.__giMinigameHub;
      // Best-effort: walk all scenes if three is exposed
      if (window.THREE && window.__nitrousPlayerRig) stripBoxAero(window.__nitrousPlayerRig);
    } catch (e) {}
  }
  // Inject overrides CSS
  try {
    if (!document.querySelector('link[data-nitrous-overrides]')) {
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = 'css/mg-nitrous-overrides.css?v=66';
      l.setAttribute('data-nitrous-overrides', '1');
      document.head.appendChild(l);
    }
  } catch (e) {}
  // Periodic strip for a short window after load
  var n = 0;
  var id = setInterval(function () {
    tick();
    if (++n > 40) clearInterval(id);
  }, 500);
})();
