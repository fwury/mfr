// A fire that spreads: licking flames, glow on the ground, embers and rising smoke. Two draws, all worked out in the shader, so it costs little.
//   const f = blaze({ low });  f.userData.size(r) sets its radius in metres;  f.userData.tick(t) moves it, t in seconds;  f.userData.dispose()
import * as THREE from 'three';

const NOISE = `
float h1(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n1(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { return n1(p) * 0.55 + n1(p * 2.1 + 7.0) * 0.28 + n1(p * 4.3 + 3.0) * 0.17; }`;
// aKind: 0 flame, 1 smoke, 2 ember. aSeed: place in the circle (angle, distance), chance, size.
const VERT = `
attribute float aKind; attribute vec4 aSeed; uniform float uT, uR; varying vec2 vP; varying float vKind, vAge, vSeed, vFar;
void main() {
  vP = position.xy; vKind = aKind; vSeed = aSeed.z * 61.0; float rad = uR * aSeed.y, big = pow(uR, 0.62); vec3 o = vec3(cos(aSeed.x) * rad, 0.0, sin(aSeed.x) * rad); vec2 s; vAge = 0.0; vFar = aSeed.y;
  if (aKind < 0.5) { s = vec2(0.86, 1.0) * big * mix(vec2(1.1, 1.2), vec2(0.62, 0.42), aSeed.y * aSeed.y) * (0.75 + 0.5 * aSeed.w); s.y *= (0.62 + 0.75 * fract(aSeed.z * 7.3)) * (0.88 + 0.12 * sin(uT * (5.0 + 3.0 * aSeed.z) + vSeed)); o.y = s.y * 0.94; }
  else if (aKind < 1.5) { float a = fract(uT * 0.17 * (0.8 + 0.4 * aSeed.w) + aSeed.z); vAge = a; s = vec2(0.35 + 1.0 * a) * big; o = o * 0.6; o.y = big * (1.0 + a * 3.4); o.xz += vec2(0.55, 0.22) * a * a * big * 2.0 + 0.15 * vec2(sin(uT * 0.7 + vSeed), cos(uT * 0.6 + vSeed)) * a; }
  else { float a = fract(uT * 0.45 * (0.7 + 0.6 * aSeed.w) + aSeed.z); vAge = a; s = vec2(0.011) * (1.3 - a); o.y = big * a * 2.7; o.xz += 0.22 * big * vec2(sin(uT * 2.1 + vSeed * 3.0), cos(uT * 1.7 + vSeed * 5.0)) * a + vec2(0.4, 0.16) * a * a * big; }
  vec4 c = modelViewMatrix * vec4(o, 1.0); vec3 up = aKind < 0.5 ? normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz) : vec3(0.0, 1.0, 0.0), rt = normalize(cross(up, normalize(-c.xyz)));
  c.xyz += rt * position.x * s.x + up * position.y * s.y; gl_Position = projectionMatrix * c;
}`;
const FRAG = `
varying vec2 vP; varying float vKind, vAge, vSeed, vFar; uniform float uT, uLight; ${NOISE}
void main() { // colour comes out already multiplied by how solid it is, so flames add light and smoke covers
  if (vKind < 0.5) {
    float y = vP.y * 0.5 + 0.5; vec2 q = vec2(vP.x * 1.15, y * 1.35 - uT * (1.0 + 0.35 * fract(vSeed))); float n = fb(q * 2.4 + vSeed), sway = (fb(vec2(vSeed, y * 1.4 - uT * 0.9)) - 0.5) * 1.1 * y;
    float w = mix(0.92, 0.04, pow(y, 0.62)), x = abs(vP.x + sway + (n - 0.5) * 0.75 * y), body = (1.0 - smoothstep(w * 0.25, w, x)) * smoothstep(-0.12, 0.10, y), heat = clamp(body * (1.22 - y * 0.80) - (1.0 - n) * 0.95 * (0.45 + y * 0.9), 0.0, 1.0); if (heat < 0.01) discard;
    vec3 c = mix(vec3(0.75, 0.07, 0.005), vec3(1.0, 0.33, 0.03), smoothstep(0.03, 0.30, heat)); c = mix(c, vec3(1.0, 0.70, 0.22), smoothstep(0.28, 0.62, heat)); c = mix(c, vec3(1.0, 0.92, 0.62), smoothstep(0.62, 0.95, heat));
    float a = smoothstep(0.01, 0.24, heat) * smoothstep(0.02, 0.26, y + 0.10 * (n - 0.5)); gl_FragColor = vec4(c * a * 0.92, a * 0.80);
  } else if (vKind < 1.5) {
    float d = length(vP), n = fb(vP * 1.7 + vec2(vSeed, vSeed - uT * 0.35)), a = smoothstep(1.0, 0.25, d + (n - 0.5) * 0.95) * smoothstep(0.0, 0.18, vAge) * (1.0 - smoothstep(0.45, 1.0, vAge)) * 0.46; if (a < 0.004) discard;
    vec3 c = mix(vec3(0.30, 0.13, 0.05), vec3(0.095, 0.092, 0.09) * uLight * (0.7 + 0.6 * n), smoothstep(0.0, 0.28, vAge)); gl_FragColor = vec4(c * a, a);
  } else { float a = (1.0 - smoothstep(0.2, 1.0, length(vP))) * (1.0 - vAge * vAge) * step(0.25, fract(vSeed * 3.7 + uT * 1.3)); gl_FragColor = vec4(vec3(1.0, 0.42, 0.08) * a * 1.6, 0.0); }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** What it has burned, and the glow on the ground round it. */
const GROUND = `
varying vec2 vP; uniform float uT, uR; ${NOISE}
void main() { float d = length(vP) * 1.9, n = fb(vP * uR * 3.2 + 4.0), e = d + (n - 0.5) * 0.55, char_ = 1.0 - smoothstep(0.80, 1.02, e); if (d > 1.9) discard;
  float coal = char_ * smoothstep(0.53, 0.75, fb(vP * uR * 9.0) + 0.09 * sin(uT * 2.3 + n * 20.0)), glow = pow(max(0.0, 1.0 - d / 1.9), 2.0) * (0.24 + 0.05 * sin(uT * 9.0) * sin(uT * 5.3));
  gl_FragColor = vec4(vec3(0.012, 0.010, 0.009) * char_ + vec3(1.0, 0.22, 0.03) * coal * 0.8 + vec3(1.0, 0.36, 0.08) * glow, char_ * 0.93);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function blaze({ low = false, light = 1, seed = 5 } = {}) {
  const g = new THREE.Group(), u = { uT: { value: 0 }, uR: { value: 0.45 }, uLight: { value: light } }; let s = seed * 48271; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const kinds = [[1, low ? 7 : 16], [0, low ? 14 : 32], [2, low ? 0 : 34]], n = kinds.reduce((a, k) => a + k[1], 0), geo = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(2, 2); geo.index = quad.index; geo.setAttribute('position', quad.attributes.position); geo.instanceCount = n;
  const kind = [], seeds = []; for (const [k, c] of kinds) for (let i = 0; i < c; i++) { kind.push(k); seeds.push(i * 2.39996 + rnd() * 0.4, Math.sqrt((i + 0.3) / c) * 0.92, k === 1 ? i / c : rnd(), rnd()); }
  geo.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(kind), 1)); geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(seeds), 4));
  const mix = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u }, fire = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...mix, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide })); fire.frustumCulled = false; fire.renderOrder = 6;
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...mix, vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: GROUND, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); bed.position.y = 0.012; bed.renderOrder = 2;
  g.add(bed, fire); // no real light: adding one makes every material in the scene start again, which freezes the game for a moment
  g.userData = { size(x) { u.uR.value = x; bed.scale.set(x * 1.9, 1, x * 1.9); }, tick(t) { u.uT.value = t % 3600; }, dispose() { g.removeFromParent(); quad.dispose(); for (const m of [fire, bed]) { m.geometry.dispose(); m.material.dispose(); } } };
  g.userData.size(0.45); g.userData.tick(0); return g;
}
