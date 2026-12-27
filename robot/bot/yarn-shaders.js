// GLSL3. Everything is computed in the space of the figure (group space); uL and uEye are brought there on the CPU.
import {K} from './knit-data.js';
const f=v=>{const s=String(v);return /[.e]/.test(s)?s:s+'.'},v3=a=>`vec3(${a.map(f).join(',')})`;
export const TW=128,TPS=4,PITCH=1.3,NPAL=13,IW=64;
const HEAD=(NB,PROX)=>`precision highp float;precision highp int;precision highp sampler2D;
#define NB ${NB}
${PROX?'#define PROX':''}
const float H=${f(K.H)},R=${f(K.R*1.10)},LEN=${f(K.Len)},PITCH=${f(PITCH)},PC=.315,PR=.695,TH=${f(K.TH)},TAU=6.2831853;
const vec3 AX=${v3(K.ax)},AY=${v3(K.ay)},AZ=${v3(K.az)},LB=${v3(K.L)};const float Z0=${f(K.z0)};
uniform vec3 uL,uEye;uniform float uCut,uRowN,uFloor,uSh;uniform vec4 uCutK;
uniform vec3 uPal[${NPAL}];
`;
const BONES=`uniform mat4 projectionMatrix,modelViewMatrix;uniform vec4 uB[NB*3];in vec3 position;
void bone(float pk,float w,out vec4 r0,out vec4 r1,out vec4 r2){int a=int(mod(pk,64.)+.5)*3,b=int(floor(pk/64.)+.5)*3;r0=mix(uB[a],uB[b],w);r1=mix(uB[a+1],uB[b+1],w);r2=mix(uB[a+2],uB[b+2],w);}
#define XP(p) vec3(dot(r0,vec4(p,1.)),dot(r1,vec4(p,1.)),dot(r2,vec4(p,1.)))
#define XD(p) vec3(dot(r0.xyz,p),dot(r1.xyz,p),dot(r2.xyz,p))
`;
// soft shadow of the window and occlusion between the parts, from a few boxes and capsules.
// The third box and the last capsules are free: a held prop shades the robot and the robot shades the prop.
const PROXY=`#ifdef PROX
#define NCAP 8
uniform vec4 uHI[3],uBI[3],uXI[3],uCA[NCAP],uCB[NCAP];uniform vec4 uHB[2],uBB[2],uXB[2];
float box(vec3 p,vec4 a,vec4 b,vec4 c,vec4 o,vec4 h){vec3 q=abs(vec3(dot(a,vec4(p,1.)),dot(b,vec4(p,1.)),dot(c,vec4(p,1.)))-o.xyz)-h.xyz+h.w;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-h.w;}
float sdf(vec3 p){float d=min(box(p,uHI[0],uHI[1],uHI[2],uHB[0],uHB[1]),box(p,uBI[0],uBI[1],uBI[2],uBB[0],uBB[1]));if(uXB[1].x>0.)d=min(d,box(p,uXI[0],uXI[1],uXI[2],uXB[0],uXB[1]));
 for(int i=0;i<NCAP;i++){if(uCA[i].w<=0.)continue;vec3 a=p-uCA[i].xyz,b=uCB[i].xyz-uCA[i].xyz;d=min(d,length(a-b*clamp(dot(a,b)/max(dot(b,b),1e-6),0.,1.))-uCA[i].w);}return d;}
#else
float sdf(vec3 p){return 1.;}
#endif
vec2 shade(vec3 p,vec3 n){float s=1.,o=0.;
#ifdef PROX
 vec3 q=p+n*.022;float t=.02;for(int i=0;i<9;i++){float h=sdf(q+uL*t);s=min(s,.5+.5*clamp(4.2*h/t,-1.,1.));t+=clamp(h,.018,.12);if(t>.75)break;}s=s*s*(3.-2.*s);
 for(int i=1;i<4;i++){float d=.035*float(i*i)*.62;vec3 e=p+n*d;o+=max(0.,d-min(sdf(e),e.y-uFloor))*(i==1?6.:i==2?4.:1.5);}
#endif
 return vec2(mix(1.,s,uSh),clamp(1.-o*uSh,.12,1.));}
`;
const DISC=`bool cutaway(float base,float row,float u){float k=base+floor(row)*2.+u;return k>uCutK.x;}
`;
const LIGHT=`uniform sampler2D tBake,tFib,tNap,tHalo;
const vec3 KEY=vec3(1.,.965,.90),AMB=vec3(.93,.95,1.),DARK=vec3(.0036,.0036,.0041);
vec3 tone(vec3 c){vec3 o=max(c-.72,0.);c=min(c,.72)+.28*(1.-exp(-o/.28));c+=vec3(.05,0.,.05)*o.g;
 return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
float win(vec3 p){return clamp(1.0+dot(p-vec3(0.,.5,0.),vec3(-.42,.42,.22)),.6,1.35);}
`;
// the two-ply strand, lit per pixel; geometry only carries the outline
const STRAND=`// a clean round edge: coverage of one pixel, no torn fringe. Fibres are drawn on their own (fins, hairs)
float edge(vec4 a){float e=abs(a.x)-(PC*abs(cos(a.y))+PR),w=max(fwidth(a.x),.002);return clamp(.5-e/w,0.,1.);}
vec3 strand(vec3 T,vec3 Ns,vec4 a,vec2 oc,vec3 alb0,vec2 sa2,vec3 P,float dz,float seed,float loose,vec3 Mn){
 vec3 S=normalize(cross(T,Ns)),N=cross(S,T),V=normalize(uEye-P);
 float v=a.x,ph=a.y;vec2 c=PC*vec2(cos(ph),sin(ph));
 float d1=v-c.x,d2=v+c.x,q1=PR*PR-d1*d1,q2=PR*PR-d2*d2,h1=c.y+sqrt(max(q1,0.)),h2=-c.y+sqrt(max(q2,0.));
 bool A=q2<=0.||(q1>0.&&h1>h2);float dx=(A?d1:d2)/PR;vec2 cc=A?c:-c;
 float both=step(0.,q1)*step(0.,q2),gap=abs(h1-h2),crease=mix(1.,smoothstep(-.05,.55,gap),both);
 dx=clamp(dx,-.995,.995);vec2 n2=vec2(dx,sqrt(1.-dx*dx));
 const float hx=TAU*R/PITCH;vec3 Tp=normalize(T+(S*-cc.y+N*cc.x)*hx),n=normalize(S*n2.x+N*n2.y);n=normalize(n-Tp*dot(n,Tp));vec3 B=cross(n,Tp);
 float al=asin(dx);vec2 uv=vec2(a.w*.36+(A?0.:.43)+seed,al*.1592*1.35+(A?.1:.63)+a.w*.045);
 vec4 fb=texture(tFib,uv);vec3 nb=normalize(n+(Tp*(fb.r-.5)*.8+B*(fb.g-.5)*1.7));
 vec2 nu=vec2(a.w*.62+.1*v,v*.21+a.w*.07+seed);float nap=texture(tNap,nu).r,nsh=texture(tNap,nu-vec2(dot(T,uL)*.016,dot(S,uL)*.022)).r;
 vec3 alb=alb0*mix(vec3(.80,.72,.72),vec3(1.12,1.22,1.22),fb.b)*(.90+.18*fb.a+.07*sin(seed*17.+a.w*1.3));
 nb=normalize(mix(nb,Mn,.30));
 float nl=dot(nb,uL),g=dot(normalize(mix(n,Mn,.45)),uL),dif=max(0.,(nl+.22)/1.22)*smoothstep(-.34,.38,g);
 dif*=mix(.72,1.,sqrt(max(0.,1.-pow(dot(Tp,uL),2.))));
 float micro=mix(.52,1.,smoothstep(.12,.62,fb.b));
 float past=step(PC*abs(cos(ph))+PR,abs(v)),rim0=mix(1.-.62*smoothstep(.55,1.0,abs(v)),1.,past);nap=max(nap,past*.75);float ao=(.05+.95*oc.x)*mix(.30,1.,crease)*micro*rim0,sh=oc.y*(.45+.55*smoothstep(.08,.42,oc.x))*mix(.42,1.,crease)*mix(.72,1.,micro)*mix(rim0,1.,.35);
 sh*=mix(.44,1.,smoothstep(-.10,.33,dz))*sa2.x;ao*=sa2.y;
 vec3 sa=pow(alb,vec3(1.35))*1.12,mb=max(vec3(ao),((ao*(2.04*alb-.33)-(4.80*alb-.64))*ao+(2.76*alb+.69))*ao);
 float w=win(P),up=.62+.38*nb.y+.18*dot(nb,V);
 vec3 col=DARK*.35*(1.-ao)+sa*AMB*mb*.21*up*w+alb*(KEY*dif*sh*1.30*w+alb*(.10*ao+.08*sh));
 float fr=1.-max(dot(nb,V),0.),rim=fr*fr*fr;col+=mix(alb,vec3(1.),.12)*rim*(.16*sh+.09*ao);
 col*=1.-.42*nsh*(1.-nap);
 vec3 fz=mix(alb,vec3(1.),.02)*1.28/max(.75,.8+.35*fb.b)*w*(AMB*(.10+.30*ao)*up+KEY*sh*max(0.,(g+.35)/1.35)*1.3);
 col=mix(col,fz,nap*mix(.70,1.,pow(1.-max(dot(n,V),0.),1.5)));
 float far=smoothstep(.30,1.1,fwidth(v));if(far>0.){float ml=max(0.,(dot(Mn,uL)+.25)/1.25);col=mix(col,sa*AMB*(.05+.13*sa2.y)*(.62+.38*Mn.y)*w+alb0*(KEY*ml*sa2.x*(.30+.70*oc.x)*.98*w+alb0*.05),far*.8);}
 return col;}
`;
const PROFILE=`float vmax(float ph){return PC*abs(cos(ph))+PR;}
`;
const STITCH=`uniform highp sampler2D tS,tI;uniform int uOff,uCh;
vec3 P0,U0,V0,N0,uh,vh;float g,kx,ky,wd,ht,K0,col,bpk,bw,pop,near,live;
int sid(int i){if(uOff>=0)return i+uOff;vec4 v=texelFetch(tI,ivec2(i%${IW},i/${IW}),0);return int(v[uCh]+.5);} // the CPU lists the stitches that can be seen
void fetch(int id){int y=id/${TW},x=(id-y*${TW})*${TPS};vec4 a=texelFetch(tS,ivec2(x,y),0),b=texelFetch(tS,ivec2(x+1,y),0),c=texelFetch(tS,ivec2(x+2,y),0),d=texelFetch(tS,ivec2(x+3,y),0);
 P0=a.xyz;K0=float(id);U0=b.xyz;V0=c.xyz;g=a.w;kx=b.w;ky=c.w;bpk=d.x;bw=d.y;col=d.z;near=d.w;live=clamp(1.-(uCut-K0)/max(uRowN,1.),0.,1.);live=live>0.?1.:0.;V0*=1.+.30*live;P0+=V0*.10*live;g*=1.+.06*live;
 wd=length(U0);ht=length(V0);uh=U0/wd;vh=V0/ht;N0=normalize(cross(uh,vh));
 float q=clamp((uCut-K0)/6.,0.,1.),e=q-1.;pop=q<=0.?0.:1.+2.9*e*e*e+1.9*e*e;}
vec3 lp(float t){float w=TAU*t,c1=cos(w),s1=sin(w),c2=c1*c1-s1*s1,s2=2.*s1*c1,c3=c2*c1-s2*s1,c4=c2*c2-s2*s2,s4=2.*s2*c2,c5=c4*c1-s4*s1,c6=c4*c2-s4*s2,s6=s4*c2+c4*s2;
 return vec3(t-.5+dot(AX,vec3(s2,s4,s6)),dot(AY,vec3(c1,c3,c5))/H,Z0+dot(AZ,vec3(c2,c4,c6)));}
vec3 nrm(vec3 q){return normalize(N0+uh*kx*q.x*wd+vh*ky*q.y*ht);}
vec3 place(vec3 q){float X=q.x*wd,Y=q.y*ht;return P0+(uh*X+vh*Y)*pop-N0*.5*(kx*X*X+ky*Y*Y)+nrm(q)*(q.z*g*pop+g*.8*(1.-pop));}
`;
export const stitchV=(NB,PX)=>HEAD(NB,PX)+BONES+STITCH+PROXY+PROFILE+`
uniform float uThin;out vec3 vT,vN,vP,vM;out vec4 vA;out vec4 vS;flat out vec4 vF;
void main(){fetch(sid(gl_InstanceID));float t=position.x;vec4 r0,r1,r2;bone(bpk,bw,r0,r1,r2);
 vec3 mn=normalize(XD(N0));vec3 c0=XP(P0);if(pop<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 const float e=.0125;vec3 q=lp(t),P=place(q),T=normalize(place(lp(t+e))-place(lp(t-e))),n=nrm(q);
 float ph=TAU*(fract(K0*(LEN/PITCH))+t*LEN/PITCH),r=R*g*pop*(1.+.05*sin((K0+t)*9.7)+.03*sin((K0+t)*23.))*(1.-TH*.8*pow(abs(cos(TAU*t))+1e-4,1.2));
 if(uOff<0){float tt=min(t,1.-t),c=1.-clamp(min((tt-.012)/.045,(.488-tt)/.045),0.,1.);r*=mix(.30,1.,sqrt(1.-c*c));} // both ends of a leg are rounded
 float v=position.y*1.12,h=position.z;
 vec3 Tw=normalize(XD(T)),nw=normalize(XD(n)),Pc=XP(P),V=normalize(uEye-Pc);vM=nw;nw=normalize(nw+V*1.6*smoothstep(.62,.0,dot(nw,V)));
 vec3 S=normalize(cross(Tw,nw)),N=cross(S,Tw);r*=.5*(length(r0.xyz)+1.);vec3 Pw=Pc+(S*v+N*h)*r;vN=nw;vT=Tw;vP=Pw;vA=vec4(v,ph,t,(K0*LEN)-floor(K0*LEN/300.)*300.+t*LEN);
 vec3 lu=normalize(XD(uh)),lv=normalize(XD(vh));float wb=dot(vec3(dot(uL,lu),dot(uL,lv),dot(uL,mn)),LB);
 vS=vec4(shade(c0+(Pw-c0)*.8,mn)*vec2(mix(.55,1.,near),near),q.z,live);
 vF=vec4(col,smoothstep(.1,.92,wb),fract(K0*.6180339),0.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(Pw,1.);}`;
export const stitchF=(NB,PX)=>HEAD(NB,PX)+LIGHT+STRAND+PROFILE+`
in vec3 vT,vN,vP,vM;in vec4 vA;in vec4 vS;flat in vec4 vF;out vec4 o;
void main(){float cov=edge(vA);if(cov<.04)discard;
 vec4 b=texture(tBake,vec2(vA.z,.5+.5*clamp(vA.x,-1.,1.)));vec2 oc=mix(b.rg,b.ba,vS.w);oc.y=mix(smoothstep(.02,.75,oc.x),oc.y,vF.y);oc.x=mix(oc.x,1.,.16);
 o=vec4(tone(strand(normalize(vT),normalize(vN),vA,oc,uPal[int(vF.x+.5)],vS.xy,vP,vS.z,vF.z,0.,normalize(vM))),cov);}`;

export const cordV=(NB,PX)=>HEAD(NB,PX)+BONES+PROXY+`uniform highp sampler2D tC;
out vec3 vT,vN,vP;out vec4 vA;out vec4 vS;flat out vec4 vF;
vec4 cf(int i){return texelFetch(tC,ivec2(i,gl_InstanceID),0);}
void main(){vec4 a=cf(0),b=cf(1),c=cf(2),d=cf(3),n0=cf(4),m=cf(5);float t=position.x;
 float pop=1.;if(n0.w>=0.){float q=clamp((uCut-n0.w)/5.,0.,1.),e=q-1.;pop=q<=0.?0.:1.+2.9*e*e*e+1.9*e*e;}
 if(a.w<=0.||pop<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 float t2=t*t,t3=t2*t;vec3 P=a.xyz*(2.*t3-3.*t2+1.)+c.xyz*(t3-2.*t2+t)+b.xyz*(3.*t2-2.*t3)+d.xyz*(t3-t2);
 vec3 T=a.xyz*(6.*t2-6.*t)+c.xyz*(3.*t2-4.*t+1.)+b.xyz*(6.*t-6.*t2)+d.xyz*(3.*t2-2.*t)+1e-6;
 vec4 r0,r1,r2;if(m.y<0.){r0=vec4(1,0,0,0);r1=vec4(0,1,0,0);r2=vec4(0,0,1,0);}else bone(m.y*65.,0.,r0,r1,r2);
 if(pop<1.)P=mix(b.xyz,P,pop);
 P=XP(P);T=normalize(XD(T));vec3 Mn=normalize(XD(n0.xyz)),V=normalize(uEye-P),S=normalize(cross(T,V)),N=cross(S,T);
 float r=mix(a.w,b.w,t*t*(3.-2.*t))*pop,fl=m.w;{float q=1.;if(mod(fl,2.)>=1.)q=min(q,t/.14);if(fl>=2.)q=min(q,(1.-t)/.14);q=1.-clamp(q,0.,1.);r*=max(.16,sqrt(1.-q*q));}
 float ph=c.w+d.w*t,v=position.y*1.12,h=position.z;
 vS=vec4(shade(P+Mn*r,Mn),1.,m.z);vec3 Pw=P+(S*v+N*h)*r;vN=N;vT=T;vP=Pw;vA=vec4(v,ph,t,ph*(PITCH/TAU));
 vF=vec4(m.x,Mn);gl_Position=projectionMatrix*modelViewMatrix*vec4(Pw,1.);}`;
// vS.w: how much the strand is sunk among its neighbours (0 a free yarn)
export const cordF=(NB,PX)=>HEAD(NB,PX)+LIGHT+STRAND+PROFILE+`
in vec3 vT,vN,vP;in vec4 vA;in vec4 vS;flat in vec4 vF;out vec4 o;
void main(){float cov=edge(vA);if(cov<.04)discard;vec3 T=normalize(vT),Ns=normalize(vN),Mn=normalize(vF.yzw);
 vec2 oc=vec2(.86-.42*vA.x*vA.x,1.);float dep=mix(1.,smoothstep(-.1,1.,vA.z),step(.5,vS.w));oc.x*=mix(1.,dep,min(1.,vS.w));oc.y*=mix(1.,.25+.75*dep,min(1.,vS.w));
 vec3 S=normalize(cross(T,Ns)),N=cross(S,T);float w=clamp(vA.x/.98,-1.,1.);oc.y*=smoothstep(-.4,.55,dot(S*w+N*sqrt(1.-w*w),uL));
 o=vec4(tone(strand(T,Ns,vA,oc,uPal[int(vF.x+.5)],vS.xy,vP,1.,vF.y,1.,normalize(mix(Ns,Mn,.35+.4*step(.5,vS.w))))),cov);}`;

// lining: a woolly ground of the yarn's own colour behind the stitches, so no gap is ever black; the purl side when one looks into an unfinished figure
export const coreV=(NB,PX)=>HEAD(NB,PX)+BONES+PROXY+`in vec3 aN;in vec4 aK,aB;out vec3 vN,vP;out vec4 vK;out vec4 vC;flat out float vI;
void main(){vec4 r0,r1,r2;bone(aB.x,aB.y,r0,r1,r2);vec3 P=XP(position);vN=normalize(XD(aN));vP=P;vK=aK;vI=aB.z;vC=vec4(0.,shade(P,vN),0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);}`;
export const coreF=(NB,PX)=>HEAD(NB,PX)+DISC+LIGHT+`in vec3 vN,vP;in vec4 vK;in vec4 vC;flat in float vI;out vec4 o;
void main(){if(cutaway(vK.x,vK.y,vK.z))discard;vec3 V=normalize(uEye-vP),n=normalize(vN),alb=uPal[int(vI+.5)];
 if(dot(n,V)>0.){vec4 f=texture(tFib,vec2(vK.z*vK.w*.12,vK.y*.10));o=vec4(tone(alb*mix(alb,vec3(1.),.35)*(.45+.6*f.b)*(AMB*.15*vC.z+KEY*.72*max(0.,dot(n,uL)+.25)*vC.y)),1.);return;}
 n=-n;float x=vK.z*vK.w*TAU,y=vK.y*TAU,r=floor(vK.y*2.);vec4 f0=texture(tFib,vec2(x*.021+y*.004,y*.013+x*.003));x+=(f0.b-.5)*1.5;float a=y*2.+1.6*cos(x)+(f0.b-.5)*1.6,bump=.5+.5*cos(a);vec3 up=normalize(vec3(0.,1.,0.)-n*n.y+1e-4),side=cross(up,n);
 n=normalize(n+up*sin(a)*.8+side*sin(x)*sin(a)*.4);vec4 fb=texture(tFib,vec2(x*.12,y*.06));
 float d=max(0.,dot(n,uL)+.25)*vC.y,ao=mix(.14,1.,bump*bump);
 o=vec4(tone(alb*(.65+.7*fb.b)*(AMB*.10*ao+KEY*d*ao*.42)),1.);}`;
// the wool halo: along the outline every stitch raises a small card of fine short fibres
export const finV=(NB,PX)=>HEAD(NB,PX)+BONES+STITCH+PROXY+`out vec4 vU;out vec3 vL;flat out float vC;
void main(){fetch(sid(gl_InstanceID));vec4 r0,r1,r2;bone(bpk,bw,r0,r1,r2);vec3 mn=normalize(XD(N0)),c0=XP(P0),V=normalize(uEye-c0);float nv=dot(mn,V);vec3 O=normalize(mn-V*nv+1e-5),A=cross(V,O);
 float h=fract(K0*.6180339),l=g*(.36+.24*h),u=position.x,y=position.y;vec3 P=c0+mn*g*.30+A*u*g*1.25+O*(y*l)+A*y*(h-.5)*g*.4;
 vec2 s=shade(c0,mn);vU=vec4(h*7.+u*.10,y,smoothstep(.52,.10,abs(nv))*step(1.,pop),s.y);float w=clamp(1.0+dot(P-vec3(0.,.5,0.),vec3(-.42,.42,.22)),.6,1.35);
 vL=vec3(max(0.,(dot(normalize(mn+O*.5),uL)+.5)/1.5)*s.x,w,u);vC=col;gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);}`;
export const finF=(NB,PX)=>HEAD(NB,PX)+LIGHT+`in vec4 vU;in vec3 vL;flat in float vC;uniform float uAmt;out vec4 o;
void main(){float y=max(vU.y,0.),t=texture(tHalo,vec2(vU.x,y)).r,a=smoothstep(.10,.60,t)*(1.-y*y)*vU.z*uAmt*smoothstep(1.,.45,abs(vL.z))*smoothstep(0.,.10,vU.y+.02);if(a<.004)discard;
 vec3 alb=mix(uPal[int(vC+.5)],vec3(1.),.05);o=vec4(tone(alb*vL.y*(AMB*.20*vU.w+KEY*vL.x*1.02))*a,a);}`;
// single stray hairs
export const hairV=(NB,PX)=>HEAD(NB,PX)+BONES+STITCH+PROXY+`uniform float uVH;out vec4 vU;out vec3 vL;flat out float vC;
float hs(float a){return fract(sin(a*78.233+3.1)*43758.5453);}
void main(){fetch(sid(gl_InstanceID));float a=hs(K0+.1+float(gl_InstanceID)*.37),b=hs(K0*1.7+float(gl_InstanceID)),c=hs(K0*2.3+float(gl_InstanceID)*.7),d=hs(K0*3.1+float(gl_InstanceID)*1.3);
 vec4 r0,r1,r2;bone(bpk,bw,r0,r1,r2);float t=a<.5?mix(.12,.4,a*2.):mix(.6,.88,a*2.-1.);vec3 q=lp(t),mn=normalize(XD(N0)),base=place(q)+N0*R*g*.7;vec3 c0=XP(base),V=normalize(uEye-c0);
 if(pop<.99||dot(mn,V)<-.45){gl_Position=vec4(2.,2.,2.,1.);return;}
 float an=TAU*b,l=g*mix(.45,1.5,c*c*c),u=position.x;vec3 dr=normalize(uh*cos(an)+vh*sin(an)+N0*mix(.15,1.1,d)),sd=normalize(cross(dr,N0));
 float cu=sin(u*(2.+3.*d)+a*6.)-sin(a*6.);vec3 p=base+dr*l*u+sd*cu*l*.22-N0*u*u*l*.22;
 vec3 P=XP(p),D=XD(normalize(dr+sd*cos(u*(2.+3.*d)+a*6.)*.5)),S=normalize(cross(D,V));vec4 cp=projectionMatrix*modelViewMatrix*vec4(P,1.);
 float px=cp.w/(projectionMatrix[1][1]*uVH*.5*length(modelViewMatrix[0].xyz)),wd2=g*.012*(1.-.5*u),W=max(wd2,px*.6);P+=S*W*position.y;
 vec2 s=shade(c0,mn);vU=vec4(u,min(1.,wd2/px*1.1)*mix(.45,1.,d),s);vL=vec3(max(0.,(dot(mn,uL)+.45)/1.45),win0(P),0.);vC=col;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);}`.replace('win0(P)','clamp(1.0+dot(P-vec3(0.,.5,0.),vec3(-.42,.42,.22)),.6,1.35)');
export const hairF=(NB,PX)=>HEAD(NB,PX)+LIGHT+`in vec4 vU;in vec3 vL;flat in float vC;out vec4 o;
void main(){vec3 alb=mix(uPal[int(vC+.5)],vec3(1.),.06);vec3 c=alb*vL.y*(AMB*.24*vU.w+KEY*vL.x*vU.z*1.15);float a=vU.y*(1.-vU.x*vU.x)*smoothstep(0.,.1,vU.x)*(vC<.5?.5:.9);o=vec4(tone(c)*a,a);}`;
// a plane that only receives the soft shadow: the floor, or a wall of cloth behind him
export const groundV=(NB,PX)=>HEAD(NB,PX)+`uniform mat4 projectionMatrix,modelViewMatrix;uniform mat4 uPM;in vec3 position;out vec3 vP;out vec2 vQ;void main(){vQ=position.xy;vP=(uPM*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const groundF=(NB,PX)=>HEAD(NB,PX)+PROXY+`in vec3 vP;in vec2 vQ;out vec4 o;uniform float uDark;uniform mat4 uPM;
void main(){vec3 n=normalize(uPM[2].xyz);float s=1.,t=.01;for(int i=0;i<16;i++){float h=sdf(vP+uL*t);s=min(s,.5+.5*clamp(3.4*h/t,-1.,1.));t+=clamp(h,.012,.10);if(t>1.1)break;}s=s*s*(3.-2.*s);
 float a=0.;for(int i=1;i<5;i++){float d=.03*float(i*i);a+=max(0.,d-sdf(vP+n*d))*(3.2/float(i));}a=clamp(a,0.,1.);
 float al=1.-(1.-.62*(1.-s))*(1.-.85*a);float e=1.-smoothstep(.6,1.05,length(vQ));al*=e*uDark*uSh;
 al+=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)*.02*step(.004,al);o=vec4(0.,0.,0.,al);}`;
// fluffy pompom: nested shells, every strand of cut yarn is a column through them
export const pomV=(NB,PX)=>HEAD(NB,PX)+BONES+PROXY+`uniform vec4 uPom;uniform float uBone,uPC,uKey,uNL;out vec3 vD,vN,vP;out vec2 vS;flat out float vH;
void main(){vec4 r0,r1,r2;bone(uBone*65.,0.,r0,r1,r2);float h=(float(gl_InstanceID)+.5)/uNL;vH=h;float q=clamp((uCut-uKey)/40.,0.,1.);q=1.-pow(1.-q,3.);
 vec3 d=normalize(position);vD=d;float b=.5+.5*sin(d.x*4.1+1.)*sin(d.y*3.7+2.)*sin(d.z*4.3);vec3 P=XP(uPom.xyz+(d*uPom.w*mix(.42,1.02+.14*b,h)-vec3(0.,.05*h*h*uPom.w,0.))*q);vN=normalize(XD(d));vP=P;vS=shade(P,vN);
 gl_Position=q<=0.?vec4(2.,2.,2.,1.):projectionMatrix*modelViewMatrix*vec4(P,1.);}`;
export const pomF=(NB,PX)=>HEAD(NB,PX)+LIGHT+`in vec3 vD,vN,vP;in vec2 vS;flat in float vH;uniform float uPC,uFreq;out vec4 o;
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
void main(){vec3 d=normalize(vD),b=h3(floor(d*3.1+7.))-.5;d=normalize(d+(sin(d.yzx*9.+2.)*.055+sin(d.zxy*21.)*.035)*vH);vec3 p=d*uFreq,ip=floor(p-.5);float best=9.;vec3 id=vec3(0.),dv=vec3(0.);
 for(int i=0;i<8;i++){vec3 c=ip+vec3(i&1,(i>>1)&1,i>>2),j=h3(c+17.),q=c+.5+(j-.5)*.75;q=normalize(q)*uFreq;float e=length(p-q);if(e<best){best=e;id=j;dv=p-q;}}
 float len=.66+.42*id.x,r=.66*sqrt(max(0.,1.-pow(min(vH/len,1.),3.))),w=max(fwidth(best),.02);if(vH<.12)r=2.;float cov=clamp((r-best)/w+.5,0.,1.)*step(vH,len+.06);if(cov<.05)discard;
 vec3 n=normalize(vN+dv*.75),V=normalize(uEye-vP),alb=uPal[int(uPC+.5)]*(.86+.30*id.y);float dp=smoothstep(.1,1.,vH),ao=mix(.10,1.,dp*dp),g=dot(vN,uL);
 float dif=max(0.,(dot(n,uL)+.35)/1.35)*smoothstep(-.6,.4,g)*mix(.25,1.,dp),fr=1.-max(dot(normalize(vN),V),0.),wn=win(vP);
 vec3 c=pow(alb,vec3(1.25))*AMB*.24*ao*(.65+.35*n.y)*vS.y*wn+alb*KEY*dif*1.12*vS.x*wn+alb*alb*.08*dp+mix(alb,vec3(1.),.1)*fr*fr*fr*.12*ao;
 o=vec4(tone(c),cov);}`;
// knitting needles: polished, not wool
export const stickV=()=>HEAD(1,0)+`uniform mat4 projectionMatrix,modelViewMatrix;uniform vec3 uA,uZ;uniform float uW;in vec3 position,normal;in float aC;out vec3 vN,vP;flat out float vC;
void main(){vec3 d=uZ-uA,y=normalize(d),x=normalize(cross(y,abs(y.z)<.9?vec3(0.,0.,1.):vec3(1.,0.,0.))),z=cross(x,y);vP=uA+d*position.y+(x*position.x+z*position.z)*uW;vN=x*normal.x+y*normal.y+z*normal.z;vC=aC;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const stickF=()=>HEAD(1,0)+LIGHT+`in vec3 vN,vP;flat in float vC;out vec4 o;void main(){vec3 n=normalize(vN),V=normalize(uEye-vP),h=normalize(uL+V),a=uPal[int(vC+.5)];float d=max(0.,(dot(n,uL)+.15)/1.15),f=pow(1.-max(dot(n,V),0.),4.);
 vec3 r=reflect(-V,n);float sky=smoothstep(-.1,.9,r.y)*.5+smoothstep(.72,.80,dot(r,normalize(vec3(-.6,.45,.6))))*.55;o=vec4(tone(a*(AMB*.10*(.6+.4*n.y)+KEY*d*.95)+vec3(.05+.5*f)*sky+KEY*pow(max(dot(n,h),0.),60.)*.7),1.);}`;
// the ball of yarn: turns are strands laid on a sphere, the core below shows older turns
export const turnV=()=>HEAD(1,0)+BONES+PROXY+`uniform highp sampler2D tT;uniform float uYr,uR;uniform vec4 uTop;out vec3 vT,vN,vP;out vec4 vA;out vec4 vS;flat out vec4 vF;
void main(){vec4 a=texelFetch(tT,ivec2(0,gl_InstanceID),0),b=texelFetch(tT,ivec2(1,gl_InstanceID),0),c=texelFetch(tT,ivec2(2,gl_InstanceID),0);if(b.w<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 // a: axis, offset; b: start direction, angle; c: radius, phase, colour, depth
 vec3 ax=a.xyz,u=b.xyz,w=cross(ax,u);float t=position.x*b.w,rr=sqrt(max(c.x*c.x-a.w*a.w,1e-6));vec3 d=u*cos(t)+w*sin(t),P=ax*a.w+d*rr,T=w*cos(t)-u*sin(t),n=normalize(P);
 vec3 V=normalize(uEye-P),nb=normalize(n+V*1.4*smoothstep(.55,.0,dot(n,V))),S=normalize(cross(T,nb)),N=cross(S,T);float r=uYr;{float q=clamp((b.w-t)*rr/(r*2.),0.,1.);q=1.-q;r*=max(.2,sqrt(1.-q*q));}
 float v=position.y*1.12,L=t*rr/uYr,ph=c.y+TAU*L/5.04;vec3 Pw=P+(S*v+N*position.z)*r;vN=N;vT=T;vP=Pw;vA=vec4(v,ph,position.x,ph*(PITCH/TAU));float ct=1.-uTop.w*exp(-dot(P/uR-uTop.xyz,P/uR-uTop.xyz)*5.);vS=vec4(mix(.45,1.,ct)*mix(.35,1.,smoothstep(-.5,.45,dot(n,uL))),(.55+.45*c.w)*ct*(.72+.28*n.y),1.,.12+.3*(1.-c.w));vF=vec4(c.z,n);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(Pw,1.);}`;
export const ballV=()=>HEAD(1,0)+`uniform mat4 projectionMatrix,modelViewMatrix;uniform float uR,uYr;in vec3 position;out vec3 vP,vD;void main(){vD=position;vP=position*(uR-uYr*1.9);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
export const ballF=()=>HEAD(1,0)+LIGHT+STRAND+`in vec3 vP,vD;uniform float uR,uYr;uniform vec4 uG[10];uniform float uBC;uniform vec4 uTop;out vec4 o;
void main(){vec3 d=normalize(vD);float R2=uR-uYr*1.9,s=0.;vec3 ax=vec3(0.,1.,0.);float dep=1.;for(int i=0;i<10;i++){float k=dot(d,uG[i].xyz);if(abs(k)<uG[i].w){ax=uG[i].xyz;s=k;dep=smoothstep(uG[i].w,uG[i].w-.10,abs(k));}}
 float q=asin(clamp(s,-1.,1.))*R2/(uYr*1.92),id=floor(q),v=(fract(q)-.5)*2.;vec3 T=normalize(cross(ax,d));vec3 rf=normalize(cross(ax,abs(ax.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.)));float an=atan(dot(d,cross(ax,rf)),dot(d,rf)),L=an*R2*sqrt(max(1.-s*s,.01))/uYr;
 float ph=TAU*L/5.04+id*2.4;vec2 oc=vec2(.62-.42*v*v,1.)*mix(.55,1.,dep);vec3 S=normalize(cross(T,d)),N=d;float w=clamp(v,-1.,1.);oc.y*=smoothstep(-.4,.55,dot(S*w+N*sqrt(1.-w*w),uL));
 o=vec4(tone(strand(T,d,vec4(v*.98,ph,.5,ph*(PITCH/TAU)),oc,uPal[int(uBC+.5)],vec2(mix(.35,1.,smoothstep(-.5,.45,dot(d,uL))),.8*(.72+.28*d.y))*(1.-uTop.w*exp(-dot(d-uTop.xyz,d-uTop.xyz)*5.)),vP,1.,fract(id*.37),1.,d)),1.);}`;
// fibres round the ball
export const ringV=()=>HEAD(1,0)+`uniform mat4 projectionMatrix,modelViewMatrix;uniform float uR,uYr;in vec3 position;out vec3 vU;
void main(){vec3 V=normalize(uEye),x=normalize(cross(vec3(.01,1.,.02),V)),y=cross(V,x);float D=length(uEye),a=position.x*TAU,s=uR/D,c=sqrt(max(0.,1.-s*s));vec3 d=x*cos(a)+y*sin(a),P=V*uR*s+d*(uR*c-uYr*2.7+position.y*uYr*3.4);
 vU=vec3(position.x*max(3.,floor(uR/uYr*.6))+.3,position.y,max(0.,(dot(d,uL)+.6)/1.6));gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);}`;
export const ringF=()=>HEAD(1,0)+LIGHT+`in vec3 vU;uniform float uBC;out vec4 o;void main(){float t=texture(tHalo,vU.xy).r,y=vU.y,a=smoothstep(.12,.6,t)*(1.-y*y)*.55*smoothstep(0.,.06,y);vec3 alb=mix(uPal[int(uBC+.5)],vec3(1.),.05);o=vec4(tone(alb*(AMB*.18+KEY*vU.z*1.0))*a,a);}`;
