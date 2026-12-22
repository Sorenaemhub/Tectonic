import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const server = await preview({
  base: "/Tectonic/",
  preview: { host: "127.0.0.1", strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("requestfailed", (r) =>
    console.error("::warning::" + r.url() + " " + r.failure()?.errorText),
  );
  page.on("console", (m) => {
    if (m.type() === "error") console.error("::warning::" + m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("dialog", (d) => d.accept());
  const click = (s) => page.locator(s).click();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.goto("http://127.0.0.1:4173/Tectonic/");
  await page.getByText("✓ Offline klar").waitFor();
  await ctx.setOffline(true);
  const times = [];
  for (let i = 0; i < 5; i++) {
    const t = Date.now();
    await page.reload();
    await page.waitForSelector(".selected");
    times.push(Date.now() - t);
  }
  console.log("warm ms", times);
  const lib = JSON.parse(readFileSync("public/puzzles/library.json")).puzzles;
  for (let k = 1; k <= 4; k++) {
    await click("#new");
    await click("article button:nth-of-type(" + k + ")");
    const id = await page.locator("#code").innerText();
    const p = lib.find((q) => "#" + q.id === id);
    console.log(id, p.difficulty);
    for (const width of [320, 375, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      assert(
        await page.evaluate(
          () =>
            document.body.scrollWidth <= innerWidth &&
            document.querySelector(".cell").offsetWidth >= 28,
        ),
      );
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await click("#note");
    await click("#digits button:first-child");
    await page.waitForSelector(".selected .notes");
    await page.waitForSelector('body[data-saved="true"]');
    const stored = await page.evaluate(
      async () =>
        new Promise((resolve, reject) => {
          const req = indexedDB.open("tectonic");
          req.onerror = reject;
          req.onsuccess = () => {
            const db = req.result;
            const read = db.transaction("game").objectStore("game").get(1);
            read.onerror = reject;
            read.onsuccess = () => {
              const data = read.result;
              const game = data.games[data.current];
              resolve([data.current, ...game.notes[game.selected]]);
              db.close();
            };
          };
        }),
    );
    assert.deepEqual(stored, [p.id, 1]);
    await page.reload();
    await page.waitForSelector(".notes");
    await click("#undo");
    await click("#note");
    await click("#hint");
    await click("#reset");
    for (const [i, v] of p.solution.entries())
      if (!p.givens[i]) {
        await page.locator(".cell").nth(i).click();
        await page.keyboard.press(String(v));
      }
    await page.getByText(/Godt klaret/).waitFor();
  }
  await click("#new");
  await click("article button:first-of-type");
  const delay = await page.evaluate(async () => {
    const result = [];
    for (let i = 0; i < 100; i++) {
      const t = performance.now();
      document.querySelector(i % 2 ? "#erase" : "#digits button").click();
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      result.push(performance.now() - t);
    }
    return result.sort((a, b) => a - b)[94];
  });
  console.log("p95 ms", delay);
  assert.deepEqual(errors, []);
  assert(delay <= 100 && times.sort((a, b) => a - b)[2] <= 1500);
} catch (error) {
  console.error(
    "::error::" + String(error.stack).slice(0, 1400).replaceAll("\n", " | "),
  );
  throw error;
} finally {
  await browser.close();
  await server.close();
}
