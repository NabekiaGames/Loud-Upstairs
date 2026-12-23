// All sound: a small band that makes up its own tunes from rules, played with recordings of real instruments where a genre calls for them
// and with synths where the genre is made of synths. No tunes or performances are copied.
// Safe everywhere: if WebAudio is missing, every function quietly does nothing.
(function(){
const LU = globalThis.LU = globalThis.LU || {};
const clamp = (v,a,b) => v<a?a:v>b?b:v;
const mtof = m => 440*Math.pow(2,(m-69)/12);
const PARTS = ['drums','bass','guitar','keys','decks','horn','vocals','backing'];
const SCALES = { major:[0,2,4,5,7,9,11], minor:[0,2,3,5,7,8,10], dorian:[0,2,3,5,7,9,10], mixolydian:[0,2,4,5,7,9,10], phrygian:[0,1,3,5,7,8,10],
  harmonic:[0,2,3,5,7,8,11], majpent:[0,2,4,7,9], minpent:[0,3,5,7,10], blues:[0,3,5,6,7,10] };

// ================================================================ sample makers (plain maths, cached)
const cache = new Map(); let rate = 32000;
function buffer(key,make,rt){ const sampleRate = rt||rate; if(rt) key += '@'+rt; let b = cache.get(key); if(b){ cache.delete(key); cache.set(key,b); return b; }
  const data = make(sampleRate), chans = Array.isArray(data) ? data : [data];
  b = new AudioBuffer({length:chans[0].length,numberOfChannels:chans.length,sampleRate});
  chans.forEach((c,i)=>b.copyToChannel(c,i)); cache.set(key,b);
  if(cache.size>170) cache.delete(cache.keys().next().value);
  return b; }
const nz = (seed=>{ let s = seed; return () => { s = (s*1664525+1013904223)>>>0; return s/2147483648-1; }; })(77);
const normalise = (a,peak) => { let m = 0; for(const v of a) m = Math.max(m,Math.abs(v)); if(m) for(let i=0;i<a.length;i++) a[i] *= peak/m;
  const f = Math.min(400,a.length); for(let i=0;i<f;i++) a[a.length-1-i] *= i/f; return a; };
const sizzle = (sr,len,decay,hp,metal) => { const n = Math.floor(sr*len), a = new Float32Array(n), F = [3170,4230,5410,6190,7370,8110]; let y = 0, x0 = 0, z = 0, z0 = 0;
  for(let i=0;i<n;i++){ const t = i/sr; let x = nz()*(1-metal); if(metal){ let m = 0; for(const f of F) m += Math.sin(6.2832*f*t+3*Math.sin(6.2832*f*0.37*t)); x += m*metal*0.3; }
    y = hp*(y+x-x0); x0 = x; z = hp*(z+y-z0); z0 = y; a[i] = z*Math.exp(-t/decay); } return a; };
const kick = (f0,f1,drop,decay,click,drive) => sr => { const n = Math.floor(sr*Math.min(1.2,decay*5)), a = new Float32Array(n); let ph = 0;
  for(let i=0;i<n;i++){ const t = i/sr, f = f1+(f0-f1)*Math.exp(-t/drop); ph += 6.2832*f/sr; a[i] = Math.tanh(Math.sin(ph)*Math.exp(-t/decay)*drive)+nz()*click*Math.exp(-t/0.004); }
  return normalise(a,0.95); };
const snare = (f,tone,noise,td,nd,hp) => sr => { const n = Math.floor(sr*Math.max(td,nd)*5), a = new Float32Array(n); let x0 = 0, y = 0, lp = 0;
  for(let i=0;i<n;i++){ const t = i/sr, x = nz(); y = hp*(y+x-x0); x0 = x; lp += (y-lp)*0.62;
    a[i] = tone*(Math.sin(6.2832*f*t+2*Math.exp(-t/0.012))+0.5*Math.sin(6.2832*f*1.68*t))*Math.exp(-t/td)+noise*lp*Math.exp(-t/nd); } return normalise(a,0.85); };
const tom = f => sr => { const n = Math.floor(sr*0.5), a = new Float32Array(n); let ph = 0; for(let i=0;i<n;i++){ const t = i/sr; ph += 6.2832*f*(1+0.6*Math.exp(-t/0.03))/sr; a[i] = Math.sin(ph)*Math.exp(-t/0.13)+nz()*0.12*Math.exp(-t/0.01); } return normalise(a,0.85); };
const DRUM = {
  kRock:kick(170,52,0.028,0.13,0.35,1.8), kPunk:kick(190,60,0.02,0.09,0.5,2.2), kMetal:kick(230,55,0.012,0.08,0.95,2.4), kHouse:kick(210,48,0.032,0.17,0.2,2.2), kTechno:kick(260,44,0.03,0.2,0.3,3.4),
  k808:kick(130,41,0.05,0.24,0.08,1.4), kSoft:kick(110,50,0.03,0.12,0.06,1), kDnb:kick(240,58,0.02,0.1,0.5,2.4), kDoom:kick(130,40,0.04,0.22,0.3,2),
  sRock:snare(190,0.7,1,0.06,0.09,0.86), sFat:snare(165,0.9,0.9,0.09,0.12,0.8), sTight:snare(235,0.6,1,0.04,0.06,0.9), sDry:snare(210,0.8,0.7,0.05,0.05,0.88), sDoom:snare(150,1,0.8,0.12,0.2,0.75),
  sGate:snare(180,0.6,1.1,0.07,0.17,0.72), sLofi:snare(200,0.6,0.7,0.05,0.07,0.6), sBrush:sr=>normalise(sizzle(sr,0.32,0.07,0.75,0),0.5),
  clap:sr=>{ const n = Math.floor(sr*0.34), a = new Float32Array(n); let b1 = 0, b2 = 0; for(let i=0;i<n;i++){ const t = i/sr; let e = Math.exp(-Math.max(0,t-0.027)/0.06)*(t>=0.027?1:0); for(const o of [0,0.009,0.018]) if(t>=o&&t<o+0.009) e = Math.exp(-(t-o)/0.004); const x = nz()*e; b1 += (x-b1)*0.32; b2 += (b1-b2)*0.1; a[i] = b1-b2; } return normalise(a,0.8); },
  hat:sr=>normalise(sizzle(sr,0.11,0.022,0.72,0.35),0.6), hatO:sr=>normalise(sizzle(sr,0.55,0.13,0.72,0.35),0.6), hatDusty:sr=>{ const a = sizzle(sr,0.1,0.025,0.6,0.2); let l = 0; for(let i=0;i<a.length;i++){ l += (a[i]-l)*0.45; a[i] = l; } return normalise(a,0.55); },
  ride:sr=>{ const a = sizzle(sr,1.1,0.28,0.55,0.75), b = sizzle(sr,1.1,0.03,0.6,0.1); for(let i=0;i<a.length;i++) a[i] = a[i]*0.7+b[i]; return normalise(a,0.5); },
  crash:sr=>normalise(sizzle(sr,2.2,0.55,0.5,0.4),0.6), shaker:sr=>{ const n = Math.floor(sr*0.12), a = sizzle(sr,0.12,0.06,0.8,0); for(let i=0;i<n;i++) a[i] *= Math.min(1,i/(sr*0.025)); return normalise(a,0.45); },
  tamb:sr=>normalise(sizzle(sr,0.24,0.055,0.8,0.7),0.45), rim:sr=>{ const n = Math.floor(sr*0.09), a = new Float32Array(n); for(let i=0;i<n;i++){ const t = i/sr; a[i] = (Math.sin(6.2832*1720*t)+0.8*Math.sin(6.2832*820*t))*Math.exp(-t/0.011); } return normalise(a,0.6); },
  bell:sr=>{ const n = Math.floor(sr*0.3), a = new Float32Array(n); for(let i=0;i<n;i++){ const t = i/sr; a[i] = Math.tanh(2*(Math.sin(6.2832*562*t)+0.7*Math.sin(6.2832*845*t)))*Math.exp(-t/0.055); } return normalise(a,0.5); },
  tomH:tom(165), tomM:tom(120), tomL:tom(82), congaH:tom(290), congaL:tom(195),
  scratch:sr=>{ const n = Math.floor(sr*0.5), a = new Float32Array(n); let l = 0; for(let i=0;i<n;i++){ const t = i/sr, saw = ((t*210)%1)*2-1; const x = saw*0.6+nz()*0.7; l += (x-l)*0.5; a[i] = l*Math.sin(3.1416*i/n); } return normalise(a,0.7); },
  crackle:sr=>{ const n = Math.floor(sr*3.1), a = new Float32Array(n); let l = 0; for(let i=0;i<n;i++){ l += (nz()-l)*0.12; a[i] = l*0.05; } for(let k=0;k<44;k++){ const p = Math.floor((nz()+1)/2*(n-60)), g = 0.2+Math.abs(nz())*0.8; for(let i=0;i<40;i++) a[p+i] += nz()*g*Math.exp(-i/7); } return normalise(a,0.5); }
};
// Plucked string: a burst of noise in a loop that slowly loses its top end.
// Tuned by playing the finished sample a touch faster or slower.
const PLUCK = { clean:[0.55,0.996,1.7,0.18], steel:[0.8,0.9965,1.9,0.12], nylon:[0.3,0.995,1.4,0.25], banjo:[0.95,0.986,0.8,0.07], drive:[0.7,0.9975,2.4,0.15], upright:[0.16,0.992,1.2,0.3], ebass:[0.3,0.9965,1.8,0.2], pick:[0.6,0.995,1.4,0.1], mute:[0.45,0.93,0.35,0.15] };
const pluck = (type,midi) => sr => { const [bright,keep,len,pos] = PLUCK[type], N = Math.max(8,Math.round(sr/mtof(midi)-0.5)), n = Math.floor(sr*len), a = new Float32Array(n), d = new Float32Array(N), src = new Float32Array(N); let l = 0;
  for(let i=0;i<N;i++){ l += (nz()-l)*bright; src[i] = l; } const off = Math.max(1,Math.floor(N*pos)); let mean = 0; for(let i=0;i<N;i++){ d[i] = src[i]-src[(i+off)%N]; mean += d[i]/N; } for(let i=0;i<N;i++) d[i] -= mean;
  const fb = Math.pow(keep,Math.max(0.35,Math.min(2.2,110/mtof(midi)*1.2))); let p = 0;
  for(let i=0;i<n;i++){ const q = p+1===N?0:p+1, v = d[p]; a[i] = v; d[p] = fb*0.5*(v+d[q]); p = q; } return normalise(a,0.8); };
pluck.tune = midi => { const f = mtof(midi), N = Math.max(8,Math.round(rate/f-0.5)); return f/(rate/(N+0.5)); };
const struck = { // [partials as ratio, level, decay]
  piano:m=>{ const o = [], b = 0.0004; for(let k=1;k<=9;k++) o.push([k*Math.sqrt(1+b*k*k),Math.pow(0.62,k-1)*(k===7?0.4:1),1.5*Math.pow(2,(60-m)/24)/(1+0.32*(k-1))]); return o; },
  honky:m=>{ const o = struck.piano(m); return o.concat(o.slice(0,5).map(p=>[p[0]*1.007,p[1]*0.8,p[2]*0.8])); },
  vibes:()=>[[1,1,1.1],[4,0.22,0.35],[10,0.06,0.08]], glass:()=>[[1,1,0.9],[2.01,0.4,0.6],[3.98,0.3,0.3],[6.8,0.12,0.12]], marimba:()=>[[1,1,0.32],[3.93,0.3,0.07],[9.2,0.1,0.03]]
};
const strike = (type,midi) => sr => { const f = mtof(midi), n = Math.floor(sr*1.9), a = new Float32Array(n), knock = type==='piano'||type==='honky';
  if(type==='ep'){ for(let i=0;i<n;i++){ const t = i/sr; const m = 1.5*Math.exp(-t/0.35)*Math.sin(6.2832*f*t)+0.35*Math.exp(-t/0.05)*Math.sin(6.2832*f*14*t*(f<330?1:0.5)); a[i] = Math.sin(6.2832*f*t+m)*Math.exp(-t/0.85)*Math.min(1,t/0.003); } return normalise(a,0.7); }
  for(const [r,g,d] of struck[type](midi)){ const w = 6.2832*f*r/sr; if(f*r>sr*0.45) continue; for(let i=0;i<n;i++) a[i] += Math.sin(w*i+r)*g*Math.exp(-i/sr/d); }
  for(let i=0;i<n;i++){ const t = i/sr; a[i] = a[i]*Math.min(1,t/0.0025)+(knock?nz()*0.25*Math.exp(-t/0.008):0); } return normalise(a,0.7); };

// ================================================================ rig: one audio context with its buses
function makeRig(ctx){
  const rig = {ctx,waves:{},voices:0}, G = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  rig.G = G; rig.music = G(0.6); rig.sfx = G(0.8); rig.duck = G(1);
  const glue = ctx.createDynamicsCompressor(); glue.threshold.value = -14; glue.ratio.value = 3; glue.attack.value = 0.01; glue.release.value = 0.2; glue.knee.value = 10;
  const shine = ctx.createBiquadFilter(); shine.type = 'highshelf'; shine.frequency.value = 7000; shine.gain.value = 3; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -6; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12; lim.knee.value = 3;
  // Last safety net: a soft curve that cannot go past 0.95 whatever comes in
  const soft = ctx.createWaveShaper(), c = new Float32Array(2049); for(let i=0;i<2049;i++){ const x = (i/1024-1); c[i] = 0.95*Math.tanh(1.05*x)/Math.tanh(1.05)*0.98; } soft.curve = c;
  const trim = G(0.8); rig.music.connect(rig.duck); rig.duck.connect(glue); const dip = ctx.createBiquadFilter(), bite = ctx.createBiquadFilter(); dip.type = bite.type = 'peaking'; dip.frequency.value = 900; dip.Q.value = 0.7; dip.gain.value = -3.2; bite.frequency.value = 3200; bite.Q.value = 0.8; bite.gain.value = 2.2; glue.connect(dip); dip.connect(bite); bite.connect(shine); shine.connect(trim); rig.sfx.connect(trim); trim.connect(lim); lim.connect(soft); soft.connect(ctx.destination);
  // Reverb and echo are shared
const hall = (len,decay,damp,pre,early) => sr => [0,1].map(ch=>{ const n = Math.floor(sr*len), a = new Float32Array(n); let l = 0, l2 = 0; for(let i=Math.floor(pre*sr);i<n;i++){ const t = i/sr-pre, k = damp*Math.exp(-t*2.2)+0.05; l += (nz()-l)*k; l2 += (l-l2)*0.02; a[i] = (l-l2)*Math.exp(-t/decay)*Math.min(1,t/0.02)/Math.sqrt(k); }
    for(let e=0;e<early;e++){ const q = Math.floor(sr*(0.004+0.0046*e*(1+0.13*((e*7+ch*3)%5)))); if(q<n) a[q] += (e%2?-1:1)*0.9*Math.exp(-e*0.22); } let en = 0; for(const v of a) en += v*v; const g = 1.1/Math.sqrt(en); for(let i=0;i<n;i++) a[i] *= g; return a; });
  rig.rev = ctx.createConvolver(); rig.rev.normalize = false; rig.rev.buffer = buffer('hall',hall(2,0.42,0.6,0.018,7),ctx.sampleRate); rig.room = ctx.createConvolver(); rig.room.normalize = false; rig.room.buffer = buffer('room',hall(0.5,0.11,0.75,0.002,9),ctx.sampleRate); rig.room.connect(rig.music); // convolvers only accept the context's own rate
  const rg = G(0.8); rig.rev.connect(rg); rg.connect(rig.music);
  rig.sfxRev = G(0.16); rig.sfx.connect(rig.sfxRev); const sc = ctx.createConvolver(); sc.buffer = rig.rev.buffer; rig.sfxRev.connect(sc); sc.connect(trim);
  rig.echo = ctx.createDelay(1.5); rig.echoFb = G(0.32); const elp = ctx.createBiquadFilter(); elp.type = 'lowpass'; elp.frequency.value = 2600; rig.echo.connect(elp); elp.connect(rig.echoFb); rig.echoFb.connect(rig.echo); elp.connect(rig.music);
  rig.wave = (name,h) => rig.waves[name] || (rig.waves[name] = ctx.createPeriodicWave(new Float32Array(h.length+1),Float32Array.from([0,...h])));
  return rig; }
const WAVES = { organ:[1,0.8,0.55,0.35,0,0.25,0,0.3], reed:[0.6,1,0.75,0.6,0.42,0.3,0.24,0.18,0.12,0.1], hollow:[1,0,0.4,0,0.18,0,0.08], brass:[0.8,1,0.95,0.75,0.6,0.42,0.3,0.2,0.13,0.08] };
const shapes = {}; const shape = k => { if(!shapes[k]){ const c = new Float32Array(1025); for(let i=0;i<1025;i++){ const x = i/512-1; c[i] = Math.tanh(k*(x+0.06))-Math.tanh(k*0.06); } shapes[k] = c; } return shapes[k]; };

// Play a stored sample
function hit(rig,dest,t,key,make,g,o){ if(g<=0.001) return; const c = rig.ctx, s = c.createBufferSource(); s.buffer = buffer(key,make); const v = c.createGain(); v.gain.setValueAtTime(g,t); o = o||{};
  s.playbackRate.value = o.rate||1; if(o.dur){ v.gain.setValueAtTime(g,t+o.dur); v.gain.setTargetAtTime(0,t+o.dur,o.rel||0.04); }
  if(o.bend){ s.playbackRate.setValueAtTime((o.rate||1)*0.94,t); s.playbackRate.linearRampToValueAtTime(o.rate||1,t+0.09); }
  s.connect(v); v.connect(dest); s.start(t); if(o.dur) s.stop(t+o.dur+(o.rel||0.04)*7); return s; }
let drumHit = (rig,dest,t,name,g,rt) => hit(rig,dest,t,'d:'+name,DRUM[name],g,{rate:rt||1});
// Strings and struck notes are made every third semitone and stretched to fit
function note(rig,dest,t,dur,midi,type,g,o){ const base = Math.round(midi/3)*3, isP = !!PLUCK[type], r = Math.pow(2,(midi-base)/12)*(isP?pluck.tune(base):1);
  hit(rig,dest,t,type+base,isP?pluck(type,base):strike(type,base),g,{rate:r,dur:Math.max(0.03,dur),rel:(o&&o.rel)||0.05,bend:o&&o.bend}); }
// Oscillator note with filter sweep
function tone(rig,dest,t,dur,midi,o){ const c = rig.ctx, f = mtof(midi), n = o.n||1, a = o.a||0.005, r = o.r||0.08, end = t+dur+r*6, v = c.createGain();
  let head = v; if(o.f){ const q = c.createBiquadFilter(); q.type = o.ft||'lowpass'; q.Q.value = o.q||0.7; const lo = Math.min(15000,o.f+f*(o.kt||0)), hi = Math.min(15000,lo*(o.fe||1));
    if(o.fe){ q.frequency.setValueAtTime(o.fs?lo:hi,t); if(o.fs) q.frequency.linearRampToValueAtTime(hi,t+o.fs); q.frequency.setTargetAtTime(lo,t+(o.fs||0),o.fd||0.1); } else q.frequency.value = lo; q.connect(v); head = q; }
  const lvl = o.g/Math.sqrt(n), sus = lvl*(o.s===undefined?1:o.s); v.gain.setValueAtTime(0,t); v.gain.linearRampToValueAtTime(lvl,t+a); if(o.s!==undefined) v.gain.setTargetAtTime(sus,t+a,o.d||0.12);
  v.gain.setTargetAtTime(0,Math.max(t+a+0.005,t+dur),r); v.connect(dest); let lfo;
  if(o.vib&&dur>0.18){ lfo = c.createOscillator(); lfo.frequency.value = o.vr||5.4; const lg = c.createGain(); lg.gain.setValueAtTime(0,t); lg.gain.linearRampToValueAtTime(o.vib,t+Math.min(0.5,dur)); lfo.connect(lg); lfo.start(t); lfo.stop(end); lfo._g = lg; }
  for(let i=0;i<n;i++){ const s = c.createOscillator(); if(WAVES[o.w]) s.setPeriodicWave(rig.wave(o.w,WAVES[o.w])); else s.type = o.w||'sawtooth';
    s.detune.value = n>1 ? (i/(n-1)-0.5)*2*(o.det||8) : 0; if(o.from){ s.frequency.setValueAtTime(mtof(o.from),t); s.frequency.setTargetAtTime(f,t,o.gl||0.03); } else if(o.fall){ s.frequency.setValueAtTime(f,t); s.frequency.setValueAtTime(f,t+dur*0.4); s.frequency.linearRampToValueAtTime(f*o.fall,t+dur+r); } else s.frequency.value = f;
    if(lfo) lfo._g.connect(s.detune); s.connect(head); s.start(t); s.stop(end); }
  if(o.sub){ const s = c.createOscillator(), sg = c.createGain(); s.frequency.value = f/(o.subo||2); sg.gain.value = o.sub; s.connect(sg); sg.connect(v); s.start(t); s.stop(end); } }
// A wordless singer: buzz through three mouth-shaped filters
const VOWEL = {a:[760,1220,2600],e:[510,1750,2550],i:[330,2150,2900],o:[470,880,2550],u:[350,760,2400]};
const VOICE = { sing:{g:1,vib:26,br:1,a:0.03}, soft:{g:0.95,vib:18,br:0.6,a:0.05}, croon:{g:1.05,vib:38,br:0.7,a:0.05,gl:0.05}, shout:{g:0.85,vib:8,br:1.4,a:0.012}, gruff:{g:0.8,vib:6,br:1.1,a:0.02,oct:-12,grit:1}, rap:{g:1,vib:0,br:1,a:0.008,fall:0.88}, robot:{g:0.9,vib:0,br:1.5,a:0.01,sq:1}, soul:{g:1.1,vib:42,br:1,a:0.035,gl:0.06} };
function sing(rig,dest,t,dur,midi,sty,g,vowel,from){ const c = rig.ctx, p = VOICE[sty]||VOICE.sing, f = mtof(midi+(p.oct||0)), F = VOWEL[vowel]||VOWEL.a, out = c.createGain(), r = 0.045, end = t+dur+r*6, a = p.a;
  g *= p.g; out.gain.setValueAtTime(0,t); out.gain.linearRampToValueAtTime(g,t+a); out.gain.setTargetAtTime(g*0.78,t+a,0.15); out.gain.setTargetAtTime(0,Math.max(t+a+0.01,t+dur),r);
  const mix = c.createGain(); mix.gain.value = 1;
  F.forEach((h,i)=>{ const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = [5,8,9][i]; b.frequency.setValueAtTime(h*0.72,t); b.frequency.setTargetAtTime(h,t,0.035); const bg = c.createGain(); bg.gain.value = [1.5,0.95*p.br,0.4*p.br][i]; mix.connect(b); b.connect(bg); bg.connect(out); });
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; const lg = c.createGain(); lg.gain.value = 0.3; mix.connect(lp); lp.connect(lg); lg.connect(out);
  let vib; if(p.vib&&dur>0.22){ vib = c.createOscillator(); vib.frequency.value = 5.3; const vg = c.createGain(); vg.gain.setValueAtTime(0,t+0.12); vg.gain.linearRampToValueAtTime(p.vib,t+Math.min(0.6,dur)); vib.connect(vg); vib.start(t); vib.stop(end); vib._g = vg; }
  for(const [w,d,l] of p.grit ? [['sawtooth',0,0.5],['square',-1190,0.35]] : [[p.sq?'square':'sawtooth',-4,0.5],['triangle',5,0.45]]){ const s = c.createOscillator(), sg = c.createGain(); s.type = w; s.detune.value = d; sg.gain.value = l;
    if(p.fall){ s.frequency.setValueAtTime(f*1.05,t); s.frequency.linearRampToValueAtTime(f*p.fall,t+dur+r); } else if(from){ s.frequency.setValueAtTime(mtof(from+(p.oct||0)),t); s.frequency.setTargetAtTime(f,t,p.gl||0.02); } else { s.frequency.setValueAtTime(f*0.965,t); s.frequency.setTargetAtTime(f,t,0.025); }
    if(vib) vib._g.connect(s.detune); s.connect(sg); sg.connect(mix); s.start(t); s.stop(end); }
  out.connect(dest); }

// ================================================================ arrangements
// Drum rows: k kick, s snare, c clap, h hat, o open hat, r ride, x shaker, a tambourine, m rim, b cowbell, t/M/T toms, g/G congas, z brush. X loud, x normal, o quiet.
// Chord rows: x starts a chord, - holds it, s short stab, m muted. Bass rows: scale steps of the chord, 8 octave, a leads to the next chord. Tunes: x starts a note, - holds.
const D16 = {k:'x.......x.......',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'};
const DEF = { steps:16, spb:4, sw:8, vol:1, rev:0.2, echo:0.05, prog:['I vi IV V'], chorus:['IV V I vi'], fill:'rock', crash:1,
  kit:{k:'kRock',s:'sRock',h:'hat',o:'hatO'}, drums:{A:[D16],B:[D16]},
  bass:{v:'ebass',p:['1.......1...5...']}, guitar:{v:'clean',type:'strum',p:['x---..x-x---..x-']}, keys:{v:'piano',p:['x-------x-------']},
  decks:{v:'scratch',p:['........x.x.....','................']}, horn:{v:'trumpet',p:['..........s..s..','................']},
  vocals:{v:'sing',cells:['x---x-x-x-----..','x-x-x---x---....','..x-x-x-x---x---'],lo:57,hi:73}, backing:{p:['x-------x-------']}, hook:{part:'keys',v:'vibes',cells:['....x-x-x---....'],lo:67,hi:84} };
const S = {
rock:{ rev:0.2, prog:['I I bVII IV','I bVII IV I'], chorus:['vi IV I V','IV I bVII I'],
  drums:{A:[{k:'x.......x.x.....',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},{k:'x..x....x.x.....',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'}],B:[{k:'x.x...x.x.x...x.',s:'....X.......X...',o:'x...x...x...x...'}]},
  bass:{v:'pick',p:['1.1.1.1.1.1.1.5.','1.1.1.8.1.1.5.a.']}, guitar:{v:'drive',fx:'crunch',type:'power',p:['x--x--x-x-----m.','x-----x-..x-x-m.']}, keys:{v:'organ',p:['x---------------']},
  vocals:{v:'shout',cells:['..x-x-x-x---x-..','x---x-x---x-....','x-x-x-x-x-----..'],lo:57,hi:71}, backing:{p:['x-------x---x---']}, hook:{part:'guitar',v:'drive',fx:'lead',cells:['x-x-x---x-x-x---','x---..x-x-x-x---'],lo:64,hi:83} },
pop:{ rev:0.24, echo:0.12, prog:['I V vi IV','vi IV I V'], chorus:['IV V vi I','IV I V vi'], kit:{k:'kHouse',s:'sTight',c:'clap',h:'hat',o:'hatO'},
  drums:{A:[{k:'x.....x.x.......',c:'....x.......x...',h:'x.x.x.x.x.x.x.xx'}],B:[{k:'x...x...x...x...',c:'....x.......x...',s:'....x.......x..o',h:'x.xxx.xxx.xxx.xx',o:'..x...x...x...x.'}]},
  bass:{v:'synth',p:['1..1..1.1..1..5.','1...1.1...1.5.8.']}, guitar:{v:'clean',type:'top',p:['..s...s...s...s.']}, keys:{v:'piano',p:['x--x--x-x--x--x-','x-----x---x-----']},
  vocals:{v:'soft',cells:['x-x-x-x---x-x---','..x-x-x-x-x-x---','x---x-x-x-----..'],lo:60,hi:76}, backing:{p:['x-------..x-x---']}, hook:{part:'keys',v:'glass',cells:['x.x...x.x...x...','..x.x...x.x.x...'],lo:72,hi:91} },
punk:{ rev:0.1, echo:0, prog:['I IV V IV','I V IV V'], chorus:['I V vi IV','IV V I I'], kit:{k:'kPunk',s:'sTight',h:'hat',o:'hatO'},
  drums:{A:[{k:'x.....x.x.......',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'}],B:[{k:'x...x...x...x...',s:'..X...X...X...X.',o:'x...x...x...x...'}]},
  bass:{v:'pick',p:['1.1.1.1.1.1.1.1.']}, guitar:{v:'drive',fx:'dist',type:'power',p:['x.x.x.x.x.x.x.x.','x-x-x-x-x-x-x-m.']}, horn:{v:'trombone',p:['x---..s.x---....']},
  vocals:{v:'shout',cells:['x-x-x-x-x---....','x-x-x-x-x-x-x---'],lo:59,hi:69,flat:1}, backing:{p:['........x-..x-..'],shout:1}, hook:{part:'guitar',v:'drive',fx:'lead',cells:['x-x-x-x-x-x-x-x-'],lo:64,hi:78} },
country:{ rev:0.18, prog:['I I IV I','I IV V I'], chorus:['IV I V I','IV V I vi'], kit:{k:'kSoft',s:'sBrush',h:'hat',m:'rim'},
  drums:{A:[{k:'x.......x.......',m:'....x.......x...',h:'x.x.x.x.x.x.x.x.'}],B:[{k:'x.......x.......',s:'..o.x.oo..o.x.oo',m:'....x.......x...'}]},
  bass:{v:'upright',p:['1.......5.......','1.......5.....a.']}, guitar:{v:'steel',type:'strum',p:['b...x-x-b...x-x-','b...x---b...x-x-']}, keys:{v:'honky',p:['....s.......s...','..............s.']},
  vocals:{v:'sing',cells:['..x-x-x-x---x---','x---x-x-x-----..','x-x-x---x-------'],lo:57,hi:71}, backing:{p:['........x-------']}, hook:{part:'guitar',v:'steel',bend:1,cells:['x-x-x-x-x---x---','..x-x-x-x-x-x---'],lo:62,hi:81}, scaleLead:'majpent' },
hiphop:{ sw:16, rev:0.14, prog:['i i bVI V7','i bVI i bVII'], chorus:['i bVI iv V7'], fill:'light', kit:{k:'k808',s:'sFat',c:'clap',h:'hat',o:'hatO'},
  drums:{A:[{k:'x..x..x...x.....',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},{k:'x.....x...xx....',s:'....x.......x..o',h:'x.xxx.x.x.x.xxx.'}],B:[{k:'x..x..x...x..x..',s:'....X.......X...',c:'....x.......x...',h:'x.x.x.xxx.x.x.x.',o:'..............x.'}]},
  bass:{v:'sub',p:['1-----1---5-....','1-------..1-8-..']}, keys:{v:'ep',p:['x-------..s.....','x---..x---......']}, decks:{v:'scratch',p:['............x.xx','......x.x...x...']}, guitar:{v:'nylon',type:'arp',p:['x..x..x...x.x...']},
  vocals:{v:'rap',cells:['x.xxx.x.x.xxx.x.','xxx.x.xxx.x.x...','x.x.xxx.x.xxx.xx'],lo:50,hi:57,flat:1}, backing:{p:['............x-..'],shout:1}, hook:{part:'keys',v:'glass',cells:['x..x..x...x.....'],lo:69,hi:83} },
blues:{ steps:12, spb:3, rev:0.2, prog:['I7 IV7 I7 I7','I7 I7 I7 I7'], chorus:['IV7 IV7 I7 I7','V7 IV7 I7 V7'], long:1, fill:'light', kit:{k:'kSoft',s:'sDry',h:'hat',r:'ride'},
  drums:{A:[{k:'x.....x.....',s:'...x.....x..',h:'x.xx.xx.xx.x'}],B:[{k:'x....xx.....',s:'...X.....X..',r:'x.xx.xx.xx.x'}]},
  bass:{v:'ebass',p:['1.13.35.56.6','1.13.35.5a.a']}, guitar:{v:'clean',fx:'warm',type:'top',p:['...s.....s..','..x--.......']}, keys:{v:'piano',p:['..s..s..s..s','x--..s..x--.']}, horn:{v:'sax',p:['.....x------','............']},
  vocals:{v:'soul',cells:['x--x-xx-----','..xx-xx-----','x-xx--......'],lo:55,hi:69}, backing:{p:['x-----------']}, hook:{part:'guitar',v:'drive',fx:'lead',bend:1,cells:['xxxx--x-xx--','..xx-xx-----','x-xx-xx--xxx'],lo:60,hi:79} },
disco:{ rev:0.2, prog:['i7 IV7 i7 IV7','i7 bVII bVI V7'], chorus:['bVI bVII i7 i7','iv7 bVII bIII bVI'], kit:{k:'kHouse',s:'sDry',c:'clap',h:'hat',o:'hatO',a:'tamb'},
  drums:{A:[{k:'x...x...x...x...',s:'....x.......x...',o:'..x...x...x...x.',h:'x..xx..xx..xx..x'}],B:[{k:'x...x...x...x...',s:'....x.......x.oo',c:'....x.......x...',o:'..x...x...x...x.',a:'x.xxx.xxx.xxx.xx'}]},
  bass:{v:'ebass',p:['1.8.1.8.1.8.1.8.','1.881.8.1.885.a.']}, guitar:{v:'mute',type:'top',fx:'wah',p:['s.sss.ss..sss.s.','..ss..ss..ss.sss']}, horn:{v:'trumpet',p:['......s..s......','x---......s.s.s.']}, keys:{v:'strings',p:['x---------------'],hi:1},
  vocals:{v:'soul',cells:['x-x-x---x-x-x---','..x-x-x-x---....'],lo:60,hi:76}, backing:{p:['..s.s.....s.s...']}, hook:{part:'keys',v:'strings',cells:['x-xxx-x-x---x---','x-----x-x-x-x---'],lo:72,hi:88} },
ska:{ rev:0.14, prog:['I vi IV V','I IV I V'], chorus:['IV V I vi','ii V I I'], kit:{k:'kRock',s:'sTight',h:'hat',m:'rim',o:'hatO'},
  drums:{A:[{k:'x.......x.......',s:'....x.......x...',h:'..x...x...x...x.'}],B:[{k:'x...x...x...x...',s:'....x.......x...',o:'..x...x...x...x.'}]},
  bass:{v:'ebass',p:['1...3...5...6...','8...5...3...a...']}, guitar:{v:'clean',type:'top',p:['..s...s...s...s.']}, keys:{v:'organ',p:['..s...s...s...ss']}, horn:{v:'section',p:['................','s..s..s.....s...']},
  vocals:{v:'shout',cells:['x-x-x-x-x---....','..x-x-x-x-x-x---'],lo:58,hi:72}, backing:{p:['............s.s.'],shout:1}, hook:{part:'horn',v:'section',cells:['x-x-..x-x-..x---','x-..x-x-x-x-x---','x---x-x-..x-x---'],lo:62,hi:78} },
funk:{ sw:16, rev:0.1, echo:0.03, prog:['i9 i9 i9 IV9','i9 IV9 i9 IV9'], chorus:['bVII bVI i9 i9','iv9 iv9 i9 V7'], fill:'light', kit:{k:'kPunk',s:'sDry',h:'hat',o:'hatO',b:'bell'},
  drums:{A:[{k:'x..x......x..x..',s:'....X..o.o..X..o',h:'x.x.x.x.x.x.x.x.'},{k:'x.x.....x.x..x..',s:'....X..o.o..X...',h:'xxxxxxxxxxxxxx..',o:'..............x.'}],B:[{k:'x..x..x...x..x..',s:'....X..o.o..X..o',h:'xxxxxxxxxxxxxxxx',b:'x...x...x...x...'}]},
  bass:{v:'slap',p:['1..8..1...7.8.5.','1.18..7.5...1.7a']}, guitar:{v:'mute',type:'top',fx:'wah',p:['..ss.sm...ss.sms','s.mssm.ss.mssm.s']}, keys:{v:'clav',p:['s..s.s....s..s..','..s..s.ss....s..']}, horn:{v:'section',p:['................','s..s......s.x---']},
  vocals:{v:'shout',cells:['x.x-....x.x-x-..','..x-x.x-....x---'],lo:57,hi:69}, backing:{p:['....s.......s...']}, hook:{part:'horn',v:'section',cells:['x.x..x..x.......','..x.x.x-..x.x---'],lo:62,hi:78}, scaleLead:'minpent' },
metal:{ rev:0.12, echo:0.03, prog:['i i bVI bVII','i bII i bVII'], chorus:['bVI bVII i i','iv bVI i bVII'], kit:{k:'kMetal',s:'sFat',h:'hat',o:'hatO',r:'ride'},
  drums:{A:[{k:'xxx.xxx.xxx.xxx.',s:'....X.......X...',h:'x...x...x...x...'}],B:[{k:'xxxxxxxxxxxxxxxx',s:'....X.......X...',r:'x...x...x...x...'},{k:'x.xxx.xxx.xxx.xx',s:'....X.......X...',o:'x...x...x...x...'}]},
  bass:{v:'pick',p:['111.111.111.1115','1.111.111.111.5a']}, guitar:{v:'drive',fx:'metal',type:'power',p:['mmx-mmx-mmx-x-x-','mmmmx-mmmmx-mmx-','x-------mmm.mmm.']}, keys:{v:'strings',p:['x---------------']},
  vocals:{v:'gruff',cells:['x---x-x-x---....','x-x-x---x-x-x---'],lo:55,hi:67,flat:1}, backing:{p:['x-------x-------']}, hook:{part:'guitar',v:'drive',fx:'lead',cells:['xxxxxxxxxxxxxxxx','x-xxx-xxx-xxx-xx'],lo:64,hi:88}, scaleLead:'harmonic' },
reggae:{ sw:16, rev:0.26, echo:0.3, prog:['i iv i iv','i bVII bVI bVII'], chorus:['bVI bVII i i','bIII bVII iv i'], fill:'light', crash:0, kit:{k:'kSoft',s:'rim',h:'hat',o:'hatO',m:'rim'},
  drums:{A:[{k:'........X.......',s:'........x.......',h:'x.x.x.x.x.x.x.x.'}],B:[{k:'x.......X.......',s:'........x....o..',h:'x.xxx.x.x.xxx.x.',o:'......x.........'}]},
  bass:{v:'dub',p:['1---1-3-5---....','..1-1---5-3-1---','1-----8-5---3-..']}, guitar:{v:'clean',type:'top',p:['....s.......s...','....s.......s.s.']}, keys:{v:'organ',p:['..s...s...s...s.','..ss..s...ss..s.']}, horn:{v:'trombone',p:['................','x-x-x---........']},
  vocals:{v:'croon',cells:['x-x-x---....x-x-','..x-x-x-x-------'],lo:55,hi:70}, backing:{p:['....x---....x---']}, hook:{part:'horn',v:'trombone',cells:['..x-x-x-x-------','x---x-x-x---....'],lo:57,hi:72} },
house:{ sw:16, rev:0.22, echo:0.2, prog:['i7 i7 iv7 iv7','bVI7M i7 bVI7M bVII'], chorus:['iv7 bVII i7 bVI7M'], fill:'elec', kit:{k:'kHouse',s:'sTight',c:'clap',h:'hat',o:'hatO',x:'shaker'},
  drums:{A:[{k:'X...X...X...X...',c:'....x.......x...',o:'..x...x...x...x.',x:'xxxxxxxxxxxxxxxx'}],B:[{k:'X...X...X...X...',c:'....x.......x..x',o:'..x...x...x...x.',h:'x.xxx.xxx.xxx.xx',x:'xxxxxxxxxxxxxxxx'}]},
  bass:{v:'synth',p:['..1...1...1..11.','..1..1..8.1...7.']}, keys:{v:'stab',p:['x--x--x--x--x-..','...x--x....x--x.']}, decks:{v:'pluck',type:'arp',p:['x.xx.xx.x.xx.x.x']}, guitar:{v:'mute',type:'top',p:['..s..s....s..s..']},
  vocals:{v:'soul',cells:['x-..x-..x-x-x---','..x-x---........'],lo:60,hi:75}, backing:{p:['x---------------']}, hook:{part:'keys',v:'piano',cells:['x..x..x...x..x..'],lo:67,hi:84} },
swing:{ rev:0.22, prog:['I6 vi7 ii7 V7','I6 I7 IV6 V7'], chorus:['iii7 VI7 ii7 V7','IV6 #IVo I6 VI7','ii7 V7 I6 I6'], fill:'light', crash:0, kit:{k:'kSoft',s:'sBrush',r:'ride',h:'hat'},
  drums:{A:[{k:'o.......o.......',r:'x...x.x.x...x.x.',h:'....x.......x...',s:'......o.......o.'}],B:[{k:'o...o...o...o...',r:'X...x.x.X...x.x.',h:'....x.......x...',s:'....x.......x.o.'}]},
  bass:{v:'upright',p:['1...3...5...a...','1...2...3...a...','8...5...3...a...'],walk:1}, guitar:{v:'nylon',type:'top',p:['s...s...s...s...']}, keys:{v:'piano',p:['......s.......s.','s.....s.........','..s.......s.....']}, horn:{v:'section',p:['................','......s.x---....']},
  vocals:{v:'croon',cells:['x---..x-x---....','..x-x---x-------','x-..x-..x---....'],lo:55,hi:70}, backing:{p:['x-------....s.s.']}, hook:{part:'horn',v:'sax',cells:['x-xxx-x-x---..x-','..x-x-xxx-x-x---','x---..x-..x-x---'],lo:60,hi:80} },
synthpop:{ rev:0.26, echo:0.24, prog:['i bVI bIII bVII','i i bVI bVII'], chorus:['bVI bVII i bIII','iv bVI bIII bVII'], fill:'tom', kit:{k:'kHouse',s:'sGate',h:'hat',o:'hatO',c:'clap'},
  drums:{A:[{k:'x...x...x...x...',s:'....x.......x...',h:'..x...x...x...x.'}],B:[{k:'x...x...x...x...',s:'....X.......X...',c:'....x.......x...',h:'x.x.x.x.x.x.x.x.'}]},
  bass:{v:'saw',p:['1.1.8.1.1.1.8.1.','1.118.1.1.118.8.']}, keys:{v:'pad',p:['x---------------']}, decks:{v:'square',type:'arp',p:['x.x.x.x.x.x.x.x.','xxx.xxx.xxx.xxx.']}, guitar:{v:'clean',type:'arp',p:['x..x..x..x..x...']},
  vocals:{v:'robot',cells:['x---x---x-x-x---','x-x-x-----x-x---'],lo:55,hi:70}, backing:{p:['x-------x-------']}, hook:{part:'keys',v:'lead',cells:['x---x-x-x---x-x-','x-----x-x-------'],lo:69,hi:86} },
surf:{ rev:0.5, prog:['i i iv i','i bVII bVI V'], chorus:['iv i V i','bVI V i i'], fill:'tom', kit:{k:'kRock',s:'sRock',h:'hat',o:'hatO',r:'ride',t:'tomM'},
  drums:{A:[{k:'x...x...x...x...',s:'....x.x.....x...',r:'x.x.x.x.x.x.x.x.'}],B:[{k:'x.....x.x.....x.',s:'....x.x.....x.xx',r:'x.x.x.x.x.x.x.x.',t:'x.x.....x.x.....'}]},
  bass:{v:'pick',p:['1.1.5.1.1.1.5.a.']}, guitar:{v:'clean',fx:'surf',type:'strum',p:['x---..x-..x-x---']}, keys:{v:'organ',p:['..s...s...s...s.']},
  vocals:{v:'soft',cells:['x-----x-x-------','x-------x---x---'],lo:60,hi:74}, backing:{p:['x---------------']}, hook:{part:'guitar',v:'clean',fx:'surf',trem:1,always:1,cells:['x---x-x-x---x---','x-------x-x-x-x-','x-x-x-x-x-------'],lo:55,hi:76} },
soul:{ sw:16, rev:0.26, prog:['I7M vi7 ii7 V7','I7M IV7M iii7 vi7'], chorus:['IV7M V7 iii7 vi7','ii7 V7 I7M IV7M'], fill:'light', crash:0, kit:{k:'kSoft',s:'sDry',h:'hat',o:'hatO',a:'tamb'},
  drums:{A:[{k:'x......x..x.....',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'}],B:[{k:'x......x..x..x..',s:'....x..o....x...',h:'xxx.xxx.xxx.xxx.',a:'....x.......x...'}]},
  bass:{v:'ebass',p:['1-----.51-..5-a.','1--1..3-5---6-a-']}, guitar:{v:'clean',type:'top',p:['....s..s....s...','..............ss']}, keys:{v:'ep',p:['x-------x---..s.','x-----x-..x-----']}, horn:{v:'section',p:['x-------........']},
  vocals:{v:'soul',cells:['x--xx-x-x-----..','..x-xxx-x---x-x-','x-----xxx-------'],lo:58,hi:75}, backing:{p:['x-------..x-x---']}, hook:{part:'keys',v:'ep',cells:['......xxx-x-x---'],lo:67,hi:84} },
techno:{ rev:0.2, echo:0.25, prog:['i5 i5 i5 bII5','i5 i5 i5 i5'], chorus:['i5 bII5 i5 bVII5'], fill:'elec', kit:{k:'kTechno',s:'sTight',c:'clap',h:'hat',o:'hatO',r:'ride',m:'rim'},
  drums:{A:[{k:'X...X...X...X...',o:'..x...x...x...x.',h:'x.x.x.x.x.x.x.x.'}],B:[{k:'X...X...X...X...',c:'....x.......x...',o:'..x...x...x...x.',r:'x.x.x.x.x.x.x.x.',m:'...x..x....x..x.'}]},
  bass:{v:'rumble',p:['..11..11..11..11','.111.111.111.111']}, keys:{v:'dark',p:['......s.........','x-......x-......']}, decks:{v:'acid',type:'arp',p:['x.xxx.x.xx.xx.xx','xx.xx.xxx.x.xxx.']},
  vocals:{v:'robot',cells:['x-......x-......','....x-x-........'],lo:48,hi:56,flat:1}, backing:{p:['x---------------']}, hook:{part:'keys',v:'dark',cells:['x..x..x..x..x...'],lo:60,hi:73} },
bluegrass:{ rev:0.16, prog:['I I IV I','I IV I V'], chorus:['IV I I V','IV IV I V'], kit:{k:'kSoft',s:'sBrush',m:'rim',z:'sBrush'}, crash:0, fill:'none',
  drums:{A:[{k:'x.......x.......',z:'oox.oox.oox.oox.'}],B:[{k:'x...x...x...x...',z:'ooxxooxxooxxooxx'}]},
  bass:{v:'upright',p:['1...5...1...5...','1...5...1.2.3.a.']}, guitar:{v:'banjo',type:'arp',p:['xxxxxxxxxxxxxxxx','x.xxxxxxx.xxxxxx']}, keys:{v:'steel',p:['..s...s...s...s.']},
  vocals:{v:'sing',cells:['x-x-x-x-x---x---','x---x-x-x-------'],lo:60,hi:76}, backing:{p:['........x-------']}, hook:{part:'guitar',v:'steel',always:1,cells:['xxxxx-xxxxxxx---','x-xxx-xxx-xxx---'],lo:67,hi:86} },
salsa:{ rev:0.16, prog:['i iv V7 i','i i iv V7'], chorus:['iv V7 i i','i bVII bVI V7'], fill:'latin', crash:0, kit:{k:'kSoft',g:'congaH',G:'congaL',b:'bell',m:'rim',x:'shaker',t:'tomH'},
  drums:{A:[{m:'..x.x...x..x..x.',g:'..x...xx..x...xx',G:'x.......x...x...',x:'x.xxx.xxx.xxx.xx'}],B:[{m:'..x.x...x..x..x.',g:'..xx..xx..xx..xx',G:'x...x...x...x...',b:'x...x.x.x...x.x.',k:'x.......x.......'}]},
  bass:{v:'upright',p:['......5.....8...','1.....5.....8...']}, guitar:{v:'nylon',type:'top',p:['s..s..s...s.s...']}, keys:{v:'montuno',p:['x.xx.x.xx.xx.x.x','.x.xx.x.xx.x.xx.']}, horn:{v:'section',p:['................','s..s..x-----....']},
  vocals:{v:'sing',cells:['..x-x-x---x-x---','x-x---x-x---....'],lo:59,hi:74}, backing:{p:['........s..s..s.']}, hook:{part:'horn',v:'section',cells:['x..x..x-..x-x---','..x-x-..x-x-x-x-','x-----x-x-x-....'],lo:62,hi:79} },
lofi:{ sw:16, rev:0.22, echo:0.12, vol:1, prog:['ii9 V9 I7M vi9','I7M vi9 ii9 V9'], chorus:['IV7M iii7 vi9 ii9'], fill:'none', crash:0, soft:1, kit:{k:'k808',s:'sLofi',h:'hatDusty',m:'rim'},
  drums:{A:[{k:'x......x..x.....',s:'....x.......x...',h:'x.x.x.xxx.x.x.x.'},{k:'x.........x..x..',s:'....x.......x..o',h:'x.x.x.x.x.xxx.x.'}],B:[{k:'x..x...x..x.....',s:'....x.......x...',h:'x.x.x.xxx.x.x.x.',m:'.......x.....x..'}]},
  bass:{v:'round',p:['1-----..1---5---','1-----5-..3-a---']}, keys:{v:'ep',p:['x-------..x-----','x---------......']}, guitar:{v:'nylon',type:'arp',p:['....x..x..x.....','..x...x...x...x.']}, decks:{v:'vinyl',p:['..............x.','................']}, horn:{v:'mutetrumpet',p:['................']},
  vocals:{v:'soft',cells:['x---x---x-------'],lo:57,hi:69}, backing:{p:['x---------------']}, hook:{part:'keys',v:'vibes',cells:['....x.x-x-......','x-..x---........','..x-..x-....x---'],lo:67,hi:83}, scaleLead:'majpent' },
doom:{ steps:12, spb:3, rev:0.3, prog:['i bII i i','i bVI i bII'], chorus:['bVI bVII i i','iv bII i i'], kit:{k:'kDoom',s:'sDoom',h:'hat',r:'ride',o:'hatO'},
  drums:{A:[{k:'x....x......',s:'......X.....',r:'x..x..x..x..'}],B:[{k:'x..x.......x',s:'......X.....',o:'x..x..x..x..'}]},
  bass:{v:'fuzz',p:['1-----1--5--','1--------1-a']}, guitar:{v:'drive',fx:'metal',type:'power',p:['x-----------','x-----x--x--']}, keys:{v:'organ',p:['x-----------']},
  vocals:{v:'gruff',cells:['x-----x-----','x--x--x-----'],lo:55,hi:65}, backing:{p:['x-----------']}, hook:{part:'guitar',v:'drive',fx:'lead',cells:['x-----x--x--','x--x--x-----'],lo:60,hi:74}, scaleLead:'harmonic' },
dnb:{ rev:0.24, echo:0.18, prog:['i i bVI bVI','i7 i7 iv7 iv7'], chorus:['bVI bVII i i'], fill:'elec', kit:{k:'kDnb',s:'sTight',h:'hat',o:'hatO',r:'ride',x:'shaker'},
  drums:{A:[{k:'x.........x.....',s:'....X..o.o..X...',h:'x.x.x.x.x.x.x.x.'},{k:'x.x.......x.....',s:'....X..o.o..X..o',h:'x.xxx.x.x.xxx.x.'}],B:[{k:'x.x.......xx....',s:'....X..o.o..X.oo',r:'x.x.x.x.x.x.x.x.',x:'xxxxxxxxxxxxxxxx'}]},
  bass:{v:'reese',p:['1-----------1-5-','1-------..1-..7-']}, keys:{v:'pad',p:['x---------------']}, decks:{v:'pluck',type:'arp',p:['x..x..x..x..x.x.','x.....x.....x...']},
  vocals:{v:'soul',cells:['x-------x---x---','x---x-----------'],lo:62,hi:77}, backing:{p:['x---------------']}, hook:{part:'keys',v:'glass',cells:['x--x--x---------','x-----x-----x---'],lo:67,hi:84} },
polka:{ rev:0.14, echo:0, prog:['I I V7 V7','I IV V7 I'], chorus:['V7 I V7 I','IV I V7 I'], fill:'light', kit:{k:'kSoft',s:'sDry',h:'hat',o:'hatO',b:'bell'},
  drums:{A:[{k:'x...x...x...x...',s:'..x...x...x...x.'}],B:[{k:'x...x...x...x...',s:'..x...x...x...xx',o:'..x...x...x...x.'}]},
  bass:{v:'tuba',p:['1...5...1...5...','1...5...3...a...']}, keys:{v:'accordion',p:['..s...s...s...s.']}, horn:{v:'trombone',p:['................','............s.s.']}, guitar:{v:'nylon',type:'strum',p:['..s...s...s...s.']},
  vocals:{v:'sing',cells:['x-x-x---x-x-x---','x---x---x-x-x-..'],lo:58,hi:72}, backing:{p:['............s.s.'],shout:1}, hook:{part:'keys',v:'accordion',always:1,cells:['x-x-x-xxx---x---','x-xxx-x-x-xxx-..','xxxxx-x-x---x-..'],lo:70,hi:89} },
prog:{ steps:14, spb:4, rev:0.26, echo:0.16, prog:['i IV i IV','i bVII IV i'], chorus:['bVI bVII i IV','bIII IV i bVII'], fill:'tom', kit:{k:'kRock',s:'sRock',h:'hat',o:'hatO',r:'ride'},
  drums:{A:[{k:'x.....x...x...',s:'....x.......x.',h:'x.x.x.x.x.x.x.'}],B:[{k:'x...x...x..x..',s:'..x...x...x.xx',r:'x.x.x.x.x.x.x.'}]},
  bass:{v:'pick',p:['1.1.5.8.1.7.5.','1...1.5.8.7.a.']}, guitar:{v:'drive',fx:'crunch',type:'power',p:['x-----x---x---','x---x---x-x-x-']}, keys:{v:'organ',type:'arp',p:['xxxxxxxxxxxxxx','x.xxx.xxx.xxxx']}, horn:{v:'flute',p:['..............']},
  vocals:{v:'croon',cells:['x-----x---x---','x---x---x-----'],lo:57,hi:71}, backing:{p:['x-------------']}, hook:{part:'keys',v:'lead',cells:['x-x-xxx-x-x-xx','xxxx--x-x-x---'],lo:67,hi:88} },
lounge:{ vol:0.8, sw:8, swing:0.22, bpm:88, root:41, scale:'major', rev:0.24, echo:0.08, prog:['I7M vi9 ii9 V9','I7M IV7M iii7 VI7','IV7M #IVo I7M vi7'], chorus:['ii9 V9 iii7 vi9','IV7M V9 iii7 vi9'], fill:'none', crash:0, soft:1, kit:{k:'kSoft',s:'sBrush',r:'ride',h:'hatDusty',m:'rim'},
  drums:{A:[{k:'o.......o.....o.',m:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},{k:'o.....o.o.......',m:'....x.......x...',h:'x...x.x.x...x.x.'}],B:[{k:'o.......o.......',s:'....x.......x...',r:'x...x.x.x...x.x.'}]},
  bass:{v:'upright',p:['1.....5.1...a...','1.......5...a...','1...3...5...a...']}, keys:{v:'ep',p:['x-----x---......','..x-----x-......','x---------..s...']}, guitar:{v:'nylon',type:'top',p:['......s.......s.','................']},
  hook:{part:'keys',v:'vibes',cells:['..x-x---........','....x-x-x-------','x-..x-..x---....','................'],lo:65,hi:81}, scaleLead:'majpent' }
};
const LEVEL = {drums:0.62,bass:0.5,guitar:0.36,keys:0.34,decks:0.3,horn:0.32,vocals:0.5,backing:0.26,aux:0.25};
const PAN = {drums:0,bass:0,guitar:-0.32,keys:0.3,decks:0.18,horn:0.36,vocals:0,backing:-0.18,aux:0};
// Measured by test/content so every genre comes out about equally loud
const TRIM = {"rock":0.982,"pop":1.038,"punk":0.944,"metal":1.071,"doom":1.005,"country":1.274,"blues":1.233,"reggae":1.182,"house":1.365,"techno":1.419,"dnb":1.176,"bluegrass":1.283,"swing":1.284,"salsa":1.078,"soul":1.199,"lofi":1.49,"polka":1.27,"surf":1.183,"prog":1.091,"hiphop":1.304,"disco":1.064,"synthpop":1.163,"ska":1.053,"funk":1.097,"lounge":1.925};

// ================================================================ theory helpers
const NUM = {i:0,ii:2,iii:4,iv:5,v:7,vi:9,vii:11};
const QUAL = {'':[0,4,7],m:[0,3,7],'7':[0,4,7,10],m7:[0,3,7,10],'7M':[0,4,7,11],'9':[0,4,7,10,14],m9:[0,3,7,10,14],'6':[0,4,7,9],'5':[0,7],m5:[0,7],o:[0,3,6,9],mo:[0,3,6,9]};
function chord(tok){ const m = /^([#b]?)([ivIV]+)(.*)$/.exec(tok), low = m[2].toLowerCase(), minor = m[2]===low; return {root:(NUM[low]+(m[1]==='b'?-1:m[1]==='#'?1:0)+12)%12, iv:QUAL[(minor?'m':'')+m[3]]||QUAL[m[3]]||QUAL['']}; }
function voicing(root,ch,centre,max){ let iv = ch.iv.slice(); if(iv.length>max) iv = iv.filter(x=>x!==7); if(iv.length>max) iv = iv.filter(x=>x!==0); if(iv.length<3) iv = [0,7,12];
  const out = iv.map((x,i)=>{ let n = root+ch.root+x; while(n>centre+6) n -= 12; while(n<=centre-6) n += 12; return iv.length===3&&ch.iv.length<3&&i===2 ? n+12 : n; }); return [...new Set(out)].sort((a,b)=>a-b); }
const at = (p,i) => p[i%p.length];
const vel = ch => ch==='X'?1:ch==='x'||ch==='s'?0.78:ch==='o'?0.34:0;

// ================================================================ one endless piece of music
class Track {
  constructor(rig,style,genre,o){ const c = rig.ctx, st = S[style]; this.rig = rig; this.style = style; this.r = o.rng||Math.random; const m = (genre&&genre.music)||{};
    this.st = Object.assign({},DEF,st,{kit:Object.assign({},DEF.kit,st.kit)}); this.bpm = m.bpm||st.bpm||110; this.root = m.root||st.root||45; this.swing = m.swing!==undefined?m.swing:(st.swing||0);
    this.scale = SCALES[m.scale||st.scale]||SCALES.major; this.lead = SCALES[st.scaleLead]||this.scale; this.stepDur = 60/this.bpm/this.st.spb; this.slots = (genre&&genre.slots)||['drums','bass','keys','guitar'];
    this.out = rig.G(0); this.filter = c.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 18000; this.filter.Q.value = 0.8; this.out.connect(this.filter); this.filter.connect(rig.music);
    this.revSend = rig.G(this.st.rev); this.revSend.connect(rig.rev); this.echoSend = rig.G(this.st.echo); this.echoSend.connect(rig.echo); this.bus = {}; this.level = {}; this.fx = {};
    for(const p of PARTS.concat('aux')){ const g = rig.G(0), pn = c.createStereoPanner ? c.createStereoPanner() : rig.G(1); if(pn.pan) pn.pan.value = PAN[p]; g.connect(pn); pn.connect(this.out); const dry = p==='bass'?0:p==='drums'?0.35:1; if(dry){ const sg = rig.G(dry); pn.connect(sg); sg.connect(this.revSend); if(p!=='drums'&&p!=='aux'){ sg.connect(this.echoSend); } } this.bus[p] = g; this.level[p] = 0; }
    this.step = 0; this.next = 0; this.chords = []; this.alive = true; this.sections = 0; this.prev = {}; }
  start(t,fade){ this.next = t; const g = this.out.gain, v = (this.st.vol||1)*(TRIM[this.style]||1); this.vol = v; g.setValueAtTime(0,t); g.linearRampToValueAtTime(v,t+fade); this.rig.echo.delayTime.setTargetAtTime(Math.min(1.2,this.stepDur*(this.st.steps===12?2:3)),t,0.05); }
  stop(t,fade){ this.alive = false; const g = this.out.gain; if(g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else g.cancelScheduledValues(t); g.setTargetAtTime(0,t,fade/4);
    for(const n of this.loops||[]) try{ n.stop(t+fade*2); }catch(e){} }
  dispose(){ for(const n of [this.out,this.filter,this.revSend,this.echoSend]) n.disconnect(); }
  setMode(mode,players,t,instant){ const was = this.mode; this.mode = mode; const list = (players&&players.length)?players:null, L = {}; for(const p of PARTS) L[p] = 0; L.aux = 0;
    if(mode==='lounge') for(const p of this.slots) L[p] = 1;
    else if(mode==='write'){ L.keys = 0.75; L.bass = 0.6; L.drums = 0.55; L.aux = 1; if(!this.slots.includes('keys')) L.guitar = 0.7; if(this.slots[0]==='guitar') L.guitar = 0.35; }
    else if(mode==='mix') for(const p of this.slots) L[p] = 1;
    else { for(const p of list||(mode==='jam'?['drums']:[])) if(p in L) L[p] = 1; if(!L.drums) L.aux = 1; }
    this.level = L; const n = PARTS.filter(p=>L[p]).length, lift = mode==='mix'||mode==='lounge'?1:[1.35,1.5,1.4,1.25,1.15,1.05,1,1,1][n];
    for(const p in this.bus){ const v = L[p]*mixOf(this.style,p)*lift; if(instant) this.bus[p].gain.value = v; else this.bus[p].gain.setTargetAtTime(v,t,0.08); }
    if(mode==='record'&&was&&was!=='record') this.want = 'B';
    if(was==='mix'&&mode!=='mix') this.filter.frequency.cancelScheduledValues(t), this.filter.frequency.setTargetAtTime(18000,t,0.1); }
  // Pre-amp and speaker for guitars
  chain(part,fx){ const k = part+fx; if(this.fx[k]) return this.fx[k]; const c = this.rig.ctx, out = this.bus[part], G = this.rig.G; let head;
    const bq = (type,f,q,g) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; if(q) b.Q.value = q; if(g) b.gain.value = g; return b; }, link = a => { for(let i=0;i<a.length-1;i++) a[i].connect(a[i+1]); return a[0]; };
    if(['crunch','dist','metal','lead','fuzz','warm'].includes(fx)){ const [pre,k2,post,lp,mid] = {crunch:[1.6,3,0.5,3600,4],dist:[2.4,6,0.36,3900,3],metal:[3.4,12,0.34,4300,-5],lead:[2,7,0.3,3300,5],fuzz:[2.6,9,0.5,1500,0],warm:[1.4,1.6,0.8,3000,2]}[fx];
      const ws = c.createWaveShaper(); ws.curve = shape(k2); ws.oversample = '2x'; head = link([bq('highpass',fx==='fuzz'?30:110,0.7),G(pre),ws,bq('peaking',fx==='metal'?700:950,0.8,mid),bq('lowpass',lp,0.8),G(post),out]); }
    else if(fx==='surf'){ const trem = G(0.8), l = c.createOscillator(), lg = G(0.25); l.frequency.value = 7.2; l.connect(lg); lg.connect(trem.gain); l.start(); (this.loops = this.loops||[]).push(l); head = link([bq('highpass',160,0.7),bq('peaking',2600,1,5),trem,out]); }
    else if(fx==='wah'){ const b = bq('bandpass',1300,1.6), l = c.createOscillator(), lg = G(700); l.type = 'triangle'; l.frequency.value = this.bpm/120; l.connect(lg); lg.connect(b.frequency); l.start(); (this.loops = this.loops||[]).push(l); head = link([b,G(2.6),out]); }
    else head = out; return this.fx[k] = head; }
  warp(s){ const p = this.st.sw===16?2:4, w = this.swing; if(!w||this.st.spb!==4) return s*this.stepDur; const b = Math.floor(s/p)*p, x = (s-b)/p; return (b+p*(x<0.5?x*(1+w):(1+w)/2+(x-0.5)*(1-w)))*this.stepDur; }
  pickNew(list,key){ if(list.length===1) return list[0]; let v; do v = list[Math.floor(this.r()*list.length)]; while(v===this.prev[key]&&this.r()<0.8); this.prev[key] = v; return v; }
  newSection(){ const r = this.r, i = this.sections++, st = this.st, isB = this.want==='B'||(this.want?false:i%4===2||(i%4===3&&r()<0.4)); this.want = null; const sec = this.sec = {kind:isB?'B':'A'};
    const bars = st.long?4:8, prog = this.pickNew(isB?st.chorus:st.prog,isB?'pB':'pA').split(' '); sec.bars = bars; sec.chords = []; for(let b=0;b<bars;b++) sec.chords.push(chord(at(prog,b)));
    if(!st.long&&prog.length===4&&r()<0.5) sec.chords[7] = chord(at(prog,3)); // the last bar leads home
    sec.drums = this.pickNew(st.drums[sec.kind]||st.drums.A,'d'); const alt = st.drums[sec.kind]||st.drums.A; sec.drums2 = alt[Math.floor(r()*alt.length)];
    for(const p of ['bass','guitar','keys','horn','decks','backing']){ const ps = st[p].p; sec[p] = [this.pickNew(ps,p),ps[Math.floor(r()*ps.length)]]; }
    sec.vox = this.tune(st.vocals,sec); sec.hook = this.tune(st.hook,sec); sec.thin = !isB&&i>0&&i%5===4; }
  // A tune: one short idea, an answer, the idea again, then a landing
  tune(cfg,sec){ const r = this.r, N = this.st.steps, notes = [], sc = []; for(let m=cfg.lo;m<=cfg.hi;m++) if(this.lead.includes(((m-this.root)%12+12)%12)) sc.push(m); if(sc.length<3) return notes;
    const cells = [cfg.cells[Math.floor(r()*cfg.cells.length)],cfg.cells[Math.floor(r()*cfg.cells.length)]], moves = cells.map(()=>Array.from({length:N},()=>{ const q = r(); return cfg.flat ? (q<0.6?0:q<0.8?1:-1) : q<0.12?0:q<0.46?1:q<0.8?-1:q<0.9?2:-2; }));
    let idx = Math.floor(sc.length*(0.35+r()*0.3)); const home = idx;
    for(let b=0;b<sec.bars;b++){ const w = b%2, cell = cells[w], ch = sec.chords[b], tones = ch.iv.map(x=>(ch.root+x)%12), mv = moves[w], last = b===sec.bars-1; if(b%4===0) idx = home+(b?Math.round((r()-0.3)*2):0);
      for(let s=0;s<N;s++) if(cell[s%cell.length]==='x'){ let d = 1; while(s+d<N&&cell[(s+d)%cell.length]==='-') d++; idx = clamp(idx+mv[s],0,sc.length-1); if(idx<=0) mv[s] = 1; if(idx>=sc.length-1) mv[s] = -1;
        const strong = s%this.st.spb===0||d>=3; let midi = sc[idx]; const pc = m => ((m-this.root)%12+12)%12;
        if(strong&&!tones.includes(pc(midi))) for(const o of [1,-1,2,-2,3,-3]) if(tones.includes(pc(midi+o))&&midi+o>=cfg.lo-2&&midi+o<=cfg.hi+2){ midi += o; let bi = 0; sc.forEach((v,j)=>{ if(Math.abs(v-midi)<Math.abs(sc[bi]-midi)) bi = j; }); idx = bi; break; }
        // a passing note must not grate against a held chord
        if(!strong&&d>1&&tones.some(t=>((pc(midi)-t+12)%12)===1)&&!tones.includes(pc(midi))) midi = sc[clamp(idx-1,0,sc.length-1)];
        notes.push({s:b*N+s,d:last&&s>=N/2?Math.max(d,N/4):d,m:midi,v:0.8+r()*0.2,w:'aeiou'[Math.floor(r()*5)]}); if(last&&s>=N/2) break; } }
    return notes; }
  schedule(until){ if(!this.alive) return; const N = this.st.steps; let guard = 0; while(this.next<until&&guard++<400){ const inSec = this.step; if(!this.sec||inSec>=this.sec.bars*N||(this.want&&inSec%N===0)){ this.step = 0; this.newSection(); this.secT = this.next; }
      const s = this.step; this.play(s,this.secT+this.warp(s)); this.step++; this.next = this.secT+this.step*this.stepDur; } }
  skipTo(t){ const n = Math.ceil((t-this.next)/this.stepDur); if(n>0){ this.next += n*this.stepDur; this.secT += n*this.stepDur; } }
  hold(p,s,N){ let d = 1; while(d<N&&p[(s+d)%p.length]==='-'&&(s+d)<N) d++; return d; }
  play(s,t){ const st = this.st, N = st.steps, bar = Math.floor(s/N), i = s%N, sec = this.sec, ch = sec.chords[bar], L = this.level, r = this.r, sd = this.stepDur, half = bar%2, rig = this.rig; t += r()*0.006;
    if(i===0){ this.chords.push({t,ch}); if(this.chords.length>12) this.chords.shift(); if(this.mode==='mix') { const f = this.filter.frequency, len = N*sd; if(bar%4===0){ f.setTargetAtTime(900,t,len*0.4); } if(bar%4===2) f.setTargetAtTime(16000,t,len*0.35); } }
    const light = this.mode==='write'||sec.thin&&bar<4, lastBar = bar===sec.bars-1;
    if(L.drums) this.drums(sec,s,i,bar,t,light,lastBar,N); else if(L.decks&&this.mode!=='write'&&i%st.spb===0) drumHit(rig,this.bus.decks,t,(i/st.spb)%2?'rim':st.kit.k,(i/st.spb)%2?0.4:0.75);
    if(L.aux){ if(this.mode==='write'){ if(r()<0.16) hit(rig,this.bus.aux,t,'d:shaker',DRUM.shaker,0.1+r()*0.14,{rate:0.7+r()*0.5}); } else if(i%st.spb===0) drumHit(rig,this.bus.aux,t,'rim',i?0.35:0.6,i?1:1.25); }
    if(L.bass) this.bassNote(sec,s,i,bar,ch,t,N);
    if(L.guitar) this.guitar(at(sec.guitar[half],i),sec.guitar[half],s,i,ch,t,N);
    if(L.keys) this.keysPart('keys',st.keys,sec.keys[half],i,s,ch,t,N,light);
    if(L.horn){ const p = sec.horn[half], c = p[i%p.length]; if(c==='x'||c==='s'){ const d = c==='s'?0.7:this.hold(p,i,N), v = voicing(this.root,ch,64,3); (st.horn.v==='section'||st.horn.v==='trumpet'?v:v.slice(-1)).forEach((m,k)=>this.horn(this.bus.horn,t+k*0.006,d*sd*0.9,m,st.horn.v,0.3)); } }
    if(L.decks) this.decks(sec,half,s,i,ch,t,N);
    if(L.backing){ const p = sec.backing[half], c = p[i%p.length]; if(c==='x'||c==='s'){ const d = (c==='s'?1:this.hold(p,i,N))*sd*0.92; voicing(this.root,ch,this.mode==='lounge'?60:65,3).forEach((m,k)=>{ if(st.backing.shout) sing(rig,this.bus.backing,t+k*0.008,Math.max(0.1,d*0.8),m-(k?0:12),'shout',0.34,'e'); else if(bank&&got('voice')) choir(rig,this.bus.backing,t+k*0.01,d,m,0.5); else tone(rig,this.bus.backing,t+k*0.01,d,m,{w:'triangle',n:2,det:9,g:0.34,a:Math.min(0.09,d*0.3),r:0.09,f:1100,vib:9}); }); } }
    const voxOn = L.vocals>0; if(voxOn) this.melody('vocals',st.vocals,sec.vox,s,t);
    const hp = st.hook.part; if(L[hp]&&this.mode!=='write'&&!sec.thin&&(!voxOn||st.hook.always&&sec.kind==='A'||bar%4>=2||hp==='horn'&&half)) this.melody(hp,st.hook,sec.hook,s,t,voxOn?0.75:1); }
  drums(sec,s,i,bar,t,light,lastBar,N){ const st = this.st, k = st.kit, pat = bar%4===3?sec.drums2:sec.drums, bus = this.bus.drums, r = this.r, rig = this.rig;
    const G = {k:0.95,s:0.7,c:0.5,h:0.3,o:0.26,r:0.32,x:0.22,a:0.24,m:0.42,b:0.2,t:0.5,M:0.5,T:0.55,g:0.5,G:0.5,z:0.5}, fillAt = N-(this.st.spb===3?6:st.fill==='light'?4:8), fill = lastBar&&!light&&st.fill!=='none'&&i>=fillAt;
    if(i===0&&bar===0&&st.crash&&!light&&this.sections>1) drumHit(rig,bus,t,'crash',0.34);
    if(fill){ const j = i-fillAt, seq = {rock:['sRock','sRock','tomH','tomH','tomM','tomM','tomL','tomL'],tom:['tomH','tomH','tomM','tomH','tomM','tomM','tomL','tomL'],light:[k.s,null,k.s,k.s],elec:[k.s,null,k.s,null,k.s,k.s,k.s,k.s],latin:['tomH',null,'tomH','congaH',null,'tomH','congaL','congaL']}[st.fill]||[]; const nme = seq[j%8]; if(nme) drumHit(rig,bus,t,nme,0.3+0.35*j/8); if(j%4===0) drumHit(rig,bus,t,k.k,0.8); return; }
    for(const p in pat){ const c = pat[p][s%pat[p].length], v = vel(c); if(!v||(light&&!'hxrazm'.includes(p))) continue; const acc = 'hxra'.includes(p)?(i%st.spb===0?1:0.72):1; drumHit(rig,bus,t+(p==='s'&&st.soft?0.012:0),k[p]||DUM[p],v*G[p]*acc*(0.92+r()*0.16)*(light?0.8:1),0.985+r()*0.03); } }
  bassNote(sec,s,i,bar,ch,t,N){ const st = this.st, p = sec.bass[bar%2], c = p[i%p.length]; if(c==='.'||c==='-') return; const nx = sec.chords[(bar+1)%sec.bars], iv = ch.iv; let base = this.root+ch.root; while(base>40) base -= 12; while(base<29) base += 12;
    let m = base; if(c==='5') m += iv.includes(6)?6:7; else if(c==='3') m += iv[1]===7?7:iv[1]; else if(c==='8') m += 12; else if(c==='7') m += 10; else if(c==='6') m += 9; else if(c==='2') m += 2; else if(c==='a'){ let b = this.root+nx.root; while(b>40) b -= 12; while(b<29) b += 12; m = b+(this.r()<0.5?-1:st.bass.walk&&this.r()<0.5?1:-2); }
    const d = this.hold(p,i,N); let len = d*this.stepDur; if(d===1){ let q = 1; while(q<(st.bass.walk||'uprighttubadub'.includes(st.bass.v)?4:2)&&p[(i+q)%p.length]==='.') q++; len = q*this.stepDur*0.9; } this.bassVoice(this.bus.bass,t,len,m,st.bass.v,0.85+this.r()*0.15,c==='8'); }
  bassVoice(dest,t,d,m,v,g,pop){ const R = this.rig; switch(v){
    case 'synth': return tone(R,dest,t,d*0.8,m,{w:'sawtooth',n:2,det:6,g:0.34*g,f:260,fe:5,fd:0.09,q:2,sub:0.7,subo:1,r:0.03});
    case 'saw': return tone(R,dest,t,d*0.7,m,{w:'square',n:2,det:7,g:0.3*g,f:380,fe:4,fd:0.07,q:3,sub:0.6,subo:1,r:0.025});
    case 'sub': return tone(R,dest,t,d,m,{w:'sine',g:0.62*g,a:0.004,s:0.7,d:0.3,r:0.08,sub:0,from:m+7,gl:0.014,f:900});
    case 'round': return tone(R,dest,t,d,m,{w:'triangle',g:0.6*g,a:0.012,r:0.07,f:420});
    case 'dub': return tone(R,dest,t,d*0.95,m,{w:'triangle',g:0.78*g,a:0.01,r:0.05,f:340,sub:0.5,subo:1});
    case 'rumble': return tone(R,dest,t,d*0.75,m,{w:'sawtooth',g:0.42*g,f:170,fe:2.2,fd:0.05,q:4,r:0.03,sub:0.8,subo:1});
    case 'reese': return tone(R,dest,t,d*0.95,m,{w:'sawtooth',n:3,det:22,g:0.4*g,f:330,fe:2.4,fs:Math.min(0.4,d*0.5),fd:0.3,q:3,r:0.05,sub:0.7,subo:1});
    case 'tuba': return tone(R,dest,t,Math.min(d,0.3),m,{w:'brass',g:0.62*g,a:0.02,s:0.7,d:0.1,r:0.05,f:320,fe:2,fd:0.1});
    case 'fuzz': note(R,this.chain('bass','fuzz'),t,d,m,'drive',0.4*g); return tone(R,dest,t,d,m,{w:'sine',g:0.4*g,r:0.1});
    case 'slap': note(R,dest,t,d*0.8,m,pop?'steel':'pick',(pop?0.62:0.8)*g); return tone(R,dest,t,d*0.8,m,{w:'triangle',g:0.32*g,r:0.03,f:600});
    default: note(R,dest,t,d,m,v,0.72*g); return tone(R,dest,t,d*0.9,m,{w:'sine',g:(v==='upright'?0.3:0.26)*g,a:0.008,s:0.6,d:0.3,r:0.06}); } }
  guitar(c,p,s,i,ch,t,N){ const st = this.st.guitar, sd = this.stepDur; if(c==='.'||c==='-') return; const dest = st.fx?this.chain('guitar',st.fx):this.bus.guitar, R = this.rig, hv = 0.85+this.r()*0.15; let low = this.root+ch.root; while(low>50) low -= 12; while(low<(this.style==='doom'?33:38)) low += 12;
    if(c==='b') return note(R,dest,t,sd*4,low+((Math.floor(i/8)%2)&&ch.iv.includes(7)?-5:0),st.v,0.5*hv);
    if(st.type==='power'){ if(c==='m') return note(R,dest,t,sd*0.7,low,'mute',0.42*hv,{rel:0.015}); const d = this.hold(p,i,N)*sd; [low,low+7,low+12].forEach((m,k)=>note(R,dest,t+k*0.004,d*0.95,m,st.v,(k?0.24:0.34)*hv,{rel:0.03})); return; }
    if(st.type==='arp'){ const v = voicing(this.root,ch,62,4), all = v.concat(v.map(x=>x+12)), roll = [0,2,4,1,3,5,2,4]; return note(R,dest,t,sd*3,at(all,roll[s%8]),st.v,0.46*hv); }
    const short = c==='s'||c==='m', d = short?sd*0.55:this.hold(p,i,N)*sd, v = st.type==='top'?voicing(this.root,ch,66,3):voicing(this.root,ch,50,3).concat(voicing(this.root,ch,62,3)), up = i%4===2; (up?v.slice().reverse():v).forEach((m,k)=>note(R,dest,t+k*(short?0.004:0.011),d,m,c==='m'?'mute':st.v,(st.type==='top'?0.36:0.24)*hv*(c==='m'?0.7:1),{rel:short?0.02:0.07})); }
  keysPart(part,cfg,p,i,s,ch,t,N,light){ const c = p[i%p.length], bus = this.bus[part], sd = this.stepDur; if(c==='.'||c==='-'||c===undefined) return; const short = c==='s', d = (short?0.75:this.hold(p,i,N))*sd, hv = (0.85+this.r()*0.15)*(light?0.85:1);
    if(cfg.type==='arp'){ const v = voicing(this.root,ch,66,4), a = v.concat(v.map(x=>x+12)), k = s%(a.length*2-2); return this.keyVoice(bus,t,sd*0.8,a[k<a.length?k:a.length*2-2-k],cfg.v,0.8*hv); }
    if(cfg.v==='montuno'){ const v = voicing(this.root,ch,66,3), m = v[[0,2,1,2,0,1,2,1][Math.floor(i/2)%8]%v.length]; [m,m+12].forEach(x=>note(this.rig,bus,t,sd*1.6,x,'piano',0.4*hv)); return; }
    voicing(this.root,ch,cfg.hi?74:62,4).forEach((m,k)=>this.keyVoice(bus,t+(short?0:k*0.005),d*0.97,m,cfg.v,hv)); }
  keyVoice(dest,t,d,m,v,g){ const R = this.rig; switch(v){
    case 'organ': return tone(R,dest,t,d,m,{w:'organ',n:1,g:0.15*g,a:0.008,r:0.03,vib:7,vr:6.4,f:3200});
    case 'pad': return tone(R,dest,t,d,m,{w:'sawtooth',n:3,det:13,g:0.17*g,a:Math.min(0.25,d*0.4),r:0.22,f:700,fe:2.2,fs:d*0.5,fd:0.5,q:1});
    case 'strings': return tone(R,dest,t,d,m,{w:'sawtooth',n:3,det:11,g:0.15*g,a:Math.min(0.09,d*0.35),r:0.12,f:2600,vib:9});
    case 'stab': return tone(R,dest,t,Math.min(d,0.2),m,{w:'sawtooth',n:3,det:14,g:0.23*g,a:0.004,s:0.3,d:0.1,r:0.07,f:700,fe:5,fd:0.09,q:1.5});
    case 'dark': return tone(R,dest,t,Math.min(d,0.25),m,{w:'square',n:2,det:16,g:0.22*g,a:0.004,s:0.4,d:0.1,r:0.14,f:480,fe:3.5,fd:0.12,q:4});
    case 'clav': return tone(R,dest,t,Math.min(d,0.13),m,{w:'square',n:1,g:0.24*g,a:0.002,s:0.4,d:0.05,r:0.02,f:900,fe:4,fd:0.06,q:3});
    case 'accordion': return tone(R,dest,t,d*0.9,m,{w:'reed',n:3,det:14,g:0.17*g,a:0.016,r:0.03,f:4200});
    case 'lead': return tone(R,dest,t,d,m,{w:'sawtooth',n:2,det:9,g:0.36*g,a:0.008,r:0.07,f:1100,fe:3.4,fd:0.18,q:3,vib:16,kt:1});
    default: return note(R,dest,t,d,m,v,0.36*g,{rel:0.08}); } }
  horn(dest,t,d,m,v,g,from){ const R = this.rig; switch(v){
    case 'sax': return tone(R,dest,t,d,m,{w:'reed',n:2,det:5,g:g*1.05,a:0.025,r:0.05,f:900,fe:2,fs:0.05,fd:0.2,q:1.6,vib:24,kt:1.2,from:from||m-1});
    case 'trombone': return tone(R,dest,t,d,m-12,{w:'brass',n:1,g:g*1.25,a:0.03,r:0.05,f:600,fe:2.4,fs:0.05,fd:0.25,vib:14,kt:1.2,from:from?from-12:m-13,gl:0.045});
    case 'flute': return tone(R,dest,t,d,m+12,{w:'triangle',g:g*0.9,a:0.05,r:0.07,f:3000,vib:22});
    case 'mutetrumpet': return tone(R,dest,t,d,m,{w:'brass',g:g*0.8,a:0.03,r:0.06,ft:'bandpass',f:1500,q:1.4,vib:18});
    case 'section': tone(R,dest,t,d,m-12,{w:'brass',g:g*0.55,a:0.022,r:0.04,f:700,fe:2.4,fs:0.04,fd:0.2,kt:1}); /* falls through */
    default: return tone(R,dest,t,d,m,{w:'brass',n:2,det:7,g:g*0.85,a:0.018,r:0.045,f:900,fe:3,fs:0.035,fd:0.16,vib:14,kt:1.3}); } }
  scratch(dest,t,g,fast){ const s = hit(this.rig,dest,t,'d:scratch',DRUM.scratch,g,{dur:fast?0.1:0.2,rel:0.015}); if(!s) return; const q = s.playbackRate, up = this.r()<0.5; q.setValueAtTime(up?0.4:2.4,t); q.exponentialRampToValueAtTime(up?2.8:0.5,t+(fast?0.1:0.19)); }
  decks(sec,half,s,i,ch,t,N){ const st = this.st.decks, p = sec.decks[half], c = p[i%p.length], bus = this.bus.decks, sd = this.stepDur;
    if(st.v==='vinyl'&&s%(N*2)===0){ const l = hit(this.rig,bus,t,'d:crackle',DRUM.crackle,0.3,{dur:Math.min(3,N*2*sd)}); if(l) l.loop = true; if(sec.vinyl!==0) hit(this.rig,bus,t,'d:crackle',DRUM.crackle,0.3,{dur:3,rate:0.93}); }
    if(c==='.'||c==='-'||c===undefined) return; if(st.type==='arp'){ const v = voicing(this.root,ch,st.v==='acid'?50:64,3), a = st.v==='acid'?[v[0],v[0],v[0]+12,v[1],v[0],v[0]+(this.scale[1]||2),v[0]+12,v[0]]:v.concat(v[0]+12,v[1]+12), m = a[(s*(st.v==='pluck'?3:1))%a.length], open = 0.5+0.5*Math.sin((this.sections*8*N+s)*0.045);
        if(st.v==='acid') return tone(this.rig,bus,t,sd*0.7,m,{w:'sawtooth',g:0.5,f:260+open*900,fe:4,fd:0.07,q:11,r:0.03,a:0.003}); if(st.v==='square') return tone(this.rig,bus,t,sd*0.6,m,{w:'square',g:0.26,f:900+open*1600,fe:2,fd:0.05,q:2,r:0.05,a:0.002});
        return tone(this.rig,bus,t,sd*0.5,m,{w:'sawtooth',n:2,det:8,g:0.38,f:500+open*900,fe:4.5,fd:0.05,q:2,r:0.07,a:0.002,s:0.2,d:0.06}); }
    this.scratch(bus,t,0.55,p[(i+1)%p.length]==='x'); }
  melody(part,cfg,notes,s,t,g=1){ for(const n of notes) if(n.s===s){ const d = n.d*this.stepDur*0.93, dest = cfg.fx?this.chain(part,cfg.fx):this.bus[part], prev = this.lastM&&Math.abs(this.lastM-n.m)<8?this.lastM:0;
      if(part==='vocals'){ const m = n.m; sing(this.rig,this.bus.vocals,t,d,m,cfg.v,0.5*n.v,n.w,VOICE[cfg.v]&&VOICE[cfg.v].gl?prev:0); this.lastM = n.m; return; }
      if(part==='horn') return this.horn(dest,t,d,n.m,cfg.v,0.46*n.v*g);
      if(cfg.trem&&n.d>1){ for(let k=0;k<n.d;k++) note(this.rig,dest,t+k*this.stepDur,this.stepDur,n.m,cfg.v,0.6*n.v*g*(k?0.72:1)); return; }
      if(PLUCK[cfg.v]) return note(this.rig,dest,t,d,n.m,cfg.v,(cfg.fx==='lead'?0.42:0.62)*n.v*g,{bend:cfg.bend&&n.d>2});
      return this.keyVoice(dest,t,d,n.m,cfg.v,1.35*n.v*g); } }
  chordAt(t){ let c = this.chords[0]; for(const x of this.chords) if(x.t<=t+0.02) c = x; return c&&c.ch; }
}
const DUM = {t:'tomH',M:'tomM',T:'tomL',g:'congaH',G:'congaL',b:'bell',x:'shaker',a:'tamb',m:'rim',z:'sBrush',c:'clap',r:'ride',h:'hat',o:'hatO',s:'sRock',k:'kRock'};

// ================================================================ real recordings
// sound/*.mp3 are recordings of real players, one file per instrument with all its notes end to end. sound/bank.json says where each note is.
// Built by tools/sounds.py, credits in CREDITS.md. Files are fetched when a genre first needs them. If they cannot load, the synth versions above play.
let bank = null, bankState = 0; const onBank = [], packs = new Map();
// The version people download keeps its sounds in script files (config.packed), because a page opened from a folder may not fetch anything.
const packed = () => !!(LU.config&&LU.config.packed), gifts = {};
const script = name => new Promise((ok,no) => { const e = document.createElement('script'); e.onload = () => { e.remove(); const v = gifts[name]; delete gifts[name]; v ? ok(v) : no(Error(name)); }; e.onerror = () => { e.remove(); no(Error(name)); }; e.src = 'sound/'+name+'.js'; document.head.append(e); });
const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for(let i=0;i<b.length;i++) a[i] = b.charCodeAt(i); return a.buffer; };
function loadBank(){ if(bankState) return; if(typeof fetch!=='function'||typeof location==='undefined'||(location.protocol==='file:'&&!packed())){ bankState = 3; return; } bankState = 1;
  (packed() ? script('bank') : fetch('sound/bank.json').then(r=>{ if(!r.ok) throw Error('bank'); return r.json(); })).then(j=>{ bank = j; bankState = 2; }).catch(()=>{ bankState = 3; }).then(()=>onBank.splice(0).forEach(f=>f())); }
// Fetch and decode one instrument. The click at the start of the file shows how much padding the mp3 added.
function pack(name){ let p = packs.get(name); if(p){ packs.delete(name); packs.set(name,p); return p.ready; } p = {buf:null,off:0}; packs.set(name,p);
  p.ready = (packed() ? script(name).then(bytes) : fetch('sound/'+name+'.mp3').then(r=>{ if(!r.ok) throw Error(name); return r.arrayBuffer(); })).then(b=>new OfflineAudioContext(1,1,44100).decodeAudioData(b)).then(b=>{ const d = b.getChannelData(0), n = Math.floor(b.sampleRate*0.18); let k = 0; while(k<n&&Math.abs(d[k])<0.35) k++; for(let i=k;i<k+10;i++) if(Math.abs(d[i])>Math.abs(d[k])) k = i; p.buf = b; p.off = k/b.sampleRate-0.05; }).catch(()=>{ packs.delete(name); });
  return p.ready; }
function trimPacks(keep){ let sum = 0; for(const p of packs.values()) sum += p.buf?p.buf.duration:0; for(const [k,p] of packs){ if(sum<=600) break; if(p.buf&&!keep.includes(k)){ sum -= p.buf.duration; packs.delete(k); } } } // about 100 MB decoded
const got = name => { const p = packs.get(name); return p&&p.buf ? p : null; };

const RELEASE = {piano:0.2,honky:0.12,ep:0.1,vibes:0.4,glock:0.5,marimba:0.2,steel:0.09,emily:0.05,jazzgtr:0.07,archtop:0.09,bass:0.045,bassshort:0.04,upright:0.06,banjo:0.09,violins:0.13,lowstr:0.13,voice:0.075,fiddle:0.06,flute:0.05}, lastPick = {};
// Play one note. o: vel 0..1, bend (starts that many semitones below), bendT, vib (cents), det (cents), lp (dull above this many Hz), hp, a (attack), rel, fall
function smp(rig,dest,t,dur,midi,name,g,o){ const I = bank&&bank.inst[name], p = I&&got(I.p); if(!p) return null; if(g<=0.001) return []; o = o||{}; const c = rig.ctx, vel = clamp(o.vel===undefined?0.8:o.vel,0.05,0.999), key = clamp(Math.round(midi),0,127); t = Math.max(t,c.currentTime);
  let fit = I.z.filter(z=>key>=z[0]&&key<=z[1]&&vel>=z[2]&&vel<z[3]); if(!fit.length) fit = I.z.filter(z=>key>=z[0]&&key<=z[1]); if(!fit.length) return null; if(fit.length>1){ const l = fit.filter(z=>z[4]!==lastPick[name]); if(l.length) fit = l; }
  const z = fit[Math.floor(Math.random()*fit.length)]; lastPick[name] = z[4]; const s = c.createBufferSource(), v = c.createGain(), r = Math.pow(2,(midi-z[6]+(o.det||0)/100)/12), loop = z.length>7; s.buffer = p.buf; if(loop){ s.loop = true; s.loopStart = p.off+z[7]; s.loopEnd = p.off+z[8]; }
  s.playbackRate.setValueAtTime(o.bend?r*Math.pow(2,-o.bend/12):r,t); if(o.bend) s.playbackRate.linearRampToValueAtTime(r,t+(o.bendT||0.07));
  const lvl = g*(0.25+0.75*Math.pow(vel,1.5)), a = Math.max(o.a||0,0.002), rel = o.rel||RELEASE[name]||0.05, whole = z[5]/r, d = Math.max(a+0.004,dur===undefined?whole:dur), end = d+rel*6;
  if(o.fall&&dur){ s.playbackRate.setValueAtTime(r,t+dur*0.7); s.playbackRate.linearRampToValueAtTime(r*Math.pow(2,-o.fall/12),t+dur+rel*2); }
  v.gain.setValueAtTime(0,t); v.gain.linearRampToValueAtTime(lvl,t+a); v.gain.setTargetAtTime(0,t+d,rel); let head = v; const lp = o.lp||(vel<0.75?3500+vel*13000:0);
  if(lp&&lp<15000){ const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; q.Q.value = 0.4; q.connect(v); head = q; } if(o.hp){ const q = c.createBiquadFilter(); q.type = 'highpass'; q.frequency.value = o.hp; q.connect(head); head = q; }
  if(o.vib&&d>0.28){ const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5+Math.random()*0.6; lg.gain.setValueAtTime(0,t+0.14); lg.gain.linearRampToValueAtTime(r*o.vib*0.000578,t+Math.min(0.7,d)); l.connect(lg); lg.connect(s.playbackRate); l.start(t); l.stop(t+end); }
  s.connect(head); v.connect(dest); s.start(t,Math.max(0,p.off+z[4])); s.stop(t+(loop?end:Math.min(end,whole+0.02))); return [v]; }

// ---------------------------------------------------------------- drum kits
const ELECTRO = {hiphop:1,house:1,techno:1,synthpop:1}, HEAVY = {rock:1,punk:1,metal:1,doom:1,surf:1,prog:1};
const kitOf = style => HEAVY[style] ? 'rock' : 'studio';
const PIECE = {kRock:'k',kPunk:'k',kMetal:'k',kSoft:'k',kDoom:'k',kDnb:'k',k808:'k',kHouse:'k',kTechno:'k',sRock:'s',sFat:'s',sTight:'s',sDry:'s',sDoom:'s',sGate:'s',sLofi:'s',hat:'h',hatO:'ho',hatDusty:'h',ride:'ride',crash:'crash',rim:'ss',tomH:'t1',tomM:'t2',tomL:'t3'};
const PERC = {clap:'clap',shaker:'shake',tamb:'tamb',bell:'cowbell',congaH:'congaH',congaL:'congaL'};
const DRUMPAN = {hat:-0.28,hatO:-0.28,hatDusty:-0.25,ride:0.34,crash:-0.4,shaker:0.42,tamb:0.4,rim:0.08,bell:0.3,tomH:-0.3,tomM:0.05,tomL:0.38,congaH:-0.25,congaL:0.2};
function strike1(rig,dest,t,kit,piece,g,rt,o){ const l = bank.drums[kit]&&bank.drums[kit][piece], p = got(kit); if(!l||!p) return null; o = o||{}; const c = rig.ctx, f = clamp(o.force===undefined?g*1.1:o.force,0.02,0.99); let fit = l.filter(z=>f>=z[0]&&f<z[1]); if(!fit.length) fit = l; const id = kit+piece; if(fit.length>1){ const q = fit.filter(z=>z[2]!==lastPick[id]); if(q.length) fit = q; }
  const z = fit[Math.floor(Math.random()*fit.length)], s = c.createBufferSource(), v = c.createGain(); lastPick[id] = z[2]; s.buffer = p.buf; s.playbackRate.value = rt||1; v.gain.value = g; let head = v; if(o.lp){ const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = o.lp; q.connect(v); head = q; } if(kit==='studio'&&/^(h|ho|hp|ride|crash|rs|s)$/.test(piece)&&!o.lp){ const q = c.createBiquadFilter(); q.type = 'highshelf'; q.frequency.value = 6500; q.gain.value = piece==='s'||piece==='rs'?4:8; q.connect(v); head = q; } if(kit==='elec'&&/^hat/.test(piece)){ const q = c.createBiquadFilter(); q.type = 'highshelf'; q.frequency.value = 9000; q.gain.value = -11; q.connect(v); head = q; }
  s.connect(head); v.connect(dest); s.start(Math.max(t,c.currentTime),Math.max(0,p.off+z[2]),z[3]); return v; }
function realDrum(rig,dest,t,name,g,rt,style){ rt = rt||1; const K = kitOf(style), hit1 = (...a) => strike1(rig,dest,t,...a); let v;
  if(name==='sBrush') return !!hit1('brush',g<0.3?'stir':'s',g*1.2,rt); if(PERC[name]) return !!hit1('perc',PERC[name],g*(name==='clap'&&ELECTRO[style]?0.9:1),rt)&&(name!=='clap'||!ELECTRO[style]||!!hit1('elec','sn',g*0.35,1.1)||true);
  const q = PIECE[name]; if(!q) return false;
  if(style==='house'||style==='techno'||style==='synthpop'){ if(q==='k') return !!hit1('elec',{house:'khouse',techno:'ktek',synthpop:'kfat'}[style],g*1.05,rt); if(q==='h') return !!hit1('elec','hat',g*0.6,rt); if(q==='ho') return !!hit1('elec','hato',g*0.5,rt*1.15); if(q==='s'){ hit1('elec','snhi',g*0.4,rt); return !!hit1('studio','s',g*0.9,rt,{force:0.9}); } if(q==='ss') return !!hit1('elec','tick',g,rt); }
  if(style==='hiphop'){ if(q==='k'){ hit1('elec','k808',g*0.75,rt); return !!hit1('elec','kfat',g*0.8,rt); } if(q==='s') return !!hit1('studio','s',g,rt*0.94,{force:0.85})&&(!!hit1('elec','snlo',g*0.3,rt)||true); if(q==='h') return !!hit1('elec','hat',g*0.55,rt); if(q==='ho') return !!hit1('elec','hato',g*0.45,rt); }
  if(style==='dnb'){ if(q==='k'){ hit1('elec','kfat',g*0.6,rt); return !!hit1('studio','k',g*0.8,rt*1.12,{force:0.9}); } if(q==='s') return !!hit1('studio',g>0.5?'rs':'s',g,rt*1.16); if(q==='h'||q==='ho') return !!hit1('studio',q,g,rt*1.1); }
  if(style==='lofi') return !!hit1('studio',q==='t2'?'t1':q,g,rt*0.9,{lp:q==='h'?6500:3800,force:0.45});
  if(style==='metal'&&q==='k') hit1('elec','tick',g*0.45,0.8); if(name==='sDoom'||name==='kDoom') rt *= 0.9;
  const piece = q==='s'&&K==='rock'&&g>0.72?'rs':q==='t2'&&K==='studio'?'t1':q==='ride'&&K==='rock'&&style==='doom'&&g>0.35?'bell':q; v = hit1(K,piece,g*({h:1,ho:0.85,ride:0.8,crash:0.8}[q]||1),q==='t2'&&K==='studio'?rt*0.84:rt); if(!v) return false;
  if(q==='h'){ if(rig.openHat){ rig.openHat.gain.setTargetAtTime(0,t,0.018); rig.openHat = null; } } else if(q==='ho') rig.openHat = v; return true; }

// ---------------------------------------------------------------- which recording stands in for which synth voice
const REALNOTE = {clean:'emily',steel:'steel',nylon:'archtop',banjo:'banjo',drive:'emily',mute:'emily',upright:'upright',ebass:'bass',pick:'bass',piano:'piano',honky:'honky',vibes:'vibes',glass:'glock',marimba:'marimba',ep:'ep'};
const synthNote = note, synthDrum = drumHit, synthSing = sing;
note = function(rig,dest,t,dur,midi,type,g,o){ const k = REALNOTE[type]; if(!bank||!k||dest===rig.sfx||!got(k)) return synthNote(rig,dest,t,dur,midi,type,g,o); o = o||{};
  smp(rig,dest,t,type==='mute'?Math.min(dur,0.07):dur,midi+(type==='glass'&&midi<79?12:0),k,g*1.4,{vel:o.vel||0.6+Math.random()*0.25,rel:o.rel,bend:o.bend?(o.bend===true?1:o.bend):0,vib:o.vib||(o.bend?22:0),det:(Math.random()-0.5)*6+(type==='honky'?7:0)}); if(type==='honky') smp(rig,dest,t,dur,midi,k,g*0.8,{vel:0.6,det:-9}); };
drumHit = function(rig,dest,t,name,g,rt,style){ if(!bank||dest===rig.sfx||!realDrum(rig,dest,t,name,g,rt,style)) return synthDrum(rig,dest,t,name,g,rt); };
// The singer is a deep voice, so he takes the tune an octave down
const low = m => { while(m>63) m -= 12; return m; };
sing = function(rig,dest,t,dur,midi,sty,g,vowel,from){ if(!bank||!got('voice')) return synthSing(rig,dest,t,dur,midi,sty,g,vowel,from); const m = low(midi), soft = sty==='soft'||sty==='croon';
  if(sty==='shout'||sty==='gruff'||dur<0.2) return smp(rig,dest,t,Math.min(dur,0.4),m,dur<0.2?'voiceshort':'voice',g*1.5,{vel:0.95,bend:sty==='shout'?1.4:0.3,bendT:0.05,fall:sty==='shout'?2:0,rel:0.05});
  smp(rig,dest,t,dur,m,'voice',g*1.5,{vel:0.95,lp:soft?2600:0,bend:from?clamp(midi-from,-3,3)*0.8:0.6,bendT:from?0.09:0.06,vib:dur>0.5?(VOICE[sty]?VOICE[sty].vib*0.6:14):0,a:soft?0.05:0.012}); };
// A small choir: several takes of the voice, slightly apart
const choir = (rig,dest,t,dur,midi,g,o) => { for(const [d,x] of [[-9,0],[8,0.014],[2,0.027]]) smp(rig,dest,t+x,dur,low(midi),'voice',g*0.6,{vel:0.9,det:d+(Math.random()-0.5)*6,a:Math.min(0.09,dur*0.25),rel:0.14,lp:2800,vib:10,...o}); };

// What carries the sung tune in each genre: [instrument, loudness, options] on top of the voice, and how loud the voice is
const FRONT = { rock:{voice:0.8,lay:['emily',0.7,{fx:'lead'}]}, pop:{voice:1,lay:['violins',0.35,{}]}, punk:{voice:0.8,lay:['emily',0.7,{fx:'lead'}]}, country:{voice:0.8,lay:['harmonica',0.6,{}]}, hiphop:{voice:1,chop:1}, blues:{voice:0.55,lay:['harmonica',1,{bend:1}]}, disco:{voice:0.9,lay:['violins',0.6,{}]}, ska:{voice:0.6,lay:['tenor',0.8,{}]}, funk:{voice:0.5,lay:['alto',0.9,{vib:12}]},
  metal:{voice:0.35,lay:['emily',1,{fx:'lead'}]}, reggae:{voice:0.9,lay:['reeds',0.5,{vib:10}]}, house:{voice:1,chop:1}, swing:{voice:0.35,lay:['clarinet',1,{vib:12}]}, synthpop:{voice:0.9}, surf:{voice:0.8}, soul:{voice:0.9,lay:['tenor',0.7,{bend:1}]}, techno:{voice:1,chop:1}, bluegrass:{voice:0.5,lay:['fiddle',1,{}]}, salsa:{voice:0.7,lay:['trumpet',0.8,{}]}, lofi:{voice:0.8,lay:['flute',0.6,{}]},
  doom:{voice:1,lay:['emily',0.5,{fx:'lead'}]}, dnb:{voice:1}, polka:{voice:0.4,lay:['clarinet',1,{vib:8}]}, prog:{voice:0.7,lay:['flute',0.9,{}]}, lounge:{voice:0.6} };
// Everything a genre may play, so it can be fetched before the music starts
const needs = style => { const st = Object.assign({},DEF,S[style]), l = new Set([kitOf(style),'voice','voiceshort']), add = (...a) => a.forEach(x=>l.add(x)), V = [st.keys.v,st.hook.v,st.guitar.v,st.bass.v]; if(style==='swing'||style==='lounge'||style==='country'||style==='bluegrass') add('brush'); if(ELECTRO[style]||style==='dnb'||style==='metal'||style==='lofi') add('elec'); if(['pop','disco','house','techno','hiphop','synthpop','funk','soul','salsa','dnb','polka'].includes(style)) add('perc');
  for(const v of V){ if(REALNOTE[v]) add(REALNOTE[v]); if(v==='strings'||v==='pad') add('violins','lowstr'); if(v==='accordion') add('reeds'); if(v==='montuno') add('piano'); if(v==='slap') add('bass','bassshort'); if(v==='dub'||v==='fuzz') add('bass'); if(v==='round') add('upright'); if(v==='tuba') add('tuba','tubashort'); }
  if(style==='swing'||style==='lounge') add('jazzgtr'); const F = FRONT[style]; if(F&&F.lay) add(F.lay[0]); for(const v of [st.horn.v,st.hook.v]) ({section:['trumpet','trumpetshort','tenor','tenorshort','trombone','tromboneshort'],trumpet:['trumpet','trumpetshort'],trombone:['trombone','tromboneshort'],sax:['tenor','tenorshort'],flute:['flute'],mutetrumpet:['mutetpt']}[v]||[]).forEach(x=>l.add(x)); return [...l]; };
const fetchFor = style => { const l = needs(style); trimPacks(l); return Promise.all(l.map(pack)); };

// ---------------------------------------------------------------- how players actually play
const P = Track.prototype, was = {}; for(const k of ['drums','bassVoice','guitar','keyVoice','horn','melody','play','newSection']) was[k] = P[k];
const swap = (k,f) => { P[k] = function(...a){ return bank ? f.apply(this,a) : was[k].apply(this,a); }; };
const loose = r => (r()+r()+r()-1.5)/1.5; // mostly near zero, now and then further out
P.pan = function(part,x){ const k = part+x; this.pans = this.pans||{}; if(this.pans[k]) return this.pans[k]; const c = this.rig.ctx, p = c.createStereoPanner?c.createStereoPanner():this.rig.G(1); if(p.pan) p.pan.value = x; p.connect(this.bus[part]); return this.pans[k] = p; };
// Drums go through their own squeeze, a touch of grit and a small room, like a miked kit
P.kitBus = function(){ if(this.kitIn) return this.kitIn; const c = this.rig.ctx, G = this.rig.G, inp = G(1), cp = c.createDynamicsCompressor(), ws = c.createWaveShaper(); cp.threshold.value = -20; cp.ratio.value = 3.5; cp.attack.value = 0.012; cp.release.value = 0.11; ws.curve = shape(1.3); const thump = c.createBiquadFilter(); thump.type = 'peaking'; thump.frequency.value = 68; thump.Q.value = 0.9; thump.gain.value = HEAVY[this.style]?6:ELECTRO[this.style]?0:3; const air = c.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 6500; air.gain.value = ELECTRO[this.style]?5:4; const post = G(0.8), sc = G({swing:0.3,lounge:0.3,rock:0.34,punk:0.3,doom:0.45,surf:0.4,synthpop:0.4}[this.style]||(ELECTRO[this.style]?0.1:0.24));
  inp.connect(cp); cp.connect(ws); ws.connect(thump); thump.connect(air); air.connect(post); post.connect(this.bus.drums); this.bus.drums.connect(sc); sc.connect(this.rig.room); this.kitIn = inp; this.kitPan = {}; return inp; };
P.kitAt = function(name){ const x = DRUMPAN[name]||0, inp = this.kitBus(); if(!x||!this.rig.ctx.createStereoPanner) return inp; if(this.kitPan[x]) return this.kitPan[x]; const p = this.rig.ctx.createStereoPanner(); p.pan.value = x; p.connect(inp); return this.kitPan[x] = p; };
swap('drums',function(sec,s,i,bar,t,light,lastBar,N){ const st = this.st, k = st.kit, pat = bar%4===3?sec.drums2:sec.drums, r = this.r, rig = this.rig, el = ELECTRO[this.style], spb = st.spb, tight = el?0:0.004, late = {soul:0.012,hiphop:0.01,lofi:0.016,reggae:0.01,blues:0.01,funk:0.004}[this.style]||0;
  const G = {k:0.95,s:0.8,c:0.6,h:0.42,o:0.4,r:0.42,x:0.34,a:0.34,m:0.55,b:0.32,t:0.7,M:0.7,T:0.75,g:0.65,G:0.65,z:0.55}, D = (n,g,rt,dt) => drumHit(rig,this.kitAt(n),t+(dt||0)+loose(r)*tight,n,g,rt,this.style);
  const fillAt = N-(spb===3?6:st.fill==='light'?4:8), fill = lastBar&&!light&&st.fill!=='none'&&i>=fillAt;
  if(i===0&&bar===0&&st.crash&&!light&&this.sections>1) D('crash',0.55);
  if(fill){ const j = i-fillAt, seq = {rock:[k.s,k.s,'tomH','tomH','tomM','tomM','tomL','tomL'],tom:['tomH','tomH','tomM','tomH','tomM','tomM','tomL','tomL'],light:[k.s,null,k.s,k.s],elec:[k.s,null,k.s,null,k.s,k.s,k.s,k.s],latin:['tomH',null,'tomH','congaH',null,'tomH','congaL','congaL']}[st.fill]||[], n = seq[j%8]; if(n) D(n,0.42+0.4*j/8+(j%2?0:0.08)); if(j%spb===0) D(k.k,0.75); return; }
  for(const p in pat){ const v = vel(pat[p][s%pat[p].length]); if(!v||(light&&!'hxrazm'.includes(p))) continue; const n = k[p]||{h:'hat',o:'hatO',r:'ride',x:'shaker',a:'tamb',m:'rim',b:'bell',t:'tomH',M:'tomM',T:'tomL',g:'congaH',G:'congaL',z:'sBrush',c:'clap'}[p];
    const beat = i%spb===0, off = i%(spb/2)===0, acc = 'hxraz'.includes(p)?(beat?1:off?0.74:0.5):'gG'.includes(p)?(beat?1:0.8):1; D(n,v*G[p]*acc*(el?{h:2.2,o:2.4,c:1.5,x:1.8,r:1.8,k:0.85}[p]||1:'hrxoz'.includes(p)?1.3:1)*(1+loose(r)*0.12)*(light?0.8:1),1+loose(r)*(el?0.004:0.015),('sc'.includes(p)?late:'hrx'.includes(p)?late*0.4:0)+(p==='s'&&st.soft?0.008:0)); }
  // quiet ghost notes between the backbeats
  if(!light&&!el&&['funk','soul','rock','blues','ska'].includes(this.style)&&i%2===1&&r()<0.07) D(k.s,0.16); });

// Bass guitar through a compressor with some extra weight, as on most records
P.lowEnd = function(dest){ if(!this.bus||dest!==this.bus.bass) return dest; if(this.lowIn) return this.lowIn; const c = this.rig.ctx, cp = c.createDynamicsCompressor(), sh = c.createBiquadFilter(), pk = c.createBiquadFilter(); cp.threshold.value = -22; cp.ratio.value = 4; cp.attack.value = 0.015; cp.release.value = 0.14; sh.type = 'lowshelf'; sh.frequency.value = 95; sh.gain.value = HEAVY[this.style]?6:2.5; pk.type = 'peaking'; pk.frequency.value = 850; pk.gain.value = 2.5; cp.connect(sh); sh.connect(pk); pk.connect(dest); return this.lowIn = cp; };
const BASS = {ebass:'bass',pick:'bass',upright:'upright',slap:'bass',dub:'bass',tuba:'tuba',round:'upright'};
swap('bassVoice',function(dest,t,d,m,v,g,pop){ const k = BASS[v], r = this.r||Math.random, lowd = this.lowEnd?this.lowEnd(dest):dest; if(v==='fuzz'){ smp(this.rig,this.chain('bass','fuzz'),t,d,m,'bass',0.9*g,{vel:0.95}); return smp(this.rig,lowd,t,d,m,'bass',0.8*g,{vel:0.8,lp:900}); } if(!k) return was.bassVoice.call(this,dest,t,d,m,v,g,pop);
  const lazy = {soul:0.012,reggae:0.014,blues:0.008,hiphop:0.01,lofi:0.014}[this.style]||0, slide = d>0.35&&r()<0.12?2:0, name = v==='tuba'?(d<0.32?'tubashort':'tuba'):v==='slap'&&pop?'bassshort':k;
  smp(this.rig,lowd,t+lazy+loose(r)*0.004,Math.max(0.06,d*({upright:1.02,round:1.05,dub:1}[v]||0.93)),m,name,1.2*g,{vel:clamp((v==='pick'||v==='slap'?0.85:0.66)+loose(r)*0.1+(pop?0.12:0),0.3,1),lp:v==='dub'?700:v==='round'?1100:v==='ebass'?4200:0,bend:slide,bendT:0.08}); });

// Six-string chord shapes, lowest string first. The nearest root on the E or A string picks the shape.
function frets(pc,iv,lo){ const has = x => iv.includes(x), third = has(3)?3:has(4)?4:has(7)?7:12, sev = has(10)?10:has(11)?11:has(9)?9:12, fifth = has(7)?7:has(6)?6:7; let e = 40+((pc-40)%12+12)%12, a = 45+((pc-45)%12+12)%12;
  const E = [e,e+fifth,e+sev,e+12+third,e+12+fifth,e+24], A = [a,a+fifth,a+sev,a+12+third,a+12+fifth]; if(has(14)){ A[4] = a+14; } return (e-40<=a-45||lo ? E : A).filter((x,i,l)=>l.indexOf(x)===i); }
P.strum = function(name,dest,t,d,notes,up,vel0,o){ const r = this.r, l = up?notes.slice(-4).reverse():notes, gap = (o&&o.gap)||(up?0.009:0.014); let k = 0; for(const m of l){ smp(this.rig,dest,t+k*gap+loose(r)*0.002,d,m,name,0.62,{vel:clamp(vel0-(up?k*0.05:Math.abs(k-2)*0.03)+loose(r)*0.06,0.2,1),det:loose(r)*5,...(o||{})}); k++; } };
// An amp and speaker cabinet. "hot" takes clean strings and overdrives them hard, "warm" takes strings that were recorded overdriven.
P.amp = function(side,fx){ const k = 'amp'+side+fx; if(this.fx[k]) return this.fx[k]; const c = this.rig.ctx, G = this.rig.G, bq = (type,f,q,g) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q||0.7; if(g) b.gain.value = g; return b; }, link = a => { for(let i=0;i<a.length-1;i++) a[i].connect(a[i+1]); return a[0]; };
  const T = {crunch:[2.2,4,1.2,1.5,-1,4,4600],dist:[4,8,1.5,2,-2,4.5,4900],metal:[7,14,1.8,2.6,-7,5.5,5200],doom:[7,14,1.8,3,-3,2,3600],lead:[3,6,1.4,1.6,4,3,4400]}[fx]||[2.2,4,1.2,1.5,0,4,4600];
  const cab = link([bq('highpass',85),bq('peaking',115,1,3),bq('peaking',480,0.9,T[4]),bq('peaking',2500,1,T[5]),bq('lowpass',T[6],0.8),bq('lowpass',T[6]*1.15,0.6),this.pan('guitar',side)]);
  const mk = (pre,kk,post,hp) => { const w = c.createWaveShaper(); w.curve = shape(kk); w.oversample = '2x'; const p = G(post); w.connect(p); p.connect(cab); return link([bq('highpass',hp),bq('peaking',900,0.7,4),G(pre),w]); };
  return this.fx[k] = {hot:mk(T[0],T[1],0.42,130),warm:mk(T[2],T[3],0.5,90)}; };
swap('guitar',function(c,p,s,i,ch,t,N){ const st = this.st.guitar, sd = this.stepDur, R = this.rig, r = this.r; if(c==='.'||c==='-') return; const beat = i%this.st.spb===0, V = 0.7+(beat?0.12:0)+loose(r)*0.08; t += loose(r)*0.005; let low = this.root+ch.root;
  if(st.type==='power'){ while(low>49) low -= 12; while(low<(this.style==='doom'||this.style==='metal'?35:39)) low += 12; const fx = this.style==='doom'?'doom':st.fx, m = c==='m', d = m?sd*0.62:Math.max(0.08,this.hold(p,i,N)*sd*0.94);
    for(const side of [-0.85,0.85]){ const A = this.amp(side,fx), late = side>0?0.009+Math.abs(loose(r))*0.007:0, det = side*4+loose(r)*3; if(m){ for(const x of [low,low+7]) smp(R,A.hot,t+late,Math.min(d,0.085),x,'emily',0.7,{vel:0.85+(beat?0.1:0),det,rel:0.022,lp:1500}); continue; }
      (st.fx==='crunch'?[low,low+7,low+12,ch.iv.includes(4)?low+16:low+12]:[low,low+7,low+12]).forEach((x,k)=>smp(R,A.hot,t+late+k*0.004,d,x,'emily',0.62,{vel:clamp(V+0.14,0,1),det:det+k,rel:0.025})); } return; }
  const dest = st.fx==='surf'||st.fx==='wah'||st.fx==='warm'?this.chain('guitar',st.fx):this.bus.guitar, name = {clean:'emily',steel:'steel',nylon:'archtop',mute:'emily',banjo:'banjo'}[st.v]||'emily', shp = frets(low,ch.iv);
  if(c==='b'){ const f5 = Math.floor(i/8)%2===1; return void smp(R,dest,t,sd*5,shp[f5&&shp[1]?1:0],name,0.8,{vel:0.85}); }
  if(st.type==='arp'){ if(name==='banjo'){ const b = voicing(this.root,ch,64,3), roll = [b[0],b[1],b[2],b[0]+12,b[1],b[2],b[0]+12,b[2]]; return void smp(R,dest,t,sd*2.4,roll[s%8],'banjo',0.8,{vel:s%8===0||s%8===3||s%8===6?0.92:0.68}); }
    const pick = [0,2,3,4,1,3,4,2], n = shp[Math.min(shp.length-1,pick[s%8])]; return void smp(R,dest,t,sd*4,n,name,0.75,{vel:V}); }
  const up = i%4===2||i%2===1; if(this.style==='swing'||this.style==='lounge') return this.strum('jazzgtr',dest,t,this.style==='swing'?sd*1.6:sd*3,shp.slice(0,4),false,V-0.05+(i%8===4?0.12:0),{gap:0.007});
  if(st.type==='top'){ const top = shp.slice(-4), muted = c==='m', short = c==='s'||muted; if(muted) return this.strum(name,dest,t,0.03,top,up,V,{gap:0.004,rel:0.012,hp:500}); return this.strum(name,dest,t,short?Math.min(0.13,sd*0.62):this.hold(p,i,N)*sd,top,up,V+0.06,{gap:short?0.005:0.011,rel:short?0.018:0.08}); }
  const d = c==='s'||c==='m'?sd*0.6:this.hold(p,i,N)*sd; this.strum(name,dest,t,d*1.02,shp,up,V+(beat?0.06:-0.04),{bright:name==='steel'?2.6:2,rel:c==='s'?0.03:0.1}); });

swap('keyVoice',function(dest,t,d,m,v,g){ const R = this.rig, r = this.r||Math.random, V = clamp(0.68+loose(r)*0.1+(g-0.9)*0.4,0.25,1), h = loose(r)*0.005; switch(v){
  case 'organ': return was.keyVoice.call(this,(this.leslie?this.leslie(dest):dest),t+h,d,m,'organ',g);
  case 'strings': return smp(R,dest,t+h,d,m,m<57?'lowstr':'violins',0.8*g,{vel:0.85,a:Math.min(this.style==='metal'?0.12:0.05,d*0.2)});
  case 'pad': smp(R,dest,t+h,d,m,m<57?'lowstr':'violins',0.5*g,{vel:0.8,a:Math.min(0.3,d*0.3),rel:0.3,lp:3500}); return was.keyVoice.call(this,dest,t,d,m,v,g*0.55);
  case 'accordion': for(const x of [-7,8]) smp(R,dest,t+h,d*0.9,m,'reeds',0.5*g,{vel:0.95,det:x,rel:0.03}); return smp(R,dest,t+h,d*0.9,m-12,'reeds',0.25*g,{vel:0.95,rel:0.03}); case 'clav': return was.keyVoice.call(this,dest,t,d,m,v,g);
  case 'ep': return smp(R,this.trem?this.trem(dest):dest,t+h,d,m,'ep',0.8*g,{vel:this.style==='lofi'?0.4:V-0.05,lp:this.style==='lofi'?2200:0}); case 'stab': case 'dark': case 'lead': return was.keyVoice.call(this,dest,t,d,m,v,g);
  default: return note(R,dest,t+h,d,m,v,0.42*g,{rel:0.1,vel:V}); } });
P.leslie = function(dest){ if(!this.rig.ctx.createStereoPanner||dest!==this.bus.keys) return dest; if(this.les) return this.les; const c = this.rig.ctx, p = c.createStereoPanner(), a = this.rig.G(0.86), l = c.createOscillator(), g1 = this.rig.G(0.45), g2 = this.rig.G(0.14); l.frequency.value = this.style==='reggae'?1.1:5.9; l.connect(g1); g1.connect(p.pan); l.connect(g2); g2.connect(a.gain); l.start(); (this.loops = this.loops||[]).push(l); a.connect(p); p.connect(dest); return this.les = a; };
P.trem = function(dest){ if(!this.rig.ctx.createStereoPanner||dest!==this.bus.keys) return dest; if(this.trm) return this.trm; const c = this.rig.ctx, p = c.createStereoPanner(), l = c.createOscillator(), g = this.rig.G(0.35); l.frequency.value = 4.2; l.connect(g); g.connect(p.pan); l.start(); (this.loops = this.loops||[]).push(l); p.connect(dest); return this.trm = p; };

const HORN = {sax:['tenor','tenorshort'],trombone:['trombone','tromboneshort'],flute:['flute','flute'],mutetrumpet:['mutetpt','mutetpt'],trumpet:['trumpet','trumpetshort']};
swap('horn',function(dest,t,d,m,v,g,from){ const R = this.rig, r = this.r||Math.random, long = d>0.3, blow = (n,x,vv,o) => smp(R,dest,t+0.004+Math.abs(loose(r))*0.009,Math.max(0.07,d*0.95),x,HORN[n][long?0:1],1.5*g*vv,{vel:long?0.86:0.97,bend:long&&r()<0.4?0.6:0,bendT:0.05,rel:0.045,det:loose(r)*8,...o});
  if(v==='section'){ blow('trumpet',m,0.7); blow('sax',m-(m>72?12:0),0.55); blow('trombone',m>62?m-12:m,0.6); return; } if(v==='trombone') return blow('trombone',m-(m>62?12:0),1,{bend:long?1.4:0,bendT:0.09}); return blow(HORN[v]?v:'trumpet',m,1,v==='sax'?{bend:from?clamp(m-from,-3,3)*0.6:0.8}:{}); });

// The front line: a voice, doubled by the instrument that suits the genre
swap('melody',function(part,cfg,notes,s,t,g=1){ if(part!=='vocals') return was.melody.call(this,part,cfg,notes,s,t,g); const F = FRONT[this.style]||{voice:1}, r = this.r; for(const n of notes) if(n.s===s){ const d = n.d*this.stepDur*0.95, prev = this.lastM&&Math.abs(this.lastM-n.m)<8?this.lastM:0; this.lastM = n.m; const tt = t+0.008+loose(r)*0.008;
    if(F.chop) smp(this.rig,this.bus.vocals,tt,Math.min(d,this.stepDur*1.6),low(n.m),'voice',1.1*n.v,{vel:0.95,rel:0.05,a:0.004}); else if(F.voice) sing(this.rig,this.bus.vocals,tt,d,n.m,cfg.v==='shout'||cfg.v==='gruff'?'sing':cfg.v,0.62*n.v*F.voice,n.w,prev);
    if(F.lay){ const [name,lv,o] = F.lay, up = name==='trumpet'||name==='clarinet'||name==='flute'||name==='fiddle'?(n.m<62?12:0):0; if(o.fx) smp(this.rig,this.leadAmp(),tt,d,n.m+(n.m<60?12:0),name,0.7*lv*n.v,{vel:0.95,bend:n.d>2?1:0.3,vib:n.d>2?26:0,rel:0.04}); else smp(this.rig,this.bus.vocals,tt+0.006,d,n.m+up,name,0.7*lv*n.v,{vel:0.9,vib:n.d>2?(o.vib||0):0,bend:o.bend&&n.d>2?o.bend:prev?clamp(n.m-prev,-2,2)*0.4:0,rel:0.06}); } return; } });
P.leadAmp = function(){ if(this.fx.leadAmp) return this.fx.leadAmp; const c = this.rig.ctx, G = this.rig.G, w = c.createWaveShaper(), lp = c.createBiquadFilter(), pk = c.createBiquadFilter(), hp = c.createBiquadFilter(); w.curve = shape(7); w.oversample = '2x'; hp.type = 'highpass'; hp.frequency.value = 160; pk.type = 'peaking'; pk.frequency.value = 1100; pk.gain.value = 4; lp.type = 'lowpass'; lp.frequency.value = 4600; const a = G(3.2), b = G(0.4); hp.connect(a); a.connect(w); w.connect(pk); pk.connect(lp); lp.connect(b); b.connect(this.bus.vocals); return this.fx.leadAmp = hp; };
// A song has a verse and a chorus that come back. Now and then the band moves on to a new one.
P.newSection = function(){ was.newSection.call(this); const sec = this.sec; this.song = this.song||{}; const k = sec.kind, m = this.song[k]; if(m&&this.sections%14!==0&&m.bars===sec.bars){ sec.chords = m.chords; sec.vox = m.vox; sec.hook = m.hook; sec.bass = m.bass; if(this.r()<0.6){ sec.guitar = m.guitar; sec.keys = m.keys; } } else { if(this.sections%14===0) this.song = {}; this.song[k] = sec; } };

// Loudness of each part in each genre when playing the recordings. Measured and set by test/content/mix.js.
const MIX = {"rock":{"drums":0.32,"bass":0.341,"guitar":0.104,"keys":0.2,"decks":0.161,"horn":0.455,"vocals":0.274,"backing":0.259},"pop":{"drums":0.29,"bass":0.162,"guitar":0.918,"keys":0.229,"decks":0.317,"horn":0.503,"vocals":0.713,"backing":0.274},"punk":{"drums":0.293,"bass":0.283,"guitar":0.083,"keys":0.275,"decks":0.174,"horn":0.801,"vocals":0.249,"backing":0.404},"metal":{"drums":0.177,"bass":0.262,"guitar":0.083,"keys":0.211,"decks":0.224,"horn":0.428,"vocals":0.191,"backing":0.268},"doom":{"drums":0.46,"bass":0.243,"guitar":0.114,"keys":0.173,"decks":0.148,"horn":0.363,"vocals":0.346,"backing":0.263},"country":{"drums":0.243,"bass":0.23,"guitar":0.242,"keys":0.295,"decks":0.342,"horn":0.442,"vocals":0.711,"backing":0.319},"blues":{"drums":0.311,"bass":0.374,"guitar":0.297,"keys":0.238,"decks":0.383,"horn":1.078,"vocals":0.765,"backing":0.285},"reggae":{"drums":0.278,"bass":0.707,"guitar":0.897,"keys":0.536,"decks":0.386,"horn":0.733,"vocals":0.656,"backing":0.332},"house":{"drums":0.188,"bass":0.184,"guitar":0.64,"keys":0.269,"decks":0.198,"horn":0.499,"vocals":0.525,"backing":0.27},"techno":{"drums":0.16,"bass":0.113,"guitar":0.502,"keys":0.189,"decks":0.161,"horn":0.497,"vocals":0.561,"backing":0.265},"dnb":{"drums":0.3,"bass":0.161,"guitar":0.451,"keys":0.24,"decks":0.225,"horn":0.438,"vocals":0.403,"backing":0.259},"bluegrass":{"drums":0.087,"bass":0.146,"guitar":0.223,"keys":0.483,"decks":0.303,"horn":0.463,"vocals":0.745,"backing":0.318},"swing":{"drums":0.21,"bass":0.175,"guitar":0.227,"keys":0.332,"decks":0.276,"horn":0.348,"vocals":1.028,"backing":0.308},"salsa":{"drums":0.396,"bass":0.255,"guitar":0.269,"keys":0.321,"decks":0.326,"horn":0.438,"vocals":0.732,"backing":0.409},"soul":{"drums":0.29,"bass":0.509,"guitar":0.684,"keys":0.109,"decks":0.348,"horn":0.548,"vocals":0.679,"backing":0.272},"lofi":{"drums":0.187,"bass":0.24,"guitar":0.404,"keys":0.139,"decks":0.213,"vocals":0.438,"backing":0.276},"polka":{"drums":0.181,"bass":0.424,"guitar":0.344,"keys":0.553,"decks":0.33,"horn":0.855,"vocals":1.013,"backing":0.424},"surf":{"drums":0.232,"bass":0.238,"guitar":0.5,"keys":0.436,"decks":0.264,"horn":0.453,"vocals":0.507,"backing":0.22},"prog":{"drums":0.274,"bass":0.26,"guitar":0.106,"keys":0.102,"decks":0.267,"vocals":0.682,"backing":0.259},"hiphop":{"drums":0.285,"bass":0.134,"guitar":0.331,"keys":0.157,"decks":0.265,"horn":0.408,"vocals":0.49,"backing":0.442},"disco":{"drums":0.264,"bass":0.299,"guitar":0.384,"keys":0.189,"decks":0.305,"horn":0.441,"vocals":0.764,"backing":0.431},"synthpop":{"drums":0.27,"bass":0.114,"guitar":0.594,"keys":0.15,"decks":0.18,"horn":0.482,"vocals":0.69,"backing":0.251},"ska":{"drums":0.276,"bass":0.429,"guitar":0.883,"keys":0.447,"decks":0.296,"horn":0.348,"vocals":0.866,"backing":0.424},"funk":{"drums":0.255,"bass":0.351,"guitar":0.486,"keys":0.247,"decks":0.347,"horn":0.38,"vocals":1.01,"backing":0.531},"lounge":{"drums":0.358,"bass":0.21,"keys":0.175,"guitar":0.58}};/*MIX*/
const mixOf = (style,part) => bank&&MIX[style]&&MIX[style][part]!==undefined ? MIX[style][part] : LEVEL[part];

// ================================================================ the live player
let rig = null, cur = null, old = [], timer = null, want = null, vols = {music:0.6,sfx:0.8}, broken = false, away = false, jamStyle = null, soloIdx = 0, soloLast = 0;
const safe = fn => (...a) => { try{ return fn(...a); }catch(e){ if(LU.debugAudio) console.warn('audio',e); } };
const curve = v => v*v*1.5; // slider position to loudness, 0.6 is gentle
const genreOf = id => LU.data && LU.data.genres.find(g=>g.id===id);
const JAMS = ['funk','blues','soul','reggae','rock','lofi'];
function pump(){ if(!rig||rig.ctx.state!=='running') return; const now = rig.ctx.currentTime, hidden = typeof document!=='undefined'&&document.hidden, ahead = hidden?2.4:0.22; // hidden tabs only get a tick each second
  if(cur){ if(cur.next<now-0.02) cur.skipTo(now+0.05); cur.schedule(now+ahead); }
  if(old.length) old = old.filter(o=>{ if(now>o.end){ o.track.dispose(); return false; } return true; }); }
let waited = false, late = ''; const wantStyle = () => !want ? '' : want.genre&&S[want.genre]&&want.mode!=='lounge' ? want.genre : want.mode==='jam' ? jamStyle : 'lounge';
function apply(){ if(!rig||!want) return; if(bankState===1&&!waited) return; // give the recordings a moment to arrive
  const now = rig.ctx.currentTime+0.03, {mode,players} = want; let style = want.genre&&S[want.genre]?want.genre:null, g = style&&genreOf(style);
  if(!style||mode==='lounge'){ if(mode==='jam'){ jamStyle = jamStyle||JAMS[Math.floor(Math.random()*JAMS.length)]; style = jamStyle; g = genreOf(style); } else { style = 'lounge'; g = null; } } if(mode!=='jam') jamStyle = null;
  if(bank&&!(cur&&cur.style===style)&&!needs(style).every(got)&&late!==style){ const w = want; let done = false; const go = () => { if(done) return; done = true; if(want===w||wantStyle()===style){ late = style; apply(); late = ''; } }; fetchFor(style).then(go); setTimeout(go,9000); return; }
  if(cur&&cur.style===style){ if(cur.mode!==mode||cur.key!==String(players)) cur.setMode(mode,players,now); cur.key = String(players); return; }
  if(cur){ cur.stop(now,1.1); old.push({track:cur,end:now+4}); }
  cur = new Track(rig,style,g,{}); cur.setMode(mode,players,now,true); cur.key = String(players); cur.start(now+(old.length?0.25:0.05),old.length?0.7:1.2); pump(); }
const unlock = safe(()=>{ if(broken) return; if(!rig){ const AC = globalThis.AudioContext||globalThis.webkitAudioContext; if(!AC||typeof AudioBuffer==='undefined'){ broken = true; return; }
    let ctx; try{ ctx = new AC({latencyHint:'interactive'}); }catch(e){ broken = true; return; } rig = makeRig(ctx); setVolumes(vols); loadBank(); onBank.push(()=>{ if(cur){ cur.stop(rig.ctx.currentTime+0.05,1.1); old.push({track:cur,end:rig.ctx.currentTime+4}); cur = null; } apply(); }); if(bankState!==1) onBank.splice(0).forEach(f=>f()); else setTimeout(()=>{ waited = true; apply(); },9000); timer = setInterval(safe(pump),45);
    if(typeof document!=='undefined') document.addEventListener('visibilitychange',safe(pump)); apply(); }
  if(rig.ctx.state==='suspended'&&!away) rig.ctx.resume().catch(()=>{}); });
const setVolumes = safe(v=>{ if(!v) return; for(const k of ['music','sfx']) if(isFinite(v[k])&&v[k]!==null) vols[k] = clamp(+v[k],0,1); if(rig){ const t = rig.ctx.currentTime; rig.music.gain.setTargetAtTime(curve(vols.music),t,0.03); rig.sfx.gain.setTargetAtTime(curve(vols.sfx)*0.8,t,0.03); } });
const music = safe(o=>{ o = o||{}; want = {genre:o.genre||null,mode:['lounge','write','record','mix','jam'].includes(o.mode)?o.mode:'lounge',players:(Array.isArray(o.players)?o.players:[]).filter(p=>PARTS.includes(p)).sort()}; apply(); });
const suspend = safe(()=>{ away = true; if(rig) rig.ctx.suspend().catch(()=>{}); });
const resume = safe(()=>{ away = false; if(rig) rig.ctx.resume().then(safe(pump)).catch(()=>{}); });

// ---------------------------------------------------------------- little sounds
function playSfx(R,name){ const t = R.ctx.currentTime+0.004, d = R.sfx, n = (m,at2,len,g,o) => tone(R,d,t+at2,len,m,Object.assign({w:'triangle',g,a:0.003,r:0.05},o)), bell = (m,a,g) => note(R,d,t+a,0.7,m,'glass',g), drum = (k,a,g,rt) => drumHit(R,d,t+a,k,g,rt), j = Math.random();
  switch(name){
    case 'tap': n(76+j*2,0,0.02,0.22,{w:'sine',r:0.02}); return drum('rim',0,0.16,1.3);
    case 'open': n(67,0,0.04,0.18); n(74,0.05,0.06,0.18); return;
    case 'close': n(74,0,0.04,0.16); n(67,0.05,0.06,0.16); return;
    case 'point': { const p = [72,74,76,79,81,84][Math.floor(j*6)]; return note(R,d,t,0.12,p,'marimba',0.22); }
    case 'gold': bell(84,0,0.2); bell(88,0.06,0.2); bell(91,0.12,0.24); return;
    case 'coin': n(83,0,0.05,0.13,{w:'square',f:5000}); n(88,0.06,0.16,0.13,{w:'square',f:5000,s:0.2,d:0.08}); return;
    case 'buy': drum('tamb',0,0.4); drum('kSoft',0,0.4); n(72,0.05,0.06,0.16); n(76,0.11,0.06,0.16); bell(84,0.18,0.24); return;
    case 'error': n(52,0,0.09,0.24,{w:'square',f:900}); n(48,0.12,0.14,0.24,{w:'square',f:800}); return;
    case 'phase': [67,72,76].forEach((m,i)=>note(R,d,t+i*0.07,0.4,m,'vibes',0.26)); return;
    case 'release': [60,64,67,72].forEach((m,i)=>note(R,d,t+i*0.05,0.8,m,'steel',0.32)); drum('crash',0.2,0.25); n(84,0.22,0.3,0.12,{w:'sawtooth',n:2,f:3000}); return;
    case 'number1': [[60,0],[64,0.13],[67,0.26],[72,0.39],[67,0.6],[72,0.73]].forEach(([m,a],i)=>[0,4,7].forEach(x=>n(m+x-(i%2&&x===4?1:0),a,i===5?0.9:0.1,0.11,{w:'brass',n:2,f:2600,r:0.07}))); for(let i=0;i<7;i++) drum('sRock',i*0.06+0.3,0.12+i*0.03); drum('crash',0.73,0.4); drum('kRock',0.73,0.6); [84,88,91,96].forEach((m,i)=>bell(m,0.85+i*0.09,0.16)); return;
    case 'levelup': [60,64,67,72,76,79].forEach((m,i)=>n(m,i*0.065,0.1,0.15,{w:'square',f:3200})); bell(84,0.42,0.28); bell(91,0.42,0.18); return;
    case 'drink': drum('hatO',0,0.4,1.4); for(let i=0;i<4;i++) tone(R,d,t+0.16+i*0.11,0.05,50+i*3,{w:'sine',g:0.34,r:0.02,from:42+i*3,gl:0.02}); bell(86,0.62,0.16); return;
    case 'hire': [64,67,71,76].forEach((m,i)=>note(R,d,t+i*0.06,0.6,m,'nylon',0.4)); drum('clap',0.26,0.35); drum('clap',0.4,0.35); return;
    case 'challenge': [72,79,76,84].forEach((m,i)=>bell(m,i*0.08,0.2)); return;
    case 'soloHit': return note(R,d,t,0.1,84+Math.floor(j*3)*3,'marimba',0.2);
    case 'soloRed': return n(45,0,0.09,0.24,{w:'sawtooth',f:700,q:4});
    case 'soloEnd': drum('crash',0,0.42); drum('kRock',0,0.6); drum('tomL',0,0.4); [48,55,60,64,67].forEach((m,i)=>note(R,d,t+i*0.012,1.3,m,'steel',0.24)); return;
    case 'whoosh': case 'splash': { const s = R.ctx.createBufferSource(), b = R.ctx.createBiquadFilter(), g = R.ctx.createGain(), sp = name==='splash', len = sp?0.5:0.24; s.buffer = buffer('noise',sr=>{ const a = new Float32Array(Math.floor(sr*0.7)); for(let i=0;i<a.length;i++) a[i] = nz()*0.7; return a; }); b.type = 'bandpass'; b.Q.value = 1.1;
      b.frequency.setValueAtTime(sp?2600:500,t); b.frequency.exponentialRampToValueAtTime(sp?380:2600,t+len); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(sp?0.42:0.2,t+(sp?0.01:len*0.5)); g.gain.setTargetAtTime(0,t+(sp?0.05:len*0.6),sp?0.13:0.04); s.connect(b); b.connect(g); g.connect(d); s.start(t); s.stop(t+0.68);
      if(sp) for(let i=0;i<6;i++) tone(R,d,t+0.12+i*0.07+Math.random()*0.03,0.03,70+Math.random()*20,{w:'sine',g:0.1,r:0.02,from:62,gl:0.012}); return; }
  } }
const sfxLast = {};
const sfx = safe(name=>{ if(!rig||away||rig.ctx.state!=='running'||vols.sfx<=0) return; const now = rig.ctx.currentTime; if(sfxLast[name]&&now-sfxLast[name]<0.035) return; sfxLast[name] = now; playSfx(rig,name); });

// ---------------------------------------------------------------- solo licks: each tap plays two or three quick notes in key, climbing with the meter
function playSolo(R,track,inst,level,rnd){ const t = R.ctx.currentTime+0.005, scale = track?(track.lead.length>5&&track.scale===SCALES.major?SCALES.majpent:track.lead.length>5?SCALES.minpent:track.lead):SCALES.minpent, root = track?track.root:45, sd = track?clamp(track.stepDur,0.055,0.11):0.08, d = R.duck.gain; level = clamp(+level||0,0,1);
  d.cancelScheduledValues(t); d.setTargetAtTime(0.62,t,0.03); d.setTargetAtTime(1,t+0.7,0.3); if(!R.soloBus){ R.soloBus = R.G(0.62); R.soloBus.connect(R.music); const rs = R.G(0.3); R.soloBus.connect(rs); rs.connect(R.rev); } const bus = R.soloBus;
  if(t-soloLast>1.4) soloIdx = 0; soloLast = t;
  if(inst==='drums'){ const kit = ['tomH','sRock','tomM','tomL','sTight','tomM'], n = level>0.6?3:2; for(let i=0;i<n;i++) drumHit(R,bus,t+i*sd,kit[(soloIdx++)%kit.length],0.62+level*0.25); if(level>0.8&&soloIdx%8<2) drumHit(R,bus,t,'crash',0.35); drumHit(R,bus,t,'kRock',0.6); return; }
  const V = track||{r:rnd}; if(inst==='decks'){ const T = Track.prototype.scratch; T.call({rig:R,r:rnd},bus,t,0.95,level>0.5); if(level>0.5) T.call({rig:R,r:rnd},bus,t+sd*1.3,0.8,true); return; }
  const lo = {bass:0,guitar:24,keys:24,horn:12,vocals:12,backing:12}[inst]; if(lo===undefined) return; const base = inst==='bass'?((root-28)%12+12)%12+28:root+lo-((root>47)?12:0), L = scale.length, count = level>0.65?3:2;
  for(let i=0;i<count;i++){ const target = Math.round(level*L*1.6), wig = [0,1,2,1,3,2,4,2][soloIdx++%8], k = Math.max(0,target+wig-1), m = base+scale[k%L]+12*Math.floor(k/L), at2 = t+i*sd, len = i===count-1?0.26:sd*0.95, g = 0.8+level*0.2, P = Track.prototype;
    const fake = {rig:R,bus:{guitar:bus,bass:bus,keys:bus,horn:bus,vocals:bus},fx:R.soloFx||(R.soloFx={}),chain:P.chain,bpm:120};
    if(inst==='bass') P.bassVoice.call(fake,bus,at2,len,m+(k>3?0:12),'slap',g,k%2===1); else if(inst==='guitar') note(R,P.chain.call(fake,'guitar',track&&['country','bluegrass','surf','reggae','salsa','lofi','swing'].includes(track.style)?'warm':'lead'),at2,len,m,'drive',0.62*g,{bend:i===count-1});
    else if(inst==='keys'){ const kv = track?track.st.keys.v:'piano'; P.keyVoice.call(fake,bus,at2,len,m,['organ','accordion','ep','piano','honky'].includes(kv)?kv:'lead',2.1*g); } else if(inst==='horn') P.horn.call(fake,bus,at2,len,m+(m<58?12:0),track&&track.st.horn.v==='trombone'?'trombone':'sax',0.55*g);
    else sing(R,bus,at2,len,m+(m<55?12:0),track&&track.st.vocals.v!=='rap'?track.st.vocals.v:'soul',0.8*g,'aeoia'[k%5]); } }
const solo = safe((inst,level)=>{ if(!rig||away||rig.ctx.state!=='running') return; if(!cur) return playSolo(rig,null,inst,level,Math.random); playSolo(rig,cur,inst,level,Math.random); });

// ---------------------------------------------------------------- test hook: render to a buffer, faster than real time
async function render(o){ if(!bankState) loadBank(); if(bankState===1) await new Promise(f=>onBank.push(f)); if(bank&&o.genre) await fetchFor(o.genre); const sr = 44100, sec = o.seconds||12, ctx = new OfflineAudioContext(2,Math.floor(sr*sec),sr), R = makeRig(ctx), rnd = LU.rng(o.seed||1); R.music.gain.value = curve(o.music===undefined?0.6:o.music); R.sfx.gain.value = curve(o.sfxVol===undefined?0.8:o.sfxVol)*0.8;
  let tr = null; if(o.genre){ const g = genreOf(o.genre); tr = new Track(R,o.genre,g,{rng:rnd}); tr.setMode(o.mode||'mix',o.players||[],0,true); if(o.only){ for(const p in tr.bus){ tr.level[p] = p===o.only?1:0; tr.bus[p].gain.value = p===o.only?(o.gain||mixOf(o.genre,p)):0; } } if(o.section) tr.want = o.section; tr.start(0.02,o.fade||0.05); if(o.live){ tr.schedule(0.25); for(let x=0.2;x<sec-0.1;x+=0.2) ctx.suspend(x).then(()=>{ tr.schedule(ctx.currentTime+0.25); ctx.resume(); }); } else tr.schedule(sec); } if(o.sfx) playSfx(R,o.sfx); if(o.solo) playSolo(R,tr,o.solo,o.level||0.5,rnd); return ctx.startRendering(); }

if(typeof document!=='undefined'&&typeof fetch==='function'&&/^http/.test(location.protocol)) loadBank();
LU.audio = {_give:(name,v)=>{ gifts[name] = v; },_smp:(ctx,...a)=>smp({ctx},ctx.destination,...a),unlock,setVolumes,music,sfx,solo,suspend,resume,_render:render,_styles:S,_trim:TRIM,_mix:MIX,_level:LEVEL,_bank:()=>['waiting','loading','on','not available'][bankState],_needs:needs,_pack:pack,_credit:()=>'Instruments are recordings of real players. Electric piano based on samples from jRhodes3d by Jeffrey Learman (github.com/sfzinstruments/jlearman.jRhodes3d), CC BY 4.0. The rest are public domain or CC0: Karoryfer Samples, Versilian Studios, Virtuosity Drums, Akai, Sonic Pi.',_packs:packs,preload:l=>{ loadBank(); const run = () => { if(bank) (l||[]).filter(g=>S[g]).reduce((p,g)=>p.then(()=>fetchFor(g)),Promise.resolve()); }; if(bankState===1) onBank.push(run); else run(); },_state:()=>({ready:!!rig,ctx:rig&&rig.ctx.state,time:rig&&rig.ctx.currentTime,style:cur&&cur.style,mode:cur&&cur.mode,next:cur&&cur.next,level:cur&&cur.level,cached:cache.size})};
})();
