const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const refinements = fs.readFileSync(path.join(root, 'css', 'ui-refinements.css'), 'utf8');
const baseCss = fs.readFileSync(path.join(root, 'css', 'base.css'), 'utf8');
const genshinCss = fs.readFileSync(path.join(root, 'css', 'genshin.css'), 'utf8');
const fxCss = fs.readFileSync(path.join(root, 'css', 'fx.css'), 'utf8');
const popover = fs.readFileSync(path.join(root, 'js', 'discord-activity-popover.js'), 'utf8');
const core = fs.readFileSync(path.join(root, 'js', 'core.js'), 'utf8');

test('Genshin hero copy stays local while all shared page tabs remain intact', () => {
  const heroStart = html.indexOf('<section class="hero" id="top"');
  const heroEnd = html.indexOf('<!-- Primary Organization: Etherealmber -->', heroStart);
  const hero = html.slice(heroStart, heroEnd);
  const tabsStart = html.indexOf('<nav class="nav__page-tabs" id="site-page-tabs"');
  const tabsEnd = html.indexOf('</nav>', tabsStart);
  const tabs = html.slice(tabsStart, tabsEnd);

  assert.match(hero, /Genshin Impact <span class="hero__title-accent">Live Station<\/span>/);
  assert.match(hero, /Current Patch &amp; Nations/);
  assert.doesNotMatch(hero, /Archive of Etherealmber|worlds beyond|founder of <strong>Etherealmber|Explore Etherealmber|Don Toliver|Black Clover/);
  for (const page of ['GENSHIN', 'SKIRK', 'ASTA', 'DON TOLIVER', 'ETHEREALMBER']) assert.match(tabs, new RegExp(page));
});

test('global Discord activity dialog replaces the embedded Genshin card and keeps history collapsed', () => {
  assert.doesNotMatch(html, /id="gi-rpc-card"|id="gi-rpc-socials"|id="gi-rpc-bio"|id="gi-rpc-views-count"/);
  assert.match(html, /id="discord-activity-trigger"[^>]*aria-haspopup="dialog"/);
  assert.match(html, /<dialog class="discord-activity-dialog" id="discord-activity-dialog"/);
  assert.match(html, /id="discord-dialog-devices"/);
  assert.match(html, /id="discord-dialog-custom-status"/);
  assert.match(html, /id="discord-dialog-activities"/);
  assert.match(html, /id="discord-dialog-primary-progress"/);
  assert.match(html, /<details class="discord-dialog__history gi-rpc__history" id="gi-rpc-history">\s*<summary>/);
  assert.doesNotMatch(html.match(/<details class="discord-dialog__history[\s\S]*?<\/details>/)[0], /\sopen(?:\s|>)/);
  assert.doesNotMatch(html, /discord-dialog-history-toggle|discord-dialog-full-card/);
});

test('the Genshin-only navigation rail is removed while shared page tabs remain', () => {
  assert.doesNotMatch(html, /gi-subnav|subnav-hover-zone/);
  assert.doesNotMatch(core, /gi-subnav|subnav-hover-zone|setupMobileSubnavDrawer|setupSidebarScrollSpy/);
  assert.doesNotMatch(baseCss, /gi-subnav|subnav-hover-zone/);
  assert.doesNotMatch(genshinCss, /gi-subnav|subnav-hover-zone/);
  assert.match(html, /<nav class="nav__page-tabs" id="site-page-tabs"[\s\S]*?GENSHIN[\s\S]*?SKIRK[\s\S]*?ASTA[\s\S]*?DON TOLIVER[\s\S]*?ETHEREALMBER[\s\S]*?<\/nav>/);
  assert.match(html, /id="mobile-menu"[\s\S]*?Profile Card &amp; Stats[\s\S]*?Enka Live Party/);
  assert.match(core, /e\.target\.closest\('\.hero__cta a\[href\^="#"\], #mobile-menu a\[href\^="#"\]'\)/);
});

test('shared utilities stay in the lower-left corner across pages and only dock with the NITROUS menu', () => {
  const chrome = fs.readFileSync(path.join(root, 'js', 'chrome.js'), 'utf8');
  const nitrous = fs.readFileSync(path.join(root, 'js', 'nitrous.js'), 'utf8');

  assert.match(html, /id="site-quick-tools"[\s\S]*?id="theme-toggle-btn"[\s\S]*?id="sfx-toggle-btn"[\s\S]*?id="replay-loader-btn"/);
  assert.doesNotMatch(chrome, /gi-subnav|subnav-hover-zone|genshinDock/);
  assert.match(chrome, /if \(page === 'dontoliver' && dtDock\)/);
  assert.match(chrome, /dtDock\.appendChild\(quickTools\)/);
  assert.match(chrome, /document\.body\.insertBefore\(quickTools, dialog \|\| null\)/);
  assert.match(refinements, /\.site-quick-tools:not\(\.site-quick-tools--docked\)\s*\{[\s\S]*?left: max\(12px, env\(safe-area-inset-left, 0px\)\) !important/);
  assert.doesNotMatch(refinements, /gi-subnav-dockbar|gi-subnav__dockmenu/);
  assert.match(refinements, /html\[data-page="dontoliver"\] #dt-dock > #site-quick-tools/);
  assert.match(nitrous, /dockMenu\.setAttribute\('aria-label', next \? 'Close NITROUS quick menu'/);
  assert.match(nitrous, /document\.addEventListener\('pointerdown',[\s\S]*?closeDockMenu\(\)/);
});

test('Back to Top is shared, functional, and placed in the lower-right corner on every page', () => {
  const chrome = fs.readFileSync(path.join(root, 'js', 'chrome.js'), 'utf8');
  const buttonCount = (html.match(/id="back-to-top-fab"/g) || []).length;
  assert.equal(buttonCount, 1);
  assert.match(html, /id="back-to-top-progress"/);
  assert.match(chrome, /function initBackToTopControl\(\)/);
  assert.match(chrome, /window\.addEventListener\('scroll', update, \{ passive: true \}\)/);
  assert.match(chrome, /window\.scrollTo\(\{ top: 0, behavior: reduceMotion \? 'auto' : 'smooth' \}\)/);
  assert.match(chrome, /button\.tabIndex = visible \? 0 : -1/);
  assert.match(refinements, /html\[data-page\] \.btt-fab\s*\{[\s\S]*?left: auto !important;[\s\S]*?right: max\(12px, env\(safe-area-inset-right, 0px\)\) !important;[\s\S]*?bottom: max\(20px, calc\(env\(safe-area-inset-bottom, 0px\) \+ 16px\)\) !important/);
  assert.match(refinements, /@media \(min-width: 769px\)[\s\S]*?html\[data-page\] \.btt-fab\s*\{[\s\S]*?right: max\(20px, env\(safe-area-inset-right, 0px\)\) !important/);
});

test('NITROUS floating controls remain within safe-area lanes and yield the sprayer at compact widths', () => {
  const chrome = fs.readFileSync(path.join(root, 'js', 'chrome.js'), 'utf8');
  const hazmatTag = html.match(/<button id="dt-corner-hazmat"[^>]*>/);
  const dockStyles = refinements.slice(refinements.lastIndexOf('/* NITROUS keeps MENU'));

  assert.ok(hazmatTag, 'NITROUS spray control exists');
  assert.doesNotMatch(hazmatTag[0], /\bhidden\b/);
  assert.match(dockStyles, /--dt-dock-left: max\(16px, env\(safe-area-inset-left, 0px\)\)/);
  assert.match(dockStyles, /--dt-dock-bottom: max\(14px, calc\(env\(safe-area-inset-bottom, 0px\) \+ 10px\)\)/);
  assert.match(dockStyles, /html\[data-page="dontoliver"\] #dt-dock\s*\{[\s\S]*?left: var\(--dt-dock-left\) !important;[\s\S]*?max-width: calc\(100vw - 24px/);
  assert.match(dockStyles, /html\[data-page="dontoliver"\] #dt-menu-pop\s*\{[\s\S]*?bottom: calc\(var\(--dt-dock-bottom\) \+ 58px\)/);
  assert.match(fxCss, /@media \(max-width: 768px\)[\s\S]*?html\[data-page="dontoliver"\] #dt-corner-hazmat:not\(\[hidden\]\)\s*\{[\s\S]*?display: block !important/);
  assert.doesNotMatch(dockStyles, /#dt-corner-hazmat:not\(\[hidden\]\)\s*\{\s*display: none/);
  assert.match(dockStyles, /#dt-corner-hazmat\.is-aside:not\(\[hidden\]\)\s*\{[\s\S]*?opacity: \.18 !important/);
  assert.match(chrome, /sprayer\.classList\.toggle\('is-aside', isNitrousPage && visible\)/);
  assert.match(chrome, /new MutationObserver\(update\)/);
  assert.doesNotMatch(refinements, /@media \(min-width: 769px\) and \(max-width: 1023px\) \{\s*\}/);
});

test('Discord dialog is click/tap-only and has no legacy hover, pinned, or full-card action', () => {
  assert.match(html, /id="discord-activity-trigger"[^>]*aria-controls="discord-activity-dialog"/);
  assert.match(popover, /dialog\.showModal\(\)/);
  assert.match(popover, /triggers\.forEach\(\(node\) => node\.addEventListener\('click'/);
  assert.match(popover, /window\.addEventListener\('loxdpsy:discord-presence', acceptPresence\)/);
  assert.match(popover, /window\.addEventListener\('loxdpsy:discord-connection', acceptConnection\)/);
  assert.doesNotMatch(popover, /pointerenter|pointerleave|hoverOpenTimer|hoverCloseTimer|data-open-mode.*hover|pinned|syncFromLiveCard|fullCardLink/);
  assert.match(popover, /dialog\.addEventListener\('cancel'/);
  assert.match(popover, /event\.target === dialog/);
});

test('Discord presence and activity history run without the removed live card', () => {
  const history = fs.readFileSync(path.join(root, 'js', 'discord-activity-history.js'), 'utf8');
  assert.match(core, /function setupDiscordRpc\(\) \{[\s\S]*?const card = \$\('gi-rpc-card'\);[\s\S]*?const activityHistoryClient/);
  assert.doesNotMatch(core, /function setupDiscordRpc\(\) \{\s*const card = \$\('gi-rpc-card'\);\s*if \(!card\) return/);
  assert.match(core, /if \(card\) card\.setAttribute\('data-status'/);
  assert.match(core, /publishDiscordPresenceSnapshot\(d\)/);
  assert.match(core, /activityHistoryClient\.sync\(currentActivities\)/);
  assert.match(history, /getElementById\('gi-rpc-history'\)/);
  assert.match(history, /detailsEl\.addEventListener\('toggle'/);
  assert.match(history, /if \(detailsEl\.open[\s\S]*?load\(\)/);
});

test('Asta Unite artwork and merge interaction remain unchanged by the shared-control refinements', () => {
  const asta = fs.readFileSync(path.join(root, 'js', 'asta.js'), 'utf8');
  assert.match(html, /id="bc-unite-merge-btn"[^>]*data-bc-vis="unite"/);
  assert.match(html, /id="bc-unite-stage"/);
  assert.match(asta, /function triggerUniteMerge\(\)/);
  assert.match(asta, /triggerUniteMerge,/);
  assert.match(asta, /function selectVisual\(key\)/);
});

test('intro replay keeps each page loader and mobile shortcut on the shared action', () => {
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

test('Genshin clock readouts stay separated and shared labels have room to wrap', () => {
  assert.match(html, /tclock__readout--current/);
  assert.match(html, /tclock__readout--target/);
  assert.match(refinements, /\.hero__crest \.tclock\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.match(refinements, /@media \(min-width:\s*1200px\)[\s\S]*?\.hero__crest \.tclock__wheel/);
});

test('custom cursor stays visible generally but yields to the Discord popup native cursor', () => {
  assert.match(html, /id="gi-page-cursor"/);
  assert.match(refinements, /#gi-page-cursor\.gi-ptr\.is-visible\s*\{[\s\S]*?opacity:\s*1 !important/);
  assert.match(popover, /setDialogCursorMode\(true\)/);
  assert.match(popover, /setDialogCursorMode\(false\)/);
  assert.match(refinements, /html\.discord-activity-open #gi-page-cursor\s*\{[\s\S]*?display: none !important/);
  assert.match(refinements, /html\.discord-activity-open body \*,[\s\S]*?cursor: auto !important/);
  assert.match(refinements, /\.discord-dialog__activity-list\s*\{[\s\S]*?max-height: none !important;[\s\S]*?overflow: visible !important/);
  assert.match(fs.readFileSync(path.join(root, 'js', 'cursor.js'), 'utf8'), /root\.classList\.add\('gi-ptr-live'\)/);
});

test('compact topbar initializes at restored scroll and Don Toliver footer/legal contrast is improved', () => {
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
