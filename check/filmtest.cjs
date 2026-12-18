const assert=require('node:assert/strict'),{install}=require('./mock.cjs');
require('./base.cjs')(async({p,go,sleep,shot})=>{
 const wait=async condition=>p.waitForFunction(condition,null,{polling:90,timeout:15000});
 const frames=async n=>p.evaluate(n=>__xr.wait(n),n);
 const status=async()=>p.evaluate(()=>{
  const {M,shop,products,av,world,cinema,ui,video}=shopDemo;
  const contained=o=>cinema.getObjectById(o.id)!==undefined;
  return {watch:M.watch,vr:M.vr,xr:M.xr,visible:shop.visible,playing:!video.paused,controls:M.controls,objects:[shop,av.group,...products.flatMap(a=>[a.mini,a.mesh])].filter(contained).length,
  panels:Object.keys(ui.panes).filter(k=>ui.view(k).visible),state:[M.i,M.worn,M.size,M.near,M.part,M.progress,M.yaw,M.zoom,M.bag.length],counts:window.counts}
 });
 await p.evaluate(()=>{
   const {world,cinema,M}=shopDemo;
   window.counts={shop:0,film:0,overlap:0};
   world.onBeforeRender=()=>{counts.shop++;if(M.vr||M.watch)counts.overlap++};
   cinema.onBeforeRender=()=>{counts.film++}
 });
 const movie=async()=>{
  await wait(()=>shopDemo.M.watch&&shopDemo.video.currentTime>0);
  const o=await status();
  assert(o.watch&&o.playing&&!o.visible);assert.equal(o.objects,0);assert.deepEqual(o.panels,['watch']);assert.equal(o.counts.overlap,0)
 };
 const restored=async(before)=>{
   await wait(()=>!shopDemo.M.watch);const q=await status();assert(q.visible&&!q.playing&&!q.vr);assert.deepEqual(q.state,before);assert.equal(q.counts.overlap,0)
 };
 const pinch=async id=>p.evaluate(async id=>{
  const s=shopDemo;let v;
  for(const [name,p] of Object.entries(s.ui.panes)){
   if(!p.g.visible||name==='mask')continue;
   const z=p.zones.find(b=>b.id===id);if(!z)continue;
   const loc=p.g.position.clone().set((z.x+z.w/2-p.w/2)*p.f,(p.h/2-z.y-z.h/2)*p.f,0);v=p.g.localToWorld(loc).toArray();break
  }
  if(!v)throw Error('missing '+id);
  __xr.point('right',v);await __xr.wait(3);__xr.pinch('right',true);await __xr.wait(5);__xr.pinch('right',false);
  try{await __xr.wait(5)}catch(e){if(!String(e).includes('mock XR session ended'))throw e}
 },id);
 await sleep(500);await go('wear');await go('sizeL');await go('buy');await go('pin1');await sleep(900);
 const base=(await status()).state;await go('film');await movie();
 for(const id of ['left','right','wear','pin0','near','hands','device','buy','sizeM','pick5','help'])await go(id);
 assert.deepEqual((await status()).state,base);await shot('movie-only',100);
 await go('hide');await sleep(300);assert.deepEqual((await status()).panels,[]);await shot('landscape-only',10);
 await p.keyboard.press('Escape');await restored(base);await shot('resume-details',350);await go('back');
 await go('right');await go('wear');await go('sizeS');await sleep(1500);
 const look=(await status()).state;await go('device');await go('enterAR');await frames(6);await pinch('film');await movie();
 assert((await status()).xr&&!(await status()).vr);
 await pinch('back');await frames(3);await restored(look);assert((await status()).xr);await go('device');await sleep(500);
 await go('device');await go('enterVR');await frames(6);await movie();assert((await status()).vr);await shot('only-film-xr',20);
 await pinch('back');await sleep(300);await restored(look);assert(!(await status()).xr);
 await go('device');await go('enterVR');await frames(4);await movie();await p.evaluate(()=>__xr.end());await restored(look);
 await p.evaluate(()=>{window.savedPlay=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=()=>Promise.reject(Error('test playback rejected'))});
 await go('device');await go('enterVR');await sleep(650);await restored(look);
 await p.evaluate(()=>{HTMLMediaElement.prototype.play=window.savedPlay});await go('device');await go('enterAR');await frames(4);assert((await status()).xr);await go('device');
 const check=await status();console.log('Verified separate desktop, MR and VR playback, system exit, playback rejection, shop state',check.counts);
 assert(check.counts.film>12&&check.counts.shop>12&&check.counts.overlap===0)
},{init:p=>install(p,{width:1200,height:750,stereo:true,fov:86,fps:40}),w:1200,h:750,path:process.argv[2]})
