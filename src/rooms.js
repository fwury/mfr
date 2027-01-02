// What is seen through a window: a photographed room with real depth, so that it shifts as you walk past and shows its side walls at a slant.
// A window is a flat pane. For each point on it the line of sight is followed into a box as big as the room, and the picture is looked up where it lands.
//   await loadRooms();
//   parts.push(roomPane(w, h, { kind: roomFor('Magpie Books', 'books'), seed: 3, x: 0, y: 0.7, ... }));      // merge, then one mesh with roomGlass()
// Pictures: assets/surfaces/rooms.bin, made by tools/surfaces.py (CC0, assets/surfaces/CREDITS.md).
import * as THREE from 'three';
import { openPack } from './textures.js';
import { detail } from './surfaces.js';

const CELLS = { cafe: [0, 1, 3], bar: [2, 3], books: [5], threads: [6, 7], gallery: [12], workshop: [13], plain: [14, 15, 4], home: [8, 9, 10, 11], office: [10, 14, 15] };
/** The room behind a shop, by what its sign says and what it sells, so that nobody looks for guitars and finds wool. Anything without a room of its own gets a plain one with no goods in it. */
export function roomFor(name = '', goods = '') {
  const n = name.toUpperCase(), is = (r) => r.test(n); if (is(/\bSHOE|PHARMACY|DENTAL|OPTICAL|TRAVEL|BANK|BARBER|SALON|LAUNDRY|VIDEO|PHONE|FRUIT|GROCER|FLOWER/)) return 'plain'; if (is(/BOOK|PAPER/)) return 'books'; if (is(/HARDWARE|CYCLE|BIKE|PEDAL|KEYS|REPAIR|TIN ROBOT/)) return 'workshop'; if (is(/GALLERY|ANTIQUE|STILL LIFE|GIFT|SOUVENIR|COMMUNITY SPACE/)) return 'gallery'; if (is(/THREAD|SPOOL|BUTTON|TAILOR|FABRIC|NEEDLE/)) return 'threads'; if (is(/VINTAGE|THRIFT|FASHION|SILK|PANT SHOP/)) return 'threads'; if (is(/BAR-BE-QUE|BAKER|PASTR|FORNO|CAF[EÉ]|COFFEE|BEAN|TEA\b|RESTAURANT|DINER|PIZZA|PASTA|DOSA|NOODLE|SCOOP|DELI\b|DUFFLET|TERRONI|PETER PAN|FRANKIE|EPICURE|LE YEN|MAYA BAY|JET FUEL|DANIEL ET|BA NÔI|THE FEDERAL/)) return 'cafe';
  if (is(/TAVERN|WINE|\bBAR\b|ANTLER|BARBECUE|ANCHOR|CAMERON|RIVOLI|THE REX|GARRISON|LULA|DAUGHTER|GET WELL|BURDOCK|STONE LION|MURPHY|O’GRADY|FIRKIN|TANGOS|THE DRINK|WOODY|PEGASUS|HOUSE ON PARLIAMENT/)) return 'bar';
  return { cafe: 'cafe', bakery: 'cafe', sweets: 'cafe', food: 'cafe', coffee: 'cafe', books: 'books', clothes: 'threads', sari: 'threads' }[goods] ?? 'plain';
}
let sheet = null, waiting = null, size = 0;
export const roomsReady = () => !!sheet;
export function loadRooms() {
  const q = detail(), max = q === 'high' || q === 'ultra' ? 6144 : q === 'medium' ? 3072 : 1536; if (waiting && size >= max) return waiting; size = max;
  waiting = openPack('assets/surfaces/rooms.bin').then(async (p) => { sheet = { ...p.json('rooms'), map: await p.texture('rooms.color', { kind: 'color', max, wrap: false, aniso: q === 'low' ? 2 : 8 }) }; }).catch((e) => { waiting = null; size = 0; throw e; }); return waiting;
}
/**
 * A pane facing +z with its middle at the origin, carrying what the shader needs to know.
 * kind: a key of CELLS; roomFor() picks one for a shop. seed: which room, whether it's mirrored, and how the curtains hang. x, y: where the middle of the pane is in the room, from its middle and its floor.
 * width, height, depth: the room, in metres. light: 1 lit, 0 dark. dress: 0 bare glass, 1 curtains at the sides, 2 a blind part of the way down, 3 net curtains. shape: a flat shape w by h about the origin instead of a square pane, such as an arch.
 */
export function roomPane(w, h, { kind = 'plain', seed = 0, x = 0, y = 1.6, width = 6, height = 3.3, depth = 6.5, light = 1, dress = 0, shape = null } = {}) {
  const g = (shape ?? new THREE.PlaneGeometry(w, h)).toNonIndexed(), u = g.attributes.uv, n = u.count, c = CELLS[kind] ?? CELLS.plain, s = Math.abs(Math.floor(seed)), cell = c[s % c.length] + (Math.floor(s / c.length) % 2 ? 0.5 : 0), A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 2);
  if (shape) for (let i = 0; i < n; i++) u.setXY(i, g.attributes.position.getX(i) / w + 0.5, g.attributes.position.getY(i) / h + 0.5);
  for (let i = 0; i < n; i++) { const a = u.getX(i) - 0.5, b = u.getY(i) - 0.5; A.set([x + a * w, y + b * h, cell, light], i * 4); B.set([width / 2, height, depth, dress + (s * 0.6180339) % 1 * 0.9], i * 4); C.set([a * 2, b * 2], i * 2); }
  g.setAttribute('roomAt', new THREE.BufferAttribute(A, 4)); g.setAttribute('roomBox', new THREE.BufferAttribute(B, 4)); g.setAttribute('roomPane', new THREE.BufferAttribute(C, 2)); return g;
}
/** The glass all panes share. glow: how bright a lit room is, next to what is outside. */
export function roomGlass({ glow = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: '#050607', roughness: 0.035, metalness: 0, emissive: '#ffffff', emissiveIntensity: glow, vertexColors: true }); m.userData.room = { value: sheet.map };
  m.onBeforeCompile = (p) => {
    p.uniforms.roomMap = m.userData.room;
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 roomAt; attribute vec4 roomBox; attribute vec2 roomPane; varying vec3 vRoomP; varying vec3 vRoomD; varying vec2 vRoomQ; flat varying vec4 vRoomB; flat varying vec2 vRoomS;')
      .replace('#include <project_vertex>', `#include <project_vertex>
{ vec3 N = normalize(mat3(modelMatrix) * normal), X = normalize(cross(vec3(0.0, 1.0, 0.0), N)), V = (modelMatrix * vec4(transformed, 1.0)).xyz - cameraPosition; vRoomD = vec3(dot(V, X), V.y, -dot(V, N)); vRoomP = vec3(roomAt.xy, 0.0); vRoomQ = roomPane; vRoomB = roomBox; vRoomS = roomAt.zw; }`);
    p.fragmentShader = p.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D roomMap; varying vec3 vRoomP; varying vec3 vRoomD; varying vec2 vRoomQ; flat varying vec4 vRoomB; flat varying vec2 vRoomS;
vec3 roomSeen() {
  vec3 d = normalize(vRoomD), lo = vec3(-vRoomB.x, 0.0, -0.01), hi = vec3(vRoomB.x, vRoomB.y, vRoomB.z); d += vec3(equal(d, vec3(0.0))) * 1e-5;
  vec3 t3 = max((lo - vRoomP) / d, (hi - vRoomP) / d); float t = min(t3.x, min(t3.y, t3.z)); vec3 p = vRoomP + d * t, q = p - vec3(0.0, 1.5, 0.35);
  float cell = floor(vRoomS.x), flip = fract(vRoomS.x) > 0.25 ? -1.0 : 1.0; vec2 uv = vec2(atan(q.x * flip, q.z) / PI + 0.5, (degrees(atan(q.y, length(q.xz))) + 50.0) / 110.0);
  uv = clamp(1.0 - abs(1.0 - abs(uv)), 0.005, 0.995); // past the edge of the picture it runs back, as if mirrored
  vec3 c = texture2D(roomMap, (vec2(mod(cell, ${sheet.cols}.0), ${sheet.rows - 1}.0 - floor(cell / ${sheet.cols}.0)) + uv) / vec2(${sheet.cols}.0, ${sheet.rows}.0)).rgb;
  float lit = vRoomS.y; c *= mix(0.035, 1.0, lit); c *= 0.55 + 0.45 * smoothstep(0.0, 1.2, p.z);
  float how = floor(vRoomB.w), seed = fract(vRoomB.w) / 0.9; if (how > 0.5) {
    // cloth hangs 8 cm behind the glass, so it slides a little against the frame as well
    vec2 k = vRoomQ + d.xy / max(d.z, 0.15) * 0.08; float fold = 0.5 + 0.5 * sin(k.x * 46.0 + sin(k.x * 17.0 + seed * 9.0) * 2.0), cover = 0.0; vec3 cloth = mix(vec3(0.62, 0.57, 0.48), seed < 0.33 ? vec3(0.34, 0.37, 0.40) : seed < 0.66 ? vec3(0.50, 0.30, 0.22) : vec3(0.58, 0.55, 0.50), 0.6);
    if (how < 1.5) { float e = 0.42 + 0.34 * seed + 0.03 * sin(k.y * 3.0 + seed * 8.0); cover = smoothstep(e, e + 0.03, abs(k.x)); cloth *= 0.55 + 0.45 * fold; }
    else if (how < 2.5) { float e = 0.75 - seed * 1.3; cover = step(e, k.y); cloth = vec3(0.66, 0.63, 0.56) * (1.0 - 0.45 * smoothstep(0.03, 0.0, k.y - e)); }
    else { cover = 0.72 + 0.2 * fold; cloth = vec3(0.68, 0.67, 0.63) * (0.75 + 0.25 * fold); }
    vec3 through = cloth * mix(0.012, 0.30, lit) * mix(vec3(1.0), vec3(1.0, 0.83, 0.58), 0.8); c = mix(c, through, cover); roomCloth = cloth * cover; }
  return c;
}`.replace('vec3 roomSeen() {', 'vec3 roomCloth = vec3(0.0);\nvec3 roomSeen() {'))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= roomSeen() * vColor.rgb; diffuseColor.rgb = vec3(0.004) + roomCloth * 0.55;');
  }; m.customProgramCacheKey = () => 'room'; return m;
}
