// Globe column, place context and the end-of-page map. One globe, one moving thing at a time.
(()=>{
'use strict'
const heroEl=document.getElementById('hero'),HERO=heroEl&&heroEl.getAttribute('hero')==='still'?'still':'story',GLOBE=heroEl&&heroEl.getAttribute('globe')==='end'?'end':'beside'
const rm=matchMedia('(prefers-reduced-motion: reduce)')
const PL={
 sc:{n:'BAY AREA',lat:37.35,lon:-121.96,g:'sc'},
 ny:{n:'NEW YORK',lat:40.81,lon:-73.96,g:'ny'},
 zh:{n:'ZURICH',lat:47.38,lon:8.54,g:'ch'},
 rk:{n:'ROTKREUZ',lat:47.14,lon:8.43,g:'ch'},
 zg:{n:'ZUG',lat:47.17,lon:8.52,g:'ch'},
 ch:{n:'SWITZERLAND',lat:47.0,lon:8.3,g:'ch'},
 all:{n:'BAY AREA · NEW YORK · SWITZERLAND',lat:38,lon:-57,g:'all'}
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
 fetch('assets/data/coastline-110m.json').then(r=>r.ok?r.json():null).then(d=>{if(Array.isArray(d)){coast=d;if(window.CampusGlobe)CampusGlobe.setCoast(d);draw()}}).catch(()=>{}) // without it the globe stays a grid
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
let spun=false,glide=0 // spinning by hand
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
 if(!campusOn())lab.innerHTML=`${a.n}<span>${fmt(a)}${label2?' · '+label2:''}</span>`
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
 if(t<1||hop)raf=requestAnimationFrame(tick);else playCampus()
}
function go(key,ctx){
 const p=PL[key]||PL.all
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
// spin by hand: the globe turns with the mouse as it moves across it, no click needed. It glides a little when the mouse
// leaves, and turns back to a place as soon as the next row, city or section asks for one.
const hit=document.createElement('div')
hit.id='globe-hit'
hit.style.cssText='position:absolute;inset:6%;border-radius:50%;pointer-events:none'
document.querySelector('#globe-dots .stack').append(hit)
let over=null
function seize(){cancelAnimationFrame(raf);raf=0;cancelAnimationFrame(glide);hop=null;ball=null}
function turn(dx,dy){
 const k=180/Math.PI/(hit.offsetWidth/2||200) // the point under the mouse roughly follows it
 cur={lat:Math.max(-80,Math.min(80,cur.lat+dy*k)),lon:((cur.lon-dx*k+540)%360+360)%360-180}
}
hit.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')over={x:e.clientX,y:e.clientY,t:e.timeStamp,vx:0,vy:0}})
hit.addEventListener('pointermove',e=>{
 if(!over)return
 const dx=e.clientX-over.x,dy=e.clientY-over.y,dt=Math.max(1,e.timeStamp-over.t)
 if(!dx&&!dy)return
 seize();turn(dx,dy);spun=true
 over={x:e.clientX,y:e.clientY,t:e.timeStamp,vx:.6*over.vx+.4*dx/dt,vy:.6*over.vy+.4*dy/dt}
 raf=requestAnimationFrame(()=>{raf=0;draw()})
})
hit.addEventListener('pointerleave',e=>{ // keep turning with the last speed and slow down
 if(!over)return
 let {vx,vy,t}=over,last=performance.now();over=null
 if(rm.matches||e.timeStamp-t>80||Math.hypot(vx,vy)<.05)return
 const cap=Math.min(1,2.5/Math.hypot(vx,vy));vx*=cap;vy*=cap
 const roll=now=>{
  const dt=Math.min(40,Math.max(0,now-last));last=now
  turn(vx*dt,vy*dt);draw()
  const f=Math.exp(-dt/420);vx*=f;vy*=f
  if(Math.hypot(vx,vy)>.01)glide=requestAnimationFrame(roll)
 }
 seize();glide=requestAnimationFrame(roll)
})
// context: hover beats scroll position
let hover=null,obs={key:'all',ctx:''}
const apply=()=>{
 if(campusOn()){if(!wantCampus()||campus.place!==school.dataset.place){if(campus.zoomed)campus.hide()}else if(!campus.zoomed)campus.show(campus.place);return} // the 'globe' event comes back here once it has backed out
 const c=wantCampus()?{key:school.dataset.place,ctx:school.dataset.label||''}:hover||obs
 go(c.key,c.ctx);playCampus()
}
// the campus: pressing a school opens its row; the globe jumps to the place as always, and once it rests there a canvas
// on top (campus-globe.js) takes over, zooms into the city and lands on the campus. When it has backed out, the globe is shown again.
let campus=null,school=null,away=false,campusLoad=null // school = the open row, away = the visitor has scrolled to another section
const setObs=o=>{obs=o;away=!o.edu}
const wantCampus=()=>!!school&&!away&&!(hover&&!hover.edu)&&getComputedStyle(G).display!=='none'
const campusOn=()=>!!campus&&(campus.zoomed||campus.stage!=='globe')
function playCampus(){
 if(!campus||campusOn()||!wantCampus()||raf||hop||spun||activeKey!==school.dataset.place)return
 campus.setView(activeKey,cur);campus.show(activeKey)
}
function loadCampus(){ // 500 KB in two files: after the page is idle, or as soon as a school row is touched. Not on phones, which have no globe column
 if(campusLoad||getComputedStyle(G).display==='none')return
 const js=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)})
 campusLoad=js('assets/js/campus-globe-data.js?v=20261229f').then(()=>js('assets/js/campus-globe.js?v=20261229v14')).then(()=>{
  const cv=document.getElementById('g-campus')
  if(coast)CampusGlobe.setCoast(coast)
  campus=CampusGlobe.mount(cv,{start:'ny',places:{sc:{lat:PL.sc.lat,lon:PL.sc.lon}},globe:false,radius:.44,tilt:-7,parallax:false,labels:true})
  cv.addEventListener('campusglobe',e=>{
   const d=e.detail,on=d.stage!=='globe'
   document.documentElement.classList.toggle('campus-on',on)
   if(on)lab.innerHTML=`${d.label}<span>${d.position}</span>`
   else{draw();queueMicrotask(apply)} // after the module's own frame has ended
  })
  frame();apply()
 }).catch(()=>{campusLoad=null}) // without it a school row still opens and the globe still turns
}
function setSchool(row){
 if(school)school.setAttribute('aria-expanded','false')
 school=row;away=false
 if(row){row.setAttribute('aria-expanded','true');loadCampus()}
 frame();apply()
}
document.querySelectorAll('.row[data-school]').forEach(r=>{
 r.addEventListener('click',()=>setSchool(school===r?null:r))
 for(const k of ['pointerenter','focus'])r.addEventListener(k,loadCampus)
})
// Courses and details: the campus grows out of its circle into the place it has behind Work Experience, and the page changes
// under it. transition.js and globe-bg.js pick it up there. Before the dive to the campus the link uses the normal page transition.
let flight=null
function land(){ // back to normal: the visitor returned with Back, or the page did not open
 if(!flight)return
 clearTimeout(flight.guard);flight.anims.forEach(a=>a.cancel());document.getElementById('g-campus').style.cssText='';flight=null;resting=null;frame()
}
function fly(e){
 if(flight){e.preventDefault();return}
 if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||rm.matches||!campus||!['dive','campus'].includes(campus.stage)||!wantCampus())return
 e.preventDefault()
 const cv=document.getElementById('g-campus'),href=e.currentTarget.href,place=campus.place,W=innerWidth,H=innerHeight
 const w=Math.min(W*.34,(H-60)*.48)/.44,x=Math.min(W,1240)*.5-w/2,y=60+(H-60)/2-w/2 // the circle in globe-bg.js, size()
 const a=cv.getBoundingClientRect(),o=cv.parentElement.getBoundingClientRect()
 campus.pause()
 Object.assign(cv.style,{width:w+'px',height:w+'px',left:x-o.left+'px',top:y-o.top+'px',transformOrigin:'0 0'}) // drawn at its final size, so it stays sharp
 const move=cv.animate([{transform:`translate(${a.left-x}px,${a.top-y}px) scale(${a.width/w})`},{transform:'none'}],{duration:760,easing:'cubic-bezier(.65,0,.2,1)',fill:'both'})
 const anims=[move,GC.animate([{opacity:1},{opacity:1,offset:.35},{opacity:.32}],{duration:760,fill:'both'})]
 for(const el of [document.querySelector('main'),document.querySelector('footer'),bar,G])anims.push(el.animate([{opacity:getComputedStyle(el).opacity},{opacity:0}],{duration:320,easing:'ease-out',fill:'both'}))
 flight={anims,guard:0}
 const pre=document.createElement('link');pre.rel='prefetch';pre.href=href.split('#')[0];document.head.append(pre)
 move.onfinish=()=>{
  campus.skip() // if the dive was still going on
  try{ // a picture of the campus covers the moment until the next page has drawn its own
   const p=document.createElement('canvas');p.width=p.height=Math.round(w);p.getContext('2d').drawImage(cv,0,0,p.width,p.height)
   sessionStorage.setItem('campus-nav',JSON.stringify({t:Date.now(),place,x,y,w,shot:p.toDataURL('image/webp',.85)}))
  }catch(err){}
  flight.guard=setTimeout(land,5000);location.href=href
 }
}
document.querySelectorAll('.edu-more a').forEach(a=>a.addEventListener('click',fly))
addEventListener('pageshow',e=>{if(e.persisted){land();try{sessionStorage.removeItem('campus-nav')}catch(err){}}})
addEventListener('keydown',e=>{if(e.key==='Escape'&&school&&!flight){const r=school;setSchool(null);r.focus()}})
// scroll context waits until scrolling pauses, so the globe turns once per stop, not once per row
let settleT=0
// a clicked city stays chosen until the visitor really scrolls away from it
let pinY=null,held=null
const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){const next={key:e.target.dataset.place,ctx:e.target.dataset.label||'',edu:'school' in e.target.dataset};if(pinY!==null){held=next;continue}setObs(next);clearTimeout(settleT);settleT=setTimeout(apply,rm.matches?0:260)}},{rootMargin:'-48% 0px -48% 0px'})
document.querySelectorAll('[data-place]').forEach(el=>io.observe(el))
document.querySelectorAll('.row[data-place]').forEach(el=>{
 const edu='school' in el.dataset
 el.addEventListener('pointerenter',()=>{hover={key:el.dataset.place,ctx:el.dataset.label||'',edu};apply()})
 el.addEventListener('pointerleave',()=>{hover=null;apply()})
 el.addEventListener('focus',()=>{hover={key:el.dataset.place,ctx:el.dataset.label||'',edu};apply()})
 el.addEventListener('blur',()=>{hover=null;apply()})
})
const hero=document.getElementById('hero')
let heroP=0
hero.addEventListener('heroprogress',e=>{heroP=e.detail.p;if(heroP>.8&&heroCovers())setObs({key:'all',ctx:'Featured Work'});frame()})
hero.addEventListener('motionpause',e=>{motionOff=e.detail.paused;frame()})
hero.addEventListener('placehover',e=>{hover=e.detail?{key:e.detail.key,ctx:e.detail.label}:null;apply()})
function heroCovers(){const r=hero.getBoundingClientRect();return r.bottom>innerHeight*.5}
// visibility of the globe column and the header
const G=document.getElementById('globe'),GC=document.getElementById('globe-campus'),GD=document.getElementById('globe-dots'),bar=document.getElementById('bar'),where=document.getElementById('where')
const sm=(x,a,b)=>{const f=Math.max(0,Math.min(1,(x-a)/(b-a)));return f*f*(3-2*f)}
let motionOff=false,resting=null,night=null // what the campus was last told
function frame(){
 const r=hero.getBoundingClientRect()
 bar.classList.toggle('on',r.bottom<(HERO==='still'?120:innerHeight-1)) // from the first bit of the light part to the end of the page
 let vis
 if(GLOBE==='end'){const w=where.getBoundingClientRect();vis=(w.top<innerHeight*.7&&w.bottom>innerHeight*.3)?1:0}
 else if(HERO==='still')vis=r.bottom<innerHeight*.45?1:0
 else vis=r.bottom>innerHeight*.5?sm(heroP,.84,.97):1
 G.style.opacity=vis;GD.style.opacity=vis;GC.style.opacity=vis;hit.style.pointerEvents=vis>.5&&!school?'auto':'none' // never in the way of the robot on the first screen
 if(campus){ // campus life rests while the globe is faded out or motion is paused
  const rest=motionOff||vis<.05,dark=heroCovers()
  if(rest!==resting){resting=rest;rest?campus.pause():campus.resume()}
  if(dark!==night){night=dark;campus.setDark(dark)}
 }
 if(heroCovers()&&heroP>.8&&!hover&&obs.ctx==='Featured Work')apply()
}
addEventListener('scroll',()=>{
 if(pinY!==null&&Math.abs(scrollY-pinY)>=120){pinY=null;if(held){setObs(held);held=null;clearTimeout(settleT);settleT=setTimeout(apply,rm.matches?0:260)}}
 frame()
},{passive:true})
// a row that only has keyboard focus stops steering the globe once the visitor scrolls
for(const k of ['wheel','touchmove'])addEventListener(k,()=>{if(hover&&document.activeElement.classList.contains('row')&&!document.querySelector('.row:hover')){hover=null;apply()}},{passive:true})
;addEventListener('resize',()=>{frame();draw();if(school)apply()})
// where I've worked: places and filtered rows
const ROWS=((window.PORTFOLIO&&window.PORTFOLIO.entries)||[]).map(r=>[r.group,r.title,r.org,r.page,r.date,r.href])
const PLC=[['ch','Switzerland','Zurich · Zug · Rotkreuz','2020–25'],['ny','New York','Columbia University','2025–26'],['sc','Bay Area','Dexmate','2026']]
let sel='all' // 'all' = no city open: only the three places are listed
const placesEl=document.getElementById('places')
function renderWhere(){
 const of=k=>ROWS.filter(r=>r[0]===k),count=n=>n+(n===1?' entry':' entries')
 placesEl.innerHTML=PLC.map(([k,name,sub,yrs],i)=>`<button class="place" data-k="${k}" aria-expanded="${sel===k}" aria-controls="city-${k}"><span class="mono">0${i+1}</span><span><b><span class="dotp"></span>${name}</b></span><span>${count(of(k).length)}</span></button><div class="city" id="city-${k}"${sel===k?'':' hidden'}>${sel===k?of(k).map(r=>`<a class="row wrow" href="${r[5]}" data-place="${r[0]}" data-label="${r[2]} · ${r[4]}"><span></span><span><span class="t">${r[1]}</span><span class="m sub">${r[2]} · ${r[3]} · ${r[4]}</span></span><span class="arr">→</span></a>`).join(''):''}</div>`).join('')
 where.dataset.place=sel;where.dataset.label=sel==='all'?'':count(of(sel).length)
 placesEl.querySelectorAll('.row').forEach(el=>{el.onpointerenter=el.onfocus=()=>{hover={key:el.dataset.place,ctx:el.dataset.label};apply()};el.onpointerleave=el.onblur=()=>{hover=null;apply()}})
 placesEl.querySelectorAll('.place').forEach(b=>b.onclick=()=>{
  const k=b.dataset.k,y=b.getBoundingClientRect().top
  hover=null;sel=sel===k?'all':k;renderWhere()
  // keep the clicked city under the pointer when a list above it closes, and keep keyboard focus on it
  const nb=placesEl.querySelector(`[data-k=${k}]`);nb.focus({preventScroll:true});scrollBy({top:nb.getBoundingClientRect().top-y,behavior:'instant'})
  pinY=scrollY;held=null;clearTimeout(settleT);setObs({key:sel,ctx:where.dataset.label});apply()
 })
}
if(!ROWS.length)document.documentElement.classList.add('no-data') // data.js missing: show the plain list instead
renderWhere()
draw();frame()
if('requestIdleCallback' in window)requestIdleCallback(loadCoast,{timeout:1500});else setTimeout(loadCoast,600)
const idleCampus=()=>'requestIdleCallback' in window?requestIdleCallback(loadCampus,{timeout:4000}):setTimeout(loadCampus,1500)
if(document.readyState==='complete')idleCampus();else addEventListener('load',idleCampus)
})()
