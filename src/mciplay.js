// Playing a call with several casualties. The game always works on the patient at the centre of the world, so whoever you go to becomes that patient and everything else slides across.
import * as THREE from 'three';
import { after } from './clock.js';
import { POSES } from './body.js';
import { step, signs } from './sim.js';
import { start, childTriage, TAG, ORDER, markMCI } from './mci.js';
import { box, std, mesh, canvasTex } from './park.js';

const V3 = THREE.Vector3, COLOR = { green: '#1f8a3f', yellow: '#e2b21c', red: '#c8261c', black: '#17191b' };
const KEEP = ['pose', 'exposed', 'splints', 'slings', 'maskOn', 'covered', 'pads', 'padAt', 'lifted', 'oxi', 'prep', 'rolled', 'opa', 'npa', 'collar', 'binderAt', 'bandTimes', 'face', 'fluidKind', 'mouthUntil', 'touch', 'touchSet'];
/** A card on a loop of string. */
function card(tag) {
  const t = canvasTex(128, 192, (g, w, h) => { g.fillStyle = '#f4f1e6'; g.fillRect(0, 0, w, h); g.fillStyle = COLOR[tag]; g.fillRect(0, h * 0.42, w, h * 0.58); g.fillStyle = tag === 'yellow' ? '#1b1b1b' : '#fff'; g.font = '700 25px Arial'; g.textAlign = 'center'; g.fillText(TAG[tag][0].toUpperCase().slice(0, 9), w / 2, h * 0.76); g.fillStyle = '#17191b'; g.font = '700 26px Arial'; g.fillText('TRIAGE', w / 2, h * 0.27); });
  const m = std('#ffffff', { map: t, roughness: 0.7, side: THREE.DoubleSide }), g = new THREE.Group(), c = mesh(box(0.085, 0.004, 0.125, 0.002), [m, m, m, m, m, m][0], 0, 0.02, 0); g.add(c); return g;
}
const CRIES = ['Help! Somebody help me!', 'Over here! Please!', 'It hurts! Oh God, it hurts!', 'Is anybody coming?'];
const cries = (c) => c.P.loc === 'A' && !c.P.arrest && c.P.o2 > 80 && c.sit.cat !== 'red';

export function createMCI(G) {
  const S = G.S; let list = [], pin = null, at = 0, calls = 0, spoke = 0, cried = 0, turn_ = 0, mine = null;
  const on = () => list.length > 0, cur = () => list[at], who = (c) => `the person in the ${c.h.person.short.toLowerCase()}`;
  const save = (c) => { for (const k of KEEP) c.keep[k] = S[k]; c.blanket = G.blanket; };
  const unlit = (c) => { c.h.setSpotGlow(null); c.h.setRegionGlow(null, null); };
  const load = (c) => { for (const k of KEEP) S[k] = c.keep[k]; G.blanket = c.blanket ?? null; };

  /** Put everyone in place. The first is already there as the ordinary patient. */
  async function begin(sit) {
    end(); const all = sit.casualties; list = [{ sit: { ...all[0], casualties: undefined }, h: G.patient, P: G.P, keep: {} }]; list[0].blood = mine = G.blood; firstTouches(list[0]); save(list[0]);
    const spots = places(all.length - 1);
    for (let i = 1; i < all.length; i++) { const s = all[i], person = await G.dressed(s); S.sit = s; G.build({ ...s, person }); const c = { sit: s, h: G.patient, P: G.P, keep: {} }; c.blood = s.wound ? G.newBlood() : null; if (c.blood) G.blood = c.blood; firstTouches(c); save(c); const p = spots[i - 1]; c.h.pos.set(p.x, G.world.height(p.x, p.z), p.z); c.h.yaw = ((i * 2.4) % 1.3) - 0.65; c.h.update(0.01); list.push(c); }
    at = 0; G.blood = mine; G.use(list[0].h, list[0].P); S.sit = list[0].sit; load(list[0]); list.forEach(unlit); clearOf(); G.redraw();
  }
  function firstTouches(c) { if (c.sit.tongue) c.P.tongue = true; if (c.sit.breathless) c.P.breathless = true; c.P.plan = []; c.beat = Math.random() * 3; c.h.setSigns(signs(c.P)); }
  /** Clear ground around the first casualty, close enough to see and far enough to have to walk to. */
  function places(n) {
    const w = G.world, out = [], ok = (x, z) => w.bed(x, z) && Math.hypot(x, z) > 2.9 && out.every((p) => Math.hypot(p.x - x, p.z - z) > 2.7) && (!w.lanes.length || w.near(x, z, 0.3).distanceTo(new V3(x, 0, z)) < 0.05);
    for (let gap = 0; gap < 3 && out.length < n; gap++) for (let R = 3.2; R < 13 && out.length < n; R += 0.8) for (let i = 0; i < 14 && out.length < n; i++) { const a = i * 0.449 * 1.9 + R * 1.7, x = Math.sin(a) * R, z = Math.cos(a) * R; if ((out.length + i + R * 3) % 2 < 1 && !gap) continue; if (ok(x, z) && w.route(x, z) !== null) out.push(new V3(x, 0, z)); }
    while (out.length < n) out.push(w.near((out.length - n / 2) * 2.8, 4.5, 0.4, 2.6)); return out;
  }
  /** Make casualty i the one your hands are on. */
  function go(i) {
    if (i === at || !list[i]) return; const c = list[at], d = list[i]; G.letGo(); save(c); unlit(c); c.h.over ??= {};
    const { x, z } = d.h.pos; at = i; G.slide(x, z);
    d.h.pos.set(0, 0, 0); G.use(d.h, d.P); if (d.blood) G.blood = d.blood; S.sit = d.sit; load(d); d.reached ??= S.t; G.bagsHere(); clearOf(); pin = { x: G.player.x, z: G.player.z }; // they stay your patient until you walk off
  }
  /** Nobody waits standing on someone who's hurt. */
  function clearOf() {
    for (const n of G.npcs) if (!n.partner) for (const o of list) { const p = o.h.pos, dx = n.home.x - p.x, dz = n.home.z - p.z, l = Math.hypot(dx, dz); if (l < 1.3 && !o.gathered) { const q = G.world.near(p.x + (dx / (l || 1)) * 1.6, p.z + (dz / (l || 1)) * 0.6, 0.3, 0.1); n.home.x = q.x; n.home.z = q.z; } }
  }
  /** The place has moved under the person you're with, so everyone else goes along with it. */
  function slid(x, z) {
    for (const o of list) if (o !== cur()) { for (const q of [o.h.pos, o.goal, o.blanket?.position]) if (q) { q.x -= x; q.z -= z; } o.trip = null; }
  }
  /** One casualty nobody is looking at. */
  function idle(c, i, gdt, dt) {
    const P = c.P, held = G.npcs.some((n) => n.job?.type === 'press' && n.job.cas === i && n.at) ? 0.85 : 0, push = G.npcs.find((n) => n.job?.task === 'cpr' && n.job.cas === i && n.at)?.job; tongue(c, i, gdt);
    for (let left = gdt; left > 0; left -= 1) step(P, Math.min(1, left), { pressure: held, cpr: push?.q ?? 0 }); const s = signs(P); c.h.setSigns({ pale: s.pale, cyan: s.cyan, wet: s.wet, flush: s.flush });
    c.beat += (Math.max(0, P.rr) / 60) * gdt; const k = c.beat % 1; c.h.breath = P.rr > 0.5 ? Math.sin(Math.PI * Math.min(1, k / 0.8)) ** 1.3 * P.depth : 0; c.h.lidTarget = P.loc === 'A' && !P.arrest ? 0 : P.loc === 'V' ? 0.8 : 1; c.h.mouthOpen = 0; c.h.press = push?.depth ?? 0; c.h.woundR = P.wound ? 0.018 + 0.036 * P.wound.spread : 0;
    if (c.goal) stroll(c, dt); c.h.update(dt); c.blood?.update(P, c.h, G.world, { gdt, dt });
  }
  /** A tongue that has fallen back blocks the airway until someone opens it, and falls back again if they're left lying flat. */
  function tongue(c, i, gdt) {
    const P = c.P; if (!c.sit.tongue || P.arrest || !gdt) return; const pose = i === at ? S.pose : c.keep.pose, open = /side|recovery|curled/.test(pose) || (i === at && (G.getHold('airway') || G.getHold('mask') || S.opa || S.npa)) || (i !== at && (c.keep.opa || c.keep.npa)) || G.npcs.some((n) => n.job?.type === 'head' && n.job.cas === i && n.at && n.job.open);
    if (open) { c.opened ??= S.t; P.airOpen = true; if (P.base.rr < 1) { P.base.rr = 14; if (i === at) G.sfx.gasp(); } } else if (P.base.rr > 0) { P.airOpen = false; P.base.rr = 0; P.rr = 0; }
  }
  function stroll(c, dt) {
    const d = c.goal.clone().sub(c.h.pos); d.y = 0; if (d.length() < 0.12) { c.goal = null; c.h.over = {}; c.h.setPose(POSES.stand); c.keep.pose = 'stand'; c.gathered = true; return; }
    c.t = (c.t ?? 0) + dt; if (c.t > 26) { c.h.pos.copy(c.goal); return; } const v = G.stride(c, c.h, c.goal, 1.05 * dt, dt); G.turn(c.h, Math.atan2(v.x, v.z), dt); c.w = (c.w ?? 0) + dt * 5.4; G.gait(c.h, c.w, 0.34);
  }
  /** "If you can walk, come over here." Those who can, get up and do. */
  function callWalkers() {
    if (!on()) return; const p = G.player, up = list.map((c, i) => [c, i]).filter(([c]) => c.sit.walks && !c.gathered && !c.goal && c.P.loc === 'A'); if (!up.length) return;
    if (up.some(([, i]) => i === at)) { const next = list.map((c, i) => [i, Math.hypot(c.h.pos.x - p.x, c.h.pos.z - p.z)]).filter(([i]) => !up.some((u) => u[1] === i)).sort((a, b) => a[1] - b[1])[0]; if (next) go(next[0]); }
    up.forEach(([c], k) => after(() => { if (!list.includes(c) || c === cur()) return; const q = G.world.near(p.x + 1.7 * Math.sin(k * 1.4 + p.yaw), p.z + 1.7 * Math.cos(k * 1.4 + p.yaw), 0.35, 1.5); c.goal = new V3(q.x, 0, q.z); c.t = 0; c.h.setPose(POSES.stand); }, 900 + k * 700));
  }
  /** The body of one of the casualties. */
  const body = (i) => list[i].h;
  /** Where a helper kneels when they're holding on to someone you've left. */
  function beside(j) {
    const h = list[j.cas].h, a = h.worldOf('pelvis'), b = h.worldOf('head'), c = h.worldOf(j.type === 'head' ? 'head' : j.region), ax = b.sub(a).setY(0).normalize(), d = j.type === 'head' ? ax.clone() : new V3(ax.z, 0, -ax.x).multiplyScalar(j.way ??= new V3(ax.z, 0, -ax.x).dot(c.clone().sub(a).setY(0)) < 0 ? -1 : 1);
    return { p: new V3(c.x + d.x * 0.5, 0, c.z + d.z * 0.5), yaw: Math.atan2(-d.x, -d.z), kneel: true };
  }
  function putTag(kind) {
    const c = cur(), again = c.tag; c.tag = kind; c.tagAt ??= S.t; c.truth = start(c.P, { walks: c.sit.walks, age: c.sit.age, bolt: c.sit.bolt }); if (again && again !== kind) c.changed = true;
    c.h.attach('tag', [0.06, 1.2, 0.14], card(kind), { sink: -0.012, tilt: 0 }); G.sfx.cloth(); G.log('tag', `Tagged ${who(c)} ${kind}`, { tag: kind });
  }
  const numbers = () => { const n = Object.fromEntries(ORDER.map((k) => [k, list.filter((c) => c.tag === k).length])); return { ...n, all: list.filter((c) => c.tag).length }; };
  /** What you'd say to 911 from the tags so far. */
  const sayNumbers = () => { const n = numbers(); return n.all ? `We have ${n.all} hurt so far: ${ORDER.filter((k) => n[k]).map((k) => `${n[k]} ${k}`).join(', ')}.` : 'There are several people hurt. We’re still counting.'; };
  function tick(gdt, dt) {
    if (!on()) return; tongue(cur(), at, gdt); turn_ = (turn_ + 1) % 3; list.forEach((c, i) => { if (i === at) return; const w = (c.wait ??= [0, 0]); w[0] += gdt; w[1] += dt; if (!c.goal && i % 3 !== turn_) return; c.wait = null; idle(c, i, ...w); });
    const c = cur(), w = c.P.wound; if (w && c.sit.mci === 'bleed' && w.held > 0.5) c.bled ??= S.t; for (const o of list) if (o !== c && o.P.wound?.held > 0.5) o.bled ??= S.t;
    if (c.sit.breathless && !c.P.breathless && !c.saved) { c.saved = S.t; G.sfx.gasp(); }
    if (!S.walked || S.ended || S.task || S.over) return; if (Math.hypot(G.player.x, G.player.z) < 2) c.reached ??= S.t;
    const p = G.player, d = list.map((o) => Math.hypot(o.h.pos.x - p.x, o.h.pos.z - p.z)), best = d.indexOf(Math.min(...d)); if (pin && Math.hypot(p.x - pin.x, p.z - pin.z) > 0.6) pin = null; if (!pin && best !== at && !list[best].goal && d[best] < 2.3 && d[best] + 0.45 < d[at] && !G.busy()) go(best);
    calls += gdt; if (calls > 13 && gdt) { calls = 0; const o = list.filter((o, i) => i !== at && !o.gathered && cries(o)); if (o.length && S.t - spoke > 9) { spoke = S.t; const x = o[Math.floor(Math.random() * o.length)]; x.h.talk = 1.4; G.shout(CRIES[(cried = (cried + 1 + Math.floor(Math.random() * (CRIES.length - 1))) % CRIES.length)], x); } }
  }
  /** Which casualty a ray meets, apart from the one you're with. */
  const hits = (ray) => list.flatMap((c, i) => (i === at ? [] : ray.intersectObjects(c.h.proxies, false).map((h) => ({ ...h, cas: i }))));
  const walkTo = (i) => { const q = list[i].h.pos, p = G.player, dx = p.x - q.x, dz = p.z - q.z, l = Math.hypot(dx, dz) || 1, s = Math.sign(dx) || 1; return l < 1.6 ? { x: p.x, z: p.z } : { x: q.x + s * 0.85, z: q.z + Math.max(-0.4, Math.min(0.4, dz)) }; };
  const describe = (c) => `${c.h.person.short}, ${c.P.arrest ? 'not breathing' : { A: 'awake', V: 'drowsy', P: 'barely responding', U: 'unresponsive' }[c.P.loc]}`;
  function marks(first = []) {
    return markMCI({ name: S.incident.name, arrived: S.events.find((e) => e.id === 'arrived')?.t ?? 0, end: S.t, events: S.events, first, cas: list.map((c) => { const w = c.P.wound; return { name: who(c), bolt: c.sit.bolt, cat: c.sit.cat, tag: c.tag, at: c.tagAt, truth: c.truth, child: childTriage(c.sit.age), now: start(c.P, { walks: c.sit.walks, age: c.sit.age, bolt: c.sit.bolt }), needs: { ...(c.sit.breathless && { breaths: c.saved ?? null }), ...(c.sit.tongue && { airway: c.opened ?? null }), ...(c.sit.mci === 'bleed' && { bleed: w?.held > 0.5 ? c.bled ?? null : null }) } }; }) });
  }
  function end() { if (mine) G.blood = mine; for (const c of list) { if (c.h !== G.patient) c.h.dispose(); if (c.blood && c.blood !== mine) c.blood.dispose(); if (c.blanket && c.blanket !== G.blanket) c.blanket.removeFromParent(); } list = []; at = 0; pin = null; }
  return { begin, slid, beside, body, tick, go, putTag, callWalkers, hits, walkTo, numbers, sayNumbers, marks, describe, end, on, who, get list() { return list; }, get at() { return at; } };
}
