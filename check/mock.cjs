'use strict';
/*
 * Node / Playwright only, never bundled with the storefront.
 *
 * const {install} = require('./check/mock.cjs');
 * await install(page, {width:1080,height:760}); // before goto
 * await page.goto(url); await page.click('#enter');  // the app owns the session
 * await page.evaluate(async () => {
 *   __xr.head([0,0,0],[0,0,0]);                  // [x,y,z], yaw/pitch/roll in radians
 *   __xr.point('right',[.25,-.1,-1.2]);          // point along the eye-to-target ray
 *   await __xr.wait(3);
 *   __xr.pinch('right',true); await __xr.wait(5);
 *   __xr.move('right',[.14,-.10,-.35]); await __xr.wait(3);
 *   __xr.pinch('right',false); await __xr.wait(5);
 *   return {summary:__xr.status(),events:__xr.log()};
 * });
 *
 * node check/mock.cjs   runs the self-test using a blank page.
 */
function initMock(options={}) {
  const opt={width:1080,height:760,fov:82,stereo:false,fps:72,ipd:.064,...options};
  const names=['wrist','thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip',
    ...['index','middle','ring','pinky'].flatMap(f=>['metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip'].map(p=>f+'-finger-'+p))];
  const sides=['left','right'];
  const add=(a,b)=>a.map((x,i)=>x+b[i]);
  const sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const mul=(a,s)=>a.map(x=>x*s);
  const unit=a=>mul(a,1/(Math.hypot(...a)||1));
  const vec=a=>Array.isArray(a)?a.slice(0,3):[a.x,a.y,a.z];
  const quat=a=>Array.isArray(a)?a.slice(0,4):[a.x,a.y,a.z,a.w];
  const xyz=([x,y,z])=>({x,y,z,w:1});
  const id=[0,0,0,1],zero=[0,0,0];
  function mult([x,y,z,w],[a,b,c,d]){
    return [w*a+x*d+y*c-z*b,w*b+y*d+z*a-x*c,w*c+z*d+x*b-y*a,w*d-x*a-y*b-z*c];
  }
  const inv=([x,y,z,w])=>[-x,-y,-z,w];
  const rotate=(p,q)=>mult(mult(q,[...p,0]),inv(q)).slice(0,3);
  const axis=(x,y,z,v)=>[...mul([x,y,z],Math.sin(v/2)),Math.cos(v/2)];
  const angles=([yaw=0,pitch=0,roll=0])=>mult(mult(axis(0,1,0,yaw),axis(1,0,0,pitch)),axis(0,0,1,roll));
  const facing=d=>angles([Math.atan2(-d[0],-d[2]),Math.atan2(d[1],Math.hypot(d[0],d[2])),0]);
  class Transform {
    constructor(p=zero,q=id) {
      this.p=vec(p);this.q=unit(quat(q));
      this.position=xyz(this.p);
      const [x,y,z,w]=this.q;this.orientation={x,y,z,w};
      this.matrix=new Float32Array([
        1-2*y*y-2*z*z,2*(x*y+z*w),2*(x*z-y*w),0,
        2*(x*y-z*w),1-2*x*x-2*z*z,2*(y*z+x*w),0,
        2*(x*z+y*w),2*(y*z-x*w),1-2*x*x-2*y*y,0,...this.p,1]);
    }
    get inverse(){const q=inv(this.q);return new Transform(rotate(mul(this.p,-1),q),q);}
    compose(o){return new Transform(add(this.p,rotate(o.p,this.q)),mult(this.q,o.q));}
  }
  function fire(target,type,extra={}){
    target.dispatchEvent(Object.assign(new Event(type),extra));
  }
  const featureSet=new Set(['viewer','local','local-floor','bounded-floor','unbounded','hand-tracking']);
  if(opt.hands===false)featureSet.delete('hand-tracking');
  const logs=[];
  let session=null,head=new Transform(),frames=0,clock=0,lastRequest=null;
  const note=(event,info={})=>{
    logs.push({frame:frames,t:Math.round(clock*1000)/1000,event,...info});
    if(logs.length>512)logs.shift();
  };
  const state={};
  for (const side of sides){
    const sign=side==='right'?1:-1;
    const hand=new Map(names.map((jointName,i)=>[jointName,{side,jointName,i}]));
    const source={handedness:side,hand,targetRayMode:'tracked-pointer',profiles:['generic-hand-select','generic-hand'],
      targetRaySpace:{side,type:'ray'},gripSpace:{side,type:'grip'},gamepad:null};
    const tip=[sign*.17,-.16,-.42];
    state[side]={side,source,sign,visible:true,tracked:true,gap:.061,tip,dir:unit(tip),mask:new Set()};
  }
  function get(side){if(!sides.includes(side))throw RangeError('expected left or right');return state[side];}
  function points(s){
    const sign=s.sign,q=facing(s.dir),base=s.tip;
    const fromTip=(x,y,z)=>add(base,rotate([x*sign,y,z],q));
    const entries=[];
    function joint(p,r){entries.push({transform:new Transform(p,q),radius:r,emulatedPosition:false});}
    joint(fromTip(0,0,.173),.019);
    joint(fromTip(-.024,-.004,.137),.013);
    joint(fromTip(-.039,-.004,.088),.011);
    joint(fromTip(-Math.max(.024,s.gap*.89),-.006,.045),.009);
    joint(fromTip(-s.gap,0,0),.0085);
    for(let finger=0;finger<4;finger++){
      const x=finger*.019,tip=[0,-.008,.001,.020][finger];
      const curve=finger?Math.max(0,.06-s.gap)*.68:0;
      joint(fromTip(.48*x,0,.14),.012);
      joint(fromTip(x,0,.083+tip*.32),.011);
      joint(fromTip(x,-curve*.38,.045+tip*.68),.009);
      joint(fromTip(x,-curve*.82,.02+tip+.30*curve),.0078);
      joint(fromTip(x,-curve,tip+.71*curve),.007);
    }
    return {entries,ray:new Transform(base,q),grip:entries[0].transform};
  }
  function updateSources(){
    if(!session||session.ended)return;
    const before=session.inputSources;
    const next=session.enabledFeatures.includes('hand-tracking')?sides.filter(k=>state[k].visible).map(k=>state[k].source):[];
    const added=next.filter(x=>!before.includes(x)),removed=before.filter(x=>!next.includes(x));
    session.inputSources=next;
    if(added.length||removed.length)fire(session,'inputsourceschange',{session,added,removed});
  }
  class Reference extends EventTarget {
    constructor(type,t=new Transform()){super();this.type=type;this.origin=t;}
    getOffsetReferenceSpace(t){return new Reference(this.type,this.origin.compose(t));}
  }
  function projection(s){
    const a=opt.width/opt.height/(opt.stereo?2:1);
    const y=1/Math.tan(opt.fov*Math.PI/360),n=s.renderState.depthNear,f=s.renderState.depthFar;
    return new Float32Array([y/a,0,0,0,0,y,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]);
  }
  function makeFrame(s){
    const viewer=head,handData={};
    for(const src of s.inputSources) {
      const st=state[src.handedness];
      if(st.tracked)handData[st.side]={...points(st),mask:new Set(st.mask)};
    }
    function relative(t,ref){
      if(!ref)return t;
      const base=ref.type==='viewer'?viewer.compose(ref.origin):ref.origin;
      return base?base.inverse.compose(t):t;
    }
    return {session:s,predictedDisplayTime:clock,
      getViewerPose(ref){
        const transform=relative(viewer,ref);
        return {transform,emulatedPosition:false,views:(opt.stereo?['left','right']:['none']).map(eye=>({
          eye,projectionMatrix:projection(s),
          transform:eye==='none'?transform:transform.compose(new Transform([eye==='left'?-opt.ipd/2:opt.ipd/2,0,0]))
        }))};
      },
      getJointPose(space,ref){
        const p=handData[space?.side],j=p?.entries[space?.i];
        if(!j||p.mask.has(space.i))return null;
        return {...j,transform:relative(j.transform,ref)};
      },
      getPose(space,ref){
        if(space?.jointName)return this.getJointPose(space,ref);
        const transform=handData[space?.side]?.[space?.type]??space?.origin;
        return transform?{transform:relative(transform,ref),emulatedPosition:false}:null;
      },
      fillPoses(spaces,ref,out){
        let good=true,i=0;
        for(const sp of spaces){const v=this.getPose(sp,ref);if(v)out.set(v.transform.matrix,16*i);else{out.fill(NaN,16*i,16*i+16);good=false;}i++;}
        return good;
      },
      fillJointRadii(spaces,out){
        let good=true,i=0;
        for(const sp of spaces){const v=this.getJointPose(sp,null);out[i++]=v?.radius??NaN;if(!v)good=false;}
        return good;
      }
    };
  }
  const waiters=new Set();
  function wait(n=4){
    if(!session||session.ended)return Promise.reject(Error('no active mock XR session'));
    return new Promise((resolve,reject)=>{
      const w={target:frames+n,resolve,reject};waiters.add(w);
      w.timer=setTimeout(()=>{waiters.delete(w);reject(Error('mock XR frame timeout '+frames+' / '+w.target));},30000);
    });
  }
  function checkWaiters(ended=false){
    for(const w of waiters)if(ended||frames>=w.target){
      clearTimeout(w.timer);waiters.delete(w);
      if(ended)w.reject(Error('mock XR session ended'));else w.resolve(frames);
    }
  }
  class Session extends EventTarget {
    constructor(features){
      super();this.environmentBlendMode='opaque';this.visibilityState='visible';this.interactionMode='world-space';
      this.renderState={depthNear:.025,depthFar:100};this.inputSources=[];this.enabledFeatures=features;
      this.ended=false;this.frameRate=opt.fps;this.seq=0;this.callbacks=new Map();this.raf=null;
    }
    updateRenderState(x){Object.assign(this.renderState,x);}
    async requestReferenceSpace(type){note('space',{type});return new Reference(type);}
    requestAnimationFrame(callback){
      if(this.ended)return 0;
      const id=++this.seq;this.callbacks.set(id,callback);
      if(this.raf===null)this.raf=requestAnimationFrame(()=>{
        this.raf=null;if(this.ended)return;
        frames++;clock+=1000/opt.fps;
        const f=makeFrame(this),batch=[...this.callbacks.values()];this.callbacks.clear();
        for(const cb of batch)cb(clock,f);
        checkWaiters();
      });
      return id;
    }
    cancelAnimationFrame(id){this.callbacks.delete(id);}
    async end(){
      if(this.ended)return;
      this.ended=true;this.callbacks.clear();if(this.raf!==null)cancelAnimationFrame(this.raf);
      note('end');checkWaiters(true);fire(this,'end',{session:this});
    }
  }
  class Layer{
    constructor(s,g){this.framebufferWidth=opt.width;this.framebufferHeight=opt.height;this.framebuffer=null;this.ignoreDepthValues=true;this.fixedFoveation=0;}
    getViewport(v){const width=opt.width/(opt.stereo?2:1);return {x:v.eye==='right'?width:0,y:0,width,height:opt.height};}
  }
  const device=new EventTarget();
  device.isSessionSupported=async mode=>['immersive-vr','immersive-ar','inline'].includes(mode);
  device.requestSession=async(mode,opts={})=>{
    lastRequest={mode,required:[...(opts.requiredFeatures||[])],optional:[...(opts.optionalFeatures||[])]};
    note('requestSession',lastRequest);
    if(!await device.isSessionSupported(mode)||lastRequest.required.some(f=>!featureSet.has(f)))throw new DOMException('unsupported mock feature','NotSupportedError');
    if(session&&!session.ended)throw new DOMException('session already open','InvalidStateError');
    const enabled=[...new Set(['viewer','local',...lastRequest.required,...lastRequest.optional.filter(f=>featureSet.has(f))])];
    session=new Session(enabled);if(mode==="immersive-ar")session.environmentBlendMode="alpha-blend";clock=performance.now();updateSources();
    const opened=session;
    setTimeout(()=>{if(!opened.ended)fire(opened,'inputsourceschange',{session:opened,added:[...opened.inputSources],removed:[]});},0);
    return opened;
  };
  const define=(o,k,value)=>Object.defineProperty(o,k,{value,configurable:true,writable:true});
  define(navigator,'xr',device);
  define(window,'XRWebGLBinding',undefined);define(window,'XRWebGLLayer',Layer);
  define(window,'XRRigidTransform',Transform);define(window,'XRHand',Map);
  for(const k of ['WebGLRenderingContext','WebGL2RenderingContext'])if(window[k])define(window[k].prototype,'makeXRCompatible',async()=>{});
  function summary(s){
    const {entries}=points(s);
    return {side:s.side,visible:s.visible,tracked:s.tracked,distance:s.gap,
      tip:s.tip,dir:s.dir,wrist:entries[0].transform.p,center:mul(add(s.tip,entries[4].transform.p),.5),missing:[...s.mask]};
  }
  const api={
    status(){return {active:!!session&&!session.ended,frames,timeMs:clock,lastRequest,features:session?.enabledFeatures,
      position:head.p,orientation:head.q,sourceCount:session?.inputSources.length??0,hands:sides.map(k=>summary(state[k]))};},
    log(){return logs.slice();},wait,
    head(p=zero,ypr=zero){head=new Transform(p,ypr.length===4?ypr:angles(ypr));note('head',{p:head.p,q:head.q});},
    point(side,target,config={}){
      const s=get(side),end=vec(target),from=vec(config.from||head.p),line=sub(end,from);
      if(Math.hypot(...line)<1e-6)throw RangeError('point target coincides with origin');
      s.dir=unit(line);
      const reach=config.reach??Math.min(.445,Math.hypot(...line)*.86);
      s.tip=add(from,mul(s.dir,reach));
      note('point',{side,target:end,from,reach});return summary(s);
    },
    move(side,pos,dir){
      const s=get(side);s.tip=vec(pos);if(dir)s.dir=unit(vec(dir));
      note('move',{side,tip:s.tip,dir:s.dir});return summary(s);
    },
    pinch(side,closed=true){
      const s=get(side);s.gap=typeof closed==='number'?closed:closed?.012:.061;
      note('pinch',{side,gap:s.gap});return summary(s);
    },
    visible(side,value=true){get(side).visible=!!value;updateSources();note('visible',{side,value});},
    tracked(side,value=true){get(side).tracked=!!value;note('tracked',{side,value});},
    mask(side,indices=[]){get(side).mask=new Set(indices.map(k=>typeof k==='number'?k:names.indexOf(k)));note('mask',{side,indices});},
    select(side,type='selectstart'){fire(session,type,{inputSource:get(side).source,frame:makeFrame(session)});note(type,{side});},
    end(){return session?.end();}
  };
  define(window,'__xr',api);
}
async function install(page,options={}){await page.addInitScript(initMock,options);}
module.exports={install,initMock};

if(require.main===module){
  const assert=require('node:assert/strict');
  const {chromium}=require('playwright');
  const {buildSync}=require('esbuild');
  const fixture=buildSync({stdin:{resolveDir:__dirname,contents:`
    import * as T from 'three';
    import {createHands} from '../app/hands.js';
    const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});
    renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(75,1,.025,100);
    const box=new T.Mesh(new T.BoxGeometry(.25,.25,.25),new T.MeshBasicMaterial({color:0xfdab53}));
    box.position.z=-1;scene.add(box);
    const hands=createHands();hands.startRecording();
    window.events=[];
    const run=async()=>{
      const session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['hand-tracking']});
      await renderer.xr.setSession(session);
      renderer.setAnimationLoop((t,frame)=>{
        if(!frame)return;
        const ref=renderer.xr.getReferenceSpace(),pose=frame.getViewerPose(ref);
        const rows=hands.read(frame,ref,session.inputSources,t);
        for(const h of rows)if(h.down||h.up||h.lost)events.push([h.side,h.down,h.up,h.lost]);
        const h=rows.find(h=>h.side==='right');
        if(h&&!h.lost){
          const d=h.tip.clone().sub(h.wrist).normalize();
          const v=new T.Vector3(0,0,-1).applyQuaternion(h.rotation);
          window.latest={tip:h.tip.toArray(),dir:d.toArray(),align:v.dot(d),valid:h.validCount,eyes:pose.views.length,head:pose.transform.p};
        }
        renderer.render(scene,camera);
      });
      window.done=async()=>{
        renderer.setAnimationLoop(null);
        await session.end();
        return {events,latest,count:hands.stopRecording(),log:__xr.log()};
      };
    };window.run=run;
  `},bundle:true,minify:true,format:'iife',write:false}).outputFiles[0].text;
  (async()=>{
    const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,
      args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking','--disable-extensions','--disable-features=WebXR']});
    try{
      for(const stereo of [false,true]){
        const page=await browser.newPage(),errors=[];
        page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
        await install(page,{width:640,height:400,stereo});
        await page.goto('data:text/html,<title>XR mock</title>');
        await page.addScriptTag({content:fixture});
        const result=await page.evaluate(async()=>{
          await window.run();await __xr.wait(3);
          __xr.head([.015,0,0],[.045,.012,0]);
          __xr.point('right',[.3,-.1,-1.2]);await __xr.wait(2);
          const aimed=window.latest;
          __xr.pinch('right',true);await __xr.wait(5);
          __xr.move('right',[.18,-.09,-.34]);await __xr.wait(2);
          __xr.pinch('right',false);await __xr.wait(5);
          __xr.pinch('left',true);await __xr.wait(5);
          __xr.mask('left',[9]);await __xr.wait(2);
          __xr.visible('left',false);await __xr.wait(2);
          __xr.visible('left',true);__xr.mask('left',[]);await __xr.wait(5);
          const out=await window.done();
          return {...out,aimed,status:__xr.status()};
        });
        assert.deepEqual(errors,[]);
        assert.equal(result.latest.eyes,stereo?2:1);
        assert.equal(result.latest.valid,25);
        assert.ok(result.latest.align>.9999);
        const {tip,dir}=result.aimed;
        const t=(-1.2-tip[2])/dir[2];
        assert.ok(Math.abs(tip[0]+dir[0]*t-.3)<1e-5 && Math.abs(tip[1]+dir[1]*t+.1)<1e-5);
        assert.deepEqual(result.events,[['right',true,false,false],['right',false,true,false],['left',true,false,false],['left',false,true,true]]);
        assert.equal(result.status.active,false);
        console.log(JSON.stringify({stereo,records:result.count,edges:result.events,eyes:result.latest.eyes,valid:result.latest.valid,commands:result.log.length,errors}));
        await page.close();
      }
    } finally {await browser.close();}
  })().catch(e=>{console.error(e);process.exitCode=1;});
}
