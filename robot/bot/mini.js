// The small robot he knits for the client: one body, few big stitches, at most 9k triangles. Height .42 of the big one.
import {COL,clamp,mix,sst,norm,sub,cross,TAU} from './figure.js';
import {crimp} from './rope.js';
const {graphite:GR,lime:LI,white:WH,screen:SC,cord:CO}=COL;
export function makeMini(kit,{body,eye}={}){
 const{THREE,phone}=kit,M4=THREE.Matrix4,V3=THREE.Vector3,G=.0380,at=(x,y,z,rx=0,ry=0,rz=0)=>new M4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)).setPosition(x,y,z),one=i=>()=>[i,i,0];
 const B0=body==='white'?WH:body==='lime'?LI:kit.pal==='lime'?WH:LI,E0=B0===LI?WH:LI,HC=[0,.236,0],HA=[.128,.086,.100],FW=.092,FH=.054,vis=(x,y)=>Math.pow(Math.abs(x/FW)**3+Math.abs(y/FH)**3,1/3);
 const parts=[];for(const s of[1,-1])parts.push({name:'f'+s,at:at(s*.044,.021,.008),a:.030,b:.040,c:.021,n:2.3,m:2.2,g:G*.86,bone:one(0),bald:true,color:()=>E0});
 parts.push({name:'b',at:at(0,.108,0),a:.074,b:.060,c:.058,n:2.6,m:2.6,g:G*.96,bone:one(0),color:()=>B0},{name:'h',at:at(...HC),a:HA[0],b:HA[2],c:HA[1],n:3,m:2.8,g:G,bone:one(1),color:(c,r,NR,n,p)=>p[2]>0&&vis(p[0],p[1])<1.06?SC:B0,lining:(c,r,NR,n,p)=>p[2]>0&&vis(p[0],p[1])<1.30?SC:B0});
 for(const s of[1,-1])parts.push({name:'e'+s,at:at(s*(HA[0]+.004),HC[1],0,0,0,-s*Math.PI/2),a:.030,b:.030,c:.017,n:2,m:2.4,g:G*.84,bone:one(1),color:()=>GR});
 const fig=kit.figure({parts,nb:3,prox:true,gauge:G,cordsMax:34,yarnMax:50,lite:true,coarse:true,ground:true,halo:.45,pal:'mini'+(makeMini.n=(makeMini.n||0)+1)}),{U,N,group}=fig,sf=fig.parts.h.sf,F=(x,y,h)=>[x,HC[1]+y,sf.front(x,y)+h];
 fig.extra=40;fig.pace=1.5;const keyY=(n,y)=>{let k=0;fig.list.forEach((s,i)=>{if(s.part===n&&s.P[1]<=y+.004)k=i});return k+2};
 fig.fix(20,C=>{const p=[],n=14;for(let i=0;i<n;i++){const a=TAU*i/n,x=FW*1.04*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.667,y=FH*1.08*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.667;p.push(F(x,y,.017))}fig.path(C,p,.0080,CO,{bone:1,closed:true,sunk:.3,ns:[0,0,1],key:i=>keyY('h',p[i][1])})},[0,.5,1]);
 fig.pom({at:[0,.374,0],r:.028,bone:2,col:LI,key:N+4,layers:6,freq:7,fine:1});
 const stick=kit.stick(fig.frame,{r:.0062,knob:WH});
 let t=0,want=2,on=[1,1],wv=-1,sq=0,sqv=0,nd=false,wk=0,blink=2;const eyeKey=keyY('h',HC[1]+.03),mul=(...m)=>m.reduce((a,b)=>a.multiply(b),new M4()),tr=(x,y,z)=>new M4().makeTranslation(x,y,z),rot=(x,y,z)=>new M4().makeRotationFromEuler(new THREE.Euler(x,y,z)),v=new V3(),mI=new M4(),ap=(m,p)=>{v.set(...p).applyMatrix4(m);return[v.x,v.y,v.z]};
 const api={group,fig,height:.42,hull:[0,.20,0,.128,.12,.09,.05],ground:fig.ground,yarn:.0095,yarnTo:null,loose:true,
  knit:p=>fig.knit(p),
  // open eyes: 0 none, 1 his right one, 2 both; they open with a small jump of the body
  eyes(n){if(n!==want){sqv+=n>want?2.2:0;want=n}return api},needle(b=true){nd=b;return api},
  wave(d=1.4){wv=0;api.wd=d;return d},
  hop(){sqv-=3},
  lod(px){fig.detail(px<60?2:px<110?1:0)},
  shadedBy(){},
  update(dt=0){dt=Math.min(dt,.05);t+=dt;const w=wv>=0?sst(0,.18,wv)*(1-sst(api.wd-.2,api.wd,wv)):0;if(wv>=0){wv+=dt;if(wv>api.wd)wv=-1}wk+=(w-wk)*(1-Math.exp(-dt*20));for(let i=0;i<2;i++){sqv+=(-400*sq-9*sqv)*dt/2;sq+=sqv*dt/2}sq=clamp(sq,-.18,.18);blink-=dt;if(blink<-.16)blink=2.2+2*Math.abs(Math.sin(t*7));
   const live=want>0?1:0,b=Math.sin(t*2)*.010*live+sq,s=1+b,q=1/Math.sqrt(s),B=mul(new M4().makeScale(q,s,q),rot(0,0,.03*Math.sin(t*1.3)*live+.05*wk)),Hd=mul(B.clone(),tr(0,.160,0),rot(.03*Math.sin(t*1.7)*live+(live?0:.10),.12*Math.sin(t*.6)*live,(live?.05*Math.sin(t*.9):.10)-.12*wk),tr(0,-.160,0));
   fig.setBone(0,B);fig.setBone(1,Hd);const a0=ap(Hd,[0,.318,0]),pt=ap(Hd,[.010*Math.sin(t*2.6)*live,.374,0]);fig.setBone(2,tr(pt[0],pt[1]-.374,pt[2]));
   {const e=Hd.clone().invert().elements,f=B.clone().invert().elements;for(let i=0;i<3;i++){U.uHI.value[i].set(e[i],e[4+i],e[8+i],e[12+i]);U.uBI.value[i].set(f[i],f[4+i],f[8+i],f[12+i])}U.uHB.value[0].set(...HC,0);U.uHB.value[1].set(...HA,.06);U.uBB.value[0].set(0,.108,0,0);U.uBB.value[1].set(.074,.058,.060,.04)}
   const C=fig.dyn;C.n=0;fig.yarn.n=0;fig.path(C,[a0,a0.map((x,i)=>mix(x,pt[i],.5)),pt],.0068,GR,{caps:0,key:N+2});
   for(const s of[1,-1]){const k=s<0?wk:0,w=Math.sin(t*TAU*2.2)*k,S=ap(B,[s*.066,.142,.004]),e=ap(B,[s*mix(.108,.165,k),mix(.108,.170,k),.020]),h=ap(B,[s*(mix(.112,.176,k)+.022*w),mix(.066,.222,k),mix(.026,.045,k)]),kk=keyY('b',.142);
    fig.path(C,[S,e,h],.0135,B0,{key:kk,caps:1});const d=norm(sub(h,e));fig.seg(C,h.map((x,i)=>x-d[i]*.008),h.map((x,i)=>x+d[i]*.034),d.map(x=>x*.04),d.map(x=>x*.04),.0205,.0195,s,2.4,[0,0,1],kk+2,E0,-1,0,3);
    fig.path(C,[ap(B,[s*.044,.066,.0]),ap(B,[s*.044,.034,.002])],.0165,B0,{key:keyY('b',.06),caps:0})}
   // eyes: three satin stitches each; asleep they are a thin line
   const lid=blink<0?1-Math.sin(Math.PI*clamp(-blink/.16,0,1)):1;for(const[i,s]of[[0,-1],[1,1]]){const o=want>i?1:0;on[i]+=(o-on[i])*(1-Math.exp(-dt*26));if(on[i]<.03)continue;const hp=wk*.9,h=.021*on[i]*mix(1,lid,on[i]);for(let j=-1;j<=1;j++){const x=s*.037+j*.0105,hh=Math.max(.0035,h*(j?.78:1)),a=.010*(1-j*j)*hp,p0=mix(-hh,a-.006,hp),p1=mix(hh,a+.006,hp),A=F(x,p0+.004,.010),D=F(x,p1+.004,.010),dy=D[1]-A[1];fig.seg(C,A,D,[0,dy*.6,.018],[0,dy*.6,-.018],.0060,.0060,j*2+s,TAU*Math.abs(dy)/(5.04*.006),[0,0,1],eyeKey+3+j,LI,1,.3,3)}}
   if(on[0]>.5&&on[1]>.5){const p=[];for(let i=0;i<=4;i++){const u=i/2-1;p.push(F(u*.017,-.024-.008*(1-u*u),.0135))}fig.path(C,p,.0045,LI,{bone:1,key:eyeKey+8,sunk:.2})}
   if(nd&&fig.p>.3)stick.set(ap(Hd,[.175,.330,.055]),ap(Hd,[-.120,.262,.120]));else stick.hide();
   if(fig.open&&api.loose){const s=fig.where(Math.floor(fig.cut)-1,.5),a=s.p,n=s.n;let e=null;if(api.yarnTo){group.updateWorldMatrix(true,false);v.copy(api.yarnTo).applyMatrix4(mI.copy(group.matrixWorld).invert());e=[v.x,v.y,v.z]}const p=[a];for(let i=1;i<=10;i++){const q=i/10,o=Math.min(1,q*4)*G*1.2;p.push(e?a.map((x,j)=>mix(x+n[j]*o,e[j],q)-(j===1?.12*q*(1-q):0)):[a[0]+n[0]*o+.05*Math.sin(q*6)*q,Math.max(.008,a[1]*(1-q*q*1.6)+G*Math.sin(Math.min(1,q*4)*Math.PI)*.8),a[2]+n[2]*o+.06*q])}fig.path(fig.yarn,crimp(p,.010,.055,3,1),Math.min(api.yarn,.0095),s.c,{ns:[0,.6,.8],caps:2})}
   fig.flush()}};
 api.update(.016);return api}
