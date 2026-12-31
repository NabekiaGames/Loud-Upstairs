// Bot players for balance. node test/engine/sim.js [hours] [bot,bot] [seeds]
const {LU,E,D} = require('./boot.js');
if(process.env.B) Object.assign(E.B,JSON.parse(process.env.B));
const H = Number(process.argv[2]||1), WHO = (process.argv[3]||'sensible,careless,nobuy').split(','), SEEDS = Number(process.argv[4]||1);
let R;                       // bot's own dice
const pick = a => a[Math.floor(R()*a.length)];
const DEF = {think:14, combo:'smart', line:'best', train:1, items:1, hire:1, jam:1, solo:.65, claim:1, drink:1, rest:1};
const BOTS = {
  sensible:{}, 
  // picks people by comparing the two numbers on the screen, one instrument after another, and thinks a bit longer
  byeye:{think:24,line:'eye',solo:.55}, starter:{think:30,line:'eye',solo:.45,combo:'explore'},
  careless:{think:25,combo:'random',line:'random',solo:.45,buy:'random',rest:0,jam:0},
  nobuy:{train:0,items:0,hire:0},
  jamonly:{songs:0},
  onecombo:{combo:'one'},
  superman:{train:'one'},
  itemsonly:{train:0}, trainonly:{items:0,hire:0},
  // jams everybody until they drop, then waits for them to rest, before every song
  jammer:{think:24,line:'eye',solo:.55,jam:2},
  nosolo:{solo:0,jam:0}, optimal:{think:6,solo:.95}
};
function choose(o){
  const g = E.genreInfo().filter(x=>x.open), all = [];
  for(const x of g) for(const t of E.themeInfo(x.genre.id)) if(t.open) all.push({g:x.genre.id,t:t.theme.id,
    v:(t.tier==null?.95+.15*R():E.B.match[t.tier])*(x.hot?1.2:x.cold?.85:1)*E.repeatMul(x.genre.id,t.theme.id)});
  if(o.combo==='random') return pick(all);
  const si = E.storyInfo(); if(!si.fin&&o.story!==0){ const G = E.state.story, gm = si.missions.find(m=>m.kind==='genres'&&!m.done), gig = si.missions.find(m=>m.kind==='gig'&&!m.locked);
    for(const x of all){ if(gm&&!G.used.includes(x.g)) x.v *= 1.25; if(gig&&G.gig&&G.gig.genres.includes(x.g)) x.v *= .1; } }
  if(o.combo==='explore'&&R()<.35) return pick(all);
  if(o.combo==='one') return all.find(x=>D.match(x.g,x.t)===3);
  return all.reduce((a,b)=>b.v>a.v?b:a);
}
const wait = s => { E.tick(s); };
function spendCoins(o){
  const s = E.state; let guard = 0; const si = E.storyInfo(), left = si.fin?[]:si.missions.filter(m=>!m.done&&!m.locked), pay = left.find(m=>m.kind==='pay');
  if(pay&&o.train) { if(s.coins>=pay.goal) E.storyPay(pay.id); else if(left.length<=2) return; }   // save up once little else is left
  if(o.items) for(const m of left) if(m.kind==='style') for(const x of E.shop().filter(x=>x.kind==='genre'||x.kind==='theme').sort((a,b)=>a.cost-b.cost)) if(x.ok){ E.buy(x.id); break; }
  while(guard++<6){
    const opts = [];
    if(o.train==='one'){ const m = s.musicians[0]; for(const c of E.courseInfo(m.id)) if(c.ok) opts.push({v:9,go:()=>E.train(m.id,c.course.id)}); }
    else if(o.train) for(const m of s.musicians.filter(m=>m.active)) for(const c of E.courseInfo(m.id)) if(c.ok&&(m.energy>=3||o.buy)){
      const role = D.instruments.reduce((a,i)=>m.stats[i.stats[0]]+m.stats[i.stats[1]]>m.stats[a.stats[0]]+m.stats[a.stats[1]]?i:a);
      let g = 0; for(const k in c.gain) g += c.gain[k]*(role.stats.includes(k)?1:.35); const tot = role.stats.reduce((a,k)=>a+m.stats[k],0)/2;
      opts.push({v:g/tot/5/c.cost,go:()=>E.train(m.id,c.course.id),c:1}); }
    if(o.items) for(const x of E.shop()) if(x.ok&&(x.kind==='genre'||x.kind==='theme')){ if(x.cost<s.coins*.5||o.buy) opts.push({v:(x.kind==='genre'?.045:.02)/x.cost,go:()=>E.buy(x.id)}); }
    if(o.items) for(const x of E.shop()) if(x.ok&&x.kind!=='genre'&&x.kind!=='theme'){ const w = x.id==='solo'?.12:x.kind==='furniture'?.02:x.id==='desk'?.16:x.id==='console'?.15:.12*(x.level<9?1:1);
      const B = E.B, f = x.id==='solo'?(Math.pow(1+1/x.level,B.soloPow)-1):B.item/(1+B.item*(x.level-1)); opts.push({v:w*(x.kind==='furniture'?.3/(1+x.level):f)/x.cost,go:()=>E.buy(x.id),b:1}); }
    const sum = m=>Object.values(m.stats).reduce((a,b)=>a+b,0), stuck = s.musicians.filter(m=>m.active&&sum(m)>.8*E.limitOf(m)).length, need = left.some(m=>m.kind==='hire'||m.kind==='talent');
    if(o.hire&&!s.audition&&(s.musicians.length<6||stuck>1||need)) for(const a of E.adInfo()) if(a.ok&&s.coins>a.cost*1.3+a.price*1.1) opts.push({v:(stuck>1||need?9:.12)*(need||stuck>1?a.ad.quality:1)/(stuck>1||need?1:a.cost),go:()=>E.audition(a.ad.id)});
    if(!opts.length) return; 
    if(o.buy==='random'&&R()<.5) return;
    const x = o.buy==='random'?pick(opts):opts.reduce((a,b)=>b.v>a.v?b:a), r = x.go(); if(!r.ok) return;
    if(x.b&&!M.up) M.up = s.time; if(x.c&&!M.tr) M.tr = s.time;
  }
}
function people(o){
  const s = E.state, a = s.audition; 
  if(a&&a.people){ const l = a.people.filter(p=>p.price<=s.coins).sort((x,y)=>E.limitOf(y)-E.limitOf(x)), worst = s.musicians.filter(m=>!m.active||!['write','play','mix','train'].includes(m.st.kind)).sort((x,y)=>E.limitOf(x)-E.limitOf(y))[0];
    if(l.length&&(s.musicians.length<6||(worst&&E.limitOf(l[0])>E.limitOf(worst)*1.1))){ if(s.musicians.length>=8&&worst) E.letGo(worst.id); const r = E.hire(a.people.indexOf(l[0])); if(r.ok){ M.hires = (M.hires||0)+1; if(!r.active&&worst&&worst.active&&E.setActive(worst.id,false).ok) E.setActive(r.musician.id,true); } } else if(l.length) E.passAudition(); else if(s.time-(a.seen=a.seen||s.time)>120) E.passAudition(); }
  if(o.claim) for(const c of s.challenges.slice()) if(c.done) E.claim(c.id);
  for(const m of s.musicians.filter(m=>m.active&&m.st.kind==='idle')){
    if(o.drink&&m.energy<2&&s.drinks>2) E.drink(m.id);
    else if(o.rest&&m.energy<4) for(const f of ['hottub','arcade','beanbag','sofa']) if(s.items[f]&&s.musicians.filter(x=>x.st.spot===f).length<2){ E.rest(m.id,f); break; }
    if(o.jam&&m.st.kind==='idle'&&m.energy>5&&(o.jam>1||s.insp<150)){ const i = pick(D.instruments.slice(0,8)); E.jam(m.id,i.id); }
  }
  for(const m of s.musicians) if(m.st.kind==='jam'&&m.energy<(o.jam>1?1.1:3)) E.idle(m.id);
}
let M;
function play(name,hours,seed){
  const o = {...DEF,...BOTS[name]}; R = LU.rng(seed*7+3); M = {stall:0,ranks:[]};
  const mr = Math.random, r2 = LU.rng(seed); Math.random = r2; E.newGame({band:name,members:E.starterPool().slice(0,4)}); Math.random = mr;
  const end = hours*3600, marks = [600,3600,36000,360000].filter(x=>x<=end), rows = []; let last = 0, prev = 0;
  E.on('city',e=>{ if(E.state!==run) return; const t = E.state.time; M.gap = Math.max(M.gap||0,t-last); last = t; });
  const run = E.state, s = run; M.ch = []; const seenCh = () => { const c = s.story.fin?99:s.story.ch; if(c!==M.c){ M.c = c; const a = s.musicians.filter(m=>m.active), t = a.reduce((x,m)=>x+Object.values(m.stats).reduce((p,q)=>p+q),0)/a.length, l = a.reduce((x,m)=>x+E.limitOf(m),0)/a.length; M.ch.push({chapter:c===99?'END':c+1,min:Math.round(s.time/60),songs:s.stats.songs,city:s.city,level:s.level,stats:Math.round(t),limit:Math.round(l),best:LU.fmt(s.best),coins:LU.fmt(s.coins),perSong:LU.fmt(s.avgSong),top:LU.fmt(E.rivalTop(s.city)),hires:M.hires||0,genres:s.unlocked.genres.length,done:''}); } while(E.nextScene()) E.sceneDone(); if(process.env.MIS&&!s.story.fin) for(const m of E.storyInfo().missions) if(m.done&&!M['d'+s.story.ch+m.id]){ M['d'+s.story.ch+m.id] = 1; M.ch[M.ch.length-1].done += m.id+' '+Math.round(s.time/60)+'  '; } };
  const mark = () => { if(s.musicians.length>4&&!M.h5) M.h5 = s.time; if(s.musicians.length>5&&!M.h6) M.h6 = s.time;  while(marks.length&&s.time>=marks[0]){ const t = marks.shift(), a = s.musicians.filter(m=>m.active), avg = f=>a.reduce((x,m)=>x+f(m),0)/a.length;
    rows.push({bot:name,at:t>=3600?t/3600+' h':t/60+' min',songs:s.stats.songs,city:s.city,'max gap min':((M.gap||0)/60).toFixed(1),level:s.level,stats:LU.fmt(avg(m=>Object.values(m.stats).reduce((x,y)=>x+y))),lvl:Math.round(avg(m=>m.lvl)),items:Math.round(D.instruments.reduce((x,i)=>x+s.items[i.id],0)/10),styles:s.unlocked.genres.length+'/'+s.unlocked.themes.length,solo:s.soloLevel,best:LU.fmt(s.best),coins:LU.fmt(s.coins),perSong:LU.fmt(s.avgSong),drinks:s.drinks,insp:s.insp,band:s.musicians.length}); M.gap = 0; } };
  while(s.time<end){
    seenCh(); if(process.env.STORY&&s.story.fin) break;
    people(o); spendCoins(o); wait(o.think*(.7+.6*R())/2); people(o); if(o.jam>1&&!s.story.fin) { for(let k=0;k<30;k++){ wait(2); people(o); } for(let k=0;k<40&&s.musicians.some(m=>m.active&&m.energy<5);k++){ for(const m of s.musicians) if(m.st.kind==='jam') E.idle(m.id); wait(2); people({...o,jam:0}); } spendCoins(o); } mark();
    if(o.songs===0){ wait(5); continue; }
    const c = choose(o); let r = E.startSong(c.g,c.t); if(!r.ok) throw Error(r.why);
    let n = 0; const until = f => { let k = 0; while(!f()){ people(o); wait(2); if(++k>200){ M.stall++; return; } } };
    const rand = () => { const l = s.musicians.filter(m=>m.active&&m.energy>=1&&['idle','jam','rest'].includes(m.st.kind)); return l.length?pick(l).id:null; };
    const eye = (st,no) => { const l = s.musicians.filter(m=>m.active&&m.energy>=1&&['idle','jam','rest'].includes(m.st.kind)&&!no.includes(m.id)); return l.length?l.reduce((a,m)=>st.reduce((x,k)=>x+m.stats[k],0)>st.reduce((x,k)=>x+a.stats[k],0)?m:a).id:null; };
    const job = f => until(()=>{ const id = o.line==='random'?rand():f(); return id; });
    job(E.bestWriter); r = E.setWriter(o.line==='random'?rand():o.line==='eye'?eye(['lyr','cre'],[]):E.bestWriter()); if(!r.ok) M.stall++;
    until(()=>s.song.phase==='pickBand'); wait(o.think*.15);
    let band; until(()=>{ if(o.line==='eye'){ band = {}; for(const i of D.genres.find(g=>g.id===c.g).slots){ const id = eye(D.instruments.find(x=>x.id===i).stats,Object.values(band)); if(id) band[i] = id; } return Object.keys(band).length>=Math.min(4,s.musicians.filter(m=>m.active&&m.st.kind!=='train').length)||n++>8; } if(o.line!=='random'){ band = E.bestBand(); return Object.keys(band).length>=Math.min(4,s.musicians.filter(m=>m.active&&m.st.kind!=='train').length)||n++>8; }
      const l = s.musicians.filter(m=>m.active&&m.energy>=1&&['idle','jam','rest'].includes(m.st.kind)), sl = D.genres.find(g=>g.id===c.g).slots; band = {}; l.forEach((m,i)=>band[sl[i]]=m.id); return l.length>1||n++>8&&l.length; });
    r = E.setBand(band); if(!r.ok) throw Error(name+' '+r.why);
    const ids = Object.values(band); wait(2);
    while(s.song.phase==='record'){ if(o.solo){ const id = ids.find(i=>E.canSolo(i).ok); if(id){ E.soloStart(id); E.soloEnd({hit:LU.clamp(o.solo+R()*.3-.15,0,1)}); } } people({...o,jam:0}); wait(2); }
    job(E.bestMixer); wait(o.think*.1); r = E.setMixer(o.line==='random'?rand():o.line==='eye'?eye(['pol'],[]):E.bestMixer()); if(!r.ok) M.stall++;
    until(()=>s.song.phase==='name'); wait(o.think*.2);
    r = E.release(''); if(!r.ok) throw Error(r.why); const q = r.result;
    if(q.rank&&!M.top10) M.top10 = s.time; if(q.rank===1&&!M.one) M.one = s.time; M.ranks.push(q.rank||11);
    if(process.env.LOG&&s.stats.songs<=+process.env.LOG) console.log(Math.round(s.time)+'s',q.genre,q.theme,'tier',q.tier,'score',q.score,'/',Math.round(E.rivalTop(s.city-(q.rank===1?1:0))),'rank',q.rank,'+'+q.coins,'fans',q.fans,'L'+s.level,'rep',q.repeat,'coins',s.coins,JSON.stringify(q.points));
    mark();
  }
  for(const k of ['coins','fans','insp','best']) if(!Number.isFinite(s[k])) throw Error('bad number '+k);
  if(process.env.STORY){ if(+process.env.STORY>1||seed===1) console.table(M.ch); }
  const m = x => x?(x/60).toFixed(1):'-';
  return {rows,first:{bot:name,seed,'story ends':s.story.fin&&s.story.end?(s.story.end/3600).toFixed(1)+' h':'ch '+(s.story.ch+1),hires:M.hires||0,'first upgrade':m(M.up),'first training':m(M.tr),'first top 10':m(M.top10),'first number 1':m(M.one),'5th/6th member':m(M.h5)+' / '+m(M.h6),stalls:M.stall,'number 1 share':(M.ranks.filter(r=>r===1).length/Math.max(1,M.ranks.length)).toFixed(2),'chart share':(M.ranks.filter(r=>r<11).length/Math.max(1,M.ranks.length)).toFixed(2)}};
}
const F = [], ALL = [], T = [], t0 = Date.now();
for(const w of WHO) for(let k=1;k<=SEEDS;k++){ const x = play(w,H,k); F.push(x.first); if(k===1) T.push(...x.rows); ALL.push(...x.rows); }
if(process.env.AVG){ const G = {}; for(const r of ALL){ const g = G[r.bot+' '+r.at] = G[r.bot+' '+r.at]||{n:0,city:0,level:0}; g.n++; g.city += r.city; g.level += r.level; g.gap = (g.gap||'')+' '+r['max gap min']; } for(const k in G) console.log(k,'city',G[k].city/G[k].n,'level',G[k].level/G[k].n,'gap',G[k].gap); console.log('first top 10:',F.map(f=>f.bot[0]+f['first top 10']).join(' ')); console.log('chart share:',F.map(f=>f.bot[0]+f['chart share']).join(' ')); console.log('first number 1:',F.map(f=>f.bot[0]+f['first number 1']).join(' ')); process.exit(); }
console.table(F); console.table(T); console.log('cpu',Date.now()-t0,'ms');
