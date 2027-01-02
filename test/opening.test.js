import { test, before } from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises'; import * as THREE from 'three';
globalThis.fetch = async (u) => new Response(await readFile(new URL(`../${u}`, import.meta.url))); THREE.TextureLoader.prototype.loadAsync = async () => new THREE.Texture();
let n_ = 77; Math.random = () => ((n_ = (n_ * 48271) % 2147483647) / 2147483647); // the same people every time
const { Human, POSES, loadLibrary, loadLook } = await import('../src/body.js'), { makePerson } = await import('../src/people.js'), O = await import('../src/opening.js'); before(() => loadLibrary('assets/people/'));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), joint = (h, n) => h.bone(n).getWorldPosition(V());
const human = async (o, pose) => { const person = makePerson(o); await loadLook(person.look); return new Human({ person, pose }); };
/** The heel of a hand. */
const heel = (a, k) => { const l = k.toLowerCase(), h = a.h, q = h.bone('hand_' + l).getWorldQuaternion(new THREE.Quaternion()).multiply(h.fix[h.id['hand_' + l]].clone().invert()), { a0, n0 } = a.m[k]; return joint(h, 'hand_' + l).add(a0.clone().multiplyScalar(0.042).addScaledVector(n0, 0.022).multiplyScalar(h.scale).applyQuaternion(q)); };

test('someone’s own time can slow, freeze and start again, without a jump', () => {
  const c = O.clockOf([[0, 1], [2, 1], [3, 0], [6, 0], [6.5, 1]]); assert.equal(c(0), 0); assert.ok(Math.abs(c(2) - 2) < 1e-9 && Math.abs(c(3) - 2.5) < 1e-9 && Math.abs(c(6) - c(3)) < 1e-9 && Math.abs(c(7.5) - 3.75) < 1e-9); for (let t = 0; t < 8; t += 0.01) { const d = c(t + 0.01) - c(t); assert.ok(d >= -1e-12 && d <= 0.01 + 1e-9); }
});
test('the camera goes through its points, and neither its speed nor its acceleration jumps', () => {
  const T = [0, 1, 2.5, 3, 6], P = [[0, 0, 0], [4, 1, 0], [5, 3, -2], [9, 1, 1], [0, 2, 3]], f = O.curve(T, P), e = 1e-4; T.forEach((t, i) => f(t).forEach((v, d) => assert.ok(Math.abs(v - P[i][d]) < 1e-9)));
  const v = (t) => (f(t + e)[0] - f(t - e)[0]) / (2 * e), a = (t) => (f(t + e)[0] - 2 * f(t)[0] + f(t - e)[0]) / e ** 2; for (const t of [1, 2.5, 3]) { assert.ok(Math.abs(v(t - 2 * e) - v(t + 2 * e)) < 0.05); assert.ok(Math.abs(a(t - 2 * e) - a(t + 2 * e)) < 0.5, `${a(t - 2 * e)} ${a(t + 2 * e)}`); } assert.ok(Math.abs(v(e)) < 0.01);
});
test('the menu’s camera is the one in game.js', async () => {
  const s = await readFile(new URL('../src/game.js', import.meta.url), 'utf8'), own = s.includes('menuView('), m = s.match(/const a = (0\.72 \+ [^,]+), c = Math\.cos\(a\), s = Math\.sin\(a\); camera\.position\.set\(([^;]+)\); camera\.lookAt\(([^;]+)\);/); assert.ok(own || m, 'the menu’s camera has moved: change menuView to match'); if (own) return;
  for (const ms of [0, 5e3, 91234]) { const [p, l] = new Function('ms', `const a = ${m[1]}, c = Math.cos(a), s = Math.sin(a); return [[${m[2]}], [${m[3]}]];`)(ms), c = new THREE.PerspectiveCamera(); c.position.set(...p); c.lookAt(...l); const v = O.menuView(ms); assert.ok(v.p.distanceTo(c.position) < 1e-9 && v.q.angleTo(c.quaternion) < 1e-6); }
});
test('compressions: 110 a minute, 5 to 6 cm, and all the way up in between', () => {
  const p = O.compressions({ rate: 110, from: 1 }); let tops = 0, was = 0, up = true; const deep = []; for (let t = 1; t < 61; t += 0.002) { const d = p(t).depth; if (d < 1e-9 && !up) { tops++; up = true; } if (d > 0.04) up = false; if (d < was && p(t - 0.004).depth <= was) deep.push(was); was = d; } assert.ok(tops >= 109 && tops <= 110, `${tops}`); assert.ok(Math.max(...deep) < 0.06 && p(1 + 0.46 * 60 / 110).depth > 0.05);
  for (let n = 0; n < 200; n++) { const d = p(1 + ((n + 0.46) * 60) / 110).depth; assert.ok(d >= 0.05 && d <= 0.06, `${d}`); }
});
test('pushing: straight arms, shoulders over the hands, hands never off the chest, knees never moving, for different bodies', async () => {
  for (const [sex, age] of [['female', 30], ['male', 45], ['male', 64], ['female', 22], ['female', 51], ['male', 28]]) {
    const him = await human({ role: 'patient', sex: 'male', age: 54 }, 'supine'), her = await human({ role: 'bystander', sex, age }, 'stand'), push = O.compressions({ from: 0.5 }), a = new O.Actor(him, { lying: POSES.supine, layers: [O.pushedOn(push)] }), on = a.spot('sternum'), b = new O.Actor(her, { pos: [-0.47, 0, -0.27], yaw: Math.PI / 2, keys: [{ t: 0, pose: O.kneel(), gaze: on }], layers: [O.pushing(push, on)] });
    let elbow = 0, off = 0, lean = 0, knee = null, slid = 0, jump = 0, prev = null; const gap = [];
    for (let t = 0; t < 4; t += 1 / 60) { a.update(t); b.update(t); for (const s of 'lr') { const [A, B, C] = ['upperarm_', 'lowerarm_', 'hand_'].map((n) => joint(her, n + s)); elbow = Math.max(elbow, B.clone().sub(A).angleTo(C.clone().sub(B))); } gap.push(heel(b, 'L').y - on().y); off = Math.max(off, b.short.L, b.short.R);
      const mid = joint(her, 'upperarm_l').add(joint(her, 'upperarm_r')).multiplyScalar(0.5).sub(on()); lean = Math.max(lean, Math.hypot(mid.x, mid.z) / mid.y); const k = joint(her, 'calf_l'); knee ??= k.clone(); slid = Math.max(slid, k.distanceTo(knee)); const now = her.bones.map((x) => x.getWorldPosition(V())); if (prev) now.forEach((p, i) => { jump = Math.max(jump, p.distanceTo(prev[i])); }); prev = now; }
    console.log(`${sex} ${age}: elbow ${((elbow * 180) / Math.PI).toFixed(1)}°, short ${(off * 1000).toFixed(1)} mm, heel to chest ${(Math.min(...gap) * 1000).toFixed(1)}–${(Math.max(...gap) * 1000).toFixed(1)} mm, lean ${((Math.atan(lean) * 180) / Math.PI).toFixed(1)}°, knee ${(slid * 1000).toFixed(1)} mm, fastest ${(jump * 60).toFixed(2)} m/s, sit ${b.sit.toFixed(2)}`);
    assert.ok(elbow < 0.2, 'elbows'); assert.ok(off < 0.004, 'the hands reach'); assert.ok(Math.max(...gap) - Math.min(...gap) < 0.004, 'hands stay on the chest'); assert.ok(Math.atan(lean) < 0.26, 'shoulders over the hands'); assert.ok(slid < 0.012, 'knees'); assert.ok(jump * 60 < 1.2, 'nothing jumps'); a.dispose(); b.dispose(); }
});
test('walking: the arms swing from the shoulders against the legs, and are never left behind', async () => {
  const h = await human({ role: 'bystander', sex: 'female', age: 29 }, 'stand'), lands = [1, 1.44, 1.9, 2.3], a = new O.Actor(h, { keys: [{ t: 0, hips: [0, 0.91, -1.5], tilt: [0.05, 0, 0] }, { t: 1, hips: [0, 0.91, -1.45] }, { t: 2.3, hips: [0, 0.9, -0.2], tilt: [0.1, 0, 0] }], layers: [O.strolling(lands)] }); let prev = null, far = 0, behind = 0, fast = 0; const swing = [];
  for (let t = 1; t <= 2.3; t += 1 / 60) { a.update(t); const at = ['l', 'r'].map((s) => { const S = joint(h, 'upperarm_' + s), E = joint(h, 'lowerarm_' + s), W = joint(h, 'hand_' + s); behind = Math.max(behind, S.z - W.z); far = Math.max(far, Math.abs(W.x - S.x)); fast = Math.max(fast, prev ? 60 * W.distanceTo(prev[s]) : 0); assert.ok(E.z < Math.max(S.z, W.z) + 0.02 && W.y < E.y, 'elbows bend the right way'); return [s, W, W.z - S.z]; }); prev = Object.fromEntries(at.map(([s, W]) => [s, W])); swing.push(at[0][2] - at[1][2]); }
  assert.ok(behind < 0.3, `a hand trails ${behind.toFixed(2)} m`); assert.ok(far < 0.2, `a hand drifts ${far.toFixed(2)} m sideways`); assert.ok(fast < 3.2, `${fast.toFixed(1)} m/s`); assert.ok(Math.min(...swing) < -0.15 && Math.max(...swing) > 0.1, 'one goes forward as the other goes back'); h.dispose();
});
test('the same moment always looks the same, whatever was shown before, and frozen people are still', async () => {
  const h = await human({ role: 'bystander', age: 30 }, 'stand'), a = new O.Actor(h, { rates: [[0, 1], [2, 1], [2.5, 0]], keys: [{ t: 0 , hips: [0, 0.93, 0], handR: { p: [-0.3, 0.9, 0.2] } }, { t: 1, hips: [0.05, 0.9, 0], tilt: [0.1, 0, 0], handR: { p: [-0.2, 1.4, 0.3] }, over: 0.15 }, { t: 2, hips: [0, 0.93, 0], handR: { p: [-0.3, 1, 0.3] }, hold: true }] }), all = () => h.bones.flatMap((b) => b.quaternion.toArray());
  a.update(1.3); const x = all(); a.update(0.2); a.update(2); a.update(1.3); assert.deepEqual(all(), x); a.update(4); const y = all(), e = h.u.uShut.value; a.update(7.7); assert.deepEqual(all(), y); assert.equal(h.u.uShut.value, e); let was = null; for (let t = 0; t < 2.6; t += 1 / 60) { a.update(t); const now = h.bones.map((b) => b.getWorldPosition(V())); assert.ok(now.every((p) => Number.isFinite(p.x + p.y + p.z))); if (was) assert.ok(Math.max(...now.map((p, i) => p.distanceTo(was[i]))) < 0.05); was = now; } a.dispose();
});

/* The player, with just enough of a page to stand on. */
function stand() {
  const el = (n) => ({ n, kids: [], style: {}, on: {}, setAttribute() {}, append(...k) { this.kids.push(...k); k.forEach((x) => (x.up = this)); }, remove() { if (this.up) this.up.kids = this.up.kids.filter((x) => x !== this); }, addEventListener(k, f) { this.on[k] = f; }, focus() { doc.activeElement = this; } }), before_ = el('button'), doc = { createElement: el, activeElement: before_ }, mount = el('body'); mount.ownerDocument = doc; const keys = {};
  Object.assign(globalThis, { innerWidth: 1280, innerHeight: 720, addEventListener: (k, f) => { (keys[k] ??= new Set()).add(f); }, removeEventListener: (k, f) => keys[k]?.delete(f) }); const drawn = [], game = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(62, 1, 0.04, 260), world: () => null, menu: el('main') }, ends = []; let gone = 0;
  const film = (o = {}) => ({ length: 3, shots: [{ from: 0, to: 3, set: null, path: O.cameraPath([{ t: 0, p: [0, 30, 40], look: [0, 0, 0], fov: 40 }, { t: 3, p: [3, 1.6, 4], look: [0, 1, 0], fov: 50 }], { hand: 1 }), dispose() { gone++; } }], handover: [1.5, 2.9], captions: [[0.5, 1, 'Hello']], ...o });
  const op = O.createOpening({ view: { draw: (s, c) => drawn.push({ s, p: c.position.clone(), q: c.quaternion.clone(), f: c.fov }) }, home: game, mount, done: (h) => ends.push(h) }); const press = (key) => { let stop = false; for (const f of [...(keys.keydown ?? [])]) f({ key, type: 'keydown', preventDefault() {}, stopImmediatePropagation() { stop = true; } }); return stop; };
  const clean = () => mount.kids.length === 0 && Object.values(keys).every((s) => !s.size) && doc.activeElement === before_ && !game.menu.inert && !game.menu.style.opacity && !game.menu.style.visibility && !op.playing && game.scene.children.length === 0; return { op, film, drawn, ends, press, clean, mount, game, gone: () => gone };
}
test('it ends exactly where the menu’s camera is, moving as it moves', () => {
  const s = stand(); s.op.play(s.film()); let ms = 50000, last = null; for (; s.op.frame(ms); ms += 16) last = ms; const d = s.drawn.at(-1), m = O.menuView(last); assert.ok(d.p.distanceTo(m.p) < 1e-9 && d.q.angleTo(m.q) < 1e-6 && Math.abs(d.f - 62) < 1e-9); assert.deepEqual(s.ends, ['end']); assert.ok(s.clean()); assert.equal(s.gone(), 1);
  for (let i = 2; i < s.drawn.length; i++) { const v = s.drawn[i].p.distanceTo(s.drawn[i - 1].p), w = s.drawn[i - 1].p.distanceTo(s.drawn[i - 2].p); assert.ok(Math.abs(v - w) < 0.02, `a jolt at ${i}: ${w} ${v}`); }
});
test('it can be skipped at any moment, by key or button, and nothing is left behind', (ctx) => {
  ctx.mock.timers.enable({ apis: ['setTimeout'] });
  for (const at of [0, 1, 30, 95, 130, 186]) for (const how of ['key', 'button', 'twice']) { const s = stand(); s.op.play(s.film()); let ms = 1000; for (let i = 0; i < at; i++) assert.ok(s.op.frame((ms += 16))); assert.ok(s.press('Enter') && s.press('x') && s.op.playing, 'keys stay away from the menu'); assert.ok(s.game.menu.inert); if (how === 'button') s.mount.kids[1].kids.find((k) => k.n === 'button').on.click({ stopPropagation() {} }); else assert.ok(s.press('Escape')); if (how === 'twice') s.press('Escape'); let n = 0; while (s.op.frame((ms += 16))) assert.ok(++n < 40); if (how === 'twice') assert.equal(n, 0); assert.deepEqual(s.ends, ['skip']); ctx.mock.timers.tick(800); assert.ok(s.clean(), `${at} ${how}`); assert.equal(s.gone(), 1); assert.equal(s.press('Enter'), false); }
});
test('something going wrong leads to the menu, never to a stuck screen', () => { const s = stand(), e = console.error; console.error = () => {}; s.op.play(s.film({ shots: [{ from: 0, to: 3, update() { throw new Error('broken'); }, dispose() {} }] })); assert.equal(s.op.frame(0), false); console.error = e; assert.deepEqual(s.ends, ['error']); assert.ok(s.clean()); });

test('the video plays first, with nothing drawn under it, then melts into the live ending', () => {
  const s = stand(), said = [], box = { n: 'div', style: {}, kids: [], remove() { this.up.kids = this.up.kids.filter((x) => x !== this); this.isConnected = false; }, isConnected: true }, reel = { end: 1, box, sync: (t) => said.push(t), stop: () => said.push('stop'), dispose: () => said.push('gone') };
  s.op.play(s.film({ reel, cuts: [{ t: 1, melt: 0.5, zoom: 0.1 }] })); assert.ok(s.mount.kids[1].kids[0] === box, 'the video lies under the captions and the button'); let ms = 1000; for (; s.op.time < 0.97; ms += 16) s.op.frame(ms); assert.equal(s.drawn.length, 0); assert.ok(said.length > 40 && said.every((x) => x < 1));
  for (; s.op.time < 1.25; ms += 16) s.op.frame(ms); assert.ok(s.drawn.length > 5 && said.includes('stop')); assert.ok(+box.style.opacity > 0.2 && +box.style.opacity < 0.8, box.style.opacity); for (; s.op.time < 1.6; ms += 16) s.op.frame(ms); assert.equal(box.isConnected, false); while (s.op.frame(ms)) ms += 16; assert.equal(said.at(-1), 'gone'); assert.ok(s.clean());
  const q = stand(); said.length = 0; box.isConnected = true; q.op.play(q.film({ reel })); q.op.frame(1000); q.op.frame(1016); q.op.skip(); q.op.skip(); assert.deepEqual(q.ends, ['skip']); assert.equal(said.at(-1), 'gone');
});
test('the video is kept in step with the film', async () => {
  const el = { paused: true, currentTime: 0, style: {}, setAttribute() {}, removeAttribute() {}, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; }, load() { this.oncanplaythrough?.(); } }, was = [globalThis.fetch, globalThis.document], seen = []; globalThis.document = { createElement: (n) => (n === 'video' ? el : { setAttribute() {}, append() {}, style: {} }) };
  globalThis.fetch = async () => new Response(new Uint8Array(5000), { headers: { 'content-length': '5000' } }); const { loadReel } = await import('../src/opening-reel.js'), r = await loadReel({ url: 'x', size: 1, end: 43 }, { progress: (k) => seen.push(k) }); [globalThis.fetch, globalThis.document] = was; assert.equal(seen.at(-1), 1);
  r.sync(0); assert.equal(el.paused, false); el.currentTime = 5; r.sync(5.1); assert.ok(el.playbackRate > 1 && el.playbackRate <= 1.1); r.sync(4.95); assert.ok(el.playbackRate < 1); r.sync(8); assert.ok(Math.abs(el.currentTime - 8.05) < 1e-9); r.hold(true); r.sync(9); assert.equal(el.paused, true); r.dispose();
});
test('both videos are as big as the game says, so the percentage is right', async () => {
  const { stat } = await import('node:fs/promises'), { REEL, CALM_REEL } = await import('../src/opening-script.js'); for (const r of [REEL, CALM_REEL]) assert.equal(r.size, (await stat(new URL(`../${r.url}`, import.meta.url))).size, r.url);
});
test('looking at something never moves it', async () => {
  const { readFile } = await import('node:fs/promises'), src = await readFile(new URL('../src/opening.js', import.meta.url), 'utf8');
  assert.match(src, /typeof g === 'function' \? g\(\)\.clone\(\)/, 'the place is copied before it is blended with the next one');
});
