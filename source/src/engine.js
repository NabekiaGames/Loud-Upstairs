// Game rules. Plain JSON state, no DOM: runs in the browser and in Node.
(function(){
const LU = globalThis.LU, clamp = LU.clamp;
const D = () => LU.data;
const SIDS = LU.STATS.map(s=>s.id);

// ---------- balance numbers (tuned with test/engine/sim.js) ----------
const B = {
  bars:7, idle:.1, writeT:10, recT:20, mixT:8, jamT:3.5, jamInsp:5, jamUp:1,   // each round of jamming: seconds, inspiration, and points in every skill the instrument uses
  soloCost:30,
  home:1.25,   // more points in songs of a musician's own kind of music: writing, playing, solos and mixing
  gapW:.8, gapP:1.45, gapM:.65,          // seconds between points
  pop:.2, gold:.05, goldX:3,             // size of one point pop per stat point
  slot:[1.15,1.1,1.05,1,.85,.75],        // how much each slot of a genre matters
  item:.12, soloPow:.25, soloPops:8,
  match:[.62,.8,1.05,1.35], hot:1.2, cold:.85,
  rep:[.35,.3,.25,.2,.16,.12,.08,.05], repX:1.2,
  T0:60, gain:5, tierGain:[1,1.3,1.65,2.05,2.5], tierLevel:[1,3,6,10,15], tierHome:[1,1.3,1.9,2.9,4.2], trainPow:1.9,
  practice:.05,
  itemCost:70, itemPow:2.6, soloItem:90, furnPow:2.4,
  coin:.6, royalty:.35, fan:.16,
  price:2, perfectPay:.3, hotPay:.15, rankPay:[1.5,.8,.6,.35,.35,.2,.2,.2,.2,.2], levelPay:.8,   // prices, and what each kind of success adds to a payout
  start:{genres:5,themes:7}, extra:{genres:10,themes:20},   // what each new game deals out: open at the start, and for sale
  style:{genres:[600,1.85],themes:[200,1.4]},                // first price, and how much dearer each next one gets
  eco:2,                                 // money scale of a save; older saves are converted in load()
  soft:[.7,.85], R0:1450, Rc:6, Rq:2.45,                 // rivals: R0*(1+c/Rc)^Rq, times how far their label has come
  labK:.072, labP:1.2, lead:.9, idleAfter:90, quietAfter:8, // each studio upgrade lifts a label's songs: (1+labK*upgrades)^labP. Labels stand still while nobody plays
  limit:{start:280, base:7, lv:4, pow:1.6, ad:[.75,1,1.3], room:1.5},   // how far people can grow: starters, then new people by fan level and ad
  fanBase:45, fanPow:2.5,
  trend:240, maxActive:6, maxBand:12,
  hirePow:1.3, hireUp:1.165,                                              // every hire makes the next one this much dearer
  adOpen:[[0,1],[1,3],[2,6]],                                // when each kind of audition opens: story chapter (0 is the first), or fan level when there is no story
  room:[{cost:25000,add:4,open:[2,6]},{cost:100000,add:4,open:[4,14]}]   // more places in the band, one after the other
};
const INSTR_COST = {vocals:1.1,backing:.8,guitar:1,bass:.9,drums:1,keys:1.05,decks:1.05,horn:.9,desk:.9,console:.95};
const SEATS = {sofa:2,beanbag:1,arcade:1,hottub:2};
const JOBS = {write:1,play:1,mix:1};
const BIG = 1e200;

let S = null;
const subs = {};
const on = (t,f) => { (subs[t]=subs[t]||[]).push(f); return () => { subs[t]=subs[t].filter(x=>x!==f); }; };
const emit = (t,e={}) => { for(const f of (subs[t]||[]).slice()){ try{ f(e); }catch(err){ if(globalThis.console) console.error(err); } } };
const no = why => ({ok:false,why});
const fin = (v,d=0) => { v = Number(v); return Number.isFinite(v) ? v : v===Infinity ? BIG : d; };
const cap = v => clamp(fin(v),0,BIG);

// Random numbers live in the save, so a loaded game carries on the same way.
function rnd(){ const a = S.seed = (S.seed+0x6D2B79F5)|0; let t = Math.imul(a^a>>>15,1|a); t = t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }
const between = (a,b,r=rnd) => a+(b-a)*r();
const roundR = x => x>1e6 ? Math.round(x) : Math.max(1,Math.floor(x+rnd()));   // fair rounding

// ---------- lookups ----------
const by = (list,id) => (D()[list]||[]).find(x=>x.id===id) || null;
const genre = id => by('genres',id), theme = id => by('themes',id), instr = id => by('instruments',id), furn = id => by('furniture',id);
const ST = () => LU.story;
const mus = id => S && S.musicians.find(m=>m.id===id) || null;
const active = () => S.musicians.filter(m=>m.active);
const total = m => SIDS.reduce((a,s)=>a+m.stats[s],0);
const strength = m => Math.max(.2,total(m)/B.T0);
const capOf = (m,s) => m.cap&&m.cap[s]>0 ? m.cap[s] : BIG;
const capSum = m => SIDS.reduce((a,s)=>a+(m.cap?m.cap[s]:0),0);
const perk = key => { let v = 1; for(const p of (S&&S.story&&S.story.perks)||[]) v *= (ST().perks[p]||{})[key]||1; return v; };
const lvlOf = m => Math.max(1,1+Math.floor((Math.sqrt(strength(m))-1)*12));
const quirk = m => { const q = by('quirks',m.quirk); return q&&q.effect||{}; };
const qmul = (m,key) => { const e = quirk(m), v = typeof e[key]==='number' ? e[key] : e[key] ? e.mul : 1; return v>0 ? v : 1; };   // {rest:1.4} or {stat:'lyr',mul:1.15}
const statMul = (m,s) => quirk(m).stat===s ? qmul(m,'stat') : 1;
const atHome = (m,g) => { const G = genre(g); return !!(G&&m&&m.family===G.family); };   // the genre is their own kind of music
const famMul = (m,g) => { const G = genre(g); return (atHome(m,g)?B.home:1)*(G && quirk(m).family===G.family ? qmul(m,'family') : 1); };
const useOf = (m,bars) => bars*qmul(m,'energyUse');
const free = m => m.active && !JOBS[m.st.kind] && m.st.kind!=='train';
const able = (m,bars=1) => free(m) && m.energy>=bars-1e-9;
const eMul = e => .5+.5*clamp((e+1)/6,0,1);
const soloMul = L => Math.pow(L,B.soloPow);   // slow growth, so solos never drown out the band
const itemMul = id => 1+B.item*((S.items[id]||1)-1);
const setSt = (m,kind='idle',spot=null,t=0) => { m.st = {kind,spot,left:t,total:t}; m.clk = 0; };
const cityName = i => D().cityName(i,S?S.tour:0);
const need = L => L<=1 ? 0 : Math.round(cap(B.fanBase*Math.pow(L-1,B.fanPow)*Math.pow(1+(L-1)/12,2)));

function whyBusy(m){
  if(!m) return 'That person is not in the band.';
  if(!m.active) return `${m.name} is not in the room right now.`;
  return {write:`${m.name} is busy writing.`,play:`${m.name} is busy recording.`,mix:`${m.name} is busy mixing.`,train:`${m.name} is busy training.`}[m.st.kind] || '';
}
const whyTired = (m,b=1) => whyBusy(m) || (m.energy<b-1e-9 ? (b>1?`${m.name} needs ${b} energy for that.`:`${m.name} is too tired. Try a rest or a drink.`) : '');

// ---------- people ----------
let nextId = 1;
// Everybody has a limit for each stat. It is highest in what they are good at, with the odd hidden talent.
function limits(r,stats,w,sum){ const c = {}, v = {}; let t = 0; for(const s of SIDS){ v[s] = Math.pow(w[s],1.15)*between(.8,1.25,r); t += v[s]; } for(const s of SIDS) c[s] = Math.max(Math.ceil(stats[s]*B.limit.room),Math.round(sum*v[s]/t)); return c; }
function makeMusician(r,target,favId,limit){
  const ins = D().instruments.filter(i=>i.id!=='desk'&&i.id!=='console');
  const fav = instr(favId) || LU.pick(ins,r), fam = LU.pick(D().families,r), q = LU.pick(D().quirks,r);
  const w = {}; let sum = 0;
  for(const s of SIDS){ w[s] = fav.stats.includes(s) ? between(1.7,2.5,r) : between(.6,1.25,r); sum += w[s]; }
  const stats = {}; for(const s of SIDS) stats[s] = Math.max(1,Math.round(target*w[s]/sum));
  const seed = Math.floor(r()*1e9);
  let look = {seed}; if(LU.chars&&LU.chars.randomLook){ try{ look = LU.chars.randomLook(LU.rng(seed),fam.id); }catch(e){} }
  const m = {id:'m'+(nextId++)+'x'+Math.floor(r()*46656).toString(36), name:D().personName(r), look, family:fam.id, quirk:q?q.id:null, stats, cap:limits(r,stats,w,limit||B.limit.start*between(.92,1.08,r)), lvl:1, energy:B.bars, active:true, st:{kind:'idle',spot:null,left:0,total:0}, clk:0, xp:{}, songs:0};
  m.lvl = lvlOf(m); return m;
}
let pool = [];
function starterPool(){
  const r = LU.rng((Math.random()*4294967296)>>>0), roles = ['vocals','guitar','bass','drums','keys','decks','horn','backing'];
  for(let i=roles.length-1;i>0;i--){ const j = Math.floor(r()*(i+1)); [roles[i],roles[j]] = [roles[j],roles[i]]; }
  const names = new Set();
  pool = roles.map(x=>{ let m; for(let k=0;k<9;k++){ m = makeMusician(r,B.T0*between(.94,1.06,r),x); if(!names.has(m.name)) break; } names.add(m.name); return m; });
  return pool;
}

// ---------- new game, save, load ----------
function blank(){
  const items = {}; for(const i of D().instruments) items[i.id] = 1;
  items[(furn('sofa')||D().furniture[0]).id] = 1;
  return {v:1, seed:(Math.random()*4294967296)|0, band:'The Band', time:0, eco:B.eco, coins:120, fans:0, level:1, insp:35, drinks:3, city:0,
    musicians:[], items, soloLevel:1, tour:0, unlocked:{genres:[],themes:[]}, forSale:{genres:[],themes:[]}, bought:{genres:0,themes:0}, known:{}, recent:[], trend:{hot:[],cold:[],left:B.trend},
    song:null, room:0, hires:0, charts:[], catalog:[], best:0, number1s:0, royalties:[], audition:null, challenges:[],
    stats:{songs:0,solos:0,jams:0,trained:0,upgrades:0,hired:0,top10:0,perfects:0,coins:0,points:0}, settings:{music:.6,sfx:.8}, seenTips:{},
    tries:0, avgSong:220, avgFans:30, avgPts:300, avgStat:{lyr:85,cre:110,mel:80,rhy:50,pol:45}, lastRank:11, royAcc:0, royClk:0, rivalClk:50, chSeq:1, rt:0, act:0, miss:0, usual:{}, soft:1, labLv:{}, story:newStory(true)};
}
const shuffled = l => { const a = l.slice(); for(let i=a.length-1;i>0;i--){ const j = Math.floor(rnd()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; };
// Each new game is dealt its own styles: a few open at once, some for sale in the store, the rest sit this game out.
// Every opening genre gets at least one perfect topic among the opening topics, and the genres come from several families.
function deal(){
  const G = D().genres, T = D().themes, ng = B.start.genres, nt = B.start.themes; let best = null;
  for(let k=0;k<400;k++){
    const g = shuffled(G), t = shuffled(T), a = g.slice(0,ng), b = t.slice(0,nt), fams = new Set(a.map(x=>x.family)).size;
    const lonely = a.filter(x=>!b.some(y=>D().match(x.id,y.id)===3)).length, wasted = b.filter(y=>!a.some(x=>D().match(x.id,y.id)>=2)).length, bad = lonely*3+wasted+Math.max(0,4-fams);
    if(!best||bad<best.bad) best = {bad,g,t}; if(!bad) break;
  }
  const id = x => x.id; S.unlocked = {genres:best.g.slice(0,ng).map(id),themes:best.t.slice(0,nt).map(id)};
  S.forSale = {genres:best.g.slice(ng,ng+B.extra.genres).map(id),themes:best.t.slice(nt,nt+B.extra.themes).map(id)}; S.bought = {genres:0,themes:0};
}
function newGame(o={}){
  let ms = (o.members||[]).map(m=>typeof m==='string'?pool.find(p=>p.id===m):m).filter(Boolean).slice(0,B.maxActive);
  if(!ms.length) ms = starterPool().slice(0,4);
  S = blank();
  S.band = String(o.band||'').replace(/\s+/g,' ').trim().slice(0,28) || D().bandName(rnd);
  S.musicians = ms.map(m=>fixMus(JSON.parse(JSON.stringify(m)))).filter(Boolean);
  S.tour = 1+Math.floor(rnd()*1e6); deal(); newTrend(true); S.trend.cold = []; S.charts = [newChart()];
  while(S.challenges.length<3) S.challenges.push(newChallenge());
  S.story = newStory(o.story!==false); if(!S.story.fin) openChapter(0); labelNews();
  E.paused = false; return {ok:true};
}
const obj = x => x && typeof x==='object' && !Array.isArray(x) ? x : {};
const arr = x => Array.isArray(x) ? x : [];
const str = (x,d,n=60) => typeof x==='string' && x.trim() ? x.slice(0,n) : d;
function fixMus(m){
  if(!m||typeof m!=='object') return null;
  const st = obj(m.stats), stats = {}; for(const s of SIDS) stats[s] = clamp(Math.round(fin(st[s],8)),1,BIG);
  const t = obj(m.st), xp = {}; for(const s of SIDS) xp[s] = clamp(fin(obj(m.xp)[s]),0,1);
  const cp = obj(m.cap), cap0 = {}; let all = 0; for(const s of SIDS) all += stats[s]; for(const s of SIDS) cap0[s] = cp[s]>0 ? Math.max(stats[s],Math.round(cap(cp[s]))) : Math.round(Math.max(stats[s]*1.4,B.limit.start*stats[s]/all));   // people from older saves get some room too
  const out = {...m, cap:cap0, id:str(m.id,'m'+(nextId++)+'z'+Math.floor(Math.random()*1e6)), name:str(m.name,'Sam',40), look:m.look&&typeof m.look==='object'?m.look:{seed:1},
    family:by('families',m.family)?m.family:(D().families[0]||{}).id, quirk:by('quirks',m.quirk)?m.quirk:null, stats, xp,
    energy:clamp(fin(m.energy,B.bars),0,B.bars), active:m.active!==false, clk:clamp(fin(m.clk),0,10), songs:cap(m.songs),
    st:{kind:['idle','rest','jam','write','play','mix','train'].includes(t.kind)?t.kind:'idle', spot:LU.SPOTS[t.spot]?t.spot:null, left:clamp(fin(t.left),0,60), total:clamp(fin(t.total),0,60)}};
  if(t.course&&by('courses',t.course)) out.st.course = t.course;
  if(t.gain&&typeof t.gain==='object'){ out.st.gain = {}; for(const s of SIDS) if(t.gain[s]>0) out.st.gain[s] = cap(t.gain[s]); }
  out.lvl = lvlOf(out); return out;
}
// Saves from before the new topics and money scale: rename the topics, and lift money so it buys what it used to
function modern(o){
  const al = D().themeAlias||{}, t = x => al[x]||x; if(o.eco>=B.eco) return o; o = JSON.parse(JSON.stringify(o));
  const u = obj(o.unlocked); if(Array.isArray(u.themes)) u.themes = [...new Set(u.themes.map(t))];
  const k = obj(o.known); for(const p of Object.keys(k)) if(al[p.split('|')[1]]) delete k[p];   // a different topic, so its fit is a new surprise
  for(const c of arr(o.catalog)) if(c) c.theme = t(c.theme); for(const c of arr(o.recent)) if(c) c.t = t(c.t); if(o.song) o.song.theme = t(o.song.theme);
  for(const c of arr(o.challenges)) if(c){ if(c.params&&c.params.theme) c.params.theme = t(c.params.theme); if(c.reward) c.reward.coins = fin(c.reward.coins)*3; }
  o.coins = fin(o.coins)*B.price; o.avgSong = fin(o.avgSong,70)*3; o.royAcc = fin(o.royAcc)*3; for(const x of arr(o.royalties)) if(x) x.perSec = fin(x.perSec)*3;
  if(o.audition&&Array.isArray(o.audition.people)) for(const p of o.audition.people) if(p) p.price = fin(p.price,100)*B.price;
  return o;
}
function load(json){
  let o = json; const old = S;
  try{ if(typeof o==='string') o = JSON.parse(o); }catch(e){ return no('That save code does not look right.'); }
  if(!o||typeof o!=='object'||!Array.isArray(o.musicians)) return no('That save code does not look right.');
  try{
    o = modern(o); const b = blank(), ids = new Set();
    S = {...b, band:str(o.band,'The Band',28), seenTips:obj(o.seenTips)};
    if(Number.isFinite(o.seed)) S.seed = o.seed|0;
    for(const k of ['time','coins','fans','insp','drinks','best','number1s','avgSong','avgFans','avgPts','tries','royAcc','royClk','rivalClk','chSeq'])
      S[k] = o[k]==null ? b[k] : cap(fin(o[k],b[k]));
    for(const k of ['coins','fans','insp','drinks','number1s','tries','chSeq']) S[k] = Math.floor(S[k]);
    S.rt = o.rt==null ? S.time : cap(o.rt); S.act = S.time; S.miss = clamp(fin(o.miss),0,1e6); for(const i of Object.keys(obj(o.usual))) if(instr(i)&&typeof o.usual[i]==='string') S.usual[i] = o.usual[i]; S.story = fixStory(o.story)||newStory(true);
    S.level = clamp(Math.floor(fin(o.level,1)),1,1e9); S.city = clamp(Math.floor(fin(o.city,0)),0,1e9);
    S.soloLevel = clamp(Math.floor(fin(o.soloLevel,1)),1,1e9); S.lastRank = clamp(fin(o.lastRank,11),1,11);
    for(const k of SIDS) S.avgStat[k] = Math.max(8,cap(fin(obj(o.avgStat)[k],b.avgStat[k])));
    S.rivalClk = Math.min(S.rivalClk,90); S.royClk = Math.min(S.royClk,5); S.avgSong = Math.max(20,S.avgSong); S.avgFans = Math.max(5,S.avgFans); S.avgPts = Math.max(50,S.avgPts);
    S.room = clamp(Math.floor(fin(o.room)),0,B.room.length); S.hires = clamp(Math.floor(fin(o.hires)),0,1e4);
    S.musicians = o.musicians.map(fixMus).filter(m=>m&&!ids.has(m.id)&&ids.add(m.id)).slice(0,maxBand());
    if(!S.musicians.length) S.musicians = starterPool().slice(0,4).map(fixMus);
    let n = 0; for(const m of S.musicians) if(m.active&&++n>B.maxActive) m.active = false;
    if(!n) S.musicians[0].active = true;
    for(const [k,v] of Object.entries(obj(o.items))) if((instr(k)||furn(k))&&v>0) S.items[k] = clamp(Math.floor(fin(v,1)),1,1e9);
    const u = obj(o.unlocked); S.unlocked = {genres:arr(u.genres).filter(genre),themes:arr(u.themes).filter(theme)};
    S.tour = Math.max(0,Math.floor(fin(o.tour,0))); const fs = obj(o.forSale), bt = obj(o.bought);
    for(const [k,ok] of [['genres',genre],['themes',theme]]){   // a band from before the store sold styles keeps all it had, and gets its own draw of extras
      if(!S.unlocked[k].length) S.unlocked[k] = shuffled(D()[k]).slice(0,B.start[k]).map(x=>x.id);
      const left = x => ok(x)&&!S.unlocked[k].includes(x); S.bought[k] = clamp(Math.floor(fin(bt[k])),0,99);
      S.forSale[k] = Array.isArray(fs[k]) ? [...new Set(fs[k].filter(left))] : shuffled(D()[k].map(x=>x.id).filter(left)).slice(0,B.extra[k]); }
    for(const k of Object.keys(obj(o.known))){ const [g,t] = k.split('|'); if(genre(g)&&theme(t)) S.known[k] = D().match(g,t); }
    S.recent = arr(o.recent).filter(x=>x&&genre(x.g)&&theme(x.t)).slice(0,B.rep.length).map(x=>({g:x.g,t:x.t}));
    const tr = obj(o.trend); S.trend = {hot:arr(tr.hot).filter(genre),cold:arr(tr.cold).filter(genre),left:clamp(fin(tr.left,B.trend),0,B.trend)};
    S.catalog = arr(o.catalog).filter(c=>c&&genre(c.genre)&&theme(c.theme)).slice(-60).map(c=>({title:str(c.title,'Untitled'),genre:c.genre,theme:c.theme,score:cap(c.score),rank:c.rank>=1&&c.rank<=10?Math.floor(c.rank):null,city:str(c.city,cityName(0)),earned:cap(c.earned),time:cap(c.time)}));
    S.royalties = arr(o.royalties).filter(x=>x&&x.left>0&&x.perSec>0).slice(-12).map(x=>({title:str(x.title,'Untitled'),left:clamp(fin(x.left),0,600),perSec:cap(x.perSec)}));
    for(const k of Object.keys(b.stats)) S.stats[k] = cap(obj(o.stats)[k]);
    for(const k of ['music','sfx']) S.settings[k] = clamp(fin(obj(o.settings)[k]??b.settings[k],b.settings[k]),0,1);
    S.settings = {...obj(o.settings),...S.settings};
    S.charts = arr(o.charts).slice(0,5).map(c=>fixChart(c)).filter(Boolean); if(!S.charts[0]||S.charts[0].city!==cityName(S.city)) S.charts.unshift(newChart());
    if(!o.soft&&S.city<2) for(const e of S.charts[0].entries) if(!e.mine) e.score = Math.max(1,Math.round(e.score*soft(S.city)*(S.city?1:.85)));   // saves from before the first cities got easier
    const a = o.audition; if(a&&typeof a==='object'&&by('ads',a.ad)){ const ppl = Array.isArray(a.people)?a.people.map(p=>{ const m = fixMus(p); return m&&{...m,active:true,st:{kind:'idle',spot:null,left:0,total:0},price:cap(fin(p.price,100))}; }).filter(Boolean):null;
      S.audition = {ad:a.ad,left:clamp(fin(a.left),0,30),total:clamp(fin(a.total,5),1,30),people:ppl&&ppl.length?ppl:null}; }
    S.challenges = arr(o.challenges).filter(goodCh).slice(0,3).map(c=>({id:str(c.id,'c'+S.chSeq++),kind:c.kind,params:c.params,goal:Math.max(1,cap(c.goal)),have:cap(c.have),reward:{coins:cap(obj(c.reward).coins),insp:cap(obj(c.reward).insp),drinks:cap(obj(c.reward).drinks)},done:!!c.done||fin(c.have)>=c.goal}));
    while(S.challenges.length<3) S.challenges.push(newChallenge());
    if(!o.story) openChapter(0); labelNews();
    S.song = fixSong(o.song);
    for(const m of S.musicians){
      const k = m.st.kind, sg = S.song, on = sg && ((k==='write'&&sg.phase==='write'&&sg.writer===m.id)||(k==='play'&&sg.phase==='record'&&Object.values(sg.band).includes(m.id))||(k==='mix'&&sg.phase==='mix'&&sg.mixer===m.id));
      if(!m.active || (JOBS[k]&&!on) || (k==='train'&&!m.st.gain) || (k==='jam'&&!instr(m.st.spot)) || (k==='rest'&&!(furn(m.st.spot)&&S.items[m.st.spot]))) setSt(m);
    }
    if(S.song&&S.song.soloing){ E.paused = false; soloEnd({hit:.5}); }
  }catch(e){ S = old; if(globalThis.console) console.error(e); return no('That save could not be opened.'); }
  E.paused = false; return {ok:true};
}
function fixChart(c){ if(!c||!Array.isArray(c.entries)) return null; const e = c.entries.filter(x=>x&&typeof x==='object').slice(0,10).map(x=>({title:str(x.title,'Untitled'),band:str(x.band,'Somebody'),score:cap(x.score),mine:!!x.mine,label:!x.mine&&typeof x.label==='string'&&label(x.label)?x.label:null}));
  if(e.length<10) return null; return {city:str(c.city,cityName(0)),entries:e.sort((p,q)=>q.score-p.score)}; }
function fixSong(o){
  if(!o||typeof o!=='object'||!genre(o.genre)||!theme(o.theme)||!['write','pickBand','record','pickMixer','mix','name'].includes(o.phase)) return null;
  const pts = {}; for(const s of SIDS) pts[s] = cap(obj(o.points)[s]);
  const G = genre(o.genre), band = {}, used = new Set(); for(const i of G.slots){ const id = obj(o.band)[i]; if(mus(id)&&!used.has(id)){ band[i] = id; used.add(id); } }
  const s = {phase:o.phase,genre:o.genre,theme:o.theme,tier:D().match(o.genre,o.theme),left:clamp(fin(o.left),0,30),total:clamp(fin(o.total,10),1,30),
    writer:mus(o.writer)?o.writer:null,band,mixer:mus(o.mixer)?o.mixer:null,points:pts,solos:arr(o.solos).filter(mus),repeat:!!o.repeat,hot:!!o.hot,cold:!!o.cold,
    clk:{},alt:{},by:{},bonus:[],soloing:mus(o.soloing)?o.soloing:null};
  for(const k of Object.keys(obj(o.clk))) if(mus(k)) s.clk[k] = clamp(fin(o.clk[k],.5),0,3);
  for(const k of Object.keys(obj(o.by))) if(mus(k)) s.by[k] = cap(o.by[k]);
  for(const b of arr(o.bonus).slice(0,40)) if(b&&mus(b.mus)&&SIDS.includes(b.stat)) s.bonus.push({mus:b.mus,stat:b.stat,n:cap(b.n),gold:!!b.gold});
  const at = (id,kind) => { const m = mus(id); return m&&m.active&&m.st.kind===kind; };
  if(s.phase==='write'&&s.writer&&!at(s.writer,'write')) s.writer = null;
  if(s.phase==='record'){ const p = Object.values(band); if(!p.length||!p.every(i=>at(i,'play'))){ s.phase = 'pickBand'; s.band = {}; s.solos = []; s.bonus = []; s.soloing = null; } }
  else { s.bonus = []; s.soloing = null; }
  if(s.phase==='mix'&&!at(s.mixer,'mix')){ s.phase = 'pickMixer'; s.mixer = null; }
  return s;
}
const serialize = () => JSON.stringify(S);

// ---------- songs ----------
function repSum(g,t){ let p = 0; S.recent.forEach((x,i)=>{ if(x.g===g&&x.t===t) p += B.rep[i]||0; }); return p; }
function startSong(g,t){
  if(S.song) return no('One song at a time. Finish this one first.');
  if(!genre(g)||!S.unlocked.genres.includes(g)) return no('You have not unlocked that genre yet.');
  if(!theme(t)||!S.unlocked.themes.includes(t)) return no('You have not unlocked that topic yet.');
  S.song = {phase:'write',genre:g,theme:t,tier:D().match(g,t),left:B.writeT,total:B.writeT,writer:null,band:{},mixer:null,
    points:{lyr:0,cre:0,mel:0,rhy:0,pol:0},solos:[],repeat:repSum(g,t)>.1,hot:S.trend.hot.includes(g),cold:S.trend.cold.includes(g),clk:{},alt:{},by:{},bonus:[],soloing:null};
  return {ok:true,song:S.song};
}
function begin(phase,t){ S.song.phase = phase; S.song.left = S.song.total = t; S.song.clk = {}; emit('phase',{phase}); }
const spend = (m,bars) => { m.energy = clamp(m.energy-useOf(m,bars),0,B.bars); };
function setWriter(id){
  const s = S.song, m = mus(id); if(!s||s.phase!=='write'||s.writer) return no('There is nothing to write right now.');
  const w = whyTired(m); if(w) return no(w);
  s.writer = id; spend(m,1); setSt(m,'write','desk',B.writeT); begin('write',B.writeT); return {ok:true};
}
function setBand(b){
  const s = S.song; if(!s||s.phase!=='pickBand') return no('There is nothing to record right now.');
  const slots = genre(s.genre).slots, list = Object.entries(b||{}).filter(([,v])=>v), seen = new Set();
  if(!list.length) return no('Pick at least one player.');
  for(const [i,id] of list){
    if(!slots.includes(i)) return no(`This genre does not use ${instr(i)?instr(i).name.toLowerCase():'that'}.`);
    const m = mus(id), w = whyTired(m); if(w) return no(w);
    if(seen.has(id)) return no(`${m.name} can only play one thing at a time.`); seen.add(id);
  }
  s.band = Object.fromEntries(list); Object.assign(S.usual,s.band);
  for(const [i,id] of list){
    for(const o of S.musicians) if(o.id!==id&&o.st.kind==='jam'&&o.st.spot===i) setSt(o);
    const m = mus(id); spend(m,1); setSt(m,'play',i,B.recT);
  }
  begin('record',B.recT); return {ok:true};
}
function setMixer(id){
  const s = S.song, m = mus(id); if(!s||s.phase!=='pickMixer') return no('There is nothing to mix right now.');
  const w = whyTired(m); if(w) return no(w);
  s.mixer = id; spend(m,1); setSt(m,'mix','console',B.mixT); begin('mix',B.mixT); return {ok:true};
}
function scrapSong(){
  if(!S.song) return no('There is no song to scrap.');
  if(S.song.soloing) E.paused = false;
  for(const m of S.musicians) if(JOBS[m.st.kind]) setSt(m);
  S.song = null; emit('phase',{phase:null}); return {ok:true};
}
// Who does what in the current phase: [musician, item id, stats, slot weight, gap]
function workers(s){
  if(s.phase==='write') return s.writer&&mus(s.writer) ? [[mus(s.writer),'desk',instr('desk').stats,1,B.gapW]] : [];
  if(s.phase==='mix') return mus(s.mixer) ? [[mus(s.mixer),'console',instr('console').stats,1,B.gapM]] : [];
  const sl = genre(s.genre).slots; return Object.entries(s.band).map(([i,id])=>[mus(id),i,instr(i).stats,B.slot[sl.indexOf(i)]||.7,B.gapP]).filter(w=>w[0]);
}
const popSize = (m,item,st,w,g) => m.stats[st]*B.pop*w*itemMul(item)*eMul(m.energy)*statMul(m,st)*famMul(m,g);
function addPoint(m,stat,n,gold){
  const s = S.song; n = cap(n); s.points[stat] = cap(s.points[stat]+n); s.by[m.id] = cap((s.by[m.id]||0)+n); S.stats.points = cap(S.stats.points+n);
  for(const c of S.challenges) if(c.kind==='points'&&!c.done&&c.params.stat===stat){ c.have = Math.min(c.goal,Math.max(c.have,s.points[stat])); if(c.have>=c.goal){ c.done = true; emit('challenge',{ch:c}); } }   // best single song
  emit('point',{mus:m.id,stat,n,gold:!!gold});
}
function stepSong(dt){
  const s = S.song; if(!s) return;
  if(!['write','record','mix'].includes(s.phase)||(s.phase==='write'&&!s.writer)) return;
  s.left -= dt;
  for(const [m,item,stats,w,gap] of workers(s)){
    m.st.left = Math.max(0,s.left);
    if(s.clk[m.id]==null) s.clk[m.id] = between(.25,gap);
    s.clk[m.id] -= dt;
    let guard = 0;
    while(s.clk[m.id]<=0&&guard++<6){
      s.clk[m.id] += gap*between(.7,1.3);
      const k = s.alt[m.id] = ((s.alt[m.id]||0)+(rnd()<.8?1:0))%2, st = stats[k%stats.length];
      const gold = rnd()<B.gold; addPoint(m,st,roundR(popSize(m,item,st,w,s.genre)*perk(s.phase)*between(.55,1.45)*(gold?B.goldX:1)),gold);
    }
  }
  if(s.bonus.length){ s.bclk = (s.bclk||0)-dt; while(s.bonus.length&&s.bclk<=0){ s.bclk += .14; popBonus(); } }
  if(s.left<=0){ while(s.bonus.length) popBonus(); s.bclk = 0; endPhase(s); }
}
function popBonus(){ const b = S.song.bonus.shift(), m = mus(b.mus); if(m) addPoint(m,b.stat,b.n,b.gold); }
function endPhase(s){
  s.left = 0;
  for(const [m] of workers(s)){ setSt(m); m.songs++; }
  s.phase = {write:'pickBand',record:'pickMixer',mix:'name'}[s.phase];
  emit('phase',{phase:s.phase});
}

// ---------- solos ----------
function canSolo(id){
  const s = S.song, m = mus(id);
  if(!s||s.phase!=='record'||s.soloing) return no('Solos happen while the band is recording.');
  if(!m||!Object.values(s.band).includes(id)) return no('Only someone playing on this song can solo.');
  if(s.solos.includes(id)) return no(`${m.name} already had a solo in this song.`);
  if(S.insp<B.soloCost) return no(`You need ${B.soloCost} inspiration. Jam to get more.`);
  if(m.energy<1-1e-9) return no(`${m.name} is too tired. Try a drink.`);
  return {ok:true};
}
function soloStart(id){
  const c = canSolo(id); if(!c.ok) return c;
  S.insp -= B.soloCost; spend(mus(id),1); S.song.solos.push(id); S.song.soloing = id; E.paused = true;
  return {ok:true,instrument:Object.keys(S.song.band).find(k=>S.song.band[k]===id)};
}
function soloEnd(res){
  const s = S&&S.song; E.paused = false; if(!s||!s.soloing) return no('Nobody is playing a solo.');
  const m = mus(s.soloing), hit = clamp(fin(res&&res.hit),0,1); s.soloing = null;
  const i = Object.keys(s.band).find(k=>s.band[k]===m.id), sl = genre(s.genre).slots, st = instr(i).stats;
  const pops = Math.max(1,Math.round(B.soloPops*(.15+.85*hit))), mul = soloMul(S.soloLevel)*qmul(m,'solo')*perk('solo'); let sum = 0;
  for(let k=0;k<pops;k++){ const a = st[k%st.length], gold = hit>.6&&rnd()<.12, n = roundR(popSize(m,i,a,B.slot[sl.indexOf(i)]||.7,s.genre)/eMul(m.energy)*mul*between(.75,1.25)*(gold?2:1)); sum += n; s.bonus.push({mus:m.id,stat:a,n,gold}); }
  s.bclk = 0; S.stats.solos++; progress('solos',()=>1); if(hit>=.3) quest('solos',()=>1);
  return {ok:true,points:sum,hit};
}

// ---------- scoring ----------
// How points would normally be spread for this genre with a full line-up.
function normal(g){
  const e = {}; for(const s of SIDS) e[s] = 0;
  const put = (st,x) => st.forEach(a=>{ e[a] += x/st.length; });
  put(instr('desk').stats,B.writeT/B.gapW); put(instr('console').stats,B.mixT/B.gapM);
  genre(g).slots.forEach((i,k)=>{ if(instr(i)) put(instr(i).stats,B.recT/B.gapP*(B.slot[k]||.7)); }); return e;
}
function balance(g,pts){
  const e = normal(g); let te = 0, tp = 0, l = 0, lo = null, hi = null, a = 1e99, z = -1;
  for(const s of SIDS){ te += e[s]; tp += pts[s]; }
  if(!(tp>0)) return {mul:.6,weakest:'lyr',strongest:'cre'};
  for(const s of SIDS){ if(!(e[s]>0)) continue; const q = (pts[s]/tp)/(e[s]/te); if(q<a){ a = q; lo = s; } if(q>z){ z = q; hi = s; } l += e[s]/te*Math.log(Math.max(.08,q)); }
  return {mul:.55+.45*clamp(Math.exp(l),0,1),weakest:lo,strongest:hi};
}
const crewOf = s => [...new Set([s.writer,...Object.values(s.band),s.mixer])].map(mus).filter(Boolean);
const best = (list,key) => list.reduce((a,m)=>{ const v = qmul(m,key); return Math.abs(v-1)>Math.abs(a-1)?v:a; },1);
function multipliers(s){
  const rp = repSum(s.genre,s.theme)*best(crewOf(s),'repeat');
  return {rep:1/(1+B.repX*rp), all:B.match[s.tier]*(s.hot?B.hot:s.cold?B.cold:1)/(1+B.repX*rp)};
}
// Five labels fill the charts. Each opens a better studio every few minutes, and its new songs get stronger. The one the story is about right now leads.
const labels = () => ST().labels, label = id => ST().label(id);
const leadId = () => { const c = ST().chapters[S.story.ch]; return S.story.fin||!c ? labels()[(S.city+S.tour)%5].id : c.lead; };
const labelLv = l => 1+Math.floor(S.rt/60/l.every);
const labelPow = l => Math.pow(1+B.labK*(labelLv(l)-1),B.labP);
const soft = c => B.soft[c]||1;
function rivalTop(c,l){ l = l||label(leadId()); return soft(c)*B.R0*Math.pow(1+c/B.Rc,B.Rq)*labelPow(l); }
const reach = l => l.id===leadId() ? 1 : .8+l.power*.2;
const labelInfo = () => labels().map(l=>{ const own = S.charts[0]?S.charts[0].entries.filter(e=>e.label===l.id):[]; return {...l,level:labelLv(l),lead:l.id===leadId(),next:Math.max(1,Math.ceil((labelLv(l)*l.every*60-S.rt)/60)),songs:own.length,best:own.length?own[0].score:0,up:nice(100*(Math.pow((1+B.labK*labelLv(l))/(1+B.labK*(labelLv(l)-1)),B.labP)-1))}; });
const ease = () => 1/(1+.022*Math.max(0,S.tries-6)+.06*Math.max(0,S.tries-24));   // rivals tire if you stay in one city for long, so nobody is ever stuck
function rival(x,l){ const g = LU.pick(D().genres,rnd), t = LU.pick(D().themes,rnd); return {title:D().songTitle(g.id,t.id,rnd),band:l&&rnd()<.6?LU.pick(l.acts,rnd):D().rivalBand(rnd),label:l?l.id:null,score:Math.max(1,Math.round(x)),mine:false}; }
const otherLabel = () => LU.pick(labels().filter(l=>l.id!==leadId()),rnd);
function newChart(){ const R = rivalTop(S.city), L = label(leadId()), e = [], at = [2,5,8];   // the leading label has three songs in every new chart
  for(let i=0;i<10;i++){ const own = at.includes(i); e.push(rival(R*(1-(S.city?.074:.086)*i)*between(.95,1),own?L:otherLabel())); } e.sort((a,b)=>b.score-a.score); return {city:cityName(S.city),entries:e}; }
function rivalMove(){
  const c = S.charts[0], R = rivalTop(S.city)*ease(); if(!c) return;
  for(const e of c.entries) e.score = Math.max(1,Math.round(Math.min(e.score*(e.mine?.92:.94),e.mine?BIG:R)));
  const id = leadId(), own = c.entries.filter(e=>e.label===id).length, l = own<2||(own<4&&rnd()<.4) ? label(id) : otherLabel(), top = l.id===id ? .88 : .97;
  c.entries.push(rival(R*(own<2?between(.5,.85):.3+(top-.3)*Math.pow(rnd(),1.4)),l)); c.entries.sort((a,b)=>b.score-a.score); c.entries.length = 10;
}
function labelNews(){ for(const l of labels()){ const v = labelLv(l), was = S.labLv[l.id]; if(was!==v){ S.labLv[l.id] = v; if(was&&v>was){ const k = labelInfo().find(x=>x.id===l.id); emit('label',{id:l.id,name:l.name,level:v,what:l.up[v%l.up.length],lead:k.lead}); } } } }

// ---------- the story ----------
// S.story: ch chapter, goal/have per mission, q scenes waiting to be shown, seen scenes for reading again, perks from friends, fin when it is over.
const newStory = on => ({ch:0,goal:{},have:{},used:[],q:[],seen:[],perks:[],fin:!on,free:!on,gig:null,limit:0,t0:0});
const chap = () => S.story&&!S.story.fin ? ST().chapters[S.story.ch] : null;
const mDone = m => (S.story.have[m.id]||0)>=S.story.goal[m.id];
const mOpen = m => !m.last||chap().missions.every(x=>x===m||mDone(x));
function openChapter(i){
  const T = S.story, c = ST().chapters[i]; T.ch = i; T.goal = {}; T.have = {}; T.used = []; T.gig = null; T.t0 = S.time;
  for(const m of c.missions){ const x = m.x; let g = m.n||1;
    if(m.kind==='pay') g = nice(Math.max(300,S.avgSong*x)); else if(m.kind==='fans') g = nice(Math.max(60,S.avgFans*x)); else if(m.kind==='points') g = nice(Math.max(40,S.avgStat[m.stat]*x)); else if(m.kind==='score') g = nice(Math.max(500,S.best*x)); else if(m.kind==='gig') g = x.length;
    if(m.kind==='talent'){ const l = active().map(capSum).sort((a,b)=>a-b); T.limit = nice(Math.max(400,Math.min(newLimit(3)*.95,l[Math.floor(l.length/2)]*x))); }   // never more than a talent scout can find
    T.goal[m.id] = Math.max(1,g); T.have[m.id] = 0; }
  T.q.push({k:'scene',id:c.id+'.intro'}); questTalent(); stageGig(); emit('chapter',{index:i,id:c.id});
}
// The last contest: three songs from Goldleaf, fixed once everything else is ready
function stageGig(){ const c = chap(), m = c&&c.missions.find(x=>x.kind==='gig'); if(!m||S.story.gig||!mOpen(m)) return; S.story.gig = {genres:[],songs:m.x.map(x=>{ const e = rival(Math.max(1500,S.best*x),label('gold')); e.band = LU.pick(label('gold').acts.slice(1),rnd); return e; })}; }
function quest(kind,f){ const c = chap(); if(!c) return; let hit = false; for(const m of c.missions) if(m.kind===kind&&!mDone(m)&&mOpen(m)){ const n = f(m); if(n>0){ hit = true; bump(m,(S.story.have[m.id]||0)+n); } } return hit; }
function questMax(kind,f){ const c = chap(); if(!c) return; for(const m of c.missions) if(m.kind===kind&&!mDone(m)){ const n = f(m); if(n>(S.story.have[m.id]||0)) bump(m,n); } }
const questTalent = () => questMax('talent',()=>S.musicians.filter(p=>capSum(p)>=S.story.limit).length);
let moves = null;   // what a release changed, for the result screen
function bump(m,n){
  const T = S.story, c = chap(); T.have[m.id] = Math.min(T.goal[m.id],n); const done = mDone(m); if(moves) moves.push({id:m.id,done});
  if(!done) return; emit('mission',{id:m.id,text:ST().text(m,T.goal[m.id],{limit:T.limit})}); if(m.beat) T.q.push({k:'scene',id:c.id+'.'+m.id}); stageGig(); endChapter();
}
function endChapter(){
  const T = S.story, c = chap(); if(!c||!c.missions.every(mDone)) return; const coins = nice(Math.max(300,S.avgSong*5)), i = T.ch, last = i===ST().chapters.length-1;
  T.q.push({k:'scene',id:c.id+'.outro'}); S.coins = cap(S.coins+coins); S.stats.coins = cap(S.stats.coins+coins); S.insp += 60; S.drinks += 3; if(c.perk&&!T.perks.includes(c.perk)) T.perks.push(c.perk);
  T.q.push({k:'reward',ch:i,coins,insp:60,drinks:3,perk:c.perk||null});
  if(last){ T.fin = true; T.end = S.time; T.q.push({k:'scene',id:'epilogue'},{k:'end'}); emit('ending',{}); } else openChapter(i+1);
}
function storyPay(id){ const c = chap(), m = c&&c.missions.find(x=>x.id===id&&x.kind==='pay'); if(!m||mDone(m)) return no('There is nothing to pay.'); const g = S.story.goal[m.id]; if(S.coins<g) return no(`You need ${LU.fmt(g-S.coins)} more coins.`); S.coins -= g; bump(m,g); return {ok:true}; }
function storyInfo(){ const T = S.story, c = chap(); if(!c) return {fin:true,free:!!T.free,perks:T.perks};
  return {fin:false,index:T.ch,total:ST().chapters.length,chapter:c,perks:T.perks,gig:T.gig,missions:c.missions.map(m=>({m,id:m.id,kind:m.kind,text:ST().text(m,T.goal[m.id],{limit:T.limit}),hint:m.hint,have:T.have[m.id]||0,goal:T.goal[m.id],done:mDone(m),locked:!mOpen(m)}))}; }
function scene(id){ if(id==='epilogue') return {title:'Afterwards',lines:ST().epilogue}; const [c,k,n] = id.split('.'), ch = ST().chapters.find(x=>x.id===c); if(!ch) return null; if(k==='intro'||k==='outro') return {title:ch.title,lines:ch[k],chapter:ST().chapters.indexOf(ch),k}; const m = ch.missions.find(x=>x.id===k); if(!m) return null; const b = n!=null ? (m.rounds||[])[+n] : m.beat; return b ? {title:b.title,lines:b.lines,chapter:ST().chapters.indexOf(ch),k:'beat'} : null; }
const nextScene = () => S.story.q[0]||null;
function sceneDone(){ const x = S.story.q.shift(); if(x&&x.k==='scene'&&!S.story.seen.includes(x.id)) S.story.seen.push(x.id); return S.story.q[0]||null; }
function fixStory(o){
  if(!o||typeof o!=='object') return null; const n = ST().chapters.length, T = {...newStory(true),ch:clamp(Math.floor(fin(o.ch)),0,n-1),fin:!!o.fin,free:!!o.free,limit:cap(o.limit),t0:cap(o.t0),end:cap(o.end)}, c = ST().chapters[T.ch];
  T.perks = arr(o.perks).filter(p=>ST().perks[p]); T.seen = arr(o.seen).filter(x=>typeof x==='string'&&scene(x)); T.used = arr(o.used).filter(genre); T.q = arr(o.q).filter(x=>x&&(x.k==='end'||(x.k==='reward'&&ST().chapters[x.ch])||(x.k==='scene'&&typeof x.id==='string'&&scene(x.id)))).slice(0,20);
  for(const m of c.missions){ T.goal[m.id] = Math.max(1,cap(obj(o.goal)[m.id])||m.n||1); T.have[m.id] = Math.min(T.goal[m.id],cap(obj(o.have)[m.id])); }
  const g = obj(o.gig); if(Array.isArray(g.songs)&&g.songs.length===3) T.gig = {genres:arr(g.genres).filter(genre),songs:g.songs.map(e=>({title:str(e&&e.title,'Untitled'),band:str(e&&e.band,'Goldleaf'),label:'gold',score:Math.max(1,cap(e&&e.score)),mine:false}))};
  return T;
}
const courseUnlocks = L => D().courses.filter(c=>L>1&&B.tierLevel[clamp(c.tier,1,5)-1]===L).map(c=>({type:'course',id:c.id,name:c.name}));
function release(title){
  const s = S.song; if(!s||s.phase!=='name') return no('The song is not finished yet.');
  title = String(title==null?'':title).replace(/\s+/g,' ').trim().slice(0,40) || D().songTitle(s.genre,s.theme,rnd);
  const crew = crewOf(s), bal = balance(s.genre,s.points), mu = multipliers(s), sum = SIDS.reduce((a,k)=>a+s.points[k],0);
  const score = Math.max(1,Math.round(cap(sum*bal.mul*mu.all*between(.96,1.04)))), top = rivalTop(S.city), x = score/top;
  const score01 = clamp(.82*Math.pow(x,.7),0,1), chart = S.charts[0], cName = chart.city;
  const lead = leadId(), theirs = chart.entries.filter(e=>e.label===lead), beat = theirs.length>0&&theirs.every(e=>e.score<score);
  const above = chart.entries.filter(e=>e.score>=score).length, rank = above<10 ? above+1 : null;
  if(rank){ chart.entries.splice(rank-1,0,{title,band:S.band,score,mine:true}); chart.entries.length = 10; }
  const snap = chart.entries.map(e=>({...e}));
  const rf = rank===1?1.6:rank&&rank<=3?1.35:rank?1.15:.9;
  // The payout is itemised, so the player sees what each success was worth
  const sales = Math.floor((45+score*B.coin)*perk('sales')), pay = [{id:'sales',name:'Song sales',coins:sales}], bonus = (id,name,x) => { const n = Math.floor(sales*x); if(n>0) pay.push({id,name,coins:n}); };
  if(rank) bonus('chart',rank===1?'Number 1 bonus':rank<=3?'Top 3 bonus':'Chart bonus',B.rankPay[rank-1]);
  if(s.tier===3) bonus('perfect','Perfect match',B.perfectPay); if(s.hot) bonus('hot','Hot genre',B.hotPay);
  const coins = pay.reduce((a,p)=>a+p.coins,0), fans = Math.floor((3+score*B.fan*rf*(.6+.2*s.tier))*best(crew,'fans')*perk('fans'));
  const drinks = rank===1?2:rank&&rank<=3?1:rank?(rnd()<.5?1:0):0, insp = 4+3*s.tier+(rank===1?15:rank?6:0);
  const roy = sales*B.royalty*(rank===1?1.8:rank?1.3:.7), first = rank===1&&S.number1s===0, key = s.genre+'|'+s.theme, wasKnown = key in S.known;
  const result = {title,genre:s.genre,theme:s.theme,tier:s.tier,points:{...s.points},score,score01,rank,city:cName,fans,coins,pay,drinks,insp,reviews:[],newCity:null,firstNumber1:first,
    hot:s.hot,cold:s.cold,repeat:mu.rep<.9,chart:snap,weakest:bal.weakest,strongest:bal.strongest,crew:{...s.by},solos:s.solos.slice(),learned:!wasKnown,practice:{}};
  try{ result.reviews = D().reviews(score01,s.tier,{genre:s.genre,theme:s.theme,weakest:bal.weakest,strongest:bal.strongest,repeat:result.repeat,hot:s.hot,cold:s.cold},rnd)||[]; }catch(e){}
  // everybody learns a little on the job
  const used = {}; const learn = (id,item) => { if(mus(id)) (used[id]=used[id]||[]).push(...new Set(instr(item).stats)); };
  learn(s.writer,'desk'); learn(s.mixer,'console'); for(const [i,id] of Object.entries(s.band)) learn(id,i);
  for(const [id,list] of Object.entries(used)){ const m = mus(id), got = {}; for(const st of list){ m.xp[st] = (m.xp[st]||0)+B.practice*B.gain*Math.sqrt(strength(m)); let n = Math.floor(m.xp[st]); if(n>0) m.xp[st] -= n; n = Math.min(n,capOf(m,st)-m.stats[st]); if(n>0){ m.stats[st] = cap(m.stats[st]+n); got[st] = (got[st]||0)+n; } } m.lvl = lvlOf(m); if(Object.keys(got).length) result.practice[id] = got; }

  S.coins = cap(S.coins+coins); S.stats.coins = cap(S.stats.coins+coins); S.fans = cap(S.fans+fans); S.drinks += drinks; S.insp += insp; S.best = Math.max(S.best,score); S.known[key] = s.tier;
  S.stats.songs++; if(rank) S.stats.top10++; if(s.tier===3) S.stats.perfects++;
  S.avgSong = cap(S.avgSong*.75+(coins+roy)*.25); S.avgFans = cap(S.avgFans*.75+fans*.25); S.avgPts = cap(S.avgPts*.75+sum*.25); S.lastRank = rank||11; for(const k of SIDS) S.avgStat[k] = cap(S.avgStat[k]*.75+s.points[k]*.25);
  S.royalties.push({title,left:75,perSec:roy/75}); if(S.royalties.length>12) S.royalties.shift();
  S.catalog.push({title,genre:s.genre,theme:s.theme,score,rank,city:cName,earned:coins,time:S.time}); if(S.catalog.length>60) S.catalog.shift();
  S.recent.unshift({g:s.genre,t:s.theme}); S.recent.length = Math.min(S.recent.length,B.rep.length);
  S.song = null; S.tries++; S.miss = rank ? Math.max(0,S.miss-3) : S.miss+1;   // rivals slow down for a band that keeps missing the chart
  let moved = false;
  if(rank===1){ S.number1s++; S.city++; S.tries = 0; S.charts.unshift(newChart()); S.charts.length = Math.min(5,S.charts.length); result.newCity = S.charts[0].city; moved = true; } else rivalMove();
  const ups = []; while(S.level<1e9&&S.fans>=need(S.level+1)){ S.level++; S.drinks++; S.insp += 10; const c = nice(Math.max(100,S.avgSong*B.levelPay)); S.coins = cap(S.coins+c); S.stats.coins = cap(S.stats.coins+c); ups.push({level:S.level,unlocks:courseUnlocks(S.level),coins:c,insp:10,drinks:1}); if(ups.length>500) break; }
  // the story: one release can move several missions
  moves = []; const T = S.story, open = chap(), gm = open&&open.missions.find(m=>m.kind==='gig'&&mOpen(m)&&!mDone(m));
  if(gm&&T.gig){ const k = T.have[gm.id]||0, f = T.gig.songs[k], again = T.gig.genres.includes(s.genre), won = !again&&score>=f.score; result.gig = {round:k+1,target:f.score,title:f.title,band:f.band,won,again}; if(won) T.gig.genres.push(s.genre); else if(!again) f.score = Math.max(1,Math.round(f.score*.985)); }   // every honest try wears them down a little
  quest('songs',()=>1); quest('top',m=>rank&&rank<=m.rank?1:0); quest('perfect',()=>s.tier===3?1:0); quest('fans',()=>fans); quest('beat',m=>m.label===lead&&beat?1:0);
  quest('genres',m=>{ if(!rank||rank>m.rank||T.used.includes(s.genre)) return 0; T.used.push(s.genre); return 1; });
  questMax('points',m=>s.points[m.stat]); questMax('score',()=>score);
  if(result.gig&&result.gig.won){ if(gm.rounds[result.gig.round-1]) T.q.push({k:'scene',id:open.id+'.'+gm.id+'.'+(result.gig.round-1)}); quest('gig',()=>1); }
  if(rank===1) quest('one',()=>1);
  result.beat = beat; result.lead = lead; result.missions = open ? moves.map(x=>{ const m = open.missions.find(y=>y.id===x.id); return m&&m.kind!=='pay'?{id:x.id,done:x.done}:null; }).filter(Boolean) : []; moves = null;
  progress('song_genre',c=>c.params.genre===s.genre?1:0); progress('song_theme',c=>c.params.theme===s.theme?1:0);
  progress('perfect',()=>s.tier===3?1:0); progress('top',c=>rank&&rank<=c.params.rank?1:0); progress('fans',()=>fans);
  emit('release',{result}); if(moved) emit('city',{index:S.city,name:result.newCity}); for(const u of ups) emit('levelup',u);
  return {ok:true,result};
}

// ---------- suggestions ----------
const expect = (m,item,w,g,pops,e) => { const st = instr(item).stats, o = {}; for(const a of st) o[a] = (o[a]||0)+m.stats[a]*w*itemMul(item)*eMul(e)*statMul(m,a)*famMul(m,g)*pops/st.length; return o; };
const sumOf = o => Object.values(o).reduce((a,b)=>a+b,0);
function bestOne(item,pops){ const g = S.song?S.song.genre:null, c = active().filter(m=>able(m)); let b = null, v = -1; for(const m of c){ const x = sumOf(expect(m,item,1,g,pops,m.energy-useOf(m,1))); if(x>v){ v = x; b = m.id; } } return b; }
const bestWriter = () => bestOne('desk',B.writeT/B.gapW), bestMixer = () => bestOne('console',B.mixT/B.gapM);
function bestBand(){
  const s = S.song; if(!s) return {};
  const slots = genre(s.genre).slots.filter(instr), ppl = active().filter(m=>able(m)), n = Math.min(slots.length,ppl.length); if(!n) return {};
  const val = ppl.map(m=>slots.map((i,k)=>expect(m,i,B.slot[k]||.7,s.genre,B.recT/B.gapP*B.pop,m.energy-useOf(m,1))));
  // the mix will add polish later, so count on the best mixer
  const mixer = Math.max(...active().map(m=>sumOf(expect(m,'console',1,s.genre,B.mixT/B.gapM*B.pop,m.energy))));
  const base = {...s.points}; base.pol += mixer;
  let top = -1, pickd = null; const cur = Array(ppl.length).fill(-1), used = Array(slots.length).fill(false), spare = ppl.length-n;
  (function go(p,pts,skipped){
    if(p===ppl.length){ const v = SIDS.reduce((a,k)=>a+pts[k],0)*balance(s.genre,pts).mul; if(v>top){ top = v; pickd = cur.slice(); } return; }
    for(let k=0;k<slots.length;k++) if(!used[k]){ used[k] = true; cur[p] = k; const q = {...pts}; for(const a in val[p][k]) q[a] += val[p][k][a]; go(p+1,q,skipped); used[k] = false; }
    if(skipped<spare){ cur[p] = -1; go(p+1,pts,skipped+1); }
  })(0,base,0);
  const out = {}; slots.forEach((i,k)=>{ const p = pickd.indexOf(k); if(p>=0) out[i] = ppl[p].id; }); return out;
}

// ---------- between songs ----------
const instrSkills = i => [...new Set((instr(i)||{stats:[]}).stats)];
function jam(id,i){
  const m = mus(id), w = whyTired(m); if(w) return no(w);
  if(!instr(i)||i==='desk'||i==='console') return no('Nobody can jam on that.');
  const o = S.musicians.find(x=>x.id!==id&&x.st.spot===i&&(x.st.kind==='play'||x.st.kind==='jam')); if(o) return no(`${o.name} is already playing that.`);
  if(m.st.kind==='jam'&&m.st.spot===i) return {ok:true};
  setSt(m,'jam',i,B.jamT); return {ok:true};
}
function rest(id,f){
  const m = mus(id), w = whyBusy(m); if(w) return no(w);
  if(!furn(f)||!S.items[f]) return no('You do not own that yet.');
  if(m.energy>=B.bars) return no(`${m.name} is already full of energy.`);
  if(m.st.kind==='rest'&&m.st.spot===f) return {ok:true};
  if(S.musicians.filter(x=>x.id!==id&&x.st.kind==='rest'&&x.st.spot===f).length>=(SEATS[f]||1)) return no(`The ${furn(f).name.toLowerCase()} is full.`);
  setSt(m,'rest',f); m.st.total = B.bars/restRate(m,f); m.st.left = (B.bars-m.energy)/restRate(m,f); return {ok:true};
}
const restRate = (m,f) => ((furn(f)||{}).rest||.35)*(1+.15*((S.items[f]||1)-1))*qmul(m,'rest');
function idle(id){ const m = mus(id), w = whyBusy(m); if(w) return no(w); setSt(m); return {ok:true}; }
function drink(id){
  const m = mus(id); if(!m) return no(whyBusy(m));
  if(S.drinks<1) return no('The fridge is empty. Top 10 songs and challenges fill it up again.');
  if(m.energy>B.bars-.5) return no(`${m.name} is already full of energy.`);
  S.drinks--; m.energy = B.bars; if(m.st.kind==='rest') setSt(m); emit('rested',{mus:id}); return {ok:true};
}
function courseGain(m,c){
  const g = {}, G = B.gain*B.tierGain[clamp(c.tier,1,5)-1]*Math.sqrt(strength(m)); for(const [s,w] of Object.entries(c.gain||{})) if(SIDS.includes(s)&&w>0){ const n = Math.min(Math.max(1,Math.round(G*w)),capOf(m,s)-m.stats[s]); if(n>0) g[s] = n; } return g;
}
const courseCost = (m,c) => Math.max(1,Math.round(cap(B.price*c.cost*Math.pow(Math.max(c.tier>1?1:.5,strength(m)/B.tierHome[clamp(c.tier,1,5)-1]),B.trainPow))));
function courseInfo(id){
  const m = mus(id); if(!m) return [];
  return D().courses.map(c=>{ const cost = courseCost(m,c), lv = B.tierLevel[clamp(c.tier,1,5)-1], gain = courseGain(m,c), full = !Object.keys(gain).length; let why = '';
    if(S.level<lv) why = `Opens at fan level ${lv}.`; else if(full) why = `${m.name} has reached the limit for this.`; else why = whyTired(m,c.energy)||(S.coins<cost?`You need ${LU.fmt(cost-S.coins)} more coins.`:'');
    return {course:c,cost,gain,full,ok:!why,why,open:S.level>=lv,level:lv}; });
}
function train(id,cid){
  const x = courseInfo(id).find(i=>i.course.id===cid), m = mus(id); if(!m) return no(whyBusy(m)); if(!x) return no('That course does not exist.'); if(!x.ok) return no(x.why);
  S.coins -= x.cost; spend(m,x.course.energy); if(!(x.course.time>0)){ learned(m,x.gain); return {ok:true,gain:x.gain,now:true}; }   // the early courses are over at once, without leaving the sofa
  setSt(m,'train','train',x.course.time); m.st.course = cid; m.st.gain = x.gain; return {ok:true,gain:x.gain};
}
function endTraining(m){ const gain = m.st.gain||{}; setSt(m); learned(m,gain); }
function learned(m,gain){
  for(const s in gain) if(SIDS.includes(s)) m.stats[s] = Math.min(capOf(m,s),cap(m.stats[s]+gain[s]));
  m.lvl = lvlOf(m); S.stats.trained++; progress('train',()=>1); quest('train',()=>1); emit('trained',{mus:m.id,gain});
}

// ---------- the band ----------
const maxBand = () => B.maxBand+B.room.slice(0,S.room).reduce((a,r)=>a+r.add,0);
const isOpen = ([ch,lv]) => { const T = S.story; return !T||T.free ? S.level>=lv : T.fin||T.ch>=ch; };
const opensAt = ([ch,lv]) => !S.story||S.story.free ? `Opens at fan level ${lv}.` : `Opens in chapter ${ch+1} of the story.`;
const fullWhy = () => S.room<B.room.length ? 'The band is full. Fire someone, or make more room.' : 'The band is full. The stairs are full. Fire someone first.';
const hirePrice = s => B.price*(40+140*Math.pow(s,B.hirePow))*Math.pow(B.hireUp,S.hires);
const adPrice = q => Number(cap(hirePrice(avgStrength()*(.73+.14*q))).toPrecision(2));   // what one of the people from this ad is likely to ask for
// The next lot of places for the band, or null when there are no more to buy
function roomInfo(){ const r = B.room[S.room]; if(!r) return null; const open = isOpen(r.open), why = !open?opensAt(r.open):S.coins<r.cost?`You need ${LU.fmt(r.cost-S.coins)} more coins.`:''; return {cost:r.cost,add:r.add,open,ok:!why,why}; }
function buyRoom(){ const r = roomInfo(); if(!r) return no('There is no more room. The stairs have a limit.'); if(!r.ok) return no(r.why); S.coins -= r.cost; S.room++; return {ok:true,max:maxBand()}; }
const avgStrength = () => { const a = active(); return a.reduce((x,m)=>x+strength(m),0)/Math.max(1,a.length); };
const adCost = a => Math.max(1,Math.round(cap(B.price*a.cost*Math.pow(Math.max(1,avgStrength()/[1,1.6,2.8][clamp(a.quality,1,3)-1]),1.5))));
function adInfo(){ return D().ads.map(a=>{ const cost = adCost(a), limit = Number(newLimit(a.quality).toPrecision(2)), open = isOpen(B.adOpen[clamp(a.quality,1,3)-1]), why = !open?opensAt(B.adOpen[clamp(a.quality,1,3)-1]):S.audition?'An audition is already on.':S.musicians.length>=maxBand()?fullWhy():S.coins<cost?`You need ${LU.fmt(cost-S.coins)} more coins.`:''; return {ad:a,cost,limit,open,price:adPrice(clamp(a.quality,1,3)),ok:!why,why}; }); }
function audition(id){ const x = adInfo().find(i=>i.ad.id===id); if(!x) return no('That ad does not exist.'); if(!x.ok) return no(x.why); S.coins -= x.cost; S.audition = {ad:id,left:x.ad.time,total:x.ad.time,people:null}; return {ok:true}; }
const newLimit = q => B.T0*B.limit.base*Math.pow(1+(S.level-1)/B.limit.lv,B.limit.pow)*B.limit.ad[clamp(q,1,3)-1];   // the better known the band, the better the people who turn up
function fillAudition(){
  const a = by('ads',S.audition.ad), base = avgStrength(), ins = D().instruments.filter(i=>i.id!=='desk'&&i.id!=='console').map(i=>i.id), names = new Set(S.musicians.map(m=>m.name)), ppl = [];
  for(let k=0;k<3;k++){ const f = ins.splice(Math.floor(rnd()*ins.length),1)[0], t = base*(.6+.14*a.quality+.26*rnd()); let m; const lim = Math.max(newLimit(a.quality)*between(.85,1.2),B.T0*t*1.6); for(let j=0;j<9;j++){ m = makeMusician(rnd,B.T0*t,f,lim); if(!names.has(m.name)) break; } names.add(m.name);
    const s = strength(m); m.price = Math.round(cap(hirePrice(s)*between(.85,1.15))); ppl.push(m); }
  S.audition.people = ppl; S.audition.left = 0; emit('audition',{people:ppl});
}
function hire(i){
  const a = S.audition, p = a&&a.people&&a.people[i]; if(!p) return no('There is nobody to hire.');
  if(S.musicians.length>=maxBand()) return no(fullWhy());
  if(S.coins<p.price) return no(`You need ${LU.fmt(p.price-S.coins)} more coins.`);
  S.coins -= p.price; const m = {...p}; delete m.price; m.active = active().length<B.maxActive; setSt(m); S.musicians.push(m); S.audition = null; S.hires++; S.stats.hired++; quest('hire',()=>1); questTalent(); return {ok:true,musician:m,active:m.active};
}
function passAudition(){ if(!S.audition) return no('There is no audition on.'); if(!S.audition.people) return no('They are still on the stairs. There are a lot of stairs.'); S.audition = null; return {ok:true}; }
const inSong = m => S.song && ['write','record','mix'].includes(S.song.phase) && JOBS[m.st.kind];
function letGo(id){
  const m = mus(id); if(!m) return no(whyBusy(m)); if(S.musicians.length<=4) return no('Three people is not a band, it is a queue. Keep at least four.');
  if(inSong(m)||m.st.kind==='train') return no(whyBusy(m)); if(m.active&&active().length<=1) return no('Someone has to stay in the room. The plants can\'t hold a rhythm.');
  S.musicians = S.musicians.filter(x=>x!==m); return {ok:true};
}
function setActive(id,on){
  const m = mus(id); if(!m) return no(whyBusy(m)); if(!!on===m.active) return {ok:true};
  if(on){ if(active().length>=B.maxActive) return no('Only six people fit in the room, and that is without coats. Bench someone first.'); m.active = true; setSt(m); return {ok:true}; }
  if(inSong(m)||m.st.kind==='train') return no(whyBusy(m)); if(active().length<=1) return no('Someone has to stay in the room. The plants can\'t hold a rhythm.');
  m.active = false; setSt(m); return {ok:true};
}

// ---------- shop ----------
function itemCost(id){ return Math.max(1,Math.round(rawCost(id)*perk('shop'))); }
function rawCost(id){
  if(id==='solo') return Math.round(cap(B.price*B.soloItem*Math.pow(S.soloLevel,B.itemPow)));
  const f = furn(id), L = S.items[id]||0; if(f) return Math.round(cap(B.price*(L ? Math.max(80,f.cost)*.8*Math.pow(L+.3,B.furnPow) : f.cost)));
  return Math.round(cap(B.price*B.itemCost*(INSTR_COST[id]||1)*Math.pow(L||1,B.itemPow)));
}
const styleKind = id => { const [a,b] = String(id).split(':'); return a==='genre'&&genre(b) ? ['genres',b,genre(b)] : a==='theme'&&theme(b) ? ['themes',b,theme(b)] : null; };
const styleCost = k => Math.round(cap(nice(B.style[k][0]*Math.pow(B.style[k][1],S.bought[k])*perk('shop'))));
function shop(){
  const pc = x => LU.fmt(Math.round(x*100))+'%';
  const row = (id,name,kind,level,effect) => { const cost = itemCost(id), why = S.coins<cost?`You need ${LU.fmt(cost-S.coins)} more coins.`:''; return {id,name,kind,level,cost,effect,ok:!why,why}; };
  const out = D().instruments.map(i=>{ const L = S.items[i.id]||1; return row(i.id,i.name,'instrument',L,`${[...new Set(i.stats)].map(s=>LU.stat(s).name).join(' and ')} +${pc(B.item*(L-1))}. Next: +${pc(B.item*L)}.`); });
  for(const f of D().furniture){ const L = S.items[f.id]||0, v = l=>Math.max(1,Math.round(B.bars/(f.rest*(1+.15*(l-1)))*10)/10); out.push(row(f.id,f.name,'furniture',L,L?`Full rest in ${v(L)} s. Next: ${v(L+1)} s.`:`Full rest in ${v(1)} s.`)); }
  for(const [k,kind] of [['genres','genre'],['themes','theme']]) for(const i of S.forSale[k]){ const cost = styleCost(k), why = S.coins<cost?`You need ${LU.fmt(cost-S.coins)} more coins.`:'', x = by(k,i); out.push({id:kind+':'+i,style:i,name:x.name,kind,level:0,cost,effect:'',ok:!why,why}); }
  out.push(row('solo','Solo skills','solo',S.soloLevel,`Solo points +${pc(soloMul(S.soloLevel)-1)}. Next: +${pc(soloMul(S.soloLevel+1)-1)}.`)); return out;
}
function buy(id){
  const st = styleKind(id);
  if(st){ const [k,i] = st; if(!S.forSale[k].includes(i)) return no('That is not for sale.'); const cost = styleCost(k); if(S.coins<cost) return no(`You need ${LU.fmt(cost-S.coins)} more coins.`);
    S.coins -= cost; S.bought[k]++; S.forSale[k] = S.forSale[k].filter(x=>x!==i); S.unlocked[k].push(i); S.stats.upgrades++; progress('upgrade',()=>1); quest('style',()=>1); quest('gear',()=>1); emit('style',{type:k==='genres'?'genre':'theme',id:i}); return {ok:true,style:i}; }
  if(id!=='solo'&&!instr(id)&&!furn(id)) return no('That is not for sale.');
  const cost = itemCost(id); if(S.coins<cost) return no(`You need ${LU.fmt(cost-S.coins)} more coins.`);
  S.coins -= cost; if(id==='solo') S.soloLevel++; else S.items[id] = (S.items[id]||0)+1;
  S.stats.upgrades++; progress('upgrade',()=>1); quest('gear',()=>1); return {ok:true,level:id==='solo'?S.soloLevel:S.items[id]};
}

// ---------- challenges ----------
const KINDS = ['song_genre','song_theme','solos','top','perfect','insp','train','fans','upgrade','points'];
function goodCh(c){ if(!c||!KINDS.includes(c.kind)||!c.params||typeof c.params!=='object'||!(c.goal>0)) return false; const p = c.params;
  return c.kind==='song_genre'?!!genre(p.genre):c.kind==='song_theme'?!!theme(p.theme):c.kind==='top'?p.rank>0:c.kind==='points'?SIDS.includes(p.stat)&&p.n>0:p.n>0; }
const nice = n => { if(n<20) return Math.max(1,Math.round(n)); const p = Math.pow(10,Math.floor(Math.log10(n))-1); return Math.round(n/p/5)*5*p||p; };
function newChallenge(not){
  const have = S.challenges.map(c=>c.kind).concat(not||[]), kind = LU.pick(KINDS.filter(k=>!have.includes(k)),rnd), up = Math.floor(Math.min(3,S.stats.songs/15)), p = {}; let goal = 1, w = 1;
  if(kind==='song_genre') p.genre = LU.pick(S.unlocked.genres,rnd);
  else if(kind==='song_theme') p.theme = LU.pick(S.unlocked.themes,rnd);
  else if(kind==='top'){ p.rank = S.lastRank>10?10:S.lastRank>5?5:S.lastRank>3?3:LU.pick([3,2,1],rnd); w = 1.3; }
  else if(kind==='fans'){ goal = p.n = nice(S.avgFans*between(2,4)); w = 1.3; }
  else if(kind==='points'){ p.stat = LU.pick(SIDS,rnd); goal = p.n = nice(Math.max(8,S.avgStat[p.stat]*between(1.1,1.45))); }
  else if(kind==='insp') goal = p.n = 5*Math.round(between(6,12+up*4));
  else if(kind==='solos') goal = p.n = 1+up+Math.floor(rnd()*2);
  else if(kind==='perfect'){ goal = p.n = 1+Math.floor(rnd()*(1+up)); w = 1.2; }
  else { goal = p.n = 1+Math.floor(rnd()*(2+up)); w = 1.1; }
  const d = rnd()<.45?1:0; return {id:'c'+(S.chSeq++),kind,params:p,goal,have:0,reward:{coins:Math.max(10,nice(S.avgSong*w*between(.6,1))),insp:5*Math.floor(between(2,6)),drinks:d},done:false};
}
function progress(kind,f){ for(const c of S.challenges) if(c.kind===kind&&!c.done){ const n = f(c); if(n>0){ c.have = Math.min(c.goal,c.have+n); if(c.have>=c.goal){ c.done = true; emit('challenge',{ch:c}); } } } }
function claim(id){
  const i = S.challenges.findIndex(c=>c.id===id), c = S.challenges[i]; if(!c) return no('That challenge is gone.'); if(!c.done) return no('Not finished yet.');
  S.coins = cap(S.coins+c.reward.coins); S.insp += c.reward.insp; S.drinks += c.reward.drinks; S.challenges[i] = newChallenge(); return {ok:true,reward:c.reward,next:S.challenges[i]};
}

// ---------- information for menus ----------
const genreInfo = () => D().genres.map(g=>({genre:g,open:S.unlocked.genres.includes(g.id),hot:S.trend.hot.includes(g.id),cold:S.trend.cold.includes(g.id)}));
const themeInfo = g => D().themes.map(t=>({theme:t,open:S.unlocked.themes.includes(t.id),tier:S.known[g+'|'+t.id]??null,recent:repSum(g,t.id)>.1}));
function levelProgress(){ const L = S.level, a = need(L), b = need(L+1), T = D().fanTitles||[]; const title = L<=T.length?T[L-1]:`${T[T.length-1]||'Legends'} ${L-T.length+1}`; return {level:L,title,cur:Math.max(0,S.fans-a),next:Math.max(1,b-a)}; }
const cityPop = i => Math.round(cap(4000*Math.pow(1+i,2.2)*(1+.35*LU.rng(i*7919+13)())));
const cityInfo = () => ({name:cityName(S.city),index:S.city,pop:cityPop(S.city),toUnlock:`Get a number 1 here to open ${cityName(S.city+1)}.`,next:cityName(S.city+1),target:S.charts[0]?S.charts[0].entries[0].score:0});

function newTrend(quiet){
  const g = S.unlocked.genres.filter(x=>!S.trend.hot.includes(x)), pull = () => g.length?g.splice(Math.floor(rnd()*g.length),1)[0]:null;
  const n = S.unlocked.genres.length>9?2:1, hot = [], cold = []; for(let i=0;i<n;i++){ hot.push(pull()); cold.push(pull()); }
  S.trend = {hot:hot.filter(Boolean),cold:cold.filter(Boolean),left:B.trend*between(.9,1.1)}; S.trend.left = Math.min(S.trend.left,B.trend); if(!quiet) emit('trend',{hot:S.trend.hot,cold:S.trend.cold});
}

// ---------- time ----------
let lblClk = 0, quiet = 0;   // quiet: seconds since the last song. After a while the other labels take a break too, so nobody is punished for jamming
function step(dt){
  quiet = S.song ? 0 : quiet+dt;
  S.time += dt; if(S.time-S.act<B.idleAfter&&quiet<B.quietAfter){ S.rt += dt*(S.miss>3?Math.max(.1,1-.2*(S.miss-3)):1); if((lblClk-=dt)<=0){ lblClk = 2; labelNews(); } }
  stepSong(dt);
  for(const m of S.musicians){
    const k = m.st.kind;
    if(k==='idle'){ if(m.energy<B.bars) m.energy = Math.min(B.bars,m.energy+B.idle*dt*qmul(m,'rest')); }
    else if(k==='rest'){ const v = restRate(m,m.st.spot); m.energy = Math.min(B.bars,m.energy+v*dt); m.st.left = (B.bars-m.energy)/v; if(m.energy>=B.bars){ setSt(m); emit('rested',{mus:m.id}); } }
    else if(k==='jam'){
      m.st.left -= dt;
      if(m.st.left<=0){ const n = Math.max(1,Math.round(B.jamInsp*qmul(m,'jam'))); spend(m,1); S.insp += n; S.stats.jams++; progress('insp',()=>n);
        const gain = {}; for(const s of instrSkills(m.st.spot)){ const up = Math.min(B.jamUp,capOf(m,s)-m.stats[s]); if(up>0){ m.stats[s] = cap(m.stats[s]+up); gain[s] = up; } } m.lvl = lvlOf(m);
        emit('jam',{mus:m.id,n,gain});
        if(m.energy<1){ setSt(m); emit('toast',{text:`${m.name} is out of energy.`,kind:'info'}); } else m.st.left += B.jamT; }
    } else if(k==='train'){ m.st.left -= dt; if(m.st.left<=0) endTraining(m); }
  }
  if(S.audition&&!S.audition.people){ S.audition.left -= dt; if(S.audition.left<=0) fillAudition(); }
  if(S.royalties.length){
    for(const r of S.royalties){ const n = r.perSec*Math.min(dt,r.left); r.left -= dt; S.royAcc += n; const c = S.catalog.find(x=>x.title===r.title); if(c) c.earned = cap(c.earned+n); }
    S.royalties = S.royalties.filter(r=>r.left>0);
  }
  S.royClk -= dt; if(S.royClk<=0){ S.royClk = 1.5; const n = Math.floor(S.royAcc); if(n>0){ S.royAcc -= n; S.coins = cap(S.coins+n); S.stats.coins = cap(S.stats.coins+n); emit('royalty',{coins:n}); } }
  S.rivalClk -= dt; if(S.rivalClk<=0){ S.rivalClk = between(50,80); rivalMove(); }
  S.trend.left -= dt; if(S.trend.left<=0) newTrend();
}
function tick(dt){
  dt = fin(dt); if(!S||E.paused||!(dt>0)) return;
  dt = Math.min(dt,864000); const h = dt>3600?1:.25;
  while(dt>1e-9&&!E.paused){ const d = Math.min(h,dt); step(d); dt -= d; }
}

const E = LU.engine = {on,emit,get state(){ return S; },paused:false,newGame,starterPool,atHome,home:B.home,load,serialize,tick,
  storyInfo,storyPay,scene,nextScene,sceneDone,labelInfo,limitOf:capSum,
  startSong,setWriter,setBand,setMixer,release,scrapSong,bestWriter,bestBand,bestMixer,canSolo,soloStart,soloEnd,
  jam,instrSkills,rest,idle,drink,train,courseInfo,audition,adInfo,hire,passAudition,letGo,roomInfo,buyRoom,get maxBand(){ return maxBand(); },get fullWhy(){ return fullWhy(); },setActive,shop,buy,claim,
  genreInfo,themeInfo,levelProgress,cityInfo,seats:SEATS,B,rivalTop,repeatMul:(g,t)=>1/(1+B.repX*repSum(g,t))};
// Rival labels only move on while somebody is playing
for(const n of ['startSong','setWriter','setBand','setMixer','release','soloEnd','jam','rest','drink','train','audition','hire','buyRoom','buy','claim','storyPay','sceneDone']){ const f = E[n]; E[n] = (...a) => { if(S) S.act = S.time; return f(...a); }; }
})();
