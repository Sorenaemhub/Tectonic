import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const page = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
  });
  page.setDefaultTimeout(4000);
  page.on("pageerror", console.error);
  await page.goto(new URL("./Tectonic.html", import.meta.url).href);
  await page.waitForSelector(".cell");
  await page.screenshot({ path: "/tmp/tectlight.png" });
  await page.locator("#settings").click();
  await page.locator("#theme").selectOption("Mørk");
  await page.reload();
  await page.waitForSelector(".dark .cell");
  page.on("dialog", (d) => d.accept());
  await page.locator("#new").click();
  await page.getByText("Ekspert ·", { exact: false }).click();
  await page.setViewportSize({ width: 320, height: 568 });
  await page.screenshot({ path: "/tmp/tectdark.png", fullPage: true });
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await page.evaluate(() => {
    for (let i = 0; i < 101; i++)
      document.querySelector(i % 2 ? "#erase" : "#digits button").click();
    for (let i = 0; i < 100; i++) document.querySelector("#undo").click();
  });
  assert.equal(await page.locator(".selected").innerText(), "1");
  assert(await page.locator("#undo").isDisabled());
  console.log("OK", b.version());
} finally {
  await b.close();
}
