// Synchronise only first-party version metadata; preserve all registry dependency entries.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
const serialise = value => JSON.stringify(value, null, 2) + "\n";
const write = process.argv.includes("--write");
const version = read("package.json").version;
const name = "biomerenderer";
const consumer = "examples/consumer";
assert.match(version, /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/);
const manifest = read(".release-please-manifest.json");
assert.equal(manifest["."], version, "Release Please manifest must match package.json");
const rootLock = read("package-lock.json");
const app = read(consumer + "/package.json");
const lock = read(consumer + "/package-lock.json");
const tarball = "file:../../" + name + "-" + version + ".tgz";
const local = lock.packages["node_modules/" + name];
assert(local, "Missing local consumer package");
rootLock.version = version;
rootLock.packages[""].version = version;
app.dependencies[name] = tarball;
lock.packages[""].dependencies[name] = tarball;
local.version = version;
local.resolved = tarball;
// Local integrity is refreshed against the actual tarball by install-locked-consumer.cjs.
for (const [file, value] of [["package-lock.json",rootLock],[consumer+"/package.json",app],[consumer+"/package-lock.json",lock]]) {
  const previous = fs.readFileSync(path.join(root,file),"utf8");
  if (JSON.stringify(JSON.parse(previous)) !== JSON.stringify(value)) {
    if (!write) throw Error(file + " is out of sync; run node scripts/sync-release-version.cjs --write");
    fs.writeFileSync(path.join(root,file),serialise(value));
  }
}
const sourcePath = path.join(root,"src/index.ts");
const source = fs.readFileSync(sourcePath,"utf8");
const pattern = /export const API_VERSION\s*=\s*"[^"]+";/;
assert(pattern.test(source), "Missing API_VERSION constant");
const updated = source.replace(pattern, match => match.replace(/"[^"]+"/, JSON.stringify(version)));
if (source !== updated) {
  if (!write) throw Error("API_VERSION is out of sync");
  fs.writeFileSync(sourcePath,updated);
}
console.log("Release metadata consistent: " + name + " " + version);
