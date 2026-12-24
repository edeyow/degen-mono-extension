/* Degen Mono Everywhere: the keyboard shortcut and the toolbar badge. */
importScripts('defaults.js');

const { DEFAULT_SETTINGS } = globalThis.DEGEN_MONO;

// Each tab reports for itself, so the badge is only there where the colors are.
chrome.runtime.onMessage.addListener((message, sender) => {
  if (message?.type !== 'degen:state' || !sender.tab) return;
  const tabId = sender.tab.id;
  const [text, color, ink] = !message.active ? ['', '#10B981', '#052E16'] : message.cope ? ['COPE', '#DB2777', '#FFFFFF'] : ['ON', '#10B981', '#052E16'];
  Promise.all([
    chrome.action.setBadgeText({ tabId, text }),
    chrome.action.setBadgeBackgroundColor({ tabId, color }),
    chrome.action.setBadgeTextColor({ tabId, color: ink }),
  ]).catch(() => {}); // the tab may be gone by now
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'toggle-degen') return;
  const { enabled } = await chrome.storage.local.get(DEFAULT_SETTINGS);
  await chrome.storage.local.set({ enabled: !enabled });
});
