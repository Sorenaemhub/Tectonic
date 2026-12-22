import { chromium } from "playwright";
import { preview } from "vite";
import { setTimeout as wait } from "node:timers/promises";
const server = await preview({
  base: "/Tectonic/",
  preview: { host: "127.0.0.1", port: 4174, strictPort: true },
});
const browser = await chromium.launch({
  channel: "chrome",
  ignoreDefaultArgs: [
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
    "--disable-background-timer-throttling",
  ],
});
try {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  const client = await ctx.newCDPSession(page);
  await client.send("Performance.enable");
  await page.goto("http://127.0.0.1:4174/Tectonic/");
  await page.getByText("✓ Offline klar").waitFor();
  await page.waitForSelector(".selected");
  await page.evaluate(() => {
    window.tasks = 0;
    new PerformanceObserver(
      (l) => (window.tasks += l.getEntries().length),
    ).observe({ type: "longtask" });
  });
  let requests = 0;
  page.on("request", () => requests++);
  async function metrics() {
    const { metrics } = await client.send("Performance.getMetrics");
    return {
      requests,
      tasks: await page.evaluate(() => window.tasks),
      ...Object.fromEntries(
        metrics
          .filter((m) =>
            ["TaskDuration", "ScriptDuration", "Timestamp"].includes(m.name),
          )
          .map((m) => [m.name, m.value]),
      ),
    };
  }
  for (const phase of ["idle", "play", "background"]) {
    if (phase === "background") {
      await ctx.newPage();
      await page.evaluate(() => console.log(document.visibilityState));
    }
    console.log(phase, await page.evaluate(() => document.visibilityState));
    const start = await metrics();
    if (phase === "play") {
      const t = Date.now();
      for (let i = 0; i < 100; i++) {
        await page
          .locator(i % 2 ? "#erase" : "#digits button:first-child")
          .click();
        await wait(t + (i + 1) * 3000 - Date.now());
      }
    } else await wait(300000);
    const end = await metrics();
    for (const key in start) end[key] -= start[key];
    console.log(phase, end);
  }
} finally {
  await browser.close();
  await server.close();
}
