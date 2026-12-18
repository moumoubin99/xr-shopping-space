const {install}=require('./mock.cjs');
const assert=require('assert');
require('./base.cjs')(async({p,go,sleep,shot})=>{
 await go('device');await go('enterAR');
 console.log('session',JSON.stringify(await p.evaluate(()=>[shopDemo.M.err,shopDemo.M.xr,__xr.status().lastRequest])));
 await p.evaluate(async()=>{__xr.visible('right',true);__xr.visible('left',true);await __xr.wait(5)});
 const state=async()=>p.evaluate(()=>{let {M,hd}=shopDemo;return [M.xr,M.i,M.worn,M.modal,M.handStatus,M.stats,hd.frameCount,shopDemo.drag(),M.near,M.part,M.progress]});
 const at=async(id,doit=true)=>p.evaluate(async([id,doit])=>{
 const S=shopDemo;
 function pt(id){for(const [name,p] of Object.entries(S.ui.panes)){if(!p.g.visible||name==="mask")continue;const z=p.zones.find(b=>b.id===id);if(!z)continue;
 const v=p.g.position.clone().set((z.x+z.w*.5-p.w/2)*p.f,(p.h/2-z.y-z.h*.5)*p.f,0);return p.g.localToWorld(v).toArray()}
 if(id==='cloth')return S.space.localToWorld(S.space.position.clone().set(.29,-.09,.685)).toArray();
 if(id==='blank')return [-.90,-.1,-.81];
 throw Error('no target '+id)}
 const a=pt(id);__xr.point('right',a);await __xr.wait(3);if(doit){__xr.pinch('right',true);await __xr.wait(6);__xr.pinch('right',false);await __xr.wait(6)}return a
 },[id,doit]);
 console.log('init',await state());await shot('xrmr',10);
 await at('wear');console.log('wear',await state());assert.equal((await state())[2],0);
 await at('hands');console.log('hands',await state());await at('record');await at('close');await at('cloth',false);
 await p.evaluate(async()=>{__xr.pinch('right',true);await __xr.wait(8)});console.log('hold',await state());await shot('xrg',1);
 assert.equal((await state())[7],'cloth');
 await p.evaluate(async()=>{__xr.tracked('right',false);await __xr.wait(5)});assert.equal((await state())[7],undefined);
 await p.evaluate(async()=>{__xr.tracked('right',true);__xr.pinch('right',false);await __xr.wait(6)});
 await at('pin1');console.log('pin',await state());assert.equal((await state())[9],'A');
 await at('slide');await p.evaluate(async()=>{
  const s=shopDemo,m=s.products[0].mesh;
  let h=.275-s.M.progress*.57;
  for(let step=0;step<=5;step++){
    const pos=m.localToWorld(m.position.clone().set(0,h-step*.044,.23)).toArray();
    __xr.point('right',pos);if(!step){await __xr.wait(4);__xr.pinch('right',true)}
    await __xr.wait(4)
  }
  __xr.pinch('right',false);await __xr.wait(4)
 });assert((await state())[10]>.76);console.log('hand slider ok');await at('back');await at('right');console.log('next',await state());assert.equal((await state())[1],1);
 await at('device').catch(e=>{if(!e.message.includes('mock XR session ended'))throw e});await sleep(380);
 console.log('end',await state(),await p.evaluate(()=>JSON.parse(shopDemo.hd.exportJSON()).frames.filter(f=>f.hands.length===2).length));
 assert(!(await state())[0]);assert((await state())[6]>5);
 await go('hands');await go('export');
 const data=await p.locator('textarea').inputValue();const source=await p.evaluate(async()=>await (await fetch(document.querySelector('#raw a').href)).text());assert.equal(data,source);
 require('fs').writeFileSync('check/simulated-joints.json',data);await p.locator('dialog button').first().click();
 const trace=JSON.parse(require('fs').readFileSync('check/simulated-joints.json'));console.log('JSON output and download contents verified',trace.frames.length);assert(trace.jointNames.length===25);await go('close');
 await go('device');await go('enterVR');await p.evaluate(async()=>await __xr.wait(5));await shot('xrv',1);assert(await p.evaluate(()=>shopDemo.M.watch&&!shopDemo.shop.visible));await go('back')
},{init:p=>install(p,{width:940,height:628,stereo:false,fov:70,fps:36}),w:1000,h:660});
