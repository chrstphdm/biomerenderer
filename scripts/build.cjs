const { cpSync, mkdirSync, rmSync } = require("node:fs");
const { execFileSync } = require("node:child_process");
const { join } = require("node:path");
const root = join(__dirname, "..");
const out = join(root, "dist");
rmSync(out, { recursive: true, force: true });
execFileSync(process.execPath, [require.resolve("typescript/bin/tsc"), "-p", join(root, "tsconfig.json")], { stdio: "inherit" });
mkdirSync(join(out, "internal"), { recursive: true });
for (const name of ["scene", "atlas", "camera", "lod", "spatial", "effects", "renderer", "reconcile"]) {
  const folder = ["scene","lod","effects","renderer","spatial","reconcile"].includes(name) ? "src/runtime" : "prototype";
  cpSync(join(root, folder, name + ".js"), join(out, "internal", name + ".js"));
}
