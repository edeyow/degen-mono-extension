/* Content Script (ISOLATED world, document_start) — Degen Mono Everywhere */
(() => {
  'use strict';

  const { DEFAULT_SETTINGS, sanitizeSettings, isActiveOnHost } = globalThis.DEGEN_MONO;

  const SHADOW_EVENT = '__degen_mono_shadow__';
  const PUA_RE = /[\uE000-\uF8FF]/;
  const ICON_FONT_RE =
    /icon|symbol|awesome|glyph|octicon|codicon|icomoon|material|feather|lucide|remix|tabler|phosphor|dashicons|ionicons|wingdings|webdings|dingbat|emoji|katex|mathjax/i;

  const ICON_EXCLUSION =
    ':not(#_):not(#_):not(#_):not(svg):not(svg *):not([data-degen-icon]):not([data-degen-icon] *):not(.material-icons):not(.material-symbols-outlined):not(.material-symbols-rounded):not(.material-symbols-sharp):not(.fa):not(.fas):not(.far):not(.fal):not(.fab):not(.fad):not(.fa-solid):not(.fa-regular):not(.fa-brands):not(.glyphicon):not(.octicon):not(.codicon):not(.bi):not(.ti):not(.ri):not(.icomoon)';

  const CODE_TARGETS =
    ':is(code, code *, pre, pre *, kbd, samp, tt, var, textarea, input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not([type="file"]):not([type="button"]):not([type="submit"]):not([type="reset"]), [contenteditable="true"], [contenteditable=""], .monaco-editor, .monaco-editor *, .CodeMirror, .CodeMirror *, .cm-editor, .cm-editor *, .xterm, .xterm *, .hash-tag, .hash-tag *, [data-highlight-target], .font-mono, .font-monospace, .text-monospace, [class*="mono" i], [class*="hash" i], [class*="addr" i], [class*="address" i], [class*="txhash" i], [class*="wallet" i])';

  const PALETTE_NAMES = {
    dark: '--degen-dark',
    light: '--degen-light',
    bloomberg: '--degen-bloomberg',
    solana: '--degen-solana',
  };

  let currentSettings = sanitizeSettings(DEFAULT_SETTINGS);
  let currentActive = false;
  let currentAutoTheme = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';

  const adoptedRoots = new WeakSet();
  const observedRoots = new WeakSet();
  const checkedIcons = new WeakSet();
  const pendingRoots = new Set();
  let flushScheduled = false;

  let shadowSheet = null;
  try {
    shadowSheet = new CSSStyleSheet();
  } catch (_) {
    shadowSheet = null;
  }

  /* ----------------------------------------------------------------------
     Hostname resolution (iframe-aware via location.ancestorOrigins)
     ---------------------------------------------------------------------- */
  function getEffectiveHost() {
    try {
      if (window.top !== window && location.ancestorOrigins && location.ancestorOrigins.length > 0) {
        const topOrigin = location.ancestorOrigins[location.ancestorOrigins.length - 1];
        if (topOrigin && topOrigin !== 'null') {
          return new URL(topOrigin).hostname;
        }
      }
    } catch (_) {
      // Fallback to own hostname
    }
    return location.hostname || '';
  }

  /* ----------------------------------------------------------------------
     Auto Light/Dark Background Detection
     ---------------------------------------------------------------------- */
  function parseRgbColor(str) {
    if (!str || str === 'transparent') return null;
    const m = str.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/);
    if (!m) return null;
    const alpha = m[4] === undefined ? 1 : parseFloat(m[4]);
    if (alpha < 0.2) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3])];
  }

  function detectPageTheme() {
    try {
      const targets = [document.body, document.documentElement];
      for (let i = 0; i < targets.length; i++) {
        const el = targets[i];
        if (!el) continue;
        const rgb = parseRgbColor(getComputedStyle(el).backgroundColor);
        if (rgb) {
          const luminance = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
          return luminance > 140 ? 'light' : 'dark';
        }
      }
    } catch (_) {
      // Ignore if computed style unavailable
    }
    return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  function getResolvedPaletteName() {
    if (currentSettings.palette === 'auto') {
      return currentAutoTheme === 'light' ? '--degen-light' : '--degen-dark';
    }
    return PALETTE_NAMES[currentSettings.palette] || '--degen-dark';
  }

  /* ----------------------------------------------------------------------
     Shadow DOM Stylesheet Builder (shared single CSSStyleSheet)
     ---------------------------------------------------------------------- */
  function buildShadowCss() {
    if (!currentActive) return '';

    const paletteDecl = `
@font-palette-values --degen-dark { font-family: "Degen Mono"; base-palette: 0; }
@font-palette-values --degen-light { font-family: "Degen Mono"; base-palette: 1; }
@font-palette-values --degen-bloomberg { font-family: "Degen Mono"; base-palette: 2; }
@font-palette-values --degen-solana { font-family: "Degen Mono"; base-palette: 3; }
`;
    const fp = getResolvedPaletteName();
    const ss01 = currentSettings.copeMode ? 1 : 0;

    if (currentSettings.scope === 'code') {
      return `${paletteDecl}
${CODE_TARGETS}${ICON_EXCLUSION} {
  font-family: "Degen Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important;
  font-palette: ${fp} !important;
  font-variant-ligatures: contextual !important;
  font-feature-settings: "calt" 1, "ss01" ${ss01} !important;
}`;
    }

    return `${paletteDecl}
:host,
*${ICON_EXCLUSION} {
  font-family: "Degen Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important;
  font-palette: ${fp} !important;
  font-variant-ligatures: contextual !important;
  font-feature-settings: "calt" 1, "ss01" ${ss01} !important;
}`;
  }

  function updateShadowSheet() {
    if (!shadowSheet) return;
    try {
      shadowSheet.replaceSync(buildShadowCss());
    } catch (_) {
      // Ignore stylesheet sync errors on restricted documents
    }
  }

  /* ----------------------------------------------------------------------
     Apply State to <html> Data Attributes + Shadow Roots
     ---------------------------------------------------------------------- */
  function applyState() {
    const html = document.documentElement;
    if (!html) return;

    const host = getEffectiveHost();
    currentActive = isActiveOnHost(currentSettings, host);

    if (currentActive) {
      html.removeAttribute('data-degen-off');
    } else {
      html.setAttribute('data-degen-off', '');
    }

    html.setAttribute('data-degen-scope', currentSettings.scope);
    html.setAttribute('data-degen-palette', currentSettings.palette);

    if (currentSettings.palette === 'auto') {
      html.setAttribute('data-degen-auto-theme', currentAutoTheme);
    } else {
      html.removeAttribute('data-degen-auto-theme');
    }

    if (currentSettings.copeMode) {
      html.setAttribute('data-degen-cope', '1');
    } else {
      html.removeAttribute('data-degen-cope');
    }

    updateShadowSheet();
  }

  /* ----------------------------------------------------------------------
     Icon Font Protection (markIcons) & Shadow Root Penetration
     ---------------------------------------------------------------------- */
  function getShadowRoot(el) {
    if (!el || el.nodeType !== 1) return null;
    try {
      if (typeof chrome !== 'undefined' && chrome.dom && chrome.dom.openOrClosedShadowRoot) {
        return chrome.dom.openOrClosedShadowRoot(el);
      }
    } catch (_) {
      // Fallback to open shadowRoot
    }
    return el.shadowRoot || null;
  }

  function adoptShadowRoot(root) {
    if (!root) return;
    if (shadowSheet && !adoptedRoots.has(root)) {
      adoptedRoots.add(root);
      try {
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, shadowSheet];
      } catch (_) {
        // Fallback: some non-standard shadow roots disallow adoptedStyleSheets
      }
    }
    observeRoot(root);
    scheduleScan(root);
  }

  function isIconElement(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.hasAttribute('data-degen-icon')) return true;

    const tag = el.tagName;
    if (tag === 'SVG' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'META') {
      return false;
    }

    // 1. Inline style font-family check (always reflects author intent even while Degen Mono is active)
    if (el.style && el.style.fontFamily && ICON_FONT_RE.test(el.style.fontFamily)) {
      return true;
    }

    // 2. Direct PUA text node check (leaf elements containing U+E000-F8FF)
    if (el.childElementCount === 0) {
      const txt = el.textContent;
      if (txt && txt.length <= 4 && PUA_RE.test(txt)) {
        return true;
      }
    }

    // 3. Computed font-family & ::before / ::after PUA glyph checks
    try {
      const cs = getComputedStyle(el);
      if (cs.fontFamily && !cs.fontFamily.includes('Degen Mono') && ICON_FONT_RE.test(cs.fontFamily)) {
        return true;
      }
      const beforeContent = getComputedStyle(el, '::before').content;
      if (beforeContent && beforeContent !== 'none' && beforeContent !== 'normal' && PUA_RE.test(beforeContent)) {
        return true;
      }
      const afterContent = getComputedStyle(el, '::after').content;
      if (afterContent && afterContent !== 'none' && afterContent !== 'normal' && PUA_RE.test(afterContent)) {
        return true;
      }
    } catch (_) {
      // Element may be disconnected
    }

    return false;
  }

  function markIconsAndShadows(root) {
    if (!root) return;
    const isElement = root.nodeType === 1;
    const startNode = isElement ? root : root.body || root.documentElement || root;
    if (!startNode) return;

    if (isElement) {
      const sr = getShadowRoot(startNode);
      if (sr) adoptShadowRoot(sr);
      if (!checkedIcons.has(startNode)) {
        checkedIcons.add(startNode);
        if (isIconElement(startNode)) {
          startNode.setAttribute('data-degen-icon', '1');
        }
      }
    }

    const walker = document.createTreeWalker(startNode, NodeFilter.SHOW_ELEMENT);
    let node;
    let count = 0;
    const MAX_PER_PASS = 4000;

    while ((node = walker.nextNode())) {
      const sr = getShadowRoot(node);
      if (sr) adoptShadowRoot(sr);

      if (checkedIcons.has(node)) continue;
      checkedIcons.add(node);

      if (isIconElement(node)) {
        node.setAttribute('data-degen-icon', '1');
      }

      if (++count >= MAX_PER_PASS) break;
    }
  }

  function flushPendingScans() {
    flushScheduled = false;
    if (pendingRoots.size === 0) return;
    const batch = Array.from(pendingRoots);
    pendingRoots.clear();
    for (let i = 0; i < batch.length; i++) {
      const target = batch[i];
      if (target && (target.isConnected || target instanceof ShadowRoot || target === document)) {
        markIconsAndShadows(target);
      }
    }
  }

  function scheduleScan(root) {
    if (!root) return;
    pendingRoots.add(root);
    if (!flushScheduled) {
      flushScheduled = true;
      queueMicrotask(flushPendingScans);
    }
  }

  function observeRoot(root) {
    if (!root || observedRoots.has(root)) return;
    observedRoots.add(root);
    try {
      const mo = new MutationObserver((mutations) => {
        for (let i = 0; i < mutations.length; i++) {
          const added = mutations[i].addedNodes;
          for (let j = 0; j < added.length; j++) {
            const n = added[j];
            if (n.nodeType === 1) {
              scheduleScan(n);
            }
          }
        }
      });
      mo.observe(root, { childList: true, subtree: true });
    } catch (_) {
      // Ignore if root cannot be observed
    }
  }

  /* ----------------------------------------------------------------------
     Event Listeners & Boot
     ---------------------------------------------------------------------- */
  document.addEventListener(
    SHADOW_EVENT,
    (event) => {
      const host = event.target;
      const sr = getShadowRoot(host);
      if (sr) adoptShadowRoot(sr);
    },
    true
  );

  const colorSchemeMql = matchMedia('(prefers-color-scheme: light)');
  if (colorSchemeMql && colorSchemeMql.addEventListener) {
    colorSchemeMql.addEventListener('change', () => {
      currentAutoTheme = detectPageTheme();
      if (currentSettings.palette === 'auto') {
        applyState();
      }
    });
  }

  function refreshAutoTheme() {
    const detected = detectPageTheme();
    if (detected !== currentAutoTheme) {
      currentAutoTheme = detected;
      if (currentSettings.palette === 'auto') {
        applyState();
      }
    }
  }

  function onDomReady() {
    refreshAutoTheme();
    observeRoot(document.documentElement);
    scheduleScan(document);

    // Watch theme toggles on <html> / <body> (e.g. X, Discord, Etherscan dark/light switches)
    try {
      const themeObserver = new MutationObserver(() => {
        if (currentSettings.palette === 'auto') {
          queueMicrotask(refreshAutoTheme);
        }
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'style', 'data-theme', 'data-bs-theme', 'data-color-mode'],
      });
      if (document.body) {
        themeObserver.observe(document.body, {
          attributes: true,
          attributeFilter: ['class', 'style', 'data-theme', 'data-bs-theme'],
        });
      }
    } catch (_) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onDomReady, { once: true });
  } else {
    onDomReady();
  }

  chrome.storage.local.get(DEFAULT_SETTINGS, (raw) => {
    if (chrome.runtime.lastError) return;
    currentSettings = sanitizeSettings(raw);
    applyState();
    if (document.body) {
      refreshAutoTheme();
      scheduleScan(document);
    }
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    const next = { ...currentSettings };
    for (const [key, change] of Object.entries(changes)) {
      next[key] = change.newValue;
    }
    currentSettings = sanitizeSettings(next);
    applyState();
  });
})();
