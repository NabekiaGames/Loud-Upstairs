// Turns smooth drawings into pixel art: every square takes the palette colour most of its area has, then each frame is snapped to the palette.
(function(){
const LU = globalThis.LU, {C,cv} = LU.px, keys = Object.keys(C), PAL = keys.map(k=>[1,3,5].map(i=>parseInt(C[k].slice(i,i+2),16)));
const n32 = c => (255<<24|c[2]<<16|c[1]<<8|c[0])>>>0, P32 = Uint32Array.from(PAL.map(n32));
// closest palette colour for every colour, worked out once in steps of 8. Bright purples and pinks of the first version lean to warm brick and wood
const LUT = new Uint8Array(32768), EXACT = new Int32Array(32768).fill(-1);
for(let i=0;i<32768;i++){ const r = (i>>10)*8+4, g = (i>>5&31)*8+4, b = (i&31)*8+4; let best = 0, bd = 1e9; for(let p=0;p<PAL.length;p++){ const [R,G,B] = PAL[p], m = (r+R)/2, dl = (r*.3+g*.59+b*.11)-(R*.3+G*.59+B*.11), d = (2+m/256)*(r-R)**2+4*(g-G)**2+(2+(255-m)/256)*(b-B)**2+dl*dl*2; if(d<bd){ bd = d; best = p; } } LUT[i] = best; }
const cell = (r,g,b) => (r>>3)<<10|(g>>3)<<5|b>>3; PAL.forEach((c,p)=>{ LUT[cell(...c)] = p; EXACT[cell(...c)] = P32[p]; });
const BAY = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v-7.5)*1.7);
const DARK = keys.indexOf('k');
// src is drawn n times too large. A dark edge wins a square when it fills over a third of it, so outlines stay whole
function shrink(src,n,w,h,sky){ const W = src.width, H = src.height, a = new Uint32Array(src.getContext('2d').getImageData(0,0,W,H).data.buffer), out = cv(w,h), g = out.getContext('2d'), im = g.createImageData(w,h), o = new Uint32Array(im.data.buffer), cnt = new Uint16Array(PAL.length), nn = n*n;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ cnt.fill(0); let solid = 0; for(let j=0;j<n;j++){ const yy = y*n+j; if(yy>=H) break; for(let i=0;i<n;i++){ const xx = x*n+i; if(xx>=W) break; const v = a[yy*W+xx]; if(v>>>24<128) continue; solid++; cnt[LUT[(v>>3&31)<<10|(v>>11&31)<<5|v>>19&31]]++; } }
    if(solid*2<nn) continue; let best = 0; for(let p=1;p<cnt.length;p++) if(cnt[p]>cnt[best]) best = p; if(cnt[DARK]*20>=solid*7) best = DARK; if(sky&&cnt[best]===solid&&sky(x,y)){ const v = a[y*n*W+x*n], q = BAY[(y&3)<<2|x&3], f = s=>{ const z = (v>>s&255)+q; return z<0?0:z>255?31:z>>3; }; best = LUT[f(0)<<10|f(8)<<5|f(16)]; } o[y*w+x] = P32[best]; }
  g.putImageData(im,0,0); return out; }
// light, shade and fading become a fine checker of palette colours
function snap(ctx,w,h){ const im = ctx.getImageData(0,0,w,h), a = new Uint32Array(im.data.buffer); let i = 0; for(let y=0;y<h;y++) for(let x=0;x<w;x++,i++){ const v = a[i], c = (v>>3&31)<<10|(v>>11&31)<<5|v>>19&31; if(EXACT[c]===(v|0)) continue; const q = BAY[(y&3)<<2|x&3]; let r = (v&255)+q, g = (v>>8&255)+q, b = (v>>16&255)+q; r = r<0?0:r>255?255:r; g = g<0?0:g>255?255:g; b = b<0?0:b>255?255:b; a[i] = P32[LUT[(r>>3)<<10|(g>>3)<<5|b>>3]]; } ctx.putImageData(im,0,0); }
LU.pxGrid = {shrink,snap};
})();
