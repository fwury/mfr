// Test page for the opening's player (never shipped). Build it with tools/opening/build.mjs, then open opening.html: drag the bar to any moment, play, switch between the new way and the game's own, or save a still.
import * as THREE from 'three';
import { createView } from '../../src/render.js'; import { loadPeople } from '../../src/people.js'; import { loadPark } from '../../src/park.js'; import { createOpening, menuView } from '../../src/opening.js'; import { demo } from './demo.js';
const q = new URLSearchParams(location.search), $ = (id) => document.getElementById(id), view = createView($('view'), q.get('quality') ?? 'high'), home = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(62, 1, 0.04, 260), world: () => O.film?.set.world };
let playing = false;
const O = (window.O = { THREE, view, home, menuView, film: null, ended: null, demo,
  async load(o = {}) { this.film?.shots.forEach((s) => s.dispose?.()); this.film = await demo(view.renderer, { quality: view.name, ...o }); home.scene = this.film.set.scene; $('bar').max = this.film.length; this.film.shots[0].leave = null; return true; },
  /** cam: { at, look, fov } to look from somewhere else. */
  still(t, cam) { const f = this.film; f.update(t); const c = home.camera, p = cam ? null : f.path(t); if (cam) { c.position.set(...cam.at); c.lookAt(...cam.look); c.fov = cam.fov ?? 40; } else { c.position.copy(p.p); c.quaternion.copy(p.q); c.fov = p.fov; } view.resize(); c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); c.updateMatrixWorld(true); f.set.world.tick(t, 0, null, c.position); view.draw(f.set.scene, c, f.set.world); },
  opening: null, start(o = {}) { this.ended = null; this.opening = createOpening({ view, home, done: (how) => { this.ended = how; }, ...o }); this.opening.play(this.film); return this.opening; },
});
$('bar').oninput = () => { playing = false; O.still(+$('bar').value); }; $('play').onclick = () => { playing = !playing; }; $('how').onchange = async () => { await O.load({ how: $('how').value }); O.still(+$('bar').value); };
$('save').onclick = () => { O.still(+$('bar').value); const a = document.createElement('a'); a.href = $('view').toDataURL('image/png'); a.download = `opening-${(+$('bar').value).toFixed(2)}.png`; a.click(); };
let was = 0; const loop = (ms) => { requestAnimationFrame(loop); if (playing && !O.opening?.playing) { const t = (+$('bar').value + (ms - was) / 1000) % O.film.length; $('bar').value = t; O.still(t); } was = ms; $('at').textContent = (+$('bar').value).toFixed(2); };
await Promise.all([loadPeople('assets/people/'), loadPark('assets/park/', view.renderer)]); if (!q.has('wait')) { await O.load(); O.still(0); requestAnimationFrame(loop); } window.ready = 1;
