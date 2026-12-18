import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {JOINT_NAMES,createHands} from './app/hands.js';
const ref={};
function source(side,d=.055){
  const joints=new Map();
  for(let i=0;i<25;i++)joints.set(JOINT_NAMES[i],{
    transform:{position:{x:i===4?0:i===9?d:i*.002,y:1,z:-.4},
      orientation:{x:0,y:.5,z:0,w:Math.sqrt(.75)}},radius:.006+i*.0001});
  return {hand:joints,handedness:side};
}
const frame={ getJointPose(joint,space){assert.equal(space,ref);if(joint.invalid)throw Error('tracking');return joint;} };
const right=(d)=>source('right',d);
const left=(d)=>source('left',d);

test('standard order, no controller injection, clean poses in either hand',()=>{
  assert.equal(JOINT_NAMES.length,25);
  assert.deepEqual([0,4,9,11,19,24].map(i=>JOINT_NAMES[i]),['wrist','thumb-tip','index-finger-tip','middle-finger-phalanx-proximal','ring-finger-tip','pinky-finger-tip']);
  const h=createHands();
  const hands=h.read(frame,ref,[right(.06),{handedness:'left',gamepad:{}},source('none'),left(.025)],0);
  assert.deepEqual(hands.map(x=>x.side),['left','right']);
  assert.equal(hands[0].validCount,25);assert.equal(hands[1].distance,.06);
  assert.deepEqual(hands[0].center.toArray(),[.0125,1,-.4]);assert.equal(hands[0].tip.x,.025);
  assert.ok(hands[0].rotation instanceof T.Quaternion);assert.ok(hands[0].palm instanceof T.Vector3);
  assert.equal(hands[0].wrist.x,0);assert.equal(hands[0].joints[0].r,.006);
  assert.ok(Math.abs(hands[0].palm.x-.0135)<1e-8);
  assert.equal(h.recording,false);assert.equal(h.frameCount,0);
  assert.equal(h.read(frame,ref,[right()],11)[0].lost,true);
  assert.deepEqual(h.read(frame,ref,[],22).map(h=>h.side),['right']);
  assert.deepEqual(h.read(frame,ref,[],33),[]);
});
test('two simultaneous gestures, independent hysteresis and non-repeating edges',()=>{
  const h=createHands();
  const sample=(t,l,r=.06)=>h.read(frame,ref,[left(l),right(r)],t);
  assert.equal(sample(0,.021)[0].down,false);
  assert.equal(sample(12,.026)[0].pinch,false);
  sample(22,.019);sample(35,.018,.022);
  let data=sample(48,.020,.019);
  assert.equal(data[0].down,true);assert.equal(data[0].pinch,true);assert.equal(data[1].down,false);
  data=sample(61,.028,.018);assert.equal(data[0].down,false);assert.equal(data[0].pinch,true);assert.equal(data[1].down,true);
  data=sample(73,.037,.029);assert.equal(data[0].up,false);
  data=sample(80,.028,.023);assert.equal(data[0].pinch,true);
  sample(96,.039,.029);data=sample(113,.040,.027);
  assert.equal(data[0].up,true);assert.equal(data[0].pinch,false);assert.equal(data[1].pinch,true);
  assert.equal(sample(132,.04,.02)[0].up,false);
});
test('null, invalid, occluded, reset, changing source, and no accidental regrab',()=>{
  const h=createHands({downMs:0,upMs:0});
  const partial=right(.019);
  partial.hand.delete('middle-finger-tip');partial.hand.get('pinky-finger-tip').invalid=true;
  partial.hand.get('ring-finger-tip').transform.position.z=NaN;
  partial.hand.get('ring-finger-metacarpal').radius=-1;
  const [p]=h.read(frame,ref,[partial],0);
  assert.equal(p.validCount,21);assert.equal(p.down,true);
  for(const k of [14,15,19,24])assert.equal(p.joints[k],null);
  partial.hand.delete('thumb-tip');
  const [lost]=h.read(frame,ref,[partial],12);
  assert.equal(lost.validCount,20);assert.equal(lost.lost,true);assert.equal(lost.up,true);assert.equal(lost.pinch,false);
  assert.equal(h.read(frame,ref,[partial],24).length,0);
  assert.equal(h.read(frame,ref,[right(.015)],36)[0].down,false);
  h.read(frame,ref,[right(.045)],48);
  assert.equal(h.read(frame,ref,[right(.017)],60)[0].down,true);
  assert.equal(h.read(frame,ref,[right(.019)],480)[0].lost,true);
  assert.equal(h.read(frame,ref,[right(.018)],490)[0].pinch,false);
  h.read(frame,ref,[right(.06)],510);
  const [end]=h.reset();
  assert.equal(end.lost,true);assert.equal(end.up,false);
  assert.deepEqual(h.reset(),[]);
  assert.equal(h.read(frame,ref,[right(.017)],0)[0].down,true);
  const [off]=h.read(null,null,[],5);assert.ok(off.lost&&off.up);assert.equal(off.validCount,0);
});
test('opt-in local export uses a stable time base, bounds memory and keeps validity',()=>{
  const h=createHands({downMs:0});
  const app=[left(.012),right(.021)];
  h.read(frame,ref,app,1);
  assert.deepEqual(JSON.parse(h.exportJSON()).frames,[]);
  h.startRecording({maxFrames:3});
  const hands=h.read(frame,ref,app,50);hands[0].joints[4].x=100;
  app[0].hand.delete('wrist');
  h.read(frame,ref,app,61);h.read(frame,ref,app,73);h.read(frame,ref,app,85);
  assert.equal(h.frameCount,3);assert.equal(h.recording,false);
  const {frames,jointNames,atLimit}=JSON.parse(h.exportJSON());
  assert.deepEqual(jointNames,JOINT_NAMES);assert.equal(atLimit,true);
  assert.deepEqual(frames.map(f=>f.t),[0,11,23]);
  assert.equal(frames[0].hands[0].joints[4][0],0);
  assert.equal(frames[1].hands[0].lost,true);
  assert.equal(frames[2].hands[0].joints[0],null);
  h.clearRecording();assert.equal(h.frameCount,0);
  h.startRecording();h.read(frame,ref,[],0);assert.equal(h.stopRecording(),1);
  assert.equal(h.recording,false);assert.equal(h.frameCount,1);
  assert.throws(()=>h.startRecording({maxFrames:0}));
  assert.throws(()=>createHands({openDistance:.01,closeDistance:.04}));
});
test('a valid hand survives duplicate sources, different refresh rates and hand order',()=>{
  for(const fps of [30,60,72,90,120]){
    const h=createHands();let downs=0,ups=0;
    for(let i=0;i<fps*2;i++){
      const t=i*1000/fps,src=right(t>200&&t<1400?.019:.06),dead=right();
      dead.hand.delete('wrist');
      const [p]=h.read(frame,ref,i%2?[src,dead]:[dead,src],t);
      if(p.down)downs++;if(p.up)ups++;assert.equal(p.validCount,25);
    }
    assert.equal(downs,1);assert.equal(ups,1);
  }
});
