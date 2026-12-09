const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const core = fs.readFileSync(path.join(__dirname, '..', 'js', 'core.js'), 'utf8');
const start = core.indexOf('  function setupFloatingTopbar() {');
const end = core.indexOf('\n  function setupGenshinSelects()', start);
assert.notEqual(start, -1, 'setupFloatingTopbar should remain in the shared core');
assert.notEqual(end, -1, 'setupFloatingTopbar should have a stable function boundary');
const setupSource = core.slice(start, end);

class MockClassList {
  constructor(node) { this.node = node; }
  values() { return new Set(String(this.node.className || '').split(/\s+/).filter(Boolean)); }
  add(name) { const values = this.values(); values.add(name); this.node.className = [...values].join(' '); }
  remove(name) { const values = this.values(); values.delete(name); this.node.className = [...values].join(' '); }
  contains(name) { return this.values().has(name); }
  toggle(name, force) {
    const shouldAdd = force === undefined ? !this.contains(name) : Boolean(force);
    if (shouldAdd) this.add(name); else this.remove(name);
    return shouldAdd;
  }
}

class MockElement {
  constructor(className = '', rect = null) {
    this.className = className;
    this.classList = new MockClassList(this);
    this.children = [];
    this.parentNode = null;
    this.listeners = new Map();
    this.rect = rect || { left: 0, right: 0, top: 0, bottom: 0 };
  }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  contains(node) { return node === this || this.children.some((child) => child.contains(node)); }
  querySelector(selector) {
    for (const child of this.children) {
      if (selector === '.nav__discord-btn' && child.classList.contains('nav__discord-btn')) return child;
      const nested = child.querySelector(selector);
      if (nested) return nested;
    }
    return null;
  }
  addEventListener(type, callback) {
    const callbacks = this.listeners.get(type) || [];
    callbacks.push(callback);
    this.listeners.set(type, callbacks);
  }
  dispatch(type, details = {}) {
    const event = { type, target: this, ...details };
    (this.listeners.get(type) || []).forEach((callback) => callback(event));
    return event;
  }
  getBoundingClientRect() { return this.rect; }
}

class MockWindow {
  constructor() {
    this.scrollY = 200;
    this.pageYOffset = 200;
    this.innerWidth = 1280;
    this.listeners = new Map();
  }
  matchMedia(query) { return { matches: query === '(min-width: 769px)' }; }
  addEventListener(type, callback) {
    const callbacks = this.listeners.get(type) || [];
    callbacks.push(callback);
    this.listeners.set(type, callbacks);
  }
  dispatch(type, details = {}) {
    const event = { type, ...details };
    (this.listeners.get(type) || []).forEach((callback) => callback(event));
    return event;
  }
}

function buildTopbar() {
  const nav = new MockElement();
  const trigger = new MockElement('nav__discord-btn', { left: 800, right: 980, top: 10, bottom: 42 });
  const art = new MockElement('nav__discord-thumb');
  const activity = new MockElement('nav__discord-activity');
  const activityCopy = new MockElement('nav__discord-activity-copy');
  activity.appendChild(activityCopy);
  trigger.appendChild(art);
  trigger.appendChild(activity);
  nav.appendChild(trigger);
  const brand = nav.appendChild(new MockElement('brand'));
  const zone = new MockElement();
  const window = new MockWindow();
  const ids = new Map([
    ['site-nav', nav],
    ['nav-hover-zone', zone],
    ['discord-activity-trigger', trigger]
  ]);
  let timerId = 0;
  const timers = new Map();
  const context = vm.createContext({
    $, window,
    setTimeout(callback) { timerId += 1; timers.set(timerId, callback); return timerId; },
    clearTimeout(id) { timers.delete(id); }
  });
  function $(id) { return ids.get(id) || null; }
  vm.runInContext(setupSource + '\nsetupFloatingTopbar();', context, { filename: 'setupFloatingTopbar.test.js' });
  return { nav, trigger, activityCopy, brand, zone, window, timers };
}

test('Discord hover, focus, and activation target the launcher without peeking the whole topbar', () => {
  const { nav, trigger, activityCopy, brand, zone, window } = buildTopbar();
  assert.equal(nav.classList.contains('is-compact'), true, 'the harness starts in the scrolled compact state');

  zone.dispatch('pointerenter', { clientX: 900, clientY: 44 });
  window.dispatch('mousemove', { clientX: 900, clientY: 44 });
  assert.equal(nav.classList.contains('is-peek'), false, 'the top-edge peek zone should not expand while approaching the Discord control');
  window.dispatch('mousemove', { clientX: 900, clientY: 66 });
  assert.equal(nav.classList.contains('is-peek'), false, 'the approach lane covers the threshold that previously caused the minimized bar to flicker');

  nav.dispatch('pointerover', {
    target: new MockElement('nav-gap'), pointerType: 'mouse', clientX: 790, clientY: 20
  });
  assert.equal(nav.classList.contains('is-discord-target'), true, 'the approach corridor catches the nav gap just before the launcher');
  assert.equal(nav.classList.contains('is-peek'), false, 'crossing the capsule toward Discord never peeks the rest of the nav');
  nav.dispatch('pointerleave');
  nav.dispatch('pointerover', {
    target: new MockElement('nav-approach'), pointerType: 'mouse', clientX: 900, clientY: 66
  });
  assert.equal(nav.classList.contains('is-discord-target'), true, 'the pointer remains in the Discord approach lane before it reaches the chip');
  assert.equal(nav.classList.contains('is-peek'), false, 'approaching from below cannot trigger the edge-peek flicker');
  nav.dispatch('pointerleave');

  nav.dispatch('pointerover', { target: activityCopy, pointerType: 'touch' });
  assert.equal(nav.classList.contains('is-discord-target'), true, 'touch is tracked so the whole topbar stays compact');
  assert.equal(nav.classList.contains('is-compact'), true, 'touching the activity never clears the minimized state');
  assert.equal(nav.classList.contains('is-discord-preview'), false, 'the activity capsule does not grow to show a preview');
  assert.equal(nav.classList.contains('is-peek'), false, 'touching the activity must not maximize the header');
  nav.dispatch('pointerdown', { target: trigger, pointerType: 'touch' });
  assert.equal(nav.classList.contains('is-discord-target'), true);
  assert.equal(nav.classList.contains('is-compact'), true);
  assert.equal(nav.classList.contains('is-discord-preview'), false);
  assert.equal(nav.classList.contains('is-peek'), false, 'tap activation keeps the compact button hit target stable');
  nav.dispatch('focusin', { target: trigger });
  assert.equal(nav.classList.contains('is-discord-preview'), false, 'touch focus does not resize the button mid-tap');
  nav.dispatch('focusout', { target: trigger, relatedTarget: new MockElement('dialog-close') });
  nav.dispatch('pointerleave');

  nav.dispatch('pointerover', { target: activityCopy, pointerType: 'mouse' });
  assert.equal(nav.classList.contains('is-discord-target'), true);
  assert.equal(nav.classList.contains('is-compact'), true, 'mouse hover keeps the minimized header state');
  assert.equal(nav.classList.contains('is-discord-preview'), false, 'hover cannot expand the activity capsule into a preview');
  assert.equal(nav.classList.contains('is-peek'), false, 'hovering Discord must not open the rest of the header');
  window.dispatch('mousemove', { clientX: 900, clientY: 20 });
  assert.equal(nav.classList.contains('is-peek'), false, 'top-edge mouse tracking must respect the Discord target');

  nav.dispatch('pointerdown', { target: trigger, pointerType: 'mouse' });
  assert.equal(nav.classList.contains('is-peek'), false, 'clicking the launcher must not maximize the topbar');
  nav.dispatch('focusin', { target: trigger });
  assert.equal(nav.classList.contains('is-discord-target'), true);
  assert.equal(nav.classList.contains('is-peek'), false, 'keyboard focus on the launcher must not maximize the topbar');

  nav.dispatch('pointerover', { target: brand });
  assert.equal(nav.classList.contains('is-discord-target'), true, 'focused Discord stays targeted until focus moves');
  assert.equal(nav.classList.contains('is-peek'), false);
  nav.dispatch('focusout', { target: trigger, relatedTarget: brand });
  nav.dispatch('focusin', { target: brand });
  assert.equal(nav.classList.contains('is-discord-target'), false);
  assert.equal(nav.classList.contains('is-peek'), true, 'other header controls still intentionally expand the compact topbar');
  nav.dispatch('pointerover', { target: trigger });
  assert.equal(nav.classList.contains('is-discord-target'), false, 'a focused non-Discord nav control keeps normal expanded navigation behavior');
  assert.equal(nav.classList.contains('is-peek'), true);
});
