/* Demo-only fallback: same atlas and draw plan, no GPU dependency. */
class PreviewCanvas {
  static async create({container,camera={}}){
    const self=new PreviewCanvas();self.container=container;self.camera=new BiomeCamera.Camera(camera);self.canvas=document.createElement('canvas');self.canvas.setAttribute('role','img');self.ctx=self.canvas.getContext('2d');self.listeners=new Map();self.on('cellHover',c=>{if(BiomeEffects.hover(self,c))self.paint(performance.now());});self.tintCache=new Map();
    self.images=await Promise.all(BiomeAtlas.pages.map(src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src;})));
    container.append(self.canvas);
    self.resize();self.observer=new ResizeObserver(()=>self.resize());self.observer.observe(container);
    self.detachNavigation=BiomeCamera.attachNavigation(self,self.canvas);return self;
  }
  hit(e){if(!this.plan)return null;const r=this.canvas.getBoundingClientRect(),p=this.screenToWorld((e.clientX-r.left)*this.camera.width/r.width,(e.clientY-r.top)*this.camera.height/r.height);const h=BiomeScene.pickCell(this.plan,p.x,p.y);return BiomeLOD.hit(this.plan,h);}
  on(name,cb){if(!this.listeners.has(name))this.listeners.set(name,new Set());this.listeners.get(name).add(cb);return ()=>this.listeners.get(name).delete(cb);}
  emit(name,value){for(const cb of this.listeners.get(name)??[])cb(value);}
  setScene(scene,options={}){BiomeLOD.validate(options);const started=performance.now();const plan=BiomeScene.compileScene(scene,options);this.compileMs=performance.now()-started;this.culling=options.culling!==false;BiomeLOD.init(this,plan,options);this.camera.setWorld(plan.width,plan.height,options.keepCamera===true);this.cameraUpdated();return this;}
  applyPlan(plan,transition=false){const ms=transition?BiomeEffects.duration(this.lodOptions):0;this.previous=ms&&this.plan?{plan:this.plan,start:performance.now(),ms}:null;this.hoverCell=null;this.plan=plan;this.canvas.setAttribute('aria-label',plan.label);cancelAnimationFrame(this.raf);return this;}
  animate(){cancelAnimationFrame(this.raf);let last=-Infinity;const active=()=>this.previous||this.indices?.some(i=>this.plan.draws[i].ambient||this.plan.draws[i].pulse);if(!active())return;const tick=t=>{if(this.previous||t-last>=66){last=t;this.paint(t);}if(active())this.raf=requestAnimationFrame(tick);};this.raf=requestAnimationFrame(tick);}
  resize(){const w=Math.max(1,this.container.clientWidth),h=Math.max(1,this.container.clientHeight),res=Math.min(devicePixelRatio||1,2);this.canvas.width=Math.round(w*res);this.canvas.height=Math.round(h*res);this.canvas.style.width=w+'px';this.canvas.style.height=h+'px';this.res=res;this.camera.resize(w,h);this.cameraUpdated();}
  cameraUpdated(){if(!this.basePlan)return;BiomeLOD.refresh(this);const start=performance.now();this.indices=BiomeSpatial.query(this.plan,this.camera,this.culling);this.visibleLabels=BiomeLOD.visibleLabels({draws:this.indices.map(i=>this.plan.draws[i])},this.camera);this.paint(performance.now());this.animate();this.renderMs=performance.now()-start;this.emit('cameraChange',this.getCamera());}
  destroy(){this.detachNavigation?.();this.observer.disconnect();cancelAnimationFrame(this.raf);this.listeners.clear();this.canvas.remove();}
  tinted(d){const key=d.sprite+':'+d.tint;if(!this.tintCache.has(key)){const [page,x,y,w,h]=BiomeAtlas.frames[d.sprite],c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.drawImage(this.images[page],x,y,w,h,0,0,w,h);ctx.globalCompositeOperation='source-in';ctx.fillStyle=d.tint;ctx.fillRect(0,0,w,h);if(this.tintCache.size>=256)this.tintCache.delete(this.tintCache.keys().next().value);this.tintCache.set(key,c);}return this.tintCache.get(key);}
  getPerformance(){return {compileMs:this.compileMs??0,renderMs:this.renderMs??0,draws:this.plan?.draws.length??0,visible:(this.indices??[]).filter(i=>!this.plan.draws[i].screenSize||this.visibleLabels.has(this.plan.draws[i])).length,textures:this.tintCache.size,culling:this.culling,backend:'Canvas 2D'};}
  setCulling(enabled){this.culling=!!enabled;this.cameraUpdated();return this;}
  paint(t=0){const ctx=this.ctx,res=this.res;ctx.setTransform(res,0,0,res,0,0);ctx.fillStyle='#f5f0e7';ctx.fillRect(0,0,this.canvas.width/res,this.canvas.height/res);ctx.translate(this.camera.x,this.camera.y);ctx.scale(this.camera.scale,this.camera.scale);ctx.imageSmoothingEnabled=false;
    const render=(plan,indices,labels,opacity)=>{for(const i of indices){const d=plan.draws[i];if(d.screenSize&&!labels.has(d))continue;const m=BiomeEffects.motion(d,t);ctx.globalAlpha=opacity*m.alpha;if(d.sprite){const [page,x,y,w,h]=BiomeAtlas.frames[d.sprite],s=d.scale,dx=d.x+m.dx-BiomeAtlas.anchor[0]*s,dy=d.y+m.dy-BiomeAtlas.anchor[1]*s;if(d.tint)ctx.drawImage(this.tinted(d),dx,dy,w*s,h*s);else ctx.drawImage(this.images[page],x,y,w,h,dx,dy,w*s,h*s);}else{ctx.font=`bold ${d.screenSize?d.screenSize/this.camera.scale:d.size}px monospace`;ctx.textAlign='center';ctx.textBaseline='alphabetic';if(d.outline){ctx.strokeStyle='#253243';ctx.lineWidth=d.screenSize?2/this.camera.scale:2;ctx.strokeText(d.text,d.x,d.y);}ctx.fillStyle='#fff';ctx.fillText(d.text,d.x,d.y);}}ctx.globalAlpha=1;};
    render(this.plan,this.indices??[],this.visibleLabels??new Set(),1);
    if(this.previous){const a=BiomeEffects.fade(this.previous.start,this.previous.ms,t);if(a===0)this.previous=null;else{const p=this.previous.plan,ids=BiomeSpatial.query(p,this.camera,this.culling);render(p,ids,BiomeLOD.visibleLabels({draws:ids.map(i=>p.draws[i])},this.camera),a);}}
    if(this.hoverCell){const h=this.hoverCell,[page,x,y,w,hh]=BiomeAtlas.frames.highlight;ctx.drawImage(this.images[page],x,y,w,hh,h.cx-BiomeAtlas.anchor[0],h.cy-BiomeAtlas.anchor[1],w,hh);}
  }

}

Object.assign(PreviewCanvas.prototype,BiomeCamera.methods,BiomeLOD.methods);
