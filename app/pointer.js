import * as T from 'three';
// A small articulated guide shows how a mouse press maps to finger motion.
// This overlay is never sent to the XR hand data recorder.
export function handCursor(parent){
 const g=new T.Group();parent.add(g);
 const mesh=new T.InstancedMesh(new T.SphereGeometry(1,10,8),new T.MeshStandardMaterial({color:0xc2e7c4,roughness:.4,metalness:.08,transparent:true,opacity:.72,depthTest:false,depthWrite:false}),56);
 mesh.renderOrder=61;mesh.frustumCulled=false;g.add(mesh);
 const dot=new T.Mesh(new T.RingGeometry(.022,.03,30),new T.MeshBasicMaterial({color:0xcaff77,transparent:true,depthTest:false,depthWrite:false}));dot.renderOrder=66;g.add(dot);
 const mat=new T.Matrix4(),scale=new T.Vector3(),up=new T.Vector3(0,1,0),q=new T.Quaternion(),v=new T.Vector3(),s=new T.Vector3(),u=new T.Vector3();
 let n=0,k=0;
 function ball(a,b,c,w,d,h,angle=0){mat.compose(v.set(a,b,c),q.setFromAxisAngle(u.set(0,0,1),angle),scale.set(w,d,h));mesh.setMatrixAt(n++,mat)}
 function digit(array,width){
  let last=null;
  for(let [x,y,z] of array){
   const cur=new T.Vector3(x,y,z);
   ball(x,y,z,width,width,width);
   if(last){
    const dist=s.subVectors(cur,last).length();
    mat.compose(v.addVectors(cur,last).multiplyScalar(.5),q.setFromUnitVectors(up,s.normalize()),scale.set(width,dist*.5+width*.68,width));mesh.setMatrixAt(n++,mat)
   }
   last=cur;width*=.945
  }
 }
 g.visible=false;
 return {g,pose(pressed){
  k+=(+pressed-k)*.54;n=0;
  ball(.152,-.254,.092,.093,.128,.045,.57);
  ball(.219,-.37,.123,.075,.102,.039,.55);
  for(let i=2;i>=0;i--){
   let x=.114+i*.04,y=-.147-i*.039;
   digit([[x,y-.035,.092],[x-.012,y+.012,.068],[x-.024,y+.043,.023],[x-.038,y+.019,-.01],[x-.047,y-.008,-.019]],.022-i*.002)
  }
  digit([[.099,-.171,.087],[.076,-.124,.06],[.046,-.066,.039],[.014,-.018,.02],[.001,0,.008]],.019);
  digit([[.108,-.249,.069],[.039,-.207,.033],[-.007,-.176+.047*k,.006],[-.051+.021*k,-.143+.067*k,-.01],[-.092+.082*k,-.121+.104*k,-.016]],.026);
  mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
  mesh.material.color.setHex(pressed?0xcffa82:0xdceee0);
  dot.scale.setScalar(1.36-.47*k)
 }}
}
