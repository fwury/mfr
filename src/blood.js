// Bleeding you can read at a glance: an artery spurts bright red with each heartbeat, a vein runs dark and steady, small vessels ooze.
// Blood runs downhill over the body, soaks clothes, drips off and spreads on the ground. Everything follows P.wound.flow, so pressure, dressings and tourniquets show straight away.
// One of these draws one wound. For a second or third wound on the same body, give it its own: createBlood(scene, renderer, { id: 1, of: (P) => P.cuts?.[0] })
//   const blood = createBlood(scene, renderer);  blood.update(P, patient, world, { gdt, dt, fast });  blood.level = 'full' | 'less';  blood.quality = 'high' | 'low'
import * as THREE from 'three';
import { getBin } from './assets.js';

const V3 = THREE.Vector3, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), TRAILS = 4, PTS = 12, POOLS = 4, SPAN = 2.8;
const COLOR = { artery: [0.52, 0.006, 0.010], vein: [0.115, 0.002, 0.007], capillary: [0.27, 0.007, 0.009] };

/** How strongly blood leaves with the heartbeat: a sharp rise, then it falls away before the next one. */
export const pulseAt = (beat) => { const f = ((beat % 1) + 1) % 1; return f < 0.1 ? f / 0.1 : Math.exp(-(f - 0.1) / 0.17); };
/** Speed of an arterial jet in metres a second. None once it's pressed, padded or covered, or when the heart stops. It weakens as volume falls. */
export function jetSpeed(P, bare = true, w = P.wound) {
  if (!w || w.vessel !== 'artery' || P.arrest || !bare) return 0; const d = P.dressings?.[w.region]; if (d?.pad || d?.wrap) return 0;
  return 2.7 * Math.sqrt(clamp((w.flow ?? 0) / 230, 0, 1.3)) * clamp((P.volume - 2300) / 2500, 0.15) * clamp(1 - (w.held ?? 0) / 0.45);
}
/** How far blood has run over the skin, in metres, for this much lost. */
export const reach = (ml) => 0.02 + 0.055 * Math.sqrt(Math.max(0, ml));
export const poolRadius = (ml) => 0.0125 * Math.sqrt(Math.max(0, ml));

/* ---------- on the body: drawn by the body's own materials, so it bends and breathes with them ---------- */
const HEAD = `
uniform vec4 uBt[${TRAILS * PTS}], uBr[${TRAILS}], uBb[${TRAILS}], uBw; uniform vec3 uBc; uniform float uBs; // points and distance along; how far, width, points, freshness; bounds; well: size, pulse, freshness, ripple. uBs: how far clothes are soaked
vec4 bloodAt(vec3 p, vec3 N, float wide) { // cover, thickness, distance along, freshness
  vec4 o = vec4(0.0); vec3 m = p + 0.006 * (vec3(n3(p * 55.0), n3(p * 55.0 + 7.0), n3(p * 55.0 + 13.0)) - 0.5);
  for (int t = 0; t < ${TRAILS}; t++) {
    vec4 R = uBr[t]; if (R.x <= 0.0 || distance(p, uBb[t].xyz) > uBb[t].w + 0.02 * wide) continue; float best = 9.0, at = 0.0;
    for (int i = 0; i < ${PTS - 1}; i++) {
      vec4 a = uBt[t * ${PTS} + i], b = uBt[t * ${PTS} + i + 1]; if (a.w > R.x) break;
      vec3 e = b.xyz - a.xyz, q = m - a.xyz; float u = clamp(dot(q, e) / max(1e-7, dot(e, e)), 0.0, 1.0), s = mix(a.w, b.w, u); vec3 f = q - e * u; f -= N * clamp(dot(f, N), -0.012, 0.012);
      float d = length(f); d = s > R.x ? length(vec2(d, s - R.x)) : d; float back = max(0.0, R.x - s), w = R.y * wide * (0.62 + 0.75 * n3(p * 48.0 + float(t) * 9.0)) * (1.0 + 0.55 * exp(-back * back / 0.00006));
      d /= w; if (d < best) { best = d; at = s; }
    }
    float c = 1.0 - smoothstep(0.80, 1.0, best); if (c > o.x) o = vec4(c, R.y * sqrt(max(0.0, 1.0 - best * best)), at, R.w);
  }
  return o; }
`;
const BODY = (cloth) => `
{ vec3 p = vRest, N = normalize(cross(dFdx(p), dFdy(p))); vec4 b = bloodAt(p, N, ${cloth ? '3.2' : '1.0'}); vec3 c = diffuseColor.rgb;
  float d = distance(p, uWound) + 0.004 * (n3(p * 130.0) - 0.5), r = uBw.x * (1.0 + 0.3 * uBw.y), well = uBw.x > 0.0 ? 1.0 - smoothstep(r * 0.82, r, d) : 0.0;
${cloth ? `  float k = max(b.x * 0.93, 0.95 * (1.0 - smoothstep(uBs * 0.8, uBs, distance(p, uWound) + uBs * (0.9 * (n3(p * 26.0) - 0.5) + 0.35 * (n3(p * 80.0) - 0.5))))); c = mix(c, c * 0.08 + uBc * 0.24 + vec3(0.012, 0.0, 0.0), k); gWet = max(gWet, k * (0.35 + 0.65 * b.w)); // cloth drinks it in and darkens`
    : `  float dry = 1.0 - b.w, rip = 1.0 + 0.22 * uBw.y * sin(b.z * 70.0 - uBw.w); vec3 wet = uBc * rip * (0.72 + 0.5 * n3(p * 60.0));
  c = mix(c, mix(wet, uBc * 0.3 + vec3(0.03, 0.004, 0.003), dry * 0.8) * mix(1.35, 0.8, clamp(b.y / 0.004, 0.0, 1.0)), 0.96 * b.x); gWet = max(gWet, b.x * b.w); gH += 0.55 * b.y * b.w;
  c = mix(c, uBc * (0.85 + 0.35 * uBw.y), well * 0.97 * uBw.z); gWet = max(gWet, well * uBw.z); gH += uBw.z * (0.0022 + 0.003 * uBw.y) * sqrt(max(0.0, 1.0 - d * d / (r * r + 1e-6)));`}
  diffuseColor.rgb = c; }
`;
function uniforms() {
  const v = (n) => Array.from({ length: n }, () => new THREE.Vector4());
  return { uBt: { value: v(TRAILS * PTS) }, uBr: { value: v(TRAILS) }, uBb: { value: v(TRAILS) }, uBw: { value: new THREE.Vector4() }, uBc: { value: new V3() }, uBs: { value: 0 }, uBo: { value: new V3() } };
}
/** Each wound after the first has its own names in the shader, and its own middle. */
const named = (glsl, id) => (id ? glsl.replace(/\buWound\b/g, 'uBo').replace(/\b(uB[trbwcso]|bloodAt)\b/g, `$1${id}`).replace(/uniform vec3 uBc(\d)/, 'uniform vec3 uBo$1, uBc$1') : glsl);
function wear(m, u, cloth, id) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = function (s, r) { was.call(this, s, r); for (const k in u) s.uniforms[id ? k + id : k] = u[k]; s.fragmentShader = s.fragmentShader.replace('void main() {', named(HEAD, id) + 'void main() {').replace('#include <roughnessmap_fragment>', named(BODY(cloth), id) + '#include <roughnessmap_fragment>'); };
  m.customProgramCacheKey = () => key + '-blood' + id; m.needsUpdate = true;
}

/* ---------- which way blood runs ---------- */
let NET;
/** The body's surface as points and their neighbours, two rings out. The same for everyone. */
function net(patient) {
  if (NET) return NET; const { tri, rv } = getBin('base'), n = 13380, first = new Int32Array(n).fill(-1), near = Array.from({ length: n }, () => new Set()), faces = Array.from({ length: n }, () => []);
  for (let i = rv.length - 1; i >= 0; i--) first[rv[i]] = i;
  for (let t = 0; t < tri.length; t += 3) { const f = [rv[tri[t]], rv[tri[t + 1]], rv[tri[t + 2]]]; f.forEach((a, k) => { near[a].add(f[(k + 1) % 3]); near[a].add(f[(k + 2) % 3]); faces[a].push([f[(k + 1) % 3], f[(k + 2) % 3]]); }); }
  const A = patient.skin.geometry.attributes.aRest, rest = Array.from({ length: n }, (_, i) => (first[i] < 0 ? null : [A.getX(first[i]), A.getY(first[i]), A.getZ(first[i])]));
  return (NET = { first, near, faces, rest });
}
const closest = (N, p) => { let b = 0, d = 9; N.rest.forEach((q, i) => { if (!q) return; const e = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (e < d) { d = e; b = i; } }); return b; };

export function createBlood(scene, renderer, { id = '', of = (P) => P.wound } = {}) {
  const U = uniforms(), T = { v: new V3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new V3(), up: new V3(0, 1, 0) };
  let level = 'full', quality = 'high', wound = null, man = null, place = null, start = 0, shed = 0, spread = 0, given = 0, trails = [], look = 0, facing = null, fresh = 1, owed = 0, drip = 0, idle = 0, age = 0;

  /* drops in the air */
  const MAX = 260, drops = [], air = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.08, envMapIntensity: 1.2 }), MAX);
  air.count = 0; air.frustumCulled = false; air.castShadow = false; air.visible = false; scene.add(air);

  /* the ground: every drop is stamped into one picture seen from above, and pools are worked out on top of it */
  let rt = null; const cam = new THREE.OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 0, 2), pad = new THREE.Scene(), QUADS = 96;
  const stamp = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, toneMapped: false,
    vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; void main() { float k = max(0.0, 1.0 - dot(v, v)); gl_FragColor = vec4(k * 0.62); }' }), QUADS);
  stamp.frustumCulled = false; pad.add(stamp); const queue = [];
  const G = { uField: { value: null }, uPool: { value: Array.from({ length: POOLS }, () => new THREE.Vector4()) }, uBc: U.uBc, uSoft: { value: 0 }, uTexel: { value: 1 / 1024 } }, pools = [];
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(SPAN, SPAN, 40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 0.1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  floor.receiveShadow = true; floor.visible = false; floor.frustumCulled = false; floor.renderOrder = 1; scene.add(floor);
  floor.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, G); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vB; uniform sampler2D uField; uniform vec4 uPool[${POOLS}]; uniform vec3 uBc; uniform float uSoft, uTexel; float gB = 0.0;
float hB(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float nB(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(hB(i), hB(i + vec2(1, 0)), f.x), mix(hB(i + vec2(0, 1)), hB(i + vec2(1, 1)), f.x), f.y); }
float blood(vec2 p) { float v = texture2D(uField, vec2(p.x, -p.y) / ${SPAN.toFixed(1)} + 0.5).r;
  for (int i = 0; i < ${POOLS}; i++) { float r = uPool[i].z; if (r <= 0.0) continue; vec2 q = p - uPool[i].xy; float d = length(q) / r + 0.62 * (nB(p * 6.0 + uPool[i].w) - 0.5) + 0.2 * (nB(p * 22.0) - 0.5); v += 1.25 * (1.0 - smoothstep(0.80, 1.0, d)); }
  return v; }`)
      .replace('#include <map_fragment>', `gB = blood(vB) - uSoft * 0.3 * nB(vB * 160.0); if (gB < 0.12) discard; { float thick = smoothstep(0.14, 0.7, gB); diffuseColor = vec4(uBc * mix(0.62, 0.2, thick) * mix(1.0, 0.6, uSoft), smoothstep(0.12, 0.22, gB) * mix(0.86, 0.985, thick) * mix(1.0, 0.8, uSoft)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.07, 0.85, uSoft);')
      .replace('#include <normal_fragment_maps>', `if (uSoft < 0.5) { float e = 0.003, x = min(1.0, blood(vB + vec2(e, 0.0))) - min(1.0, blood(vB - vec2(e, 0.0))), z = min(1.0, blood(vB + vec2(0.0, e))) - min(1.0, blood(vB - vec2(0.0, e))); normal = normalize(normal + (viewMatrix * vec4(-x, 0.0, -z, 0.0)).xyz * 0.55); }`);
  };
  const target = () => { const n = quality === 'low' ? 512 : 1024; if (rt?.width === n) return; rt?.dispose(); rt = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false }); G.uField.value = rt.texture; G.uTexel.value = 1 / n; wipe(); };
  /** Draw into the ground picture without disturbing anything else the renderer is set up to do. */
  function paint(f) { const was = renderer.getRenderTarget(), auto = renderer.autoClear, sh = renderer.shadowMap.autoUpdate, col = renderer.getClearColor(new THREE.Color()).clone(), al = renderer.getClearAlpha(); renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); f(); renderer.setRenderTarget(was); renderer.setClearColor(col, al); renderer.autoClear = auto; renderer.shadowMap.autoUpdate = sh; }
  const wipe = () => paint(() => { renderer.setClearColor(0, 0); renderer.clear(true, false, false); });
  function print() {
    if (!queue.length) return; const n = Math.min(QUADS, queue.length);
    for (let i = 0; i < n; i++) { const d = queue.shift(); T.m.compose(T.v.set(d.x, -d.z, -1), T.q.setFromAxisAngle(T.s.set(0, 0, 1), d.a), T.s.set(d.r * d.l, d.r, 1)); stamp.setMatrixAt(i, T.m); }
    stamp.count = n; stamp.instanceMatrix.needsUpdate = true; paint(() => renderer.render(pad, cam));
  }
  /** A drop meets the ground at (x, z) in the world. */
  function splat(x, z, r, vx = 0, vz = 0) {
    x -= floor.position.x; z -= floor.position.z; const v = Math.hypot(vx, vz), l = 1 + Math.min(1.6, v * 0.8), a = Math.atan2(-vz, vx); queue.push({ x, z, r, l, a });
    if (level === 'full' && r > 0.006 && Math.random() < 0.4) { const t = Math.random() * 6.3, k = r * (1.6 + Math.random() * 2); queue.push({ x: x + Math.cos(t) * k + vx * 0.012, z: z + Math.sin(t) * k + vz * 0.012, r: r * 0.3, l: 1.2, a }); }
    if (queue.length > 400) queue.length = 400;
  }
  /** Blood gathers here. Close to a pool it joins it, further off it starts another. */
  function gather(x, z, ml) {
    if (!(ml > 0)) return; x -= floor.position.x; z -= floor.position.z; let p = pools.find((q) => Math.hypot(q.x - x, q.z - z) < 0.16 + poolRadius(q.ml) * 0.7);
    if (!p) { if (pools.length < POOLS) pools.push((p = { x, z, ml: 0, seed: Math.random() * 40 })); else p = pools.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b)); } p.ml += ml;
  }
  function settle() { // lay the ground picture under the wound
    const at = man.surfaceWorld(wound.pt); floor.position.set(at.x, 0, at.z); const p = floor.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (place?.height?.(at.x + p.getX(i), at.z + p.getZ(i)) ?? 0) + 0.006); p.needsUpdate = true;
    floor.userData.shift = [place?.shift?.x ?? 0, place?.shift?.z ?? 0]; G.uSoft.value = place?.soaks?.(at.x, at.z) ? 1 : 0;
  }
  const ground = (x, z) => place?.height?.(x, z) ?? 0;

  /* ----- where it runs ----- */
  const at = (v, out) => man.skinned(man.skin, NET.first[v], out);
  function normal(v) { const n = new V3(), a = at(v, new V3()), b = new V3(), c = new V3(); for (const [i, j] of NET.faces[v]) n.add(at(i, b).sub(a).cross(at(j, c).sub(a))); return n.normalize(); }
  /** Follow the steepest way down from a point until it leaves the body or meets the ground. */
  function run(from, turn) {
    const seen = new Set(), pos = new Map(), P = (v) => { let p = pos.get(v); if (!p) pos.set(v, (p = at(v, new V3()))); return p; }, path = from === start ? [start] : [start, from], way = new V3(turn * 0.35, 0, turn * 0.2); let v = from, end = 'drip';
    for (let len = 0; path.length < 90 && len < 0.75; ) {
      seen.add(v); const a = P(v); if (a.y < ground(a.x, a.z) + 0.016) { end = 'ground'; break; } let best = -1, top = 0.02;
      const ring = new Set(NET.near[v]); for (const n of NET.near[v]) for (const m of NET.near[n]) ring.add(m);
      for (const n of ring) { if (seen.has(n) || NET.first[n] < 0) continue; const b = P(n), l = b.distanceTo(a); if (l < 1e-4 || l > 0.05) continue; const k = (a.y - b.y) / l; if (k < -0.02) continue; const s = k + 0.12 * T.v.copy(b).sub(a).divideScalar(l).dot(way); if (s > top) { top = s; best = n; } }
      if (best < 0) break; const b = P(best), l = b.distanceTo(a); way.lerp(T.v.copy(b).sub(a).divideScalar(l), 0.5); len += l; path.push((v = best));
    }
    return { path, end };
  }
  /** Smooth a run of points and lay it out as PTS evenly spaced ones on the chart. */
  function lay(t, i) {
    let p = t.path.map((v) => new V3(...NET.rest[v])); for (let n = 0; n < 2; n++) p = p.map((q, k) => (k && k < p.length - 1 ? q.clone().multiplyScalar(2).add(p[k - 1]).add(p[k + 1]).divideScalar(4) : q));
    const s = [0]; for (let k = 1; k < p.length; k++) s.push(s[k - 1] + p[k].distanceTo(p[k - 1])); t.len = s.at(-1); const mid = new V3(), out = [];
    for (let j = 0, k = 0; j < PTS; j++) { const w = (t.len * j) / (PTS - 1); while (k < s.length - 2 && s[k + 1] < w) k++; const q = p.length > 1 ? p[k].clone().lerp(p[k + 1], clamp((w - s[k]) / Math.max(1e-6, s[k + 1] - s[k]))) : p[0].clone(); U.uBt.value[i * PTS + j].set(q.x, q.y, q.z, w); out.push(q); mid.add(q); }
    mid.divideScalar(PTS); U.uBb.value[i].set(mid.x, mid.y, mid.z, Math.max(...out.map((q) => q.distanceTo(mid))) + 0.02);
  }
  const keep = (i, j) => { for (let k = 0; k < PTS; k++) U.uBt.value[j * PTS + k].copy(U.uBt.value[i * PTS + k]); U.uBb.value[j].copy(U.uBb.value[i]); };
  function trace(first) {
    const n = wound.vessel === 'artery' ? 3 : wound.vessel === 'vein' ? 2 : 1;
    if (!first && age > 4 && trails[0]?.front > 0.03) { keep(0, TRAILS - 1); trails[TRAILS - 1] = { ...trails[0], old: true }; } // what has already run stays behind when they're moved, once they've come to rest
    const a = at(start, new V3()), side = normal(start).cross(T.up), rim = [start, ...NET.near[start]]; if (side.length() < 0.2) side.set(1, 0, 0); side.normalize();
    const ends = [start, ...[1, -1].map((s) => rim.reduce((x, y) => (at(y, T.v).sub(a).dot(side) * s > at(x, T.s).sub(a).dot(side) * s ? y : x)))];
    for (let i = 0; i < TRAILS - 1; i++) { trails[i] = i < n ? { ...run(ends[i], [0, 1, -1][i]), front: 0, width: 0, share: [1, 0.72, 0.5][i] } : null; if (trails[i]) lay(trails[i], i); }
    facing = down();
  }
  /** Which way is down, as the wound's part of the body feels it. */
  const down = () => { const n = normal(start), a = at(start, new V3()), o = at([...NET.near[start]][0], new V3()).sub(a).normalize(); return [n.y, o.y]; };

  function begin(P, patient, world) {
    clear(); wound = of(P); U.uBo.value.set(...wound.pt.rest); man = patient; place = world; net(patient); start = closest(NET, wound.pt.rest); const on = (patient.bled ??= {}); if (!on['w' + id]) { on['w' + id] = true; wear(patient.skin.material, U, false, id); for (const c of patient.cloth) wear(c.material, U, true, id); }
    target(); settle(); trace(true); age = 0; shed = 5 + (wound.rate ?? 60) * 0.12; spread = wound.spread ?? 0; given = 0; fresh = 1; for (const t of trails) if (t) t.front = Math.min(t.len, reach(shed) * t.share); // it was bleeding before you got here
    floor.visible = true;
  }
  function clear() { wound = null; man = null; trails = []; pools.length = drops.length = queue.length = 0; air.count = 0; air.visible = floor.visible = false; owed = drip = 0; U.uBw.value.set(0, 0, 0, 0); U.uBr.value.forEach((r) => r.set(0, 0, 0, 0)); G.uPool.value.forEach((p) => p.set(0, 0, 0, 0)); if (rt) wipe(); }

  function drop(p, v, r, age = 0) { if (drops.length >= (quality === 'low' ? 90 : MAX)) return false; const d = { p: p.clone().addScaledVector(v, age), v: v.clone(), r, t: 0 }; d.p.y -= 4.9 * age * age; d.v.y -= 9.81 * age; drops.push(d); return true; }

  const caps = [];
  /** The body as simple capsules, for spray to land on. */
  function shapes() { man.proxies.forEach((m, i) => { const c = (caps[i] ??= { a: new V3(), b: new V3(), r: 0, skip: false }), g = m.geometry.parameters, h = (g.height ?? g.length ?? 0) / 2; c.a.set(0, h, 0).applyMatrix4(m.matrixWorld); c.b.set(0, -h, 0).applyMatrix4(m.matrixWorld); c.r = g.radius * 0.94; c.skip = m.userData.region === wound.region; }); }
  const hits = (p) => caps.some((c) => { if (c.skip) return false; const ex = c.b.x - c.a.x, ey = c.b.y - c.a.y, ez = c.b.z - c.a.z, x = p.x - c.a.x, y = p.y - c.a.y, z = p.z - c.a.z, u = clamp((x * ex + y * ey + z * ez) / (ex * ex + ey * ey + ez * ez || 1)); return (x - ex * u) ** 2 + (y - ey * u) ** 2 + (z - ez * u) ** 2 < c.r * c.r; });

  /** gdt: seconds that passed for the patient. dt: seconds on screen. fast: time is being skipped, so nothing is seen flying. */
  function update(P, patient, world, { gdt = 0, dt = gdt, fast = gdt > dt * 1.5 } = {}) {
    if (!of(P)?.pt) { if (wound) clear(); return; } if (of(P) !== wound || patient !== man || world !== place) begin(P, patient, world);
    const w = wound, flow = w.flow ?? 0, k = clamp(flow / 230, 0, 1.4), art = w.vessel === 'artery', d = P.dressings?.[w.region], covered = !!(d?.pad || d?.wrap), beat = P.arrest || !art ? 0 : pulseAt(P.beat ?? 0), bare = patient.bare(w.region);
    if (floor.userData.shift && place?.shift) { const [x, z] = floor.userData.shift, dx = place.shift.x - x, dz = place.shift.z - z; if (dx || dz) { floor.position.x -= dx; floor.position.z -= dz; floor.userData.shift = [place.shift.x, place.shift.z]; } }
    if ((w.spread ?? 0) < spread - 0.02) { shed = 0; for (const t of trails) if (t) t.front = 0; } spread = w.spread ?? 0; // wiped or rinsed
    age += dt; look += dt; if (look > 0.4) { look = 0; const f = down(); if (Math.abs(f[0] - facing[0]) > 0.3 || Math.abs(f[1] - facing[1]) > 0.35) { if (++idle > 1) { idle = 0; trace(); if (age > 4) shed = Math.min(shed, 4); else for (const t of trails) if (t) t.front = Math.min(t.len, reach(shed) * t.share); } } else idle = 0; }
    // colour: short of oxygen, even an artery runs darker
    const C = COLOR[w.vessel] ?? COLOR.capillary, V = COLOR.vein, low = art ? clamp((90 - P.o2) / 45) * 0.7 : 0; U.uBc.value.set(...C.map((c, i) => c + (V[i] - c) * low)); air.material.color.setRGB(...U.uBc.value);
    fresh += ((flow > 4 ? 1 : 0) - fresh) * (1 - Math.exp(-gdt / (flow > 4 ? 2 : 90)));
    shed += (flow * gdt) / 60;
    const well = covered ? 0 : (w.at ? 0.0032 : 0.007 + 0.009 * Math.sqrt(k)); if (!id) patient.woundR = Math.min(patient.woundR || 1, (0.011 + 0.014 * spread) * (w.at ? 0.3 : 1)); U.uBs.value = (0.02 + 0.05 * spread) * (w.at ? 0.5 : 1); U.uBw.value.set(well, beat, clamp(0.25 + flow / 25) * fresh, ((P.beat ?? 0) % 1000) * 6.283);
    let out = 0; trails.forEach((t, i) => { if (!t) return U.uBr.value[i].set(0, 0, 0, 0);
      if (!t.old) { const most = Math.min(t.len, reach(shed) * t.share), go = 0.012 + 0.1 * Math.sqrt(k); if (flow > 1.5) t.front = Math.min(Math.max(t.front, most), t.front + go * gdt * (art ? 0.45 + 1.4 * beat : 1)); t.width = Math.max(t.width, (0.0019 + 0.0036 * Math.sqrt(k)) * (0.6 + 0.4 * t.share)); if (t.front >= t.len - 0.004) out += t.share; }
      U.uBr.value[i].set(t.front, t.width, PTS, t.old ? fresh * 0.35 : fresh); });

    /* an artery spurts */
    const jet = level === 'full' && !fast ? jetSpeed(P, bare, w) : 0; let sprayed = 0;
    if (jet > 0.35 && gdt > 0) {
      const from = at(start, new V3()), n = normal(start), b = Math.floor(P.beat), dir = n.clone().multiplyScalar(0.8).add(T.v.set(0.16 * Math.sin(b * 2.4), 0.45, 0.16 * Math.cos(b * 3.7))).addScaledVector(T.s.copy(n).cross(T.up).normalize(), 0.24).normalize(); from.addScaledVector(n, 0.003);
      owed += (quality === 'low' ? 110 : 420) * beat * dt; sprayed = 0.4;
      const many = Math.floor(owed); for (let j = 0; j < many; j++) { owed--; const age = (dt * (j + Math.random() * 0.6)) / many, // evenly spaced, so it reads as one stream
        f = pulseAt(P.beat - (age * (P.hr || 80)) / 60), stray = Math.random() < 0.18 ? 0.16 : 0.022, s = jet * (0.3 + 0.7 * f) * (0.985 + Math.random() * 0.03), v = dir.clone().multiplyScalar(s); for (const x of ['x', 'y', 'z']) v[x] += (Math.random() - 0.5) * stray * s; drop(from, v, stray > 0.1 ? 0.0009 : 0.0011 + Math.random() * 0.0007, age); }
    }
    /* whatever reaches the end of its run drips off, or spreads where the body meets the ground */
    if (out && flow > 2 && gdt > 0) {
      const ml = (flow * gdt) / 60, runs = trails.filter((t) => t && !t.old && t.front >= t.len - 0.004), spare = clamp((shed - 18) / 20); drip += Math.min(18, flow / 11) * dt;
      for (const t of runs) { const e = at(t.path.at(-1), new V3()), part = (ml * (1 - sprayed) * t.share * spare) / out; if (fast || t.end === 'ground' || level !== 'full') gather(e.x, e.z, part); else t.due = (t.due ?? 0) + part; }
      if (!fast) while (drip >= 1) { drip--; const t = runs[Math.floor(Math.random() * runs.length)]; if (t.end === 'ground') continue; const e = at(t.path.at(-1), new V3()); e.x += (Math.random() - 0.5) * 0.006; e.z += (Math.random() - 0.5) * 0.006; e.y -= 0.004; if (drop(e, T.v.set(0, -0.05, 0), 0.0021 + Math.random() * 0.0006, Math.random() * dt)) { drops.at(-1).ml = t.due ?? 0; t.due = 0; } }
    } else drip = 0;

    /* fly, and land. Spray that meets the body stops there. */
    if (drops.some((q) => q.ml == null)) shapes();
    let n = 0; for (let i = drops.length - 1; i >= 0; i--) { const q = drops[i]; q.t += dt; q.v.y -= 9.81 * dt; q.p.addScaledVector(q.v, dt); const y = ground(q.p.x, q.p.z);
      if (q.p.y <= y + 0.004) { splat(q.p.x, q.p.z, q.r * (q.ml != null ? 3.2 : 1.6 + Math.random() * 1.9), q.v.x, q.v.z); if (q.ml) gather(q.p.x, q.p.z, q.ml); drops.splice(i, 1); } else if (q.t > 3 || (q.t > 0.05 && q.ml == null && hits(q.p))) drops.splice(i, 1); }
    for (const q of drops) { const s = q.v.length(), l = clamp(s * 0.0085 * clamp(1.2 - q.t * 2.2, 0.12), q.r * 1.1, 0.022), w = q.r * (0.75 + 0.4 * clamp(q.t * 2.6));  T.q.setFromUnitVectors(T.up, T.v.copy(q.v).divideScalar(s || 1)); T.m.compose(q.p, T.q, T.s.set(w, l, w)); air.setMatrixAt(n++, T.m); }
    air.count = n; air.visible = n > 0; if (n) air.instanceMatrix.needsUpdate = true;
    G.uPool.value.forEach((v, i) => { const p = pools[i]; if (p) v.set(p.x, p.z, poolRadius(p.ml), p.seed); else v.set(0, 0, 0, 0); }); print();
  }
  return { update, clear, get level() { return level; }, set level(v) { level = v; }, get quality() { return quality; }, set quality(v) { quality = v; if (rt) target(); }, get state() { return { trails, pools, drops: drops.length, shed, pulse: U.uBw.value.y }; },
    dispose() { clear(); rt?.dispose(); for (const o of [air, floor, stamp]) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } air.dispose(); stamp.dispose(); } };
}
