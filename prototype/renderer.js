/* PixiJS v8 backend. No business rules, no SVG runtime. */
(function(root){
'use strict';
const sceneAPI=typeof module!=='undefined'&&module.exports?require('./scene.js'):root.BiomeScene;
const atlas=typeof module!=='undefined'&&module.exports?require('./atlas.js'):root.BiomeAtlas;
const cameraAPI=typeof module!=='undefined'&&module.exports?require('./camera.js'):root.BiomeCamera;
const lod=typeof module!=='undefined'&&module.exports?require('./lod.js'):root.BiomeLOD;
const spatial=typeof module!=='undefined'&&module.exports?require('./spatial.js'):root.BiomeSpatial;
const F=typeof module!=='undefined'&&module.exports?require('./effects.js'):root.BiomeEffects;
function loadImage(src){return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('Impossible de charger une texture'));image.src=src;});}
class BiomeRenderer {
  static catalog=sceneAPI.catalog;
  static async create({container,PIXI=root.PIXI,background='#f5f0e7',camera={}}={}){
    if(!container)throw new Error('Conteneur HTML requis');
    if(!PIXI?.Application)throw new Error('PixiJS v8 non chargé');
    const self=new BiomeRenderer();self.PIXI=PIXI;self.container=container;self.camera=new cameraAPI.Camera(camera);
    self.app=new PIXI.Application();
    await self.app.init({width:Math.max(1,container.clientWidth),height:Math.max(1,container.clientHeight),background,preference:'webgl',antialias:false,resolution:Math.min(root.devicePixelRatio||1,2),autoDensity:true,autoStart:false});
    try{
      self.base=await Promise.all(atlas.pages.map(async src=>{const t=PIXI.Texture.from(await loadImage(src));t.source.scaleMode='nearest';return t;}));
      self.textures=new Map();self.world=new PIXI.Container();self.app.stage.addChild(self.world);self.pulses=[];
      container.appendChild(self.app.canvas);self.app.canvas.setAttribute('role','img');self.app.canvas.style.display='block';
      self.listeners=new Map();self.on('cellHover',c=>{if(F.hover(self,c)){self.drawHover();self.app.render();}});
      self.camera.resize(self.app.screen.width,self.app.screen.height);
      self.detachNavigation=cameraAPI.attachNavigation(self,self.app.canvas);
      self.observer=new ResizeObserver(()=>{if(self.destroyed)return;self.app.renderer.resize(Math.max(1,container.clientWidth),Math.max(1,container.clientHeight));self.camera.resize(self.app.screen.width,self.app.screen.height);self.cameraUpdated();});self.observer.observe(container);
      return self;
    }catch(error){self.destroy();throw error;}
  }
  texture(name){
    if(!this.textures.has(name)){
      const f=atlas.frames[name];if(!f)throw new Error('Sprite manquant : '+name);
      const [page,x,y,w,h]=f;this.textures.set(name,new this.PIXI.Texture({source:this.base[page].source,frame:new this.PIXI.Rectangle(x,y,w,h)}));
    }return this.textures.get(name);
  }
  setScene(scene,options={}){
    lod.validate(options);const started=performance.now();const plan=sceneAPI.compileScene(scene,options);this.compileMs=performance.now()-started;this.culling=options.culling!==false;
    lod.init(this,plan,options);this.camera.setWorld(plan.width,plan.height,options.keepCamera===true);this.cameraUpdated();return this;
  }
  applyPlan(plan,transition=false){
    const started=performance.now();cancelAnimationFrame(this.raf);this.clearPrevious();this.hoverCell=null;if(this.hoverItem)this.hoverItem.destroy();this.hoverItem=null;const ms=transition?F.duration(this.lodOptions):0;if(ms&&this.plan){this.previous={world:this.world,start:performance.now(),ms};}else this.world.destroy({children:true});this.world=new this.PIXI.Container();this.app.stage.addChild(this.world);if(this.previous)this.app.stage.addChild(this.previous.world);this.items=new Map();this.indices=[];this.plan=plan;this.app.canvas.setAttribute('aria-label',plan.label);this.planMs=performance.now()-started;return this;
  }
  makeItem(d){const P=this.PIXI;let item;if(d.sprite){item=new P.Sprite(this.texture(d.sprite));const f=atlas.frames[d.sprite];item.anchor.set(atlas.anchor[0]/f[3],atlas.anchor[1]/f[4]);item.scale.set(d.scale);item.alpha=d.alpha??1;if(d.tint)item.tint=d.tint;}else{item=new P.Text({text:d.text,style:{fontFamily:'monospace',fontSize:d.size,fontWeight:'bold',fill:'#ffffff',...(d.outline?{stroke:{color:'#253243',width:2}}:{})}});item.anchor.set(.5,.8);}item.position.set(d.x,d.y);return item;}
  cameraUpdated(){if(!this.basePlan)return;const start=performance.now();lod.refresh(this);const indices=spatial.query(this.plan,this.camera,this.culling);const visible=lod.visibleLabels({draws:indices.map(i=>this.plan.draws[i])},this.camera);const selected=indices.filter(i=>!this.plan.draws[i].screenSize||visible.has(this.plan.draws[i]));
    if(selected.length!==this.indices.length||selected.some((v,i)=>v!==this.indices[i])){const wanted=new Set(selected);for(const [i,item] of this.items)if(!wanted.has(i)){this.world.removeChild(item);item.destroy();this.items.delete(i);}this.world.removeChildren();for(const i of selected){if(!this.items.has(i))this.items.set(i,this.makeItem(this.plan.draws[i]));this.world.addChild(this.items.get(i));}this.indices=selected;}
    this.pulses=[];for(const i of selected){const d=this.plan.draws[i],item=this.items.get(i);if(d.screenSize)item.scale.set(1/this.camera.scale);if(d.pulse||d.ambient)this.pulses.push({item,d});}
    this.world.scale.set(this.camera.scale);this.world.position.set(this.camera.x,this.camera.y);if(this.previous){this.previous.world.scale.set(this.camera.scale);this.previous.world.position.set(this.camera.x,this.camera.y);}this.drawHover();this.app.render();this.renderMs=performance.now()-start;this.animate();this.emit('cameraChange',this.getCamera());}
  clearPrevious(){if(this.previous){this.previous.world.destroy({children:true});this.previous=null;}}
  drawHover(){if(this.hoverItem){this.hoverItem.destroy();this.hoverItem=null;}if(!this.hoverCell)return;const h=this.hoverCell;this.hoverItem=this.makeItem({sprite:'highlight',x:h.cx,y:h.cy,scale:1,alpha:1});this.world.addChild(this.hoverItem);}
  animate(){cancelAnimationFrame(this.raf);if(!this.pulses.length&&!this.previous)return;let last=-Infinity;const tick=t=>{if(this.destroyed)return;if(this.previous||t-last>=66){last=t;for(const {item,d} of this.pulses){const m=F.motion(d,t);item.alpha=m.alpha;item.position.set(d.x+m.dx,d.y+m.dy);}if(this.previous){const a=F.fade(this.previous.start,this.previous.ms,t);this.previous.world.alpha=a;if(a===0)this.clearPrevious();}this.app.render();}if(this.pulses.length||this.previous)this.raf=requestAnimationFrame(tick);};this.raf=requestAnimationFrame(tick);}
  getPerformance(){return {compileMs:this.compileMs??0,renderMs:this.renderMs??0,draws:this.plan?.draws.length??0,visible:this.indices?.length??0,textures:this.textures.size,culling:this.culling,backend:'PixiJS',renderer:this.app.renderer?.name??this.app.renderer?.constructor?.name??'inconnu'};}
  setCulling(enabled){this.culling=!!enabled;this.cameraUpdated();return this;}
  hit(e){if(!this.plan)return null;const r=this.app.canvas.getBoundingClientRect();const point=this.screenToWorld((e.clientX-r.left)*this.camera.width/r.width,(e.clientY-r.top)*this.camera.height/r.height);const h=sceneAPI.pickCell(this.plan,point.x,point.y);return lod.hit(this.plan,h);}
  on(name,callback){if(!this.listeners.has(name))this.listeners.set(name,new Set());this.listeners.get(name).add(callback);return ()=>this.listeners.get(name)?.delete(callback);}
  emit(name,data){for(const callback of this.listeners.get(name)??[])callback(data);}
  destroy(){if(this.destroyed)return;this.destroyed=true;cancelAnimationFrame(this.raf);this.observer?.disconnect();const canvas=this.app?.canvas;this.detachNavigation?.();this.listeners?.clear();this.app?.destroy({removeView:true},{children:true});for(const t of this.textures?.values()??[])t.destroy(false);for(const t of this.base??[])t.destroy(true);canvas?.remove();}
}
Object.assign(BiomeRenderer.prototype,cameraAPI.methods,lod.methods);
if(typeof module!=='undefined'&&module.exports)module.exports=BiomeRenderer;else root.BiomeRenderer=BiomeRenderer;
})(globalThis);
