import { createStart } from './opening-start.js';
import * as THREE from 'three';
import { hear } from './handover.js';
import { Human, POSES, sidePose, handGeometry } from './body.js';
import { loadPeople, nextPerson, makePerson, setScene, crowdOf } from './people.js';
import { openCredits } from './credits.js';
import * as MENU from './menu.js';
import { kindsOf, enter, fromPast } from './caselog.js';
import { createTips, tipCard, topicsOf } from './tips.js';
import * as LEARN from './learn.js';
import { choice, turn as turnCalls, extra as turnExtra, summary } from './calls.js';
import { soundscape, sirenAt, duck, SIREN } from './soundscape.js';
import { createCar } from './car.js';
import { loadLook } from './assets.js';
import { loadPark, firstAidBag, aedUnit, kitBag, jacket, bottle, boards, whiteCane, hearingAid, trolleyBag, std, mesh } from './park.js';
import { createPatient, step, signs, shock, shockable, chokeAt, dressingEffect, sequence, readyForEMS, rapidLeft, areaIn, vesselOf } from './sim.js';
import { SUPPLY, KITS, supply, lasts, ITEM_NAME, REGION_NAME, TALK } from './data.js';
import { createGear } from './kitwork.js';
import { createEvac } from './evacplay.js';
import { GEAR } from './evac.js';
import { BOTH } from './tutorial.js';
import { createGuide } from './guide.js';
import * as BIRTH from './birth.js';
import { createNewborn, drapeSheet } from './birthlook.js';
import { createAlone, does, thrust, tick as tickAlone, marks as aloneMarks, fading, DOES } from './alone.js';
import { route, clear as clearWay } from './route.js';
import { mindSays, mindStance, NOTE as MIND_NOTE } from './mind.js';
import { saw, STORY as STORY_, AFTER, hint as worryHint } from './worry.js';
import { smallChest, isBaby, ageText, BACK as PAD_BACK } from './kids.js';
import { PAD_SPOTS, padName, PREP, inTheWay, loosePads, padPlan } from './chest.js';
import { ACTIONS, TECHNIQUES, techniquesFor, nearest, whichDigit } from './exam.js';
import { SPOTS, spotAt, spotName, spotKey, spotUnder, feltAt, along, AREAS, MIDDLE, areaOf, areaName, areaKeys, HEAD_PARTS, partOfHead, partKeys, clickName } from './regions.js';
import { drawCloseup, drawSkin, SIZE } from './closeup.js';
import { createBlood } from './blood.js';
import { pullSpeed, roundCar } from './extricate.js';
import { beam, BEAM, restOn, wayFor, mustLift, CLEAR } from './heavy.js';
import { stir, soothe, breathOf } from './vitals.js';
import { tissueFor, through, obvious, guards, describe, DRILLS, randomDrill, plain, strength } from './findings.js';
import { lungsFor, heardAt, lungTruth, CLIPS, SAID, LISTENS } from './lungs.js';
import { seenFor, veins, breathNoise, noseRun, MARKS, SIGHTS } from './visible.js';
import { ui } from './ui.js';
import * as PANEL from './panels.js';
import { mark, gradeHandover, handoverPrompt, readHandover, snapshot, turning, MECHANISMS, PARTS as BODY, GIVEN, SKIN, RESPONSE, wholeBody } from './debrief.js';
import * as audio from './audio.js';
import * as V from './voice.js';
import * as LINK from './claudelink.js';
import { local, load as loadVoices, unload as unloadVoices, warm, naturalAtFirst } from './localvoice.js';
import * as PLAIN from './plain.js';
import { scenePrompt, heardOrders, callPrompt, COVERS, noteCall, wrapUp, asksBack } from './talk.js';
import { createWorld, shootCrowd, noCrowd, HURT, seasonOf } from './world.js';
import { createView, savedQuality, choiceOf, PRESETS } from './render.js';
import { begin as startCourse, advance } from './course.js';
import { angryNow, seethe, soothe as calmDown, thrash, LASH, tone } from './trouble.js';
import { crowdFor, LINES, stopFilming, ringAt, asksRoom, asksNoFilm, ACT } from './crowd.js';
import { vary, mannerOf } from './manner.js';
import { incident, TAG, ORDER, start as startTag } from './mci.js';
import { createMCI } from './mciplay.js';
import { createHaul, called } from './haul.js'; import { aedCabinet } from './aedbox.js'; import { longBoard, kedFlat, stairChair } from './evacgear.js';
import { hit, sweep, airflow, isLarge, giveMed, puffGrade, relieve, cool, warmUp, MEDS } from './treat.js';
import { refusalReply, stance, isHands, QUIT } from './refuse.js';
import * as SKILLS from './skills.js';
import { createSkills, asksInterpreter, asksMeet } from './skillplay.js';
import { modest, modestStance } from './modest.js';
import { stuck, splinter, bundle, finger, tooth, backpack, crumb } from './objects.js';
import { KIT, TASKS, MASKED, kitName, obstacle, oxygenOrder, pushing, fits, plan, carriedOver, enqueue, dropping, NOW } from './partner.js';
import { OXYGEN, bloodPressure, oximeter } from './sim.js';
import * as clock from './clock.js';
const { after } = clock;
import { tap, fit, lens, clearOf, standBack, otherSide, roundThem, words, GESTURES } from './touch.js';
import { PLACES, POSE, SEATED, UP, roll, askPrompt, readAnswer, answer, homes, CONDITIONS, maker } from './situations.js';
const { voice } = V;
const { sfx } = audio, $ = ui.$, V3 = THREE.Vector3;

/* ================= scene ================= */
const canvas = $('view');
const view = createView(canvas, savedQuality()), renderer = view.renderer; // presets, shadows and post-processing: see render.js
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.04, 260);
camera.rotation.order = 'YXZ'; scene.add(camera);

const START = 14 * 3600 + 12 * 60;
const S = {
  t: START, running: false, events: [], notes: '', bag: supply('sfa'), level: 'sfa', item: null,
  gloves: false, maskOn: false, exposed: {}, splints: {}, slings: {}, pads: [], padAt: [], oxi: null, lifted: false, aed: null, call: null, ems: null, holds: [], chat: [], task: null, fast: false,
  blood: [0, 0], report: null, sel: null, panel: null, talkTo: 'patient', topic: null, headHeld: 0, pose: 'supine', ended: false,
  set: { opening: true, look: 'free', ems: 'timed', eta: 8, sens: 1, vol: 0.7, around: 0.6, place: '', off: [], without: [], skills: SKILLS.fresh(), talk: 'voice', speakers: true, natural: naturalAtFirst(), quality: 'auto', byHand: false, input: 'auto', level: 'sfa', calls: 'claude', lungs: false, guide: false, birth: false, mind: false, diff: 'standard', blood: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'less' : 'full' }, truth: false,
  sit: null, recent: [], past: [], cases: {}, learn: LEARN.fresh(), practice: null, over: false, kit: new Set(), gear: new Set(), haul: [], left: true, // kit: bags you brought. left: you've set off from the first aid post
  // sit: the call being played, or null on the practice ground
};
let blood = createBlood(scene, renderer); const moreBlood = []; // one for each wound after the first
let P = createPatient(), world, patient, npcs = [], medics = [], props = [], bagProp, handMesh = [], blanket = null;

const player = { x: 1.5, z: 3.7, yaw: 0.36, pitch: -0.24, eye: 1.62, kneel: false, vx: 0, vz: 0, bob: 0 };
const keys = new Set(), mouse = { x: innerWidth / 2, y: innerHeight / 2, in: true };
let pin = null, closer = 1, turning_ = 0; // by touch: the part you chose, how far you've pinched in, and how much of a slow look around is left
let focus = null, walk = null, hover = null, fov = 62, zoom = null, yawSeen = new Set();

/** Every entry keeps the truth about the patient at that moment, for the debrief. The player never sees it during a call. */
const log = (id, text, extra = {}) => S.events.push({ id, t: S.t, text, ...(S.sit && { s: snapshot(P, { head: !!getHold('head') || npcs.some((n) => keeps(n, 'head')), ...(refusing() && { no: true }), ...(S.oxi && { oxi: true }) }) }), ...extra }) && S.sit && affect(id, extra);
/** They've said no, and they're still able to decide. */
const refusing = () => !!S.sit?.refuses && S.saidNo && !S.agreed && P.loc === 'A' && !P.arrest;
/** The airway is completely blocked, so not a sound comes out. */
const mute = () => !!P.block && !P.block.mild && !P.arrest;
const flat = () => S.pose === 'supine' || S.pose === 'on their back';
const alert = () => P.loc === 'A';
const say = (t, who, cls, ms) => { if (who) { S.chat.push([who, t]); if (S.chat.length > 16) S.chat.shift(); } ui.say(t, who, cls, ms); };
const no = (t) => say(t, null, 'no');

async function load() {
  const part = { people: 0, park: 0 }, show = (k) => (v) => { part[k] = v; film?.loading(part.people * 0.6 + part.park * 0.4); $('load').textContent = `Setting the scene… ${Math.round((part.people * 0.6 + part.park * 0.4) * 100)}%`; };
  await Promise.all([loadPeople('assets/people/', show('people')), loadPark('assets/park/', renderer, show('park'))]);
  await stage(null);
}
const PRACTICE = { ...roll({ seed: 1, want: { place: 'park', spot: 'plaza', event: false } }), hazards: [], crowd: 0 };
const poseOf = (p, age = S.sit?.age) => (p === 'curled' ? sidePose(1) : p === 'supine' && isBaby(age) ? POSES.infant : p === 'sit' && S.sit?.chair && S.sit.condition === 'choking' && !P.cleared ? THROAT : POSES[p]);
/** Seated, with both hands at the throat. */
/** Room to walk, and not over the patient. */
const roomy = (x, z) => world.free(x, z, 0.27) && !(Math.abs(x) < 0.62 && Math.abs(z) < 1.3);
/** A longer walk the game does for you, looking where you're going. way: points to pass, the nearest first. */
function walkFar(x, z, way, then) {
  const ok = roomy, cut = []; /* round the patient first */ if (way.length && !clearWay(player, way[0], ok)) way = [...route(player, way[0], ok), ...way]; let from = player;
  for (let i = 0; i < way.length; ) { let j = Math.min(way.length - 1, i + 40); while (j > i && !clearWay(from, way[j], ok)) j--; cut.push(way[j]); from = way[j]; i = j + 1; }
  player.kneel = false; const w = (walk = { x, z, way: cut, then, long: true }); focus = () => { const q = cut.find((p) => Math.hypot(p.x - player.x, p.z - player.z) > 1.3) ?? w; return new V3(q.x, player.y + 1.35, q.z); };
}
const THROAT = { ...POSES.sit, b: { ...POSES.sit.b, ...Object.fromEntries(['upperArmL', 'upperArmR', 'forearmL', 'forearmR'].map((k) => [k, POSES.choke.b[k]])) } };
/** Set up a place with its patient, two bystanders and loose things. sit: a call, or null for the practice ground. */
async function stage(sit) {
  const at = sit ?? PRACTICE, setting = { place: at.place, cold: !!PLACES[at.place].cold, weather: at.weather, season: seasonOf(at), swim: /drowning|dive/.test(at.condition ?? '') }; await setScene(setting); if (dressedFor && sit && location.hash !== '#test') farCrowd({ ...setting, swim: false }); // what everyone wears, near and far. The far ones appear when they're ready
  const person = sit ? await dressed(sit) : nextPerson(), next = await createWorld(scene, renderer, at, { quality: view.name }), old = world; view.settle();
  hush(); hidePanels(); const was = pictures(); medics.forEach((m) => m.h.dispose()); medics = []; npcs.forEach((n) => n.h.dispose()); old?.dispose(); props.filter((p) => p.use || p.id === 'aed' || p.kit).forEach((p) => letGo(p.group)); props = props.filter((p) => !p.use && p.id !== 'aed' && !p.kit);
  guide.reset(); world = next; S.sit = sit; Object.assign(S, { events: [], notes: '', call: null, ems: null, due: null, kept: false, ended: false, over: false, handing: null, greeted: null, under: null, coming: false, turns: [], was: null, aed: null, gloves: false, draft: null, touch: 'quick', touchSet: false, walked: !sit, preset: null, fast: false, said: {}, spoke: 0 }); document.body.classList.remove('down'); yawSeen = new Set(); sec = 0;
  S.level = sit?.level ?? S.set.level; S.duty = sit?.level === 'mfr' && !!world.packs; S.kit = new Set(S.duty ? [] : S.level === 'mfr' ? KIT.map((k) => k.id) : ['bag']); S.left = !S.duty; partner = null; haul.reset();
  S.t = { morning: 9, evening: 19, night: 21 }[at.time] ? { morning: 9, evening: 19, night: 21 }[at.time] * 3600 + Math.floor((at.seed % 3000) + 120) : sit ? START + (at.seed % 5400) : START;
  if (patient) { resetPatient(sit ? { ...sit, person } : { person }); } else { patient = new Human({ person, pose: 'supine' }); scene.add(patient.group); }
  const spots = [[-2.0, 0.9], [-1.5, -2.3]].slice(0, PLACES[sit?.place]?.helpers ?? 2);
  const parent = sit?.parent ? await parentOf(sit, person) : null, kin = sit?.skill?.kin ? await kinOf(sit, person) : null;
  npcs = spots.map(([x, z], i) => { const h0 = world.near(x, z, 0.3, 1.5), p = (parent ?? kin) && !i ? parent ?? kin : nextPerson('bystander'), yaw = Math.atan2(-h0.x, -h0.z), h = new Human({ person: p, pos: [h0.x, world.height(h0.x, h0.z), h0.z], yaw }); scene.add(h.group); return { id: 'n' + (i + 1), pitch: i ? 0.8 : 1.2, short: p.short, real: p.name.split(' ')[0], h, home: h0, homeYaw: yaw, job: null, known: false, walkT: 0, ...(parent && !i && { parent: true }), ...(kin && !i && { kin: sit.skill.kin }), ...(sit?.skill?.friend && i === spots.length - 1 && { speaks: sit.skill.lang }) }; });
  skills.reset(); if (sit?.skill?.cane) { const w = world.near(0.75, 0.9, 0.2, 1.1); prop('cane', 'White cane', whiteCane(), w.x, w.z, 0.5, world.height(w.x, w.z)).use = () => no('It’s theirs. Leave it where they can reach it.'); }
  const C = (S.crowd = sit ? { ...crowdFor(sit, maker(sit.seed ^ 0x2f6b1), npcs.length, { low: view.name === 'low', want: sit.people }), spoke: 0 } : { moods: [], gather: 0 }); npcs.forEach((n, i) => (n.mood = C.moods[i]));
  for (let i = 0; i < C.gather; i++) { const a = 0.9 + i * 1.5, h0 = world.near(Math.sin(a) * 5, Math.cos(a) * 4.6, 0.3, 4), p = nextPerson('bystander'), yaw = Math.atan2(-h0.x, -h0.z), h = new Human({ person: p, pos: [h0.x, world.height(h0.x, h0.z), h0.z], yaw }); scene.add(h.group); npcs.push({ id: 'g' + (i + 1), extra: true, mood: 'lean', pitch: 1, short: p.short, real: p.name.split(' ')[0], h, home: h0, homeYaw: yaw, job: null, known: false, walkT: 0 }); }
  if (npcs[1]?.home.distanceTo(npcs[0].home) < 0.8) { npcs[1].home = world.near(1.9, -1.6, 0.3, 1.5); npcs[1].h.pos.copy(npcs[1].home); npcs[1].homeYaw = npcs[1].h.yaw = Math.atan2(-npcs[1].home.x, -npcs[1].home.z); }
  if (S.duty) await joinPartner(); haul.hang(); { const ps = patient.person; V.newScene(); V.be('patient', ps); const used = { male: 0, female: 0, [ps.sex]: 1 }; for (const n of npcs) V.be(n.id, n.h.person, used[n.h.person.sex]++); readyVoices(); } mci.end(); S.incident = sit?.incident ?? null; if (sit?.casualties) await mci.begin(sit); else if (sit) { theirThings(sit); hideLate(sit); }
  if (!bagProp) { bagProp = prop('bag', 'First aid bag', firstAidBag(), 1.02, 0.72, 0.4); prop('jacket', 'Folded jacket', jacket(), 0, 0, 0.75); prop('bottle', 'Water bottle', bottle(), 0, 0); prop('boards', 'Two wooden boards', boards(), 0, 0, 0.5); }
  bagProp.group.position.set(1.02, 0, 0.72); bagProp.group.visible = !sit; for (const [id, x, z] of [['jacket', -2.6, -1.6], ['bottle', -3, 1.9], ['boards', 2.9, -2.6]]) { const p = world.near(x, z, 0.35, 1.7), o = props.find((q) => q.id === id).group; o.position.set(p.x, world.height(p.x, p.z), p.z); o.visible = true; }
  for (const c of world.controls) prop('control', c.name, c.group, c.group.position.x, c.group.position.z, c.group.rotation.y, c.group.position.y).use = () => { if (c.off()) { sfx.key(); if (!world.hazards.some((h) => h.kind === 'machine' && h.on)) audio.machineOff(); if (c.name === 'Cylinder valve') audio.gasOff(); } log('control', `Used the ${c.name.toLowerCase()}`); };
  if (sit) Object.assign(player, { x: world.start.x, z: world.start.z, yaw: S.duty ? Math.atan2(world.start.x - world.packs.x, world.start.z - world.packs.z) : world.start.yaw, pitch: S.duty ? -0.25 : -0.08 }); else Object.assign(player, { x: 1.5, z: 3.7, yaw: 0.36, pitch: -0.24 });
  Object.assign(player, { kneel: false, vx: 0, vz: 0, eye: 1.62, y: world.height(player.x, player.z) }); walk = focus = hover = pin = null; closer = 1; turning_ = 0;
  S.out = false; S.car = world.car ? theCar() : null; evac.reset();
  if (!sit) practiceKit(); world.hit = hurtBy; world.sound = (k) => sfx[k](); audio.ambience(world.sounds, soundscape(at)); drawHolds(); forget(was);
}
/** A mother or father of about the right age, from the same family. */
async function parentOf(sit, kid) { const p = makePerson({ role: 'bystander', age: Math.min(54, sit.age + 24 + (sit.seed % 12)), kin: kid.kin ?? kid.look?.kin }); await loadLook(p.look); return p; }
/** Someone who knows an adult patient. Family looks like family. */
async function kinOf(sit, them) { const k = sit.skill.kin, blood = !/husband|wife|partner|worker/.test(k.rel), p = makePerson({ role: 'bystander', age: k.age, sex: k.sex, ...(blood && { kin: them.kin ?? them.look?.kin }) }); await loadLook(p.look); return p; }
/** Someone of the right age, dressed for the weather. */
async function dressed(sit) {
  const swim = /drowning|dive|bends/.test(sit.condition), ok = (p) => !swim || !/suit|jacket|sweater|overalls/.test(p.look.clothes.map((c) => c.id).join(' '));
  let p; for (let i = 0; i < 40; i++) { p = makePerson({ sex: sit.sex, age: sit.age, ...(sit.skill?.lang && { kin: SKILLS.LANG[sit.skill.lang].look }), ...(sit.helmet && { helmet: sit.helmet }) }); if (ok(p)) break; } if (sit.large) p.look.weight = 0.95; if (sit.weeks) p.look.pregnant = Math.min(1, sit.weeks / 40); await loadLook(p.look); return p;
}
/** On the practice ground, everything your level carries is already laid out. */
function practiceKit() {
  S.level = S.set.level; S.bag = supply(S.level); gear.reset(); for (const q of props.filter((q) => q.kit || q.id === 'aed')) letGo(q.group); props = props.filter((q) => !q.kit && q.id !== 'aed'); S.aed = null; bagProp.name = S.level === 'mfr' ? 'First aid kit' : 'First aid bag';
  S.kit = new Set(S.level === 'mfr' ? KIT.map((k) => k.id) : ['bag']); for (const k of S.kit) if (k !== 'bag') unpack(k);
}
/** On foot, the bag is in your hand. It goes down beside you when you reach the patient. */
function putBagDown() {
  if (S.walked) return; S.walked = true; log('arrived', ''); if (world.blaze) { world.blaze.going = true; const n = npcs.find((x) => !x.partner); if (n) after(() => npcSay(n, 'That fire’s getting bigger!'), 2500); } setOff(); for (const k of S.kit) unpack(k); if (haul.count()) sfx.drop(); haul.unload();
  if (partner) { const s = player.x >= 0 ? -1 : 1; partner.home = world.near(0.95 * s, -0.95, 0.24, 1.05); partner.homeYaw = Math.atan2(-partner.home.x, -partner.home.z - 0.3); }
}
/** Each bag has its own place beside the patient, on the side you came from. */
const PLACE = { bag: [1.02, 0.72], oxygen: [0.98, -1.12], aed: [1.18, 0.12] };
function unpack(k) {
  const s = player.x >= 0 ? 1 : -1, [x, z] = PLACE[k], p = world.near(x * s, z, 0.18, 0.72); S.kit.add(k);
  if (k === 'aed') { if (!S.aed) placeAED(p.x, p.z); return; } const g = k === 'bag' ? bagProp.group : (prop(k, KIT.find((q) => q.id === k).name, kitBag(k), 0, 0, 0.3 * s).kit = true, props.at(-1).group);
  g.position.set(p.x, world.height(p.x, p.z), p.z); g.visible = true;
}

/** Once they're clear of a fire, what was left beside it comes too. */
function bringKit() {
  if (!world.blaze?.clear) return; const s = player.x >= 0 ? 1 : -1, far = [...S.kit].map((k) => [k, k === 'bag' ? bagProp : k === 'aed' ? S.aed?.prop : props.find((p) => p.kit && p.id === k)]).filter(([, p]) => p && Math.hypot(p.group.position.x, p.group.position.z) > 1.7); if (!far.length) return;
  for (const [k, p] of far) { const [x, z] = PLACE[k], q = world.near(x * s, z, 0.18, 0.72); p.group.position.set(q.x, world.height(q.x, q.z), q.z); }
  const n = partner ?? npcs.find((x) => !x.job); if (n) npcSay(n, far.length > 1 ? 'I grabbed the bags.' : 'I grabbed your bag.');
}
/* ================= the first aid post and your partner (MFR) ================= */
let partner = null;
async function joinPartner() {
  const person = makePerson({ role: 'medic' }); Object.assign(person.look.clothes[0], { top: '#e6e2da' }); await loadLook(person.look); const st = world.start, w = world.packs, at = world.resolve(st.x - (w.x - st.x) * 0.9, st.z - (w.z - st.z) * 0.9, 0.28), real = person.name.split(' ')[0];
  const h = new Human({ person, pos: [at.x, world.height(at.x, at.z), at.z], yaw: Math.atan2(st.x - at.x, st.z - at.z) }); scene.add(h.group); partner = { id: 'n9', partner: true, pitch: 1, short: real, real, known: true, h, home: new V3(at.x, 0, at.z), homeYaw: h.yaw, job: null, walkT: 0, queue: [] }; npcs.push(partner);
  haul.stock();
}
/** What to bring, before you know what's wrong, and again when you come back for more. The choices never change, and nothing says what's right. */
function openKit() {
  const go = S.walked ? () => haul.toThem() : () => { setOff(); hidePanels(); }; show('G', S.walked ? { title: 'First aid post', sub: 'You can carry two things.', cls: 'post low', make: (b) => PANEL.post(b, haul.shelf(), { label: 'Back to them', run: go }) } : { title: 'What will you bring?', sub: partner ? 'Two things each. The more you take, the slower you go.' : 'You can carry two things.', cls: 'post low', make: (b) => PANEL.post(b, haul.shelf(), { label: 'Set off', run: go }) }).enter = go;
}
function setOff() { if (S.left) return; S.left = true; if (S.panel === 'G') hidePanels(); log('kit', haul.count() ? `Took ${[...S.kit, ...S.gear].map((k) => `the ${called(k)}`).join(', ')}` : 'Took no equipment'); if (partner) { npcSay(partner, 'Right behind you.'); recall(); } }
/** What the call was, once more, on the way there. */
const recall = () => S.sit?.dispatch && ui.say(`“${S.sit.dispatch}”`, S.duty ? 'Radio' : 'You heard', '', 9000 + S.sit.dispatch.length * 40);
/** Tell your partner to do something. quiet: Claude has already spoken for them. What goes together is done together. Otherwise they swap, and go back to what they were holding once a short job is done. */
function order(id, { quiet, device, flow, region } = {}) {
  const n = partner, t = TASKS[id]; if (!n) return; if (!S.walked) return quiet || npcSay(n, 'Let’s get to them first.');
  const now = n.job, held = now?.keep ? now.task : null, already = [now, ...(now?.extra ?? [])].some((x) => x?.task === id); if (already || now?.also?.includes(id)) return quiet || npcSay(n, 'Already on it.');
  const stop = obstacle(id, { kit: S.kit, flat: flat() || (id === 'cpr' && held === 'roll') }); if (stop) return npcSay(n, stop);
  if (/^(bvm|seal|oxygen|suction|opa|npa|tilt|jaw)$/.test(id) && patient.headwear?.covers.includes('mouth')) return npcSay(n, 'I can’t get in there with that helmet on.'); if (id === 'pupils' && patient.headwear?.covers.includes('face')) return npcSay(n, 'I can’t see their eyes behind that visor.');
  if (refusing() && id !== 'radio') return npcSay(n, 'They said no. I can’t touch them.');
  if (S.sit?.solid && /^(cpr|bvm|opa|npa|suction|roll|head|tilt|jaw|aedOn)$/.test(id)) { log('solidFelt', 'Your partner found that their body was rigid'); return npcSay(n, 'I can’t. They’re frozen stiff. Nothing gives.'); } if (S.load?.region === 'chest' && id === 'cpr') return npcSay(n, 'We’ve got to get this off them first.');
  if (id === 'press' && !getHold('pressure') && !P.wound) return npcSay(n, 'Where? Show me.');
  let back = t.back ?? '', o = null; if (id === 'oxygen') { const a = n.asked && S.t - n.asked.t < 90 ? n.asked : {}; o = oxygenOrder(device || a.device, flow || a.flow); if (o.ask) { n.asked = { device, flow, t: S.t }; return npcSay(n, o.ask); } n.asked = null; back = o.back; }
  const tell = (s) => quiet || !s || npcSay(n, s); if (!/^(roll|head|press)$/.test(id)) log('order', `Told your partner: ${t.label.replace('…', '').replace(/\.$/, '').toLowerCase()}${o ? `, ${o.back.toLowerCase().replace(/\.$/, '')}` : ''}`);
  if (/^(fetch|carry)$/.test(now?.type)) { if (now.type === 'carry' || id === 'roll') return npcSay(n, now.type === 'carry' ? 'Let me put them down first.' : 'I’m getting something. Give me a second.'); tell('Okay, as soon as I’m back.'); n.queue = enqueue(n.queue, jobFor(id, o)); return; }
  const job = jobFor(id, o), how = plan(now, job), leave = how === 'swap' ? dropping(held) : how !== 'drop' ? '' : now.type === 'traffic' ? 'I’ll leave the watching, then.' : job.keep || now.type !== 'do' ? 'Leaving that.' : 'I’ll finish this after.', open = how === 'into' && carriedOver(now, id).some((x) => /tilt|jaw/.test(x)) && !/tilt|jaw/.test(id);
  if (id === 'roll') { n.queue = []; if (now) give(n, null); if (leave) tell(leave); return logRoll(n, quiet); }
  if (id === 'head') back = getHold('head') ? 'Got it. I’ve got the head.' : 'I’ve got the head.'; if (id === 'press') back = job.take ? 'I’ve got it. You can let go.' : 'I’m on it.';
  tell(how === 'after' ? 'Okay, after this.' : [leave, back || 'Okay.', open && 'Airway’s still open.'].filter(Boolean).join(' ')); assign(n, job);
}
/** The job for an order. take: what they relieve you of when they get there. */
function jobFor(id, o) {
  const t = TASKS[id], mine = { head: ['head'], press: ['pressure'], cpr: ['cpr'], tilt: ['airway'], jaw: ['airway'], bvm: ['bvm', 'mask'] }[id]?.find(getHold) ?? null;
  if (id === 'head') return { type: 'head', shown: true, take: mine, keep: true, task: 'head' }; if (id === 'press') return { type: 'press', region: getHold('pressure')?.region ?? P.wound?.region, take: mine, keep: true, task: 'press' };
  return { type: 'do', task: id, region: t.region, keep: t.keep, ...(o && { o }), ...(mine && { take: mine }) };
}
/** Give a job to your partner, along with whatever they can keep up at the same time. inLine: it was waiting, so what's behind it stays. */
function assign(n, job, inLine) {
  if (job.o && job.o.device !== 'bvm' && MASKED.test(n.job?.task ?? '')) unmask(n); // another mask is going on, so the bag comes off
  const now = n.job, how = plan(now, job);
  if (how === 'with') return alongside(n, job.task, job.o); if (how === 'after') return (n.queue = enqueue(n.queue, job));
  if (how === 'into' || how === 'take') return become(n, job);
  const again = how === 'swap' && !job.keep && now.task !== 'roll' ? { ...only(now, ['type', 'task', 'keep', 'region', 'shown', 'cas']), join: [...(now.also ?? [])], again: true } : null; if (how === 'drop' && !job.keep && now.type === 'do') { n.queue = [only(now, ['type', 'task', 'region', 'o', 'cas']), ...n.queue]; return give(n, job); } // something short that can't wait
  n.queue = [...(inLine ? n.queue.filter((q) => !again || !q.keep) : []), ...(again ? [again] : [])]; give(n, job);
  if (job.task === 'head') log('handHead', 'Handed over the head after showing how');
}
/** From one job to the next without letting go of what goes with it, or leaving their place. */
function become(n, job) {
  const was = n.job, by = (j) => /^(head|tilt|jaw|seal|bvm)$/.test(j?.task) || j?.region === 'face', stay = n.at && by(was) && by(job), join = was?.keep ? carriedOver(was, job.task) : [], extra = [...(was?.extra ?? []), ...(was && !was.keep ? [{ task: was.task, at: was.at ?? S.t, o: was.o }] : [])].filter((x) => fits(job.task, x.task, x.o?.device) === 'with');
  give(n, { ...job, cas: was?.cas, join: [...new Set([...join, ...(job.join ?? [])])], ...(extra.length && { extra }) }); if (job.task === 'head') log('handHead', 'Your partner kept the head still as well');
  if (stay) { n.at = true; n.h.setPose(POSES.kneel); letYouGo(n.job); joinUp(n); }
}
/** They're in place: you can let go. */
function letYouGo(j) { if (j?.take) { endHold(getHold(j.take)); j.take = null; } }
function joinUp(n) { const j = n.job; if (!j?.join?.length) return; const a = j.join; j.join = null; for (const x of a) alongside(n, x, null, true); }
/** The mask they were holding has come off. They keep the head or the airway if they had it. */
function unmask(n) {
  if (!n) return; const back = (j) => { const x = [...(j.also ?? []), ...(j.join ?? [])]; return x.length ? { ...jobFor(x[0]), take: null, join: x.slice(1) } : null; };
  n.queue = n.queue.flatMap((q) => (MASKED.test(q.task ?? '') ? [back(q)].filter(Boolean) : [q])); if (!MASKED.test(n.job?.task ?? '') || apart(n.job)) return; const to = back(n.job); to ? become(n, to) : give(n, n.queue.shift() ?? null);
}
const only = (o, ks) => Object.fromEntries(ks.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
/** Something they can do while they keep holding what they have. */
function alongside(n, id, o, still) {
  const j = n.job; if (!TASKS[id].keep) return (j.extra = [...(j.extra ?? []), { task: id, at: S.t, o }]);
  j.also = [...(j.also ?? []).filter((x) => x !== id && !(/tilt|jaw/.test(id) && /tilt|jaw/.test(x))), id]; if (/tilt|jaw/.test(id)) partnerAirway(id, still); else if (!still) log('handHead', 'Your partner kept the head still as well');
}
function partnerAirway(how, still) { if (!still) log('airway', `Your partner ${TASKS[how].did}`, { by: 'partner' }); setHead(); }
/** The head stays back for as long as anyone is holding it there. */
function setHead() { if (!patient) return; const tilt = getHold('airway')?.how === 'tilt' || keeps(partner, 'tilt'); if (tilt) patient.over.head = [-0.34, 0, 0]; else if (getHold('mask') || getHold('bvm')) patient.over.head = [-0.3, 0, 0]; else delete patient.over.head; }
/** What a helper is keeping up, whichever job it's part of: 'head', 'tilt' or 'jaw'. */
const keeps = (n, what) => !!n?.at && !apart(n.job) && (n.job?.task === what || n.job?.type === what || !!n.job?.also?.includes(what));
function sendBack(k, quiet) {
  const n = partner; if (!n) return; if (S.kit.has(k) && (k !== 'aed' || S.aed)) return npcSay(n, 'We’ve got that here already.'); if (S.haul.includes(k)) return npcSay(n, 'You’ve got that one.'); const job = { type: 'fetch', item: k, phase: 'go' };
  if (/^(fetch|carry)$/.test(n.job?.type) || (n.job?.type === 'do' && !n.job.keep)) { n.queue.push(job); return quiet || npcSay(n, 'Okay, after this.'); }
  const held = n.job?.keep ? dropping(n.job.task) : ''; n.queue = []; n.back = null; if (!quiet) npcSay(n, `${held} Going back for the ${kitName(k)}.`.trim()); log('fetch', `Sent your partner back for the ${kitName(k)}`); give(n, job);
}
/** Whether someone is busy with a casualty you've left. */
const apart = (j) => mci.on() && j?.cas !== undefined && j.cas !== mci.at;
/** Working on the patient: once in place, the clock runs, then they report. */
function work(n, j, dt) {
  const t = TASKS[j.task]; if (j.at === undefined) { j.at = S.t; j.said = false; if (t.keep && !/tilt|jaw/.test(j.task)) log(j.task === 'cpr' ? 'partnerCPR' : 'partner', `Your partner ${t.did}`, { task: j.task }); if (j.task === 'cpr' && P.loc !== 'U') { patient.flinch('chest'); } }
  const s = S.t - j.at, off = S.aed && /analysing|armed/.test(S.aed.state); // hands off for the AED, as trained
  if (j.task === 'cpr') { const away = apart(j); j.q = !away && (off || !flat()) ? 0 : pushing(s); if (j.q) { j.beat = (j.beat ?? 0) + dt * 1.83; if (j.beat >= 1) { j.beat -= 1; j.press = 1; sfx.compress(); if (P.block) hit(P, 'cpr'); } } j.press = Math.max(0, (j.press ?? 0) - dt * 5.5); j.depth = Math.sin(Math.min(1, j.press * 1.25) * Math.PI * 0.5) * 0.05 * (j.q > 0.6 ? 1 : 0.65); if (!away) patient.press = j.depth; if (s > 135 && !j.said) { j.said = true; npcSay(n, 'My arms are getting tired.'); } return; }
  if (/^(seal|tilt|jaw)$/.test(j.task)) { if (apart(j)) return; if (!j.opened) { j.opened = true; if (j.task !== 'seal') partnerAirway(j.task); } if (j.task === 'seal' && !S.maskOn) gear.partnerBag(); return; } // there has to be a mask to hold
  if (j.task === 'bvm') return off || !flat() || apart(j) ? undefined : bagging(n, j);
  if (s < t.secs) return; finishJob(n, j, t); if (n.job !== j) return;
  let q = n.queue.shift(); if (q?.task === 'cpr' && getHold('cpr') && !apart(q)) q = S.face === 'bvm' ? { ...jobFor('bvm'), again: true } : n.queue.shift(); give(n, q ?? null); if (q?.again) npcSay(n, { head: 'Back on the head.', press: 'Back on the wound.', cpr: 'Back on compressions.', bvm: 'Back on the bag.', seal: 'Back on the mask.', tilt: 'Airway’s open again.', jaw: 'Back on the jaw.' }[q.task] ?? 'Back to what I was holding.');
}
/** Your partner on the bag. While you're doing compressions they wait for you: two breaths when you pause, or one each time you call for it. */
function bagging(n, j) {
  gear.partnerBag(); const c = getHold('cpr'), idle = c && !c.auto ? clock.now() / 1000 - c.last : 0; j.next ??= S.t + 2;
  if (c) { if (c.run >= 10 && idle > 0.8) j.two = 2; else if (idle < 0.4 || c.auto) j.two = 0; if (j.two && S.t >= (j.wait ?? 0)) { j.two--; puff(j); } else if (S.t >= j.next + 10) puff(j); } else if (S.t >= j.next) puff(j);
  if (P.arrest && !j.said) { j.said = true; if (j.had) npcSay(n, 'I’ve lost the pulse.'); } if (!P.arrest) j.had = true;
}
/** One breath from their bag. */
function puff(j, text = '') { const c = getHold('cpr'); if (c?.run) { (c.runs ??= []).push(c.run); c.run = 0; } j.next = S.t + (P.arrest ? 9 : 5.5); j.wait = S.t + 1.1; const w = Math.min(1, gear.breathWorth(true)); log('breath', text, { good: w > 0.45, by: 'partner' }); S.breaths = (S.breaths ?? 0) + w; airIn(w); }
/** They've done it: what changes, and what they say. */
function finishJob(n, j, t) {
  if (j.task === 'oxygen' && j.o.device === 'bvm') bagReady(n, j); else if (j.task === 'oxygen' || GEAR_JOBS.includes(j.task)) npcSay(n, gear.partnerDid(j.task, 'Your partner', j.o));
  else if (j.task === 'aedOn') { const a = S.aed; if (!bare('chest') && !child()) { const c = patient.cut('chest'); c.regions.forEach((x) => (S.exposed[x] = 'cut')); sfx.snip(); } if (!a.on) { a.on = true; sfx.beep(); a.prop.group.userData.screen.material.emissiveIntensity = 0.9; } const WHO = { dry: 'Your partner dried the chest', shave: 'Your partner shaved the chest', peel: 'Your partner took a patch off the chest', aside: 'Your partner moved a necklace out of the way' }; for (const k of inTheWay(S.sit?.chest, S.prep)) prepped(k, WHO[k]); S.padKind = S.pads.length ? S.padKind : small() ? 'child' : 'adult'; for (const p of padPlan(S.sit?.chest, { age: S.sit?.age, child: S.padKind === 'child' }).slice(S.pads.length)) { S.pads.push(p); S.padAt.push(PAD_SPOTS.find(([n]) => n === p)[3]); patient.addAedPad('aed' + S.pads.length, p); log('pads', 'Your partner put an AED pad on', { spot: p }); } npcSay(n, 'Pads are on.'); aedReady(); }
  else if (j.task === 'radio') { if (!S.call?.sent) S.call = Object.assign(S.call ?? { told: {}, reports: [] }, { sent: S.t, by: n.id }); log('911', 'Your partner radioed for an ambulance'); npcSay(n, t.report(P)); }
  else { const r = t.report(P); if (j.task === 'spo2' && !apart(j)) gear.clip('handL'); log('partnerReport', `Your partner ${t.did}: “${r}”`, { task: j.task }); npcSay(n, r); }
}
/** The bag is connected to the oxygen. If they can breathe for someone, it goes on the face, and your partner holds it there unless somebody already is. */
function bagReady(n, j) {
  const t = gear.partnerDid('oxygen', 'Your partner', j.o), held = n.job?.keep ? n.job : n.queue.find((q) => q.keep), seal = jobFor('seal'); if (getHold('bvm') || MASKED.test(held?.task ?? '') || !flat() || apart(j) || !/[PU]/.test(P.arrest ? 'U' : P.loc) || (held && plan(held, seal) !== 'into')) return npcSay(n, t);
  gear.partnerBag(); npcSay(n, t.replace('Bag’s hooked up', 'Bag’s on their face').replace(' Tank', ' I’m holding the mask on. Tank')); if (n.job.keep) become(n, seal); else { n.queue = enqueue(n.queue, seal); for (const q of n.queue) if (q.task === 'seal') q.again = false; }
}
const GEAR_JOBS = ['opa', 'npa', 'suction', 'collar', 'binder', 'naloxone', 'aspirin'];
const FLOWS = [2, 4, 6, 8, 10, 12, 15];
/** Telling your partner what oxygen to give: the device and the flow, both on one screen. Every flow is always offered. */
function orderOxygen(q = {}) {
  const set = (o) => () => orderOxygen({ ...q, ...o }), ready = q.device && q.flow, go = () => { if (!ready) return; hidePanels(); say(`Give oxygen, ${OXYGEN[q.device].name}, ${q.flow} litres.`, 'You'); after(() => order('oxygen', q), 1100); };
  show('XP', { title: 'Oxygen', sub: 'Your partner sets it up', cls: 'oxy', make: (b) => PANEL.oxygen(b, { devices: Object.entries(OXYGEN).map(([id, o]) => ({ id, name: ui.cap(o.name), on: q.device === id, run: set({ device: id }) })), flows: FLOWS.map((f) => ({ label: `${f}`, on: q.flow === f, run: set({ flow: f }) })), go: { label: 'Tell your partner', off: !ready, run: go } }) }).enter = go;
}
/** Pump it up, let it fall, and read the needle. how: listening at the elbow gives both numbers, feeling the wrist only the top one. */
function cuff(how = 'listen', side = 'L') {
  const arm = 'upperArm' + side, tip = 'forearm' + side, ears = how === 'listen';
  const ticks = Array.from({ length: 16 }, (_, i) => { const a = (-135 + i * 18) * Math.PI / 180, r = i % 2 ? 41 : 38; return `<line x1="${50 + Math.sin(a) * r}" y1="${50 - Math.cos(a) * r}" x2="${50 + Math.sin(a) * 45}" y2="${50 - Math.cos(a) * 45}"/>${i % 2 ? '' : `<text x="${50 + Math.sin(a) * 30}" y="${52.6 - Math.cos(a) * 30}">${i * 20}</text>`}`; }).join('');
  startHold({ id: 'cuff', hands: 2, short: 'using the cuff', label: ears ? 'Cuff and stethoscope' : 'Cuff, fingers on the wrist', region: arm, mm: 0, beat: 0, endLabel: 'Take it off', keys: [['Space', 'Squeeze the bulb'], ['R', 'Let the air out faster']], html: `<svg class="gauge" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48"/>${ticks}<g id="needle"><line x1="50" y1="56" x2="50" y2="14"/></g></svg>`,
    place: () => [{ p: regionPos(arm) }, ears ? { p: regionPos(tip) } : { p: patient.mark('radial' + side), tip: true }], key(d, k) { if (!d) return; if (k === 'R') this.quick = !this.quick; else { this.mm = Math.min(260, this.mm + 22); this.quick = false; this.was = S.t; sfx.cloth(); } },
    update(dt) { if (S.t - (this.was ?? S.t) > 0.9) this.mm = Math.max(0, this.mm - dt * (this.quick ? 22 : 3.2)); const el = $('needle'), b = bloodPressure(P); let tremble = 0; const beats = b && this.mm < b[0] && (this.mm > b[1] || (!ears && signs(P).radial && chokeAt(P, 'hand' + side) < 0.7)); if (beats) { this.beat += (P.hr / 60) * dt; if (this.beat >= 1) { this.beat -= 1; ears ? sfx.thud() : sfx.pulse(0.4); if (this.mm > b[1]) this.kick = 1; } } this.kick = Math.max(0, (this.kick ?? 0) - dt * 5); tremble = this.kick * 2.2; if (el) el.setAttribute('transform', `rotate(${-135 + (this.mm + tremble) * 0.9} 50 50)`); },
    end() { log('bp', ears ? 'Took a blood pressure with the stethoscope' : 'Took a blood pressure by feeling the wrist', { how }); } });
}
/** Everyone and everything but the patient moves by this much: they are always the centre of the scene. pull: you go with them. */
function slideAll(dx, dz, pull) {
  world.slide(dx, dz); if (!pull) { player.x -= dx; player.z -= dz; }
  for (const n of npcs) { if (!pull) n.way = n.trip = null; if (n.job) n.job.goal = null; n.h.pos.x -= dx; n.h.pos.z -= dz; if (!pull || !n.partner) { n.home.x -= dx; n.home.z -= dz; } }
  for (const p of props) { p.group.position.x -= dx; p.group.position.z -= dz; } puddle.position.x -= dx; puddle.position.z -= dz; mci.slid(dx, dz);
}
/** An emergency drag: hands under the shoulders, their head held between your forearms, walking backwards in line with the body. */
function dragThem() {
  if (inCar()) return getOut(); if (fixed()) return hidePanels();
  if (S.rolled) return no('They’re on their side. Lay them flat first.'); hidePanels();
  const begin = () => {
    Object.assign(player, { x: 0, z: -1.3, kneel: false, vx: 0, vz: 0, yaw: Math.PI, pitch: -0.72 }); walk = focus = null; S.sel = null; if (S.fast) S.fast = false;
    startHold({ id: 'drag', hands: 2, short: 'dragging them', label: 'Hands under the shoulders', region: 'neck', endLabel: 'Lower them', keys: [['S', 'Walk backwards, pulling'], ['A D', 'Steer']], dist: 0, step: 0,
      place: () => [{ p: regionPos('shoulderL') }, { p: regionPos('shoulderR') }],
      go(f, s, dt) {
        const help = npcs.some((n) => (n.partner || S.level === 'sfa') && !n.job && Math.hypot(n.h.pos.x, n.h.pos.z) < 2.6), v = f < 0 ? pullSpeed(help, isLarge(patient.person.look)) * (0.75 + 0.45 * Math.sin(S.t * 4.2)) * dt : 0; if (!v) return;
        const way = [[-s * 0.45 * v, -v], [0, -v], [0.4 * v, -v], [-0.4 * v, -v], ...(s <= 0 ? [[0.7 * v, 0]] : []), ...(s >= 0 ? [[-0.7 * v, 0]] : [])].find(([x, z]) => world.bed(x * (z ? 1 : 4), z * 4) && world.free(player.x + x * (z ? 1 : 4), player.z + z * 4, 0.22)); // blocked behind: work your way sideways until it's clear
        if (!way) { if (!this.blocked) no('Something’s in the way behind you.'); this.blocked = true; return; }
        this.blocked = false; slideAll(...way, true); this.dist += v; player.bob += dt * 3; if ((this.step += v) > 0.45) { this.step = 0; sfx.cloth(); sfx.step(); }
      },
      end() { player.kneel = true; if (this.dist > 0.3) log('drag', `Dragged them about ${Math.max(1, Math.round(this.dist))} metre${this.dist >= 1.5 ? 's' : ''}`, { dist: this.dist, danger: !!world.blaze, clear: world.blaze ? world.blaze.clear : null }); bringKit(); } });
  };
  near('chest', () => { if (flat()) return begin(); task('Getting them flat on their back', 1.8, 5, 2, () => { S.rolled = null; reposition('on their back', POSES.supine, 'Laid them down, to drag them', { drag: true }); begin(); }); });
}
/** Whether someone lying there could be dragged clear, head first. */
const wayOut = (x, z) => [0.6, 1.2, 1.8, 2.4].every((k) => world.bed(x, z - k));
/** Getting someone off a seat, or down from standing: they end up on clear ground nearby, and the place slides so they are still at its centre. */
function lower() {
  const up = SEATED.includes(S.pose) || UP.includes(S.pose); if (!up || !S.sit) return; const [dx, dz] = world.layDown([...(S.car ? [[1.75, -0.9], [1.9, -1.2], [2.1, -0.7], [2.3, -1.4], [2.5, 0]] : []), ...(UP.includes(S.pose) ? [[0, 0]] : []), [0, 1.3], [0.95, 0.7], [-0.95, 0.7], [1.3, 0], [-1.3, 0]], (x, z) => (world.blaze && wayOut(x, z) ? 20 : 0));
  slideAll(dx, dz); patient.pos.x = -dx; patient.pos.z = -dz; walk = null;
}
/* ---------- someone in a car ---------- */
const inCar = () => !!S.car && !S.out;
/** Stuck under something, or frozen stiff: either way they can't be turned or moved. */
const fixed = () => (evac.fixed() && !no('They have to come off that first.')) || (S.load && !no('They’re stuck under it.')) || (S.sit?.solid && stiff('They won’t bend, or roll.'));
/** What your hands meet when someone has frozen solid. */
function stiff(text) { no(text); sfx.thud(); log('solidFelt', 'Found that their body was rigid'); return true; }
/** The beam across them. Its near end rests on them and its far end on the ground. */
function theLoad(region) {
  { const old = props.find((x) => x.id === 'load'); if (old) { letGo(old.group); props.splice(props.indexOf(old), 1); } }
  patient.update(0.001); patient.group.updateMatrixWorld(true); const p = patient.surfaceWorld(P.injury.pt).clone(), on = world.tops(p.x, p.z, 2.5), h = BEAM.thick / 2, over = 0.55, { way, yaw, long } = wayFor(p, region.endsWith('R') ? -1 : 1, (x, z, r, d) => world.free(x, z, r) && on(x, z, r) < 0.03 + 0.10 * Math.max(0, 1 - d / 2), { over }), run = long - over, dx = Math.cos(yaw) * way, dz = -Math.sin(yaw) * way,
    top = restOn((f) => { const q = new V3(), y0 = world.height(p.x, p.z); for (const m of [patient.skin, ...patient.cloth.filter((c) => c.visible)]) for (let i = 0; i < m.geometry.attributes.position.count; i += 2) { patient.skinned(m, i, q); q.y -= y0; f(q); } }, p, { yaw, way, run, over }), a = Math.asin(Math.min(0.6, Math.max(0, top) / run)), mid = long / 2 - over;
  const g = new THREE.Group(), b = beam(S.sit.place === 'site', long); b.rotation.z = -way * a; b.position.set(way * mid * Math.cos(a), h * Math.cos(a) - mid * Math.sin(a), 0); g.add(b); g.updateMatrixWorld(true);
  const L = { region, long, lift: mustLift(region) }; L.prop = prop('load', S.sit.place === 'site' ? 'Steel beam' : 'Heavy beam', g, p.x, p.z, yaw, top); L.prop.use = () => liftIt(L); world.lay({ a: [p.x - dx * over, p.z - dz * over], b: [p.x + dx * run, p.z + dz * run], half: h }); return L;
}
function liftIt(L) {
  if (S.load !== L) return; choose(L.prop.name, [['Lift it off, with help', 'pad', () => { const n = partner && !partner.job ? partner : npcs.find((x) => !x.job); if (!n) return no('It won’t move. It’s too heavy for one person.'); say('Help me lift this. On three.', 'You'); task('Lifting it together', 3, 12, 2, () => {
    const g = L.prop.group, b = g.children[0], side = Math.sign(b.position.x) || 1; b.rotation.z = 0; world.lay(null); const near = [...props.filter((q) => q !== L.prop && q.group.parent && q.id !== 'control').map((q) => q.group.position), ...npcs.map((q) => q.h.pos)], clear = ([x, z]) => [-1.3, -0.65, 0, 0.65, 1.3].every((d) => world.free(x, z + d, 0.14) && near.every((q) => Math.hypot(q.x - x, q.z - z - d) > 0.42)), spots = [[2.2 * side, 0.4], [-2.2 * side, 0.4], [2.2 * side, -0.8], [-2.2 * side, -0.8], [1.8 * side, 0.4], [-1.8 * side, 0.4], [2.7 * side, 0], [-2.7 * side, 0]], at = spots.find(clear) ?? [...spots, [0, 2.6]].find(([x, z]) => world.free(x, z, 0.3)) ?? [2.4 * side, 0]; b.position.set(0, BEAM.thick / 2, 0); g.position.set(at[0], world.height(...at), at[1]); g.rotation.y = Math.PI / 2; world.lay({ a: [at[0], at[1] - L.long / 2], b: [at[0], at[1] + L.long / 2], half: BEAM.thick / 2 }); L.prop.use = () => {}; S.load = null;
    sfx.thud(); P.did.add('lifted'); if (L.lift) relieve(P, 'lifted', 0.45, 60); ouch(L.region, true); log('lift', 'Lifted the beam off with help', { region: L.region }); }); }], ['Leave it where it is', 'pad', () => {}]]);
}
/** The things in it you can use. Each is a clear box over the real part, for the dot to find. */
function theCar() {
  const car = world.car, trap = S.sit.trap, C = { pulls: 0, locked: !!trap.locked }, see = () => { scene.updateMatrixWorld(true); car.belt.fit(patient); };
  const at = (id, name, [x, y, z], size, use) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })), p = prop(id, name, new THREE.Group().add(m), x, z, 0, y); p.use = use; return p; };
  const shut = () => car.doors.FL.open < 0.5 && (no('The car door is shut.'), true), dash = car.key.group.getWorldPosition(new V3());
  C.door = at('cardoor', 'Car door', [0.56, 0.78, 0.3], [0.1, 0.62, 1.15], () => {
    if (C.locked) return task('Trying the door', 0.7, 2, 1, () => { sfx.click(); C.tried = true; log('doorLocked', 'Tried the car door, and it was locked'); }); const hard = trap.jam && !C.pulls++; task(hard ? 'Pulling the door' : 'Opening the door', hard ? 1.6 : 1, hard ? 6 : 3, 2, () => { sfx.thud(); if (hard) { world.openDoor(0.07); log('doorStuck', 'Pulled the car door, and it moved a little'); return; } world.openDoor(1); C.door.group.visible = false; log('carDoor', 'Opened the car door'); });
  });
  C.key = at('carkey', 'Ignition', [dash.x, dash.y, dash.z], [0.13, 0.13, 0.16], () => { if (shut()) return; car.key.on = false; C.key.group.visible = false; sfx.key(); audio.machineOff(); log('ignition', 'Turned the engine off'); });
  C.lights = at('carlights', 'Hazard lights button', [-0.38, 0.93, 0.72], [0.14, 0.1, 0.12], () => { if (shut()) return; car.hazardLights.on = !car.hazardLights.on; sfx.key(); log('flashers', `Turned the hazard lights ${car.hazardLights.on ? 'on' : 'off'}`); });
  const b = car.belt.button, off = (how, text) => { car.belt.state = how; C.belt.group.visible = false; sfx.cloth(); log('belt', text); };
  C.belt = at('carbelt', 'Seat belt buckle', [b.x, b.y, b.z], [0.14, 0.16, 0.14], () => { if (shut()) return; show('BELT', { title: 'Seat belt', cls: 'side', rows: [
    { label: 'Press the button', run: () => { hidePanels(); task('Undoing the belt', 0.8, 2, 1, () => { sfx.key(); if (trap.stuck) { C.stuck = true; log('beltStuck', 'Pressed the buckle, and it didn’t let go'); } else off('off', 'Undid the seat belt'); }); } },
    { label: 'Cut the belt with your shears', run: () => { hidePanels(); task('Cutting the belt', 1.4, 5, 1, () => { sfx.snip(); off('cut', 'Cut the seat belt'); }); } }] }); });
  if (C.locked) for (const [k, name, x] of [['FL', 'Driver’s window', 0.5], ['FR', 'Passenger’s window', -1.28]]) { const w = (C['win' + k] = at('win' + k, name, [x, 1.2, 0.3], [0.1, 0.34, 0.75], () => choose(name, [['Break it with the tip of your shears, then unlock the doors', 'pad', () => { if (k === 'FL' && !reachable(w.group.position, 1.6)) return; task('Breaking the window', 1.2, 8, 2, () => { sfx.smash(); car.glass[k].break(); C.locked = false; for (const q of ['FL', 'FR']) C['win' + q].group.visible = false; if (k === 'FL') patient.flinch('shoulderL'); log('window', `Broke the ${name.toLowerCase()} and unlocked the doors`, { far: k === 'FR' }); }); }], ['Leave it', 'pad', () => {}]]))); }
  see(); return C;
}
/** Out of the seat with their head against your shoulder: arms under theirs, one hand supporting the chin. */
function getOut() {
  hidePanels(); const car = world.car; if (car.doors.FL.open < 0.5) return no('The car door is shut.'); if (car.belt.state === 'on') return no('The seat belt is still holding them.');
  [...S.holds].forEach(endHold); const help = npcs.some((n) => n.job?.type === 'head' && n.at);
  near('chest', () => task(help ? 'Easing them out together, head and neck in line' : 'Easing them out, with their head against your shoulder', 3.4, help ? 14 : 20, 2, () => { S.rolled = null; for (const k of ['door', 'key', 'lights', 'belt']) S.car[k].group.visible = false; const z = world.blaze; reposition('on their back', POSES.supine, 'Moved them out of the car'); S.out = true; for (const n of npcs) if (Math.hypot(n.home.x, n.home.z) < 1.5) { n.home = n.partner ? world.near(player.x > 0 ? -0.95 : 0.95, -0.95, 0.24, 1.05) : world.near(n.home.x * 1.6, n.home.z * 1.6 - 1, 0.3, 1.7); n.homeYaw = Math.atan2(-n.home.x, -n.home.z); } Object.assign(S.events.findLast((e) => e.id === 'move'), { car: true, ...(evac.ked && { ked: true }), ...(z && { clear: z.clear }) }); evac.outOfCar(); bringKit(); }));
}
function hurtBy(kind) {
  if (S.over || !S.running) return; S.over = true; S.fast = false; sfx.crash(); [...S.holds].forEach(endHold); S.task = null; ui.task(null); document.body.classList.add('down'); log('hurt', kind === 'person' ? 'An aggressive bystander hit you.' : kind === 'patient' ? 'They hit you, because you stayed within reach while they were angry.' : HURT[kind]);
  after(() => S.over && finish(), 1500);
}
function build() {
  const sleeve = std('#29493e');
  handMesh = [0, 1].map((i) => {
    const g = new THREE.Group(), blood = { value: 0 }, h = mesh(handGeometry(), handMaterial(blood)), a = mesh(new THREE.CylinderGeometry(0.031, 0.047, 1.0, 20).rotateX(Math.PI / 2), sleeve, 0, 0, 0.62);
    h.scale.x = i ? -1 : 1; g.add(h, a); g.userData = { skin: h.material, blood }; g.visible = false; scene.add(g); return g;
  });
  wash = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), transparent: true, opacity: 0, depthTest: false, depthWrite: false })); wash.renderOrder = 5; wash.scale.setScalar(0.24); scene.add(wash);
  puddle = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8f7c46', roughness: 0.35, transparent: true, alphaMap: poolShape(), alphaTest: 0.06, polygonOffset: true, polygonOffsetFactor: -2 })); puddle.position.y = 0.006; puddle.receiveShadow = true; puddle.visible = false; scene.add(puddle);
}
let wash, puddle;
/** Glove or skin, with blood that stays on the fingers and palm until the gloves are changed. */
function handMaterial(blood) {
  const m = new THREE.MeshStandardMaterial({ color: '#c98f6d', roughness: 0.5, side: THREE.DoubleSide });
  m.onBeforeCompile = (q) => {
    q.uniforms.uBlood = blood;
    q.vertexShader = 'varying vec3 vH;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vH = position;');
    q.fragmentShader = 'varying vec3 vH; uniform float uBlood;\nfloat hh(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\nfloat hn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(hh(i), hh(i + e.yxx), f.x), mix(hh(i + e.xyx), hh(i + e.yyx), f.x), f.y), mix(mix(hh(i + e.xxy), hh(i + e.yxy), f.x), mix(hh(i + e.xyy), hh(i + e.yyy), f.x), f.y), f.z); }\n' + q.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float n = 0.62 * hn(vH * 70.0) + 0.38 * hn(vH * 190.0);
        float where = max(smoothstep(0.0, -0.075, vH.z), 0.75 * smoothstep(0.004, -0.012, vH.y));
        float k = smoothstep(1.0 - uBlood * 0.95, 1.06 - uBlood * 0.75, where * (0.55 + 0.45 * n)) * step(0.01, uBlood);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.26, 0.006, 0.008), k * 0.94); }`);
  };
  m.customProgramCacheKey = () => 'hand';
  return m;
}
function drawTex(size, draw) { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); return new THREE.CanvasTexture(c); }
const softDot = () => drawTex(128, (g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 4, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,255,255,.85)'); q.addColorStop(0.45, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); });
const poolShape = () => drawTex(256, (g, n) => { g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.fillStyle = '#fff'; g.filter = 'blur(2px)'; g.beginPath(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * Math.PI * 2, d = n * (0.37 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 5) + 0.02 * Math.sin(a * 11 + 2)); g.lineTo(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d); } g.fill(); });
/** Take something out of the scene for good, and give its memory back. Anything shared is simply loaded again the next time it's drawn. */
function letGo(group) {
  group.removeFromParent(); group.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const k of ['map', 'normalMap', 'roughnessMap', 'alphaMap', 'emissiveMap']) if (m[k]?.isCanvasTexture) m[k].dispose(); m.dispose(); } });
}
/** Every picture the scene is wearing right now. Once a new call is set up, whatever only the last one wore leaves the graphics card: the copy in memory stays, so wearing it again only means sending it over again. */
const pictures = () => { const l = new Set(), take = (t) => t?.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture && l.add(t); scene.traverse((o) => { for (const m of [o.material].flat()) if (m) { for (const k of Object.keys(m)) take(m[k]); for (const u of Object.values(m.uniforms ?? {})) take(u?.value); } }); return l; };
const forget = (was) => { const now = pictures(); now.add(scene.environment).add(scene.background); for (const t of was) if (!now.has(t)) t.dispose(); };
function prop(id, name, group, x, z, yaw = 0, y = 0) {
  group.position.set(x, y, z); group.rotation.y = yaw; scene.add(group);
  const p = { id, name, group }; group.traverse((o) => (o.userData.prop = p)); props.push(p); return p;
}

/* ================= holds: anything that keeps your hands busy ================= */
const busyHolds = () => S.holds.filter((h) => h.hands && h.id !== 'hands');
const free = () => 2 - busyHolds().reduce((n, h) => n + h.hands, 0); // running your hands over someone never blocks another job
const dropHands = () => endHold(getHold('hands'));
let seq = 0;
/** Checks you can drop without harm. Starting something else lets go of them for you. */
const LIGHT = ['pulse', 'cap', 'digit', 'airway', 'mask', 'look', 'watch', 'bvm', 'light', 'listen', 'suction', 'blow', 'nose'];
/** Make n hands available. A head, a wound, a knot or compressions are never dropped without you saying so. */
function claim(n) {
  endHold(getHold('palms'));
  const hard = busyHolds().filter((h) => !LIGHT.includes(h.id)), left = 2 - hard.reduce((t, h) => t + h.hands, 0);
  if (left < n) { no(`${left ? 'That needs both hands. ' : ''}You’re ${hard.at(-1).short}. Press Esc to let go first.`); return false; }
  while (free() < n) endHold(busyHolds().find((h) => LIGHT.includes(h.id)));
  return true;
}
function startHold(h) {
  if (!claim(h.hands)) return false;
  if (h.id !== 'hands' && h.hands) dropHands();
  S.holds.push({ t: 0, seq: ++seq, fresh: true, ...h }); drawHolds(); return true;
}
function endHold(h) {
  if (!h || !S.holds.includes(h)) return;
  S.holds = S.holds.filter((x) => x !== h); h.end?.(); S.holds.filter((x) => x.on === h.id).forEach(endHold); drawHolds();
}
const FAST = [['F', 'Hold to speed up time']];
const getHold = (id) => S.holds.find((h) => h.id === id);
/** With something in hand that takes both hands to use, what you let go of first is the patient, not the thing. */
const goFirst = (h) => S.item && (h.hands > 1 || (h.id === 'pressure' && BOTH.test(S.item)));
function drawHolds() {
  if (S.item !== drawHolds.was) { drawHolds.was = S.item; S.itemSeq = S.item ? ++seq : 0; if (S.item && getHold('look')) return endHold(getHold('look')); } // reaching for something ends a close look
  const it = S.item && !S.holds.some((h) => h.hands > 1) ? { label: `${ITEM_NAME[S.item]} in hand`, ...(tap.on ? aside() ? { cue: ['Go', 'Go to the patient'] } : { hint: S.item === 'stethoscope' && lungsOn() ? 'Hold a finger on the chest or back to listen' : 'Tap where to use it' } : { cue: ['Click', S.item === 'pads' ? `Stick pad ${S.pads.length + 1} of 2 where the dot is` : 'Use it where the dot is'] }), endLabel: 'Put away', seq: S.holds.length && goFirst(S.holds.at(-1)) ? 0 : S.itemSeq, item: true, fresh: drawHolds.drawn !== S.itemSeq } : null; if (it) drawHolds.drawn = S.itemSeq;
  const list = [...S.holds, ...(it ? [it] : [])].sort((a, b) => a.seq - b.seq);
  if (list.length) S.intro = 0;
  if (tap.on) { ui.holds(list.length ? list : aside() && !S.ended && !S.over ? [{ label: '', cue: ['Go', 'Go to the patient'], extra: [['Turn', 'Look around']], locked: true, used: 1 }] : []); return drawKit(); }
  ui.holds(list.length ? list : S.intro ? [{ label: '', cue: ['W A S D', 'Walk'], extra: [['Mouse', 'Look around'], ['Q 1', 'Do what’s listed beside the dot']], locked: true, fresh: S.intro === 1 }] : []); if (S.intro) S.intro = 2;
  drawKit();
}

/** A long job: plays quickly on screen, costs full time on the clock. */
function task(label, play, game, hands, done) {
  if (S.task) return; const open = getHold('airway')?.how;
  if (!claim(hands)) return;
  if (hands) dropHands();
  closeMenu(); S.task = { label, play, game, hands, done: open && hands === 2 ? () => { done(); if (!S.task && !S.ended && !getHold('airway') && flat() && free() === 2 && player.kneel && reachable(regionPos('face')) && !S.maskOn) airway(open, true); } : done, f: 0 }; // you go back to holding the airway open
}

/* ================= getting to places ================= */
const regionPos = (r) => patient.worldOf(r);
function reachable(p, d = inCar() ? 1.5 : 1.12) { return Math.hypot(p.x - player.x, p.z - player.z) < d; }
function approach(p, then, off = 0.66) {
  if (inCar() && Math.abs(p.x + 0.38) < 1.1 && Math.abs(p.z) < 2.4) { // only the driver's side has an open way in
    const way = [...roundCar(player.x, player.z, world.car.doors.FL.solid), [0.92, Math.max(-0.35, Math.min(0.25, p.z))]], go = (i) => (walk = { x: way[i][0], z: way[i][1], then: i < way.length - 1 ? () => go(i + 1) : then }); player.kneel = false; focus = () => p; return go(0);
  }
  if (inCar() && p.x < -1.2 && Math.abs(p.z) < 2.4) { // the passenger's side, round the back
    const way = [...(player.x > -1 ? [...(player.x > 0.4 && player.z > -2.2 ? [[1.75, -2.8]] : []), [-2.1, -2.8]] : []), [-2.05, p.z]], go = (i) => (walk = { x: way[i][0], z: way[i][1], then: i < way.length - 1 ? () => go(i + 1) : then }); player.kneel = false; focus = () => p; return go(0);
  }
  if (tap.on && (SEATED.includes(S.pose) || UP.includes(S.pose)) && Math.hypot(p.x, p.z) < 0.9) { const to = roundThem(player, (x, z) => world.free(x, z, 0.2)); if (to) { walk = { x: to[0], z: to[1], then }; focus = () => p; return; } } // without keys to step round them, start from the front
  const side = Math.sign(player.x - 0) || 1, z = p.z, x = Math.abs(p.x) < 0.7 && Math.abs(p.z) < 1.4 ? side * Math.max(0.62, Math.abs(p.x) * (Math.sign(p.x) === side ? 1 : 0) + off * 0.75) : null;
  if (x !== null) walk = { x, z, then };
  else { const dx = player.x - p.x, dz = player.z - p.z, l = Math.hypot(dx, dz) || 1; let a = 0; const at = (q) => [p.x + ((dx * Math.cos(q) - dz * Math.sin(q)) / l) * off, p.z + ((dx * Math.sin(q) + dz * Math.cos(q)) / l) * off]; for (const q of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) if (!world.risky(...at(q))) { a = q; break; } // stand on the side that's out of danger
    walk = { x: at(a)[0], z: at(a)[1], then }; }
  focus = () => p;
}
/** Get within reach of a part, or of one spot on it (p), then do something there. */
function near(region, fn, p) {
  if (inCar() && world.car.doors.FL.open < 0.5) return no('The car door is shut.');
  dropHands();
  const at = () => p ?? regionPos(region), go = () => { if (!player.kneel && !UP.includes(S.pose)) player.kneel = true; if (!p) focus = at; fn(); };
  if (reachable(at()) && (player.kneel || UP.includes(S.pose) || busyHolds().length)) go(); else if (claim(2)) approach(at(), go);
}

/* ================= what you can do to a body part ================= */
const bare = (r) => S.exposed[r] || ['head', 'face', 'neck', 'handL', 'handR'].includes(r) || (kind(r) !== 'foot' && patient.bare(r));
const kind = (r) => r.replace(/[LR]$/, '');
const sideOf = (r) => r.at(-1);
const limb = (r) => /(upperArm|forearm|hand|thigh|knee|shin|foot)[LR]$/.test(r);

/** The spot you mean: under your hands, under the dot, or what you're looking closely at. */
function target() {
  const m = getHold('hands'); if (m) return m.touch;
  if (hover?.type === 'region') return { region: hover.region, p: hover.point.clone() };
  const h = getHold('look') ?? getHold('watch'); return h ? { region: h.region, p: h.p ?? regionPos(h.region) } : null;
}
const DO = { look, expose, cut: cutOff, under: (r, p) => S.feel?.kind !== 'under' && (getHold('hands') || claim(1)) && feel('under', r, p), rest: (r, p) => pulse(r, p), press: pressure, item: (r, p) => useItem(S.item, r, p) };
/** The artery the dot is truly on, even when the hand lies against the body and the body is what the click met first. */
function aimedArtery(p) {
  if (!p) return null; const o = camera.position, d = p.clone().sub(o), far = d.length(); d.normalize(); let best = null, w = 0.032;
  for (const at of ARTERIES) { const m = patient.mark(at), v = m.clone().sub(o), t = v.dot(d), off = v.addScaledVector(d, -t).length(); if (off < w && Math.abs(t - far) < 0.16) { w = off; best = { at, p: m, region: at.startsWith('radial') ? 'hand' + at.at(-1) : 'neck' }; } }
  return best && !patient.headwear?.covers.includes(best.region) ? best : null;
}
/** Doing a technique again stops it. */
const techOn = (id) => ({ hold: getHold('head'), tilt: getHold('airway')?.how === 'tilt' && getHold('airway'), jaw: getHold('airway')?.how === 'jaw' && getHold('airway'), watch: getHold('watch'), skin: getHold('skin'), nose: getHold('nose'), ...Object.fromEntries(['blows', 'belly', 'thrust'].map((k) => [k, getHold('blow')?.tech === k && getHold('blow')])) }[id] || null);
/** What can work on this part right now. Keys stay with their action, so a missing one leaves a gap instead of moving the rest. */
function bodyRows(r) {
  const k = kind(r), worn = !['head', 'face', 'neck', 'hand'].includes(k) && S.exposed[r] !== 'cut' && (!bare(r) || S.exposed[r]), what = worn && patient.garment(r).what;
  const names = { expose: worn && (k === 'foot' ? (S.exposed[r] ? 'Put the shoe back on' : 'Take off the shoe') : S.exposed[r] ? 'Cover it again' : EASY.includes(k) && !(child() && torso(r)) && (torso(r) ? 'Lift the shirt' : k === 'shin' ? 'Roll up the pant leg' : 'Roll up the sleeve')), cut: worn && !child() && `Cut the ${what} off`, item: S.item && (S.item === 'pads' ? `Stick pad ${S.pads.length + 1} here` : `Use the ${ITEM_NAME[S.item].toLowerCase()}`) };
  return [...techniquesFor(k).map((t) => (baby() && t[0] === 'prep' ? ['blows', 'Back blows', 'R'] : t)).map(([id, label, key]) => { const on = techOn(id); return [label, on ? () => endHold(on) : () => technique(id, r), !!on, id, key]; }), ...ACTIONS.map(([id, label, key]) => [id in names ? names[id] : label, () => act(id), false, id, key]).filter((x) => x[0]), ...gear.rows(r).map((x, i) => [...x, '89V'[i]]), ...(/head|face/.test(r) ? helmetRows() : []), ...(S.birth && /abdomen|pelvis|thigh|knee|shin/.test(r) ? [['Kneel at their feet and help with the birth', attend, false, 'hand', 'L']] : []), ...(clung(r) ? [['Get it off', getOff, false, 'pad', 'L']] : []), ...blanketRows(), ...(S.item === 'pads' && /chest|abdomen|shoulder/.test(r) && flat() ? [['Roll them and stick it on the back', () => near('chest', () => stickPad(PAD_SPOTS.at(-1)[3])), false, 'move', 'Y']] : []), ...(S.oxi && r === S.oxi ? [['Take the O₂ monitor off', () => near(r, () => gear.oxiOff()), false, 'stop', 'Y']] : []), ...(mci.on() ? [['Triage tag', openTags, false, 'flag', '0']] : [])];
}
/** What goes flat on the skin where you put it. */
const LAID = /^(gauze|dressing|abdominal|bandaid|pressure|roller|triangular|eyepad)/;
/** A hand's width from a wound is on the wound, even where the edge of an arm becomes the shoulder. */
function onWound(t, id) {
  if (id === 'rest' && t) { const a = aimedArtery(t.p); return a ? { ...t, region: a.region, p: a.p } : t; }
  const lay = id === 'item' && LAID.test(S.item ?? ''); if (!t?.p || !(lay || /^(press|look)$/.test(id))) return t;
  t.p.rest ??= patient.locate(camera.position, t.p, t.region); let best = null, d = lay ? 0.12 : 0.1;
  for (const w of wounds()) if (w.pt) { const c = w.pt.rest, q = t.p.rest, l = Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2]); if (l < d) { d = l; best = { ...t, region: w.region, p: Object.assign(patient.surfaceWorld(w.pt), { rest: c }) }; } }
  return best ?? t;
}
/** A helmet: the visor lifts, and the whole thing comes off only with two people. */
const helmetOn = () => /helmet/.test(patient.headwear?.id ?? '') && patient.headwear.covers.includes('head');
const helmetRows = () => (!helmetOn() ? [] : [...(patient.headwear.covers.includes('face') ? [['Lift the visor', () => near('face', () => { if (claim(1)) task('Lifting the visor', 0.7, 3, 1, () => { patient.takeOff('face'); sfx.click(); log('visor', 'Lifted the visor'); }); }), false, 'look', 'L']] : []), ['Ease the helmet off', helmetOff, false, 'move', 'Y']]);
function helmetOff() {
  near('head', () => { const by = helperHas('head'); if (!claim(2)) return; if (!by) say('It takes two: one holds the head, the other eases it off.', null, 'no');
    task('Easing the helmet off', by ? 5 : 3.5, by ? 25 : 12, 2, () => { const w = patient.takeOff('mouth') ?? patient.takeOff('head'); if (w?.prop) { const q = world.near(0.75 * (Math.sign(player.x) || 1), -1.05, 0.16, 0.7), g = prop('helmet', 'Helmet', w.prop, q.x, q.z, 1, world.height(q.x, q.z)); g.use = () => {}; } sfx.cloth(); log('helmet', by ? 'Eased the helmet off while the head was held' : 'Pulled the helmet off with nobody holding the head', { held: !!by }); }); });
}
/** Nothing gets past the chin bar of a full-face helmet. */
const mouthShut = () => patient.headwear?.covers.includes('mouth') && !no('The chin bar’s in the way.');
/** Something still in the skin or holding on to it: { kind } of mark, if it's on this part. */
const clung = (r) => P.mark?.region === r && bare(r) && GETOFF[P.mark.kind] && P.seen?.marks.find((m) => m.kind === P.mark.kind);
const GETOFF = {
  stinger: [['Scrape it off sideways with a card', true], ['Pinch it and pull it out', false]],
  tick: [['Grip it close to the skin and pull straight out', true], ['Twist it off', false], ['Hold a match to it', false]],
  leech: [['Slide a fingernail under each end', true], ['Pull it straight off', false], ['Pour salt on it', false]],
};
function getOff() {
  const r = P.mark.region, m = clung(r); if (!m) return;
  near(r, () => choose('Get it off', GETOFF[m.kind].map(([t, good]) => [t, 'pad', () => task('Getting it off', good ? 2.2 : 1.2, good ? 12 : 5, 2, () => { m.kind = P.mark.kind === 'stinger' ? 'sting' : 'puncture'; if (m.kind === 'puncture') m.r = 0.007; patient.setSeen(P.seen, MARKS); sfx.cloth(); ouch(r, !good); log('removed', t, { region: r, good, what: P.mark.kind }); })])));
}
function act(id) {
  if (id === 'item' && !S.item) return openBag();
  const t = onWound(target(), id); if (!t) return no('Look at the part you mean first.');
  near(t.region, () => { S.sel = t.region; DO[id](t.region, t.p); }, t.p);
}
const TECH = { skin: ['head', foreheadSkin], hold: ['head', holdHead], tilt: ['face', () => airway('tilt')], jaw: ['face', () => airway('jaw')], tap: ['shoulder', () => stim('tap')], pinch: ['shoulder', () => stim('pinch')], watch: ['chest', watchBreath], cpr: ['chest', compressions], blows: ['back', () => blow('back')], belly: ['abdomen', () => blow('belly')], thrust: ['chest', () => blow('chest')], rings: ['hand', offRings], nose: ['face', pinchNose], prep: ['chest', prepChest], sweep: ['face', sweepOut] };
function technique(id, r) { if (S.task) return; if (DIGIT[id]) return onDigit(id, r); const [at, run] = TECH[id]; if (id === 'sweep' && getHold('cpr')) endHold(getHold('cpr')); // asking for it means pausing compressions
  near(/^(shoulder|hand)$/.test(at) ? (target()?.region?.startsWith(at) ? target().region : sideNear(at)) : at, run); }
/** What you do to one finger or toe: the one under the dot, or else the middle finger or big toe. */
const DIGIT = { nail: capRefill, digit: squeezeDigit };
function onDigit(id, r) {
  const t = target(), foot = kind(r) === 'foot'; if (foot && !bare(r)) return no('The shoe’s in the way.');
  let p = t?.region === r && t.p; if (!p || !digit(r, p, true)) { p = patient.mark((foot ? 'toe' : 'nail') + sideOf(r)).clone(); p.digit = foot ? 'big toe' : 'middle finger'; p.nail = true; }
  near(r, () => { S.sel = r; if (claim(1)) DIGIT[id](r, p); }, p);
}
/** Which of the palpation regions is at a spot on the skin. */
const locate = (r, p) => { const rest = p.rest ?? patient.locate(camera.position, p, r); return { rest, ...spotAt(rest) }; };
/** One deliberate touch of a whole region, or a hand slid beneath one. Paired regions take both hands, unless one is busy. */
function feel(kind_, r, p) {
  const at = locate(r, p), under = kind_ === 'under', id = under ? spotUnder(at) : at.id, spot = id && SPOTS[id], two = free() > 1, f = { kind: kind_, region: at.region, p, t: 0, dur: under ? 1.6 : 1.5, id, side: at.side, rest: at.rest, cloth: under || bare(at.region) ? null : patient.cover(at.rest), pts: [] };
  if (id === 'ribs') f.dur = 2.4; // long enough to feel them breathe
  const mirror = (q) => patient.chartWorld([-q[0], q[1], q[2]]);
  if (under) f.pts = [{ p, side: at.side }];
  else if (spot.at) { const q = [spot.at[0] * (at.side === 'L' ? 1 : -1), ...spot.at.slice(1)]; f.pts = [{ p: patient.chartWorld(q), side: at.side }]; if (two) f.pts.push({ p: mirror(q), side: at.side === 'L' ? 'R' : 'L' }); }
  else { f.pts = [{ p, side: at.side }]; if (spot.pair && two) f.pts.push({ p: mirror(at.rest), side: at.side === 'L' ? 'R' : 'L' }); }
  if (spot?.limb && !under && along(id, at.rest) !== null) f.path = patient.topLine(r, camera.position, (q) => { const x = spotAt(q); return x.id === id && x.side === at.side ? along(id, q) : null; });
  f.keys = !id ? [] : spot.pair ? f.pts.map((x) => spotKey(id, x.side)) : [spotKey(id, at.side)];
  S.feel = f; sfx.cloth(); return f;
}
/** The rapid survey's touch: both hands over a whole area in one go, each taking its own side. It finds what's plain; the rest takes the slower exam. */
function feelArea(r, p) {
  const at = locate(r, p), key = areaOf(at), of = AREAS[key]?.of; if (!of || of.length < 2) { const f = feel('press', r, p); f.quick = true; f.area = key; return f; }
  return feelOver(at, p, areaKeys(key), { quick: true, area: key });
}
/** The careful touch. The head is felt in a few larger parts, everything else one small region at a time. */
function feelPart(r, p) { const at = locate(r, p), part = partOfHead(at.id); return part ? feelOver(at, p, partKeys(part), { part }) : feel('press', r, p); }
/** Both hands moving over several small regions in one go. all: their keys. */
function feelOver(at, p, all, more) {
  const two = free() > 1, f = { kind: 'press', ...more, region: at.region, p, t: 0, dur: two ? 1.9 : 2.8, id: all[0] in SPOTS ? all[0] : all[0].slice(0, -1), side: at.side, rest: at.rest, cloth: bare(at.region) ? null : patient.cover(at.rest), pts: [], keys: all };
  const sideOfKey = (k) => (k in MIDDLE ? (SPOTS[k].at ? 0 : Math.sign(MIDDLE[k][0])) : k.endsWith('L') ? 1 : -1), spotOf = (k) => (k in SPOTS ? k : k.slice(0, -1)), where = (k, s) => { const m = MIDDLE[spotOf(k)], x = k in SPOTS ? (SPOTS[k].at ? m[0] * (s || (at.side === 'L' ? 1 : -1)) : m[0]) : m[0] * sideOfKey(k); return patient.chartWorld([x, m[1], m[2]]); };
  for (const s of two ? [1, -1] : [0]) { const mine = all.filter((k) => !s || !sideOfKey(k) || sideOfKey(k) === s), best = mine.reduce((a, k) => (strength(signsAt(f, k)) > strength(signsAt(f, a)) ? k : a), mine.find((k) => sideOfKey(k)) ?? mine[0]); f.pts.push({ side: s > 0 ? 'L' : s ? 'R' : at.side, key: best, route: mine.map((k) => where(k, s)), p: where(mine[0], s) }); }
  S.feel = f; sfx.cloth(); return f;
}
/** Which touch a click is. It starts quick, and turns careful by itself once the whole body has been felt. Tab changes it at any time. */
function setTouch(how, asked) { S.touch = how; if (asked) S.touchSet = true; opt = null; drawKit(); }
function palpate(r, p) {
  if (S.feel?.t < 0.45 || S.feel?.kind === 'under' || (!getHold('hands') && !claim(1))) return;
  digit(r, p); const f = S.touch === 'quick' ? feelArea(r, p) : feelPart(r, p); felt(f.region, f); S.felt = { region: r, p, t: S.t };
}
/** What this hand can make out here, or null. Thick clothing hides all but the worst. */
const signsAt = (f, key) => { const w = through(P.tissue[key], f.cloth?.thick), t = f.quick ? plain(w) : w; return t && { ...t, guard: guards(t, P.loc) }; };
/** The moment a hand meets something: its sound, and what it does to them. */
function meets(f) {
  const found = f.keys.map((k) => signsAt(f, k)).filter(Boolean), any = (p) => found.some((x) => x[p]), bleeds = wounds().find((w) => feltAt(w.pt.rest).some((k) => f.keys.includes(k)));
  if (bleeds?.spread > 0) bloody();
  if (any('rough')) sfx.grind(); if (any('loose')) sfx.clunk(); if (any('air')) sfx.crackle();
  if (any('sore') || bleeds) hurtAgain(f.keys, bleeds ? bleeds.region : f.region);
}
/** Pressing the same broken place again hurts more each time. A loose pelvis also bleeds more inside. */
function hurtAgain(keys, region) {
  const t = P.tissue[keys.find((k) => P.tissue[k]?.sore)], pelvis = keys.some((k) => /^pelvis/.test(k)), n = pelvis ? (P.pelvisPressed = (P.pelvisPressed ?? 0) + 1) : t ? (t.pressed = (t.pressed ?? 0) + 1) : 1;
  ouch(region, true, n);
  if (n > 1 && pelvis && t?.loose) { P.volume -= 180; log('pelvisAgain', 'Pressed on the pelvis again', { region: 'pelvis' }); } // the debrief can judge it; the game says nothing
}
function tickFeel(dt) {
  const f = S.feel; if (!f) return; const was = f.t; f.t += dt;
  if (f.path) { const u = Math.min(1, f.t / f.dur) * (f.path.length - 1), k = Math.min(f.path.length - 2, Math.floor(u)); if (f.path.length > 1) f.pts[0].p = f.path[k].clone().lerp(f.path[k + 1], u - k); }
  for (const x of f.pts) if (x.route?.length > 1) { const u = Math.min(1, f.t / f.dur) * (x.route.length - 1), k = Math.min(x.route.length - 2, Math.floor(u)), e = u - k; x.p = x.route[k].clone().lerp(x.route[k + 1], e * e * (3 - 2 * e)); }
  const u = f.path && P.tissue[f.keys[0]]?.u, at = u != null ? Math.max(0.2, Math.min(0.85, u)) * f.dur : 0.4; // along a limb, when your hands reach it
  if (was < at && f.t >= at) { if (f.kind === 'under') slideUnder(f); else meets(f); }
  if (f.t >= f.dur) S.feel = null;
}
/* The close-up of what your fingers are on. Paired regions show one slice for each hand, in the order your hands are. */
/** The patient's skin colour right now. Going pale takes the red and yellow out of every skin tone: light skin turns white, dark skin turns grey. */
function skinNow(s) {
  const c = patient.skinColor.clone(), l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, up = 1 + 0.3 * s.pale; c.lerp(new THREE.Color(l * 1.05 * up, l * 1.01 * up, l * 0.93 * up), 0.8 * s.pale);
  c.lerp(new THREE.Color(l * 0.85, l * 0.88, l * 1.2), 0.45 * s.cyan); c.lerp(new THREE.Color(c.r * 1.14, c.g * 0.72, c.b * 0.68), 0.7 * s.flush * (1 - s.pale)); return '#' + c.getHexString();
}
/** Two presses in one spot, or a steady one as your hands run down a limb. */
const pressing_ = (f) => { const k = f.t / f.dur; return f.path ? Math.min(1, k * 9, (1 - k) * 9) * (0.72 + 0.28 * Math.sin(k * 40)) : Math.sin(Math.PI * 2 * k) ** 2; };
const [CW, CH_] = SIZE; let closeFade = 0;
function drawClose(dt) {
  const f = S.feel, box = $('close'), on = getHold('skin') ?? getHold('pulse'), rest = !f && on && (on.id === 'skin' || bare(on.region)) && !P.dressings[on.region]?.wrap ? on : null, show = rest || (f?.id && f.t < f.dur);
  closeFade = Math.max(0, Math.min(1, closeFade + (show ? dt * 9 : -dt * 5))); box.hidden = closeFade <= 0; box.style.opacity = closeFade; if (!show) return;
  if (rest) { const cv = $('closeup'), dpr = 2; if (cv.width !== CW * dpr) { cv.width = CW * dpr; cv.height = CH_ * dpr; cv.style.width = CW + 'px'; } const g = cv.getContext('2d'), s = signs(P); g.setTransform(dpr, 0, 0, dpr, 0, 0); return drawSkin(g, { skin: skinNow(s), glove: '#' + handMesh[0].userData.skin.color.getHexString(), wet: s.wet, warmth: s.warmth, time: rest.secs }); }
  const right = new V3(Math.cos(player.yaw), 0, -Math.sin(player.yaw)), pts = SPOTS[f.id].pair || f.pts[0].route ? [...f.pts].sort((a, b) => a.p.dot(right) - b.p.dot(right)) : f.pts.slice(0, 1);
  const cv = $('closeup'), dpr = 2, w = CW * pts.length + 6 * (pts.length - 1); if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = CH_ * dpr; cv.style.width = w + 'px'; }
  const g = cv.getContext('2d'), k = f.t / f.dur, s = signs(P), hex = (c) => '#' + c.getHexString(), cloth = f.cloth;
  const skin = hex(patient.skinColor.clone().lerp(new THREE.Color('#cfc4b8'), s.pale * 0.45)), glove = hex(handMesh[0].userData.skin.color);
  pts.forEach((x, i) => { g.setTransform(dpr, 0, 0, dpr, (CW + 6) * i * dpr, 0); const key = x.key ?? f.keys[f.pts.indexOf(x)] ?? f.keys[0], h = signsAt(f, key), slide = f.path ? k * 300 : 0, seen = h?.dev ? { ...h, dev: h.dev * (right.dot(patient.mark('earL').sub(patient.mark('earR'))) < 0 ? -1 : 1) } : h; // left and right as you face them
    g.save(); g.beginPath(); g.rect(0, 0, CW, CH_); g.clip(); drawCloseup(g, { tissue: SPOTS[x.key ? (x.key in SPOTS ? x.key : x.key.slice(0, -1)) : f.id].tissue, press: pressing_(f), time: k, breath: patient.breath, skin, glove, cloth: cloth && hex(cloth.color), thick: cloth?.thick, slide, signs: seen, x: CW / 2 + (h?.u == null || !f.path ? 0 : (h.u - k) * 300) }); g.restore(); });
}
/** G: lift your hands and look at the palms. */
function palms() {
  if (getHold('palms')) return endHold(getHold('palms')); if (S.task) return;
  if (ui.active) hidePanels(); dropHands(); if (!claim(1)) return;
  startHold({ id: 'palms', hands: 0, short: '', label: 'Looking at your hands', endLabel: 'Lower them' }); log('palms', `Checked your ${S.gloves ? 'gloves' : 'hands'} for blood`);
}
function cutOff(r) {
  if (S.exposed[r] === 'cut' || (bare(r) && !S.exposed[r])) return no('There’s no clothing to cut here.');
  if (child()) return dressedStill(r) || no('You can roll that up instead.');
  const { what } = patient.garment(r), fetch = S.item === 'shears' ? 0 : 6;
  task(`Cutting the ${what} off`, 2.4, (/leg|shoe/.test(what) ? 12 : 20) + fetch, 2, () => { const c = patient.cut(r); c.regions.forEach((x) => (S.exposed[x] = 'cut')); sfx.snip(); sfx.cloth(); log('expose', `Cut off the ${c.what}`, { region: r, regions: c.regions }); });
}

/* ================= options on screen ================= */
/** Someone free to take over what your hands are doing. */
function takeOver(type) {
  if (npcs.some((x) => x.job?.type === (type === 'head' ? 'head' : 'press') && !x.at)) return no('They’re on their way. Keep holding until they’re in place.');
  const n = partner && !partner.job ? partner : npcs.find((x) => !x.job), t_ = type === 'head' ? 'Come and hold the head for me. Watch my hands.' : 'Come and press here for me, firmly. Don’t let go.'; if (!n && partner) { say(t_, 'You'); return after(() => order(type), 1500); } if (!n) return no('Nobody is free to help.');
  say(t_, 'You');
  const at = getHold('pressure')?.region; after(() => (type === 'head' ? headJob(n, true) : (npcSay(n, 'Okay, I’ve got it.'), give(n, { type: 'press', region: at, take: 'pressure' }))), 1500);
}
/** What you can do from what you're already doing. Everything possible is listed; nothing says what's right. */
function nextOptions() {
  const h = S.holds.at(-1), has = getHold, look_ = has('look')?.what, jaw = has('airway');
  if (!h || h.id === 'tie' || /^(palms|cuff|light|suction|listen)$/.test(h.id)) return [];
  if (h.id === 'cpr') return [['Look in the mouth', mouth, look_ === 'mouth', 'mouth'], ...(S.aed ? [['Open the AED', openAED, false, 'aed']] : [])];
  if (h.id === 'birth') return BIRTH.choices(S.birth).map(([id, label, key]) => [label, () => birthDo(id), id === S.birth.voice || (id === 'hand' && S.birth.hand), /^“/.test(label) ? 'talk' : id === 'look' || id === 'listen' ? 'look' : id === 'cpr' ? 'cpr' : 'hand', ...(key ? [key] : [])]);
  if (h.id === 'newborn') return [['Look and listen for breathing', () => { birthDo('listen'); }, false, 'look']];
  if (h.id === 'blow') return ['blows', 'belly', 'thrust'].map((k, i) => { const t = TECHNIQUES.find((x) => x[0] === k); return [t[1], h.tech === k ? () => endHold(h) : () => technique(k), h.tech === k, k, 'QEZ'[i]]; });
  if (h.id === 'inject' || h.id === 'puffer') return [];
  if (look_ === 'mouth') return [['Sweep out what you can see', () => technique('sweep'), false, 'sweep', 'V'], ['Look away', () => endHold(has('look')), false, 'look']];
  const top = has('head') || jaw || has('mask') || has('bvm');
  const opt_ = (label, id, on, run, ic, key) => [label, on ? () => endHold(has(id)) : run, !!on, ic, key];
  if (top) {
    const a = [], neck = !!has('pulse')?.neck;
    if (!has('head')) a.push(opt_('Tilt the head, lift the chin', 'airway', jaw?.how === 'tilt', () => airway('tilt'), 'tilt', 'E'));
    a.push(opt_('Jaw thrust', 'airway', jaw?.how === 'jaw', () => airway('jaw'), 'jaw', 'R'), opt_('Look in the mouth', 'look', look_ === 'mouth', mouth, 'mouth'), opt_('Watch the chest', 'watch', has('watch'), watchBreath, 'watch'),
      opt_('Feel the neck pulse', 'pulse', neck, () => pulse('neck'), 'pulse'), opt_('Feel the forehead', 'skin', has('skin'), foreheadSkin, 'skin', 'Z'), opt_('Check the pupils', 'look', look_ === 'pupils', pupils, 'pupils'));
    a.push(has('head') ? ['Ask someone to take over', () => takeOver('head'), false, 'over'] : ['Start compressions', compressions, false, 'cpr']); return a;
  }
  if (h.id === 'nose') return [];
  if (h.id === 'pressure') return [['Get something from the bag', () => openBag(), false, 'bag'], ['Look closely', () => look(h.region, h.p), false, 'look'], ['Ask someone to take over', () => takeOver('press'), false, 'over']];
  const t = /^(hands|look|watch)$/.test(h.id) && target(), eyes = h.id === 'look' && (look_ === 'pupils' || /head|face/.test(h.region)) ? [['Check the pupils', look_ === 'pupils' ? () => endHold(h) : pupils, look_ === 'pupils', 'pupils', 'V']] : []; return [...eyes, ...(t ? bodyRows(t.region).filter((x) => !eyes.length || x[4] !== 'V') : [])];
}
/** Is this part covered by what your hands are doing already? Then its own prompt has the options. */
function mine(r) {
  const h = S.holds.at(-1); if (!h) return false;
  if (S.holds.some((x) => /head|cpr|tie|blow|inject|puffer|light|suction|listen/.test(x.id))) return true;
  return (h.id === 'pressure' && h.region === r) || (/airway|mask|bvm/.test(h.id) && /head|face|neck|chest/.test(r));
}
/** What's offered for the thing under the dot. rows: [label, run, on, icon]. keys: [key, what it does]. */
function optionsAt(t) {
  const aloud = talkMode() !== 'list', talk_ = ['T', 'Talk to them'];
  if (t.npc?.partner) return { title: t.name, rows: [], keys: [['Click', 'Give an order'], ...(aloud ? [talk_] : [])] };
  if (t.type === 'npc') { if (aloud) return { title: t.name, rows: [], keys: [talk_] }; const pick = [['Call 911', 'phone'], ['Find an AED', 'aed'], ['Did you see', 'talk'], ['What’s your name', 'id']], all = npcRows(t.npc); return { title: t.name, rows: pick.map(([p, ic]) => { const x = all.find((x) => x.label.startsWith(p)); return [x.label, x.run, false, ic]; }), keys: [['Click', 'More to say']] }; }
  if (t.type === 'cas') return { title: t.name, rows: [], keys: [['Click', 'Go to them']] };
  if (t.type === 'prop') return { title: t.name, rows: [], keys: t.prop.post ? [['Click', S.walked ? 'Take it' : 'Take or leave it']] : t.prop.wall ? [['Click', 'Take the AED']] : [['Click', t.prop.use ? 'Use it' : t.prop.kit || /bag|aed/.test(t.prop.id) ? 'Open it' : 'Pick it up']] };
  if (!player.kneel && !(UP.includes(S.pose) && reachable(regionPos(t.region)))) { const kneel = ['Click', UP.includes(S.pose) ? 'Go to them' : 'Kneel beside them'], say_ = (id) => { const l = TALK[0].lines.find((x) => x.id === id); return [`“${l.t}”`, () => speakLine(l), false, 'talk']; }; return { title: 'Patient', rows: aloud ? [] : ['dontmove', 'identify', 'voice'].map(say_), keys: aloud ? [kneel, talk_] : [kneel] }; }
  if (tap.on) { const rows = bodyRows(t.region), i = rows.findIndex((x) => x[3] === 'item'); if (i > 0) rows.unshift(...rows.splice(i, 1)); return { title: t.name, rows, lead: i >= 0, keys: [['Click', S.touch === 'quick' ? 'Feel quickly' : 'Feel carefully']] }; } // what you're holding comes first
  if (S.item) { const rows = bodyRows(t.region); return { title: t.name, rows: LAID.test(S.item) || S.item === 'pads' ? rows.filter((x) => /^(item|press|expose|cut|prep)$/.test(x[3]) || /^(Roll them|Lift the|Lay the blanket)/.test(x[0])) : rows, keys: [['Click', 'Use it here']] }; } // a short list, so you can see where it's going
  return { title: t.name, rows: bodyRows(t.region), keys: [['Click', S.touch === 'quick' ? 'Feel quickly' : 'Palpate']] };
}
let opt = null, optWait = 0;
/** One place for everything you can do: the thing under the dot, or else whatever your hands are already doing. */
function tickOptions(t, dt) {
  const h = S.holds.at(-1), still = S.task || ui.active || walk || (drag?.moved && !tap.on) || getHold('palms') || getHold('tie') || getHold('cuff');
  if (still) t = null; const own = !still && h && (!t || getHold('hands') || (t.type !== 'npc' && S.holds.some((x) => /^(cpr|blow|inject|puffer|birth|newborn)$/.test(x.id) || /^(mask|bvm|light|suction|listen)$/.test(x.id) || x.id === 'look' || x.id === 'watch')) || (t.type === 'region' && mine(t.region)));
  if (own && tap.phone && S.item && !pin && /^(pressure|airway|head)$/.test(h.id)) { if (opt) { opt = null; ui.options(null); } return; } // on a phone, room to see where the thing in your hand goes
  if (own) t = null;
  const id = own ? 'hold' + h.seq : t && (t.npc?.id ?? t.prop?.id ?? (t.type === 'cas' ? 'cas' + t.cas : t.region)), key = id && `${id}|` + [S.item, S.touch, player.kneel, JSON.stringify(S.exposed), S.holds.map((x) => x.id + (x.how ?? '') + (x.what ?? '')), t?.npc?.job?.type, t?.npc?.known, !!S.aed, S.birth && own && `${S.birth.voice}${S.birth.hand}${BIRTH.choices(S.birth).length}${!!S.birth.baby}`, own && getHold('hands') ? hover?.name : own && tap.on && S.item ? pin?.region : t?.name].join();
  if (key !== (opt?.key ?? null)) { optWait += dt; if (optWait > (key ? (opt?.id === id ? 0 : 0.09) : still ? 0 : 0.3)) {
    if (own) { const use = tap.on && pin && S.item && bodyRows(pin.region).find((x) => x[3] === 'item'), rows = [...(use ? [use] : []), ...nextOptions()], at = getHold('hands')?.touch?.region ?? (/^(look|watch)$/.test(h.id) ? h.region : null); opt = { key, id, rows, title: at ? (getHold('hands') && hover?.type === 'region' && hover.name) || REGION_NAME[at] : h.label, keys: [], lead: !!use, none: !rows.length, far: /^(look|watch)$/.test(h.id) || !!getHold('look') }; } else opt = t ? { ...optionsAt(t), key, id, npc: t.type === 'npc' && talkMode() === 'list' } : null;
    optWait = 0; } } else optWait = 0;
  if (opt) { opt.dim = !!S.feel && !getHold('hands'); opt.pinned = !!pin; } ui.options(opt?.none ? null : opt, mouse);
}
/** By its place in the list, or by its key. */
function pickOption(i, key) {
  if (S.task || ui.active) return false; const o = key ? ui.keyed(opt?.rows ?? []).find((x) => x[4] === key) : opt?.rows[i]; if (!o) return false;
  if (S.intro) { S.intro = 0; drawHolds(); } if (opt.npc) S.talkTo = opt.id; opt = null; o[1](); return true;
}
function closeMenu() { if (S.panel === 'PICK') hidePanels(); S.sel = null; }

/* ---------- examining ---------- */
/** Every wound and every injury. P.wound and P.injury are the main ones. */
const wounds = () => (P.wound ? [P.wound, ...(P.cuts ?? [])] : P.cuts ?? []), injuries = () => (P.injury ? [P.injury, ...(P.breaks ?? [])] : P.breaks ?? []);
const woundAt = (r) => wounds().find((w) => w.region === r), wounded = (r) => !!woundAt(r);
const hurt = (r) => injuries().some((i) => i.region === r);
const rand = (a) => a[Math.floor(Math.random() * a.length)];
/** Zoom in until you look away. What there is to see is on the body, never in words. */
function gaze(what, region, label, f, at, each, p) {
  endHold(getHold('watch')); endHold(getHold('look')); focus = at;
  startHold({ id: 'look', what, p, slim: true, hands: 0, short: '', label, region, endLabel: 'Look away', update() { zoom = { until: S.t + 0.5, f }; each?.(); }, end() { zoom = null; } });
}
/** Which eye, or the mouth: the dot decides what you're looking into. */
function look(r, p) {
  if (p && r === 'face') {
    const e = patient.mark('eyes'), x = patient.mark('earL').sub(patient.mark('earR')).normalize().multiplyScalar(0.032), d = (q) => q.distanceTo(p);
    const at = nearest([['eyes', d(e.clone().add(x))], ['eyes', d(e.clone().sub(x))], ['mouth', d(patient.mark('mouth'))]], 0.027);
    if (at) { log('look', 'Looked at the face and mouth', { region: r }); return at === 'eyes' ? pupils() : mouth(); }
  }
  if (p && /head|face/.test(r)) {
    const at = nearest([['left ear', patient.chartWorld([0.078, 1.527, 0.047]).distanceTo(p)], ['right ear', patient.chartWorld([-0.078, 1.527, 0.047]).distanceTo(p)], ['nose', patient.chartWorld([0, 1.505, 0.162]).distanceTo(p)]], 0.036) ?? { behindEars: `${locate(r, p).side === 'L' ? 'left' : 'right'} ear`, nasal: 'nose' }[locate(r, p).id];
    if (at) { gaze('part', r, `Looking in the ${at}`, 12, () => p, null, p); return log('look', `Looked in the ${at}`, { region: r, at }); }
  }
  if (p && patient.plate?.visible && patient.plate.getWorldPosition(new V3()).distanceTo(p) < 0.075) {
    const pl = patient.plate; gaze('tag', r, 'Looking at the bracelet', 7, () => pl.getWorldPosition(new V3()), () => pl.quaternion.slerp(pl.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(camera.quaternion), 0.2), p); return log('look', 'Looked at the bracelet', { region: r, tag: true }); // you turn it to face you
  }
  if (patient.plate) patient.plate.quaternion.copy(patient.plate.userData.rest);
  gaze('part', r, `Looking at the ${REGION_NAME[r].toLowerCase()}`, /head|face|neck/.test(r) ? 22 : 30, () => p ?? regionPos(r), null, p); log('look', `Looked at the ${REGION_NAME[r].toLowerCase()}`, { region: r });
}

/** Hands-on mode: your hands follow the pointer over the body. */
function startHands(r) {
  if (!claim(1)) return;
  const go = () => {
    if (S.item) putAway(); hidePanels();
    startHold({ id: 'hands', hands: free(), short: 'on the patient', label: 'Hands on', slim: true, endLabel: 'Stop', cue: ['Click', 'Palpate'],
      contact: null, secs: 0, sore: 0,
      update(dt) {
        this.sore = Math.max(0, this.sore - dt);
        if (S.feel) return;
        const h = hover?.type === 'region' && !drag?.moved ? hover : null, ok = h && reachable(h.point, 0.95 + 0.13);
        this.touch = ok ? { p: h.point.clone(), region: h.region } : null;
        const at = this.touch?.region ?? null; if (at !== this.contact) { this.contact = at; this.secs = 0; if (at) sfx.cloth(); return; }
        if (!at) return;
        const was = this.secs; this.secs += dt; meet(this.touch.p, at, 0.085, false);
        if (was < 0.35 && this.secs >= 0.35) felt(at);
      },
      end() { wash.material.opacity = 0; } });
  };
  if (r) return near(r, go); if (player.kneel && reachable(regionPos('chest'), 1.7)) return go(); near('chest', go);
}
/** f: a deliberate touch, which reaches known regions. Sweeping past only counts toward the body part. */
function felt(r, f) {
  S.felt = null; log('feel', `Felt the ${f ? (f.quick ? areaName(f.area) : f.part ? HEAD_PARTS[f.part].name : spotName(f.id, f.side)).replace(/^[A-Z](?!-)/, (c) => c.toLowerCase()) : REGION_NAME[r].toLowerCase()}`, { region: r, ...(f?.quick ? { area: f.area, ...(f.area === 'pelvis' && { spots: f.keys }) } : { spots: f?.keys }) }); // pressing the pelvis once is enough
  if (S.touch === 'quick' && !S.touchSet && !rapidLeft(S.events).length) { setTouch('careful'); no('You’ve felt the whole body once. From now on, each click feels one smaller part.'); }
}
/** Your hands met the body at p: leave blood on them, and hurt the patient, if there's a reason to. */
function meet(p, region, d, firm) {
  const over = (x) => patient.surfaceWorld(x.pt).distanceTo(p) < d; if (wounds().some((w) => w.spread > 0 && over(w))) bloody();
  const sore = [...injuries(), ...wounds()].find(over), h = getHold('hands');
  if (sore && !(h?.sore > 0)) { if (h) h.sore = 3; if (injuries().includes(sore) && obvious(P.tissue[feltAt(sore.pt.rest)[0]]) && P.tissue[feltAt(sore.pt.rest)[0]].rough) sfx.grind(); ouch(region, firm); }
}
const bloody = () => { S.blood = S.blood.map((b, i) => Math.min(0.78, Math.max(b + 0.004, 0.5 + 0.1 * i))); };
function slideUnder(f) {
  const trunk = !f.id, on = (x) => x && (trunk ? x.region === 'back' : feltAt(x.pt.rest).some((k) => f.keys.includes(k))); // the weight on a back keeps you from feeling along it, so that takes a log roll
  if (trunk) log('under', `Slid a hand under the ${REGION_NAME[f.region].toLowerCase()}`, { region: f.region }); else felt(f.region, f);
  if (!trunk) return meets(f); if (wounds().some(on)) bloody(); if ([...injuries(), ...wounds()].some(on)) ouch('back', false);
}
/** A pain reaction, as far as they're able to give one. */
function ouch(region, firm, times = 1) {
  if (P.loc === 'U' || P.arrest || (P.loc === 'P' && !firm)) return;
  patient.flinch(region); sfx.gasp(); stir(P, 0.45);
  if (alert()) patientSays(rand(times > 2 ? ['Stop! Please, stop doing that!', 'No, no, don’t touch it!'] : times > 1 ? ['Aah! That’s worse!', 'Ow! Please, not again.'] : ['Ow!', 'Ah! That hurts.', 'Ow, ow. Careful!'])); else { patient.lidHold = S.t + 1.2; say('Unhh…', 'Patient'); }
}
const EASY = ['abdomen', 'back', 'forearm', 'shin'];
/** Children stay dressed. Only a sleeve, a pant leg, a glove or a shoe ever moves. */
const baby = () => !!patient && isBaby(patient.person.age), child = () => !!patient?.minor, small = () => child() && smallChest(S.sit?.age), dressedStill = (r) => { if (!child() || !patient.garment(r).refused) return false; no('Leave their clothes on. You can check through them.'); return true; };
function expose(r) {
  if (bare(r) && !S.exposed[r]) return no('There’s no clothing here.');
  if (S.exposed[r] === 'cut') return no('You’ve cut that. It won’t go back.');
  if (S.exposed[r]) return setExposed(r, false);
  if (dressedStill(r)) return;
  if (kind(r) === 'foot') return task('Taking off the shoe', 2, 8, 2, () => { setExposed(r, 'moved'); log('expose', 'Took off a shoe', { region: r }); });
  if (!EASY.includes(kind(r))) return no('It won’t move far enough. You’d have to cut it.');
  task(torso(r) ? 'Lifting the shirt' : kind(r) === 'shin' ? 'Rolling up the pant leg' : 'Rolling up the sleeve', 1.5, 6, 2, () => { sfx.cloth(); setExposed(r, 'moved'); log('expose', `Moved clothing off the ${REGION_NAME[r].toLowerCase()}`, { region: r }); });
}
function setExposed(r, how) { if (patient.setExposed(r, how) === false && how) return false; S.exposed[r] = how; sfx.cloth(); return true; }

const ARTERIES = ['carotidL', 'carotidR', 'radialL', 'radialR'], BRACHIAL = ['brachialL', 'brachialR']; // in an infant, the one to use is inside the upper arm
/** Rest your fingers on a spot. You feel a beat only if there's an artery under them, and nothing tells you if there isn't. */
function pulse(r, p, at = p ? /upperArm/.test(r) && baby() ? 'brachial' + r.at(-1) : nearest((baby() ? BRACHIAL.concat(ARTERIES) : ARTERIES).map((a) => [a, patient.mark(a).distanceTo(p) * (a.startsWith('radial') ? 0.48 : 1)]), 0.05) /* fingers wrap around a wrist */ : sideNear('carotid')) {
  const radial = !!at?.startsWith('radial'), neck = !!at?.startsWith('carotid'), where = REGION_NAME[r].toLowerCase(), on = !neck ? null : getHold('head') ? 'head' : getHold('airway')?.how === 'jaw' ? 'airway' : null; endHold(getHold('pulse')); endHold(getHold('cap'));
  p ??= patient.mark(at); digit(r, p);
  startHold({ id: 'pulse', on, neck, p, hands: on ? 0 : 1, short: `resting on the ${where}`, label: `Fingers resting on the ${where}`, region: r, phase: 0.6, secs: 0, html: '<div class="beat" id="beat"></div>',
    place: () => on ? [] : [{ p: at ? patient.mark(at) : p, tip: true }],
    update(dt) {
      this.secs += dt;
      const s = signs(P); if (!at || !(radial ? s.radial && chokeAt(P, 'hand' + sideOf(at)) < 0.7 : s.carotid)) return;
      this.phase += (P.hr / 60) * dt * (P.irregular ? 0.6 + Math.sin(this.secs * 2.7) * 0.35 + 0.35 : 1 + 0.035 * Math.sin(bPhase * Math.PI * 2)); // a little faster on each breath in
      if (this.phase >= 1) { this.phase -= 1; sfx.pulse(s.strength * (radial ? 0.75 : 1)); const b = $('beat'); if (b) { b.classList.add('on'); after(() => $('beat')?.classList.remove('on'), 130); } }
    },
    end() { log(at ? 'pulse' : 'touch', `Rested your fingers on the ${where} for ${Math.round(this.secs)} seconds`, { secs: this.secs, region: r, artery: at ?? null }); if (bare(r) && this.secs >= 1.5) log('skin', `Felt the skin on the ${where}`, { secs: this.secs, region: r }); } });
}
/** Colour, moisture and temperature, on the forehead, where it's quickest to judge. What it means is up to you. */
function foreheadSkin() {
  if (getHold('skin')) return; const on = ['head', 'airway', 'mask'].find(getHold) ?? null; endHold(getHold('pulse')); endHold(getHold('cap')); const at = () => patient.mark('forehead');
  startHold({ id: 'skin', on, hands: on ? 0 : 1, p: at(), region: 'head', short: 'feeling the forehead', label: 'Feeling the forehead', secs: 0, place: () => (on ? [] : [{ p: at(), tip: true }]),
    update(dt) { this.secs += dt; this.p = at(); }, end() { log('skin', `Felt the forehead for ${Math.max(1, Math.round(this.secs))} seconds`, { secs: this.secs, region: 'head' }); } });
}
function watchBreath() {
  if (getHold('watch')) return; endHold(getHold('look')); focus = () => regionPos('chest');
  startHold({ id: 'watch', slim: true, hands: 0, short: '', label: 'Watching the chest', region: 'chest', secs: 0, endLabel: 'Look away',
    update(dt) { this.secs += dt; zoom = { until: S.t + 0.5, f: 42 }; },
    end() { log('breathing', `Watched the breathing for ${Math.round(this.secs)} seconds`, { secs: this.secs }); } });
}
const FINGER = { thumb: 'thumb', index: 'index finger', middle: 'middle finger', ring: 'ring finger', pinky: 'little finger' };
/** How far a point is from the line between your eyes and p. */
const offLine = (m, p) => { const o = camera.position, d = p.clone().sub(o).normalize(), v = m.clone().sub(o); return v.addScaledVector(d, -v.dot(d)).length(); };
/** The finger or toe you're pointing at on a hand or foot, by name, or null. tip: only the part near the nail. Remembered, because you may look away. */
function digit(r, p, tip) {
  if (p.digit === undefined) { p.digit = null; p.nail = false;
    const s = sideOf(r), k = kind(r);
    if (k === 'foot') { const d = patient.mark('toe' + s).distanceTo(p); p.digit = d < 0.048 ? 'big toe' : d < 0.09 ? 'little toes, I think' : null; p.nail = !!p.digit; }
    if (k === 'hand') { const [b, n] = patient.boneAt(camera.position, p)?.split('_') ?? []; p.digit = FINGER[b] ?? null; p.nail = !!p.digit && n !== '01'; if (!p.nail && offLine(patient.mark('nail' + s), p) < 0.032) { p.digit = 'middle finger'; p.nail = true; } } // fingertips are small, so near enough counts
  }
  return tip && !p.nail ? null : p.digit;
}
/** Blanch a nail, let go, and judge how fast the colour comes back. */
function capRefill(r, p) {
  const foot = kind(r) === 'foot';
  endHold(getHold('pulse')); $('inset').hidden = false;
  startHold({ id: 'cap', p, hands: 1, short: 'on a nail bed', label: foot ? 'Pressing a toenail' : 'Pressing a fingernail', region: r, keys: [['Space', 'Hold to press, let go to check']], v: 0, down: false, pressed: false,
    place: () => [{ p, tip: true }],
    key(d) { this.down = d; if (d) this.pressed = true; },
    update(dt) {
      const full = signs(P).capRefill + chokeAt(P, r) * 6;
      this.v = this.down ? Math.min(1, this.v + dt * 6) : Math.max(0, this.v - dt / full);
      const pale = signs(P).pale, c = new THREE.Color('#e9a08d').lerp(new THREE.Color('#d8c3b4'), pale * 0.6).lerp(new THREE.Color('#fbf3ea'), this.v);
      $('nail').style.fill = '#' + c.getHexString(); $('fing').style.fill = '#' + patient.skinColor.clone().lerp(new THREE.Color('#b9a99c'), pale * 0.5).getHexString();
    },
    end() { $('inset').hidden = true; if (this.pressed) log('csm', `Checked circulation in the ${REGION_NAME[r].toLowerCase()}`, { region: r, what: 'flow' }); } });
}
/** Squeeze one finger or toe and ask which it is. They name the one you're really on, or tell you they can't. */
function squeezeDigit(r, p) {
  const what = kind(r) === 'foot' ? 'toe' : 'finger', t = `Without looking, which ${what} am I squeezing?`; endHold(getHold('digit'));
  startHold({ id: 'digit', p, hands: 1, short: `squeezing a ${what}`, label: `Squeezing a ${what}`, region: r, secs: 0, place: () => [{ p, tip: true }], update(dt) { this.secs += dt; if (this.secs > 3) endHold(this); } });
  const c = contact(); say(t, 'You'); log('csm', `Squeezed a ${what} on the ${REGION_NAME[r].toLowerCase()} and asked which one`, { region: r, what: 'feel' });
  after(() => {
    if (P.loc === 'U' || P.arrest || c.numb && !alert()) return;
    if (alert() && !mute() && !(S.sit?.age < 3)) return patientSays(whichDigit(what, c)); if (c.numb) return;
    patient.gesture(what === 'toe' ? 'wiggleToes' : 'wiggleFingers', [+/L$/.test(r), +/R$/.test(r)], 0.9); if (P.loc === 'V') { patient.lidHold = S.t + 2.4; say('Mmh…', 'Patient'); } // no answer, but they pull away
  }, 1300);
}
/** What the patient can feel you touching right now. */
function contact() {
  const h = S.holds.findLast((x) => /pulse|cap|pressure|digit/.test(x.id) && x.p), f = h ?? S.feel ?? (S.felt && S.t - S.felt.t < 8 ? S.felt : null); if (!f) return null;
  return { region: f.region, part: kind(f.region), digit: digit(f.region, f.p), numb: chokeAt(P, f.region) > 0.5 || P.seen?.limbs?.[f.region]?.numb > 0.5, covered: kind(f.region) === 'foot' && !bare(f.region) };
}
const logCSM = (part, text, t = S.t) => ['L', 'R'].forEach((s) => log('csm', text, { region: part + s, t, what: 'move' }));
/** Both sides move, each as well as its circulation allows. */
function moves(kind_) { const part = /Feet|Toes/.test(kind_) ? 'foot' : 'hand', s = ['L', 'R'].map((x) => Math.min(chokeAt(P, part + x) > 0.5 ? 0.3 : 1, 1 - (P.seen?.limbs?.[part + x]?.weak ?? 0))); patient.gesture(kind_, s, /wiggle/.test(kind_) ? 2.4 : 1.8); }
/** Movement, asked for from the Talk list. */
function askCSM(l) {
  const quote = `Said: “${l.t}”`;
  const part = /Feet|Toes/.test(l.move) ? 'foot' : 'hand', go = () => {
    say(l.t, 'You'); logCSM(part, quote); if (!alert()) return P.loc === 'V' && after(() => say('Mmh…', 'Patient'), 1300);
    focus = () => regionPos(sideNear(part)); after(() => moves(l.move), 1000);
  };
  if (/wiggle/.test(l.move)) return go();
  hidePanels(); near(sideNear(part), () => { if (!claim(1)) return; flash(sideNear(part)); go(); });
}
function mouth() { if (mouthShut()) return; gaze('mouth', 'face', 'Looking in the mouth', 17, () => patient.mark('mouth'), () => (S.mouthUntil = S.t + 0.5)); log('mouth', 'Checked the mouth'); }
function pupils() { if (patient.headwear?.covers.includes('face')) return no('The visor’s in the way.'); gaze('pupils', 'face', 'Checking the pupils', 17, () => patient.mark('eyes'), () => (patient.lidHold = S.t + 0.5)); log('pupils', 'Checked the pupils'); }
/** Holding the head still leaves your fingers free to lift the jaw or feel the neck. */
const headHands = () => { const jaw = getHold('airway')?.how === 'jaw', pl = getHold('pulse'), at = pl?.on ? sideNear('carotid').at(-1) : null; return ['L', 'R'].map((s) => (s === at ? { p: patient.mark('carotid' + s), tip: true } : jaw ? { p: patient.mark('jaw' + s) } : { p: patient.mark('ear' + s), roll: 1 })); };
/** back: taking hold of it again after using both hands for something. */
function airway(how, back) {
  if (mouthShut()) return; if (S.sit?.solid) return stiff('Their head and jaw won’t move.');
  const on = how === 'jaw' && getHold('head') ? 'head' : null; if (!on && !claim(how === 'jaw' ? 2 : 1)) return; endHold(getHold('airway'));
  const ok = startHold({ id: 'airway', how, on, hands: on ? 0 : how === 'jaw' ? 2 : 1, extra: FAST, short: how === 'jaw' ? 'lifting the jaw' : 'holding the airway open', label: how === 'jaw' ? 'Jaw thrust' : 'Head tilted, chin lifted', region: 'face',
    place: () => on ? [] : how === 'jaw' ? headHands() : [{ p: patient.mark('forehead') }],
    end: setHead });
  if (!ok) return; setHead(); if (back) return;
  log('airway', how === 'jaw' ? 'Opened the airway with a jaw thrust' : 'Opened the airway with a head tilt');
}
function stim(how) {
  if (!claim(1)) return;
  flash(sideNear('shoulder')); log(how, how === 'tap' ? 'Tapped the shoulder and called out' : 'Pinched the shoulder muscle');
  if (how === 'tap') { say('Hello? Can you hear me?', 'You'); }
  const l = P.loc;
  if (l === 'A') return patientSays(how === 'tap' ? 'Yes! I’m awake.' : 'Ouch! What was that for?');
  if (l === 'V' || (l === 'P' && how === 'pinch')) { patient.lidHold = S.t + 2.5; if (how === 'pinch') patient.flinch(sideNear('shoulder')); after(() => say(l === 'V' ? 'Mmh…' : 'Unhh…', 'Patient'), 500); }
}
const sideNear = (k) => k + (player.x >= 0 ? 'L' : 'R');
function holdHead() {
  if (!startHold({ id: 'head', hands: 2, short: 'holding the head', extra: FAST, label: 'Holding the head still', region: 'head',
    place: headHands })) return;
  log('cspine', 'Held the head still');
}
function pressure(r, p) {
  p ??= regionPos(r); digit(r, p);
  if (!startHold({ id: 'pressure', p, hands: 1, short: 'pressing down', extra: FAST, label: `Pressing on the ${REGION_NAME[r].toLowerCase()}`, region: r, place: () => [{ p: wounded(r) ? woundPos(r) : p }] })) return;
  log('pressure', `Pressed on the ${REGION_NAME[r].toLowerCase()}`, { region: r });
  if (wounded(r)) bloody(); if (hurt(r) || wounded(r)) { if (hurt(r) && P.tissue[feltAt(injuries().find((i) => i.region === r).pt.rest)[0]]?.rough) sfx.grind(); ouch(r, true); }
}
const woundPos = (r) => patient.surfaceWorld((woundAt(r) ?? P.wound).pt);
let flashT = 0, flashR = null; const flash = (r) => { flashR = r; flashT = 0.9; };

/* ---------- CPR ---------- */
function compressions() {
  if (S.load?.region === 'chest') return no('The beam is in the way.'); if (S.sit?.solid) return stiff('Their chest doesn’t give at all.');
  const pusher = keeps(partner, 'cpr') && partner, ok = startHold({ id: 'cpr', hands: 2, short: 'doing compressions', label: 'Compressions', region: 'chest', keys: [['Space', 'Push down, once per compression'], ['R', 'Give a breath'], ['Enter', 'Keep this rhythm']], n: 0, total: 0, last: 0, gaps: [], q: 0, auto: false, press: 0, tick: 0, endLabel: 'Stop',
    place() { const p = patient.mark('sternum'); p.y -= patient.press; return [{ p }, { p: p.clone().add(new V3(0, 0.022, 0)), turn: 0.3 }]; },
    push() {
      const now = clock.now() / 1000, gap = now - this.last; this.last = now; this.press = 1; this.total++; this.n++; sfx.compress(); if (P.block) hit(P, 'cpr'); if (this.total === 1) log('cprStart', '');
      if (gap < 2) { this.gaps.push(gap); if (this.gaps.length > 12) this.gaps.shift(); }
      const rate = this.gaps.length > 3 ? 60 / (this.gaps.reduce((a, b) => a + b) / this.gaps.length) : 0;
      this.rate = rate; this.q = rate === 0 ? 0.5 : rate < 80 ? 0.35 : rate < 100 ? 0.75 : rate <= 122 ? 1 : 0.6;
      this.run = (this.run ?? 0) + 1;
    },
    key(d, k) { if (!d) return; if (k === 'R') { this.pauseAuto = 1.9; return breathe(); } if (k === 'Enter') return this.tryAuto(); this.auto = false; this.push(); },
    tryAuto() { if (this.total < 60 || this.q < 1) return no('Settle into a steady rhythm first.'); this.auto = true; this.n = 0; { const last = this.runs?.at(-1); this.per = last > 11 && last < 36 ? last : 30; } no('Holding this rhythm.'); },
    update(dt) {
      this.press = Math.max(0, this.press - dt * 5.5); patient.press = Math.sin(Math.min(1, this.press * 1.25) * Math.PI * 0.5) * 0.05;
      if (clock.now() / 1000 - this.last > 1.2 && !this.auto) this.q = Math.max(0, this.q - dt * 0.6);
      if (this.auto && (this.pauseAuto = Math.max(0, (this.pauseAuto ?? 0) - dt)) === 0) {
        if (this.n >= (this.per ?? 30)) { if (S.maskOn) { breathe(); this.nb = (this.nb ?? 0) + 1; this.pauseAuto = 1.4; if (this.nb < 2) return; } this.nb = 0; this.n = 0; return; }
        this.tick += dt * 1.83; if (this.tick >= 1) { this.tick -= 1; this.push(); }
      }
    },
    end() { patient.press = 0; if (this.total) { log('compressions', `Did ${this.total} compressions`, { count: this.total, rate: this.rate, ...(this.runs?.length && { runs: this.runs }) }); if (S.truth) say(`${this.total} compressions, last rate ${Math.round(this.rate || 0)} per minute.`); } } });
  if (ok && pusher) { const bag = S.face === 'bvm'; npcSay(pusher, bag ? 'Switching. I’ve got the bag.' : 'Okay, you’ve got the chest.'); log('switch', 'Took over compressions from your partner'); pusher.queue = pusher.queue.filter((q) => !q.keep); bag ? become(pusher, { ...jobFor('bvm'), take: null }) : give(pusher, pusher.queue.shift() ?? null); } // only one of you can push
  if (ok && P.loc !== 'U') after(() => { patient.flinch('chest'); if (alert()) patientSays('Hey! Stop, that hurts!'); else say('Unhh…', 'Patient'); }, 500);
}
let breathV = 0;
/** A breath going in: the chest rises only as far as the air gets. */
function airIn(v) { const a = airflow(P); breathUnder(4, v); sfx.breathIn(); if (P.fluid > 0.2) sfx.gurgle(); breathV = v * (a < 0.05 ? 0.04 : a); }
function breathe() {
  if (!S.maskOn) return no(partner?.at && [partner.job, ...(partner.job?.extra ?? [])].some((x) => x?.o?.device === 'bvm') ? 'Your partner is still setting up the bag.' : S.face ? 'That mask only gives oxygen. You can’t breathe for them through it.' : 'There’s no mask on their face to breathe through.');
  if (keeps(partner, 'bvm') && !getHold('bvm')) return puff(partner.job, 'Your partner squeezed the bag when you called for it'); // on your word
  { const c = getHold('cpr'); if (c?.run) { (c.runs ??= []).push(c.run); c.run = 0; } }
  const w = gear.breathWorth(); airIn(0.2 + 0.8 * w); S.breaths = (S.breaths ?? 0) + w;
  log('breath', S.maskOn === 'bvm' ? 'Squeezed the bag' : 'Gave a rescue breath', { good: w > 0.45 });
}

/* ================= items ================= */
/** The kits here, on one screen: MFRs carry three, and Tab turns to the next. which: open that one. */
function openBag(which) {
  if (S.duty && !S.walked) return S.left ? no('You’re still carrying everything. Get to the patient first.') : openKit();
  if (S.haul.length && !haul.near()) return haul.toThem(); if (haul.near()) return openKit(); const trips = haul.trips(); dropHands(); // what isn't here
  const mfr = S.level === 'mfr', here = mfr ? KIT.filter((k) => S.kit.has(k.id)) : S.kit.has('bag') ? [{ id: 'bag', name: 'First aid bag' }] : []; if (!here.length && trips.length) return show('B', { title: mfr ? 'Equipment' : 'First aid bag', sub: 'There’s nothing here.', cls: 'side', make: (b) => PANEL.trips(b, trips) }); if (!here.length) return no(mfr ? 'There’s no equipment here.' : 'The first aid bag isn’t here.');
  dropHands(); putBagDown(); const id = (S.tray = here.some((k) => k.id === which) ? which : here.some((k) => k.id === S.tray) ? S.tray : here[0].id);
  const at = props.find((p) => p.id === id)?.group.position ?? bagProp.group.position; if (!reachable(at, 2.4)) { approach(at, () => { if (!reachable(at, 2.4)) return no('Something’s in the way. Walk around it to reach the bags.'); player.kneel = true; openBag(id); }, 0.8); return; }
  if (S.panel !== 'B') sfx.zip(); const items = mfr ? KITS[id] : SUPPLY.sfa, next = () => { sfx.zip(); openBag(here[(here.findIndex((k) => k.id === id) + 1) % here.length].id); };
  const p = show('B', { title: here.find((k) => k.id === id).name, cls: `bag low bag-${id}`, make: (b) => (here.length > 1 ? PANEL.bagTabs(b, here.map((k) => ({ label: k.name, on: k.id === id, run: () => k.id !== id && (sfx.zip(), openBag(k.id)) }))) : '') + PANEL.bag(b, [...(id === 'aed' ? [{ id: 'aed', name: 'AED', run: () => { hidePanels(); openAED(); } }] : []), ...items.map((i) => ({ id: i.id, name: i.name, left: i.reusable ? undefined : S.bag[i.id], held: S.item === i.id, run: () => take(i.id) }))]) + PANEL.trips(b, trips) });
  if (here.length > 1) p.tab = next;
}
function take(id) {
  dropHands(); if (gear.take(id)) return;
  if (!S.bag[id]) return no('There’s none left.');
  if (id === 'gloves') { hidePanels(); return task('Putting on gloves', 1.6, 8, 2, () => { S.gloves = true; S.blood = [0, 0]; S.bag.gloves--; sfx.glove(); handMesh.forEach((h) => h.userData.skin.color.set('#3f63b5')); log('gloves', 'Put on gloves'); }); }
  S.item = id; sfx.cloth(); hidePanels(); drawHolds();
}
/** One used up, and out of your hand: you never have to put away what's already on them. */
const spend = (id) => { if (id in S.bag && !lasts(id)) { S.bag[id]--; if (S.item === id) S.item = null; } else if (!(id in S.bag)) S.item = null; drawHolds(); };
const D = (r) => (P.dressings[r] ??= { pad: null, wrap: null, tension: 0 });
const torso = (r) => ['chest', 'abdomen', 'pelvis', 'back'].includes(r);
function useItem(id, r, p) {
  if (kind(r) === 'face' && !/^(penlight|gloves|shears|blanket)$/.test(id) && mouthShut()) return;
  const s = sideOf(r), name = REGION_NAME[r].toLowerCase(); if (P.wound?.object && r === P.wound.region && /^(gauze|dressing|abdominal|eyepad|pressure)/.test(id)) return onObject(id, r); if (gear.use(id, r, p)) return;
  if (id === 'mask') {
    if (kind(r) !== 'face') return no('It’s made to fit over the mouth and nose.');
    return task('Sealing the mask on the face', 1.2, 5, 2, () => {
      S.maskOn = true; spend('mask'); log('mask', 'Placed the CPR mask');
      patient.addMask(); maskHold();
    });
  }
  if (MEDS[id]) return giveTo(id, r);
  if (id === 'shears') {
    return cutOff(r);
  }
  if (id === 'roller') return tension('Roller bandage', r, (t) => wrap(r, t, 'roller', '#f6f3ea'));
  if (id === 'triangular') {
    const arm = /upperArm|forearm|hand|shoulder/.test(r);
    return choose('Triangular bandage', [
      ['Fold into a broad bandage and tie around', 'tie', () => tension('Broad bandage', r, (t) => wrap(r, t, 'broad', '#e6d9b8'))],
      ...(arm ? [['Tie a broad bandage across the arm and chest', 'across', () => broadChest(s)], ['Arm sling', 'arm', () => sling(s, false)], ['Tubular sling', 'tubular', () => sling(s, true)]] : []),
      ['Fold into a pad', 'pad', () => { task('Folding a pad', 1.2, 8, 2, () => { D(r).pad = 'triangular'; spend('triangular'); patient.addPad('pad' + r, padPoint(r, p), { radius: 0.055, layer: 2, color: '#e6d9b8' }); log('dressing', `Placed a cloth pad on the ${name}`, { region: r }); }); }],
    ]);
  }
  if (id === 'sam' || id === 'boards') {
    if (!limb(r)) return no('There’s nothing here to splint.');
    const long = id === 'boards';
    return task(long ? 'Padding and placing the board' : 'Shaping the splint', 2.6, 45, 2, () => {
      S.splints[r] = { kind: id, ties: 0 }; if (long) { props.filter((p) => p.id === 'boards').forEach((p) => (p.group.visible = false)); } spend(id);
      if (long) patient.addBoard('splint' + r, r); else patient.addSplint('splint' + r, r);
      if (hurt(r)) ouch(r, true);
      log('splint', `Placed a ${ITEM_NAME[id].replace(/^T/, 't')} on the ${name}`, { region: r });
    });
  }
  if (id === 'blanket') return task('Spreading the blanket', 1.8, 12, 2, () => { spend(id); S.covered = true; S.lifted = false; drape(); log('warm', 'Covered the patient with the thermal blanket'); });
  if (id === 'jacket') return task('Placing the jacket', 1.4, 6, 2, () => {
    spend(id); const p = props.find((x) => x.id === 'jacket'), w = regionPos(kind(r) === 'face' ? 'head' : r); p.group.visible = true;
    if (/head|face|neck/.test(r)) { p.group.position.set(0, 0, w.z); patient.over.neck = [0.28, 0, 0]; log('pad', 'Placed the jacket under the head'); } else { p.group.position.set(w.x + 0.2 * Math.sign(w.x || 1), 0, w.z); log('pad', `Used the jacket to support the ${name}`, { region: r }); }
  });
  if (id === 'bottle') {
    if (kind(r) === 'face') return choose('Water bottle', [['Give them a drink', 'pad', () => drink('water')], ['Pour it over the eyes and face', 'pad', () => { const t = S.t; sfx.pour(); task('Rinsing the eyes and face', 2.4, 90, 1, () => { log('eyewash', 'Rinsed the eyes and face with water', { t }); if (P.seen?.eyeMarks) { for (const e of Object.values(P.seen.eyeMarks)) e.speck = 0; patient.setSeen(P.seen, MARKS); } if (S.sit?.mark?.kind === 'splash' || S.sit?.condition === 'grit') { P.rinsed = true; relieve(P, 'eyes', 0.5, 120); } }); }]]);
    if (!bare(r)) return no('There’s clothing in the way.');
    const t = S.t; sfx.pour(); return task('Pouring water over it', 2, 60, 1, () => { log('rinse', `Rinsed the ${name}`, { region: r, t }); if (wounded(r)) woundAt(r).spread = 0.1; if (S.sit?.mark?.region === r) relieve(P, 'rinse' + (P.rinses = (P.rinses ?? 0) + 1), 0.25, 60); });
  }
  if (id === 'pads') {
    if (!/^(chest|abdomen|back|shoulder)/.test(r)) return no('The pictures on the pads show a chest.');
    if (!bare('chest') && !child()) return no('There’s clothing in the way.');
    const q = p?.rest ?? (p ? patient.locate(camera.position, p, r) : patient.surface('chest').rest); return stickPad(flat() && r !== 'back' && q[2] < 0.02 ? [q[0], q[1], 0.02] : q); // low on their side is still the front: the back is underneath
  }
}
/** An AED pad goes exactly where you click: the first click places one, the second the other. */
function stickPad(rest) {
  const back = rest[2] < -0.02, near_ = S.padAt.some((q) => Math.hypot(q[0] - rest[0], q[1] - rest[1], q[2] - rest[2]) < 0.1); pin = null; /* by touch, the next one needs its own spot */ if (near_) return no('The pads would overlap there.');
  const spot = padName(rest); task(back && flat() ? 'Rolling them to reach the back' : 'Pressing the pad on', back && flat() ? 1.8 : 0.7, back && flat() ? 8 : 4, 2, () => {
    S.pads.push(spot); S.padAt.push(rest); patient.addAedPad('aed' + S.pads.length, rest);
    log('pads', `AED ${S.padKind === 'child' ? 'child pad' : 'pad'}: ${spot.toLowerCase()}`, { spot, at: rest, kind: S.padKind }); if (S.pads.length >= 2) { S.item = null; aedReady(); } drawHolds();
  });
}
/** Over the wound if there's one on this part, whether or not you noticed it. Otherwise exactly where you put it. */
const padPoint = (r, p) => (wounded(r) ? woundAt(r).pt : p?.rest ? { region: r, rest: p.rest } : patient.surface(r));
/** Getting the skin ready for pads. The same choices for everyone, whatever's there. */
function prepChest() {
  if (child()) return no('Their chest is already dry and clear.');
  if (!bare('chest')) return no('There’s clothing in the way.');
  choose('Get the skin ready', Object.entries(PREP).map(([k, [label]]) => [label, k === 'shave' ? 'item:pads' : 'pad', () => { if (k === 'shave' && !S.aed) return no('The razor is in the AED case.'); task(label, 1.6, k === 'shave' ? 10 : 6, 2, () => prepped(k)); }]));
}
function prepped(k, who = '') {
  const need = inTheWay(S.sit?.chest, S.prep).includes(k); S.prep.add(k); sfx.cloth();
  if (k === 'dry') P.look = { ...P.look, soaked: false, wet: Math.min(P.look.wet ?? 0, 0.1) }; else if (need) { P.seen.marks = P.seen.marks.filter((m) => (k === 'shave' ? m.kind !== 'hair' : !(m.kind === 'patch' && m.at[1] > 1.25 && Math.abs(m.at[0]) < 0.15))); patient.setSeen(P.seen, MARKS); }
  if (k === 'aside') patient.moveNecklace?.('aside');
  log('prep', who || (k === 'peel' && !need ? 'Checked the chest for anything stuck to it' : k === 'aside' && !need ? 'Checked for jewellery on the chest' : PREP[k][1]), { how: k, need });
}
function choose(title, opts) { show('PICK', { title, make: (b) => PANEL.pick(b, opts.map(([label, pic, run]) => ({ label, pic, run: () => { closeMenu(); run(); } }))) }); }
function maskHold() {
  if (!startHold({ id: 'mask', hands: 2, short: 'sealing the mask', label: 'Mask sealed, airway open', region: 'face', keys: [['Space', 'Give a breath']], key(d) { if (d) breathe(); },
    place: () => ['L', 'R'].map((s) => ({ p: patient.mark('jaw' + s).lerp(patient.mark('mouth'), 0.55) })), end: setHead })) return;
  setHead();
}
function tension(label, r, done) {
  const ok = startHold({ id: 'tie', hands: 2, short: 'tying', label: `${label}: pull it snug`, region: r, v: 0, down: false, endLabel: 'Cancel', keys: [['Space', 'Hold to tighten, let go to tie']],
    html: '<div class="ten"><i id="ten"></i></div><div class="lt"><i>loose</i><i>tight</i></div>', place: () => [{ p: regionPos(r).add(new V3(0, 0, -0.07)) }, { p: regionPos(r).add(new V3(0, 0, 0.07)) }],
    key(d) { if (d) this.down = true; else if (this.down) { const v = this.v; endHold(this); task(`Tying the ${label.toLowerCase()}`, 2, 40, 2, () => done(v)); } },
    update(dt) { if (this.down) { this.v = Math.min(1, this.v + dt * 0.42); $('ten') && ($('ten').style.width = this.v * 100 + '%'); } } });
  return ok;
}
function wrap(r, t, type, color) {
  const inHand = S.item; D(r).wrap = type; D(r).tension = t; spend(type === 'roller' ? 'roller' : 'triangular'); sfx.tape();
  const sp = Object.entries(S.splints).find(([k]) => k === r || (sideOf(k) === sideOf(r) && /thigh|knee|shin|foot/.test(k) && /thigh|knee|shin|foot/.test(r)));
  if (sp && ++sp[1].ties < 2 && S.bag[inHand]) S.item = inHand; // a splint takes more than one
  patient.addWrap('wrap' + r, r, { color, wide: type === 'broad' ? 0.01 : 0, layer: D(r).layers ?? 0, overSplint: !!sp });
  log('bandage', `Tied a ${type === 'roller' ? 'roller' : 'broad'} bandage on the ${REGION_NAME[r].toLowerCase()}`, { region: r, tension: t, tight: chokeAt(P, (/thigh|knee|shin|foot/.test(r) ? 'foot' : 'hand') + sideOf(r)) > 0.5 });
  if (t > 0.85 && alert()) after(() => patientSays('That’s really tight.'), 900);
}
function sling(s, high) {
  task(high ? 'Tying a tubular sling' : 'Tying an arm sling', 3, 75, 2, () => {
    spend('triangular'); S.slings[s] = high ? 'tubular' : 'arm'; patient.addSling('sling' + s, s, high);
    log('sling', `Tied ${high ? 'a tubular' : 'an arm'} sling on the ${s === 'L' ? 'left' : 'right'}`, { side: s }); if (hurt('forearm' + s)) ouch('forearm' + s, true);
  });
}
function broadChest(s) {
  task('Tying a broad bandage across', 2.4, 40, 2, () => { spend('triangular'); patient.addAcross('across' + s, s); log('bandage', 'Tied a broad bandage across the arm and chest'); });
}
let foil;
/** Creases for the foil blanket: many flat facets, as a normal map. */
function crinkle() {
  if (foil) return foil; const n = 256, d = new Uint8Array(n * n * 4), pts = Array.from({ length: 230 }, () => [Math.random() * n, Math.random() * n, Math.random() - 0.5, Math.random() - 0.5]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let b = 1e9, q; for (const p of pts) { const u = Math.abs(p[0] - x), v = Math.abs(p[1] - y), e = Math.min(u, n - u) ** 2 + Math.min(v, n - v) ** 2; if (e < b) { b = e; q = p; } } d.set([128 + q[2] * 130, 128 + q[3] * 130, 235, 255], (y * n + x) * 4); }
  foil = new THREE.DataTexture(d, n, n); foil.wrapS = foil.wrapT = THREE.RepeatWrapping; foil.repeat.set(3, 4); foil.magFilter = THREE.LinearFilter; foil.minFilter = THREE.LinearMipmapLinearFilter; foil.generateMipmaps = true; foil.needsUpdate = true; return foil;
}
let sheet_ = null, redrape = 0;
/** Lift the blanket to look and feel underneath, then lay it back. */
function liftBlanket() { near('abdomen', () => { S.lifted = !S.lifted; sfx.cloth(); drape(); log(S.lifted ? 'uncover' : 'recover', S.lifted ? 'Lifted the blanket to check underneath' : 'Laid the blanket back over them'); drawHolds(); }); }
const blanketRows = () => (S.covered && !S.birth?.sheet ? [[S.lifted ? 'Lay the blanket back over them' : 'Lift the blanket', liftBlanket, S.lifted, 'pad', 'I']] : []);
function drape() {
  if (blanket) { scene.remove(blanket); blanket.geometry.dispose(); blanket = null; } sheet_?.dispose(); sheet_ = null; redrape = 0;
  if (!S.covered) return; if (S.lifted && !S.birth?.sheet) { const s = -(Math.sign(player.x) || 1), q = world.near(0.85 * s, 0.35, 0.2, 0.5); blanket = mesh(new THREE.BoxGeometry(0.3, 0.05, 0.46, 12, 1, 18), new THREE.MeshStandardMaterial({ color: '#d8b04a', metalness: 0.8, roughness: 0.27, normalMap: crinkle(), normalScale: new THREE.Vector2(1.1, 1.1) })); blanket.position.set(q.x, world.height(q.x, q.z) + 0.03, q.z); blanket.rotation.y = 0.2; return void scene.add(blanket); } if (S.birth?.sheet) { sheet_ = drapeSheet(patient, { low: view.name === 'low' }); return void scene.add(sheet_.mesh); }
  const c = regionPos('chest'), nx = 64, nz = 84, w = 1.15, l = 1.5, z0 = c.z - 0.12, g = new THREE.PlaneGeometry(w, l, nx, nz).rotateX(-Math.PI / 2).translate(regionPos('pelvis').x, 0, z0 + l / 2);
  const rc = new THREE.Raycaster(), Pp = g.attributes.position, down = new V3(0, -1, 0), H = new Float32Array(Pp.count), list = patient.proxies.filter((p) => !/head|face|neck/.test(p.userData.region));
  for (let i = 0; i < Pp.count; i++) { rc.set(new V3(Pp.getX(i), 2, Pp.getZ(i)), down); const h = rc.intersectObjects(list, false)[0]; H[i] = h ? h.point.y + 0.05 : 0.03; }
  { const G = H.slice(), W = nx + 1; for (let i = 0; i < G.length; i++) for (const d of [-1, 1, -W, W, -W - 1, W + 1, -W + 1, W - 1]) if (G[i + d] !== undefined && Math.abs(((i + d) % W) - (i % W)) < 2) H[i] = Math.max(H[i], G[i + d]); }
  for (let k = 0; k < 14; k++) for (let i = 0; i < H.length; i++) { const W = nx + 1, x = i % W, n = [x ? H[i - 1] : H[i], x < nx ? H[i + 1] : H[i], H[i - W] ?? H[i], H[i + W] ?? H[i]]; H[i] = Math.max(H[i], (n[0] + n[1] + n[2] + n[3]) / 4 - 0.004); }
  for (let i = 0; i < Pp.count; i++) { const x = Pp.getX(i), z = Pp.getZ(i); Pp.setY(i, H[i] + 0.006 + 0.0045 * (Math.sin(x * 41 + z * 23) + Math.sin(x * 27 - z * 49 + 1) * 0.8 + Math.sin(x * 90 + z * 71) * 0.4)); }
  g.computeVertexNormals(); blanket = mesh(g, new THREE.MeshStandardMaterial({ color: '#d8b04a', metalness: 0.8, roughness: 0.27, side: THREE.DoubleSide, normalMap: crinkle(), normalScale: new THREE.Vector2(1.1, 1.1) })); scene.add(blanket);
}

/* ================= what happens to the patient during the call ================= */
const lying = () => ({ side: S.pose === 'curled' || /side|recovery/.test(S.pose), up: SEATED.includes(S.pose) || UP.includes(S.pose) || S.pose.startsWith('floor') || S.pose === 'half sitting' });
const turned = (kind, text, more) => S.turns.push({ t: S.t, kind, text, s: snapshot(P), ...lying(), ...more });
/** Things that belong to this call: marks, stuck objects, and where the course starts. */
function fitOut(o) {
  startCourse(P, o); if (o.mark) { P.mark = { ...o.mark, pt: o.mark.at ? { region: o.mark.region, rest: o.mark.at } : patient.surface(o.mark.region) }; if (!o.mark.skin) patient.setMark(P.mark); }
  if (o.wound?.object && !/hook|eyeball/.test(o.wound.object)) patient.attach('object', P.wound.pt.rest, o.wound.at === 'eye' ? splinter(o.wound.object) : stuck(o.wound.object), { sink: o.wound.object === 'bowel' ? 0 : 0.004, tilt: o.wound.object === 'bowel' ? 0 : 0.35 });
  if (o.part === 'finger') { patient.loseFinger(o.wound.region.at(-1)); }
  if (o.skill?.hard) patient.onEars(hearingAid);
}
/** Their own bag is there in every call. A finger or a tooth only when there's one to find. */
function theirThings(sit) {
  S.theirs = { ...Object.fromEntries(Object.entries(sit.meds ?? {}).map(([k]) => [k, MEDS[k].count])) }; const p = world.near(-1.3, 1.15, 0.22, 1.1); prop('theirs', 'Their bag', backpack(), p.x, p.z, 0.8, world.height(p.x, p.z)).use = openTheirs;
  if (!sit.part) return; const q = world.near(0.9, 1.35, 0.06, 0.85), it = prop('part', { finger: 'Finger', limb: 'Bundled towel' }[sit.part] ?? 'Tooth', ({ finger, limb: bundle }[sit.part] ?? tooth)(), q.x, q.z, 1.1, world.height(q.x, q.z)); it.use = () => carePart(sit.part, it);
}
/** They fall, or slide down, onto clear ground. */
function drop(pose, hard = true) {
  if (S.pose === pose) return; if (evac.on === 'chair') evac.off(); for (const id of ['cuff', 'tie', 'puffer', 'inject', 'blow', 'nose', 'hands']) endHold(getHold(id)); const was = S.pose; { const n = S.rolled; S.rolled = null; if (n) give(n, null); } lower(); S.pose = pose; patient.over = Object.fromEntries(Object.entries(patient.over).filter(([k]) => S.slings[k.at(-1)] && /Arm|arm/.test(k))); patient.setPose(poseOf(pose)); if (S.covered) { S.covered = false; drape(); }
  if (hard) after(() => sfx.fall(), UP.includes(was) ? 420 : 240); bystander(['Oh my God!', 'Are they okay? What’s happening?', 'Whoa! Somebody help them!']);
}
const bystander = (lines) => { const n = npcs.find((x) => !x.partner && (!x.job || x.at)); if (n && S.t - (S.gasped ?? -99) > 25) { S.gasped = S.t; after(() => !S.ended && npcSay(n, rand(lines)), 900); } };
/** Nobody stays upright once they stop responding. */
/** An upset or violent bystander, a confused patient who lashes out, and dangers that start partway through. See trouble.js. */
function tickTrouble(dt) {
  const T = S.sit?.trouble, at = S.events.find((e) => e.id === 'arrived')?.t; if (!T || at === undefined || S.ended || S.over || S.ems) return; const t = S.t - at;
  if (T.angry && !S.angry && t > T.angry.at) { const n = npcs.find((x) => !x.partner && !x.job); if (n) { S.angry = Object.assign(angryNow(T.angry.temper, S.t, T.angry.deaf), { n }); give(n, { type: 'angry' }); turned(T.angry.temper, T.angry.temper === 'worried' ? 'A bystander became upset' : 'A bystander became aggressive'); } }
  const a = S.angry; if (a && !a.over) {
    const gap = Math.hypot(a.n.h.pos.x - player.x, a.n.h.pos.z - player.z); if (a.temper === 'hostile' && gap > 3 && Math.hypot(player.x, player.z) > 2.6 && !a.backed) { a.backed = true; log('backedOff', 'Backed away from the aggressive bystander'); }
    for (const e of seethe(a, dt, { gap })) { if (e.say) npcSay(a.n, e.say); if (e.shove) shoved(a.n.h.pos); if (e.hit) return hurtBy('person'); if (e.leave) give(a.n, { type: 'gone' }); }
  }
  if (T.lash && !S.lash && t > T.lash.at && /[AV]/.test(P.loc) && !P.arrest && !(P.fit > 0) && !P.block) { S.lash = {}; turned('lash', 'They became confused and aggressive'); swing(LASH[0]); }
  if (S.lash && !S.lash.done) { if (/[PU]/.test(P.loc) || P.arrest) S.lash.done = true; else for (const e of thrash(S.lash, dt, { hands: S.holds.some((h) => h.hands) || !!S.task?.hands })) { if (e.shove) { swing(e.say); shoved(regionPos('chest')); } if (e.done) turned('settled', 'They calmed down'); } }
  if (T.late && !S.late && t > T.late.at) { const z = world.hazards.find((h) => h.kind === T.late.kind); S.late = S.t; if (z) { z.on = true; z.slow = 6; z.look.visible = true; if (z.held) z.look.userData.tick = z.held; turned('late', { fire: 'The stove caught fire', electric: 'A cable started sparking', machine: 'The machine started up' }[z.kind]); S.gasped = -99; bystander([{ fire: 'Fire! The stove’s on fire!', electric: 'Whoa! That cable’s sparking!', machine: 'Look out! It’s started up again!' }[z.kind]]); } }
}
/** Knocked back: whatever your hands were doing stops. */
function shoved(from) { [...S.holds].filter((h) => h.hands).forEach(endHold); if (S.task) { S.task = null; ui.task(null); } sfx.thump(); const dx = player.x - from.x, dz = player.z - from.z, l = Math.hypot(dx, dz) || 1, p = world.resolve(player.x + (dx / l) * 0.45, player.z + (dz / l) * 0.45); player.x = p.x; player.z = p.z; player.pitch -= 0.12; walk = null; }
function swing(line) { patient.flinch('shoulderL'); after(() => patient.flinch('shoulderR'), 260); say(line, 'Patient'); audio.speak(line, 1, 'patient'); patient.talk = 1.4; patient.lidHold = S.t + 3; }
/** A danger that starts later isn't there when you arrive. */
function hideLate(sit) { const z = sit?.trouble?.late && world.hazards.find((h) => h.kind === sit.trouble.late.kind); if (!z) return; z.on = false; z.look.visible = false; z.held = z.look.userData.tick; z.look.userData.tick = null; }
/** They let you start, and then change their mind. Whatever anyone is doing to them stops there. */
function withdraw() {
  const q = S.sit; if (q?.refuses !== 'later' || S.saidNo || S.agreed || !S.began || S.t - S.began < q.quits || !alert() || P.arrest || P.fit > 0 || P.block || S.ems || S.ended || S.over) return;
  [...S.holds].filter((h) => h.hands).forEach(endHold); if (S.task) { S.task = null; ui.task(null); } if (S.panel === 'PICK') hidePanels();
  for (const n of npcs) if (n.partner ? n.job?.type === 'do' || n.job?.keep : /head|press/.test(n.job?.type)) { n.queue &&= []; give(n, null); }
  S.saidNo = true; S.told = S.t; log('refused', 'They withdrew their consent', { later: true }); patientSays(QUIT[q.seed % QUIT.length]);
}
/** Someone puts their name under a signed refusal. */
function witness(n, quiet) {
  if (!S.signed) return quiet || npcSay(n, 'Witness what? Nobody’s signed anything.'); if (S.signed.by.includes(n.id)) return quiet || npcSay(n, 'I already did.');
  S.signed.by.push(n.id); n.known = true; log('witness', `${n.real} signed as a witness`, { who: n.id }); sfx.write(); if (!quiet) npcSay(n, 'Sure. There you go.');
}
function giveWay() {
  if (world.leak?.on && S.walked && !S.smelt) { S.smelt = true; S.gasped = -99; bystander(['Do you smell that? Like rotten eggs.', 'What’s that hissing?']); }
  withdraw();
  if (S.sit?.refuses && !S.agreed && S.walked && (S.sit.refuses !== 'later' || S.saidNo) && (P.loc !== 'A' || P.arrest)) S.agreed = true; // no longer able to decide, so consent is implied
  if (S.ended || !S.walked || P.fit > 0) return; const l = P.arrest ? 'U' : P.loc, up = lying().up; if (!up || S.pose === 'slump') return;
  if (l === 'P' || l === 'U') drop(P.arrest ? 'supine' : 'curled'); else if (l === 'V' && UP.includes(S.pose)) drop('floorSit', false);
}
/** Agonal breathing: a gasp every several seconds, with no pulse. It fades over a minute or two. */
function gasping(secs) { P.gasps = S.t + secs; turned('gasp', 'They gasped now and then, but weren’t breathing'); }
function happened(e) {
  if (e.kind === 'vomit') { sfx.retch(); S.mouthUntil = S.t + 2.4; patient.flinch('neck'); const m = patient.mark('mouth'), up = lying().up; puddle.position.set(m.x + (up ? 0 : lying().side ? 0.14 * Math.sign(m.x || 1) : 0.13), 0.006, m.z + (up ? 0.42 : 0.03)); puddle.position.y = 0.007; puddle.scale.set(0.17, 1, 0.14); puddle.visible = true; puddle.material.color.set(e.blood ? '#5a1410' : '#8f7c46'); turned('vomit', 'They vomited', { choking: e.choking }); if (P.loc === 'A') after(() => patientSays(rand(['Ugh… sorry.', 'Oh… I feel awful.'])), 2600); return bystander(['Oh no, they’re throwing up!', 'Eww… are they alright?']); }
  if (e.kind === 'seize') { sfx.cry(); drop('supine'); patient.lidHold = 0; turned('seize', 'A seizure started'); return bystander(['What’s happening to them?!']); }
  if (e.kind === 'fitEnd') return turned('fitEnd', 'The seizure stopped');
  if (e.kind === 'arrest') { turned('arrest', ''); if (S.sit.seed % 20 < 11) gasping(45 + (S.sit.seed % 50)); return drop('supine'); }
  if (e.kind === 'severe') { if (S.pose !== 'choke' && UP.includes(S.pose)) { S.pose = 'choke'; patient.setPose(POSES.choke); } return turned('severe', 'They could no longer cough or speak'); }
  if (e.kind === 'cleared') return freed();
  if (e.kind === 'say') return patientSays(e.say);
  if (e.kind === 'worse' || e.kind === 'better') turned(e.kind, '');
}
/** Whatever was blocking the airway has come out. */
function freed() {
  sfx.pop(); S.mouthUntil = S.t + 1.4; turned('cleared', ''); const m = patient.mark('mouth'), c = prop('crumb', 'Piece of food', crumb(), m.x + 0.15, m.z + (lying().up ? 0.5 : 0.05), 1, world.height(m.x, m.z)); c.use = () => {}; endHold(getHold('blow'));
  if (P.loc === 'A' && /^(choke|sit)$/.test(S.pose)) { if (S.pose === 'choke') { S.pose = 'stand'; patient.setPose(POSES.stand); } else patient.setPose(POSES.sit); after(() => { sfx.cough(); patientSays('Hah… hah… oh my God. Thank you.'); }, 1700); } else if (!P.arrest) after(() => sfx.cough(), 900);
}
/** What anyone kneeling there would hear and see, whether or not they're paying attention. */
function noises(dt) {
  S.hear = (S.hear ?? 0) - dt; const id = S.sit.condition, close = reachable(regionPos('head'), 4);
  P.gasping = P.arrest && P.gasps > S.t && !(P.block && !P.block.mild); if (P.gasping) { if (S.hear <= 0) { S.hear = 7 + (S.t % 4); breathV = 0.6; S.mouthUntil = S.t + 1.1; if (close) sfx.agonal(); } return; }
  if (P.fit > 0) { if (S.hear <= 0) { S.hear = 0.34; sfx.fit(); } return; }
  if (S.hear > 0 || P.arrest || S.ended) return; S.hear = 3 + (S.t % 3); if (S.sit.auto && P.loc === 'V') patient.talk = 1.1; // lips smacking, with no words
  if (!close) return; if (P.block) return P.block.mild ? sfx.cough() : P.loc === 'A' && sfx.choke();
  if (P.loc !== 'U' && /^(smoke|chlorine)$/.test(id) && (P.eased ?? 0) < 0.6) { S.hear = 6 + (S.t % 6); return sfx.cough(); }
}
/** What your care does to them. Only some of it shows, and only with time. */
function affect(id, x) {
  if (id === 'walkers') mci.callWalkers(); if (id === 'report' && mci.on() && /casualt|\bred\b|immediate|\d+ (people|patients|hurt|injured)|several people/i.test(x.claim ?? '')) log('numbers', 'Told 911 how many are hurt', mci.numbers());
  if (!P.did || mci.on()) return; const c = S.sit.condition; P.did.add(id); skills.felt(id, x); if (S.lash && /^(calm|reassure|explain)$/.test(id)) S.lash.calm = true; if (id === 'reassure' || id === 'coach') soothe(P); if (id === 'move') stir(P, 0.3);
  if (id === 'report' && /threat|violen|police|aggress|attack|weapon/i.test(x.claim ?? '')) { log('police', 'Asked for the police'); if (S.angry) calmDown(S.angry, 'police'); }
  if (id === 'warm') warmUp(P); if (id === 'rinse' && P.base.temp > 37.4) cool(P); if (id === 'control' && c === 'fumes') { P.did.add('air'); relieve(P, 'air', 0.35, 420); }
  if (id === 'oxygen' && x.flow >= 10) { P.did.add('oxygen'); if (/^(fumes|smoke|chlorine)$/.test(c)) relieve(P, 'oxygen', 0.55, 360, 30); } else if (id === 'oxygen') P.did.delete('oxygen');
  if (id === 'coach') { if (c === 'panic') relieve(P, 'coach' + (P.coached = (P.coached ?? 0) + 1), 0.45, 100); if (/^(asthma|copd|ribs)$/.test(c)) relieve(P, 'coach', 0.08, 120); } if (id === 'reassure' && /^(panic|mi|angina|faint)$/.test(c)) relieve(P, 'calm', c === 'panic' ? 0.25 : 0.1, 90);
  if (id === 'move') { P.did.delete('upright'); if (lying().up) P.did.add('upright'); if (/back/.test(x.text ?? S.events.at(-1).text) && /^(faint|exhaustion)$/.test(c)) relieve(P, 'flat', 0.4, 150); } if (id === 'arrived' && lying().up) P.did.add('upright'); if (id === 'arrived' && P.arrest && S.sit.gasps) gasping(S.sit.gasps);
  if (id === 'cough' && P.block?.mild) sfx.cough();
  if (!S.sit.refuses || S.agreed || !alert()) return; const no = () => { if (!S.saidNo) { S.saidNo = true; log('refused', 'They refused help'); } };
  if (id === 'risks' && S.sit.refuses === 'soft') { S.agreed = true; return log('agreed', 'They agreed to be helped'); }
  if (id === 'sign') { if (refusing() && !S.signed) { S.signed = { at: S.t, by: [] }; log('signed', 'They signed a refusal of care'); after(sfx.write, 1800); } return; }
  if (S.sit.refuses === 'later' && !S.saidNo) { if (isHands({ id, ...x, text: x.text ?? S.events.at(-1).text })) S.began ??= S.t; return; }
  if (id === 'consent') no();
  if (isHands({ id, ...x, text: x.text ?? S.events.at(-1).text })) { const again = S.saidNo; no(); if (S.t - (S.told ?? -99) > 4) { S.told = S.t; after(() => { patientSays(again ? rand(['I said no. Take your hands off me.', 'No. Don’t touch me.']) : 'Hey. I’m fine. Don’t touch me.'); if (/firm|later/.test(S.sit?.refuses)) [...S.holds].filter((h) => h.hands && refusing()).forEach(endHold); }, 300); } }
}
/** Answers that depend on how they are at this moment. */
function now(l, said = 0) {
  if (!S.sit) return; const e = P.eased ?? 0; { const t = skills.twist(l, said); if (t !== undefined) return t; } if (l.id === 'hurtQ' && /^(assault|stab|gunshot|bite|humanBite)$/.test(S.sit.condition)) return S.sit.facts.story;
  { const no = refusalReply(S.sit.refuses, S.sit.condition, l.id, { agreed: S.agreed, quit: S.saidNo }); if (no) return no; }
  if (S.sit.condition === 'choking' && P.cleared && l.t === 'What are you feeling right now?') return 'My throat’s sore, but I can breathe.';
  if (l.t === 'What are you feeling right now?' || l.t === 'Is it hard to breathe?' && answer(S.sit, l) !== 'No, my breathing’s fine.') { if (P.shockLevel > 0.35) return 'I’m so cold. I feel like I’m going to pass out.'; if (P.o2 < 86) return 'Can’t… get… any air.'; if (e > 0.55) return 'Better. A lot better than before.'; if (e > 0.3) return 'It’s easing off a bit, I think.'; }
  if (l.t === 'How bad is it, from zero to ten?' && e > 0.3) return e > 0.55 ? 'Maybe a two now.' : 'It’s coming down. Four or so.';
}

/* ---------- helping with a birth (only with the pregnancy pack on) ---------- */
/** Kneel at their feet, with a sheet over them. Everything is felt or heard; nothing under the sheet is ever shown. */
function attend() {
  if (!claim(2)) return; dropHands(); endHold(getHold('birth')); const q = world.near(0.12, 1.45, 0.25, 1), go = () => {
    player.kneel = true; const start = () => { focus = () => (S.birth.baby ? cradle() : new V3(0, 0.35, 0.5)); startHold({ id: 'birth', hands: 2, short: S.birth.baby ? 'with the baby' : 'under the sheet', label: S.birth.baby ? 'With both of them' : 'Helping with the birth', region: 'pelvis', endLabel: 'Leave them',
      place: () => (S.birth.baby && !S.birth.baby.chest ? [{ p: cradle().add(new V3(0.08, 0, 0.06)) }] : []) }); log('birth', 'Got into place to help with the birth', { do: 'ready' }); };
    if (S.covered || S.birth.sheet) return start(); task('Covering them with a sheet', 1.6, 10, 2, () => { S.birth.sheet = S.covered = true; if (S.pose !== 'birth') reposition('birth', POSES.birth, 'Helped them lie back, with their knees bent'); S.covered = true; drape(); redrape = 1.2; sfx.cloth(); start(); });
  };
  player.kneel = false; walk = { x: q.x, z: q.z, then: go }; focus = () => regionPos('pelvis');
}
const TASKS_ = { dry: ['Drying them and rubbing their back', 1.6, 6], wrap: ['Wrapping them up', 1.8, 8], tie: ['Tying the cord', 2.4, 25], rub: ['Rubbing the lower belly', 2, 10], pads: ['Putting pads in place', 1.8, 12], bag: ['Putting the placenta in a bag', 1.8, 12], slip: ['Easing the cord over the head', 1.4, 5], chest: ['Laying them on their parent’s chest', 1.4, 5] };
const DID = { push: 'Told them to push', pant: 'Told them not to push', look: 'Lifted the sheet and checked', hand: 'Supported the head with light pressure', neck: 'Felt around the baby’s neck', slip: 'Slipped the cord over the head', pull: 'Pulled on the baby', back: 'Tried to push it back inside', dry: 'Dried the baby and rubbed their back', flick: 'Flicked the soles of the baby’s feet', listen: 'Checked the baby’s breathing', cpr: 'Started CPR on the baby', wrap: 'Wrapped the baby', chest: 'Laid the baby on their parent’s chest', cord: 'Felt the cord', tie: 'Tied the cord', rub: 'Rubbed the lower belly', pads: 'Put pads against the outside', nurse: 'Suggested nursing', time: 'Wrote down the time of birth', bag: 'Kept the placenta in a bag' };
function birthDo(id) {
  const b = S.birth, live = P, run = () => {
    if (P !== live || S.birth !== b) return; const r = BIRTH.act(b, id); log('birth', DID[id], { do: id, ...(r.harm && { harm: r.harm }), ...(id === 'hand' && { on: b.hand }) }); if (r.text) say(r.text);
    if (id === 'push') say('Push, with this one! Chin down, keep going!', 'You'); if (id === 'pant') { say('Don’t push. Pant for me, short breaths.', 'You'); after(() => P === live && patientSays('Hoo, hoo, hoo…'), 1200); } if (id === 'nurse') say('You can try nursing them, if you’d like.', 'You');
    if (id === 'back' || (id === 'pull' && r.harm)) patientSays('Aah! Stop, stop!'); if (id === 'time') { sfx.write(); jot(`${ui.time(S.t)} baby born`); } if (id === 'cpr') newbornCPR(); if (id === 'chest') focus = () => patient.mark('sternum').clone(); drawHolds();
  };
  const t = TASKS_[id]; if (!t || (id === 'slip' && !(b.loop && b.stage === 'head')) || (id === 'bag' && b.placenta !== 'out')) return run(); if (S.task) return; S.task = { label: t[0], play: t[1], game: t[2], hands: 0, done: run, f: 0 }; sfx.cloth();
}
/** Two fingers and tiny puffs. */
function newbornCPR() {
  endHold(getHold('birth')); const b = S.birth, tell = () => { if (b.baby.cries) { endHold(getHold('newborn')); attend(); } };
  startHold({ id: 'newborn', hands: 2, short: 'doing CPR on the baby', label: 'CPR on the baby', region: 'pelvis', keys: [['Space', 'Push down, two fingers'], ['R', 'Give a tiny puff']], n: 0, press: 0, at: S.t, endLabel: 'Stop', place() { return [{ p: cradle().add(new V3(0, 0.07 - this.press * 0.012, 0.03)), tip: true }]; },
    key(d, k) { if (!d) return; if (k === 'R') { sfx.breathIn(); BIRTH.revive(b, 'breath'); } else { this.n++; this.press = 1; sfx.compress(); BIRTH.revive(b, 'push'); } tell(); }, update(dt) { this.press = Math.max(0, this.press - dt * 6); }, end() { if (this.n) log('birth', `Did ${this.n} compressions on the baby`, { do: 'pushes', count: this.n, t: this.at }); } });
}
const CRY = ['Ohh… here’s another one!', 'It’s coming, it’s coming!', 'Aaah! I can’t do this!', 'Oh… oh no… here it comes!'];
/** The birth goes on, whether or not anyone is ready for it. */
function birthing(dt) {
  const b = S.birth; if (!b || P.arrest) return; for (const e of BIRTH.tick(b, dt)) {
    if (e === 'tight') { patientSays(rand(CRY)); P.hr += 8; } if (e === 'show') { turned('babyShows', 'The baby started to show'); patientSays('I have to push. I have to push!'); } if (e === 'head') { turned('babyHead', 'The head was born', { torn: b.torn }); patientSays('It burns! Aah, it burns!'); }
    if (e === 'born') { turned('born', 'The baby was born'); sfx.cloth(); after(() => S.birth === b && patientSays(b.baby.cries ? 'Oh! Oh, hi, baby…' : 'Is it okay? Why isn’t it crying?'), 2600); }
    if (e === 'cry') { sfx.wail(0.9); turned('babyCry', 'The baby cried'); } if (e === 'placenta') { turned('placenta', 'The placenta came out'); patientSays('Something else is coming… oh. It’s out.'); } if (e === 'gush') { turned('gush', 'Heavy bleeding started after the birth'); patientSays('I feel… really dizzy.'); }
  }
  if (b.lost) { P.volume -= b.lost; b.lost = 0; } if (baby_ && b.baby) { const n = b.baby, g = baby_.group, p = n.chest ? patient.mark('sternum').add(new V3(0, 0.1, 0.02)) : cradle(); if (!g.parent) { g.position.copy(p); scene.add(g); } g.position.lerp(p, Math.min(1, dt * 5)); g.rotation.x = -Math.PI / 2 + (n.chest ? 0.6 : 0.12); baby_.blue = n.cries ? 1 - Math.min(1, (n.pink = (n.pink ?? 0) + dt / 8)) : 1; baby_.crying = !!n.cries && S.t - (n.last ?? 0) < 3; baby_.tick(dt); if (n.cries && S.t - (n.last ?? 0) > (n.chest ? 26 : 11)) { n.last = S.t; sfx.wail(n.chest ? 0.25 : 0.6); } }
}
let baby_ = null;
/** Where the baby lies while you look after them: on the end of the sheet, or a little higher in your hands. */
const cradle = () => new V3(0, getHold('birth') ? 0.2 : 0.1, Math.max(patient.worldOf('footL').z, patient.worldOf('footR').z) + 0.2);

/* ---------- blows, thrusts and what's in the mouth ---------- */
const BLOW = { back: ['blows', 'Back blows', 'back', 'back blow'], belly: ['belly', 'Abdominal thrusts', 'abdomen', 'abdominal thrust'], chest: ['thrust', 'Chest thrusts', 'chest', 'chest thrust'] };
/** Each press of Space is one. You count, as you would for real. */
/** An infant lies face down along your arm for back blows, head low, and on their back for chest thrusts with two fingers. */
function babyBlow(how) {
  const [tech, label, region, one] = BLOW[how]; focus = () => patient.mark('sternum');
  if (startHold({ id: 'blow', tech, hands: 2, short: how === 'back' ? 'holding them face down' : 'on their chest', label, region, n: 0, at: S.t, push: 0, keys: [['Space', `Give one ${one}`]], endLabel: 'Stop',
    place() { const p = how === 'back' ? patient.worldOf('back').add(new V3(0, 0.05, 0)) : patient.mark(how === 'belly' ? 'umbilicus' : 'sternum'), k = Math.sin(Math.min(1, this.push) * Math.PI) * 0.02; p.y += 0.02 - k; return [{ p, tip: how !== 'back' }]; },
    key(d) { if (!d || this.push > 0.35) return; this.n++; this.push = 1; sfx.thump(); if (P.block && hit(P, how, { baby: true })) return freed(); },
    update(dt) { this.push = Math.max(0, this.push - dt * 2.4); },
    end() { if (how === 'back') patient.setPose(poseOf(S.pose)); if (this.n) log('blows', `Gave ${this.n} ${one}${this.n > 1 ? 's' : ''}`, { t: this.at, kind: how, count: this.n }); } }) !== false && how === 'back') { lower(); patient.setPose(POSES.infantBlows); }
}
function blow(how) {
  if (baby()) return babyBlow(how);
  const [tech, label, region, one] = BLOW[how]; if (LYING_NOW()) return no('They’re lying down. You can’t get into position for that.');
  if (UP.includes(S.pose) && player.z > -0.35) { endHold(getHold('blow')); walk = { x: 0.34 * (Math.sign(player.x) || 1), z: -0.5, then: () => blow(how) }; if (Math.abs(player.x) < 0.75 && player.z > 0) walk = { x: 0.85 * (Math.sign(player.x) || 1), z: 0, then: () => blow(how) }; focus = () => regionPos(region); return; }
  if (S.sit?.chair && S.pose === 'sit' && !(Math.abs(player.x) < 0.45 && player.z < -0.45)) { endHold(getHold('blow')); const s = Math.sign(player.x) || 1, behind = { x: 0, z: -0.62, then: () => { player.kneel = false; blow(how); } }; walk = player.z > -0.45 && Math.abs(player.x) < 1.2 ? { x: 0.95 * s, z: -0.75, then: () => (walk = behind) } : behind; focus = () => regionPos(region); return; } // round the back of a wheelchair
  focus = () => regionPos(region).add(new V3(0, 0.12, 0));
  startHold({ id: 'blow', tech, hands: 2, short: 'positioned behind them', label, region, n: 0, at: S.t, push: 0, keys: [['Space', `Give one ${one}`]], endLabel: 'Stop',
    place() { const p = regionPos(region), k = Math.sin(Math.min(1, this.push) * Math.PI) * 0.06; return how === 'back' ? [{ p: p.clone().add(new V3(0.03, 0.02 - k * 0.3, 0)) }] : [{ p: p.clone().add(new V3(-0.03, k * 0.5, 0.05 - k)) }, { p: p.clone().add(new V3(0.03, k * 0.5, 0.06 - k)) }]; },
    key(d) { if (!d || this.push > 0.35) return; this.n++; this.push = 1; sfx.thump(); patient.flinch(region); if (P.block) { sfx.choke(); if (hit(P, how, { large: isLarge(patient.person.look) })) return freed(); } else if (this.n === 1 && alert()) patientSays('Ow! What are you doing?'); },
    update(dt) { this.push = Math.max(0, this.push - dt * 2.4); },
    end() { if (this.n) log('blows', `Gave ${this.n} ${one}${this.n > 1 ? 's' : ''}`, { t: this.at, kind: how, count: this.n }); } });
}
const LYING_NOW = () => !lying().up || S.pose === 'half sitting' || S.pose === 'slump';
function sweepOut() { if (getHold('cpr')) endHold(getHold('cpr')); task('Sweeping the mouth', 1.1, 3, 1, () => { const seen = P.block?.loose || P.fluid > 0.2, food = P.block?.loose; if (P.fit > 0) ouch('face', true); sweep(P); log('sweep', seen ? 'Swept out what was in the mouth' : 'Swept the mouth with a finger', { found: !!seen }); if (food) freed(); mouth(); }); }
function pinchNose() { if (startHold({ id: 'nose', hands: 1, short: 'pinching the nose', label: 'Pinching the nose', region: 'face', extra: FAST, place: () => [{ p: patient.mark('mouth').lerp(patient.mark('eyes'), 0.42), tip: true }] })) log('pinchNose', 'Pinched the soft part of the nose'); }
function offRings() { const r = /^hand/.test(target()?.region) ? target().region : sideNear('hand'); task('Taking off rings and watch', 1.6, 12, 2, () => { log('jewel', `Took off rings and a watch from the ${REGION_NAME[r].toLowerCase()}`, { region: r }); if (hurt(r) || S.sit?.mark?.region === r) ouch(r, true); }); }
/** Something's stuck in the wound, or showing through it. You can see it, so you can choose what to do about it. */
function onObject(id, r) {
  const w = P.wound, bowel = /bowel|eyeball/.test(w.object), eye = w.object === 'eyeball', put = (text, more) => () => task('Placing the dressing', 1.6, 15, 2, () => { const n = (D(r).layers = (D(r).layers ?? 0) + 1); if (!more.wet || !bowel) D(r).pad = id; spend(id); sfx.cloth(); if (more.around && !bowel) { const c = w.pt.rest; for (const k of [-1, 1]) patient.addPad('ring' + k + n, { region: r, rest: [c[0], c[1] + 0.036 * k, c[2]] }, { radius: 0.024, layer: n + 2 }); w.rate *= 0.55; } else patient.addPad('pad' + r + n, w.pt, { radius: 0.062, layer: bowel ? 4 : n, color: more.wet ? '#d9dcd6' : undefined }); if (more.over && !bowel) ouch(r, true); log('dressing', text, { region: r, around: !!more.around, moist: !!more.wet }); });
  choose(ITEM_NAME[id], [['Lay it over the top', 'pad', put(`Laid a dressing over the ${eye ? 'eye' : bowel ? 'open belly' : 'object'}`, { over: true })], ['Wet it, then lay it on loosely', 'pad', put('Laid a moist dressing on loosely', { wet: true })], ['Build it up around the sides', 'pad', put('Built up dressings around the sides', { around: true })],
    [bowel ? 'Push it back in first' : 'Take the object out first', 'pad', () => task(bowel ? 'Pushing it back' : 'Pulling it out', 1.6, 8, 2, () => { patient.remove('object'); if (eye) { P.seen.eyeOut = null; patient.setSeen(P.seen, MARKS); } if (P.seen?.stuck) { P.seen.stuck = P.seen.stuck.filter((x) => x.kind !== 'hook'); patient.setSeen(P.seen, MARKS); } w.object = null; w.rate = w.rate * 2 + 150; w.spread = 0.3; ouch(r, true); bloody(); log('pull', eye ? 'Pushed the eye back in' : bowel ? 'Pushed the bowel back in' : 'Pulled the object out', { region: r }); })]]);
}
function carePart(what, it) {
  if (what === 'limb') { const did = (text, good) => () => task('Looking after what’s in the towel', 2.2, 40, 2, () => { it.group.visible = false; log('part', text, { good }); }); return choose('Bundled towel', [['Put it straight into ice', 'pad', did('Put the severed part straight into ice', false)], ['Wrap it in damp gauze, seal it in a bag, keep the bag cool', 'pad', did('Wrapped the severed part, bagged it and kept it cool', true)], ['Wash it under the tap', 'pad', did('Washed the severed part', false)]]); }
  const f = what === 'finger', done = (text, good) => () => task(f ? 'Looking after the finger' : 'Looking after the tooth', 1.8, 25, 2, () => { it.group.visible = false; log('part', text, { good }); });
  choose(f ? 'Finger' : 'Tooth', f ? [['Put it straight into ice', 'pad', done('Put the finger straight into ice', false)], ['Wrap it in damp gauze, seal it in a bag, keep the bag cool', 'pad', done('Wrapped the finger, bagged it and kept it cool', true)], ['Wash it and put it in water', 'pad', done('Put the finger in water', false)]]
    : [['Scrub it clean', 'pad', done('Scrubbed the tooth clean', false)], ['Wrap it in dry tissue', 'pad', done('Wrapped the tooth in dry tissue', false)], ['Hold it by the crown and keep it in milk or damp gauze', 'pad', done('Kept the tooth moist, holding it by the crown', true)]]);
}

/* ---------- their own medicines ---------- */
function openTheirs() {
  const m = S.theirs; sfx.zip(); log('belongings', 'Looked through their bag');
  show('B', { title: 'Their bag', cls: 'theirs low', make: (b) => PANEL.theirs(b, ['juice', ...['epi', 'inhaler', 'nitro', 'pills'].filter((k) => k in m)].map((id) => ({ id, name: MEDS[id].name, left: m[id] ?? 0, label: id === 'pills' ? `${S.sit.meds.pills} ${patient.person.name}.` : id === 'juice' ? MEDS[id].label : 'There’s a pharmacy label on it.', held: S.item === id, run: () => { dropHands(); S.item = id; sfx.cloth(); hidePanels(); drawHolds(); if (/epi|inhaler|nitro/.test(id)) ownLabel(id); } }))) });
}
/** The pharmacy label, as it's taken out. Whether anything on it matters is up to you. */
function ownLabel(id) {
  const g = S.sit?.tag, own = patient.person.name.toUpperCase().split(' '), name = (id !== 'epi' && g?.name) || `${own[0][0]}. ${own.slice(1).join(' ') || own[0]}`; log('medCheck', `Read the label on the ${MEDS[id].name.toLowerCase()}`, { med: id });
  show('PICK', { title: 'The label', cls: 'labelp', make: (b) => `<div class="medlabel"><b>${ui.esc(name)}</b>${MEDS[id].label.split(/(?<=\.) (?=[A-Z0-9])/).map((l) => `<p>${ui.esc(l)}</p>`).join('')}<p>Expires ${id === 'epi' ? '2028-06' : g?.exp ?? '2028-06'}</p></div><div class="foot">${b({ label: 'Keep it in your hand', cls: 'btn main', run: () => hidePanels() })}${b({ label: 'Put it back', cls: 'btn', run: () => { S.item = null; hidePanels(); drawHolds(); } })}</div>` });
}
const usedUp = (id) => { if (--S.theirs[id] <= 0) S.item = null; drawHolds(); };
function drink(what) {
  log('drink', what === 'water' ? 'Gave them water to drink' : 'Gave them juice to drink'); if (P.loc !== 'A' || P.arrest) { P.fluid = Math.max(P.fluid ?? 0, 0.6); sfx.gurgle(); return; } if (mute()) return; if (what === 'juice') { log('sugar', 'Gave them sugar'); giveMed(P, 'sugar'); usedUp('juice'); } after(() => patientSays('Thanks.'), 700);
}
function giveTo(id, r) {
  if (!S.sit) return; const face = kind(r) === 'face' || kind(r) === 'head';
  if (id === 'epi') {
    if (face) return no('That can’t go there.'); if (S.holds.some((h) => h.id === 'inject')) return no('You’re already holding one against them.'); return startHold({ id: 'inject', hands: 1, short: 'holding the auto-injector', label: `Auto-injector on the ${REGION_NAME[r].toLowerCase()}`, region: r, secs: 0, down: false, fired: false, keys: [['Space', 'Push it in and hold']], endLabel: 'Take it away', place: () => [{ p: regionPos(r) }],
      key(d) { this.down = d; if (d && !this.fired) { this.fired = true; sfx.click(); patient.flinch(r); if (alert()) patientSays('Ow!'); } else if (!d && this.fired) endHold(this); }, update(dt) { if (this.down) this.secs += dt; },
      end() { if (!this.fired) return; const site = kind(r) === 'thigh', good = site && this.secs >= 2; usedUp('epi'); giveMed(P, 'epi', { good: site ? (good ? 1 : 0.6) : 0.35 }); log('epi', `Used their epinephrine auto-injector on the ${REGION_NAME[r].toLowerCase()} for ${Math.max(1, Math.round(this.secs))} seconds`, { good: site, region: r }); } });
  }
  if (!face) return no('That goes in the mouth.'); if (id === 'juice') return task('Helping them drink', 1.8, 25, 1, () => drink('juice'));
  if (P.loc !== 'A' || P.arrest) return no('They’re not awake enough to take it.'); if (mute()) return no('They can’t breathe it in.');
  if (id === 'pills') return task('Giving a tablet', 1.4, 15, 1, () => { usedUp('pills'); log('pills', 'Gave one of their tablets'); });
  if (id === 'nitro') return task('One spray under the tongue', 1.4, 10, 1, () => { S.mouthUntil = S.t + 0.8; sfx.puff(); usedUp('nitro'); giveMed(P, 'nitro', { edDrug: S.sit.edDrug }); log('nitro', 'Helped them take one spray of their nitroglycerin', { stand: S.pose === 'stand' }); });
  startHold({ id: 'puffer', hands: 1, short: 'holding the inhaler', label: 'Helping with the inhaler', region: 'face', steps: [], best: 0, n: 0, pressed: 0, keys: [['Space', 'Press the canister as they breathe in'], ['Enter', '“Hold your breath”'], ['R', 'Shake it'], ['U', '“Breathe all the way out”']], endLabel: 'Stop', place: () => [{ p: patient.mark('mouth'), tip: true }],
    settle() { if (!this.pressed) return; const g = puffGrade(this.steps, this.held); this.pressed = 0; this.n++; this.best = Math.max(this.best, g); giveMed(P, 'inhaler', { good: g }); this.steps = this.steps.includes('shake') ? ['shake'] : []; this.held = false; },
    key(d, k) { if (!d) return; if (k === 'R') { this.settle(); sfx.shake(); this.steps.push('shake'); } else if (k === 'U') { this.settle(); say('Breathe all the way out.', 'You'); this.steps.push('out'); breathV = 0.15; } else if (k === 'Enter') { say('Hold your breath. Good.', 'You'); if (this.pressed) { this.held = true; this.settle(); } } else { this.settle(); if (S.theirs.inhaler <= 0) return no('It’s empty.'); S.theirs.inhaler--; sfx.puff(); breathV = 0.8; this.pressed = S.t; } },
    end() { this.settle(); if (this.n) log('inhaler', `Helped them take ${this.n} puff${this.n > 1 ? 's' : ''} of their inhaler`, { good: this.best, count: this.n }); if (S.theirs.inhaler <= 0) S.item = null; } });
}

/* ================= AED ================= */
function placeAED(x, z) { S.aed = { on: false, state: 'closed' }; const p = prop('aed', 'AED', aedUnit(), x, z, -0.6); S.aed.prop = p; log('aedHere', ''); }
function openAED() {
  const a = S.aed;
  show('AED', { title: 'AED', bare: true, cls: 'aedp low', make: (b) => `<button class="x" data-a="close">Close ${ui.kbd('Esc')}</button>` + PANEL.aed(b, { on: a.on, msg: a.msg, analysing: a.state === 'analysing', armed: a.state === 'armed', placed: S.pads.length,
    power: () => { if (a.on) return; a.on = true; sfx.beep(); a.prop.group.userData.screen.material.emissiveIntensity = 0.9; log('aedOn', 'Turned on the AED'); aedSays('Apply pads to patient’s bare chest.'); if (S.pads.length > 1) analyse(); openAED(); },
    pads: () => { if (S.pads.length > 1) return; if (!S.pads.length) S.padKind = 'adult'; S.item = 'pads'; hidePanels(); drawHolds(); },
    child: (S.sit?.childPads || S.level === 'mfr') && (() => { if (S.pads.length) return; S.padKind = 'child'; S.item = 'pads'; hidePanels(); drawHolds(); }), again: () => { if (a.on && S.pads.length > 1) analyse(); },
    clear: () => { a.clear = S.t; say('Everyone clear!', 'You'); log('clear', 'Called everyone clear'); }, shock: deliver }) });
}
const aedSays = (t) => { S.aed.msg = t; if (S.panel === 'AED') openAED(); say(t, 'AED'); audio.speak(t, 0.7, 'aed'); };
const touching = () => S.holds.some((h) => h.hands > 0);
function aedReady() { if (S.aed?.on) analyse(); }
function analyse() {
  if (loosePads(S.sit?.chest, S.prep, S.pads)) { S.pads.forEach((_, i) => patient.remove('aed' + (i + 1))); S.pads = []; S.padAt = []; log('padsOff', 'The pads didn’t stick'); return aedSays('Check electrode pads. Press pads firmly to dry, bare skin.'); }
  const a = S.aed; a.state = 'analysing'; a.at = S.t; a.next = null; a.moved = false; aedSays('Analysing heart rhythm. Do not touch the patient.'); log('aedAnalyse', 'AED analysed the rhythm');
}
/** The O₂ monitor's own little screen, for as long as it's clipped on. It follows what the sensor would show: it lags a few seconds, and loses the signal on cold hands. */
const sat = { o: null, hr: null, at: -9, w: 0 };
function monitor(now) {
  const el = $('sat'), on = !!S.oxi && !S.ended && !S.over; el.hidden = !on; if (!on) return; if (!now && S.t - sat.at < 1 && S.t >= sat.at) return; const o = oximeter(P), shaky = !!getHold('cpr') || partner?.job?.task === 'cpr'; if (now || sat.at < 0) { sat.o = o; sat.hr = P.hr; }
  sat.at = S.t; if (o === null || shaky) sat.o = null; else { sat.o = sat.o === null ? o : sat.o + (o - sat.o) * 0.35; sat.hr += (P.hr * (P.irregular ? 0.86 + Math.random() * 0.24 : 1) - sat.hr) * 0.35; }
  const none = sat.o === null; $('satO').textContent = none ? '--' : Math.round(sat.o); $('satH').textContent = none ? '--' : Math.round(sat.hr); el.classList.toggle('none', none); el.style.setProperty('--beat', `${(60 / Math.max(30, sat.hr || 60)).toFixed(2)}s`);
}
/** Once it's on, it checks the heart again by itself every 2 minutes. */
const RECHECK = 120;
function tickAED() {
  const a = S.aed; if (!a) return;
  if (a.state === 'analysing') {
    if (touching() && !a.moved) { a.moved = true; aedSays('Motion detected. Stop motion.'); a.at = S.t; } if (!touching()) a.moved = false;
    if (S.t - a.at > 5 && !touching()) {
      if (shockable(P)) { a.state = 'armed'; sfx.charge(); a.prop.group.userData.btn.material.emissiveIntensity = 1.4; aedSays('Shock advised. Stand clear. Press the flashing button now.'); openAED(); } else { a.state = 'idle'; a.next = S.t + RECHECK; aedSays(P.arrest ? 'No shock advised. Begin CPR.' : 'No shock advised.'); }
    }
  } else if (a.on && a.state !== 'armed' && a.next && S.t >= a.next && S.pads.length > 1) analyse();
}
function deliver() {
  const a = S.aed; if (a.state !== 'armed') return no('The button isn’t lit.');
  if (touching()) return no('You’re still touching the patient.');
  if (world.leak?.on && world.leak.away() < CLEAR) return hurtBy('leak');
  a.state = 'idle'; a.next = S.t + RECHECK; a.prop.group.userData.btn.material.emissiveIntensity = 0; sfx.shock(); jolt = 1; log('shock', 'Delivered a shock' + (a.clear > S.t - 12 ? '' : ' without calling clear')); hidePanels();
  shock(P); after(() => aedSays('Shock delivered. Begin CPR.'), 900);
}
let jolt = 0;

/* ================= talking ================= */
/** What they'd say to a line: from this call's facts, or the usual reply. */
const reply = (l, said = 0, plain = false) => {
  const set = (S.sit ? mindSays(S.sit, l.key === 'story' ? 'story' : l.id, S.events) : undefined) ?? now(l, said) ?? (l.id === 'sampleS' && !said && !plain && (P.eased ?? 0) < 0.3 && P.shockLevel < 0.35 ? modest(S.sit) ?? undefined : undefined); if (set !== undefined || !S.sit) return set ?? (l.key ? STORY[l.key]() : l.a);
  const a = answer(S.sit, l); if (plain || /^(language|deaf|speech|dementia)$/.test(S.sit.skill?.id)) return a ?? (l.key ? STORY[l.key]() : l.a); return vary(S.sit, l.t, a ?? (l.key ? STORY[l.key]() : l.a), { said, base: a !== undefined || !!l.key, season: seasonOf(S.sit) });
};
/** Too young, or too upset, to use words. */
const tiny = () => !!(S.sit?.kid && S.sit.mute);
/** q: { id, said } when it's an answer to you. Someone who can't simply talk answers in another way: see skillplay.js. */
function patientSays(t, q) { if (mute()) return Promise.resolve(); { const v = S.sit && !P.block && skills.voice(t, q); if (v) return v; } if (tiny()) { if (S.t - (S.cried ?? -9) > 2) { S.cried = S.t; sfx.wail(0.8); patient.talk = 1.1; } log('answered', 'The child looked at you and cried'); return Promise.resolve(); } if (P.block) { sfx.cough(); t = rand(['Hhk… hhk…', 'Can’t… hhk…', 'Hrrk… stuck…']); } say(t, 'Patient'); const heard = audio.speak(t, 1.0, 'patient'); log('answered', 'The patient answered'); patient.talk = 0.5 + t.length * 0.05; return heard; }
const firstName = () => patient.person.name.split(' ')[0], partName = (x) => REGION_NAME[x.region].toLowerCase();
const STORY = {
  story: () => (P.wound ? 'I fell on some broken glass.' : P.injury ? 'I tripped and came down hard.' : 'Nothing, really. I’m here so you can practise.'),
  symptom: () => (P.wound ? `My ${partName(P.wound)} hurts, and I feel a bit light-headed.` : P.injury ? `My ${partName(P.injury)} really hurts.` : 'I feel fine, thanks.'),
  pain: () => (P.wound || P.injury ? `My ${partName(P.wound ?? P.injury)}.` : 'It doesn’t hurt anywhere.'),
  name: () => `${patient.person.name}.`,
  onset: () => 'Yes, right when it happened.', worse: () => 'It’s worse when I move.', quality: () => 'It throbs.', spread: () => 'No, just there.', lasted: () => 'Since it happened. About the same.',
  weeks: () => (S.sit?.weeks ? `Yes. ${S.sit.weeks} weeks.` : patient.person.sex === 'female' ? 'No.' : 'No, I’m not.'), first: () => (S.sit?.weeks ? (S.sit.first ? 'Yes, my first.' : 'No, my second.') : 'I’m not pregnant.'), problems: () => (S.sit?.weeks ? (S.sit.condition === 'eclampsia' ? 'My blood pressure’s been high.' : 'No, everything’s been fine until now.') : 'I’m not pregnant.'),
  apart: () => (S.birth ? 'They don’t stop! A minute, maybe less!' : S.sit?.condition === 'labour' ? 'Eight minutes, about.' : 'I’m not having any.'), urge: () => (S.birth ? 'Yes! I can’t hold it!' : 'No.'),
  score: () => (P.wound ? 'About a six.' : P.injury ? 'Eight, if I move it.' : 'Zero.'),
};
/** What you can call out to a whole scene. */
const CALL_ALL = [['walkers', 'If you can walk, get up and come over here to me.'], ['say', 'Everyone else, stay where you are. We’re coming to each of you.'], ['say', 'If you’re not hurt, please help someone who is.']];
function openTalk() {
  const who = [['patient', 'Patient'], ...(mci.on() ? [['all', 'Everyone']] : []), ...npcs.filter((n) => !n.extra || n.id === S.talkTo).map((n) => [n.id, nName(n)])], all = mci.on() && S.talkTo === 'all', n = npcs.find((x) => x.id === S.talkTo), to = (id) => () => { S.talkTo = id; openTalk(); };
  const topics = n?.partner ? npcRows(n).reduce((a, l) => (l.sec ? a.push({ topic: l.sec, lines: [] }) : a.at(-1).lines.push({ ...l, key: true }), a), []) : all ? [{ lines: CALL_ALL.map(([id, t]) => ({ label: t, key: true, run: () => { say(t, 'You'); hidePanels(); log(id, `Called out: “${t}”`); } })) }] : n ? [{ lines: npcRows(n).map((l) => ({ ...l, key: true })) }] : [...skills.calming(), ...TALK.filter((t) => shown(t)).map((t) => ({ topic: t.topic, lines: t.lines.filter((l) => !l.mfr || S.level === 'mfr').map((l) => ({ label: l.t, run: () => speakLine(l) })) }))];
  show('T', { title: 'Talk', cls: n?.partner ? 'talk orders' : 'talk', make: (b) => PANEL.talk(b, who.map(([id, label]) => ({ label, on: id === (n ? n.id : 'patient'), run: to(id) })), topics) }).tab = to(who[(who.findIndex((w) => w[0] === (n ? n.id : 'patient')) + 1) % who.length][0]);
}
function speakLine(l) {
  if (l.move) return askCSM(l);
  const said = (S.said[l.t] = (S.said[l.t] ?? -1) + 1); say(l.t, 'You'); const got = skills.got(l.t); if (!got.ok) { log('unheard', `Said: “${l.t}”`, { want: l.id }); return skills.missed(got.why, l.t); } if (got.via === 'lips') log('lips', 'Spoke briefly, where they could see your face');
  log(l.id, `Said: “${l.t}”`, l.id === 'hurtQ' || l.id === 'safeQ' ? { near: skills.near() } : {}); if (l.id === 'hurtQ' && child()) log('accuse', 'Asked a child if somebody had hurt them'); if (l.id === 'risks') log('repeatBack', ''); // the listed line asks for both
  after(() => {
    if (mute()) return; if (P.loc === 'A') return patientSays(reply(l, said), { id: l.id, said: l.t });
    if (P.loc === 'V') { patient.lidHold = S.t + 2.4; return say(l.key === 'name' ? `${firstName().slice(0, 2)}… ${firstName()}.` : l.v && Math.random() < 0.5 ? l.v : rand(['Mmh…', 'Wha…?', 'Mm… tired…', 'I… no…', 'Huh…?', ...(/day/.test(l.t) ? ['Mmh… Monday?', 'What… day?'] : [])]), 'Patient'); }
  }, 900 + l.t.length * 22);
}

/* ================= speaking out loud ================= */
/** voice, type or list: what the player chose, as far as this page allows it. */
const talkMode = () => (S.set.talk === 'list' ? 'list' : S.set.talk === 'voice' && voice.mic ? 'voice' : 'type');
const mic = { on: null, busy: 0, wait: null, turns: 0 };
/** kind: 'people' or '911'. auto: the question this answers, when the microphone opens by itself. */
function talk(kind, auto) {
  if (auto && mic.on) return;
  if (mic.on) { const same = mic.on.kind === kind; if (mic.on.typed) return; if (same && mic.on.auto && !mic.on.text) { mic.on.down = performance.now(); return; } if (same) return V.finish(); V.cancel(); } // it may have just opened by itself: keep listening
  const w = auto ?? (mic.wait?.kind === kind ? mic.wait : null); mic.wait = null; if (!w) mic.turns = 0;
  const n = kind === 'people' ? (!auto && hover?.type === 'npc' ? hover.npc : npcs.find((x) => x.id === w?.look)) : null, m = (mic.on = { kind, at: S.t, down: performance.now(), text: '', touch: kind === 'people' ? touchFact() : null, contact: contact(), to: kind === '911' ? '911' : n ? nName(n) : 'the patient', look: n ? n.id : 'patient', typed: talkMode() === 'type', question: w?.question, auto: !!auto });
  if (S.intro) { S.intro = 0; drawHolds(); }
  if (m.typed) return drawMic();
  if (!voice.allowed) freeCursor(); // the browser is about to ask
  V.listen({ patience: auto ? 7000 : 9000, ready() { m.ready = true; drawMic(); if (S.lent && !ui.active) lookFreely(); }, update(t) { m.text = t; drawMic(); },
    done(t) { mic.on = null; drawMic(); t ? send(m, t) : auto || no('Nothing was heard. Try again.'); },
    fail(why) { mic.on = null; drawMic(); if (S.lent && !ui.active) lookFreely(); if (auto && voice.mic && why !== 'hidden') return holdFor(auto, why === 'no_gesture' && !auto.pressed); if (why === 'hidden' || why === 'stopped') return; if (!voice.mic) { no('The microphone isn’t available here, so type instead.'); return talk(kind); } no(why === 'dismissed' ? 'The microphone wasn’t allowed yet. Try again to be asked.' : 'The microphone didn’t work just now. Try again.'); } });
  drawMic();
}
/** Someone asked you something: once they've finished speaking, listen for your answer. */
function awaitAnswer(kind, look, to, question, heard) {
  const w = (mic.wait = { kind, look, to, question });
  heard.then(() => { if (mic.wait !== w || S.ended) return; talkMode() === 'voice' ? talk(kind, w) : holdFor(w); });
}
/** The browser may only open the microphone on a key press. Then your next key or click does it, whatever else that key does. */
function holdFor(w, armed) { mic.wait = Object.assign(w, { shown: true, armed }); drawMic(); setTimeout(() => { if (mic.wait === w) { mic.wait = null; drawMic(); } }, 12000); }
function answerNow(e) {
  const w = mic.wait; if (!w?.armed || !e.isTrusted || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName) || /^(escape|shift|control|alt|meta|capslock|t|p|x)$/i.test(e.key ?? '')) return;
  w.pressed = true; talk(w.kind, w);
}
addEventListener('keydown', answerNow, true); addEventListener('pointerdown', (e) => tap.on || answerNow(e), true); addEventListener('click', (e) => tap.on && answerNow(e), true); // a phone only counts a finished tap
function hush() { if (!mic.on) { const shown = mic.wait?.shown; mic.wait = null; if (shown) drawMic(); return !!shown; } if (!mic.on.typed) V.cancel(); mic.on = null; drawMic(); canvas.focus({ preventScroll: true }); return true; }
function drawMic() { ui.mic(mic.on, mic.busy, mic.on?.typed && ((t) => { const m = mic.on; mic.on = null; drawMic(); canvas.focus({ preventScroll: true }); if (t) send(m, t); }), mic.wait?.shown && mic.wait); }
/** What the patient feels being touched, for Claude. */
function touchFact() {
  const c = contact(); if (!c || P.loc !== 'A' || P.arrest) return null;
  return c.covered ? 'a hand on their shoe' : c.numb ? 'something, but it tingles and they can’t tell what' : `their ${sideOf(c.region) === 'L' ? 'left ' : sideOf(c.region) === 'R' ? 'right ' : ''}${c.digit ?? partName(c).replace(/^(left|right) /, '')}`;
}
const JOB = { call: 'on the phone with 911', aed: 'away, fetching the AED', head: 'kneeling and holding the patient’s head', press: 'kneeling and pressing on the wound', roll: 'kneeling and holding the patient on their side', traffic: 'standing guard and holding everything back' };
function patientFacts() {
  if (P.loc !== 'A' || P.arrest || P.block) return [];
  return TALK.filter((t) => shown(t)).flatMap((t) => t.lines).filter((l) => l.key in STORY || /^(sample|orient|pain|moi|lossC|when|breathQ|consent|preg|fast|asaQ|bleedQ|injuryQ|doseQ|edQ)/.test(l.id)).map((l) => [l.t, reply(l, 0, true)]);
}
const sawWhat = (n) => (S.sit ? saw(S.sit, n?.parent, S.events.filter((e) => e.id === 'moi' && e.by === 'parent').length) : P.wound ? 'I heard glass break, then they were on the ground.' : P.injury ? 'They tripped on the edge and went down hard.' : 'No, they were just lying there when I got here.');
/** Your words go to Claude, which answers as the person you meant and notes what you covered. */
async function send(m, said) {
  const now = P, c = S.call, chat = S.chat.slice(-14), quote = `Said: “${said}”`, call = m.kind === '911', turns = mic.turns, turn = (mic.turn = {}), closing = call && wrapUp(c);
  say(said, call ? 'You, to 911' : 'You');
  const lines = call ? [] : PLAIN.linesFor(said, TALK.filter((t) => shown(t)).flatMap((t) => t.lines)), asked = { id: lines[0]?.id, said };
  if (S.sit && (call ? skills.skill()?.id === 'language' && asksInterpreter(said) && (skills.interpreter(), log('report', 'Told 911: they don’t speak English', { claim: 'talking with them: doesn’t speak English', t: m.at }), true) : skills.heard(said, m.look, lines))) { if (S.lent && !ui.active && !mic.on) lookFreely(); return; }
  mic.busy++; drawMic();
  { const a = S.angry, n = a && !a.over && a.n; if (n && !call && (m.look === n.id || Math.hypot(n.h.pos.x - player.x, n.h.pos.z - player.z) < 3.2 && m.look !== 'patient' && !npcs.some((x) => x.id === m.look && x !== n))) { const how = tone(said); if (how.length) { m.soothed = true; if (how[0] !== 'sting') log('calm', `Said: “${said}”`); const was = a.heat; settleDown(n, !!voice.ai, how.length === 1 ? how[0] : how); a.stung = a.heat > was; } } }
  if (partner && !call && !/\?/.test(said) && said.split(/\s+/).length <= 10 && !(m.look && m.look !== 'patient' && m.look !== partner.id)) { // a plain order: they just do it, with no wait
    const heardIt = heardOrders(said, { partner: true }).length ? PLAIN.partnerOrders(said) : answered(said), k = heardIt?.tags.filter((x) => x !== 'stop' || partner.job) ?? []; if (k.length && k.every((x) => LABELS[x] || BACK[x] || x === 'stop')) { mic.busy--; drawMic(); partnerDoes({ tags: k, order: heardIt.order, say: '' }); if (S.lent && !ui.active && !mic.on) lookFreely(); return; }
  }
  const hands = S.holds.filter((h) => h.hands).map((h) => h.label.toLowerCase()).join(', ') || 'free', p = patient.person;
  const prompt = call ? callPrompt({ ...c, chat, said })
    : scenePrompt({ said, chat, hands, enough: turns >= 2, lookingAt: m.look, aed: S.aed ? 'already here, beside the patient' : npcs.some((n) => n.job?.type === 'aed') ? 'someone is fetching it' : `${S.sit?.aed ?? 'there is one on the wall in the community hall'}, and the bystanders know that`,
      ...(S.sit && { place: `${S.sit.occasion}, ${S.sit.where}. ${S.sit.weather === 'indoor' ? 'Indoors' : `${S.sit.time}, ${S.sit.weather}`}` }),
      patient: { name: p.name, manner: S.sit && P.loc === 'A' ? mannerOf(S.sit).tell : '', age: p.age < 1 ? ageText(p.age) : p.age, sex: p.sex, loc: P.arrest ? 'U' : tiny() && P.loc === 'A' ? 'tiny' : P.loc === 'A' && P.block ? (P.block.mild ? 'coughing' : 'mute') : P.loc, facts: patientFacts(), stance: P.loc === 'A' ? mindStance(S.sit, S.events) || [stance(S.sit?.refuses, S.sit?.condition, S.agreed, S.saidNo), SKILLS.stance(S.sit, S.ways), skills.raging() ? 'The patient is furious with everyone, for no medical reason. They tell the trainee to stay away.' : '', modestStance(S.sit)].filter(Boolean).join(' ') : '', pose: POSE[S.pose] ?? S.pose }, partner: partner && { id: partner.id, name: partner.real, doing: partner.job ? TASKS[partner.job.task]?.did ?? partner.job.type : S.walked ? 'kneeling nearby, ready' : 'walking with the trainee', bags: [...S.kit].map(kitName).join(', ') || 'none' }, people: npcs.filter((n) => !n.partner).map((n) => ({ id: n.id, look: n.short, name: n.real, doing: (n.job?.type === 'angry' ? (S.angry.temper === 'hostile' ? `aggressive and shouting at the trainee to get away from the patient. Won’t help yet. ${S.angry.deaf ? 'Nothing anyone says gets through to them' : S.angry.stung ? 'The trainee just made it worse: they snap back' : S.angry.heard.length ? 'They’re starting to listen: still tense, but quieter, and they ask one hard question back' : 'They haven’t been given a reason to listen'}` : 'very upset and shouting that the patient isn’t being helped. Softens if spoken to kindly or given something to do') : null) ?? JOB[n.job?.type] ?? { phone: 'on the phone with a relative, not with 911', film: 'filming the patient on their phone. Stops, a bit embarrassed, if asked', panic: 'panicking, pacing, close to tears. Steadier once spoken to kindly or given a job', worry: 'standing nearby, worried', lean: 'crowding in to see. Steps back if asked', calmed: 'was angry, and has just calmed down. Agrees, embarrassed, and stays back' }[n.mood] ?? 'standing nearby, watching', saw: sawWhat(n), ...(n.kin && { more: SKILLS.kinKnows(S.sit) }), ...(n.parent && { knows: S.sit.says, ...(S.sit.worry && { again: STORY_.again }) }) })), touch: m.touch });
  let who = null, heard = null;
  const hear = (r) => {
    if (clock.held()) return after(() => hear(r)); if (P !== now || (call && S.call !== c)) return; who = r.who; if (!r.say || !who) return;
    if (call) return (heard = disp(r.say));
    if (who === 'patient') { if (P.arrest || mute() || !/[AV]/.test(P.loc)) return; if (P.loc === 'A') return (heard = patientSays(r.say, asked)); patient.lidHold = S.t + 2.6; audio.speak(r.say, 1, 'patient'); return say(r.say, 'Patient'); }
    const n = npcs.find((x) => x.id === who); if (n) heard = npcSay(n, r.say);
  };
  try {
    if (!call && P.loc === 'V' && !P.arrest) patient.lidHold = S.t + 2.4;
    const r = voice.ai ? await V.ask(prompt, hear).catch((e) => { if (voice.ai) throw e; return plainly(m, said, hear); }) : await plainly(m, said, hear); await clock.running(); if (P === now && (!call || S.call === c)) {
      if (call) return heardBy911(r, m, closing, heard);
      carryOut(r, m, quote); const n = npcs.find((x) => x.id === who);
      if (heard && turns < 2 && asksBack(r.say) && mic.turn === turn && !mic.on) { mic.turns = turns + 1; awaitAnswer('people', who, n ? nName(n) : 'the patient', r.say, heard); }
    }
  } catch (e) {
    no(e?.code === 'rate_limited' ? (e.reason === 'usage_limit' ? 'You’ve reached your Claude usage limit for now. Choose “Pick from a list” in Settings to keep going.' : 'That was a lot of talking at once. Wait a moment, then try again.') : 'They didn’t catch that. Say it again.');
  } finally { mic.busy--; drawMic(); if (S.lent && !ui.active && !mic.on) lookFreely(); }
}
/** With no Claude on the page: your words are matched to what people here can be asked, and they answer with what's true of them. */
async function plainly(m, said, hear) {
  const now = P; await new Promise((r) => after(r, 450)); if (P !== now) return { who: null, say: '', tags: [], reports: [] };
  if (m.kind === '911') { const c = S.call; c.want ??= c.update || c.told.svc ? null : 'svc'; const r = PLAIN.takeCall(c, said, S.sit?.where ?? 'the park, on the plaza by the community hall'); hear(r); return r; }
  const r = { who: null, say: '', tags: PLAIN.covers(said), reports: [], plain: true }, tag = (...x) => r.tags.push(...x), done = (who, say) => { r.who = who; r.say = say ?? ''; r.tags = [...new Set(r.tags)]; if (r.say) hear(r); return r; };
  const at = npcs.find((n) => n.id === m.look), around = npcs.filter((n) => !n.partner && !/angry|gone/.test(n.job?.type)), want = PLAIN.favour(said), lines = PLAIN.linesFor(said, TALK.filter((t) => shown(t)).flatMap((t) => t.lines));
  if (m.soothed) return done(null); if (asksRoom(said) || asksNoFilm(said)) return at && !at.partner && asksRoom(said) && !npcs.some((x) => x.extra) ? done(at.id, 'Sure. Sorry.') : done(null); // the crowd, or whoever is filming, answers in carryOut
  if (partner && (m.look === partner.id || !at)) { // orders, and questions for your partner
    const o = PLAIN.partnerOrders(said), mine = m.look === partner.id || new RegExp(`\\b(${partner.real.split(' ')[0]}|partner)\\b`, 'i').test(said); if (o.tags.length && (mine || !lines.length)) { tag(...o.tags); if (o.order) r.order = o.order; r.who = partner.id; return r; }
    if (m.look === partner.id) { const last = S.chat.findLast((c) => c[0] === nName(partner) && /\d|pupil|lung|feel/i.test(c[1])); return done(partner.id, PLAIN.askedOf(said) === 'name' ? `${partner.real.split(' ')[0]}. Same as it was this morning.` : /\?|^(what|how|did|is|are)\b/i.test(said) ? last?.[1] ?? 'I haven’t checked yet.' : 'Sorry, say that again?'); }
  }
  const n = at ?? (want && want !== 'stop' ? around.filter((x) => !x.job).sort((a, b) => a.h.pos.distanceTo(player) - b.h.pos.distanceTo(player))[0] ?? around[0] : null);
  if (n && !n.partner) return done(n.id, toBystander(n, said, want, lines, tag));
  for (const l of lines) tag(l.id === 'csm' ? 'csmMove' : l.id); if (/repeat|say (that|it) back|own words/i.test(said) && lines.some((l) => l.id === 'risks')) tag('repeatBack'); r.who = 'patient';
  if (P.loc === 'V') { const l = lines[0]; return done('patient', l?.key === 'name' ? `${firstName().slice(0, 2)}… ${firstName()}.` : l?.v && Math.random() < 0.5 ? l.v : rand(['Mmh…', 'Wha…?', 'Mm… tired…', 'I… no…', 'Huh…?'])); }
  if (P.loc !== 'A' || P.arrest) return done(null);
  if (r.tags.includes('csmFeel')) { const t = m.touch; return done('patient', !t ? 'Feel what? I don’t think you’re touching me.' : /^their /.test(t) ? `${ui.cap(t.replace('their', 'my'))}.` : /shoe/.test(t) ? 'Your hand’s on my shoe.' : 'Something… it tingles. I can’t tell what.'); }
  const says = [...new Set(lines.slice(0, 3).map((l) => (l.move ? 'Okay.' : reply(l, (S.said[l.t] = (S.said[l.t] ?? -1) + 1)))).filter(Boolean))].filter((t, i, a) => a.length < 2 || !/^okay\.?$/i.test(t)).slice(-2); if (says.length) return done('patient', says.join(' '));
  if (r.tags.length || !/\?|^(what|how|where|when|who|why|do|did|does|are|is|have|has|can|could|any)\b/i.test(said)) return done('patient', /\b(thanks?|thank you|okay|ok|good|great|perfect|alright)\b/i.test(said) || r.tags.length ? '' : rand(['Okay.', 'All right.', 'Mm-hm.']));
  if (!S.missed) { S.missed = true; no('They didn’t follow that. Short, plain questions work best, one at a time.'); } return done('patient', rand(['Sorry, what do you mean?', 'I’m not sure what you’re asking.', 'Sorry, can you say that another way?']));
}
/** What a bystander says back, in the same words as when you pick from the list. */
function toBystander(n, said, want, lines, tag) {
  const q = PLAIN.askedOf(said), has = (id) => lines.some((l) => l.id === id), knows = { sampleA: 'allergies', sampleM: 'medications', sampleP: 'history', sampleL: 'lastMeal' };
  if (/^(call911|getAED|stopTraffic|witness|holdHead|pressHere)$/.test(want) && n.job?.type === 'call') return 'I’m on the phone with them now.';
  if (asksMeet(said)) { tag('meet'); return ''; }
  if (want === 'called') return S.call?.sent ? 'Yes. They’re on their way.' : npcs.some((x) => x.job?.type === 'call') ? 'They’re on the phone now.' : 'No. Nobody has yet.';
  if (want === 'whereAED') return S.aed ? 'It’s right there, beside them.' : `${ui.cap(S.sit?.aed ?? 'there is one on the wall in the community hall')}.`;
  if (want === 'call911') { if (S.call?.sent) return 'They’re already coming.'; tag('call911'); return rand(['Okay, calling now.', 'Yes. I’m calling them.', 'On it. I’ll tell you what they say.']); }
  if (want === 'getAED') { if (S.aed || npcs.some((x) => x.job?.type === 'aed')) return 'I think there’s already one coming.'; tag('getAED'); return S.sit?.aedSay ?? 'There’s one at the hall. I’ll run.'; }
  if (want === 'holdHead') { tag('holdHead'); if (/like this|watch (me|my)|show|same as/i.test(said)) tag('shown'); return getHold('head') ? 'Okay. Like that? I’ve got it.' : 'Like this? I think I’ve got it.'; }
  if (want === 'pressHere') { if (!getHold('pressure')) return 'Press where? Show me first.'; tag('pressHere'); return 'Okay. I’ve got it.'; } if (want === 'stopTraffic') { tag('stopTraffic'); return 'Okay. I’ll keep them back.'; } if (want === 'witness') { tag('witness'); return ''; } if (want === 'stop' && n.job) { tag('stop'); return 'Okay. Letting go.'; }
  if (has('normalQ') || q === 'normal') { if (n.kin) tag('normalQ'); return n.kin ? SKILLS.normal(S.sit) : 'I don’t know. I’m not with them.'; }
  if (q === 'name') return `I’m ${n.real}.`; if (q === 'with') return n.parent ? 'Yes. I’m their parent.' : n.kin ? SKILLS.hello(S.sit).split('. ')[0] + '.' : rand(['No, I was just going by.', 'No. I don’t know them.']); if (q === 'saw' || has('moi')) { tag('moi'); return sawWhat(n); }
  if (child()) { if (has('consent')) { if (!n.parent) return S.sit?.parent ? 'They’re not mine. That’s their parent, right there.' : 'They’re not mine. I haven’t seen their parents.'; tag('consent'); return 'Yes. Yes, please, do something.'; } for (const [id, key] of Object.entries(knows)) if (has(id)) { if (!n.parent) return 'I don’t know. I’m not with them.'; tag(id); return S.sit.says[key]; } if (/(did|has) (some|any|you|he|she|they)\w* (hurt|hit|do|done|shake)/i.test(said)) return n.parent ? 'What? What are you saying?' : 'I… I wouldn’t know.'; }
  if (n.kin) { for (const [id, key] of Object.entries(knows)) if (has(id)) { tag(id); return n.kin.says[key]; } if (has('consent')) { tag('consent'); return S.sit.skill.id === 'disability' ? 'It’s not up to me. Ask them.' : 'Yes, please. Do whatever you need to.'; } if (has('hurtQ') || /(did|has) (some|any|you|he|she|they)\w* (hurt|hit|do|done)/i.test(said)) { if (S.sit.skill.id === 'abuse') tag('accuse'); return 'What? What are you saying?'; } }
  if (tone(said).some((k) => k === 'ack' || k === 'room')) { tag('calm'); return 'Okay. Thank you.'; } if (Object.keys(knows).some(has) || has('when') || has('sampleE')) return 'I don’t know. I’m not with them.'; if (has('identify')) return rand(['Oh, good.', 'Thank goodness. Tell me what you need.']);
  return /\b(thanks?|thank you|okay|ok|good)\b/i.test(said) ? '' : rand(['Sorry, I didn’t catch that.', 'I’m not sure what you mean.']);
}
function carryOut(r, m, quote) {
  const heardAs = heardOrders(quote, { partner: !!partner }), helper = npcs.find((x) => x.id === r.who) ?? (heardAs.length ? npcs.find((x) => x.id === m.look) ?? (heardAs.includes('stop') ? (partner?.job ? partner : npcs.find((x) => x.job && !/angry|gone|call/.test(x.job.type))) : partner) : null);
  if (helper) for (const k of heardAs) if (!r.tags.includes(k) && (k === 'stop' ? !!helper.job : helper.partner)) r.tags.push(k); // plain orders always land, even when the answer didn't say so
  const has = (t) => r.tags.includes(t), n = helper, t = m.at;
  for (const id of r.tags) if (id in COVERS && !/^(clear|crowd|push|pant|csm.*)$/.test(id)) log(id, quote, { t, ...(n?.parent && { by: 'parent' }), ...(n?.kin && { by: 'kin' }), ...(/^(hurtQ|safeQ)$/.test(id) && { near: skills.near() }) }); if (has('hurtQ') && child() && r.who === 'patient') log('accuse', quote, { t });
  for (const id of ['push', 'pant']) if (has(id) && S.birth && !S.birth.baby) log('birth', DID[id], { do: id, t, ...((h) => h && { harm: h })(BIRTH.act(S.birth, id).harm) });
  if (has('csmMove')) logCSM(/toe|foot|feet|push/i.test(quote) ? 'foot' : 'hand', quote, t);
  if (has('csmFeel')) { const c = m.contact; log(c && /hand|foot/.test(c.part) ? 'csm' : 'say', quote, { t, region: c?.region, what: 'feel' }); }
  if (has('clear')) { if (S.aed) S.aed.clear = S.t; log('clear', 'Called everyone clear', { t }); }
  if ((has('crowd') || asksRoom(quote)) && !(S.angry && !S.angry.over)) clearCrowd(); if (has('noFilm') || asksNoFilm(quote)) noFilming(npcs.find((x) => x.id === (r.plain ? m.look : r.who)), !r.plain);
  if (r.who === 'patient' && alert()) {
    const g = ['squeeze', 'pushFeet', 'wiggleFingers', 'wiggleToes'].find(has); if (g) moves(g); if (has('openMouth')) S.mouthUntil = S.t + 5;
  }
  if (!n) return;
  if (r.say && r.say.includes(n.real.split(' ')[0])) n.known = true;
  if (has('calm') && S.angry?.n === n && !m.soothed) settleDown(n, true);
  if (!n.partner && (has('meet') || r.plain && asksMeet(quote))) { skills.meet(n, !r.plain); return; }
  if (!n.partner && has('call911') && !S.call?.sent && n.job?.type !== 'call') give(n, { type: 'call', until: S.t + 40 });
  else if (has('witness')) witness(n, true);
  else if (n.partner && partnerDoes(r)) return;
  else if (has('getAED') && !S.aed && !npcs.some((x) => x.job?.type === 'aed')) { log('aedSent', 'Sent someone for an AED', { t }); give(n, { type: 'aed', phase: 'go' }); }
  else if (has('holdHead')) headJob(n, has('shown') || !!getHold('head'), true);
  else if (has('pressHere') && getHold('pressure')) give(n, { type: 'press', region: getHold('pressure').region, take: 'pressure' });
  else if (has('stopTraffic')) guard(n, true);
  else if (has('stop')) give(n, null);
}
const LABELS = { doTilt: 'tilt', doJaw: 'jaw', doPulse: 'pulse', doBreathing: 'breathing', doBP: 'bp', doSpO2: 'spo2', doPupils: 'pupils', doCPR: 'cpr', doBVM: 'bvm', giveOxygen: 'oxygen', doSeal: 'seal', doRoll: 'roll', doOPA: 'opa', doNPA: 'npa', doSuction: 'suction', doCollar: 'collar', doBinder: 'binder', doNaloxone: 'naloxone', doAspirin: 'aspirin', doAED: 'aedOn', doRadio: 'radio', holdHead: 'head', pressHere: 'press', call911: 'radio' }, BACK = { fetchBag: 'bag', fetchOxygen: 'oxygen', fetchAED: 'aed', getAED: 'aed' };
const EVAC = { fetchBoard: 'board', fetchKED: 'ked', fetchChair: 'chair' };
/** They asked which mask or how many litres, and this is the answer. */
function answered(said) { const a = partner?.asked; if (!a || S.t - a.t > 90) return null; const o = PLAIN.partnerOrders(`oxygen ${said}`).order; return o && (o[0] || o[1]) && !/[a-z]{3,}.*(pulse|pressure|breath)/i.test(said) ? { tags: ['giveOxygen'], order: [o[0] || a.device, o[1] || a.flow] } : null; }
function partnerDoes(r) {
  const quiet = r.who === partner.id && !!r.say; if (r.tags.includes('stop')) { if (!quiet) npcSay(partner, 'Okay, letting go.'); partner.queue = []; give(partner, null); } let any = false;
  for (const t of r.tags) { if (LABELS[t]) { any = true; order(LABELS[t], { quiet, device: r.order?.[0], flow: r.order?.[1] }); } else if (EVAC[t]) { any = true; evac.send(EVAC[t], quiet); } else if (BACK[t]) { any = true; sendBack(BACK[t], quiet); } } return any || r.tags.includes('stop');
}
function heardBy911(r, m, closing, heard) {
  const c = S.call, over = noteCall(c, r, closing);
  for (const f of r.reports) { c.reports.push(f); log('report', `Told 911: ${f}`, { claim: f, t: m.at }); }
  if (c.told.svc && c.told.loc && !c.sent) { c.sent = S.t; log('911', 'Called 911', { t: m.at }); }
  const asks = r.say.includes('?'); if (!heard) return;
  if (over) { if (asks) heard = heard.then(() => c.live && S.call === c ? disp('Paramedics are on the way. Call us back if anything changes.') : null); heard.then(() => S.call === c && mic.on?.kind !== '911' && hangUp()); }
  else if (asks && c.live && !mic.on) awaitAnswer('911', null, 'the dispatcher', r.say, heard);
}
function dial() {
  hush(); const c = S.call ?? {}; sfx.dial(); const call = (S.call = { ...c, live: true, told: c.told ?? {}, reports: c.reports ?? [], update: !!c.sent, asked: 0, want: null, at: S.t }); log('dial', 'Dialled 911'); drawKit();
  const q = c.sent ? '911. Do you have an update?' : ASK_911;
  after(() => { if (S.call !== call || !call.live) return; const heard = disp(q); if (talkMode() !== 'list' && !mic.on) awaitAnswer('911', null, 'the dispatcher', q, heard); }, 1100);
}
function hangUp() { if (!S.call?.live) return; S.call.live = false; if ((mic.on ?? mic.wait)?.kind === '911') hush(); log('hangup', 'Hung up'); say('Call ended.', null, '', 1800); drawKit(); }

/* ================= bystanders ================= */
const nName = (n) => (n.known ? n.real : n.short);
function npcSay(n, t) { V.be(n.id, n.h.person); /* always the voice of the person standing there */ S.spoke = S.t; say(t, nName(n)); n.h.talk = 1.2; return audio.speak(t, n.pitch, n.id); }
/** Calm words to someone who's upset. */
/** how: what in your words reaches them. See tone() in trouble.js. */
function settleDown(n, quiet, how = 'calm') {
  const a = S.angry; if (!a || a.over) return; for (const e of calmDown(a, how)) if (!quiet || e.ease) npcSay(n, e.say);
  if (a.over === 'calm') { if (a.temper === 'hostile') { log('talkedDown', 'Talked the aggressive bystander down'); turned('calmer', 'The aggressive bystander calmed down and stepped away'); } n.mood = 'calmed'; n.calmAt = S.t; n.home = world.near(Math.sign(n.h.pos.x || 1) * 2.9, n.h.pos.z > 0 ? 1.8 : -1.8, 0.3, 2.2); n.homeYaw = Math.atan2(-n.home.x, -n.home.z); }
}
/** Ask any one of them, and everyone who has crowded in walks off. Whoever was here to help stays. */
function clearCrowd() {
  log('crowd', 'Asked people to step back and give you room'); const C = S.crowd, g = npcs.filter((n) => n.extra); if (!g.length || C.cleared) return false; C.cleared = true; const in_ = C.in; C.in = false; after(() => npcSay(g[0], rand(LINES.back)), in_ ? 500 : 900); g.forEach((n, i) => after(() => npcs.includes(n) && give(n, { type: 'leave' }), 1400 + i * 700)); return true;
}
/** Ask whoever is filming to stop. n: someone in particular, or whoever it is. */
function noFilming(n, quiet) {
  const who = n?.mood === 'film' ? n : npcs.find((x) => x.mood === 'film' && !x.job), r = who && stopFilming(who, S.crowd.stubborn); if (!r) return quiet || (n && npcSay(n, 'I’m not filming.')); log(r.ok ? 'noFilm' : 'askFilm', r.ok ? 'Asked someone to stop filming, and they did' : 'Asked someone to stop filming');
  if (!quiet || !r.ok || who !== n) after(() => npcSay(who, r.no ? LINES.filmNo : who.asked ? LINES.filmThen : rand(LINES.filmStop)), 700);
}
/** A marker over whoever needs help, until you're with them, and again if you go far off. */
function findThem() {
  const el = $('pin'), d = Math.hypot(player.x, player.z), on = S.running && S.sit && !S.ended && !S.over && !S.ems && !ui.active && $('ring').hidden && (findThem.on ? d > 2.6 && (!S.walked || d > 5) : !S.walked || d > 7); findThem.on = on; el.hidden = !on; if (!on) return; camera.updateMatrixWorld();
  const p = mci.on() ? new V3(0, 1, 0) : patient.worldOf('chest'), v = p.setY(p.y + (UP.includes(S.pose) ? 0.75 : 0.95)).project(camera), W = innerWidth, H = innerHeight, back = v.z > 1, x = ((back ? -v.x : v.x) * 0.5 + 0.5) * W, y = (0.5 - (back ? -v.y : v.y) * 0.5) * H, w = el.offsetWidth / 2, edge = w + (tap.on ? 74 : 130), out = back || x < edge || x > W - edge, left = back ? v.x > 0 : x < W / 2;
  el.classList.toggle('out', out); el.classList.toggle('left', out && left); el.lastChild.textContent = `${Math.max(1, Math.round(d))} m`; el.style.transform = `translate(${Math.round((out ? (left ? edge : W - edge) : x) - w)}px,${Math.round(Math.max(96, Math.min(H * 0.62, out ? H * 0.42 : y - el.offsetHeight - 10)))}px)`;
}
/** What people do while they wait: gather round, film, fret, and say so now and then. */
function tickCrowd() {
  const C = S.crowd, at = S.events.find((e) => e.id === 'arrived')?.t; if (!C || at === undefined || S.ended || S.over || mci.on()) return; const t = S.t - at, g = npcs.filter((n) => n.extra);
  if (g.length && !C.in && !C.cleared && t > C.at) { C.in = true; g.forEach((n, i) => { const [x, z] = ringAt(i, g.length, 0, player); n.home = world.near(x, z, 0.3, 1.4); n.homeYaw = Math.atan2(-n.home.x, -n.home.z); }); log('gathered', 'People crowded around'); npcSay(g[0], rand(LINES.gather)); }
  if (!C.filmed && t > 12 && npcs.some((n) => n.mood === 'film' && !n.job && (!n.extra || C.in))) { C.filmed = true; log('filming', 'Someone started filming'); }
  if (t > 8 && t < 420 && S.t - (S.spoke ?? 0) > 26 && S.t - C.spoke > 34 && !mic.on && !mic.busy && !ui.active && !S.holds.some((h) => /^(listen|cuff|watch|skin)$/.test(h.id)) && !getHold('hands')) { C.spoke = S.t + Math.random() * 20; const l = npcs.filter((n) => LINES[n.mood] && n.at && !n.job && (!n.extra || C.in)), n = l.length && rand(l); if (n && (n.lines ?? 0) < 2) { n.lines = (n.lines ?? 0) + 1; npcSay(n, rand(LINES[n.mood])); } }
}
/** What someone's body is doing, for motion.js. Nothing here affects the call. Walking needs nothing: it comes from how they move. */
function setAct(n, moving) {
  const h = n.h, j = n.job, rest = () => { h.act = null; n.acting = null; }, act = (kind, more) => { if (n.acting !== kind) { n.acting = kind; n.actAt = clock.now(); } h.over = {}; h.grip = null; h.act = { kind, t: (clock.now() - n.actAt) / 1000, ...more }; if (h.poseTarget === POSES.kneel) h.setPose(POSES.stand); };
  const you = new V3(player.x, player.eye ?? 1.5, player.z), away = j && apart(j), body = away ? mci.body(j.cas) : patient, spot = (r) => body.worldOf(r), faces = { face: spot('face'), chest: spot('chest') };
  if (j?.type === 'carry') { const g = evac.grip(n); return act('carry', { at: g.L, at2: g.R }); } if (j?.type === 'call') return act('phone', faces); if (moving) return n.mood === 'phone' && !j && !n.partner ? act('phone', faces) : rest();
  if (j) {
    const k = j.type === 'do' ? j.task : j.type, r = j.region ?? (k === 'head' ? 'head' : 'chest'), d = Math.sign(h.pos.x || 1), far = d > 0 ? 'R' : 'L';
    if (k === 'angry') return act(S.angry?.temper === 'hostile' && S.angry.heat > 2 ? 'threaten' : 'argue', { at: you }); if (k === 'radio') return act('radio', faces); if (k === 'traffic') return act('shoo', { at: h.pos.clone().add(new V3(Math.sin(h.yaw) * 6, 1.4, Math.cos(h.yaw) * 6)) }); if (!ACT[k]) return rest();
    const m = (x) => body.mark(x), at = k === 'press' && !away && P.wound?.region === r && P.wound.pt ? [body.surfaceWorld(P.wound.pt)] : k === 'pulse' ? [m('radial' + (d > 0 ? 'L' : 'R'))] : k === 'tilt' ? [m('chin'), m('forehead')] : k === 'jaw' ? [m('jawL').lerp(m('jawR'), 0.5)] : k === 'cpr' ? [m('sternum')] : /^(bvm|seal|oxygen|opa|npa|suction|naloxone)$/.test(k) ? [m('mouth')] : k === 'aedOn' ? PAD_SPOTS.slice(0, 2).map((p) => body.chartWorld(p[3])) : k === 'roll' ? [spot('shoulder' + far), body.chartWorld([-0.13 * d, 0.95, 0.06])] : k === 'binder' ? [body.chartWorld([0.16, 0.9, 0.04]), body.chartWorld([-0.16, 0.9, 0.04])] : [spot(r)];
    return act(ACT[k], { at: at[0], at2: at[1] ?? null, side: far, ...faces, ...(k === 'cpr' && { beat: Math.min(1, (j.depth ?? 0) / 0.05) }) });
  }
  if (!S.walked && n.id === 'n1') return act('wave', { at: you }); if (n.partner || S.ended) return rest();
  const m = n.mood === 'calmed' && S.t - n.calmAt > 40 ? 'worry' : n.mood; if (!m || m === 'lean' && (!S.crowd?.in || Math.hypot(h.pos.x, h.pos.z) > 2.2)) return rest(); act(m, { at: m === 'calmed' ? you : spot('chest'), ...faces });
}
function npcRows(n) {
  const you = (t) => { say(t, 'You'); }, r = [];
  const add = (label, run) => r.push({ label, run: () => { you(label.replace(/^Show them first, then: /, '')); hidePanels(); after(run, 1300); } });
  if (n.partner) return partnerRows(n);
  add('What’s your name?', () => { n.known = true; npcSay(n, `I’m ${n.real}.`); });
  if (child()) { // a child's parent decides for them, and knows what a child can't tell you
    const knows = (label, id, key) => add(label, () => { if (!n.parent) return npcSay(n, 'I don’t know. I’m not with them.'); log(id, `Asked the parent: ${label}`, { by: 'parent' }); npcSay(n, S.sit.says[key]); });
    add('Can I help your child?', () => { if (!n.parent) return npcSay(n, S.sit?.parent ? 'They’re not mine. That’s their parent, right there.' : 'They’re not mine. I haven’t seen their parents.'); log('consent', 'Asked the parent if you could help', { by: 'parent' }); npcSay(n, 'Yes. Yes, please, do something.'); });
    knows('Do they have any allergies?', 'sampleA', 'allergies'); knows('Do they take any medications?', 'sampleM', 'medications'); knows('Do they have any medical conditions?', 'sampleP', 'history'); knows('When did they last eat or drink?', 'sampleL', 'lastMeal');
  }
  add('Do you know them? Is this normal for them?', () => skills.normal(n));
  if (n.kin && n.met) { for (const [label, id, key] of [['Do they have any allergies?', 'sampleA', 'allergies'], ['Do they take any medications?', 'sampleM', 'medications'], ['Do they have any medical conditions?', 'sampleP', 'history'], ['When did they last eat or drink?', 'sampleL', 'lastMeal']]) add(label, () => { log(id, `Asked someone who knows them: ${label}`, { by: 'kin' }); npcSay(n, n.kin.says[key]); }); add('Can I help them?', () => { log('consent', 'Asked the person with them if you could help', { by: 'kin' }); npcSay(n, S.sit.skill.id === 'disability' ? 'It’s not up to me. Ask them.' : 'Yes, please. Do whatever you need to.'); }); if (S.sit.skill.id === 'abuse') add('Did somebody do this to them?', () => { log('accuse', 'Asked the person with them if somebody had hurt them'); npcSay(n, 'What? What are you saying?'); }); }
  if (child()) add('Did somebody do this to them?', () => { log('accuse', 'Asked if somebody had hurt the child'); npcSay(n, n.parent ? 'What? What are you saying?' : 'I… I wouldn’t know.'); });
  add('Did you see what happened?', () => { const told = sawWhat(n); log('moi', 'Asked a bystander what happened', n.parent ? { by: 'parent' } : {}); npcSay(n, told); });
  add('Call 911, then come back and tell me what they said.', () => { npcSay(n, 'Okay, calling now.'); give(n, { type: 'call', until: S.t + 40 }); });
  add('Find an AED and bring it back here.', () => { if (S.aed || npcs.some((x) => x.job?.type === 'aed')) return npcSay(n, 'I think there’s already one coming.'); npcSay(n, S.sit?.aedSay ?? 'There’s one at the hall. I’ll run.'); log('aedSent', 'Sent someone for an AED'); give(n, { type: 'aed', phase: 'go' }); });
  add('Hold their head still, just like this.', () => headJob(n, false));
  r.push({ label: 'Show them how, then hand over the head', run: () => { hidePanels(); if (!getHold('head')) return no('You have to be holding the head to show them.'); you('Watch my hands. Elbows on the ground, and don’t cover the ears.'); after(() => headJob(n, true), 2600); } });
  add('Press here firmly and don’t let go.', () => { const h = getHold('pressure'); if (!h) return npcSay(n, 'Press where? Show me first.'); npcSay(n, 'Okay. I’ve got it.'); give(n, { type: 'press', region: h.region, take: 'pressure' }); });
  add('I can see you’re upset. I’m helping them. Please stand over there.', () => { log('calm', 'Spoke calmly to a bystander'); S.angry?.n === n && !S.angry.over ? settleDown(n) : npcSay(n, 'Oh. Sure, okay.'); });
  if (S.angry?.n === n && !S.angry.over) for (const [how, t] of [['who', 'I’m a trained first aider. I’m here to help them.'], ['why', 'Here’s what I’m doing: I’m checking them over, and help is coming.'], ['ask', 'What’s your name? Are you with them?'], ['room', 'Could you stand just over there, where you can still see them?'], ['sting', 'Back off, or I’m calling the cops!'], ['sting', 'Calm down! You’re making it worse!']]) add(t, () => { if (how !== 'sting') log('calm', 'Spoke calmly to a bystander'); settleDown(n, false, how); });
  add('Keep everyone back, please.', () => { if (!clearCrowd()) npcSay(n, rand(['Sure.', 'Got it. I’ll keep them back.', 'Okay. Everybody, give them space!'])); });
  add('Everyone, please step back and give us some room.', () => { if (!clearCrowd()) npcSay(n, rand(['Oh, sorry. Of course.', 'Sure. I’ll stay back.'])); });
  add('Please stop filming. They deserve some privacy.', () => noFilming(n));
  add('Do you speak their language?', () => skills.tongue(n)); if (S.ways?.friend === n.id) add('Please tell me their exact words, all of them.', () => skills.exact(n));
  add('Could you go and wait for the ambulance?', () => skills.meet(n));
  add('Stop anyone or anything from coming through here.', () => guard(n));
  add('Please sign here as a witness.', () => witness(n));
  add('Thanks, you can stop now.', () => { npcSay(n, 'Okay.'); give(n, null); });
  return r;
}
function partnerRows(n) {
  const r = []; let sec; const tell = (label, run) => ({ label, run: () => { say(label, 'You'); hidePanels(); after(run, 1100); } });
  for (const [id, t] of Object.entries(TASKS)) { if (t.group !== sec) r.push({ sec: (sec = t.group) }); r.push(id === 'oxygen' ? { label: t.label, run: () => orderOxygen() } : tell(t.label, () => order(id))); }
  for (const k of KIT) r.push(tell(`Go back for the ${kitName(k.id)}.`, () => sendBack(k.id))); for (const [k, g] of Object.entries(GEAR)) r.push(tell(g.ask, () => evac.send(k))); r.push(tell('Stop anyone or anything from coming through here.', () => guard(n)), tell('Please sign here as a witness.', () => witness(n)), tell('Stop what you’re doing.', () => { npcSay(n, 'Okay, letting go.'); n.queue = []; give(n, null); })); return r;
}
function headJob(n, shown, quiet) { if (n.job?.type === 'head' && (n.job.shown || !shown) && !(n.at && getHold('head')) && (!mci.on() || n.job.cas === mci.at)) { if (!quiet) npcSay(n, helperHas('head') ? 'I’ve still got it.' : 'Coming.'); return; } if (!quiet) npcSay(n, shown ? 'Got it. I’ve got the head.' : 'Like this? I think I’ve got it.'); log('handHead', `Handed over the head${shown ? ' after showing how' : ''}`); give(n, { type: 'head', shown, take: getHold('head') && shown ? 'head' : null, ...(n.partner && { keep: true, task: 'head' }) }); }
function guard(n, quiet) { log('guard', 'Sent someone to stop what’s coming'); if (!world.stopAt) return quiet || npcSay(n, 'Okay. I’ll watch out.'); if (!quiet) npcSay(n, 'On it.'); give(n, { type: 'traffic' }); }
function give(n, job) {
  const cross = S.angry?.n === n && !S.angry.over && job && !/^(angry|gone)$/.test(job.type); if (cross) { if (S.angry.temper === 'hostile') return npcSay(n, rand(['I’m not doing anything for you!', 'Do it yourself!'])); calmDown(S.angry, 'job'); }
  if (job && mci.on() && /^(press|head|do)$/.test(job.type)) job.cas ??= mci.at;
  const held = S.rolled === n; if (n.job?.task === 'cpr') { if (!apart(n.job)) patient.press = 0; log('partnerStop', 'Your partner stopped compressions'); } const tilted = (n.job?.task === 'tilt' || n.job?.also?.includes('tilt')) && !apart(n.job); n.job = job; n.at = false; if (tilted) setHead(); n.h.over = {}; if (!job) n.h.setPose(POSES.stand); if (held) { S.rolled = null; reposition('on their back', POSES.supine, 'Rolled the patient flat again', { roll: true }); } }
function npcTarget(n) {
  const j = n.job, h = n.h, goal = (f) => (j.goal ??= world.reach(f()));
  if (n.partner && !S.walked) { if (!S.left) return { p: n.home, yaw: n.homeYaw }; const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw), q = world.resolve(player.x + sy * 1.1 + cy * 0.75, player.z + cy * 1.1 - sy * 0.75, 0.24), far = Math.hypot(h.pos.x - player.x, h.pos.z - player.z); return far < 1.7 ? { p: h.pos.clone(), yaw: player.yaw + Math.PI } : { p: new V3(q.x, 0, q.z), run: far > 2.6 }; }
  if (!j) return { p: n.home, yaw: !S.walked && n.id === 'n1' ? Math.atan2(player.x - h.pos.x, player.z - h.pos.z) : n.homeYaw, run: n.partner && h.pos.distanceTo(n.home) > 4, wave: S.duty && !S.walked && n.id === 'n1' };
  if (mci.on() && j.cas !== undefined && j.cas !== mci.at && (/^(press|head)$/.test(j.type) || j.task === 'cpr')) return mci.beside(j);
  if (j.type === 'carry') return evac.post(n);
  if (j.type === 'fetch') return j.phase === 'go' ? { p: goal(() => { const k = world.packs ?? world.start; return new V3(k.x - world.shift.x, 0, k.z - world.shift.z); }), run: true } : { p: n.home, run: true };
  if (j.type === 'do' && !j.region) return { p: n.home, yaw: n.homeYaw };
  if (j.type === 'do') { const d = (j.side ??= player.x > 0 ? -1 : 1), c = regionPos(j.region.replace(/[LR]$/, d > 0 ? 'L' : 'R')), top = /head|face/.test(j.region); return top && flat() ? { p: new V3(c.x, 0, c.z - 0.52), yaw: 0, kneel: true } : { p: new V3(d * Math.max(0.5, Math.abs(c.x) + 0.42), 0, c.z - (j.task === 'cpr' ? 0 : 0.06)), yaw: (-Math.PI / 2) * d, kneel: !UP.includes(S.pose) }; }
  if (j.type === 'angry') { const dx = h.pos.x - player.x, dz = h.pos.z - player.z, l = Math.hypot(dx, dz) || 1, r = S.angry?.heat > 2 && S.angry.temper === 'hostile' ? 0.95 : 1.9, q = l < r + 0.5 && l > r - 0.35 ? h.pos : world.resolve(player.x + (dx / l) * r, player.z + (dz / l) * r, 0.24), k = Math.min(1, 2.2 / (Math.hypot(q.x, q.z) || 1)); return { p: new V3(q.x * k, 0, q.z * k), yaw: Math.atan2(-dx, -dz) }; } // they stay by the patient, and don't chase you
  if (j.type === 'gone') return { p: goal(() => { const e = world.entryAt(); return new V3(e.x, 0, e.z); }), run: true };
  if (j.type === 'leave') return { p: goal(() => { const e = world.entryAt(); return new V3(e.x, 0, e.z); }) };
  if (j.type === 'meet') return { p: goal(() => { const e = world.entryAt(), l = Math.hypot(e.x, e.z) || 1, k = Math.min(1, 7.5 / l); return new V3(e.x * k, 0, e.z * k); }) };
  if (j.type === 'call') return { p: n.home, yaw: n.homeYaw };
  if (j.type === 'aed') return j.phase === 'go' ? { p: goal(world.aedAt), run: true } : { p: new V3(-1.05, 0, -0.75), run: true };
  if (j.type === 'traffic') return { p: goal(world.stopAt), run: true };
  if (inCar() && /^(head|press|do)$/.test(j.type)) return { p: new V3(0.95, 0, -0.78), yaw: -0.95, kneel: false }; // leaning in beside you
  if (j.type === 'head') { const c = regionPos('head'); return { p: new V3(c.x, 0, c.z - 0.52), yaw: 0, kneel: true }; }
  if (j.type === 'roll') return { p: new V3(0.52 * j.d, 0, -0.32), yaw: (-Math.PI / 2) * j.d, kneel: true };
  if (j.type === 'press') { const c = regionPos(j.region), d = player.x > 0 ? -1 : 1; return { p: new V3(c.x + 0.5 * d, 0, c.z), yaw: (-Math.PI / 2) * d, kneel: true }; }
}
/** For a long walk to or from the patient: the next point to head for, along a way that's clear. */
function heading(m, h, to) {
  const d = Math.hypot(to.x - h.pos.x, to.z - h.pos.z), here = Math.hypot(h.pos.x, h.pos.z), there = Math.hypot(to.x, to.z); if (d < 3 || (here > 3 && there > 3 && !m.way)) { m.way = null; return to; }
  if (!m.way || m.wayTo.distanceTo(to) > 1.5) { m.way = (there <= here ? world.trail(h.pos.x, h.pos.z) : world.trail(to.x, to.z).reverse()).filter((p) => Math.hypot(p.x, p.z) > 1.9); m.wayTo = to.clone(); }
  while (m.way.length > 4 && Math.hypot(m.way[0].x - h.pos.x, m.way[0].z - h.pos.z) < 1.1) m.way.shift(); return m.way.length > 4 ? m.way[Math.min(2, m.way.length - 1)] : to;
}
/** One step towards a place: round the patient, round furniture, and straight through if there's no way round. m remembers how it's going. */
function stride(m, h, to, step_, dt) {
  const d = to.clone().sub(h.pos); d.y = 0; const dist = d.length(); let v = d.divideScalar(dist || 1); const x0 = h.pos.x, z0 = h.pos.z, inside = (p) => Math.abs(p.x) < 0.8 && Math.abs(p.z) < 1.25;
  if (dist > 0.95 && !(m.through > 0) && (inside(h.pos) || inside(h.pos.clone().addScaledVector(v, 0.5)))) {
    if (!m.round) { const first = Math.abs(h.pos.z) > 0.6 ? Math.sign(h.pos.z) : Math.sign(to.z) || 1; m.round = [first, -first].find((s) => world.free(0, 1.55 * s, 0.2)) ?? first; }
    v = Math.abs(h.pos.x) < 0.78 && Math.abs(h.pos.z) < 1.2 ? new V3(Math.sign(h.pos.x || 1), 0, 0.3 * m.round).normalize() : new V3(v.x * 0.1, 0, m.round).normalize();
  } else if (Math.abs(h.pos.x) > 1.2 || dist < 0.95) m.round = 0;
  h.pos.addScaledVector(v, Math.min(step_, dist)); m.through = (m.through ?? 0) - dt;
  if (m.through <= 0 && Math.hypot(h.pos.x, h.pos.z) > 1.4) { const q = world.resolve(h.pos.x, h.pos.z, 0.22); h.pos.x = q.x; h.pos.z = q.z; }
  m.gain = (m.gain ?? 0) + dt; if (m.gain > 1.2) { if (m.last && m.last.distanceTo(h.pos) < 0.45 && dist > 0.3) m.through = 1.8; m.last = h.pos.clone(); m.gain = 0; } // hardly moved in a second
  h.pos.y = world.height(h.pos.x, h.pos.z); return Math.hypot(h.pos.x - x0, h.pos.z - z0) > 0.001 ? new V3(h.pos.x - x0, 0, h.pos.z - z0).normalize() : v;
}
function tickNPC(n, dt) {
  n.h.carry = n.job?.type === 'fetch' && n.job.phase === 'back' ? [n.job.item] : n.job?.type === 'aed' && n.job.phase === 'back' ? ['aed'] : n.partner && S.left && !S.walked ? [...S.kit, ...S.gear].filter((_, i) => i % 2) : null; // what's in their hands
  n.h.grip = null; const h = n.h; if (!n.job && !n.partner && Math.hypot(h.pos.x - player.x, h.pos.z - player.z) < 0.75 && !(n.made > S.t)) { n.made = S.t + 2; const a = Math.atan2(h.pos.x - player.x, h.pos.z - player.z), q = world.near(h.pos.x + Math.sin(a) * 0.9, h.pos.z + Math.cos(a) * 0.9, 0.3, 1.2); n.home = q; n.homeYaw = Math.atan2(-q.x, -q.z); } // out of your way
  const tg = npcTarget(n), d = tg.p.clone().sub(h.pos); d.y = 0; const dist = d.length();
  if (dist > 0.06) {
    if (!n.trip || n.trip.to.distanceTo(tg.p) > 1.5) n.trip = { to: tg.p.clone(), left: 9 + dist * (tg.run ? 0.75 : 1.8) }; n.trip.left -= dt; if (n.trip.left < 0 && !(n.partner && !S.walked)) { h.pos.x = tg.p.x; h.pos.z = tg.p.z; n.trip = null; return; } // never stuck for good
    const sp = (tg.run ? 4.4 : 1.35) * dt; if (h.poseTarget !== POSES.stand) h.setPose(POSES.stand);
    n.going = { run: tg.run }; const v = stride(n, h, heading(n, h, tg.p), sp, dt);
    turn(h, Math.atan2(v.x, v.z), dt); n.at = false; return;
  }
  n.trip = null; if (tg.yaw !== undefined) turn(h, tg.yaw, dt);
  if (!n.at) { n.at = true; letYouGo(n.job); h.over = {}; h.setPose(tg.kneel ? POSES.kneel : POSES.stand); }
  const j = n.job; if (!j) return; joinUp(n); if (n.partner && j.keep && n.queue.length && !j.extra?.length) assign(n, n.queue.shift(), true);
  for (const x of j.extra ?? []) if (S.t - x.at > TASKS[x.task].secs) { j.extra = j.extra.filter((y) => y !== x); finishJob(n, x, TASKS[x.task]); }
  if (j.type === 'angry') { if (S.angry?.over === 'calm') give(n, null); return; }
  if (j.type === 'leave') { h.group.visible = false; n.left = true; return; }
  if (j.type === 'roll') { if (!j.asked) { j.asked = true; rollNow(n, j); } return; }
  if (j.type === 'carry') return;
  if (j.type === 'do') return work(n, j, dt);
  if (j.type === 'fetch') { if (j.phase === 'go') { j.phase = 'back'; const p = props.find((x) => x.post === j.item); if (p) p.group.visible = false; n.at = false; } else { n.h.carry = null; if (j.evac) evac.arrive(n, j.item); else { unpack(j.item); sfx.drop(); npcSay(n, `Here’s the ${kitName(j.item)}.`); } give(n, n.queue.shift() ?? null); } return; }
  if (j.type === 'call') {
    if (S.t > j.until) { if (!S.call?.sent) S.call = Object.assign(S.call ?? { told: {}, reports: [] }, { sent: S.t, by: n.id }); log('911', '911 called by a bystander'); npcSay(n, 'They’re sending an ambulance. They said to call back if anything changes.'); give(n, null); }
  }
  if (j.type === 'aed') { if (j.phase === 'go') { j.phase = 'wait'; j.until = S.t + (S.sit?.far ? 540 : 6); } else if (j.phase === 'wait' && S.t > j.until) { j.phase = 'back'; props.find((p) => p.wall)?.take(); } else if (j.phase === 'back') { if (S.aed) npcSay(n, 'Oh, you’ve got one already.'); else { placeAED(-0.72, -0.55); npcSay(n, 'I’ve got the AED! It’s right beside you.'); } give(n, null); } }
}
const turn = (h, y, dt) => { let d = ((y - h.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; h.yaw += d * Math.min(1, dt * 7); };
function gait(h, t, a) { const s = Math.sin(t); h.over = { thighL: [-s * a, 0, 0], thighR: [s * a, 0, 0], shinL: [Math.max(0, Math.sin(t - 1.9)) * a * 1.7, 0, 0], shinR: [Math.max(0, -Math.sin(t - 1.9)) * a * 1.7, 0, 0], upperArmL: [s * a * 0.8, 0, -0.3], upperArmR: [-s * a * 0.8, 0, 0.3], forearmL: [-0.3 - a * 0.7, 0, 0], forearmR: [-0.3 - a * 0.7, 0, 0] }; }
const helperHas = (type) => npcs.find((n) => (n.job?.type === type || n.job?.also?.includes(type)) && n.at && (n.job.cas === undefined || !mci.on() || n.job.cas === mci.at));

/* ================= phone, moving, notebook, menu ================= */
function openPhone() {
  const c = S.call ?? {}, live = !!c.live, q = (S.report ??= {}), told = (r) => r.map(([label, claim, line]) => ({ label, on: c.reports?.includes(claim), run: () => { say(line, 'You'); c.reports.push(claim); log('report', `Told 911: ${claim}`, { claim }); S.report = {}; after(() => c.live && disp(rand(['Okay, noted. Anything else?', 'Got it. What else can you tell me?', 'Thanks, I’ve added that.'])), 1300); openPhone(); } }));
  const tell = (k, label, reply) => ({ label, on: c.told?.[k], run: () => { say(label, 'You'); c.told[k] = true; after(() => { if (!c.live) return; disp(reply); if (c.told.svc && c.told.loc && !c.sent) { c.sent = S.t; log('911', 'Called 911'); after(() => disp('Paramedics are on their way.'), 1800); } }, 1100); openPhone(); } });
  show('P', { title: 'Phone', bare: true, cls: 'phone', make: (b) => PANEL.phone(b, { live, time: ui.time(S.t), dial: { run: () => { dial(); openPhone(); } }, hang: { run: () => { hidePanels(); hangUp(); } },
    lines: live ? [tell('svc', 'Ambulance, please.', c.told.loc ? 'Okay.' : 'What’s the address?'), tell('loc', S.sit ? `We’re ${S.sit.where}.` : 'We’re in the park, on the plaza by the community hall.', 'Got it.'), tell('who', `One ${baby() ? 'infant' : child() ? 'child' : 'adult'}. I’m a first aider and I’m with them.`, 'Okay. How are they doing?'), { label: 'They don’t speak English. Can you get an interpreter?', on: !!S.interp, run: () => { say('They don’t speak English. Can you get an interpreter?', 'You'); hidePanels(); after(() => c.live && skills.interpreter(), 1100); } }] : [], app: { run: () => skills.app() },
    report: [...(mci.on() ? [{ topic: 'Casualties', rows: told([['The numbers from your tags', `casualties: ${mci.sayNumbers()}`, mci.sayNumbers()]]) }] : []), ...Object.entries(REPORT).filter(([topic]) => topic !== 'Birth' || S.birth).map(([topic, rows]) => ({ topic, rows: told(rows.map(([l, t]) => [l, `${topic}: ${l.toLowerCase()}`, t])) }))], kinds: Object.keys(INJURY_LINE).map((k) => ({ label: k, on: q.kind === k, run: () => { S.report = { kind: k }; openPhone(); } })),
    parts: q.kind ? told(PARTS.map((w) => [ui.cap(w), `${q.kind.toLowerCase()}, ${w}`, `${INJURY_LINE[q.kind]} the ${w}.`])) : [] }) });
}
/** You decide what to tell 911. Nothing here says whether it's right. */
const REPORT = {
  Response: [['Awake and alert', 'They’re awake and alert.'], ['Confused', 'They’re awake but confused.'], ['Responds to voice', 'They only respond to my voice.'], ['Responds to pain', 'They only respond to pain.'], ['Unresponsive', 'They’re unresponsive.']],
  Breathing: [['Normal', 'Their breathing is normal.'], ['Fast', 'Their breathing is fast.'], ['Slow', 'Their breathing is slow.'], ['Shallow', 'Their breathing is shallow.'], ['Not breathing', 'They’re not breathing.']],
  Pulse: [['Normal', 'Their pulse feels normal.'], ['Fast', 'Their pulse is fast.'], ['Slow', 'Their pulse is slow.'], ['Weak', 'Their pulse is weak.'], ['Irregular', 'Their pulse is irregular.'], ['No pulse', 'I can’t find a pulse.']],
  Birth: [['The baby is coming now', 'The baby is coming now.'], ['The cord is coming first', 'The cord is coming out before the baby.'], ['An arm is coming first', 'An arm is coming out before the baby.'], ['The baby’s bottom is coming first', 'The baby is coming bottom first.'], ['Born, and crying', 'The baby is born, and crying.'], ['Born, and not breathing', 'The baby is born, but isn’t breathing.'], ['Heavy bleeding after the birth', 'They’re bleeding heavily after the birth.']],
  Scene: [['Someone is threatening us', 'Someone here is threatening us. We need the police too.']],
  'Talking with them': [['Doesn’t speak English', 'They don’t speak English.'], ['Deaf or hard of hearing', 'They’re deaf or hard of hearing.'], ['Can’t see', 'They’re blind, or can’t see well.'], ['Can’t speak, as usual', 'They can’t speak, and that’s normal for them.'], ['Has dementia', 'They have dementia. Some confusion is normal for them.'], ['Has a developmental disability', 'They have a developmental disability.']],
  Skin: [['Normal, warm and dry', 'Their skin is a normal colour, warm and dry.'], ['Pale', 'They’re pale.'], ['Pale, cool and damp', 'They’re pale, cool and damp.'], ['Blue around the lips', 'They’re blue around the lips.'], ['Flushed and hot', 'They’re flushed and hot.']],
};
const INJURY_LINE = { Bleeding: 'There’s bleeding from', 'Heavy bleeding': 'There’s heavy bleeding from', 'Possible broken bone': 'There may be a broken bone in', 'Swelling or bruising': 'There’s swelling or bruising on', Burn: 'There’s a burn on', Pain: 'They have pain in' };
const PARTS = ['head', 'face', 'neck', 'chest', 'abdomen', 'pelvis', 'back', 'left arm', 'right arm', 'left leg', 'right leg'];
const disp = (t) => { say(t, 'Dispatcher'); return audio.speak(t, 0.9, '911'); };
/** Everything you can do with the whole patient, on a map of the body. */
function reposition(name, p, text = `Moved the patient: ${name}`, extra) { lower(); S.pose = name; patient.over = {}; patient.setPose(p); if (S.covered) { S.lifted = true; drape(); } log('move', text, extra); } // the blanket comes off to move them, and waits beside them
/** Someone rolls the patient towards themselves and holds them there, so you can see and feel the back. Responder level only. Whether the head is held is up to you. */
function logRoll(n, quiet) {
  if (fixed()) return; if (S.rolled) return npcSay(n, 'They’re already on their side.'); if (!flat()) return npcSay(n, 'They need to be flat on their back first.');
  if (!quiet) { say('Help me log roll them, towards you. On my count.', 'You'); after(() => npcSay(n, 'Okay. I’ve got the shoulder and the hip.'), 1300); }
  near('chest', () => give(n, { type: 'roll', d: player.x >= 0 ? -1 : 1, ...(n.partner && { keep: true, task: 'roll' }) }));
}
function rollNow(n, j) {
  if (S.task) { j.asked = false; return; } // they wait until you've finished
  const off = () => { if (n.job === j && S.rolled !== n) give(n, null); };
  task('Rolling them together, on three', 3, 15, 2, () => { if (n.job !== j || !flat()) return off(); S.rolled = n; reposition('on their side', sidePose(j.d, true), 'Log rolled the patient', { roll: true }); });
  if (!S.task) off(); else S.task.stopped = off;
}
function openMove() {
  if (inCar()) return show('M', { title: 'Turn or move them', cls: 'side', rows: [{ label: 'Get them out of the car', run: getOut }] }); if (evac.fixed()) return show('M', { title: 'Turn or move them', cls: 'side', rows: [{ label: `Take them off the ${evac.on === 'chair' ? 'chair' : 'board'}`, run: () => { hidePanels(); evac.off(); } }] }); if (fixed()) return;
  const m = (label, play, game, fn) => ({ label, run: () => { hidePanels(); near('chest', () => task(label, play, game, 2, fn)); } });
  const pose = (name, p, extra) => { const n = S.rolled; S.rolled = null; if (n) give(n, null); reposition(name, p, undefined, extra); };
  const d = player.x >= 0 ? 1 : -1;
  show('M', { title: 'Turn or move them', cls: `poses low${S.level === 'mfr' ? ' six' : ' five'}`, make: (b) => PANEL.pick(b, [
    { img: 'recovery', ...m('Turn into the recovery position', 3, 20, () => pose('recovery position', sidePose(d), { left: d > 0 })) },
    { img: 'side', ...m('Roll onto their side', 3, 15, () => pose('on their side', sidePose(d, true), { left: d > 0 })) },
    ...(S.level === 'mfr' ? [{ img: 'roll', label: 'Log roll, to look at the back', run: () => { hidePanels(); if (S.rolled) return no('They’re already on their side.'); const n = partner && !partner.job ? partner : npcs.find((x) => !x.job); n ? logRoll(n) : no('Nobody is free to roll them with you.'); } }] : []),
    { img: 'supine', ...m('Lay flat on their back', 2.4, 12, () => pose('on their back', POSES.supine)) },
    { img: 'semi', ...m('Prop up, half sitting', 2.6, 15, () => pose('half sitting', POSES.semi)) },
    { pic: 'drag', label: 'Drag them clear, by the shoulders', run: dragThem },
  ]) });
}
/** A blank page. It keeps whatever you type, as you type it. */
function openNotes() {
  dropHands(); S.lent = false; hidePanels(); S.panel = 'N'; const el = $('paper');
  el.innerHTML = `<header><h2>Notebook</h2><button class="x" id="nc"><kbd>Esc</kbd><span>Close</span></button></header><textarea id="nx" aria-label="Notebook" spellcheck="false" placeholder="Write anything here"></textarea>${S.signed ? `<p>Refusal of care, signed ${ui.time(S.signed.at)}: ${ui.esc([patient.person.name, ...S.signed.by.map((id) => npcs.find((n) => n.id === id)?.real)].join(', '))}</p>` : ''}`;
  el.hidden = false; drawKit(); ui.active = { el, close: () => hidePanels(), keyed: [], sel: -1 }; freeCursor(); const x = $('nx'); x.value = S.notes; x.scrollTop = x.scrollHeight; $('nc').onclick = () => hidePanels();
  x.oninput = () => { S.notes = x.value; if (S.t - (openNotes.heard ?? -9) > 1.2) { openNotes.heard = S.t; sfx.write(); } };
  setTimeout(() => { x.focus(); x.setSelectionRange(x.value.length, x.value.length); }, 0);
}
/** Write a line for you, when you've chosen to note something. */
const jot = (text) => { S.notes = `${S.notes.trimEnd()}${S.notes.trim() ? '\n' : ''}${text}\n`; };
/* ---------- the drill where you're the one choking ---------- */
let alone = null;
function startAlone() { alone = createAlone(); sfx.choke(); drawAlone(); }
function endAlone() { alone = null; $('faint').hidden = true; hidePanels(); }
function pushAlone() { if (!alone || alone.over || !alone.at) return; thrust(alone); jolt = 0.6; if (alone.over) { sfx.cough(); after(sfx.gasp, 700); } else sfx.thump(); drawAlone(); }
function drawAlone() {
  const a = alone, m = a.over && aloneMarks(a);
  show('ALONE', { title: a.over ? (a.over === 'clear' ? 'You can breathe again' : 'You passed out') : 'You can’t breathe, and nobody is near you', cls: 'alone', close: endAlone, make: (b) => (m
    ? `<ul>${m.map(([label, why, ok]) => `<li class="st-${ok ? 'done' : 'missed'}"><b>${ok ? '✓' : '✗'} ${label}</b><br><span>${why}</span></li>`).join('')}</ul><p class="txt">See a doctor afterwards. Thrusts can cause injuries inside that you don’t feel.</p>${b({ label: 'Again', run: startAlone })}${b({ label: 'Back to the practice ground', run: endAlone })}`
    : `<p class="feel" aria-live="polite">${a.last}</p>${DOES.map(([id, label]) => b({ label, on: a.at === id, run: () => { does(a, id); if (id === 'cough') sfx.choke(); drawAlone(); } })).join('')}${a.at ? b({ nokey: true, html: `${ui.kbd('Space')}<span>Push hard, inward and upward</span>`, run: pushAlone }) : ''}`) });
  ui.active.outside = () => {};
}
function openPractice() {
  const pre = (label, o) => ({ label, on: S.preset === label, run: () => { S.preset = label; resetPatient(o); openPractice(); } });
  const seq = sequence(S.events, { alert: P.loc === 'A', trauma: !S.sit || wholeBody(S.sit) }), sg = signs(P);
  show('K', { title: 'Practice patient', cls: 'side', rows: [
    { text: 'Change the patient to try different things. This panel won’t be in the real game.' },
    ...(S.sit ? [] : [pre('Healthy and alert', {})]), pre('Bleeding forearm', { wound: 'forearmL' }), pre('Closed fracture, right forearm', { injury: 'forearmR' }), { label: 'Hidden injury, somewhere random', on: S.preset === 'hidden', run: () => { S.preset = 'hidden'; resetPatient(hidden()); openPractice(); } }, pre('Unresponsive, breathing', { base: { loc: 'U', rr: 11 } }), pre('Not breathing, has a pulse', { base: { loc: 'U', rr: 0 }, o2: 82 }), pre('Cardiac arrest', { arrest: true }),
    ...(S.sit ? [] : [{ sec: 'Yourself' }, { label: 'You’re choking, alone', run: startAlone }]), { sec: 'Things to feel' }, ...DRILLS.map(([label, o]) => pre(label, o)), { label: 'Any of these, without telling you', on: S.preset === 'drill', run: () => { S.preset = 'drill'; resetPatient(randomDrill()); openPractice(); } }, { sec: 'Things to see or hear' }, ...SIGHTS.map(([label, o]) => pre(label, o)), { label: 'Any of these, without telling you ', on: S.preset === 'sight', run: () => { S.preset = 'sight'; resetPatient(rand(SIGHTS)[1]); openPractice(); } }, ...(lungsOn() ? [{ sec: 'Things to hear with a stethoscope' }, ...LISTENS.map(([label, o]) => pre(label, o)), { label: 'Any of these, without telling you  ', on: S.preset === 'listen', run: () => { S.preset = 'listen'; resetPatient(rand(LISTENS)[1]); openPractice(); } }] : []), { sec: 'Change them' },
    { label: 'Someone new', run: () => { S.preset = 'Healthy and alert'; resetPatient({ person: nextPerson() }); openPractice(); } },
    { label: 'Randomize pulse and breathing', run: () => { P.base.hr = P.hr = Math.round(52 + Math.random() * 80); if (P.base.rr) P.base.rr = P.rr = Math.round(9 + Math.random() * 20); say('New values set. Count them yourself, then check.'); openPractice(); } },
    { label: S.truth ? 'Hide the true values' : 'Show the true values', run: () => { S.truth = !S.truth; openPractice(); } },
    ...(S.truth ? [{ html: `<div class="kv"><span>Injury</span><b>${P.wound ? 'Bleeding, ' + partName(P.wound) : P.injury ? (P.injury.kind === 'fracture' ? 'Fracture, ' : 'Bruising, ') + partName(P.injury) : 'None'}</b></div>${describe(P.tissue).length ? `<div class="kv"><span>To feel</span><b>${describe(P.tissue).map(ui.esc).join('<br>')}</b></div>` : ''}<div class="kv"><span>Pulse</span><b>${Math.round(P.hr)} per minute</b></div><div class="kv"><span>Breathing</span><b>${Math.round(P.rr)} per minute</b></div><div class="kv"><span>Response</span><b>${{ A: 'Alert', V: 'Verbal', P: 'Pain', U: 'Unresponsive' }[P.loc]}</b></div><div class="kv"><span>Nail refill</span><b>${sg.capRefill.toFixed(1)} s</b></div><div class="kv"><span>Blood lost</span><b>${Math.round(5000 - P.volume)} mL</b></div>` }] : []),
    { sec: 'Full sequence tracker' },
    ...seq.map((s) => ({ html: `<div class="txt"><b class="${s.done ? 'done' : ''}">${s.name}</b><br>${s.items.map((i) => `<span class="${i.done ? 'done' : 'todo'}">${ui.esc(i.label)}</span>`).join('<br>')}</div>` })),
  ] });
}
const openSettings = () => openPause('O');
/* ---------- the menu: the same pages before a call and during one ---------- */
const NOTICE = 'Practice only, and unofficial: not made or approved by St. John Ambulance, and no substitute for a course or for calling 911.';
const atHome = () => !$('start').hidden, nextCall = () => newCall({ place: S.set.place || undefined });
let openGroup = null, openFold = null; // the group of calls that's open, and which long list under “Your next call”
/** Brings a list that was just opened or closed into view. */
const bring = (id) => document.querySelector(`.panel:not([hidden]) [data-fold="${id}"]`)?.scrollIntoView({ block: 'nearest' });
function menuPages(redraw) {
  const pick_ = (name, note, k, opts) => ({ name, note, opts: opts.map(([v, label]) => ({ label, on: S.set[k] === v, run: () => { S.set[k] = v; apply(); redraw(); } })) }), set = (x) => { if (!x) return tell('At least one kind of call has to stay on.'); Object.assign(S.set, x); apply(); redraw(); }, level = S.set.level, all = Object.keys(CONDITIONS);
  const fold_ = (id) => ({ open: openFold === id, run: () => { openFold = openFold === id ? null : id; redraw(); bring(id); } }), place = (id) => { S.set.place = id; openFold = null; apply(); redraw(); bring('where'); }; // one place is all you can choose, so choosing folds it up again
  return {
    S: (b) => MENU.setup(b, {
      levels: [['sfa', 'Standard First Aid', 'You’re on your own with a first aid kit and whoever is nearby.'], ['mfr', 'Medical First Responder', 'You’re on duty with a partner, oxygen, an AED and a full responder kit.']].map(([v, label, note]) => ({ label, note, on: level === v, run: () => { S.set.level = v; apply(); redraw(); } })),
      rows: [pick_('Difficulty', S.set.diff === 'mci' ? 'Several people hurt at once. You triage them with a partner.' : 'Harder calls are more serious, change faster, and can have injuries nobody mentions.', 'diff', [['easy', 'Easy'], ['standard', 'Standard'], ['hard', 'Hard'], ['mci', 'Mass casualty']]),
        pick_('Tutorial', words('Shows the next step, the keys for it, and where to go. It never tells you what you’ll find.'), 'guide', [[false, 'Off'], [true, 'On']]),
        { name: 'Paramedics arrive', note: S.set.ems === 'sequence' ? 'Once you’ve done the scene, primary and secondary surveys and started ongoing care. In cardiac arrest, it’s CPR and the AED.' : 'Counted from when 911 has been told what they need.', opts: [5, 8, 12].map((n) => ({ label: `${n} min`, on: S.set.ems === 'timed' && S.set.eta === n, run: () => { Object.assign(S.set, { ems: 'timed', eta: n }); apply(); redraw(); } })).concat({ label: 'After the full sequence', on: S.set.ems === 'sequence', run: () => { S.set.ems = 'sequence'; apply(); redraw(); } }) }],
      kinds: S.set.diff === 'mci' ? { value: 'Chosen by the incident', fixed: true } : { value: summary(S.set, level), ...fold_('kinds'), ...(S.set.off?.length || S.set.without?.length ? { reset: { label: 'Reset', tip: 'Turn everything on', run: () => set({ off: [], without: [] }) } } : {}),
        list: { set: S.set, level, open: openGroup, more: (id) => { openGroup = id; redraw(); }, flip: (g, on) => set(turnCalls(S.set, g.list, on, level)), on: (c, on) => set(turnCalls(S.set, [c], on, level)), only: (g) => { const x = { ...S.set, ...turnCalls(S.set, g.list, true, level) }; set(turnCalls(x, all.filter((c) => !g.list.includes(c)), false, level)); },
          extra: (id, on) => set(turnExtra(S.set, id, on, level)), note: { birth: 'Bleeding, seizures and births. People are always covered.', mind: `Conversations with people in distress, including thoughts of suicide. No one is hurt. ${MIND_NOTE}` } } },
      people: S.set.diff === 'mci' ? { value: 'Not in a mass casualty', fixed: true } : { value: SKILLS.summary(S.set.skills), ...fold_('people'), ...(JSON.stringify({ ...SKILLS.fresh(), ...S.set.skills }) !== JSON.stringify(SKILLS.fresh()) ? { reset: { label: 'Reset', tip: 'Back to how it came', run: () => set({ skills: SKILLS.fresh() }) } } : {}),
        list: { set: S.set.skills, flip: (id, on) => set({ skills: { ...S.set.skills, [id]: on } }), practise: (id) => newCall({ skill: id }) } },
      where: { value: PLACES[S.set.place]?.name ?? 'Anywhere', img: PLACES[S.set.place] && S.set.place, ...fold_('where'), ...(S.set.place ? { reset: { label: 'Reset', tip: 'Anywhere', run: () => place('') } } : {}),
        list: [{ id: '', name: 'Anywhere' }, ...Object.entries(PLACES).map(([id, p]) => ({ id, name: p.name }))].map((p) => ({ ...p, on: (S.set.place || '') === p.id, run: () => place(p.id) })) } }),
    O: (b) => MENU.settings(b, [
      ['Opening film', [pick_('When the game opens', 'Under a minute, and you can always skip it.', 'opening', [[false, 'Skip it'], [true, 'Play it']]), ...(S.running ? [] : ['<div class="set"><span>About first aiders</span><button class="btn" data-opening>Watch the opening</button></div>'])]],
      ['Picture', [{ name: 'Graphics', note: S.set.quality === 'auto' ? `Suited to this ${tap.on ? 'device' : 'computer'}, and turned down if it can’t keep up. ${PRESETS[view.name].name} right now.` : PRESETS[S.set.quality].note, opts: [['auto', 'Automatic'], ...Object.entries(PRESETS).map(([k, q]) => [k, q.name])].map(([k, label]) => ({ label, on: S.set.quality === k, run: () => { Object.assign(S.set, { quality: k, byHand: k !== 'auto' }); if (k === 'auto') view.set('auto', true); apply(); redraw(); } })) }, pick_('Blood', '', 'blood', [['full', 'Realistic'], ['less', 'Reduced, no spray']])]],
      ['Sound', [MENU.slide('sv', 'Everything', '', S.set.vol), MENU.slide('sa', 'Background', 'Traffic, birds, crowds. It fades by itself when you listen, feel a pulse or talk.', S.set.around), pick_('People’s voices', '', 'speakers', [[false, 'Off'], [true, 'On']]), ...(S.set.speakers ? [{ ...pick_('Natural voices', voiceNote(), 'natural', [[false, 'Off'], [true, 'On']]), noteId: 'vnote' }, ...(local.state === 'loading' ? [] : [{ name: 'Hear some voices', note: local.state === 'ready' ? 'Each click is someone new.' : '', opts: [...[['male', 'Hear a man'], ['female', 'Hear a woman'], ...(local.state === 'ready' ? [[null, 'Hear a child']] : [])].map(([sex, label]) => ({ label, on: false, run: () => { const own = local.state === 'ready', age = !sex ? 6 + Math.floor(Math.random() * 6) : own ? 18 + Math.floor(Math.random() * 68) : 40; V.quiet(); V.cast('try', { sex: sex ?? 'female', age, name: String(Math.random()) }); audio.speak(own ? `Hi. I’m ${age}, and my chest feels a bit tight.` : sex === 'male' ? 'Hi. This is how the men sound.' : 'Hi. This is how the women sound.', 1, 'try'); } }))] }])] : []), ...(level === 'mfr' ? [pick_('Lung sounds', words('Real recordings, best with headphones. Take out the stethoscope, then hold a click on the chest or back.'), 'lungs', [[false, 'Off'], [true, 'On']])] : [])]],
      ['Talking', [...claudeRows(redraw), pick_('How you talk', voice.ai ? 'To your patient, to 911, and when you hand over to paramedics.' : `To your patient, to 911, and when you hand over to paramedics. This page works without AI, so short, plain sentences are understood best. ${voice.mic ? 'Your browser turns your speech into text, and may send the sound to its maker (Google, Apple or Microsoft) to do it.' : 'This browser can’t listen here, so you type instead. Chrome, Edge and Safari can.'}`, 'talk', [['voice', 'Out loud'], ['type', 'Typed'], ['list', 'From a list']]), ...(voice.ai ? [pick_('New calls', '', 'calls', [['claude', 'Written by Claude'], ['game', 'Made up by the game']])] : [])]],
      ['Controls', [pick_('Played with', 'Automatic picks touch on a phone or tablet.', 'input', [['auto', 'Automatic'], ['touch', 'Touch'], ['keys', 'Mouse and keyboard']]), ...(tap.on ? [] : [pick_('Looking around', '', 'look', [['free', 'Move the mouse'], ['drag', 'Hold and drag']])]), `<label class="set" for="ss"><span>Turning speed</span><input type="range" id="ss" min=".4" max="2" step=".1" value="${S.set.sens}"></label>`]]]),
    R: (b) => MENU.results(b, S.past, { again: (x) => newCall({ like: x.c }), clear: () => { S.past = []; keepPast(); redraw(); } }),
    G: (b) => MENU.learn(b, S.cases, S.set, { st: S.learn, notice: NOTICE, learn: (id) => { lesson.at = LEARN.start(S.learn, id, S.learn.level[id] ?? S.set.level); redraw('learn'); } }),
    K: () => MENU.keys(tap.on ? `<ul class="keylist plain">${GESTURES.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ul>` : PANEL.keys(HELP)),
  };
}
const TABS = [['S', 'Your next call'], ['G', 'Learn'], ['R', 'Your results'], ['O', 'Settings'], ['K', 'Controls']];
const keepPast = () => { try { localStorage.setItem('onscene.past', JSON.stringify(S.past)); } catch {} };
/** Remember how a call went. Each call counts once, however often its results are opened. */
function remember(m, c, name) { if (S.kept) return; S.kept = true; S.past = [...S.past, { c, name, l: S.sit?.level ?? S.level, d: S.set.diff, s: m.total, p: !!m.pass, k: Object.fromEntries(Object.values(m.cats).map((x) => [x.name, +x.score.toFixed(3)])) }].slice(-200); keepPast(); }
/** A call you pass goes in the case log, under each injury or illness it was. */
function logCase(m, sit) { if (!m.pass) return null; const { log: l, now } = enter(S.cases, kindsOf(sit, m.items), `${sit.seed}/${sit.condition}/${sit.level}`); S.cases = l; try { localStorage.setItem('onscene.cases', JSON.stringify(l)); } catch {} return now; }
const tell = (t) => { const e = $('note'); e.textContent = t; e.hidden = false; clearTimeout(tell.t); tell.t = setTimeout(() => (e.hidden = true), 3200); };
/* ---- lessons ---- */
/** lesson.at: where you are in one, kept so you come back to the same page. */
const lesson = { at: null }, keepLearn = () => { try { localStorage.setItem('onscene.learn', JSON.stringify(S.learn)); } catch {} };
/** redraw(tab, top): draws the menu again. top: start at the top of the page. */
const lessonView = (redraw) => LEARN.view(lesson.at, { st: S.learn, log: S.cases, wait: !ready_,
  go: (L) => { if (L.fresh) { S.learn = { ...S.learn, level: { ...S.learn.level, [L.topic]: L.level } }; keepLearn(); L = LEARN.start(S.learn, L.topic, L.level); } lesson.at = L; redraw('learn', true); }, save: (st) => { S.learn = st; keepLearn(); }, play: (c) => newCall({ like: c, learn: { topic: lesson.at.topic, level: lesson.at.level } }), leave: () => redraw('G', true), redraw: (top) => redraw('learn', top === true) });
/** A menu page with its own list beside it. */
const lessonMenu = (v) => (b) => `${v.rail(b)}<section class="page scroll lesson">${v.page(b)}</section>`;
const toTop = (el) => { el.scrollTop = 0; const pg = el.querySelector('.page'); if (pg && el.scrollHeight > el.clientHeight + 8) el.scrollTop = pg.offsetTop - 12; };
/** After a practice call from a lesson: what's next in it. */
function afterPractice() {
  const { topic, level } = S.practice, c = LEARN.nextUp(S.cases, topic, level), back = () => { lesson.at = { topic, level, v: 'practice', i: 0, c: 0 }; toHome('learn'); };
  return [c ? { label: `Next: ${CONDITIONS[c].name}`, run: () => newCall({ like: c, learn: S.practice }) } : { label: 'Topic mastered', run: back }, ...(c ? [{ label: 'Back to the lesson', run: back }] : [])];
}
/** What the pages need once they're on screen: sliders, and the search box. */
function wire(el) {
  const on = (id, k) => { const e = el.querySelector('#' + id); if (e) e.oninput = () => { S.set[k] = +e.value; apply(); }; }; on('sv', 'vol'); on('sa', 'around'); on('ss', 'sens');
  const f = el.querySelector('#find'); if (f) { f.onkeydown = (e) => { if (e.key !== 'Escape') e.stopPropagation(); }; f.oninput = () => { const q = f.value.trim().toLowerCase(); let n = 0; for (const b of el.querySelector('#where').children) { b.hidden = !!q && !b.textContent.toLowerCase().includes(q); n += !b.hidden; } el.querySelector('#none').hidden = n > 0; }; }
}
/** Before a call. */
function drawHome(tab = drawHome.tab ?? 'S', top = false) {
  if (tab === 'learn') { const el = $('sheet'), was = drawHome.tab === 'learn' && !top ? [el, ...el.querySelectorAll('.scroll')].map((e) => e.scrollTop) : null, v = lessonView(drawHome); drawHome.tab = 'learn'; homeTip(); const p = ui.open(el, { bare: true, title: `learn${top || !was ? Math.random() : ''}`, cls: 'menu home lessons', close: () => {}, make: lessonMenu(v) }); Object.assign(p, { enter: v.enter, arrows: v.arrows, outside: () => {} }); if (was) [el, ...el.querySelectorAll('.scroll')].forEach((e, i) => (e.scrollTop = was[i] ?? 0)); else toTop(el); return; }
  const el = $('sheet'), same = tab === drawHome.tab, tops = same ? [...el.querySelectorAll('.scroll')].map((e) => e.scrollTop) : []; drawHome.tab = tab; const redraw = (t, top) => drawHome(t ?? tab, top), pages = menuPages(redraw), offer = (voice.ai || voice.mic) && !(voice.allowed && voice.mic);
  const p = ui.open(el, { bare: true, title: 'home', cls: 'menu home', close: () => {}, make: (b) => MENU.menu(b, {
    title: 'On Scene', lead: 'Someone needs first aid. Find out what’s wrong, and treat it.', first: { label: ready_ ? 'Take a call' : 'Getting ready…', key: 'Enter', id: 'go', dis: !ready_, run: nextCall }, acts: [{ label: 'Practice ground', id: 'ground', dis: !ready_, run: toPractice }],
    tabs: TABS.map(([id, label]) => ({ label, on: id === tab, run: () => { openFold = null; drawHome(id); } })), last: [{ label: 'Credits', run: openCredits }], page: pages[tab], note: tab !== 'G' && NOTICE,
    foot: `<div class="small"><div class="duo">${offer ? b({ label: voice.mic ? 'Turn on mic' : 'Turn on replies', nokey: true, id: 'von', cls: 'btn small', run: allowVoice }) : ''}${LINK.offered() && !voice.ai && LINK.link.state !== 'checking' ? b({ label: 'Connect Claude', nokey: true, id: 'clink', cls: 'btn small', run: LINK.openLink }) : ''}</div>${voice.ai || voice.mic ? `<p id="vtext">${ui.esc(vtext || (voice.ai ? `Claude answers for the patient, the bystanders and 911, using your own ${voice.ai.own ? 'API key' : 'Claude usage'}.` : LINK.link.state === 'checking' ? 'Connecting to Claude…' : 'Talk to the patient, the bystanders and 911 out loud, or type. No AI is used on this page.'))}</p>` : ''}<p>${NOTICE}</p><p id="load">${ui.esc(loadText)}</p></div>` }) });
  p.outside = () => {}; wire(el); homeTip(); if (same) [...el.querySelectorAll('.scroll')].forEach((e, i) => (e.scrollTop = tops[i] ?? 0));
}
/** Something to read while you wait (src/tips.js): one card on the loading screen, and one under the menu until the game is ready. Not under a lesson, which has enough to read and its own buttons there. */
const tips = createTips(), tipKeys = { kbd: () => !tap.on }, waitTip = tipCard($('wtip'), tips, tipKeys), menuTip = tipCard($('mtip'), tips, tipKeys);
function homeTip() { const want = !ready_ && !loadFailed && drawHome.tab !== 'learn'; if (want !== menuTip.on) want ? menuTip.start({ level: S.set.level }) : menuTip.stop(); }
let loadFailed = false, ready_ = false, loadText = 'Building the park…', vtext = '';
/** During one. It opens over anything, even the handover or the results, and goes back to it. */
function openPause(tab = 'S', top = false) {
  V.quiet(); mic.wait = null; drawMic(); if (tab === 'learn') { const el = $('pop'), was = !top && el.classList.contains('lessons') ? [el, ...el.querySelectorAll('.scroll')].map((e) => e.scrollTop) : null, v = lessonView(openPause), p = show('Esc', { title: `learn${was ? '' : Math.random()}`, bare: true, cls: 'menu paused lessons', close: resume, make: lessonMenu(v) }); Object.assign(p, { enter: v.enter, arrows: v.arrows, outside: () => {} }); if (was) [el, ...el.querySelectorAll('.scroll')].forEach((e, i) => (e.scrollTop = was[i] ?? 0)); else toTop(el); return; }
  const go = (t) => () => { openFold = null; openPause(t); }, pages = menuPages((t, x) => openPause(t ?? tab, x)), done = S.ended || S.handing;
  const p = show('Esc', { title: 'Paused', bare: true, cls: 'menu paused', close: resume, make: (b) => MENU.menu(b, {
    title: 'Paused', lead: S.sit ? `${PLACES[S.sit.place].name}, ${S.sit.level === 'mfr' ? 'Medical First Responder' : 'Standard First Aid'}` : 'Practice ground', first: { label: 'Keep going', key: 'Esc', run: resume },
    acts: [...(S.sit ? [{ label: 'Restart this call', run: () => newCall({ again: S.whole ?? S.sit }) }, ...(done ? [] : [{ label: 'End it and see how you did', run: () => { hidePanels(); finish(); } }])] : [{ label: 'Change the practice patient', run: openPractice }]), { label: 'New call', run: nextCall }],
    tabs: TABS.map(([id, label]) => ({ label, on: id === tab, run: go(id) })), last: [...(S.sit ? [{ label: 'Practice ground', run: () => practise() }] : []), { label: 'Credits', run: openCredits }, { label: 'Main menu', run: toHome }], page: pages[tab] }) });
  const at = TABS.findIndex((t) => t[0] === tab); p.tab = go(TABS[(at + 1) % TABS.length][0]); p.outside = () => {}; wire($('pop'));
}
function resume() { const d = S.under; S.under = null; hidePanels(); d?.(); }
/** For screens that stay until you've answered them: Esc opens the menu, and Keep going comes back. */
const menuOver = (draw) => () => { S.under = draw; openPause(); };
const menuButton = () => { const x = $('pop').querySelector('.x'); if (x) x.innerHTML = `Menu ${ui.kbd('Esc')}`; };
/** Back to the main menu from anywhere. Whatever was going on stops, and the park is set up again behind it. */
async function toHome(tab) { endSay(); S.practice = null;
  const n = ++calling; S.running = false; keys.clear(); freeCursor(); S.lent = false; hush(); mic.on = mic.wait = null; drawMic(); V.quiet(); S.task = null; S.fast = false; ui.task(null); alone = null; $('faint').hidden = true; hidePanels(); audio.siren(0); document.body.classList.remove('down');
  waitTip.stop(); $('wait').hidden = true; $('hud').hidden = true; $('start').hidden = false; $('start').classList.add('dim'); drawHome(tab === 'learn' ? tab : 'S', true);
  try { await setUp(null, () => n === calling); } catch (e) { console.error(e); } if (n === calling) $('start').classList.remove('dim');
}
/** One place is set up at a time, however quickly someone clicks. */
function setUp(sit, still) { const wait = staging; return (staging = (async () => { try { await wait; } catch {} if (still()) { loading++; try { await stage(sit); } finally { loading--; } } })()); }
const toPractice = () => (S.sit || $('start').classList.contains('dim') ? practise() : (S.level !== S.set.level && practiceKit(), begin()));
const voiceNote = () => ({ loading: `Getting them ready: ${Math.round(local.got * 100)}%. Until then, what people say is only written.`, ready: 'Every person has a voice that fits their age and sex. They’re made on this device.', slow: 'This device is too slow for them, so you hear your browser’s own voices.', failed: 'They didn’t load, so you hear your browser’s own voices. Turn this off and on to try again.' })[local.state] ?? 'A voice that fits each person’s age and sex. Downloads about 80 MB once, then stays on this device.';
/** Outside claude.ai: the player's own Claude, by key. */
function claudeRows() {
  const L = LINK.link; if (!LINK.offered()) return []; const on = L.state === 'on', names = { opus: 'Opus', sonnet: 'Sonnet', haiku: 'Haiku' };
  return [{ name: 'Claude', note: on ? 'Connected with your API key. You pay Anthropic for what you use.' : L.state === 'checking' ? 'Checking your key…' : L.state === 'failed' ? LINK.SAY[L.why] : 'People answer in their own words, and new calls can be written for you. Needs your own API key.', opts: on ? [{ label: 'Disconnect', on: false, run: LINK.disconnect }] : L.state === 'checking' ? [] : [{ label: 'Connect', on: false, run: LINK.openLink }] },
    ...(on ? [{ name: 'Which Claude', note: 'Opus is the most capable and costs the most. Haiku costs the least.', opts: L.kinds.map((k) => ({ label: names[k.kind], on: k.kind === L.kind, run: () => LINK.choose(k.kind) })) }] : [])];
}
/** Everyone here, and the first thing 911 says, so nobody starts late. */
const readyVoices = () => warm(V.voicesHere()).then(() => audio.prepare(ASK_911, '911'));
const ASK_911 = '911. Do you need police, fire or ambulance?';
/** The natural voices are fetched once the game is up, so they never hold it back. */
function wantVoices() {
  if (!ready_ || (location.hash === '#test' && !window.__voices)) return; if (!S.set.speakers || !S.set.natural) return unloadVoices();
  loadVoices(() => { if (local.state === 'ready') readyVoices(); const el = $('vnote'); if (!el) return; if (local.state === 'loading') el.textContent = voiceNote(); else if (atHome()) drawHome(); else openPause('O'); });
}
function apply() {
  audio.setVolume(S.set.vol); audio.setAround(S.set.around); audio.setVoice(S.set.speakers); if (apply.v !== undefined && apply.v !== S.set.speakers + '' + S.set.natural) wantVoices(); apply.v = S.set.speakers + '' + S.set.natural; if (apply.q !== S.set.quality) { view.set(S.set.quality); apply.q = S.set.quality; } blood.quality = view.name === 'low' ? 'low' : 'high'; blood.level = S.set.blood === 'less' ? 'less' : 'full'; if (apply.by !== S.set.input) { apply.by = S.set.input; suit(); } for (const b of moreBlood) Object.assign(b, { quality: blood.quality, level: blood.level }); resize();
  try { localStorage.setItem('onscene.settings', JSON.stringify(S.set)); } catch {}
}
const HELP = [['W A S D', 'Walk'], ['Mouse', 'Look around (or arrow keys)'], ['1–7', 'Do what’s listed beside the dot'], ['Q E R', 'Techniques for that part of the body'], ['Click', 'Palpate with your fingers, or go there'], ['T', 'Talk. Press again when you’re done, or just pause'], ['P', 'Call 911, then press again to talk to them'], ['X', 'Hang up'], ['U', 'Gestures, writing, and a translation app'], ['B', 'Open the bag, or go back for more'], ['M', 'Turn or move them'], ['N', 'Write in the notebook'], ['H', 'Run your hands over the body'], ['G', 'Look at your hands or gloves'], ['C', 'Kneel or stand'], ['F', 'Hold to speed up time'], ['Tab', 'Quick or careful touch'], ['Esc', 'Back, close, let go or put away']];
/** The things around the edge: what you carry, your hands, and the phone call. */
function drawKit() {
  const busy = !free(), at = S.panel, live = S.call?.live, L = [], Rr = [];
  drawKit.haul = haulNow(); ui.belt([['B', S.haul.length && !haul.near() ? 'Return' : haul.near() ? 'Supplies' : S.level === 'mfr' ? 'Equipment' : 'Bag', 'bag', busy || (S.left && !S.kit.size && !haul.trips().length), at === 'B' || at === 'G'], ['M', 'Move them', 'recovery', busy, at === 'M'], ['T', 'Talk', 'talk', false, at === 'T' || mic.on?.kind === 'people'], ['U', 'Gesture', 'press', false, at === 'U' || skills.using()], ['P', live ? 'Talk to 911' : 'Call 911', 'phone', false, at === 'P' || mic.on?.kind === '911'], ['N', 'Notebook', 'note', false, at === 'N'], ...(tap.on ? [['Menu', 'Menu', 'menu']] : S.holds.length || S.item || at ? [] : [['Esc', 'Menu', 'menu']])]);
  for (const h of S.holds) for (let i = 0; i < h.hands; i++) (Rr.length === 0 ? Rr : L).push(h.short); for (const t of S.haul.length ? haul.name() : []) (Rr.length === 0 ? Rr : L).push(t);
  ui.hands(L[0], Rr[0], S.item && { id: S.item, name: ITEM_NAME[S.item] }, S.gloves, tap.on ? (S.walked || !S.sit ? [...(aedHere() ? [['Aed', 'AED', !!S.task]] : []), ['Side', SEATED.includes(S.pose) || UP.includes(S.pose) ? 'Move round them' : 'Other side', busy || inCar()], ['Back', 'Step back', busy || aside()], ['Turn', 'Look around', S.holds.length > 0, !!turning_], ['H', 'Hands on', busy, !!getHold('hands')], ['Tab', `Touch: ${S.touch}`, busy], ['G', 'Check hands', busy], ['F', 'Speed up']] : []) : [['H', 'Hands on', busy], ['G', 'Check hands', busy], ['C', player.kneel ? 'Stand' : 'Kneel', false], ['Tab', S.touch === 'quick' ? 'Quick touch' : 'Careful touch', false]]); drawKit.kneel = player.kneel; drawKit.aed = tap.on && !!aedHere();
  drawCall();
}
const haulNow = () => `${S.haul.length}${haul.near()}`;
const drawCall = () => ui.call(S.call?.live && S.panel !== 'P', S.t - (S.call?.at ?? S.t), [['P', 'Talk'], ['X', 'Hang up']]);
const OPEN = { U: () => skills.open(), B: () => openBag(), T: openTalk, P: openPhone, N: openNotes, M: openMove, K: openPractice, O: () => openPause('O') };
function show(id, { rows, ...o }) {
  if (S.handing?.say) { const t = $('htext'); if (t) S.handing.text = t.value; } S.panel = id; drawSay();
  const el = $('pop'), same = el.dataset.id === id && !el.hidden, tops = same ? [el, ...el.querySelectorAll('.scroll')].map((e) => e.scrollTop) : [];
  $('paper').hidden = true; if (id !== 'PICK') S.sel = null; S.panel = id; const p = ui.open(el, { close: () => hidePanels(), ...o, make: o.make ?? ((b) => ui.rows(b, rows)) }); el.dataset.id = id;
  if (same) [el, ...el.querySelectorAll('.scroll')].forEach((e, i) => (e.scrollTop = tops[i] ?? 0)); freeCursor(); drawKit(); return p;
}
function hidePanels(keepSel) { ui.hide($('pop')); $('pop').dataset.id = ''; $('paper').hidden = true; ui.active = null; S.panel = null; if (!keepSel) S.sel = null; drawKit(); canvas.focus({ preventScroll: true }); lookAgain(); }

const SITES = ['upperArm', 'forearm', 'thigh', 'shin'].flatMap((k) => [k + 'L', k + 'R']);
function hidden() {
  const k = rand(['wound', 'fracture', 'bruise']), o = { base: { loc: Math.random() < 0.6 ? 'A' : rand(['V', 'P', 'U']) }, person: nextPerson() };
  if (k === 'wound') return { ...o, wound: rand([...SITES, 'back', 'abdomen', 'chest']), rate: 90 + Math.random() * 160 };
  return { ...o, kind: k, injury: rand(k === 'fracture' ? SITES : [...SITES, 'chest', 'abdomen', 'back']) };
}
function resetPatient(o) {
  hush(); S.chat = []; [...S.holds].forEach(endHold); S.task = null; { const n = S.rolled; S.rolled = null; if (n && npcs.includes(n)) give(n, null); } S.feel = S.felt = null; hover = null; S.blood = [0, 0]; zoom = null; S.mouthUntil = S.breaths = 0;
  S.level = S.sit?.level ?? S.set.level; P = createPatient({ solid: o.solid, base: o.base, age: o.age, volume: o.volume, internal: o.internal, opioid: o.opioid, fluid: o.fluid ? 1 : 0, look: { ...o.look, pin: o.pin } }); S.sized = null; S.jelly = false; S.popped = null; S.opened = {}; if (o.o2) P.o2 = o.o2;
if (o.arrest) { P.arrest = true; P.loc = 'U'; P.o2 = 90; }
  baby_?.dispose(); baby_ = null; S.birth = S.sit?.birth && o.birth ? BIRTH.createBirth(S.sit.birth) : null; S.covered = S.lifted = false; drape(); S.oxi = null; S.pads = []; S.padAt = []; S.prep = new Set(); S.splints = {}; S.slings = {}; S.maskOn = false; S.item = null; S.exposed = {}; S.events = S.events.filter((e) => ['scan', 'gloves', '911'].includes(e.id));
  if (S.building) patient = null;
  { let person = o.person ?? patient.person; for (let i = 0; (o.short || o.skill?.hard) && i < 60 && /long|bob|braid|bangs|pony/.test(person.look.hair ?? ''); i++) person = nextPerson(); // so the ears show
    patient?.dispose(); patient = new Human({ person, pose: poseOf(o.pose ?? 'supine') }); scene.add(patient.group); if (o.chest?.chain) patient.addNecklace?.({ metal: o.chest.chain }); if (!S.building) V.be('patient', person); }
  if (S.birth) { const b = S.birth; createNewborn({ kin: patient.person.look.kin }).then((n) => { if (S.birth === b) baby_ = n; else n.dispose(); }).catch(console.error); }
  const wr = o.wound?.region ?? o.wound, ij = o.injury?.region ?? o.injury;
  if (o.wound) { P.wound = { region: wr, rate: o.wound.rate ?? o.rate ?? 230, spread: 0.16, pooled: 0, pt: o.wound.spot ? { region: wr, rest: o.wound.spot } : patient.surface(wr, o.wound.at), at: o.wound.at, object: o.wound.object, open: o.wound.open }; P.wound.vessel = o.wound.vessel ?? vesselOf(P.wound.rate); patient.setWound(P.wound.pt); }
  if (o.injury) { P.injury = { region: ij, kind: o.injury.kind ?? o.kind ?? 'fracture', bone: o.injury.bone, pt: o.injury.at ? { region: ij, rest: o.injury.at } : patient.surface(ij) }; if (P.injury.bone && P.wound) { P.wound.pt = P.injury.pt = { ...P.wound.pt }; } }
  P.cuts = (o.also ?? []).filter((x) => x.wound).map(({ wound: w }) => ({ ...w, spread: 0.16, pooled: 0, pt: patient.surface(w.region), vessel: vesselOf(w.rate) })); P.wounds = wounds(); P.breaks = (o.also ?? []).filter((x) => x.injury).map(({ injury: i }) => ({ ...i, pt: patient.surface(i.region) }));
  P.injuries = injuries();
  P.tissue = { ...Object.assign({}, ...P.breaks.map((i) => tissueFor(i, { volume: o.volume }))), ...tissueFor(P.injury, { volume: o.volume, signs: o.injury?.signs }), ...structuredClone(o.tissue ?? {}) };
  if (P.injury && P.injury.kind !== 'strain') { const t = P.tissue[feltAt(P.injury.pt.rest)[0]] ?? {}; patient.setInjury({ ...P.injury.pt, kind: ij === 'abdomen' ? 'bruise' : P.injury.kind === 'dislocation' ? 'bruise' : P.injury.kind, bend: Math.max(t.step ?? 0, t.loose ?? 0), swell: Math.max(0.3, t.swell ?? 0.6) }); }
  P.seen = o.seen ? structuredClone(o.seen) : o.condition ? seenFor(o, { skin: o.mark?.skin && (o.mark.at ? { rest: o.mark.at } : patient.surface(o.mark.region)), injury: P.injury, wound: P.wound, volume: P.volume, rest: [...P.cuts, ...P.breaks].map((x) => ({ wound: !!x.rate, pt: x.pt })) }) : { marks: [] }; if (o.open) P.seen.marks.push({ kind: 'bone', at: P.injury.pt.rest, r: 0.026, k: 1 });
  P.seen.flail = P.tissue.ribsL?.flail ? 'L' : P.tissue.ribsR?.flail ? 'R' : null; if (P.seen.eyes?.slight) P.seen.eyes = { [P.seen.eyes.slight]: 0.47 }; if (/long|bob|braid|bangs/.test(patient.look_.hair ?? '')) for (const m of P.seen.marks) if (m.to && Math.abs(m.at[0]) > 0.06) Object.assign(m, noseRun(m)); // under long hair, nobody could see it
  P.lungs = lungsFor(o, { seen: P.seen, tissue: P.tissue }); patient.setSeen(P.seen, MARKS); S.fluidKind = o.fluid;
  if (S.sit && o.condition) fitOut(o); puddle && (puddle.visible = false); S.mouthUntil = 0; S.agreed = S.saidNo = S.missed = false; S.told = -99; S.began = S.signed = S.angry = S.lash = S.late = S.lateOff = null;
  S.pose = o.pose ?? 'supine'; S.bag = supply(S.level); gear.reset(o);
  for (const p of props) if (['jacket', 'boards', 'bottle'].includes(p.id)) { p.group.visible = true; }
  S.load = S.sit?.load ? theLoad(S.sit.load) : null; if (S.aed) { S.aed.state = 'idle'; } drawHolds();
}

/* ================= paramedics ================= */
function tickEMS() {
  evac.tick(); if (S.ems || S.ended || S.over || evac.waiting) return audio.siren(0);
  if (!S.due) { // when they'll be here: known from the 911 call, or once everything has been done
    if (evac.there) S.due = S.t; else if (S.set.ems === 'timed') { if (S.call?.sent) S.due = Math.max(S.t, S.call.sent + S.set.eta * 60); }
    else if ((refusing() && S.events.some((e) => e.id === '911') && S.events.some((e) => e.id === 'risks')) || readyForEMS(S.events, { alert: P.loc === 'A', arrest: P.arrest || P.shocks > 0, trauma: wholeBody(S.sit), solid: S.sit.solid })) S.due = S.t + SIREN;
  } else if (evac.there) S.due = Math.min(S.due, S.t);
  const left = S.due ? S.due - S.t : Infinity, inside = S.sit?.weather === 'indoor', v = evac.there ? 0 : sirenAt(left); audio.siren(v, inside); if (v && !S.coming) { S.coming = true; say(inside ? 'Outside, a siren is getting closer.' : 'A siren, getting closer.'); }
  if (left > 0) return; audio.pullUp(inside); S.coming = false;
  S.ems = { at: S.t }; S.fast = false;
  const e = world.entryAt(), far = Math.max(1, e.length() / 17), from = (i) => { const p = world.near(e.x / far + i * 0.8, e.z / far, 0.3); return [p.x, world.height(p.x, p.z), p.z]; };
  medics = [0, 1].map((i) => { const h = new Human({ person: nextPerson('medic'), pos: from(i) }); scene.add(h.group); return { h, to: world.near(1.35 - i * 2.9, -1.5, 0.28, 1.2), walkT: i, id: 'm' + i }; });
  { const p = medics[0].h.person; V.cast('medic', { sex: p.sex, age: p.age, name: p.name }); audio.prepare(MEDIC_HI, 'medic'); }
  const b = trolleyBag(); medics[0].h.group.add(b); b.position.set(-0.36, 0.42, 0.05); b.scale.setScalar(0.8);
}
function tickMedics(dt) {
  medics.forEach((m, i) => {
    const d = m.to.clone().sub(m.h.pos), l = d.length();
    if (l > 0.06) { const v = stride(m, m.h, heading(m, m.h, m.to), dt * 2, dt); turn(m.h, Math.atan2(v.x, v.z), dt); } else {
      if (!m.at) { m.at = true; m.h.over = {}; if (i === 0) { say(MEDIC_HI, 'Paramedic'); m.h.talk = 1.4; S.greeted = Promise.resolve(audio.speak(MEDIC_HI, 0.9, 'medic')).catch(() => {}); { const w = world; after(() => w === world && openEnd(), 1800); } } }
      turn(m.h, i || !S.handing ? Math.atan2(-m.h.pos.x, -m.h.pos.z) : Math.atan2(player.x - m.h.pos.x, player.z - m.h.pos.z), dt); m.t = m.h.talk > 0 ? (m.t ?? 0) + dt : 0; m.h.act = m.h.talk > 0 ? { kind: 'talk', t: m.t, at: new V3(player.x, 1.5, player.z) } : null;
    } m.h.update(dt);
  });
}
const openEnd = () => (mci.on() ? openTransport() : S.sit ? openHandover() : report('Paramedics are here'));
/** On the practice ground there's nothing to mark, only a list of what was recorded. */
function report(title) {
  S.ended = true; const p = show('END', { title, cls: 'end full', close: away, make: (b) => PANEL.report(b, { events: S.events.filter((e) => e.text && e.id !== 'answered').map((e) => [ui.timeS(e.t), e.text]), rows: [{ label: 'Send them away and keep practising', run: away }] }) });
  p.outside = () => {};
}

/* ================= handover ================= */
/** In your own words, in the scene. The form is only for players who chose to pick from lists. */
function openHandover() {
  if (S.over) return; S.ended = true; hush(); [...S.holds].forEach(endHold); S.fast = false; keys.clear();
  if (!S.handing) { const say = S.set.talk !== 'list'; S.handing = { f: {}, text: '', said: [], ask: MEDIC_HI, say, form: !say, type: S.set.talk !== 'voice' || !voice.mic }; }
  if (S.handing.form) return drawHandover();
  hidePanels(); faceMedic(); drawSay(); const h = S.handing; if (!h.type) (S.greeted ?? Promise.resolve()).then(() => S.handing === h && !h.text && !h.asked && giving() && listenHandover(true));
}
const MEDIC_HI = 'Hi, we’re with paramedic services. What have you got?';
/** You're talking to the paramedics, and nothing is open over it. */
const giving = () => !!S.handing?.say && !S.over && !S.panel;
function faceMedic() { const m = medics[0]; if (m) focus = () => m.h.pos.clone().add(new V3(0, 1.52, 0)); }
function medicSays(t) { const h = S.handing; h.ask = t; if (medics[0]) medics[0].h.talk = 1.4; return Promise.resolve(audio.speak(t, 0.9, 'medic')).catch(() => {}); }
function drawSay() {
  const el = $('say'), h = S.handing, on = giving(), old = $('htext'); el.hidden = !on; $('hud').classList.toggle('giving', on); if (!on) return void (el.innerHTML = ''); freeCursor();
  const at = old && document.activeElement === old ? [old.selectionStart, old.selectionEnd] : null; if (old && h.type) h.text = old.value;
  const down = el.querySelector('aside .jot')?.scrollTop ?? 0;
  el.innerHTML = PANEL.handoverSay({ ...h, mic: voice.mic, notes: S.notes, hint: S.set.guide && !h.asked ? 'Age, time, what happened, injuries or illness, symptoms and vital signs, treatment. Then allergies, history, and last food or drink.' : '' });
  for (const b of el.querySelectorAll('[data-do]')) b.onclick = () => ({ talk: listenHandover, done: doneSaying, type: typeInstead, speak: speakInstead })[b.dataset.do]();
  const w = el.querySelector('.words'), book = el.querySelector('aside .jot'); if (w) w.scrollTop = w.scrollHeight; if (book) book.scrollTop = down;
  const box = $('htext'); if (!box) return; let fresh = false; box.focus({ preventScroll: true }); if (at) box.setSelectionRange(...at); else box.setSelectionRange(box.value.length, box.value.length);
  box.oninput = () => { h.text = box.value; h.empty = false; };
  box.onkeydown = (e) => { if (!e.repeat) fresh = true; if (!fresh) return e.preventDefault(); if (e.key === 'Tab') { e.preventDefault(); return speakInstead(); } if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!e.repeat) doneSaying(); } }; // a key still held from walking isn't typing
}
/** Close it for good: the call is being marked, or you've left it. */
function endSay() { const h = S.handing; if (h?.listening) { h.listening = false; V.cancel(); } if (h) h.say = false; drawSay(); }
function speakInstead() { const h = S.handing; if (!voice.mic || h.closing) return; h.text = $('htext')?.value ?? h.text; h.type = false; listenHandover(); }
function typeInstead() { const h = S.handing; if (h.listening) { h.listening = false; V.cancel(); } h.type = true; drawSay(); }
/** Speak, pause, and speak again: it all adds up until you say that's everything. */
function listenHandover(auto) {
  const h = S.handing; if (h.closing) return; if (h.listening) return V.finish(); if (!voice.mic) return typeInstead();
  const had = h.text ? h.text.trim() + ' ' : ''; h.listening = true; h.empty = false; drawSay();
  V.listen({ patience: 20000, pause: 12000, update(t) { if (S.handing !== h || !h.listening) return; h.text = had + t; drawSay(); }, done(t) { h.listening = false; h.text = (had + t).trim(); if (S.handing !== h) return; h.finish ? ((h.finish = false), doneSaying()) : drawSay(); },
    fail(why) { h.listening = h.finish = false; if (S.handing !== h) return; if (!voice.mic) h.type = true; drawSay(); if (auto === true || /hidden|stopped/.test(why)) return; no(h.type ? 'The microphone isn’t available here, so type instead.' : 'The microphone didn’t work just now. Try again, or press Tab to type.'); } });
}
function doneSaying() {
  const h = S.handing; if (h.closing) return; if (h.listening) { h.finish = true; return V.finish(); }
  const text = (h.type ? $('htext')?.value ?? h.text : h.text).trim(); if (!text && !h.asked && !h.empty) { h.empty = true; return no('You haven’t told them anything yet. Press Enter again to leave it at that.'); }
  if (text) h.said.push(text); h.text = ''; if ($('htext')) $('htext').value = '';
  if (h.asked || !text) return medicsTake(); h.asked = true; const heard = medicSays('Got it. Anything else we should know?'); drawSay(); if (!h.type) heard.then(() => S.handing === h && !h.closing && !h.listening && giving() && listenHandover(true));
}
/** They take over, while your words are turned into the facts you gave. Claude reads them best. Without it, the game reads them itself. */
async function medicsTake() {
  const h = S.handing, said = h.said.join('\n'), lungs = lungsOn(); h.closing = true; h.words = said; medicSays('Thanks. We’ll take it from here.'); drawSay(); const least = new Promise((go) => after(go, 2600));
  if (said) { let f = null; if (voice.ai) try { f = readHandover(await V.compose(handoverPrompt({ said, mfr: S.sit.level === 'mfr', lungs }), 20000)); } catch {} h.by = f ? 'claude' : 'game'; Object.assign(h.f, f ?? hear(said, { lungs })); }
  await least; const go = () => { if (S.handing !== h || S.over) return; if (S.panel) return (S.under = go); endSay(); lastly(); }; go(); // if the menu is open, wait for it
}
function drawHandover() {
  const h = S.handing, set = (k, v) => () => { keep(); h.f[k] = h.f[k] === v ? '' : v; drawHandover(); }, flip = (k, v) => () => { keep(); const a = h.f[k] ?? []; h.f[k] = a.includes(v) ? a.filter((x) => x !== v) : v === 'none' ? ['none'] : [...a.filter((x) => x !== 'none'), v]; drawHandover(); };
  const chips = (k, list) => list.map(([v, label]) => ({ label, on: h.f[k] === v, run: set(k, v) })), many = (k, list) => list.map(([v, label]) => ({ label, on: h.f[k]?.includes(v), run: flip(k, v) }));
  const keep = () => { for (const e of $('pop').querySelectorAll('[data-f]')) h.f[e.dataset.f] = e.value.trim(); };
  const make = (b) => PANEL.handoverForm(b, { f: h.f, mfr: S.sit.level === 'mfr', mech: chips('mech', Object.entries(MECHANISMS)), injuries: many('injuries', BODY.map((p) => [p, p])), response: chips('response', Object.entries(RESPONSE)), skin: chips('skin', Object.entries(SKIN)), lungs: lungsOn() && many('lungs', Object.entries(SAID)), given: many('given', [...GIVEN, ['none', 'Nothing']]), done: { label: 'Hand over', run: () => { keep(); tidy(h.f); lastly(); } }, say: { label: 'Tell them in your own words', run: () => { h.form = false; h.say = true; hidePanels(); faceMedic(); drawSay(); } } });
  const p = show('HAND', { title: 'Paramedics are here', cls: 'full hform', close: menuOver(drawHandover), make }); p.outside = () => {}; menuButton(); $('pop').querySelectorAll('[data-f]').forEach((e) => (e.oninput = keep));
}
/** Typed answers: "?" or "not checked" is an honest answer, not a blank. */
function tidy(f) { for (const k of Object.keys(f)) if (typeof f[k] === 'string' && /^(\?+|not (checked|sure)|unknown|didn.t check|don.t know)$/i.test(f[k])) f[k] = 'unknown'; }

/* ================= debrief ================= */
/** Everything the marking looks at, as it stands. */
const markFor = () => ({ sit: S.sit, events: S.events, notes: S.notes, end: S.t, kit: [...S.kit], turns: S.turns, lungs: lungsOn() ? lungTruth(P.lungs ?? lungsFor(null), { eased: P.eased, fluid: P.fluid }) : null, hazards: [...world.hazards.filter((z) => (z.kind !== 'fire' || z.control) && !(S.sit.trouble?.late?.kind === z.kind && !S.late)).map((z) => ({ kind: z.kind, control: z.control, ...(S.sit.trouble?.late?.kind === z.kind && { from: S.late }) })), ...(world.lanes.length && PLACES[S.sit.place].lanes?.spots.includes(S.sit.spot) ? [{ kind: PLACES[S.sit.place].lanes.hazard }] : [])] });
/** After handing over, one last look at what's yours to do. Only with the “Possible abuse” skill on, and the same choices whether or not anything is wrong. */
function lastly() {
  const kid = child(), list = kid ? AFTER : SKILLS.AFTER, tip = kid ? worryHint(S.sit) : SKILLS.hint(S.sit); if (!S.handing || S.over || !(S.sit?.skill?.id === 'abuse' || kid && SKILLS.active(S.set.skills).abuse)) return finish(); const h = S.handing, done = (id) => S.events.some((e) => e.id === id && e.after), quit = { label: 'Finish the call', run: () => finish() };
  const p = show('AFTER', { title: 'Before you finish', sub: 'The paramedics have them now. Is there anything else to do?', cls: 'after', close: menuOver(lastly), rows: [...list.map(([id, label]) => ({ label, on: done(id), run: () => { afterCall(id, list); lastly(); } })), quit], ...(S.set.guide && { make: (b) => `<p class="txt">${ui.esc(tip)}</p>${ui.rows(b, [...list.map(([id, label]) => ({ label, on: done(id), run: () => { afterCall(id, list); lastly(); } })), quit])}` }) });
  p.outside = () => {}; menuButton();
}
function afterCall(id, list = AFTER) { const [, , text, then] = list.find((x) => x[0] === id); if (S.events.some((e) => e.id === id && e.after)) return; log(id, text, { after: true }); say(then, null, '', 4000); }
function finish(why) {
  if (mci.on()) return finishMCI([]); endSay();
  const h = S.handing, c = markFor(); if (h?.f) c.handover = { ...gradeHandover(h.f, c, snapshot(P)), words: h.words, by: h.by }; S.ended = true; S.handing = h ?? { over: true }; { const m = mark(c); S.debrief = { m, c, tab: 'result', logged: S.kept ? S.debrief?.logged : logCase(m, S.sit) }; } remember(S.debrief.m, S.sit.condition, S.debrief.m.name); drawDebrief();
}
function drawDebrief() {
  const d = S.debrief, { m, c } = d, go = (tab) => () => { d.tab = tab; drawDebrief(); }, tabs = [['result', 'Result'], ['sheet', 'Marking sheet'], ['time', 'Timeline'], ...(c.handover ? [['hand', 'Handover']] : [])], again = S.sit;
  const p = show('END', { title: 'Debrief', sub: `${PLACES[again.place].name}, ${again.level === 'mfr' ? 'Medical First Responder' : 'Standard First Aid'}`, cls: 'debrief full', close: menuOver(drawDebrief), make: (b) => PANEL.debrief(b, { tabs: tabs.map(([id, label]) => ({ label, on: id === d.tab, run: go(id) })), tab: d.tab, m, logged: d.logged, handover: c.handover, time: ui.timeS, start: c.events.find((e) => e.id === 'arrived')?.t,
    rows: [...c.events.filter((e) => e.text && !/^(answered|hangup|dial)$/.test(e.id)), ...c.turns.filter((t) => t.text).map((t) => ({ ...t, turn: true }))].sort((a, b) => a.t - b.t), foot: [...(S.practice ? afterPractice() : [{ label: 'Next call', run: nextCall }, { label: 'Similar call', run: () => newCall({ like: again.condition }) }]), { label: 'Same call again', run: () => newCall({ again }) }, { label: 'Main menu', run: toHome }] }) });
  p.outside = () => {}; p.tab = go(tabs[(tabs.findIndex((t) => t[0] === d.tab) + 1) % tabs.length][0]); menuButton();
}
function away() {
  medics.forEach((m) => m.h.dispose()); medics = []; S.ems = null; S.ended = false; S.call = null; S.chat = []; S.events = []; hidePanels();
}

/* ================= taking a call ================= */
let calling = 0, staging = null, loading = 0;
/** Get a situation (from Claude if it's available, otherwise the game's own), set the place up, and show the radio call. */
/** A list that belongs to an optional pack is only there with that pack, or on a call from it. */
const shown = (t) => !t.pack || S.set[t.pack] || CONDITIONS[S.sit?.condition]?.pack === t.pack;
const pickPack = (level) => { const o = choice(S.set, level), l = (o.only ?? []).filter((c) => CONDITIONS[c].pack && !S.recent.slice(-3).some((x) => x.condition === c)); return l.length ? roll({ ...o, level, difficulty: S.set.diff, recent: S.recent, want: { condition: rand(l) } }) : null; };
async function newCall({ place, again, like, learn, skill } = {}) {
  endSay(); if (!again) S.practice = learn ?? null; const diff = (S.practice || skill) && S.set.diff === 'mci' ? 'standard' : S.set.diff;
  const n = ++calling, level = again ? again.level ?? 'mfr' : S.practice?.level ?? (diff === 'mci' ? 'mfr' : S.set.level), w = $('wait'); $('wnote').textContent = ''; $('wmenu').onclick = toHome; const done = () => n !== calling; S.running = false; keys.clear(); freeCursor(); S.lent = false; hidePanels(); audio.start(); audio.setVolume(S.set.vol); V.quiet();
  $('start').hidden = true; $('hud').hidden = true; w.hidden = false; $('ready').disabled = true; $('wtitle').textContent = level === 'mfr' ? 'On duty' : 'Out and about'; $('wtext').textContent = ''; $('wbg').classList.remove('on'); const status = (t) => ($('wstat').textContent = t); let sit = again; waitTip.start({ level, avoid: topicsOf(sit) });
  if (!sit && diff === 'mci') sit = incident({ want: { place }, size: view.name === 'low' ? 5 : undefined });
  const o = choice(S.set, level), base = { ...o, level, difficulty: diff, recent: S.recent }, small = !sit && !like && !o.without.includes('kids') && voice.ai && S.set.calls === 'claude' && Math.random() < 0.1; // Claude only writes adults' calls, so now and then the game writes a child's
  const may = S.practice ? {} : SKILLS.active(S.set.skills), luck = Math.floor(Math.random() * 2 ** 31), hit = sit ? null : skill ?? SKILLS.choose(luck, may); // whether this call is about the people, before anyone writes it
  if (hit) { const x = roll({ ...base, seed: luck, want: { skill: hit, ...(like ? { condition: like } : place && !skill ? { place, fixed: true } : {}) } }); if (x.skill || !like) sit = x; }
  for (let i = 0; small && !sit && i < 400; i++) { const x = roll({ ...base, want: place ? { place, fixed: true } : {} }); if (x.kid) sit = x; }
  if (!sit && !like && o.packs.length && Math.random() < 0.12 + 0.12 * o.packs.length) { const x = PLACES[place] ? null : pickPack(level); if (x) sit = x; } // Claude never writes these
  if (!sit && !like && voice.ai && S.set.calls === 'claude') { const seed = Math.floor(Math.random() * 2 ** 31), ask = askPrompt({ ...base, seed, place }); if (ask) { status('Claude is thinking of a call…'); try { sit = readAnswer(await V.compose(ask, 25000), { ...base, seed }); } catch {} if (done()) return; } }
  sit ??= roll({ ...base, want: like ? { condition: like } : place ? { place, fixed: true } : {} }); if (!again) { S.recent.push({ condition: sit.condition, place: sit.place, spot: sit.spot }); S.recent = S.recent.slice(-12); try { localStorage.setItem('onscene.recent', JSON.stringify(S.recent)); } catch {} }
  S.whole = sit.casualties ? sit : null; waitTip.avoid(sit); status('Getting there…'); await new Promise((r) => setTimeout(r, 40));
  try { await setUp(sit, () => !done()); } catch (e) { console.error(e); if (done()) return; waitTip.stop(); status('This place didn’t load. Check your connection, then try again.'); $('ready').disabled = false; $('ready').onclick = () => newCall({ place, again, like, learn, skill }); return; }
  if (done()) return; $('wbg').style.backgroundImage = `url(assets/ui/places/${sit.place}.jpg)`; $('wbg').classList.add('on'); $('wtitle').textContent = `${sit.occasion[0].toUpperCase()}${sit.occasion.slice(1)}, ${ui.time(S.t)}`; $('wtext').textContent = `“${sit.dispatch}”`; $('wtext').className = sit.dispatch.length > 200 ? 'xlong' : sit.dispatch.length > 110 ? 'long' : ''; $('wfrom').textContent = level === 'mfr' ? 'Radio' : 'Someone calls out'; $('wnote').textContent = place && !again && sit.place !== place ? `None of the calls you chose happen at ${PLACES[place].name}, so this one is somewhere else.` : ''; if (level === 'mfr') sfx.radio();
  waitTip.rest(); status(''); $('ready').disabled = false; $('ready').onclick = arrive; $('ready').focus();
}
function arrive() { waitTip.stop(); $('wait').hidden = true; $('wfrom').textContent = ''; begin(); log('dispatch', `Call: “${S.sit.dispatch}”`); if (S.duty) { openKit(); npcSay(partner, 'What do you want to bring?'); } else recall(); }
async function practise() { endSay(); const n = ++calling; S.running = false; keys.clear(); freeCursor(); S.lent = false; hidePanels(); audio.start(); V.quiet(); $('wnote').textContent = ''; $('wmenu').onclick = toHome; $('start').hidden = true; $('hud').hidden = true; $('wait').hidden = false; $('ready').disabled = true; $('wtitle').textContent = 'Practice ground'; $('wbg').classList.remove('on'); $('wfrom').textContent = ''; $('wtext').textContent = ''; $('wstat').textContent = 'Getting there…'; waitTip.start({ level: S.set.level }); await setUp(null, () => n === calling); if (n !== calling) return; waitTip.stop(); $('wait').hidden = true; begin(); }
/* ================= input ================= */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
/** The parts of them you can touch. AED pads only go on the trunk, so an arm beside it isn't in the way. */
const touchable = () => (S.item === 'pads' ? patient.proxies.filter((p) => /^(chest|abdomen|back|shoulder)/.test(p.userData.region)) : patient.proxies);
function pick() {
  camera.updateMatrixWorld();
  ndc.set((mouse.x / innerWidth) * 2 - 1, -(mouse.y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hits = [...mci.hits(ray), ...ray.intersectObjects(touchable(), false).filter((h) => !flat() || h.object.userData.region !== 'back'), ...npcs.flatMap((n) => ray.intersectObjects(n.h.proxies, false).map((h) => ({ ...h, npc: n }))), ...ray.intersectObjects(props.filter((p) => p.group.visible).map((p) => p.group), true)].sort((a, b) => a.distance - b.distance);
  let h = hits[0]; if (h?.npc?.at && /^(do|head|press)$/.test(h.npc.job?.type) && S.item && player.kneel) h = hits.find((x) => x.object.userData.region && !x.npc && x.distance < h.distance + 1.2) ?? h; // you're reaching past whoever is working on them
  const beyond = h && !h.object.userData.region && h.distance > 1.5 ? h : null; let near_ = null; // someone in the background doesn't get in the way of the person in front of you
  if ((!h || beyond) && player.kneel && !getHold('hands')) for (let i = 0; i < (beyond ? 8 : 16) && !near_; i++) { // a near miss still counts, so hands and feet aren't fiddly
    const d = i < 8 ? 26 : 52, t = (i % 8) * Math.PI / 4; ray.setFromCamera(new THREE.Vector2(((mouse.x + Math.cos(t) * d) / innerWidth) * 2 - 1, -((mouse.y + Math.sin(t) * d) / innerHeight) * 2 + 1), camera);
    near_ = ray.intersectObjects(touchable(), false).filter((x) => !flat() || x.object.userData.region !== 'back')[0];
  }
  if (!near_ && h?.object.userData.prop && player.kneel && !getHold('hands')) for (let i = 0; i < 8 && !near_; i++) { // a hand or foot hanging in front of a bag
    const t = i * Math.PI / 4; ray.setFromCamera(new THREE.Vector2(((mouse.x + Math.cos(t) * 26) / innerWidth) * 2 - 1, -((mouse.y + Math.sin(t) * 26) / innerHeight) * 2 + 1), camera);
    const q = ray.intersectObjects(touchable(), false)[0]; if (q && q.distance < h.distance && /^(hand|foot)/.test(q.object.userData.region)) near_ = q;
  } h = near_ ?? h;
  if (h?.cas !== undefined) return h.distance < 16 ? { type: 'cas', cas: h.cas, name: 'Casualty' } : null;
  if (!h || (h.distance > 6.5 && !h.object.userData.prop)) return null; // too far off to talk to or touch
  if (h.npc) return { type: 'npc', npc: h.npc, name: nName(h.npc) };
  if (h.object.userData.region) return { type: 'region', point: h.point, region: h.object.userData.region, name: REGION_NAME[h.object.userData.region] };
  return { type: 'prop', prop: h.object.userData.prop, name: h.object.userData.prop.name };
}
function interact(h) {
  if (S.task) return; if (h && S.intro) { S.intro = 0; drawHolds(); }
  { const m = getHold('hands'); if (m && (!h || h.type === 'region')) return m.touch && palpate(m.touch.region, m.touch.p); }
  if (h?.type === 'region' && lungsOn() && S.item === 'stethoscope' && /chest|back/.test(h.region)) return listenTo(h.region, h.point.clone());
  if (h?.type === 'region' && S.item && !tap.on) { hover = h; return act('item'); } // what's in your hand goes where you click
  if (!h) { // click the ground to walk there
    if (looking()) return; const g = new V3(); if (ray.ray.intersectPlane(new THREE.Plane(new V3(0, 1, 0), 0), g) && g.length() < 24 && !busyHolds().length) { walk = { x: g.x, z: g.z }; focus = null; player.kneel = false; } return;
  }
  if (h.type === 'region') { const p = h.point.clone(); p.rest = h.point.rest; return player.kneel || UP.includes(S.pose) ? near(h.region, () => palpate(h.region, p), p) : near(h.region, () => {}); }
  if (h.type === 'cas') { if (busyHolds().length) return claim(2); walk = { ...mci.walkTo(h.cas), then: () => mci.go(h.cas) }; focus = null; return; }
  if (h.type === 'npc') { S.talkTo = h.npc.id; return talkMode() === 'list' || h.npc.partner ? openTalk() : talk('people'); }
  if (h.prop.use) return reachable(h.prop.group.position, 1.5) ? h.prop.use() : approach(h.prop.group.position, h.prop.use, 0.8);
  if (h.prop.kit) { const f = () => { player.kneel = true; h.prop.id === 'tank' ? gear.openTank() : openBag(h.prop.id); }; return reachable(h.prop.group.position, 2.2) ? f() : approach(h.prop.group.position, f, 0.7); }
  if (h.prop.id === 'bag') return openBag('bag');
  if (h.prop.id === 'aed') return reachable(h.prop.group.position, 2.2) ? openAED() : approach(h.prop.group.position, () => { player.kneel = true; openAED(); }, 0.7);
  const get = () => { S.item = h.prop.id; h.prop.group.visible = false; drawHolds(); };
  if (reachable(h.prop.group.position, 1.6)) get(); else approach(h.prop.group.position, get, 0.8);
}
function putAway() { if (!S.item) return; const p = props.find((x) => x.id === S.item); if (p) p.group.visible = true; S.item = null; drawHolds(); }
/** Esc undoes the latest thing: go back or close a list, stop, let go, put away. With nothing left, it opens the menu. */
let escAt = 0, escBy = '';
function escape(by = 'key') {
  const now = performance.now(), twice = by !== escBy && now - escAt < 300; escAt = now; escBy = by; if (twice) return; // one press can arrive both as a key and as the cursor coming back
  if (by === 'lock' && /^(END|HAND|AFTER)$/.test(S.panel)) return; if (giving()) { const h = S.handing; if (h.listening) { h.listening = false; V.cancel(); } S.under = () => S.handing === h && (faceMedic(), drawSay()); return openPause(); } if (hush()) return; const p = ui.active; if (p) return (p.back ?? p.close)();
  if (S.task) { const t = S.task; S.task = null; ui.task(null); t.stopped?.(); return say('You stop.'); }
  const h = S.holds.at(-1); if (h && !h.locked && (!S.item || S.itemSeq < h.seq || goFirst(h))) return endHold(h);
  if (S.item) return putAway(); openPause();
}
const paused = () => S.panel === 'Esc';
function holdKey(k, d) {
  const want = S.holds.findLast((h) => h.key && h.keys?.some((x) => x[0] === k));
  if (want) { if (d) { want.used = (want.used ?? 0) + 1; ui.learned(want); } want.key(d, k); return true; } return false;
}
/** An AED within reach. On a touch screen it has its own button, so you don't look away from the chest to find it. */
function aedHere() { const p = props.find((x) => x.id === 'aed' && x.group.visible); return p && p.group.getWorldPosition(new V3()).distanceTo(camera.position) < 3.2 ? p : null; }
function command(k) {
  if (k === 'Aed') { const p = aedHere(); return p && interact({ type: 'prop', prop: p, name: p.name }); }
  if (k === 'F') return; if (k === 'Menu') return ui.active ? escape() : openPause(); if (k === 'Turn') { turning_ = turning_ ? 0 : Math.PI * 2; walk = focus = pin = null; return drawKit(); }
  if (k === 'Go') { if (S.task || busyHolds().length) return; pin = null; S.intro = 0; return near('chest', () => drawHolds()); }
  if (k === 'Side' || k === 'Back') return around(k);
  if (k === 'H') return getHold('hands') ? dropHands() : S.task ? null : startHands();
  if (k === 'G') return palms();
  if (k === 'Tab') return setTouch(S.touch === 'quick' ? 'careful' : 'quick', true);
  if (k === 'J' && guide.skip()) return;
  if (k === 'C') { player.kneel = !player.kneel; walk = null; return drawKit(); }
  if (k === 'Esc') return openPause();
  if (k === 'X' && S.call?.live) return hangUp();
  if (talkMode() !== 'list' && (mic.on || mic.wait || (!S.panel && !S.task))) { if (k === 'T') return talk('people'); if (k === 'P') return S.call?.live ? talk('911') : dial(); }
  if (OPEN[k]) return S.panel === k ? hidePanels() : S.task ? null : OPEN[k]();
}
addEventListener('keydown', (e) => {
  if (!S.running) { if (document.querySelector('dialog[open]')) return; const home = atHome();
    if (/^n$/i.test(e.key) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { const t = waitTip.on ? waitTip : home && menuTip.on ? menuTip : null; if (t) { e.preventDefault(); return void t.next(); } }
    if (e.key === 'Escape' && !e.repeat) { if (!$('wait').hidden) toHome(); else if (home && openFold && drawHome.tab === 'S') { openFold = null; drawHome('S'); } else if (home && drawHome.tab !== 'S') drawHome(drawHome.tab === 'learn' ? 'G' : 'S', true); }
    if (home && drawHome.tab === 'learn' && !e.repeat && /^([1-9]|Enter|Arrow(Left|Right))$/.test(e.key) && ui.key(e.key)) return e.preventDefault();
    if (home && e.key.startsWith('Arrow') && e.target.tagName !== 'INPUT' && ui.key(e.key)) return e.preventDefault(); if (home && e.key === 'Enter' && ui.active?.sel >= 0) { e.preventDefault(); return ui.key('Enter'); }
    if (e.key === 'Enter' && !/BUTTON|SELECT/.test(e.target.tagName)) { const b = home ? $('go') : !$('wait').hidden ? $('ready') : null; if (b && !b.disabled) { e.preventDefault(); b.click(); } } return; }
  const typing = /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range';
  if (typing) { if (e.key === 'Escape') { e.preventDefault(); escape(); } return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (giving() && !/^([wasd]|Arrow\w+|Escape)$/i.test(e.key)) { const h = S.handing, k = e.key.toLowerCase(); if (/^(t|enter|tab| )$/.test(k)) e.preventDefault(); if (e.repeat || h.closing) return; if (k === 'enter') return doneSaying(); if (k === 't') return h.type ? $('htext')?.focus() : listenHandover(); if (k === 'tab') return h.type ? speakInstead() : typeInstead(); return; }
  const k = e.key.length === 1 ? (e.key === ' ' ? 'Space' : e.key.toUpperCase()) : e.key;
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace', "'", '/'].includes(k)) e.preventDefault();
  if (alone && k === 'Space') { if (!e.repeat) pushAlone(); return; }
  if (k === 'F') { S.fast = true; return; }
  if (['Space', 'R', 'U', 'Enter'].includes(k)) { if (!e.repeat && holdKey(k, true)) { e.preventDefault(); return; } if (k === 'Space') return; }
  if (e.repeat) return;
  if (k === 'Escape') { e.preventDefault(); return escape(); }
  if (S.soft) lookFreely();
  if (ui.key(k)) return e.preventDefault();
  if (/^[0-9QERVZLYI]$/.test(k) && pickOption(0, k)) return;
  if ('WASD'.includes(k) && ui.active) { if (paused() || S.panel === 'END') return; if (S.panel !== 'K') hidePanels(); } // walking off closes what you had open
  if ('WASD'.includes(k) || k.startsWith('Arrow')) { keys.add(k); if (k !== 'ArrowLeft' || k !== 'ArrowRight') walk = null; return; }
  if (k === 'T' || k === 'P' || k === 'N') e.preventDefault(); // don't type the letter into the box it opens
  command(k);
});
addEventListener('keyup', (e) => { const k = e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : e.key; keys.delete(k); if (mic.on?.ready && !mic.on.typed && k === (mic.on.kind === '911' ? 'P' : 'T') && performance.now() - mic.on.down > 700) V.finish(); if (k === 'F') S.fast = false; if (k === 'Space' && S.running) holdKey(k, false); });
addEventListener('blur', () => { keys.clear(); S.fast = false; holdKey('Space', false); });
/* Mouse look: the cursor is hidden and the mouse turns your head. If the browser refuses, dragging still works. */
const locked = () => document.pointerLockElement === canvas;
/** After Esc the browser won't hide the cursor again for a moment. "Soft" look covers the gap: hidden by us, and still turning your head. */
const looking = () => locked() || S.soft, mouseLook = () => S.set.look === 'free' && !tap.on;
function soft(on) { S.soft = on; document.body.classList.toggle('soft', on); if (on) { mouse.x = innerWidth / 2; mouse.y = innerHeight / 2; } }
let releasing = false, refused = 0, ever = false; const deny = () => { if (!ever) { refused++; soft(false); } };
function lookFreely() {
  S.lent = false; if (!mouseLook() || !S.running || locked() || refused > 1) return; soft(true);
  try { canvas.requestPointerLock()?.catch?.(deny); } catch { deny(); }
}
/** Back to looking around, once whatever needed the cursor is gone. It waits a moment, because one panel often opens another. */
let again_ = 0; function lookAgain() { clearTimeout(again_); again_ = setTimeout(() => S.lent && S.running && !ui.active && !giving() && lookFreely(), 40); }
/** Anything you can click, type in or scroll gets the real cursor for as long as it's open. */
function freeCursor() { soft(false); document.body.classList.remove('lock'); if (locked()) { releasing = true; document.exitPointerLock(); } if (mouseLook()) S.lent = true; }
document.addEventListener('pointerlockerror', deny);
document.addEventListener('pointerlockchange', () => {
  document.body.classList.toggle('lock', locked()); keys.clear(); if (locked()) { ever = true; releasing = false; soft(false); if (S.lent) return freeCursor(); drag = null; mouse.x = innerWidth / 2; mouse.y = innerHeight / 2; return; }
  const esc = !releasing; releasing = false; holdKey('Space', false); if (!esc || !S.running) return; // otherwise the player pressed Esc
  if (!document.hasFocus()) return; soft(true); escape('lock'); if (S.soft) setTimeout(() => S.soft && lookFreely(), 1400);
});
let clicking = false, entering = false, mouseHeld = false;
addEventListener('pointerdown', (e) => { if (e.button === 0) mouseHeld = true; }, true); for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, () => { mouseHeld = false; if (S.running) liftOff(); }, true);
document.documentElement.addEventListener('mouseleave', () => soft(false));
document.addEventListener('mousemove', (e) => {
  if (!looking() || ui.active || Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
  if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) focus = null;
  const k = 0.0021 * S.set.sens * (camera.fov / 62); player.yaw -= e.movementX * k; player.pitch = Math.max(-1.45, Math.min(1.1, player.pitch - e.movementY * k));
});
document.addEventListener('mousedown', (e) => {
  if (entering) { entering = false; return; } if (!looking() || !S.running || ui.active) return; e.preventDefault(); if (S.soft) lookFreely();
  if (e.button === 2) return S.holds.length || S.item || S.task ? escape() : undefined;
  if (e.button !== 0) return;
  if (holdKey('Space', true)) { clicking = true; return; }
  hover = pick(); interact(hover);
});
document.addEventListener('mouseup', () => { if (clicking) { clicking = false; holdKey('Space', false); } });
let drag = null, pressing = false; const fingers = new Map();
addEventListener('pointerdown', () => (pressing = true), true); addEventListener('pointerup', () => setTimeout(() => (pressing = false), 60), true);
canvas.addEventListener('pointerdown', (e) => { if (looking()) return; if (S.running && ui.active) return void (ui.active.outside ?? ui.active.close)?.(); if (tap.on && S.running) { fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); turning_ = 0; if (fingers.size > 1) { drag = null; return; } mouse.x = e.clientX; mouse.y = e.clientY; } if (mouseLook() && S.running && refused < 2 && !giving()) { entering = true; return lookFreely(); } drag = { x: e.clientX, y: e.clientY, moved: false }; canvas.setPointerCapture(e.pointerId); canvas.focus({ preventScroll: true });
  if (S.running && lungsOn() && S.item === 'stethoscope' && !ui.active) { hover = pick(); if (hover?.type === 'region' && /chest|back/.test(hover.region)) { drag = null; interact(hover); } } });
canvas.addEventListener('pointermove', (e) => {
  if (looking()) return; const f = fingers.get(e.pointerId); if (f && fingers.size === 2) { const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; }, was = gap(); f.x = e.clientX; f.y = e.clientY; closer = Math.max(1, Math.min(4, (closer * gap()) / was)); return; }
  mouse.x = e.clientX; mouse.y = e.clientY; if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) < (tap.on ? 9 : 5)) return;
  drag.moved = true; drag.x = e.clientX; drag.y = e.clientY; focus = null; canvas.classList.add('turn');
  if (tap.on) { const k = ((camera.fov * Math.PI) / 180 / innerHeight) * 1.35 * S.set.sens; player.yaw += dx * k; player.pitch = Math.max(-1.45, Math.min(1.1, player.pitch + dy * k)); return; } // the scene follows your finger
  player.yaw += dx * 0.0042 * S.set.sens; player.pitch = Math.max(-1.45, Math.min(1.1, player.pitch + dy * 0.0036 * S.set.sens));
});
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, (e) => fingers.delete(e.pointerId) && fingers.size && (drag = null));
canvas.addEventListener('pointerup', () => { if (tap.on && S.running) { if (drag && !drag.moved && !giving()) tapped(); } else if (giving()) $('htext')?.focus({ preventScroll: true }); else if (drag && !drag.moved && S.running) { hover = pick(); interact(hover); } drag = null; canvas.classList.remove('turn'); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
for (const id of ['belt', 'hands', 'call']) $(id).onclick = (e) => { const b = e.target.closest('button'); if (b) { b.blur(); command(b.dataset.k); } };
$('opts').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k === 'Unpin') return void (pin = null); if (b.dataset.k === 'Click') return hover && interact(hover); if (b.dataset.k) return command(b.dataset.k); pickOption(+b.dataset.n); };
$('mic').onclick = (e) => { const k = e.target.closest('button')?.dataset.k; if (k === 'Esc') hush(); else if (k && !mic.wait?.armed) command(k); };
$('hands').addEventListener('pointerdown', (e) => { if (tap.on && e.target.closest('[data-k=F]')) holdDown('F'); });
/** A button you hold: walking, pulling, or speeding up time, until the finger comes off. */
function holdDown(k) { const end = () => { removeEventListener('pointerup', end); removeEventListener('pointercancel', end); k === 'F' ? (S.fast = false) : keys.delete(k); }; addEventListener('pointerup', end); addEventListener('pointercancel', end); k === 'F' ? (S.fast = true) : keys.add(k); }
$('holds').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k;
  if (k === 'Esc') return escape(); if (/^[FWASD]$/.test(k) && tap.on) { e.preventDefault(); return holdDown(k); } if (k === 'Go' || k === 'Turn') return command(k); if (k === '5') return act('item'); if (k === 'Space' || k === 'R' || k === 'U' || k === 'Enter') holdKey(k, true); if (k === 'Space') for (const up of ['pointerup', 'pointercancel']) addEventListener(up, () => holdKey(k, false), { once: true });
});

/* ================= medical first responder equipment ================= */
const skills = createSkills({ S, nName, say, npcSay, log, no, after, show, hidePanels, drawKit: () => drawKit(), reply, patientSays, disp, turned, give, shoved, hurtBy, player, audio, ui, PANEL, alive: () => P.loc === 'A' && !P.arrest && !P.block && !(P.fit > 0), talking: () => !!mic.on || !!mic.busy || S.t - (S.spoke ?? -9) < 2.5, get P() { return P; }, get patient() { return patient; }, get npcs() { return npcs; } });
const evac = createEvac({ S, say, npcSay, log, no, sfx, task, near, choose, startHold, endHold, getHold, hidePanels, prop, player, scene, turned, give, helperHas, ouch, lower, slideAll, getOut, bringKit, POSES, unfocus: () => (walk = focus = null), letGo: dropping, get P() { return P; }, get patient() { return patient; }, get world() { return world; }, get npcs() { return npcs; }, get partner() { return partner; } });
const haul = createHaul({ S, say, npcSay, log, no, sfx, prop, player, camera, scene, evac, cabinet: aedCabinet, model: (id) => (id === 'aed' ? aedUnit() : id === 'board' ? longBoard() : id === 'ked' ? kedFlat() : id === 'chair' ? stairChair(true) : kitBag(id)), busy: () => !!S.task || busyHolds().length > 0, claim: () => claim(2), putAway, unpack, placeAED, hidePanels, openPost: openKit, redraw: drawKit, walk: walkFar, face: (x, z, y = 0.7) => (focus = () => new V3(x, world.height(x, z) + y, z)), get props() { return props; }, get npcs() { return npcs; }, get partner() { return partner; }, get world() { return world; } });
const gear = createGear({ monitor: () => monitor(true), airwayHeld: () => keeps(partner, 'tilt') || keeps(partner, 'jaw') || keeps(partner, 'seal'), setHead, redraw: () => drawHolds(), unmask: () => unmask(partner), youBag: () => { if (keeps(partner, 'bvm')) { npcSay(partner, 'You take the bag. I’ve got the mask.'); become(partner, jobFor('seal')); } }, S, ui, sfx, log, say, no, near, task, startHold, endHold, getHold, spend, choose, show, hidePanels, get P() { return P; }, get patient() { return patient; }, get world() { return world; }, get props() { return props; }, player, prop, scene, camera, dropHands, patientSays, maskHold, breathe, tension, D, padPoint, bare, wounded, hurt, ouch, alert, regionPos, target, cuff,
  helperHas: (type) => (type === 'head' ? helperHas('head') : partner?.at && partner.job?.task === type ? partner : null), focusOn: (f) => (focus = f), zoomTo: (f) => (zoom = f ? { until: S.t + 0.5, f } : null), glow: (color, size) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, opacity: 0.8, depthTest: false, depthWrite: false })); g.scale.setScalar(size); g.renderOrder = 6; scene.add(g); return g; },
  ownChoke: (r) => dressingEffect(P.dressings[r]).choke > 0.5, facts: patientFacts, snap: () => snapshot(P) });

const guide = createGuide({ S, skills, get pin() { return pinned(); }, get pinPlace() { const h = pinned(); return h && placeOf(h); }, turnTo(fn, drop) { if (drag || walk || S.holds.some((h) => !/^(pressure|head|light|airway)$/.test(h.id))) return false; if (drop) pin = null; focus = fn; return true; }, hidden: covered, ways: () => (SEATED.includes(S.pose) || UP.includes(S.pose) ? 3 : 1), refusing, inCar, get P() { return P; }, get patient() { return patient; }, get world() { return world; }, get props() { return props; }, get npcs() { return npcs; }, get partner() { return partner; }, get opt() { return opt; }, getHold, bare, flat, regionPos, talkMode, nName, player, camera, markFor, lungsOn, evac, get mci() { return mci; } });
$('guide').onclick = (e) => { if (e.target.closest('[data-skip]')) { guide.skip(); canvas.focus(); } else if (tap.on) guide.more(); };

/* ================= several casualties ================= */
const mci = createMCI({ S, player, scene, sfx, get P() { return P; }, get patient() { return patient; }, get world() { return world; }, get npcs() { return npcs; }, get blood() { return blood; }, set blood(b) { blood = b; }, newBlood() { const b = createBlood(scene, renderer); b.quality = blood.quality; b.level = blood.level; return b; }, get blanket() { return blanket; }, set blanket(b) { blanket = b; }, dressed, getHold, log: (...a) => log(...a), stride, turn, gait,
  build(o) { S.building = true; try { resetPatient(o); } finally { S.building = false; } }, use(h, p) { patient = h; P = p; V.be('patient', h.person); hover = seen = null; S.feel = S.felt = null; }, redraw: drawHolds,
  letGo() { [...S.holds].forEach(endHold); S.sel = null; closeMenu(); if (partner?.job?.type === 'do' && !/^(radio|cpr)$/.test(partner.job.task)) { partner.queue = []; give(partner, null); } }, busy: () => busyHolds().some((h) => !LIGHT.includes(h.id)) || !!S.task,
  slide(x, z) { slideAll(x, z); if (walk) { walk.x -= x; walk.z -= z; walk.way = null; } focus = null; bPhase = 0; },
  /** You carry the bags, so they go down beside whoever you're with. */
  bagsHere() { for (const k of S.kit) { const o = k === 'bag' ? bagProp : props.find((p) => p.id === k); if (!o?.group.visible) continue; const s = player.x >= 0 ? 1 : -1, [x, z] = PLACE[k] ?? [1.05, 0.5], q = world.near(x * s, z, 0.18, 0.72); o.group.position.set(q.x, world.height(q.x, q.z), q.z); } if (partner && !partner.job) { const s = player.x >= 0 ? -1 : 1; partner.home = world.near(0.95 * s, -0.95, 0.24, 1.05); partner.homeYaw = Math.atan2(-partner.home.x, -partner.home.z - 0.3); } },
  shout(t, c) { const p = c.h.person, id = 'c' + mci.list.indexOf(c); say(t, p.short); V.be(id, p, id.slice(1) % 2); audio.speak(t, 1, id); } });
/** The four tags, always in the same order, with what each means. */
function openTags() { const r = target()?.region ?? 'chest'; near(r, () => show('PICK', { title: 'Triage tag', sub: 'START for adults, JumpSTART for children', cls: 'tags', make: (b) => PANEL.tags(b, Object.entries(TAG).map(([id, [name, why]]) => ({ id, name, why, on: mci.list[mci.at].tag === id, run: () => { closeMenu(); task('Tying on a tag', 0.9, 6, 2, () => mci.putTag(id)); } }))) })); }
/** The ambulances are here: who goes first? */
function openTransport() {
  if (S.over) return; S.ended = true; hush(); [...S.holds].forEach(endHold); S.fast = false; const first = (S.first ??= []); const draw = () => { const p = show('HAND', { title: 'Two ambulances are here', sub: 'Who goes first? Choose in order, then hand over.', cls: 'full sendoff', close: menuOver(() => draw()), make: (b) => PANEL.sendoff(b, mci.list.map((c, i) => ({ tag: c.tag, name: mci.describe(c), n: first.indexOf(i) + 1, run: () => { const k = first.indexOf(i); k < 0 ? first.push(i) : first.splice(k, 1); draw(); } })), { label: 'Hand over', off: !first.length, run: () => finishMCI(first) }) }); p.outside = () => {}; freeCursor(); menuButton(); }; draw();
}
function finishMCI(first) {
  const m = mci.marks(first), again = S.incident && S.whole, tab = S.debrief?.mci ? S.debrief.tab : 'result', d = (S.debrief = { mci: true, tab }); S.ended = true; S.handing ??= { over: true }; S.first = null;
  const c = Object.assign(m, { tell: `${S.incident.name}. ${mci.list.length} people were hurt.`, later: [], noCall: false, cats: { mci: { name: 'Triage', score: m.total / 100 } } }), kept_ = remember(m, null, S.incident.name), cas = mci.list.map((x) => ({ name: ui.cap(mci.describe(x)), tag: x.tag, right: x.truth ?? startTag(x.P, { walks: x.sit.walks, bolt: x.sit.bolt }), now: startTag(x.P, { walks: x.sit.walks, bolt: x.sit.bolt }), at: x.tagAt })), events = S.events.filter((e) => e.text && !/^(answered|hangup|dial)$/.test(e.id)), t0 = S.events.find((e) => e.id === 'arrived')?.t ?? S.t;
  const draw = () => { const go = (t) => () => { d.tab = t; draw(); }, tabs = [['result', 'Result'], ['cas', 'Casualties'], ['sheet', 'Marking sheet'], ['time', 'Timeline']], p = show('END', { title: 'Debrief', sub: `${PLACES[S.sit.place].name}, mass casualty`, cls: 'debrief full', close: menuOver(() => draw()), make: (b) => PANEL.debrief(b, { tabs: tabs.map(([id, label]) => ({ label, on: id === d.tab, run: go(id) })), tab: d.tab, m: c, cas, start: t0, time: ui.timeS, rows: events, foot: [{ label: 'Next call', run: nextCall }, { label: 'Same incident again', run: () => newCall({ again }) }, { label: 'Main menu', run: toHome }] }) }); p.outside = () => {}; p.tab = go(tabs[(tabs.findIndex((t) => t[0] === d.tab) + 1) % tabs.length][0]); menuButton(); }; draw();
}

/* ================= loop ================= */
/** Walking somewhere on a click goes around a danger, never through it. */
function skirt(x, z) {
  const bad = (a) => { const c = Math.cos(a), s = Math.sin(a); return world.risky(player.x + (x * c - z * s) * 0.45, player.z + (x * s + z * c) * 0.45); };
  if (!bad(0) || world.risky(player.x, player.z) || world.risky(walk.x, walk.z)) return [x, z];
  for (let a = 0.3; a < 2.4; a += 0.3) for (const k of [walk.side ?? 1, -(walk.side ?? 1)]) if (!bad(a * k)) { walk.side = k; const c = Math.cos(a * k), s = Math.sin(a * k); return [x * c - z * s, x * s + z * c]; }
  return [x, z];
}
/** Where to head now to get where the walk is going: straight there, or around whatever is in the way. */
function headFor() {
  if (!walk.way) { const free = (x, z) => world.free(x, z, 0.27), risky = world.risky(player.x, player.z) || world.risky(walk.x, walk.z); walk.way = inCar() || clearWay(player, walk, free) ? [] : route(player, walk, (x, z) => free(x, z) && (risky || !world.risky(x, z))); }
  while (walk.way.length && Math.hypot(walk.way[0].x - player.x, walk.way[0].z - player.z) < (walk.long ? 0.3 : 0.12)) walk.way.shift(); return walk.way[0] ?? walk;
}
function movePlayer(dt) {
  const f = (keys.has('W') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('S') || keys.has('ArrowDown') ? 1 : 0), s = (keys.has('D') ? 1 : 0) - (keys.has('A') ? 1 : 0), tr = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0);
  if (tr) { player.yaw += tr * dt * 1.7 * S.set.sens; focus = null; } if (turning_) { const a = Math.min(turning_, dt * 0.95); turning_ -= a; player.yaw += a; player.pitch += (-0.12 - player.pitch) * Math.min(1, dt * 2); if (walk || S.task || !turning_) { turning_ = 0; drawKit(); } }
  const pulling = getHold('drag') ?? getHold('carry'); if (pulling) { if (tap.on && f > 0 && pulling.id === 'carry') { const w = evac.view().next; if (w) { const to = Math.atan2(-w.dx, -w.dz); player.yaw += Math.atan2(Math.sin(to - player.yaw), Math.cos(to - player.yaw)) * Math.min(1, dt * 3.5); } } pulling.go(f, s, dt); } // by touch, you only hold to walk: the way there is found for you
  let vx = 0, vz = 0; const busy = S.task || busyHolds().length, sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
  if ((f || s) && !S.task && !pulling) {
    if (busyHolds().some((h) => !LIGHT.includes(h.id))) { if (!movePlayer.warned) { claim(2); movePlayer.warned = true; } } else { S.holds.filter((h) => LIGHT.includes(h.id)).forEach(endHold); const l = Math.hypot(f, s), sp = player.kneel ? 0.75 : Math.hypot(player.x, player.z) > 4 ? 2.9 * (S.duty && !S.walked ? haul.slowOut() : haul.slow()) : 1.9; vx = ((-sy * f + cy * s) / l) * sp; vz = ((-cy * f - sy * s) / l) * sp; if (S.sel) closeMenu(); focus = null; }
  } else movePlayer.warned = false;
  if (walk && !busy) {
    const dx = walk.x - player.x, dz = walk.z - player.z, l = Math.hypot(dx, dz);
    if (l < 0.07) { const t = walk.then; walk = null; t?.(); } else { const sp = Math.min((tap.on ? 4.8 : walk.long ? 3.6 : 2.6) * (S.haul.length ? haul.slow() : 1), l * 5 + 0.3); const to = headFor(), m = Math.hypot(to.x - player.x, to.z - player.z) || 1; [vx, vz] = skirt((to.x - player.x) / m, (to.z - player.z) / m).map((q) => q * sp); walk.life = (walk.life ?? 0) + dt; if (walk.long && (walk.slow = Math.hypot(player.vx, player.vz) > 0.5 && Math.hypot(player.x - (walk.px ?? 1e9), player.z - (walk.pz ?? 1e9)) > dt * 0.6 ? 0 : (walk.slow ?? 0) + dt) > 0.7) { walk.slow = 0; walk.way = route(player, walk, roomy); } walk.px = player.x; walk.pz = player.z; if (walk.life > (walk.long ? 60 : 14)) { const t = walk.then; walk = null; t?.(); } }
  } else if (busy) walk = walk && busy ? null : walk;
  player.vx += (vx - player.vx) * Math.min(1, dt * 11); player.vz += (vz - player.vz) * Math.min(1, dt * 11);
  let x = player.x + player.vx * dt, z = player.z + player.vz * dt;
  const seated = !flat() && (SEATED.includes(S.pose) || S.pose.startsWith('floor')), hw = UP.includes(S.pose) ? 0.32 : 0.5, z0 = UP.includes(S.pose) ? -0.32 : seated ? -0.4 : -1.12, z1 = UP.includes(S.pose) ? 0.32 : seated ? 0.95 : 1.12; if (Math.abs(x) < hw && z > z0 && z < z1) { if (Math.abs(player.x) >= hw) x = Math.sign(player.x) * hw; else z = player.z <= z0 + 0.05 ? z0 : player.z >= z1 - 0.05 ? z1 : ((x = Math.sign(player.x || 1) * hw), z); if (walk) z += Math.sign(walk.z - z) * dt * 1.5; }
  if (pulling) { x = 0; z = pulling.z ?? -1.3; } else { const p = world.resolve(x, z); if (walk && Math.hypot(p.x - x, p.z - z) > dt * 0.8) walk.life = (walk.life ?? 0) + dt * 4; x = p.x; z = p.z; if (Math.hypot(x, z) < 2.2) { putBagDown(); if (S.haul.length) haul.down(); } if (!S.left && Math.hypot(x - world.start.x, z - world.start.z) > 2.2) setOff(); }
  player.y += (world.height(x, z) - player.y) * Math.min(1, dt * 9);
  const v = Math.hypot(player.vx, player.vz); if (v > 0.4 && !player.kneel) { const b = player.bob; player.bob += dt * v * 4.4; if (Math.floor(b / Math.PI) !== Math.floor(player.bob / Math.PI)) sfx.step(); }
  player.x = x; player.z = z; if (player.kneel && v > 0.4 && (Math.abs(x) > 1.6 || Math.abs(z) > 2)) player.kneel = false; // you get up as you walk off
  player.eye += ((player.kneel ? 0.94 : 1.62) - player.eye) * Math.min(1, dt * 6);
  if (focus) {
    const p = focus(), ln = player.kneel ? 0.13 : 0, ex = p.x - player.x + sy * ln, ez = p.z - player.z + cy * ln, ty = Math.atan2(-ex, -ez), tp = Math.atan2(p.y - player.eye, Math.hypot(ex, ez)) - fov * 0.0007, k = Math.min(1, dt * 5.5);
    player.yaw += (((ty - player.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k; player.pitch += (tp - player.pitch) * k;
  }
  yawSeen.add(Math.round((((player.yaw % 6.283) + 6.283) % 6.283) / 0.6)); if (yawSeen.size >= 7 && !S.events.some((e) => e.id === 'scan')) log('scan', 'Looked around the scene');
  const lean = player.kneel ? 0.13 : 0, wide_ = lens(innerWidth / innerHeight), tf = (((zoom && S.t < zoom.until ? zoom.f : 62) / 62) * wide_) / closer; if (zoom && S.t >= zoom.until) zoom = null; fov += (tf - fov) * Math.min(1, dt * 7); if (Math.abs(camera.fov - fov) > 0.02) { camera.fov = fov; camera.updateProjectionMatrix(); }
  camera.position.set(player.x - sy * lean, player.y + player.eye + Math.sin(player.bob) * 0.012 * Math.min(1, v), player.z - cy * lean); camera.rotation.set(player.pitch, player.yaw, 0); haul.tick();
}
function placeHands(dt) {
  const want = [];
  for (const h of S.holds) if (h.place) want.push(...h.place());
  if (S.task && S.task.hands && !want.length) { const r = S.sel; if (r) { const p = regionPos(r), w = Math.sin(clock.now() / 130) * 0.02; want.push({ p: p.clone().add(new V3(0, 0, -0.075 - w)) }, { p: p.clone().add(new V3(0, 0, 0.075 + w)) }); } }
  else if (flashT > 0 && flashR && !want.length) want.push({ p: regionPos(flashR) });
  const right = new V3(Math.cos(player.yaw), 0, -Math.sin(player.yaw)), m = getHold('hands'), F = S.feel, on = F ?? m?.touch, under = F?.kind === 'under', rest = getHold('skin') ?? getHold('pulse');
  if (F) for (const x of F.pts) { // pressing down twice, or reaching beneath
    const back = new V3(player.x - x.p.x, 0, player.z - x.p.z).normalize(), dip = under ? 0 : -0.014 * Math.sin((Math.PI * 2 * F.t) / F.dur) ** 2, both = !under && F.pts.length < 2 && free() > 1 && /upperLeg|lowerLeg|ruq|luq|rlq|llq|topHead/.test(F.id);
    for (const o of both ? [-0.05, 0.05] : [0]) want.push({ p: x.p.clone().addScaledVector(right, o).addScaledVector(back, under ? 0.02 : 0).setY(under ? 0.035 : x.p.y + dip), flat: under, hug: true });
  } else if (on) for (const x of free() < 2 || patient.regionRadius(on.region) < 0.066 ? [0] : [-0.062, 0.062]) want.push({ p: on.p.clone().addScaledVector(right, x), hug: true });
  const showing = (m && !on) || getHold('palms'); warmth(on && !under ? (F ? { region: F.region, p: F.pts[0].p } : on) : rest?.hands ? rest : null, dt);
  if (/mouth|pupils/.test(getHold('look')?.what) || getHold('light') || getHold('suction')) want.length = 0; // keep your hands out of a close view
  // nearer target to the matching hand
  want.sort((a, b) => a.p.dot(right) - b.p.dot(right)); const slots = want.length > 1 ? [want[0], want[1]] : [null, want[0]];
  handMesh.forEach((g, i) => {
    const w = slots[i], rest = new V3(player.x, player.eye - 0.5, player.z).addScaledVector(right, i ? 0.24 : -0.24).add(new V3(-Math.sin(player.yaw) * 0.12, 0, -Math.cos(player.yaw) * 0.12));
    g.userData.blood.value += (S.blood[i] - g.userData.blood.value) * Math.min(1, dt * 6);
    if (!w && showing && (i || free() > 1 || slots[1])) { // held up, palms toward you
      if (!g.visible) { g.visible = true; g.position.copy(rest); }
      const at = new V3((i ? 1 : -1) * 0.225, -0.1, -0.5).applyEuler(camera.rotation).add(camera.position), q = camera.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 - 0.25, 0, Math.PI + (i ? -0.12 : 0.12), 'ZXY')));
      g.position.lerp(at, Math.min(1, dt * 9)); g.quaternion.slerp(q, Math.min(1, dt * 9)); return;
    }
    if (!w) { g.position.lerp(rest, Math.min(1, dt * 7)); if (g.position.distanceTo(rest) < 0.05) g.visible = false; return; }
    if (!g.visible) { g.visible = true; g.position.copy(rest); }
    const yaw = Math.atan2(player.x - w.p.x, player.z - w.p.z) + (i ? 0.16 : -0.16) + (w.turn ?? 0), pitch = w.tip ? -0.5 : -0.3, off = new V3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(w.tip ? 0.085 : 0.03), lift = (regionRadius(S.sel) ?? 0.05) * 0.8;
    const to = w.p.clone().add(off); to.y += w.tip ? 0.055 : w.roll ? 0.01 : 0.012 + (w.hug || S.holds.some((h) => h.id === 'cpr' || h.id === 'pulse') ? 0.012 : lift);
    g.position.lerp(to, Math.min(1, dt * 14)); g.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch * -1, yaw, 0, 'YXZ')), Math.min(1, dt * 12));
  });
}
/** The palpation region under the dot, refreshed a few times a second, once you're down beside them. */
let seen = null, seenAt = 0;
/** How a whole area lights up: 1 for the body part it matches, or a point and a radius on both sides. */
const WIDE_ = { head: 1, face: 1, abdomen: 1, pelvis: 1, back: 1, ribs: [0.075, 1.2, 0.1, 0.15], collarbones: [0.08, 1.35, 0.07, 0.085], shoulders: [0.19, 1.34, 0.02, 0.1], neck: [0, 1.4, 0.06, 0.04], cspine: [0.05, 1.42, 0, 0.05] };
function spotUnderDot(ms) {
  if (hover?.type !== 'region' || !(player.kneel || (UP.includes(S.pose) && reachable(regionPos(hover.region)))) || S.task) return (seen = null);
  if (!seen || ms - seenAt > 90) { seenAt = ms; seen = locate(hover.region, hover.point); }
  const quick = S.touch === 'quick', area = areaOf(seen), part = partOfHead(seen.id), keys = part ? partKeys(part) : SPOTS[seen.id].pair ? [seen.id + 'L', seen.id + 'R'] : [spotKey(seen.id, seen.side)];
  const done = quick ? S.events.some((e) => e.id === 'feel' && areaIn(e) === area) : keys.every((k) => S.events.some((e) => e.id === 'feel' && !e.area && e.spots?.includes(k))); // only what you've done yourself, so you don't lose your place
  hover.name = (quick ? areaName(area) : clickName(seen.id, seen.side)) + (done ? ' ✓' : ''); return seen;
}
const regionRadius = (r) => r ? patient.regionRadius(r) : null;
/** Temperature under your fingers: a soft warm or cool wash, on bare skin only. */
function warmth(on, dt) {
  const show = on && bare(on.region) && !P.dressings[on.region]?.wrap;
  if (show) { wash.position.copy(on.p); wash.position.y += 0.02; { const q = signs(P); wash.material.color.set(q.hot ? '#ff4a1f' : q.cool ? '#4f9dff' : '#ff9a45'); } }
  wash.material.opacity += ((show ? 0.42 : 0) - wash.material.opacity) * Math.min(1, dt * 5);
}
/* ---------- lung sounds (an extra for responders, switched on in Settings) ---------- */
const lungsOn = () => S.set.lungs && S.level === 'mfr';
let listenAt = 0;
/** Hold the click to listen there. Let go to lift it off. */
function listenTo(r, p) {
  const here = ++listenAt, q = patient.locate(camera.position, p, r); if (!q) return; audio.loadLungs(CLIPS);
  near(r, () => { if (here !== listenAt || !mouseHeld) return; const cloth = !bare(r); if (cloth) sfx.cloth(); else sfx.click();
    startHold({ id: 'listen', hands: 1, slim: true, held: true, short: 'listening', label: 'Stethoscope', region: r, q, cloth, keys: [], place: () => [{ p }], end() { audio.lungOff(); if (this.breaths) log('listen', `Listened to the ${r}, ${q[0] >= 0 ? 'their left' : 'their right'} side`, { side: q[0] >= 0 ? 'L' : 'R', cloth }); } }); }, p);
}
const liftOff = () => { listenAt++; const h = getHold('listen'); if (h?.held) endHold(h); };
/** One breath heard through the stethoscope. extra: air squeezed in with the bag. */
function breathUnder(period, extra) {
  const h = getHold('listen'); if (!h) return; if (!h.q) return sfx.breathe((extra ?? P.depth) * 7); h.breaths = (h.breaths ?? 0) + 1;
  const { kind: k, air } = heardAt(P.lungs ?? lungsFor(null), h.q, { eased: P.eased, fluid: P.fluid, depth: extra ?? P.depth, blocked: 1 - Math.min(1, airflow(P)) }), n = CLIPS[k];
  h.turn = ((h.turn ?? Math.floor(Math.random() * n)) + 1) % n; audio.lung(k + (h.turn + 1), LOUD[k] * air, period, h.cloth);
}
const LOUD = { normal: 0.8, wheeze: 0.7, crackles: 1.7, rhonchi: 0.8, stridor: 0.6 };
/** What a breath sounds like from where you are. You have to be close. */
function overheard() {
  if (!S.running || S.fast) return; const near_ = (p, reach) => Math.max(0, 1 - camera.position.distanceTo(p) / reach), open = !!(getHold('airway') || keeps(partner, 'tilt') || keeps(partner, 'jaw') || getHold('mask') || S.opa || S.npa || patient.over.head?.[0] < -0.2);
  const kind_ = breathNoise({ noise: (P.eased ?? 0) < 0.6 ? P.seen?.noise : null, loc: P.loc, rr: P.rr, fluid: P.fluid, open, side: /recovery|side|curled|prone/.test(S.pose) }), v = near_(patient.mark('mouth'), 1.7); if (kind_ && v > 0) sfx[kind_](Math.min(1, v * 1.8));
  const hole = P.seen?.suck && P.seen.marks.find((m) => m.kind === 'hole'), w = hole ? near_(patient.chartWorld(hole.at), 1.25) : 0; if (w > 0 && !P.dressings.chest?.pad) sfx.suckwound(Math.min(1, w * 1.8));
}
let bPhase = 0, lastSound = 0, envCpr = 0;
function simulate(gdt, dt) {
  const pr = getHold('pressure'), helper = helperHas('press'), cpr = getHold('cpr');
  const on = (r) => ((pr && pr.region === r) || helper?.job.region === r ? (P.dressings[r]?.pad ? 0.95 : 0.8) : 0);
  const env = { at: Object.fromEntries((P.cuts ?? []).map((w) => [w.region, on(w.region)])), pressure: P.wound && ((pr && pr.region === P.wound.region) || helper?.job.region === P.wound.region) ? (P.dressings[P.wound.region]?.pad ? 0.95 : 0.8) : 0, cpr: Math.max(cpr ? cpr.q : 0, partner?.at && partner.job?.task === 'cpr' && !apart(partner.job) ? partner.job.q ?? 0 : 0), breaths: S.breaths ?? 0, drain: /recovery|side/.test(S.pose) }; S.breaths = 0; gear.tick(gdt, dt);
  if (P.wound?.object && env.pressure) env.pressure = 0.4; if (P.wound?.at === 'nose') env.pressure = getHold('nose') ? 0.97 : env.pressure * 0.25; if (getHold('nose') && P.wound?.at === 'nose') P.wound.rate = Math.max(0, P.wound.rate - gdt * 0.035);
  if (!S.sit || S.walked) for (let left = gdt; left > 0; left -= 1) { const d = Math.min(1, left); step(P, d, env); env.breaths = 0; if (S.sit && !S.ended) for (const e of advance(P, d, lying())) happened(e); }
  if (S.sit && S.walked && gdt) { noises(gdt); birthing(gdt); }
  const s = signs(P); patient.setSigns({ pale: s.pale, cyan: s.cyan, wet: s.wet, flush: s.flush });
  if (P.wound) {
    const w = P.wound, d = P.dressings[w.region]; patient.woundR = (0.018 + 0.036 * w.spread) * (w.at ? 0.5 : 1); if (d?.pad) patient.soak = Math.min(0.075, (patient.soak || 0.004) + (w.flow * gdt || 0) / 400000);
    w.pooled += Math.max(0, w.flow * gdt || 0) / 60;
  }
  (P.cuts ?? []).slice(0, 2).forEach((w, i) => { w.pooled += Math.max(0, w.flow * gdt || 0) / 60; moreBlood[i] ??= Object.assign(createBlood(scene, renderer, { id: i + 1, of: (p) => p.cuts?.[i] }), { quality: blood.quality, level: blood.level }); }); for (const b of moreBlood) b.update(P, patient, world, { gdt, dt });
  blood.update(P, patient, world, { gdt, dt }); // it follows the flow, so pressure, dressings and tourniquets show at once
  if (P.rr > 0) { const b = bPhase; bPhase += (P.rr / 60) * breathOf(Math.floor(b), P.seed).pace * gdt; if (Math.floor(b) !== Math.floor(bPhase)) { overheard(); if (getHold('watch')) sfx.breathe(P.depth); breathUnder(60 / P.rr); } }
  const cyc = bPhase % 1, wave = P.rr > 0 ? Math.pow(Math.sin(Math.PI * Math.min(1, cyc < 0.42 ? cyc / 0.84 : 0.5 + (cyc - 0.42) / 0.7)), 1.3) : 0; breathV = Math.max(0, breathV - dt * 1.1);
  patient.breath = wave * P.depth * breathOf(Math.floor(bPhase), P.seed).depth * 1.05 + Math.sin(Math.min(1, breathV) * Math.PI) * 1.5;
  patient.lidTarget = (patient.lidHold ?? 0) > S.t ? 0 : P.loc === 'A' ? 0 : P.loc === 'V' ? 0.8 : 1;
  patient.pupil = s.pupils; for (const e of ['L', 'R']) if (P.seen?.eyes?.[e]) patient['pupil' + e] = P.arrest ? 0.9 : P.seen.eyes[e]; // a blown pupil doesn't answer to light
  patient.vein = veins(P.seen?.jvd, { flat: flat(), volume: P.volume }); patient.mouthOpen = S.t < (S.mouthUntil ?? 0) ? 1 : S.opa ? 0.4 : 0; patient.fits = P.fit > 0; patient.inMouth(P.block?.loose ? 'food' : null);
  jolt = Math.max(0, jolt - dt * 4); patient.pos.y = jolt * 0.03 + evac.height(dt); const slide = Math.min(1, dt * 2.6); patient.pos.x -= patient.pos.x * slide; patient.pos.z -= patient.pos.z * slide; evac.follow();
}
/** How they hold themselves when they're awake: who they look at, how much it hurts, and a hand on the sore place until you reach for it. Only ever what is already true of them. */
const TENTH = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
function bearing() {
  if (!S.sit || P.loc !== 'A' || P.arrest || P.fit > 0 || S.ended || mci.on() || S.birth || S.sit.solid || S.lash) return (patient.mind = null);
  const m = (patient.mind ??= { look: new V3() }), said = `${S.sit.facts?.score ?? ''}`.toLowerCase(), pain = Math.max(0, TENTH.findIndex((w) => new RegExp(`\\b${w}\\b`).test(said))) / 10, hurt = P.injury ?? null, regions = [P.injury?.region, P.wound?.region, ...(P.cuts ?? []).map((w) => w.region), ...Object.keys(S.splints ?? {})].filter(Boolean);
  const close = S.holds.length > 0 || !!S.task || !!contact(), stiff = regions.some((r) => /head|neck|back|spine|pelvis/.test(r)) || S.events.some((e) => e.id === 'dontmove'), held = !!getHold('head') || !!helperHas('head') || S.events.some((e) => e.id === 'collar') || evac.fixed() || inCar(); if (close) m.touched = S.t;
  m.look.copy(camera.position); Object.assign(m, { awake: Math.hypot(player.x, player.z) < 7 ? 1 : 0.3, pain, still: held || close || closer > 1.2, restless: stiff || close || held ? 0 : pain * 0.6, examined: busyHolds().length > 0 || !!S.task || undefined });
  const legs = ['L', 'R'].filter((s) => regions.some((r) => /thigh|knee|shin|foot|hip/.test(r) && r.endsWith(s)) || (P.seen?.limbs?.['foot' + s]?.weak ?? 0) > 0.2); m.keep = legs.map((s) => 'leg' + s);
  const arm = ['L', 'R'].filter((s) => !/arm|hand|shoulder|elbow|wrist/i.test(regions.filter((r) => r.endsWith(s)).join()) && !((P.seen?.limbs?.['hand' + s]?.weak ?? 0) > 0.2)), side = hurt?.region?.endsWith('L') !== /thigh/.test(hurt?.region ?? '') ? 'R' : 'L'; // the near hand for a thigh, the other one for an arm
  const free = hurt?.pt && !P.wound && pain >= 0.3 && !S.covered && !held && S.sel !== hurt.region && S.t - (m.touched ?? -99) > 3 && /supine|sit$|floorSit|semi|on their back|half sitting/.test(S.pose) && /chest|ribs|abdomen|pelvis|thigh|arm|elbow|wrist|shoulder/i.test(hurt.region) && !regions.some((r) => r !== hurt.region) && !S.oxi; // both hands free, and the place within reach
  m.sore = free ? hurt.pt.rest : null; m.hand = free ? arm.find((s) => s === side) ?? arm[0] ?? null : null;
}
/** The opening film (src/opening-start.js). It covers the page while the game gets ready, and ends on the menu's own view. */
let film = null, readied; const openedFor = new Promise((ok, no) => (readied = { ok, no })); openedFor.catch(() => {});
const opening = () => { if (film?.active || S.running) return; audio.pause(true); film = createStart({ view, home: { scene, camera, menu: $('start'), world: () => world, tick: (d) => tick(d, clock.now()) }, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, volume: () => S.set.vol, done: () => { film = null; audio.pause(false); view.settle(); } }); film.begin(openedFor); };
let last = 0, sec = 0;
function frame(ms) {
  requestAnimationFrame(frame); if (manual) return; if (film?.frame(clock.now())) { last = ms; return; } if (reading()) { freeze(); last = ms; return; } if (freeze()) { adapt((ms - last) / 1000); last = ms; return view.draw(scene, camera, world); }
  let left = Math.min(0.6, (ms - last) / 1000 || 0.016); adapt((ms - last) / 1000); last = ms; // small steps, so the clock stays real-time on a slow laptop
  for (; left > 0.001; left -= 0.05) tick(Math.min(0.05, left), clock.now()); view.draw(scene, camera, world);
}
/** A lesson covers the whole screen, so nothing behind it is drawn. */
const reading = () => [$('sheet'), $('pop')].some((e) => !e.hidden && e.classList.contains('lessons'));
let manual = false;
/** The menu stops everything: nobody moves, nothing finishes, and the clock waits. */
function freeze() { const on = S.running && paused(); if (on !== clock.held()) { clock.hold(on); audio.pause(on); } return on; }
/** Draw less if the computer can't keep up, on the menu too, so it's sorted out before a call starts. */
function adapt(d) { if (!ready_) return; const q = view.pace(d); if (q) { blood.quality = q === 'low' ? 'low' : 'high'; tell(`Graphics are on ${PRESETS[q].name} now, to keep things smooth.`); } }
function tick(dt, ms) {
  let rate = 1; const T = S.task;
  if (T) { rate = T.game / T.play; T.f = Math.min(1, T.f + dt / T.play); T.on?.(T.f); ui.task(T); if (T.f >= 1) { S.task = null; ui.task(null); T.done(); drawHolds(); } } else if (S.fast) rate = 20;
  $('fast').hidden = !(S.fast && !T); const gdt = S.running && !paused() && !S.over && !S.handing ? dt * rate : 0; S.t += gdt;
  if (S.running && S.over) { player.eye += (0.4 - player.eye) * Math.min(1, dt * 5); camera.position.y = player.y + player.eye; } else if (S.running) { movePlayer(dt); if (!T) for (const h of [...S.holds]) { h.t += gdt; h.update?.(h.id === 'cpr' || h.id === 'tie' || h.id === 'cap' ? dt : gdt); } } else { const a = 0.72 + 0.3 * Math.sin(ms / 24000), c = Math.cos(a), s = Math.sin(a); camera.position.set(c * 5.2, 1.45, s * 5.2); camera.lookAt(-s * 3.7, 0.9, c * 3.7); } // behind the menu: a slow drift, with everyone to the right of the words
  if (redrape > 0 && (redrape -= dt) <= 0) drape();
  if (alone) { const was = alone.over; if (S.panel !== 'ALONE') alone = null; else tickAlone(alone, dt); $('faint').hidden = !alone; if (alone) { $('faint').style.setProperty('--f', fading(alone).toFixed(3)); if (alone.over !== was) drawAlone(); } }
  simulate(gdt, dt); mci.tick(S.running && S.walked ? gdt : 0, dt); bearing(); patient.update(dt); patient.group.updateMatrixWorld(true);
  npcs.forEach((n) => { n.going = null; tickNPC(n, S.fast ? Math.min(0.3, dt * 6) : T ? Math.min(0.3, dt * Math.min(6, rate)) : dt); setAct(n, n.going); n.h.update(dt); }); tickMedics(dt);
  if (S.running && S.sit) { tickTrouble(gdt); skills.tick(gdt); tickCrowd(); } world.held = !!helperHas('traffic') || evac.shut; const live = S.running && !S.ended && !S.over && gdt > 0; world.tick(ms / 1000, live || !S.running ? dt : 0, live ? player : null, camera.position); if (live && world.lanes.length) audio.passing(world.loudest); audio.listening(!S.running || paused() ? 0.35 : duck({ steth: getHold('listen'), senses: S.holds.some((h) => /^(pulse|watch|cuff)$/.test(h.id)), speaking: mic.on || mic.busy || audio.speaking() })); flashT = Math.max(0, flashT - dt); tickFeel(dt); drawClose(dt); if (S.running) placeHands(dt);
  const lid = bagProp.group.userData.lid; lid.rotation.x += ((S.panel === 'B' ? -1.9 : 0) - lid.rotation.x) * Math.min(1, dt * 7);
  if (S.running) {
    hover = T ? null : tap.on ? pinned() : drag?.moved ? null : pick(); if (tap.on) settle(dt); const by = getHold('hands'); const busy_ = by || (zoom && S.t < zoom.until) || S.feel, sp = spotUnderDot(ms), lit = sp && !busy_ && !SPOTS[sp.id].limb; const wide = lit && (S.touch === 'quick' ? WIDE_[areaOf(sp)] : HEAD_PARTS[partOfHead(sp.id)]?.glow); if (wide) patient.setSpotGlow(wide === 1 ? null : wide, wide[3] ?? 0, 0); else patient.setSpotGlow(lit ? SPOTS[sp.id].at ?? sp.rest : null, /head|face|neck/.test(sp?.region) ? 0.032 : 0.055, lit && (!SPOTS[sp.id].pair && !SPOTS[sp.id].at || free() < 2) ? (sp.side === 'L' ? 1 : -1) : 0); patient.setRegionGlow(busy_ || (lit && wide !== 1) ? null : hover?.region, !busy_ && S.sel && (T || S.panel === 'PICK') ? S.sel : null); canvas.classList.toggle('hot', !!hover && !by); canvas.classList.toggle('touch', !!by?.touch);
    const lk = looking(), over = lk || tap.on || ((S.set.look !== 'free' || refused > 1) && ($('opts').matches(':hover') || document.elementFromPoint?.(mouse.x, mouse.y) === canvas)); // with the cursor out, a click anywhere goes back to looking around, so no list may sit in its way
    $('dot').hidden = !lk || !!by?.touch || !!T || !!ui.active; $('dot').classList.toggle('on', !!hover); $('free').hidden = lk || !mouseLook() || refused > 1 || !!ui.active; tickOptions(over ? hover : null, dt);
    guide.tick(dt); findThem(); ui.watch(S.t); if (player.kneel !== drawKit.kneel || haulNow() !== drawKit.haul || (tap.on && !!aedHere() !== !!drawKit.aed)) drawKit(); if (S.call?.live && Math.floor(S.t) !== drawCall.s) { drawCall.s = Math.floor(S.t); drawCall(); } if (S.t - sec > 0.5) { sec = S.t; tickAED(); tickEMS(); monitor(); if (S.sit) { const q = snapshot(P), x = turning(S.was, q); S.was = q; if (x) S.turns.push({ t: S.t, text: x, s: q }); giveWay(); } if (S.panel === 'K' && !S.fast && !pressing) openPractice(); }
  }
}
function resize() { const was = tap.on; fit(S.set.input); if (was !== tap.on && S.running) suit(); view.resize(); camera.clearViewOffset(); shift.x = shift.y = 0; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize);

/* ================= by touch ================= */
/** The same game without a mouse or keys: what you tapped stays chosen, buttons walk you around, and the picture moves out from behind them. */
function suit() { fit(S.set.input); pin = null; closer = 1; turning_ = 0; const o = $('opts'); o.dataset.k = ''; o.hidden = true; o.style.left = o.style.top = ''; opt = null; if (tap.on) { soft(false); if (locked()) { releasing = true; document.exitPointerLock(); } S.lent = false; } if (S.running) { drawHolds(); if (!tap.on) lookFreely(); } }
/** Away from the patient, on your feet. */
function aside() { return !!S.sit && !S.walked || (!player.kneel && !UP.includes(S.pose) && !inCar() && Math.hypot(player.x, player.z) > 1.7); }
function tapped() {
  if (S.task) return; if (S.intro) { S.intro = 0; drawHolds(); } hover = inRing() ?? pick() ?? propNear(); const h = hover, m = getHold('hands');
  if (h?.type === 'region' && (player.kneel || UP.includes(S.pose) || busyHolds().length) && Math.hypot(h.point.x - player.x, h.point.z - player.z) < 2.6) {
    const same = pin && !m && placeOf(h) === placeOf(pinned()); choose_(h); if (m) m.update(0); if (same || m) interact(m ? h : pinned()); return;
  }
  if (h?.type === 'region' && !S.holds.length && !S.item) { pin = null; return near(h.region, () => choose_(h), h.point.clone()); } // too far to touch: go there, and then choose what to do
  if (h) { pin = null; return interact(h); } if (pin) return void (pin = null); if (!player.kneel) interact(null);
}
/** The part that a second tap would feel again. */
const placeOf = (h) => { const s = h && locate(h.region, h.point); return s && (S.touch === 'quick' ? areaOf(s) : partOfHead(s.id) ?? s.id + (SPOTS[s.id].limb ? s.side : '')); };
function choose_(h) {
  const q = h.point.rest ?? patient.locate(camera.position, h.point, h.region), off = q && h.point.clone().sub(patient.chartWorld(q)); pin = { region: h.region, q, off, name: h.name, p: h.point.clone(), rest: h.point.rest }; sfx.click();
  if (!busyHolds().some((x) => /^(light|suction)$/.test(x.id))) focus = () => pinPoint() ?? regionPos(h.region); drawHolds();
}
const pinPoint = () => { if (!pin) return pin; const p = pin.q ? patient.chartWorld(pin.q).clone().add(pin.off) : pin.p.clone(); p.rest = pin.rest; return p; };
function pinned() { if (pin && (aside() || ui.active?.el === $('sheet'))) pin = null; return pin ? { type: 'region', region: pin.region, point: pinPoint(), name: REGION_NAME[pin.region] } : null; }
/** In the tutorial, a tap inside the ring means what the ring is on. */
function inRing() {
  const t = tap.on && guide.target(); if (!t) return null; const v = t.p.clone().project(camera); if (v.z > 1 || Math.hypot(((v.x + 1) / 2) * innerWidth - mouse.x, ((1 - v.y) / 2) * innerHeight - mouse.y) > Math.max(34, t.r)) return null;
  const closest = (l, at) => l.reduce((a, b) => (!a || at(b).distanceTo(t.p) < at(a).distanceTo(t.p) ? b : a), null);
  if (t.prop) { const w = new Map(props.filter((p) => p.group.visible).map((p) => [p, p.group.getWorldPosition(new V3())])), p = closest([...w.keys()], (x) => w.get(x)); return p && w.get(p).distanceTo(t.p) < 0.3 ? { type: 'prop', prop: p, name: p.name } : null; }
  if (t.npc) { const n = closest(npcs, (x) => x.h.pos.clone().setY(x.h.pos.y + 1.5)); return n && { type: 'npc', npc: n, name: nName(n) }; }
  let region = t.region; if (!region) { ray.setFromCamera(new THREE.Vector2(v.x, v.y), camera); region = closest(ray.intersectObjects(touchable(), false), (x) => x.point)?.object.userData.region; } if (!region) return null;
  const point = t.p.clone(); point.rest = t.rest; return { type: 'region', region, point, name: REGION_NAME[region] };
}
/** A small thing beside where you tapped: fingers aren't as exact as a mouse. */
function propNear() {
  let best = null, d = 46; const v = new V3(); for (const p of props) { if (!p.group.visible) continue; p.group.getWorldPosition(v); if (v.distanceTo(camera.position) > 14) continue; v.project(camera); if (v.z > 1) continue; const l = Math.hypot(((v.x + 1) / 2) * innerWidth - mouse.x, ((1 - v.y) / 2) * innerHeight - mouse.y); if (l < d) { d = l; best = p; } }
  return best && { type: 'prop', prop: best, name: best.name };
}
/** Whether the patient's own body is between you and this place on them. */
function covered(p) {
  if (!player.kneel && !UP.includes(S.pose) && !SEATED.includes(S.pose)) return false; const d = p.clone().sub(camera.position), l = d.length(); if (l > 2.2) return false;
  ray.set(camera.position, d.normalize()); const h = ray.intersectObjects(patient.proxies, false)[0]; return !!h && h.distance < l - 0.17;
}
/** Round to their other side, or a few steps back. */
function around(k) {
  if (S.task || busyHolds().length) return claim(2); const free = (x, z) => world.free(x, z, 0.27), away = S.angry && !S.angry.over ? S.angry.n.h.pos : null; pin = null; closer = 1; turning_ = 0; S.holds.filter((h) => LIGHT.includes(h.id)).forEach(endHold); if (S.sel) closeMenu();
  if (k === 'Side') S.rounds = (S.rounds ?? 0) + 1;
  const chest = () => regionPos('chest'), down = player.kneel && !UP.includes(S.pose);
  if (k === 'Back') { const to = standBack(player, { free, risky: (x, z) => world.risky(x, z), from: away, hidden: (x, z) => npcs.some((n) => { const p = n.h.pos, l = Math.hypot(x, z), k = (p.x * x + p.z * z) / (l * l); return k > 0.1 && k < 1.1 && Math.abs(p.x * z - p.z * x) / l < 0.55; }) }); if (!to) return no('There’s no room to step back.'); player.kneel = false; walk = { ...to, then: () => drawHolds() }; focus = chest; return; }
  if (SEATED.includes(S.pose) || UP.includes(S.pose)) { const to = roundThem(player, (x, z) => world.free(x, z, 0.2), true); if (!to) return no('There’s no room to go round them.'); const a = [player.x, player.z], out = [(a[0] + to[0]) * 0.8, (a[1] + to[1]) * 0.8], far = Math.hypot(...out) < 0.5 ? [(Math.sign(a[0]) || 1) * 1.05, 0] : out; focus = chest; walk = { x: far[0], z: far[1], then: () => (walk = { x: to[0], z: to[1], then: () => drawHolds() }) }; return; }
  const way = otherSide(player, free), go = (i) => (walk = { x: way[i][0], z: way[i][1], then: () => (i < way.length - 1 ? go(i + 1) : (down && (player.kneel = true), drawHolds())) }); player.kneel = false; focus = chest; go(0);
}
/** Keep what you're looking at in the middle of the part of the screen that isn't covered. */
const shift = { x: 0, y: 0, tx: 0, ty: 0, wait: 0, away: null };
function settle(dt) {
  if (aside() !== shift.away) { shift.away = aside(); drawHolds(); } if (walk) closer = 1;
  if ((shift.wait -= dt) <= 0 && !ui.active && !giving()) { shift.wait = 0.15; const box = (id) => { const e = $(id); if (e.hidden) return null; const b = e.getBoundingClientRect(); return b.width && b.height ? b : null; }; [shift.tx, shift.ty] = clearOf(innerWidth, innerHeight, { guide: box('guide'), opts: box('opts'), holds: box('holds'), hands: box('hands'), belt: box('belt') }); }
  const k = Math.min(1, dt * 7), x = shift.x + (shift.tx - shift.x) * k, y = shift.y + (shift.ty - shift.y) * k; if (Math.abs(x - shift.x) + Math.abs(y - shift.y) < 0.05) return; shift.x = x; shift.y = y; camera.setViewOffset(innerWidth, innerHeight, -x, -y, innerWidth, innerHeight);
}

function begin() { document.body.classList.add('down'); setTimeout(() => S.over || document.body.classList.remove('down'), 60); S.running = true; S.intro = 1; $('start').hidden = true; $('hud').hidden = false; audio.start(); audio.setVolume(S.set.vol); drawHolds(); canvas.focus(); lookFreely(); }
/** The main menu offers voice as soon as the page is known to have it. */
function offerVoice() { drawKit(); if (atHome()) drawHome(); }
async function allowVoice() {
  vtext = 'Answer the questions your browser asks…'; drawHome();
  try { await V.permit(); vtext = voice.mic ? 'Ready. In the scene, press T and speak.' : 'No microphone here, so you’ll type what you say. Press T in the scene.'; } catch { vtext = 'That didn’t work just now. Try again, or carry on without it.'; }
  if (atHome()) drawHome();
}
V.init(offerVoice);
LINK.init(() => { if (S.running) { if (S.panel === 'Esc') openPause('O'); } else if (atHome()) drawHome(); });
/** Photograph a dozen people for the distant crowds, dressed for the season. Done again only when that changes. */
let dressedFor = '', shooting = Promise.resolve();
const farCrowd = (setting = {}) => (shooting = shooting.then(async () => { const k = setting.cold || setting.weather === 'snow' ? 'winter' : setting.season ?? 'summer'; if (k === dressedFor) return; dressedFor = k; noCrowd(); try { await shootCrowd(renderer, await crowdOf(setting), async () => { while (loading) await new Promise((r) => setTimeout(r, 150)); }); /* a call that's loading goes first */ } catch (e) { dressedFor = ''; console.warn('No crowd', e); } }));
audio.setEars((who) => { // voices come from where people are
  const h = who === 'patient' ? patient : who === 'medic' ? medics[0]?.h : who?.[0] === 'c' ? mci.list[+who.slice(1)]?.h : npcs.find((n) => n.id === who)?.h ?? (who === 'aed' ? props.find((p) => p.id === 'aed') : null); if (!h || !S.running) return null;
  const p = h.pos ?? h.group.position, dx = p.x - camera.position.x, dz = p.z - camera.position.z, d = Math.hypot(dx, dz) || 1, right = (dx * Math.cos(camera.rotation.y) - dz * Math.sin(camera.rotation.y)) / d; return { pan: right * 0.65 * Math.min(1, d / 1.2), near: 1 / (1 + Math.max(0, d - 2.5) * 0.11) };
});
ui.init();
try { const s = JSON.parse(localStorage.getItem('onscene.settings') ?? '{}'); Object.assign(S.set, s, { quality: choiceOf(s), without: (s.without ?? []).filter((x) => x !== 'refuse'), skills: { ...SKILLS.fresh(), ...s.skills } }); S.set.byHand = S.set.quality !== 'auto'; S.recent = JSON.parse(localStorage.getItem('onscene.recent') ?? '[]'); S.past = JSON.parse(localStorage.getItem('onscene.past') ?? '[]'); S.cases = JSON.parse(localStorage.getItem('onscene.cases') ?? 'null') ?? fromPast(S.past); S.learn = { ...LEARN.fresh(), ...JSON.parse(localStorage.getItem('onscene.learn') ?? '{}') }; } catch {}
fit(S.set.input); addEventListener('click', () => tap.on && audio.start(), true); ui.onpress = () => sfx.tap(); addEventListener('pointerdown', () => { if (!S.running) { audio.start(); apply.q && apply(); } }, { once: true }); drawHome('S'); addEventListener('click', (e) => e.target.closest?.('[data-opening]') && opening()); if (S.set.opening && location.hash !== '#test') opening();
setTimeout(async () => {
  try { await load(); } catch (e) { readied.no(e); loadFailed = true; loadText = 'The people or the park didn’t load. Check your connection, then refresh the page.'; drawHome(); return console.error(e); }
  try { build(); apply(); ready_ = true; if (location.hash !== '#test') setTimeout(farCrowd, 1500); setTimeout(wantVoices, 4000); loadText = `${tap.on ? tap.phone ? 'Turn your phone sideways for a wider view. ' : '' : 'Best on a laptop with a mouse or trackpad. '}Nothing here replaces real training.`; drawHome(); $('start').classList.remove('dim'); requestAnimationFrame(frame); readied.ok(); }
  catch (e) { readied.no(e); loadFailed = true; loadText = 'This browser couldn’t start 3D graphics. Try turning on hardware acceleration, or use Chrome or Edge.'; drawHome(); console.error(e); }
}, 60);
if (location.hash === '#test') window.__on = { V, local, markFor, judge: mark, reposition, POSES, build: (sit) => createWorld(scene, renderer, sit, { quality: 'low' }), PLACES, tap, haul, stickPad, liftBlanket, monitor, padRest: (n) => PAD_SPOTS.find((p) => p[0] === n)[3], padRests: () => padPlan(S.sit?.chest, { age: S.sit?.age, child: S.padKind === 'child' }).map((n) => PAD_SPOTS.find((p) => p[0] === n)[3]), suit, lookAt(f) { focus = f; pin = S.feel = null; }, posed(k) { S.pose = k; patient.setPose(poseOf(k)); }, hidePanels, placeOf: () => placeOf(pinned()), get pin() { return pin; }, get closer() { return closer; }, evac, createCar, makePerson, dragThem, technique, interact, unfocus: () => (focus = walk = null), get walking() { return !!walk; }, get walk() { return walk; }, guide, get blood() { return blood; }, renderer, scene, apply, audio, openSettings, openPause, toHome, drawHome, nextCall, camera, listenTo, liftOff, lungsFor, heardAt, sfx, DRILLS, SIGHTS, seenFor, askCSM, pick, loadLook, voice, mic,  S, player, get P() { return P; }, get patient() { return patient; }, get npcs() { return npcs; }, info: () => ({ ...renderer.info.memory, ...renderer.info.render }), act, palpate, locate, spotName, contact, bodyRows, nextOptions, get opt() { return opt; }, ui, near, useItem, command, resetPatient, step: (s) => (S.t += s), set zoom(z) { zoom = z; }, manual(v) { manual = v; }, run(secs) { for (let t = 0; t < secs; t += 0.04) tick(0.04, (last += 40)); }, draw() { view.draw(scene, camera, world); }, view, hold: (id) => getHold(id), get medics() { return medics; }, get world() { return world; }, get props() { return props; }, get partner() { return partner; }, send, order, sendBack, openKit, toggleKit: (k) => haul.pick(k, true), setOff, cuff, gear, orderOxygen, openBag, take, practiceKit, putBagDown, newCall, finish, openAED, pulse, takeOver, escape, openHandover, lastly, afterCall, drawHandover, doneSaying, stage, roll, incident, mci, openTransport, finishMCI, openTags, farCrowd, openMove, hurtBy, lower, give, guard, arrive, spots: () => Object.entries(PLACES).flatMap(([p, P]) => Object.keys(P.spots).map((q) => [p, q, Object.keys(CONDITIONS).filter((c) => homes(c).some((h) => h.place === p && h.spot === q))])) };
