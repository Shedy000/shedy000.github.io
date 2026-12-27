// Poses. Every number is a target for a spring; hands are given in the chest frame, feet in the frame of the feet (yaw only).
import {clamp,mix,sst,norm,TAU} from './figure.js';
export const HX=.088,HY=.195,LL=.200,SX=.152,SY=.360,LA=.200,SEAT=.152; // hip, leg length, shoulder, arm length, seat of the trousers
export const I={root:0,yaw:3,pitch:4,roll:5,hip:6,lean:9,lroll:10,twist:11,sq:12,hp:13,hy:14,hr:15,hl:16,LP:17,LD:20,RP:23,RD:26,FL:29,FLp:32,FLy:33,FR:34,FRp:37,FRy:38,open:39,happy:40,squint:41,wide:42,tilt:43,smile:44,mouth:45,look:46,sit:47,GL:48,GR:49},NP=50;
export const put=(T,i,...v)=>v.forEach((x,k)=>T[i+k]=x);
export const REST=new Float64Array(NP);
put(REST,I.LP,.244,.182,.034);put(REST,I.LD,.10,-1,.16);put(REST,I.RP,-.244,.182,.034);put(REST,I.RD,-.10,-1,.16);
put(REST,I.FL,HX+.006,0,0);REST[I.FLy]=.16;put(REST,I.FR,-HX-.006,0,0);REST[I.FRy]=-.16;REST[I.open]=1;REST[I.smile]=.6;REST[I.look]=1;REST[I.GL]=REST[I.GR]=.25;
export const W=new Float64Array(NP).fill(26),Z=new Float64Array(NP).fill(.62); // spring frequency, damping
const set=(i,n,w,z)=>{for(let k=0;k<n;k++){W[i+k]=w;Z[i+k]=z}};
set(I.root,3,70,.95);set(I.yaw,1,11,.7);set(I.pitch,2,22,.6);set(I.hip,3,34,.62);set(I.lean,3,20,.5);set(I.sq,1,30,.34);set(I.hp,3,17,.46);set(I.hl,1,24,.4);set(I.LP,12,24,.52);set(I.FL,10,60,.95);set(I.open,1,60,1);set(I.happy,6,26,.7);set(I.sit,1,22,1);set(I.GL,2,34,.8);
export const MOODS={neutral:{},happy:{happy:1,smile:1},surprised:{wide:1,mouth:1,smile:0},sleepy:{open:.38,smile:.2,hp:.10},sad:{tilt:-.9,smile:-.7,open:.85,hp:.12},focused:{squint:.10,wide:.12,smile:.5},curious:{wide:.35,hr:.16,smile:.4},love:{wide:.5,smile:1}};

const pulse=(t,a,b,f=.12)=>sst(a,a+f,t)*(1-sst(b-f,b,t)),ez=k=>k*k*(3-2*k);
// a hand: s 1 his left, -1 his right; x and dx are measured outwards
const hand=(T,s,x,y,z,dx,dy,dz,grip)=>{const P=s>0?I.LP:I.RP,D=s>0?I.LD:I.RD;put(T,P,s*x,y,z);put(T,D,s*dx,dy,dz);if(grip!=null)T[s>0?I.GL:I.GR]=grip};
const handTo=(T,s,p,d,k)=>{const P=s>0?I.LP:I.RP,D=s>0?I.LD:I.RD;for(let i=0;i<3;i++){T[P+i]=mix(T[P+i],p[i],k);T[D+i]=mix(T[D+i],d[i],k)}};
const sgn=(o,d)=>(o.side||d)==='L'?1:-1;
const breathe=(T,t,k=1)=>{T[I.sq]+=.012*k*Math.sin(t*1.95);T[I.hl]+=.004*k*Math.sin(t*1.95-.7)};
// legs over an edge at height h: knees forward, shins hanging and swinging in turn, 1.6 s
function legs(T,t,h=0,amp=1,wide=.010,drop=0){const a=Math.sin(t*TAU/1.6)*amp,b=-a;T[I.root+1]+=h-SEAT;T[I.sit]=1;
 put(T,I.FL,HX+wide,-.030-drop+.014*Math.max(0,a),.215+.034*a);T[I.FLp]=-.10-.26*a;T[I.FLy]=.20;put(T,I.FR,-HX-wide,-.030-drop+.014*Math.max(0,b),.215+.034*b);T[I.FRp]=-.10-.26*b;T[I.FRy]=-.20}
// a walking foot: c 0..1, on the ground for the first part
const GRND=.56;
function step(c,A,lift,sp){let z,y,p;if(c<GRND){const k=c/GRND;z=mix(A,-A,k);y=0;p=k<.18?-.40*(1-k/.18):k>.72?.50*(k-.72)/.28:0}else{const k=(c-GRND)/(1-GRND),e=ez(k);z=mix(-A,A,e);y=lift*Math.sin(Math.PI*k);p=mix(.65,-.42,e)}return[z,y,p*sp]}
const amp=sp=>.100*Math.min(1.30,.65+.35*sp);
export const CLIMB=.310; // the rope he climbs passes this far in front of him
// steps: cycles per second, and how far the ground goes under him in a second
export const CAD={walk:s=>1.28*s,ballrun:s=>1.35+.85*s,tightrope:s=>1.2*s,drag:s=>2.0*s,climb:s=>.9*s};
export const AMP={walk:amp,ballrun:s=>.052+.006*Math.min(s,3),tightrope:()=>.095,drag:s=>.066*Math.min(1.2,.7+.3*s),climb:()=>.07};
export const stride=(s,st)=>{const a=Math.abs(s);return Math.sign(s)*(st==='climb'?AMP.climb()*2/.5*CAD.climb(a):2*(AMP[st]||amp)(a)/GRND*(CAD[st]||CAD.walk)(a))*(a>0?1:0)};

// c: {ph phase in cycles, mv how much he is moving 0..1, chest(p) world point -> chest frame, pt(name) world point of an option in group space}
export const BASE={
 idle(T,t){const b=Math.sin(t*1.95);breathe(T,t);T[I.lroll]+=.022*Math.sin(t*.62);T[I.hip]+=.006*Math.sin(t*.62);T[I.hp]+=.02*Math.sin(t*1.95-1.1);T[I.hr]+=.035*Math.sin(t*.47+1);
  T[I.LP+2]+=.010*Math.sin(t*1.95-.9);T[I.RP+2]+=.010*Math.sin(t*1.95-1.2);T[I.LP]+=.005*b;T[I.RP]-=.005*b},
 walk(T,t,o,c){const sp=Math.abs(o.speed??1),ph=c.ph*TAU,A=amp(sp)*c.mv;
  for(const[i,q,s]of[[I.FL,0,1],[I.FR,.5,-1]]){const u=((c.ph+q)%1+1)%1,[z,y,p]=step(u,A,.056*Math.min(1.3,sp)*c.mv,c.mv);T[i]=s*(HX-.010);T[i+1]=y;T[i+2]=z;T[i+3]=p;T[i+4]=s*.08}
  const m=c.mv,c2=Math.cos(2*ph);T[I.hip+1]+=(-.007*c2+.001)*m;T[I.hip]+=.018*Math.cos(ph-.9)*m;T[I.roll]+=.060*Math.cos(ph-.9)*m;T[I.twist]+=.19*Math.cos(ph)*m;T[I.lean]+=(.05+.05*sp)*m;T[I.sq]-=.018*c2*m;T[I.hr]-=.060*Math.cos(ph-1.4)*m;T[I.hp]+=(-.03+.022*Math.sin(2*ph+.4))*m;T[I.hy]-=.09*Math.cos(ph)*m;
  const sw=.135*Math.cos(ph)*m;hand(T,1,.240,.206+Math.max(0,-sw)*.6+Math.max(0,sw)*.2,.03-sw,.22,-1,.25-sw*8);hand(T,-1,.240,.206+Math.max(0,sw)*.6+Math.max(0,-sw)*.2,.03+sw,.22,-1,.25+sw*8);T[I.smile]+=.35},
 sit(T,t,o){legs(T,t,o.seat||0);hand(T,1,.262,.190,.055,.35,-1,.35);hand(T,-1,.262,.190,.055,.35,-1,.35);T[I.lean]-=.04;T[I.hr]+=.05*Math.sin(t*.9);T[I.lroll]+=.025*Math.sin(t*1.3);breathe(T,t);T[I.smile]+=.3},
 offer(T,t,o,c){const s=sgn(o,'L');legs(T,t,o.seat||0);const b=Math.sin(t*1.95),to=c.chest('to');let d=norm([s*.66,.10,.80]);if(to){const l=Math.hypot(...to)||1;d=norm([s*.66+clamp(to[0]/l,-.6,.6)*.35,clamp(to[1]/l,-.3,.35)*.5+.04,.80])}
  const k=.255,p=[s*SX+d[0]*k,SY-.050+d[1]*k+.007*b,.02+d[2]*k];handTo(T,s,p,[d[0],d[1]+.10,d[2]],1);T[s>0?I.GL:I.GR]=1;hand(T,-s,.258,.182,.035,.35,-1,.2);
  T[I.lean]+=.05;T[I.twist]-=s*.16;T[I.lroll]-=s*.03;T[I.hr]+=s*.11+.03*Math.sin(t*.8);T[I.hp]-=.03;breathe(T,t);T[I.smile]+=.55;T[I.wide]+=.18},
 pull(T,t,o){const w=(o.speed||1)*TAU*.95,ph=t*w,heave=Math.sin(ph*2-.5),k=sst(.05,.5,t);T[I.lean]-=(.10+.05*heave)*k;T[I.pitch]-=(.33+.07*heave)*k;T[I.hip+1]-=(.028+.010*heave)*k;T[I.hip+2]-=.035*k;T[I.sq]-=.02+.03*heave;
  put(T,I.FL,.105,0,.115);T[I.FLy]=.3;put(T,I.FR,-.105,0,-.035);T[I.FRy]=-.4;
  const hnd=(s,p)=>{const c=((p%TAU)+TAU)%TAU/TAU;let z,y,x=.055;if(c<.58){const e=ez(c/.58);z=mix(.325,.190,e);y=mix(.288,.225,e)}else{const k=(c-.58)/.42,e=ez(k);z=mix(.190,.325,e);y=mix(.225,.288,e)+.045*Math.sin(Math.PI*k);x+=.05*Math.sin(Math.PI*k)}hand(T,s,x+.03,y,z,-.55,.12,1,1)};hnd(1,ph);hnd(-1,ph+Math.PI);
  T[I.hp]+=.18+.05*heave;T[I.hy]-=.22;T[I.hr]+=.07*Math.sin(ph);T[I.twist]+=.16*Math.sin(ph);T[I.squint]+=.38;T[I.tilt]+=.80;T[I.smile]=-.25;T[I.look]*=.35},
 // looks, reaches with one mitten, closes it, recoils, keeps hold
 grab(T,t,o,c){const q=c.chest('from')||[-.5,.3,.2],s=o.side?sgn(o):q[0]<0?-1:1;if(o.seat!=null)legs(T,t,o.seat,.35);else{put(T,I.FL,HX+.02,0,s>0?.06:-.05);put(T,I.FR,-HX-.02,0,s<0?.06:-.05)}
  const see=sst(0,.22,t),rch=sst(.26,.62,t),got=sst(.70,.80,t),rec=got*Math.exp(-Math.max(0,t-.76)*4.2)*Math.cos(Math.max(0,t-.76)*13),hold=sst(1.0,1.5,t);
  const a=[s*SX,SY,0],v=[q[0]-a[0],q[1]-a[1],q[2]-a[2]],D=Math.hypot(...v),d=v.map(x=>x/D),L=Math.min(D-.055,LA*1.42),L2=mix(L,Math.max(.17,L-.07),clamp(rec*1.4+hold*.8,0,1)),p=a.map((x,i)=>x+d[i]*L2);
  handTo(T,s,p,d,rch);T[s>0?I.GL:I.GR]=mix(mix(T[I.GL],-.35,see),1,got);if(rch<1)handTo(T,s,[s*.27,.27,.10],[s*.5,-.1,1],see*(1-rch)*.7);
  T[I.lroll]-=s*(.13*rch-.17*rec-.10*hold)*.9;T[I.lean]+=.16*rch*clamp(d[2]*1.5,-1,1)-.20*rec-.06*hold;T[I.hip]+=s*(.030*rch-.05*rec-.02*hold);T[I.twist]+=.25*rch*clamp(Math.atan2(d[0],Math.max(.2,d[2])),-1,1);T[I.sq]+=.05*rch*(1-got)-.10*rec;
  hand(T,-s,mix(.25,.29,rch),mix(.19,.27,rch),mix(.03,-.05,rch),.5,-1,-.1);T[I.wide]+=.45*see*(1-got)+.7*Math.max(0,rec);T[I.mouth]+=.6*Math.max(0,rec)+.5*rch*(1-got);T[I.smile]+=.5*hold;T[I.hr]-=s*.06*see},
 // yarn over the shoulder, short fast steps; tension 0..1 pitches him forward
 drag(T,t,o,c){const sp=Math.abs(o.speed??1),te=clamp(o.tension??.5,0,1.2),ph=c.ph*TAU,A=AMP.drag(sp)*c.mv,m=c.mv,tr=te>.8?.006*Math.sin(t*41):0;
  for(const[i,q,s]of[[I.FL,0,1],[I.FR,.5,-1]]){const u=((c.ph+q)%1+1)%1,[z,y,p]=step(u,A,.045*m,m);T[i]=s*HX;T[i+1]=y;T[i+2]=z-.025-.035*te;T[i+3]=p+.12*te;T[i+4]=s*.12}
  T[I.pitch]+=.10+.17*te+tr;T[I.lean]+=.10+.08*te;T[I.hip+1]-=.004+.010*te-.006*Math.cos(2*ph)*m;T[I.hip+2]+=.03;T[I.roll]+=.05*Math.cos(ph-.9)*m;T[I.twist]+=.14+.10*Math.cos(ph)*m;T[I.sq]-=.03*te+.02*Math.cos(2*ph)*m;
  hand(T,1,.085,.318+.008*Math.sin(2*ph),.172,-.10,.75,.35,1);hand(T,-1,.020,.262+.008*Math.sin(2*ph),.200,-.45,.70,.45,1);
  const g=(t%2.9)/2.9,gl=pulse(g,.62,.86,.07);T[I.hy]-=1.15*gl*Math.sign(o.yaw??.9);T[I.hp]+=-.16-.10*te;T[I.hr]+=.05*Math.cos(ph)*m-.10*gl;T[I.look]*=.25;T[I.squint]+=.12+.25*te;T[I.tilt]+=.35+.55*te;T[I.smile]=mix(.35,-.2,te)},
 // on top of a spinning ball; speed is signed, + the ball's top runs backwards under him
 ballrun(T,t,o,c){const v=o.speed??1,sp=Math.abs(v),sg=v<0?-1:1,R=Math.max(.12,o.radius||.3),ph=c.ph*TAU,m=c.mv,A=AMP.ballrun(sp)*m,le=clamp(v*.075,-.21,.21);
  for(const[i,q,s]of[[I.FL,0,1],[I.FR,.5,-1]]){const u=((c.ph+q)%1+1)%1,[z,y,p]=step(u,A,.055*m,m),x=.052,zz=z+le*.10;T[i]=s*x;T[i+1]=y+Math.sqrt(Math.max(0,R*R-zz*zz-x*x))-R;T[i+2]=zz;T[i+3]=p*.8+zz/R*.8;T[i+4]=s*.10}
  T[I.hip+1]+=-.022-.010*Math.cos(2*ph)*m;T[I.pitch]+=le;T[I.lean]+=le*.5+.03;T[I.roll]+=.045*Math.cos(ph-.8)*m+.05*Math.sin(t*1.7)*(1-m*.5);T[I.sq]-=.02+.020*Math.cos(2*ph)*m;T[I.twist]+=.16*Math.cos(ph)*m;
  const w=Math.sin(t*2.3),f=Math.sin(ph)*.030*m;hand(T,1,.345,.355+.05*w+f,.03-.03*Math.cos(ph)*m,1,.20+.4*w,.1,-.2);hand(T,-1,.345,.355-.05*w-f,.03+.03*Math.cos(ph)*m,1,.20-.4*w,.1,-.2);
  T[I.hr]-=.06*Math.cos(ph-1.2)*m;T[I.hp]+=.05-le*.6;T[I.smile]+=.45;T[I.wide]+=.25;T[I.look]*=.7},
 ballsit(T,t,o){legs(T,t,o.seat||0,.8,.030,.0);T[I.FL+2]-=.012;T[I.FR+2]-=.012;const b=Math.sin(t*1.95);hand(T,1,.325,.262+.006*b,.110,1,.12,.45,1);hand(T,-1,.325,.262-.006*b,.110,1,.12,.45,1);breathe(T,t);T[I.lroll]+=.03*Math.sin(t*1.1);T[I.hr]+=.04*Math.sin(t*.8);T[I.smile]+=.35},
 // catches the bump in his right hand, takes it across the body, sends it out of his left
 pass(T,t,o,c){BASE.ballsit(T,t+c.clock,o);const u=clamp(t/c.dur,0,1),ca=pulse(u,0,.42,.12),mv=sst(.22,.62,u),out=pulse(u,.55,1.0,.14);
  handTo(T,-1,[mix(-.265,-.075,mv),mix(.245,.262,mv),mix(.150,.225,mv)],[mix(-.3,.5,mv),.1,1],Math.max(ca,pulse(u,.2,.80,.16)));handTo(T,1,[mix(.075,.375,sst(.5,.78,u)),.285,mix(.225,.10,sst(.5,.78,u))],[mix(-.5,1,sst(.5,.78,u)),.15,.6],pulse(u,.22,1.02,.2));
  T[I.sq]-=.10*pulse(u,.05,.55,.14)-.05*out;T[I.lroll]+=.10*(1-2*mv)*pulse(u,0,.95,.15);T[I.twist]+=mix(-.32,.38,mv)*pulse(u,0,1.05,.2);T[I.hy]+=mix(-.42,.48,mv)*pulse(u,0,1.1,.2);T[I.hip]+=mix(-.014,.016,mv);T[I.hp]+=.08*(1-out);T[I.look]*=.2;T[I.wide]+=.35;T[I.smile]+=.4},
 // both needles at work; beat: stitches per second. With seat he knits sitting
 knit(T,t,o,c){const b=c.beat*TAU,s=Math.sin(b),k=Math.cos(b),sit=o.seat!=null;if(sit)legs(T,t,o.seat,.45);else breathe(T,t);const y=sit?.200:.206;
  hand(T,1,.138-.008*k,y+.007*s,.178,-.25,.05,1,1);hand(T,-1,.138+.012*k,y+.018*s,.178+.014*k,-.25,.05,1,1);
  T[I.lean]+=.07;T[I.twist]+=.035*s;T[I.lroll]+=.018*Math.sin(b/2);T[I.sq]+=.010*k;const up=c.up;T[I.hp]+=mix(.05,-.03,up)+.012*k;T[I.hr]+=.06*Math.sin(t*.7)+.10*up;T[I.squint]+=.06*(1-up);T[I.smile]=mix(.5,1,up)},
 // foot in front of foot along a line; yaw turns the body away from it
 tightrope(T,t,o,c){const v=o.speed??0,m=c.mv,ph=c.ph*TAU,l=(o.line??o.yaw??0)-(o.yaw??0),sl=Math.sin(l),cl=Math.cos(l),sw=Math.sin(t*TAU*.42),s2=Math.sin(t*TAU*.42-.9),A=mix(.062,AMP.tightrope(),m);
  for(const[i,q,s]of[[I.FL,0,1],[I.FR,.5,-1]]){const u=((c.ph+q)%1+1)%1;let[z,y,p]=step(u,A,.050*m,m);if(m<.02)z=s*A;else z=mix(s*A,z,sst(0,.3,m));const out=s*(.004+.050*(u>GRND?Math.sin(Math.PI*(u-GRND)/(1-GRND)):0)*m);T[i]=z*sl+out*cl;T[i+1]=y;T[i+2]=z*cl-out*sl;T[i+3]=p;T[i+4]=l*.75}
  T[I.roll]+=.085*sw;T[I.hip]+=.020*s2;T[I.lroll]-=.10*s2;T[I.lean]+=.03;T[I.hip+1]-=.008+.005*Math.cos(2*ph)*m;T[I.twist]+=l*.12+.05*Math.cos(ph)*m;
  hand(T,1,.350,.352-.075*sw,.015,1,.12-.6*sw,.10,-.3);hand(T,-1,.350,.352+.075*sw,.015,1,.12+.6*sw,.10,-.3);T[I.hr]-=.09*sw;T[I.hp]+=.06;T[I.wide]+=.15;T[I.smile]+=.1;if(o.carry){hand(T,1,.105,.262,.205,-.3,.2,1,1);hand(T,-1,.105,.262,.205,-.3,.2,1,1)}},
 // hand over hand on a rope in front of him; speed + up, - down. The rope passes through the origin of the group
 climb(T,t,o,c){const ph=c.ph*TAU,a=Math.cos(ph),y=o.yaw??1.25,far=o.away??0,dn=(o.speed??0)<0?1:0;T[I.root]-=Math.sin(y)*(CLIMB+far);T[I.root+2]-=Math.cos(y)*(CLIMB+far);
  const l=Math.max(0,Math.sin(ph))*c.mv,r=Math.max(0,-Math.sin(ph))*c.mv;hand(T,1,.022+.05*l,.330+.062*a,CLIMB+far-.030-.05*l,-.10,.35,1,1);hand(T,-1,.022+.05*r,.330-.062*a,CLIMB+far-.030-.05*r,-.10,.35,1,1);
  put(T,I.FL,.052,.075-.045*a,CLIMB+far-.075);T[I.FLp]=-.55;T[I.FLy]=-.25;put(T,I.FR,-.052,.075+.045*a,CLIMB+far-.075);T[I.FRp]=-.55;T[I.FRy]=.25;
  T[I.lean]-=.24;T[I.sit]=.55;T[I.roll]+=.05*Math.sin(ph)*c.mv+.025*Math.sin(t*1.5);T[I.twist]+=.10*a;{const g=Math.sign(y)||1;T[I.hy]-=.42*g;T[I.hr]+=.16*g}T[I.hp]+=.05+.06*dn;T[I.smile]+=.2;T[I.look]*=.6},
 // stands on an edge, bends and sews below his feet with one needle
 stitch(T,t,o,c){const s=sgn(o,'R'),b=c.beat*TAU,k=.5+.5*Math.sin(b),m=o.at?clamp((c.chest('at')||[0])[0],-.34,.34):s*.05;put(T,I.FL,HX+.030,0,.01);T[I.FLy]=.35;put(T,I.FR,-HX-.030,0,.01);T[I.FRy]=-.35;
  T[I.pitch]+=.09;T[I.lean]+=.26;T[I.hip+1]-=.030+.006*k;T[I.hip+2]-=.055;T[I.hip]+=m*.10;T[I.twist]+=m*.5;T[I.lroll]-=m*.35;T[I.sq]-=.025*k;
  const p=[clamp(m*.7,-.22,.22)+s*.055,mix(.235,.330,k),mix(.215,.245,k)];handTo(T,s,p,[m*.4-s*.12,-1,.55],1);T[s>0?I.GL:I.GR]=1;hand(T,-s,.300,.300-.02*k,-.045,.9,-.15,-.4,.6);T[I.hp]+=-.02-.05*k;T[I.hy]+=m*.8;T[I.hr]+=s*.05;T[I.squint]+=.12;T[I.smile]=.45;T[I.look]*=.5},
 hold(T,t,o){const b=Math.sin(t*2.1);if(o.seat!=null)legs(T,t,o.seat);if(o.both){hand(T,1,.130,.292+.006*b,.215,-.2,.25,1,1);hand(T,-1,.130,.292+.006*b,.215,-.2,.25,1,1);T[I.lean]-=.10;T[I.hp]+=.05}
  else{const s=sgn(o,'L');hand(T,s,.390,.458+.012*b,.115,.55,1,.10,1);hand(T,-s,.265,.225,.045,.25,-1,.35);T[I.lroll]+=s*.10;T[I.lean]-=.03;T[I.hip]-=s*.014;T[I.hr]-=s*.10;T[I.hy]+=s*.28}
  T[I.sq]+=.018*b;T[I.smile]+=.45;T[I.wide]+=.12}};

// which hands are busy with yarn, needles or a thing; gestures leave them alone
export const BUSY={pull:()=>'LR',grab:(o,s)=>s,offer:o=>o.side||'L',drag:()=>'LR',ballsit:()=>'LR',pass:()=>'LR',knit:()=>'LR',climb:()=>'LR',stitch:o=>(o.side||'R')+(o.thread==='both'?'L':''),hold:o=>o.both?'LR':o.side||'L',tightrope:o=>o.carry?'LR':'',walk:o=>o.rope?'R':''};
// gestures: [seconds, pose, default side]; s 0 when both hands are busy, then only head and body take part
export const OVER={
 wave:[2.4,(T,t,o,s)=>{const k=pulse(t,0,o.d,.24),w=Math.sin(t*TAU*2),w2=Math.sin(t*TAU*2-.9),q=s||1;if(s){handTo(T,s,[s*(.375+.045*w),.500-.012*w*w,.110],[s*(.28+.75*w),1,.15],k);T[s>0?I.GL:I.GR]=mix(T[I.GL],-.3,k)}
   T[I.lroll]-=q*(.075+.012*w2)*k;T[I.hip]-=q*.012*k;T[I.hr]+=q*(.12+.055*w2)*k;T[I.happy]=mix(T[I.happy],1,k);T[I.smile]=mix(T[I.smile],1.15,k);T[I.sq]+=.018*k*Math.sin(t*TAU*2)},'R'],
 jump:[1.35,(T,t,o)=>{const h=(o.height||.24),t0=.30,t1=.82,c=pulse(t,0,t0+.02,.13),air=t>t0&&t<t1?(t-t0)/(t1-t0):-1,l=t>=t1?Math.exp(-(t-t1)*7)*Math.cos((t-t1)*15):0;
   T[I.hip+1]-=.062*c+.050*Math.max(0,l);T[I.sq]-=.15*c+.18*l;T[I.lean]+=.16*c+.08*Math.max(0,l);
   const arm=(up,k)=>{for(const s of[1,-1])if(o.free(s))handTo(T,s,up?[s*.350,.450,.06]:[s*.262,.235,-.090],up?[s*.85,1,.1]:[s*.4,-1,-.7],k)};
   if(c>0)arm(false,c);if(air>=0){T[I.root+1]+=4*h*air*(1-air);T[I.sq]+=.12*(1-air*1.3);arm(true,1);const k=Math.sin(Math.PI*air);T[I.FL+1]+=.040*k;T[I.FR+1]+=.075*k;T[I.FL+2]-=.03*k;T[I.FR+2]+=.03*k;T[I.FLp]+=.50*k;T[I.FRp]+=.30*k;T[I.wide]+=.6;T[I.mouth]+=.8;T[I.smile]=1;T[I.hp]-=.12}
   if(l>0&&t>t1)arm(false,l*.5);if(t>t1+.12){T[I.happy]=mix(T[I.happy],1,1-sst(1.15,1.35,t));T[I.smile]=1}},'B'],
 point:[2.2,(T,t,o,s,c)=>{const k=pulse(t,0,o.d,.2),e=.014*Math.sin(t*9)*Math.exp(-t),q=s||1,to=c.over('at');let d=[q,.10,.35];if(to)d=norm([to[0]-q*SX,to[1]-SY,to[2]]);else if(s<0)d[0]=-1;const L=.232+e;
   if(s){handTo(T,s,[s*SX+d[0]*L,SY-.01+d[1]*L,d[2]*L],d,k);T[s>0?I.GL:I.GR]=mix(.25,.9,k)}T[I.lroll]+=q*.07*k;T[I.hy]+=clamp(d[0],-1,1)*.35*k;T[I.hp]-=clamp(d[1],-1,1)*.18*k;T[I.hr]-=q*.06*k;T[I.smile]+=.4*k},'L'],
 cheer:[1.9,(T,t,o)=>{const k=pulse(t,0,o.d,.2),b=Math.abs(Math.sin(t*8.5));for(const s of[1,-1])if(o.free(s))handTo(T,s,[s*.360,.470+.03*b,.09],[s*(.45+.35*Math.sin(t*17)),1,.1],k);T[I.root+1]+=(T[I.sit]>.5?.012:.055)*b*k;T[I.sq]+=(.07*b-.035)*k;T[I.happy]=mix(T[I.happy],1,k);T[I.smile]=mix(T[I.smile],1.2,k);T[I.mouth]+=.5*k},'B'],
 nod:[.9,(T,t)=>{T[I.hp]+=.27*Math.sin(t*13)*Math.exp(-t*2.2);T[I.smile]+=.3}],
 pat:[.85,(T,t,o,s)=>{const k=pulse(t,0,o.d,.14),b=Math.abs(Math.sin(t*TAU*1.9)),q=s||-1;if(s){handTo(T,s,[s*.285,.150+.060*b,.080],[s*.5,-.25,1],k);T[s>0?I.GL:I.GR]=-.3}T[I.lroll]-=q*.10*k;T[I.hy]+=q*.40*k;T[I.hp]+=(.20-.05*b)*k;T[I.sq]-=.02*(1-b)*k;T[I.happy]=mix(T[I.happy],.9,k);T[I.smile]+=.5*k},'R'],
 // two short tugs at the yarn he holds
 tug:[.62,(T,t,o,s,c)=>{const b=Math.max(0,Math.sin(t*TAU/.30))*pulse(t,0,o.d,.08);for(const q of[1,-1])if(!o.free(q)){const P=q>0?I.LP:I.RP;T[P+1]+=.035*b;T[P+2]-=.055*b}T[I.lean]-=.10*b;T[I.sq]+=.03*b;T[I.hp]-=.08*b;T[I.wide]+=.3*b}],
 shrug:[.75,(T,t,o)=>{const k=pulse(t,0,o.d,.2);for(const s of[1,-1])if(o.free(s))handTo(T,s,[s*.300,.300,.120],[s*1,.35,.8],k);T[I.hl]-=.018*k;T[I.hr]+=.16*k;T[I.hp]-=.05*k;T[I.wide]+=.3*k;T[I.smile]=mix(T[I.smile],-.1,k)},'B'],
 // the yarn gave way: he nearly falls on his nose
 stumble:[.70,(T,t,o)=>{const k=Math.exp(-t*4.5)*Math.sin(t*9),d=pulse(t,0,.4,.1);T[I.pitch]+=.42*k;T[I.hip+1]-=.035*d;T[I.sq]-=.10*d;T[I.hp]-=.22*k;for(const s of[1,-1])if(o.free(s))handTo(T,s,[s*.34,.40,.10],[s,.6,.4],d);T[I.wide]+=.8*d;T[I.mouth]+=.8*d;T[I.squint]*=1-d}]
};
