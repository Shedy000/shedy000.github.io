// Wool textures made in code: the same recipes as in the site's cloth (knit/knit.js), so both read as one yarn.
import {K,BAKE} from './knit-data.js';
export function makeTextures(THREE,small){
 let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,TAU=Math.PI*2;
 const clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t;
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const finish=t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t};
 function fibre(){const w=1024,h=256,c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#6a6a6a';g.fillRect(0,0,w,h);g.lineCap='round';
  const pass=(n,w0,w1,l0,l1,al,slope,lo,hi)=>{for(let i=0;i<n;i++){const x=rnd()*w,y=rnd()*h,l=mix(l0,l1,rnd()),a=(rnd()+rnd()-1)*slope,b=a+(rnd()-.5)*slope*1.4,v=mix(lo,hi,rnd())|0;
   g.strokeStyle=`rgba(${v},${v},${v},${al})`;g.lineWidth=mix(w0,w1,rnd());const x2=l*.33,y2=x2*a,x3=l*.66,y3=y2+x2*(a+b)/2+(rnd()-.5)*5,x4=l,y4=y3+x2*b;
   for(const ox of x+l>w?[0,-w]:[0])for(const oy of y<50?[0,h]:y>h-50?[0,-h]:[0]){g.beginPath();g.moveTo(x+ox,y+oy);g.bezierCurveTo(x+x2+ox,y+y2+oy,x+x3+ox,y+y3+oy,x+x4+ox,y+y4+oy);g.stroke()}}};
  pass(260,9,22,160,420,.22,.14,10,215);pass(900,3,6,120,360,.30,.16,0,235);pass(2600,1.2,2.6,80,320,.55,.22,0,255);pass(small?1500:3000,.8,1.5,60,240,.6,.26,0,255);pass(120,1,1.6,50,150,.5,.6,120,235);
  const d=g.getImageData(0,0,w,h).data,out=new Uint8Array(w*h*4),at=(x,y)=>d[(((y+h)%h)*w+((x+w)%w))*4];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=(y*w+x)*4;out[o]=clamp(128+(at(x-1,y)-at(x+1,y))*.5,0,255);out[o+1]=clamp(128+(at(x,y-1)-at(x,y+1))*.5,0,255);out[o+2]=at(x,y);out[o+3]=128+60*Math.sin(TAU*(x/w+y/h*2))+50*Math.sin(TAU*(3*x/w-y/h))}
  return finish(new THREE.DataTexture(out,w,h))}
 function nap(){const w=512,h=512,c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,w,h);g.lineCap='round';
  for(let i=0;i<3400;i++){const x=rnd()*w,y=rnd()*h,a=(rnd()-.5)*(rnd()<.3?6:1.7),l=18+70*rnd()*rnd(),b=a+(rnd()-.5)*2.6,m=l*.5,x2=Math.cos(a)*m,y2=Math.sin(a)*m,x3=x2+Math.cos(b)*m,y3=y2+Math.sin(b)*m;
   g.strokeStyle=`rgba(255,255,255,${.12+.5*rnd()*rnd()})`;g.lineWidth=.7+1.1*rnd();for(const ox of x<90?[0,w]:x>w-90?[0,-w]:[0])for(const oy of y<90?[0,h]:y>h-90?[0,-h]:[0]){g.beginPath();g.moveTo(x+ox,y+oy);g.quadraticCurveTo(x+x2+ox,y+y2+oy,x+x3+ox,y+y3+oy);g.stroke()}}
  const d=g.getImageData(0,0,w,h).data,out=new Uint8Array(w*h);for(let i=0;i<w*h;i++)out[i]=d[i*4];const t=new THREE.DataTexture(out,w,h,THREE.RedFormat);t.unpackAlignment=1;return finish(t)}
 function halo(){const w=1024,h=128,c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,w,h);g.lineCap='round';
  for(let i=0;i<300;i++){const x=rnd()*w,q=rnd(),l=16+92*q*q*q+22*rnd(),s=rnd()<.5?-1:1,run=s*(l*(.4+2.2*rnd())),b=(rnd()-.5)*40;g.strokeStyle=`rgba(255,255,255,${.45+.5*rnd()})`;g.lineWidth=1.6+1.8*rnd();
   for(const ox of [0,x<200?w:-w]){g.beginPath();g.moveTo(x+ox,-2);g.bezierCurveTo(x+ox+run*.25,l*.65,x+ox+run*.6+b*.3,l,x+ox+run,l*(.75+.5*rnd()));g.stroke()}}
  const d=g.getImageData(0,0,w,h).data,out=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)out[y*w+x]=d[(y*w+x)*4];const t=new THREE.DataTexture(out,w,h,THREE.RedFormat);t.unpackAlignment=1;finish(t);t.wrapT=THREE.ClampToEdgeWrapping;return t}
 const bk=Uint8Array.from(atob(BAKE),c=>c.charCodeAt(0)),bake=new THREE.DataTexture(bk,K.bw,K.bh);bake.wrapS=THREE.RepeatWrapping;bake.minFilter=bake.magFilter=THREE.LinearFilter;bake.needsUpdate=true;
 return{fib:fibre(),nap:nap(),halo:halo(),bake};
}
