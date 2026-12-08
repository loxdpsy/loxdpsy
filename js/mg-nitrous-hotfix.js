/* js/mg-nitrous-hotfix.js — last-resort runtime guards for the NITROUS garage
 *
 * The heavy lifting (clean livery, real GLB props, hidden YT embed) now lives
 * in the split modules under js/nitrous/ and css/mg-nitrous-overrides.css.
 * This file only keeps a couple of defensive guards for older cached HTML:
 *
 *   1. If a stale bolt-on Box/Plane aero mesh ever ends up above or behind the
 *      hero car, strip it.
 *   2. Keep the YouTube nocookie iframe invisible even if a cached stylesheet
 *      is missing the rule.
 *
 * It never paints over, replaces or hides the hero car itself.
 */
(function () {
  'use strict';

  function stripBoxAero(root) {
    if (!root || !root.traverse) return;
    var kill = [];
    root.traverse(function (o) {
      if (!o.isMesh || !o.geometry) return;
      var t = o.geometry.type || '';
      if (t !== 'BoxGeometry' && t !== 'PlaneGeometry') return;
      var p = o.position || {};
      // Only aero-height / aero-reach parts; never bodywork at car level.
      if ((p.y && p.y > 1.05) || (p.z && Math.abs(p.z) > 2.3)) kill.push(o);
    });
    kill.forEach(function (o) {
      if (o.parent) o.parent.remove(o);
    });
  }

  function hideEmbeds() {
    var nodes = document.querySelectorAll('[data-n="r-embed"], .mg-dt-radio__host');
    Array.prototype.forEach.call(nodes, function (n) {
      n.style.setProperty('position', 'fixed', 'important');
      n.style.setProperty('width', '1px', 'important');
      n.style.setProperty('height', '1px', 'important');
      n.style.setProperty('left', '-9999px', 'important');
      n.style.setProperty('top', '-9999px', 'important');
      // opacity 0.001, not 0, and never visibility/display: a media element
      // that the browser decides is not rendered is not allowed to play, so
      // "hiding" the streaming host this way silently kills the audio.
      n.style.setProperty('opacity', '0.001', 'important');
      n.style.setProperty('pointer-events', 'none', 'important');
      n.style.removeProperty('visibility');
      n.style.removeProperty('display');
      n.setAttribute('aria-hidden', 'true');
    });
  }

  // Model loads a few seconds after mount; sweep a bounded number of frames.
  var ticks = 0;
  var timer = setInterval(function () {
    try {
      if (window.__nitrousPlayerRig) stripBoxAero(window.__nitrousPlayerRig);
      hideEmbeds();
    } catch (e) {}
    if (++ticks > 40) clearInterval(timer);
  }, 500);
})();
