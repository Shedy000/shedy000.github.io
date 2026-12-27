import {K} from './knit-data.js';
const f=v=>{const s=String(v);return /[.e]/.test(s)?s:s+'.'},v3=a=>`vec3(${a.map(f).join(',')})`;
export const MAXD=6,MAXS=10;
export const PITCH=1.32,PC=.315,PR=.695,FREE_M=40;
export const COMMON=`precision highp float;precision highp int;precision highp sampler2D;
#define PI 3.14159265
const float H=${f(K.H)},R=${f(K.R)},LEN=${f(K.Len)},PITCH=${f(PITCH)},PC=${f(PC)},PR=${f(PR)},TH=${f(K.TH)};
const vec3 AX=${v3(K.ax)},AY=${v3(K.ay)},AZ=${v3(K.az)};const float Z0=${f(K.z0)};
const vec3 L=${v3(K.L)};
uniform float uC,uX0,uX1,uY0,uF,uEnd,uPx,uRows;
uniform mat4 projectionMatrix,modelViewMatrix;
uniform vec4 uTug;
uniform vec4 uDp[${MAXD}];uniform vec3 uDv[${MAXD}];uniform int uDn; // dents: x,y,1/r2 and the push
vec3 give(vec2 p){vec2 d=p-uTug.xy;vec3 w=vec3(uTug.zw*exp(-dot(d,d)*.16),0.);
 for(int i=0;i<uDn;i++){d=p-uDp[i].xy;w+=uDv[i]*exp(-dot(d,d)*uDp[i].z);}return w;}
uniform vec4 uSa[${MAXS}];uniform vec2 uSb[${MAXS}];uniform int uSn;uniform vec4 uSx; // soft shadows thrown on the wool: segment, radius, strength
float shade(vec3 p){if(p.x<uSx.x||p.y<uSx.y||p.x>uSx.z||p.y>uSx.w)return 1.;float k=1.;for(int i=0;i<uSn;i++){vec2 a=uSa[i].xy,b=uSa[i].zw-a,q=p.xy-a;float d=length(q-b*clamp(dot(q,b)/max(dot(b,b),1e-5),0.,1.))/uSb[i].x;k*=1.-uSb[i].y*(1.-smoothstep(.2,1.4,d));}return mix(k,1.,smoothstep(.75,1.3,p.z));}
`;
export const CURVE=`uniform sampler2D tFree;uniform highp usampler2D tPat;uniform float uK0,uPhF,uPop,uTaper;
in vec3 position;
vec3 warp(vec2 p){
 vec3 w=vec3(sin(p.x*1.31+p.y*2.17+.5)+.8*sin(-2.3*p.x+1.7*p.y+2.)+.5*sin(4.1*p.x+3.3*p.y),
             sin(p.x*2.03-p.y*1.27+1.1)+.8*sin(1.6*p.x+2.9*p.y+4.)+.5*sin(-3.7*p.x+3.9*p.y),
             sin(p.x*1.7+p.y*1.1+3.)+sin(-1.2*p.x+2.3*p.y))*vec3(.021,.017,.02);
 return w+give(p);}
// r: colour before, g: colour after, b: how far the change is
uniform float uDye;float dye(float k){return uDye*smoothstep(1.,3.6,uF-k);} // the loose yarn runs into lime behind the cloth
uvec4 cell(float k){float RL=uC+1.,r=floor(k/RL);return texelFetch(tPat,ivec2(int(k-r*RL+.5),int(r)),0);}
float popf(float b){return smoothstep(0.,.16,b)*(1.-smoothstep(.10,.80,b))*1.22-.16*smoothstep(.45,.72,b)*(1.-smoothstep(.72,1.,b));}
vec3 knit(float s){
 float RL=uC+1.,r=floor(s/RL),q=s-r*RL,dir=mod(r,2.)<.5?-1.:1.,xs=dir<0.?uX1:uX0,y=uY0-r*H,a=dir;vec2 B,T;
 if(q<=uC){B=vec2(xs+dir*q,y);T=vec2(dir,0.);}
 else{float g=PI*(q-uC);B=vec2(xs+dir*uC,y-H*.5)+H*.5*vec2(dir*sin(g),cos(g));T=vec2(dir*cos(g),-sin(g));a=dir*cos(g);}
 float w=2.*PI*fract(s),c1=cos(w),s1=sin(w),c2=c1*c1-s1*s1,s2=2.*s1*c1,c3=c2*c1-s2*s1,c4=c2*c2-s2*s2,s4=2.*s2*c2,c5=c4*c1-s4*s1,c6=c4*c2-s4*s2,s6=s4*c2+c4*s2;
 float ox=dot(AX,vec3(s2,s4,s6)),oy=dot(AY,vec3(c1,c3,c5)),oz=Z0+dot(AZ,vec3(c2,c4,c6));
 vec3 p=vec3(B+T*ox*abs(a)+vec2(-T.y,T.x)*oy*a,oz*abs(a));
 if(uPop>0.&&q<uC){float t=fract(s),b=float(cell(floor(s)).b)/255.;if(b>0.){float g=popf(b)*smoothstep(0.,.17,.5-abs(t-.5));vec2 c=vec2(xs+dir*(floor(q)+.5),y);p.xy=c+(p.xy-c)*(1.-.34*g);p.z+=.30*g;}}
 return p+warp(p.xy);}
vec3 curve(float s){
 if(s>=uF)return knit(s);
 float g=(uF-s)*${FREE_M}.;int i=int(g);return mix(texelFetch(tFree,ivec2(i,0),0).xyz,texelFetch(tFree,ivec2(i+1,0),0).xyz,g-float(i));}
void frame(float s,out vec3 P,out vec3 T,out vec3 S,out vec3 N){
 const float e=.0125;P=curve(s);T=normalize(curve(s+e)-curve(s-e));S=normalize(vec3(T.y,-T.x,0.));N=cross(S,T);}
float phase(float k,float t){
 if(k+t>=uF)return 6.2831853*(fract(k*(LEN/PITCH))+t*LEN/PITCH);
 float g=(uF-max(k+t,uEnd))*40.;int i=int(g);return uPhF-6.2831853/PITCH*mix(texelFetch(tFree,ivec2(i,0),0).w,texelFetch(tFree,ivec2(i+1,0),0).w,g-float(i));} // loose yarn twists by its true length
float vmax(float ph){return PC*abs(cos(ph))+PR;}
float prof(float v,float ph){vec2 c=PC*vec2(cos(ph),sin(ph));float a=PR*PR-(v-c.x)*(v-c.x),b=PR*PR-(v+c.x)*(v+c.x);
 return max(a>=0.?c.y+sqrt(a):-1.,b>=0.?-c.y+sqrt(b):-1.);}
float rad(float s){float r=R*(1.+.045*sin(s*9.7+1.)+.04*sin(s*4.3)+.03*sin(s*23.));r*=1.-TH*pow(abs(cos(6.2831853*s))+1e-4,1.2)*(1.-smoothstep(0.,.7,uF-s));return r*mix(1.,.42+.58*smoothstep(0.,.10,s-uEnd),uTaper);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float patt(float k){if(k<0.)return 1.;uvec4 c=cell(k);return float(c.b>77u?c.g:c.r);}
// x: row parity, y: 1 when the row above this loop is gone, z: 1 when this bit is free yarn
vec3 state(float k,float t){
 if(k<0.)return vec3(0.,1.,1.);
 float RL=uC+1.,r=floor(k/RL),q=k-r*RL,above=(r-1.)*RL+(uC-1.-q);
 float z=smoothstep(0.,1.6,uF-(k+t)),e=abs(t-.5);if(q>uC-.5)z=max(z,.85*smoothstep(.5,.42,e));if(r>uRows-1.5)z=max(z,.8*smoothstep(.27,.42,e)); // selvedge and cast-on row lie open
 return vec3(mod(r,2.),r<.5?1.:smoothstep(-.2,1.4,uF-above),z);}
`;
export const LIGHT=`uniform sampler2D tBake,tFib,tHalo,tNap;uniform vec2 uV;
float window(vec2 p){vec2 q=p/uV;return clamp(1.0-.72*dot(q,vec2(.72,-.69)),.55,1.32);} // one window, upper left

// Godfather: graphite wool, lime #c8f560 letter, ground #0b0b0c
const vec3 RED=vec3(.046,.046,.053),PINK=vec3(.60,.93,.115),DARK=vec3(.0036,.0036,.0041),WHITE=vec3(.80,.80,.745);
vec3 pal(float i){return mix(mix(RED,PINK,clamp(i,0.,1.)),WHITE,clamp(i-1.,0.,1.));} // 0 graphite, 1 lime, 2 off-white
const vec3 KEY=vec3(1.,.965,.90),AMB=vec3(.93,.95,1.);
vec2 occ(vec3 st,float t,float v){vec2 uv=st.x<.5?vec2(1.-t,.5-.5*v):vec2(t,.5+.5*v);vec4 b=texture(tBake,uv);return mix(mix(b.rg,b.ba,st.y),vec2(.8-.42*v*v,1.),st.z);}
vec3 tone(vec3 c){ // straight up to .72, soft shoulder; the overflow warms the highlight instead of clipping
 vec3 o=max(c-.72,0.);c=min(c,.72)+.28*(1.-exp(-o/.28));c+=vec3(.05,0.,.05)*o.g;
 return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
`;
export const YARN_V=COMMON+CURVE+`
out vec3 vT;out vec4 vA;flat out vec3 vCol;flat out vec2 vNew;out vec3 vSt;out vec3 vW;out float vSh; // the soft shadows are counted per vertex: they are wider than a loop's triangles
void main(){
 float k=uK0+float(gl_InstanceID),t=position.x,s=max(k+t,uEnd);vec3 P,T,S,N;frame(s,P,T,S,N);
 float ph=phase(k,t),vm=vmax(ph),v=position.y*vm,h=prof(position.y*vm*.9995,ph)-position.z*.55,r=rad(s);
 P+=(S*v+N*h)*r;vT=T;vA=vec4(v,ph,t,s*LEN);vSt=state(k,t);vW=P;vSh=uSn>0?shade(P):1.;
 vCol=vec3(1.);vNew=vec2(1.,0.);if(k>=0.){uvec4 a=cell(k),b=cell(max(k-1.,0.)),c=cell(k+1.);vCol=vec3(k<.5?1.:float(b.b>150u||b.b==0u?b.g:b.r),float(a.b==0u?a.g:a.r),float(c.b>0u?c.r:c.g));vNew=vec2(a.g,float(a.b)/150.);vCol=mix(vCol,vec3(1.),vec3(dye(k-1.),dye(k),dye(k+1.)));}
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);}`;
export const YARN_F=COMMON+LIGHT+`
in vec3 vT;in vec4 vA;flat in vec3 vCol;flat in vec2 vNew;in vec3 vSt;in vec3 vW;in float vSh;out vec4 o;
void main(){
 vec3 T=normalize(vT),S=normalize(vec3(T.y,-T.x,0.)),N=cross(S,T);
 float v=vA.x,ph=vA.y,t=vA.z;vec2 c=PC*vec2(cos(ph),sin(ph));
 float d1=v-c.x,d2=v+c.x,q1=PR*PR-d1*d1,q2=PR*PR-d2*d2,h1=c.y+sqrt(max(q1,0.)),h2=-c.y+sqrt(max(q2,0.));
 bool A=q2<=0.||(q1>0.&&h1>h2);float dx=(A?d1:d2)/PR;vec2 cc=A?c:-c;
 float both=step(0.,q1)*step(0.,q2),gap=abs(h1-h2),crease=mix(1.,smoothstep(-.06,.42,gap),both);
 dx=clamp(dx,-.995,.995);vec2 n2=vec2(dx,sqrt(1.-dx*dx));
 const float hx=6.2831853*R/PITCH;vec3 Tp=normalize(T+(S*-cc.y+N*cc.x)*hx);
 vec3 n=normalize(S*n2.x+N*n2.y);n=normalize(n-Tp*dot(n,Tp));vec3 B=cross(n,Tp);
 float al=asin(dx);vec2 uv=vec2(vA.w*.36+(A?0.:.43),al*.1592*1.35+(A?.1:.63)+vA.w*.045);
 vec4 fb=texture(tFib,uv);
 vec3 nb=normalize(n+(Tp*(fb.r-.5)*.8+B*(fb.g-.5)*1.7));
 vec2 oc=occ(vSt,t,v);
 {float w=clamp(v/.98,-1.,1.);oc.y*=mix(1.,.10+.90*smoothstep(-.25,.62,dot(S*w+N*sqrt(1.-w*w),L)),vSt.z);} // the loose yarn shades itself
 vec2 nu=vec2(vA.w*.62+.1*v,v*.21+vA.w*.07+(vSt.x+.3)*.37);float nap=texture(tNap,nu).r;
 float nsh=texture(tNap,nu-vec2(dot(T,L)*.016,dot(S,L)*.022)).r; // the same stray fibres, shifted along the light: their shadow
 float ph2=fb.b,var=fb.a;
 // colour: one pattern pixel per loop, change of yarn hidden behind the neck of the loop
 float j=(ph2-.5)*.16;vec3 own=pal(vCol.y);if(vNew.y>0.)own=mix(own,pal(vNew.x),smoothstep(-.04,.04,vNew.y*1.2-.1-t+j)); // the new yarn is drawn through the loop
 vec3 alb=mix(mix(pal(vCol.x),own,smoothstep(-.05,.05,t+j)),pal(vCol.z),smoothstep(.95,1.05,t+j));
 alb*=mix(vec3(.80,.70,.70),vec3(1.12,1.25,1.25),ph2)*(.88+.18*var+.08*sin(vCol.y+vA.w*1.7+vW.y*2.3));
 float nl=dot(nb,L),g=dot(n,L);
 float dif=max(0.,(nl+.20)/1.20);dif*=smoothstep(-.3,.35,g);
 float sinT=sqrt(max(0.,1.-pow(dot(Tp,L),2.)));dif*=mix(.72,1.,sinT);
 float micro=mix(.52,1.,smoothstep(.12,.62,ph2));
 float ao=(.05+.95*oc.x)*mix(.46,1.,crease)*micro,sh=oc.y*(.45+.55*smoothstep(.08,.42,oc.x))*mix(.58,1.,crease)*mix(.8,1.,micro);
 sh*=mix(mix(.30,1.,smoothstep(-.10,.33,vW.z)),1.,max(vSt.y*smoothstep(.25,.4,.5-abs(t-.5)),vSt.z)); // deeper parts sit in the shade of the face
 float shd=vSh;sh*=shd;ao*=mix(.55,1.,shd);
 // coloured multi-bounce: wool scatters its own colour into the gaps
 vec3 sa=pow(alb,vec3(1.35))*1.12;vec3 mb=max(vec3(ao),((ao*(2.04*alb-.33)-(4.80*alb-.64))*ao+(2.76*alb+.69))*ao);
 float win=window(vW.xy);vec3 col=DARK*.35*(1.-ao)+sa*AMB*mb*.20*win+alb*(KEY*dif*sh*1.46*win+0.+alb*(.10*ao+.08*sh));
 col+=alb*alb*.13*win*vSt.z*(1.-smoothstep(-.2,.5,g)); // light that comes through the loose yarn
 float rim=pow(1.-max(nb.z,0.),3.);col+=mix(alb,vec3(1.),.10)*rim*(.16*sh+.05*ao);
 // nap: short stray fibres standing off the surface, brighter and softer than what is below, thicker at grazing view
 col*=1.-.42*nsh*(1.-nap);
 vec3 fz=mix(alb,vec3(1.),.02)*1.28/max(.75,.8+.35*ph2)*win*(AMB*(.10+.28*ao)+KEY*sh*max(0.,(g+.35)/1.35)*1.3);
 col=mix(col,fz,nap*mix(.62,1.,pow(1.-n.z,1.5)));
 o=vec4(tone(col),1.);}`;
export const HALO_V=COMMON+CURVE+`out vec2 vU;out vec3 vL;flat out float vP;out vec3 vSt;out vec3 vX;out float vSh;
void main(){float k=uK0+float(gl_InstanceID),t=position.x,s=max(k+t,uEnd);vec3 P,T,S,N;frame(s,P,T,S,N);
 float ph=phase(k,t),sd=position.y,v=vmax(ph)-.24+position.z*.8,r=rad(s);P+=(S*sd*v+N*.10)*r;
 vU=vec2(s*LEN*.36+sd*.27,position.z);vL=vec3(t,sd*.93,max(0.,dot(S*sd*.8+N*.6,L)+.3));vP=mix(patt(k),1.,dye(k));vSt=state(k,t);vX=P;vSh=uSn>0?mix(.35,1.,shade(P)):1.;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);}`;
export const HALO_F=COMMON+LIGHT+`in vec2 vU;in vec3 vL;flat in float vP;in vec3 vSt;in vec3 vX;in float vSh;out vec4 o;
void main(){float a=texture(tHalo,vU).r;vec2 oc=occ(vSt,vL.x,vL.y);vec3 alb=pal(vP);
 float op=max(vSt.y*smoothstep(.12,.4,.5-abs(vL.x-.5)),vSt.z);vec3 c=alb*(.015+.34*oc.x*oc.x+oc.y*vL.z*.85);a*=mix(.8,.55,op)*smoothstep(0.,.34,vU.y);o=vec4(tone(c*window(vX.xy)*vSh)*a,a);}`;
export const HAIR_V=COMMON+CURVE+`in vec2 aH;out vec3 vX;out vec2 vU;out vec3 vL;flat out float vP;out vec3 vSt;out float vSh;
void main(){float k=uK0+float(gl_InstanceID),id=aH.x,u=position.x;vec2 hk=vec2(mod(k,977.)+id*37.7,id*13.1+3.);
 float a=hash(hk),b=hash(hk+7.3),c=hash(hk+13.7),d=hash(hk+29.1),e=hash(hk+41.9);
 float len=mix(.12,.55,c*c*c),beta=(b-.5)*2.;beta=beta*abs(beta)*1.25;float sg=d<.5?-1.:1.;
 float s=k+a+sg*u*len*cos(beta)/LEN;s=clamp(s,uEnd,k+2.);vec3 P,T,S,N;frame(s,P,T,S,N);
 float ph=phase(k,s-k),vm=vmax(ph),v0=(e*2.-1.)*.96*vmax(phase(k,a));
 float curl=sin(u*(2.+4.*d)+a*6.)-sin(a*6.);float v=v0+(u*len*sin(beta)+curl*.045)/R,r=rad(s);
 float w=clamp(abs(v)/vm,0.,1.),h=mix(prof(clamp(v,-vm*.99,vm*.99),ph),.1,smoothstep(.93,1.25,abs(v)/vm))+.03+.30*u*(1.-.5*u)*b;
 vec2 dr=normalize(T.xy*sg*cos(beta)+S.xy*(sin(beta)+curl*.12)+1e-4);
 float wd=.0034*(1.-.55*u),px=uPx*.75,W=max(wd,px);
 P+=(S*v+N*h)*r;P.xy+=vec2(-dr.y,dr.x)*W*position.y;
 vU=vec2(u,min(1.,wd/px)*mix(.45,1.,e));vL=vec3(clamp(s-k,0.,1.),clamp(v,-.95,.95),max(0.,dot(normalize(S*v+N*.8),L)+.35));vP=mix(patt(k),1.,dye(k));vSt=state(k,s-k);vX=P;vSh=uSn>0?mix(.35,1.,shade(P)):1.;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);}`;
export const HAIR_F=COMMON+LIGHT+`in vec2 vU;in vec3 vL;flat in float vP;in vec3 vSt;in vec3 vX;in float vSh;out vec4 o;
void main(){vec2 oc=occ(vSt,vL.x,vL.y);vec3 alb=pal(vP);alb=mix(alb,vec3(1.),.05);
 vec3 c=alb*(.05+.40*oc.x+oc.y*vL.z*1.1);float a=vU.y*(1.-vU.x*vU.x)*smoothstep(0.,.08,vU.x);o=vec4(tone(c*window(vX.xy)*vSh)*a,a);}`;
// shadow of the loose yarn: a chain of soft dots, so tight bends never fold over themselves
export const SHAD_V=COMMON+CURVE+`uniform vec3 uTop;out vec4 vS;
void main(){float s=clamp(uK0+float(gl_InstanceID)+position.x,uEnd,uF);vec3 P=curve(s);
 float top=uTop.y+H*(1.-smoothstep(-.3,.3,(P.x-uTop.x)*uTop.z)),on=1.-smoothstep(-.1,.7,P.y-top);
 float zr=mix(-.35,.2,on),hh=max(0.,P.z-zr);P.xy-=L.xy/L.z*hh*.75;P.xy+=position.yz*R*(1.5+.6*hh);P.z=zr;
 vS=vec4(position.yz,smoothstep(.4,2.4,uF-s)*step(uEnd+.001,s)*mix(.05,.13,on),on);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);vec4 q=projectionMatrix*modelViewMatrix*vec4(P.xy,.75,1.);gl_Position.z=q.z/q.w*gl_Position.w;}`;
export const SHAD_F=COMMON+`in vec4 vS;out vec4 o;void main(){float a=max(0.,1.-dot(vS.xy,vS.xy));a=a*a*vS.z;o=vec4(1.-a*mix(vec3(.95),vec3(.80,.70,.74),vS.w),1.);}`;
// the dark ground fills the open loops of the live edge too, so nothing behind the cloth shines through them
export const GND_V=COMMON+`in vec3 position;out vec2 vP;void main(){vec3 c=inverse(modelViewMatrix)[3].xyz;vP=mix(position.xy,c.xy,.45/max(1.,c.z+.62));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const GND_F=COMMON+LIGHT+`uniform vec3 uTop;uniform float uBot;in vec2 vP;out vec4 o;
void main(){vec2 p=vP-give(vP).xy;float top=uTop.y+H*(1.-smoothstep(-.5,.5,(p.x-uTop.x)*uTop.z)),d=p.y-top;
 float a=mix(.22,1.,1.-.75*exp(-max(d+.15,0.)*1.5));if(d<-.15)a=mix(a,.22,1.-exp((d+.15)*3.));
 vec2 q=vP/uV;float g=1.25-.55*dot(q-vec2(-.5,.5),vec2(.5,-.5))*1.4;
 vec3 c=tone(DARK*a*g);float hole=1.-smoothstep(.16,.36,abs(fract(p.x-uX0)-.5)),lim=mix(-.5,.02,hole),al=1.-smoothstep(lim-.1,lim+.08,d);al*=smoothstep(0.,.5,vP.x-uX0-.1)*smoothstep(0.,.5,uX1-.1-vP.x)*smoothstep(-.1,.5,vP.y-uBot);float n=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));o=vec4(max(c+(n-.5)/255.,0.)*al,al);}`;
// frayed tip: fibres that go on where the ply opens
export const TIP_V=COMMON+`uniform vec3 uTipP,uTipT;uniform float uTipC,uK0;in vec3 position;in vec2 aH;out vec2 vU;flat out float vP;out vec3 vX;out float vN;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){float id=aH.x,u=position.x;vec2 h=vec2(id*3.7+1.,id*1.9+5.);float a=hash(h),b=hash(h+3.1),c=hash(h+8.3),d=hash(h+14.7);
 vec3 T=normalize(uTipT),S=normalize(vec3(T.y,-T.x,1e-4)),N=cross(S,T);float an=6.2831853*a,rr=R*.62*sqrt(b);vec3 o=S*cos(an)+N*sin(an);
 float wisp=step(id,15.5),len=mix(mix(.35,1.05,c),mix(.45,.95,c*c),wisp),spread=mix(.62,.34,wisp)*(.35+b);
 vec3 p=uTipP-T*.34+o*rr*(1.-.25*u*u)+T*len*u+o*spread*len*u*u*.8+S*(sin(u*(2.5+3.*d)+an)-sin(an))*.085*len*u;p.y-=.16*len*u*u;
 vec2 dr=normalize(T.xy+o.xy*spread*u+1e-4);float wd=mix(.0085,.040,wisp)*(1.-.92*u)*(1.+.4*wisp*u),px=uPx*.75,W=max(wd,px);
 p.xy+=vec2(-dr.y,dr.x)*W*position.y;p.z+=.05*wisp;vN=position.y*wisp;vU=vec2(u,min(1.,wd/px));vP=uTipC;vX=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
export const TIP_F=COMMON+LIGHT+`in vec2 vU;flat in float vP;in vec3 vX;in float vN;out vec4 o;
void main(){vec3 alb=pal(vP);float fb=texture(tFib,vec2(vU.x*.3+vX.x*.05,vN*.12+vX.y*.3)).b;
 vec3 c=alb*(.36+.62*(.55-.45*vN)*(.55+.7*fb));float a=vU.y*(1.-smoothstep(.55,1.,vU.x))*smoothstep(0.,.12,vU.x);o=vec4(tone(c*window(vX.xy)*1.15)*a,a);}`;
