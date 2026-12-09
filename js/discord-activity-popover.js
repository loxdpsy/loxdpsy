/* Click/tap-only global Discord activity dialog, fed directly by the shared presence stream. */
(function initDiscordActivityDialog() {
  'use strict';

  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const trigger = document.getElementById('discord-activity-trigger');
  const triggers = trigger ? [trigger] : [];
  const dialog = document.getElementById('discord-activity-dialog');
  const closeButton = document.getElementById('discord-dialog-close');
  if (!trigger || !dialog) return;

  const $ = (id) => document.getElementById(id);
  const fields = {
    title: $('discord-dialog-title'),
    handle: $('discord-dialog-handle'),
    avatar: $('discord-dialog-avatar'),
    presence: $('discord-dialog-presence'),
    connection: $('discord-dialog-connection'),
    connectionLabel: $('discord-dialog-connection-label'),
    devices: $('discord-dialog-devices'),
    type: $('discord-dialog-activity-type'),
    activityTitle: $('discord-dialog-activity-title'),
    subtitle: $('discord-dialog-activity-sub'),
    customStatus: $('discord-dialog-custom-status'),
    progress: $('discord-dialog-primary-progress'),
    progressCurrent: $('discord-dialog-progress-current'),
    progressTotal: $('discord-dialog-progress-total'),
    progressTrack: $('discord-dialog-progress-track'),
    progressFill: $('discord-dialog-progress-fill'),
    primaryTime: $('discord-dialog-primary-time'),
    artWrap: $('discord-dialog-art-wrap'),
    art: $('discord-dialog-art'),
    extras: $('discord-dialog-extras'),
    extraCount: $('discord-dialog-activity-count'),
    activities: $('discord-dialog-activities'),
    footNote: $('discord-dialog-foot-note'),
    triggerPlayer: $('nav-discord-player'),
    triggerPlayerCurrent: $('nav-discord-player-current'),
    triggerPlayerTotal: $('nav-discord-player-total'),
    triggerPlayerTrack: $('nav-discord-player-track'),
    triggerPlayerFill: $('nav-discord-player-fill')
  };
  const triggerArt = $('nav-discord-art');
  const fallbackAvatar = fields.avatar ? fields.avatar.getAttribute('src') : '';
  const PRESENCE_LABELS = {
    online: 'Online',
    idle: 'Idle',
    dnd: 'Do Not Disturb',
    offline: 'Offline',
    unknown: 'Status unavailable'
  };
  const TRIGGER_TOOLTIP = 'Open Discord activity';
  let liveSnapshot = null;
  let connectionState = { mode: 'connecting', pingMs: null, lastLiveAt: 0 };
  let renderedActivityKey = '';
  let renderedTriggerActivityKey = null;
  let triggerMotionResetTimer = null;
  let currentTriggerArt = '';
  let failedTriggerArt = '';

  function text(node, value, fallback) {
    if (node) node.textContent = value == null || value === '' ? (fallback || '') : String(value);
  }

  function supportsActivityMarquee(activity) {
    const kind = String(activity && activity.kind || '').toLowerCase();
    const eyebrow = String(activity && activity.eyebrow || '').toLowerCase();
    return Boolean(activity && (activity.isMusic || kind === 'spotify' || kind === 'music'
      || kind === 'game' || kind === 'app' || kind === 'application'
      || eyebrow.startsWith('playing ') || eyebrow.startsWith('listening to ')));
  }

  function renderActivityLine(node, value, fallback, { animate = false, minLength = 24 } = {}) {
    if (!node) return;
    const label = value == null || value === '' ? (fallback || '') : String(value);
    const moving = Boolean(animate && label.length >= minLength);
    const signature = JSON.stringify([moving, label]);
    if (node.getAttribute('data-activity-render-key') === signature) return;
    node.setAttribute('data-activity-render-key', signature);
    node.setAttribute('aria-label', label);
    node.setAttribute('title', label);
    node.classList.toggle('is-marquee', moving);
    if (typeof node.replaceChildren === 'function') node.replaceChildren();
    else node.textContent = '';
    if (!moving) {
      node.textContent = label;
      return;
    }

    const track = document.createElement('span');
    track.className = 'discord-dialog__activity-marquee';
    track.style.animationDuration = `${Math.min(28, Math.max(12, 8 + label.length * 0.32))}s`;
    const first = document.createElement('span');
    first.className = 'discord-dialog__activity-marquee-copy';
    first.textContent = label;
    const second = document.createElement('span');
    second.className = 'discord-dialog__activity-marquee-copy';
    second.setAttribute('aria-hidden', 'true');
    second.textContent = label;
    track.appendChild(first);
    track.appendChild(second);
    node.appendChild(track);
  }

  function setExpanded(expanded) {
    triggers.forEach((node) => node.setAttribute('aria-expanded', String(Boolean(expanded))));
  }

  function setDialogCursorMode(active) {
    const root = document.documentElement;
    const cursor = document.getElementById('gi-page-cursor');
    const enabled = Boolean(active);
    if (root && root.classList) root.classList.toggle('discord-activity-open', enabled);
    if (!cursor) return;
    if (enabled && !dialog.contains(cursor)) {
      // Native modal dialogs occupy the top layer; moving the themed cursor inside
      // keeps it above the panel instead of leaving it underneath the backdrop.
      dialog.appendChild(cursor);
    } else if (!enabled && cursor.parentNode === dialog && document.body) {
      document.body.appendChild(cursor);
    }
  }

  function cleanHttpsUrl(value) {
    if (typeof value !== 'string' || !/^https:\/\//i.test(value)) return '';
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'https:' ? parsed.href : '';
    } catch {
      return '';
    }
  }

  function updateTriggerArt(value) {
    if (!triggerArt) return;
    const safe = cleanHttpsUrl(value);
    if (safe !== currentTriggerArt) {
      currentTriggerArt = safe;
      failedTriggerArt = '';
    }
    const visible = Boolean(safe && safe !== failedTriggerArt);
    triggerArt.hidden = !visible;
    if (visible) {
      const existing = cleanHttpsUrl(triggerArt.getAttribute('src')) || cleanHttpsUrl(triggerArt.src);
      if (existing !== safe) triggerArt.src = safe;
    } else if (!safe) {
      triggerArt.removeAttribute('src');
    }
    triggers.forEach((node) => node.classList.toggle('has-art', visible));
  }

  if (triggerArt) {
    triggerArt.addEventListener('error', () => {
      const failed = cleanHttpsUrl(triggerArt.currentSrc) || cleanHttpsUrl(triggerArt.src) || currentTriggerArt;
      if (failed && currentTriggerArt && failed !== currentTriggerArt) return;
      failedTriggerArt = currentTriggerArt || failed;
      triggerArt.hidden = true;
      triggers.forEach((node) => node.classList.remove('has-art'));
    });
  }

  function formatStatus(raw) {
    const key = String(raw || 'unknown').toLowerCase();
    return Object.prototype.hasOwnProperty.call(PRESENCE_LABELS, key) ? key : 'unknown';
  }

  function isPlaceholderImage(value) {
    return !value || /^data:image\/gif;base64,R0lGODlhAQABA/.test(value);
  }

  function selectedActivity(snapshot) {
    const list = snapshot && Array.isArray(snapshot.activities) ? snapshot.activities : [];
    if (!list.length) return null;
    const requested = Number(snapshot.selectedIndex);
    const index = Number.isFinite(requested) ? Math.max(0, Math.min(list.length - 1, requested)) : 0;
    return { item: list[index], index, list };
  }

  function summaryFor(snapshot) {
    const selected = selectedActivity(snapshot);
    if (selected) return selected.item;
    const status = formatStatus(snapshot && snapshot.status);
    const custom = snapshot && snapshot.customStatus;
    if (status === 'unknown') {
      return {
        eyebrow: 'Waiting for live Discord presence',
        title: 'Connecting to Lanyard',
        subtitle: 'The public Discord status will appear here when available.'
      };
    }
    if (status === 'offline') {
      return { eyebrow: 'Discord status · Offline', title: 'Offline on Discord', subtitle: 'No active activity' };
    }
    if (custom && custom.text) {
      return { eyebrow: 'Custom Discord status', title: custom.text, subtitle: 'No active activity', kind: 'custom' };
    }
    return { eyebrow: 'Discord status · ' + (PRESENCE_LABELS[status] || 'Online'), title: 'currently doing nothing', subtitle: 'No active activity' };
  }

  function connectionLabel(snapshot) {
    const mode = snapshot && snapshot.connectionMode ? snapshot.connectionMode : connectionState.mode;
    const ping = Number(snapshot && snapshot.pingMs != null ? snapshot.pingMs : connectionState.pingMs);
    if (mode === 'live') return Number.isFinite(ping) && ping > 0 ? 'Live WebSocket · ' + Math.round(ping) + ' ms' : 'Live WebSocket';
    if (mode === 'rest') return 'Lanyard REST snapshot';
    if (mode === 'setup') return 'Join Lanyard to enable live status';
    if (mode === 'fallback') return 'Reconnecting to Lanyard';
    return 'Connecting to Lanyard';
  }

  function setAvatar(url, alt) {
    if (!fields.avatar) return;
    const safe = cleanHttpsUrl(url) || cleanHttpsUrl(fallbackAvatar);
    if (safe && fields.avatar.src !== safe) fields.avatar.src = safe;
    fields.avatar.alt = alt || 'Discord avatar';
  }

  function renderDevices(devices) {
    if (!fields.devices) return;
    const names = Array.isArray(devices) ? devices.filter(Boolean).map(String) : [];
    const deviceIcons = {
      desktop: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2.5A1.5 1.5 0 0 1 3.5 1h9A1.5 1.5 0 0 1 14 2.5v7A1.5 1.5 0 0 1 12.5 11H9.2l.6 1.8h1.4a.6.6 0 1 1 0 1.2H4.8a.6.6 0 1 1 0-1.2h1.4l.6-1.8H3.5A1.5 1.5 0 0 1 2 9.5v-7Zm1.5 0v7h9v-7h-9Z"/></svg>',
      mobile: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 1.2A1.5 1.5 0 0 0 3.5 2.7v10.6A1.5 1.5 0 0 0 5 14.8h6a1.5 1.5 0 0 0 1.5-1.5V2.7A1.5 1.5 0 0 0 11 1.2H5Zm0 1.5h6v8.8H5V2.7Zm3 10.7a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5Z"/></svg>',
      web: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm4.9 6h-2.1a11 11 0 0 0-.9-3.5A5.5 5.5 0 0 1 12.9 7ZM8 2.6c.7.9 1.3 2.5 1.5 4.4h-3c.2-1.9.8-3.5 1.5-4.4ZM6.1 3.5A11 11 0 0 0 5.2 7H3.1a5.5 5.5 0 0 1 3-3.5ZM3.1 9h2.1c.2 1.3.5 2.5.9 3.5A5.5 5.5 0 0 1 3.1 9ZM8 13.4c-.7-.9-1.3-2.5-1.5-4.4h3c-.2 1.9-.8 3.5-1.5 4.4Zm1.9-.9c.4-1 .7-2.2.9-3.5h2.1a5.5 5.5 0 0 1-3 3.5Z"/></svg>'
    };
    fields.devices.replaceChildren();
    fields.devices.hidden = names.length === 0;
    names.forEach((name) => {
      const deviceKey = name.toLowerCase();
      const label = 'Active on ' + name;
      const chip = document.createElement('span');
      chip.className = 'discord-dialog__device';
      chip.setAttribute('data-device', deviceKey);
      chip.setAttribute('role', 'img');
      chip.setAttribute('aria-label', label);
      chip.title = label;
      if (deviceIcons[deviceKey]) chip.innerHTML = deviceIcons[deviceKey];
      const screenReaderLabel = document.createElement('span');
      screenReaderLabel.className = 'sr-only';
      screenReaderLabel.textContent = name;
      chip.appendChild(screenReaderLabel);
      fields.devices.appendChild(chip);
    });
  }

  function renderCustomStatus(custom) {
    if (!fields.customStatus) return;
    fields.customStatus.replaceChildren();
    const value = custom && String(custom.text || '').trim();
    const emojiText = custom && String(custom.emojiText || '').trim();
    const emojiImage = custom && cleanHttpsUrl(custom.emojiImage);
    if (!value && !emojiText && !emojiImage) {
      fields.customStatus.hidden = true;
      return;
    }
    if (emojiImage) {
      const icon = document.createElement('img');
      icon.src = emojiImage;
      icon.alt = emojiText || 'Custom status emoji';
      icon.referrerPolicy = 'no-referrer';
      icon.decoding = 'async';
      fields.customStatus.appendChild(icon);
    } else if (emojiText) {
      const icon = document.createElement('span');
      icon.className = 'discord-dialog__custom-emoji';
      icon.textContent = emojiText;
      fields.customStatus.appendChild(icon);
    }
    if (value) {
      const copy = document.createElement('span');
      copy.textContent = value;
      fields.customStatus.appendChild(copy);
    }
    fields.customStatus.hidden = false;
  }

  function formatClock(milliseconds) {
    const total = Math.max(0, Math.floor(Number(milliseconds) / 1000));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    return hours ? hours + ':' + String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0') : minutes + ':' + String(seconds).padStart(2, '0');
  }

  function isMusicActivity(activity) {
    const kind = String(activity && activity.kind || '').toLowerCase();
    return Boolean(activity && (activity.isMusic || kind === 'spotify' || kind === 'music'));
  }

  function renderTriggerPlayer(activity) {
    const start = Number(activity && activity.startedAt);
    const end = Number(activity && activity.endsAt);
    const mode = String(activity && activity.timestampMode || '');
    const duration = end - start;
    const supportsProgress = Boolean(
      fields.triggerPlayer && isMusicActivity(activity) &&
      (mode === 'range' || mode === 'progress') &&
      Number.isFinite(start) && start > 0 && Number.isFinite(end) && duration > 0
    );
    if (fields.triggerPlayer) fields.triggerPlayer.hidden = !supportsProgress;
    triggers.forEach((node) => node.classList.toggle('has-player', supportsProgress));
    if (!supportsProgress) return null;

    const elapsed = Math.min(duration, Math.max(0, Date.now() - start));
    const percent = Math.max(0, Math.min(100, Math.round(elapsed / duration * 100)));
    const elapsedText = formatClock(elapsed);
    const totalText = formatClock(duration);
    text(fields.triggerPlayerCurrent, elapsedText, '0:00');
    text(fields.triggerPlayerTotal, totalText, '0:00');
    if (fields.triggerPlayerFill) fields.triggerPlayerFill.style.width = percent + '%';
    if (fields.triggerPlayerTrack) {
      fields.triggerPlayerTrack.setAttribute('aria-valuenow', String(percent));
      fields.triggerPlayerTrack.setAttribute('aria-valuetext', elapsedText + ' of ' + totalText);
    }
    return { elapsedText, totalText, percent };
  }

  function triggerAccessibleLabel(snapshot, statusAndActivity, timing) {
    const status = formatStatus(snapshot && snapshot.status);
    const statusLabel = PRESENCE_LABELS[status] || 'Status unavailable';
    const accountName = String(snapshot && (snapshot.displayName || snapshot.username) || 'loxdpsy');
    const handle = String(snapshot && snapshot.username || 'loxd_psy');
    const activityPart = statusAndActivity ? ', ' + statusAndActivity : '';
    const timingPart = timing ? ', music playback ' + timing.elapsedText + ' of ' + timing.totalText : '';
    return 'Open Discord activity for ' + accountName + ' (@' + handle.replace(/^@/, '') + '): ' + statusLabel + activityPart + timingPart;
  }

  function renderPrimaryTiming(activity, now = Date.now()) {
    const start = Number(activity && activity.startedAt);
    const end = Number(activity && activity.endsAt);
    const mode = String(activity && activity.timestampMode || '');
    const supportsProgress = Boolean(fields.progress && (mode === 'range' || mode === 'progress') && Number.isFinite(start) && Number.isFinite(end) && end > start);
    if (fields.progress) {
      fields.progress.hidden = !supportsProgress;
      if (supportsProgress) {
        const elapsed = Math.min(end - start, Math.max(0, now - start));
        const percent = Math.max(0, Math.min(100, Math.round(elapsed / (end - start) * 100)));
        text(fields.progressCurrent, formatClock(elapsed), '0:00');
        text(fields.progressTotal, formatClock(end - start), '0:00');
        if (fields.progressFill) fields.progressFill.style.width = percent + '%';
        if (fields.progressTrack) fields.progressTrack.setAttribute('aria-valuenow', String(percent));
      }
    }
    if (!fields.primaryTime) return;
    let label = '';
    if (mode === 'since' && Number.isFinite(end) && end > 0) {
      label = 'Ends at ' + new Date(end).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    } else if (Number.isFinite(start) && start > 0 && !supportsProgress) {
      label = mode === 'elapsed' ? elapsedTime(start, now) : timeAgo(start, now);
    }
    text(fields.primaryTime, label);
    if (label && mode === 'elapsed') fields.primaryTime.title = 'Started ' + timeAgo(start, now).replace(/^Started /, '');
    else fields.primaryTime.removeAttribute('title');
    fields.primaryTime.hidden = !label || Boolean(fields.progress && !fields.progress.hidden);
  }

  function elapsedTime(startedAt, now = Date.now()) {
    const start = Number(startedAt);
    if (!Number.isFinite(start) || start <= 0) return '';
    return formatClock(Math.max(0, now - start)) + ' elapsed';
  }

  function startedLabel(startedAt, timestampMode, now = Date.now()) {
    return String(timestampMode || '') === 'elapsed'
      ? elapsedTime(startedAt, now)
      : timeAgo(startedAt, now);
  }

  function timeAgo(startedAt, now = Date.now()) {
    const start = Number(startedAt);
    if (!Number.isFinite(start) || start <= 0) return '';
    const seconds = Math.max(0, Math.floor((now - start) / 1000));
    if (seconds < 60) return 'Started just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return 'Started ' + minutes + ' min ago';
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return 'Started ' + hours + ' hr ago';
    const days = Math.floor(hours / 24);
    return 'Started ' + days + (days === 1 ? ' day' : ' days') + ' ago';
  }

  function createActivityCard(activity) {
    const card = document.createElement('article');
    card.className = 'discord-dialog__activity-card';
    card.setAttribute('role', 'listitem');
    if (activity && activity.kind) card.setAttribute('data-kind', String(activity.kind));

    const copy = document.createElement('div');
    copy.className = 'discord-dialog__activity-copy';
    const eyebrow = document.createElement('p');
    eyebrow.className = 'discord-dialog__activity-eyebrow';
    eyebrow.textContent = String(activity && activity.eyebrow || activity && activity.name || 'Discord activity');
    copy.appendChild(eyebrow);

    const titleText = String(activity && activity.title || activity && activity.name || 'Activity');
    const link = cleanHttpsUrl(activity && activity.link);
    let title;
    if (link) {
      title = document.createElement('a');
      title.href = link;
      title.target = '_blank';
      title.rel = 'noopener noreferrer';
      title.textContent = titleText;
      title.setAttribute('aria-label', 'Open ' + titleText + ' activity link');
    } else {
      title = document.createElement('strong');
      title.textContent = titleText;
    }
    title.className = 'discord-dialog__activity-card-title';
    copy.appendChild(title);

    if (activity && activity.subtitle) {
      const subtitle = document.createElement('p');
      subtitle.className = 'discord-dialog__activity-card-sub';
      subtitle.textContent = String(activity.subtitle);
      copy.appendChild(subtitle);
    }
    const details = [];
    const timestampMode = String(activity && activity.timestampMode || '');
    const startedAt = Number(activity && activity.startedAt);
    const endsAt = Number(activity && activity.endsAt);
    let started = '';
    if (timestampMode === 'since' && endsAt > Date.now()) {
      const until = new Date(endsAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      details.push('Ends at ' + until);
    } else {
      started = startedLabel(startedAt, timestampMode);
      if (started) details.push(started);
    }
    const party = activity && activity.party;
    if (party && party.size && party.size[0] != null) {
      details.push(String(party.size[0]) + (party.size[1] ? ' / ' + String(party.size[1]) : '') + ' in party');
    }
    if (activity && activity.joinable) details.push('Joinable');
    if (details.length) {
      const stamp = document.createElement('span');
      stamp.className = 'discord-dialog__activity-time';
      if (started) {
        const startedTime = document.createElement('time');
        startedTime.className = 'discord-dialog__activity-started';
        startedTime.setAttribute('data-started-at', String(startedAt));
        startedTime.setAttribute('data-timestamp-mode', timestampMode === 'elapsed' ? 'elapsed' : 'relative');
        startedTime.setAttribute('datetime', new Date(startedAt).toISOString());
        startedTime.title = 'Activity started ' + new Date(startedAt).toLocaleString();
        startedTime.textContent = started;
        stamp.appendChild(startedTime);
        if (details.length > 1) stamp.appendChild(document.createTextNode(' · ' + details.slice(1).join(' · ')));
      } else {
        stamp.textContent = details.join(' · ');
      }
      copy.appendChild(stamp);
    }
    card.appendChild(copy);

    const artUrl = cleanHttpsUrl(activity && activity.art);
    const secondaryArtUrl = cleanHttpsUrl(activity && activity.secondaryArt);
    if (artUrl) {
      const artWrap = document.createElement('span');
      artWrap.className = 'discord-dialog__activity-card-art-wrap';
      const art = document.createElement('img');
      art.className = 'discord-dialog__activity-card-art';
      art.src = artUrl;
      art.alt = titleText + ' artwork';
      art.loading = 'lazy';
      art.decoding = 'async';
      art.referrerPolicy = 'no-referrer';
      artWrap.appendChild(art);
      if (secondaryArtUrl) {
        const secondary = document.createElement('img');
        secondary.className = 'discord-dialog__activity-card-art-secondary';
        secondary.src = secondaryArtUrl;
        secondary.alt = activity.secondaryText ? String(activity.secondaryText) + ' activity artwork' : 'Additional activity artwork';
        secondary.loading = 'lazy';
        secondary.decoding = 'async';
        secondary.referrerPolicy = 'no-referrer';
        artWrap.appendChild(secondary);
      }
      card.appendChild(artWrap);
    }
    return card;
  }

  function renderExtraActivities(snapshot, selected) {
    if (!fields.extras || !fields.activities) return;
    const list = selected && Array.isArray(selected.list) ? selected.list : [];
    const extras = list.filter((item, index) => index !== (selected ? selected.index : -1));
    const signature = extras.map((item) => [item.kind, item.eyebrow, item.title, item.subtitle, item.art, item.secondaryArt, item.startedAt, item.endsAt, item.timestampMode, item.joinable, JSON.stringify(item.party || null)].join('|')).join('||');
    if (signature !== renderedActivityKey) {
      fields.activities.replaceChildren();
      extras.forEach((item) => fields.activities.appendChild(createActivityCard(item)));
      renderedActivityKey = signature;
    }
    fields.extras.hidden = extras.length === 0;
    text(fields.extraCount, extras.length + (extras.length === 1 ? ' more activity' : ' more activities'));
  }

  function renderExtraActivityTimes(now = Date.now()) {
    if (!fields.activities || typeof fields.activities.querySelectorAll !== 'function') return;
    Array.from(fields.activities.querySelectorAll('.discord-dialog__activity-started')).forEach((node) => {
      const start = Number(node.getAttribute('data-started-at'));
      if (!Number.isFinite(start) || start <= 0) return;
      const mode = node.getAttribute('data-timestamp-mode') === 'elapsed' ? 'elapsed' : 'relative';
      text(node, startedLabel(start, mode, now));
    });
  }

  function miniActivityText(snapshot, primary) {
    if (primary) {
      const title = String(primary.title || primary.name || '').trim();
      const subtitle = String(primary.subtitle || '').trim();
      if (primary.kind === 'spotify' || primary.isMusic) {
        const artist = subtitle.split(/\s*[·|]\s*/)[0];
        return ['♫', title, artist].filter(Boolean).join(' · ');
      }
      const name = String(primary.name || '').trim();
      const eyebrow = String(primary.eyebrow || (name ? 'Playing ' + name : 'Discord activity')).trim();
      const detail = title && title.toLowerCase() !== name.toLowerCase() ? title : '';
      return [eyebrow, detail].filter(Boolean).join(' · ');
    }
    const custom = snapshot && snapshot.customStatus;
    if (custom && (custom.text || custom.emojiText)) return [custom.emojiText, custom.text].filter(Boolean).join(' ');
    return '';
  }

  function renderTriggerActivity(node, value) {
    const label = String(value || '');
    const copies = node.querySelectorAll ? Array.from(node.querySelectorAll('.nav__discord-activity-copy')) : [];
    if (copies.length) copies.forEach((copy) => text(copy, label));
    else text(node, label);
    node.classList.toggle('is-marquee', label.length >= 18);
  }

  function triggerActivitySignature(snapshot, selected) {
    if (selected && selected.item) {
      const activity = selected.item;
      return JSON.stringify([
        'activity', activity.kind || '', activity.name || '', activity.eyebrow || '',
        activity.title || '', activity.subtitle || '', activity.art || '',
        activity.secondaryArt || '', activity.startedAt || 0,
        activity.party || null
      ]);
    }
    const custom = snapshot && snapshot.customStatus;
    const customText = String(custom && custom.text || '').trim();
    const emojiText = String(custom && custom.emojiText || '').trim();
    const emojiImage = String(custom && custom.emojiImage || '').trim();
    return customText || emojiText || emojiImage
      ? JSON.stringify(['custom', customText, emojiText, emojiImage])
      : '';
  }

  function animateTriggerActivity(state) {
    if (triggerMotionResetTimer != null) window.clearTimeout(triggerMotionResetTimer);
    const motionClass = state === 'ended' ? 'is-activity-ended' : 'is-activity-changing';
    triggers.forEach((node) => {
      node.classList.remove('is-activity-changing', 'is-activity-ended');
      // Reflow lets the same one-shot animation replay when consecutive updates use the same state.
      void node.offsetWidth;
      node.setAttribute('data-activity-motion', state);
      node.classList.add(motionClass);
    });
    triggerMotionResetTimer = window.setTimeout(() => {
      triggers.forEach((node) => {
        node.classList.remove('is-activity-changing', 'is-activity-ended');
        node.removeAttribute('data-activity-motion');
      });
      triggerMotionResetTimer = null;
    }, 1050);
  }

  function renderPresence(snapshot) {
    if (!snapshot) return;
    const status = formatStatus(snapshot.status);
    const statusLabel = PRESENCE_LABELS[status] || 'Status unavailable';
    const selected = selectedActivity(snapshot);
    const nextTriggerActivityKey = triggerActivitySignature(snapshot, selected);
    if (renderedTriggerActivityKey !== null && nextTriggerActivityKey !== renderedTriggerActivityKey) {
      animateTriggerActivity(nextTriggerActivityKey ? 'changed' : 'ended');
    }
    renderedTriggerActivityKey = nextTriggerActivityKey;
    const primary = summaryFor(snapshot);
    const accountName = String(snapshot.displayName || snapshot.username || 'loxdpsy');
    const handle = String(snapshot.username || 'loxd_psy');
    const connected = snapshot.connectionMode === 'live';
    const statusAndActivity = miniActivityText(snapshot, selected && selected.item);

    text(fields.title, accountName, 'loxdpsy');
    text(fields.handle, '@' + handle.replace(/^@/, ''), '@loxd_psy');
    text(fields.presence, statusLabel, 'Status unavailable');
    if (fields.presence) fields.presence.setAttribute('data-presence', status);
    if (fields.connectionLabel) text(fields.connectionLabel, connectionLabel(snapshot), 'Connecting to Lanyard');
    else text(fields.connection, connectionLabel(snapshot), 'Connecting to Lanyard');
    if (fields.connection) fields.connection.setAttribute('data-state', snapshot.connectionMode || 'connecting');
    text(fields.type, primary.eyebrow, 'Discord status');
    const moveActivityText = supportsActivityMarquee(primary);
    renderActivityLine(fields.activityTitle, primary.title, 'currently doing nothing', { animate: moveActivityText, minLength: 22 });
    renderActivityLine(fields.subtitle, primary.subtitle, 'No active activity', { animate: moveActivityText, minLength: 28 });
    renderDevices(snapshot.devices);
    renderCustomStatus(snapshot.customStatus);
    renderPrimaryTiming(primary);
    const triggerTiming = renderTriggerPlayer(primary);

    setAvatar(snapshot.avatar, 'Discord avatar for @' + handle.replace(/^@/, ''));
    const artSrc = cleanHttpsUrl(primary.art);
    updateTriggerArt(artSrc || cleanHttpsUrl(primary.secondaryArt));
    if (fields.artWrap && fields.art) {
      fields.artWrap.hidden = !artSrc;
      if (artSrc) {
        if (fields.art.src !== artSrc) fields.art.src = artSrc;
        fields.art.alt = primary.title ? primary.title + ' artwork' : 'Discord activity artwork';
      }
    }

    renderExtraActivities(snapshot, selected);
    triggers.forEach((node) => {
      node.setAttribute('data-presence', status);
      node.classList.toggle('has-activity', Boolean(statusAndActivity));
      node.setAttribute('aria-label', triggerAccessibleLabel(snapshot, statusAndActivity, triggerTiming));
      node.setAttribute('data-tip', TRIGGER_TOOLTIP);
      const dot = node.querySelector('.nav__discord-dot');
      if (dot) dot.setAttribute('data-presence', status);
      const activity = node.querySelector('.nav__discord-activity');
      if (activity) {
        renderTriggerActivity(activity, statusAndActivity);
        activity.hidden = !statusAndActivity;
      }
    });
    dialog.setAttribute('data-presence', status);
    dialog.setAttribute('data-connection', connected ? 'live' : (snapshot.connectionMode || 'waiting'));
    if (fields.footNote) {
      const updated = Number(snapshot.lastUpdated);
      const age = Number.isFinite(updated) && updated > 0 ? Math.max(0, Math.floor((Date.now() - updated) / 1000)) : null;
      const freshness = age == null ? '' : age < 5 ? ' · updated just now' : age < 60 ? ' · updated ' + age + 's ago' : ' · updated ' + Math.floor(age / 60) + 'm ago';
      text(fields.footNote, (connected ? 'Live Lanyard presence' : snapshot.connectionMode === 'rest' ? 'Lanyard REST snapshot' : 'Public Discord presence') + freshness);
    }
  }

  function syncFromPresence() {
    const snapshot = liveSnapshot
      ? {
          ...liveSnapshot,
          connectionMode: connectionState.mode || liveSnapshot.connectionMode || 'connecting',
          pingMs: connectionState.pingMs != null ? connectionState.pingMs : liveSnapshot.pingMs,
          lastUpdated: liveSnapshot.lastUpdated || connectionState.lastLiveAt || 0
        }
      : {
          displayName: 'loxdpsy',
          username: 'loxd_psy',
          avatar: fallbackAvatar,
          status: 'unknown',
          connectionMode: connectionState.mode,
          pingMs: connectionState.pingMs,
          lastUpdated: connectionState.lastLiveAt,
          devices: [],
          activities: [],
          selectedIndex: 0,
          customStatus: null
        };
    renderPresence(snapshot);
  }

  function acceptPresence(event) {
    const detail = event && event.detail;
    if (!detail || typeof detail !== 'object') return;
    liveSnapshot = detail;
    connectionState = {
      mode: detail.connectionMode || connectionState.mode,
      pingMs: detail.pingMs != null ? detail.pingMs : connectionState.pingMs,
      lastLiveAt: detail.lastUpdated || connectionState.lastLiveAt
    };
    syncFromPresence();
  }

  function acceptConnection(event) {
    const detail = event && event.detail;
    if (!detail || typeof detail !== 'object') return;
    connectionState = {
      mode: detail.mode || connectionState.mode,
      pingMs: detail.pingMs != null ? detail.pingMs : connectionState.pingMs,
      lastLiveAt: detail.lastLiveAt || connectionState.lastLiveAt
    };
    syncFromPresence();
  }

  function openDialog(sourceTrigger) {
    if (dialog.open) return;
    syncFromPresence();
    setDialogCursorMode(true);
    try {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    } catch {
      dialog.setAttribute('open', '');
    }
    dialog.setAttribute('data-open-mode', 'modal');
    dialog.setAttribute('aria-modal', 'true');
    setExpanded(true);
    const focusTarget = closeButton || sourceTrigger || trigger;
    if (focusTarget && typeof focusTarget.focus === 'function') {
      try { focusTarget.focus({ preventScroll: true }); }
      catch { focusTarget.focus(); }
    }
  }

  function closeDialog(restoreFocus) {
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    dialog.removeAttribute('data-open-mode');
    dialog.removeAttribute('aria-modal');
    setExpanded(false);
    setDialogCursorMode(false);
    if (restoreFocus && trigger && trigger.isConnected) {
      try { trigger.focus({ preventScroll: true }); }
      catch { trigger.focus(); }
    }
  }

  window.addEventListener('loxdpsy:discord-presence', acceptPresence);
  window.addEventListener('loxdpsy:discord-connection', acceptConnection);

  triggers.forEach((node) => node.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    openDialog(node);
  }));
  if (closeButton) closeButton.addEventListener('click', () => closeDialog(true));
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog && dialog.getAttribute('data-open-mode') === 'modal') closeDialog(true);
  });
  dialog.addEventListener('cancel', () => closeDialog(true));
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    dialog.removeAttribute('data-open-mode');
    dialog.removeAttribute('aria-modal');
    setExpanded(false);
    setDialogCursorMode(false);
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncFromPresence();
  });
  window.addEventListener('hashchange', () => {
    if (dialog.open) closeDialog(false);
  });
  window.setInterval(() => {
    if (document.hidden || !liveSnapshot) return;
    const selected = selectedActivity(liveSnapshot);
    const activity = selected ? selected.item : null;
    const now = Date.now();
    renderPrimaryTiming(activity, now);
    renderExtraActivityTimes(now);
    const timing = renderTriggerPlayer(activity);
    const activityLabel = miniActivityText(liveSnapshot, activity);
    triggers.forEach((node) => node.setAttribute('aria-label', triggerAccessibleLabel(liveSnapshot, activityLabel, timing)));
  }, 1000);

  syncFromPresence();
})();
