// Draws the picture: quality presets, shadows, contact shading, bloom and colour. The rest of the game only calls draw().
import * as THREE from 'three';
import { LIT, whole } from './light.js';

/* ---------- presets ----------
   pixels: the most that are drawn, whatever the screen. msaa: edge samples. ao: [directions, steps, steps towards the light] of contact shading and small shadows, at half size.
   still: the shadow map for the place, drawn once. live: the one for people and cars, redrawn every `every` frames. mirror: steps for reflections of what's on screen, for surfaces less rough than `shiny`. */
export const PRESETS = {
  low: { name: 'Low', note: 'The smoothest, for everyday laptops. No shadows.', pixels: 1.1e6, ratio: 0.8, msaa: 2, still: 0, live: 0, every: 1, ao: null, bloom: 0, post: false },
  medium: { name: 'Medium', note: 'For newer laptops.', pixels: 1.3e6, ratio: 1, msaa: 2, still: 2048, live: 1024, every: 2, ao: [1, 4, 6], bloom: 0, post: true },
  high: { name: 'High', note: 'Best with a separate graphics card.', pixels: 2.1e6, ratio: 1.5, msaa: 4, still: 4096, live: 2048, every: 1, ao: [2, 4, 9], bloom: 4, post: true, mirror: 20, shiny: 0.26 },
  ultra: { name: 'Ultra', note: 'For a gaming computer.', pixels: 5e6, ratio: 2, msaa: 4, still: 4096, live: 4096, every: 1, ao: [3, 6, 14], bloom: 5, post: true, mirror: 36, shiny: 0.42 },
};
const DOWN = { ultra: 'high', high: 'medium', medium: 'low' };
export const REACH = { live: 12, still: 34 }; // metres each shadow map covers, each way from the patient

/* ---------- changes to Three.js's own shaders, made before any material is built ---------- */
{ // One sun, two shadow maps: the first holds what moves, the second everything that stands still. The second light itself is black and skipped.
  const C = THREE.ShaderChunk, a = C.lights_fragment_begin, from = a.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), part = a.slice(from, a.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'));
  const look = (i) => `getShadow( directionalShadowMap[ ${i} ], directionalLightShadows[ ${i} ].shadowMapSize, directionalLightShadows[ ${i} ].shadowIntensity, directionalLightShadows[ ${i} ].shadowBias, directionalLightShadows[ ${i} ].shadowRadius, vDirectionalShadowCoord[ ${i} ] )`;
  C.lights_fragment_begin = a.replace(part, `#if ( NUM_DIR_LIGHTS == 2 ) && ( NUM_DIR_LIGHT_SHADOWS == 2 ) && defined( RE_Direct ) && defined( USE_SHADOWMAP )
	{ getDirectionalLightInfo( directionalLights[ 0 ], directLight ); if ( receiveShadow ) directLight.color *= min( ${look(0)}, ${look(1)} );
	RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
#else
${part}
#endif
`);
  // Soft shadow edges with the same five places for every pixel. Three.js turns them from pixel to pixel, which leaves a woven pattern on skin.
  { const at = [[0, 0], [0.66, 0.28], [-0.28, 0.66], [-0.66, -0.28], [0.28, -0.66]], b = C.shadowmap_pars_fragment, i = b.indexOf('float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;'), j = b.indexOf(') * 0.2;', i); if (i < 0 || j < 0) throw new Error('Three.js changed its shadows: look at render.js again');
    C.shadowmap_pars_fragment = `${b.slice(0, i)}shadow = ( ${at.map(([x, y]) => `texture( shadowMap, vec3( shadowCoord.xy + vec2( ${x}, ${y} ) * radius, shadowCoord.z ) )`).join(' + ')} ) * 0.2;${b.slice(j + 8)}`; }
  // Haze glows toward the sun.
  C.fog_fragment = C.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `vec3 haze = fogColor;
	#if defined( STANDARD ) && NUM_DIR_LIGHTS > 0
		haze += directionalLights[ 0 ].color * 0.035 * pow( max( dot( normalize( - vViewPosition ), directionalLights[ 0 ].direction ), 0.0 ), 5.0 );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, haze, fogFactor );`);
}

/* ---------- from light to picture ----------
   A film-like curve (after Uchimura, "HDR theory and practice"): a soft foot, an honest straight middle where skin lies, and a long shoulder, so bright things roll off instead of clipping.
   Partly by colour channel, as film does it, partly by brightness alone, so a pale or blue face keeps its colour. */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
vec3 filmic( vec3 x ) { const float m = 0.20, a = 1.12, c = 1.22, l = 0.36; const float l0 = ( 1.0 - m ) * l / a, S0 = m + l0, S1 = m + a * l0, C2 = a / ( 1.0 - S1 );
  vec3 w0 = 1.0 - smoothstep( 0.0, m, x ), w2 = step( vec3( S0 ), x ), w1 = 1.0 - w0 - w2; return m * pow( max( x, 1e-5 ) / m, vec3( c ) ) * w0 + ( m + a * ( x - m ) ) * w1 + ( 1.0 - ( 1.0 - S1 ) * exp( - C2 * ( x - S0 ) ) ) * w2; }
vec3 CustomToneMapping( vec3 color ) { color = max( color * toneMappingExposure, 0.0 ); { float v = min( color.r, min( color.g, color.b ) ); color -= 0.68 * ( v < 0.08 ? v - 6.25 * v * v : 0.04 ); } /* the thin veil every surface throws back: without it dark skin turns grey, with all of it dark skin in the shade turns red, as if flushed */ float y = max( color.r, max( color.g, color.b ) ), t = filmic( vec3( y ) ).r; vec3 whole = color / max( y, 1e-5 ) * t; whole = mix( whole, vec3( t ), smoothstep( 1.5, 9.0, y ) * 0.8 ); return saturate( mix( whole, filmic( color ), 0.55 ) ); }`);
if (!/filmic/.test(THREE.ShaderChunk.tonemapping_pars_fragment)) throw new Error('Three.js changed its tone mapping: look at render.js again');

/* ---------- full-screen passes ---------- */
const QUAD_V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DEPTH = `uniform sampler2D tDepth; uniform vec4 uView; // tangent of half the view across and up, near, far
float away(vec2 uv) { float d = textureLod(tDepth, uv, 0.0).r; return uView.z * uView.w / (uView.w - d * (uView.w - uView.z)); }
vec3 at(vec2 uv) { float z = away(uv); return vec3((uv * 2.0 - 1.0) * uView.xy * z, -z); }`;
// Contact shading: how much of the sky each point can see, from the depth buffer (after Jimenez et al., "Practical real-time strategies for accurate indirect occlusion").
const AO_F = `varying vec2 vUv; uniform vec2 uTexel; uniform vec4 uSun; ${DEPTH} // uSun: towards the light, as the camera sees it, and how strong its small shadows are
void main() {
  vec3 p = at(vUv); float z = -p.z; if (z > 55.0) { gl_FragColor = vec4(1.0, z, 0.0, 1.0); return; }
  vec3 r = at(vUv + vec2(uTexel.x, 0.0)) - p, l = p - at(vUv - vec2(uTexel.x, 0.0)), u = at(vUv + vec2(0.0, uTexel.y)) - p, d = p - at(vUv - vec2(0.0, uTexel.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d)), v = normalize(-p); p += n * z * 0.0012;
  float R = mix(0.42, 1.1, smoothstep(3.0, 22.0, z)), px = min(R / (uView.y * z * 2.0), 0.16); ivec2 g = ivec2(gl_FragCoord.xy); // reach in screen heights
  float turn = (float(((g.x + g.y) & 3) << 2) + float(g.x & 3)) / 16.0, shift = float((g.y - g.x) & 3) / 4.0, seen = 0.0;
  for (int s = 0; s < SLICES; s++) {
    float a = (float(s) + turn) * 3.14159265 / float(SLICES); vec2 o = vec2(cos(a), sin(a)); vec3 f = vec3(o, 0.0) - v * dot(vec3(o, 0.0), v), ax = normalize(cross(f, v)), q = n - ax * dot(n, ax);
    float len = max(1e-4, length(q)), cn = clamp(dot(q, v) / len, 0.0, 1.0), gn = sign(dot(f, q)) * acos(cn); vec2 low = vec2(cos(gn + 1.5707963), cos(gn - 1.5707963)), h = low;
    for (int j = 0; j < STEPS; j++) { float k = (float(j) + shift + 0.3) / float(STEPS); k = k * k * px + uTexel.y; vec2 e = o * vec2(uView.y / uView.x, 1.0) * k;
      vec3 A = at(vUv + e) - p, B = at(vUv - e) - p; float x = length(A), y = length(B); h = max(h, mix(low, vec2(dot(A, v) / x, dot(B, v) / y), clamp(1.6 - 1.6 * vec2(x, y) / R, 0.0, 1.0))); }
    float h0 = -acos(clamp(h.y, -1.0, 1.0)), h1 = acos(clamp(h.x, -1.0, 1.0));
    seen += len * 0.25 * (2.0 * cn + 2.0 * (h0 + h1) * sin(gn) - cos(2.0 * h0 - gn) - cos(2.0 * h1 - gn));
  }
  // Small shadows the shadow map is too coarse for: hair on a brow, a chin on a collar, a hand on a chest, a shoe on the floor. A short walk towards the light.
  float dark = 0.0, face = dot(n, uSun.xyz); if (uSun.w > 0.0 && z < 16.0 && face > 0.10) {
    float len = mix(0.11, 0.34, smoothstep(0.8, 9.0, z)), far_ = float(RAY); for (int i = 0; i < RAY; i++) { float t = (float(i) + 0.35 + shift) / far_; vec3 q = p + uSun.xyz * len * t * t; q += n * 0.0015 * z; vec2 e = (q.xy / (-q.z * uView.xy)) * 0.5 + 0.5; if (e.x < 0.0 || e.y < 0.0 || e.x > 1.0 || e.y > 1.0) break; float gap = -q.z - away(e); if (gap > (0.0009 + 0.0014 * z) / clamp(1.6 * face, 0.16, 1.0) && gap < 0.05 + 0.5 * len * t) { dark = max(dark, 1.0 - 0.75 * t); break; } }
    dark *= uSun.w * smoothstep(0.10, 0.34, face) * (1.0 - smoothstep(10.0, 16.0, z)); }
  gl_FragColor = vec4(mix(pow(clamp(seen / float(SLICES), 0.0, 1.0), 1.45), 1.0, smoothstep(30.0, 55.0, z)), z, dark, 1.0);
}`;
const BLUR_F = `varying vec2 vUv; uniform sampler2D tAO; uniform vec2 uTexel;
void main() { vec2 c = textureLod(tAO, vUv, 0.0).rg; float s = 0.0, w = 0.0, d = 0.0; // a floor seen at a low angle runs away fast: compare with where the same flat surface would be
  float r = textureLod(tAO, vUv + vec2(uTexel.x, 0.0), 0.0).g - c.g, l = c.g - textureLod(tAO, vUv - vec2(uTexel.x, 0.0), 0.0).g, u = textureLod(tAO, vUv + vec2(0.0, uTexel.y), 0.0).g - c.g, b = c.g - textureLod(tAO, vUv - vec2(0.0, uTexel.y), 0.0).g; vec2 g = vec2(abs(r) < abs(l) ? r : l, abs(u) < abs(b) ? u : b);
  for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) { vec3 q = textureLod(tAO, vUv + (vec2(x, y) + 0.5) * uTexel, 0.0).rgb; float k = max(0.002, 1.0 - abs(q.g - c.g - dot(g, vec2(x, y) + 0.5)) / (0.02 + 0.02 * c.g)); s += q.r * k; d += q.b * k; w += k; }
  gl_FragColor = vec4(s / w, c.g, d / w, 1.0); }`;
const DOWN_F = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uTexel; uniform float uFirst, uExposure;
vec3 s(float x, float y) { return textureLod(tMap, vUv + vec2(x, y) * uTexel, 0.0).rgb; }
vec3 soft(vec3 c) { return c / (1.0 + max(c.r, max(c.g, c.b)) * 0.25); } // one bright pixel must not flicker
void main() { vec3 a = s(-1.0, -1.0), b = s(1.0, -1.0), c = s(-1.0, 1.0), d = s(1.0, 1.0), e = s(0.0, 0.0);
  if (uFirst > 0.5) { vec3 k = min((soft(a) + soft(b) + soft(c) + soft(d) + soft(e)) * 0.2 * uExposure, vec3(24.0)); float m = max(k.r, max(k.g, k.b)); gl_FragColor = vec4(k * smoothstep(1.7, 3.4, m), 1.0); return; }
  gl_FragColor = vec4((s(-2.0, -2.0) + s(2.0, -2.0) + s(-2.0, 2.0) + s(2.0, 2.0)) * 0.0625 + (a + b + c + d) * 0.125 + e * 0.25, 1.0); }`;
const UP_F = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uTexel;
vec3 s(float x, float y) { return textureLod(tMap, vUv + vec2(x, y) * uTexel, 0.0).rgb; }
void main() { gl_FragColor = vec4((s(-1.0, -1.0) + s(1.0, -1.0) + s(-1.0, 1.0) + s(1.0, 1.0)) * 0.0625 + (s(0.0, -1.0) + s(0.0, 1.0) + s(-1.0, 0.0) + s(1.0, 0.0)) * 0.125 + s(0.0, 0.0) * 0.25, 1.0); }`;
// How bright the view is, one pixel, followed slowly, as eyes do. uRate: how much of the new reading to take.
const METER_F = `uniform sampler2D tMap; uniform float uRate, uExposure;
void main() { float s = 0.0, w = 0.0; for (int x = 0; x < 9; x++) for (int y = 0; y < 7; y++) { vec2 q = (vec2(x, y) + 0.5) / vec2(9.0, 7.0); float k = 1.0 - 0.75 * length(q - vec2(0.5, 0.42)); s += k * log2(0.004 + min(4.0, dot(textureLod(tMap, q, 0.0).rgb, vec3(0.3, 0.6, 0.1)) * uExposure)); w += k; }
  gl_FragColor = vec4(s / w, 0.0, 0.0, uRate); }`;
const LAST_F = `varying vec2 vUv; uniform sampler2D tMap, tAO, tBloom, tMeter; uniform vec2 uTexel; uniform vec3 uShade, uLight; uniform float uSat, uCon, uVig, uBloom; ${DEPTH}
#ifdef AO
vec2 shaded() { float z = away(vUv); if (z > 55.0) return vec2(1.0, 0.0); vec2 f = vUv / uTexel - 0.5, i = floor(f), t = f - i; float w = 0.0; vec2 s = vec2(0.0); // the half-size shading, kept inside its own edges
  for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) { vec3 q = textureLod(tAO, (i + vec2(x, y) + 0.5) * uTexel, 0.0).rgb; float k = (x == 0 ? 1.0 - t.x : t.x) * (y == 0 ? 1.0 - t.y : t.y) * max(0.001, 1.0 - abs(q.g - z) / (0.02 + 0.04 * z)) + 1e-5; s += q.rb * k; w += k; } return s / w; }
#endif
void main() {
  vec3 c = max(texture2D(tMap, vUv).rgb, 0.0);
  #ifdef AO
  vec2 sh = shaded(); float ao = sh.x, lit = smoothstep(0.35, 1.6, dot(c, vec3(0.3, 0.6, 0.1)) * toneMappingExposure); ao = mix(ao, 1.0, 0.35 * lit); c *= mix(vec3(1.0), vec3(0.50, 0.52, 0.56), sh.y); c *= mix(vec3(ao), vec3(1.0), 0.12 * vec3(1.0, 0.75, 0.65) * (1.0 - ao)); // light bounces a little in the creases
  #endif
  float eye = exp2(clamp((-2.6 - textureLod(tMeter, vec2(0.5), 0.0).r) * 0.5, -0.14, 1.0)); // dim places are opened up a little, bright ones held back
  gl_FragColor = vec4(c, 1.0);
  #ifdef BLOOM
  gl_FragColor.rgb += texture2D(tBloom, vUv).rgb * uBloom / max(toneMappingExposure, 0.01);
  #endif
  gl_FragColor.rgb *= eye;
  #include <tonemapping_fragment>
  c = gl_FragColor.rgb; float g = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(g), c, uSat), 0.0); c *= mix(uShade, uLight, smoothstep(0.0, 0.6, g));
  c = mix(c, c * c * (3.0 - 2.0 * c), uCon); vec2 q = vUv - 0.5; c *= 1.0 - uVig * smoothstep(0.18, 0.62, dot(q, q) * 1.35);
  gl_FragColor.rgb = c;
  #include <colorspace_fragment>
  gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; // hides bands in the sky
}`;
/** How a place is graded. Kept gentle: skin colour has to stay readable. */
export const GRADE = { shade: [1, 1, 1], light: [1, 1, 1], sat: 1, con: 0.11, vig: 0.2, bloom: 0.5, exposure: 1, contact: 0.85 };

/** What the player chose last time, or 'auto'. s: the saved settings. Before there was an Automatic, the usual preset was saved as if it had been chosen. */
export const choiceOf = (s, touch = coarse()) => (!PRESETS[s?.quality] || (!s.byHand && s.quality === (touch ? 'medium' : 'high')) ? 'auto' : s.quality);
/** The preset to start with. Read before the settings are, because smoothing has to be decided when drawing starts. */
export function savedQuality() { let s = null; try { s = JSON.parse(localStorage.getItem('onscene.settings') ?? '{}'); } catch {} const q = choiceOf(s); return q === 'auto' ? automatic() : q; }
const coarse = () => !!globalThis.matchMedia?.('(pointer: coarse)').matches, KEPT = 'onscene.graphics';
/** Where Automatic starts for a graphics chip, by the name the browser gives it. It's only a start: if drawing turns out slow, pace() goes lower and that's remembered. */
export function startFor(chip = '', { touch = false, cores = 8, memory = 8 } = {}) {
  if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(chip) || cores <= 2 || memory <= 2) return 'low'; if (touch) return 'medium';
  if (/intel/i.test(chip) && !/\barc\b.*\b[ab]\d{3}/i.test(chip)) return /iris|arc|xe\b/i.test(chip) ? 'medium' : 'low';
  // High has grown dearer, so only chips known to be strong start there. Anything else, or a name the browser keeps to itself, starts on Medium.
  return /\brtx\b|gtx (9[78]0|10[678]0|16\d0)|\brx (5[67]\d\d|[6-9]\d{3})|apple m\d+ (pro|max|ultra)|\barc\b.*\b[ab]\d{3}|quadro rtx/i.test(chip) ? 'high' : 'medium';
}
/** The chip's name, asked of a small canvas that's thrown away. */
function chipName() { try { const g = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }), x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } }
const automatic = () => { try { const q = localStorage.getItem(KEPT); if (PRESETS[q]) return q; } catch {} return startFor(chipName(), { touch: coarse(), cores: navigator.hardwareConcurrency, memory: navigator.deviceMemory }); };

export function createView(canvas, saved) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: saved === 'low', powerPreference: 'high-performance' }), smooth = renderer.getContext().getContextAttributes()?.antialias;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
  let name = PRESETS[saved] ? saved : 'high', P = PRESETS[name], chosen = true, warm = 0, sharp = 1, slow = 0, frame = 0, main = null, ao = [], mips = [], world = null, read = 0, copy = null, seen = null; const meter = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), room = new THREE.Scene(); quad.frustumCulled = false; room.add(quad); room.matrixWorldAutoUpdate = false;
  const pass = (fragmentShader, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader: QUAD_V, fragmentShader, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false, ...o });
  const V2 = () => new THREE.Vector2(), view = new THREE.Vector4(), M = {
    ao: pass(AO_F, { tDepth: null, uView: view, uTexel: V2(), uSun: new THREE.Vector4() }, { defines: { SLICES: 2, STEPS: 4, RAY: 8 } }), blur: pass(BLUR_F, { tAO: null, uTexel: V2() }), down: pass(DOWN_F, { tMap: null, uTexel: V2(), uFirst: 0, uExposure: 1 }), up: pass(UP_F, { tMap: null, uTexel: V2() }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true }),
    copy: pass('varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uTexel; void main() { gl_FragColor = vec4( min( textureLod( tMap, vUv, 0.0 ).rgb, vec3( 16.0 ) ), 1.0 ); }', { tMap: null, uTexel: V2() }),
    meter: pass(METER_F, { tMap: null, uRate: 1, uExposure: 1 }, { transparent: true }), last: pass(LAST_F, { tMap: null, tMeter: null, tAO: null, tBloom: null, tDepth: null, uView: view, uTexel: V2(), uShade: new THREE.Vector3(1, 1, 1), uLight: new THREE.Vector3(1, 1, 1), uSat: 1, uCon: 0.1, uVig: 0.2, uBloom: 0.5 }, { toneMapped: true }),
  };
  const run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(room, cam); };
  const free = () => { main?.depthTexture?.dispose(); [main, copy, ...ao, ...mips].forEach((t) => t?.dispose()); main = copy = seen = null; LIT.uMirN.value = 0; ao = []; mips = []; };
  const target = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  const posted = () => P.post || !smooth; // Low draws straight to the page if the page itself smooths edges
  function build() {
    free(); const s = renderer.getDrawingBufferSize(V2()), w = s.x, h = s.y; if (!posted()) return;
    main = target(w, h, { samples: P.msaa, depthBuffer: true, ...(P.ao && { depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }) });
    if (P.ao) { const a = Math.ceil(w / 2), b = Math.ceil(h / 2), o = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }; ao = [target(a, b, o), target(a, b, o)]; M.ao.uniforms.uTexel.value.set(1 / a, 1 / b); M.blur.uniforms.uTexel.value.set(1 / a, 1 / b); M.last.uniforms.uTexel.value.set(1 / a, 1 / b); Object.assign(M.ao.defines, { SLICES: P.ao[0], STEPS: P.ao[1], RAY: P.ao[2] }); M.ao.needsUpdate = true; }
    if (P.mirror && P.ao) copy = target(w >> 1, h >> 1, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    for (let i = 0; i < P.bloom; i++) mips.push(target(w >> (i + 2), h >> (i + 2)));
    M.last.defines = { ...(P.ao && { AO: '' }), ...(P.bloom && { BLOOM: '' }) }; M.last.needsUpdate = true;
  }
  let was = ''; const sunAt = new THREE.Vector3(), sunTo = new THREE.Vector3();
  function resize() {
    const w = innerWidth, h = innerHeight, key = [w, h, devicePixelRatio, name, sharp].join(); if (key === was) return; was = key; const r = Math.min(name === 'low' ? P.ratio : Math.min(devicePixelRatio, P.ratio), Math.sqrt(P.pixels / Math.max(1, w * h)));
    renderer.setPixelRatio(r * sharp); renderer.setSize(w, h, false); build();
  }
  /** Fit the shadows of a place to the preset. */
  function shadows(W) {
    const on = P.still > 0; W.sun.castShadow = on; W.still.castShadow = on; W.sun.shadow.autoUpdate = W.still.shadow.autoUpdate = false; if (!on) return;
    for (const [l, n] of [[W.sun, P.live], [W.still, P.still]]) if (l.shadow.mapSize.x !== n) { l.shadow.mapSize.setScalar(n); l.shadow.map?.depthTexture?.dispose(); l.shadow.map?.dispose(); l.shadow.map = null; }
    W.sun.shadow.radius = P.live > 1024 ? 2.6 : 1.6; W.still.shadow.radius = P.still > 2048 ? 2 : 1.4; W.bake = true;
  }
  function draw(scene, camera, W) {
    const G = { ...GRADE, ...W?.grade }; frame++; renderer.info.reset(); let still = null;
    if (W?.still) {
      if (world !== W) { world = W; shadows(W); seen = null; }
      if (P.still) { W.sun.shadow.needsUpdate = frame % P.every === 0 || W.bake; if (W.bake) { still = W.fixed(); still.forEach((o) => (o.castShadow = true)); W.still.shadow.needsUpdate = true; W.bake = false; } }
    }
    renderer.toneMappingExposure = 0.92 * G.exposure; renderer.toneMapping = globalThis.__tone ?? THREE.CustomToneMapping;
    whole(P.mirror, scene); if (LIT.uLitOn.value) LIT.uLitOn.value = P.mirror ? 1 : 2; // Low and Medium work the light out more simply, also after stepping down
    if (!posted()) { renderer.setRenderTarget(null); renderer.render(scene, camera); still?.forEach((o) => (o.castShadow = false)); return; }
    if (!main) build();
    { const M = LIT; M.uMirN.value = copy && seen ? P.mirror : 0; M.uMirR.value = P.shiny ?? 0; if (seen) { M.uMirC.value = copy.texture; M.uMirZ.value = ao[1].texture; M.uMirM.value.copy(seen); } }
    renderer.setRenderTarget(main); renderer.render(scene, camera); LIT.uMirN.value = 0; still?.forEach((o) => (o.castShadow = false));
    view.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5], camera.near, camera.far);
    if (P.ao) { const l = W?.sun, u = M.ao.uniforms.uSun.value; if (l && l.intensity > 0) { sunAt.setFromMatrixPosition(l.matrixWorld).sub(sunTo.setFromMatrixPosition(l.target.matrixWorld)).normalize().transformDirection(camera.matrixWorldInverse); u.set(sunAt.x, sunAt.y, sunAt.z, G.contact); } else u.set(0, 0, 0, 0); M.ao.uniforms.tDepth.value = M.last.uniforms.tDepth.value = main.depthTexture; run(M.ao, ao[0]); M.blur.uniforms.tAO.value = ao[0].texture; run(M.blur, ao[1]); M.last.uniforms.tAO.value = ao[1].texture; }
    if (copy) { M.copy.uniforms.tMap.value = main.texture; M.copy.uniforms.uTexel.value.set(1 / main.width, 1 / main.height); run(M.copy, copy); seen ??= new THREE.Matrix4(); seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); }
    if (mips.length) {
      const D = M.down.uniforms, U = M.up.uniforms, auto = renderer.autoClear; let from = main; D.uExposure.value = renderer.toneMappingExposure;
      mips.forEach((m, i) => { D.tMap.value = from.texture; D.uTexel.value.set(1 / from.width, 1 / from.height); D.uFirst.value = i ? 0 : 1; run(M.down, m); from = m; });
      renderer.autoClear = false; for (let i = mips.length - 1; i > 0; i--) { U.tMap.value = mips[i].texture; U.uTexel.value.set(1 / mips[i].width, 1 / mips[i].height); run(M.up, mips[i - 1]); } renderer.autoClear = auto; M.last.uniforms.tBloom.value = mips[0].texture;
    }
    { const t = performance.now(), gap = (t - read) / 1000, auto = renderer.autoClear, U = M.meter.uniforms; read = t; U.tMap.value = main.texture; U.uRate.value = gap > 0.25 ? 1 : 1 - Math.exp(-gap * 1.6); U.uExposure.value = renderer.toneMappingExposure; renderer.autoClear = false; run(M.meter, meter); renderer.autoClear = auto; }
    const L = M.last.uniforms; L.tMeter.value = meter.texture; L.tMap.value = main.texture; L.uShade.value.set(...G.shade); L.uLight.value.set(...G.light); L.uSat.value = G.sat; L.uCon.value = G.con; L.uVig.value = G.vig; L.uBloom.value = G.bloom / Math.max(1, mips.length) * 1.6;
    run(M.last, null);
  }
  return {
    renderer, draw, resize, get name() { return name; }, get preset() { return P; },
    /** Choose a preset, which is then never changed for the player, or 'auto'. again: forget what was learned about this computer and start over. */
    set(q, again) { chosen = q !== 'auto'; if (!chosen && again) try { localStorage.removeItem(KEPT); } catch {} name = chosen ? (PRESETS[q] ? q : 'high') : again ? automatic() : name; P = PRESETS[name]; sharp = 1; slow = warm = 0; if (world) shadows(world); resize(); },
    /** Automatic only: draw less if the computer can't keep up. d: seconds since the last frame. Returns the new preset when it goes down one. Far too slow goes straight to Low. */
    pace(d) {
      if (chosen || document.hidden || d > 1) return null; if ((warm += d) < 3) return null; // the first moments in a place are always uneven
      slow = Math.max(0, slow + (d > 0.038 ? d : -d * 2)); if (slow < (d > 0.1 ? 1.5 : 3)) return null; slow = 0;
      if (name === 'low') { if (sharp > 0.75) { sharp -= 0.13; resize(); } return null; }
      name = d > 0.075 ? 'low' : DOWN[name]; P = PRESETS[name]; sharp = 1; warm = 1; if (world) shadows(world); resize(); try { localStorage.setItem(KEPT, name); } catch {} return name;
    },
    /** A new place was just built, so its first moments don't count. */
    settle() { slow = warm = 0; },
  };
}
