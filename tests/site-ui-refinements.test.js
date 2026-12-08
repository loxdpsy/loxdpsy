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
const paimonLoader = fs.readFileSync(path.join(root, 'js', 'paimon-loader.js'), 'utf8');
const core = fs.readFileSync(path.join(root, 'js', 'core.js'), 'utf8');

function cssBlock(selector) {
  const start = refinements.indexOf(selector + ' {');
  assert.notEqual(start, -1, `Missing CSS theme rule: ${selector}`);
  const open = refinements.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < refinements.length; i += 1) {
    if (refinements[i] === '{') depth += 1;
    if (refinements[i] === '}' && --depth === 0) return refinements.slice(open + 1, i);
  }
  assert.fail(`Unclosed CSS theme rule: ${selector}`);
}

function cssToken(block, name) {
  const match = block.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})\\s*;`, 'i'));
  assert.ok(match, `Expected hex theme token --${name}`);
  return match[1];
}

function contrastRatio(foreground, background) {
  const luminance = (hex) => {
    const channels = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
    const [r, g, b] = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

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

test('global Discord dialog restores the former profile details beside the live activity and keeps history collapsed', () => {
  const dialogStart = html.indexOf('<dialog class="discord-activity-dialog" id="discord-activity-dialog"');
  const dialogEnd = html.indexOf('</dialog>', dialogStart);
  const dialog = html.slice(dialogStart, dialogEnd);

  assert.doesNotMatch(html, /id="gi-rpc-card"/);
  assert.match(html, /id="discord-activity-trigger"[^>]*aria-haspopup="dialog"/);
  assert.match(html, /id="discord-activity-trigger"[^>]*aria-controls="discord-activity-dialog"/);
  assert.match(dialog, /class="discord-dialog__panel gi-rpc"/);
  for (const id of [
    'discord-dialog-profile-card', 'discord-dialog-title', 'gi-rpc-main-avatar', 'gi-rpc-bio', 'gi-rpc-local-time',
    'gi-rpc-views-count', 'gi-rpc-socials', 'gi-rpc-ws-pill', 'gi-rpc-status-dot',
    'discord-dialog-avatar', 'discord-dialog-devices', 'discord-dialog-custom-status',
    'discord-dialog-activities', 'discord-dialog-primary-progress'
  ]) assert.match(dialog, new RegExp(`id="${id}"`), `${id} stays in the shared dialog`);
  assert.match(dialog, /aria-label="Discord profile"/);
  assert.match(dialog, /aria-label="Live Discord activity"/);
  assert.match(dialog, /<details class="discord-dialog__history gi-rpc__history" id="gi-rpc-history">\s*<summary>/);
  assert.doesNotMatch(dialog.match(/<details class="discord-dialog__history[\s\S]*?<\/details>/)[0], /\sopen(?:\s|>)/);
  assert.doesNotMatch(html, /discord-dialog-history-toggle|discord-dialog-full-card/);

  assert.match(core, /const card = \$\('gi-rpc-card'\) \|\| \$\('discord-dialog-profile-card'\)/);
  assert.match(core, /const dcAva = \$\('gi-rpc-dc-avatar'\) \|\| \$\('discord-dialog-avatar'\)/);
  assert.match(core, /const devEl = \$\('gi-rpc-devices'\) \|\| \$\('discord-dialog-devices'\)/);
  assert.match(core, /const actTitleEl = \$\('gi-rpc-act-title'\) \|\| \$\('discord-dialog-activity-title'\)/);
  assert.match(core, /const displayEl = \$\('gi-rpc-display'\) \|\| \$\('discord-dialog-title'\)/);
  assert.match(popover, /window\.addEventListener\('loxdpsy:discord-presence', acceptPresence\)/);
  const dialogStyles = refinements.slice(refinements.indexOf('/* Restored RPC profile, paired'));
  assert.match(dialogStyles, /\.discord-dialog__layout\s*\{[\s\S]*?grid-template-columns: minmax\(0, \.88fr\) 14px minmax\(0, 1\.12fr\)/);
  assert.match(dialogStyles, /@media \(max-width: 820px\)[\s\S]*?\.discord-dialog__layout\s*\{[\s\S]*?grid-template-columns: minmax\(0, 1fr\)/);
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

test('Discord dialog follows each page theme, keeps readable contrast, and preserves the top-layer cursor', () => {
  const pages = ['genshin', 'skirk', 'asta', 'dontoliver', 'etherealmber'];
  for (const page of pages) {
    assert.match(refinements, new RegExp(`html\\[data-page="${page}"\\]`), `${page} has its own activity palette`);
    assert.match(refinements, new RegExp(`html\\[data-page="${page}"\\]\\[data-theme="dawn"\\]`), `${page} has a dedicated Dawn palette`);
  }

  const palettes = {
    'Genshin Night': cssBlock('html[data-page="genshin"]'),
    'Genshin Dawn': cssBlock('html[data-page="genshin"][data-theme="dawn"]'),
    'Skirk Void': cssBlock('html[data-page="skirk"]'),
    'Skirk Frost': cssBlock('html[data-page="skirk"][data-theme="dawn"]'),
    'Asta Grimoire': cssBlock('html[data-page="asta"]'),
    'Asta Manga': cssBlock('html[data-page="asta"][data-theme="dawn"]'),
    'Don Garage': cssBlock('html[data-page="dontoliver"]'),
    'Don Studio': cssBlock('html[data-page="dontoliver"][data-theme="dawn"]'),
    'Etherealmber Noir': cssBlock('html[data-page="etherealmber"]'),
    'Etherealmber Light': cssBlock('html[data-page="etherealmber"][data-theme="dawn"]'),
  };
  for (const [name, palette] of Object.entries(palettes)) {
    const primary = contrastRatio(cssToken(palette, 'activity-ink'), cssToken(palette, 'activity-surface'));
    const secondary = contrastRatio(cssToken(palette, 'activity-muted'), cssToken(palette, 'activity-raised'));
    const accent = contrastRatio(cssToken(palette, 'activity-accent'), cssToken(palette, 'activity-raised'));
    const secondaryAccent = contrastRatio(cssToken(palette, 'activity-accent-2'), cssToken(palette, 'activity-raised'));
    assert.ok(primary >= 7, `${name} primary contrast ${primary.toFixed(2)}:1 should exceed WCAG AAA for normal text`);
    assert.ok(secondary >= 4.5, `${name} secondary contrast ${secondary.toFixed(2)}:1 should exceed WCAG AA for normal text`);
    assert.ok(accent >= 4.5, `${name} accent contrast ${accent.toFixed(2)}:1 should exceed WCAG AA for normal text`);
    assert.ok(secondaryAccent >= 4.5, `${name} secondary accent contrast ${secondaryAccent.toFixed(2)}:1 should exceed WCAG AA for normal text`);
  }

  assert.match(refinements, /\.discord-dialog__panel\.gi-rpc\s*\{[\s\S]*?background: var\(--activity-surface\) !important/);
  assert.match(refinements, /\.discord-dialog__layout \.gi-rpc__presence\s*\{[\s\S]*?color-mix\(in srgb, var\(--activity-surface\)/);
  assert.match(refinements, /\.discord-activity-dialog \.discord-dialog__panel\.gi-rpc\s*\{[^}]*background:\s*var\(--activity-panel-bg\) !important/s);
  assert.match(refinements, /\.discord-activity-dialog \.discord-dialog__panel\.gi-rpc\s*\{[^}]*color:\s*var\(--activity-ink\) !important/s);
  assert.match(refinements, /\.discord-activity-dialog \.discord-dialog__layout \.gi-rpc__presence\s*\{[^}]*background:\s*var\(--activity-presence-bg\) !important/s);
  assert.match(refinements, /\.discord-activity-dialog \.discord-dialog__panel\.gi-rpc \.gi-rpc__history-item\s*\{[^}]*background:\s*var\(--activity-raised\) !important/s);
  assert.match(refinements, /\.discord-activity-dialog \.discord-dialog__panel\.gi-rpc \.gi-rpc__act-eyebrow\s*\{[^}]*color:\s*var\(--activity-accent\) !important/s);
  assert.doesNotMatch(refinements, /\.discord-activity-dialog \.discord-dialog__panel\.gi-rpc \.gi-rpc__act-eyebrow\s*\{[^}]*background-color:/s);
  assert.match(refinements, /\.discord-activity-dialog \.discord-dialog__layout \.gi-rpc__status-dot\s*\{[^}]*border-color:\s*var\(--activity-surface\) !important/s);
  assert.match(refinements, /\.discord-activity-dialog \.discord-dialog__panel\.gi-rpc \.gi-rpc__history-status\[data-state="unavailable"\]\s*\{[^}]*var\(--activity-dnd-ink\)/s);
  assert.match(refinements, /\.discord-activity-dialog\[open\] > #gi-page-cursor/);
  assert.match(popover, /dialog\.appendChild\(cursor\)/);
  assert.match(popover, /document\.body\.appendChild\(cursor\)/);
  assert.doesNotMatch(refinements, /html\.discord-activity-open #gi-page-cursor\s*\{[\s\S]*?display: none/);
  assert.doesNotMatch(refinements, /discord-activity-open body \*[^\{]*\{\s*cursor: auto !important/);
});

test('Discord presence and activity history run without the removed live card', () => {
  const history = fs.readFileSync(path.join(root, 'js', 'discord-activity-history.js'), 'utf8');
  assert.match(core, /function setupDiscordRpc\(\) \{[\s\S]*?const card = \$\('gi-rpc-card'\) \|\| \$\('discord-dialog-profile-card'\);[\s\S]*?const activityHistoryClient/);
  assert.doesNotMatch(core, /function setupDiscordRpc\(\) \{\s*const card = \$\('gi-rpc-card'\);\s*if \(!card\) return/);
  assert.match(core, /if \(card\) card\.setAttribute\('data-status'/);
  assert.match(core, /publishDiscordPresenceSnapshot\(d\)/);
  assert.match(core, /activityHistoryClient\.sync\(currentActivities\)/);
  assert.match(history, /getElementById\('gi-rpc-history'\)/);
  assert.match(history, /detailsEl\.addEventListener\('toggle'/);
  assert.match(history, /if \(detailsEl\.open[\s\S]*?load\(\)/);
});

test('Asta visual switcher removes the Unite merge pill and its dedicated stage', () => {
  const asta = fs.readFileSync(path.join(root, 'js', 'asta.js'), 'utf8');
  assert.doesNotMatch(html, /bc-unite-pill|bc-unite-merge-btn|bc-unite-stage/);
  assert.doesNotMatch(asta, /triggerUniteMerge|bc-unite-merge-btn|bc-unite-stage/);
  assert.match(html, /data-bc-vis="asta"/);
  assert.match(html, /data-bc-vis="liebe"/);
  assert.match(asta, /document\.querySelectorAll\('\.bc-vis-dot\[data-bc-vis\]'\)/);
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
  assert.match(html, /js\/paimon-loader\.js\?v=1/);
  assert.match(html, /if \(page === 'genshin' && !reduceMotion\) root\.classList\.add\('is-loading'\)/);
  assert.match(core, /return window\.__giReplayPaimonLoader\(\)/);
  assert.match(core, /target === 'genshin'[\s\S]*?window\.__giPlayPaimonTransition/);
  assert.match(paimonLoader, /window\.__giReplayPaimonLoader = replayLoader/);
  assert.match(paimonLoader, /root\.classList\.contains\('is-loading'\)[\s\S]*?startLoader\(\)/);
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

test('custom cursor stays visible and is reparented into the Discord modal top layer', () => {
  assert.match(html, /id="gi-page-cursor"/);
  assert.match(refinements, /#gi-page-cursor\.gi-ptr\.is-visible\s*\{[\s\S]*?opacity:\s*1 !important/);
  assert.match(popover, /setDialogCursorMode\(true\)/);
  assert.match(popover, /setDialogCursorMode\(false\)/);
  assert.match(popover, /dialog\.appendChild\(cursor\)/);
  assert.match(popover, /document\.body\.appendChild\(cursor\)/);
  assert.match(refinements, /\.discord-activity-dialog\[open\] > #gi-page-cursor/);
  assert.match(fs.readFileSync(path.join(root, 'js', 'cursor.js'), 'utf8'), /dialog\.appendChild\(wrap\)/);
  assert.doesNotMatch(refinements, /html\.discord-activity-open #gi-page-cursor\s*\{[\s\S]*?display: none !important/);
  assert.doesNotMatch(refinements, /html\.discord-activity-open body \*,[\s\S]*?cursor: auto !important/);
  assert.match(refinements, /\.discord-dialog__activity-list\s*\{[\s\S]*?max-height: none !important;[\s\S]*?overflow: visible !important/);
  assert.match(fs.readFileSync(path.join(root, 'js', 'cursor.js'), 'utf8'), /root\.classList\.add\('gi-ptr-live'\)/);
});

test('compact desktop header retains a compact Discord launcher without clipping live activity text', () => {
  const compact = refinements.slice(refinements.lastIndexOf('/* Compact desktop topbar:'));
  assert.match(compact, /\.nav__page-tabs\s*\{[\s\S]*?width: 0 !important;[\s\S]*?max-width: 0 !important/);
  assert.match(compact, /\.burger\s*\{\s*display: none !important/);
  assert.match(compact, /\.nav__discord-btn\.has-activity\s*\{[\s\S]*?width: 34px !important;[\s\S]*?max-width: 34px !important;[\s\S]*?flex: 0 0 34px !important/);
  assert.match(compact, /\.nav__discord-btn\.has-activity \.nav__discord-activity\s*\{\s*display: none !important/);
  assert.match(compact, /\.nav__discord-dot\s*\{[\s\S]*?position: absolute !important/);
  assert.match(popover, /node\.classList\.toggle\('has-activity', Boolean\(statusAndActivity\)\)/);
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
