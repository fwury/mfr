// For the childbirth pack: a sheet that covers someone from the ribs to the floor, and a newborn who only ever exists wrapped in a blanket.
// Nothing is modelled under the sheet, and the newborn is a face in a closed bundle: there is no body to unwrap.
import * as THREE from 'three';
import { Human, loadLook } from './body.js';
import { makePerson } from './people.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A cotton sheet over a lying patient, from the ribs over the knees to the floor. Call it again after they move, and dispose of the old one. Add it to the scene as it is: it is in the scene's own coordinates.
 *  const sheet = drapeSheet(patient, { color });  scene.add(sheet.mesh);  sheet.dispose(); */
export function drapeSheet(h, { color = '#b9cfd0', low = false } = {}) {
  h.group.updateMatrixWorld(true); const p = V3(), turn = V3(Math.sin(h.yaw), 0, Math.cos(h.yaw)), side = V3(turn.z, 0, -turn.x), rib = h.chartWorld([0, 1.19, 0.12]), hip = h.chartWorld([0, 0.93, 0]);
  const feet = Math.max(...['L', 'R'].map((s) => h.worldOf('foot' + s).sub(hip).dot(turn))), edge = rib.clone().sub(hip).dot(turn), dir = edge < feet ? 1 : -1, start = edge - 0.02 * dir, len = (feet - start) * dir + 0.42, wide = 1.34, nx = low ? 44 : 78, nz = low ? 52 : 96, W = nx + 1, N = W * (nz + 1), H = new Float32Array(N), floor = h.pos.y + 0.006;
  const put = (x, z, y) => { const a = Math.round((x / wide + 0.5) * nx), b = Math.round((z / len) * nz); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (a + i >= 0 && a + i <= nx && b + j >= 0 && b + j <= nz) H[(b + j) * W + a + i] = Math.max(H[(b + j) * W + a + i], y); };
  for (const m of [h.skin, ...h.cloth.filter((c) => c.visible)]) { const c = m.geometry.attributes.aRest, n = c.count; for (let i = 0; i < n; i++) { if (Math.abs(c.getX(i)) > 0.2 && c.getY(i) > 0.86) continue; /* arms stay out */ h.skinned(m, i, p); p.y -= floor; const y = p.y; p.sub(hip); put(p.dot(side), (p.dot(turn) - start) * dir, y + 0.020); } }
  const under = H.slice(); for (let i = 0; i < N; i++) H[i] = Math.max(0, H[i]);
  // Hang it like cloth: bridge straight between the high points of every row, then of every column, let it fall steeply at the ends, and smooth it.
  const span = (from, step, n, size, open) => { let a = -1, b = -1; for (let k = 0; k < n; k++) if (H[from + k * step] > 0.05) { if (a < 0) a = k; b = k; } if (a < 0) return; const y = (k) => H[from + k * step], hull = [];
    for (let k = a; k <= b; k++) { while (hull.length > 1) { const [p0, p1] = hull.slice(-2); if ((y(p1) - y(p0)) * (k - p0) <= (y(k) - y(p0)) * (p1 - p0)) hull.pop(); else break; } hull.push(k); }
    for (let q = 0; q + 1 < hull.length; q++) { const p0 = hull[q], p1 = hull[q + 1]; for (let k = p0 + 1; k < p1; k++) { const t = (k - p0) / (p1 - p0), sag = 0.22 * size * (p1 - p0) * t * (1 - t); out[from + k * step] = Math.max(out[from + k * step], y(p0) + (y(p1) - y(p0)) * t - sag); } }
    for (const [e, d] of [[a, -1], [b, 1]]) if (d > 0 || !open) for (let k = e + d; k >= 0 && k < n; k += d) out[from + k * step] = Math.max(out[from + k * step], y(e) - 2.6 * size * Math.abs(k - e)); };
  let out = H.slice(); for (let z = 0; z <= nz; z++) span(z * W, 1, W, wide / nx); H.set(out); for (let x = 0; x < W; x++) span(x, W, nz + 1, len / nz, true); H.set(out);
  for (let k = 0; k < (low ? 12 : 30); k++) { out = H.slice(); for (let i = 0; i < N; i++) { const x = i % W, z = (i - x) / W, a = x ? out[i - 1] : 0, b = x < nx ? out[i + 1] : 0, c = z ? out[i - W] : out[i], d = z < nz ? out[i + W] : 0; H[i] = Math.max(under[i], (a + b + c + d) / 4, 0); } }
  const g = new THREE.PlaneGeometry(1, 1, nx, nz), A = g.attributes.position; if (dir < 0) { const ix = g.index.array; for (let t = 0; t < ix.length; t += 3) [ix[t], ix[t + 1]] = [ix[t + 1], ix[t]]; }
  for (let i = 0; i < N; i++) { const x = i % W, z = (i - x) / W, X = (x / nx - 0.5) * wide, Z = (z / nz) * len, on = ease(0.004, 0.05, H[i] - under[i]), fold = 0.007 * on * (Math.sin(Z * 13 + X * 6 + 1.5 * Math.sin(X * 5)) + 0.7 * Math.sin(X * 17 - Z * 7 + 2) + 0.4 * Math.sin(Z * 29 - X * 11)) + 0.0010 * Math.sin(X * 47 + Z * 38), hem = z === 0 ? -0.006 : z === 1 ? 0.004 : 0;
    p.copy(hip).addScaledVector(side, X).addScaledVector(turn, start + Z * dir); A.setXYZ(i, p.x, floor + Math.max(0.002, H[i] + fold + hem), p.z); }
  g.computeVertexNormals(); if (g.attributes.normal.getY(Math.floor(N / 2)) < 0) { const ix = g.index.array; for (let t = 0; t < ix.length; t += 3) [ix[t], ix[t + 1]] = [ix[t + 1], ix[t]]; g.computeVertexNormals(); }
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.92, side: THREE.DoubleSide })); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  return { mesh, dispose() { mesh.removeFromParent(); g.dispose(); mesh.material.dispose(); } };
}

/** A newborn in a blanket and a knit cap, eyes closed. The face points along +z, the crown along +y, and the middle of the bundle is at the origin. About 48 cm long.
 *  const baby = await createNewborn({ kin });  scene.add(baby.group);  baby.blue = 1 .. 0;  baby.crying = true;  baby.tick(dt);  baby.dispose(); */
export async function createNewborn({ kin, blanket = '#e9e4d8', stripe = '#7fa6b8', cap = '#d9c7a0' } = {}) {
  const person = makePerson({ age: 0.25, ...(kin && { kin }) }); await loadLook(person.look);
  const h = new Human({ person, pose: 'infant' }), group = new THREE.Group(), inner = new THREE.Group(), own = []; group.add(inner); // h only drives the face: it is dressed, and is never put in a scene
  const src = h.skin.geometry, rest = src.attributes.aRest, pos = src.attributes.position, ix = src.index.array, keep = (low) => { const o = []; for (let t = 0; t < ix.length; t += 3) if ([0, 1, 2].every((j) => rest.getY(ix[t + j]) > low && Math.abs(rest.getX(ix[t + j])) < 0.12)) o.push(ix[t], ix[t + 1], ix[t + 2]); return o; };
  /** Only the points these triangles use, so nothing else of the body is even kept. */
  const part = (g, tri) => { const map = new Map(), idx = tri.map((v) => { if (!map.has(v)) map.set(v, map.size); return map.get(v); }), o = new THREE.BufferGeometry(); for (const n in g.attributes) { if (/skin(Index|Weight)/.test(n)) continue; const a = g.attributes[n], b = new a.array.constructor(map.size * a.itemSize); for (const [v, i] of map) for (let k = 0; k < a.itemSize; k++) b[i * a.itemSize + k] = a.array[v * a.itemSize + k]; o.setAttribute(n, new THREE.BufferAttribute(b, a.itemSize, a.normalized)); } o.setIndex(idx); return o; };
  const add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; own.push(o); inner.add(o); return o; };
  const face = add(part(src, keep(1.425)), h.skinMat); for (const m of h.near_.concat(h.eyes)) if (m.geometry.attributes.aRest) add(part(m.geometry, [...m.geometry.index.array]), m.material).castShadow = false;
  const at = (r) => { const v = h.vert(r); return V3(pos.getX(v), pos.getY(v), pos.getZ(v)); }, chin = at([0, 1.437, 0.143]), nape = at([0, 1.46, -0.02]); face.geometry.computeBoundingBox(); const top = face.geometry.boundingBox.max.y, tall = top - chin.y, u = tall / 0.13; // u: how big this head is beside a plain 13 cm one
  { // the cap: the top of the head, a little bigger, cut along a line from the brow to the nape
    const g = part(src, keep(1.45)), P = g.attributes.position, n = g.attributes.normal, c = g.attributes.aRest, cut = new Float32Array(P.count); for (let i = 0; i < P.count; i++) { const z = c.getZ(i); cut[i] = c.getY(i) - (1.584 - 0.40 * Math.max(0, 0.125 - z)); const f = 0.0036 * u; P.setXYZ(i, P.getX(i) + n.getX(i) * f, P.getY(i) + n.getY(i) * f + 0.004 * u * ease(0.02, 0.09, cut[i]), P.getZ(i) + n.getZ(i) * f); }
    g.setAttribute('aCut', new THREE.BufferAttribute(cut, 1)); const m = new THREE.MeshStandardMaterial({ color: cap, roughness: 0.95, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCut; attribute vec3 aRest; varying float vCut; varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = aCut; vR = aRest; transformed += normal * 0.0022 * (1.0 - smoothstep(0.018, 0.022, aCut));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCut; varying vec3 vR;').replace('#include <color_fragment>', `#include <color_fragment>\n if (vCut < 0.0) discard; { float a = atan(vR.x, vR.z - 0.05) * 46.0, rib = 0.5 + 0.5 * sin(a), knit = 0.5 + 0.5 * sin(vR.y * 1500.0 + 1.6 * sin(a * 2.0)); diffuseColor.rgb *= mix(0.80 + 0.20 * knit * rib, 0.70 + 0.32 * rib, 1.0 - smoothstep(0.018, 0.022, vCut)) * smoothstep(-0.004, 0.004, vCut); }`); };
    add(g, m); }
  { // the blanket: a closed bundle from under the chin to past the feet, with one edge folded across
    const na = 72, nl = 80, L = 0.355, P = [], C = [], idx = [], base = new THREE.Color(blanket), line = new THREE.Color(stripe), cy = chin.y + 0.012 * u, cz = (chin.z + nape.z) / 2 - 0.004;
    for (let j = 0; j <= nl; j++) { const t = j / nl, s = Math.max(0, t * 1.06 - 0.06), turn = Math.min(1, t / 0.06) * PI, roll = Math.sin(turn), w = (0.050 * u + 0.036 * ease(0, 0.24, s)) * (1 - 0.40 * ease(0.35, 1, s)) * Math.sqrt(Math.max(0, 1 - ease(0.86, 1, s) ** 2)) - 0.0035 * (1 + Math.cos(turn)), d = w * (0.80 + 0.06 * ease(0.3, 0.9, s));
      for (let i = 0; i < na; i++) { const a = (i / na) * 2 * PI, x = Math.sin(a), z = Math.cos(a), front = ease(-0.1, 0.5, z), over = x * w - (0.055 - s * 0.16), step = 0.0042 * front * ease(-0.003, 0.003, over) * (s < 0.93 ? 1 : 0), fold = 0.0018 * Math.sin(a * 5 + s * 13) * Math.sin(s * PI) + 0.0014 * Math.sin(a * 9 - s * 22) * ease(0.05, 0.3, s), r = 1 + (step + fold) / Math.max(0.02, w);
        const y = cy - s * L + 0.006 * roll - 0.016 * front * (1 - ease(0, 0.10, s)) + 0.050 * u * ease(0.25, -0.75, z) * (1 - ease(0, 0.30, s)); P.push(x * w * r, y, cz + z * d * r);
        C.push(front > 0.02 && s > 0.004 && s < 0.93 ? over : 9); } }
    for (let j = 0; j < nl; j++) for (let i = 0; i < na; i++) { const a = j * na + i, b = j * na + ((i + 1) % na); idx.push(a, a + na, b, b, a + na, b + na); }
    const lid = P.length / 3; P.push(0, cy - 0.045, cz); C.push(9); for (let i = 0; i < na; i++) idx.push(lid, i, (i + 1) % na); // closed at the neck too
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aOver', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({ color: base, roughness: 0.95, side: THREE.DoubleSide });
    m.onBeforeCompile = (q) => { q.uniforms.uLine = { value: line }; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute float aOver; varying float vOver; varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOver = aOver; vR = position;'); // the folded edge, two stripes beside it, and a fine weave
      q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOver; varying vec3 vR; uniform vec3 uLine; float bar(float a, float b) { return smoothstep(a - 0.0006, a + 0.0006, vOver) * (1.0 - smoothstep(b - 0.0006, b + 0.0006, vOver)); }').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, uLine, 0.75 * (bar(0.006, 0.010) + bar(0.014, 0.017))) * (1.0 - 0.38 * exp(-pow((vOver + 0.0012) / 0.0016, 2.0))) * (0.95 + 0.05 * sin(vR.x * 2600.0) * sin(vR.y * 2600.0));'); };
    add(g, m);
    inner.position.set(0, -(top + cy - L) / 2, -cz); }
  let blue = 0, crying = false, time = 0; const tint = h.skinMat.color.clone(), cold = new THREE.Color(0.70, 0.76, 1.0);
  h.setSigns({ pale: 0, cyan: 0, wet: 0, flush: 0 }); h.lids = h.lidTarget = 1; h.gaze = [0, 0, 1e9];
  const api = { group, /** 1: blue all over the face, 0: pink. It changes at once, so move it slowly for a baby who is getting better. */ get blue() { return blue; }, set blue(v) { blue = Math.max(0, Math.min(1, v)); show(); }, get crying() { return crying; }, set crying(v) { crying = !!v; },
    tick(dt) { time += dt; h.lidTarget = 1; const cry = crying ? Math.max(0, Math.sin(time * 3.4)) ** 0.5 : 0; h.mouthOpen = crying ? 0.25 + 0.6 * cry : 0.02; h.pain = crying ? 0.55 + 0.45 * cry : 0; h.update(dt); h.u.uShut.value = 1.04; inner.rotation.x = crying ? 0.012 * Math.sin(time * 21) * cry : 0; },
    dispose() { group.removeFromParent(); own.forEach((o) => { o.geometry.dispose(); o.material.dispose(); }); h.dispose(); } };
  function show() { h.skinMat.color.copy(tint).multiply(new THREE.Color(1, 1, 1).lerp(cold, blue)); for (const [n, k, v] of [['uCyan', 'cyan', blue], ['uFlush', 'flush', 0.22 * (1 - blue)], ['uPale', 'pale', 0]]) { h.signs[k] = v; h.u[n].value = v; } }
  show(); for (let i = 0; i < 12; i++) api.tick(0.05); return api;
}
