// Puts a place together around the patient. The rest of the game expects the patient at the centre of the world, so the place is moved and turned until the chosen spot is there.
import { makeRoom } from './room.js';
import * as THREE from 'three';
import { Build, loadGround, setBase, skyline, parts, CARS, CANVAS } from './kit.js';
import { station, STATION } from './post.js';
import * as OWN from './places.js';
import { TORONTO_BUILD, TORONTO_NEEDS } from './toronto/build.js';
import { Human, POSES, EYE, SHADE, setDetail, setSnow } from './body.js';
import { REACH } from './render.js';
import { settled } from './scans.js';
import { loadLetters } from './toronto/signs.js';
import { maker, PLACES } from './situations.js';
import { blaze as flames } from './fire.js';
import { COVERS, rain, snow, puddles, soak, findLamps, pools } from './weather.js';
import { cylinder } from './heavy.js';
import { blazeLook, reach, START, SAFE, HOOD } from './extricate.js';
import { createCar } from './car.js';
import { measure, fill, EVEN, shifted, findGlows, off, LIT, blurred, whole } from './light.js';
import { skyOf, skyDome, loadSky } from './sky.js';
import { createWheelchair } from './wheelchair.js';
import { wreckOf, placeWreck } from './wreck.js';

const V3 = THREE.Vector3, PI = Math.PI, BUILD = { ...OWN.BUILD, ...TORONTO_BUILD }, NEEDS = { ...OWN.NEEDS, ...TORONTO_NEEDS };
export const setPlaces = setBase;

/* ---------- sky, light and weather ---------- */
/** Colour grading by time and weather: tint of the shadows, tint of the lights, colour strength. Small, so skin can still be read. */
const MOOD = { morning: { shade: [0.985, 1, 1.02], light: [1.01, 1, 0.985], sat: 1 }, day: { shade: [0.985, 1, 1.02], light: [1.005, 1, 0.99], sat: 1 }, evening: { shade: [0.985, 0.99, 1.03], light: [1.015, 1, 0.97], sat: 0.98 }, night: { shade: [0.96, 0.99, 1.06], light: [1.01, 1, 0.98], sat: 0.88, bloom: 0.85, vig: 0.3 } };
/** Out of the city: dark skies with stars. */
const RURAL = new Set(['cottage', 'ruralroad', 'trail', 'rouge', 'winterwoods', 'orchard', 'fair', 'highway']);
/** Light from all around. Most of the blue is taken out, so shade on skin is never mistaken for cyanosis. */
export function surround(renderer, _, warm) {
  const sc = new THREE.Scene(); { const m = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.BackSide }); sc.add(new THREE.Mesh(new THREE.BoxGeometry(30, 12, 30), [m('#dedbd4', 0.72), m('#dedbd4', 0.5), m(warm ? '#fff0dc' : '#f4f7f8', 2.3), m('#cfc6b8', 0.42), m('#dedbd4', 0.62), m('#dedbd4', 0.5)])); }
  const rt = blurred(renderer).fromScene(sc, 0.03, 0.1, 200); sc.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((x) => x?.dispose()); }); return rt;
}
let DOT; const dot = () => (DOT ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 1, 16, 16, 15); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })());

/* ---------- people in the distance: pictures taken of real bodies ---------- */
export const CAST = ['stand', 'watch', 'stand', 'cheer', 'walk', 'walk', 'run', 'run', 'watch', 'stand', 'walk', 'cheer', 'sit', 'sit', 'sit', 'sit', 'sit', 'sit'], N = 18, CW = 192, CH = 384, WIDE = 1.15, TALL = 2.3;
let atlas = null, shot = null;
/** How high the ground is at a point of a place: the land itself, or whatever is built on it. */
const floorAt = (d, b, x, z) => { let y = d.ground ? d.ground(x, z) : 0; for (const h of b.heights) { const dx = x - h.x, dz = z - h.z, X = dx * Math.cos(h.yaw) - dz * Math.sin(h.yaw), Z = dx * Math.sin(h.yaw) + dz * Math.cos(h.yaw); if (Math.abs(X) > h.hw || Math.abs(Z) > h.hd) continue; y = Math.max(y, Array.isArray(h.h) ? h.h[0] + (h.h[1] - h.h[0]) * (h.along === 'x' ? (X / h.hw + 1) / 2 : (Z / h.hd + 1) / 2) : h.h); } return y; };
/** Photograph a dozen people from three sides, in the background; the crowd appears when it's ready. */
export async function shootCrowd(renderer, people, turn = null) { // turn: wait for this before each person, so that something more urgent can go first
  let on = off(); // the place's own light, off only while a picture is taken: frames of the place, or a whole new place, can come between two people
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-WIDE / 2, WIDE / 2, TALL, 0, 0.1, 20), rt = new THREE.WebGLRenderTarget(CW * N, CH * 3, { type: THREE.HalfFloatType, samples: 4 }); sc.environment = surround(renderer, null, 0).texture; sc.environmentIntensity = 0.8; const l = new THREE.DirectionalLight('#fff', 1.6); l.position.set(1, 3, 3); sc.add(l); on();
  rt.texture.generateMipmaps = true; rt.texture.minFilter = THREE.LinearMipmapLinearFilter; const clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(), auto = renderer.autoClear;
  const flat = people.filter((p) => !p.look.clothes.some((c) => /skirt/.test(c.id))), sitters = flat.length ? flat : people; // skirts don't sit well
  for (let i = 0; i < N; i++) {
    const h = new Human({ person: CAST[i] === 'sit' ? sitters[i % sitters.length] : people[i % people.length], pose: CAST[i] === 'sit' ? (i % 2 ? 'seated' : 'seatedKnees') : 'stand' }), k = CAST[i]; h.life = null; sc.add(h.group); // heads up: there's no patient here to look at
   
    if (k === 'walk' || k === 'run') { const a = k === 'run' ? 0.8 : 0.42, f = i % 2 ? 1 : -1; h.over = { thighL: [-f * a, 0, 0], thighR: [f * a, 0, 0], shinL: [f > 0 ? 0.25 : a * 1.5, 0, 0], shinR: [f > 0 ? a * 1.5 : 0.25, 0, 0], upperArmL: [f * a * 0.8, 0, -0.25], upperArmR: [-f * a * 0.8, 0, 0.25], forearmL: [k === 'run' ? -1.5 : -0.4, 0, 0], forearmR: [k === 'run' ? -1.5 : -0.4, 0, 0] }; }
    if (k === 'cheer') h.over = { upperArmL: [-2.3, 0, -0.5], upperArmR: [-2.5, 0, 0.4], forearmL: [-0.6, 0, 0], forearmR: [-0.4, 0, 0] }; if (k === 'watch') h.over = { upperArmL: [-0.55, 0, 0.15], upperArmR: [-0.55, 0, -0.15], forearmL: [-1.5, 0, 0.9], forearmR: [-1.5, 0, -0.9] };
    for (let t = 0; t < 4; t++) h.update(0.4); 
    on = off(); [0.25, PI / 2, PI].forEach((a, r) => { cam.position.set(Math.sin(a) * 6, 0, Math.cos(a) * 6); cam.lookAt(0, 0, 0); rt.viewport.set(i * CW, r * CH, CW, CH); rt.scissor.set(i * CW, r * CH, CW, CH); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.setClearColor(0x808080, 0); renderer.autoClear = true; renderer.render(sc, cam); });
    renderer.setRenderTarget(null); renderer.setClearColor(clear, alpha); renderer.autoClear = auto; on(); h.dispose(); await new Promise((r) => setTimeout(r, 30)); await turn?.();
  }
  renderer.setClearColor(clear, alpha); renderer.autoClear = auto; shot?.dispose(); shot = rt; atlas = rt.texture; return atlas;
}
/** Nobody in the distance until there are new pictures. */
export const noCrowd = () => { atlas = null; };
class Crowd {
  constructor(group, list, tint) {
    const n = list.length; this.list = list; this.uv = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); const g = new THREE.PlaneGeometry(WIDE, TALL).translate(0, TALL / 2, 0); g.setAttribute('aUv', this.uv); g.setAttribute('aDye', new THREE.InstancedBufferAttribute(Float32Array.from(list, (p) => ((p.ph * 0.61803 * 7) % 1) * 2 * PI), 1));
    const m = new THREE.MeshBasicMaterial({ map: atlas, alphaTest: 0.4, color: tint, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.vertexShader = 'attribute vec4 aUv; attribute float aDye; varying float vDye;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = aUv.xy + uv * aUv.zw; vDye = aDye;');
      // Everyone's clothes get their own colour, so a full house isn't the same few people. Anything that could be skin, hair or grey keeps its own.
      s.fragmentShader = 'varying float vDye;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n diffuseColor.rgb /= max(diffuseColor.a, 0.4);
        { vec3 c = diffuseColor.rgb; float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b)), sat = (hi - lo) / max(hi, 0.001), warm = step(c.b, c.g) * step(c.g, c.r) * smoothstep(0.10, 0.18, (c.r - c.g) / max(hi, 0.001)) * (1.0 - smoothstep(0.86, 0.95, sat)), k = smoothstep(0.25, 0.45, sat) * (1.0 - warm);
          float y = dot(c, vec3(0.299, 0.587, 0.114)), i = dot(c, vec3(0.596, -0.274, -0.322)), q = dot(c, vec3(0.211, -0.523, 0.312)), a = cos(vDye), b = sin(vDye), I = i * a - q * b, Q = i * b + q * a; diffuseColor.rgb = mix(c, max(vec3(0.0), vec3(y + 0.956 * I + 0.621 * Q, y - 0.272 * I - 0.647 * Q, y - 1.106 * I + 1.703 * Q)), k * 0.9); }`); }; m.customProgramCacheKey = () => 'crowd';
    this.mesh = new THREE.InstancedMesh(g, m, n); this.mesh.frustumCulled = false; this.blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.75, 0.55).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#000', map: dot(), transparent: true, opacity: 0.42, depthWrite: false }), n); this.blob.frustumCulled = false; group.add(this.mesh, this.blob);
  }
  tick(t, dt, cam) { // cam: the camera, in the place's own coordinates
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0), one = new V3(1, 1, 1);
    this.list.forEach((p, i) => {
      if (p.path) { p.s = (p.s + dt * p.speed) % p.len; let s = p.s, k = 0; while (k < p.legs.length - 1 && s > p.legs[k].l) s -= p.legs[k++].l; const L = p.legs[k]; p.x = L.a[0] + L.d[0] * s + p.dx * L.d[1]; p.z = L.a[1] + L.d[1] * s - p.dx * L.d[0]; p.yaw = Math.atan2(L.d[0], L.d[1]); }
      const face = Math.atan2(cam.x - p.x, cam.z - p.z), d = ((p.yaw - face + PI * 5) % (2 * PI)) - PI, a = Math.abs(d), row = a < 0.95 ? 0 : a < 2.2 ? 1 : 2, flip = row === 1 ? d > 0 : p.flip, bob = p.path && !p.glide ? Math.abs(Math.sin(t * p.speed * 2.6 + p.ph)) * 0.045 : p.kind === 'cheer' ? Math.max(0, Math.sin(t * 4.2 + p.ph)) * 0.05 : 0, y = p.y + (p.ground ? p.ground(p.x, p.z) : 0);
      this.uv.setXYZW(i, (p.c + (flip ? 1 : 0)) / N, row / 3, flip ? -1 / N : 1 / N, 1 / 3); q.setFromAxisAngle(up, face); one.setScalar(p.path && Math.hypot(cam.x - p.x, cam.z - p.z) < 1.3 ? 0.001 : p.k); this.mesh.setMatrixAt(i, M.compose(new V3(p.x, y + bob, p.z), q, one)); q.identity(); this.blob.setMatrixAt(i, M.compose(new V3(p.x, y + 0.02, p.z), q, one));
    });
    this.uv.needsUpdate = this.mesh.instanceMatrix.needsUpdate = this.blob.instanceMatrix.needsUpdate = true;
  }
}

/* ---------- hazards you can see and hear ---------- */
const HAZARD = { traffic: null, sleds: null, fumes: 'gas', chlorine: 'gas', stove: 'fire', fire: 'fire', machine: 'machine', electric: 'electric' };
export const HURT = { car: 'A car hit you.', sled: 'A sled hit you.', fire: 'You were burned.', electric: 'You were electrocuted.', machine: 'You were caught in the machine.', gas: 'You were overcome by fumes.', leak: 'The shock set off the leaking gas.', blaze: 'The fire caught up with you.', reached: 'The fire reached the patient.' };
function hazardLook(kind, h, group) {
  const o = new THREE.Group(); o.position.set(h.x, 0, h.z); group.add(o);
  if (kind === 'fire' && h.flame) { const f = flames({ low: group.userData.low }); f.userData.size(0.16); f.position.set(h.flame[0] - h.x, h.flame[1], h.flame[2] - h.z); o.add(f); o.userData.tick = f.userData.tick; }
  if (kind === 'electric') { const w = new THREE.Mesh(new THREE.CircleGeometry(0.75, 26).rotateX(-PI / 2).scale(1.2, 1, 0.8), new THREE.MeshStandardMaterial({ color: '#20262a', roughness: 0.04, metalness: 0.5, transparent: true, opacity: 0.75 })); w.position.y = 0.008; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color: '#bfe3ff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), c = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 6, 20, 4).rotateX(PI / 2), new THREE.MeshStandardMaterial({ color: '#1b1d1e' })); c.position.y = 0.03; s.position.set(0.28, 0.08, 0); o.add(w, s, c); o.userData.tick = (t) => { const on = Math.sin(t * 2.1) + Math.sin(t * 5.3) > 1.1 && Math.sin(t * 60) > -0.2; s.scale.setScalar(on ? 0.5 + 0.3 * Math.sin(t * 91) : 0.001); }; }
  if (kind === 'machine' && h.look !== false) { /* look: false when the place shows its own machine */ const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 6).rotateZ(PI / 2), new THREE.MeshStandardMaterial({ color: '#d9b63a', roughness: 0.5 })), k = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.05), new THREE.MeshStandardMaterial({ color: '#c4362b' })); m.add(k); m.position.set(-0.9, 0.62, 0.7); m.rotation.order = 'YXZ'; m.rotation.y = 0.9; o.add(m); o.userData.tick = (t) => { m.rotation.x = t * 14; }; }
  if (kind === 'gas' && h.cloud) { for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color: '#d3dc8e', transparent: true, opacity: 0.2, depthWrite: false })); s.position.set((Math.random() - 0.3) * 2.6, 0.2 + Math.random() * 1, (Math.random() - 0.5) * 2.6); s.scale.setScalar(1.6 + Math.random()); s.userData.y = s.position.y; o.add(s); } o.userData.tick = (t) => o.children.forEach((s, i) => { s.position.y = s.userData.y + 0.12 * Math.sin(t * 0.5 + i); }); }
  return o;
}

/* ---------- the world ---------- */
/** The season of a call, known before its place is built, so people can dress for it. */
export const seasonOf = (sit) => (PLACES[sit.place].cold ? 'winter' : PLACES[sit.place].season ?? (maker(sit.seed ^ 0x5f3759df)() < 0.25 ? 'autumn' : 'summer'));
export async function createWorld(scene, renderer, sit, { quality = 'high' } = {}) {
  whole(/high|ultra/.test(quality)); globalThis.surfaceQuality = quality; /* what's in use now, which after stepping down isn't what was saved */ setDetail(quality); setSnow(!!PLACES[sit.place]?.cold); await Promise.all([loadGround(NEEDS[sit.place]), TORONTO_BUILD[sit.place] && loadLetters()]);
  const rnd = maker(sit.seed ^ 0x5f3759df), low = quality === 'low', dim = sit.time === 'night' || sit.time === 'evening', b = new Build({ low, rnd, wet: sit.weather === 'rain' }); b.night = sit.time === 'night'; b.day = b.night ? 0.05 : sit.time === 'evening' ? 0.16 : sit.weather === 'clear' ? 0.42 : 0.28;
  const v = { event: sit.event, occasion: sit.occasion, time: sit.time, weather: sit.weather, crowd: sit.crowd, dim, season: (rnd(), seasonOf(sit)), live: sit.trap?.kind === 'car' }, d = BUILD[sit.place](b, v, scene, { quality });
  let [sx, sz, yaw, sy = 0] = d.spots[sit.spot];
  if (PLACES[sit.place].spots[sit.spot]?.seat && !/^(sit|tripod|slump)/.test(sit.pose)) { // not on the seat: on clear floor beside it
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const lying = !/^(stand|choke|floor)/.test(sit.pose), seat = { x: sx, z: sz, yaw, hw: lying ? 1.25 : 0.75, hd: 0.28 }, clear = (x, z) => (lying ? [-0.85, -0.4, 0, 0.4, 0.85] : [0]).every((k) => [seat, ...b.solids].every((q) => { const X = x + k * s - q.x, Z = z + k * c - q.z, C = Math.cos(q.yaw), S = Math.sin(q.yaw); return Math.abs(X * C - Z * S) > q.hw + 0.3 || Math.abs(X * S + Z * C) > q.hd + 0.3; }));
    const at = [[0, 0.75], [0, 1.1], [1.1, 0.3], [-1.1, 0.3], [0, 1.5], [1.4, 0.4], [-1.4, 0.4], [1.8, 0], [-1.8, 0], [1.2, 1.4], [-1.2, 1.4], [0, 2.2], [0, -1.2], [1.2, -1.2], [-1.2, -1.2]].map(([x, z]) => [sx + x * c + z * s, sz - x * s + z * c]).find((p) => clear(...p)); if (at) { [sx, sz] = at; sy = floorAt(d, b, sx, sz); }
  }
  if (!v.live && !sit.chair && !(PLACES[sit.place].spots[sit.spot]?.seat && /^(sit|tripod|slump)/.test(sit.pose))) { // room to lie there, and to kneel on both sides and at the head: shift or turn them a little if something solid is in the way
    const o = d.spots[sit.spot], at = makeRoom({ x: sx, z: sz, yaw }, [...b.solids, ...(PLACES[sit.place].spots[sit.spot]?.seat ? [{ x: o[0], z: o[1], hw: 0.7, hd: 0.3, yaw: o[2] }] : []), ...(b.softs ?? []).map((q) => ({ x: q[0], z: q[1], hw: q[2] * 0.8, hd: q[2] * 0.8, yaw: 0, low: true }))], d.bounds, (x, z) => Math.abs(floorAt(d, b, x, z) - sy) < 0.03, d.lanes); if (at) ({ x: sx, z: sz, yaw } = at);
  }
  const c = Math.cos(yaw), s = Math.sin(yaw), group = new THREE.Group(), own = [];
  const out = (x, z) => ({ x: (x - sx) * c - (z - sz) * s, z: (x - sx) * s + (z - sz) * c }), into = (x, z) => ({ x: x * c + z * s + sx, z: -x * s + z * c + sz });
  group.add(b.finish()); await settled([sx, sz]); group.rotation.y = -yaw; { const o = out(0, 0); group.position.set(o.x, -sy, o.z); } scene.add(group);
  let car = null; if (v.live) { // the driver's seat is where the patient is, so the car goes round them
    car = createCar({ color: '#4f6d86', damage: 0.7, low }); car.around('FL', 0); const q = into(car.group.position.x, car.group.position.z); car.group.position.set(q.x, sy, q.z); car.group.rotation.y = yaw; group.add(car.group); group.updateMatrixWorld(true);
  }
  let chair = null; if (sit.chair) { chair = createWheelchair({ color: ['#2b4c7e', '#7a2430', '#2f3338'][sit.seed % 3], low }).around(yaw); const q = into(0, 0); chair.group.position.set(q.x, sy, q.z); group.add(chair.group); }
  const W = { group, sit, car, chair, sun: null, controls: [], hazards: [], hit: null, shift: new V3(), held: false };

  const roofed = () => { const far = (q) => Math.hypot(q.x - sx, q.z - sz); return [...(b.covers ?? []), ...[...(d.covers ?? [])].sort((p, q) => far(p) - far(q))].slice(0, COVERS).map((q) => ({ ...q, ...out(q.x, q.z), c: Math.cos((q.yaw ?? 0) - yaw), s: Math.sin((q.yaw ?? 0) - yaw), y: (q.y ?? 3) - sy })); }; // the first aid tent, then whatever is nearest the patient
  /* light */
  let env = null, light = null, k = null; scene.fog = null; scene.environmentRotation.set(0, 0, 0); scene.environmentIntensity = 1;
  if (d.native) { const g = d.native.g, w = d.native.w; w.sun.removeFromParent(); w.sun.dispose(); const sk = g.children.find((o) => o.renderOrder === -10); sk?.removeFromParent(); sk?.geometry.dispose(); sk?.material.dispose(); W.native = w; }
  if (d.indoor) {
    env = surround(renderer, null, d.indoor.warm); scene.environment = env.texture; scene.background = new THREE.Color('#15181a');
    W.sun = new THREE.DirectionalLight(d.indoor.warm ? '#ffeacb' : '#f7fbff', d.indoor.key); W.sun.position.set(2.5, 12, 3); own.push(W.sun); W.grade = { exposure: 1.1, shade: [0.99, 1, 1.02], light: d.indoor.warm ? [1.01, 1, 0.98] : [1, 1, 1] };
  } else {
    k = skyOf(sit.time, sit.weather, rnd() * PI * 2, { rural: RURAL.has(sit.place), pick: ((sit.seed * 0.61803) % 1 + 1) % 1 }); W.sky = skyDome(k, await loadSky(k.name, low ? 2048 : quality === 'medium' ? 4096 : 6144)); own.push(W.sky); W.look = k;
    { const sc = new THREE.Scene(); sc.add(W.sky); env = blurred(renderer).fromScene(sc, 0, 0.1, 200); sc.remove(W.sky); scene.environment = env.texture; }
    W.grade = { ...MOOD[sit.time] ?? MOOD.day, exposure: k.expose }; const hor = new THREE.Color(...k.s.hor.map((v, i) => (v * k.up + k.glow * k.s.hor[i] * k.up * [1.75, 1.35, 1.05][i]) * k.tint[i])); scene.fog = new THREE.FogExp2(hor, k.fog);
    W.sun = new THREE.DirectionalLight(k.key, k.power); W.sun.position.copy(k.dir).multiplyScalar(16); own.push(W.sun); if (d.skyline !== false) { const far = skyline(d.skyline ?? 'trees', new THREE.Color(PLACES[sit.place].cold ? '#8d99a0' : d.skyline ? '#7d8890' : '#55694a').multiplyScalar(k.night ? 0.12 : sit.time === 'evening' ? 0.6 : 1)); group.add(far); } /* skyline: false when a place draws its own background */
    if (sit.weather === 'snow') { const f = snow({ low, covers: roofed(), glow: k.night ? 0.25 : sit.time === 'evening' ? 0.7 : 1 }); own.push(f); W.falling = f; }
  }
  { // Two shadow maps for the one sun: people and cars, and everything that stands still, which is drawn only once (see render.js).
    const dir = W.sun.position.clone().normalize(), wide = d.indoor ? 15 : REACH.still, fit = (l, r, back) => { l.position.copy(dir).multiplyScalar(back); Object.assign(l.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: back * 2 + 10 }); l.shadow.camera.updateProjectionMatrix(); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.025; };
    W.still = new THREE.DirectionalLight('#000000', 1); fit(W.sun, REACH.live, 26); W.sun.shadow.camera.layers.enable(SHADE); fit(W.still, wide, 64); W.still.shadow.camera.layers.set(1); W.sun.castShadow = W.still.castShadow = !low; own.push(W.still);
    const fixed = []; group.traverse((o) => { if (o.castShadow) { fixed.push(o); o.castShadow = false; o.layers.enable(1); } }); W.fixed = () => fixed; W.bake = true;
  }
  if (sit.time === 'night' && !d.indoor) { W.torch = new THREE.PointLight('#fff5e8', 1.15, 9, 0.8); own.push(W.torch); } // the player's own small white light, so skin can be read in the dark: reaches a few metres, without glaring up close
  if (dim) for (const [x, y, z, col, k = 22] of (d.lights ?? []).slice(0, 3)) { const l = new THREE.PointLight(col, k * (PLACES[sit.place].cold && !d.indoor ? 0.35 : 1), 26, 1.7); /* snow throws back nearly all of it */ l.position.set(x, y, z); group.add(l); }
  own.forEach((o) => scene.add(o));

  /* what you can walk through, and on */
  const solids = b.solids.map((q) => ({ ...out(q.x, q.z), hw: q.hw, hd: q.hd, c: Math.cos(q.yaw - yaw), s: Math.sin(q.yaw - yaw) }));
  if (chair) solids.push({ x: 0, z: 0.02, hw: 0.3, hd: 0.34, c: 1, s: 0 });
  if (car) solids.push({ x: -car.seat.FL.x, z: 0, hw: 0.9, hd: 2.33, c: 1, s: 0 });
  const level = (x, z) => { const p = into(x, z); return floorAt(d, b, p.x, p.z) - sy; };
  const push = (x, z, r) => { for (let n = 0; n < 2; n++) for (const q of solids) { const dx = x - q.x, dz = z - q.z, X = dx * q.c - dz * q.s, Z = dx * q.s + dz * q.c, ex = q.hw + r - Math.abs(X), ez = q.hd + r - Math.abs(Z); if (ex <= 0 || ez <= 0) continue; let nx = X, nz = Z; if (ex < ez) nx = Math.sign(X || 1) * (q.hw + r); else nz = Math.sign(Z || 1) * (q.hd + r); x = q.x + nx * q.c + nz * q.s; z = q.z - nx * q.s + nz * q.c; } return { x, z }; };
  if (sit.weather === 'rain' && !d.indoor) { // rings only where the ground is flat enough for them to lie on
    let flat = true; for (let i = 0; i < 24 && flat; i++) flat = Math.abs(level(Math.cos(i * 2.4) * i * 0.3, Math.sin(i * 2.4) * i * 0.3)) < 0.02;
    const f = rain({ low, level: flat, covers: roofed(), glow: sit.time === 'night' ? 0.35 : sit.time === 'evening' ? 0.75 : 1 }); own.push(f); scene.add(f); W.falling = f; puddles(group, low); if (!low) soak(group, low); const wet = group.userData.wet, tick = f.userData.tick; if (wet) f.userData.tick = (t, dt, cam, shift) => { tick(t, dt, cam, shift); wet.value = t % 3600; };
  }
  const [x0, x1, z0, z1] = d.bounds, keep = (x, z) => { const p = into(x, z), X = Math.min(x1, Math.max(x0, p.x)), Z = Math.min(z1, Math.max(z0, p.z)); return X === p.x && Z === p.z ? { x, z } : out(X, Z); };
  const free = (x, z, r = 0.3) => { const p = push(x, z, r), k = keep(x, z); return Math.hypot(p.x - x, p.z - z) < 0.02 && Math.hypot(k.x - x, k.z - z) < 0.02; };
  let fallen = null;
  Object.assign(W, {
    height: (x, z) => level(x + W.shift.x, z + W.shift.z), free: (x, z, r) => free(x + W.shift.x, z + W.shift.z, r), /* room to lie down with the hips here */ bed: (x, z) => [-0.85, -0.4, 0, 0.4, 0.85].every((k) => W.free(x, z + k, 0.24) && !(b.softs ?? []).some((s) => { const p = out(s[0], s[1]); return Math.hypot(p.x - W.shift.x - x, p.z - W.shift.z - z - k) < s[2] + 0.22; })),
    resolve: (x, z, r = 0.28) => { const p = push(x + W.shift.x, z + W.shift.z, r), k = keep(p.x, p.z); return { x: k.x - W.shift.x, z: k.z - W.shift.z }; },
    /** The closest clear place to stand, with a clear line to the patient if possible. */
    near(x, z, r = 0.35, away = 0) { for (let R = 0; R < 6; R += 0.3) for (let i = 0; i < (R ? 14 : 1); i++) { const a = i * 0.449 + R, X = x + Math.cos(a) * R, Z = z + Math.sin(a) * R; if (Math.hypot(X, Z) >= away && W.free(X, Z, r) && W.offLog(X, Z, r) && W.sees(X, Z)) return new V3(X, 0, Z); } return new V3(x, 0, z); },
    /** Something long lying across the ground, { a: [x, z], b: [x, z], half }. near() keeps people and things off it. lay(null) forgets it. */
    lay(q) { fallen = q && { ...q, a: [q.a[0] + W.shift.x, q.a[1] + W.shift.z], b: [q.b[0] + W.shift.x, q.b[1] + W.shift.z] }; },
    offLog: (x, z, r = 0) => { if (!fallen) return true; const { a, b, half } = fallen, X = x + W.shift.x - a[0], Z = z + W.shift.z - a[1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, (X * dx + Z * dz) / (dx * dx + dz * dz))); return Math.hypot(X - dx * t, Z - dz * t) > half + r + 0.05; },
    /** What really lies on the ground within R of a place, drawn things that block nobody included: answers how high it stands there. Overhead things don't count. */
    tops(x0, z0, R = 3) {
      const g = 0.05, n = Math.ceil((2 * R) / g), H = new Float32Array(n * n), v = [new V3(), new V3(), new V3()]; group.updateMatrixWorld(true);
      group.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || !o.visible || o.material.transparent || o.material.alphaTest) return; const P = o.geometry.attributes.position, ix = o.geometry.index, N = (ix ?? P).count;
        for (let t = 0; t < N; t += 3) { let far = false; for (let k = 0; k < 3; k++) { v[k].fromBufferAttribute(P, ix ? ix.getX(t + k) : t + k).applyMatrix4(o.matrixWorld); }
          const lx = Math.min(v[0].x, v[1].x, v[2].x), hx = Math.max(v[0].x, v[1].x, v[2].x), lz = Math.min(v[0].z, v[1].z, v[2].z), hz = Math.max(v[0].z, v[1].z, v[2].z); far = lx > x0 + R || hx < x0 - R || lz > z0 + R || hz < z0 - R; if (far) continue; const [a, b, c] = v, D = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z); if (Math.abs(D) < 1e-9) continue;
          for (let i = Math.max(0, Math.floor((lx - x0 + R) / g)); i < n && x0 - R + i * g <= hx; i++) for (let j = Math.max(0, Math.floor((lz - z0 + R) / g)); j < n && z0 - R + j * g <= hz; j++) { const x = x0 - R + (i + 0.5) * g, z = z0 - R + (j + 0.5) * g, p = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / D, q = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / D; if (p < -0.02 || q < -0.02 || p + q > 1.02) continue; const y = p * a.y + q * b.y + (1 - p - q) * c.y - W.height(x, z); if (y < 0.45 && y > H[i * n + j]) H[i * n + j] = y; } } });
      return (x, z, r = 0) => { let m = 0; const k = Math.ceil(r / g), i = Math.floor((x - x0 + R) / g), j = Math.floor((z - z0 + R) / g); for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) m = Math.max(m, H[(i + a) * n + j + b] ?? 0); return m; };
    },
    /** Where to lay someone down who was sitting or standing: clear ground close by, with room to kneel on both sides if there is any. prefer: places to try first. */
    layDown(prefer = [], better = () => 0) {
      const sides = (x, z) => { const n = [-1, 1].map((s) => [-0.6, -0.2, 0.3, 0.7].filter((k) => !W.free(x + 0.62 * s, z + k, 0.22)).length); return Math.min(...n) * 2 + Math.max(...n) * 0.5 + (W.free(x, z - 1.35, 0.24) ? 0 : 1); }, all = [];
      for (const [i, [x, z]] of prefer.entries()) if (W.bed(x, z)) all.push([x, z, sides(x, z) + i * 0.05]); for (let R = 0.9; R < 3.7; R += 0.3) for (let i = 0; i < 20; i++) { const a = i * 0.314, x = Math.sin(a) * R, z = Math.cos(a) * R; if (W.bed(x, z) && Math.abs(W.height(x, z) - W.height(0, 0)) < 0.25 && linked(x - 0, z)) all.push([x, z, sides(x, z) + 0.8 + R * 0.5]); }
      for (const q of all) q[2] -= better(q[0], q[1]); all.sort((a, b) => a[2] - b[2]); if (all.length) return all[0].slice(0, 2);
      let best = [0, 1.3], v = 9; for (let R = 0.3; R < 4; R += 0.3) for (let i = 0; i < 20; i++) { const a = i * 0.314, x = Math.sin(a) * R, z = Math.cos(a) * R, n = [-0.85, -0.4, 0, 0.4, 0.85].filter((k) => !W.free(x, z + k, 0.2)).length + R * 0.1; if (W.free(x, z, 0.24) && n < v) { v = n; best = [x, z]; } } return best; // nowhere is clear: wherever the least is in the way
    },
    sees(x, z) { const l = Math.hypot(x, z); for (let q = 1.1; q < l; q += 0.35) if (!W.free((x / l) * q, (z / l) * q, 0.16)) return false; return true; },
    /** Moving the patient off a seat: the whole place slides, so that they stay at the centre. */
    slide(dx, dz) { W.shift.x += dx; W.shift.z += dz; shifted(W.shift.x, W.shift.z); group.position.x -= dx; group.position.z -= dz; W.bake = true; },
  });
  /** Open the driver's door, or shut it with 0. It's in the way while it's open. */
  W.openDoor = (k) => { const d = car.doors.FL, was = d.solid; d.open = k; W.bake = true; if (d.solid && !was) { const q = d.solid; solids.push((W.door = { x: q.x - car.seat.FL.x, z: q.z, hw: q.hw, hd: q.hd, c: Math.cos(q.yaw), s: Math.sin(q.yaw) })); flood = null; } else if (!d.solid && W.door) { solids.splice(solids.indexOf(W.door), 1); W.door = null; flood = null; } };
  const far = (p) => { const q = out(...p); return new V3(q.x, 0, q.z); }; W.post = far(d.post); W.entryAt = () => far(d.entry).sub(W.shift); W.aedAt = () => { const p = far(d.aed).sub(W.shift); return p; };
  /** The cabinet on a wall near there, if the place has one. */
  W.aedBox = () => { const p = W.aedAt(), l = (b.aeds ?? []).map((a) => { const q = out(a.x, a.z); return { x: q.x - W.shift.x, y: a.y - 1.02, z: q.z - W.shift.z, yaw: Math.atan2(a.dx * c - a.dz * s, a.dx * s + a.dz * c) }; }).sort((m, n) => Math.hypot(m.x - p.x, m.z - p.z) - Math.hypot(n.x - p.x, n.z - p.z)); return l[0] && Math.hypot(l[0].x - p.x, l[0].z - p.z) < 4 ? l[0] : null; };
  if (/^(stand|tent|crash)$/.test(sit.mciId ?? '')) { // several casualties: what hurt them stands off to one side
    for (const k of sit.mciId === 'crash' ? [1] : [1, 0.8, 0.62]) { const w = wreckOf(sit.mciId, { seed: sit.seed, low }), at = placeWreck({ hw: w.size.hw * k, hd: w.size.hd * k }, free, [[W.post.x, W.post.z]]); if (!at) { w.group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); continue; }
      const q = into(at.x, at.z), c = Math.cos(at.yaw), s = Math.sin(at.yaw); w.group.scale.setScalar(k); w.group.position.set(q.x, sy + level(at.x, at.z), q.z); w.group.rotation.y = at.yaw + yaw; group.add(w.group); w.group.traverse((o) => { if (o.castShadow && W.fixed) { W.fixed().push(o); o.castShadow = false; o.layers.enable(1); } });
      for (const b of w.solids) solids.push({ x: at.x + (b.x * c + b.z * s) * k, z: at.z + (-b.x * s + b.z * c) * k, hw: b.hw * k, hd: b.hd * k, c, s }); W.wreck = { ...at, size: k }; W.bake = true; break; }
  }
  { // where the player walks in from: a clear line, as far off as the place allows, preferably from the first aid post
    const pa = Math.atan2(W.post.x, W.post.z); let best = null; for (let i = 0; i < 36; i++) { const a = (i / 36) * PI * 2; let r = 1.5; while (r < (d.indoor ? 13 : 20) && free(Math.sin(a) * (r + 0.4), Math.cos(a) * (r + 0.4), 0.3)) r += 0.4; while (r > 2 && !free(Math.sin(a) * r, Math.cos(a) * r, 0.75)) r -= 0.4; const k = Math.cos(a - pa) * 4 + (sit.pose.startsWith('sit') || /tripod|slump/.test(sit.pose) ? Math.cos(a) * 3 : 0), inLane = d.lanes?.some((L) => L.kind === 'car' && Math.abs(into(Math.sin(a) * r, Math.cos(a) * r).z - L.a[1]) < 2.4); if (inLane) continue; if (!best || r + k > best.v) best = { v: r + k, r, a }; } W.start = { x: Math.sin(best.a) * best.r, z: Math.cos(best.a) * best.r, yaw: best.a };
  }
  /* Ways to walk: a flood from the patient outwards, so every place knows its next step back. */
  const g = d.indoor ? 0.25 : 0.4; let flood = null; // finer indoors, so a doorway at an angle is never missed
  const cell = (i, j) => (i + 1024) * 4096 + j + 1024;
  const spread = () => { if (flood) return flood; const seen = new Map([[cell(0, 0), { l: 0, i: 0, j: 0, from: null }]]), q = [seen.get(cell(0, 0))]; for (let n = 0; n < q.length && n < 60000; n++) { const c = q[n]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = c.i + a, j = c.j + b, k = cell(i, j); if (seen.has(k)) continue; if (Math.hypot(i, j) * g > 1 && !free(i * g, j * g, 0.26)) continue; const o = { l: c.l + 1, i, j, from: c }; seen.set(k, o); q.push(o); } } return (flood = seen); };
  const nearest = (x, z) => { const f = spread(), i = Math.round((x + W.shift.x) / g), j = Math.round((z + W.shift.z) / g); for (let R = 0; R * g < 3.5; R++) for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (Math.max(Math.abs(a), Math.abs(b)) === R) { const c = f.get(cell(i + a, j + b)); if (c) return c; } return null; };
  /** Really joined to the patient on foot, not just close to somewhere that is, on the other side of a wall. */
  const linked = (x, z) => { const f = spread(), i = Math.round((x + W.shift.x) / g), j = Math.round((z + W.shift.z) / g); return [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => f.has(cell(i + a, j + b)))); };
  /** How far it is to walk to the patient from here, round everything in the way, or null if there's no way through. */
  W.route = (x, z) => { const c = nearest(x, z); return c ? c.l * g : null; };
  /** The way from here to the patient, as points to pass. */
  W.trail = (x, z) => { const out = []; for (let c = nearest(x, z); c; c = c.from) out.push(new V3(c.i * g - W.shift.x, 0, c.j * g - W.shift.z)); return out; };
  /** The closest place to p that can really be walked to. */
  W.reach = (p) => { const c = free(p.x + W.shift.x, p.z + W.shift.z, 0.24) && nearest(p.x, p.z) ? null : nearest(p.x, p.z); return c ? new V3(c.i * g - W.shift.x, 0, c.j * g - W.shift.z) : p; };
  /* Every MFR call starts at a first aid post: the tent if the place has one within reach, otherwise a small station put up where there's room (post.js). W.slots is where each piece of equipment stands, in the same coordinates as W.packs. */
  const inLane = (x, z) => d.lanes?.some((L) => L.kind === 'car' && Math.abs(into(x, z).z - L.a[1]) < 2.4), slotsAt = (q, y) => Object.fromEntries(Object.entries(q.slots).map(([k, s]) => { const p = new V3(s.x, s.y, s.z).applyMatrix4(q.m), o = out(p.x, p.z); return [k, { ...s, x: o.x, y: p.y + y, z: o.z, yaw: q.yaw + s.yaw - yaw }]; }));
  const settle = (q, y) => { const at = (s) => { const p = new V3(s.x, 0, s.z).applyMatrix4(q.m); return out(p.x, p.z); }, pack = at(q.stand), st = at(q.start); W.start = { ...st, yaw: Math.atan2(st.x, st.z) }; W.packs = { ...pack, yaw: q.yaw - yaw + PI / 2 }; W.slots = slotsAt(q, y); };
  const atPost = () => {
    if (sit.level !== 'mfr') return; const near = (b.posts ?? []).map((q) => { const p = new V3(0, 0, 0).applyMatrix4(q.m), o = out(p.x, p.z), st = new V3(q.start.x, 0, q.start.z).applyMatrix4(q.m), e = out(st.x, st.z), k = new V3(q.stand.x, 0, q.stand.z).applyMatrix4(q.m), f = out(k.x, k.z); return { q, o, e, f, far: Math.hypot(o.x - W.post.x, o.z - W.post.z) }; }).sort((a, b) => a.far - b.far);
    for (const { q, o, e, f } of near) if (Math.hypot(o.x, o.z) > 4.6 && Math.hypot(e.x, e.z) > 4 && free(e.x, e.z, 0.35) && free(f.x, f.z, 0.3) && !inLane(e.x, e.z) && linked(e.x, e.z) && linked(f.x, f.z)) return settle(q, -sy);
    const S = STATION, xs = [S.left + 0.05, -0.85, 0, 0.85, S.right - 0.05], zs = [S.back + 0.05, S.front - 0.05], avoid = [d.entry, d.aed].map((p) => out(...p)), step = d.indoor ? 0.4 : 0.6, all = [], n = Math.ceil(9 / step);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const X = W.post.x + i * step, Z = W.post.z + j * step, R = Math.hypot(i, j) * step, away = Math.hypot(X, Z); if (R > 9 || away < 4.5 || !free(X, Z, 0.3)) continue; const y0 = level(X, Z);
      for (let t = 0; t < 16; t++) { const a = -yaw + (t * PI) / 8, c = Math.cos(a), s = Math.sin(a), at = (x, z) => [X + x * c + z * s, Z - x * s + z * c], flat = ([x, z]) => Math.abs(level(x, z) - y0) < 0.05;
        if (!xs.every((x) => zs.every((z) => { const p = at(x, z); return free(...p, 0.06) && flat(p); }))) continue; const e = at(0, 2.1), f = at(0, 0.95); if (Math.hypot(...e) < 4 || !free(...e, 0.4) || !flat(e) || ![-1.3, -0.65, 0, 0.65, 1.3].every((x) => free(...at(x, 0.95), 0.3)) || inLane(...e) || inLane(X, Z)) continue;
        const wall = xs.filter((x) => !free(...at(x, S.back - 0.3), 0.05)).length, own = into(X, Z), busy = (d.walkers ?? []).some((w) => w.path.some((p, k) => k && segDist(own.x, own.z, w.path[k - 1], p) < 1.7)) || avoid.some((p) => Math.hypot(p.x - X, p.z - Z) < 1.3); all.push({ X, Z, a, y0, e, v: R * 0.5 - wall * 0.9 + (busy ? 6 : 0) + (Math.hypot(...e) < 6 ? 2 : 0) + (t % 4 ? 0.6 : 0) }); } }
    all.sort((p, q) => p.v - q.v); for (const k of all.slice(0, 60)) { if (!linked(...k.e)) continue; const pl = into(k.X, k.Z), B = new Build({ low, rnd, wet: sit.weather === 'rain' }); B.at(pl.x, pl.z, k.a + yaw, () => station(B, { indoor: !!d.indoor }), sy + k.y0); const mine = B.solids.map((q) => ({ ...out(q.x, q.z), hw: q.hw, hd: q.hd, c: Math.cos(q.yaw - yaw), s: Math.sin(q.yaw - yaw) }));
      solids.push(...mine); flood = null; if (!linked(...k.e)) { solids.splice(-mine.length); flood = null; B.parts.forEach((l) => l.forEach((g) => g.dispose())); continue; }
      const g = B.finish(); g.traverse((o) => { if (o.castShadow) { W.fixed().push(o); o.castShadow = false; o.layers.enable(1); } }); group.add(g); W.bake = true; W.stationed = true; return settle(B.posts[0], -sy); }
    const pack = d.indoor ? 1 : 1.4; for (let R = 0; R < 9; R += 0.5) for (let i = 0; i < 12; i++) { const a = i * 0.5236, x = W.post.x + Math.cos(a) * R, z = W.post.z + Math.sin(a) * R; if (Math.hypot(x, z) < 6 || !free(x, z, 0.55) || inLane(x, z) || !linked(x, z)) continue; const t = Math.atan2(x, z), side = [1, -1].find((k) => free(x + Math.cos(t) * k * pack, z - Math.sin(t) * k * pack, 0.4)) ?? 1; W.start = { x, z, yaw: t }; W.packs = { x: x + Math.cos(t) * side * pack, z: z - Math.sin(t) * side * pack, yaw: t }; return; } }; // no room for a station: the bags wait on the ground

  atPost();
  if (dim && !d.indoor && !d.native) { const at = findLamps(group).slice(0, low ? 24 : 60).map((l) => ({ ...l, flat: [-1, 0, 1].every((i) => [-1, 0, 1].every((j) => Math.abs(floorAt(d, b, l.x + i * 1.5, l.z + j * 1.5) - floorAt(d, b, l.x, l.z)) < 0.16)) })).filter((l) => l.flat); W.lamps = at.length; const snowy = PLACES[sit.place].cold || sit.weather === 'snow' ? 0.3 : 1; /* snow throws back nearly all of it */ { const o = at.map((l) => ({ l, far: Math.hypot(l.x - sx, l.z - sz) })).sort((a, b) => a.far - b.far)[0], lit = (d.lights ?? []).slice(0, 3).some((q) => Math.hypot(q[0] - sx, q[2] - sz) < 9); if (o && !lit && o.far < 14) { const l = new THREE.PointLight(o.l.c, (sit.time === 'night' ? 16 : 5) * (snowy < 1 ? 0.45 : 1), 18, 1.5); l.position.set(o.l.x, o.l.y - 0.2, o.l.z); group.add(l); } } /* the lamp nearest the patient also lights people */ if (at.length) group.add(pools(at, (x, z) => floorAt(d, b, x, z), (sit.time === 'night' ? 1 : 0.22) * snowy)); } // light lies under the lamps, not evenly everywhere
  if (W.slots && dim && !d.indoor) { const l = new THREE.PointLight('#fff0d8', sit.time === 'night' ? 5 : 2.5, 7, 1.7), m = W.slots.aed; l.position.set((m.x + W.start.x) / 2, W.height((m.x + W.start.x) / 2, (m.z + W.start.z) / 2) + 1.95, (m.z + W.start.z) / 2); W.lamp = l; scene.add(l); own.push(l); } // the post's own lamp

  /* the crowd, leaving room round the patient and the way in */
  const gang = [], clearOf = (x, z, r) => { const p = out(x, z), l = Math.hypot(W.start.x, W.start.z), t = Math.max(0, Math.min(1, (p.x * W.start.x + p.z * W.start.z) / (l * l))); return Math.hypot(p.x, p.z) > r && Math.hypot(p.x - W.start.x * t, p.z - W.start.z * t) > 1.1 && !(W.slots && Math.hypot(p.x - (W.packs.x + W.start.x) / 2, p.z - (W.packs.z + W.start.z) / 2) < 2.2); }, face = { 'z-': PI, 'z+': 0 };
  const of = (k, X, Z) => { const near = new Set(X === undefined ? [] : gang.filter((q) => !q.path && Math.hypot(q.x - X, q.z - Z) < 6).map((q) => q.c)); let a = CAST.map((x, i) => [x, i]).filter(([x]) => (k === 'sit' ? /sit/ : k === 'cheer' ? /cheer|stand|watch/ : k === 'run' ? /run/ : k === 'walk' ? /walk/ : /stand|watch/).test(x)); const fresh = a.filter(([, i]) => !near.has(i)); if (fresh.length) a = fresh; /* not the same picture twice side by side */ let n = a[Math.floor(rnd() * a.length)][1]; if (n === of.was) n = a[Math.floor(rnd() * a.length)][1]; return (of.was = n); };
  const taken = new Set(); for (const a of d.crowd ?? []) for (let i = 0; i < a.n * (low ? 0.5 : 1); i++) { let x = a.x + (rnd() - 0.5) * a.w; if (a.seats) x = a.x - a.w / 2 + (Math.floor(rnd() * (a.w / a.seats)) + 0.5) * a.seats; // kind: 'sit' with seats (how far apart) and rows (the z of each row)
    let z = a.z + (rnd() - 0.5) * a.d, y = 0; if (a.seats) { const q = a.rows ?? [a.z]; z = q[Math.floor(rnd() * q.length)]; } if (a.rise) { const k = Math.round(Math.abs(z - a.rise[0]) / 0.7); z = a.rise[0] + Math.sign(z - a.rise[0]) * k * 0.7 - Math.sign(z - a.rise[0]) * 0.36; y = 0.02 + k * 0.4; } if (a.seats) { const id = x.toFixed(2) + z.toFixed(2); if (taken.has(id)) continue; taken.add(id); } if (!clearOf(x, z, a.seats ? 2.2 : 4) || (!a.rise && !a.seats && !free(out(x, z).x, out(x, z).z, 0.12))) continue; const p = out(x, z); if (!a.rise) { y = level(p.x, p.z) + sy; solids.push({ x: p.x, z: p.z, hw: 0.16, hd: 0.16, c: 1, s: 0 }); } gang.push({ x, z, y, yaw: a.face !== undefined ? (face[a.face] ?? a.face) + (rnd() - 0.5) * (a.seats ? 0.12 : 0.7) : Math.atan2(sx - x, sz - z) + (rnd() - 0.5) * 1.6, c: of(a.kind, x, z), kind: a.kind, k: 0.93 + rnd() * 0.1, ph: rnd() * 6, flip: rnd() < 0.5 }); }
  for (const w of d.walkers ?? []) { const legs = w.path.slice(1).map((q, i) => { const a = w.path[i], l = Math.hypot(q[0] - a[0], q[1] - a[1]); return { a, l, d: [(q[0] - a[0]) / l, (q[1] - a[1]) / l] }; }), len = legs.reduce((t, L) => t + L.l, 0); if (w.path.some((p, i) => i && segDist(sx, sz, w.path[i - 1], p) < (sit.place === 'arena' ? 2.6 : 1.5))) { if (sit.place !== 'street' || !sit.event) continue; } for (let i = 0; i < w.n * (low ? 0.6 : 1); i++) gang.push({ path: 1, legs, len, s: rnd() * len, speed: w.speed * (0.85 + rnd() * 0.3), dx: (rnd() - 0.5) * 0.9, x: 0, z: 0, y: sit.place === 'street' && Math.abs(w.path[0][1]) > 3.7 ? 0.12 : 0, ground: d.ground, yaw: 0, c: of(w.kind ?? 'walk'), k: 0.94 + rnd() * 0.1, ph: rnd() * 6, glide: w.glide }); }
  const tint = new THREE.Color().setScalar(d.indoor ? 0.95 : sit.time === 'night' ? 0.3 : sit.time === 'evening' ? 0.72 : sit.weather === 'clear' ? 1.05 : 0.8); let crowd = null; W.people = gang.length;

  /* traffic and sleds */
  const lanes = (d.lanes ?? []).filter(() => sit.hazards.includes(PLACES[sit.place].lanes?.hazard)).map((L) => { const len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]), dir = [(L.b[0] - L.a[0]) / len, (L.b[1] - L.a[1]) / len], n = L.kind === 'car' ? 5 : 1, list = Array.from({ length: n }, (_, i) => { const q = new Build({ low: true, rnd, wet: 0 }), hue = L.kind === 'car' && CARS[Math.floor(rnd() * CARS.length)]; let half = L.kind === 'car' ? 2.3 : 0.7; /* L.vehicle(q, i, colour, lit) puts something else in the lane, such as a streetcar, and returns half its length */ q.at(0, 0, Math.atan2(-dir[1], dir[0]), () => (L.vehicle ? (half = L.vehicle(q, i, hue, dim) ?? half) : L.kind === 'car' ? parts.car(q, hue, { solid: false, lit: dim }) : parts.sleigh(q, CANVAS[Math.floor(rnd() * 6)]))); const o = q.finish(); if (sit.weather === 'rain' && !d.indoor && !low) soak(o, low); group.add(o); return { o, half, s: L.kind === 'car' ? -i * (18 + rnd() * 26) - 4 : -99, v: L.speed, wait: 2 + rnd() * 6, seen: 0 }; }); return { ...L, len, dir, list }; });
  W.lanes = lanes; W.stopAt = lanes.length ? () => { const p = far(lanes[lanes.length > 1 ? 1 : 0].stop); return p.sub(W.shift); } : null;
  function drive(L, dt, me) {
    const mx = (me.x - L.a[0]) * L.dir[0] + (me.z - L.a[1]) * L.dir[1], side = Math.abs(-(me.x - L.a[0]) * L.dir[1] + (me.z - L.a[1]) * L.dir[0]), car = L.kind === 'car', reach = car ? 1.2 : 0.6, line = (L.stop[0] - L.a[0]) * L.dir[0] + (L.stop[1] - L.a[1]) * L.dir[1] - (car ? 5 : 0); const by = [...L.list].sort((p, q) => q.s - p.s);
    by.forEach((k, i) => { const half = k.half;
      if (!car && k.s < 0) { k.wait -= dt; k.o.visible = false; if (k.wait > 0 || W.held) return; k.s = 0; k.v = 1.5; }
      let gap = i ? by[i - 1].s - k.s - half - by[i - 1].half - 1.6 : 999; if (W.held && k.s + half < line + 2) gap = Math.min(gap, line - k.s - half);
      const inWay = side < reach && mx > k.s; k.seen = inWay ? k.seen + dt : 0; if (inWay && k.seen > (car ? 0.7 : 99)) gap = Math.min(gap, mx - k.s - half - 1.2);
      const want = car ? Math.min(L.speed, Math.sqrt(Math.max(0, 2 * 5.5 * gap))) : L.speed * (k.s < L.len * 0.72 ? 1 : Math.max(0.08, (L.len - k.s) / (L.len * 0.28))); k.v += Math.max(-7.5 * dt, Math.min((car ? 2.5 : 4) * dt, want - k.v)); k.v = Math.max(0, k.v); k.s += k.v * dt;
      if (side < reach && Math.abs(mx - k.s) < half + 0.2 && k.v > 1.4) W.hit?.(L.kind);
      if (k.s > L.len - (car ? 0 : 0.2)) { if (car) { k.s = Math.min(0, ...L.list.map((q) => q.s)) - 14 - half - L.list.reduce((a, q) => (q !== k && q.s < a.s ? q : a), { s: 0, half: 0 }).half - rnd() * 30 * (1.4 - sit.crowd); } else { k.s = -99; k.wait = L.every[0] + rnd() * (L.every[1] - L.every[0]); } }
      const x = L.a[0] + L.dir[0] * k.s, z = L.a[1] + L.dir[1] * k.s, y = L.ground ? L.ground(x, z) : 0; k.o.visible = k.s > -2; k.o.position.set(x, y, z); if (L.ground) k.o.rotation.x = -Math.atan2(L.ground(x, z + 0.5) - L.ground(x, z - 0.5), 1);
      if (car && k.o.visible) W.loudest = Math.max(W.loudest, (k.v / L.speed) / (1 + Math.abs(k.s - mx) / 9)); if (car && inWay && k.v > 5 && mx - k.s < 26 && !k.honk) { k.honk = 1; W.sound?.('horn'); } if (!inWay) k.honk = 0;
    });
  }

  /* fixed hazards, each with a way to make it safe */
  for (const h of d.hazards ?? []) {
    const kind = h.kind, on = sit.hazards.some((q) => HAZARD[q] === kind) && (kind !== 'fire' || h.flame || PLACES[sit.place].cold); if (!on || kind === 'water' || !h.r) continue; { const p = out(h.x, h.z); if (Math.hypot(p.x, p.z) > h.r + 11) continue; } // too far off to threaten anyone here
    const look = hazardLook(kind, h, group), z = { kind, x: h.x, z: h.z, r: h.r, slow: h.slow ?? 0.5, alarm: h.alarm, on: true, in: 0, look }; W.hazards.push(z);
    if (h.off) { const o = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: '#c4261d', roughness: 0.4 }), plate = new THREE.MeshStandardMaterial({ color: '#d9b63a', roughness: 0.6 }); if (/knob/.test(h.off[3])) o.add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 14).rotateX(PI / 2), red)); else if (h.off[3] === 'Window') o.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.06), new THREE.MeshStandardMaterial({ color: '#d8d8d2' }))); else o.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.05), plate), new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.12), red)); const p = out(h.off[0], h.off[1]); o.position.set(p.x, h.off[2] - sy, p.z); o.rotation.y = -yaw; z.control = h.off[3]; W.controls.push({ name: h.off[3], group: o, off() { if (!z.on) return false; z.on = false; if (kind === 'machine') look.userData.tick = null; else look.visible = false; return true; } }); }
  }
  flood = null; // the crowd is standing in some of those places now
  W.sounds = { ...d.sound, engine: sit.hazards.includes('machine') ? 1 : car ? 0.35 : 0, alarm: W.hazards.some((h) => h.alarm) };

  /** A fire near the patient that keeps spreading. It only exists if there's room to pull them clear. */
  if (sit.trap?.kind === 'blaze' && [0.6, 1.2, 1.8, 2.4].every((k) => W.bed(0, -k))) {
    const at = [[0.5, 2.5], [-0.5, 2.5], [1.1, 2.3], [-1.1, 2.3], [0, 2.7], [1.8, 1.8], [-1.8, 1.8]].map(([x, z]) => [x * sit.trap.side, z]).find(([x, z]) => W.free(x, z, 0.3));
    if (at) { const q = into(...at), look = blazeLook(); look.position.set(q.x, sy + W.height(...at), q.z); group.add(look); W.hazards.push((W.blaze = { kind: 'blaze', x: q.x, z: q.z, r: START, slow: 1.2, on: true, in: 0, look, t: 0, away: () => Math.hypot(q.x - into(W.shift.x, W.shift.z).x, q.z - into(W.shift.x, W.shift.z).z), get clear() { return this.away() > SAFE; } })); W.sounds.fire = 1; }
  }
  if (sit.leak) { // a propane cylinder close by, hissing
    const at = [[1.55, -1.3], [1.75, -0.7], [1.5, 1.5], [1.9, 0.6], [0.9, -1.9], [2.3, -1], [2.2, 1.6], [0, -2.3]].flatMap(([x, z]) => [[x * sit.leak.side, z], [-x * sit.leak.side, z]]).find(([x, z]) => W.free(x, z, 0.24));
    if (at) { const q = into(...at), look = cylinder(), y = W.height(...at); look.position.set(q.x, sy + y, q.z); look.rotation.y = Math.atan2(at[0], at[1]) + yaw; group.add(look); const z = (W.leak = { kind: 'leak', x: q.x, z: q.z, r: 0, slow: 99, on: true, in: 0, look, control: 'Cylinder valve', away: () => Math.hypot(q.x - into(W.shift.x, W.shift.z).x, q.z - into(W.shift.x, W.shift.z).z) }), knob = new THREE.Group(), grip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      W.hazards.push(z); W.sounds.hiss = 1; knob.add(grip); knob.position.set(at[0], y + 0.44, at[1]); W.controls.push({ name: z.control, group: knob, off() { if (!z.on) return false; z.on = false; look.userData.shut(); return true; } }); }
  }
  if (car && sit.trap.fire) { // under the crumpled hood
    const at = [-car.seat.FL.x, 1.95], q = into(...at), look = blazeLook(); look.children[0].visible = false; look.position.set(q.x, sy + 0.72, q.z); group.add(look);
    W.hazards.push((W.blaze = { kind: 'blaze', x: q.x, z: q.z, r: START, pace: HOOD, slow: 1.2, on: true, in: 0, look, t: 0, away: () => Math.hypot(q.x - into(W.shift.x, W.shift.z).x, q.z - into(W.shift.x, W.shift.z).z), get clear() { return this.away() > SAFE; } })); W.sounds.fire = 1;
  }
  W.tick = (t, dt = 0, me = null, cam = null) => { // me: the player, once they are in the scene
    car?.tick(t); if (cam) { EYE.copy(cam); W.torch?.position.set(cam.x, cam.y - 0.12, cam.z); } W.loudest = 0; W.native?.tick(t); if (cam) { W.falling?.userData.tick(t, dt, cam, W.shift); }
    d.tick?.(t); for (const m of d.moving ?? []) m.userData.tick?.(t); const p = me ? into(me.x + W.shift.x, me.z + W.shift.z) : { x: 999, z: 999 }; for (const L of lanes) drive(L, dt, p);
    if (W.blaze?.going && dt) { const h = W.blaze; h.t += dt * (h.pace ?? 1); h.r = reach(h.t); h.look.userData.size(h.r); if (h.away() < h.r + 0.55) { h.near = (h.near ?? 0) + dt; if (h.near > 3) { h.near = 0; W.hit?.('reached'); } } }
    for (const h of W.hazards) { h.look.userData.tick?.(t); if (!me) continue; h.in = h.on && Math.hypot(p.x - h.x, p.z - h.z) < h.r ? h.in + dt : Math.max(0, h.in - dt); if (h.in > h.slow) { h.in = 0; W.hit?.(h.kind); } }
    if (!crowd && atlas && gang.length) crowd = new Crowd(group, gang, tint); if (crowd && cam) crowd.tick(t, dt, into(cam.x + W.shift.x, cam.z + W.shift.z));
  };
  /** Whether standing here would be inside a danger that's switched on. */
  W.risky = (x, z) => { const p = into(x + W.shift.x, z + W.shift.z); return W.hazards.some((h) => h.on && Math.hypot(p.x - h.x, p.z - h.z) < h.r + 0.2); };
  /* the light from all around, measured now that everything stands where it will */
  const haze = scene.fog, back = scene.background;
  W.measure = () => {
    const others = scene.children.filter((o) => o !== group && !own.includes(o) && o.visible); others.forEach((o) => (o.visible = false)); // the last place is still here while this one loads: its lamps don't belong in this light, and a different number of lamps would mean building every shader twice
    light?.dispose(); group.updateMatrixWorld(true); const cs = [[x0, z0], [x0, z1], [x1, z0], [x1, z1]].map(([x, z]) => out(x, z)), lim = d.indoor ? 48 : 64, pad = d.indoor ? 3 : 14, fit = (v, a) => Math.max(-lim, Math.min(lim, v + a)), box = [fit(Math.min(...cs.map((q) => q.x)), -pad), fit(Math.max(...cs.map((q) => q.x)), pad), fit(Math.min(...cs.map((q) => q.z)), -pad), fit(Math.max(...cs.map((q) => q.z)), pad)];
    let lo = 0, hi = 0; for (let x = box[0]; x <= box[1]; x += 4) for (let z = box[2]; z <= box[3]; z += 4) { const p = into(x, z); if (p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1) continue; const y = level(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    const ray = new THREE.Raycaster(), up = []; ray.camera = new THREE.PerspectiveCamera(); /* sprites, such as sparks and fumes, can't be cast at without one */ if (d.indoor) { ray.layers.enable(1); for (const [x, z] of [[0, 0], [1.6, 0.7], [-1.5, 1.1], [0.6, -2], [-2.2, -1.4]]) { ray.set(new V3(x, 1.9, z), new V3(0, 1, 0)); const h = ray.intersectObject(group, true).find((q) => q.object.visible && !q.object.isSprite); if (h) up.push(h.point.y); } up.sort((p, q) => p - q); } const roof = d.indoor ? Math.max(2.3, (up[up.length >> 1] ?? 3.2) - 0.45) : null;
    const E = d.indoor ? d.indoor.env : k.up, all = E + (k ? k.power * k.dir.y * 0.8 : d.indoor.key * 0.9), snowy = PLACES[sit.place].cold && !d.indoor, g = all * (snowy ? 0.7 : d.indoor ? 0.34 : 0.2);
    if (d.indoor) fill(EVEN, E * 2.3, 0, 0, d.indoor.warm ? [1.05, 1, 0.91] : [0.99, 1, 1.01]); else fill(k.s.sh, k.up, k.turn, 0.78, k.tint);
    if (!low) for (const l of [W.sun, W.still]) { l.shadow.mapSize.setScalar(1024); l.shadow.autoUpdate = true; }
    light = measure(renderer, scene, W, { box, floor: lo - 0.3, top: Math.max(hi + (d.indoor ? Math.min(7, roof) : 9), lo + 3), lid: roof, over: d.indoor ? Math.min(roof - 0.2, 2.2) : hi + 2.3, bounce: [g, g * 0.985, g * 0.95], glows: dim || (d.indoor && !low) ? findGlows(group, d.indoor ? 24 : low ? 48 : 96) : [], lampK: d.indoor ? 0.5 : 0.3, fine: quality, hide: [W.falling], dark: [W.torch] });
    if (!low) for (const l of [W.sun, W.still]) l.shadow.autoUpdate = false; if (light.env) scene.environment = light.env.texture; W.bake = true; others.forEach((o) => (o.visible = true));
  };
  W.measure(); W.lit = LIT;
  W.dispose = () => { scene.remove(group); own.forEach((o) => scene.remove(o)); for (const r of [group, ...own]) r.traverse((o) => { if (o.isSprite) return o.material.dispose(); o.geometry?.dispose(); [o.material].flat().forEach((m) => m?.dispose()); o.isInstancedMesh && o.dispose(); }); for (const l of [W.sun, W.still]) { l.shadow.map?.depthTexture?.dispose(); l.dispose(); } light?.dispose(); env?.dispose(); { const t = W.sky?.material.uniforms.tSky.value; t?.image?.close?.(); t?.dispose(); } if (scene.background === back) scene.background = null; if (scene.fog === haze) scene.fog = null; /* the next place may have set its own already */ };
  return W;
}
function segDist(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }
export { POSES };
