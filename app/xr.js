import * as T from 'three';
const V=T.Vector3,Q=T.Quaternion;
export function wireXR({world,cinema,screen,sphere,watch,stopFilm,view,space,ui,M,hd,refresh,resize,hit,start,move,end,hover}){
 const head=new V(),heading=new T.Euler(0,0,0,'YXZ'),axes=new Q(),tracks=new Map(),waiting=new Set(),pressed=new Set();
 let session=null,ar=false,place=true,orientFilm=false,lastInfo=0,busy=false,notice='',desktop=null;
 const rig=new T.Group();world.add(rig);
 function align(reorient=false){place=true;orientFilm=reorient}
 function syncPointers(){
  const destination=M.watch?cinema:world;
  if(rig.parent!==destination){destination.add(rig);for(const p of tracks.values())p.group.visible=false}
  rig.visible=M.xr&&(!M.watch||M.controls)
 }
 function pointer(side){
  if(tracks.has(side))return tracks.get(side);
  const group=new T.Group();rig.add(group);
  const joints=new T.InstancedMesh(new T.SphereGeometry(1,9,6),new T.MeshBasicMaterial({color:0xe7ffba,transparent:true,opacity:.81,depthWrite:false}),25);joints.frustumCulled=false;
  const segments=new Float32Array(25*6);
  const wire=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(segments,3)),new T.LineBasicMaterial({color:0xedffd3,transparent:true,opacity:.98}));wire.frustumCulled=false;
  const beam=new T.Line(new T.BufferGeometry().setFromPoints([new V(),new V()]),new T.LineBasicMaterial({color:0xecffdf,transparent:true,opacity:.66,depthTest:false}));beam.frustumCulled=false;
  const dot=new T.Mesh(new T.SphereGeometry(.009,14,10),new T.MeshBasicMaterial({color:0xd9ff90,transparent:true,depthTest:false,depthWrite:false}));
  group.add(beam,dot,joints,wire);wire.renderOrder=joints.renderOrder=58;beam.renderOrder=59;dot.renderOrder=65;
  const entry={group,beam,dot,wire,segments,joints,r:new T.Ray()};tracks.set(side,entry);return entry
 }
 const mat=new T.Matrix4();
 function paint(p,h,tip,target,down){
  p.group.visible=true;p.wire.visible=p.joints.visible=!!h&&!M.watch;p.dot.visible=p.beam.visible=!hover()&&(!M.watch||M.controls);
  p.dot.position.copy(target);p.dot.scale.setScalar((down?1.6:1)*Math.max(.7,head.distanceTo(target)*.83));p.dot.material.color.setHex(down?0xffffff:0xcaff6c);
  const pos=p.beam.geometry.attributes.position;pos.setXYZ(0,tip.x,tip.y,tip.z);pos.setXYZ(1,target.x,target.y,target.z);pos.needsUpdate=true;
  if(!h)return;
  let n=0,d=0;
  for(let i=0;i<h.joints.length;i++){
   const j=h.joints[i];if(!j)continue;
   const a=i===4||i===9?.0075:.0045;
   p.joints.setMatrixAt(n++,mat.makeScale(a,a,a).setPosition(j.x,j.y,j.z));
   if(!i)continue;
   const prev=h.joints[[1,5,10,15,20].includes(i)?0:i-1];
   if(prev){p.segments.set([prev.x,prev.y,prev.z,j.x,j.y,j.z],d);d+=6}
  }
  p.joints.count=n;p.joints.instanceMatrix.needsUpdate=true;p.wire.geometry.setDrawRange(0,d/3);p.wire.geometry.attributes.position.needsUpdate=true
 }
 function process(t,frame){
  if(!session||busy)return;
  const ref=view.xr.getReferenceSpace(),pose=frame.getViewerPose(ref);
  if(pose){
   head.copy(pose.transform.position);heading.setFromQuaternion(axes.copy(pose.transform.orientation));
   if(place){
    const rigSpace=M.watch?screen:space;
    rigSpace.scale.setScalar(.352);rigSpace.rotation.set(0,heading.y,0);
    rigSpace.position.set(0,-.078,-1.76).applyQuaternion(rigSpace.quaternion).add(head);
    rigSpace.updateMatrixWorld(true);
    if(M.watch&&orientFilm)sphere.rotation.y=heading.y-Math.PI/2;
    place=orientFilm=false
   }
  }
  for(let p of tracks.values())p.group.visible=false;
  M.aim=null;const rows=hd.read(frame,ref,session.inputSources,t);
  const seen=rows.filter(h=>!h.lost);
  for(let h of rows)if(h.lost)end(null,h.side,true);
  if(!pose){for(let k of tracks.keys())end(null,k,true);return}
  for(let source of session.inputSources){
   const side=source.handedness||'none',h=source.hand?seen.find(h=>h.side===side):null;
   if(source.hand&&!h)continue;
   const p=pointer(side),r=p.r;
   let aim=source.targetRaySpace&&frame.getPose(source.targetRaySpace,ref)?.transform;
   if(aim){
    r.origin.copy(aim.position);r.direction.set(0,0,-1).applyQuaternion(axes.copy(aim.orientation)).normalize()
   }else if(h){
    r.origin.copy(h.tip);r.direction.subVectors(h.tip,h.wrist).normalize()
   }else{end(null,side,true);continue}
   let grip=!h&&source.gripSpace&&frame.getPose(source.gripSpace,ref)?.transform;
   let proxy=h||(grip?{center:new V().copy(grip.position),rotation:new Q().copy(grip.orientation)}:null);
   const pos=proxy?.center||r.at(.5,new V());
   const d=pos.clone().sub(head).applyQuaternion(space.quaternion.clone().invert()),x=d.x*955,y=-d.y*955;
   const down=h?h.down:waiting.delete(source);
   if(down)start(r,side,x,y,proxy);
   move(r,side,x,y,proxy);
   const wasWatching=M.watch;
   if(h?h.up:!pressed.has(source))end(r,side);
   if(!session||wasWatching!==M.watch)return;
   const focus=hit(r);if(focus.id.startsWith("pin"))M.aim=focus.id;
   paint(p,h,h?h.center:r.origin,focus.point,h?h.pinch:pressed.has(source))
  }
  if(!M.watch&&t-lastInfo>225){
   const status=hover()?'拿在手中':seen.length?(seen.length>1?'双手已连接':seen[0].side==='left'?'左手已连接':'右手已连接'):session.inputSources.length?'等待手势':'等待双手';
   M.stats=seen.map(h=>(h.side==='left'?'左':'右')+'手 '+h.validCount+'/25   '+Math.round(h.distance*1000)+' mm  '+(h.pinch?'捏合':'张开')).join('     ')||'等待手部数据';
   if(hd.recording)M.stats+='    ● '+hd.frameCount+' 帧';
   const dirty=M.handStatus!==status||M.modal==='hands';M.handStatus=status;lastInfo=t;if(dirty)ui.draw()
  }
 }
 function leave(closed){
  if(!closed||closed!==session)return;
  session=null;
  for(let k of tracks.keys())end(null,k,true);
  rig.visible=false;waiting.clear();pressed.clear();hd.reset();
  M.xr=M.vr=ar=false;M.modal='';M.handStatus='';M.aim=null;M.stats='';
  if(desktop){M.stereo=desktop.stereo;M.sim=desktop.sim;desktop=null}
  space.position.set(0,0,-5);space.quaternion.identity();space.scale.setScalar(1);
  place=true;orientFilm=false;
  if(M.watch)stopFilm();else{resize();refresh()}
  if(notice){ui.toast(notice,3000);notice=''}
 }
 async function exit(msg=''){
  const active=session;if(!active)return;
  notice=msg;
  try{await active.end()}catch{if(active===session)ui.toast('请使用系统菜单退出头显',3000)}
 }
 async function enter(requestAR){
  if(session||busy||M.watch)return;
  if(!navigator.xr?.requestSession){M.err='当前浏览器不支持头显模式。';ui.draw();return}
  busy=true;let current;
  try{
   current=await navigator.xr.requestSession(requestAR?'immersive-ar':'immersive-vr',{optionalFeatures:['hand-tracking','local-floor']});
   session=current;ar=requestAR;place=true;orientFilm=false;
   desktop={stereo:M.stereo,sim:M.sim};
   // Three.js restores its framebuffer during the same end event. Resize only afterwards.
   current.addEventListener('end',()=>queueMicrotask(()=>leave(current)),{once:true});
   current.addEventListener('selectstart',e=>{if(session===current&&!e.inputSource.hand){pressed.add(e.inputSource);waiting.add(e.inputSource)}});
   current.addEventListener('selectend',e=>pressed.delete(e.inputSource));
   current.addEventListener('inputsourceschange',e=>{if(session===current)for(let src of e.removed||[]){pressed.delete(src);waiting.delete(src);end(null,src.handedness,true)}});
   current.addEventListener('visibilitychange',()=>{if(session===current&&current.visibilityState!=='visible')for(let k of tracks.keys())end(null,k,true)});
   // During VR setup the only eligible render target is already the film scene.
   M.vr=!ar;
   view.xr.setReferenceSpaceType('local');await view.xr.setSession(current);
   if(session!==current)return;
   M.xr=true;M.stereo=false;M.sim=false;M.modal='';M.handStatus='';ui.move(1480);
   if(ar)refresh();else return watch()
  }catch(e){
   if(current&&current===session){try{await current.end()}catch{}leave(current)}
   M.modal='device';M.err=(requestAR?'无法开启透视':'无法开启沉浸模式')+'，请检查浏览器权限和连接。';ui.draw()
  }finally{busy=false}
 }
 return {enter,process,head,align,exit,syncPointers,get ar(){return ar}}
}
