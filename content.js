// Degen Mono Everywhere: runs in every frame, before the page's own scripts.
// font.css does the coloring. This file switches it on and off, picks the palette that reads well
// on the page, keeps icons and code in the right font, and brings the same rules into shadow roots.
(() => {
  if (window.degenLoaded) return;
  window.degenLoaded = true;

  let html = document.documentElement;
  const { DEFAULT_SETTINGS, sanitizeSettings, isActiveOnHost } = globalThis.DEGEN_MONO;
  let settings = { ...DEFAULT_SETTINGS };
  let active = true; // font.css colors the page from the first paint, until the settings say otherwise

  /* ---------------------------------------------------------------- Shadow roots */

  // The two rules at the end of font.css, for places a page stylesheet can't reach. Keep them in step.
  const SMALL = `textarea, input:not([type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="file"], [type="button"], [type="submit"], [type="reset"]), [contenteditable], [contenteditable] *, .hash-tag, .hash-tag *, [data-highlight-target], [class*="hash" i], [class*="addr" i], [class*="wallet" i]`;
  const CODE = `code, code *, pre, pre *, kbd, samp, tt, .font-mono, .font-mono *, .monaco-editor, .monaco-editor *, .cm-editor, .cm-editor *, .CodeMirror, .CodeMirror *, .ace_editor, .ace_editor *, .xterm, .xterm *, .blob-code, .blob-code *, .react-code-text, .react-code-text *, [data-degen-mono], [data-degen-mono] *`;
  const SKIP = `[data-degen-icon], [data-degen-probe], [data-degen-probe] *, svg, svg *, math, math *, .katex, .katex *, .MathJax, .MathJax *, mjx-container, mjx-container *, .fa, .fas, .far, .fab, .fal, .fad, .fa-solid, .fa-regular, .fa-brands, .fa-light, .fa-thin, .fa-duotone, .material-icons, .material-icons-outlined, .material-icons-round, .material-icons-sharp, .material-symbols-outlined, .material-symbols-rounded, .material-symbols-sharp, .google-symbols, .codicon, .octicon, .glyphicon, .icomoon, .bi, .ti, .ri`;
  const PALETTES = ["dark", "light", "bloomberg", "solana"]
    .flatMap((name, i) => ["Mono", "Sans"].map((cut) => `@font-palette-values --degen-${name} { font-family: "Degen ${cut}"; base-palette: ${i}; }`))
    .join("\n");
  const rule = (layer, target, face, more = "") => `@layer degen-${layer} { :is(${target}):not(${SKIP}) {
    --degen-own: ${face} !important;
    font-family: ${face} !important;${more}
    font-variant-ligatures: contextual !important;
    font-feature-settings: var(--degen-features) !important;
    font-palette: var(--degen-palette) !important;
  } }`;

  const sheet = new CSSStyleSheet();
  let sheetText = "";
  function updateSheet() {
    const text = active
      ? [PALETTES, "@layer degen-code, degen-text;", rule("text", settings.scope === "code" ? SMALL : "*", "var(--degen-face)"), rule("code", CODE, `"Degen Mono", monospace`)].join("\n")
      : "";
    if (text !== sheetText) sheet.replaceSync((sheetText = text));
  }

  const roots = new WeakSet();
  const CAN_HOST = /-|^(article|aside|blockquote|body|div|footer|h[1-6]|header|main|nav|p|section|span)$/;
  function shadowOf(el) {
    if (!CAN_HOST.test(el.localName)) return null;
    try {
      return chrome.dom.openOrClosedShadowRoot(el);
    } catch {
      return el.shadowRoot ?? null; // the built-in test page runs without chrome.dom
    }
  }

  /** Style every shadow root in this subtree right away, before it gets painted. */
  function styleShadows(node, again = false) {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT);
    for (let el = node.nodeType === Node.ELEMENT_NODE ? node : walker.nextNode(); el; el = walker.nextNode()) {
      const root = el instanceof HTMLElement ? shadowOf(el) : null;
      if (!root || (roots.has(root) && !again)) continue;
      if (!roots.has(root)) {
        roots.add(root);
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
        watch(root);
      }
      styleShadows(root, again);
      inspectSoon(...root.children);
    }
  }

  // shadow-main.js reports roots attached to elements that were already on the page.
  // For an element inside a closed root the path ends at the outer host, so look through that one again.
  window.addEventListener("degen-shadow", (event) => {
    const host = event.composedPath()[0];
    if (active && host instanceof HTMLElement) styleShadows(host, roots.has(shadowOf(host)));
  }, true);

  /* ---------------------------------------------------------------- Icons and code */

  // An icon font draws "home" as a house, so those elements keep their font: a short plain word, in a
  // font that is called an icon font.
  const PRIVATE_USE = /[\uE000-\uF8FF]/;
  const ICON_FONT = /icon|symbol|awesome|glyph|remix|feather|lucide|phosphor|dingbat|webdings/i;
  const ICON_NAME = /^[a-z0-9_ ]{1,40}$/;
  const MONO_FONT = /\bmonospace\b|\bmono\b|consolas|menlo|monaco|courier|fira ?code|cascadia|inconsolata|iosevka/i;
  // Editors re-render when an attribute changes inside them, and font.css knows them all by name
  const EDITORS = `[contenteditable]:not([contenteditable="false"]), .monaco-editor, .cm-editor, .CodeMirror, .ace_editor, .xterm`;

  /** Wrappers draw nothing themselves, and asking for a font is the slow part, so they are left out. */
  function drawsText(el) {
    if (!el.firstElementChild) return true;
    for (let node = el.firstChild; node; node = node.nextSibling) {
      if (node.nodeType === Node.TEXT_NODE && node.data.trim()) return true;
    }
    return false;
  }

  function isIcon(el, family) {
    if (el.childElementCount) return false;
    const text = el.textContent.trim();
    if (!text) return PRIVATE_USE.test(getComputedStyle(el, "::before").content + getComputedStyle(el, "::after").content);
    if (text.length <= 4 && PRIVATE_USE.test(text)) return true;
    return ICON_NAME.test(text) && ICON_FONT.test(family.split(",")[0]);
  }

  let seen = new WeakSet();
  let waiting = new Set();

  /** Once per frame: see which font the page itself gives its new elements. */
  function inspect() {
    const batch = [...waiting].filter((el) => el.isConnected && !seen.has(el) && !waiting.has(el.parentElement) && !el.closest(EDITORS));
    waiting = new Set();
    toneSoon();
    if (!batch.length) return;

    // font.css skips anything under a probe, so for a moment the page's own fonts show through.
    // It is all undone before the browser can paint.
    for (const el of batch) el.setAttribute("data-degen-probe", "");
    const icons = [];
    const mono = [];
    const pinned = [];
    for (const top of batch) {
      const walker = document.createTreeWalker(top, NodeFilter.SHOW_ELEMENT, (el) => (seen.has(el) || el.matches(EDITORS) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
      for (let el = top; el; el = walker.nextNode()) {
        if (seen.has(el)) continue;
        seen.add(el);
        if (!(el instanceof HTMLElement) || !drawsText(el)) continue;
        const family = getComputedStyle(el).fontFamily;
        if (isIcon(el, family)) {
          icons.push(el);
          continue;
        }
        if (MONO_FONT.test(family)) mono.push(el);
        if (el.hasAttribute("style") && el.style.getPropertyPriority("font-family")) pinned.push(el);
      }
    }
    for (const el of batch) el.removeAttribute("data-degen-probe");
    // While the page is still arriving, the parser can add a shadow root after it reported the element
    if (document.readyState === "loading") batch.forEach(styleShadows);
    for (const el of mono) el.setAttribute("data-degen-mono", "");
    for (const el of pinned) {
      // No stylesheet can beat !important in a style attribute, so our font goes in front of it, in there.
      // --degen-own comes from our rules: where they don't apply, the element keeps its own font.
      const own = el.style.fontFamily;
      if (own && !own.startsWith("var(--degen-own")) el.style.setProperty("font-family", `var(--degen-own, ${own})`, "important");
    }
    for (const el of icons) {
      el.setAttribute("data-degen-icon", "");
      iconWatch.observe(el, { attributes: true, attributeFilter: ["class", "style"], childList: true, characterData: true, subtree: true });
    }
  }

  function inspectSoon(...elements) {
    if (!active) return;
    if (!waiting.size) requestAnimationFrame(inspect);
    for (const el of elements) waiting.add(el);
  }

  // Frameworks reuse elements. When an icon turns into something else, it gets the font again.
  const iconWatch = new MutationObserver((records) => {
    for (const { target } of records) {
      const el = (target instanceof Element ? target : target.parentElement)?.closest("[data-degen-icon]");
      if (!el) continue;
      el.removeAttribute("data-degen-icon");
      seen.delete(el);
      inspectSoon(el);
    }
  });

  const added = new MutationObserver((records) => {
    const fresh = new Set();
    for (const { target, addedNodes } of records) {
      if (target === document && document.documentElement && document.documentElement !== html) {
        html = document.documentElement; // document.write() started the page over
        apply();
      }
      for (const node of addedNodes) if (active && node.nodeType === Node.ELEMENT_NODE) fresh.add(node);
    }
    for (const el of fresh) {
      if (fresh.has(el.parentNode)) continue; // comes along with its parent
      styleShadows(el);
      inspectSoon(el);
    }
  });
  const watch = (root) => added.observe(root, { childList: true, subtree: true });

  /* ---------------------------------------------------------------- The "auto" palette */

  let pixel;
  /** Brightness from 0 to 255, or null if you can see through it. */
  function brightness(color) {
    let [r, g, b, a = 1] = color.startsWith("rgb") ? color.match(/[\d.]+/g).map(Number) : [];
    if (r === undefined) {
      // oklch(), color() and friends: let a canvas work it out
      pixel ??= new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
      pixel.clearRect(0, 0, 1, 1);
      pixel.fillStyle = color;
      pixel.fillRect(0, 0, 1, 1);
      [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data;
      a /= 255;
    }
    return a < 0.5 ? null : 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  // Looking at the page forces a layout, so wait until the browser has just finished one
  let toneTimer = 0;
  function toneSoon(delay = 500) {
    if (toneTimer && delay) return;
    clearTimeout(toneTimer);
    toneTimer = setTimeout(() => {
      toneTimer = 0;
      requestAnimationFrame(() => setTimeout(updateTone));
    }, delay);
  }

  /** Is the page dark? The light palette is unreadable on black, and the dark one on white. */
  function updateTone() {
    if (!active || settings.palette !== "auto" || !document.body) return;
    let tone = getComputedStyle(html).colorScheme.includes("dark") && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    // The first solid background behind the middle of the window, or else the page's own
    const layers = [];
    for (let el = document.elementFromPoint(innerWidth / 2, innerHeight / 2); el; el = el.parentElement) layers.push(el);
    for (const el of [...layers, document.body]) {
      const light = brightness(getComputedStyle(el).backgroundColor);
      if (light === null) continue;
      tone = light < 128 ? "dark" : "light";
      break;
    }
    if (html.getAttribute("data-degen-tone") !== tone) html.setAttribute("data-degen-tone", tone);
  }

  /* ---------------------------------------------------------------- Settings */

  /** The site in the address bar, also from inside a frame. */
  function host() {
    const top = [...location.ancestorOrigins].at(-1) ?? ""; // "null" for a sandboxed page
    return top.startsWith("http") ? new URL(top).hostname : location.hostname;
  }

  function apply() {
    const wasActive = active;
    active = isActiveOnHost(settings, host());
    html.toggleAttribute("data-degen-off", !active);
    html.toggleAttribute("data-degen-cope", settings.copeMode);
    html.setAttribute("data-degen-scope", settings.scope);
    html.setAttribute("data-degen-face", settings.face);
    html.setAttribute("data-degen-palette", settings.palette);
    if (settings.palette !== "auto") html.removeAttribute("data-degen-tone");
    toneSoon(0);
    updateSheet();
    if (active && !wasActive) {
      // Nobody looked at the page while this was off
      seen = new WeakSet();
      styleShadows(html, true);
      inspectSoon(html);
    }
    report();
  }

  /** The badge shows what this tab really looks like: Crypto Sites mode leaves most tabs alone. */
  function report() {
    if (window === window.top) chrome.runtime.sendMessage({ type: "degen:state", active, cope: settings.copeMode })?.catch(() => {});
  }

  chrome.storage.local.get(DEFAULT_SETTINGS).then((stored) => {
    settings = sanitizeSettings(stored);
    apply();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    settings = sanitizeSettings({ ...settings, ...Object.fromEntries(Object.entries(changes).map(([key, change]) => [key, change.newValue])) });
    apply();
  });

  updateSheet();
  styleShadows(html);
  inspectSoon(html);
  watch(document);
  addEventListener("load", () => toneSoon(0));
  addEventListener("pageshow", (event) => event.persisted && report()); // back from the back/forward cache
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => toneSoon(0));
  // Theme switches usually flip a class or a style on <html> or <body>
  const theme = new MutationObserver(() => toneSoon(0));
  const themeAttributes = { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-color-mode", "data-bs-theme"] };
  theme.observe(html, themeAttributes);
  document.addEventListener("DOMContentLoaded", () => {
    styleShadows(html);
    toneSoon(0);
    theme.observe(document.body, themeAttributes);
  });
})();
