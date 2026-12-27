// Knitted things. Origin at the bottom centre, facing +z.
// bubble, calendar, browser: flat storeys of a tower, 1.6 wide, .22 deep, colourwork on a grid of 26 front columns.
// bag and pouf: small things about half a robot high.
import {COL,C3,clamp,mix,sst,TAU} from './figure.js';
import {crimp} from './rope.js';
const {graphite:GR,lime:LI,white:WH,cord:CO,soft:SO}=COL;
export const KINDS=['bubble','calendar','browser','bag','pouf'],TOWER=['bubble','calendar','browser'];
const STOREY={bubble:.66,calendar:.70,browser:.70};
// x: columns from the middle (half numbers), y: rows from the top seam
const ART={
 bubble(x,y){for(const c of[-7,0,7]){const a=Math.abs(x-c),b=y-6;if(b>=0&&b<4&&a<(b===0||b===3?1.2:2.2))return GR}return LI},
 calendar(x,y){if(y<5)return y>=1&&y<=2&&(Math.abs(Math.abs(x)-6)<1.2)?GR:WH;for(let r=0;r<3;r++){const b=y-6-r*3;if(b>=0&&b<2)for(let c=-2;c<=2;c++)if(Math.abs(x-c*4.0)<1.2&&!(r===2&&c>0))return r===1&&c===1?LI:WH}return SO},
 browser(x,y){if(y<4){if(y>=1&&y<=2)for(let i=0;i<3;i++)if(Math.abs(x+9-i*3)<1.2)return i===0?LI:WH;if(y>=1&&y<=2&&x>0&&x<10)return CO;return SO}
  if(x>-10&&x<0){if(y>=5&&y<=6)return GR;if(y===8&&x<-1)return SO;if(y>=10&&y<=12&&x<-2)return LI}
  if(x>2&&x<10&&y>=5&&y<=12){const h=x<6?12-(x-2)*1.5:12-(10-x)*1.05;return y>h?LI:(Math.abs(x-7.5)<1.2&&y>=6&&y<=7?WH:GR)}return WH}};
export function makeProp(kit,kind='bubble',{color}={}){
 const{THREE,phone}=kit,M4=THREE.Matrix4,V3=THREE.Vector3,tower=!!STOREY[kind],G=tower?.0625:phone?.046:.040,at=(x,y,z,rx=0,ry=0,rz=0)=>new M4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)).setPosition(x,y,z);
 let parts=[],hull=null,grip=null,fix=null,h=0;const top=(fig,y)=>{let k=0;fig.list.forEach((s,i)=>{if(s.P[1]<=y+.004)k=i});return k+3};
 if(tower){h=STOREY[kind];const c=h/2;hull=[0,c,0,.8,c,.11,.09];grip=[0,.02,0];
  parts=[{name:'b',at:at(0,c,0),a:.8,b:.11,c,n:7,slab:true,g:G,color:(x,r,NR)=>ART[kind](x,NR-3-r)}];
  if(kind==='bubble')parts.unshift({name:'tail',at:at(-.812,.112,0,0,0,.98),a:.095,b:.074,c:.185,n:2.2,m:1.5,g:G*.86,color:()=>LI})}
 else if(kind==='bag'){const W=.185,Hh=.185;h=.37;hull=[0,Hh,0,W,Hh,.085,.06];
  parts=[{name:'b',at:at(0,Hh,0),a:W,b:.085,c:Hh,n:4,m:6,g:G,color:(c,r,NR,n,p)=>r>=Math.round(NR*.5)&&p[1]>Hh*.62?GR:LI}];
  fix=(fig,C)=>{for(const z of[.058,-.058]){const p=[];for(let i=0;i<=10;i++){const a=Math.PI*i/10;p.push([-.092*Math.cos(a),Hh*2-.03+.135*Math.pow(Math.sin(a),.8),z*(1-.25*Math.sin(a))])}fig.path(C,p,.0150,WH,{key:top(fig,Hh*2),ns:[0,0,z>0?1:-1]})}
   const s=fig.parts.b.sf,F=(x,y,h)=>[x,Hh+y,s.front(x,y)+h],p=[];for(let i=0;i<=8;i++){const u=i/4-1;p.push(F(u*.062,-.012-.040*(1-u*u),i%8?.021:.010))}fig.path(C,p,.0125,GR,{key:top(fig,Hh+.02),sunk:.2});for(const x of[-.055,.055])fig.path(C,[F(x,.030,.010),F(x,.044,.022),F(x,.058,.010)],.0125,GR,{key:top(fig,Hh+.06),sunk:.2})}}
 else{h=.26;hull=[0,.13,0,.30,.13,.26,.12];parts=[{name:'b',at:at(0,.13,0),a:.30,b:.26,c:.13,n:3,m:3.2,g:G*1.12,color:(c,r,NR)=>r===Math.floor(NR*.36)||r===Math.floor(NR*.36)+1?CO:COL.soft}]}
 const fig=kit.figure({parts,nb:1,prox:true,hull,ground:true,gauge:G,yarnMax:phone?70:110,lite:true,coarse:tower,pal:'prop'+(makeProp.n=(makeProp.n||0)+1)});if(fix)fig.fix(40,C=>fix(fig,C));if(tower)fig.pace=1;
 const lime=fig.U.uPal.value[LI],lime0=lime.clone(),b=parts.find(p=>p.name==='b'),last=fig.N,off=fig.list.findIndex(s=>s.part==='b');let t=0,glow=0,glowT=0;const v=new V3(),mI=new M4();
 // the loose end of an unfinished thing: to a given point, or down to the floor in waves
 const yarn=()=>{const C=fig.yarn;C.n=0;if(fig.open&&api.loose){const s=fig.where(Math.floor(fig.cut)-1,.55),a=s.p,n=s.n,p=[a],r=Math.min(api.yarn,s.g*.262);
   if(api.yarnTo){v.copy(api.yarnTo);fig.group.updateWorldMatrix(true,false);v.applyMatrix4(mI.copy(fig.group.matrixWorld).invert());const e=[v.x,v.y,v.z],q0=a.map((x,j)=>x+n[j]*G*.9+(j===1?G*.4:0)),D=Math.hypot(e[0]-q0[0],e[1]-q0[1],e[2]-q0[2]);for(let i=0;i<=12;i++){const q=i/12;p.push(q0.map((x,j)=>mix(x,e[j],q)-(j===1?D*.14*4*q*(1-q):0)))}}
   else for(let i=1;i<=18;i++){const q=i/18,f=Math.min(1,q*1.7),d=G*1.7*Math.min(1,q*5),out=Math.max(0,q-.55);p.push([a[0]+n[0]*d+.10*Math.sin(q*3+t*.7)*q+out*.35*Math.cos(q*12),Math.max(r,a[1]+G*.8*Math.sin(Math.min(1,q*4)*Math.PI)-a[1]*f*f),a[2]+n[2]*d+.05*q+out*.35*Math.sin(q*12)])}
   fig.path(C,crimp(p,r*1.15,G*1.55,phone?3:4,1),r,s.c,{ns:[0,.6,.8],caps:2})}fig.flush()};
 const caps=(U,k)=>{for(let i=0;i<8;i++)U.uCA.value[i].w=k};
 const api={kind,grip,hull,group:fig.group,fig,ground:fig.ground,height:tower?h-.012:h,width:tower?1.6:hull[3]*2,depth:tower?.22:hull[5]*2,rows:b.NR,yarn:tower?.0165:.0115,yarnTo:null,loose:true,
  knit:p=>fig.knit(p),
  // height of the live edge at p, group units: grows evenly with the rows
  topY(p=fig.p){if(p<=0)return 0;if(p>=1)return api.height;const k=p*(last+6)-off;if(k<=0)return .02;const n=b.ns[0],row=clamp(k/n,0,b.NR);return clamp(b.sf.prof(row/b.NR)[0]+h/2,0,api.height)},
  // the lime figure lights up for a moment
  glow(k=1){glowT=k},
  // world point of the stitch being made
  edge(o=new V3()){const s=fig.where(Math.floor(Math.min(fig.cut,fig.N))-1,.55);fig.group.updateWorldMatrix(true,false);return o.set(...s.p).applyMatrix4(fig.group.matrixWorld)},
  lod(px){fig.detail(px<110?2:px<(phone&&tower?400:170)?1:0)},
  // the robot who holds it shades it
  shadedBy(m,k,headInv,HB,RU){const U=fig.U;if(!m){caps(U,0);return}const q=headInv.clone().multiply(m).multiply(new M4().makeScale(k,k,k)),e=q.elements;for(let i=0;i<3;i++)U.uBI.value[i].set(e[i]/k,e[4+i]/k,e[8+i]/k,e[12+i]/k);U.uBB.value[0].set(HB[0][0]/k,HB[0][1]/k,HB[0][2]/k,0);U.uBB.value[1].set(...HB[1].map(x=>x/k),.135/k);
   const inv=mI.copy(m).invert();for(let i=0;i<4;i++)for(const c of['uCA','uCB']){const w=RU[c].value[i];v.set(w.x,w.y,w.z).applyMatrix4(inv).multiplyScalar(1/k);U[c].value[i].set(v.x,v.y,v.z,w.w/k*.9)}},
  update(dt=0){t+=dt;glow+=(glowT-glow)*(1-Math.exp(-dt*22));if(glow>glowT-.03)glowT=0;lime.copy(lime0).multiplyScalar(1+.30*glow);yarn()}};
 if(phone&&tower)fig.detail(1);api.update(0);return api}
