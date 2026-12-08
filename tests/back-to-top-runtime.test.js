const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const chromeSource = fs.readFileSync(path.join(__dirname, '..', 'js', 'chrome.js'), 'utf8');
const blockStart = chromeSource.indexOf('(function initBackToTopControl() {');
const blockEnd = chromeSource.indexOf('})();', blockStart) + 5;
assert.ok(blockStart >= 0 && blockEnd > blockStart, 'Back to Top runtime block is present');
const source = chromeSource.slice(blockStart, blockEnd);

class MockButton extends EventTarget {
  constructor() {
    super();
    this.attributes = new Map();
    this.tabIndex = -1;
    this.classes = new Set();
    this.classList = {
      toggle: (name, force) => {
        const next = force === undefined ? !this.classes.has(name) : Boolean(force);
        if (next) this.classes.add(name); else this.classes.delete(name);
        return next;
      },
      contains: (name) => this.classes.has(name)
    };
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) || null; }
}

class MockMutationObserver {
  constructor(callback) { this.callback = callback; }
  observe(target) {
    if (!target.mutationObservers) target.mutationObservers = [];
    target.mutationObservers.push(this);
  }
}

function buildHarness(initialPage = 'genshin') {
  const button = new MockButton();
  const sprayer = new MockButton();
  const progress = { style: {} };
  const root = new MockButton();
  Object.assign(root, { clientHeight: 800, scrollHeight: 2000, scrollTop: 0, mutationObservers: [] });
  root.setAttribute('data-page', initialPage);
  const setRootAttribute = root.setAttribute.bind(root);
  root.setAttribute = (name, value) => {
    setRootAttribute(name, value);
    if (name === 'data-page') root.mutationObservers.forEach((observer) => observer.callback([]));
  };
  const document = {
    getElementById(id) {
      if (id === 'back-to-top-fab') return button;
      if (id === 'back-to-top-progress') return progress;
      if (id === 'dt-corner-hazmat') return sprayer;
      return null;
    },
    documentElement: root,
    body: { scrollHeight: 2000, scrollTop: 0 }
  };
  const window = new EventTarget();
  window.innerHeight = 800;
  window.scrollY = 0;
  window.reduceMotion = false;
  window.matchMedia = () => ({ matches: window.reduceMotion });
  window.scrollTo = (options) => { window.lastScroll = options; };
  vm.runInNewContext(source, { document, window, MutationObserver: MockMutationObserver }, { filename: 'chrome-back-to-top.js' });
  return { button, progress, sprayer, root, window };
}

test('the NITROUS spray cutout yields to Back to Top and follows page changes', () => {
  const { button, sprayer, root, window } = buildHarness('dontoliver');
  assert.equal(sprayer.classList.contains('is-aside'), false);

  window.scrollY = 900;
  window.dispatchEvent(new Event('scroll'));
  assert.equal(button.classList.contains('is-visible'), true);
  assert.equal(sprayer.classList.contains('is-aside'), true);

  root.setAttribute('data-page', 'genshin');
  assert.equal(sprayer.classList.contains('is-aside'), false);
  root.setAttribute('data-page', 'dontoliver');
  assert.equal(sprayer.classList.contains('is-aside'), true);

  window.scrollY = 0;
  window.dispatchEvent(new Event('scroll'));
  assert.equal(button.classList.contains('is-visible'), false);
  assert.equal(sprayer.classList.contains('is-aside'), false);
});

test('Back to Top visibility, progress ring, accessibility, and reduced-motion scrolling stay synchronized', () => {
  const { button, progress, window } = buildHarness();

  assert.equal(button.classList.contains('is-visible'), false);
  assert.equal(button.getAttribute('aria-hidden'), 'true');
  assert.equal(button.tabIndex, -1);
  assert.ok(Number(progress.style.strokeDashoffset) > 131.9);

  window.scrollY = 900;
  window.dispatchEvent(new Event('scroll'));
  assert.equal(button.classList.contains('is-visible'), true);
  assert.equal(button.getAttribute('aria-hidden'), 'false');
  assert.equal(button.tabIndex, 0);
  assert.ok(Math.abs(Number(progress.style.strokeDashoffset) - (2 * Math.PI * 21 * .25)) < .01);

  button.dispatchEvent(new Event('click'));
  assert.equal(window.lastScroll.top, 0);
  assert.equal(window.lastScroll.behavior, 'smooth');
  window.reduceMotion = true;
  button.dispatchEvent(new Event('click'));
  assert.equal(window.lastScroll.top, 0);
  assert.equal(window.lastScroll.behavior, 'auto');

  window.scrollY = 0;
  window.dispatchEvent(new Event('scroll'));
  assert.equal(button.classList.contains('is-visible'), false);
  assert.equal(button.tabIndex, -1);
});
