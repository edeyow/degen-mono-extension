/* Popup Controller — Degen Mono Everywhere */
(() => {
  'use strict';

  const {
    CRYPTO_SITES,
    DEFAULT_SETTINGS,
    normalizeHost,
    isCryptoSite,
    sanitizeSettings,
    isActiveOnHost,
  } = globalThis.DEGEN_MONO;

  const els = {
    toggleMaster: document.getElementById('toggle-master'),
    statusPill: document.getElementById('status-pill'),
    siteModeBtns: Array.from(document.querySelectorAll('button[data-site-mode]')),
    cryptoSitesCount: document.getElementById('crypto-sites-count'),
    siteRow: document.getElementById('site-row'),
    siteHostname: document.getElementById('site-hostname'),
    siteBadge: document.getElementById('site-badge'),
    toggleSite: document.getElementById('toggle-site'),
    scopeBtns: Array.from(document.querySelectorAll('button[data-scope]')),
    faceBtns: Array.from(document.querySelectorAll('button[data-face]')),
    paletteBtns: Array.from(document.querySelectorAll('button[data-palette]')),
    copeRow: document.getElementById('cope-row'),
    toggleCope: document.getElementById('toggle-cope'),
    previewBox: document.getElementById('preview-box'),
    shortcutBadge: document.getElementById('shortcut-badge'),
    openShortcuts: document.getElementById('open-shortcuts'),
  };

  const STORES = /^(chromewebstore\.google|microsoftedge\.microsoft)\.com$/; // browsers keep extensions out of these

  let settings = sanitizeSettings(DEFAULT_SETTINGS);
  let activeHost = '';
  let hostSupported = false;
  let answer = null; // what the tab's own content script says, or null if there is none

  function setPressedGroup(buttons, attr, activeValue) {
    for (let i = 0; i < buttons.length; i++) {
      const btn = buttons[i];
      const match = btn.getAttribute(attr) === activeValue;
      btn.setAttribute('aria-pressed', match ? 'true' : 'false');
      btn.classList.toggle('is-active', match);
    }
  }

  function render() {
    // 1. Master power switch & status pill
    if (els.toggleMaster) {
      els.toggleMaster.checked = settings.enabled;
    }
    if (els.statusPill) {
      if (!settings.enabled) {
        els.statusPill.textContent = 'PAUSED';
        els.statusPill.dataset.state = 'off';
      } else if (!answer && hostSupported && isActiveOnHost(settings, activeHost)) {
        els.statusPill.textContent = 'RELOAD TAB'; // it was open before the install
        els.statusPill.dataset.state = 'off';
      } else if (!answer?.hasText || !isActiveOnHost(settings, answer.host)) {
        els.statusPill.textContent = 'OFF HERE';
        els.statusPill.dataset.state = 'off';
      } else if (settings.copeMode) {
        els.statusPill.textContent = 'COPE MODE';
        els.statusPill.dataset.state = 'cope';
      } else {
        els.statusPill.textContent = 'ACTIVE';
        els.statusPill.dataset.state = 'active';
      }
    }

    // 2. Site mode (All Websites vs Crypto Sites Only)
    setPressedGroup(els.siteModeBtns, 'data-site-mode', settings.siteMode);
    if (els.cryptoSitesCount) {
      els.cryptoSitesCount.title = CRYPTO_SITES.join(', ');
    }

    // 3. Per-site toggle ("On <hostname>")
    if (els.siteRow && els.siteHostname && els.toggleSite) {
      if (!hostSupported) {
        els.siteRow.classList.add('is-disabled');
        els.siteHostname.textContent = activeHost || 'browser page';
        els.toggleSite.checked = false;
        els.toggleSite.disabled = true;
        if (els.siteBadge) {
          els.siteBadge.textContent = '';
          els.siteBadge.hidden = true;
        }
      } else {
        const activeHere = isActiveOnHost(settings, activeHost);
        const hasOverride = Object.prototype.hasOwnProperty.call(settings.siteOverrides, activeHost);
        const crypto = isCryptoSite(activeHost);

        els.siteRow.classList.toggle('is-disabled', !settings.enabled);
        els.siteHostname.textContent = activeHost;
        els.toggleSite.checked = activeHere;
        els.toggleSite.disabled = !settings.enabled;

        if (els.siteBadge) {
          if (hasOverride) {
            els.siteBadge.textContent = 'CUSTOM';
            els.siteBadge.dataset.kind = 'custom';
            els.siteBadge.hidden = false;
          } else if (crypto) {
            els.siteBadge.textContent = 'CRYPTO';
            els.siteBadge.dataset.kind = 'crypto';
            els.siteBadge.hidden = false;
          } else {
            els.siteBadge.textContent = '';
            els.siteBadge.hidden = true;
          }
        }
      }
    }

    // 4. Scope selector (Whole Page vs Code & Addresses)
    setPressedGroup(els.scopeBtns, 'data-scope', settings.scope);

    setPressedGroup(els.faceBtns, 'data-face', settings.face);

    // 5. Palette selector (Auto, Dark, Light, Bloomberg, Solana)
    setPressedGroup(els.paletteBtns, 'data-palette', settings.palette);

    // 6. Cope Mode (ss01)
    if (els.toggleCope) {
      els.toggleCope.checked = settings.copeMode;
    }
    if (els.copeRow) {
      els.copeRow.classList.toggle('is-active', settings.copeMode);
    }

    // 7. Live mini preview strip
    if (els.previewBox) {
      els.previewBox.dataset.palette = settings.palette;
      els.previewBox.dataset.face = settings.face;
      els.previewBox.dataset.cope = settings.copeMode ? '1' : '0';
      els.previewBox.dataset.enabled = settings.enabled ? '1' : '0';
    }
  }

  function updateSettings(patch) {
    settings = sanitizeSettings({ ...settings, ...patch });
    render();
    chrome.storage.local.set(patch);
  }

  /* ----------------------------------------------------------------------
     Wire UI Events
     ---------------------------------------------------------------------- */
  if (els.toggleMaster) {
    els.toggleMaster.addEventListener('change', () => {
      updateSettings({ enabled: els.toggleMaster.checked });
    });
  }

  els.siteModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-site-mode');
      if (mode === 'all' || mode === 'crypto') {
        updateSettings({ siteMode: mode });
      }
    });
  });

  if (els.toggleSite) {
    els.toggleSite.addEventListener('change', () => {
      if (!hostSupported || !activeHost) return;
      const wantActive = els.toggleSite.checked;
      const defaultForHost = settings.siteMode === 'crypto' ? isCryptoSite(activeHost) : true;
      const nextOverrides = { ...settings.siteOverrides };

      if (wantActive === defaultForHost) {
        delete nextOverrides[activeHost];
      } else {
        nextOverrides[activeHost] = wantActive;
      }

      updateSettings({ siteOverrides: nextOverrides });
    });
  }

  els.scopeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const scope = btn.getAttribute('data-scope');
      if (scope === 'all' || scope === 'code') {
        updateSettings({ scope });
      }
    });
  });

  els.faceBtns.forEach((btn) => {
    btn.addEventListener('click', () => updateSettings({ face: btn.dataset.face }));
  });

  els.paletteBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const palette = btn.getAttribute('data-palette');
      if (palette) {
        updateSettings({ palette });
      }
    });
  });

  if (els.toggleCope) {
    els.toggleCope.addEventListener('change', () => {
      updateSettings({ copeMode: els.toggleCope.checked });
    });
  }

  if (els.openShortcuts) {
    els.openShortcuts.addEventListener('click', (e) => {
      e.preventDefault();
      if (chrome.tabs && chrome.tabs.create) {
        chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
      }
    });
  }

  /* ----------------------------------------------------------------------
     Load Active Tab, Commands & Stored Settings
     ---------------------------------------------------------------------- */
  function detectActiveTab() {
    if (!chrome.tabs || !chrome.tabs.query) return Promise.resolve();
    return new Promise((resolve) => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (chrome.runtime.lastError || !tabs || !tabs[0] || !tabs[0].url) {
          hostSupported = false;
          activeHost = 'browser page';
          resolve();
          return;
        }
        try {
          const url = new URL(tabs[0].url);
          if (url.protocol === 'http:' || url.protocol === 'https:') {
            activeHost = normalizeHost(url.hostname);
            hostSupported = Boolean(activeHost) && !STORES.test(activeHost);
          } else if (url.protocol === 'file:') {
            activeHost = 'local file';
            hostSupported = false;
          } else {
            activeHost = url.protocol.replace(/:$/, '') + ' page';
            hostSupported = false;
          }
        } catch (_) {
          hostSupported = false;
          activeHost = 'browser page';
        }
        chrome.tabs
          .sendMessage(tabs[0].id, { type: 'degen:ask' }, { frameId: 0 })
          .then((reply) => (answer = reply ?? null), () => {})
          .then(resolve);
      });
    });
  }

  function detectShortcut() {
    if (!chrome.commands || !chrome.commands.getAll || !els.shortcutBadge) return;
    chrome.commands.getAll((commands) => {
      if (chrome.runtime.lastError || !Array.isArray(commands)) return;
      const cmd = commands.find((c) => c.name === 'toggle-degen');
      if (cmd && cmd.shortcut) {
        els.shortcutBadge.textContent = cmd.shortcut;
      }
    });
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    const next = { ...settings };
    for (const [key, change] of Object.entries(changes)) {
      next[key] = change.newValue;
    }
    settings = sanitizeSettings(next);
    render();
  });

  Promise.all([
    detectActiveTab(),
    new Promise((resolve) => {
      chrome.storage.local.get(DEFAULT_SETTINGS, (raw) => {
        if (!chrome.runtime.lastError) {
          settings = sanitizeSettings(raw);
        }
        resolve();
      });
    }),
  ]).then(() => {
    render();
    detectShortcut();
  });
})();
