/* Shared defaults and site-matching helpers for Degen Mono Everywhere */
(() => {
  'use strict';

  const CRYPTO_SITES = Object.freeze([
    'x.com',
    'twitter.com',
    'discord.com',
    'web.telegram.org',
    'etherscan.io',
    'basescan.org',
    'arbiscan.io',
    'solscan.io',
    'dexscreener.com',
    'birdeye.so',
    'gmgn.ai',
    'app.hyperliquid.xyz',
    'app.safe.global',
    'debank.com',
  ]);

  const PALETTES = Object.freeze([
    { id: 'auto', label: 'Auto', basePalette: null },
    { id: 'dark', label: 'Dark Terminal', basePalette: 0 },
    { id: 'light', label: 'Light Paper', basePalette: 1 },
    { id: 'bloomberg', label: 'Bloomberg', basePalette: 2 },
    { id: 'solana', label: 'Solana Neon', basePalette: 3 },
  ]);

  const VALID_PALETTES = new Set(PALETTES.map((p) => p.id));
  const VALID_SCOPES = new Set(['all', 'code']);
  const VALID_FACES = new Set(['sans', 'mono']);
  const VALID_SITE_MODES = new Set(['all', 'crypto']);

  const DEFAULT_SETTINGS = Object.freeze({
    enabled: true,
    siteMode: 'all', // 'all' | 'crypto'
    scope: 'all', // 'all' | 'code'
    face: 'sans', // 'sans' | 'mono'. Code is always set in Mono
    palette: 'auto', // 'auto' | 'dark' | 'light' | 'bloomberg' | 'solana'
    copeMode: false, // ss01 CT Cope Mode
    siteOverrides: {}, // { [normalizedHost]: boolean }
  });

  function normalizeHost(hostname) {
    if (!hostname || typeof hostname !== 'string') return '';
    return hostname.trim().toLowerCase().replace(/^www\./, '');
  }

  function isCryptoSite(hostname) {
    const host = normalizeHost(hostname);
    if (!host) return false;
    for (let i = 0; i < CRYPTO_SITES.length; i++) {
      const site = CRYPTO_SITES[i];
      if (host === site || host.endsWith('.' + site)) {
        return true;
      }
    }
    return false;
  }

  function sanitizeSettings(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const overrides =
      src.siteOverrides && typeof src.siteOverrides === 'object' && !Array.isArray(src.siteOverrides)
        ? src.siteOverrides
        : {};
    return {
      enabled: typeof src.enabled === 'boolean' ? src.enabled : DEFAULT_SETTINGS.enabled,
      siteMode: VALID_SITE_MODES.has(src.siteMode) ? src.siteMode : DEFAULT_SETTINGS.siteMode,
      scope: VALID_SCOPES.has(src.scope) ? src.scope : DEFAULT_SETTINGS.scope,
      face: VALID_FACES.has(src.face) ? src.face : DEFAULT_SETTINGS.face,
      palette: VALID_PALETTES.has(src.palette) ? src.palette : DEFAULT_SETTINGS.palette,
      copeMode: typeof src.copeMode === 'boolean' ? src.copeMode : DEFAULT_SETTINGS.copeMode,
      siteOverrides: overrides,
    };
  }

  function isActiveOnHost(settings, hostname) {
    const s = sanitizeSettings(settings);
    if (!s.enabled) return false;

    const host = normalizeHost(hostname);
    if (host && Object.prototype.hasOwnProperty.call(s.siteOverrides, host)) {
      return Boolean(s.siteOverrides[host]);
    }

    if (s.siteMode === 'crypto') {
      return Boolean(host && isCryptoSite(host));
    }

    return true;
  }

  globalThis.DEGEN_MONO = Object.freeze({
    CRYPTO_SITES,
    PALETTES,
    DEFAULT_SETTINGS,
    normalizeHost,
    isCryptoSite,
    sanitizeSettings,
    isActiveOnHost,
  });
})();
