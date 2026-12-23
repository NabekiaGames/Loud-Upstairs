// Things to change before sharing the game. No other code here.
globalThis.LU = globalThis.LU||{};
LU.config = {
  build:2,   // goes up by one with every release; version.txt and the change log use the same number
  // Private bug inbox. The downloaded game can send to it. The web page may not, so there players copy the report instead.
  inbox:'https://loud-upstairs-bugs.nabekiagames.workers.dev/'
};
// The last few errors, for bug reports
LU.errors = [];
(function(){ const add = (m,s) => { m = String(m||'Unknown error').slice(0,300); const l = LU.errors[LU.errors.length-1]; if(l&&l.m===m){ l.n++; return; } LU.errors.push({m,s:String(s||'').slice(0,400),n:1,t:new Date().toISOString()}); if(LU.errors.length>8) LU.errors.shift(); };
if(typeof addEventListener==='function'){ addEventListener('error',e=>{ if(e.message) add(e.message,e.error&&e.error.stack||(e.filename+':'+e.lineno)); }); addEventListener('unhandledrejection',e=>add(e.reason&&e.reason.message||e.reason,e.reason&&e.reason.stack)); }
const was = console.error; console.error = (...a) => { const e = a.find(x=>x instanceof Error); add(e?e.message:a.map(String).join(' '),e&&e.stack); was.apply(console,a); }; })();
