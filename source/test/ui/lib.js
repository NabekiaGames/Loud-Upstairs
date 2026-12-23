// Opens the real build in Chrome with local stand-ins for the two web fonts.
const {chromium}=require('/opt/npm-tools/node_modules/playwright'), {execSync}=require('child_process');
const OUT='/tmp/ui'; require('fs').mkdirSync(OUT,{recursive:true});
const FONT='@font-face{font-family:"Lilita One";src:local("Fira Sans Black"),local("FiraSans-Black");size-adjust:96%}@font-face{font-family:Nunito;font-weight:700 900;src:local("Fira Sans ExtraBold"),local("FiraSans-ExtraBold")}';
async function open(w=1280,h=720,o={}){ execSync('python3 /home/claude/loud/build.py'); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:!!o.touch,reducedMotion:o.calm?'reduce':'no-preference'}), p=await c.newPage(), errs=[];
  await p.route(/googleapis|gstatic/,r=>r.fulfill({contentType:'text/css',body:FONT}));
  p.on('pageerror',e=>errs.push('ERR '+e.message+(e.stack||'').split('\n')[1])); p.on('console',m=>{ if(m.type()==='error') errs.push('LOG '+m.text()); }); await p.goto('file:///home/claude/loud/index.html'); return {b,c,p,errs}; }
module.exports={open,OUT,sleep:t=>new Promise(r=>setTimeout(r,t))};
