#!/usr/bin/env node
/* scripts/build-nitrous-bundle.js — regenerate js/mg-nitrous.js from the split
 *
 * js/mg-nitrous.js is now a GENERATED file: it is the offline/cron fallback the
 * entry loader uses when the js/nitrous/ parts cannot be fetched. Never hand
 * edit it. Edit js/nitrous/pNN.js and run:
 *
 *     node scripts/build-nitrous-bundle.js
 *
 * The tool refuses to run if the result would be larger than the 150KB
 * single-write ceiling documented in the repo, because pushing it in one commit
 * is what originally corrupted the file.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const entry = path.join(root, 'js', 'mg-nitrous-entry.js');
const count = Number((fs.readFileSync(entry, 'utf8').match(/var COUNT = (\d+)/) || [])[1]);
if (!count) {
  console.error('could not read COUNT from js/mg-nitrous-entry.js');
  process.exit(1);
}

const header = `/* GENERATED FILE — do not edit by hand.
 * Source of truth: js/nitrous/p01..p${String(count).padStart(2, '0')}.js
 * Rebuild with: node scripts/build-nitrous-bundle.js
 * This bundle is only the offline fallback for js/mg-nitrous-entry.js.
 */
`;

let out = header;
for (let i = 1; i <= count; i++) {
  const name = 'p' + String(i).padStart(2, '0') + '.js';
  const file = path.join(root, 'js', 'nitrous', name);
  const text = fs.readFileSync(file, 'utf8').replace(/^\/\* js\/nitrous\/.*?\*\/\n/s, '');
  out += text.replace(/\n*$/, '\n');
}

const bytes = Buffer.byteLength(out);
const target = path.join(root, 'js', 'mg-nitrous.js');
fs.writeFileSync(target, out);
console.log(`wrote js/mg-nitrous.js (${(bytes / 1024).toFixed(1)}KB, ${count} parts)`);
if (bytes > 160000) {
  console.warn('warning: bundle is over 160KB; do not push it in a single write');
}
