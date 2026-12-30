// Pixel version: the palette, and helpers that only ever fill whole pixels.
(function(){
const LU = globalThis.LU;
const C = {k:'#1b1b2a',n:'#33415c',b:'#4f7ea8',c:'#9fd0d6',w:'#f4efdc',A:'#c4c2bd',a:'#8b8b8f',f:'#f6d3a6',s:'#dfa56e',t:'#b97a4b',d:'#8a5a3c',e:'#573629',o:'#d97b3a',r:'#b23a3a',m:'#6d2f3f',g:'#3f6b4a',l:'#8fae4f',y:'#ecc94b',p:'#d98aa6',v:'#7d5a9c'};
const DARK = {w:'A',A:'a',a:'n',c:'b',b:'n',n:'k',f:'s',s:'t',t:'d',d:'e',e:'k',o:'r',r:'m',m:'k',y:'o',l:'g',g:'n',p:'v',v:'n',k:'k'}, LITE = {A:'w',a:'A',b:'c',n:'b',s:'f',t:'s',d:'t',e:'d',o:'y',r:'o',m:'r',y:'w',g:'l',l:'y',p:'f',v:'p',k:'n',c:'w',w:'w',f:'w'};
const rgb = h => [1,3,5].map(i=>parseInt(h.slice(i,i+2),16)), keys = Object.keys(C), RGB = keys.map(k=>rgb(C[k])), memo = {};
// the closest palette letter for any colour. ok limits the choice
function near(h,ok){ if(!h) return 'k'; if(C[h]) return h; const id = h+(ok||''); if(memo[id]) return memo[id]; const q = h.length===4 ? '#'+[...h.slice(1)].map(x=>x+x).join('') : h, [r,g,b] = rgb(q); let best = 'k', bd = 1e9;
  keys.forEach((k,i)=>{ if(ok&&!ok.includes(k)) return; const [R,G,B] = RGB[i], m = (r+R)/2, dl = (r*.3+g*.59+b*.11)-(R*.3+G*.59+B*.11), d = (2+m/256)*(r-R)**2+4*(g-G)**2+(2+(255-m)/256)*(b-B)**2+dl*dl*2; if(d<bd){ bd = d; best = k; } }); return memo[id] = best; }
const cv = (w,h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const R = (c,x,y,w,h,k) => { if(w<=0||h<=0) return; c.fillStyle = C[k]||k; c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); };
const D = (c,x,y,w,h,k,o=0) => { c.fillStyle = C[k]||k; for(let j=0;j<h;j++) for(let i=(j+o)&1;i<w;i+=2) c.fillRect(x+i,y+j,1,1); };           // checker dither
const E = (c,cx,cy,rx,ry,k) => { c.fillStyle = C[k]||k; for(let j=-ry;j<=ry;j++){ const w = Math.floor((rx+.35)*Math.sqrt(Math.max(0,1-(j/(ry+.35))**2))); c.fillRect(cx-w,cy+j,2*w+1,1); } };
const L = (c,x0,y0,x1,y1,k,t=1) => { c.fillStyle = C[k]||k; x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1); const n = Math.max(Math.abs(x1-x0),Math.abs(y1-y0))||1; for(let i=0;i<=n;i++) c.fillRect(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),t,t); };
const S = (c,x,y,rows,map) => { (typeof rows==='string'?rows.trim().split(/\s*\n\s*|\s+/):rows).forEach((row,j)=>{ for(let i=0;i<row.length;i++){ let k = row[i]; if(k==='.') continue; if(map&&map[k]) k = map[k]; c.fillStyle = C[k]||k; c.fillRect(x+i,y+j,1,1); } }); };
// draw something on its own sheet, put a dark edge round it, then lay it down
const pool = []; function edged(c,w,h,ox,oy,fn,k='k'){ const q = pool.pop()||cv(8,8); if(q.width<w||q.height<h){ q.width = Math.max(q.width,w); q.height = Math.max(q.height,h); } const g = q.getContext('2d',{willReadFrequently:true}); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,q.width,q.height); g.translate(ox,oy); fn(g); g.setTransform(1,0,0,1,0,0);
  const im = g.getImageData(0,0,w,h), a = im.data, o = new Uint8Array(w*h), [r,gg,b] = rgb(C[k]); for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const i = y*w+x; if(a[i*4+3]) continue; if((x&&a[i*4-1])||(x<w-1&&a[i*4+7])||(y&&a[(i-w)*4+3])||(y<h-1&&a[(i+w)*4+3])) o[i] = 1; }
  for(let i=0;i<w*h;i++) if(o[i]){ a[i*4]=r; a[i*4+1]=gg; a[i*4+2]=b; a[i*4+3]=255; } g.putImageData(im,0,0); c.drawImage(q,0,0,w,h,-ox,-oy,w,h); pool.push(q); }
// 3 by 5 capitals and a rounder 5 by 7 set for signs
const F3 = {}; ('A.#.#.#####.##.# B##.#.###.#.###. C.###..#..#...## D##.#.##.##.###. E####..##.#..### F####..##.#..#.. G.###..#.##.#.## H#.##.#####.##.# I###.#..#..#.### J..#..#..##.#.#. K#.##.###.#.##.# L#..#..#..#..### N##.#.##.##.##.# O.#.#.##.##.#.#. P##.#.###.#..#.. Q.#.#.##.#.#..## R##.#.###.#.##.# S.###...#...###. T###.#..#..#..#. U#.##.##.##.#### V#.##.##.##.#.#. X#.##.#.#.#.##.# Y#.##.#.#..#..#. Z###..#.#.#..### 0####.##.##.#### 1.#.##..#..#.### 2###..#####..### 3###..#.##..#### 4#.##.####..#..# 5####..###..#### 6####..####.#### 7###..#..#..#..# 8####.#####.#### 9####.####..####').split(' ').forEach(s=>F3[s[0]]=s.slice(1).match(/.{3}/g));
F3.M=['#...#','##.##','#.#.#','#...#','#...#']; F3.W=['#...#','#...#','#.#.#','##.##','#...#']; F3['!']=['#','#','#','.','#']; F3['+']=['...','.#.','###','.#.','...']; F3['.']=['.','.','.','.','#']; F3['-']=['..','..','##','..','..']; F3['%']=['#.#','..#','.#.','#..','#.#']; F3["'"]=['#','#','.','.','.']; F3[' ']=['..','..','..','..','..'];
const wide = (t,k=1) => [...String(t).toUpperCase()].reduce((n,ch)=>n+((F3[ch]||F3[' '])[0].length+1)*k,0)-k;
const T = (c,t,x,y,col,k=1,shade) => { for(const ch of String(t).toUpperCase()){ const g = F3[ch]||F3[' ']; g.forEach((row,j)=>{ for(let i=0;i<row.length;i++) if(row[i]==='#'){ if(shade) R(c,x+i*k,y+j*k+k,k,k,shade); } }); g.forEach((row,j)=>{ for(let i=0;i<row.length;i++) if(row[i]==='#') R(c,x+i*k,y+j*k,k,k,col); }); x += (g[0].length+1)*k; } return x; };
const TC = (c,t,x,y,col,k,shade) => T(c,t,Math.round(x-wide(t,k)/2),y,col,k,shade);
LU.px = {C,DARK,LITE,near,dk:k=>DARK[k]||'k',lt:k=>LITE[k]||'w',cv,R,D,E,L,S,edged,T,TC,wide};
})();
