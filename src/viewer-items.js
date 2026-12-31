// Product pictures for the bag (not shipped): VIEW=items node build.js, then tools/pictures.mjs saves them to assets/ui/.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadPark, jacket, bottle, boards, aedUnit, kitBag, std, mesh, box, canvasTex } from './park.js';
import { loadLibrary, handGeometry } from './body.js';
const V3 = THREE.Vector3, c = document.querySelector('canvas'), r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 0.01, 20);
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
const key = new THREE.DirectionalLight('#fff4e4', 2.6); key.position.set(-1.2, 2.4, 1.3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.004; scene.add(key, key.target);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.34 })); floor.receiveShadow = true; scene.add(floor);

const G = (...a) => { const g = new THREE.Group(); g.add(...a); return g; };
const at = (o, x, y, z, ry = 0, rx = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
/** A cushion shape: a thin box puffed up in the middle, crimped flat at the edges, a little creased. */
function pillow(w, d, h, crimp = 0.09, seed = 1) {
  const g = new THREE.BoxGeometry(w, h, d, 60, 1, 60), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (w / 2), z = p.getZ(i) / (d / 2), up = p.getY(i) > 0 ? 1 : -1, e = Math.max(0, Math.min(1, (1 - Math.max(Math.abs(x), Math.abs(z))) / crimp - 0.25)), k = e > 0 ? Math.sqrt(Math.min(1, e / 2.4)) : 0;
    const crease = (Math.sin(x * 7 + z * 3 + seed) * 0.5 + Math.sin(x * 3 - z * 11 + seed * 2) * 0.35 + Math.sin(x * 17 + z * 13 + seed) * 0.16) * 0.09;
    p.setY(i, up > 0 ? h * 0.12 + h * k * (0.85 + crease) : 0);
  }
  g.computeVertexNormals(); return g;
}
const paper = (bg, draw) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); draw(g, w, h); g.strokeStyle = 'rgba(40,60,70,.14)'; g.lineWidth = 2; for (let i = 5; i < 32; i += 6) { g.strokeRect(i, i, w - 2 * i, h - 2 * i); } });
const put = (g, t, x, y, size, col = '#17333f', weight = 700) => { g.fillStyle = col; g.font = `${weight} ${size}px "Liberation Sans", Arial, sans-serif`; g.textAlign = 'left'; g.fillText(t, x, y); };
/** Box UVs put the whole picture on every face, so the label lands on top. */
const packet = (w, d, h, tex, o = {}) => mesh(pillow(w, d, h, o.crimp ?? 0.1, o.seed), std('#ffffff', { map: tex, roughness: o.rough ?? 0.55, metalness: o.metal ?? 0, ...(o.metal && { envMapIntensity: 1.2 }) }));
const gauzeTex = (a, b) => paper('#f4f7f7', (g, w) => { g.fillStyle = '#1f6f8f'; g.fillRect(0, 86, w, 104); put(g, 'GAUZE PAD', 46, 160, 70, '#fff'); put(g, a, 46, 300, 84); put(g, 'Sterile. Single use.', 46, 362, 36, '#4b6570', 400); put(g, b, 46, 440, 34, '#4b6570', 400); });
const cotton = (o) => std('#f1ebdc', { roughness: 0.97, normalMap: weave(), normalScale: new THREE.Vector2(0.9, 0.9), side: THREE.DoubleSide, ...o });
let W; const weave = () => (W ??= (() => { const t = canvasTex(128, 128, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.sin(x * Math.PI / 2), v = Math.sin(y * Math.PI / 2), i = (y * w + x) * 4; d.data[i] = 128 + 60 * u + Math.random() * 24 - 12; d.data[i + 1] = 128 + 60 * v + Math.random() * 24 - 12; d.data[i + 2] = 235; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 3); return t; })());
/** A ribbon following points in the x-y plane, w deep in z. */
function ribbon(pts, w, t, m) {
  const n = pts.length, pos = [], uv = [], ix = [];
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * t / 2, ny = dx / l * t / 2; for (const s of [1, -1]) for (const z of [-1, 1]) { pos.push(pts[i][0] + nx * s, pts[i][1] + ny * s, z * w / 2); uv.push(i / 12, (z + 1) / 2); } if (i) { const q = (i - 1) * 4, k = i * 4; ix.push(q, q + 1, k, k, q + 1, k + 1, q + 2, k + 2, q + 3, q + 3, k + 2, k + 3, q + 1, q + 3, k + 1, k + 1, q + 3, k + 3, q, k, q + 2, q + 2, k, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return mesh(g, m);
}
const soft = (color, opacity) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.16, transparent: true, opacity, clearcoat: 0.8, side: THREE.DoubleSide, envMapIntensity: 1.3 });
const wire = (pts, r, m, closed = false) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), closed), 120, r, 12, closed), m);
/** A clear oxygen mask lying face down. bag: with the reservoir of a non-rebreather. */
function faceMask(bag) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#c4ead6', roughness: 0.1, transparent: true, opacity: 0.42, clearcoat: 1, side: THREE.DoubleSide, envMapIntensity: 1.5, depthWrite: false }), rim = soft('#9fd6bb', 0.8), white = std('#eef3f1', { roughness: 0.4 }), grn = std('#4aa377', { roughness: 0.45 }), g = new THREE.Group();
  const P = [[0.05, 0.002], [0.047, 0.012], [0.041, 0.024], [0.033, 0.033], [0.022, 0.039], [0.01, 0.041], [0.0001, 0.0415]].map(([x, y]) => new THREE.Vector2(x, y)), dome = mesh(new THREE.LatheGeometry(P, 72), m), edge = mesh(new THREE.TorusGeometry(0.051, 0.0026, 12, 90).rotateX(Math.PI / 2), rim, 0, 0.003, 0);
  for (const o of [dome, edge]) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = z / 0.05; p.setX(i, x * (k < 0 ? 1 + 0.42 * k * Math.abs(k) : 1 - 0.08 * k * k)); p.setY(i, p.getY(i) * (k < 0 ? 1 + 0.1 * k : 1) + (k < 0 ? 0.006 * k * k * Math.exp(-((x / 0.012) ** 2)) : 0)); p.setZ(i, z * 1.24); } o.geometry.computeVertexNormals(); }
  g.add(dome, edge, mesh(box(0.034, 0.002, 0.006, 0.0009), std('#c9ced0', { metalness: 0.9, roughness: 0.3 }), 0, 0.0305, -0.036));
  for (const s of [-1, 1]) { if (bag) g.add(at(mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.002, 32), white), s * 0.034, 0.029, 0.006, 0, 0, -s * 0.85)); else for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.add(mesh(new THREE.SphereGeometry(0.0024, 12, 8), std('#5d7f6e'), s * (0.034 + 0.005 * Math.cos(a)), 0.0305 - 0.0045 * Math.cos(a), 0.006 + 0.0065 * Math.sin(a))); } }
  g.add(wire([[-0.046, 0.004, 0.0], [-0.068, 0.004, -0.02], [-0.06, 0.004, -0.066], [0, 0.004, -0.083], [0.06, 0.004, -0.066], [0.068, 0.004, -0.02], [0.046, 0.004, 0.0]], 0.0011, std('#dff0e6', { roughness: 0.7 })), mesh(new THREE.CylinderGeometry(0.0085, 0.0105, 0.024, 28), grn, 0, 0.046, 0.022));
  if (bag) { const sac = mesh(pillow(0.074, 0.112, 0.024, 0.12, 3), new THREE.MeshPhysicalMaterial({ color: '#dff3e8', roughness: 0.14, transparent: true, opacity: 0.5, clearcoat: 1, side: THREE.DoubleSide, envMapIntensity: 1.6 }), 0, 0, 0.128); g.add(sac, mesh(box(0.03, 0.013, 0.02, 0.004), grn, 0, 0.012, 0.072), wire([[0, 0.05, 0.026], [0, 0.044, 0.046], [0, 0.026, 0.062], [0, 0.014, 0.072]], 0.0062, rim)); }
  g.add(wire(bag ? [[0.014, 0.012, 0.074], [0.05, 0.005, 0.074], [0.078, 0.003, 0.11], [0.066, 0.003, 0.168], [0.1, 0.003, 0.196]] : [[0, 0.056, 0.024], [0.004, 0.056, 0.05], [0.02, 0.01, 0.078], [0.052, 0.003, 0.07], [0.09, 0.003, 0.086]], 0.0029, soft('#a9dcc3', 0.85))); if (bag) g.position.z = -0.05; else g.position.z = 0.004; return G(g);
}
const spiral = (r0, r1, turns, tail) => { const a = []; for (let i = 0; i <= turns * 40; i++) { const t = i / 40, q = r0 + ((r1 - r0) * t) / turns, th = -t * Math.PI * 2 - Math.PI / 2 + turns * Math.PI * 2; a.push([Math.cos(th) * q, Math.sin(th) * q + r1]); } for (let i = 1; i <= 24; i++) a.push([-(tail * i) / 24, 0.0016 + 0.002 * Math.sin(i / 3.2) ** 2]); return a; };

const ITEMS = {
  epi() {
    const t = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#f3d23b'; g.fillRect(0, 0, w, h); for (const x of [30, 286]) { g.save(); g.translate(x, 470); g.rotate(-Math.PI / 2); put(g, 'EPINEPHRINE', 0, 80, 62, '#1c1c1c'); put(g, 'auto-injector 0.3 mg', 0, 130, 36, '#333', 400); g.restore(); } });
    const one = (z, ry) => at(G(at(mesh(new THREE.CapsuleGeometry(0.0118, 0.1, 8, 28), std('#ffffff', { map: t, roughness: 0.35 })), 0, 0.012, 0, 0, 0, Math.PI / 2), at(mesh(new THREE.CylinderGeometry(0.0122, 0.0112, 0.022, 28), std('#e8671f', { roughness: 0.4 })), 0.066, 0.012, 0, 0, 0, Math.PI / 2), at(mesh(new THREE.CylinderGeometry(0.009, 0.0122, 0.018, 28), std('#2c5fb8', { roughness: 0.4 })), -0.066, 0.012, 0, 0, 0, Math.PI / 2)), 0, 0, z, ry);
    return { o: G(one(-0.02, 0.35), one(0.026, 0.25)), size: 0.19 };
  },
  inhaler() {
    const blue = std('#3f86cf', { roughness: 0.38 }), dark = std('#2b62a0', { roughness: 0.4 }), can = std('#cfd4d6', { metalness: 0.9, roughness: 0.25 });
    const g = G(at(mesh(new THREE.CapsuleGeometry(0.0145, 0.042, 8, 28).scale(1, 1, 0.92), blue), 0, 0.0145, 0, 0, Math.PI / 2 - 0.1), at(mesh(new THREE.CylinderGeometry(0.0108, 0.0108, 0.034, 28), can), 0, 0.0175, -0.05, 0, Math.PI / 2 - 0.1), at(mesh(box(0.026, 0.021, 0.03, 0.007), blue), 0.021, 0.013, 0.026, -0.25), at(mesh(box(0.012, 0.024, 0.032, 0.006), dark), 0.036, 0.013, 0.022, -0.25));
    return { o: at(g, 0, 0, 0.012, 0.5), size: 0.15 };
  },
  nitro() {
    const t = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#f5f3ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3262b'; g.fillRect(0, 0, w, 60); put(g, 'NITRO', 150, 140, 78, '#b3262b'); put(g, '0.4 mg spray', 150, 190, 38, '#333', 400); }), red = std('#b3262b', { roughness: 0.4 });
    return { o: G(mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.056, 36), std('#ffffff', { map: t, roughness: 0.35 }), 0, 0.028, 0), mesh(new THREE.CylinderGeometry(0.0075, 0.0125, 0.008, 36), std('#d3d7d9', { metalness: 0.8, roughness: 0.3 }), 0, 0.06, 0), mesh(new THREE.CylinderGeometry(0.0088, 0.0098, 0.016, 28), red, 0, 0.072, 0), mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.004, 12).rotateX(Math.PI / 2), std('#ffffff'), 0, 0.074, 0.0095)), size: 0.13 };
  },
  pills() {
    const amber = new THREE.MeshPhysicalMaterial({ color: '#d9832a', roughness: 0.12, transparent: true, opacity: 0.72, clearcoat: 1, side: THREE.DoubleSide }), t = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, w, h); put(g, 'PHARMACY', 140, 70, 44, '#1d5a86'); g.fillStyle = '#444'; for (let i = 0; i < 5; i++) g.fillRect(140, 100 + i * 26, 190 - (i % 3) * 34, 9); });
    const g = G(mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.05, 40), amber, 0, 0.025, 0), mesh(new THREE.CylinderGeometry(0.0168, 0.0168, 0.03, 40, 1, true), std('#ffffff', { map: t, roughness: 0.6 }), 0, 0.024, 0), mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.014, 40), std('#f4f5f3', { roughness: 0.45 }), 0, 0.057, 0));
    for (let i = 0; i < 9; i++) g.add(at(mesh(new THREE.SphereGeometry(0.0042, 14, 8).scale(1, 0.55, 1), std('#f7f4ec', { roughness: 0.5 })), Math.cos(i * 2.4) * 0.009, 0.006 + i * 0.002, Math.sin(i * 2.4) * 0.009)); return { o: g, size: 0.12 };
  },
  juice() {
    const t = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#7fb53c'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9382c'; g.beginPath(); g.arc(256, 300, 105, 0, 7); g.fill(); g.fillStyle = '#4b2d17'; g.fillRect(250, 170, 12, 50); put(g, 'APPLE', 96, 110, 108, '#fff'); put(g, 'JUICE 200 mL', 100, 470, 50, '#fff'); });
    return { o: G(mesh(box(0.05, 0.095, 0.035, 0.002), std('#ffffff', { map: t, roughness: 0.4 }), 0, 0.0475, 0), at(mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.07, 12), std('#ffffff', { roughness: 0.4 })), 0.013, 0.112, 0, 0, 0, -0.25)), size: 0.21 };
  },
  gloves() {
    const m = new THREE.MeshPhysicalMaterial({ color: '#3b68c8', roughness: 0.42, sheen: 0.4, sheenColor: new THREE.Color('#9fc0ff'), side: THREE.DoubleSide });
    const one = (s, x, z, ry) => {
      const g = handGeometry().clone().toNonIndexed(), p = g.attributes.position, keep = [], cut = 0.03, e = new THREE.Box3(), v = new V3();
      for (let i = 0; i < p.count; i += 3) if ([0, 1, 2].every((k) => p.getZ(i + k) < cut)) for (let k = 0; k < 3; k++) { v.fromBufferAttribute(p, i + k); keep.push(v.x, v.y, v.z); if (v.z > cut - 0.015) e.expandByPoint(v); }
      const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); h.computeVertexNormals();
      const c = e.getCenter(new V3()), q = e.getSize(new V3()), cuff = mesh(new THREE.CylinderGeometry(1, 1.12, 0.06, 48, 1, true).rotateX(Math.PI / 2), m, c.x, c.y, cut + 0.018), lip = mesh(new THREE.TorusGeometry(1.12, 0.05, 10, 60), m, c.x, c.y, cut + 0.048);
      cuff.scale.set(q.x / 2 + 0.0012, q.y / 2 + 0.0012, 1); lip.scale.set(q.x / 2 + 0.0012, q.y / 2 + 0.0012, 0.03);
      const o = G(mesh(h, m), cuff, lip); o.scale.set(s, 0.7, 1); return at(G(o), x, 0.02, z, ry);
    };
    return { o: G(one(1, -0.052, 0, 0.16), one(-1, 0.054, 0.012, -0.22)), size: 0.25 };
  },
  mask() {
    const clear = new THREE.MeshPhysicalMaterial({ color: '#d7eef5', roughness: 0.08, transparent: true, opacity: 0.4, clearcoat: 1, side: THREE.DoubleSide, envMapIntensity: 1.6, depthWrite: false }), blue = std('#3f86b5', { roughness: 0.35 }), white = std('#f2f5f5', { roughness: 0.35 });
    const P = [[0.056, 0.012], [0.053, 0.022], [0.045, 0.036], [0.032, 0.05], [0.02, 0.058], [0.0135, 0.062], [0.0125, 0.07]].map(([x, y]) => new THREE.Vector2(x, y)), dome = mesh(new THREE.LatheGeometry(P, 60), clear), rim = mesh(new THREE.TorusGeometry(0.056, 0.0125, 20, 70).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#8fc4de', roughness: 0.2, transparent: true, opacity: 0.75, clearcoat: 1 }), 0, 0.0125, 0);
    for (const o of [dome, rim]) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setX(i, p.getX(i) * (1 + (z > 0 ? 0.16 : -0.24) * Math.min(1, Math.abs(z) / 0.056))); p.setZ(i, z * 1.16); } o.geometry.computeVertexNormals(); }
    const g = G(rim, dome, mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.014, 40), blue, 0, 0.074, 0), mesh(new THREE.CylinderGeometry(0.011, 0.0125, 0.026, 40), white, 0, 0.093, 0), mesh(new THREE.TorusGeometry(0.0125, 0.0018, 10, 40).rotateX(Math.PI / 2), white, 0, 0.083, 0)); g.rotation.y = 0.5; return { o: g, size: 0.185 };
  },
  gauzeS() { const t = gauzeTex('5 × 5 cm', '1 pad'); return { o: G(at(packet(0.085, 0.085, 0.007, t, { seed: 2 }), -0.008, 0, -0.012, -0.32), at(packet(0.085, 0.085, 0.007, t), 0.012, 0.0075, 0.014, 0.16, 0.03)), size: 0.15 }; },
  gauzeL() { const t = gauzeTex('10 × 10 cm', '1 pad'); return { o: G(at(packet(0.135, 0.135, 0.009, t, { seed: 5 }), -0.006, 0, -0.012, -0.2), at(packet(0.135, 0.135, 0.009, t, { seed: 3 }), 0.01, 0.0095, 0.01, 0.14, 0.02)), size: 0.21 }; },
  dressing() { const t = paper('#eef3ee', (g, w) => { g.fillStyle = '#2c6e49'; g.fillRect(0, 0, w, 150); put(g, 'LARGE', 40, 72, 60, '#fff'); put(g, 'DRESSING', 40, 130, 60, '#fff'); put(g, '20 × 25 cm', 40, 270, 66); put(g, 'Absorbent. Sterile.', 40, 336, 36, '#4d6656', 400); }); const u = packet(0.17, 0.21, 0.026, t, { crimp: 0.07, seed: 4 }); return { o: at(G(u), 0, 0, 0, 0.18), size: 0.27 }; },
  wipe() { const t = paper('#dfe6ea', (g, w, h) => { g.fillStyle = '#c33a2c'; g.fillRect(0, 60, w, 130); put(g, 'ANTISEPTIC', 38, 122, 62, '#fff'); put(g, 'WIPE', 38, 178, 54, '#fff'); put(g, 'For cleaning skin', 38, 270, 40, '#32444c', 400); g.strokeStyle = '#32444c'; g.setLineDash([12, 9]); g.lineWidth = 4; g.beginPath(); g.moveTo(400, h); g.lineTo(400, 380); g.stroke(); g.setLineDash([]); put(g, 'Tear', 418, 450, 34, '#32444c', 400); }); const s = (x, y, z, a, k) => at(packet(0.062, 0.062, 0.0045, t, { rough: 0.28, metal: 0.35, seed: k }), x, y, z, a); return { o: G(s(-0.022, 0, -0.012, -0.5, 1), s(0.018, 0.004, -0.004, 0.32, 5), s(-0.002, 0.0085, 0.017, -0.06, 3)), size: 0.13 }; },
  roller() { const m = cotton(); const a = ribbon(spiral(0.006, 0.027, 9, 0.085), 0.075, 0.0016, m); const g = G(a); g.rotation.y = -0.55; return { o: at(g, 0.022, 0.001, 0, -0.55), size: 0.165 }; },
  triangular() {
    const m = cotton({ color: '#e3d3ac' }), g = new THREE.Group(); for (let i = 0; i < 5; i++) { const f = pillow(0.15 - i * 0.002, 0.095 - i * 0.0015, 0.0085, 0.04, i * 3 + 1), q = mesh(f, m); g.add(at(q, 0.001 * (i % 2), i * 0.0068, 0.001 * i, 0.012 * (i % 3))); }
    const pin = mesh(new THREE.TorusGeometry(0.0065, 0.0011, 8, 24, Math.PI), std('#d5d9da', { metalness: 1, roughness: 0.2 }), 0, 0, 0), rod = (z) => mesh(new THREE.CylinderGeometry(0.0009, 0.0009, 0.036, 8).rotateZ(Math.PI / 2), std('#d5d9da', { metalness: 1, roughness: 0.2 }), 0, 0, z); const sp = G(rod(-0.0045), rod(0.0045), at(pin, 0.018, 0, 0, 0, Math.PI / 2, -Math.PI / 2)); g.add(at(sp, 0.022, 0.0455, 0.012, 0.35)); g.rotation.y = 0.3; return { o: g, size: 0.2 };
  },
  sam() {
    const a = [], b = std('#e0662a', { roughness: 0.9 }), d = std('#2d5f9e', { roughness: 0.9 }); for (let i = 0; i <= 7 * 40; i++) { const t = i / 40, q = 0.011 + t * 0.0058, th = -t * Math.PI * 2; a.push([Math.cos(th) * q, Math.sin(th) * q + 0.053]); }
    const inn = a.map(([x, y]) => { const l = Math.hypot(x, y - 0.053); return [x * (1 - 0.0022 / l), 0.053 + (y - 0.053) * (1 - 0.0022 / l)]; }); const g = G(ribbon(a, 0.108, 0.0021, b), ribbon(inn, 0.108, 0.0021, d)), band = mesh(new THREE.TorusGeometry(0.0525, 0.0016, 8, 70), std('#c9b68c', { roughness: 0.7 }), 0, 0.053, 0.012); g.add(band); g.rotation.y = -0.6; return { o: g, size: 0.2 };
  },
  shears() {
    const steel = std('#cfd5d8', { metalness: 1, roughness: 0.24 }), black = std('#1b1e20', { roughness: 0.5 }), blade = (s) => { const q = new THREE.Shape(); q.moveTo(0, -0.0075); q.lineTo(0.012, -0.0085); q.lineTo(0.052, -0.004); q.quadraticCurveTo(0.063, 0.0, 0.0625, 0.003); q.lineTo(0.05, 0.0055); q.lineTo(0, 0.0075); q.lineTo(0, -0.0075); const m = mesh(new THREE.ExtrudeGeometry(q, { depth: 0.0018, bevelSize: 0.0005, bevelThickness: 0.0004, bevelSegments: 2 }).rotateX(-Math.PI / 2), steel); m.scale.z = s; return m; };
    const half = (s) => { const g = new THREE.Group(), b = blade(s); g.add(b); const loop = new THREE.CatmullRomCurve3([[-0.03, 0.006], [-0.052, 0.0185], [-0.083, 0.022], [-0.098, 0.008], [-0.082, -0.009], [-0.053, -0.006]].map(([x, z]) => new V3(x, 0.002, z * s + 0.004 * s)), true); g.add(mesh(new THREE.TubeGeometry(loop, 90, 0.0043, 12, true), black)); const arm = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0.004, 0.002, 0), new V3(-0.018, 0.002, 0.002 * s), new V3(-0.036, 0.002, 0.009 * s)]), 20, 0.0052, 12), black); arm.scale.y = 0.7; g.add(arm); return g; };
    const a = half(1), b = half(-1); a.rotation.y = 0.13; b.rotation.y = -0.13; b.position.y = 0.0032; const g = G(a, b, mesh(new THREE.CylinderGeometry(0.0046, 0.0046, 0.009, 24), steel, 0, 0.004, 0)); for (const x of g.children.slice(0, 2)) x.position.y += 0.003; g.position.x = 0.02; return { o: at(G(g), 0, 0, 0, 0.72), size: 0.19 };
  },
  blanket() { const t = canvasTex(512, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#f1d58a'); q.addColorStop(1, '#d9ac4a'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#fbfbf8'; g.fillRect(0, 170, w, 180); put(g, 'THERMAL', 52, 246, 72); put(g, 'BLANKET', 52, 318, 72); }); const g = G(); for (let i = 0; i < 3; i++) g.add(at(mesh(pillow(0.15, 0.115, 0.013, 0.05, i * 4 + 2), i < 2 ? std('#e2b95c', { metalness: 0.85, roughness: 0.25 }) : std('#ffffff', { map: t, metalness: 0.5, roughness: 0.3 })), 0, i * 0.0105, 0, 0.02 * i)); g.rotation.y = 0.24; return { o: g, size: 0.2 }; },
  pads() { const t = paper('#e9eef0', (g, w) => { g.fillStyle = '#0d7a43'; g.fillRect(0, 0, w, 120); put(g, 'AED PADS', 40, 86, 74, '#fff'); g.strokeStyle = '#33464d'; g.lineWidth = 7; g.beginPath(); g.arc(256, 210, 34, 0, 7); g.moveTo(150, 470); g.quadraticCurveTo(150, 270, 256, 270); g.quadraticCurveTo(362, 270, 362, 470); g.stroke(); g.fillStyle = '#d7542b'; g.fillRect(180, 310, 46, 62); g.fillRect(302, 380, 46, 62); }); return { o: at(G(packet(0.16, 0.18, 0.012, t, { crimp: 0.06, rough: 0.35 })), 0, 0, 0, 0.2), size: 0.24 }; },
  jacket: () => ({ o: at(jacket(), 0, 0, 0, 0.35), size: 0.5 }), bottle: () => ({ o: at(G(at(bottle(), 0, 0.034, 0.11, 0, -Math.PI / 2)), 0, 0, 0, 0.9), size: 0.29 }), boards: () => ({ o: at(boards(), 0, 0, 0, 0.5), size: 1.2 }), aed: () => ({ o: at(aedUnit(), 0, 0, 0, 0.25), size: 0.38 }),
  // the first aid post, and what's in the MFR bags
  kit_bag: () => ({ o: at(kitBag('bag'), 0, 0, 0, 0.4), size: 0.56, low: 1 }), kit_oxygen: () => ({ o: at(kitBag('oxygen'), 0, 0, 0, 0.4), size: 0.72, low: 1 }), kit_aed: () => ({ o: at(aedUnit(), 0, 0, 0, 0.4), size: 0.42, low: 1 }), kit_vitals: () => ({ o: at(kitBag('vitals'), 0, 0, 0, 0.4), size: 0.48, low: 1 }),
  cannula() {
    const m = soft('#bfe6d2', 0.72), t = (p, r = 0.0021, closed) => wire(p, r, m, closed), g = G(t([[-0.012, 0.004, 0.03], [-0.045, 0.004, 0.026], [-0.074, 0.004, 0.0], [-0.066, 0.004, -0.045], [-0.03, 0.004, -0.06], [0, 0.004, -0.045], [0.03, 0.004, -0.06], [0.066, 0.004, -0.045], [0.074, 0.004, 0.0], [0.045, 0.004, 0.026], [0.012, 0.004, 0.03]]), wire([[-0.016, 0.0045, 0.0305], [0, 0.005, 0.0315], [0.016, 0.0045, 0.0305]], 0.0042, m), t([[-0.005, 0.006, 0.031], [-0.0055, 0.013, 0.025], [-0.004, 0.016, 0.017]], 0.0019), t([[0.005, 0.006, 0.031], [0.0055, 0.013, 0.025], [0.004, 0.016, 0.017]], 0.0019));
    g.add(t([[0, 0.004, -0.045], [0.004, 0.004, -0.018], [-0.03, 0.004, -0.008], [-0.05, 0.004, 0.045], [-0.008, 0.004, 0.064], [0.05, 0.004, 0.056], [0.088, 0.004, 0.062]], 0.0026), at(mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.016, 20).rotateX(Math.PI / 2), soft('#8fd0b0', 0.95)), 0, 0.0055, -0.043)); return { o: G(g), size: 0.2 };
  },
  simple: () => ({ o: at(faceMask(false), 0, 0, 0, 0.12), size: 0.225 }), nonrebreather: () => ({ o: at(faceMask(true), 0, 0, 0, 0.12), size: 0.31 }),
  oximeter() {
    const w = std('#eef1f1', { roughness: 0.35 }), b = std('#2f6fa8', { roughness: 0.5 }), scr = canvasTex(256, 160, (g, W, H) => { g.fillStyle = '#0c0f12'; g.fillRect(0, 0, W, H); g.fillStyle = '#ff5a48'; for (const [x, y] of [[36, 58], [84, 58], [150, 58], [198, 58]]) g.fillRect(x, y, 32, 9); g.fillStyle = '#58b8e0'; g.font = '700 26px Arial'; g.fillText('%SpO2', 36, 130); g.fillText('PR', 160, 130); });
    const top = G(mesh(box(0.034, 0.012, 0.06, 0.0055), w, 0, 0, 0), mesh(new THREE.PlaneGeometry(0.026, 0.026 * 160 / 256).rotateX(-Math.PI / 2), std('#ffffff', { map: scr, roughness: 0.15 }), 0, 0.0063, 0.004), mesh(box(0.012, 0.003, 0.006, 0.0014), b, 0, 0.0068, -0.02)), g = G(mesh(box(0.034, 0.012, 0.06, 0.0055), b, 0, 0.007, 0), at(top, 0, 0.026, 0.0, 0, 0.13), mesh(box(0.026, 0.009, 0.034, 0.004), std('#33383b', { roughness: 0.9 }), 0, 0.0155, 0.006));
    return { o: at(g, 0, 0, 0, 0.55), size: 0.09 };
  },
  cuff() {
    const navy = std('#26375c', { roughness: 0.95, normalMap: weave(), normalScale: new THREE.Vector2(0.6, 0.6) }), black = std('#1c1f21', { roughness: 0.55 }), chrome = std('#d6dadc', { metalness: 1, roughness: 0.22 });
    const label = canvasTex(512, 160, (g, W, H) => { g.fillStyle = '#26375c'; g.fillRect(0, 0, W, H); g.strokeStyle = g.fillStyle = '#e9ecf2'; g.lineWidth = 5; g.strokeRect(12, 12, W - 24, H - 24); g.font = '700 64px Arial'; g.fillText('ADULT', 40, 100); g.fillRect(320, 76, 150, 7); });
    const dial = canvasTex(256, 256, (g) => { g.fillStyle = '#f7f6f0'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.strokeStyle = '#17212a'; for (let i = 0; i < 31; i++) { const a = (-135 + i * 9) * Math.PI / 180; g.lineWidth = i % 2 ? 2 : 5; g.beginPath(); g.moveTo(Math.sin(a) * 108, -Math.cos(a) * 108); g.lineTo(Math.sin(a) * (i % 2 ? 95 : 84), -Math.cos(a) * (i % 2 ? 95 : 84)); g.stroke(); } g.rotate((-135 * Math.PI) / 180); g.fillStyle = '#b3261d'; g.beginPath(); g.moveTo(-6, 14); g.lineTo(6, 14); g.lineTo(0, -92); g.fill(); });
    const roll = G(mesh(pillow(0.15, 0.1, 0.03, 0.09, 2), navy), at(mesh(pillow(0.146, 0.097, 0.018, 0.08, 6), navy), 0.002, 0.018, 0, 0.02), at(new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.025).rotateX(-Math.PI / 2), std('#ffffff', { map: label, roughness: 0.9 })), -0.018, 0.0374, 0.006));
    const face = mesh(new THREE.CircleGeometry(0.0235, 48).rotateX(-Math.PI / 2), std('#ffffff', { map: dial, roughness: 0.3 }), 0, 0.0132, 0), gauge = at(G(mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.012, 48), black, 0, 0.006, 0), mesh(new THREE.TorusGeometry(0.0255, 0.0022, 12, 60).rotateX(Math.PI / 2), chrome, 0, 0.0128, 0), face), 0.045, 0, 0.082, 0.1), bulb = mesh(new THREE.SphereGeometry(0.0175, 32, 24), black, -0.062, 0.0165, 0.082); bulb.scale.set(1.7, 1, 1);
    return { o: at(G(at(roll, 0, 0, -0.03), gauge, bulb, mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.018, 20).rotateZ(Math.PI / 2), chrome, -0.026, 0.0165, 0.082), wire([[-0.018, 0.0165, 0.082], [0.002, 0.012, 0.07], [0.0, 0.012, 0.03], [0.004, 0.012, 0.0]], 0.0042, black), wire([[0.045, 0.006, 0.06], [0.044, 0.007, 0.04], [0.03, 0.01, 0.02], [0.028, 0.012, 0]], 0.0042, black)), 0, 0, 0, 0.18), size: 0.235 };
  },
  thermometer() {
    const w = std('#f1f3f2', { roughness: 0.32 }), b = std('#2d7f86', { roughness: 0.45 }), scr = canvasTex(256, 96, (g, W, H) => { g.fillStyle = '#b8c6b4'; g.fillRect(0, 0, W, H); g.fillStyle = '#1c2a20'; g.font = '700 62px Arial'; g.fillText('--.-  °C', 22, 70); });
    const g = G(mesh(box(0.088, 0.011, 0.02, 0.005), w, 0.018, 0.0058, 0), mesh(new THREE.CylinderGeometry(0.0022, 0.0052, 0.034, 24).rotateZ(Math.PI / 2), w, -0.042, 0.0058, 0), mesh(new THREE.CylinderGeometry(0.0018, 0.0021, 0.013, 20).rotateZ(Math.PI / 2), std('#cfd5d8', { metalness: 1, roughness: 0.2 }), -0.065, 0.0058, 0), mesh(new THREE.PlaneGeometry(0.03, 0.0112).rotateX(-Math.PI / 2), std('#ffffff', { map: scr, roughness: 0.15 }), 0.013, 0.0116, 0), mesh(box(0.011, 0.003, 0.009, 0.0014), b, 0.045, 0.0118, 0)); g.position.x = 0.004; return { o: at(G(g), 0, 0, 0, 0.6), size: 0.145 };
  },
};
window.V = { ids: Object.keys(ITEMS), async init() { await loadLibrary('assets/people/'); await loadPark('assets/park/', r); scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.62; },
  shot(id, px = 360) { const { o, size, low } = ITEMS[id](); scene.add(o); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), m = b.getCenter(new V3()); const d = size / 2 / Math.tan((cam.fov / 2) * Math.PI / 180) * 1.06; cam.position.set(m.x, m.y + d * (low ? 0.42 : 0.8), m.z + d * (low ? 0.91 : 0.6)); cam.lookAt(m); const s = key.shadow.camera; s.left = s.bottom = -size; s.right = s.top = size; s.near = 0.1; s.far = 8; s.updateProjectionMatrix(); r.setPixelRatio(1); r.setSize(px, px, false); r.setClearColor(0, 0); r.render(scene, cam); const u = c.toDataURL('image/webp', 0.86); scene.remove(o); return u; } };
window.ready = 1;
