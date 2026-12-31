// Product pictures for the bag (not shipped): VIEW=items node build.js, then tools/pictures.mjs saves them to assets/ui/.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadPark, jacket, bottle, boards, aedUnit, std, mesh, box, canvasTex } from './park.js';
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
const spiral = (r0, r1, turns, tail) => { const a = []; for (let i = 0; i <= turns * 40; i++) { const t = i / 40, q = r0 + ((r1 - r0) * t) / turns, th = -t * Math.PI * 2 - Math.PI / 2 + turns * Math.PI * 2; a.push([Math.cos(th) * q, Math.sin(th) * q + r1]); } for (let i = 1; i <= 24; i++) a.push([-(tail * i) / 24, 0.0016 + 0.002 * Math.sin(i / 3.2) ** 2]); return a; };

const ITEMS = {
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
};
window.V = { ids: Object.keys(ITEMS), async init() { await loadLibrary('assets/people/'); await loadPark('assets/park/', r); scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.62; },
  shot(id, px = 360) { const { o, size } = ITEMS[id](); scene.add(o); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), m = b.getCenter(new V3()); const d = size / 2 / Math.tan((cam.fov / 2) * Math.PI / 180) * 1.06; cam.position.set(m.x, m.y + d * 0.8, m.z + d * 0.6); cam.lookAt(m); const s = key.shadow.camera; s.left = s.bottom = -size; s.right = s.top = size; s.near = 0.1; s.far = 8; s.updateProjectionMatrix(); r.setPixelRatio(1); r.setSize(px, px, false); r.setClearColor(0, 0); r.render(scene, cam); const u = c.toDataURL('image/webp', 0.86); scene.remove(o); return u; } };
window.ready = 1;
