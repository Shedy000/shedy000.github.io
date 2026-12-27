// createCloth({THREE, renderer, phone, over}) -> thick knitted cloth as an object for any scene.
// Units: one loop is 1 wide and H tall. Everything passed in or out is in the space of cloth.group. See NOTES.md.
import {K,BAKE} from './knit-data.js';
import * as SH from './shaders.js';
import {fit,clean} from './glyphs.js';
const {H,Len}=K,M=SH.FREE_M,TAU=Math.PI*2;
const clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},inout=x=>x<.5?4*x*x*x:1-(2-2*x)**3/2;
const KMAX=20,END=2.4,FW=(KMAX+2)*M,NN=66,HN=24,STEP=1/120;

/* ---------- textures made in code, shared by every cloth on the page ---------- */
let TX=null;
function textures(THREE){
 if(TX)return TX;let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const finish=t=>{t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t};
 function fibre(){ // combed wool: strokes along x, wraps both ways; rg normal, b height, a slow tone drift
  const w=1024,h=256,c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#6a6a6a';g.fillRect(0,0,w,h);g.lineCap='round';
  const pass=(n,w0,w1,l0,l1,al,slope,lo,hi)=>{for(let i=0;i<n;i++){const x=rnd()*w,y=rnd()*h,l=mix(l0,l1,rnd()),a=(rnd()+rnd()-1)*slope,b=a+(rnd()-.5)*slope*1.4,v=mix(lo,hi,rnd())|0;
   g.strokeStyle=`rgba(${v},${v},${v},${al})`;g.lineWidth=mix(w0,w1,rnd());
   const x2=l*.33,y2=x2*a,x3=l*.66,y3=y2+x2*(a+b)/2+(rnd()-.5)*5,x4=l,y4=y3+x2*b;
   for(const ox of x+l>w?[0,-w]:[0])for(const oy of y<50?[0,h]:y>h-50?[0,-h]:[0]){g.beginPath();g.moveTo(x+ox,y+oy);g.bezierCurveTo(x+x2+ox,y+y2+oy,x+x3+ox,y+y3+oy,x+x4+ox,y+y4+oy);g.stroke()}}};
  pass(260,9,22,160,420,.22,.14,10,215);pass(900,3,6,120,360,.30,.16,0,235);pass(2600,1.2,2.6,80,320,.55,.22,0,255);pass(3000,.8,1.5,60,240,.6,.26,0,255);pass(120,1,1.6,50,150,.5,.6,120,235);
  const d=g.getImageData(0,0,w,h).data,out=new Uint8Array(w*h*4),at=(x,y)=>d[(((y+h)%h)*w+((x+w)%w))*4];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=(y*w+x)*4;
   out[o]=clamp(128+(at(x-1,y)-at(x+1,y))*.5,0,255);out[o+1]=clamp(128+(at(x,y-1)-at(x,y+1))*.5,0,255);out[o+2]=at(x,y);
   out[o+3]=128+60*Math.sin(TAU*(x/w+y/h*2))+50*Math.sin(TAU*(3*x/w-y/h))}
  const t=new THREE.DataTexture(out,w,h);t.wrapT=THREE.RepeatWrapping;return finish(t)}
 function halo(){ // short fringe growing out of the silhouette
  const w=1024,h=128,c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,w,h);g.lineCap='round';
  for(let i=0;i<2500;i++){const x=rnd()*w,q=rnd(),l=10+64*q*q*q*q+18*rnd(),s=rnd()<.5?-1:1,run=s*(l*(.5+2.6*rnd())),b=(rnd()-.5)*40;
   g.strokeStyle=`rgba(255,255,255,${.26+.4*rnd()})`;g.lineWidth=.9+1.1*rnd();
   for(const ox of [0,x<160?w:-w]){g.beginPath();g.moveTo(x+ox,-2);g.bezierCurveTo(x+ox+run*.25,l*.65,x+ox+run*.6+b*.3,l,x+ox+run,l*(.75+.5*rnd()));g.stroke()}}
  const d=g.getImageData(0,0,w,h).data,out=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)out[y*w+x]=d[(y*w+x)*4]*(1-sst(.55,1,y/h));
  const t=new THREE.DataTexture(out,w,h,THREE.RedFormat);t.unpackAlignment=1;return finish(t)}
 function nap(){ // loose curls in every direction
  const w=512,h=512,c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,w,h);g.lineCap='round';
  for(let i=0;i<3400;i++){const x=rnd()*w,y=rnd()*h,a=(rnd()-.5)*(rnd()<.3?6:1.7),l=18+70*rnd()*rnd(),b=a+(rnd()-.5)*2.6,m=l*.5,x2=Math.cos(a)*m,y2=Math.sin(a)*m,x3=x2+Math.cos(b)*m,y3=y2+Math.sin(b)*m;
   g.strokeStyle=`rgba(255,255,255,${.12+.5*rnd()*rnd()})`;g.lineWidth=.7+1.1*rnd();for(const ox of x<90?[0,w]:x>w-90?[0,-w]:[0])for(const oy of y<90?[0,h]:y>h-90?[0,-h]:[0]){g.beginPath();g.moveTo(x+ox,y+oy);g.quadraticCurveTo(x+x2+ox,y+y2+oy,x+x3+ox,y+y3+oy);g.stroke()}}
  const d=g.getImageData(0,0,w,h).data,out=new Uint8Array(w*h);for(let i=0;i<w*h;i++)out[i]=d[i*4];const t=new THREE.DataTexture(out,w,h,THREE.RedFormat);t.unpackAlignment=1;t.wrapT=THREE.RepeatWrapping;return finish(t)}
 const bk=Uint8Array.from(atob(BAKE),c=>c.charCodeAt(0)),bake=new THREE.DataTexture(bk,K.bw,K.bh);bake.wrapS=THREE.RepeatWrapping;bake.minFilter=bake.magFilter=THREE.LinearFilter;bake.needsUpdate=true;
 return TX={bake,fib:fibre(),halo:halo(),nap:nap()}}

/* ---------- shape of a loop as it relaxes at constant yarn length ---------- */
const offs=t=>{let x=0,y=0,z=K.z0;for(let n=1;n<=3;n++){x+=K.ax[n-1]*Math.sin(2*n*TAU*t);y+=K.ay[n-1]*Math.cos((2*n-1)*TAU*t);z+=K.az[n-1]*Math.cos(2*n*TAU*t)}return[x,y,z]};
const warp=(x,y)=>{const s=Math.sin;return[(s(x*1.31+y*2.17+.5)+.8*s(-2.3*x+1.7*y+2)+.5*s(4.1*x+3.3*y))*.021,(s(x*2.03-y*1.27+1.1)+.8*s(1.6*x+2.9*y+4)+.5*s(-3.7*x+3.9*y))*.017,(s(x*1.7+y*1.1+3)+s(-1.2*x+2.3*y))*.02]};
const TA=32,TS=80,tab=[];for(let i=0;i<=TA;i++){const a=i/TA,X=[0],Y=[0],e=1/TS;for(let j=0;j<TS;j++){const p=offs(j*e),q=offs((j+1)*e),dx=q[0]-p[0]+e,dy=q[1]-p[1],l=Math.hypot(dx,dy),th=Math.atan2(dy,dx)*a;X.push(X[j]+l*Math.cos(th));Y.push(Y[j]+l*Math.sin(th))}
 const my=(Y[0]+Y[TS/2])/2,P=X[TS];tab.push({P,x:X.map((v,j)=>v-P*j/TS),y:Y.map(v=>v-my)})}
const look=(a,t)=>{a=clamp(a,0,1)*TA;const i=Math.min(TA-1,a|0),f=a-i;t=(t-Math.floor(t))*TS;const j=Math.min(TS-1,t|0),g=t-j,A=tab[i],B=tab[i+1];return[mix(mix(A.x[j],A.x[j+1],g),mix(B.x[j],B.x[j+1],g),f),mix(mix(A.y[j],A.y[j+1],g),mix(B.y[j],B.y[j+1],g),f),mix(A.P,B.P,f)]};
const pitch=a=>{a=clamp(a,0,1)*TA;const i=Math.min(TA-1,a|0);return mix(tab[i].P,tab[i+1].P,a-i)};
const relax=d=>1-.86*d*d/(d*d+.8),crimp=(s,d)=>relax(d)*(s<0?mix(.35,1,sst(-1,0,s)):1);
const restLen=(()=>{let u=0;for(let i=0;i<60;i++){const d=(i+.5)/60*END;u+=pitch(crimp(-d,d))*END/60}return u})();

export function createCloth({THREE,renderer,phone=false,over:opt={}}){
 const O={breeze:true,segs:phone?22:24,fat:phone?44:64,haloSegs:phone?8:14,hairs:phone?2:6,order:0,sizes:[1,.78,.6,.48],tail:restLen,...opt};
 const T=textures(THREE),group=new THREE.Group(),net=new THREE.Group();group.add(net);
 const freeA=new Float32Array(FW*4),tFree=new THREE.DataTexture(freeA,FW,1,THREE.RGBAFormat,THREE.FloatType);tFree.needsUpdate=true;
 const v2=(n,C)=>Array.from({length:n},()=>new C());
 const U={uC:{value:12},uX0:{value:0},uX1:{value:0},uY0:{value:0},uF:{value:0},uEnd:{value:-END},uPx:{value:.01},uRows:{value:1e6},uTug:{value:new THREE.Vector4()},uPhF:{value:0},uTop:{value:new THREE.Vector3()},uBot:{value:-99},uV:{value:new THREE.Vector2(1,1)},
  uPop:{value:0},uTaper:{value:1},uDp:{value:v2(SH.MAXD,THREE.Vector4)},uDv:{value:v2(SH.MAXD,THREE.Vector3)},uDn:{value:0},uSa:{value:v2(SH.MAXS,THREE.Vector4)},uSb:{value:v2(SH.MAXS,THREE.Vector2)},uSn:{value:0},uSx:{value:new THREE.Vector4()},
  uTipP:{value:new THREE.Vector3()},uTipT:{value:new THREE.Vector3(0,-1,0)},uTipC:{value:1},uDye:{value:O.dye?1:0},
  tFree:{value:tFree},tPat:{value:null},tBake:{value:T.bake},tFib:{value:T.fib},tHalo:{value:T.halo},tNap:{value:T.nap}};
 const mats=[],geos=[],mat=(v,f,o={})=>{const m=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:v,fragmentShader:f,uniforms:{...U,uK0:{value:0}},side:THREE.DoubleSide,...o});mats.push(m);return m};
 const over={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation};

 /* ---------- meshes ---------- */
 function geo(pos,idx,extra){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3));if(extra)g.setAttribute('aH',new THREE.BufferAttribute(new Float32Array(extra),2));g.setIndex(idx);g.instanceCount=0;geos.push(g);return g}
 function tube(ST,CO){const p=[],ix=[],C=CO+3;for(let i=0;i<=ST;i++)for(let j=0;j<C;j++){const q=clamp(j-1,0,CO)/CO*2-1;p.push(i/ST,Math.sin(q*Math.PI/2)*.35+q*.65,j===0||j===C-1?1:0)}
  for(let i=0;i<ST;i++)for(let j=0;j<C-1;j++){const a=i*C+j;ix.push(a,a+1,a+C,a+1,a+C+1,a+C)}return geo(p,ix)}
 function halo(ST){const p=[],ix=[];for(const s of[-1,1]){const b=p.length/3;for(let i=0;i<=ST;i++)p.push(i/ST,s,0,i/ST,s,1);for(let i=0;i<ST;i++){const a=b+i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}}return geo(p,ix)}
 function hairs(n,sg){const p=[],ix=[],h=[];for(let k=0;k<n;k++){const b=p.length/3;for(let i=0;i<=sg;i++)for(const s of[-1,1]){p.push(i/sg,s,0);h.push(k,0)}for(let i=0;i<sg;i++){const a=b+i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}}return geo(p,ix,h)}
 function dots(n){const p=[],ix=[];for(let i=0;i<n;i++){const b=i*4;for(const y of[-1,1])for(const x of[-1,1])p.push((i+.5)/n,x,y);ix.push(b,b+1,b+2,b+1,b+3,b+2)}return geo(p,ix)}
 // width of a device pixel on the cloth, for hairs thinner than a pixel
 const vp=new THREE.Vector4(),wp=new THREE.Vector3();
 const measure=(r,_s,cam)=>{r.getCurrentViewport(vp);const e=cam.projectionMatrix.elements,ws=net.getWorldScale(wp).y;let d=1;if(cam.isPerspectiveCamera)d=Math.max(.01,-wp.setFromMatrixPosition(net.matrixWorld).applyMatrix4(cam.matrixWorldInverse).z);U.uPx.value=2*d/(e[5]*Math.max(1,vp.w)*ws)};
 const add=(g,m,ro)=>{const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=ro+O.order;o.onBeforeRender=measure;net.add(o);return o};
 const twin=g=>{const o=new THREE.InstancedBufferGeometry();for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(g.index);o.instanceCount=0;geos.push(o);return o};
 // smaller loops get fewer triangles, so a finer cloth costs about the same
 const lods=new Map(),lod=s=>{const q=s>.95?1:s>.7?.78:s>.54?.6:.48;if(!lods.has(q))lods.set(q,q===1?[tube(O.segs,5),halo(O.haloSegs),hairs(O.hairs,3)]:[tube(Math.max(phone?12:14,Math.round(O.segs*q)),phone?3:4),halo(Math.max(5,Math.round(O.haloSegs*q))),hairs(Math.max(1,Math.round(O.hairs*q*.7)),3)]);return lods.get(q)};
 const[tg,hg,rg]=lod(1),tg2=tube(O.fat,8),sg=dots(24);
 const gg=new THREE.PlaneGeometry(1,1);geos.push(gg);const gnd=add(gg,mat(SH.GND_V,SH.GND_F,over),-1);
 const fabric=add(tg,mat(SH.YARN_V,SH.YARN_F),0),shadowM=add(sg,mat(SH.SHAD_V,SH.SHAD_F,{...over,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor}),1);
 const freeM=add(tg2,mat(SH.YARN_V,SH.YARN_F,{transparent:true,blending:THREE.NoBlending}),2);
 const hm=()=>mat(SH.HALO_V,SH.HALO_F,over),rm=()=>mat(SH.HAIR_V,SH.HAIR_F,over);
 // fuzz of the cloth goes under the shadow of the loose yarn, fuzz of the loose yarn over it
 const fuzzA=[add(hg,hm(),.3),add(rg,rm(),.6)],fuzzB=[add(twin(hg),hm(),3),add(twin(rg),rm(),4)];
 const hp=hairs(phone?26:44,6),tipM=add(hp,mat(SH.TIP_V,SH.TIP_F,over),2.5);hp.instanceCount=1;

 /* ---------- layout ---------- */
 let VW=12,VH=8,head=.30,key='',patKey='',base0=null; // window in group units
 let k=1,iVW=12,C=14,RL=15,ROWS=14,N=210,X0=0,X1=0,Y0=0,pat=null,to=null,own=null,textX=0; // the grid in loops
 let zoom=null,text='',topts={},set=null,places=[],dirty=2,now=0;
 const S={F:0,want:null,inited:false,energy:1,r1:3,l1:.1,l2:.1,L:O.tail,held:0,hand:null,fed:0,feed:null,hang:3,pull:0,tens:0,speed:0,auto:0,pF:0,hx:0,hy:0,hz:0,fx:0,fy:0,fz:0,hb:1,fb:1,h0:[0,0,0],f0:[0,0,0],dd:END};
 const inn=v=>[(v.x-net.position.x)/k,(v.y-net.position.y)/k,((v.z||0)-net.position.z)/k],outX=x=>x*k+net.position.x,outY=y=>y*k+net.position.y,vec=(x,y,z)=>new THREE.Vector3(outX(x),outY(y),z*k);
 const topY=()=>VH/2-head;
 function grid(nk){ // allocate the loops for loop scale nk
  k=nk;iVW=VW/k;C=base0.cols?Math.max(3,Math.round(base0.cols/k)):2*Math.ceil(iVW/2+.05)+1;X0=-C/2;X1=C/2;RL=C+1;Y0=topY()/k;
  ROWS=base0.rows?Math.max(1,Math.round(base0.rows/k)):Math.ceil((VH/2/k+Y0+.62)/H)+1;const f=N?S.F/N:0;N=RL*ROWS;S.F=f*N;
  pat=new Uint8Array(N*4);to=new Uint8Array(N);own=new Int16Array(N).fill(-1);
  U.tPat.value?.dispose();const t=new THREE.DataTexture(pat,RL,ROWS,THREE.RGBAIntegerFormat,THREE.UnsignedByteType);t.internalFormat='RGBA8UI';t.unpackAlignment=1;t.needsUpdate=true;U.tPat.value=t;
  U.uC.value=C;U.uX0.value=X0;U.uX1.value=X1;U.uY0.value=Y0;U.uV.value.set(iVW,VH/k);U.uRows.value=base0.rows?ROWS:1e6;U.uBot.value=base0.rows?Y0-(ROWS-1)*H-.75:-1e3;
  const by=base0.rows?Y0-(ROWS-1)*H-1:-VH/2/k-1;
  const p=gg.attributes.position,w=(C+1)/2;p.setXYZ(0,-w,Y0+2,-.62);p.setXYZ(1,w,Y0+2,-.62);p.setXYZ(2,-w,by,-.62);p.setXYZ(3,w,by,-.62);p.needsUpdate=true;
  {const g=lod(k);fabric.geometry=g[0];fuzzA[0].geometry=g[1];fuzzA[1].geometry=g[2]}
  place();S.inited=false;dirty=3}
 function place(s=k,ax=null){k=s;net.scale.setScalar(s);net.position.set(ax==null?0:ax-s*textX,topY()-s*Y0,0)}
 const idx=(r,c)=>r*RL+(r%2?c:C-1-c);

 /* ---------- text and patterns, changed loop by loop ---------- */
 const room=s=>({cols:(base0?.cols?base0.cols:VW)/s-2*(topts.margin??1.4),rows:(base0?.rows?base0.rows*H:VH-head)/s/H-1});
 function compose(t,o){ // -> cells of the present grid
  const st=o.rowsOf?{lines:[],w:o.rowsOf[0].length,h:o.rowsOf.length,up:0,dn:0,k:1}:fit(t,o.size?[o.size]:O.sizes,room,o);return st}
 function cellsOf(st,o){
  const vis=Math.floor((base0.rows?ROWS*H:(VH-head)/k)/H),al=o.align||'center',half=base0.cols?C/2:iVW/2,m=o.left??o.margin??1.4;
  let x=al==='left'||o.left!=null?-Math.floor(half-m):al==='right'?Math.floor(half-m)-st.w+1:-Math.round((st.w-1)/2);
  const c0=clamp(Math.round(x-X0-.5),0,Math.max(0,C-st.w)),lo=st.up+1,top=clamp(o.top!=null?o.top:Math.round((vis-st.h)*(o.rise??.46)),Math.min(lo,ROWS),Math.max(lo,ROWS-st.h-st.dn-1)),cells=[],pl=[];
  if(o.rowsOf)o.rowsOf.forEach((l,r)=>[...l].forEach((v,c)=>{const q='.Xo'.indexOf(v==='x'?'X':v==='O'?'o':v);if(q>0&&top+r<ROWS&&c0+c<C)cells.push([top+r,c0+c,q,0])}));
  let n=0;for(const l of st.lines)for(const g of l.list){g.g.rows.forEach((s,r)=>[...s].forEach((v,c)=>{const R=top+l.y-g.g.up+r;if(v==='X'&&R>=0&&R<ROWS&&c0+g.x+c<C)cells.push([R,c0+g.x+c,o.color??1,n])}));
   pl.push({ch:g.ch,line:st.lines.indexOf(l),c0:c0+g.x,c1:c0+g.x+g.g.w,r0:top+l.y,r1:top+l.y+l_rows(st)});n++}
  textX=X0+c0;return{cells,pl,c0,top}}
 const l_rows=st=>st.font==='slim'?7:9;
 const tasks=[];let nextAt=0,needle={x:0,y:0,active:false,i:-1,letter:-1,erasing:false},nx=0,ny=0;
 const putCol=(i,v)=>{to[i]=v;pat[i*4]=pat[i*4+1]=v;pat[i*4+2]=0};
 // what is not finished yet jumps to its end
 function settle(){for(const t of tasks)putCol(t.i,t.v);tasks.length=0;U.tPat.value.needsUpdate=true;U.uPop.value=0}
 function apply(p,animate,o){
  const want=new Uint8Array(N),wo=new Int16Array(N).fill(-1);for(const[r,c,v,n]of p.cells){const i=idx(r,c);want[i]=v;wo[i]=n}places=p.pl;
  if(!animate){for(const t of tasks)putCol(t.i,t.v);tasks.length=0;for(let i=0;i<N;i++)putCol(i,want[i]);own=wo;U.tPat.value.needsUpdate=true;nextAt=0;dirty=2;const l=p.pl[p.pl.length-1];if(l){nx=needle.x=X0+l.c1-.5;ny=needle.y=Y0-l.r0*H}return 0}
  const off=new Map(),on=new Map();let nOff=0;for(let i=0;i<N;i++)if(want[i]!==to[i]){const m=want[i]?on:off,g=want[i]?wo[i]:own[i];if(!m.has(g))m.set(g,[]);m.get(g).push(i);if(!want[i])nOff++}
  own=wo;let end=now;const rc=i=>{const r=Math.floor(i/RL),q=i%RL;return[r,r%2?q:C-1-q]};
  const start=(i,v,at,du)=>{const j=tasks.findIndex(t=>t.i===i);if(j>=0){const b=pat[i*4+2];pat[i*4]=pat[i*4+1]=b>77||!b?pat[i*4+1]:pat[i*4];tasks.splice(j,1)}to[i]=v;pat[i*4+2]=0;tasks.push({i,v,at,du});end=Math.max(end,at+du)};
  // pulling out: one letter in 160 ms, a whole word in 220
  if(nOff){const all=[...off.keys()].sort((a,b)=>b-a).flatMap(g=>off.get(g).sort((a,b)=>b-a)),T=off.size>1?.22:.16;all.forEach((i,j)=>start(i,0,now+(T-.09)*j/Math.max(1,all.length-1),.09))}
  if(on.size){const gs=[...on.keys()].sort((a,b)=>a-b),n=gs.length,relay=o.sweep;let t0=relay?now:clamp(Math.max(now,nextAt),now,now+.08);if(off.size>1&&!relay)t0=now+.12;
   const T=relay?.45:o.time??(n>3?Math.min(1.1,.3+.11*n):.4),step=n>1?Math.max(0,Math.min(.107*(o.time?9:1),(T-(relay?.2:.32))/(n-1))):0,one=relay?.06:Math.min(.18,T-.14);
   gs.forEach((g,q)=>{const l=on.get(g).sort((a,b)=>a-b),at=t0+q*step;l.forEach((i,j)=>start(i,want[i],at+one*j/Math.max(1,l.length-1),.14));nextAt=at+.107})}
  U.uPop.value=1;U.tPat.value.needsUpdate=true;dirty=2;return end-now}
 function setText(t,o={}){
  text=t;patKey='';const {animate=false,...rest}=o;topts={...topts,...rest};if(o.align)delete topts.left;if(Array.isArray(t))topts.rowsOf=t;else if(!rest.rowsOf)delete topts.rowsOf;if(!base0)return{};
  const st=compose(t,topts);set=st;let sweep=false,dur=0;
  if(Math.abs(st.k-(zoom?.grid??k))>1e-4||(zoom&&Math.abs(st.k-zoom.k1)>1e-4)){
   if(zoom)finishZoom();
   if(!animate){grid(st.k)}
   else if(st.k<k-1e-4){ // finer loops: move the old word to the new grid, then step back from it
    const old=to.slice(),oC=C,oRL=RL,oR=ROWS,oX=textX,k0=k,oc=Math.round(oX-X0);let t0=1e9;settle();for(let i=0;i<old.length;i++)if(old[i])t0=Math.min(t0,Math.floor(i/oRL));
    grid(st.k);const p=cellsOf(st,topts),dc=p.c0-oc,ax1=k*textX;
    for(let r=0;r<Math.min(oR,ROWS);r++)for(let c=0;c<oC;c++){const v=old[r*oRL+(r%2?c:oC-1-c)];if(v&&c+dc>=0&&c+dc<C)putCol(idx(r,c+dc),v)}
    zoom={k0,k1:st.k,a0:k0*oX,a1:ax1,t:0,grid:st.k};sweep=true;place(k0,zoom.a0)}
   else{ // coarser loops: come closer first, then swap to the small grid
    settle();const keep=textX;zoom={k0:k,k1:st.k,a0:k*textX,a1:0,t:0,grid:k,then:()=>{}};
    // the finer grid shows the new text already, anchored where the coarse one will be
    const kk=k,sv=[X0,X1,C,Y0,iVW];const p=cellsOf(st,{...topts,top:0});textX=keep;const half=(base0.cols||VW)/2/st.k,c1=2*Math.ceil(VW/st.k/2+.05)+1,cc=base0.cols?Math.max(3,Math.round(base0.cols/st.k)):c1,m=topts.left??topts.margin??1.4,al=topts.align||'center';
    let x=al==='left'||topts.left!=null?-Math.floor(half-m):al==='right'?Math.floor(half-m)-st.w+1:-Math.round((st.w-1)/2);const cx=clamp(Math.round(x+cc/2-.5),0,Math.max(0,cc-st.w));zoom.a1=st.k*(cx-cc/2);
    const vis=Math.floor((base0.rows?Math.round(base0.rows/st.k)*H:(VH-head)/st.k)/H),top=topts.top??Math.round((vis-st.h)*(topts.rise??.46));zoom.top=Math.max(st.up+1,top);sweep=true;
    const q=cellsOf(st,{...topts,top:zoom.top});dur=apply(q,true,{sweep});place(k,zoom.a0);return{...info(),duration:Math.max(dur,.45)}}}
  const p=cellsOf(st,topts);if(zoom)place(k,mix(zoom.a0,zoom.a1,0));dur=apply(p,animate,{...topts,sweep});return{...info(),duration:animate?Math.max(dur,sweep?.45:0):0}}
 function finishZoom(){const z=zoom;zoom=null;if(Math.abs(z.k1-z.grid)<1e-4){place(z.k1);dirty=2;return}settle();const f=tasks.length;grid(z.k1);apply(cellsOf(set,topts),false,topts);return f}
 const info=()=>({text:set?.lines.map(l=>l.str).join(' ')??'',lines:set?.lines.length??0,font:set?.font,size:set?.k,cut:!!set?.cut,fits:!set?.cut});
 function letters(){return places.map(p=>({ch:p.ch,line:p.line,x0:outX(X0+p.c0),x1:outX(X0+p.c1),x:outX(X0+(p.c0+p.c1)/2),top:outY(Y0-p.r0*H+.3),bottom:outY(Y0-p.r1*H+.3)}))}

 /* ---------- where things are ---------- */
 function base(s){const r=Math.floor(s/RL),q=s-r*RL,dir=((r%2)+2)%2?1:-1,xs=dir<0?X1:X0,y=Y0-r*H;
  if(s<0)return{x:X1,y:Y0,tx:-1,ty:0,a:-1,r:0,dir:-1};
  if(q<=C)return{x:xs+dir*q,y,tx:dir,ty:0,a:dir,r,dir};const g=Math.PI*(q-C);return{x:xs+dir*C+dir*H/2*Math.sin(g),y:y-H/2+H/2*Math.cos(g),tx:dir*Math.cos(g),ty:-Math.sin(g),a:dir*Math.cos(g),r,dir}}
 const lastF=()=>clamp(S.F,0,N-1e-3);
 function give(x,y){const t=U.uTug.value;let d=(x-t.x)**2+(y-t.y)**2,e=Math.exp(-d*.16),X=t.z*e,Y=t.w*e,Z=0;for(let i=0;i<U.uDn.value;i++){const p=U.uDp.value[i],v=U.uDv.value[i];e=Math.exp(-((x-p.x)**2+(y-p.y)**2)*p.z);X+=v.x*e;Y+=v.y*e;Z+=v.z*e}return[X,Y,Z]}
 // y of the upper edge of the wool over x, partly undone row included
 function edgeY(x){const b=base(lastF()),nr=b.r+1,ahead=sst(-.45,.45,(x-b.x)*b.dir);return Y0-(S.F>0?mix(nr,b.r,ahead):0)*H+.74}
 function surface(x){const ix=(x-net.position.x)/k,y=edgeY(ix),w=warp(ix,y),g=give(ix,y-.5);return vec(ix+g[0],y+w[1]+g[1],-.12+g[2])}
 function face(x,y){const ix=(x-net.position.x)/k,iy=(y-net.position.y)/k,g=give(ix,iy);return vec(ix+g[0],iy+g[1],.46+g[2])}
 function front(){const b=base(lastF()),w=warp(b.x,b.y),g=give(b.x,b.y),p=vec(b.x+w[0]+g[0],b.y+w[1]+g[1],.3+g[2]);
  return{x:p.x,y:p.y,z:p.z,position:p,dir:new THREE.Vector3(b.tx,b.ty,0),row:b.r,rows:ROWS,top:outY(Y0-(b.r+(S.F>0?1:0))*H+.74),f:S.F/N}}

 /* ---------- the loose yarn: a Verlet rope front -> hand -> ball or hanging end ---------- */
 const mk=()=>new Float64Array(NN),P=[mk(),mk(),mk()],Q=[mk(),mk()],tmp=[mk(),mk(),mk(),mk(),mk()],lx=mk(),ly=mk();const[px,py,pz]=P,[ox,oy]=Q;
 const arc=i=>i<=HN?i*S.l1:S.r1+(i-HN)*S.l2;
 function lens(r1,L){ // new lengths; nodes slide along the rope when the change is not small
  r1=Math.max(.3,r1);L=Math.max(r1+.25,L);const l1=r1/HN,l2=(L-r1)/(NN-1-HN);
  if(S.inited&&(Math.abs(r1-S.r1)>.10||Math.abs(L-S.L)>.35)){const old=S.L;let j=0;for(let i=0;i<NN;i++){const a=i<=HN?i*l1:r1+(i-HN)*l2;if(a>old){const e=a-old,n=NN-1;tmp[0][i]=px[n];tmp[1][i]=py[n]-e*.9;tmp[2][i]=pz[n];tmp[3][i]=ox[n];tmp[4][i]=oy[n]-e*.9;continue}
    while(j<NN-2&&arc(j+1)<a)j++;const t=clamp((a-arc(j))/((arc(j+1)-arc(j))||1),0,1);[px,py,pz,ox,oy].forEach((A,q)=>{tmp[q][i]=mix(A[j],A[j+1],t)})}
   [px,py,pz,ox,oy].forEach((A,q)=>A.set(tmp[q]))}
  S.r1=r1;S.L=L;S.l1=l1;S.l2=l2}
 let bx=0,by=0;
 function pose(){ // whole rope in a sensible still shape
  const b=base(lastF());bx=b.x;by=b.y;for(let i=0;i<NN;i++){const a=arc(i);let x,y,z=0;
   if(S.held&&i<=HN){const t=i/HN,sag=Math.sqrt(Math.max(0,S.r1**2-(S.hx-bx)**2-(S.hy-by)**2))*.45;x=mix(bx,S.hx,t);y=mix(by,S.hy,t)-sag*4*t*(1-t)*.6;z=S.hz*t}
   else if(S.held&&S.fed){const t=(i-HN)/(NN-1-HN);x=mix(S.hx,S.fx,t);y=mix(S.hy,S.fy,t)-.4*Math.sin(Math.PI*t);z=mix(S.hz,S.fz,t)}
   else if(S.held){x=S.hx;y=S.hy-(a-S.r1);z=S.hz}
   else if(S.fed){const t=i/(NN-1);x=mix(bx,S.fx,t);y=mix(by,S.fy,t)-.4*Math.sin(Math.PI*t);z=S.fz*t}
   else{x=bx-b.tx*Math.min(a,.5);y=by-a}
   px[i]=ox[i]=x;py[i]=oy[i]=y;pz[i]=z}S.inited=true}
 function sim(dt){
  const b=base(lastF()),n=NN-1,pu=Math.max(S.pull,S.auto);let dx=-b.tx,dy=-b.ty;
  if(!S.inited)pose();
  // the loop being undone may jump a long way in one step: carry the rope along instead of stretching it
  const jx=b.x-bx,jy=b.y-by,jl=Math.hypot(jx,jy);bx=b.x;by=b.y;const jk=jl>.25?1-.25/jl:0;
  let hjx=0,hjy=0,fjx=0,fjy=0;
  if(S.held){const e=clamp(S.hb,0,1),q=inout(e),t=S.ht,x=mix(S.h0[0],t[0],q),y=mix(S.h0[1],t[1],q);hjx=x-S.hx;hjy=y-S.hy;S.hx=x;S.hy=y;S.hz=mix(S.h0[2],t[2],q);S.hb=Math.min(1,S.hb+dt/S.grab)}
  if(S.fed){const q=inout(clamp(S.fb,0,1)),t=S.ft,x=mix(S.f0[0],t[0],q),y=mix(S.f0[1],t[1],q);fjx=x-S.fx;fjy=y-S.fy;S.fx=x;S.fy=y;S.fz=mix(S.f0[2],t[2],q);S.fb=Math.min(1,S.fb+dt/.22)}
  const d=Math.hypot(S.hx-b.x,S.hy-b.y);
  if(S.held){const sl=mix(1.07,1.004,pu),mn=Math.min(3.4,d*1.3+1.0),lim=Math.max(d*sl,mn);let r=S.r1+(lim-S.r1)*Math.min(1,dt*(lim>S.r1?6:3));r=Math.min(Math.max(r,d*1.003),Math.max(d*1.3+.4,mn));
   let rest;if(S.fed){const d2=Math.hypot(S.fx-S.hx,S.fy-S.hy,S.fz-S.hz);rest=Math.max(d2*mix(1.05,1.02,pu),.3)}else{const c=S.L-S.r1;rest=c+(S.hang-c)*Math.min(1,dt*(c>S.hang+.6?26:5))}lens(r,r+rest)}
  else if(S.fed){const L=Math.max(.6,Math.hypot(S.fx-b.x,S.fy-b.y)*mix(1.06,1.02,pu));lens(L*HN/n,L)}
  else{const L=S.L+(O.tail-S.L)*Math.min(1,dt*6),r=S.r1+(L*HN/n-S.r1)*Math.min(1,dt*6);lens(Math.min(r,L-.3),L)}
  // slack yarn leaves along the row it came from, taut yarn goes straight to the hand
  if(S.held||S.fed){const X=(S.held?S.hx:S.fx)-b.x,Y=(S.held?S.hy:S.fy)-b.y,D=Math.hypot(X,Y)||1,q=.9*pu*sst(.5,2,D);dx=mix(dx,X/D,q);dy=mix(dy,Y/D,q);const m=Math.hypot(dx,dy)||1;dx/=m;dy/=m}
  const l1=S.l1,l2=S.l2,stiff=mix(.45,.12,S.held||S.fed?pu:0);
  if(jk||hjx||hjy||fjx||fjy){const hk=Math.hypot(hjx,hjy),fk=Math.hypot(fjx,fjy),hq=hk>.12?1-.12/hk:0,fq=fk>.12?1-.12/fk:0;
   if(jk||hq||fq)for(let i=0;i<NN;i++){const t=S.held?(i<=HN?i/HN:1):S.fed?i/n:0,u=S.held?(i<=HN?0:S.fed?(i-HN)/(n-HN):0):S.fed?t:0,wf=S.held?1-Math.min(1,i/HN):1-t,wh=S.held?t*(1-u):0,sx=jx*jk*wf+hjx*hq*wh+fjx*fq*u,sy=jy*jk*wf+hjy*hq*wh+fjy*fq*u;px[i]+=sx;ox[i]+=sx;py[i]+=sy;oy[i]+=sy}}
  let en=0;lx.set(px);ly.set(py);const g=-34*dt*dt,lift=S.held?Math.max(0,1-d/3.4)*120*dt*dt:0,wall=VW/2/k-(phone?1.15:1.5),pinN=S.fed;
  for(let i=2;i<NN;i++){const vx=(px[i]-ox[i])*.982,vy=(py[i]-oy[i])*.982;ox[i]=px[i];oy[i]=py[i];px[i]+=clamp(vx,-.5,.5);py[i]+=clamp(vy,-.5,.5)+g+(i<HN?lift*Math.sin(Math.PI*i/HN):0);
   if(!S.held&&!S.fed&&i>5){const o=px[i]-wall;if(o>0)px[i]-=o*.05}}
  if(!S.fed){const h=S.held?HN:6;for(let i=h+1;i<NN;i++){const kk=S.held?.075:.04,ty=py[h]-(S.held?(i-h)*l2:Math.max(0,Math.min(i,HN)-h)*l1+Math.max(0,i-HN)*l2),dd=(ty-py[i])*kk,q=S.held?(px[h]-px[i])*.03:0;py[i]+=dd;oy[i]+=dd;px[i]+=q;ox[i]+=q}}
  const pin=()=>{px[0]=b.x;py[0]=b.y;px[1]=b.x+dx*l1;py[1]=b.y+dy*l1;if(S.held){px[HN]=S.hx;py[HN]=S.hy}if(pinN){px[n]=S.fx;py[n]=S.fy}};
  for(let it=0;it<26;it++){pin();
   for(let i=1;i<n;i++){const l=i<HN?l1:l2,ex=px[i+1]-px[i],ey=py[i+1]-py[i],D=Math.hypot(ex,ey)||1e-6,kk=(D-l)/D*.5,pa=i===1||(S.held&&i===HN),pb=(S.held&&i+1===HN)||(pinN&&i+1===n);
    const wa=pa?0:pb?2:1,wb=pb?0:pa?2:1;px[i]+=ex*kk*wa;py[i]+=ey*kk*wa;px[i+1]-=ex*kk*wb;py[i+1]-=ey*kk*wb}
   if(S.no)for(let i=3;i<n-1;i++){if(S.held&&Math.abs(i-HN)<2)continue;const a=px[i]-S.no[0],b=py[i]-S.no[1],D=Math.hypot(a,b);if(D<S.no[2]){const q=S.no[2]/(D||1e-3);px[i]=S.no[0]+(D?a*q:S.no[2]);py[i]=S.no[1]+b*q}}
   if(it%2===0)for(let i=2;i<n;i++){if(S.held&&i===HN)continue;const st=i*l1<2.4||(S.held&&Math.abs(i-HN)<5)?stiff:.12;px[i]+=((px[i-1]+px[i+1])/2-px[i])*st;py[i]+=((py[i-1]+py[i+1])/2-py[i])*st}}
  pin();for(let i=0;i<NN;i++)en+=(px[i]-lx[i])**2+(py[i]-ly[i])**2;
  // depth is not simulated, only led: from the cloth to the hand and on to the ball
  const zq=Math.min(1,dt*16);for(let i=0;i<NN;i++){let z=0;const h=S.hz-.62,f=S.fz-.62;if(S.held)z=i<=HN?h*sst(0,1,i/HN*1.02):S.fed?mix(h,f,sst(0,1,(i-HN)/(n-HN))):h;else if(S.fed)z=f*sst(0,1,i/n);pz[i]+=(z-pz[i])*(S.held&&i===HN||pinN&&i===n?1:zq)}
  S.energy=en;
  const taut=S.held?sst(.93,.985,d/S.r1):0;S.tens+=(clamp(.35*taut+.75*pu*taut,0,1)-S.tens)*Math.min(1,dt*12)}
 function rope(X){ // smooth curve through the rope nodes
  const L1=S.r1;let g=X<L1?X/S.l1:HN+(X-L1)/S.l2;g=clamp(g,0,NN-1.001);const i=Math.floor(g),f=g-i,n=NN-1;
  const at=(A,q)=>q<0?2*A[0]-A[-q]:q>n?2*A[n]-A[2*n-q]:A[q],w0=(1-f)**3/6,w1=(3*f**3-6*f*f+4)/6,w2=(-3*f**3+3*f*f+3*f+1)/6,w3=f**3/6,e=A=>w0*at(A,i-1)+w1*at(A,i)+w2*at(A,i+1)+w3*at(A,i+2);
  return[e(px),e(py),e(pz)]}
 const QS=.1,QN=860,qa=new Float64Array(QN*3),qb=new Float64Array(QN*3);let qn=QN;
 function bakeRope(){ // even samples, then a smoothing that grows away from the cloth: no kink at the hand
  const m=Math.min(QN-12,Math.ceil(S.L/QS));qn=Math.min(QN,m+12);const e=rope(S.L),e0=rope(Math.max(0,S.L-.5));let ex=e[0]-e0[0],ey=e[1]-e0[1],el=Math.hypot(ex,ey)||1;ex/=el;ey/=el;
  for(let i=0;i<qn;i++){const X=i*QS;if(X<=S.L){const r=rope(X);qa[i*3]=r[0];qa[i*3+1]=r[1];qa[i*3+2]=r[2]}else{qa[i*3]=e[0]+ex*(X-S.L);qa[i*3+1]=e[1]+ey*(X-S.L);qa[i*3+2]=e[2]}}
  const T=S.tens;if(T>.25&&S.held){const A=.075*(T-.25),w=Math.sin(now*82)*A,n=Math.min(qn,Math.ceil(S.r1/QS));for(let i=1;i<n;i++)qa[i*3+1]+=w*Math.sin(Math.PI*i/n)+.4*w*Math.sin(2*Math.PI*i/n+now*31)*Math.sin(Math.PI*i/n)}
  for(let p=0;p<3;p++){for(let i=0;i<qn;i++){const R=Math.min(9,(i*.55)|0,qn-1-i);let x=0,y=0,z=0;for(let j=-R;j<=R;j++){const o=(i+j)*3;x+=qa[o];y+=qa[o+1];z+=qa[o+2]}const w=1/(2*R+1);qb[i*3]=x*w;qb[i*3+1]=y*w;qb[i*3+2]=z*w}qa.set(qb)}}
 const AT=[0,0,0,0,0];
 function at(X){const g=clamp(X/QS,-3,qn-2.001),i=Math.max(0,Math.floor(g)),f=g-i,o=i*3,x0=qa[o],y0=qa[o+1],dx=qa[o+3]-x0,dy=qa[o+4]-y0;
  const j=Math.max(0,i-1)*3,q=Math.min(qn-1,i+2)*3,ax=qa[o+3]-qa[j],ay=qa[o+4]-qa[j+1],cx=qa[q]-x0,cy=qa[q+1]-y0,al=Math.hypot(ax,ay)||1,bl=Math.hypot(cx,cy)||1,h=clamp(f,0,1);
  const tx=mix(ax/al,cx/bl,h),ty=mix(ay/al,cy/bl,h),l=Math.hypot(tx,ty)||1;AT[0]=x0+dx*f;AT[1]=y0+dy*f;AT[2]=tx/l;AT[3]=ty/l;AT[4]=mix(qa[o+2],qa[o+5],clamp(f,0,1));return AT}
 const uu=new Float64Array(FW);
 function buildFree(){
  const F=lastF(),L=S.L;let u=0,pd=0,n=FW,dd=-1,hi=-1;bakeRope();
  for(let i=0;i<n;i++){const d=i/M,s=F-d;
   if(i){const v=u;u+=pitch(crimp(F-(pd+d)/2,(pd+d)/2))*(d-pd);pd=d;if(hi<0&&u>=S.r1)hi=i;if(dd<0&&u>=L){dd=pd-1/M+(L-v)/(u-v)/M;n=Math.min(FW,i+6)}}uu[i]=u;
   const o=look(crimp(s,d),s),b=base(s),of=offs(s-Math.floor(s)),w=1-sst(0,5,d);
   // direction of growing d is minus the knitting direction, so the along-row offset flips
   let X=-o[0]*Math.abs(b.a),Y=o[1]*b.a;let a=at(u+.35);const p0=a[2],p1=a[3];a=at(Math.max(0,u-.35));const kap=Math.hypot(p0-a[2],p1-a[3])/.7*sst(.3,1.5,d);Y/=1+kap*kap*1.3;X/=1+kap*kap*.5;
   const q=at(u),mx=q[3],my=-q[2],pinW=1-(S.held?Math.exp(-(((u-S.r1)/1.3)**2)):0)-(S.fed?Math.exp(-(((u-L)/1.3)**2)):0),wob=.16*Math.sin(u*.83+1)*sst(1,5,u)*Math.max(0,pinW)*(1-.85*Math.max(S.tens,S.pull,S.auto));
   let x=q[0]+q[2]*X+mx*(Y+wob),y=q[1]+q[3]*X+my*(Y+wob),z=of[2]*mix(1,.25,sst(0,1.6,d))*Math.abs(b.a)+(.8-.22*sst(3,7,d))*sst(.05,1.7,d)+.01*Math.min(u,20)*(S.held||S.fed?0:1)+q[4];
   if(w>0){const wp=warp(x,y),g=give(x,y);x+=(wp[0]+g[0])*w;y+=(wp[1]+g[1])*w;z+=(wp[2]+g[2])*w}
   freeA[i*4]=x;freeA[i*4+1]=y;freeA[i*4+2]=z}
  if(dd<0)dd=Math.min(KMAX,(n-6)/M);S.dd=dd;
  for(let p=0;p<14;p++)for(let c=0;c<3;c++){let prev=freeA[c];for(let i=1;i<n-1;i++){const v=freeA[i*4+c],q=.5*sst(c<2?.12:.7,1.4,i/M);freeA[i*4+c]=v+((prev+freeA[i*4+4+c])/2-v)*q;prev=v}}
  // smoothing cuts corners: put the yarn back into the hand and onto the ball
  const fix=(i,x,y,z,r)=>{const j=i*4,ex=x-freeA[j],ey=y-freeA[j+1],ez=z-freeA[j+2],u0=uu[i];for(let q=1;q<n;q++){const w=Math.exp(-(((uu[q]-u0)/r)**2))*sst(0,.5,q/M);freeA[q*4]+=ex*w;freeA[q*4+1]+=ey*w;freeA[q*4+2]+=ez*w}};
  const meet=()=>{if(S.held&&hi>0)fix(hi,S.hx,S.hy,S.hz,1.6);if(S.fed)fix(Math.min(n-1,Math.round(dd*M)),S.fx,S.fy,S.fz,1.8)};meet();round(n);meet();
  let ar=0;freeA[3]=0;for(let i=1;i<n;i++){const j=i*4;ar+=Math.hypot(freeA[j]-freeA[j-4],freeA[j+1]-freeA[j-3],freeA[j+2]-freeA[j-2]);freeA[j+3]=ar}
  for(let i=n;i<Math.min(FW,n+4);i++)for(let c=0;c<4;c++)freeA[i*4+c]=freeA[(n-1)*4+c];
  const kF=Math.floor(F),lp=Len/SH.PITCH;U.uPhF.value=TAU*((kF*lp)%1+(F-kF)*lp);U.uEnd.value=F-dd;U.uTaper.value=S.fed?1-S.fb:1;
  const e=clamp(dd*M,1,n-2),i=Math.floor(e),f=e-i,j=i*4,b=Math.max(0,i-3)*4;U.uTipP.value.set(mix(freeA[j],freeA[j+4],f),mix(freeA[j+1],freeA[j+5],f),mix(freeA[j+2],freeA[j+6],f));U.uTipT.value.set(freeA[j+4]-freeA[b],freeA[j+5]-freeA[b+1],freeA[j+6]-freeA[b+2]).normalize();
  tFree.needsUpdate=true}
 // a yarn cannot bend tighter than its own thickness: open up hairpins, otherwise the tube pinches there
 function round(n){for(let p=0;p<14;p++){let hit=false;for(let i=2;i<n-4;i++){const W=Math.min(4,i),a=(i-W)*4,j=i*4,c=(i+W)*4,ax=freeA[j]-freeA[a],ay=freeA[j+1]-freeA[a+1],cx=freeA[c]-freeA[j],cy=freeA[c+1]-freeA[j+1],al=Math.hypot(ax,ay),cl=Math.hypot(cx,cy),dt=(ax*cx+ay*cy)/((al*cl)||1),need=clamp(Math.cos(Math.min(2.6,(al+cl)/2/.46)),-1,1);
   if(dt<need-.02||al+cl<.12){hit=true;const w=.35;for(let q=-W+1;q<W;q++){const m=(i+q)*4,t=(q+W)/(2*W);const v=w*(1-Math.abs(q)/W);freeA[m]+=(mix(freeA[a],freeA[c],t)-freeA[m])*v;freeA[m+1]+=(mix(freeA[a+1],freeA[c+1],t)-freeA[m+1])*v}}}if(!hit)break}}

 /* ---------- hands, ball, weight, shadows ---------- */
 function toFeed(v){const p=inn(v);S.ft=p;return p}
 function hold(v,o={}){
  if(!v){if(S.held){S.held=0;dirty=2}S.pull=0;return api}
  const p=inn(v);S.ht=p;S.handV=v;if(o.pull!=null)S.pull=clamp(o.pull,0,1);
  if(!S.held){if(!S.inited){sim(STEP)}let i=0,bd=1e9;for(let n=3;n<NN;n++){const d=Math.hypot(px[n]-p[0],py[n]-p[1]);if(d<bd){bd=d;i=n}}
   const near=bd<1.4,r=clamp(o.at!=null?o.at/k:near?arc(i):Math.min(S.L-1,Math.max(3,Math.hypot(p[0]-px[0],p[1]-py[0])*1.05)),.6,Math.max(.7,S.L-.4));lens(r,S.L);
   S.h0=[px[HN],py[HN],pz[HN]+.62];S.hx=px[HN];S.hy=py[HN];S.hz=S.h0[2];S.hb=o.snap?1:0;S.grab=clamp(bd*.12,.05,.18);S.hang=o.hang??clamp(S.L-r,2.4,4.5)}
  if(o.hang!=null)S.hang=o.hang/k;if(!S.held)dirty=2;S.held=1;return api}
 function feed(v,o={}){
  if(!v){if(S.fed){S.fed=0;S.hang=clamp(S.hang||3,1.2,4.5);dirty=2}return api}
  if(!S.fed){if(!S.inited)sim(STEP);const n=NN-1;S.f0=[px[n],py[n],pz[n]+.62];S.fx=px[n];S.fy=py[n];S.fz=S.f0[2];S.fb=o.snap?1:0}toFeed(v);S.feedV=v;if(!S.fed)dirty=2;S.fed=1;return api}
 // a round place the loose yarn goes round (a head); null: nothing in the way
 function avoid(v,r=1){const p=v&&inn(v);S.no=p?[p[0],p[1],r/k]:null;return api}
 function rest(){hold(null);feed(null);return api}
 const dents=[];
 function dent(x,y,strength=.35,radius=1.7,o={}){ // a push into the cloth; hold:true keeps it until release()
  const d={x,y,s:strength,r:radius,z:o.depth??.55,life:o.life??.4,t:0,a:o.hold?0:1,hold:!!o.hold,osc:o.osc??0,side:o.side??0,free:false,rel:0,v:0,cur:0,
   set(q){for(const n of['x','y'])if(q[n]!=null)d[n]=q[n];if(q.strength!=null)d.s=q.strength;if(q.radius!=null)d.r=q.radius;const m=d.x*7.1+d.y*3.3+d.r;if(m!==d.m){d.m=m;dirty=Math.max(dirty,1)}return d},release(){d.hold=false;d.rel=1;dirty=2}};
  if(dents.length>=12){const i=dents.findIndex(e=>!e.hold);if(i>=0)dents.splice(i,1)}dents.push(d);dirty=2;return d}
 function stepDents(dt){let live=false;
  for(let i=dents.length-1;i>=0;i--){const d=dents[i];d.t+=dt;let a;
   if(d.hold||d.rel){const want=d.rel?0:d.s,h=dt/2;for(let q=0;q<2;q++){d.v+=((want-d.cur)*420-d.v*24)*h;d.cur+=d.v*h}if(!d.rel&&Math.abs(d.v)<1e-3&&Math.abs(want-d.cur)<1e-4){d.cur=want;d.v=0}else live=true;a=d.cur;if(d.rel&&Math.abs(a)<.002&&Math.abs(d.v)<.02){dents.splice(i,1);continue}}
   else{live=true;const q=d.t/d.life;if(q>1.6){dents.splice(i,1);continue}a=d.osc?d.s*Math.sin(TAU*d.osc*d.t)*(1-sst(0,1,q)):d.s*(1-Math.exp(-d.t/.028))*Math.exp(-2.9*q)*Math.cos(3.6*q)*(1-sst(1.1,1.6,q))}
   d.a=a}
  const l=dents.length>SH.MAXD?[...dents].sort((a,b)=>Math.abs(b.a)-Math.abs(a.a)).slice(0,SH.MAXD):dents;
  l.forEach((d,i)=>{const r=d.r/k;U.uDp.value[i].set((d.x-net.position.x)/k,(d.y-net.position.y)/k,1/(r*r),0);U.uDv.value[i].set(d.side*d.a/k,-d.a/k,-d.a*d.z/k)});U.uDn.value=l.length;return live}
 function twitch(p=1){const b=base(lastF()),s=(S.held?Math.sign(S.hx-b.x):1)||1;dent(outX(b.x),outY(b.y),-.10*p,1.5*k,{osc:9,life:.36,depth:-.5,side:-.9*s});for(let i=4;i<NN;i++)ox[i]-=.035*p*s*Math.sin(Math.PI*Math.min(1,i/HN));S.energy=1;return api}
 function nudge(p=1){for(let i=6;i<NN;i++)ox[i]+=.05*p*(i-6)/(NN-6);S.energy=1;return api}
 // soft shadows: the first call after update() starts a new set
 let shN=0,shFresh=true,shSig='',shOld='';
 function shadow(x,y,w,h,strength=.6){if(shFresh){shN=0;shFresh=false;shSig=''}
  if(x==null||!(strength>0)||shN>=SH.MAXS)return api;let ax=x,ay=y,cx=x,cy=y,r;
  if(typeof x==='object'){const o=x;ax=o.a.x;ay=o.a.y;cx=o.b.x;cy=o.b.y;r=o.r;strength=o.strength??.6}else{r=Math.min(w,h)/2;if(w>h){ax-=w/2-r;cx+=w/2-r}else{ay-=h/2-r;cy+=h/2-r}}
  const X=q=>(q-net.position.x)/k,Y=q=>(q-net.position.y)/k;U.uSa.value[shN].set(X(ax),Y(ay),X(cx),Y(cy));U.uSb.value[shN].set(Math.max(.05,r/k),clamp(strength,0,1));shN++;shSig+=[ax,ay,cx,cy,r,strength].map(v=>v.toFixed(3)).join();return api}

 // real shadow of the robot: his head, body and limbs thrown along the light onto the face of the wool
 const m0=new THREE.Matrix4(),m1=new THREE.Matrix4(),va=new THREE.Vector3(),vb=new THREE.Vector3(),va2=new THREE.Vector3(),vb2=new THREE.Vector3(),LX=K.L[0]/K.L[2],LY=K.L[1]/K.L[2];
 function cast(bot,strength=.95){const o=bot?.occluders;if(!o)return shadow(null);bot.group.updateWorldMatrix(true,false);group.updateWorldMatrix(true,false);m0.copy(group.matrixWorld).invert().multiply(bot.group.matrixWorld);const s=m0.getMaxScaleOnAxis(),zf=.42*k;
  const put=(a,b,r,q)=>{const p=[a,b].map(v=>{const h=Math.max(0,v.z-zf);return{x:v.x-LX*h,y:v.y-LY*h,h}}),h=(p[0].h+p[1].h)/2/s;shadow({a:p[0],b:p[1],r:r*s*(1.2+.35*h),strength:strength*q/(1+.28*h)})};
  for(const[e,ax]of[[o.head,0],[o.body,1]]){m1.copy(e.inv).invert().premultiply(m0);const r=Math.min(e.half[0],e.half[1]),d=[0,0,0];d[ax]=Math.max(0,e.half[ax]-r);if(ax&&e.half[0]>e.half[1]){d[1]=0;d[0]=e.half[0]-r}
   put(va.set(e.at[0]-d[0],e.at[1]-d[1],e.at[2]).applyMatrix4(m1),vb.set(e.at[0]+d[0],e.at[1]+d[1],e.at[2]).applyMatrix4(m1),r,1)}
  for(let i=0;i<o.a.length;i++){const a=o.a[i],b=o.b[i];if(a.w>0)put(va2.set(a.x,a.y,a.z).applyMatrix4(m0),vb2.set(b.x,b.y,b.z).applyMatrix4(m0),a.w,.9)}return api}

 /* ---------- frame ---------- */
 function sync(){
  const F=lastF(),n=Math.floor(F),b=base(F),g=rope(1.2),pl=S.held?Math.max(S.pull*.8,S.auto*.7,S.tens*.7):S.fed?.35:0;
  U.uF.value=F;U.uTug.value.set(b.x,b.y,clamp((g[0]-b.x)*.14,-.25,.25)*pl,clamp((g[1]-b.y)*.14,-.25,.25)*pl);
  buildFree();U.uSn.value=shN;const bx=U.uSx.value.set(1e9,1e9,-1e9,-1e9);for(let i=0;i<shN;i++){const a=U.uSa.value[i],r=U.uSb.value[i].x*1.4;bx.set(Math.min(bx.x,a.x-r,a.z-r),Math.min(bx.y,a.y-r,a.w-r),Math.max(bx.z,a.x+r,a.z+r),Math.max(bx.w,a.y+r,a.w+r))}
  const gone=S.F>=N-.6;fabric.visible=gnd.visible=!gone;for(const m of fuzzA)m.visible=!gone;
  const yarn=O.yarn!==false&&!gone;for(const m of[freeM,shadowM,...fuzzB])m.visible=yarn;tipM.visible=yarn&&(!S.fed||S.fb<.9);
  const sk=(m,a,c)=>{m.material.uniforms.uK0.value=a;m.geometry.instanceCount=c};const nf=Math.max(0,N-n-(base0.rows?1:0));sk(fabric,n,nf);for(const m of fuzzA)sk(m,n,nf);
  const n0=Math.floor(F-S.dd);sk(freeM,n0,n-n0);if(F>n)freeM.geometry.instanceCount=n-n0;sk(shadowM,n0,n-n0+1);for(const m of fuzzB)sk(m,n0,n-n0);
  U.uTop.value.set(b.x,Y0-(b.r+1)*H+.60,b.dir<0?1:-1);if(!(S.F>0))U.uTop.value.set(X1+9,Y0-H+.60,-1);
  const tk=Math.floor(F-S.dd+.06);U.uTipC.value=tk<0||O.dye?1:pat[tk*4+1]}
 let acc=0,idle=0,moved=0,simHot=30;
 function update(dt=1/60){
  dt=clamp(dt,0,.1);now+=dt;let live=dirty>0;if(!base0)return false;if(dirty>0)dirty--;
  if(S.want!=null){const d=S.want-S.F;S.F=Math.abs(d)<.03?S.want:S.F+clamp(d*Math.min(1,dt*9),-N*1.4*dt,N*1.4*dt);if(S.F===S.want)S.want=null;live=true}
  if(zoom){zoom.t=Math.min(1,zoom.t+dt/.45);const e=inout(zoom.t);place(mix(zoom.k0,zoom.k1,e),mix(zoom.a0,zoom.a1,e));if(S.held)S.ht=inn(S.handV);if(S.fed)S.ft=inn(S.feedV);live=true;if(zoom.t>=1)finishZoom()}
  if(tasks.length){let hot=null,erase=false,first=null;for(let j=tasks.length-1;j>=0;j--){const t=tasks[j],q=(now-t.at)/t.du;if(q>=1){putCol(t.i,t.v);tasks.splice(j,1)}else if(q>=0){pat[t.i*4+1]=t.v;pat[t.i*4+2]=Math.max(1,q*255)}
    if(t.v&&q>=0&&(!hot||t.at>hot.at))hot=t;if(!first||t.at<first.at)first=t}hot=hot||(needle.active&&tasks.length?null:first);
   if(hot){const r=Math.floor(hot.i/RL),q=hot.i%RL;needle.x=X0+(r%2?q:C-1-q)+.5;needle.y=Y0-r*H;needle.letter=own[hot.i];needle.erasing=!hot.v}needle.active=tasks.length>0;if(!tasks.length)U.uPop.value=0;U.tPat.value.needsUpdate=true;live=true}
  else needle.active=false;
  {const q=1-Math.exp(-dt*38);nx+=(needle.x-nx)*q;ny+=(needle.y-ny)*q}
  if(stepDents(dt))live=true;
  if(shFresh?false:shSig!==shOld){shOld=shSig;live=true}shFresh=true;
  const sp=(S.F-S.pF)/Math.max(dt,1e-3)/N;S.speed+=(sp-S.speed)*Math.min(1,dt*10);S.auto=.75*sst(.015,.45,S.speed);if(S.F!==S.pF)live=true;S.pF=S.F;
  const hs=S.held?S.ht[0]*7.1+S.ht[1]*3.3+S.ht[2]+S.pull+S.hang*.37:0,fs=S.fed?S.ft[0]*5.7+S.ft[1]*2.1+S.ft[2]:0;if(hs+fs!==moved){moved=hs+fs;live=true}
  if(O.breeze&&!S.held&&!S.fed&&(idle+=dt)>4&&S.F<N-.6){idle=0;nudge()}
  if(live)simHot=20;if(S.energy>2e-6||(S.held&&S.hb<1)||(S.fed&&S.fb<1)||S.tens>.25)simHot=Math.max(simHot,2);
  if(simHot>0){simHot--;acc=Math.min(acc+dt,4*STEP+1e-6);while(acc>=STEP-1e-6){sim(STEP);acc-=STEP}sync();live=true}
  hot=live;return live}
 let hot=true;
 // text and pattern survive a new size; nothing is rebuilt when nothing changed
 function layout(o={}){
  const w=o.VW??(base0?.VW||37),h=o.VH??(base0?.VH||20),nb={VW:w,VH:h,cols:'cols'in o?o.cols:base0?.cols,rows:'rows'in o?o.rows:base0?.rows,head:o.head??base0?.head??.30},given=o.pattern??o.text,sig=JSON.stringify(nb),ps=JSON.stringify(given);
  if(sig===key&&(given==null||ps===patKey))return api;key=sig;if(given!=null)patKey=ps;base0=nb;VW=w;VH=h;head=nb.head;tasks.length=0;zoom=null;nextAt=0;
  const p=o.pattern??o.text;let po={};if(p!=null){if(typeof p==='object'&&!Array.isArray(p)){const{text:t,rows,...r}=p;text=rows||t||'';po=r}else text=p;topts=po}
  if(Array.isArray(text))topts.rowsOf=text;const st=compose(text,topts);set=st;grid(st.k);apply(cellsOf(st,topts),false,topts);
  if(S.held)S.ht=inn(S.handV);if(S.fed)S.ft=inn(S.feedV);S.pF=S.F;sim(STEP);for(let i=0;i<120;i++)sim(STEP);sync();dirty=3;return api}
 function f(v,o){if(v===undefined)return S.F/N;if(!Number.isFinite(v))return S.F/N;v=clamp(v,0,1)*N;if(o?.ease)S.want=v;else{S.want=null;S.F=v}return S.F/N}
 // point on the loose yarn; from the cloth, or from its end when d<0
 function yarnAt(d){const X=d<0?S.L+d/k:Math.min(S.L,d/k),q=at(X);return vec(q[0],q[1],q[4]+.62)}
 const api={group,H,avoid,layout,f,front,surface,face,letters,
  hold,feed,rest,yarnAt,tip:()=>{const p=U.uTipP.value;return vec(p.x,p.y,p.z)},tension:()=>S.tens,get length(){return S.L*k},
  dent,twitch,nudge,shadow,cast,setText,
  stitchPoint:()=>Object.assign(vec(nx,ny,.5),{active:needle.active,letter:needle.letter,erasing:needle.erasing}),
  update,awake:()=>hot||dirty>0||tasks.length>0||!!zoom||S.want!=null,settle(n=120){for(let i=0;i<n;i++)update(1/60);return api},
  // camera so that VW x VH exactly fill the picture at z 0, as on the first site
  view(cam,aspect){if(aspect)cam.aspect=aspect;cam.position.set(0,0,VH/2/Math.tan(cam.fov*Math.PI/360));cam.updateProjectionMatrix();return api},
  size:()=>({VW,VH,cols:C,rows:ROWS,N,loop:k,width:C*k,top:topY(),bottom:outY(Y0-(ROWS-1)*H-.8)}),
  info,stats(){let tr=0,dc=0;for(const m of net.children){if(!m.visible)continue;const g=m.geometry,c=g.isInstancedBufferGeometry?g.instanceCount:1;if(!c)continue;dc++;tr+=g.index.count/3*c}return{triangles:tr,drawCalls:dc,loops:N-Math.floor(lastF()),rope:S.dd,energy:S.energy,tension:S.tens,length:S.L*k}},
  dispose(){for(const g of geos)g.dispose();for(const m of mats)m.dispose();tFree.dispose();U.tPat.value?.dispose();group.removeFromParent()},
  _:{S,U,px,py,freeA,dents}};
 return api}
export {clean};
