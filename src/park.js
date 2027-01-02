// The park: photographed sky and light, scanned paving, grass, trees and street furniture, plus the props.
// Drop-in for world.js, except that loadPark() must finish before buildWorld() is called.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const box = (w, h, d, r = 0.01) => new RoundedBoxGeometry(w, h, d, 2, r);
const V3 = THREE.Vector3;

/* ---------- loading ---------- */
const COLOR = ['pave_color.jpg', 'grass_color.jpg', 'leaf.webp', 'shrub.webp', 'tuft0.webp', 'tuft1.webp', 'tuft2.webp', 'tuft3.webp', 'bark_color.jpg', 'timber_color.jpg', 'lamp_color.jpg', 'wood_color.jpg', 'brick_color.jpg', 'sky.jpg'];
const DATA = ['pave_normal.jpg', 'pave_arm.jpg', 'grass_normal.jpg', 'bark_normal.jpg', 'timber_normal.jpg', 'lamp_normal.jpg', 'weave_normal.jpg', 'twill_normal.jpg'];
let T = null, GEO = null, INFO = null, ENV = null;

/** Fetch every park file from `base` (such as 'assets/park/'). onProgress gets 0 to 1. */
export async function loadPark(base, renderer, onProgress = () => {}) {
  const total = COLOR.length + DATA.length + 3; let done = 0;
  const step = (p) => p.then((v) => { onProgress(++done / total); return v; });
  const file = async (f, as) => { const r = await fetch(base + f); if (!r.ok) throw new Error(`Could not load ${f} (${r.status})`); return r[as](); };
  const image = (f) => new Promise((ok, no) => new THREE.TextureLoader().load(base + f, ok, undefined, () => no(new Error(`Could not load ${f}`))));
  const tex = {}, aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const [glb, hdr, info] = await Promise.all([
    step(file('park.glb', 'arrayBuffer')), step(file('light.hdr', 'arrayBuffer')), step(file('sky.json', 'json')),
    ...[...COLOR, ...DATA].map((f) => step(image(f).then((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (COLOR.includes(f)) t.colorSpace = THREE.SRGBColorSpace;
      if (/leaf|shrub|tuft/.test(f)) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; if (/leaf|shrub/.test(f)) t.flipY = false; }
      if (/bark|timber|lamp/.test(f)) t.flipY = false;
      tex[f.split('.')[0]] = t;
    }))),
  ]);
  const gltf = await new GLTFLoader().parseAsync(glb, ''); GEO = {};
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => { if (o.isMesh) { let n = o; while (n.parent !== gltf.scene) n = n.parent; (GEO[n.name] ??= {})[o.material.name] = o.geometry; } });
  const h = new HDRLoader().parse(hdr), eq = new THREE.DataTexture(h.data, h.width, h.height, THREE.RGBAFormat, h.type);
  eq.mapping = THREE.EquirectangularReflectionMapping; eq.minFilter = eq.magFilter = THREE.LinearFilter; eq.flipY = true; eq.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer); ENV = pm.fromEquirectangular(eq).texture; pm.dispose(); eq.dispose();
  T = tex; INFO = info;
  // Neutral tone mapping keeps hues true, which matters for reading skin colour.
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.92;
}

/* ---------- materials ---------- */
const wind = { value: 0 };
/** What hangs right in front of your face fades away, so that walking through a low crown doesn't blind you. */
const CLOSE = '{ float near = length(vViewPosition), above = -dot(vViewPosition, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); if (near < 2.4 && above > -0.7 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > smoothstep(1.1, 2.4, near)) discard; }'; // not the grass at your feet
export function fadeClose(m) { const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n' + CLOSE); }; m.customProgramCacheKey = () => key + 'close'; return m; }
// The blend settings leave the canvas itself opaque, or the page would show through at leaf edges.
function foliage(map, o = {}, sway = 0.03, dull = sway > 0.05) { // dull: no pale sheen from the sky on tree crowns seen from far off
  const m = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.42, roughness: 0.9, envMapIntensity: 1.15, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...o });
  m.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind;
    s.vertexShader = 'uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 w = position; float k = ${sway.toFixed(3)} * ${sway > 0.05 ? 'smoothstep(2.0, 12.0, w.y)' : 'uv.y'};
        transformed.x += k * (sin(uWind * 1.3 + w.x * 0.7 + w.z) + 0.4 * sin(uWind * 3.1 + w.z * 2.0)); transformed.z += k * 0.7 * sin(uWind * 1.1 + w.z * 0.8); }`);
    // Leaf normals describe the whole crown, so they must not flip on the back of a card.
    // Small far-off leaves average out to half-transparent, so alpha is raised with distance to keep crowns full.
    s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `
      { vec2 px = vMapUv * vec2(textureSize(map, 0)); float d = max(dot(dFdx(px), dFdx(px)), dot(dFdy(px), dFdy(px))), lod = max(0.0, 0.5 * log2(d));
        ${CLOSE}
        diffuseColor.a *= 1.0 + lod * 0.2; diffuseColor.a = (diffuseColor.a - alphaTest) / max(fwidth(diffuseColor.a), 1e-4) + 0.5; if (diffuseColor.a < 0.3) discard; }`)
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
    if (dull) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= 0.3; material.specularF90 = 0.04;');
  };
  m.customProgramCacheKey = () => 'foliage' + sway + dull;
  return m;
}
function canvasTex(w, h, draw, color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Texture coordinates in metres, chosen by the way each face points. */
function metres(g, k = 1, rot = false) {
  if (g.index) g = g.toNonIndexed();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    const a = [0, 0, 0]; for (let j = 0; j < 3; j++) { a[0] += Math.abs(n.getX(i + j)); a[1] += Math.abs(n.getY(i + j)); a[2] += Math.abs(n.getZ(i + j)); }
    const ax = a.indexOf(Math.max(...a));
    for (let j = i; j < i + 3; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), u = ax === 0 ? z : x, v = ax === 1 ? z : y; uv[j * 2] = (rot ? v : u) * k; uv[j * 2 + 1] = (rot ? u : v) * k; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
const cloth = (color, o = {}) => std(color, { normalMap: T.weave_normal, normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.8, ...o });
const plastic = (color, o = {}) => std(color, { roughness: 0.42, ...o });
const fabricBox = (w, h, d, r, m, x, y, z) => mesh(metres(box(w, h, d, r), 9), m, x, y, z);

/* ---------- the place ---------- */
function flat(shape, y, material, k = 0.5) {
  const g = shape.rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv;
  return { g, at(x, z) { for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + x) * k, -(p.getZ(i) + z) * k); const o = new THREE.Mesh(g, material); o.position.set(x, y, z); o.receiveShadow = true; return o; } };
}
function skyDome() {
  const N = 64, M = 28, cut = 104 / 180, pos = [], uv = [], idx = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
    const u = i / N, v = (j / M) * cut, a = (u - 0.5) * 2 * Math.PI, e = (0.5 - v) * Math.PI;
    pos.push(Math.cos(a) * Math.cos(e) * 200, Math.sin(e) * 200, Math.sin(a) * Math.cos(e) * 200); uv.push(u, 1 - v / cut);
    if (i < N && j < M) { const q = j * (N + 1) + i; idx.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const t = T.sky; t.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false }));
  m.renderOrder = -10; m.frustumCulled = false; m.onBeforeRender = (r, s, c) => { m.position.set(c.position.x, c.position.y, c.position.z); m.updateMatrixWorld(); };
  return m;
}
function model(name, mats) { const g = new THREE.Group(); for (const [k, geo] of Object.entries(GEO[name])) if (mats[k]) { const m = new THREE.Mesh(geo, mats[k]); m.receiveShadow = true; g.add(m); } return g; }

export function buildWorld(scene, { quality = 'high' } = {}) {
  if (!T) throw new Error('loadPark() must finish before buildWorld()');
  const low = quality === 'low';
  seed = 7;
  scene.environment = ENV; scene.environmentIntensity = 1.35; scene.fog = null;
  scene.add(skyDome());
  const dir = new V3(...INFO.sun), sun = new THREE.DirectionalLight('#fff6ea', 3.4);
  sun.position.copy(dir).multiplyScalar(13); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 26 });
  sun.shadow.mapSize.setScalar(low ? 1024 : 2048); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  scene.add(sun);

  /* lawn, fading into the photographed one */
  const lawn = std('#ffffff', { map: T.grass_color, normalMap: low ? null : T.grass_normal, roughness: 1, envMapIntensity: 0.9, transparent: true });
  lawn.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec2 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = position.xz;');
    s.fragmentShader = `varying vec2 vW;
      float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y); }
      ` + s.fragmentShader.replace('#include <map_fragment>', `
      { vec3 a = texture2D(map, vMapUv).rgb, b = texture2D(map, vMapUv * 0.37 + vec2(0.31, 0.17)).rgb;
        float n = gn(vW * 0.35) * 0.6 + gn(vW * 1.1) * 0.4, r = length(vW);
        vec3 c = mix(a, b, 0.25 + 0.4 * smoothstep(0.35, 0.65, n)) * (0.82 + 0.36 * n);
        c = mix(c * vec3(0.92, 1.02, 0.84), c * vec3(1.26, 1.14, 0.86), smoothstep(0.45, 0.85, gn(vW * 0.16 + 7.0)));
        c = mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))) * vec3(1.06, 1.0, 0.72), c, 0.62); diffuseColor.rgb *= c * 1.32; diffuseColor.a = 1.0 - smoothstep(24.0, 52.0, r); }`);
  };
  const ground = flat(new THREE.CircleGeometry(56, 72), -0.03, lawn, 0.62).at(0, 0); ground.renderOrder = -5; scene.add(ground);

  /* paving */
  const pave = std(new THREE.Color(1.75, 1.78, 1.84), { map: T.pave_color, normalMap: T.pave_normal, roughnessMap: T.pave_arm, aoMap: low ? null : T.pave_arm, roughness: 1, metalness: 0, envMapIntensity: 0.95 });
  pave.normalScale.set(0.9, 0.9);
  scene.add(flat(new THREE.CircleGeometry(5.6, 80), 0, pave).at(0, 0), flat(new THREE.PlaneGeometry(3, 35.6, 1, 1), -0.004, pave).at(0, -22.9));
  const grit = canvasTex(256, 256, (g, s) => { g.fillStyle = '#a9a69f'; g.fillRect(0, 0, s, s); for (let i = 0; i < 9000; i++) { const l = 120 + rnd() * 90; g.fillStyle = `rgba(${l},${l},${l * 0.96},.35)`; g.fillRect(rnd() * s, rnd() * s, 1 + rnd() * 2, 1 + rnd() * 2); } });
  grit.wrapS = grit.wrapT = THREE.RepeatWrapping;
  const stone = std('#d8d5cc', { map: grit, bumpMap: grit, bumpScale: 0.6, roughness: 0.92 }), gap = 0.285, blocks = 58, arc = (Math.PI * 2 - gap * 2) / blocks;
  const kerbG = metres(new RoundedBoxGeometry(5.7 * arc - 0.012, 0.16, 0.13, 1, 0.01), 2.5), kerb = new THREE.InstancedMesh(kerbG, stone, blocks + 70), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0), one = new V3(1, 1, 1);
  for (let i = 0; i < blocks; i++) { const a = -Math.PI / 2 + gap + arc * (i + 0.5); q.setFromAxisAngle(up, -a + Math.PI / 2 + (rnd() - 0.5) * 0.008); kerb.setMatrixAt(i, M.compose(new V3(Math.cos(a) * 5.67, -0.035 + rnd() * 0.004, Math.sin(a) * 5.67), q, one)); }
  for (let i = 0; i < 70; i++) { q.setFromAxisAngle(up, Math.PI / 2); kerb.setMatrixAt(blocks + i, M.compose(new V3(i % 2 ? 1.56 : -1.56, -0.05, -5.75 - Math.floor(i / 2) * 0.99), q, new V3(1.72, 1, 0.8))); }
  kerb.receiveShadow = true; kerb.castShadow = true; scene.add(kerb);

  /* rough grass at the edges */
  const card = new THREE.BufferGeometry(), cp = [], cu = [], cn = [], ci = [];
  for (let k = 0; k < 2; k++) { const a = k * 1.57 + 0.3, x = Math.cos(a) / 2, z = Math.sin(a) / 2, o = k * 4; cp.push(-x, 0, -z, x, 0, z, x, 1, z, -x, 1, -z); cu.push(0, 0, 1, 0, 1, 1, 0, 1); for (let j = 0; j < 4; j++) cn.push(0, 1, 0); ci.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  card.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); card.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2)); card.setAttribute('normal', new THREE.Float32BufferAttribute(cn, 3)); card.setIndex(ci);
  const per = low ? 600 : 2600, col = new THREE.Color();
  for (let k = 0; k < 4; k++) {
    const im = new THREE.InstancedMesh(card, foliage(T['tuft' + k], { alphaTest: 0.35 }, 0.02), per);
    for (let i = 0; i < per; i++) {
      let x, z; if (i % 6 === 0) { x = (rnd() < 0.5 ? -1 : 1) * (1.66 + rnd() ** 2.4 * 1.8); z = -6 - rnd() * 24; } else do { const a = rnd() * 6.283, r = 5.76 + rnd() ** 2.4 * 7; x = Math.cos(a) * r; z = Math.sin(a) * r; } while (Math.abs(x) < 1.66 && z < 0);
      const far = Math.min(1, (Math.hypot(x, z) - 5.7) / 6), h = (0.05 + rnd() * rnd() * 0.085) * (z < -7 ? 0.8 : 1 - far * 0.55), w = h * (2 + rnd()); q.setFromAxisAngle(up, rnd() * 6.283);
      im.setMatrixAt(i, M.compose(new V3(x, -0.035 - h * 0.2, z), q, new V3(w, h, w))); im.setColorAt(i, col.setRGB(1.9 + rnd() * 0.7, 2.0 + rnd() * 0.5, 1.15 + rnd() * 0.35));
    }
    im.receiveShadow = true; scene.add(im);
  }

  /* trees and shrubs */
  const bark = std('#ffffff', { map: T.bark_color, normalMap: T.bark_normal, roughness: 0.95 });
  const tree = { leaf: foliage(T.leaf, { color: new THREE.Color(0.62, 0.72, 0.5) }, 0.12), branch: std('#6d6152', { roughness: 1 }), trunk: bark };
  const bush = { shrubLeaf: foliage(T.shrub, { color: new THREE.Color(0.75, 0.88, 0.62) }, 0.012), shrubStem: std('#5e4c3a', { roughness: 1 }) };
  const shade = canvasTex(256, 256, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 6, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(12,18,8,.85)'); r.addColorStop(0.55, 'rgba(12,18,8,.6)'); r.addColorStop(1, 'rgba(12,18,8,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.5})`; g.beginPath(); g.ellipse(rnd() * s, rnd() * s, 2 + rnd() * 7, 2 + rnd() * 5, rnd() * 3, 0, 7); g.fill(); } });
  const shadeM = new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const shadow = (x, z, r, lift) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), shadeM); const k = lift / dir.y; o.position.set(x - dir.x * k, -0.022, z - dir.z * k); o.scale.set(r, 1, r); o.rotation.y = rnd() * 6; o.renderOrder = -4; scene.add(o); };
  const trees = [[-10.5, -11, 0.46], [10.8, -13, 0.5], [-16.5, 3.5, 0.44], [17, 1, 0.48], [-7, 17, 0.45]];
  for (const [x, z, k] of low ? trees.slice(0, 2) : trees) { const o = model('tree', tree); o.position.set(x, -0.06, z); o.scale.setScalar(k); o.rotation.y = rnd() * 6; scene.add(o); shadow(x, z, 10 * k, 9 * k * 0.6); }
  for (const [n, x, z, k] of [['shrubA', -3.6, -38.6, 0.95], ['shrubB', 5, -38.8, 1.1], ['shrubA', 6.6, -39, 0.9], ['shrubB', -7.6, 4.6, 0.8], ['shrubA', 9.6, 7.6, 1], ['shrubA', -9, -6.2, 0.9]].slice(0, low ? 3 : 6)) { const o = model(n, bush); o.position.set(x, -0.05, z); o.scale.setScalar(k); o.rotation.y = rnd() * 6; scene.add(o); shadow(x, z, 1.1 * k, 0.7); }

  /* bench and lamps */
  const iron = std('#26292a', { roughness: 0.46, metalness: 0.75 });
  const bench = model('bench', { benchMetal: iron, benchWood: std('#e6d2bd', { map: T.timber_color, normalMap: T.timber_normal, roughness: 0.62 }) });
  bench.traverse((o) => (o.castShadow = true)); bench.position.set(-2.9, 0, -2.6); bench.rotation.y = 0.75; scene.add(bench);
  const lm = { lampMetal: std('#8d9290', { map: T.lamp_color, normalMap: T.lamp_normal, roughness: 0.42, metalness: 0.5 }), lampGlass: new THREE.MeshPhysicalMaterial({ color: '#eef4f2', transparent: true, opacity: 0.22, roughness: 0.05, side: THREE.DoubleSide }), lampBulb: std('#fff6e0') };
  for (const [x, z, s] of [[3.9, -3.5, true], [-2.2, -17, false], [2.2, -29, false]]) { const o = model('lamp', lm); o.position.set(x, 0, z); if (s) o.children.forEach((c) => (c.castShadow = c.material !== lm.lampGlass)); scene.add(o); }

  scene.add(hall(low));
  return { tick(t) { wind.value = t; }, sun };
}

function hall() {
  const g = new THREE.Group(), brick = std('#f3ece4', { map: T.brick_color, roughness: 0.93 }), white = std('#e9e8e2', { roughness: 0.6 }), glass = new THREE.MeshStandardMaterial({ color: '#1f2b30', roughness: 0.06, metalness: 0.85, envMapIntensity: 1.6 }), roof = std('#4b4f54', { roughness: 0.75, metalness: 0.2 });
  const add = (...a) => { const o = mesh(...a); o.castShadow = false; g.add(o); return o; };
  add(metres(new THREE.BoxGeometry(14, 3.1, 7), 0.55), brick, 0, 1.55, 0); add(new THREE.BoxGeometry(14.06, 0.35, 7.06), std('#8b877e'), 0, 0.17, 0);
  const s = new THREE.Shape([new THREE.Vector2(-4.1, 0), new THREE.Vector2(4.1, 0), new THREE.Vector2(0, 2.1)]), r = new THREE.ExtrudeGeometry(s, { depth: 15, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-7.5, 3.1, 0);
  const lines = canvasTex(64, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#9a9a9a'; c.fillRect(0, 0, 5, 64); }); lines.wrapS = lines.wrapT = THREE.RepeatWrapping; roof.map = lines; add(metres(r, 2.4), roof, 0, 0, 0);
  add(new THREE.BoxGeometry(15.1, 0.2, 0.1), white, 0, 3.12, 4.12);
  for (const x of [-5.4, -3.2, 3.2, 5.4]) { add(new THREE.BoxGeometry(1.5, 1.5, 0.1), white, x, 1.75, 3.5); for (const d of [-0.34, 0.34]) add(new THREE.BoxGeometry(0.6, 1.34, 0.1), glass, x + d, 1.75, 3.53); add(new THREE.BoxGeometry(1.7, 0.09, 0.25), std('#b9b5aa'), x, 0.96, 3.58); }
  add(new THREE.BoxGeometry(2.3, 2.45, 0.12), white, -1, 1.22, 3.5); for (const d of [-0.52, 0.52]) { add(new THREE.BoxGeometry(0.9, 2.15, 0.1), glass, -1 + d, 1.14, 3.54); add(new THREE.BoxGeometry(0.04, 0.5, 0.06), std('#c9ccca', { metalness: 0.9, roughness: 0.3 }), -1 + d * 0.22, 1.1, 3.63); }
  add(new THREE.BoxGeometry(3.4, 0.14, 1.5), white, -1, 2.72, 4.2); for (const d of [-1.55, 1.55]) add(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 10), white, -1 + d, 1.35, 4.8);
  const sign = canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#24473b'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4f2ea'; c.font = '600 56px Archivo, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Community Hall', w / 2, h / 2 + 3); });
  add(new THREE.PlaneGeometry(2.9, 0.54), std('#ffffff', { map: sign, roughness: 0.6 }), -1, 2.98, 4.97);
  const aed = canvasTex(128, 160, (c, w, h) => { c.fillStyle = '#0d7a43'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '700 48px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('AED', w / 2, 144); c.beginPath(); c.moveTo(64, 92); c.bezierCurveTo(10, 55, 24, 14, 64, 38); c.bezierCurveTo(104, 14, 118, 55, 64, 92); c.fill(); });
  add(new THREE.PlaneGeometry(0.42, 0.52), std('#ffffff', { map: aed, roughness: 0.5 }), 0.85, 1.85, 3.57);
  g.position.set(1, -0.05, -44); return g;
}

/* ---------- props ---------- */
const loop = (w, d, r, y) => { const s = new THREE.Shape(), x = w / 2, z = d / 2; s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r); s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z); s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z); return s.getSpacedPoints(56).map((p) => new V3(p.x, y, p.y)); };
/** A soft-sided shell: rounded corners seen from above, small rolled edges, slightly bulging sides. */
function shell(w, h, d, r, roll, bulge = 0.006) {
  const s = new THREE.Shape(loop(w - roll * 2, d - roll * 2, Math.max(0.004, r - roll), 0).map((p) => new THREE.Vector2(p.x, p.z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: h - roll * 2, steps: 3, bevelEnabled: true, bevelThickness: roll, bevelSize: roll, bevelSegments: 3 }).rotateX(Math.PI / 2).translate(0, h / 2 - roll, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / (h / 2), k = bulge * (1 - t * t), x = p.getX(i), z = p.getZ(i), a = Math.sin((x / w) * 23 + t * 5) * 0.0007 + Math.sin((z / d) * 19 - t * 7) * 0.0007; p.setX(i, x + (x / (w / 2)) * (k + a)); p.setZ(i, z + (z / (d / 2)) * (k + a)); }
  g.computeVertexNormals(); return toCreaseless(metres(g, 9));
}
/** Smooth shading across faces that share a place, after metres() has split them. */
function toCreaseless(g) {
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), key = (i) => `${Math.round(p.getX(i) * 5e3)},${Math.round(p.getY(i) * 5e3)},${Math.round(p.getZ(i) * 5e3)}`; g.computeVertexNormals();
  for (let i = 0; i < p.count; i++) { const k = key(i), v = m.get(k) ?? [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); m.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = m.get(key(i)), l = Math.hypot(...v) || 1; n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); }
  return g;
}
const tube = (pts, r, m, closed = false, n = 64) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), n, r, 6, closed), m);
/** A zip: tape, two rows of teeth and a pull. */
function zip(pts, closed, m = std('#1b1d1c', { roughness: 0.6 })) {
  const g = new THREE.Group(), c = new THREE.CatmullRomCurve3(pts, closed), L = c.getLength(), n = Math.floor(L / 0.0065), t = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0024, 0.0034, 0.0046), std('#3a3d3c', { metalness: 0.5, roughness: 0.4 }), n), o = new THREE.Object3D();
  g.add(tube(pts, 0.0042, m, closed, 72));
  for (let i = 0; i < n; i++) { const u = i / n, p = c.getPointAt(u), d = c.getTangentAt(u); o.position.copy(p); const out = new V3(d.z, 0, -d.x).normalize(); o.position.addScaledVector(out, -0.0034); o.lookAt(p.clone().add(out)); o.updateMatrix(); t.setMatrixAt(i, o.matrix); }
  g.add(t); const p = c.getPointAt(0.27), d = c.getTangentAt(0.27), out = new V3(d.z, 0, -d.x).normalize().multiplyScalar(-1), pull = mesh(box(0.008, 0.03, 0.003, 0.0012), std('#b9bcbb', { metalness: 0.9, roughness: 0.3 })); pull.position.copy(p).addScaledVector(out, 0.007); pull.position.y -= 0.014; pull.rotation.y = Math.atan2(out.x, out.z); g.add(pull); return g;
}
const crossTex = (bg) => canvasTex(128, 128, (g, s) => { g.fillStyle = bg; g.fillRect(0, 0, s, s); g.fillStyle = '#f6f5ef'; g.beginPath(); g.roundRect(48, 18, 32, 92, 3); g.roundRect(18, 48, 92, 32, 3); g.fill(); g.setLineDash([4, 3]); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; g.strokeRect(5, 5, s - 10, s - 10); });

/** Join the still parts of something carried by what they're made of, so that it's a handful of things to draw, and let only its bigger parts throw a shadow. keep: parts that move or light up, left as they are. */
function tidy(g, keep = []) {
  const bins = new Map(), inv = new THREE.Matrix4(); g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert(); const skip = new Set(); keep.forEach((k) => k.traverse((o) => skip.add(o)));
  g.traverse((o) => { if (!o.isMesh || skip.has(o)) return; if (o.isInstancedMesh) { o.castShadow = false; return; } const a = o.geometry.attributes, key = o.material.uuid + !!a.uv; if (!bins.has(key)) bins.set(key, []); bins.get(key).push(o); });
  for (const list of bins.values()) { const big = list.some((o) => { o.geometry.computeBoundingSphere(); return o.geometry.boundingSphere.radius > 0.07; }); if (list.length < 2) { list[0].castShadow = big; continue; }
    const q = list.map((o) => { const x = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(x.attributes)) if (!/^(position|normal|uv)$/.test(k)) x.deleteAttribute(k); return x.applyMatrix4(o.matrixWorld).applyMatrix4(inv); }), m = new THREE.Mesh(mergeGeometries(q), list[0].material); m.castShadow = big; m.receiveShadow = true; q.forEach((x) => x.dispose()); list.forEach((o) => { o.geometry.dispose(); o.removeFromParent(); }); g.add(m); }
  for (const k of keep) if (k.children.length > 2) tidy(k); return g;
}
export function firstAidBag() {
  const g = new THREE.Group(), nylon = cloth('#17633a'), web = cloth('#1c211f', { roughness: 0.75 }), pipe = std('#10241a', { roughness: 0.7 }), shine = std('#d9ddd6', { roughness: 0.28, metalness: 0.35 }), buckle = plastic('#161918');
  g.add(mesh(shell(0.42, 0.194, 0.25, 0.04, 0.01), nylon, 0, 0.099, 0));
  g.add(tube(loop(0.413, 0.243, 0.038, 0.009), 0.0035, pipe, true), tube(loop(0.413, 0.243, 0.038, 0.176), 0.0028, pipe, true), zip(loop(0.418, 0.248, 0.039, 0.1885), true));
  // front pocket
  g.add(fabricBox(0.27, 0.105, 0.045, 0.018, nylon, 0, 0.074, 0.137), zip([new V3(-0.118, 0.118, 0.156), new V3(0, 0.1195, 0.1585), new V3(0.118, 0.118, 0.156)], false), mesh(box(0.27, 0.012, 0.004, 0.001), shine, 0, 0.045, 0.1595));
  for (const x of [-0.165, 0.165]) { g.add(fabricBox(0.032, 0.196, 0.268, 0.004, web, x, 0.099, 0), mesh(box(0.042, 0.026, 0.012, 0.003), buckle, x, 0.142, 0.1365), mesh(box(0.034, 0.05, 0.004, 0.001), web, x, 0.108, 0.136)); }
  for (const s of [-1, 1]) { g.add(fabricBox(0.03, 0.11, 0.16, 0.012, nylon, s * 0.218, 0.075, 0), mesh(new THREE.TorusGeometry(0.014, 0.0028, 8, 20), std('#9a9e9c', { metalness: 0.9, roughness: 0.3 }), s * 0.216, 0.166, 0)); }
  const strap = []; for (let i = 0; i <= 14; i++) { const t = i / 14; strap.push(new V3(-0.216 + 0.432 * t, 0.158 - Math.sin(t * Math.PI) * 0.13 + 0.012 * Math.sin(t * 17), -0.1 - Math.sin(t * Math.PI) * 0.075)); }
  const sg = tube(strap, 0.0105, web); sg.geometry.scale(1, 1, 1); g.add(sg);
  // contents, seen when the lid is open
  g.add(mesh(new THREE.BoxGeometry(0.375, 0.004, 0.205), std('#20302a'), 0, 0.197, 0));
  const roll = cloth('#f2efe6', { roughness: 0.95 }), wrapM = std('#e9efee', { roughness: 0.35 }), blue = std('#3a6fa8', { roughness: 0.4 });
  for (let i = 0; i < 4; i++) { const r = mesh(new THREE.CylinderGeometry(0.0215, 0.0215, 0.035, 22), roll, -0.15 + i * 0.05, 0.216, -0.062); r.add(mesh(new THREE.CylinderGeometry(0.0225, 0.0225, 0.018, 22), blue)); g.add(r); }
  for (let i = 0; i < 6; i++) { const p = mesh(box(0.062, 0.006, 0.062, 0.002), i % 3 ? wrapM : std('#cfd9e2', { roughness: 0.4 }), -0.14 + (i % 3) * 0.068, 0.203 + Math.floor(i / 3) * 0.006, 0.05); p.rotation.y = rnd() * 0.3 - 0.15; g.add(p); }
  const sam = mesh(new THREE.CylinderGeometry(0.0195, 0.0195, 0.1, 24).rotateX(Math.PI / 2), std('#d8692a', { roughness: 0.85 }), 0.105, 0.2185, 0.04); g.add(sam);
  g.add(mesh(box(0.012, 0.008, 0.15, 0.003), std('#c3c7c8', { metalness: 0.95, roughness: 0.25 }), 0.162, 0.208, 0.0), mesh(new THREE.TorusGeometry(0.015, 0.0045, 8, 20).rotateX(Math.PI / 2), plastic('#111'), 0.153, 0.208, 0.085));
  const lid = new THREE.Group(); lid.position.set(0, 0.19, -0.125);
  lid.add(mesh(shell(0.42, 0.05, 0.25, 0.04, 0.013, 0.002), nylon, 0, 0.026, 0.125), tube(loop(0.4135, 0.2435, 0.037, 0.0462).map((p) => p.add(new V3(0, 0, 0.125))), 0.003, pipe, true), mesh(new THREE.PlaneGeometry(0.1, 0.1).rotateX(-Math.PI / 2), std('#ffffff', { map: crossTex('#17633a'), roughness: 0.6 }), 0, 0.0518, 0.125));
  for (const x of [-0.165, 0.165]) lid.add(fabricBox(0.032, 0.052, 0.257, 0.008, web, x, 0.0275, 0.125));
  lid.add(tube([new V3(-0.075, 0.05, 0.175), new V3(-0.06, 0.066, 0.182), new V3(0, 0.074, 0.187), new V3(0.06, 0.066, 0.182), new V3(0.075, 0.05, 0.175)], 0.0085, web, false, 30));
  const mz = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.18).rotateX(Math.PI / 2), cloth('#263a31', { side: THREE.DoubleSide })); mz.position.set(0, -0.0005, 0.125); lid.add(mz);
  g.add(lid); g.userData.lid = lid; return tidy(g, [lid]);
}

export function aedUnit() {
  const g = new THREE.Group(), yellow = plastic('#e3b912', { roughness: 0.38 }), rubber = std('#23272a', { roughness: 0.8, normalMap: T.weave_normal, normalScale: new THREE.Vector2(0.25, 0.25) });
  g.add(mesh(box(0.262, 0.07, 0.222, 0.026), yellow, 0, 0.049, 0), mesh(metres(box(0.274, 0.034, 0.234, 0.016), 8), rubber, 0, 0.022, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.074, 20), rubber, x * 0.112, 0.047, z * 0.092));
  g.add(mesh(box(0.2, 0.008, 0.178, 0.003), std('#2b3033', { roughness: 0.5 }), 0, 0.0845, 0));
  const lcd = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#0b1613'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8df0ab'; c.lineWidth = 5; c.beginPath(); c.moveTo(8, 78); [[60, 78], [72, 60], [84, 78], [104, 78], [114, 18], [126, 112], [138, 78], [170, 78], [186, 62], [202, 78], [248, 78]].forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); });
  const screen = mesh(box(0.1, 0.006, 0.05, 0.002), std('#0d1512', { roughness: 0.12, emissive: '#ffffff', emissiveMap: lcd, emissiveIntensity: 0 }), -0.036, 0.089, -0.052);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(0.094, 0.046).rotateX(-Math.PI / 2), screen.material); top.position.y = 0.0034; screen.add(top);
  const bolt = canvasTex(64, 64, (c) => { c.fillStyle = '#ff5a1f'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#fff'; c.beginPath(); [[36, 8], [18, 36], [31, 36], [26, 57], [47, 27], [34, 27]].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill(); });
  const btn = mesh(new THREE.CylinderGeometry(0.019, 0.0205, 0.01, 32), new THREE.MeshStandardMaterial({ map: bolt, emissive: '#ff4a12', emissiveIntensity: 0, roughness: 0.35 }), 0.052, 0.0915, 0.045);
  g.add(screen, btn, mesh(new THREE.TorusGeometry(0.0235, 0.003, 10, 36).rotateX(Math.PI / 2), std('#c9cdcb', { metalness: 0.8, roughness: 0.3 }), 0.052, 0.0885, 0.045), mesh(new THREE.CylinderGeometry(0.0125, 0.0135, 0.008, 28), plastic('#1d9a4d'), -0.066, 0.091, 0.045));
  const holes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0021, 0.0021, 0.002, 8), std('#0a0b0b'), 25), M = new THREE.Matrix4(); for (let i = 0; i < 25; i++) holes.setMatrixAt(i, M.makeTranslation(0.044 + (i % 5) * 0.0075, 0.0888, -0.067 + Math.floor(i / 5) * 0.0075)); g.add(holes);
  const lab = canvasTex(256, 96, (c, w, h) => { c.fillStyle = '#f3f3ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#0d7a43'; c.fillRect(0, 0, 84, h); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(42, 78); c.bezierCurveTo(-4, 46, 12, 10, 42, 32); c.bezierCurveTo(72, 10, 88, 46, 42, 78); c.fill(); c.fillStyle = '#16211c'; c.font = '700 64px Arial, sans-serif'; c.textBaseline = 'middle'; c.fillText('AED', 104, 52); });
  g.add(mesh(new THREE.PlaneGeometry(0.105, 0.039), std('#ffffff', { map: lab, roughness: 0.45 }), 0, 0.053, 0.1115));
  g.add(tube([new V3(-0.062, 0.062, -0.106), new V3(-0.058, 0.07, -0.142), new V3(0, 0.073, -0.153), new V3(0.058, 0.07, -0.142), new V3(0.062, 0.062, -0.106)], 0.0095, rubber, false, 40));
  g.userData = { screen, btn }; return tidy(g, [screen, btn]);
}

export function jacket() {
  const g = new THREE.Group(), m = std('#8a4f3a', { normalMap: T.twill_normal, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.92, side: THREE.DoubleSide }), dark = std('#6f3e2e', { normalMap: T.twill_normal, roughness: 0.95 });
  const slab = (w, h, d, y, s, mat) => {
    const b = new THREE.BoxGeometry(w, h, d, 22, 2, 16), p = b.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i) / (w / 2), yy = p.getY(i) / (h / 2), z = p.getZ(i) / (d / 2); const e = Math.max(0, 1 - Math.pow(Math.max(Math.abs(x), Math.abs(z)), 7)), top = 0.35 + 0.65 * Math.sqrt(e);
      const wr = Math.sin(x * 5 + z * 9 + s) * 0.35 + Math.sin(x * 13 - z * 5 + s * 2.3) * 0.22 + Math.sin(z * 19 + x * 3 + s) * 0.13, k = 1 - 0.05 * yy * yy + 0.022 * Math.sin(z * 11 + s) * Math.abs(x) + 0.02 * Math.sin(x * 12 + s) * Math.abs(z);
      p.setXYZ(i, x * k * (w / 2), yy * (h / 2) * top + wr * h * 0.1 * (yy > 0 ? 1 : 0.15), z * k * (d / 2));
    }
    b.computeVertexNormals(); const o = mesh(metres(b, 7), mat, 0, y, 0); o.geometry.computeVertexNormals; return o;
  };
  g.add(slab(0.36, 0.05, 0.28, 0.026, 1, m), slab(0.35, 0.04, 0.27, 0.062, 2.2, m)); const s = slab(0.3, 0.03, 0.105, 0.094, 4, m); s.position.set(0.012, 0.094, 0.055); s.rotation.y = 0.07; g.add(s);
  const c = slab(0.2, 0.028, 0.055, 0.096, 5.1, dark); c.position.set(-0.03, 0.095, -0.092); g.add(c); g.add(zip([new V3(-0.13, 0.112, -0.03), new V3(-0.02, 0.1135, -0.024), new V3(0.12, 0.111, -0.03)], false));
  return g;
}

export function bottle() {
  const g = new THREE.Group(), P = [[0, 0.004], [0.022, 0.002], [0.031, 0.004], [0.034, 0.012]]; for (let i = 0; i <= 26; i++) { const y = 0.018 + i * 0.0045; P.push([0.0335 - 0.0014 * (y < 0.05 || y > 0.105 ? 1 - Math.cos(i * 1.57) : 0), y]); }
  P.push([0.0335, 0.142], [0.031, 0.158], [0.025, 0.175], [0.0175, 0.189], [0.0135, 0.197], [0.0132, 0.206]);
  const pet = new THREE.MeshPhysicalMaterial({ color: '#dcedf2', roughness: 0.05, transparent: true, opacity: 0.3, clearcoat: 1, side: THREE.DoubleSide, envMapIntensity: 1.8, depthWrite: false });
  const water = new THREE.MeshPhysicalMaterial({ color: '#a9cfda', roughness: 0.02, transparent: true, opacity: 0.38, envMapIntensity: 1.4 });
  g.add(mesh(new THREE.LatheGeometry(P.filter((p) => p[1] < 0.165).map(([x, y]) => new THREE.Vector2(Math.max(0, x - 0.0012), y)).concat(new THREE.Vector2(0, 0.158)), 40), water), mesh(new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x, y)), 40), pet));
  const lab = canvasTex(512, 128, (c, w, h) => { const r = c.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#2c7fb0'); r.addColorStop(1, '#17557f'); c.fillStyle = r; c.fillRect(0, 0, w, h); c.fillStyle = '#e8f4f8'; c.beginPath(); c.moveTo(0, 100); for (let x = 0; x <= w; x += 8) c.lineTo(x, 98 + 8 * Math.sin(x / 26)); c.lineTo(w, h); c.lineTo(0, h); c.fill(); c.font = '600 44px Archivo, Arial, sans-serif'; c.fillText('spring water', 20, 62); c.fillText('spring water', 276, 62); });
  g.add(mesh(new THREE.CylinderGeometry(0.0342, 0.0342, 0.052, 40, 1, true), std('#ffffff', { map: lab, roughness: 0.4 }), 0, 0.078, 0), mesh(new THREE.CylinderGeometry(0.0155, 0.0158, 0.016, 36), plastic('#f1f3f2'), 0, 0.21, 0), mesh(new THREE.TorusGeometry(0.0152, 0.0013, 8, 30).rotateX(Math.PI / 2), plastic('#f1f3f2'), 0, 0.2, 0));
  return g;
}

/** A long white cane, folded out and lying on the ground. */
export function whiteCane() {
  const g = new THREE.Group(), rod = (r, l, x, m) => mesh(new THREE.CylinderGeometry(r, r, l, 12).rotateZ(Math.PI / 2), m, x, 0.011, 0), white = std('#f2f3f1', { roughness: 0.35 });
  g.add(rod(0.0062, 0.86, 0.02, white), rod(0.0063, 0.2, -0.51, std('#c62a22', { roughness: 0.4 })), rod(0.0095, 0.17, 0.53, std('#1b1c1e', { roughness: 0.85 })), rod(0.0105, 0.05, -0.63, white)); for (const x of [-0.26, 0.04, 0.32]) g.add(rod(0.0072, 0.022, x, std('#d9dbd8', { roughness: 0.4 }))); return g;
}

/** A hearing aid, the kind that sits behind the ear with a clear tube into it. Axes as on the head: y up, z forward, out: which way is away from the head. */
export function hearingAid(out) {
  const g = new THREE.Group(), shell = std('#b9a68e', { roughness: 0.32 }), clear = std('#e9eef0', { roughness: 0.15, transparent: true, opacity: 0.62 }), tube = (pts, r, m) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x * out, y, z))), 28, r, 10), m, 0, 0, 0);
  const body = tube([[-0.001, 0.024, -0.014], [0, 0.017, -0.024], [0, 0.003, -0.0275], [-0.002, -0.011, -0.025]], 0.0044, shell); for (const y of [0, 1]) g.add(mesh(new THREE.SphereGeometry(0.0044, 14, 10), shell, (y ? -0.001 : -0.002) * out, y ? 0.024 : -0.011, y ? -0.014 : -0.025));
  g.add(body, tube([[-0.001, 0.024, -0.014], [0.003, 0.0285, -0.004], [0.007, 0.023, 0.009], [0.007, 0.01, 0.0165], [0.002, -0.001, 0.0165]], 0.0011, clear), mesh(new THREE.SphereGeometry(0.0046, 14, 10), clear, 0.001 * out, -0.002, 0.0165)); return g;
}

export function boards() {
  const g = new THREE.Group(), w = std('#f2dfc4', { map: T.wood_color, roughness: 0.78 });
  const plank = (l, y, z, r) => { const b = mesh(metres(box(l, 0.02, 0.09, 0.0025), 1.6, true), w, 0, y, z); b.rotation.y = r; for (const x of [-0.44, 0.41]) for (const d of [-0.022, 0.02]) b.add(mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.0014, 10), std('#6d6a66', { metalness: 0.8, roughness: 0.5 }), x * l, 0.0103, d)); return b; };
  g.add(plank(1.25, 0.012, 0, 0)); const b = plank(0.85, 0.0335, 0.03, 0.12); b.position.x = 0.08; g.add(b); return g;
}

/** The bags at the first aid post. */
export function kitBag(k) {
  if (k === 'bag') return firstAidBag(); const ox = k === 'oxygen', g = new THREE.Group(), [w, h, d] = ox ? [0.56, 0.2, 0.22] : [0.34, 0.2, 0.2], c = cloth(ox ? '#1f4e8c' : '#50575b'), web = cloth('#1a1c1d'), shine = std('#dfe3dc', { roughness: 0.25, metalness: 0.4 });
  g.add(mesh(shell(w, h, d, 0.045, 0.014), c, 0, h / 2 + 0.002, 0), zip(loop(w + 0.004, d + 0.004, 0.045, h * 0.84), true), mesh(box(w * 0.58, 0.014, 0.004, 0.001), shine, 0, h * 0.24, d / 2 + 0.008));
  for (const x of [-w * 0.33, w * 0.33]) g.add(fabricBox(0.03, h + 0.006, d + 0.018, 0.006, web, x, h / 2 + 0.002, 0));
  g.add(tube([new V3(-0.085, h, 0), new V3(-0.065, h + 0.04, 0), new V3(0, h + 0.054, 0), new V3(0.065, h + 0.04, 0), new V3(0.085, h, 0)], 0.01, web, false, 30));
  const st = canvasTex(512, 128, (q, W, H) => { q.fillStyle = ox ? '#1f4e8c' : '#50575b'; q.fillRect(0, 0, W, H); q.fillStyle = '#f5f4ee'; q.font = '700 84px Archivo, Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(ox ? 'OXYGEN' : 'VITALS', W / 2, H / 2 + 4); });
  g.add(mesh(new THREE.PlaneGeometry(0.17, 0.0425), std('#ffffff', { map: st, roughness: 0.6 }), 0, h * 0.56, d / 2 + 0.0095));
  if (ox) { const y = 0.105, m = std('#c3c9cb', { metalness: 0.85, roughness: 0.32 }), brass = std('#b98f3a', { metalness: 0.9, roughness: 0.3 }); // the neck of the cylinder sticks out of one end; white shoulders mean oxygen in Canada
    const r = (o, x) => { o.rotation.z = -Math.PI / 2; o.position.set(x, y, 0); g.add(o); }; r(mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 32), m), w / 2 + 0.012); r(mesh(new THREE.SphereGeometry(0.052, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), plastic('#f4f4f0')), w / 2 + 0.041); r(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 20), brass), w / 2 + 0.105); g.add(mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.016, 24), std('#22272a', { roughness: 0.5 }), w / 2 + 0.115, y + 0.026, 0)); }
  return tidy(g);
}
export function trolleyBag() {
  const g = new THREE.Group(), red = cloth('#a3231b'), web = cloth('#1a1c1d'), shine = std('#dfe3dc', { roughness: 0.25, metalness: 0.4 });
  g.add(mesh(shell(0.5, 0.31, 0.26, 0.05, 0.022), red, 0, 0.16, 0), zip(loop(0.506, 0.266, 0.05, 0.266), true), fabricBox(0.34, 0.16, 0.05, 0.02, red, 0, 0.115, 0.14), zip([new V3(-0.15, 0.186, 0.16), new V3(0, 0.1875, 0.1635), new V3(0.15, 0.186, 0.16)], false));
  g.add(mesh(box(0.506, 0.026, 0.266, 0.004), shine, 0, 0.222, 0), mesh(box(0.34, 0.02, 0.004, 0.001), shine, 0, 0.075, 0.1648));
  for (const x of [-0.19, 0.19]) g.add(fabricBox(0.036, 0.314, 0.268, 0.006, web, x, 0.16, 0));
  g.add(tube([new V3(-0.09, 0.31, 0), new V3(-0.07, 0.345, 0), new V3(0, 0.358, 0), new V3(0.07, 0.345, 0), new V3(0.09, 0.31, 0)], 0.011, web, false, 30));
  const st = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#a3231b'; c.fillRect(0, 0, w, h); c.fillStyle = '#f5f4ee'; c.font = '700 40px Archivo, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PARAMEDIC', w / 2, h / 2 + 2); }); g.add(mesh(new THREE.PlaneGeometry(0.2, 0.05), std('#ffffff', { map: st, roughness: 0.55 }), 0, 0.132, 0.1655));
  return g;
}
export { mesh, std, box, foliage, canvasTex, metres, model, wind };
/** The loaded park art, for the other places to share. */
export const art = () => ({ T, GEO, ENV });
