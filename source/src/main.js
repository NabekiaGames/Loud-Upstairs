// Ties the parts together: loop, dragging, saving, sound and studio effects.
(function(){
const {engine:E, scene:S, ui:U, audio:A, chars:C} = LU, V=LU.saves, $=id=>document.getElementById(id);
const canvas=$('stage'); let edge=null, heard='', started=false, last=performance.now(), saveIn=10;
const hot = () => globalThis.claude && globalThis.claude.hot;
const pack = () => { const s=E.serialize(); return typeof s==='string'?JSON.parse(s):s; };
function save(){ if(!started) return false; try{ return V.write(pack()); }catch(e){ return false; } }
function fit(){ const r=canvas.parentElement.getBoundingClientRect(); S.resize(r.width,r.height,Math.min(2,devicePixelRatio||1)); }
function music(){ if(!started) return; const s=E.state, g=s.song;
  if(!g){ const j=s.musicians.filter(m=>m.st.kind==='jam').map(m=>m.st.spot);
    const st=j.length?null:U.station(); if(st==='off') return A.music({off:true}); if(st) return A.music({genre:st,mode:'record',players:LU.data.genres.find(x=>x.id===st).slots});
    return A.music({genre:null,mode:j.length?'jam':'lounge',players:j}); }
  A.music({genre:g.genre, mode:g.phase==='record'?'record':g.phase==='mix'?'mix':'write', players:Object.keys(g.band||{})}); }
function begin(){ started=true; E.paused=false; const v=E.state.settings||{}; A.setVolumes({music:v.music??.6,sfx:v.sfx??.8}); music(); save(); }

function boot(data){
  S.init(canvas); fit(); U.init(E); wire();
  V.read(); U.onSave(save); U.onRadio(music); if(data&&data.slot) V.use(data.slot); const old=(data&&data.save)||(V.current&&V.data(V.current)); let ok=false;
  if(old){ try{ const r=E.load(old); ok=!r||r.ok!==false; }catch(e){ console.error(e); } }
  if(ok&&E.state&&E.state.musicians&&E.state.musicians.length) begin(); else U.showTitle(E.starterPool());
  U.onNewGame(()=>begin());
  requestAnimationFrame(t=>{ last=t; frame(t); });
}
function frame(t){ requestAnimationFrame(frame); const dt=Math.min(.25,(t-last)/1000); last=t;
  if(started&&!E.paused&&!U.isHeld()) E.tick(dt);
  if(E.state) { S.render(E.state,t/1000,dt); if(started) U.update(E.state,dt); }
  if(edge&&canvas.clientWidth){ const w=canvas.clientWidth, v=edge.x<44?1:edge.x>w-44?-1:0; if(v){ S.pan(v*340*dt); S.setDrag(edge.id,edge.x,edge.y); } } // slide the view while dragging someone to the edge
  if(started){ const k=E.state.musicians.filter(m=>m.st.kind==='jam').map(m=>m.st.spot).join()+(E.state.song?E.state.song.phase:''); if(k!==heard){ heard=k; music(); } }
  if(started&&(saveIn-=dt)<0){ saveIn=10; save(); } }

function wire(){
  let lastPt=0;
  E.on('point',e=>{ S.burst(e.mus,e.stat,e.n,e.gold); const n=performance.now(); if(e.gold||n-lastPt>90){ lastPt=n; A.sfx(e.gold?'gold':'point'); } });
  E.on('jam',e=>{ S.burst(e.mus,'insp',e.n,false); });
  E.on('phase',()=>{ music(); A.sfx('phase'); });
  E.on('release',e=>{ A.sfx('release'); S.fx('coins',{}); music(); save(); });
  E.on('chapter',()=>save()); E.on('levelup',()=>{ S.fx('levelup',{}); A.sfx('levelup'); });
  E.on('challenge',()=>A.sfx('challenge')); E.on('audition',()=>A.sfx('phase')); E.on('trained',e=>{ S.fx('notes',{mus:e.mus}); A.sfx('point'); });
  addEventListener('resize',fit); new ResizeObserver(fit).observe(canvas.parentElement);
  for(const ev of ['pointerdown','keydown']) addEventListener(ev,()=>A.unlock(),{capture:true});
  document.addEventListener('visibilitychange',()=>{ if(document.hidden){ save(); A.suspend(); } else { last=performance.now(); A.resume(); } });
  addEventListener('pagehide',save);
  if(hot()&&hot().snapshot) hot().snapshot(()=>started?{save:pack(),slot:V.current}:{});
  // Dragging: put people on instruments or furniture, tap to open them, drag empty floor to look around.
  let d=null; const at=e=>{ const r=canvas.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; };
  canvas.addEventListener('pointerdown',e=>{ if(!started||U.isModal()) return; const [x,y]=at(e), p=S.pick(x,y);
    d={id:e.pointerId,x,y,lx:x,p,drag:false}; try{ canvas.setPointerCapture(e.pointerId); }catch(_){}});
  canvas.addEventListener('pointermove',e=>{ const [x,y]=at(e);
    if(!d||d.id!==e.pointerId){ if(started&&e.pointerType==='mouse') canvas.style.cursor=S.pick(x,y).type==='musician'?'grab':'default'; return; }
    if(!d.drag&&Math.hypot(x-d.x,y-d.y)>7){ d.drag=true;
      if(d.p.type==='musician'){ const s=E.state, song=s.song; canvas.style.cursor='grabbing'; A.sfx('whoosh');
        const ids=LU.data.furniture.map(f=>f.id).filter(i=>s.items[i]); if(!song||song.phase!=='record') ids.push(...LU.data.instruments.map(i=>i.id).filter(i=>i!=='desk'&&i!=='console'));
        S.highlight(ids); } }
    if(d.drag){ if(d.p.type==='musician'){ S.setDrag(d.p.id,x,y); edge={id:d.p.id,x,y}; } else S.pan(x-d.lx); d.lx=x; } });
  const end=e=>{ if(!d||d.id!==e.pointerId) return; const [x,y]=at(e), g=d; d=null; edge=null; canvas.style.cursor='default';
    if(!g.drag){ if(e.type==='pointerup'){ if(g.p.type==='musician'){ A.sfx('tap'); U.openMusician(g.p.id); } else if(g.p.type==='instrument'&&!E.state.song){ A.sfx('tap'); U.openGenrePicker(); } } return; }
    if(g.p.type!=='musician') return;
    S.setDrag(null); S.highlight(null); const p=S.pick(x,y); let r=null;
    if(e.type==='pointerup'){ if(p.type==='furniture') r=E.rest(g.p.id,p.id); else if(p.type==='instrument'&&p.id!=='desk'&&p.id!=='console') r=E.jam(g.p.id,p.id); else { const m=E.state.musicians.find(m=>m.id===g.p.id); if(m&&(m.st.kind==='rest'||m.st.kind==='jam')) r=E.idle(g.p.id); } }
    if(r&&!r.ok){ U.toast(r.why,'bad'); A.sfx('error'); } else if(r){ A.sfx(p.id==='hottub'?'splash':'tap'); music(); } };
  canvas.addEventListener('pointerup',end); canvas.addEventListener('pointercancel',end);
}
const h=hot(); if(h&&h.ready) h.ready(boot); else boot((h&&h.data)||{});
})();
