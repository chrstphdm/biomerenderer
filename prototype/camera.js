/* Shared, backend-independent camera in CSS pixels. No scene/domain mutation. */
(function(root){'use strict';
const finite=(n,name)=>{if(!Number.isFinite(n))throw new TypeError(name+' : nombre fini attendu');return n;};
const positive=(n,name)=>{finite(n,name);if(n<=0)throw new RangeError(name+' : valeur positive attendue');return n;};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
class Camera {
  constructor({maxZoom=6,minZoom=.02,padding=16,visibleMargin=48}={}){
    this.maxZoom=positive(maxZoom,'maxZoom');this.minZoom=positive(minZoom,'minZoom');if(minZoom>maxZoom)throw new RangeError('minZoom > maxZoom');
    this.padding=Math.max(0,finite(padding,'padding'));this.visibleMargin=Math.max(0,finite(visibleMargin,'visibleMargin'));
    this.width=1;this.height=1;this.worldWidth=1;this.worldHeight=1;this.scale=1;this.x=0;this.y=0;this.fitted=true;this.ready=false;
  }
  get fitScale(){return Math.min(this.maxZoom,Math.max(1,this.width-this.padding)/this.worldWidth,Math.max(1,this.height-this.padding)/this.worldHeight);}
  get lower(){return Math.min(this.minZoom,this.fitScale);}
  state(){return {x:this.x,y:this.y,scale:this.scale,width:this.width,height:this.height,minZoom:this.lower,maxZoom:this.maxZoom,fitted:this.fitted};}
  constrain(){const axis=(p,w,world)=>{const size=world*this.scale,m=Math.min(this.visibleMargin,w/2,size/2);return clamp(p,m-size,w-m);};this.x=axis(this.x,this.width,this.worldWidth);this.y=axis(this.y,this.height,this.worldHeight);return this;}
  fit(){this.scale=Math.min(3,this.fitScale);this.x=(this.width-this.worldWidth*this.scale)/2;this.y=(this.height-this.worldHeight*this.scale)/2;this.fitted=true;return this;}
  setWorld(w,h,keep=false){positive(w,'worldWidth');positive(h,'worldHeight');this.worldWidth=w;this.worldHeight=h;if(!this.ready||!keep||this.fitted){this.ready=true;return this.fit();}this.ready=true;this.scale=clamp(this.scale,this.lower,this.maxZoom);return this.constrain();}
  resize(w,h){positive(w,'width');positive(h,'height');const center=this.toWorld(this.width/2,this.height/2);this.width=w;this.height=h;if(this.fitted)return this.fit();this.scale=clamp(this.scale,this.lower,this.maxZoom);this.x=w/2-center.x*this.scale;this.y=h/2-center.y*this.scale;return this.constrain();}
  toWorld(x,y){return {x:(x-this.x)/this.scale,y:(y-this.y)/this.scale};}
  toScreen(x,y){return {x:x*this.scale+this.x,y:y*this.scale+this.y};}
  zoomAt(factor,x=this.width/2,y=this.height/2){positive(factor,'factor');finite(x,'x');finite(y,'y');const p=this.toWorld(x,y);const scale=clamp(this.scale*factor,this.lower,this.maxZoom);if(scale===this.scale)return this;this.scale=scale;this.x=x-p.x*scale;this.y=y-p.y*scale;this.fitted=false;return this.constrain();}
  panBy(dx,dy){finite(dx,'dx');finite(dy,'dy');this.x+=dx;this.y+=dy;this.fitted=false;return this.constrain();}
  centerOn(x,y){finite(x,'x');finite(y,'y');this.x=this.width/2-x*this.scale;this.y=this.height/2-y*this.scale;this.fitted=false;return this.constrain();}
  set({x=this.x,y=this.y,scale=this.scale}={}){finite(x,'x');finite(y,'y');positive(scale,'scale');this.x=x;this.y=y;this.scale=clamp(scale,this.lower,this.maxZoom);this.fitted=false;return this.constrain();}
}
function attachNavigation(owner,canvas){
  const c=owner.camera;let drag=null,space=false;const handlers=[];
  const add=(target,name,fn,opts)=>{target.addEventListener(name,fn,opts);handlers.push(()=>target.removeEventListener(name,fn,opts));};
  canvas.tabIndex=0;canvas.style.touchAction='none';canvas.style.cursor='default';canvas.setAttribute('aria-keyshortcuts','Home ArrowUp ArrowDown ArrowLeft ArrowRight + - Space');
  const point=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height};};
  const update=()=>owner.cameraUpdated();
  add(canvas,'wheel',e=>{if(!c.ready)return;e.preventDefault();const p=point(e),delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?c.height:1);c.zoomAt(Math.exp(-clamp(delta,-600,600)*.002),p.x,p.y);update();},{passive:false});
  add(canvas,'contextmenu',e=>e.preventDefault());
  add(canvas,'pointerdown',e=>{if(!c.ready||drag)return;canvas.focus({preventScroll:true});const pan=e.button===1||e.button===2||(e.button===0&&space);if(pan){e.preventDefault();drag={id:e.pointerId,p:point(e)};canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';owner.emit('cellHover',null);}});
  add(canvas,'pointermove',e=>{if(drag){if(e.pointerId!==drag.id)return;const p=point(e);c.panBy(p.x-drag.p.x,p.y-drag.p.y);drag.p=p;update();}else owner.emit('cellHover',owner.hit(e));});
  const end=e=>{if(drag&&e.pointerId===drag.id){drag=null;canvas.style.cursor=space?'grab':'default';if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);return true;}return false;};
  add(canvas,'pointerup',e=>{if(end(e))return;if(e.button===0&&!space&&c.ready)owner.emit('cellClick',owner.hit(e));});
  add(canvas,'pointercancel',end);add(canvas,'lostpointercapture',end);add(canvas,'pointerleave',()=>{if(!drag)owner.emit('cellHover',null);});
  add(canvas,'dblclick',e=>{if(e.button!==0||space||!c.ready)return;const p=point(e),w=c.toWorld(p.x,p.y);c.centerOn(w.x,w.y);update();});
  add(canvas,'keydown',e=>{if(!c.ready||e.ctrlKey||e.metaKey||e.altKey)return;const n=e.shiftKey?160:60;switch(e.key){case ' ':space=true;if(!drag)canvas.style.cursor='grab';break;case 'Home':c.fit();update();break;case 'ArrowLeft':c.panBy(n,0);update();break;case 'ArrowRight':c.panBy(-n,0);update();break;case 'ArrowUp':c.panBy(0,n);update();break;case 'ArrowDown':c.panBy(0,-n);update();break;case '+':case '=':c.zoomAt(1.25);update();break;case '-':case '_':c.zoomAt(.8);update();break;default:return;}e.preventDefault();});
  add(canvas,'keyup',e=>{if(e.key===' '){space=false;if(!drag)canvas.style.cursor='default';e.preventDefault();}});
  add(canvas,'blur',()=>{space=false;if(!drag)canvas.style.cursor='default';});
  return ()=>{for(const remove of handlers)remove();if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);drag=null;};
}
// Shared API for both backends; camera state is presentation state only.
const methods={getCamera(){return this.camera.state();},setCamera(state){this.camera.set(state);this.cameraUpdated();return this;},fitToView(){if(this.plan){this.camera.fit();this.cameraUpdated();}return this;},zoomAt(factor,x,y){if(this.plan){this.camera.zoomAt(factor,x,y);this.cameraUpdated();}return this;},panBy(dx,dy){if(this.plan){this.camera.panBy(dx,dy);this.cameraUpdated();}return this;},centerOn(x,y){if(this.plan){this.camera.centerOn(x,y);this.cameraUpdated();}return this;},screenToWorld(x,y){return this.camera.toWorld(x,y);},worldToScreen(x,y){return this.camera.toScreen(x,y);}};
const api={Camera,attachNavigation,methods};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BiomeCamera=api;
})(globalThis);
