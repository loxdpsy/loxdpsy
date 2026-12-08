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

test('the dead dock minimizer is removed while shared quick controls remain available', () => {
  const chrome = fs.readFileSync(path.join(root, 'js', 'chrome.js'), 'utf8');
  const fx = fs.readFileSync(path.join(root, 'css', 'fx.css'), 'utf8');
  assert.doesNotMatch(html, /<site-dock\b|site-dock__/);
  assert.match(html, /id="gi-subnav-dock-btn"/);
  assert.match(html, /id="gi-subnav-pop"/);
  assert.doesNotMatch(html, /id="gi-subnav-mini-btn"/);
  assert.doesNotMatch(chrome, /gi-subnav-mini-btn|is-dock-mini/);
  assert.doesNotMatch(fx, /gi-subnav__dockmini|gi-subnav-mini-btn/);
  assert.match(html, /id="site-quick-tools"[\s\S]*?id="theme-toggle-btn"[\s\S]*?id="sfx-toggle-btn"[\s\S]*?id="replay-loader-btn"/);
  assert.match(refinements, /\.site-quick-tools\s*\{[\s\S]*?position:\s*fixed/);
  assert.match(refinements, /#gi-subnav-dockbar > #site-quick-tools\s*\{[\s\S]*?position:\s*static/);
  assert.doesNotMatch(refinements, /html\[data-page="genshin"\]\s+\.site-quick-tools\s*\{\s*left:\s*224px/);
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

test('Discord status stays in the top bar and is mirrored first in the desktop Genshin dock', () => {
  const chrome = fs.readFileSync(path.join(root, 'js', 'chrome.js'), 'utf8');
  const popover = fs.readFileSync(path.join(root, 'js', 'discord-activity-popover.js'), 'utf8');
  const dock = html.slice(html.indexOf('id="gi-subnav-dockbar"'), html.indexOf('</div>', html.indexOf('id="gi-subnav-dockbar"')) + 6);
  assert.ok(html.indexOf('id="discord-activity-trigger"') < html.indexOf('id="site-page-tabs"'));
  assert.match(html, /id="discord-dock-trigger"[^>]*hidden/);
  assert.match(chrome, /dockTrigger\.parentNode !== dockbar[\s\S]*?dockTrigger\.hidden = false/);
  assert.match(chrome, /if \(dockTrigger\) dockTrigger\.hidden = true/);
  assert.match(html, /id="gi-subnav-dock-btn"/);
  assert.match(html, /data-gi-dock="showcase"/);
  assert.match(html, /data-gi-dock="dps"/);
  assert.match(dock, /gi-subnav__docklink/);
  assert.match(popover, /document\.getElementById\('discord-dock-trigger'\)/);
  assert.match(popover, /triggers\.forEach/);
  assert.match(html, /id="site-quick-tools"[\s\S]*?id="theme-toggle-btn"[\s\S]*?id="sfx-toggle-btn"[\s\S]*?id="replay-loader-btn"/);
  assert.match(refinements, /#gi-subnav-dockbar > #site-quick-tools\s*\{[\s\S]*?position:\s*static/);
});

test('bottom controls stay icon-only, reveal their labels on activation, and expose menu state accessibly', () => {
  const chrome = fs.readFileSync(path.join(root, 'js', 'chrome.js'), 'utf8');
  assert.match(refinements, /\.site-quick-tools \.nav__icon-btn > span\s*\{\s*display:\s*none !important/);
  assert.match(refinements, /\.nav__icon-btn\.is-quick-label-visible > span\s*\{\s*display:\s*inline !important/);
  assert.match(chrome, /button\.classList\.add\('is-quick-label-visible'\)/);
  assert.match(chrome, /btn\.setAttribute\('aria-label', next \? 'Close quick section menu'/);
  assert.match(refinements, /\.gi-subnav__dockmenu\[aria-expanded="true"\] \.gi-subnav__dockmenu-label/);
  assert.match(refinements, /html\[data-page="genshin"\] #gi-subnav-dockbar > #site-quick-tools \.nav__icon-btn\s*\{[\s\S]*?min-width: 38px !important/);
});

test('Discord card stays in page content and its in-dialog jump clears the fixed header', () => {
  const navStart = html.indexOf('<header class="nav" id="site-nav">');
  const navEnd = html.indexOf('</header>', navStart);
  const card = html.indexOf('id="gi-rpc-card"');
  const fullCardLink = html.match(/<a href="#gi-rpc-card"[^>]*id="discord-dialog-full-card"/);
  const popover = fs.readFileSync(path.join(root, 'js', 'discord-activity-popover.js'), 'utf8');
  assert.ok(navStart >= 0 && navEnd >= 0 && card > navEnd, 'the live profile card remains below the top bar');
  assert.doesNotMatch(html.slice(navStart, navEnd), /gi-rpc-card|gi-rpc-socials/);
  assert.ok(fullCardLink, 'the dialog provides a direct card/history action');
  assert.match(popover, /fullCardLink\.addEventListener\('click', openFullActivityCard\)/);
  assert.match(popover, /window\.__switchSitePage\('genshin'/);
  assert.match(refinements, /#gi-rpc-card\s*\{\s*scroll-margin-top:/);
  assert.match(refinements, /height:\s*54px !important/);
  assert.match(refinements, /font-size:\s*11px !important/);
  assert.match(refinements, /max-width:\s*min\(320px, 28vw\) !important/);
  assert.match(refinements, /font-size: 9px !important/);
  assert.match(refinements, /touch-action: manipulation/);
});

test('intro replay keeps each page loader and mobile shortcut on the shared action', () => {
  const core = fs.readFileSync(path.join(root, 'js', 'core.js'), 'utf8');
  const runtime = fs.readFileSync(path.join(root, 'js', 'runtime.js'), 'utf8');
  const loaders = {
    skirk: ['js/skirk-rift.js', '__giPlaySkirkRift'],
    asta: ['js/asta.js', '__giPlayAstaLoader'],
    dontoliver: ['js/nitrous.js', '__giPlayDonToliverLoader'],
    etherealmber: ['js/skirk-rift.js', '__giPlayAtlasLoader']
  };
  for (const [page, [file, hook]] of Object.entries(loaders)) {
    assert.match(core, new RegExp(`page === '${page}'[\\s\\S]*?window\\.${hook}`));
    assert.match(fs.readFileSync(path.join(root, file), 'utf8'), new RegExp(`window\\.${hook} =`));
  }
  assert.match(core, /GenshinSFX\.enter\(\)/);
  assert.match(core, /playPaimonVoice\('random'/);
  assert.match(runtime, /deskIntro && deskIntro\.click\) deskIntro\.click\(\)/);
});

test('tablet handbook controls wrap below chapter titles instead of colliding with them', () => {
  assert.match(refinements, /@media \(min-width: 761px\) and \(max-width: 1180px\)[\s\S]*?\.gi-advbook__topbar\s*\{[\s\S]*?grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(refinements, /\.gi-advbook__toptools\s*\{[\s\S]*?flex-wrap: wrap !important/);
});

test('Discord dialog publishes live Lanyard details and renders multiple activity records', () => {
  const popover = fs.readFileSync(path.join(root, 'js', 'discord-activity-popover.js'), 'utf8');
  const core = fs.readFileSync(path.join(root, 'js', 'core.js'), 'utf8');
  assert.match(html, /id="discord-dialog-devices"/);
  assert.match(html, /id="discord-dialog-custom-status"/);
  assert.match(html, /id="discord-dialog-activities"/);
  assert.match(html, /id="discord-dialog-primary-progress"/);
  assert.match(popover, /loxdpsy:discord-presence/);
  assert.match(popover, /loxdpsy:discord-connection/);
  assert.match(popover, /renderExtraActivities/);
  assert.match(popover, /secondaryArt/);
  assert.match(popover, /renderPrimaryTiming/);
  assert.match(core, /publishDiscordPresenceSnapshot\(d\)/);
  assert.match(core, /selectedActIdx = \(selectedActIdx - 1 \+ currentActivities\.length\) % currentActivities\.length;[\s\S]*?paintSelectedActivity\(lastLivePayload\);[\s\S]*?publishDiscordPresenceSnapshot\(lastLivePayload\);/);
  assert.match(core, /selectedActIdx = \(selectedActIdx \+ 1\) % currentActivities\.length;[\s\S]*?paintSelectedActivity\(lastLivePayload\);[\s\S]*?publishDiscordPresenceSnapshot\(lastLivePayload\);/);
  assert.match(core, /secondaryArt:\s*item\.smallImg/);
  assert.match(core, /joinable:\s*Boolean\(item\.joinable\)/);
});

test('Genshin clock readouts are separated and quick-nav labels have room to wrap', () => {
  assert.match(html, /tclock__readout--current/);
  assert.match(html, /tclock__readout--target/);
  assert.match(refinements, /\.hero__crest \.tclock\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.match(refinements, /@media \(min-width:\s*1200px\)[\s\S]*?\.hero__crest \.tclock__wheel/);
  assert.match(refinements, /width:\s*min\(452px, calc\(100vw - 32px\)\)/);
  assert.match(refinements, /white-space:\s*normal !important/);
});

test('custom cursor layer is explicitly visible on fine-pointer devices', () => {
  assert.match(html, /id="gi-page-cursor"/);
  assert.match(refinements, /#gi-page-cursor\.gi-ptr\.is-visible\s*\{[\s\S]*?opacity:\s*1 !important/);
  assert.match(fs.readFileSync(path.join(root, 'js', 'cursor.js'), 'utf8'), /root\.classList\.add\('gi-ptr-live'\)/);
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
