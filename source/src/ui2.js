// Story scenes, goals, rival labels, saved bands and bug reports. Uses the building blocks of ui.js.
(function(){
const LU = globalThis.LU, U = LU.ui, K = U._kit, {h,put,wipe,text,cls,btn,item,dot,ic,money,rewards,openPanel,closePanel,dialog,sure,confetti,act,ask,sfx,face,purse,empty,calm} = K;
const $ = id => document.getElementById(id), E = () => K.engine(), D = () => LU.data, T = () => LU.story;
const first = m => m ? String(m.name).replace(/"[^"]*"\s*/,'').split(' ')[0].replace(/^(MC|DJ|Big|Lil|Baron|Doctor|Captain)$/,m.name) : 'Sam';
const clock = s => { const a = Math.floor(s/3600), b = Math.floor(s/60)%60; return a ? a+' h '+b+' min' : b+' min'; };

// ---------- scenes ----------
let on = null;
U.sceneOn = () => !!on;
function play(def,done){
  const box = $('scene'), s = E().state, act2 = s.musicians.filter(m=>m.active), a = act2[0]||s.musicians[0], b = act2.find(m=>m!==a)||s.musicians.find(m=>m!==a)||a, names = {a:first(a),b:first(b),band:s.band,city:(ask(E().cityInfo)||{}).name||''};
  const fill = t => t.replace(/\{(\w+)\}/g,(m,k)=>names[k]||m), others = def.lines.some(l=>!['a','b','n','dot'].includes(l[0])), crowd = def.lines.some(l=>l[0]==='a'||l[0]==='b');
  const side = w => w==='a'||w==='b'||(w==='dot'&&others&&!crowd) ? 0 : 1, who = w => w==='a' ? {name:names.a,color:'#46a6ff',look:a.look} : w==='b' ? {name:names.b,color:'#37c979',look:b.look} : {...T().cast[w],look:w==='dot'?LU.chars.dot:T().look(w)};
  const spots = [h('div.scfig.l'),h('div.scfig.r')], has = ['',''], name = h('b.scname'), p = h('p.sctext',{'aria-hidden':'true'}), say = h('p.sr',{'aria-live':'polite'}), more = h('i.scmore',{'aria-hidden':'true'},ic('back',22));
  const talk = h('button.sctalk',{'aria-label':'Next line','data-quiet':'1',onclick:()=>next()},name,p,more), skip = h('button.scskip',{'data-quiet':'1',onclick:()=>{ sfx('tap'); end(); }},'Skip');
  let i = -1, timer = 0, whole = '';
  const card = def.k==='intro'&&h('button.sccard',{'data-quiet':'1',onclick:()=>next()},h('small',null,'Chapter '+(def.chapter+1)),h('b',null,def.title),h('span',null,T().chapters[def.chapter].blurb),h('em',null,'Tap to begin'));
  wipe(box); put(box,[h('div.scrim'),h('div.sctop',null,h('span',null,def.k==='intro'||def.k==='outro'?'Chapter '+(def.chapter+1)+': '+def.title:def.title),skip),h('div.scstage',null,spots),talk,say,card]); box.hidden = false; $('game').classList.add('scening'); on = {next,skip:end}; cls(talk,'gone',!!card);
  const stand = (w,x) => { const k = side(w); if(has[k]!==w){ has[k] = w; const H = Math.round(Math.min(330,U.view.h*.42,U.view.w*.56)); let c; try{ c = LU.chars.full(x.look,Math.round(H*.8*K.dpr()),Math.round(H*K.dpr()),'idle'); }catch(e){} wipe(spots[k]).append(K.pic(c,H*.8,H,'full')); if(!calm()) spots[k].animate([{transform:`translateX(${k?60:-60}px)`,opacity:0},{transform:'none',opacity:1}],{duration:220,easing:'ease-out'}); } return k; };
  function next(){ if(!on) return; if(timer){ clearInterval(timer); timer = 0; p.textContent = whole; cls(more,'on',true); return; }
    i++; if(card) card.remove(); cls(talk,'gone',false); if(i>=def.lines.length) return end(); sfx('tap'); const [w,t] = def.lines[i]; whole = fill(t); text(say,whole); cls(more,'on',false);
    if(w==='n'){ text(name,''); name.hidden = true; cls(talk,'nar',true); spots.forEach(e=>cls(e,'dim',true)); } else { const x = who(w), k = stand(w,x); name.hidden = false; text(name,x.name); name.style.background = x.color; cls(talk,'nar',false); cls(spots[k],'dim',false); cls(spots[1-k],'dim',true); if(!calm()) spots[k].firstChild.animate([{transform:'none'},{transform:'translateY(-9px)'},{transform:'none'}],{duration:210}); }
    if(calm()){ p.textContent = whole; cls(more,'on',true); } else { let n = 0; p.textContent = ''; const step = () => { n += 2; p.textContent = whole.slice(0,n); if(n>=whole.length){ clearInterval(timer); timer = 0; cls(more,'on',true); } }; timer = setInterval(step,28); }
    talk.focus({preventScroll:true}); }
  function end(){ if(!on) return; clearInterval(timer); on = null; $('game').classList.remove('scening'); box.hidden = true; wipe(box); if(done) done(); }
  if(card){ sfx('phase'); card.focus({preventScroll:true}); } else next();
}
addEventListener('keydown',e=>{ if(!on) return; if(e.key==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); on.skip(); } else if(e.key==='ArrowRight'){ e.preventDefault(); on.next(); } },true);
// Called when nothing else is open: shows the next scene, reward or the ending
U.storyStep = () => { const x = E().nextScene(); if(!x||on) return false;
  if(x.k==='scene'){ const d = E().scene(x.id); if(!d){ E().sceneDone(); return false; } play(d,()=>E().sceneDone()); return true; }
  if(x.k==='reward'){ const c = T().chapters[x.ch], pk = x.perk&&T().perks[x.perk]; sfx('levelup'); dialog({section:'chal',cls:'party',title:'Chapter '+(x.ch+1)+' done!',text:c.title,top:h('div.bigstar',null,item('challenge',116)),kids:[h('div.loot',null,[['coin',x.coins,'coins'],['insp',x.insp,'inspiration'],['drink',x.drinks,'drinks']].map(q=>h('span',null,item(q[0],34),h('b',null,'+'+LU.fmt(q[1])),h('small',null,q[2])))),pk&&h('div.perk',null,h('b',null,pk.name),h('span',null,pk.text))],buttons:[{label:'Go on',cls:'big red',cancel:true,fn:()=>E().sceneDone()}]}); confetti($('dialog')); return true; }
  if(x.k==='end'){ theEnd(); return true; } E().sceneDone(); return false; };
function theEnd(){ const s = E().state, best = s.catalog.slice().sort((a,b)=>b.score-a.score)[0], f = (v,l) => h('div.fact',null,h('b',null,v),h('small',null,l)); sfx('number1');
  dialog({section:'record',cls:'party theend',title:'The End',text:s.band+', of Loud Upstairs Records',top:h('div.crew',{'aria-hidden':'true'},s.musicians.filter(m=>m.active).slice(0,5).map((m,i)=>K.full(m,84,110,['cheer','idle','solo','idle','cheer'][i]))),
    kids:[h('div.facts',null,f(clock(s.story.end||s.time),'Time played'),f(LU.fmt(s.stats.songs),'Songs'),f(LU.fmt(s.number1s),'Number 1 hits'),f(LU.fmt(s.best),'Best score')),best&&h('p',null,'Your biggest song: "'+best.title+'"'),h('p.note',null,'The charts go on. So can you: there is always another city, and the other labels are still getting better.')],
    buttons:[{label:'Keep playing',cls:'big mint',cancel:true,fn:()=>E().sceneDone()}]}); confetti($('dialog')); }

// ---------- first time ----------
// Dot explains the skills, then talks the player through one song. She never says who to pick.
const SKILL = {lyr:'The words people shout back at you, even the wrong ones.',cre:'The strange idea nobody else would have dared to try.',mel:'The bit you are still humming in the shower on Thursday.',rhy:'The reason a whole room taps the same foot.',pol:'The difference between a song and a noise in a stairwell.'};
const sk = s => h('span.sk',null,K.stat(s,22),LU.stat(s).name);
U.lesson = () => E()&&E().state&&(E().state.seenTips||{}).lesson==='on';
let look = 0;
U.openLesson = (page,only) => { const s = E().state; if(!only&&page===0) s.seenTips.lesson = 'done'; const crew = s.musicians.filter(m=>m.active), stop = () => { s.seenTips.lesson = 'done'; closePanel(); };
  const def = {id:'lesson',section:'menu',title:['Your first time?','What people are good at','Meet your band'][page],icon:dot(46),cls:'wide lesson',back:only&&page===1?()=>K.openMenu():page>1||(!only&&page===1)?()=>U.openLesson(page-1,only):null,
    render(b,f){
      if(page===0){ put(b,[h('div.dotsay',null,dot(110),h('div',null,h('p',null,'Want a hand with your first song? I\'ll go through it with you, one step at a time.'),h('p',null,'You make all the choices. There are no wrong ones, and trying things out is how you learn who is good at what.')))]);
        put(f,[btn('I\'ve done this before',{cls:'white',fn:stop}),btn('Show me how',{cls:'big green',fn:()=>U.openLesson(1)})]); return; }
      if(page===1){ put(b,[h('p.note.left',null,'A song is made of five skills. Everybody in the band has all five, but nobody is good at everything.'),h('div.skills',null,LU.STATS.map(x=>h('div.skill',{style:`--c:${x.color}`},K.stat(x.id,44),h('div',null,h('b',null,x.name),h('p',null,SKILL[x.id])),h('div.usedby',null,h('small',null,'Used by'),h('span',null,D().instruments.filter(i=>i.stats.includes(x.id)).map(i=>h('i',{title:i.name},item(i.id,30))))))))]);
        put(f,[btn('Meet your band',{cls:'big green',fn:()=>U.openLesson(2,only)})]); return; }
      const m = crew[look%crew.length]||s.musicians[0]; put(b,[h('p.note.left',null,'Tap a face to see what each person can do.'),h('div.tabs',{role:'group','aria-label':'Band'},crew.map((x,i)=>h('button',{class:x===m?'on':'','data-k':'l'+i,'aria-label':x.name,'aria-pressed':x===m?'true':'false',onclick:()=>{ look = i; K.draw(); }},K.bust(x,58)))),
        h('div.meet',null,h('div.musr',null,h('b.cname',null,m.name),h('p.goodat',null,'Best at ',K.goodAt(m)),K.statRows(m,K.topStat(crew)),h('div.eline',null,ic('bolt',22),K.pips(m))),
          h('ul.read',null,h('li',null,h('b',null,'The big number'),' is how good they are right now.'),h('li',null,h('b',null,'The longest bars'),' are what they do best.'),h('li',null,h('b',null,'The striped part'),' is how much better they can get. The small number is their limit.'),h('li',null,h('b',null,'The green blocks'),' are energy. Every job uses some, and tired people score less.')))]);
      put(f,[only?btn('Got it',{cls:'big green',fn:()=>closePanel()}):btn('Start my first song',{cls:'big green pulse',fn:()=>{ s.seenTips.lesson = 'on'; closePanel(true); U.openGenrePicker(); }})]); } };
  if(!def.back) delete def.back; look = page===2?look:0; openPanel(def); };
const COACH = {
  1:()=>['Pick any genre you like, then any topic. A question mark means you haven\'t tried that pair yet. Once you have, its face shows how well the two go together.'],
  2:()=>['The writer gives the song its ',sk('lyr'),' and ',sk('cre'),'. Look at those two numbers next to each person, then tap whoever you want.'],
  3:()=>['Each instrument uses the two skills shown under it. Tap an instrument, compare the numbers below, then tap a player. Empty spots are fine.'],
  5:()=>['Mixing is the last job. It only adds ',sk('pol'),', so that is the number to look at. Anyone with energy left can do it.'],
  6:()=>['The bars show what your song is made of. A short bar is something to try differently next time: another player, or another instrument. Now give it a name!']};
U.coach = n => U.lesson() ? h('div.coach',null,dot(62),h('div',null,h('small',null,'Step '+n+' of 6'),h('p',null,COACH[n]()))) : null;

// ---------- a tour of every button ----------
const STOPS = [
  ['#hud .fans','Your fans','They start out as neighbours who complain. Win enough of them and your level goes up, and with it your prizes.'],
  ['#hud .news .tag','Where you are','This is the city you play in. Reach number 1 here and the next one opens. Tap it to see the chart.'],
  ['#hud .trend .tag','What people want','Hot genres win more fans, cold ones fewer. It changes all the time, like the weather, only with more trumpets.'],
  ['#hud .quest','Your next goal','The next thing to do, always. Tap it for the whole list and the story so far.'],
  ['#hud .chip.coins','Coins','Songs earn them. Everything else eats them.'],
  ['#hud .chip.insp','Inspiration','A solo costs 30. Drag somebody onto an instrument and let them jam to get more.'],
  ['#hud .chip.drinks','Drinks','One drink wakes one person up completely. Don\'t ask what is in it.'],
  ['room','The room','Pick people up and drop them. The sofa gives them energy back, an instrument gives you inspiration and them practice, and the floor gives nobody anything. Point at or tap an instrument to see its skills.'],
  ['#nav .record','Record','The big red one. Every song starts here.'],
  ['#nav .train','Train','Lessons for the band. They cost coins and a bit of energy, and some of them involve llamas.'],
  ['#nav .band','Band','See how everybody is doing, choose who is in the room, hold auditions, and fire people.'],
  ['#nav .chal','Goals','The story, plus three small challenges with prizes. An arrow shows up here when you have finished one.'],
  ['#nav .store','Store','Instruments, gear, sofas, new genres and new topics. This is where the coins go.'],
  ['#hud .menu','Menu','Saves, the radio, how loud I am allowed to be, and a place to complain when something breaks. Escape opens it too.']];
U.tour = () => { if(on||!K.live()) return false; const s = E().state, box = $('scene'); s.seenTips.tour = 'done'; $('game').classList.add('touring'); const stops = STOPS.filter(x=>x[0]==='room'||(document.querySelector(x[0])||{}).offsetParent); let i = -1;
  const ring = h('div.ring',{'aria-hidden':'true'}), head = h('b'), p = h('p',{'aria-live':'polite'}), n = h('small'), go = h('button.btn.big.green',{'data-quiet':'1',onclick:()=>next()},h('span',null,'Next')), card = h('div.tourcard',null,LU.ui._kit.dot(76),h('div',null,n,head,p),h('div.tbtn',null,h('button.btn.white',{'data-quiet':'1',onclick:()=>{ sfx('tap'); end(); }},h('span',null,'Skip')),go));
  wipe(box); put(box,[ring,card]); box.classList.add('tour'); box.hidden = false; on = {next,skip:end}; const lay = () => { if(i>=0&&i<stops.length) place(); }; addEventListener('resize',lay);
  function place(){ const g = {left:0,top:0,width:U.view.w,height:U.view.h}, sel = stops[i][0]; let r; if(sel==='room'){ const w = Math.min(g.width*.7,760), H = g.height*.36; r = {left:g.left+(g.width-w)/2,top:g.top+g.height*.3,width:w,height:H}; } else r = K.at(document.querySelector(sel));
    const m = sel==='room'?0:8, top = r.top-g.top-m, hh = r.height+2*m; Object.assign(ring.style,{left:r.left-g.left-m+'px',top:top+'px',width:r.width+2*m+'px',height:hh+'px'}); const low = top+hh/2>g.height*.55; card.style.top = card.style.bottom = ''; if(low) card.style.bottom = Math.max(12,g.height-top+18)+'px'; else card.style.top = Math.min(top+hh+18,g.height-card.offsetHeight-12)+'px'; }
  function next(){ i++; if(i>=stops.length) return end(); sfx('tap'); text(n,(i+1)+' of '+stops.length); text(head,stops[i][1]); text(p,stops[i][2]); text(go.firstChild,i===stops.length-1?'Got it':'Next'); place(); go.focus({preventScroll:true}); }
  function end(){ if(!on) return; on = null; removeEventListener('resize',lay); $('game').classList.remove('touring'); box.classList.remove('tour'); box.hidden = true; wipe(box); }
  next(); return true; };

// ---------- the radio ----------
const STATIONS = {rock:'Gravel FM',pop:'Radio Sparkle',punk:'Three Chord Radio',metal:'The Anvil 66.6',doom:'Slow Radio',country:'Hay Bale Hits',blues:'Woke Up This Morning FM',reggae:'Sunday Breeze',house:'Four on the Floor FM',techno:'Radio Untz',dnb:'Too Fast FM',bluegrass:'Banjo Emergency',swing:'Swing o\'Clock',salsa:'Hips Radio',soul:'Big Feelings FM',lofi:'Radio Do Your Homework',polka:'Polka Around the Clock',surf:'Wet Sock Radio',prog:'One Song a Day FM',hiphop:'Bus Stop Beats',disco:'Mirrorball 77',synthpop:'Shoulder Pad FM',ska:'Checkered Radio',funk:'Stank Face FM',lounge:'Laundry FM'};
const place2 = () => { const s = E()&&E().state, v = s&&s.settings&&s.settings.radio; return v==='off'||v==='last'||(v&&s.unlocked.genres.includes(v)) ? v : 'lounge'; };
let radioOn = () => {}; U.onRadio = fn => { radioOn = fn; };
// Which genre the room should play between songs: null is the laundry's own station
U.station = () => { const v = place2(); if(v==='last'){ const c = E().state.catalog; return c.length ? c[c.length-1].genre : null; } return v==='lounge' ? null : v; };
U.stationName = () => { const v = place2(); return v==='off'?'Nothing. Just the pipes':v==='last'?'Us, On Repeat':STATIONS[v]||'Laundry FM'; };
U.openRadio = () => openPanel({id:'radio',section:'menu',title:'Radio',icon:item('decks',44),cls:'wide',back:K.openMenu,render(b){ const v = place2(), s = E().state, last = s.catalog[s.catalog.length-1];
  const row = (id,name,what) => h('button.station',{class:id===v?'on':'','data-k':'r'+id,'aria-pressed':id===v?'true':'false',onclick:()=>{ s.settings.radio = id; radioOn(); K.draw(); }},h('span.dial',{'aria-hidden':'true'},id===v?ic('check',22):''),h('span',null,h('b',null,name),h('small',null,what)));
  put(b,[h('p.note.left',null,'What the room listens to between songs. Buy a new genre in the Store and its station comes with it.'),h('div.stations',null,row('lounge','Laundry FM','Dot\'s own station. Easy listening, light on the starch.'),row('last','Us, On Repeat',last?'The style of your newest song: '+K.genre(last.genre).name:'The style of your newest song. Make one first.'),s.unlocked.genres.map(g=>row(g,STATIONS[g]||K.genre(g).name+' FM',K.genre(g).name)),row('off','Nothing. Just the pipes','They bang in four four, mostly.'))]); }});

// ---------- credits ----------
// Same facts as CREDITS.md. The electric piano's licence (CC BY 4.0) needs its name, link and "changed" note to stay here.
const PLAYED = [['Electric piano','Based on samples from jRhodes3d by Jeffrey Learman, cut and trimmed for the game',['jRhodes3d','https://github.com/sfzinstruments/jlearman.jRhodes3d'],['CC BY 4.0','https://creativecommons.org/licenses/by/4.0']],
  ['Guitars, basses, saxophone and rock drums','Karoryfer Samples'],['Steel-string guitar','Jeffrey Learman, from Discord SFZ GM Bank'],['Grand piano','Splendid Grand Piano, samples by Akai'],['Studio and brushed drums','Virtuosity Drums'],
  ['Brass, strings, woodwind, upright piano, mallets, harmonica, banjo and hand percussion','Versilian Studios: VSCO 2 Community Edition and VCSL'],['Humming','Shaped with Legato Vocal Tutorial'],['Electronic drums','Sonic Pi sample set, from freesound.org'],['Organ and synths','Made by the game while it plays']];
U.openCredits = () => openPanel({id:'credits',section:'menu',title:'Credits',icon:item('record',44),cls:'wide credits',back:K.openMenu,render(b){ const s = E().state;
  const link = ([t,u]) => h('a',{href:u,target:'_blank',rel:'noopener'},t), row = (what,who,...links) => h('div.credrow',null,h('span',null,what),h('b',null,who,links.length?h('small',null,links.map(link)):null));
  put(b,[h('div.card.cbig',null,h('b',null,'Loud Upstairs'),h('p',null,'A game by NabekiaGames')),
    h('div.card',null,h('b',null,'Tonight\'s band: '+s.band),s.musicians.map(m=>row(m.name,'As themselves'))),
    h('div.card',null,h('b',null,'Recorded instruments'),PLAYED.map(p=>row(...p)),h('p',null,'Everything except the electric piano is public domain or CC0. Thank you to everyone who gave their sounds away.')),
    h('div.card',null,h('b',null,'Lettering'),row('Lilita One and Nunito','Google Fonts, SIL Open Font License 1.1')),
    h('div.card',null,h('b',null,'Thank you'),row('Testers','Everyone who sent in a bug report'),row('Towels','Dot'),row('Complaints','The downstairs neighbours'))]); } });

// ---------- goals: story and challenges ----------
let tab = 'story';
const cityHint = m => m.hint;
U.openGoals = at => { if(typeof at==='string') tab = at; openPanel({id:'chal',section:'chal',title:'Goals',icon:item('challenge',44),cls:'wide',sig:()=>tab+(tab==='story'?JSON.stringify([ask(E().storyInfo).missions?.map(m=>[m.have,m.done,m.locked]),E().state.story.ch,E().state.story.fin,(ask(E().storyInfo).missions||[]).some(m=>m.kind==='pay'&&!m.done&&E().state.coins>=m.goal)]):K.challengeSig()),
  render(b){ const ready = E().state.challenges.some(c=>c.done), t = (k,l,dot2) => h('button',{class:tab===k?'on':'','data-k':'tab'+k,'aria-pressed':tab===k?'true':'false',onclick:()=>{ tab = k; K.draw(); }},l,dot2&&h('i.red.show')); b.classList.add('split');
    b.append(h('div.tabs.words',null,t('story','Story'),t('chal','Challenges',ready))); const box = h('div.scroll',{'data-scroll':'goals'+tab}); b.append(box); if(tab==='chal') K.challenges(box); else story(box); } }); };
function missionRow(m,small){ const count = m.goal>1&&m.kind!=='pay'&&m.kind!=='gig', fr = LU.clamp(m.have/m.goal,0,1), can = m.kind==='pay'&&!m.done&&E().state.coins>=m.goal;
  return h('div.course.chal.mission',{class:(m.done?'done ':'')+(m.locked?'locked':'')},h('div',null,h('b',null,m.done&&ic('check',20),m.locked&&ic('lock',20),m.text),!m.done&&!small&&h('p',null,m.locked?'Finish the rest first.':m.hint),!m.done&&!m.locked&&count&&h('div.wait',null,h('span.meter',null,h('i',{style:`transform:scaleX(${fr})`})),h('b',null,LU.fmt(m.have)+' / '+LU.fmt(m.goal))),m.kind==='gig'&&!m.locked&&!m.done&&gig(m)),
    m.kind==='pay'&&!m.done&&h('div.buy',null,btn('Pay',{cls:'white'+(can?' pulse':''),k:'pay'+m.id,why:can?'':`You need ${LU.fmt(m.goal-E().state.coins)} more coins.`,fn:()=>{ if(act(ask(E().storyPay,m.id),'buy')) closePanel(); }}))); }
function gig(m){ const g = E().state.story.gig; if(!g) return null; return h('div.rounds',null,g.songs.map((e,i)=>h('div',{class:i<m.have?'won':i===m.have?'now':''},h('small',null,'Round '+(i+1)),h('b',null,LU.fmt(e.score)),h('span',null,'"'+e.title+'"'),h('small',null,i<m.have?'Won with '+K.genre(g.genres[i]).name:e.band)))); }
function story(box){ const i = ask(E().storyInfo), s = E().state, seenList = s.story.seen;
  if(!i.fin) put(box,[h('div.chap',null,h('small',null,`Chapter ${i.index+1} of ${i.total}`),h('b',null,i.chapter.title),h('p',null,i.chapter.blurb),h('span.dots',{'aria-hidden':'true'},T().chapters.map((c,k)=>h('i',{class:k<i.index?'on':k===i.index?'now':''})))),h('div.courses',null,i.missions.map(m=>missionRow(m)))]);
  else put(box,[h('div.chap',null,h('small',null,i.free?'Just playing':'Story finished'),h('b',null,i.free?'No story, no rules':'The light is on'),h('p',null,i.free?'This band plays for fun. Start a new band and choose Story to play the story.':'The charts go on for ever, and the other labels keep getting better. See how far you get.'))]);
  if(i.perks&&i.perks.length) put(box,[h('h3',null,'Friends'),h('div.perks',null,i.perks.map(p=>h('div.perk',null,h('b',null,T().perks[p].name),h('span',null,T().perks[p].text))))]);
  if(seenList.length) put(box,[h('h3',null,'Read again'),h('div.again',null,seenList.map(id=>{ const d = E().scene(id); return d&&h('button.tag',{onclick:()=>{ closePanel(true); play(d,()=>U.openGoals('story')); }},d.k==='intro'?(d.chapter+1)+'. '+d.title:d.k==='outro'?(d.chapter+1)+'. The end of it':d.title); }))]); }
// The line at the top of the screen
U.tracker = () => { const i = ask(E().storyInfo); if(!i||i.fin) return null; const l = i.missions.filter(m=>!m.done&&!m.locked), pay = l.find(m=>m.kind==='pay'&&E().state.coins>=m.goal), m = pay||l.find(x=>x.kind!=='pay')||l[0]; if(!m) return null;
  const n = i.missions.filter(x=>x.done).length; return {key:m.id+m.have+n+!!pay,text:m.kind==='gig'?`Round ${m.have+1}: beat ${LU.fmt(((E().state.story.gig||{songs:[]}).songs[m.have]||{}).score||0)}`:m.text,count:m.goal>1&&!['pay','gig','points','score','fans'].includes(m.kind)?`${m.have}/${m.goal}`:pay?'Ready to pay':'',done:n+'/'+i.missions.length,ready:!!pay}; };

// ---------- rival labels ----------
U.labelRows = box => { const l = ask(E().labelInfo), mine = E().state.charts[0]?E().state.charts[0].entries.filter(e=>e.mine):[]; if(!Array.isArray(l)) return;
  put(box,[h('p.note.left',null,'Every label opens better studios as time goes on, and its new songs get stronger. Keep up.'),h('div.list',null,h('div.lrow.mine',null,h('span.ldot',{style:'--c:#ff4f8b'}),h('span.lt',null,h('b',null,E().state.story.ch>0||E().state.story.fin?'Loud Upstairs Records':E().state.band),h('small',null,mine.length?`${mine.length} on this chart, best ${LU.fmt(mine[0].score)}`:'Nothing on this chart yet'))),
    l.sort((a,b)=>b.lead-a.lead||b.best-a.best).map(x=>h('div.lrow',{class:x.lead?'lead':''},h('span.ldot',{style:'--c:'+x.color}),h('span.lt',null,h('b',null,x.name),h('small',null,x.lead?'The one to beat right now':x.motto),h('small',null,x.songs?`${x.songs} on this chart, best ${LU.fmt(x.best)}`:'Nothing on this chart')),h('span.earn',null,h('b.studio',null,'Studio '+x.level),h('small',null,'Next in '+x.next+' min')))))]); };
U.labelDot = id => { const l = T().label(id); return l ? h('i.ldot.s',{title:l.name,style:'--c:'+l.color}) : null; };

// ---------- saved bands ----------
const ago = t => { const m = Math.round((Date.now()-t)/60000); return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':new Date(t).toLocaleDateString(); };
function openSave(id){ const o = LU.saves.data(id); if(!o) return U.toast('That save could not be read.','bad'); K.save(); const was = LU.saves.current, r = ask(E().load,o); if(!r||r.ok===false){ sfx('error'); return U.toast(r&&r.why||'That save could not be opened.','bad'); } LU.saves.use(id); K.begin(); U.toast('Welcome back, '+E().state.band+'!','good'); }
U.openSaves = from => { const back = from==='title'?null:K.openMenu; openPanel({id:'saves',section:'menu',title:'Saved bands',icon:item('record',44),cls:'wide tall',back,
  render(b,f){ const V = LU.saves, l = V.list, live = K.live(); b.classList.add('split'); if(!V.works) b.append(h('p.note',null,'This browser does not keep saves. Copy your save code from the menu before you leave.'));
    const box = h('div.scroll',{'data-scroll':'saves'}); b.append(box); if(!l.length) box.append(empty('No saved bands yet.'));
    put(box,l.map(x=>{ const now = live&&x.id===V.current; return h('div.course.save',{class:now?'done':''},h('div',null,h('b',null,x.band||'New band'),h('p',null,x.where||''),h('small',null,`${clock(x.time||0)} played, ${LU.fmt(x.songs||0)} ${x.songs===1?'song':'songs'}, saved ${ago(x.at)}`)),
      h('div.buy.two',null,now?h('span.tag',null,'Playing now'):btn('Load',{cls:'green',k:'ld'+x.id,aria:'Load '+x.band,fn:()=>openSave(x.id)}),btn('Delete',{cls:'small red',k:'rm'+x.id,aria:'Delete '+x.band,why:now?'You are playing this one. Load another band first.':'',fn:()=>sure(`Delete ${x.band}?`,'This saved band will be gone for good.','Delete',()=>{ V.remove(x.id); K.draw(); })}))); }));
    if(live) put(f,[btn('Save now',{cls:'mint',fn:()=>{ if(K.save()){ sfx('coin'); U.toast('Saved.','good'); K.draw(); } else U.toast('This browser would not keep the save. Copy your save code instead.','bad'); }}),btn('Save a copy',{cls:'white',why:V.full()?`There is room for ${V.max} bands. Delete one first.`:'',fn:()=>{ const id = V.copy(K.data()); if(id){ sfx('coin'); U.toast('Saved a copy. You keep playing the original.','good'); K.draw(); } }})]); } }); };

// ---------- bug reports ----------
let draft = ''; const newTicket = () => globalThis.crypto&&crypto.randomUUID ? crypto.randomUUID() : 'r'+Date.now()+'-'+Math.floor(Math.random()*1e9); let ticket = newTicket();   // the same report keeps its ticket, so trying again never sends it twice
const canSend = () => !!LU.config.inbox&&location.protocol==='file:';
function report(withSave){ const s = K.live()&&E().state, a = (()=>{ try{ return LU.audio._state(); }catch(e){ return null; } })(), errs = LU.errors||[], L = [];
  L.push('Loud Upstairs bug report','','### What happened',draft.trim()||'(nothing written)','','### Added by the game',`- Test build ${LU.config.build}, ${canSend()?'downloaded':'web'} version`,`- Browser: ${navigator.userAgent}`,`- Window: ${innerWidth} x ${innerHeight}, pixel ratio ${devicePixelRatio||1}`,`- Sound: ${a?a.ctx+', '+(a.style||'silent')+', recordings '+(LU.audio._bank?LU.audio._bank():'?'):'off'}`);
  if(s) L.push(`- Band: ${s.musicians.filter(m=>m.active).length} in the room, ${s.musicians.length} in all, fan level ${s.level}`,`- Story: ${s.story.fin?(s.story.free?'off':'finished'):'chapter '+(s.story.ch+1)+' ('+E().storyInfo().missions.map(m=>m.id+' '+m.have+'/'+m.goal).join(', ')+')'}`,`- Played: ${clock(s.time)}, ${s.stats.songs} songs, city ${s.city+1}`,`- Song in progress: ${s.song?s.song.genre+' / '+s.song.theme+', '+s.song.phase:'none'}`);
  L.push('','### Errors',errs.length?errs.map(e=>`- ${e.t} (${e.n}x) ${e.m}\n${e.s?'  '+e.s.split('\n').slice(0,4).join('\n  '):''}`).join('\n'):'None noticed'); if(withSave&&s) L.push('','### Save code',K.code()); return L.join('\n'); }
async function copy(t,field){ let ok = false; try{ await navigator.clipboard.writeText(t); ok = true; }catch(e){ if(field){ field.hidden = false; field.value = t; field.focus(); field.select(); try{ ok = document.execCommand('copy'); }catch(x){} } } return ok; }
U.openBug = from => { let save = true; openPanel({id:'bug',section:'menu',title:'Report a bug',icon:dot(46),cls:'wide bug',back:from==='title'?null:K.openMenu,
  render(b,f){ const t = h('textarea.field',{rows:'5',maxlength:'4000',placeholder:'What went wrong? What were you doing just before?','aria-label':'What went wrong',oninput:()=>draft = t.value}), out = h('textarea.field',{rows:'4',readonly:true,hidden:true,'aria-label':'Your report'}); t.value = draft;
    const tick = h('input',{type:'checkbox',onchange:()=>save = tick.checked}); tick.checked = save;
    put(b,[t,K.live()&&h('label.check',null,tick,h('span',null,'Add my saved band, so the problem can be repeated')),h('p.note',null,canSend()?'Send puts your report in a private inbox that only the maker of the game can read. You need no account.':'Copy the report or save it as a file, then send it to whoever gave you the game.'),h('p.note',null,'It holds your words, the build number, your browser and Windows version, how far you are and any errors the game noticed. Nothing is sent unless you press the button.'),out]);
    const need = fn => () => { if(!draft.trim()){ sfx('error'); U.toast('Write a line about what went wrong first.','bad'); t.focus(); return; } fn(); };
    let busy = false, sent = false; const send = canSend()&&btn('Send report',{cls:'big green',k:'send',fn:need(async()=>{ if(busy||sent) return; busy = true; const say = send.querySelector('span'); text(say,'Sending'); let code = 0;
      try{ const c = new AbortController(), k = setTimeout(()=>c.abort(),12000), r = await fetch(LU.config.inbox,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({id:ticket,build:LU.config.build,said:draft.trim(),report:report(save)}),signal:c.signal}); clearTimeout(k); code = r.status; }catch(e){}
      busy = false; if(code===200){ sent = true; draft = ''; ticket = newTicket(); sfx('coin'); text(say,'Sent'); t.disabled = true; U.toast('Sent. Thank you for helping fix the game.','good'); } else { sfx('error'); text(say,'Try again'); U.toast(code===429?'Too many reports right now. Wait a minute and try again.':'Could not send. Check your internet and try again, or save the report as a file.','bad'); } })}); if(send) f.append(send);
    put(f,[btn('Copy report',{cls:canSend()?'white':'big green',fn:need(async()=>{ const ok = await copy(report(save),out); sfx(ok?'coin':'tap'); U.toast(ok?'Copied. Paste it into a message.':'Select the text and copy it.',ok?'good':''); })}),
      btn('Save as a file',{cls:'white',fn:need(()=>{ const u = URL.createObjectURL(new Blob([report(save)],{type:'text/plain'})), a = h('a',{href:u,download:'loud-upstairs-bug.txt'}); document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),4000); })})]); } }); };
U._story = {play,theEnd,report};
})();
