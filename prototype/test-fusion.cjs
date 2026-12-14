const A=require('./atlas'),S=require('./scene'),L=require('./lod'),assert=require('node:assert/strict');
const scene={shape:['11111','11011','11111','11111'],cells:[{x:0,y:0,pollutants:{metaux:2,pfas:7}},{x:1,y:0,pollutants:{metaux:3}},{x:1,y:1,pollutants:{metaux:4}},{x:4,y:3,pollutants:{solvants:9},agents:['plantes']}]};
const saved=JSON.stringify(scene), all=S.compileScene(scene),filtered=S.compileScene(scene,{pollutantFilter:['metaux']});
assert.deepEqual(all.hits,filtered.hits);assert.deepEqual(all.hits,S.compileScene(scene,{pollutionStyle:'map'}).hits);
assert.ok(filtered.draws.some(d=>d.visualOnly&&d.cellX===2&&d.cellY===0&&d.sprite.includes('/f')));
assert.ok(!filtered.draws.some(d=>d.category&&d.category!=='metaux'));
assert.equal(filtered.draws.filter(d=>d.sprite?.startsWith('symbol/metaux')).length,1);
assert.ok(!filtered.draws.some(d=>d.visualOnly&&d.cellX===2&&d.cellY===1));
const diag=S.compileScene({width:3,height:3,cells:[{x:0,y:0,pollutants:{pfas:1}}]});assert.ok(diag.draws.some(d=>d.visualOnly&&d.cellX===1&&d.cellY===1));assert.ok(!S.compileScene({width:3,height:3,cells:[{x:0,y:0,pollutants:{pfas:1}}]},{zoneFusion:false}).draws.some(d=>d.visualOnly&&d.cellX===1&&d.cellY===1));
for(const style of ['zones','map','stacks'])for(let i=0;i<4;i++){const o={pollutionStyle:style,pollutantFilter:['metaux'],lodAggregate:'sum'},base=L.prepare(S.compileScene(scene,o)),plan=L.compile(base,i,o);assert.deepEqual(plan.hits,all.hits);assert.ok(!plan.draws.some(d=>d.category&&d.category!=='metaux'));if(style==='map')assert.ok(!plan.draws.some(d=>/^(symbol|stack|agent|decor)\//.test(d.sprite??'')));if(i)assert.equal(plan.groups.reduce((n,g)=>n+Number(g.categories.pfas?.total??0),0),7);for(const d of plan.draws)if(d.sprite)assert.ok(A.frames[d.sprite],d.sprite);}
assert.deepEqual(S.compileScene(scene),all);assert.equal(JSON.stringify(scene),saved);assert.throws(()=>S.compileScene(scene,{pollutantFilter:['invalid']}));
for(const t of Object.keys(S.catalog.pollutants))assert.equal(new Set(Array.from({length:25},(_,i)=>S.symbolName(t,i%5,Math.floor(i/5)))).size,3);
const dense={width:24,height:24,cells:Array.from({length:576},(_,i)=>({x:i%24,y:Math.floor(i/24),pollutants:{metaux:1,hydrocarbures:1,pfas:1,solvants:1,microplastiques:1}}))};
const dp=L.compile(L.prepare(S.compileScene(dense)),3),markers=dp.draws.filter(d=>d.sprite?.startsWith('symbol/'));for(let i=0;i<markers.length;i++)for(let j=i+1;j<markers.length;j++){const a=markers[i],b=markers[j];assert.ok(Math.abs(a.x-b.x)>=24*(a.scale+b.scale)||Math.abs(a.y-b.y)>=15*(a.scale+b.scale));}assert.ok(markers.length>0&&markers.length<45);
console.log('OK fusion : diagonales, trous, variantes, raréfaction, collisions LOD3, filtres, mode cartographique, conservation des groupes/données, atlas.');
