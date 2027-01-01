// The last scene: the visitor's name goes into a real cloth while it is typed. He runs along the top edge with a needle longer than
// himself; its tip is always in the loop that is being made (cloth.stitchPoint), the yarn goes loop -> his right hand -> the ball.
// Done, he steps aside, looks at the work and then at the visitor. 'sent' ties the end into a bow, 'back' is a wave.
//
// World units are loops of the cloth: 1 wide, cloth.H tall, (0,0) is the middle of the picture. RS = his height in loops.
import {createCloth} from '../cloth/cloth.js';
import {fit,clean} from '../cloth/glyphs.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},PI=Math.PI;
// what stands on the cloth while the field is empty
const empty=()=>window.LANG?.t('tag')||'Ձեր գործը';let EMPTY=empty();

export default async function(ctx,root){EMPTY=empty();
 const{THREE,renderer,world,phone,bus}=ctx,V3=THREE.Vector3,scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(10,1,1,900),robot=world.robot,G=robot.group,field=document.getElementById('biz');
 const cloth=createCloth({THREE,renderer,phone,over:{breeze:false,yarn:false}});scene.add(cloth.group);
 const BT=.024,ball=world.ball({color:'lime',thickness:BT,radius:.17}),yarnA=world.rope({color:'lime',thickness:.2}),yarnB=world.rope({color:'lime',thickness:.2}),bow=world.rope({color:'lime',thickness:.3,segments:70}),knot=world.ball({color:'lime',thickness:.05,radius:.15});
 const nf=world.kit.frame(1);nf.U.uFloor.value=-1e5;const needle=world.kit.stick(nf,{r:.1});scene.add(ball.group,yarnA.mesh,yarnB.mesh,bow.mesh,knot.group,nf.group);knot.group.visible=false;

 /* ---------- place ---------- */
 let w=0,h=0,VW=46,VH=16,RS=6,u=1,text='',shown='',strip=false;
 // the name starts exactly under the heading of the page, whatever the size of its loops
 const SIZES=[1,.78,.66,.56,.48,.40];let head=6,edge=2;
 const opts=t=>{const tail=t===EMPTY||strip?Math.min(edge,1.6):4.9*bowS(),set=(z,q,g=2)=>fit(t,z,k=>({cols:(VW-edge-q)/k,rows:(VH-head)/k/cloth.H-g}));const S=w<700?[...SIZES,.35,.31]:SIZES;let f=set(S,tail);if(f.cut||f.font!=='bold'){const g=set(S,1.1,1);if(g.font==='bold'&&!g.cut||f.cut)f=g}const vis=Math.floor((VH-head)/f.k/cloth.H);
  return{lines:f.lines.map(l=>l.str),size:f.k,left:edge/f.k+.5,margin:0,font:f.font,top:Math.max(f.up+1,Math.round((vis-f.h-f.dn)*.46))}};
 const bowS=()=>clamp(RS*.17,.7,phone||w<700?.9:1.05); // room for the bow after the last letter
 function layout(W,H){w=W;h=H;strip=w<=700&&h<220;VW=w<520?26:w<900?34:mix(40,46,sst(900,1440,w));u=VW/w;VH=h*u;
  const rp=strip?clamp(h*.40,56,72):w<=700?clamp(h*.40,92,124):clamp(h*.375,120,240);RS=rp*u;
  head=RS*1.15;edge=clamp(Math.max(18,Math.min(96,w*.04),(w-1640)/2)*u,1,VW*.12);cloth.layout({VW,VH,head,pattern:{text:text||EMPTY,...opts(text||EMPTY)}});cloth.view(camera,w/h);camera.near=camera.position.z*.6;camera.far=camera.position.z*1.4;camera.updateProjectionMatrix();
  shown=text;G.scale.setScalar(own?RS:1);ball.group.scale.setScalar(RS);yarnA.thickness=yarnB.thickness=clamp(RS*.026,.15,.24);bow.thickness=yarnA.thickness*1.5;if(own)robot.lod(rp*ctx.dpr());
  X=clamp(X,left(),right());if(!busy())X=home();V=0;bx=X+.74*RS;reseat();snap=true}
 const left=()=>-VW/2+.45*RS,right=()=>VW/2-1.02*RS;
 const last=()=>{const l=cloth.letters();return l[l.length-1]};
 // nothing written yet and the cursor is in the field: he waits where the first letter will be
 const waits=()=>focused&&!text;
 const home=()=>{const l=last();if(waits())return clamp((cloth.letters()[0]?.x0||0)+.50*RS,left(),right());return clamp(l?Math.max(...cloth.letters().map(q=>q.x1))+.62*RS:0,left(),right())};

 /* ---------- state ---------- */
 let own=false,away=0,air=false,lift=0,lv=0,X=0,V=0,yaw=0,yw=0,time=0,pd=0,snap=true,bx=0,ba=0,run=null,gaze='you',focused=false,touched=-9,tied=0,tieW=0,tv=0,step=0,working=0,snapped='',cue=null,greeted=false;
 const P=new V3(),T=new V3(),A=new V3(),B=new V3(),a=new V3(),b=new V3(),hr=new V3(),hl=new V3(),eye=new V3(),q=new V3(),bp=new V3(),tz=new V3(),v=new V3();let seat=null;
 const busy=()=>cloth.stitchPoint().active;
 const top=x=>cloth.surface(x).y-.06;
 function reseat(){if(seat){seat.release();seat=null}if(own&&!air&&!away){const s=cloth.surface(X);seat=cloth.dent(X,s.y-.5,.10,RS*.36,{hold:true,depth:.35})}}
 const see=n=>{gaze=n};
 function target(){ // where he looks
  if(gaze==='loop')return eye.copy(T);if(gaze==='name'){const l=cloth.letters();return l.length?eye.set((l[0].x0+l[l.length-1].x1)/2,l[0].bottom,1):null}
  if(gaze==='field'&&field){const f=field.getBoundingClientRect(),r=root.getBoundingClientRect();return eye.set((f.left+Math.min(f.width,420)*.4-r.left-w/2)*u,Math.min(-VH/2-1,(h/2-(f.top+f.height*.6-r.top))*u),RS*.9)}
  if(gaze==='way')return eye.set(X+Math.sign(V||1)*RS*2,top(X),RS);
  const o=ctx.pointer.over(root);return o?eye.set((o.x-w/2)*u,(h/2-o.y)*u,RS*1.4):eye.set(X*.8,top(X)+RS*.5,camera.position.z)}
 function setName(t){t=clean(t);if(t===text)return;text=t;touched=time;tieW=0;if(!w)return;
  const c=text||EMPTY;cloth.setText(c,{animate:!ctx.calm&&performance.now()-seen<400,...opts(c)});shown=text;if(ctx.calm){X=home();bx=X+.74*RS;snap=true}}

 /* ---------- what he does; one yield is one frame ---------- */
 function*life(){for(;;){
   if(cue){const c=cue;cue=null;yield*(c==='sent'?tie():hello());continue}
   if(busy()){yield*work();continue}
   if(Math.abs(home()-X)>.06*RS){yield*go(home);continue}
   yield*rest()}}
 const feet=()=>{const s=V/RS/robot.stride(1,'tightrope');robot.set({speed:clamp(s,-6,6),yaw,line:(V<0?-1:1)*PI/2,carry:true})};
 function drive(goal,vm,acc){const d=goal-X,ab=Math.abs(d),s=Math.sign(d),wv=s*Math.min(vm,Math.sqrt(2*acc*ab)+.02);V+=(wv-V)*(1-Math.exp(-pd*11));if(Math.abs(V*pd)>ab){V=d/Math.max(pd,1e-3)*.6}X=clamp(X+V*pd,left(),right())}
 function*hands(){if(robot.base!=='tightrope'){robot.play('tightrope',{speed:0,line:PI/2,yaw,carry:true,ease:.18});working=1;for(let t=0;t<.10;t+=pd)yield}}
 // the tip is in the current loop; he keeps a little to the right of it and runs when the letters go on
 function*work(){see('loop');robot.mood('focused');working=1;yield*hands();let quiet=0;while(quiet<.55&&!cue){const on=busy();quiet=on?0:quiet+pd;const g=clamp(P.x+.42*RS,left(),right());yw=Math.abs(V)>1.5*RS?Math.sign(V)*.7:-.28;if(Math.abs(g-X)>(Math.abs(V)>.1?.03:.20)*RS)drive(g,(Math.abs(g-X)>2*RS?11:5)*RS,(Math.abs(g-X)>1.5*RS?40:16)*RS);else V*=Math.exp(-pd*14),X=clamp(X+V*pd,left(),right());feet();if(!on&&quiet>.15)see('name');yield}}
 function*go(where){see('way');yield*hands();for(let t=0;t<2.5;t+=pd){const g=where();if(Math.abs(g-X)<.02*RS||busy()||cue)break;yw=Math.sign(g-X)*.75;drive(g,(Math.abs(g-X)>2*RS?4.5:1.7)*RS,8*RS);feet();yield}V=0;yw=-.25;feet()}
 // steps back: the name first, then the visitor, the needle stands beside him
 function*rest(){yw=-.16;V=0;robot.play('hold',{side:'R'});working=0;robot.mood('happy');see('name');let t=0,n=0;const fresh=text&&snapped!==text;for(;t<(fresh?1.1:.5);t+=pd){if(busy()||cue)return;yield}
  if(fresh){snapped=text;robot.play('nod');cloth.twitch?.(0);see('you');for(t=0;t<.7;t+=pd){if(busy()||cue)return;yield}}
  if(!text&&!greeted){greeted=true;see('field');robot.play('point',{at:fieldPoint(),side:'L',duration:1.6});for(t=0;t<1.7;t+=pd){if(busy()||cue)return;yield}}
  robot.mood(text?'happy':'curious');for(t=0;;t+=pd){if(busy()||cue||Math.abs(home()-X)>.06*RS)return;const c=t%7;
   see(time-focusAt<1.5||focused&&(!text||c<3)?'field':text&&c<2?'name':'you');if(!text&&!focused&&Math.floor((t+4)/11)>n&&n<2){n++;robot.play('point',{at:fieldPoint(),side:'L',duration:1.5})}yield}}
 const fieldPoint=()=>{const g=gaze;gaze='field';const p=target().clone();gaze=g;return p};
 function*tie(){yield*go(home);see('loop');robot.mood('focused');yield*hands();robot.play('tug');for(let t=0;t<.26;t+=pd)yield;if(text){tieW=1;tv=9}cloth.dent(P.x,P.y,-.2,2,{osc:6,life:.4});for(let t=0;t<.30;t+=pd)yield;robot.mood('happy');robot.play('hold',{side:'R'});working=0;see('you');robot.play('cheer',{duration:1.1});for(let t=0;t<1.2;t+=pd){if(cue||busy())return;yield}}
 function*hello(){tieW=text?1:0;V=0;working=0;robot.play('hold',{side:'R'});robot.mood('happy');see('you');yw=0;for(let t=0;t<.25;t+=pd)yield;robot.play('wave',{side:'L',duration:1.6});for(let t=0;t<1.7;t+=pd){if(busy())return;yield}}

 let focusAt=-9,seen=-1e9,odd=0;
 // another language: only the word of an empty field is ours to change, a name stays as it was typed. In sight he sews it, otherwise it is just there
 document.addEventListener('lang',()=>{const e=empty();if(e===EMPTY)return;EMPTY=e;if(text||!w)return;if(ctx.calm){const s=window.__site?.stage;if(s)return s.refit('contact')}
  const r=root.getBoundingClientRect(),on=r.bottom>0&&r.top<innerHeight&&!document.hidden;cloth.setText(EMPTY,{animate:!ctx.calm&&on&&performance.now()-seen<400,...opts(EMPTY)});snapped='';snap=!on});
 bus.on('name',e=>setName(e.text));bus.on('name:focus',e=>{focused=e.on!==false;if(focused){focusAt=time;greeted=true;if(own&&!air&&!busy()&&working===0)robot.play('nod')}});
 bus.on('sent',()=>{if(own)cue='sent';else tieW=text?1:0});bus.on('back',()=>{if(own)cue='back';tieW=text?1:0});

 function enter(){own=true;away=0;air=!ctx.calm;scene.add(G);if(robot.ground)robot.ground.visible=false;robot.reset();robot.turn=.45;robot.loose=false;robot.lod(RS/u*ctx.dpr());G.scale.setScalar(RS);if(!busy())X=home();else X=clamp(P.x+.42*RS,left(),right());V=0;lift=ctx.calm?0:1.25;lv=-1;yw=yaw=-.16;robot.mood('surprised');robot.play('tightrope',{speed:0,line:PI/2,yaw,carry:false});working=2;cue=null;run=life()}
 function leave(){away=1e-3;lv=0;run=null;working=2;seat?.release();seat=null;robot.mood('neutral')}

 /* ---------- one frame ---------- */
 const curve=new THREE.CatmullRomCurve3([[-.95,-1.55,.05],[-.38,-.6,.1],[.02,0,.1],[-1.0,.78,.2],[-1.95,.72,.1],[-1.85,-.12,.1],[-.9,-.18,.2],[0,.05,.35],[.9,-.18,.2],[1.85,-.12,.1],[1.95,.72,.1],[1.0,.78,.2],[-.02,0,.1],[.42,-.62,.1],[1.05,-1.45,.05]].map(p=>new V3(...p))).getPoints(52);
 function frame(dt){time+=dt;pd=dt;seen=performance.now();
  // the cloth must stand at the size the text was set in; if a change was cut short, set it again
  if(!busy()&&Math.abs(cloth.size().loop-(cloth.info().size||1))>1e-3){if((odd+=dt)>.8){odd=0;cloth.layout({VW,VH,head:head+=1e-4,pattern:{text:text||EMPTY,...opts(text||EMPTY)}})}}else odd=0;
  if(own&&!away){if(air){lift+=lv*dt;lv-=16*dt;if(lift<=0){lift=0;air=false;const s=cloth.surface(X);cloth.dent(X,s.y-.5,.42,RS*.40);reseat();robot.mood('neutral')}}else if(dt>0)run?.next()}
  if(away){away+=dt;if(away>.04){lv+=62*dt;lift+=lv*dt}}
  yaw+=(yw-yaw)*(1-Math.exp(-dt*10));const live=busy(),sp=cloth.stitchPoint(),e=last();
  // the loop he works at; when nothing is being made, the end of the last letter
  if(live)q.copy(sp);else if(waits()&&e){const f=cloth.letters()[0];q.set(f.x0+.6,f.top-.4,.5)}else if(e)q.set(e.x1-.25,e.bottom+cloth.H*.55,.5);P.copy(q);if(tieW&&own&&!away)q.copy(hr);T.lerp(q,snap?1:1-Math.exp(-dt*(live?60:12)));
  if(own){const s=cloth.surface(X);if(seat)seat.set({x:X,y:s.y-.5});G.position.set(X,top(X)+Math.max(0,lift)*RS,.02*RS);if(robot.base==='tightrope'||working===0)robot.set({yaw});G.rotation.y=robot.base==='hold'?yaw:0;robot.turn+=((gaze==='loop'||gaze==='name'?.45:gaze==='field'?.5:1)-robot.turn)*(1-Math.exp(-dt*8));robot.look(target());robot.update(dt,time);robot.hand('R',hr);robot.hand('L',hl)}
  // the needle: in the loop, standing beside him, or left stuck in the edge
  if(own&&working===1&&!away){const k=.5+.5*Math.sin(time*(live?26:0));b.copy(tieW?P:T);b.z=.30+(live?.75*k:.3);a.copy(hr).add(hl).multiplyScalar(.5);v.copy(a).sub(b);const far=v.length();v.divideScalar(far);if(far>2.1*RS)b.copy(a).addScaledVector(v,-2.1*RS);a.addScaledVector(v,.10*RS)}
  else if(own&&working===0&&!away){a.set(hr.x+.02*RS,top(hr.x)+.94*RS,hr.z);b.set(hr.x-.04*RS,top(hr.x)+.02,hr.z*.8);v.copy(a).sub(b)}
  else{const x=home()-.40*RS;b.set(x,top(x)-1.6,.2);a.set(x-.16*RS,top(x)+.92*RS,.25*RS)}
  const k=snap?1:1-Math.exp(-dt*(working===1?live?34:20:13));A.lerp(a,k);B.lerp(b,snap?1:working===1&&live?1-Math.exp(-dt*70):k);needle.set(A.toArray(),B.toArray());
  // the ball follows him along the edge like a dog; the longer the name, the smaller it is
  const n=[...text].length,R=mix(.185,.115,clamp(n/22,0,1)),g=clamp((own?X:home())+.74*RS,-VW/2,VW/2-.22*RS),o=bx;bx+=(g-bx)*(snap?1:1-Math.exp(-dt*5.5));if(own&&!air&&!away&&o>=X)bx=Math.min(VW/2-.2*RS,Math.max(bx,X+.56*RS));ba+=(bx-o)/(R*RS);ball.radius(R,snap).spin(ba);ball.update(dt);ball.group.position.set(bx,top(bx)+ball.r*RS,.05*RS);
  const held=own&&!away&&!air;if(held){q.copy(working===1?hr:hr);tz.copy(T);tz.z=.95;const D=tz.distanceTo(q)/RS,L=cloth.info().lines;const mx=Math.max(0,...cloth.letters().map(c=>c.x1))+.9;if(tieW&&tz.distanceTo(q)<RS*.12+.8)yarnA.hide();else if((L>1||q.x<mx+.2)&&!live&&!tieW&&!waits()&&working!==1){const sw=.10*Math.sin(time*1.3);yarnA.set(new THREE.CatmullRomCurve3([tz,v.set(mix(T.x,mx,.7),T.y-.5,1).clone(),new V3(mx+sw*.5,T.y+.9,1.05),new V3(mx+.25+sw,top(mx)-.8,1.1),q.clone()]).getPoints(36))}else yarnA.set(tz,q,D>2?.03:working===1?.08:.14);ball.yarnPoint(q,bp);yarnB.set(q,bp,.22)}else{ball.yarnPoint(T,bp);yarnA.set(T,bp,.10);yarnB.hide()}
  if(snap){yarnA.still();yarnB.still()}yarnA.update(dt);yarnB.update(dt);
  // the bow
  for(let i=0;i<2;i++){tv+=((tieW-tied)*420-tv*22)*dt/2;tied+=tv*dt/2}if(snap||ctx.calm){tied=tieW;tv=0}if(tied>.02&&e){const s=bowS()*tied,x=Math.min(e.x1+2.6*bowS(),VW/2-2.1*bowS()),y=mix(e.bottom,e.top,.42);v.set(x,y,.75);bow.set(curve.map(p=>[x+p.x*s,y+p.y*s,.75+p.z*s]));knot.group.visible=true;knot.group.position.set(x,y,.75+.32*s);knot.group.scale.setScalar(s*2.1)}else{bow.hide();knot.group.visible=false}bow.update(dt);knot.update(dt);
  if(own)cloth.cast(robot);else cloth.shadow(null);snap=false;return cloth.update(dt)}

 let moving=true;
 return{scene,camera,layout,enter,leave,
  update(dt){if(own&&G.parent!==scene){own=false;away=0;lift=0;run=null;working=2;seat?.release();seat=null}const was=bx;moving=frame(dt)||Math.abs(was-bx)>1e-3||Math.abs(tieW-tied)>.01},
  awake:()=>own||moving,
  still(){own=G.parent===scene;air=false;lift=away=0;run=null;X=home();if(own){robot.play('hold',{side:'R'});working=0;yaw=yw=-.16;robot.mood('happy');gaze='you'}else working=2;snap=true;for(let i=0;i<45;i++){if(i===44)snap=true;frame(1/30)}cloth.settle?.(2)},
  _:{cloth,get s(){return{X,V,working,own,lift,RS,VW,VH,home:home(),busy:busy(),tied,base:robot.base,text,info:cloth.info(),letters:cloth.letters().length}}}}}
