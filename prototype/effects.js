/* Presentation only: deterministic phases, local highlights, LOD transition timing. */
(function(root){'use strict';
const kinds=new Set(['hydrocarbures','metaux','pfas']);
const reduced=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function validate(o={}){for(const k of ['ambientEffects','hoverHighlight'])if(o[k]!==undefined&&typeof o[k]!=='boolean')throw Error(k+' : booléen attendu');const ms=o.lodTransitionMs??0;if(!Number.isFinite(ms)||ms<0||ms>1000)throw Error('lodTransitionMs : 0–1000 ms');}
function decorate(plan,o={}){if(o.ambientEffects!==true||reduced())return plan;const draws=[];for(const d of plan.draws){draws.push(d);if(d.sprite?.startsWith('symbol/')&&kinds.has(d.category)){draws.push({...d,sprite:'effect/'+d.category,alpha:.4,ambient:true,phase:((Math.round(d.x)*17+Math.round(d.y)*31)%997+997)%997/997});}}return {...plan,draws};}
function motion(d,t){const p=(t/2300+(d.phase??0))*2*Math.PI;if(d.ambient)return {alpha:.18+.62*(.5+.5*Math.sin(p)),dx:Math.round(Math.sin(p)*2)*d.scale,dy:d.category==='pfas'?Math.round(Math.cos(p))*d.scale:0};if(d.pulse)return {alpha:.55+.35*Math.cos(t*2*Math.PI/1300),dx:0,dy:0};return {alpha:d.alpha??1,dx:0,dy:0};}
function duration(o){return reduced()?0:o?.lodTransitionMs??0;}
function fade(start,ms,t){return ms>0?Math.max(0,Math.min(1,1-(t-start)/ms)):0;}
function hover(owner,c){const hit=c&&owner.plan?.hitIndex.get(`${c.x},${c.y}`);const next=hit&&owner.lodOptions?.hoverHighlight!==false?hit:null;if(owner.hoverCell===next)return false;owner.hoverCell=next;return true;}
const api={validate,decorate,motion,duration,fade,hover};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BiomeEffects=api;
})(globalThis);
