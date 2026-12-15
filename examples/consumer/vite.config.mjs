import { defineConfig } from "vite";
import { readFileSync } from "node:fs";

export default defineConfig({
  build: { license: { fileName: "THIRD-PARTY.md" } },
  plugins: [{
    name: "renderer-notice",
    apply: "build",
    generateBundle() {
      const file = new URL("./node_modules/biomerenderer/NOTICE", import.meta.url);
      this.emitFile({ type: "asset", fileName: "NOTICE", source: readFileSync(file) });
    },
  }],
});
