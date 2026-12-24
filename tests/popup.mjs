// Opens real tabs in Chromium with the extension loaded and checks that the popup and the toolbar badge
// say the same thing, and that it's true.
//
//   cd tests
//   npm install --no-package-lock
//   npx playwright install chromium
//   npm test
import http from "node:http";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const extension = fileURLToPath(new URL("..", import.meta.url));
const PDF = "JVBERi0xLjEKMSAwIG9iago8PC9UeXBlL0NhdGFsb2cvUGFnZXMgMiAwIFI+PgplbmRvYmoKMiAwIG9iago8PC9UeXBlL1BhZ2VzL0tpZHNbMyAwIFJdL0NvdW50IDE+PgplbmRvYmoKMyAwIG9iago8PC9UeXBlL1BhZ2UvUGFyZW50IDIgMCBSL01lZGlhQm94WzAgMCAyMDAgMjAwXT4+CmVuZG9iagp0cmFpbGVyCjw8L1Jvb3QgMSAwIFI+Pgo=";
const FILES = {
  "/page": ["text/html", "<p>gm $SOL"],
  "/file.pdf": ["application/pdf", Buffer.from(PDF, "base64")],
  "/image.gif": ["image/gif", Buffer.from("R0lGODlhAQABAAAAACw=", "base64")],
};
const server = http.createServer((request, response) => {
  const [type, body] = FILES[request.url] ?? ["text/plain", ""];
  response.writeHead(FILES[request.url] ? 200 : 404, { "content-type": type }).end(body);
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));

const profile = mkdtempSync(join(tmpdir(), "degen-"));
const local = join(profile, "local.html");
writeFileSync(local, "<p>gm $SOL");
const browser = await chromium.launchPersistentContext(profile, {
  channel: "chromium",
  args: [
    `--disable-extensions-except=${extension}`,
    `--load-extension=${extension}`,
    `--host-resolver-rules=MAP * 127.0.0.1:${server.address().port}`,
  ],
});
const worker = browser.serviceWorkers()[0] ?? (await browser.waitForEvent("serviceworker"));
const id = new URL(worker.url()).host;

const ALL = { enabled: true, siteMode: "all", copeMode: false };
const CRYPTO = { ...ALL, siteMode: "crypto" };
const CASES = [
  // what, settings, address, popup, badge
  ["a normal page", ALL, "http://a.test/page", "ACTIVE", "ON"],
  ["a normal page in Cope Mode", { ...ALL, copeMode: true }, "http://a.test/page", "COPE MODE", "COPE"],
  ["a normal page, crypto sites only", CRYPTO, "http://a.test/page", "OFF HERE", ""],
  ["a crypto site, crypto sites only", CRYPTO, "http://www.birdeye.so/page", "ACTIVE", "ON"],
  ["a PDF", ALL, "http://a.test/file.pdf", "OFF HERE", ""],
  ["a picture", ALL, "http://a.test/image.gif", "OFF HERE", ""],
  ["one of Chrome's own pages", ALL, "chrome://version/", "OFF HERE", ""],
  ["a local file", ALL, pathToFileURL(local).href, "ACTIVE", "ON"],
  ["a local file, crypto sites only", CRYPTO, pathToFileURL(local).href, "OFF HERE", ""],
  // No content script answers in Chrome's own page, just like in these tabs
  ["a tab from before the install", ALL, "chrome://version/", "RELOAD TAB", "", "http://a.test/page"],
  ["the same, crypto sites only", CRYPTO, "chrome://version/", "OFF HERE", "", "http://a.test/page"],
  ["the Chrome Web Store", ALL, "chrome://version/", "OFF HERE", "", "https://chromewebstore.google.com/"],
  ["switched off", { ...ALL, enabled: false }, "http://a.test/page", "PAUSED", ""],
];

let failed = 0;
for (const [what, settings, address, pill, badge, pretend] of CASES) {
  await worker.evaluate((next) => chrome.storage.local.set(next), settings);
  const tab = await browser.newPage();
  await tab.goto(address).catch(() => {}); // a PDF counts as a download to Playwright
  await tab.waitForTimeout(500);
  const [tabId, shown] = await worker.evaluate(async () => {
    const [active] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    return [active.id, await chrome.action.getBadgeText({ tabId: active.id })];
  });
  // The popup, opened as a page. It asks for the active tab, and gets the one above.
  const popup = await browser.newPage();
  await popup.addInitScript((answer) => (chrome.tabs.query = (_info, done) => done([answer])), { id: tabId, url: pretend ?? address });
  await popup.goto(`chrome-extension://${id}/popup.html`);
  await popup.waitForTimeout(300);
  const said = await popup.locator("#status-pill").textContent();
  await popup.close();
  await tab.close();
  const right = said === pill && shown === badge;
  if (!right) failed += 1;
  console.log(`${right ? "ok   " : "WRONG"}  ${what}: popup "${said}", badge "${shown}"${right ? "" : `, expected "${pill}" and "${badge}"`}`);
}

await browser.close();
server.close();
rmSync(profile, { recursive: true, force: true });
console.log(failed ? "FAILED" : "The popup and the badge agree.");
process.exit(failed ? 1 : 0);
