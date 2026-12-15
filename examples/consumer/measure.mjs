// Bundle the installed package in memory. No extra production entry point or public server.
import { createRequire } from "node:module";
import { join } from "node:path";
import { build } from "vite";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const bundle = await build({
  configFile: false,
  root: import.meta.dirname,
  logLevel: "error",
  build: {
    write: false,
    lib: { entry: join(import.meta.dirname, "measure.ts"), name: "lab", formats: ["iife"] },
  },
});
const entry = [bundle].flat().flatMap(result => result.output).find(chunk => chunk.isEntry);
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--enable-precise-memory-info"] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 840 }, reducedMotion: "reduce" });
  await page.setContent('<main style="width:960px;height:540px"></main>');
  await page.addScriptTag({ content: entry.code });
  const session = await page.context().newCDPSession(page);
  console.log(browser.version());
  for (const size of [[10, 10], [20, 20], [60, 40], [100, 100], [200, 200]]) {
    await session.send("HeapProfiler.collectGarbage");
    const result = await page.evaluate(([w, h]) => lab.measure(w, h), size);
    const heapBytes = await page.evaluate(() => performance.memory.usedJSHeapSize);
    console.log(JSON.stringify({ ...result, heapBytes }));
  }
} finally {
  await browser.close();
}
