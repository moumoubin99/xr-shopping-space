import * as T from 'three';
import {Hand,Headset,Armchair,ChevronLeft,ChevronRight,ShoppingBag,Shirt,UserRound,Check,Play,Pause,ArrowUpRight,ArrowLeft,Maximize2,ScanEye,X,RotateCcw,Pencil,Trash2,Glasses,MoveHorizontal,ZoomIn,PanelTopOpen,SlidersHorizontal,Eye,Video,Plus,Minus,Mouse,FlipHorizontal2,ChevronDown} from 'lucide';
import {items} from './items.js';
const ink='#1e2927',soft='#d7dbd3',white='#fffef7',accent='#d9ff90',muted='#605f57',paper='#fffdf4',dark='rgba(26,35,34,.94)',edge='#ffffff40',ghost='#ffffff19',face='"Microsoft YaHei UI","Microsoft YaHei","PingFang SC",sans-serif';
function drawIcon(c,ic,x,y,s,col){
 if(!ic)return;
 c.save();c.translate(x-s/2,y-s/2);c.scale(s/24,s/24);c.strokeStyle=col;c.lineWidth=1.88;c.lineCap=c.lineJoin='round';
 for(const [tag,a] of ic){const p=new Path2D(a.d||'');if(tag==='circle')p.arc(+a.cx,+a.cy,+a.r,0,Math.PI*2);else if(tag==='rect')p.roundRect(+a.x,+a.y,+a.width,+a.height,+a.rx||0);else if(tag==='line'){p.moveTo(+a.x1,+a.y1);p.lineTo(+a.x2,+a.y2)}else if(a.points){const b=a.points.split(/[\s,]+/).map(Number);for(let i=0;i<b.length;i+=2)p.lineTo(b[i],b[i+1]);if(tag==='polygon')p.closePath()}c.stroke(p)}
 c.restore()
}
function panel(root,w,h,z,order){
 const cv=document.createElement('canvas');cv.width=w*2;cv.height=h*2;const c=cv.getContext('2d');c.scale(2,2);
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.minFilter=T.LinearFilter;map.generateMipmaps=false;
 const f=(5-z)*.000958;
 const g=new T.Mesh(new T.PlaneGeometry(w*f,h*f),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));root.add(g);g.renderOrder=order;
 const zones=[];
 function rect(x,y,w,h,r,bg,line,lw=1){c.beginPath();c.roundRect(x,y,w,h,r);if(bg){c.fillStyle=bg;c.fill()}if(line){c.strokeStyle=line;c.lineWidth=lw;c.stroke()}}
 function text(t,x,y,size=21,color=white,weight=500,align='left'){
 c.fillStyle=color;c.font=weight+' '+size+'px '+face;c.textAlign=align;c.textBaseline='middle';c.fillText(t,x,y+.5)
 }
 function wrap(t,x,y,width,size=20,col=soft,step=32){let line='';for(let ch of t){c.font='500 '+size+'px '+face;if(c.measureText(line+ch).width>width){text(line,x,y,size,col);line='';y+=step}line+=ch}text(line,x,y,size,col);return y}
 function zone(id,x=0,y=0,wid=w,hei=h){zones.push({id,x,y,w:wid,h:hei})}
 const icon=(ic,x,y,s=22,col=white)=>drawIcon(c,ic,x,y,s,col);
 function btn(id,label,x,y,w,h,bg=ghost,fg=white,ic=null,fs=19,r=h/2){
 rect(x,y,w,h,r,bg,bg===ghost?edge:null);zone(id,x,y,w,h);
 if(ic){const sx=label?x+w/2-(label.length*fs+10)/2:x+w/2;icon(ic,sx,y+h/2,fs+4,fg)}
 if(label)text(label,x+w/2+(ic?(fs+11)*.5:0),y+h/2,fs,fg,650,'center')
 }
 function card(bg=dark,r=28){rect(1,1,w-2,h-2,r,bg,edge,1.5)}
 function start(){api.bottom=h;c.clearRect(0,0,w,h);map.needsUpdate=true;zones.length=0;return api}
 function pos(x,y){g.position.set(x*f,-y*f,z);return api}
 const api={c,w,h,bottom:h,g,zones,rect,text,wrap,btn,zone,icon,card,start,pos,f};return api
}
export function interface3D(root,M,cover,hands){
 const panes={};function add(key,w,h,x,y,z=.99,order=20){return panes[key]=panel(root,w,h,z,order).pos(x,y)}
 add('brand',256,64,-650,-442);add('cinema',248,66,0,-442);add('tools',314,64,600,-442);
 add('assist',340,60,0,450);
 add('product',330,292,449,106,.98);add('actor',194,53,-341,327,1.02);
 add('left',68,68,-250,110,1.08);add('right',68,68,215,110,1.08);
 add('near',152,54,-15,334,1.08);add('details',345,460,474,91,1.45);
 add('progress',400,76,-128,361,1.5);
 add('watch',840,79,0,411,1,31);add('tip',154,45,0,0,1.49,26);add('mask',3100,1350,0,0,1.6,40);
 add('modal',850,668,0,0,1.75,41);add('toast',620,62,0,-340,1.95,45);
 for(let i=0;i<3;i++)add('pin'+i,48,48,0,0,1.44,23);
 let toastUntil=0,width=1550;
 const view=k=>panes[k].g;
 function move(w){
  width=w;let b=w/2-34;
  panes.brand.pos(-b+128,-442);panes.tools.pos(b-157,-442)
 }
 function toast(label,time=1900){
   const p=panes.toast.start();let w=Math.min(615,54+label.length*21);
   p.rect(310-w/2,2,w,58,29,ink,edge);p.text(label,310,31,21,white,600,'center');p.g.visible=true;toastUntil=performance.now()+time
 }
 function draw(){
  const a=items[M.i],near=M.near;
  for(let [k,p] of Object.entries(panes))p.g.visible=false;
  function on(k){let p=panes[k].start();p.g.visible=true;return p}
  if(M.watch){
   if(M.controls){
    panes.watch.g.scale.setScalar(M.xr?1:1.38);panes.watch.pos(0,M.xr?410:410*1.38);
    const {card,btn,text,icon}=on('watch');card(dark,38);
    btn('back','返回小店',10,10,166,59,paper,ink,ArrowLeft);
    btn('play','',188,10,59,59,accent,ink,M.paused?Play:Pause,22);
    if(M.local)text('本地全景',272,40,21,white,650);
    else{
     text('林间瀑布  360°',272,28,21,white,650);
     text('Bernard Ladenthin   ·   CC BY 4.0',272,55,16,soft)
    }
    btn('recenter','回正',584,12,112,55,ghost,white,RotateCcw,18);
    btn('hide','隐藏',708,12,116,55,ghost,white,Eye,18)
   }
   return
  }else{
   {const {c,text,card,zone}=on('brand');card(dark,32);
   c.save();c.translate(39,31);c.rotate(-.62);c.lineWidth=3.6;c.strokeStyle=accent;
   for(let i=-1;i<=1;i++){c.beginPath();c.ellipse(i*8,0,7,17,0,0,6.284);c.stroke()}c.restore();text('XR购物空间',69,32,28,white,730);zone('recenter')}
   {const {card,rect,text,c,icon,zone}=on('cinema');card(dark,33);
    rect(7,7,76,52,26,'#466054');c.save();c.clip();
    if(!M.local&&cover.naturalWidth)c.drawImage(cover,-8,7,106,53);
    c.fillStyle='#0e211d55';c.fillRect(7,7,76,52);c.restore();
    icon(Play,46,33,23,white);
    text(M.local?'本地 VR 短片':'商家 VR 短片',162,33,20,white,650,'center');zone('film')}
   {const {btn,rect,text}=on('tools');btn('device',M.xr?'退出头显':'头显模式',0,1,158,62,dark,white,Headset,20);btn('bag','',172,1,62,62,dark,white,ShoppingBag,24);
    if(M.bag.length){rect(207,1,27,27,14,accent);text(''+M.bag.length,220,15,16,ink,750,'center')}
    btn('help','?',250,1,62,62,dark,white,null,32)}
   {const {btn,card}=on('assist');card(dark,30);
    const active=M.sim||M.xr&&M.handStatus?.includes('连接');
    btn('hands',M.xr?(M.handStatus||'手势'):M.sim?'手势模拟中':'手势体验',6,6,167,48,active?accent:ghost,active?ink:white,Hand,18);
    btn(M.xr?'recenter':'stereo',M.xr?'重新定位':M.stereo?'退出双目':'双目预览',181,6,153,48,ghost,white,M.xr?RotateCcw:Glasses,18)}
   if(!near){
    let {card,btn,text,rect,c,icon,zone}=on('product');card('rgba(26,35,34,.965)',31);
    text(a.name,24,46,34,white,720);
    text('¥ '+a.price,25,92,27,accent,650);
    const colorX=304-a.color.length*18;
    rect(colorX-29,83,17,17,10,['#857c5b','#c3532f','#8297ae','#e2ddd3','#d19b83','#476057'][M.i],edge);text(a.color,colorX,92,18,soft);
    rect(24,124,282,1,0,edge);
    for(let [i,v] of ['S','M','L','XL'].entries())btn('size'+v,v,24+73*i,145,63,45,M.size===v?paper:ghost,M.size===v?ink:white,null,19,14);
    btn('wear',M.worn===M.i?'已试穿':'试穿',24,209,118,59,ghost,white,M.worn===M.i?Check:Shirt,18,19);
    const inBag=M.bag.some(row=>row.i===M.i&&row.size===M.size);
    btn('buy',inBag?'查看购物袋':'加入购物袋',152,209,154,59,accent,ink,null,21,19);
    let ap=on('actor');ap.btn('style','我的数字人',1,1,192,51,dark,white,UserRound,19);
    for(let [k,ic] of [['left',ChevronLeft],['right',ChevronRight]])on(k).btn(k,'',2,2,64,64,dark,white,ic,29);
    on('near').btn('near','看细节',1,1,150,52,dark,white,ZoomIn,20);
    for(let i=0;i<a.pins.length;i++){
     let p=on('pin'+i);p.rect(5,5,38,38,20,'#14242188',white,1.9);p.rect(15,15,18,18,10,accent);p.zone('pin'+i)
    }
   }else{
    const {card,btn,text,wrap,rect}=on('details');panes.details.bottom=M.part?460:378;panes.details.pos(474,M.part?91:132);rect(1,1,343,panes.details.bottom-2,28,dark,edge,1.5);
    btn('back','放回',18,16,116,48,ghost,white,ArrowLeft,18);text(a.scan?'实物扫描':'数字建模',319,41,18,soft,550,'right');
    let pin=a.pins[M.pin];
    a.pins.forEach((p,i)=>{let w=(309-8*a.pins.length)/a.pins.length;btn('pin'+i,(p[4]==='B'?'魔术贴':p[4]==='A'?'拉链':p[2]),20+(w+8)*i,90,w,48,i===M.pin?accent:ghost,i===M.pin?ink:white,null,17,15)});

    if(M.part){
     text('开合模拟',173,174,18,soft,500,'center');
     text(M.part==='A'?'向下拉动拉头':'向上掀开袋盖',173,422,20,white,550,'center');
     const pg=on('progress');pg.card(dark,35);pg.text('合',40,38,19,soft,550,'center');
     pg.rect(81,34,222,9,6,'#ffffff36');pg.rect(81,34,Math.max(1,222*M.progress),9,6,accent);
     pg.rect(68+222*M.progress,25,26,26,15,paper);pg.text('开',354,38,19,soft,550,'center');pg.zone('slide')
    }else{
     wrap(pin[3],24,195,297,21,white,34);rect(22,273,300,1,0,edge);
     btn('minus','',22,294,62,62,ghost,white,Minus);btn('reset','复位',95,294,154,62,ghost,white,RotateCcw);btn('plus','',260,294,62,62,ghost,white,Plus)
    }
   }
  }
  if(M.modal){
   const mask=on('mask');mask.rect(0,0,3100,1350,0,'#09171499');mask.zone('close');
   const p=on('modal'),{btn,rect,text,wrap,icon}=p;
   const rows=Math.min(4,Math.max(0,M.bag.length-M.page*4));
   const height=M.modal==='bag'?(rows?287+92*rows:338):M.modal==='help'?522:M.modal==='device'?424:M.xr?548:480;
   p.bottom=height;p.pos(0,(668-height)/2);
   rect(1,1,848,height-2,38,'#182623fc',edge,1.5);
   btn('close','',768,24,55,55,ghost,white,X,22);
   function head(title){text(title,50,67,38,white,740)}
   if(M.modal==='help'){
    head('下一家喜欢的店，开在你家里。');
    wrap('想象一下，窗边多了一家远在千里之外的户外店。拿起夹克，翻开口袋，看看边角的针脚。再让数字人穿上，转过身看看肩背。',52,153,736,24,white,39);
    wrap('跟着店主的全景镜头走进雨林，看雨珠怎样滚过袖口。以后，你还可以走进设计师的工作室，问问他为什么把口袋留在这个高度。',52,289,736,23,soft,38);
    if(!M.xr){btn('credits','素材署名',38,434,141,58,null,soft,null,18);btn('import',M.local?'恢复样片':'导入全景片',179,434,173,58,null,soft,Video,18)}
    btn('close','去逛逛',592,429,208,64,accent,ink,ArrowUpRight,21)
   }
   if(M.modal==='bag'){
    const start=M.page*4;
    head('购物袋');
    if(!M.bag.length)text('购物袋还是空的',52,155,25,soft);
    else{
     text('演示价格，仅本机保存',52,123,19,soft);
     M.bag.slice(start,start+4).forEach((row,n)=>{
      const it=items[row.i],y=157+n*92;rect(47,y,752,78,19,ghost);text(it.name,70,y+39,24,white,650);text(it.color+'   /   '+row.size,338,y+39,21,soft);text('¥ '+it.price,565,y+39,22);btn('delete'+(n+start),'',721,y+9,60,60,ghost,white,Trash2);p.zone('goto'+(n+start),47,y,665,78)
     });
     text('合计    ¥ '+M.bag.reduce((sum,a)=>sum+items[a.i].price,0),55,height-70,28,white,700);
     if(start)btn('older','',360,height-100,64,60,ghost,white,ChevronLeft);
     if(start+4<M.bag.length)btn('more','',447,height-100,64,60,ghost,white,ChevronRight)
    }
    btn('close','继续逛',580,height-100,217,61,accent,ink)
   }
   if(M.modal==='hands'){
    head(M.xr?'手势操作':'手势模拟');
    const tips=M.xr?['拇指和食指轻捏，选中商品。','捏住衣服拿近，转动手腕看细节。','捏住空白处左右滑动换款。']:['按住鼠标模拟捏合，松开即放手。','拖动衣服旋转，滚轮缩放。','在空白处左右拖动换款。'];
    tips.forEach((s,i)=>{icon([Hand,RotateCcw,MoveHorizontal][i],70,150+i*59,26,accent);text(s,111,150+i*59,24,white)});
    if(M.xr){
     text(M.stats||'等待手部数据',54,339,21,soft);
     text('手动录制，最多 1800 帧。退出头显后可导出。',54,392,20,soft);
     btn('record',hands.recording?'停止录制':'开始录制',52,444,221,64,ghost,white,Hand)
    }else{
     text('电脑模拟不调用摄像头，也不记录手部数据。',52,328,20,soft);
     if(hands.frameCount){btn('export','导出 '+hands.frameCount+' 帧',344,380,222,64,ghost);btn('clear','清除',588,380,164,64,ghost)}
     btn('sim',M.sim?'退出模拟':'开始模拟',52,380,222,64,accent,ink,Hand)
    }
   }
   if(M.modal==='device'){
    head('头显模式');
    text('在头显浏览器中打开本页，可开启手部追踪。',52,139,23,soft);
    btn('enterAR','MR 透视小店',52,190,360,82,accent,ink,Armchair,24);
    btn('enterVR',M.local?'VR 本地短片':'VR 商家短片',432,190,360,82,paper,ink,Video,24);
    btn('stereo',M.stereo?'退出双目':'电脑双目预览',52,316,244,64,ghost,white,Glasses,20);
    if(M.err)wrap(M.err,323,335,468,19,soft,31)
   }
  }
 }
 let prevTip='';
 function hint(id){
  const p=panes.tip,m=M.modal||M.watch||M.near?null:(id||'').match(/^pin(\d)$/);
  const label=m&&items[M.i].pins[+m[1]];
  const vis=!!label&&view(id).visible;
  p.g.visible=vis;
  if(vis){const a=panes[id];p.pos(a.g.position.x/a.f,-a.g.position.y/a.f-50);
   const title=label[4]==='B'?'揭开魔术贴':label[4]==='A'?'拉开拉链':label[2];
   if(title!==prevTip){p.start();p.card(ink,22);p.text(title,77,22,19,accent,650,'center');prevTip=title}
  }
 }
 return {draw,move,panes,view,toast,hint,expire(){view('toast').visible=!M.watch&&performance.now()<toastUntil}}
}

