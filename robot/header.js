// The header: one lime yarn is laid through the menu while the page is read, a ball rolls along it, the last bit is tied round the Telegram button.
// Works on its own: without this file the header is links over a grey thread (style.css) and the phone menu still opens (page.js). No WebGL, one small canvas, sleeps when nothing moves.
{
const $=i=>document.getElementById(i),root=document.documentElement,bar=$("bar"),nav=$("nav"),toc=$("toc"),lane=$("lane"),clew=$("clew"),cv=lane.querySelector("canvas"),g=cv.getContext("2d"),btn=bar.querySelector(".btn"),logo=bar.querySelector(".logo");
const say=LANG.t,calm=matchMedia("(prefers-reduced-motion:reduce)").matches,clamp=(x,a,b)=>x<a?a:x>b?b:x,ease=t=>t*t*(3-2*t);
const pic=n=>{const i=new Image();i.src="robot/img/"+n+".webp";return i},lime=pic("yarn-lime"),grey=pic("yarn-grey"),balls=pic("ball"),FR=96;

/* ---------- letters: the ball lifts the words it rolls under ---------- */
const words=[]; // {w: wide or phone only, L:[{e,x,k}]}
const split=(e,when)=>{const L=[...e.textContent].map(c=>{const i=document.createElement("i");i.className="l";i.textContent=c;return{e:i,x:0,k:0}});e.replaceChildren(...L.map(l=>l.e));const w={e,L,when};words.push(w);return w};
const ask=nav.querySelector('a[href="#faq"]'),links=[...nav.querySelectorAll("a")].filter(a=>a!==ask).map(a=>({a,t:"",key:a.dataset.t,s:document.querySelector(a.getAttribute("href")),lime:0,hit:0,on:false,u:0}));
// i18n/lang.js writes plain words into the links, each time they are taken apart anew
const spell=()=>{words.length=0;for(const l of links){const b=document.createElement("b");l.t=l.a.textContent;l.a.setAttribute("aria-label",l.t);b.textContent=l.t;b.setAttribute("aria-hidden","true");l.a.replaceChildren(b);split(b,"wide")}};spell();

/* ---------- where things are ---------- */
let W=0,H=0,K=1,F=0,R=21,T=8,wide=true,B=null,stops=[],strip={},x0=0,xe=0,max=1;
// yarn along any curve: thin slices of the tile
function lay(g,img,f,n,thick,from=0){const s=thick/24,h=36*s;let[px,py]=f(0),d=from,left=0;for(let i=1;i<=n;i++){const[x,y]=f(i/n),l=Math.hypot(x-px,y-py);left+=l;if(left<2&&i<n)continue;const a=Math.atan2(y-py,x-px),c=Math.cos(a),q=Math.sin(a),sw=Math.min(24,(left+1.5)/s),sx=(d/s)%330;g.setTransform(K*c,K*q,-K*q,K*c,px*K,py*K);g.drawImage(img,sx,0,sw,36,0,-h/2,sw*s,h);d+=left;left=0;px=x;py=y}g.setTransform(K,0,0,K,0,0)}
const shade=(g,f,n,w)=>{g.strokeStyle="rgba(4,6,1,.75)";g.lineWidth=w;g.lineCap="round";g.beginPath();for(let i=0;i<=n;i++){const[x,y]=f(i/n);i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()};
const sheet=(w,h)=>{const c=document.createElement("canvas");c.width=Math.ceil(w*K);c.height=Math.ceil(h*K);const q=c.getContext("2d");q.imageSmoothingQuality="high";q.setTransform(K,0,0,K,0,0);return[c,q]};
function bake(){for(const[n,img,t]of[["lime",lime,T],["grey",grey,T*.56]]){const h=t*1.5,s=t/24,w=360*s,[c,q]=sheet(W+40,h);for(let x=0;x<W+40;x+=w)q.drawImage(img,x,0,w+.4,h);strip[n]={c,h};
  // a knot: three turns of the same yarn across the thread, in a round outline
  const N=30,[k,z]=sheet(N,N),e=T/7,M=N/2,oval=(a,b)=>{z.beginPath();z.ellipse(M,M,a*e,b*e,0,0,7)};z.fillStyle="rgba(4,6,1,.6)";oval(5.4,6);z.fill();z.save();oval(4.7,5.4);z.clip();z.fillStyle=n==="lime"?"#4d6a12":"#2c2c31";z.fillRect(0,0,N,N);
  for(const i of[-1,1,0])lay(z,img,u=>[M+(i*3.1+1.5-3*u+i*.9*Math.sin(Math.PI*u))*e,M+(-7+14*u)*e],10,3.5*e,40+i*17);z.restore();const o=z.createRadialGradient(M-1.2*e,M-2*e,1,M,M,6*e);o.addColorStop(.35,"rgba(0,0,0,0)");o.addColorStop(1,"rgba(0,0,0,.42)");z.globalCompositeOperation="source-atop";z.fillStyle=o;z.fillRect(0,0,N,N);strip[n].k=k}}
function measure(force){const r=bar.getBoundingClientRect(),cs=getComputedStyle(bar),w=root.clientWidth;const was=wide;wide=getComputedStyle(toc).display==="none";F=parseFloat(cs.getPropertyValue("--floor"));R=wide?21:12;T=wide?8:7;
  const k=Math.min(3,devicePixelRatio||1);if(w!==W||k!==K||was!==wide||force){W=w;K=k;H=F+30;cv.width=Math.round(W*K);cv.height=Math.round(H*K);cv.style.width=W+"px";cv.style.height=H+"px";bake()}
  const b=btn.getBoundingClientRect(),l=logo.getBoundingClientRect(),top=r.top;B={x:b.left,y:b.top-top+btn.clientTop,w:b.width,h:btn.clientHeight};
  x0=l.right+(wide?9:3)+R;xe=B.x-(wide?62:11);
  for(const o of words){o.on=!!o.e.offsetWidth&&!(o.when==="wide"&&!wide);if(o.on)for(const l of o.L){const q=l.e.getBoundingClientRect();l.x=q.left+q.width/2;l.e.style.transform="";l.k=0}}
  const vh=innerHeight,y=scrollY,at=s=>Math.max(0,s.getBoundingClientRect().top+y-72-(parseFloat(getComputedStyle(s).scrollMarginTop)||0));max=Math.max(1,root.scrollHeight-vh);
  const S=[{y:0,x:x0,t:""}],part=[.13,.26,.74,.88];links.forEach((l,i)=>{const q=l.a.getBoundingClientRect();S.push({y:Math.min(max-4,at(l.s)),x:wide?q.left+q.width/2:x0+(xe-x0)*part[i],l,t:l.t})});
  const go=$("go").getBoundingClientRect().bottom+y+32-vh;S.push({y:clamp(go,S.at(-1).y+40,max-2),x:xe,t:"end"});
  for(let i=1;i<S.length;i++)S[i].y=Math.max(S[i].y,S[i-1].y+2);stops=S;
  // places without a knot where the ball may rest too: the two big cases inside the long works, and the questions
  const mid=(id,i)=>{const y=at($(id)),a=S[i],b=S[i+1];return{y,x:a.x+(b.x-a.x)*clamp((y-a.y)/(b.y-a.y),0,1)}};faq=mid("faq",3);halts=[...S,mid("ennica",2),mid("godfather",2),faq].sort((a,b)=>a.y-b.y)}
let faq={x:0,y:0},halts=[];
const toX=y=>{let i=0;while(i<stops.length-2&&y>stops[i+1].y)i++;const a=stops[i],b=stops[i+1];return a.x+(b.x-a.x)*clamp((y-a.y)/(b.y-a.y),0,1)};
const toY=x=>{let i=0;while(i<stops.length-2&&x>stops[i+1].x)i++;const a=stops[i],b=stops[i+1];return a.y+(b.y-a.y)*clamp((x-a.x)/(b.x-a.x),0,1)};

/* ---------- the ball ---------- */
let x=-40,v=0,a=0,h=0,vh=0,push=1,tie=0,big=0,over=false,plucks=[],drag=null,snap=null,running=false,last=0,live=false;
const size=x=>R*Math.sqrt(1-(wide?.84:.7)*clamp((x-x0)/(xe-x0),0,1)**(wide?.62:1));
const pluck=(x,k=3)=>{if(calm)return;plucks.push({x,k,t:0});if(plucks.length>4)plucks.shift();wake()};
const sag=px=>{let d=size(x)/R*3.2*push*Math.exp(-(((px-x)/(wide?64:40))**2))*(1-clamp(tie*5,0,1));for(const p of plucks)d+=p.k*Math.exp(-(((px-p.x)/80)**2)-p.t*6.5)*Math.cos(p.t*58);return d};

/* ---------- the end of the yarn: once round the button, then a bow ---------- */
const path=P=>{const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const all=L.at(-1);return{len:all,f:u=>{const d=u*all;let i=1;while(i<P.length-1&&L[i]<d)i++;const k=clamp((d-L[i-1])/(L[i]-L[i-1]||1),0,1);return[P[i-1][0]+(P[i][0]-P[i-1][0])*k,P[i-1][1]+(P[i][1]-P[i-1][1])*k]}}};
const curve=(p,n=26)=>Array.from({length:n+1},(_,i)=>{const t=i/n,q=1-t;return[0,1].map(j=>q*q*q*p[0][j]+3*q*q*t*p[1][j]+3*q*t*t*p[2][j]+t*t*t*p[3][j])});
// on a wide header the bow hangs in the free place before the button and the yarn climbs to it from the floor; on a phone it is tied under the word, at the right
function tied(){const{x:l,y:t,w,h:e}=B,r=9,o=wide?1.8:.8,L=l-o,Y=t-o,X=l+w+o,D=t+e+o,m=t+e/2,s=wide?1.06:.86,z=wide?1.06:.74,c=wide?[L-32,m+2]:[X-27,D+.5];
  const P=wide?[...curve([[xe,F],[xe+15,F],[c[0]-9,c[1]+17],c],14),...curve([c,[c[0]+12,c[1]-5],[L-12,m+3],[L,m]],10)]:curve([[xe,F],[L-4,F],[L,F-2],[L,D-r-3]],14);
  const arc=(cx,cy,a0)=>{for(let i=0;i<=8;i++){const a=a0+i/8*Math.PI/2;P.push([cx+r*Math.cos(a),cy+r*Math.sin(a)])}};arc(L+r,Y+r,Math.PI);arc(X-r,Y+r,-Math.PI/2);arc(X-r,D-r,0);arc(L+r,D-r,Math.PI/2);if(wide)P.push([L,m]);
  const q=(...p)=>path(curve(p.map(([x,y])=>[c[0]+x*s,c[1]+y*z])));
  return{frame:path(P),c,s,tails:wide?[q([0,0],[5,9],[7,15],[15,24])]:[q([0,0],[-4,5],[-7,8],[-13,10]),q([0,0],[4,5],[8,8],[14,10.5])],
   loops:[[q([0,0],[-14,-20],[-41,-16],[-28,1]),q([-28,1],[-21,10],[-8,6],[0,0])],[q([0,0],[14,wide?-20:-10],[41,wide?-14:-3],[28,wide?3:7]),q([28,wide?3:7],[20,11],[8,6],[0,0])]]}}
let knot=null;
function drawTie(){knot||=tied();const n=tie*1.5,f=knot.frame,u=clamp(n,0,1),th=wide?6.4:5.4;if(u>0){const L=f.len*u;lay(g,lime,k=>f.f(k*u),Math.ceil(L/2),th)}
  const b=ease(clamp((n-1)/.5,0,1));if(b>0){const{c,tails,loops,s}=knot,tt=th*(wide?1.1:.98);g.save();
   // all shadows of one loop first, then its yarn: no dark bars where the halves meet
   const grow=L=>{const Q=L.filter(([,k])=>k>0).map(([p,k])=>[p,t=>{const[x,y]=p.f(t*k);return[c[0]+(x-c[0])*(.35+.65*b),c[1]+(y-c[1])*(.35+.65*b)]}]);for(const[,q]of Q)shade(g,q,16,tt+2.6);for(const[p,q]of Q)lay(g,lime,q,Math.ceil(p.len/1.6),tt)};
   for(const p of tails)grow([[p,b]]);for(const[p,q]of loops)grow([[p,clamp(b*2,0,1)],[q,clamp(b*2-1,0,1)]]);
   const m=t=>[c[0]+(1.5-3*t)*s,c[1]+(-5+10*t)*s];shade(g,m,6,tt+4.5);lay(g,lime,m,8,tt+2.6);g.restore()}}

/* ---------- picture ---------- */
function thread(n,a,b){const{c,h}=strip[n];if(b-a<.5)return;let from=a;const step=6,flat=q=>Math.abs(sag(q))<.06;
  while(from<b){let to=Math.min(b,from+step);const y=sag((from+to)/2),f=flat((from+to)/2);if(f)while(to<b&&flat(to+step/2))to=Math.min(b,to+step);const d=f?0:y;g.drawImage(c,(from+20)*K,0,(to-from)*K,c.height,from,F-h/2+d,to-from,h);from=to}}
function draw(){g.setTransform(K,0,0,K,0,0);g.clearRect(0,0,W,H);g.imageSmoothingQuality="high";const r=size(x)*(1+big*.12),gone=clamp(tie*7,0,1),end=tie>0?xe:x;
  // the ball is in the air: the last bit of the yarn goes up with it
  const up=h>.6&&tie===0?clamp(h*1.6,8,26):0,cut=x-r*.55-up;
  thread("grey",Math.max(-10,up?cut:end-4),W+10);
  // a name under the cursor pulls its own piece of the thread out in lime
  for(const l of links)if(l.u>.02&&wide){const p=stops.find(q=>q.l===l),w=(l.a.offsetWidth/2-2)*l.u;if(p.x+w>end&&Math.abs(p.x-x)>w+r)thread("lime",Math.max(p.x-w,tie>0?-10:end),p.x+w)}
  thread("lime",-10,tie>0?end:up?cut:end-r*.06);
  if(up){const y=F+sag(cut),c=F+sag(x)-h-r+T*.52;lay(g,lime,path(curve([[cut-1,y],[cut+up*.55,y],[x-r*.95,c+r*1.15],[x-r*.55,c+r*.7]],16)).f,24,T,cut+20)}
  for(const p of stops)if(p.l){const l=p.l,z=30*(wide?1.22:1)*(1+.12*l.u)*(1-.26*Math.sin(Math.PI*l.hit)),y=F+sag(p.x),w=Math.max(l.lime,l.u);for(const[n,o]of[["grey",w<1?1:0],["lime",w]])if(o>0){g.globalAlpha=o;g.drawImage(strip[n].k,p.x-z/2,y-z/2,z,z)}g.globalAlpha=1}
  if(tie>0)drawTie();
  if(gone<1){const q=r*(1-gone),d=sag(x),cy=F+d-h-q+T*.52;if(h<14){g.fillStyle=`rgba(0,0,0,${.5*(1-h/14)})`;g.beginPath();g.ellipse(x+1,F+d+.5,q*.62,2,0,0,7);g.fill()}
   const turn=((a/(Math.PI*2))%1+1)%1*16,i=Math.round(turn)%16,rest=(turn-Math.round(turn))*Math.PI/8,z=q*2*1.11;g.translate(x,cy);g.rotate(rest);g.drawImage(balls,(i%4)*FR,(i>>2)*FR,FR,FR,-z/2,-z/2,z,z);g.setTransform(K,0,0,K,0,0);lift(x,cy-q,q)}
  else lift(-999,99,1);
  clew.style.transform=`translate(${(tie>.5?xe:x).toFixed(1)}px,0)`}
function lift(bx,top,r){for(const o of words){if(!o.on)continue;const need=Math.max(0,34-top);for(const l of o.L){const u=(l.x-bx)/(r+15),k=Math.abs(u)<1?(1-u*u)**2*need:0;if(Math.abs(k-l.k)<.05&&!(k===0&&l.k))continue;l.k=k;l.e.style.transform=k?`translateY(${(-k).toFixed(2)}px) rotate(${(u*(1-u*u)*need*1.7).toFixed(1)}deg)`:""}}}

/* ---------- which name is lit ---------- */
// by the place on the page, not on the thread: a few px of thread are a whole screen in the long works. The questions have no link in the wide menu
let lit=null;const SHORT=400; // below this width the button of the menu takes the shorter names
function light(y){y+=innerHeight*.25;let i=0;stops.forEach((s,n)=>{if(n&&s.l&&y>=s.y)i=n});const inFaq=!wide&&i===3&&y>=faq.y,key=i+(inFaq?"f":"");if(key===lit)return;const first=lit===null;lit=key;
  stops.forEach((s,n)=>{if(!s.l)return;n===i&&!inFaq?s.l.a.setAttribute("aria-current","true"):s.l.a.removeAttribute("aria-current")});inFaq?ask.setAttribute("aria-current","true"):ask.removeAttribute("aria-current");
  const k=inFaq?"nav.faq":i?stops[i].l.key:"menu",e=toc.firstElementChild,m=say(W<SHORT&&(k==="nav.services"||k==="nav.process")?k+".short":k);if(e.textContent===m)return;e.textContent=m;toc.setAttribute("aria-label",k==="menu"?m:say("menu.open",{name:m}));
  if(!calm&&!first)e.animate([{transform:"translateY(9px)",opacity:0},{transform:"none",opacity:1}],{duration:200,easing:"cubic-bezier(.2,.8,.2,1)"})}

/* ---------- frame ---------- */
let mine=null,shown=false,rock=-1; // rock: once a visit the resting ball pulls to the right and springs back, so that people try to take it
let rockY=0;
function tick(t){const dt=clamp((t-last)/1000,.001,.034);last=t;let y=scrollY,busy=false;
  // the ball is held: the page follows it. Let go: it runs on to the nearest name
  if(drag?.on||snap){const goal=drag?.on?toY(drag.x):snap.y;if(mine===null||Math.abs(mine-y)>3)mine=y;const d=goal-mine;mine=Math.abs(d)<.6?goal:mine+d*(1-Math.exp(-dt*(snap?7:11)));scrollTo({top:mine,behavior:"instant"});y=mine;if(snap&&mine===goal){snap=null;mine=null}}else mine=null;
  window.__tags?.roll(v);const free=toX(y),end=free>=xe-1&&!drag?.on,tx=(drag?.on?drag.x:snap?snap.x:tie>.02?xe:free)+(rock>=0?15*Math.exp(-rock*2.6)*Math.sin(rock*9):0);light(drag?.on?toY(drag.x):y);
  const k=drag?.on?900:150,c=drag?.on?56:snap?20:17,was=x;for(let i=0;i<2;i++){v+=((tx-x)*k-v*c)*dt/2;x+=v*dt/2}
  if(x>xe){x=xe;v*=-.25}a+=(x-was)/size(x);
  // a knot under the ball: a hop, higher when it is fast
  if(h===0&&tie===0)for(const s of stops)if(s.l&&(was-s.x)*(x-s.x)<0&&Math.abs(v)>70)vh=Math.min(150,62+Math.abs(v)*.10);
  if(vh||h){vh-=1250*dt;h+=vh*dt;if(h<=0){h=0;const hit=-vh;vh=hit>58?hit*.36:0;if(hit>50)plucks.push({x,k:Math.min(3,hit/55),t:0})}}
  for(const s of stops)if(s.l){const l=s.l,on=s.x<=x+1;if(on&&!l.lime&&l.hit===0)l.hit=.001;l.lime=clamp(l.lime+(on?dt:-dt)/.15,0,1);if(l.hit)l.hit=l.hit+dt/.22>=1?(on?1:0):l.hit+dt/.22;if(!on&&l.lime===0)l.hit=0;l.u+=((l.on?1:0)-l.u)*(1-Math.exp(-dt*20));if(Math.abs(l.u-(l.on?1:0))<.02)l.u=l.on?1:0;if((l.lime>0&&l.lime<1)||(l.hit>0&&l.hit<1)||l.u!==(l.on?1:0))busy=true}
  if(rock>=0){rock+=dt;if(rock>1.5||drag||Math.abs(y-rockY)>4)rock=-1}
  push+=((h>.5?0:1)-push)*(1-Math.exp(-dt*26));big+=((over||drag?1:0)-big)*(1-Math.exp(-dt*18));
  for(const p of plucks)p.t+=dt;plucks=plucks.filter(p=>p.t<.75);
  const go=end&&Math.abs(x-xe)<3,t0=tie;tie=clamp(tie+(go||(end&&tie>0)?dt*.95:-dt*2.4),0,1);bar.classList.toggle("tied",tie>.05);
  if(tie===1&&t0<1)plucks.push({x:xe-30,k:1.6,t:0});
  const rest=!busy&&rock<0&&!drag?.on&&!snap&&!h&&!vh&&!plucks.length&&Math.abs(x-tx)<.08&&Math.abs(v)<3&&tie===t0&&Math.abs(big-(over||drag?1:0))<.02&&Math.abs(push-1)<.02;
  if(rest){x=tx;v=0;push=1;big=over||drag?1:0}
  draw();if(!rest)return requestAnimationFrame(tick);running=false;
  if(!shown&&y>stops[1].y-90&&tie===0)setTimeout(()=>{if(shown||running||drag||bar.classList.contains("open"))return;shown=true;rock=0;rockY=scrollY;wake()},450)}
const wake=()=>{if(!live||running)return;if(calm){const y=scrollY;let s=stops[0];for(const q of halts)if(y>=q.y-innerHeight*.12)s=q;x=drag?.on?drag.x:s.x;a=x/9;tie=s.t==="end"?1:0;for(const q of stops)if(q.l){q.l.lime=q.x<=x+1?1:0;q.l.u=q.l.on?1:0}bar.classList.toggle("tied",!!tie);light(drag?.on?toY(x):y);return draw()}
  running=true;last=performance.now();requestAnimationFrame(tick)};

/* ---------- hands ---------- */
const below=e=>document.elementsFromPoint(e.clientX,e.clientY).map(q=>q.closest("#bar a,#bar button")).find(Boolean);let under=null;
const point=u=>{if(u===under)return;under=u;clew.classList.toggle("on",!!u);for(const l of links)if(wide&&l.on!==(l.a===u)){l.on=l.a===u;if(l.on){const s=stops.find(q=>q.l===l);if(s)pluck(s.x,3.4)}}wake()};
clew.addEventListener("pointerdown",e=>{if(e.button||!live)return;e.preventDefault();snap=null;rock=-1;shown=true;drag={id:e.pointerId,touch:e.pointerType!=="mouse",sx:e.clientX,sy:e.clientY,off:e.clientX-x,x,on:false};try{clew.setPointerCapture(e.pointerId)}catch{}wake()});
clew.addEventListener("pointermove",e=>{if(!drag){if(e.pointerType==="mouse")point(below(e)||null);return}if(e.pointerId!==drag.id)return;const dx=Math.abs(e.clientX-drag.sx);
  if(!drag.on&&dx>(drag.touch?7:4)&&(!drag.touch||dx>Math.abs(e.clientY-drag.sy)*1.2)){drag.on=true;point(null);root.classList.add("rolling");if(bar.classList.contains("open"))toc.click()}
  if(drag.on){drag.x=clamp(e.clientX-drag.off,x0,xe);if(calm)scrollTo({top:toY(drag.x),behavior:"instant"});wake()}});
const drop=(e,off)=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;root.classList.remove("rolling");
  if(!d.on){if(!off&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<10){const u=below(e);if(u)u.dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true,view:window,detail:1,ctrlKey:e.ctrlKey,metaKey:e.metaKey,shiftKey:e.shiftKey,altKey:e.altKey}));else if(!calm){vh=130;wake()}}return}
  const p=clamp(x+v*.13,x0,xe);let b=halts[0];for(const s of halts)if(Math.abs(s.x-p)<Math.abs(b.x-p))b=s;if(calm)scrollTo({top:b.y,behavior:"instant"});else snap={y:b.y,x:b.x};wake()};
clew.addEventListener("pointerup",e=>drop(e));clew.addEventListener("pointercancel",e=>drop(e,true));
clew.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"){over=true;if(!h&&!drag&&!calm)vh=70;wake()}});clew.addEventListener("pointerleave",()=>{over=false;if(under&&!under.matches(":hover"))point(null);wake()});
for(const n of["wheel","touchstart","keydown"])addEventListener(n,()=>{if(snap&&!drag)snap=null},{passive:true});
for(const l of links){l.a.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse")point(l.a)});l.a.addEventListener("pointerleave",e=>{if(e.relatedTarget!==clew)point(null)});l.a.addEventListener("focus",()=>{if(l.a.matches(":focus-visible"))point(l.a)});l.a.addEventListener("blur",()=>point(null))}
toc.addEventListener("click",()=>pluck(x,2));

/* ---------- start ---------- */
document.addEventListener("lang",()=>{spell();again(true);document.fonts.ready.then(()=>again(true))});
addEventListener("scroll",wake,{passive:true});
const again=f=>{if(!live)return;const free=!running;knot=null;measure(f);if(free&&!calm&&x>0){x=tie===1?xe:toX(scrollY)}lit=null;wake()};
let q=0;new ResizeObserver(()=>{clearTimeout(q);q=setTimeout(()=>again(false),60)}).observe(document.body);addEventListener("resize",()=>again(false));
Promise.all([lime.decode(),grey.decode(),balls.decode(),document.fonts.ready]).then(()=>{live=true;measure(true);draw();root.classList.add("spun");wake()}).catch(e=>console.warn("header",e));
window.__header={get s(){return{x,v,tie,h,running,stops:stops.map(s=>[Math.round(s.x),Math.round(s.y),s.t]),faq,max}},toY,toX};
}
