import * as T from 'three';
// The original three-dimensional scan is kept as an immutable inspection model.
// Only the structural demonstration owns deformed geometry.
export function jacketDemo(mesh) {
 const raw=mesh.geometry, g=raw.clone(), attr=raw.attributes.position, dst=g.attributes.position;
 const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b),V=T.Vector3;
 const layer=new T.Group();mesh.add(layer);layer.visible=false;
 const front=new T.Group();layer.add(front);
 // Clip a texture-preserving patch from the original left flap, triangle by triangle.
 const U=x=>(x+.219)/.123, top=x=>.565+.017*U(x)-.39884;
 const depth=(x,y)=>top(x)-y;
 const limits=[p=>U(p[0]),p=>1-U(p[0]),p=>depth(...p),p=>.045-depth(...p),p=>p[2]-.06];
 const tex=[],vertices=[];
 function cut(poly,fn){
 const out=[];
 for(let i=0;i<poly.length;i++){
 let a=poly[i],b=poly[(i+1)%poly.length],f=fn(a),k=fn(b);
 if(f>=0)out.push(a);
 if((f>=0)!==(k>=0))out.push(a.map((x,j)=>x+(b[j]-x)*f/(f-k)));
 }return out
 }
 const indices=raw.index?.array||Uint32Array.from({length:attr.count},(_,i)=>i);
 for(let j=0;j<indices.length;j+=3){
 const a=indices[j];if(attr.getX(a)>-.06||attr.getX(a)<-.26||attr.getZ(a)<.025||Math.abs(attr.getY(a)-.15)>.08)continue;
 let poly=[a,indices[j+1],indices[j+2]].map(i=>[attr.getX(i),attr.getY(i),attr.getZ(i),raw.attributes.uv.getX(i),raw.attributes.uv.getY(i)]);
 for(const lim of limits)poly=cut(poly,lim);
 for(let i=2;i<poly.length;i++)for(const p of [poly[0],poly[i-1],poly[i]]){vertices.push(...p.slice(0,3));tex.push(p[3],p[4])}
 }
 const flapGeo=new T.BufferGeometry(),points=new T.Float32BufferAttribute(vertices,3);flapGeo.setAttribute('position',points);flapGeo.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
 const flap=new T.Mesh(flapGeo,mesh.material.clone());front.add(flap);flap.frustumCulled=false;
 const cloth=new T.MeshStandardMaterial({color:'#635e49',roughness:1,side:T.DoubleSide}),tape=new T.MeshStandardMaterial({color:'#282c23',roughness:1,side:T.DoubleSide});
 const cover=new T.Mesh(new T.PlaneGeometry(.121,.044),cloth),tab=new T.Mesh(new T.PlaneGeometry(.071,.019),tape);
 for(const m of [cover,tab]){m.position.set(-.157,.153,m===cover?.120:.121);m.rotation.set(.12,-.2,.14);front.add(m)}
 const pull=new T.Group();layer.add(pull);
 const brass=new T.MeshStandardMaterial({color:0xb7a176,roughness:.33,metalness:.65});
 const slider=new T.Mesh(new T.BoxGeometry(.021,.028,.012),brass);pull.add(slider);
 const loop=new T.Mesh(new T.TorusGeometry(.007,.0019,7,16),brass);loop.scale.y=1.85;loop.position.set(0,-.015,.01);pull.add(loop);
 const panels=new T.Group();layer.add(panels);
 const woven=document.createElement('canvas');woven.width=woven.height=128;
 const weave=woven.getContext('2d');
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   const b=54+((x*11+y*7+x*y*17)%17)+((x+y)%4<2?5:0);
   weave.fillStyle='rgb('+b+','+(b+3)+','+(b+1)+')';weave.fillRect(x,y,1,1)
 }
 const cotton=new T.CanvasTexture(woven);cotton.colorSpace=T.SRGBColorSpace;cotton.wrapS=cotton.wrapT=T.RepeatWrapping;cotton.repeat.set(5,9);
 const lining=new T.Mesh(new T.PlaneGeometry(.292,.622,16,22),new T.MeshStandardMaterial({map:cotton,roughness:1}));
 const lp=lining.geometry.attributes.position;
 for(let i=0;i<lp.count;i++){const x=lp.getX(i),y=lp.getY(i);lp.setZ(i,.057-.10*(x/.152)**2+.005*Math.sin(71*x+6*y)-.05*smooth(y,.15,.32))}
 lining.geometry.computeVertexNormals();lining.position.y=-.019;panels.add(lining);
 const band=new T.Mesh(new T.PlaneGeometry(.029,.6,1,56),tape);panels.add(band);
 const teeth=new T.InstancedMesh(new T.BoxGeometry(.009,.005,.004),brass,80);teeth.frustumCulled=false;panels.add(teeth);
 function zAt(y){return .193+.032*smooth(.19-y,0,.11)-.035*smooth(y,.31,.68)}
 function deform(key,t){
 layer.visible=!!key;mesh.geometry=key==='A'?g:raw;
 if(!key)return;
 front.visible=key==='B';panels.visible=pull.visible=key==='A';
 if(key==='B'){
 for(let j=0;j<points.count;j++){
 const x=vertices[j*3],y=vertices[j*3+1],z=vertices[j*3+2],v=depth(x,y),a=.045*(1-t),d=Math.max(0,v-a),ang=Math.min(2.24,d/.0075);
 const dy=Math.min(d,.0168)-.0075*Math.sin(ang)+Math.max(0,d-.0168)*(1-Math.cos(ang));
 const dz=.0075*(1-Math.cos(ang))+Math.max(0,d-.0168)*Math.sin(ang);
 points.setXYZ(j,x,y+dy,z+.035+dz)
 }
 points.needsUpdate=true;flapGeo.computeVertexNormals();return
 }
 let head=.674-t*.57;
 for(let i=0;i<attr.count;i++){
 const x=attr.getX(i),y=attr.getY(i)+.39884,z=attr.getZ(i);
 const side=x<-.002?-1:1;
 const p=smooth(z,-.03,.105)*(1-smooth(Math.abs(x),.075,.22))*smooth(y,.045,.137)*(1-smooth(y,.68,.755));
 const closed=1-smooth(y,head-.015,head+.095);
 const out=.06*smooth(y,head-.03,head+.3)*t;
 const delta=side*(out-closed*(.014+.031*smooth(y,.28,.68)));
 const nx=x+delta*p;
 dst.setXYZ(i,p>.83&&closed>.65&&side*nx<0?side*.001:nx,attr.getY(i),z+p*(closed*(zAt(y)-z)*.86+out*.58))
 }
 dst.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
 const bp=band.geometry.attributes.position;
 for(let i=0;i<bp.count;i++){const y=head+(.103-head)*Math.floor(i/2)/56;
   bp.setXYZ(i,-.002+(i%2?1:-1)*.0145,y-.39884,zAt(y)+.002)}
 bp.needsUpdate=true;band.geometry.computeVertexNormals();band.frustumCulled=false;
 pull.position.set(-.002,head-.39884,zAt(head)+.013);
 let k=0;for(let y=.103;y<head;y+=.0076)teeth.setMatrixAt(k++,new T.Matrix4().makeTranslation(-.002,y-.39884,zAt(y)+.007));
 teeth.count=k;teeth.instanceMatrix.needsUpdate=true
 }
 return deform
}
