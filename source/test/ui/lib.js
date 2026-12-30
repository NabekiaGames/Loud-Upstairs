// Opens the real build in Chrome with local stand-ins for the two web fonts.
const {execSync}=require('child_process'), fs=require('fs'), ROOT=require('path').resolve(__dirname,'../..'), PW=process.env.PW||'/opt/npm-tools/node_modules/playwright', {chromium}=require(fs.existsSync(PW)?PW:'playwright'), CHROME=process.env.CHROME||'/usr/bin/google-chrome';
const OUT=(process.env.OUT||'/tmp')+(process.env.PIXEL?'/uipx':'/ui'); require('fs').mkdirSync(OUT,{recursive:true});
const FONT='@font-face{font-family:"Lilita One";src:local("Fira Sans Black"),local("FiraSans-Black");size-adjust:96%}@font-face{font-family:Nunito;font-weight:700 900;src:local("Fira Sans ExtraBold"),local("FiraSans-ExtraBold")}';
async function open(w=1280,h=720,o={}){ const px=process.env.PIXEL; if(!process.env.NOBUILD) execSync((process.env.PY||(process.platform==='win32'?'python':'python3'))+' "'+ROOT+'/'+(px?'pixel/':'')+'build.py"'); const b=await chromium.launch(fs.existsSync(CHROME)?{executablePath:CHROME,args:['--no-sandbox']}:{channel:'chrome'});
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:!!o.touch,reducedMotion:o.calm?'reduce':'no-preference'}), p=await c.newPage(), errs=[];
  await p.route(/googleapis|gstatic/,r=>r.fulfill({contentType:'text/css',body:FONT}));
  p.on('pageerror',e=>errs.push('ERR '+e.message+(e.stack||'').split('\n')[1])); p.on('console',m=>{ if(m.type()==='error') errs.push('LOG '+m.text()); }); await p.goto(require('url').pathToFileURL(ROOT+'/'+(px?'pixel/':'')+'index.html').href); return {b,c,p,errs}; }
module.exports={open,OUT,sleep:t=>new Promise(r=>setTimeout(r,t))};
