// Globe column, place context and the end-of-page map. One globe, one moving thing at a time.
(()=>{
'use strict'
const heroEl=document.getElementById('hero'),HERO=heroEl&&heroEl.getAttribute('hero')==='still'?'still':'story',GLOBE=heroEl&&heroEl.getAttribute('globe')==='end'?'end':'beside'
const rm=matchMedia('(prefers-reduced-motion: reduce)')
const PL={
 sc:{n:'SANTA CLARA',lat:37.35,lon:-121.96,g:'sc'},
 ny:{n:'NEW YORK',lat:40.81,lon:-73.96,g:'ny'},
 zh:{n:'ZURICH',lat:47.38,lon:8.54,g:'ch'},
 rk:{n:'ROTKREUZ',lat:47.14,lon:8.43,g:'ch'},
 zg:{n:'ZUG',lat:47.17,lon:8.52,g:'ch'},
 ch:{n:'SWITZERLAND',lat:47.0,lon:8.3,g:'ch'},
 all:{n:'SANTA CLARA · NEW YORK · SWITZERLAND',lat:38,lon:-57,g:'all'}
}
const MARK={sc:PL.sc,ny:PL.ny,ch:PL.zh}
const fmt=p=>p.g==='all'?'THREE PLACES, 2020–2026':Math.abs(p.lat).toFixed(2)+'° '+(p.lat<0?'S':'N')+' '+Math.abs(p.lon).toFixed(2)+'° '+(p.lon<0?'W':'E')
const rad=Math.PI/180
function proj(lat,lon,c,R=176,C=200){
 const phi=lat*rad,lam=lon*rad,p0=c.lat*rad,l0=c.lon*rad
 const cosc=Math.sin(p0)*Math.sin(phi)+Math.cos(p0)*Math.cos(phi)*Math.cos(lam-l0)
 return [C+R*Math.cos(phi)*Math.sin(lam-l0),C-R*(Math.cos(p0)*Math.sin(phi)-Math.sin(p0)*Math.cos(phi)*Math.cos(lam-l0)),cosc>=0]
}
function graticule(c){
 let d='',eq=''
 const run=(pts,isEq)=>{let seg=[];const flush=()=>{if(seg.length>1){const s='M'+seg.join('L');isEq?eq+=s:d+=s}seg=[]}
  for(const [x,y,v] of pts){if(v)seg.push(x.toFixed(1)+' '+y.toFixed(1));else flush()}flush()}
 for(let lon=-180;lon<180;lon+=20){const a=[];for(let lat=-90;lat<=90;lat+=3)a.push(proj(lat,lon,c));run(a,false)}
 for(let lat=-80;lat<=80;lat+=20){const a=[];for(let lon=-180;lon<=180;lon+=3)a.push(proj(lat,lon,c));run(a,lat===0)}
 return {d,eq}
}
// coastlines: Natural Earth (public domain) packed in datamaps' world topology, merged to outer edges.
let coast=null
function loadCoast(){
 if(coast)return
 fetch('assets/data/coastline-110m.json').then(r=>r.ok?r.json():null).then(d=>{if(Array.isArray(d)){coast=d;draw()}}).catch(()=>{}) // without it the globe stays a grid
}
function coastPath(c){
 if(!coast)return ''
 let d=''
 for(const line of coast){let seg=[],px=null,py=null
  const flush=()=>{if(seg.length>1)d+='M'+seg.join('L');seg=[]}
  for(const [lon,lat] of line){const [x,y,v]=proj(lat,lon,c);if(!v){flush();px=null;continue}
   if(px!==null&&Math.abs(x-px)+Math.abs(y-py)<.9)continue
   seg.push(x.toFixed(1)+' '+y.toFixed(1));px=x;py=y}
  flush()}
 return d
}
// state
let cur={lat:32,lon:-57},from=cur,to=cur,t0=0,dur=1100,raf=0
let activeKey='all',label2=''
const lines=document.getElementById('g-lines'),dots=document.getElementById('g-dots'),lab=document.getElementById('g-label'),inline=document.getElementById('inline-globe')
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2
function centre(p){return {lat:p.g==='all'?p.lat:p.lat-7,lon:p.lon}}
// the jump: an orange dot leaps off the globe from the last place to the next one and lands with a small bounce
let hop=null,ball=null,lastKey=null
let grab=null,spun=false,glide=0 // spinning by hand
const LAND=480
const vec=p=>{const a=p.lat*rad,o=p.lon*rad;return [Math.cos(a)*Math.cos(o),Math.cos(a)*Math.sin(o),Math.sin(a)]}
const angle=(p,q)=>{const a=vec(p),b=vec(q);return Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])))}
// point at fraction k of the great circle p -> q
function between(p,q,k){
 const w=angle(p,q);if(w<1e-4)return {lat:q.lat,lon:q.lon}
 const a=vec(p),b=vec(q),u=Math.sin((1-k)*w)/Math.sin(w),v=Math.sin(k*w)/Math.sin(w),r=a.map((x,i)=>u*x+v*b[i])
 return {lat:Math.atan2(r[2],Math.hypot(r[0],r[1]))/rad,lon:Math.atan2(r[1],r[0])/rad}
}
// orthographic projection of a point lifted h globe radii above the surface
function lifted(p,h,c){
 const [x,y,front]=proj(p.lat,p.lon,c),X=200+(x-200)*(1+h),Y=200+(y-200)*(1+h)
 return [X,Y,front||Math.hypot(X-200,Y-200)>176]
}
const hopAt=k=>({...between(hop.a,hop.b,k),h:hop.h0*(1-k)+hop.high*Math.sin(Math.PI*k)})
function hopMarks(c){
 const t=Math.min(1,(hop.now-hop.t0)/hop.dur),k=ease(t);let s=''
 // trail: short dots along the path already travelled, fading once the dot has landed
 const after=Math.max(0,hop.now-hop.t0-hop.dur)/LAND,n=Math.max(10,Math.round(hop.w/rad/2.2))
 for(let i=1;i<n;i++){const q=i/n;if(q>k)break
  const e=hopAt(q),[x,y,v]=lifted(e,e.h,c);if(!v)continue
  const o=Math.max(0,(.25+.65*q/Math.max(k,.01))*(1-after));s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.5" fill="#F45A19" opacity="${o.toFixed(2)}"/>`}
 ball=t<1?hopAt(k):{lat:hop.b.lat,lon:hop.b.lon,h:.07*Math.abs(Math.sin(Math.PI*2*Math.min(1,after)))*(1-Math.min(1,after))}
 const [x,y,v]=lifted(ball,ball.h,c)
 if(v)s+=`<circle class="ball" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(5.5+9*ball.h).toFixed(1)}" fill="#F45A19"/>`
 if(t>=1){const [bx,by,bv]=proj(hop.b.lat,hop.b.lon,c),q=Math.min(1,after)
  if(bv)s+=`<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${(5+10*q).toFixed(1)}" fill="none" stroke="#F45A19" stroke-width="1.1" stroke-dasharray="2.5 3.5"/><circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${(6+26*q).toFixed(1)}" fill="none" stroke="#F45A19" stroke-width="1.2" opacity="${(1-q).toFixed(2)}"/>`}
 return s
}
function draw(){
 const c=cur,g=graticule(c),cp=coastPath(c),a=PL[activeKey]||PL.all
 let mk=''
 for(const [k,p] of Object.entries(MARK)){
  const [x,y,v]=proj(p.lat,p.lon,c);if(!v)continue
  const on=a.g==='all'||a.g===k&&!hop
  if(!on)mk+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="none" stroke="#F5F2E9" stroke-width="1.3"/>`
 }
 lines.innerHTML=`<circle cx="200" cy="200" r="176" fill="none" stroke="#F5F2E9" stroke-width="1.2" opacity=".9"/><path d="${g.d}" fill="none" stroke="#F5F2E9" stroke-width=".7" opacity="${coast?.2:.32}"/><path d="${g.eq}" fill="none" stroke="#F5F2E9" stroke-width=".8" opacity="${coast?.32:.55}"/><path d="${cp}" fill="none" stroke="#F5F2E9" stroke-width="1" stroke-linejoin="round" opacity=".78"/>${mk}`
 let od=''
 const hot=a.g==='all'?Object.values(MARK):[a]
 if(hop)od=hopMarks(c)
 else for(const p of hot){const [x,y,v]=proj(p.lat,p.lon,c);if(!v)continue
  od+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${a.g==='all'?4.5:5.5}" fill="#F45A19"/>`
  if(a.g!=='all')od+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="none" stroke="#F45A19" stroke-width="1.1" stroke-dasharray="2.5 3.5"/>`}
 dots.innerHTML=od
 lab.innerHTML=`${a.n}<span>${fmt(a)}${label2?' · '+label2:''}</span>`
 if(inline&&getComputedStyle(inline).display!=='none'){
  inline.innerHTML=`<circle cx="200" cy="200" r="176" fill="none" stroke="#191A17" stroke-width="1.2"/><path d="${g.d}" fill="none" stroke="#191A17" stroke-width=".7" opacity="${coast?.14:.22}"/><path d="${g.eq}" fill="none" stroke="#191A17" stroke-width=".8" opacity="${coast?.25:.4}"/><path d="${cp}" fill="none" stroke="#191A17" stroke-width="1" stroke-linejoin="round" opacity=".7"/>${mk.replaceAll('#F5F2E9','#191A17')}${od}`
 }
}
function tick(now){
 raf=0
 const t=Math.min(1,(now-t0)/dur),k=ease(t)
 let dl=to.lon-from.lon;dl=((dl+540)%360)-180
 cur={lat:from.lat+(to.lat-from.lat)*k,lon:from.lon+dl*k}
 if(hop){hop.now=now;if(now-hop.t0>=hop.dur+LAND){hop=null;ball=null}}
 draw()
 if(t<1||hop)raf=requestAnimationFrame(tick)
}
function go(key,ctx){
 const p=PL[key]||PL.all
 if(grab)return // the visitor is holding the globe
 if(key===activeKey&&(ctx||'')===label2&&!spun)return
 if(key===activeKey&&!spun){label2=ctx||'';draw();return} // same place, new label: keep any jump going
 const start=ball?{...ball}:lastKey&&PL[lastKey]
 activeKey=key;label2=ctx||''
 const target=centre(p)
 spun=false;cancelAnimationFrame(glide)
 if(rm.matches){hop=null;ball=null;cur=target;if(p.g!=='all')lastKey=key;draw();return}
 from={...cur};to=target;t0=performance.now()
 // short hops (inside Switzerland) need less time than ocean crossings
 let dl=Math.abs((((to.lon-from.lon)+540)%360)-180)
 dur=dl<2?380:Math.min(1300,700+dl*5)
 hop=null
 if(p.g!=='all'){
  const w=start?angle(start,p):0
  if(w>2*rad){
   dur=Math.min(1500,850+w/rad*7)
   hop={a:{lat:start.lat,lon:start.lon},b:{lat:p.lat,lon:p.lon},w,h0:start.h||0,high:Math.min(.42,.12+w*.3),t0,now:t0,dur}
  }
  lastKey=key
 }
 if(!hop)ball=null
 if(!raf)raf=requestAnimationFrame(tick)
}
// spin by hand: drag the globe with the mouse (or a finger on wide touch screens). It keeps turning a little when let go,
// and turns back to a place as soon as the next row, city or section asks for one.
const hit=document.createElement('div')
hit.id='globe-hit'
hit.style.cssText='position:absolute;inset:6%;border-radius:50%;cursor:grab;touch-action:pan-y;pointer-events:none;user-select:none;-webkit-user-select:none'
document.querySelector('#globe-dots .stack').append(hit)
function turn(dx,dy){
 const k=180/Math.PI/(hit.offsetWidth/2||200) // the point under the pointer roughly follows it
 cur={lat:Math.max(-80,Math.min(80,cur.lat+dy*k)),lon:((cur.lon-dx*k+540)%360+360)%360-180}
}
hit.addEventListener('pointerdown',e=>{
 if(e.button||grab)return
 e.preventDefault();hit.setPointerCapture(e.pointerId);hit.style.cursor='grabbing'
 cancelAnimationFrame(raf);raf=0;cancelAnimationFrame(glide);hop=null;ball=null
 grab={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,vx:0,vy:0};draw()
})
hit.addEventListener('pointermove',e=>{
 if(!grab||e.pointerId!==grab.id)return
 const dx=e.clientX-grab.x,dy=e.clientY-grab.y,dt=Math.max(1,e.timeStamp-grab.t)
 if(!dx&&!dy)return
 turn(dx,dy);spun=true
 grab.vx=.6*grab.vx+.4*dx/dt;grab.vy=.6*grab.vy+.4*dy/dt;grab.x=e.clientX;grab.y=e.clientY;grab.t=e.timeStamp
 if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()})
})
function release(e){
 if(!grab||e.pointerId!==grab.id)return
 let {vx,vy,t}=grab,last=performance.now();grab=null;hit.style.cursor='grab'
 if(rm.matches||e.timeStamp-t>80||Math.hypot(vx,vy)<.05)return
 const cap=Math.min(1,2.5/Math.hypot(vx,vy));vx*=cap;vy*=cap
 const roll=now=>{
  const dt=Math.min(40,Math.max(0,now-last));last=now
  turn(vx*dt,vy*dt);draw()
  const f=Math.exp(-dt/420);vx*=f;vy*=f
  if(Math.hypot(vx,vy)>.01)glide=requestAnimationFrame(roll)
 }
 glide=requestAnimationFrame(roll)
}
hit.addEventListener('pointerup',release);hit.addEventListener('pointercancel',release);hit.addEventListener('lostpointercapture',release)
// context: hover beats scroll position
let hover=null,obs={key:'all',ctx:''}
const apply=()=>{const c=hover||obs;go(c.key,c.ctx)}
// scroll context waits until scrolling pauses, so the globe turns once per stop, not once per row
let settleT=0
// a clicked city stays chosen until the visitor really scrolls away from it
let pinY=null,held=null
const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){const next={key:e.target.dataset.place,ctx:e.target.dataset.label||''};if(pinY!==null){held=next;continue}obs=next;clearTimeout(settleT);settleT=setTimeout(apply,rm.matches?0:260)}},{rootMargin:'-48% 0px -48% 0px'})
document.querySelectorAll('[data-place]').forEach(el=>io.observe(el))
document.querySelectorAll('.row[data-place]').forEach(el=>{
 el.addEventListener('pointerenter',()=>{hover={key:el.dataset.place,ctx:el.dataset.label||''};apply()})
 el.addEventListener('pointerleave',()=>{hover=null;apply()})
 el.addEventListener('focus',()=>{hover={key:el.dataset.place,ctx:el.dataset.label||''};apply()})
 el.addEventListener('blur',()=>{hover=null;apply()})
})
const hero=document.getElementById('hero')
let heroP=0
hero.addEventListener('heroprogress',e=>{heroP=e.detail.p;if(heroP>.8&&heroCovers())obs={key:'all',ctx:'Featured Work'};frame()})
hero.addEventListener('placehover',e=>{hover=e.detail?{key:e.detail.key,ctx:e.detail.label}:null;apply()})
function heroCovers(){const r=hero.getBoundingClientRect();return r.bottom>innerHeight*.5}
// visibility of the globe column and the header
const G=document.getElementById('globe'),GD=document.getElementById('globe-dots'),bar=document.getElementById('bar'),where=document.getElementById('where')
const sm=(x,a,b)=>{const f=Math.max(0,Math.min(1,(x-a)/(b-a)));return f*f*(3-2*f)}
function frame(){
 const r=hero.getBoundingClientRect()
 bar.classList.toggle('on',r.bottom<120)
 let vis
 if(GLOBE==='end'){const w=where.getBoundingClientRect();vis=(w.top<innerHeight*.7&&w.bottom>innerHeight*.3)?1:0}
 else if(HERO==='still')vis=r.bottom<innerHeight*.45?1:0
 else vis=r.bottom>innerHeight*.5?sm(heroP,.84,.97):1
 G.style.opacity=vis;GD.style.opacity=vis;hit.style.pointerEvents=vis>.5?'auto':'none' // never in the way of the robot on the first screen
 if(heroCovers()&&heroP>.8&&!hover&&obs.ctx==='Featured Work')apply()
}
addEventListener('scroll',()=>{
 if(pinY!==null&&Math.abs(scrollY-pinY)>=120){pinY=null;if(held){obs=held;held=null;clearTimeout(settleT);settleT=setTimeout(apply,rm.matches?0:260)}}
 frame()
},{passive:true})
// a row that only has keyboard focus stops steering the globe once the visitor scrolls
for(const k of ['wheel','touchmove'])addEventListener(k,()=>{if(hover&&document.activeElement.classList.contains('row')&&!document.querySelector('.row:hover')){hover=null;apply()}},{passive:true})
;addEventListener('resize',()=>{frame();draw()})
// where I've worked: places and filtered rows
const ROWS=((window.PORTFOLIO&&window.PORTFOLIO.entries)||[]).map(r=>[r.group,r.title,r.org,r.page,r.date,r.href])
const PLC=[['ch','Switzerland','Zurich · Zug · Rotkreuz','2020–25'],['ny','New York','Columbia University','2025–26'],['sc','Santa Clara','Dexmate','2026']]
let sel='all' // 'all' = no city open: only the three places are listed
const placesEl=document.getElementById('places')
function renderWhere(){
 const of=k=>ROWS.filter(r=>r[0]===k),count=n=>n+(n===1?' entry':' entries')
 placesEl.innerHTML=PLC.map(([k,name,sub,yrs],i)=>`<button class="place" data-k="${k}" aria-expanded="${sel===k}" aria-controls="city-${k}"><span class="mono">0${i+1}</span><span><b><span class="dotp"></span>${name}</b><span class="mono">${sub} · ${yrs}</span></span><span>${count(of(k).length)}</span></button><div class="city" id="city-${k}"${sel===k?'':' hidden'}>${sel===k?of(k).map(r=>`<a class="row wrow" href="${r[5]}" data-place="${r[0]}" data-label="${r[2]} · ${r[4]}"><span></span><span><span class="t">${r[1]}</span><span class="m sub">${r[2]} · ${r[3]} · ${r[4]}</span></span><span class="arr">→</span></a>`).join(''):''}</div>`).join('')
 where.dataset.place=sel;where.dataset.label=sel==='all'?'':count(of(sel).length)
 placesEl.querySelectorAll('.row').forEach(el=>{el.onpointerenter=el.onfocus=()=>{hover={key:el.dataset.place,ctx:el.dataset.label};apply()};el.onpointerleave=el.onblur=()=>{hover=null;apply()}})
 placesEl.querySelectorAll('.place').forEach(b=>b.onclick=()=>{
  const k=b.dataset.k,y=b.getBoundingClientRect().top
  hover=null;sel=sel===k?'all':k;renderWhere()
  // keep the clicked city under the pointer when a list above it closes, and keep keyboard focus on it
  const nb=placesEl.querySelector(`[data-k=${k}]`);nb.focus({preventScroll:true});scrollBy({top:nb.getBoundingClientRect().top-y,behavior:'instant'})
  pinY=scrollY;held=null;clearTimeout(settleT);obs={key:sel,ctx:where.dataset.label};apply()
 })
}
if(!ROWS.length)document.documentElement.classList.add('no-data') // data.js missing: show the plain list instead
renderWhere()
draw();frame()
if('requestIdleCallback' in window)requestIdleCallback(loadCoast,{timeout:1500});else setTimeout(loadCoast,600)
})()
