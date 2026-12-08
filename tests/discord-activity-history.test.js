'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeActivities, create } = require('../js/discord-activity-history.js');

const NOW = Date.UTC(2026, 11, 5, 12, 0, 0);

test('normalizes Spotify, game, music, and other Rich Presence without storing unrelated fields', () => {
  const activities = normalizeActivities([
    {
      kind: 'spotify', activityType: 2, activityName: 'Spotify', title: 'Night Drive',
      sub: 'Artist · Album', externalId: 'track-123', startedAt: NOW - 30000, link: 'https://open.spotify.com/track/track-123'
    },
    {
      kind: 'app', historyKind: 'game', activityType: 0, activityName: 'Genshin Impact',
      title: 'In Teyvat', sub: 'Exploring', applicationId: '123456789', externalId: '123456789'
    },
    {
      kind: 'app', historyKind: 'activity', activityType: 3, activityName: 'YouTube',
      title: 'Watching a stream', sub: 'Creator', startedAt: (NOW - 60000) / 1000
    },
    { kind: 'app', historyKind: 'activity', activityType: 4, title: 'Custom status' },
    { kind: 'app', historyKind: 'game', activityType: 2, title: 'Wrong kind/type pairing' }
  ], NOW);

  assert.equal(activities.length, 3);
  assert.deepEqual(activities[0], {
    activity_kind: 'spotify',
    activity_type: 2,
    application_id: null,
    external_id: 'track-123',
    activity_name: 'Spotify',
    title: 'Night Drive',
    subtitle: 'Artist · Album',
    started_at: new Date(NOW - 30000).toISOString()
  });
  assert.equal(activities[1].activity_kind, 'game');
  assert.equal(activities[1].application_id, '123456789');
  assert.equal(activities[2].activity_kind, 'activity');
  assert.equal(activities[2].started_at, new Date(NOW - 60000).toISOString());
  assert.equal(Object.hasOwn(activities[0], 'link'), false);
});

test('sanitizes/caps text, removes duplicate records, and ignores invalid timestamps', () => {
  const longTitle = 'A'.repeat(240);
  const item = {
    kind: 'game', activityType: 0, activityName: 'Game\nName', title: longTitle,
    sub: '  first\nsecond  ', applicationId: 'not-a-snowflake', startedAt: NOW + 120000
  };
  const activities = normalizeActivities([item, { ...item }], NOW);

  assert.equal(activities.length, 1);
  assert.equal(activities[0].title.length, 180);
  assert.equal(activities[0].activity_name, 'Game Name');
  assert.equal(activities[0].subtitle, 'first second');
  assert.equal(activities[0].application_id, null);
  assert.equal(activities[0].started_at, null);

  const unicode = normalizeActivities([{
    kind: 'game', activityType: 0, title: 'A'.repeat(179) + '😀', startedAt: NOW
  }], NOW)[0];
  assert.equal(Array.from(unicode.title).length, 180);
  assert.equal(unicode.title.endsWith('😀'), true);
  const loneSurrogate = normalizeActivities([{
    kind: 'game', activityType: 0, title: 'ok\ud800tail'
  }], NOW)[0];
  assert.equal(loneSurrogate.title, 'ok�tail');
});

test('caps activity snapshots at ten entries', () => {
  const activities = normalizeActivities(Array.from({ length: 15 }, (_, index) => ({
    kind: 'game', activityType: 0, activityName: 'Game ' + index, title: 'Session ' + index,
    applicationId: String(index + 1)
  })), NOW);

  assert.equal(activities.length, 10);
  assert.equal(activities.at(-1).title, 'Session 9');
});

test('posts a fixed-profile snapshot to the activity sync RPC and renders the response safely', async () => {
  const nodes = new Map();
  const makeNode = () => ({
    children: [], dataset: {}, textContent: '',
    addEventListener(name, listener) { this.listeners = this.listeners || {}; this.listeners[name] = listener; },
    replaceChildren() { this.children = []; },
    appendChild(child) { this.children.push(child); }
  });
  const details = makeNode();
  nodes.set('gi-rpc-history', details);
  nodes.set('gi-rpc-history-status', makeNode());
  nodes.set('gi-rpc-history-count', makeNode());
  nodes.set('gi-rpc-history-list', makeNode());
  const document = {
    getElementById: (id) => nodes.get(id) || null,
    createElement: (tagName) => ({ tagName, children: [], dataset: {}, appendChild(child) { this.children.push(child); } })
  };
  let request;
  const root = {
    document,
    fetch: async (url, init) => {
      request = { url, init };
      return {
        ok: true,
        json: async () => ({
          accepted: true,
          entries: [{
            id: '1', activity_kind: 'game', activity_type: 0, activity_name: 'Game',
            title: '<img onerror=alert(1)>', subtitle: '',
            started_at: new Date(NOW - 60000).toISOString(), ended_at: null, is_active: true
          }],
          retention_days: 365
        })
      };
    }
  };
  const history = create({ root, document });
  root.__LOXDPSY_SUPABASE__ = { url: 'https://example.supabase.co', anonKey: 'sb_publishable_public_key_for_tests' };
  const saved = await history.sync([{
    kind: 'app', historyKind: 'game', activityType: 0, activityName: 'Game', title: '<img onerror=alert(1)>'
  }]);

  assert.equal(saved, true);
  assert.equal(request.url, 'https://example.supabase.co/rest/v1/rpc/loxdpsy_discord_activity_history_sync');
  assert.equal(request.init.credentials, 'omit');
  assert.equal(request.init.headers.apikey, root.__LOXDPSY_SUPABASE__.anonKey);
  const sent = JSON.parse(request.init.body);
  assert.deepEqual(Object.keys(sent), ['p_activities']);
  assert.equal(sent.p_activities[0].title, '<img onerror=alert(1)>');
  assert.equal(Object.hasOwn(sent.p_activities[0], 'link'), false);
  assert.match(nodes.get('gi-rpc-history-status').textContent, /Showing the latest 1 saved session/);
  const renderedTitle = nodes.get('gi-rpc-history-list').children[0].children[1];
  assert.equal(renderedTitle.tagName, 'strong');
  assert.equal(renderedTitle.textContent, '<img onerror=alert(1)>');
});
