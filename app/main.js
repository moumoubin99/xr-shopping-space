import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {makeAvatar} from '../human/wardrobe.js';
import {makeSample} from './samples.js';
import {jacketDemo} from './openings.js';
import {items,binary} from './items.js';
import {interface3D} from './ui.js';
import {boutique,slot} from './room.js';
import {createHands} from './hands.js';
import {handCursor} from './pointer.js';
import {wireXR} from './xr.js';
const V=T.Vector3,Q=T.Quaternion,clamp=T.MathUtils.clamp,pi=Math.PI;
const $=s=>document.querySelector(s),video=$('video'),loader=new GLTFLoader(),hd=createHands(),M={
 i:0,worn:3,style:0,bag:[],page:0,size:'M',pin:0,part:null,progress:0,
 yaw:-.12,pitch:0,zoom:1,near:false,watch:false,controls:true,local:false,
 vr:false,xr:false,stereo:false,sim:false,handStatus:'',stats:'',modal:'',err:''
};
try{for(const t of JSON.parse(localStorage.getItem('xr-shopping-space-bag')||'[]'))if(Number.isInteger(t.i)&&items[t.i]&&['S','M','L','XL'].includes(t.size))M.bag.push(t)}catch{}
const cinema=new T.Scene(),screen=new T.Group();
const world=new T.Scene(),space=new T.Group(),shop=new T.Group(),surface=new T.Group(),actor=new T.Group(),camera=new T.PerspectiveCamera(47,1,.025,120),stereo=new T.StereoCamera(),ray=new T.Raycaster(),mouse=new T.Vector2();
const url=n=>URL.createObjectURL(new Blob([binary(n)],{type:n.endsWith('mp4')?'video/mp4':'image/jpeg'}));
const get=n=>loader.parseAsync(binary(n+'.glb'),'').then(asset=>asset.scene);
const ease=t=>t*t*(3-2*t),damp=(a,b,s,dt)=>T.MathUtils.damp(a,b,s,dt);
let view,room,products,ui,detail,deform,av,bg,sphere,filmUrl,localUrl,videoMap,xr,drag=null,fly=null,clock=0,prev=-1,actorYaw=.28,turn=0,looking=0,tilt=0,sway=0,travel=0,camX=0,camY=0,hover='',userActive=false;
const eye=new V(),target=new V(),worldPt=new V(),tmp=new V(),lookQ=new Q(),pt=new V(),scaleStore=new V();
const cursorLayer=new T.Group(),cover=new Image();
function lights(){
 const hemi=new T.HemisphereLight(0xfafcff,0xe5dece,1.18),key=new T.DirectionalLight(0xfff4e6,2.05),rim=new T.DirectionalLight(0xe1f1ff,1.8),fill=new T.DirectionalLight(0xf2f6ff,.67);
 key.position.set(-3,5,4);rim.position.set(3,3,-4);fill.position.set(3,1,4);world.add(hemi,key,rim,fill);
 const pm=new T.PMREMGenerator(view),env=new RoomEnvironment();world.environment=pm.fromScene(env,.035).texture;world.environmentIntensity=.32;pm.dispose();env.dispose()
}
function resize(){
 if(M.xr)return;
 const w=innerWidth,h=innerHeight,ratio=w/h/(M.stereo?2:1),fh=Math.max(1000,1350/ratio);
 camera.fov=2*Math.atan(fh*.000958*(M.watch?1.38:1)/2)*180/pi;camera.aspect=w/h;camera.focus=4.4;camera.updateProjectionMatrix();
 stereo.eyeSep=.116;stereo.aspect=.5;
 view.setPixelRatio(Math.min(devicePixelRatio,1.65));view.setSize(w,h);ui.move(Math.min(2050,ratio*fh))
}
function refresh(){
 // The movie and the shop are separate scene graphs. Never composite them.
 shop.visible=surface.visible=!M.watch;
 bg.visible=!M.xr&&!M.watch;
 bg.material.color.setHex(M.near?0x989b97:0xffffff);
 ui.draw();xr?.syncPointers();
 if(M.watch)return;
 room.walls.visible=room.trim.visible=actor.visible=!M.near;
 for(const p of products)p.mini.visible=!M.near;
 detail.group.visible=!!M.part;
}
function positionInspect(){
 let a=items[M.i];M.part=M.near?a.pins[M.pin]?.[4]:null;deform(null);
 if(M.part){detail.choose(M.part);detail.group.children.forEach(m=>{m.material.transparent=true;m.renderOrder=24});opening(.22)}
 M.zoom=M.near?(M.part==='B'?1.16:1):1;
 M.yaw=M.near?(M.part==='B'?-.22:0):-.12;M.pitch=0;refresh()
}
function inspect(pin=-1){fly=null;M.near=true;M.pin=pin>=0?pin:items[M.i].pins.findIndex(k=>!k[4]);if(M.pin<0)M.pin=0;positionInspect()}
function opening(value){if(!M.part)return;M.progress=clamp(value,0,1);detail.set(M.progress);deform(M.part,M.progress);ui.draw()}
function select(index){
 let i=(index+6)%6;
 if(i===M.i&&!M.near){if(!fly)inspect();return}
 const prev=M.i,old=products[prev].mesh;
 let dir=i-prev;dir=Math.sign(Math.abs(dir)>3?-dir:dir)||1;
 let from=old.position.clone(),s=old.scale.x,yaw=old.rotation.y;
 if(s<.01||!old.visible){from.set(-.08,-.41,.68);s=products[prev].scale}
 fly=prev===i?null:{old:prev,t:0,from,scale:s,dir,yaw,marker:room.marker.position.x};
 M.i=i;M.near=false;M.pin=0;M.modal='';positionInspect()
}
function back(){
 if(M.modal){M.modal='';refresh();return}
 if(M.watch){if(M.vr)return xr.exit();return stopFilm()}
 if(M.near){M.near=false;positionInspect();return}
 if(M.stereo){stereoMode();return}
 reset()
}
function reset(){if(M.watch){looking=tilt=0;if(M.xr)xr.align(true);return}looking=tilt=camX=camY=0;sway=travel=0;M.yaw=-.12;M.pitch=0;M.zoom=1;if(M.xr)xr.align()}
function wear(){M.worn=M.i;av.equip(items[M.i].id);turn=1;refresh()}
function save(){try{localStorage.setItem('xr-shopping-space-bag',JSON.stringify(M.bag))}catch{}}
function style(){M.style=(M.style+1)%3;const [hair,skin]=[['short04','#c99880'],['bob02','#d5a083'],['short02','#986951']][M.style];av.hair(hair);av.skin(skin);av.equip(items[M.worn].id);turn=1}
function stereoMode(){if(M.xr)return;M.stereo=!M.stereo;M.modal='';reset();resize();refresh()}
let filmRun=0;
function stopFilm(){
 ++filmRun;video.pause();drag=null;hover='';M.aim=null;
 M.watch=false;M.controls=true;M.paused=false;looking=tilt=0;
 screen.position.set(0,0,-5);screen.quaternion.identity();screen.scale.setScalar(1);
 resize();refresh()
}
function failedFilm(token){
 if(token!==filmRun||!M.watch)return;
 if(M.local){M.local=false;video.src=filmUrl;video.load();if(localUrl)URL.revokeObjectURL(localUrl);localUrl=null}
 if(M.vr){xr.exit('影片无法播放，请换用其他视频');return}
 stopFilm();ui.toast('影片无法播放，请换用其他视频',3000)
}
async function watch(){
 if(M.watch)return;
 const token=++filmRun;
 M.watch=true;M.controls=true;M.paused=false;M.modal='';M.aim=null;drag=null;hover='';looking=tilt=0;
 sphere.rotation.y=-pi/2;
 if(M.xr)xr.align(true);
 resize();refresh();
 try{video.currentTime=0;await video.play()}catch{failedFilm(token)}
}
function loadFilm(file){
 if(localUrl)URL.revokeObjectURL(localUrl);M.local=!!file;
 if(file)localUrl=URL.createObjectURL(file);
 video.src=file?localUrl:filmUrl;video.load();M.modal='';refresh();
 if(file)watch();else ui.toast('已恢复样片')
}
function action(id){
 if(!id)return;
 if(M.watch&&!['back','close','play','hide','recenter','reset'].includes(id))return;
 if(id.startsWith('pick'))return select(+id.slice(4));
 if(id.startsWith('size'))M.size=id.slice(4);
 if(id.startsWith('pin'))return inspect(+id.slice(3));
 if(id.startsWith('delete')){M.bag.splice(+id.slice(6),1);M.page=Math.max(0,Math.min(M.page,Math.ceil(M.bag.length/4)-1));save()}
 if(id.startsWith('goto')){const a=M.bag[+id.slice(4)];M.size=a.size;M.modal='';if(a.i!==M.i)return select(a.i)}
 switch(id){
 case 'left':return select(M.i-1);
 case 'right':return select(M.i+1);
 case 'near':return inspect();
 case 'back':case 'close':return back();
 case 'reset':case 'recenter':reset();break;
 case 'wear':return wear();
 case 'style':return style();
 case 'help':case 'bag':case 'hands':case 'device':
  if(id==='device'&&M.xr)return xr.exit();
  M.err='';M.page=0;M.modal=id;break;
 case 'buy':if(M.bag.some(r=>r.i===M.i&&r.size===M.size)){M.modal='bag';M.page=0}else{M.bag.push({i:M.i,size:M.size});save()}break;
 case 'older':M.page--;break;case 'more':M.page++;break;
 case 'stereo':return stereoMode();
 case 'sim':M.sim=!M.sim;M.modal='';break;
 case 'minus':case 'plus':M.zoom=clamp(M.zoom+(id==='plus'?.16:-.16),.72,2.35);break;
 case 'film':return watch();
 case 'play':if(video.paused){const token=filmRun;video.play().catch(()=>failedFilm(token));M.paused=false}else{video.pause();M.paused=true}break;
 case 'hide':M.controls=false;break;
 case 'import':if(M.local)return loadFilm(null);$('input').click();return;
 case 'credits':$('#raw').hidden=true;$('pre').hidden=false;$('pre').textContent=bundle.notices;$('dialog').showModal();return;
 case 'enterVR':case 'enterAR':return xr.enter(id==='enterAR');
 case 'record':if(hd.recording){hd.stopRecording();ui.toast('已停止，退出头显后可导出')}else{hd.startRecording();ui.toast('正在录制手部数据')}break;
 case 'clear':hd.clearRecording();break;
 case 'export':{
  const data=hd.exportJSON(),a=$('#raw a'),q=$('textarea'),dialog=$('dialog');
  $('pre').hidden=true;$('#raw').hidden=false;q.value=data;
  $('#frames').textContent=hd.frameCount+' 帧，坐标单位为米。';
  $('#feedback').textContent='无法下载时，可复制数据。';
  a.download='WebXR-hands-'+Date.now()+'.json';a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));
  $('#copy').onclick=async()=>{q.select();try{await navigator.clipboard.writeText(data);$('#feedback').textContent='已复制到剪贴板'}catch{$('#feedback').textContent='数据已选中，可使用系统复制功能。'}};
  dialog.onclose=()=>{URL.revokeObjectURL(a.href);a.removeAttribute('href');q.value='';$('#copy').onclick=null;dialog.onclose=null};
  dialog.showModal();return
 }
 }
 refresh()
}
function layout(dt){
 const near=M.near,spot=products[M.i],main=spot.mesh;
 if(fly){fly.t+=dt;if(fly.t>=1.03)fly=null}
 const moving=!!fly,progress=moving?ease(clamp((fly.t-.12)/.91,0,1)):1,pulse=moving?Math.sin(progress*pi):0;
 const destY=near?-.025:-.39,ya=destY+Math.sin(clock*1.45)*.019;
 room.marker.position.x=moving?T.MathUtils.lerp(fly.marker,slot(M.i),ease(clamp(fly.t/.69,0,1))):slot(M.i);
 for(const [i,p] of products.entries()){
  const {mesh,mini}=p;
  mini.position.set(slot(i),.915+.012*Math.sin(clock*1.2+i),-.23);mini.rotation.y=.08*Math.sin(clock*.77+i*.3);
  mini.scale.setScalar(p.small*(i===M.i?1.03:.94));mini.visible=!near&&!(fly&&fly.old===i&&fly.t<.76)&&!(fly&&M.i===i&&fly.t>.12&&fly.t<.50);
  mesh.visible=i===M.i||fly?.old===i;
  if(moving&&fly.old===i){
   let a=ease(clamp(fly.t/.77,0,1)),k=Math.sin(a*pi);
   mesh.position.lerpVectors(fly.from,mini.position,a);mesh.position.x-=fly.dir*.80*k;mesh.position.y-=k*.14;
   mesh.rotation.set(k*.23,fly.yaw*(1-a)-fly.dir*k*1.95,-fly.dir*.26*k);
   mesh.scale.setScalar(T.MathUtils.lerp(fly.scale,p.small,a)*(1-.18*k));mesh.visible=a<.99
  }
 }
 const tx=near?-.403:-.068,tz=near?1.56:.685;
 target.set(tx,ya,tz);let ds=spot.scale*M.zoom*(near?1.28:1);
 if(drag?.held){
   for(let k of ['product','left','right','assist','details','near','progress','actor'])ui.view(k).visible=false;
   detail.group.visible=false
 }else{
   if(moving){
    main.position.lerpVectors(spot.mini.position,target,progress);
    main.position.x+=fly.dir*.73*pulse;main.position.z+=.49*pulse;main.position.y+=.12*pulse;
    main.scale.setScalar(T.MathUtils.lerp(spot.small,ds,progress));main.rotation.set(-.16*pulse,M.yaw*progress+fly.dir*(1-progress)*1.32,fly.dir*.19*pulse);
    main.visible=progress>.007
   }else{
    let k=1-Math.exp(-13*dt);if(main.scale.x<.01||clock<.12)k=1;
    main.position.lerp(target,k);main.scale.lerp(scaleStore.setScalar(ds),k);
    main.rotation.set(damp(main.rotation.x,M.pitch,15,dt),damp(main.rotation.y,M.yaw,15,dt),damp(main.rotation.z,0,14,dt))
   }
 }
 room.shadowHero.material.opacity=.43*progress;
 let card=ui.view('product');card.material.opacity=moving?.71+.29*progress:1;card.scale.setScalar(1-pulse*.07);
 if(turn>0)turn=Math.max(0,turn-dt*.58);
 actor.rotation.y=actorYaw+Math.sin(clock*.65)*.065+(1-ease(turn))*pi*2;
 av.update(dt);
 if(!near&&!M.watch){
  const can=!moving&&!drag?.held&&Math.cos(main.rotation.y)>.52&&M.zoom<1.31;
  for(let i=0;i<items[M.i].pins.length;i++){
   const pin=items[M.i].pins[i],p=ui.view('pin'+i);p.visible=can;
   if(can){
    pt.set(pin[0]*spot.dim.x,(.5-pin[1])*spot.dim.y,spot.dim.z*.39).applyQuaternion(main.quaternion).multiplyScalar(main.scale.x).add(main.position);
    const k=(5-p.position.z)/(5-pt.z);p.position.set(pt.x*k,pt.y*k,p.position.z);p.scale.setScalar(1+.048*Math.sin(clock*3+i))
   }
  }
 }
 if(M.part){
  const u=ui.panes.details;detail.group.scale.setScalar(191*u.f/.24);
  detail.group.position.set(u.g.position.x* .966,u.g.position.y-.119,1.57);detail.group.rotation.set(-.13,.19,0)
 }
}
// Intersect the ray with the closure in the garment's own coordinates.
// This stays aligned if the user rotates, approaches or scales the jacket.
function closureRay(r){
 if(!M.part)return null;
 const m=products[0].mesh;m.updateWorldMatrix(true,false);
 const local=r.clone().applyMatrix4(m.matrixWorld.clone().invert());
 if(local.direction.z>=-.24)return null;
 const z=M.part==='A'?.23:.15,t=(z-local.origin.z)/local.direction.z;
 if(t<0)return null;
 const p=local.at(t,new V()),a=M.part==='A';
 return {p,point:p.clone().applyMatrix4(m.matrixWorld),
  inside:a?Math.abs(p.x)<.062&&Math.abs(p.y-(.275-.57*M.progress))<.073:
   p.x>-.252&&p.x<-.059&&p.y>.09&&p.y<.236}
}
// Ray picking uses the actual visible surface and its local button rectangles in both eyes.
function uvAt(p,r){
 const v=p.g;v.updateWorldMatrix(true,false);const inv=v.matrixWorld.clone().invert(),local=r.clone().applyMatrix4(inv);
 const t=-local.origin.z/local.direction.z;if(t<0||!isFinite(t))return;
 local.at(t,tmp);return {x:tmp.x/p.f+p.w*.5,y:p.h*.5-tmp.y/p.f,point:tmp.clone().applyMatrix4(v.matrixWorld)}
}
function hit(r){
 let list=Object.entries(ui.panes).filter(([k,p])=>(M.watch?k==='watch':k!=='watch')&&p.g.visible&&p.zones.length).sort((a,b)=>b[1].g.renderOrder-a[1].g.renderOrder);
 for(let [name,p] of list){
  const a=uvAt(p,r);if(!a||a.x<0||a.y<0||a.x>p.w||a.y>p.bottom)continue;
  const z=p.zones.find(({x,y,w,h})=>a.x>=x&&a.x<x+w&&a.y>=y&&a.y<y+h);
  return {id:z?.id||'panel',point:a.point,x:a.x}
 }
 if(M.modal||M.watch)return {id:'blank',point:r.at(M.xr?1.6:4,new V())};
 const ray=r.clone().applyMatrix4(space.matrixWorld.clone().invert());
 function inside(x,y,z,w,h,id){
  let d=ray.direction;if(!d.z)return;let t=(z-ray.origin.z)/d.z;if(t<0)return;
  let a=ray.at(t,new V());if(Math.abs(a.x-x)<w/2&&Math.abs(a.y-y)<h/2)return {id,point:a.applyMatrix4(space.matrixWorld)}
 }
 if(!M.near)for(let i=0;i<6;i++){const h=inside(slot(i),.93,-.21,.77,.91,'pick'+i);if(h)return h}
 const mark=closureRay(r);
 if(mark?.inside)return {id:'closure',point:mark.point,y:mark.p.y};
 const m=products[M.i].mesh;
 return inside(m.position.x,m.position.y,m.position.z,Math.max(.95,products[M.i].dim.x*m.scale.x),products[M.i].dim.y*m.scale.y+.12,'cloth')||
  (!M.near&&inside(-1.50,-.8,.32,.67,1.14,'body'))||{id:'blank',point:r.at(M.xr?1.65:4,new V())}
}
function start(r,side,x,y,h){
 if(drag)return;
 const a=hit(r),id=a.id;
 if(M.watch){drag={id,side,x,y,start:x,top:y,dist:0};return}
 const m=products[M.i].mesh;
 drag={id,side,x,y,start:x,top:y,dist:0,when:clock,palm:h?.center?.clone(),rot:h?.rotation?.clone(),q:m.getWorldQuaternion(new Q()),base:m.scale.x};
 if(id==='closure'){drag.y0=a.y;drag.t0=M.progress}
 if(id==='slide')opening((a.x-81)/222);
 if(M.xr&&id==='cloth'&&h&&!fly){
  drag.held=true;drag.scale=Math.min(.43,m.scale.x*space.scale.x)/space.scale.x;
  drag.savedYaw=M.yaw;drag.savedPitch=M.pitch;M.handStatus='拿在手中';ui.draw()
 }
}
function move(r,side,x,y,h){
 if(!drag||drag.side!==side)return;
 let d=drag,dx=x-d.x,dy=y-d.y;
 d.dist+=Math.hypot(dx,dy);d.x=x;d.y=y;
 if(d.held&&h){
  const m=products[M.i].mesh;
  const q=h.rotation.clone().multiply(d.rot.clone().invert()).multiply(d.q);
  const at=h.center.clone().add(new V(0,-.057,-.16).applyQuaternion(space.quaternion));
  m.position.lerp(space.worldToLocal(at),.49);m.scale.lerp(scaleStore.setScalar(d.scale),.36);
  m.quaternion.slerp(space.quaternion.clone().invert().multiply(q),.54);return
 }
 if(d.id==='cloth'){M.yaw+=dx*.009;M.pitch=clamp(M.pitch+dy*.006,-1,1)}
 if(d.id==='body')actorYaw+=dx*.011;
 if(d.id==='closure'){
  const m=closureRay(r);if(m)opening(d.t0+(m.p.y-d.y0)/(M.part==='A'?-.57:.128));
 }
 if(d.id==='slide'){const p=uvAt(ui.panes.progress,r);if(p)opening((p.x-81)/222)}
 if(d.id==='blank'&&!M.modal&&!M.xr){
  if(M.watch){looking-=dx*.0037;tilt=clamp(tilt+dy*.0037,-1.45,1.45)}
  else if(!M.sim){sway=clamp(sway-dx*.003,-.93,.93);travel=clamp(travel+dy*.002,-.57,.57)}
 }
}
function end(r,side,cancel=false){
 if(!drag||drag.side!==side)return;const d=drag;drag=null;
 if(d.held){M.handStatus='';refresh();return}
 if(cancel||d.id==='slide'||d.id==='closure'||d.id==='panel')return;
 if(d.id==='blank'){
  if(M.watch&&d.dist<16){M.controls=!M.controls;if(M.xr&&M.controls)xr.align(false);refresh()}
  if(!M.watch&&!M.modal&&(M.xr||M.sim)&&Math.abs(d.x-d.start)>95&&Math.abs(d.x-d.start)>Math.abs(d.y-d.top)*1.35)select(M.i+(d.x<d.start?1:-1));
  return
 }
 if(d.id==='cloth'){if(d.dist<7&&!M.near&&!fly)inspect();return}
 if(d.id==='body'){if(d.dist<7)style();return}
 if(hit(r).id===d.id)action(d.id)
}
function getRay(e){
 let x=e.clientX/innerWidth,y=e.clientY/innerHeight;mouse.set((M.stereo?(x*2)%1:x)*2-1,1-2*y);
 ray.setFromCamera(mouse,M.stereo?(x<.5?stereo.cameraL:stereo.cameraR):camera);return ray.ray
}
function wire(){
 const c=view.domElement;
 const cursor=handCursor(cursorLayer),sim=cursor.g;let last=null;
 function location(e){const k=1000/innerHeight;return[e.clientX*k,e.clientY*k]}
 c.addEventListener('pointerdown',e=>{
  if(M.xr||drag)return;c.setPointerCapture(e.pointerId);last=e;
  start(getRay(e),'pointer',...location(e));userActive=true
 });
 c.addEventListener('pointermove',e=>{
  if(M.xr)return;last=e;userActive=true;
  let r=getRay(e);
  if(drag)move(r,'pointer',...location(e));
  else{hover=hit(r).id;
    c.style.cursor=M.sim?'none':hover==='blank'?'move':hover==='cloth'||hover==='body'||hover==='closure'?'grab':hover==='slide'?'ew-resize':hover==='panel'?'auto':'pointer'
  }
 });
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(ev,e=>{if(!M.xr)end(getRay(e),'pointer',ev!=='pointerup')});
 c.addEventListener('pointerleave',()=>{userActive=false;hover=''});
 c.addEventListener('wheel',e=>{e.preventDefault();if(M.watch||M.modal||M.xr)return;M.zoom=clamp(M.zoom*Math.exp(-e.deltaY*.001),.68,M.near?2.45:1.5)},{passive:false});
 window.addEventListener('keydown',e=>{
  if(M.xr||$('dialog').open)return;
  if(e.key==='Escape'){back();return}
  if(e.key==='Home')reset();
  if(M.modal)return;
  if(M.watch){if(e.code==='Space')action('play');if(e.key==='ArrowLeft')looking+=.24;if(e.key==='ArrowRight')looking-=.24;return}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')action(e.key==='ArrowLeft'?'left':'right');
  if(e.code==='Space')wear();if(e.key.toLowerCase()==='s')stereoMode();
  if(e.key.toLowerCase()==='h')action('hands')
 });
 $('input').onchange=e=>{const file=e.target.files[0];if(file){loadFilm(file);e.target.value=''}};
 addEventListener('resize',resize);resize();
 return ()=>{
  if(M.xr){sim.visible=false;return}
  sim.visible=!!(!M.watch&&M.sim&&last&&userActive);
  if(sim.visible){
   const ray=getRay(last);ray.at(2.85,sim.position);sim.quaternion.copy(camera.quaternion);
   cursor.pose(!!drag);
  }
  c.style.cursor=sim.visible?'none':drag?'grabbing':hover==='blank'?'move':hover==='cloth'||hover==='body'||hover==='closure'?'grab':hover==='panel'||!hover?'auto':'pointer'
 }
}
function tick(time,frame){
 let dt=prev<0?.016:clamp((time-prev)*.001,.001,.12);prev=time;clock+=dt;
 if(M.xr&&frame)xr.process(time,frame);
 if(!M.xr){
  if(M.watch){
   camera.position.set(0,0,0);camera.rotation.set(tilt,looking,0,'YXZ');
   screen.quaternion.copy(camera.quaternion);screen.position.set(0,0,-5).applyQuaternion(camera.quaternion)
  }else{
  camX=damp(camX,sway,8,dt);camY=damp(camY,travel,8,dt);
  camera.position.set(camX,camY,0);
  camera.lookAt(0,0,-4.7);
  }
  camera.updateMatrixWorld();if(M.stereo)stereo.update(camera)
 }
 if(!M.watch)layout(dt);
 ui.expire();pointerUpdate();ui.hint(M.xr?M.aim:(drag?null:hover));
 const scene=M.watch||M.vr?cinema:world;
 (scene===cinema?sphere:bg).position.copy(M.xr?xr.head:camera.position);
 if(!M.xr&&M.stereo){
  const w=innerWidth,h=innerHeight;view.setScissorTest(true);
  for(const k of [0,1]){view.setViewport(k*w/2,0,w/2,h);view.setScissor(k*w/2,0,w/2,h);view.render(scene,k?stereo.cameraR:stereo.cameraL)}
  view.setScissorTest(false);view.setViewport(0,0,w,h)
 }else view.render(scene,camera)
}
let pointerUpdate;
async function boot(){
 view=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});view.setClearColor(0,0);document.body.append(view.domElement);
 view.xr.enabled=true;view.xr.setReferenceSpaceType('local');
 world.add(space,cursorLayer);space.position.set(0,0,-5);space.add(shop,surface);shop.add(actor);
 camera.rotation.order='YXZ';lights();
 const roomTexture=await new T.TextureLoader().loadAsync(url('lebombo.jpg'));roomTexture.colorSpace=T.SRGBColorSpace;
 video.src=filmUrl=url('film.mp4');videoMap=new T.VideoTexture(video);videoMap.colorSpace=T.SRGBColorSpace;
 const bgGeo=new T.SphereGeometry(52,72,56).scale(-1,1,1);
 function surround(texture){
  const mesh=new T.Mesh(bgGeo,new T.MeshBasicMaterial({map:texture,toneMapped:false,depthWrite:false}));mesh.renderOrder=-3;return mesh
 }
 bg=surround(roomTexture);bg.rotation.y=-1.49;world.add(bg);
 sphere=surround(videoMap);sphere.rotation.y=-pi/2;screen.position.set(0,0,-5);
 cinema.add(sphere,screen);
 $('progress').value=41;cover.src=url('cover.jpg');await cover.decode();
 room=boutique(shop);const [plant,seat,...scans]=await Promise.all(['plant','seat','0','3','4'].map(get));
 room.place(plant,-2.12,.228,1.23);room.place(seat,1.85,-.21,.56);
 av=await makeAvatar(binary);actor.add(av.group);
 av.color('hoodie','#b14b26');av.color('tshirt','#c7c3b9');av.color('trenchcoat','#354f48');av.color('jeans','#29333a');
 actor.position.set(-1.50,-1.33,.317);actor.scale.setScalar(.59);
 products=items.map((item,i)=>{
  let mesh,si=['0','3','4'].indexOf(item.id);item.scan=si>=0;
  if(item.scan){
   const m=scans[si].getObjectByProperty('isMesh',true);m.material.side=T.DoubleSide;m.material.map.anisotropy=6;
   if(m.material.isMeshStandardMaterial){m.material.roughness=.95;m.material.metalness=0}
   av.attachScan(item.id,m);mesh=new T.Mesh(m.geometry.clone().center(),m.material.clone())
  }else{mesh=av.product(item.id);mesh.material.side=T.DoubleSide}
  const mini=mesh.clone(),dim=new T.Box3().setFromObject(mesh).getSize(new V());shop.add(mesh,mini);mesh.scale.setScalar(.001);mesh.visible=false;
  return {mesh,mini,dim,small:Math.min(.708/dim.x,.72/dim.y),scale:Math.min(1.573/dim.y,1.825/dim.x)}
 });
 deform=jacketDemo(products[0].mesh);av.equip('tshirt');av.hair('short04');detail=makeSample(binary);shop.add(detail.group);
 $('progress').value=88;
 ui=interface3D(surface,M,cover,hd);screen.add(ui.view('watch'));pointerUpdate=wire();
 xr=wireXR({world,cinema,screen,sphere,watch,stopFilm,view,space,ui,M,hd,refresh,resize,hit,start,move,end,hover:()=>drag?.held});
 refresh();view.setAnimationLoop(tick);
 window.shopDemo={M,ui,action,products,av,space,world,cinema,screen,shop,camera,hit,hd,video,xr,drag:()=>drag?.id,flight:()=>fly?.t};
 $('#loading').remove()
}
boot().catch(e=>{console.error(e);$('#fail').textContent='请用支持 WebGL 2 的浏览器打开。'})

