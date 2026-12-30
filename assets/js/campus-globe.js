/* campus-globe.js: the globe that zooms into Zurich and New York and dives to the ETH and Columbia campuses.
   Needs campus-globe-data.js loaded first. API: window.CampusGlobe.mount(canvas, options). See CAMPUS-GLOBE-BRIEF.md.
   Map data (c) OpenStreetMap contributors, ODbL. Terrain: Mapzen Terrarium tiles. */
(()=>{'use strict'
if(!window.CAMPUS_GLOBE_DATA)throw new Error('campus-globe.js: load campus-globe-data.js first')
const {sin,cos,PI,min,max,abs,round,hypot,exp,sqrt,acos,asin,atan2}=Math,TAU=2*PI
const clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t
const easeOut=t=>1-(1-t)**3,easeIO=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2
const sm=(x,a,b)=>{const f=clamp((x-a)/(b-a));return f*f*(3-2*f)}
const rng=n=>()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
const INK='#191A17',LIGHT='#F5F2E9',PAPER='#EFEDE6',NIGHT='#181916',SIGNAL='#F45A19'
const REST=.5,PITCH=.3,PITCHC=.62,D=window.CAMPUS_GLOBE_DATA

/* ---------- colours ---------- */
// from the light orange of a named building to full orange while the figure is there (t: 0 to 1, in eighths)
const GLOW=new Map(),glowTo=(a,b,t)=>{const n=round(clamp(t||0)*8);if(!n)return a;const k=a+b+n;if(!GLOW.has(k))GLOW.set(k,blend(a,b,n/8));return GLOW.get(k)}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))
const blend=(a,b,t)=>{const A=hex(a),B=hex(b);return '#'+A.map((v,i)=>round(mix(v,B[i],t)).toString(16).padStart(2,'0')).join('')}
function theme(dark){
 const fg=dark?LIGHT:INK,bg=dark?NIGHT:PAPER,top=dark?LIGHT:'#FCFBF7',lit=dark?'#C9C6BC':'#E2DFD5',sh=dark?'#6F6D66':'#B4B1A5'
 return {fg,bg,top,side:[0,1,2,3,4].map(i=>blend(sh,lit,i/4)),ground:blend(bg,top,dark?.1:.5),gside:blend(bg,fg,dark?.28:.16),
  water:blend(bg,fg,dark?.2:.13),park:blend(bg,fg,dark?.1:.06),
  ghT:blend(bg,top,dark?.3:.35),ghS:blend(bg,fg,dark?.3:.13),accS:[0,1,2,3,4].map(i=>blend('#9E3409','#DD5215',i/4)),accL:'#7A2806',
  ac2T:blend(SIGNAL,top,.5),ac2S:[0,1,2,3,4].map(i=>blend('#B9663F','#EFA07C',i/4))}
}

/* ---------- scenes: prisms, domes, lines and dots. x right, y up, z toward the viewer, in metres ---------- */
const HOUSES=50   // layers below this are ground: terrain, water, parks, streets
function Scene(den){
 let gid=0,cur=null
 const s={solids:[],lines:[],items:[],dots:[],den,ox:0,oz:0}
 const put=(q,list)=>{list.push(q);s.items.push(q)}
 const G=(x,z,by,o)=>{if(cur){if(cur.x===null){cur.x=x;cur.z=z;cur.by=by}return cur}return {id:++gid,layer:o.layer??HOUSES,x,z,by,big:!!o.big}}
 s.group=(fn,o={})=>{cur={id:++gid,layer:o.layer??HOUSES,x:null,z:null,by:0,big:!!o.big};fn();cur=null}
 s.prism=(poly,y0,y1,o={})=>{let mx=0,mz=0;for(const p of poly){mx+=p[0];mz+=p[1]}
  put({poly,top:o.top||null,y0,y1,g:G(mx/poly.length,mz/poly.length,y0,o),acc:o.acc||0,tone:o.tone||'',ghost:!!o.ghost,col:o.col||null,flat:y0===y1,den:s.den},s.solids)}
 s.box=(cx,cz,w,d,y0,h,o)=>s.prism([[cx-w/2,cz-d/2],[cx+w/2,cz-d/2],[cx+w/2,cz+d/2],[cx-w/2,cz+d/2]],y0,y0+h,o)
 // a box with a hipped roof on top
 s.hip=(x0,x1,z0,z1,y0,h,rh,o)=>{s.prism([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],y0,y0+h,o);const m=min(x1-x0,z1-z0)*.42
  s.prism([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],y0+h,y0+h+rh,{...o,top:[[x0+m,z0+m],[x1-m,z0+m],[x1-m,z1-m],[x0+m,z1-m]]})}
 s.cyl=(cx,cz,r,y0,h,n,o,a0=0,a1=TAU)=>{const P=[],full=a1-a0>TAU-.01;for(let i=0;i<(full?n:n+1);i++){const t=a0+(a1-a0)*i/n;P.push([cx+r*cos(t),cz+r*sin(t)])}s.prism(P,y0,y0+h,o)}
 s.dome=(cx,cz,r,y0,h,o={})=>{put({dome:1,cx,cz,r,y0,h,g:G(cx,cz,y0,o),acc:!!o.acc,ribs:o.ribs||0,den:s.den},s.solids)}
 s.line=(pts,w=1,o={})=>{put({line:1,pts,w,g:G(pts[0][0],pts[0][2],pts[0][1],o),acc:!!o.acc,dash:!!o.dash},s.lines)}
 s.dot=(x,y,z,w=.5,top=false)=>{s.dots.push({x,y,z,w,top})}
 // embed another scene, moved
 s.add=(o,ox,oy,oz)=>{
  const map=new Map(),gg=g=>{if(!map.has(g))map.set(g,{id:++gid,layer:g.layer,x:g.x+ox,z:g.z+oz,by:g.by+oy,big:g.big});return map.get(g)}
  const mv=P=>P&&P.map(p=>[p[0]+ox,p[1]+oz]),pp=q=>q.pts&&q.pts.map(p=>({...p,x:p.x+ox,y:p.y+oy,z:p.z+oz}))
  for(const q of o.items){
   if(q.line)put({...q,pts:q.pts.map(p=>[p[0]+ox,p[1]+oy,p[2]+oz]),g:gg(q.g)},s.lines)
   else put(q.dome?{...q,cx:q.cx+ox,cz:q.cz+oz,y0:q.y0+oy,g:gg(q.g),pts:pp(q)}:{...q,poly:mv(q.poly),top:mv(q.top),y0:q.y0+oy,y1:q.y1+oy,g:gg(q.g),pts:pp(q)},s.solids)}
  for(const d of o.dots)s.dots.push({...d,x:d.x+ox,y:d.y+oy,z:d.z+oz})
 }
 return s
}
const inPoly=(P,x,z)=>{let s=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])s=!s}return s}
// dots for the Points look
function sample(q,r){
 const pts=[],den=q.den,add=(x,y,z,w)=>pts.push({x,y,z,w,k:r()})
 const E=(a,b,w)=>{const n=max(2,round(hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])*den)+1);for(let i=0;i<n;i++){const t=i/(n-1);add(mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t),w)}}
 if(q.dome){const {cx,cz,r:R,y0,h}=q
  for(let j=0;j<=5;j++){const th=j/6*PI/2,m=max(4,round(TAU*R*cos(th)*den*.75));for(let i=0;i<m;i++){const t=i/m*TAU;add(cx+R*cos(th)*cos(t),y0+h*sin(th),cz+R*cos(th)*sin(t),j?.95:1.05)}}
  add(cx,y0+h,cz,1.2)
  for(let i=0;i<q.ribs;i++){const t=i/q.ribs*TAU;for(let j=1;j<=5;j++){const th=j/6*PI/2;add(cx+R*cos(th)*cos(t),y0+h*sin(th),cz+R*cos(th)*sin(t),1.15)}}
  return pts}
 const P=q.poly,T=q.top||P,n=P.length,tall=(q.y1-q.y0)*den>.6
 for(let i=0;i<n;i++){const j=(i+1)%n,a=P[i],b=P[j],ta=T[i],tb=T[j];E([ta[0],q.y1,ta[1]],[tb[0],q.y1,tb[1]],q.flat?.7:1.1)
  if(tall||q.top){if(!q.top)E([a[0],q.y0,a[1]],[b[0],q.y0,b[1]],.75);if(n<=12)E([a[0],q.y0,a[1]],[ta[0],q.y1,ta[1]],.95)
   const m=round(hypot(b[0]-a[0],b[1]-a[1])*(q.y1-q.y0)*den*den*.28);for(let k=0;k<m;k++){const t=r(),u=r();add(mix(mix(a[0],b[0],t),mix(ta[0],tb[0],t),u),mix(q.y0,q.y1,u),mix(mix(a[1],b[1],t),mix(ta[1],tb[1],t),u),.4)}}}
 if(!q.flat){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of T){x0=min(x0,p[0]);x1=max(x1,p[0]);z0=min(z0,p[1]);z1=max(z1,p[1])}
  for(let k=round((x1-x0)*(z1-z0)*den*den*.28);k-->0;){const x=mix(x0,x1,r()),z=mix(z0,z1,r());if(n<=4||inPoly(T,x,z))add(x,q.y1,z,.42)}}
 return pts
}
function prep(s){
 const r=rng(977+s.solids.length*31),cy=cos(REST),sy=sin(REST),cp=cos(PITCH),sp=sin(PITCH)
 let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,rm=0
 const ext=(x,y,z)=>{const zz=-x*sy+z*cy,X=x*cy+z*sy,Y=y*cp-zz*sp;x0=min(x0,X);x1=max(x1,X);y0=min(y0,Y);y1=max(y1,Y);rm=max(rm,hypot(x-s.ox,z-s.oz))}
 for(const q of s.solids){
  if(q.dome){for(let i=0;i<8;i++)ext(q.cx+q.r*cos(i*PI/4),q.y0,q.cz+q.r*sin(i*PI/4));ext(q.cx,q.y0+q.h,q.cz)}
  else for(const p of q.poly){ext(p[0],q.y0,p[1]);ext(p[0],q.y1,p[1])}
  if(s.den&&!q.pts)q.pts=sample(q,r)}
 for(const l of s.lines)if(l.g.layer>=HOUSES)for(const p of l.pts)ext(p[0],p[1],p[2])
 for(const q of s.solids)q.g.n=(q.g.n||0)+1
 s.cx=(x0+x1)/2;s.y0=y0;s.pw=x1-x0;s.ph=y1-y0;s.norm=max(s.pw,s.ph*1.3);s.rmax=rm||1;return s
}
const area=a=>{let s=0;for(let i=0,j=a.length-1;i<a.length;j=i++)s+=a[j][0]*a[i][1]-a[i][0]*a[j][1];return s}
const project=(cam,x,y,z)=>{const cy=cos(cam.yaw),sy=sin(cam.yaw),dx=x-cam.tx,dz=z-cam.tz,zz=-dx*sy+dz*cy;return [cam.cx+(dx*cy+dz*sy)*cam.k,cam.cy-((y-(cam.ty||0))*cos(cam.pitch)-zz*sin(cam.pitch))*cam.k]}
let FRAME=0
// cam: world point (tx,ty,tz) sits at screen (cx,cy); k pixels per metre. Faces are collected and drawn in batches of equal colour.
function render(c,sc,cam,look,th,o={}){
 const A=o.alpha??1;if(A<=.01||cam.k<=0)return
 FRAME++
 const F=o.F??1,frac=o.frac??1,cy=cos(cam.yaw),sy=sin(cam.yaw),cp=cos(cam.pitch),sp=sin(cam.pitch),k=cam.k,ty=cam.ty||0,W=o.W||0,dotR=o.dot||1,span=cam.span||1
 const P=(x,y,z)=>{const dx=x-cam.tx,dz=z-cam.tz,zz=-dx*sy+dz*cy;return [cam.cx+(dx*cy+dz*sy)*k,cam.cy-((y-ty)*cp-zz*sp)*k,zz]}
 const ox=o.ox??sc.ox,oz=o.oz??sc.oz,rmax=o.rmax??sc.rmax
 const up=g=>{if(g.f===FRAME)return;g.f=FRAME;const dx=g.x-cam.tx,dz=g.z-cam.tz;g.zz=-dx*sy+dz*cy
  g.v=F>=1?1:easeOut(clamp(F*1.6-hypot(g.x-ox,g.z-oz)/rmax*.6))
  g.vis=true;if(W&&!g.big){const p=P(g.x,g.by,g.z);g.vis=p[0]>-70&&p[0]<W+70&&p[1]>-70&&p[1]<W+120}}
 const items=o.extra?sc.items.concat(o.extra):sc.items
 for(const q of items)up(q.g)
 const order=items.slice().sort((a,b)=>a.g.layer-b.g.layer||a.g.zz-b.g.zz)
 const bat=new Map();let nb=0
 const push=(fill,fa,stroke,sa,lw,a)=>{const key=fill+'|'+fa+'|'+stroke+'|'+sa+'|'+lw;let e=bat.get(key);if(!e){e={fill,fa,stroke,sa,lw,p:[]};bat.set(key,e)}e.p.push(a)}
 const trace=e=>{c.beginPath();for(const a of e.p){c.moveTo(a[0][0],a[0][1]);for(let i=1;i<a.length;i++)c.lineTo(a[i][0],a[i][1]);c.closePath()}}
 const flush=()=>{if(!bat.size)return
  for(const e of bat.values())if(e.fill){trace(e);c.globalAlpha=e.fa;c.fillStyle=e.fill;c.fill()}
  for(const e of bat.values())if(e.stroke){trace(e);c.globalAlpha=e.sa;c.strokeStyle=e.stroke;c.lineWidth=e.lw;c.stroke()}
  bat.clear();nb=0}
 const qa=a=>round(a*10)/10
 // kind: 0 top, 1 side, 2 flat ground shape, 3 dome patch; b: brightness 0..4
 const face=(a,q,kind,b,ga)=>{
  const al=qa(ga);if(al<=0)return
  if(look==='solid'){
   const fill=q.col?q.col[kind?1:0]:kind===2?(th[q.tone]||th.park):q.acc===2?(kind?glowTo(th.ac2S[b],th.accS[b],sc.glow&&sc.glow[q.hl]):glowTo(th.ac2T,SIGNAL,sc.glow&&sc.glow[q.hl])):q.acc?(kind?th.accS[b]:SIGNAL):q.ghost?(kind?th.ghS:th.ghT):q.tone==='ground'?(kind?th.gside:th.ground):kind?th.side[b]:th.top
   push(fill,al,q.acc?th.accL:th.fg,qa(ga*(kind===3?.22:kind===2?.3:q.ghost?.2:o.soft?.3:.42)),o.soft?.5:.6,a)
  }else push(kind===2?null:th.bg,al,q.acc?SIGNAL:th.fg,qa(ga*(kind===2?.5:kind===3?.5:q.ghost?.3:o.soft?.6:.9)),kind===3||o.soft?.6:.9,a)
 }
 const pts=(q,ga)=>{const v=q.g.v,by=q.g.by;c.fillStyle=q.acc?SIGNAL:th.fg
  for(const p of q.pts){if(p.k>frac)continue;const s=P(p.x,by+(p.y-by)*v,p.z),dn=clamp(.5+s[2]/span),r=dotR*(.8+.45*dn)*(q.acc?1.2:1)
   c.globalAlpha=clamp(p.w*(.32+.68*dn))*ga;c.fillRect(s[0]-r,s[1]-r,2*r,2*r)}}
 const prism=q=>{
  const g=q.g;if(!g.vis)return;const v=g.v,by=g.by,ga=A*min(1,v*3);if(ga<=.01)return
  if(look==='points'){if(q.pts)pts(q,ga);return}
  const n=q.poly.length,y0=by+(q.y0-by)*v,y1=by+(q.y1-by)*v,tp=q.top||q.poly,T=tp.map(p=>P(p[0],y1,p[1]))
  if(q.flat){if(look==='slices')push(null,0,th.fg,qa(ga*.5),.8,T);else face(T,q,2,0,ga);return}
  if(look==='slices'){const dy=3.4/(k*cp),col=q.acc?SIGNAL:th.fg,a1=qa(ga*.45)
   for(let y=y0;y<y1-dy*.4;y+=dy){const t=(y-y0)/(y1-y0||1);push(null,0,col,a1,.8,q.poly.map((p,i)=>P(mix(p[0],tp[i][0],t),y,mix(p[1],tp[i][1],t))))}
   push(null,0,col,qa(ga*.95),.8,T);return}
  const B=q.poly.map(p=>P(p[0],y0,p[1])),st=area(B)>0,sides=[]
  for(let i=0;i<n;i++){const j=(i+1)%n,quad=[T[j],T[i],B[i],B[j]];if(area(quad)>0!==st)continue
   const ex=q.poly[j][0]-q.poly[i][0],ez=q.poly[j][1]-q.poly[i][1],L=hypot(ex,ez)||1;let nx=ez/L,nz=-ex/L;if(-nx*sy+nz*cy<0){nx=-nx;nz=-nz}
   sides.push([quad,B[i][2]+B[j][2],round(clamp(.5-.45*(nx*cy+nz*sy)+(q.top?.12:0))*4)])}
  sides.sort((a,b)=>a[1]-b[1]);for(const f of sides)face(f[0],q,1,f[2],ga)
  if(!q.top||area(T)!==0)face(T,q,0,4,ga)
 }
 const DR=5,DS=16
 const dome=q=>{
  const g=q.g;if(!g.vis)return;const v=g.v,by=g.by,ga=A*min(1,v*3);if(ga<=.01)return
  if(look==='points'){if(q.pts)pts(q,ga);return}
  const yb=by+(q.y0-by)*v,h=q.h*v
  if(look==='slices'){const dy=3.4/(k*cp),col=q.acc?SIGNAL:th.fg
   for(let y=0;y<h;y+=dy){const rr=q.r*sqrt(max(0,1-(y/h)**2)),a=[];for(let i=0;i<20;i++)a.push(P(q.cx+rr*cos(i/20*TAU),yb+y,q.cz+rr*sin(i/20*TAU)));push(null,0,col,qa(ga*.6),.8,a)}return}
  const V=[];for(let j=0;j<DR;j++){const tj=j/DR*PI/2,row=[];for(let i=0;i<DS;i++){const t=i/DS*TAU;row.push(P(q.cx+q.r*cos(tj)*cos(t),yb+h*sin(tj),q.cz+q.r*cos(tj)*sin(t)))}V.push(row)}
  const apex=P(q.cx,yb+h,q.cz),st=area(V[0])>0,fs=[]
  for(let j=0;j<DR;j++)for(let i=0;i<DS;i++){const i2=(i+1)%DS,a=j<DR-1?[V[j][i],V[j][i2],V[j+1][i2],V[j+1][i]]:[V[j][i],V[j][i2],apex]
   if(area(a)>0!==st)continue
   const tm=(i+.5)/DS*TAU,tj=(j+.5)/DR*PI/2
   fs.push([a,a[0][2]+a[1][2],round(clamp(.5-.4*(cos(tm)*cy+sin(tm)*sy)*cos(tj)+.3*sin(tj))*4)])}
  fs.sort((a,b)=>a[1]-b[1]);for(const f of fs)face(f[0],q,3,f[2],ga)
 }
 const line=q=>{
  const g=q.g;if(!g.vis)return;const v=g.v,by=g.by;c.beginPath()
  q.pts.forEach((p,i)=>{const s=P(p[0],by+(p[1]-by)*v,p[2]);i?c.lineTo(s[0],s[1]):c.moveTo(s[0],s[1])})
  c.globalAlpha=A*min(1,v*3)*min(1,q.w)*(look==='solid'?.75:.9);c.strokeStyle=q.acc?SIGNAL:th.fg
  if(look==='points'){c.lineWidth=1.6*dotR;c.setLineDash([1.6*dotR,3.2*dotR])}else{c.lineWidth=max(.8,q.w*.9);if(q.dash)c.setLineDash([2,4])}
  c.stroke();c.setLineDash([])
 }
 // the little walker: a stick figure of fixed size on screen, sorted among the buildings so they can hide it
 const fig=(q,al)=>{
  const p=P(q.x,q.y,q.z),h=o.figPx||15,a=q.still?.42:sin(q.phase)*.55,x=p[0],y=p[1];al*=q.al==null?1:q.al;if(al<=.01)return
  if(q.trail&&al>.5){c.fillStyle=SIGNAL;for(const t of q.trail){const s=P(t.x,t.y+.4,t.z);c.globalAlpha=A*t.a;c.beginPath();c.arc(s[0],s[1],max(1.3,h*.085),0,TAU);c.fill()}} // the few steps just behind him
  const body=()=>{c.beginPath()
   c.moveTo(x,y-h*.45);c.lineTo(x,y-h*.8)
   c.moveTo(x,y-h*.45);c.lineTo(x+sin(a)*h*.3,y);c.moveTo(x,y-h*.45);c.lineTo(x-sin(a)*h*.3,y)
   c.moveTo(x,y-h*.76);c.lineTo(x-sin(a)*h*.26,y-h*.48)
   c.moveTo(x,y-h*.76);if(q.wave)c.lineTo(x+h*.38,y-h*.9);else c.lineTo(x+sin(a)*h*.26,y-h*.48)
   c.moveTo(x+h*.13,y-h*.93);c.arc(x,y-h*.93,h*.13,0,TAU)}
  c.lineCap='round';c.lineJoin='round'
  c.globalAlpha=A*al;c.strokeStyle=th.bg;c.lineWidth=max(3.4,h*.3);body();c.stroke()
  c.globalAlpha=A*al;c.strokeStyle=th.fg;c.fillStyle=th.fg;c.lineWidth=max(1.4,h*.11);body();c.stroke()
  c.beginPath();c.arc(x,y-h*.93,h*.13,0,TAU);c.fill();c.lineCap='butt'
 }
 const dots=top=>{c.fillStyle=th.fg;const r=dotR*.8;for(const d of sc.dots){if(d.top!==top)continue;const s=P(d.x,d.y,d.z);if(W&&(s[0]<0||s[0]>W||s[1]<0||s[1]>W))continue;c.globalAlpha=d.w*A*min(1,F*2);c.fillRect(s[0]-r,s[1]-r,2*r,2*r)}}
 const band=items.length<700?1:look==='solid'?28:8
 let low=true,lay=-1
 for(const q of order){
  if(q.g.layer<HOUSES&&q.g.layer!==lay){flush();lay=q.g.layer}
  if(low&&q.g.layer>=HOUSES){flush();dots(false);low=false}
  if(q.fig){flush();fig(q,1)}else if(q.line){flush();line(q)}else{q.dome?dome(q):prism(q);if(q.g.n>1||!low&&++nb>=band)flush()}
 }
 flush();if(low)dots(false);dots(true)
 if(o.extra)for(const q of o.extra)if(q.fig)fig(q,.5)   // still faintly visible when a building hides it
 c.globalAlpha=1
}

/* ---------- the two main buildings, modelled by hand on their real outlines ---------- */
const pairs=(a,o)=>{const P=[];for(let i=o;i<a.length;i+=2)P.push([a[i],a[i+1]]);return P}
// ETH main building. Front (toward the city) is z = 76 to 81; the rotunda and dome are at the back, between Gull's two wings
function ethHG(){
 const s=Scene(.2)
 s.group(()=>{
  for(const q of [-1,1]){s.hip(q>0?42:-64,q>0?64:-42,-35.7,2,0,22,5);s.hip(q>0?59.5:-75,q>0?75:-59.5,-30,-7.5,0,21,4)}
  s.cyl(0,3,17.5,0,26,16,{},PI,TAU)
  for(let i=0;i<=10;i++){const t=PI+i/10*PI;s.line([[17.9*cos(t),7,3+17.9*sin(t)],[17.9*cos(t),23,3+17.9*sin(t)]],.9)}
  s.hip(-64,64,2,18,0,22,5)
  for(const q of [-1,1]){s.box(q*31.5,39,35,42,0,9);s.hip(q>0?49:-64,q>0?64:-49,18,60,0,22,5)}
  s.box(0,39,28,42,0,21)
  s.cyl(0,3,17.5,26,5,24)
  s.dome(0,3,17.5,31,13.5,{ribs:16})
  s.cyl(0,3,3,44.5,5,10);s.line([[0,49.5,3],[0,54,3]],1.6,{acc:1})
  s.hip(-64,64,60,76,0,22,5)
  for(const q of [-1,1])s.hip(q>0?50:-64,q>0?64:-50,76,81.5,0,23,4)
  s.box(0,78,29.5,4.3,0,26)
  for(let i=0;i<8;i++){const x=-12.3+i*3.5;s.line([[x,11,80.3],[x,23,80.3]],.9)}
 })
 for(const y of [7,14])for(const q of [-1,1])for(let x=19;x<49;x+=3.7)s.dot(q*x,y,76.2,.85,true)
 return prep(s)
}
// Low Library: the real cross-shaped outline on its terrace, wide steps with the statue, ten columns, an eight-sided drum, a low dome
function lowLib(){
 const s=Scene(.42),F=pairs(D.col.low,0).map(p=>[p[0]-17.75,p[1]+101])
 s.group(()=>{
  s.box(0,2,78,70,0,6)
  s.prism(F,6,27)
  s.box(0,0,40,40,27,4)
  s.cyl(0,0,17.5,31,4.5,8,{},PI/8,TAU+PI/8)
  s.dome(0,0,16.5,35.5,9)
  for(let i=0;i<10;i++){const x=-12.6+i*2.8;s.line([[x,8,31.2],[x,24,31.2]],.9)}
  for(let i=0;i<8;i++)s.box(0,(37+61-3*i)/2,96-4*i,61-3*i-37,.75*i,.75)
  s.box(0,47,2.2,2.2,3.75,3.4,{acc:1})
 })
 return prep(s)
}
const GL={layer:2,big:1}
// acc 2: a named building, light orange; hl is its key in scene.glow (H main building, M engineering, B Butler), which turns it full orange
const addMain=(s,o,x,y,z,from)=>{const n=s.solids.length;s.add(o,x,y,z);for(const q of s.solids.slice(n))if(!q.acc&&(q.dome||q.y1>from)){q.acc=2;q.hl='H'}}
const named=(s,k)=>{const q=s.solids[s.solids.length-1];q.acc=2;q.hl=k}
const BUTLER=D.col.b.find(b=>inPoly(pairs(b,2),17,135))
const triples=a=>{const P=[];for(let i=0;i<a.length;i+=3)P.push([a[i],a[i+1],a[i+2]]);return P}
// near: only what stands within this distance of the main building (for the small version on the globe)
function ethCampus(hg,near){
 const s=Scene(.2),E=D.eth;s.ox=2.6;s.oz=22
 if(!near){
  for(const c of E.cont){const P=[];for(let i=1;i<c.length;i+=2)P.push([c[i],c[0],c[i+1]]);s.line(P,.3,{layer:1,big:1})}
  for(const r of E.roads){const P=[];for(let i=1;i<r.length;i+=3)P.push([r[i],r[i+1]+.3,r[i+2]]);s.line(P,r[0]?1.5:.55,GL)}
 }
 for(const b of E.b){const P=pairs(b,4);let cx=0,cz=0;for(const p of P){cx+=p[0];cz+=p[1]}cx/=P.length;cz/=P.length
  if(near&&hypot(cx-2.6,cz-22)>near)continue
  if(b[3])s.prism(P,b[0],b[1],{layer:3,tone:'ground',big:1});else{s.prism(P,b[0],b[1]);if(b[2])named(s,'M')}}
 addMain(s,hg,0,0,0,0)
 const u=E.b.find(b=>inPoly(pairs(b,4),185,40));if(u&&!near)s.group(()=>{s.box(185,40,13,13,u[1],40);s.dome(185,40,6.5,u[1]+40,7)})
 return prep(s)
}
function colCampus(low,near){
 const s=Scene(.2);s.ox=17;s.oz=-80
 if(!near){s.line([[-123,.2,3],[150,.2,3]],.7,GL);for(const x of [-10,45])s.line([[x-22,.2,22],[x+22,.2,22],[x+22,.2,98],[x-22,.2,98],[x-22,.2,22]],.4,GL)}
 for(const b of D.col.b){const P=pairs(b,2);let cx=0,cz=0;for(const p of P){cx+=p[0];cz+=p[1]}cx/=P.length;cz/=P.length
  if(near&&(cx<-125||cx>155||cz<-315||cz>172))continue
  s.prism(P,0,b[0]);if(b[1])named(s,'M');else if(b===BUTLER)named(s,'B')}
 addMain(s,low,17.75,0,-101,6.5)
 if(!near)s.group(()=>{s.box(-109,13,6,13,0,1.2);s.box(-109,13,4.2,11.2,1.22,.05,{col:['#2C2D29','#2C2D29']})})
 return prep(s)
}

/* ---------- the two cities, from map data ---------- */
function zhCity(){
 const Z=D.zh,s=Scene(0),V=3,T=Z.lt*V,base=Z.at*T
 for(const w of Z.water)s.prism(pairs(w,0),0,0,{layer:0,tone:'water',big:1})
 for(const t of Z.terr)s.prism(pairs(t,1),t[0]*T,(t[0]+1)*T,{layer:1+t[0],tone:'ground',big:1})
 for(const p of Z.parks)s.prism(pairs(p,1),p[0]*T+.5,p[0]*T+.5,{layer:1.5+p[0],tone:'park',big:1})
 for(let i=0;i<Z.trees.length;i+=3)s.dot(Z.trees[i],Z.trees[i+2]*T,Z.trees[i+1],.34)
 const R=Z.rail.filter(p=>hypot(p[0]-Z.c[0],p[1]-Z.c[1])<Z.rad-150);for(const o of [-36,-18,0,18,36])s.line(R.map((p,i)=>[p[0]+o*(.35+i*.1)*.74,1,p[1]+o*(.35+i*.1)*.67]),.5,{layer:.5,big:1})
 for(const b of Z.blocks)s.prism(pairs(b,2),b[1]*T,b[1]*T+b[0]*V)
 s.group(()=>{s.box(0,39,128,74,base,22*V,{acc:1});for(const q of [-1,1])s.box(q*53,-17,22,38,base,22*V,{acc:1});s.dome(0,3,19,base+22*V,16*V,{acc:1})})
 prep(s);return Object.assign(s,{c:Z.c,rad:Z.rad,at:[-50,base,22],sea:false,ox:2.6,oz:22,rmax:Z.rad*1.5,k2:1/165})
}
function nyCity(){
 const N=D.ny,s=Scene(0),V=2.5,Y=24
 for(const l of N.land)s.prism(pairs(l,0),0,Y,{layer:0,tone:'ground',big:1})
 for(const w of N.water)s.prism(pairs(w,0),Y,Y,{layer:1,tone:'water',big:1})
 for(const p of N.parks)s.prism(pairs(p,0),Y+.5,Y+.5,{layer:2,tone:'park',big:1})
 for(let i=0;i<N.trees.length;i+=2)s.dot(N.trees[i],Y,N.trees[i+1],.34)
 for(const b of N.blocks)s.prism(pairs(b,2),Y,Y+b[0]*V,{ghost:!!b[1]})
 s.box(13,-80,272,496,Y,26*V,{acc:1})
 prep(s);return Object.assign(s,{c:N.c,rad:N.rad,at:[17,Y,-80],sea:true,ox:17,oz:-80,rmax:N.rad*1.6,k2:1/215})
}
const HG=ethHG(),LOW=lowLib()
const CT={zh:Object.assign(zhCity(),{ctx:ethCampus(HG,0),atC:[-50,0,22]}),ny:Object.assign(nyCity(),{ctx:colCampus(LOW,0),atC:[17,0,-80]})}
const WALK={};for(const [k,a] of [['zh',D.eth.walk],['ny',D.col.walk]]){const P=triples(a),L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+hypot(P[i][0]-P[i-1][0],P[i][2]-P[i-1][2]));WALK[k]={P,L,len:L[L.length-1]}}
function walker(place,w,still){
 const {P,L,len}=WALK[place],d=clamp(w)*len;let i=1;while(i<L.length-1&&L[i]<d)i++
 const t=(d-L[i-1])/(L[i]-L[i-1]||1),a=P[i-1],b=P[i],x=mix(a[0],b[0],t),y=mix(a[1],b[1],t),z=mix(a[2],b[2],t)
 return {fig:1,x,y,z,phase:d*.55,still,wave:still,g:{layer:HOUSES,x,z,by:y,n:2}}
}
const along=(pth,w)=>{const {P,L,len}=pth,d=clamp(w)*len;let i=1;while(i<L.length-1&&L[i]<d)i++
 const t=(d-L[i-1])/(L[i]-L[i-1]||1),a=P[i-1],b=P[i];return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t),b[0]-a[0],b[2]-a[2]]}
const pathOf=P=>{const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+hypot(P[i][0]-P[i-1][0],P[i][2]-P[i-1][2]));return {P,L,len:L[L.length-1]}}
const POLY=pathOf(triples(D.eth.poly))
// a small box on a vehicle: it points along the direction of travel; off moves it along that direction
const part=(p,g,off,len,wid,y0,h,o)=>{const d=hypot(p[3],p[4])||1,ax=p[3]/d,az=p[4]/d,cx=p[0]+ax*off,cz=p[2]+az*off,ux=ax*len/2,uz=az*len/2,vx=-az*wid/2,vz=ax*wid/2
 return {poly:[[cx-ux-vx,cz-uz-vz],[cx+ux-vx,cz+uz-vz],[cx+ux+vx,cz+uz+vz],[cx-ux+vx,cz-uz+vz]],top:null,y0:p[1]+y0,y1:p[1]+y0+h,flat:false,tone:'',g,...o}}
const vg=p=>({layer:HOUSES,x:p[0],z:p[2],by:p[1],n:2})
const YEL=['#F2C230','#C99A12'],GLASS=['#F2C230','#2C2D29'],DARK=['#2C2D29','#2C2D29'],CREAM=['#F5F2E9','#CFCCC2']
// the funicular car: body, a band of windows, a roof that overhangs
const polybahn=p=>{const g=vg(p);return [part(p,g,0,15,5.4,0,2.6,{acc:true}),part(p,g,0,14.2,5.5,2.6,1.7,{col:DARK}),part(p,g,0,16,6.2,4.3,.7,{col:CREAM})]}
// a Zurich tram: three short sections that follow the track, blue below, a band of windows, a pale roof. d: how far its front is along the track
const TRAM=D.eth.tram.map(a=>pathOf(triples(a))),BLUE=['#3B78BD','#255489'],TSEC=10.5,TGAP=1.2,TLEN=3*TSEC+2*TGAP
const tramAt=(pth,d)=>{const out=[]
 for(let k=0;k<3;k++){const e=d-k*(TSEC+TGAP)-TSEC/2;if(e<=0||e>=pth.len)continue
  const p=along(pth,e/pth.len),g=vg(p);out.push(part(p,g,0,TSEC,4.6,.4,1.8,{col:BLUE}),part(p,g,0,TSEC-.5,4.7,2.2,1.4,{col:DARK}),part(p,g,0,TSEC,4.6,3.6,.6,{col:CREAM}))}
 return out}
// a taxi: yellow body, a shorter cabin with dark glass, a roof light
const taxi=p=>{const g=vg(p);return [part(p,g,0,14,6.2,.6,2.2,{col:YEL}),part(p,g,-.8,7.4,5.6,2.8,1.9,{col:GLASS}),part(p,g,-.8,1.8,2.6,4.7,.7,{col:CREAM})]}
// the Polybahn has two cars on one track: when one is up the other is down, and they pass each other half way. u: where the first car is, 0 down, 1 up
const polyCars=u=>{const out=[];for(const [w,side] of [[u,1],[1-u,-1]]){const p=along(POLY,w),d=hypot(p[3],p[4])||1,o=3.3*side*sm(w,.36,.47)*(1-sm(w,.53,.64))
  p[0]-=p[4]/d*o;p[2]+=p[3]/d*o;out.push(...polybahn(p))}return out}
// what stands still: reduced motion and the small tile
const staticExtras=place=>{const o=[walker(place,place==='zh'?1:.5,place==='zh')];if(place==='zh')o.push(...polyCars(1));return o}
const gp=(x,y,z,yw,pitch)=>{const zz=-x*sin(yw)+z*cos(yw);return [x*cos(yw)+z*sin(yw),y*cos(pitch)-zz*sin(pitch)]}
const YC=.3   // the city is always seen from the same side
// where the camera is at progress F. The campus is pinned to a screen point that moves from the place dot to the plate, then to the middle
function cityState(ct,Cx,Cy,R,F,dive,yv,dx,dy){
 const a=sm(F,0,dive?.24:.38),b=sm(F,dive?.1:.2,dive?.42:.62),d=dive?easeIO(clamp((F-.5)/.34)):0
 const k1=.9*R/ct.rad,k2=ct.k2*R,at=ct.at,yw=YC+(yv-REST)*.6*d
 const off=gp(at[0]-ct.c[0],at[1],at[2]-ct.c[1],YC,PITCHC),G0=[Cx+off[0]*k1,Cy+.14*R-off[1]*k1]
 let px=mix(dx,G0[0],a),py=mix(dy,G0[1],a),k=k1*a
 if(d>0){px=mix(G0[0],Cx,d);py=mix(G0[1],Cy+.1*R,d);k=k1*Math.pow(k2/k1,d)}
 const cam={tx:at[0],ty:at[1],tz:at[2],cx:px,cy:py,k,yaw:yw,pitch:PITCHC,span:1.4*R/max(k,1e-9)}
 return {a,b,d,px,py,cam,camC:{...cam,tx:ct.atC[0],ty:ct.atC[1],tz:ct.atC[2]}}
}
let cache={key:'',cv:null}
function paintCity(c,ct,st,Cx,Cy,R,F,mode,look,clook,th,W,lm,yv,popMul,dark,walk){
 const {a,d,cam}=st
 c.save();c.beginPath();c.arc(Cx,Cy,R,0,TAU);c.clip()
 const plate=(g,al)=>{const pc=project({...cam,ty:0},ct.c[0],0,ct.c[1]),rx=ct.rad*cam.k
  g.globalAlpha=.95*al;g.fillStyle=ct.sea&&clook==='solid'?th.water:th.bg;g.beginPath();g.ellipse(pc[0],pc[1],rx,rx*sin(PITCHC),0,0,TAU);g.fill()
  g.globalAlpha=.55*al*(1-d);g.strokeStyle=th.fg;g.lineWidth=1;g.setLineDash([2.5,3.5]);g.stroke();g.setLineDash([]);g.globalAlpha=1}
 const still=a>=1&&st.b>=1&&d<=0&&c.canvas===cvMain
 if(still){ // the finished city does not change while the pin rises, so it is drawn once and kept
  const key=[ct.rad,clook,dark,W,c.canvas.width].join('/')
  if(cache.key!==key){const cv=cache.cv||document.createElement('canvas');cv.width=c.canvas.width;cv.height=c.canvas.height;const g=cv.getContext('2d'),s=cv.width/W
   g.setTransform(s,0,0,s,0,0);g.clearRect(0,0,W,W);plate(g,1);render(g,ct,cam,clook,th,{W,soft:1});cache={key,cv}}
  c.drawImage(cache.cv,0,0,W,W)
 }else{
  plate(c,a)
  render(c,ct,cam,clook,th,{alpha:a*(1-sm(d,.4,.85)),F:st.b,W,soft:1})
  if(d>0&&ct.sea){c.globalAlpha=sm(d,.3,.8);c.fillStyle=th.bg;c.fillRect(Cx-R,Cy-R,2*R,2*R);c.globalAlpha=1}
  if(mode==='dive')render(c,ct.ctx,st.camC,look,th,{alpha:sm(d,.3,.7),F:clamp((F-.6)/.34),W,rmax:260,dot:1,frac:1,extra:walk&&F>=1?walk:null,figPx:clamp(R*.085,9,24)})
 }
 c.restore()
 const cF=mode==='pin'?clamp((F-.62)/.38):0
 if(cF>0){ // the main building lifts out of the city on a line
  const top=st.py-.42*R*easeOut(min(1,cF*2)),kk=.52*R*popMul/lm.norm*easeOut(clamp(cF*2.2)),hy=top-lm.ph*kk*.5,rr=.37*R
  const g=c.createRadialGradient(st.px,hy,0,st.px,hy,rr);g.addColorStop(0,th.bg);g.addColorStop(.55,th.bg);g.addColorStop(1,th.bg+'00')
  c.globalAlpha=.9*cF;c.fillStyle=g;c.fillRect(st.px-rr,hy-rr,rr*2,rr*2);c.globalAlpha=1
  c.strokeStyle=SIGNAL;c.lineWidth=1.2;c.beginPath();c.moveTo(st.px,st.py);c.lineTo(st.px,top);c.stroke()
  c.beginPath();c.arc(st.px,st.py,3,0,TAU);c.fillStyle=SIGNAL;c.fill()
  render(c,lm,{tx:0,ty:0,tz:0,cx:st.px-lm.cx*kk,cy:top-3+lm.y0*kk,k:kk,yaw:yv,pitch:PITCH,span:lm.rmax*1.2},look,th,{F:clamp((cF-.15)/.85),dot:clamp(kk*lm.norm/150,.62,1.6)})
 }
}
// the highlighted buildings of each campus, named on the picture (option labels)
// lx, ly: where the label stands, in radii from the middle; lx < 0 is its left edge, lx > 0 its right edge
const mid=(list,h,from,ok)=>{let x=0,z=0,n=0,y=0;for(const b of list)if(ok(b)){for(const p of pairs(b,from)){x+=p[0];z+=p[1];n++}y=max(y,b[h])}return {x:x/n,y,z:z/n}}
const NAMES={
 zh:[{...mid(D.eth.b,1,4,b=>b[2]),k:'M',title:'MECHANICAL ENGINEERING BUILDING',name:'ML, ETH Zurich',lx:-1.12,ly:-.5},
  {x:0,y:54,z:3,k:'H',title:'HAUPTGEB\u00c4UDE (HG)',name:'Main building, ETH Zurich',lx:1.12,ly:-.95}],
 ny:[{...mid(D.col.b,0,2,b=>b[1]),k:'M',title:'ENGINEERING BUILDING',name:'Mudd, Columbia',lx:-1.12,ly:-.9},
  {x:17.75,y:44.5,z:-101,k:'H',title:'LOW LIBRARY',lx:1.12,ly:-.3},
  {...mid([BUTLER],0,2,()=>true),k:'B',title:'BUTLER LIBRARY',lx:1.12,ly:.78}]}
function nameLabel(c,e,cam,C,R,th,al,hot){
 const p=project(cam,e.x,e.y,e.z),fs=clamp(R*.062,8,13),pad=fs*.7
 c.save();c.textAlign='left';c.textBaseline='alphabetic'
 const f1='600 '+fs+'px "IBM Plex Mono",Menlo,monospace',f2='500 '+fs*.92+'px "IBM Plex Mono",Menlo,monospace'
 c.font=f1;let w=c.measureText(e.title).width;if(e.name){c.font=f2;w=max(w,c.measureText(e.name).width)}w+=pad*2
 const hh=fs*(e.name?3.5:2.1),x=e.lx<0?C+R*e.lx:C+R*e.lx-w,y=max(2,C+R*e.ly)
 c.globalAlpha=al;c.strokeStyle=SIGNAL;c.lineWidth=1.3;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(clamp(p[0],x,x+w),clamp(p[1],y,y+hh));c.stroke()
 c.beginPath();c.arc(p[0],p[1],2.6,0,TAU);c.fillStyle=SIGNAL;c.fill()
 c.fillStyle=glowTo(th.bg,SIGNAL,hot);c.fillRect(x,y,w,hh);c.strokeRect(x,y,w,hh)
 c.fillStyle=th.fg;c.font=f1;c.fillText(e.title,x+pad,y+fs*1.4);if(e.name){c.font=f2;c.fillText(e.name,x+pad,y+fs*2.75)}c.restore()
}
/* ---------- life on the campus: one figure and a few vehicles that keep doing something, in no fixed order ---------- */
const dice=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
// the four places of each campus: H main building, M engineering building (New York also B, Butler Library), T tram stop (New York: the taxi kerb), P Polybahn station (New York: the subway stairs)
const ROUTES={};for(const [k,src] of [['zh',D.eth],['ny',D.col]]){
 const r={HM:pathOf(triples(src.walk))};for(const n in src.routes)r[n]=pathOf(triples(src.routes[n]))
 if(k==='ny'){ // Butler: from 116th Street down the walk between the two lawns
  const end=[[17.5,0,3],[17.5,0,44],[17.5,0,84]],west=n=>r[n].P.slice(0,r[n].P.findIndex(p=>p[0]>16)),north=n=>{const P=r[n].P;let i=P.length-1;while(i>0&&P[i][2]<2.5)i--;return P.slice(i+1).reverse()}
  r.TB=pathOf([...west('TH'),...end]);r.PB=pathOf([...west('PH'),...end]);r.HB=pathOf([...north('TH'),...end]);r.MB=pathOf([...north('TM'),...end])}
 for(const n of Object.keys(r))r[n[1]+n[0]]=pathOf(r[n].P.slice().reverse());ROUTES[k]=r}
// how far from the middle of the round view a point of the campus is drawn, 1 = on the circle
const offView=(ct,p)=>{const a=ct.atC,g=gp(p[0]-a[0],p[1]-a[1],p[2]-a[2],YC,PITCHC);return hypot(g[0]*ct.k2,.1-g[1]*ct.k2)}
const segDist=(px,pz,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,t=clamp(((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz||1));return hypot(px-ax-dx*t,pz-az-dz*t)}
function Life(place){
 const zh=place==='zh',R=ROUTES[place],rnd=dice(zh?41:23),pick=(a,b)=>a+(b-a)*rnd(),log=[]
 const man={ph:'away',t:.6,via:'T',at:'T',goal:'',route:null,d:0,legs:0,al:0,wave:0,x:0,y:0,z:0}
 const DOORS=zh?['H','M']:['H','M','B'],glow={H:0,M:0,B:0}
 const door=not=>{const o=DOORS.filter(k=>k!==not);return o[Math.floor(rnd()*o.length)]}
 const stepGlow=dt=>{for(const k of DOORS){const on=man.at===k&&man.ph==='stand'||man.goal===k&&man.ph==='walk'&&man.route.len-man.d<9;glow[k]=clamp(glow[k]+(on?dt/.4:-dt/.8))}}
 let T=0
 const trail=[],STEP=7,KEEP=5,FADE=1.5   // a dot every 7 m, at most 5, each gone after 1.5 s
 let lastDot=0
 const note=s=>log.push(T.toFixed(1)+' '+s)
 const here=()=>{const p=along(man.route,man.d/man.route.len);man.x=p[0];man.y=p[1];man.z=p[2];return p}
 const seen=()=>man.ph!=='away'
 const go=to=>{man.route=R[man.at+to];man.goal=to;man.d=0;man.ph='walk';note('walk '+man.at+'>'+to)}
 // he steps out at T or P and picks one of the buildings
 const appear=at=>{man.at=at;man.legs=2+Math.floor(rnd()*3);const to=door();man.route=R[at+to];man.goal=to;man.d=0;man.al=0;man.ph='in';man.t=.35;here();note('arrives at '+at+', '+man.legs+' visits')}
 const leave=by=>{man.ph='away';man.t=pick(2.5,4.5);man.out=by;man.via=zh?(by==='P'?'T':rnd()<.55?'P':'T'):(rnd()<(by==='T'?.65:.35)?'P':'T');note('gone by '+by+', back by '+man.via)}
 const wants=n=>man.goal===n&&(man.ph==='walk'||man.ph==='wait')
 const due=n=>man.ph==='away'&&man.t<=0&&man.via===n

 /* Zurich: one tram at a time, each stops at its ETH platform; two Polybahn cars */
 const VT=58,AT=42
 const TP=zh?TRAM.map((pth,i)=>{let a=-1,b=0;pth.P.forEach((p,j)=>{if(offView(CT.zh,p)<1.06){if(a<0)a=j;b=j}})
  const s=D.eth.stops[i];let k=0,m=1e9;pth.P.forEach((p,j)=>{const e=hypot(p[0]-s[0],p[2]-s[1]);if(e<m){m=e;k=j}})
  return {pth,dIn:max(1,pth.L[a]-4),dOut:min(pth.len-1,pth.L[b])+TLEN+4,dStop:pth.L[k]+TLEN/2}}):null
 const trams=[];let gap=1.2
 const tramBody=(tr,x,z)=>{let m=1e9;const P=TP[tr.pi].pth
  for(let k=0;k<3;k++){const e=tr.d-k*(TSEC+TGAP);if(e<=0||e-TSEC>=P.len)continue;const a=along(P,e/P.len),b=along(P,max(0,e-TSEC)/P.len);m=min(m,segDist(x,z,a[0],a[2],b[0],b[2]))}
  return m}
 function stepTram(dt){
  const mine=trams.find(t=>t.role),need=mine?null:due('T')?'drop':wants('T')?'pick':null
  gap-=dt
  // one tram at a time, except that the tram he needs may come down once an uphill tram has left Tannenstrasse
  if(!trams.length&&(gap<=0||need)||need&&trams.every(t=>t.pi===0&&t.d>TP[0].dStop-45)){
   const t={pi:need?1:rnd()<.5?0:1,d:0,v:VT,role:need,dw:0,served:false};t.d=TP[t.pi].dIn;trams.push(t);note('tram '+(t.pi?'down':'up')+(need?' '+need:''))}
  for(let i=trams.length-1;i>=0;i--){const tram=trams[i],P=TP[tram.pi],dist=P.dStop-tram.d
   if(need&&!tram.role&&tram.pi===1&&!tram.served&&!trams.some(t=>t.role))tram.role=need      // a tram that is on its way anyway takes him
   let vt=VT
   if(!tram.served){
    if(dist>.4)vt=min(VT,sqrt(2*AT*dist)+3)
    else{vt=0;tram.dw+=dt
     if(tram.role==='drop'&&tram.dw>.5&&man.ph==='away'){appear('T');tram.role='wait'}
     if(tram.role==='pick'&&man.ph==='wait'&&man.goal==='T'){man.ph='board';man.t=.35}
     if(tram.role==='pick'&&man.ph==='away')tram.role='wait'
     if(tram.dw>1.7&&!(tram.role==='pick'&&tram.dw<16)&&man.ph!=='in'){tram.served=true;tram.role=null}}
   }
   // it waits for anyone who is on the track just ahead
   if(seen()&&man.ph!=='board')for(let k=2;k<=16;k+=2){const q=along(P.pth,min(P.pth.len,tram.d+k)/P.pth.len);if(hypot(q[0]-man.x,q[2]-man.z)<3.2){vt=0;tram.v=min(tram.v,6);break}}
   tram.v=vt<tram.v?max(vt,tram.v-AT*2.4*dt):min(vt,tram.v+AT*dt)
   tram.d+=tram.v*dt;if(tram.d>P.dOut){trams.splice(i,1);gap=pick(1.4,3.6)}}
 }
 const pb={u:1,dir:-1,s:0,run:false,dw:2.2}
 function stepPoly(dt){
  if(pb.run){pb.s=min(1,pb.s+dt/5);const e=easeIO(pb.s);pb.u=pb.dir>0?e:1-e
   if(pb.s>=1){pb.run=false;pb.dw=3;if(due('P'))appear('P')}
   return}
  if(man.ph==='wait'&&man.goal==='P'){man.ph='board';man.t=.35;pb.dw=min(pb.dw,.9)}
  const hold=wants('P')&&man.route.len-man.d<110||man.ph==='in'&&man.at==='P'&&man.d<1      // the car at the top waits for him
  pb.dw-=dt;if(pb.dw<=0&&!hold&&man.ph!=='board'){pb.run=true;pb.s=0;pb.dir=-pb.dir}
 }

 /* New York: taxis on Broadway and Amsterdam Avenue; the one he takes stops at the gate on 116th Street */
 const LANES=[[-128,1],[-118,-1],[155,-1],[145,1]],VX=120,AX=75,SPAN=770,KERB=292
 const cabs=[],next=LANES.map((_,i)=>.3+i*.9)
 function stepCabs(dt){
  const need=due('T')?'drop':wants('T')&&man.route.len-man.d<150?'pick':null,mine=cabs.find(c=>c.role)
  if(need&&!mine&&!cabs.some(c=>c.lane===1&&c.s<50)){cabs.push({lane:1,s:0,v:VX,role:need,dw:0,served:false});note('taxi '+need)}
  LANES.forEach((_,i)=>{next[i]-=dt;if(next[i]<=0){next[i]=pick(2.5,8);if(i===1&&(mine||need))return;cabs.push({lane:i,s:0,v:VX,role:null,dw:0,served:true})}})
  for(let i=cabs.length-1;i>=0;i--){const c=cabs[i];let vt=VX
   if(!c.served){const dist=KERB-c.s
    if(dist>.4)vt=min(VX,sqrt(2*AX*dist)+3)
    else{vt=0;c.dw+=dt
     if(c.role==='drop'&&c.dw>.5&&man.ph==='away'){appear('T');c.role='wait'}
     if(c.role==='pick'&&man.ph==='wait'&&man.goal==='T'){man.ph='board';man.t=.35}
     if(c.role==='pick'&&man.ph==='away')c.role='wait'
     if(c.dw>1.5&&!(c.role==='pick'&&c.dw<16)&&man.ph!=='in'){c.served=true;c.role=null}}
   }
   c.v=vt<c.v?max(vt,c.v-AX*2.4*dt):min(vt,c.v+AX*dt);c.s+=c.v*dt;if(c.s>SPAN)cabs.splice(i,1)}
 }

 function stepMan(dt){
  if(man.wave>0)man.wave-=dt
  if(man.ph==='away'){man.t-=dt;if(man.t<=0&&man.via==='P'&&!zh)appear('P');return}       // out of the subway by himself; trams, taxis and the Polybahn bring him otherwise
  if(man.ph==='in'){man.t-=dt;man.al=clamp(1-man.t/.35);if(man.t<=0){man.ph='walk';note('walk '+man.at+'>'+man.goal)}return}
  if(man.ph==='board'){man.t-=dt;man.al=clamp(man.t/.35);if(man.t<=0)leave(man.goal);return}
  if(man.ph==='stand'){man.t-=dt;if(man.t<=0){if(man.legs>0)go(door(man.at));else go(rnd()<(man.out==='T'?.72:man.out==='P'?.28:.5)?'P':'T')}return}
  if(man.ph==='walk'){
   const r=man.route
   if(zh){const q=along(r,min(r.len,man.d+3.5)/r.len);if(trams.some(t=>{if(t.v<=1)return false;const a=tramBody(t,q[0],q[2]);return a<4&&a<tramBody(t,man.x,man.z)}))return}   // he lets a moving tram pass
   if(man.d<lastDot)lastDot=man.d
   if(man.d-lastDot>=STEP){lastDot=man.d;trail.push({x:man.x,y:man.y,z:man.z,t:T});if(trail.length>KEEP)trail.shift()}
   man.d=min(r.len,man.d+34*dt);here()
   if(!zh)man.al=man.at==='P'?clamp(man.d/7):man.goal==='P'?clamp((r.len-man.d)/7):1        // the subway stairs: he fades as he goes down
   if(man.d>=r.len){man.at=man.goal
    if(DOORS.includes(man.at)){man.legs--;man.ph='stand';man.t=pick(2.2,3.2);man.wave=1.1;note('at '+man.at)}
    else if(man.at==='P'&&!zh)leave('P')
    else{man.ph='wait';note('waits at '+man.at)}}
  }
 }
 return {place,log,man,glow,
  step(dt){T+=dt;while(trail.length&&(T-trail[0].t>FADE||man.ph==='away'))trail.shift();stepMan(dt);stepGlow(dt);if(zh){stepTram(dt);stepPoly(dt)}else stepCabs(dt)},
  items(){const out=[]
   // on the pavement along ML's street wall he is sorted as if nearer, or the big block would be painted over him
   const near=zh&&man.x<-92&&man.x>-99&&man.z<26&&man.z>-41?60:0
   if(seen())out.push({fig:1,x:man.x,y:man.y,z:man.z,phase:man.d*.55,still:man.ph!=='walk',wave:man.wave>0,al:man.al,trail:trail.map(d=>({x:d.x,y:d.y,z:d.z,a:clamp(1-(T-d.t)/FADE)})),g:{layer:HOUSES,x:man.x,z:man.z+near,by:man.y,n:2}})
   if(zh){out.push(...polyCars(pb.u));for(const t of trams)out.push(...tramAt(TP[t.pi].pth,t.d))}
   else for(const c of cabs){const [x,dir]=LANES[c.lane];out.push(...taxi([x,0,dir>0?-470+c.s:300-c.s,0,dir]))}
   return out}}
}
/* ---------- globe ---------- */
const PL={
 zh:{n:'ZURICH',campus:'ETH ZENTRUM, ZURICH',pos:'47.38° N 8.54° E',lat:47.38,lon:8.54},
 ny:{n:'NEW YORK',campus:'MORNINGSIDE HEIGHTS, NEW YORK',pos:'40.81° N 73.96° W',lat:40.81,lon:-73.96},
 sc:{n:'BAY AREA',lat:37.35,lon:-121.96}
}
const rad=PI/180
function proj(lat,lon,c,R,Cx,Cy){
 const phi=lat*rad,lam=lon*rad,p0=c.lat*rad,l0=c.lon*rad
 const cosc=sin(p0)*sin(phi)+cos(p0)*cos(phi)*cos(lam-l0)
 return [Cx+R*cos(phi)*sin(lam-l0),Cy-R*(cos(p0)*sin(phi)-sin(p0)*cos(phi)*cos(lam-l0)),cosc>=0]
}
const centre=p=>({lat:p.lat+5,lon:p.lon})
let coast=null
function trace(c,pts){let pen=false;for(const [x,y,v] of pts){if(!v){pen=false;continue}pen?c.lineTo(x,y):c.moveTo(x,y);pen=true}}
// Rr, cx, cy: the sphere as drawn (it grows during the city zoom); C, R: the fixed circle it is seen through
function drawGlobe(c,cen,Rr,cx,cy,fg,am,C,R,u){
 // site: u scales the line weights. Default: like the SVG globe in globe.js, whose view box is 400 wide; option unit sets it in pixels (globe-bg.js)
 if(am>.01){
  c.save();c.beginPath();c.arc(C,C,R,0,TAU);c.clip()
  c.strokeStyle=fg;c.lineJoin='round'
  c.globalAlpha=(coast?.2:.32)*am;c.lineWidth=.7*u;c.beginPath()
  for(let lon=-180;lon<180;lon+=20){const a=[];for(let lat=-90;lat<=90;lat+=3)a.push(proj(lat,lon,cen,Rr,cx,cy));trace(c,a)}
  for(let lat=-80;lat<=80;lat+=20){if(!lat)continue;const a=[];for(let lon=-180;lon<=180;lon+=3)a.push(proj(lat,lon,cen,Rr,cx,cy));trace(c,a)}
  c.stroke()
  c.globalAlpha=(coast?.32:.55)*am;c.lineWidth=.8*u;c.beginPath();{const a=[];for(let lon=-180;lon<=180;lon+=3)a.push(proj(0,lon,cen,Rr,cx,cy));trace(c,a)}c.stroke()
  if(coast){c.globalAlpha=.78*am;c.lineWidth=u;c.beginPath()
   for(const line of coast){let pen=false,px=0,py=0
    for(const [lon,lat] of line){const [x,y,v]=proj(lat,lon,cen,Rr,cx,cy);if(!v){pen=false;continue}
     if(pen&&abs(x-px)+abs(y-py)<.9)continue
     pen?c.lineTo(x,y):c.moveTo(x,y);pen=true;px=x;py=y}}
   c.stroke()}
  c.restore()
 }
 c.strokeStyle=fg;c.globalAlpha=.9;c.lineWidth=1.2*u;c.beginPath();c.arc(C,C,R,0,TAU);c.stroke();c.globalAlpha=1
}

// the orange hop from one place to the next: a great-circle arc lifted off the globe, drawn up to progress t
function hop(c,A,B,cen,R,C,t,al){
 const v=p=>{const la=p.lat*rad,lo=p.lon*rad;return [cos(la)*cos(lo),cos(la)*sin(lo),sin(la)]},a=v(A),b=v(B),om=acos(clamp(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-1,1))
 if(om<.01||al<=.01)return
 let pen=false,hx=0,hy=0,seen=false;c.beginPath()
 for(let i=0;i<=60;i++){const s=i/60*t,k1=sin((1-s)*om)/sin(om),k2=sin(s*om)/sin(om),x=k1*a[0]+k2*b[0],y=k1*a[1]+k2*b[1],z=k1*a[2]+k2*b[2]
  const [px,py,vis]=proj(asin(z)/rad,atan2(y,x)/rad,cen,R,C,C),lift=1+.2*sin(PI*s),X=C+(px-C)*lift,Y=C+(py-C)*lift
  if(!vis){pen=false;seen=false;continue}
  pen?c.lineTo(X,Y):c.moveTo(X,Y);pen=true;hx=X;hy=Y;seen=true}
 c.globalAlpha=al;c.strokeStyle=SIGNAL;c.lineWidth=1.6;c.setLineDash([5,4]);c.stroke();c.setLineDash([])
 if(seen){c.beginPath();c.arc(hx,hy,4,0,TAU);c.fillStyle=SIGNAL;c.fill()}
 c.globalAlpha=1
}
/* ---------- the module: one canvas that is the globe, the city and the campus ---------- */
let cvMain=null
function mount(cv,opt={}){
 if(!cv||!cv.getContext)throw new Error('CampusGlobe.mount needs a <canvas>')
 const ctx=cv.getContext('2d'),RF=opt.radius||.44,tilt=opt.tilt==null?5:opt.tilt,IN=opt.duration||4.8,OUT=1
 const places={};for(const [k,p] of Object.entries(opt.places||{}))places[k]={lat:p.lat,lon:p.lon}
 for(const k of ['zh','ny'])places[k]={lat:PL[k].lat,lon:PL[k].lon}
 const cen=p=>({lat:p.lat+tilt,lon:p.lon}),school=k=>k==='zh'||k==='ny'
 const rm=matchMedia('(prefers-reduced-motion: reduce)')
 let dark=!!opt.dark,S={place:places[opt.start]?opt.start:'zh',zoom:false},shown={...S},F=0,cur=cen(places[S.place]),turn=null,lastHop=null,hopFrom=null
 let yaw=REST,yawT=REST,raf=0,last=0,W=0,life=null,paused=false,onscreen=true,stage='',dead=false,drawGlobeAtRest=opt.globe!==false
 cvMain=cv
 const extrasNow=()=>rm.matches||!life||life.place!==shown.place?staticExtras(shown.place):life.items()
 const glowNow=()=>rm.matches?(shown.place==='zh'?{M:1}:{}):life&&life.place===shown.place?life.glow:{}   // reduced motion: he stands at ML
 // tells the page where the view is: 'globe' (at rest), 'turn', 'city' (zooming in or out), 'dive', 'campus'
 function emit(){
  const zoom=shown.zoom&&F>0,st=turn?'turn':!shown.zoom?(shown.place!==S.place||shown.zoom!==S.zoom?'turn':'globe'):F<.5?'city':F<1?'dive':'campus'
  if(st===stage)return;stage=st
  const p=PL[shown.place]||{},d={stage:st,place:shown.place,label:zoom&&F>.7?p.campus:p.n,position:p.pos}
  if(opt.onState)opt.onState(d);cv.dispatchEvent(new CustomEvent('campusglobe',{detail:d,bubbles:true}))
 }
 function draw(){
  if(!W||dead)return
  const c=ctx,C=W/2,R=W*RF,u=opt.unit||C/200,th=theme(dark),fg=th.fg,bg=th.bg
  c.clearRect(0,0,W,W)
  const p=places[shown.place],zoom=shown.zoom&&F>0,moving=!!turn||shown.zoom||shown.place!==S.place   // site: shown.zoom, not zoom, so the first and last frame of a zoom (F = 0) are not empty in overlay mode
  if(!drawGlobeAtRest&&!moving){emit();return}          // the page's own globe shows while nothing is happening
  const [dx,dy]=proj(p.lat,p.lon,cur,R,C,C)
  let st=null,s=1,gx=C,gy=C,a=0,am=1
  if(zoom){st=cityState(CT[shown.place],C,C,R,F,true,yaw,dx,dy);a=st.a;s=1+2.4*a;gx=st.px-(dx-C)*s;gy=st.py-(dy-C)*s;am=mix(1,.16,a)*(1-st.d)}
  drawGlobe(c,cur,R*s,gx,gy,fg,am,C,R,u)
  for(const [k,q] of Object.entries(places)){if(k===shown.place||a>.98)continue
   const [x,y,v]=proj(q.lat,q.lon,cur,R*s,gx,gy);if(!v||hypot(x-C,y-C)>R)continue
   c.globalAlpha=1-a;c.beginPath();c.arc(x,y,4.5*u,0,TAU);c.fillStyle=bg;c.fill();c.strokeStyle=fg;c.lineWidth=1.3*u;c.stroke();c.globalAlpha=1}
  if(turn)hop(c,turn.A,turn.B,cur,R,C,easeIO(turn.t),1)
  else if(lastHop&&F<.25&&!zoom)hop(c,lastHop.A,lastHop.B,cur,R,C,1,1)
  else if(lastHop&&zoom&&a<1)hop(c,lastHop.A,lastHop.B,cur,R,C,1,1-a)
  if(zoom){
   const glow=CT[shown.place].ctx.glow=glowNow()
   paintCity(c,CT[shown.place],st,C,C,R,F,'dive','solid','solid',th,W,null,yaw,1,dark,extrasNow())
   if(opt.labels&&F>.9)for(const e of NAMES[shown.place]||[])nameLabel(c,e,st.camC,C,R,th,clamp((F-.9)/.1),glow[e.k])
   if(st.b<1){c.globalAlpha=1-st.b;c.beginPath();c.arc(st.px,st.py,mix(5.5*u,3,a),0,TAU);c.fillStyle=SIGNAL;c.fill();c.globalAlpha=1}
   emit();return}
  c.beginPath();c.arc(dx,dy,5.5*u,0,TAU);c.fillStyle=SIGNAL;c.fill()
  c.setLineDash([2.5*u,3.5*u]);c.beginPath();c.arc(dx,dy,15*u,0,TAU);c.strokeStyle=SIGNAL;c.lineWidth=1.1*u;c.stroke();c.setLineDash([])
  emit()
 }
 function loop(now){
  raf=0;if(dead)return
  const dt=last?clamp((now-last)/1000,0,.05):.016;last=now;let busy=false
  if(shown.place!==S.place||shown.zoom!==S.zoom){
   if(F>0&&shown.zoom){F=max(0,F-dt/OUT);busy=true}                 // first back out of the campus and the city
   else{const from=places[shown.place],to=places[S.place],moved=shown.place!==S.place;shown={...S};F=0;lastHop=null;life=null
    if(moved){const t=cen(to),dl=abs(((t.lon-cur.lon+540)%360)-180);turn={from:{...cur},to:t,t:0,dur:dl<2?.38:min(1.7,.9+dl*.008),A:hopFrom||from,B:to}}
    hopFrom=null;busy=true}
  }else if(turn){
   turn.t=min(1,turn.t+dt/turn.dur);const k=easeIO(turn.t),dl=((turn.to.lon-turn.from.lon+540)%360)-180
   cur={lat:mix(turn.from.lat,turn.to.lat,k),lon:turn.from.lon+dl*k};if(turn.t>=1){lastHop={A:turn.A,B:turn.B};turn=null}busy=true
  }else if(shown.zoom&&F<1){F=min(1,F+dt/IN);life=null;busy=true}    // zoom into the city, pause, dive to the campus
  else if(shown.zoom&&!paused&&!document.hidden&&onscreen){if(!life||life.place!==shown.place)life=Life(shown.place);life.step(dt);busy=true}   // then life on the campus goes on
  const d=yawT-yaw;if(abs(d)>.002){yaw+=d*(1-exp(-dt*9));busy=true}else yaw=yawT
  draw()
  if(busy)raf=requestAnimationFrame(loop);else last=0
 }
 function kick(){
  if(dead)return
  if(rm.matches){shown={...S};F=S.zoom?1:0;cur=cen(places[S.place]);turn=null;lastHop=null;hopFrom=null;yaw=yawT;draw();return}   // reduced motion: jump to the end, nothing moves
  if(!raf)raf=requestAnimationFrame(loop)
 }
 function resize(){
  const w=cv.clientWidth;if(!w)return
  W=w;const dpr=min(devicePixelRatio||1,2);cv.width=round(W*dpr);cv.height=round(W*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);draw()
 }
 const ro=new ResizeObserver(resize);ro.observe(cv)
 const io='IntersectionObserver' in window?new IntersectionObserver(e=>{onscreen=e[e.length-1].isIntersecting;if(onscreen)kick()}):null;if(io)io.observe(cv)
 const vis=()=>{if(!document.hidden)kick()};document.addEventListener('visibilitychange',vis)
 const move=e=>{if(e.pointerType==='touch'||!shown.zoom)return;const r=cv.getBoundingClientRect();yawT=REST+clamp((e.clientX-r.left-r.width/2)/(r.width*.44),-1,1)*.4;kick()}
 const leave=()=>{yawT=REST;kick()}
 if(opt.parallax!==false){cv.addEventListener('pointermove',move);cv.addEventListener('pointerleave',leave)}
 resize();kick()
 const key=k=>{if(typeof k==='string'){if(!places[k])throw new Error('CampusGlobe: unknown place "'+k+'"');return k}places._at={lat:k.lat,lon:k.lon};return '_at'}
 return {
  // hop to the school, turn, zoom into its city, dive to the campus, then campus life. from: the place the orange hop starts at (a key or {lat,lon})
  show(k,o={}){if(!school(k))throw new Error('CampusGlobe.show takes "zh" or "ny"');hopFrom=o.from?(typeof o.from==='string'?places[o.from]:o.from):null;S={place:k,zoom:true};kick()},
  // back out to the globe, staying on the same place
  hide(){S={place:S.place,zoom:false};kick()},
  // turn the globe to any place without zooming (a key from opt.places, or {lat,lon})
  turnTo(k){S={place:key(k),zoom:false};kick()},
  // set the globe's orientation at once, without animation: use it to match the page's own globe before show()
  setView(k,c){const kk=key(k);if(S.zoom||shown.zoom)return;S={place:kk,zoom:false};shown={...S};F=0;turn=null;lastHop=null;cur=c?{lat:c.lat,lon:c.lon}:cen(places[kk]);draw()},
  skip(){if(shown.place===S.place&&shown.zoom&&S.zoom&&!turn){F=1;kick()}},
  pause(){paused=true},resume(){paused=false;kick()},
  setDark(b){dark=!!b;draw()},
  get stage(){return stage},get place(){return S.place},get zoomed(){return S.zoom},
  // for checks: jump to the campus and play its life forward by this many seconds
  fastForward(sec){if(!school(S.place))return [];S={place:S.place,zoom:true};shown={...S};F=1;turn=null;lastHop=null;cur=cen(places[S.place]);life=Life(S.place);for(let t=0;t<sec;t+=1/30)life.step(1/30);draw();return life.log.slice()},
  resize,
  destroy(){dead=true;cancelAnimationFrame(raf);ro.disconnect();if(io)io.disconnect();document.removeEventListener('visibilitychange',vis);cv.removeEventListener('pointermove',move);cv.removeEventListener('pointerleave',leave);if(cvMain===cv)cvMain=null}
 }
}
// coastlines: an array of lines, each an array of [lon, lat]. Without them the globe is a grid
window.CampusGlobe={mount,setCoast(lines){coast=lines&&lines.length?lines:null},places:{zh:{...PL.zh},ny:{...PL.ny}},version:'1.0'}
})()
