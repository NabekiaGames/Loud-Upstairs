// The studio: room, instruments, furniture, lights, people moving about, and all the icons.
(function(){
const LU = globalThis.LU, TAU = Math.PI*2, OUT = '#2a1433', PLUM = '#1d0f2b';
const {clamp,lerp,rng} = LU;

// ---------------------------------------------------------------- layout tuning
const spot = (k,gx,gy,dir,more) => Object.assign(LU.SPOTS[k],{gx,gy,dir},more||{});
spot('drums',3.15,3.05,1,{z:14}); spot('keys',2.85,7.3,1);   spot('vocals',6.5,6.1,1);  spot('backing',6.0,8.05,1);
spot('guitar',6.6,3.35,-1);       spot('bass',3.95,5.75,1);  spot('decks',8.4,1.95,-1); spot('horn',8.55,4.75,-1);
spot('desk',1.85,5.15,-1);        spot('console',2.0,8.75,-1);
spot('sofa',10.65,1.5,-1);        spot('arcade',10.35,4.65,1); spot('hottub',9.3,8.0,1); spot('beanbag',7.2,9.75,1); spot('train',10.75,6.15,-1);
LU.IDLE.splice(0,LU.IDLE.length,{gx:7.5,gy:7.55},{gx:4.2,gy:9.35},{gx:8.95,gy:6.1},{gx:5.5,gy:10.1},{gx:9.9,gy:3.55},{gx:2.5,gy:10.75});

// ---------------------------------------------------------------- colour
const hex = h => { h=h.replace('#',''); if(h.length===3) h=[...h].map(x=>x+x).join(''); return [0,2,4].map(i=>parseInt(h.substr(i,2),16)); };
const mixc = (a,b,t) => { const A=hex(a),B=hex(b); return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join(''); };
const lit = (c,t) => mixc(c,'#fff3d6',t), dk = (c,t) => mixc(c,'#2b0f3a',t);
const rgba = (h,a) => { const c=hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

// ---------------------------------------------------------------- drawing kit
const mk = (w,h) => { const c=document.createElement('canvas'); c.width=Math.max(1,Math.ceil(w)); c.height=Math.max(1,Math.ceil(h)); return c; };
const P = (gx,gy,z=0) => [LU.ISO.ox+(gx-gy)*44, LU.ISO.oy+(gx+gy)*22-z];
const sv = d => new Path2D(d);
const pc = (x,y,r) => { const p=new Path2D(); p.arc(x,y,r,0,TAU); return p; };
const pe = (x,y,rx,ry,rot=0) => { const p=new Path2D(); p.ellipse(x,y,rx,ry,rot,0,TAU); return p; };
const pr = (x,y,w,h,r=0) => { const p=new Path2D(); p.roundRect(x,y,w,h,r); return p; };
// polygon with softened corners
function pp(pts,r=0){ const p=new Path2D(), n=pts.length; if(!r){ pts.forEach((q,i)=>i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1])); p.closePath(); return p; }
  const m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2], s=m(pts[n-1],pts[0]); p.moveTo(s[0],s[1]);
  for(let i=0;i<n;i++){ const a=pts[i], b=pts[(i+1)%n], z=pts[(i+n-1)%n], rr=Math.min(r,Math.hypot(b[0]-a[0],b[1]-a[1])/2.2,Math.hypot(z[0]-a[0],z[1]-a[1])/2.2);
    const e=m(a,b); p.arcTo(a[0],a[1],e[0],e[1],rr); } p.closePath(); return p; }
const inv = (p,dx,dy) => { const q=new Path2D(); q.rect(-3000,-3000,6000,6000); q.addPath(p,new DOMMatrix([1,0,0,1,dx,dy])); return q; };
// one solid form: outline, base, shadow plane lower right, light edge upper left
function form(c,p,fill,o={}){ const lw=o.lw??3, s=o.s??4, l=o.l??2;
  c.save(); c.lineJoin='round'; c.lineCap='round';
  if(lw){ c.strokeStyle=o.out||OUT; c.lineWidth=lw*2; c.stroke(p); }
  c.fillStyle=fill; c.fill(p); c.clip(p);
  if(s){ c.fillStyle=o.sc||'rgba(60,10,80,.3)'; c.fill(inv(p,-s,-s*(o.sy??1)),'evenodd'); }
  if(l){ c.fillStyle=o.lc||'rgba(255,248,220,.5)'; c.fill(inv(p,l,l),'evenodd'); }
  if(o.in) o.in(c); c.restore(); }
function line(c,pts,w,col,o={}){ c.save(); c.lineCap=o.cap||'round'; c.lineJoin='round'; const go=()=>{ c.beginPath(); pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])); c.stroke(); };
  if(o.lw!==0){ c.strokeStyle=o.out||OUT; c.lineWidth=w+(o.lw??2.5)*2; go(); } c.strokeStyle=col; c.lineWidth=w; go();
  if(o.hi!==0&&w>2){ c.translate(-w*.2,-w*.2); c.strokeStyle='rgba(255,248,220,.6)'; c.lineWidth=Math.max(1,w*.25); go(); } c.restore(); }
const lg = (c,x0,y0,x1,y1,...st) => { const g=c.createLinearGradient(x0,y0,x1,y1); st.forEach((s,i)=>Array.isArray(s)?g.addColorStop(s[0],s[1]):g.addColorStop(i/(st.length-1),s)); return g; };
const rg = (c,x,y,r,...st) => { const g=c.createRadialGradient(x,y,0,x,y,r); st.forEach((s,i)=>g.addColorStop(st.length>1?i/(st.length-1):0,s)); return g; };
// flat drawing on a face. L looks down-left (runs along gx), R looks down-right (runs along gy, u goes right), T is any level top
const on = (m,c,o,fn) => { c.save(); c.transform(...m,o[0],o[1]); fn(c); c.restore(); };
const onL = (c,gx,gy,z,fn) => on([1,.5,0,1],c,P(gx,gy,z),fn), onR = (c,gx,gy,z,fn) => on([1,-.5,0,1],c,P(gx,gy,z),fn), onT = (c,gx,gy,z,fn) => on([1,.5,-1,.5],c,P(gx,gy,z),fn);
// chunky box. Light comes from the upper left: top brightest, left face base, right face in shade
function box(c,x,y,z,w,d,h,col,o={}){ const k=typeof col==='string'?{t:lit(col,.3),l:col,r:dk(col,.38)}:col, r=o.r??4, lw=o.lw??3;
  const A=P(x,y,z+h),B=P(x+w,y,z+h),C=P(x+w,y+d,z+h),D=P(x,y+d,z+h),B0=P(x+w,y,z),C0=P(x+w,y+d,z),D0=P(x,y+d,z), sil=pp([A,B,B0,C0,D0,D],r);
  c.save(); c.lineJoin='round'; if(lw){ c.strokeStyle=OUT; c.lineWidth=lw*2; c.stroke(sil); } c.fillStyle=k.r; c.fill(sil); c.clip(sil);
  c.fillStyle=k.r; c.fill(pp([C,B,B0,C0])); c.fillStyle=lg(c,0,C[1],0,C0[1]+8,rgba('#2b0f3a',0),'rgba(43,15,58,.28)'); c.fill(pp([C,B,B0,C0]));
  c.fillStyle=k.l; c.fill(pp([D,C,C0,D0])); c.fillStyle=lg(c,0,D[1],0,C0[1]+4,'rgba(255,240,200,.14)','rgba(43,15,58,.22)'); c.fill(pp([D,C,C0,D0]));
  if(o.L){ c.save(); c.clip(pp([D,C,C0,D0])); c.transform(1,.5,0,1,D[0],D[1]); o.L(c,w*44,h); c.restore(); }
  if(o.R){ c.save(); c.clip(pp([C,B,B0,C0])); c.transform(1,-.5,0,1,C[0],C[1]); o.R(c,d*44,h); c.restore(); }
  c.fillStyle=k.t; c.fill(pp([A,B,C,D],1));
  if(o.T){ c.save(); c.clip(pp([A,B,C,D])); c.transform(1,.5,-1,.5,A[0],A[1]); o.T(c,w*44,d*44); c.restore(); }
  c.lineCap='round'; c.strokeStyle=rgba(lit(k.t,.65),.95); c.lineWidth=2; c.beginPath(); c.moveTo(D[0]+2,D[1]+1.5); c.lineTo(C[0],C[1]+.5); c.stroke();
  c.strokeStyle=rgba(lit(k.t,.4),.6); c.lineWidth=1.6; c.beginPath(); c.moveTo(C[0],C[1]+.5); c.lineTo(B[0]-2,B[1]+1.5); c.moveTo(C[0],C[1]+2); c.lineTo(C0[0],C0[1]-4); c.stroke();
  c.restore(); }
// upright drum shape standing at screen point x,y
function cyl(c,x,y,rx,h,col,o={}){ const ry=rx*(o.sq??.5), b=new Path2D(); b.moveTo(x-rx,y-h); b.lineTo(x-rx*(o.taper??1),y); b.ellipse(x,y,rx*(o.taper??1),ry*(o.taper??1),0,Math.PI,0,true); b.lineTo(x+rx,y-h); b.ellipse(x,y-h,rx,ry,0,0,Math.PI,true); b.closePath();
  const lw=o.lw??3; c.save(); c.lineJoin='round'; if(lw){ c.strokeStyle=OUT; c.lineWidth=lw*2; c.stroke(b); }
  c.fillStyle=lg(c,x-rx,0,x+rx,0,lit(col,.12),lit(col,.34),col,dk(col,.28),dk(col,.45)); c.fill(b); c.clip(b); if(o.body) o.body(c,x,y,rx,ry,h); c.restore();
  if(o.top!==null){ c.save(); const t=pe(x,y-h,rx,ry); c.fillStyle=o.top||lit(col,.35); c.fill(t); c.strokeStyle=o.rim||OUT; c.lineWidth=o.rimw??2; c.stroke(t); if(o.rim){ c.strokeStyle='rgba(255,250,225,.8)'; c.lineWidth=1.2; c.beginPath(); c.ellipse(x,y-h,rx,ry,0,Math.PI*.95,Math.PI*1.6); c.stroke(); } c.restore(); } }
const FONT = s => `${s}px "Lilita One","Baloo 2",Impact,"Arial Black",sans-serif`;
function text(c,s,x,y,size,fill,o={}){ c.save(); c.font=FONT(size); c.textAlign=o.al||'center'; c.textBaseline='middle'; c.lineJoin='round';
  if(o.lw!==0){ c.strokeStyle=o.out||OUT; c.lineWidth=o.lw??Math.max(3,size*.22); c.strokeText(s,x,y,o.max); } c.fillStyle=fill; c.fillText(s,x,y,o.max); c.restore(); }
// soft contact shadow for a footprint on the floor
function shadow(c,x,y,w,d,a=.16){ c.save(); c.fillStyle=`rgba(60,8,40,${a})`; for(const e of [.22,.1,0]) c.fill(pp([P(x-e*.4,y-e*.4),P(x+w+e+.18,y-e*.4),P(x+w+e+.18,y+d+e),P(x-e*.4,y+d+e)],10)); c.restore(); }
function oval(c,x,y,rx,a=.18){ c.save(); c.fillStyle=`rgba(60,8,40,${a})`; for(const e of [6,3,0]){ c.beginPath(); c.ellipse(x+3,y+1,rx+e,(rx+e)*.5,0,0,TAU); c.fill(); } c.restore(); }
function glow(c,x,y,r,col,a=1,sq=1){ c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=a; c.translate(x,y); c.scale(1,sq); c.fillStyle=rg(c,0,0,r,rgba(col,.8),rgba(col,.25),rgba(col,0)); c.fillRect(-r,-r,r*2,r*2); c.restore(); }
function spark(c,x,y,r,col='#fff'){ c.save(); c.fillStyle=col; c.beginPath(); for(let i=0;i<8;i++){ const a=i*TAU/8-Math.PI/2, q=i%2?r*.26:r; c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q); } c.closePath(); c.fill(); c.restore(); }
const starP = (x,y,r,n=5,k=.52,rot=-Math.PI/2) => pp(Array.from({length:n*2},(_,i)=>{ const a=rot+i*Math.PI/n, q=i%2?r*k:r; return [x+Math.cos(a)*q,y+Math.sin(a)*q]; }),r*.14);

// ---------------------------------------------------------------- icons, drawn in a 64 x 64 box
const F = (c,p,fill,o) => form(c,p,fill,Object.assign({lw:3.6,s:4.5,l:2.6},o));
const thin = (c,d,w=3,col=OUT) => { c.save(); c.lineCap=c.lineJoin='round'; c.strokeStyle=col; c.lineWidth=w; c.stroke(sv(d)); c.restore(); };
function guitarShape(c,o){ // around 0,0, neck pointing up, about 60 tall
  line(c,[[0,-2],[0,-25]],o.neck||5,o.wood||'#8a4a2a',{lw:3.2,hi:0});
  F(c,o.bass?sv('M-4 -24 L-5 -35 Q0 -39 5 -35 L4 -24Z'):sv('M-4 -23 L-7 -33 Q-2 -38 7 -35 L4 -23Z'),o.head||'#f4e3c0',{lw:3.2,s:2,l:1.5});
  F(c,sv(o.bass?'M-3 -5 C-8 -14 -17 -14 -16 -5 C-15 2 -11 2 -13 8 C-18 18 -10 26 0 26 C10 26 18 18 13 8 C11 2 13 -1 15 -9 C16 -16 8 -14 4 -4Z':'M-4 -3 C-8 -10 -19 -12 -17 -2 C-16 4 -11 4 -13 9 C-19 19 -10 27 0 27 C10 27 19 19 13 9 C11 4 16 4 17 -3 C18 -10 8 -9 4 -3Z'),o.body,{s:5,in:o.deco});
  c.save(); c.fillStyle=o.guard||'#fff4dc'; c.fill(sv('M-6 3 C0 -1 8 0 9 6 C6 12 -4 14 -8 11Z')); c.fillStyle=OUT; c.fillRect(-7,o.bass?8:7,14,3.4); c.fillRect(-7,o.bass?15:14,14,3.4); c.fillStyle='#fff'; c.fillRect(-6,19.5,12,3); c.restore(); }
function micShape(c,col,ball){ // points up and right in a 64 box
  F(c,sv('M27 30 L36 39 L17 58 Q12 61 8 56 Q4 52 8 47Z'),col,{s:5}); F(c,sv('M25 25 L41 41 L36 46 L20 30Z'),'#ffc928',{s:2}); F(c,pc(43,22,16),ball||'#c9d0e6',{s:7});
  c.save(); c.clip(pc(43,22,16)); c.strokeStyle='rgba(42,20,51,.38)'; c.lineWidth=2.2; for(let i=-2;i<4;i++){ c.beginPath(); c.moveTo(22+i*9,8+i*1); c.lineTo(46+i*9,40); c.moveTo(62-i*8,2); c.lineTo(28-i*4,40+i); c.stroke(); } c.restore(); spark(c,37,16,5.5); }
const ICON = {
 lyr:c=>{ c.translate(32,32); c.rotate(Math.PI/4); F(c,pr(-9,-28,18,9,4),'#ff7fb0'); F(c,pr(-9,-20,18,6,0),'#d8dcec',{l:1}); F(c,pr(-9,-14,18,28,0),'#c04ff0'); c.fillStyle='#e39bff'; c.fillRect(-6,-13,5,26);
   F(c,sv('M-9 14 L9 14 L0 31Z'),'#ffe0a8',{s:3}); c.fillStyle=OUT; c.fill(sv('M-4 23 L4 23 L0 31Z')); },
 cre:c=>{ F(c,sv('M22 44 L42 44 L40 56 Q32 62 24 56Z'),'#aab2cc',{s:4}); thin(c,'M23 50 L41 49',3); F(c,sv('M32 3 C46 3 54 13 54 24 C54 34 45 37 43 46 L21 46 C19 37 10 34 10 24 C10 13 18 3 32 3Z'),'#ffc928',{s:6,l:3}); thin(c,'M26 44 L24 28 L32 33 L40 28 L38 44',3.4,'#a85a00'); c.fillStyle='#fff'; c.fill(pe(21,17,4.5,7,.6)); },
 mel:c=>{ F(c,sv('M20 46 L20 12 L54 4 L54 40 L45 40 L45 20 L29 24 L29 46Z'),'#35d07f',{s:3}); F(c,pe(19,48,11,8.5,-.35),'#35d07f'); F(c,pe(44,42,11,8.5,-.35),'#35d07f'); c.fillStyle='#35d07f'; c.fillRect(23,38,4.4,9); c.fillRect(48,30,4,11); c.fillStyle='#c9ffdf'; c.fill(pe(15,45,3.6,2.4,-.4)); c.fill(pe(40,39,3.6,2.4,-.4)); },
 rhy:c=>{ F(c,sv('M22 6 Q32 2 42 6 L55 56 Q32 63 9 56Z'),'#ff5340',{s:6,l:3}); F(c,sv('M26 12 L38 12 L45 41 L19 41Z'),'#ffe9c4',{lw:2.6,s:3,l:0}); line(c,[[31,44],[47,11]],4,'#ffc928',{lw:2.6}); F(c,pr(-6,-5,12,10,3),'#ffc928',{}) ; thin(c,'M20 50 L44 50',4,'#a81f12'); },
 pol:c=>{ F(c,pc(32,32,28),'#2f7fd6',{s:6,l:3}); c.fillStyle='#152a55'; c.fill(pc(32,32,23.5)); c.strokeStyle='#36b6ff'; c.lineWidth=2.4; for(const r of [19,14.5]){ c.beginPath(); c.arc(32,32,r,0,TAU); c.stroke(); }
   c.fillStyle='rgba(255,255,255,.6)'; for(const a of [-2.7,.45]){ c.beginPath(); c.moveTo(32,32); c.arc(32,32,23.5,a,a+.55); c.fill(); } F(c,pc(32,32,10),'#ffc928',{lw:2.6,s:3,l:2}); c.fillStyle=OUT; c.fill(pc(32,32,3)); },
 insp:c=>{ F(c,sv('M32 10 C50 10 58 18 53 32 C48 46 38 60 32 60 C26 60 16 46 11 32 C6 18 14 10 32 10Z'),'#ff4f8b',{s:7,l:3}); F(c,sv('M35 17 L22 37 L31 37 L28 51 L43 31 L34 31Z'),'#ffe25a',{lw:2.8,s:0,l:0}); F(c,starP(52,13,11,4,.36),'#fff6c0',{lw:3,s:0,l:0}); },
 coin:c=>{ F(c,pc(32,32,27),'#ffb400',{s:6,l:3}); F(c,pc(32,32,19),'#ffd84a',{lw:2,out:'#b86e00',s:0,l:0}); F(c,starP(32,33,13),'#fff3b8',{lw:2.4,out:'#b86e00',s:3,l:0}); c.save(); c.globalAlpha=.85; c.fillStyle='#fff'; c.fill(pe(17,17,3,6,.75)); c.restore(); },
 drink:c=>{ c.translate(32,32); c.rotate(.12); F(c,sv('M-15 -20 L-11 -27 L11 -27 L15 -20 L15 21 L11 28 L-11 28 L-15 21Z'),'#22c7b8',{s:7,l:3}); c.save(); c.clip(sv('M-15 -20 L15 -20 L15 21 L-15 21Z')); c.fillStyle='#fff4dc'; c.fill(sv('M-20 -4 L20 -16 L20 6 L-20 18Z')); c.restore(); F(c,sv('M4 -13 L-9 5 L-1 5 L-4 17 L10 -2 L2 -2Z'),'#ff5340',{lw:2.6,s:0,l:0}); F(c,pe(0,-26,11,3.6),'#e6ebf7',{lw:2.6,s:0,l:0}); c.fillStyle=OUT; c.fill(pe(2,-26,4,1.5)); c.fillStyle='rgba(255,255,255,.6)'; c.fill(pr(-12,-16,3.6,30,2)); },
 fan:c=>{ F(c,starP(32,34,30),'#ffc928',{s:6,l:3}); c.fillStyle=OUT; c.fill(pe(26,31,2.8,4.4)); c.fill(pe(38,31,2.8,4.4)); thin(c,'M25 40 Q32 47 39 40',3.2); c.fillStyle='#ff8a5c'; c.fill(pe(20.5,38,3,2)); c.fill(pe(43.5,38,3,2)); },
 challenge:c=>{ F(c,sv('M14 12 C2 10 4 30 20 32 L22 26 C12 25 11 18 16 18Z'),'#e69a00',{s:0}); F(c,sv('M50 12 C62 10 60 30 44 32 L42 26 C52 25 53 18 48 18Z'),'#e69a00',{s:0}); F(c,sv('M14 6 L50 6 C51 26 46 38 36 41 L36 48 L46 52 L46 59 L18 59 L18 52 L28 48 L28 41 C18 38 13 26 14 6Z'),'#ffc928',{s:6,l:3}); F(c,starP(32,21,10),'#fff',{lw:2,out:'#b86e00',s:0,l:0}); c.fillStyle='#8f4ae0'; c.fillRect(20,53,24,4.5); },
 record:c=>{ F(c,pc(32,32,28),'#fff4dc',{s:6,l:0}); F(c,pc(32,32,20),'#ff3b30',{lw:3,s:6,l:3}); c.fillStyle='rgba(255,255,255,.85)'; c.fill(pe(24,23,6,3.6,-.7)); },
 train:c=>{ c.translate(32,32); c.rotate(-.45); line(c,[[-18,0],[18,0]],7,'#e6ebf7',{lw:3.6}); for(const s of [-1,1]){ F(c,pr(s*25-4,-9,8,18,3),'#1fa35c',{s:2,l:2}); F(c,pr(s*17-5,-17,10,34,4),'#35d07f',{s:3}); } },
 band:c=>{ const h=(x,y,s,col,hair)=>{ F(c,sv(`M${x-13*s} ${y+30*s} C${x-13*s} ${y+12*s} ${x+13*s} ${y+12*s} ${x+13*s} ${y+30*s}Z`),col,{s:4}); F(c,pc(x,y,11*s),'#ffcf9f',{s:4}); c.save(); c.clip(pc(x,y,11*s)); c.fillStyle=hair; c.fill(pe(x,y-9*s,13*s,8*s)); c.restore(); c.fillStyle=OUT; c.fill(pc(x-3.6*s,y+1,1.6*s)); c.fill(pc(x+4*s,y+1,1.6*s)); };
   h(16,24,.88,'#ff4f8b','#5b2a86'); h(48,24,.88,'#35d07f','#d9503f'); h(32,27,1.12,'#36b6ff','#ffc928'); },
 store:c=>{ F(c,pr(10,26,44,32,3),'#fff0cf',{s:5}); F(c,pr(16,36,13,22,2),'#8a4a2a',{lw:2.6,s:2,l:0}); F(c,pr(34,36,15,12,2),'#36b6ff',{lw:2.6,s:0,l:2}); const aw=sv('M11 7 L53 7 L60 26 A7 7 0 0 1 46 27 A7 7 0 0 1 32 27 A7 7 0 0 1 18 27 A7 7 0 0 1 4 26Z');
   F(c,aw,'#ff5340',{s:0,l:0}); c.save(); c.clip(aw); c.fillStyle='#fff'; c.fill(sv('M21 5 L32 5 L32 36 L18 36 L18 26Z')); c.fill(sv('M43 5 L54 5 L62 36 L46 36 L46 26Z')); c.fillStyle='rgba(60,10,80,.22)'; c.fillRect(0,24,64,12); c.restore(); },
 settings:c=>{ const g=[]; for(let i=0;i<8;i++){ const a=i*TAU/8; for(const [d,r] of [[-.25,22],[-.17,30],[.17,30],[.25,22]]) g.push([32+Math.cos(a+d)*r,32+Math.sin(a+d)*r]); } F(c,pp(g,2),'#b9c1dc',{s:5}); F(c,pc(32,32,9.5),'#5b3b78',{lw:3,s:0,l:0}); },
 vocals:c=>micShape(c,'#5b3b78'), 
 backing:c=>{ c.save(); c.translate(60,2); c.scale(-.74,.74); micShape(c,'#0f7a6e','#ffd0e0'); c.restore(); c.save(); c.translate(1,15); c.scale(.76,.76); micShape(c,'#7a1fa8'); c.restore(); },
 guitar:c=>{ c.translate(24,41); c.rotate(.74); c.scale(1.16,1.16); guitarShape(c,{body:'#ff5340'}); },
 bass:c=>{ c.translate(24,41); c.rotate(.74); c.scale(1.14,1.14); guitarShape(c,{body:'#36b6ff',bass:1,neck:6,head:'#36b6ff',guard:'#ffc928'}); },
 drums:c=>{ line(c,[[18,56],[8,62]],3,'#d8dcec'); line(c,[[46,56],[56,62]],3,'#d8dcec'); F(c,sv('M8 27 L8 48 A24 10 0 0 0 56 48 L56 27Z'),'#ff5340',{s:7}); F(c,pe(32,27,24,10),'#fff6e2',{s:0,l:0}); thin(c,'M9 47 A24 10 0 0 0 55 47',4,'#ffc928'); c.fillStyle='#ffc928'; for(const x of [16,32,48]) c.fill(pr(x-2,36+(x===32?4:0),4,10,2)); line(c,[[30,26],[6,7]],4.5,'#ffdc9c'); line(c,[[34,26],[58,7]],4.5,'#ffdc9c'); F(c,pc(6,7,3.4),'#ffdc9c',{s:0,l:0,lw:2.6}); F(c,pc(58,7,3.4),'#ffdc9c',{s:0,l:0,lw:2.6}); },
 keys:c=>{ F(c,pr(4,13,56,40,6),'#8f4ae0',{s:5}); F(c,pr(9,26,46,23,2),'#fff',{lw:2.6,s:0,l:0}); c.fillStyle=OUT; for(const x of [17.2,26.4,35.6,44.8]) c.fillRect(x-.8,26,2.2,23); for(const x of [17.6,26.8,45.2]) c.fill(pr(x-3.6,26,7,13,1.5)); c.fillStyle='#ffc928'; c.fill(pc(13,19.5,2.8)); c.fillStyle='#ff4f8b'; c.fill(pc(21,19.5,2.8)); c.fillStyle='#35d07f'; c.fill(pr(32,17,22,5,2)); },
 decks:c=>{ F(c,pr(3,12,58,42,7),'#4a3566',{s:5}); F(c,pc(24,33,17),'#1b1030',{lw:2.6,s:0,l:0}); c.strokeStyle='#7b639c'; c.lineWidth=2; c.beginPath(); c.arc(24,33,12.4,0,TAU); c.stroke(); c.fillStyle='rgba(255,255,255,.4)'; for(const a of [-2.6,.5]){ c.beginPath(); c.moveTo(24,33); c.arc(24,33,16,a,a+.5); c.fill(); } F(c,pc(24,33,6.4),'#ff4f8b',{lw:2,s:0,l:0}); line(c,[[52,19],[50,34],[40,43]],3.6,'#fff',{lw:2.4,hi:0}); c.fillStyle='#35d07f'; c.fill(pc(53,46,3)); },
 horn:c=>{ c.translate(30,34); c.rotate(-.5); c.scale(.92,.92); F(c,pr(-14,1,26,15,7),'#ffc928',{s:4}); c.fillStyle='#5b3b78'; c.fill(pr(-8,6,14,5,2.5)); line(c,[[-24,0],[16,0]],6,'#ffc928',{lw:3.4}); F(c,sv('M12 -3 C20 -4 24 -9 27 -16 L32 -16 L32 17 L27 17 C24 9 20 4 12 3Z'),'#ffc928',{s:3}); F(c,pe(31,.5,4.6,17),'#e08a00',{s:0,l:0,lw:3}); F(c,pr(-31,-5,7,10,2),'#e6ebf7',{s:2,l:1}); for(const x of [-8,-1,6]){ line(c,[[x,-3],[x,-9]],3.6,'#e6ebf7',{lw:2.4,hi:0}); F(c,pr(x-3.4,-13,6.8,4,2),'#ff5340',{lw:2.2,s:0,l:0}); } },
 desk:c=>{ F(c,pr(6,34,52,9,3),'#d98a3d',{s:3}); F(c,pr(9,43,14,17,2),'#a85a2a',{s:3,l:0}); F(c,pr(41,43,14,17,2),'#a85a2a',{s:3,l:0}); c.fillStyle='#ffc928'; c.fill(pr(45,49,6,3,1)); F(c,sv('M31 21 L52 17 L56 32 L34 34Z'),'#fff',{s:0,l:0}); thin(c,'M37 24 L49 22 M38 29 L47 27',2.4,'#c04ff0'); line(c,[[15,33],[11,20],[20,11]],3.4,'#35d07f',{hi:0}); F(c,sv('M14 6 L27 9 L30 21 L16 17Z'),'#35d07f',{s:3}); },
 console:c=>{ F(c,sv('M10 10 L54 10 L61 52 Q61 56 57 56 L7 56 Q3 56 3 52Z'),'#6a4a9a',{s:5}); F(c,pr(13,14,38,11,2),'#1b1030',{lw:2,s:0,l:0}); const b=['#35d07f','#35d07f','#ffc928','#ff5340','#35d07f']; b.forEach((k,i)=>{ const h=[5,8,9,9,6][i]; c.fillStyle=k; c.fillRect(16+i*6.8,24-h,5,h); }); for(let i=0;i<4;i++){ const x=14+i*12; thin(c,`M${x} 31 L${x} 51`,3); F(c,pr(x-4.5,[41,33,38,43][i],9,6.5,2),['#ff4f8b','#ffc928','#36b6ff','#fff'][i],{lw:2.2,s:0,l:0}); } },
 sofa:c=>{ F(c,pr(9,10,46,30,9),'#ff7a3c',{s:3}); thin(c,'M32 14 L32 32',3); F(c,pr(12,32,40,16,4),'#ff9a5c',{s:4}); thin(c,'M32 34 L32 46',3); F(c,pr(3,24,13,28,6),'#e85a28',{s:3}); F(c,pr(48,24,13,28,6),'#e85a28',{s:3}); thin(c,'M12 55 L12 59 M52 55 L52 59',5); },
 beanbag:c=>{ F(c,sv('M30 6 C44 4 45 18 50 27 C62 36 62 56 46 57 L16 57 C2 56 2 38 13 28 C20 20 18 8 30 6Z'),'#36b6ff',{s:7,l:3}); thin(c,'M30 9 C27 22 40 28 38 40',3,'#0f6ca8'); thin(c,'M14 42 C24 50 42 50 50 40',3,'#0f6ca8'); F(c,pc(30,8,4),'#ffc928',{lw:2.6,s:0,l:0}); },
 arcade:c=>{ F(c,sv('M14 4 L48 4 Q51 4 51 8 L51 14 L47 18 L47 34 L55 41 L51 45 L51 60 L13 60 L13 45 L9 41 L17 34 L17 18 L11 14 L11 8 Q11 4 14 4Z'),'#8f4ae0',{s:5}); F(c,pr(16,6,30,8,2),'#ffc928',{lw:2,s:0,l:0}); F(c,pr(19,18,26,17,2),'#16324a',{lw:2.4,s:0,l:0}); c.fillStyle='#35d07f'; c.fill(sv('M23 22h4v-2h10v2h4v7h-3v3h-3v-3h-6v3h-3v-3h-3z')); c.fillStyle='#16324a'; c.fillRect(27,23,3,3); c.fillRect(34,23,3,3); thin(c,'M20 41 L45 41',6,'#4a2180'); c.fillStyle='#ff5340'; c.fill(pc(24,40,3.6)); c.fillStyle='#ffc928'; c.fill(pc(35,41,2.6)); c.fillStyle='#35d07f'; c.fill(pc(42,41,2.6)); F(c,pr(24,49,15,7,2),'#4a2180',{lw:2,s:0,l:0}); },
 hottub:c=>{ F(c,sv('M5 32 L9 54 Q32 65 55 54 L59 32Z'),'#c9743a',{s:6}); for(const x of [18,32,46]) thin(c,`M${x} ${x===32?42:40} L${x+(32-x)*.12} 57`,2.6,'#7a3a1c'); F(c,pe(32,32,27,10),'#e79a55',{s:0,l:0}); F(c,pe(32,32,21.5,7),'#4fd4f0',{lw:2,s:0,l:0}); c.fillStyle='#fff'; for(const [x,y,r] of [[22,31,3.4],[29,34,2.6],[41,31,3.6],[36,29,2.2]]) c.fill(pc(x,y,r)); for(const x of [20,32,44]){ const y=x===32?2:6, d=`M${x} ${y+16} C${x-6} ${y+10} ${x+6} ${y+7} ${x} ${y}`; thin(c,d,8); thin(c,d,3.6,'#fff'); } },
 energy:c=>F(c,sv('M38 3 L11 36 L28 36 L22 61 L53 25 L35 25Z'),'#35d07f',{s:5,l:3}),
 solo:c=>{ F(c,starP(32,32,30,8,.68),'#ff5340',{s:5}); c.translate(27,38); c.rotate(.72); c.scale(.62,.62); guitarShape(c,{body:'#ffc928'}); },
 hot:c=>{ F(c,sv('M34 3 C36 16 54 22 54 41 C54 54 44 61 32 61 C20 61 10 54 10 41 C10 30 17 26 19 16 C25 19 26 24 27 27 C33 21 35 12 34 3Z'),'#ff5340',{s:6,l:3}); F(c,sv('M33 30 C35 38 44 41 44 48 C44 55 38 58 32 58 C26 58 21 54 21 48 C21 42 25 41 26 37 C29 39 30 40 30 42 C33 39 33 34 33 30Z'),'#ffd84a',{lw:0,s:0,l:0}); },
 cold:c=>{ for(const [w,k] of [[13,OUT],[6,'#7fdcff']]) thin(c,'M32 6 L32 58 M9.5 19 L54.5 45 M54.5 19 L9.5 45 M24 9 L32 17 L40 9 M24 55 L32 47 L40 55',w,k); },
 lock:c=>{ thin(c,'M20 30 L20 20 A12 12 0 0 1 44 20 L44 30',14); thin(c,'M20 30 L20 20 A12 12 0 0 1 44 20 L44 30',6.6,'#d8dcec'); F(c,pr(11,28,42,31,7),'#ffc928',{s:6}); c.fillStyle=OUT; c.fill(pc(32,41,5)); c.fill(pr(29.6,42,4.8,10,2)); },
 chart:c=>{ F(c,pr(6,34,14,25,3),'#36b6ff'); F(c,pr(25,8,14,51,3),'#ffc928'); F(c,pr(44,24,14,35,3),'#ff4f8b'); }
};
ICON.rhy=(o=>c=>{ F(c,sv('M22 6 Q32 2 42 6 L55 56 Q32 63 9 56Z'),'#ff5340',{s:6,l:3}); F(c,sv('M26 13 L38 13 L45 42 L19 42Z'),'#ffe9c4',{lw:2.6,s:0,l:0}); line(c,[[31,46],[48,3]],4.4,'#fff',{lw:3,hi:0}); c.save(); c.translate(42,20); c.rotate(.38); F(c,pr(-6,-5,12,10,3),'#ffc928',{lw:3,s:3,l:2}); c.restore(); F(c,pr(17,46,30,8,4),'#a81f12',{lw:0,s:0,l:0}); })();
const iconC = new Map();
function iconCanvas(id,px){ const k=id+'|'+px; let v=iconC.get(k); if(!v){ v=mk(px,px); const c=v.getContext('2d'); c.scale(px/72,px/72); c.translate(4,4); (ICON[id]||ICON.fan)(c); iconC.set(k,v); } return v; }
function statIcon(ctx,id,x,y,size){ const m=ctx.getTransform(), px=Math.max(8,Math.ceil(size*Math.hypot(m.a,m.b)/4)*4); ctx.drawImage(iconCanvas(id,px),x-size/2,y-size/2,size,size); }
function itemIcon(id,size=48){ const d=Math.max(2,Math.min(3,globalThis.devicePixelRatio||1)), s=iconCanvas(id,Math.round(size*d)), o=mk(s.width,s.height); o.getContext('2d').drawImage(s,0,0); o.style.width=o.style.height=size+'px'; o.setAttribute('aria-hidden','true'); return o; }
const urls = new Map();
function statIconURL(id,size=48){ const k=id+'|'+size; if(!urls.has(k)) urls.set(k,iconCanvas(id,Math.round(size*Math.max(2,globalThis.devicePixelRatio||1))).toDataURL()); return urls.get(k); }

// ---------------------------------------------------------------- the building, street and sky (drawn once per resize)
const H = LU.ISO.wall;
function skyline(c,x0,x1,y0,y1){
  c.fillStyle=lg(c,0,-420,0,640,[0,'#120821'],[.36,'#24103f'],[.58,'#4b2269'],[.76,'#8f3a78'],[.9,'#cf5a6c'],[1,'#f08a5a']); c.fillRect(x0,y0,x1-x0,y1-y0);
  const r=rng(77); for(let i=0;i<130;i++){ const x=-500+r()*2280,y=-420+r()*620; c.fillStyle=`rgba(255,235,210,${.25+r()*.6})`; c.beginPath(); c.arc(x,y,.7+r()*1.2,0,TAU); c.fill(); if(r()<.08) spark(c,x,y,5,'rgba(255,240,215,.8)'); }
  for(const [mx,my,mr] of [[1118,104,36]]){ glow(c,mx,my,130,'#ffb07a',.5); form(c,pc(mx,my,mr),'#ffe6b0',{lw:0,s:9,l:0,sc:'rgba(230,120,110,.45)'}); c.fillStyle='rgba(230,140,110,.35)'; for(const [a,b,q] of [[-9,-7,6],[7,6,8],[-6,14,4]]) c.fill(pc(mx+a,my+b,q)); }
  c.fillStyle='rgba(255,140,130,.2)'; for(const [x,y,w] of [[180,120,150],[90,150,120],[1010,165,130],[1240,210,150],[-120,220,170],[1460,130,170],[300,-160,160],[900,-210,200]]){ c.fill(pr(x-w/2,y,w,9,5)); c.fill(pr(x-w/2+26,y-8,w*.55,10,5)); c.fill(pr(x-w/2+44,y+7,w*.6,7,4)); }
  const layer=(seed,col,top,vary,win,wa,step)=>{ const q=rng(seed); let x=-560; while(x<1840){ const w=step*(.6+q()*.9), h=top+q()*vary, lc=lit(col,.14); c.fillStyle=col; c.fillRect(x,h,w,1200); c.fillStyle=lc; c.fillRect(x,h,w,3); c.fillRect(x,h,3,1200);
      const k=q(); if(k<.2){ c.fillStyle=col; c.fillRect(x+w*.4,h-34,3,34); c.fillRect(x+w*.4-6,h-24,15,2); c.fillStyle='#ff5a6a'; c.fill(pc(x+w*.4+1.5,h-35,2.4)); }
      else if(k<.42){ c.fillStyle=col; const tx=x+w*.3; c.fillRect(tx,h-34,26,22); c.fill(pp([[tx-3,h-33],[tx+13,h-46],[tx+29,h-33]])); for(const o of [2,12,22]) c.fillRect(tx+o,h-14,2,15); c.fillStyle=lc; c.fillRect(tx,h-34,4,22); }
      else if(k<.6){ c.fillStyle=col; c.fillRect(x+w*.55,h-12,w*.3,13); }
      for(let yy=h+13;yy<980;yy+=17) for(let xx=x+9;xx<x+w-9;xx+=13) if(q()<win){ c.fillStyle=q()<.14?'rgba(127,220,255,'+wa+')':q()<.2?'rgba(255,110,160,'+wa+')':'rgba(255,200,95,'+wa+')'; c.fillRect(xx,yy,6,8); }
      x+=w+(q()<.3?6:-1); } };
  layer(5,'#5e2a70',210,150,.12,.35,64); layer(19,'#3f1c58',300,150,.2,.6,82); layer(43,'#2a1240',420,120,.24,.75,104);
  c.fillStyle=lg(c,0,480,0,900,rgba(PLUM,0),rgba(PLUM,.75),PLUM); c.fillRect(x0,480,x1-x0,y1-480+1);
}
function bricks(c,w,h,seed,cols,mortar,bw=27,bh=11){ const r=rng(seed); c.fillStyle=mortar; c.fillRect(0,0,w,h); for(let y=0,i=0;y<h;y+=bh,i++) for(let x=i%2?-bw/2:0;x<w;x+=bw){ const k=cols[Math.floor(r()*r()*cols.length)]; const a=Math.max(0,x+.8), b=Math.min(w,x+bw-.8); if(b-a<2) continue;
    c.fillStyle=k; c.fillRect(a,y+.8,b-a,bh-1.6); c.fillStyle='rgba(255,225,180,.24)'; c.fillRect(a,y+.8,b-a,1.6); c.fillStyle='rgba(60,8,50,.2)'; c.fillRect(a,y+bh-2.6,b-a,1.8); if(r()<.07){ c.fillStyle='rgba(60,8,50,.16)'; c.fillRect(a,y+.8,b-a,bh-1.6); } } }
function neon(c,s,x,y,size,col,a=1){ c.save(); c.font=FONT(size); c.textAlign='center'; c.textBaseline='middle'; c.lineJoin='round'; c.globalAlpha=a; c.shadowColor=col; c.shadowBlur=size*1.1*(V.k||1); c.strokeStyle=col; c.lineWidth=size*.2; c.strokeText(s,x,y); c.shadowBlur=size*.4*(V.k||1); c.strokeText(s,x,y); c.shadowBlur=0; c.fillStyle='#fff2f7'; c.fillText(s,x,y); c.restore(); }
function washer(c,x,y,s,col){ F(c,pr(x,y,s,s*1.15,4),'#e6ebf7',{lw:2.4,s:4}); c.fillStyle='#a9b2d0'; c.fillRect(x+3,y+3,s-6,s*.16); c.fillStyle='#ff4f8b'; c.fill(pc(x+s*.8,y+s*.11,2)); F(c,pc(x+s/2,y+s*.66,s*.33),'#8d97b8',{lw:2,s:0,l:0}); c.fillStyle=col; c.fill(pc(x+s/2,y+s*.66,s*.25)); c.fillStyle='rgba(255,255,255,.55)'; c.fill(pe(x+s*.4,y+s*.58,s*.07,s*.04,-.7)); }
function facade(c){
  const cols=['#b04338','#a63c36','#bb4c3c','#983333','#8a2d34'];
  // pavement and road
  c.fillStyle='#38214f'; c.fill(pp([P(-9,21.5,-250),P(21.5,21.5,-250),P(21.5,-9,-250),P(40,40,-250),P(12,60,-250)]));
  c.fillStyle='#54356e'; c.fill(pp([P(-6,14.6,-250),P(14.6,14.6,-250),P(14.6,-6,-250),P(11,-6,-250),P(11,11,-250),P(-6,11,-250)])); c.fillStyle='#7a5594'; c.fill(pp([P(-6,14.6,-250),P(14.6,14.6,-250),P(14.6,-6,-250),P(14.6,-6,-256),P(14.6,14.6,-256),P(-6,14.6,-256)]));
  c.strokeStyle='rgba(42,18,64,.6)'; c.lineWidth=2; for(let i=0;i<14;i+=2){ c.beginPath(); c.moveTo(...P(i,12,-250)); c.lineTo(...P(i,14.6,-250)); c.moveTo(...P(12,i,-250)); c.lineTo(...P(14.6,i,-250)); c.stroke(); }
  glow(c,...P(5,13.4,-250),230,'#ff4f8b',.5,.5); glow(c,...P(13.4,6,-250),230,'#ffb65a',.5,.5);
  onL(c,0,12,-14,c=>{ c.save(); c.beginPath(); c.rect(0,0,528,238); c.clip(); bricks(c,528,238,3,cols,'#5e2036'); c.fillStyle='rgba(43,15,70,.3)'; c.fillRect(0,0,528,238);
    // sign board
    c.fillStyle='rgba(20,6,30,.45)'; c.fillRect(24,34,250,62); F(c,pr(18,26,250,60,8),'#3a1748',{lw:3,s:4,l:2}); c.strokeStyle='#ffc928'; c.lineWidth=2; c.stroke(pr(24,32,238,48,5)); neon(c,'LAUNDRY',143,57,42,'#ff4f8b');
    c.fillStyle='#fff'; [[290,40,7],[303,58,5],[288,72,9]].forEach(([x,y,r])=>{ c.strokeStyle='#7fdcff'; c.lineWidth=2.2; c.stroke(pc(x,y,r)); });
    // shop window
    const shop=(x,w)=>{ F(c,pr(x,112,w,96,4),'#ffcf7a',{lw:4,s:0,l:0}); c.save(); c.clip(pr(x,112,w,96,4)); c.fillStyle=lg(c,0,112,0,208,'#ffe9b0','#ffae62'); c.fillRect(x,112,w,96); c.fillStyle='#57c7bd'; c.fillRect(x,176,w,40); for(let i=x+8;i<x+w-30;i+=42) washer(c,i,142,36,['#4fb7f0','#ff8ab0','#8f6ae0','#4fd49a'][Math.floor(i/42)%4]); c.fillStyle='rgba(255,255,255,.25)'; c.fill(pp([[x+w*.2,112],[x+w*.38,112],[x+w*.2,208],[x+w*.02,208]])); c.restore();
      for(let i=0;i<w+16;i+=16){ const q=pr(x-8+i,98,16,24,[0,0,8,8]); c.strokeStyle=OUT; c.lineWidth=4; c.stroke(q); c.fillStyle=(i/16)%2?'#fff0d8':'#ff4f8b'; c.fill(q); c.fillStyle='rgba(43,15,70,.22)'; c.fillRect(x-8+i,112,16,10); } };
    shop(26,240); shop(440,76);
    F(c,pr(330,96,74,142,4),'#1f8c86',{lw:4}); F(c,pr(340,106,54,74,3),'#ffcf7a',{lw:2.5,s:0,l:0}); text(c,'OPEN',367,140,17,'#ff4f8b',{lw:3,out:'#fff'}); F(c,pc(396,196,4),'#ffc928',{lw:2,s:0,l:0});
    c.restore(); });
  onR(c,12,12,-14,c=>{ c.save(); c.beginPath(); c.rect(0,0,528,238); c.clip(); bricks(c,528,238,9,cols,'#4a1a30'); c.fillStyle='rgba(38,12,66,.5)'; c.fillRect(0,0,528,238);
    for(const [x,w] of [[28,130],[190,130],[352,150]]){ F(c,pr(x,64,w,108,5),'#ffcf7a',{lw:4,s:0,l:0}); c.save(); c.clip(pr(x,64,w,108,5)); c.fillStyle=lg(c,0,64,0,172,'#ffdf9a','#ff9a5a'); c.fillRect(x,64,w,108); c.fillStyle='#3fa9a2'; c.fillRect(x,146,w,30); for(let i=x+6;i<x+w-24;i+=41) washer(c,i,106,34,['#4fd49a','#4fb7f0','#ff8ab0'][Math.floor(i/41)%3]); c.fillStyle='rgba(255,255,255,.2)'; c.fill(pp([[x+w*.3,64],[x+w*.5,64],[x+w*.3,172],[x+w*.1,172]])); c.restore(); c.fillStyle=OUT; c.fillRect(x+w/2-2,64,4,108); F(c,pr(x-6,172,w+12,9,2),'#c9b2a0',{lw:3,s:3}); }
    c.restore(); });
  // floor slab
  onL(c,0,12,0,c=>{ c.fillStyle='#8a4a2a'; c.fillRect(0,0,528,16); c.fillStyle='#c9743a'; c.fillRect(0,0,528,9); c.fillStyle='#ffd58a'; c.fillRect(0,0,528,2.5); for(let i=30;i<528;i+=66){ c.fillStyle='rgba(60,10,50,.4)'; c.fillRect(i,2,2,14); } c.fillStyle='rgba(30,6,36,.55)'; c.fillRect(0,16,528,7); });
  onR(c,12,12,0,c=>{ c.fillStyle='#5e2a2a'; c.fillRect(0,0,528,16); c.fillStyle='#8f4a30'; c.fillRect(0,0,528,9); c.fillStyle='#e0a060'; c.fillRect(0,0,528,2); for(let i=40;i<528;i+=66){ c.fillStyle='rgba(40,6,40,.4)'; c.fillRect(i,2,2,14); } c.fillStyle='rgba(30,6,36,.55)'; c.fillRect(0,16,528,7); });
  c.save(); c.strokeStyle=OUT; c.lineWidth=5; c.lineJoin='round'; c.beginPath(); c.moveTo(...P(0,12,-250)); c.lineTo(...P(0,12)); c.lineTo(...P(12,12)); c.lineTo(...P(12,0)); c.lineTo(...P(12,0,-250)); c.stroke(); c.lineWidth=4; c.beginPath(); c.moveTo(...P(12,12)); c.lineTo(...P(12,12,-250)); c.stroke(); c.restore();
}
// ---------------------------------------------------------------- room shell
function floor(c){
  onT(c,0,0,0,c=>{ const r=rng(12), cols=['#eba64a','#e59c41','#f0b058','#dd9239','#e8a146']; c.fillStyle='#e59c41'; c.fillRect(0,0,528,528); const bw=26.4;
    for(let j=0;j<20;j++){ let x=-r()*120; while(x<528){ const L=110+r()*110, y=j*bw, k=cols[Math.floor(r()*5)]; c.fillStyle=k; c.fillRect(x,y,L,bw); c.fillStyle='rgba(255,236,180,.42)'; c.fillRect(x,y+1.2,L,1.8); c.fillStyle='rgba(120,50,20,.55)'; c.fillRect(x,y+bw-1.7,L,1.7); c.fillRect(x+L-1.6,y,1.6,bw);
        c.strokeStyle='rgba(150,75,25,.22)'; c.lineWidth=1.3; for(let q=0;q<2;q++){ const gy=y+6+r()*(bw-12), gx=x+r()*L*.6; c.beginPath(); c.moveTo(gx,gy); c.bezierCurveTo(gx+15,gy-3,gx+30,gy+3,gx+30+r()*30,gy); c.stroke(); } if(r()<.18){ c.beginPath(); c.ellipse(x+L*.5,y+bw/2,6,3,0,0,TAU); c.stroke(); }
        c.fillStyle='rgba(110,45,20,.6)'; c.fillRect(x+4,y+5,2,2); c.fillRect(x+4,y+bw-8,2,2); x+=L; } }
    // light and shade over the whole floor
    c.fillStyle=(()=>{ const g=c.createRadialGradient(250,240,40,264,264,400); g.addColorStop(0,'rgba(255,240,180,.4)'); g.addColorStop(.45,'rgba(255,220,150,.08)'); g.addColorStop(.75,'rgba(150,40,70,.18)'); g.addColorStop(1,'rgba(80,16,80,.5)'); return g; })(); c.fillRect(0,0,528,528);
    c.fillStyle=lg(c,0,0,46,0,'rgba(70,10,50,.5)','rgba(70,10,50,0)'); c.fillRect(0,0,46,528); c.fillStyle=lg(c,0,0,0,40,'rgba(70,10,50,.45)','rgba(70,10,50,0)'); c.fillRect(0,0,528,40);
    // dusk light through the window
    c.save(); c.globalCompositeOperation='lighter'; for(let i=0;i<3;i++){ const a=96+i*80; c.fillStyle=lg(c,0,10,0,215,'rgba(255,90,150,.34)','rgba(255,150,90,.05)'); c.fill(pp([[a,26],[a+70,26],[a+112,215],[a+42,215]],3)); } c.restore(); });
}
function wallBase(c){
  // brick wall, in shade
  onR(c,0,12,H,c=>{ bricks(c,528,H,21,['#d9503f','#d14b3c','#e05a45','#c44437','#b53c36','#e8694c'],'#8f2f35'); c.fillStyle='rgba(74,16,84,.2)'; c.fillRect(0,0,528,H); c.fillStyle=lg(c,0,0,528,0,'rgba(255,190,110,.2)','rgba(255,190,110,0)','rgba(50,10,70,.34)'); c.fillRect(0,0,528,H); c.fillStyle=lg(c,0,0,0,H,'rgba(50,10,70,.32)','rgba(50,10,70,0)','rgba(50,10,70,.1)'); c.fillRect(0,0,528,H);
    c.fillStyle='#6b2f3a'; c.fillRect(0,H-13,528,13); c.fillStyle='#a34d48'; c.fillRect(0,H-13,528,3); });
  // teal plaster with a worn patch
  onL(c,0,0,H,c=>{ c.fillStyle=lg(c,0,0,0,H,'#1b8f8c','#25ada3','#2bb8aa'); c.fillRect(0,0,528,H); const r=rng(4); for(let i=0;i<70;i++){ c.strokeStyle=r()<.5?'rgba(255,255,255,.07)':'rgba(10,60,80,.08)'; c.lineWidth=3+r()*5; c.lineCap='round'; const x=r()*528,y=r()*H; c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+18,y-8,x+30+r()*26,y+4); c.stroke(); }
    const patch=(d,x,y)=>{ c.save(); c.translate(x,y); const p=sv(d); c.strokeStyle='#127a78'; c.lineWidth=5; c.stroke(p); c.save(); c.clip(p); c.translate(-30,-22); bricks(c,140,100,8,['#d9503f','#e05a45','#c44437'],'#8f2f35'); c.fillStyle='rgba(60,10,60,.18)'; c.fillRect(0,0,140,100); c.restore(); c.strokeStyle='#8fe0d2'; c.lineWidth=1.8; c.stroke(p); c.restore(); };
    patch('M0 0 L18 -7 L30 2 L46 -2 L55 12 L48 24 L30 30 L12 24 L4 14Z',18,92); patch('M0 0 L14 -10 L34 -6 L40 6 L30 14 L10 13Z',474,8);
    c.strokeStyle='#127a78'; c.lineWidth=2; for(const d of ['M73 104 l10 8 l4 12 l9 7','M470 20 l-8 10 l3 9','M340 130 l-6 8 l4 9 l-3 8']) c.stroke(sv(d));
    c.fillStyle=lg(c,0,0,150,0,'rgba(20,20,80,.38)','rgba(20,20,80,0)'); c.fillRect(0,0,150,H); c.fillStyle=lg(c,0,0,0,60,'rgba(20,20,80,.26)','rgba(20,20,80,0)'); c.fillRect(0,0,528,60);
    c.fillStyle='#0f6f70'; c.fillRect(0,H-15,528,15); c.fillStyle='#5cd3c4'; c.fillRect(0,H-15,528,3); c.fillStyle='rgba(20,10,60,.25)'; c.fillRect(0,H-5,528,5); });
  // cut wall tops and ends
  const cap=(pts,col)=>{ c.fillStyle=col; c.fill(pp(pts)); c.strokeStyle=OUT; c.lineWidth=3.5; c.lineJoin='round'; c.stroke(pp(pts)); }, w=.42;
  cap([P(-w,12,H),P(0,12,H),P(0,12,-14),P(-w,12,-14)],'#8a4a7c'); cap([P(12,-w,H),P(12,0,H),P(12,0,-14),P(12,-w,-14)],'#4a2560');
  cap([P(0,0,H),P(0,12,H),P(-w,12,H),P(-w,-w,H),P(12,-w,H),P(12,0,H)],'#b583b0'); c.strokeStyle='#f0cfe0'; c.lineWidth=2; c.beginPath(); c.moveTo(...P(-w+.09,11.9,H)); c.lineTo(...P(-w+.09,-w+.09,H)); c.lineTo(...P(11.9,-w+.09,H)); c.stroke();
  c.strokeStyle=OUT; c.lineWidth=3; c.beginPath(); c.moveTo(...P(0,0,H)); c.lineTo(...P(0,0)); c.moveTo(...P(0,12)); c.lineTo(...P(0,0)); c.lineTo(...P(12,0)); c.stroke();
}
function poster(c,x,y,w,h,bg,art,tilt=0){ c.save(); c.translate(x+w/2,y+h/2); c.rotate(tilt); c.translate(-w/2,-h/2); c.fillStyle='rgba(40,6,50,.35)'; c.fillRect(4,5,w,h); F(c,pr(0,0,w,h,1.5),bg,{lw:2,s:0,l:1.4}); c.save(); c.clip(pr(0,0,w,h,1.5)); art(c,w,h); c.fillStyle='rgba(40,6,50,.14)'; c.fill(pp([[w,0],[w,h],[0,h]])); c.restore(); c.fillStyle='rgba(255,240,170,.9)'; for(const [a,b] of [[3,1],[w-3,1]]){ c.save(); c.translate(a,b); c.rotate(a<9?-.6:.6); c.fillRect(-6,-2.6,12,5.2); c.restore(); } c.restore(); }
function sock(c,x,y,s,a,b,flip){ c.save(); c.translate(x,y); c.scale(flip?-s:s,s); const p=sv('M-5 0 L5 0 L5 15 Q6 18 11 20 Q17 24 12 28 Q4 31 -3 26 Q-6 23 -5 15Z'); F(c,p,a,{lw:2.6,s:2.4,l:1.4,in:c=>{ c.fillStyle=b; c.fillRect(-8,0,16,5); c.fillRect(-8,8,16,3); c.fill(pe(12,25,5,6)); }}); c.restore(); }
const pipe=(c,pts,w,col)=>line(c,pts,w,col,{lw:2.8});
function leftArt(c,st){ onR(c,0,12,H,c=>{
  // stairs door
  c.fillStyle='rgba(40,6,50,.35)'; c.fillRect(14,46,72,H-46); F(c,pr(10,42,66,H-42,[4,4,0,0]),'#7a3a4a',{lw:3,s:3}); F(c,pr(16,48,54,H-48,[2,2,0,0]),'#ffb52e',{lw:2.4,s:5,l:2.5}); F(c,pr(23,56,40,34,3),'#6b3560',{lw:2.2,s:0,l:0}); c.fillStyle='rgba(255,220,150,.55)'; c.fill(pp([[28,58],[42,58],[30,88],[25,88]])); c.strokeStyle='rgba(168,90,10,.7)'; c.lineWidth=2.4; c.stroke(pr(23,100,40,54,3)); F(c,pc(62,112,4.4),'#e6ebf7',{lw:2,s:1.4,l:1}); c.save(); c.translate(40,124); c.rotate(-.12); F(c,pr(-17,-11,34,22,2),'#fff4dc',{lw:1.8,s:0,l:0}); text(c,'BE LOUD',0,-3.4,7.6,'#ff4f8b',{lw:0}); text(c,'below: laundry',0,5,4.6,'#5b3b78',{lw:0}); c.restore();
  F(c,pr(22,25,42,13,3),'#1f7a4a',{lw:2.4,s:0,l:1.6}); text(c,'STAIRS',43,32,8.6,'#d8ffe6',{lw:0});
  // pipes that feed the machines downstairs
  pipe(c,[[96,12],[520,12]],9,'#c98a5a'); pipe(c,[[404,26],[520,26]],6,'#8fa3b8'); pipe(c,[[424,14],[424,108],[438,116],[438,124]],8,'#c98a5a'); for(const x of [130,214,300,380,470]){ F(c,pr(x-3.5,4,7,16,1.5),'#7a4a5a',{lw:2,s:0,l:1}); } for(const [x,y,w,h] of [[417,8,14,10],[418,92,12,8],[432,117,12,8]]) F(c,pr(x,y,w,h,2),'#e0a878',{lw:2,s:2,l:1});
  pipe(c,[[424,62],[410,62]],5,'#8fa3b8'); const wh=pc(404,62,9); c.strokeStyle=OUT; c.lineWidth=8; c.stroke(wh); c.strokeStyle='#ff5340'; c.lineWidth=3.6; c.stroke(wh); c.beginPath(); c.moveTo(395,62); c.lineTo(413,62); c.moveTo(404,53); c.lineTo(404,71); c.lineWidth=2.6; c.stroke(); F(c,pc(404,62,3),'#ffc928',{lw:1.6,s:0,l:0});
  pipe(c,[[96,12],[96,2]],9,'#c98a5a'); 
  // foam tiles behind the console
  for(let i=0;i<5;i++) for(let j=0;j<3;j++){ const x=92+i*25,y=34+j*25,k=(i+j)%2; F(c,pr(x,y,24,24,2),k?'#5b3b8c':'#463072',{lw:1.6,s:0,l:0}); for(let q=0;q<4;q++){ c.fillStyle='rgba(255,220,255,.2)'; if(k) c.fillRect(x+1,y+1+q*6,22,2); else c.fillRect(x+1+q*6,y+1,2,22); c.fillStyle='rgba(20,4,40,.4)'; if(k) c.fillRect(x+1,y+4+q*6,22,2); else c.fillRect(x+4+q*6,y+1,2,22); } }
  // posters
  poster(c,226,30,44,60,'#ffc928',(c,w,h)=>{ c.fillStyle='#ff5340'; for(let i=0;i<12;i+=2) { c.beginPath(); c.moveTo(w/2,h*.56); c.arc(w/2,h*.56,80,i*TAU/12,(i+1)*TAU/12); c.fill(); } sock(c,w/2-3,20,1.05,'#fff','#8f4ae0'); text(c,'SOCK',w/2,9,12,'#fff',{lw:3}); text(c,'RIOT',w/2,h-8,12,'#fff',{lw:3}); },-.05);
  poster(c,352,34,42,56,'#2b1a5a',(c,w,h)=>{ c.fillStyle='#ff4f8b'; c.fill(pc(w/2,26,14)); c.fillStyle='#2b1a5a'; for(let i=0;i<4;i++) c.fillRect(0,27+i*4,w,1.6); c.fillStyle='#35d07f'; c.fill(sv('M0 44 L10 32 L17 40 L27 28 L42 44 L42 60 L0 60Z')); text(c,'NEON',w/2,8,9,'#ffc928',{lw:2}); text(c,'HAMSTER',w/2,h-6,8.4,'#fff',{lw:2}); },.06);
  // cork board over the desk
  c.fillStyle='rgba(40,6,50,.35)'; c.fillRect(284,44,58,52); F(c,pr(278,38,58,50,2),'#8a4a2a',{lw:2.4,s:0,l:1.6}); F(c,pr(282,42,50,42,1),'#d9a066',{lw:1.2,s:0,l:0}); const nt=(x,y,w,h,k,a)=>{ c.save(); c.translate(x,y); c.rotate(a); c.fillStyle='rgba(60,20,20,.35)'; c.fillRect(1.6,2,w,h); c.fillStyle=k; c.fillRect(0,0,w,h); c.fillStyle='rgba(60,20,80,.5)'; for(let i=4;i<h-2;i+=3.4) c.fillRect(2,i,w-4-(i%2)*4,1.2); c.fillStyle='#ff3b50'; c.fill(pc(w/2,1,1.9)); c.restore(); }; nt(285,46,13,15,'#fff',-.08); nt(301,45,12,12,'#ffe25a',.1); nt(316,47,12,17,'#ffb0d0',.05); nt(287,65,15,13,'#b8f0d0',.07); nt(305,62,10,16,'#fff',-.1); nt(318,68,11,12,'#9fdcff',-.05);
  // shelf with small treasures
  }); }
function rightArt(c,st){ onL(c,0,0,H,c=>{
  // clock made from a washer door
  F(c,pc(48,56,17),'#d8dcec',{lw:2.8,s:4}); F(c,pc(48,56,12),'#fff8e4',{lw:2,s:0,l:0}); line(c,[[48,56],[48,48]],1.8,OUT,{lw:0}); line(c,[[48,56],[54,60]],1.8,OUT,{lw:0}); c.fillStyle='#ff4f8b'; c.fill(pc(48,56,2));
  // bulbs on a string along the top
  c.strokeStyle=OUT; c.lineWidth=2.4; const pts=[14,128,242,356,470,522]; c.beginPath(); for(let i=0;i<5;i++){ const a=pts[i],b=pts[i+1]; c.moveTo(a,5); c.quadraticCurveTo((a+b)/2,i===4?14:31,b,5); } c.stroke();
  for(let i=0;i<5;i++) for(let q=1;q<(i===4?3:6);q++){ const a=pts[i],b=pts[i+1],t=q/(i===4?3:6),x=lerp(a,b,t),y=5+(i===4?9:26)*2*t*(1-t)+1; const k=['#ffd84a','#ff7fb0','#7fe8c8','#ff9a5c'][(q+i)%4]; F(c,pr(x-2.4,y,4.8,4,1),'#5b3b78',{lw:1.4,s:0,l:0}); F(c,pe(x,y+8,4,5),k,{lw:1.8,s:0,l:1.6}); glow(c,x,y+8,17,k,.55); }
  // radiator with something drying on it
  c.fillStyle='rgba(20,20,70,.3)'; c.fillRect(284,H-44,72,38); for(let i=0;i<7;i++) F(c,pr(280+i*9.6,H-48,8.6,38,3),'#f2e3cf',{lw:2,s:2,l:1.4}); pipe(c,[[352,H-16],[362,H-16],[362,H-2]],4,'#c98a5a'); sock(c,299,H-51,.95,'#ff5340','#fff4dc'); sock(c,322,H-51,.95,'#ffc928','#8f4ae0');
  // frames for number ones
  const n=Math.min(8,st.number1s||0); for(let i=0;i<8;i++){ const x=364+(i%4)*40, y=38+(i>>2)*40; if(i<n){ c.fillStyle='rgba(20,20,70,.35)'; c.fillRect(x+3,y+4,35,36); F(c,pr(x,y,35,35,2.5),['#5b2a4a','#3a2466'][i%2],{lw:2.2,s:2,l:1.6}); F(c,pc(x+17.5,y+15.5,12.4),'#ffc21a',{lw:1.6,s:3,l:1.6}); c.strokeStyle='rgba(168,95,0,.65)'; c.lineWidth=1; for(const r of [10,8]){ c.beginPath(); c.arc(x+17.5,y+15.5,r,0,TAU); c.stroke(); } c.fillStyle='rgba(255,255,255,.6)'; for(const a of [-2.6,.55]){ c.beginPath(); c.moveTo(x+17.5,y+15.5); c.arc(x+17.5,y+15.5,11.6,a,a+.45); c.fill(); } F(c,pc(x+17.5,y+15.5,4.2),'#ff4f8b',{lw:1.2,s:0,l:0}); c.fillStyle='#fff0c0'; c.fill(pr(x+10.5,y+29.4,14,3,1)); }
    else { c.save(); c.setLineDash([4,3.4]); c.strokeStyle='rgba(8,70,82,.5)'; c.lineWidth=1.8; c.stroke(pr(x+3,y+3,28,28,2)); c.restore(); c.fillStyle='rgba(8,70,82,.65)'; c.fill(pc(x+17,y+5,1.8)); } }
  if(!n){ c.save(); c.translate(443,76); c.rotate(-.04); c.fillStyle='rgba(20,20,70,.3)'; c.fillRect(-43,-9,90,22); F(c,pr(-46,-12,90,22,2),'#fff4dc',{lw:2,s:0,l:0}); text(c,'SAVED FOR GOLD',-1,-1,10.4,'#e08a00',{lw:0}); c.restore(); }
  }); }
const WIN={u:92,v:34,w:232,h:88};
function windowBack(c){ onL(c,0,0,H,c=>{ const {u,v,w,h}=WIN; c.save(); c.beginPath(); c.rect(u,v,w,h); c.clip(); c.fillStyle=lg(c,0,v,0,v+h,'#3b1a66','#8f3a88','#ff7a6a','#ffb55e'); c.fillRect(u,v,w,h); const r=rng(31); for(let x=u-10;x<u+w;){ const bw=18+r()*24, y=v+22+r()*34; c.fillStyle='#43205e'; c.fillRect(x,y,bw,90); c.fillStyle='#6a3080'; c.fillRect(x,y,2,90); for(let yy=y+6;yy<v+h;yy+=9) for(let xx=x+5;xx<x+bw-5;xx+=7) if(r()<.4){ c.fillStyle='rgba(255,210,110,.85)'; c.fillRect(xx,yy,3.4,4.4); } x+=bw+r()*5; }
  // the sign on the shop across the street
  c.fillStyle='#24103a'; c.fillRect(u+36,v+8,158,60); c.fillStyle='#4a2560'; c.fillRect(u+36,v+8,158,3); c.strokeStyle='#ffc928'; c.lineWidth=1.8; c.stroke(pr(u+43,v+14,144,34,5)); neon(c,'LAUNDRY',u+115,v+32,27,'#ff4f8b'); c.restore(); }); }
function windowFront(c){ onL(c,0,0,H,c=>{ const {u,v,w,h}=WIN; c.save(); c.fillStyle='rgba(255,255,255,.13)'; c.save(); c.beginPath(); c.rect(u,v,w,h); c.clip(); for(const x of [20,98,176]){ c.fill(pp([[u+x,v],[u+x+24,v],[u+x-10,v+h],[u+x-34,v+h]])); c.fill(pp([[u+x+32,v],[u+x+38,v],[u+x+4,v+h],[u+x-2,v+h]])); } c.fillStyle='rgba(30,10,60,.35)'; c.fillRect(u,v,w,6); c.fillRect(u,v,5,h); c.restore();
  // rail of the fire escape
  const fr=(x,y,a,b)=>F(c,pr(x,y,a,b,2),'#ffe9c4',{lw:2.6,s:2,l:1.6}); const p=new Path2D(); p.rect(u-8,v-8,w+16,h+14); p.rect(u,v,w,h); c.strokeStyle=OUT; c.lineWidth=5; c.stroke(p); c.fillStyle='#ffe9c4'; c.fill(p,'evenodd'); c.fillStyle='rgba(120,50,90,.35)'; c.fillRect(u-8,v+h+2,w+16,4); c.fillRect(u+w+5,v-8,3,h+14); fr(u+75,v+1,5,h-2); fr(u+152,v+1,5,h-2);
  F(c,pr(u-14,v+h+5,w+28,8,2),'#ffd9a0',{lw:2.8,s:3,l:2});
  // things on the sill
  F(c,pr(u+12,v+h-8,11,12,1.5),'#d9503f',{lw:2,s:3,l:1.4}); for(const [a,b,q] of [[-6,-9,-.6],[0,-14,0],[6,-9,.6]]) F(c,pe(u+17.5+a,v+h-8+b*.7,3.4,7,q),'#35d07f',{lw:1.8,s:1.6,l:1}); F(c,pr(u+212,v+h-6,10,10,[1,1,3,3]),'#fff',{lw:2,s:2,l:0}); c.strokeStyle=OUT; c.lineWidth=2; c.beginPath(); c.arc(u+224,v+h-1,3,-1.4,1.4); c.stroke(); c.fillStyle='#ff4f8b'; c.fillRect(u+212,v+h-3,10,2.6); c.restore(); }); }

// ---------------------------------------------------------------- floor dressing
const CABLES = { // grid points, ending at the back of the console
  drums:[[2.4,4.6],[2.2,5.3],[2.5,6.4],[1.9,7.1],[1.4,7.6]], keys:[[3.4,7.6],[2.9,8.3],[2.2,8.1],[1.4,8.2]], vocals:[[7.0,6.3],[6.2,6.9],[5.2,6.6],[4.7,8.2],[3.5,9.0],[2.6,8.9],[1.4,8.7]],
  backing:[[6.4,8.2],[5.7,8.9],[4.9,8.6],[4.0,9.7],[2.7,9.4],[1.4,9.1]], guitar:[[6.3,3.4],[5.7,4.6],[5.5,5.8],[4.6,6.2],[4.4,8.6],[3.2,8.6],[1.4,8.45]], bass:[[3.9,5.8],[3.2,6.3],[2.6,7.5],[1.9,7.7],[1.4,7.9]],
  decks:[[8.2,3.2],[7.7,4.4],[6.6,4.9],[5.6,6.4],[4.9,8.9],[3.0,9.8],[1.4,9.5]], horn:[[8.3,4.9],[7.6,5.2],[7.0,7.2],[5.7,7.5],[4.6,9.2],[2.4,9.8],[1.4,9.8]], desk:[[1.4,5.4],[1.7,6.1],[1.5,6.8],[1.2,7.4]] };
const CCOL = {drums:'#ff5340',keys:'#35d07f',vocals:'#ff4f8b',backing:'#ffc928',guitar:'#36b6ff',bass:'#c04ff0',decks:'#7fe8c8',horn:'#ff9a3c',desk:'#e6ebf7'};
const ROUTE = {}; // smooth cable as evenly spaced screen points
for(const k in CABLES){ const g=CABLES[k].map(q=>P(...q)), o=[]; for(let i=0;i<g.length-1;i++){ const a=g[Math.max(0,i-1)],b=g[i],d=g[i+1],e=g[Math.min(g.length-1,i+2)]; for(let j=0;j<10;j++){ const t=j/10,f=n=>.5*(2*b[n]+(d[n]-a[n])*t+(2*a[n]-5*b[n]+4*d[n]-e[n])*t*t+(3*b[n]-a[n]-3*d[n]+e[n])*t*t*t); o.push([f(0),f(1)]); } } o.push(g[g.length-1]);
  let L=0; const acc=[0]; for(let i=1;i<o.length;i++) acc.push(L+=Math.hypot(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1])); ROUTE[k]={pts:o,acc,len:L}; }
function along(rt,d){ const a=rt.acc; d=clamp(d,0,rt.len); let i=1; while(i<a.length-1&&a[i]<d) i++; const t=(d-a[i-1])/((a[i]-a[i-1])||1), p=rt.pts; return [lerp(p[i-1][0],p[i][0],t),lerp(p[i-1][1],p[i][1],t)]; }
function rug(c){ onT(c,6.25,6.0,0,c=>{ const C=(r,k)=>{ c.fillStyle=k; c.beginPath(); c.arc(0,0,r,0,TAU); c.fill(); }; c.save(); c.translate(4,5); C(112,'rgba(70,14,50,.32)'); c.restore();
    c.strokeStyle='#ffe0a0'; c.lineWidth=2.4; for(let i=0;i<72;i++){ const a=i*TAU/72; c.beginPath(); c.moveTo(Math.cos(a)*104,Math.sin(a)*104); c.lineTo(Math.cos(a+.02)*114,Math.sin(a+.02)*114); c.stroke(); }
    C(108,OUT); C(105,'#6d2f8a'); C(96,'#ffc928'); C(91,'#d63a6e'); C(68,'#ffb35c'); C(64,'#6d2f8a'); c.fillStyle='#ffc928'; for(let i=0;i<14;i++){ const a=i*TAU/14; c.save(); c.rotate(a); c.fill(pp([[79.5,-7],[87,0],[79.5,7],[72,0]])); c.restore(); }
    c.fillStyle='#8a45a8'; c.fill(starP(0,0,60,9,.62)); c.fillStyle='#22b0a2'; c.fill(starP(0,0,46,9,.66)); C(22,'#ffc928'); C(17,'#d63a6e'); c.fillStyle='#ffe9c4'; c.fill(starP(0,0,13));
    c.save(); c.beginPath(); c.arc(0,0,105,0,TAU); c.clip(); c.strokeStyle='rgba(40,6,60,.13)'; c.lineWidth=1.4; for(let i=-105;i<105;i+=5){ c.beginPath(); c.moveTo(-105,i); c.lineTo(105,i); c.stroke(); } c.fillStyle=lg(c,-90,-90,90,90,'rgba(255,240,190,.24)','rgba(255,240,190,0)','rgba(50,8,70,.28)'); c.fillRect(-110,-110,220,220); c.restore(); }); }
function cup(c,x,y,k='#fff'){ oval(c,x,y,5,.14); cyl(c,x,y,5,9,k,{lw:2,top:'#6b3a20',rimw:1.6}); c.save(); c.strokeStyle=OUT; c.lineWidth=2; c.beginPath(); c.arc(x+6.5,y-4.5,3,-1.5,1.5); c.stroke(); c.restore(); }
function ball(c,x,y,r=6){ oval(c,x,y+r*.4,r,.12); F(c,pp([[x-r,y-r*.5],[x-r*.2,y-r],[x+r*.8,y-r*.7],[x+r,y+r*.2],[x+r*.3,y+r*.8],[x-r*.7,y+r*.5]],2),'#fff6e6',{lw:2,s:2.4,l:0}); c.save(); c.strokeStyle='rgba(60,20,80,.45)'; c.lineWidth=1.2; c.stroke(sv(`M${x-r*.5} ${y-r*.3} l${r*.6} ${r*.2} l${r*.4} ${-r*.4} M${x} ${y+r*.4} l${r*.4} ${-r*.4}`)); c.restore(); }
function paper(c,gx,gy,rot,k='#fff6e6',n=5){ onT(c,gx,gy,0,c=>{ c.rotate(rot); c.fillStyle='rgba(70,14,50,.25)'; c.fillRect(-9,-12,21,28); c.fillStyle=k; c.fillRect(-11,-14,21,28); c.strokeStyle=OUT; c.lineWidth=1.6; c.strokeRect(-11,-14,21,28); c.fillStyle='rgba(91,59,120,.6)'; for(let i=0;i<n;i++) c.fillRect(-8,-10+i*4.6,15-(i%3)*3,1.8); }); }
function xmark(c,gx,gy,k){ onT(c,gx,gy,0,c=>{ c.save(); c.rotate(.785); c.fillStyle='rgba(70,14,50,.25)'; c.fillRect(-12,-2,26,6); c.fillRect(-2,-12,6,26); c.fillStyle=k; c.fillRect(-13,-3,26,6); c.fillRect(-3,-13,6,26); c.restore(); }); }
const FURN = {sofa:[9.45,.3,2.45,1.25], arcade:[10.95,2.65,.95,1.25], beanbag:[6.55,9.05,1.3,1.3], hottub:[8.1,6.75,2.4,2.4]};
function decals(c,st){
  rug(c); const it=st.items||{};
  // cables with a few spare loops
  const loop=(pts,k)=>{ c.save(); c.lineCap=c.lineJoin='round'; const path=()=>{ c.beginPath(); pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])); c.stroke(); }; c.translate(1.5,2.5); c.strokeStyle='rgba(70,14,50,.3)'; c.lineWidth=5.6; path(); c.translate(-1.5,-2.5); c.strokeStyle=OUT; c.lineWidth=5.4; path(); c.strokeStyle=dk(k,.32); c.lineWidth=2.8; path(); c.translate(-.6,-.8); c.strokeStyle=rgba(lit(k,.2),.9); c.lineWidth=1.1; path(); c.restore(); };
  const coil=(gx,gy,r,n,k)=>{ const [x,y]=P(gx,gy), o=[]; for(let i=0;i<=n*20;i++){ const a=i*TAU/20,q=r*(1-.25*Math.sin(i*.31)); o.push([x+Math.cos(a)*q+i*.08,y+Math.sin(a)*q*.5]); } loop(o,k); };
  for(const k of ['decks','horn','guitar','backing','vocals','bass','drums','keys','desk']) loop(ROUTE[k].pts,CCOL[k]);
  coil(3.3,9.75,15,2.7,'#ff4f8b'); coil(5.35,3.05,13,2.4,'#36b6ff'); coil(2.35,7.05,10,2.2,'#ffc928');
  xmark(c,6.5,6.1,'#ff4f8b'); xmark(c,6.0,8.05,'#ffc928'); xmark(c,8.55,4.75,'#35d07f'); xmark(c,6.6,3.35,'#fff');
  paper(c,7.35,6.9,.35); paper(c,3.0,5.75,-.5,'#fff6e6'); paper(c,1.9,3.55,.9,'#ffe9a0'); paper(c,8.95,3.95,-.3);
  // practice corner mat
  onT(c,10.05,5.55,0,c=>{ c.fillStyle='rgba(70,14,50,.3)'; c.fill(pr(4,5,62,56,8)); F(c,pr(0,0,62,56,8),'#22b0a2',{lw:2.6,s:4,l:2.5}); c.strokeStyle='#8ff0dc'; c.lineWidth=2; c.setLineDash([5,4]); c.stroke(pr(6,6,50,44,5)); c.setLineDash([]); c.fillStyle='rgba(255,255,255,.35)'; c.fill(starP(31,28,14)); });
  // door mat
  onT(c,.3,10.35,0,c=>{ c.fillStyle='rgba(70,14,50,.3)'; c.fillRect(3,4,34,58); F(c,pr(0,0,34,58,2),'#9a5a34',{lw:2.4,s:3,l:2}); c.save(); c.translate(17,29); c.rotate(Math.PI/2); text(c,'SHOES',0,0,13,'#ffd58a',{lw:0}); c.restore(); });
  // taped outlines where furniture will go
  for(const k in FURN) if(!it[k]){ const [x,y,w,d]=FURN[k]; onT(c,x,y,0,c=>{ c.save(); c.setLineDash([12,8]); c.lineWidth=4.4; c.strokeStyle='rgba(255,246,214,.6)'; const p=k==='hottub'||k==='beanbag'?pc(w*22,d*22,w*22):pr(0,0,w*44,d*44,5); c.stroke(p); c.restore(); c.save(); c.translate(w*22,d*22); c.rotate(-.785); c.scale(1,1); c.globalAlpha=.7; text(c,'?',0,0,26,'#fff6d6',{lw:0}); c.restore(); }); }
  // contact shadows
  shadow(c,2.15,2.05,2.95,2.85); shadow(c,.35,4.2,1,2); shadow(c,.35,7.3,1.15,3); shadow(c,3.0,.4,1.05,.75); shadow(c,4.35,.35,1.15,.85); shadow(c,7.25,2.5,2.35,.85); shadow(c,3.55,6.3,.6,2.05,.13);
  if(it.sofa) shadow(c,...FURN.sofa); if(it.arcade) shadow(c,...FURN.arcade); if(it.beanbag) oval(c,...P(7.2,9.75),46); if(it.hottub) oval(c,...P(9.3,8),86,.2);
  shadow(c,.5,.5,1,1,.12); shadow(c,.55,3.0,.8,.8,.12);
  // little things on the floor (always flat or low, people walk past them)
  const [bx,by]=P(.75,2.35); c.fillStyle='rgba(120,220,255,.6)'; c.fill(pe(bx+4,by+4,22,9)); c.fillStyle='rgba(255,255,255,.5)'; c.fill(pe(bx-6,by+4,5,1.6)); 
  cup(c,...P(7.45,2.75)); cup(c,...P(4.75,9.15),'#36b6ff'); cup(c,...P(9.75,1.95),'#ffc928'); cup(c,...P(2.75,6.35),'#ff7fb0'); ball(c,...P(2.0,4.35)); ball(c,...P(2.35,6.0),5); ball(c,...P(1.55,3.85),5); ball(c,...P(1.6,6.55),5.5);
  // pizza box
  onT(c,8.55,10.0,0,c=>{ c.fillStyle='rgba(70,14,50,.3)'; c.fillRect(3,4,46,46); }); box(c,8.55,10.0,0,1.05,1.05,5,'#f2dcb4',{r:2,lw:2.4,T:(c,w,h)=>{ c.fillStyle='#ff5340'; c.fill(pc(w/2,h/2,14)); c.fillStyle='#fff'; c.fill(pp([[w/2-7,h/2-6],[w/2+7,h/2-6],[w/2,h/2+9]])); }});
  // drum sticks and picks
  line(c,[P(5.35,4.05),P(5.95,4.3)],2.6,'#ffdc9c',{lw:1.8}); line(c,[P(5.45,4.3),P(5.9,3.85)],2.6,'#ffdc9c',{lw:1.8});
}

// ---------------------------------------------------------------- instruments. tier 0..3 grows with the item level
const tier = l => l>=20?3:l>=10?2:l>=5?1:0;
const led = (c,x,y,k,r=1.8) => { c.fillStyle=k; c.fill(pc(x,y,r)); c.fillStyle='rgba(255,255,255,.7)'; c.fill(pc(x-r*.3,y-r*.3,r*.4)); };
const gem = (c,x,y,r=4) => { spark(c,x,y,r*1.6,'rgba(255,255,255,.95)'); };
function cymbal(c,x,y,rx,tilt,base,k='#ffc928',old){ line(c,[[x,y],[x,base]],2.8,'#cfd6e8',{lw:2}); line(c,[[x,base-12],[x-10,base]],2.4,'#cfd6e8',{lw:1.8,hi:0}); line(c,[[x,base-12],[x+10,base+1]],2.4,'#cfd6e8',{lw:1.8,hi:0}); c.save(); c.translate(x,y); c.rotate(tilt); F(c,pe(0,0,rx,rx*.34),k,{lw:2.6,s:3,l:2.2}); c.strokeStyle='rgba(150,80,0,.5)'; c.lineWidth=1.2; for(const q of [.72,.45]){ c.beginPath(); c.ellipse(0,0,rx*q,rx*.34*q,0,0,TAU); c.stroke(); } if(old){ c.fillStyle=OUT; c.fill(pp([[rx*.6,rx*.12],[rx*1.02,rx*.02],[rx*.8,rx*.3]])); } F(c,pe(0,-2,5,3),lit(k,.2),{lw:1.6,s:1,l:.8}); c.restore(); }
const KIT=[{a:'#e8564a',h:'#d8dcec',cy:'#e0b040'},{a:'#1fb8a8',h:'#f2f4ff',cy:'#ffc928'},{a:'#9a4af0',h:'#ffd84a',cy:'#ffd23c'},{a:'#ffbe1a',h:'#fff',cy:'#ffe066'}];
function drum(c,x,y,rx,h,k,tr,legs){ if(legs) for(const [a,b] of [[-rx+2,4],[rx-2,4],[0,rx*.5+4]]) line(c,[[x+a,y-h*.5],[x+a,y+b]],2.4,'#cfd6e8',{lw:1.8,hi:0}); cyl(c,x,y,rx,h,k.a,{top:'#fff8ea',rim:k.h,rimw:2.6,lw:2.8,body:(c,x,y,rx,ry,h)=>{ c.strokeStyle=k.h; c.lineWidth=2.6; c.beginPath(); c.ellipse(x,y-1.5,rx,ry,0,0,Math.PI); c.stroke(); c.strokeStyle=OUT; c.lineWidth=1; c.beginPath(); c.ellipse(x,y-4,rx,ry,0,0,Math.PI); c.stroke(); for(const q of [-.65,-.1,.5]){ c.fillStyle='#fff'; c.fillRect(x+rx*q-1.4,y-h*.62+Math.sqrt(1-q*q)*ry,2.8,h*.34); } if(tr>1) for(let i=0;i<7;i++) spark(c,x-rx+((i*37)%(rx*2)),y-h+ry+((i*23)%h),2.6,'rgba(255,255,255,.8)'); }}); c.save(); c.strokeStyle='rgba(120,90,140,.35)'; c.lineWidth=1.2; c.stroke(pe(x,y-h,rx*.66,rx*.33)); c.restore(); }
const OBJ = {}; // id -> {box:[x,y,w,h] in world units, back(c,tier,st), front(c,tier,st)}
OBJ.drums = { box:[480,150,330,300], back(c,t){ const g=['#a8653a','#3a4a8c','#5b2a86','#2f1a52'][t];
    box(c,2.2,2.1,0,2.8,2.7,14,{t:t?lit(g,.16):'#c98a4e',l:g,r:dk(g,.4)},{r:3,T:(c,w,d)=>{ c.fillStyle=['#8f3a4a','#e0486a','#ffc928','#ff4f8b'][t]; c.fill(pr(10,8,w-20,d-16,5)); c.fillStyle=['#a84a55','#ff6f8c','#fff0b8','#7a2fb0'][t]; c.fill(pr(16,14,w-32,d-28,4)); if(t>1){ c.fillStyle=['','','#ff8a3c','#ffc928'][t]; for(let i=0;i<4;i++) c.fill(starP([28,w-28,28,w-28][i],[28,28,d-28,d-28][i],9)); } },
      L:(c,w,h)=>{ if(t) for(let i=6;i<w;i+=13) led(c,i,7.5,['','#ffd84a','#ff8ab8','#7fe8ff'][t],2.4); else { c.fillStyle='rgba(60,20,40,.4)'; for(let i=30;i<w;i+=31) c.fillRect(i,0,1.6,h); text(c,'THIS WAY UP',64,7.4,8,'rgba(60,20,40,.6)',{lw:0}); } }, R:(c,w,h)=>{ if(t) for(let i=8;i<w;i+=13) led(c,i,7.5,['','#ffb52e','#e0508a','#4fb7f0'][t],2.4); else { c.fillStyle='rgba(40,10,40,.4)'; for(let i=26;i<w;i+=31) c.fillRect(i,0,1.6,h); } }});
    if(t>2){ const [x,y]=P(2.65,2.5,14); line(c,[[x-46,y+6],[x-46,y-92],[x+46,y-92],[x+46,y+6]],5,'#ff4f8b',{lw:2.6}); line(c,[[x-22,y-92],[x-20,y-78]],2,OUT,{lw:0}); line(c,[[x+22,y-92],[x+20,y-78]],2,OUT,{lw:0}); F(c,pc(x,y-52,34),'#ffc21a',{s:7,l:3}); c.strokeStyle='rgba(168,95,0,.55)'; c.lineWidth=2; for(const r of [27,18]) c.stroke(pc(x,y-52,r)); F(c,pc(x,y-52,9),'#ffe27a',{lw:0,s:3,l:2}); }
    const [x,y]=P(3.0,2.95,14); line(c,[[x,y-14],[x,y]],4,'#cfd6e8',{lw:2}); cyl(c,x,y-14,15,7,['#6b3a56','#ff4f8b','#5b3b9c','#fff'][t],{lw:2.4}); },
  front(c,t,st){ const k=KIT[t], z=14, B=(x,y)=>P(x,y,z);
    { const [x,y]=B(2.75,4.35); cymbal(c,x,y-78,24,-.22,y,k.cy,!t); } { const [x,y]=B(4.0,2.45); cymbal(c,x+6,y-70,28,.2,y,k.cy); } if(t>1){ const [x,y]=B(3.0,4.55); cymbal(c,x-8,y-98,17,-.3,y,'#e6ebf7'); }
    { const [x,y]=B(4.55,3.05); drum(c,x+4,y-7,24,31,k,t,1); }
    { const [x,y]=B(3.55,4.5); line(c,[[x,y-26],[x,y-5]],3,'#cfd6e8',{lw:2}); line(c,[[x,y-10],[x-12,y+1]],2.4,'#cfd6e8',{lw:1.8,hi:0}); line(c,[[x,y-10],[x+12,y+2]],2.4,'#cfd6e8',{lw:1.8,hi:0}); drum(c,x,y-24,20,13,{...k,a:t?lit(k.a,.55):'#f0e2c8'},t); }
    { const [x,y]=B(3.25,4.62); const hx=x-13; line(c,[[hx,y-58],[hx,y+2]],2.6,'#cfd6e8',{lw:2}); line(c,[[hx,y-8],[hx-9,y+3]],2.2,'#cfd6e8',{lw:1.6,hi:0}); line(c,[[hx,y-8],[hx+9,y+4]],2.2,'#cfd6e8',{lw:1.6,hi:0}); F(c,pe(hx,y-45,18,6),dk(k.cy,.15),{lw:2.4,s:2,l:1}); F(c,pe(hx,y-49,18,6),k.cy,{lw:2.4,s:2,l:1.6}); }
    // kick drum lying down, its painted head facing right
    const [x,y]=B(4.72,3.95), r=30, cy=y-r-1; const body=new Path2D(); const m=new DOMMatrix([1,-.5,0,1,x,cy]), bk=new DOMMatrix([1,-.5,0,1,x-34,cy-17]); const f=new Path2D(), b=new Path2D(); f.addPath(pc(0,0,r),m); b.addPath(pc(0,0,r),bk);
    const hull=[]; for(let i=0;i<48;i++){ const a=i*TAU/48, u=Math.cos(a)*r, v=Math.sin(a)*r-u*.5; const front=u*0+(-34*(-.5*Math.cos(a)-Math.sin(a))+0); hull.push([x+u,cy+v],[x+u-34,cy+v-17]); }
    const hp=(pts=>{ pts=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]); const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]), h=q=>{ const o=[]; for(const p of q){ while(o.length>1&&cr(o[o.length-2],o[o.length-1],p)<=0) o.pop(); o.push(p); } o.pop(); return o; }; return pp([...h(pts),...h(pts.reverse())]); })(hull);
    line(c,[[x-22,y-10],[x-30,y+7]],3,'#cfd6e8',{lw:2}); line(c,[[x+18,y-22],[x+30,y-5]],3,'#cfd6e8',{lw:2});
    form(c,hp,k.a,{lw:3,s:0,l:0,in:c=>{ c.fillStyle=lg(c,x-30,cy-50,x+4,cy+34,'rgba(255,250,220,.55)','rgba(255,250,220,0)','rgba(50,8,70,.5)'); c.fillRect(x-90,cy-90,180,180); if(t>1) for(let i=0;i<14;i++) spark(c,x-60+(i*41)%62,cy-50+(i*29)%80,3,'rgba(255,255,255,.75)'); }});
    onto(c,m,c=>{ F(c,pc(0,0,r),k.h,{lw:2.6,s:3,l:2}); F(c,pc(0,0,r-5),['#fff4dc','#fff','#2f1a52','#5b1a7a'][t],{lw:1.6,s:0,l:0}); if(t>2){ c.strokeStyle='#7fe8ff'; c.lineWidth=2.4; c.stroke(pc(0,0,r-8)); } c.fillStyle=['#ff5340','#ff4f8b','#ffc928','#ff4f8b'][t]; c.fill(starP(0,1,20,9,.74)); const ini=((st.band&&(st.band.name||st.band)||'LU')+'').replace(/^the /i,'').trim().charAt(0).toUpperCase()||'L'; text(c,ini,0,2,25,'#fff',{lw:4.5}); if(!t){ c.save(); c.rotate(.7); c.fillStyle='#b9c1dc'; c.fillRect(-6,-25,24,8); c.fillStyle='rgba(42,20,51,.25)'; c.fillRect(-6,-19,24,2); c.restore(); } });
    // rack toms sit on top of the kick
    drum(c,x-49,cy-33,17,17,k,t); drum(c,x-14,cy-31,19,19,k,t); if(t>1) drum(c,x+20,cy-31,17,18,k,t); } };
function onto(c,m,fn){ c.save(); c.transform(m.a,m.b,m.c,m.d,m.e,m.f); fn(c); c.restore(); }
OBJ.keys = { box:[420,340,190,170], front(c,t){ const x0=3.55,y0=6.3,w=.66,d=2.05, z=41, col=['#8f96b8','#e8433c','#3a2a6a','#fff0d0'][t];
    for(const y of [6.65,8.0]){ const a=P(x0+.05,y),b=P(x0+.6,y); line(c,[[a[0],a[1]-z+4],[b[0],b[1]]],4,'#5b4a7a',{lw:2.4}); line(c,[[b[0],b[1]-z+2],[a[0],a[1]]],4,'#6e5b92',{lw:2.4}); } { const a=P(x0+.3,6.65,z*.45),b=P(x0+.3,8.0,z*.45); line(c,[a,b],3,'#5b4a7a',{lw:2.2}); }
    const slab=(z,col,led1,s=1)=>box(c,x0,y0,z,w,d,9,{t:lit(col,.16),l:col,r:dk(col,.3)},{r:4,T:(c,w,h)=>{ c.fillStyle=OUT; c.fill(pr(0,5,15,h-10,2)); c.fillStyle='#fffaf0'; c.fill(pr(1,7,12.6,h-14,1)); c.fillStyle='rgba(42,20,51,.75)'; const n=14,q=(h-14)/n; for(let i=1;i<n;i++) c.fillRect(1,7+i*q-.5,12.6,1.1); for(let i=0;i<n;i++) if(![2,6,9,13].includes(i)) c.fillRect(5.6,7+i*q+q*.62,8.4,q*.7); 
        c.fillStyle='rgba(20,8,40,.75)'; c.fill(pr(18,h*.36,8,h*.26,1.5)); c.fillStyle=led1; c.fill(pr(19.4,h*.375,5.2,h*.23,1)); for(let i=0;i<4;i++){ led(c,21.5,10+i*6.2,['#ffc928','#ff4f8b','#35d07f','#36b6ff'][i],2.1); led(c,21.5,h-9-i*6.2,'#fff',1.8); } },
      R:(c,w,h)=>{ if(!t){ F(c,starP(20,5,4.6),'#ffc928',{lw:1,s:0,l:0}); F(c,pc(60,5,3.6),'#35d07f',{lw:1,s:0,l:0}); c.fillStyle='#b9c1dc'; c.fillRect(36,-1,10,12); } else { c.fillStyle=t>2?'#ffc928':'rgba(255,255,255,.85)'; text(c,['','ZAP 5','ZAP 9000','ZAP GRAND'][t],w*.55,5,7.4,t>2?'#c04ff0':'#fff',{lw:0}); } }});
    slab(z,col,['#7fe8a8','#ffd84a','#ff7fb0','#36b6ff'][t]);
    if(t>1){ for(const y of [6.45,8.2]) line(c,[P(x0+.62,y,z+9),P(x0+.62,y,z+26)],3,'#cfd6e8',{lw:2}); box(c,x0+.42,y0+.12,z+22,.5,d-.24,7,{t:t>2?'#ffd84a':'#7a4af0',l:t>2?'#ffc21a':'#6a3ae0',r:t>2?'#d98a00':'#4a249c'},{r:3,T:(c,w,h)=>{ c.fillStyle='#fffaf0'; c.fill(pr(1,5,9,h-10,1)); c.fillStyle=OUT; for(let i=1;i<13;i++){ c.fillRect(1,5+i*(h-10)/13,9,1); if(i%3) c.fillRect(4,5+i*(h-10)/13-1.6,6,3); } for(let i=0;i<8;i++) led(c,16,8+i*9,['#ff4f8b','#35d07f','#36b6ff','#ffc928'][i%4],2); }}); }
    if(t>2){ const [gx,gy]=P(x0+.62,y0+d+.0,z-6); glow(c,gx+30,gy-30,60,'#ff4f8b',.45); } } };
function micStand(c,x,y,h,t,k,mic=true){ cyl(c,x,y,11,3,['#4a3566','#5b3b78','#ffc21a','#ff4f8b'][t],{lw:2.4}); line(c,[[x,y-3],[x,y-h]],3,['#a9b2d0','#e6ebf7','#ffd84a','#fff'][t],{lw:2.2}); F(c,pr(x-3,y-h*.6,6,7,2),'#4a3566',{lw:1.8,s:0,l:0}); if(!t){ c.save(); c.fillStyle='#b9c1dc'; c.fillRect(x-3.4,y-h*.38,6.8,6); c.restore(); }
    if(t>1){ c.save(); c.lineCap='round'; for(const [q,o] of [['#ff4f8b',0],['#ffc928',3],['#36b6ff',-3]]){ c.strokeStyle=OUT; c.lineWidth=4.6; const p=sv(`M${x+1} ${y-h*.62} C${x+13+o} ${y-h*.55} ${x+3+o} ${y-h*.4} ${x+12+o*1.6} ${y-h*.24}`); c.stroke(p); c.strokeStyle=q; c.lineWidth=2.4; c.stroke(p); } c.restore(); }
    line(c,[[x,y-h],[x-8,y-h-4]],3,'#cfd6e8',{lw:2}); if(mic){ c.save(); c.translate(x-9,y-h-5); c.rotate(-.55); F(c,pr(-3.2,-1,6.4,17,3),k,{lw:2.2,s:2,l:1}); F(c,pc(0,-6,t>2?8:7),['#aeb6cc','#d8dcec','#ffd84a','#ffe27a'][t],{lw:2.2,s:3,l:2}); c.strokeStyle='rgba(42,20,51,.45)'; c.lineWidth=1; c.stroke(sv('M-6 -8 L6 -4 M-6 -4 L6 -8 M0 -13 L0 1')); c.restore(); } }
function wedge(c,gx,gy,t){ const a=P(gx,gy),b=P(gx+.95,gy),k=['#4a3566','#4a3566','#5b2a86','#ffc21a'][t]; const A=P(gx,gy-.3,20),B=P(gx+.95,gy-.3,20),C=P(gx+.95,gy+.35),D=P(gx,gy+.35),E=P(gx+.95,gy-.45); form(c,pp([A,B,E,C,D],3),dk(k,.35),{lw:2.6,s:0,l:0}); form(c,pp([A,B,C,D],3),k,{lw:1.4,s:0,l:1.6}); const m=(u,v)=>[lerp(lerp(A[0],B[0],u),lerp(D[0],C[0],u),v),lerp(lerp(A[1],B[1],u),lerp(D[1],C[1],u),v)]; const [x,y]=m(.5,.5); for(const u of [.3,.7]){ const q=m(u,.5); F(c,pe(q[0],q[1],8,8.6,.5),'#1b1030',{lw:1.6,s:0,l:0}); c.fillStyle='#8f7ab8'; c.fill(pe(q[0],q[1],3.4,3.8,.5)); } }
OBJ.vocals = { box:[600,370,150,150], front(c,t,st,used){ const [x,y]=P(7.05,5.75); micStand(c,x,y,64,t,'#ff4f8b',!used); wedge(c,7.1,6.95,t); if(t>2){ const [a,b]=P(7.05,5.75); c.strokeStyle='#ff8ab8'; c.lineWidth=2.4; c.stroke(pe(a,b,17,8.5)); glow(c,a,b,34,'#ff4f8b',.7,.5); } } };
OBJ.backing = { box:[530,400,110,130], front(c,t,st,used){ const [x,y]=P(6.55,7.7); micStand(c,x,y,58,t,'#1fb8a8',!used); if(t||1){ c.save(); c.translate(x+2,y-24); F(c,pc(0,0,8.5),'#ffb52e',{lw:2,s:2,l:1.4}); c.globalCompositeOperation='source-over'; c.fillStyle='#d8406a'; c.fill(pc(0,0,5)); for(let i=0;i<5;i++) led(c,Math.cos(i*1.26)*7,Math.sin(i*1.26)*7,'#fff',1.5); c.restore(); } if(t>1){ const [a,b]=P(7.0,8.2); micStand(c,a,b,50,t,'#c04ff0'); } } };
const GCOL={guitar:['#c96a3a','#ff5340','#ff4f8b','#ffc21a'],bass:['#7a8a5a','#36b6ff','#8f4ae0','#ffc21a']};
function guitarOnStand(c,x,y,t,kind){ line(c,[[x-10,y+3],[x-1,y-15],[x+10,y+4]],3,'#5b4a7a',{lw:2,hi:0}); c.save(); c.translate(x,y-27); c.rotate(-.1); c.scale(.98,.98); const b=kind==='bass'; guitarShape(c,{body:GCOL[kind][t],bass:b,neck:b?6:5,guard:t>1?'#fff':'#ffe9c4',head:t?undefined:'#d9b88a',deco:c=>{ if(!t){ c.fillStyle='#b9c1dc'; c.save(); c.rotate(.5); c.fillRect(4,8,14,6); c.restore(); } if(t===2) for(const q of [[-9,-6],[10,15],[-8,18],[9,-5]]) spark(c,q[0],q[1],4,'#fff'); if(t>2){ c.fillStyle='#ff4f8b'; c.fill(sv('M-20 12 L4 -8 L-2 6 L16 2 L-6 26 L-1 13Z')); } }}); c.restore(); line(c,[[x-8,y-10],[x+8,y-9]],3,'#5b4a7a',{lw:2,hi:0}); if(t>2) gem(c,x+9,y-34,5); }
function amp(c,gx,gy,z,w,d,h,t,o){ const k=['#7a5a44','#2f8fd0','#6a2fb0','#2f1a52'][t], K=o.col||k; box(c,gx,gy,z,w,d,h,{t:lit(K,.2),l:K,r:dk(K,.4)},{r:4,L:(c,W,H)=>{ const top=o.head?H:H*.24; c.fillStyle=t>2?'#ffc928':'#e9d9c0'; c.fill(pr(3,3,W-6,o.head?H-6:top-1,2)); for(let i=0;i<4;i++){ c.fillStyle=OUT; c.fill(pc(8+i*6.4,3+(o.head?H-6:top-1)/2,2.1)); } led(c,W-8,3+(o.head?H-6:top-1)/2,'#ff3b50',2.4);
      if(!o.head){ const y=top+3,g=H-y-4; c.fillStyle=OUT; c.fill(pr(3,y-1.5,W-6,g+3,3)); c.fillStyle=['#c9a878','#ffe0a0','#ffb0d0','#1b1030'][t]; c.fill(pr(4.6,y,W-9.2,g,2)); c.strokeStyle='rgba(60,20,60,.28)'; c.lineWidth=1; for(let i=-g;i<W;i+=4){ c.beginPath(); c.moveTo(i,y); c.lineTo(i+g,y+g); c.stroke(); } const R=Math.min(g*.42,(W-12)*.24*(o.one?1.8:1)); for(const u of o.one?[.5]:[.29,.71]){ c.fillStyle='rgba(42,20,51,.8)'; c.fill(pc(W*u,y+g/2,R)); c.fillStyle='#5b4378'; c.fill(pc(W*u,y+g/2,R*.78)); c.fillStyle='#2a1433'; c.fill(pc(W*u,y+g/2,R*.34)); if(t>2){ c.strokeStyle='#ff4f8b'; c.lineWidth=2; c.stroke(pc(W*u,y+g/2,R)); } } if(!t){ c.save(); c.translate(W*.72,y+g*.75); c.rotate(-.5); c.fillStyle='#b9c1dc'; c.fillRect(-10,-3,20,6); c.restore(); } } }}); 
  { const a=P(gx+w*.3,gy+d*.5,z+h),b=P(gx+w*.7,gy+d*.5,z+h); if(!o.head||o.handle) { c.save(); c.strokeStyle=OUT; c.lineWidth=5; c.lineCap='round'; const p=new Path2D(); p.moveTo(...a); p.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2-9,...b); c.stroke(p); c.strokeStyle='#8f7ab8'; c.lineWidth=2; c.stroke(p); c.restore(); } } }
OBJ.guitar = { box:[720,200,180,220], back(c,t){ const h=t>1?38:40; amp(c,4.35,.4,0,1.15,.78,h,t,{}); if(t>1) amp(c,4.35,.4,h,1.15,.78,h-2,t,{}); if(t) amp(c,4.4,.45,t>1?h*2-2:h,1.05,.66,13,t,{head:1,col:'#ff4f8b',handle:1}); if(t>2){ const [x,y]=P(4.9,.8,96); spark(c,x+30,y-2,10,'#fff'); } },
  front(c,t,st,used){ const [x,y]=P(6.05,2.95); if(!used) guitarOnStand(c,x,y,t,'guitar'); else line(c,[[x-10,y+3],[x-1,y-15],[x+10,y+4]],3,'#5b4a7a',{lw:2,hi:0});
    const [px,py]=P(7.0,4.05); // pedal board
    box(c,6.75,3.95,0,1.0,.5,4,'#5b3b78',{r:2,lw:2.2}); const n=t+2; for(let i=0;i<Math.min(3,n);i++) box(c,6.82+i*.31,4.02,4,.22,.34,4,['#ffc928','#ff4f8b','#35d07f'][i],{r:1,lw:1.4}); } };
OBJ.bass = { box:[530,185,280,225], back(c,t){ const h=[36,42,52,60][t]; amp(c,3.05,.42,0,1.0,.75,h,t,{one:1,col:['#5a6a4a','#e0803a','#1f8f8a','#8f2a5a'][t]}); if(t>1) amp(c,3.1,.48,h,.9,.62,11,t,{head:1,col:'#ffc928',handle:1}); },
  front(c,t,st,used){ const [x,y]=P(3.45,5.35); if(!used) guitarOnStand(c,x-4,y+4,t,'bass'); else line(c,[[x-14,y+7],[x-5,y-11],[x+6,y+8]],3,'#5b4a7a',{lw:2,hi:0}); } };
OBJ.horn = { box:[770,370,150,140], front(c,t,st,used){ const k=['#d9a04a','#ffc21a','#ffd23c','#ffe066'][t];
    { const [x,y]=P(9.35,4.75); // sheet music
      line(c,[[x,y-40],[x,y-3]],2.8,'#5b4a7a',{lw:2}); line(c,[[x,y-7],[x-9,y+3]],2.4,'#5b4a7a',{lw:1.8,hi:0}); line(c,[[x,y-7],[x+9,y+3]],2.4,'#5b4a7a',{lw:1.8,hi:0}); on([1,-.5,.12,1],c,[x-17,y-58],c=>{ F(c,pr(0,0,34,24,2),t>1?'#ffc928':'#8f7ab8',{lw:2.2,s:0,l:1.4}); F(c,pr(2,-3,14,22,1),'#fff',{lw:1.4,s:0,l:0}); F(c,pr(17,-3,14,22,1),'#fff8ea',{lw:1.4,s:0,l:0}); c.fillStyle='rgba(91,59,120,.55)'; for(let i=0;i<5;i++){ c.fillRect(4,1+i*3.6,10,1); c.fillRect(19,1+i*3.6,10,1); } c.fillStyle=OUT; for(const [a,b] of [[6,5],[10,9],[21,8],[26,4]]) c.fill(pc(a,b,1.5)); }); }
    const [x,y]=P(8.75,3.95); line(c,[[x,y-16],[x,y]],3,'#5b4a7a',{lw:2,hi:0}); line(c,[[x-9,y+3],[x,y-4],[x+9,y+3]],2.6,'#5b4a7a',{lw:2,hi:0}); if(!used) hornShape(c,x,y-16,k,t); } };
function hornShape(c,x,y,k,t){ c.save(); c.translate(x,y); // stands on its bell
    F(c,sv('M-4 -14 C-4 -6 -7 -1 -14 3 L-14 7 L14 7 L14 3 C7 -1 4 -6 4 -14Z'),k,{lw:2.4,s:3,l:2}); line(c,[[0,-10],[0,-46]],4.6,k,{lw:2.2}); F(c,pr(-2.4,-34,14,22,6),k,{lw:2.2,s:3,l:1.6}); c.fillStyle='#4a3566'; c.fill(pr(2.6,-28.5,4.4,11,2)); F(c,pr(-3.4,-50,6.8,5.5,1.6),'#e6ebf7',{lw:2,s:1,l:1}); for(const q of [-29,-23,-17]){ F(c,pr(11,q-2,6,4,1.4),t>1?'#ff4f8b':'#fff',{lw:1.6,s:0,l:0}); } if(t>1) gem(c,-6,-3,4.6); if(!t){ c.fillStyle='#b9c1dc'; c.fillRect(-3,-22,6,5); } c.restore(); }
OBJ.decks = { box:[790,340,190,150], front(c,t){ const k=['#a8653a','#2f8f8a','#5b2a86','#2a1650'][t], x=7.3,y=2.55,w=2.25,d=.78,h=38;
    box(c,x,y,0,w,d,h,{t:t?dk(k,.1):'#c98a4e',l:k,r:dk(k,.4)},{r:4,L:(c,W,H)=>{ if(!t){ c.fillStyle='rgba(60,20,40,.3)'; c.fillRect(0,H*.34,W,2); c.fillRect(0,H*.68,W,2); c.fillRect(W/2,0,2,H); c.save(); c.translate(W*.28,H*.52); c.rotate(-.06); F(c,pr(-19,-9,38,18,2),'#fff4dc',{lw:1.8,s:0,l:0}); text(c,'DJ-ISH',0,0,10,'#ff5340',{lw:0}); c.restore(); c.fillStyle='#b9c1dc'; c.fillRect(W*.7,4,8,H-8); } else { c.fillStyle='rgba(16,6,34,.85)'; c.fill(pr(5,5,W-10,H-10,3)); if(t===1){ text(c,'DECKS',W/2,H/2,19,'#ffc928',{lw:0}); } } }});
    onT(c,x,y,h,c=>{ const tt=(cx)=>{ c.fillStyle='rgba(20,6,40,.35)'; c.fill(pr(cx-15,4,32,30,3)); F(c,pr(cx-16,2,32,30,3),['#d8d0c0','#fff','#ffc928','#ff4f8b'][t],{lw:2,s:0,l:1.6}); F(c,pc(cx-2,17,12.4),'#1b1030',{lw:1.4,s:0,l:0}); c.strokeStyle='#6d5690'; c.lineWidth=1; for(const r of [10,7.6]) c.stroke(pc(cx-2,17,r)); c.fillStyle=['#ff5340','#ffc928','#36b6ff','#ffc928'][t]; c.fill(pc(cx-2,17,4.4)); line(c,[[cx+12,6],[cx+11,18],[cx+4,24]],1.8,'#e6ebf7',{lw:1.2,hi:0}); };
      tt(18); tt(81); F(c,pr(38,3,23,28,2),'#3a2456',{lw:1.8,s:0,l:1.4}); for(let i=0;i<3;i++){ c.fillStyle='#8f7ab8'; c.fillRect(42+i*7,14,1.6,14); c.fillStyle=['#ff4f8b','#35d07f','#ffc928'][i]; c.fill(pr(40.5+i*7,16+((i*5)%8),4.6,4,1)); led(c,42.6+i*7,8,'#fff',1.8); } });
    if(t>1){ const [a,b]=P(x+w-.12,y+.4,h+16); } { const [a,b]=P(x+.0,y+.1,h); c.save(); c.strokeStyle=OUT; c.lineWidth=6; c.beginPath(); c.arc(a+5,b-3,7,Math.PI,TAU); c.stroke(); c.strokeStyle='#ff4f8b'; c.lineWidth=2.6; c.stroke(); F(c,pr(a-5,b-5,5,9,2),'#5b3b78',{lw:1.8,s:0,l:0}); F(c,pr(a+9,b-4,5,9,2),'#5b3b78',{lw:1.8,s:0,l:0}); c.restore(); } } };
OBJ.desk = { box:[330,190,210,200], back(c,t){ const k=['#b8703a','#d98a3d','#a34a2a','#7a2f6a'][t], x=.35,y=4.2,w=1.0,d=2.0,h=34;
    box(c,x,y,0,w,d,h,{t:lit(k,.28),l:k,r:dk(k,.26)},{r:4,R:(c,W,H)=>{ for(const u of [5,W-31]) for(let i=0;i<2;i++){ F(c,pr(u,7+i*13,26,11,2),lit(dk(k,.2),.1),{lw:1.8,s:0,l:1.2}); F(c,pr(u+9,11+i*13,8,3.4,1.5),'#ffc928',{lw:1.2,s:0,l:0}); } c.fillStyle='rgba(30,6,40,.6)'; c.fill(pr(36,6,W-72,H,2)); if(!t){ c.fillStyle='#b9c1dc'; c.fillRect(8,18,20,5); } }, L:(c,W,H)=>{ c.fillStyle='rgba(60,14,40,.2)'; c.fill(pr(6,7,W-12,H-13,3)); }});
    onT(c,x,y,h,c=>{ for(const [a,b,r,q] of [[27,30,.2,'#fff'],[20,46,-.25,'#ffe9a0'],[30,56,.4,'#fff']]){ c.save(); c.translate(a,b); c.rotate(r); c.fillStyle='rgba(50,10,50,.3)'; c.fillRect(-7,-9,17,21); c.fillStyle=q; c.fillRect(-9,-11,17,21); c.strokeStyle=OUT; c.lineWidth=1.3; c.strokeRect(-9,-11,17,21); c.fillStyle='rgba(192,79,240,.75)'; for(let i=0;i<4;i++) c.fillRect(-6,-7+i*4,11-(i%2)*4,1.5); c.restore(); } });
    { const [a,b]=P(x+.45,y+1.72,h); cup(c,a-2,b,'#36b6ff'); line(c,[[a+13,b-5],[a+17,b-16]],2,'#ffc928',{lw:1.4}); }
    if(t){ const [a,b]=P(x+.5,y+.95,h); if(t<3){ box(c,x+.18,y+.72,h,.6,.62,8,t>1?'#ff4f8b':'#2fb3a6',{r:2,lw:2,T:(c,w,d)=>{ for(let i=0;i<3;i++) for(let j=0;j<5;j++){ c.fillStyle='#fff'; c.fill(pc(10+i*6,4+j*5,1.7)); } }}); line(c,[P(x+.2,y+.66,h+13),P(x+.2,y+1.4,h+13)],5,'#4a3566',{lw:2}); const q=P(x+.18,y+1.03,h+15); on([1,-.5,0,1],c,[q[0]-9,q[1]-18],c=>F(c,pr(0,4,18,20,1),'#fff',{lw:1.6,s:0,l:0})); } else { box(c,x+.2,y+.7,h,.6,.7,9,'#ffc21a',{r:2,lw:2.2,T:(c)=>{ for(let i=0;i<3;i++) for(let j=0;j<5;j++){ c.fillStyle='#fff'; c.fill(pc(9+i*6,5+j*5.4,1.9)); } }}); line(c,[P(x+.2,y+.62,h+14),P(x+.2,y+1.46,h+14)],5.4,'#ff4f8b',{lw:2}); gem(c,a+16,b-16,5); } }
    // lamp
    const [a,b]=P(x+.32,y+.3,h); cyl(c,a,b,8,3,'#ffc928',{lw:2}); line(c,[[a,b-3],[a-3,b-20],[a+9,b-31]],2.8,'#ffc928',{lw:2}); F(c,sv(`M${a-2} ${b-37} Q${a+10} ${b-44} ${a+19} ${b-31} L${a+23} ${b-20} L${a-7} ${b-26}Z`),['#1f9e6a','#1f9e6a','#8f4ae0','#ff4f8b'][t],{lw:2.4,s:3,l:2}); c.fillStyle='#fff3b0'; c.fill(pp([[a-6,b-25.5],[a+22,b-20],[a+8,b-19]])); glow(c,a+6,b-4,56,'#ffcf6a',.75,.7);
    if(t>1){ const [q,w2]=P(x+.3,y+1.75,h); F(c,pp([[q-22,w2-1],[q-22,w2-15],[q-14,w2-19],[q-14,w2-5]],1),'#36b6ff',{lw:1.8,s:0,l:1}); } },
  front(c,t){ // stool, sits under the writer
    const [x,y]=P(1.85,5.15); for(const q of [-8,8]) line(c,[[x+q*.6,y-12],[x+q,y]],3.4,'#8a4a2a',{lw:2,hi:0}); line(c,[[x,y-10],[x,y+4]],3.4,'#a85a2a',{lw:2,hi:0}); cyl(c,x,y-12,13,4,['#d98a3d','#ff5340','#ff4f8b','#ffc21a'][t],{lw:2.4}); } };
const CON={x:.35,y:7.3,w:1.15,d:3.0};
const slope=(c,fn)=>{ const a=P(CON.x+.3,CON.y+CON.d,46), b=P(CON.x+CON.w,CON.y+CON.d,28), L=54; on([1,-.5,(b[0]-a[0])/L,(b[1]-a[1])/L],c,a,fn); };
OBJ.console = { box:[170,250,230,240], back(c,t){ const {x,y,w,d}=CON, k=['#8a5a3a','#3f6fc0','#5b2f9a','#3a1a5c'][t], top=['#4a4a68','#3a3360','#33225c','#241040'][t];
    // body: side profile, then the long front
    const S=[P(x,y+d),P(x+w,y+d),P(x+w,y+d,28),P(x+.3,y+d,46),P(x+.3,y+d,64),P(x,y+d,64)], sil=pp([P(x,y+d),P(x+w,y+d),P(x+w,y),P(x+w,y,28),P(x+.3,y,64),P(x,y,64),P(x,y+d,64)],4);
    form(c,sil,dk(k,.3),{lw:3,s:0,l:0}); c.save(); c.clip(sil); c.fillStyle=k; c.fill(pp(S)); c.fillStyle='rgba(255,240,200,.16)'; c.fill(pp(S.map(q=>[q[0]+4,q[1]-2]))); 
    onR(c,x+w,y+d,28,c=>{ c.fillStyle=lg(c,0,0,0,28,'rgba(30,6,50,0)','rgba(30,6,50,.45)'); c.fillRect(0,0,132,28); c.fillStyle='rgba(20,4,40,.35)'; for(const u of [12,74]) c.fill(pr(u,7,46,16,2)); if(t>1) for(let i=8;i<130;i+=9) led(c,i,3.6,t>2?'#ff8ab8':'#7fe8ff',1.7); if(!t) text(c,'SECOND HAND',66,15,9,'rgba(255,230,190,.55)',{lw:0}); });
    slope(c,c=>{ c.fillStyle=top; c.fillRect(0,0,132,54); c.fillStyle='rgba(255,255,255,.14)'; c.fillRect(0,0,132,2); const n=12,q=132/n; for(let i=0;i<n;i++){ c.fillStyle=i%2?'rgba(255,255,255,.05)':'rgba(0,0,0,.1)'; c.fillRect(i*q,0,q,54); for(let j=0;j<(t?3:2);j++){ if(!t&&i===7&&j===1) continue; led(c,i*q+q/2,6+j*7.4,[['#e6ebf7','#ffc928','#e6ebf7'],['#ffc928','#36b6ff','#ff4f8b'],['#ff4f8b','#35d07f','#ffc928'],['#ffc21a','#ff4f8b','#7fe8ff']][t][j],2.7); } c.fillStyle='#0f0620'; c.fillRect(i*q+q/2-1,28,2,23); } if(!t){ c.fillStyle='#b9c1dc'; c.fillRect(74,8,18,7); } });
    onR(c,x+.3,y+d,64,c=>{ c.fillStyle=dk(k,.1); c.fillRect(0,0,132,18); c.fillStyle='#140824'; c.fill(pr(4,2.5,124,13.5,2)); });
    c.restore(); c.save(); c.strokeStyle='rgba(255,248,220,.7)'; c.lineWidth=2; c.lineCap='round'; c.beginPath(); c.moveTo(...P(x+w,y+d-.05,27)); c.lineTo(...P(x+w,y+.05,27)); c.stroke(); c.fillStyle=lit(k,.4); c.fill(pp([P(x,y+d,64),P(x+.3,y+d,64),P(x+.3,y,64),P(x,y,64)])); c.strokeStyle=OUT; c.lineWidth=2; c.stroke(pp([P(x+.3,y+d,64),P(x+.3,y,64)])); c.stroke(pp([P(x+.3,y+d,46),P(x+.3,y,46)])); c.restore();
    // speakers on the bridge
    const sp=(yy,s)=>box(c,x-.02,yy,64,.34,.66*s,34*s,t>2?'#ffc21a':t>1?'#ff4f8b':t?'#fff0d8':'#6b5a7a',{r:3,lw:2.6,R:(c,W,H)=>{ F(c,pc(W/2,H*.64,W*.34),'#1b1030',{lw:1.6,s:0,l:0}); c.fillStyle='#ffc928'; c.fill(pc(W/2,H*.64,W*.2)); c.fillStyle=OUT; c.fill(pc(W/2,H*.64,W*.08)); F(c,pc(W/2,H*.2,W*.14),'#1b1030',{lw:1.2,s:0,l:0}); }}); sp(y+.2,1); sp(y+2.15,1);
    if(t>1) box(c,x-.02,y+1.05,64,.2,.95,26,'#3a2456',{r:3,lw:2.4,R:(c,W,H)=>{ F(c,pr(3,3,W-6,H-6,2),'#16324a',{lw:1.4,s:0,l:0}); c.strokeStyle='#35d07f'; c.lineWidth=1.8; c.beginPath(); for(let i=0;i<=W-10;i+=1.5) c.lineTo(5+i,H/2+Math.sin(i*.9)*7*Math.sin(i/(W-10)*Math.PI)); c.stroke(); }}); else { const [a,b]=P(x+.12,y+1.5,64); cup(c,a,b,'#ff4f8b'); } } };
OBJ.sofa = { box:[960,300,240,200], back(c,t){ const [x,y,w,d]=FURN.sofa, k=['#c9803a','#ff7a3c','#e0407a','#7a2fd0'][t]; 
    box(c,x+.2,y,8,w-.4,.42,42,{t:lit(k,.3),l:k,r:dk(k,.35)},{r:9,L:(c,W,H)=>{ c.strokeStyle='rgba(60,8,50,.4)'; c.lineWidth=2; for(const u of [.333,.667]){ c.beginPath(); c.moveTo(W*u,4); c.lineTo(W*u,H); c.stroke(); } for(const u of [.166,.5,.833]) led(c,W*u,15,t>1?'#ffd84a':dk(k,.35),2.2); }});
    box(c,x,y+.1,0,.36,d-.05,33,{t:lit(k,.34),l:dk(k,.04),r:dk(k,.32)},{r:8}); box(c,x+.34,y+.4,5,w-.68,d-.42,16,{t:lit(k,.42),l:lit(k,.06),r:dk(k,.3)},{r:6,L:(c,W,H)=>{ c.fillStyle='rgba(60,8,50,.28)'; c.fillRect(0,H*.62,W,H); for(const u of [.333,.667]) c.fillRect(W*u-1,0,2,H); if(!t){ c.save(); c.translate(W*.52,8); c.rotate(.1); F(c,pr(-7,-5,14,11,1),'#4fb7a8',{lw:1.2,s:0,l:0}); c.restore(); } }, T:(c,W,D)=>{ c.fillStyle='rgba(60,8,50,.25)'; for(const u of [.333,.667]) c.fillRect(W*u-1,0,2,D); }}); 
    { const [a,b]=P(x+.75,y+.62,30); c.save(); c.translate(a,b); c.rotate(.2); F(c,pr(-13,-13,25,24,7),['#ffc928','#2fb8a8','#ffc928','#ff4f8b'][t],{lw:2.6,s:4,l:2}); c.fillStyle='rgba(255,255,255,.85)'; c.fill(starP(0,-1,6)); c.restore(); } },
  front(c,t){ const [x,y,w,d]=FURN.sofa, k=['#c9803a','#ff7a3c','#e0407a','#7a2fd0'][t]; box(c,x+w-.36,y+.1,0,.36,d-.05,33,{t:lit(k,.34),l:dk(k,.04),r:dk(k,.32)},{r:8,R:(c,W,H)=>{ if(t>1){ c.strokeStyle='#ffd84a'; c.lineWidth=2; c.stroke(pr(5,5,W-10,H-12,5)); } }}); if(!t){ const [a,b]=P(x+w,y+.8,20); c.save(); c.transform(1,-.5,0,1,a,b); c.fillStyle='#b9c1dc'; c.fillRect(-10,-3,20,6); c.restore(); } } };
OBJ.beanbag = { box:[470,470,130,130], back(c,t){ const [x,y]=P(7.05,9.6), k=['#7a8a3a','#36b6ff','#ff4f8b','#ffc21a'][t]; F(c,sv(`M${x-8} ${y-52} C${x+8} ${y-60} ${x+18} ${y-46} ${x+26} ${y-32} C${x+52} ${y-20} ${x+48} ${y+17} ${x+20} ${y+19} L${x-22} ${y+19} C${x-50} ${y+17} ${x-50} ${y-16} ${x-30} ${y-30} C${x-22} ${y-38} ${x-20} ${y-48} ${x-8} ${y-52}Z`),k,{lw:3,s:8,l:3.4}); thin(c,`M${x-4} ${y-46} C${x-8} ${y-34} ${x+2} ${y-30} ${x} ${y-20}`,2.2,dk(k,.4)); F(c,pc(x-5,y-53,4.4),dk(k,.1),{lw:2.2,s:1.4,l:1}); if(t>1) for(const [a,b] of [[-26,-12],[24,-14],[10,-38]]) spark(c,x+a,y+b,5,'rgba(255,255,255,.85)'); },
  front(c,t){ const [x,y]=P(7.2,9.75), k=['#7a8a3a','#36b6ff','#ff4f8b','#ffc21a'][t]; F(c,sv(`M${x-46} ${y-15} C${x-40} ${y-23} ${x-28} ${y-17} ${x-16} ${y-11} C${x-6} ${y-7} ${x+8} ${y-7} ${x+18} ${y-12} C${x+30} ${y-19} ${x+42} ${y-22} ${x+46} ${y-13} C${x+51} ${y+4} ${x+38} ${y+15} ${x+20} ${y+15} L${x-22} ${y+15} C${x-40} ${y+15} ${x-51} ${y+3} ${x-46} ${y-15}Z`),lit(k,.08),{lw:3,s:6,l:3}); thin(c,`M${x-26} ${y+2} C${x-14} ${y+8} ${x+10} ${y+8} ${x+22} ${y}`,2,dk(k,.35)); } };
const ARC=(()=>{ const [x,y,w,d]=FURN.arcade, pr0=[[y,0],[y+1.0,0],[y+1.0,32],[y+1.22,38],[y+.86,48],[y+.7,50],[y+.54,82],[y+.98,87],[y+.98,103],[y,103]]; return {x,y,w,d,prof:pr0,q:(i)=>[P(x,...pr0[i]),P(x+w,...pr0[i]),P(x+w,...pr0[i-1]),P(x,...pr0[i-1])]}; })();
function inQuad(c,q,w,h,fn){ const [A,B,C,D]=q; c.save(); c.clip(pp(q)); c.transform((B[0]-A[0])/w,(B[1]-A[1])/w,(D[0]-A[0])/h,(D[1]-A[1])/h,A[0],A[1]); fn(c); c.restore(); }
OBJ.arcade = { box:[900,370,150,200], back(c,t){ const {x,w,prof,q}=ARC, k=['#7a5a8c','#2f8fd0','#8f3ae0','#ff4f8b'][t]; const side=prof.map(p=>P(x+w,...p)), far=prof.map(p=>P(x,...p)); 
    const sil=pp([far[0],far[9],side[9],side[0]].concat([])); const all=[...side,...far]; // outline first by stroking every face
    c.save(); c.strokeStyle=OUT; c.lineWidth=6; c.lineJoin='round'; for(let i=2;i<10;i++) c.stroke(pp(q(i))); c.stroke(pp(side)); c.stroke(pp(q(1))); c.restore();
    const face=(i,col)=>{ c.fillStyle=col; c.fill(pp(q(i))); c.strokeStyle=col; c.lineWidth=.6; c.stroke(pp(q(i))); }; face(9,lit(k,.4)); face(2,k); face(3,dk(k,.25)); face(4,lit(k,.3)); face(5,OUT); face(6,'#0f1c38'); face(7,dk(k,.45)); face(8,'#ffc928');
    inQuad(c,q(2),42,32,c=>{ c.fillStyle='rgba(255,240,200,.2)'; c.fillRect(0,0,42,2.4); F(c,pr(11,7,20,21,2),dk(k,.35),{lw:1.6,s:0,l:0}); for(const u of [14.5,23]){ F(c,pr(u,10,5,8,1),'#ffc928',{lw:1.2,s:0,l:0}); c.fillStyle=OUT; c.fillRect(u+2,11.5,1.2,4.6); } if(!t){ c.save(); c.rotate(.3); c.fillStyle='#b9c1dc'; c.fillRect(30,0,16,6); c.restore(); } });
    inQuad(c,q(4),42,20,c=>{ F(c,pc(10,10,3.6),'#ff5340',{lw:1.4,s:0,l:1}); for(const [a,b,e] of [[22,7,'#ffc928'],[30,7,'#35d07f'],[25,14,'#36b6ff'],[33,14,'#fff']]) F(c,pc(a,b,2.7),e,{lw:1.2,s:0,l:0}); });
    { const b=P(x+.23,ARC.y+1.0,43); line(c,[b,[b[0]-1,b[1]-8]],2,'#e6ebf7',{lw:1.4,hi:0}); F(c,pc(b[0]-1,b[1]-10,3.6),'#ff5340',{lw:1.8,s:1.2,l:1}); }
    inQuad(c,q(8),42,16,c=>{ text(c,'SOCKTOPUS',21,8.6,8.6,'#ff4f8b',{lw:2.2,out:'#fff'}); });
    c.fillStyle=dk(k,.36); c.fill(pp(side,2)); c.save(); c.clip(pp(side)); c.transform(1,-.5,0,1,side[1][0],side[1][1]); c.fillStyle=['#ffc928','#ffc928','#ffd84a','#ffe27a'][t]; c.fill(sv('M-10 -20 L30 -58 L22 -36 L52 -44 L8 -4 L18 -26Z')); c.restore(); c.save(); c.strokeStyle='rgba(255,248,220,.6)'; c.lineWidth=1.8; c.beginPath(); side.slice(1,9).forEach((p,i)=>i?c.lineTo(p[0]+1,p[1]+1):c.moveTo(p[0]+1,p[1])); c.stroke(); c.restore();
    if(t>1){ const m=P(x+w/2,ARC.y+.5,106); F(c,starP(m[0],m[1]-9,12),'#ffd84a',{lw:2.4,s:3,l:2}); } } };
const TUB={gx:9.3,gy:8.0,rx:80,ry:40,h:31};
OBJ.hottub = { box:[590,470,220,170], back(c,t){ const [x,y]=P(TUB.gx,TUB.gy), {rx,ry,h}=TUB, k=['#a8653a','#c9743a','#e0407a','#ffc21a'][t]; const b=new Path2D(); b.moveTo(x-rx,y-h); b.lineTo(x-rx+4,y); b.ellipse(x,y,rx-4,ry-2,0,Math.PI,0,true); b.lineTo(x+rx,y-h); b.ellipse(x,y-h,rx,ry,0,0,Math.PI,true); c.save(); c.lineJoin='round'; c.strokeStyle=OUT; c.lineWidth=6; c.stroke(b); c.restore();
    F(c,pe(x,y-h,rx,ry),lit(k,.35),{lw:3,s:0,l:2}); F(c,pe(x,y-h+1,rx-9,ry-5),dk(k,.4),{lw:2,s:0,l:0}); c.save(); c.clip(pe(x,y-h+1,rx-9,ry-5)); c.fillStyle=lg(c,x-60,0,x+60,0,'#7ff0f4','#3cc8e8','#2a9fd6'); c.fill(pe(x,y-h+5,rx-9,ry-5)); if(t>1) { c.fillStyle='rgba(255,110,200,.35)'; c.fill(pe(x,y-h+5,40,18)); } c.restore(); },
  front(c,t){ const [x,y]=P(TUB.gx,TUB.gy), {rx,ry,h}=TUB, k=['#a8653a','#c9743a','#e0407a','#ffc21a'][t]; const b=new Path2D(); b.moveTo(x-rx,y-h); b.lineTo(x-rx+4,y); b.ellipse(x,y,rx-4,ry-2,0,Math.PI,0,true); b.lineTo(x+rx,y-h); b.ellipse(x,y-h,rx,ry,0,0,Math.PI,false); b.closePath(); 
    c.save(); c.lineJoin='round'; c.strokeStyle=OUT; c.lineWidth=3; c.fillStyle=lg(c,x-rx,0,x+rx,0,lit(k,.1),lit(k,.25),k,dk(k,.25),dk(k,.42)); c.fill(b); c.save(); c.clip(b); for(let i=-7;i<=7;i++){ const a=i/7.6, X=Math.sin(a*1.5)*rx, Y=Math.cos(a*1.5)*ry; c.strokeStyle='rgba(60,8,50,.42)'; c.lineWidth=2; c.beginPath(); c.moveTo(x+X,y-h+Y); c.lineTo(x+X*.96,y+Y); c.stroke(); c.strokeStyle='rgba(255,240,200,.25)'; c.lineWidth=1.4; c.beginPath(); c.moveTo(x+X+2,y-h+Y); c.lineTo(x+X*.96+2,y+Y); c.stroke(); } const band=(v,col,w)=>{ c.strokeStyle=OUT; c.lineWidth=w+3; c.beginPath(); c.ellipse(x,y-v,rx-1.6,ry-1,0,0,Math.PI); c.stroke(); c.strokeStyle=col; c.lineWidth=w; c.stroke(); }; band(23,t>1?'#ffd84a':'#cfd6e8',3.4); band(6,t>1?'#ffd84a':'#cfd6e8',3.4); c.restore();
    // rim in front
    const lip=new Path2D(); lip.ellipse(x,y-h,rx+1,ry+1,0,0,Math.PI); lip.ellipse(x,y-h+1,rx-9,ry-5,0,Math.PI,0,true); lip.closePath(); c.lineWidth=3; c.stroke(lip); c.fillStyle=lit(k,.42); c.fill(lip); c.strokeStyle='rgba(255,250,225,.7)'; c.lineWidth=1.6; c.beginPath(); c.ellipse(x,y-h+2,rx-6,ry-3,0,.6,2.9); c.stroke();
    if(t>2) for(let i=0;i<9;i++){ const a=.35+i*.31; led(c,x+Math.cos(a)*(rx-3),y-15+Math.sin(a)*(ry-2),['#ff4f8b','#36b6ff','#35d07f'][i%3],3); } c.restore();
    // steps and a towel
    const q=new Path2D(); const tx=x-52, ty=y-h+30; F(c,sv(`M${tx-12} ${ty-6} L${tx+8} ${ty+4} L${tx+8} ${ty+30} L${tx-12} ${ty+18}Z`),'#fff4dc',{lw:2.4,s:0,l:1.6,in:c=>{ c.fillStyle='#ff4f8b'; c.fill(sv(`M${tx-13} ${ty+8} l22 11 l0 5 l-22 -11Z`)); }}); } };
// always there: boiler, drip bucket, laundry basket, plant, flipchart
const PROPS = {
 boiler:{ fp:[.45,.45,1.45,1.45], box:[590,90,110,170], draw(c){ const [x,y]=P(.95,.95); cyl(c,x,y,27,84,'#d9845a',{lw:3,body:(c,x,y,rx,ry,h)=>{ for(const v of [14,h-8]){ c.strokeStyle='rgba(70,14,50,.5)'; c.lineWidth=4; c.beginPath(); c.ellipse(x,y-v,rx,ry,0,0,Math.PI); c.stroke(); c.strokeStyle='rgba(255,235,200,.5)'; c.lineWidth=1.4; c.beginPath(); c.ellipse(x,y-v-2,rx,ry,0,0,Math.PI); c.stroke(); } }}); pipe(c,[[x-10,y-88],[x-10,y-112],[x-34,y-100]],7,'#c98a5a'); pipe(c,[[x+10,y-88],[x+10,y-120]],7,'#8fa3b8'); F(c,pc(x-4,y-54,9),'#fff8e4',{lw:2.4,s:2,l:0}); line(c,[[x-4,y-54],[x+1,y-59]],1.8,'#ff3b50',{lw:0,hi:0}); } },
 bucket:{ fp:[.45,2.05,1.05,2.65], box:[540,210,60,60], draw(c){ const [x,y]=P(.75,2.35); cyl(c,x,y,10,17,'#36b6ff',{lw:2.4,taper:.76,top:'#9fe4ff'}); c.save(); c.strokeStyle=OUT; c.lineWidth=2; c.beginPath(); c.arc(x,y-14,11,.2,Math.PI-.2); c.stroke(); c.restore(); } },
 basket:{ fp:[.5,3.0,1.35,3.8], box:[480,225,110,80], draw(c){ const [x,y]=P(.95,3.4); for(const [a,b,r,k] of [[-9,-23,10,'#ff4f8b'],[7,-25,11,'#fff4dc'],[-1,-30,9,'#ffc928'],[14,-20,7,'#8f4ae0']]) F(c,pe(x+a,y+b,r,r*.75,a*.05),k,{lw:2.4,s:3,l:2}); cyl(c,x,y,20,20,'#f0b058',{lw:2.8,taper:.8,top:null,body:(c,x,y,rx,ry,h)=>{ c.strokeStyle='rgba(120,50,20,.5)'; c.lineWidth=1.8; for(let i=-20;i<22;i+=6){ c.beginPath(); c.moveTo(x+i,y-h); c.lineTo(x+i*.8,y+ry); c.stroke(); } for(const v of [4,11]){ c.beginPath(); c.ellipse(x,y-v,rx,ry,0,0,Math.PI); c.stroke(); } }}); sock(c,x-15,y-19,.8,'#36b6ff','#fff',0); } },
 plant:{ fp:[8.55,.35,9.15,.95], box:[960,280,100,140], draw(c){ const [x,y]=P(8.85,.7); oval(c,x,y,14,.14); for(const [a,l,w] of [[-1.0,42,9],[-.55,54,10],[-.1,62,10],[.35,54,10],[.85,44,9],[-1.45,30,8],[1.3,32,8]]){ const X=x+Math.sin(a)*l, Y=y-20-Math.cos(a)*l, nx=Math.cos(a)*w, ny=Math.sin(a)*w, mx=x+Math.sin(a)*l*.55,my=y-20-Math.cos(a)*l*.55; F(c,sv(`M${x} ${y-18} Q${mx-nx} ${my-ny} ${X} ${Y} Q${mx+nx} ${my+ny} ${x} ${y-18}Z`),a<0?'#35c07a':'#24a068',{lw:2.4,s:3,l:2}); } cyl(c,x,y,13,20,'#ff7a3c',{lw:2.6,taper:.75,top:'#5b2a3a'}); } },
 chart:{ fp:[11.3,5.3,11.75,6.2], box:[850,470,130,110], draw(c){ const [x,y]=P(11.5,5.75); for(const q of [-17,17]) line(c,[[x+q*.7,y-56],[x+q,y+(q>0?-8:9)]],3,'#a85a2a',{lw:2,hi:0}); on([1,-.5,0,1],c,[x-24,y-56],c=>{ F(c,pr(0,0,48,42,3),'#a85a2a',{lw:2.6,s:0,l:1.6}); F(c,pr(3,3,42,35,1),'#fff8ea',{lw:1.4,s:0,l:0}); c.strokeStyle='#8f7ab8'; c.lineWidth=1; for(let i=0;i<5;i++){ c.beginPath(); c.moveTo(6,10+i*4); c.lineTo(42,10+i*4); c.stroke(); } c.fillStyle='#ff4f8b'; for(const [a,b] of [[12,22],[20,18],[28,14],[36,10]]){ c.fill(pe(a,b,2.6,2,-.3)); c.fillRect(a+1.4,b-9,1.4,9); } text(c,'PRACTICE',24,33.4,6.4,'#1f9e96',{lw:0}); }); } }
};

// ---------------------------------------------------------------- view and caches
let cv=null, X=null;
const V = {w:1280,h:720,dpr:1,s:1,k:1,x:0,y:0,vw:1280,vh:720,pan:0,bx:0,bw:1280};
let bg=null, bgKey='', sprites=new Map(), crowd=null, crowdT=-1, dimC=null, last={}, lastT=0;
const calm = typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
function spr(key,bx,fn){ let s=sprites.get(key); if(!s){ const k=V.k, x0=Math.floor(bx[0]*k)/k, y0=Math.floor(bx[1]*k)/k, q=mk(bx[2]*k,bx[3]*k), c=q.getContext('2d'); c.scale(k,k); c.translate(-x0,-y0); fn(c); s={q,x:x0,y:y0,w:q.width/k,h:q.height/k}; sprites.set(key,s); } return s; }
const blit = (c,s) => c.drawImage(s.q,s.x,s.y,s.w,s.h);
function snap(){ const lim=V.vw>=1280?0:(1280-V.vw)/2+10; V.pan=clamp(V.pan,-lim,lim); V.x=Math.round((640-V.vw/2+V.pan)*V.k)/V.k; }
function resize(w,h,dpr){ w=Math.max(1,w); h=Math.max(1,h); dpr=dpr||1; const s=Math.min(h/720,w/640), k=s*dpr; if(k!==V.k){ sprites.clear(); }
  if(cv.width!==Math.round(w*dpr)) cv.width=Math.round(w*dpr); if(cv.height!==Math.round(h*dpr)) cv.height=Math.round(h*dpr); if(cv.style){ cv.style.width=w+'px'; cv.style.height=h+'px'; }
  Object.assign(V,{w,h,dpr,s,k,vw:w/s,vh:h/s}); V.y=Math.round(Math.min(0,366-(62+(h-176)/2)/s)*k)/k; snap(); V.bw=Math.max(V.vw,1300); V.bx=Math.floor((640-V.bw/2)*k)/k; bg=null; dimC=null; crowd=null; render(last,lastT,0); }
function pan(dx){ V.pan-=dx/V.s; snap(); }
const toWorld=(px,py)=>({x:px/V.s+V.x,y:py/V.s+V.y}), toScreen=(x,y)=>({x:(x-V.x)*V.s,y:(y-V.y)*V.s});
const toGrid=(x,y)=>{ const a=(x-640)/44,b=(y-190)/22; return {gx:(a+b)/2,gy:(b-a)/2}; };
// The unchanging part is kept in two layers so that buying a sofa only redraws the small one
let shell=null;
const layerCanvas=()=>mk(V.bw*V.k,V.vh*V.k), layerCtx=q=>{ const c=q.getContext('2d'); c.scale(V.k,V.k); c.translate(-V.bx,-V.y); return c; };
function bakeShell(){ const q=layerCanvas(), c=layerCtx(q); skyline(c,V.bx,V.bx+V.bw+2,V.y,V.y+V.vh+2); facade(c); floor(c); wallBase(c); windowBack(c); shell={q,k:V.k,bw:V.bw,vh:V.vh,y:V.y}; }
function bake(st){ if(!shell||shell.k!==V.k||shell.bw!==V.bw||shell.vh!==V.vh||shell.y!==V.y) bakeShell(); bg=layerCanvas(); const g=bg.getContext('2d'); g.drawImage(shell.q,0,0); const c=layerCtx(bg);
  leftArt(c,st); rightArt(c,st); decals(c,st); CANS.forEach(q=>can(c,q));
  glow(c,...P(4.6,1.7),250,'#ff4f8b',.22,.6); glow(c,...P(1.6,5.0),170,'#ffb54a',.3,.6); }
// stage lamps hang from the tops of the walls
const CANS=[{gx:.25,gy:8.4,z:158,k:'#ff4f8b'},{gx:.25,gy:4.0,z:158,k:'#ffc928'},{gx:2.6,gy:.25,z:158,k:'#7fe8ff'},{gx:7.75,gy:.25,z:158,k:'#c04ff0'},{gx:11.2,gy:.25,z:158,k:'#ff8a3c'}];
function can(c,q){ const [x,y]=P(q.gx,q.gy,q.z), s=q.gx<1?1:-1; line(c,[[x-s*4,y-15],[x,y-4]],4,'#5b4a7a',{lw:2}); c.save(); c.translate(x,y); c.rotate(s*-.62); F(c,pr(-9,-10,18,20,4),'#4a3566',{lw:2.6,s:4,l:2}); F(c,pr(-11,8,22,6,2),'#6e5b92',{lw:2.4,s:2,l:1}); c.fillStyle=q.k; c.fill(pe(0,14.5,8.5,3)); c.restore(); }

// ---------------------------------------------------------------- draw order, back to front. fp is the floor footprint
const SEQ=[
 {p:'boiler'},{p:'bucket'},{p:'basket'},{o:'desk',part:'back',fp:[.35,4.2,1.35,6.2]},{o:'bass',part:'back',fp:[3.05,.4,4.05,1.2]},{o:'guitar',part:'back',fp:[4.35,.4,5.5,1.2]},{o:'console',part:'back',fp:[.35,7.3,1.5,10.3]},
 {o:'drums',part:'back',fp:[2.2,2.1,5,4.8],low:1},{o:'drums',part:'front',fp:[3.45,3.35,5,4.8]},{p:'plant'},{o:'sofa',part:'back',fp:[9.45,.3,11.9,1.5]},{o:'sofa',part:'front',fp:[11.54,.4,11.9,1.55]},
 {o:'desk',part:'front',fp:[1.6,4.9,2.1,5.4],low:1},{o:'guitar',part:'front',fp:[5.9,2.8,6.2,3.1]},{o:'decks',part:'front',fp:[7.3,2.55,9.55,3.33]},{o:'bass',part:'front',fp:[3.3,5.2,3.6,5.5]},{o:'keys',part:'front',fp:[3.55,6.3,4.21,8.35]},
 {o:'horn',part:'front',fp:[8.6,3.8,8.9,4.1]},{o:'arcade',part:'back',fp:[10.95,2.65,11.9,3.9]},{o:'vocals',part:'front',fp:[6.95,5.65,8.05,7.3]},{o:'backing',part:'front',fp:[6.45,7.6,6.65,7.8]},{p:'chart'},
 {o:'hottub',part:'back',fp:[8.1,6.8,10.5,9.2]},{o:'hottub',part:'front',fp:[8.1,6.8,10.5,9.2]},{o:'beanbag',part:'back',fp:[6.6,9.1,7.7,10.3]},{o:'beanbag',part:'front',fp:[6.6,9.1,7.7,10.3]} ];
SEQ.forEach((q,i)=>{ q.i=i; if(q.p) q.fp=PROPS[q.p].fp; const b=q.o?OBJ[q.o].box:PROPS[q.p].box; const [a,,e]=[P(q.fp[0],q.fp[3])[0],0,P(q.fp[2],q.fp[1])[0]]; q.x0=a-8; q.x1=e+8; q.box=b; });
const slotOf=(o,part)=>SEQ.find(q=>q.o===o&&q.part===part).i;
const SEATED={drums:slotOf('drums','back'),sofa:slotOf('sofa','back'),hottub:slotOf('hottub','back'),beanbag:slotOf('beanbag','back')};
const isF=id=>id in FURN, has=(st,q)=>q.p||!isF(q.o)||!!(st.items&&st.items[q.o]);
// Where each person at a spot goes. The first is the main place, the rest are for company
const PLACES={ sofa:[{gx:11.2,gy:1.3,z:6,sit:1},{gx:10.2,gy:1.3,z:6,sit:1},{gx:10.0,gy:2.35,sit:0},{gx:11.0,gy:2.45,sit:0}], beanbag:[{gx:7.13,gy:9.68,z:10,sit:1},{gx:6.05,gy:10.35,sit:0},{gx:8.35,gy:10.75,sit:0}],
 hottub:[{gx:8.86,gy:8.28,z:6,sit:1,dir:1},{gx:9.62,gy:7.52,z:6,sit:1,dir:-1},{gx:8.95,gy:7.65,z:6,sit:1,dir:1},{gx:9.55,gy:8.25,z:6,sit:1,dir:-1}], arcade:[{gx:10.35,gy:4.65},{gx:9.6,gy:4.75,watch:1},{gx:10.2,gy:5.4,watch:1}], train:[{gx:10.75,gy:6.15},{gx:9.95,gy:5.75},{gx:9.3,gy:5.35}] };
const POSE={drums:'drum',keys:'keys',decks:'decks',vocals:'sing',backing:'sing',guitar:'play',bass:'play',horn:'play',desk:'write',console:'mix',sofa:'rest',beanbag:'rest',hottub:'soak',arcade:'game',train:'train'};

// ---------------------------------------------------------------- walking
const N=24, cost=new Float32Array(N*N); let costKey='';
function costs(st){ const key=Object.keys(FURN).filter(f=>st.items&&st.items[f]).join(); if(key===costKey&&cost[0]) return; costKey=key; cost.fill(1); const mark=(f,v)=>{ for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const x=i/2+.25,y=j/2+.25; if(x>f[0]-.22&&x<f[2]+.22&&y>f[1]-.22&&y<f[3]+.22) cost[j*N+i]=Math.max(cost[j*N+i],v); } };
  for(const q of SEQ) if(has(st,q)&&!q.low) mark(q.fp,60); mark([2.2,2.1,5,4.8],6); mark([9.1,4.5,9.6,5.0],20); for(let i=0;i<N;i++) for(const j of [i,i*N,i*N+N-1,(N-1)*N+i]) cost[j]=Math.max(cost[j],3); }
const cell=(x,y)=>clamp(Math.floor(y*2),0,N-1)*N+clamp(Math.floor(x*2),0,N-1);
function route(a,b){ const s=cell(a.gx,a.gy), e=cell(b.gx,b.gy); if(s===e) return [{gx:b.gx,gy:b.gy}]; const g=new Float32Array(N*N).fill(1e9), from=new Int16Array(N*N).fill(-1), done=new Uint8Array(N*N), open=[s]; g[s]=0; const ex=e%N, ey=(e/N)|0, hh=i=>Math.hypot(i%N-ex,((i/N)|0)-ey);
  while(open.length){ let m=0; for(let i=1;i<open.length;i++) if(g[open[i]]+hh(open[i])<g[open[m]]+hh(open[m])) m=i; const c=open.splice(m,1)[0]; if(c===e) break; if(done[c]) continue; done[c]=1; const x=c%N,y=(c/N)|0;
    for(let dy=-1;dy<2;dy++) for(let dx=-1;dx<2;dx++){ if(!dx&&!dy) continue; const nx=x+dx,ny=y+dy; if(nx<0||ny<0||nx>=N||ny>=N) continue; const n=ny*N+nx; if(done[n]) continue; let k=cost[n]; if(dx&&dy) k=Math.max(k,cost[y*N+nx],cost[ny*N+x]); const v=g[c]+k*(dx&&dy?1.414:1); if(v<g[n]){ g[n]=v; from[n]=c; open.push(n); } } }
  const o=[]; for(let i=e;i!==s&&i>=0;i=from[i]) o.push({gx:(i%N)/2+.25,gy:((i/N)|0)/2+.25}); o.reverse(); if(o.length) o[o.length-1]={gx:b.gx,gy:b.gy}; else o.push({gx:b.gx,gy:b.gy});
  // straighten wherever the way is clear
  const clear=(p,q)=>{ const n=Math.ceil(Math.hypot(q.gx-p.gx,q.gy-p.gy)*4); for(let i=1;i<n;i++) if(cost[cell(lerp(p.gx,q.gx,i/n),lerp(p.gy,q.gy,i/n))]>1.5) return false; return true; };
  const r=[]; let p=a, i=0; while(i<o.length){ let j=o.length-1; while(j>i&&!clear(p,o[j])) j--; r.push(o[j]); p=o[j]; i=j+1; } return r; }

const men=new Map(); let first=true, drag=null, dropPick=false, glowIds=null, rec=0, cheerUntil=0, vu=0;
function plan(st){ // decide where everybody should be
  const list=(st.musicians||[]).filter(m=>m.active), seen=new Set(), taken={}, idleUsed=new Set(); const want=[];
  for(const m of list){ seen.add(m.id); const s=m.st||{}, k=s.kind||'idle'; let key=k==='write'?'desk':k==='mix'?'console':k==='train'?'train':k==='idle'?null:s.spot; if(key&&!LU.SPOTS[key]) key=null; if(key&&isF(key)&&!(st.items&&st.items[key])) key=null; want.push([m,key]); }
  const n=list.length, crew=want.filter(w=>w[1]); void n;
  for(const [m,key] of crew){ let e=men.get(m.id); if(e&&e.key===key&&e.no!=null&&!(taken[key]||[]).includes(e.no)){ (taken[key]=taken[key]||[]).push(e.no); } }
  for(const [m,key] of want){ let e=men.get(m.id); if(!e){ const door={gx:.7,gy:11.2,z:0}; e={id:m.id,...door,path:null,key:undefined,dir:1,ph:(m.id*.37||Math.random()*9)%9,new:true}; if(first) e.warp=true; men.set(m.id,e); } e.m=m; e.gone=false;
    if(key){ if(e.key!==key||e.no==null){ const t=taken[key]=taken[key]||[]; let i=0; while(t.includes(i)) i++; t.push(i); e.key=key; e.no=i; const base=LU.SPOTS[key], pl=PLACES[key]; const q=pl?(pl[Math.min(i,pl.length-1)]):i?{gx:base.gx+.75*i,gy:base.gy+.75*i}:base; go(e,{dir:base.dir,...q},st); } }
    else { if(e.key!==null){ e.key=null; e.no=null; e.idle=-1; } } }
  // idle people share the lounge places
  for(const [m,key] of want) if(!key){ const e=men.get(m.id); if(e.idle>=0&&!idleUsed.has(e.idle)) idleUsed.add(e.idle); else if(e.idle>=0) e.idle=-1; }
  for(const [m,key] of want) if(!key){ const e=men.get(m.id); if(e.idle<0||e.move<lastT){ let best=-1,bd=1e9; LU.IDLE.forEach((q,i)=>{ if(idleUsed.has(i)) return; const d=Math.hypot(q.gx-e.gx,q.gy-e.gy)+Math.random()*(e.move<lastT?8:1.5); if(d<bd){ bd=d; best=i; } }); if(best<0){ if(e.idle<0){ e.idle=99; go(e,{gx:5+Math.random()*3,gy:10,dir:1},st); } } else { if(e.idle>=0) idleUsed.delete(e.idle); idleUsed.add(best); e.idle=best; const q=LU.IDLE[best]; go(e,{gx:q.gx,gy:q.gy,dir:q.gx-q.gy>1?-1:1},st); } e.move=lastT+14+Math.random()*22; } }
  for(const [id,e] of men) if(!seen.has(id)){ if(!e.gone){ e.gone=true; e.key='door'; e.no=null; go(e,{gx:.7,gy:11.2,dir:-1},st); } else if(!e.path) men.delete(id); }
  first=false; }
function go(e,to,st){ e.to=to; if(e.warp){ e.warp=false; e.gx=to.gx; e.gy=to.gy; e.z=to.z||0; e.path=null; e.dir=to.dir||1; return; } costs(st); e.path=route(e,to); e.seated=false; }
function step(e,dt,hurry){ if(e.id===(drag&&drag.id)) return; const on=e.gx>2.2&&e.gx<5&&e.gy>2.1&&e.gy<4.8?14:0;
  if(e.path){ let left=(hurry?5.2:3.5)*dt; while(e.path&&left>0){ const q=e.path[0], dx=q.gx-e.gx, dy=q.gy-e.gy, d=Math.hypot(dx,dy), side=dx-dy; if(Math.abs(side)>.04) e.dir=side>0?1:-1; if(d<=left){ e.gx=q.gx; e.gy=q.gy; left-=d; e.path.shift(); if(!e.path.length){ e.path=null; e.land=lastT; e.dir=e.to.dir||e.dir; } } else { e.gx+=dx/d*left; e.gy+=dy/d*left; left=0; } } }
  const tz=e.path?on:(e.to&&e.to.z!=null?e.to.z:on); e.z+=(tz-e.z)*Math.min(1,dt*12); }
function poseOf(e,st){ if(drag&&drag.id===e.id) return 'drag'; if(e.path) return 'walk'; if(lastT<cheerUntil&&!(e.to&&e.to.sit)) return 'cheer'; const k=e.key; if(k&&k!=='door'){ if(e.to&&e.to.watch) return 'idle'; if(k==='hottub'&&!e.to.sit) return 'rest'; return POSE[k]||'idle'; } return (e.m.energy<1)?'tired':'idle'; }
const at=e=>{ if(drag&&drag.id===e.id) return {x:drag.x,y:drag.y+74}; const [x,y]=P(e.gx,e.gy,e.z||0); return {x,y}; };

// ---------------------------------------------------------------- things that move
const floats=[], dots=[], bits=[], ambient=[]; let ambT=0;
function burst(id,stat,n,gold){ const e=men.get(id); if(!e) return; const s=LU.stat(stat); floats.push({id,t:0,stat,n:'+'+LU.fmt(n),gold:!!gold,dx:(Math.random()-.5)*26,x:0,y:0}); if(floats.length>40) floats.shift(); e.pop=lastT;
  const rt=ROUTE[e.key]; if(rt&&s&&stat!=='insp'&&!e.path) for(let i=0;i<Math.min(gold?6:3,Math.max(1,n));i++) dots.push({rt,d:-i*17,col:gold?'#fff0a0':s.color,g:gold}); if(!rt&&s) vu=1; if(dots.length>120) dots.splice(0,dots.length-120); }
function floatSprite(f){ return spr('f|'+f.stat+f.n+f.gold,[-60,-24,120,48],c=>{ const s=LU.stat(f.stat), z=f.gold?30:25, ic=f.gold?33:27; c.font=FONT(z); const w=c.measureText(f.n).width, x0=-(ic+2+w)/2; if(f.gold){ c.fillStyle='rgba(255,220,80,.5)'; c.fill(starP(0,0,24,10,.62)); } statIcon(c,f.stat,x0+ic/2,0,ic); text(c,f.n,x0+ic+2,1,z,f.gold?'#ffe45a':s?lit(s.color,.35):'#ff9ac0',{al:'left',lw:7}); }); }
function fx(kind,o){ o=o||{}; const R=Math.random, m=o.mus!=null&&men.get(o.mus), p=m?at(m):{x:o.x??640,y:o.y??390}; const cx=V.x+V.vw/2;
  if(kind==='coins') for(let i=0;i<(calm?10:30);i++) bits.push({k:'coin',x:cx+(R()-.5)*60,y:360,vx:(R()-.5)*420,vy:-330-R()*300,g:900,r:8+R()*4,a:R()*6,va:6+R()*8,t:0,life:1.7});
  if(kind==='confetti'){ cheerUntil=lastT+4; for(let i=0;i<(calm?40:170);i++) bits.push({k:'conf',x:V.x+R()*V.vw,y:V.y-20-R()*380,vx:(R()-.5)*50,vy:130+R()*110,g:0,r:4+R()*4,a:R()*6,va:3+R()*7,t:0,life:7,col:['#ff4f8b','#ffc928','#36b6ff','#35d07f','#c04ff0','#fff'][i%6]}); }
  if(kind==='notes') for(let i=0;i<6;i++) bits.push({k:'note',x:p.x+(R()-.5)*40,y:p.y-80,vx:(R()-.5)*50,vy:-60-R()*50,g:0,r:9+R()*4,a:R()*6,va:2,t:-i*.09,life:1.5,col:LU.STATS[i%5].color});
  if(kind==='heart') for(let i=0;i<5;i++) bits.push({k:'heart',x:p.x+(R()-.5)*30,y:p.y-90,vx:(R()-.5)*40,vy:-55-R()*40,g:0,r:8+R()*4,a:R()*6,va:2,t:-i*.1,life:1.4,col:'#ff4f8b'});
  if(kind==='levelup'){ cheerUntil=Math.max(cheerUntil,lastT+2.2); bits.push({k:'ring',x:640,y:440,t:0,life:.9,vx:0,vy:0,g:0}); for(let i=0;i<(calm?10:34);i++){ const a=i*TAU/34; bits.push({k:'star',x:640,y:400,vx:Math.cos(a)*(190+R()*190),vy:Math.sin(a)*(110+R()*120)-190,g:430,r:8+R()*7,a:R()*6,va:4,t:0,life:1.5,col:['#ffc928','#fff','#ff4f8b'][i%3]}); } } }
const heartP=sv('M0 8 C-14 -2 -9 -11 -4 -10 C-1 -10 0 -7 0 -6 C0 -7 1 -10 4 -10 C9 -11 14 -2 0 8Z'), noteP=sv('M-2 -11 L9 -14 L9 -9 L1 -7 L1 6 A4.6 3.6 0 1 1 -2 3Z');
function drawBits(c,dt){ for(let i=bits.length-1;i>=0;i--){ const b=bits[i]; b.t+=dt; if(b.t>b.life){ bits.splice(i,1); continue; } if(b.t<0) continue; b.x+=b.vx*dt; b.y+=b.vy*dt; b.vy+=b.g*dt; b.a+=b.va*dt; if(b.y>V.y+V.vh+30){ bits.splice(i,1); continue; } const f=clamp((b.life-b.t)*3,0,1); c.save(); c.globalAlpha=f; c.translate(b.x,b.y);
    if(b.k==='coin'){ c.scale(Math.max(.12,Math.abs(Math.cos(b.a))),1); blit(c,spr('coin',[-14,-14,28,28],c=>statIcon(c,'coin',0,0,27))); }
    else if(b.k==='conf'){ b.x+=Math.sin(b.a)*30*dt; c.rotate(b.a*.6); c.scale(1,Math.cos(b.a)); c.fillStyle=b.col; c.fillRect(-b.r,-b.r*.55,b.r*2,b.r*1.1); }
    else if(b.k==='ring'){ const q=b.t/b.life; c.strokeStyle='#ffe88a'; c.lineWidth=16*(1-q); c.globalAlpha=1-q; c.beginPath(); c.ellipse(0,0,60+q*520,30+q*260,0,0,TAU); c.stroke(); }
    else { c.rotate(Math.sin(b.a)*.3); const q=b.r/10*Math.min(1,.4+b.t*5); c.scale(q,q); const p=b.k==='heart'?heartP:b.k==='note'?noteP:starP(0,0,11); c.lineJoin='round'; c.strokeStyle=OUT; c.lineWidth=4.5; c.stroke(p); c.fillStyle=b.col; c.fill(p); } c.restore(); } }

function socksLine(c,t){ const a=P(0,3.1,143), b=P(3.1,0,143), sag=30, f=u=>[lerp(a[0],b[0],u),lerp(a[1],b[1],u)+sag*4*u*(1-u)]; c.strokeStyle=OUT; c.lineWidth=3.4; const go=()=>{ c.beginPath(); c.moveTo(...a); c.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2+sag*2,...b); c.stroke(); }; go(); c.strokeStyle='#fff4dc'; c.lineWidth=1.4; go();
  const it=[['#ff4f8b','#fff'],['#ffc928','#ff5340'],0,['#36b6ff','#fff4dc'],['#fff4dc','#35d07f'],['#8f4ae0','#ffc928']]; it.forEach((k,i)=>{ const [x,y]=f(.12+i*.152); c.save(); c.translate(x,y); c.rotate(Math.sin(t*1.3+i*.9)*(calm?.02:.07)); const s=k?spr('sock'+i,[-16,-6,34,44],c=>{ sock(c,0,1,1,k[0],k[1],i%2); peg(c); }):spr('shirt',[-26,-6,52,52],c=>{ F(c,sv('M-10 0 L-22 8 L-17 18 L-12 14 L-12 38 L12 38 L12 14 L17 18 L22 8 L10 0 Q0 7 -10 0Z'),'#2fb8a8',{lw:2.6,s:4,l:2}); F(c,starP(0,21,8),'#ffc928',{lw:1.8,s:0,l:0}); peg(c,-9); peg(c,9); }); blit(c,s); c.restore(); }); }
const peg=(c,x=0)=>F(c,pr(x-2,-5,4,9,1),'#ffc98a',{lw:1.6,s:0,l:0});
function drawCrowd(c,st,t){ const lv=st.level||1, n=calm?Math.min(10,3+lv):Math.min(34,3+Math.round(lv*1.6)), {u,v,w,h}=WIN; if(!LU.chars||!LU.chars.fan) return; const wild=lastT<cheerUntil||rec>.5;
  if(!crowd){ crowd={q:mk(w*V.k*1.02,(h+w*.5)*V.k*1.02)}; crowdT=-1; } if(t-crowdT>.075||t<crowdT){ crowdT=t; const g=crowd.q.getContext('2d'); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,crowd.q.width,crowd.q.height); g.setTransform(V.k,0,0,V.k,0,0); g.beginPath(); g.moveTo(0,0); g.lineTo(w,w*.5); g.lineTo(w,h+w*.5); g.lineTo(0,h); g.clip();
    const rows=n>20?3:n>8?2:1; for(let r=rows-1;r>=0;r--){ const cnt=Math.ceil((n-r)/rows); for(let i=0;i<cnt;i++){ const q=(i*(rows)+r); const seed=q*7+3, uu=w*((i+.5+(r%2)*.45)/(cnt+(r?.5:0)))+((seed*13)%9-4), hop=wild?Math.abs(Math.sin(t*6+seed))*5:0; LU.chars.fan(g,seed,{x:uu,y:h+30-r*13+uu*.5-hop,scale:FAN,t,excited:wild}); } }
    g.strokeStyle=OUT; g.lineWidth=5; g.beginPath(); g.moveTo(0,h-15); g.lineTo(w,h-15+w*.5); g.stroke(); g.strokeStyle='#a83a78'; g.lineWidth=2; g.stroke(); for(let x=8;x<w;x+=15){ g.strokeStyle=OUT; g.lineWidth=3; g.beginPath(); g.moveTo(x,h-15+x*.5); g.lineTo(x,h+x*.5); g.stroke(); } }
  const o=P(0,0,H); c.drawImage(crowd.q,o[0]+u,o[1]+v+u*.5,crowd.q.width/V.k,crowd.q.height/V.k); }
let FAN=1;
function consoleLive(c,t){ const lv=[]; for(let i=0;i<24;i++) lv.push(clamp((.12+rec*.42+vu*.3)*(1+.8*Math.sin(t*(5+i%5*1.7)+i*1.9)*Math.sin(t*3.1+i)),.04,1)); onR(c,CON.x+.3,CON.y+CON.d,64,c=>{ for(const [col,a,b] of [['#35d07f',0,4],['#ffc928',4,6],['#ff3b50',6,7]]){ c.fillStyle=col; c.beginPath(); for(let i=0;i<24;i++){ const n=Math.round(lv[i]*7); for(let j=a;j<Math.min(b,n);j++) c.rect(6+i*5.05,14-j*1.62,3.7,1.15); } c.fill(); } });
  slope(c,c=>{ for(let i=0;i<12;i++){ const y=31+8*(1+Math.sin(i*2.3+(rec>.3?t*.7:0)*(i%3-1)))*.9; c.fillStyle=OUT; c.fillRect(i*11+1.5,y-1,8,6.4); c.fillStyle=['#ff4f8b','#fff','#ffc928','#36b6ff'][i%4]; c.fillRect(i*11+2.4,y,6.2,4); } }); }
function decksLive(c,t,used,tr){ const x=7.3,y=2.55,h=38; onT(c,x,y,h,c=>{ const a=used?t*4:t*.0; for(const q of [16,79]){ c.fillStyle='rgba(255,255,255,.35)'; for(const o of [0,Math.PI]){ c.beginPath(); c.moveTo(q,17); c.arc(q,17,11.6,a+o,a+o+.5); c.fill(); } c.fillStyle=['#ff5340','#ffc928','#36b6ff','#ffc928'][tr]; c.beginPath(); c.arc(q,17,4.4,0,TAU); c.fill(); c.fillStyle=OUT; c.beginPath(); c.arc(q+Math.cos(a)*2.4,17+Math.sin(a)*2.4,1.1,0,TAU); c.fill(); } });
  if(tr>1) onL(c,x,y+.78,h,c=>{ for(let i=0;i<13;i++){ const n=1+Math.round((used?5:2)*Math.abs(Math.sin(t*(used?6:1.4)+i*1.3))); for(let j=0;j<n;j++){ c.fillStyle=j>4?'#ff4f8b':j>2?'#ffc928':tr>2?'#7fe8ff':'#35d07f'; c.fillRect(9+i*6.4,29-j*3.9,4.8,2.7); } } }); }
function arcadeLive(c,t,used){ inQuad(c,ARC.q(6),42,32,c=>{ c.fillStyle='#132a4a'; c.fillRect(0,0,42,32); const f=Math.floor(t*2.5)%2, off=Math.sin(t*.9)*4; for(let i=0;i<4;i++) for(let j=0;j<2;j++){ if(used&&(Math.floor(t*.7)+i*3+j)%5===0) continue; const x=5.5+i*8+off,y=5+j*7; c.fillStyle=['#ff4f8b','#ffc928'][j]; c.fillRect(x,y,3,4); c.fillRect(x,y+3,5.4,2); c.fillStyle='#fff'; c.fillRect(x,y+f,3,1); } const px=21+(used?Math.sin(t*2.3)*13:0); c.fillStyle='#35d07f'; c.fillRect(px-3,27,6,2.4); c.fillRect(px-1,25.4,2,2); c.fillStyle='#fff'; c.fillRect(px-.5,24-(t*30%22),1,3); c.fillStyle='rgba(255,255,255,.14)'; c.fill(pp([[4,0],[14,0],[4,32],[-6,32]])); }); }
function tubLive(c,t,used){ const [x,y]=P(TUB.gx,TUB.gy,TUB.h-3), n=used?20:11; c.save(); c.clip(pe(x,y,TUB.rx-10,TUB.ry-6)); c.strokeStyle='rgba(255,255,255,.5)'; c.lineWidth=1.8; for(let i=0;i<3;i++){ const q=(t*.35+i/3)%1; c.globalAlpha=1-q; c.beginPath(); c.ellipse(x,y+3,12+q*56,5+q*27,0,0,TAU); c.stroke(); } c.globalAlpha=1; for(let i=0;i<n;i++){ const q=(t*(.5+i%4*.13)+i*.37)%1, a=i*2.4, r=.25+((i*37)%70)/100, bx=x+Math.cos(a)*58*r, by=y+3+Math.sin(a)*28*r, s=(2+i%3*1.4)*Math.sin(q*Math.PI); c.fillStyle='rgba(255,255,255,.85)'; c.beginPath(); c.arc(bx,by-q*4,Math.max(.1,s),0,TAU); c.fill(); } c.restore(); }
function duck(c,t){ const [x,y]=P(TUB.gx+.25,TUB.gy-1.0,TUB.h-4); c.save(); c.translate(x+Math.sin(t*.5)*4,y+Math.sin(t*2)*1.2); blit(c,spr('duck',[-14,-18,30,26],c=>{ F(c,sv('M-10 -1 C-9 -6 -4 -5 -1 -5 C-3 -13 8 -15 8 -7 C8 -4 10 -2 8 2 C5 6 -7 6 -10 -1Z'),'#ffd23c',{lw:2.2,s:2.6,l:1.6}); F(c,sv('M7 -9 L13 -7 L7 -5Z'),'#ff7a3c',{lw:1.6,s:0,l:0}); c.fillStyle=OUT; c.fill(pc(4.4,-9,1.4)); })); c.restore(); }
function steam(c,t){ const [x,y]=P(TUB.gx,TUB.gy,TUB.h); const s=spr('puff',[-26,-26,52,52],c=>{ c.fillStyle=rg(c,0,0,25,'rgba(255,255,255,.5)','rgba(255,255,255,.22)','rgba(255,255,255,0)'); c.fillRect(-26,-26,52,52); }); for(let i=0;i<7;i++){ const q=(t*.16+i/7)%1; c.save(); c.globalAlpha=Math.sin(q*Math.PI)*.6; c.translate(x-46+i*15+Math.sin(t*.8+i*2)*7,y-4-q*78); const z=.55+q*.9; c.scale(z,z); blit(c,s); c.restore(); } }
function drip(c,t){ const q=(t*.42)%1, o=P(0,12,H), x=o[0]+438, y0=o[1]+126-219, y1=P(.75,2.35)[1]-16; const X0=x; if(q<.45){ c.fillStyle='#7fdcff'; c.strokeStyle=OUT; c.lineWidth=1.4; const r=q/.45*3; c.beginPath(); c.arc(X0,y0+r,r,0,TAU); c.stroke(); c.fill(); } else if(q<.72){ const f=(q-.45)/.27, y=lerp(y0+3,y1,f*f); c.fillStyle='#7fdcff'; c.beginPath(); c.ellipse(X0,y,2,4.4,0,0,TAU); c.fill(); } else { const f=(q-.72)/.28; c.strokeStyle='rgba(255,255,255,'+(1-f)+')'; c.lineWidth=1.6; c.beginPath(); c.ellipse(X0,y1,2+f*8,1+f*4,0,0,TAU); c.stroke(); } }
function beams(c,t){ if(rec<.02) return; c.save(); c.globalCompositeOperation='lighter'; const aim=[[6.5,6.1],[3.6,3.6],[6.6,3.4],[4.6,7.2],[8.4,4.4]]; CANS.forEach((q,i)=>{ const [x,y]=P(q.gx,q.gy,q.z-14), sw=calm?0:Math.sin(t*(.7+i*.13)+i*1.7)*1.5, a=aim[i], g=[clamp(a[0]+sw,1,10.5),clamp(a[1]-sw*.8+Math.cos(t*.5+i)*.7,1,10.5)], [tx,ty]=P(g[0],g[1]), al=rec*(.75+.25*Math.sin(t*2.1+i*2));
    const dx=tx-x,dy=ty-y,L=Math.hypot(dx,dy); const b=spr('beam'+q.k,[-52,0,104,300],c=>{ const m=mk(104*V.k,300*V.k), z=m.getContext('2d'); z.scale(V.k,V.k); z.translate(52,0); z.fillStyle=lg(z,0,0,0,300,rgba(q.k,.62),rgba(q.k,.24),rgba(q.k,.05)); z.fill(pp([[-7,0],[7,0],[50,300],[-50,300]])); z.fillStyle=lg(z,0,0,0,300,'rgba(255,255,255,.3)','rgba(255,255,255,.05)','rgba(255,255,255,0)'); z.fill(pp([[-4,0],[4,0],[20,300],[-20,300]])); c.drawImage(m,-52,0,104,300); });
    c.save(); c.globalAlpha=al*.8; c.translate(x,y); c.rotate(Math.atan2(dy,dx)-Math.PI/2); c.scale(1.25,L/300); blit(c,b); c.restore();
    const p=spr('pool'+q.k,[-76,-40,152,80],c=>{ c.save(); c.scale(1,.5); c.fillStyle=rg(c,0,0,75,rgba(q.k,.55),rgba(q.k,.42),rgba(q.k,0)); c.fillRect(-76,-76,152,152); c.restore(); }); c.save(); c.globalAlpha=al*.8; c.translate(tx,ty); blit(c,p); c.restore(); }); c.restore(); }
function dimmer(c){ if(rec<.02) return; if(!dimC){ const f=.25; dimC=mk(V.bw*f,V.vh*f); const g=dimC.getContext('2d'); g.scale(f,f); g.translate(-V.bx,-V.y); g.fillStyle='rgba(26,8,54,.66)'; g.fillRect(V.bx-9,V.y-9,V.bw+99,V.vh+99); g.globalCompositeOperation='destination-out'; for(const [x,y,r,a] of [[640,430,330,.95],[330,360,130,.5],[800,330,190,.5],[790,220,150,.5]]){ g.save(); g.translate(x,y); g.scale(1,.72); g.fillStyle=(()=>{ const q=g.createRadialGradient(0,0,0,0,0,r); q.addColorStop(0,`rgba(0,0,0,${a})`); q.addColorStop(.45,`rgba(0,0,0,${a*.8})`); q.addColorStop(1,'rgba(0,0,0,0)'); return q; })(); g.fillRect(-r,-r,r*2,r*2); g.restore(); } }
  c.save(); c.globalAlpha=rec; c.drawImage(dimC,V.bx,V.y,dimC.width*4,dimC.height*4); c.restore(); }
function energyBar(c,x,y,e){ const q=clamp(Math.round(e*2),0,14); blit2(c,spr('en'+q,[-31,-9,62,18],c=>{ F(c,pr(-28,-6,56,12,5),'#4a2f66',{lw:2.4,s:0,l:0}); const k=q>=8?'#4fe08a':q>=4?'#ffc928':'#ff5340'; for(let i=0;i<7;i++){ const f=clamp(q/2-i,0,1), X=-25+i*7.25; c.fillStyle='#24103a'; c.fill(pr(X,-3.4,6,6.8,1.5)); if(f){ c.fillStyle=k; c.fill(pr(X,-3.4,6*f,6.8,1.5)); c.fillStyle='rgba(255,255,255,.55)'; c.fillRect(X+1,-2.6,6*f-2,1.8); } } }),x,y); }
function blit2(c,s,x,y){ const k=V.k; c.drawImage(s.q,Math.round((s.x+x)*k)/k,Math.round((s.y+y)*k)/k,s.w,s.h); }
const ANCHOR={}; for(const k in OBJ){ const s=LU.SPOTS[k]; let [x,y]=P(s.gx,s.gy); if(isF(k)){ const f=FURN[k]; [x,y]=P(f[0]+f[2]/2,f[1]+f[3]/2); } ANCHOR[k]={x,y,r:isF(k)?(k==='hottub'?92:62):44}; }
function marks(c,t,top){ if(!glowIds) return; const p=.5+.5*Math.sin(t*5); for(const id of glowIds){ const a=ANCHOR[id]; if(!a) continue; if(!top){ c.save(); c.translate(a.x,a.y); const s=1+p*.07; c.scale(s,s*.5); c.fillStyle=`rgba(255,240,150,${.28+p*.2})`; c.beginPath(); c.arc(0,0,a.r,0,TAU); c.fill(); c.strokeStyle=OUT; c.lineWidth=9; c.stroke(); c.strokeStyle='#ffe95a'; c.lineWidth=5; c.stroke(); c.restore(); }
    else blit2(c,spr('arrow',[-16,-18,32,36],c=>F(c,sv('M-6 -13 L6 -13 L6 0 L13 0 L0 14 L-13 0 L-6 0Z'),'#ffe03a',{lw:3,s:3,l:2})),a.x,a.y-(isF(id)?(id==='arcade'?128:78):id==='drums'?112:id==='guitar'?84:88)-p*7); } }

// ---------------------------------------------------------------- one frame
function render(st,t,dt){ if(!X) return; st=st||{}; last=st; lastT=t; dt=Math.min(.1,dt||0); const it=st.items||{}, song=st.song, c=X;
  const key=Object.keys(FURN).filter(f=>it[f]).join()+'|'+Math.min(8,st.number1s||0); if(!bg||key!==bgKey){ bgKey=key; bake(st); }
  rec+=((song&&song.phase==='record'?1:0)-rec)*Math.min(1,dt*2.6); if(rec<.004&&!(song&&song.phase==='record')) rec=0; vu*=Math.exp(-dt*3); plan(st);
  const used={}; for(const e of men.values()){ step(e,dt,song&&(song.phase==='record')); if(e.key&&!e.path&&!(drag&&drag.id===e.id)) used[e.key]=true; }
  c.setTransform(1,0,0,1,0,0); c.globalAlpha=1; c.globalCompositeOperation='source-over'; c.drawImage(bg,Math.round((V.bx-V.x)*V.k),0); c.setTransform(V.k,0,0,V.k,-V.x*V.k,-V.y*V.k); c.lineJoin='round';
  drawCrowd(c,st,t); blit(c,spr('win',[715,20,270,290],windowFront));
  // the red light over the console, and the street sign flickering on the floor
  if(rec>.3||(song&&song.phase==='record')){ onR(c,0,12,H,c=>{ F(c,pr(150,20,64,17,3),(Math.sin(t*5)>-.4)?'#ff3b50':'#a81f3a',{lw:2.4,s:0,l:1.4}); text(c,'RECORDING',182,29,10,'#fff',{lw:0}); }); }
  drip(c,t); socksLine(c,t); marks(c,t,false);
  for(let i=dots.length-1;i>=0;i--){ const d=dots[i]; d.d+=dt*265; if(d.d>=d.rt.len){ vu=Math.min(1.2,vu+.35); dots.splice(i,1); continue; } if(d.d<0) continue; const [x,y]=along(d.rt,d.d), r=d.g?6:4.6; c.fillStyle=OUT; c.beginPath(); c.arc(x,y-2,r+2.2,0,TAU); c.fill(); c.fillStyle=d.col; c.beginPath(); c.arc(x,y-2,r,0,TAU); c.fill(); c.fillStyle='rgba(255,255,255,.8)'; c.beginPath(); c.arc(x-r*.3,y-2-r*.35,r*.35,0,TAU); c.fill(); }
  // slot everybody between the furniture
  const folk=[...men.values()].filter(e=>!(drag&&drag.id===e.id)).sort((a,b)=>(a.gx+a.gy)-(b.gx+b.gy)); const slots=SEQ.map(()=>[]), placed=[]; let back=[];
  for(const e of folk){ const p=at(e); e.sx=p.x; e.sy=p.y; let s; const seat=!e.path&&SEATED[e.key]!=null&&(e.key==='drums'?e.no===0:e.to&&e.to.sit)?SEATED[e.key]:null;
    if(seat!=null) s=seat; else { let lo=-1, hi=SEQ.length; for(const q of SEQ){ if(!has(st,q)||p.x+30<q.x0||p.x-30>q.x1) continue; const f=q.fp, cx=e.gx, cy=e.gy; let front; if(cx>=f[0]&&cy>=f[1]) front=true; else if((cx<f[0]&&cy>f[3])||(cy<f[1]&&cx>f[2])) front=cx+cy>(f[0]+f[1]+f[2]+f[3])/2; else front=false; if(front) lo=Math.max(lo,q.i); else hi=Math.min(hi,q.i); } s=lo; for(const o of placed) if(Math.abs(o.sx-p.x)<60) s=Math.max(s,o.slot); s=Math.min(s,Math.max(lo,hi-1)); }
    e.slot=s; placed.push(e); (s<0?back:slots[s]).push(e); }
  const person=e=>{ const pose=poseOf(e,st), k=e.key, job=pose==='walk'||pose==='idle'?null:(k&&!isF(k)&&k!=='door'?k:null), pop=e.pop!=null?clamp(1-(t-e.pop)*4,0,1):0, land=e.land!=null?clamp(1-(t-e.land)*5,0,1):0; c.save(); if(e.gone&&!e.path) c.globalAlpha=.4; const q=1+pop*.05-land*.07; if(q!==1){ c.translate(e.sx,e.sy); c.scale(2-q,q); c.translate(-e.sx,-e.sy); }
    LU.chars.draw(c,e.m.look,{x:e.sx,y:e.sy,scale:1,pose,t:t+e.ph,dir:e.dir,instrument:job||undefined,energy01:clamp((e.m.energy??7)/7,0,1),glow:!!(song&&song.phase==='record'&&k&&k===(e.m.st&&e.m.st.spot)&&e.pop!=null&&t-e.pop<.25)||undefined,shadow:!(e.to&&e.to.sit&&!e.path)}); c.restore(); };
  back.forEach(person); const tr=id=>tier(it[id]||1);
  for(const q of SEQ){ if(!has(st,q)) continue; if(q.p) blit(c,spr('p'+q.p,q.box,c=>PROPS[q.p].draw(c))); else { const T=tr(q.o), u=!!used[q.o]; blit(c,spr(q.o+q.part+T+(q.o==='drums'?(st.band&&(st.band.name||st.band)||''):'')+((q.part==='front'&&u&&'guitar bass horn vocals backing'.includes(q.o))?'u':''),q.box,c=>OBJ[q.o][q.part](c,T,st,u)));
      if(q.o==='console') consoleLive(c,t); else if(q.o==='decks') decksLive(c,t,u,T); else if(q.o==='arcade') arcadeLive(c,t,u); else if(q.o==='hottub'&&q.part==='back'){ tubLive(c,t,u); duck(c,t); } }
    slots[q.i].forEach(person); if(q.o==='hottub'&&q.part==='front') steam(c,t); }
  ambientNotes(c,t,dt,used,song);
  dimmer(c); beams(c,t); neonGlow(c,t); marks(c,t,true);
  for(const e of folk) if(!e.gone) energyBar(c,e.sx,e.sy-(e.m.barY||118),e.m.energy??7);
  if(drag){ const e=men.get(drag.id); if(e){ const p=at(e); e.sx=p.x; e.sy=p.y; LU.chars.draw(c,e.m.look,{x:p.x,y:p.y,scale:1.06,pose:'drag',t,dir:e.dir,energy01:clamp((e.m.energy??7)/7,0,1),shadow:false}); energyBar(c,p.x,p.y-122,e.m.energy??7); } }
  for(let i=floats.length-1;i>=0;i--){ const f=floats[i]; f.t+=dt; const e=men.get(f.id); if(f.t>1.15||!e){ floats.splice(i,1); continue; } const s=f.t<.14?.3+f.t/.14*.95:f.t<.24?1.25-(f.t-.14)*2.5:1, y=e.sy-132-f.t*46; c.save(); c.globalAlpha=clamp((1.15-f.t)*4,0,1); c.translate((e.sx||0)+f.dx,y); c.scale(s,s); blit(c,floatSprite(f)); c.restore(); }
  drawBits(c,dt); c.setTransform(1,0,0,1,0,0); }
function neonGlow(c,t){ const f=calm?1:(Math.sin(t*13)*Math.sin(t*2.7)>.86?.35:1)*(.85+.15*Math.sin(t*2)); const s=spr('neon',[660,20,360,300],c=>{ c.save(); c.translate(842,162); c.transform(1,.5,0,1,0,0); c.scale(1,.62); c.fillStyle=rg(c,0,0,170,'rgba(255,79,139,.34)','rgba(255,79,139,.14)','rgba(255,79,139,0)'); c.fillRect(-175,-175,350,350); c.restore(); }); c.save(); c.globalCompositeOperation='lighter'; c.globalAlpha=f*(.6+rec*.4); blit(c,s); c.restore(); }
function ambientNotes(c,t,dt,used,song){ ambT-=dt; if(ambT<0){ ambT=rec>.5?.2:.42; const on=Object.keys(used).filter(k=>ROUTE[k]&&k!=='desk'); if(on.length){ const k=LU.pick(on), a=ANCHOR[k]; ambient.push({x:a.x+(Math.random()-.5)*50,y:a.y-58,t:0,col:CCOL[k],s:Math.random()*6,vx:(Math.random()-.5)*24}); } if(ambient.length>18) ambient.shift(); }
  for(let i=ambient.length-1;i>=0;i--){ const n=ambient[i]; n.t+=dt; if(n.t>1.7){ ambient.splice(i,1); continue; } n.x+=n.vx*dt; c.save(); c.globalAlpha=clamp((1.7-n.t)*1.6,0,1)*.95; c.translate(n.x+Math.sin(n.t*4+n.s)*6,n.y-n.t*42); const s=Math.min(1,n.t*6)*.8; c.scale(s,s); blit(c,spr('an'+n.col,[-10,-18,24,30],c=>{ c.lineJoin='round'; c.strokeStyle=OUT; c.lineWidth=5; c.stroke(noteP); c.fillStyle=n.col; c.fill(noteP); })); c.restore(); } }

// ---------------------------------------------------------------- pointing at things
const HITS={ drums:[540,235,205,175], keys:[440,385,130,90], vocals:[612,400,105,125], backing:[525,425,80,95], guitar:[752,215,130,215], bass:[520,235,250,175], decks:[815,350,150,115], horn:[770,395,115,95], desk:[375,235,125,110], console:[190,290,180,150], sofa:[985,325,175,130], beanbag:[478,488,115,85], arcade:[935,395,90,140], hottub:[612,495,170,125] };
HITS.bass=[520,340,80,75];
function dist(id,x,y){ const h=HITS[id]; const dx=Math.max(h[0]-x,0,x-h[0]-h[2]), dy=Math.max(h[1]-y,0,y-h[1]-h[3]), a=ANCHOR[id]; return Math.hypot(dx,dy)*3+Math.hypot(x-a.x,(y-a.y+34)*1.1)*.4; }
function pick(px,py){ const {x,y}=toWorld(px,py), it=last.items||{}, own=Object.keys(OBJ).filter(k=>!isF(k)||it[k]); const kind=id=>({type:isF(id)?'furniture':'instrument',id});
  if(dropPick){ dropPick=false; let b=null,bd=62; for(const id of own){ if(id==='desk'||id==='console') continue; const d=Math.min(dist(id,x,y),dist(id,x,y+45)); if(d<bd){ bd=d; b=id; } } return b?kind(b):{type:'none',id:null}; }
  let best=null; for(const e of men.values()){ if(e.gone||e.sx==null) continue; const top=e.sy-104, lowY=e.key==='hottub'&&!e.path?e.sy-18:e.sy+6; if(y>top&&y<lowY&&Math.abs(x-e.sx)<(y<e.sy-32?31:20)&&(!best||e.gx+e.gy>best.gx+best.gy)) best=e; } if(best) return {type:'musician',id:best.id};
  let b=null,bd=1e9; for(const id of own){ const h=HITS[id]; if(x<h[0]||y<h[1]||x>h[0]+h[2]||y>h[1]+h[3]) continue; const d=dist(id,x,y); if(d<bd){ bd=d; b=id; } } if(b) return kind(b);
  const o=P(0,0,H), u=x-o[0], v=y-o[1]-u*.5; if(u>WIN.u-8&&u<WIN.u+WIN.w+8&&v>WIN.v-8&&v<WIN.v+WIN.h+10) return {type:'window',id:null}; return {type:'none',id:null}; }
function setDrag(id,px,py){ if(id==null){ if(drag){ const e=men.get(drag.id); if(e){ const g=toGrid(drag.x,drag.y+74); e.gx=clamp(g.gx,.8,11.4); e.gy=clamp(g.gy,.8,11.4); e.z=Math.max(0,P(e.gx,e.gy)[1]-(drag.y+74)); if(e.to) go(e,e.to,last); } dropPick=true; Promise.resolve().then(()=>{ dropPick=false; }); } drag=null; return; }
  const p=toWorld(px,py), e=men.get(id); if(!e) return; if(drag&&drag.id===id&&Math.abs(p.x-drag.x)>1.5) e.dir=p.x>drag.x?1:-1; drag={id,x:p.x,y:p.y}; }
function init(canvas){ cv=canvas; X=cv.getContext('2d',{alpha:false})||cv.getContext('2d'); if(document.fonts&&document.fonts.load) document.fonts.load('20px "Lilita One"').then(()=>{ sprites.clear(); shell=bg=null; },()=>{}); }
const musicianPos=id=>{ const e=men.get(id); return e?at(e):null; };
LU.scene={ init,resize,render,pan,toWorld,toScreen,pick,over:(x,y)=>{ dropPick = true; return pick(x,y); },setDrag,highlight:l=>{ glowIds=l&&l.length?l.slice():null; },burst,fx,musicianPos,statIcon,statIconURL,itemIcon,icons:Object.keys(ICON),_dbg:{V,men,SEQ,sprites} };
})();
