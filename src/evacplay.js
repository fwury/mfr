// Moving someone out to the paramedics: fetching the gear, strapping them in and carrying them. The rules are in evac.js, the models in evacgear.js. G is the game: its state, and the few things this needs from it.
import * as THREE from 'three';
import { GEAR, STRAPS, CREW } from './evac.js';
import { BOARD, COT, longBoard, strapEnds, headBlocks, kedFlat, kedHead, stairChair, stretcher } from './evacgear.js';
const V3 = THREE.Vector3, SOFT = 0.3;

export function createEvac(G) {
  const { S, say, npcSay, log, no, sfx, task, near, choose, startHold, endHold, getHold, hidePanels, prop, player } = G; let E = null, onto = null;
  const strapped = (k) => E.straps.includes(k), ground = () => G.world.height(0, 0);

  /* ---------- finding a way out ---------- */
  /** Room for the board, or for the chair, with the patient's middle at x, z. All distances here are fixed to the ground, not to the patient. */
  const room = (X, Z, long, r = 0.27) => { const w = G.world, x = X - w.shift.x, z = Z - w.shift.z; return (long ? [-0.8, -0.35, 0.35, 0.8] : [-0.3, 0.25]).every((k) => w.free(x, z + k, r)); };
  const key = (i, j) => (i + 2048) * 8192 + j + 2048;
  /** Everywhere they could be carried to from one place, and how far that is, in steps of SOFT. */
  function flood(o, long, most) { const seen = new Map([[key(0, 0), 0]]), q = [[0, 0]]; for (let n = 0; n < q.length && n < 9000; n++) { const [i, j] = q[n], l = seen.get(key(i, j)); if (l >= most) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + a, j + b); if (seen.has(k) || !room(o.x + (i + a) * SOFT, o.z + (j + b) * SOFT, long)) continue; seen.set(k, l + 1); q.push([i + a, j + b]); } } return { seen, q }; }
  /** Where the paramedics can get the stretcher to, back towards the way in, and how far each place is from there. */
  function survey(way) {
    const w = G.world, long = way !== 'chair'; if (!w.start) return null; const from = (S.car ? [[1.75, -0.9], [2.1, -0.7], [2.3, -1.4], [1.3, 0]] : [[0, 0], [0, 0.6], [0.6, 0], [-0.6, 0], [0, 1], [0.9, 0.7], [-0.9, 0.7], [0, -1]]).map(([x, z]) => ({ x: x + w.shift.x, z: z + w.shift.z })).find((p) => room(p.x, p.z, long)); if (!from) return null;
    const out = flood(from, long, 62), go = { x: w.start.x + w.shift.x, z: w.start.z + w.shift.z }; let end = null; for (const [i, j] of out.q) { const l = out.seen.get(key(i, j)), x = from.x + i * SOFT, z = from.z + j * SOFT; if (l * SOFT < 9 || Math.hypot(x - from.x, z - from.z) < 6.5) continue; const v = Math.hypot(x - go.x, z - go.z); if (!end || v < end.v) end = { x, z, v }; } if (!end) return null; const { seen } = flood(end, long, 80);
    return { end, at(x, z) { const w2 = G.world, i = Math.round((x + w2.shift.x - end.x) / SOFT), j = Math.round((z + w2.shift.z - end.z) / SOFT); let best = null; for (let R = 0; R < 5 && !best; R++) for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const l = Math.max(Math.abs(a), Math.abs(b)) === R ? seen.get(key(i + a, j + b)) : undefined; if (l !== undefined) { const v = Math.hypot(a, b); if (!best || v < best.v || (v === best.v && l < best.l)) best = { v, l, i: i + a, j: j + b }; } } if (!best) return null; const cx = end.x + best.i * SOFT - w2.shift.x - x, cz = end.z + best.j * SOFT - w2.shift.z - z; // from here to the middle of the cell they're in
      let to = null; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const l = seen.get(key(best.i + a, best.j + b)); if (l !== undefined && l < (to?.l ?? best.l)) to = { l, a, b }; }
      const off = to ? (to.a ? cz : cx) : 0, go = !to || Math.hypot(cx, cz) > SOFT ? [cx, cz] : Math.abs(off) > 0.1 ? (to.a ? [0, cz] : [cx, 0]) : [cx + to.a * SOFT, cz + to.b * SOFT]; return { left: best.l * SOFT, dx: go[0], dz: go[1] }; } };
  }
  /** A new call. If there turns out to be no way to carry them out, the ambulance gets through after all. */
  function reset() {
    onto?.removeFromParent(); onto = null; E = S.evac = null; const p = S.sit?.evac; if (!p) return; if (!G.partner) { S.sit.evac = null; return; } const map = survey(p.way), from = map?.at(S.car ? 1.75 : 0, S.car ? -0.9 : 0); if (!from) { S.sit.evac = null; return; }
    E = S.evac = { ...p, told: false, on: null, straps: [], got: {}, ked: false, done: false, map };
  }
  const left = () => { const e = E?.map.end, w = G.world; return e ? Math.hypot(e.x - w.shift.x, e.z - w.shift.z) : 99; };

  /* ---------- the message, and the gear ---------- */
  function tick() {
    if (!S.sit?.evac || !E) return; const P = G.P;
    if (!E.told && S.walked && !P.arrest && !S.ended) { const c = S.events.find((e) => e.id === '911'); if (c && S.t - c.t > (S.call?.live ? 40 : 7) && G.partner && !(P.fit > 0)) { E.told = S.t; G.turned('evac', 'Dispatch said the ambulance couldn’t get to you'); npcSay(G.partner, `Dispatch just called back. ${E.why}. The paramedics are bringing the stretcher as close as they can, back the way we came. We have to carry them out to it.${G.world.lanes?.length ? ' They’ve closed this off, so nothing else is coming through.' : ''}`); if (G.world.lanes?.length) { E.shut = true; for (const n of G.npcs) if (n.job?.type === 'traffic') G.give(n, null); } cot(); } }
  }
  /** How high they are: on the ground, on the board, or carried. */
  function height(dt) { if (!E?.on) return E?.lifted ? ground() : 0; const want = E.done ? E.rest : getHold('carry') ? (E.on === 'chair' ? 0.37 : 0.75) : 0; E.up = (E.up ?? 0) + (want - (E.up ?? 0)) * Math.min(1, dt * 3.5); return ground() + E.up + (E.on === 'board' ? BOARD.thick : 0); }
  function follow() { if (onto && E?.on) { const p = G.patient.pos; onto.position.set(p.x, p.y - (E.on === 'board' ? BOARD.thick : 0), p.z); } }
  function cot() { const e = E.map.end, w = G.world, x = e.x - w.shift.x, z = e.z - w.shift.z; E.cot = prop('cot', 'Stretcher', stretcher(), x, z, 0, w.height(x, z)); E.cot.use = () => no(E.on ? 'Carry them over to it.' : 'It has to stay here.'); }
  /** Your partner goes back to the post for it. */
  function send(id, quiet) {
    const n = G.partner; if (!n) return; if (E?.got[id] || E?.coming === id) return npcSay(n, E.mine?.includes(id) ? 'You’ve got that one.' : 'We’ve got that here already.');
    log('evacFetch', `Sent your partner for the ${GEAR[id].name.replace('Long', 'long').replace('Stair', 'stair')}`, { item: id }); const job = { type: 'fetch', item: id, phase: 'go', evac: true }; const wait = n.job && !n.job.keep && /^(do|fetch|carry)$/.test(n.job.type); if (!quiet) npcSay(n, wait ? 'Okay, after this.' : `${n.job?.keep ? G.letGo(n.job.task) : ''} On my way.`.trim()); if (E) E.coming = id; if (wait) n.queue.push(job); else { n.queue = []; G.give(n, job); }
  }
  const begun = () => (E ??= S.evac = { way: null, told: false, on: null, straps: [], got: {}, ked: false, done: false, map: { end: null, at: () => null } });
  /** You're bringing it yourself, or you put it back. */
  function bringing(id, on) { begun(); E.mine = (E.mine ?? []).filter((x) => x !== id).concat(on ? id : []); if (on) E.coming = id; else if (E.coming === id) E.coming = null; }
  /** n: who brought it, or null if you did. */
  function arrive(n, id) {
    begun(); E.got[id] = true; E.mine = E.mine?.filter((x) => x !== id); if (E.coming === id) E.coming = null; const s = Math.sign(player.x) || 1, car = !!S.car && !S.out, w = G.world, q = car ? w.near(id === 'ked' ? 1.5 : 2.4, id === 'ked' ? -1 : -1.9, 0.3, 1.5) : w.near(-1.15 * s, id === 'chair' ? 0.9 : 0.15, 0.3, 0.95);
    const p = prop('haul-' + id, GEAR[id].name, id === 'board' ? longBoard() : id === 'ked' ? kedFlat() : stairChair(), q.x, q.z, id === 'chair' ? 0.4 * s : 0, w.height(q.x, q.z)); p.use = () => open(id); E['p_' + id] = p; if (n) { sfx.drop(); npcSay(n, GEAR[id].here); }
  }

  /* ---------- using it ---------- */
  const free = () => G.npcs.filter((n) => (!n.job || (n.job.type === 'head' && (strapped('head') || E.ked))) && !(S.angry?.n === n && !S.angry.over));
  function open(id) {
    if (E.done) return; if (E.on === id || (id === 'ked' && E.ked)) return straps(id);
    const rows = id === 'board' ? [['Slide it under their back', 'pad', slideBoard], ['Leave it', 'pad', () => {}]] : id === 'chair' ? [['Help them up into it', 'pad', intoChair], ['Leave it', 'pad', () => {}]] : [['Slide it down behind their back', 'pad', behindKED], ['Leave it', 'pad', () => {}]]; choose(GEAR[id].name, rows);
  }
  const held = () => !!getHold('head') || !!G.helperHas('head'), stuck = () => (S.load || S.sit?.solid) && !no('They can’t be moved like this.');
  function hide(id) { const p = E['p_' + id]; if (p) p.group.visible = false; }
  function mount(id, o) { onto?.removeFromParent(); onto = o; o.traverse((m) => (m.userData.prop = E['p_' + id])); G.scene.add(o); E.on = id; E.straps = []; E['p_' + id].group.removeFromParent(); E['p_' + id].group = o; o.traverse((m) => (m.userData.prop = E['p_' + id])); }
  function settle(pose, name) { const n = S.rolled; S.rolled = null; if (n) G.give(n, null); S.pose = name; G.patient.over = Object.fromEntries(Object.entries(G.patient.over).filter(([k]) => /Arm|arm/.test(k) && Object.keys(S.slings).length)); G.patient.setPose(pose); }
  function slideBoard() {
    if (stuck()) return; if (S.car && !S.out) return no('They’re still in the seat.'); if (!S.rolled) return no('It won’t go under them like this.'); const h = held();
    near('chest', () => task('Sliding the board in, and rolling them back onto it', 3, 18, 2, () => { boardUnder(h); G.ouch('back', true); }));
  }
  function boardUnder(h) { hide('board'); settle(G.POSES.supine, 'on their back'); mount('board', longBoard()); sfx.thud(); log('evacOn', 'Got them onto the long board', { way: 'board', held: h, collar: !!S.collar }); if (E.ked) E.straps.push('head'); }
  function intoChair() {
    if (stuck()) return; if (S.car && !S.out) return no('They’re already in a seat.'); if (G.P.loc !== 'A') return no('They can’t hold themselves up.'); if (!free().length) return no('You can’t lift them on your own.');
    near('chest', () => task('Helping them up, and into the chair', 3.4, 20, 2, () => { G.lower(); settle(G.POSES.sit, 'sit'); hide('chair'); mount('chair', stairChair()); sfx.cloth(); log('evacOn', 'Got them into the stair chair', { way: 'chair', held: held() }); }));
  }
  function behindKED() {
    if (!(S.car && !S.out)) return no('It’s made for someone who’s sitting in a seat.'); if (G.world.car.doors.FL.open < 0.5) return no('The car door is shut.'); const h = held();
    near('chest', () => task('Working it down behind their back', 3.2, 25, 2, () => { hide('ked'); E.ked = true; E.kedStraps = []; G.patient.addKED(); G.patient.addToHead('kedHead', kedHead(), 'forehead', [0, -0.065, -0.118]); sfx.cloth(); buckles(); log('evacOn', 'Got the KED in behind them', { way: 'ked', held: h, collar: !!S.collar }); straps('ked'); }));
  }
  /** Something to click on, now that the KED is on them. */
  function buckles() { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })), g = new THREE.Group().add(m), p = E.p_ked; m.userData.prop = p; G.patient.group.updateMatrixWorld(true); g.position.copy(G.patient.mark('umbilicus')); g.position.y += 0.08; G.scene.add(g); E.flat = p.group; p.group = g; }
  /** Done up in whatever order you like. */
  function straps(id) {
    const done = id === 'ked' ? E.kedStraps : E.straps, rows = STRAPS[id].filter(([k]) => !done.includes(k)).map(([k, label]) => [label, 'pad', () => near(k === 'head' ? 'head' : /legs/.test(k) ? 'thighL' : /hips|lap|bottom/.test(k) ? 'pelvis' : 'chest', () => task(k === 'head' ? 'Securing the head' : 'Doing up the strap', 1.5, 9, 2, () => { done.push(k); draw(id, k); sfx.click(); if (STRAPS[id].some(([q]) => !done.includes(q))) setTimeout(() => !S.panel && !S.task && !S.ended && !getHold('carry') && straps(id), 350); log('strap', `Did up the ${label.split(',')[0].toLowerCase().replace(/^strap across the (\w+)/, 'strap across the $1')}`, { way: id, what: k }); }))]);
    if (id === 'ked') rows.push(['Turn them, and lift them out of the seat', 'pad', () => G.getOut()]); else rows.push([id === 'chair' ? 'Lift the chair together, and carry them out' : 'Lift the board together, and carry them out', 'pad', lift]); rows.push(['Take them off it', 'pad', () => (id === 'ked' ? offKED() : off())]); choose(GEAR[id].name, rows);
  }
  function draw(id, k) {
    const pt = G.patient; if (id === 'ked') { if (k === 'head') return pt.addBrowStrap('kedBrow', { extra: [pt.vis.kedHead] }); const c = { middle: [1.13, '#e8c11c'], bottom: [1.035, '#d0342c'], top: [1.225, '#7fd08f'] }[k]; if (c) return trunk('ked_' + k, c[0], c[1]); for (const s of 'LR') pt.addBand('kedLeg' + s, 'thigh' + s, { at: -0.12, wide: 0.02, color: '#23262a', off: 0.014 }); return; }
    if (id === 'chair') { if (k === 'legs') { for (const s of 'LR') pt.addBand('chairLeg' + s, 'shin' + s, { at: 0.02, wide: 0.022, color: '#20262c', off: 0.012 }); return; } return trunk('chair_' + k, k === 'chest' ? 1.09 : 0.985, '#20262c'); }
    pt.group.updateMatrixWorld(true); const o = pt.pos, g = onto, rel = (v) => v.clone().sub(o).setY(v.y - o.y + BOARD.thick); if (k === 'head') { if (E.ked) return; const a = rel(pt.mark('earL')), b = rel(pt.mark('earR')); g.add(tag(headBlocks({ at: a.clone().add(b).multiplyScalar(0.5), half: Math.abs(a.x - b.x) / 2, brow: rel(pt.mark('forehead')), chin: S.collar ? null : rel(pt.mark('chin')) }))); return; }
    if (k === 'legs') for (const s of 'LR') pt.addBand('boardLeg' + s, 'thigh' + s, { at: 0.05, wide: 0.022, color: '#20262c', off: 0.013 }); else trunk('board_' + k, k === 'chest' ? 1.27 : 0.94, '#20262c');
    const p = rel(k === 'legs' ? pt.worldOf('thighL').lerp(pt.worldOf('thighR'), 0.5) : pt.chartWorld([0, k === 'chest' ? 1.27 : 0.94, 0.13])); g.add(tag(strapEnds({ z: p.z + (k === 'legs' ? 0.05 : 0), half: k === 'legs' ? 0.165 : 0.15, up: 0.09 })));
  }
  const tag = (o) => { o.traverse((m) => (m.userData.prop = E['p_' + E.on])); return o; };
  const trunk = (name, y, color) => G.patient.addStrap(name, y, { color });
  function bare() { if (E?.flat) { E.p_ked.group.removeFromParent(); E.p_ked.group = E.flat; E.flat = null; } for (const k of ['ked', 'kedHead', 'kedBrow', 'ked_middle', 'ked_bottom', 'ked_top', 'kedLegL', 'kedLegR']) G.patient.remove(k); }
  function offKED() { bare(); E.ked = false; E.kedStraps = []; const p = E.p_ked; p.group.visible = true; log('evacOff', 'Took the KED off'); }
  function off() { const id = E.on; if (!id) return; endHold(getHold('carry')); for (const k of ['chair_chest', 'chair_lap', 'chairLegL', 'chairLegR', 'board_chest', 'board_hips', 'boardLegL', 'boardLegR']) G.patient.remove(k); E.on = null; E.straps = []; const s = Math.sign(player.x) || 1, q = G.world.near(-1.15 * s, 0.2, 0.3, 0.95); onto.position.set(q.x, G.world.height(q.x, q.z), q.z); for (const c of [...onto.children]) if (c.isGroup) c.removeFromParent(); onto = null; if (id === 'chair') { S.pose = 'floorSit'; G.patient.setPose(G.POSES.floorSit); } E.up = 0; log('evacOff', `Took them off the ${id === 'chair' ? 'stair chair' : 'long board'}`); }

  /* ---------- the carry ---------- */
  function lift() {
    if (stuck()) return; const id = E.on, crew = free(), need = CREW[id] - 1; if (crew.length < need) { say('We need more hands to lift this.', 'You'); return no('There aren’t enough free hands to lift it.'); }
    if (!E.map.end) return no('There’s nowhere they need to go.'); hidePanels(); [...S.holds].filter((h) => h.hands).forEach(endHold); say('Everyone take a side. On three. One, two, three.', 'You'); crew.slice(0, id === 'chair' ? 1 : 3).forEach((n, i) => G.give(n, { type: 'carry', at: i }));
    G.unfocus(); const z = id === 'chair' ? -0.86 : -1.32; Object.assign(player, { x: 0, z, kneel: false, vx: 0, vz: 0, yaw: Math.PI, pitch: -0.42 }); S.sel = null; S.fast = false; if (!E.lifted) { E.lifted = true; log('evacLift', `Lifted them, with ${crew.slice(0, need).length + 1} people`, { way: id, straps: [...E.straps, ...(E.ked ? ['head'] : [])], crew: crew.length + 1 }); }
    startHold({ id: 'carry', hands: 2, z, short: id === 'chair' ? 'carrying the chair' : 'carrying the board', label: id === 'chair' ? 'Carrying the chair' : 'Carrying the board', region: 'chest', endLabel: 'Set it down', keys: [['W A S D', 'Walk together']], step: 0, dist: 0,
      place: () => [-1, 1].map((k) => ({ p: new V3(k * (id === 'chair' ? 0.235 : 0.19), G.patient.pos.y + (id === 'chair' ? 0.79 : 0.0), id === 'chair' ? -0.45 : -0.93) })),
      go(f, s, dt) {
        if (E.done || (!f && !s)) return; const l = Math.hypot(f, s), v = (id === 'chair' ? 0.85 : 0.95) * (0.88 + 0.12 * Math.sin(S.t * 5)) * dt, c = Math.cos(player.yaw), n = Math.sin(player.yaw), dx = ((-n * f + c * s) / l) * v, dz = ((-c * f - n * s) / l) * v, w = G.world, long = id === 'board', deep = (x, z) => (long ? [-0.8, -0.35, 0, 0.35, 0.8] : [-0.3, 0, 0.25]).reduce((a, q) => { const r = w.resolve(x, z + q, 0.2); return a + Math.hypot(r.x - x, r.z - z - q); }, 0), now = deep(0, 0), k = 0.12 / v, ok = (x, y) => (x || y) && deep(x * k, y * k) <= (now > 0.02 ? now + 0.004 : 0.02); // already touching something, they can always be carried away from it
        const way = [[dx, dz], [dx, 0], [0, dz]].find((q) => ok(...q)); if (!way) { if (!this.blocked) no('Something’s in the way.'); this.blocked = true; return; } this.blocked = false; G.slideAll(way[0], way[1], true); const d = Math.hypot(...way); this.dist += d; player.bob += dt * 3; if ((this.step += d) > 0.55) { this.step = 0; sfx.step(); } if (left() < 1.05) finish();
      },
      end() { player.kneel = false; for (const n of G.npcs) if (n.job?.type === 'carry') G.give(n, null); if (!E.done && this.dist > 0.5) log('evacRest', 'Set them down for a moment'); G.bringKit(); } });
  }
  function finish() {
    const id = E.on, e = E.cot; E.done = true; E.rest = id === 'board' ? COT : 0; const w = G.world; if (id === 'board') G.slideAll(E.map.end.x - w.shift.x, E.map.end.z - w.shift.z, true); if (e) { if (id === 'board') { e.group.position.set(0, w.height(0, 0), 0); } } endHold(getHold('carry')); sfx.thud(); log('evacDone', id === 'board' ? 'Set the board down on the paramedics’ stretcher' : 'Brought them to the paramedics’ stretcher', { way: id }); if (id === 'board') player.kneel = false;
  }
  /** Where each helper stands while they carry. */
  const post = (n) => (E?.on === 'chair' ? { p: new V3(0, 0, 0.98), yaw: Math.PI } : [{ p: new V3(0, 0, 1.2), yaw: Math.PI }, { p: new V3(0.43, 0, 0.16), yaw: -Math.PI / 2 }, { p: new V3(-0.43, 0, 0.16), yaw: Math.PI / 2 }][n.job.at]);
  /** Where their hands go, in the scene: the hand holes on the board's edge, or the handles at the foot of the chair. */
  function grip(n) {
    const o = G.patient.pos, y = o.y - (E?.on === 'board' ? BOARD.thick : 0), at = (x, h, z) => new V3(o.x + x, y + h, o.z + z); if (E?.on === 'chair') return { L: at(-0.235, 0.29, 0.6), R: at(0.235, 0.29, 0.6) };
    if (!n.job.at) return { L: at(-0.13, 0.01, 0.90), R: at(0.13, 0.01, 0.90) }; const s = n.job.at === 1 ? 1 : -1; return { L: at(0.185 * s, 0.01, 0.16 + 0.26 * s), R: at(0.185 * s, 0.01, 0.16 - 0.26 * s) };
  }
  /** They stoop a little: more for the chair, which is held lower. */
  const lean = () => (E?.on === 'chair' ? { spine: [0.72, 0, 0], chest: [0.16, 0, 0], neck: [-0.35, 0, 0], head: [-0.2, 0, 0] } : { spine: [0.14, 0, 0] });
  /** On something they'd have to come off first. */
  const fixed = () => !!E?.on && !E.done;
  /** Out of the seat with the KED on: straight onto the board, if it's there. */
  function outOfCar() { if (E?.flat) { E.p_ked.group.removeFromParent(); E.p_ked.group = E.flat; E.flat = null; } if (E?.told || E?.ked) G.world.openDoor(0); if (E?.got.board && !E.on) boardUnder(true); }
  /** For the tutorial and for tests. */
  const view = () => E && { way: E.way, told: !!E.told, on: E.on, ked: E.ked, straps: [...E.straps], kedStraps: [...(E.kedStraps ?? [])], got: { ...E.got }, coming: E.coming ?? null, mine: !!E.mine?.length, done: E.done, carrying: !!getHold('carry'), free: free().length, held: held(), heading: G.npcs.some((n) => n.job?.type === 'head' && !n.at), tied: !!G.partner?.job && (!!G.partner.job.keep || /^(head|press|roll)$/.test(G.partner.job.type)), collar: !!S.collar, rolled: !!S.rolled, next: getHold('carry') ? E.map.at(0, 0) : null, left: left() };
  return { reset, tick, height, follow, boardUnder, lift, get on() { return E?.on ?? null; }, send, bringing, arrive, open, post, grip, lean, fixed, off, outOfCar, view, get waiting() { return !!E && !!S.sit?.evac && !E.done && !G.P.arrest && !(E.told && S.t - E.told > 1800); }, get shut() { return !!E?.shut; }, get there() { return !!E?.done; }, get ked() { return !!E?.ked; } };
}
