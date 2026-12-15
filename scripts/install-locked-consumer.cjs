// Frozen consumer install, with only the local tarball integrity refreshed for this build.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict"),{spawnSync}=require("node:child_process");
const root=path.resolve(__dirname,".."),consumer=path.join(root,"examples/consumer"),lockPath=path.join(consumer,"package-lock.json");
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
const original=fs.readFileSync(lockPath),lock=JSON.parse(original),manifest=read(path.join(root,"package.json")),app=read(path.join(consumer,"package.json"));
const local=lock.packages["node_modules/biomerenderer"];
assert.equal(lock.lockfileVersion,3);
assert.equal(local.version,manifest.version);
assert.equal(local.resolved,app.dependencies.biomerenderer);
assert.equal(local.resolved,"file:../../biomerenderer-"+manifest.version+".tgz");
for(const field of ["dependencies","peerDependencies","peerDependenciesMeta"])assert.deepEqual(local[field]??{},manifest[field]??{},field+" changed: resolve a new reviewed lock");
for(const field of ["dependencies","devDependencies"])assert.deepEqual(lock.packages[""][field],app[field]);
for(const [name,entry] of Object.entries(lock.packages))if(name&&name!=="node_modules/biomerenderer"){
 assert(entry.resolved?.startsWith("https://registry.npmjs.org/")&&entry.integrity?.startsWith("sha512-"),"unexpected source: "+name);
}
const tarball=path.resolve(consumer,local.resolved.slice(5));
const digest=crypto.createHash("sha512").update(fs.readFileSync(tarball)).digest("base64");
local.integrity="sha512-"+digest;
try{
 fs.writeFileSync(lockPath,JSON.stringify(lock,null,2)+"\n");
 const args=["ci","--ignore-scripts","--no-audit","--no-fund"];
 const result=process.env.npm_execpath?spawnSync(process.execPath,[process.env.npm_execpath,...args],{cwd:consumer,stdio:"inherit"}):spawnSync(process.platform==="win32"?"npm.cmd":"npm",args,{cwd:consumer,stdio:"inherit",shell:process.platform==="win32"});
 if(result.error)throw result.error;
 assert.equal(result.status,0,"frozen consumer install failed");
 assert.deepEqual(read(lockPath),lock,"npm ci modified the effective lock");
 const installed=path.join(consumer,"node_modules/biomerenderer");
 assert.equal(read(path.join(installed,"package.json")).version,manifest.version);
 for(const file of ["dist/index.js","dist/index.d.ts"])assert(fs.readFileSync(path.join(installed,file)).equals(fs.readFileSync(path.join(root,file))),"installed tarball differs: "+file);
 console.log("Frozen consumer install: "+(Object.keys(lock.packages).length-2)+" registry entries unchanged; local tarball integrity verified.");
}finally{fs.writeFileSync(lockPath,original);}
