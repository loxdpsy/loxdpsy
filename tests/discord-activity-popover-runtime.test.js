const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'discord-activity-popover.js'), 'utf8');

class MockClassList {
  constructor(node) { this.node = node; }
  values() { return new Set(String(this.node.className || '').split(/\s+/).filter(Boolean)); }
  add(name) { const s = this.values(); s.add(name); this.node.className = [...s].join(' '); }
  remove(...names) { const s = this.values(); names.forEach((name) => s.delete(name)); this.node.className = [...s].join(' '); }
  contains(name) { return this.values().has(name); }
  toggle(name, force) {
    const shouldAdd = force === undefined ? !this.contains(name) : Boolean(force);
    if (shouldAdd) this.add(name); else this.remove(name);
    return shouldAdd;
  }
}

class MockNode extends EventTarget {
  constructor(tagName = 'div', attrs = {}) {
    super();
    this.tagName = tagName.toUpperCase();
    this.attributes = new Map(Object.entries(attrs).map(([key, value]) => [key, String(value)]));
    this.children = [];
    this.parentNode = null;
    this.className = this.attributes.get('class') || '';
    this.classList = new MockClassList(this);
    this.style = {};
    this._textContent = '';
    this.hidden = Object.prototype.hasOwnProperty.call(attrs, 'hidden');
    this.open = false;
    this.isConnected = true;
    this.currentSrc = '';
    this.src = attrs.src || '';
  }
  get textContent() {
    if (this.children.length) return this.children.map((child) => child.textContent || '').join('');
    return this._textContent;
  }
  set textContent(value) {
    this._textContent = String(value);
    this.children.forEach((child) => { child.parentNode = null; });
    this.children = [];
  }
  setAttribute(name, value) {
    this.attributes.set(name, String(value));
    if (name === 'class') this.className = String(value);
    if (name === 'hidden') this.hidden = true;
  }
  getAttribute(name) { return this.attributes.has(name) ? this.attributes.get(name) : null; }
  removeAttribute(name) {
    this.attributes.delete(name);
    if (name === 'hidden') this.hidden = false;
  }
  appendChild(child) {
    if (child.parentNode && Array.isArray(child.parentNode.children)) {
      const oldIndex = child.parentNode.children.indexOf(child);
      if (oldIndex >= 0) child.parentNode.children.splice(oldIndex, 1);
    }
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  replaceChildren(...children) {
    this.children.forEach((child) => { child.parentNode = null; });
    this.children = [];
    children.forEach((child) => this.appendChild(child));
  }
  contains(node) { return node === this || this.children.some((child) => child.contains && child.contains(node)); }
  querySelector(selector) {
    if (selector === '.discord-dialog__panel' && this.panel) return this.panel;
    for (const child of this.children) {
      if (selector.startsWith('.') && child.classList.contains(selector.slice(1))) return child;
      const nested = child.querySelector && child.querySelector(selector);
      if (nested) return nested;
    }
    return null;
  }
  querySelectorAll(selector) {
    const matches = [];
    const className = selector.startsWith('.') ? selector.slice(1) : '';
    const visit = (node) => node.children.forEach((child) => {
      if (className && child.classList.contains(className)) matches.push(child);
      visit(child);
    });
    visit(this);
    return matches;
  }
  focus() { this.focused = true; }
  scrollIntoView(options) { this.scrolledIntoView = true; this.scrollOptions = options; }
  show() { this.open = true; }
  showModal() { this.open = true; }
  close() { this.open = false; }
}

function buildHarness() {
  const ids = new Map();
  let clockNow = Date.now();
  class HarnessDate extends Date { static now() { return clockNow; } }
  const intervalCallbacks = [];
  const timeoutCallbacks = new Map();
  let timeoutId = 0;
  const runTimeout = (id) => {
    const entry = timeoutCallbacks.get(id);
    if (!entry) return;
    timeoutCallbacks.delete(id);
    entry.callback();
  };
  const setTime = (value) => { clockNow = Number(value); };
  const add = (id, tag, attrs = {}) => {
    const node = new MockNode(tag, attrs);
    ids.set(id, node);
    return node;
  };
  const headerTrigger = add('discord-activity-trigger', 'button');
  const triggerArt = add('nav-discord-art', 'img', { class: 'nav__discord-thumb', hidden: '' });
  headerTrigger.appendChild(triggerArt);
  headerTrigger.appendChild(new MockNode('svg'));
  headerTrigger.appendChild(new MockNode('span', { class: 'nav__discord-label' }));
  const triggerDetails = new MockNode('span', { class: 'nav__discord-details' });
  const triggerActivity = add('nav-discord-activity', 'span', { class: 'nav__discord-activity', hidden: '' });
  const activityTrack = new MockNode('span', { class: 'nav__discord-activity-track' });
  activityTrack.appendChild(new MockNode('span', { class: 'nav__discord-activity-copy' }));
  activityTrack.appendChild(new MockNode('span', { class: 'nav__discord-activity-copy', 'aria-hidden': 'true' }));
  triggerActivity.appendChild(activityTrack);
  triggerDetails.appendChild(triggerActivity);
  const triggerPlayer = add('nav-discord-player', 'span', { class: 'nav__discord-player', hidden: '', 'aria-hidden': 'true' });
  add('nav-discord-player-current', 'span');
  const triggerPlayerTrack = add('nav-discord-player-track', 'span', { class: 'nav__discord-player-track' });
  triggerPlayerTrack.appendChild(add('nav-discord-player-fill', 'span'));
  add('nav-discord-player-total', 'span');
  triggerPlayer.appendChild(ids.get('nav-discord-player-current'));
  triggerPlayer.appendChild(triggerPlayerTrack);
  triggerPlayer.appendChild(ids.get('nav-discord-player-total'));
  triggerDetails.appendChild(triggerPlayer);
  headerTrigger.appendChild(triggerDetails);
  headerTrigger.appendChild(new MockNode('i', { class: 'nav__discord-dot' }));

  const dialog = add('discord-activity-dialog', 'dialog');
  const cursor = add('gi-page-cursor', 'div', { class: 'gi-ptr' });
  dialog.panel = new MockNode('section', { class: 'discord-dialog__panel' });
  dialog.appendChild(dialog.panel);
  add('discord-dialog-close', 'button');
  add('discord-dialog-title', 'h2');
  add('discord-dialog-handle', 'span');
  add('discord-dialog-avatar', 'img', { src: 'https://cdn.example.test/fallback.webp' });
  add('discord-dialog-presence', 'span');
  add('discord-dialog-connection', 'span');
  add('discord-dialog-connection-label', 'span');
  add('discord-dialog-devices', 'div', { hidden: '' });
  add('discord-dialog-activity-type', 'p');
  add('discord-dialog-activity-title', 'h3');
  add('discord-dialog-activity-sub', 'p');
  add('discord-dialog-custom-status', 'p', { hidden: '' });
  add('discord-dialog-primary-progress', 'div', { hidden: '' });
  add('discord-dialog-progress-current', 'span');
  add('discord-dialog-progress-total', 'span');
  add('discord-dialog-progress-track', 'div', { role: 'progressbar' });
  add('discord-dialog-progress-fill', 'i');
  add('discord-dialog-primary-time', 'p', { hidden: '' });
  add('discord-dialog-art-wrap', 'div', { hidden: '' });
  add('discord-dialog-art', 'img', { src: 'data:image/gif;base64,R0lGODlhAQABA' });
  add('discord-dialog-extras', 'section', { hidden: '' });
  add('discord-dialog-activity-count', 'span');
  add('discord-dialog-activities', 'div');
  add('discord-dialog-foot-note', 'span');

  const document = new EventTarget();
  document.hidden = false;
  document.documentElement = new MockNode('html');
  document.documentElement.setAttribute('data-page', 'genshin');
  document.body = new MockNode('body');
  document.body.appendChild(cursor);
  document.getElementById = (id) => ids.get(id) || null;
  document.createElement = (tag) => new MockNode(tag);
  document.createTextNode = (text) => { const node = new MockNode('#text'); node.textContent = String(text); return node; };

  const window = new EventTarget();
  window.CustomEvent = CustomEvent;
  window.matchMedia = () => ({ matches: true });
  window.setInterval = (callback, delay) => {
    intervalCallbacks.push({ callback, delay });
    return intervalCallbacks.length;
  };
  window.requestAnimationFrame = undefined;
  window.location = { hash: '' };
  window.history = { replaceState(_state, _title, hash) { window.location.hash = hash; } };
  window.setTimeout = (callback, delay) => {
    timeoutId += 1;
    timeoutCallbacks.set(timeoutId, { callback, delay });
    return timeoutId;
  };
  window.clearTimeout = (id) => timeoutCallbacks.delete(id);
  const context = vm.createContext({
    window,
    document,
    URL,
    Date: HarnessDate,
    CustomEvent,
    MutationObserver: undefined,
    setTimeout: () => 0,
    clearTimeout: () => {},
    console
  });
  vm.runInContext(source, context, { filename: 'discord-activity-popover.js' });
  return { window, ids, headerTrigger, document, intervalCallbacks, timeoutCallbacks, runTimeout, setTime };
}

test('the dialog follows the selected live activity and renders presence details safely', () => {
  const { window, ids, headerTrigger } = buildHarness();
  assert.equal(ids.has('gi-rpc-card'), false, 'the popup must not depend on the removed Genshin card');
  const presence = {
    displayName: 'Loxdpsy',
    username: 'loxd_psy',
    avatar: 'https://cdn.example.test/updated.webp',
    status: 'online',
    connectionMode: 'live',
    pingMs: 42,
    lastUpdated: Date.now(),
    devices: ['Desktop', 'Web'],
    activities: [
      {
        kind: 'spotify',
        name: 'Spotify',
        eyebrow: 'Listening to Spotify',
        title: 'Midnight City',
        subtitle: 'M83 · Hurry Up, We\'re Dreaming',
        art: 'https://cdn.example.test/cover.webp',
        secondaryArt: 'https://cdn.example.test/artist.webp',
        startedAt: Date.now() - 120000,
        endsAt: Date.now() + 180000,
        timestampMode: 'progress',
        isMusic: true
      },
      {
        kind: 'game',
        name: 'Genshin Impact',
        eyebrow: 'Playing a game',
        title: 'Genshin Impact',
        subtitle: 'Adventure Rank 60',
        art: '',
        secondaryArt: '',
        startedAt: 0,
        endsAt: 0,
        timestampMode: '',
        isMusic: false
      }
    ],
    selectedIndex: 1,
    customStatus: { text: 'Exploring Teyvat', emojiText: '✨', emojiImage: '' }
  };

  window.dispatchEvent(new CustomEvent('loxdpsy:discord-presence', { detail: presence }));

  assert.equal(ids.get('discord-dialog-title').textContent, 'Loxdpsy');
  assert.equal(ids.get('discord-dialog-handle').textContent, '@loxd_psy');
  assert.equal(headerTrigger.getAttribute('data-tip'), 'Open Discord activity');
  assert.match(headerTrigger.getAttribute('aria-label'), /Open Discord activity for Loxdpsy/);
  assert.equal(ids.get('discord-dialog-presence').textContent, 'Online');
  assert.equal(ids.get('discord-dialog-connection-label').textContent, 'Live WebSocket · 42 ms');
  assert.equal(ids.get('discord-dialog-activity-title').textContent, 'Genshin Impact');
  assert.equal(ids.get('discord-dialog-activity-sub').textContent, 'Adventure Rank 60');
  assert.equal(ids.get('discord-dialog-devices').hidden, false);
  assert.equal(ids.get('discord-dialog-devices').children.length, 2);
  assert.deepEqual(ids.get('discord-dialog-devices').children.map((node) => node.getAttribute('data-device')), ['desktop', 'web']);
  assert.deepEqual(ids.get('discord-dialog-devices').children.map((node) => node.getAttribute('aria-label')), ['Active on Desktop', 'Active on Web']);
  assert.equal(ids.get('discord-dialog-devices').children[0].getAttribute('role'), 'img');
  assert.match(ids.get('discord-dialog-devices').children[0].innerHTML, /<svg/);
  assert.equal(ids.get('discord-dialog-custom-status').hidden, false);
  assert.match(ids.get('discord-dialog-custom-status').textContent, /Exploring Teyvat/);
  assert.equal(ids.get('discord-dialog-extras').hidden, false);
  assert.equal(ids.get('discord-dialog-activities').children.length, 1);
  assert.match(ids.get('discord-dialog-activities').textContent, /Midnight City/);

  window.dispatchEvent(new CustomEvent('loxdpsy:discord-presence', {
    detail: { ...presence, selectedIndex: 0 }
  }));
  assert.equal(ids.get('discord-dialog-activity-title').textContent, 'Midnight City');
  assert.equal(ids.get('discord-dialog-activities').textContent.includes('Genshin Impact'), true);
});

test('activity changes and ends trigger one-shot launcher motion without reacting to timing or connection updates', () => {
  const { window, headerTrigger, timeoutCallbacks, runTimeout, setTime } = buildHarness();
  const now = Date.now();
  setTime(now);
  const active = {
    displayName: 'Loxdpsy', username: 'loxd_psy', status: 'online', connectionMode: 'live',
    pingMs: 32, lastUpdated: now, selectedIndex: 0, customStatus: null,
    activities: [{
      kind: 'spotify', name: 'Spotify', eyebrow: 'Listening to Spotify', title: 'Song A',
      subtitle: 'Artist A', art: 'https://cdn.example.test/song-a.webp', startedAt: now - 30000,
      endsAt: now + 90000, timestampMode: 'progress', isMusic: true
    }]
  };
  const publish = (detail) => window.dispatchEvent(new CustomEvent('loxdpsy:discord-presence', { detail }));

  assert.equal(headerTrigger.classList.contains('is-activity-changing'), false, 'an empty initial snapshot is quiet');
  publish(active);
  assert.equal(headerTrigger.classList.contains('is-activity-changing'), true, 'a new active song receives the themed change pulse');
  assert.equal(headerTrigger.classList.contains('is-activity-ended'), false);
  assert.equal(headerTrigger.getAttribute('data-activity-motion'), 'changed');
  const firstMotionTimer = [...timeoutCallbacks.keys()][0];
  assert.equal(timeoutCallbacks.size, 1);

  setTime(now + 10000);
  publish({ ...active, pingMs: 19, lastUpdated: now + 10000 });
  assert.equal(headerTrigger.classList.contains('is-activity-changing'), true);
  assert.deepEqual([...timeoutCallbacks.keys()], [firstMotionTimer], 'progress/ping refreshes do not restart the activity animation');
  window.dispatchEvent(new CustomEvent('loxdpsy:discord-connection', {
    detail: { mode: 'fallback', pingMs: null, lastLiveAt: now + 10000 }
  }));
  assert.deepEqual([...timeoutCallbacks.keys()], [firstMotionTimer], 'connection-mode refreshes do not restart activity motion');

  publish({ ...active, activities: [{ ...active.activities[0], title: 'Song B' }] });
  assert.equal(headerTrigger.classList.contains('is-activity-changing'), true, 'a different activity gets a fresh pulse');
  assert.equal(headerTrigger.getAttribute('data-activity-motion'), 'changed');
  const changedMotionTimer = [...timeoutCallbacks.keys()][0];
  assert.notEqual(changedMotionTimer, firstMotionTimer);

  publish({ ...active, activities: [], customStatus: null, lastUpdated: now + 12000 });
  assert.equal(headerTrigger.classList.contains('is-activity-ended'), true, 'clearing the active activity gets a separate end cue');
  assert.equal(headerTrigger.classList.contains('is-activity-changing'), false);
  assert.equal(headerTrigger.getAttribute('data-activity-motion'), 'ended');
  const endedMotionTimer = [...timeoutCallbacks.keys()][0];
  runTimeout(endedMotionTimer);
  assert.equal(headerTrigger.classList.contains('is-activity-ended'), false, 'the motion class clears after its one-shot animation');
  assert.equal(headerTrigger.getAttribute('data-activity-motion'), null);
});

test('hover-like pointer events do not open the dialog; a click opens the modal', () => {
  const { ids, headerTrigger } = buildHarness();
  assert.equal(headerTrigger.getAttribute('data-tip'), 'Open Discord activity');
  const pointerEnter = new Event('pointerenter');
  Object.defineProperty(pointerEnter, 'pointerType', { value: 'touch' });
  headerTrigger.dispatchEvent(pointerEnter);
  const touchStart = new Event('pointerdown', { cancelable: true });
  Object.defineProperty(touchStart, 'pointerType', { value: 'touch' });
  headerTrigger.dispatchEvent(touchStart);
  assert.equal(ids.get('discord-activity-dialog').open, false);

  const tap = new Event('click', { cancelable: true });
  headerTrigger.dispatchEvent(tap);
  assert.equal(tap.defaultPrevented, true);
  assert.equal(ids.get('discord-activity-dialog').open, true);
  assert.equal(ids.get('discord-activity-dialog').getAttribute('data-open-mode'), 'modal');
});

test('the top-bar launcher keeps the themed cursor above the modal and restores it on close', () => {
  const { ids, headerTrigger, document } = buildHarness();
  const root = document.documentElement;
  const dialog = ids.get('discord-activity-dialog');
  const cursor = ids.get('gi-page-cursor');

  headerTrigger.dispatchEvent(new Event('click'));
  assert.equal(dialog.open, true);
  assert.equal(dialog.getAttribute('data-open-mode'), 'modal');
  assert.equal(dialog.getAttribute('aria-modal'), 'true');
  assert.equal(headerTrigger.getAttribute('aria-expanded'), 'true');
  assert.equal(root.classList.contains('discord-activity-open'), true);
  assert.equal(cursor.parentNode, dialog, 'the cursor is reparented into the modal top layer');
  ids.get('discord-dialog-close').dispatchEvent(new Event('click'));
  assert.equal(dialog.open, false);
  assert.equal(headerTrigger.getAttribute('aria-expanded'), 'false');
  assert.equal(root.classList.contains('discord-activity-open'), false);
  assert.equal(cursor.parentNode, document.body, 'the cursor returns to its page layer after close');
  assert.equal(headerTrigger.focused, true);
});

test('game activity shows a live elapsed timer in the primary card and extra activity rows', () => {
  const { window, ids, intervalCallbacks, setTime } = buildHarness();
  const now = Date.now();
  setTime(now);
  window.dispatchEvent(new CustomEvent('loxdpsy:discord-presence', {
    detail: {
      displayName: 'Haytam', username: 'loxd_psy', status: 'online', connectionMode: 'live',
      activities: [
        {
          kind: 'app', name: 'Kuro', eyebrow: 'Playing Kuro', title: 'Dans Kuro',
          subtitle: 'Navigation dans la bibliothèque', startedAt: now - 305000, timestampMode: 'elapsed'
        },
        {
          kind: 'app', name: 'Genshin Impact', eyebrow: 'Playing Genshin Impact', title: 'Spiral Abyss',
          subtitle: 'Floor 12', startedAt: now - 420000, timestampMode: 'elapsed',
          party: { size: [2, 4] }, joinable: true
        }
      ],
      selectedIndex: 0
    }
  }));

  assert.equal(ids.get('discord-dialog-primary-time').textContent, '5:05 elapsed');
  assert.equal(ids.get('discord-dialog-primary-time').hidden, false);
  const extraCard = ids.get('discord-dialog-activities').children[0];
  const extraStarted = extraCard.querySelector('.discord-dialog__activity-started');
  assert.equal(extraStarted.textContent, '7:00 elapsed');
  assert.match(extraCard.textContent, /2 \/ 4 in party · Joinable/);

  setTime(now + 1000);
  intervalCallbacks.find((entry) => entry.delay === 1000).callback();
  assert.equal(ids.get('discord-dialog-primary-time').textContent, '5:06 elapsed');
  assert.equal(extraStarted.textContent, '7:01 elapsed');
});

test('Lanyard snapshots render music timing in the expanded launcher and refresh its progress each second', () => {
  const { window, ids, headerTrigger, intervalCallbacks, setTime } = buildHarness();
  const now = Date.now();
  setTime(now);
  window.dispatchEvent(new CustomEvent('loxdpsy:discord-presence', {
    detail: {
      displayName: 'Haytam',
      username: 'loxd_psy',
      avatar: 'https://cdn.example.test/avatar.webp',
      status: 'dnd',
      connectionMode: 'live',
      pingMs: 38,
      lastUpdated: now,
      devices: ['Desktop', 'Web'],
      activities: [
        {
          kind: 'spotify', name: 'Spotify', eyebrow: 'Listening to Spotify', title: 'Midnight City',
          subtitle: 'M83 · Hurry Up, We\'re Dreaming', art: 'https://cdn.example.test/album.webp',
          startedAt: now - 60000, endsAt: now + 180000, timestampMode: 'progress', isMusic: true
        },
        {
          kind: 'app', name: 'Genshin Impact', eyebrow: 'Playing Genshin Impact', title: 'Spiral Abyss',
          subtitle: 'Floor 12', art: 'https://cdn.example.test/game.webp',
          secondaryArt: 'https://cdn.example.test/character.webp', secondaryText: 'Skirk',
          startedAt: now - 120000, timestampMode: 'elapsed', party: { size: [2, 4] }, joinable: true
        }
      ],
      selectedIndex: 0,
      customStatus: { text: 'At work', emojiText: '💻', emojiImage: '' }
    }
  }));

  assert.equal(ids.get('discord-dialog-title').textContent, 'Haytam');
  assert.equal(ids.get('discord-dialog-handle').textContent, '@loxd_psy');
  assert.equal(ids.get('discord-dialog-presence').textContent, 'Do Not Disturb');
  assert.equal(ids.get('discord-dialog-connection-label').textContent, 'Live WebSocket · 38 ms');
  assert.deepEqual(ids.get('discord-dialog-devices').children.map((node) => node.textContent), ['Desktop', 'Web']);
  assert.equal(ids.get('discord-dialog-activity-title').textContent, 'Midnight City');
  assert.equal(ids.get('discord-dialog-primary-progress').hidden, false);
  assert.equal(ids.get('discord-dialog-progress-track').getAttribute('aria-valuenow'), '25');
  assert.equal(ids.get('nav-discord-player').hidden, false);
  assert.equal(ids.get('nav-discord-player-current').textContent, '1:00');
  assert.equal(ids.get('nav-discord-player-total').textContent, '4:00');
  assert.equal(ids.get('nav-discord-player-fill').style.width, '25%');
  assert.equal(headerTrigger.classList.contains('has-player'), true);
  const triggerDetails = headerTrigger.querySelector('.nav__discord-details');
  assert.deepEqual(triggerDetails.children.map((node) => String(node.className).split(/\s+/)[0]), ['nav__discord-activity', 'nav__discord-player']);
  assert.match(headerTrigger.getAttribute('aria-label'), /music playback 1:00 of 4:00/);
  assert.equal(ids.get('discord-dialog-custom-status').hidden, false);
  assert.equal(ids.get('discord-dialog-extras').hidden, false);
  assert.equal(ids.get('discord-dialog-activities').children.length, 1);
  assert.match(ids.get('discord-dialog-activities').children[0].textContent, /Joinable/);
  assert.match(ids.get('discord-dialog-activities').children[0].textContent, /2 \/ 4 in party/);
  assert.equal(headerTrigger.getAttribute('data-presence'), 'dnd');
  assert.equal(ids.get('nav-discord-art').hidden, false);
  assert.equal(ids.get('nav-discord-art').src, 'https://cdn.example.test/album.webp');
  assert.equal(headerTrigger.classList.contains('has-art'), true);
  const activityPreview = headerTrigger.querySelector('.nav__discord-activity');
  assert.match(activityPreview.textContent, /Midnight City/);
  assert.equal(activityPreview.classList.contains('is-marquee'), true);
  assert.deepEqual(activityPreview.querySelectorAll('.nav__discord-activity-copy').map((copy) => copy.textContent), [
    '♫ · Midnight City · M83',
    '♫ · Midnight City · M83'
  ]);
  assert.equal(activityPreview.querySelectorAll('.nav__discord-activity-copy')[1].getAttribute('aria-hidden'), 'true');
  assert.match(headerTrigger.getAttribute('aria-label'), /Midnight City/);
  assert.equal(headerTrigger.querySelector('.nav__discord-dot').getAttribute('data-presence'), 'dnd');
  setTime(now + 10000);
  intervalCallbacks.find((entry) => entry.delay === 1000).callback();
  assert.equal(ids.get('nav-discord-player-current').textContent, '1:10');
  assert.equal(ids.get('nav-discord-player-fill').style.width, '29%');
  assert.match(headerTrigger.getAttribute('aria-label'), /music playback 1:10 of 4:00/);

  window.dispatchEvent(new CustomEvent('loxdpsy:discord-presence', {
    detail: {
      displayName: 'Haytam', username: 'loxd_psy', avatar: 'https://cdn.example.test/avatar.webp',
      status: 'dnd', connectionMode: 'live', pingMs: 38, lastUpdated: now, devices: [],
      activities: [{
        kind: 'app', name: 'Genshin Impact', eyebrow: 'Playing Genshin Impact', title: 'Spiral Abyss',
        subtitle: 'Floor 12', art: 'https://cdn.example.test/game.webp',
        secondaryArt: 'https://cdn.example.test/character.webp'
      }],
      selectedIndex: 0, customStatus: null
    }
  }));
  assert.equal(ids.get('nav-discord-art').src, 'https://cdn.example.test/game.webp');
  assert.match(activityPreview.textContent, /Spiral Abyss/);
  assert.equal(ids.get('nav-discord-player').hidden, true, 'the timing line is music-only');
  assert.equal(headerTrigger.classList.contains('has-player'), false);
});

test('long song titles keep their full accessible text and marquee across the launcher preview', () => {
  const { window, ids, headerTrigger } = buildHarness();
  const title = 'Leave This Moment (feat. Malcolm Todd)';
  window.dispatchEvent(new CustomEvent('loxdpsy:discord-presence', {
    detail: {
      displayName: 'Haytam', username: 'loxd_psy', status: 'dnd', connectionMode: 'live',
      activities: [{
        kind: 'spotify', name: 'Spotify', eyebrow: 'Listening to Spotify', title,
        subtitle: 'Don Toliver · Hardstone Psycho', isMusic: true
      }],
      selectedIndex: 0
    }
  }));

  const preview = headerTrigger.querySelector('.nav__discord-activity');
  const fullPreview = '♫ · ' + title + ' · Don Toliver';
  const dialogTitle = ids.get('discord-dialog-activity-title');
  assert.equal(dialogTitle.getAttribute('aria-label'), title);
  assert.equal(dialogTitle.classList.contains('is-marquee'), true);
  assert.deepEqual(dialogTitle.querySelectorAll('.discord-dialog__activity-marquee-copy').map((copy) => copy.textContent), [title, title]);
  assert.equal(dialogTitle.querySelectorAll('.discord-dialog__activity-marquee-copy')[1].getAttribute('aria-hidden'), 'true');
  assert.equal(ids.get('discord-dialog-activity-sub').classList.contains('is-marquee'), true);
  assert.equal(preview.classList.contains('is-marquee'), true);
  assert.deepEqual(preview.querySelectorAll('.nav__discord-activity-copy').map((copy) => copy.textContent), [fullPreview, fullPreview]);
  assert.match(headerTrigger.getAttribute('aria-label'), /Leave This Moment \(feat\. Malcolm Todd\)/);
  assert.equal(headerTrigger.getAttribute('data-tip'), 'Open Discord activity');
});

test('long currently-playing game titles and details scroll in the dialog without losing their full labels', () => {
  const { window, ids } = buildHarness();
  const title = 'Genshin Impact · Spiral Abyss Floor Twelve';
  const subtitle = 'Skirk Freeze rotation · team damage check';
  window.dispatchEvent(new CustomEvent('loxdpsy:discord-presence', {
    detail: {
      displayName: 'Haytam', username: 'loxd_psy', status: 'online', connectionMode: 'live',
      activities: [{ kind: 'app', name: 'Genshin Impact', eyebrow: 'Playing Genshin Impact', title, subtitle }],
      selectedIndex: 0
    }
  }));

  const titleNode = ids.get('discord-dialog-activity-title');
  const subtitleNode = ids.get('discord-dialog-activity-sub');
  assert.equal(titleNode.getAttribute('aria-label'), title);
  assert.equal(titleNode.classList.contains('is-marquee'), true);
  assert.equal(subtitleNode.getAttribute('aria-label'), subtitle);
  assert.equal(subtitleNode.classList.contains('is-marquee'), true);
  assert.deepEqual(titleNode.querySelectorAll('.discord-dialog__activity-marquee-copy').map((copy) => copy.textContent), [title, title]);
});

test('broken activity art falls back to the Discord mark and retries after the art changes', () => {
  const { window, ids, headerTrigger } = buildHarness();
  const presence = {
    displayName: 'Haytam', username: 'loxd_psy', avatar: 'https://cdn.example.test/avatar.webp',
    status: 'online', connectionMode: 'live', devices: [], selectedIndex: 0, customStatus: null,
    activities: [{ kind: 'app', name: 'Game', title: 'Long Game Session', art: 'https://cdn.example.test/broken.webp' }]
  };
  window.dispatchEvent(new CustomEvent('loxdpsy:discord-presence', { detail: presence }));
  assert.equal(ids.get('nav-discord-art').hidden, false);
  ids.get('nav-discord-art').dispatchEvent(new Event('error'));
  assert.equal(ids.get('nav-discord-art').hidden, true);
  assert.equal(headerTrigger.classList.contains('has-art'), false);

  window.dispatchEvent(new CustomEvent('loxdpsy:discord-presence', { detail: presence }));
  assert.equal(ids.get('nav-discord-art').hidden, true, 'a failed URL should not flicker back on every presence update');
  window.dispatchEvent(new CustomEvent('loxdpsy:discord-presence', {
    detail: { ...presence, activities: [{ ...presence.activities[0], art: 'https://cdn.example.test/recovered.webp' }] }
  }));
  assert.equal(ids.get('nav-discord-art').src, 'https://cdn.example.test/recovered.webp');
  assert.equal(ids.get('nav-discord-art').hidden, false);
  assert.equal(headerTrigger.classList.contains('has-art'), true);
});

test('connection updates preserve the profile while changing the live indicator, then offline clears activity', () => {
  const { window, ids, headerTrigger } = buildHarness();
  window.dispatchEvent(new CustomEvent('loxdpsy:discord-presence', {
    detail: {
      displayName: 'loxdpsy', username: 'loxd_psy', avatar: 'https://cdn.example.test/avatar.webp',
      status: 'online', connectionMode: 'live', pingMs: null, lastUpdated: Date.now(),
      devices: [], activities: [{ kind: 'app', name: 'Genshin Impact', eyebrow: 'Playing Genshin Impact', title: 'Genshin Impact', subtitle: 'Exploring', art: 'https://cdn.example.test/game.webp', startedAt: 0 }],
      selectedIndex: 0, customStatus: null
    }
  }));
  window.dispatchEvent(new CustomEvent('loxdpsy:discord-connection', { detail: { mode: 'fallback', pingMs: null, lastLiveAt: 0 } }));
  assert.equal(ids.get('discord-dialog-title').textContent, 'loxdpsy');
  assert.equal(ids.get('discord-dialog-connection-label').textContent, 'Reconnecting to Lanyard');
  assert.equal(headerTrigger.getAttribute('data-presence'), 'online');
  assert.equal(ids.get('nav-discord-art').hidden, false);
  assert.equal(headerTrigger.classList.contains('has-art'), true);

  window.dispatchEvent(new CustomEvent('loxdpsy:discord-presence', {
    detail: {
      displayName: 'loxdpsy', username: 'loxd_psy', avatar: 'https://cdn.example.test/avatar.webp',
      status: 'offline', connectionMode: 'rest', pingMs: null, lastUpdated: Date.now(),
      devices: [], activities: [], selectedIndex: 0, customStatus: null
    }
  }));
  assert.equal(ids.get('discord-dialog-presence').textContent, 'Offline');
  assert.equal(ids.get('discord-dialog-activity-title').textContent, 'Offline on Discord');
  assert.equal(ids.get('discord-dialog-extras').hidden, true);
  assert.equal(ids.get('discord-dialog-primary-progress').hidden, true);
  assert.equal(headerTrigger.querySelector('.nav__discord-activity').hidden, true);
  assert.equal(ids.get('nav-discord-art').hidden, true);
  assert.equal(headerTrigger.classList.contains('has-art'), false);
});
