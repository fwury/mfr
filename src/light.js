// Light from all around, worked out for each place when it loads: how much of the sky (or the ceiling lights) every spot can see, what colour the ground throws back, and what shiny things reflect.
// Every standard material gets it through one change to Three.js's own shaders, so nothing else has to know about it.
import * as THREE from 'three';

const V3 = THREE.Vector3, V4 = THREE.Vector4;
/** Shared by every material. uLitOn: 0 uses the plain surround, as in the viewers. */
const U = {
  uLitOn: { value: 0 }, uLitSH: { value: Array.from({ length: 9 }, () => new V3()) }, // light from above with nothing in the way
  uLitVis: { value: null }, uLitLamp: { value: null }, uLitLampC: { value: null }, uLitLampK: { value: 0 }, // what each spot sees; lamps, signs and lit windows: how much, from where, what colour
  uLitA: { value: new V4(0, 0, 1, 1) }, uLitB: { value: new V4(0, 1, 0, 0) }, uLitShift: { value: new THREE.Vector2() }, // where the grid lies: x, z, 1/width, 1/depth; floor, 1/height
  uLitBounce: { value: null }, uLitG: { value: new V3() }, uLitTone: { value: new V3() }, // light thrown back by the ground, as a picture from above, and what to use outside it
  uMirC: { value: null }, uMirZ: { value: null }, uMirM: { value: new THREE.Matrix4() }, uMirN: { value: 0 }, uMirR: { value: 0.42 }, // the last frame, for reflections: its colours, its depths, how to find a point in it, and how many steps to look (0: none)
};

/** Whether shaders are built with the whole of it (High and Ultra), or only the simple way. Less to build is a shorter wait, which matters most on weak computers. scene: what has to be built again if that changes. */
let full = false; export function whole(on, scene) { if (full === !!on) return; full = !!on; scene?.traverse((o) => { for (const m of [o.material].flat()) if (m?.isMeshStandardMaterial) m.needsUpdate = true; }); }

/* ---------- the change to the shaders ---------- */
{
  const C = THREE.ShaderChunk, was = C.envmap_physical_pars_fragment, cut = (s, from, to) => { const i = s.indexOf(from), j = s.indexOf(to, i); if (i < 0 || j < 0) throw new Error('Three.js changed its surround light: look at light.js again'); return [i, j]; };
  let s = was; { const [i, j] = cut(s, 'vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal', 'return PI * envMapColor.rgb'); s = `${s.slice(0, i)}\n#ifdef STANDARD\nif ( uLitOn > 0.5 ) return litFill( worldNormal ) * envMapIntensity;\n#endif\n${s.slice(i, j)}${s.slice(j)}`; }
  { const [i, j] = cut(s, 'vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec', 'return envMapColor.rgb'); s = `${s.slice(0, i)}\n#ifdef STANDARD\nif ( uLitOn > 0.5 && roughness > ( uLitOn > 1.5 ? 0.6 : 0.78 ) && gLitHas ) return gLitE * envMapIntensity; // rough things: what they reflect is as good as the light that falls on them\n#endif\n${s.slice(i, j)}\n#ifdef STANDARD\nif ( uLitOn > 0.5 ) { vec3 shine_ = litShine( envMapColor.rgb, reflectVec, roughness ); float rough_ = uLitOn > 1.5 ? 0.6 : 0.78; return ( gLitHas ? mix( shine_, gLitE, smoothstep( rough_ - 0.14, rough_, roughness ) ) : shine_ ) * envMapIntensity; } // eased in: skin is about this rough, and a hard switch drew a net on it like a rash\n#endif\n${s.slice(j)}`; }
  C.envmap_physical_pars_fragment = `
#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM ) && defined( STANDARD )
uniform float uLitOn, uLitLampK; uniform vec3 uLitSH[9]; uniform highp sampler3D uLitVis, uLitLamp, uLitLampC; uniform vec4 uLitA, uLitB; uniform vec2 uLitShift; uniform sampler2D uLitBounce; uniform vec3 uLitG, uLitTone;
vec3 litP() { return cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz + vec3( uLitShift.x, 0.0, uLitShift.y ); } // vViewPosition points from the surface to the eye
vec3 litCell( vec3 p ) { return vec3( ( p.x - uLitA.x ) * uLitA.z, sqrt( clamp( ( p.y - uLitB.x ) * uLitB.y, 0.0, 1.0 ) ), ( p.z - uLitA.y ) * uLitA.w ); }
vec3 litBounce( vec3 p ) { vec4 b = texture2D( uLitBounce, ( p.xz - uLitA.xy ) * uLitA.zw ); return max( mix( uLitG, b.rgb, b.a * uLitB.z ), uLitG * 0.6 ); }
#ifdef LIT_PERSON
vec3 litPlain( vec3 c ) { return mix( vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ) * vec3( 1.03, 1.0, 0.95 ), c, 0.15 ); } // what falls on people from all around has next to no colour, and a touch of warmth: a blue morning sky must never look like cyanosis
#else
vec3 litPlain( vec3 c ) { return c; }
#endif
vec3 gLitE; vec4 gLitV; bool gLitHas = false; // uLitOn 2: Low, which looks once and uses it twice
vec3 litFill( vec3 n ) {
  vec3 p = litP(), q = litCell( p + n * 0.3 ); vec4 v = texture( uLitVis, q ); gLitV = v; gLitHas = true; float full = 0.5 + 0.5 * n.y, open = mix( clamp( v.x + dot( v.yzw, n ), 0.0, full ), full, 0.16 ); // light gets everywhere a little: between leaves, off walls, through cloth
  vec3 e = uLitSH[0] * 0.282095 + 0.488603 * ( uLitSH[1] * n.y + uLitSH[2] * n.z + uLitSH[3] * n.x );
  if ( uLitOn > 1.5 ) { e = max( e, vec3( 0.0 ) ) * open / max( full, 0.06 ) + uLitG * ( ( 1.0 - open ) * ( 1.0 - 0.45 * full ) ); if ( uLitLampK > 0.0 ) { vec4 l = texture( uLitLamp, q ); e += uLitTone * max( 0.0, l.x + dot( l.yzw, n ) ); } e = litPlain( e ); gLitE = e * 0.3; return e; }
#ifdef LIT_FULL
  e += 1.092548 * ( uLitSH[4] * n.x * n.y + uLitSH[5] * n.y * n.z + uLitSH[7] * n.x * n.z ) + uLitSH[6] * 0.315392 * ( 3.0 * n.z * n.z - 1.0 ) + uLitSH[8] * 0.546274 * ( n.x * n.x - n.y * n.y );
  e = max( e, vec3( 0.0 ) ) * open / max( full, 0.06 ) + litBounce( p + n * 0.9 ) * ( 1.0 - open ) * mix( 1.0, 0.55, full );
  if ( uLitLampK > 0.0 ) { vec4 l = texture( uLitLamp, q ); e += uLitLampK * texture( uLitLampC, q ).rgb * max( 0.0, l.x + dot( l.yzw, n ) ); }
#endif
  e = litPlain( e ); gLitE = e * 0.3; return e; }
#ifdef LIT_FULL
uniform sampler2D uMirC; uniform highp sampler2D uMirZ; uniform mat4 uMirM; uniform int uMirN; uniform float uMirR;
// What lies along a reflected ray, found in the last frame. a: how sure it is.
vec4 mirror( vec3 p, vec3 r, float rough ) { int N = rough > 0.2 ? uMirN / 2 : uMirN; /* rough wet ground blurs it anyway */ float reach = 10.0, last = 0.0, t = 0.0, n = float( N ), j = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ); p += r * 0.02;
  for ( int i = 0; i < N; i ++ ) { float k = ( float( i ) + 0.7 + 0.15 * j ) / n; t = reach * k * ( 0.3 + 0.7 * k ); vec4 c = uMirM * vec4( p + r * t, 1.0 ); if ( c.w < 0.05 ) return vec4( 0.0 ); vec2 uv = c.xy / c.w * 0.5 + 0.5; if ( uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0 ) return vec4( 0.0 );
    float slack = 0.015 + 0.0022 * c.w * c.w * ( 1.0 - 0.7 * k ), gap = c.w - textureLod( uMirZ, uv, 0.0 ).g - slack; if ( gap > 0.0 ) { /* slack: a floor seen at a low angle must not catch its own rays */ float a = last, b = t; for ( int q = 0; q < 5; q ++ ) { float m = ( a + b ) * 0.5; c = uMirM * vec4( p + r * m, 1.0 ); uv = c.xy / c.w * 0.5 + 0.5; gap = c.w - textureLod( uMirZ, uv, 0.0 ).g - slack; if ( gap > 0.0 ) b = m; else a = m; }
      c = uMirM * vec4( p + r * b, 1.0 ); uv = c.xy / c.w * 0.5 + 0.5; gap = c.w - textureLod( uMirZ, uv, 0.0 ).g; float deep = 0.10 + 0.08 * b + 0.012 * c.w, sure = 1.0 - smoothstep( deep * 0.5, deep, gap ); if ( sure <= 0.0 ) { last = t; continue; } // it went behind something, not into it
      vec2 e = smoothstep( vec2( 0.0 ), vec2( 0.12 ), min( uv, 1.0 - uv ) ); return vec4( textureLod( uMirC, uv, clamp( log2( 1.6 + rough * rough * b * 260.0 / c.w ), 0.0, 5.0 ) ).rgb, sure * e.x * e.y * ( 1.0 - smoothstep( 0.6, 1.0, b / reach ) ) ); }
    last = t; }
  return vec4( 0.0 ); }
#endif
vec3 litShine( vec3 env, vec3 r, float rough ) { env = litPlain( env );
#ifdef LIT_PERSON
if ( gLitHas ) env = min( env, gLitE * mix( 6.0, 2.5, smoothstep( 0.18, 0.38, rough ) ) + 0.01 ); // no glare of the sun off a wet or polished street along somebody's jaw; sweat may still shine
#endif
if ( uLitOn > 1.5 && gLitHas ) return mix( uLitG * 0.22, env, r.y < -0.2 ? 1.0 : smoothstep( 0.02, 0.34, gLitV.x ) ); 
#ifndef LIT_FULL
return env;
#else
vec3 p = litP(); vec4 v = texture( uLitVis, litCell( p + r * 0.5 ) ); float open = smoothstep( 0.02, 0.34, v.x + 0.5 * dot( v.yzw, r ) * step( 0.0, r.y ) ); open = mix( 1.0, open, smoothstep( -0.5, 0.1, r.y ) ); env = mix( litBounce( p ) * 0.22, env, open ); float side = 1.0 - sqrt( max( 0.0, 0.5 - 0.5 * dot( r, normalize( transpose( mat3( viewMatrix ) ) * - vViewPosition ) ) ) ); /* seen straight on, next to nothing is mirrored: not worth looking for */ 
#ifndef LIT_PERSON
if ( uMirN > 0 && rough < uMirR && side > 0.3 && vViewPosition.z < 30.0 ) { vec4 m = mirror( p - vec3( uLitShift.x, 0.0, uLitShift.y ), r, rough ); env = mix( env, m.rgb, m.a * smoothstep( uMirR, uMirR * 0.62, rough ) * smoothstep( 0.3, 0.42, side ) ); } 
#endif
return env;
#endif
}
#endif
${s}`;
  // Every material hands the shared values to its shader, whatever else it changes there.
  const set = new WeakMap(), wrapped = new WeakMap(), plain = THREE.Material.prototype.onBeforeCompile, wrap = (f) => { let w = wrapped.get(f); if (!w) { w = function (s, r) { f.call(this, s, r); if (s.uniforms.envMapIntensity) { Object.assign(s.uniforms, U); if (full) s.fragmentShader = '#define LIT_FULL\n' + s.fragmentShader; if (s.skinning) s.fragmentShader = '#define LIT_PERSON\n' + s.fragmentShader; } }; w.toString = () => f.toString(); wrapped.set(f, w); wrapped.set(w, w); } return w; };
  Object.defineProperty(THREE.Material.prototype, 'onBeforeCompile', { configurable: true, get() { return set.get(this) ?? wrap(plain); }, set(f) { set.set(this, wrap(f)); } });
  const keys = new WeakMap(), base = THREE.Material.prototype.customProgramCacheKey;
  Object.defineProperty(THREE.Material.prototype, 'customProgramCacheKey', { configurable: true, get() { const f = keys.get(this) ?? base; return () => f.call(this) + (full ? '|full' : ''); }, set(f) { keys.set(this, f); } });
}

/* ---------- measuring a place ---------- */
const QV = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', NX = 128, NY = 16, NZ = 128, COLS = 4;
const SEEN = `precision highp sampler2DShadow; varying vec2 vUv; uniform sampler2DShadow tMap; uniform mat4 uM; uniform vec4 uBox, uFloor; uniform vec4 uD;
void main() { vec2 c = vUv * 4.0, t = floor( c ); float k = ( t.y * 4.0 + t.x ) / 15.0; c = fract( c ); vec3 p = vec3( uBox.x + c.x * uBox.z, uFloor.x + k * k * uFloor.y, uBox.y + c.y * uBox.w ); vec4 q = uM * vec4( p, 1.0 );
  float v = any( lessThan( q.xy, vec2( 0.002 ) ) ) || any( greaterThan( q.xy, vec2( 0.998 ) ) ) || q.z < 0.0 ? 1.0 : texture( tMap, vec3( q.xy, min( q.z - uD.w, 1.0 ) ) ); gl_FragColor = vec4( 0.5, uD.xyz ) * v * uFloor.z; }`;
const SLICE = 'varying vec2 vUv; uniform sampler2D tMap; uniform float uK; void main() { vec2 t = vec2( mod( uK, 4.0 ), floor( uK / 4.0 ) ); gl_FragColor = textureLod( tMap, ( t + clamp( vUv, vec2( 0.5 / 128.0 ), vec2( 1.0 - 0.5 / 128.0 ) ) ) * 0.25, 0.0 ); }';
const SOFT = `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uStep; void main() { vec4 s = vec4( 0.0 ); float w = 0.0; for ( int i = -6; i <= 6; i ++ ) { float k = exp( - float( i * i ) / 14.0 ); vec4 c = texture2D( tMap, vUv + uStep * float( i ) ); c.rgb = min( c.rgb, vec3( 12.0 ) ); s += vec4( c.rgb * c.a, c.a ) * k; w += k; } gl_FragColor = vec4( s.rgb / max( s.a, 0.001 ), smoothstep( 0.05, 0.5, s.a / w ) ); }`;
// Lamps, signs and lit windows, added up at every spot. They shine through things, so they stay soft and local.
const GLOWS = `varying vec2 vUv; uniform vec4 uBox, uFloor; uniform vec4 uP[24]; uniform vec3 uC[24]; uniform vec3 uN[24]; uniform int uNum; uniform float uWhat;
void main() { vec2 c = vUv * 4.0, t = floor( c ); float k = ( t.y * 4.0 + t.x ) / 15.0; c = fract( c ); vec3 p = vec3( uBox.x + c.x * uBox.z, uFloor.x + k * k * uFloor.y, uBox.y + c.y * uBox.w ); vec4 o = vec4( 0.0 );
  for ( int i = 0; i < 24; i ++ ) { if ( i >= uNum ) break; vec3 d = uP[i].xyz - p; float r = length( d ); d /= max( r, 0.001 ); float e = uP[i].w / ( r * r + 1.6 ); if ( dot( uN[i], uN[i] ) > 0.1 ) e *= max( 0.0, - dot( d, uN[i] ) + 0.05 ); e *= smoothstep( 26.0, 12.0, r ); if ( uWhat < 0.5 ) { float y = dot( uC[i], vec3( 0.2126, 0.7152, 0.0722 ) ); o += vec4( 0.25, d * 0.5 ) * e * y; } else o += vec4( uC[i] * e, e * dot( uC[i], vec3( 0.2126, 0.7152, 0.0722 ) ) ); }
  gl_FragColor = o; }`;
let maker = null, mine = null; /** One maker of blurred surroundings for everyone: a new one each time would build its shaders again. */ export const blurred = (r) => { if (mine !== r) { mine = r; maker = new THREE.PMREMGenerator(r); } return maker; };
const HALF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
let quad = null; const draw = (r, m, to, layer) => { if (!quad) { quad = { s: new THREE.Scene(), c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q: new THREE.Mesh(new THREE.PlaneGeometry(2, 2)) }; quad.q.frustumCulled = false; quad.s.add(quad.q); } quad.q.material = m; r.setRenderTarget(to, layer); r.render(quad.s, quad.c); };
const pass = (fragmentShader, uniforms, o) => new THREE.ShaderMaterial({ vertexShader: QV, fragmentShader, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false, toneMapped: false, ...o });
const solid3 = () => { const t = new THREE.WebGL3DRenderTarget(NX, NZ, NY, HALF); t.texture.wrapS = t.texture.wrapT = t.texture.wrapR = THREE.ClampToEdgeWrapping; return t; };

/** Light from above with nothing in the way, as nine harmonics [[r, g, b], ...] for a light of 1 on level ground, times k and turned by yaw. wash: how much of its colour is taken out, so shade on skin is never mistaken for cyanosis. */
export function fill(sh, k, yaw, wash, tint = [1, 1, 1]) {
  const c = Math.cos(yaw), s = Math.sin(yaw), c2 = Math.cos(2 * yaw), s2 = Math.sin(2 * yaw), a = sh.map((v) => { const l = v[0] * 0.2126 + v[1] * 0.7152 + v[2] * 0.0722; return v.map((x, i) => (x + (l - x) * wash) * k * tint[i]); }), mix3 = (p, q, x, y) => p.map((v, i) => v * x + q[i] * y), out = [...a];
  // Turned about the vertical. Order: 1, y, z, x, xy, yz, 3zz-1, xz, xx-yy. The last, seventh and eighth mix among themselves, so they're rebuilt from the plain quadratic form.
  out[3] = mix3(a[3], a[2], c, s); out[2] = mix3(a[2], a[3], c, -s); out[4] = mix3(a[4], a[5], c, s); out[5] = mix3(a[5], a[4], c, -s);
  const K6 = 0.315392, K8 = 0.546274, K7 = 1.092548; for (let i = 0; i < 3; i++) { // f = A xx + B yy + C zz + D xz
    const A = -K6 * 0 + K8 * a[8][i] - K6 * a[6][i], B = -K8 * a[8][i] - K6 * a[6][i], C = 2 * K6 * a[6][i], D = K7 * a[7][i], m = (A + C) / 2, d = (A - C) / 2, h = D / 2, d1 = d * c2 + h * s2, h1 = h * c2 - d * s2, A1 = m + d1, C1 = m - d1;
    out[6] = [...(i ? out[6] : [0, 0, 0])]; out[8] = [...(i ? out[8] : [0, 0, 0])]; out[7] = [...(i ? out[7] : [0, 0, 0])]; out[6][i] = C1 / (2 * K6); out[8][i] = (A1 - B) / (2 * K8); out[7][i] = (2 * h1) / K7; }
  out.forEach((v, i) => U.uLitSH.value[i].set(...v)); return out;
}
/** An evenly lit ceiling or sky: a light of 1 on level ground. */
export const EVEN = [[1.772454, 1.772454, 1.772454], [1.023327, 1.023327, 1.023327], ...Array(7).fill([0, 0, 0])];

/**
 * Measure a place. o: { box: [x0, x1, z0, z1] in the world, floor and top: heights, lid: nothing higher than this keeps light out (the ceiling lamps hang there), bounce: first guess of what the ground throws back [r, g, b],
 * glows: [{ x, y, z, c: Color, k, n }], lampK, at: where reflections are taken from, hide: [objects] not in them, fine: 'low' | 'medium' | 'high' | 'ultra' }.
 */
export function measure(renderer, scene, W, o) {
  const keep = renderer.getRenderTarget(), auto = renderer.autoClear, [x0, x1, z0, z1] = o.box, w = x1 - x0, d = z1 - z0, tall = o.top - o.floor, box = new V4(x0, z0, w, d), dirs = { low: 20, medium: 28, high: 36, ultra: 56 }[o.fine] ?? 36, size = o.fine === 'ultra' ? 1024 : 512, own = [], ink = renderer.getClearColor(new THREE.Color()), inkA = renderer.getClearAlpha();
  U.uLitA.value.set(x0, z0, 1 / w, 1 / d); U.uLitB.value.set(o.floor, 1 / tall, 0, 0); U.uLitG.value.set(...o.bounce); U.uLitShift.value.set(0, 0); U.uLitLampK.value = 0; U.uLitBounce.value = null;
  const sheet = new THREE.WebGLRenderTarget(NX * COLS, NZ * COLS, HALF), tiny = new THREE.WebGLRenderTarget(1, 1), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); cam.layers.set(30);
  /* how much of what's above each spot can see: shadow maps from all over the sky */
  const l = W.still, mine = { shadow: l.shadow, cast: l.castShadow, pos: l.position.clone() }, sh = new THREE.DirectionalLight().shadow, seenBy = []; l.shadow = sh; scene.traverseVisible((q) => { if (q.isLight) { seenBy.push([q, q.layers.mask]); q.layers.enable(30); } }); const /* the place's own second sun lends itself: with another number of lights every shadow shader would be built again */ lid = Math.min(o.lid ?? o.top + 30, o.top + 30), low = o.floor - 1.5, P = new THREE.Matrix4(), F = new THREE.Matrix4(), B = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), dir = new V3(); l.castShadow = true; sh.camera.layers.set(1); sh.mapSize.setScalar(size); sh.autoUpdate = false; l.position.set(0, 50, 0);
  // Everything is pushed sideways onto the floor along the direction of the light, so one picture from above fits every direction and the lid stays level.
  sh.updateMatrices = function () { const a = -dir.x / dir.y, b = -dir.z / dir.y; F.set(2 / w, (2 / w) * a, 0, (-2 / w) * ((x0 + x1) / 2 + a * o.floor), 0, (2 / d) * b, 2 / d, (-2 / d) * ((z0 + z1) / 2 + b * o.floor), 0, -2 / (lid - low), 0, (lid + low) / (lid - low), 0, 0, 0, 1); this.camera.projectionMatrix.copy(F); this.camera.projectionMatrixInverse.copy(F).invert(); this.camera.matrixWorld.identity(); this.camera.matrixWorldInverse.identity(); this._frustum.setFromProjectionMatrix(F); this.matrix.copy(P.multiplyMatrices(B, F)); };
  const seen = pass(SEEN, { tMap: null, uM: new THREE.Matrix4(), uBox: box, uFloor: new V4(o.floor, tall, 1 / dirs, 0), uD: new V4() }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true }), slice = pass(SLICE, { tMap: sheet.texture, uK: 0 });
  l.updateMatrixWorld(); const fixed = W.fixed(); fixed.forEach((m) => (m.castShadow = true)); renderer.autoClear = true; const bg = scene.background; scene.background = null; renderer.setRenderTarget(sheet); renderer.setClearColor(0, 0); renderer.clear(); renderer.autoClear = false;
  const leaves = fixed.filter((m) => [m.material].flat().some((q) => q?.alphaTest > 0 || q?.userData.sheer)); // leaves and canvas let some of it through: left out of every other picture
  const was = renderer.shadowMap.autoUpdate, sunny = W.sun.shadow.autoUpdate; W.sun.shadow.autoUpdate = false; renderer.shadowMap.autoUpdate = true;
  // On Low nothing else draws shadows, so the place steps into an empty scene with this one lamp: then the same few shadow shaders serve every place, by day and by night. Leaves are left out there.
  const alone = o.fine === 'low' && W.group.parent === scene, stage = alone ? new THREE.Scene() : scene, lamps = [], home = l.parent; if (alone) { stage.add(l); W.group.traverse((q) => { if (q.isLight && q.visible) { lamps.push(q); q.visible = false; } }); stage.add(W.group); leaves.forEach((m) => (m.castShadow = false)); }
  sh.needsUpdate = false; renderer.setRenderTarget(tiny); renderer.render(stage, cam); // once without shadows: Three.js counts the lamps only after drawing shadows, and a wrong count would mean building the shadow shaders twice
  for (let i = 0; i < dirs; i++) { const y = Math.max(0.05, (i + 0.5) / dirs), a = i * 2.399963, r = Math.sqrt(1 - y * y); dir.set(Math.cos(a) * r, y, Math.sin(a) * r); if (!alone) for (const m of leaves) m.castShadow = i % 2 === 0; sh.needsUpdate = true; renderer.setRenderTarget(tiny); renderer.render(stage, cam); const u = seen.uniforms; u.tMap.value = sh.map.depthTexture; u.uM.value.copy(sh.matrix); u.uD.value.set(dir.x, dir.y, dir.z, 0.12 / (lid - low)); draw(renderer, seen, sheet); }
  if (alone) { scene.add(W.group); home?.add(l); lamps.forEach((q) => (q.visible = true)); }
  renderer.shadowMap.autoUpdate = was; W.sun.shadow.autoUpdate = sunny; fixed.forEach((m) => (m.castShadow = false)); sh.map.depthTexture.dispose(); sh.map.dispose(); l.shadow = mine.shadow; l.castShadow = mine.cast; l.position.copy(mine.pos); l.updateMatrixWorld(); seenBy.forEach(([q, m]) => (q.layers.mask = m));
  const vis = solid3(); own.push(vis); for (let k = 0; k < NY; k++) { slice.uniforms.uK.value = k; draw(renderer, slice, vis, k); } U.uLitVis.value = vis.texture; U.uLitOn.value = /low|medium/.test(o.fine) ? 2 : 1;
  /* lamps, signs, lit windows */
  if (o.glows?.length) { const a = solid3(), b = solid3(), G = pass(GLOWS, { uBox: box, uFloor: new V4(o.floor, tall, 1, 0), uP: Array.from({ length: 24 }, () => new V4()), uC: Array.from({ length: 24 }, () => new V3()), uN: Array.from({ length: 24 }, () => new V3()), uNum: 0, uWhat: 0 }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true }); own.push(a, b);
    for (const [what, to] of full ? [[0, a], [1, b]] : [[0, a]]) { renderer.setRenderTarget(sheet); renderer.setClearColor(0, 0); renderer.clear(); G.uniforms.uWhat.value = what; for (let i = 0; i < o.glows.length; i += 24) { const q = o.glows.slice(i, i + 24); q.forEach((g, j) => { G.uniforms.uP.value[j].set(g.x, g.y, g.z, g.k); G.uniforms.uC.value[j].set(g.c.r, g.c.g, g.c.b); G.uniforms.uN.value[j].set(...(g.n ?? [0, 0, 0])); }); G.uniforms.uNum.value = q.length; draw(renderer, G, sheet); } const s = what ? pass(SLICE.replace('gl_FragColor = textureLod(', 'vec4 c = textureLod(').replace(/; }$/, '; gl_FragColor = vec4( c.rgb / max( c.a, 1e-5 ), 1.0 ); }'), { tMap: sheet.texture, uK: 0 }) : slice; for (let k = 0; k < NY; k++) { s.uniforms.uK.value = k; draw(renderer, s, to, k); } if (what) s.dispose(); }
    U.uLitLamp.value = a.texture; U.uLitLampC.value = b.texture; U.uLitLampK.value = o.lampK ?? 1; { const t = U.uLitTone.value.set(0, 0, 0); let n = 0; for (const g of o.glows) { const y = g.c.r * 0.2126 + g.c.g * 0.7152 + g.c.b * 0.0722; n += y * g.k; t.x += g.c.r * g.k; t.y += g.c.g * g.k; t.z += g.c.b * g.k; } t.multiplyScalar((o.lampK ?? 1) / Math.max(1e-6, n)); } G.dispose(); }
  /* what the ground throws back: a picture of it from just above head height, blurred */
  const hid = (o.hide ?? []).filter((m) => m?.visible); hid.forEach((m) => (m.visible = false)); const mist = scene.fog?.density; if (scene.fog) scene.fog.density = 0; const dark = (o.dark ?? []).filter(Boolean).map((l) => [l, l.intensity]); dark.forEach(([l]) => (l.intensity = 0)); /* turned down, not taken away: that would mean new shaders */ renderer.autoClear = true;
  if (full) { const n = 128, a = new THREE.WebGLRenderTarget(n, n, { ...HALF, depthBuffer: true }), b = new THREE.WebGLRenderTarget(n, n, HALF), c = new THREE.WebGLRenderTarget(n, n, HALF), eye = new THREE.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, 0.01, 60), y = Math.min(o.over ?? 2.3, lid - 0.1); eye.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); eye.up.set(0, 0, 1); eye.rotation.set(-Math.PI / 2, 0, 0); eye.updateMatrixWorld(true); renderer.setClearColor(0, 0); renderer.setRenderTarget(a); fixed.forEach((m) => (m.castShadow = true)); renderer.render(scene, eye); fixed.forEach((m) => (m.castShadow = false));
    // seen from above, the picture's top is -z: turned over on the way through
    const soft = pass(SOFT, { tMap: a.texture, uStep: new THREE.Vector2(0.28 / w, 0) }); soft.fragmentShader = soft.fragmentShader.replace('texture2D( tMap, vUv + uStep * float( i ) )', 'texture2D( tMap, vec2( vUv.x, 1.0 - vUv.y ) + uStep * float( i ) )'); draw(renderer, soft, b); const two = pass(SOFT, { tMap: b.texture, uStep: new THREE.Vector2(0, 0.28 / d) }); draw(renderer, two, c);
    // Light seen is light given off: times pi. Some colour is taken out, for skin.
    const last = pass('varying vec2 vUv; uniform sampler2D tMap; void main() { vec4 c = texture2D( tMap, vUv ); c.rgb = mix( vec3( dot( c.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), c.rgb, 0.55 ) * 3.14159; gl_FragColor = c; }', { tMap: c.texture }); draw(renderer, last, b); U.uLitBounce.value = b.texture; U.uLitB.value.z = 1; own.push(b); [a, c, soft, two, last].forEach((m) => m.dispose()); }
  /* what shiny things reflect: the place itself, seen from the middle */
  let env = null; if (o.fine !== 'low') { const px = 256 /* the same as the plain surround: another size would mean new shaders */, cube = new THREE.WebGLCubeRenderTarget(px, { type: THREE.HalfFloatType, generateMipmaps: false }), eyes = new THREE.CubeCamera(0.15, 400, cube); eyes.position.copy(o.at ?? new V3(0, 1.6, 0)); scene.add(eyes); scene.background = o.backdrop ?? bg; eyes.update(renderer, scene); scene.remove(eyes); scene.background = bg;
  const env = blurred(renderer).fromCubemap(cube.texture); cube.dispose(); own.push(env); }
  hid.forEach((m) => (m.visible = true)); dark.forEach(([l, k]) => (l.intensity = k)); if (scene.fog) scene.fog.density = mist;
  [sheet, tiny, seen, slice].forEach((m) => m.dispose()); renderer.setRenderTarget(keep); renderer.autoClear = auto; renderer.setClearColor(ink, inkA);
  return { env, dispose() { own.forEach((t) => t.dispose()); if (U.uLitVis.value === vis.texture) off(); } };
}
/** Everything in a place that gives off light: lamps, signs, lit windows. The strongest n. */
export function findGlows(root, n = 64, cell = 2.5) {
  const a = new V3(), b = new V3(), c = new V3(), m = new V3(), all = new Map(); root.updateMatrixWorld(true);
  root.traverse((o) => { const M = o.material; if (!o.isMesh || o.isInstancedMesh || Array.isArray(M) || !o.visible) return; const basic = M.isMeshBasicMaterial && !M.transparent, lit = M.emissive && M.emissiveIntensity > 0 && M.emissive.r + M.emissive.g + M.emissive.b > 0.05; if (!basic && !lit) return;
    const base = basic ? M.color : M.emissive.clone().multiplyScalar(M.emissiveIntensity), top = Math.max(base.r, base.g, base.b), pos = o.geometry.attributes.position, vc = basic && M.vertexColors ? o.geometry.attributes.color : null, ix = o.geometry.index, map = basic ? M.map : M.emissiveMap; if (!pos || (top < (map ? 0.7 : 1.05) && !vc)) return; const cnt = ix ? ix.count : pos.count, k = map ? 0.3 : 1;
    for (let i = 0; i < cnt; i += 3) { const [p, q, r] = ix ? [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)] : [i, i + 1, i + 2], R = base.r * (vc ? vc.getX(p) : 1) * k, G = base.g * (vc ? vc.getY(p) : 1) * k, B = base.b * (vc ? vc.getZ(p) : 1) * k; if (Math.max(R, G, B) < (map ? 0.2 : 1.0)) continue;
      a.fromBufferAttribute(pos, p).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(pos, q).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(pos, r).applyMatrix4(o.matrixWorld); m.copy(a).add(b).add(c).multiplyScalar(1 / 3); if (Math.hypot(m.x, m.z) > 70) continue; b.sub(a); c.sub(a); b.cross(c); const A = b.length() / 2; if (A < 1e-6 || A > 30) continue; b.multiplyScalar(0.5);
      const key = [m.x, m.y, m.z].map((v) => Math.floor(v / cell)).join(), e = all.get(key) ?? { A: 0, x: 0, y: 0, z: 0, n: new V3(), r: 0, g: 0, b: 0 }; all.set(key, e); e.A += A; e.x += m.x * A; e.y += m.y * A; e.z += m.z * A; e.n.add(b); e.r += R * A; e.g += G * A; e.b += B * A; } });
  const out = []; for (const e of all.values()) { const y = e.r * 0.2126 + e.g * 0.7152 + e.b * 0.0722; for (const q of ['r', 'g', 'b']) e[q] += (y - e[q]) * 0.4; /* eyes get used to the colour of lamplight */ const flat = e.n.length() / e.A, area = flat > 0.6 ? e.A : e.A / 4, x = e.x / e.A, z = e.z / e.A; out.push({ x, y: e.y / e.A, z, c: new THREE.Color(e.r / e.A, e.g / e.A, e.b / e.A), k: area, n: flat > 0.6 ? e.n.normalize().toArray() : [0, 0, 0], s: (area * (e.r + e.g + e.b)) / e.A / (200 + x * x + z * z) }); }
  return out.sort((p, q) => q.s - p.s).slice(0, n);
}
/** The place has been moved under the player, as when someone is dragged. */
export const shifted = (x, z) => U.uLitShift.value.set(x, z);
/** Back to the plain surround, for pictures taken outside any place. Answers a way to turn it on again. */
export function off() { const was = U.uLitOn.value; U.uLitOn.value = 0; return () => { U.uLitOn.value = was; }; }
export const LIT = U;
