// Every menu, the HUD and the solo minigame. Owned by menus.
(function(){
const LU = globalThis.LU, U = LU.ui = {};
let E = null, onNew = () => {}, live = false;
const $ = id => document.getElementById(id), S = () => LU.scene, C = () => LU.chars, A = () => LU.audio, D = () => LU.data;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const sfx = n => { try{ A().sfx(n); }catch(e){} };

// ---------- the size of the screen ----------
// The layout only ever sees this box. A window too small for the menus gets a bigger box, shrunk to fit; a very large screen gets a smaller one, enlarged.
const view = U.view = {w:innerWidth||1,h:innerHeight||1,s:1}; let refit = null;
U.fit = () => { const W = Math.max(1,innerWidth), H = Math.max(1,innerHeight); let s = Math.min(1,Math.max(Math.min(W/320,H/560),Math.min(W/560,H/320))); if(s>=1) s = Math.max(1,Math.floor(Math.min(W/1920,H/1080)*2)/2);
  Object.assign(view,{w:W/s,h:H/s,s}); $('game').style.cssText = s===1?'':`right:auto;bottom:auto;width:${W/s}px;height:${H/s}px;transform:scale(${s});transform-origin:0 0`; if(live){ U.peek(null); if(goalUntil) aim(); } if(refit) refit(); return view; };
// Where something is inside that box
const at = el => { const r = el.getBoundingClientRect(), g = $('game').getBoundingClientRect(), s = view.s, left = (r.left-g.left)/s, top = (r.top-g.top)/s, width = r.width/s, height = r.height/s; return {left,top,width,height,right:left+width,bottom:top+height}; };

// ---------- small helpers ----------
function h(tag, props, ...kids){
  const [t,...cls] = tag.split('.'), el = document.createElement(t||'div'); el.className = cls.join(' ');
  for(const k in props||{}){ const v = props[k]; if(v==null||v===false) continue;
    if(k==='class') el.className = (el.className+' '+v).trim(); else if(k==='style') el.style.cssText = v; else if(k==='html') el.innerHTML = v;
    else if(k.startsWith('on')) el.addEventListener(k.slice(2),v); else el.setAttribute(k, v===true?'':v); }
  if(t==='button') el.type = 'button';
  return put(el,kids);
}
function put(el,kids){ for(const k of kids){ if(k==null||k===false||k==='') continue; if(Array.isArray(k)) put(el,k); else el.append(k); } return el; }
const wipe = el => { el.textContent=''; return el; };
const text = (el,s) => { if(el&&el.textContent!==s) el.textContent = s; };
const show = (el,on) => { if(el.hidden===!!on) el.hidden = !on; };
const cls = (el,c,on) => { if(el.classList.contains(c)!==!!on) el.classList.toggle(c,!!on); };
const id = x => x&&typeof x==='object' ? x.id : x;
const find = (list,x) => (list||[]).find(o=>o.id===id(x));
const genre = x => find(D().genres,x)||{id:id(x),name:String(id(x)),slots:[]}, theme = x => find(D().themes,x)||{id:id(x),name:String(id(x))};
const inst = x => find(D().instruments,x)||{id:id(x),name:String(id(x)),stats:[]}, furn = x => find(D().furniture,x);
const family = x => find(D().families,x)||{name:'',color:'#b9a7c9'}, quirk = x => typeof x==='object'&&x ? x : find(D().quirks,x);
// Everybody comes from one kind of music. Its sign is the wallpaper behind them, its name is on a label, and it earns extra points
const SIGN = {rock:'M14 1 4 14h6l-2 9 12-14h-7z',metal:'M12 2C6 2 3 6 3 10c0 3 1 5 3 6v5h3v-3h2v3h2v-3h2v3h3v-5c2-1 3-3 3-6 0-4-3-8-9-8zM6 9h4v4H6zM14 9h4v4h-4z',punk:'M3 6 6 3l6 6 6-6 3 3-6 6 6 6-3 3-6-6-6 6-3-3 6-6z',pop:'M12 21C5 15 2 12 2 8c0-3 2-5 5-5 2 0 4 1 5 3 1-2 3-3 5-3 3 0 5 2 5 5 0 4-3 7-10 13z',
  electronic:'M2 12h4v9H2zM7 5h4v16H7zM12 9h4v12h-4zM17 2h4v19h-4z',urban:'M12 2a10 10 0 1 0 .01 0zM12 8a4 4 0 1 1-.01 0zM12 11a1 1 0 1 0 .01 0z',country:'M1 15c3 5 19 5 22 0l-1-2c-1 1-3 2-5 1L16 6c-1-2-3-1-4 0-1-1-3-2-4 0l-1 8c-2 1-4 0-5-1z',
  world:'M12 7a5 5 0 1 0 .01 0zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM4 5l1-1 3 3-1 1zM16 17l1-1 3 3-1 1zM19 4l1 1-3 3-1-1zM7 16l1 1-3 3-1-1z',jazz:'M8 3l13-2v15a4 3 0 1 1-3-3V6l-7 1v12a4 3 0 1 1-3-3z'};
const papers = {}, paper = id => papers[id] = papers[id]||(LU.pxIcons&&LU.pxIcons.paper?LU.pxIcons.paper(id,family(id).color):`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 72 72"><g fill="#2a1433" fill-opacity=".3" fill-rule="evenodd"><path transform="translate(5 5) scale(1.1)" d="${SIGN[id]||SIGN.pop}"/><path transform="translate(41 41) scale(1.1)" d="${SIGN[id]||SIGN.pop}"/></g></svg>`)}")`);
const wall = m => h('span.paper',{'aria-hidden':'true',style:`background-image:${paper(m.family)}`}), kind = m => h('em.kind',null,family(m.family).name);
const more = () => Math.round((E.home-1)*100)+'%', homeText = m => { const l = D().genres.filter(g=>g.family===m.family).map(g=>g.name); return more()+' more points in '+(l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0]||'')+' songs.'; };
const homeTag = (m,g) => E.atHome(m,g)&&h('small.home',{title:homeText(m)},'+'+more()+' '+family(m.family).name);
const mus = x => find(E.state.musicians,x), secs = t => Math.max(0,Math.ceil(t))+' s';
const known = (g,t) => (E.state.known||{})[id(g)+'|'+id(t)];
const FACES = ['Bad fit','Okay','Good match','Perfect match'];
const ask = (fn,...a) => { try{ return fn.apply(E,a); }catch(e){ console.error(e); return {ok:false,why:'That did not work'}; } };
function act(r,good){ if(!r||r.ok===false){ sfx('error'); U.toast((r&&r.why)||'Not right now','bad'); return false; } if(good) sfx(good); return true; }

// ---------- pictures ----------
const dpr = () => Math.min(2,(globalThis.devicePixelRatio||1)*Math.max(1,view.s));
function pic(src,w,hh,c){ const el = h('canvas.'+(c||'pic'),{'aria-hidden':'true'}); if(!src) return el;
  el.width = src.width; el.height = src.height; el.getContext('2d').drawImage(src,0,0); el.style.width = w+'px'; el.style.height = (hh||w*src.height/src.width)+'px'; return el; }
function bust(m,size=64,mood){ let c; try{ c = C().bust(m.look,Math.round(size*dpr()),{mood:mood||(m.energy<1?'tired':'happy')}); }catch(e){} 
  return h('span.bust',{style:`--fam:${family(m.family).color};width:${size}px;height:${size}px`},pic(c,size,size)); }
function full(m,w,hh,pose){ let c; try{ c = C().full(m.look,Math.round(w*dpr()),Math.round(hh*dpr()),pose||'idle'); }catch(e){} return pic(c,w,hh,'full'); }
function item(name,size=32){ let c; try{ c = S().itemIcon(name,Math.round(size*dpr())); }catch(e){} return pic(c,size,size,'item'); }
function dot(size=60){ let c; try{ c = C().agentBust(Math.round(size*dpr())); }catch(e){} return pic(c,size,size,'dotface'); }
const statURL = {};
function stat(s,size=22){ if(!(s in statURL)){ try{ statURL[s] = S().statIconURL(s,64); }catch(e){ statURL[s]=''; } }
  const st = LU.stat(s)||{name:s}; return h('img.stat',{src:statURL[s],alt:st.name,title:st.name,width:size,height:size,draggable:'false'}); }
const I = '#2a1433', P = {
  close:`<path d="M6 6l12 12M18 6L6 18" stroke-width="4.5"/>`, back:`<path d="M14.5 5L7.5 12l7 7" stroke-width="4.5"/>`,
  check:`<path d="M5 12.5l5 5L19.500 7" stroke-width="4.500"/>`, menu:`<path d="M4 6.500h16M4 12h16M4 17.500h16" stroke-width="4"/>`,
  lock:`<path d="M8 11V8a4 4 0 018 0v3" stroke-width="2.6"/><rect x="5" y="10.500" width="14" height="10" rx="2.500" fill="currentColor" stroke="none"/>`,
  dice:`<rect x="3.500" y="3.500" width="17" height="17" rx="4" fill="#fff" stroke="${I}" stroke-width="2.4"/><g fill="${I}" stroke="none"><circle cx="8.300" cy="8.300" r="1.700"/><circle cx="15.700" cy="8.300" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="8.300" cy="15.700" r="1.700"/><circle cx="15.700" cy="15.700" r="1.700"/></g>`,
  hot:`<path d="M12.500 2.500c.6 3.700 5.700 5.600 5.700 11a6.200 6.200 0 01-12.400 0c0-2.600 1.500-4 2.300-5.400.7 1 1.200 1.500 2 1.900.2-2.700.8-5.300 2.400-7.500z" fill="#ff5340" stroke="${I}" stroke-width="2"/><path d="M12 20.500a3.200 3.200 0 01-3-3.400c0-1.800 1.700-2.500 2.700-4.600 1.700 1.400 3.300 2.800 3.300 4.700a3.100 3.100 0 01-3 3.300z" fill="#ffc928" stroke="none"/>`,
  cold:`<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9" stroke="${I}" stroke-width="5.500"/><path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9" stroke="#7fdcff" stroke-width="2.600"/>`,
  again:`<path d="M19 12a7 7 0 11-2.200-5.100M17.500 2.800v4.600h-4.600" stroke-width="3"/>`, clock:`<circle cx="12" cy="12" r="8.500" fill="#fff" stroke-width="2.600"/><path d="M12 7v5.300l3.300 2" stroke-width="2.600"/>`,
  bolt:`<path d="M13.500 2.500L5 13.500h5.500L9.500 21.500 19 10h-6z" fill="#ffc928" stroke="${I}" stroke-width="2"/>`, city:`<path d="M3 21V10h6v11M9 21V4h7v17M16 21v-8h5v8" fill="#8fe3ff" stroke="${I}" stroke-width="2.200"/><path d="M12.500 8v.1M12.500 12v.1M12.500 16v.1" stroke="${I}" stroke-width="2.400"/>`,
  plus:`<path d="M12 5v14M5 12h14" stroke-width="4.500"/>`, crown:`<path d="M3.500 18.500L2.500 7l5.300 4L12 4l4.200 7 5.300-4-1 11.500z" fill="#ffc928" stroke="${I}" stroke-width="2.200"/>`, pin:`<path d="M12 21.500s-7-6.500-7-11.700a7 7 0 0114 0c0 5.200-7 11.700-7 11.700z" fill="#ff4f8b" stroke="${I}" stroke-width="2.200"/><circle cx="12" cy="9.700" r="2.400" fill="#fff" stroke="none"/>`
};
const ic = (n,size=20) => h('span.ic',{'aria-hidden':'true',style:`width:${size}px;height:${size}px`,html:`<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${P[n]||''}</svg>`});
function face(tier,size=30){ const u = tier==null, col = u?'#e3d8ea':['#ff6b5e','#9cc3e6','#3fdc8b','#ffc928'][tier];
  const eyes = tier===3?'<path d="M6.500 10.500q1.700-2.800 3.400 0M14.100 10.500q1.700-2.800 3.400 0" fill="none"/>':'<circle cx="8.500" cy="9.800" r="1.100" fill="#2a1433"/><circle cx="15.500" cy="9.800" r="1.100" fill="#2a1433"/>';
  const mouth = ['<path d="M8 17q4-4 8 0" fill="none"/>','<path d="M8.300 15.500h7.400" fill="none"/>','<path d="M7.500 14q4.500 4.700 9 0" fill="none"/>','<path d="M6.800 13.200h10.400q-.6 5.800-5.200 5.800t-5.200-5.800z" fill="#fff"/>'][tier];
  const label = u?'Not tried yet':FACES[tier];
  return h('span.face',{role:'img','aria-label':label,title:label,style:`width:${size}px;height:${size}px`,html:`<svg viewBox="0 0 24 24" width="100%" height="100%" stroke="#2a1433" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10.600" fill="${col}"/>${u?'<path d="M9 9.500a3 3 0 113.700 2.900c-.6.200-.7.700-.7 1.600M12 17.300v.1" fill="none" stroke-width="2.600"/>':eyes+mouth}</svg>`}); }
function pips(m){ const n = m.energy||0, el = h('span.pips',{role:'img','aria-label':`Energy ${Math.floor(n)} of 7`}); 
  for(let i=0;i<7;i++) el.append(h('i',{class:n>=i+.98?'on':n>i+.3?'half':''})); if(n<2) el.classList.add('low'); return el; }
const money = (icon,n,c) => h('span.money.'+(c||''),null,item(icon,24),h('b',null,LU.fmt(n)));
// Buttons that cannot be used stay tappable and say why.
function btn(label,o={}){ const b = h('button.btn',{class:o.cls||'','data-k':o.k||label,'aria-disabled':o.why?'true':null,'aria-label':o.aria,
  onclick:e=>{ if(o.why){ sfx('error'); U.toast(o.why,'bad'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } else o.fn(e); }},o.icon,label&&h('span',null,label),o.after); return b; }

// ---------- windows ----------
let panel = null, pending = false, holding = false, pops = [], dlg = null, solo = null, back0 = null;
function openPanel(def){
  if(!panel) back0 = document.activeElement; const old = panel; panel = null; if(old&&old.def.onClose) old.def.onClose(true);
  const box = wipe($('modal')), body = h('div.body',{'data-scroll':'body'}), foot = h('div.foot');
  const head = h('header',null, def.back&&h('button.round.back',{'aria-label':'Back',onclick:()=>def.back()},ic('back',24)), def.icon&&h('span.hicon',null,def.icon), h('h2',null,def.title),
    def.closable!==false&&h('button.round.x',{'aria-label':'Close',onclick:()=>closePanel()},ic('close',24)));
  const el = h('section.panel.s-'+def.section,{class:(def.cls||'')+(old?' swap':''),role:'dialog','aria-modal':'true','aria-label':def.title,tabindex:'-1'},head,body,foot);
  box.append(h('div.scrim',{onclick:()=>{ if(def.closable!==false&&def.scrim!==false) closePanel(); }}),el); box.hidden = false;
  panel = {def,el,body,foot,sig:''}; U.peek(null); cls($('toasts'),'up',true); draw(); if(!old) sfx('open'); el.focus({preventScroll:true}); hideGuide(); slow();
}
function draw(){ const p = panel; if(!p) return; const keep = {}, a = document.activeElement, k = p.el.contains(a)&&a.dataset?a.dataset.k:null;
  p.el.querySelectorAll('[data-scroll]').forEach(e=>keep[e.dataset.scroll]=[e.scrollTop,e.scrollLeft]);
  wipe(p.body); wipe(p.foot); p.foot.className = 'foot'; p.bar = p.purse = null; p.def.render(p.body,p.foot); show(p.foot,p.foot.childNodes.length); p.sig = p.def.sig?p.def.sig():'';
  p.el.querySelectorAll('[data-scroll]').forEach(e=>{ const s = keep[e.dataset.scroll]; if(s){ e.scrollTop = s[0]; e.scrollLeft = s[1]; } });
  if(k){ const f = [...p.el.querySelectorAll('[data-k]')].find(e=>e.dataset.k===k); if(f) f.focus({preventScroll:true}); } }
function closePanel(quiet){ const p = panel; if(!p) return; panel = null; $('modal').hidden = true; wipe($('modal')); if(!quiet) sfx('close');
  if(p.def.onClose) p.def.onClose(false); if(p.def.wait) pending = false;
  if(back0&&back0.isConnected) back0.focus({preventScroll:true}); back0 = null; slow();
  if(pending&&!panel){ pending = false; const w = waiting(); if(w) setTimeout(()=>{ if(!panel&&!solo) w.open(); },180); } }
// A small box above everything: confirm, level up, new city.
function dialog(o){ const el = wipe($('dialog')); const was = document.activeElement;
  const done = v => { el.hidden = true; wipe(el); dlg = null; if(was&&was.isConnected) was.focus({preventScroll:true}); if(v) v(); };
  const box = h('section.dialog.s-'+(o.section||'menu'),{role:'alertdialog','aria-modal':'true','aria-label':o.title,tabindex:'-1',class:o.cls},o.top,h('h2',null,o.title),o.text&&h('p',null,o.text),o.kids,
    h('div.row',null,o.buttons.map(b=>btn(b.label,{cls:b.cls||'',fn:()=>done(b.fn)}))));
  el.append(h('div.scrim'),box); el.hidden = false; dlg = {cancel:()=>done((o.buttons.find(b=>b.cancel)||{}).fn)}; box.querySelector('.row .btn:last-child').focus({preventScroll:true}); }
const sure = (title,txt,yes,fn,nope) => dialog({title,text:txt,section:'record',buttons:[{label:nope||'Keep it',cancel:true,cls:'white'},{label:yes,cls:'red',fn}]});
U.isModal = () => !!(panel||dlg||solo||U.sceneOn()||!$('title').hidden);
U.isHeld = () => U.sceneOn()||!!(panel&&panel.def.section==='menu');   // the menu and the story stop the clock
U.toast = (msg,kind) => { const box = $('toasts'); if(!box||!msg) return; const last = box.lastElementChild; if(last&&last.textContent===msg){ last.remove(); }
  const t = h('div.toast',{class:kind||''},h('span',null,msg)); box.append(t); cls(box,'up',U.isModal()); while(box.children.length>(U.isModal()?1:3)) box.firstChild.remove(); setTimeout(()=>{ t.classList.add('bye'); setTimeout(()=>t.remove(),220); },2300+msg.length*22); };
const seen = k => !!((E.state.seenTips||{})[k]), learn = k => { if(E.state){ (E.state.seenTips = E.state.seenTips||{})[k] = 1; } };
const strip = (k,txt) => seen(k) ? null : h('div.strip',null,dot(46),h('p',null,txt));
const purse = () => h('div.purse',null,item('coin',24),panel.purse = h('b',null,LU.fmt(E.state.coins)),h('span',null,'to spend'));
const empty = txt => h('p.empty',null,txt);

// ---------- HUD ----------
const hud = {}, tw = {coins:0,insp:0,fans:0};
function buildHud(){
  const chip = (key,icon,label,fn) => { hud[key] = h('b',null,'0'); return h('button.chip.'+key,{'aria-label':label,onclick:fn},item(icon,30),hud[key]); };
  put(wipe($('hud')),[ h('button.fans',{'aria-label':'Fans and charts',onclick:()=>openCharts()}, h('span.badge',null,item('fan',58)),h('span.lvl',null,hud.level = h('b',null,'1')),
      h('span.fbar',null,hud.fbar = h('i')), h('span.ftext',null,hud.ftitle = h('span'),hud.fans = h('b'))),
    h('div.chips',null,chip('coins','coin','Coins. Opens the store',()=>openStore()),
      chip('insp','insp','Inspiration',()=>U.toast('Inspiration pays for solos, 30 a go. Drag someone onto an instrument and let them jam for more.')),
      chip('drinks','drink','Drinks',()=>U.toast('One drink fills up one person. Don\'t ask what is in it. Win more with hits and challenges.'))),
    h('button.round.menu',{'aria-label':'Menu',onclick:()=>openMenu()},ic('menu',26)),
    h('div.news',null,hud.city = h('button.tag',{onclick:()=>openCharts()}),hud.trend = h('span.trend')), hud.quest = h('button.quest',{hidden:true,onclick:()=>U.openGoals('story')},item('challenge',26),hud.qtext = h('span'),hud.qn = h('b')), hud.arrow = h('button.goalarrow',{hidden:true,onclick:()=>{ goals = []; goalOff(); U.openGoals(arrowTab); }}) ]);
  const nav = wipe($('nav')); const N = (k,label,icon,fn) => { const b = hud['n_'+k] = h('button.nb.'+k,{onclick:fn},item(icon,56),h('span',null,label),h('i.red')); nav.append(b); };
  N('record','Record','record',()=>U.openGenrePicker()); N('train','Train','train',()=>openTrain()); N('band','Band','band',()=>openBand()); N('chal','Goals','challenge',()=>U.openGoals()); N('store','Store','store',()=>openStore());
  const t = wipe($('tablet')); hud.pts = {}; hud.ptsBox = {};
  put(t,[h('div.ttop',null,hud.tname = h('button.tname',{onclick:()=>openSong()}),hud.tface = h('span.tface')),
    h('div.tbar',null,['write','record','mix'].map(p=>h('span.tseg.'+p,null,hud['seg_'+p] = h('i'),h('em',null,{write:'Write',record:'Record',mix:'Mix'}[p])))),
    h('div.tstats',null,LU.STATS.map(s=>hud.ptsBox[s.id] = h('span',{style:`--c:${s.color}`},stat(s.id,26),hud.pts[s.id] = h('b',null,'0'))))]);
}
// A bouncing arrow at the goals line (or at the Goals button, for challenges) whenever something is finished. It waits until the screen is free.
let goals = [], goalUntil = 0, arrowTab = 'story';
U.goalDone = (t,tab) => { goals.push([t,tab]); };
function goalOff(){ goalUntil = 0; show(hud.arrow,false); cls($('game'),'goaling',false); cls(hud.quest,'done',false); hud.n_chal.classList.remove('pointed'); }
function goalTick(free){ const now = performance.now(); if(goalUntil&&(now>goalUntil||!free)){ if(!free&&goalUntil-now>2500){ cls($('game'),'goaling',false); return void show(hud.arrow,false); } goalOff(); } if(!free) return; if(goalUntil){ show(hud.arrow,true); cls($('game'),'goaling',true); return; } const g = goals.shift(); if(!g) return;
  arrowTab = g[1]||'story'; const nav = arrowTab==='chal'; put(wipe(hud.arrow),[h('span.ptr',{'aria-hidden':'true'},ic('back',34)),h('span',null,h('b',null,nav?'Challenge done! ':'Goal done! '),g[0]),ic('check',24)]); const low = nav||hud.quest.hidden; cls(hud.arrow,'low',low); if(low) $('bottom').insertBefore(hud.arrow,$('nav')); else $('hud').append(hud.arrow); cls($('game'),'goaling',true); cls(hud.quest,'done',!nav); cls(hud.n_chal,'pointed',nav); show(hud.arrow,true); goalUntil = now+7000; aim(); }
// Down by the buttons it has a row of its own, and its tip points at Goals
function aim(){ const a = hud.arrow; if(!a.classList.contains('low')) return; const n = at(hud.n_chal), b = at(a); a.style.setProperty('--px',LU.clamp(n.left+n.width/2-b.left,24,Math.max(24,b.width-24))+'px'); }
let moved = false, slowIn = 0, actSig = '', newsSig = '', faceSig = '', lastRoyal = 0;
U.update = (state,dt) => {
  if(!live){ live = true; actSig = null; newsSig = faceSig = ''; tw.coins = state.coins; tw.insp = state.insp; tw.fans = state.fans; show($('hud'),true); show($('bottom'),true); if(moved){ moved = false; hud.n_record.focus({preventScroll:true}); } }
  for(const k in tw){ const to = state[k]||0; if(tw[k]!==to){ tw[k] += (to-tw[k])*Math.min(1,dt*9); if(Math.abs(to-tw[k])<.6) tw[k] = to; } }
  text(hud.coins,LU.fmt(tw.coins)); text(hud.insp,LU.fmt(tw.insp)); text(hud.drinks,LU.fmt(state.drinks)); text(hud.fans,LU.fmt(tw.fans));
  const g = state.song; if(g){ for(const s of LU.STATS){ const v = LU.fmt((g.points||{})[s.id]||0), el = hud.pts[s.id]; if(el.textContent!==v){ el.textContent = v; bump(hud.ptsBox[s.id]); } }
    const order = ['write','pickBand','record','pickMixer','mix','name'], at = order.indexOf(g.phase), fr = g.total?LU.clamp(1-g.left/g.total,0,1):0;
    [['write',0],['record',2],['mix',4]].forEach(([p,i])=>{ const f = at>i?1:at===i&&!(p==='write'&&!g.writer)?fr:0, el = hud['seg_'+p], v = f.toFixed(3); if(el._v!==v){ el._v = v; el.style.transform = `scaleX(${v})`; } }); }
  if((slowIn-=dt)<=0){ slowIn = .2; slow(); }
};
function bump(el){ const n = performance.now(); if(calm()||n-(el._t||0)<220) return; el._t = n; el.animate([{transform:'scale(1)'},{transform:'scale(1.18)'},{transform:'scale(1)'}],{duration:200}); }
// Several times a second: things that do not need every frame.
function slow(){
  if(!E||!E.state||!live) return; const s = E.state, g = s.song, lp = ask(E.levelProgress)||{}, ci = ask(E.cityInfo)||{};
  text(hud.level,String(lp.level||s.level)); text(hud.ftitle,lp.title||''); hud.fbar.style.transform = `scaleX(${LU.clamp((lp.cur||0)/(lp.next||1),0,1)})`;
  const tr = s.trend||{}, ns = ci.name+JSON.stringify([tr.hot,tr.cold]); if(ns!==newsSig){ newsSig = ns; put(wipe(hud.city),[ic('pin',20),h('span',null,ci.name||'')]);
    put(wipe(hud.trend),[...(tr.hot||[]).slice(0,1).map(x=>h('span.tag.hot',null,ic('hot',20),'Hot: '+genre(x).name)),...(tr.cold||[]).slice(0,1).map(x=>h('span.tag.cold',null,ic('cold',18),'Cold: '+genre(x).name))]); }
  const q = U.tracker(); show(hud.quest,!!q); if(q&&q.key!==hud.qkey){ const grew = hud.qkey!=null; hud.qkey = q.key; text(hud.qtext,q.text); text(hud.qn,q.count); cls(hud.quest,'ready',q.ready); if(grew&&!calm()) bump(hud.quest); }
  const ready = (s.challenges||[]).some(c=>c.done)||!!(q&&q.ready), afford = !g&&!!affordable(); cls(hud.n_chal,'dot',ready); cls(hud.n_store,'glow',!!affordable()); cls(hud.n_band,'dot',!!(s.audition&&s.audition.people));
  cls(hud.n_record,'busy',!!g); const w = waiting(); cls(hud.n_record,'dot',!!w);
  show($('tablet'),!!g); cls($('game'),'singing',!!g); if(g){ text(hud.tname,genre(g.genre).name+' about '+theme(g.theme).name.toLowerCase()); const t = g.phase==='write'?known(g.genre,g.theme):g.tier; if(faceSig!==String(t)){ faceSig = String(t); wipe(hud.tface).append(face(t,38)); if(g.phase!=='write'&&!calm()) bump(hud.tface); } } else faceSig = '';
  action(g,w);
  if(panel&&!holding&&panel.def.sig&&panel.def.sig()!==panel.sig) draw(); if(panel){ if(panel.purse) text(panel.purse,LU.fmt(s.coins)); if(panel.def.tick) panel.def.tick(); }
  if(!panel&&!dlg&&!solo&&!U.sceneOn()&&$('title').hidden&&!(g&&g.phase!=='write')&&!holding){ if(!(!g||!g.writer)||(!U.storyStep()&&!(!g&&!pops.length&&s.seenTips.tour==='due'&&U.tour()))){ if(pops.length&&!U.sceneOn()&&!dlg) pops.shift()(); } }
  peekDraw(); goalTick(!panel&&!dlg&&!solo&&!U.sceneOn()&&$('title').hidden); if(goalUntil&&hud.arrow.classList.contains('low')) hideGuide(); else guide(s,g,w,ready,afford);
}
let shopAt = 0, shopHit = null; function affordable(){ const n = performance.now(); if(n-shopAt>900){ shopAt = n; shopHit = (ask(E.shop)||[]).find?.(x=>x.ok)||null; } return shopHit; }
function waiting(){ const g = E.state&&E.state.song; if(!g) return null;
  if(g.phase==='write'&&!g.writer) return {label:'Pick a writer',open:()=>openWriter(g.genre,g.theme)};
  return {pickBand:{label:'Pick the line-up',open:openLineup},pickMixer:{label:'Pick a mixer',open:openMixer},name:{label:'Name your song',open:openResults}}[g.phase]||null; }
let soloPick = null;
function action(g,w){ const box = $('action'); let sig = '';
  const list = g&&g.phase==='record' ? Object.entries(g.band||{}).filter(e=>e[1]).map(([i,m])=>({i,m:mus(m)})).filter(x=>x.m).map(x=>{ const c = ask(E.canSolo,x.m.id); return {...x,ok:c===true||!!(c&&c.ok),why:(c&&c.why)||'Not right now',used:(g.solos||[]).includes(x.m.id)}; }) : null;
  if(w) sig = 'w'+g.phase;
  if(list) sig = 's'+list.map(x=>x.m.id+x.ok+x.used+x.why).join()+soloPick;
  if(sig===actSig||(holding&&sig)) return; actSig = sig; wipe(box); if(w){ box.append(h('button.btn.big.prompt',{onclick:()=>w.open()},item(g.phase==='name'?'record':'band',38),h('span',null,w.label))); return; }
  if(!list||!list.length) return; const best = list.find(x=>x.ok&&x.m.id===soloPick)||list.find(x=>x.ok), one = best||list.find(x=>!x.used)||list[0], all = list.every(x=>x.used);
  if(all) return void box.append(h('div.soloed',null,ic('check',22),'Everyone has had a solo'));
  put(box,[h('div.solodock',null,h('button.btn.big.solo',{class:best?'pulse':'','aria-disabled':best?null:'true',onclick:()=>best?startSolo(best.m,best.i):(sfx('error'),U.toast(one.why,'bad'))},bust(one.m,52),h('span',null,'Solo!'),h('small',null,item('insp',22),'30')),
    list.length>1&&h('div.who',{style:`--n:${list.length>4?3:2}`,role:'group','aria-label':'Who plays the solo'},list.map(x=>h('button',{class:(x===one?'on ':'')+(x.ok?'':'off'),'aria-pressed':x===one?'true':'false','aria-label':x.m.name+(x.used?', done':x.ok?'':', '+x.why),onclick:()=>{ if(!x.ok){ sfx('error'); return U.toast(x.used?x.m.name+' already had a solo':x.why,'bad'); } soloPick = x.m.id; actSig = ''; slow(); }},bust(x.m,40),x.used&&h('i.tick',null,ic('check',14))))))]); }

// ---------- what an instrument uses ----------
// Shown while the mouse is over an instrument, after a tap on it, and while carrying somebody over it. It never blocks a tap.
let peekAt = null, peekSig = '', peekEnd = 0;
U.peek = (i,x,y,o) => { o = o||{}; const box = $('peek'); if(!i||!live){ if(peekAt){ peekAt = null; peekSig = ''; show(box,false); wipe(box); } return; }
  const same = peekAt&&peekAt.i===i&&peekAt.who===o.who; if(!same||o.stay) peekAt = {i,x,y,who:o.who}; if(o.stay) peekEnd = performance.now()+7000; else if(!same) peekEnd = 0; peekDraw(); };
function peekDraw(){ if(!peekAt) return; if(U.isModal()||(peekEnd&&performance.now()>peekEnd)) return U.peek(null); const i = peekAt.i, I2 = inst(i), sk = E.instrSkills(i), by = E.state.musicians.find(m=>m.st.spot===i&&m.id!==peekAt.who), who = mus(peekAt.who), one = m => m.name.split(' ')[0], full2 = m => sk.every(s=>full100(m,s));
  const note = i==='desk'?'Whoever writes the song sits here.':i==='console'?'Whoever mixes the song sits here.':by?(by.st.kind==='jam'?(full2(by)?one(by)+' has learned all they can here. It still earns inspiration.':one(by)+' is jamming. +1 to each skill, again and again.'):one(by)+' is playing this one.'):who?(full2(who)?one(who)+' has learned all they can here. It still earns inspiration.':'Let go to jam. +1 to each skill, again and again.'):'Drag someone here to jam. +1 to each skill, again and again.';
  const m = who||by, sig = [i,note,m&&sk.map(s=>m.stats[s])].join('|'); if(sig===peekSig) return; peekSig = sig; const box = wipe($('peek'));
  put(box,[h('b.pkname',null,item(i,30),h('span',null,I2.name)),h('span.pkuse',null,sk.map(s=>h('span.sk',null,stat(s,24),h('span',null,LU.stat(s).name),m&&h('b',null,LU.fmt(m.stats[s]||0))))),h('small',null,note)]); show(box,true);
  // Above the pointer if there is room, and clear of the buttons at the top and bottom
  const w = box.offsetWidth, hh = box.offsetHeight, up = at($('hud')).bottom+6, lo = at($('bottom')).top-hh-6, t = peekAt.y-hh-26>=up?peekAt.y-hh-26:peekAt.y+30;
  box.style.left = LU.clamp(peekAt.x-w/2,8,Math.max(8,view.w-w-8))+'px'; box.style.top = LU.clamp(t,Math.min(up,Math.max(6,lo)),Math.max(6,lo))+'px'; }

// ---------- Dot's hints ----------
let tip = null, tipWait = 0;
function hideGuide(){ cls($('game'),'hinting',false); if(tip){ wipe($('guide')); if(tip.glow) cls(tip.glow,'pulse',false); tip = null; } }
function guide(s,g,w,ready,afford){
  if(panel||dlg||solo||U.sceneOn()||!$('title').hidden) return hideGuide();
  const songs = (s.stats||{}).songs||0, first = songs===0, tired = s.musicians.some(m=>m.active&&m.energy<4&&m.st.kind==='idle');
  const T = [['start',first&&!g,U.lesson()?'Ready when you are. Tap Record and we\'ll make your first song.':'Big red button. You know you want to.',hud.n_record,true],
    ['watch',first&&g&&g.phase==='write'&&g.writer,U.lesson()?'See the little icons popping up? Each one is a point for that skill. They all add up on the song\'s board.':'Every pop is a point for the song. Try to look busy for a few seconds.'],
    ['solo',g&&g.phase==='record'&&s.insp>=30&&g.left<g.total-2,U.lesson()?'Step 4 of 6. Tap a small face to choose who shows off, then tap Solo. Keep tapping to hold the light in the green.':'Tap Solo! It is loud, it is showy, and it is worth a lot of points.'],
    ['after',!g&&songs===1&&s.seenTips.lesson==='done','That\'s your first song, and nobody called the police! Next time, put people in different places and see which numbers grow.',hud.n_band],
    ['claim',!g&&(s.challenges||[]).some(c=>c.done),'You finished a challenge. Your prize is going cold.',hud.n_chal], ['shop',!g&&songs>0&&afford,'Your coins are burning a hole in the sofa. Something in the Store is in reach.',hud.n_store],
    ['rest',!g&&songs>0&&tired,'Somebody is asleep with their eyes open. Drag them onto the sofa.'], ['jam',!g&&songs>1&&s.insp<30,'Out of ideas? Drag someone onto an instrument. Jamming earns inspiration, and +1 to both skills that instrument uses.'],
    ['limits',!g&&songs>5&&s.musicians.filter(m=>m.active&&atLimit(m)>=2).length>=2,'Some of the band have learned all they can hold. Hold auditions: new people have higher limits.',hud.n_band], ['train',!g&&songs>2,'Train makes your players better. There are buckets involved.',hud.n_train]];
  const now = performance.now();
  if(tip){ const t = T.find(x=>x[0]===tip.k); if(!t||!t[1]){ if(now-tip.at>1500||!t[1]){ if(tip.k!=='start') learn(tip.k); hideGuide(); tipWait = now+(first?800:9000); } } return; }
  if(now<tipWait) return; const t = T.find(x=>x[1]&&(x[4]||!seen(x[0]))); if(!t) return;
  tip = {k:t[0],at:now,glow:t[3]}; cls($('game'),'hinting',true); if(t[3]) cls(t[3],'pulse',true);
  $('guide').append(h('button.bubble',{'aria-label':t[2]+' Tap to hide',onclick:()=>{ learn(t[0]); hideGuide(); tipWait = performance.now()+(t[4]?20000:5000); }},dot(64),h('span',null,t[2])));
}

// ---------- making a song ----------
let choice = {g:null,t:null};
U.openGenrePicker = () => { const g = E.state.song; if(g){ const w = waiting(); return w?w.open():openSong(); }
  choice = {g:null,t:null}; openPick(); };
function openPick(){ openPanel({id:'pick',section:'record',title:'New song',icon:item('record',44),cls:'wide',
  sig:()=>JSON.stringify([choice,E.state.trend&&E.state.trend.hot,E.state.level]),
  render(b,f){ const gi = E.genreInfo(), ti = E.themeInfo(choice.g), both = choice.g&&choice.t, more = kind => { const n = (E.state.forSale[kind]||[]).length; return n?h('button.gmore',{'data-k':'more'+kind,onclick:()=>openStore('styles')},item('store',26),h('span',null,n+' more in the Store')):null; };
    b.classList.add('split');
    put(b,[U.coach(1)||strip('pick','Pick a genre and a topic. A big grin means they were made for each other.'),
      h('div.cols',null,h('div.col',null,h('h3',null,'Genre'),h('div.grid.genres',{'data-scroll':'g'},gi.filter(x=>x.open).map(x=>{ const g = genre(x.genre), on = g.id===choice.g; return h('button.gcard',{class:on?'on':'','data-k':'g'+g.id,'aria-pressed':on?'true':'false',style:`--c:${family(g.family).color}`,onclick:()=>{ choice.g = g.id; draw(); }},h('span',null,g.name),x.hot&&h('em.flag.hot',{'aria-label':'Hot'},ic('hot',18),h('span.fl',null,'Hot')),x.cold&&h('em.flag.cold',{'aria-label':'Cold'},ic('cold',16),h('span.fl',null,'Cold'))); }),
           more('genres'))),
        h('div.col',null,h('h3',null,'Topic'),h('div.grid.themes',{'data-scroll':'t'},ti.filter(x=>x.open).map(x=>{ const t = theme(x.theme), on = t.id===choice.t; return h('button.tcard',{class:on?'on':'','data-k':'t'+t.id,'aria-pressed':on?'true':'false',onclick:()=>{ choice.t = t.id; draw(); }},face(x.tier,32),h('span',null,t.name),x.recent&&h('em.flag.again',{title:'You did this lately',role:'img','aria-label':'You did this lately'},ic('again',18))); }),
           more('themes'))))]);
    const t = ti.find(x=>id(x.theme)===choice.t)||{}, gx = gi.find(x=>id(x.genre)===choice.g)||{};
    put(f,[h('div.sum',null,face(both?t.tier:null,44),h('p',null,h('b',null,(choice.g?genre(choice.g).name:'Any genre')+' + '+(choice.t?theme(choice.t).name:'any topic')),h('small',null,!both?(choice.g?'Now pick a topic':choice.t?'Now pick a genre':'Whatever you feel like'):t.recent?'You did this one lately. Fans notice. Fans have notebooks.':gx.cold?'Out of fashion right now':t.tier==null?'Never been tried. What could go wrong?':FACES[t.tier]+(gx.hot?', and hot right now':'')))),
      btn('Next',{cls:'big white',k:'go',why:both?'':choice.g?'Pick a topic first.':choice.t?'Pick a genre first.':'Pick a genre and a topic first.',fn:()=>openWriter(choice.g,choice.t)})]); } }); }
const JOB = {idle:'Free',rest:'Resting',jam:'Jamming',write:'Writing',play:'Recording',mix:'Mixing',train:'Training'};
function whyNot(m){ if(m.st.kind==='train') return `${m.name} is training`; if(['write','play','mix'].includes(m.st.kind)) return `${m.name} is busy`; if(m.energy<1) return `${m.name} is out of energy`; return ''; }
const actives = () => E.state.musicians.filter(m=>m.active);
const drinkBtn = m => E.state.drinks>0 ? btn('Drink',{cls:'small mint',k:'dr'+m.id,icon:item('drink',22),aria:'Give '+m.name+' a drink',fn:e=>{ e.stopPropagation(); if(act(ask(E.drink,m.id),'drink')) draw(); }}) : null;
// Which skills a job uses, in words, so the player can compare the numbers and decide.
const uses = (what,stats) => { const l = [...new Set(stats)]; return h('h3.uses',null,h('span',null,what+' uses '),l.map((s,i)=>[i?h('span',null,' and '):null,h('span.sk',null,stat(s,24),LU.stat(s).name)])); };
// One list used for both the writer and the mixer. Always in the same order, so nobody is pushed forward.
function people(b,stats,sel,choose,g){
  b.append(h('div.people',null,actives().map(m=>{ const why = whyNot(m); return h('div.pwrap',null,h('button.person',{class:(m.id===sel?'on ':'')+(why?'off':''),'data-k':'p'+m.id,'aria-pressed':m.id===sel?'true':'false',onclick:()=>{ if(why){ sfx('error'); return U.toast(why,'bad'); } choose(m.id); draw(); }},
    bust(m,66),h('span.pinfo',null,h('b',null,m.name),homeTag(m,g),h('span.pst',null,[...new Set(stats)].map(s=>h('span',null,stat(s,24),LU.fmt(m.stats[s]||0)))),why?h('small.why',null,why.replace(m.name+' is ','').replace(/^./,c=>c.toUpperCase())):pips(m))),m.energy<1&&drinkBtn(m)); }))); }
const pickOne = () => actives().some(m=>!whyNot(m)) ? 'Tap a person first.' : 'Everyone is too tired or busy. Even the plants. Let them rest first.';
const peopleSig = () => actives().map(m=>[m.id,Math.floor(m.energy),m.st.kind]).join()+E.state.drinks;
function openWriter(g,t){ let sel = null; const has = !!E.state.song;
  openPanel({id:'writer',section:'record',title:'Who writes it?',icon:item('desk',44),back:has?null:openPick,wait:has,sig:peopleSig,
    render(b,f){ if(sel&&whyNot(mus(sel))) sel = null; put(b,[U.coach(2)||strip('writer','Compare the two numbers next to each person. Who gets the pencil?'),uses('Writing',['lyr','cre'])]); people(b,['lyr','cre'],sel,x=>sel = x,E.state.song?E.state.song.genre:g);
      f.append(btn('Start writing',{cls:'big white',k:'go',why:sel?'':pickOne(),fn:()=>{ if(!E.state.song&&!act(ask(E.startSong,g,t))) return; if(!act(ask(E.setWriter,sel),'phase')){ slow(); return; } learn('pick'); learn('writer'); closePanel(true); }})); } }); }
function openLineup(){ const g = E.state.song; if(!g) return; const G = genre(g.genre); let band = {};
  const owned = i => !E.state.items||E.state.items[i]>0; let slot = G.slots.find(owned)||G.slots[0];
  // Who played what last time: the player's own choice, not ours
  const usual = () => { const o = {}, u = E.state.usual||{}; for(const i of G.slots) if(owned(i)&&mus(u[i])&&mus(u[i]).active&&!whyNot(mus(u[i]))&&!Object.values(o).includes(u[i])) o[i] = u[i]; return o; };
  openPanel({id:'line',section:'band',title:'Line-up',icon:item('band',44),cls:'wide',wait:true,sig:peopleSig,
    render(b,f){ for(const k in band) if(whyNot(mus(band[k]))) delete band[k]; const placed = Object.values(band).filter(Boolean).length, spare = actives().filter(m=>!whyNot(m)&&!Object.values(band).includes(m.id)).length, need = inst(slot).stats, v = (m,i) => inst(i).stats.reduce((a,s)=>a+(m.stats[s]||0),0);
      put(b,[U.coach(3)||strip('line','Pick an instrument, then pick who plays it. Nobody can play two at once. The drummer tried.'),
        h('h3.lstep',null,h('i',null,'1'),h('span',null,'Pick an instrument'),h('small.lhelp',null,!placed?'Nobody has a job yet':spare?(spare===1?'One person still has nothing to do':spare+' people still have nothing to do'):'Everybody has a job. Time to record!')),
        h('div.slots',null,G.slots.map(i=>{ const m = mus(band[i]), I2 = inst(i), ok = owned(i); return h('button.slot',{class:(i===slot?'on ':'')+(m?'':'none ')+(ok?'':'shut'),'data-k':'s'+i,'aria-pressed':i===slot?'true':'false','aria-label':I2.name+', '+(m?m.name:ok?'empty':'not owned'),onclick:()=>{ if(!ok){ sfx('error'); return U.toast(`You don't own ${I2.name.toLowerCase()} yet. Look in the Store.`,'bad'); } slot = i; draw(); }},
            h('span.stop',null,item(i,34),h('b',null,I2.name)),m?bust(m,46):h('span.hole',null,ok?ic('plus',22):ic('lock',20)),h('span.sneed',null,I2.stats.map(s=>stat(s,24)),m&&h('b',null,LU.fmt(v(m,i)))),h('small',null,m?m.name.split(' ')[0]:ok?'Empty':'Not owned')); })),
        h('div.lwho',{style:`--at:${G.slots.indexOf(slot)}`},h('h3.lstep',null,h('i',null,'2'),h('span',null,mus(band[slot])?mus(band[slot]).name.split(' ')[0]+' is on '+inst(slot).name.toLowerCase():'Who is on '+inst(slot).name.toLowerCase()+'?'),h('small.lneed',null,'It uses ',need.map((s,i)=>[i?h('span',null,' and '):null,h('span.sk',null,stat(s,24),LU.stat(s).name)])),mus(band[slot])&&btn('Take off',{cls:'small white',k:'off',fn:()=>{ delete band[slot]; draw(); }})),
        h('div.tray',{'data-scroll':'tray'},actives().map(m=>{ const why = whyNot(m), at = Object.keys(band).find(k=>band[k]===m.id); return h('div.pwrap',null,h('button.tp',{class:(at===slot?'on ':at?'placed ':'')+(why?'off':''),'data-k':'p'+m.id,'aria-pressed':at===slot?'true':'false',onclick:()=>{ if(why){ sfx('error'); return U.toast(why,'bad'); } if(!owned(slot)) return; if(at===slot) delete band[slot]; else { const was = band[slot]; if(at){ if(was) band[at] = was; else delete band[at]; } band[slot] = m.id; if(!was) slot = G.slots.find(i=>owned(i)&&!band[i]&&actives().some(x=>!whyNot(x)&&!Object.values(band).includes(x.id)))||slot; } draw(); }},
          bust(m,54),h('span.tpc',null,h('span.tpr',null,h('b',null,m.name.split(' ')[0]),why?h('small.job.no',null,m.energy<1?'No energy':JOB[m.st.kind]):at===slot?h('small.job.here',null,'On this'):at?h('small.job',null,item(at,20),'On '+inst(at).name.toLowerCase()):h('small.job.free',null,'Free')),h('span.tpr',null,h('span.pst',null,need.map(s=>h('span',null,stat(s,24),LU.fmt(m.stats[s]||0)))),pips(m)),homeTag(m,g.genre))),m.energy<1&&drinkBtn(m)); })))]);
      const n = Object.values(band).filter(Boolean).length, last = usual(), nl = Object.keys(last).length; if(nl&&Object.keys(last).some(i=>band[i]!==last[i])) f.append(btn('Same as last time',{cls:'white',k:'last',fn:()=>{ band = {...last}; slot = G.slots.find(i=>owned(i)&&!band[i])||G.slots[0]; draw(); }})); f.append(btn(n?'Record!':'Pick a player',{cls:'big white',k:'go',icon:n?item('record',34):null,why:n?'':'Somebody has to play something.',fn:()=>{ if(act(ask(E.setBand,{...band}),'phase')){ learn('line'); closePanel(true); } }})); } }); }
function openMixer(){ if(!E.state.song) return; let sel = null;
  openPanel({id:'mixer',section:'store',title:'Who mixes it?',icon:item('console',44),wait:true,sig:peopleSig,
    render(b,f){ if(sel&&whyNot(mus(sel))) sel = null; put(b,[U.coach(5)||strip('mixer','Mixing is where it stops sounding like a stairwell. Who has the best ear?'),uses('Mixing',['pol'])]); people(b,['pol'],sel,x=>sel = x,E.state.song.genre);
      f.append(btn('Start mixing',{cls:'big white',k:'go',why:sel?'':pickOne(),fn:()=>{ if(act(ask(E.setMixer,sel),'phase')){ learn('mixer'); closePanel(true); } }})); } }); }
let earned = {}, titleDraft = '';
const newTitle = () => { const g = E.state.song; return D().songTitle(g.genre,g.theme,LU.rng(Math.random()*4294967296)); };
function openResults(){ const g = E.state.song; if(!g) return; if(!titleDraft) titleDraft = newTitle();
  if(g.by&&Object.keys(g.by).length) earned = {...g.by};
  const crew = [...new Set([g.writer,...Object.values(g.band||{}),g.mixer].map(id))].map(mus).filter(Boolean).sort((a,b)=>(earned[b.id]||0)-(earned[a.id]||0)), top = crew.slice(0,3), max = Math.max(1,...LU.STATS.map(s=>g.points[s.id]||0)), any = top.some(m=>earned[m.id]);
  openPanel({id:'name',section:'chart',title:'It\'s a wrap!',icon:item('record',44),cls:'wide',wait:true,scrim:false,
    render(b,f){ put(b,[U.coach(6),h('div.wrapup',null,h('div.podium',null,[1,0,2].map(i=>top[i]&&h('div.step.p'+i,null,full(top[i],i?84:104,i?104:128,i?'idle':'cheer'),h('b',null,top[i].name.split(' ')[0]),h('span.block',null,any?LU.fmt(earned[top[i].id]||0)+' pts':String(i+1))))),
        h('div.tally',null,h('div.verdict',null,face(g.tier,46),h('p',null,h('b',null,FACES[g.tier]||''),h('small',null,genre(g.genre).name+' + '+theme(g.theme).name))),
          LU.STATS.map((s,i)=>h('div.trow',{style:`--c:${s.color};--d:${i*90}ms;--w:${(g.points[s.id]||0)/max}`},stat(s.id,28),h('span.meter',null,h('i')),h('b',null,LU.fmt(g.points[s.id]||0)))))),
        !U.lesson()&&strip('name','Give it a name. Or let the dice do it, like the professionals.')]);
      const inp = h('input.field',{type:'text',maxlength:'40','data-k':'name','aria-label':'Song title',autocomplete:'off',spellcheck:'false',enterkeyhint:'done',oninput:()=>titleDraft = inp.value,onkeydown:e=>{ if(e.key==='Enter') go(); }}); inp.value = titleDraft;
      const go = () => { const t = inp.value.trim().replace(/\s+/g,' '); if(!t){ sfx('error'); U.toast('Your song needs a name. "Untitled" is taken.','bad'); inp.focus(); return; } release(t); };
      put(f,[h('div.namer',null,inp,h('button.round.dice',{'aria-label':'Random title','data-k':'dice',onclick:()=>{ titleDraft = newTitle(); inp.value = titleDraft; }},ic('dice',30))),btn('Release',{cls:'big white',k:'go',fn:go})]); } }); }
function release(title){ const cityWas = (ask(E.cityInfo)||{}).name, r = ask(E.release,title); if(!act(r)) return; learn('name'); if(U.lesson()){ E.state.seenTips.lesson = 'done'; E.state.seenTips.tour = 'due'; } titleDraft = ''; earned = {}; openRelease(r.result,cityWas); }
function openRelease(r,cityWas){
  const lists = E.state.charts||[], ch = lists.find(c=>c.city===(r.city&&r.city.name||r.city)&&c.entries.some(e=>e.mine&&e.title===r.title))||lists.find(c=>c.entries.some(e=>e.mine&&e.title===r.title))||lists[0]||{entries:[]};
  const rows = (r.chart&&r.chart.length?r.chart:ch.entries).slice(0,10), at = r.rank?rows.findIndex(e=>e.mine&&e.title===r.title):-1; let timers = [], done = false;
  const place = (el,i) => el.style.transform = `translateY(calc(var(--h)*${i}))`;
  openPanel({id:'release',section:'chart',title:cityName(r.city)||cityWas||'Charts',icon:ic('pin',34),cls:'wide release',closable:false,wait:true,onClose:()=>timers.forEach(clearTimeout),
    render(b,f){ const list = h('div.chart',{style:`--rows:${Math.max(rows.length,1)}`}), nums = rows.map((_,i)=>{ const n = h('span.num',null,String(i+1)); place(n,i); return n; }); put(list,nums);
      const els = rows.map(e=>h('div.crow',{class:e.mine?'mine':''},h('b',null,e.title),h('small',null,e.label&&U.labelDot(e.label),e.band),h('em',null,LU.fmt(e.score)))); put(list,els);
      const star = els[at], others = els.filter((_,i)=>i!==at); let pos = rows.length-1; const lay = () => { let j = 0; for(let i=0;i<rows.length;i++) if(star&&i===pos) place(star,i); else if(others[j]) place(others[j++],i); };
      if(star) star.classList.add('now'); lay();
      const side = h('div.after'), badge = h('div.rank',{class:r.rank===1?'one':r.rank?'':'miss'},r.rank===1&&ic('crown',38),h('b',null,r.rank?'No. '+r.rank:'Not in the top 10'),h('span',null,r.title),h('small',null,'Score '+LU.fmt(r.score)+(!r.rank&&rows.length?'. You needed '+LU.fmt(rows[rows.length-1].score)+'.':'')));
      const tags = h('div.rtags',null,h('span.tag',null,face(r.tier,24),FACES[r.tier]),r.hot&&h('span.tag.hot',null,ic('hot',18),'Hot genre'),r.cold&&h('span.tag.cold',null,ic('cold',18),'Cold genre'),r.repeat&&h('span.tag',null,ic('again',18),'Too soon again'));
      const revs = (r.reviews||[]).map((v,i)=>h('div.review',{style:`--c:${['#8fe3ff','#ffd76b'][i%2]}`},h('p',null,v.text),h('small',null,v.who)));
      const payRows = (r.pay&&r.pay.length?r.pay:[{name:'Song sales',coins:r.coins}]).map(p=>h('div.prow',{class:p.id&&p.id!=='sales'?'bonus wait':'wait'},h('span',null,p.name),h('b',null,'+'+LU.fmt(p.coins))));
      const sum = h('b',null,'0'), pay = h('div.pay',null,h('div.ptotal',null,item('coin',46),sum,h('span.sr',null,'coins')),payRows); let paid = 0;
      const addPay = i => { const from = paid; paid += (r.pay&&r.pay[i]||{coins:r.coins}).coins; reveal(payRows[i]); const to = paid, t0 = performance.now(); (function up(){ const k = Math.min(1,(performance.now()-t0)/420); if(paid!==to||done) return; text(sum,LU.fmt(from+(to-from)*k)); if(k<1) requestAnimationFrame(up); })(); };
      const loot = h('div.loot',null,[['fan',r.fans,'fans'],['insp',r.insp,'inspiration'],['drink',r.drinks,r.drinks===1?'drink':'drinks']].filter(x=>x[1]).map(x=>h('span',null,item(x[0],34),h('b',null,'+'+LU.fmt(x[1])),h('small',null,x[2]))));
      const city = r.newCity&&h('div.newcity',null,ic('city',44),h('p',null,h('b',null,'Next stop: '+cityName(r.newCity)),h('small',null,'You topped the chart. A new city wants you!')));
      const g2 = r.gig&&h('div.gigres',{class:r.gig.won?'won':''},h('b',null,r.gig.won?'Round '+r.gig.round+' is yours!':'Round '+r.gig.round+' got away'),h('span',null,r.gig.again?'You already won a round with that genre. Pick another.':'"'+r.gig.title+'" by '+r.gig.band+' scored '+LU.fmt(r.gig.target)+'.'));
      const told = (r.missions||[]).length&&h('div.told',null,(r.missions||[]).map(x=>{ const now = ask(E.storyInfo), m = !now.fin&&now.missions.find(y=>y.id===x.id); return h('span',{class:x.done?'done':''},x.done?ic('check',18):item('challenge',22),x.done?'Goal reached: '+((U._doneText||{})[x.id]||''):m?m.text+(m.goal>1&&!['points','score'].includes(m.kind)?` (${LU.fmt(m.have)} / ${LU.fmt(m.goal)})`:''):''); }));
      const seq = [badge,g2,tags,told,pay,loot,...revs,city].filter(Boolean); seq.forEach(e=>{ e.classList.add('wait'); side.append(e); }); b.classList.add('split'); b.append(h('div.relcols',null,list,side));
      const cta = btn('Skip',{cls:'big white',k:'go',fn:()=>done?closePanel():finish()}); f.append(cta);
      const reveal = e => { if(!e.classList.contains('wait')) return; e.classList.remove('wait'); e.scrollIntoView({block:'nearest'}); if(!calm()) e.classList.add('pop'); };
      const end = () => { done = true; text(cta.querySelector('span'),'Continue'); };
      const finish = () => { timers.forEach(clearTimeout); if(star){ pos = at; lay(); star.classList.add('land'); } seq.forEach(reveal); payRows.forEach(reveal); end(); text(sum,LU.fmt(r.coins)); };
      if(calm()) return finish(); let t = 550; const later = (ms,fn) => { t += ms; timers.push(setTimeout(fn,t)); };
      if(star) for(let i=rows.length-2;i>=at;i--) later(i===0?520:190+Math.max(0,3-i)*70,()=>{ pos = i; lay(); sfx('point'); });
      later(star?260:300,()=>{ if(star) star.classList.add('land'); reveal(badge); sfx(r.rank===1?'number1':r.rank?'gold':'close'); if(r.rank&&r.rank<=3) confetti(b); });
      if(g2) later(420,()=>{ reveal(g2); sfx(r.gig.won?'number1':'close'); }); later(420,()=>reveal(tags)); if(told) later(300,()=>{ reveal(told); sfx('point'); }); later(380,()=>reveal(pay)); payRows.forEach((_,i)=>later(i?520:120,()=>{ addPay(i); sfx(i?'gold':'coin'); if(i) coinBurst(pay); }));
      later(620,()=>{ reveal(loot); sfx('coin'); }); revs.forEach(v=>later(480,()=>{ reveal(v); sfx('point'); })); if(city) later(650,()=>{ reveal(city); sfx('levelup'); }); later(200,()=>{ end(); text(sum,LU.fmt(r.coins)); }); } }); }
const cityName = c => c&&typeof c==='object'?c.name:typeof c==='number'?(D().cityName(c).name||D().cityName(c)):c;
function coinBurst(box){ if(calm()) return; const w = h('div.coinburst',{'aria-hidden':'true'}); for(let i=0;i<14;i++){ const a = Math.random()*6.283, d = 50+Math.random()*90; w.append(h('i',{style:`--x:${Math.cos(a)*d}px;--y:${Math.sin(a)*d-40}px;animation-delay:${Math.random()*.12}s`})); } box.append(w); setTimeout(()=>w.remove(),1100); }
function confetti(box){ if(calm()) return; const w = h('div.confetti',{'aria-hidden':'true'}); for(let i=0;i<34;i++) w.append(h('i',{style:`left:${Math.random()*100}%;background:${LU.pick(LU.STATS).color};animation-delay:${Math.random()*.5}s;animation-duration:${1.300+Math.random()}s;--r:${Math.random()*720-360}deg;--x:${Math.random()*120-60}px`})); box.append(w); setTimeout(()=>w.remove(),3200); }
function openSong(){ const g = E.state.song; if(!g) return U.openGenrePicker(); const w = waiting(); 
  openPanel({id:'song',section:'record',title:'This song',icon:item('record',44),sig:()=>E.state.song?E.state.song.phase:'none',
    render(b,f){ const g = E.state.song; if(!g){ b.append(empty('This song is finished.')); return; } const t = g.phase==='write'?known(g.genre,g.theme):g.tier; const m = [['Writer',g.writer],['Mixer',g.mixer]].filter(x=>mus(x[1]));
      put(b,[h('div.sum.card',null,face(t,52),h('p',null,h('b',null,genre(g.genre).name+' + '+theme(g.theme).name),h('small',null,t==null?'We will know how it fits soon':FACES[t]))),
        h('div.tray',null,m.map(([r,x])=>h('div.tp',null,bust(mus(x),56),h('b',null,mus(x).name.split(' ')[0]),h('small',null,r))),Object.entries(g.band||{}).filter(e=>mus(e[1])).map(([i,x])=>h('div.tp',null,bust(mus(x),56),h('b',null,mus(x).name.split(' ')[0]),h('small',null,inst(i).name)))),
        h('p.note',null,({write:'Being written',record:'Being recorded',mix:'Being mixed'})[g.phase]?({write:'Being written',record:'Being recorded',mix:'Being mixed'})[g.phase]+' right now.':'Waiting for you.')]);
      put(f,[btn('Scrap it',{cls:'red',fn:()=>sure('Scrap this song?','It goes in the bin with the lint. The energy you used is gone too.','Scrap it',()=>{ if(act(ask(E.scrapSong))) closePanel(); })}),btn('Keep going',{cls:'big white',fn:()=>closePanel()})]); } }); }

// ---------- solo ----------
function startSolo(m,i){ if(!act(ask(E.soloStart,m.id))) return; learn('solo'); soloPick = null; hideGuide();
  const box = wipe($('solo')), N = 18, leds = []; const st = solo = {m,i,v:.12,left:7,green:0,on:false,over:false,taps:0,kick:0,wait:4,last:performance.now(),lastTap:0};
  const cv = h('canvas.star',{'aria-hidden':'true'}), led = h('div.led',{role:'img','aria-label':'Power meter. Stay in the green.'}); for(let k=0;k<N;k++){ const f = (k+.5)/N, e = h('i',{class:f<.45?'b':f<.8?'g':'r'}); leds.push(e); led.prepend(e); }
  const time = h('i'), msg = h('p.smsg',{role:'status'},'Tap to start. Green is good. Red is your uncle at a wedding.'), tap = h('button.tap',{'data-quiet':true,'aria-label':'Tap'},h('span',null,'TAP')), sc = h('b',null,'0%');
  put(box,[h('div.beam.b1'),h('div.beam.b2'),h('div.stop1',null,h('b.sname',null,m.name),h('span.time',{'aria-label':'Time left'},time)),h('div.stage',null,led,cv,h('div.score',null,h('small',null,'In the green'),sc)),msg,tap,h('p.keys',null,'Mouse, finger or Space')]); box.hidden = false; box.className = ''; tap.focus({preventScroll:true});
  const d = dpr(); let W = 0, Hh = 0, mid = 0, room = 1; const size = () => { const r = at(cv), a = at(led), c = at(sc.parentNode); W = r.width; Hh = r.height; cv.width = W*d; cv.height = Hh*d;
    const l = a.left+a.width-r.left+4, up = getComputedStyle(sc.parentNode).alignSelf==='start', e = up?W:c.left-r.left-4; mid = up?(l+e)/2:W/2; room = Math.max(40,up?e-l:2*Math.min(mid-l,e-mid)); }; /* the player and the instrument fit between the meter and the score */ size(); addEventListener('resize',size); const g = cv.getContext('2d');
  const zone = () => st.v>=.8?'r':st.v>=.45?'g':'b';
  const hit = () => { if(st.over) return; st.on = true; st.taps++; st.v = Math.min(1,st.v+.095); st.kick = 1; st.lastTap = performance.now(); const z = zone(); try{ A().solo(i,st.v); }catch(e){} sfx(z==='r'?'soloRed':'soloHit'); paint(); if(!calm()) tap.animate([{transform:'scale(.93)'},{transform:'scale(1)'}],{duration:110}); };
  let was = -1, wz = ''; const paint = () => { const n = Math.round(st.v*N), z = zone(); if(n!==was){ leds.forEach((e,k)=>{ if((k<n)!==(k<was)||was<0) cls(e,'on',k<n); }); was = n; } if(z!==wz&&st.on){ wz = z; box.className = 'z'+z; text(msg,z==='r'?'Too hot! Time burns faster':z==='g'?'That\'s it! Hold it there':'Faster!'); } };
  const down = e => { e.preventDefault(); hit(); }, key = e => { if(e.code==='Space'||e.key===' '||e.key==='Enter'){ e.preventDefault(); e.stopPropagation(); if(!e.repeat) hit(); } else if(e.key==='Tab') e.preventDefault(); }, up = e => { if(e.code==='Space'||e.key==='Enter') e.preventDefault(); }, click = e => { if(performance.now()-st.lastTap>400) hit(); };
  box.addEventListener('pointerdown',down); addEventListener('keydown',key,true); addEventListener('keyup',up,true); tap.addEventListener('click',click);
  const finish = () => { st.over = true; st.v = Math.min(st.v,.99); const p = LU.clamp(st.green/5.600,0,1); box.className = 'over'; text(sc,Math.round(p*100)+'%'); text(msg,p>.85?'Legendary!':p>.6?'The crowd goes wild!':p>.3?'Nice one!':'A bit wobbly, but it counts'); sfx('soloEnd'); if(p>.6) confetti(box);
    setTimeout(()=>{ box.removeEventListener('pointerdown',down); removeEventListener('keydown',key,true); removeEventListener('keyup',up,true); removeEventListener('resize',size); box.hidden = true; wipe(box); solo = null; const r = ask(E.soloEnd,{hit:p}); if(r&&r.ok===false) act(r); slow(); },calm()?1100:1500); };
  const step = now => { if(solo!==st) return; requestAnimationFrame(step); const dt = Math.min(.1,(now-st.last)/1000); st.last = now; const t = now/1000;
    if(!st.over){ if(!st.on&&(st.wait-=dt)<0) st.on = true; if(st.on){ const z = zone(); st.v = Math.max(0,st.v-dt*(.40+.10*Math.sin(st.left*2.300))); st.left -= dt*(z==='r'?2.2:1); if(z==='g') st.green += dt; text(sc,Math.round(LU.clamp(st.green/5.600,0,1)*100)+'%'); time.style.transform = `scaleX(${Math.max(0,st.left/7)})`; paint(); if(st.left<=0) finish(); } }
    st.kick *= Math.pow(.004,dt); if(!W) size(); g.setTransform(d,0,0,d,0,0); g.clearRect(0,0,W,Hh); const s = Math.min(Hh/122,room/(/drums|keys|decks/.test(i)?116:96)); try{ C().draw(g,m.look,{x:mid,y:Hh-6*s,scale:s*(1+st.kick*.045),pose:'solo',t,dir:1,instrument:i,energy01:.4+st.v*.6,glow:zone()==='g'?'#3fdc8b':null}); }catch(e){} };
  requestAnimationFrame(step); }

// ---------- band ----------
const limit = (m,s) => (m.cap||{})[s]||Infinity, full100 = (m,s) => (m.stats[s]||0)>=limit(m,s);
const atLimit = m => LU.STATS.filter(s=>full100(m,s.id)).length;
// Each bar shows the stat, and a lighter stretch for how much further it can go
function statRows(m,max){ max = Math.max(max,...LU.STATS.map(s=>Number.isFinite(limit(m,s.id))?limit(m,s.id):0)); return h('div.stats',null,LU.STATS.map(s=>{ const L = limit(m,s.id), top = full100(m,s.id); return h('div.trow',{class:top?'maxed':'',title:Number.isFinite(L)?`${s.name} ${LU.fmt(m.stats[s.id])}, limit ${LU.fmt(L)}`:'',style:`--c:${s.color};--w:${LU.clamp((m.stats[s.id]||0)/max,.03,1)};--l:${LU.clamp((Number.isFinite(L)?L:0)/max,0,1)}`},stat(s.id,26),h('span.meter',null,h('em'),h('i')),h('b',null,LU.fmt(m.stats[s.id]||0)),Number.isFinite(L)&&h('small',null,top?'Limit':'/ '+LU.fmt(L))); })); }
const goodAt = m => { const l = LU.STATS.slice().sort((a,b)=>m.stats[b.id]-m.stats[a.id]).slice(0,2); return l.map((s,i)=>[i?' and ':'',h('b',null,s.name)]); };
const topStat = list => Math.max(1,...list.flatMap(m=>LU.STATS.map(s=>m.stats[s.id]||0)));
const place = m => m.st.kind==='rest'?'Resting on the '+((furn(m.st.spot)||{}).name||'sofa').toLowerCase():m.st.kind==='jam'?'Jamming on '+inst(m.st.spot).name.toLowerCase():m.st.kind==='idle'?(m.active?'Hanging out':'On the bench'):JOB[m.st.kind];
function openBand(){ openPanel({id:'band',section:'band',title:E.state.band||'Band',icon:item('band',44),cls:'wide',sig:()=>E.state.musicians.map(m=>[m.id,Math.floor(m.energy),m.st.kind,m.active]).join()+!!E.state.audition+!!(E.state.audition&&E.state.audition.people)+JSON.stringify(E.roomInfo()&&[E.roomInfo().ok,E.roomInfo().open]),
  render(b,f){ const l = E.state.musicians, on = l.filter(m=>m.active), off = l.filter(m=>!m.active).sort((a,c)=>family(a.family).name.localeCompare(family(c.family).name)), more = E.roomInfo(), card = m => { const best = LU.STATS.slice().sort((a,c)=>m.stats[c.id]-m.stats[a.id]).slice(0,2); return h('button.mcard',{'data-k':'m'+m.id,style:`--fam:${family(m.family).color}`,onclick:()=>U.openMusician(m.id)},bust(m,78),h('b',null,m.name),h('small.mkind',null,family(m.family).name),h('span.pst',null,best.map(s=>h('span',null,stat(s.id,22),LU.fmt(m.stats[s.id])))),atLimit(m)>1&&h('span.lim',null,atLimit(m)+' limits reached'),pips(m),h('small',null,JOB[m.st.kind]==='Free'&&!m.active?'Bench':JOB[m.st.kind])); };
    put(b,[h('h3',null,'In the room ',h('span.count',null,on.length+' of 6')),h('div.mgrid',null,on.map(card)),h('h3',null,'On the bench ',h('span.count',null,l.length+' of '+E.maxBand+' in the band'),more&&!more.open&&h('small.more',null,'Room for '+more.add+' more: '+more.why.replace('Opens','opens'))),off.length?h('div.mgrid',null,off.map(card)):empty('Nobody on the stairs. Hold auditions to find new people.')]);
    if(more&&more.open) f.append(btn('Room for '+more.add+' more',{cls:'green',k:'room',after:money('coin',more.cost),why:more.why,fn:()=>{ if(act(ask(E.buyRoom),'buy')){ U.toast('The band can be '+E.maxBand+' people now.','good'); draw(); } }}));
    const a = E.state.audition; f.append(btn(a&&a.people?'Meet the new people':a?'Auditions running':'Hold auditions',{cls:'big white'+(a&&a.people?' pulse':''),k:'aud',icon:ic('plus',22),fn:openAudition})); } }); }
function restSpot(m){ let r = null; for(const x of (D().furniture||[]).filter(x=>E.state.items[x.id]).sort((a,b)=>b.rest-a.rest)){ r = ask(E.rest,m.id,x.id); if(r&&r.ok) return r; } return r; }
U.openMusician = mid => { const m0 = mus(mid); if(!m0) return; openPanel({id:'mus',section:'band',title:m0.name,cls:'mus',back:openBand,sig:()=>{ const m = mus(mid); return m?[Math.floor(m.energy*2),m.st.kind,m.active,E.state.drinks,LU.STATS.map(s=>m.stats[s.id])].join():'gone'; },
  render(b,f){ const m = mus(mid); if(!m){ b.append(empty('They left the band.')); return; } const q = quirk(m.quirk), busy = ['write','play','mix','train'].includes(m.st.kind), at = place(m);
    put(b,[h('div.mustop',null,h('div.poster',{style:`--fam:${family(m.family).color}`},wall(m),full(m,150,190,m.energy<1?'tired':'idle'),kind(m)),h('div.musr',null,h('div.eline',null,ic('bolt',22),pips(m),h('small',null,at)),h('p.goodat',null,'Best at ',goodAt(m)),statRows(m,topStat(E.state.musicians)),h('p.quirk.own',null,h('b',null,family(m.family).name),' ',homeText(m)),q&&h('p.quirk',null,h('b',null,q.name),' ',q.desc)))]);
    const rest = m.st.kind==='rest'||m.st.kind==='jam';
    f.classList.add('acts'); put(f,[btn('Drink',{cls:'mint',icon:item('drink',28),after:h('small',null,'x'+LU.fmt(E.state.drinks)),why:E.state.drinks<1?'The fridge is empty. Win drinks with hits and challenges.':m.energy>=6.900?m.name+' is already full of energy.':'',fn:()=>{ if(act(ask(E.drink,mid),'drink')) draw(); }}),
      rest?btn('Stop',{cls:'white',fn:()=>{ if(act(ask(E.idle,mid))) draw(); }}):btn('Rest',{cls:'white',icon:item('sofa',28),why:busy?m.name+' is busy.':!m.active?m.name+' is on the bench. Bring them in first.':'',fn:()=>{ if(act(restSpot(m),'tap')) draw(); }}),
      btn('Train',{cls:'green',icon:item('train',28),fn:()=>openTrain(mid)}), m.active?btn('Bench',{cls:'white',why:busy?m.name+' is busy.':'',fn:()=>{ if(act(ask(E.setActive,mid,false))) draw(); }}):btn('Bring in',{cls:'white',fn:()=>{ if(act(ask(E.setActive,mid,true))) draw(); }}),
      btn('Fire',{cls:'red',why:busy?m.name+' is busy.':'',fn:()=>sure(`Fire ${m.name}?`,'They leave the band and take their mug with them. This is for good.','Fire',()=>{ if(act(ask(E.letGo,mid))) openBand(); },'Stay')})]); } }); };
let trainee = null;
function openTrain(mid){ trainee = mid||trainee; if(!mus(trainee)) trainee = id(actives().sort((a,b)=>b.energy-a.energy)[0]); 
  openPanel({id:'train',section:'train',title:'Train',icon:item('train',44),cls:'wide tall',sig:()=>[trainee,peopleSig(),E.state.musicians.length,(ask(E.courseInfo,trainee)||[]).map?.(c=>c.ok).join()].join(),
    render(b,f){ const m = mus(trainee); if(!m) return; b.classList.add('split'); const tr = m.st.kind==='train', list = ask(E.courseInfo,m.id)||[], shut = Math.min(...list.filter(c=>c.open===false).map(c=>c.level));
      put(b,[h('div.tabs',{'data-scroll':'tabs'},E.state.musicians.map(x=>h('button',{class:x.id===m.id?'on':'','data-k':'w'+x.id,'aria-pressed':x.id===m.id?'true':'false','aria-label':x.name,onclick:()=>{ trainee = x.id; draw(); }},bust(x,50),x.st.kind==='train'&&h('i.tick',null,ic('clock',18))))),
        h('div.trhead',null,h('b',null,m.name),h('span.pst',null,LU.STATS.map(s=>h('span',{class:full100(m,s.id)?'capped':''},stat(s.id,22),LU.fmt(m.stats[s.id]),h('small',null,full100(m,s.id)?'Limit':'/ '+LU.fmt(limit(m,s.id)))))),pips(m)),
        purse(),tr&&h('div.wait',null,ic('clock',26),h('span.meter',null,panel.bar = h('i')),panel.tl = h('b',null,secs(m.st.left))),
        h('div.courses',{'data-scroll':'courses'},list.filter(c=>c.open!==false||c.level===shut).map(c=>{ const k = typeof c.course==='object'?c.course:find(D().courses,c.course); return h('div.course',{class:c.ok?'':'off'},h('div',null,h('b',null,k.name),h('p',null,k.desc),h('span.pst',null,Object.entries(c.gain||{}).map(([s,n])=>h('span.gain',null,stat(s,24),'+'+LU.fmt(n))),h('span',null,ic('clock',18),k.time>0?k.time+' s':'Instant'),h('span',null,ic('bolt',18),String(k.energy)))),
          h('div.buy',null,btn('',{cls:'white',k:'c'+k.id,aria:`${k.name}, ${LU.fmt(c.cost)} coins`,icon:c.cost?money('coin',c.cost):h('b',null,'Free'),why:c.ok?'':c.why||'Not right now',fn:()=>{ if(act(ask(E.train,m.id,k.id),'buy')) draw(); }}),!c.ok&&!tr&&h('small.why',null,c.why))); }))]); },
    tick(){ const m = mus(trainee); if(m&&m.st.kind==='train'&&panel.bar){ panel.bar.style.transform = `scaleX(${1-m.st.left/m.st.total})`; text(panel.tl,secs(m.st.left)); } } }); }
function openAudition(){ openPanel({id:'aud',section:'band',title:'Auditions',icon:item('band',44),cls:'wide',back:openBand,sig:()=>{ const a = E.state.audition; return [a?a.people?a.people.map(p=>p.id||p.name).join():'run':'none',(ask(E.adInfo)||[]).map?.(x=>x.ok).join(),a&&a.people?a.people.map(p=>E.state.coins>=p.price).join():''].join('|'); },
  render(b,f){ const a = E.state.audition; if(a&&a.people){ const mx = topStat([...E.state.musicians,...a.people]);
      put(b,[h('div.cands',null,a.people.map((p,i)=>{ const q = quirk(p.quirk), no = E.state.musicians.length>=E.maxBand?E.fullWhy:E.state.coins<p.price?`You need ${LU.fmt(p.price)} coins.`:''; return h('div.cand',{style:`--fam:${family(p.family).color}`},h('div.cpic',null,wall(p),full(p,104,132,'idle'),kind(p)),h('div.cinfo',null,h('b.cname',null,p.name),h('span.lim.up',null,'Limits add up to '+LU.fmt(E.limitOf(p))),statRows(p,mx),h('p.quirk.own',null,h('b',null,family(p.family).name),' ',homeText(p)),q&&h('p.quirk',null,h('b',null,q.name),' ',q.desc)),btn('Hire',{cls:'green',k:'h'+i,after:money('coin',p.price),why:no,fn:()=>{ const n = p.name; if(act(ask(E.hire,i),'hire')){ U.toast(n+' joined the band!','good'); E.state.audition&&E.state.audition.people?draw():openBand(); } }})); }))]);
      f.append(purse(),btn('Pass on them',{cls:'white',fn:()=>{ if(act(ask(E.passAudition))) draw(); }})); return; }
    if(a){ put(b,[h('div.waiting',null,item('band',90),h('b',null,'Three hopefuls are on their way up the stairs'),h('span.meter',null,panel.bar = h('i')),h('p.note',null,'You can close this and get on with things. They\'ll knock.'))]); return; }
    put(b,[purse(),h('p.note',null,'Pay for an ad and three people turn up, one of them on purpose. Better ads bring people with higher limits, and so does a higher fan level. Every person you hire makes the next one 16.5% more expensive.'),h('div.courses',null,ask(E.adInfo).map(x=>{ const k = typeof x.ad==='object'?x.ad:find(D().ads,x.ad); return h('div.course',{class:x.ok?'':'off'},h('div',null,h('b',null,k.name,' ',h('span.stars',{role:'img','aria-label':'Quality '+k.quality+' of 3'},[1,2,3].map(n=>h('i',{class:n<=k.quality?'on':''})))),h('p',null,k.desc),h('span.pst',null,h('span',null,ic('clock',18),k.time+' s'),h('span',null,'Limits add up to about '+LU.fmt(x.limit)),h('span',null,'Hiring costs about '+LU.fmt(x.price)))),h('div.buy',null,btn('',{cls:'white',k:'a'+k.id,aria:k.name+', '+LU.fmt(x.cost)+' coins',icon:!x.open?ic('lock',22):x.cost?money('coin',x.cost):h('b',null,'Free'),why:x.ok?'':x.why||'Not right now',fn:()=>{ if(act(ask(E.audition,k.id),'buy')) draw(); }}),!x.ok&&h('small.why',null,x.why))); }))]); },
  tick(){ const a = E.state.audition; if(a&&!a.people&&panel.bar) panel.bar.style.transform = `scaleX(${1-a.left/a.total})`; } }); }

// ---------- challenges, store, charts ----------
function rewards(r){ return h('span.pst',null,[['coin',r.coins],['insp',r.insp],['drink',r.drinks]].filter(x=>x[1]).map(x=>h('span.gain',null,item(x[0],26),'+'+LU.fmt(x[1])))); }
const challengeSig = () => JSON.stringify((E.state.challenges||[]).map(c=>[c.id,Math.floor(c.have),c.done]));
function challenges(b){ put(b,[(E.state.challenges||[]).map(c=>{ const fr = LU.clamp(c.have/c.goal,0,1); return h('div.course.chal',{class:c.done?'done':''},h('div',null,h('b',null,D().challengeText(c)),h('div.wait',null,h('span.meter',null,h('i',{style:`transform:scaleX(${c.done?1:fr})`})),h('b',null,c.done?'Done!':c.kind==='top'?'':LU.fmt(Math.min(c.have,c.goal))+' / '+LU.fmt(c.goal))),rewards(c.reward||{})),
      c.done&&h('div.buy',null,btn('Claim',{cls:'white pulse',k:'cl'+c.id,fn:()=>{ if(act(ask(E.claim,c.id),'coin')){ learn('claim'); draw(); } }}))); }),
      h('p.note',null,'Finish one, grab the prize, and a new one appears. Dot has a drawer full of them.')]); }
const openChallenges = () => U.openGoals('chal');
// The store has five shelves. Styles sells new genres and topics; which ones is dealt at the start of each game.
let shelf = 'play';
const SHELVES = [['play','Instruments','guitar'],['gear','Gear','console'],['styles','Styles','record'],['furniture','Comfort','sofa'],['solo','Solo power','insp']];
const PLAY = ['guitar','bass','drums','keys','horn'], shelfOf = x => x.kind==='genre'||x.kind==='theme' ? 'styles' : x.kind==='instrument' ? (PLAY.includes(x.id)?'play':'gear') : x.kind;
const sample = t => { let n = 0; for(const c of t+E.state.band) n = (n*31+c.charCodeAt(0))>>>0; const r = LU.rng(n); let first = true; return D().songTitle('',t,()=>{ if(first){ first = false; return .01; } return r(); }); };
function openStore(at){ let fresh = ''; if(typeof at==='string') shelf = at; learn('shop'); openPanel({id:'store',section:'store',title:'Store',icon:item('store',44),cls:'wide tall',sig:()=>shelf+(ask(E.shop)||[]).map(x=>[x.id,x.level,x.ok].join()).join(';'),
  render(b){ const l = ask(E.shop)||[], isStyle = x => x.kind==='genre'||x.kind==='theme';
    const pic = x => x.kind==='genre' ? h('span.wpic.sgenre',{style:`--c:${family(genre(x.style).family).color}`},h('b',null,x.name),h('span',null,genre(x.style).slots.slice(0,4).map(i=>item(i,30)))) : x.kind==='theme' ? null : h('span.wpic',null,item(x.kind==='solo'?'insp':x.id,66),x.level>0&&h('em',null,'Lv '+x.level));
    const card = x => h('div.ware',{class:(x.ok?'':'off')+(x.id===fresh?' fresh':'')+(x.kind==='theme'?' stopic':'')},pic(x),x.kind!=='genre'&&h('b',null,x.name),x.kind==='theme'?h('p',null,'"'+sample(x.style)+'"'):x.effect&&h('p',null,x.effect),
      h('div.buy',null,btn('',{cls:'green',k:'b'+x.id,aria:(x.level?'Upgrade ':'Buy ')+x.name+', '+LU.fmt(x.cost)+' coins',icon:[h('span',null,x.level?'Upgrade':'Buy'),money('coin',x.cost)],why:x.ok?'':x.why||'Not right now',fn:()=>{ if(act(ask(E.buy,x.id),isStyle(x)?'challenge':'buy')){ if(isStyle(x)) U.toast(x.kind==='genre'?'Your band can play '+x.name+' now!':'You can write about '+x.name.toLowerCase()+' now!','good'); fresh = x.id; shopAt = 0; draw(); fresh = ''; } }}),!x.ok&&!isStyle(x)&&h('small.why',null,x.why)));
    b.classList.add('split'); const here = l.filter(x=>shelfOf(x)===shelf), box = h('div.scroll',{'data-scroll':'shelf'+shelf});
    b.append(h('div.tabs.shelves',{role:'group','aria-label':'Shelves'},SHELVES.map(([k,name,i])=>h('button',{class:shelf===k?'on':'','data-k':'sh'+k,'aria-pressed':shelf===k?'true':'false',onclick:()=>{ shelf = k; draw(); }},item(i,30),h('span',null,name)))),purse(),box);
    if(shelf==='styles'){ const u = E.state.unlocked, part = (kind,name,n,note) => { const s = here.filter(x=>x.kind===kind); return [h('h3',null,name,h('small.have',null,n+' of '+(n+s.length))),s.length?[h('p.note.left',null,note),h('div.wares',null,s.map(card))]:h('p.note.left',null,'You have them all. Even polka. Start a new band any time for a different mix.')]; };
      put(box,[part('genre','Genres',u.genres.length,'Each genre you buy makes the next one cost more.'),part('theme','Topics',u.themes.length,'Same with topics. The quote is the kind of song you could write.')]); }
    else put(box,[h('div.wares',null,here.map(card))]); } }); }
let chartTab = 'chart';
function openCharts(tab){ if(typeof tab==='string') chartTab = tab; openPanel({id:'charts',section:'chart',title:'Charts',icon:item('fan',44),cls:'wide',sig:()=>chartTab+(E.state.catalog||[]).length+(E.state.charts||[]).map(c=>c.city+c.entries.map(e=>e.title).join()).join()+(chartTab==='labels'?(ask(E.labelInfo)||[]).map(l=>l.level+'.'+l.next).join():''),
  render(b){ const s = E.state, ci = ask(E.cityInfo)||{}, lp = ask(E.levelProgress)||{}, T = (k,l) => h('button',{class:chartTab===k?'on':'','data-k':'tab'+k,'aria-pressed':chartTab===k?'true':'false',onclick:()=>{ chartTab = k; draw(); }},l); b.classList.add('split');
    b.append(h('div.tabs.words',null,T('chart','Top 10'),T('labels','Labels'),T('songs','Our songs'),T('fame','Fame')));
    const box = h('div.scroll',{'data-scroll':'charts'+chartTab}); b.append(box);
    if(chartTab==='chart') (s.charts||[]).slice(0,1).forEach(c=>put(box,[h('h3',null,cityName(c.city)||ci.name),h('div.list',null,c.entries.map((e,i)=>h('div.lrow',{class:e.mine?'mine':''},h('span.num',null,String(i+1)),h('span.lt',null,h('b',null,e.title),h('small',null,e.label&&U.labelDot(e.label),e.band+(e.label?', '+LU.story.label(e.label).name:''))),h('em',null,LU.fmt(e.score))))),h('p.note',null,'Reach number 1 to open the next city.')]));
    if(chartTab==='labels') U.labelRows(box);
    if(chartTab==='songs'){ const l = (s.catalog||[]).slice().sort((a,c)=>c.time-a.time); if(!l.length) box.append(empty('No songs yet. The shelf is dusted and ready.')); else box.append(h('div.list',null,l.map(e=>{ const roy = (s.royalties||[]).find(r=>r.title===e.title&&r.left>0); return h('div.lrow',null,h('span.num',{class:e.rank===1?'gold':''},e.rank?String(e.rank):'-'),h('span.lt',null,h('b',null,e.title),h('small',null,genre(e.genre).name+' + '+theme(e.theme).name+', '+(cityName(e.city)||''))),h('span.earn',null,money('coin',e.earned||0),roy&&h('small',null,'Still earning'))); }))); }
    if(chartTab==='fame'){ const box2 = (v,l) => h('div.fact',null,h('b',null,v),h('small',null,l)), st = s.stats||{}; put(box,[h('div.sum.card',null,item('fan',54),h('p',null,h('b',null,'Level '+(lp.level||s.level)+': '+(lp.title||'')),h('small',null,LU.fmt(s.fans)+' fans. '+LU.fmt(Math.max(0,(lp.next||0)-(lp.cur||0)))+' more for the next level.'))),h('div.facts',null,box2(LU.fmt(s.number1s||0),'Number 1 hits'),box2(LU.fmt(s.best||0),'Best score'),box2(LU.fmt(st.songs||0),'Songs'),box2(LU.fmt(st.solos||0),'Solos'),box2(LU.fmt((s.city&&s.city.index!=null?s.city.index:ci.index||0)+1),'Cities reached'),box2(LU.fmt(ci.pop||0),'People in '+(ci.name||'town')))]); } } }); }

// ---------- menu ----------
const HOW = [['record','Tap Record. Pick a genre, a topic and somebody with a pencil.'],['band','Choose who plays what. The little icons show which skills matter.'],['insp','Tap Solo while recording. Keep the meter green and pull a face.'],['coin','Songs earn coins and fans. Coins go to the Store. Fans go to the bus stop and talk about you.'],['sofa','Tired players score less. Drag them onto the sofa, or tap them and hand over a drink.'],['drums','Drag someone onto an instrument to jam. That earns inspiration for solos and +1, again and again, to the skills it uses. Point at or tap an instrument to see which.'],['train','Train people between songs. The early courses take no time at all.'],['fan','Get to number 1 to reach the next city. The other labels get stronger as time goes on.'],['band','Everybody has a limit for each skill. New people from auditions can go further, and they know it.'],['challenge','Goals shows the story and what to do next. Escape opens the menu.']];
function openHow(from){ openPanel({id:'how',section:'menu',title:'How to play',icon:dot(46),back:from===false?null:openMenu,render(b){ put(b,[h('div.how',null,HOW.map(([i,t])=>h('div',null,item(i,44),h('p',null,t)))),h('div.mrow',null,btn('What people are good at',{cls:'green',fn:()=>U.openLesson(1,true)}),btn('Show me every button',{cls:'white',fn:()=>{ closePanel(true); U.tour(); }}),btn('Show me a first song',{cls:'white',fn:()=>{ E.state.seenTips.lesson = 'on'; for(const k of ['watch','solo','after']) delete E.state.seenTips[k]; closePanel(true); U.toast('Dot will help you with the next song you start.','good'); }})),(D().tips||[]).length&&h('div.strip',null,dot(46),h('p',null,LU.pick(D().tips)))]); } }); }
const pack = () => { const s = E.serialize(), j = typeof s==='string'?s:JSON.stringify(s), b = new TextEncoder().encode(j); let o = ''; for(let i=0;i<b.length;i+=8192) o += String.fromCharCode(...b.subarray(i,i+8192)); return btoa(o); };
const unpack = c => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.replace(/\s+/g,'')),x=>x.charCodeAt(0))));
function loadCode(code){ let o; try{ o = unpack(code); if(!o||!Array.isArray(o.musicians)||!o.musicians.length) throw 0; }catch(e){ sfx('error'); U.toast('That code does not look right. Copy all of it, even the ugly bits, and try again.','bad'); return; }
  const go = () => { let r; const was = E.state?pack():null; if(live) save(); try{ r = E.load(o); }catch(e){ r = {ok:false}; } if(r&&r.ok===false){ if(was) E.load(unpack(was)); sfx('error'); return U.toast(r.why||'That code could not be loaded.','bad'); } LU.saves.start(); begin(); U.toast('Welcome back, '+E.state.band+'!','good'); };
  if(LU.saves.full()){ sfx('error'); return U.toast(`There is room for ${LU.saves.max} bands. Delete one first.`,'bad'); } go(); }
function begin(){ if(panel) closePanel(true); $('title').hidden = true; wipe($('title')); live = false; earned = {}; titleDraft = ''; pops = []; goals = []; goalOff(); hideGuide(); tipWait = performance.now()+500; pending = false; moved = true; onNew(); }
function codeBox(){ const t = h('textarea.field',{rows:'2',placeholder:'Paste a save code here','aria-label':'Save code',spellcheck:'false','data-k':'code'}); return [t,btn('Load code',{cls:'white',fn:()=>t.value.trim()?loadCode(t.value):(sfx('error'),U.toast('Paste a code first.','bad'))})]; }
let save = () => false; U.onSave = fn => { save = fn; };
function openMenu(){ openPanel({id:'menu',section:'menu',title:'Menu',icon:item('settings',44),cls:'wide menu',render(b){ const s = E.state.settings = E.state.settings||{music:.6,sfx:.8}, vol = (k,l) => h('label.vol',null,h('span',null,l),h('input',{type:'range',min:'0',max:'100',value:String(Math.round((s[k]??.7)*100)),'data-k':k,oninput:e=>{ E.state.settings[k] = e.target.value/100; try{ A().setVolumes({music:E.state.settings.music,sfx:E.state.settings.sfx}); }catch(x){} },onchange:()=>sfx('tap')}));
  const out = h('textarea.field',{rows:'2',readonly:true,hidden:true,'aria-label':'Your save code'}), [t,load] = codeBox();
  put(b,[h('div.mrow',null,btn('Back to the band',{cls:'green',fn:()=>closePanel()}),btn('Save and load',{cls:'pink',icon:item('record',28),fn:()=>U.openSaves()}),btn('How to play',{cls:'white',icon:dot(30),fn:openHow}),btn('Report a bug',{cls:'white',fn:()=>U.openBug()}),btn('Credits',{cls:'white',fn:()=>U.openCredits()})),
    h('div.card',null,vol('music','Music'),vol('sfx','Sounds'),h('div.mrow',null,h('span.radio',null,item('decks',34),h('span',null,h('small',null,'On the radio'),h('b',null,U.stationName()))),btn('Change station',{cls:'white',fn:()=>U.openRadio()}))),
    h('div.card',null,h('b',null,'Save code'),h('p',null,'The game saves by itself on this device. Use a code to move a band to another one.'),h('div.mrow',null,btn('Copy my code',{cls:'green',fn:async()=>{ out.value = pack(); out.hidden = false; out.focus(); out.select(); let ok = false; try{ await navigator.clipboard.writeText(out.value); ok = true; }catch(e){ try{ ok = document.execCommand('copy'); }catch(x){} } U.toast(ok?'Copied! Keep it somewhere safe. Not in a sock.':'Select the code and copy it.',ok?'good':''); }})),out,t,h('div.mrow',null,load)),
    h('div.card',null,h('b',null,'New band'),h('p',null,'New people, new genres, new topics and a new tour. '+E.state.band+' stays in your saved bands.'),h('div.mrow',null,btn('Start a new band',{cls:'red',why:LU.saves.full()?`There is room for ${LU.saves.max} bands. Delete one in Save and load first.`:'',fn:()=>{ save(); closePanel(true); U.showTitle(E.starterPool()); }}))),
    h('p.note',null,'Loud Upstairs, test build '+LU.config.build+'.')]); } }); }

// ---------- title and new band ----------
const LINE = (() => { const sock = (x,c) => `<path d="M${x} 20v34q0 6-7 9l-13 6q-9 3-11-4t6-10l9-5V20z" fill="${c}"/><path d="M${x-16} 28h16" />`, tee = (x,c,d) => `<path d="M${x} 20l-18 9-14 17 13 10 7-6v46h52V50l7 6 13-10-14-17-18-9q-14 9-28 0z" fill="${c}"/>${d}`;
  return `<svg viewBox="0 0 900 130" preserveAspectRatio="xMidYMin slice" stroke="#2a1433" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M-10 8Q450 34 910 8" fill="none"/>${sock(74,'#ffc928')}${sock(120,'#ffc928')}${tee(190,'#ff4f8b','<path d="M206 62l-8 14h9l-4 12" fill="none" stroke="#fff"/>')}<path d="M300 22h70l6 70h-26l-14-40-14 40h-26z" fill="#36b6ff"/>${sock(436,'#35d07f')}${tee(596,'#c04ff0','<circle cx="610" cy="70" r="12" fill="#ffc928"/>')}${sock(484,'#ff5340')}${sock(530,'#fff')}${tee(740,'#35d07f','<path d="M744 66h22M744 78h22" stroke="#2a1433"/>')}${sock(860,'#ffc928')}</svg>`; })();
U.onNewGame = fn => { onNew = fn; };
// Shows what this game dealt out.
function dealt(){ const u = E.state.unlocked, row = (name,l) => h('div.unl',null,h('small',null,name),l); dialog({section:'band',cls:'party deal',title:'This time around',text:'Every band is dealt a different hand. The rest is waiting in the Store.',top:h('span.dotbig',null,dot(84)),
  kids:[row('Genres you can play',u.genres.map(g=>h('span.tag',{style:`--c:${family(genre(g).family).color}`,class:'gen'},genre(g).name))),row('Topics you can write about',u.themes.map(t=>h('span.tag',null,theme(t).name)))],buttons:[{label:'Let\'s play!',cls:'big red',cancel:true}]}); }
U.showTitle = pool => { const box = wipe($('title')); box.hidden = false; if(panel) closePanel(true); show($('hud'),false); show($('bottom'),false); const old = live; live = false; pool = pool||E.starterPool();
  const logo = small => h('h1.logo',{class:small?'small':'','aria-label':'Loud Upstairs'},h('span',null,'Loud'),h('span',null,'Upstairs'));
  const leave = () => { box.hidden = true; wipe(box); };
  const crewSize = () => view.h<640?96:view.w<700?Math.min(150,view.w/3):view.h<780?140:170; let crewW = 0; refit = () => { if(!box.hidden&&box.querySelector('.cover')&&crewSize()!==crewW) one(); };
  const one = () => { crewW = crewSize(); put(wipe(box),[h('div.wall'),h('div.line',{html:LINE,'aria-hidden':'true'}),h('div.cover',null,logo(),h('p.tagline',null,'Your band. One room. Very patient neighbours.'),h('div.crew',{'aria-hidden':'true'},pool.slice(0,view.w<700?4:5).map((m,i)=>full(m,crewW,crewW*1.27,['cheer','idle','solo','idle','cheer'][i]))),
      h('div.covbtn',null,btn('Start a band',{cls:'big red pulse',fn:two}),h('div.mrow',null,old&&btn('Back to '+E.state.band,{cls:'white',fn:leave}),LU.saves.list.length>0&&btn('Saved bands',{cls:'white',fn:()=>U.openSaves('title')}),btn('I have a save code',{cls:'white',fn:()=>{ openPanel({id:'code',section:'menu',title:'Load a band',render(b,f){ const [t,l] = codeBox(); b.append(t); f.append(l); }}); }}))))]); };
  let name = D().bandName(LU.rng(Math.random()*4294967296)), withStory = true; const picked = [];
  let rolls = 0; const secret = {13:'Thirteen Black Cats',69:'Extremely Nice',420:'The Snack Emergency'}, jokes = {13:'Thirteen clicks. How unlucky.',69:'Nice.',420:'That was 420 clicks. Drink some water.'};
  const roll = inp => { rolls++; if(secret[rolls]){ name = secret[rolls]; inp.value = name; sfx('gold'); U.toast(jokes[rolls],'good'); return true; } return false; };
  const two = () => { const mx = topStat(pool), count = h('b'), inp = h('input.field',{type:'text',maxlength:'24','aria-label':'Band name',autocomplete:'off',spellcheck:'false',enterkeyhint:'done',oninput:()=>name = inp.value}); inp.value = name;
    const cards = pool.map((m,i)=>{ const top = LU.STATS.slice().sort((a,c)=>m.stats[c.id]-m.stats[a.id]).slice(0,2), c = h('button.starter',{'aria-pressed':'false',style:`--fam:${family(m.family).color}`,onclick:()=>{ const at = picked.indexOf(m); if(at>=0) picked.splice(at,1); else if(picked.length<4) picked.push(m); else { sfx('error'); return U.toast('Four is all the van holds. Tap one to swap them out.','bad'); } mark(); }},h('span.sp',{title:homeText(m)},wall(m),full(m,86,108,'idle')),kind(m),h('b',null,m.name),h('span.minis',null,LU.STATS.map(s=>h('i',{title:s.name,class:top.includes(s)?'top':'',style:`--c:${s.color};--w:${LU.clamp(m.stats[s.id]/mx,.08,1)}`}))),h('span.pst',null,top.map(s=>h('span',null,stat(s.id,22),LU.fmt(m.stats[s.id])))),h('i.tick',null,ic('check',20))); return c; });
    const mode = h('div.mode',{role:'group','aria-label':'How to play'}), modes = [[true,'Story','About 6 hours'],[false,'Just play','No story, no end']].map(([v,l,t])=>{ const e = h('button',{'aria-pressed':'false',onclick:()=>{ withStory = v; modes.forEach(m=>{ cls(m.e,'on',m.v===withStory); m.e.setAttribute('aria-pressed',m.v===withStory?'true':'false'); }); }},h('b',null,l),h('small',null,t)); return {v,e}; }); put(mode,modes.map(m=>m.e)); modes[0].e.classList.add('on'); modes[0].e.setAttribute('aria-pressed','true');
    const go = btn('Move in',{cls:'big red',fn:()=>{}}); const mark = () => { cards.forEach((c,i)=>{ const on = picked.includes(pool[i]); cls(c,'on',on); c.setAttribute('aria-pressed',on?'true':'false'); }); text(count,picked.length+' of 4'); const n = picked.length===4; cls(go,'pulse',n); go.setAttribute('aria-disabled',n?'false':'true'); };
    go.onclick = e => { const nm = name.trim().replace(/\s+/g,' '); if(!nm){ sfx('error'); U.toast('Your band needs a name. It is most of the job.','bad'); inp.focus(); return; } if(picked.length<4){ sfx('error'); U.toast(`Pick ${4-picked.length} more.`,'bad'); return; } if(!LU.saves.start()){ sfx('error'); return U.toast(`There is room for ${LU.saves.max} bands. Delete one first.`,'bad'); } const r = ask(E.newGame,{band:nm,members:picked.slice(),story:withStory}); if(r&&r.ok===false) return act(r); begin(); pops.push(dealt,()=>U.openLesson(0)); };
    const auto = () => { const was = picked.map(m=>pool.indexOf(m)).sort().join(); for(let k=0;k<20;k++){ const l = pool.slice(); picked.length = 0; while(picked.length<4&&l.length) picked.push(l.splice(Math.floor(Math.random()*l.length),1)[0]); if(picked.map(m=>pool.indexOf(m)).sort().join()!==was) break; } mark(); };   // a different four every time
    put(wipe(box),[h('div.wall'),h('div.pickers',null,h('div.phead',null,h('button.round.back',{'aria-label':'Back',onclick:one},ic('back',24)),h('h2',null,'Your band')),
      h('div.namer',null,inp,h('button.round.dice',{'aria-label':'Random band name',onclick:()=>{ if(!roll(inp)){ name = D().bandName(LU.rng(Math.random()*4294967296)); inp.value = name; } }},ic('dice',30))),
      h('div.pline',null,h('h3',null,'Pick four players '),count,h('small.ownnote',null,`Everyone earns ${more()} more points in their own kind of music.`),btn('Pick for me',{cls:'small white',fn:()=>{ auto(); roll(inp); }})),h('div.starters',null,cards),h('div.pfoot',null,mode,go))]); mark(); };
  one(); };

// ---------- start ----------
U.init = engine => { E = engine; buildHud(); const game = $('game');
  game.addEventListener('click',e=>{ const b = e.target.closest&&e.target.closest('button'); if(b&&!b.dataset.quiet&&!b.closest('#solo')&&b.getAttribute('aria-disabled')!=='true') sfx('tap'); },true);
  addEventListener('pointerdown',()=>holding = true,true); for(const n of ['pointerup','pointercancel','blur']) addEventListener(n,()=>setTimeout(()=>holding = false,60),true);
  addEventListener('keydown',e=>{ if(solo||U.sceneOn()) return; const box = dlg?$('dialog'):panel?$('modal'):null; if(!box){ if(e.key==='Escape'&&live&&$('title').hidden&&!e.repeat){ e.preventDefault(); openMenu(); } return; } if(e.key==='Escape'){ e.preventDefault(); sfx('close'); if(dlg) dlg.cancel(); else if(panel.def.closable!==false) closePanel(true); return; }
    if(e.key==='Tab'){ const l = [...box.querySelectorAll('button,input,textarea')].filter(x=>x.offsetParent&&!x.disabled); if(!l.length) return; const a = document.activeElement, i = l.indexOf(a); if(e.shiftKey&&i<=0){ e.preventDefault(); l[l.length-1].focus(); } else if(!e.shiftKey&&(i===l.length-1||i<0)){ e.preventDefault(); l[0].focus(); } } });
  E.on('point',e=>{ const m = id(e.mus); earned[m] = (earned[m]||0)+(e.n||0); });
  E.on('phase',e=>{ const p = e&&e.phase; if(p==='write'){ earned = {}; titleDraft = ''; } if(p==='pickBand'&&E.state.song){ const t = E.state.song.tier; if(t>=2) U.toast(FACES[t]+'!','good'); else if(t===0) U.toast('That pair goes together like soup and a bicycle.','bad'); }
    if(['pickBand','pickMixer','name'].includes(p)){ if(panel||solo||dlg) pending = !!panel||pending; else setTimeout(()=>{ const w = waiting(); if(w&&!panel&&!solo&&!dlg&&$('title').hidden) w.open(); },450); } if(live) slow(); });
  let ups = null;   // several levels at once share one box
  E.on('levelup',ev=>{ if(ups&&pops.includes(ups.fn)){ ups.e.level = ev.level; ups.e.unlocks.push(...ev.unlocks||[]); for(const k of ['coins','insp','drinks']) ups.e[k] += ev[k]||0; return; } const e = {level:ev.level,unlocks:[...ev.unlocks||[]],coins:ev.coins||0,insp:ev.insp||0,drinks:ev.drinks||0}; ups = {e}; pops.push(ups.fn = ()=>{ const un = e.unlocks; dialog({section:'store',cls:'party',title:'Level '+e.level+'!',text:(ask(E.levelProgress)||{}).title,top:h('div.bigstar',null,item('fan',120)),kids:[h('div.loot',null,[['coin',e.coins,'coins'],['insp',e.insp,'inspiration'],['drink',e.drinks,e.drinks===1?'drink':'drinks']].filter(x=>x[1]).map(x=>h('span',null,item(x[0],34),h('b',null,'+'+LU.fmt(x[1])),h('small',null,x[2])))),un.length?h('div.unl',null,h('small',null,'New stuff unlocked'),un.map(u=>h('span.tag',null,u.type==='course'?item('train',24):u.type==='genre'?item('record',24):u.type==='theme'?item('desk',24):item(u.id,24),u.type==='course'?u.name:u.type==='genre'?genre(u.id).name:u.type==='theme'?theme(u.id).name:(inst(u.id).name||u.id)))):null],buttons:[{label:'Nice!',cls:'big red',cancel:true}]}); confetti($('dialog')); }); });
  E.on('challenge',e=>{ const c = e.ch||e; const say = () => sfx('challenge'); say(); U.goalDone(D().challengeText(c),'chal'); });
  E.on('audition',()=>{ if(E.state.audition&&E.state.audition.people&&!(panel&&panel.def.id==='aud')) U.toast('Three people are on the stairs with guitars. Look in Band.','good'); });
  E.on('trained',e=>{ const m = mus(e.mus), g = e.gain||{}; if(m) U.toast(m.name.split(' ')[0]+' learned '+Object.entries(g).map(([s,n])=>'+'+LU.fmt(n)+' '+LU.stat(s).name).join(', '),'good'); });
  // new kinds of audition and more room open as the story, or without one the fan level, goes on
  const opened = (k,v) => { const n = [...D().ads.filter((a,i)=>i&&E.B.adOpen[a.quality-1][k]===v).map(a=>a.name+' is open in Auditions.'),...E.B.room.filter(r=>r.open[k]===v).map(r=>`You can make room for ${r.add} more people. Look in Band.`)]; if(n.length) pops.push(()=>U.toast(n.join(' '),'good')); };
  E.on('chapter',e=>{ if(live) opened(0,e.index); }); E.on('levelup',e=>{ const T = E.state.story; if(live&&T&&T.free) opened(1,e.level); });
  E.on('mission',e=>{ const say = () => sfx('challenge'); if(E.state) (U._doneText = U._doneText||{})[e.id] = e.text; say(); U.goalDone(e.text,'story'); });
  E.on('label',e=>{ if(live&&e.lead&&!panel&&!dlg&&!solo&&!U.sceneOn()) U.toast(e.name+' '+e.what+'. Their new songs are stronger now.'); });
  E.on('trend',()=>{ newsSig = ''; const t = E.state.trend; if(live&&t&&t.hot&&t.hot[0]) U.toast(genre(t.hot[0]).name+' is hot right now!'); });
  E.on('royalty',e=>{ const n = performance.now(); if(!live||n-lastRoyal<2500||!(e.coins>=1)||calm()) return; lastRoyal = n; const f = h('i.plus',null,'+'+LU.fmt(e.coins)); hud.coins.parentNode.append(f); setTimeout(()=>f.remove(),1000); });
  E.on('toast',e=>U.toast(e.text,e.kind)); };
// Building blocks for ui2.js
U._kit = {at,h,put,wipe,text,show,cls,btn,item,dot,ic,money,rewards,openPanel,closePanel,dialog,sure,confetti,act,ask,sfx,face,purse,empty,calm,dpr,pic,full,bust,stat,statRows,topStat,pips,goodAt,genre,challenges,challengeSig,openMenu,draw:()=>draw(),begin,engine:()=>E,live:()=>live,save:()=>save(),data:()=>{ const s = E.serialize(); return typeof s==='string'?JSON.parse(s):s; },code:()=>pack()};
// Handy for tests.
U.tour = () => false; U.coach = () => null; U.lesson = () => false; U.sceneOn = () => false; U.tracker = () => null; U.storyStep = () => false;   // ui2.js fills these in
U._open = {writer:openWriter,lineup:openLineup,mixer:openMixer,results:openResults,release:openRelease,band:openBand,train:openTrain,audition:openAudition,challenges:openChallenges,store:openStore,charts:openCharts,menu:openMenu,how:openHow,song:openSong,solo:startSolo,close:closePanel};
})();
