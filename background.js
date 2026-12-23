/* Background Service Worker — Degen Mono Everywhere (MV3) */
importScripts('defaults.js');

const { DEFAULT_SETTINGS, sanitizeSettings } = globalThis.DEGEN_MONO;

async function syncBadge(settings) {
  const s = sanitizeSettings(settings);

  if (!s.enabled) {
    await chrome.action.setBadgeText({ text: '' });
    return;
  }

  if (s.copeMode) {
    await chrome.action.setBadgeText({ text: 'COPE' });
    await chrome.action.setBadgeBackgroundColor({ color: '#DB2777' });
    if (chrome.action.setBadgeTextColor) {
      await chrome.action.setBadgeTextColor({ color: '#FFFFFF' });
    }
    return;
  }

  await chrome.action.setBadgeText({ text: 'ON' });
  await chrome.action.setBadgeBackgroundColor({ color: '#10B981' });
  if (chrome.action.setBadgeTextColor) {
    await chrome.action.setBadgeTextColor({ color: '#052E16' });
  }
}

async function readSettings() {
  const raw = await chrome.storage.local.get(DEFAULT_SETTINGS);
  return sanitizeSettings(raw);
}

async function initDefaultsAndBadge() {
  const existing = await chrome.storage.local.get(null);
  const missing = {};
  let hasMissing = false;
  for (const [key, val] of Object.entries(DEFAULT_SETTINGS)) {
    if (!(key in existing)) {
      missing[key] = val;
      hasMissing = true;
    }
  }
  if (hasMissing) {
    await chrome.storage.local.set(missing);
  }
  const merged = sanitizeSettings({ ...DEFAULT_SETTINGS, ...existing });
  await syncBadge(merged);
}

chrome.runtime.onInstalled.addListener(() => {
  initDefaultsAndBadge().catch(() => {});
});

chrome.runtime.onStartup.addListener(() => {
  readSettings()
    .then(syncBadge)
    .catch(() => {});
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') return;
  if ('enabled' in changes || 'copeMode' in changes) {
    readSettings()
      .then(syncBadge)
      .catch(() => {});
  }
});

chrome.commands.onCommand.addListener((command) => {
  if (command !== 'toggle-degen') return;
  readSettings()
    .then(async (settings) => {
      const nextEnabled = !settings.enabled;
      await chrome.storage.local.set({ enabled: nextEnabled });
      await syncBadge({ ...settings, enabled: nextEnabled });
    })
    .catch(() => {});
});

// Ensure badge stays synchronized whenever the service worker wakes
readSettings()
  .then(syncBadge)
  .catch(() => {});
