// The tutorial on screen: a card with the next step and its keys, a ring around the place it means, and a mark on the right choice in a list.
// What the next step is comes from tutorial.js.
import { pulsing, bleeding } from './birth.js';
import { decides, smallChest } from './kids.js';
import { inTheWay, padPlan } from './chest.js';
import * as THREE from 'three';
import { nextStep, PHASES } from './tutorial.js';
import { aspirinOut, nitroOut } from './rights.js';
import { start as startTag } from './mci.js';
import { gone, mark, CASES, isTrauma, lookAt, oriented } from './debrief.js';
import { isLarge } from './treat.js';
import { SPOTS, MIDDLE, areaKeys } from './regions.js';
import { REGION_NAME } from './data.js';
import { ui } from './ui.js';
const V3 = THREE.Vector3, $ = (id) => document.getElementById(id), { kbd, esc } = ui;

const LIMBS = { upperArm: 'upperArm', lowerArm: 'forearm', hand: 'hand', upperLeg: 'thigh', lowerLeg: 'shin', foot: 'foot' };

export function createGuide(G) {
  const { S } = G; let seenAt = null, step = null, last = null, wait = 0, shown = '', ticked = 0;
  const on = () => S.set.guide && S.sit && !S.ended && !S.over && !S.handing && S.running;
  /** Everything the tutorial is allowed to look at. */
  function context() {
    const P = G.P, sit = S.sit, partner = G.partner, others = G.npcs.filter((n) => !n.partner), free = others.find((n) => !n.job) ?? others[0], hold = G.getHold, K = CASES[sit.condition], m = mark(G.markFor()), w = P.wound, d = w && P.dressings[w.region];
    const did = (...ids) => S.events.some((e) => ids.includes(e.id)), site = sit.mark?.region ?? w?.region ?? sit.injury?.region, felt = (r) => S.events.some((e) => /^(feel|look|expose|pressure)$/.test(e.id) && (e.region === r || e.regions?.includes(r)));
    const hurt = (x) => +[w?.region, sit.injury?.region, sit.mark?.region, ...(sit.also ?? []).map((y) => (y.wound ?? y.injury)?.region), ...Object.keys(S.splints)].some((r) => /Arm|arm|hand|shoulder/.test(r ?? '') && r.endsWith(x));
    const M = G.mci?.on() ? G.mci : null; if (M && (seenAt?.at !== M.at || seenAt.sit !== M.list[M.at].sit)) seenAt = { at: M.at, sit: M.list[M.at].sit, t: S.t };
    const splint = Object.entries(S.splints).at(-1), job = partner?.job, a = S.aed;
    return {
      m, t: S.t, events: S.events, turns: S.turns, notes: S.notes, skipped: S.skipped, mfr: S.level === 'mfr', list: G.talkMode() === 'list', touch: S.touch, did, care: K.care, spine: !!K.spine,
      names: { partner: partner && G.nName(partner), bystander: free && G.nName(free), parent: others.find((n) => n.parent) && G.nName(others.find((n) => n.parent)) }, kid: sit.age < 18 ? { baby: sit.age < 1, young: !decides(sit.age), small: smallChest(sit.age), pads: S.pads.length ? S.padKind : smallChest(sit.age) && (S.level === 'mfr' || sit.childPads) ? 'child' : 'adult' } : null, helper: !!free && !free.job, coming: G.npcs.some((n) => /^(head|press)$/.test(n.job?.type) && !n.at), cuff: hold('cuff') && { mm: hold('cuff').mm, up: (hold('cuff').top = Math.max(hold('cuff').top ?? 0, hold('cuff').mm)) }, partner: partner?.at ? job?.task : null, partnerJob: job?.task ?? null, partnerGuard: job?.type === 'traffic', partnerBusy: !partner || !!job,
      loc: P.arrest ? 'U' : P.loc, lay: P.arrest || /[PU]/.test(P.loc), arrest: P.arrest, arrestAt: S.events.find((e) => e.s?.arrest)?.t, fit: P.fit > 0, block: P.block, large: isLarge(G.patient.person.look), rr: P.arrest ? 0 : P.rr, fluid: P.fluid ?? 0,
      wound: w && { rate: w.rate, region: w.region, object: w.object, at: w.at, pad: !!d?.pad, wrap: !!d?.wrap, found: G.bare(w.region) || felt(w.region) }, site, injury: sit.injury?.region ?? site, bareSite: !!site && G.bare(site), mute: !!sit.mute, bareChest: sit.age < 18 || G.bare('chest'),
      splint: splint && { region: splint[0], ties: splint[1].ties }, splinted: !!splint, bag: S.bag, item: S.item, panel: S.panel, maskOn: !!S.maskOn,
      onLeft: G.player.x >= 0, duty: S.duty, left: S.left, walked: S.walked, flat: G.flat(), tucked: S.pose === 'crumpled', onSide: /side|curled|recovery|prone|crumpled/.test(S.pose), hazards: G.world.hazards.filter((h) => h.on && h.kind !== 'blaze' && (h.kind !== 'fire' || h.control)), lanes: G.world.lanes.length > 0,
      call: S.call, calling: G.npcs.some((n) => n.job?.type === 'call' || n.job?.task === 'radio' || n.queue?.some((j) => j.task === 'radio')), aed: a && { on: a.on, state: a.state, pads: S.pads.length, prep: inTheWay(sit.chest, S.prep), plan: padPlan(sit.chest, { age: sit.age, child: (S.pads.length ? S.padKind : smallChest(sit.age) && (S.level === 'mfr' || sit.childPads) && 'child') === 'child' }) },
      head: !!hold('head'), looking: /head|face/.test(hold('look')?.region ?? '') || hold('look')?.what === 'mouth', lookingAt: hold('look')?.region, mouthView: hold('look')?.what === 'mouth', mask: !!hold('mask'), cpr: hold('cpr') && { n: hold('cpr').total }, blow: hold('blow') && { how: hold('blow').tech === 'blows' ? 'back' : hold('blow').tech, n: hold('blow').n }, bagging: !!(hold('mask') || hold('bvm')),
      angry: S.angry && !S.angry.over && { id: S.angry.n.id, name: G.nName(S.angry.n), hostile: S.angry.temper === 'hostile', backed: S.angry.backed, police: S.angry.police }, lash: S.lash && !S.lash.done && { calm: S.lash.calm, hands: S.holds.some((h) => h.hands) },
      trauma: isTrauma(sit), gone: gone(sit), look: lookAt(sit), oriented: oriented(S.events), out: { aspirin: aspirinOut(sit), nitro: nitroOut(sit) }, standing: S.pose === 'stand', lungs: G.lungsOn?.() && S.level === 'mfr', sized: S.sized === 'opa', capped: !!hold('cap')?.pressed && !hold('cap').down,
      wrist: G.inCar() ? 'L' : ['L', 'R'].sort((a, b) => hurt(a) - hurt(b) || (G.player.x >= 0 ? 1 : -1) * (a === 'L' ? -1 : 1))[0], nitroWait: sit.before?.n && !did('nitro') ? 300 - sit.before.ago * 60 - (S.t - (S.events.find((e) => e.id === 'arrived')?.t ?? S.t)) : 0,
      puffer: hold('puffer') && { steps: hold('puffer').steps, pressed: !!hold('puffer').pressed, n: hold('puffer').n }, also: (sit.also ?? []).map((x) => { const r = (x.wound ?? x.injury).region, D = P.dressings[r]; return { wound: x.wound && { rate: x.wound.rate }, kind: x.injury?.kind, region: r, pad: !!D?.pad, wrap: !!D?.wrap, found: G.bare(r) || felt(r), pressed: S.events.some((e) => /^(pressure|dressing)$/.test(e.id) && e.region === r), held: !!(S.splints[r] || S.slings[r.at(-1)] || S.events.some((e) => e.id === 'pad' && e.region === r)) }; }),
      birth: S.birth && !P.arrest ? { b: S.birth, here: !!hold('birth'), cpr: !!hold('newborn'), n: S.birth.cpr.n, puffs: S.birth.cpr.breaths, pulsing: pulsing(S.birth), bleeds: bleeding(S.birth) } : null,
      mci: M && { at: M.at, since: seenAt.t, right: startTag(P, { walks: sit.walks, age: sit.age, bolt: sit.bolt }), breathless: !!P.breathless, list: M.list.map((x) => ({ tag: x.tag, bolt: !!x.sit.bolt, gathered: !!(x.gathered || x.goal), d: Math.hypot(x.h.pos.x - G.player.x, x.h.pos.z - G.player.z) })) },
      saidNo: G.refusing(), quit: S.events.some((e) => e.id === 'refused' && e.later), refusedAt: S.events.find((e) => e.id === 'refused')?.t, soft: S.sit.refuses === 'soft', witness: (() => { const n = others.find((x) => !x.job && !S.signed?.by.includes(x.id)) ?? (partner && !S.signed?.by.includes(partner.id) ? partner : null); return n && { id: n.id, name: G.nName(n) }; })(), car: G.inCar() ? { open: G.world.car.doors.FL.open > 0.5, pulled: S.car.pulls > 0, key: G.world.car.key.on, belt: G.world.car.belt.state === 'on', stuck: !!S.car.stuck, locked: !!S.car.tried && S.car.locked } : null, blaze: G.world.blaze && { clear: G.world.blaze.clear }, load: S.load && { lift: S.load.lift }, evac: G.evac.view(), holding: S.holds.map((h) => h.id), bareFoot: { L: G.bare('footL'), R: G.bare('footR') }, tying: !!hold('tie'), pressing: !!hold('pressure'), feeling: hold('skin')?.secs ?? 0, tank: S.tank,
      nameOf: (r) => REGION_NAME[r] ?? r, unstable: S.events.some((e) => e.s && (e.s.loc !== 'A' || e.s.shock > 0.3 || e.s.o2 < 90)),
    };
  }
  /** Where a step happens, in the scene. */
  function place(at) {
    if (!at) return null; const [what, id] = at.split(':'), near = (l) => l.sort((a, b) => a.distanceTo(G.camera.position) - b.distanceTo(G.camera.position))[0], head = (n) => n && n.h.pos.clone().add(new V3(0, 1.5, 0));
    if (what === 'partner') return head(G.partner); if (what === 'parent') { const n = G.npcs.find((x) => x.parent); if (n) return head(n); } if (what === 'bystander') return head(G.npcs.find((n) => !n.partner && !n.job) ?? G.npcs.find((n) => !n.partner)); if (what === 'patient') return G.regionPos('chest').clone();
    const props = (f) => near(G.props.filter((p) => f(p) && p.group.visible).map((p) => p.group.getWorldPosition(new V3()).add(new V3(0, 0.12, 0)))); if (what === 'bag') return S.walked && !S.item ? props((p) => p.id === step?.kit) ?? props((p) => p.id === 'bag') : null;
    if (what === 'prop') return props((p) => p.id === id); if (what === 'control') return props((p) => p.id === 'control' && p.name === id);
    if (what === 'spot' || what === 'area') {
      const key = what === 'area' ? areaKeys(id)[0] : id, [, k, s] = SPOTS[key] ? [0, key] : /^(.*)([LR])$/.exec(key) ?? [0, key], m = MIDDLE[k]; if (m) return G.patient.chartWorld([m[0] * (s === 'R' ? -1 : 1), m[1], m[2]]);
      return SPOTS[k] ? G.regionPos(LIMBS[k] + s) : null;
    }
    if (what === 'cas') return G.mci.list[+id]?.h.worldOf('chest'); if (what === 'who') return head(G.npcs.find((n) => n.id === id)); if (what === 'mark') { const m = G.patient.mark(id).clone(); return /^nail/.test(id) ? m.lerp(G.patient.mark('radial' + id.at(-1)), 0.1) : m; }
    { const w = [G.P.wound, ...(G.P.cuts ?? [])].find((q) => q?.region === what && q.pt); if (w && /^(bleed|pad|wrap)$/.test(step?.id)) return G.patient.surfaceWorld(w.pt); } // the wound itself, not the middle of the arm
    if (what === 'artery') return near([G.patient.mark('carotidL').clone(), G.patient.mark('carotidR').clone()]);
    if (what === 'eyes') return G.patient.mark('eyes'); return G.regionPos(REGION_NAME[what] ? what : what + (G.player.x >= 0 ? 'L' : 'R'));
  }
  /** The keys, as they are at this moment: an option on screen shows its own key. */
  function keys(s) {
    const opts = ui.active ? [] : ui.keyed(G.opt?.rows ?? []), h = s.timer && G.getHold(s.timer[0]);
    if (h) { const n = Math.min(s.timer[1], Math.floor(h.secs)); return n >= s.timer[1] ? [['Esc', 'That’s long enough: let go', true]] : [[null, `${n} of ${s.timer[1]} seconds`, true], ['F', 'Hold to speed up time']]; }
    return s.how.map(([k, t, re]) => { const o = re && opts.find((r) => re.test(r[0])); return [o ? o[4] : k, t, !!o]; });
  }
  function draw() {
    const el = $('guide'); if (!step) { el.hidden = true; shown = ''; return; }
    const small = !!ui.active || !$('paper').hidden, side = !$('paper').hidden || $('pop').classList.contains('side') && !!ui.active, k = keys(step);
    const html = `<ol>${PHASES.map((p, i) => `<li class="${i < step.phase ? 'past' : i === step.phase ? 'now' : ''}">${i === step.phase ? p : ''}</li>`).join('')}</ol>${last && S.t - ticked < 6 && !small ? `<s>${esc(last)}</s>` : ''}<h2>${esc(step.do)}${step.n ? `<em>${esc(step.n)}</em>` : ''}</h2>`
      + `<div class="ks">${k.map(([key, t, live]) => `<p class="${live ? 'live' : ''}">${key ? key.split(/(?<=[A-Z]) (?=[A-Z])/).map(kbd).join('') : ''}<span>${esc(t)}</span></p>`).join('')}</div>${small ? '' : `${step.why ? `<p class="why">${esc(step.why)}</p>` : ''}${step.careful ? `<p class="why care">${esc(step.careful)}</p>` : ''}<button data-skip>${kbd('J')} Skip this step</button>`}`;
    if (html !== shown) { el.innerHTML = shown = html; } el.hidden = false; el.classList.toggle('small', small); el.classList.toggle('beside', side);
  }
  /** The choice to press, in whatever list is open. The first pattern that fits wins. */
  function highlight() {
    const scope = ui.active?.el; document.querySelectorAll('.guided').forEach((b) => b.classList.remove('guided')); if (!step || !scope) return;
    const all = [...scope.querySelectorAll('button[data-i]')], text = (b) => (b.querySelector('span')?.textContent || b.textContent).trim().replace(/^“/, '');
    for (const re of [step.find ?? []].flat()) { const b = all.find((x) => re.test(text(x)) && !x.matches('.on, .off, :disabled')); if (b) return b.classList.add('guided'); }
  }
  const p2 = new V3();
  function ring() {
    const el = $('ring'), p = step && !ui.active && !S.task && !S.feel ? place(step.at) : null; if (!p) return void (el.hidden = true);
    const far = p.distanceTo(G.camera.position); p2.copy(p).project(G.camera); const behind = p2.z > 1; let x = p2.x, y = p2.y; if (behind) { x = -x; y = -1; }
    const out = behind || Math.abs(x) > 0.86 || Math.abs(y) > 0.8; if (out) { const k = Math.max(Math.abs(x) / 0.86, Math.abs(y) / 0.8, 0.001); x /= k; y /= k; }
    el.hidden = false; el.classList.toggle('out', out); el.style.translate = `${Math.round((x + 1) / 2 * innerWidth)}px ${Math.round((1 - y) / 2 * innerHeight)}px`; el.style.setProperty('--r', `${Math.round(Math.max(26, Math.min(64, 58 / Math.max(0.6, far))))}px`); el.style.setProperty('--a', `${Math.atan2(-y, x)}rad`);
  }
  return {
    get step() { return step; }, context, place,
    tick(dt) {
      if (!on()) { if (step || shown) { step = null; last = null; draw(); $('ring').hidden = true; highlight(); } return; }
      wait -= dt; if (wait <= 0) {
        wait = 0.3; if (!S.task) { const was = step; step = nextStep(context()); if (was && step?.id !== was.id && !S.skipped.has(was.id)) { last = was.do; ticked = S.t; } }
        draw(); highlight();
      } ring();
    },
    skip() { if (!step || !on()) return false; S.skipped.add(step.id); last = null; step = null; wait = 0; return true; },
    reset() { S.skipped = new Set(); step = last = seenAt = null; wait = 0; },
  };
}
