// BiomeRenderer V5.9 in desktop Google Chrome: real PixiJS 8.23.0 (WebGL) and, separately, the Canvas fallback.
// Usage: npm i --no-save puppeteer-core@24.43.1 && node validation/browser-pixi.mjs prototype validation/out [headful]
import puppeteer from "puppeteer-core";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const [dir, out, headful] = process.argv.slice(2);
const server = createServer((req, res) => {
  const name = req.url === "/offline" ? "demo-offline.html" : "demo.html";
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.end(readFileSync(join(dir, name)));
}).listen(0);
const port = server.address().port;
const browser = await puppeteer.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: headful ? false : true,
  defaultViewport: { width: 1450, height: 1000, deviceScaleFactor: 2 },
});
const results = { chrome: await browser.version(), runs: [] };
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

async function check(kind) {
  const page = await browser.newPage();
  const errors = [];
  const external = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("request", (r) => !r.url().startsWith(`http://localhost:${port}`) && !r.url().startsWith("data:") && external.push(r.url()));
  await page.goto(`http://localhost:${port}/${kind === "canvas" ? "offline" : ""}`);
  await page.waitForFunction(() => document.querySelector("#metrics").textContent.includes("cases"), { timeout: 20000 });
  const r = { kind, badge: await page.$eval("#badge", (b) => b.textContent) };
  r.perf = await page.evaluate(() => renderer.getPerformance());
  r.gl = await page.evaluate(() => {
    const c = document.querySelector("#stage canvas");
    const gl = c && (c.getContext("webgl2") || c.getContext("webgl"));
    if (!gl) return null;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return { version: gl.getParameter(gl.VERSION), renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) };
  });
  if (kind === "pixi") {
    assert(r.badge === "PixiJS 8.23.0", `expected PixiJS 8.23.0, got badge "${r.badge}"`);
    assert(r.perf.backend === "PixiJS", "backend is not PixiJS");
    assert(r.gl !== null, "no WebGL context on the stage canvas");
  } else {
    assert(r.badge.startsWith("Aperçu Canvas"), `expected the Canvas fallback, got "${r.badge}"`);
  }
  // Same checks as the prototype's Chromium script (test-browser-v59.py), on this backend.
  await page.select("#lod", "0"); await new Promise((s) => setTimeout(s, 300));
  assert(await page.evaluate(() => renderer.plan.draws.some((d) => d.ambient)), "no ambient effects at LOD 0");
  const sceneBefore = await page.evaluate(() => JSON.stringify(JSON.parse(document.querySelector("#json").value)));
  await (await page.$("#stage")).screenshot({ path: join(out, `biome-${kind}-zones.png`) });
  await page.click("#ambient"); assert(await page.evaluate(() => !renderer.plan.draws.some((d) => d.ambient)), "ambient toggle off");
  await page.click("#ambient"); assert(await page.evaluate(() => renderer.plan.draws.some((d) => d.ambient)), "ambient toggle on");
  assert(await page.evaluate(() => { renderer.setLOD(2); return Boolean(renderer.previous); }), "LOD change without cross-fade");
  await page.waitForFunction(() => !renderer.previous, { timeout: 3000 });
  assert((await page.evaluate(() => renderer.getLOD().level)) === 2, "LOD 2 not applied");
  await page.evaluate(() => renderer.setLOD(0)); await new Promise((s) => setTimeout(s, 300));
  await page.evaluate(() => renderer.emit("cellHover", renderer.plan.hits[0]));
  assert(await page.evaluate(() => Boolean(renderer.hoverCell)), "hover highlight");
  // Real pointer: wheel zoom anchored under the cursor, right-drag pan, click selects the cell under the pointer.
  const box = await (await page.$("#stage")).boundingBox();
  const x = Math.round(box.width * 0.45), y = Math.round(box.height * 0.48);
  const w0 = await page.evaluate(([x, y]) => renderer.screenToWorld(x, y), [x, y]);
  const s0 = (await page.evaluate(() => renderer.getCamera())).scale;
  await page.mouse.move(box.x + x, box.y + y); await page.mouse.wheel({ deltaY: -400 });
  await page.waitForFunction((s) => renderer.getCamera().scale > s, {}, s0);
  const w1 = await page.evaluate(([x, y]) => renderer.screenToWorld(x, y), [x, y]);
  assert(Math.abs(w0.x - w1.x) < 0.01 && Math.abs(w0.y - w1.y) < 0.01, "zoom is not anchored under the pointer");
  const c0 = await page.evaluate(() => renderer.getCamera());
  await page.mouse.down({ button: "right" }); await page.mouse.move(box.x + x + 65, box.y + y + 40, { steps: 5 }); await page.mouse.up({ button: "right" });
  const c1 = await page.evaluate(() => renderer.getCamera());
  assert(Math.abs(c1.x - c0.x - 65) < 0.01 && Math.abs(c1.y - c0.y - 40) < 0.01, "right-drag pan");
  await page.evaluate(() => { window.lastCell = null; renderer.on("cellClick", (c) => (window.lastCell = c)); });
  const hit = await page.evaluate(() => { const c = renderer.getCamera(); const h = renderer.plan.hits.find((h) => { const p = renderer.worldToScreen(h.cx, h.cy); return p.x > 20 && p.x < c.width - 20 && p.y > 20 && p.y < c.height - 20; }); return { x: h.x, y: h.y, p: renderer.worldToScreen(h.cx, h.cy) }; });
  await page.mouse.click(box.x + hit.p.x, box.y + hit.p.y);
  const sel = await page.evaluate(() => window.lastCell);
  assert(sel && sel.x === hit.x && sel.y === hit.y, "click does not select the cell under the pointer");
  await page.click("#home"); assert((await page.evaluate(() => renderer.getCamera())).fitted, "home does not fit");
  // Dense map at LOD 3 and the two other pollution styles.
  await page.select("#preset", "dense"); await page.select("#lod", "3"); await new Promise((s) => setTimeout(s, 400));
  await (await page.$("#stage")).screenshot({ path: join(out, `biome-${kind}-lod3.png`) });
  await page.select("#pollutionStyle", "map"); assert(await page.evaluate(() => !renderer.plan.draws.some((d) => d.ambient)), "map style keeps ambient");
  await page.select("#pollutionStyle", "stacks"); assert(await page.evaluate(() => renderer.plan.draws.some((d) => d.sprite?.startsWith("stack/"))), "stacks style");
  // The engine never mutates its input: the zones scene text is unchanged after all of the above.
  await page.select("#preset", "zones");
  const sceneAfter = await page.evaluate(() => JSON.stringify(JSON.parse(document.querySelector("#json").value)));
  assert(sceneBefore === sceneAfter, "scene data changed");
  // Reduced motion: report whether the demo honours it (not asserted: not claimed by the prototype).
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  r.reducedMotionAware = await page.evaluate(() => /prefers-reduced-motion/.test(document.documentElement.outerHTML));
  r.metrics = await page.$eval("#metrics", (m) => m.textContent);
  r.perfAfter = await page.evaluate(() => renderer.getPerformance());
  r.external = [...new Set(external)];
  r.errors = errors;
  assert(errors.length === 0, "page errors: " + errors.join(" | "));
  await page.evaluate(() => renderer.destroy());
  assert((await page.$$("#stage canvas")).length === 0, "destroy leaves a canvas");
  r.ok = true;
  await page.close();
  return r;
}

let failed = false;
for (const kind of ["pixi", "canvas"]) {
  try { results.runs.push(await check(kind)); }
  catch (e) { failed = true; results.runs.push({ kind, ok: false, error: e.message }); }
}
console.log(JSON.stringify(results, null, 2));
await browser.close();
server.close();
if (failed) process.exitCode = 1;
