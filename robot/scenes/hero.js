// First screen. One number, f (0 the cloth is whole, 1 undone), moves everything: scroll, drag, tap and Enter only change where f wants to be.
// modes of the robot: seat (on the word, offers the end) -> floor (jumped down, winds a small ball) -> ball (runs on it) -> perch (sits between chat and owner)
//                     watch (the visitor pulls the yarn himself), off (another scene has him)
// Another language (document event "lang"): he tugs, the cloth runs down to below the word and comes back with the new one; he rides its edge.
// While shown!==target the word is out of date. It is changed where nobody sees a swap: undone, off screen, or at the bottom of that run.
// All lengths are loops of the cloth; he is K.k loops tall. px() and at() convert to css px of the place and back.
import {createCloth} from '../cloth/cloth.js';
import {WORDS,tongue} from '../cloth/glyphs.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},out=x=>1-(1-x)**3,inout=x=>x<.5?4*x*x*x:1-(2-2*x)**3/2,FOV=18;

export default async function(ctx,root){
 const{THREE,world,phone,calm,bus,pointer}=ctx,V3=THREE.Vector3,scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(FOV,1,1,400);
 const cloth=createCloth({THREE,renderer:ctx.renderer,phone,over:{breeze:!calm,dye:true}});scene.add(cloth.group);
 const el=i=>document.getElementById(i),grip=el('grip'),hint=el('hint'),stageEl=root.parentElement,owner=stageEl.querySelector('.owner'),chat=stageEl.querySelector('.bot'),perchEl=el('perch');
 const YT=.30,ball=world.ball({thickness:YT,radius:.9}),knots=[0,1].map(()=>world.ball({thickness:.14,radius:.27})),ropes=[0,1,2].map(()=>world.rope({thickness:.17}));
 scene.add(ball.group,...knots.map(k=>k.group),...ropes.map(r=>r.mesh));ball.group.visible=false;knots.forEach(k=>k.group.visible=false);

 /* ---------- floor: a pool of window light with the shadow of the ball in it ---------- */
 const FU={uA:{value:0},uB:{value:new THREE.Vector4()},uP:{value:new THREE.Vector2()},uFz:{value:3}};
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:FU,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
  vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:'varying vec3 w;uniform float uA;uniform vec4 uB;uniform vec2 uP;uniform float uFz;void main(){vec2 d=(w.xz-uP)/vec2(9.5,15.);float l=exp(-dot(d,d)*2.6)*.13*(1.-smoothstep(-4.,uFz,w.z));vec2 s=(w.xz-uB.xy-vec2(uB.z*.45,-uB.z*.25))/(uB.z*vec2(1.25,1.15)+.001);float k=exp(-dot(s,s)*1.5)*uB.w;gl_FragColor=vec4(vec3(l)*(1.-k*.95),max(l,k*.8))*uA;}'}));
 floor.renderOrder=-2;scene.add(floor);

 /* ---------- sizes ---------- */
 const K={k:7,VW:38,VH:16,D:50,two:false};let W=0,H=0,laid=false;
 const px=(v,o={})=>{const s=K.D/(K.D-v.z)*W/K.VW;o.x=W/2+v.x*s;o.y=H/2-v.y*s;return o};
 const at=(x,y,z,o=new V3())=>{const s=(K.D-z)/K.D*K.VW/W;return o.set((x-W/2)*s,(H/2-y)*s,z)};
 const seat=new V3(),gap={chat:new V3(),card:new V3(),x:0};
 function spots(){ // where the page put the chat, the card and the place between them
  const r=root.getBoundingClientRect(),b=e=>{const q=e.getBoundingClientRect();return{l:q.left-r.left,t:q.top-r.top,w:q.width,h:q.height}},p=b(perchEl),c=b(chat),o=b(owner);if(!p.w)return;
  if(K.small){const s=Math.min(70,p.h*.80);K.pk=s/(W/K.VW);at(p.l+p.w*.47,p.t+p.h*.5+s*.55,1.6,perch);at(p.l+p.w*.47+s*.40,c.t+c.h-4,1.7,gap.chat)}
  else{const gw=p.w/(W/K.VW);K.pk=Math.min(K.k*.86,gw*.78);perch.set(at(p.l+p.w*.5,0,K.zf).x,K.fy,K.zf);
   at(c.l-3,Math.min(c.t+c.h*.555,H*.62),K.zf*.5,gap.chat);at(o.l+Math.min(o.w,400)+3,o.t+o.h*.5,K.zf*.5,gap.card)}}
 const perch=new V3();
 function layout(w,h){W=w;H=h;const a=w/h,two=a<1.25;K.two=two;K.small=innerWidth<900;
  K.VW=two?Math.max(21,a*(innerWidth<640?25:a>1?23.5:19.5)):Math.min(41,Math.max(37,37+(1.6-a)*6));K.VH=K.VW/a;K.D=K.VH/2/Math.tan(FOV*Math.PI/360);const rows=Math.floor(K.VH/cloth.H);
  // on a small phone two more rows stay free under the word: the language tags hang there
  const want=two?(w<560?12.6:10):9.6,top=clamp(Math.round(want),3,Math.max(3,rows-(two?innerWidth<640?23:21:10)));
  K.top=top;if(!laid||calm){shown=target=tongue();rk=null} // the lines of the heading change the height just when a run begins: it goes on, from the same row
  {const{text,...o}=dress(),was=K.rows;cloth.layout({VW:K.VW,VH:K.VH,head:.3,pattern:{text,...o}});if(rk&&was){f=clamp(f*was/cloth.size().rows,0,1);cloth.f(f)}}cloth.view(camera,a);camera.updateMatrixWorld();
  const y=cloth.letters()[0].top;K.k=Math.min(two?8.6:7.4,(K.VH/2-y-.45)/.93);word();if(!rk)sx=seat.x;
  {const c=cloth.size(),r=2*Math.max(1,Math.round(.092*c.rows/2));K.fs=(r*(c.cols+1)+1.5)/c.N}K.R0=two?.8:.9;K.R1=two?1.7:Math.min(2.3,K.VH*.14);K.zf=two?2.6:3.1;K.fy=-K.VH/2*(K.D-K.zf)/K.D+.18;place0();
  floor.position.set(0,K.fy-.02,-14);floor.scale.set(K.VW*1.6,1,44);FU.uFz.value=K.zf+1.2;spots();laid=true;dentAt();if(bot)size();place(true)}
 /* ---------- the word, in the language of the page ---------- */
 let shown=tongue(),target=shown,rk=null,sx=0,glad=0; // rk {t,v}: the run down and up again; sx: where he sits, slides after seat.x
 const dress=()=>{const w=WORDS[shown][K.two?'phone':'wide'];return{text:w.text||w.lines.join(''),lines:w.lines,font:w.font,left:K.two?1.1:2.4,top:K.top,...(K.two?{margin:0,size:1}:{})}};
 function word(){const L=cloth.letters(),c=cloth.size(),i=WORDS[shown][K.two?'phone':'wide'].by,row=y=>Math.round((c.top+.3-y)/cloth.H);K.r0=row(L[0].top);K.r1=row(L[L.length-1].bottom);K.rows=c.rows;seat.set((L[i].x1+L[i+1].x0)/2,L[0].top-.10,1.15)}
 const place0=()=>{K.x0=K.two?K.VW*.24:Math.min(K.VW*.30,seat.x+3.2)};
 const swap=()=>{shown=target;const{text,...o}=dress();cloth.setText(text,{animate:false,...o});word();place0();if(!rk||mode!=='seat')sx=seat.x;else bot?.mood('neutral');dentAt()};
 const sunk=()=>Math.max(0,f*K.rows-K.r0)*cloth.H; // how far the edge has gone down under him
 document.addEventListener('lang',()=>{const l=tongue();if(l===target)return;target=l;if(!laid)return;
  // the heading of the other language may have a line more: the cloth takes its new height at once, or a strip over it would be bare for a frame
  if(!calm&&Math.abs(root.clientHeight-H)>1)window.__site?.stage?.refit('hero');
  if(target===shown)return;
  if(calm){const s=window.__site?.stage;if(s)s.refit('hero');else swap();return}
  if(hint)hint.style.visibility='hidden'; // button() shows it when he holds the yarn out again
  const r=root.getBoundingClientRect();if(document.hidden||!r.width||r.bottom<=0||r.top>=innerHeight)return swap();if(intro>=0)skip()});
 // one step of the run: f goes past the last row of the word, where the word is changed, then up to where the page wants it
 function reknit(dt,want){const q=1/K.rows,end=K.r1*q,ride=mode==='seat'&&bot;
  if(shown!==target&&f>=end){swap();if(!rk)return false}
  if(!rk){if(shown===target||drag||mv.on&&mode==='seat')return false;rk={t:0,v:0};if(ride&&f<.02){rk.t=-.17;bot.play('tug');bot.mood('surprised');cloth.twitch(1)}else if(ride)bot.mood('surprised');if(ride)press(false)}
  rk.t+=dt;if(rk.t<0)return true;const was=f,down=shown!==target,r=f/q,n=K.r1-K.r0;
  let v=down?(r<K.r0?K.r0/.17:n/.27):-(r>K.r0?n/.60:Math.min(K.r0/.20,(f-want)/q*11+.6));rk.v+=(v-rk.v)*(1-Math.exp(-dt*(down?20:15)));f=clamp(f+rk.v*q*dt,0,Math.max(was,.992));
  if(!down&&rk.v<0&&f<=want+2e-4){f=want;rk=null;if(ride&&mode==='seat'){press(true);if(want<.02){cloth.dent(seat.x,seat.y-.4,.22,2.2);bot.mood('happy');bot.blink();glad=T+1.6}}else bot?.mood('neutral')}
  return true}
 const size=()=>bot.lod(K.k*W/K.VW*ctx.dpr());

 // the page shows a still of the finished cloth while this loads, so the story starts where the cloth is whole
 const T1=1.15,T2=2.0,T3=2.05,T0=T1-.12,haste=performance.now()>3500?1.7:1; // cloth, robot, he takes the end
 /* ---------- state ---------- */
 let f=0,sent=-1,auto=0,drag=0,back=0,intro=calm||scrollY>40?-1:T0,mode='off',mt=0,bot=null,first=true,fv=0,snapF=true,T=0,seatDent=null,dir=1,ang=0,hurry=0,held=false,idle=0,told=0,away=0,lookT=0,moved=0;
 const P=new V3(),pos={k:7},mv={on:false,t:0,d:.5,h:1,wait:0,a:new V3(),ka:7,then:null},B=new V3(),HP=new V3(),tmp=new V3(),tmp2=new V3(),eye=new V3(),tipP=new V3();
 let bw=0,bs=0,br=.9; // ball: 0 in his hands .. 1 on the floor, size 0..1, radius
 let ends=0; // strands thrown out to the chat and the card, 0..1
 const dentAt=()=>{if(seatDent)seatDent.set({x:seat.x,y:seat.y-.4})},press=v=>{if(v&&!seatDent)seatDent=cloth.dent(seat.x,seat.y-.4,.15,2.1,{hold:true,depth:.8});else if(!v&&seatDent){seatDent.release();seatDent=null}};
 // the side of him the loose yarn comes from: he turns to it and takes it with that hand, so it never runs over his face
 const near=()=>cloth.front().x<P.x?-1:1,paw=()=>near()<0?'R':'L';
 const ballX=v=>{const e=sst(.10,.62,v);if(!K.small)return mix(K.x0,perch.x,e);return mix(mix(K.x0,K.VW*.0,e),K.VW*.75,sst(.86,1,v)**1.5)};
 const ballR=v=>mix(K.R0,K.R1,clamp((v-.08)/.9,0,1));
 // where he belongs in a mode, following the ball
 function spot(m,o){if(m==='seat'){o.copy(seat);o.x=sx;o.y-=sunk();return K.k}if(m==='perch'&&K.small){o.copy(perch);return K.pk}
  if(m==='floor'||m==='watch'){o.set(K.x0,K.fy,K.zf);return K.k*.94}
  o.set(B.x,B.y+br*bs-.05,B.z);return m==='perch'?K.pk:mix(K.k*.94,K.small?K.k*.8:K.pk,sst(.1,.7,f))}
 function pose(m){const o={yarn:false};if(m==='seat')bot.play('offer',{...o,seat:0,side:'L',to:eye});else if(m==='floor')bot.play('hold',{...o,both:true,yaw:near()*.62});else if(m==='watch')bot.play('idle',{yaw:-.15});
  else if(m==='ball')bot.play('ballrun',{speed:0,yaw:.6,radius:br/pos.k});else if(m==='perch')K.small?bot.play('hold',{side:'L',yaw:.12}):bot.play('ballsit',{...o,seat:-.004})}
 // go to a mode: a jump of d seconds, h loops high
 function go(m,d=.4,h=1.5,wait=0,o={}){if(mode===m)return;const was=mode;mode=m;mt=0;if(!bot)return;if(was==='seat'){press(false);held=false}
  if(calm||snapF){mv.on=false;pose(m);if(m==='seat'){press(true);held=true}return}
  mv.on=true;mv.t=-wait;mv.d=d;mv.h=h;mv.a.copy(P);mv.ka=pos.k;mv.then=o.then||null;
  if(m==='floor'||m==='watch'){bot.play('idle',{ease:.12});bot.play('jump',{height:0});mv.pose=m}
  else if(m==='seat'){bot.play('ballrun',{speed:0,yaw:.1,radius:1});mv.pose=m}
  else{mv.pose=null;pose(m)}}
 function land(){const m=mode;if(mv.pose)pose(m);mv.pose=null;mv.then?.();
  if(m==='seat'){press(true);cloth.dent(seat.x,seat.y-.4,.30,2.2);held=true}
  else if(m==='floor'||m==='watch')cloth.dent(P.x,K.fy+1,.35,2.4)}
 function choose(want){ // the newest wish wins, nothing is queued
  const cat=want-f>.3&&!auto;hurry=cat?1:0;if(!bot||leaving||intro>=0)return;if(rk&&mode==='seat'&&want<.05)return;
  if(drag&&!drag.free){if(drag.go&&mode==='seat')go('watch',.52,1.6,.12);return}
  if(want<.03&&(f<.065||mode==='watch')){if(mode!=='seat')go('seat',.42,.9);return}
  if(mode==='seat'){if(want>.03&&(f>.02||auto)){if(cat||want>.24&&!auto)go('ball',.30,1.2);else go('floor',.50,.7,.28)}return}
  const busy=mv.on&&mt<.18;if(busy)return;
  if(mode==='watch'){if(f>.05)go('ball',.32,1.6);return}
  if(mode==='floor'){if((auto?f>=K.fs-.002&&mt>1.25:f>.045&&mt>.62||f>.2)&&!mv.on||cat)go('ball',cat?.18:.32,1.3);return}
  const end=K.small?.90:.975;if(mode==='ball'&&f>end&&!mv.on)go('perch',K.small?.46:.34,K.small?2.4:1.1);else if(mode==='perch'&&f<end-.03)go('ball',K.small?.40:.26,K.small?2.4:.9)}

 /* ---------- the end of the yarn is a real button ---------- */
 const local=e=>{const r=root.getBoundingClientRect();return at(e.clientX-r.left,e.clientY-r.top,2.4)};
 let clickOff=false;
 if(!calm){
  grip.addEventListener('pointerdown',e=>{if(e.button||auto||f>.3||intro>=0)return;clickOff=false;try{grip.setPointerCapture(e.pointerId)}catch{}drag={x:e.clientX,y:e.clientY,d:0,p:local(e),f:0,go:false,id:e.pointerId}});
  grip.addEventListener('pointermove',e=>{if(!drag||drag.free||e.pointerId!==drag.id)return;drag.d=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);drag.p=local(e);if(drag.d>8){clickOff=true;document.documentElement.classList.add('held')}
   const l=Math.min(innerWidth,1100)*(K.small?.80:.62);if(drag.d>60&&!drag.go){drag.go=true;if(bot)bot.play('stumble')}drag.f=drag.go?clamp((drag.d-60)/l,0,1)**1.15:0});
  const up=e=>{if(!drag||e.pointerId!==drag.id)return;document.documentElement.classList.remove('held');if(drag.f>(K.small?.18:.28)){auto=Math.max(auto,1)}drag=0};
  grip.addEventListener('pointerup',up);grip.addEventListener('pointercancel',up);
  for(const n of ['pointerup','pointercancel'])grip.addEventListener(n,()=>setTimeout(()=>clickOff=false,60));
  grip.addEventListener('click',()=>{if(clickOff){clickOff=false;return}if(intro>=0)skip();auto=1;back=0});
  grip.addEventListener('pointerenter',()=>{hover=1});grip.addEventListener('pointerleave',()=>{hover=0})}
 let hover=0,leaving=0;
 bus.on('hero:reknit',()=>{auto=0;drag=0;back=1;first=false;if(calm){still()}});
 if(calm)bus.on('hero:open',()=>{auto=1});

 /* ---------- a message for the owner ---------- */
 const mail={t:-1};const arrived=()=>{mail.t=-1;ropes.forEach(r=>r.bump(null));bus.emit('owner:arrived')};
 bus.on('owner',()=>{if(calm)return;if(mail.t>=0)arrived();mail.t=0;if(!bot||mode!=='perch'){mail.t=-1;setTimeout(arrived,0)}});
 bus.on('chat:tap',()=>{lookT=1.3;told=1});

 /* ---------- intro ---------- */
 function skip(){if(intro<0)return;intro=-1;hurry=2;if(bot){bot.knit(1);bot.yarnTo=null;bot.loose=false;if(mode==='seat'){pose('seat');held=true;press(true)}}}
 function story(dt){ // returns f
  const t=intro+=dt;f=t<T1?1-(1-(1-t/T1)**2.1):0;if(f<.002)f=0;
  if(bot){const p=clamp((t-T1+.02)/(T2-T1),0,1);bot.group.visible=p>0;if(p<1){bot.knit(Math.max(.001,p));HP.set(seat.x+K.k*mix(.44,.50,p),seat.y+K.k*mix(.05,.90,p),seat.z+K.k*.12);bot.yarnTo=HP;bot.loose=p>0&&p<.97}
   else if(!bot.whole){bot.whole=true;bot.knit(1);bot.yarnTo=null;bot.loose=false;bot.blink()}
   if(p>0&&!seatDent)press(true);
   if(t>T3&&!story.g){story.g=1;tmp2.set(seat.x+K.k*.40,seat.y+K.k*.235,seat.z+K.k*.20);bot.play('grab',{side:'L',from:tmp2,seat:0,draw:false,yarn:false,onGrab:()=>{held=true}})}
   if(story.g&&!held){const q=clamp((t-T3)/.66/haste,0,1),e=q*q*(3-2*q);HP.set(mix(seat.x+K.k*.50,tmp2.x,e)+Math.sin(q*Math.PI)*K.k*.05,mix(seat.y+K.k*.90,tmp2.y,q*q*mix(1.25,1,q)),mix(seat.z+K.k*.12,tmp2.z,e))}
   if(t>T3+1.15*haste&&story.g===1){story.g=2;held=true;pose('seat')}
   if(t>T3+1.5*haste){intro=-1;cloth.twitch(.8)}}
  else if(t>T1+.2)intro=-1;
  if(t<T1){cloth.feed(null);cloth.hold(HP.set(K.VW/2+4,Math.min(K.VH/2+2,cloth.front().y+3.5),2),{pull:.4,snap:true})}else cloth.hold(HP,{hang:2.4})}

 /* ---------- frame ---------- */
 function place(now){ // ball and robot
  const R=ballR(f);br=now?R:mix(br,R,.35);const need=mode==='ball'||mode==='perch'&&!K.small||mode==='floor'&&!mv.on&&mt>.75||(mode==='perch'&&K.small&&f<.995)||(mode==='off'&&f>.12&&!(K.small&&f>.97));
  const s0=bs;if(now||calm){bs=need?1:0;bw=mode==='floor'?0:1}
  ball.group.visible=bs>.01;return need}
 const ground=()=>{B.set(ballX(f),K.fy+br*Math.max(bs,.05),K.zf)};
 function ballStep(dt,need){bs=clamp(bs+(need?dt/.20:-dt/.16),0,1);const hands=mode==='floor'&&bot;if(hands)bot.set({yaw:near()*.62});bw=clamp(bw+(hands?-dt/.05:dt/.20),0,1);if(!need&&bs===0)bw=mode==='floor'?0:1;ground();
  if(bw<1&&bot){bot.hand('L',tmp);bot.hand('R',tmp2);tmp.add(tmp2).multiplyScalar(.5);tmp.x+=K.k*.07*near();tmp.y-=.05;tmp.z+=.35;B.lerpVectors(tmp,B,bw*bw)}
  const r=hands?mix(.35,K.R0,clamp((mt-.75)/.6,0,1)):br;if(hands)br=r;
  ball.radius(br);ball.group.scale.setScalar(Math.max(.01,out(bs)));ball.group.position.copy(B);ball.spin(ang);ball.contact(mode==='ball'||mode==='perch'?1:0);ball.group.visible=bs>.01;if(bs>.01)ball.update(dt)}
 function look(dt){if(!bot)return;lookT=Math.max(0,lookT-dt);const now=performance.now(),fresh=pointer.at>0&&(!pointer.touch||now-pointer.at<1500);
  if(intro>=0&&intro<T3+1.0*haste)return bot.look(null);
  if(mode==='perch'){if(mail.t>=0){mail.t<.38?ropes[0].at(clamp(mail.t/.34,0,.9),eye):ropes[2].at(clamp((mail.t-.46)/.25,.1,1),eye);eye.z+=4;return bot.look(eye)}if(lookT>0){const r=root.getBoundingClientRect(),c=chat.getBoundingClientRect();return bot.look(at(c.left-r.left+c.width*.4,c.top-r.top+c.height*.55,8,eye))}}
  if(mode==='ball'&&Math.abs(fv)>.05)return bot.look(null);
  if(mode==='seat'&&rk){eye.set(P.x-K.k*.9,P.y-K.k*(shown!==target?1.1:.35),K.k*1.1);return bot.look(eye)}
  if(mode==='seat'&&hover){bot.hand('L',eye);eye.z+=2;return bot.look(eye)}
  if(fresh){const r=root.getBoundingClientRect();at(pointer.x-r.left,pointer.y-r.top,K.k*1.5+2,eye);return bot.look(eye)}
  if(mode==='seat'){const c=T%7;if(c<1.4){bot.hand('L',eye);eye.z+=2}else eye.set(P.x*.55,P.y*.4+1,K.D*.7);return bot.look(eye)}
  bot.look(null)}
 function strands(dt,now){const on=mode==='perch'&&bot&&!mv.on&&f>.95&&!leaving;ends=now?(on?1:0):clamp(ends+(on?dt/.42:-dt/.14),0,1);const vis=ends>.01&&bot;
  if(!vis){ropes.forEach(r=>r.hide());knots.forEach(k=>k.group.visible=false);return}
  const l=bot.hand('L',tmp).clone(),r=bot.hand('R',tmp2).clone(),e=out(ends),A=gap.chat,C=gap.card;ropes.forEach(q=>q.thickness=K.small?.20:.17);
  // chat -> his left hand -> right hand -> card: all three are one yarn
  const a=l.clone().lerp(A,e);a.y+=Math.sin(Math.PI*e)*1.6*(1-ends);ropes[0].set(a,l,K.small?.01:.05);knots[0].group.position.copy(a);knots[0].group.visible=!K.small&&ends>.3;
  if(K.small){ropes[1].hide();ropes[2].hide()}
  else{const m=l.clone().add(r).multiplyScalar(.5),k=pos.k;m.z+=k*.10;m.y-=k*.055;const pts=[];for(let i=0;i<=12;i++){const q=i/12,b=1-q;pts.push([0,1,2].map(j=>{const c=[l.x,l.y,l.z],d=[r.x,r.y,r.z],n=[m.x,m.y,m.z];return b*b*c[j]+2*b*q*(2*n[j]-(c[j]+d[j])/2)+q*q*d[j]}))}ropes[1].set(pts);
   const c=r.clone().lerp(C,e);c.y+=Math.sin(Math.PI*e)*1.6*(1-ends);ropes[2].set(r,c,.05);knots[1].group.position.copy(c);knots[1].group.visible=ends>.3}
  if(mail.t>=0){const t=mail.t+=dt;ropes[0].bump(t<.37?inout(clamp(t/.34,0,1)):null,2);
   if(K.small){if(t>.37){bot.play('nod');arrived()}}
   else{const y=t<.34?.30:t<.40?.05:-.34;bot.set({yaw:y});ropes[1].bump(t>=.33&&t<.49?clamp((t-.33)/.14,0,1):null,2);ropes[2].bump(t>=.46?out(clamp((t-.46)/.25,0,1)):null,2);
    if(t>.72){bot.set({yaw:0});bot.play('nod');arrived()}}}
  ropes.forEach(q=>q.update(dt));knots.forEach(k=>k.update(dt))}
 function yarn(){ // who holds the loose end; it goes round his head, not across it
  if(bot&&(mode==='floor'||mode==='watch'||mode==='ball')&&!leaving){bot.group.localToWorld(tmp2.set(0,.62,0));cloth.avoid(tmp2,pos.k*.42)}else cloth.avoid(null);
  if(intro>=0)return;if(f>=.9995&&mode!=='seat'){return}
  if(drag&&!drag.free&&drag.d>8){const q=clamp(drag.d/60,0,1);cloth.feed(null);if(bot&&mode==='seat')cloth.hold(bot.hand('L',HP).lerp(drag.p,q),{pull:.5*q});else cloth.hold(HP.copy(drag.p),{pull:.6,hang:2});return}
  // on the run he reels the yarn into his mitten, so no loose end whips about
  if(mode==='seat'&&bot&&rk&&held){bot.hand('L',HP);cloth.hold(HP,{hang:1.2});cloth.feed(tipP.copy(HP).add(reelAt));return}
  if(mode==='seat'&&bot){cloth.feed(null);if(held)cloth.hold(bot.hand('L',HP),{hang:hover?2.0:2.5});else cloth.hold(null);return}
  if((mode==='floor'||mode==='watch')&&bot&&bs<.05){cloth.feed(null);cloth.hold(bot.hand(paw(),HP),{hang:1.5});return}
  if(bs>=.05){const w=clamp(Math.abs(fv)*.8,.25,.9);cloth.hold(null);tmp.copy(cloth.front().position);ball.yarnPoint(tmp,HP,1);cloth.feed(HP);return}
  cloth.rest()}
 const last=world.rope({thickness:.42});scene.add(last.mesh);let reel=1;
 function reeled(dt){if(reel>=1){last.hide();return}reel=Math.min(1,reel+dt/.24);const e=reel*reel;ball.yarnPoint(null,tmp);last.set(tmp2.lerpVectors(tailP,tmp,e),tmp,.05*(1-e));last.update(dt);if(reel>=1)last.hide()}
 const reelAt=new V3(.05,-.45,-.35),tailP=new V3();const gp={x:-1e4,y:0},X1=new V3(1,0,0);
 let said='',wide=0,slim=0; // the label under the yarn in one line: beside him on the left if there is room for it, else on the right in two lines
 function button(){const on=mode==='seat'&&held&&!mv.on&&intro<0&&f<.02&&!rk||!!(drag&&drag.d>0);grip.classList.toggle('ready',on);if(!on||drag)return;bot?bot.hand('L',tmp):tmp.copy(HP);cloth.tip&&tipP.copy(cloth.tip());tmp.lerp(tipP,.35);px(tmp,tmp2);
  if(Math.abs(tmp2.x-gp.x)+Math.abs(tmp2.y-gp.y)>3||gp.x<0){gp.x=tmp2.x;gp.y=tmp2.y;grip.style.transform=`translate(${gp.x.toFixed(1)}px,${gp.y.toFixed(1)}px)`}
  if(hint?.style.visibility)hint.style.visibility='';if(hint&&said!==hint.textContent){grip.dataset.label='far';wide=hint.offsetWidth;grip.dataset.label='right';slim=hint.offsetWidth;if(wide)said=hint.textContent}const edge=px(tmp.copy(P).addScaledVector(X1,-K.k*.36),tmp2).x,far=(K.two||W<1400)&&edge-wide>6;grip.dataset.label=far?'far':'right';if(far)grip.style.setProperty('--far',(gp.x-edge|0)+'px');else grip.style.setProperty('--slide',Math.min(0,Math.floor(W-8-gp.x-26-slim))+'px')}
 function tell(){const v=Math.round(f*1e4)/1e4;if(v!==sent){sent=v;bus.emit('hero:f',{f:v})}}

 function update(dt,t){const was0=f;T+=dt;mt+=dt;const pr=ctx.progress(root);
  if(intro>=0&&(scrollY>40||pr>.02||drag))skip();if(back&&pr<.01&&f<.002)back=0;
  if(first&&intro<0&&snapF){f=pr}
  if(intro>=0){story(dt*haste);fv=0}
  else{const want=Math.max(pr<.03?0:pr,auto,drag&&!drag.free?drag.f:0);if(reknit(dt,want))fv+=((f-was0)/Math.max(dt,.004)-fv)*Math.min(1,dt*9);else{const d=want-f;let lim=1.4;
   if(auto&&pr<1&&want===auto){lim=mode!=='ball'&&mode!=='perch'&&f<.5?(f<K.fs?.115:mode==='floor'||mode==='seat'?0:.3):mix(.26,.62,sst(.1,.4,f))*mix(1,.42,sst(.82,1,f));if(mode==='floor'||mode==='seat')lim=Math.min(lim,Math.max(0,K.fs-f)/Math.max(dt,.004))}
   else if(back)lim=.95;if(hurry===2)lim=6;
   const s=clamp(d*Math.min(1,dt*(auto||back?14:9)),-lim*dt,lim*dt),was=f;f=Math.abs(d)<.0006?want:clamp(f+s,0,1);fv+=((f-was)/Math.max(dt,.004)-fv)*Math.min(1,dt*9);if(hurry===2&&f===want)hurry=0}
   if(auto&&f>.9995&&pr<1){f=1;auto=0;bus.emit('hero:open');if(ctx.progress(root)<1)auto=1}else if(auto&&pr>=1)auto=0;
   choose(want)}
  if(sx!==seat.x){sx+=(seat.x-sx)*(1-Math.exp(-dt*7));if(Math.abs(sx-seat.x)<.01)sx=seat.x}if(glad&&T>glad){glad=0;bot?.mood('neutral')}
  cloth.f(f);if(T-moved>.3&&(mode==='perch'||f>.8)){moved=T;spots()}
  const need=place(false);ballStep(dt,need);
  if(bot){const g=bot.group;
   if(mode==='ball'){const s=clamp(fv*5.2,-3,3),a=Math.abs(s)<.12?0:Math.sign(s)*Math.max(.7,Math.abs(s));if(a)dir=Math.sign(a);bot.set({speed:a,yaw:.62*dir,radius:br/pos.k});ang+=-bot.stride(a,'ballrun')*pos.k*dt/br}
   else if(mode==='floor'&&bs>0)ang-=dt*16;
   const k=spot(mode,tmp);
   if(mv.on){mv.t+=dt*(hurry===1?2.2:1);const q=clamp(mv.t/mv.d,0,1);P.lerpVectors(mv.a,tmp,q);const up=Math.max(0,tmp.y-mv.a.y)*.40+mv.h;P.y+=4*up*q*(1-q)-0;pos.k=mix(mv.ka,k,q);if(q>=1){mv.on=false;land()}}
   else{P.copy(tmp);pos.k=k}
   if(leaving){leaving+=dt;const q=clamp(leaving/.25,0,1);P.z+=Math.min(1,q*2.2)*(br*bs+K.k*.32);P.y+=K.k*.35*Math.sin(q*Math.PI*.8)-q*q*(P.y+K.VH/2+K.k*1.2)}
   if(intro<0||bot.whole)g.visible=true;g.position.copy(P);g.scale.setScalar(pos.k);look(dt);bot.update(dt,t);if(f<.99)cloth.cast(g.visible?bot:null,intro>=0?.95*sst(.25,1,(intro-T1)/(T2-T1)):.95);invite(dt)}
  if(f>=.9995&&was0<.9995&&bs>.5){reel=0;tailP.copy(cloth.front().position)}if(f<.9995)reel=1;strands(dt);yarn();reeled(dt);button();cloth.update(dt);tell();
  FU.uA.value=sst(.72,.98,f)*(K.small?0:1);FU.uP.value.set(B.x,-5);FU.uB.value.set(B.x,B.z,br*bs,bs*(bw>.9?1:0));floor.visible=FU.uA.value>0;
  if(!leaving&&intro<0)snapF=false}
 function invite(dt){if(mode!=='seat'||!held||mv.on||rk||intro>=0||hover||drag){idle=0;return}const a=idle;idle+=dt;const at0=phone?4:5,hit=x=>a<x&&idle>=x&&told<(phone?1:2);
  if(hit(at0)){told++;bot.play('tug');cloth.twitch(1)}if(a<at0+.3&&idle>=at0+.3&&told<=1)cloth.twitch(.8);if(!phone&&a<12&&idle>=12&&told<9){told=9;bot.play('shrug')}}

 function enter(r){bot=r;leaving=0;scene.add(r.group);r.reset();r.whole=true;r.ground.visible=false;r.wall.visible=false;r.yarn=K.small?.012:.0145;r.loose=false;r.yarnTo=null;r.knit(1);r.mood('neutral');size();
  if(first&&intro>=0){first=false;mode='seat';r.whole=false;r.group.visible=false;r.knit(.001);r.play('sit',{seat:0});P.copy(seat);pos.k=K.k;mv.on=false;return}
  first=false;const pr=ctx.progress(root),v=Math.max(pr,f),m=v<.03?'seat':v>(K.small?.90:.975)?'perch':'ball';mode='off';mv.on=false;bs=m==='seat'||m==='perch'&&K.small?0:1;bw=1;br=ballR(v);ground();spots();
  const s=snapF;snapF=true;go(m);snapF=s;pos.k=spot(m,P);
  if(!calm&&!s){mv.a.copy(P);mv.a.y=-K.VH/2-K.k;mv.a.z+=(br*bs+K.k*.32)*1.6;mv.on=true;mv.t=0;mv.d=.42;mv.h=K.k*.35;mv.ka=pos.k;mv.pose=null;mv.then=null;if(m==='seat'){press(false);held=false}}}
 function leave(){leaving=.0001;held=false;press(false);if(mail.t>=0)arrived();setTimeout(()=>{if(leaving){bot=null;mode='off';leaving=0}},240);if(calm){bot=null;mode='off'}}
 function still(){const pr=Math.max(ctx.progress(root),auto);if(back){auto=0;back=0;f=0}else f=pr>=1?1:0;if(calm&&f<1&&auto)f=1;intro=-1;snapF=true;cloth.f(f);place(true);ground();const m=f>=1?'perch':'seat';
  if(bot){leaving=0;mode='off';press(false);go(m);bs=m==='perch'&&!K.small?1:0;ball.group.visible=bs>0;ground();spots();pos.k=spot(m,P);bot.group.position.copy(P);bot.group.scale.setScalar(pos.k);bot.group.visible=true;bot.look(null);for(let i=0;i<90;i++)bot.update(1/60,i/60);bot.steady?.(9)}
  if(bs){ball.radius(br,true);ball.group.scale.setScalar(1);ball.group.position.copy(B);ball.contact(1);ball.update(.016)}
  if(m==='seat'&&bot){cloth.feed(null);cloth.hold(bot.hand('L',HP),{hang:2.5,snap:true});cloth.cast(bot)}else cloth.rest();for(let i=0;i<90;i++){if(m==='seat'&&bot)cloth.cast(bot);cloth.update(1/60)}
  strands(.016,true);button();tell();FU.uA.value=f*(K.small?0:1);FU.uP.value.set(B.x,-5);FU.uB.value.set(B.x,B.z,br*bs,bs);floor.visible=f>0}
 return{scene,camera,layout,update,enter,leave,still,awake:()=>!!bot||!!rk||shown!==target||cloth.awake()||intro>=0||(bs>0&&bs<1)||mode==='off'&&ends>0,
  // for tests
  replay(){intro=0;story.g=0;f=1;auto=drag=back=0;held=false;press(false);first=true;if(bot)enter(bot)},get state(){return{shown,target,rk:rk&&{...rk},sunk:sunk(),f,mode,mt,bs,bw,br,auto,back,intro,held,ends,move:mv.on,k:pos.k,VH:K.VH,VW:K.VW}},cloth,K,open(){auto=1}}}
