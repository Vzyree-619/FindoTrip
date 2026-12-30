// Opt-in lab run. Compare two production builds with the same media, data and browser.
import assert from "node:assert/strict";
if (!process.env.PLAYWRIGHT_MODULE)
  throw Error("Provide PLAYWRIGHT_MODULE for the local Chrome runner.");
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE);
const origin = new URL(
  process.env.WEB_PUBLIC_ORIGIN ?? "http://127.0.0.1:3001",
);
assert(
  ["localhost", "127.0.0.1"].includes(origin.hostname) &&
    origin.protocol === "http:",
  "Use a local production preview.",
);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || "/usr/bin/google-chrome-stable",
});
const summary = [];
const runs = 5;
async function sample(path) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    deviceScaleFactor: 2,
  });
  try {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 60,
      downloadThroughput: 1600000 / 8,
      uploadThroughput: 750000 / 8,
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.addInitScript(() => {
      window.score = { cls: 0 };
      let first = 0,
        previous = 0,
        windowTotal = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          window.score.lcp = entry.startTime;
          window.score.element = entry.element?.tagName;
        }
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.hadRecentInput) continue;
          if (
            !first ||
            entry.startTime - previous >= 1000 ||
            entry.startTime - first >= 5000
          ) {
            windowTotal = 0;
            first = entry.startTime;
          }
          previous = entry.startTime;
          windowTotal += entry.value;
          window.score.cls = Math.max(window.score.cls, windowTotal);
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    const response = await page.goto(new URL(path, origin).href, {
      waitUntil: "load",
    });
    assert.equal(response.status(), 200, path);
    await page.waitForTimeout(600);
    const score = await page.evaluate(() => ({
      ...window.score,
      resourceBytes: performance
        .getEntriesByType("resource")
        .reduce((a, e) => a + e.encodedBodySize, 0),
      htmlBytes: performance.getEntriesByType("navigation")[0].encodedBodySize,
      ttfb: Math.round(
        performance.getEntriesByType("navigation")[0].responseStart,
      ),
    }));
    assert(Number.isFinite(score.lcp), "Chrome did not report LCP");
    return score;
  } finally {
    await context.close();
  }
}
try {
  console.log("Chrome", browser.version());
  for (const path of ["/", "/catalog", "/about"]) {
    const rows = [];
    for (let i = 0; i < runs; i++) {
      const score = await sample(path);
      rows.push(score);
      console.log(path, i + 1, JSON.stringify(score));
    }
    const median = (k) =>
      rows.map((v) => v[k]).sort((a, b) => a - b)[Math.floor(runs / 2)];
    summary.push({
      path,
      lcp: median("lcp"),
      ttfb: median("ttfb"),
      cls: median("cls"),
      resourceBytes: median("resourceBytes"),
      htmlBytes: median("htmlBytes"),
    });
  }
  console.table(summary);
} finally {
  await browser.close();
}
