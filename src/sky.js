// The sky: photographed ones, each with the sun, the light and the haze measured from the same picture.
import * as THREE from 'three';
import { SKIES, TOP, CURVE, LOW } from './skydata.js';

const V3 = THREE.Vector3;
/* ---------- which sky, and how strong ----------
   pic: the photograph. up: light from the sky on level ground. key: the sun, facing it (0: hidden by cloud). expose: how the picture is exposed. Real overcast is six times darker than sun; eyes adjust to most of it.
   fog: haze. look: how bright the picture of the sky is drawn next to the light it gives. */
const KINDS = {
  morning: { clear: { pic: ['morning'], up: 1.25, key: 4.0, expose: 1.06, fog: 0.0042 }, cloudy: { pic: ['overcast', 'cloudy'], up: 2.7, key: 0.25, expose: 1.28, fog: 0.006, tint: [1, 0.985, 0.96] } },
  day: { clear: { pic: ['day', 'day2'], up: 1.55, key: 4.5, expose: 0.94, fog: 0.003 }, cloudy: { pic: ['overcast', 'cloudy'], up: 3.1, key: 0.3, expose: 1.3, fog: 0.005 }, rain: { pic: ['rain'], up: 2.1, key: 0, expose: 1.12, fog: 0.013 }, snow: { pic: ['snow'], up: 2.4, key: 0, expose: 0.8, fog: 0.016 } },
  evening: { clear: { pic: ['golden', 'sunset'], up: 1.15, key: 3.6, expose: 1.14, fog: 0.005 }, cloudy: { pic: ['overcast', 'cloudy'], up: 1.4, key: 0.12, expose: 1.3, fog: 0.006, tint: [1.03, 0.98, 0.95] }, rain: { pic: ['rain'], up: 1.05, key: 0, expose: 1.45, fog: 0.014 }, snow: { pic: ['snow'], up: 1.15, key: 0, expose: 1.15, fog: 0.016 } },
  night: { clear: { pic: ['citynight'], up: 0.085, key: 0.16, expose: 1.25, fog: 0.007 }, cloudy: { pic: ['citynight'], up: 0.095, key: 0.05, expose: 1.25, fog: 0.009 }, rain: { pic: ['rain'], up: 0.085, key: 0, expose: 1.3, fog: 0.015 }, snow: { pic: ['snow'], up: 0.13, key: 0, expose: 1.35, fog: 0.017 } },
};
KINDS.morning.rain = KINDS.day.rain; KINDS.morning.snow = KINDS.day.snow;
/** How one call's sky looks. turn: which way round it is. rural: no city glow, and stars. */
export function skyOf(time, weather, turn, { rural = false, pick = 0 } = {}) {
  const t = KINDS[time] ?? KINDS.day, k = t[weather] ?? t.clear, night = time === 'night', name = night && rural && weather === 'clear' ? 'stars' : k.pic[Math.floor(pick * k.pic.length) % k.pic.length], s = SKIES[name], c = Math.cos(turn), n = Math.sin(turn);
  // A sun this low would throw shadows the length of a street: lifted a little.
  let d = new V3(s.sun[0] * c + s.sun[2] * n, s.sun[1], s.sun[2] * c - s.sun[0] * n); if (d.y < 0.16) { const h = Math.hypot(d.x, d.z), q = Math.sqrt(1 - 0.16 * 0.16) / h; d.set(d.x * q, 0.16, d.z * q); }
  const low = name === 'sunset' ? 0.3 : 1, key = k.key ? new THREE.Color(...(night ? [0.78, 0.87, 1] : s.key)) : new THREE.Color(1, 1, 1);
  return { ...k, name, s, turn, dir: d, power: k.key * low, key, night, rural, tint: k.tint ?? (night && !rural ? [1.12, 0.98, 0.86] : [1, 1, 1]), glow: night && !rural ? (weather === 'clear' ? 0.55 : 1) : 0, up: name === 'sunset' ? k.up * 1.25 : k.up };
}
/* ---------- the pictures ---------- */
let base = 'assets/skies/'; export const setSkies = (b) => { base = b; };
/** Load a sky's photograph. wide: how many pixels round the horizon. Whoever asks for it throws it away. */
export async function loadSky(name, wide = 6144) {
  const r = await fetch(`${base}${name}.jpg`); if (!r.ok) throw new Error(`The sky ${name} did not load (${r.status}).`); const b = await r.blob();
  const img = await createImageBitmap(b, { ...(wide < 6144 && { resizeWidth: wide, resizeQuality: 'high' }), colorSpaceConversion: 'none', imageOrientation: 'flipY' }).catch(() => createImageBitmap(b, { imageOrientation: 'flipY' }));
  const t = new THREE.Texture(img); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}
/** The picture as a dome round the viewer. k: from skyOf(). */
export function skyDome(k, map) {
  const u = { tSky: { value: map }, uTurn: { value: k.turn }, uTop: { value: k.s.top * k.up }, uDir: { value: k.dir }, uSun: { value: k.key.clone().multiplyScalar(k.power * (k.night ? 30 : 14)) }, uDisc: { value: k.power > 0 ? 1 : 0 }, uTint: { value: new V3(...k.tint) }, uGlow: { value: k.glow }, uHor: { value: new V3(...k.s.hor).multiplyScalar(k.up) }, uWash: { value: 0 }, uT: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD; void main() { vD = ( modelMatrix * vec4( position, 0.0 ) ).xyz; vec4 p = projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( vD, 1.0 ); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform sampler2D tSky; uniform float uTurn, uTop, uDisc, uGlow, uWash; uniform vec3 uDir, uSun, uTint, uHor;
  float grain( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
  void main() { vec3 d = normalize( vD ); float a = atan( d.z, d.x ) + uTurn, e = asin( clamp( d.y, -1.0, 1.0 ) ), v = ( e - radians( ${LOW.toFixed(1)} ) ) / radians( ${(90 - LOW).toFixed(1)} );
    vec3 c = textureLod( tSky, vec2( a / 6.2831853 + 0.5, clamp( v, 0.002, 0.999 ) ), 0.0 ).rgb; c += ( grain( gl_FragCoord.xy ) - 0.5 ) / 200.0; c = pow( max( c, 0.0 ), vec3( ${CURVE.toFixed(1)} ) ) * uTop * uTint; // the grain hides the steps of an eight-bit picture
    c += uGlow * uHor * vec3( 2.1, 1.35, 0.8 ) * ( 0.25 + 1.5 * exp( -max( d.y, 0.0 ) * 5.0 ) ); // a city lights its own sky
    float g = max( dot( d, uDir ), 0.0 ); c += uSun * uDisc * ( smoothstep( 0.99995, 0.99999, g ) + 0.0035 * pow( g, 700.0 ) );
    c = mix( c, vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), uWash ); gl_FragColor = vec4( c, 1.0 );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` })); m.frustumCulled = false; m.renderOrder = -10; return m;
}
