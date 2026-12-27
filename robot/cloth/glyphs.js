// Letters drawn loop by loop and the setting of a text on a cloth. No WebGL here.
// BOLD: 9 rows, two loops to a stem (the hero's letters). SLIM: 7 rows, one loop, for long names.
// '^n' puts the first n rows above the cap line; rows past 9 (7) are feet.
const BOLD={
'А':'.XXX. XXXXX XX.XX XX.XX XX.XX XXXXX XXXXX XX.XX XX.XX','Б':'XXXXX XXXXX XX... XXXX. XXXXX XX.XX XX.XX XXXXX XXXX.',
'В':'XXXX. XXXXX XX.XX XX.XX XXXX. XX.XX XX.XX XXXXX XXXX.','Г':'XXXXX XXXXX XX... XX... XX... XX... XX... XX... XX...',
'Ґ':'^2 ...XX ...XX XXXXX XXXXX XX... XX... XX... XX... XX... XX... XX...',
'Д':'..XXXXX. ..XXXXX. ..XX.XX. ..XX.XX. ..XX.XX. ..XX.XX. .XXX.XX. XXXXXXXX XXXXXXXX XX....XX XX....XX',
'Е':'XXXXX XXXXX XX... XXXX. XXXX. XX... XX... XXXXX XXXXX','Ё':'^3 XX.XX XX.XX ..... XXXXX XXXXX XX... XXXX. XXXX. XX... XX... XXXXX XXXXX',
'Є':'.XXXX. XXXXXX XX..XX XXXX.. XXXX.. XX.... XX..XX XXXXXX .XXXX.',
'Ж':'XX.XX.XX XX.XX.XX XX.XX.XX .XXXXXX. ..XXXX.. .XXXXXX. XX.XX.XX XX.XX.XX XX.XX.XX',
'З':'.XXX. XXXXX XX.XX ...XX ..XX. ...XX XX.XX XXXXX .XXX.','И':'XX..XX XX..XX XX..XX XX.XXX XXXXXX XXX.XX XX..XX XX..XX XX..XX',
'Й':'^3 .X..X. ..XX.. ...... XX..XX XX..XX XX..XX XX.XXX XXXXXX XXX.XX XX..XX XX..XX XX..XX',
'І':'XX XX XX XX XX XX XX XX XX','Ї':'^3 X..X X..X .... .XX. .XX. .XX. .XX. .XX. .XX. .XX. .XX. .XX.',
'К':'XX..XX XX..XX XX.XX. XXXXX. XXXX.. XXXXX. XX.XX. XX..XX XX..XX','Л':'..XXXX ..XXXX .XX.XX .XX.XX .XX.XX .XX.XX .XX.XX XXX.XX XX..XX',
'М':'XX....XX XXX..XXX XXXXXXXX XXXXXXXX XX.XX.XX XX.XX.XX XX....XX XX....XX XX....XX','Н':'XX.XX XX.XX XX.XX XX.XX XXXXX XXXXX XX.XX XX.XX XX.XX',
'О':'.XXX. XXXXX XX.XX XX.XX XX.XX XX.XX XX.XX XXXXX .XXX.','П':'XXXXX XXXXX XX.XX XX.XX XX.XX XX.XX XX.XX XX.XX XX.XX',
'Р':'XXXX. XXXXX XX.XX XX.XX XXXXX XXXX. XX... XX... XX...','С':'.XXX. XXXXX XX.XX XX... XX... XX... XX.XX XXXXX .XXX.',
'Т':'XXXXXX XXXXXX ..XX.. ..XX.. ..XX.. ..XX.. ..XX.. ..XX.. ..XX..','У':'XX.XX XX.XX XX.XX XX.XX XXXXX .XXXX ...XX XXXXX XXXX.',
'Ў':'^3 X...X .XXX. ..... XX.XX XX.XX XX.XX XX.XX XXXXX .XXXX ...XX XXXXX XXXX.',
'Ф':'...XX... .XXXXXX. XXXXXXXX XX.XX.XX XX.XX.XX XXXXXXXX .XXXXXX. ...XX... ...XX...','Х':'XX..XX XX..XX XXXXXX .XXXX. ..XX.. .XXXX. XXXXXX XX..XX XX..XX',
'Ц':'XX..XX. XX..XX. XX..XX. XX..XX. XX..XX. XX..XX. XX..XX. XXXXXXX XXXXXXX .....XX .....XX','Ч':'XX.XX XX.XX XX.XX XX.XX XXXXX .XXXX ...XX ...XX ...XX',
'Ш':'XX.XX.XX XX.XX.XX XX.XX.XX XX.XX.XX XX.XX.XX XX.XX.XX XX.XX.XX XXXXXXXX XXXXXXXX','Щ':'XX.XX.XX. XX.XX.XX. XX.XX.XX. XX.XX.XX. XX.XX.XX. XX.XX.XX. XX.XX.XX. XXXXXXXXX XXXXXXXXX .......XX .......XX',
'Ъ':'XXX.... XXX.... .XX.... .XX.... .XXXXX. .XXXXXX .XX..XX .XXXXXX .XXXXX.','Ы':'XX....XX XX....XX XX....XX XX....XX XXXX..XX XXXXX.XX XX.XX.XX XXXXX.XX XXXX..XX',
'Ь':'XX... XX... XX... XX... XXXX. XXXXX XX.XX XXXXX XXXX.','Э':'.XXXX. XXXXXX XX..XX ..XXXX ..XXXX ....XX XX..XX XXXXXX .XXXX.',
'Ю':'XX..XXX. XX.XXXXX XX.XX.XX XXXXX.XX XXXXX.XX XX.XX.XX XX.XX.XX XX.XXXXX XX..XXX.','Я':'.XXXX XXXXX XX.XX XX.XX XXXXX .XXXX XX.XX XX.XX XX.XX',
'D':'XXXX. XXXXX XX.XX XX.XX XX.XX XX.XX XX.XX XXXXX XXXX.','F':'XXXXX XXXXX XX... XXXX. XXXX. XX... XX... XX... XX...','G':'.XXXX. XXXXXX XX..XX XX.... XX.XXX XX.XXX XX..XX XXXXXX .XXXX.',
'J':'...XX ...XX ...XX ...XX ...XX ...XX XX.XX XXXXX .XXX.','L':'XX... XX... XX... XX... XX... XX... XX... XXXXX XXXXX','N':'XX..XX XXX.XX XXX.XX XXXXXX XXXXXX XX.XXX XX.XXX XX..XX XX..XX',
'Q':'.XXX.. XXXXX. XX.XX. XX.XX. XX.XX. XX.XX. XXXXX. XXXXXX .XX.XX','R':'XXXX. XXXXX XX.XX XX.XX XXXXX XXXX. XXXX. XX.XX XX.XX','S':'.XXXX XXXXX XX... XXX.. .XXX. ..XXX ...XX XXXXX XXXX.',
'U':'XX.XX XX.XX XX.XX XX.XX XX.XX XX.XX XX.XX XXXXX .XXX.','V':'XX..XX XX..XX XX..XX XX..XX XX..XX .XXXX. .XXXX. ..XX.. ..XX..','W':'XX....XX XX....XX XX....XX XX.XX.XX XX.XX.XX XXXXXXXX XXXXXXXX XXX..XXX XX....XX',
'Y':'XX..XX XX..XX XX..XX XXXXXX .XXXX. ..XX.. ..XX.. ..XX.. ..XX..','Z':'XXXXX XXXXX ...XX ..XXX .XXX. XXX.. XX... XXXXX XXXXX',
'1':'..XX .XXX XXXX XXXX ..XX ..XX ..XX ..XX ..XX','2':'.XXX. XXXXX XX.XX ...XX ..XXX .XXX. XXX.. XXXXX XXXXX','4':'...XX. ..XXX. .XXXX. XX.XX. XX.XX. XXXXXX XXXXXX ...XX. ...XX.',
'5':'XXXXX XXXXX XX... XXXX. XXXXX ...XX XX.XX XXXXX .XXX.','6':'.XXX. XXXXX XX... XXXX. XXXXX XX.XX XX.XX XXXXX .XXX.','7':'XXXXX XXXXX ...XX ...XX ..XX. ..XX. .XX.. .XX.. .XX..',
'8':'.XXX. XXXXX XX.XX XXXXX .XXX. XXXXX XX.XX XXXXX .XXX.','9':'.XXX. XXXXX XX.XX XX.XX XXXXX .XXXX ...XX XXXXX .XXX.',
'.':'.. .. .. .. .. .. .. XX XX',',':'.. .. .. .. .. .. .. XX XX .X X.',':':'.. .. XX XX .. .. XX XX ..','!':'XX XX XX XX XX XX .. XX XX','?':'.XXX. XXXXX XX.XX ...XX ..XX. ..XX. ..... ..XX. ..XX.',
'-':'.... .... .... .... XXXX XXXX .... .... ....','—':'....... ....... ....... ....... XXXXXXX XXXXXXX ....... ....... .......','+':'...... ...... ..XX.. ..XX.. XXXXXX XXXXXX ..XX.. ..XX.. ......',
'«':'...... ...... ..X..X .X..X. X..X.. .X..X. ..X..X ...... ......','»':'...... ...... X..X.. .X..X. ..X..X .X..X. X..X.. ...... ......',"'":'XX XX X. .. .. .. .. .. ..','"':'X.X X.X X.X ... ... ... ... ... ...',
'/':'...XX ...XX ...XX ..XX. ..XX. .XX.. .XX.. XX... XX...','&':'.XXX... XX.XX.. XX.XX.. .XXX... XXXX.XX XX.XXX. XX..XX. XXXXXXX .XXX.XX','(':'..X .XX XX. XX. XX. XX. XX. .XX ..X',')':'X.. XX. .XX .XX .XX .XX .XX XX. X..',
'№':'XX..XX.... XXX.XX.... XXX.XX.XX. XXXXXXX..X XXXXXXX..X XX.XXX.XX. XX.XXX.... XX..XX.XXX XX..XX....','%':'XX..X XX..X ...X. ...X. ..X.. .X... .X... X..XX X..XX','*':'..... X.X.X .XXX. XXXXX .XXX. X.X.X ..... ..... .....','_':'..... ..... ..... ..... ..... ..... ..... XXXXX XXXXX',
'#':'.XX.XX. .XX.XX. XXXXXXX XXXXXXX .XX.XX. XXXXXXX XXXXXXX .XX.XX. .XX.XX.','@':'.XXXXX. XX...XX X..XX.X X.X.X.X X.X.X.X X..XXXX XX..... .XXXXX. .......','…':'........ ........ ........ ........ ........ ........ ........ XX.XX.XX XX.XX.XX'};
const SLIM={
'А':'.XX. X..X X..X X..X XXXX X..X X..X','Б':'XXXX X... X... XXX. X..X X..X XXX.','В':'XXX. X..X X..X XXX. X..X X..X XXX.','Г':'XXXX X... X... X... X... X... X...','Ґ':'^1 ...X XXXX X... X... X... X... X... X...',
'Д':'..XXX. ..X.X. ..X.X. ..X.X. ..X.X. .X..X. XXXXXX X....X','Е':'XXXX X... X... XXX. X... X... XXXX','Ё':'^2 X..X .... XXXX X... X... XXX. X... X... XXXX','Є':'.XX. X..X X... XXX. X... X..X .XX.',
'Ж':'X.X.X X.X.X X.X.X .XXX. X.X.X X.X.X X.X.X','З':'.XX. X..X ...X .XX. ...X X..X .XX.','И':'X...X X...X X..XX X.X.X XX..X X...X X...X','Й':'^2 .XXX. ..... X...X X...X X..XX X.X.X XX..X X...X X...X',
'І':'X X X X X X X','Ї':'^2 X.X ... .X. .X. .X. .X. .X. .X. .X.','К':'X..X X..X X.X. XX.. X.X. X..X X..X','Л':'..XXX .X..X .X..X .X..X .X..X .X..X X...X','М':'X...X XX.XX X.X.X X.X.X X...X X...X X...X',
'Н':'X..X X..X X..X XXXX X..X X..X X..X','О':'.XX. X..X X..X X..X X..X X..X .XX.','П':'XXXX X..X X..X X..X X..X X..X X..X','Р':'XXX. X..X X..X X..X XXX. X... X...','С':'.XX. X..X X... X... X... X..X .XX.','Т':'XXXXX ..X.. ..X.. ..X.. ..X.. ..X.. ..X..',
'У':'X..X X..X X..X X..X .XXX ...X XXX.','Ў':'^2 .XX. .... X..X X..X X..X X..X .XXX ...X XXX.','Ф':'..X.. .XXX. X.X.X X.X.X X.X.X .XXX. ..X..','Х':'X...X X...X .X.X. ..X.. .X.X. X...X X...X','Ц':'X..X. X..X. X..X. X..X. X..X. X..X. XXXXX ....X',
'Ч':'X..X X..X X..X .XXX ...X ...X ...X','Ш':'X.X.X X.X.X X.X.X X.X.X X.X.X X.X.X XXXXX','Щ':'X.X.X. X.X.X. X.X.X. X.X.X. X.X.X. X.X.X. XXXXXX .....X','Ъ':'XX... .X... .X... .XXX. .X..X .X..X .XXX.','Ы':'X....X X....X X....X XXX..X X..X.X X..X.X XXX..X',
'Ь':'X... X... X... XXX. X..X X..X XXX.','Э':'.XX. X..X ...X .XXX ...X X..X .XX.','Ю':'X..XX. X.X..X X.X..X XXX..X X.X..X X.X..X X..XX.','Я':'.XXX X..X X..X .XXX .X.X X..X X..X',
'D':'XXX. X..X X..X X..X X..X X..X XXX.','F':'XXXX X... X... XXX. X... X... X...','G':'.XX. X..X X... X.XX X..X X..X .XXX','J':'...X ...X ...X ...X ...X X..X .XX.','L':'X... X... X... X... X... X... XXXX','N':'X...X XX..X XX..X X.X.X X..XX X..XX X...X',
'Q':'.XX.. X..X. X..X. X..X. X..X. X.XX. .XX.X','R':'XXX. X..X X..X XXX. XX.. X.X. X..X','S':'.XXX X... X... .XX. ...X ...X XXX.','U':'X..X X..X X..X X..X X..X X..X .XX.','V':'X...X X...X X...X X...X .X.X. .X.X. ..X..','W':'X...X X...X X...X X.X.X X.X.X XX.XX X...X',
'Y':'X...X X...X .X.X. ..X.. ..X.. ..X.. ..X..','Z':'XXXX ...X ..X. ..X. .X.. X... XXXX','1':'.X XX .X .X .X .X .X','2':'.XX. X..X ...X ..X. .X.. X... XXXX','4':'..XX. .X.X. X..X. X..X. XXXXX ...X. ...X.','5':'XXXX X... XXX. ...X ...X X..X .XX.','6':'.XX. X... X... XXX. X..X X..X .XX.','7':'XXXX ...X ...X ..X. ..X. .X.. .X..',
'8':'.XX. X..X X..X .XX. X..X X..X .XX.','9':'.XX. X..X X..X .XXX ...X ...X .XX.','.':'. . . . . . X',',':'. . . . . . X X',':':'. . X . . X .','!':'X X X X X . X','?':'.XX. X..X ...X ..X. .X.. .... .X..','-':'... ... ... XXX ... ... ...','—':'..... ..... ..... XXXXX ..... ..... .....','+':'... ... .X. XXX .X. ... ...',
'«':'..... ..... .X..X X..X. .X..X ..... .....','»':'..... ..... X..X. .X..X X..X. ..... .....',"'":'X X . . . . .','"':'X.X X.X ... ... ... ... ...','/':'...X ...X ..X. ..X. .X.. X... X...','&':'.XX.. X..X. X.X.. .X... X.X.X X..X. .XX.X','(':'.X X. X. X. X. X. .X',')':'X. .X .X .X .X .X X.','…':'..... ..... ..... ..... ..... ..... X.X.X',
'№':'X..X... XX.X... XX.X.X. X.XXX.X X.XX.X. X..X... X..XXXX','%':'X..X X..X ..X. ..X. .X.. X..X X..X','*':'... X.X .X. X.X ... ... ...','_':'.... .... .... .... .... .... XXXX','#':'.X.X. .X.X. XXXXX .X.X. XXXXX .X.X. .X.X.','@':'.XXX. X...X X.XXX X.X.X X.XXX X.... .XXX.'};
const SAME={A:'А',B:'В',E:'Е',K:'К',M:'М',H:'Н',O:'О',P:'Р',C:'С',T:'Т',X:'Х',I:'І',0:'О',3:'З','–':'—','“':'"','”':'"','„':'"','’':"'",'`':"'"};
export const FONTS={bold:{rows:9,gap:1,space:3,lead:2,set:BOLD},slim:{rows:7,gap:1,space:2,lead:2,set:SLIM}};
const KERN={'СВЯЖУ':{3:2},'СВЯ':{1:3}}; // the robot's legs hang between Ж and У, on phones between В and Я
const cache=new Map();
// a sign nobody has drawn: rasterise it on the loop grid (a loop is 1 wide and .74 tall)
function raster(ch,f){
 if(typeof document==='undefined')return null;const Q=12,R=f.rows,h=R*Q,w=16*Q,c=document.createElement('canvas');c.width=w;c.height=h*2;const g=c.getContext('2d',{willReadFrequently:true});
 g.fillStyle='#fff';g.textBaseline='alphabetic';g.setTransform(.74*1.12,0,0,1,Q,h);g.font=`${f===FONTS.bold?800:500} ${h/.72}px Arial, sans-serif`;g.fillText(ch,0,0);
 const d=g.getImageData(0,0,w,h*2).data,rows=[];for(let r=0;r<R+2;r++){let s='';for(let x=0;x<16;x++){let a=0;for(let j=0;j<Q;j++)for(let i=0;i<Q;i++)a+=d[((r*Q+j)*w+x*Q+i)*4+3];s+=a/Q/Q/255>.46?'X':'.'}rows.push(s)}
 while(rows.length>R&&!rows[rows.length-1].includes('X'))rows.pop();let a=16,b=-1;for(const s of rows){const i=s.indexOf('X'),j=s.lastIndexOf('X');if(i>=0){a=Math.min(a,i);b=Math.max(b,j)}}
 return b<0?null:{up:0,w:b-a+1,rows:rows.map(s=>s.slice(a,b+1))}}
export function glyph(ch,font='bold'){
 const f=FONTS[font],id=font+ch;if(cache.has(id))return cache.get(id);let src=f.set[ch]||f.set[SAME[ch]],g=null;
 if(src){let l=src.split(' '),up=0;if(l[0][0]==='^')up=+l.shift().slice(1);g={up,w:l[0].length,rows:l}}else g=raster(ch,f);cache.set(id,g);return g}
// capitals only, emoji and invisible signs dropped, spaces tidied
export const clean=t=>String(t??'').normalize('NFC').replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u00ad\u200b-\u200f\u2060\ufe0e\ufe0f\u20e3\p{Cc}\p{Co}\p{Cs}]/gu,m=>/[©®™\n\t]/.test(m)?' ':'').replace(/\s+/g,' ').trim().toUpperCase();
function line(str,font,n0){const f=FONTS[font],k=KERN[str],out=[];let x=0,i=0,up=0,dn=0;for(const ch of str){if(ch==='\u00ad')continue;if(ch===' '){x+=f.space-f.gap;i++;continue}const g=glyph(ch,font);if(g){out.push({ch,i:n0+i,x,g});x+=g.w+(k?.[i]??f.gap);up=Math.max(up,g.up);dn=Math.max(dn,g.rows.length-g.up-f.rows)}i++}
 const e=out[out.length-1];return{str,list:out,w:e?e.x+e.g.w:0,up,dn}}
function build(strs,font){const f=FONTS[font];let y=0,n=0,w=0;const L=[];strs.forEach((s,i)=>{const l=line(s,font,n);n+=[...s].length+1;if(i)y+=f.rows+f.lead+Math.max(0,L[i-1].dn-1)+l.up;l.y=y;L.push(l);w=Math.max(w,l.w)});
 return{font,lines:L,w,h:y+f.rows,up:L[0].up,dn:L[L.length-1].dn}}
function breaks(t){const a=[];for(let i=1;i<t.length;i++)if(t[i]===' ')a.push([t.slice(0,i),t.slice(i+1)]);else if(t[i-1]==='-'&&t[i]!==' ')a.push([t.slice(0,i),t.slice(i)]);else if(t[i-1]==='\u00ad')a.push([t.slice(0,i-1)+'-',t.slice(i)]);return a}
// the largest setting that fits: sizes are loop scales, room(k) -> {cols, rows}
export function fit(text,sizes,room,o={}){
 const t=clean(text),fonts=o.font?[o.font]:['bold','slim'],small=sizes[sizes.length-1],ok=(s,k)=>{const r=room(k);return s.w<=r.cols&&s.h+s.up+s.dn+1<=r.rows};let last=null;
 if(Array.isArray(o.lines)){for(const font of fonts)for(const k of sizes){last={...build(o.lines.map(clean),font),k};if(ok(last,k))return last}return last}
 // every way to break it into n lines at spaces and hyphens, the narrowest one that fits
 const split=(t,n)=>n<2?[[t]]:breaks(t).flatMap(([a,b])=>split(b,n-1).map(r=>[a,...r]));
 const pick=t=>{for(const font of fonts)for(const k of sizes)for(let n=1;n<=(o.maxLines??(font==='slim'?3:2));n++){let b=null;for(const p of split(t,n)){const s=build(p,font);if(ok(s,k)&&(!b||s.w<b.w))b=s}if(b)return{...b,k}}return null};
 let r=pick(t);if(r)return r;
 // long words get a soft hyphen between syllables near the middle
 const h=t.split(' ').map(w=>{const c=[...w];if(c.length<8||/[^А-ЯЁA-Z]/.test(w))return w;const m=c.length/2;let b=0;for(let i=3;i<=c.length-3;i++)if(/[^АЕЁИОУЫЭЮЯAEIOUYЬЪЙ][АЕЁИОУЫЭЮЯAEIOUY]/.test(c[i]+c[i+1])&&/[АЕЁИОУЫЭЮЯAEIOUY]/.test(c[i-2]+c[i-1])&&Math.abs(i-m)<Math.abs(b-m))b=i;return b?c.slice(0,b).join('')+'\u00ad'+c.slice(b).join(''):w}).join(' ');
 if(h!==t&&(r=pick(h)))return r;
 // nothing fits: fewer words, then fewer letters, with an ellipsis
 const w=t.split(' ');for(let n=Math.min(w.length-1,12);n>0;n--)if(r=pick(w.slice(0,n).join(' ').replace(/[ ,.&+—-]+$/,'')+'…'))return{...r,cut:true};
 const c=[...w[0]];for(let n=Math.min(c.length-1,40);n>0;n--)if(r=pick(c.slice(0,n).join('')+'…'))return{...r,cut:true};
 return{...build([''],fonts[0]),k:small,cut:true}}
