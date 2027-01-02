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

const SET = { asphalt: 'street', sidewalk: 'street', brick: 'street', paintedbrick: 'street', concrete: 'street', grunge: 'street', deck: 'street', blocks: 'hall', limestone: 'hall', floor: 'hall', lawn: 'nature', turf: 'nature', woods: 'nature', path: 'nature', cherry: 'nature', willow: 'nature', canvas: 'camp', gravel: 'camp' };
/** How each is laid unless told otherwise. mix: patches of the second layer (not for things with a pattern to keep). */
const LAID = { asphalt: { mix: 1, dirt: 0.5 }, sidewalk: { dirt: 0.55 }, brick: { dirt: 0.5, tint: '#d3a08a' }, paintedbrick: { dirt: 0.35 }, concrete: { mix: 1, dirt: 0.6, tint: '#c9c6bd' }, grunge: { mix: 1 }, deck: { dirt: 0.3, tint: '#c9a27a' }, blocks: { dirt: 0.3 }, limestone: { mix: 1, dirt: 0.25 }, floor: { dirt: 0.3 }, lawn: { mix: 1, dirt: 0.5 }, turf: { mix: 1, dirt: 0.5 }, woods: { mix: 1, dirt: 0.5 }, path: { mix: 1, dirt: 0.55 }, gravel: { mix: 1, dirt: 0.4 } };
const made = new Map();
/** The setting to load for. Tests and viewers can set globalThis.surfaceQuality. */
export const detail = () => globalThis.surfaceQuality ?? savedQuality();
/** Fetches surfaces by name. Safe to call again: each is fetched once for each level of detail. */
export async function loadSurfaces(names) {
  const q = detail(), big = q === 'high' || q === 'ultra', low = q === 'low'; await Promise.all(names.map(async (n) => {
    const set = SET[n]; if (!set) throw new Error(`No surface called ${n}`); const had = made.get(n); if (had && had.big >= big) return; const one = await openPack(`assets/surfaces/${set}.bin`), i = one.json(n), two = big && i.two ? await openPack(`assets/surfaces/${set}2k.bin`) : one, get = (k, o) => two.texture(`${n}.${k}`, { aniso: low ? 4 : 8, ...(low && { max: 512 }), ...o });
    const [map, normal, arm] = await Promise.all([get('color', { kind: 'color' }), low ? null : get('normal', { kind: 'normal' }), low ? null : get('arm', { kind: 'data' })]); made.set(n, { map, normal, arm, big, ...i }); })); }
export const has = (n) => made.has(n);
/** The pictures themselves, and { size (metres), mean (linear colour), rough }. */
export const scan = (n) => made.get(n);

const NOISE = `varying vec3 vSurfP; varying vec3 vSurfN;
float sh(vec2 p) { p = fract(p * vec2(0.1031, 0.1131)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y * 7.13); }
float sn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sh(i), sh(i + vec2(1, 0)), f.x), mix(sh(i + vec2(0, 1)), sh(i + vec2(1, 1)), f.x), f.y); }
vec2 surfAt; float surfMix, surfDirt; vec2 surfTurn(vec2 u) { return vec2(u.y, -u.x) * 0.79 + vec2(0.37, 0.61); }`;
const n3 = (v) => v.toFixed(4), lin = (c) => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };
/** Where on the picture each point lies, which patch it's in, and how dirty it is. */
const PLACE = (o, size) => `{ vec3 P = vSurfP, N = abs(vSurfN); vec2 flat2 = N.y > max(N.x, N.z) ? P.xz : N.x > N.z ? P.zy : P.xy; ${o.wrap ? `surfAt = flat2 / ${n3(size)};` : `surfAt = vMapUv / ${n3(o.per * size)};`}
  float a = sn(flat2 * 0.33 + P.yx * 0.11), b = sn(flat2 * 1.13 + 7.0), c = sn(flat2 * 0.085 + 3.0); surfMix = ${o.mix ? 'smoothstep(0.42, 0.60, a * 0.6 + b * 0.4)' : '0.0'}; surfDirt = smoothstep(0.38, 0.9, c * 0.45 + a * 0.35 + b * 0.2); }`;
function dress(m, key, o, s) {
  const was = m.onBeforeCompile, k0 = m.customProgramCacheKey?.() ?? ''; m.onBeforeCompile = function (p, r) {
    was?.call(this, p, r); p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSurfP; varying vec3 vSurfN;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nvSurfP = (modelMatrix * q).xyz; vSurfN = inverseTransformDirection(transformedNormal, viewMatrix); }');
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE);
    const T = o.tint ? lin(o.tint).map((v) => n3(1 / v)) : null, d = o.dirt ?? 0;
    p.fragmentShader = p.fragmentShader.replace('#include <map_fragment>', `${PLACE(o, s.size)}
{ vec3 c = texture2D(map, surfAt).rgb; ${o.mix ? 'if (surfMix > 0.004) c = mix(c, texture2D(map, surfTurn(surfAt)).rgb, surfMix);' : ''} ${o.paint ? `c = mix(vec3(1.0), c / ${n3(s.mean[1])}, ${n3(o.paint)});` : ''} c *= 1.0 - ${n3(d * 0.42)} * surfDirt; ${d ? `c *= 1.0 + ${n3(d * 0.16)} * (sn(vSurfP.xz * 0.05 + vSurfP.y * 0.07) - 0.5);` : ''}
  ${o.foot ? `c *= 1.0 - ${n3(o.foot * 0.55)} * (1.0 - smoothstep(0.0, 0.28 + 0.5 * sn(vec2(vSurfP.x + vSurfP.z, 1.0) * 2.3), vSurfP.y - ${n3(o.ground ?? 0)}));` : ''} ${T ? `vec3 t = vColor.rgb * vec3(${T.join()}); float tl = dot(t, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = diffuseColor.rgb / max(vColor.rgb, vec3(1e-3)) * c * mix(vec3(mix(1.0, tl, 0.6)), t, 0.45);` : 'diffuseColor.rgb *= c;'} }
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
  const s = made.get('grunge'); if (!s || m.map) return m; m.map = s.map; if (s.arm) { m.roughnessMap = m.aoMap = s.arm; } return dress(m, 'worn', { wrap: true, paint: amount, dirt: amount * 0.6, ...o }, s);
}
export { openPack, loadTexture };
