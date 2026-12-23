# Degen Mono Everywhere

**One-click Chrome extension (Manifest V3) that turns X/Twitter, Discord Web, Telegram Web, Etherscan, DexScreener, or any webpage into a live crypto syntax-highlighted terminal — powered purely by OpenType `GSUB` + `COLRv0` + `CPAL` font shaping, with zero DOM text mutation.**

Inspired by [NousResearch/slop-sans-extension](https://github.com/NousResearch/slop-sans-extension). Powered by [**Degen Mono**](https://github.com/edeyow/degen-mono) (built on Geist Mono, SIL OFL 1.1).

---

## What Lights Up Automatically

No regex DOM rewriters. No injected `<span>` wrappers. Every highlight happens natively inside Chrome's HarfBuzz text shaper:

- **`$TICKERS`** — `$SOL`, `$ETH`, `$BTC`, `$HYPE`, `$PEPE`, `$AI16Z` light up in electric ticker accent while `$Apple` and `foo$BAR` stay plain.
- **`+PnL` / `-PnL`** — `+$14,200`, `+42.5%`, `+12x` glow profit green; `-$19,400`, `(-98%)` glow loss red — without false-firing on `ERC-20`, `real-time`, or `2026-12-23`.
- **Anti-Poisoning `0x` Addresses** — Any `0x` + 12+ hex string (`42`-char EVM addresses and `66`-char tx hashes) highlights `0x` + the **first 4** and **last 4** hex chars bright violet while dimming the middle so lookalike spoofs jump off the screen (`0xdead` stays untouched).
- **Red Warning Squiggles** — Seamless OpenType wavy red underlines appear under `100x`, `50x`, `20x`, `leverage`, `perps`, `all in`, `rugged`, `rug pull`, `liquidated`, `rekt`, `aping`, `fomo`, `generational bottom`, `trust me bro`, `safu`, `ngmi`, `nfa`.
- **Golden CT Greetings** — `gm`, `gn`, `wagmi`, `lfg` shimmer in gold (while `gmail`, `gmt`, `sign`, `png` stay plain).
- **Opt-In `Cope Mode (ss01)`** — Flip one switch in the popup (badge changes to **`COPE`**) to translate CT cope phrases in-place while leaving copied clipboard text untouched:
  - `"building in silence"` → **`abandoned repo`**
  - `"in it for the tech"` → **`bagholder`**
  - `"healthy pullback"` → **`slow rug`**
  - `"community first"` → **`exit liquidity`**
  - `"strategic pivot"` → **`soft rug`**
  - `"taking profits"` → **`panic selling`**
  - `"soon"` → **`never`**

---

## Install in 30 Seconds

### Option 1 — Download Latest Release `.zip` (Recommended)

1. Download [**degen-mono-extension.zip**](https://github.com/edeyow/degen-mono-extension/releases/latest/download/degen-mono-extension.zip) and unzip it anywhere on your machine.
2. Open Chrome (version 119+) and go to `chrome://extensions`.
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** and select the unzipped folder (the one containing `manifest.json`).
5. Pin **Degen Mono Everywhere** to your toolbar — you'll see a crisp emerald **`ON`** badge immediately.

### Option 2 — Clone From Source

```bash
git clone https://github.com/edeyow/degen-mono-extension.git
```

Then open `chrome://extensions` → enable **Developer mode** → **Load unpacked** → pick the `degen-mono-extension/` folder directly (`manifest.json` lives right at the repo root).

---

## Hotkey & Controls

### Instant Keyboard Toggle — `Alt+Shift+D`

Press **`Alt+Shift+D`** on any tab to toggle Degen Mono on or off instantly with zero page reload.
Want a different binding? Click the shortcut badge in the popup footer or open `chrome://extensions/shortcuts`.

### Two Smart Scopes

- **Whole Page (`all`)** — Highlights `$SOL`, `0x...`, PnL, and danger squiggles across tweets, Discord channels, Telegram chats, and web pages while protecting SVG/icon fonts (Private Use Area `U+E000–F8FF` is excluded via `unicode-range` plus an automatic `markIcons()` pass).
- **Code & Addresses (`code`)** — Applies Degen Mono exclusively to `<code>`, `<pre>`, `<textarea>`, text `<input>`, `.monaco-editor`, `.xterm`, and monospace/hash/address elements on explorers and dashboards.

### Crypto-Sites-Only Mode + Per-Site Override

Switch between **All Websites** and **Crypto Sites Only** with one click. Crypto Sites Only comes pre-loaded with 14 high-signal crypto domains (including subdomains):

`x.com` · `twitter.com` · `discord.com` · `web.telegram.org` · `etherscan.io` · `basescan.org` · `arbiscan.io` · `solscan.io` · `dexscreener.com` · `birdeye.so` · `gmgn.ai` · `app.hyperliquid.xyz` · `app.safe.global` · `debank.com`

Need an exception? Use the **On `<hostname>`** switch right in the popup to force Degen Mono ON or OFF for any individual site without changing your global mode.

### 5 Switchable `CPAL` Color Palettes

Switch palettes live (with a real-time mini preview strip right inside the popup):

| Palette | `CPAL` Index | Style |
| --- | --- | --- |
| **Auto** | `0` / `1` | Adapts automatically to each page's light/dark background & OS color scheme |
| **Dark Terminal** | `0` | Electric cyan tickers, profit green, crimson loss, violet `0x` edges |
| **Light Paper** | `1` | High-contrast cerulean, emerald, crimson & deep violet for white pages |
| **Bloomberg** | `2` | Classic amber-orange tickers, phosphor green, terminal alert red |
| **Solana Neon** | `3` | Hyper-mint, cyberpunk rose-red, neon purple `0x` edges |

---

## Privacy & Security Guarantee

Built for people who keep hardware wallets and hot wallets open in the same browser:

- **Zero network requests** — `DegenMono-Regular.woff2` (`37 KB`) is bundled locally inside the extension. Nothing phones home.
- **Zero wallet permissions** — Never touches `window.ethereum`, `window.solana`, clipboards, cookies, or page scripts.
- **Zero DOM text mutation** — Text nodes and `innerHTML` are never modified; highlights are 100% CSS + OpenType font shaping (including open & closed Shadow DOM via `adoptedStyleSheets`).
- **Zero telemetry & minimal permissions** — Only requests `storage` (save your preferences locally) and `activeTab` (display the current tab's hostname in the popup). No `tabs` / browsing-history permission.

---

## Local Development & Smoke Test

- Open [`test.html`](test.html) in Chrome with the extension loaded to verify CT tweets, `0x` address-poisoning pairs, `ss01` Cope Mode, `Code & Addresses` scope, open & closed Shadow DOM cards, icon preservation, and negative controls.
- If you rebuild the font in [`../degen-mono`](https://github.com/edeyow/degen-mono), sync the compiled `.woff2` and `OFL.txt` into `fonts/` with:
  ```powershell
  .\scripts\sync-font.ps1
  ```

---

## Credits & License

- **Extension code:** MIT License ([LICENSE](LICENSE)).
- **Bundled font ([`DegenMono-Regular.woff2`](fonts/DegenMono-Regular.woff2)):** SIL Open Font License, Version 1.1 ([fonts/OFL.txt](fonts/OFL.txt)) — from [**edeyow/degen-mono**](https://github.com/edeyow/degen-mono), based on Geist Mono by Vercel / Basement.studio.
