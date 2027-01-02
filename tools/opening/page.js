// The page render.mjs films (never shipped): the whole opening drawn live, one chosen moment at a time. ?q=quality ?calm
import * as THREE from 'three';
import { createView } from '../../src/render.js'; import { loadPeople } from '../../src/people.js'; import { loadPark } from '../../src/park.js'; import { createWorld } from '../../src/world.js'; import { roll } from '../../src/situations.js'; import { createOpening } from '../../src/opening.js'; import { makeScenes } from './scenes.js';
const q = new URLSearchParams(location.search), view = createView(document.getElementById('view'), q.get('q') ?? 'ultra');
window.F = { view,
  /** only: names of scenes, or nothing for all of them. */
  async load(only) { const scene = new THREE.Scene(), w = await createWorld(scene, view.renderer, { ...roll({ seed: 1, want: { place: 'park', spot: 'plaza', event: false } }), hazards: [], crowd: 0 }, { quality: view.name }), home = { scene, camera: new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.04, 260), world: () => w, menu: document.getElementById('menu') }; this.film = await makeScenes(view.renderer, { quality: view.name, only, home, calm: q.has('calm') }); this.t = 0; this.film.now = () => this.t; this.film.grain = 0.014; /* less than the game's: grain is what a video spends its size on */ this.op = createOpening({ view, home, paced: false }); await this.op.warm(this.film); this.op.play(this.film); },
  /** A moment goes by without being drawn. */
  pass(t) { const s = this.film.shots.find((s) => t >= s.from && t < s.to); if (!s?.tick) return; if (this.at !== s) { s.enter?.(); this.at = s; } s.update(t); s.tick(t, s.path(t).p); },
  go(t) { this.t = t; return this.op.frame(t * 1000 + 1000); } };
await Promise.all([loadPeople('assets/people/'), loadPark('assets/park/', view.renderer)]); view.resize(); window.ready = 1;
