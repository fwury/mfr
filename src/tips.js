// Loading screen tips: what they say, which one comes next, and the card that shows them. Facts and trivia, approved one by one by the user (January 2027).
//   const tips = createTips(); const card = tipCard(el, tips); card.start({ level }); card.avoid(sit); card.rest(); card.stop();
// src: a number is a page of the SJA First Aid Reference Guide, 'scope' is docs/scope.md, anything else is the page the trivia was looked up on. about: the lessons it touches, so it stays away while such a call is loading.
import { TOPICS } from './lessons/topics.js';
import { kindsOf } from './caselog.js';

const T = (id, text, src, about = '', at = 'both') => ({ id, text, src: [src].flat(), about: about.split(' ').filter(Boolean), at });
/** id: its number on the list the user reviewed. It never changes, and a number that was struck off is never used again. */
export const TIPS = [
  // Strange but true history
  T(1, 'In the 1780s, London kept rescue kits along the Thames for drowning victims. They included bellows, for blowing tobacco smoke up the patient’s backside.', 'https://en.wikipedia.org/wiki/Tobacco_smoke_enema', 'drowning'),
  T(2, 'The first Band-Aids came as one long roll. You cut off your own piece with scissors.', 'https://www.jnj.com/our-heritage/18-facts-about-the-history-of-band-aid-brand-adhesive-bandages', 'minor'),
  T(3, 'Band-Aids were invented in 1920 by a cotton buyer whose wife kept cutting herself in the kitchen.', 'https://lemelson.mit.edu/resources/earle-dickson', 'minor'),
  T(4, 'The SAM splint was inspired by a foil gum wrapper, shaped around a surgeon’s finger.', 'https://www.ems1.com/ems-products/medical-equipment/articles/companys-creative-solutions-hold-it-together-iCFnPvZBb0lJxy0k/', 'arm leg'),
  T(5, 'The first stethoscope, in 1816, was a rolled-up sheet of paper.', 'https://www.pbs.org/newshour/health/a-curious-inspiration-for-the-first-stethoscope'),
  T(6, 'Barbers used to pull teeth, set bones and drain blood. The red and white pole is a leftover from that job.', 'https://www.history.com/articles/why-are-barber-poles-red-white-and-blue'),
  T(7, 'One early portable defibrillator, from 1965, weighed about 70 kg and ran off car batteries.', 'https://spectrum.ieee.org/idiotproofing-the-defibrillator', 'arrest'),
  T(8, 'The first person saved by a defibrillator was 14, in 1947. The first shock failed. The second worked.', 'https://uhhospitals.org/for-clinicians/articles-and-news/articles/2018/01/uh-celebrates-70th-anniversary-of-worlds-first-successful-cardiac-defibrillation', 'arrest'),
  T(9, 'In the First World War, people held “moss drives”. Dried bog moss soaks up twice as much as cotton, so it went into bandages.', 'https://theconversation.com/war-and-peat-how-bog-moss-helped-save-thousands-of-lives-in-world-war-i-106630', 'bleed'),
  T(10, 'Ancient Egyptian wound care: honey, grease and raw meat. Please use the gauze.', 'https://en.wikipedia.org/wiki/History_of_wound_care', 'minor bleed'),
  T(11, 'Triangular bandages once came with the instructions printed right on the cloth.', 'https://collection.sciencemuseumgroup.org.uk/objects/co137163/esmarch-type-printed-bandage-united-kingdom-1890-1910', 'arm leg'),
  T(12, 'The safety pin’s inventor sold the rights for about $400. The story goes that he owed someone $15.', 'https://www.history.com/this-day-in-history/april-10/safety-pin-patented-walter-hunt'),
  T(13, 'Alfred Nobel made his fortune from nitroglycerin in dynamite. Then his doctors prescribed it for his heart.', 'https://www.nobelprize.org/alfred-nobel/alfred-nobels-health-and-his-interest-in-medicine/', 'mi'),
  T(14, 'Nitroglycerin for the heart was once called “Trinitrin”, so as not to scare the public.', 'https://www.nobelprize.org/alfred-nobel/alfred-nobels-health-and-his-interest-in-medicine/', 'mi'),
  T(15, 'The EpiPen grew out of an army injector made for nerve gas antidote.', 'https://sciencehistory.org/stories/magazine/a-mighty-pen/', 'allergy stings'),
  T(16, 'Medical ID bracelets began with a teenager’s severe allergic reaction in 1953. Her original is now in the Smithsonian.', 'https://www.medicalert.org/about/our-story', 'allergy'),
  T(17, 'At 96, Dr. Heimlich used his own manoeuvre on a woman choking on a hamburger at his retirement home. It worked.', 'https://www.aljazeera.com/amp/news/2016/5/28/dr-heimlich-does-the-heimlich-after-hamburger-choking', 'choking'),
  T(18, 'Naloxone was patented in 1961. One of its inventors was working a second job at the time.', 'https://en.wikipedia.org/wiki/Jack_Fishman', 'opioid'),
  T(19, 'Rubber gloves reached one famous operating room in about 1889, because a nurse’s hands reacted to the disinfectant. She married the surgeon who ordered them.', 'https://www.sciencehistory.org/stories/magazine/caroline-hampton-the-nurse-who-brought-gloves-into-the-operating-room'),
  T(20, 'The first public first aid class was held in 1878, in a school hall in Woolwich, England.', 'https://en.wikipedia.org/wiki/Peter_Shepherd_(British_Army_officer)'),
  // Words with a past
  T(21, '“Muscle” comes from the Latin for “little mouse”. Flex your arm and you’ll see why.', 'https://www.saturdayeveningpost.com/2024/07/in-a-word-of-mice-and-muscle/'),
  T(22, '“Ambulance” comes from the French for “walking hospital”.', 'https://www.saturdayeveningpost.com/2022/01/in-a-word-chasing-ambulances/'),
  T(23, '“Triage” once meant sorting wool and coffee beans.', 'https://wordorigins.org/big-list-entries/triage'),
  T(24, 'The ancient Greeks thought arteries carried air. Anyone who has held pressure on one knows better.', 'https://web.stanford.edu/class/history13/earlysciencelab/body/veinspages/veins.html', 'bleed'),
  T(25, 'Aspirin is named partly after a flower: meadowsweet, or <i>Spiraea</i>.', 'https://www.etymonline.com/index.php?term=aspirin', 'mi'),
  T(26, '“Tourniquet” comes from the French for “to turn”. The instructions are in the name.', 'https://www.merriam-webster.com/medical/tourniquets', 'bleed amputation', 'mfr'),
  // Made in Canada
  T(27, 'Winnipeg had North America’s first emergency number, in 1959. It was 999.', 'https://legacy.winnipeg.ca/clerks/archives/pathways/StaffFavouritesPart6.stm'),
  T(28, 'Insulin was discovered in Toronto. The patent was sold to the university for $1.', 'https://fisherdigitus.library.utoronto.ca/document/7143', 'sugar'),
  T(29, 'The first electronic pacemaker was developed in Toronto in 1950, with an engineer’s help.', 'https://www.thecanadianencyclopedia.ca/en/article/cardiac-pacemaker', 'mi arrest'),
  T(30, 'Can’t open the pill bottle? Blame Windsor, Ontario, where a doctor pushed for child-resistant caps.', 'https://thecanadianencyclopedia.ca/en/article/canadian-medical-discoveries-and-innovations', 'swallowed'),
  T(31, 'Canadian doctor Norman Bethune took blood transfusions to the front line, by truck, in 1936.', 'https://thecanadianencyclopedia.ca/en/article/innovations-in-battlefield-transfusions', 'bleed'),
  T(32, 'Inuit snow goggles go back centuries: a strip of ivory, bone or wood with thin slits. They prevent sunburned eyes.', 'https://parks.canada.ca/culture/cseh-twih/202424', 'eyes'),
  T(33, 'St. John Ambulance has taught first aid in Canada since 1883, starting in Quebec City.', 'https://en.wikipedia.org/wiki/St._John_Ambulance_Canada'),
  T(34, 'Toronto’s first full-time ambulance service began in 1888. It was run by the police, with horses.', 'https://en.wikipedia.org/wiki/Toronto_Paramedic_Services'),
  T(35, 'An early motor ambulance in Canada, in 1911, belonged to a funeral home. Talk about covering both outcomes.', 'https://digitalarchive.tpl.ca/objects/376906/first-motor-ambulance-in-canada'),
  T(36, 'A bar in Dawson City, Yukon, serves a drink with a real mummified human toe in it. Look after your frostbite.', 'https://www.cbc.ca/shortdocs/features/the-story-of-the-sourtoe-cocktail-a-shot-of-whiskey-garnished-with-a-human', 'frost'),
  T(37, 'Lightning hits the CN Tower about 75 times a year.', 'https://www.eurekalert.org/pub_releases/2004-03/uot-rp031604.php', 'chemBurn arrest'),
  T(38, 'Ontario’s only venomous snake is shy. Nobody here has died from its bite in more than 50 years.', 'https://www.ontario.ca/page/massasauga-rattlesnake', 'snake'),
  // The body
  T(39, 'Your heart beats about 100,000 times a day. It has never once asked for a break.', 'https://health.clevelandclinic.org/facts-about-the-heart', 'mi arrest'),
  T(40, 'Babies are born with around 270 to 300 bones. Adults have 206. They fuse; nobody loses any.', 'https://www.ucdavis.edu/research/labs-to-lives/blog/childrens-community-health/bone-basics', 'arm leg'),
  T(41, 'Your femur can hold up to 30 times your body weight. Breaking one takes serious force.', ['https://www.healthline.com/health/fun-facts-about-the-skeletal-system', 210], 'leg'),
  T(42, 'The smallest bone in your body is the stapes, in the middle ear. It’s about 3 mm long.', 'https://www.mentalfloss.com/science/body/smallest-bone-human-body'),
  T(43, 'One bone touches no other bone: the hyoid, in your throat.', 'https://www.healthline.com/health/fun-facts-about-the-skeletal-system'),
  T(44, 'Tooth enamel is the hardest substance in the human body. It still loses to a hockey puck.', 'https://www.healthline.com/health/hardest-substance-in-the-human-body', 'nose face'),
  T(45, 'Your own palm is about 1% of your skin. Handy for sizing up a burn.', 188, 'burns chemBurn'),
  T(46, 'Fingernails grow about 3.5 mm a month. So that bruised nail will be with you for a while.', 'https://www.mentalfloss.com/science/body/facts-about-the-human-body', 'minor'),
  T(47, 'Did reading the word “yawn” make you yawn? Scientists still can’t fully agree on why it spreads.', 'https://www.livescience.com/32512-why-is-yawning-contagious.html'),
  T(48, 'An Iowa farmer hiccuped for 68 years. It started while he was weighing a hog.', 'https://guinnessworldrecords.com/world-records/67619-longest-attack-of-hiccups'),
  T(49, 'Scalp wounds bleed hard, even small ones. Check for a skull fracture underneath before you press.', [174, 222], 'minor head bleed'),
  T(50, 'Arteries spurt, veins flow. Bright red or dark red is a clue too.', 145, 'bleed amputation stab'),
  T(51, 'Lips, nail beds and earlobes show a change in colour on any skin tone.', 41, 'shock'),
  T(52, 'The lowest score on the Glasgow Coma Scale is 3. You get three points just for turning up.', 'https://www.merckmanuals.com/en-ca/professional/multimedia/table/glasgow-coma-scale', 'head', 'mfr'),
  // CPR
  T(53, '“Stayin’ Alive” runs at 103 beats a minute. That’s a CPR beat.', ['https://health.clevelandclinic.org/life-saving-beats-how-cpr-songs-make-a-difference', 110], 'arrest'),
  T(54, '“Baby Shark” runs at 115 beats a minute, right in the range for CPR compressions. You’re welcome, and sorry.', ['https://health.clevelandclinic.org/life-saving-beats-how-cpr-songs-make-a-difference', 110], 'arrest'),
  T(55, '“Another One Bites the Dust” has the right beat for CPR. Maybe don’t sing it out loud.', 'https://www.nbcnews.com/health/health-news/keeping-beat-cpr-hum-stayin-alive-flna1C9457925', 'arrest'),
  T(56, '“Dancing Queen” and “I Will Survive” both made a New York hospital’s CPR playlist.', ['https://qz.com/936920/new-york-presbyterian-hospital-released-a-playlist-of-all-the-songs-to-which-you-can-do-cpr', 'https://ultimateclassicrock.com/cpr-playlist/'], 'arrest'),
  T(57, 'In one study, “Achy Breaky Heart” kept people on the CPR beat no better than silence.', 'https://www.npr.org/sections/health-shots/2011/11/02/141951339/a-disco-beat-isnt-enough-for-cpr-stardom', 'arrest'),
  T(58, 'The CPR doll has been called the most kissed face in the world.', 'https://www.discovermagazine.com/how-a-parisian-death-mask-became-the-face-of-cpr-dolls-everywhere-45120', 'arrest'),
  T(59, 'The face of the CPR doll comes from the death mask of an unknown woman in 1880s Paris.', 'https://laerdal.com/docid/1117082/The-Girl-from-the-River-Seine', 'arrest'),
  T(60, 'The company that made the first CPR doll used to make toys.', 'https://history.howstuffworks.com/european-history/cpr-doll-history.htm', 'arrest'),
  T(61, 'In films, a shock restarts a flat line. In real life, the AED won’t even try. CPR is what’s needed.', [119, 120], 'arrest'),
  T(63, 'A woman in Norway was brought back after her body cooled to 13.7°C. Her doctor’s rule: nobody’s dead until they’re warm and dead.', 'https://en.wikipedia.org/wiki/Anna_B%C3%A5genholm', 'cold arrest drowning'),
  T(71, 'A dog in Oregon survived 17 minutes of CPR. Her name was Nelly. Good girl.', 'https://www.dvm360.com/view/a-dog-survives-17-minutes-of-cpr-after-taking-lethal-doses-of-human-medications', 'arrest'),
  // Myths
  T(76, 'Butter goes on toast. Burns get cool water.', 189, 'burns'),
  T(77, 'Butter on burns has a real history: a famous German surgeon recommended it in the 1800s. Even experts have bad days.', 'https://blog.cheapism.com/dangerous-first-aid-myths-17146', 'burns'),
  T(78, 'Head back for a nosebleed? That only sends the blood to your stomach, and it comes back up. Lean forward.', 173, 'nose face'),
  T(79, 'Nobody swallows their tongue in a seizure. Keep spoons, wallets and fingers out of their mouth.', 252, 'seizure fever'),
  T(80, 'Breathing into a paper bag belongs in old movies. It can make things worse.', 245, 'panic'),
  T(81, 'You can’t suck out snake venom. Put the cowboy hat down.', 275, 'snake'),
  T(82, 'Peeing on a jellyfish sting doesn’t help. It was never going to be your best moment anyway.', 'https://www.webmd.com/a-to-z-guides/features/first-aid-myths-ignore-summer-cures', 'stings'),
  T(83, 'Rubbing frostbite with snow is like sanding it with ice. Use a warm armpit.', 268, 'frost'),
  T(84, 'Alcohol doesn’t warm you up. It helps you lose heat faster.', 265, 'cold frost drugs'),
  T(85, 'Lightning does strike twice. One park ranger was hit seven times.', ['https://www.guinnessworldrecords.com/world-records/most-lightning-strikes-survived', 260], 'chemBurn arrest'),
  T(86, 'Someone hit by lightning isn’t electric. You can touch them straight away.', 260, 'chemBurn arrest'),
  T(87, 'Drowning is often silent. It rarely looks like the movies.', 271, 'drowning'),
  T(88, 'Pulling the knife out looks heroic on TV. In real life, it stays in.', 171, 'objects stab'),
  // Oddly useful
  T(89, 'A bank card is good for two things: paying, and scraping out a bee stinger.', 277, 'stings allergy'),
  T(90, 'Knocked-out tooth? Hold it by the crown and keep it in whole milk, not tap water.', [175, 176, 177], 'nose face'),
  T(91, 'Egg white and coconut milk can both keep a knocked-out tooth alive. Coconut water can’t.', 176, 'nose face', 'mfr'),
  T(93, 'Your armpit is a perfectly good finger warmer.', 268, 'frost cold'),
  T(94, 'Cold water takes your heat 25 to 30 times faster than cold air.', 262, 'cold drowning'),
  T(96, 'Trench foot isn’t only for trenches. Muddy music festivals count too.', 270, 'frost'),
];

/** The lessons a call touches, every casualty and every injury counted. */
export function topicsOf(sit) {
  const kinds = new Set((sit?.casualties ?? (sit ? [sit] : [])).flatMap((s) => [s.condition, ...kindsOf(s, (s.also ?? []).map((x) => ({ site: (x.wound ?? x.injury).region, state: 'done' }))), ...(s.block ? ['choking'] : []), ...(s.arrest ? ['arrest'] : [])]));
  return new Set(TOPICS.filter((t) => t.calls.some((c) => kinds.has(c))).map((t) => t.id));
}

const KEY = 'onscene.tips', APART = 50; // at least this many others before one comes back, even on another day
/** Some browsers block storage, and then even asking for it fails. */
const box = () => { try { return globalThis.localStorage; } catch { return null; } };
/** Picks the tips. store: where to remember what was shown. */
export function createTips({ random = Math.random, store = box() } = {}) {
  let seen = []; try { const l = JSON.parse(store.getItem(KEY)); if (Array.isArray(l)) seen = l.filter((x) => TIPS.some((t) => t.id === x)).slice(-APART); } catch {}
  return {
    /** The next one. avoid: topics to stay away from. */
    next({ level = 'sfa', avoid = new Set() } = {}) {
      const ok = TIPS.filter((t) => (t.at === 'both' || t.at === level) && !t.about.some((a) => avoid.has(a))), fresh = ok.filter((t) => !seen.includes(t.id));
      const t = fresh.length ? fresh[Math.floor(random() * fresh.length)] : ok.reduce((a, b) => (seen.indexOf(a.id) <= seen.indexOf(b.id) ? a : b)); // all seen lately: the one from longest ago
      seen = [...seen.filter((x) => x !== t.id), t.id].slice(-APART); try { store.setItem(KEY, JSON.stringify(seen)); } catch {}
      return t;
    },
  };
}
/** Time enough to read one, in milliseconds. */
export const stay = (t) => 5000 + t.text.length * 45;

/** Puts one tip at a time into el, with a button (and N) for the next. kbd: false on a touch screen. */
export function tipCard(el, tips, { kbd = () => true } = {}) {
  let o = {}, now = null, timer = 0, on = false, going = false;
  const say = el.querySelector('p'), btn = el.querySelector('button'), later = () => { clearTimeout(timer); if (on && going) timer = setTimeout(() => (document.hidden || el.matches(':hover') ? later() : draw()), stay(now)); };
  const draw = (asked) => { now = tips.next(o); el.setAttribute('aria-live', asked ? 'polite' : 'off'); say.innerHTML = now.text; say.classList.remove('in'); void say.offsetWidth; say.classList.add('in'); later(); };
  btn.onclick = (e) => { e.stopPropagation(); if (on) draw(true); };
  return {
    get on() { return on; }, next: () => on && draw(true),
    start({ level, avoid = new Set() } = {}) { o = { level, avoid }; on = going = true; el.hidden = false; btn.querySelector('kbd').hidden = !kbd(); draw(); },
    /** The call is known: nothing about it from here on. */
    avoid(sit) { if (!on) return; o.avoid = topicsOf(sit); if (now.about.some((a) => o.avoid.has(a))) draw(); },
    /** Loaded. What's there stays, so it can be read to the end. */
    rest() { going = false; clearTimeout(timer); },
    stop() { on = going = false; clearTimeout(timer); el.hidden = true; },
  };
}
