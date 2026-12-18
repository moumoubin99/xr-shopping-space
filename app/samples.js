import * as T from 'three';
export function makeSample(load){
 const group=new T.Group(),cache={};let active=null;
 function generate(key){
 const data=load(key+'.bin'),view=new DataView(data);let off=0;
 const u32=()=>{const n=view.getUint32(off,true);off+=4;return n};
 const children=[],np=u32();
 for(let i=0;i<np;i++){
 const faces=u32(),n=u32(),nf=u32();
 const ids=new Uint32Array(data,off,faces*3);off+=12*faces;
 const cols=new Float32Array(data,off,faces*3);off+=12*faces;
 const co=new Int16Array(data,off,n*3*nf);off+=6*n*nf;
 const g=new T.BufferGeometry(),rgb=new Float32Array(faces*9),pos=new T.BufferAttribute(new Float32Array(faces*9),3);
 for(let j=0;j<faces;j++)for(let k=0;k<3;k++)for(let v=0;v<3;v++)rgb[j*9+k*3+v]=cols[j*3+v];
 g.setAttribute('position',pos);g.setAttribute('color',new T.BufferAttribute(rgb,3));
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.69}));m.frustumCulled=false;
 const update=p=>{
 const x=p*(nf-1),a=Math.floor(x),b=Math.min(nf-1,a+1),w=x-a;
 for(let j=0;j<ids.length;j++)for(let k=0;k<3;k++){
 const ix=ids[j]*3+k;
 pos.array[j*3+k]=((1-w)*co[ix+a*n*3]+w*co[ix+b*n*3])*.00001;
 }
 pos.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()
 };update(0);children.push({m,update:nf===1?null:update});
 }
 return children
 }
 return {group,choose(k){group.clear();active=cache[k]??=generate(k);active.forEach(part=>group.add(part.m))},set(p){active?.forEach(({update})=>update?.(p))}}
}
