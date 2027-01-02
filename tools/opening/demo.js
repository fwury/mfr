// A technical demo for the opening's player, not a scene from it: one person doing compressions on another in the park, and the same two people moved the way the game moves them now.
import * as THREE from 'three';
import { Human, POSES, loadLook } from '../../src/body.js'; import { makePerson } from '../../src/people.js'; import { createWorld } from '../../src/world.js'; import { roll } from '../../src/situations.js';
import { Actor, cameraPath, compressions, pushedOn, pushing, kneel } from '../../src/opening.js';
const LOOKS = { patient: { role: 'patient', sex: 'male', age: 54, kin: 'european', look: { clothes: [{ id: 'white_tee_jeans', top: '#aab4ba', bottom: '#4a5866' }, { id: 'runners' }], hair: 'crop', bald: false, beard: null, glasses: null, height: 1.78 } }, rescuer: { role: 'bystander', sex: 'female', age: 31, kin: 'southasian', look: { clothes: [{ id: 'w_tee_jeans', top: '#b5452f', bottom: '#38475c' }, { id: 'runners' }], hair: 'updo', glasses: null, height: 1.68 } } }, KEPT = {};
const person = async (k) => { const p = (KEPT[k] ??= makePerson(LOOKS[k])); await loadLook(p.look); return p; };
/** how: 'new' for the opening's way, 'old' for the game's. */
export async function demo(renderer, { how = 'new', quality = 'high', length = 12, handover = null } = {}) {
  const scene = new THREE.Scene(), sit = { ...roll({ seed: 1, want: { place: 'park', spot: 'plaza', event: false } }), hazards: [], crowd: 0 }, world = await createWorld(scene, renderer, sit, { quality }), him = new Human({ person: await person('patient'), pose: 'supine' }), her = new Human({ person: await person('rescuer') }); scene.add(him.group, her.group);
  const push = compressions({ rate: 110, from: 1.2 }), log = []; let update, last = -1, beat = 0, press = 0, pt = 0; const at = [-0.47, 0, -0.27], yaw = Math.PI / 2;
  if (how === 'new') {
    const a = new Actor(him, { lying: POSES.supine, layers: [pushedOn(push)] }), chest = a.spot('sternum'), b = new Actor(her, { pos: at, yaw, seed: 3, keys: [{ t: 0, pose: kneel({ sit: 0.2 }), gaze: chest, mood: [0.35, 0.05, 0, 0.25] }], layers: [pushing(push, chest)] });
    update = (t) => { a.update(t); b.update(t); }; log.push(a, b);
  } else { // what tickNPC and setAct do in game.js, a sixtieth of a second at a time
    him.lidTarget = 1; her.pos.set(...at); her.yaw = yaw; const step = (d) => { pt += d; if (pt > 1.2) { beat += d * 1.83; if (beat >= 1) { beat -= 1; press = 1; } } press = Math.max(0, press - d * 5.5); him.press = Math.sin(Math.min(1, press * 1.25) * Math.PI * 0.5) * 0.05; him.update(d); him.group.updateMatrixWorld(true); her.act = { kind: 'cpr', t: pt, at: him.mark('sternum'), face: him.worldOf('face'), chest: him.worldOf('chest'), beat: Math.min(1, him.press / 0.05) }; her.update(d); her.group.updateMatrixWorld(true); };
    for (let i = 0; i < 180; i++) { step(1 / 60); pt = 0; } update = (t) => { if (t < last) { beat = press = pt = 0; last = -1; } while (pt < t) step(1 / 60); last = t; };
  }
  const path = cameraPath([{ t: 0, p: [2.5, 1.5, 1.5], look: [-0.15, 0.55, -0.2], fov: 42 }, { t: length * 0.5, p: [1.75, 0.75, -1.5], look: [-0.2, 0.5, -0.25], fov: 38 }, { t: length, p: [0.9, 1.15, -2.3], look: [-0.25, 0.5, -0.2], fov: 42 }], { hand: 1 });
  const set = { scene, world }, dispose = () => { him.dispose(); her.dispose(); world.dispose(); };
  return { length, handover, captions: [[0.5, 4, 'A test of the captions.']], black: [[0, 1], [0.8, 0]], shots: [{ from: 0, to: length, set, path, update, dispose }], set, update, path, actors: log, him, her, push };
}
