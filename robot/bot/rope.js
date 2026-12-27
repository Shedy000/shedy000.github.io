// Free yarn: a hanging two-ply rope with a travelling bump, and the wound ball.
import {COL,clamp,mix,norm,sub,cross,dot,TAU} from './figure.js';
import * as SH from './yarn-shaders.js';
export const colour=(c,d='lime')=>typeof c==='number'?c:COL[c]??COL[d];
const cat=(p,i,f)=>{const a=p[Math.max(0,i-1)],b=p[i],c=p[Math.min(p.length-1,i+1)],d=p[Math.min(p.length-1,i+2)];return b.map((x,k)=>x+.5*f*(c[k]-a[k]+f*(2*a[k]-5*x+4*c[k]-d[k]+f*(3*(x-c[k])+d[k]-a[k]))))};
// just unravelled yarn keeps the waves of its loops: amp height, wl length of one wave, n points per wave
export function crimp(p,amp,wl,n=5,fade=0){if(p.length<2)return p;let len=0;const cum=[0];for(let i=1;i<p.length;i++)cum.push(len+=Math.hypot(...sub(p[i],p[i-1])));
 const m=Math.max(4,Math.min(170,Math.round(len/wl*n))),out=[];let j=1,N=[0,0,1];
 for(let i=0;i<=m;i++){const s=len*i/m;while(j<p.length-1&&cum[j]<s)j++;const f=clamp((s-cum[j-1])/Math.max(1e-9,cum[j]-cum[j-1]),0,1),q=cat(p,j-1,f),T=norm(sub(p[j],p[j-1]));N=norm(N.map((x,k)=>x-T[k]*dot(N,T)));const S=cross(T,N),a=TAU*s/wl,k=amp*Math.min(1,(s/wl)*(fade?1.2:.8)+.05)*(.75+.35*Math.sin(s/wl*1.7+1));
  out.push(q.map((x,c)=>x+S[c]*k*Math.sin(a)+N[c]*k*.55*Math.sin(a*2+.6)))}
 return out}

export function makeRope(kit,{color='lime',thickness=.025,crimp:cr=0,segments}={}){
 const{THREE,phone}=kit,V3=THREE.Vector3,F=kit.frame(1),n=segments||(phone?26:44),C=kit.cords(F,1,false,n+28,kit.LT,phone?kit.X3:kit.X4),g=F.group;F.U.uFloor.value=-1e5;g.matrixAutoUpdate=false;
 const col=colour(color),up=new V3(0,1,0),a=new V3(),b=new V3(),pm=new V3(),v=new V3(),sd=new V3(1,0,0);let pts=null,slack=.04,on=false,bt=null,bs=1,t=0,first=true;
 const m1=new V3(),v1=new V3(),m2=new V3(),v2=new V3(),pa=new V3(),pb=new V3(),x=[];
 const A=(o,w)=>w.isVector3?o.copy(w):o.set(...w);
 const api={mesh:g,group:g,thickness,tension:0,crimp:cr,color:col,
  // (points) or (from, to, slack): slack is the spare length, .04 = 4 % longer than the straight line; world coordinates
  set(p,q,s){if(Array.isArray(p)&&(Array.isArray(p[0])||p[0]?.isVector3)){pts=p.map(w=>w.isVector3?w.toArray():w);on=true;return api}
   pts=null;A(a,p);A(b,q);if(s!=null)slack=s;if(!on||first){pa.copy(a);pb.copy(b);first=false;m1.set(0,0,0);v1.copy(m1);m2.copy(m1);v2.copy(m1)}on=true;return api},
  // a thick place running along the yarn: 0 at from, 1 at to; null takes it away
  bump(p,s=1){bt=p;bs=s;return api},
  pluck(k=.2){v1.y-=k*a.distanceTo(b)*5;return api},
  still(){m1.set(0,0,0);v1.copy(m1);m2.copy(m1);v2.copy(m1);pa.copy(a);pb.copy(b);return api},
  hide(){on=false;g.visible=false;return api},
  // a point of the drawn yarn, 0..1
  at(q,o=new V3()){if(x.length<2)return o.copy(a);const i=clamp(q,0,1)*(x.length-1),k=Math.min(x.length-2,Math.floor(i));return o.set(...cat(x,k,i-k))},
  update(dt=0){g.visible=on;if(!on)return;dt=Math.min(dt,.05);t+=dt;g.parent?.updateWorldMatrix(true,false);if(g.parent)g.matrix.copy(g.parent.matrixWorld).invert();g.matrixWorldNeedsUpdate=true;const r=api.thickness/2;let p;x.length=0;
   if(pts){p=pts;for(const q of p)x.push([...q])}
   else{const D=Math.max(1e-4,a.distanceTo(b));
    // two modes of swing, pushed by the ends: 0.8 Hz, damping .25
    if(dt>0){v.copy(a).add(b).sub(pa).sub(pb).multiplyScalar(.5);m1.addScaledVector(v,-.75);v.copy(b).sub(pb).sub(a).add(pa).multiplyScalar(.5);m2.addScaledVector(v,-.4);const loose=mix(.25,1,clamp(slack*8,0,1));
     for(const[m,vv,f]of[[m1,v1,.8/Math.sqrt(loose)],[m2,v2,1.5/Math.sqrt(loose)]]){const w=TAU*f,h=dt/3;for(let i=0;i<3;i++){vv.addScaledVector(m,-w*w*h).multiplyScalar(Math.exp(-2*.25*w*h));m.addScaledVector(vv,h)}const mx=D*.30*loose,l=m.length();if(l>mx){m.multiplyScalar(mx/l);vv.multiplyScalar(.7)}}}
    pa.copy(a);pb.copy(b);const sag=D*Math.sqrt(Math.max(0,slack)*.375),L=D*(1+Math.max(0,slack)),tr=api.tension*r*.5;v.copy(b).sub(a).normalize();sd.crossVectors(v,up);if(sd.lengthSq()<1e-4)sd.set(1,0,0);sd.normalize();
    for(let i=0;i<=n;i++){const q=i/n,s1=Math.sin(Math.PI*q),s2=Math.sin(TAU*q),e=[0,0,0],tz=tr*s1*Math.sin(t*63+q*11);
     e[0]=mix(a.x,b.x,q)+m1.x*s1+m2.x*s2+sd.x*tz;e[1]=mix(a.y,b.y,q)-sag*4*q*(1-q)+m1.y*s1+m2.y*s2+tz;e[2]=mix(a.z,b.z,q)+m1.z*s1+m2.z*s2+sd.z*tz;x.push(e)}
    p=x;if(api.crimp>0)p=crimp(x,r*1.5*api.crimp,r*12,4)}
   let len=0;for(let i=1;i<p.length;i++)len+=Math.hypot(...sub(p[i],p[i-1]));const w=Math.max(r*4.2/Math.max(len,1e-4),1.7/p.length),R=bt==null?r:q=>r*(1+1.75*bs*Math.exp(-(((q-bt)/w)**2)));
   C.n=0;const ov=p.length-1>C.max?p.filter((_,i)=>i%Math.ceil(p.length/C.max)===0):p;kit.path(C,ov,R,api.color,{ns:[0,1,0],caps:3});C.flush()}};
 g.visible=false;C.mesh.visible=true;return api}

export function makeBall(kit,{color='lime',thickness=.025,radius=.12}={}){
 const{THREE,phone}=kit,V3=THREE.Vector3,F=kit.frame(1),group=new THREE.Group(),g=F.group;group.add(g);const col=colour(color),r=thickness/2,M=phone?24:34,B=5;F.U.uFloor.value=-1e5;
 const uR={value:radius},uTop={value:new THREE.Vector4(0,1,0,0)},tq=new THREE.Quaternion(),seg=[...Array((phone?26:40)+1).keys()].map(i=>i/(phone?26:40)),d=new Float32Array(M*12),tT=kit.ft(d,3,M),gt=kit.inst(kit.rail(seg,phone?kit.X3:kit.X4));gt.instanceCount=M;
 F.add(gt,SH.turnV(),SH.cordF(1,false),{tT:{value:tT},uYr:{value:r},uR,uTop},kit.solid);
 const h=n=>{const s=Math.sin(n*91.7+2.3)*43758.5453;return s-Math.floor(s)},axis=k=>{const z=2*h(k*3+1)-1,a=TAU*(k*.381966+.17*h(k*3+2)),q=Math.sqrt(1-z*z);return[q*Math.cos(a),z,q*Math.sin(a)]};
 const uG={value:Array.from({length:10},(_,i)=>new THREE.Vector4(...axis(i+50),[2,.80,.74,.66,.62,.56,.52,.46,.42,.38][i]))};
 F.add(new THREE.IcosahedronGeometry(1,phone?3:5),SH.ballV(),SH.ballF(),{uR,uYr:{value:r},uG,uBC:{value:col},uTop},{side:THREE.FrontSide},-.05);
 // soft fibres along the outline
 {const p=[],ix=[],K=phone?40:64;for(let i=0;i<=K;i++)p.push(i/K,0,0,i/K,1,0);for(let i=0;i<K;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));q.setIndex(ix);F.add(q,SH.ringV(),SH.ringF(),{uR,uYr:{value:r},uBC:{value:col}},kit.over,2)}
 const c=new V3(),t=new V3(),n=new V3(),q=new THREE.Quaternion();let target=radius,R=0,ang=0,dir=0,last=0;
 function lay(){uR.value=R;const k=R/r,turns=Math.max(2.2,2.1*Math.pow(Math.max(0,k-2),1.2)),top=Math.floor(turns);last=top;
  for(let s=0;s<M;s++){const i=top-s,o=s*12;if(i<0){d[o+7]=0;continue}const b=Math.floor(i/B),j=i-b*B-(B-1)/2,ax=axis(b),rf=norm(cross(ax,Math.abs(ax[1])<.9?[0,1,0]:[1,0,0])),a0=TAU*h(i*7+5),bn=cross(ax,rf),u=rf.map((x,m)=>x*Math.cos(a0)+bn[m]*Math.sin(a0)),age=(turns-i)/B;
   const rho=Math.max(r*.5,R-r*(1+.30*Math.min(age,4)+Math.max(0,s-(M-4))*.4)),off=clamp(j*2.02*r,-rho*.86,rho*.86);d.set([...ax,off,...u,(s===0?Math.max(.02,turns-top):1)*TAU*1.02,rho,(i*2.17)%TAU,col,clamp(1-age*.13,.35,1)],o)}
  tT.needsUpdate=true}
 const api={group,color:col,thickness,
  get r(){return R},
  // wished radius; the ball gets there by winding. now=true jumps
  radius(v,now){target=Math.max(r*2.6,v);if(now){R=target;lay()}return api},
  // rolling angle; yaw: which way the top goes, 0 = to the right (+x) for growing angles
  spin(a,yaw=0){ang=a;dir=yaw;g.quaternion.setFromAxisAngle(n.set(-Math.sin(yaw),0,-Math.cos(yaw)),a);return api},
  get angle(){return ang},
  // somebody stands on it: the top gets darker, 0..1
  contact(k=1){uTop.value.w=k*.75;return api},
  // where the free yarn leaves the ball: tangent point towards a world point, over the top (side 1) or below (-1); without one, the top
  yarnPoint(to,o=new V3(),side=1){group.updateWorldMatrix(true,false);group.getWorldPosition(c);const s=group.matrixWorld.getMaxScaleOnAxis(),L=(R-r)*s;if(!to)return o.copy(c).add(n.set(0,L*side,0));
   t.copy(to.isVector3?to:n.set(...to)).sub(c);const D=t.length();if(D<=L*1.01)return o.copy(c).addScaledVector(t,L/Math.max(D,1e-5));t.divideScalar(D);n.set(0,side,0).addScaledVector(t,-side*t.y);if(n.lengthSq()<1e-5)n.set(1,0,0);n.normalize();const cs=L/D;return o.copy(c).addScaledVector(t,L*cs).addScaledVector(n,L*Math.sqrt(1-cs*cs))},
  get top(){return new V3(0,R,0)},
  update(dt=0){const p=R;R=R===0?target:R+(target-R)*(1-Math.exp(-dt*9));if(Math.abs(target-R)<1e-5)R=target;if(R!==p)lay();n.set(0,1,0).applyQuaternion(tq.copy(g.quaternion).invert());uTop.value.x=n.x;uTop.value.y=n.y;uTop.value.z=n.z}};
 api.radius(radius,true);return api}
