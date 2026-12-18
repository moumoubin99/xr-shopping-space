const assert=require('assert/strict');
require('./base.cjs')(async({p,shot,sleep})=>{
 const state=()=>p.evaluate(()=>({ ...shopDemo.M,time:shopDemo.video.currentTime,frames:shopDemo.hd.frameCount}));
 const expect=async obj=>{const current=await state();for(let [k,v] of Object.entries(obj))assert.deepEqual(current[k],v,'Expected '+k+' '+v+' got '+current[k])};
 const when=async key=>p.waitForFunction('('+key+')',null,{polling:120});
 const pt=async(id,dx=0,dy=0)=>p.evaluate(([id,dx,dy])=>{
  const {ui,camera}=shopDemo;for(const [name,p] of Object.entries(ui.panes)){
   if(name==='mask'||!p.g.visible)continue;const z=p.zones.find(z=>z.id===id);if(!z)continue;
   let pos=p.g.position.clone().set((z.x+z.w*.5-p.w/2+dx)*p.f,(p.h/2-z.y-z.h*.5-dy)*p.f,0);p.g.localToWorld(pos);pos.project(camera);
   return [(pos.x+1)*innerWidth/2,(1-pos.y)*innerHeight/2]
  } throw Error('no zone '+id);
 },[id,dx,dy]);
 const click=async(id)=>{const xy=await pt(id);await p.mouse.click(...xy);await sleep(85)};
 const pull=async type=>{
  await sleep(1260);
  const [from,to]=await p.evaluate(type=>{
   const {products,camera,M}=shopDemo;const m=products[0].mesh;
   return [0,1].map(n=>{let pt=m.position.clone();
     if(type==='A')pt.set(0,.275-.57*(M.progress+.65*n),.23);
     else pt.set(-.154,.15+.09*n,.15);
     m.localToWorld(pt);pt.project(camera);return [(pt.x+1)*innerWidth/2,(1-pt.y)*innerHeight/2]})
  },type);
  await p.mouse.move(...from);await p.mouse.down();assert.equal(await p.evaluate(()=>shopDemo.drag()),'closure');
  await p.mouse.move(...to,{steps:6});await p.mouse.up();
  let ratio=(await state()).progress;console.log('closure',type,ratio);assert(ratio>.68)
 };
 const sweep=async(id,from,to)=>{await p.mouse.move(...await pt(id,from));await p.mouse.down();await p.mouse.move(...await pt(id,to),{steps:4});await p.mouse.up()};
 await sleep(1000);await shot('front',10);
 await click('help');await expect({modal:'help'});await click('close');await click('hands');await click('sim');await expect({sim:true,frames:0});
 await p.mouse.move(...await pt('pin0'));await shot('finger',300);await click('pin0');await expect({part:'B',near:true});
 await pull('B');await sweep('slide',-118,102);assert((await state()).progress>.94);await shot('peel',240);
 await click('pin1');await expect({part:'A'});await pull('A');await sweep('slide',-117,110);assert((await state()).progress>.95);
 await click('back');await expect({near:false});await click('sizeL');await click('wear');await click('buy');await expect({size:'L',worn:0,bag:[{i:0,size:'L'}]});
 await click('bag');await expect({modal:'bag'});await click('delete0');await expect({bag:[]});await click('close');
 await p.mouse.move(1206,556);await p.mouse.down();await p.mouse.move(635,556,{steps:4});await p.mouse.up();await expect({i:1});await when('!shopDemo.flight()');await click('wear');
 for(let i=2;i<6;i++){await click('right');await click('wear');await expect({worn:i,i})}
 await when('!shopDemo.flight()');await click('hands');await click('sim');await expect({sim:false,frames:0});
 await expect({vr:false});await click('film');await when('shopDemo.video.currentTime>.2');await expect({watch:true});
 await p.mouse.move(652,250);await p.mouse.down();await p.mouse.move(416,258,{steps:4});await p.mouse.up();await sleep(450);await click('play');await expect({paused:true});
 await click('hide');await p.mouse.click(140,210);await expect({controls:true});await click('back');await expect({watch:false});
 await click('help');await p.setInputFiles('input','content/film.mp4');await when('shopDemo.M.watch&&shopDemo.video.currentTime>.12');await expect({local:true});await p.keyboard.press('Escape');await click('help');await click('import');await expect({local:false});
 await click('stereo');await expect({stereo:true});await shot('twin',500);await p.keyboard.press('s');await expect({stereo:false});await expect({vr:false});
 console.log('PASS user-facing buttons, six garments, gestures, labels, zipper, flap, shopping bag, panorama playback, custom mp4, stereo and return')
},{w:1280,h:800,path:process.argv[2]})
