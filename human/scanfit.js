import * as T from 'three';
const smooth=(v,a,b)=>T.MathUtils.smoothstep(v,a,b);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// Coordinates below come from the three normalized scans, in their own
// width units. Fit against the garment's torso, sleeve centerline and cuffs.
export function scanFit(id,source,torso,idleTransforms){
  const g=source.geometry.clone(),pos=g.attributes.position,n=pos.count;
  const skinIndex=new T.Uint16BufferAttribute(new Uint16Array(n*4),4);
  const skinWeight=new T.Float32BufferAttribute(new Float32Array(n*4),4);
  const p=new T.Vector3(),blend=new T.Matrix4(),v=blend.elements;
  const hide=new Uint8Array(n);
  for(let i=0;i<n;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),a=Math.abs(x),s=x<0?-1:1;
    let cx,cy,cz,lim,sc,sy,sz,arm;
    if(id==='0'){
      const edge=1-smooth(y,.035,.34);
      cx=(.706+.201*edge)*a;cy=.769+.891*y;cz=.041+.77*z-.011*edge;
      lim=.289-.049*smooth(y,.24,.55);
      sc=clamp(.51-.397*y,.252,.456);
      sy=.821+.965*(y-.136-.026*s);
      sz=.054+.79*z+.016*smooth(y,.25,.55);
    }else if(id==='3'){
      cx=(.57+.035*(1-smooth(y,.14,.4)))*a;cy=.815+.63*y;
      const curve=1-smooth(a,.12,.29);
      const front=smooth(z,.008,.04);
      const neck=smooth(y,.84,1);
      cz=.02+z*(1-.25*neck)+curve*((front-.5)*.137-.012+.025*front)*(1-.36*neck);
      lim=.29-.023*smooth(y,.4,.88);
      sc=clamp(.374-.155*y,.249,.382);
      sy=.828+.628*y;sz=.004+.68*z;
    }else{
      const edge=1-smooth(y,.06,.36);
      cx=(.668+.116*edge)*a;cy=.807+.601*y;cz=.042+.726*z-.012*edge;
      lim=.259-.026*smooth(y,.33,.8);
      sc=clamp(.425-.17*y,.271,.424);
      sy=.838+.585*y;sz=.069+.59*z;
      if(y>1.026 && a<.072 && z>-.112)hide[i]=1;
      if(y>.855 && a<.094 && z>0)cz-=.015*(1-smooth(a,.044,.094))*smooth(y,.855,.975);
    }
    arm=smooth(a,lim-.014,lim+.036);
    if(id==='0')arm=T.MathUtils.lerp(smooth(a,.296,.335),arm,smooth(y,.255,.365));
    const X=(1-arm)*cx+arm*(.223-.12*clamp(sy-.848,0,.52)+(a-sc)*.663);
    const Y=cy+(sy-cy)*arm, Z=cz+(sz-cz)*arm;
    const upper=smooth(Y,1.015,1.15);
    const sleeve=arm*(1-smooth(Y,1.32,1.415));
    const waist=Y<.965?smooth(Y,.841,.965):Y<1.047?smooth(Y,.965,1.047):smooth(Y,1.047,1.146);
    const lo=Y<.965?1:Y<1.047?2:3;
    const clav=smooth(X,.06,.155)*smooth(Y,1.225,1.382);
    const b0=lo,b1=lo+1,b2=s>0?6:25,b3=s>0?7:26;
    let indices=[b0,b1,b2,b3],weights=[(1-waist)*(1-sleeve),waist*(1-sleeve),upper*sleeve,(1-upper)*sleeve];
    if(clav>0){indices[0]=s>0?5:24;weights[0]=clav*(1-sleeve);weights[1]=(1-clav)*(1-sleeve);}
    v.fill(0);
    for(let j=0;j<4;j++) {
      if(!weights[j])continue;
      let m=idleTransforms[indices[j]].elements;
      for(let k=0;k<16;k++)v[k]+=weights[j]*m[k];
    }
    p.set(X*s,Y,Z).applyMatrix4(blend.invert());
    pos.setXYZ(i,p.x,p.y,p.z);skinIndex.setXYZW(i,...indices);skinWeight.setXYZW(i,...weights);
  }
  if(id==='4'){
    const orig=g.index.array,keep=[];
    for(let i=0;i<orig.length;i+=3)if(!(hide[orig[i]]&&hide[orig[i+1]]&&hide[orig[i+2]]))keep.push(orig[i],orig[i+1],orig[i+2]);
    g.setIndex(keep);
  }
  g.setAttribute('skinIndex',skinIndex);g.setAttribute('skinWeight',skinWeight);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const m=new T.SkinnedMesh(g,source.material.clone());
  m.name='Scan_'+id;
  m.visible=false;
  m.frustumCulled=false;
  m.castShadow=m.receiveShadow=true;
  torso.parent.add(m);m.bind(torso.skeleton,torso.bindMatrix);
  return m;
}

// Only the small front and collar of a base layer are visible through an
// open scan. Fit this insert inside the lapels in the captured rest pose.
export function collarInsert(torso,idleTransforms){
  const p=new T.Vector3(),matrix=new T.Matrix4(),num=36;
  const pos=[],uv=[],joints=[],weights=[],index=[],colors=[];
  const rows=[.83,.9,.97,1.032,1.12,1.20,1.26,1.31,1.346,1.364,1.368,1.381];
  rows.forEach((h,r)=>{
    for(let i=0;i<=num;i++){
      const t=i/num*2-1;
      const taper=smooth(h,1.3,1.381);
      const x=t*(.090-.018*taper),y=h+.013*t*t*taper;
      const z=.108-.008*smooth(h,1.08,1.22)-.01*taper-.046*t*t;
      const lo=y<.965?1:y<1.047?2:3;
      const f=y<.965?smooth(y,.841,.965):y<1.047?smooth(y,.965,1.047):smooth(y,1.047,1.146);
      for(let j=0;j<16;j++)matrix.elements[j]=idleTransforms[lo].elements[j]*(1-f)+idleTransforms[lo+1].elements[j]*f;
      p.set(x,y,z).applyMatrix4(matrix.invert());
      pos.push(...p.toArray());uv.push(i/num,r/rows.length);
      const tone=r===10?.64:r===11?.96:.82;
      colors.push(tone,tone,tone);
      joints.push(lo,lo+1,0,0);weights.push(1-f,f,0,0);
      if(i&&r){
        const a=r*(num+1)+i,b=a-num-1;
        index.push(b-1,b,a,b-1,a,a-1);
      }
    }
  });
  const g=new T.BufferGeometry();
  for(const [key,data,size] of [['position',pos,3],['uv',uv,2],['color',colors,3],['skinWeight',weights,4]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,size));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));g.setIndex(index);g.computeVertexNormals();
  const m=new T.SkinnedMesh(g,new T.MeshStandardMaterial({color:0xf4eada,side:T.DoubleSide,vertexColors:true,roughness:.98}));
  m.name='Open_Collar_Insert';m.visible=false;m.frustumCulled=false;
  torso.parent.add(m);m.bind(torso.skeleton,torso.bindMatrix);
  return m;
}
