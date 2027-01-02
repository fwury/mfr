// The AED cabinet people can take an AED from: on a wall where a place has one, otherwise on its own post.
import * as THREE from 'three';
import { mesh, std, box, canvasTex, aedUnit } from './park.js';
const W = 0.4, H = 0.44, D = 0.19, UP = 1.02;
function plate() {
  return canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#0d7a43'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.strokeRect(11, 11, w - 22, h - 22); c.fillStyle = '#ffffff';
    c.beginPath(); c.moveTo(128, 148); c.bezierCurveTo(40, 92, 62, 30, 104, 38); c.bezierCurveTo(118, 41, 126, 52, 128, 60); c.bezierCurveTo(130, 52, 138, 41, 152, 38); c.bezierCurveTo(194, 30, 216, 92, 128, 148); c.fill();
    c.fillStyle = '#0d7a43'; c.beginPath(); [[136, 52], [106, 96], [126, 96], [118, 130], [152, 82], [131, 82]].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill(); c.fillStyle = '#ffffff'; c.font = '700 74px Archivo, Arial, sans-serif'; c.textAlign = 'center'; c.fillText('AED', 128, 224); });
}
/** post: standing by itself. Its front faces +z and the floor is y = 0. open() swings the door and leaves it empty. */
export function aedCabinet(post = true) {
  const g = new THREE.Group(), white = std('#eceeea', { roughness: 0.42, metalness: 0.15 }), inside = std('#c9cdca', { roughness: 0.7 }), steel = std('#8d9498', { roughness: 0.35, metalness: 0.85 }), t = 0.012, y = UP + H / 2;
  g.add(mesh(box(W, H, t, 0.004), white, 0, y, -D / 2), mesh(box(W, t, D, 0.004), white, 0, UP, 0), mesh(box(W, t, D, 0.004), white, 0, UP + H, 0)); for (const s of [-1, 1]) g.add(mesh(box(t, H, D, 0.004), white, (s * (W - t)) / 2, y, 0)); g.add(mesh(box(W - 0.03, H - 0.03, 0.004, 0.001), inside, 0, y, -D / 2 + 0.01));
  const unit = aedUnit(); unit.rotation.x = 1.25; unit.position.set(0, UP + 0.135, -0.045); g.add(unit);
  const door = new THREE.Group(); door.position.set(-W / 2, y, D / 2 + 0.004); const f = 0.045; for (const [w, h, x, yy] of [[W, f, 0, (H - f) / 2], [W, f, 0, -(H - f) / 2], [f, H - 2 * f, -(W - f) / 2, 0], [f, H - 2 * f, (W - f) / 2, 0]]) door.add(mesh(box(w, h, 0.016, 0.004), white, W / 2 + x, yy, 0));
  const glass = mesh(box(W - 2 * f, H - 2 * f, 0.004, 0.001), new THREE.MeshStandardMaterial({ color: '#dfeeee', transparent: true, opacity: 0.16, roughness: 0.06, metalness: 0 }), W / 2, 0, 0); glass.castShadow = false; door.add(glass, mesh(box(0.014, 0.09, 0.022, 0.005), steel, W - 0.022, 0, 0.018)); g.add(door);
  const green = new THREE.MeshStandardMaterial({ map: plate(), roughness: 0.5 }), sign = mesh(box(0.3, 0.3, 0.008, 0.003), std('#0d7a43', { roughness: 0.5 }), 0, UP + H + 0.2, -D / 2 + 0.004), face = new THREE.Mesh(new THREE.PlaneGeometry(0.294, 0.294), green); face.position.z = 0.0046; sign.add(face); g.add(sign);
  if (post) { for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.019, 0.019, UP + H + 0.34, 20), steel, s * 0.11, (UP + H + 0.34) / 2, -D / 2 - 0.022)); g.add(mesh(box(0.46, 0.022, 0.4, 0.008), std('#3a4044', { roughness: 0.6, metalness: 0.5 }), 0, 0.011, -0.06)); }
  g.userData.open = (on) => { unit.visible = !on; door.rotation.y = on ? -1.9 : 0; }; return g;
}
