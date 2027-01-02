// Getting things yourself: what you take from the first aid post at the start, going back for more, and the AED on the wall.
// The rules come first, with no graphics, so they can be tested on their own. G is the game: its state, and the few things this needs from it.
import * as THREE from 'three';
import { KIT, kitName } from './partner.js';
import { GEAR } from './evac.js';
const V3 = THREE.Vector3;

/** Everything the first aid post keeps, always in the same order. weight: how much it slows you, next to a first aid kit. */
export const STORE = [...KIT.map((k) => ({ ...k, weight: { bag: 1, oxygen: 1.3, aed: 0.7 }[k.id] })),
  { id: 'board', name: GEAR.board.name, has: 'straps, head blocks and tape', weight: 1.4 }, { id: 'ked', name: GEAR.ked.name, has: 'for someone in a seat', weight: 1.1 }, { id: 'chair', name: GEAR.chair.name, has: 'to carry someone sitting up', weight: 1.6 }];
/** How many things one person can carry. On the way there, your partner carries as many again. */
export const HANDS = 2;
export const isGear = (id) => id in GEAR;
export const called = (id) => (id === 'wall' ? 'AED' : id === 'ked' ? 'KED' : isGear(id) ? GEAR[id].name.toLowerCase() : kitName(id));
/** How fast you go with all that, next to empty hands. */
export const pace = (ids, two = false) => Math.max(0.55, 1 - 0.085 * ids.reduce((n, id) => n + (STORE.find((x) => x.id === id)?.weight ?? 0.7), 0) * (two ? 0.75 : 1));

/** Where each thing sits if a place has no proper spots for them: the bags in a row, the rest behind. side: along the row, back: away from you. */
const ROW = { bag: [-0.55, 0], oxygen: [0, 0], aed: [0.55, 0], board: [0, 0.95], ked: [-1.2, 0.25], chair: [1.2, 0.3] };

export function createHaul(G) {
  const { S, say, npcSay, log, no, sfx, prop, player, camera, scene } = G; let held = [], box = null;
  const mine = () => S.haul, at = (id) => G.props.find((p) => p.post === id), here = (id) => S.kit.has(id) || S.gear.has(id) || !!S.evac?.got[id] || (id === 'aed' && !!S.aed);
  const gone = (id) => here(id) || mine().includes(id), coming = (id) => G.partner?.job?.item === id || !!G.partner?.queue.some((j) => j.item === id);
  const post = () => { const w = G.world, p = S.duty && w?.packs; return p && { x: p.x - w.shift.x, z: p.z - w.shift.z, sx: w.start.x - w.shift.x, sz: w.start.z - w.shift.z }; }, wall = () => G.props.find((p) => p.wall);
  const near = () => { const p = post(), d = p ? Math.min(Math.hypot(player.x - p.x, player.z - p.z), Math.hypot(player.x - p.sx, player.z - p.sz)) : 9; return d < 2.6 && d < Math.hypot(player.x, player.z) - 1; }; // in a small flat the post is only a few steps from them

  /** A new call: nothing in your hands, and everything back in its place. */
  function reset() { clear(); S.haul = []; S.gear = new Set(); box = null; }
  function clear() { held.forEach((o) => o.removeFromParent()); held = []; }
  /** Everything at the post, each where the place keeps it. */
  function stock() {
    const w = G.world, p = w.packs; if (!p) return; const a = p.yaw, ax = Math.sin(a), az = Math.cos(a), bx = p.x - w.start.x, bz = p.z - w.start.z, l = Math.hypot(bx, bz) || 1;
    for (const { id, name } of STORE) {
      const s = w.slots?.[id], [d, b] = ROW[id], x = s?.x ?? p.x + ax * d + (bx / l) * b, z = s?.z ?? p.z + az * d + (bz / l) * b, q = prop('post:' + id, name, G.model(id), x, z, s?.yaw ?? a + Math.PI / 2, s?.y ?? w.height(x, z)); q.group.rotation.order = 'YXZ'; if (s) { q.group.rotation.x = s.tilt ?? 0; q.group.rotation.z = s.roll ?? 0; }
      q.post = id; q.use = () => (!S.walked ? pick(id) : take(id));
    }
  }
  /** The AED on the wall, for when there's nobody to send. */
  function hang() {
    const w = G.world; if (!w.aedAt || S.sit?.far) return; const b = w.aedBox?.(), a = w.aedAt(), p = b ?? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ x: a.x + Math.sin(i * 0.785) * 0.6, z: a.z + Math.cos(i * 0.785) * 0.6 })).find((q) => w.free(q.x, q.z, 0.25)) ?? a; // beside where people stand to reach it
    const o = G.cabinet(!b), q = prop('wall', 'AED', o, p.x, p.z, b?.yaw ?? (Math.hypot(a.x - p.x, a.z - p.z) > 0.1 ? Math.atan2(a.x - p.x, a.z - p.z) : Math.atan2(-p.x, -p.z)), b?.y ?? w.height(p.x, p.z)); q.wall = true; q.take = (on = true) => o.userData.open(on); q.use = () => take('wall');
  }

  /* ---------- before you set off ---------- */
  const count = () => S.kit.size + S.gear.size;
  function pick(id, quiet) {
    const set = isGear(id) ? S.gear : S.kit, on = !set.has(id); if (on && count() >= HANDS * (G.partner ? 2 : 1)) return no('You’ve both got your hands full. Leave something first.'), false;
    on ? set.add(id) : set.delete(id); const p = at(id); if (p) p.group.visible = !on; if (!quiet) { sfx.cloth(); if (S.left) say(`You ${on ? 'take' : 'leave'} the ${called(id)}.`); else G.openPost(); } return true;
  }

  /* ---------- once you've been with them ---------- */
  function take(id) {
    const wallAED = id === 'wall'; if (S.ended || S.over) return; if (G.busy()) return G.claim();
    if (wallAED ? S.aed || G.npcs.some((n) => n.job?.type === 'aed' && n.job.phase === 'back') : here(id)) return no('There’s already one with them.');
    if (mine().includes(id)) return back(id); if (!wallAED && coming(id)) return no('Your partner is already getting that.'); if (mine().length >= HANDS) return no('Your hands are full. Take these to them first.');
    G.putAway(); S.haul.push(id); const p = wallAED ? wall() : at(id); if (p) { if (wallAED) p.take?.(); else p.group.visible = false; }
    if (isGear(id)) G.evac.bringing(id, true); sfx.cloth(); say(`You take the ${called(id)}.`); log('tookSelf', `Went for the ${called(id)} yourself`, { item: id }); show();
  }
  function back(id) { S.haul = mine().filter((x) => x !== id); const p = at(id); if (p) p.group.visible = true; if (isGear(id)) G.evac.bringing(id, false); sfx.drop(); show(); }
  /** You're with the patient again, so it all goes down beside them. */
  function down() {
    if (!mine().length) return; const l = mine(); S.haul = []; clear();
    for (const id of l) { if (isGear(id)) G.evac.arrive(null, id); else if (id === 'wall') { if (!S.aed) { const s = player.x >= 0 ? 1 : -1, q = G.world.near(1.18 * s, 0.12, 0.18, 0.72); G.placeAED(q.x, q.z); } } else G.unpack(id); }
    sfx.drop(); G.redraw();
  }
  /** What you brought from the start goes down with the bags. */
  function unload() { for (const id of S.gear) G.evac.arrive(null, id); S.gear.clear(); }

  /* ---------- getting there and back ---------- */
  /** Walks you there, looking where you're going. Any walking key takes over. */
  function go(x, z, then) {
    if (G.busy()) return void G.claim(); G.hidePanels(); const w = G.world, out = Math.hypot(x, z) > Math.hypot(player.x, player.z), t = (out ? w.trail(x, z).reverse() : w.trail(player.x, player.z)).filter((p) => Math.hypot(p.x, p.z) > 1.7 && Math.hypot(p.x - player.x, p.z - player.z) > 0.9); G.walk(x, z, t, then);
  }
  const toPost = () => { const p = post(); if (!p) return; near() ? G.openPost() : go(p.sx, p.sz, () => { G.face(p.x, p.z); G.openPost(); }); };
  const toWall = () => { const q = wall(); if (S.sit?.far) return no('The nearest one is too far to leave them for.'); if (!q) return; const g = q.group.position, p = G.world.aedAt(), a = q.group.rotation.y, s = [0, 0.5, -0.5, 1, -1].map((k) => ({ x: g.x + Math.sin(a + k) * 0.85, z: g.z + Math.cos(a + k) * 0.85 })).find((f) => G.world.free(f.x, f.z, 0.27)) ?? p; go(s.x, s.z, () => G.face(g.x, g.z, g.y + 1)); };
  const toThem = () => { const l = Math.hypot(player.x, player.z) || 1, q = G.world.near((player.x / l) * 1.25, (player.z / l) * 1.25, 0.28, 1.1); go(q.x, q.z, () => G.face(0, 0)); };
  /** How far off something is, to put on its button. */
  const far = (what) => { const p = what === 'post' ? post() : wall()?.group.position; return p ? Math.round(Math.hypot(p.x - player.x, p.z - player.z)) : null; };
  /** The places you could go for more, in the same order every time. */
  const trips = () => (!S.sit || !S.walked || S.ended ? [] : [...(post() ? [{ label: 'Go to the first aid post', m: far('post'), run: toPost }] : []), ...((wall() || S.sit.far) && !post() && !S.aed && !mine().includes('wall') ? [{ label: 'Go and get an AED', m: S.sit.far ? null : far('wall'), run: toWall }] : [])]);
  /** What's on the shelf for the panel, as you look at it now. */
  const shelf = () => STORE.map((k) => { const before = !S.walked, on = before ? S.kit.has(k.id) || S.gear.has(k.id) : mine().includes(k.id), off = !before && (here(k.id) || coming(k.id)); return { ...k, on, off, note: off ? (here(k.id) ? 'With them' : 'On its way') : on ? 'Taking' : '', run: () => { if (off) return; before ? pick(k.id) : (take(k.id), G.openPost()); } }; });

  /* ---------- what's in your hands ---------- */
  const HOLD = { bag: [0.42, -0.86, -0.62, 0, Math.PI / 2, 0], oxygen: [0.44, -0.86, -0.66, 0, Math.PI / 2, 0], aed: [0.4, -0.78, -0.62, 0, Math.PI / 2, 0], wall: [0.4, -0.78, -0.62, 0, Math.PI / 2, 0], board: [0.43, -0.5, -0.5, 0, 0, Math.PI / 2], ked: [0.46, -0.62, -0.7, 0, 0, Math.PI / 2], chair: [0.66, -1.3, -0.95, 0, 1.25, 0] };
  function show() { clear(); for (const id of mine()) { const o = G.model(id === 'wall' ? 'aed' : id); o.rotation.order = 'YXZ'; scene.add(o); held.push(o); } G.redraw(); tick(); }
  function tick() {
    if (!held.length) return; const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw), sway = Math.sin(player.bob) * 0.018, l = mine();
    held.forEach((o, i) => { const s = i ? -1 : 1, [x, y, z, rx, ry, rz] = HOLD[l[i]], X = x * s, Z = z; o.position.set(camera.position.x + X * cy + Z * sy, camera.position.y + y + sway * s, camera.position.z - X * sy + Z * cy); o.rotation.set(rx + sway, player.yaw + ry * s, rz * s); });
  }
  return { show, reset, stock, hang, pick, take, down, unload, trips, shelf, toThem, toPost, near, tick, count, gone, name: () => mine().map((id) => (id === 'wall' ? 'AED' : STORE.find((x) => x.id === id).name)), get carrying() { return mine()?.length ?? 0; }, slow: () => pace(mine() ?? []), slowOut: () => pace([...S.kit, ...S.gear], true) };
}
