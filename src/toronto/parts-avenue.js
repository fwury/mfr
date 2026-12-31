// A main street with shops on both sides, for the neighbourhood festivals. x runs along the street, z across it; the curbs are at ±edge and the shop fronts at ±front.
import * as THREE from 'three';
import { street, streetTrees, litter, stain, block, cnTower, dice } from './parts-downtown.js';
import { shopfront, streetcar } from './parts-street.js';
import { parts as P } from '../kit.js';
import { Dress } from './parts-downtown.js';

const PI = Math.PI; export const Y = 0.14; // height of the sidewalk
/** One row of shops. A number instead of a shop leaves a gap that wide. Returns where the row ends and the middle of each gap. */
export function shops(D, list, x, far) { const gaps = []; list.forEach((q, i) => { if (typeof q === 'number') { gaps.push(x + q / 2); x += q; return; } const [w, name, goods, o] = q; D.b.at(x + w / 2, 0, 0, () => shopfront(D, w, { name, goods, i: i + 1, ...o, far })); x += w; }); return { end: x, gaps }; }
export const widthOf = (list) => list.reduce((t, q) => t + (typeof q === 'number' ? q : q[0]), 0);
/** The road, curbs, sidewalks, shops, poles, bins, trees and the city behind. o: edge, front, tracks, south, north (shops from west to east), poles, trees, tower ([x, z, h]) */
export function avenue(D, v, o) {
  const { b } = D, r = b.rnd, { edge, front, south, north, poles = [-42, -14, 14, 42], pole = '#58635d' } = o, L = 58;
  D.floor('road', 260, edge * 2, 0, 0, { y: 0 }); for (const s of [-1, 1]) { D.box('formed', 260, 0.012, 0.4, '#a9a69e', 0, -0.004, s * (edge - 0.2)); D.box('formed', 260, Y + 0.02, 0.2, '#c9c6bd', 0, -0.016, s * (edge + 0.1)); D.floor('walk', 260, front - edge - 0.2, 0, s * (edge + 0.2 + (front - edge - 0.2) / 2), { y: Y, color: o.walk ?? '#ffffff' }); b.height(260, front - edge, Y, 0, s * (edge + front) / 2); D.floor('road', 600, 260, 0, s * 150, { y: -0.12, k: 0.05, bright: 1.4 }); }
  if (o.tracks) for (const q of [-1.65, 1.65]) { D.floor('walk', 260, 2.5, 0, q, { y: 0.004, color: '#c9c6bf' }); for (const s of [-1, 1]) { D.box('metal', 260, 0.014, 0.07, '#a9adb0', 0, 0.002, q + s * 0.7475); D.box('matte', 260, 0.006, 0.05, '#17181a', 0, 0.004, q + s * 0.69); } D.wire([-125, 5.62, q], [125, 5.62, q], 0, 0.016, '#1a1c1e', 1); }
  else for (let x = -100; x < 100; x += 4) D.box('matte', 2.2, 0.006, 0.11, '#e0b63a', x, 0.001, 0);
  D.zone = 'S'; b.at(0, front, PI, () => shops(D, [...south].reverse(), -widthOf(south) / 2)); D.zone = 'N'; b.at(0, -front, 0, () => shops(D, north, -widthOf(north) / 2)); D.zone = 'far';
  if (D.at(1)) { const plain = (l) => l.filter((q) => typeof q !== 'number'), S = plain(south), N = plain(north); for (const s of [-1, 1]) { const w = widthOf(N.slice(0, 6)); b.at(s * (widthOf(south) / 2 + w / 2), front, PI, () => shops(D, N.slice(0, 6), -w / 2, true)); const u = widthOf(S.slice(0, 6)); b.at(s * (widthOf(north) / 2 + u / 2), -front, 0, () => shops(D, S.slice(0, 6), -u / 2, true)); } } for (const s of [-1, 1]) for (const e of [-1, 1]) block(D, 'stone', 46, 11, 12, s * 92, e * (front + 23), { color: e > 0 ? '#c98d78' : '#c4836c' }); D.zone = '';
  for (const [k, w, h, d, x, z, c] of o.towers ?? [['grid', 24, 40, 20, -70, 64, '#d5cfc2'], ['band', 26, 46, 20, 60, 70, '#d8d2c6'], ['glass', 20, 58, 20, 118, -52, '#c9d9e2'], ['grid', 24, 36, 20, -40, -66, '#c9bba6'], ['band', 22, 50, 20, 24, -70, '#efeae0'], ['glass', 24, 66, 24, 150, 24, '#a9c0cc'], ['grid', 30, 30, 26, -140, -10, '#d9d3c6']]) block(D, k, w, h, d, x, z, { color: c }); if (o.tower) cnTower(D, ...o.tower);
  for (const x of poles) { for (const s of [-1, 1]) street.pole(D, x, s * (edge + 0.5), s > 0 ? PI : 0, { h: 8.2, arm: 2.3, y: Y, color: pole }); D.wire([x, 6.7, -edge - 0.5], [x, 6.7, edge + 0.5], 0.9, 0.011, '#1a1c1e', 7); } if (o.name) for (const x of poles) for (const e of [1, -1]) D.sign(o.name, 1.05, 0.24, x + 0.58, Y + 3.2, edge + 0.5 + e * 0.012, { bg: '#f4f3ee', fg: '#1d4f8a', edge: '#1d4f8a', ry: e > 0 ? 0 : PI });
  const T = (o.trees ?? []).map(([x, s, k]) => [x, s * (edge + 1.05), k, Y]); if (T.length) { streetTrees(D, D.at(1) ? T : T.slice(0, 3), v.season); for (const [x, z] of T) { D.box('metal', 1.2, 0.02, 1.2, '#4a4e4f', x, Y - 0.005, z); b.solid(0.4, 0.4, x, z); } }
  for (const [x, s] of o.bins ?? []) street.bin(D, x, s * (edge + 0.8), s > 0 ? PI : 0, Y); litter(D, [-46, 46, edge + 0.4, front - 0.4], 34, Y + 0.004); litter(D, [-46, 46, -front + 0.4, -edge - 0.4], 24, Y + 0.004); if (D.at(1)) { for (let i = 0; i < 6; i++) stain(D, i % 2 ? 'patch' : 'oil', 1.6 + r() * 2, 1.1 + r(), -40 + i * 15, (i % 2 ? 1 : -1) * (edge - 2.2), { seed: i }); if (D.wet) for (let i = 0; i < 14; i++) stain(D, 'puddle', 1.2 + r() * 2.2, 0.8 + r(), -42 + r() * 84, (i % 2 ? 1 : -1) * (3.5 + r() * 2.4), { seed: i }); }
  return L;
}
/** Both ends shut with barriers and a sign. */
export function closed(D, edge, xs = [-55, 55]) { const { b } = D; for (const x of xs) { for (let z = -edge + 1.2; z < edge; z += 2.3) b.at(x, z, PI / 2, () => P.barrier(b)); D.sign('ROAD CLOSED', 2, 0.6, x - Math.sign(x) * 0.1, 0.7, 0, { bg: '#f2efe6', fg: '#c4261d', font: 'heavy', ry: -Math.sign(x) * PI / 2 }); } }
/** Pictures along a wall, a table and chairs for a patio. */
export const patioTable = (D, y = Y, top = '#d8d6cf') => { const { b } = D; D.cyl('gloss', 0.36, 0.025, top, 0, y + 0.72, 0, { n: 18, shadow: true }); D.cyl('metal', 0.025, 0.72, '#4a4f52', 0, y, 0, { n: 8 }); D.cyl('metal', 0.2, 0.02, '#4a4f52', 0, y, 0, { n: 12 }); b.solid(0.55, 0.55); D.cyl('gloss', 0.035, 0.09, '#f4f1e8', 0.12, y + 0.745, 0.05, { n: 10 }); D.cyl('gloss', 0.11, 0.015, '#f4f1e8', -0.1, y + 0.745, -0.05, { n: 14 }); D.put('matte', new THREE.IcosahedronGeometry(0.05, 1).scale(1.3, 0.6, 1), '#c98f48', -0.1, y + 0.775, -0.05); };
export const patioChair = (D, x, z, a, c = '#2f6f6a', y = Y) => D.b.at(x, z, a, () => { D.box('gloss', 0.4, 0.025, 0.38, c, 0, y + 0.4, 0, { r: 0.01, shadow: true }); for (let i = 0; i < 3; i++) D.box('gloss', 0.4, 0.07, 0.02, c, 0, y + 0.52 + i * 0.12, -0.2 - i * 0.012); for (const X of [-0.18, 0.18]) { D.bar([X, y, 0.18], [X, y + 0.4, 0.17], 0.011, '#30363a'); D.bar([X, y, -0.22], [X, y + 0.87, -0.23], 0.011, '#30363a'); } D.b.soft(0.26); });
/** What drives in a lane with tracks: a streetcar now and then, cars otherwise. */
export const fleet = (b, v, quality) => (q, i, color) => { if (i !== 1) { P.car(q, color, { solid: false }); return 2.3; } const D = new Dress(q, v, { quality }); streetcar(D); D.finish(); return 15.1; };
export { dice };
