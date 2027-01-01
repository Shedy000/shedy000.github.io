// The switch of the language: three woven tags in the header. The chosen one is sewn on with four lime stitches, the other two hang by a thread and sway
// when the ball runs (header.js calls __tags.roll). On a change the needle pulls the stitches out of the old tag and sews the new one on, and the new words
// come in from the top of the window to the bottom. Without this file they are plain links: lang.js does the change, style.css shows the stitches.
{
const root=document.documentElement,calm=matchMedia("(prefers-reduced-motion:reduce)").matches,clamp=(x,a,b)=>x<a?a:x>b?b:x,out=t=>1-(1-t)**3;
// two rows of the same tags: in the header (on a small phone in the menu) and at the hem of the cloth on the first screen of a small phone. Only one is in sight
const rows=[...document.querySelectorAll(".tags")].map(box=>{
const tags=[...box.children].map((a,i)=>({a,code:a.dataset.lang,tag:a.firstElementChild,x:[...a.querySelectorAll("i")],rest:[4,-3.4,3][i],heavy:[1,.8,1.2][i],r:0,v:0,free:!a.hasAttribute("aria-current")}));
for(const t of tags)t.r=t.free?t.rest:0;

/* ---------- swaying ---------- */
let on=false,last=0,was=0;const shown=()=>box.offsetWidth&&getComputedStyle(box).visibility!=="hidden";
function step(now){const dt=clamp((now-last)/1000,.001,.033);last=now;let busy=!!sew;
  for(const t of tags){const W=t.free?9.2:30,c=t.free?1.5:34,goal=t.free?t.rest:0;for(let i=0;i<2;i++){t.v+=(-W*W*(t.r-goal)-c*t.v)*dt/2;t.r=clamp(t.r+t.v*dt/2,-17,17)}
   if(Math.abs(t.r-goal)<.06&&Math.abs(t.v)<.8){t.r=goal;t.v=0}else busy=true;t.tag.style.rotate=t.r.toFixed(2)+"deg"}
  if(sew)needle(now);if(busy)requestAnimationFrame(step);else on=false}
const wake=()=>{if(on||calm)return;on=true;last=performance.now();requestAnimationFrame(step)};
const kick=(t,v)=>{if(!calm&&t.free){t.v+=v;wake()}};
// a faster or slower ball tugs the thread the tags hang by
const roll=v=>{const d=clamp(v-was,-900,900);was=v;if(Math.abs(d)>26&&shown())for(const t of tags)if(Math.abs(t.v)<70)kick(t,-d*.055*t.heavy)};
tags.forEach((t,i)=>{t.a.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse")kick(t,i%2?-46:46)});t.a.addEventListener("focus",()=>{if(t.a.matches(":focus-visible"))kick(t,40)})});

/* ---------- the needle ---------- */
const cv=document.createElement("canvas"),g=cv.getContext("2d"),DX=24,DY=10;let sew=null;cv.setAttribute("aria-hidden","true");cv.hidden=true;box.append(cv);
// the stitches go round the tag: upper left, upper right, lower right, lower left
const ROUND=[0,1,3,2],OFF=120,GO=70,STITCH=62,AWAY=130,END=OFF+GO+STITCH*4+AWAY;
const spot=(t,k)=>{const b=box.getBoundingClientRect(),r=t.a.getBoundingClientRect(),q=t.tag;return[r.left-b.left+q.offsetLeft+(k%2?q.offsetWidth-6.5:6.5)+DX,r.top-b.top+q.offsetTop+(k>1?q.offsetHeight-6.5:6.5)+DY]};
function start(from,to){stop();for(const t of tags){const free=t!==to;if(free&&!t.free)t.v+=(tags.indexOf(t)<tags.indexOf(to)?-1:1)*120;t.free=free}
  if(!shown()||!from||!to)return wake();
  const K=Math.min(3,devicePixelRatio||1),w=Math.min(box.offsetWidth+DX*2,root.clientWidth-Math.ceil(box.getBoundingClientRect().left)+DX),h=box.offsetHeight+DY*2+16;cv.width=w*K;cv.height=h*K;cv.style.width=w+"px";cv.style.height=h+"px";cv.hidden=false;g.setTransform(K,0,0,K,0,0);
  from.x.forEach(x=>x.style.scale=1);to.x.forEach(x=>x.style.scale=0);sew={from,to,t0:performance.now(),A:ROUND.map(k=>spot(from,k)),B:ROUND.map(k=>spot(to,k)),trail:[],w};wake()}
function stop(){if(!sew)return;sew=null;cv.hidden=true;for(const t of tags)for(const x of t.x)x.style.scale=""}
const path=(P,u)=>{const q=clamp(u,0,1)*(P.length-1),i=Math.min(P.length-2,Math.floor(q)),e=q-i,s=e*e*(3-2*e);return[P[i][0]+(P[i+1][0]-P[i][0])*s,P[i][1]+(P[i+1][1]-P[i][1])*s]};
function at(t){const{A,B,w}=sew;if(t<OFF)return path([...A].reverse(),t/OFF); // back along the old stitches
  if(t<OFF+GO){const u=(t-OFF)/GO,s=u*u*(3-2*u);return[A[0][0]+(B[0][0]-A[0][0])*s,A[0][1]+(B[0][1]-A[0][1])*s-Math.sin(Math.PI*u)*9]}
  const u=(t-OFF-GO)/STITCH;if(u<4){const i=Math.min(3,Math.floor(u)),p=path([...B,[B[3][0],B[3][1]+1]],u),e=Math.sin(Math.PI*(u-i))*4;return[p[0]+(i===1?e:i===3?-e:0),p[1]+(i===0?-e:i===2?e:0)]}
  const q=(u-4)*STITCH/AWAY;return[B[3][0]-q*q*20,B[3][1]+1+q*12]}
function needle(now){const t=now-sew.t0;if(t>=END)return stop();const{from,to,trail}=sew;
  ROUND.forEach((k,i)=>{from.x[k].style.scale=clamp(1-(t-(3-i)*OFF/4)/40,0,1);const u=clamp((t-OFF-GO-i*STITCH)/95,0,1);to.x[k].style.scale=u<=0?0:u<.6?u/.6*1.25:1.25-(u-.6)/.4*.25});
  // the thread follows the eye of the needle; fine steps, so that a slow machine draws the same curve
  for(let s=sew.t??0;s<=t;s+=6)trail.push(at(s));sew.t=t;const p=at(t),q=at(t-14),gone=clamp((t-(END-AWAY))/AWAY,0,1);let len=0,cut=0;const most=58*(1-gone);for(let i=trail.length-1;i>0;i--){len+=Math.hypot(trail[i][0]-trail[i-1][0],trail[i][1]-trail[i-1][1]);if(len>most){cut=i;break}}if(cut)trail.splice(0,cut);
  g.clearRect(0,0,999,999);g.lineCap=g.lineJoin="round";g.globalAlpha=1-gone*gone;
  if(trail.length>1)for(const[w,c,d]of[[4.6,"rgba(4,6,1,.7)",[]],[3,"#a8d73e",[]],[1.5,"#e2ff9a",[2.6,2.6]]]){g.lineWidth=w;g.strokeStyle=c;g.setLineDash(d);g.beginPath();trail.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
  g.setLineDash([]);const n=Math.atan2(p[1]-q[1],p[0]-q[0]);if(Math.hypot(p[0]-q[0],p[1]-q[1])>.3)sew.n=sew.n===undefined?n:sew.n+Math.atan2(Math.sin(n-sew.n),Math.cos(n-sew.n))*.45;
  g.save();g.translate(p[0],p[1]);g.rotate((sew.n??0));for(const[c,w]of[["#0009",1.2],["#f4f5f0",0]]){g.fillStyle=c;g.beginPath();g.moveTo(-5-w,-1.7-w);g.lineTo(8,-1.5-w);g.lineTo(21+w*1.5,0);g.lineTo(8,1.5+w);g.lineTo(-5-w,1.7+w);g.closePath();g.fill()}g.fillStyle="#5b5c62";g.fillRect(-3.4,-.6,4,1.2);g.restore();g.globalAlpha=1}

const find=c=>tags.find(t=>t.code===c);
return{box,tags,roll,change:d=>start(find(d.from),find(d.lang)),get sewing(){return!!sew}}});

/* ---------- the new words: already there, but dim; a wave from the top to the bottom lights them in lime, then they take their own colour ---------- */
function wave(){const lime=getComputedStyle(root).getPropertyValue("--lime").trim(),H=innerHeight,L=[];
  for(const e of document.querySelectorAll("main [data-t],#nav b,#svc h3,#svc p,#svc .time,#kinds label,.shot .screen .m,footer span")){if(e.closest("[inert]")||e.id==="hint")continue;const r=e.getBoundingClientRect();if(r.width&&r.bottom>0&&r.top<H)L.push([e,r.top])}
  for(const[e,top]of L){const tint=!e.closest(".btn,button,.m,label,[aria-current]")?{color:lime}:{};e.animate([{opacity:.2,...tint},{opacity:1,...tint,offset:.35},{opacity:1}],{duration:420,delay:clamp(top/H,0,1)*240,fill:"backwards",easing:"ease-out"})}}

document.addEventListener("lang",e=>{if(calm)return;for(const r of rows)r.change(e.detail);wave()});
window.__tags={rows,roll(v){for(const r of rows)r.roll(v)}};
}
