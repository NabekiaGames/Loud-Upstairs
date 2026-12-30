// Builds once, then runs the screen tests side by side. node test/ui/all.js [first,pixel] [tests] [sizes] [at once]
const {spawn,execSync}=require('child_process'),path=require('path'),os=require('os'),ROOT=path.resolve(__dirname,'..','..'),PY=process.env.PY||(process.platform==='win32'?'python':'python3');
const [V='first,pixel',T='flow,screens,story,lesson,build4,credits',S='1280x720,390x844,844x390',N=Math.max(2,Math.min(6,Math.floor(os.cpus().length/2)))]=process.argv.slice(2);
const jobs=[];
for(const v of V.split(',')){
  execSync(PY+' "'+path.join(ROOT,v==='pixel'?'pixel':'','build.py')+'"');
  for(const s of S.split(',')) for(const t of T.split(',')) jobs.push([v,t,s]);
}
let bad=0;
const run=([v,t,s])=>new Promise(done=>{
  const env={...process.env,NOBUILD:'1'}; if(v==='pixel') env.PIXEL='1'; else delete env.PIXEL;
  const t0=Date.now(), c=spawn(process.execPath,[path.join(__dirname,t+'.js'),...s.split('x')],{env}); let o='';
  c.stdout.on('data',d=>o+=d); c.stderr.on('data',d=>o+=d);
  const k=setTimeout(()=>{ o+='\nSTOP too slow'; c.kill(); },150000);
  c.on('close',code=>{ clearTimeout(k);
    const f=o.split('\n').filter(l=>/FAIL|STOP|ERR |LOG |Error:|overlaps|cut off/.test(l)).slice(0,40), b=code||f.length; if(b) bad++;
    console.log((b?'BAD ':'ok  ')+[v,t,s].join(' ')+' '+Math.round((Date.now()-t0)/1000)+'s'+(f.length?'\n     '+f.join('\n     '):code?' exit '+code:'')); done(); });
});
(async()=>{ const q=jobs.slice(); await Promise.all(Array.from({length:+N},async()=>{ while(q.length) await run(q.shift()); }));
  console.log(bad?bad+' of '+jobs.length+' bad':'all '+jobs.length+' good'); process.exitCode=bad?1:0; })();
