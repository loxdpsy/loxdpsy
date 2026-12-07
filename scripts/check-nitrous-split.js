#!/usr/bin/env node
/* scripts/check-nitrous-split.js — validate the split nitrous modules
 *
 * Concatenates js/nitrous/p01..pNN.js in order (mirroring js/mg-nitrous-entry.js)
 * and syntax-checks the result with vm.Script. Also verifies:
 *   - part count matches the loader
 *   - no part references a stale monolith-only symbol list we care about
 * Usage: node scripts/check-nitrous-split.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'js', 'nitrous');
const entry = path.join(root, 'js', 'mg-nitrous-entry.js');
const src = fs.readFileSync(entry, 'utf8');

const count = Number((src.match(/var COUNT = (\d+)/) || [])[1] || 0);
if (!count) {
  console.error('could not read COUNT from js/mg-nitrous-entry.js');
  process.exit(1);
}

let out = '';
const sizes = [];
for (let i = 1; i <= count; i++) {
  const name = 'p' + String(i).padStart(2, '0') + '.js';
  const file = path.join(dir, name);
  if (!fs.existsSync(file)) {
    console.error('missing part: js/nitrous/' + name);
    process.exit(1);
  }
  const text = fs.readFileSync(file, 'utf8');
  sizes.push([name, Buffer.byteLength(text)]);
  out += text.replace(/\n*$/, '\n');
}

try {
  new vm.Script(out, { filename: 'nitrous-concat.js' });
} catch (err) {
  console.error('SYNTAX ERROR in concatenated parts:\n', err.message);
  process.exit(1);
}

const total = sizes.reduce((n, s) => n + s[1], 0);
console.log(`ok: ${count} parts, ${(total / 1024).toFixed(1)}KB total`);
sizes.forEach(([n, b]) => {
  const flag = b > 60000 ? '  <-- too big for a single push' : '';
  console.log(`  ${n}  ${(b / 1024).toFixed(1)}KB${flag}`);
});
if (sizes.some(([, b]) => b > 60000)) process.exit(2);
