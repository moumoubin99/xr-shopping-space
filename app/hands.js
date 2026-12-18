import * as THREE from 'three';

// https://www.w3.org/TR/webxr-hand-input-1/#skeleton-joints
export const JOINT_NAMES = Object.freeze([
  'wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip',
  ...['index','middle','ring','pinky'].flatMap(f =>
    ['metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip']
      .map(part => f+'-finger-'+part))
]);
const SIDES=['left','right'];
const fin=Number.isFinite;

function state() {
  return {active:false, held:false, blocked:false, pending:null, last:null};
}
function packet(side) {
  return {
    side, joints:new Array(25).fill(null), validCount:0,
    pinch:false, down:false, up:false, lost:false, distance:Infinity,
    tip:new THREE.Vector3(), center:new THREE.Vector3(), wrist:new THREE.Vector3(),
    palm:new THREE.Vector3(), rotation:new THREE.Quaternion()
  };
}

// Keep the original reference-space samples. An occluded point is not a
// zero-position point, and controller poses are never substituted for hands.
function readJoints(frame,ref,hand,h) {
  if(!frame || !ref || !hand || typeof frame.getJointPose!=='function')return;
  for(let i=0;i<25;i++){
    let pose;
    try {
      const space=hand.get(JOINT_NAMES[i]);
      if(space) pose=frame.getJointPose(space,ref);
    } catch {
      // A source can disappear during an input-source change.
      continue;
    }
    const p=pose?.transform?.position,q=pose?.transform?.orientation,r=pose?.radius;
    if(!p||!q||!fin(p.x)||!fin(p.y)||!fin(p.z)||
       !fin(q.x)||!fin(q.y)||!fin(q.z)||!fin(q.w)||
       q.x*q.x+q.y*q.y+q.z*q.z+q.w*q.w<1e-8||
       (r!=null && (!fin(r)||r<0)))continue;
    h.joints[i]={x:p.x,y:p.y,z:p.z,qx:q.x,qy:q.y,qz:q.z,qw:q.w,r:r??null};
    h.validCount++;
  }
  const j=h.joints,w=j[0],thumb=j[4],index=j[9];
  if(w) {
    h.wrist.copy(w);
    h.rotation.set(w.qx,w.qy,w.qz,w.qw).normalize();
    let n=0;
    for(const i of [6,11,16,21])if(j[i]){h.palm.add(j[i]);n++;}
    if(n)h.palm.multiplyScalar(1/n).lerp(h.wrist,.5);
    else h.palm.copy(h.wrist);
  }
  if(index)h.tip.copy(index);
  if(thumb&&index){
    h.center.addVectors(index,thumb).multiplyScalar(.5);
    h.distance=h.tip.distanceTo(thumb);
  }
}

function cancel(s,h) {
  h.lost=true;
  h.up=s.held;
  // A hand that returns still pinching must reopen before a new grab.
  s.blocked=s.blocked||s.held;
  s.active=s.held=false;
  s.pending=s.last=null;
  return h;
}

// Recording is opt-in, bounded, in RAM only. No storage, network or
// downloads are triggered by this module. Export is an explicit string copy.
function snapshot(h){
  const {side,validCount,pinch,down,up,lost,distance}=h;
  return {side,validCount,pinch,down,up,lost,distance:fin(distance)?distance:null,
    joints:h.joints.map(j=>j?[j.x,j.y,j.z,j.qx,j.qy,j.qz,j.qw,j.r]:null)};
}

/**
 * Call read() once per XR animation frame, in the same reference space as
 * the renderer. A lost row is a cancellation, not a confirmed drop.
 * Press and release thresholds are metres between the two fingertip centres.
 */
export function createHands({
  closeDistance=.024,openDistance=.036,downMs=24,upMs=16,gapMs=350
}={}){
  if(![closeDistance,openDistance,downMs,upMs,gapMs].every(fin)||
    closeDistance<=0||openDistance<=closeDistance||downMs<0||upMs<0||gapMs<=0)
    throw new RangeError('Invalid hand input thresholds');
  const states={left:state(),right:state()};
  let recording=false,frames=[],limit=1800,startTime=null;

  function read(frame,referenceSpace,inputSources,timeMs){
    const now=fin(timeMs)?timeMs:performance.now();
    const candidates={left:null,right:null},rows=[];
    for(const src of inputSources??frame?.session?.inputSources??[]){
      const side=src?.handedness;
      if(!(side==='left'||side==='right')||!src.hand)continue;
      const h=packet(side);
      readJoints(frame,referenceSpace,src.hand,h);
      const score=o=>(o.joints[0]&&fin(o.distance)?26:0)+o.validCount;
      if(!candidates[side]||score(h)>score(candidates[side]))candidates[side]=h;
    }
    for(const side of SIDES){
      const s=states[side],h=candidates[side];
      const stale=s.last!==null&&(now<s.last||now-s.last>gapMs);
      if(!h?.joints[0]||!fin(h.distance)||stale){
        if(s.active)rows.push(cancel(s,h||packet(side)));
        continue;
      }
      s.active=true;
      s.last=now;
      if(s.blocked && h.distance>=openDistance)s.blocked=false;
      const crossing=s.held?h.distance>=openDistance:h.distance<=closeDistance;
      if(crossing&&!s.blocked){
        s.pending??=now;
        if(now-s.pending>=(s.held?upMs:downMs)){
          s.held=!s.held;
          s.pending=null;
          h.down=s.held;
          h.up=!s.held;
        }
      }else s.pending=null;
      h.pinch=s.held;
      rows.push(h);
    }
    if(recording){
      startTime??=now;
      // Partial sets remain inspectable in the trace even when they cannot
      // provide a usable wrist plus the two fingertips for interaction.
      const samples=[];
      for(const side of SIDES){
        const live=rows.find(h=>h.side===side);
        if(live)samples.push(snapshot(live));
        else if(candidates[side])samples.push(snapshot({...candidates[side],lost:true}));
      }
      frames.push({t:now-startTime,hands:samples});
      if(frames.length>=limit)recording=false;
    }
    return rows;
  }

  function reset(){
    const lost=[];
    for(const side of SIDES){
      if(states[side].active)lost.push(cancel(states[side],packet(side)));
      states[side]=state();
    }
    recording=false;
    return lost;
  }
  function clearRecording(){recording=false;startTime=null;frames=[];}
  function startRecording({maxFrames=1800}={}){
    if(!Number.isInteger(maxFrames)||maxFrames<1||maxFrames>5400)
      throw new RangeError('maxFrames must be an integer from 1 to 5400');
    clearRecording();
    limit=maxFrames;
    recording=true;
  }
  function stopRecording(){recording=false;return frames.length;}
  function exportJSON(){
    return JSON.stringify({
      format:'webxr-hand-input',version:1,space:'provided XRReferenceSpace',
      units:{t:'ms from first frame',position:'m',r:'m',distance:'m'},
      jointNames:JOINT_NAMES,jointFields:['x','y','z','qx','qy','qz','qw','r'],
      thresholds:{closeDistance,openDistance,downMs,upMs,gapMs},
      maxFrames:limit,atLimit:frames.length>=limit,frames
    });
  }
  return {
    read,reset,startRecording,stopRecording,clearRecording,exportJSON,
    get recording(){return recording;},get frameCount(){return frames.length;}
  };
}
