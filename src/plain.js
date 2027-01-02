// Conversation without Claude: works out what was said from plain words, so that speaking and typing work on any page. No browser code here.
// Everything returns the same shape as parse() in talk.js, so the rest of the game can't tell the difference.
import { heardOrders, missing, wrapUp } from './talk.js';

export const tidy = (t) => `${t}`.toLowerCase().replace(/[’‘]/g, "'").replace(/[“”"]/g, '').replace(/\b9[- .]?1[- .]?1\b|\bnine one one\b/g, '911').replace(/\b9[- .]?8[- .]?8\b|\bnine eight eight\b/g, '988').replace(/\s+/g, ' ').trim();

/* What the patient, or a child's parent, can be asked or told. [id in TALK, words that mean it, which of that id's lines, words that mean something else] */
const SAID = [
  ['langQ', /\b(speak|understand|know) (any |some |a little )?english\b/], ['wayYesNo', /\b(nod|blink|squeeze)\b.*\b(yes|no)\b|\bthumbs? (up|down) (for|if)\b/], ['normalQ', /\b(is|was) (this|that|it|he|she) (normal|usual|new|normally|usually|always)\b|normal for (you|him|her|them)|what('s| is) (normal|usual)|(usually|normally|always) (like this|confused|talk|speak|this way)|how (are|is|do|does) (you|he|she|they) (usually|normally)/],
  ['safeQ', /safe at home|(afraid|scared) of (some|any)(one|body)|does any(one|body) (hurt|scare|hit)/], ['hurtQ', /\b(did|has|is|was) (some|any)(one|body)\b.*\b(hurt|hit|do|done|grab|push)\w* (this to )?you\b|\bwho (did this|hurt you|hit you)|did (he|she|they) (do this to you|hurt you|hit you|push you)/],
  ['edQ', /erectile|viagra|cialis|sildenafil|tadalafil|pulmonary hypertension/],
  ['asaQ', /allerg\w*.*(aspirin|\basa\b|ibuprofen|advil|pain ?(relie|kill))|(aspirin|\basa\b|ibuprofen|advil).*allerg/],
  ['sampleA', /allerg/, null, /aspirin|\basa\b|ibuprofen|advil|pain ?(relie|kill)/],
  ['bleedQ', /bleeding (problem|disorder|condition|issue)|black stool|vomit\w* (any )?blood|blood thinner|ulcer|bleed easily/],
  ['injuryQ', /(recent|last few|lately|past few).*(injur|surger|operation)|(injur\w*|surger\w*|operations?)\b.*(recent|last|lately|past)|had (any |a )?(surger|operation)/],
  ['doseQ', /\b(already|have you|did you) (taken?|had|used?) (any|some|your|it|the|this|one|more|an?)\b.*(today|medic|puff|dose|spray|pill|tablet|nitro|aspirin|inhaler|already|epi)|\b(how much|how many)\b.*(take|taken|had|use)|taken? (any|it|some) (today|already)|last dose/, null, /erectile|viagra|eaten|\beat\b|drink/],
  ['sampleM', /\b(medications?|medicines?|meds|prescriptions?|pills)\b|\b(take|taking|on) (anything|any drugs)\b/, null, /erectile|viagra|taken? any of|already (taken|had)|today|allerg/],
  ['sampleP', /(medical|health) (conditions?|history|problems?|issues?)|any conditions|history of|\b(do|are) you (have |a )?(diabet|asthma|epilep)|heart (condition|problems?|disease|trouble)|(had|happened) (this )?before\b(?! this)/],
  ['sampleL', /\b(last|when|what|have you|did you)\b.*\b(eat|ate|eaten|drink|drank|drunk|meal|food)\b/],
  ['sampleE', /what were you doing|doing (right |just )?(before|when|at the time)|(before|leading up to) (this|it|that)( happened)?\b|what led (up )?to/],
  ['sampleS', /(what|how) (are|do) you (feel|feeling)|symptoms?|feel(ing)? (sick|dizzy|nause\w*|light|unwell|weak|any)|anything else (wrong|bothering)|what's bothering/],
  ['orient', /what('s| is| was) your (full |first |last )?name|tell me your (full |first )?name|who are you|what do (i|we) call you|your name again/, /name/],
  ['orient', /where (are we|we are|you are|are you)|what place (is this|are we)|what city/, /where/],
  ['orient', /what day|(what|know)('s| is)? (the date|today|month|year)|day (of the week|it is|is it)|what (month|year)|what time is it|today's date/, /day/],
  ['orient', /remember/, /remember/],
  ['moi', /what('s|s| has)? ?(happened|going on|wrong|the matter|the problem)|how did (this|it|that) happen|tell me what|what seems to be|what brings/, /^what hap/i, /remember|been going on/],
  ['moi', /did you (fall|hit|trip|land|slip|get hit|bang|bump)|(hit|bang|bump)(ed)? your head|have you fallen/, /fall/],
  ['lossC', /black(ed)? out|pass(ed)? out|(lose|lost|losing) consciousness|faint|knocked out/],
  ['when', /when did (this|it|that|you|the|your)\b.*(start|begin|happen|come on|notice)|how long ago|since when|when (it|this) (start|happen)|how long (have you|has this|has it been|did)/, null, /hurt|pain/],
  ['risks', /(if you|without)\b.*(refus|don't (want|let|go|get)|no (treatment|help|care)|treatment|not treated).*(could|might|may|can|will)|(could|might|may|can) (happen|get worse|die).*(if|without)|risks?\b.*(refus|not|without)/],
  ['repeatBack', /repeat (that|it|this|what i)\b.*(back|said|told)|(say|tell) (that|it|me) back|in your own words|what i just (said|told)/],
  ['sign', /\bsign (here|this|the|a|that|my|for)\b|your signature/, null, /witness/],
  ['consent', /\b(can|may|could) (i|we|me)\b.*\b(help|look|check|examine|treat|assist|see)\b|(okay|ok|all right|alright|fine) (if|for me|with you)|let me help|want (my |some |any )?help|do i have (your )?(permission|consent)|mind if i/, null, /can i help you find/],
  ['explain', /\bi('m| am) (just )?(going to|gonna)\b|\bi'll (just )?(check|examine|take|put|feel|press|look|have|hold|be)|\bi (need|want) to (check|examine|take|put|feel|press|look|hold|listen|cut)|(tell|let) me (know )?if (it|anything|this|that) hurts/, null, /stay(ing)? with|going to (push|leave)/],
  ['dontmove', /\b(don't|do not|try not to) (you )?move\b|\b(stay|hold|keep|lie|remain) (very |perfectly |nice and |your head |completely )?still\b|\bdon't try to (get up|move|sit)/],
  ['identify', /first[- ]?aid|first responder|medical responder|\bst\.? ?john|saint john|\bi('m| am) trained|\bmy name('s| is)/],
  ['voice', /can you hear me|open your eyes|^(hello|hey|hi)( there)?\W*$|\b(hello|hey)\?|are you (okay|ok|all right|alright|awake)\b|wake up|can you (talk|speak|respond)/],
  ['painS', /(scale|out of|zero to|one to|0 to|1 to|from).*\b(10|ten)\b|how (bad|severe|painful)|how much does (it|that|this) hurt|rate (the|your)/],
  ['painP', /\b(anything|what|does|is)\b.*\b(better|worse)\b/, null, /get(s|ting)? (any )?worse|see a doctor/],
  ['painQ', /(what|how) does (it|the pain|that|your \w+) feel|describe (the|your|it|that)|(kind|type|sort) of pain|(sharp|dull|crushing|burning|stabbing|throbbing)\b.*\b(or|pain)/],
  ['painR', /spread|radiat|(mov|go|travel)\w* (anywhere|to (your|another)|down|up)|hurt anywhere else|pain anywhere else/, null, /\bnot (going|moving)\b/],
  ['painO', /(come|came|start\w*|begin|began) (on )?(suddenly|gradually|slowly|all at once|out of)|\bsudden/],
  ['painT', /how long (has|have|did|does)\b.*(hurt|pain|last|sore)|pain.*(changed|constant|come and go|all the time)|is it (constant|getting (any )?(worse|better))/],
  ['breathQ', /chest.*(hurt|pain|tight|pressure)|(hurt|pain|tight\w*|pressure).*chest/, /chest/],
  ['breathQ', /(hard|trouble|difficult\w*|problems?|short|pain\w*|hurt).{0,16}breath|breathing (okay|ok|all right|alright|hard|fine)|how('s| is) your breathing|catch your breath|can you breathe/, /breathe/],
  ['pain', /where\b.*(hurt|pain|sore)|what hurts|does (it|this|that|anything|your \w+|anywhere) hurt|\b(have|in|having|feel\w*|got|any) (any )?pain\b|hurts? (when|here|there|anywhere)|is (this|that|it) (sore|tender|painful)|show me where|point to/, null, /chest|how long|kind|type|out of|scale|spread|breath/],
  ['pregWeeks', /pregnan|how (many weeks|far along)/, null, /problem|complication|first/], ['pregFirst', /first (baby|child|pregnancy)/], ['pregProb', /(problems?|complications?)\b.*(pregnan|baby)|(pregnan\w*|baby).*(problem|complication)/], ['pregApart', /contraction/], ['pregPush', /(feel|need|urge|want|have)\b.*\bpush/], ['privacy', /keep you covered|privacy|cover you up|keep this private/],
  ['mindBad', /cheer up|snap out|(have|has|got) it (much )?worse|get over it|(isn't|is not|not|none of that is) real\b|(won't|will not|promise not to) tell|(keep|our) (it |this )?(a )?secret|it's all in your head|just relax/],
  ['mindAsk', /suicid|kill(ing)? yourself|end(ing)? (your life|it all)|hurt(ing)? yourself|harm(ing)? yourself|want(ing)? to die/], ['mindSafe', /feel safe|are you safe/, null, /at home/], ['mindHelp', /\b988\b|crisis (line|worker|centre)|help ?line|counsell?or|therapist/],
  ['mindWho', /someone (you trust|we |i )|(friend|family|anyone|somebody|someone)\b.*\b(call|contact|phone|trust)/], ['mindQuiet', /quieter|somewhere quiet|quiet (place|spot)/], ['mindReal', /(don't|can't|do not) (see|hear) (it|that|them|what|any)/], ['mindStay', /(not going anywhere|stay(ing)? (right )?(here|with you)|won't leave|not leaving)/],
  ['mindListen', /take your time|i('m| am) (here to )?listen|i'm all ears|no rush/], ['mindValidate', /sounds? (like (it's|it is|that's) )?(really |very |so |pretty )?(hard|tough|difficult|awful|painful|scary|frightening)|makes? sense|understandable|that must/], ['mindOpen', /(want|like|need) to (talk|tell me)|what's been going on|talk (to me|about it|with me)/], ['mindNotice', /(worried|concerned) about you|(you|you're) (seem|look|sound)\w* (really |very |so |a bit |quite )?(upset|down|sad|scared|distressed|stressed|anxious|worried)|i('ve| have)? noticed/],
  ['cough', /\bcough/, null, /\b(do|did|have|been) you\b/], ['coach', /(slow|deep)\b.*\bbreath|breathe (with me|slow\w*|in|out|deep\w*|nice)|in through (your|the) nose/],
  ['fast', /\bsmile\b|show me your teeth/, /smile/i], ['fast', /(raise|lift|hold|put|keep) (up )?(both |your |out )*arms|arms (up|out)/, /arms/], ['fast', /repeat after me|repeat (this|the|a) (sentence|phrase)|say (this|the) (sentence|phrase)|sky is blue/, /repeat/i],
  ['csm', /(wiggle|move)\b.*\bfinger/, /finger/], ['csm', /(wiggle|move)\b.*\btoe/, /toes/], ['csm', /squeeze/, /squeeze/i], ['csm', /push\b.*\b(feet|foot|toes)|(feet|foot)\b.*\bpush|gas pedal/, /feet/],
  ['advise', /(see|call|visit) (a|your|the) (family )?doctor|(go|get) to (the |a )?(hospital|clinic|emergency|walk)|(gets?|feels?|getting) (any )?worse|(call|phone) (911|us) (back )?if|follow up with/],
  ['reassure', /help is (on|coming|almost)|(ambulance|paramedics?|they)('s|'re| is| are) (on|coming|almost)|stay(ing)? (right )?(here|with you)|you're (doing|safe|in good|okay|going to be)|it's (okay|ok|all right|going to be)|don't worry|i('m| am) (right )?here|i've got you|not going anywhere|take care of you|try to (stay|keep) calm|nice and calm/, null, /totally fine/],
];
const MOVE = { finger: 'wiggleFingers', toe: 'wiggleToes', squeeze: 'squeeze', feet: 'pushFeet' };
const small = new Set('the and for that this was were with from they them have has had her his she him you your are can will just what when does did into about please okay now'.split(' ')), words = (t) => [...new Set(tidy(t).replace(/[^a-z0-9' ]/g, ' ').split(' ').filter((w) => w.length > 2 && !small.has(w)).map((w) => w.replace(/(ing|ies|es|s|ed)$/, '')))];

/** Which lines of the Talk list these words amount to, in the order they were said. */
export function linesFor(said, lines) {
  const t = tidy(said), out = [];
  for (const [id, re, which, not] of SAID) { const at = t.search(re); if (at < 0 || not?.test(t)) continue; const l = lines.find((x) => x.id === id && (!which || which.test(tidy(x.t)))); if (l && !out.some((o) => o.l === l)) out.push({ l, at }); }
  if (out.some((o) => o.l.id === 'mindStay')) { const i = out.findIndex((o) => o.l.id === (/help is|ambulance|paramedic/.test(t) ? 'mindStay' : 'reassure')); if (i >= 0 && out.length > 1) out.splice(i, 1); }
  if (!out.length) { const w = words(t); if (w.length > 1) { let best = null, top = 0.6; for (const l of lines) { const x = words(l.t), n = x.filter((a) => w.includes(a)).length, k = n / Math.max(2, Math.min(x.length, w.length)); if (n > 1 && k >= top) { best = l; top = k + 0.001; } } if (best) out.push({ l: best, at: 0 }); } }
  return out.sort((a, b) => a.at - b.at).map((o) => o.l);
}
/** Labels for everything else a sentence covered, whoever it was for. */
export function covers(said) {
  const t = tidy(said), out = [], on = (k, re, not) => re.test(t) && !not?.test(t) && out.push(k);
  on('clear', /\b(stand|stay|everyone|everybody|all|i'm|we're|you're) clear\b|^clear\W*$|\bclear!|(nobody|no one|don't) touch (him|her|them|the patient)/, /clear (the )?(area|way|airway)/); on('walkers', /(if you can|(any|every)(one|body) who can|who can|who's able to|able to) (get up and )?walk/);
  on('pant', /(don't|do not|stop) push|\bpant\b/); on('push', /^(okay,? |now,? |and )?push( now| hard)?\W*$|\bpush now\b|(go ahead and|you can|give me a big|big) push/, /(don't|do not|stop) push|feet|foot/); on('accuse', /(did|has) (somebody|someone|anyone|he|she|they) (hurt|hit|do|done|shake|shaken)\b.*(this|them|him|her)/, /\b(to|hurt|hit|grab|push|shake|shaken) you\b/); on('accuse', /did you (hurt|hit|shake|do this to) (him|her|them|your)\b(?! (head|arm|leg|back|neck|chest|face|knee|hand|foot|elbow|hip|shoulder))/);
  on('csmFeel', /(which|what) (finger|toe)|(can|do|did) you feel (this|that|me|my|it)|feel (me|my)\b.*touch|am i touching/); for (const [k, v] of Object.entries(MOVE)) if (new RegExp(k === 'squeeze' ? 'squeeze' : k === 'feet' ? 'push\\b.*\\b(feet|foot)|(feet|foot)\\b.*push|gas pedal' : `(wiggle|move)\\b.*\\b${k}`).test(t)) out.push('csmMove', v);
  on('openMouth', /open (up )?(your )?mouth|(look|see) in(side)? your mouth/); return [...new Set(out)];
}
/** What a bystander is being asked to do. */
export function favour(said) {
  const t = tidy(said), q = /\b(did|has|have|is|was) (any|some|you|it|the)\w*\b.*\b(call(ed)?|phoned|coming)\b/.test(t), me = /\b(i|we)('m|'ll|'ve| am| will| have|'re| are)? (just )?(call|going to call|phon|going to get|get)/.test(t);
  if (q && /911|ambulance|help|paramedic/.test(t)) return 'called'; if (/(is there|where('s| is)|do you (have|know)|have you got|any)\b.*\b(aed|defib\w*)/.test(t) && !/\b(get|grab|bring|fetch|find)\b/.test(t)) return 'whereAED';
  if (!me && /\b(call|phone|dial|ring)\b.{0,14}\b(911|ambulance|paramedics?|ems|emergency|help)\b|get (an ambulance|paramedics)/.test(t)) return 'call911';
  if (!me && /\b(get|find|grab|bring|fetch|look for|need|go for|run for)\b.{0,26}\b(aed|a\.e\.d|defib\w*)/.test(t)) return 'getAED';
  if (/\b(hold|keep|stabili[sz]e|support)\b.{0,12}\b(head|neck)\b/.test(t) && !/^(i|i'm|i'll)\b/.test(t)) return 'holdHead'; if (/\bwitness\b/.test(t)) return 'witness';
  if (/\b(press|push|hold|keep|put) (firm\w* |hard |down |the |this |some |your )*(pressure|here|this|down|hand\w* here|gauze|dressing)\b|take over (the )?pressure|press (on|firmly|hard)/.test(t) && !/^(i|i'm|i'll)\b|head|back/.test(t)) return 'pressHere';
  if (/\b(stop|block|hold|direct|watch( for)?|keep)\b.{0,20}\b(traffic|cars?|vehicles?|sleds?|skaters?|bikes?|road|lane|hill)\b|stop (any|every)(one|body|thing)/.test(t)) return 'stopTraffic';
  return heardOrders(said).includes('stop') ? 'stop' : null;
}
/** Questions for someone who was there. */
export function askedOf(said) {
  const t = tidy(said); if (/normal for (him|her|them)|(usually|normally|always) (like this|confused|talk|speak|this way)|what('s| is) (normal|usual)|(is|was) (this|that|it|he|she) (normal|usual|normally|usually|new|always)\b/.test(t)) return 'normal'; if (/your name|who are you/.test(t)) return 'name'; if (/(do|did) you know (them|him|her|this|the)|(are|is) you (with|related|family|a friend|the|his|her|their|a)|are you (with|related|family|his|her|their|the)|who('s| is) (with|the parent)|your (child|kid|son|daughter|baby|friend)\?/.test(t) && !/help/.test(t)) return 'with';
  if (/what ('s|s|has)? ?(happened|going on)|what's (going on|wrong|happened)|(did|do) (you|anyone|anybody|somebody) (see|saw|know|hear|witness)|how did (it|this|they|he|she)|tell me what/.test(t)) return 'saw'; return null;
}

const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, twenty: 20 };
const ORDERS = [
  ['doSpO2', /oximeter|\bspo ?2\b|pulse ?ox|(oxygen|o2|o 2) (level|monitor|sat\w*)|\bsats?\b/], ['doPupils', /\bpupils?\b|penlight/], ['doRoll', /\blog ?-?roll|\broll (them|him|her|the patient)\b/], ['doOPA', /\bo\.?p\.?a\b|oral airway|oropharyn/], ['doNPA', /\bn\.?p\.?a\b|nasal airway|nasopharyn/],
  ['doSuction', /\bsuction/], ['doCollar', /\bcollar\b/], ['doBinder', /\bbinder\b/], ['doNaloxone', /naloxone|narcan/], ['doAspirin', /\baspirin\b|\basa\b/], ['fetchBoard', /\b(get|grab|fetch|bring|go for|need)\b.{0,20}\b(back|spine|spinal|long)? ?board\b/], ['fetchKED', /\bked\b|extrication (device|vest)/], ['fetchChair', /\b(stair|evacuation|evac) ?chair\b/],
  ['fetchOxygen', /\b(go back for|get|grab|fetch|bring)\b.{0,12}\boxygen (kit|bag|tank)\b/], ['fetchBag', /\b(go back for|get|grab|fetch|bring)\b.{0,12}\b(first aid|trauma|jump)? ?(kit|bag)\b/], ['fetchAED', /\b(go back for|go (and )?get|go grab|fetch|bring)\b.{0,12}\b(aed|defib\w*)\b/],
  ['doAED', /\b(put|get|attach|apply|use|hook|turn|set|start|stick)\b.{0,16}\b(aed|defib\w*|pads)\b|\b(aed|pads) on\b/], ['doRadio', /\bradio\b|\bcall (it in|911|(for )?(an ambulance|backup|paramedics|ems|als))\b|(request|get) (an ambulance|paramedics|ems|als)\b/], ['pressHere', /take over (the )?pressure|\b(hold|keep|put) (the |some |firm |direct )?pressure\b|press (here|on|down)/], ['stopTraffic', /\b(stop|block|watch|direct)\b.{0,16}\b(traffic|cars|road|sleds)\b/], ['witness', /\bwitness\b/],
  ['giveOxygen', /\b(oxygen|o2|cannula|nasal prongs|non-?\s?rebreather|nrb)\b/],
];
/** Everything a partner was told to do, including oxygen with its mask and flow. */
export function partnerOrders(said) {
  const t = tidy(said), out = heardOrders(said, { partner: true }), no = /\b(don't|do not|never|did you|have you|should (i|we)|are you|what'?s|what is|what was|i'll|i will|i'm|i am|let me)\b/.test(t); let order;
  if (!no) for (const [k, re] of ORDERS) if (re.test(t) && !out.includes(k)) { if (k === 'giveOxygen' && out.some((x) => /SpO2|fetchOxygen/.test(x))) continue; if (k === 'doAED' && out.includes('fetchAED')) continue; if (k === 'fetchBag' && out.some((x) => /^(doBVM|fetchOxygen)$/.test(x))) continue; out.push(k); }
  if (out.includes('giveOxygen')) { const n = t.match(/\b(\d+)\b/)?.[1] ?? NUM[(t.match(new RegExp(`\\b(${Object.keys(NUM).join('|')})\\b(?= ?(l\\b|lit|lpm))`)) ?? t.match(new RegExp(`\\b(?:at|to|on) (${Object.keys(NUM).join('|')})\\b`)))?.[1]]; order = [/non|nrb|rebreath/.test(t) ? 'non-rebreather' : /nasal|cannula|prong/.test(t) ? 'nasal cannula' : /simple/.test(t) ? 'simple' : /bvm|bag/.test(t) ? 'bvm' : '', `${n ?? ''}`]; }
  return { tags: out, order };
}

/* ---------- 911 ---------- */
const SIDE = /\b(left|right)\b/, PART = [[/head|skull|scalp|forehead/, 'head'], [/face|nose|jaw|eye|cheek|mouth/, 'face'], [/neck/, 'neck'], [/chest|ribs?\b/, 'chest'], [/abdomen|stomach|belly|tummy/, 'abdomen'], [/pelvis|hips?\b/, 'pelvis'], [/\bback\b|spine/, 'back'], [/arm|elbow|wrist|hand|finger|shoulder|collarbone/, 'arm'], [/leg|thigh|knee|shin|calf|ankle|foot|feet|toe|femur/, 'leg']];
const where = (c) => { const p = PART.find(([re]) => re.test(c))?.[1]; return p ? (/arm|leg/.test(p) && SIDE.test(c) ? `${c.match(SIDE)[1]} ${p}` : p) : null; };
const KINDS = [[/(heavy|severe|lots? of|spurting|badly|a lot|serious)\w*.*(bleed|blood)|bleeding (heavily|badly|a lot|severely|out)/, 'heavy bleeding'], [/bleed|\bblood\b(?! (pressure|sugar))|\bcut\b|lacerat|gash/, 'bleeding'], [/broken|fractur|deform|broke\b/, 'possible broken bone'], [/\bburn/, 'burn'], [/swollen|swelling|bruis/, 'swelling or bruising'], [/\bpain|hurts?\b|sore\b/, 'pain']];
const OTHER = [[/seiz|convuls/, 'seizure'], [/chok/, 'choking'], [/allergic reaction|anaphyla/, 'allergic reaction'], [/stroke|droop/, 'possible stroke'], [/heart attack/, 'possible heart attack'], [/overdos/, 'possible overdose'], [/cardiac arrest/, 'cardiac arrest'], [/vomit|throwing up/, 'vomiting'], [/(start|doing|did|giving|begun).*(cpr|compressions)|cpr (is )?in progress/, 'CPR started'], [/\b(aed|defib\w*)\b.*(on|attached|shock)|shock (was )?(given|delivered)/, 'AED in use'], [/drown/, 'pulled from the water'], [/diabet|low (blood )?sugar/, 'diabetic'], [/asthma/, 'asthma attack'], [/electrocut|electric shock/, 'electric shock'], [/frostbit|hypotherm/, 'cold injury'], [/heat ?stroke|overheat/, 'heat illness'], [/threat|violen|police|aggress|attacking|weapon|knife|gun\b/, 'someone here is threatening, police needed']];
/** What was just reported, one short finding at a time, worded the way the list words them. */
export function findings(said) {
  const out = [], put = (x) => out.includes(x) || out.push(x); let last = '';
  for (const c of tidy(said).split(/[.;!?,]+|\bbut\b|\band (?=(?:they|he|she|his|her|their|there|it|the|we|i|a|no|is|are|has|have|was|not|breathing|pulse|skin)\b)|(?<=\w) (?=(?:they|he|she|there)(?:'| (?:is|are|has|have|was)\b))/)) {
    const b = /breath|respiration/.test(c), p = /\bpulse|heart ?(rate|beat)/.test(c), q = last && !b && !p ? last : '', is = (re) => re.test(c), n = c.match(/\b(\d{1,3})\b/)?.[1];
    if (b && is(/\b(not|isn't|aren't|stopped|no longer|no|without)\b.*breath|no breath|breathing (has |had )?stopped/)) put('not breathing'); else if (b) { const k = [['fast', /fast|rapid|quick/], ['slow', /slow/], ['shallow', /shallow/], ['noisy', /nois|wheez|snor|gurgl/], ['hard', /hard|trouble|difficult|short|labou?red|struggl/], ['only gasping', /gasp|agonal/], ['normal', /normal|fine|okay|regular/]].filter((x) => is(x[1])).map((x) => x[0]); put(`breathing: ${k.join(' and ') || (n ? `${n} a minute` : 'yes')}`); }
    if (p && is(/\bno pulse|(can't|cannot|couldn't|don't) (find|feel|get).*pulse|without a pulse|pulseless/)) put('no pulse'); else if (p) { const k = [['fast', /fast|rapid|racing|quick/], ['slow', /slow/], ['weak', /weak|thready|faint/], ['irregular', /irregular|uneven/], ['normal', /normal|fine|strong|okay/]].filter((x) => is(x[1])).map((x) => x[0]); put(`pulse: ${k.join(' and ') || (n ? `${n} a minute` : 'yes')}`); }
    if (is(/unrespons|unconscious|(not|isn't|aren't) (responding|responsive|awake|waking|conscious|answering)|won't wake|knocked out|passed out/)) put('unresponsive'); else if (is(/respon\w+ (only )?to (my )?(voice|sound|shout)|to (my )?voice/)) put('responds to voice'); else if (is(/respon\w+ (only )?to (pain|pinch)|to pain\b/)) put('responds to pain'); else if (is(/confus|disorient|drows|not making sense/)) put('confused'); else if (is(/\balert\b/)) put('response: awake and alert'); else if (is(/\bawake\b|\bconscious\b|\bresponsive\b|\btalking\b/)) put('awake');
    if (!b && !p && is(/\bpale|\bgr[ae]y\b|\bblue\b|flushed|\bclammy|sweat|\bcool\b.*(skin|touch|damp)|\bskin\b|cyano/)) { const k = [['pale', /pale|gr[ae]y/], ['blue', /blue|cyano/], ['flushed', /flushed|\bred\b/], ['hot', /\bhot\b/], ['cool', /cool|cold|clammy/], ['damp', /damp|sweat|clammy|moist/], ['normal', /normal|fine/]].filter((x) => is(x[1])).map((x) => x[0]); if (k.length) put(`skin: ${k.join(', ')}`); }
    const o = OTHER.filter((x) => is(x[0])); for (const x of o) put(x[1]); const k = KINDS.find((x) => is(x[0])); if (k && !is(/\b(no|not|isn't|without|stopped)\b.{0,10}(bleed|pain|hurt|blood)/)) { const w = where(c); if (w || !o.length) put(w ? `${k[1]}, ${w}` : k[1]); }
    if (is(/\b(cord|placenta)\b|(arm|hand|foot|bottom|head)\b.*\b(com\w+|show\w*|out)\b.*|\bbaby\b.*(com\w+|born|out|deliver\w*|crying|breath)|(giving birth|in labou?r)/) && is(/baby|cord|birth|labou?r|first|showing/)) put(c.trim().slice(0, 80));
    if (is(/casualt|\b(red|yellow|green|black) (tag|and|,)|\d+ (red|yellow|green|black|people|patients|hurt|injured|immediate|delayed)|several people|\bimmediate\b/)) put(`casualties: ${tidy(said).slice(0, 80)}`);
    last = b ? 'b' : p ? 'p' : q;
  }
  return out.filter((x) => !(x === 'awake' && out.includes('response: awake and alert')));
}
const ASK = { svc: 'Do you need police, fire or ambulance?', loc: 'What’s the address, or where are you exactly?', what: 'Tell me exactly what happened.', age: 'About how old are they?', awake: 'Are they awake?', breathing: 'Are they breathing?' }, ORDER = ['svc', 'loc', 'what', 'age', 'awake', 'breathing'], TAG = { svc: 'ambulance', loc: 'location', what: 'happened', age: 'age', awake: 'awake', breathing: 'breathing' };
/** The call-taker. c: the call as it stands, with want: the question they last asked. place: words from where you really are. Returns what parse() does, and sets c.want. */
export function takeCall(c, said, place = '') {
  const t = tidy(said), reports = findings(said), want = c.want, tags = [], idk = /(don't|do not|not) (know|sure)|no idea|can't tell|unsure/.test(t), yes = /^(yes|yeah|yep|yup|they are|he is|she is|i think so|uh huh|correct)\b/.test(t), no = /^(no|nope|they're not|they are not|he's not|she's not|he isn't|she isn't|they aren't|not (really|that))\b/.test(t), has = (k) => tags.includes(k) || tags.push(k), ask = /\?\s*$|^(what|how|should|can|could|when|do|is|are) /.test(t);
  if (want === 'awake' && !reports.some((r) => /respon|awake|confus/.test(r))) { if (yes) reports.push('awake'); else if (no) reports.push('unresponsive'); } if (want === 'breathing' && !reports.some((r) => /breathing/.test(r))) { if (yes) reports.push('breathing: yes'); else if (no) reports.push('not breathing'); }
  const ill = reports.length > 0 || /\b(fell|fallen|(a|bad|nasty) fall(?! fair)|crash|collaps\w*|stab\w*|trapped|hurt|injured|sick|ill|faint\w*|hit|shot|tripped|slipped|struck)\b/.test(t);
  if (/\b(ambulance|paramedics?|medical|medic|ems)\b/.test(t) || ill) has('ambulance'); if (ill || (want === 'what' && (idk || t.split(' ').length > 1) && !ask)) has('happened');
  const near = words(place).filter((w) => w.length > 3), w = words(t); if (/\b(we're|we are|i'm|i am|located|location is|address is|come to|it's|this is)\b.{0,12}\b(at|in|on|near|by|beside|outside|inside|behind|across)\b(?! (my|trained|charge|a first|pain|labour|cardiac|need))/.test(t) || near.some((x) => w.includes(x)) || /\b\d+ [a-z]+ (street|st|avenue|ave|road|rd|drive|blvd|boulevard|lane|crescent|way)\b|\b(corner|intersection) of\b/.test(t) || (want === 'loc' && w.length && !ask && !(reports.length && w.length < 4))) has('location');
  if (/\b\d{1,3}[- ]?(years?|yrs?|months?|weeks?|days?)\b|years? old|in (his|her|their) (teens|twenties|thirties|forties|fifties|sixties|seventies|eighties|nineties|\d0s)|\b(adult|child|infant|baby|toddler|teen\w*|elderly|senior|middle[- ]aged|newborn|kid)\b|\b(older|old|young|younger)\b (man|woman|person|lady|guy|boy|girl|male|female)/.test(t) || (want === 'age' && (idk || /\d|\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|ten|one|two|three|four|five|six|seven|eight|nine|\w+teen|old|young)\b/.test(t)))) has('age');
  if (reports.some((r) => /respon|awake|confus/.test(r)) || (want === 'awake' && idk)) has('awake'); if (reports.some((r) => /breathing/.test(r)) || (want === 'breathing' && idk)) has('breathing');
  const bye = /\b(bye|goodbye|that's (all|it|everything)|nothing else|hang(ing)? up)\b/.test(t) && !!c.sent, closing = wrapUp(c), told = { ...c.told }; for (const k of ORDER) if (tags.includes(TAG[k])) told[k] = true;
  const sent = c.sent || (told.svc && told.loc), news = !c.sent && sent ? 'Paramedics are on their way. ' : '', left = ORDER.filter((k) => !told[k]), ok = ['Okay. ', 'Got it. ', 'All right. '][(c.asked ?? 0) % 3], end = (pre) => { tags.push('hangup'); c.want = null; return `${pre}${news || (c.update ? '' : 'Help is on the way. ')}Call us back if anything changes.`; };
  let text; if (bye || (sent && (closing || (c.update ? reports.length : !left.length)))) text = end(reports.length ? 'Okay, I’ve got that. ' : ok); else if (c.update) text = 'Go ahead. What’s changed?'; else { const k = (c.want = left[0]), help = ask && !tags.length ? 'Use your training, and stay with them. ' : ''; text = `${help || (tags.length ? ok : want === k ? 'Sorry, I didn’t catch that. ' : '')}${news}${ASK[k]}`; }
  return { who: '911', say: text, tags: [...new Set(tags)], reports };
}
