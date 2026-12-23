// Several saved bands on this device. One short list, plus one entry per band.
(function(){
const LU = globalThis.LU, LIST = 'loud-upstairs-saves', ONE = 'loud-upstairs-save:', OLD = 'loud-upstairs-v1', MAX = 12, mem = {};
let ok = true;
const get = k => { try{ const v = localStorage.getItem(k); return v==null ? mem[k]||null : v; }catch(e){ ok = false; return mem[k]||null; } };
const put = (k,v) => { mem[k] = v; try{ localStorage.setItem(k,v); if(ok) delete mem[k]; return true; }catch(e){ ok = false; return false; } };
const del = k => { delete mem[k]; try{ localStorage.removeItem(k); }catch(e){} };
const parse = s => { try{ return JSON.parse(s||'null'); }catch(e){ return null; } };
let cur = null, list = [];
const known = i => list.find(x=>x.id===i);
function read(){ const o = parse(get(LIST)); list = o&&Array.isArray(o.list) ? o.list.filter(x=>x&&typeof x.id==='string') : []; cur = o&&known(o.cur) ? o.cur : list[0] ? list[0].id : null;
  const old = parse(get(OLD)); if(old&&Array.isArray(old.musicians)&&!list.length){ const id = add(); if(write(id,old)) del(OLD); } }   // the single save from before
const keep = () => put(LIST,JSON.stringify({cur,list}));
function add(){ let n = 1; while(known('s'+n)) n++; const id = 's'+n; list.push({id,at:0}); cur = id; return id; }
function facts(s){ const T = s.story||{}, C = LU.story.chapters; return {band:s.band,level:s.level,songs:(s.stats||{}).songs||0,ones:s.number1s||0,time:Math.round(s.time||0),where:T.free?'Just playing':T.fin?'Story finished':'Chapter '+((T.ch||0)+1)+': '+((C[T.ch||0]||{}).title||'')}; }
function write(id,s){ const x = known(id); if(!x) return false; Object.assign(x,facts(s),{at:Date.now()}); const a = put(ONE+id,JSON.stringify(s)), b = keep(); return a&&b; }
LU.saves = {max:MAX,
  get list(){ return list.slice().sort((a,b)=>b.at-a.at); }, get current(){ return cur; }, get works(){ return ok; }, read, full:()=>list.length>=MAX,
  start(){ if(list.length>=MAX) return null; return add(); },                          // a place for a new band
  write:s=>{ if(!cur) add(); return write(cur,s); },
  copy(s){ if(list.length>=MAX) return null; const was = cur, id = add(); write(id,s); cur = was; keep(); return id; },
  data:i=>parse(get(ONE+i)), use(i){ if(known(i)){ cur = i; keep(); } },
  remove(i){ list = list.filter(x=>x.id!==i); del(ONE+i); if(cur===i) cur = null; keep(); }};
})();
