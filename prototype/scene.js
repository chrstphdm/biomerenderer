/* BiomeScene V5.3 — pure isometric composition. No simulation or state mutation. */
(function(root){
  'use strict';
  const biomes = {
    prairie: {top:'#8cba50',tones:['#8cba50','#94c354','#86b34a','#9ac65b'],left:'#9a7148',right:'#785036',line:'#64863d',label:'Prairie'},
    champ:   {top:'#b78a4c',tones:['#b78a4c','#be9354','#b28648','#c39959'],left:'#a47548',right:'#7f5539',line:'#8d673d',label:'Champ'},
    foret:   {top:'#6c9c4a',tones:['#6c9c4a','#78a64f','#659744','#81ad55'],left:'#8d6948',right:'#674b37',line:'#51783a',label:'Forêt'},
    mer:     {top:'#287bad',tones:['#287bad','#2b81b4','#2675a8','#3287b8'],left:'#205d8b',right:'#19476f',line:'#226a99',label:'Mer'},
    lac:     {top:'#4aa8b2',tones:['#4aa8b2','#50afb6','#459eaa','#58b4ba'],left:'#367d8a',right:'#28616e',line:'#368f9c',label:'Lac'},
    sol:     {top:'#b78a61',tones:['#b78a61','#bd9067','#b0835d','#c4986d'],left:'#956747',right:'#734c37',line:'#98704e',label:'Sol nu'}
  };

  const pollutants = {
    microplastiques:{label:'Microplastiques',color:'#f38cc9'},
    hydrocarbures:  {label:'Hydrocarbures', color:'#30334a'},
    metaux:         {label:'Métaux lourds', color:'#a9b5c8'},
    solvants:       {label:'Solvants',      color:'#b66cf4'},
    pfas:           {label:'PFAS',          color:'#c4f9ef'}
  };

  const agents = {
    bacteries:  {label:'Bactéries', color:'#49d3a5'},
    champignons:{label:'Champignons', color:'#d2b38a'},
    plantes:    {label:'Plantes', color:'#79c95d'}
  };

  const key=(x,y)=>`${x},${y}`;
  function hash(x,y,seed){
    let n=Math.imul(x+31,374761393)^Math.imul(y+71,668265263)^Math.imul(seed,1274126177);
    n=Math.imul(n^(n>>>13),1274126177);
    return (n^(n>>>16))>>>0;
  }

  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  function integer(v,name,min,max){if(!Number.isSafeInteger(v)||v<min||v>max)throw new TypeError(name+' : entier de '+min+' à '+max+' attendu');return v;}
  function object(v,name){if(!v||typeof v!=='object'||Array.isArray(v))throw new TypeError(name+' : objet attendu');return v;}
  function array(v,name){if(!Array.isArray(v))throw new TypeError(name+' : tableau attendu');return v;}
  const sources=[[0,0],[-1,0],[1,0],[0,-1],[0,1]];
  const quadrants=[[-1,-1],[1,-1],[1,1],[-1,1]];
  function displayCategories(options={}){
    const list=options.pollutantFilter??Object.keys(pollutants);
    if(!Array.isArray(list)||list.some(t=>!own(pollutants,t)))throw new Error('pollutantFilter : tableau de catégories connues');
    return new Set(Object.keys(pollutants).filter(t=>list.includes(t)));
  }
  function symbolName(t,x,y,seed=1){const n=hash(x,y,seed+Object.keys(pollutants).indexOf(t)*71)%3;return `symbol/${t}${n?'/'+n:''}`;}
  // Thinning applies only to the pictograms of connected liquid surfaces, not data.
  function liquidAnchors(cells,visible){
    const selected=new Set();
    for(const t of ['hydrocarbures','metaux']){if(!visible.has(t))continue;
      const remaining=new Map([...cells.values()].filter(c=>c.pollutants[t]>0).map(c=>[key(c.x,c.y),c]));
      while(remaining.size){const first=remaining.values().next().value, queue=[first], component=new Map([[key(first.x,first.y),first]]);remaining.delete(key(first.x,first.y));
        for(let i=0;i<queue.length;i++){const c=queue[i];for(const [dx,dy] of sources.slice(1)){const k=key(c.x+dx,c.y+dy),n=remaining.get(k);if(n){remaining.delete(k);component.set(k,n);queue.push(n);}}}
        const covered=new Set();for(const c of queue){const k=key(c.x,c.y);if(covered.has(k))continue;selected.add(t+':'+k);const near=[c],visited=new Set([k]);for(let i=0;i<near.length;i++){const n=near[i];covered.add(key(n.x,n.y));if(Math.abs(n.x-c.x)+Math.abs(n.y-c.y)>=2)continue;for(const [dx,dy] of sources.slice(1)){const nk=key(n.x+dx,n.y+dy);if(component.has(nk)&&!visited.has(nk)){visited.add(nk);near.push(component.get(nk));}}}}
      }
    }return selected;
  }
  function validateTint(options={}){
    const ranges=options.tintReferences??{};object(ranges,'tintReferences');
    for(const [t,n] of Object.entries(ranges))if(!own(pollutants,t)||!Number.isFinite(n)||n<=0)throw new Error('tintReferences : référence positive par catégorie connue');
    if(options.organicEdges!==undefined&&typeof options.organicEdges!=='boolean')throw new Error('organicEdges : booléen attendu');
    const floor=options.tintFloor??.25;if(!Number.isFinite(floor)||floor<0||floor>1)throw new Error('tintFloor : nombre entre 0 et 1');
  }
  function zones(hits,hitIndex,level,options={}){
    const opacity=options.tintOpacity??.72;if(options.surfaceTint==='off'||opacity===0)return [];
    const visible=displayCategories(options), output=[];
    for(const c of hits){
      const present=(t,dx,dy)=>hitIndex.get(key(c.x+dx,c.y+dy))?.pollutants[t]>0;
      for(const t of visible){
        const value=(dx,dy)=>hitIndex.get(key(c.x+dx,c.y+dy))?.pollutants[t]??0;
        const ref=options.tintReferences?.[t],floor=options.tintFloor??.25;
        const add=(name,offsets)=>{const max=Math.max(...offsets.map(([dx,dy])=>value(dx,dy)));const alpha=ref===undefined?opacity:opacity*(floor+(1-floor)*Math.min(1,max/ref));output.push({sprite:name,x:c.cx,y:c.cy,scale:1,tint:pollutants[t].color,alpha,cellX:c.x,cellY:c.y,category:t,visualOnly:true});};
        if(options.zoneFusion===false){let mask=0;sources.forEach(([dx,dy],i)=>{if(present(t,dx,dy))mask|=1<<i;});if(mask)add(`zone/${level}/${mask}`,sources);continue;}
        const masks=quadrants.map(([dx,dy])=>Number(present(t,0,0))|Number(present(t,dx,0))*2|Number(present(t,0,dy))*4|Number(present(t,dx,dy))*8);
        if(ref===undefined&&masks.every(m=>m===15)){add(`zone/${level}/solid`,sources);continue;}
        masks.forEach((mask,q)=>{if(mask){const [dx,dy]=quadrants[q];const organic=options.organicEdges===true&&mask!==15&&hash(c.x,c.y,q+73)%2===0;add(`zone/${level}/f${q}/${mask}${organic?'/organic':''}`,[[0,0],[dx,0],[0,dy],[dx,dy]]); }});
      }
    }return output;
  }
  function compileScene(scene={},options={}){
    object(scene,'scene');object(options,'options');validateTint(options);
    const biome=scene.biome??'prairie';if(!own(biomes,biome))throw new Error('Biome inconnu : '+biome);
    const seed=integer(scene.seed??1,'seed',-2147483648,2147483647);
    const mask=scene.shape;
    if(mask!==undefined){array(mask,'shape');if(!mask.length||mask.some(r=>typeof r!=='string'||!/^[01]+$/.test(r)||r.length!==mask[0].length))throw new Error('shape : lignes de 0 et 1 de longueur identique');}
    const width=integer(mask?mask[0].length:scene.width??5,'width',1,500),height=integer(mask?mask.length:scene.height??4,'height',1,500);
    if(mask&&((scene.width!==undefined&&scene.width!==width)||(scene.height!==undefined&&scene.height!==height)))throw new Error('Dimensions incompatibles avec shape');
    if(width*height>40000)throw new Error('Limite V5.6 : 40 000 cases dans le rectangle');
    const pollutionStyle=options.pollutionStyle??'zones';if(!['zones','stacks','map'].includes(pollutionStyle))throw new Error('pollutionStyle : zones, stacks ou map');
    const visible=displayCategories(options);if(options.zoneFusion!==undefined&&typeof options.zoneFusion!=='boolean')throw new Error('zoneFusion : booléen attendu');
    const tintMode=options.surfaceTint??'blend', tintOpacity=options.tintOpacity??.72;
    if(!['off','blend','segments'].includes(tintMode)||!Number.isFinite(tintOpacity)||tintOpacity<0||tintOpacity>1)throw new Error('Options de teinte invalides');
    const maxStacks=integer(options.maxStacks??4,'maxStacks',1,8);
    const mode=options.stackMode??'blocks';if(!['blocks','volume'].includes(mode))throw new Error('stackMode : blocks ou volume attendu');
    const cells=new Map();
    for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(!mask||mask[y][x]==='1')cells.set(key(x,y),{x,y,biome,pollutants:{},agents:[],decoration:'auto'});
    if(!cells.size)throw new Error('Terrain vide');
    // Optional ordered rectangular paint regions. Explicit cells override them.
    for(const region of array(scene.regions??[],'regions')){
      object(region,'region');const local=region.biome;
      if(!own(biomes,local))throw new Error('Biome inconnu : '+local);
      const x=integer(region.x,'region.x',0,width-1),y=integer(region.y,'region.y',0,height-1);
      const w=integer(region.width,'region.width',1,width-x),h=integer(region.height,'region.height',1,height-y);
      for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
        const c=cells.get(key(i,j));if(c)c.biome=local;
      }
    }
    const transitions=options.transitions??true;
    if(typeof transitions!=='boolean')throw new Error('transitions : booléen attendu');
    const seen=new Set();
    for(const input of array(scene.cells??[],'cells')){
      object(input,'cell');const k=key(integer(input.x,'x',0,width-1),integer(input.y,'y',0,height-1));
      if(!cells.has(k)||seen.has(k))throw new Error('Case absente ou répétée : '+k);seen.add(k);
      const p=object(input.pollutants??{},'pollutants'), list=array(input.agents??[],'agents');
      for(const [t,n] of Object.entries(p)){if(!own(pollutants,t))throw new Error('Sprite inconnu : '+t);integer(n,t,0,Number.MAX_SAFE_INTEGER);}
      for(const t of list)if(typeof t!=='string'||!own(agents,t))throw new Error('Sprite inconnu : '+t);
      const deco=input.decoration??'auto';if(!['auto','full','compact','none'].includes(deco))throw new Error('decoration inconnue');
      const local=input.biome??cells.get(k).biome;if(!own(biomes,local))throw new Error('Biome inconnu : '+local);
      if(input.effect!==undefined&&!['pulse','none'].includes(input.effect))throw new Error('Effet inconnu');
      cells.set(k,{x:input.x,y:input.y,biome:local,pollutants:{...p},agents:[...list],decoration:deco,highlight:input.highlight===true,effect:input.effect,label:input.label===undefined?'':String(input.label)});
    }
    const a=32,v=16,d=15,margin=18,ox=height*a+margin,oy=v+margin+Math.max(48,maxStacks*8+18);
    const ordered=[...cells.values()].sort((p,q)=>p.x+p.y-q.x-q.y||p.x-q.x);
    const ground=[],borders=[],tints=[],grids=[],shadows=[],objects=[],hits=[];
    let order=0;const liquid=options.zoneFusion===false?null:liquidAnchors(cells,visible);
    for(const c of ordered){
      const cx=ox+(c.x-c.y)*a,cy=oy+(c.x+c.y)*v,n=hash(c.x,c.y,seed)%97;
      const edges=(!cells.has(key(c.x,c.y+1))?1:0)|(!cells.has(key(c.x+1,c.y))?2:0);
      const entries=Object.keys(pollutants).filter(t=>visible.has(t)&&c.pollutants[t]>0).map(t=>[t,c.pollutants[t]]);
      const compact=c.decoration==='compact'||(c.decoration==='auto'&&(Object.values(c.pollutants).some(v=>v>0)||c.agents.length));
      const sprite=(name,x=0,y=0,scale=1,extra={})=>({sprite:name,x:cx+x,y:cy+y,scale,...extra});
      const label=(value,x,y,size,outline=true)=>({text:String(value),x:cx+x,y:cy+y,size,outline});
      // Sort complete objects by their ground contact, not their raised tops.
      const objectAt=(x,y,draws)=>objects.push({depth:cy+y,baseX:cx+x,order:order++,draws:draws.map(d=>({...d,depth:cy+y,cellX:c.x,cellY:c.y}))});
      ground.push(sprite(`ground/${c.biome}/${n%4}/${edges}/${transitions||options.grid===false?0:1}`));
      if(transitions){
        const neighbors=[[-1,0],[0,-1],[1,0],[0,1]];
        neighbors.forEach(([dx,dy],dir)=>{
          const nx=c.x+dx,ny=c.y+dy,other=cells.get(key(nx,ny));
          if(!other||other.biome===c.biome)return;
          // Shared edge hash: identical profile on either side of the border.
          const variant=hash(Math.min(c.x,nx),Math.min(c.y,ny),seed+(dx!==0?173:379))%3;
          borders.push(sprite(`transition/${c.biome}/${other.biome}/${dir}/${variant}`,0,0,1,{cellX:c.x,cellY:c.y,edge:dir}));
        });
        if(options.grid!==false)grids.push(sprite('grid/overlay'));
      }
      if(pollutionStyle==='stacks'&&entries.length&&tintMode!=='off'&&tintOpacity>0){
        const colors=entries.map(([t])=>pollutants[t].color);
        if(tintMode==='segments')colors.forEach((color,i)=>tints.push(sprite(`tint/${colors.length}/${i}`,0,0,1,{tint:color,alpha:tintOpacity,cellX:c.x,cellY:c.y})));
        else {const rgb=[1,3,5].map(k=>Math.round(colors.reduce((a,c)=>a+parseInt(c.slice(k,k+2),16),0)/colors.length));const color='#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');tints.push(sprite('tint/1/0',0,0,1,{tint:color,alpha:tintOpacity,cellX:c.x,cellY:c.y}));}
      }
      if(c.decoration!=='none'&&pollutionStyle!=='map'){
        const decor=sprite(`decor/${c.biome}/${n}/${compact?1:0}`,0,0,1,{cellX:c.x,cellY:c.y});
        if(compact)ground.push(decor);else objectAt(0,2,[decor]);
      }
      if(c.highlight)ground.push(sprite('highlight'));
      if(c.effect==='pulse')ground.push(sprite('pulse',0,0,1,{alpha:.9,pulse:options.animate===true}));
      const slotsByCount={1:[[0,-1]],2:[[-12,0],[12,0]],3:[[0,-7],[-12,4],[12,4]],4:[[0,-8],[-13,0],[13,0],[0,8]],5:[[0,-8],[-12,-3],[12,-3],[-7,5],[7,5]]};
      const width=entries.length<=1?10:entries.length<=2?9:entries.length===3?8:6;
      entries.forEach(([t,value],i)=>{
        const [x,y]=slotsByCount[entries.length][i],levels=Math.min(value,maxStacks),z=levels*8;
        if(pollutionStyle==='map')return;
        if(pollutionStyle==='zones'){if(liquid&&['hydrocarbures','metaux'].includes(t)&&!liquid.has(t+':'+key(c.x,c.y))&&options.labels!==true)return;const scale=entries.length===1?1:entries.length===2?.73:.55;const draws=[sprite(symbolName(t,c.x,c.y,seed),x,y,scale,{value,category:t})];if(options.labels===true)draws.push(label(value,x,y-12*scale,8));objectAt(x,y,draws);return;}
        if(options.shadows!==false)shadows.push(sprite('stack/shadow',x+2,y+2,width/10));
        const draws=[sprite(`stack/${t}/${mode}/${levels}/${width}`,x,y,1,{z,value,category:t})];
        if(options.labels===true||value>maxStacks)draws.push(label(value,x,y-z-6,entries.length>=4?8:10));
        objectAt(x,y,draws);
      });
      const types=pollutionStyle==='map'?[]:[...new Set(c.agents)];types.forEach((t,i)=>{
        const count=c.agents.filter(a=>a===t).length,x=(i-(types.length-1)/2)*10,y=entries.length?11:5;
        const draws=[sprite(`agent/${t}`,x,y,entries.length?.78:1)];if(count>1)draws.push(label(count,x+6,y+4,7,false));
        objectAt(x,y,draws);
      });
      hits.push({x:c.x,y:c.y,cx,cy,biome:c.biome,pollutants:c.pollutants,agents:c.agents,label:c.label??''});
    }
    objects.sort((a,b)=>a.depth-b.depth||a.baseX-b.baseX||a.order-b.order);
    // Ground decals must not be hidden by later adjacent tile strokes.
    const base=ground.filter(d=>d.sprite.startsWith('ground/')), decals=ground.filter(d=>!d.sprite.startsWith('ground/'));
    const hitIndex=new Map(hits.map(h=>[key(h.x,h.y),h]));if(pollutionStyle!=='stacks')for(const d of zones(hits,hitIndex,0,options))tints.push(d);
    return {pollutionStyle,seed,width:(width+height)*a+2*margin,height:(width+height)*v+oy+d+margin,draws:base.concat(borders,tints,grids,decals,shadows,objects.flatMap(o=>o.draws)),hits,hitIndex,origin:{x:ox,y:oy},label:String(scene.label??biomes[biome].label)};
  }

  function pickCell(plan,x,y){if(plan.hitIndex&&plan.origin){const u=(x-plan.origin.x)/32,v=(y-plan.origin.y)/16;const ix=Math.round((v+u)/2),iy=Math.round((v-u)/2);let best=null;for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){const h=plan.hitIndex.get(key(i,j));if(h&&Math.abs(x-h.cx)/32+Math.abs(y-h.cy)/16<=1&&(!best||h.x+h.y>best.x+best.y||h.x+h.y===best.x+best.y&&h.x>best.x))best=h;}return best;}for(let i=plan.hits.length-1;i>=0;i--){const h=plan.hits[i];if(Math.abs(x-h.cx)/32+Math.abs(y-h.cy)/16<=1)return h;}return null;}
  const catalog=Object.freeze({biomes:Object.freeze(Object.fromEntries(Object.entries(biomes).map(([k,v])=>[k,v.label]))),pollutants:Object.freeze(Object.fromEntries(Object.entries(pollutants).map(([k,v])=>[k,v.label]))),agents:Object.freeze(Object.fromEntries(Object.entries(agents).map(([k,v])=>[k,v.label])))});
  const api=Object.freeze({compileScene,pickCell,catalog,zones,displayCategories,symbolName});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BiomeScene=api;
})(globalThis);
