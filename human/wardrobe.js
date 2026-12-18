import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scanFit,collarInsert } from './scanfit.js';

// CC0 CharacterCreator data. All GLBs use the same ordered 53-joint skin.
// [layer, bit from clothing.json]. The body and the inner garments each have
// their own coverage masks. Do not hide a triangle solely on one vertex.
const layers = {
  shoes:[1,1], boots:[1,8192], jeans:[2,2], tshirt:[3,8], shirt:[3,512],
  hoodie:[4,1024], jacket:[4,4096], trenchcoat:[4,16]
};
const hairstyles = ['short04','short02','bob02'];
const palette = {
  body:'#c99880', short04:'#32251e',short02:'#34271f',bob02:'#36271d',
  tshirt:'#e2dbcc',shirt:'#a4c0cf',jacket:'#796548',hoodie:'#395e5a',
  trenchcoat:'#746056',jeans:'#394b60',shoes:'#bdb2a3',boots:'#483328'
};
export const avatarFiles = ['base_body_anim.glb',
  ...Object.keys(layers).map(k=>'clothing_'+k+'.glb'),
  ...hairstyles.map(k=>'hair_'+k+'.glb')
];

function tint(mesh, css) {
  const m = mesh.material;
  m.color.set(css).multiplyScalar(m.userData.tint?.gain || 1);
}

function coverage(mesh,cut) {
  const g = mesh.geometry, attr = g.attributes._cczone;
  if (!attr) return () => {};
  const original = g.index, full = original.array, bits = attr.array;
  const trimmed = new THREE.BufferAttribute(full.slice(),1);
  let prev = -1;
  return (mask,scan) => {
    const key=mask+'-'+scan;
    if (key === prev) return;
    prev = key;
    if (!mask && !scan) {g.setIndex(original);g.setDrawRange(0,full.length);return;}
    const a = trimmed.array;
    let n = 0;
    for (let i=0;i<full.length;i+=3) {
      const x=full[i],y=full[i+1],z=full[i+2];
      if ((bits[x]&bits[y]&bits[z]&mask)!==0) continue;
      if (scan && cut && cut[x]&&cut[y]&&cut[z]) continue;
      a[n++]=x;a[n++]=y;a[n++]=z;
    }
    trimmed.needsUpdate=true;
    g.setIndex(trimmed);
    g.setDrawRange(0,n);
  };
}

// Capture only the selected garment in the idle pose, including its hidden
// faces, so the product is independent of the outfit and later animation.
function freeze(mesh) {
  const geo = new THREE.BufferGeometry();
  const v = new THREE.Vector3();
  const n = mesh.geometry.attributes.position.count;
  const xyz = new Float32Array(n*3);
  for(let i=0;i<n;i++) mesh.getVertexPosition(i,v).toArray(xyz,3*i);
  geo.setAttribute('position',new THREE.BufferAttribute(xyz,3));
  geo.setAttribute('uv',mesh.geometry.attributes.uv.clone());
  geo.setIndex(mesh.geometry.index.clone());
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  return geo;
}

export async function makeAvatar(url) {
  const loader = new GLTFLoader();
  const ids = [...Object.keys(layers),...hairstyles];
  const load = async name => {
    const data = await url(name);
    if (data instanceof ArrayBuffer) return loader.parseAsync(data,'');
    if (ArrayBuffer.isView(data)) return loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
    return loader.loadAsync(data);
  };
  const [base,...parts] = await Promise.all(avatarFiles.map(load));
  const group = new THREE.Group();
  group.name='TryOn';
  const model = base.scene, torso = model.getObjectByName('Body');
  group.add(model);
  const meshes = {body:torso};
  for(const [i,id] of ids.entries()) {
    const m = parts[i].scene.getObjectByProperty('isSkinnedMesh',true);
    if(!m || m.skeleton.bones.some((b,k)=>b.name!==torso.skeleton.bones[k]?.name))
      throw Error('骨架不兼容 '+id);
    torso.parent.add(m);
    m.bind(torso.skeleton,torso.bindMatrix);
    meshes[id]=m;
  }
  const all = [];
  model.traverse(m=>{
    if(!m.isSkinnedMesh)return;
    m.frustumCulled=false;
    m.castShadow = m.receiveShadow = true;
    m.morphTargetInfluences?.fill(0);
    if (m.material.map) m.material.map.anisotropy=4;
    if (m.material.name==='Skin') {
      m.material.roughness=.68;
      m.material.normalScale.multiplyScalar(.55);
    }
    all.push(m);
  });
  const color = (id,css) => {
    const m=meshes[id];
    if(!m) return false;
    tint(m,css);
    return true;
  };
  for (const [id,css] of Object.entries(palette)) color(id,css);
  const mixer=new THREE.AnimationMixer(model);
  const action = key => mixer.clipAction(THREE.AnimationClip.findByName(base.animations,key));
  const idle = action('idle_breathe'), stroll = action('walk');
  let current=idle, tick=0;
  idle.play();
  mixer.update(0);
  group.updateMatrixWorld(true);
  const templates = Object.fromEntries(ids.map(id=>[id,freeze(meshes[id])]));
  const idleTransforms=torso.skeleton.bones.map((b,i)=>new THREE.Matrix4().multiplyMatrices(b.matrixWorld,torso.skeleton.boneInverses[i]));
  const scans={};
  const insert=collarInsert(torso,idleTransforms);
  const coverageFns=Object.fromEntries(['body',...Object.keys(layers)].map(id=>{
    const m=meshes[id], arr=new Uint8Array(m.geometry.attributes.position.count), p=new THREE.Vector3();
    for(let i=0;i<arr.length;i++) {
      m.getVertexPosition(i,p);
      const x=Math.abs(p.x),y=p.y;
      if(id==='body')arr[i]=+((y>.85 || (y>.77 && x<.171)) && (y<1.365 || (x>.06 && y<1.415)));
      if(id==='jeans')arr[i]=+(y>.885);
      if(id==='tshirt')arr[i]=+(x>.116);
    }
    return [id,coverage(m,arr)];
  }));
  let top='tshirt', outer='jacket', shoes='shoes', hairId='short04';
  const worn=[];
  const pants=meshes.jeans.geometry.attributes.position;
  const pantsRest=pants.array.slice();
  // The long coat has a free hem. Move the back panels away from the
  // trailing ankle, with the effect fading to zero toward the waist.
  const hem=meshes.trenchcoat.geometry.attributes.position;
  const baseHem=hem.array.slice();
  const soft=THREE.MathUtils.smoothstep,ankle=new THREE.Vector3(),worldToModel=new THREE.Matrix4();
  const clearanceArms=[6,25].map((index,i)=>{
    const bone=torso.skeleton.bones[index];
    const localAxis=new THREE.Vector3(0,0,i?-1:1).applyQuaternion(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert());
    return {bone,offset:new THREE.Quaternion().setFromAxisAngle(localAxis,.118),before:new THREE.Quaternion()};
  });
  let spread=false;
  function restoreArms(){
    if(spread)for(const {bone,before} of clearanceArms)bone.quaternion.copy(before);
    spread=false;
  }
  function coatClearance(){
    if(outer!=='trenchcoat')return;
    for(const {bone,before,offset} of clearanceArms){
      before.copy(bone.quaternion);
      bone.quaternion.premultiply(offset);
    }
    spread=true;
    group.updateMatrixWorld(true);
    worldToModel.copy(torso.matrixWorld).invert();
    let rear=0;
    const heels=[];
    for(const index of [47,51]){
      ankle.setFromMatrixPosition(torso.skeleton.bones[index].matrixWorld).applyMatrix4(worldToModel);
      const d=Math.max(0,-ankle.z-.018);
      heels.push(d);
      rear=Math.max(rear,d);
    }
    for(let i=0;i<hem.count;i++){
      const x=baseHem[i*3],y=baseHem[i*3+1],z=baseHem[i*3+2];
      if(y>.94)continue;
      const flare=soft(.61-y,0,.6)*(1-soft(z,-.08,.067));
      const localHeel=THREE.MathUtils.lerp(rear,heels[x>0?0:1],.77*soft(Math.abs(x),.02,.114));
      const drape=soft(.9-y,0,.58)*.009*Math.sin(15*Math.atan2(x,z));
      hem.setZ(i,z+drape-.805*localHeel*flare);
      hem.setX(i,x*(1-.06*soft(.93-y,0,.22)*soft(y,.36,.7))+drape);
      hem.setY(i,y);
      if(y<.29){
        const actualY=meshes.trenchcoat.getVertexPosition(i,ankle).y;
        hem.setY(i,y+Math.max(0,y-actualY-.019)*soft(.29-y,0,.21));
      }
    }
    hem.needsUpdate=true;
    meshes.trenchcoat.geometry.computeVertexNormals();
  }
  let lastScan='';
  function refresh(){
    restoreArms();
    const scan=scans[outer];
    const scanId=scan?outer:'';
    if(lastScan!==scanId){
      lastScan=scanId;
      pants.array.set(pantsRest);
      if(scan){
        const bottom=outer==='0'?.70:.78;
        for(let i=0;i<pants.count;i++){
          const y=pants.getY(i),t=THREE.MathUtils.smoothstep(y,bottom,bottom+.137);
          pants.setX(i,pants.getX(i)*(1-.167*t));
          pants.setZ(i,pants.getZ(i)*(1-.14*t));
        }
      }
      pants.needsUpdate=true;
    }
    worn.splice(0,worn.length,...[scan?'':top,outer,'jeans',shoes,hairId].filter(Boolean));
    insert.visible=!!scan && outer!=='4';
    for(const id of ids) meshes[id].visible=worn.includes(id);
    for(const [id,m] of Object.entries(scans))m.visible=outer===id;
    for(const [id,fn] of Object.entries(coverageFns)){
      const level=layers[id]?.[0]||0;
      let hide=0;
      for(const k of worn) if(layers[k]?.[0]>level) hide|=layers[k][1];
      fn(hide,scan?outer:'');
    }
    coatClearance();
  }
  function equip(id){
    id=String(id);
    if(hairstyles.includes(id))hairId=id;
    else if(scans[id]){top='tshirt';outer=id;}
    else if(id==='boots'||id==='shoes') shoes=id;
    else if(id==='shirt'||id==='tshirt'||id==='hoodie'){top=id;outer='';}
    else if(id==='jacket'||id==='trenchcoat'){if(top==='hoodie')top='tshirt';outer=id;}
    else if(id!=='jeans')return false;
    refresh();
    return true;
  }
  function attachScan(id,mesh){
    id=String(id);
    if(!['0','3','4'].includes(id))throw Error('未知扫描款 '+id);
    if(scans[id])return scans[id];
    if(!mesh.isMesh)mesh=mesh.getObjectByProperty('isMesh',true);
    const m=scanFit(id,mesh,torso,idleTransforms);
    scans[id]=meshes[id]=m;
    refresh();
    return m;
  }
  function hair(id,css){
    if(!hairstyles.includes(id))return false;
    if(css!==undefined)color(id,css);
    return equip(id);
  }
  const skin = css=>color('body',css);
  function walk(on){
    const next=on?stroll:idle;
    if(current===next)return;
    current.fadeOut(.24);
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(.24).play();
    current=next;
  }
  function update(dt){
    if(!Number.isFinite(dt)||dt<0)return;
    tick+=dt;
    const eye=Math.max(0,1-Math.abs((tick%4.7)-3.4)/.10);
    for(const m of all) {
      const dict=m.morphTargetDictionary;
      if(dict?.blink_left!==undefined){
        m.morphTargetInfluences[dict.blink_left]=eye;
        m.morphTargetInfluences[dict.blink_right]=eye;
      }
    }
    restoreArms();
    mixer.update(dt);
    coatClearance();
  }
  // Shape controls are signed. Negative gender is feminine, positive masculine.
  // Changes are deliberately moderate. The baked motions use neutral limb lengths.
  const shape={gender:0,weight:0,muscle:0};
  function body(values={}){
    for(const key of Object.keys(shape))if(Number.isFinite(values[key]))shape[key]=THREE.MathUtils.clamp(values[key],-.75,.75);
    const {gender,weight,muscle}=shape;
    const w={gender_female:Math.max(-gender,0),gender_male:Math.max(gender,0),
      weight_min:Math.max(-weight,0),weight_max:Math.max(weight,0),muscle_min:Math.max(-muscle,0),muscle_max:Math.max(muscle,0)};
    for(const m of all){
      for(const [key,i] of Object.entries(m.morphTargetDictionary||{})){
        if(key.startsWith('corr_')){
          const [a,b]=key.slice(5).split('__');
          m.morphTargetInfluences[i]=(w[a]||0)*(w[b]||0);
        }else if(key in w) m.morphTargetInfluences[i]=w[key];
      }
    }
    return {...shape};
  }
  refresh();
  const bottom=templates[shoes].boundingBox.min.y;
  const crown=templates[hairId].boundingBox.max.y;
  const scale=1.75/(crown-bottom);
  model.scale.setScalar(scale);
  model.position.y=-scale*bottom;
  group.updateMatrixWorld(true);
  function product(id){
    const template=templates[id];
    if(!template)return null;
    const geometry=template.clone().center().scale(scale,scale,scale);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const m=new THREE.Mesh(geometry,meshes[id].material.clone());
    m.name='Product_'+id;
    m.castShadow=m.receiveShadow=true;
    m.userData.item=id;
    return m;
  }
  return {group, meshes, mixer, worn, equip, attachScan, walk, update, product, color, skin, hair, body, model, scale, clips:base.animations};
}
