// Getting someone away from a danger that can't be switched off. The numbers here need no graphics, so they can be tested on their own.
import * as THREE from 'three';

/** Places with something that could really catch fire, and what it is. */
export const BLAZE = { fair: 'a food stall’s fryer', concert: 'a generator', park: 'a barbecue', street: 'a garbage bin', home: 'the stove', hall: 'a chafing dish', trail: 'dry brush', waterfront: 'a barbecue', queenwest: 'a garbage bin', kensington: 'a garbage bin', carnival: 'a food stall’s fryer', exhibition: 'a food stall’s fryer', foodcourt: 'a fryer', condo: 'the stove', gurdwara: 'the kitchen stove', greathall: 'a chafing dish', highpark: 'a barbecue', rouge: 'dry brush', backyard: 'a barbecue', chinatown: 'a garbage bin', village: 'a garbage bin', skatepark: 'a garbage bin' };
/** A fire starts small and spreads until about 3 minutes. at: seconds since you reached them. */
export const START = 0.45, MOST = 2.5, SPREAD = 0.017, SAFE = MOST + 1.9;
export const reach = (at) => Math.min(MOST, START + Math.max(0, at) * SPREAD);
/** Whether this call has a spreading fire. Only for people who can't just get up and walk away. */
export function trapFor(sit, r) {
  const stuck = sit.loc !== 'A' || /^(fracture|dislocation)$/.test(sit.injury?.kind ?? '') && /thigh|shin|knee|foot|pelvis|hip/.test(sit.injury.region), n = r(), side = r() < 0.5 ? -1 : 1;
  return stuck && BLAZE[sit.place] && !sit.refuses && !/^(smoke|burn|fumes|drowning|electric)$/.test(sit.condition) && n < (sit.chance ?? 0.07) ? { kind: 'blaze', what: BLAZE[sit.place], side } : null;
}
/** Someone still in the driver's seat after a crash. locked: they can't open it for you, so a window has to be broken. jam: the door needs a second, harder pull. stuck: the buckle won't let go, so the belt has to be cut. fire: it starts under the hood, and spreads. */
export const carFor = (sit, r) => { const a = [r(), r(), r(), r()], fire = a[2] < 0.35 && !sit.refuses; return { kind: 'car', jam: a[0] < 0.35, stuck: a[1] < 0.3, fire, ...(sit.level === 'mfr' && sit.loc !== 'A' && !fire && a[3] < 0.4 && { locked: true }) }; };
/** A hood fire has more to get through before it reaches the seats. */
export const HOOD = 0.6;
/** Ways round a car to its driver's door, for someone at x, z. The car is around the origin, with its front to +z and that door on the +x side. */
export function roundCar(x, z, open) {
  if (x > 0.75) return open && z > 0.75 ? [[2.15, 0.9]] : [];
  if (z > 2.4) return [[1.7, 2.8], [2.15, 0.9]];
  return [...(x < -1.2 && z > -2.6 ? [[-1.8, -2.8]] : []), [1.2, -2.8]];
}
/** How fast someone can be dragged, in metres a second: hard work alone, easier with help. */
export const pullSpeed = (helped, large) => (helped ? 0.85 : 0.55) * (large ? 0.75 : 1);

const dot = () => (dot.t ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.45, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })());
/** The fire itself: tongues of flame inside its edge, smoke above, scorched ground and a flickering light. */
export function blazeLook() {
  const o = new THREE.Group(), char = new THREE.Mesh(new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0c0a09', roughness: 1, transparent: true, opacity: 0.86, polygonOffset: true, polygonOffsetFactor: -2 })); char.position.y = 0.01; o.add(char);
  const light = new THREE.PointLight('#ff8a3a', 8, 9, 1.8); light.position.y = 0.9; o.add(light);
  const F = Array.from({ length: 46 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color: ['#ff6a14', '#ffa62e', '#ff4a0c', '#ffd873'][i % 4], transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false })); s.userData = { a: i * 2.399, d: Math.sqrt((i + 0.5) / 46), p: (i * 0.618) % 1, k: 0.75 + ((i * 0.37) % 0.6) }; o.add(s); return s; });
  const M = Array.from({ length: 12 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color: '#2b2927', transparent: true, opacity: 0.3, depthWrite: false })); s.userData = { a: i * 2.399, p: i / 12 }; o.add(s); return s; });
  o.userData.size = (r) => { o.userData.r = r; char.scale.setScalar(r * 0.95); };
  o.userData.tick = (t) => {
    const r = o.userData.r ?? 0.4, h = 0.45 + r * 0.42; light.intensity = (5 + r * 7) * (0.8 + 0.2 * Math.sin(t * 17) * Math.sin(t * 7.3)); light.distance = 5 + r * 3;
    for (const s of F) { const u = s.userData, p = (t * (0.9 + u.k * 0.5) + u.p) % 1, d = u.d * r * 0.8 * (1 - p * 0.45), tall = h * u.k * (1.25 - u.d * 0.6); s.position.set(Math.cos(u.a) * d + Math.sin(t * 5 + u.a) * 0.05 * p, 0.05 + p * tall, Math.sin(u.a) * d); const w = (0.24 + r * 0.15) * (1 - p * 0.75); s.scale.set(w, w * 1.9, 1); s.material.opacity = 0.8 * (1 - p) * Math.min(1, p * 8 + 0.3); }
    for (const s of M) { const u = s.userData, p = (t * 0.16 + u.p) % 1; s.position.set(Math.cos(u.a) * r * 0.4 + p * 0.9, h * 0.7 + p * 3.4, Math.sin(u.a) * r * 0.4); s.scale.setScalar(0.5 + r * 0.4 + p * 2.2); s.material.opacity = 0.34 * (1 - p) * Math.min(1, p * 5); }
  }; o.userData.size(START); return o;
}
