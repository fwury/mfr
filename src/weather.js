// Rain, splashes and puddles. Everything moves in the shader, so it costs the processor nothing.
import * as THREE from 'three';

const quads = (n, seeds) => { const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * seeds }, Math.random), seeds)); g.instanceCount = n; return g; };
/** Roofs and bridges that keep the weather off. list: [{ x, z, hw, hd, c, s, y }], c and s the cosine and sine of its turn, y how high its underside is. */
const COVERS = 8, roofs = (list = []) => ({ uCovA: { value: Array.from({ length: COVERS }, (_, i) => { const q = list[i]; return q ? new THREE.Vector4(q.x, q.z, q.hw, q.hd) : new THREE.Vector4(0, 0, -1, -1); }) }, uCovB: { value: Array.from({ length: COVERS }, (_, i) => new THREE.Vector3(list[i]?.c ?? 1, list[i]?.s ?? 0, list[i]?.y ?? 3)) }, uShift: { value: new THREE.Vector2() } });
const DRY = `uniform vec4 uCovA[${COVERS}]; uniform vec3 uCovB[${COVERS}]; uniform vec2 uShift;
float open(vec3 p) { for (int i = 0; i < ${COVERS}; i++) { if (uCovA[i].z < 0.0) break; vec2 d = p.xz + uShift - uCovA[i].xy; vec3 b = uCovB[i]; if (p.y < b.z && abs(d.x * b.x - d.y * b.y) < uCovA[i].z && abs(d.x * b.y + d.y * b.x) < uCovA[i].w) return 0.0; } return 1.0; }
`;
/** Streaks all round the viewer, and rings where drops land. level: is the ground flat enough here for rings? glow: how light the drops look. */
export function rain({ low = false, level = true, glow = 1, covers } = {}) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.3 : 1, g = new THREE.Group(), u = { uT: { value: 0 }, uGlow: { value: glow }, ...roofs(covers) }, add = (geo, vertexShader, fragmentShader) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader, fragmentShader })); m.frustumCulled = false; m.renderOrder = 5; g.add(m); return m; };
  const OUT = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';
  add(quads(Math.round((low ? 1300 : 4200) * calm), 4), `${DRY}attribute vec4 aSeed; uniform float uT; varying vec2 vQ; varying float vA;
    void main() { float R = mix(5.0, 17.0, aSeed.w), H = 10.0; vec3 v = normalize(vec3(0.07, -1.0, 0.035)), p = vec3((aSeed.x - 0.5) * 2.0 * R, 0.0, (aSeed.z - 0.5) * 2.0 * R); p.xz = mod(p.xz - cameraPosition.xz + R, 2.0 * R) - R + cameraPosition.xz;
      float f = fract(aSeed.y + uT * (0.88 + 0.2 * aSeed.w)); p += v * f * H; p.y += H - 0.2; float out_ = open(p); vec3 to = cameraPosition - p; float d = length(to); vec3 s = normalize(cross(v, to));
      p += s * position.x * max(0.005, d * 0.0026) + v * position.y * (0.42 + 0.3 * aSeed.w); vQ = position.xy + 0.5; vA = out_ * smoothstep(0.5, 1.6, d) * (1.0 - 0.55 * smoothstep(6.0, 17.0, d)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    `varying vec2 vQ; varying float vA; uniform float uGlow; void main() { float a = vA * smoothstep(0.0, 0.35, vQ.y) * smoothstep(1.0, 0.7, vQ.y) * (1.0 - abs(vQ.x * 2.0 - 1.0)); gl_FragColor = vec4(vec3(1.05, 1.12, 1.18) * uGlow, a * 0.50);\n${OUT} }`);
  if (level) add(quads(Math.round((low ? 160 : 620) * calm), 3), `${DRY}attribute vec3 aSeed; uniform float uT; varying vec2 vQ; varying float vL;
    void main() { float R = 8.0, t = uT * (1.7 + aSeed.z) + aSeed.y * 9.0, n = floor(t); vL = fract(t); vec2 q = fract(vec2(aSeed.x * 7.13 + n * 0.618, aSeed.y * 5.71 + n * 0.367 + aSeed.z)); q = mod((q - 0.5) * 2.0 * R - cameraPosition.xz + R, 2.0 * R) - R + cameraPosition.xz;
      vec3 p = vec3(q.x, 0.012, q.y); p += vec3(position.x, 0.0, position.y) * (0.02 + 0.05 * vL) * open(p); vQ = position.xy * 2.0; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    `varying vec2 vQ; varying float vL; uniform float uGlow; void main() { float d = length(vQ), a = smoothstep(0.55, 0.78, d) * smoothstep(1.0, 0.85, d) * (1.0 - vL) + (1.0 - smoothstep(0.0, 0.22, d)) * step(vL, 0.25); if (a < 0.01) discard; gl_FragColor = vec4(vec3(1.0, 1.06, 1.1) * uGlow, a * 0.3);\n${OUT} }`);
  g.userData.tick = (t, dt, cam, shift) => { u.uT.value = t % 3600; if (shift) u.uShift.value.set(shift.x, shift.z); }; return g;
}
/** Snow drifting down all round the viewer: big soft flakes close by, fine ones further off. glow: how light it looks. */
export function snow({ low = false, glow = 1, covers } = {}) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.35 : 1, u = { uT: { value: 0 }, uGlow: { value: glow }, ...roofs(covers) };
  const m = new THREE.Mesh(quads(Math.round((low ? 1100 : 4400) * calm), 4), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `${DRY}attribute vec4 aSeed; uniform float uT; varying vec2 vQ; varying float vA;
    void main() { float R = mix(3.5, 18.0, aSeed.w), H = 9.0, w = uT * (0.35 + 0.4 * aSeed.x) + aSeed.z * 40.0; vec3 p = vec3((aSeed.x - 0.5) * 2.0 * R + uT * 0.22 + 0.30 * sin(w), 0.0, (aSeed.z - 0.5) * 2.0 * R + 0.24 * cos(w * 0.8)); p.xz = mod(p.xz - cameraPosition.xz + R, 2.0 * R) - R + cameraPosition.xz;
      p.y = H - 0.2 - fract(aSeed.y + uT * (0.085 + 0.055 * aSeed.w)) * H; vec4 c = viewMatrix * vec4(p, 1.0); float d = -c.z; c.xy += position.xy * max(0.018 + 0.022 * aSeed.x, d * 0.0052); vQ = position.xy * 2.0; vA = open(p) * smoothstep(0.35, 1.3, d) * (1.0 - 0.45 * smoothstep(7.0, 18.0, d)); gl_Position = projectionMatrix * c; }`,
    fragmentShader: `varying vec2 vQ; varying float vA; uniform float uGlow; void main() { float a = smoothstep(1.0, 0.25, length(vQ)) * vA * 0.92; if (a < 0.01) discard; gl_FragColor = vec4(vec3(1.5, 1.52, 1.56) * uGlow, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` })); m.frustumCulled = false; m.renderOrder = 5; m.userData.tick = (t, dt, cam, shift) => { u.uT.value = t % 3600; if (shift) u.uShift.value.set(shift.x, shift.z); }; return m;
}
/** Give wet ground its puddles: water lies in the low spots, dark and mirror-smooth, with rings from the drops. */
export function puddles(root, low) {
  const done = new Set(); root.traverse((o) => { const m = o.material; if (!o.isMesh || Array.isArray(m) || !m?.isMeshStandardMaterial || done.has(m) || !m.map || o.castShadow || m.transparent || m.roughness > 0.35 || !o.geometry.attributes.normal || o.geometry.attributes.normal.getY(0) < 0.9) return; done.add(m); if (m.userData.puddles) return; m.userData.puddles = true;
    const was = m.onBeforeCompile, key = m.customProgramCacheKey(), time = (root.userData.wet ??= { value: 0 });
    m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.uniforms.uWetT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWetP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWetP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWetP; uniform float uWetT; float gPool = 0.0; float wh(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float wn(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1, 0)), f.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('#include <roughnessmap_fragment>', `{ vec2 q = vWetP.xz; float n = wn(q * 0.55) * 0.62 + wn(q * 1.7 + 9.0) * 0.28 + wn(q * 6.0) * 0.10; gPool = smoothstep(0.60, 0.66, n); diffuseColor.rgb *= mix(1.0 - 0.25 * smoothstep(0.50, 0.60, n), 0.42, gPool); }
#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.045, gPool);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (gPool > 0.01) { vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); vec2 w = vec2(0.0);
${low ? '' : `  if (vViewPosition.z < 12.0) for (int k = 0; k < 2; k++) { vec2 g = vWetP.xz * (k == 0 ? 3.1 : 4.3) + float(k) * 5.7, i = floor(g), f = fract(g) - 0.5; float h = wh(i + float(k) * 13.0), t = fract(uWetT * (0.8 + 0.5 * h) + h * 7.0), d = length(f - (vec2(wh(i + 3.0), wh(i + 8.0)) - 0.5) * 0.3); w += normalize(f + 1e-4) * sin((d - t * 0.42) * 60.0) * exp(-pow((d - t * 0.42) * 14.0, 2.0)) * (1.0 - t) * 0.16; }`}
  normal = normalize(mix(normal, normalize(up + (viewMatrix * vec4(w.x, 0.0, w.y, 0.0)).xyz), gPool)); }`); };
    m.customProgramCacheKey = () => key + '-puddles' + (low ? 'low' : ''); m.needsUpdate = true; });
  return done.size;
}
