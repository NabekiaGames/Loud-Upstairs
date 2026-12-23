// The story: who is in it, what they say, and what has to be done. Text and numbers only; the engine keeps score and the menus show it.
(function(){
const LU = globalThis.LU;

// Rival labels. Each opens a better studio now and then ("every" is minutes), and its songs get stronger with it.
const labels = [
  {id:'tin',     name:'Tin Roof Tapes',        color:'#e08a3c', power:.8,  every:9,   motto:'Recorded in a garage. Approved by a goat.', acts:['The Gate Won\'t Shut','Little Lou','Hay Fever Pitch','Three Good Buckets','The Rusty Hinges'], up:['bought a second microphone','fixed the garage door','taught the goat to count in','borrowed a better van']},
  {id:'parade',  name:'Parade Street Records', color:'#d9413a', power:.84, every:8.5, motto:'Forty trombones. No excuses.', acts:['The Second Battalion Brass','Sergeant Melody','Left Right Left','The Shiny Buttons','Private Tuba'], up:['ordered ten more trombones','now rehearses at dawn','polished everything twice','hired a drum major']},
  {id:'neon',    name:'Neon Harbour',          color:'#22c3c9', power:.88, every:8,   motto:'the bass goes further over water', acts:['tide.exe','Buoy Meets World','Low Pass Lighthouse','Salt Modem','Dockside 9000'], up:['bolted a new synth to the boat','found a deeper harbour','learned to sample fog','got a bigger bass speaker']},
  {id:'velvet',  name:'Hotel Velvet',          color:'#9b4dd6', power:.92, every:7.5, motto:'Checkout is never.', acts:['The Midnight Porters','Room 12 and a Half','Oriel\'s Orchestra','The Do Not Disturbs','Cha Cha Concierge'], up:['tuned both grand pianos','hired a singing doorman','opened a new ballroom','made the lift play in key']},
  {id:'gold',    name:'Goldleaf Records',      color:'#e6b422', power:.96, every:6.5, motto:'If it glitters, we own it.', acts:['Marnie Vale','Marble Fountain','The Shareholders','Prestige','Solid Gold Voss'], up:['built another studio','bought a roomful of songwriters','hired a famous producer','added a second waterfall']}
];

// who: name, how to draw them (where the random look starts, then fixed parts), colour of the name tag
const cast = {
  dot:    {name:'Dot',            color:'#ff4f8b'},
  finch:  {name:'Mr Finch',       color:'#8aa0b8', from:[57,'jazz'],  fix:{skin:'#ffd6b8',hair:{s:'slick',c:'#7d4526',c2:'#8f5a38'},wear:{s:'round',c:'#2a1433'},facial:null,lip:null,mouth:'flat',top:{s:'suit',c:'#8a95ad',c2:'#fff3dc',p:'note'},legs:{s:'suit',c:'#8a95ad',c2:'#8a95ad'},neck:{s:'bowtie',c:'#35a05f'},ear:null,hat:null,gloves:null,shoes:{s:'loafer',c:'#2f2740',c2:'#fff3dc'}}},
  lou:    {name:'Big Lou',        color:'#e08a3c', from:[15,'country']},
  little: {name:'Little Lou',     color:'#f0b04a', from:[36,'country']},
  peach:  {name:'Colonel Peach',  color:'#d9413a', from:[106,'jazz'], fix:{top:{s:'tux',c:'#d9413a',c2:'#ffc928',p:'note'},legs:{s:'suit',c:'#fff3dc',c2:'#fff3dc'},wear:null,facial:null}},
  nix:    {name:'nix',            color:'#22c3c9', from:[22,'electronic']},
  oriel:  {name:'Madame Oriel',   color:'#9b4dd6', from:[8,'jazz'],   fix:{neck:{s:'boa',c:'#ff8fc0'},mouth:'smirk'}},
  marnie: {name:'Marnie Vale',    color:'#ff8fc0', from:[50,'pop'],   fix:{hair:{s:'bob',c:'#ff8fc0',c2:'#ffd0e4'},mouth:'smile'}},
  voss:   {name:'Sterling Voss',  color:'#e6b422', from:[57,'jazz'],  fix:{skin:'#f9c79f',hair:{s:'slick',c:'#e4e0ea',c2:'#ffffff'},hat:null,wear:null,facial:'pencil',beardc:'#8e8a9c',lip:null,mouth:'smirk',top:{s:'suit',c:'#e6b422',c2:'#fff3dc',p:'note'},legs:{s:'suit',c:'#e6b422',c2:'#e6b422'},neck:{s:'tie',c:'#8e1f3f'},ear:null,gloves:null,shoes:{s:'loafer',c:'#8a5230',c2:'#fff3dc'}}}
};
const looks = {};
const look = who => { const c = cast[who]; if(!c||!c.from) return null; return looks[who] = looks[who]||Object.assign(LU.chars.randomLook(LU.rng(c.from[0]),c.from[1]),c.fix||{}); };

// Friends give a small bonus for the rest of the game
const perks = {
  tin:    {name:'Tin Roof\'s van',     text:'Your songs win 15% more fans.',            fans:1.15},
  parade: {name:'Forty trombones',     text:'Solos score 15% more.',                    solo:1.15},
  neon:   {name:'nix at the desk',     text:'Mixing makes 15% more points.',            mix:1.15},
  velvet: {name:'A suite at the Velvet',text:'Your songs sell 10% better.',              sales:1.1},
  finch:  {name:'Mr Finch\'s small print',text:'Everything in the store costs 8% less.', shop:.92},
  marnie: {name:'Marnie on the sofa',  text:'Writing makes 15% more points.',           write:1.15}
};

// Lines are [who, what]. 'n' is the narrator, 'a' and 'b' are two people from the player's band. {band} {city} {a} {b} are filled in.
// Missions: kind, and a goal. x means "times what you usually manage", worked out when the chapter opens, so the story fits every pace.
const chapters = [
{ id:'room', title:'The Room Upstairs', lead:'tin', blurb:'A new band moves in above the laundry. Somebody else wants the building.',
  intro:[['n','Above a laundry, on a street nobody puts on postcards, there is a room with a very good echo.'],['dot','So you\'re the new tenants. I\'m Dot. I own the laundry downstairs, and the pipes that bang.'],['dot','Rent is due on the first. Noise is allowed until ten. Quiet is allowed too, but I\'ve never seen it tried.'],['a','Is that a mixing desk under those towels?'],['dot','It came with the building. So did I, more or less.'],['dot','Go on, then. Make something. The dryers could do with the company.']],
  missions:[
    {id:'songs',kind:'songs',n:3,hint:'Tap Record and follow it through.'},
    {id:'top',kind:'top',rank:10,n:1,hint:'A song in the city\'s Top 10. Good matches help.',beat:{title:'Very nice paper',lines:[['finch','Good morning. Mr Finch, Goldleaf Records, legal department. I\'m so sorry about all this.'],['dot','You haven\'t done anything yet.'],['finch','I\'m sorry in advance. Goldleaf has bought up the street. This is your notice to leave. It\'s printed on very nice paper.'],['dot','I was born in this building.'],['finch','There will be a tower. The tower will have a fountain. If that helps.'],['n','It does not help.']]}},
    {id:'shop',kind:'gear',n:3,hint:'Anything from the Store counts.'},
    {id:'one',kind:'one',n:1,hint:'Top the chart in your first city.'}],
  outro:[['dot','I\'ve been through my father\'s lease with a magnifying glass and a biscuit. Page nine.'],['dot','"So long as a working record label keeps the room upstairs, and its songs keep charting, the building shall not be sold from under it."'],['b','Your dad put that in?'],['dot','My father loved two things. Contracts and brass bands.'],['a','But we\'re not a record label.'],['dot','You\'ve got a room, a desk and a number 1. I\'ll paint the sign. Loud Upstairs Records.'],['dot','Don\'t touch it. It\'s wet.']] },

{ id:'garage', title:'The Goat and the Garage', lead:'tin', perk:'tin', blurb:'A label needs rivals. Tin Roof Tapes has held these charts for nine years.',
  intro:[['dot','A label needs rivals. Luckily they come with the job.'],['lou','Big Lou! Tin Roof Tapes! We record in the garage. The goat does quality control!'],['little','Little Lou. His daughter. I do everything else.'],['lou','We\'ve been top of these charts for nine years. No hard feelings when we stay there!'],['little','He means good luck. We got a letter from Goldleaf too, by the way.'],['dot','The whole street did. They\'ll try the rent first. Let\'s have some put by.']],
  missions:[
    {id:'rent',kind:'pay',x:7,what:'Pay the new rent',hint:'Goldleaf put it up. Pay it in one go when you have enough.',beat:{title:'Behind the boiler',lines:[['dot','Rent\'s paid. And look what I found behind the boiler, while I was hiding from the rent man.'],['n','A cardboard box. In it, one reel of tape. On the label, in green pen: THE HOT WASH. LIGHT ON THE STAIRS. 1978.'],['a','Who were the Hot Wash?'],['dot','Just a band.'],['b','Can we hear it?'],['dot','The tape player\'s broken. Put it back, will you?'],['n','She says it lightly. She also puts the box back herself, and checks it twice.']]}},
    {id:'beat',kind:'beat',label:'tin',n:4,hint:'Finish above every Tin Roof song on the chart.'},
    {id:'perfect',kind:'perfect',n:5,hint:'Find genre and topic pairs that love each other.'},
    {id:'hire',kind:'hire',n:1,hint:'Hold auditions in Band. New people have higher limits.'},
    {id:'one',kind:'one',n:2,hint:'Two more cities.'}],
  outro:[['lou','Over us! Again! The goat hasn\'t eaten!'],['little','The goat ate the chart, Dad. That\'s different.'],['lou','I\'m not cross. I\'m proud, and it\'s coming out of my eyes.'],['little','If Goldleaf comes for you, ring us. We\'ve got a van. It\'s mostly a van.']] },

{ id:'parade', title:'Left, Right, Left', lead:'parade', perk:'parade', blurb:'Colonel Peach says you only have one trick. Show her several.',
  intro:[['peach','ATTENTION! Colonel Peach, Parade Street Records! Forty trombones, two buses, no excuses!'],['b','Are you a real colonel?'],['peach','Of a MARCHING BAND! It is harder! Armies are allowed to sit down!'],['peach','You play one sort of song for one sort of person. A proper label can play ANYTHING. Prove me wrong, if you can march that fast!'],['dot','She does this. Show her some range and she\'ll calm down by about a third.']],
  missions:[
    {id:'genres',kind:'genres',n:5,rank:5,hint:'Different genres, each in the Top 5.',beat:{title:'Not an advert for soap',lines:[['n','Late. The last dryer stops. Downstairs, Dot is folding sheets and humming.'],['a','That\'s lovely. What is it?'],['dot','Nothing. Old advert for soap.'],['n','It is not an advert for soap.'],['b','That\'s the tune on the hold music at Goldleaf. I rang them to complain about the paper.'],['dot','Is it? Fancy. Pass me that pillowcase.']]}},
    {id:'style',kind:'style',n:2,hint:'New genres and topics are in the Store, under Styles.'},
    {id:'solos',kind:'solos',n:15,hint:'Tap Solo while recording. Keep the meter in the green for a third of it or more.'},
    {id:'beat',kind:'beat',label:'parade',n:6,hint:'Finish above every Parade Street song on the chart.'},
    {id:'one',kind:'one',n:3,hint:'Three more cities.'}],
  outro:[['peach','At ease. That was adequate. I have been moved, to adequate.'],['peach','You should know something. Goldleaf offered me a statue if I helped to push you out.'],['dot','And?'],['peach','I have seen their sculptor\'s work. I said no. Also it was WRONG! Mostly the second one!'],['peach','I marched down this street in 1978, you know. There was a girl singing at an upstairs window. The whole band lost its step. She had your eyebrows, madam.'],['dot','They\'re very common eyebrows.']] },

{ id:'harbour', title:'Harbour Lights', lead:'neon', perk:'neon', blurb:'A producer on a boat, a visitor in a good suit, and somebody at the piano at night.',
  intro:[['nix','hey. nix. neon harbour. we record on a boat.'],['a','Why a boat?'],['nix','bass goes further over water. also no landlord.'],['voss','Do forgive me, the door was open. Sterling Voss, Goldleaf Records. What a charming room. I\'d almost forgotten that echo.'],['dot','You\'ve got a nerve, coming up those stairs.'],['voss','Hello, Dorothy. Still folding? And you must be {a}. You\'re wasted here. I have a studio with a waterfall in it. My offer stands until you\'re hungry.'],['n','He leaves a business card. It is real gold leaf, and it comes off on everything.'],['dot','Right. Nobody\'s going anywhere. But if he wants the best players in the country, you had better become them.']],
  missions:[
    {id:'train',kind:'train',n:25,hint:'Courses in Train. Watch for people who have reached their limits.',beat:{title:'Two in the morning',lines:[['n','Two in the morning. Somebody is playing your piano in the dark.'],['marnie','Sorry! Sorry. I came up the drainpipe. I\'m Marnie. Marnie Vale.'],['b','THE Marnie Vale? You\'re on my lunchbox.'],['marnie','I haven\'t written a song in six years. Goldleaf has a department for that. I wanted to see if I still could.'],['a','That window doesn\'t lock, you know.'],['marnie','I know. Thank you for not fixing it.']]}},
    {id:'gear',kind:'gear',n:15,hint:'Upgrades from the Store.'},
    {id:'polish',kind:'points',stat:'pol',x:1.9,hint:'All in one song. A good mixer and a better mixing desk help.'},
    {id:'beat',kind:'beat',label:'neon',n:7,hint:'Finish above every Neon Harbour song on the chart.'},
    {id:'one',kind:'one',n:3,hint:'Three more cities.'}],
  outro:[['nix','you passed us. the boat is sad. it\'s a good sad. i\'ll sample it.'],['nix','one free thing. dot\'s old tape. i can fix the player. machines talk to me.'],['dot','Nobody asked you to.'],['nix','she said that with her mouth but not with her eyebrows.']] },

{ id:'light', title:'Light on the Stairs', lead:'velvet', perk:'velvet', blurb:'The old tape plays. Everything on this street makes sense now, and none of it is fair.',
  intro:[['nix','player works. you should sit down. you too, dot.'],['n','The reel turns. A guitar, a drum kit, and a young voice with this exact echo behind it.'],['a','Hang on. That\'s "Light on the Stairs". Goldleaf plays that at the start of everything. Sterling Voss wrote it.'],['dot','Sterling Voss played the drums.'],['n','Nobody says anything. A dryer finishes downstairs and nobody goes.'],['dot','I wrote it on that bit of floor. He took the tape to a man in the city, and he came back with a contract. My name had fallen off it. So had I.'],['b','That song built his whole company.'],['dot','Yes. So I bought a laundry. People are much more honest about socks.'],['oriel','Madame Oriel, Hotel Velvet. Forgive the hour, I don\'t keep them. That tape is proof, darling. Proof needs a lawyer, and lawyers need feeding.']],
  missions:[
    {id:'lawyer',kind:'pay',x:14,what:'Pay for a lawyer',hint:'A big bill. Save up, then pay it here.',beat:{title:'Off the record',lines:[['finch','I\'m so sorry. I\'m here to say that Goldleaf will fight it.'],['finch','Also, I think you\'re in the right. I didn\'t say that second part.'],['dot','Say it a bit louder, Mr Finch.'],['finch','I really can\'t. I have a mortgage and a hamster.']]}},
    {id:'talent',kind:'talent',n:2,x:1.7,hint:'Look at the limits when you hold auditions. Better ads bring people with more room to grow.'},
    {id:'score',kind:'score',x:1.5,hint:'One song, better than anything you have done.'},
    {id:'beat',kind:'beat',label:'velvet',n:8,hint:'Finish above every Hotel Velvet song on the chart.'},
    {id:'one',kind:'one',n:3,hint:'Three more cities.'}],
  outro:[['oriel','Good news. The court will hear the case. In eleven years.'],['a','Eleven YEARS?'],['oriel','Courts are slow, darling. Crowds are quick. If the whole country knows, Sterling won\'t need a judge. He\'ll need a hat and dark glasses.'],['dot','Nobody listens to a laundry.'],['oriel','No. But everybody listens to a number 1.']] },

{ id:'out', title:'Lost Property', lead:'gold', perk:'finch', blurb:'The tape is gone. What is left is the band, the street and a lot of noise.',
  intro:[['n','Monday. The window is open, and the box behind the boiler is empty.'],['dot','It\'s gone. The tape\'s gone.'],['marnie','It was them. I told one person. I told my manager. I thought he was my friend. I\'m so sorry.'],['voss','Dorothy. No tape, no case. Take the money for the building. Buy something by the sea. I\'m not a monster. I\'ve had it looked into.'],['dot','Maybe he\'s right. I\'m seventy-one. I could just do towels.'],['b','You said the dryers needed the company.'],['a','We don\'t need the tape. We need to be so loud that people come up here and ask.'],['little','Van\'s outside. Everyone\'s in it. The goat called shotgun.']],
  missions:[
    {id:'fans',kind:'fans',x:16,hint:'New fans from your songs. Everyone who hears you is one more.',beat:{title:'An order',lines:[['n','They close the street. Nobody asks the council. Parade Street brings trombones. Hotel Velvet brings chairs. Neon Harbour brings the boat, somehow.'],['peach','DANCE! That is an ORDER!'],['dot','I haven\'t heard this street make a noise like that since I was twenty-three.'],['lou','You should\'ve been here Tuesday! The goat got on the roof!'],['marnie','Dot. Would you teach me how it goes? The way you wrote it?'],['n','Dot looks at the piano for a long time. Then she moves the towels off it.']]}},
    {id:'genres',kind:'genres',n:7,rank:5,hint:'Different genres, each in the Top 5. Something for everybody on the street.'},
    {id:'perfect',kind:'perfect',n:12,hint:'Pairs that love each other.'},
    {id:'three',kind:'top',rank:3,n:12,hint:'Songs in the Top 3.'},
    {id:'one',kind:'one',n:4,hint:'Four more cities.'}],
  outro:[['finch','Good evening. I\'ve resigned. I would like to hand in some lost property.'],['n','He puts a reel of tape on the counter. Green pen. 1978.'],['finch','It was in the archive, filed under Fountain. I was very sorry for about six years, and then I got tired of it.'],['dot','Mr Finch. What about the hamster?'],['finch','He\'s in my coat. He\'s with us.']] },

{ id:'gold', title:'The Gold Standard', lead:'gold', perk:'marnie', blurb:'Goldleaf is putting on the biggest night in music. Earn a place on the bill.',
  intro:[['voss','Goldleaf Records proudly presents the Loudest Night. One stage, every radio in the country. We shall find out who is biggest. It will be us.'],['marnie','He wants me to open with "Light on the Stairs". I said I\'d think about it. What I\'m thinking about is your sofa, and whether it folds out.'],['dot','It doesn\'t. Mind the fourth step.'],['a','Can we get on that bill?'],['oriel','Only the best label in the land may challenge the host. So go and be that, darling.'],['dot','He\'s been spending. New studios, new writers. His songs get stronger every week. See that yours do too.']],
  missions:[
    {id:'beat',kind:'beat',label:'gold',n:10,hint:'Finish above every Goldleaf song on the chart.',beat:{title:'On the stairs',lines:[['n','Sterling Voss is on the stairs. He hasn\'t come up. He hasn\'t gone away.'],['voss','I meant to put your name back, you know. After the first year. Then it was the tenth year.'],['dot','Dot. Three letters, Sterling. You had the ink.'],['voss','If I say it now, I lose all of it.'],['dot','Yes. That\'s what it costs. I paid it.'],['n','He misses the fourth step on the way down.']]}},
    {id:'fee',kind:'pay',x:16,what:'Pay to enter the Loudest Night',hint:'Goldleaf set the price. It is meant to put you off.'},
    {id:'score',kind:'score',x:1.6,hint:'One song, better than anything you have done.'},
    {id:'cre',kind:'points',stat:'cre',x:1.8,hint:'All in one song. Think writers, decks and wild ideas.'},
    {id:'one',kind:'one',n:3,hint:'Three more cities.'}],
  outro:[['nix','you\'re on the bill. last slot. against goldleaf. i\'m bringing the big speakers.'],['peach','I am bringing the BIG TROMBONES!'],['dot','I\'ve ironed everybody\'s shirts. I didn\'t know what else to do with my hands.']] },

{ id:'night', title:'The Loudest Night', lead:'gold', blurb:'Three songs. Forty thousand people. One goat.',
  intro:[['n','Forty thousand people. One stage. Near the front, a goat.'],['voss','Ladies and gentlemen! The house of Goldleaf, against a laundry! Three songs each. The crowd decides.'],['marnie','Small change to the programme. I\'m not singing for the house tonight. I\'ll be over there, with them.'],['dot','If we win, he signs the building over and puts the right name on the song. If we lose, I sign the tape away.'],['a','Dot. You bet the TAPE?'],['dot','I bet on you. The tape was just what I had in my pocket.']],
  missions:[
    {id:'warm',kind:'perfect',n:6,hint:'Sound check. Perfect matches only.'},
    {id:'lungs',kind:'solos',n:12,hint:'Get those fingers warm.'},
    {id:'set',kind:'gig',last:true,x:[.8,1,1.2],hint:'Three rounds, three different genres. Beat Goldleaf\'s song each time. If you miss, go again: they get a little more tired each time.',
      rounds:[{title:'Round one',lines:[['n','The speakers cough. Then they roar. The back row gets it half a second late and is twice as happy.'],['voss','Beginners\' luck.'],['little','He\'s sweating. The goat can tell.']]},{title:'Round two',lines:[['peach','ONE MORE! LEFT, RIGHT, ONE MORE!'],['marnie','He\'s sending out the big one now. It\'s the only song he ever wrote by himself.'],['a','What\'s it about?'],['marnie','Yachts.']]}]}],
  outro:[['n','The last note goes up, and it does not come down for a while.'],['n','Then the noise arrives.'],['voss','They\'re not shouting for us. Are they.'],['marnie','They\'re shouting for one more.'],['a','Dot. It\'s your song. Get up here.'],['dot','I\'m wearing an apron.'],['b','It\'s a really good apron.'],['n','She sings it the way it was on the tape, only lower, and slower, and like somebody who paid for it.'],['n','On the big screen, the credit changes. LIGHT ON THE STAIRS. WORDS AND MUSIC: DOT MARLOWE.'],['finch','That was me. I\'m not sorry at all.'],['voss','I still have my sticks, you know. Somewhere.'],['dot','You\'re nearly fifty years late for rehearsal, Sterling. Sweep the stairs first. Then we\'ll see.']] }
];

const epilogue = [['n','The fountain was never built. The tower money went on new pipes. They still bang.'],['n','Goldleaf gave the song back, and then a great many others, to the people who wrote them. It took Mr Finch a week. He hummed the whole time.'],['dot','So that\'s the rent sorted for good. I suppose you\'ll be wanting to stop now.'],['n','Upstairs, somebody drops a cymbal.'],['dot','No. I didn\'t think so.'],['dot','There\'s always another city. Mind the fourth step. I\'ve left the light on.']];

const plural = (n,one,many) => n===1 ? one : (many||one+'s'), F = n => LU.fmt(n);
// What a mission asks for, in words
function text(m,goal,o){ const L = id => (labels.find(l=>l.id===id)||{name:'them'}).name, st = m.stat&&LU.stat(m.stat); o = o||{};
  switch(m.kind){
    case 'songs': return `Release ${goal} ${plural(goal,'song')}`;
    case 'top': return goal===1 ? `Get a song into the Top ${m.rank}` : `Get ${goal} songs into the Top ${m.rank}`;
    case 'one': return goal===1 ? 'Reach number 1' : `Reach number 1 in ${goal} cities`;
    case 'beat': return `Beat ${L(m.label)} on the chart ${goal} ${plural(goal,'time')}`;
    case 'perfect': return `Release ${goal} perfect ${plural(goal,'match','matches')}`;
    case 'genres': return `Get ${goal} different genres into the Top ${m.rank}`;
    case 'style': return `Buy ${goal} new ${plural(goal,'style')}`;
    case 'hire': return goal===1 ? 'Hire somebody new' : `Hire ${goal} new people`;
    case 'train': return `Finish ${goal} training ${plural(goal,'course')}`;
    case 'gear': return `Buy ${goal} ${plural(goal,'thing')} from the Store`;
    case 'solos': return `Play ${goal} good ${plural(goal,'solo')}`;
    case 'points': return `Get ${F(goal)} ${st?st.name:'points'} in one song`;
    case 'score': return `Score ${F(goal)} with one song`;
    case 'fans': return `Win ${F(goal)} new fans`;
    case 'talent': return `Have ${goal} ${plural(goal,'player')} with limits that add up to ${F(o.limit||0)}`;
    case 'pay': return `${m.what}: ${F(goal)} coins`;
    case 'gig': return 'Win three rounds against Goldleaf';
  } return ''; }

LU.story = {text,look,labels,cast,perks,chapters,epilogue,label:id=>labels.find(l=>l.id===id)||null};
})();
