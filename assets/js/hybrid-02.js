// Hybrid 02 — a full-width section for pages that scroll in the window.
(()=>{
'use strict'
const {sin,cos,PI,atan2,acos,hypot,min,max,abs,round,floor,sqrt}=Math,T=2*PI
const clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,p)=>a+(b-a)*p,sat=(x,a,b)=>clamp((x-a)/(b-a)),soft=(x,a,b)=>{let f=sat(x,a,b);return f*f*(3-2*f)}
const add=([x,y],u,v)=>[x+u,y+v],link=([x,y],l,a)=>add([x,y],l*cos(a),l*sin(a)),lerp=(a,b,v)=>[mix(a[0],b[0],v),mix(a[1],b[1],v)]
const rng=n=>()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
const ink='#191a17',light='#f5f2e9',orange='#f45a19'
const ops=['Contour','Fine line','Block ink','Drafting','Soft shade'],bots=ops
const studies=['Reflection','Strings','Transmission','Hybrid'],nums=['14','18','19','14 + 19']
const pathCache=new Map()
const NAME=(window.PORTFOLIO&&window.PORTFOLIO.name)||{full:'Maxime M',left:'Maxime',right:'M.'} // set in data.js
// Shared drawing conventions for the two sides of the composition.
function kit(c,n,dark){
 const thin=n===1,bold=n===2,draft=n===3,soft=n===4,open=thin||draft
 const I=dark?light:ink,B=dark?'#181916':'#f3f1e9',F=dark?(soft?'#5a5c56':'#3c3d38'):(soft?'#c6c8bf':'#d7d7ce'),H=dark?(soft?'#9a9991':'#62645e'):(soft?'#969990':'#bdbeb5'),A=orange
 const scale=c.getTransform(),units=1/(hypot(scale.a,scale.b)||1),w=max([6.3,4.8,7,4.3,5.4][n],min(10,units*.82))
 const pen=(s,l,f)=>{if(f)c.fillStyle=f;if(s){c.strokeStyle=s;c.lineWidth=l}}
 function path(str,f,s=I,l=w){
  let p=pathCache.get(str)
  if(!p){p=new Path2D(str);if(pathCache.size<510)pathCache.set(str,p)}
  pen(s,l,f);if(f)c.fill(p);if(s)c.stroke(p)
 }
 function L(str,s=I,l=w){path(str,null,s,l)}
 function R(x,y,b,h,r,f=B,s=I,l=w){
  c.beginPath();c.roundRect(x-b/2,y-h/2,b,h,min(r,b/2,h/2));pen(s,l,f);if(f)c.fill();if(s)c.stroke()
 }
 function D(x,y,r,f,s=null,l=w){
  c.beginPath();c.arc(x,y,r,0,T);pen(s,l,f);if(f)c.fill();if(s)c.stroke()
 }
 function twin(fn){for(let d of [-1,1]){c.save();c.scale(d,1);fn(d);c.restore()}}
 function axis(x,y,r){
  c.save();c.translate(x,y);c.strokeStyle=I;c.lineWidth=w*.62;c.setLineDash([8,10]);c.beginPath();c.arc(0,0,r*1.24,0,T);c.stroke()
  c.setLineDash([]);for(let j=0;j<4;j++){c.rotate(PI/2);c.beginPath();c.moveTo(r*.83,0);c.lineTo(r*1.55,0);c.stroke()}c.restore()
 }
 function hatch(x,y,len,num,d=13){
  c.save();c.translate(x,y);for(let k=0;k<num;k++){c.beginPath();c.moveTo(0,k*d);c.lineTo(len,k*d-len*.71);c.strokeStyle=I;c.lineWidth=w*.66;c.stroke()}c.restore()
 }
 function pivot(x,y,r,exo=false){
  const color=exo?A:I
  if(draft)axis(x,y,r)
  if(soft){D(x,y+5,r,H);D(x,y,r,exo?A:F,I);D(x,y,r*.62,B,I,w*.8);D(x,y,r*.29,I)}
  else if(open){
   D(x,y,r,B,exo?A:I,w*(exo?1.7:1))
   D(x,y,r*.57,B,I,w*.9);D(x,y,r*(draft?.24:.15),draft?A:I)
  }else{
   D(x,y,r,exo?A:bold?I:B,I,w)
   D(x,y,r*(bold?.67:.57),exo?I:bold?B:I)
   D(x,y,r*(bold?.29:.22),exo?B:bold?I:B)
  }
 }
 return {thin,bold,draft,soft,open,I,B,F,H,A,w,P:path,L,R,D,twin,axis,hatch,pivot}
}
function operator(c,n,part,g,j,dark=false){
 const {thin,bold,draft,soft,open,I,B,F,H,A,w,P,L,R,D,twin,axis,hatch,pivot}=kit(c,n,dark)
 const skin=open||bold?B:dark?'#514339':'#e6c4a8',shirt=dark?'#272925':'#fcfbf5',leg=bold?I:open?B:F,fold=bold?B:H
 if(!part){
  twin(()=>{
   P(soft?'M0 878 Q155 823 164 918 Q187 1021 167 1249 Q205 1435 169 1686 L61 1686 Q35 1500 51 1294 L18 1028 L0 1007Z':'M0 878 L159 869 L176 941 L166 1171 L183 1270 L171 1316 L187 1578 L173 1686 L58 1686 L45 1403 L50 1316 L43 1274 L58 1229 L17 1011 L0 990Z',leg)
   if(!open&&!bold)P('M8 934 L60 920 L87 1195 L67 1268 L82 1488 L61 1550 L51 1310 L66 1220 L22 1013 L8 997Z',H,null)
   L('M64 1354 L110 1297 M169 1263 L148 1302',fold,w*.86)
   if(!bold)L('M79 935 L148 922 M158 970 L148 1159',thin?I:H,w*.8)
   if(draft)hatch(63,1426,33,14)
   if(soft){
    P('M35 1032 L69 989 Q98 1122 83 1257 L120 1302 L77 1304 Q125 1549 95 1675 L63 1676 Q46 1410 59 1291Z',H,null)
    L('M142 1006 Q155 1129 135 1218 M146 1383 Q160 1512 141 1608',B,12)
   }
   R(114,1695,98,62,14,I)
   P('M55 1697 L143 1695 L202 1726 L209 1757 L52 1757Z',B)
   L('M56 1737 H203',I,w*.8)
  })
  R(0,911,295,82,16,leg,null);L('M0 903 V996',bold?B:I,w*.78)
  R(0,236,112,107,28,skin)
  R(0,125,180,217,78,skin)
  twin(()=>D(91,148,15,skin,I,w*.76))
  P(soft?'M-91 138 Q-123 27 -40 18 Q68 -14 92 78 Q101 101 82 149 L72 132 Q61 189 39 195 L-49 195 Q-69 174 -72 131Z':'M-90 137 L-99 85 L-78 37 L-38 17 L-9 21 L11 8 L56 20 L93 55 L94 120 L84 148 L74 124 L57 185 L-48 187 L-70 166 L-76 129Z',open?B:I)
  if(open){L('M-84 86 L-63 53 L-31 37 M55 57 L72 86 M-48 171 L-21 173');if(draft)hatch(-53,85,54,7)}
  P(soft?'M-207 315 Q-165 280 -72 267 Q0 296 72 267 Q167 279 207 315 Q229 371 192 548 Q156 695 183 854 Q159 905 0 897 Q-159 905 -183 854 Q-159 671 -192 548 Q-229 371 -207 315Z':'M-217 323 L-78 266 L73 266 L216 319 L204 529 L167 725 L182 853 L162 896 L-162 896 L-183 853 L-168 692 L-202 541Z',open?B:shirt)
  if(!open&&!bold)P('M-193 435 L-134 666 L-114 851 L-175 858 L-161 692 L-188 536Z',F,null)
  if(soft){
    P('M-203 375 Q-142 410 -118 515 L-71 688 L-135 730 L-97 878 L-170 862 L-161 679Z',F,null)
    P('M-117 319 Q-49 352 73 317 L98 480 Q21 553 -61 527Z',F,null)
    P('M-76 121 L-87 94 Q-41 32 31 41 L-22 63Z',dark?F:'#4e514a',null)
   }
   L('M-80 270 Q0 319 80 270',I,w*.86)
  twin(()=>{
   if(!bold)L('M151 736 L126 751 M143 536 L167 608',thin?I:H,w*.8)
   L('M123 324 L78 818',I,open?16:33);L('M123 324 L78 818',open?B:A,open?8:11)
   R(101,575,open?20:37,24,4,open?B:I,I,w*.65)
   if(draft)hatch(140,650,20,6)
  })
  R(0,797,352,59,14,open?B:I)
  R(0,798,146,31,6,A,open?I:null,w*.74)
  R(0,348,421,32,10,A,I,w*.74)
  R(0,407,143,198,soft?40:22,open?B:A)
  R(0,389,91,91,soft?26:15,I)
  R(0,388,51,9,4,B,null)
  if(!bold)for(let x of [-22,0,22])R(x,467,8,21,3,open?A:I,null)
  if(draft){L('M0 533 V771 M-33 656 H33',H,w*.75);axis(0,398,104)}
  return
 }
 if(part===3){
  R(41,0,92-g*16,66,30,skin)
  R(60,-31,51,23,11,skin,I,w*.8)
  for(let k=0;k<3;k++)R(76-g*12,-13+17*k,33-g*9,17,8,skin,I,w*.66)
  return
 }
 const up=part===1,b=up?300:270
 if(up){
  P('M0 -47 Q100 -61 182 -49 L295 -39 Q336 -39 336 1 Q335 40 294 40 L139 52 L25 47Z',skin)
  P(soft?'M-15 -63 Q56 -81 151 -54 L149 59 Q11 83 -22 53 Q-79 14 -50 -34Z':'M-14 -62 L143 -58 L154 56 L8 61 Q-54 58 -55 6 Q-57 -48 -14 -62Z',open?B:shirt)
  if(soft){
   P('M25 43 Q90 48 148 20 L145 54 Q83 64 22 55Z',F,null)
   P('M154 23 L279 18 L267 39 L157 47Z',dark?F:'#c38e6f',null)
  }
  if(!bold)L('M127 -48 L137 49',H,w*.85)
 }else{
  P('M0 -40 Q68 -50 128 -39 L269 -25 L276 28 L133 41 Q63 52 0 40Z',skin)
  if(soft)P('M41 31 L212 16 L249 25 L105 40Z',dark?F:'#cea384',null)
 }
 R(b*.64,0,open?18:25,up?112:96,8,open?B:I)
 R(b/2,-46,b+5,open?14:24,7,A,I,w*.62)
 if(draft){L(up?'M10 4 H270':'M0 2 H250',H,w*.72);hatch(82,21,20,3)}
 R(b-6,-25,25,53,6,A,null);R(4,-26,20,45,5,A,null)
 pivot(0,0,up?56:45,true)
 if(!up)pivot(268,0,31,true)
}
function robot(c,n,part,g,j,dark=false){
 const {thin,bold,draft,soft,open,I,B,F,H,A,w,P,L,R,D,twin,axis,hatch,pivot}=kit(c,n,dark)
 const shell=bold?I:soft?F:B,trim=bold?B:I,shade=bold?B:open?B:H
 function panel(x,y,b,h,r=20){R(x,y,b,h,r,shell,I);if(soft)R(x,y-h*.09,b-14,h*.74,r,B,null)}
 if(!part){
  // A compact folded lift in front three-quarter projection.
  P(soft?'M-82 1449 Q-35 1192 38 1040 Q109 936 220 1068 Q150 1306 83 1445Z':'M-82 1449 L42 1034 L219 1092 L83 1449Z',shell)
  P(soft?'M-102 727 Q-113 638 12 640 Q85 631 101 701 L244 1059 Q254 1154 91 1167 Q42 1162 28 1110Z':'M-101 735 L97 679 L244 1047 L31 1126Z',shell)
  if(!open&&!bold){
   P('M-80 752 L-44 747 L68 1013 L44 1040Z M36 1141 L59 1169 L-29 1387 L-52 1387Z',F,null)
  }
  if(soft){P('M80 759 L102 757 L198 979 L165 971Z M161 1169 L182 1160 L80 1399 L56 1372Z',B,null)}
  L('M11 801 L79 976 M90 1199 L40 1344',bold?B:open?I:H,w*.8)
  if(draft){hatch(37,895,24,7);hatch(71,1225,20,5)}
  pivot(136,1070,114);pivot(0,1435,84)
  R(0,1637,651,212,57,open?B:I)
  twin(()=>{R(224,1724,115,63,16,I);L('M192 1712 L258 1712',B,w*.74)})
  R(0,1533,469,54,19,open?B:I)
  R(0,1609,707,136,46,B)
  R(0,1592,219,52,20,I)
  twin(()=>{D(72,1592,9,B);R(259,1608,60,18,8,open?B:I,I,w*.7)})
  if(!bold)L('M-299 1651 H299',H,w*.82)
  R(0,1699,250,13,5,open?I:B,null)
  R(0,624,156,177,47,open?B:I);pivot(0,702,78)
  R(0,354,528,90,39,open?B:I)
  R(0,237,109,124,21,open?B:I)
  P(soft?'M-213 349 Q-213 252 -102 251 H102 Q213 252 213 349 Q197 548 93 622 L-93 622 Q-197 548 -213 349Z':'M-217 372 L-188 286 L-133 255 L133 255 L188 286 L217 372 L172 530 L95 622 L-95 622 L-172 530Z',shell)
  P('M-174 481 L0 533 L174 481 L162 530 L93 614 L-93 614 L-162 530Z',shade,open?I:null,w*.8)
  if(soft)P('M-192 353 Q-188 284 -102 273 H102 Q176 283 182 332 Q4 285 -97 402 L-116 457 L-162 445Z',B,null)
  R(0,382,150,46,22,trim,trim)
  D(32,382,10,shell)
  if(!bold)for(let x of [-22,0,22])R(x,569,6,24,2,I,null)
  R(0,109,338,172,soft?82:61,soft?F:B)
  R(0,110,287,106,47,open?B:I)
  twin(()=>{
   D(95,110,26,B,I,w*.8);D(95,110,13,I)
   if(soft)D(91,105,4,B)
  })
  R(0,111,51,10,4,open?I:B,null)
  if(draft){hatch(-132,419,32,5);L('M-198 108 H-125 M125 108 H198 M0 13 V66 M0 160 V216',I,w*.75)}
  return
 }
 if(part===3){
  R(45,0,80,78,19,open?B:I)
  R(75,0,38,97,10,open?B:I)
  D(53,0,11,open?I:B)
  for(let side of [-1,1]){
   c.save();c.scale(1,side);c.translate(0,40-31*g)
   L('M82 0 L111 10 H153 L163 0',I,open?10:17)
   if(!thin)L('M135 1 H157',I,8)
   c.restore()
  }
  return
 }
 const up=part===1,b=up?340:296
 R(b*.5,0,b,up?83:68,31,open?B:I)
 if(up){
  P(soft?'M61 -53 Q123 -77 268 -46 Q313 -36 306 0 Q312 50 246 50 Q107 72 62 55 Q20 0 61 -53Z':'M58 -57 L259 -44 Q310 -39 308 0 Q305 42 266 46 L64 59 Q19 1 58 -57Z',shell)
  L('M231 -42 V42',trim,w*.83)
  if(soft)P('M72 -45 Q164 -54 228 -40 L228 28 L74 40Z',B,null)
 }else{
  panel(143,0,213,91,soft?46:34)
  L('M205 -39 V39',trim,w*.83)
 }
 if(soft)L(up?'M90 39 L222 31':'M76 30 L178 30',H,12)
 if(draft){hatch(81,29,41,3);L('M43 0 H274',H,w*.7)}
 pivot(0,0,up?75:56)
 if(!up)pivot(b,0,35)
}
const poses=[[144,479,384,-248],[448,-53,191,452],[365,-254,315,-214],[160,446,416,97],[399,165,193,406],[277,-263,447,-83],[128,497,199,381]]
function angles(x,y){
 const d=clamp(hypot(x,y),166,562),theta=atan2(y,x)
 let a=theta+acos(clamp((d*d+17100)/(600*d),-1,1))
 a=min(a,1.5)
 return [a,atan2(y-300*sin(a),x-300*cos(a))]
}
function pose(t,pt,ref){
 let a=[],b=[]
 for(let n=0;n<2;n++){
  const sample=(delay,side)=>{
   const u=((t-delay)/2.25+7)%7,q=floor(u),f=soft(u-q,.07,.94)
   const v=k=>mix(poses[q][side*2+k],poses[(q+1)%7][side*2+k],f)
   let x=v(0)+sin(t+side)*8,y=v(1)+cos(t+side)*6,g=.06+.38*(1+cos(t*1.55+side*2))
   if(pt&&pt.side===side){x=mix(x,pt.x,pt.w);y=mix(y,pt.y,pt.w);g=mix(g,+pt.grip,pt.w)}
   let [z,r]=angles(x,y)
   return [n?z:PI-z,n?r:PI-r,g]
  }
  a.push(sample(0,n));b.push(sample(ref?.055:.19,ref?1-n:n))
 }
 return [a,b]
}
// The scan is sampled once in the local frames of the chassis, two arms and jaws.
// Local surface coordinates and sample brightness stay fixed as the joints move.
const cloudSets=new Map()
function sampleRobot(style){
 if(cloudSets.has(style))return cloudSets.get(style)
 const packets=Array.from({length:7},()=>[]),random=rng(29188)
 let batch=packets[0],step=0
 const density=[.96,.88,1.13,1.03,.96][style]
 function addDot(x,y,z,brightness,edge=false,side=0){
  const a=random(),q=random(),p=random()
  batch.push({x,y,z,lum:brightness*(.7+.36*q),edge,side,accent:a<.041||style===3&&edge&&a<.38,
   weight:.8+.35*p,pick:random(),phase:random(),order:step++})
 }
 // Random points on the six faces, rounded onto a box with filleted edges.
 function shell(x,y,z,rx,ry,rz,r,N,power=1){
  const a=rx*ry,b=ry*rz,d=rx*rz
  for(let i=0;i<round(N*density);i++){
   let u=(random()*2-1)*rx,v=(random()*2-1)*ry,w=(random()*2-1)*rz
   const axis=random()*(a+b+d),sign=random()<.5?1:-1
   if(axis<a)w=rz*sign
   else if(axis<a+b)u=rx*sign
   else v=ry*sign
   const X=clamp(u,r-rx,rx-r),Y=clamp(v,r-ry,ry-r),Z=clamp(w,r-rz,rz-r)
   const dist=hypot(u-X,v-Y,w-Z),m=r/dist
   const edge=dist>r*1.06
   let yy=y+Y+(v-Y)*m
   if(style===3)yy=round(yy/16)*16
   addDot(x+X+(u-X)*m,yy,z+Z+(w-Z)*m,power*(1-.2*(v-Y)/dist+.09*(w-Z)/dist),edge)
  }
 }
 function ring(x,y,z,r,depth,N,bright=1){
  for(let i=0;i<N*density;i++){
   const a=T*(i+random()*.5)/N/density
   addDot(x+r*cos(a),y+r*sin(a),z+depth*(random()-.5),bright,true)
  }
 }
 function hub(x,y,z,r,h,N){
  for(let i=0;i<N*density;i++){
   const a=random()*T,f=random()<.46,q=f?sqrt(random()):1
   addDot(x+r*cos(a)*q,y+r*sin(a)*q,z+(f?(random()<.63?1:-1):(random()*2-1))*h,1.06,!f)
  }
  ring(x,y,z+h+1,r*.77,3,round(r*.37),1.24)
 }
 function pipe(ax,ay,az,bx,by,bz,r0,r1,N,side=0){
  const dx=bx-ax,dy=by-ay,dz=bz-az,len=hypot(dx,dy,dz),flat=hypot(dx,dy)||1
  const nx=-dy/flat,ny=dx/flat,px=-dz*ny/len,py=dz*nx/len,pz=flat/len
  for(let i=0;i<N*density;i++){
   let f=random()
   if(style===3&&N>60)f=clamp(round(f*len/17)*17/len)
   const r=mix(r0,r1,f),t=random()*T,u=r*cos(t),v=r*sin(t)
   addDot(ax+dx*f+nx*u+px*v,ay+dy*f+ny*u+py*v,az+dz*f+pz*v,1-.14*(ny*u+py*v)/r,f<.055||f>.945,side)
  }
 }
 // Wheels, bumper, top deck and the two links of the foldable torso.
 shell(0,1673,0,319,71,257,49,253,.90)
 shell(0,1603,0,353,68,283,55,404,1.09)
 shell(0,1527,-18,226,28,191,22,93,.81)
 for(let d of [-1,1])shell(226*d,1720,9,56,38,145,29,46,.71)
 shell(0,1596,283,105,20,13,10,23,.73)
 hub(0,1440,-38,82,96,61)
 pipe(0,1440,-38,125,1070,93,80,101,197)
 hub(125,1070,93,112,108,113)
 pipe(125,1070,93,0,694,-29,101,92,192)
 hub(0,699,-29,82,94,65)
 shell(0,602,-26,86,81,75,53,58,.69)
 // Taper the chest below the shoulder bar. Keep the visor dark around the lenses.
 let start=batch.length
 shell(0,432,0,206,175,123,83,416)
 for(let k=start;k<batch.length;k++)batch[k].x*=1-.39*soft(batch[k].y,393,608)
 shell(0,362,-8,245,51,92,48,74,.89)
 shell(0,380,124,82,20,11,9,20,1.18)
 shell(0,239,-16,51,63,49,32,39,.79)
 start=batch.length
 shell(0,110,14,174,88,110,62,250)
 for(let k=start;k<batch.length;k++){
  let p=batch[k]
  if(p.z>100&&abs(p.y-110)<50&&abs(p.x)<137)p.lum*=.10
 }
 for(let s of [-1,1]){
  ring(s*94,110,127,24,4,14,1.41)
  ring(s*94,110,130,8,2,5,1.16)
 }
 for(let k=0;k<2;k++){
  batch=packets[1+3*k]
  hub(0,0,0,74,70,94)
  pipe(40,0,0,295,0,0,55,42,153)
  
  batch=packets[2+3*k]
  hub(0,0,0,55,54,71)
  pipe(32,0,0,277,0,0,45,34,119)
  batch=packets[3+3*k]
  hub(0,0,0,33,34,26)
  shell(49,0,0,44,42,33,16,46)
  for(let j of [-1,1]){
   pipe(78,0,0,106,j*49,0,10,9,10,j)
   pipe(106,j*49,0,158,j*46,0,10,8,13,j)
   pipe(158,j*46,0,163,j*35,0,8,8,4,j)
  }
 }
 cloudSets.set(style,packets)
 return packets
}
// Forward kinematics in 3D. Positive depth points toward the viewer.
function scanPose(arr,fx,X,Y,scale){
 const {yaw,pitch}=fx,cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch)
 function project(x,y,z){
  const a=x*cy+z*sy,b=z*cy-x*sy,d=b*cp-(y-880)*sp
  const k=scale*6600/(6600-d)
  return [X+a*k,Y+scale*880+((y-880)*cp+b*sp)*k,d]
 }
 const transforms=[{x:0,y:0,z:0,ca:1,sa:0,ct:1,st:0,j:1,g:0}],anchors=[]
 for(let j=0;j<2;j++){
  const start=1+3*j,D=arr[start],q=[]
  let x=D[1],y=D[2],z=0
  for(let n=0;n<3;n++){
   const [part,,,a,sign,g]=arr[start+n],ca=cos(a),sa=sin(a)
   const tilt=[.08,.22,.15][n],ct=cos(tilt),st=sin(tilt)
   q.push(project(x,y,z))
   transforms.push({x,y,z,ca,sa,ct,st,j:sign,g})
   const length=[340,296,0][n]
   x+=length*ca*ct;y+=length*sa*ct;z+=length*st
  }
  anchors.push(...(j?q:q.reverse()))
 }
 return {project,transforms,anchors:anchors.map(p=>p.slice(0,2))}
}
// One stable destination per visible robot point. The same lettering is used
// to sample the heading and draw it at the end of the transition.
function workTitle(c,x,y,size,col){
 fill(c,'Featured Work',x,y,size,col,'left',false,600,-.032)
}
function workMap(st,l,style,fraction){
 const {w,h,pad}=l,hs=st.hs??clamp(h*.055,18,45),top=st.top??round(h*.246),rh=st.rh??min(107,floor((h-top-14)/5))
 const right=st.right??(w-pad),baseline=top-.77*hs,key=[style,w,h,top,rh,hs,fraction,right].join('/')
 if(st.map?.key===key)return st.map
 const dots=sampleRobot(style).flat().filter(d=>d.pick<=fraction)
 const headingCount=round(dots.length*.4),lineCount=dots.length-headingCount
 const canvas=document.createElement('canvas'),density=2
 canvas.width=Math.ceil(hs*9*density);canvas.height=Math.ceil(hs*1.48*density)
 const g=canvas.getContext('2d',{willReadFrequently:true})
 g.scale(density,density);workTitle(g,0,hs,hs,'#fff')
 const pixels=g.getImageData(0,0,canvas.width,canvas.height).data
 const glyph=[]
 for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
  if(pixels[4*(y*canvas.width+x)+3]>96)glyph.push([pad+(x+.5)/density,baseline+(y+.5)/density-hs])
 }
 const rand=rng(10322),goals=[]
 // Stratified samples keep the small letters legible, even on narrow displays.
 for(let i=0;i<headingCount;i++){
  const pixel=glyph[floor((i+rand())*glyph.length/headingCount)]||[pad,baseline]
  goals.push([pixel[0],pixel[1],true])
 }
 for(let j=0;j<6;j++){
  const n=floor((lineCount+5-j)/6)
  for(let i=0;i<n;i++)goals.push([mix(pad,right,(i+.1+.8*rand())/n),top+rh*j,false])
 }
 for(let i=goals.length-1;i>0;--i){
  const j=floor(rand()*(i+1)),tmp=goals[i];goals[i]=goals[j];goals[j]=tmp
 }
 const dst=[]
 for(let i=0;i<dots.length;i++){
  const [x,y,title]=goals[i]
  dst[dots[i].order]={x,y,delay:(title?.158:.265)*rand(),arc:(rand()>.5?1:-1)*h*(.076+.052*rand()),radius:title?clamp(.61*sqrt(glyph.length/(4*headingCount)),.65,1.65):clamp(h/850,.54,1.18)}
 }
 return st.map={key,dst,hs,baseline,pad,top,rh,width:w,right}
}
function morphEase(x,a,b){
 const f=clamp((x-a)/(b-a))
 return f<.5?4*f*f*f:1-4*(1-f)**3
}
function settle(c,map,p){
 const q=soft(p,.812,.985)
 if(q<=0)return
 c.save();c.globalAlpha=q;workTitle(c,map.pad,map.baseline,map.hs,light)
 c.globalAlpha=q*.29
 for(let i=0;i<6;i++)rule(c,map.pad,map.top+i*map.rh,map.right,map.top+i*map.rh,light,1)
 c.restore()
}

function scan(c,style,model,sc,fx){
 const packets=sampleRobot(style),{project,transforms}=model
 const {mini,t,fade,hy,p=0,map}=fx
 const size=clamp(sc*9.6,mini?.94:1.25,3.4)*[.98,.91,1.1,.97,1.02][style]
 const fraction=clamp((sc/.208)**1.38,mini?.34:.39,1)
 const base=c.globalAlpha,remain=1-soft(p,.826,.995)
 const levels=Array.from({length:24},()=>[])
 const white=style===4?'#e6eff4':'#f5f2eb'
 for(let index=0;index<7;index++){
  const M=transforms[index]
  for(let dot of packets[index]){
   if(dot.pick>fraction)continue
   const u=dot.x*M.ct-dot.z*M.st,v=(dot.y-dot.side*31*M.g*clamp((dot.x-78)/28))*M.j
   const x=M.x+M.ca*u-M.sa*v,y=M.y+M.sa*u+M.ca*v,z=M.z+dot.x*M.st+dot.z*M.ct
   const [a,b,d]=project(x,y,z)
   const depth=clamp(.51+d/530)
   const travel=(1-soft(fade,dot.phase*.41,.61+dot.phase*.39))*sc*1830
   const phase=dot.order*2.39996323
   let strength=dot.lum*(.40+.66*depth)
   if(style===0)strength*=dot.edge?1.45:.85
   if(style===4)strength*=.68+.56*depth
   if(hy)strength*=dot.edge?1.22:1
   const rad=size*.455*dot.weight*(.90+.23*depth)*(dot.edge?1.09:1)
   let xx=a+travel*cos(phase),yy=b+travel*sin(phase),rr=rad,accent=dot.accent
   if(map){
    const goal=map.dst[dot.order],q=morphEase(p-goal.delay,.095,.63)
    xx=mix(xx,goal.x,q)
    yy=mix(yy,goal.y,q)+sin(PI*q)*goal.arc
    rr=mix(rad,goal.radius,q)
    strength=mix(strength,.82,q)
    if(q>.67)accent=false
   }
   const bucket=clamp(round(strength*10),0,11)+(accent?12:0)
   levels[bucket].push(xx,yy,rr)
  }
 }
 for(let l=0;l<24;l++){
  const pts=levels[l]
  if(!pts.length||l%12===0)continue
  c.globalAlpha=base*remain*min(1,(l%12)*.098+.04)*(1-.61*(1-fade))
  c.fillStyle=l<12?white:'#ff702f'
  for(let i=0;i<pts.length;i+=3){
   const x=pts[i],y=pts[i+1],r=pts[i+2]
   c.fillRect(x-r,y-r,r*2,r*2)
  }
 }
 c.globalAlpha=base
}
function parts(human,n,A){
 const a=[],anchors=[]
 a.push([0,0,0,0,1,0])
 for(let i=0;i<2;i++){
  const j=i?1:-1,[u,v,g]=A[i],U=[j*(human?211:252),human?346:352],E=link(U,human?300:340,u),F=link(E,human?270:296,v)
  a.push([1,...U,u,j,0],[2,...E,v,j,0],[3,...F,v,j,g])
  anchors.push(...(j<0?[F,E,U]:[U,E,F]))
 }
 return {a,anchors}
}
function renderRig(c,isOp,n,arr,X,Y,sc,fx=null,dark=false){
 c.save();c.translate(X,Y);c.scale(sc,sc);c.lineJoin='round';c.lineCap='round'
 for(let [part,x,y,ang,j,g] of arr){
  c.save();c.translate(x,y);c.rotate(ang);c.scale(1,j)
  const fn=isOp?operator:robot
  fn(c,n,part,g,j,dark)
  c.restore()
 }
 c.restore()
}
function fill(c,s,x,y,z,col,align='left',mono=false,weight=600,ls=-.035){
 c.save();c.fillStyle=col;c.textAlign=align
 c.font=weight+' '+z+'px '+(mono?'"IBM Plex Mono", Menlo, monospace':'"Inter Tight", "Helvetica Neue", Arial, sans-serif')
 c.letterSpacing=(ls*z)+'px';c.fillText(s,x,y);c.restore()
}
function mark(c,x,y,r,col){c.beginPath();c.arc(x,y,r,0,T);c.fillStyle=col;c.fill()}
function rule(c,x,y,u,v,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function geom(i,w,h){
 const tall=w/h<.91,split=i===0||i===3,thread=i===1,pad=min(.052*w,.087*h)
 const s=min(w*(tall?.000233:.000206),h*(tall?.000277:.000297))
 const z=thread?min(w*(tall?.00019:.000118),h*.000144):s
 const r=thread?min(w*(tall?.000317:.000205),h*(tall?.000194:.000238)):s
 const bot=thread?h*(tall?.875:.913):tall?min(.82*h,.561*h+880*r):h*.88
 const X=thread?(tall?w*.50:w*.711):w*(tall?.252:i===2?.246:min(.302,.5-r/w*1075)),Y=thread?h*(tall?.30:.093):bot-z*1760
 const U=thread?X:w-X,V=bot-r*1760-(i>=2?24*r:0)
 return {w,h,tall,split,thread,pad,z,r,X,Y,U,V,bot}
}
function links(c,L,A,B,i,t,mini){
 const {w,h,r,tall}=L,k=clamp(r*3600,.28,1.45),rand=rng(147)
 for(let e=0;e<6;e++){
  const a=A[e],b=B[i===3?5-e:e],hand=e===0||e===5
  if(i===1){
   let q=(e<3?-1:1)*(abs(e-2.5)*.092+.065*sin(t*2+e))*r*1000
   c.beginPath();c.moveTo(...a);c.bezierCurveTo(a[0]+q,a[1]+h*.12,b[0]+q,b[1]-h*.2,...b)
   c.strokeStyle=hand?orange:'#6d756c85';c.lineWidth=k*(hand?1.38:.88);c.stroke()
   let f=(t*.6+e*.18)%1,g=1-f
   mark(c,mix(a[0],b[0],f*f*(3-2*f))+3*f*g*q,mix(a[1],b[1],f*f*(3-2*f))+3*f*g*h*(.12*g-.2*f),k*(hand?2.5:1.7),hand?orange:ink)
  }else if(i>=2){
   const top=max(h*(tall?.336:.318),min(a[1],b[1])-h*(tall?.034:.074)*(1+.3*cos(e))),count=mini?15:tall?20:32
   const bow=(f)=>[(1-f)*a[0]+f*b[0],(1-f)**2*a[1]+2*f*(1-f)*top+f*f*b[1]]
   const color=i===3?'#888785':'#b4cbce'
   c.save()
   c.globalAlpha*=hand?.09:.036;c.lineWidth=k*.77;c.strokeStyle=hand?orange:color
   c.beginPath();c.moveTo(...a);c.quadraticCurveTo((a[0]+b[0])*.5,top,...b);c.stroke();c.restore()
   for(let n=0;n<count;n++){
    const u=(rand()+t*(.13+.09*rand()))%1,[x,y]=bow(u),f=sin(PI*u),d=k*(hand?2.24:1.73)*(.35+rand())
    c.save();c.globalAlpha*=f*(hand?.99:.54)
    c.fillStyle=hand?orange:color;c.fillRect(x,y+k*(rand()-.5)*f*rand()*20,d,d);c.restore()
   }
  }
 }
}
function frame(c,w,h,st,mini=false){
 const {i,t,n,m,pt,e}=st,p=st.p||0,l=geom(i,w,h),{split,thread,tall,pad,z,r,X,Y,U,V,bot}=l
 const bg=i===2?'#101213':i===1?'#f7f5ee':'#efede6',night='#181916',fg=i===2?light:ink
 const k=clamp(min(w/1220,h/740),.42,1.6),small=max(mini?6:10,min(15*k,w*.0115)),top=tall?.244:.204
 const type=(s,x,y,size,col,al='left',weight=600)=>fill(c,s,x,y,size,col,al,false,weight,-.034)
 const role=(s,x,y,col,al='left',size=small)=>fill(c,s,x,y,size,col,al,true,500,.12)
 const [a,b]=pose(t,pt,split),op=parts(true,n,a),botRig=parts(false,m,b)
 const flatten=1-morphEase(p,.01,.47)
 const map=i>=2&&p>0?workMap(st,l,m,clamp((r/.208)**1.38,mini?.34:.39,1)):null
 const fx=i>=2?{t,mini,hy:i===3,p,map,fade:max(soft(e,0,1.47),soft(p,.01,.14)),yaw:(st.yaw??.51*sin(t*.51+.75))*flatten,pitch:(st.pitch??.14+.042*cos(t*.53))*flatten}:null
 const model=fx?scanPose(botRig.a,fx,U,V,r):null
 const A=op.anchors.map(([x,y])=>[X+x*z,Y+y*z]),B=model?model.anchors:botRig.anchors.map(([x,y])=>[U+x*r,V+y*r])
 const slide=i===3?morphEase(p,0,.458):0,seam=.5*w*(1-slide)
 c.fillStyle=bg;c.fillRect(0,0,w,h)
 if(split){c.fillStyle=night;c.fillRect(seam,0,w-seam,h)}
 const leave=soft(p,0,.80),enter=soft(e,0,.85)
 c.save()
 if(!model&&(p>0||enter<1)){
  const sc=1-.07*leave+.025*(1-enter);c.translate(w*.5,h*.55);c.scale(sc,sc);c.translate(-w*.5,-h*.55-h*.11*leave)
 }
 c.globalAlpha=(model?1:1-leave)*(.22+.78*enter)
 if(model){
  c.save()
  c.translate(i===3?seam-w*.5:0,-morphEase(p,.018,.424)*h*.38)
  c.globalAlpha*=1-soft(p,.03,.29)
 }
 if(split){
  if(i===0)rule(c,w/2,0,w/2,h,orange,max(.8,k*1.23))
  let fs=min(w*(tall?.15:.121),h*.165)
  // shrink so the longer half of the name fits its side of the seam
  c.save();c.font='700 '+fs+'px "Inter Tight", "Helvetica Neue", Arial, sans-serif';c.letterSpacing=(-.034*fs)+'px'
  const nw=max(c.measureText(NAME.left).width,c.measureText(NAME.right).width);c.restore()
  fs*=min(1,(w/2-pad*.8)/(nw+fs*.145))
  const mid=top*h,gap=fs*.145
  type(NAME.left,w/2-gap,mid,fs,ink,'right',700);type(NAME.right,w/2+gap,mid,fs,light,'left',700)
  role('ROBOTICS',w/2-gap,mid+min(small*2.53,h*.061),ink,'right');role('ENGINEER',w/2+gap,mid+min(small*2.53,h*.061),light)
  if(i===0){
   const cy=Y+346*z
   rule(c,w/2-15*k,cy,w/2+15*k,cy,orange,k)
   mark(c,w/2,cy,3.7*k,orange)
  }
 }else if(thread){
  let fs=min(w*(tall?.125:.124),h*(tall?.102:.195)),x=tall?w*.5:pad,y=h*(tall?.193:.44),al=tall?'center':'left'
  type(tall?NAME.full:NAME.left,x,y,fs,ink,al,700)
  if(!tall){y+=.89*fs;type(NAME.right,x,y,fs,ink,al,700)}
  role('ROBOTICS ENGINEER',x,y+max(small*2.55,fs*.31),ink,al)
  if(!tall&&!mini){
   const ss=clamp(w*.015,12,h*.025)
   fill(c,'Humanoid robotics, teleoperation',x,y+fs*.38+ss*2,ss,'#606258','left',false,400,-.02)
   fill(c,'and robot learning.',x,y+fs*.38+ss*3.36,ss,'#606258','left',false,400,-.02)
  }
 }else{
  const fs=min(tall?w*.136:w*.091,h*.149),y=(tall?.218:.212)*h
  type(NAME.full,w/2,y,fs,light,'center',700)
  role('ROBOTICS ENGINEER',w/2,y+min(small*2.38,h*.061),light,'center')
 }
 if(model){
  c.restore()
  const exit=i===3?-slide*w*.51:-morphEase(p,0,.49)*w*.59
  const newA=A.map(([x,y])=>[x+exit,y])
  c.save()
  c.globalAlpha*=1-soft(p,.005,.325)
  if(p<.325)links(c,l,newA,B,i,t,mini)
  c.restore()
  c.save()
  if(i===3){
   c.beginPath();c.rect(0,0,seam,h);c.clip()
   rule(c,0,bot,seam,bot,'#191a173a',k)
  }else rule(c,X+exit-z*462,bot,X+exit+z*462,bot,'#f5f2e951',k)
  if(p<.49)renderRig(c,true,n,op.a,X+exit,Y,z,null,i===2)
  c.restore()
  if(i===3&&seam>.3){
   c.save();c.globalAlpha*=1-soft(p,.32,.453)
   rule(c,seam,0,seam,h,orange,max(.8,k*1.23))
   const cy=Y+346*z
   rule(c,seam-15*k,cy,seam+15*k,cy,orange,k)
   mark(c,seam,cy,3.7*k,orange);c.restore()
  }
  if(p<.995)scan(c,m,model,r,fx)
  if(map)settle(c,map,p)
 }else{
  if(split){
   rule(c,0,bot,w*.5,bot,'#191a173a',k)
   rule(c,w*.5,bot,w,bot,'#f5f2e93a',k)
  }else rule(c,X-z*462,Y+z*1760,X+z*462,Y+z*1760,'#191a1748',k)
  if(thread){let old=c.globalAlpha;c.globalAlpha*=1-soft(p,.04,.34);links(c,l,A,B,i,t,mini);c.globalAlpha=old}
  renderRig(c,true,n,op.a,X,Y,z,null,false)
  renderRig(c,false,m,botRig.a,U,V,r,null,i!==1)
 }
 if(i===1)for(let q of [...A,...B]){mark(c,...q,3.3*k,orange);mark(c,...q,1.2*k,light)}
 if(pt&&pt.w>.1&&!mini){
  let f=pt.side*5
  for(let q of [A[f],B[split?5-f:f]]){
   c.beginPath();c.arc(...q,12*k,0,T);c.lineWidth=1.8*k;c.strokeStyle=orange;c.stroke()
  }
 }
 c.restore()
 if(p>0&&!model){
  c.fillStyle=i===1?bg:night;c.globalAlpha=soft(p,0,.79);c.fillRect(0,0,w,h);c.globalAlpha=1
  if(i===0){
   const a=w*.5*(1-soft(p,0,.79))
   c.fillStyle=night;c.globalAlpha=soft(p,0,.42);c.fillRect(a,0,w-a,h);c.globalAlpha=1-soft(p,.50,.77);rule(c,a,0,a,h,orange,max(k,1));c.globalAlpha=1
  }
  const q=soft(p,.39,.98)
  for(let f=0;f<6;f++){
   const y=st.top+st.rh*f
   if(i===1&&p<.98){
    const s=soft(p,.07,.98),v=lerp(A[f],[w-pad,y],s),u=lerp(B[f],[pad,y],s)
    c.globalAlpha=sin(s*PI)*.68
    c.beginPath();c.moveTo(...u);c.quadraticCurveTo((v[0]+u[0])/2,(v[1]+u[1])/2+h*.145*sin(s*PI),...v)
    c.strokeStyle=f===0||f===5?orange:ink;c.lineWidth=max(.85,k);c.stroke()
   }
   c.globalAlpha=q*.28;rule(c,pad,y,w-pad,y,i===1?ink:light,1);c.globalAlpha=1
  }
 }
 return {l,A,B}
}
// Rows come from assets/js/data.js: [title, tag, place, year, key, '', href]
const work=((window.PORTFOLIO&&window.PORTFOLIO.selected)||[]).map(r=>[r.title,r.tag,r.place,r.year,r.key,'',r.href])
// Browser adapter. Only this section owns DOM, input, timing and page scroll.
class HybridTeleoperation extends HTMLElement {
 connectedCallback(){
  if(this.dispose)return
  const host=this,still=this.getAttribute('hero')==='still'
  const emit=(type,detail)=>host.dispatchEvent(new CustomEvent(type,{detail,bubbles:true,composed:true}))
  const root=this.shadowRoot||this.attachShadow({mode:'open'})
  root.innerHTML=`
  <style>
  :host{display:block;position:relative;isolation:isolate;min-width:0;background:#181916;color:#f5f2e9;font:15px/1.4 "Inter Tight","Helvetica Neue",Arial,sans-serif;letter-spacing:-.01em;text-align:left}
  a{color:inherit;text-decoration:none}
  #nav{position:absolute;z-index:2;top:2.5%;right:var(--pad);display:flex;gap:clamp(14px,2.2cqw,32px);font-size:clamp(13px,1.05cqw,15px);font-weight:500;padding:10px 0}
  #nav a:hover{color:#f45a19}
  #intro{position:absolute;z-index:1;left:var(--pad);bottom:4.6%;max-width:40%;margin:0;color:#191a17;font-size:clamp(16px,1.6cqw,24px);font-weight:500;letter-spacing:-.02em;line-height:1.2}
  *{box-sizing:border-box}
  [hidden]{display:none!important}
  #stage{position:sticky;top:0;height:100vh;height:100svh;min-height:280px;overflow:hidden;container-type:inline-size}
  #track{position:relative}
  canvas,.zone{position:absolute;display:block}
  canvas{inset:0;width:100%;height:100%;touch-action:pan-y pinch-zoom}
  .zone{display:none;touch-action:pan-y pinch-zoom;cursor:grab}
  @media(any-pointer:coarse){.zone{display:block}}
  .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;margin:0}
  button{border:0;background:transparent;color:inherit;font:inherit;letter-spacing:inherit;cursor:pointer;padding:0;touch-action:manipulation}
  button:hover{color:#f45a19}
  :focus-visible{outline:2px solid #f45a19;outline-offset:2px}
  #pause,#jump,#guide{position:absolute;z-index:1;font-size:clamp(12px,1.05cqw,17px)}
  #pause{top:2.5%;left:var(--pad);padding:10px 0;color:#191a17;font-size:13px}
  #guide{right:var(--pad);bottom:calc(3% + 44px);max-width:30%;text-align:right;color:#a3a29a;pointer-events:none;margin:0;font-size:12px!important}
  #jump{right:var(--pad);bottom:3%;padding:10px 0}
  #jump span{color:#f45a19;margin-left:7px;font-size:1.3em}
  #work{position:absolute;left:var(--pad);right:var(--right);top:var(--top);opacity:0}
  .project{display:grid;align-items:center;width:100%;height:var(--rh);grid-template-columns:3em 1fr auto 6.5em;font-size:clamp(14px,1.5cqw,24px);text-align:left;gap:12px;font-weight:500;line-height:1.14}
  .project :is(small,time){font:600 clamp(12px,1.05cqw,15px)/1.3 "IBM Plex Mono",Menlo,monospace;letter-spacing:-.02em;opacity:.9}
  .project:hover span,.project:focus-visible span{text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}
  .project>span{font-weight:600}
  .project:hover{color:inherit}
  time{text-align:right}
  .compact .project{grid-template-columns:26px 1fr;align-content:center;gap:4px 7px;font-size:clamp(12px,min(4.2cqw,calc(var(--rh)*.22)),18px)}
  .compact .project small{font-size:13px}
  .compact small:nth-child(3){grid-column:2}
  .compact time{display:none}
  dialog{border:0;border-radius:0;background:#efede6;color:#191a17;width:min(91vw,600px);padding:clamp(24px,4vw,52px)}
  dialog small{font:12px "IBM Plex Mono",Menlo,monospace;color:#5e605a}
  dialog a{display:inline-block;margin-top:8px;font-weight:500;border-bottom:1px solid #191a17}
  dialog::backdrop{background:#101213b0}
  dialog h3{font-size:clamp(23px,3vw,36px);line-height:1.08;letter-spacing:-.045em;margin:20px 0}
  dialog p{line-height:1.6}
  dialog button{float:right;text-decoration:underline;text-underline-offset:4px}
  @media(max-height:540px){#pause{top:0}#guide,#intro{display:none}#jump{bottom:0}}
  @media(max-width:560px){#nav{display:none}#guide{display:none}#intro{max-width:46%}}
  /* section bar along the bottom of the opening screen */
  #stage{--bar:clamp(40px,7.2svh,60px)}
  #choose{position:absolute;z-index:2;left:0;right:0;bottom:0;height:var(--bar);display:grid;grid-template-columns:repeat(3,1fr);background:#efede6;color:#191a17;border-top:1px solid #191a17}
  #choose a{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 var(--pad);font-size:clamp(13px,1.35cqw,19px);font-weight:500;letter-spacing:-.02em;white-space:nowrap;transition:background .2s,color .2s}
  #choose a+a{border-left:1px solid #191a17}
  #choose a:hover,#choose a:focus-visible{background:#191a17;color:#f5f2e9}
  #choose a:focus-visible{outline-offset:-4px}
  #choose a span{color:#f45a19}
  #intro{bottom:calc(var(--bar) + 1.1%)}
  #jump{bottom:calc(var(--bar) + .6%)}
  #guide{bottom:calc(var(--bar) + .6% + 40px)}
  @media(max-width:560px){#stage{--bar:56px}#choose a{justify-content:center;padding:0 4px}#choose a span{display:none}#intro,#jump{bottom:calc(var(--bar) + 16px)}}
  @media(max-height:540px){#jump{bottom:var(--bar)}}
  /* scroll cue: a drop of signal runs down the seam, between two words set like ROBOTICS | ENGINEER */
  #cue{position:absolute;z-index:2;left:50%;bottom:var(--bar);width:230px;height:120px;margin:0 0 0 -115px;padding:0;clip-path:inset(-60px 0 0 0);font:600 14px/1 "IBM Plex Mono",Menlo,monospace;letter-spacing:.12em;text-transform:uppercase;cursor:pointer}
  #cue span{position:absolute;top:88px;transition:transform .25s}
  #cue .l{right:calc(50% + 16px);color:#191a17}
  #cue .r{left:calc(50% + 16px);color:#f5f2e9}
  #cue:hover .l{transform:translateX(-4px)}#cue:hover .r{transform:translateX(4px)}
  #cue i{position:absolute;left:50%;top:0;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:#f45a19;animation:cue 2.2s cubic-bezier(.6,0,.25,1) infinite}
  #cue i::before{content:"";position:absolute;left:3px;bottom:6px;width:6px;height:44px;border-radius:3px;background:linear-gradient(transparent,#f45a19)}
  @keyframes cue{0%{transform:translateY(-10px);opacity:0}20%{opacity:1}72%{opacity:1}100%{transform:translateY(122px);opacity:0}}
  #cue.still i{animation:none;transform:translateY(89px)}
  @media(max-width:560px){#cue{bottom:calc(var(--bar) + 54px)}}
  @media(max-height:700px){#cue span{top:95px}}
  @media(max-height:540px){#cue{display:none}}
  @media(prefers-reduced-motion:reduce){#cue i{animation:none;transform:translateY(89px)}#cue span{transition:none}}
  @media(max-width:800px) and (max-height:540px){#nav{display:none}} /* the name needs that room; the section bar has the links */
  .still #stage{position:relative}
  </style>
  <div id="track"><section id="stage" aria-label="Teleoperation portfolio">
    <h1 class="sr">${NAME.full}, Robotics Engineer</h1>
    <canvas id="scene" aria-hidden="true"></canvas>
    <div class="zone" id="hitA"></div><div class="zone" id="hitB"></div>
    <button id="pause" type="button">Pause motion</button>
    <nav id="nav" aria-label="Main"><a href="projects.html">Projects</a><a href="research.html">Research</a><a href="experience.html">Work Experience</a><a href="#contact">Contact</a></nav>
    <nav id="choose" aria-label="Choose a section"><a href="projects.html">Projects<span aria-hidden="true">→</span></a><a href="research.html">Research<span aria-hidden="true">→</span></a><a href="experience.html">Work Experience<span aria-hidden="true">→</span></a></nav>
    <p id="intro">Robotics &amp; Hardware.</p>
    <p id="guide">Drag the operator’s arm or turn the robot</p>
    <button id="jump" type="button">Featured Work<span aria-hidden="true">↓</span></button>
    <button id="cue" type="button" tabindex="-1" aria-hidden="true"><span class="l">Scroll</span><i></i><span class="r">Down</span></button>
    <section id="work" inert><h2 class="sr" tabindex="-1">Featured Work</h2></section>
  </section></div>
  <dialog aria-labelledby="project-title"><small></small><h3 id="project-title"></h3><p></p><a href="#">Open the project →</a><button type="button">Close</button></dialog>`
  if(still)root.getElementById('track').classList.add('still')
  const $=id=>root.getElementById(id)
  const cv=$('scene'),stage=$('stage'),track=$('track'),area=$('work'),dialog=root.querySelector('dialog')
  const st={i:3,n:1,m:1,t:.32,e:3,p:0,velocity:0,pt:null,orbit:null}
  const rm=matchMedia('(prefers-reduced-motion: reduce)'),controller=new AbortController()
  const listen=(el,key,fn,opts={})=>el.addEventListener(key,fn,{...opts,signal:controller.signal})
  let paused=false,raf=0,auto=0,last=0,range=1,w=0,h=0,pid=null,focusWork=false,alive=true,first=true
  const ctx=cv.getContext('2d')
  function wake(){if(alive&&!raf&&!document.hidden&&!dialog.open)raf=requestAnimationFrame(loop)}
  function stopDrag(){pid=null;st.orbit=null;st.pt=null;cv.style.cursor='default';wake()}
  function cancelGo(){if(auto)cancelAnimationFrame(auto);auto=0;focusWork=false}
  function resize(){
   const W=stage.clientWidth,H=stage.clientHeight
   if(!W||!H)return
   const d=min(devicePixelRatio||1,2)
   if(W===w&&H===h&&cv.width===round(w*d))return // nothing changed: keep the picture
   w=W;h=H
   cv.width=round(w*d);cv.height=round(h*d)
   ctx.setTransform(cv.width/w,0,0,cv.height/h,0,0)
   const l=geom(3,w,h),compact=l.tall||w<690&&h>480
   range=still?0:round(h*1.7)
   const wideList=!compact&&w>=900
   st.right=wideList&&host.getAttribute('globe')!=='end'?round(w*.58):w-l.pad
   stage.style.setProperty('--right',(w-st.right)+'px')
   st.top=round(h*(compact?.2:.246))
   st.rh=min(107,floor((h-st.top-14)/5))
   st.hs=clamp(h*.055,18,min(w*.087,45))
   track.style.height=(h+range)+'px'
   stage.classList.toggle('compact',compact)
   for(const [key,v] of Object.entries({pad:l.pad,top:st.top,rh:st.rh}))stage.style.setProperty('--'+key,v+'px')
   for(let [id,cx,cy,s] of [['hitA',l.X,l.Y,l.z],['hitB',l.U,l.V,l.r]]){
    Object.assign($(id).style,{left:cx-1020*s+'px',top:cy-180*s+'px',width:2040*s+'px',height:(id==='hitB'?1970:1280)*s+'px'})
   }
   first=true;st.velocity=0;st.map=null;stopDrag()
   if(st.yaw!==undefined)frame(ctx,w,h,st) // resizing clears a canvas: repaint at once
  }
  function loop(now){
   raf=0
   if(!alive||!w||!h||document.hidden||dialog.open)return
   const box=track.getBoundingClientRect()
   if(box.top>window.innerHeight||box.bottom<0){last=0;first=true;return}
   if(last&&now-last<15){wake();return}
   const dt=last?clamp((now-last)/1000,0,.065):.016;last=now
   const still=rm.matches||paused,raw=range?clamp(-box.top/range):0
   if(!still){st.t+=dt;st.e+=dt}
   if(first||still){st.p=rm.matches?+(raw>=.5):raw;st.velocity=0;first=false}
   else{
    const d=st.p-raw,v=st.velocity,k=13,decay=Math.exp(-k*dt)
    st.velocity=(v-k*(v+k*d)*dt)*decay
    st.p=clamp(raw+(d+(v+k*d)*dt)*decay)
    if(abs(st.p-raw)<.0003&&abs(st.velocity)<.004){st.p=raw;st.velocity=0}
   }
   const a=st.orbit?.yaw??.51*sin(st.t*.51+.75),b=st.orbit?.pitch??.14+.042*cos(st.t*.53)
   const f=still?1:1-Math.exp(-dt*11)
   st.yaw=mix(st.yaw??a,a,f);st.pitch=mix(st.pitch??b,b,f)
   if(st.pt)st.pt.w=still?1:mix(st.pt.w,1,1-Math.exp(-dt*24))
   const fade=soft(st.p,0,.28),rows=soft(st.p,.786,.96)
   for(const id of ['hitA','hitB'])$(id).hidden=st.p>.03
   for(const id of ['pause','jump','cue','guide','intro','choose']){
    $(id).style.opacity=(1-fade)*(id==='guide'?.76:1);$(id).inert=fade>.55
   }
   $('pause').hidden=rm.matches
   $('pause').textContent=paused?'Play motion':'Pause motion'
   area.style.opacity=rows;area.inert=rows<.4
   frame(ctx,w,h,st)
   if(st.p!==host._lastP){host._lastP=st.p;emit('heroprogress',{p:st.p,rows})}
   if(focusWork&&rows>.99&&!auto){area.querySelector('h2').focus({preventScroll:true});focusWork=false}
   if(!still&&st.p<1)wake()
  }
  function go(){
   if(still){const t=document.getElementById('work-light');if(t)t.scrollIntoView({behavior:rm.matches?'auto':'smooth'});return}
   cancelGo();focusWork=true
   const from=window.scrollY,goal=()=>window.scrollY+track.getBoundingClientRect().top+range,to=goal()
   const begin=performance.now(),duration=clamp(1620*abs(to-from)/range,460,1750)
   function tick(now){
    const q=rm.matches||paused?1:clamp((now-begin)/duration)
    window.scrollTo({top:mix(from,goal(),.65*q+.35*soft(q,0,1)),behavior:'instant'})
    auto=q<1?requestAnimationFrame(tick):0;wake()
   }
   auto=requestAnimationFrame(tick)
  }
  listen($('jump'),'click',go);listen($('cue'),'click',go)
  listen($('pause'),'click',()=>{paused=!paused;$('cue').classList.toggle('still',paused);last=0;wake();emit('motionpause',{paused})})
  for(const k of ['wheel','touchstart','pointerdown','keydown'])listen(window,k,cancelGo,{capture:true,passive:true})
  listen(window,'scroll',()=>{if(pid!==null||st.pt||st.orbit)stopDrag();else wake()},{passive:true})
  listen(window,'resize',resize)
  listen(document,'visibilitychange',wake)
  listen(rm,'change',()=>{cancelGo();first=true;wake()})
  const observer=new ResizeObserver(resize);observer.observe(stage)
  if(document.fonts)Promise.all(['700 40px "Inter Tight"','600 40px "Inter Tight"','500 14px "IBM Plex Mono"'].map(f=>document.fonts.load(f).catch(()=>0))).then(()=>document.fonts.ready).then(()=>{if(alive){st.map=null;first=true;wake()}})
  const picker=false
  function local(ev){let rect=cv.getBoundingClientRect();return [ev.clientX-rect.left,ev.clientY-rect.top]}
  function update(e,down=false){
   if(st.p>.03||picker)return
   let [x,y]=local(e),l=geom(st.i,w,h),{X,Y,U,V,z,r,split,thread}=l
   let rob=pid!==null&&st.pt?st.pt.rob:thread?y>(Y+z*1760+V)*.5:x>w*.5
   let d=rob?r:z,dx=(x-(rob?U:X))/d,dy=(y-(rob?V:Y))/d-(rob?352:346)
   if(st.i>=2&&(st.orbit&&pid!==null||rob&&!(pid!==null&&st.pt))){
    st.pt=null
    if(!down&&(abs(dx)>1070||dy< -575||dy>1600)){stopDrag();cv.style.cursor='default';return}
    const orbit=st.orbit
    if(down&&orbit?.hold){
     orbit.yaw=clamp(orbit.a+(x-orbit.x)/(r*534),-1.4,1.4)
     orbit.pitch=clamp(orbit.b+(y-orbit.y)/(r*1220),-.19,.38)
    }else if(down)st.orbit={hold:true,x,y,a:st.yaw??0,b:st.pitch??0,yaw:st.yaw??0,pitch:st.pitch??0}
    else st.orbit={yaw:clamp(dx/900,-1,1),pitch:clamp(.12+(dy-510)/2280,-.19,.38)}
    cv.style.cursor=down?'grabbing':'grab';wake();return
   }
   st.orbit=null
   if(!down&&(abs(dx)>1060||abs(dx)<150||dy< -550||dy>950)){
    st.pt=null;st.orbit=null;cv.style.cursor='default';wake();return
   }
   let side=pid!==null&&st.pt?st.pt.side:+((dx>0)!==(rob&&split))
   let sign=(side===1?1:-1)*(rob&&split?-1:1)
   let u=max(80,(sign*dx-(rob?252:211))*(rob?.86:1)),v=max(-254,dy*(rob?.86:1))
   const f=min(1,549/(hypot(u,v)||1))
   st.pt={x:u*f,y:v*f,grip:down,w:st.pt?.side===side?st.pt.w:0,side,rob}
   st.orbit=null
   cv.style.cursor=down?'grabbing':'grab';wake()
  }
  cv.onpointerdown=e=>{
   if(e.button||st.p>.03||pid!==null)return
   const [x,y]=local(e),l=geom(st.i,w,h)
   const near=[[l.X,l.Y,l.z],[l.U,l.V,l.r]].some(([a,b,d])=>abs(x-a)<1030*d&&y>b-220*d&&y<b+d*(st.i>=2&&a===l.U?1790:1120))
   if(!near)return
   st.pt=null;st.orbit=null;pid=e.pointerId;(e.currentTarget||cv).setPointerCapture(pid);update(e,true)
  }
  cv.onpointermove=e=>{if(pid===e.pointerId)update(e,true);else if(pid===null&&e.pointerType==='mouse')update(e)}
  cv.onpointerup=e=>{if(pid===e.pointerId){stopDrag();cv.style.cursor='default'}}
  cv.onpointercancel=stopDrag;cv.onpointerleave=()=>{if(pid===null)stopDrag()}
  for(let part of ['hitA','hitB']){
   const d=$(part);for(let fn of ['onpointerdown','onpointermove','onpointerup','onpointercancel','onpointerleave'])d[fn]=cv[fn]
  }
  for(const [i,[title,org,place,year,key,copy,href]] of work.entries()){
   const b=document.createElement('a');b.href=href;b.className='project'
   for(const ev of ['pointerenter','focus'])listen(b,ev,()=>emit('placehover',{key,label:org+' · '+year}))
   for(const ev of ['pointerleave','blur'])listen(b,ev,()=>emit('placehover',null))
   for(const [tag,value] of [['small',String(i+1).padStart(2,'0')],['span',title],['small',org],['time',year]]){
    const label=document.createElement(tag);label.textContent=value;b.append(label)
   }
   area.append(b)
  }
  listen(dialog.querySelector('button'),'click',()=>dialog.close())
  listen(dialog,'close',wake)
  this.dispose=()=>{alive=false;controller.abort();observer.disconnect();cancelGo();cancelAnimationFrame(raf);if(dialog.open)dialog.close()}
  resize()
 }
 disconnectedCallback(){this.dispose?.();this.dispose=null}
}
if(!customElements.get('hybrid-teleoperation'))customElements.define('hybrid-teleoperation',HybridTeleoperation)

})()
