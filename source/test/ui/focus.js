// Keyboard reach, reduced motion, and a held Space, on a fresh game. node focus.js
const {open,OUT,sleep}=require('./lib');
(async()=>{ const {b,p,errs}=await open(1280,720,{calm:true}); const who=()=>p.evaluate(()=>{ const a=document.activeElement; return a.tagName+'.'+a.className; }); let out=[];
  await p.keyboard.press('Tab'); out.push(await who()); await p.keyboard.press('Enter'); await sleep(300); await p.click('text=Pick for me'); await p.focus('.pfoot .btn'); await p.keyboard.press('Enter'); await sleep(900); out.push('modal '+await p.evaluate(()=>LU.ui.isModal()));
  for(let i=0;i<3;i++){ await p.keyboard.press('Tab'); out.push(await who()); } await p.keyboard.press('Enter'); await sleep(300); out.push('modal '+await p.evaluate(()=>LU.ui.isModal())+' '+await who()); console.log(out.join('\n'),errs); await b.close(); })();
