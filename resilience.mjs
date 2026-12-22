import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
let version = "A";
const root = "http://127.0.0.1:4175/Tectonic/";
const server = createServer((req, res) => {
  const route = req.url.replace(/^\/Tectonic\//, "") || "index.html";
  if (
    !/^[a-zA-Z0-9_/-]+\.[a-z]+$/.test(route) ||
    (version === "broken" && route === "512.png")
  ) {
    res.writeHead(404).end();
    return;
  }
  const mime = {
    html: "text/html",
    css: "text/css",
    js: "application/javascript",
    png: "image/png",
    json: "application/json",
    webmanifest: "application/manifest+json",
  };
  try {
    let body = readFileSync("dist/" + route);
    if (route === "sw.js")
      body = body.toString().replace('version="', 'version="' + version);
    if (route === "index.html")
      body = body.toString().replace("<title>Tectonic", "<title>" + version);
    res.writeHead(200, {
      "Content-Type": mime[route.split(".").pop()],
      "Cache-Control": "no-store",
    });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(4175, "127.0.0.1");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", console.error);
  await page.goto(root);
  await page.getByText("✓ Offline klar").waitFor();
  const id = await page.locator("#code").innerText();
  await page.locator("#digits button:first-child").click();
  const update = () =>
    page.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update();
    });
  version = "broken";
  await update();
  await page.waitForFunction(
    async () => !(await navigator.serviceWorker.ready).installing,
  );
  assert(!(await page.locator("#update").isVisible()));
  await page.reload();
  assert.equal(await page.title(), "A");
  version = "B";
  await update();
  await page.locator("#update").click();
  await page.waitForFunction(() => document.title === "B");
  await page.getByText("✓ Offline klar").waitFor();
  assert.equal(await page.locator("#code").innerText(), id);
  assert.equal(await page.locator(".selected").innerText(), "1");
  assert.equal(
    await page.evaluate(async () => (await caches.keys()).length),
    1,
  );
  console.log("Update A > failed > B OK");
  const denied = await browser.newPage();
  denied.setDefaultTimeout(5000);
  await denied.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", { value: undefined });
    Object.defineProperty(navigator, "serviceWorker", { value: undefined });
  });
  await denied.goto(root);
  await denied.getByText(/Kan ikke gemme/).waitFor();
  await denied.getByText("Offline ikke tilgængelig").waitFor();
  await denied.locator("#digits button:first-child").click();
  assert.equal(await denied.locator(".selected").innerText(), "1");
  console.log("Storage denied OK");
  version = "broken";
  const broken = await browser.newPage();
  broken.setDefaultTimeout(5000);
  await broken.goto(root);
  await broken.getByText("Offline ikke tilgængelig").waitFor();
  await broken.waitForSelector(".cell");
  console.log("Missing cache entry OK");
} catch (error) {
  console.error(
    "::error::" + String(error.stack).slice(0, 1400).replaceAll("\n", " | "),
  );
  throw error;
} finally {
  await browser.close();
  server.close();
}
