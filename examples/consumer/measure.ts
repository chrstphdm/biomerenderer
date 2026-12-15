import * as pixi from "pixi.js";
import { BiomeRenderer } from "biomerenderer";

const nextFrame = () => new Promise<number>(resolve => requestAnimationFrame(resolve));

async function cadence(move: (i: number) => void) {
  const intervals = [];
  let previous = await nextFrame();
  for (let i = 0; i < 60; i++) {
    move(i);
    const now = await nextFrame();
    intervals.push(now - previous);
    previous = now;
  }
  intervals.sort((a, b) => a - b);
  return { fps: 60000 / intervals.reduce((a, b) => a + b), p95Ms: intervals[56] };
}

export async function measure(width: number, height: number) {
  const container = document.querySelector<HTMLElement>("main")!;
  const cells = Array.from({ length: width * height / 10 }, (_, i) => ({
    x: (i * 10) % width, y: Math.floor(i * 10 / width), layers: { pfas: 4 },
  }));
  const start = performance.now();
  const view = await BiomeRenderer.create({ container, pixi });
  try {
    const ready = performance.now();
    view.setScene({ width, height, cells }, { lod: "auto" });
    const sceneMs = performance.now() - ready;
    const initial = view.getPerformance();
    const level = view.getLOD()?.level;
    const pan = await cadence(i => { view.panBy(i < 30 ? 3 : -3, i < 30 ? 1 : -1); });
    const zoom = await cadence(i => { view.zoomAt(i < 30 ? 1.02 : 1 / 1.02); });
    const patches = [];
    for (let i = 1; i <= 3; i++) {
      await nextFrame();
      const t = performance.now();
      view.updateCells([{ op: "replace", cell: { x: width / 2, y: height / 2, layers: { pfas: i } } }]);
      patches.push(performance.now() - t);
    }
    const gl = container.querySelector("canvas")!.getContext("webgl2")!;
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw new Error("WebGL error");
    return { width, height, initMs: ready - start, sceneMs, level, initial, pan, zoom,
      patchMs: patches.sort((a, b) => a - b)[1], patch: view.getPerformance().lastPatch };
  } finally {
    view.destroy();
  }
}
