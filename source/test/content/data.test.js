require('../../src/core.js'); require('../../src/data.js');
const assert=require('assert'),D=LU.data,ids=a=>a.map(x=>x.id),uniq=a=>assert.equal(new Set(a).size,a.length,a.join());
const N=(a,n)=>assert.equal(a.length,n); N(D.genres,24);N(D.themes,48);N(D.instruments,10);N(D.furniture,4);N(D.courses,15);N(D.ads,3);N(D.quirks,14);N(D.cities,12);
for(const k of ['genres','themes','instruments','furniture','courses','ads','quirks','families'])uniq(ids(D[k]));

const I=ids(D.instruments).filter(i=>i!='desk'&&i!='console'),F=ids(D.families),S=LU.STATS.map(s=>s.id);
const cnt={};
for(const g of D.genres){assert(F.includes(g.family));N(g.slots,6);uniq(g.slots);g.slots.forEach(s=>assert(I.includes(s)));
 const t=D.themes.map(t=>D.match(g.id,t.id));const c=[0,1,2,3].map(k=>t.filter(x=>x==k).length);assert(c[3]>=5&&c[3]<=11);assert(c[0]>=3&&c[2]>=4,g.id);
 D.themes.forEach(th=>{if(D.match(g.id,th.id)==3)cnt[th.id]=(cnt[th.id]||0)+1});
 assert.equal(c.reduce((a,b)=>a+b),48);}
// every id written in the match table is real: 24 rows x sizes must equal the parsed sizes
const src=require('fs').readFileSync(__dirname+'/../../src/data.js','utf8');
for(const m of src.match(/^  \w+: *'[a-z ]+\|[a-z ]+\|[a-z ]+'/gm)){const w=m.split("'")[1].split(/[ |]/);uniq(w);w.forEach(x=>assert(ids(D.themes).includes(x),x));}
console.log('perfects per theme',cnt);
D.instruments.forEach(i=>i.stats.forEach(s=>assert(S.includes(s))));
D.courses.forEach(c=>{const v=Object.values(c.gain).reduce((a,b)=>a+b);Object.keys(c.gain).forEach(s=>assert(S.includes(s)));assert(v>=1&&v<=1.6001);assert(c.time>=5&&c.time<=10&&c.tier>=1&&c.tier<=5&&c.energy>=1&&c.energy<=2)});
D.quirks.forEach(q=>{if(q.effect.stat)assert(S.includes(q.effect.stat));if(q.effect.family)assert(F.includes(q.effect.family))});
assert(!/[\u2013\u2014]|\p{Extended_Pictographic}/u.test(src));
const cn=new Set;for(let i=0;i<6000;i++)cn.add(D.cityName(i));N([...cn],6000);
const r=LU.rng(+process.argv[2]||7);
const all=f=>{const s=new Set;for(let i=0;i<120000;i++)s.add(f());return s};
const G=()=>LU.pick(D.genres,r).id,T=()=>LU.pick(D.themes,r).id;
const titles=all(()=>D.songTitle(G(),T(),r)),bands=all(()=>D.bandName(r)),people=all(()=>D.personName(r)),rivals=all(()=>D.rivalBand(r));
const ml=s=>[...s].sort((a,b)=>b.length-a.length)[0];
console.log('unique',titles.size,bands.size,people.size,rivals.size,'| longest',ml(titles),'|',ml(bands),'|',ml(people),'|',ml(rivals));
[...titles,...bands,...people].forEach(t=>assert(!/[{}]|undefined|  /.test(t),t));
if(process.argv.includes('-v')){
 for(let i=0;i<60;i++){const g=G(),t=T();console.log(g+'/'+t+': '+D.songTitle(g,t,r))}
 console.log([...Array(30)].map(()=>D.bandName(r)).join(' | '));console.log([...Array(30)].map(()=>D.personName(r)).join(' | '));console.log([...Array(30)].map(()=>D.rivalBand(r)).join(' | '));
 console.log([...Array(30)].map((_,i)=>D.cityName(i+12)).join(', '));
 for(let i=0;i<30;i++){const g=G(),t=T(),m=D.match(g,t),s=r();console.log(g,t,m,s.toFixed(2),D.reviews(s,m,{genre:g,theme:t,weakest:LU.pick(S,r),strongest:LU.pick(S,r),repeat:r()<.15,hot:r()<.2},r).map(x=>x.who+': '+x.text).join(' || '))}
}
for(const k of 'song_genre song_theme solos top perfect insp train fans upgrade points'.split(' ')){const c=D.challengeText({kind:k,params:{genre:'ska',theme:'sea',n:3,rank:5,stat:'mel'},goal:1});assert(c&&!/undefined/.test(c));if(process.argv.includes('-v'))console.log(c)}
module.exports={titles,bands,people,rivals};console.log('data ok');
