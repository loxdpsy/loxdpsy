/* Hover preview and accessible click/tap dialog for the live Discord presence card. */
(function initDiscordActivityDialog() {
  'use strict';

  if (typeof document === 'undefined') return;

  const trigger = document.getElementById('discord-activity-trigger');
  const dialog = document.getElementById('discord-activity-dialog');
  const closeButton = document.getElementById('discord-dialog-close');
  const panel = dialog && dialog.querySelector('.discord-dialog__panel');
  if (!trigger || !dialog) return;

  const $ = (id) => document.getElementById(id);
  const fields = {
    title: $('discord-dialog-title'),
    avatar: $('discord-dialog-avatar'),
    presence: $('discord-dialog-presence'),
    connection: $('discord-dialog-connection'),
    type: $('discord-dialog-activity-type'),
    activityTitle: $('discord-dialog-activity-title'),
    subtitle: $('discord-dialog-activity-sub'),
    artWrap: $('discord-dialog-art-wrap'),
    art: $('discord-dialog-art'),
    liveDot: $('nav-discord-live-dot')
  };
  const fallbackAvatar = fields.avatar ? fields.avatar.getAttribute('src') : '';
  let hoverOpenTimer = null;
  let hoverCloseTimer = null;
  let pointerOnTrigger = false;
  let pointerOnPanel = false;

  function setText(node, value, fallback) {
    if (node) node.textContent = value || fallback;
  }

  function syncFromLiveCard() {
    const card = $('gi-rpc-card');
    if (!card) return;

    const name = $('gi-rpc-display');
    const avatar = $('gi-rpc-main-avatar');
    const wsLabel = $('gi-rpc-ws-label');
    const actType = $('gi-rpc-act-type');
    const actTitle = $('gi-rpc-act-title');
    const actSub = $('gi-rpc-act-sub');
    const artWrap = $('gi-rpc-art-wrap');
    const art = $('gi-rpc-art');
    const accountName = name && name.textContent.trim() ? name.textContent.trim() : 'loxdpsy';
    const connectionLabel = wsLabel && wsLabel.textContent.trim() ? wsLabel.textContent.trim() : 'Connecting';
    const title = actTitle && actTitle.textContent.trim() ? actTitle.textContent.trim() : 'currently doing nothing';
    const subtitle = actSub && actSub.textContent.trim() ? actSub.textContent.trim() : 'No active activity';
    const type = actType && actType.textContent.trim() ? actType.textContent.trim() : 'Discord status';
    const rawStatus = String(card.getAttribute('data-status') || 'offline').toLowerCase();
    const statusNames = {
      online: 'Online', idle: 'Idle', dnd: 'Do Not Disturb', offline: 'Offline', invisible: 'Invisible'
    };
    const presence = statusNames[rawStatus] || rawStatus.replace(/[-_]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
    const connected = /live|connected/i.test(connectionLabel);
    const avatarSrc = avatar && (avatar.currentSrc || avatar.getAttribute('src'));
    const artSrc = art && (art.currentSrc || art.getAttribute('src'));
    const hasArt = Boolean(artSrc && artWrap && !artWrap.hidden && !/^data:image\/gif;base64,R0lGODlhAQABA/.test(artSrc));

    setText(fields.title, accountName, 'loxdpsy');
    setText(fields.presence, presence, 'Offline');
    setText(fields.connection, connectionLabel, 'Connecting');
    setText(fields.type, type, 'Discord status');
    setText(fields.activityTitle, title, 'currently doing nothing');
    setText(fields.subtitle, subtitle, 'No active activity');

    if (fields.avatar && avatarSrc) fields.avatar.src = avatarSrc;
    else if (fields.avatar && fallbackAvatar) fields.avatar.src = fallbackAvatar;
    if (fields.artWrap && fields.art) {
      fields.artWrap.hidden = !hasArt;
      if (hasArt) {
        fields.art.src = artSrc;
        fields.art.alt = title ? title + ' artwork' : 'Discord activity artwork';
      }
    }

    trigger.classList.toggle('is-live', connected);
    if (fields.liveDot) fields.liveDot.classList.toggle('is-live', connected);
    trigger.setAttribute('aria-label', 'Open Discord activity for ' + accountName + ': ' + title);
    dialog.setAttribute('data-connection', connected ? 'live' : 'waiting');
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

  function openDialog(options) {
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
      trigger.setAttribute('aria-expanded', 'true');
      return;
    }

    if (dialog.open && dialog.getAttribute('data-open-mode') !== 'hover') return;
    if (dialog.open && typeof dialog.close === 'function') dialog.close();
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
    trigger.setAttribute('aria-expanded', 'true');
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
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus && trigger.isConnected) {
      try { trigger.focus({ preventScroll: true }); }
      catch { trigger.focus(); }
    }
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

  trigger.addEventListener('pointerenter', (event) => {
    pointerOnTrigger = true;
    if (!supportsHover(event)) return;
    clearHoverTimers();
    hoverOpenTimer = setTimeout(() => {
      hoverOpenTimer = null;
      if (pointerOnTrigger && !dialog.open) openDialog({ hover: true });
    }, 420);
  });
  trigger.addEventListener('pointerleave', () => {
    pointerOnTrigger = false;
    if (hoverOpenTimer) {
      clearTimeout(hoverOpenTimer);
      hoverOpenTimer = null;
    }
    scheduleHoverClose();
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

  trigger.addEventListener('click', () => {
    clearHoverTimers();
    openDialog();
  });
  if (closeButton) closeButton.addEventListener('click', () => closeDialog(true));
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
      trigger.setAttribute('aria-expanded', 'false');
      clearHoverTimers();
    }
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    dialog.removeAttribute('data-open-mode');
    dialog.removeAttribute('aria-modal');
    trigger.setAttribute('aria-expanded', 'false');
    clearHoverTimers();
  });
  document.addEventListener('pointerdown', (event) => {
    const mode = dialog.getAttribute('data-open-mode');
    if (mode !== 'hover' && mode !== 'pinned') return;
    if (dialog.contains(event.target) || trigger.contains(event.target)) return;
    closeDialog(false);
  });

  const liveCard = $('gi-rpc-card');
  if (liveCard && typeof MutationObserver === 'function') {
    const observer = new MutationObserver(syncFromLiveCard);
    observer.observe(liveCard, {
      attributes: true,
      childList: true,
      characterData: true,
      subtree: true,
      attributeFilter: ['data-status', 'src', 'hidden']
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncFromLiveCard();
  });
  window.addEventListener('hashchange', () => {
    if (dialog.open) closeDialog(false);
  });

  syncFromLiveCard();
})();
