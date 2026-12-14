const { test } = require("node:test");
const assert = require("node:assert/strict");
const { inspectScene, BiomeRenderer, referenceCatalog, PIXI_VERSION, API_VERSION } = require("../dist/index.js");
const legacy = require("../prototype/scene.js");

test("public catalogue and version correspond to the existing atlas", () => {
  assert.deepEqual(referenceCatalog.biomes, legacy.catalog.biomes);
  assert.deepEqual(referenceCatalog.layers, legacy.catalog.pollutants);
  assert.deepEqual(referenceCatalog.objects, legacy.catalog.agents);
  assert.equal(PIXI_VERSION, "8.23.0");
  assert.match(API_VERSION, /^6\.3\.1-alpha/);
});

test("pure scene inspection preserves coordinates, holes, regions and exact quantities", () => {
  const scene = { shape: ["110", "111"], biome: "prairie", regions: [{x:1,y:0,width:1,height:2,biome:"lac"}],
    cells:[{x:1,y:1,biome:"foret",layers:{pfas:Number.MAX_SAFE_INTEGER,metaux:0},objects:["plantes","plantes"],label:"opaque-id"}] };
  const saved = structuredClone(scene);
  const options = {layerFilter:[],layerStyle:"map",lod:3};
  const result = inspectScene(scene,options);
  assert.equal(result.activeCells,5);
  assert.equal(result.cells.find(c=>c.x===1&&c.y===0).biome,"lac");
  assert.equal(result.cells.find(c=>c.x===2&&c.y===0),undefined);
  const hit = result.cells.find(c=>c.x===1&&c.y===1);
  assert.deepEqual(hit,{x:1,y:1,biome:"foret",layers:{pfas:Number.MAX_SAFE_INTEGER,metaux:0},objects:["plantes","plantes"],label:"opaque-id"});
  hit.layers.pfas = 1; hit.objects.push("bacteries");
  assert.deepEqual(scene,saved);
  assert.deepEqual(options,{layerFilter:[],layerStyle:"map",lod:3});
});
test("public inspection matches the original engine, not a second geometry implementation", () => {
  const scene = {width:2,height:2,biome:"mer",cells:[{x:0,y:0,layers:{solvants:3}}]};
  const a = inspectScene(scene);
  const b = legacy.compileScene({width:2,height:2,biome:"mer",cells:[{x:0,y:0,pollutants:{solvants:3}}]});
  assert.deepEqual([a.width,a.height,a.origin,a.activeCells],[b.width,b.height,b.origin,b.hits.length]);
});
test("rejects unknown categories, invalid quantities and accidental legacy vocabulary", () => {
  assert.throws(()=>inspectScene({cells:[{x:0,y:0,layers:{missing:1}}]}));
  assert.throws(()=>inspectScene({cells:[{x:0,y:0,layers:{pfas:-1}}]}));
  assert.throws(()=>inspectScene({cells:[{x:0,y:0,pollutants:{pfas:1}}]}),/layers and objects/);
  assert.throws(()=>inspectScene({}, {pollutionStyle:"map"}),/layerStyle/);
  assert.throws(()=>inspectScene({}, {lod:4}));
});
test("backend injection is explicit and version-checked before DOM or GPU access", async () => {
  await assert.rejects(BiomeRenderer.create({container:{},pixi:undefined}),/PixiJS 8.23.0/);
  await assert.rejects(BiomeRenderer.create({container:{},pixi:{VERSION:"8.22.0",Application:class {}}}),/PixiJS 8.23.0/);
});
