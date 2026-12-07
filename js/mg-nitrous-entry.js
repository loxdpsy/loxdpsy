/* mg-nitrous.js — entry: load split parts then run (push-size safe) */
(async function () {
  'use strict';
  var base = 'js/';
  try {
    base = new URL('js/', document.baseURI || location.href).href;
  } catch (e) {}
  var parts = ['mg-nitrous-part1.js', 'mg-nitrous-part2.js', 'mg-nitrous-part3.js', 'mg-nitrous-part4.js'];
  try {
    var texts = await Promise.all(parts.map(function (name) {
      return fetch(base + name + '?v=67').then(function (r) {
        if (!r.ok) throw new Error('failed ' + name + ' ' + r.status);
        return r.text();
      });
    }));
    (0, eval)(texts.join(''));
  } catch (err) {
    console.error('[nitrous] failed to load split modules', err);
  }
})();
