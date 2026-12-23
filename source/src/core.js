// Shared helpers. Loaded first. Owned by the lead: do not edit.
(function(){
const LU = globalThis.LU = globalThis.LU || {};
LU.STATS = [
  {id:'lyr', name:'Lyrics',     color:'#c04ff0', dark:'#7a1fa8'},
  {id:'cre', name:'Creativity', color:'#ffc928', dark:'#a87400'},
  {id:'mel', name:'Melody',     color:'#35d07f', dark:'#0f7a45'},
  {id:'rhy', name:'Rhythm',     color:'#ff5340', dark:'#a81f12'},
  {id:'pol', name:'Polish',     color:'#36b6ff', dark:'#0f6ca8'}
];
LU.stat = id => LU.STATS.find(s=>s.id===id);
// Seedable random: const r=LU.rng(5); r() -> 0..1
LU.rng = seed => { let a = seed>>>0; const f = () => { a = a+0x6D2B79F5|0; let t = Math.imul(a^a>>>15,1|a);
  t = t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; f.state = () => a>>>0; return f; };
LU.pick = (arr,r=Math.random) => arr[Math.floor(r()*arr.length)];
LU.clamp = (v,a,b) => v<a?a:v>b?b:v;
LU.lerp = (a,b,t) => a+(b-a)*t;
// 950 -> 950, 12345 -> 12.3K, then M B T aa ab ... so numbers never run out
LU.fmt = n => { n = Number(n)||0; const neg = n<0; n = Math.abs(n); let s;
  if(n<10000) s = Math.floor(n).toLocaleString('en-US');
  else { let e = 0; while(n>=999.5 && e<700){ n/=1000; e++; }
    const u = e<5 ? ['','K','M','B','T'][e] : String.fromCharCode(97+Math.floor((e-5)/26)%26)+String.fromCharCode(97+(e-5)%26);
    s = (n<100?n.toFixed(1).replace(/\.0$/,''):Math.round(n))+u; }
  return (neg?'-':'')+s; };
LU.esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// World is 1280x720. Floor is a 12x12 isometric grid; (0,0) is the BACK corner.
// Left wall runs along gx=0 (gy grows down-left), right wall along gy=0 (gx grows down-right).
LU.WORLD = {w:1280,h:720};
LU.ISO = {ox:640, oy:190, tw:88, th:44, n:12, wall:175};
LU.iso = (gx,gy) => ({x:LU.ISO.ox+(gx-gy)*LU.ISO.tw/2, y:LU.ISO.oy+(gx+gy)*LU.ISO.th/2});
// Where a musician STANDS to use each thing (dir: 1 faces right, -1 faces left)
LU.SPOTS = {
  drums:{gx:3.2,gy:3.2,dir:1},  keys:{gx:3.4,gy:7.4,dir:1},   vocals:{gx:6.4,gy:6.4,dir:1},
  backing:{gx:5.0,gy:8.4,dir:1},guitar:{gx:6.8,gy:3.6,dir:-1},bass:{gx:4.4,gy:5.4,dir:1},
  decks:{gx:8.4,gy:1.9,dir:-1}, horn:{gx:8.4,gy:5.0,dir:-1},
  desk:{gx:1.5,gy:4.6,dir:-1},  console:{gx:1.7,gy:8.6,dir:-1},
  sofa:{gx:10.7,gy:1.7,dir:-1}, arcade:{gx:10.6,gy:4.4,dir:1}, hottub:{gx:9.4,gy:7.4,dir:-1}, beanbag:{gx:7.4,gy:9.2,dir:1},
  train:{gx:10.6,gy:6.0,dir:-1}
};
// Where idle musicians hang around
LU.IDLE = [{gx:5.4,gy:7.2},{gx:7.6,gy:7.0},{gx:5.8,gy:4.6},{gx:7.8,gy:3.2},{gx:3.6,gy:9.0},{gx:8.8,gy:6.2}];
})();
