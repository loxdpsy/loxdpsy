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
  remove(name) { const s = this.values(); s.delete(name); this.node.className = [...s].join(' '); }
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
  focus() { this.focused = true; }
  scrollIntoView(options) { this.scrolledIntoView = true; this.scrollOptions = options; }
  show() { this.open = true; }
  showModal() { this.open = true; }
  close() { this.open = false; }
}

function buildHarness() {
  const ids = new Map();
  const add = (id, tag, attrs = {}) => {
    const node = new MockNode(tag, attrs);
    ids.set(id, node);
    return node;
  };
  const headerTrigger = add('discord-activity-trigger', 'button');
  headerTrigger.appendChild(new MockNode('svg'));
  headerTrigger.appendChild(new MockNode('span', { class: 'nav__discord-label' }));
  headerTrigger.appendChild(new MockNode('span', { class: 'nav__discord-activity', hidden: '' }));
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
  window.setInterval = () => 0;
  window.requestAnimationFrame = undefined;
  window.location = { hash: '' };
  window.history = { replaceState(_state, _title, hash) { window.location.hash = hash; } };
  window.setTimeout = (callback) => { callback(); return 1; };
  const context = vm.createContext({
    window,
    document,
    URL,
    CustomEvent,
    MutationObserver: undefined,
    setTimeout: () => 0,
    clearTimeout: () => {},
    console
  });
  vm.runInContext(source, context, { filename: 'discord-activity-popover.js' });
  return { window, ids, headerTrigger, document };
}

test('the dialog follows the selected live activity and renders presence details safely', () => {
  const { window, ids } = buildHarness();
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

test('hover-like pointer events do not open the dialog; a click opens the modal', () => {
  const { ids, headerTrigger } = buildHarness();
  const pointerEnter = new Event('pointerenter');
  Object.defineProperty(pointerEnter, 'pointerType', { value: 'touch' });
  headerTrigger.dispatchEvent(pointerEnter);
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

test('Lanyard snapshots render the top-bar music/game label plus complete activity details', () => {
  const { window, ids, headerTrigger } = buildHarness();
  const now = Date.now();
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
  assert.equal(ids.get('discord-dialog-custom-status').hidden, false);
  assert.equal(ids.get('discord-dialog-extras').hidden, false);
  assert.equal(ids.get('discord-dialog-activities').children.length, 1);
  assert.match(ids.get('discord-dialog-activities').children[0].textContent, /Joinable/);
  assert.match(ids.get('discord-dialog-activities').children[0].textContent, /2 \/ 4 in party/);
  assert.equal(headerTrigger.getAttribute('data-presence'), 'dnd');
  assert.match(headerTrigger.querySelector('.nav__discord-activity').textContent, /Midnight City/);
  assert.match(headerTrigger.getAttribute('aria-label'), /Midnight City/);
  assert.equal(headerTrigger.querySelector('.nav__discord-dot').getAttribute('data-presence'), 'dnd');
});

test('connection updates preserve the profile while changing the live indicator, then offline clears activity', () => {
  const { window, ids, headerTrigger } = buildHarness();
  window.dispatchEvent(new CustomEvent('loxdpsy:discord-presence', {
    detail: {
      displayName: 'loxdpsy', username: 'loxd_psy', avatar: 'https://cdn.example.test/avatar.webp',
      status: 'online', connectionMode: 'live', pingMs: null, lastUpdated: Date.now(),
      devices: [], activities: [{ kind: 'app', name: 'Genshin Impact', eyebrow: 'Playing Genshin Impact', title: 'Genshin Impact', subtitle: 'Exploring', art: '', startedAt: 0 }],
      selectedIndex: 0, customStatus: null
    }
  }));
  window.dispatchEvent(new CustomEvent('loxdpsy:discord-connection', { detail: { mode: 'fallback', pingMs: null, lastLiveAt: 0 } }));
  assert.equal(ids.get('discord-dialog-title').textContent, 'loxdpsy');
  assert.equal(ids.get('discord-dialog-connection-label').textContent, 'Reconnecting to Lanyard');
  assert.equal(headerTrigger.getAttribute('data-presence'), 'online');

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
});
