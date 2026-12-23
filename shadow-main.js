/* MAIN-world hook (document_start): notify content.js whenever a ShadowRoot is attached */
(() => {
  'use strict';

  const FLAG = '__degenMonoShadowPatched';
  if (globalThis[FLAG]) return;
  globalThis[FLAG] = true;

  const proto = Element && Element.prototype;
  const origAttachShadow = proto && proto.attachShadow;
  if (typeof origAttachShadow !== 'function') return;

  const EVENT_NAME = '__degen_mono_shadow__';

  function notifyHost(host) {
    try {
      if (host && host.isConnected) {
        host.dispatchEvent(new CustomEvent(EVENT_NAME, { bubbles: true, composed: true }));
      }
    } catch (_) {
      // Ignore cross-origin / restricted host exceptions
    }
  }

  function patchedAttachShadow(init) {
    const shadowRoot = origAttachShadow.call(this, init);
    if (this.isConnected) {
      notifyHost(this);
    } else {
      queueMicrotask(() => notifyHost(this));
    }
    return shadowRoot;
  }

  try {
    Object.defineProperty(proto, 'attachShadow', {
      value: patchedAttachShadow,
      configurable: true,
      writable: true,
    });
  } catch (_) {
    // Some locked-down environments freeze Element.prototype
  }
})();
