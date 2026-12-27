// Services: he knits a tower under himself, one storey for each service, and never takes one apart.
//   wide stage: the storeys stand on each other. He sits on the live edge and rides up; to show a lower storey he hops
//               onto the yarn that hangs down to the ball and slides along it, then climbs back
//   strip (h < 300, phones): the same three storeys side by side, one in view, he hops from one to the next
// The page says which service is meant: class "active" on #svc li (pin, scrolling or a hovered row).
const clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const KINDS=['bubble','calendar','browser'],KNIT=1.55,ROPE=.905,RZ=.055,BALL=[.31,.272,.238,.205];

export default async function(ctx,root){
 const{THREE,world:W,calm,pointer,bus}=ctx,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(20,1,1,40);
 const st=KINDS.map(k=>W.prop(k)),ball=W.ball({radius:BALL[0]}),yarn=W.rope({segments:54}),strand=W.rope({segments:12});
 for(const p of st){p.loose=false;p.knit(0);scene.add(p.group)}scene.add(ball.group,yarn.mesh,strand.mesh);
 const F=W.kit.frame(1),needles=[0,1].map(()=>W.kit.stick(F,{r:.0112}));scene.add(F.group);
 // a pool of window light on the floor, dark under the ball
 const uBall={value:new THREE.Vector4(0,0,.3,1)},uPool={value:new THREE.Vector4(0,0,1.5,1)};
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{uBall,uPool},
  vertexShader:`uniform mat4 projectionMatrix,viewMatrix;uniform vec4 uPool;in vec3 position;out vec2 p;void main(){p=position.xz*vec2(4.6,4.6)*uPool.z+uPool.xy;gl_Position=projectionMatrix*viewMatrix*vec4(p.x,-.002,p.y,1.);}`,
  fragmentShader:`precision highp float;uniform vec4 uBall,uPool;in vec2 p;out vec4 o;void main(){vec2 q=(p-uPool.xy-vec2(-.1,.15))/uPool.z*vec2(1.15,1.);float a=exp(-dot(q,q)*1.9)*.55*uPool.w;vec2 b=(p-uBall.xy-vec2(.05,.03)*uBall.z)/uBall.z;float s=exp(-dot(b,b)*1.5)*uBall.w;
   float n=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));o=vec4(vec3(.205,.205,.220)*a*(1.-s),1.-(1.-a)*(1.-.75*s))+vec4((n-.5)/200.*step(.01,a));o.a=clamp(o.a,0.,1.);}`}));
 floor.renderOrder=-5;floor.frustumCulled=false;scene.add(floor);

 /* ---------- places ---------- */
 const H=st.map(p=>p.height),X=[0,0,0],Y=[0,0,0];let w=1,h=1,strip=false,gap=2.5,half=1.5;
 let done=0,q=0,want=0,at=0;           // finished storeys, the share of the next one, the wanted one, the one he belongs to
 let R=null,loc='top',act=null,ts=1,sits=false,rest=0,patted=-1,lastT=-1,first=true,shown=false,alone=0;
 const pos=V(),tmp=V(),tmp2=V(),camAt=V(0,.8,0);let y=0,vy=0,K=200,camV=V(),vK=0,shift=0,placed=false;
 let inHand=0,taut=0,fly=0,bx=1.22,br=BALL[0],ang=0,drop=null,busy=0,odd=false,look=0;
 const height=k=>k<done?H[k]:k===done&&q>0?st[k].topY(q):0;
 const top=()=>strip?at:Math.max(0,q>0&&done<3?done:done-1);          // the storey he sits on
 const seat=(o=V())=>{const k=top();return o.set(X[k],Y[k]+height(k),-.02)};
 const tierY=k=>k===0?.02:Y[k]+H[k]/2-.42;
 const rows=[...document.querySelectorAll('#svc li')];
 const asked=()=>{const i=rows.findIndex(r=>r.classList.contains('active'));if(i>=0)want=i};
 bus?.on('service:hover',({i})=>{if(i<done)st[i].glow(1);busy=0});

 /* ---------- poses ---------- */
 const beat=()=>4.6*Math.min(1.5,rate()),rate=()=>1+1.3*Math.max(0,want-done)+(Math.abs(ctx.scroll.v)>2600?1:0);
 const knitting=()=>{sits=height(top())>.24||(strip?q===0&&at<done:done>0&&q===0);R?.play('knit',{...(sits?{seat:0}:{}),beat:beat(),yarn:false,glance:false})};
 const sit=()=>{sits=height(top())>.1;R?.play(sits?'sit':'idle',sits?{seat:0}:{});rest=0};
 const run=(dur,f,end)=>{act={t:0,dur,f,end};f(0)};
 // stands up, crouches, flies, lands: the gesture gives the body, this gives the way
 function hop(to,{high=.22,base='idle',opts={},land,late='',lateOpts}={}){const a=pos.clone(),b=V();ts=strip?1.75:1.5;R.play(base,opts);R.play('jump',{height:high});let sent=false;
  run(.84,k=>{const t=k*.84,u=clamp((t-.30)/.52,0,1);to(b);pos.lerpVectors(a,b,u);if(late&&!sent&&u>.55){sent=true;R.play(late,lateOpts)}},()=>{ts=1;land?.()})}
 const take=then=>{if(inHand>.98)return then();run(.20,()=>{inHand=Math.min(1,inHand+.12)},then)};

 /* ---------- what to do next ---------- */
 function decide(){
  const need=want>=done&&done<3;
  if(strip){
   if(need){for(let k=done;k<want;k++)if(k!==at){st[k].knit(1);done=k+1}
    if(at!==done)return take(()=>jumpTo(done));return take(startKnit)}
   if(at!==want)return take(()=>jumpTo(want));return}
  if(loc!=='top')return;
  if(need){if(done===0&&!(ctx.rect(root).top<ctx.rect(root).vh*.46))return;return take(startKnit)}
  if(want<done-1)downTheYarn()}
 function jumpTo(k){at=k;patted=k<done?patted:-1;hop(o=>o.set(X[k],height(k),-.02),{high:k<done?.27:.20,base:'knit',opts:{beat:.6,yarn:false,glance:false},land(){k<done?settle():knitting()}})}
 function startKnit(){knitting();run(1e9,()=>{},null);act.knit=true}
 function settle(){sit();const k=top();if(k<done){R?.play('pat');patted=k;run(.42,(u,dt)=>{if(!act.hit&&act.t>.2){act.hit=true;st[k].glow(1)}});act.pat=true}}
 function downTheYarn(){const E=()=>Y[done-1]+H[done-1]-.56;hop(o=>o.set(ROPE,E(),RZ),{high:.16,late:'climb',lateOpts:{speed:0,yaw:-1.14,ease:.22},land(){loc='rope';y=pos.y;vy=0}})}
 function alongTheYarn(dt){const E=Y[done-1]+H[done-1]-.56,up=want>=done-1,g=up?E:tierY(want),v=up?1.7:2.3,d=g-y,s=clamp(d*9,-v,v);vy+=(s-vy)*(1-Math.exp(-dt*14));y+=vy*dt;pos.set(ROPE,y,RZ);
  R.set({speed:Math.abs(vy)<.05?0:vy>0?vy*2.1:vy*.9});
  if(Math.abs(d)<.02&&Math.abs(vy)<.35){if(up){hop(seat,{high:.42,late:'idle',lateOpts:{},land(){loc='top';sit()}});return}
   if(want===0&&loc==='rope'){loc='floor';ts=1.15;const a=pos.clone();R.play('idle',{ease:.30});run(.34,k=>{pos.lerpVectors(a,tmp.set(1.20,0,.13),ss(0,1,k))},()=>{ts=1;R.play('pat',{side:'R'});st[0].glow(1);loc='floor'})}
   else if(patted!==10+want){patted=10+want;st[want].glow(1);R.play('nod')}}
  else if(Math.abs(d)>.1)patted=-1}
 function offTheFloor(){const a=pos.clone();R.play('climb',{speed:0,yaw:-1.14,ease:.26});run(.30,k=>{pos.lerpVectors(a,tmp.set(ROPE,.02,RZ),ss(0,1,k))},()=>{loc='rope';y=.02;vy=0})}

 // everything at once in the state the page asks for: after a jump of the page, on a new size, in the still picture
 function snap(all){act=null;ts=1;drop=null;q=0;if(all||want>0)done=Math.max(done,Math.min(3,all?3:want+1));st.forEach((p,k)=>p.knit(k<done?1:0));at=strip?(calm?2:want):0;loc='top';inHand=done?0:1;taut=0;placed=false;patted=top();if(R){seat(pos);sit();bodyless()}br=BALL[done];ball.radius(br,true);bx=ballX()}
 const bodyless=()=>{R.ground.visible=false;wallOn(false);R.wall.plane.makeScale(.52,.36,1).setPosition(0,-.25,.142)},wallOn=v=>{R.wall.visible=v};
 const ballX=()=>strip?X[at]+1.17:1.21,ballZ=()=>strip?-.45:-.30;

 /* ---------- yarn ---------- */
 const P=[];const lerp3=(a,b,k)=>a.map((x,i)=>mix(x,b[i],k));
 function lines(dt){
  const k=top(),x0=X[k],hh=Y[k]+height(k),B=tmp2;ball.group.position.set(bx,br+(drop?drop.y:0),ballZ());ball.group.updateMatrixWorld(true);
  const n1=[x0+.50,hh+.055,.045],free=[[x0+.475,hh-.11,.128],[x0+.50,hh+.018,.115],[x0+.565,hh+.070,.02],[x0+.68,hh+.024,.060]];let A=free;
  if(R&&inHand>0){const L=R.hand('L',V()),T=R.tip(V()),e=ss(0,1,inHand),far=Math.min(1,Math.abs(pos.x-x0)*1.2);
   const G=[[T.x-.02,T.y+.012,T.z-.01],[L.x,L.y+.01,L.z+.012],[mix(L.x,x0+.62,.45),Math.max(hh+.055,mix(L.y,hh,.62)-.03),.19],[x0+.69,hh+.024,.085]];A=G.map((g,i)=>lerp3(free[i],g,e))}
  P.length=0;for(const a of A)P.push(a);
  P.push([x0+.80,hh+.012,.050],[x0+.842,hh-.045,.050]);const C=P[P.length-1];
  tmp.set(C[0]+.05,Math.max(hh*.6,.35),.03);ball.yarnPoint(tmp,B);const N=16,fl=.0125;
  // loose: a slack line to the ball. taut: straight down, he hangs on it
  for(let i=1;i<=N;i++){const u=i/N,s=.10*Math.max(0,1-hh)+.03,a=[mix(C[0],B.x,Math.pow(u,1.7)),mix(C[1],B.y,u)-s*4*u*(1-u),mix(C[2],B.z,u*u)];let b=a;
   if(taut>.001){const m=.74;if(u<m){const v=u/m;b=[mix(C[0],ROPE,ss(0,.18,v)),mix(C[1],.20,v),RZ]}else{const v=(u-m)/(1-m),e=1-v;b=[e*e*ROPE+2*e*v*ROPE+v*v*B.x,e*e*.20+2*e*v*(-.10)+v*v*B.y,e*e*RZ+2*e*v*-.1+v*v*B.z]}}
   const c=lerp3(a,b,taut);c[1]=Math.max(fl,c[1]);P.push(c)}
  if(fly>0&&R){const L=R.hand('L',V()),n=P.length-1,e=ss(0,1,fly);for(let i=0;i<=n;i++){const u=i/n;P[i]=lerp3(P[i],[mix(L.x,B.x,u),Math.max(fl,mix(L.y,B.y,u)-.30*4*u*(1-u)),mix(L.z,B.z,u)],e)}}
  yarn.set(P);yarn.update(dt);
  // from the needles down to the live edge, between his knees
  if(R&&act?.knit){const T=R.tip(V()),g=Math.sin(lastT*TAU*.9);strand.set([[T.x+.012,T.y-.01,T.z-.02],[T.x+.03+.02*g,mix(T.y,hh,.42),.275],[T.x+.02*g,hh+.05,.215],[T.x-.03+.03*g,hh-.012,.118]]);strand.update(dt)}else strand.hide();
  // his needles wait in the wool while his hands are free
  const own=R&&R.base==='knit',on=(done>0||q>0)&&!own;for(const s of[0,1]){if(!on&&!(inHand<1&&!own)){needles[s].hide();continue}
   let a=[x0+.545+s*.075,hh+.235-s*.02,.03+s*.05],b=[x0+.515+s*.03,hh-.09,.012];if(R&&inHand>0){const L=R.hand(s?'R':'L',V()),T=R.tip(V()),e=ss(0,1,inHand),c=[T.x+(s?.05:-.05),T.y+.03,T.z+(s?.016:-.006)],l=[L.x,L.y,L.z],d=c.map((x,i)=>x-l[i]),n=Math.hypot(...d);a=lerp3(a,l.map((x,i)=>x-d[i]/n*.11),e);b=lerp3(b,c,e)}
   needles[s].set(a,b)}
 }
 const TAU=Math.PI*2;

 /* ---------- camera: a little low, a little from the side, and it follows ---------- */
 function view(dt){
  const r=ctx.rect(root),k=top();let cx,cy,want_K,sy=0;
  const fl=R&&act&&!act.knit&&!act.pat&&!act.fall;if(strip){cx=calm?.22:half>=2.72?gap+.19:fl?pos.x+clamp(X[at]-pos.x,-.55,.55):X[at];want_K=(h-9)/(fl?1.88:1.60);if(calm)want_K=Math.min(want_K,w/(gap*2+2.5));cy=(h/2-4)/(placed&&dt?K:want_K)}
  else{const tall=Math.max(Y[k]+height(k),done?Y[done-1]+H[done-1]:0),yt=tall+.93,see=calm?h:mix(clamp(r.vh-r.top,Math.min(h,360),h),h,ss(.75,1.3,tall));
   want_K=Math.min(w/mix(2.56,2.70,clamp(done-1+(done?q:0),0,1)),(see-46)/(yt+.16),380);cx=.30;cy=yt/2-.02;sy=(h-see)/2}
  if(!placed||dt===0){camAt.set(cx,cy,0);K=want_K;camV.set(0,0,0);vK=0;shift=sy;placed=true}
  else{const f=Math.min(strip?20:4.6,.6/Math.max(dt,.004));camV.x+=((cx-camAt.x)*f*f-2*f*camV.x)*dt;camAt.x+=camV.x*dt;camV.y+=((cy-camAt.y)*f*f-2*f*camV.y)*dt;camAt.y+=camV.y*dt;if(strip){camAt.y=cy;camV.y=0}vK+=((want_K-K)*f*f-2*f*vK)*dt;K+=vK*dt;shift+=(sy-shift)*(1-Math.exp(-dt*16))}
  const D=9.5,az=strip?-.06:-.17,ey=strip?camAt.y+.35:Math.max(.42,camAt.y-.62);
  camera.aspect=w/h;camera.fov=2*Math.atan(h/2/(K*D))*180/Math.PI;camera.position.set(camAt.x+Math.sin(az)*D,ey,Math.cos(az)*D);camera.lookAt(camAt);
  camera.setViewOffset(w,h,0,shift,w,h);camera.updateMatrixWorld();
  const px=K*ctx.dpr();if(R)R.lod(px);st.forEach((p,i)=>{p.lod(px*1.6);if(strip)p.group.visible=(i<done||(i===done&&q>0))&&Math.abs(X[i]-camAt.x)*K<w/2+K});
 }
 const gaze=t=>{if(!R)return;if(act?.knit||act)return R.look(null);
  if(loc==='rope'){return R.look(camera.position)}
  const r=ctx.rect(root),live=performance.now()-pointer.at<(pointer.touch?1500:5000);
  if(live){const X0=pointer.x-r.left,Y0=pointer.y-r.top;R.look(tmp.set(camAt.x+(X0-w/2)/K,camAt.y-(Y0-h/2+shift)/K,2.4))}
  else if(rest<1.4)R.look(tmp.set(pos.x-.3,pos.y-.5,1.2));else if(rest<3)R.look(camera.position);else R.look(null)};

 const api={scene,camera,
  layout(W0,H0){w=W0;h=H0;strip=h<300;half=w/2/((h-9)/1.60);gap=calm?1.78:half<2.72?Math.max(2.6,half+.94):Math.min(2.5,half-1.27); // tablets see all three at once
   for(let k=0;k<3;k++){X[k]=strip?(calm?k-1:k)*gap:0;Y[k]=strip?0:H.slice(0,k).reduce((a,b)=>a+b,0);st[k].group.position.set(X[k],Y[k],0);st[k].ground.visible=strip||k===0}
   asked();if(calm)snap(true);else snap(false);view(0)},
  update(dt,t){
   const jumped=lastT<0||t-lastT>.35;lastT=t;asked();if(R&&R.group.parent!==scene){R=null;act=null}if(jumped)snap(false);
   if(R){alone=0;if(act){const a=act;a.t+=dt*ts;const k=clamp(a.t/a.dur,0,1);a.f(k,dt);if(k>=1&&act===a){act=null;a.end?.()}}
    else if(loc==='floor'){if(want!==0)offTheFloor()}else if(loc==='rope')alongTheYarn(dt);else decide()}
   else if(want>=done&&done<3&&(alone+=dt)>1.2&&want>0)q=Math.min(1,q+dt*2);
   // the storey grows under him
   if(act?.knit||(!R&&q>0)){if(act?.knit)q=q+dt*rate()/KNIT;st[done].knit(ss(0,1,clamp(q,0,1))*.25+clamp(q,0,1)*.75);
    if(R&&!sits&&height(done)>.30)knitting();else if(R)R.set({beat:beat()});
    if(q>=1){st[done].knit(1);st[done].glow(1);done++;q=0;act=null;if(R)(want>=done&&done<3)?0:settle()}}
   if(R&&act?.knit){seat(pos);pos.y+=.013*Math.abs(Math.sin(q*7*Math.PI))}else if(R&&loc==='top'&&!act)seat(pos);
   if(R&&!act?.out){const hands=act?.knit||R.base==='knit';if(!hands&&!act)inHand=Math.max(0,inHand-dt/.24);else if(hands)inHand=1}
   taut+=((loc!=='top'||(act&&R?.base==='climb')?1:0)-taut)*(1-Math.exp(-dt*12));if(taut<.002)taut=0;if(fly>0&&!act?.fall)fly=Math.max(0,fly-dt/.35);
   // the ball gives its yarn away
   const goal=mix(BALL[done],BALL[Math.min(3,done+1)],q),x1=ballX(),was=bx;br+=(goal-br)*(1-Math.exp(-dt*8));bx+=(x1-bx)*(1-Math.exp(-dt*7));if(Math.abs(x1-bx)<.001)bx=x1;
   ang+=(bx-was)/br+(act?.knit?dt*rate()*5.2:0);ball.radius(br).spin(ang,0);
   if(drop){drop.v-=13*dt;drop.y+=drop.v*dt;if(drop.y<0){drop.y=0;drop.v*=-.42;if(drop.v<.35)drop=null}}
   ball.update(dt);ball.group.visible=shown||done>0;yarn.mesh.visible=ball.group.visible;
   if(R){rest+=dt;gaze(t);wallOn(sits&&loc==='top'&&(!act||!!act.knit||!!act.pat));R.group.position.copy(pos);R.group.rotation.set(0,0,0);R.group.scale.setScalar(1);R.update(dt*ts,t);const o=R.occluders;st.forEach((p,k)=>{if(k!==top()&&k!==top()-1&&loc==='top')return;const m=tmpM.makeTranslation(X[k]-pos.x,Y[k]-pos.y,-pos.z);p.shadedBy(m,1,o.head.inv,[o.head.at,o.head.half],{uCA:{value:o.a},uCB:{value:o.b}})})}
   view(dt);if(ball.group.visible)lines(dt);else{yarn.hide();strand.hide();needles.forEach(n=>n.hide())}
   for(const p of st)if(p.group.visible)p.update(dt);
   uBall.value.set(ball.group.position.x,ball.group.position.z,br*(1+(drop?drop.y:0)),ball.group.visible?1/(1+3*(drop?drop.y:0)):0);
   uPool.value.set(strip?camAt.x:.2,0,strip?.62:.78,strip?.5:1);busy+=dt;if(act||vy>.02||vy<-.02||Math.abs(ctx.scroll.v)>1)busy=0;odd=!odd},
  enter(r){R=r;scene.add(R.group);R.reset();bodyless();asked();act=null;ts=1;loc='top';shown=true;
   if(calm){snap(true);return}
   if(strip)at=Math.min(want,done);inHand=done||q?0:1;q>0&&(st[done].knit(1),done++,q=0);seat(pos);
   if(done===0){drop={y:2.1,v:0};fly=1;R.ground.visible=false}
   const from=2.6;pos.y+=from;R.play('idle');R.play('cheer',{duration:.9});const b=V();run(.46,k=>{seat(b);pos.set(b.x,b.y+from*(1-k*k),b.z)},()=>{done>0?settle():knitting()});act.fall=true},
  leave(){if(!R)return;R.ground.visible=true;R.wall.visible=false;R.look(null);if(act?.knit){st[done].knit(1);done++;q=0}const a=pos.clone();ts=1;if(R.base==='knit')R.play('idle');R.play('cheer',{duration:.6});run(.25,k=>pos.set(a.x,a.y+3*k*k,a.z),()=>{});act.out=true;},
  // calm and nothing going on: every second frame is enough
  awake(){if(!R)return act||q>0||placed&&(Math.abs(camV.y)+Math.abs(camV.x)+Math.abs(shift-lastShift)>.0005||(lastShift=shift,false))||busy<1.5;return busy<1.2||odd},
  still(){snap(true);if(R){R.steady(9);for(let i=0;i<80;i++)R.update(1/60,i/60);R.group.position.copy(pos);R.look(camera.position);for(let i=0;i<50;i++)R.update(1/60,2+i/60)}ball.update(1);ball.group.visible=true;inHand=0;view(0);lines(0);st.forEach(p=>p.update(0));uBall.value.set(bx,ballZ(),br,1);uPool.value.set(strip?0:.2,0,strip?1.2:.78,strip?.5:1)}};
 const tmpM=new THREE.Matrix4();let lastShift=0;
 return api}
