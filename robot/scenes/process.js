// "Как проходит работа": a tightrope over the four steps. He carries a ball, sits down and knits a small robot out of it,
// redoes its head, puts it down awake and goes on with empty hands. On a phone the rope hangs down the gutter and he slides along it.
//
// Units: his height is 1, the picture is VW x VH of them. `made` is what is finished: 0 only the ball, 1 the small one with one eye
// and a needle still in it, 2 both eyes, 3 it stands on the rope by itself. It never goes back during a visit.
// life() is a generator: one yield is one frame, and every frame asks for the newest step, so nothing is ever queued.
const clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},PI=Math.PI;

export default async function(ctx,root){
 const{THREE,world,phone}=ctx,V3=THREE.Vector3,scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(5,1,1,60),robot=world.robot,G=robot.group;
 const TH=.052,ropeA=world.rope({color:'lime',thickness:TH,segments:phone?70:100}),ropeB=world.rope({color:'soft',thickness:TH,segments:phone?70:100}),thread=world.rope({color:'lime',thickness:.022});
 const ball=world.ball({color:'lime',thickness:.024,radius:.15}),mini=world.mini();scene.add(ropeA.mesh,ropeB.mesh,thread.mesh,ball.group,mini.group);mini.ground.visible=false;
 const list=[...(root.parentElement?.querySelectorAll('.steps li')||[])];

 /* ---------- place ---------- */
 let w=0,h=0,R=1,VW=1,VH=1,vert=false,base=0,stops=[0,1,2,3],launch=0,end=0,mid=[],rx=0,footY=0,ballR=.15;
 function layout(W,H){const first=!w,oR=R;w=W;h=H;vert=w<260;const r0=root.getBoundingClientRect(),li=list.map(l=>{const b=l.getBoundingClientRect();return{x:b.left-r0.left,y:b.top-r0.top,w:b.width,h:b.height}});
  if(vert)for(const a of[A.ball,A.mini])if(a.m!=='stand')a.m='hang'; // there is no other place on a hanging rope
  if(vert)R=clamp(w*1.05,78,124);else{const col=li[1]?li[1].x-li[0].x:w/4;R=clamp(Math.min(h*.635,col*.80),104,205)}
  VW=w/R;VH=h/R;camera.fov=vert?9:5;camera.aspect=w/h;const D=VH/2/Math.tan(camera.fov*PI/360),e=vert?.0:.10;camera.position.set(0,D*Math.sin(e),D*Math.cos(e));camera.near=D-4;camera.far=D+6;camera.lookAt(0,0,0);camera.updateProjectionMatrix();
  const X_=p=>(p-w/2)/R,Y_=p=>(h/2-p)/R;
  if(!vert){base=VH/2-1.11;stops=li.map(l=>X_(l.x+Math.min(l.w*.42,120)));launch=X_(li[3].x+.22*R);end=Math.min(launch+.80,VW/2-.42);stops[3]=launch+.50}
  else{rx=X_(w*.70+12);stops=li.map((l,i)=>i<3?Y_(l.y+R*.98):Y_(l.y-4));ballR=.15;footY=Y_(Math.min(h-3,li[3].y+R*.86));mid=li.map(l=>l.y)}
  const px=R*ctx.dpr();mini.lod(px*.42);if(own)robot.lod(px);
  if(own)jump();else rest();if(first)settle();void oR}

 /* ---------- which step ---------- */
 let target=0,hov=-1,hovY=0;
 list.forEach((l,i)=>{l.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'){hov=i;hovY=scrollY}});l.addEventListener('pointerleave',()=>{hov=-1})});
 function want(){const r=ctx.rect(root),vh=r.vh,top=vh-ctx.progress(root)*(vh+r.height);if(hov>=0){if(Math.abs(scrollY-hovY)>40)hov=-1;else return target=hov}
  if(vert){const line=.60*vh-top;let k=0;for(let i=1;i<4;i++)if(line>mid[i]-(target>=i?26:0)-20)k=i;return target=k}
  const a=.84,b=(h+84)/vh,f=(a-(top+h)/vh)/Math.max(.08,a-b),T=[.20,.50,.80];let k=0;T.forEach((x,i)=>{if(f>x-(target>i?.06:0))k=i+1});return target=k}

 /* ---------- the state of things ---------- */
 let own=false,made=0,p=0,pw=0,rate=1,br=.15,brw=.15,X=0,V=0,lift=0,liftV=0,air=0,dip=0,dv=0,load=0,done=-9,yaw=.35,yawW=.35,seated=false,away=0,time=0,pd=0,pdv=0,last=0,trip=0,helloed=false,sup=0;
 const A={ball:{m:'side',s:-1,t:1,f:new V3(),o:new V3(),y:0,fy:0},mini:{m:'side',s:1,t:1,f:new V3(),o:new V3(),y:0,fy:0}};
 const tip=new V3(),src=new V3(),hl=new V3(),hr=new V3(),q=new V3(),eye=new V3(),lookAt=new V3();
 const put=(a,m,s=0)=>{if(vert&&m!=='stand')m='hang';if(a.m===m&&a.s===s)return;a.m=m;a.s=s;a.t=0;a.f.copy(a.o);a.fy=a.y};
 const goal=k=>vert||k<3||made<3?stops[k]:end;
 const curve=x=>{const u=x/(VW/2+.3);return .07*u*u-.035};
 const bend=(x,at,d)=>{const e=VW/2+.6,l=x<at?(x+e)/(at+e):(e-x)/(e-at);return-d*(clamp(l,0,1)-.05*Math.exp(-((x-at)**2)/.03))};
 const ropeY=x=>base+curve(x)+bend(x,X,dip)+(p>0&&A.mini.m==='stand'?bend(x,launch,.018):0);

 /* ---------- his moods ---------- */
 const visitor=()=>{const o=ctx.pointer.over(root);if(o)eye.set((o.x-w/2)/R,(h/2-o.y)/R,1.6);else eye.set((vert?rx+.5:X)*.8,vert?X+.5:base+.55,9);return eye};
 let gaze='you';const see=n=>{gaze=n};
 const tight=(o={})=>{seated=false;robot.play('tightrope',{speed:0,line:PI/2,yaw,carry:carrying(),...o})};
 const sit=()=>{if(robot.base!=='sit'){robot.play('sit',{seat:0});seated=true}};
 const carrying=()=>made<3;const item=()=>made>0||p>0?A.mini:A.ball;
 function*wait(s,k=target){for(let t=0;t<s;t+=pd){if(target!==k)return false;yield}return true}

 /* ---------- across the page ---------- */
 function*life(){for(;;){const k=target;if(Math.abs(goal(k)-X)>.025){yield*(vert?slideV():walk());continue}
   if(k>1&&made<k-1){made=k-1;pw=1;rate=3}
   if(k===1&&made<1){yield*make();continue}if(k===2&&made<2){yield*edit();continue}if(k===3&&made<3){yield*release();continue}
   yield*stay(k);if(target===k)yield}}
 function*walk(){let far=Math.abs(goal(target)-X)>(stops[1]-stops[0])*1.5;
  if(far){sit();if(made<3){if(made<1&&p<=0)put(A.ball,'side',Math.sign(goal(target)-X));else put(A.mini,'side',Math.sign(goal(target)-X))}see('way');if(target>1&&made<target-1){made=target-1;pw=1;rate=2.2;brw=0}yield*wait(.12)}
  else{if(seated)robot.mood('neutral');yawW=Math.sign(goal(target)-X)*.95;tight({ease:.3});if(made<3)put(item(),'hands');see('way');for(let t=0;t<.24;t+=pd){robot.set({yaw});yield}}
  for(;;){const d=goal(target)-X,s=Math.sign(d),a=Math.abs(d);if(a<.02){V=0;X=goal(target);break}
   if(!far&&a>(stops[1]-stops[0])*1.5)return;const top=far?8:1.5,want=s*Math.min(top,Math.sqrt(2*(far?16:5)*a)+.05);V+=(want-V)*(1-Math.exp(-pd*(far?9:8)));if(Math.abs(V*pd)>a)V=d/Math.max(pd,1e-3);X+=V*pd;
   if(far){if(a<.5)far=true}else{yawW=s*.95;robot.set({speed:V/robot.stride(1,'tightrope'),yaw,line:s*PI/2,carry:carrying()})}yield}
  if(!far){yawW=.34*(yaw<0?-1:1);for(let t=0;t<.2;t+=pd){robot.set({speed:0,yaw});yield}}}
 // step 2: sits down, the ball on one side, the small one grows on the other
 function*make(){sit();robot.mood('focused');put(A.ball,'side',-1);yield*wait(.22);put(A.mini,'side',1);A.mini.t=1;made=1;p=.62;mini.eyes(0).needle(false);
  robot.play('knit',{seat:0,beat:5,rope:src,yarn:true,glance:false});seated=true;pw=1;rate=.26;brw=0;see('mini');while(p<.999&&target<3&&(target>=1))yield;if(p<.999)return;
  mini.needle(true).eyes(1);robot.mood('happy');robot.play('sit',{seat:0});yield*wait(.35);robot.play('nod');yield*wait(.7)}
 // step 3: two rows out, two rows in, the second eye
 function*edit(){sit();put(A.mini,'side',1);made=2;brw=0;robot.mood('focused');see('mini');yield*wait(.25);mini.needle(false);robot.play('knit',{seat:0,beat:6,yarn:false,glance:false});seated=true;
  pw=.60;rate=1.5;while(p>.61&&target>=1)yield;yield*wait(.10);pw=1;rate=.75;while(p<.999&&target>=1)yield;pw=1;rate=2;mini.eyes(2);mini.hop();robot.mood('happy');robot.play('sit',{seat:0});yield*wait(.3);robot.play('nod');yield*wait(.6)}
 // step 4: puts it on the rope, it wakes and waves, he walks on
 function*release(){pw=1;rate=3;brw=0;mini.needle(false);yawW=-.30;if(seated||robot.base!=='tightrope'){tight({ease:.3});put(A.mini,'hands')}see('mini');mini.eyes(0);yield*wait(.30);made=3;put(A.mini,'stand');tight({carry:false,ease:.3});dv-=.25;
  for(let t=0;t<.42;t+=pd){robot.set({yaw});yield}mini.hop();mini.eyes(2);yield*wait(.40);mini.wave(1.5);robot.mood('happy');yield*wait(.30);robot.play('wave',{side:'L',duration:1.3});helloed=true;yield*wait(1.5)}
 function*stay(k){const cheer=k===3&&made===3;let t=0,n=0;if(made<3&&made>0||made===3){if(!seated)yield*wait(.25);if(target!==k)return;sit();if(made<3)put(A.mini,'side',1)}
  if(cheer&&!helloed){helloed=true;mini.wave(1.6);robot.play('wave',{side:'L'})}
  robot.mood(made?'happy':'curious');while(target===k&&Math.abs(goal(k)-X)<.03){t+=pd;const c=t%6.4;see(made&&c<2.0?'mini':'you');if(!made){robot.set({yaw,carry:true});if(n<Math.floor((t+3.6)/5)){n++;robot.play('nod')}}
    else if(k===3&&made===3&&Math.floor((t+2)/13)>n){n++;mini.wave(1.5)}yield}}

 /* ---------- down the gutter ---------- */
 function*slideV(){robot.mood('neutral');see('way');if(target>1&&made<target-1){made=target-1;pw=1;rate=2.4;brw=0}
  for(;;){const d=goal(target)-X,a=Math.abs(d),s=Math.sign(d);if(a<.012){X=goal(target);V=0;break}const up=s>0,want=s*Math.min(up?1.5+Math.max(0,a-2)*2:4.2,Math.sqrt(2*(up?4:7)*a)+.04);V+=(want-V)*(1-Math.exp(-pd*8));if(Math.abs(V*pd)>a)V=d/Math.max(pd,1e-3);X+=V*pd;
   robot.set({speed:up?clamp(V/robot.stride(1,'climb'),0,6):-.0001});if(target>1&&made<target-1){made=target-1;pw=1;rate=2.4;brw=0}yield}robot.set({speed:0})}
 function*lifeV(){for(;;){const k=target;if(Math.abs(goal(k)-X)>.02){yield*slideV();continue}
   if(k===1&&made<1){made=1;mini.eyes(0).needle(false);see('mini');pw=1;rate=.8;brw=0;robot.mood('focused');while(p<.999&&target===k)yield;mini.eyes(1).needle(true);robot.mood('happy');robot.play('nod');yield*wait(.6);continue}
   if(k===2&&made<2){if(p<.99){pw=1;rate=3}made=2;see('mini');mini.needle(false);yield*wait(.25);pw=.6;rate=1.5;while(p>.61&&target===k)yield;pw=1;rate=.8;while(p<.999&&target===k)yield;mini.eyes(2);mini.hop();robot.mood('happy');robot.play('nod');yield*wait(.6);continue}
   if(k===3&&made<3){see('mini');mini.eyes(0).needle(false);yield*wait(.12);made=3;put(A.mini,'stand');yield*wait(.42);mini.hop();mini.eyes(2);yield*wait(.35);mini.wave(1.6);helloed=true;robot.mood('happy');robot.play('nod');yield*wait(1.2);continue}
   let t=0,n=0;robot.mood(made?'happy':'curious');if(k===3&&!helloed){helloed=true;mini.wave(1.6)}while(target===k&&Math.abs(goal(k)-X)<.02){t+=pd;see(made&&t%6<2.2?'mini':'you');if(k===3&&Math.floor((t+2)/13)>n){n++;mini.wave(1.5)}yield}}}

 /* ---------- coming and going ---------- */
 let run=null;
 function begin(){run=vert?lifeV():life()}
 // straight to the place of the newest step
 function jump(){want();made=Math.max(made,target-1>=0?target-1:0);if(target>0&&made===0&&target>1)made=1;p=pw=made>0?1:0;br=brw=made>0?0:.15;X=goal(target);V=0;seated=false;place(1);
  if(vert)robot.play('climb',{speed:0,yaw:1.30,away:.07});else robot.play('tightrope',{speed:0,line:PI/2,yaw:yaw=yawW=.34,carry:carrying()});
  if(made>0){mini.eyes(made>1?2:1).needle(made===1);if(made<3)put(A.mini,vert?'hang':'hands')}else put(A.ball,vert?'hang':'hands');A.ball.t=A.mini.t=1;begin()}
 // what the page shows when he is somewhere else
 function rest(){const r=root.getBoundingClientRect(),past=r.top+r.height/2<innerHeight*.45;if(made===0&&!past){p=pw=0;br=brw=.15;X=stops[0];put(A.ball,vert?'hang':'side',vert?0:1)}
  else if(past||made===3){made=3;p=pw=1;br=brw=0;mini.needle(false).eyes(2);put(A.mini,'stand')}else put(A.mini,vert?'hang':'side',vert?0:1)}
 function settle(){dip=dv=0;A.ball.t=A.mini.t=1;for(let i=0;i<3;i++)frame(0)}
 function enter(){own=true;away=0;scene.add(G);G.scale.setScalar(1);if(robot.ground)robot.ground.visible=false;robot.reset();robot.lod(R*ctx.dpr());robot.loose=false;const m0=made;jump();lift=ctx.calm?0:vert?1.25:1.35;liftV=-1.0;air=1;load=0;robot.mood('surprised');void m0;sup=0}
 function leave(){away=1e-3;liftV=0;run=null;robot.mood('neutral');const a=A.mini;if(made===0&&A.ball.m==='hands')put(A.ball,'side',1);rest()}

 /* ---------- one frame ---------- */
 function place(dt){ // where the ball and the small one are now
  for(const[n,a]of[['ball',A.ball],['mini',A.mini]]){a.t=Math.min(1,a.t+dt/.34);let ty=0;const b=n==='ball';
   if(a.m==='hands'){robot.hand('L',hl);robot.hand('R',hr);q.copy(hl).add(hr).multiplyScalar(.5);const s=Math.sin(yaw),c=Math.cos(yaw);if(b)q.add(eye2.set(s*.05,.01,c*.05));else q.add(eye2.set(s*.055,-.215,c*.055));ty=yaw}
   else if(a.m==='side'){const x=clamp(X+a.s*(b?.44:.50),-VW/2+.2,VW/2-.2);q.set(x,ropeY(x)+TH*.42+(b?br:0),.0);ty=b?0:-a.s*.22}
   else if(a.m==='stand'){if(vert){q.set(rx,footY+ballR*2-.012,.07);ty=.2}else{q.set(launch,ropeY(launch)+TH*.42,0);ty=.18}}
   else{const L=b?.20:.17,s=Math.sin(sup),c=Math.cos(sup),l=L+(b?br:.405);q.set(rx+s*l,X-.02+lift-c*l,.09);ty=.2}
   const e=sst(0,1,a.t);a.o.lerpVectors(a.f,q,e);if(a.t<1&&a.m!=='hang')a.o.y+=.10*Math.sin(PI*e);a.y=mix(a.fy,ty,e)}
  ball.group.position.copy(A.ball.o);mini.group.position.copy(A.mini.o);mini.group.rotation.set(0,A.mini.y,A.mini.m==='hang'?sup:0)}
 const eye2=new V3();
 function frame(dt){time+=dt;pd=dt;
  if(own&&!away){want();if(air){lift+=liftV*dt;liftV-=15*dt;if(lift<=0){lift=0;air=0;dv=-Math.min(1.5,Math.abs(liftV)*.34);load=1;robot.mood(made?'happy':'curious');V=0}else robot.set({yaw})}else if(dt>0)run?.next()}
  if(away){away+=dt;if(away>.05){liftV+=60*dt;lift+=liftV*dt}load=0}
  // the rope under his weight: 140/12, his steps shake it
  const st=own&&!air&&!away&&!vert?(seated?.175:.155)*(1+Math.min(.18,Math.abs(V)*.10)*Math.sin(time*15)):0;for(let i=0;i<2;i++){dv+=((st-dip)*140-dv*(own&&!air?12:7))*dt/2;if(air===0&&liftV<0&&dt>0){dv+=-liftV*.30;liftV=0}dip+=dv*dt/2}
  p+=clamp(pw-p,-rate*dt,rate*dt);br+=(brw-br)*(1-Math.exp(-dt*3.2));if(p<=0)br=brw;else if(brw===0)br=.15*Math.pow(1-Math.min(1,p),.5);
  yaw+=(yawW-yaw)*(1-Math.exp(-dt*9));mini.knit(p);mini.group.visible=p>.004;ball.group.visible=br>.012;if(br>.012){ball.radius(Math.max(.064,br),true);const s=Math.min(1,br/.064);ball.group.scale.setScalar(s)}
  if(vert){const f=-V*1.1;pdv+=(-(sup-0)*60-pdv*2.4+(own?Math.sin(time*2.1)*.5+f*.6*Math.sin(time*9):0))*dt;sup=clamp(sup+pdv*dt,-.35,.35)}
  if(own){if(vert)G.position.set(rx,X+lift,0);else G.position.set(X,ropeY(X)+TH*.40+Math.max(0,lift),0)}
  place(dt);
  if(own){if(robot.base==='knit'){ball.yarnPoint(robot.tip(tip),src)}robot.look(gaze==='mini'?lookAt.copy(A.mini.o).setY(A.mini.o.y+.22):gaze==='way'?lookAt.set(vert?rx+.3:X+Math.sign(goal(target)-X)*2.2,vert?X-.6:base+.25,1.3):visitor());robot.update(dt,time);if(A.ball.m==='hands'||A.mini.m==='hands')place(0)}
  // yarn between his needles and the small one while it is being made
  const tie=own&&p>0&&p<.995;mini.loose=tie;mini.yarnTo=tie?(vert?tip.set(rx-.02,X+.06,.06):robot.tip(tip)):null;mini.update(dt);if(ball.group.visible)ball.update(dt);
  if(vert&&!away&&own){const a=A.ball.m==='hang'&&p<=0?A.ball:A.mini;if(p>0&&p<.995||a.m!=='hang'&&a.t>.6)thread.hide();else thread.set([[rx-.01,X+.10+lift,.0],[mix(rx,a.o.x,.5),mix(X+.1+lift,a.o.y+(a===A.ball?br:.40),.5),.02],[a.o.x-(a===A.ball?0:Math.sin(sup)*.4),a.o.y+(a===A.ball?br*.9:.39),.015]])}else thread.hide();thread.update(dt);
  if(vert)ropeV(dt);else ropeH(dt)}
 function ropeH(dt){const e=VW/2+.15,n=phone?46:72;if(own&&!air){if(X>done)done=X}if(made===3&&p===1&&(!own||target===3))done=Math.min(e+1,Math.max(done,launch)+dt*2.2);const at=[];for(let i=0;i<=n;i++)at.push(-e+2*e*i/n);for(const o of[-.16,-.10,-.05,0,.05,.10,.16])at.push(X+o);
  const cut=clamp(done,-e,e),L=at.filter(x=>x<cut-.012&&x>=-e).concat(cut>-e?[cut]:[]).sort((a,b)=>a-b),B=(cut<e?[cut]:[]).concat(at.filter(x=>x>cut+.012&&x<=e)).sort((a,b)=>a-b),pt=x=>[x,ropeY(x),0];
  if(L.length>2)ropeA.set(L.map(pt));else ropeA.hide();if(B.length>2)ropeB.set(B.map(pt));else ropeB.hide();ropeA.update(dt);ropeB.update(dt)}
 function ropeV(dt){const top=VH/2+.2,n=phone?52:64,bt=footY+ballR*2-.02,pts=[];const sw=.012*Math.sin(time*1.7);for(let i=0;i<=n;i++){const y=mix(top,bt,i/n),u=own?sst(X+.2,X-1.2,y):0;pts.push([rx+sw*u*Math.sin(PI*clamp((y-bt)/.8,0,1)),y,0])}ropeA.set(pts);ropeB.hide();ropeA.update(dt)}
 // the end of the hanging rope is wound up; the small one will stand on it
 let coil=null;function foot(){if(!vert){if(coil)coil.group.visible=false;return}if(!coil){coil=world.ball({color:'lime',thickness:TH*.8,radius:ballR});scene.add(coil.group)}coil.group.visible=true;coil.group.position.set(rx,footY+ballR,0);coil.radius(ballR,true);coil.update(0)}

 let odd=0;
 const api={scene,camera,layout(W,H){layout(W,H);foot()},enter,leave(){leave()},
  update(dt){if(!G.parent||G.parent!==scene){if(own){own=false;away=0;lift=0;run=null;thread.hide();rest()}}last=dt;frame(dt)},
  awake(){return own||Math.abs(dv)>.004||A.mini.t<1||(made===3&&(odd^=1)===1)||done<VW/2&&made===3},
  still(){const here=G.parent===scene;own=here;away=0;air=lift=0;target=3;made=3;p=pw=1;br=brw=0;mini.needle(false).eyes(2);put(A.mini,'stand');A.mini.t=A.ball.t=1;X=vert?stops[3]:end;done=9;helloed=true;run=null;
   if(here){vert?robot.play('climb',{speed:0,yaw:1.0,away:-.02}):sit();robot.mood('happy');see('you')}const w0=want;for(let i=0;i<70;i++){time+=0;stillStep()}void w0}};
 function stillStep(){run={next(){}};const t=target;frame(1/30);target=t}
 api._={get s(){return{X,target,made,p,own,lift,dip,V,base:robot.base,stops,launch,end,R,VW,VH}}};
 return api}
