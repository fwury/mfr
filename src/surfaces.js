// The material library: photographed and scanned surfaces at their real size. Every place asks for them by name.
//
//   await loadSurfaces(['brick', 'asphalt']);                  // before building; 2K pictures on High and Ultra, 1K otherwise
//   const m = surface('brick', { per: 1 / 1.4, foot: 0.5 });   // a MeshStandardMaterial
//
// Shapes carry texture coordinates in metres times `per` (what metres(g, per) gives), or none at all with `wrap: true`: then the surface is laid on by position, for boxes, rails and anything small.
// So that nothing visibly repeats, each surface is laid a second time, turned and at another scale, in patches (`mix`), and has broad stains over it (`dirt`, 0 to 1). `foot` darkens walls just above the ground. `tint`: the vertex colour that stands for the scan's own colour.
// Values are honest: colour as measured, no light in it, metal 0 or 1. Brightness belongs to the lighting.
// Made by tools/surfaces.py from CC0 scans (assets/surfaces/CREDITS.md).
import * as THREE from 'three';
import { openPack, loadTexture } from './textures.js';
import { savedQuality } from './render.js';

const SET = { asphalt: 'street', sidewalk: 'street', brick: 'street', paintedbrick: 'street', concrete: 'street', grunge: 'street', deck: 'street', blocks: 'hall', limestone: 'hall', floor: 'hall', lawn: 'nature', path: 'nature', cherry: 'bark', willow: 'bark', leaves: 'earth', snow: 'open', sand: 'open', timber: 'earth', boards: 'hall', plaster: 'hall', veneer: 'hall', scuffs: 'hall', canvas: 'camp', gravel: 'camp' };
/** How each is laid unless told otherwise. mix: patches of the second layer (not for things with a pattern to keep). */
const LAID = { asphalt: { mix: 1, dirt: 0.5 }, sidewalk: { dirt: 0.55 }, brick: { dirt: 0.5, tint: '#d3a08a' }, paintedbrick: { dirt: 0.35 }, concrete: { mix: 1, dirt: 0.6, tint: '#c9c6bd' }, grunge: { mix: 1 }, deck: { dirt: 0.3, tint: '#c9a27a' }, blocks: { dirt: 0.3 }, limestone: { mix: 1, dirt: 0.25 }, floor: { dirt: 0.3 }, lawn: { mix: 1, dirt: 0.5 }, path: { mix: 1, dirt: 0.55 }, gravel: { mix: 1, dirt: 0.4 }, leaves: { mix: 1, dirt: 0.35 }, snow: { mix: 1, dirt: 0.12 }, sand: { mix: 1, dirt: 0.3 }, timber: { dirt: 0.3 }, boards: { dirt: 0.25 }, veneer: { dirt: 0.25, paint: 1 }, plaster: { dirt: 0.2 } };
const GROUND = /^(asphalt|lawn|path|gravel|leaves|snow|sand)$/; // only these are laid twice: walls are seen in pieces
const FLATTER = /^(blocks|limestone|plaster|veneer|worn|floor)$/; // indoor walls, polished floors and painted things go without relief on Medium
const SMALL = new Set(['snow', 'timber', 'sand', 'limestone']); // at 1K these come from a small pack of their own
const made = new Map();
/** The setting to load for. Tests and viewers can set globalThis.surfaceQuality. */
export const detail = () => globalThis.surfaceQuality ?? savedQuality();
/** Fetches surfaces by name. 'lawn:1k' takes the smaller picture even on High, to save fetching a second large pack for something seen only in passing. Safe to call again: each is fetched once for each level of detail. */
export async function loadSurfaces(names) {
  const q = detail(), big = q === 'high' || q === 'ultra', low = q === 'low'; await Promise.all(names.map(async (n) => { const light = n.endsWith(':1k'); n = n.replace(':1k', '');
    const set = SET[n]; if (!set) throw new Error(`No surface called ${n}`); const had = made.get(n); if (had && (light || had.big >= big)) return; const one = await openPack((light || !big) && SMALL.has(n) ? 'assets/surfaces/small.bin' : `assets/surfaces/${set}${big && !light && set !== 'bark' ? '2k' : ''}.bin`), i = one.json(n), get = (k, o) => one.texture(`${n}.${k}`, { aniso: big ? 4 : 2, ...(low && { max: 512 }), ...o });
    const [map, normal, arm] = await Promise.all([get('color', { kind: 'color' }), low ? null : get('normal', { kind: 'normal', aniso: 1 }), low ? null : get('arm', { kind: 'data', aniso: 1 })]); made.set(n, { map, normal, arm, big: big && !light, ...i }); })); }
export const has = (n) => made.has(n);
/** The pictures themselves, and { size (metres), mean (linear colour), rough }. */
export const scan = (n) => made.get(n);

/** Soft random patches, looked up instead of worked out: 32 cells across in red, 109 in green. Repeats every 32 cells. */
let patches = null; const noisePic = () => { if (patches) return patches; const N = 256, d = new Uint8Array(N * N * 4), lay = (k, n, seed) => { let s = seed; const g = Float32Array.from({ length: n * n }, () => (s = (s * 16807) % 2147483647) / 2147483647), f = (t) => t * t * (3 - 2 * t); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x / N) * n, v = (y / N) * n, i = Math.floor(u), j = Math.floor(v), a = f(u - i), b = f(v - j), at = (p, q) => g[(q % n) * n + (p % n)]; d[(y * N + x) * 4 + k] = 255 * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b); } }; lay(0, 32, 77); lay(1, 109, 991); patches = new THREE.DataTexture(d, N, N); patches.wrapS = patches.wrapT = THREE.RepeatWrapping; patches.minFilter = patches.magFilter = THREE.LinearFilter; patches.needsUpdate = true; return patches; };
const NOISE = `varying vec3 vSurfP; varying vec3 vSurfN; uniform sampler2D surfNoise;
float surfNear; float surfFar; vec2 surfAt; float surfMix, surfDirt; vec2 surfTurn(vec2 u) { return vec2(u.y, -u.x) * 0.79 + vec2(0.37, 0.61); }`;
const n3 = (v) => v.toFixed(4), lin = (c) => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };
/** Where on the picture each point lies, which patch it's in, and how dirty it is. */
const PLACE = (o, size) => `{ vec3 P = vSurfP, N = abs(vSurfN); vec2 flat2 = N.y > max(N.x, N.z) ? P.xz : N.x > N.z ? P.zy : P.xy; ${o.wrap ? `surfAt = flat2 / ${n3(size)};` : `surfAt = vMapUv / ${n3(o.per * size)};`}
  ${o.mix || o.dirt || o.foot ? `vec2 near2 = texture2D(surfNoise, (flat2 * 0.33 + P.yx * 0.11) / 32.0).rg, far2 = texture2D(surfNoise, flat2 * 0.00266 + 0.4).rg; float a = near2.x, b = near2.y, c = far2.x; surfNear = b; surfFar = far2.y; surfMix = ${o.mix ? 'smoothstep(0.42, 0.60, a * 0.6 + b * 0.4)' : '0.0'}; surfDirt = smoothstep(0.38, 0.9, c * 0.45 + a * 0.35 + b * 0.2);` : 'surfMix = 0.0; surfDirt = 0.0; surfNear = surfFar = 0.5;'} }`;
/** On Low: the picture and its tint, nothing worked out for each point, so that it costs what any picture does. */
function lean(m, key, o, s) {
  const was = m.onBeforeCompile, k0 = m.customProgramCacheKey?.() ?? '', T = o.tint && m.vertexColors ? lin(o.tint).map((v) => n3(1 / v)) : null; if (o.wrap) { m.map = null; return m; } m.roughnessMap = m.aoMap = m.normalMap = null;
  m.onBeforeCompile = function (p, r) { was?.call(this, p, r); p.fragmentShader = p.fragmentShader.replace('#include <map_fragment>', `{ vec3 c = texture2D(map, vMapUv / ${n3(o.per * s.size)}).rgb; ${o.paint ? `c = mix(vec3(1.0), c / ${n3(s.mean[1])}, ${n3(o.paint)});` : ''} ${T ? `vec3 t = vColor.rgb * vec3(${T.join()}); float tl = dot(t, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = diffuseColor.rgb / max(vColor.rgb, vec3(1e-3)) * c * mix(vec3(mix(1.0, tl, 0.6)), t, 0.45);` : 'diffuseColor.rgb *= c;'} }`); }; m.customProgramCacheKey = () => `${k0}|lean|${key}|${JSON.stringify(o)}`; return m;
}
function dress(m, key, o, s) {
  const q = detail(); if (q === 'low') return lean(m, key, o, s); if (q === 'medium') { if (o.wrap && o.paint) { m.map = m.normalMap = m.roughnessMap = m.aoMap = null; return m; } o = { ...o, mix: 0, mid: 1, ...(!GROUND.test(key) && { dirt: 0, foot: 0 }) }; m.roughness *= m.roughnessMap ? s.rough : 1; m.roughnessMap = m.aoMap = null; if (FLATTER.test(key)) m.normalMap = null; } else if (!GROUND.test(key)) o = { ...o, mix: 0 }; const was = m.onBeforeCompile, k0 = m.customProgramCacheKey?.() ?? ''; m.onBeforeCompile = function (p, r) {
    was?.call(this, p, r); p.uniforms.surfNoise = { value: noisePic() }; p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSurfP; varying vec3 vSurfN;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nvSurfP = (modelMatrix * q).xyz; vSurfN = inverseTransformDirection(transformedNormal, viewMatrix); }');
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE);
    const T = o.tint && m.vertexColors ? lin(o.tint).map((v) => n3(1 / v)) : null, d = o.dirt ?? 0;
    p.fragmentShader = p.fragmentShader.replace('#include <map_fragment>', `${PLACE(o, s.size)}
{ vec3 c = texture2D(map, surfAt).rgb; ${o.mix ? 'if (surfMix > 0.004) c = mix(c, texture2D(map, surfTurn(surfAt)).rgb, surfMix);' : ''} ${o.paint ? `c = mix(vec3(1.0), c / ${n3(s.mean[1])}, ${n3(o.paint)});` : ''} c *= 1.0 - ${n3(d * 0.42)} * surfDirt; ${d ? `c *= 1.0 + ${n3(d * 0.16)} * (surfFar - 0.5);` : ''}
  ${o.foot ? `c *= 1.0 - ${n3(o.foot * 0.55)} * (1.0 - smoothstep(0.0, 0.28 + 0.5 * surfNear, vSurfP.y - ${n3(o.ground ?? 0)}));` : ''} ${T ? `vec3 t = vColor.rgb * vec3(${T.join()}); float tl = dot(t, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = diffuseColor.rgb / max(vColor.rgb, vec3(1e-3)) * c * mix(vec3(mix(1.0, tl, 0.6)), t, 0.45);` : 'diffuseColor.rgb *= c;'} }
#undef USE_MAP
#include <map_fragment>`);
    if (m.roughnessMap) p.fragmentShader = p.fragmentShader.replace('#include <roughnessmap_fragment>', `#undef USE_ROUGHNESSMAP
#include <roughnessmap_fragment>
vec3 surfArm = texture2D(roughnessMap, surfAt).rgb; ${o.mix ? 'if (surfMix > 0.004) surfArm = mix(surfArm, texture2D(roughnessMap, surfTurn(surfAt)).rgb, surfMix);' : ''} roughnessFactor = clamp(roughnessFactor * ${o.paint ? `mix(1.0, surfArm.g / ${n3(s.rough)}, ${n3(o.paint)})` : 'surfArm.g'} + ${n3(d * 0.10)} * surfDirt, 0.03, 1.0);`).replace('#include <aomap_fragment>', `#undef USE_AOMAP
#include <aomap_fragment>
{ float ao = ${o.paint ? `mix(1.0, surfArm.r, ${n3(o.paint * 0.6)})` : 'surfArm.r'}; reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; }`);
    if (m.normalMap) p.fragmentShader = p.fragmentShader.replace('#include <normal_fragment_maps>', o.wrap ? `{ vec2 e = texture2D(normalMap, surfAt).xy * 2.0 - 1.0; e *= ${n3(o.bump ?? 1)}; vec3 N = vSurfN, A = abs(N), t = A.y > max(A.x, A.z) ? vec3(e.x, 0.0, e.y) : A.x > A.z ? vec3(0.0, e.y, e.x) : vec3(e.x, e.y, 0.0); normal = normalize(normal + (viewMatrix * vec4(t, 0.0)).xyz); }
#undef USE_NORMALMAP_TANGENTSPACE
#include <normal_fragment_maps>` : `{ vec2 e = texture2D(normalMap, surfAt).xy * 2.0 - 1.0; ${o.mix ? 'if (surfMix > 0.004) { vec2 f = texture2D(normalMap, surfTurn(surfAt)).xy * 2.0 - 1.0; e = mix(e, vec2(-f.y, f.x), surfMix); }' : ''} vec3 q = vec3(e, sqrt(clamp(1.0 - dot(e, e), 0.0, 1.0))); q.xy *= ${n3(o.bump ?? 1)}; normal = normalize(tbn * q); }
#undef USE_NORMALMAP_TANGENTSPACE
#include <normal_fragment_maps>`);
  }; m.customProgramCacheKey = () => `${k0}|${key}|${JSON.stringify(o)}`; return m;
}
/** A material made of a scan. o: per, wrap, mix, dirt, foot, ground (height the walls stand on), tint, bump (how deep the relief is), wet, and anything MeshStandardMaterial takes in `more`. */
export function surface(name, o = {}) {
  const s = made.get(name); if (!s) throw new Error(`${name} hasn't been loaded`); const { more, wet, ...q } = { per: 1, ...LAID[name], ...o }, m = new THREE.MeshStandardMaterial({ map: s.map, normalMap: s.normal, roughnessMap: s.arm, aoMap: s.arm, roughness: s.arm ? 1 : s.rough, vertexColors: true, ...more }); if (wet) { m.roughness = 0.3; m.color.setScalar(0.62); }
  return dress(m, name, q, s);
}
/** Wear over plain painted things: gives an existing material faint stains, scuffs and uneven shine. amount 0 to 1. */
export function worn(m, amount = 0.35, o = {}) {
  const s = made.get('grunge') ?? made.get('scuffs'); if (!s || m.map) return m; m.map = s.map; if (s.arm) { m.roughnessMap = m.aoMap = s.arm; } return dress(m, 'worn', { wrap: true, paint: amount, dirt: amount * 0.6, ...o }, s);
}
export { openPack, loadTexture };
