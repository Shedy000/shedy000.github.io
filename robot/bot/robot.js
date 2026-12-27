// The robot: body plan, springs, bones, face, the yarn in his hands. All in group space: feet at y 0, facing +z, height 1.
import {COL,clamp,mix,sst,norm,sub,cross,dot,TAU,H} from './figure.js';
import {HX,HY,LL,SX,SY,LA,I,NP,REST,W,Z,MOODS,BASE,OVER,BUSY,CAD,CLIMB,stride,put} from './motion.js';
import {crimp} from './rope.js';
const NA=4,NL=5; // samples along an arm and a leg
const B={hips:0,chest:1,head:2,armL:3,handL:7,thumbL:8,armR:9,handR:13,thumbR:14,legL:15,footL:20,legR:21,footR:26,pom:27},NB=28;
const HC=[0,.622,0],HA=[.292,.214,.232],NECK=.405,TOP=[0,.834,-.012],POM=[0,.938,-.012],BC=.288,BH=[.166,.131,.137];
const {graphite:GR,lime:LI,white:WH,cord:CO,body:BO,sleeve:SL,cuff:CU,leg:LE,screen:SC,ear:EA,accent:AC}=COL;

export function makeRobot(kit){
 const{THREE,phone}=kit,M4=THREE.Matrix4,V3=THREE.Vector3,G=phone?.0465:.0435,at=(x,y,z,rx=0,ry=0,rz=0)=>new M4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)).setPosition(x,y,z);
 const limb=(first,n,y0,L)=>p=>{const t=clamp((y0-p[1])/L,0,1)*(n-1),a=Math.min(n-2,Math.floor(t));return[first+a,first+a+1,t-a]};
 const torso=p=>[B.hips,B.chest,sst(.18,.36,p[1])],one=i=>()=>[i,i,0],FW=.196,FH=.132,FY=-.010;
 const parts=[],visor=(x,y)=>Math.pow(Math.pow(Math.abs(x)/FW,3.2)+Math.pow(Math.abs(y-FY)/FH,3.2),1/3.2),panel=p=>p[2]>0&&Math.abs(p[0])<.079&&p[1]>-.052&&p[1]<.044;
 for(const[s,S]of[[1,'L'],[-1,'R']]){
  parts.push({name:'foot'+S,at:at(s*(HX+.004),.047,.020),a:.064,b:.086,c:.047,n:2.5,m:2.4,g:G*.86,bone:one(B['foot'+S]),color:()=>LI});
  parts.push({name:'leg'+S,at:at(s*HX,HY-LL/2,0),a:.046,b:.046,c:LL/2,n:2,tube:true,g:G*.82,rows:phone?7:8,bone:limb(B['leg'+S],NL,HY,LL),color:()=>LE});}
 const body={name:'body',at:at(0,BC,0),a:BH[0],b:BH[2],c:BH[1],n:2.8,m:2.7,g:G,bone:torso,color:(c,r,NR,n,p)=>panel(p)?SC:BO};parts.push(body);
 for(const[s,S]of[[1,'L'],[-1,'R']]){
  parts.push({name:'sew'+S,at:at(s*(SX-.004),SY-.002,0,0,0,-s*1.05),a:.049,b:.049,c:.036,n:2,m:2,g:G*.82,bone:one(B.chest),color:()=>SL}); // the shoulder, sewn on
  parts.push({name:'arm'+S,at:at(s*SX,SY-LA/2,0,0,0,Math.PI),a:.037,b:.037,c:LA/2,n:2,tube:true,g:G*.80,rows:phone?6:8,bone:limb(B['arm'+S],NA,SY,LA),color:()=>SL});
  parts.push({name:'hand'+S,at:at(s*SX,SY-LA-.047,0,0,0,Math.PI),a:.049,b:.042,c:.060,n:2.3,m:2.2,g:G*.84,bone:one(B['hand'+S]),color:()=>LI});
  parts.push({name:'thumb'+S,at:at(s*(SX-.044),SY-LA-.030,.010,0,0,Math.PI-s*.75),a:.021,b:.021,c:.034,n:2,m:2,g:G*.74,bone:one(B['thumb'+S]),color:()=>LI});}
 const hd={name:'head',at:at(...HC),a:HA[0],b:HA[2],c:HA[1],n:3.1,m:2.9,g:G,bone:one(B.head),skip:p=>p[2]>0&&visor(p[0],p[1])<(phone?1.075:1.060),color:()=>BO,lining:(c,r,NR,n,p)=>p[2]>0&&visor(p[0],p[1])<.93?SC:BO,near:p=>p[2]>0?mix(.42,1,sst(1.0,1.19,visor(p[0],p[1]-HC[1]))):1};parts.push(hd);
 // the head surface in front, needed by the face before the figure is built
 const front=(x,y)=>{const{a,b,c,n,m}=hd,s=Math.pow(Math.max(0,1-Math.pow(Math.min(1,Math.abs(y/c)),m)),1/m)||1e-6;return b*s*Math.pow(Math.max(0,1-Math.pow(Math.min(1,Math.abs(x/(a*s))),n)),1/n)};
 // the face: a graphite screen knitted flat and sewn on
 const pf=(x,y)=>{const q=visor(x,y+FY),h=G*(.34+.26*(1-Math.pow(Math.min(1,q),4)));return[HC[0]+x,HC[1]+FY+y,HC[2]+front(x,FY+y)+h]};
 parts.push({name:'face',host:'head',at:new M4(),g:G*.90,bone:one(B.head),near:p=>mix(.40,1,sst(1.0,.84,visor(p[0],p[1]-HC[1]))),patch:{hw:FW,hh:FH,f:pf,row:y=>{const pr=hd.sf,y0=FY+y;let lo=0,hi=1;for(let i=0;i<24;i++){const m=(lo+hi)/2;pr.prof(m)[0]<y0?lo=m:hi=m}return lo*hd.NR}}});
 for(const[s,S]of[[1,'L'],[-1,'R']])parts.push({name:'ear'+S,at:at(s*(HA[0]+.010),HC[1]-.008,0,0,0,-s*Math.PI/2),a:.068,b:.068,c:.033,n:2,m:2.4,g:G*.84,bone:one(B.head),color:(c,r,NR)=>r>=NR-2?LI:EA});
 parts.push({name:'cap',at:at(TOP[0],TOP[1],TOP[2]),a:.047,b:.047,c:.022,n:2,m:2.4,g:G*.82,bone:one(B.head),color:()=>EA});

 const fig=kit.figure({parts,nb:NB,prox:true,gauge:G,cordsMax:64,yarnMax:phone?120:200,ground:true}),{U,N,group}=fig;
 const faceP=(x,y,h=0)=>{if(phone&&h>0)h+=.004;const e=.004,P=pf(x,y),A=pf(x+e,y),C=pf(x,y+e),n=norm(cross(sub(A,P),sub(C,P)));return[[P[0]+n[0]*h,P[1]+n[1]*h,P[2]+n[2]*h],n]};
 const keyAtY=(part,y)=>{let k=0;fig.list.forEach((s,i)=>{if(s.part===part&&s.P[1]<=y+.004)k=i});return k+2};
 fig.extra=66;fig.pace=2.15;const chestKey=keyAtY('body',.350);
 // sewn on: the cord round the screen, rolled cuffs of mittens and boots
 fig.fix(130,C=>{
  const pts=[],ns=[],nz=phone?26:34,cr=.0118,up=phone?.0245:.0195;for(let i=0;i<nz;i++){const a=TAU*i/nz,sc=1.035,x=FW*sc*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.625,y=FH*sc*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.625,z=front(x,FY+y),e=.003,n=norm(cross([e,0,front(x+e,FY+y)-z],[0,e,front(x,FY+y+e)-z]));pts.push([x+n[0]*up,HC[1]+FY+y+n[1]*up,HC[2]+z+n[2]*up]);ns.push(n)}
  fig.path(C,pts,cr,CO,{bone:B.head,ns,closed:true,sunk:.3,key:i=>keyAtY('head',pts[i][1])});
  const ring=(cx,cy,cz,r,q,col,bone,part,n)=>{const p=[],nn=[];for(let i=0;i<n;i++){const a=TAU*i/n,d=[Math.sin(a),0,Math.cos(a)];nn.push(d);p.push([cx+d[0]*r,cy,cz+d[2]*r])}fig.path(C,p,q,col,{bone,ns:nn,closed:true,sunk:.3,key:keyAtY(part,cy)})};
  for(const[s,S]of[[1,'L'],[-1,'R']]){ring(s*SX,SY-LA-.002,0,.0395,.0165,CU,B['hand'+S],'arm'+S,phone?8:11);ring(s*(HX+.001),.097,-.001,.0535,.0165,CU,B['foot'+S],'foot'+S,phone?9:12)}
 });
 fig.pom({at:POM,r:.0605,bone:B.pom,col:AC,key:N+8});
 const eyeKey=keyAtY('face',HC[1]+.09),needles=[0,1].map(()=>kit.stick(fig.frame,{r:phone?.0112:.0105}));

 /* ---------- pose ---------- */
 const X=Float64Array.from(REST),Xv=new Float64Array(NP),T=new Float64Array(NP),from=new Float64Array(NP);
 let mood='neutral';
 const st={base:'idle',t:0,o:{},over:null,ot:0,oo:{},os:0,blend:1,clock:0,next:null};
 const v=new V3(),v2=new V3(),mI=new M4();
 const local=w=>{group.updateWorldMatrix(true,false);return v.copy(w).applyMatrix4(mI.copy(group.matrixWorld).invert())};
 const vec=w=>w?.isVector3?w:Array.isArray(w)?v2.set(...w):w;
 const toG=w=>{const q=local(vec(w));return[q.x,q.y,q.z]},toC=w=>{const q=local(vec(w)).applyMatrix4(chestInv);return[q.x,q.y,q.z]};
 const ctx={ph:.14,mv:0,clock:0,dur:.34,beat:0,up:0,chest:n=>st.o[n]?toC(st.o[n]):null,over:n=>st.oo[n]?toC(st.oo[n]):null};
 const busy=S=>(BUSY[st.base]?.(st.o,ctx.side||'')||'').includes(S),free=s=>!busy(s>0?'L':'R');
 function targets(){T.set(REST);const o=st.o;(BASE[st.base]||BASE.idle)(T,st.t,o,ctx);
  const m=MOODS[mood]||{};for(const k in m)T[I[k]]=(k==='open'?T[I.open]*m[k]:k==='smile'?mix(T[I.smile],m[k],.8):T[I[k]]+m[k]);
  T[I.yaw]+=o.yaw??yaw0();
  if(st.blend<1){const k=sst(0,1,st.blend);for(let i=0;i<NP;i++)T[i]=mix(from[i],T[i],k)}
  if(st.over)OVER[st.over][1](T,st.ot,st.oo,st.os,ctx)}
 // where the yarn he pulls is fixed, group space
 const anchor=(n='from')=>{const w=st.o[n]||st.o.from||st.o.rope;if(w)return toG(w);const a=st.o.yaw??.95;return[Math.sin(a)*2.6,.30,Math.cos(a)*2.6]};
 const yaw0=()=>{const b=st.base,o=st.o;if(b==='pull'){if(!o.from)return .95;const a=anchor();return Math.atan2(a[0],a[2])}
  if(b==='grab'&&o.seat==null){const a=anchor();return clamp(Math.atan2(a[0],Math.max(.15,a[2])),-1.1,1.1)*.30}
  if(b==='climb')return 1.25;if(b==='drag')return .9;if(b==='ballrun')return (o.speed??1)<0?-.75:.75;return 0};

 /* ---------- bones ---------- */
 const rot=(x,y,z,o='YXZ')=>new M4().makeRotationFromEuler(new THREE.Euler(x,y,z,o)),tr=(x,y,z)=>new M4().makeTranslation(x,y,z),mul=(...m)=>m.reduce((a,b)=>a.multiply(b),new M4()),scl=(x,y,z)=>new M4().makeScale(x,y,z);
 const app=(m,p)=>{v2.set(...p).applyMatrix4(m);return[v2.x,v2.y,v2.z]},dir=(m,p)=>{v2.set(...p).transformDirection(m);return[v2.x,v2.y,v2.z]};
 const M={};let headInv=new M4(),chestInv=new M4();
 const bez=(p0,p1,p2,p3,t)=>{const a=1-t;return p0.map((_,i)=>a*a*a*p0[i]+3*a*a*t*p1[i]+3*a*t*t*p2[i]+t*t*t*p3[i])},bzt=(p0,p1,p2,p3,t)=>{const a=1-t;return norm(p0.map((_,i)=>3*a*a*(p1[i]-p0[i])+6*a*t*(p2[i]-p1[i])+3*t*t*(p3[i]-p2[i])))};
 // soft tube from a to b; an arm keeps its length by bowing, a leg (bow 0) crumples like a sock. Returns the frame at its end
 function tube(first,n,bx,by,L,a,da,b,db,zref,bow=1){const D=Math.hypot(...sub(b,a));let k;if(!bow)k=D*.40;else if(D<L)k=L*mix(.36,.85,clamp((L-D)/(L*.55),0,1));else k=D*.33;
  const p1=a.map((x,i)=>x+da[i]*k),p2=b.map((x,i)=>x-db[i]*k),Q=16,cum=[0];let q=a;for(let i=1;i<=Q;i++){const c=bez(a,p1,p2,b,i/Q);cum.push(cum[i-1]+Math.hypot(...sub(c,q)));q=c}
  const len=cum[Q],s=len/L,w=bow?mix(1,1/Math.sqrt(clamp(s,.6,1.7)),.7):clamp(1/Math.sqrt(s),.96,1.13);let z=zref,F=null,j=1;
  for(let i=0;i<n;i++){const want=len*i/(n-1);while(j<Q&&cum[j]<want)j++;const t=i===0?0:i===n-1?1:(j-1+(want-cum[j-1])/Math.max(1e-6,cum[j]-cum[j-1]))/Q; // even spacing of the rows
   const P=bez(a,p1,p2,b,t),Y=bzt(a,p1,p2,b,t).map(x=>-x),d=dot(z,Y);z=norm(z.map((x,k)=>x-Y[k]*d));const Xx=cross(Y,z);
   F=new M4().set(Xx[0]*w,Y[0]*s,z[0]*w,P[0],Xx[1]*w,Y[1]*s,z[1]*w,P[1],Xx[2]*w,Y[2]*s,z[2]*w,P[2],0,0,0,1);fig.setBone(first+i,mul(F,tr(-bx,-(by-L*i/(n-1)),0)));if(i===n-1)F=new M4().set(Xx[0],Y[0],z[0],P[0],Xx[1],Y[1],z[1],P[1],Xx[2],Y[2],z[2],P[2],0,0,0,1)}
  return F}
 const held={};
 function bones(){const x=X,q=x[I.sq],sy=1+q,sx=1/Math.sqrt(Math.max(.4,sy));
  const root=mul(tr(x[0],x[1],x[2]),rot(x[I.pitch],x[I.yaw],x[I.roll]));
  M.root=root;M.hips=mul(root,tr(x[I.hip],x[I.hip+1],x[I.hip+2]),tr(0,.16,0),rot(x[I.lean]*.35,x[I.twist]*.35,x[I.lroll]*.4),scl(sx,sy,sx),tr(0,-.16,0));
  M.chest=mul(M.hips,tr(0,.25,0),rot(x[I.lean]*.65,x[I.twist]*.65,x[I.lroll]*.6),tr(0,-.25,0));
  const hs=1+q*.55-(x[I.hl])*1.5,hx=1/Math.sqrt(hs);
  M.head=mul(M.chest,tr(0,NECK+x[I.hl],0),scl(1/sx,1/sy,1/sx),rot(x[I.hp]+LK.hp,x[I.hy]+LK.hy,x[I.hr]),scl(hx,hs,hx),tr(0,-NECK,0));
  fig.setBone(B.hips,M.hips);fig.setBone(B.chest,M.chest);fig.setBone(B.head,M.head);
  const fwd=dir(root,[0,0,1]);
  for(const[S,s,P,D,A,h,th,gi]of[['L',1,I.LP,I.LD,B.armL,B.handL,B.thumbL,I.GL],['R',-1,I.RP,I.RD,B.armR,B.handR,B.thumbR,I.GR]]){
   const s0=[s*SX*.98,SY-.004,0];let hp=[x[P],x[P+1],x[P+2]];{const d=sub(hp,s0),D2=Math.hypot(...d),mx=LA*1.46;if(D2>mx)hp=s0.map((c,i)=>c+d[i]*mx/D2)}
   const a=app(M.chest,s0),b=app(M.chest,hp),d=dir(M.chest,norm([x[D],x[D+1],x[D+2]])),to=norm(sub(b,a)),o=dir(M.chest,norm([s*.85,-.35,.12])),da=norm(o.map((c,i)=>c+to[i]*.9));
   const F=tube(A,NA,s*SX,SY,LA,a,da,b,d,dir(M.chest,[0,0,1])),g=clamp(x[gi],-.4,1.1),back=tr(-s*SX,-(SY-LA),0);M['hand'+S]=F;
   fig.setBone(h,mul(F,scl(1+.05*g,1-.10*Math.max(0,g),1+.07*g),back)); // a closed mitten is shorter and rounder
   fig.setBone(th,mul(F,tr(-s*.044,-.020,.010),rot(-.75*Math.max(0,g),-s*.9*Math.max(0,g),-s*.55*Math.min(0,g)-s*.35*Math.max(0,g)),tr(s*.044,.020,-.010),back));M['arm'+S]=[a,b]}
  for(const[S,s,i,A,h]of[['L',1,I.FL,B.legL,B.footL],['R',-1,I.FR,B.legR,B.footR]]){
   // feet stay on the ground while the body tips: they follow yaw only
   const rf=mul(tr(x[0],x[1],x[2]),rot(0,x[I.yaw],x[I.roll]*.15)),F=mul(rf,tr(x[i],x[i+1],x[i+2]),rot(0,x[i+4],0),tr(0,0,x[i+3]>0?.06:-.045),rot(x[i+3],0,0),tr(0,0,x[i+3]>0?-.06:.045));
   fig.setBone(h,mul(F,tr(-s*HX,0,0)));const si=clamp(x[I.sit],0,1),a=app(M.hips,[s*HX,mix(HY,HY-.004,si),mix(0,.075,si)]),b=app(F,[0,.080,-.004]);
   tube(A,NL,s*HX,HY,LL,a,norm(dir(M.hips,[s*.05,mix(-1,.12,si),mix(.10,1,si)])),b,dir(F,norm([0,-1,mix(.10,-.06,si)])),fwd,0);M['foot'+S]=F}
  headInv.copy(M.head).invert();chestInv.copy(M.chest).invert();
  const pr=(U3,m)=>{const e=m.elements;U3[0].set(e[0],e[4],e[8],e[12]);U3[1].set(e[1],e[5],e[9],e[13]);U3[2].set(e[2],e[6],e[10],e[14])};pr(U.uHI.value,headInv);pr(U.uBI.value,chestInv);
  U.uHB.value[0].set(...HC,0);U.uHB.value[1].set(HA[0],HA[1],HA[2],.135);U.uBB.value[0].set(0,BC,0,0);U.uBB.value[1].set(...BH,.09);
  const cap=(i,a,b,r)=>{U.uCA.value[i].set(...a,r);U.uCB.value[i].set(...b,r)},hp=(S,y)=>app(M['hand'+S],[0,y,0]);
  cap(0,M.armL[0],M.armL[1],.032);cap(1,M.armR[0],M.armR[1],.032);cap(2,hp('L',-.03),hp('L',-.07),.043);cap(3,hp('R',-.03),hp('R',-.07),.043);
  cap(4,app(M.footL,[0,.05,-.02]),app(M.footL,[0,.045,.055]),.047);cap(5,app(M.footR,[0,.05,-.02]),app(M.footR,[0,.045,.055]),.047);
 }

 /* ---------- head and eyes follow a target; antenna swings behind ---------- */
 let target=null;const LK={hp:0,hy:0,ex:0,ey:0,vp:0,vy:0,ix:0,iy:0,it:0,n:0};
 const hash=n=>{const s=Math.sin(n*127.1+3.7)*43758.5453;return s-Math.floor(s)};
 // states that need his eyes on the work: a point in group space and how strongly
 function gaze(){const b=st.base,o=st.o;if(b==='knit')return ctx.up>.5?null:[app(M.chest,[0,.26,.34]),1];if(b==='grab'&&st.t<1.25&&(o.from||o.rope))return[anchor(),.68];if(b==='stitch')return[o.at?toG(o.at):app(M.root,[0,-.15,.30]),1];if(b==='climb')return null;return null}
 function looking(dt){let yaw,pit,amt=clamp(X[I.look],0,1);const own=!target&&fig.open&&tailOn&&fig.p<1,g=gaze(); // unfinished, he watches the yarn
  if(g||target||own){const q=g?{x:g[0][0],y:g[0][1],z:g[0][2]}:own?{x:tx[13][0]*.62,y:tx[13][1]+.10,z:tx[13][2]+.42}:local(target),e=v2.set(q.x,q.y,q.z).applyMatrix4(chestInv),dx=e.x,dy=e.y-HC[1],dz=e.z;yaw=Math.atan2(dx,Math.max(.12,dz));pit=-Math.atan2(dy,Math.hypot(dx,Math.max(.12,dz)));if(g)amt=g[1]}
  else{LK.it-=dt;if(LK.it<0){LK.n++;LK.it=1.1+2.6*hash(LK.n);const k=hash(LK.n+.5)<.45?0:1;LK.ix=k*(hash(LK.n+.2)-.5)*1.1;LK.iy=k*(hash(LK.n+.7)-.55)*.45}yaw=LK.ix;pit=LK.iy}
  yaw=clamp(yaw*amt,-1.1,1.1);pit=clamp(pit*amt,-.6,.70);const ty=clamp(yaw*.62*api.turn,-.62,.62),tp=clamp(pit*.6*api.turn,-.30,.17),w=9.5,z=.62;
  LK.vy+=(w*w*(ty-LK.hy)-2*z*w*LK.vy)*dt;LK.hy+=LK.vy*dt;LK.vp+=(w*w*(tp-LK.hp)-2*z*w*LK.vp)*dt;LK.hp+=LK.vp*dt;
  const k=1-Math.exp(-dt*24);LK.ex+=(clamp((yaw-LK.hy)*1.6,-1,1)-LK.ex)*k;LK.ey+=(clamp(-(pit-LK.hp)*2.1,-1,1)-LK.ey)*k}
 const tip=new V3(),tv=new V3(),rest=new V3();let tipOn=false;
 function antenna(dt){group.updateWorldMatrix(true,false);const s=group.matrixWorld.getMaxScaleOnAxis();rest.set(...POM).applyMatrix4(M.head).applyMatrix4(group.matrixWorld);
  if(!tipOn||tip.distanceTo(rest)>s*.6){tip.copy(rest);tv.set(0,0,0);tipOn=true}
  const w=21,z=.16;v.copy(rest).sub(tip).multiplyScalar(w*w*dt);tv.add(v).multiplyScalar(Math.exp(-2*z*w*dt));tip.addScaledVector(tv,dt);
  v.copy(tip).sub(rest);const l=v.length(),mx=s*.085;if(l>mx){tip.copy(rest).addScaledVector(v,mx/l);tv.multiplyScalar(.9)}
  // the pompom never sinks into the head
  v.setFromMatrixColumn(M.head,1).transformDirection(group.matrixWorld);const dn=v2.copy(tip).sub(rest).dot(v);if(dn<-s*.012){tip.addScaledVector(v,(-s*.012-dn)*.9);const vd=tv.dot(v);if(vd<0)tv.addScaledVector(v,-vd)}}

 /* ---------- cords rebuilt every frame: eyes, mouth, antenna ---------- */
 let blink=1.6,bt=-1,dbl=0;const eyelid=dt=>{blink-=dt;if(blink<0){bt=0;dbl=hash(st.clock)<.2?1:0;blink=2.4+3.4*hash(st.clock+.3)}if(bt>=0){bt+=dt;if(bt>.20){bt=dbl?0:-1;dbl=0}}return bt<0?1:1-Math.sin(Math.PI*clamp(bt/.20,0,1))**.7};
 let lid=1,small=0;const FE=.079,EW=.0385,EH=.054,NSt=5,SR=.0098;
 function face(){const C=fig.dyn,x=X,hap=clamp(x[I.happy],0,1.1),wd=x[I.wide],op=clamp(x[I.open],0,1.2)*lid*(1+.22*wd),sq=x[I.squint],ex=LK.ex*.043,ey=LK.ey*.026,big=1+.26*small,sr=SR*big;
  if(fig.cut<eyeKey-2)return;
  for(const s of[-1,1]){const cx=s*FE*(1+.04*wd+.10*small)+ex,cy=.014+ey+.006*small,ew=EW*big*(1+.10*wd)*(1+.10*(1-Math.min(1,op))),eh=EH*(1+.20*small);
   for(let i=0;i<NSt;i++){const u=(i-(NSt-1)/2)/((NSt-1)/2),X0=cx+u*(ew-sr*.75),sh=Math.pow(1-Math.pow(Math.abs(u)*.90,2.4),1/2.4);
    let top=eh*sh*op,bot=-eh*sh*op;top-=eh*x[I.tilt]*.42*(.5-s*u*.5)*op;top-=eh*sq*.35*op;bot+=eh*sq*.55*op;
    const arc=(.032*(1-u*u)-.012)*(1+.2*small),hh=.0165*big;top=mix(top,arc+hh,clamp(hap,0,1));bot=mix(bot,arc-hh,clamp(hap,0,1));if(top-bot<.020){const m=(top+bot)/2-.004*(1-u*u)*(1-hap);top=m+.010;bot=m-.010}
    // one satin stitch: dives in, lies over the screen, dives out
    const[a]=faceP(X0,cy+bot,.013),[,n]=faceP(X0,cy+(top+bot)/2),[c]=faceP(X0,cy+top,.013),lift=.010,m0=[0,1,2].map(j=>(c[j]-a[j])*.55+n[j]*lift*3),m1=[0,1,2].map(j=>(c[j]-a[j])*.55-n[j]*lift*3),r=sr*mix(1,.94,Math.abs(u));fig.seg(C,a,c,m0,m1,r,r,i*2.1+(s>0?1:0),TAU*Math.hypot(...sub(c,a))/(5.04*r),n,eyeKey+i*1.5+(s>0?6:0),AC,B.head,.30,3);
    // the glint: an off-white stitch over the top of the second strand
    if(i===1&&small<.8&&op>.45&&hap<.5){const g=(1-hap*2)*clamp((op-.45)*4,0,1),y0=mix(cy+top,cy+bot,.10),y1=mix(cy+top,cy+bot,.10+.30*g),[q0]=faceP(X0+.001,y0,.0175),[q1]=faceP(X0+.001,y1,.0235),d=sub(q1,q0);fig.seg(C,q0,q1,[0,1,2].map(j=>d[j]+n[j]*.012),[0,1,2].map(j=>d[j]-n[j]*.012),r*1.16*g,r*1.12*g,1,TAU*.026/(5.04*r),n,eyeKey+14,WH,B.head,.2,3)}}
   }
  // mouth: a back stitch
  const sm=x[I.smile],mo=clamp(x[I.mouth],0,1),mw=mix(.036,.020,mo)*(1+.25*small),my=-.055+ey*.5,mx=ex*.6,mr=.0092*(1+.45*small);
  if(mo<.35){const p=[],k=6;for(let i=0;i<=k;i++){const u=i/k*2-1;p.push(faceP(mx+u*mw,my-.022*sm*(1-u*u)+.009*sm,.0215)[0])}fig.path(C,p,mr,AC,{bone:B.head,ns:[0,0,1],key:eyeKey+16,sunk:.2})}
  else{const p=[],k=9;for(let i=0;i<k;i++){const a=TAU*i/k;p.push(faceP(mx+Math.cos(a)*mw*.85,my-.006+Math.sin(a)*(.006+.017*mo),.0215)[0])}fig.path(C,p,mr*.85,AC,{bone:B.head,closed:true,key:eyeKey+16,sunk:.2})}}
 // chest: a level meter of four satin stitches
 const cf=(x,y)=>{const[a,c,b]=BH,{n,m}=body,q=y-BC,s=Math.pow(1-Math.pow(Math.abs(q/c),m),1/m);return b*s*Math.pow(1-Math.pow(Math.abs(x/(a*s)),n),1/n)};
 function meter(){if(fig.cut<chestKey||small>=1)return;const h0=phone?.0165:.0125;for(let i=0;i<4;i++){const x=(i-1.5)*.0285,l=.012+.020*(.5+.5*Math.sin(st.clock*(2.1+i*.7)+i*1.9))+.010*clamp(Math.abs(Xv[I.sq])*1.2,0,1),y0=.258,a=[x,y0,cf(x,y0)+h0],b=[x,y0+l+.012,cf(x,y0+l+.012)+h0],d=sub(b,a);
   fig.seg(fig.dyn,a,b,[d[0]*.6,d[1]*.6,.018],[d[0]*.6,d[1]*.6,-.018],.0084,.0084,i*2.3,TAU*d[1]/(5.04*.0084),[0,.05,1],chestKey+i*2,AC,B.chest,.35,3)}}
 function stalk(){const w=v.copy(tip).applyMatrix4(mI.copy(group.matrixWorld).invert()),t=[w.x,w.y,w.z],a=app(M.head,[TOP[0],TOP[1]+.010,TOP[2]]),u=dir(M.head,[0,1,0]),p=[];
  const L=Math.hypot(...sub(t,a)),c=a.map((x,i)=>x+u[i]*L*.55);for(let i=0;i<=5;i++){const q=i/5,e=1-q;p.push(a.map((x,j)=>e*e*x+2*e*q*c[j]+q*q*t[j]))}
  fig.path(fig.dyn,p,.0135*(1+.35*small),EA,{ns:u,key:N+3,caps:0});const d=norm(sub(t,c)),qz=new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),new V3(...d));fig.setBone(B.pom,mul(tr(...t),new M4().makeRotationFromQuaternion(qz),scl(1+.2*small,1+.2*small,1+.2*small),tr(-POM[0],-POM[1],-POM[2])))}

 /* ---------- yarn in his hands ---------- */
 const RY=()=>api.yarn,FL=()=>U.uFloor.value+RY()*.9;let feed=0;
 const grip=S=>app(M['hand'+S],[(S==='L'?-1:1)*.012,-.060,.014]),out=S=>dir(M['hand'+S],[0,-1,0]);
 const lay=(p,o={})=>fig.path(fig.yarn,p,o.r||RY(),st.o.color??LI,{ns:[0,1,0],...o});
 // from a far point to the hand with a little sag, and a short crimped end beyond it
 const span=(a,b,n,sag,wob=0)=>{const p=[];for(let i=0;i<=n;i++){const q=i/n,e=a.map((x,j)=>mix(x,b[j],q));e[1]-=sag*4*q*(1-q)*(1+wob*Math.sin(st.t*7));p.push(e)}return p};
 function handYarn(S,a,tail=.20){const h=grip(S),o=out(S),p=a?span(a,h,12,.05*Math.hypot(...sub(a,h))):[h.map((x,j)=>x-o[j]*.05)];const e=[h.map((x,j)=>x+o[j]*.035)];const side=dir(M.root,[S==='L'?.6:-.6,0,.5]);
  for(let i=1;i<=8;i++){const q=i/8,l=tail*q;e.push([h[0]+o[0]*(.035+l*.2)+side[0]*l*.8*q,h[1]+tail*.80*Math.sin(q*2.25),h[2]+o[2]*(.035+l*.2)+side[2]*l*.8*q])}
  lay([...p,...crimp(e,RY()*.55,RY()*6,3)],{caps:2})}
 function pullRope(dt){const o=st.o;feed+=dt*(o.speed||1)*.30;const a=anchor(),hL=grip('L'),hR=grip('R'),f=dir(M.root,[0,0,1]),pl=dot(sub(hL,hR),f)>0?[hL,hR]:[hR,hL];if(st.t<.34)return;
  const p=span(a,pl[0],9,.04,.5);p.push(pl[1]);const Bk=pl[1],back=dir(M.root,[-1,0,-.15]),s0=Bk.map((x,j)=>x+back[j]*.06-f[j]*.03);s0[1]=Bk[1]-.07;p.push(s0);const c=[Bk[0]+back[0]*.21-f[0]*.05,0,Bk[2]+back[2]*.21-f[2]*.05];p.push([mix(s0[0],c[0],.45),Bk[1]*.42,mix(s0[2],c[2],.45)]);
  const n=22,turn=o.pile??Math.min(1,.35+st.t*.12);for(let i=0;i<=n*turn;i++){const q=i*.92,r=.075+.030*Math.sin(i*1.9)+.012*Math.sin(i*4.1);p.push([c[0]+Math.cos(q)*r*1.25,FL()+Math.max(0,i-5)*RY()*.17+.004*Math.sin(i*2.3),c[2]+Math.sin(q)*r])}
  lay(p,{ph:feed*60%(TAU*20),caps:2})}
 function trailRope(){const a=anchor('rope'),h=grip('R'),k=dir(M.root,[0,0,-1]),p=[],m=h.map((x,j)=>x+k[j]*.30);m[1]=Math.max(FL(),h[1]-.13);
  const h0=h.map((x,j)=>x-k[j]*.055);h0[1]-=.05;for(let i=0;i<=16;i++){const q=i/16,e=1-q,c=h.map((x,j)=>e*e*e*x+3*e*e*q*m[j]+3*e*q*q*mix(m[j],a[j],.6)+q*q*q*a[j]);c[1]+=.012*Math.sin(q*18-st.t*9)*e*4*q;p.push(c)}p.unshift(h0);lay(p,{caps:1})}
 function shoulderRope(){const a=anchor('rope'),l=grip('L'),r=grip('R'),te=clamp(st.o.tension??.5,0,1),o=out('R'),p=[r.map((x,j)=>x+o[j]*.10-(j===1?.10:0)),r.map((x,j)=>x+o[j]*.045-(j===1?.02:0)),r,l,app(M.chest,[.118,.394,.105]),app(M.chest,[.135,.418,.010]),app(M.chest,[.140,.385,-.110])],b=p[p.length-1],sg=mix(.22,.0,te)*Math.min(1,Math.hypot(...sub(a,b)));
  for(let i=1;i<=10;i++){const q=i/10,e=b.map((x,j)=>mix(x,a[j],q));e[1]=Math.max(FL(),e[1]-sg*4*q*(1-q));if(te>.7)e[1]+=.004*Math.sin(st.t*70+q*9)*Math.sin(Math.PI*q);p.push(e)}lay(p,{caps:1})}
 let bead=null; // where the bump is between his hands, 0 right .. 1 left
 function between(){const r=grip('R'),l=grip('L'),oR=out('R'),oL=out('L'),n=12,p=[r.map((x,j)=>x+oR[j]*.050),r.map((x,j)=>x-oR[j]*.02)],f=dir(M.chest,[0,0,1]);const D=Math.hypot(...sub(r,l)),sg=clamp((.60-D)*.35,.02,.10)+.012*Math.sin(st.t*3.1);
  for(let i=1;i<n;i++){const q=i/n,b=4*q*(1-q),e=r.map((x,j)=>mix(x,l[j],q)+f[j]*b*clamp(.235-Math.abs(D)*.14,.05,.16));e[1]-=sg*b;p.push(e)}p.push(l.map((x,j)=>x-oL[j]*.02),l.map((x,j)=>x+oL[j]*.050));
  const R=RY();lay(p,{caps:3,r:bead==null?R:q=>R*(1+1.7*Math.exp(-(((q-bead)/.075)**2)))})}

 const TIP=()=>[0,st.o.seat!=null?.318:.326,.300];
 function knitting(){const L=M.handL,R=M.handR,f=dir(M.chest,[0,0,1]),u=dir(M.chest,[0,1,0]),X0=dir(M.chest,[1,0,0]),b=ctx.beat*TAU,cr=app(M.chest,TIP()),mv=.012*Math.sin(b),mz=.012*Math.cos(b);
  const nd=(S,s)=>{const h=grip(S),t=cr.map((x,j)=>x-X0[j]*s*(.050+(s<0?mv:0))+u[j]*(.030+(s<0?mz:0))+f[j]*(s<0?.016:-.006)),d=norm(sub(t,h));return[h.map((x,j)=>x-d[j]*.110),t]},nl=nd('L',1),nr=nd('R',-1);needles[0].set(...nl);needles[1].set(...nr);
  // live loops on the left needle, one of them being worked
  const d=norm(sub(nl[1],nl[0])),e=nl[1],r=RY()*.62,C=fig.dyn;for(let i=0;i<4;i++){const c=e.map((x,j)=>x-d[j]*(.052+i*r*2.15)),k=[];for(let q=0;q<5;q++){const a=-.9+q/4*(Math.PI+1.8);k.push(c.map((x,j)=>x+f[j]*Math.cos(a)*r*2.0*1+u[j]*(Math.sin(a)*r*1.9-(q%4?0:r*1.6))+d[j]*(q-2)*r*.18))}fig.path(C,k,r,st.o.color??LI,{ns:f,caps:3})}
  const s=e.map((x,j)=>x-d[j]*.058-u[j]*.02),to=st.o.rope?toG(st.o.rope):null,hr=grip('R');if(st.o.yarn===false)return;const start=s.map((x,j)=>(x+hr[j])/2+f[j]*.030-u[j]*.040);
  const end=to||[hr[0]-.10,st.o.seat!=null?-.02:FL(),hr[2]+.02],p=[s,start,hr];const o=out('R'),q0=hr.map((x,j)=>x-o[j]*.05-u[j]*.05-X0[j]*.02);for(const q of span(q0,end,9,to?.04:.02))p.push(q);if(!to&&st.o.seat==null)for(let i=1;i<=9;i++)p.push([end[0]-.02-Math.sin(i*1.05)*.05-.006*i,FL(),end[2]+.05-Math.cos(i*1.05)*.05]);lay(p,{caps:3})}
 function sewing(){const S=st.o.side==='L'?'L':'R',h=grip(S),d=norm(out(S).map((x,j)=>x+(j===1?-.55:0))),a=h.map((x,j)=>x-d[j]*.070),z=h.map((x,j)=>x+d[j]*.215);needles[0].set(a,z);needles[1].hide();if(st.o.yarn===false)return;
  const eye=h.map((x,j)=>x-d[j]*.050),o2=S==='R'?'L':'R',to=st.o.at?toG(st.o.at):[h[0]*.6,-.14,.20],k=.5+.5*Math.sin(ctx.beat*TAU),p=[];
  // needle eye, a slack bow, down to the loop he works on
  const f=dir(M.root,[0,0,1]);for(let i=0;i<=10;i++){const q=i/10,b=4*q*(1-q);p.push(eye.map((x,j)=>mix(x,to[j],q)+f[j]*b*.045+(j===0?(S==='R'?-1:1)*b*(.05+.05*k):0)))}lay(p,{caps:1});if(st.o.thread==='both'){const g=grip(o2);lay(span(g,eye,8,.10),{caps:3})}}

 // the yarn that is being knitted hangs from the current stitch, still crimped, and curls on the floor
 const TN=22,tx=[],to=[];let tailOn=false;
 function tail(dt){const cut=fig.cut,vis=!fig.p||cut<N+fig.extra+4&&fig.p>0;if(!vis||api.loose===false){tailOn=false;return}
  let s;if(cut<N){s=fig.where(Math.floor(cut)-1,.55)}else{const w=v.copy(tip).applyMatrix4(mI.copy(group.matrixWorld).invert());s={p:[w.x,w.y,w.z],n:[.4,0,.9],c:cut<N+5?EA:AC,g:G}}
  const a=s.p,end=api.yarnTo?toG(api.yarnTo):null,l=(end?Math.max(.5,Math.hypot(...sub(end,a))*1.10):Math.max(.60,a[1]+.42))/(TN-1),fl=FL();
  const init=!tailOn;if(init){for(let i=0;i<TN;i++){const q=i/(TN-1);tx[i]=end?a.map((x,j)=>mix(x,end[j],q)):[a[0]+s.n[0]*q*.4+q*.30,Math.max(fl,a[1]*(1-q*1.7)),a[2]+s.n[2]*q*.3+.16*Math.sin(q*9)+q*.18];to[i]=[...tx[i]]}tailOn=true}
  for(let r=0;r<(init?80:1);r++){for(let i=2;i<TN;i++){for(let j=0;j<3;j++){const vv=(tx[i][j]-to[i][j])*.955;to[i][j]=tx[i][j];tx[i][j]+=clamp(vv,-.03,.03)}tx[i][1]-=9*dt*dt}
   for(let it=0;it<12;it++){tx[0]=[...a];tx[1]=a.map((x,j)=>x+s.n[j]*l*.95+(j===1?l*.25:0));if(end)tx[TN-1]=[...end];
    for(let i=1;i<TN-1;i++){const p=tx[i],q=tx[i+1],d=sub(q,p),D=Math.hypot(...d)||1e-6,k=(D-l)/D*.5,wa=i===1?0:1,wb=wa?(end&&i===TN-2?0:1):2;for(let j=0;j<3;j++){p[j]+=d[j]*k*wa*(wb?1:2);q[j]-=d[j]*k*wb}}
    for(let i=2;i<TN;i++){const p=tx[i];if(p[1]<fl){p[1]=fl;to[i][0]=mix(to[i][0],p[0],.5);to[i][2]=mix(to[i][2],p[2],.5)}const e=(p[0]/.325)**4+((p[1]-HC[1])/.245)**4+(p[2]/.268)**4;if(e<1&&e>1e-6){const k=e**-.25;p[0]*=k;p[2]*=k;p[1]=HC[1]+(p[1]-HC[1])*k}
     const r2=Math.hypot(p[0],p[2]);if(p[1]<.42&&r2<.235){const k=.235/Math.max(r2,.01);p[0]*=k;p[2]*=k}}
    if(it%4===0)for(let i=2;i<TN-1;i++)for(let j=0;j<3;j++)tx[i][j]+=((tx[i-1][j]+tx[i+1][j])/2-tx[i][j])*.10}}
  const cs=[],r=Math.min(RY(),s.g*.262);fig.path(fig.yarn,crimp(tx,r*1.25,G*1.55,phone?3:5,1),r,s.c,{ns:[0,.6,.8],caps:2})}

 /* ---------- things in the hands ---------- */
 const attach=()=>{let other=null;for(const S in held){const h=held[S];if(!h)continue;const m=h.both?mul(tr(...app(M.handL,[0,-.05,.0]).map((x,i)=>(x+app(M.handR,[0,-.05,.0])[i])/2)),rot(X[I.lean]*.5,X[I.yaw]+X[I.twist]+(h.yaw||0),X[I.lroll]),tr(0,h.lift||0,h.out||0)):mul(tr(...app(M['hand'+S],[0,-.095,0])),rot(0,X[I.yaw]+(h.yaw||0),X[I.lroll]*1.5));
   if(h.grip){const k=h.obj.scale.x;m.multiply(tr(-h.grip[0]*k,-h.grip[1]*k,-h.grip[2]*k))}h.obj.position.setFromMatrixPosition(m);h.obj.quaternion.setFromRotationMatrix(m);if(h.obj.parent!==group)group.add(h.obj);
   // he and the thing shade each other
   const b=h.thing?.hull;if(b){const k=h.obj.scale.x;other=[mul(m.clone(),tr(b[0]*k,b[1]*k,b[2]*k)),[b[3]*k,b[4]*k,b[5]*k],b[6]*k];h.thing.shadedBy?.(m,k,headInv,[HC,HA],U)}}
  fig.other(other?.[0],other?.[1],other?.[2])};

 function step(dt){st.clock+=dt;st.t+=dt;ctx.clock+=dt;st.blend=Math.min(1,st.blend+dt/(st.ease||.28));if(st.over){st.ot+=dt;if(st.ot>st.oo.d)st.over=null}
  const o=st.o,b=st.base,sp=b in CAD?o.speed??(b==='tightrope'||b==='climb'?0:1):0,on=Math.abs(sp)>.02?1:0;ctx.mv+=(on-ctx.mv)*(1-Math.exp(-dt*(on?7:6)));ctx.ph+=dt*(CAD[b]||CAD.walk)(on?Math.abs(sp):0)*Math.sign(sp||1)*on;if(b==='ballrun'&&!on)ctx.ph+=0;
  const be=o.beat??(b==='stitch'?1.6:3);ctx.beat+=dt*be;ctx.up+=((b==='knit'&&(st.t%5.2)>4.2&&o.glance!==false?1:0)-ctx.up)*(1-Math.exp(-dt*9));
  if(b==='pass'){const u=st.t/ctx.dur;bead=clamp((u-.10)/.72,-.1,1.15);if(u>=1.0){const n=st.next||['ballsit',o];bead=null;api.play(n[0],n[1])}}
  if(b==='grab'&&!st.got&&st.t>.74){st.got=true;o.onGrab?.()}
  // small steps and a limit on the stiffness: at 20 pictures a second a stiff spring must not run away
  targets();const n=Math.max(2,Math.ceil(dt/.0125)),h=dt/n;for(let k=0;k<n;k++)for(let i=0;i<NP;i++){const w=Math.min(W[i],1.7*(Math.sqrt(Z[i]*Z[i]+1)-Z[i])/h);Xv[i]+=(w*w*(T[i]-X[i])-2*Z[i]*w*Xv[i])*h;X[i]+=Xv[i]*h}
  X[I.sq]=clamp(X[I.sq],-.3,.3);looking(dt);bones();antenna(dt);lid=eyelid(dt)}
 const side=S=>S==='R'||S==='right'||S===-1?'R':'L';
 const api={group,fig,yarn:.0125,yarnTo:null,loose:true,turn:1,ground:fig.ground,wall:fig.wall,seatY:0,NAMES:[...Object.keys(BASE),...Object.keys(OVER)],BASES:Object.keys(BASE),GESTURES:Object.keys(OVER),climbOffset:CLIMB,
  // ground (or ball surface, rope) speed at which the feet do not slide, units per second, signed
  stride:(speed=1,state=st.base)=>stride(speed,state),
  play(name,o={}){if(OVER[name]){const want=o.side||OVER[name][2]||'R',s=want==='L'?1:-1;ctx.side=st.base==='grab'?(X[I.GL]>X[I.GR]?'L':'R'):'';st.os=want==='B'?0:free(s)?s:free(-s)?-s:0;st.over=name;st.ot=0;st.oo={...o,d:o.duration||OVER[name][0],free};return st.oo.d}
   if(!BASE[name])return 0;const same=st.base===name;if(name==='pass'){if(st.base!=='pass')st.next=st.base==='ballsit'||st.base==='offer'||st.base==='sit'?[st.base,st.o]:['ballsit',o];ctx.dur=o.duration||.34;o={...st.next[1],...o};st.t=0}
   st.ease=name==='pass'?.06:st.base==='pass'?.12:o.ease||(st.base==='walk'||st.base==='drag'?.40:.28);if(!same||name==='grab'){from.set(T);st.blend=0;st.t=0;st.got=false;if(!(name in CAD&&st.base in CAD))ctx.ph=.14}
   if(name!=='knit'&&name!=='stitch')needles.forEach(n=>n.hide());if(name!=='pass')bead=null;st.base=name;st.o=o;return name==='grab'?1.5:name==='pass'?ctx.dur:Infinity},
  // change options of the running state without starting it again: set({speed:2,tension:.9})
  set(o){Object.assign(st.o,o);return api},
  get state(){return st.over||st.base},get base(){return st.base},get opts(){return st.o},get gripped(){return st.base==='grab'?!!st.got:busy('L')||busy('R')},busy:S=>busy(side(S)),
  mood(n){mood=MOODS[n]?n:'neutral'},look(p){target=p?(target||new V3()).copy(p):null},blink(){blink=0},
  knit(p){return fig.knit(p)},
  hand(S='L',o=new V3()){const p=grip(side(S));group.updateWorldMatrix(true,false);return o.set(...p).applyMatrix4(group.matrixWorld)},
  // where the two needles cross (the work hangs here)
  tip(o=new V3()){const p=app(M.chest,TIP());group.updateWorldMatrix(true,false);return o.set(...p).applyMatrix4(group.matrixWorld)},
  hold(thing,o={}){const obj=thing?.group||thing;if(thing?.grip&&!o.both)o={grip:thing.grip,...o};const S=o.both?'B':(o.side||'L');for(const k in held)if(held[k]&&held[k].obj!==obj){held[k].obj.removeFromParent();if(held[k].floor)held[k].floor.visible=true;held[k]=null}const floor=thing?.fig?.ground;if(floor)floor.visible=false;held[S]=obj?{obj,floor,thing,...o}:null;if(o.base!==false)api.play(obj?o.base||'hold':'idle',o)},
  drop(){for(const k in held){held[k]?.thing?.shadedBy?.(null);held[k]?.obj.removeFromParent();if(held[k]?.floor)held[k].floor.visible=true;held[k]=null}},
  // height of the picture of the robot in real pixels: chooses triangles, hairs and a bolder face
  lod(px){const l=px<120?2:px<250?1:0;fig.detail(l);small=clamp((230-px)/150,0,1);return l},
  // boxes and capsules in group space for scenes that want to draw his shadow on their own cloth
  get occluders(){return{head:{inv:headInv,at:HC,half:HA,round:.135},body:{inv:chestInv,at:[0,BC,0],half:BH,round:.09},a:U.uCA.value,b:U.uCB.value}},
  update(dt,time){dt=clamp(dt||0,0,.05);if(dt>0){const n=dt>.021?2:1;for(let i=0;i<n;i++)step(dt/n)}else bones();
   fig.dyn.n=0;fig.yarn.n=0;stalk();meter();face();const b=st.base,o=st.o;
   if(o.yarn!==false){if(b==='pull')pullRope(dt);else if(b==='drag'){if(o.rope||o.from)shoulderRope()}else if(b==='offer')handYarn(o.side==='R'?'R':'L',o.rope?toG(o.rope):null);else if(b==='grab'){if(st.got&&o.draw!==false)handYarn(X[I.GL]>X[I.GR]?'L':'R',anchor(),.10)}else if(b==='ballsit'||b==='pass')between();else if(b==='walk'&&o.rope)trailRope()}
   if(b==='knit')knitting();else if(b==='stitch')sewing();
   tail(dt||.001);attach();fig.flush()},
  reset(){X.set(REST);Xv.fill(0);from.set(REST);T.set(REST);st.base='idle';st.over=null;st.t=st.ot=0;st.o={};st.blend=1;st.clock=0;ctx.ph=.14;ctx.mv=ctx.beat=ctx.up=0;bead=null;needles.forEach(n=>n.hide());tipOn=false;tailOn=false;blink=1.6;bt=-1;LK.it=0;LK.n=0;LK.hp=LK.hy=LK.ex=LK.ey=LK.vp=LK.vy=0;feed=0;mood='neutral';target=null;api.turn=1;api.drop()},
  // same picture every time: clocks to zero, no blink before second t
  steady(t=1){st.clock=0;LK.it=t+1;LK.ix=LK.iy=0;blink=t+1;bt=-1;lid=1},
  seat(h=0){st.o.seat=h}};
 T.set(REST);api.update(1/60,0);return api}
