import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const slot=i=>(i-2.5)*.775;
function paint(w,h,fn) {
 const c=document.createElement('canvas');c.width=w;c.height=h; const g=c.getContext('2d');
 fn(g,w,h);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
function marble(wood){
 return paint(1536,768,(c,w,h)=>{
  let seed=345;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rgb=c.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const f=x*.025+2*Math.sin(.016*y+x*.0036)+Math.sin(.032*y+x*.005)*.21;
   const v=wood?(4*Math.sin(f*6)+2*Math.sin(f*12.3)+6*Math.sin(f*1.74)+3*Math.sin(f*34)):(Math.sin(f*.4+y*.02)*.86);
   const a=v+(rng()-.5)*8;let i=(x+y*w)*4;
   rgb.data[i++]=(wood?154:234)+a;rgb.data[i++]=(wood?112:225)+a;rgb.data[i++]=(wood?79:209)+a;rgb.data[i++]=255;
  } c.putImageData(rgb,0,0);
  if(!wood){
   let grad=c.createLinearGradient(0,0,0,h);for(let [v,a] of [[0,.38],[.08,0],[.33,.08],[.39,.28],[.44,.09],[.63,0],[.93,.12],[1,.35]])grad.addColorStop(v,'rgba(77,47,18,'+a+')');c.fillStyle=grad;c.fillRect(0,0,w,h);
   for(const [p,q,r,a] of [[.5,.65,.38,.48],...[0,1,2,3,4,5].map(i=>[.5+slot(i)/5,.23,.104,.72])]){
    c.save();c.translate(w*p,h*q);c.scale(1,1.7);let d=c.createRadialGradient(0,0,0,0,0,r*w);d.addColorStop(0,'rgba(255,253,233,'+a+')');d.addColorStop(1,'#fffde900');c.fillStyle=d;c.fillRect(-w,-h,2*w,2*h);c.restore()
   }
   let grad2=c.createLinearGradient(0,0,w,0);for(let [v,a] of [[0,.42],[.09,.05],[.5,0],[.91,.05],[1,.42]])grad2.addColorStop(v,'rgba(66,37,13,'+a+')');c.fillStyle=grad2;c.fillRect(0,0,w,h)
  }
 })
}
const basic=opts=>new T.MeshBasicMaterial(opts);
let fade;
export function shadow(parent,w,h,x,y,z,alpha=.5,flat=true){
 fade??=paint(128,128,c=>{let gr=c.createRadialGradient(64,64,0,64,64,64);for(const [o,a] of [[0,.95],[.36,.6],[.68,.18],[1,0]])gr.addColorStop(o,'rgba(34,20,8,'+a+')');c.fillStyle=gr;c.fillRect(0,0,128,128)});
 let m=new T.Mesh(new T.PlaneGeometry(w,h),basic({map:fade,transparent:true,opacity:alpha,depthWrite:false}));parent.add(m);m.position.set(x,y,z);if(flat)m.rotation.x=-Math.PI/2;return m;
}
export function boutique(parent){
 const walls=new T.Group(),trim=new T.Group();parent.add(walls,trim);
 const std=(color,roughness=.62,metalness=.1,map=null)=>new T.MeshStandardMaterial({color,roughness,metalness,map});
 const walnut=std(0xefe1c8,.53,.08,marble(true)),brass=std(0xc9a77b,.4,.74),ivory=std(0xc8bca8),onyx=std(0x394036,.36,.5),white=basic({color:0xfff9d8}),oak=std(0xc49b71),taupe=std(0x635744),plaster=basic({map:marble(false)}),signal=basic({color:0xd8fc88});
 function mesh(obj,g,m,x,y,z){let f=new T.Mesh(g,m);obj.add(f);f.position.set(x,y,z);return f}
 function box(obj,m,x,y,z,w,h,d,r=0){return mesh(obj,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)}
 function base(obj,m,x,y,z,r,h){return mesh(obj,new T.CylinderGeometry(r,r,h,80),m,x,y,z)}
 box(walls,plaster,0,0,-.815,5,3.20,.06);
 box(walls,walnut,0,-1.568,-.04,5.12,.132,1.84,.06);box(walls,ivory,0,-1.51,-.04,5.02,.062,1.79,.024);
 box(walls,onyx,0,-1.665,-.055,4.94,.078,1.72,.03);box(walls,white,0,-1.63,.80,4.82,.018,.016);
 box(walls,walnut,0,1.577,-.25,5.14,.145,1.35,.06);
 box(walls,brass,0,1.54,.423,5.02,.009,.007);
 box(walls,white,0,1.486,.247,4.88,.028,.028);box(walls,taupe,0,1.505,.25,4.9,.021,.07);
 box(walls,brass,0,1.378,-.27,4.86,.026,.024);
 box(trim,onyx,0,.465,-.293,4.91,.038,.73,.019);
 box(trim,brass,0,.48,.069,4.89,.008,.012);box(trim,white,0,.445,.055,4.78,.012,.014);
 for(const s of [-1,1]){
  box(walls,walnut,s*2.488,0,-.14,.15,3.14,1.45,.048);
  box(walls,taupe,s*2.405,0,-.177,.018,3.08,1.28);
  const pieces=[];for(let i=0;i<26;i++)pieces.push(new T.BoxGeometry(.025,3.03,.021).translate(s*2.384,0,-.75+i*.047));walls.add(new T.Mesh(mergeGeometries(pieces),oak));
  box(walls,brass,s*2.432,0,.571,.013,3.028,.021);
  box(walls,white,s*2.369,0,.43,.022,3.012,.022);
  box(walls,white,s*2.379,0,-.755,.015,3.012,.026);
 }
 for(let i=0;i<6;i++){
  let x=slot(i);base(walls,onyx,x,1.464,-.24,.069,.086);base(walls,white,x,1.416,-.24,.058,.011);
  base(walls,brass,x,1.308,-.277,.008,.139);
  shadow(walls,.73,.86,x+.044,.865,-.77,.31,false);
  shadow(trim,.59,.42,x,.487,-.30,.42);
 }
 const marker=box(trim,signal,slot(0),.476,.091,.64,.035,.04,.017);
 const shadowHero=shadow(trim,2.05,1.11,0,-1.445,.3,.48);
 shadow(walls,2.56,2.25,.14,-.62,-.773,.19,false);
 function podium(x,z,r,low,top){
  base(trim,onyx,x,low+.03,z,r*.932,.05);base(trim,white,x,low+.061,z,r*.985,.021);
  base(trim,brass,x,low+.075,z,r,.026);base(trim,ivory,x,(top+low+.085)/2,z,r-.003,top-low-.085);
  shadow(trim,r*2.8,r*2.4,x,low+.002,z,.68);
  mesh(trim,new T.TorusGeometry(r*.923,.006,6,96),white,x,top+.002,z).rotation.x=-Math.PI*.5
 }
 podium(-1.50,.317,.349,-1.477,-1.33);
 shadow(trim,.48,.43,-1.50,-1.326,.317,.85);
 podium(-.04,.35,.82,-1.477,-1.364);
 shadowHero.position.set(-.04,-1.361,.36);
 return {walls,trim,marker,shadowHero,place(obj,x,z,h){
    let b=new T.Box3().setFromObject(obj),s=h/(b.max.y-b.min.y),center=b.getCenter(new T.Vector3());
    obj.scale.multiplyScalar(s);obj.position.add(new T.Vector3(x-center.x*s,-1.474-b.min.y*s,z-center.z*s));walls.add(obj);shadow(walls,.91,.82,x,-1.473,z,.61)
 }}
}
