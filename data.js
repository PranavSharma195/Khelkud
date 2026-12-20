/* ==========================================================================
   KHELKUD content: sports, demo games, clubs, events, achievements, quiz.
   Anything marked demo is an example for the prototype, not live activity.
   ========================================================================== */
const SPORTS = [
  { k:'futsal', n:'Futsal', tag:'5-a-side', bg:'#C6FF45', vs:['futsal','multisport'] },
  { k:'basketball', n:'Basketball', tag:'Hoops', bg:'#FFD7C8', vs:[] },
  { k:'badminton', n:'Badminton', tag:'Smash it', bg:'#E8E2FF', vs:['badminton'] },
  { k:'pickleball', n:'Pickleball', tag:'New fave', bg:'#F5E9A8', vs:[] },
  { k:'tennis', n:'Tennis', tag:'Rally', bg:'#C6FF45', vs:[] },
  { k:'swimming', n:'Swimming', tag:'Make waves', bg:'#FFFDF7', vs:[] },
  { k:'running', n:'Running', tag:'Clubs', bg:'#FFD7C8', vs:[] },
  { k:'more', n:'More', tag:'Cricket, gym, yoga…', bg:'#E8E2FF', vs:['cricket','gym','yoga','martial','adventure'] }
];
const SPORT = Object.fromEntries(SPORTS.map(s => [s.k, s]));
const SPORT_OF_VENUE = s => (SPORTS.find(x => x.vs.includes(s)) || SPORT.more).k;

const AREAS = [
  { k:'Kathmandu', n:'Kathmandu' }, { k:'Lalitpur', n:'Lalitpur' }, { k:'Bhaktapur', n:'Bhaktapur' }
];

/* Open games: demo. dayOffset from today, hour in 24h. */
const DEMO_GAMES = [
  { id:'g1', sport:'badminton', title:'Doubles after work', venue:'Baneshwor Recreation Center', area:'Kathmandu', d:0, h:18, cost:250, total:4, joined:3, level:'Intermediate', host:'Demo host' },
  { id:'g2', sport:'futsal', title:'Friday night 5-a-side', venue:'Royal Futsal', area:'Kathmandu', d:1, h:19, cost:150, total:10, joined:7, level:'Mixed', host:'Demo host' },
  { id:'g3', sport:'pickleball', title:'Pickleball for first-timers', venue:'Venue TBC · Jhamsikhel', area:'Lalitpur', d:2, h:7, cost:300, total:4, joined:2, level:'Beginner', host:'Demo host' },
  { id:'g4', sport:'basketball', title:'3v3 half-court run', venue:'Venue TBC · Maharajgunj', area:'Kathmandu', d:2, h:16, cost:100, total:6, joined:4, level:'Intermediate', host:'Demo host' },
  { id:'g5', sport:'futsal', title:'Sunday morning kickabout', venue:'Futsal Village', area:'Lalitpur', d:3, h:8, cost:120, total:10, joined:5, level:'Beginner', host:'Demo host' },
  { id:'g6', sport:'badminton', title:'Competitive singles ladder', venue:'Bhaktapur Sports Club', area:'Bhaktapur', d:4, h:6, cost:200, total:4, joined:1, level:'Advanced', host:'Demo host' },
  { id:'g7', sport:'tennis', title:'Hitting partner wanted', venue:'Venue TBC · Lazimpat', area:'Kathmandu', d:5, h:7, cost:400, total:2, joined:1, level:'Intermediate', host:'Demo host' },
  { id:'g8', sport:'futsal', title:'Office league warm-up', venue:'Khwopa Futsal and Training Center', area:'Bhaktapur', d:1, h:20, cost:130, total:10, joined:9, level:'Mixed', host:'Demo host' },
  { id:'g9', sport:'more', title:'Cricket nets session', venue:'Oasis Cricket Academy', area:'Kathmandu', d:6, h:15, cost:200, total:6, joined:2, level:'Mixed', host:'Demo host' }
];

/* Running clubs: directory examples. Tags are placeholders, not the clubs' official info. */
const CLUBS = [
  { id:'artha', n:'Artha', badge:'artha', col:'#F5E9A8', vibe:'Sunrise runs for people who like their coffee earned.', tags:{ level:'Beginner', dist:'5K', day:'Sat', time:'Morning', type:'Social' } },
  { id:'templ', n:'Temple Run', badge:'templ', col:'#E8E2FF', vibe:'Heritage routes, temple squares and a lot of stairs.', tags:{ level:'Intermediate', dist:'10K', day:'Sun', time:'Morning', type:'Social' } },
  { id:'good', n:'The Good Company', badge:'good', col:'#FFD7C8', vibe:'Come for the run, stay for the people. Walkers welcome.', tags:{ level:'Beginner', dist:'3–5K', day:'Wed', time:'Evening', type:'Social' } },
  { id:'astra', n:'Astra Fit Club', badge:'astra', col:'#C6FF45', vibe:'Intervals, tempo days and strength sessions with structure.', tags:{ level:'Intermediate', dist:'5–10K', day:'Tue', time:'Evening', type:'Training' } },
  { id:'peak', n:'Peak Runners Club', badge:'peak', col:'#C8E4FA', vibe:'Hill repeats, trail days and the long run up to the ridge.', tags:{ level:'Advanced', dist:'15K+', day:'Sat', time:'Morning', type:'Training' } }
];

/* Events: EXAMPLES ONLY. No confirmed dates, venues, fees or spots.
   when = an example slot (day + time), never a calendar date. fee/spots null = "To be announced". */
const EVENT_CATS = {
  run: { n:'Khelkud Run Club', short:'Run Club', tag:'Less sitting, more splitting (personal records)!', types:{ community:'Community Runs', fun:'Fun Runs', challenge:'Running Challenges', special:'Special Running Events' } },
  pickle: { n:'Khelkud Pickleball League', short:'Pickleball', tag:'Small court. Big competition.', types:{ meetup:'Beginner Meetups', doubles:'Friendly Doubles', mini:'Mini Tournaments', league:'Pickleball Leagues' } }
};
const EVENTS = [
  { id:'ev-sunday', cat:'run', type:'community', n:'Khelkud Sunday Run', sub:'5K Community Run', blurb:'A morning run, new faces and good company. No competition required!', where:'Kathmandu', route:'Route to be announced', dist:'5 KM', level:'All levels', when:{ day:'A Sunday', time:'6:30 am' }, fee:null, spots:null, art:{ k:'run', tone:'dawn', n:5 }, featured:true },
  { id:'ev-pbshow', cat:'pickle', type:'doubles', n:'Khelkud Pickleball', sub:'Doubles Showdown', blurb:'Grab a partner, bring your A-game and see who owns the court!', where:'Kathmandu', venue:'Venue to be announced', format:'Doubles', level:'All levels', when:{ day:'A Saturday', time:'4:00 pm' }, fee:null, spots:null, art:{ k:'pickle', tone:'lime' }, featured:true },
  { id:'ev-glow', cat:'run', type:'fun', n:'Neon Night Fun Run', sub:'3K Fun Run', blurb:'Glow sticks, loud music and a very relaxed pace. Walkers welcome.', where:'Lalitpur', route:'Route to be announced', dist:'3 KM', level:'Beginner', when:{ day:'A Friday', time:'7:00 pm' }, fee:null, spots:null, art:{ k:'run', tone:'night', n:4 } },
  { id:'ev-dink', cat:'pickle', type:'meetup', n:'First Dink', sub:'Beginner Meetup', blurb:'Never held a paddle? Perfect. Learn the rules in ten minutes, then play.', where:'Lalitpur', venue:'Venue to be announced', format:'Open play, rotating partners', level:'Beginner', when:{ day:'A Wednesday', time:'6:00 pm' }, fee:null, spots:null, art:{ k:'pickle', tone:'peach' } },
  { id:'ev-50k', cat:'run', type:'challenge', n:'The 50K Month', sub:'Running Challenge', blurb:'Fifty kilometres in a month, at your own pace, on your own routes. Log it, share it, finish it.', where:'Anywhere in the Valley', route:'Your own routes', dist:'50 KM in a month', level:'Intermediate', when:{ day:'Runs for one month', time:'Any time' }, fee:null, spots:null, art:{ k:'run', tone:'day', n:2 } },
  { id:'ev-kitchen', cat:'pickle', type:'mini', n:'Kitchen Clash', sub:'Mini Tournament', blurb:'Round robin in the afternoon, finals by sunset. Bragging rights included.', where:'Kathmandu', venue:'Venue to be announced', format:'Doubles · round robin then finals', level:'Intermediate', when:{ day:'A Saturday', time:'1:00 pm' }, fee:null, spots:null, art:{ k:'pickle', tone:'blue' } },
  { id:'ev-heritage', cat:'run', type:'special', n:'Heritage 10K', sub:'Special Running Event', blurb:'Old streets, early light and a proper finish line. Bring your best pace.', where:'Bhaktapur', route:'Route to be announced', dist:'10 KM', level:'Intermediate', when:{ day:'A Saturday', time:'6:00 am' }, fee:null, spots:null, art:{ k:'run', tone:'warm', n:6 } },
  { id:'ev-league', cat:'pickle', type:'league', n:'Khelkud Pickleball League', sub:'Season One', blurb:'Weekly doubles fixtures, a live table and a final night everyone talks about.', where:'Kathmandu Valley', venue:'Venues to be announced', format:'Weekly doubles fixtures', level:'All levels', when:{ day:'Weekly, evenings', time:'Times to be announced' }, fee:null, spots:null, art:{ k:'pickle', tone:'ink' } }
];
const EVENT = Object.fromEntries(EVENTS.map(e => [e.id, e]));
const HOME_EVENTS = ['ev-sunday', 'ev-pbshow', 'ev-glow'];

/* Membership: PROPOSED benefits, not confirmed. price null = "Coming soon". Edit here to configure. */
const MEMBERSHIP = [
  { k:'rookie', n:'Rookie', lvl:'Silver membership', no:'01', tag:'Start playing', pos:'The Starter', metal:'silver', price:null,
    d:'For people who want to get out there, explore sports and start playing more often.',
    perks:['Access to member-only offers', 'Special discounts on selected bookings', 'Access to community events', 'Member profile badge'] },
  { k:'allstar', n:'All-Star', lvl:'Gold membership', no:'02', tag:'Play more', pos:'The Regular', metal:'gold', price:null,
    d:'For regular players who want more opportunities to play and connect.',
    perks:['Everything in Rookie', 'Higher discounts on selected bookings', 'Early access to selected events', 'Exclusive member challenges', 'Priority access to selected activities'] },
  { k:'mvp', n:'MVP', lvl:'Platinum membership', no:'03', tag:'Own your game', pos:'The Champion', metal:'platinum', price:null,
    d:'For enthusiastic sports participants who want the full Khelkud experience.',
    perks:['Everything in All-Star', 'Best available member discounts', 'Priority booking opportunities', 'Exclusive tournaments and experiences', 'Special rewards and recognition'] }
];
/* Comparison rows: value per tier [rookie, allstar, mvp]; true = included, false = not, string = level */
const MEMBER_COMPARE = [
  ['Member-only offers', true, true, true],
  ['Discounts on selected bookings', 'Special', 'Higher', 'Best available'],
  ['Community events', true, true, true],
  ['Member profile badge', 'Silver', 'Gold', 'Platinum'],
  ['Early access to selected events', false, true, true],
  ['Exclusive member challenges', false, true, true],
  ['Priority access to selected activities', false, true, true],
  ['Priority booking opportunities', false, false, true],
  ['Exclusive tournaments and experiences', false, false, true],
  ['Special rewards and recognition', false, false, true]
];

const MARQUEE = [
  'Less scrolling. More scoring', 'No more "we should play sometime"', 'Your weekend called. It wants a rematch', 'Main character energy. Team player mentality',
  'Not every match needs a dating app. Some just need a court', 'Good games. Questionable skills. Great memories', 'Find your people. Then beat them at badminton'
];

const TIERS = [
  { k:'play', n:'Play', sub:'Easy on the wallet', items:['Single courts and neighbourhood grounds','Great for students and casual games','The basics done well'], ex:'Good for: a Tuesday kickabout with the hostel lot.' },
  { k:'plus', n:'Plus', sub:'For regulars', items:['Multi-court or multi-sport centres','Changing rooms, cafés, parking, coaching','Better surfaces and longer hours'], ex:'Good for: weekly games and club nights.' },
  { k:'elite', n:'Elite', sub:'The proper night out', items:['Premium clubs and members-style facilities','Pro-grade courts, lounges and coaching','Concierge-style booking'], ex:'Partner clubs onboarding. None listed yet.' }
];

/* Achievements: test(state) -> [current, goal] */
const ACH = [
  { k:'first', n:'First Booking', d:'Complete your first booking', ic:'1', t:s => [Math.min(1, s.bookings.filter(b => b.status === 'done').length), 1] },
  { k:'newsport', n:'Tried a New Sport', d:'Play two different sports', ic:'2', t:s => [Math.min(2, sportsTried(s).length), 2] },
  { k:'community', n:'Community Player', d:'Join an open game', ic:'♥', t:s => [Math.min(1, s.games.length + s.hosted.length), 1] },
  { k:'run', n:'Running Milestone', d:'Join a club and save a spot on a run', ic:'K', t:s => [Math.min(1, s.clubs.length) + Math.min(1, s.events.filter(id => EVENT[id]?.cat === 'run').length), 2] },
  { k:'explorer', n:'Sports Explorer', d:'Play three different sports', ic:'3', t:s => [Math.min(3, sportsTried(s).length), 3] },
  { k:'monthly', n:'Monthly Challenge', d:'Do 4 activities this month', ic:'M', t:s => [Math.min(4, activitiesThisMonth(s)), 4] },
  { k:'five', n:'Tried Five Sports', d:'Five sports in your passport', ic:'5', t:s => [Math.min(5, sportsTried(s).length), 5] },
  { k:'arcade', n:'Clubhouse Regular', d:'Score 5+ in Free throw or a 10 rally', ic:'★', t:s => [(s.scores.hoops >= 5 || s.scores.tennis >= 10) ? 1 : 0, 1] }
];
function sportsTried(s) {
  const set = new Set();
  s.bookings.filter(b => b.status === 'done').forEach(b => set.add(b.sport));
  s.games.forEach(id => { const g = allGames().find(x => x.id === id); if (g) set.add(g.sport); });
  s.hosted.forEach(g => set.add(g.sport));
  if (s.clubs.length || s.events.some(id => EVENT[id]?.cat === 'run')) set.add('running');
  return [...set];
}
function activitiesThisMonth(s) {
  const m = new Date().getMonth();
  return [...s.bookings, ...s.log].filter(x => new Date(x.at).getMonth() === m).length;
}

const QUIZ = [
  { q:'How do you like to play?', o:[['With a big crew', { futsal:2, basketball:1 }], ['Just one or two friends', { badminton:2, tennis:2, pickleball:1 }], ['Solo, at my own pace', { running:2, swimming:2 }], ['Whoever turns up', { pickleball:2, futsal:1, running:1 }]] },
  { q:'When are you free?', o:[['Before work, sunrise', { running:2, swimming:1, badminton:1 }], ['Evenings after class', { futsal:2, badminton:1, basketball:1 }], ['Weekends only', { tennis:1, pickleball:2, running:1 }], ['It changes every week', { pickleball:1, futsal:1, badminton:1 }]] },
  { q:'Budget per session?', o:[['Free if possible', { running:3, basketball:1 }], ['Up to Rs. 200', { futsal:2, badminton:2 }], ['Rs. 200–500', { pickleball:2, swimming:1, tennis:1 }], ['Happy to splurge', { tennis:2, swimming:2 }]] },
  { q:'Pick a vibe', o:[['Competitive. Keep score.', { futsal:1, basketball:2, badminton:1 }], ['Social. Snacks after.', { pickleball:2, running:1 }], ['Fitness first', { running:2, swimming:2 }], ['Learn something new', { pickleball:1, tennis:2, swimming:1 }]] }
];

/* Social channels. Handles are not confirmed yet: set url when each page is live. */
const SOCIALS = [
  { k:'instagram', n:'Instagram', what:'Photos and reels', url:null },
  { k:'tiktok', n:'TikTok', what:'Short clips', url:null },
  { k:'facebook', n:'Facebook', what:'Community updates', url:null },
  { k:'youtube', n:'YouTube', what:'Highlights', url:null },
  { k:'strava', n:'Strava', what:'Run Club', url:null }
];
