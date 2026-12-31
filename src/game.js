import * as THREE from 'three';
import { Human, POSES, sidePose, handGeometry } from './body.js';
import { loadPeople, nextPerson } from './people.js';
import { loadLook } from './assets.js';
import { loadPark, buildWorld, firstAidBag, aedUnit, jacket, bottle, boards, trolleyBag, std, mesh } from './park.js';
import { createPatient, step, signs, shock, chokeAt, sequence, readyForEMS } from './sim.js';
import { ITEMS, ITEM_NAME, REGION_NAME, TALK } from './data.js';
import { ACTIONS, TECHNIQUES, nearest, whichDigit } from './exam.js';
import { SPOTS, spotAt, spotName, spotKey, spotUnder, feltAt, along } from './regions.js';
import { drawCloseup, SIZE } from './closeup.js';
import { ui } from './ui.js';
import * as audio from './audio.js';
import * as V from './voice.js';
import { scenePrompt, callPrompt, COVERS } from './talk.js';
const { voice } = V;
const { sfx } = audio, $ = ui.$, V3 = THREE.Vector3;

/* ================= scene ================= */
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.04, 260);
camera.rotation.order = 'YXZ'; scene.add(camera);

const START = 14 * 3600 + 12 * 60;
const S = {
  t: START, running: false, events: [], notes: [], bag: Object.fromEntries(ITEMS.map((i) => [i.id, i.qty])), item: null,
  gloves: false, maskOn: false, exposed: {}, splints: {}, slings: {}, pads: [], aed: null, call: null, ems: null, holds: [], chat: [], task: null, fast: false,
  blood: [0, 0], report: null, sel: null, panel: null, talkTo: 'patient', topic: null, headHeld: 0, pose: 'supine', ended: false,
  set: { look: 'free', ems: 'timed', eta: 8, sens: 1, vol: 0.7, talk: 'voice', speakers: true, quality: 'high' }, truth: false,
};
let P = createPatient(), world, patient, npcs = [], medics = [], props = [], bagProp, handMesh = [], blanket = null;

const player = { x: 1.5, z: 3.7, yaw: 0.36, pitch: -0.24, eye: 1.62, kneel: false, vx: 0, vz: 0, bob: 0 };
const keys = new Set(), mouse = { x: innerWidth / 2, y: innerHeight / 2, in: true };
let focus = null, walk = null, hover = null, fov = 62, zoom = null, yawSeen = new Set();

const log = (id, text, extra = {}) => S.events.push({ id, t: S.t, text, ...extra });
const flat = () => S.pose === 'supine' || S.pose === 'on their back';
const alert = () => P.loc === 'A';
const say = (t, who, cls, ms) => { if (who) { S.chat.push([who, t]); if (S.chat.length > 16) S.chat.shift(); } ui.say(t, who, cls, ms); };
const no = (t) => say(t, null, 'no');

async function load() {
  const part = { people: 0, park: 0 }, show = (k) => (v) => { part[k] = v; $('load').textContent = `Setting the scene… ${Math.round((part.people * 0.6 + part.park * 0.4) * 100)}%`; };
  await Promise.all([loadPeople('assets/people/', show('people')), loadPark('assets/park/', renderer, show('park'))]);
}
function build() {
  world = buildWorld(scene, { quality: S.set.quality });
  patient = new Human({ person: nextPerson(), pose: 'supine' });
  scene.add(patient.group);
  const people = [
    { id: 'n1', person: nextPerson('bystander'), at: { pos: [-2.0, 0, 0.9], yaw: 1.9 }, pitch: 1.2 },
    { id: 'n2', person: nextPerson('bystander'), at: { pos: [-1.5, 0, -2.3], yaw: 0.6 }, pitch: 0.8 },
  ];
  npcs = people.map((n) => { const h = new Human({ person: n.person, ...n.at }); scene.add(h.group); return { id: n.id, pitch: n.pitch, short: n.person.short, real: n.person.name.split(' ')[0], h, home: new V3(...n.at.pos), homeYaw: n.at.yaw, job: null, known: false, walkT: 0 }; });
  bagProp = prop('bag', 'First aid bag', firstAidBag(), 1.02, 0.72, 0.4);
  prop('jacket', 'Folded jacket', jacket(), -2.61, -2.80, 0.75, 0.45);
  prop('bottle', 'Water bottle', bottle(), -3.24, -2.31, 0, 0.45);
  prop('boards', 'Two wooden boards', boards(), 2.9, -2.6, 0.5);
  const sleeve = std('#29493e');
  handMesh = [0, 1].map((i) => {
    const g = new THREE.Group(), blood = { value: 0 }, h = mesh(handGeometry(), handMaterial(blood)), a = mesh(new THREE.CylinderGeometry(0.031, 0.047, 1.0, 20).rotateX(Math.PI / 2), sleeve, 0, 0, 0.62);
    h.scale.x = i ? -1 : 1; g.add(h, a); g.userData = { skin: h.material, blood }; g.visible = false; scene.add(g); return g;
  });
  wash = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), transparent: true, opacity: 0, depthTest: false, depthWrite: false })); wash.renderOrder = 5; wash.scale.setScalar(0.24); scene.add(wash);
  pool = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4a0505', roughness: 0.1, transparent: true, alphaMap: poolShape(), alphaTest: 0.06, polygonOffset: true, polygonOffsetFactor: -2 })); pool.position.y = 0.006; pool.receiveShadow = true; pool.visible = false; scene.add(pool);
}
let wash, pool;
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
const LIGHT = ['pulse', 'cap', 'airway', 'mask', 'look', 'watch'];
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
function drawHolds() {
  S.item !== drawHolds.was && ((drawHolds.was = S.item), (S.itemSeq = S.item ? ++seq : 0));
  const it = S.item && !S.holds.some((h) => h.hands > 1) ? { label: `${ITEM_NAME[S.item]} in hand`, cue: ['7', 'Use it where the dot is'], endLabel: 'Put away', seq: S.itemSeq, item: true, fresh: drawHolds.drawn !== S.itemSeq } : null; if (it) drawHolds.drawn = S.itemSeq;
  const list = [...S.holds, ...(it ? [it] : [])].sort((a, b) => a.seq - b.seq);
  if (list.length) S.intro = 0;
  if (S.holds.length) S.holds.at(-1).next = nextOptions();
  ui.holds(list.length ? list : S.intro ? [{ label: '', cue: ['W A S D', 'Walk'], extra: [['Mouse', 'Look around'], ['1–9', 'Do what’s listed beside the dot']], locked: true, fresh: S.intro === 1 }] : []); if (S.intro) S.intro = 2;
  const L = [], Rr = [];
  for (const h of S.holds) for (let i = 0; i < h.hands; i++) (Rr.length === 0 ? Rr : L).push(h.short);
  ui.hands(L[0], Rr[0], S.item && ITEM_NAME[S.item]); dock(S.panel);
}

/** A long job: plays quickly on screen, costs full time on the clock. */
function task(label, play, game, hands, done) {
  if (S.task) return;
  if (!claim(hands)) return;
  if (hands) dropHands();
  closeMenu(); S.task = { label, play, game, hands, done, f: 0 };
}

/* ================= getting to places ================= */
const regionPos = (r) => patient.worldOf(r);
function reachable(p, d = 1.12) { return Math.hypot(p.x - player.x, p.z - player.z) < d; }
function approach(p, then, off = 0.66) {
  const side = Math.sign(player.x - 0) || 1, z = p.z, x = Math.abs(p.x) < 0.7 && Math.abs(p.z) < 1.4 ? side * Math.max(0.62, Math.abs(p.x) * (Math.sign(p.x) === side ? 1 : 0) + off * 0.75) : null;
  if (x !== null) walk = { x, z, then };
  else { const dx = player.x - p.x, dz = player.z - p.z, l = Math.hypot(dx, dz) || 1; walk = { x: p.x + (dx / l) * off, z: p.z + (dz / l) * off, then }; }
  focus = () => p;
}
/** Get within reach of a part, or of one spot on it (p), then do something there. */
function near(region, fn, p) {
  dropHands();
  const at = () => p ?? regionPos(region), go = () => { player.kneel = true; if (!p) focus = at; fn(); };
  if (reachable(at()) && (player.kneel || busyHolds().length)) go(); else if (claim(2)) approach(at(), go);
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
const DO = { look, expose, cut: cutOff, under: (r, p) => S.feel?.kind !== 'under' && (getHold('hands') || claim(1)) && feel('under', r, p), rest: (r, p) => pulse(r, p), press, item: (r) => useItem(S.item, r) };
const bodyRows = () => ACTIONS.map(([id, label]) => [id !== 'item' ? label : S.item ? `Use the ${ITEM_NAME[S.item].toLowerCase()}` : 'Use something from the bag', () => act(id)]);
function act(id) {
  if (id === 'item' && !S.item) return openBag();
  const t = target(); if (!t) return no('Look at the part you mean first.');
  if (id === 'tech') return openTechniques(t.region);
  near(t.region, () => { S.sel = t.region; DO[id](t.region, t.p); }, t.p);
}
const TECH = { hold: ['head', holdHead], tilt: ['face', () => airway('tilt')], jaw: ['face', () => airway('jaw')], tap: ['shoulder', () => stim('tap')], pinch: ['shoulder', () => stim('pinch')], watch: ['chest', watchBreath], cpr: ['chest', compressions] };
function openTechniques(r) {
  S.sel = r; choose('Techniques', TECHNIQUES.map(([id, label]) => [label, () => { const [at, run] = TECH[id]; near(at === 'shoulder' ? sideNear(at) : at, run); }]));
}
/** Which of the palpation regions is at a spot on the skin. */
const locate = (r, p) => { const rest = patient.locate(camera.position, p, r); return { rest, ...spotAt(rest) }; };
/** One deliberate touch of a whole region, or a hand slid beneath one. Paired regions take both hands, unless one is busy. */
function feel(kind_, r, p) {
  const at = locate(r, p), under = kind_ === 'under', id = under ? spotUnder(at) : at.id, spot = id && SPOTS[id], two = free() > 1, f = { kind: kind_, region: at.region, p, t: 0, dur: under ? 1.6 : 1.5, id, side: at.side, rest: at.rest, pts: [] };
  const mirror = (q) => patient.chartWorld([-q[0], q[1], q[2]]);
  if (under) f.pts = [{ p, side: at.side }];
  else if (spot.at) { const q = [spot.at[0] * (at.side === 'L' ? 1 : -1), ...spot.at.slice(1)]; f.pts = [{ p: patient.chartWorld(q), side: at.side }]; if (two) f.pts.push({ p: mirror(q), side: at.side === 'L' ? 'R' : 'L' }); }
  else { f.pts = [{ p, side: at.side }]; if (spot.pair && two) f.pts.push({ p: mirror(at.rest), side: at.side === 'L' ? 'R' : 'L' }); }
  if (spot?.limb && !under && along(id, at.rest) !== null) f.path = patient.topLine(r, (q) => { const x = spotAt(q); return x.id === id && x.side === at.side ? along(id, q) : null; });
  f.keys = !id ? [] : spot.pair ? f.pts.map((x) => spotKey(id, x.side)) : [spotKey(id, at.side)];
  S.feel = f; sfx.cloth(); return f;
}
function palpate(r, p) {
  if (S.feel?.t < 0.45 || S.feel?.kind === 'under' || (!getHold('hands') && !claim(1))) return;
  digit(r, p); const f = feel('press', r, p); felt(f.region, f); S.felt = { region: r, p, t: S.t };
}
/** Where an injury lies within what's being felt: { x: place along the close-up, broken }, or null. */
function hurtIn(f, key) {
  const i = P.injury; if (!i || !feltAt(i.pt.rest).includes(key)) return null;
  const u = along(f.id, i.pt.rest); return { u, broken: i.kind === 'fracture' };
}
function tickFeel(dt) {
  const f = S.feel; if (!f) return; const was = f.t; f.t += dt;
  if (f.path) { const u = Math.min(1, f.t / f.dur) * (f.path.length - 1), k = Math.min(f.path.length - 2, Math.floor(u)); if (f.path.length > 1) f.pts[0].p = f.path[k].clone().lerp(f.path[k + 1], u - k); }
  if (was < 0.4 && f.t >= 0.4) { // the moment the hands press down
    const on = (x) => x && feltAt(x.pt.rest).some((k) => f.keys.includes(k)), sore = P.injury ?? P.wound;
    if (P.wound?.spread > 0 && on(P.wound)) bloody();
    if (f.kind === 'press' && on(sore)) { if (sore.kind === 'fracture') sfx.grind(); ouch(sore.region, true); }
    if (f.kind === 'under') slideUnder(f);
  }
  if (f.t >= f.dur) S.feel = null;
}
/* The close-up of what your fingers are on. Paired regions show one slice for each hand, in the order your hands are. */
const [CW, CH_] = SIZE; let closeFade = 0;
function drawClose(dt) {
  const f = S.feel, box = $('close'), show = f?.id && f.t < f.dur;
  closeFade = Math.max(0, Math.min(1, closeFade + (show ? dt * 9 : -dt * 5))); box.hidden = closeFade <= 0; box.style.opacity = closeFade; if (!show) return;
  const right = new V3(Math.cos(player.yaw), 0, -Math.sin(player.yaw)), pts = SPOTS[f.id].pair ? [...f.pts].sort((a, b) => a.p.dot(right) - b.p.dot(right)) : f.pts.slice(0, 1);
  const cv = $('closeup'), dpr = 2, w = CW * pts.length + 6 * (pts.length - 1); if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = CH_ * dpr; cv.style.width = w + 'px'; }
  const g = cv.getContext('2d'), k = f.t / f.dur, s = signs(P), hex = (c) => '#' + c.getHexString(), cloth = f.cloth === undefined ? (f.cloth = bare(f.region) ? null : (patient.clothColor(f.rest) && hex(patient.clothColor(f.rest)))) : f.cloth;
  const skin = hex(patient.skinColor.clone().lerp(new THREE.Color('#cfc4b8'), s.pale * 0.45)), glove = hex(handMesh[0].userData.skin.color);
  pts.forEach((x, i) => { g.setTransform(dpr, 0, 0, dpr, (CW + 6) * i * dpr, 0); const h = hurtIn(f, f.keys[f.pts.indexOf(x)] ?? f.keys[0]), slide = f.path ? k * 300 : 0;
    g.save(); g.beginPath(); g.rect(0, 0, CW, CH_); g.clip(); drawCloseup(g, { tissue: SPOTS[f.id].tissue, press: Math.sin(Math.PI * 2 * k) ** 2, breath: patient.breath, skin, glove, cloth, slide, hurt: h && { broken: h.broken, x: CW / 2 + (h.u == null || !f.path ? 0 : (h.u - k) * 300) } }); g.restore(); });
}
/** G: lift your hands and look at the palms. */
function palms() {
  if (getHold('palms')) return endHold(getHold('palms')); if (S.task) return;
  if (ui.active) hidePanels(); dropHands(); if (!claim(1)) return;
  startHold({ id: 'palms', hands: 0, short: '', label: 'Looking at your hands', endLabel: 'Lower them' }); log('palms', `Checked your ${S.gloves ? 'gloves' : 'hands'} for blood`);
}
function cutOff(r) {
  if (S.exposed[r] === 'cut' || (bare(r) && !S.exposed[r])) return no('There’s no clothing to cut here.');
  const { what } = patient.garment(r), fetch = S.item === 'shears' ? 0 : 6;
  task(`Cutting the ${what} off`, 2.4, (/leg|shoe/.test(what) ? 12 : 20) + fetch, 2, () => { const c = patient.cut(r); c.regions.forEach((x) => (S.exposed[x] = 'cut')); sfx.snip(); sfx.cloth(); log('expose', `Cut off the ${c.what}`, { region: r, regions: c.regions }); });
}

/* ================= options on screen ================= */
/** Someone free to take over what your hands are doing. */
function takeOver(type) {
  const n = npcs.find((x) => !x.job); if (!n) return no('Nobody is free to help.');
  const t = type === 'head' ? 'Come and hold the head for me. Watch my hands.' : 'Come and press here for me, firmly. Don’t let go.'; say(t, 'You');
  const at = getHold('pressure')?.region; setTimeout(() => (type === 'head' ? headJob(n, true) : (npcSay(n, 'Okay, I’ve got it.'), give(n, { type: 'press', region: at, take: 'pressure' }))), 1500);
}
/** What you can do from what you're already doing. Everything possible is listed; nothing says what's right. */
function nextOptions() {
  const h = S.holds.at(-1), has = getHold, look_ = has('look')?.what, jaw = has('airway');
  if (!h || h.id === 'tie') return [];
  if (h.id === 'cpr') return S.aed ? [['Open the AED', openAED]] : [];
  const top = has('head') || jaw || has('mask');
  const flip = (id, on, run) => [run, on ? () => endHold(has(id)) : run][+!!on];
  if (top) {
    const a = [], neck = !!has('pulse')?.neck;
    if (!has('head')) a.push(['Tilt the head, lift the chin', flip('airway', jaw?.how === 'tilt', () => airway('tilt')), jaw?.how === 'tilt']);
    a.push(['Jaw thrust', flip('airway', jaw?.how === 'jaw', () => airway('jaw')), jaw?.how === 'jaw'], ['Look in the mouth', flip('look', look_ === 'mouth', mouth), look_ === 'mouth'],
      ['Watch the chest', flip('watch', has('watch'), watchBreath), has('watch')], ['Feel the neck pulse', flip('pulse', neck, () => pulse('neck')), neck], ['Check the pupils', flip('look', look_ === 'pupils', pupils), look_ === 'pupils']);
    a.push(has('head') ? ['Ask someone to take over', () => takeOver('head')] : ['Start compressions', compressions]); return a;
  }
  if (h.id === 'pressure') return [['Get something from the bag', openBag], ['Look closely', () => look(h.region, h.p)], ['Ask someone to take over', () => takeOver('press')]];
  return /^(hands|look|watch)$/.test(h.id) ? bodyRows() : [];
}
/** Is this part covered by what your hands are doing already? Then its own prompt has the options. */
function mine(r) {
  const h = S.holds.at(-1); if (!h) return false;
  if (S.holds.some((x) => /head|cpr|tie/.test(x.id))) return true;
  return (h.id === 'pressure' && h.region === r) || (/airway|mask/.test(h.id) && /head|face|neck|chest/.test(r));
}
/** What's offered for the thing under the dot. */
function optionsAt(t) {
  const aloud = talkMode() !== 'list' && [['T', 'Talk to them']];
  if (t.type === 'npc') { if (aloud) return { title: t.name, rows: [], extra: aloud }; const pick = ['Call 911', 'Find an AED', 'Did you see', 'What’s your name'], all = npcRows(t.npc); return { title: t.name, rows: pick.map((p) => all.find((x) => x.label.startsWith(p))).map((x) => [x.label, x.run]), click: 'More to say' }; }
  if (t.type === 'prop') return { title: t.name, rows: [], click: /bag|aed/.test(t.prop.id) ? 'Open it' : 'Pick it up' };
  if (!player.kneel) { const say_ = (id) => { const l = TALK[0].lines.find((x) => x.id === id); return [`“${l.t}”`, () => speakLine(l)]; }; if (aloud) return { title: 'Patient', rows: [], extra: aloud, click: 'Kneel beside them' }; return { title: 'Patient', rows: ['dontmove', 'identify', 'voice'].map(say_), click: 'Kneel beside them' }; }
  return { title: t.name, rows: mine(t.region) ? [] : bodyRows(), lead: 'Palpate' };
}
let opt = null, optWait = 0;
function tickOptions(t, dt) {
  if (S.task || ui.active || walk || drag?.moved || getHold('hands') || getHold('palms') || (S.holds.some((h) => h.keys?.[0][0] === 'Space' || h.id === 'look' || h.id === 'watch') && t?.type !== 'npc') || (t?.type === 'region' && player.kneel && !free() && mine(t.region))) t = null;
  const id = t && (t.npc?.id ?? t.prop?.id ?? t.region), key = t && [id, t.name, S.item, player.kneel, S.exposed[t.region], S.holds.map((h) => h.id), t.npc?.job?.type, t.npc?.known].join();
  if (key !== (opt?.key ?? null)) { optWait += dt; if (optWait > (t ? (opt?.id === id ? 0 : 0.09) : ui.active || S.task ? 0 : 0.3)) { opt = t ? { ...optionsAt(t), key, id, npc: t.type === 'npc' && talkMode() === 'list' } : null; optWait = 0; } } else optWait = 0;
  ui.options(mouse.x, mouse.y, opt); $('tip').classList.toggle('faint', !!S.feel && !getHold('hands')); // your hands come first $('holds').classList.toggle('dim', !!opt?.rows.length && S.holds.length > 0);
}
function pickOption(i) {
  if (S.task) return; const o = opt?.rows.length ? opt.rows[i] : nextOptions()[i]; if (!o) return;
  if (S.intro) { S.intro = 0; drawHolds(); } if (opt?.npc) S.talkTo = opt.id; opt = null; o[1]();
}
function placeMenu() {
  if ($('menu').hidden || !S.sel) return;
  const v = regionPos(S.sel).project(camera), w = 284, h = $('menu').offsetHeight;
  const x = (v.x * 0.5 + 0.5) * innerWidth + 110, y = (-v.y * 0.5 + 0.5) * innerHeight - h / 2;
  $('menu').style.left = Math.max(16, Math.min(innerWidth - w - 16, x)) + 'px';
  $('menu').style.top = Math.max(16, Math.min(innerHeight - h - 90, y)) + 'px';
}
function closeMenu(keep) { ui.hide($('menu')); if (!keep) { S.sel = null; } }

/* ---------- examining ---------- */
const wounded = (r) => P.wound?.region === r;
const hurt = (r) => P.injury?.region === r;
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
  S.felt = null; log('feel', `Felt the ${f ? spotName(f.id, f.side).replace(/^[A-Z](?!-)/, (c) => c.toLowerCase()) : REGION_NAME[r].toLowerCase()}`, { region: r, spots: f?.keys }); if (bare(r)) log('skin', 'Felt the skin');
}
/** Your hands met the body at p: leave blood on them, and hurt the patient, if there's a reason to. */
function meet(p, region, d, firm) {
  if (P.wound && patient.surfaceWorld(P.wound.pt).distanceTo(p) < d && P.wound.spread > 0) bloody();
  const sore = P.injury ?? P.wound, h = getHold('hands');
  if (sore && patient.surfaceWorld(sore.pt).distanceTo(p) < d && !(h?.sore > 0)) { if (h) h.sore = 3; if (sore.kind === 'fracture') sfx.grind(); ouch(region, firm); }
}
const bloody = () => { S.blood = S.blood.map((b, i) => Math.min(0.78, Math.max(b + 0.004, 0.5 + 0.1 * i))); };
function slideUnder(f) {
  const trunk = !f.id, on = (x) => x && (trunk ? x.region === 'back' : feltAt(x.pt.rest).some((k) => f.keys.includes(k))); // the weight on a back keeps you from feeling along it, so that takes a log roll
  if (trunk) log('under', `Slid a hand under the ${REGION_NAME[f.region].toLowerCase()}`, { region: f.region }); else felt(f.region, f);
  if (on(P.wound)) bloody(); if (on(P.injury ?? P.wound)) { if (P.injury?.kind === 'fracture') sfx.grind(); ouch(trunk ? 'back' : f.region, false); }
}
/** A pain reaction, as far as they're able to give one. */
function ouch(region, firm) {
  if (P.loc === 'U' || P.arrest || (P.loc === 'P' && !firm)) return;
  patient.flinch(region); sfx.gasp();
  if (alert()) patientSays(rand(['Ow!', 'Ah! That hurts.', 'Ow, ow. Careful!'])); else { patient.lidHold = S.t + 1.2; say('Unhh…', 'Patient'); }
}
const EASY = ['abdomen', 'back', 'forearm', 'shin'];
function expose(r) {
  if (bare(r) && !S.exposed[r]) return no('There’s no clothing here.');
  if (S.exposed[r] === 'cut') return no('You’ve cut that. It won’t go back.');
  if (S.exposed[r]) return setExposed(r, false);
  if (kind(r) === 'foot') return task('Taking off the shoe', 2, 8, 2, () => { setExposed(r, 'moved'); log('expose', 'Took off a shoe', { region: r }); });
  if (!EASY.includes(kind(r))) return no('It won’t move far enough. You’d have to cut it.');
  task(torso(r) ? 'Lifting the shirt' : kind(r) === 'shin' ? 'Rolling up the pant leg' : 'Rolling up the sleeve', 1.5, 6, 2, () => { sfx.cloth(); setExposed(r, 'moved'); log('expose', `Moved clothing off the ${REGION_NAME[r].toLowerCase()}`, { region: r }); });
}
function setExposed(r, how) { S.exposed[r] = how; patient.setExposed(r, how); sfx.cloth(); }

const ARTERIES = ['carotidL', 'carotidR', 'radialL', 'radialR'];
/** Rest your fingers on a spot. You feel a beat only if there's an artery under them, and nothing tells you if there isn't. */
function pulse(r, p, at = p ? nearest(ARTERIES.map((a) => [a, patient.mark(a).distanceTo(p)]), 0.05) : sideNear('carotid')) {
  const radial = !!at?.startsWith('radial'), neck = !!at?.startsWith('carotid'), where = REGION_NAME[r].toLowerCase(), on = !neck ? null : getHold('head') ? 'head' : getHold('airway')?.how === 'jaw' ? 'airway' : null; endHold(getHold('pulse')); endHold(getHold('cap'));
  p ??= patient.mark(at); digit(r, p);
  startHold({ id: 'pulse', on, neck, p, hands: on ? 0 : 1, short: `resting on the ${where}`, label: `Fingers resting on the ${where}`, region: r, phase: 0.6, secs: 0, html: '<div class="beat" id="beat"></div>',
    place: () => on ? [] : [{ p: at ? patient.mark(at) : p, tip: true }],
    update(dt) {
      this.secs += dt;
      const s = signs(P); if (!at || !(radial ? s.radial && chokeAt(P, 'hand' + sideOf(at)) < 0.7 : s.carotid)) return;
      this.phase += (P.hr / 60) * dt * (P.irregular ? 0.6 + Math.sin(this.secs * 2.7) * 0.35 + 0.35 : 1);
      if (this.phase >= 1) { this.phase -= 1; sfx.pulse(s.strength * (radial ? 0.75 : 1)); const b = $('beat'); if (b) { b.classList.add('on'); setTimeout(() => $('beat')?.classList.remove('on'), 130); } }
    },
    end() { log(at ? 'pulse' : 'touch', `Rested your fingers on the ${where} for ${Math.round(this.secs)} seconds`, { secs: this.secs, region: r }); if (bare(r)) log('skin', 'Felt the skin'); } });
}
function watchBreath() {
  if (getHold('watch')) return; endHold(getHold('look')); focus = () => regionPos('chest');
  startHold({ id: 'watch', slim: true, hands: 0, short: '', label: 'Watching the chest', region: 'chest', secs: 0, endLabel: 'Look away',
    update(dt) { this.secs += dt; zoom = { until: S.t + 0.5, f: 42 }; },
    end() { log('breathing', `Watched the breathing for ${Math.round(this.secs)} seconds`, { secs: this.secs }); } });
}
const FINGER = { thumb: 'thumb', index: 'index finger', middle: 'middle finger', ring: 'ring finger', pinky: 'little finger' };
/** The finger or toe you're pointing at on a hand or foot, by name, or null. tip: only the part near the nail. Remembered, because you may look away. */
function digit(r, p, tip) {
  if (p.digit === undefined) { p.digit = null; p.nail = false;
    const s = sideOf(r), k = kind(r);
    if (k === 'foot') { const d = patient.mark('toe' + s).distanceTo(p); p.digit = d < 0.032 ? 'big toe' : d < 0.075 ? 'little toes, I think' : null; p.nail = !!p.digit; }
    if (k === 'hand') { const [b, n] = patient.boneAt(camera.position, p)?.split('_') ?? []; p.digit = FINGER[b] ?? null; p.nail = !!p.digit && n !== '01'; }
  }
  return tip && !p.nail ? null : p.digit;
}
/** Press and hold. On a fingertip or bare toe that blanches the nail; anywhere else it's direct pressure. */
function press(r, p) { (!wounded(r) && digit(r, p, true) && (kind(r) !== 'foot' || bare(r)) ? capRefill : pressure)(r, p); }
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
    end() { $('inset').hidden = true; if (this.pressed) log('csm', `Checked circulation in the ${REGION_NAME[r].toLowerCase()}`, { region: r }); } });
}
/** What the patient can feel you touching right now. */
function contact() {
  const h = S.holds.findLast((x) => /pulse|cap|pressure/.test(x.id) && x.p), f = h ?? S.feel ?? (S.felt && S.t - S.felt.t < 8 ? S.felt : null); if (!f) return null;
  return { region: f.region, part: kind(f.region), digit: digit(f.region, f.p), numb: chokeAt(P, f.region) > 0.5, covered: kind(f.region) === 'foot' && !bare(f.region) };
}
const logCSM = (part, text, t = S.t) => ['L', 'R'].forEach((s) => log('csm', text, { region: part + s, t }));
/** Both sides move, each as well as its circulation allows. */
function moves(kind_) { const part = /Feet|Toes/.test(kind_) ? 'foot' : 'hand', s = ['L', 'R'].map((x) => (chokeAt(P, part + x) > 0.5 ? 0.3 : 1)); patient.gesture(kind_, s, /wiggle/.test(kind_) ? 2.4 : 1.8); }
/** CSM lines from the Talk list. Nothing here offers them; you have to think of them. */
function askCSM(l) {
  const which = l.which, quote = `Said: “${l.t}”`;
  if (which) {
    const c = contact(); say(l.t, 'You'); log(c && c.part === (which === 'toe' ? 'foot' : 'hand') ? 'csm' : 'say', quote, { region: c?.region });
    return setTimeout(() => { if (alert()) patientSays(whichDigit(which, c)); else if (P.loc === 'V') { patient.lidHold = S.t + 2.4; say('Mmh…', 'Patient'); } }, 1300);
  }
  const part = /Feet|Toes/.test(l.move) ? 'foot' : 'hand', go = () => {
    say(l.t, 'You'); logCSM(part, quote); if (!alert()) return P.loc === 'V' && setTimeout(() => say('Mmh…', 'Patient'), 1300);
    focus = () => regionPos(sideNear(part)); setTimeout(() => moves(l.move), 1000);
  };
  if (/wiggle/.test(l.move)) return go();
  hidePanels(); near(sideNear(part), () => { if (!claim(1)) return; flash(sideNear(part)); go(); });
}
function mouth() { gaze('mouth', 'face', 'Looking in the mouth', 17, () => patient.mark('mouth'), () => (S.mouthUntil = S.t + 0.5)); log('mouth', 'Checked the mouth'); }
function pupils() { gaze('pupils', 'face', 'Checking the pupils', 17, () => patient.mark('eyes'), () => (patient.lidHold = S.t + 0.5)); log('pupils', 'Checked the pupils'); }
/** Holding the head still leaves your fingers free to lift the jaw or feel the neck. */
const headHands = () => { const jaw = getHold('airway')?.how === 'jaw', pl = getHold('pulse'), at = pl?.on ? sideNear('carotid').at(-1) : null; return ['L', 'R'].map((s) => (s === at ? { p: patient.mark('carotid' + s), tip: true } : jaw ? { p: patient.mark('jaw' + s) } : { p: patient.mark('ear' + s), roll: 1 })); };
function airway(how) {
  const on = how === 'jaw' && getHold('head') ? 'head' : null; if (!on && !claim(how === 'jaw' ? 2 : 1)) return; endHold(getHold('airway'));
  const ok = startHold({ id: 'airway', how, on, hands: on ? 0 : how === 'jaw' ? 2 : 1, extra: FAST, short: how === 'jaw' ? 'lifting the jaw' : 'holding the airway open', label: how === 'jaw' ? 'Jaw thrust' : 'Head tilted, chin lifted', region: 'face',
    place: () => on ? [] : how === 'jaw' ? headHands() : [{ p: patient.mark('forehead') }],
    end() { if (how === 'tilt') delete patient.over.head; } });
  if (!ok) return; if (how === 'tilt') patient.over.head = [-0.34, 0, 0];
  log('airway', how === 'jaw' ? 'Opened the airway with a jaw thrust' : 'Opened the airway with a head tilt');
}
function stim(how) {
  if (!claim(1)) return;
  flash(sideNear('shoulder')); log(how, how === 'tap' ? 'Tapped the shoulder and called out' : 'Pinched the shoulder muscle');
  if (how === 'tap') { say('Hello? Can you hear me?', 'You'); }
  const l = P.loc;
  if (l === 'A') return patientSays(how === 'tap' ? 'Yes! I’m awake.' : 'Ouch! What was that for?');
  if (l === 'V' || (l === 'P' && how === 'pinch')) { patient.lidHold = S.t + 2.5; if (how === 'pinch') patient.flinch(sideNear('shoulder')); setTimeout(() => say(l === 'V' ? 'Mmh…' : 'Unhh…', 'Patient'), 500); }
}
const sideNear = (k) => k + (player.x >= 0 ? 'L' : 'R');
function holdHead() {
  if (!startHold({ id: 'head', hands: 2, short: 'holding the head', extra: FAST, label: 'Holding the head still', region: 'head',
    place: headHands })) return;
  log('cspine', 'Held the head still');
}
function pressure(r, p) {
  p ??= regionPos(r); digit(r, p);
  if (!startHold({ id: 'pressure', p, hands: 1, short: 'pressing down', extra: FAST, label: `Pressing on the ${REGION_NAME[r].toLowerCase()}`, region: r, place: () => [{ p: wounded(r) ? woundPos() : p }] })) return;
  log('pressure', `Pressed on the ${REGION_NAME[r].toLowerCase()}`, { region: r });
  if (wounded(r)) bloody(); if (hurt(r) || wounded(r)) { if (P.injury?.kind === 'fracture') sfx.grind(); ouch(r, true); }
}
const woundPos = () => patient.surfaceWorld(P.wound.pt);
let flashT = 0, flashR = null; const flash = (r) => { flashR = r; flashT = 0.9; };

/* ---------- CPR ---------- */
function compressions() {
  const ok = startHold({ id: 'cpr', hands: 2, short: 'doing compressions', label: 'Compressions', region: 'chest', keys: [['Space', 'Push down, once per compression'], ['R', 'Give a breath'], ['Enter', 'Keep this rhythm']], n: 0, total: 0, last: 0, gaps: [], q: 0, auto: false, press: 0, tick: 0, endLabel: 'Stop',
    place() { const p = patient.mark('sternum'); p.y -= patient.press; return [{ p }, { p: p.clone().add(new V3(0, 0.022, 0)), turn: 0.3 }]; },
    push() {
      const now = performance.now() / 1000, gap = now - this.last; this.last = now; this.press = 1; this.total++; this.n++; sfx.compress();
      if (gap < 2) { this.gaps.push(gap); if (this.gaps.length > 12) this.gaps.shift(); }
      const rate = this.gaps.length > 3 ? 60 / (this.gaps.reduce((a, b) => a + b) / this.gaps.length) : 0;
      this.rate = rate; this.q = rate === 0 ? 0.5 : rate < 80 ? 0.35 : rate < 100 ? 0.75 : rate <= 122 ? 1 : 0.6;
      if (this.n === 30) this.sets = (this.sets ?? 0) + 1;
    },
    key(d, k) { if (!d) return; if (k === 'R') { this.pauseAuto = 1.9; return breathe(); } if (k === 'Enter') return this.tryAuto(); this.auto = false; this.push(); },
    tryAuto() { if (this.total < 60 || this.q < 1) return no('Settle into a steady rhythm first.'); this.auto = true; this.n = 0; no('Holding this rhythm.'); },
    update(dt) {
      this.press = Math.max(0, this.press - dt * 5.5); patient.press = Math.sin(Math.min(1, this.press * 1.25) * Math.PI * 0.5) * 0.05;
      if (performance.now() / 1000 - this.last > 1.2 && !this.auto) this.q = Math.max(0, this.q - dt * 0.6);
      if (this.auto && (this.pauseAuto = Math.max(0, (this.pauseAuto ?? 0) - dt)) === 0) {
        if (this.n >= 30) { if (S.maskOn) { breathe(); this.nb = (this.nb ?? 0) + 1; this.pauseAuto = 1.4; if (this.nb < 2) return; } this.nb = 0; this.n = 0; return; }
        this.tick += dt * 1.83; if (this.tick >= 1) { this.tick -= 1; this.push(); }
      }
    },
    end() { patient.press = 0; if (this.total) { log('compressions', `Did ${this.total} compressions`, { count: this.total, rate: this.rate }); if (S.truth) say(`${this.total} compressions, last rate ${Math.round(this.rate || 0)} per minute.`); } } });
  if (ok && P.loc !== 'U') setTimeout(() => { patient.flinch('chest'); if (alert()) patientSays('Hey! Stop, that hurts!'); else say('Unhh…', 'Patient'); }, 500);
}
let breathV = 0;
function breathe() {
  if (!S.maskOn) return no('There’s no barrier on the face to breathe through.');
  const open = getHold('airway') || getHold('cpr') || getHold('mask');
  sfx.breathIn(); breathV = open ? 1 : 0.2; if (open) S.breaths = (S.breaths ?? 0) + 1;
  log('breath', 'Gave a rescue breath');
}

/* ================= items ================= */
function openBag() {
  dropHands();
  if (!reachable(bagProp.group.position, 2.1)) { approach(bagProp.group.position, () => { player.kneel = true; openBag(); }, 0.8); return; }
  sfx.zip(); show('B', { title: 'First aid bag', rows: ITEMS.map((i) => ({ label: i.name, note: S.bag[i.id] ? `${S.bag[i.id]}${i.unit ? ' ' + i.unit + 's' : ''}` : 'none left', off: !S.bag[i.id], on: S.item === i.id, run: () => take(i.id) })) });
}
function take(id) {
  dropHands();
  if (!S.bag[id]) return no('There’s none left.');
  if (id === 'gloves') { hidePanels(); return task('Putting on gloves', 1.6, 8, 2, () => { S.gloves = true; S.blood = [0, 0]; S.bag.gloves--; sfx.glove(); handMesh.forEach((h) => h.userData.skin.color.set('#3f63b5')); log('gloves', 'Put on gloves'); }); }
  S.item = id; sfx.cloth(); hidePanels(); drawHolds();
}
const spend = (id) => { if (id in S.bag && !ITEMS.find((i) => i.id === id).reusable) { S.bag[id]--; if (!S.bag[id]) S.item = null; } else if (!(id in S.bag)) S.item = null; drawHolds(); };
const D = (r) => (P.dressings[r] ??= { pad: null, wrap: null, tension: 0 });
const torso = (r) => ['chest', 'abdomen', 'pelvis', 'back'].includes(r);
function useItem(id, r) {
  const s = sideOf(r), name = REGION_NAME[r].toLowerCase();
  if (id === 'mask') {
    if (kind(r) !== 'face') return no('It’s made to fit over the mouth and nose.');
    return task('Sealing the mask on the face', 1.2, 5, 2, () => {
      S.maskOn = true; spend('mask'); log('mask', 'Placed the CPR mask');
      patient.addMask(); maskHold();
    });
  }
  if (id === 'gauzeS' || id === 'gauzeL' || id === 'dressing') {
    return task('Placing the dressing', 1.1, 5, 1, () => {
      const radius = { gauzeS: 0.034, gauzeL: 0.05, dressing: 0.062 }[id];
      const n = (D(r).layers = (D(r).layers ?? 0) + 1); D(r).pad = id; spend(id); sfx.cloth();
      patient.addPad('pad' + r + n, padPoint(r), { radius, layer: n });
      log('dressing', `Placed a ${ITEM_NAME[id].toLowerCase()} on the ${name}`, { region: r });
    });
  }
  if (id === 'wipe') { if (!bare(r)) return no('There’s clothing in the way.'); return task('Cleaning the skin', 1.4, 10, 1, () => { spend(id); log('clean', `Cleaned the ${name}`, { region: r }); if (wounded(r)) { P.wound.spread = 0.12; ouch(r, true); } }); }
  if (id === 'shears') {
    return cutOff(r);
  }
  if (id === 'roller') return tension('Roller bandage', r, (t) => wrap(r, t, 'roller', '#f6f3ea'));
  if (id === 'triangular') {
    const arm = /upperArm|forearm|hand|shoulder/.test(r);
    return choose('Triangular bandage', [
      ['Fold into a broad bandage and tie around', () => tension('Broad bandage', r, (t) => wrap(r, t, 'broad', '#e6d9b8'))],
      ...(arm ? [['Tie a broad bandage across the arm and chest', () => broadChest(s)], ['Arm sling', () => sling(s, false)], ['Tubular sling', () => sling(s, true)]] : []),
      ['Fold into a pad', () => { task('Folding a pad', 1.2, 8, 2, () => { D(r).pad = 'triangular'; spend('triangular'); patient.addPad('pad' + r, padPoint(r), { radius: 0.055, layer: 2, color: '#e6d9b8' }); log('dressing', `Placed a cloth pad on the ${name}`, { region: r }); }); }],
    ]);
  }
  if (id === 'sam' || id === 'boards') {
    if (!limb(r)) return no('There’s nothing here to splint.');
    const long = id === 'boards';
    return task(long ? 'Padding and placing the board' : 'Shaping the splint', 2.6, 45, 2, () => {
      S.splints[r] = { kind: id, ties: 0 }; if (long) { props.filter((p) => p.id === 'boards').forEach((p) => (p.group.visible = false)); } spend(id);
      if (long) patient.addBoard('splint' + r, r); else patient.addSplint('splint' + r, r);
      if (hurt(r)) ouch(r, true);
      log('splint', `Placed a ${ITEM_NAME[id].toLowerCase()} on the ${name}`, { region: r });
    });
  }
  if (id === 'blanket') return task('Spreading the blanket', 1.8, 12, 2, () => { spend(id); S.covered = true; drape(); log('warm', 'Covered the patient with the thermal blanket'); });
  if (id === 'jacket') return task('Placing the jacket', 1.4, 6, 2, () => {
    spend(id); const p = props.find((x) => x.id === 'jacket'), w = regionPos(kind(r) === 'face' ? 'head' : r); p.group.visible = true;
    if (/head|face|neck/.test(r)) { p.group.position.set(0, 0, w.z); patient.over.neck = [0.28, 0, 0]; log('pad', 'Placed the jacket under the head'); } else { p.group.position.set(w.x + 0.2 * Math.sign(w.x || 1), 0, w.z); log('pad', `Used the jacket to support the ${name}`); }
  });
  if (id === 'bottle') {
    if (kind(r) === 'face') { log('drink', 'Offered a drink'); if (alert()) patientSays('Thanks.'); return; }
    if (!bare(r)) return no('There’s clothing in the way.');
    return task('Pouring water over it', 2, 60, 1, () => { log('rinse', `Rinsed the ${name}`, { region: r }); if (P.wound && wounded(r)) P.wound.spread = 0.1; });
  }
  if (id === 'pads') {
    if (kind(r) !== 'chest') return no('The pictures on the pads show a chest.');
    if (!bare('chest')) return no('There’s clothing in the way.');
    return choose('Where does the pad go? (patient’s left and right)', AED_SPOTS.map((n) => [n, () => task('Pressing the pad on', 1, 4, 2, () => {
      S.pads.push(n); patient.addAedPad('aed' + S.pads.length, n);
      log('pads', `AED pad: ${n.toLowerCase()}`); if (S.pads.length >= 2) { S.item = null; drawHolds(); aedReady(); }
    })]));
  }
}
const AED_SPOTS = ['Upper right chest', 'Upper left chest', 'Centre of the chest', 'Lower right side', 'Lower left side'];
/** Pads go over the wound if there's one here, whether or not you noticed it. */
const padPoint = (r) => (wounded(r) ? P.wound.pt : patient.surface(r));
function choose(title, opts) {
  hidePanels(true); ui.list($('menu'), { title, rows: opts.map(([label, run]) => ({ label, run: () => { closeMenu(true); run(); } })), close: () => closeMenu() }); placeMenu();
}
function maskHold() {
  if (!startHold({ id: 'mask', hands: 2, short: 'sealing the mask', label: 'Mask sealed, airway open', region: 'face', keys: [['Space', 'Give a breath']], key(d) { if (d) breathe(); },
    place: () => ['L', 'R'].map((s) => ({ p: patient.mark('jaw' + s).lerp(patient.mark('mouth'), 0.55) })), end() { delete patient.over.head; } })) return;
  patient.over.head = [-0.3, 0, 0];
}
function tension(label, r, done) {
  const ok = startHold({ id: 'tie', hands: 2, short: 'tying', label: `${label}: pull it snug`, region: r, v: 0, down: false, endLabel: 'Cancel', keys: [['Space', 'Hold to tighten, let go to tie']],
    html: '<div class="ten"><i id="ten"></i></div><div class="lt"><i>loose</i><i>tight</i></div>', place: () => [{ p: regionPos(r).add(new V3(0, 0, -0.07)) }, { p: regionPos(r).add(new V3(0, 0, 0.07)) }],
    key(d) { if (d) this.down = true; else if (this.down) { const v = this.v; endHold(this); task(`Tying the ${label.toLowerCase()}`, 2, 40, 2, () => done(v)); } },
    update(dt) { if (this.down) { this.v = Math.min(1, this.v + dt * 0.42); $('ten') && ($('ten').style.width = this.v * 100 + '%'); } } });
  return ok;
}
function wrap(r, t, type, color) {
  D(r).wrap = type; D(r).tension = t; spend(type === 'roller' ? 'roller' : 'triangular'); sfx.tape();
  const sp = Object.entries(S.splints).find(([k]) => k === r || (sideOf(k) === sideOf(r) && /thigh|knee|shin|foot/.test(k) && /thigh|knee|shin|foot/.test(r)));
  if (sp) sp[1].ties++;
  patient.addWrap('wrap' + r, r, { color, wide: type === 'broad' ? 0.01 : 0, layer: D(r).layers ?? 0, overSplint: !!sp });
  log('bandage', `Tied a ${type === 'roller' ? 'roller' : 'broad'} bandage on the ${REGION_NAME[r].toLowerCase()}`, { region: r });
  if (t > 0.85 && alert()) setTimeout(() => patientSays('That’s really tight.'), 900);
}
function sling(s, high) {
  task(high ? 'Tying a tubular sling' : 'Tying an arm sling', 3, 75, 2, () => {
    spend('triangular'); S.slings[s] = high ? 'tubular' : 'arm'; patient.addSling('sling' + s, s, high);
    log('sling', `Tied ${high ? 'a tubular' : 'an arm'} sling on the ${s === 'L' ? 'left' : 'right'}`); if (P.injury?.region === 'forearm' + s) ouch('forearm' + s, true);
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
function drape() {
  if (blanket) { scene.remove(blanket); blanket.geometry.dispose(); blanket = null; }
  if (!S.covered) return;
  const c = regionPos('chest'), nx = 64, nz = 84, w = 1.15, l = 1.5, z0 = c.z - 0.12, g = new THREE.PlaneGeometry(w, l, nx, nz).rotateX(-Math.PI / 2).translate(regionPos('pelvis').x, 0, z0 + l / 2);
  const rc = new THREE.Raycaster(), Pp = g.attributes.position, down = new V3(0, -1, 0), H = new Float32Array(Pp.count), list = patient.proxies.filter((p) => !/head|face|neck/.test(p.userData.region));
  for (let i = 0; i < Pp.count; i++) { rc.set(new V3(Pp.getX(i), 2, Pp.getZ(i)), down); const h = rc.intersectObjects(list, false)[0]; H[i] = h ? h.point.y + 0.05 : 0.01; }
  { const G = H.slice(), W = nx + 1; for (let i = 0; i < G.length; i++) for (const d of [-1, 1, -W, W, -W - 1, W + 1, -W + 1, W - 1]) if (G[i + d] !== undefined && Math.abs(((i + d) % W) - (i % W)) < 2) H[i] = Math.max(H[i], G[i + d]); }
  for (let k = 0; k < 14; k++) for (let i = 0; i < H.length; i++) { const W = nx + 1, x = i % W, n = [x ? H[i - 1] : H[i], x < nx ? H[i + 1] : H[i], H[i - W] ?? H[i], H[i + W] ?? H[i]]; H[i] = Math.max(H[i], (n[0] + n[1] + n[2] + n[3]) / 4 - 0.004); }
  for (let i = 0; i < Pp.count; i++) { const x = Pp.getX(i), z = Pp.getZ(i); Pp.setY(i, H[i] + 0.006 + 0.0045 * (Math.sin(x * 41 + z * 23) + Math.sin(x * 27 - z * 49 + 1) * 0.8 + Math.sin(x * 90 + z * 71) * 0.4)); }
  g.computeVertexNormals(); blanket = mesh(g, new THREE.MeshStandardMaterial({ color: '#d8b04a', metalness: 0.8, roughness: 0.27, side: THREE.DoubleSide, normalMap: crinkle(), normalScale: new THREE.Vector2(1.1, 1.1) })); scene.add(blanket);
}

/* ================= AED ================= */
function placeAED(x, z) { S.aed = { on: false, state: 'closed' }; const p = prop('aed', 'AED', aedUnit(), x, z, -0.6); S.aed.prop = p; }
function openAED() {
  const a = S.aed, rows = [];
  if (!a.on) rows.push({ label: 'Turn it on', run: () => { a.on = true; sfx.beep(); a.prop.group.userData.screen.material.emissiveIntensity = 0.9; log('aedOn', 'Turned on the AED'); aedSays('Apply pads to patient’s bare chest.'); openAED(); } });
  if (S.pads.length < 2) rows.push({ label: 'Take out the pads', run: () => { S.item = 'pads'; drawHolds(); hidePanels(); } });
  if (a.on && S.pads.length >= 2) rows.push({ label: 'Analyse again', run: () => { hidePanels(); analyse(); } });
  rows.push({ label: 'Call out: “Everyone clear!”', run: () => { a.clear = S.t; say('Everyone clear!', 'You'); log('clear', 'Called everyone clear'); } });
  rows.push({ label: 'Press the shock button', off: a.state !== 'armed', run: deliver });
  show('AED', { title: 'AED', rows });
}
const aedSays = (t) => { say(t, 'AED'); audio.speak(t, 0.7, 'aed'); };
const touching = () => S.holds.some((h) => h.hands > 0);
function aedReady() { if (S.aed?.on) analyse(); }
function analyse() {
  const a = S.aed; a.state = 'analysing'; a.at = S.t; a.moved = false; aedSays('Analysing heart rhythm. Do not touch the patient.'); log('aedAnalyse', 'AED analysed the rhythm');
}
function tickAED() {
  const a = S.aed; if (!a) return;
  if (a.state === 'analysing') {
    if (touching() && !a.moved) { a.moved = true; aedSays('Motion detected. Stop motion.'); a.at = S.t; } if (!touching()) a.moved = false;
    if (S.t - a.at > 5 && !touching()) {
      if (P.arrest && P.shocks < 4) { a.state = 'armed'; sfx.charge(); a.prop.group.userData.btn.material.emissiveIntensity = 1.4; aedSays('Shock advised. Stand clear. Press the flashing button now.'); openAED(); } else { a.state = 'idle'; aedSays(P.arrest ? 'No shock advised. Begin CPR.' : 'No shock advised.'); }
    }
  }
}
function deliver() {
  const a = S.aed; if (a.state !== 'armed') return no('The button isn’t lit.');
  if (touching()) return no('You’re still touching the patient.');
  a.state = 'idle'; a.prop.group.userData.btn.material.emissiveIntensity = 0; sfx.shock(); jolt = 1; log('shock', 'Delivered a shock' + (a.clear > S.t - 12 ? '' : ' without calling clear')); hidePanels();
  shock(P); setTimeout(() => aedSays('Shock delivered. Begin CPR.'), 900);
}
let jolt = 0;

/* ================= talking ================= */
function patientSays(t) { say(t, 'Patient'); audio.speak(t, 1.0, 'patient'); log('answered', 'The patient answered'); patient.talk = 0.5 + t.length * 0.05; }
const firstName = () => patient.person.name.split(' ')[0], partName = (x) => REGION_NAME[x.region].toLowerCase();
const STORY = {
  story: () => (P.wound ? 'I fell on some broken glass.' : P.injury ? 'I tripped and came down hard.' : 'Nothing, really. I’m here so you can practise.'),
  symptom: () => (P.wound ? `My ${partName(P.wound)} hurts, and I feel a bit light-headed.` : P.injury ? `My ${partName(P.injury)} really hurts.` : 'I feel fine, thanks.'),
  pain: () => (P.wound || P.injury ? `My ${partName(P.wound ?? P.injury)}.` : 'It doesn’t hurt anywhere.'),
  name: () => `${patient.person.name}.`,
  score: () => (P.wound ? 'About a six.' : P.injury ? 'Eight, if I move it.' : 'Zero.'),
};
function openTalk() {
  const who = [['patient', 'Patient'], ...npcs.map((n) => [n.id, n.known ? n.real : n.short])], tab = who.findIndex((w) => w[0] === S.talkTo);
  const base = { tabs: who.map((w) => w[1]), tab }; let p;
  if (S.talkTo !== 'patient') p = show('T', { title: 'Talk', ...base, rows: npcRows(npcs.find((n) => n.id === S.talkTo)) });
  else if (S.topic === null) p = show('T', { title: 'Talk', ...base, rows: TALK.map((t, i) => ({ label: t.topic, run: () => { S.topic = i; openTalk(); } })) });
  else p = show('T', { title: TALK[S.topic].topic, ...base, back: () => { S.topic = null; openTalk(); }, rows: TALK[S.topic].lines.map((l) => ({ label: l.t, run: () => speakLine(l) })) });
  p.onTab = (i) => { S.talkTo = who[i][0]; S.topic = null; openTalk(); };
}
function speakLine(l) {
  if (l.which || l.move) return askCSM(l);
  say(l.t, 'You'); log(l.id, `Said: “${l.t}”`);
  setTimeout(() => {
    if (P.loc === 'A') return patientSays(l.key ? STORY[l.key]() : l.a);
    if (P.loc === 'V') { patient.lidHold = S.t + 2.4; return say(l.key === 'name' ? `${firstName().slice(0, 2)}… ${firstName()}.` : l.v ?? 'Mmh…', 'Patient'); }
  }, 900 + l.t.length * 22);
}

/* ================= speaking out loud ================= */
/** voice, type or list: what the player chose, as far as this page allows it. */
const talkMode = () => (!voice.ai || S.set.talk === 'list' ? 'list' : S.set.talk === 'voice' && voice.mic ? 'voice' : 'type');
const mic = { on: null, busy: 0 };
function talk(kind) {
  if (mic.on) { const same = mic.on.kind === kind; if (mic.on.typed) return; if (same) return V.finish(); V.cancel(); }
  const n = kind === 'people' && hover?.type === 'npc' ? hover.npc : null, m = (mic.on = { kind, at: S.t, down: performance.now(), text: '', touch: kind === 'people' ? touchFact() : null, to: kind === '911' ? '911' : n ? nName(n) : 'the patient', look: n ? n.id : 'patient', contact: contact(), typed: talkMode() === 'type' });
  if (S.intro) { S.intro = 0; drawHolds(); }
  if (m.typed) return drawMic();
  if (!voice.allowed) freeCursor(); // the browser is about to ask
  V.listen({ ready() { m.ready = true; drawMic(); if (S.lent) lookFreely(); }, update(t) { m.text = t; drawMic(); },
    done(t) { mic.on = null; drawMic(); t ? send(m, t) : no('Nothing was heard. Try again.'); },
    fail(why) { mic.on = null; drawMic(); if (S.lent) lookFreely(); if (why === 'hidden' || why === 'stopped') return; if (!voice.mic) { no('The microphone isn’t available here, so type instead.'); return talk(kind); } no(why === 'dismissed' ? 'The microphone wasn’t allowed yet. Try again to be asked.' : 'The microphone didn’t work just now. Try again.'); } });
  drawMic();
}
/** What the patient feels being touched, for Claude. */
function touchFact() {
  const c = contact(); if (!c || P.loc !== 'A' || P.arrest) return null;
  return c.covered ? 'a hand on their shoe' : c.numb ? 'something, but it tingles and they can’t tell what' : `their ${sideOf(c.region) === 'L' ? 'left ' : sideOf(c.region) === 'R' ? 'right ' : ''}${c.digit ?? partName(c).replace(/^(left|right) /, '')}`;
}
function hush() { if (!mic.on) return false; if (!mic.on.typed) V.cancel(); mic.on = null; drawMic(); canvas.focus({ preventScroll: true }); return true; }
function drawMic() { ui.mic(mic.on, mic.busy, mic.on?.typed && ((t) => { const m = mic.on; mic.on = null; drawMic(); canvas.focus({ preventScroll: true }); if (t) send(m, t); })); }
const JOB = { call: 'on the phone with 911', aed: 'away, fetching the AED', head: 'kneeling and holding the patient’s head', press: 'kneeling and pressing on the wound' };
function patientFacts() {
  if (P.loc !== 'A' || P.arrest) return [];
  return TALK.flatMap((t) => t.lines).filter((l) => l.key || /^(sample|orient|moi|lossC|when|breathQ|consent|fast)/.test(l.id)).map((l) => [l.t, l.key ? STORY[l.key]() : l.a]);
}
const sawWhat = () => (P.wound ? 'I heard glass break, then they were on the ground.' : P.injury ? 'They tripped on the edge and went down hard.' : 'No, they were just lying there when I got here.');
/** Your words go to Claude, which answers as the person you meant and notes what you covered. */
async function send(m, said) {
  const now = P, c = S.call, chat = S.chat.slice(-14), quote = `Said: “${said}”`, call = m.kind === '911';
  say(said, call ? 'You, to 911' : 'You'); mic.busy++; drawMic();
  const hands = S.holds.filter((h) => h.hands).map((h) => h.label.toLowerCase()).join(', ') || 'free', p = patient.person;
  const prompt = call ? callPrompt({ known: { ambulance: c?.told?.svc, location: c?.told?.loc, sent: c?.sent }, reports: c?.reports ?? [], chat, said })
    : scenePrompt({ said, chat, hands, lookingAt: m.look, aed: S.aed ? 'already here, beside the patient' : npcs.some((n) => n.job?.type === 'aed') ? 'someone is fetching it' : 'there is one on the wall in the community hall, and the bystanders know that',
      patient: { name: p.name, age: p.age, sex: p.sex, loc: P.arrest ? 'U' : P.loc, facts: patientFacts() }, people: npcs.map((n) => ({ id: n.id, look: n.short, name: n.real, doing: JOB[n.job?.type] ?? 'standing nearby, watching', saw: sawWhat() })), touch: m.touch });
  let who = null;
  const reply = (r) => {
    if (P !== now || (call && S.call !== c)) return; who = r.who; if (!r.say || !who) return;
    if (call) return disp(r.say);
    if (who === 'patient') { if (P.arrest || !/[AV]/.test(P.loc)) return; if (P.loc === 'A') return patientSays(r.say); patient.lidHold = S.t + 2.6; audio.speak(r.say, 1, 'patient'); return say(r.say, 'Patient'); }
    const n = npcs.find((x) => x.id === who); if (n) npcSay(n, r.say);
  };
  try {
    if (!call && P.loc === 'V' && !P.arrest) patient.lidHold = S.t + 2.4;
    const r = await V.ask(prompt, reply); if (P === now && (!call || S.call === c)) (call ? heardBy911 : carryOut)(r, m, quote);
  } catch (e) {
    if (!voice.ai) { no('Claude isn’t available, so pick from a list instead.'); (call ? openPhone : openTalk)(); } else no(e?.code === 'rate_limited' ? (e.reason === 'usage_limit' ? 'You’ve reached your Claude usage limit for now. Choose “Pick from a list” in Settings to keep going.' : 'That was a lot of talking at once. Wait a moment, then try again.') : 'They didn’t catch that. Say it again.');
  } finally { mic.busy--; drawMic(); if (S.lent && !ui.active) lookFreely(); }
}
function carryOut(r, m, quote) {
  const has = (t) => r.tags.includes(t), n = npcs.find((x) => x.id === r.who), t = m.at;
  for (const id of r.tags) if (id in COVERS && !/^(clear|crowd|csm.*)$/.test(id)) log(id, quote, { t });
  if (has('csmMove')) logCSM(/toe|foot|feet|push/i.test(quote) ? 'foot' : 'hand', quote, t);
  if (has('csmFeel')) { const c = m.contact; log(c && /hand|foot/.test(c.part) ? 'csm' : 'say', quote, { t, region: c?.region }); }
  if (has('clear')) { if (S.aed) S.aed.clear = S.t; log('clear', 'Called everyone clear', { t }); }
  if (r.who === 'patient' && alert()) {
    const g = ['squeeze', 'pushFeet', 'wiggleFingers', 'wiggleToes'].find(has); if (g) moves(g); if (has('openMouth')) S.mouthUntil = S.t + 5;
  }
  if (!n) return;
  if (r.say && r.say.includes(n.real.split(' ')[0])) n.known = true;
  if (has('crowd')) log('crowd', 'Asked someone to keep people back', { t });
  if (has('call911') && !S.call?.sent && n.job?.type !== 'call') give(n, { type: 'call', until: S.t + 40 });
  else if (has('getAED') && !S.aed && !npcs.some((x) => x.job?.type === 'aed')) { log('aedSent', 'Sent someone for an AED', { t }); give(n, { type: 'aed', phase: 'go' }); }
  else if (has('holdHead')) headJob(n, has('shown') || !!getHold('head'), true);
  else if (has('pressHere') && getHold('pressure')) give(n, { type: 'press', region: getHold('pressure').region, take: 'pressure' });
  else if (has('stop')) give(n, null);
}
function heardBy911(r, m, quote) {
  const c = S.call; if (r.tags.includes('ambulance')) c.told.svc = true; if (r.tags.includes('location')) c.told.loc = true;
  for (const f of r.reports) { c.reports.push(f); log('report', `Told 911: ${f}`, { claim: f, t: m.at }); }
  if (c.told.svc && c.told.loc && !c.sent) { c.sent = S.t; log('911', 'Called 911', { t: m.at }); }
  if (r.tags.includes('hangup')) hangUp();
}
function dial() {
  const c = S.call ?? {}; sfx.dial(); const call = (S.call = { ...c, live: true, told: c.told ?? {}, reports: c.reports ?? [] }); log('dial', 'Dialled 911'); dock(S.panel);
  setTimeout(() => S.call === call && call.live && disp(c.sent ? '911. Do you have an update?' : '911. Do you need police, fire or ambulance?'), 1100);
}
function hangUp() { if (!S.call?.live) return; S.call.live = false; log('hangup', 'Hung up'); say('Call ended.', null, '', 1800); dock(S.panel); }

/* ================= bystanders ================= */
const nName = (n) => (n.known ? n.real : n.short);
function npcSay(n, t) { say(t, nName(n)); audio.speak(t, n.pitch, n.id); n.h.talk = 1.2; }
function npcRows(n) {
  const you = (t) => { say(t, 'You'); }, r = [];
  const add = (label, run) => r.push({ label, run: () => { you(label.replace(/^Show them first, then: /, '')); hidePanels(); setTimeout(run, 1300); } });
  add('What’s your name?', () => { n.known = true; npcSay(n, `I’m ${n.real}.`); });
  add('Did you see what happened?', () => { log('moi', 'Asked a bystander what happened'); npcSay(n, sawWhat()); });
  add('Call 911, then come back and tell me what they said.', () => { npcSay(n, 'Okay, calling now.'); give(n, { type: 'call', until: S.t + 40 }); });
  add('Find an AED and bring it back here.', () => { if (S.aed || npcs.some((x) => x.job?.type === 'aed')) return npcSay(n, 'I think there’s already one coming.'); npcSay(n, 'There’s one at the hall. I’ll run.'); log('aedSent', 'Sent someone for an AED'); give(n, { type: 'aed', phase: 'go' }); });
  add('Hold their head still, just like this.', () => headJob(n, false));
  r.push({ label: 'Show them how, then hand over the head', run: () => { hidePanels(); if (!getHold('head')) return no('You have to be holding the head to show them.'); you('Watch my hands. Elbows on the ground, and don’t cover the ears.'); setTimeout(() => headJob(n, true), 2600); } });
  add('Press here firmly and don’t let go.', () => { const h = getHold('pressure'); if (!h) return npcSay(n, 'Press where? Show me first.'); npcSay(n, 'Okay. I’ve got it.'); give(n, { type: 'press', region: h.region, take: 'pressure' }); });
  add('Keep everyone back, please.', () => { npcSay(n, 'Sure.'); log('crowd', 'Asked someone to keep people back'); });
  add('Thanks, you can stop now.', () => { npcSay(n, 'Okay.'); give(n, null); });
  return r;
}
function headJob(n, shown, quiet) { if (!quiet) npcSay(n, shown ? 'Got it. I’ve got the head.' : 'Like this? I think I’ve got it.'); log('handHead', `Handed over the head${shown ? ' after showing how' : ''}`); give(n, { type: 'head', shown, take: shown ? 'head' : null }); }
function give(n, job) { n.job = job; n.h.over = {}; if (!job) n.h.setPose(POSES.stand); }
const AED_AT = new V3(0.6, 0, -27);
function npcTarget(n) {
  const j = n.job, h = n.h;
  if (!j) return { p: n.home, yaw: n.homeYaw };
  if (j.type === 'call') return { p: n.home, yaw: n.homeYaw };
  if (j.type === 'aed') return j.phase === 'go' ? { p: AED_AT, run: true } : { p: new V3(-1.05, 0, -0.75), run: true };
  if (j.type === 'head') { const c = regionPos('head'); return { p: new V3(c.x, 0, c.z - 0.62), yaw: 0, kneel: true }; }
  if (j.type === 'press') { const c = regionPos(j.region), d = player.x > 0 ? -1 : 1; return { p: new V3(c.x + 0.62 * d, 0, c.z - 0.1), yaw: (-Math.PI / 2) * d, kneel: true }; }
}
function tickNPC(n, dt) {
  const h = n.h, tg = npcTarget(n), d = tg.p.clone().sub(h.pos); d.y = 0; const dist = d.length();
  if (dist > 0.06) {
    const sp = (tg.run ? 4.4 : 1.35) * dt; if (h.poseTarget !== POSES.stand) h.setPose(POSES.stand);
    let v = d.normalize(); if (Math.abs(h.pos.x) < 0.78 && Math.abs(h.pos.z) < 1.2 && dist > 0.8) v = new V3(Math.sign(h.pos.x || 1), 0, v.z * 0.3).normalize(); // walk around the patient
    else { const ahead = h.pos.clone().addScaledVector(v, 0.5); if (Math.abs(ahead.x) < 0.8 && Math.abs(ahead.z) < 1.25 && dist > 0.95) v = new V3(v.x * 0.1, 0, Math.sign(tg.p.z - h.pos.z || 1)).normalize(); }
    h.pos.addScaledVector(v, Math.min(sp, dist)); turn(h, Math.atan2(v.x, v.z), dt); n.walkT += dt * (tg.run ? 11 : 6.2); gait(h, n.walkT, tg.run ? 0.75 : 0.42); n.at = false; return;
  }
  if (tg.yaw !== undefined) turn(h, tg.yaw, dt);
  if (!n.at) { n.at = true; if (n.job?.take) { endHold(getHold(n.job.take)); n.job.take = null; } h.over = {}; h.setPose(tg.kneel ? POSES.kneel : POSES.stand); }
  const j = n.job; if (!j) return;
  if (j.type === 'call') {
    h.over = { upperArmR: [-0.75, 0, 0.35], forearmR: [-1.9, 0, 0.35] };
    if (S.t > j.until) { if (!S.call?.sent) S.call = Object.assign(S.call ?? { told: {}, reports: [] }, { sent: S.t, by: n.id }); log('911', '911 called by a bystander'); npcSay(n, 'They’re sending an ambulance. They said to call back if anything changes.'); give(n, null); }
  }
  if (j.type === 'aed') { if (j.phase === 'go') { j.phase = 'wait'; j.until = S.t + 6; } else if (j.phase === 'wait' && S.t > j.until) j.phase = 'back'; else if (j.phase === 'back') { placeAED(-0.72, -0.55); npcSay(n, 'I’ve got the AED! It’s right beside you.'); give(n, null); } }
}
const turn = (h, y, dt) => { let d = ((y - h.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; h.yaw += d * Math.min(1, dt * 7); };
function gait(h, t, a) { const s = Math.sin(t); h.over = { thighL: [-s * a, 0, 0], thighR: [s * a, 0, 0], shinL: [Math.max(0, Math.sin(t - 1.9)) * a * 1.7, 0, 0], shinR: [Math.max(0, -Math.sin(t - 1.9)) * a * 1.7, 0, 0], upperArmL: [s * a * 0.8, 0, -0.3], upperArmR: [-s * a * 0.8, 0, 0.3], forearmL: [-0.3 - a * 0.7, 0, 0], forearmR: [-0.3 - a * 0.7, 0, 0] }; }
const helperHas = (type) => npcs.find((n) => n.job?.type === type && n.at);

/* ================= phone, moving, notebook, settings ================= */
function openPhone() {
  const c = S.call ?? {}; const rows = [];
  if (!c.live) rows.push({ label: 'Dial 911 on speaker', run: () => { dial(); openPhone(); } });
  else {
    const tell = (k, t, reply) => rows.push({ label: t, on: c.told[k], run: () => { say(t, 'You'); c.told[k] = true; setTimeout(() => { disp(reply); if (c.told.svc && c.told.loc && !c.sent) { c.sent = S.t; log('911', 'Called 911'); setTimeout(() => disp('Paramedics are on their way.'), 1800); } }, 1100); openPhone(); } });
    tell('svc', 'Ambulance, please.', c.told.loc ? 'Okay.' : 'What’s the address?');
    tell('loc', 'We’re in the park, on the plaza by the community hall.', 'Got it.');
    tell('who', 'One adult. I’m a first aider and I’m with them.', 'Okay. How are they doing?');
    rows.push({ label: 'Report what you’ve found…', run: () => { S.report = {}; openReport(); } });
    rows.push({ label: 'Leave the line open', run: () => hidePanels() }, { label: 'Hang up', run: () => { hidePanels(); hangUp(); } });
  }
  show('P', { title: 'Phone', sub: c.live ? '911 on speaker' : '', rows });
}
/** You decide what to tell 911. Nothing here says whether it's right. */
const REPORT = {
  Response: [['Awake and alert', 'They’re awake and alert.'], ['Confused', 'They’re awake but confused.'], ['Responds to voice', 'They only respond to my voice.'], ['Responds to pain', 'They only respond to pain.'], ['Unresponsive', 'They’re unresponsive.']],
  Breathing: [['Normal', 'Their breathing is normal.'], ['Fast', 'Their breathing is fast.'], ['Slow', 'Their breathing is slow.'], ['Shallow', 'Their breathing is shallow.'], ['Not breathing', 'They’re not breathing.']],
  Pulse: [['Normal', 'Their pulse feels normal.'], ['Fast', 'Their pulse is fast.'], ['Slow', 'Their pulse is slow.'], ['Weak', 'Their pulse is weak.'], ['Irregular', 'Their pulse is irregular.'], ['No pulse', 'I can’t find a pulse.']],
  Skin: [['Normal, warm and dry', 'Their skin is a normal colour, warm and dry.'], ['Pale', 'They’re pale.'], ['Pale, cool and damp', 'They’re pale, cool and damp.'], ['Blue around the lips', 'They’re blue around the lips.'], ['Flushed and hot', 'They’re flushed and hot.']],
  Injury: ['Bleeding', 'Heavy bleeding', 'Possible broken bone', 'Swelling or bruising', 'Burn', 'Pain'],
};
const INJURY_LINE = { Bleeding: 'There’s bleeding from', 'Heavy bleeding': 'There’s heavy bleeding from', 'Possible broken bone': 'There may be a broken bone in', 'Swelling or bruising': 'There’s swelling or bruising on', Burn: 'There’s a burn on', Pain: 'They have pain in' };
const PARTS = ['head', 'face', 'neck', 'chest', 'abdomen', 'pelvis', 'back', 'left arm', 'right arm', 'left leg', 'right leg'];
function openReport() {
  const q = S.report, tell = (claim, line) => () => { say(line, 'You'); log('report', `Told 911: ${claim}`, { claim }); S.report = {}; setTimeout(() => disp(rand(['Okay, noted. Anything else?', 'Got it. What else can you tell me?', 'Thanks, I’ve added that.'])), 1300); openReport(); };
  const back = () => { S.report = q.kind ? { topic: 'Injury' } : q.topic ? {} : null; S.report ? openReport() : openPhone(); };
  const o = (title, rows) => show('P', { title, sub: '911 on speaker', back, rows });
  if (!q.topic) return o('Report', Object.keys(REPORT).map((k) => ({ label: k, run: () => { S.report = { topic: k }; openReport(); } })));
  if (q.topic !== 'Injury') return o(q.topic, REPORT[q.topic].map(([l, t]) => ({ label: l, run: tell(`${q.topic}: ${l.toLowerCase()}`, t) })));
  if (!q.kind) return o('Injury', REPORT.Injury.map((k) => ({ label: k, run: () => { S.report = { topic: 'Injury', kind: k }; openReport(); } })));
  o(`${q.kind}: where?`, PARTS.map((w) => ({ label: w[0].toUpperCase() + w.slice(1), run: tell(`${q.kind.toLowerCase()}, ${w}`, `${INJURY_LINE[q.kind]} the ${w}.`) })));
}
const disp = (t) => { say(t, 'Dispatcher'); audio.speak(t, 0.9, '911'); };
function openMove() {
  const m = (label, play, game, fn) => ({ label, run: () => { hidePanels(); near('chest', () => task(label, play, game, 2, fn)); } });
  const pose = (name, p) => { S.pose = name; patient.over = {}; patient.setPose(p); if (S.covered) { S.covered = false; drape(); } log('move', `Moved the patient: ${name}`); };
  const d = player.x >= 0 ? 1 : -1;
  show('M', { title: 'Whole patient', rows: [
    m('Turn into the recovery position', 3, 20, () => pose('recovery position', sidePose(d))),
    m('Roll onto their side', 3, 15, () => pose('on their side', sidePose(d, true))),
    m('Lay flat on their back', 2.4, 12, () => pose('on their back', POSES.supine)),
    m('Prop up, half sitting', 2.6, 15, () => pose('half sitting', POSES.semi)),
  ] });
}
function openNotes() {
  dropHands();
  S.lent = false; hidePanels(); S.panel = 'N'; const el = $('paper'), did = [...new Set(S.events.filter((e) => e.text && e.id !== 'answered').map((e) => e.text))].slice(-9).reverse();
  el.innerHTML = `<header><h2>Notebook</h2><button class="x" id="nc"><kbd>Esc</kbd></button></header>${S.notes.length ? `<ol>${S.notes.map((n) => `<li><b>${ui.esc(n.time)}</b><span>${ui.esc(n.text)}</span></li>`).join('')}</ol>` : '<p>Nothing written yet. Read the time off your watch.</p>'}<form id="nf"><input id="nt" placeholder="Time" aria-label="Time" autocomplete="off" value="${ui.esc(S.draft?.t ?? '')}"><input id="nx" placeholder="What you found or did" aria-label="Note" autocomplete="off" value="${ui.esc(S.draft?.x ?? '')}"><button class="add">Write</button></form>${did.length ? `<p>Fill in from what you’ve done:</p><div class="pick">${did.map((t) => `<button type="button">${ui.esc(t)}</button>`).join('')}</div>` : ''}`;
  el.hidden = false; dock('N'); ui.active = { el, close: hidePanels, keyed: [], typing: true }; freeCursor();
  const keep = () => (S.draft = { t: $('nt').value, x: $('nx').value }); $('nf').oninput = keep; $('nc').onclick = () => hidePanels();
  el.querySelectorAll('.pick button').forEach((b) => (b.onclick = () => { $('nx').value = b.textContent; keep(); $('nt').focus(); }));
  $('nf').onsubmit = (e) => { e.preventDefault(); if (!$('nx').value.trim()) return $('nx').focus(); S.notes.push({ time: $('nt').value.trim() || '--:--', text: $('nx').value.trim(), at: S.t }); S.draft = null; sfx.write(); openNotes(); };
  setTimeout(() => $('nt')?.focus(), 0);
}
function openPractice() {
  const pre = (label, o) => ({ label, on: S.preset === label, run: () => { S.preset = label; resetPatient(o); openPractice(); } });
  const seq = sequence(S.events, { alert: P.loc === 'A' }), sg = signs(P);
  show('K', { title: 'Practice patient', sub: 'testing tool', rows: [
    { text: 'Change the patient to try different things. This panel won’t be in the real game.' },
    pre('Healthy and alert', {}), pre('Bleeding forearm', { wound: 'forearmL' }), pre('Closed fracture, right forearm', { injury: 'forearmR' }), { label: 'Hidden injury, somewhere random', on: S.preset === 'hidden', run: () => { S.preset = 'hidden'; resetPatient(hidden()); openPractice(); } }, pre('Unresponsive, breathing', { base: { loc: 'U', rr: 11 } }), pre('Not breathing, has a pulse', { base: { loc: 'U', rr: 0 }, o2: 82 }), pre('Cardiac arrest', { arrest: true }),
    { label: 'Someone new', run: () => { S.preset = 'Healthy and alert'; resetPatient({ person: nextPerson() }); openPractice(); } },
    { label: 'Randomize pulse and breathing', run: () => { P.base.hr = P.hr = Math.round(52 + Math.random() * 80); if (P.base.rr) P.base.rr = P.rr = Math.round(9 + Math.random() * 20); say('New values set. Count them yourself, then check.'); openPractice(); } },
    { label: S.truth ? 'Hide the true values' : 'Show the true values', run: () => { S.truth = !S.truth; openPractice(); } },
    ...(S.truth ? [{ html: `<div class="kv"><span>Injury</span><b>${P.wound ? 'Bleeding, ' + partName(P.wound) : P.injury ? (P.injury.kind === 'fracture' ? 'Fracture, ' : 'Bruising, ') + partName(P.injury) : 'None'}</b></div><div class="kv"><span>Pulse</span><b>${Math.round(P.hr)} per minute</b></div><div class="kv"><span>Breathing</span><b>${Math.round(P.rr)} per minute</b></div><div class="kv"><span>Response</span><b>${{ A: 'Alert', V: 'Verbal', P: 'Pain', U: 'Unresponsive' }[P.loc]}</b></div><div class="kv"><span>Nail refill</span><b>${sg.capRefill.toFixed(1)} s</b></div><div class="kv"><span>Blood lost</span><b>${Math.round(5000 - P.volume)} mL</b></div>` }] : []),
    { sec: 'Full sequence tracker' },
    ...seq.map((s) => ({ html: `<div class="txt"><b class="${s.done ? 'done' : ''}">${s.name}</b><br>${s.items.map((i) => `<span class="${i.done ? 'done' : 'todo'}">${ui.esc(i.label)}</span>`).join('<br>')}</div>` })),
  ] });
}
function openSettings() {
  const rad = (k, v, label) => ({ label, on: S.set[k] === v, run: () => { S.set[k] = v; apply(); openSettings(); } });
  show('O', { title: 'Settings', rows: [
    { sec: 'When paramedics arrive' }, rad('ems', 'timed', `${S.set.eta} minutes after 911 is called`), rad('ems', 'sequence', 'Only after the full sequence'),
    { text: 'Full sequence means scene, primary and secondary surveys, then ongoing care started. In cardiac arrest, it means CPR and the AED.' },
    { sec: 'Talking' }, rad('talk', 'voice', 'Speak out loud'), rad('talk', 'type', 'Type what you say'), rad('talk', 'list', 'Pick from a list'),
    ...(voice.ai ? [] : [{ text: 'Speaking and typing need Claude, which isn’t available on this page right now. You’ll get the lists.' }]),
    { sec: 'Mouse' }, rad('look', 'free', 'Move the mouse to look around'), rad('look', 'drag', 'Keep the cursor, drag to look around'),
    { sec: 'Graphics' }, rad('quality', 'high', 'High'), rad('quality', 'low', 'Faster, for older laptops'),
    { sec: 'Sound' }, { label: 'People’s voices', note: S.set.speakers ? 'on' : 'off', on: S.set.speakers, run: () => { S.set.speakers = !S.set.speakers; apply(); openSettings(); } },
    { html: `<label class="set"><span>Volume</span><input type="range" id="sv" min="0" max="1" step=".05" value="${S.set.vol}"></label><label class="set"><span>Turning speed</span><input type="range" id="ss" min=".4" max="2" step=".1" value="${S.set.sens}"></label>` },
  ] });
  freeCursor(); $('sv').oninput = (e) => { S.set.vol = +e.target.value; apply(); }; $('ss').oninput = (e) => { S.set.sens = +e.target.value; apply(); };
}
function apply() {
  audio.setVolume(S.set.vol); audio.setVoice(S.set.speakers); const hi = S.set.quality === 'high';
  renderer.setPixelRatio(hi ? Math.min(devicePixelRatio, 2) : 0.8); if (world) world.sun.castShadow = hi; resize(true);
  try { localStorage.setItem('onscene.settings', JSON.stringify(S.set)); } catch {}
}
const HELP = [['W A S D', 'Walk'], ['Mouse', 'Look around (or arrow keys)'], ['1–9', 'Do what’s listed on screen'], ['Click', 'Palpate with your fingers, or go there'], ['T', 'Talk. Press again when you’re done, or just pause'], ['P', 'Call 911, then press again to talk to them'], ['H', 'Run your hands over the body'], ['G', 'Look at your hands or gloves'], ['C', 'Kneel or stand'], ['F', 'Hold to speed up time'], ['Esc', 'Back, close, let go or put away']];
const helpHTML = () => HELP.map(([k, t]) => `<li><span>${/^W A/.test(k) ? k.split(' ').map((x) => `<kbd>${x}</kbd>`).join('') : `<kbd>${k}</kbd>`}</span><span>${t}</span></li>`).join('');
const DOCK = [['H', 'Hands on'], ['G', 'Check hands'], ['B', 'Bag'], ['T', 'Talk'], ['P', 'Call 911'], ['X', 'Hang up'], ['N', 'Notebook'], ['M', 'Move them'], ['Esc', 'Menu']];
/** The bottom bar shows only what you can do right now. */
function dock(on) {
  const open = on || !$('menu').hidden, keep = S.holds.length ? (free() ? 'GBTPN' : 'TPN') : 'HGBTPNM' + (open ? '' : 'Esc'), live = S.call?.live && talkMode() !== 'list';
  ui.dock(DOCK.filter(([k]) => keep.includes(k) || (k === 'X' && live)).map(([k, t]) => [k, k === 'P' && S.call?.live ? 'Talk to 911' : t]), on);
}
const OPEN = { B: openBag, T: openTalk, P: openPhone, N: openNotes, M: openMove, K: openPractice, O: openSettings };
function show(id, o) {
  if ($('paper').hidden === false) $('paper').hidden = true; closeMenu(); S.panel = id; dock(id);
  const top = $('side').scrollTop, same = $('side').dataset.id === id; const p = ui.list($('side'), { ...o, close: () => hidePanels() }); $('side').dataset.id = id; if (same) $('side').scrollTop = top; return p;
}
function hidePanels(keepSel) { ui.hide($('side')); $('side').dataset.id = ''; $('paper').hidden = true; ui.active = null; S.panel = null; if (!keepSel) closeMenu(); dock(); canvas.focus({ preventScroll: true }); if (S.lent) lookFreely(); }

const SITES = ['upperArm', 'forearm', 'thigh', 'shin'].flatMap((k) => [k + 'L', k + 'R']);
function hidden() {
  const k = rand(['wound', 'fracture', 'bruise']), o = { base: { loc: Math.random() < 0.6 ? 'A' : rand(['V', 'P', 'U']) }, person: nextPerson() };
  if (k === 'wound') return { ...o, wound: rand([...SITES, 'back', 'abdomen', 'chest']), rate: 90 + Math.random() * 160 };
  return { ...o, kind: k, injury: rand(k === 'fracture' ? SITES : [...SITES, 'chest', 'abdomen', 'back']) };
}
function resetPatient(o) {
  hush(); S.chat = []; [...S.holds].forEach(endHold); S.task = null; S.feel = S.felt = null; hover = null; S.blood = [0, 0];
  P = createPatient({ base: o.base }); if (o.o2) P.o2 = o.o2;
if (o.arrest) { P.arrest = true; P.loc = 'U'; P.o2 = 90; }
  S.covered = false; drape(); S.pads = []; S.splints = {}; S.slings = {}; S.maskOn = false; S.item = null; S.exposed = {}; S.events = S.events.filter((e) => ['scan', 'gloves', '911'].includes(e.id));
  { const person = o.person ?? patient.person; patient.dispose(); patient = new Human({ person, pose: 'supine' }); scene.add(patient.group); }
  if (o.wound) { P.wound = { region: o.wound, rate: o.rate ?? 230, spread: 0.16, pooled: 0, pt: patient.surface(o.wound) }; patient.setWound(P.wound.pt); }
  if (o.injury) { P.injury = { region: o.injury, kind: o.kind ?? 'fracture', pt: patient.surface(o.injury) }; patient.setInjury({ ...P.injury.pt, kind: P.injury.kind }); }
  S.pose = 'supine'; S.bag = Object.fromEntries(ITEMS.map((i) => [i.id, i.qty]));
  for (const p of props) if (['jacket', 'boards', 'bottle'].includes(p.id)) { p.group.visible = true; } const j = props.find((p) => p.id === 'jacket'); j.group.position.set(-2.55, 0.47, -2.2);
  if (S.aed) { S.aed.state = 'idle'; } drawHolds();
}

/* ================= paramedics ================= */
function tickEMS() {
  if (S.ems || S.ended) return;
  const go = S.set.ems === 'timed' ? S.call?.sent && S.t - S.call.sent > S.set.eta * 60 : readyForEMS(S.events, { alert: P.loc === 'A', arrest: P.arrest || P.shocks > 0 });
  if (!go) return;
  S.ems = { at: S.t }; S.fast = false;
  medics = [0, 1].map((i) => { const h = new Human({ person: nextPerson('medic'), pos: [0.5 + i * 0.9, 0, -13 - i * 0.7] }); scene.add(h.group); return { h, to: new V3(1.35 - i * 2.9, 0, -1.5), walkT: i, id: 'm' + i }; });
  const b = trolleyBag(); medics[0].h.group.add(b); b.position.set(-0.36, 0.42, 0.05); b.scale.setScalar(0.8);
}
function tickMedics(dt) {
  medics.forEach((m, i) => {
    const d = m.to.clone().sub(m.h.pos), l = d.length();
    if (l > 0.06) { d.normalize(); m.h.pos.addScaledVector(d, Math.min(l, dt * 1.7)); turn(m.h, Math.atan2(d.x, d.z), dt); m.walkT += dt * 7; gait(m.h, m.walkT, 0.45); } else {
      if (!m.at) { m.at = true; m.h.over = {}; if (i === 0) { say('Hi, we’re with paramedic services. What have you got?', 'Paramedic'); audio.speak('Hi, we’re with paramedic services. What have you got?', 0.9, 'medic'); setTimeout(openEnd, 1800); } }
      turn(m.h, Math.atan2(-m.h.pos.x, -m.h.pos.z), dt);
    } m.h.update(dt);
  });
}
function openEnd() {
  S.ended = true;
  show('END', { title: 'Paramedics are here', rows: [
    { text: 'Handover isn’t built yet. This is everything the game recorded, which will become your debrief.' },
    { html: `<div class="txt">${S.events.filter((e) => e.text && e.id !== 'answered').map((e) => `${ui.timeS(e.t)}  ${ui.esc(e.text)}`).join('<br>') || 'Nothing yet.'}</div>` },
    { label: 'Send them away and keep practising', run: away },
  ] });
  freeCursor(); ui.active.close = away; $('side').querySelector('[data-a=close]').onclick = (e) => { e.stopPropagation(); away(); };
}
function away() {
  medics.forEach((m) => m.h.dispose()); medics = []; S.ems = null; S.ended = false; S.call = null; S.chat = []; S.events = []; hidePanels();
}

/* ================= input ================= */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick() {
  camera.updateMatrixWorld();
  ndc.set((mouse.x / innerWidth) * 2 - 1, -(mouse.y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hits = [...ray.intersectObjects(patient.proxies, false).filter((h) => !flat() || h.object.userData.region !== 'back'), ...npcs.flatMap((n) => ray.intersectObjects(n.h.proxies, false).map((h) => ({ ...h, npc: n }))), ...ray.intersectObjects(props.filter((p) => p.group.visible).map((p) => p.group), true)].sort((a, b) => a.distance - b.distance);
  let h = hits[0];
  if (!h && player.kneel && !getHold('hands')) for (let i = 0; i < 16 && !h; i++) { // a near miss still counts, so hands and feet aren't fiddly
    const d = i < 8 ? 26 : 52, t = (i % 8) * Math.PI / 4; ray.setFromCamera(new THREE.Vector2(((mouse.x + Math.cos(t) * d) / innerWidth) * 2 - 1, -((mouse.y + Math.sin(t) * d) / innerHeight) * 2 + 1), camera);
    h = ray.intersectObjects(patient.proxies, false).filter((x) => !flat() || x.object.userData.region !== 'back')[0];
  }
  if (!h) return null;
  if (h.npc) return { type: 'npc', npc: h.npc, name: nName(h.npc) };
  if (h.object.userData.region) return { type: 'region', point: h.point, region: h.object.userData.region, name: REGION_NAME[h.object.userData.region] };
  return { type: 'prop', prop: h.object.userData.prop, name: h.object.userData.prop.name };
}
function interact(h) {
  if (S.task) return; if (h && S.intro) { S.intro = 0; drawHolds(); }
  { const m = getHold('hands'); if (m && (!h || h.type === 'region')) return m.touch && palpate(m.touch.region, m.touch.p); }
  if (!h) { // click the ground to walk there
    if (!$('menu').hidden) return closeMenu();
    if (looking()) return; const g = new V3(); if (ray.ray.intersectPlane(new THREE.Plane(new V3(0, 1, 0), 0), g) && g.length() < 9 && !busyHolds().length) { walk = { x: g.x, z: g.z }; focus = null; player.kneel = false; } return;
  }
  if (h.type === 'region') { const p = h.point.clone(); return player.kneel ? near(h.region, () => palpate(h.region, p), p) : near(h.region, () => {}); }
  if (h.type === 'npc') { S.talkTo = h.npc.id; return talkMode() === 'list' ? openTalk() : talk('people'); }
  if (h.prop.id === 'bag') return openBag();
  if (h.prop.id === 'aed') return reachable(h.prop.group.position, 2.2) ? openAED() : approach(h.prop.group.position, () => { player.kneel = true; openAED(); }, 0.7);
  const get = () => { S.item = h.prop.id; h.prop.group.visible = false; drawHolds(); };
  if (reachable(h.prop.group.position, 1.6)) get(); else approach(h.prop.group.position, get, 0.8);
}
function putAway() { if (!S.item) return; const p = props.find((x) => x.id === S.item); if (p) p.group.visible = true; S.item = null; drawHolds(); }
/** Esc undoes the latest thing: go back or close a list, stop, let go, put away. With nothing left, it opens the menu. */
let escAt = 0, escBy = '';
function escape(by = 'key') {
  const now = performance.now(), twice = by !== escBy && now - escAt < 300; escAt = now; escBy = by; if (twice) return; // one press can arrive both as a key and as the cursor coming back
  if (hush()) return; const p = ui.active; if (p) return (p.back ?? p.close)();
  if (S.task) { S.task = null; ui.task(null); return say('You stop.'); }
  const h = S.holds.at(-1); if (h && !h.locked && !(S.item && S.itemSeq > h.seq)) return endHold(h);
  if (S.item) return putAway(); openPause();
}
function openPause() {
  V.quiet();
  show('Esc', { title: 'Paused', rows: [
    { label: 'Keep going', run: () => hidePanels() },
    { label: 'Practice patient', note: 'K', run: openPractice }, { label: 'Settings', note: 'O', run: openSettings },
    { sec: 'Keys' }, { html: `<ul class="keys">${helpHTML()}</ul>` },
  ] }); freeCursor();
}
const paused = () => S.panel === 'Esc' || S.panel === 'O';
function holdKey(k, d) {
  const want = S.holds.findLast((h) => h.key && h.keys?.some((x) => x[0] === k));
  if (want) { if (d) { want.used = (want.used ?? 0) + 1; ui.learned(want); } want.key(d, k); return true; } return false;
}
function command(k) {
  if (k === 'H') return getHold('hands') ? dropHands() : S.task ? null : startHands();
  if (k === 'G') return palms();
  if (k === 'C') { player.kneel = !player.kneel; walk = null; return; }
  if (k === 'Esc') return openPause(); if (k === 'E') return interact(hover);
  if (k === 'X' && S.call?.live) return hangUp();
  if (talkMode() !== 'list' && !S.panel && !S.task) { if (k === 'T') return talk('people'); if (k === 'P') return S.call?.live ? talk('911') : dial(); }
  if (OPEN[k]) return S.panel === k ? hidePanels() : S.task ? null : OPEN[k]();
}
addEventListener('keydown', (e) => {
  if (!S.running) { if (e.key === 'Enter' && !$('go').disabled) { e.preventDefault(); begin(); } return; }
  const typing = /INPUT/.test(e.target.tagName) && e.target.type !== 'range';
  if (typing) { if (e.key === 'Escape') { e.preventDefault(); escape(); } return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.length === 1 ? (e.key === ' ' ? 'Space' : e.key.toUpperCase()) : e.key;
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace', "'", '/'].includes(k)) e.preventDefault();
  if (k === 'F') { S.fast = true; return; }
  if (['Space', 'R', 'U', 'Enter'].includes(k)) { if (!e.repeat && holdKey(k, true)) { e.preventDefault(); return; } if (k === 'Space') return; }
  if (e.repeat) return;
  if (k === 'Escape') { e.preventDefault(); return escape(); }
  if (S.soft) lookFreely();
  if (ui.key(k)) return e.preventDefault();
  if (/^[1-9]$/.test(k) && !ui.active) return pickOption(+k - 1);
  if ('WASD'.includes(k) || k.startsWith('Arrow')) { keys.add(k); if (k !== 'ArrowLeft' || k !== 'ArrowRight') walk = null; return; }
  if (k === 'T' || k === 'P') e.preventDefault(); // don't type the letter into the box it opens
  command(k);
});
addEventListener('keyup', (e) => { const k = e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : e.key; keys.delete(k); if (mic.on?.ready && !mic.on.typed && k === (mic.on.kind === '911' ? 'P' : 'T') && performance.now() - mic.on.down > 700) V.finish(); if (k === 'F') S.fast = false; if (k === 'Space' && S.running) holdKey(k, false); });
addEventListener('blur', () => { keys.clear(); S.fast = false; holdKey('Space', false); });
/* Mouse look: the cursor is hidden and the mouse turns your head. If the browser refuses, dragging still works. */
const locked = () => document.pointerLockElement === canvas;
/** After Esc the browser won't hide the cursor again for a moment. "Soft" look covers the gap: hidden by us, and still turning your head. */
const looking = () => locked() || S.soft;
function soft(on) { S.soft = on; document.body.classList.toggle('soft', on); if (on) { mouse.x = innerWidth / 2; mouse.y = innerHeight / 2; } }
let releasing = false, refused = 0, ever = false; const deny = () => { if (!ever) { refused++; soft(false); } };
function lookFreely() {
  S.lent = false; if (S.set.look !== 'free' || !S.running || locked() || refused > 1) return; soft(true);
  try { canvas.requestPointerLock()?.catch?.(deny); } catch { deny(); }
}
/** Lend the cursor back while a panel needs typing or dragging. */
function freeCursor() { soft(false); if (locked()) { releasing = true; document.exitPointerLock(); } if (S.set.look === 'free') S.lent = true; }
document.addEventListener('pointerlockerror', deny);
document.addEventListener('pointerlockchange', () => {
  keys.clear(); if (locked()) { ever = true; releasing = false; soft(false); if (S.lent) return freeCursor(); drag = null; mouse.x = innerWidth / 2; mouse.y = innerHeight / 2; return; }
  const esc = !releasing; releasing = false; holdKey('Space', false); if (!esc || !S.running) return; // otherwise the player pressed Esc
  if (!document.hasFocus()) return; soft(true); escape('lock'); if (S.soft) setTimeout(() => S.soft && lookFreely(), 1400);
});
let clicking = false, entering = false;
document.documentElement.addEventListener('mouseleave', () => soft(false));
document.addEventListener('mousemove', (e) => {
  if (!looking() || Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
  if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) focus = null;
  const k = 0.0021 * S.set.sens * (camera.fov / 62); player.yaw -= e.movementX * k; player.pitch = Math.max(-1.45, Math.min(1.1, player.pitch - e.movementY * k));
});
document.addEventListener('mousedown', (e) => {
  if (entering) { entering = false; return; } if (!looking() || !S.running) return; e.preventDefault(); if (S.soft) lookFreely();
  if (e.button === 2) return ui.active || S.holds.length || S.item || S.task ? escape() : undefined;
  if (e.button !== 0 || ui.choose()) return;
  if (holdKey('Space', true)) { clicking = true; return; }
  hover = pick(); interact(hover);
});
document.addEventListener('mouseup', () => { if (clicking) { clicking = false; holdKey('Space', false); } });
addEventListener('wheel', (e) => { if (looking() && Math.abs(e.deltaY) > 3 && performance.now() - (S.wheelAt ?? 0) > 55) { S.wheelAt = performance.now(); ui.scroll(Math.sign(e.deltaY)); } }, { passive: true });
let drag = null, pressing = false;
addEventListener('pointerdown', () => (pressing = true), true); addEventListener('pointerup', () => setTimeout(() => (pressing = false), 60), true);
canvas.addEventListener('pointerdown', (e) => { if (looking()) return; if (S.set.look === 'free' && S.running && refused < 2) { entering = true; if (ui.active) hidePanels(); return lookFreely(); } drag = { x: e.clientX, y: e.clientY, moved: false }; canvas.setPointerCapture(e.pointerId); canvas.focus({ preventScroll: true }); });
canvas.addEventListener('pointermove', (e) => {
  if (looking()) return; mouse.x = e.clientX; mouse.y = e.clientY; if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 5) return;
  drag.moved = true; drag.x = e.clientX; drag.y = e.clientY; focus = null; canvas.classList.add('turn');
  player.yaw += dx * 0.0042 * S.set.sens; player.pitch = Math.max(-1.45, Math.min(1.1, player.pitch + dy * 0.0036 * S.set.sens));
});
canvas.addEventListener('pointerup', () => { if (drag && !drag.moved && S.running) { hover = pick(); interact(hover); } drag = null; canvas.classList.remove('turn'); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
$('dock').onclick = (e) => { const b = e.target.closest('button'); if (b) command(b.dataset.k); };
$('holds').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; if (b.dataset.n) { opt = null; return pickOption(+b.dataset.n); }
  if (k === 'Esc') return escape(); if (k === '7') return act('item'); if (k === 'Space' || k === 'R' || k === 'U' || k === 'Enter') holdKey(k, true); if (k === 'Space') addEventListener('pointerup', () => holdKey(k, false), { once: true });
});

/* ================= loop ================= */
function movePlayer(dt) {
  const f = (keys.has('W') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('S') || keys.has('ArrowDown') ? 1 : 0), s = (keys.has('D') ? 1 : 0) - (keys.has('A') ? 1 : 0), tr = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0);
  if (tr) { player.yaw += tr * dt * 1.7 * S.set.sens; focus = null; }
  let vx = 0, vz = 0; const busy = S.task || busyHolds().length, sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
  if ((f || s) && !S.task) {
    if (busyHolds().some((h) => !LIGHT.includes(h.id))) { if (!movePlayer.warned) { claim(2); movePlayer.warned = true; } } else { S.holds.filter((h) => LIGHT.includes(h.id)).forEach(endHold); const l = Math.hypot(f, s), sp = player.kneel ? 0.75 : 1.9; vx = ((-sy * f + cy * s) / l) * sp; vz = ((-cy * f - sy * s) / l) * sp; if (S.sel) closeMenu(); focus = null; }
  } else movePlayer.warned = false;
  if (walk && !busy) {
    const dx = walk.x - player.x, dz = walk.z - player.z, l = Math.hypot(dx, dz);
    if (l < 0.07) { const t = walk.then; walk = null; t?.(); } else { const sp = Math.min(2.6, l * 5 + 0.3); vx = (dx / l) * sp; vz = (dz / l) * sp; walk.life = (walk.life ?? 0) + dt; if (walk.life > 6) { const t = walk.then; walk = null; t?.(); } }
  } else if (busy) walk = walk && busy ? null : walk;
  player.vx += (vx - player.vx) * Math.min(1, dt * 11); player.vz += (vz - player.vz) * Math.min(1, dt * 11);
  let x = player.x + player.vx * dt, z = player.z + player.vz * dt;
  const hw = 0.5, z0 = -1.12, z1 = 1.12; if (Math.abs(x) < hw && z > z0 && z < z1) { if (Math.abs(player.x) >= hw) x = Math.sign(player.x) * hw; else z = player.z <= z0 + 0.05 ? z0 : player.z >= z1 - 0.05 ? z1 : ((x = Math.sign(player.x || 1) * hw), z); if (walk) z += Math.sign(walk.z - z) * dt * 1.5; }
  const rr = Math.hypot(x, z); if (rr > 9) { x *= 9 / rr; z *= 9 / rr; }
  const v = Math.hypot(player.vx, player.vz); if (v > 0.4 && !player.kneel) { const b = player.bob; player.bob += dt * v * 4.4; if (Math.floor(b / Math.PI) !== Math.floor(player.bob / Math.PI)) sfx.step(); }
  player.x = x; player.z = z; if (player.kneel && v > 0.4 && (Math.abs(x) > 1.6 || Math.abs(z) > 2)) player.kneel = false; // you get up as you walk off
  player.eye += ((player.kneel ? 0.94 : 1.62) - player.eye) * Math.min(1, dt * 6);
  if (focus) {
    const p = focus(), ln = player.kneel ? 0.13 : 0, ex = p.x - player.x + sy * ln, ez = p.z - player.z + cy * ln, ty = Math.atan2(-ex, -ez), tp = Math.atan2(p.y - player.eye, Math.hypot(ex, ez)) - fov * 0.0007, k = Math.min(1, dt * 5.5);
    player.yaw += (((ty - player.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k; player.pitch += (tp - player.pitch) * k;
  }
  yawSeen.add(Math.round((((player.yaw % 6.283) + 6.283) % 6.283) / 0.6)); if (yawSeen.size >= 7 && !S.events.some((e) => e.id === 'scan')) log('scan', 'Looked around the scene');
  const lean = player.kneel ? 0.13 : 0, tf = zoom && S.t < zoom.until ? zoom.f : 62; if (zoom && S.t >= zoom.until) zoom = null; fov += (tf - fov) * Math.min(1, dt * 7); if (Math.abs(camera.fov - fov) > 0.02) { camera.fov = fov; camera.updateProjectionMatrix(); }
  camera.position.set(player.x - sy * lean, player.eye + Math.sin(player.bob) * 0.012 * Math.min(1, v), player.z - cy * lean); camera.rotation.set(player.pitch, player.yaw, 0);
}
function placeHands(dt) {
  const want = [];
  for (const h of S.holds) if (h.place) want.push(...h.place());
  if (S.task && S.task.hands && !want.length) { const r = S.sel; if (r) { const p = regionPos(r), w = Math.sin(performance.now() / 130) * 0.02; want.push({ p: p.clone().add(new V3(0, 0, -0.075 - w)) }, { p: p.clone().add(new V3(0, 0, 0.075 + w)) }); } }
  else if (flashT > 0 && flashR && !want.length) want.push({ p: regionPos(flashR) });
  const right = new V3(Math.cos(player.yaw), 0, -Math.sin(player.yaw)), m = getHold('hands'), F = S.feel, on = F ?? m?.touch, under = F?.kind === 'under', rest = getHold('pulse');
  if (F) for (const x of F.pts) { // pressing down twice, or reaching beneath
    const back = new V3(player.x - x.p.x, 0, player.z - x.p.z).normalize(), dip = under ? 0 : -0.014 * Math.sin((Math.PI * 2 * F.t) / F.dur) ** 2, both = !under && F.pts.length < 2 && free() > 1 && /upperLeg|lowerLeg|ruq|luq|rlq|llq|topHead/.test(F.id);
    for (const o of both ? [-0.05, 0.05] : [0]) want.push({ p: x.p.clone().addScaledVector(right, o).addScaledVector(back, under ? 0.02 : 0).setY(under ? 0.035 : x.p.y + dip), flat: under, hug: true });
  } else if (on) for (const x of free() < 2 || patient.regionRadius(on.region) < 0.066 ? [0] : [-0.062, 0.062]) want.push({ p: on.p.clone().addScaledVector(right, x), hug: true });
  const showing = (m && !on) || getHold('palms'); warmth(on && !under ? (F ? { region: F.region, p: F.pts[0].p } : on) : rest?.hands ? rest : null, dt);
  if (/mouth|pupils/.test(getHold('look')?.what)) want.length = 0; // keep your hands out of a close view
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
function spotUnderDot(ms) {
  if (hover?.type !== 'region' || !player.kneel || S.task) return (seen = null);
  if (!seen || ms - seenAt > 90) { seenAt = ms; seen = locate(hover.region, hover.point); }
  hover.name = spotName(seen.id, seen.side); return seen;
}
const regionRadius = (r) => r ? patient.regionRadius(r) : null;
/** Temperature under your fingers: a soft warm or cool wash, on bare skin only. */
function warmth(on, dt) {
  const show = on && bare(on.region) && !P.dressings[on.region]?.wrap;
  if (show) { wash.position.copy(on.p); wash.position.y += 0.02; wash.material.color.set(signs(P).cool ? '#4f9dff' : '#ff9a45'); }
  wash.material.opacity += ((show ? 0.42 : 0) - wash.material.opacity) * Math.min(1, dt * 5);
}
let bPhase = 0, lastSound = 0, envCpr = 0;
function simulate(gdt, dt) {
  const pr = getHold('pressure'), helper = helperHas('press'), cpr = getHold('cpr');
  const env = { pressure: P.wound && ((pr && pr.region === P.wound.region) || helper?.job.region === P.wound.region) ? (P.dressings[P.wound.region]?.pad ? 0.95 : 0.8) : 0, cpr: cpr ? cpr.q : 0, breaths: S.breaths ?? 0 }; S.breaths = 0;
  for (let left = gdt; left > 0; left -= 1) { step(P, Math.min(1, left), env); env.breaths = 0; }
  const s = signs(P); patient.setSigns({ pale: s.pale, cyan: s.cyan, wet: s.wet });
  if (P.wound) {
    const w = P.wound, d = P.dressings[w.region]; patient.woundR = 0.018 + 0.036 * w.spread; if (d?.pad) patient.soak = Math.min(0.075, (patient.soak || 0.004) + (w.flow * gdt) / 400000);
    w.pooled += Math.max(0, w.flow * gdt) / 60; const at = patient.surfaceWorld(w.pt), k = 0.013 * Math.sqrt(Math.max(0, w.pooled - 25)); pool.visible = k > 0.01; if (S.poolFor !== w) { S.poolFor = w; pool.position.set(at.x, 0.006, at.z); } pool.scale.set(k, 1, k);
  } else pool.visible = false;
  if (P.rr > 0) { const b = bPhase; bPhase += (P.rr / 60) * gdt; if (Math.floor(b) !== Math.floor(bPhase) && getHold('watch')) sfx.breathe(P.depth); }
  const cyc = bPhase % 1, wave = P.rr > 0 ? Math.pow(Math.sin(Math.PI * Math.min(1, cyc < 0.42 ? cyc / 0.84 : 0.5 + (cyc - 0.42) / 0.7)), 1.3) : 0; breathV = Math.max(0, breathV - dt * 1.1);
  patient.breath = wave * P.depth * 1.05 + Math.sin(Math.min(1, breathV) * Math.PI) * 1.5;
  patient.lidTarget = (patient.lidHold ?? 0) > S.t ? 0 : P.loc === 'A' ? 0 : P.loc === 'V' ? 0.8 : 1;
  patient.pupil = s.pupils; patient.mouthOpen = S.t < (S.mouthUntil ?? 0) ? 1 : 0;
  jolt = Math.max(0, jolt - dt * 4); patient.pos.y = jolt * 0.03;
}
let last = 0, sec = 0;
function frame(ms) {
  requestAnimationFrame(frame); if (manual) return;
  let left = Math.min(0.6, (ms - last) / 1000 || 0.016); adapt((ms - last) / 1000); last = ms; // small steps, so the clock stays real-time on a slow laptop
  for (; left > 0.001; left -= 0.05) tick(Math.min(0.05, left), ms); renderer.render(scene, camera);
}
let manual = false, slow = 0;
/** Quietly lower the sharpness if the laptop can't keep up. */
function adapt(d) {
  if (!S.running || document.hidden || d > 0.5) return;
  slow = Math.max(0, slow + (d > 0.034 ? d : -d)); if (slow < 4 || renderer.getPixelRatio() <= 0.7) return;
  slow = 0; renderer.setPixelRatio(Math.max(0.7, renderer.getPixelRatio() * 0.8)); resize();
}
function tick(dt, ms) {
  let rate = 1; const T = S.task;
  if (T) { rate = T.game / T.play; T.f = Math.min(1, T.f + dt / T.play); T.on?.(T.f); ui.task(T); if (T.f >= 1) { S.task = null; ui.task(null); T.done(); drawHolds(); } } else if (S.fast) rate = 20;
  $('fast').hidden = !(S.fast && !T); const gdt = S.running && !paused() ? dt * rate : 0; S.t += gdt;
  if (S.running) { movePlayer(dt); if (!T) for (const h of [...S.holds]) { h.t += gdt; h.update?.(h.id === 'cpr' || h.id === 'tie' || h.id === 'cap' ? dt : gdt); } } else { const a = ms / 9000; camera.position.set(Math.cos(a * 0.35 + 0.7) * 3.4, 1.55, Math.sin(a * 0.35 + 0.7) * 3.4); camera.lookAt(0.2, 0.25, -0.1); }
  simulate(gdt, dt); patient.update(dt); patient.group.updateMatrixWorld(true);
  npcs.forEach((n) => { tickNPC(n, S.fast ? Math.min(0.3, dt * 6) : T ? Math.min(0.3, dt * Math.min(6, rate)) : dt); n.h.update(dt); }); tickMedics(dt);
  world.tick(ms / 1000); flashT = Math.max(0, flashT - dt); tickFeel(dt); drawClose(dt); if (S.running) placeHands(dt);
  const lid = bagProp.group.userData.lid; lid.rotation.x += ((S.panel === 'B' ? -1.9 : 0) - lid.rotation.x) * Math.min(1, dt * 7);
  if (S.running) {
    hover = drag?.moved || T ? null : pick(); const by = getHold('hands'); const plain = by || (zoom && S.t < zoom.until) || S.feel, sp = spotUnderDot(ms), lit = sp && !plain && !SPOTS[sp.id].limb; patient.setSpotGlow(lit ? SPOTS[sp.id].at ?? sp.rest : null, /head|face|neck/.test(sp?.region) ? 0.032 : 0.055, lit && (!SPOTS[sp.id].pair && !SPOTS[sp.id].at || free() < 2) ? (sp.side === 'L' ? 1 : -1) : 0); patient.setRegionGlow(plain || lit ? null : hover?.region, !plain && S.sel && (T || !$('menu').hidden) ? S.sel : null); canvas.classList.toggle('hot', !!hover && !by); canvas.classList.toggle('touch', !!by?.touch);
    const lk = looking(), over = lk || document.elementFromPoint?.(mouse.x, mouse.y) === canvas; $('dot').hidden = !lk || !!by?.touch || !!T; $('dot').classList.toggle('on', !!hover); $('free').hidden = lk || S.set.look !== 'free' || refused > 1 || !!ui.active; tickOptions(over ? hover : null, dt);
    ui.watch(S.t); placeMenu(); if (S.t - sec > 0.5) { sec = S.t; tickAED(); tickEMS(); if (S.panel === 'K' && !S.fast && !pressing) { const y = $('side').scrollTop; openPractice(); $('side').scrollTop = y; } }
  }
}
function resize(force) { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize);

function begin() { S.running = true; S.intro = 1; $('start').hidden = true; $('hud').hidden = false; audio.start(); audio.setVolume(S.set.vol); drawHolds(); canvas.focus(); lookFreely(); }
/** The start screen offers voice as soon as the page is known to have it. */
function offerVoice() {
  const el = $('von'); dock(S.panel); $('vtext').hidden = !voice.ai; el.hidden = !voice.ai || (voice.allowed && !!voice.mic) || S.running; if (el.hidden) return;
  el.querySelector('span').textContent = voice.mic ? 'Turn on the microphone' : 'Turn on spoken replies';
}
$('von').onclick = async () => {
  const el = $('von'); el.disabled = true; $('vtext').textContent = 'Answer the questions your browser asks…';
  try { await V.permit(); $('vtext').textContent = !voice.ai ? 'Claude wasn’t allowed, so you’ll pick what to say from lists.' : voice.mic ? 'Ready. In the scene, press T and speak.' : 'No microphone here, so you’ll type what you say. Press T in the scene.'; el.hidden = true; } catch { $('vtext').textContent = 'That didn’t work just now. Try again, or carry on without it.'; }
  el.disabled = false;
};
V.init(offerVoice);
$('go').onclick = begin; $('go').disabled = true; $('keys').innerHTML = helpHTML(); ui.init();
try { Object.assign(S.set, JSON.parse(localStorage.getItem('onscene.settings') ?? '{}')); } catch {}
setTimeout(async () => {
  try { await load(); } catch (e) { $('load').textContent = 'The people or the park didn’t load. Check your connection, then refresh the page.'; return console.error(e); }
  try { build(); apply(); $('go').disabled = false; $('load').textContent = 'Best on a laptop with a mouse or trackpad. Nothing here replaces real training.'; requestAnimationFrame(frame); }
  catch (e) { $('load').textContent = 'This browser couldn’t start 3D graphics. Try turning on hardware acceleration, or use Chrome or Edge.'; console.error(e); }
}, 60);
if (location.hash === '#test') window.__on = { camera, pick, loadLook, voice, mic,  S, player, get P() { return P; }, get patient() { return patient; }, get npcs() { return npcs; }, info: () => ({ ...renderer.info.memory, ...renderer.info.render }), near, act, palpate, locate, spotName, contact, bodyRows, nextOptions, useItem, command, resetPatient, step: (s) => (S.t += s), set zoom(z) { zoom = z; }, manual(v) { manual = v; }, run(secs) { for (let t = 0; t < secs; t += 0.04) tick(0.04, (last += 40)); }, draw() { renderer.render(scene, camera); }, hold: (id) => getHold(id), get medics() { return medics; } };
