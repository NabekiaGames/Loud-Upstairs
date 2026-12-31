// All game content: genres, themes, names, jokes. Runs in the browser and in Node.
(function(){
const LU = globalThis.LU = globalThis.LU || {};
const pick = LU.pick;

// ---------------------------------------------------------------- families, instruments
const families = [
  {id:'rock',      name:'Rock',       color:'#ff5340'},
  {id:'metal',     name:'Metal',      color:'#8a8fa8'},
  {id:'punk',      name:'Punk',       color:'#ff4f8b'},
  {id:'pop',       name:'Pop',        color:'#ff8ad8'},
  {id:'electronic',name:'Electronic', color:'#36b6ff'},
  {id:'urban',     name:'Groove',     color:'#c04ff0'},
  {id:'country',   name:'Country',    color:'#d99a4e'},
  {id:'world',     name:'World',      color:'#35d07f'},
  {id:'jazz',      name:'Jazz',       color:'#ffc928'}
];
const instruments = [
  {id:'vocals',  name:'Lead mic',      stats:['lyr','cre'], role:'Singer'},
  {id:'backing', name:'Backing mic',   stats:['lyr','mel'], role:'Backing singer'},
  {id:'guitar',  name:'Guitar',        stats:['cre','mel'], role:'Guitarist'},
  {id:'bass',    name:'Bass',          stats:['mel','rhy'], role:'Bassist'},
  {id:'drums',   name:'Drums',         stats:['rhy','cre'], role:'Drummer'},
  {id:'keys',    name:'Keyboard',      stats:['mel','pol'], role:'Keyboardist'},
  {id:'decks',   name:'Decks',         stats:['rhy','pol'], role:'DJ'},
  {id:'horn',    name:'Horn',          stats:['cre','mel'], role:'Horn player'},
  {id:'desk',    name:'Writing desk',  stats:['lyr','cre'], role:'Writer'},
  {id:'console', name:'Mixing desk',   stats:['pol','pol'], role:'Mixer'}
];

// ---------------------------------------------------------------- genres
// music.style picks the arrangement in audio.js. root is a MIDI note number (C3 = 48).
const G = (id,name,family,unlock,slots,bpm,scale,swing,root) =>
  ({id,name,family,unlock,slots:slots.split(' '),music:{bpm,style:id,scale,swing,root}});
const genres = [
  G('rock',     'Rock',          'rock',      1, 'vocals guitar drums bass backing keys', 124,'mixolydian',0,    45),
  G('pop',      'Pop',           'pop',       1, 'vocals keys drums backing bass guitar', 112,'major',     0,    48),
  G('punk',     'Punk',          'punk',      1, 'guitar vocals drums bass backing horn', 184,'major',     0,    45),
  G('country',  'Country',       'country',   1, 'vocals guitar bass drums backing keys', 104,'major',     0.12, 43),
  G('hiphop',   'Hip Hop',       'urban',     1, 'vocals decks bass drums backing keys',   90,'minor',     0.16, 42),
  G('blues',    'Blues',         'jazz',      1, 'guitar vocals bass drums keys horn',     76,'blues',     0,    40),
  G('disco',    'Disco',         'pop',       2, 'bass vocals drums guitar horn keys',    118,'dorian',    0,    45),
  G('ska',      'Ska',           'punk',      3, 'horn guitar drums vocals bass keys',    152,'major',     0.06, 46),
  G('funk',     'Funk',          'urban',     4, 'bass drums guitar horn vocals keys',    102,'dorian',    0.1,  40),
  G('metal',    'Metal',         'metal',     5, 'guitar drums vocals bass backing keys', 160,'minor',     0,    40),
  G('reggae',   'Reggae',        'world',     6, 'bass drums guitar vocals keys horn',     74,'minor',     0.14, 45),
  G('house',    'House',         'electronic',7, 'decks keys vocals drums bass backing',  124,'minor',     0.08, 41),
  G('swing',    'Swing',         'jazz',      8, 'horn keys bass drums vocals guitar',    168,'major',     0.32, 41),
  G('synthpop', 'Synthpop',      'pop',       9, 'keys vocals decks backing drums bass',  108,'minor',     0,    45),
  G('surf',     'Surf Rock',     'rock',     10, 'guitar drums bass vocals backing keys', 164,'harmonic',  0,    40),
  G('soul',     'Soul',          'urban',    11, 'vocals backing keys bass drums guitar',  70,'major',     0.14, 44),
  G('techno',   'Techno',        'electronic',12,'decks drums keys bass backing vocals',  134,'phrygian',  0,    41),
  G('bluegrass','Bluegrass',     'country',  13, 'guitar vocals bass backing drums keys', 132,'majpent',   0.05, 43),
  G('salsa',    'Salsa',         'world',    14, 'horn drums keys vocals bass backing',    94,'harmonic',  0,    45),
  G('lofi',     'Lo-fi',         'electronic',15,'decks keys bass guitar drums horn',      78,'major',     0.26, 41),
  G('doom',     'Doom Metal',    'metal',    16, 'guitar bass vocals drums keys backing',  58,'phrygian',  0,    36),
  G('dnb',      'Drum and Bass', 'electronic',18,'drums decks bass vocals keys backing',  172,'minor',     0,    41),
  G('polka',    'Polka',         'world',    20, 'keys horn drums bass vocals backing',   120,'major',     0,    46),
  G('prog',     'Prog Rock',     'rock',     22, 'keys guitar drums bass vocals horn',    138,'dorian',    0,    43)
];

// ---------------------------------------------------------------- themes and their word pools
// n: single things, p: many things, v: works after "Let's", "How to" and "Don't", s: whole titles
const T = (id,name,unlock,w) => ({id,name,unlock,w});
const themeDefs = [
T('love','Love',1,{
  n:['Crush','Love Letter','Sweetheart','Valentine','Heartbeat','Secret Admirer','First Date','Love Potion'],
  p:['Love Letters','Butterflies','Sweethearts','Heartbeats','First Dates','Love Songs','Bouquets','Secret Admirers'],
  v:['Fall for the Drummer','Write a Love Letter','Hold Hands at the Bus Stop','Blush on Purpose','Swoon Quietly','Flirt by the Dryers','Share One Umbrella'],
  s:['You Had Me at Spin Cycle','Our Socks Match','I Like You More Than Parking','Two Forks, One Noodle','You Smell Like Clean Towels','My Heart Has a Wobbly Wheel','Cupid Missed and Hit the Bassist','I Learned Your Dog\'s Birthday']}),
T('heartbreak','Heartbreak',1,{
  n:['Broken Heart','Teardrop','Goodbye Note','Lonely Sock','Empty Chair','Sad Voicemail','Ex','Last Goodbye'],
  p:['Teardrops','Goodbyes','Broken Hearts','Sad Voicemails','Lonely Socks','Excuses','Old Photos','Soggy Tissues'],
  v:['Cry in the Car Wash','Text My Ex','Return the Hoodie','Weep on the Cheese Aisle','Unfollow Your Mum','Sulk in Public','Say Goodbye by Fax'],
  s:['You Kept the Toaster','Table for One and a Half','I Miss You (and My Blender)','She Took the Good Pan','Crying at the Self Checkout','You Left Me on Read and on Tuesday','It\'s Not Me, It\'s Definitely You','The Dog Chose You']}),
T('party','Partying',1,{
  n:['House Party','Party Hat','Dance Floor','Guest List','Punch Bowl','Karaoke Machine','Party Shirt','Piñata'],
  p:['Party Hats','Balloons','Uninvited Guests','Streamers','House Parties','Noise Complaints','Karaoke Legends','Glow Sticks'],
  v:['Party in the Laundry Room','Invite the Neighbours','Dance on the Washing Machine','Stay Up Past Ten','Bring Your Own Chair','Turn Up Early','Limbo Under the Table'],
  s:['Who Invited My Dentist','The Neighbours Are Dancing Too','Home by Nine Fifteen','Confetti in My Soup','I Came for the Crisps','Everybody Shush, It\'s a Surprise','This Party Has a Queue','Nobody Leaves Until I Find My Shoe']}),
T('money','Money',1,{
  n:['Piggy Bank','Last Coin','Overdraft','Lost Wallet','Gold Tooth','Price Tag','Pay Cheque','Coupon'],
  p:['Spare Coins','Coupons','Unpaid Bills','Gold Teeth','Piggy Banks','Receipts','Price Tags','IOUs'],
  v:['Check the Sofa for Coins','Feed the Meter','Split the Bill','Frame My First Coin','Blame the Accountant','Haggle at the Bakery','Pay in Buttons'],
  s:['Rich for Eleven Minutes','My Wallet Is Mostly Receipts','Champagne Taste, Tap Water Pocket','I Owe Gran Four Coins','The Cash Machine Laughed at Me','Buy Now, Panic Later','Two for One and None for Me','Gold Chain, Bus Pass']}),
T('freedom','Freedom',1,{
  n:['Open Door','One Way Ticket','Loose Kite','Empty Highway','Broken Chain','Last Goodbye Wave','Clean Break','Wild Horse'],
  p:['Open Doors','Wild Horses','Broken Chains','Clean Breaks','Empty Highways','Loose Ends','Open Skies','Second Chances'],
  v:['Quit on a Friday','Leave the Keys','Run Until the Map Ends','Cut the Rope','Burn the Schedule','Walk Out Singing','Say No and Mean It'],
  s:['Nobody Holds My Coat','I Left the Keys on the Counter','No Boss, No Shoes','Gone Before Breakfast','Try and Catch the Wind Up','The Gate Was Never Locked','My Own Two Wheels','Out by Sunrise']}),
T('night','The Night',1,{
  n:['Midnight Train','Streetlight','Neon Sign','Late Bus','Moonlit Rooftop','Night Shift','Three A.M. Call','Empty Dance Hall'],
  p:['Streetlights','Neon Signs','Midnight Calls','Shooting Stars','Long Shadows','City Rooftops','Late Buses','Night Owls'],
  v:['Outstay the Moon','Chase the Last Train','Stay Until They Stack the Chairs','Wake the Whole Street','Follow the Neon','Walk Home the Long Way','Talk Until the Birds Start'],
  s:['The Moon Owes Me One','Nothing Good Closes at Ten','Two Hours Until Daylight','Streetlight Serenade for One','Everybody Else Is Sleeping','The Last Train Left Without Us','Neon Looks Good on You','Still Up, Still Loud']}),
T('road','The Road',2,{
  n:['Tour Van','Road Map','Flat Tyre','Bus Ticket','Gas Station','Roundabout','Suitcase','Wrong Turn'],
  p:['Wrong Turns','Roundabouts','Road Signs','Tour Vans','Suitcases','Traffic Cones','Bus Tickets','Long Miles'],
  v:['Miss the Last Bus','Drive Until the Radio Quits','Follow That Caravan','Sing in the Slow Lane','Take the Scenic Route','Push the Van Uphill','Trust the Sat Nav'],
  s:['Are We There Yet, Kevin','Nine Hours with the Drummer\'s Feet','The Map Was Upside Down','Second Exit, Third Regret','Somewhere Near a Big Potato','My Other Van Also Broke','Left My Boots in Lower Drizzle','Miles to Go and One Cassette']}),
T('rebellion','Rebellion',2,{
  n:['Protest Sign','Parking Ticket','Rule Book','Megaphone','Detention Slip','Tiny Revolution','Ripped Jacket','Final Warning'],
  p:['Broken Rules','Protest Signs','Ripped Jackets','Troublemakers','Parking Tickets','Loud Opinions','Final Warnings','Megaphones'],
  v:['Ignore the Wet Paint Sign','Wear Socks to the Beach','Walk on the Grass','Argue with the Manager','Skip the Tutorial','Tear Up the Rule Book','Run by the Pool'],
  s:['I Read the Terms and I Disagree','No, You Take a Number','Eleven Items in the Ten Item Lane','Sorry Mum, I\'m a Legend Now','You Can\'t Fire Me, I Work Here','My Library Book Is Very Late','We Will Not Use Our Indoor Voices','Please Do Not Obey This Sign']}),
T('dancing','Dancing',3,{
  n:['Disco Ball','Left Foot','Dance Move','Conga Line','Tap Shoe','Moon Boot','Dance Teacher','Wiggle'],
  p:['Two Left Feet','Dancing Shoes','Jazz Hands','Disco Lights','Dance Moves','Tap Shoes','Wiggles','Conga Lines'],
  v:['Dance Like a Dropped Spoon','Wiggle at the Bus Stop','Do the Tumble Dryer','Tango with a Mop','Shuffle to the Shops','Twirl Until Tuesday','Teach Grandad to Moonwalk'],
  s:['My Knees Have Left the Building','The Floor Is a Bit Sticky','Dance First, Stretch Later','Nobody Taught Me This Bit','Hips by Accident','Sorry About Your Toes','I Pulled Something and I Liked the Song','Eight Counts and a Snack']}),
T('summer','Summer',3,{
  n:['Heatwave','Ice Cream Van','Sunburn','Open Window','Last Day of August','Garden Hose','Melted Popsicle','Rooftop Pool'],
  p:['Long Evenings','Sunburns','Open Windows','Bare Feet','Beach Towels','Water Fights','Warm Nights','Paper Fans'],
  v:['Sleep on the Roof','Chase the Ice Cream Van','Skip the Sunscreen','Jump the Fence to the Pool','Sing Out the Car Window','Waste a Whole August','Dry Off in the Sun'],
  s:['August Never Called Me Back','Sun on Both Shoulders','Too Hot to Argue','We Had One Good July','Sand in the Back Seat','Barefoot on the Fire Escape','The Longest Day So Far','Save Me Some Sunshine']}),
T('cars','Fast Cars',4,{
  n:['Red Convertible','Second Gear','Checkered Flag','Rusty Engine','Finish Line','Rear View Mirror','Getaway Car','Hairpin Bend'],
  p:['Tail Lights','Burnt Tires','Loud Engines','Racing Stripes','Hairpin Bends','Red Lights','Spare Keys','Skid Marks'],
  v:['Race the Sunset','Drop the Clutch','Beat the Red Light','Wake the Engine','Drive It Like You Borrowed It','Leave Them at the Lights','Outrun My Own Shadow'],
  s:['Zero to Sorry in Four Seconds','She Loves the Engine More Than Me','Flat Out on Flat Tires','Eight Cylinders and a Bad Idea','The Brakes Are Just a Suggestion','Last One There Buys the Gas','Chrome Don\'t Cry','Built It in My Dad\'s Garage']}),
T('friends','Friends',4,{
  n:['Best Friend','Handshake','Old Crew','Group Photo','Shared Umbrella','Pinky Promise','Partner in Crime','Spare Room'],
  p:['Old Friends','Inside Jokes','Best Friends','Group Photos','Pinky Promises','Late Night Calls','Matching Jackets','Good Neighbours'],
  v:['Call Me When You Land','Save Me a Seat','Lie for Each Other','Get the Band Back Together','Help You Move Again','Laugh Until It Hurts','Split the Last Slice'],
  s:['You Bring Snacks, I Bring Trouble','Same Jokes Since We Were Nine','My People Are Loud','You Can Have the Top Bunk','Known You Longer Than My Knees Worked','Pick You Up at Half Past Whenever','Who Else Would Put Up with Us','We Go Down Together, Then Get Pizza']}),
T('city','The City',5,{
  n:['Skyline','Subway Train','Crowded Sidewalk','Corner Store','Rooftop','Yellow Taxi','Fire Escape','High Rise'],
  p:['Skyscrapers','Sirens','Taxi Horns','Crowded Trains','Rooftops','Strangers','Billboards','Side Streets'],
  v:['Outshout the Traffic','Ride to the Last Stop','Rent a Room with No Window','Get Lost Downtown','Dance at the Crosswalk','Meet Me Under the Billboard','Own This Block'],
  s:['Ten Million Strangers and You','The Rent Is Louder Than the Train','My Window Faces a Wall','Downtown Knows My Name','Concrete Never Sleeps In','Every Light Turned Green','Fourth Floor, No Elevator','This Block Has a Heartbeat']}),
T('home','Home',6,{
  n:['Front Porch','Back Door Key','Kitchen Table','Old Bedroom','Small Town','Family Photo','Dirt Road','Welcome Mat'],
  p:['Front Porches','Old Streets','Sunday Dinners','Family Photos','Creaky Stairs','Backyards','Small Towns','Kitchen Songs'],
  v:['Leave the Porch Light On','Knock on My Own Door','Take the Last Exit Home','Set One More Plate','Plant a Tree and Stay','Call My Mother Back','Show You Where I Grew Up'],
  s:['The Dog Still Knows My Car','Same Street, Smaller Houses','Mom Kept My Room the Same','Everybody Here Knows My Business','Save Me a Plate','That Old Porch Swing Still Squeaks','I Got Out and I Came Back','Turn Left at the Water Tower']}),
T('secrets','Secrets',7,{
  n:['Locked Drawer','Hidden Letter','Whisper','Double Life','Fake Name','Unsent Text','Loose Floorboard','Poker Face'],
  p:['Whispers','Hidden Letters','Locked Doors','Unsent Texts','Fake Names','Half Truths','Quiet Lies','Loose Floorboards'],
  v:['Tell Nobody','Burn the Letter','Whisper It Twice','Swear on My Guitar','Hide the Evidence','Lie to My Diary','Read the Last Page First'],
  s:['I Know What You Did to My Amp','Delete This After You Hear It','Ask Me Again Tomorrow','The Walls Have Better Ears Than You','Three Can Keep It if Two Move Away','You Talk in Your Sleep','Nobody Checks Under the Floor','I Was Never Here']}),
T('revenge','Revenge',8,{
  n:['Payback','Sharp Tongue','Cold Shoulder','Burned Bridge','Hit List','Last Laugh','Grudge','Comeback'],
  p:['Burned Bridges','Old Scores','Cold Shoulders','Grudges','Sharp Teeth','Last Laughs','Bad Debts','Empty Threats'],
  v:['Settle the Score','Burn That Bridge Twice','Win and Send a Postcard','Return the Favour','Laugh Last and Loudest','Crash Your Victory Party','Write a Hit About You'],
  s:['You Should Have Been Nicer','This One\'s About You, Greg','I Kept the Receipts','Best Served with Distortion','Now You Want My Number','Look Who\'s on the Radio','I Forgive You, Not Really','Say Sorry to the Whole Crowd']}),
T('monsters','Monsters',9,{
  n:['Werewolf','Swamp Beast Next Door','Vampire','Polite Ghost','Closet Monster','Zombie','Cobweb','Haunted Fridge'],
  p:['Werewolves','Vampires','Ghosts','Zombies','Bats','Cobwebs','Closet Monsters','Skeletons'],
  v:['Wake the Mummy','Babysit a Werewolf','Lend a Ghost Your Coat','Hide Behind the Curtain','Floss with a Vampire','Knock on the Crypt','Feed the Thing Downstairs'],
  s:['It Came from the Lint Trap','The Monster Pays Half the Rent','Boo Is a Strong Word','My Roommate Only Eats at Midnight','Under the Bed and Over the Moon','Full Moon, Bad Haircut','Something in the Dryer Is Purring','Nice Fangs, Are They New']}),
T('fame','Fame',10,{
  n:['Autograph','Red Carpet','Limousine','Number One Fan','Magazine Cover','Tiny Spotlight','Stage Name','Gold Record'],
  p:['Autographs','Cameras','Sunglasses Indoors','Screaming Fans','Limousines','Red Carpets','Bodyguards','Gold Records'],
  v:['Sign a Banana','Wave from a Balcony','Hire a Bodyguard','Wear Sunglasses at Night School','Practise My Speech','Autograph the Fridge','Pretend Not to Notice'],
  s:['Big in the Laundromat','My Nan Has My Poster','They Spelled My Name Wrong Again','Famous on This Street','Don\'t You Know Who My Drummer Is','Fifteen Seconds and Counting','No Photos Before Breakfast','Table by the Window, Please']}),
T('rain','Rain',11,{
  n:['Rain Cloud','Broken Umbrella','Thunderstorm','Wet Window','Flooded Street','Grey Morning','Leaking Roof','Storm Warning'],
  p:['Rain Clouds','Puddles','Grey Mornings','Thunderstorms','Wet Shoes','Raindrops','Storm Drains','Foggy Windows'],
  v:['Stand Out in the Storm','Wait for the Thunder','Dance in the Gutter','Share My Umbrella','Count the Drops','Blame It on the Weather','Let It Pour'],
  s:['It Only Rains on My Side','Forty Days and a Leaky Roof','The Sky Is Taking It Badly','Thunder Got Here First','My Umbrella Gave Up Too','Tin Roof Drum Solo','Clouds Follow Me to Work','Dry by Tuesday, Maybe']}),
T('youth','Growing Up',12,{
  n:['First Apartment','School Photo','Skinned Knee','Yearbook','Old Bicycle','Birthday Candle','Last Bell','Borrowed Car'],
  p:['Growing Pains','School Nights','Skinned Knees','Birthday Candles','Old Photographs','Teenage Secrets','Hand Me Downs','First Mistakes'],
  v:['Stay Seventeen a Little Longer','Sneak Back in by Two','Learn the Hard Way','Fake It Until Thursday','Outgrow This Town','Pay My Own Phone Bill','Act My Age'],
  s:['Nobody Told Me About Taxes','My Knees Used to Be Quieter','Class Clown, Head of the Table','I Sound Just Like My Father','Too Old for the Kids\' Menu','We Were Going to Be Astronauts','Older Than My Teachers Were','When Did We Start Liking Naps']}),
T('work','The Daily Grind',13,{
  n:['Time Clock','Double Shift','Cold Coffee','Monday Morning','Hard Hat','Pink Slip','Lunch Break','Corner Office'],
  p:['Double Shifts','Cold Coffees','Mondays','Calloused Hands','Lunch Breaks','Steel Toes','Alarm Clocks','Unpaid Hours'],
  v:['Clock Out Early','Work Myself Hollow','Quit in Song Form','Sleep on My Lunch Break','Snooze Until Friday','Tell the Boss Goodbye','Carry the Weight'],
  s:['Five Mondays in a Row','This Could Have Been an Email','Overtime and Underpaid','My Back Hurts in the Key of E','Employee of the Minute','The Whistle Blows for Me','Is It Friday or Am I Dreaming','Paid in Exposure']}),
T('outlaws','Outlaws',14,{
  n:['Wanted Poster','Last Bullet Train','Stolen Horse','Black Hat','Dusty Trail','Empty Bank Vault','Border Town','Sheriff\'s Daughter'],
  p:['Wanted Posters','Black Hats','Getaway Drivers','Dusty Trails','Card Sharks','Bandits','Jailhouse Walls','Stolen Horses'],
  v:['Ride Out Before Dawn','Rob the Night Train','Bury the Gold','Outrun the Sheriff','Split the Loot','Cheat at Cards','Cross the Border Singing'],
  s:['They Spelled My Name Wrong on the Poster','The Sheriff Knows All My Songs','One Horse, Two Outlaws','Gold in the Guitar Case','Wanted in Eleven Small Towns','The Getaway Driver Was Late','Nobody Move, It\'s the Chorus','The Sheriff Wants an Encore']}),
T('sea','The Sea',15,{
  n:['Lighthouse','Seagull','Pirate Ship','Message in a Bucket','Soggy Sandcastle','Anchor','Mermaid','Rubber Dinghy'],
  p:['Seagulls','Barnacles','Pirates','Jellyfish','Sandcastles','Mermaids','Tides','Lobsters'],
  v:['Row in Circles','Argue with a Seagull','Marry a Lighthouse','Sail the Bathtub','Bury the Treasure','Wave at the Waves','Walk Sideways with a Crab'],
  s:['The Seagull Took My Chips','Sand in Every Single Pocket','Captain of a Very Small Boat','The Tide Came In and Judged Me','Salt in My Hair, Crab on My Toe','Seasick on the Pier','The Octopus Waved Eight Times','Fish Don\'t Do Mondays']}),
T('space','Space',16,{
  n:['Rocket','Flying Saucer','Lonely Moon','Space Helmet','Comet','Little Green Neighbour','Wormhole','Satellite Dish'],
  p:['Rockets','Aliens','Comets','Moon Rocks','Flying Saucers','Space Helmets','Shooting Stars','Wormholes'],
  v:['Park on the Moon','Phone the Aliens','Orbit the Kebab Shop','Wave at the Space Station','Pack for Saturn','Lose My Lunch in Zero Gravity','Count the Stars Twice'],
  s:['The Aliens Want Their Song Back','No Parking on Mars','One Small Step for My Nan','Gravity Is Just Clingy','Houston, I Forgot My Lunch','Three Moons and a Kebab','Return to Sender, Milky Way','Pluto Still Has My Jumper']}),
T('dreams','Dreams',17,{
  n:['Paper Boat','Strange Dream','Falling Star','Half Remembered Song','Sleepless Night','Lullaby','Wishing Well','Cloud Castle'],
  p:['Strange Dreams','Falling Stars','Wishes','Paper Boats','Sleepless Nights','Castles in the Air','Lullabies','Big Ideas'],
  v:['Wake Me When It\'s Real','Sleep Through the Alarm','Chase It Barefoot','Dream Louder','Build It in the Clouds','Remember the Good Part','Wish Twice to Be Safe'],
  s:['You Were There but Taller','Five More Minutes of This','I Woke Up on the Wrong Planet','Big Plans, Small Kitchen','Everything Floats After Midnight','I Dreamed the Crowd Knew the Words','The Stairs Went Sideways','Don\'t Pinch Me Yet']}),
T('future','The Future',18,{
  n:['Robot Heart','Flying Car','Neon Tomorrow','Electric City','Time Machine','Silver Suit','Broken Hologram','Machine'],
  p:['Robots','Flying Cars','Machines','Electric Skies','Time Machines','Laser Lights','Satellites','Silver Suits'],
  v:['Reboot My Heart','Meet Me in the Year 3000','Teach a Machine to Cry','Upload My Feelings','Dance Like a Machine','Fix It Yesterday','Outlive the Batteries'],
  s:['Beep Means I Love You','Tomorrow Got Here Early','Low Battery, Big Feelings','They Promised Us Flying Cars','I Miss You in Binary','The Robots Know This One','My Clone Has Better Hair','Seen You in the Future, You Look Tired']}),
T('legends','Legends',19,{
  n:['Dragon','Rusty Crown','Sleeping Giant','Cursed Sword','Lost Kingdom','Iron Throne Room','Last Knight','Burning Castle'],
  p:['Dragons','Lost Kingdoms','Giants','Ancient Gods','Broken Swords','Ravens','Fallen Kings','Witches'],
  v:['Ride the Dragon Home','Wake the Sleeping Giant','Swear It on the Sword','Storm the Castle Gates','Steal Fire Again','Crown the Drummer','March Until the Mountains'],
  s:['The King Is Asleep and So Is the Dragon','They Will Sing of This Van','Nine Knights and One Horse','A Sword Too Heavy to Lift','The Mountain Remembers Everything','Bring Me the Head of the Table','Thunder Has My Father\'s Voice','The Prophecy Was Vague']}),
T('apocalypse','The End of the World',20,{
  n:['Meteor','Countdown Clock','Bunker','Last Tin of Beans','Doomsday Party','Volcano','Giant Lizard','Last Can Opener'],
  p:['Meteors','Tinned Beans','Volcanoes','Bunkers','Giant Lizards','Smoking Craters','Final Warnings','Last Tuesdays on Earth'],
  v:['Outrun the Lava','Dance on the Crater','Water the Last Plant','Pack for Doomsday','Cancel My Dentist','Share the Bunker','High Five the Meteor'],
  s:['The World Ended and I Was in the Bath','See You After the Meteor','At Least There\'s No Work Tomorrow','Beans Again, Darling','Doomsday Clashes with My Birthday','Still Got Signal in the Crater','The End (Part Two)','Lava Is Just Spicy Floor']}),
T('lies','Lies',2,{
  n:['White Lie','Straight Face','Fake Smile','Tall Tale','Alibi','Crossed Finger','Cheap Excuse','Paper Mask'],
  p:['White Lies','Alibis','Fake Smiles','Tall Tales','Empty Promises','Cheap Excuses','Crossed Fingers','Paper Masks'],
  v:['Look Me in the Eye','Swallow the Truth','Lie Like a Lawn Chair','Keep Your Story Straight','Fake a Phone Call','Believe Every Word','Get Caught Twice'],
  s:['You Said You Were Five Minutes Away','Your Nose Is Getting Longer','That Story Had Two Endings','I Never Liked Your Haircut','Cross My Heart and Hope You Buy It','The Truth Took a Taxi','Only One of Those Was True','Fine Is a Four Letter Word']}),
T('lonely','Loneliness',2,{
  n:['Empty Room','Single Chair','Quiet Phone','Party of One','Lone Wolf','Lighthouse Keeper','Half Empty Bed','Echo'],
  p:['Empty Rooms','Quiet Phones','Echoes','Lone Wolves','Unmade Beds','Dinners for One','Silent Sundays','Blank Postcards'],
  v:['Set the Table for One','Talk to the Radio','Eat Lunch with My Shadow','Wait by the Phone','Dance with the Coat Rack','Leave the TV On','Wave at Strangers'],
  s:['Me, Myself and the Fridge Light','Nobody\'s Emergency Contact','The Echo Answers Back','Seat Taken, Nobody Came','Alone in a Crowded Elevator','My Plant Is a Good Listener','One Toothbrush','Plus One, Minus You']}),
T('fight','Fighting Back',2,{
  n:['Loose Tooth','Last Round','Boxing Glove','Black Eye','Raised Fist','Heavyweight','Second Wind','Bell'],
  p:['Black Eyes','Raised Fists','Final Rounds','Bruised Knuckles','Boxing Gloves','Heavyweights','Comebacks','Loose Teeth'],
  v:['Get Up on Nine','Swing First','Stand My Ground','Spit Out the Tooth','Hit Back Louder','Go One More Round','Refuse to Lie Down'],
  s:['Is That All You\'ve Got','Knocked Down but Not Quiet','The Bell Is Just a Suggestion','You Should See the Other Guitar','Round Twelve Belongs to Me','My Corner Is the Whole Crowd','Taller When I\'m Angry','Pick On Somebody Louder']}),
T('luck','Luck',2,{
  n:['Pair of Aces','Loaded Dice','Lucky Penny','Four Leaf Clover','Wild Card','Black Cat','Winning Ticket','Horseshoe'],
  p:['Loaded Dice','Lucky Pennies','Horseshoes','Black Cats','Wild Cards','Long Shots','Winning Tickets','Crossed Fingers'],
  v:['Bet the Van','Roll Again','Go All In on Nothing','Double or Quit','Kiss the Dice','Walk Under the Ladder','Push My Luck'],
  s:['The House Always Hums','Snake Eyes Again, Darling','Seven Came Up Eleven Times','My Lucky Shirt Has a Hole in It','Heads I Win, Tails You Drive','The Black Cat Crossed Back','Bad Luck Knows My Address','Close Only Counts in Love Songs']}),
T('time','Time',2,{
  n:['Broken Clock','Hourglass','Old Calendar','Last Minute','Pocket Watch','Yesterday\'s Paper','Long Year','Second Hand'],
  p:['Broken Clocks','Lost Years','Yesterdays','Old Calendars','Late Trains','Hourglasses','Last Minutes','Birthdays'],
  v:['Stop the Clock','Waste Another Year','Wind It Back','Run Out of Tomorrow','Show Up Late on Purpose','Borrow an Hour','Forget What Day It Is'],
  s:['Half Past Whatever','The Clock Is Lying Again','Ten Years Went Out for Milk','Give Me Back My Thirties','It Was Later Than I Thought','Yesterday Won\'t Return My Calls','Right on Time for Once','Last Year Called Collect']}),
T('fire','Fire',2,{
  n:['Matchstick','Burning Bridge','Slow Burn','Smoke Signal','Ember','Gasoline Heart','Bonfire','Fire Alarm'],
  p:['Embers','Sparks','Smoke Signals','Matches','Burnt Letters','Flames','Ashes','Bonfires'],
  v:['Light the Match','Dance Through the Smoke','Burn It Slowly','Feed the Flames','Pull the Fire Alarm','Play with Matches','Walk on the Coals'],
  s:['Hot Enough to Melt the Strings','Smoke Without a Permit','I Brought the Matches','The Kitchen Was Like That Already','Too Bright to Look At','Burned the Toast and the House Down','Ashes Look Good on You','Somebody Call the Brigade']}),
T('wild','The Wild',2,{
  n:['Mountain Trail','River Bend','Tall Pine','Campfire','Thunder Valley','Lost Compass','Wolf Track','Canyon'],
  p:['Mountains','Rivers','Tall Pines','Campfires','Canyons','Wild Roses','Wolf Tracks','Open Plains'],
  v:['Follow the River Down','Sleep Under the Pines','Lose the Compass','Climb Until It Hurts','Howl Back','Live Off the Land','Get Lost on Purpose'],
  s:['The Bear Was Here First','No Signal, No Problem','The Tent Blew Away Again','The Mountain Doesn\'t Know Your Name','Raised by Raccoons','Trees Make Better Neighbours','Boots Full of River','North Is That Way, I Think']}),
T('animals','Animals',2,{
  n:['Stray Dog','Alley Cat','Lone Coyote','Racehorse','Rattlesnake','Old Hound','Hungry Wolf','Crow'],
  p:['Stray Dogs','Alley Cats','Coyotes','Wild Geese','Crows','Rattlesnakes','Racehorses','Hungry Wolves'],
  v:['Run with the Dogs','Feed the Strays','Ride the Bull Twice','Howl Out of Tune','Teach the Crow to Swear','Race the Greyhound','Let the Cat Decide'],
  s:['The Dog Ate My Alibi','Never Lend a Goat Your Guitar','That Horse Knows Too Much','The Cat Came Back with Friends','Every Pigeon Has a Plan','Too Many Roosters, Not Enough Morning','Beware of the Bass Player\'s Dog','The Crow Remembers Your Face']}),
T('style','Looking Good',2,{
  n:['Leather Jacket','Mirror','Silk Shirt','Gold Watch','Red Lipstick','New Haircut','Platform Shoe','Pair of Shades'],
  p:['Leather Jackets','Silk Shirts','Sharp Suits','Gold Rings','High Heels','Dark Shades','Loud Trousers','New Haircuts'],
  v:['Strut Past My Ex','Overdress for Breakfast','Pop the Collar','Check Every Mirror','Wear It Like You Stole It','Turn Every Head','Iron Nothing'],
  s:['These Pants Pay Rent','The Mirror Asked for an Autograph','Too Pretty to Carry Amps','Dressed Up, Nowhere to Park','My Jacket Got In Without Me','Cheap Suit, Expensive Walk','Hair Like a Headline','I Woke Up at Noon Like This']}),
T('calls','Late Night Calls',2,{
  n:['Missed Call','Voicemail','Pay Phone','Wrong Number','Dial Tone','Busy Signal','Long Distance Call','Blue Tick'],
  p:['Missed Calls','Voicemails','Wrong Numbers','Dial Tones','Pay Phones','Unread Messages','Bad Connections','Blue Ticks'],
  v:['Pick Up on the First Ring','Leave It on Read','Call Back Tomorrow','Hang Up First','Hold the Line','Prank Call the Bakery','Listen to It Ring'],
  s:['Typing, Typing, Gone','You Have One New Heartache','Sorry, Wrong Lover','I Know You Saw It','The Number You Loved Is Out of Service','One Bar and a Prayer','Who Is This and Why Am I Crying','Pocket Dial Confession']}),
T('school','School',2,{
  n:['Detention','Back Row','Locker','Fire Drill','Report Card','School Bus','Hall Pass','Substitute Teacher'],
  p:['Lockers','Report Cards','Fire Drills','Class Clowns','Hall Passes','Pop Quizzes','Back Rows','Chewed Pencils'],
  v:['Skip Third Period','Pass Me a Note','Fail with Style','Sleep Through Science','Carve Our Names in the Desk','Miss the Bus on Purpose','Copy My Homework'],
  s:['Straight A\'s in Trouble','The Bell Doesn\'t Dismiss Me','Summer Starts at Three Fifteen','My Permanent Record Goes Gold','Gym Class Survivor','Nobody Used the Algebra','Meet Me Behind the Science Block','Talent Show, Second to Last']}),
T('travel','Faraway Places',2,{
  n:['Passport','Window Seat','Postcard','Foreign Moon','Lost Luggage','Departure Gate','Island','Border Crossing'],
  p:['Postcards','Passports','Foreign Skies','Window Seats','Lost Suitcases','Distant Shores','Departure Gates','Islands'],
  v:['Miss My Flight','Follow the Trade Winds','Learn to Say Goodbye in Nine Languages','Send You a Postcard','Cross the Border Barefoot','Sleep in the Airport','Go Where Nobody Knows Us'],
  s:['My Suitcase Went Somewhere Better','Wish You Were Here Instead of Him','Lost in Translation and Loving It','Gate Closed, Heart Open','The Map Ends at Your Street','Eleven Hours by the Window','Every Beach Looks Like Goodbye','Duty Free and Easy']}),
T('winter','Winter',2,{
  n:['First Snow','Frozen Lake','Empty Ski Lift','Black Ice','Wool Coat','Snowed In Cabin','Icicle','Cold Front'],
  p:['Snowflakes','Icicles','Frozen Lakes','Long Nights','Wool Coats','Bare Trees','Cold Hands','Broken Heaters'],
  v:['Skate on Thin Ice','Wait for the Thaw','Bury It in Snow','Steal the Blanket','Freeze at the Bus Stop','Shovel My Own Way Out','Keep the Fire Going'],
  s:['Your Hands Are Colder Than Your Heart','The Heater Quit Before I Did','Snow on the Amplifier','January Lasted All Year','Four Sweaters and a Sad Song','Footprints Going One Way','Breath Like a Ghost','The Lake Is Holding Its Breath']}),
T('jealousy','Jealousy',2,{
  n:['Green Eye','Side Glance','New Boyfriend','Other Woman','Old Flame','Borrowed Ring','Wandering Eye','Suspicious Text'],
  p:['Green Eyes','Old Flames','Side Glances','Second Phones','Sharp Whispers','Wandering Eyes','Rumours','Borrowed Rings'],
  v:['Read Your Messages','Watch You Dance with Him','Drive Past Your House','Pretend I Don\'t Care','Ask Who She Is','Dance Too Close to Your Friend','Count His Muscles'],
  s:['He Doesn\'t Even Like Your Dog','Who\'s That in Your Profile Picture','Her Name Again','I\'m Not Jealous, I\'m Just Parked Here','Green Looks Terrible on Me','You Laughed at His Joke','He Has My Seat and My Jacket','Tell Him the Bassist Says Hello']}),
T('hope','Hope',2,{
  n:['Sunrise','Candle','Open Window Tonight','New Leaf','Second Chance','Silver Lining','Green Light','Better Day'],
  p:['Sunrises','Candles','Second Chances','Silver Linings','Better Days','Green Lights','New Leaves','Open Arms'],
  v:['Hold On Until Morning','Try One More Time','Plant Something Small','Leave a Light On','Look Up for Once','Sing It Anyway','Believe in Tuesday'],
  s:['It Gets Louder Before It Gets Better','The Sun Came Back Without Asking','Good News Is Stuck in Traffic','Somebody Left the Light On','Small Steps, Big Boots','Morning Owes Us One','Still Standing, Slightly Sideways','Tomorrow Kept Its Promise']}),
T('battles','Battles',2,{
  n:['War Drum','Iron Shield','Battle Flag','Last Stand','Trumpet Call','Broken Spear','Fortress','Marching Boot'],
  p:['War Drums','Iron Shields','Marching Boots','Battle Flags','Broken Spears','Trumpets','Fortress Walls','Old Soldiers'],
  v:['Hold the Line Until Dawn','Beat the War Drum','Charge the Hill Again','Raise the Flag','March Through the Mud','Never Surrender the Stage','Sound the Trumpets'],
  s:['We Brought Guitars to a Sword Fight','The General Lost the Map','Ten Thousand Boots and No Socks','Both Sides Know This Chorus','The Hill Was Not Worth It','Tell My Mother I Was Loud','Nobody Won on Wednesday','The Last Drummer Standing']}),
T('family','Family',2,{
  n:['Big Sister','Grandmother\'s Ring','Little Brother','Crowded Table','Wedding Photo','Black Sheep','Family Tree','Father\'s Watch'],
  p:['Brothers','Sisters','Cousins','Old Recipes','Family Trees','Black Sheep','Wedding Photos','Crowded Tables'],
  v:['Call Your Grandmother','Fight Over the Front Seat','Pass the Potatoes','Blame My Brother','Dance at Every Wedding','Wear My Father\'s Coat','Sit at the Kids\' Table'],
  s:['Uncle Somebody Is Dancing Again','Mom Said It\'s My Turn','Same Nose, Different Trouble','Nine Cousins, One Bathroom','My Sister Learned the Drums Out of Spite','You Can\'t Return a Brother','Dad\'s Still Fixing the Same Car','Grandma Outlived the Piano']}),
T('heroes','Heroes',2,{
  n:['Red Cape','Secret Identity','Statue','Gold Medal','Masked Stranger','Rooftop Hero','Dragon Slayer','Last Hope'],
  p:['Capes','Statues','Gold Medals','Masked Strangers','Dragon Slayers','Champions','Sidekicks','Brave Faces'],
  v:['Save the Day by Lunchtime','Hang Up the Cape','Leap Before I Look','Rescue the Drummer','Stand Up for the Small Guy','Run into the Smoke','Hide My Secret Identity'],
  s:['Every Hero Needs a Day Job','The Cape Is in the Wash','Nobody Thanks the Sidekick','Bulletproof Until Breakfast','They Built the Statue Too Short','Saved the World, Missed the Bus','Mask On, Glasses Fogged','My Mother Sewed This Costume']}),
T('music','Music',2,{
  n:['Broken String','Loud Amplifier','Old Record','Last Encore','Drum Solo','Jukebox','Wrong Note','Radio'],
  p:['Broken Strings','Old Records','Power Chords','Encores','Jukeboxes','Drum Solos','Wrong Notes','Love Songs'],
  v:['Turn It Up Again','Play It by Ear','Miss the Key Change','Sing the Wrong Words','Drown Out the Neighbours','Dance to the Dial Tone','Tune It by Tuesday'],
  s:['This One Goes Out to the Landlord','The Chorus Comes Back Twice','I Only Know Four Chords','The Drummer Counted to Five','Everybody Hates a Bass Solo but Me','Side B Is Better','Play the One We Know','The Song I Wrote About This Song']}),
T('trains','Trains',2,{
  n:['Freight Train','Lonesome Whistle','Railway Track','Night Express','Steam Engine','Empty Platform','Boxcar','One Way Track'],
  p:['Boxcars','Lonesome Whistles','Railway Tracks','Steam Engines','Empty Platforms','Ticket Stubs','Freight Trains','Night Trains'],
  v:['Hop the Freight Train','Miss the Nine Fifteen','Ride It to the End of the Line','Sleep in the Boxcar','Chase the Whistle','Lay My Penny on the Track','Wave from the Caboose'],
  s:['That Whistle Knows My Name','The Nine Fifteen Was Early for Once','Forty Boxcars and a Harmonica','She Left on Platform Two','Mind the Gap Between Us','Delayed Due to Heartbreak','Coal Dust on My Sunday Suit','End of the Line, Start of the Song']})
];
const themes = themeDefs.map(t=>({id:t.id,name:t.name,unlock:t.unlock}));
const words = {}; themeDefs.forEach(t=>words[t.id]=t.w);

// ---------------------------------------------------------------- which themes suit which genre
// perfect | good | bad, everything else is ok (which topics a game contains is dealt at random, see deal() in engine.js)
const M = {
  rock:     'road rebellion freedom party wild heroes|love heartbreak night cars fame youth revenge summer lies fight luck time fire school jealousy hope battles music trains|dreams rain work secrets legends',
  pop:      'love heartbreak party summer dancing calls school jealousy|friends night dreams secrets fame youth money lies lonely style travel hope heroes music|monsters outlaws legends apocalypse work battles trains',
  punk:     'rebellion freedom money youth work lies school|revenge city friends party apocalypse fight wild animals|love sea dreams legends rain fame time travel hope',
  country:  'heartbreak road home rain animals jealousy family|love freedom cars outlaws friends work summer party lies lonely luck wild calls travel hope trains|space future legends apocalypse monsters music',
  hiphop:   'money fame city revenge fight style|party cars night friends home outlaws dreams lies calls school battles family heroes|sea legends rain monsters freedom',
  blues:    'heartbreak work rain night lies lonely trains|money road secrets love outlaws luck time animals winter jealousy family|party dancing future space legends summer school travel heroes',
  disco:    'party dancing night style music|love fame money summer city space luck fire calls travel jealousy heroes|apocalypse rain outlaws work rebellion lonely wild winter battles trains',
  ska:      'party friends city rebellion fight school|work money summer youth dancing freedom style family music trains|space dreams legends apocalypse heartbreak lonely time',
  funk:     'dancing money party luck style music|night love city cars fame space friends fire animals|heartbreak rain apocalypse sea legends lonely',
  metal:    'rebellion monsters revenge apocalypse legends fight fire battles heroes|outlaws freedom night space heartbreak wild animals winter|summer dancing love friends party luck style calls travel hope family',
  reggae:   'freedom summer sea friends wild travel hope|love rebellion rain home dancing party fight animals family|monsters future legends fame revenge lies winter heroes',
  house:    'dancing night love party travel hope music|summer freedom city space secrets style calls|monsters legends outlaws work heartbreak lies fight wild animals school trains',
  swing:    'dancing love city secrets luck style music|party night fame money heartbreak outlaws lies winter jealousy heroes trains|apocalypse future monsters work rebellion fight wild',
  synthpop: 'night heartbreak city future lonely calls|love dancing dreams secrets space fame lies time winter hope heroes|road home monsters outlaws work fire wild animals family',
  surf:     'summer sea cars wild travel|party love freedom youth monsters road school|money work future apocalypse rain lies time fire winter battles',
  soul:     'love heartbreak secrets lies time calls hope|rain night freedom dreams home dancing lonely style winter jealousy family|monsters future outlaws space legends animals',
  techno:   'dancing night future trains fire|space city party apocalypse freedom lonely time travel battles music|love heartbreak home rain friends luck animals school jealousy family',
  bluegrass:'road home outlaws luck wild family trains|heartbreak work rain money freedom friends animals hope|future space fame apocalypse city fire style calls music',
  salsa:    'love dancing summer fire jealousy|party night city secrets sea heartbreak lies luck travel music|work future apocalypse space monsters lonely school winter battles trains',
  lofi:     'rain dreams night youth lonely time winter|love heartbreak city secrets home work calls school trains|rebellion outlaws party monsters fame fight luck fire battles heroes',
  doom:     'apocalypse monsters rain winter battles|heartbreak revenge legends sea dreams work lonely fight time fire|party dancing love summer friends luck style calls school travel hope music',
  dnb:      'city night revenge fire battles music|dancing future space monsters rebellion party fight heroes|love home rain heartbreak sea jealousy hope family',
  polka:    'party home friends animals family|dancing love work summer money luck winter music|space apocalypse fame revenge future lies lonely fight time calls jealousy',
  prog:     'space legends dreams future time travel battles heroes|sea monsters apocalypse secrets freedom lonely wild winter|love party dancing money cars style jealousy'
};
const matchTable = {};
for(const g in M){ const [p,o,b] = M[g].split('|').map(s=>s.split(' ')); const row = matchTable[g] = {};
  p.forEach(t=>row[t]=3); o.forEach(t=>row[t]=2); b.forEach(t=>row[t]=0); }
const match = (g,t) => { const row = matchTable[g]; return row && row[t]!==undefined ? row[t] : 1; };

// ---------------------------------------------------------------- things to buy
const furniture = [
  {id:'sofa',   name:'Rescued sofa', cost:250,  rest:0.35, desc:'Found on the pavement. It has forgiven everyone.'},
  {id:'beanbag',name:'Beanbag',      cost:400,  rest:0.45, desc:'Easy to get into. Nobody has ever left with dignity.'},
  {id:'arcade', name:'Arcade machine',cost:2200, rest:0.6,  desc:'Plays one game, badly. Drummers love it.'},
  {id:'hottub', name:'Hot tub',      cost:12000,rest:0.8,  desc:'Runs on spare hot water from the laundry downstairs. Smells of lavender.'}
];
const courses = [
  {id:'postcards', name:'Postcards to Strangers', tier:1, gain:{lyr:1},                 cost:60,  time:0, energy:1, desc:'Write to ten people you have never met. Three write back. One is furious.'},
  {id:'buckets',   name:'Bucket Drumming',        tier:1, gain:{rhy:1},                 cost:70,  time:0, energy:1, desc:'Hit every bucket in the building. Return the mop to its owner.'},
  {id:'shower',    name:'Shower Singing',         tier:1, gain:{mel:0.8,cre:0.3},       cost:85,  time:0, energy:1, desc:'Great echo, unlimited confidence, slightly pruney fingers.'},
  {id:'finger',    name:'Finger Painting',        tier:2, gain:{cre:1.1},               cost:110, time:0, energy:1, desc:'Paint your feelings. Your feelings turn out to be a horse.'},
  {id:'dusting',   name:'Extreme Dusting',        tier:2, gain:{pol:1.1},               cost:120, time:0, energy:1, desc:'If you can spot one crumb on black velvet, you can spot a bad note.'},
  {id:'rhyme',     name:'Rhyme Wrestling',        tier:2, gain:{lyr:0.7,rhy:0.5},       cost:145, time:0, energy:1, desc:'Two poets, one mat. First to rhyme with "orange" wins.'},
  {id:'hummus',    name:'Hum with the Fridge',    tier:3, gain:{mel:1,pol:0.3},         cost:260, time:3, energy:1, desc:'The fridge has perfect pitch. It has been waiting years for a duet.'},
  {id:'trampoline',name:'Trampoline Maths',       tier:3, gain:{rhy:1,cre:0.3},         cost:290, time:3, energy:2, desc:'Count to four while upside down. Then do it in seven.'},
  {id:'eaves',     name:'Bus Stop Listening',     tier:3, gain:{lyr:0.9,cre:0.5},       cost:330, time:3, energy:1, desc:'Sit quietly and write down what people say. It is mostly about knees.'},
  {id:'opera',     name:'Opera for Beginners',    tier:4, gain:{mel:1,lyr:0.5},         cost:640, time:4, energy:2, desc:'Learn to sing "pass the salt" for eleven minutes.'},
  {id:'watch',     name:'Watch Repair Camp',      tier:4, gain:{pol:1,rhy:0.5},         cost:700, time:4, energy:1, desc:'Tiny screws, tinier screwdriver. Nobody is allowed to sneeze.'},
  {id:'dreams',    name:'Competitive Dreaming',   tier:4, gain:{cre:1.5},               cost:760, time:4, energy:1, desc:'Nap for points. Last year\'s champion dreamed a whole musical about ducks.'},
  {id:'llama',     name:'Llama Conducting',       tier:5, gain:{rhy:0.9,mel:0.7},       cost:1500,time:5, energy:2, desc:'Lead forty llamas through a waltz. They respect a firm elbow.'},
  {id:'hermit',    name:'Hermit Weekend',         tier:5, gain:{lyr:0.9,cre:0.7},       cost:1650,time:5,energy:2, desc:'Two days in a cave with a pencil. The echo is a harsh editor.'},
  {id:'goldear',   name:'Golden Ear Academy',     tier:5, gain:{pol:1,mel:0.6},         cost:1800,time:5,energy:2, desc:'Hear a pin drop, name the pin, and say which room needs a rug.'}
];
const ads = [
  {id:'flyer', name:'Flyer on a lamp post', cost:100,  time:4,  quality:1, desc:'Cheap paper, big letters. You will meet some characters.'},
  {id:'radio', name:'Local radio spot',     cost:500,  time:7,  quality:2, desc:'Twenty seconds between the traffic and the lost cats.'},
  {id:'scout', name:'Talent scout',         cost:2500, time:10, quality:3, desc:'Wears a hat, knows everybody, never says how.'}
];
const quirks = [
  {id:'bookworm',  name:'Bookworm',         desc:'Reads in the bath. Makes 15% more Lyrics.',                           effect:{stat:'lyr',mul:1.15}},
  {id:'daydreamer',name:'Daydreamer',       desc:'Was not listening just now. Makes 15% more Creativity.',             effect:{stat:'cre',mul:1.15}},
  {id:'hummer',    name:'Constant Hummer',  desc:'Never stops, not even at funerals. Makes 15% more Melody.',           effect:{stat:'mel',mul:1.15}},
  {id:'tapper',    name:'Table Tapper',     desc:'Every table is a drum. Makes 15% more Rhythm.',                       effect:{stat:'rhy',mul:1.15}},
  {id:'neatfreak', name:'Neat Freak',       desc:'Irons their socks. Makes 15% more Polish.',                          effect:{stat:'pol',mul:1.15}},
  {id:'marathon',  name:'Marathon Legs',    desc:'Uses 25% less energy on every job.',                                 effect:{energyUse:0.75}},
  {id:'napper',    name:'Champion Napper',  desc:'Can sleep standing up. Gets energy back 40% faster.',                effect:{rest:1.4}},
  {id:'showoff',   name:'Show-off',         desc:'Brings their own spotlight. Solos score 30% more.',                  effect:{solo:1.3}},
  {id:'noodler',   name:'Endless Noodler',  desc:'Cannot walk past an instrument. Jamming earns 30% more inspiration.', effect:{jam:1.3}},
  {id:'leather',   name:'Leather Trousers', desc:'They squeak. Makes 20% more points in Rock songs.',                  effect:{family:'rock',mul:1.2}},
  {id:'hayseed',   name:'Barn Raised',      desc:'Knows a horse by name. Makes 20% more points in Country songs.',      effect:{family:'country',mul:1.2}},
  {id:'nightowl',  name:'Night Owl',        desc:'Owns forty glow sticks. Makes 20% more points in Electronic songs.',  effect:{family:'electronic',mul:1.2}},
  {id:'remixer',   name:'Seen It, Remixed It', desc:'Makes old ideas feel new. Repeating a mix hurts half as much.',   effect:{repeat:0.5}},
  {id:'waver',     name:'Waves at Everyone',desc:'Even at buses. Your songs win 12% more fans.',                       effect:{fans:1.12}}
];

// ---------------------------------------------------------------- places
const cities = [
  {name:'Lower Drizzle',  tag:'Home sweet damp home'},
  {name:'Crumpet Falls',  tag:'Twinned with a bakery'},
  {name:'Port Wobble',    tag:'The pier is mostly straight'},
  {name:'Gravelmouth',    tag:'Famous for its gravel'},
  {name:'Biscuit Junction',tag:'All trains stop for tea'},
  {name:'Mount Sideways', tag:'Hold on to the railing'},
  {name:'Neon Marsh',     tag:'The frogs glow a bit'},
  {name:'Saint Kevin',    tag:'He was just very nice'},
  {name:'Goosehaven',     tag:'The geese are in charge'},
  {name:'Velvet Quarry',  tag:'Softest rocks around'},
  {name:'Grand Kerfuffle',tag:'Something is always happening'},
  {name:'Turnip City',    tag:'The big one. Turnips everywhere'}
];
const cPre = ['Pickle','Thunder','Muffin','Wobble','Copper','Badger','Noodle','Marble','Trouser','Lantern','Pudding','Kettle','Whisker','Gravy','Button','Turnip','Bumble','Velvet','Goblin','Soggy','Mustard','Otter','Fiddle','Clatter','Moss','Bucket','Waffle'];
const cSuf = ['ford','mouth','borough','stead','wick','dale','haven','ville','port','bury','holm'];
const cMod = ['','New ','Upper ','Far ','Great ','Little ','Old ','Even Further '];
const cTag = ['Bring a coat','Please mind the ducks','Home of the long bench','Population: loud','Now with a second traffic light','Voted nearly best town','The statue is not to scale','Ask about the cheese','No one remembers why','Closed on Wednesdays','The clock is always wrong','Twice the hills, half the shops','Best puddles in the region'];
// Every index gives its own name, for ever. 27 and 11 share no factors, so all 297 pairs appear before a repeat.
function cityInfo(i){ i = Math.max(0,Math.floor(i)||0);
  if(i<cities.length) return cities[i];
  const k = i-cities.length, n = cPre.length*cSuf.length, lap = Math.floor(k/n), j = k%n;
  let name = cPre[j%cPre.length]+cSuf[j%cSuf.length];
  name = cMod[lap%cMod.length]+name; const era = Math.floor(lap/cMod.length); if(era) name += ' '+(era+1);
  return {name, tag:cTag[(k*5)%cTag.length]}; }
// The first route is the same length as the full list of places, so a seed can shuffle the order of a whole tour.
const cityTotal = cities.length+cPre.length*cSuf.length;
const cityName = (i,seed) => cityInfo(seed&&i<cityTotal ? (seed+i*(cityTotal%7?77:80))%cityTotal : i).name;

// ---------------------------------------------------------------- people and bands
const first = 'Ada Bo Cleo Dex Edie Fitz Gus Hana Ines Juno Kit Lola Milo Nia Otto Pip Quinn Remy Suki Theo Uma Vik Wren Yara Zeb Asha Benji Coco Dina Emeka Fern Gigi Hugo Imani Jules Kofi Lupe Mabel Nilo Olive Paz Rafi Sol Tariq Ursa Vera Wanda Yuki Zola Amara Bruno Chidi Dot Esme Farah Goldie Hiro Ivo Jaya Keiko Lars Marta Noor Omar Priya Roman Sana Tilda Winnie Ziggy Bea Cyrus Dilys Ezra Flo Mei Ravi Sven'.split(' ').filter(n=>n!=='Dot'&&n!=='Ziggy');
const last = 'Pickles Wobbleton Fuzz Crumb Vandersock Thunderby Muffet Gravel Lintworth Biscuit Marmalade Clank Dribble Hotplate Mudge Noodleman Quiff Rumpus Sideburn Tumbler Umbrage Velour Wigglesworth Zipper Bramble Clatter Doodle Fandango Gusto Hullabaloo Jumble Kazoo Lampshade Mischief Nettle Oddsock Pumpernickel Quibble Rascal Snorkel Trousers Twang Waffles Yodel Zigzag Bellbottom Cardigan Dungaree Flapjack Teacup Crumpet Toggle Racket Fizz Spatula Kerfuffle Moonboot Gherkin Tinsel Wallop'.split(' ');
const nick = ['Lefty','Socks','Turbo','The Kettle','Spin Cycle','Loud','Two Hats','Crumbs','Static','Biscuits','Boots','No Refunds','Echo','Mumbles','Tuesday','Extra Large','Fuse Box','The Moth'];
function personName(r=Math.random){ const f = pick(first,r), l = pick(last,r), k = r();
  if(k<0.86) return f+' '+l;
  if(k<0.95){ const s = f+' "'+pick(nick,r)+'" '+l; return s.length<=24 ? s : f+' '+l; }
  return pick(['MC ','DJ ','Big ','Lil ','Baron ','Doctor ','Captain '],r)+f; }

const bAdj = ['Damp','Suspicious','Velvet','Unpaid','Electric','Lopsided','Second-Hand','Nervous','Magnificent','Rusty','Overdue','Polite','Runaway','Squeaky','Invisible','Reluctant','Midnight','Borrowed','Glittering','Grumpy','Accidental','Sleepy','Sideways','Tangerine','Furious','Wobbly','Part-Time','Thunderous','Crinkly','Unlicensed'];
const bPl = ['Socks','Badgers','Toasters','Lampshades','Uncles','Pigeons','Teaspoons','Accountants','Kettles','Otters','Trousers','Volcanoes','Librarians','Gherkins','Moths','Cardigans','Plumbers','Ferrets','Dentists','Flamingos','Turnips','Radiators','Wizards','Mops','Astronauts','Hamsters','Weathermen','Skeletons','Coathangers','Canaries'];
const bN = ['Laundry','Thunder','Pudding','Gravel','Moonbeam','Static','Biscuit','Badger','Velour','Trouser','Panther','Bucket','Neon','Turnip','Goose','Lightning','Cabbage','Carpet','Comet','Marmalade'];
const bEnd = ['Parade','Committee','Machine','Orchestra','Department','Disaster','Brigade','Hotline','Society','Incident','Airport','Emergency','Club','Situation','Repair Shop','Union'];
const bSolo = ['Mildly Alarming','Please Hold','Wet Floor Sign','Mum\'s Van','Gate Number Nine','Ask Your Dentist','Sorry Neighbours','The Loud Upstairs','Lost Property','Batteries Not Included','Left Sock Only','Return by Friday','Hot Wash','Do Not Iron','Three Coins Short','Some Assembly Required'];
function bandName(r=Math.random){ const k = r();
  if(k<0.42) return 'The '+pick(bAdj,r)+' '+pick(bPl,r);
  if(k<0.62) return pick(bN,r)+' '+pick(bEnd,r);
  if(k<0.74) return pick(first,r)+' and the '+pick(bPl,r);
  if(k<0.84) return pick(['Eleven','Forty','Seven Hundred','Too Many','Not Enough','Several','Nearly Six','Absolutely No'],r)+' '+pick(bPl,r);
  if(k<0.94) return 'The '+pick(bN,r)+' '+pick(bEnd,r);
  return pick(bSolo,r); }
function rivalBand(r=Math.random){ const k = r();
  if(k<0.5) return bandName(r);
  if(k<0.66) return pick(bPl,r)+' of '+pick(['Doom','Leisure','Tomorrow','Regret','Mystery','Quality','Tuesday','the North','the Night Bus','Distinction'],r);
  if(k<0.8) return personName(r);
  if(k<0.92) return pick(cPre,r)+' '+pick(['Boys','Sisters','Twins','Brothers','Gang','Kids','Family','Crew'],r);
  return pick(cities,r).name+' '+pick(['All Stars','Ramblers','Sound System','Town Band','Rhythm Club'],r); }

// ---------------------------------------------------------------- song titles
const tAdj = ['Haunted','Second-Hand','Borrowed','Electric','Reluctant','Magnificent','Unexpected','Forgotten','Velvet','Runaway','Invisible','Upside-Down','Neon','Homemade','Dramatic','Imaginary','Reckless','Golden','Restless','Crooked','Lonesome','Beautiful','Paper','Dangerous','Last','Midnight','Broken Down','Tuesday'];
const tNum = ['Three','Seven','Nine','Forty','Eleven','A Hundred','A Thousand'];
const generic = [
  ['{A} {n}',5],['{A} {p}',5],['Somebody Stole My {n}',1],['Too Many {p}',2],['{p} Before Breakfast',1],['Me, You and the {n}',2],
  ['Ballad of the {A} {n}',1.5],['Let\'s {v}',4],['How to {v}',2],['Don\'t {v}',2],['{v} (One More Time)',1.5],['{v}',6],
  ['{N} {p}',2],['Nobody Warned Me About the {p}',1],['All My Friends Are {p}',0.6],['Kings of the {n}',1],['The {n} Knows My Name',1],
  ['One {n} Too Many',1],['We Need to Talk About the {n}',0.8],['Return of the {n}',1.2],['I\'d Rather {v}',2],['{p} and Other Problems',0.8],
  ['{p} and Bad Decisions',1.5],['Under the {A} {n}',1.2],['Give Me Back My {n}',1.5],['{p} at Dawn',1.5],['Heart Like a {n}',1.5],['No {p} Tonight',1.5]
];
const flavour = {
  rock:['{n} on Eleven','Loud {p}','{n} Thunder','Born to {v}'],
  pop:['{n}, Oh Oh','{n} Forever','Sparkly {n}','Ooh, {p}'],
  punk:['{p} Now!','No More {p}','Free the {n}','I Hate Your {n}','{n} Riot'],
  country:['{A} {n} and a Pickup Truck','Lord, I Miss That {n}','{n} on the Porch','Grandpa\'s {n}'],
  hiphop:['{p} on Repeat','{n} Business','Pull Up with the {n}','{A} {n} (Remix)'],
  blues:['{A} {n} Blues','Low Down {n} Blues','Woke Up with {p}','{n} Done Left Me'],
  disco:['{n} Fever Dream','Boogie on the {n}','{n} Under the Mirror Ball','Get Down, {n}'],
  ska:['Pick It Up ({n})','{n} in a Pork Pie Hat','Rude {n}','Checkered {n}'],
  funk:['{n} Got the Groove','Greasy {p}','The {n} Strut','{n} on the One'],
  metal:['{n} of Steel','Wrath of the {n}','{p} from the Pit','Forged by {p}','Hail the {n}'],
  reggae:['{n} in the Sunshine','Easy, {n}','{n} at Sundown','{n} Take It Slow'],
  house:['{A} {n} (Warehouse Mix)','Feel the {n}','{n} at 4 AM','Lift Up Your {p}'],
  swing:['The {n} Hop','{n} in a Top Hat','Swing That {n}','{n} at the Savoury Ballroom'],
  synthpop:['Digital {n}','{n} in Pastel','{p} in the Neon Rain','Analogue {n}'],
  surf:['{n} Beach','Hang Ten, {n}','{n} Wipeout Party','Surfin\' {p}'],
  soul:['Sweet, Sweet {n}','{n}, Baby, Please','Lay Down That {n}','Mmm, {p}'],
  techno:['{n}_04','{n} Sequence','Bunker {n}','{n} {n} {n}'],
  bluegrass:['{n} Holler','{n} on the Mountain','Pickin\' {p}','{n} Creek Breakdown'],
  salsa:['{n} Fiesta','Ay, {n}!','{n} con Sabor','La {n}'],
  lofi:['{A} {n} (Rainy Window)','{n} to Study To','Sleepy {n}','{n}, but Quieter'],
  doom:['{n} of Endless Sorrow','Slowly Come the {p}','Tomb of the {n}','Eternal {n}'],
  dnb:['{n} Rewind','{n} at 174','Jungle {n}','{A} {n} (Bassline Edit)'],
  polka:['The {n} Polka','{n} Oompah','Roll Out the {p}','Hey! {n}! Hey!'],
  prog:['{n}, Part IV: The {A} Gate','The {n} Suite in Nine Movements','{A} {n} (Twenty Minute Version)','Chronicles of the {A} {n}']
};
const weighted = (list,r) => { let s = 0; for(const x of list) s += x[1]; s *= r(); for(const x of list){ s -= x[1]; if(s<0) return x[0]; } return list[0][0]; };
function songTitle(genreId,themeId,r=Math.random){
  const w = words[themeId] || words.love, k = r();
  if(k<0.13) return pick(w.s,r);
  const tpl = k<0.42 && flavour[genreId] ? pick(flavour[genreId],r) : weighted(generic,r);
  const n = pick(w.n,r), p = pick(w.p,r), v = pick(w.v,r), a = pick(tAdj,r);
  const out = tpl.replace(/\{(\w)\}/g,(m,c)=>c==='n'?n:c==='p'?p:c==='v'?v:c==='A'?a:pick(tNum,r)).replace(/\ba (?=(?!One\b)[AEIOU])/g,'an ');
  return out.length<=40 ? out : pick(w.s,r); }

// ---------------------------------------------------------------- reviews
const critics = ['The Daily Racket','Ear Weekly','Vera from Flat 2','Loud and Local','The Gazebo','Uncle Morris','Noise Monthly','A man at the bus stop','The Evening Hum','Basement Radio','Someone\'s mum','Headphone Quarterly','The Tin Trumpet','Dot, downstairs','A passing cyclist','Culture Pigeon'];
const L = {
  bad:['{t} and {g}? That is soup on a bicycle.','{g} about {t}. My ears filed a complaint.','Wrong topic. Even the {g} looked embarrassed by {t}.','Who wanted a {g} song about {t}? Please own up.','A brave idea. {g} and {t} should see other people.'],
  ok:['{g} about {t} is fine. So is plain toast.','{g} sort of works with {t}. Another topic might suit it better.','{g} and {t} shook hands but did not hug.','I nodded. {g} deserves a topic it can really shout about.'],
  good:['You put {t} in a {g} song and it nearly purred. So close to perfect.','{g} and {t} make good neighbours.','Nice pairing. {t} gave the {g} something to chew on.'],
  perfect:['{g} about {t}! Like cheese finding toast.','{g} was made for {t}. Do that again some day.','{g} plus {t}. I have cancelled my other plans.','Finally, somebody understands {g} and {t}.','Mixing {g} with {t} made my hat spin.'],
  weak:{
    lyr:['The words rhymed "door" with "door". Work on the lyrics.','I think the second verse was a shopping list. Lyrics need love.','Lovely noise, but what was it about? Better lyrics, please.','The lyrics went "la" so often I called for help.'],
    cre:['I guessed every note before it came. Get more creative.','Safe as a helmet. Needs a wild idea.','It could use some creativity. Or a duck. Anything.','Very normal. I was hoping for a surprise.'],
    mel:['I tried to hum it and got a dial tone. More melody.','The tune wandered off and nobody followed it.','Where was the melody? I checked under the sofa.','My budgie can do a better tune. He is quite good, though.'],
    rhy:['The beat fell down the stairs. Practise that rhythm.','I clapped along and hurt myself. Rhythm needs work.','My foot tapped once, then asked to leave. Fix the rhythm.','The drums and the song met for the first time today.'],
    pol:['Sounds like it was mixed inside a sock. More polish.','I could hear someone\'s lunch. Polish it up.','Rough round the edges, and the middle too. Mix it better.','Was that a mistake at the end? And the start? Needs polish.']},
  strong:{
    lyr:['The words! I wrote one on my arm.','Those lyrics made me phone my sister.','Every line is a T-shirt.'],
    cre:['Wildly inventive. I dropped my sandwich.','I have never heard that before, and I live near a zoo.','So many ideas. I took notes, then a lie down.'],
    mel:['The tune moved into my head and bought curtains.','I hummed it at the dentist. So did the dentist.','That melody could butter bread by itself.'],
    rhy:['My knees have joined the band.','That rhythm got my gran out of her chair. And over it.','The beat is so good the washing machines joined in.'],
    pol:['Shiny enough to check your teeth in.','Every sound in its place, like a posh cutlery drawer.','So clean I took my shoes off to listen.']},
  low:['It ends, which I enjoyed.','Everyone was clearly in the same room. That is a start.','I have heard worse, but that was a car.','The silence afterwards was very well done.','Keep going. Everybody has to have a Tuesday.'],
  mid:['Solid stuff. I moved my head on purpose.','Good enough to miss my bus for. The slow bus.','I would hear it again if my hands were full.','Getting warmer. Bring a bigger chorus next time.'],
  high:['I played it nine times. My neighbours want a word.','Call the mayor. We need a statue.','I laughed, I cried, I missed my stop.','Best thing to come out of a laundry since clean socks.','My hat is off. I had to buy a hat first.'],
  repeat:['Didn\'t I hear this one last week? Try a new mix.','{g} about {t} again? The well is getting dusty.','Same recipe, smaller pie. Change the topic.','I liked it more the first time. And the second.'],
  hot:['Everyone wants {g} right now. Good timing.','{g} is on fire this week and they brought marshmallows.','Even my postman is into {g} at the moment.']
};
// Topic name as it reads in the middle of a sentence
const topic = x => { const n = findName(themes,x); return n.toLowerCase(); };
const findName = (list,x) => { if(x && x.name) return x.name; const o = list.find(i=>i.id===x); return o ? o.name : 'music'; };
function reviews(score01,matchTier,ctx,r=Math.random){
  ctx = ctx || {}; const s = LU.clamp(+score01||0,0,1);
  const g = findName(genres,ctx.genre), t = topic(ctx.theme);
  const fill = x => { x = x.replace(/\{g\}/g,g).replace(/\{t\}/g,t); return x.replace(/(^|[.?!] )([a-z])/g,(m,a,b)=>a+b.toUpperCase()); };
  const mt = L[['bad','ok','good','perfect'][LU.clamp(matchTier|0,0,3)]];
  const weak = L.weak[ctx.weakest] || L.low, strong = L.strong[ctx.strongest] || L.mid;
  const mood = s<0.35 ? L.low : s<0.7 ? L.mid : L.high;
  // First critic points at the thing most worth fixing, second one is about the mood of the song
  let a, b;
  if(ctx.repeat && r()<0.75) a = L.repeat;
  else if(matchTier<=0) a = mt;
  else if(matchTier>=3) a = r()<0.6 ? mt : (s<0.8 ? weak : strong);
  else a = s<0.8 ? (r()<0.65 ? weak : mt) : (r()<0.5 ? mt : strong);
  const k = r();
  if(ctx.hot && k<0.3) b = L.hot;
  else if(s<0.35) b = k<0.6 || a===weak ? mood : weak;
  else if(s<0.7) b = k<0.45 ? mood : (a===weak ? strong : weak);
  else b = k<0.5 ? mood : strong;
  if(b===a) b = a===mood ? strong : mood;
  const w1 = pick(critics,r); let w2 = pick(critics,r); if(w2===w1) w2 = critics[(critics.indexOf(w1)+1+Math.floor(r()*(critics.length-1)))%critics.length];
  return [{who:w1,text:fill(pick(a,r))},{who:w2,text:fill(pick(b,r))}]; }

// ---------------------------------------------------------------- challenges, ranks, tips
function challengeText(ch){
  const p = (ch && ch.params) || {}, n = p.n || (ch && ch.goal) || 1, f = LU.fmt(n), many = (a,b) => n===1 ? a : b;
  switch(ch && ch.kind){
    case 'song_genre': return ch.goal>1 ? 'Release '+LU.fmt(ch.goal)+' '+findName(genres,p.genre)+' songs' : 'Release a '+findName(genres,p.genre)+' song';
    case 'song_theme': { const l = topic(p.theme);
      return ch.goal>1 ? 'Release '+LU.fmt(ch.goal)+' songs about '+l : 'Release a song about '+l; }
    case 'solos':   return many('Play a solo','Play '+f+' solos');
    case 'top':     { const k = p.rank || 10; return k===1 ? 'Get a song to number 1' : 'Get a song into the top '+k; }
    case 'perfect': return many('Make a song with a perfect match','Make '+f+' songs with a perfect match');
    case 'insp':    return 'Earn '+f+' inspiration by jamming';
    case 'train':   return many('Finish a training course','Finish '+f+' training courses');
    case 'fans':    return many('Win a new fan','Win '+f+' new fans');
    case 'upgrade': return many('Buy or upgrade something in the store','Buy or upgrade '+f+' things in the store');
    case 'points':  { const s = LU.stat(p.stat); return 'Score '+f+' '+(s?s.name:'')+' points in one song'; }
  }
  return 'Keep the music going'; }
const fanTitles = ['Neighbours Complain','Neighbours Complain Politely','Known on This Street','Big in the Laundromat','Bus Stop Buskers','Gran\'s Favourite Band','Local Racket','Pub Quiz Answer','Heard Through Walls','Poster on a Lamp Post','Talk of the Town','Hummed by Strangers','Regional Nuisance','Free Sandwiches Backstage','Mobbed at the Supermarket','Own Brand of Socks','Statue in the Park','Statue with Pigeons','Theme Park Pending','Heard from the Moon','Household Name in Every House','Beyond Loud'];
const tips = [
  'Drag a tired musician onto the sofa. It works much faster than telling them to cheer up.',
  'A big grin means genre and topic are a perfect match. A frown means the critics are sharpening something.',
  'The first instruments in a line-up count a little more than the last ones.',
  'Icons under an instrument show which skills it uses. Compare those numbers before you choose.',
  'Each musician is best at different things. Pick players whose strong stats fit the instrument.',
  'Put someone on an instrument between songs. Aimless noodling is where inspiration comes from, and it teaches them a thing or two.',
  'A solo costs 30 inspiration and 1 energy. Keep the meter in the green for big points.',
  'Each player can solo once per song, only while the band is recording.',
  'The same mix of genre and topic twice in a row earns less. Even gran noticed.',
  'Hot genres bring in more fans. Check what is hot before you start, then deny that you checked.',
  'Low energy means fewer points. A nap is a production technique.',
  'A drink fills up one musician right away. Earn them from top 10 songs, new levels and challenges.',
  'Everybody has their own kind of music. Country singers earn more points in Country songs, rockers in Rock songs, and so on.',
  'Your writer sets the Lyrics and Creativity. Pick someone who argues with crosswords.',
  'Your mixer adds Polish at the end. Somebody who irons their socks can save a messy song.',
  'Better instruments give more points. Upgrade the ones you use the most.',
  'Reach number 1 to open the next city. The bands there are tougher and have nicer jackets.',
  'You can have up to 6 people playing. An empty spot just means fewer points.',
  'Out of coins? Record another song. Even the bad ones pay for the biscuits.'
];

LU.data = {themeAlias:{snacks:'summer',pets:'home',weather:'rain',mondays:'work',sleep:'dreams',wizards:'legends',robots:'future',villains:'outlaws'}, // old topic ids in saves
  families,genres,themes,match,instruments,furniture,courses,ads,quirks,cities,cityName,cityInfo,cityTotal,
  personName,rivalBand,songTitle,bandName,reviews,challengeText,fanTitles,tips};
})();
