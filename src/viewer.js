// Test page for the people only (not shipped): build with VIEW=1.
import * as THREE from 'three';
import * as body from './body.js'; import * as people from './people.js'; import { loadPark, buildWorld } from './park.js';
const c = document.querySelector('canvas'), r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 0.02, 200);
r.shadowMap.enabled = true;
window.V = { THREE, ...body, ...people, scene, cam, r, hs: [], async init(park) { await body.loadLibrary('assets/people/'); await loadPark('assets/park/', r); if (park) this.world = buildWorld(scene, { quality: 'low' }); },
  async add(o, pose, pos, yaw = 0) { const p = o.look?.clothes && o.name && o.look.skin ? o : people.makePerson(o); await body.loadLook(p.look); const h = new body.Human({ person: p, pos, yaw, pose }); scene.add(h.group); this.hs.push(h); return h; },
  shot(w, h, at, look, fov = 35) { r.setSize(w, h, false); cam.aspect = w / h; cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(...at); cam.lookAt(...look); for (const x of this.hs) { x.update(0.001); x.group.updateMatrixWorld(true); } r.render(scene, cam); } };
window.ready = 1;
