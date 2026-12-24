# Chrome Web Store listing

Run `scripts\package.bat`, then upload `degen-mono-extension.zip` in the [developer dashboard](https://chrome.google.com/webstore/devconsole). The name and summary come from `manifest.json`. Everything below gets pasted by hand.

## Store listing

**Category:** Social Media & Networking · **Language:** English

**Description**

```
Colors crypto text on any website. Press Alt+Shift+D to switch it on or off.

WHAT LIGHTS UP
• $TICKERS
• Gains in green, losses in red: +42.5%, -$19,400
• 0x addresses and hashes: the first and last four characters bright, the middle dimmed
• A red squiggle under 100x leverage, all in, trust me bro and other bad decisions
• gm, gn, wagmi and lfg in gold

COPE MODE
Off until you ask for it. "Healthy pullback" reads as slow rug, "soon" as never. Copy the text and you get the original.

HOW IT WORKS
A font does the coloring. The extension switches pages to Degen Sans, and code to Degen Mono. The text on the page never changes.

Use it everywhere or only on crypto sites, add or remove single sites, and pick from four palettes. Auto suits light and dark pages.

Bright ends help you compare two addresses. They don't prove an address is right: attackers make fakes that match at both ends. Check the whole thing before you send.

PRIVATE BY DESIGN
No network requests, no accounts, no tracking, and it never touches your wallet. The fonts are inside the extension. Open source: github.com/edeyow/degen-mono-extension
```

**Images:** `store/screenshot-1.png`, `store/screenshot-2.png` (1280×800) and `store/promo-440x280.png`. The store takes the icon from the zip.

**Website:** https://edeyow.github.io/degen-mono/ · **Support:** https://github.com/edeyow/degen-mono-extension/issues

## Privacy

**Single purpose:** Highlights crypto tickers, gains and losses, and wallet addresses on web pages by changing the font.

**Why it needs `storage`:** To remember the settings in the popup: on or off, sites, font, palette and Cope Mode.

**Why it needs `activeTab`:** So the popup can show the name of the current site next to its switch.

**Why it needs access to all sites:** Tickers and addresses turn up on every kind of site, and the user decides in the popup which ones to color. The content script adds a stylesheet, marks icons and code, and notices new web components. It never collects or sends page content.

**Remote code:** No. All scripts and fonts are in the package.

**Data usage:** Leave every box in the first group empty, and tick all three statements below it.

**Privacy policy URL:** https://github.com/edeyow/degen-mono-extension#privacy

Extensions with access to all sites get a closer look, so the first review can take longer than usual.

## GitHub release

After merging to `main`, so the download links on the website and in the README get the new version:

```powershell
gh release create v1.1.0 degen-mono-extension.zip --title "Degen Mono Everywhere v1.1.0" --generate-notes
```
