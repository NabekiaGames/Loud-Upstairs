// Real clicks from the title to a released song, with checks. node flow.js [w h]
const {open,OUT,sleep}=require('./lib'), [w=1280,h=720]=process.argv.slice(2).map(Number);
(async()=>{ const {b,p,errs}=await open(w,h,{touch:w<700}); const tag=w+'x'+h; let n=0, taps=0, bad=0;
  const ok=(c,m)=>{ console.log((c?'ok   ':'FAIL ')+m); if(!c) bad++; };
  const shot=async k=>{ await sleep(350); await p.screenshot({path:`${OUT}/${tag}-f${String(++n).padStart(2,'0')}-${k}.png`}); };
  const click=async(s,again=3)=>{ if(again===3) taps++; const l=p.locator(s).first(); await l.waitFor({state:'visible',timeout:4000}); await l.evaluate(e=>e.scrollIntoView({block:'nearest'})); const r=await l.boundingBox(); if(!r&&again){ await sleep(150); return click(s,again-1); } const x=r.x+r.width/2, y=r.y+r.height/2;
    const top=await l.evaluate((e,[x,y])=>{ const t=document.elementFromPoint(x,y), a=e.closest('button')||e; return a.contains(t)||(t&&t.className)||'nothing'; },[x,y]); if(top!==true&&again){ await sleep(150); return click(s,again-1); } /* measured in the middle of a redraw: look again */ if(top!==true) throw Error(s+' is covered by '+top); await p.mouse.click(x,y); await sleep(120); }, ev=f=>p.evaluate(f);
  try{
    await shot('title'); await click('text=Start a band'); await click('text=Pick for me'); await shot('pickers'); await click('text=Move in'); for(let k=0;k<4;k++){ await sleep(350); if(await p.locator('.scskip').count()) await p.locator('.scskip').click({force:true}); } await click('.dialog .btn'); await sleep(900); await click('text=I\'ve done this before'); await sleep(600); await shot('room');
    ok(await ev(()=>LU.engine.state.musicians.length===4&&!LU.ui.isModal()),'new game started'); taps=0;
    await click('.nb.record'); await shot('genre'); await click('.gcard'); await click('.tcard'); await click('text=Next'); await shot('writer'); await click('.person'); await click('text=Start writing'); await sleep(2500); await shot('writing');
    ok(await ev(()=>LU.engine.state.song.phase==='write'&&!!LU.engine.state.song.writer),'writing');
    await ev(()=>LU.engine.tick(8)); await sleep(3200); await shot('lineup'); ok(await p.locator('.slots').isVisible(),'line-up opened by itself');
    await click('.panel .x'); await sleep(400); await shot('prompt'); ok(await p.locator('.prompt').isVisible(),'prompt after closing'); await click('.prompt'); for(let i=0;i<4;i++) await click('.tp >> nth='+i); await click('.panel .foot .btn >> nth=-1'); await sleep(2500); await shot('recording');
    ok(await ev(()=>LU.engine.state.song.phase==='record'&&!LU.ui.isModal()),'recording, room visible');
    await click('.btn.solo'); await sleep(300); ok(await ev(()=>LU.engine.paused),'paused for solo');
    for(let i=0;i<14;i++){ await p.keyboard.press('Space'); await sleep(120); } await shot('solo'); 
    const a=await p.evaluate(()=>{ const n=()=>document.querySelectorAll('.led .on').length, b=n(); dispatchEvent(new KeyboardEvent('keydown',{code:'Space',key:' ',repeat:true,cancelable:true})); return [b,n()]; }); ok(a[1]<=a[0],'held key does not repeat');
    for(let i=0;i<60&&await p.locator('#solo').isVisible();i++){ if(!(await p.locator('#solo.over').count())) await p.locator('.tap').dispatchEvent('pointerdown'); else if(i%9===0) await shot('soloend'); await sleep(140); }
    await p.locator('#solo').waitFor({state:'hidden',timeout:6000}); ok(await ev(()=>!LU.engine.paused),'running again');
    await ev(()=>LU.engine.tick(18)); await sleep(4500); await shot('mixer'); await click('.person'); await click('.panel .foot .btn'); await ev(()=>LU.engine.tick(7)); await sleep(2800); await shot('results');
    await click('.dice'); await p.fill('.panel .field','<b>My & Song</b>'); await click('text="Release"'); await sleep(1500); await shot('climb'); await p.locator('text=Continue').waitFor({timeout:15000}); await sleep(300); await shot('released');
    ok(await ev(()=>LU.engine.state.catalog[0].title==='<b>My & Song</b>'&&!document.querySelector('.panel b b')),'title is escaped');
    await click('text=Continue'); await sleep(900); await shot('after'); console.log('taps for a song (with extras):',taps);
    ok(await ev(()=>document.documentElement.scrollHeight<=innerHeight),'page does not scroll');
  }catch(e){ console.log('FAIL',e.message.split('\n').slice(0,4).join(' ')); bad++; await shot('crash'); }
  if(errs.length) console.log([...new Set(errs)].slice(0,8).join('\n')); await b.close(); process.exit(bad||errs.length?1:0); })();
