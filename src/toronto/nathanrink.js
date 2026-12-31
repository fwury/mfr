// Nathan Phillips Square in winter. The square itself is built in nathan.js; this adds the ice, the tree and the skaters.
import * as THREE from 'three';
import { parts as P, CANVAS } from '../kit.js';
import { square, needsWinter } from './nathan.js';

const PI = Math.PI;
export const needs = needsWinter;
export function build(b, v, scene, { quality } = {}) {
  const q = square(b, v, quality, true), { D } = q, dim = D.night || D.dusk, r = b.rnd;
  // the city's big tree: rings of boughs, hung with lights
  b.at(20, -14, 0, () => {
    const H = 13, n = D.at(1) ? 13 : 8; D.cyl('matte', 0.28, 1.6, '#4a3a2c', 0, 0, 0); for (let i = 0; i < n; i++) { const t = i / n, R = 3.9 * (1 - t) ** 0.9 + 0.25, g = new THREE.ConeGeometry(R, 2.3, 18, 1, true), p = g.attributes.position; for (let j = 0; j < p.count; j++) if (p.getY(j) < 0) { const k = 1 + (j % 2 ? 0.14 : -0.1) + (r() - 0.5) * 0.08; p.setXYZ(j, p.getX(j) * k, p.getY(j) + (j % 2 ? -0.16 : 0.12), p.getZ(j) * k); } g.computeVertexNormals(); D.put('cloth', g, i % 2 ? '#2c4a34' : '#355a3e', 0, 1.9 + t * (H - 2.2), 0, { ry: i * 0.7, shadow: true }); }
    const bulb = D.many('bulb', () => [['glow', new THREE.IcosahedronGeometry(0.05, 0), { tint: true }]]), C = ['#ff5a4d', '#ffd24d', '#6fd0ff', '#7dff9a', '#ff8ad0']; for (let i = 0; i < (D.low ? 120 : 420); i++) { const t = Math.sqrt(r()) * 0.97, a = r() * PI * 2, R = 4.0 * t ** 0.9 + 0.15, y = 1.1 + (1 - t) * (H - 1); bulb(Math.cos(a) * R, y, Math.sin(a) * R, 0, 1.5, new THREE.Color(C[i % 5]).multiplyScalar(dim ? 3.2 : 1.3)); }
    D.put('glow', new THREE.OctahedronGeometry(0.42), '#ffe08a', 0, H + 0.9, 0, { bright: dim ? 3 : 1.2 }); D.cyl('formed', 4.4, 0.35, '#e4e1d8', 0, 0, 0, { n: 24 }); D.cyl('matte', 4.2, 0.1, '#f2f6f8', 0, 0.33, 0, { n: 24 }); b.solid(7.8, 7.8); D.blob(11, 11, 0, 0);
    ['#b8392e', '#2b5c8a', '#d9a02f', '#3f7f5b'].forEach((c, i) => { const a = 0.6 + i * 0.5, x = Math.sin(a) * 3.4, z = Math.cos(a) * 3.4; D.box('gloss', 0.7, 0.5 + (i % 2) * 0.25, 0.6, c, x, 0.4, z, { ry: a }); D.box('gloss', 0.72, 0.52 + (i % 2) * 0.25, 0.1, '#f2ead6', x, 0.4, z, { ry: a }); }); });
  b.at(15.2, -13.4, 0.2, () => { D.box('gloss', 0.7, 0.9, 0.4, '#4c6157', 0, 0, 0, { solid: true, r: 0.04, shadow: true }); D.sign('DANGER\nHIGH VOLTAGE', 0.44, 0.3, 0, 0.62, 0.21, { bg: '#e0b13e', fg: '#1b1d1e', px: 260 }); });
  b.floor('snow', 14, 12, -20, -30, { y: 0.006, tint: '#eef3f6' }); for (let i = 0; i < 14; i++) b.ball(0.5 + r() * 0.6, '#eff3f6', -38 + r() * 8, 0, 34.6 + r() * 2.6, { sy: 0.5, n: 8 });
  const crowd = [{ x: 0, z: 1.6, w: 20, d: 2, n: 6 }, { x: 4, z: 37.4, w: 34, d: 1.2, n: Math.round(5 + v.crowd * 12), face: 'z-' }, { x: 2, z: 48.4, w: 22, d: 1.4, n: Math.round(5 + v.crowd * 10), face: 'z+' }], walkers = [{ path: [[-20, 13.5], [20, 13.5], [21.5, 22], [20, 30.5], [-20, 30.5], [-21.5, 22], [-20, 13.5]], n: v.event ? 14 : 9, speed: 2.4, glide: true }, { path: [[-12, 18], [12, 26.6]], n: 2, speed: 1.8, glide: true }, { path: [[40, 39], [-28, 39]], n: 4, speed: 1.2 }, { path: [[-46, 46], [46, 46]], n: 5, speed: 1.3 }];
  if (v.event) { [['CIDER', 0], ['MITTENS', 1], ['MAPLE TAFFY', 4], ['CHESTNUTS', 5]].forEach(([n, c], i) => b.at(-10 + i * 6, -25, 0, () => P.stall(b, n, CANVAS[c]))); b.at(31, 0, -PI / 2, () => P.firstAid(b)); q.post = [27.4, 0]; crowd.push({ x: 18, z: -7, w: 12, d: 3, n: Math.round(8 + v.crowd * 16), face: 'z-' }, { x: 0, z: -21.6, w: 22, d: 1.4, n: Math.round(6 + v.crowd * 10), face: 'z-' }); walkers.push({ path: [[-14, -18.4], [14, -18.4]], n: 5, speed: 1 }); }
  q.finish();
  return { ...q, spots: { rink: [6, 21.5, 0.6], bench: [-27.6, 20, PI / 2], stairs: [-40, 26.4, 0.35], trucks: [3.4, 47.7, 1.5], tree: [13.2, -11.2, 0.35] }, lights: [[3, 3.6, 47.5, '#ffe0b0', 26], [8, 6, 21, '#ffe2bc', 34], [14, 4, -9, '#ffc9a0', 26]], sound: {}, crowd, walkers, hazards: [{ kind: 'electric', x: 15.6, z: -11.9, r: 0.95, off: [15.2, -13.1, 0.55, 'Tree lights switch'] }] };
}
