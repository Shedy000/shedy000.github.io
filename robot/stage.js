// One WebGL renderer, one knitted robot, many places on the page.
//
//   const stage = await startStage({roots, bus, onReady, onFail})
//     roots    elements with data-scene="hero|services|process|contact"; each loads ./scenes/<name>.js
//     bus      optional, made here when missing (page.js passes its own so that events work without WebGL)
//     onReady  (name)       the first real picture of that scene is on the page
//     onFail   (name, err)  that scene is out (missing file, exception); the others go on. name null: the context is gone
//   Throws when there is no usable WebGL2 or the knit world cannot be built.
//
// Scene module: export default async (ctx, root) => ({layout(w,h), update(dt,t), scene, camera, enter(robot), leave(), awake(), still()})
//   layout(w,h)   css px of the root. Called before the first update and after every real change of size or pixel ratio
//   update(dt,t)  seconds, dt <= .05. Only while on screen. The scene that has the robot calls robot.update(dt,t) itself
//   enter(robot)  robot.group is free (no parent, position 0, scale 1): add it to your scene
//   leave()       250 ms to walk off; after that the stage takes robot.group out of the scene by itself
//   awake()       false = nothing moves, keep the last picture. Missing = always awake
//   still()       reduced motion: update() is never called; still() must put everything (the robot too) into its finished pose.
//                 It is called after layout, enter, leave and every bus event, then one picture is drawn
// ctx, more than the contract asks for: rect(root) this frame's {left,top,width,height,vh}, pointer.at / pointer.touch, dpr()
// ctx.progress(root): inside [data-pin] the share of the pin (data-span="0.82" = reaches 1 there; class "open" = 1),
//   elsewhere 0 when the root's top meets the bottom of the window and 1 when its bottom leaves at the top.
import * as THREE from 'three';
import {createKnitWorld} from './bot/knitworld.js';

const clamp=(x,a,b)=>x<a?a:x>b?b:x,LEAVE=250,LINE=.55,HYST=.10;

export function makeBus(){const b=new EventTarget();
 b.on=(name,fn)=>{const h=e=>fn(e.detail||{});b.addEventListener(name,h);return()=>b.removeEventListener(name,h)};
 b.emit=(name,data={})=>b.dispatchEvent(new CustomEvent(name,{detail:data}));return b}

export async function startStage({roots,bus=makeBus(),onReady,onFail}){
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,phone=matchMedia('(pointer:coarse)').matches||Math.min(innerWidth,innerHeight)<500;
 const gl=document.createElement('canvas');
 const renderer=new THREE.WebGLRenderer({canvas:gl,antialias:true,alpha:true,powerPreference:'high-performance',failIfMajorPerformanceCaveat:true});
 renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.setClearColor(0,0);renderer.setScissorTest(true); // the shaders write sRGB themselves
 const top=()=>Math.min(devicePixelRatio||1,phone?1.5:2);let dpr=top(),native=devicePixelRatio;renderer.setPixelRatio(dpr);
 const world=await createKnitWorld({THREE,renderer,phone}),robot=world.robot;

 /* ---------- what every scene gets ---------- */
 const forced=new Map(),frame=new Map();let vh=innerHeight;
 const rect=root=>{let r=frame.get(root);if(!r){const b=root.getBoundingClientRect();r={left:b.left,top:b.top,width:b.width,height:b.height,vh};frame.set(root,r)}return r};
 const progress=root=>{const n=root.dataset.scene;if(forced.has(n))return forced.get(n);
  const pin=root.closest('[data-pin]'),r=rect(root);if(pin){if(pin.classList.contains('open'))return 1;const run=pin.offsetHeight-vh;if(run>8)return clamp(-pin.getBoundingClientRect().top/(run*(+pin.dataset.span||1)),0,1);if(pin.dataset.pin==='hero')return 0}
  return clamp((vh-r.top)/(vh+r.height),0,1)};
 const pointer={x:innerWidth/2,y:innerHeight/2,down:false,touch:false,at:-1e9,
  over(root){const r=rect(root),x=pointer.x-r.left,y=pointer.y-r.top;return performance.now()-pointer.at<(pointer.touch?1500:1e9)&&x>=0&&y>=0&&x<=r.width&&y<=r.height?{x,y}:null}};
 const scroll={y:scrollY,v:0};
 const ctx={THREE,renderer,world,phone,calm,pointer,scroll,progress,rect,bus,dpr:()=>dpr};

 /* ---------- places ---------- */
 const all=[];let own=null,until=0,leaving=false,frozen=false,lost=false,GW=0,GH=0,resized=-1e9,W0=innerWidth;
 const names=new Map();
 for(const root of roots){const name=root.dataset.scene,k=names.get(name)||0;names.set(name,k+1);
  const cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');cv.style.display='none';root.append(cv); // shown when it has its size: no jump in the layout
  all.push({name,key:k?name+k:name,root,cv,g:cv.getContext('2d'),w:0,h:0,s:null,near:false,seen:false,stale:true,dirty:true,ready:false,ms:0})}
 const fail=(e,err)=>{if(e.dead)return;e.dead=true;e.s=null;e.cv.remove();if(own===e){robot.group.removeFromParent();own=null;leaving=false}console.warn('scene',e.key,err);onFail?.(e.name,err)};
 function measure(e,force){if(e.dead)return;const w=e.root.clientWidth,h=e.root.clientHeight;if(w===e.w&&h===e.h&&!force)return;
  // the address bar of a phone shows and hides: not a reason to lay everything out again
  if(!force&&phone&&w===e.w&&e.h&&h&&Math.abs(h-e.h)<120&&performance.now()-resized<500)return;
  e.w=w;e.h=h;e.stale=e.dirty=true}
 function fit(){let w=1,h=1;for(const e of all)if(!e.dead&&e.w&&e.h){w=Math.max(w,e.w);h=Math.max(h,e.h)}
  if(w!==GW||h!==GH||renderer.getPixelRatio()!==dpr){GW=w;GH=h;renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);for(const e of all)e.dirty=true}}
 function lay(e){fit();const W=Math.round(e.w*dpr),H=Math.round(e.h*dpr);if(e.cv.width!==W||e.cv.height!==H){e.cv.width=W;e.cv.height=H}
  e.cv.style.width=W/dpr+'px';e.cv.style.height=H/dpr+'px';e.cv.style.display='';e.stale=false;e.dirty=true;e.s.layout?.(e.w,e.h);if(calm)e.pose=true}
 // drawImage from the shared canvas: as fast as transferToImageBitmap for one place (about 12-14 ms a frame, M2, 2880x1680)
 // and a third faster with two places of different size, where the other way has to resize the drawing buffer twice a frame
 function draw(e){const t=performance.now();renderer.setRenderTarget(null);renderer.setViewport(0,0,e.w,e.h);renderer.setScissor(0,0,e.w,e.h);renderer.setScissorTest(true);
  renderer.render(e.s.scene,e.s.camera);const W=e.cv.width,H=e.cv.height;e.g.globalCompositeOperation='copy';e.g.drawImage(gl,0,gl.height-H,W,H,0,0,W,H);
  e.dirty=false;e.tris=renderer.info.render.triangles;e.calls=renderer.info.render.calls;e.ms+=(performance.now()-t-e.ms)*.1;if(!e.ready){e.ready=true;onReady?.(e.name)}}

 /* ---------- the one robot ---------- */
 const free=()=>{const g=robot.group;g.removeFromParent();g.position.set(0,0,0);g.rotation.set(0,0,0);g.scale.setScalar(1);g.visible=true};
 // the edge he comes and goes through is soft while he does (style.css, .passing)
 const pass=(e,ms)=>{if(calm)return;e.root.classList.add('passing');clearTimeout(e.pt);e.pt=setTimeout(()=>e.root.classList.remove('passing'),ms)};
 function give(e){own=e;free();if(e.ready)pass(e,900);e.dirty=true;try{e.s.enter?.(robot);e.pose=calm}catch(x){fail(e,x)}}
 function owner(t){let best=null,bd=1e9,od=1e9;
  for(const e of all){if(!e.s||e.dead||e.stale||!e.w)continue;const r=rect(e.root);e.in=r.top<vh&&r.top+r.height>0;if(!e.in)continue;const d=Math.abs(r.top+r.height/2-vh*LINE);if(e===own)od=d;if(d<bd){bd=d;best=e}}
  if(leaving){if(t<until)return;leaving=false;free();own=null}
  if(!best)return;if(!own)return give(best);
  if(best===own||(own.in&&bd>od-vh*HYST))return;
  leaving=true;until=t+(own.in&&!calm?LEAVE:0);own.dirty=true;pass(own,LEAVE+80);try{own.s.leave?.();own.pose=calm}catch(x){fail(own,x)}}

 /* ---------- frame ---------- */
 let last=0,acc=0,input=performance.now(),slow=0,seen=0,fps=60;
 function step(dt,t){frame.clear();vh=innerHeight;const y=scrollY;scroll.v+=((y-scroll.y)/Math.max(dt,.004)-scroll.v)*Math.min(1,dt*14);if(Math.abs(scroll.v)<1)scroll.v=0;scroll.y=y;
  for(const e of all)if(e.s&&e.near&&e.w&&e.h&&e.stale)try{lay(e)}catch(x){fail(e,x)}
  owner(t*1000);let drew=false;
  for(const e of all){if(!e.s||!e.near||!e.w||!e.h)continue;try{if(calm){if(e.pose){e.pose=false;e.s.still?.();e.dirty=true}if(e.dirty){draw(e);drew=true}continue}
   e.s.update?.(dt,t);const on=e.dirty||!e.s.awake||e.s.awake();
   // near but not in the window yet: keep moving, draw later
   if(on&&e.ready&&(rect(e.root).top>=vh||rect(e.root).top+rect(e.root).height<=0)){e.dirty=true;continue}if(on){draw(e);drew=true}}catch(x){fail(e,x)}}return drew}
 function tick(t){requestAnimationFrame(tick);const raw=Math.max(0,(t-last)/1000);last=t;if(frozen||lost||document.hidden)return;
  // 30 pictures a second after 6 s without the visitor, 20 after 10
  acc+=raw;const idle=t-input>6000;if(idle&&acc<(t-input>10000?.047:.030))return;const dt=Math.min(.05,acc);const gap=acc;acc=0;const drew=step(dt,t/1000);
  if(!idle&&drew&&gap<.25){fps+=(1/Math.max(gap,.004)-fps)*.05;seen++;if(gap>.027)slow++;
   if(seen>=70){if(slow>38&&dpr>1){dpr=Math.max(1,dpr-.25);for(const e of all)e.stale=true}seen=slow=0}}}

 const wake=()=>{input=performance.now()};
 const onMove=e=>{pointer.x=e.clientX;pointer.y=e.clientY;pointer.touch=e.pointerType==='touch';pointer.at=performance.now();wake()};
 addEventListener('pointermove',onMove,{passive:true});addEventListener('pointerdown',e=>{pointer.down=true;onMove(e)},{passive:true});
 for(const n of['pointerup','pointercancel'])addEventListener(n,()=>{pointer.down=false;wake()},{passive:true});
 document.documentElement.addEventListener('pointerleave',()=>{pointer.at=-1e12});
 addEventListener('scroll',wake,{passive:true});addEventListener('keydown',wake);addEventListener('input',wake);
 addEventListener('resize',()=>{const side=innerWidth!==W0;W0=innerWidth;if(!side)resized=performance.now();if(devicePixelRatio!==native){native=devicePixelRatio;dpr=top();for(const e of all)e.stale=true}for(const e of all)measure(e)});
 const ro=new ResizeObserver(()=>all.forEach(e=>measure(e)));
 const io=new IntersectionObserver(es=>{for(const x of es){const e=all.find(q=>q.root===x.target);if(x.isIntersecting&&!e.near)e.dirty=true;e.near=x.isIntersecting}},{rootMargin:'60px 0px'});
 for(const e of all){measure(e);ro.observe(e.root);io.observe(e.root)}
 let gone=0;gl.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;gone=setTimeout(()=>onFail?.(null,new Error('context lost')),4000)});
 gl.addEventListener('webglcontextrestored',()=>{clearTimeout(gone);lost=false;for(const e of all)e.stale=true});

 /* ---------- loading: the first screen alone, the rest when it is calm or when the visitor gets near ---------- */
 // a driver that never says it has finished the shaders must not keep a scene away
 async function load(e){if(e.asked||e.dead)return e.asked;return e.asked=(async()=>{try{const m=await import(`./scenes/${e.name}.js`),s=await m.default(ctx,e.root);let laid=false;
   if(!s?.scene||!s.camera)throw new Error('no scene or camera');measure(e);if(e.w&&e.h){e.s=s;lay(e);e.s=null;laid=true;await Promise.race([renderer.compileAsync(s.scene,s.camera).catch(()=>{}),new Promise(r=>setTimeout(r,2500))]);renderer.getContext().flush()}if(!laid)e.stale=true;e.dirty=true;e.s=s}catch(x){fail(e,x)}})()}
 const pause=ms=>new Promise(r=>setTimeout(r,ms)),quiet=()=>new Promise(r=>window.requestIdleCallback?requestIdleCallback(r,{timeout:900}):setTimeout(r,60));
 (async()=>{const first=all[0],rest=all.slice(1);if(!first)return;const nearer=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting)load(all.find(q=>q.root===x.target))}),{rootMargin:'90% 0px'});
  await load(first);rest.forEach(e=>nearer.observe(e.root));await pause(calm?200:3400);for(const e of rest){await quiet();await load(e)}nearer.disconnect()})();
 requestAnimationFrame(t=>{last=t;tick(t)});

 if(calm)for(const n of['owner','service:active','name','name:focus','sent','back','hero:open','hero:reknit'])bus.on(n,()=>{for(const e of all)e.pose=true});
 const find=n=>all.find(e=>e.key===n);
 const stage={ctx,bus,robot,
  live:n=>{const e=find(n);return!!(e&&e.ready&&!e.dead&&e.near&&e.w&&!lost)},
  refit:n=>{const e=find(n);if(e)measure(e,true)}, // the page changed this root on purpose
  scenes:()=>Object.fromEntries(all.map(e=>[e.key,e.s]))};
 window.__site={get scenes(){return stage.scenes()},stage,
  go(n){const e=find(n);if(!e)return false;const p=e.root.closest('[data-pin]')||e.root,b=p.getBoundingClientRect();scrollTo({top:scrollY+b.top-(p===e.root?(innerHeight*LINE-b.height/2):0),behavior:'instant'});return true},
  set(n,v){v==null?forced.delete(n):forced.set(n,v);return v},
  freeze(on=true){frozen=on;return on},
  step(sec=1/60,h=1/60){const was=frozen;frozen=true;let t=last/1000;for(let i=0;i<Math.max(1,Math.round(sec/h));i++)step(h,t+=h);last=t*1000;frozen=was;return t}, // run the page's clock by hand
  stats:()=>({dpr,fps:+fps.toFixed(1),owner:own?.key||null,copy:'drawImage',buffer:[gl.width,gl.height],lost,scenes:Object.fromEntries(all.map(e=>[e.key,{ready:e.ready,dead:!!e.dead,near:e.near,size:[e.w,e.h],cpu:+e.ms.toFixed(2),triangles:e.tris,calls:e.calls}]))})};
 return stage}
