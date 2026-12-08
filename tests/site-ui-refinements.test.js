const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const refinements = fs.readFileSync(path.join(root, 'css', 'ui-refinements.css'), 'utf8');

test('live Discord presence leads the home hero content', () => {
  const heroInner = html.indexOf('<div class="hero__inner">');
  const presence = html.indexOf('<section class="gi-rpc" id="gi-rpc-card"');
  const heroGrid = html.indexOf('<div class="hero__grid">', heroInner);
  const heroTitle = html.indexOf('id="hero-title"', heroInner);

  assert.ok(heroInner >= 0 && presence > heroInner, 'presence stays inside the home hero');
  assert.ok(presence < heroGrid && presence < heroTitle, 'presence appears before the main hero copy');
  assert.match(html, /WHAT I[’']M DOING/);
});

test('shared bulky dock is gone, Genshin quick navigation stays, and controls use the mini bottom bar', () => {
  assert.doesNotMatch(html, /<site-dock\b|site-dock__/);
  assert.match(html, /id="gi-subnav-dock-btn"/);
  assert.match(html, /id="gi-subnav-pop"/);
  assert.match(html, /id="gi-subnav-mini-btn"/); // Preserve the existing hidden state; none of the candidate buttons is removed.
  assert.match(fs.readFileSync(path.join(root, 'js', 'chrome.js'), 'utf8'), /if \(miniBtn\) miniBtn\.hidden = true/);
  assert.match(html, /id="site-quick-tools"[\s\S]*?id="theme-toggle-btn"[\s\S]*?id="sfx-toggle-btn"[\s\S]*?id="replay-loader-btn"/);
  assert.match(refinements, /\.site-quick-tools\s*\{[\s\S]*?position:\s*fixed/);
  assert.match(refinements, /html\[data-page="genshin"\] \.site-quick-tools\s*\{\s*left:\s*224px/);
});

test('Discord top-bar launcher opens an accessible live activity dialog', () => {
  assert.match(html, /id="discord-activity-trigger"[\s\S]*?aria-haspopup="dialog"/);
  assert.match(html, /<dialog class="discord-activity-dialog" id="discord-activity-dialog"/);
  assert.match(html, /id="discord-dialog-activity-title"/);
  assert.match(html, /id="discord-dialog-full-card"/);
  const popover = fs.readFileSync(path.join(root, 'js', 'discord-activity-popover.js'), 'utf8');
  assert.match(popover, /MutationObserver/);
  assert.match(popover, /pointerenter/);
  assert.match(popover, /dialog\.show\(\)/);
  assert.match(popover, /dialog\.showModal\(\)/);
  assert.match(refinements, /data-open-mode="hover"/);
  for (const page of ['genshin', 'skirk', 'asta', 'dontoliver', 'etherealmber']) {
    assert.match(refinements, new RegExp(`html\\[data-page="${page}"\\]`));
  }
});

test('compact topbar initializes at restored scroll and Don Toliver footer/legal contrast is improved', () => {
  const core = fs.readFileSync(path.join(root, 'js', 'core.js'), 'utf8');
  assert.match(core, /applyChromeState\(y > 56, false\)/);
  assert.match(refinements, /html\[data-page="dontoliver"\]:not\(\[data-theme="dawn"\]\) footer\.footer \.footer__disc/);
  assert.match(refinements, /html\[data-page="dontoliver"\] footer\.footer \.footer__service-pill/);
  assert.match(refinements, /html\[data-page="dontoliver"\] #legal-modal \.legal-modal__body/);
  assert.match(refinements, /html\[data-page="dontoliver"\]\[data-theme="dawn"\] #legal-modal \.legal-modal__body/);
});

test('Etherealmber uses neutral Atlas Commerce surface tokens in both themes', () => {
  assert.match(refinements, /--atlas-page-bg:\s*#121215/);
  assert.match(refinements, /--atlas-surface:\s*#18181b/);
  assert.match(refinements, /html\[data-page="etherealmber"\]\[data-theme="dawn"\]/);
  assert.match(refinements, /--atlas-page-bg:\s*#f4f5f7/);
  assert.match(refinements, /#etherealmber \.eth-hero/);
  assert.match(refinements, /#etherealmber \.eth-prog-item/);
});
