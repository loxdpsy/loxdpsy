const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'paimon-loader.js'), 'utf8');

class MockClassList {
  constructor(initial = '') { this.values = new Set(String(initial).split(/\s+/).filter(Boolean)); }
  add(...names) { names.forEach((name) => this.values.add(name)); }
  remove(...names) { names.forEach((name) => this.values.delete(name)); }
  contains(name) { return this.values.has(name); }
  toggle(name, force) {
    const add = force === undefined ? !this.values.has(name) : Boolean(force);
    if (add) this.values.add(name); else this.values.delete(name);
    return add;
  }
}

class MockNode extends EventTarget {
  constructor(attrs = {}) {
    super();
    this.attributes = new Map(Object.entries(attrs).map(([key, value]) => [key, String(value)]));
    this.classList = new MockClassList(this.attributes.get('class') || '');
    this.style = {};
    this.hidden = false;
    this.textContent = '';
    this.focused = false;
  }
  setAttribute(name, value) {
    this.attributes.set(name, String(value));
    if (name === 'class') this.classList = new MockClassList(value);
    if (name === 'hidden') this.hidden = true;
  }
  getAttribute(name) { return this.attributes.has(name) ? this.attributes.get(name) : null; }
  removeAttribute(name) {
    this.attributes.delete(name);
    if (name === 'hidden') this.hidden = false;
  }
  querySelectorAll(selector) { return selector === '.paimon-el-wrap' ? this.elements || [] : []; }
  focus() { this.focused = true; }
}

function buildHarness({ page = 'genshin', loading = true } = {}) {
  const ids = new Map();
  const add = (id, node = new MockNode()) => { ids.set(id, node); return node; };
  const root = add('root', new MockNode({ class: loading ? 'is-loading' : '' }));
  root.setAttribute('data-page', page);
  root.setAttribute('data-init-page', page);

  const overlay = add('paimon-loader', new MockNode({ 'aria-hidden': 'true' }));
  overlay.elements = Array.from({ length: 7 }, () => new MockNode());
  const fill = add('paimon-bar-fill');
  const pct = add('paimon-pct');
  const tip = add('paimon-tip');
  const skip = add('paimon-skip-btn');
  const tap = add('paimon-tap-btn');
  const quote = add('paimon-loader-quote');
  const quoteText = add('paimon-loader-quote-text');
  add('paimon-lore-title');
  add('paimon-lore-text');

  const document = new EventTarget();
  document.documentElement = root;
  document.body = new MockNode();
  document.getElementById = (id) => ids.get(id) || null;
  const timers = new Map();
  const intervals = new Map();
  let nextTimer = 1;
  let nextInterval = 1;
  const calls = { enter: 0, ticks: [], stopped: 0, voices: [] };
  const window = {
    matchMedia: () => ({ matches: false }),
    setTimeout(callback, delay) { const id = nextTimer++; timers.set(id, { callback, delay }); return id; },
    clearTimeout(id) { timers.delete(id); },
    setInterval(callback, delay) { const id = nextInterval++; intervals.set(id, { callback, delay }); return id; },
    clearInterval(id) { intervals.delete(id); },
    GenshinSFX: {
      enter() { calls.enter += 1; },
      elementTick(index) { calls.ticks.push(index); }
    },
    __giStopPaimonAudio(hide) { calls.stopped += Number(Boolean(hide)); },
    __giPlayPaimonVoice(mode, options) {
      calls.voices.push({ mode, options });
      return { line: 'Traveler, you\'re here!' };
    }
  };
  const context = vm.createContext({ window, document, console });
  vm.runInContext(source, context, { filename: 'paimon-loader.js' });
  return { calls, ids, intervals, overlay, pct, quote, quoteText, root, skip, tap, timers, window };
}

test('the Genshin boot state starts the Paimon loader and Quick Enter closes it cleanly', () => {
  const { calls, ids, intervals, overlay, pct, root, skip } = buildHarness();

  assert.equal(root.classList.contains('is-loading'), true);
  assert.equal(overlay.getAttribute('aria-hidden'), null);
  assert.equal(overlay.hidden, false);
  assert.equal(pct.textContent, '6%');
  assert.equal(intervals.size, 1);
  assert.equal(calls.voices.length, 0, 'the initial loader does not autoplay a voice line');

  skip.dispatchEvent(new Event('click', { cancelable: true }));
  assert.equal(root.classList.contains('is-loading'), false);
  assert.equal(overlay.getAttribute('aria-hidden'), 'true');
  assert.equal(overlay.classList.contains('is-leaving'), true);
  assert.equal(calls.enter, 1);
  assert.equal(calls.voices.length, 1, 'manual enter plays a Paimon greeting');
  assert.equal(calls.voices[0].mode, 'greet');
  assert.equal(ids.get('paimon-pct').textContent, '100%');
});

test('the shared replay action restarts the loader, plays its greeting, and avoids a duplicate on enter', () => {
  const { calls, overlay, pct, quote, quoteText, root, tap, window } = buildHarness({ loading: false });

  assert.equal(typeof window.__giReplayPaimonLoader, 'function');
  assert.equal(window.__giReplayPaimonLoader(), true);
  assert.equal(root.classList.contains('is-loading'), true);
  assert.equal(overlay.getAttribute('aria-hidden'), null);
  assert.equal(pct.textContent, '6%');
  assert.equal(calls.stopped, 1);
  assert.equal(calls.enter, 1);
  assert.equal(calls.voices.length, 1);
  assert.equal(calls.voices[0].mode, 'greet');
  assert.equal(calls.voices[0].options.showToast, false);
  assert.equal(quote.classList.contains('is-visible'), true);
  assert.equal(quoteText.textContent, "Traveler, you're here!");

  tap.dispatchEvent(new Event('click', { cancelable: true }));
  assert.equal(root.classList.contains('is-loading'), false);
  assert.equal(calls.voices.length, 1, 'the greeting already playing inside the loader is not replayed');
  assert.equal(calls.enter, 2);
});

test('return-to-Genshin transition restores the loader under a quick-switch veil', () => {
  const { intervals, overlay, root, timers, window } = buildHarness({ page: 'skirk', loading: false });
  let swapped = 0;

  assert.equal(window.__giPlayPaimonTransition(() => { swapped += 1; }), true);
  assert.equal(root.classList.contains('is-loading'), true);
  assert.equal(overlay.classList.contains('is-quick-switch'), true);
  assert.equal(intervals.size, 1);
  assert.equal([...timers.values()].some(({ delay }) => delay === 440), true);
  assert.equal([...timers.values()].some(({ delay }) => delay === 1480), true);
  assert.equal(swapped, 0);
});
