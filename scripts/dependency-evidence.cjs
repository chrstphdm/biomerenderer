const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const root=path.resolve(__dirname,".."),out=path.join(root,".zeroemit/dependency-evidence");
const digest=buf=>crypto.createHash("sha256").update(buf).digest("hex");
const assert=require("node:assert/strict");
fs.mkdirSync(out,{recursive:true});
for(const [label,base] of [["root",root],["consumer",path.join(root,"examples/consumer")]]){
 const lock=JSON.parse(fs.readFileSync(path.join(base,"package-lock.json"),"utf8"));
 const packages=[];
 for(const [rel,entry] of Object.entries(lock.packages||{})){
  if(!rel)continue;
  const dir=path.join(base,rel),manifest=path.join(dir,"package.json");
  if(!fs.existsSync(manifest)){packages.push({path:rel,version:entry.version,license:entry.license??null,installed:false,optional:!!entry.optional,dev:!!entry.dev});continue;}
  const pkg=JSON.parse(fs.readFileSync(manifest,"utf8"));
  const documents=[];
  for(const name of fs.readdirSync(dir).filter(n=>/^(licen[cs]e|copying|notice|copyright)([._-]|$)/i.test(n)).sort()){
   const file=path.join(dir,name);
   if(!fs.statSync(file).isFile())continue;
   const data=fs.readFileSync(file),sha256=digest(data),saved=sha256+"-"+name;
   fs.mkdirSync(path.join(out,"license-files"),{recursive:true});
   fs.writeFileSync(path.join(out,"license-files",saved),data);
   documents.push({name,sha256,saved});
  }
  packages.push({path:rel,name:pkg.name,version:pkg.version,license:pkg.license??null,installed:true,dev:!!entry.dev,optional:!!entry.optional,documents});
 }
 fs.writeFileSync(path.join(out,label+"-inventory.json"),JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,packages},null,2)+"\n");
 const installed=packages.filter(p=>p.installed);
 if(label==="consumer"){
  // Keep the actual bundled notices separate from the complete installation inventory.
  const notices=fs.readFileSync(path.join(base,"dist","THIRD-PARTY.md"),"utf8");
  const notice=fs.readFileSync(path.join(base,"dist","NOTICE"));
  assert(notice.equals(fs.readFileSync(path.join(root,"NOTICE"))),"Renderer NOTICE differs");
  const bundled=new Set();
  for(const [,name,version] of notices.matchAll(/^## (.+?) - (\S+) \(/gm)){
   const entry=installed.find(p=>p.name===name&&p.version===version);
   assert(entry,`Unknown bundled dependency: ${name}@${version}`);
   assert(entry.documents.length,`Missing licence document for ${name}`);
   for(const doc of entry.documents){
    if(name==="biomerenderer"&&doc.name==="NOTICE")continue;
    const original=fs.readFileSync(path.join(out,"license-files",doc.saved),"utf8").trim();
    assert(original&&notices.includes(original),`Incomplete ${doc.name} for ${name}`);
   }
   bundled.add(name);
  }
  for(const name of ["biomerenderer","pixi.js"])assert(bundled.has(name),`Missing ${name} licence`);
  fs.writeFileSync(path.join(out,"THIRD-PARTY.md"),notices);
  fs.writeFileSync(path.join(out,"NOTICE"),notice);
  console.log("BUNDLED_NOTICES",Array.from(bundled).join(", "));
 }
 const licenses={};for(const p of installed){const key=JSON.stringify(p.license);licenses[key]=(licenses[key]||0)+1;}
 console.log("DEPENDENCY_INVENTORY "+JSON.stringify({label,installed:installed.length,uninstalled:packages.length-installed.length,licenses,missingMetadata:installed.filter(p=>!p.license).map(p=>p.name+"@"+p.version),missingDocuments:installed.filter(p=>!p.documents.length).map(p=>p.name+"@"+p.version)}));
}
