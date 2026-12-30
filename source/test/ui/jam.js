// Point at, tap and drag onto instruments: their skills show, and jamming adds +1 to them. node test/ui/jam.js W H
const {open,OUT,sleep}=require('./lib.js');(async()=>{ const W=+process.argv[2]||1280,H=+process.argv[3]||720,{b,p,errs}=await open(W,H,{touch:W<700}); let bad=0;
  const ok=(c,m)=>{ console.log((c?'ok   ':'FAIL ')+m); if(!c) bad++; }, ev=(f,a)=>p.evaluate(f,a), shot=n=>p.screenshot({path:`${OUT}/J${n}-${W}x${H}.png`}), card=()=>ev(()=>{ const e=document.getElementById('peek'); if(e.hidden) return null; const r=e.getBoundingClientRect(); return {t:e.innerText.replace(/\s+/g,' '),in:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}; });
  // A visible spot on the canvas where the game finds the thing asked for
  const spot=(type,id,edge=10)=>ev(([type,id,edge])=>{ for(let y=70;y<innerHeight-60;y+=7) for(let x=edge;x<innerWidth-edge;x+=7){ const q=LU.scene.pick(x,y); if(q.type===type&&(!id||q.id===id)&&document.elementFromPoint(x,y).id==='stage'&&LU.scene.pick(x+4,y+4).id===q.id&&LU.scene.pick(x-4,y-4).id===q.id) return [x,y,q.id]; } return null; },[type,id,edge]);
  try{
    await sleep(400); await ev(()=>{ LU.engine.newGame({band:'Jam',members:LU.engine.starterPool().slice(0,4),story:false}); LU.engine.state.seenTips.lesson='done'; }); await ev(()=>LU.ui._kit.begin()); await sleep(1500); await ev(()=>{ for(const m of LU.engine.state.musicians) m.quirk=null; });
    let found=0; for(const [id,a,c] of [['drums','Rhythm','Creativity'],['keys','Melody','Polish'],['guitar','Creativity','Melody'],['console','Polish','Polish'],['desk','Lyrics','Creativity'],['decks','Rhythm','Polish']]){ const s=await spot('instrument',id); if(!s) continue; found++;
      await p.mouse.move(s[0],s[1]); await sleep(60); const k=await card(); ok(k&&k.t.includes(a)&&k.t.includes(c)&&k.in,'pointing at '+id+': '+(k?k.t:'nothing')); if(id==='drums') await shot('hover'); }
    ok(found>=2,'instruments in reach: '+found); await p.mouse.move(2,H/2); await sleep(80);
    const s=await spot('instrument'); await p.mouse.click(s[0],s[1]); await sleep(120); ok(await card()&&!await ev(()=>LU.ui.isModal()),'a click shows the card and opens nothing'); await p.mouse.move(2,H/2);
    if(W<700){ await p.touchscreen.tap(s[0],s[1]); await sleep(150); ok(await card(),'a finger tap shows the card'); await shot('tap'); }
    // drag somebody on. Near the edge the room slides along with the person, so take one further in who stands still
    let who=await spot('musician',null,60); for(let i=0;i<40;i++){ await sleep(150); const n=await spot('musician',null,60); if(who&&n&&n.join()===who.join()&&i>1) break; who=n; }
    const to=await spot('instrument',['drums','keys','guitar'].includes(s[2])?s[2]:'drums')||await spot('instrument','keys'); ok(who&&to,'someone and somewhere to drag');
    const was=await ev(id=>({...LU.engine.state.musicians.find(m=>m.id===id).stats}),who[2]);
    await p.mouse.move(who[0],who[1]); await p.mouse.down(); await p.mouse.move(who[0]+20,who[1],{steps:3}); await p.mouse.move(to[0],to[1],{steps:6}); await sleep(120); const k=await card(); ok(k&&/Let go to jam/.test(k.t),'card while carrying: '+(k&&k.t)); await shot('drag'); await p.mouse.up(); await sleep(200);
    const st=await ev(id=>{ const m=LU.engine.state.musicians.find(m=>m.id===id); return [m.st.kind,m.st.spot]; },who[2]); ok(st[0]==='jam','they jam on '+st[1]);
    await ev(()=>LU.engine.tick(3.3)); await sleep(1300); await shot('plus'); const r=await ev(([id,was])=>{ const m=LU.engine.state.musicians.find(m=>m.id===id), out={}; for(const k in was) if(m.stats[k]!==was[k]) out[k]=m.stats[k]-was[k]; return [out,LU.engine.instrSkills(m.st.spot)]; },[who[2],was]);
    ok(Object.keys(r[0]).sort().join()===r[1].slice().sort().join()&&Object.values(r[0]).every(n=>n>=1&&n<=2),'jamming added '+JSON.stringify(r[0]));
    await ev(()=>LU.ui._open.menu()); await sleep(400); ok(!await card(),'card goes away behind a menu');
  }catch(e){ console.log('STOP',e.message.split('\n').slice(0,3).join(' ')); bad++; await shot('crash'); }
  const l=errs.filter(e=>!/ERR_FAILED|net::/.test(e)); if(l.length) console.log(l.slice(0,5).join('\n')); console.log(bad||l.length?'FAILED':'all good'); await b.close(); process.exit(bad||l.length?1:0); })();
