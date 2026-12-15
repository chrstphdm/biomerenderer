// Run after npm run test:consumer with an external Playwright installation.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { preview } from "vite";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const server = await preview({
  root: import.meta.dirname,
  preview: { host: "127.0.0.1", port: 0, open: false },
});
let browser;
try {
  browser = await chromium.launch({ channel: "chrome", headless: false });
  const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1280, height: 840 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", response => {
    if (response.status() >= 400) errors.push(response.url());
  });
  await page.goto(server.resolvedUrls.local[0]);
  const canvas = page.locator("#map canvas");
  await page.locator("#custom-map canvas").waitFor();
  await canvas.waitFor();
  console.log(browser.version(), await canvas.evaluate(element => {
    const gl = element.getContext("webgl2");
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    return [gl.getParameter(gl.VERSION), info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)];
  }));

  await page.selectOption("#lod", "2");
  await page.click("#patch");
  assert.match(await page.innerText("#status"), /input unchanged: true.*[1-9]\d* reused/);
  await canvas.click();
  const selection = JSON.parse(await page.innerText("#selection"));
  assert.equal(selection.group.size, 4);
  await canvas.press("+");
  await canvas.press("ArrowRight");
  await page.mouse.move(0, 0);
  const before = await canvas.screenshot();
  // A static scene has no ticker to repair a blank framebuffer after restoration.
  await canvas.evaluate(element => new Promise((resolve, reject) => {
    const extension = element.getContext("webgl2").getExtension("WEBGL_lose_context");
    if (!extension) return reject(new Error("WEBGL_lose_context unavailable"));
    const timeout = setTimeout(() => reject(new Error("Context restoration timed out")), 10000);
    element.addEventListener("webglcontextlost", () => {
      setTimeout(() => extension.restoreContext(), 150);
    }, { once: true });
    element.addEventListener("webglcontextrestored", () => {
      clearTimeout(timeout);
      resolve();
    }, { once: true });
    extension.loseContext();
  }));
  assert(before.equals(await canvas.screenshot()), "Static frame changed after WebGL restoration");
  assert.equal(await canvas.evaluate(element => element.getContext("webgl2").getError()), 0);
  await canvas.press("Home");
  await page.click("#destroy");
  assert.equal(await canvas.count(), 0);
  await page.click("#create");
  await canvas.waitFor();
  assert.equal(await page.locator("#custom-map canvas").count(), 1);
  assert.deepEqual(errors, []);
  console.log("WebGL restoration, group selection, patch and lifecycle checks passed.");
} finally {
  await browser?.close();
  await server.close();
}
