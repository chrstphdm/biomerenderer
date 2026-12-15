/* V6.1: PixiJS backend with instance-local scene/LOD/effects dependencies. */
"use strict";
const root=globalThis;
const cameraAPI=require('./camera.js');
const createSpatial=require('./spatial.js');
const {createReusePool}=require('./reconcile.js');
const {loadAssetPage}=require('../frame-image.js');
module.exports=function createBackend(sceneAPI,lod,F,assets){
const spatial=createSpatial(assets);
class BiomeRenderer {
  static catalog=sceneAPI.catalog;
  static async create({container,PIXI=root.PIXI,background='#f5f0e7',camera={}}={}){
    if(!container)throw new Error('Conteneur HTML requis');
    if(!PIXI?.Application)throw new Error('PixiJS v8 non chargé');
    const self=new BiomeRenderer();self.PIXI=PIXI;self.container=container;self.camera=new cameraAPI.Camera(camera);
    self.app=new PIXI.Application();
    try{
      await self.app.init({width:Math.max(1,container.clientWidth),height:Math.max(1,container.clientHeight),background,preference:'webgl',antialias:false,resolution:Math.min(root.devicePixelRatio||1,2),autoDensity:true,autoStart:false});
      self.initialized=true;
      // Track each allocated texture before loading the next page, including failure cleanup.
      self.base=[];
      for(const page of assets.pages){const t=PIXI.Texture.from(await loadAssetPage(page));self.base.push(t);t.source.scaleMode='nearest';}
      self.textures=new Map();self.world=new PIXI.Container();self.app.stage.addChild(self.world);self.pulses=[];
      container.appendChild(self.app.canvas);self.app.canvas.setAttribute('role','img');self.app.canvas.style.display='block';
      self.listeners=new Map();self.on('cellHover',c=>{if(F.hover(self,c)){self.drawHover();self.app.render();}});
      self.camera.resize(self.app.screen.width,self.app.screen.height);
      self.detachNavigation=cameraAPI.attachNavigation(self,self.app.canvas);
      // Pixi restores its resources first. With autoStart off, static scenes need a new frame.
      const redraw=()=>{if(!self.destroyed&&self.plan)self.app.render();};
      self.app.canvas.addEventListener('webglcontextrestored',redraw);
      self.detachRestore=()=>self.app.canvas.removeEventListener('webglcontextrestored',redraw);
      self.observer=new ResizeObserver(()=>{if(self.destroyed)return;self.app.renderer.resize(Math.max(1,container.clientWidth),Math.max(1,container.clientHeight));self.camera.resize(self.app.screen.width,self.app.screen.height);self.cameraUpdated();});self.observer.observe(container);
      if(typeof root.matchMedia==='function'){
        const media=root.matchMedia('(prefers-reduced-motion: reduce)');
        const changed=()=>self.motionPreferenceChanged();
        if(typeof media.addEventListener==='function'){media.addEventListener('change',changed);self.detachMotion=()=>media.removeEventListener('change',changed);}
        else if(typeof media.addListener==='function'){media.addListener(changed);self.detachMotion=()=>media.removeListener(changed);}
      }
      return self;
    }catch(error){try{self.destroy();}catch{/* preserve original error */}throw error;}
  }
  texture(name){
    if(!this.textures.has(name)){
      const f=assets.resolve(name);
      const {page,x,y,width:w,height:h}=f;this.textures.set(name,new this.PIXI.Texture({source:this.base[page].source,frame:new this.PIXI.Rectangle(x,y,w,h)}));
    }return this.textures.get(name);
  }
  prepareScene(scene,options={}){
    lod.validate(options);const started=performance.now();const plan=sceneAPI.compileScene(scene,options);
    return {plan,compileMs:performance.now()-started};
  }
  applyScene(prepared,options={},reuse=false){
    const {plan,compileMs}=prepared;this.compileMs=compileMs;this.culling=options.culling!==false;
    this.patchLevel=reuse?this.lodLevel:undefined;this.reusePlan=reuse;
    if(!reuse)this.lastPatch=null;
    lod.init(this,plan,options);this.camera.setWorld(plan.width,plan.height,options.keepCamera===true);this.cameraUpdated();return this;
  }
  setScene(scene,options={}){return this.applyScene(this.prepareScene(scene,options),options);}
  applyPlan(plan,transition=false,reuse=false){
    const started=performance.now();cancelAnimationFrame(this.raf);this.clearPrevious();this.reusePool?.dispose();this.reusePool=null;
    this.hoverCell=null;if(this.hoverItem)this.hoverItem.destroy();this.hoverItem=null;
    if(reuse&&this.plan){
      this.reusePool=createReusePool(this.items,this.plan.draws);
      this.world.removeChildren();
    }else{
      const ms=transition?F.duration(this.lodOptions):0;
      if(ms&&this.plan){this.previous={world:this.world,start:performance.now(),ms};}else this.world.destroy({children:true});
      this.world=new this.PIXI.Container();this.app.stage.addChild(this.world);if(this.previous)this.app.stage.addChild(this.previous.world);
    }
    this.items=new Map();this.indices=[];this.plan=plan;this.app.canvas.setAttribute('aria-label',plan.label);this.planMs=performance.now()-started;return this;
  }
  makeItem(d){const P=this.PIXI;let item;if(d.sprite){item=new P.Sprite(this.texture(d.sprite));const f=assets.resolve(d.sprite);item.anchor.set(f.anchor.x/f.width,f.anchor.y/f.height);item.scale.set(d.scale/(f.density??1));item.alpha=d.alpha??1;if(d.tint)item.tint=d.tint;}else{item=new P.Text({text:d.text,style:{fontFamily:'monospace',fontSize:d.size,fontWeight:'bold',fill:'#ffffff',...(d.outline?{stroke:{color:'#253243',width:2}}:{})}});item.anchor.set(.5,.8);}item.position.set(d.x,d.y);return item;}
  cameraUpdated(){if(!this.basePlan)return;const start=performance.now();lod.refresh(this);const indices=spatial.query(this.plan,this.camera,this.culling);const visible=lod.visibleLabels({draws:indices.map(i=>this.plan.draws[i])},this.camera);const selected=indices.filter(i=>!this.plan.draws[i].screenSize||visible.has(this.plan.draws[i]));
    if(this.reusePool||selected.length!==this.indices.length||selected.some((v,i)=>v!==this.indices[i])){
      const pool=this.reusePool;let reused=0,created=0;const wanted=new Set(selected);
      for(const [i,item] of this.items)if(!wanted.has(i)){this.world.removeChild(item);item.destroy();this.items.delete(i);}
      this.world.removeChildren();
      try{
        for(const i of selected){
          if(!this.items.has(i)){
            const d=this.plan.draws[i];let item=pool?.take(d);
            if(item){reused++;item.alpha=d.alpha??1;item.position.set(d.x,d.y);}
            else{item=this.makeItem(d);created++;}
            this.items.set(i,item);
          }
          this.world.addChild(this.items.get(i));
        }
      }finally{
        if(pool){this.lastPatch={reused,created,discarded:pool.dispose()};this.reusePool=null;}
      }
      this.indices=selected;
    }
    this.pulses=[];for(const i of selected){const d=this.plan.draws[i],item=this.items.get(i);if(d.screenSize)item.scale.set(1/this.camera.scale);if(d.pulse||d.ambient)this.pulses.push({item,d});}
    this.world.scale.set(this.camera.scale);this.world.position.set(this.camera.x,this.camera.y);if(this.previous){this.previous.world.scale.set(this.camera.scale);this.previous.world.position.set(this.camera.x,this.camera.y);}this.drawHover();this.app.render();this.renderMs=performance.now()-start;this.animate();this.emit('cameraChange',this.getCamera());}
  clearPrevious(){if(this.previous){this.previous.world.destroy({children:true});this.previous=null;}}
  drawHover(){if(this.hoverItem){this.hoverItem.destroy();this.hoverItem=null;}if(!this.hoverCell)return;const h=this.hoverCell;this.hoverItem=this.makeItem({sprite:'highlight',x:h.cx,y:h.cy,scale:1,alpha:1});this.world.addChild(this.hoverItem);}
  motionPreferenceChanged(){
    if(this.destroyed||!this.plan)return;
    const base=this.lodCache.get(this.lodLevel);if(!base)return;
    // Keep view, source data, cached geometry, and last cell-patch statistics.
    const lastPatch=this.lastPatch,hover=this.hoverCell;
    this.applyPlan(F.decorate(base,this.lodOptions),false,false);
    this.lastPatch=lastPatch;
    if(hover)this.hoverCell=this.plan.hitIndex.get(`${hover.x},${hover.y}`)??null;
    this.cameraUpdated();
  }
  animate(){cancelAnimationFrame(this.raf);if(F.reduced()){
    this.clearPrevious();
    for(const {item,d} of this.pulses){item.alpha=d.alpha??1;item.position.set(d.x,d.y);}
    return;
  }if(!this.pulses.length&&!this.previous)return;let last=-Infinity;const tick=t=>{if(this.destroyed)return;if(this.previous||t-last>=66){last=t;for(const {item,d} of this.pulses){const m=F.motion(d,t);item.alpha=m.alpha;item.position.set(d.x+m.dx,d.y+m.dy);}if(this.previous){const a=F.fade(this.previous.start,this.previous.ms,t);this.previous.world.alpha=a;if(a===0)this.clearPrevious();}this.app.render();}if(this.pulses.length||this.previous)this.raf=requestAnimationFrame(tick);};this.raf=requestAnimationFrame(tick);}
  getPerformance(){return {lastPatch:this.lastPatch?{...this.lastPatch}:null,compileMs:this.compileMs??0,renderMs:this.renderMs??0,draws:this.plan?.draws.length??0,visible:this.indices?.length??0,textures:this.textures.size,culling:this.culling,backend:'PixiJS',renderer:this.app.renderer?.name??this.app.renderer?.constructor?.name??'inconnu'};}
  setCulling(enabled){this.culling=!!enabled;this.cameraUpdated();return this;}
  hit(e){if(!this.plan)return null;const r=this.app.canvas.getBoundingClientRect();const point=this.screenToWorld((e.clientX-r.left)*this.camera.width/r.width,(e.clientY-r.top)*this.camera.height/r.height);const h=sceneAPI.pickCell(this.plan,point.x,point.y);return lod.hit(this.plan,h);}
  on(name,callback){if(!this.listeners.has(name))this.listeners.set(name,new Set());this.listeners.get(name).add(callback);return ()=>this.listeners.get(name)?.delete(callback);}
  emit(name,data){for(const callback of this.listeners.get(name)??[])callback(data);}
  destroy(){
    if(this.destroyed)return;this.destroyed=true;let failure;
    const cleanup=fn=>{try{fn();}catch(error){failure??=error;}};
    cleanup(()=>cancelAnimationFrame(this.raf));cleanup(()=>this.observer?.disconnect());
    cleanup(()=>this.detachNavigation?.());cleanup(()=>this.detachMotion?.());cleanup(()=>this.detachRestore?.());
    this.detachNavigation=this.detachMotion=this.detachRestore=this.observer=null;
    this.listeners?.clear();
    cleanup(()=>this.reusePool?.dispose());this.reusePool=null;
    let canvas;cleanup(()=>{if(this.initialized||this.app?.renderer)canvas=this.app.canvas;});
    cleanup(()=>this.app?.destroy({removeView:true},{children:true}));
    for(const t of this.textures?.values()??[])cleanup(()=>t.destroy(false));
    for(const t of this.base??[])cleanup(()=>t.destroy(true));
    cleanup(()=>canvas?.remove());
    this.items?.clear();this.textures?.clear();this.lodCache?.clear();this.base=[];this.pulses=[];
    this.plan=this.basePlan=this.world=this.previous=this.hoverItem=this.hoverCell=this.app=this.container=null;
    if(failure)throw failure;
  }
}
Object.assign(BiomeRenderer.prototype,cameraAPI.methods,lod.methods);
return BiomeRenderer;
};
