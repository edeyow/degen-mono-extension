# Degen Mono Everywhere

Colors crypto text on any website: `$TICKERS`, green and red PnL, `0x` addresses, and a red squiggle under `100x leverage`. Press **Alt+Shift+D** to switch it on or off.

![A timeline with tickers in blue, gains in green, losses in red and a squiggle under 100x leverage.](store/screenshot-1.png)

A font does the coloring, not a script: the extension switches pages to [Degen Sans and Degen Mono](https://github.com/edeyow/degen-mono). The text on the page never changes, so copy and paste gives you the original.

## Install

1. Download [**degen-mono-extension.zip**](https://github.com/edeyow/degen-mono-extension/releases/latest/download/degen-mono-extension.zip) and unzip it.
2. Open `chrome://extensions` and switch on **Developer mode**.
3. Click **Load unpacked** and pick the unzipped folder.
4. Reload the tabs that were already open.

Works in Chrome, Edge and Brave, version 119 or later. Other Chromium browsers such as Arc should work too.

## What lights up

| | Looks like | Stays plain |
| --- | --- | --- |
| Tickers | `$SOL` `$HYPE` `$AI16Z` | `$Apple` `foo$BAR` |
| Dollar amounts | `$182` `$1,250.50` `$3.4T` | `US$420` |
| Gains and losses | `+42.5%` `+$14,200` `-98%` `−$400` | `ERC-20` `2026-12-23` |
| Addresses and hashes | `0xd8dA` and `6045` bright, the middle dimmed | `0xdead` |
| Bad decisions | `100x` `leverage` `all in` `rugged` `trust me bro` | `unleveraged` |
| Greetings | `gm` `gn` `wagmi` `lfg` | `gmail` `sign` |

**Cope Mode** is off until you ask for it. It reads "healthy pullback" as "slow rug" and "soon" as "never".

The dimmed middle helps you compare the ends of two addresses. It doesn't prove an address is right: attackers make fakes that match at both ends, so check the whole thing before you send.

## In the popup

- **Where:** every website, or only 14 crypto sites (X, Discord, Telegram, Etherscan, Basescan, Arbiscan, Solscan, DexScreener, Birdeye, GMGN, Hyperliquid, Safe, DeBank). **On** adds or removes a single site.
- **Scope:** the whole page, or only code, addresses and the fields you type in.
- **Font:** Degen Sans blends in with X and Discord. Degen Mono turns the page into a terminal. Code is always in Mono.
- **Palette:** Auto picks the dark or light one to suit the page.

Text painted on a canvas, like TradingView charts, keeps its own look, and an address that wraps onto a second line is only colored on the first.

## Privacy

Chrome will warn that this extension can "read and change all your data on all websites". It needs that to change the font.

- It makes no network requests. The fonts are inside the extension.
- It collects nothing and never touches your wallet, clipboard or cookies.
- Your settings stay in this browser (`storage`), and the popup reads the current tab's address to show the site name (`activeTab`).

## Development

The fonts come from [degen-mono](https://github.com/edeyow/degen-mono). With that repo cloned next to this one, `scripts\sync-font.bat` copies freshly built fonts into `fonts/`, and `scripts\package.bat` checks everything the store checks and builds the zip. [`test.html`](test.html) shows every rule on one page, and `tests\popup.bat` checks in a real browser that the popup and the badge agree.

Text, images and answers for the Chrome Web Store are in [`store/`](store/LISTING.md).

## License

Code: [MIT](LICENSE). Fonts: [SIL Open Font License 1.1](fonts/OFL.txt), based on Geist and Geist Mono by Vercel.
