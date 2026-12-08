/* Hover preview and accessible click/tap dialog for the live Discord presence card. */
(function initDiscordActivityDialog() {
  'use strict';

  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const trigger = document.getElementById('discord-activity-trigger');
  const triggers = [trigger, document.getElementById('discord-dock-trigger')].filter(Boolean);
  const dialog = document.getElementById('discord-activity-dialog');
  const closeButton = document.getElementById('discord-dialog-close');
  const fullCardLink = document.getElementById('discord-dialog-full-card');
  const panel = dialog && dialog.querySelector('.discord-dialog__panel');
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
    footNote: $('discord-dialog-foot-note')
  };
  const fallbackAvatar = fields.avatar ? fields.avatar.getAttribute('src') : '';
  const PRESENCE_LABELS = {
    online: 'Online',
    idle: 'Idle',
    dnd: 'Do Not Disturb',
    offline: 'Offline',
    unknown: 'Status unavailable'
  };
  let liveSnapshot = null;
  let connectionState = { mode: 'connecting', pingMs: null, lastLiveAt: 0 };
  let activeTrigger = trigger;
  let hoverOpenTimer = null;
  let hoverCloseTimer = null;
  let syncFrame = 0;
  let pointerOnTrigger = false;
  let pointerOnPanel = false;
  let renderedActivityKey = '';

  function text(node, value, fallback) {
    if (node) node.textContent = value == null || value === '' ? (fallback || '') : String(value);
  }

  function setExpanded(expanded) {
    triggers.forEach((node) => node.setAttribute('aria-expanded', String(Boolean(expanded))));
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
    fields.devices.replaceChildren();
    fields.devices.hidden = names.length === 0;
    names.forEach((name) => {
      const chip = document.createElement('span');
      chip.className = 'discord-dialog__device';
      chip.textContent = name;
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

  function renderPrimaryTiming(activity) {
    const start = Number(activity && activity.startedAt);
    const end = Number(activity && activity.endsAt);
    const mode = String(activity && activity.timestampMode || '');
    const supportsProgress = Boolean(fields.progress && (mode === 'range' || mode === 'progress') && Number.isFinite(start) && Number.isFinite(end) && end > start);
    if (fields.progress) {
      fields.progress.hidden = !supportsProgress;
      if (supportsProgress) {
        const elapsed = Math.min(end - start, Math.max(0, Date.now() - start));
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
      label = timeAgo(start);
    }
    text(fields.primaryTime, label);
    fields.primaryTime.hidden = !label || Boolean(fields.progress && !fields.progress.hidden);
  }

  function timeAgo(startedAt) {
    const start = Number(startedAt);
    if (!Number.isFinite(start) || start <= 0) return '';
    const seconds = Math.max(0, Math.floor((Date.now() - start) / 1000));
    if (seconds < 60) return 'Started just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return 'Started ' + minutes + ' min ago';
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return 'Started ' + hours + ' hr ago';
    return 'Started ' + Math.floor(hours / 24) + ' days ago';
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
    const started = timeAgo(activity && activity.startedAt);
    const timestampMode = String(activity && activity.timestampMode || '');
    const endsAt = Number(activity && activity.endsAt);
    if (timestampMode === 'since' && endsAt > Date.now()) {
      const until = new Date(endsAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      details.push('Ends at ' + until);
    } else if (started) {
      details.push(started);
    }
    const party = activity && activity.party;
    if (party && party.size && party.size[0] != null) {
      details.push(String(party.size[0]) + (party.size[1] ? ' / ' + String(party.size[1]) : '') + ' in party');
    }
    if (activity && activity.joinable) details.push('Joinable');
    if (details.length) {
      const stamp = document.createElement('span');
      stamp.className = 'discord-dialog__activity-time';
      stamp.textContent = details.join(' · ');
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

  function renderPresence(snapshot) {
    if (!snapshot) return;
    const status = formatStatus(snapshot.status);
    const statusLabel = PRESENCE_LABELS[status] || 'Status unavailable';
    const selected = selectedActivity(snapshot);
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
    text(fields.activityTitle, primary.title, 'currently doing nothing');
    text(fields.subtitle, primary.subtitle, 'No active activity');
    renderDevices(snapshot.devices);
    renderCustomStatus(snapshot.customStatus);
    renderPrimaryTiming(primary);

    setAvatar(snapshot.avatar, 'Discord avatar for @' + handle.replace(/^@/, ''));
    const artSrc = cleanHttpsUrl(primary.art);
    if (fields.artWrap && fields.art) {
      fields.artWrap.hidden = !artSrc;
      if (artSrc) {
        if (fields.art.src !== artSrc) fields.art.src = artSrc;
        fields.art.alt = primary.title ? primary.title + ' artwork' : 'Discord activity artwork';
      }
    }

    renderExtraActivities(snapshot, selected);
    const announce = statusAndActivity ? statusAndActivity : statusLabel;
    const label = 'Open Discord activity for ' + accountName + ' (@' + handle.replace(/^@/, '') + '): ' + statusLabel + (statusAndActivity ? ', ' + announce : '');
    triggers.forEach((node) => {
      node.setAttribute('data-presence', status);
      node.classList.toggle('has-activity', Boolean(statusAndActivity));
      node.setAttribute('aria-label', label);
      node.setAttribute('data-tip', label);
      const dot = node.querySelector('.nav__discord-dot');
      if (dot) dot.setAttribute('data-presence', status);
      const activity = node.querySelector('.nav__discord-activity');
      if (activity) {
        text(activity, statusAndActivity);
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

  function syncFromLiveCard() {
    const card = $('gi-rpc-card');
    if (!card) return;

    const name = $('gi-rpc-display');
    const username = $('gi-rpc-username');
    const avatar = $('gi-rpc-dc-avatar') || $('gi-rpc-main-avatar');
    const wsLabel = $('gi-rpc-ws-label');
    const actType = $('gi-rpc-act-type');
    const actTitle = $('gi-rpc-act-title');
    const actSub = $('gi-rpc-act-sub');
    const artWrap = $('gi-rpc-art-wrap');
    const art = $('gi-rpc-art');
    const rawStatus = String(card.getAttribute('data-status') || 'unknown').toLowerCase();
    const title = actTitle && actTitle.textContent.trim() ? actTitle.textContent.trim() : '';
    const type = actType && actType.textContent.trim() ? actType.textContent.trim() : '';
    const artSrc = art && (art.currentSrc || art.getAttribute('src'));
    const hasArt = Boolean(artSrc && artWrap && !artWrap.hidden && !isPlaceholderImage(artSrc));
    const fallbackActivity = title && !/^(connecting to lanyard|waiting for live discord presence)$/i.test(title)
      ? [{
          kind: /spotify|listening/i.test(type) ? 'spotify' : 'activity',
          name: type || 'Discord activity',
          eyebrow: type || 'Discord activity',
          title,
          subtitle: actSub && actSub.textContent.trim() || '',
          art: hasArt ? artSrc : '',
          link: '',
          startedAt: 0
        }]
      : [];
    const label = wsLabel && wsLabel.textContent.trim() ? wsLabel.textContent.trim() : 'Connecting';
    const modeFromCard = /live|connected/i.test(label) ? 'live' : /snapshot/i.test(label) ? 'rest' : connectionState.mode;
    const snapshot = liveSnapshot ? {
      ...liveSnapshot,
      connectionMode: connectionState.mode || liveSnapshot.connectionMode || modeFromCard,
      pingMs: connectionState.pingMs != null ? connectionState.pingMs : liveSnapshot.pingMs
    } : {
      displayName: name && name.textContent.trim() || 'loxdpsy',
      username: username && username.textContent.trim() || 'loxd_psy',
      avatar: avatar && (avatar.currentSrc || avatar.getAttribute('src')) || fallbackAvatar,
      status: rawStatus,
      connectionMode: modeFromCard,
      pingMs: connectionState.pingMs,
      lastUpdated: connectionState.lastLiveAt || 0,
      devices: [],
      activities: fallbackActivity,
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
    syncFromLiveCard();
  }

  function acceptConnection(event) {
    const detail = event && event.detail;
    if (!detail || typeof detail !== 'object') return;
    connectionState = {
      mode: detail.mode || connectionState.mode,
      pingMs: detail.pingMs != null ? detail.pingMs : connectionState.pingMs,
      lastLiveAt: detail.lastLiveAt || connectionState.lastLiveAt
    };
    syncFromLiveCard();
  }

  function scheduleSync() {
    if (syncFrame) return;
    const run = () => {
      syncFrame = 0;
      syncFromLiveCard();
    };
    syncFrame = typeof window.requestAnimationFrame === 'function' ? window.requestAnimationFrame(run) : window.setTimeout(run, 0);
  }

  function clearHoverTimers() {
    if (hoverOpenTimer) {
      clearTimeout(hoverOpenTimer);
      hoverOpenTimer = null;
    }
    if (hoverCloseTimer) {
      clearTimeout(hoverCloseTimer);
      hoverCloseTimer = null;
    }
  }

  function openDialog(options, sourceTrigger) {
    if (sourceTrigger) activeTrigger = sourceTrigger;
    const fromHover = Boolean(options && options.hover);
    syncFromLiveCard();

    if (fromHover) {
      if (dialog.open) return;
      try {
        if (typeof dialog.show === 'function') dialog.show();
        else dialog.setAttribute('open', '');
      } catch {
        dialog.setAttribute('open', '');
      }
      dialog.setAttribute('data-open-mode', 'hover');
      dialog.removeAttribute('aria-modal');
      setExpanded(true);
      return;
    }

    if (dialog.open && dialog.getAttribute('data-open-mode') === 'modal') return;
    if (dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
    if (!dialog.open) {
      try {
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
      } catch {
        dialog.setAttribute('open', '');
      }
    }
    dialog.setAttribute('data-open-mode', 'modal');
    dialog.setAttribute('aria-modal', 'true');
    setExpanded(true);
    if (closeButton) {
      try { closeButton.focus({ preventScroll: true }); }
      catch { closeButton.focus(); }
    }
  }

  function closeDialog(restoreFocus) {
    clearHoverTimers();
    pointerOnPanel = false;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    dialog.removeAttribute('data-open-mode');
    dialog.removeAttribute('aria-modal');
    setExpanded(false);
    const focusTarget = activeTrigger && activeTrigger.isConnected && !activeTrigger.hidden ? activeTrigger : trigger;
    if (restoreFocus && focusTarget.isConnected) {
      try { focusTarget.focus({ preventScroll: true }); }
      catch { focusTarget.focus(); }
    }
  }

  function openFullActivityCard(event) {
    if (event) event.preventDefault();
    clearHoverTimers();
    closeDialog(false);

    const page = document.documentElement && document.documentElement.getAttribute('data-page');
    if (page !== 'genshin') {
      if (typeof window.__switchSitePage === 'function') {
        window.__switchSitePage('genshin', {
          sfx: false,
          anchor: '#gi-rpc-card',
          scrollToTop: false,
          instant: true,
          skipTransition: true
        });
      } else {
        const genshinTab = $('ptab-genshin');
        if (genshinTab && typeof genshinTab.click === 'function') genshinTab.click();
      }
    }

    try {
      if (window.history && typeof window.history.replaceState === 'function') {
        window.history.replaceState(null, '', '#gi-rpc-card');
      } else if (window.location) {
        window.location.hash = '#gi-rpc-card';
      }
    } catch {}

    const scrollToCard = () => {
      const card = $('gi-rpc-card');
      if (!card || typeof card.scrollIntoView !== 'function') return;
      let reduceMotion = false;
      try { reduceMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
      catch {}
      try { card.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
      catch { card.scrollIntoView(); }
    };
    if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(scrollToCard);
    else window.setTimeout(scrollToCard, 50);
  }

  function scheduleHoverClose() {
    if (!dialog.open || dialog.getAttribute('data-open-mode') !== 'hover') return;
    if (hoverCloseTimer) clearTimeout(hoverCloseTimer);
    hoverCloseTimer = setTimeout(() => {
      hoverCloseTimer = null;
      if (pointerOnTrigger || pointerOnPanel || dialog.getAttribute('data-open-mode') !== 'hover') return;
      closeDialog(false);
    }, 700);
  }

  function supportsHover(event) {
    if (event && event.pointerType === 'touch') return false;
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    }
    return Boolean(event && (event.pointerType === 'mouse' || event.pointerType === 'pen'));
  }

  window.addEventListener('loxdpsy:discord-presence', acceptPresence);
  window.addEventListener('loxdpsy:discord-connection', acceptConnection);

  triggers.forEach((node) => {
    node.addEventListener('pointerenter', (event) => {
      pointerOnTrigger = true;
      if (!supportsHover(event)) return;
      clearHoverTimers();
      hoverOpenTimer = setTimeout(() => {
        hoverOpenTimer = null;
        if (pointerOnTrigger && !dialog.open) openDialog({ hover: true }, node);
      }, 420);
    });
    node.addEventListener('pointerleave', () => {
      pointerOnTrigger = false;
      if (hoverOpenTimer) {
        clearTimeout(hoverOpenTimer);
        hoverOpenTimer = null;
      }
      scheduleHoverClose();
    });
  });
  if (panel) {
    panel.addEventListener('pointerenter', () => {
      pointerOnPanel = true;
      if (hoverCloseTimer) {
        clearTimeout(hoverCloseTimer);
        hoverCloseTimer = null;
      }
    });
    panel.addEventListener('pointerleave', () => {
      pointerOnPanel = false;
      scheduleHoverClose();
    });
    panel.addEventListener('pointerdown', () => {
      if (dialog.getAttribute('data-open-mode') === 'hover') {
        dialog.setAttribute('data-open-mode', 'pinned');
        clearHoverTimers();
      }
    });
    panel.addEventListener('focusin', () => {
      if (dialog.getAttribute('data-open-mode') === 'hover') {
        dialog.setAttribute('data-open-mode', 'pinned');
        clearHoverTimers();
      }
    });
  }

  triggers.forEach((node) => node.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    clearHoverTimers();
    openDialog(null, node);
  }));
  if (closeButton) closeButton.addEventListener('click', () => closeDialog(true));
  if (fullCardLink) fullCardLink.addEventListener('click', openFullActivityCard);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog && dialog.getAttribute('data-open-mode') === 'modal') closeDialog(true);
  });
  dialog.addEventListener('cancel', (event) => {
    if (dialog.getAttribute('data-open-mode') !== 'modal') {
      event.preventDefault();
      closeDialog(false);
    } else {
      dialog.removeAttribute('data-open-mode');
      dialog.removeAttribute('aria-modal');
      setExpanded(false);
      clearHoverTimers();
    }
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    dialog.removeAttribute('data-open-mode');
    dialog.removeAttribute('aria-modal');
    setExpanded(false);
    clearHoverTimers();
  });
  document.addEventListener('pointerdown', (event) => {
    const mode = dialog.getAttribute('data-open-mode');
    if (mode !== 'hover' && mode !== 'pinned') return;
    if (dialog.contains(event.target) || triggers.some((node) => node.contains(event.target))) return;
    closeDialog(false);
  });

  const liveCard = $('gi-rpc-card');
  if (liveCard && typeof MutationObserver === 'function') {
    const observer = new MutationObserver(scheduleSync);
    [
      liveCard,
      $('gi-rpc-display'),
      $('gi-rpc-username'),
      $('gi-rpc-dc-avatar'),
      $('gi-rpc-ws-label'),
      $('gi-rpc-act-type'),
      $('gi-rpc-act-title'),
      $('gi-rpc-act-sub'),
      $('gi-rpc-art-wrap'),
      $('gi-rpc-art')
    ].filter(Boolean).forEach((node) => {
      observer.observe(node, {
        attributes: true,
        childList: true,
        characterData: true,
        subtree: true,
        attributeFilter: ['data-status', 'src', 'hidden']
      });
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncFromLiveCard();
  });
  window.addEventListener('hashchange', () => {
    if (dialog.open) closeDialog(false);
  });
  window.setInterval(() => {
    if (document.hidden || !liveSnapshot) return;
    const selected = selectedActivity(liveSnapshot);
    if (selected) renderPrimaryTiming(selected.item);
  }, 1000);

  syncFromLiveCard();
})();
