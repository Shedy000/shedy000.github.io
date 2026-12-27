// A figure = knitted parts (instanced stitches on puffy boxes and tubes) + cords (embroidery, ropes) + pompom + bones.
import {K} from './knit-data.js';
import * as SH from './yarn-shaders.js';
// colours: 0 graphite, 1 lime, 2 off-white, 3 visor cord, then the parts of him: 4 body, 5 sleeves, 6 cuffs, 7 legs, 8 screen, 9 ears
export const C3={graphite:[.058,.058,.067],lime:[.60,.93,.115],white:[.90,.88,.80],cord:[.080,.080,.092],soft:[.096,.096,.110],screen:[.043,.043,.050]};
export const COL={graphite:0,lime:1,white:2,cord:3,body:4,sleeve:5,cuff:6,leg:7,screen:8,ear:9,needle:10,accent:11,soft:12};
export function palette(name='white'){const c=C3,l=name==='lime';return[c.graphite,c.lime,c.white,c.cord,l?c.lime:c.white,l?c.soft:c.white,l?c.white:c.soft,l?c.soft:c.white,c.screen,c.graphite,c.white,c.lime,c.soft]}
export const L0=[-.565,.60,.566];
const TAU=Math.PI*2,{H}=K;
export const clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const sp=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e),norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

/* ---------- surfaces ---------- */
// puffy box: superellipse section (a,b,n) times a superellipse profile (c,m); tube: open, radius a, height 2c;
// slab: a flat cushion, front and back stay straight and meet over the top and bottom edge
export function surface({a,b,c,n=3,m=3,tube=false,slab=false,ring=null}){
 const Q=1440,sx=[],sz=[],sl=[0];for(let i=0;i<=Q;i++){const th=-Math.PI+TAU*i/Q;sx.push(sp(Math.sin(th),2/n));sz.push(sp(Math.cos(th),2/n));if(i)sl.push(sl[i-1]+Math.hypot(a*(sx[i]-sx[i-1]),b*(sz[i]-sz[i-1])))}
 const per=sl[Q],W=400,py=[],ps=[],px=[],pl=[0];
 for(let i=0;i<=W;i++){if(tube){py.push(c*(2*i/W-1));ps.push(1);px.push(1)}
  else if(slab){const e=clamp(b/c,.1,.6),q=2*i/W-1,al=q*Math.PI/2,y=c*sp(Math.sin(al),1),o=Math.max(0,Math.abs(y/c)-(1-e))/e;py.push(y);ps.push(Math.max(.02,Math.sqrt(Math.max(0,1-o*o))));px.push(1-.030*Math.pow(Math.abs(y/c),9))}
  else{const al=-Math.PI/2+Math.PI*i/W,s=Math.pow(Math.max(0,Math.cos(al)),2/m);py.push(c*sp(Math.sin(al),2/m));ps.push(s);px.push(s)}
  if(i)pl.push(pl[i-1]+Math.hypot((slab?b:(a+b)/2)*(ps[i]-ps[i-1]),py[i]-py[i-1]))}
 const find=(T,x)=>{let lo=0,hi=T.length-1;while(hi-lo>1){const k=(lo+hi)>>1;T[k]<=x?lo=k:hi=k}return[lo,(x-T[lo])/Math.max(1e-9,T[hi]-T[lo])]};
 const len=pl[W],prof=v=>{const[i,f]=find(pl,clamp(v,0,1)*len);return[mix(py[i],py[i+1],f),mix(ps[i],ps[i+1],f),mix(px[i],px[i+1],f)]};
 const at=(u,v)=>{u-=Math.floor(u);const[i,f]=find(sl,u*per),[y,s,s2]=prof(v),k=ring?ring(v):1;return[a*k*s2*mix(sx[i],sx[i+1],f),y,b*k*s*mix(sz[i],sz[i+1],f)]};
 return{per,len,at,prof,a,b,c,n,m,slab,
  front(x,y){if(slab){let lo=0,hi=1;for(let i=0;i<18;i++){const q=(lo+hi)/2;prof(q)[0]<y?lo=q:hi=q}const[,s,s2]=prof(lo);return b*s*Math.pow(Math.max(0,1-Math.pow(Math.min(1,Math.abs(x/(a*s2))),n)),1/n)}
   const s=Math.pow(Math.max(0,1-Math.pow(Math.min(1,Math.abs(y/c)),m)),1/m)||1e-6;return b*s*Math.pow(Math.max(0,1-Math.pow(Math.min(1,Math.abs(x/(a*s))),n)),1/n)}};
}
/* ---------- meshes shared by all figures ---------- */
// cross-section of a strand: [place, height], a half-round of three or two faces
const X4=[[-1,-.10],[-.50,.80],[.50,.80],[1,-.10]],X3=[[-1,-.08],[0,.92],[1,-.08]];
function rail(ts,xs,out=[[],[]]){const[p,ix]=out,b=p.length/3,n=xs.length;for(const t of ts)for(const[v,z]of xs)p.push(t,v,z);for(let i=0;i<ts.length-1;i++)for(let j=0;j<n-1;j++){const a=b+i*n+j;ix.push(a,a+1,a+n,a+1,a+n+1,a+n)}return out}
function legs(qs,xs){const o=[[],[]],t0=.012,t1=.488;rail(qs.map(q=>t0+(t1-t0)*q),xs,o);rail(qs.map(q=>1-t0-(t1-t0)*q),xs,o);return o}
function hairG(sg){const p=[],ix=[];for(let i=0;i<=sg;i++)p.push(i/sg,-1,0,i/sg,1,0);for(let i=0;i<sg;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}return[p,ix]}

export function makeKit(THREE,tex,phone,pal='white'){
 const V3=THREE.Vector3,M4=THREE.Matrix4,light=new V3(...norm(L0)),pals={};
 const uPal=(n='robot')=>pals[n]||(pals[n]={value:palette(pal).map(c=>new V3(...c))});
 const inst=([p,ix])=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setIndex(ix);g.instanceCount=0;return g};
 const over={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation};
 const solid={alphaToCoverage:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,blendEquation:THREE.AddEquation};
 const ft=(d,w,h)=>{const t=new THREE.DataTexture(d,w,h,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;return t},v4=n=>Array.from({length:n},()=>new THREE.Vector4(0,0,0,0));
 // group + uniforms + camera and light brought into the group's space; the robot, ropes and the ball all stand on it
 function frame(nb=1,pn){
  const uB=[];for(let i=0;i<nb;i++)uB.push(new THREE.Vector4(1,0,0,0),new THREE.Vector4(0,1,0,0),new THREE.Vector4(0,0,1,0));
  const U={uL:{value:light.clone()},uEye:{value:new V3(0,0,9)},uCut:{value:1e5},uRowN:{value:0},uCutK:{value:new THREE.Vector4(1e9)},uFloor:{value:0},uSh:{value:1},uPal:uPal(pn),uB:{value:uB},
   tBake:{value:tex.bake},tFib:{value:tex.fib},tNap:{value:tex.nap},tHalo:{value:tex.halo},uVH:{value:900},uDark:{value:1}};
  const group=new THREE.Group(),inv=new M4(),vp=new THREE.Vector4(),e=new V3(),m3=new THREE.Matrix3();
  const F={group,U,uB,first:null,
   sync(r,sc,cam){inv.copy(group.matrixWorld).invert();cam.getWorldPosition(e);U.uEye.value.copy(e).applyMatrix4(inv);m3.setFromMatrix4(inv);U.uL.value.copy(light).applyMatrix3(m3).normalize();r.getCurrentViewport(vp);U.uVH.value=vp.w},
   add(g,vs,fs,extra={},o={},ro=0){const m=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:vs,fragmentShader:fs,uniforms:{...U,...extra},side:THREE.DoubleSide,...o}),x=new THREE.Mesh(g,m);x.frustumCulled=false;x.renderOrder=ro;x.onBeforeRender=F.sync;group.add(x);return x}};
  return F}
 /* cords: Hermite segments in a float texture, six texels each */
 const cordTex=n=>{const d=new Float32Array(6*n*4);return{d,t:ft(d,6,n),n:0,max:n}};
 const seg=(C,P0,P1,T0,T1,r0,r1,ph,dph,Nn,key,col,bone=-1,sunk=0,fl=0)=>{if(C.n>=C.max)return;C.d.set([...P0,r0,...P1,r1,...T0,ph,...T1,dph,...Nn,key,col,bone,sunk,fl],C.n*24);C.n++};
 // a cord through points; ns: outward normals (or one), caps: 1 start, 2 end; r may be a function of 0..1
 const path=(C,p,r,col,{bone=-1,key=-1,ns=[0,0,1],caps=3,ph=0,sunk=0,closed=false}={})=>{const n=p.length,Kk=closed?n:n-1;let a=ph;if(Kk<1)return;
  const pt=i=>closed?p[(i+n)%n]:i<0?p[0].map((x,k)=>2*x-p[1][k]):i>=n?p[n-1].map((x,k)=>2*x-p[n-2][k]):p[i],ta=i=>{const x=pt(i-1),y=pt(i+1);return[(y[0]-x[0])/2,(y[1]-x[1])/2,(y[2]-x[2])/2]};
  let kd=1;if(closed){let tot=0;for(let i=0;i<Kk;i++){const A=pt(i),B=pt(i+1);tot+=TAU*Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2])/(5.04*(typeof r==='function'?r(0):r))}kd=Math.max(1,Math.round(tot/Math.PI))*Math.PI/tot} // the plies meet at the seam
  for(let i=0;i<Kk;i++){const A=pt(i),B=pt(i+1),l=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]),rr=typeof r==='function'?r(i/Kk):r,rq=typeof r==='function'?r((i+1)/Kk):r,d=kd*TAU*l/(5.04*(rr+rq)/2);
   const T0=ta(i),T1=ta(i+1),nn=Array.isArray(ns[0])?ns[i%ns.length]:ns,ky=typeof key==='function'?key(i):key,cl=typeof col==='function'?col(i):col,c0=!closed&&i===0&&caps&1,c1=!closed&&i===Kk-1&&caps&2,q0=c0&&l>5*rr?1.5*rr/l:0,q1=c1&&l>5*rr?1-1.5*rr/l:1;
   if(q0||q1<1){ // a long piece with a free end: cut off a short tip, so that the end is round and not a spike
    const at=t=>{const t2=t*t,t3=t2*t;return[A.map((x,k)=>x*(2*t3-3*t2+1)+T0[k]*(t3-2*t2+t)+B[k]*(3*t2-2*t3)+T1[k]*(t3-t2)),A.map((x,k)=>x*(6*t2-6*t)+T0[k]*(3*t2-4*t+1)+B[k]*(6*t-6*t2)+T1[k]*(3*t2-2*t))]},cu=[0,...(q0?[q0]:[]),...(q1<1?[q1]:[]),1];
    for(let j=0;j<cu.length-1;j++){const u=cu[j],w=cu[j+1],[P,U]=at(u),[Q,V]=at(w),h=w-u;seg(C,P,Q,U.map(x=>x*h),V.map(x=>x*h),rr+(rq-rr)*u,rr+(rq-rr)*w,(a+d*u)%(TAU*40),d*h,nn,ky,cl,bone,sunk,(c0&&j===0?1:0)+(c1&&j===cu.length-2?2:0))}}
   else seg(C,A,B,T0,T1,rr,rq,a%(TAU*40),d,nn,ky,cl,bone,sunk,(c0?1:0)+(c1?2:0));a+=d}};
 // stitched cords want round ends, long yarn wants few triangles
 const CT=phone?[0,.10,.5,.90,1]:[0,.05,.16,.5,.84,.95,1],LT=phone?[0,.5,1]:[0,.33,.67,1];
 const cords=(F,nb,prox,n,ts=CT,xs=phone?X3:X4)=>{const C=cordTex(n),g=inst(rail(ts,xs)),mesh=F.add(g,SH.cordV(nb,prox),SH.cordF(nb,prox),{tC:{value:C.t}},solid);C.mesh=mesh;C.flush=()=>{C.t.needsUpdate=true;g.instanceCount=C.n;mesh.visible=C.n>0};return C};
 // a knitting needle: smooth, tapered, with a knob
 const stick=(F,{r=.0105,col=COL.needle,knob=COL.lime}={})=>{const p=[],n=[],c=[],ix=[],K=10,pr=[[-.03,0,1],[-.03,1.6,1],[-.012,2.3,1],[.004,2.3,1],[.018,1.5,1],[.018,1,0],[.86,1,0],[.96,.55,0],[1,.12,0]];
  pr.forEach(([t,w,k],j)=>{for(let i=0;i<=K;i++){const a=TAU*i/K,q=pr[Math.min(j+1,pr.length-1)],o=pr[Math.max(j-1,0)];p.push(Math.cos(a)*w,t,Math.sin(a)*w);n.push(Math.cos(a),clamp((o[1]-q[1])*.5,-1,1),Math.sin(a));c.push(k?knob:col)}});
  for(let j=0;j<pr.length-1;j++)for(let i=0;i<K;i++){const a=j*(K+1)+i;ix.push(a,a+1,a+K+1,a+1,a+K+2,a+K+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n),3));g.setAttribute('aC',new THREE.BufferAttribute(new Float32Array(c),1));g.setIndex(ix);
  const u={uA:{value:new V3()},uZ:{value:new V3(0,1,0)},uW:{value:r}},m=F.add(g,SH.stickV(),SH.stickF(),u);m.visible=false;return{mesh:m,set(a,b){u.uA.value.set(...a);u.uZ.value.set(...b);m.visible=true},hide(){m.visible=false}}};
 const kit={stick,THREE,phone,frame,cords,seg,path,inst,rail,X3,X4,LT,ft,solid,over,uPal,tex,pal,
  setPalette(n){pal=kit.pal=n;uPal().value.forEach((c,i)=>c.set(...palette(n)[i]))}};

 // lite: three-sided strands and no hairs whatever the build (the small robot, storeys of the tower)
 kit.figure=function figure({parts,nb=1,prox=false,gauge,cordsMax=8,yarnMax=0,ground=false,hull=null,lite=phone,coarse=false,pal:pn,halo=1}){
  const F=frame(nb,pn),{group,U,uB}=F;Object.assign(U,{uHI:{value:v4(3)},uBI:{value:v4(3)},uXI:{value:v4(3)},uHB:{value:v4(2)},uBB:{value:v4(2)},uXB:{value:v4(2)},uCA:{value:v4(8)},uCB:{value:v4(8)}});
  /* stitches */
  const list=[],core={p:[],n:[],k:[],b:[],ix:[]},bm=(pt,p)=>pt.bone?pt.bone(p):[0,0,0];
  let base=0;const byName={};
  for(const pt of parts){const M=pt.at,g=pt.g||gauge;pt.idx=pt.host?byName[pt.host].idx:base++;byName[pt.name]=pt;
   const tf=q=>{const v=new V3(...q).applyMatrix4(M);return[v.x,v.y,v.z]};
   const emit=(S,u0,u1,v0,v1,key,c,gk=1)=>{const u=(u0+u1)/2,v=(v0+v1)/2;
    const P=S(u,v),ax=S(u1,v),bx=S(u0,v),ay=S(u,v1),by=S(u,v0),Q=sub(ax,bx),Vv=sub(ay,by),wd=Math.hypot(...Q),ht=Math.hypot(...Vv),N=norm(cross(Q,Vv));
    const mid=(a,b)=>[(a[0]+b[0])/2-P[0],(a[1]+b[1])/2-P[1],(a[2]+b[2])/2-P[2]],kx=clamp(-8*dot(mid(ax,bx),N)/(wd*wd),-6/wd,2.4/wd),ky=clamp(-8*dot(mid(ay,by),N)/(ht*ht),-6/ht,1.6/ht);
    const gg=gk*g*clamp(Math.pow(wd/g,.5)*Math.pow(ht/(H*g),.30),.70,1.24),[a,b,w]=bm(pt,P);list.push({key,P,N,U:Q,V:Vv,g:gg,kx,ky,b:a+64*b,b0:a,b1:b,w,c,near:pt.near?pt.near(P):1,part:pt.name,bald:pt.bald||pt.slab&&Math.abs(N[1])>.22&&Math.abs(N[0])>.22?1:0})};
   const cp=(P,N,k,kk,c)=>{core.p.push(P[0]-N[0]*k,P[1]-N[1]*k,P[2]-N[2]*k);core.n.push(...N);core.k.push(...kk);const bb=bm(pt,P);core.b.push(bb[0]+64*bb[1],bb[2],c,g)};
   if(pt.patch){ // flat knitted panel sewn onto a host: straight rows, rounded outline
    const{hw,hh,n:e=3.2,f}=pt.patch,nc=Math.round(2*hw/g),nr=Math.round(2*hh/(H*g)),S=(u,v)=>tf(f((u-.5)*2*hw,(v-.5)*2*hh));pt.S=S;
    for(let r=0;r<nr;r++)for(let c=0;c<nc;c++){const u=(c+.5)/nc,v=(r+.5)/nr,x=2*u-1,y=2*v-1;if(Math.abs(x)**e+Math.abs(y)**e>.97)continue;const hr=pt.patch.row((v-.5)*2*hh);emit(S,c/nc,(c+1)/nc,r/nr,(r+1)/nr,pt.idx*1000+Math.floor(hr)*2+.9991+c*1e-5,pt.color?pt.color(c-(nc-1)/2,r,nr):COL.screen)}
    const NU=20,NV=16,o=core.p.length/3;for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){let x=2*i/NU-1,y=2*j/NV-1;const q=Math.max(Math.abs(x),Math.abs(y)),l=Math.pow(Math.abs(x)**e+Math.abs(y)**e,1/e)||1;x*=1.03*q/l;y*=1.03*q/l;const P=S(.5+x/2,.5+y/2),A=S(.5+x/2+.01,.5+y/2),B=S(.5+x/2,.5+y/2+.01),N=norm(cross(sub(A,P),sub(B,P)));cp(P,N,.10*g,[pt.idx*1000,pt.patch.row(y*hh),.999,1],COL.screen)}
    for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const a=o+j*(NU+1)+i;core.ix.push(a,a+1,a+NU+1,a+1,a+NU+2,a+NU+1)}continue}
   const sf=pt.sf=surface(pt),NR=pt.rows||Math.max(3,Math.round(sf.len/(H*g))),S=(u,v)=>tf(sf.at(u,v));pt.NR=NR;pt.S=S;pt.ns=[];
   const flat=pt.tube||pt.slab,M0=flat?0:Math.max(1,Math.round(sf.per/(4*g))),nT=flat?(pt.slab?4*Math.round(sf.per/(4*g)):Math.max(5,Math.round(sf.per/g))):0,Mq=M0>4&&M0%2===0?M0+1:M0,w0=1/(4*(Mq||1));
   for(let r=0;r<NR;r++){const v=(r+.5)/NR,put=(u0,u1,j,n)=>{const u=(u0+u1)/2;if(pt.skip&&pt.skip(sf.at(u,v)))return;emit(S,u0,u1,r/NR,(r+1)/NR,pt.idx*1000+r*2+(u-Math.floor(u)),pt.color?pt.color(j,r,NR,n,sf.at(u,v)):COL.body)};
    if(flat){pt.ns.push(nT);for(let i=0;i<nT;i++)put(i/nT,(i+1)/nT,i-(nT-1)/2,nT);continue}
    // worked in the round: columns run straight, stitches disappear one by one along four mitre lines
    const s=sf.prof(v)[1],m=clamp(Math.round(Mq*s),1,Mq),cut=Mq-m,lo=-(Mq-1)/2+Math.floor(cut/2),hi=lo+m-1,hs=m/2,W0=w0/Math.max(s,1e-3),c0=(lo+hi)/2,pos=x=>{const q=x-c0;return x*W0+(q<0?-1/8-(c0-hs)*W0:1/8-(c0+hs)*W0)*Math.pow(Math.abs(q)/hs,3)};
    pt.ns.push(4*m);for(let q=0;q<4;q++)for(let j=lo;j<=hi;j++){const a=pos(j-.5),b=pos(j+.5),k=cut?.22*(b-a):0;put(q/4+a-(j===lo?k:0),q/4+b+(j===hi?k:0),q===2?j:99,4*m)}}
   const nm=Math.max(...pt.ns),sl=pt.slab,NU=sl?nT:clamp(Math.round(nm/1.7),8,lite?18:26),NV=sl?NR:clamp(Math.round(NR/1.5),3,lite?9:16),o=core.p.length/3;
   for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){const u=i/NU,v=clamp(j/NV,.002,.998),e=.004,P=S(u,v),N=norm(cross(sub(S(u+e,v),S(u-e,v)),sub(S(u,v+e),S(u,v-e)))),mv=clamp((j-.5)/NV,.001,.999),mu=((i+.5)/NU)%1,rr=Math.min(NR-1,Math.floor(mv*NR)),nn=pt.ns[rr];
    cp(P,N,(pt.tube?.30:.26)*g,[pt.idx*1000,v*NR,u*.999,nm],pt.under??(pt.color?(pt.lining||pt.color)(Math.floor(mu*nn)-(nn-1)/2,rr,NR,nn,sf.at(mu,mv)):COL.body))} // a square takes the colour of its upper left corner
   for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const a=o+j*(NU+1)+i;core.ix.push(a,a+1,a+NU+1,a+1,a+NU+2,a+NU+1)}}
  list.sort((a,b)=>a.key-b.key);const N=list.length,rows=Math.ceil(N/SH.TW),td=new Float32Array(SH.TW*SH.TPS*rows*4);
  list.forEach((s,i)=>{td.set([...s.P,s.g,...s.U,s.kx,...s.V,s.ky,s.b,s.w,s.c,s.near],i*16)});
  U.tS={value:ft(td,SH.TW*SH.TPS,rows)};
  /* which stitches can be seen: the CPU lists them, one channel for each kind of mesh (stitches, halo cards, hairs) */
  const IH=Math.ceil(N/SH.IW),ids=new Float32Array(SH.IW*IH*4),tI=ft(ids,SH.IW,IH);U.tI={value:tI};
  const L=new Float32Array(N*8);list.forEach((s,i)=>L.set([...s.P,...s.N,s.w,s.bald],i*8));
  const full=lite?[0,.15,.38,.62,.85,1]:[0,.07,.20,.36,.5,.64,.80,.93,1],gs=inst(legs(full,X3)),far=inst(legs([0,.13,.36,.74,1],X3)),gl=inst(rail([.40,.45,.5,.55,.60],lite?X3:X4)),gf=inst([[-1,-.15,0,1,-.15,0,-1,1,0,1,1,0],[0,1,2,1,3,2]]),gh=inst(hairG(3));
  let hid=false,level=0,hairOn=!lite,shown=N; // level: 0 close, 1 small, 2 tiny
  const cull=()=>{const B=uB,E=U.uEye.value,n=Math.min(N,Math.ceil(api.cut)),lead=api.open?api.cut-U.uRowN.value*1.6:1e9,hs=level?1e9:lite?7:3;let a=0,f=0,h=0;
   for(let i=0;i<n;i++){const s=list[i],o=i*8,x=L[o],y=L[o+1],z=L[o+2],nx=L[o+3],ny=L[o+4],nz=L[o+5],w=L[o+6];
    const A=B[s.b0*3],A1=B[s.b0*3+1],A2=B[s.b0*3+2],q=w>.5?s.b1:s.b0,Q=B[q*3],Q1=B[q*3+1],Q2=B[q*3+2];
    const px=E.x-(Q.x*x+Q.y*y+Q.z*z+Q.w),py=E.y-(Q1.x*x+Q1.y*y+Q1.z*z+Q1.w),pz=E.z-(Q2.x*x+Q2.y*y+Q2.z*z+Q2.w);
    const mx=Q.x*nx+Q.y*ny+Q.z*nz,my=Q1.x*nx+Q1.y*ny+Q1.z*nz,mz=Q2.x*nx+Q2.y*ny+Q2.z*nz,d=(px*mx+py*my+pz*mz)/(Math.sqrt(px*px+py*py+pz*pz)*Math.sqrt(mx*mx+my*my+mz*mz)+1e-9);
    if(d>-.12||i>lead)ids[a++*4]=i;if(level<2&&d>-.42&&d<.62&&!L[o+7])ids[f++*4+1]=i;if(d>-.35&&i%hs===0)ids[h++*4+2]=i}
   tI.needsUpdate=true;shown=a;stitches.geometry.instanceCount=a;gf.instanceCount=f;gh.instanceCount=h};
  const stitches=F.add(gs,SH.stitchV(nb,prox),SH.stitchF(nb,prox),{uOff:{value:-1},uCh:{value:0}},solid);
  const loops=F.add(gl,SH.stitchV(nb,prox),SH.stitchF(nb,prox),{uOff:{value:0},uCh:{value:0}},solid);
  const cg=new THREE.BufferGeometry();for(const[k,a,s]of[['position',core.p,3],['aN',core.n,3],['aK',core.k,4],['aB',core.b,4]])cg.setAttribute(k,new THREE.BufferAttribute(new Float32Array(a),s));cg.setIndex(core.ix);
  const lining=F.add(cg,SH.coreV(nb,prox),SH.coreF(nb,prox),{},{},-.1);lining.onBeforeRender=(r,s,c)=>{F.sync(r,s,c);cull()}; // first to be drawn: it prepares the frame for the others
  const fins=F.add(gf,SH.finV(nb,prox),SH.finF(nb,prox),{uOff:{value:-1},uCh:{value:1},uAmt:{value:.5*halo}},over,2);
  const hairs=F.add(gh,SH.hairV(nb,prox),SH.hairF(nb,prox),{uOff:{value:-1},uCh:{value:2}},over,3);
  const dyn=cords(F,nb,prox,cordsMax),yarn=yarnMax?cords(F,nb,prox,yarnMax,LT):null;
  const api={frame:F,group,list,N,U,uB,parts:byName,seg,path,dyn,yarn,extra:0,pace:1.25,stitches,loops,lining,hairs,fins,p:1,cut:N,
   get shown(){return shown},
   // small on screen: fewer triangles, no hairs
   detail(l){if(l===level)return;level=l;stitches.geometry=l?far:gs;hairs.visible=l===0;fins.visible=l<2;fins.material.uniforms.uAmt.value=(l?.45:.5)*halo},
   fix(n,fn,ts=CT){const C=cordTex(n);fn(C);C.t.needsUpdate=true;const g=inst(rail(ts,lite?X3:X4));g.instanceCount=C.n;return F.add(g,SH.cordV(nb,prox),SH.cordF(nb,prox),{tC:{value:C.t}},solid)},
   // a fluffy pompom on a bone: nested shells
   pom({at,r,bone=0,col=COL.lime,key=0,layers=lite?7:11,freq=lite?9:11,fine=lite?2:3}){const s=new THREE.IcosahedronGeometry(1,fine),g=new THREE.InstancedBufferGeometry();g.setAttribute('position',s.getAttribute('position'));if(s.index)g.setIndex(s.index);g.instanceCount=layers;
    return F.add(g,SH.pomV(nb,prox),SH.pomF(nb,prox),{uPom:{value:new THREE.Vector4(...at,r)},uBone:{value:bone},uPC:{value:col},uKey:{value:key},uNL:{value:layers},uFreq:{value:freq}},{...solid,side:THREE.FrontSide})},
   flush(){dyn.flush();yarn?.flush()},
   setBone(i,m){const e=m.elements;uB[i*3].set(e[0],e[4],e[8],e[12]);uB[i*3+1].set(e[1],e[5],e[9],e[13]);uB[i*3+2].set(e[2],e[6],e[10],e[14])},
   // a foreign box that shades this figure: matrix of its middle in our space, half sizes, rounding
   other(m,h,r=.03){if(!m){U.uXB.value[1].set(0,0,0,0);return}const e=api._i.copy(m).invert().elements;for(let i=0;i<3;i++)U.uXI.value[i].set(e[i],e[4+i],e[8+i],e[12+i]);U.uXB.value[0].set(0,0,0,0);U.uXB.value[1].set(...h,r)},_i:new M4(),
   knit(p){p=clamp(p,0,1);api.p=p;const tot=N+api.extra,done=p>=1,cut=done?1e5:(1-Math.pow(1-p,api.pace))*(tot+6),k=Math.min(N,Math.ceil(cut));api.cut=cut;U.uCut.value=cut;
    const s=list[clamp(Math.floor(cut-2),0,N-1)],pt=byName[s.part],hk=s.key%1000,h=pt.host?byName[pt.host]:pt,r=Math.min(h.ns.length-1,Math.floor(hk/2)),rn=h.ns[r],open=!done&&cut<N,nl=Math.ceil(rn*1.04+(pt.host?10:0));
    U.uCutK.value.x=done||cut>=N?1e9:s.key;U.uRowN.value=open?nl:0;loops.material.uniforms.uOff.value=Math.max(0,k-nl);gl.instanceCount=open?k-loops.material.uniforms.uOff.value:0;loops.visible=open;
    if(p<=0){hid=hid||group.visible;group.visible=false}else if(hid){hid=false;group.visible=true}api.open=open;return p},
   // where stitch i is now, group space
   where(i,up=.5){const s=list[clamp(i,0,N-1)],P=s.P.map((x,j)=>x+s.V[j]*up),a=s.b0*3,b=s.b1*3,q=[],n=[];for(let j=0;j<3;j++){const A=uB[a+j],B=uB[b+j],w=s.w,f=(v,h)=>mix(A.x*v[0]+A.y*v[1]+A.z*v[2]+A.w*h,B.x*v[0]+B.y*v[1]+B.z*v[2]+B.w*h,w);q.push(f(P,1));n.push(f(s.N,0))}return{p:q,n:norm(n),c:s.c,g:s.g}}};
  if(ground){const card=()=>{const m={value:new M4()},x=F.add(new THREE.PlaneGeometry(2.2,2.2),SH.groundV(nb,prox),SH.groundF(nb,prox),{uPM:m},{...over,depthTest:true},-2);x.plane=m.value;return x};
   api.ground=card();api.ground.plane.makeRotationX(-Math.PI/2);api.wall=card();api.wall.visible=false}
  if(hull){const[x,y,z,a,b,c,r]=hull;for(const k of['uHI','uBI'])U[k].value.forEach((v,i)=>v.set(i===0?1:0,i===1?1:0,i===2?1:0,0));for(const k of['uHB','uBB']){U[k].value[0].set(x,y,z,0);U[k].value[1].set(a,b,c,r)}}
  api.knit(1);return api;
 };
 return kit;
}
export {norm,sub,cross,dot,TAU,H};
