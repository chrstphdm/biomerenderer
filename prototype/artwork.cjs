/* BiomeRenderer V4 — pure isometric SVG presentation. No simulation or state mutation. */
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

  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const poly = (pts,fill,stroke='none',sw=1) => `<polygon points="${pts.map(p=>p.join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="miter"/>`;
  const path = (d,fill,stroke='none',sw=1)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="miter" stroke-linecap="square"/>`;
  const rect=(x,y,w,h,fill,stroke='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}"/>`;
  const text=(x,y,v,size=9,fill='#253243',anchor='middle')=>`<text x="${x}" y="${y}" font-family="monospace" font-size="${size}" font-weight="700" text-anchor="${anchor}" fill="${fill}">${esc(v)}</text>`;
  const group=(x,y,content)=>`<g transform="translate(${x} ${y})">${content}</g>`;
  const key=(x,y)=>`${x},${y}`;
  function hash(x,y,seed){
    let n=Math.imul(x+31,374761393)^Math.imul(y+71,668265263)^Math.imul(seed,1274126177);
    n=Math.imul(n^(n>>>13),1274126177);
    return (n^(n>>>16))>>>0;
  }

  function agentIcon(type){
    switch(type){
      case 'bacteries': return path('M-7 0 H-5 V-2 H-2 V-4 H2 V-2 H5 V1 H2 V3 H-2 V5 H-5 V3 H-7Z','#49d3a5','#1f7f64') + rect(-1,-1,2,2,'#d7fff4');
      case 'champignons': return rect(-1,-4,2,9,'#d8bea1','#8c6d52') + path('M-8 -4 H-5 V-7 H5 V-5 H8 V-1 H-8Z','#ba8f67','#7b553e') + rect(-4,-5,2,1,'#f8e4c9') + rect(2,-5,2,1,'#f8e4c9');
      case 'plantes': return rect(-1,0,2,6,'#6a9e3d') + path('M0 -8 H3 V-5 H6 V-1 H3 V2 H0 V0 H-3 V-3 H-6 V-7 H-3 V-9 H0Z','#7ed05d','#4e8f37');
    }
    return '';
  }

  function shadow(x,y,w){ return group(x,y,poly([[-w,0],[0,-4],[w,0],[0,4]],'#243b2b').replace('/>',' opacity=".20"/>')); }
  function grass(x,y,flower=false){ return group(x,y,path('M-6 2 V-2 H-4 V0 H-2 V-7 H0 V-1 H2 V-4 H4 V2Z','#527d35')+path('M-2 -6 H0 V0 H2 V2 H-2Z','#c3db75')+(flower?rect(-1,-10,3,3,'#fff0af')+rect(0,-9,1,1,'#e3a34e'):'')); }
  function rock(x,y){ return group(x,y,shadow(1,3,8)+path('M-8 1 V-3 H-5 V-6 H2 V-8 H6 V-4 H9 V2 H5 V5 H-5 V3Z','#66736a','#43564a')+path('M-7 -3 H-5 V-6 H2 V-8 H6 V-4 H3 V-1 H-5Z','#b5bdb0')+path('M2 -1 H8 V2 H5 V5 H2Z','#858f83')); }
  function pine(x,y){ return group(x,y,shadow(1,5,14)+rect(-3,-8,6,15,'#64452f','#493b2d')+rect(-2,-7,2,12,'#ba8750')+path('M0 -43 H3 V-38 H6 V-32 H9 V-27 H6 V-24 H11 V-19 H14 V-15 H10 V-11 H16 V-6 H12 V-3 H-12 V-5 H-16 V-10 H-10 V-14 H-13 V-18 H-8 V-23 H-5 V-27 H-9 V-30 H-5 V-36 H-2 V-43Z','#285c3d','#214732')+path('M0 -42 H2 V-36 H5 V-31 H7 V-28 H-3 V-25 H3 V-21 H7 V-17 H-6 V-14 H3 V-10 H9 V-7 H-13 V-10 H-8 V-17 H-10 V-19 H-5 V-25 H-7 V-29 H-4 V-35 H-1Z','#4a9150')+path('M-1 -39 H1 V-32 H4 V-30 H-4 V-32 H-1Z M-5 -23 H-2 V-18 H2 V-16 H-8 V-18 H-5Z M-8 -12 H-4 V-8 H0 V-6 H-12 V-8 H-8Z','#83b95b')); }
  function oak(x,y){ return group(x,y,shadow(3,5,17)+rect(-4,-13,8,19,'#785133','#4e392b')+rect(-3,-10,3,15,'#b68a50')+path('M-5 -19 H-13 V-24 H-17 V-32 H-13 V-38 H-6 V-42 H6 V-39 H12 V-35 H17 V-25 H14 V-19 H7 V-15 H-6Z','#376c39','#284b31')+path('M-13 -32 H-9 V-37 H-4 V-41 H6 V-38 H11 V-32 H14 V-28 H8 V-24 H-4 V-22 H-12 V-26 H-15 V-30Z','#65a64a')+path('M-10 -33 H-6 V-37 H1 V-39 H5 V-35 H9 V-31 H2 V-28 H-8 V-30 H-10Z','#9bc75c')+path('M5 -26 H10 V-28 H14 V-24 H12 V-20 H6 V-17 H-2 V-20 H5Z','#498b42')); }
  function wheat(x,y){ return group(x,y,rect(-1,-11,2,15,'#8a6c38')+rect(-2,-16,3,7,'#dca33b')+rect(-4,-13,3,4,'#f5cb59')+rect(1,-11,3,4,'#edb746')+rect(-1,-16,2,3,'#ffe28a')+rect(-1,-8,2,10,'#d7a747')); }

  function terrainTexture(type,n,compact,highlight){
    const water=type==='mer'||type==='lac'; let s='';
    for(let i=0;i<8;i++){
      const h=hash(i,n,17),x=(h%43)-21,y=((h>>>8)%19)-9;
      if(Math.abs(x)/32+Math.abs(y)/16>.77) continue;
      const col=water?(i%2?'#ffffff':'#184c74'):type==='champ'?'#835b38':type==='sol'?'#805d42':'#4e7839';
      s+=rect(x,y,2+(h%3),1+(i%2),col).replace('/>',' opacity=".22"/>');
    }
    if(type==='champ'){
      s+=path('M-23 0 L0 -11 M-15 5 L8 -6 M-7 9 L16 -2 M2 13 L25 2','none','#93633c',2)+path('M-22 2 L1 -9 M-14 7 L9 -4 M-6 11 L17 0','none','#d5a866',1);
      if(!compact) for(const [x,y] of [[-13,1],[-5,-3],[3,-7],[-5,7],[3,3],[11,-1],[11,8],[19,4]]) s+=wheat(x,y);
    } else if(type==='prairie'){
      s+=grass(-14,1,n%5===0)+grass(12,-2,n%4===0); if(!compact) s+=n%6===0?rock(2,4):grass(2,7,n%3===0);
    } else if(type==='foret'){
      s+=grass(-16,2)+grass(14,5); if(!compact) s+=n%4===0?rock(0,2):n%3===0?oak(0,2):pine(0,2);
    } else if(water){
      const c=type==='mer'?'#75c2e0':'#b0e3de'; s+=path('M-20 -1 H-14 V-3 H-9 V-1 H-5 M4 7 H9 V5 H15 V7 H19','none',c,1.5);
      if(n%3===0) s+=path('M-8 -8 H0 V-10 H6','none','#d6f5f0',1.5);
      if(type==='lac'&&!compact&&n%4===0) s+=group(-3,1,path('M-8 -1 H-4 V-4 H3 V-2 H8 V2 H3 V5 H-4 V3 H-8Z','#609d47','#3c7941')+path('M0 0 L6 -2','none','#b8d26c',1));
    } else if(!compact && n%3===0) s+=rock(3,1);

    if(highlight){
      s += path('M-10 7 H-4 V3 H0 V1 H4 V-3 H8','none','#d9fff2',2);
      s += path('M-2 5 H2 V1 H5','none','#6ce4bf',1.5);
    }
    return s;
  }

  function pollutantSprite(type){
    let sprite='';
    switch(type){
      case 'microplastiques':
        sprite = rect(-4,-4,5,4,'#e780b7','#8e456e')+rect(1,-2,4,3,'#90d9e3','#4c8b9b')+rect(-7,2,3,2,'#f2e7d4','#a6a391')+rect(3,3,3,2,'#ef8ebe','#8e456e');
        break;
      case 'hydrocarbures':
        sprite = path('M-9 0 H-6 V-3 H-2 V-5 H4 V-3 H8 V1 H4 V4 H-3 V2 H-8Z','#272e3b','#1b202b')+path('M-4 0 H1 V-2 H5','none','#6b648e',1.5);
        break;
      case 'metaux':
        sprite = path('M-6 1 V-3 H-2 V-5 H3 V-2 H6 V2 H2 V4 H-4 V2Z','#8997a7','#485b6e')+path('M-5 -2 H-2 V-5 H2 V-2 H5','none','#e7eef5',1);
        break;
      case 'solvants':
        sprite = path('M-8 0 H-5 V-3 H-2 V-5 H4 V-3 H7 V1 H4 V4 H-3 V2 H-7Z','#a85ce0','#703a99')+rect(-1,-3,2,2,'#f3d0ff');
        break;
      case 'pfas':
        sprite = path('M-7 -1 H-4 V-4 H1 V-2 H6 V2 H3 V5 H-3 V3 H-7Z','#b0ece1','#4a9b9e')+rect(-2,-2,3,2,'#f3fff8');
        break;
    }
    return sprite;
  }
  const assets={};
  const top=[[0,-16],[32,0],[0,16],[-32,0]];
  for(const [type,b] of Object.entries(biomes)){
    for(let n=0;n<4;n++)for(let edges=0;edges<4;edges++)for(let grid=0;grid<2;grid++){
      let g='';if(edges&1)g+=poly([[-32,0],[0,16],[0,31],[-32,15]],b.left,b.line);if(edges&2)g+=poly([[0,16],[32,0],[32,15],[0,31]],b.right,b.line);
      g+=poly(top,b.tones[n],grid?b.line:b.tones[n]);if(grid)g+=path('M-31 0 L0 -15 L31 0','none','#fff',1).replace('/>',' opacity=".14"/>');
      assets[`ground/${type}/${n}/${edges}/${grid}`]=g;
    }
    for(let n=0;n<97;n++)for(let compact=0;compact<2;compact++)assets[`decor/${type}/${n}/${compact}`]=terrainTexture(type,n,!!compact,false);
  }
  // Edge tiles are composed independently at runtime, avoiding a combinatorial
  // atlas of full neighbour configurations. Geometry is in tile-local (u,v).
  const water=t=>t==='mer'||t==='lac';
  const project=(u,v)=>[Math.round((u-v)*32),Math.round((u+v-1)*16)];
  const edgePoint=(dir,t,depth)=>{
    const coords=[[depth,t],[t,depth],[1-depth,t],[t,1-depth]][dir];
    return project(...coords);
  };
  const blend=(a,b,k)=>'#'+a.slice(1).match(/../g).map((v,i)=>Math.round(parseInt(v,16)*(1-k)+parseInt(b.slice(1+i*2,3+i*2),16)*k).toString(16).padStart(2,'0')).join('');
  const profiles=[[0,2,2,3,2,4,3,2,0],[0,2,3,2,4,3,2,2,0],[0,3,2,4,3,2,3,2,0]];
  function strip(dir,profile,factor,fill,from=0){
    const inner=profile.map((d,i)=>edgePoint(dir,i/8,Math.min(d*factor/16,i/8,(8-i)/8,.34)));
    const outer=profile.map((d,i)=>edgePoint(dir,i/8,Math.min(d*from/16,i/8,(8-i)/8,.34))).reverse();
    return poly([...inner,...outer],fill);
  }
  for(const [type,b] of Object.entries(biomes))for(const [other,nb] of Object.entries(biomes)){
    if(type===other)continue;
    for(let dir=0;dir<4;dir++)for(let variant=0;variant<3;variant++){
      const profile=profiles[variant];let art='';
      if(water(type)!==water(other)){
        if(water(type)){
          art+=strip(dir,profile,1.35,blend(b.top,'#8bd2cc',.48));
          art+=strip(dir,profile,.58,blend(b.top,'#a8ddcf',.73));
          for(const [start,end] of [[1,2],[4,6]]){
            const pts=[];for(let i=start;i<=end;i++)pts.push(edgePoint(dir,i/8,Math.min(profile[i]*.32/16,i/8,(8-i)/8)));
            art+=path('M'+pts.map(q=>q.join(' ')).join(' L'),'none','#d2f3e5',1);
          }
        }else{
          const sand=type==='sol'?'#d1ae77':'#d7bd85';
          art+=strip(dir,profile,1.20,blend(b.top,sand,.58));
          art+=strip(dir,profile,.58,sand);
        }
      }else{
        // Both sides use the same midpoint shade at the shared boundary.
        const middle=blend(b.top,nb.top,.5);
        art+=strip(dir,profile,1.1,blend(b.top,nb.top,.23));
        art+=strip(dir,profile,.53,middle);
      }
      assets[`transition/${type}/${other}/${dir}/${variant}`]=art;
    }
  }
  // White masks, tinted by either backend. Equal-width strips in tile coordinates.
  for(let n=1;n<=5;n++)for(let i=0;i<n;i++)assets[`tint/${n}/${i}`]=poly([project(i/n,0),project((i+1)/n,0),project((i+1)/n,1),project(i/n,1)],'#ffffff');
  assets['grid/overlay']=poly(top,'none','#293e35',.8).replace('/>',' opacity=".35"/>');
  for(const [t,p] of Object.entries(pollutants)){
    const c=p.color;assets[`unit/${t}`]=poly([[-5,0],[0,3],[0,7],[-5,4]],c,'#273445',.7)+poly([[0,3],[5,0],[5,4],[0,7]],c,'#273445',.7)+poly([[0,-3],[5,0],[0,3],[-5,0]],c,'#273445',.7);
    assets[`pollutant/${t}`]=pollutantSprite(t);
  }
  // Pictograms, not literal contaminant morphology.
  const puddle='M-18 1 H-15 V-4 H-9 V-8 H3 V-6 H10 V-3 H17 V0 H19 V4 H12 V7 H4 V9 H-7 V6 H-14 V4 H-18Z';
  assets['symbol/microplastiques']=path('M-16 -4 L-5 -10 L9 -4 L11 4 L-1 10 L-15 4Z','#a63f81','#633253',1.2)+path('M-15 -4 L-5 -9 L8 -4 L-1 1Z','#f4a7d4')+path('M-12 -1 L-3 3 L-3 7 L-12 3Z','#f7e2ee')+path('M3 -6 L12 -11 L20 -7 L21 -3 L11 3 L7 1Z','#75bcd0','#31586a',1.2)+path('M6 -6 L12 -9 L18 -6 L11 -2Z','#dbf8fc')+path('M17 -9 L20 -11 L23 -9 L23 -6 L20 -5Z','#f0f3db','#31586a')+rect(11,7,5,3,'#f3a5cc','#633253');
  assets['symbol/hydrocarbures']=path(puddle,'#232631','#171a25',1.2)+path('M-14 0 H-9 V-4 H0 V-5 H8 M-8 5 H0 V2 H12 V0 H16','none','#8978b8',2)+path('M-11 0 H-4 V-3 H3 M2 5 H8 V3 H13','none','#5eacaa',1.5)+path('M-4 -1 H2 V-3 H7','none','#c99c68',1.2);
  assets['symbol/metaux']=path(puddle,'#78879b','#354456',1.2)+path('M-15 -1 H-10 V-5 H2 V-6 H8 V-3 H15 V1 H8 V4 H-1 V6 H-8 V3 H-15Z','#d4e0ea')+path('M-12 -1 H-5 V-4 H3 M-3 3 H4 V1 H11','none','#ffffff',2)+path('M3 6 H11 V4 H16','none','#43586d',2)+rect(18,-6,4,3,'#ebf3f5','#657487');
  assets['symbol/solvants']=path(puddle,'#9b4ac9','#63368b',1.1)+path('M-13 3 H-6 V6 H4 V3 H10','none','#e1b5f7',1.5)+path('M-16 -5 L-9 -11 L4 -8 L7 -2 L-2 5 L-15 1Z','#7656a0','#3d3158',1.2)+path('M-15 -5 L-9 -10 L3 -7 L-4 -2Z','#d3c3e3')+path('M-12 -3 L-4 0 L-4 3 L-12 0Z','#eee5ed')+path('M4 -7 L8 -9 L12 -7 L12 -3 L8 -1 L6 -2Z','#d4c8db','#4d3d67')+rect(11,1,3,2,'#ead0ff');
  assets['symbol/pfas']=path('M-19 2 H-15 V-3 H-9 V-7 H-2 V-9 H6 V-5 H12 V-2 H17 V4 H11 V8 H2 V6 H-7 V8 H-14 V5 H-19Z','#8bd2d2','#488d99',1.2)+path('M-15 0 H-10 V-4 H-5 V-1 H0 V-5 H5 V-2 H11 V2 H6 V5 H0 V2 H-5 V5 H-10 V3 H-15Z','#dcfff4')+rect(-12,-7,4,3,'#edfff8','#68b9bf')+rect(14,-6,4,3,'#edfff8','#68b9bf')+rect(13,8,3,2,'#d7fff4');
  // Raster bands of a local scalar field, clipped to each active tile.
  const sources=[[0,0],[-1,0],[1,0],[0,-1],[0,1]];
  for(let level=0;level<4;level++)for(let mask=1;mask<32;mask++){
    const bands=Array.from({length:8},()=>[]), radius=[1.04,1.12,1.20,1.28][level],step=level<2?2:4;
    for(let py=-16;py<16;py+=step)for(let px=-32;px<32;px+=step){
      const a=(px+step/2)/32,b=(py+step/2)/16,u=(b+a)/2,v=(b-a)/2;
      if(Math.abs(u)>.5+step/32||Math.abs(v)>.5+step/32)continue;
      let distance=Infinity;for(let i=0;i<5;i++)if(mask&(1<<i))distance=Math.min(distance,Math.hypot(u-sources[i][0],v-sources[i][1]));
      const q=Math.max(0,Math.min(7,Math.round((1-distance/radius)*10)));if(q)bands[q].push(`M${px} ${py}h${step}v${step}h-${step}Z`);
    }
    assets[`zone/${level}/${mask}`]=`<defs><clipPath id="tile">${poly(top,'white')}</clipPath></defs><g clip-path="url(#tile)">${bands.map((b,i)=>b.length?`<path d="${b.join('')}" fill="white" opacity="${i/7}"/>`:'').join('')}</g>`;
  }
  // Independently drawn variants, selected deterministically by world coordinates.
  const bottle=path('M-16 -2 L-9 -7 L-3 -5 L-1 -8 L3 -6 L2 -2 L8 0 L8 4 L-3 10 L-15 5Z','#8cc8d8','#365b70',1.2)+path('M-14 -1 L-8 -5 L3 0 L-4 5Z','#e7fbff')+path('M-9 2 L-4 5 L2 2 L-3 -1Z','#dc7aaf')+rect(1,-8,3,3,'#f3d9ac','#365b70');
  assets['symbol/microplastiques/1']=group(-5,-1,bottle)+group(11,2,path('M-8 -5 L6 -8 L11 -1 L5 7 L-9 5Z','#e9a1ca','#7b3b64')+path('M-5 -3 L4 -5 L7 -1 L2 3 L-5 2Z','#fff2e4'));
  assets['symbol/microplastiques/2']=path('M-17 -5 L-6 -9 L8 -5 L12 2 L0 9 L-14 5Z','#e9a5d2','#803c65')+path('M-13 -4 L-6 -7 L5 -4 L-1 0Z','#fbe3ef')+group(13,-3,`<g transform="scale(.7)">${bottle}</g>`)+rect(-15,8,4,2,'#d7f0f3');
  const shapes=['M-22 0 H-15 V-5 H-5 V-9 H4 V-7 H12 V-4 H20 V2 H15 V6 H3 V9 H-9 V5 H-19 V3Z','M-20 -2 H-13 V-7 H-2 V-5 H7 V-8 H15 V-4 H21 V1 H16 V5 H6 V8 H-5 V5 H-15 V2 H-20Z'];
  for(let i=1;i<=2;i++){
    assets[`symbol/hydrocarbures/${i}`]=path(shapes[i-1],'#242733','#171b24',1.2)+path(i===1?'M-15 0 H-7 V-4 H5 V-6 H11 M-9 5 H1 V2 H13':'M-14 -1 H-5 V-4 H2 M1 5 H10 V1 H16','none','#8978b8',2)+path('M-10 1 H-2 V-2 H7 M3 6 H10 V3 H15','none','#63a8a0',1.5)+path('M-3 -4 H4','none','#d2aa70',1.5);
    assets[`symbol/metaux/${i}`]=path(shapes[i-1],'#75869b','#38495c',1.2)+path('M-14 -1 H-6 V-6 H3 V-3 H12 V0 H5 V4 H-8 V2 H-14Z','#e1e9ef')+path(i===1?'M-10 -2 H-4 V-5 H2 M5 4 H12 V1 H16':'M-12 0 H-5 V-3 H3 M0 6 H7 V3 H12','none','#ffffff',2)+rect(i===1?17:-20,-7,4,3,'#eef5f7','#718296');
  }
  assets['symbol/solvants/1']=path(puddle,'#9b4ac9','#63368b',1.1)+path('M-15 -4 L-15 -11 L-5 -16 L4 -12 L4 -3 L-5 2Z','#7961a3','#453456',1.2)+path('M-15 -11 L-5 -16 L4 -12 L-5 -7Z','#e0cbea')+path('M-11 -7 L-6 -5 V-1 L-11 -3Z','#f1e7f2')+rect(-5,-18,5,3,'#d4c8db','#4d3d67');
  assets['symbol/solvants/2']=path(shapes[1],'#a255cb','#63368b',1.1)+`<g transform="translate(1 -2) scale(-1 1)">${assets['symbol/solvants'].split('</g>')[0]}</g>`;
  const foam=positions=>positions.map(([x,y,r])=>group(x,y,path(`M${-r} -1 H${-r+2} V${-r+1} H2 V${-r+3} H${r} V2 H${r-2} V4 H${-r+2} V2 H${-r}Z`,'#8bd2d2','#488d99')+rect(-r+3,-r+2,Math.max(2,r),Math.max(2,r-2),'#e1fff6'))).join('');
  assets['symbol/pfas/1']=foam([[-13,0,6],[-4,-4,8],[7,-2,7],[15,3,5],[-5,6,5]])+rect(18,-7,3,2,'#e1fff6');
  assets['symbol/pfas/2']=foam([[-15,2,5],[-8,-5,7],[2,1,9],[12,-5,5],[15,6,5]])+rect(-17,-8,4,3,'#edfff8','#68b9bf');
  // Nonoverlapping quadrant masks sample a continuous field of adjacent centers.
  const qs=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for(let level=0;level<4;level++){
    const radius=[1.06,1.12,1.18,1.25][level],core=[.40,.46,.54,.60][level],step=level<2?2:4;
    function quadrant(q,mask,variant=0){const [dx,dy]=qs[q],src=[[0,0],[dx,0],[0,dy],[dx,dy]],bands=Array.from({length:9},()=>[]);
      for(let y=-16;y<16;y++)for(let x=-32;x<32;x++){
        const a=(x+.5)/32,b=(y+.5)/16,u=(b+a)/2,v=(b-a)/2;
        if(Math.abs(u)>.5||Math.abs(v)>.5||(u<0?-1:1)!==dx||(v<0?-1:1)!==dy)continue;
        const px=Math.floor(x/step)*step+step/2,py=Math.floor(y/step)*step+step/2,su=(py/16+px/32)/2,sv=(py/16-px/32)/2;
        let d=Infinity;for(let i=0;i<4;i++)if(mask&(1<<i))d=Math.min(d,Math.hypot(su-src[i][0],sv-src[i][1]));
        // Interior-only perturbation; zero at quadrant and tile boundaries.
        const u0=Math.min(.5,Math.abs(su)),v0=Math.min(.5,Math.abs(sv));
        const ripple=variant?.13*Math.sin(u0*2*Math.PI)*Math.sin(v0*2*Math.PI)*Math.sin((su+sv)*7+q):0;
        const w=Math.max(0,Math.min(1,(radius-d+ripple)/(radius-core))),k=Math.round((w*w*(3-2*w))*8);
        if(k)bands[k].push(`M${x} ${y}h1v1h-1Z`);
      }
      return bands.map((b,i)=>b.length?`<path d="${b.join('')}" fill="white" opacity="${i/8}"/>`:'').join('');
    }
    let full='';for(let q=0;q<4;q++)for(let mask=1;mask<16;mask++){const svg=quadrant(q,mask);assets[`zone/${level}/f${q}/${mask}`]=svg;if(mask===15)full+=svg;else assets[`zone/${level}/f${q}/${mask}/organic`]=quadrant(q,mask,1);}
    assets[`zone/${level}/solid`]=full;
  }
  // The footprint is centered on the ground contact (0,0). A unit is 8 px high.
  const shade=(hex,k)=>'#'+hex.slice(1).match(/../g).map(v=>Math.max(0,Math.min(255,Math.round(parseInt(v,16)*k))).toString(16).padStart(2,'0')).join('');
  assets['stack/shadow']=poly([[-12,0],[0,-6],[12,0],[0,6]],'#25313b').replace('/>',' opacity=".28"/>');
  for(const [t,p] of Object.entries(pollutants))for(let levels=1;levels<=8;levels++)for(const mode of ['blocks','volume'])for(const width of [10,9,8,6]){
    const c=p.color, left=shade(c,.78), right=shade(c,.57), cap=shade(c,1.12), stroke=shade(c,.37), h=levels*8, w=width, v=w/2;
    let art=poly([[-w,0],[0,v],[0,v-h],[-w,-h]],left,stroke)+poly([[0,v],[w,0],[w,-h],[0,v-h]],right,stroke);
    if(mode==='blocks')for(let l=1;l<levels;l++){
      const y=-l*8;
      art+=path(`M${-w} ${y} L0 ${y+v} L${w} ${y}`,'none',stroke,1);
      art+=path(`M${1-w} ${y+1} L-1 ${y+v}`,'none',shade(c,.98),.75);
    }
    art+=poly([[-w,-h],[0,-h-v],[w,-h],[0,v-h]],cap,stroke);
    art+=path(`M${2-w} ${-h} L0 ${-h-v+1} L${w-2} ${-h}`,'none',shade(c,1.35),1);
    art+=`<g transform="translate(0 ${-h-1}) scale(${w*.072})">${pollutantSprite(t)}</g>`;
    assets[`stack/${t}/${mode}/${levels}/${width}`]=art;
  }
  for(const t of Object.keys(agents))assets[`agent/${t}`]=agentIcon(t);
  assets['effect/hydrocarbures']=path('M-10 0 H-6 V-2 H1 V-4 H7 M-3 5 H4 V3 H10','none','#c9a0eb',1.5)+path('M-8 1 H-4 V-1 H3 M3 6 H8','none','#81d8c6',1);
  assets['effect/metaux']=path('M-8 -1 H-3 V-3 H2 M1 3 H6 V1 H10','none','#ffffff',2)+rect(-3,-5,2,2,'#ffffff');
  assets['effect/pfas']=rect(-8,-4,3,2,'#ffffff')+rect(2,-6,3,2,'#ffffff')+rect(7,2,4,2,'#eaffff');
  assets['highlight']=poly(top,'none','#d5fff2',2);
  assets['pulse']=poly(top,'none','#e9fff0',2);
  module.exports=assets;
})(globalThis);
