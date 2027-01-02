// Hands-on use of the medical first responder kit: every item is held, placed and worked by the player.
// Rules are in gear.js. G is the game: its state, and the few things this needs from it.
import * as THREE from 'three';
import { after } from './clock.js';
import { ITEM_NAME, REGION_NAME } from './data.js';
import * as R from './gear.js';
import { OXYGEN, oximeter, reverse, signs } from './sim.js';
import * as PANEL from './panels.js';
import { oxygenTank, bagValveMask, nonrebreatherFace, cervicalCollar } from './models.js';
const V3 = THREE.Vector3, rand = (a) => a[Math.floor(Math.random() * a.length)], kind = (r) => r.replace(/[LR]$/, ''), name = (r) => REGION_NAME[r].toLowerCase();
/** On the front of the face. */
const FACE = (r) => kind(r) === 'face';

export function createGear(G) {
  const { S, ui, sfx, log, say, no, near, task, startHold, endHold, getHold, spend, choose, show, hidePanels } = G;
  let T, tankProp = null, hose = null, glow = null;
  const count = (id) => S.bag[id] ?? 0, loc = () => (G.P.arrest ? 'U' : G.P.loc);

  function reset(o = {}) {
    T = S.tank = R.newTank(600 + Math.round(Math.random() * 28) * 50); if (o.psi) T.psi = o.psi; S.face = null; S.opa = S.npa = null; S.collar = S.binderAt = null; S.bandTimes = {}; if (tankProp) { tankProp.group.visible = false; } removeHose();
  }

  /* ---------- oxygen ---------- */
  const TUBES = [['nrb', 'Non-rebreather'], ['cannula', 'Nasal cannula'], ['bvm', 'Bag-valve-mask']];
  /** Tear a new one out of its packet the first time. look: only ask whether there is one. */
  const open = (id, look) => { if (id === 'bvm' || S.opened?.[id]) return true; if (!count(id)) return false; if (!look) { (S.opened ??= {})[id] = true; S.bag[id]--; } return true; };
  /** The cylinder in front of you. Every part of it can be worked at any time, in any order. */
  function openTank() {
    if (!tankProp?.group.visible) placeTank(); G.dropHands();
    const act = (what, label, secs, sound, v) => () => { if (S.task) return; task(label, Math.min(1.1, 0.35 + secs / 12), secs, 2, () => { const bad = R.handle(T, what, v); if (bad) no(bad); else { sound?.(); if (what === 'tube') { if (S.face === 'bvm') { T.on = T.tube === 'bvm'; fedBag(); } else if (S.face && S.face !== T.tube) clearFace(); else T.on = !!S.face && S.face === T.tube; } sync(); } drawTank(); }); };
    const swap = (id) => () => { if (T.tube === id) return act('tube', 'Pulling the tubing off', 3, sfx.cloth, id)(); if (!open(id, true)) return no('There’s none left.'); act('tube', 'Plugging in the tubing', 4, () => { sfx.click(); open(id); }, id)(); };
    const on = !!T.on, g = S.panel === 'X';
    show('X', { title: 'Oxygen tank', cls: 'tankp', make: (b) => PANEL.tank(b, {
      o: T, svg: tankPicture(), parts: [
        ['The valve', [{ label: T.open ? 'Turn the key: close the valve' : 'Turn the key: open the valve', run: act('key', 'Turning the key', 3, () => sfx.ratchet()) }]],
        ['The tubing', TUBES.map(([id, n]) => ({ label: n, img: id, on: T.tube === id, run: swap(id) }))],
        ['The reservoir bag', [{ label: 'Hold the valve inside the mask shut', run: act('fill', 'Watching the bag', 5, sfx.breathIn) }]],
      ],
      flows: R.FLOWS.map((f) => ({ label: `${f}`, on: T.flow === f, nokey: true, run: () => { const bad = R.handle(T, 'flow', f); if (bad) return no(bad); sfx.click(); sync(); if (on) log('oxygen', f ? `Set the oxygen to ${f} litres` : 'Turned the oxygen flow off', state()); drawTank(); } })),
      go: { label: on ? 'Take it off them' : 'Put it on them', run: () => { if (S.task) return; on ? (takeOff(), drawTank()) : putOn(); } },
    }) }).enter = () => { if (!S.task && !on) putOn(); };
    if (!g) sfx.zip();
  }
  const drawTank = () => { if (S.panel === 'X') openTank(); };
  const state = () => ({ device: T.tube, flow: R.delivered(T), full: T.full });
  /** What the patient is really getting. */
  function sync() { const f = R.delivered(T); G.P.oxygen = T.on && f > 0 ? { device: T.tube, flow: f, full: T.full } : null; }
  function putOn(quiet) {
    if (!T.tube) return no('There’s nothing on the tubing to put on them.'); const id = T.tube; hidePanels();
    if (id === 'bvm') return near('face', () => bvm());
    near('face', () => task(id === 'cannula' ? 'Fitting the cannula' : 'Fitting the mask', 1.6, 8, 2, () => { wear(id); if (loc() === 'A' && !quiet) after(() => G.patientSays(rand(['Okay.', 'That feels cold.', 'Do I need that?'])), 700); }));
  }
  /** On the face and connected. */
  function wear(id) {
    clearFace(); S.face = id; T.on = true; sync(); if (id === 'nrb') { const m = nonrebreatherFace(); G.patient.addToHead('mask', m, 'mouth', [0, 0.002, -0.017]); S.sac = m.userData.bag; } else if (id === 'cannula') G.patient.addCannula();
    log('oxygen', `Oxygen on: ${OXYGEN[id].name}, ${T.flow} litres`, state()); removeHose();
  }
  function takeOff(quiet) { if (T.on && !quiet) log('oxygenOff', 'Took the oxygen off'); clearFace(); sync(); removeHose(); }
  /** Whatever covers the face comes off. */
  /** held: whoever is holding a mask there keeps their hands where they are, because another one is going on. */
  function clearFace(held) { if (held !== true) G.unmask(); for (const h of ['mask', 'bvm']) endHold(getHold(h)); G.patient.remove('mask'); G.patient.remove('cannula'); S.sac = null; S.face = null; S.maskOn = false; T.on = false; }
  function placeTank() {
    const s = G.player.x >= 0 ? 1 : -1, p = G.world.near(1.12 * s, -0.62, 0.16, 0.8); if (tankProp && !G.props.includes(tankProp)) tankProp = null;
    if (!tankProp) { tankProp = G.prop('tank', 'Oxygen tank', oxygenTank({ regulator: true }), 0, 0, 0); tankProp.kit = true; } tankProp.group.position.set(p.x, G.world.height(p.x, p.z), p.z); tankProp.group.rotation.y = Math.PI / 2 + 0.25 * s; tankProp.group.visible = true;
  }
  const tankPicture = () => {
    const a = (v) => (-130 + (Math.min(3000, v) / 3000) * 260) * Math.PI / 180, dial = Array.from({ length: 13 }, (_, i) => { const t = a(i * 250), x = Math.sin(t), y = -Math.cos(t); return `<line x1="${x * 40}" y1="${y * 40}" x2="${x * (i % 2 ? 36 : 33)}" y2="${y * (i % 2 ? 36 : 33)}"/>${i % 2 ? '' : `<text x="${x * 25}" y="${y * 25 + 3}">${i * 250}</text>`}`; }).join('');
    const flow = Math.max(0, R.FLOWS.indexOf(T.flow)) * 32;
    return `<svg viewBox="0 0 420 330" aria-hidden="true"><defs><linearGradient id="tk" x1="0" x2="1"><stop offset="0" stop-color="#8d969a"/><stop offset=".3" stop-color="#eef1f1"/><stop offset=".62" stop-color="#b9c1c4"/><stop offset="1" stop-color="#747d81"/></linearGradient><linearGradient id="br" x1="0" x2="1"><stop offset="0" stop-color="#8a6a25"/><stop offset=".4" stop-color="#e3c271"/><stop offset="1" stop-color="#7c5d1c"/></linearGradient><linearGradient id="gn" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4fae7f"/><stop offset="1" stop-color="#256b49"/></linearGradient></defs>
      <path d="M58 330V246q0-52 58-60h24q58 8 58 60v84z" fill="url(#tk)"/><path d="M58 262v-16q0-52 58-60h24q58 8 58 60v16q-70 20-140 0z" fill="#f6f6f1"/><rect x="58" y="284" width="140" height="34" fill="#1f7a4d"/><text x="128" y="308" class="lb">OXYGEN</text>
      <rect x="112" y="92" width="32" height="98" rx="4" fill="url(#br)"/><circle cx="128" cy="132" r="5" fill="#4d3a10"/><circle cx="122" cy="152" r="2.600" fill="#4d3a10"/><circle cx="134" cy="152" r="2.600" fill="#4d3a10"/><rect x="118" y="78" width="20" height="16" rx="2" fill="#c9a24d"/>
      <g class="tkey ${T.open ? 'open' : ''}"><path d="M78 62h100a7 7 0 0 1 0 14H78a7 7 0 0 1 0-14z" fill="#aab2b5" stroke="#6b7377"/><rect x="119" y="60" width="18" height="20" rx="3" fill="#8b9498"/></g>
      <g><path d="M98 112h60v62H98zM112 122h32v44h-32z" fill-rule="evenodd" fill="url(#gn)" stroke="#1c4f37"/><rect x="60" y="138" width="38" height="9" fill="#c4cacc" stroke="#7c8588"/><rect x="52" y="120" width="10" height="46" rx="5" fill="#d3d8d9" stroke="#7c8588"/><path d="M158 128h34v30h-34z" fill="#2b7f57"/>
        <g transform="translate(236 118)"><circle r="49" fill="#20282b"/><circle r="44" fill="#fbfaf4"/><path d="M${Math.sin(a(0)) * 42} ${-Math.cos(a(0)) * 42}A42 42 0 0 1 ${Math.sin(a(500)) * 42} ${-Math.cos(a(500)) * 42}" stroke="#c33a2c" stroke-width="4" fill="none"/><g class="ticks">${dial}</g><text y="26" class="u">psi</text><g id="tneedle" transform="rotate(${(a(R.gauge(T)) * 180) / Math.PI})"><path d="M-2 8L0-36 2 8z" fill="#c33a2c"/></g><circle r="4" fill="#20282b"/></g>
        <rect x="186" y="158" width="34" height="26" fill="#2b7f57"/><g transform="translate(216 206)"><circle r="31" fill="#1d5f40"/><circle r="24" fill="#e9eceb"/><g transform="rotate(${flow})"><path d="M-3-22h6v20h-6z" fill="#1d5f40"/></g></g><rect x="244" y="200" width="24" height="10" fill="#c4cacc"/>${T.tube ? '<path d="M268 205c34 0 24 60 60 66s18 40 32 48" fill="none" stroke="#a9dcc3" stroke-width="7" opacity=".9"/>' : ''}</g></svg>`;
  };
  const removeHose = () => { if (hose) { hose.removeFromParent(); hose.geometry.dispose(); hose = null; } };
  /** Clear tubing from the regulator to the face, lying on the ground between. */
  function drawHose() {
    const want = T.on && tankProp?.group.visible; if (!want) return removeHose(); const m = G.patient.mark('mouth'), key = [m.x, m.y, m.z].map((v) => v.toFixed(1)).join(); if (hose?.userData.key === key) return; removeHose();
    const o = tankProp.group, a = o.localToWorld((o.userData.outlet ?? new V3(0.3, 0.06, 0)).clone()), low = (k, h) => { const p = a.clone().lerp(m, k); p.y = G.world.height(p.x, p.z) + h; return p; }, side = Math.sign(a.x - m.x) || 1;
    hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, low(0.25, 0.03), low(0.6, 0.02).add(new V3(0, 0, 0.12)), m.clone().add(new V3(0.13 * side, -0.02, 0.03)), m.clone().add(new V3(0.02 * side, 0.02, 0.05))]), 40, 0.0032, 7), new THREE.MeshPhysicalMaterial({ color: '#bfe6d2', roughness: 0.2, transparent: true, opacity: 0.75 })); hose.userData.key = key; G.scene.add(hose);
  }

  /* ---------- breathing for them ---------- */
  const SIZE = { maskAdult: ['adult', 1], maskChild: ['child', 0.72], maskInfant: ['infant', 0.5] };
  function mask(id, r) {
    if (!FACE(r)) return no('It’s made to fit over the mouth and nose.'); const [size, k] = SIZE[id];
    task('Sealing the mask on the face', 1.2, 5, 2, () => { clearFace(); S.maskOn = S.face = size; S.item = null; G.patient.addMask(k); log('mask', `Placed the ${size} resuscitation mask`, { size }); G.maskHold(); });
  }
  const helper = () => !!G.helperHas('seal');
  function bvm() {
    const go = () => { if (S.face !== 'bvm') { const fed = T.tube === 'bvm'; clearFace(true); log('bvm', 'Put the bag-valve-mask on'); bagOn(fed); }
      S.item = null; G.youBag(); const way = () => (helper() ? { two: true, hands: 1, short: 'squeezing the bag', label: 'Squeezing the bag' } : { two: false, hands: 2, short: 'sealing the mask and squeezing', label: 'Mask sealed, jaw lifted' }); startHold({ id: 'bvm', ...way(), region: 'face',
        update() { const w = way(); if (w.two === this.two) return; if (!w.two && S.holds.some((h) => h !== this && h.hands)) return endHold(this); Object.assign(this, w); G.redraw(); }, // your partner took the mask, or let go of it
        keys: [['Space', 'Squeeze the bag']], key(d) { if (d) { this.sq = 1; G.breathe(); } }, end: G.setHead,
        place() { return this.two ? [{ p: G.patient.mark('mouth').add(new V3(0, 0.16, 0)) }] : [{ p: G.patient.mark('jaw' + (G.player.x >= 0 ? 'R' : 'L')).lerp(G.patient.mark('mouth'), 0.5) }, { p: G.patient.mark('mouth').add(new V3(0, 0.16, 0)) }]; } }); G.setHead(); };
    if (S.face === 'bvm') go(); else task('Fitting the mask to the face', 1.2, 5, 2, go);
  }
  /** Your partner's bag goes on the face as they start. */
  function partnerBag() { if (S.face === 'bvm') return; const fed = T.tube === 'bvm'; clearFace(true); bagOn(fed); }
  function bagOn(fed) { S.face = 'bvm'; S.maskOn = 'bvm'; G.patient.addToHead('mask', bagValveMask(), 'mouth', [0, 0.002, -0.017]); T.on = fed; sync(); fedBag(); }
  /** The bag on their face now has oxygen running into it, whichever came first. */
  function fedBag() { if (S.face === 'bvm' && T.on && R.delivered(T)) log('oxygen', `Oxygen on: bag-valve-mask, ${T.flow} litres`, state()); }
  /** How good each breath is right now. partner: they're the one squeezing. */
  const breathWorth = (partner) => R.breathIn({ mask: S.maskOn, open: !!(partner || getHold('airway') || G.airwayHeld() || getHold('cpr') || getHold('mask') || getHold('bvm')), aid: !!(S.opa || S.npa), helper: partner ? !!(getHold('airway') || getHold('head')) : helper() });

  /* ---------- airways and suction ---------- */
  function gag(what) { const p = G.patient; p.flinch('neck'); S.mouthUntil = S.t + 1.2; sfx.gag(); if (loc() === 'A') after(() => G.patientSays(what === 'npa' ? 'Ow! No, get that out!' : 'Hhk! What are you doing?'), 500); }
  function seeOPA() { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#e8b23a', roughness: 0.4 }), a = new THREE.Mesh(new THREE.BoxGeometry(0.027, 0.012, 0.004), m), h = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.005, 0.005), new THREE.MeshStandardMaterial({ color: '#2a1512' })); h.position.z = 0.001; g.add(a, h); G.patient.addToHead('opa', g, 'mouth', [0, -0.012, -0.003]); }
  function seeNPA() { const m = new THREE.MeshStandardMaterial({ color: '#7fb7a2', roughness: 0.5 }), g = new THREE.Mesh(new THREE.TorusGeometry(0.0043, 0.0015, 10, 20), m); g.rotation.x = 1.1; G.patient.addToHead('npa', g, 'mouth', [G.player.x >= 0 ? 0.007 : -0.007, 0.019, -0.001]); }
  function setOPA(how, who = '') {
    const r = R.placeOPA({ loc: loc(), how }); log('opa', { in: `${who || 'You'} put in an OPA`, tongue: `${who || 'You'} put in an OPA`, gag: `${who || 'You'} tried an OPA, and they gagged` }[r].replace(/^You (.)/, (_, c) => c.toUpperCase()), { result: r }); if (r === 'gag') { gag('opa'); return r; } S.opa = r; spend('opa'); sfx.cloth(); seeOPA(); return r;
  }
  function setNPA(how, jelly, who = '') {
    const r = R.placeNPA({ loc: loc(), how, jelly }), ok = /in|bleed/.test(r); log('npa', ok ? `${who || 'You'} put in an NPA`.replace(/^You p/, 'P') : `${who || 'You'} tried an NPA`.replace(/^You t/, 'T'), { result: r }); if (r === 'refused' || r === 'gag') { gag('npa'); return r; } if (r === 'stuck') { no('It won’t go any further.'); return r; } S.npa = r; spend('npa'); seeNPA(); if (r === 'bleed') { if (loc() === 'P') G.patient.flinch('face'); G.patient.addNoseBlood?.(); } return r;
  }
  function opa(r) {
    if (!FACE(r)) return no('It goes in the mouth.'); if (S.opa) return no('There’s one in already.'); const m = S.sized === 'opa';
    choose('OPA', [[m ? 'Measured: it reaches the angle of the jaw' : 'Measure it against the side of the face', 'item:opa', () => task('Measuring', 1, 4, 1, () => { S.sized = 'opa'; log('measure', 'Measured the OPA'); opa(r); })], ['Slide it in, tip toward the tongue', 'item:opa', () => task('Putting it in', 1.4, 5, 2, () => setOPA('straight'))], ['Slide it in, tip toward the roof of the mouth, then turn it', 'item:opa', () => task('Putting it in', 1.6, 6, 2, () => setOPA('turn'))]]);
  }
  function npa(r) {
    if (!FACE(r)) return no('It goes in a nostril.'); if (S.npa) return no('There’s one in already.');
    choose('NPA', [[S.sized === 'npa' ? 'Measured: it reaches the earlobe' : 'Measure it from the nose to the earlobe', 'item:npa', () => task('Measuring', 1, 4, 1, () => { S.sized = 'npa'; log('measure', 'Measured the NPA'); npa(r); })], [S.jelly ? 'Coated in jelly' : 'Coat it in jelly', 'item:npa', () => task('Opening the jelly', 1.2, 6, 2, () => { S.jelly = true; npa(r); })],
      ['Slide it straight back, along the floor of the nose', 'item:npa', () => task('Sliding it in', 1.6, 7, 2, () => setNPA('floor', S.jelly))], ['Slide it upward, along the line of the nose', 'item:npa', () => task('Sliding it in', 1.4, 5, 2, () => setNPA('up', S.jelly))]]);
  }
  function suction(r) {
    if (!FACE(r)) return no('The tip goes in the mouth.'); if (loc() === 'A') return gag('opa');
    S.item = null; seeTip(); G.focusOn(() => G.patient.mark('mouth')); startHold({ id: 'suction', hands: 1, short: 'suctioning', label: 'Suction tip in the mouth', region: 'face', endLabel: 'Take it out', keys: [['Space', 'Squeeze the handle']], n: 0, place: () => [],
      key(d) { if (!d) return; this.n++; const was = G.P.fluid; G.P.fluid = Math.max(0, was - 0.17); was > 0.02 ? sfx.slurp() : sfx.suck(); if (this.n === 2) log('suction', 'Suctioned the mouth', { fluid: was }); }, update() { G.zoomTo(17); S.mouthUntil = S.t + 0.5; }, end() { G.zoomTo(0); G.patient.remove('tip'); } });
  }
  function seeTip() { const m = new THREE.MeshPhysicalMaterial({ color: '#d9e6ea', transparent: true, opacity: 0.8, roughness: 0.15 }), s = G.player.x >= 0 ? 1 : -1, g = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0.004 * s, -0.012, -0.035), new V3(0.008 * s, -0.008, 0.005), new V3(0.03 * s, 0.004, 0.05), new V3(0.09 * s, 0.03, 0.1)]), 24, 0.0042, 10), m); G.patient.addToHead('tip', g, 'mouth'); }

  /* ---------- eyes ---------- */
  function penlight(r) {
    if (!FACE(r) && kind(r) !== 'head') return no('There’s nothing to see there with a penlight.'); S.item = null; endHold(getHold('look')); const eye = (side) => { const x = G.patient.mark('earL').sub(G.patient.mark('earR')).normalize(); return G.patient.mark('eyes').addScaledVector(x, 0.032 * side); }, aim = (side) => G.focusOn(() => eye(side)), first = G.player.x >= 0 ? 1 : -1; aim(first);
    const dots = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    startHold({ id: 'light', hands: 1, slim: true, short: 'holding the penlight', label: 'Penlight', region: 'face', endLabel: 'Put it away', side: first, lit: false, sz: null, html: `<div class="gaugemm">${dots.map((d) => `<span><i style="--d:${d}"></i>${d}</span>`).join('')}<em>mm</em></div>`, keys: [['Space', 'Hold to shine the light'], ['R', 'Other eye']], place: () => [],
      key(d, k) { if (k === 'R') { if (d) { this.side *= -1; aim(this.side); } } else this.lit = d; },
      update(dt) {
        G.zoomTo(7); G.patient.lidHold = S.t + 0.5; const base = signs(G.P).pupils, reacts = !G.P.arrest && base > 0.08 && base < 0.8, to = this.lit && reacts ? base * 0.32 : base; this.sz ??= base; this.sz += (to - this.sz) * Math.min(1, dt * (this.lit ? 5 : 2.2)); G.patient.pupilL = G.patient.pupilR = this.sz;
        const at = eye(this.side), px = innerHeight / (2 * Math.tan((G.camera.fov * Math.PI) / 360) * G.camera.position.distanceTo(at)) / 1000; const el = document.querySelector('.gaugemm'); if (el) el.style.setProperty('--mm', px.toFixed(2) + 'px');
        glow ??= G.glow('#fff6dd', 0.04); glow.visible = this.lit; glow.position.copy(at).add(new V3(0, 0.012, 0).applyQuaternion(G.patient.group.quaternion)); if (this.lit && !this.said) { this.said = true; log('pupils', 'Checked the pupils with a penlight', { light: true }); }
      }, end() { G.zoomTo(0); G.patient.pupilL = G.patient.pupilR = undefined; if (glow) glow.visible = false; } });
  }

  /* ---------- bleeding ---------- */
  function tourniquet(r) {
    if (!/upperArm|forearm|thigh|knee|shin/.test(r)) return no('The strap has to go around an arm or a leg.');
    const over = !G.bare(r); task('Threading the strap', 1.5, 8, 2, () => { spend('tourniquet'); G.P.bands[r] = { tight: 0.15 }; G.patient.addBand('band' + r, r, { wide: 0.02, off: 0.014 }); addRod(r); log('tourniquetOn', `Put a tourniquet around the ${name(r)}`, { region: r, over }); turnRod(r); });
  }
  function addRod(r) { const p = G.patient, g = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.11, 12).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#16181a', roughness: 0.5 })), b = p.boneOf(r); p.group.updateMatrixWorld(true); const q = p.bandTop(r); g.position.copy(b.worldToLocal(q)); g.position.z += 0.026; g.userData.rod = true; b.add(g); p.put('rod' + r, g); }
  function turnRod(r) {
    const b = G.P.bands[r]; if (!b) return; startHold({ id: 'tie', hands: 2, short: 'turning the rod', label: 'Tourniquet', region: r, endLabel: 'Let the rod go', keys: [['Space', 'Turn the rod once'], ['Enter', 'Lock it in the clip']], place: () => [{ p: G.regionPos(r).add(new V3(0, 0.05, -0.04)) }, { p: G.regionPos(r).add(new V3(0, 0.05, 0.04)) }],
      key(d, k) { if (!d) return; if (k === 'Enter') { this.locked_ = true; const h = this; endHold(h); sfx.click(); log('tourniquet', `Locked a tourniquet on the ${name(r)}`, { region: r, tight: b.tight, stops: b.tight >= 0.7 && !/knee/.test(r) }); return tagTime(r); }
        b.tight = Math.min(1, b.tight + 0.14); sfx.ratchet(); G.patient.vis['rod' + r]?.rotateZ(1.6); if (b.tight > 0.55 && loc() !== 'U') { if (loc() === 'A') { G.patient.flinch(r); if (Math.random() < 0.5) G.patientSays(rand(['Ow! That really hurts!', 'Aah! Is that supposed to hurt?'])); } else G.patient.flinch(r); } },
      end() { if (!this.locked_) b.tight = Math.min(b.tight, 0.15); } });
  }
  const tagTime = (r) => choose('The strap has a tag', [['Write the time on it', 'item:tourniquet', () => task('Writing the time', 1, 4, 1, () => { S.bandTimes[r] = ui.time(S.t); sfx.write(); log('tourniquetTime', `Wrote ${ui.time(S.t)} on the tourniquet`, { region: r }); })], ['Leave it blank', 'item:tourniquet', () => {}]]);
  function pressure(r, p) {
    if (kind(r) === 'neck' || kind(r) === 'face') return no('It has to wrap all the way around, and it can’t here.');
    G.tension('Pressure dressing', r, (t) => { const d = G.D(r), n = (d.layers = (d.layers ?? 0) + 1); d.pad = 'pressure'; d.wrap = 'pressure'; d.tension = t; spend('pressure'); sfx.tape(); G.patient.addPad('pad' + r + n, G.padPoint(r, p), { radius: 0.05, layer: n }); G.patient.addWrap('wrap' + r, r, { color: '#d9c7a0', layer: n }); log('dressing', `Placed a pressure dressing on the ${name(r)}`, { region: r }); log('bandage', `Wrapped the pressure dressing on the ${name(r)}`, { region: r, tight: G.ownChoke(r) }); if (t > 0.85 && G.alert()) after(() => G.patientSays('That’s really tight.'), 900); });
  }
  const PAD = { gauze4: [0.045, '#f7f5ee'], abdominal: [0.075, '#f3f1ea'], bandaid: [0.019, '#d9a679'], eyepad: [0.035, '#f4f1e8'] };
  function pad(id, r, p) {
    task(id === 'bandaid' ? 'Sticking on a bandaid' : 'Placing the dressing', 1.1, 5, 1, () => {
      const d = G.D(r), small = id === 'bandaid'; if (small && !G.bare(r)) return no('There’s clothing in the way.'); const n = (d.layers = (d.layers ?? 0) + 1), wd = G.wounded(r); if (small && !(wd && G.P.wound.rate > 40)) { d.pad = 'bandaid'; d.wrap = 'bandaid'; d.tension = 0.5; } else if (!small || !d.pad) d.pad = id; if (small && wd && G.P.wound.rate > 40) no('It’s soaked straight away and slides off.');
      if (!(small && wd && G.P.wound.rate > 40)) G.patient.addPad('pad' + r + n, G.padPoint(r, p), { radius: PAD[id][0], layer: n, color: PAD[id][1] }); spend(id); if (small) S.item = null; sfx.cloth(); log('dressing', `Placed ${{ bandaid: 'a bandaid', abdominal: 'an abdominal pad', gauze4: 'a 4 × 4 gauze', eyepad: 'an eye pad' }[id]} on the ${name(r)}`, { region: r }); if (small && !wd) d.wrap = null;
    });
  }
  function eyepad(r, p) {
    if (!FACE(r) && kind(r) !== 'head') return pad('eyepad', r, p); const near_ = G.player.x >= 0 ? 'left' : 'right';
    const go = (sides) => () => task('Covering the eye', 1.2, 6, 1, () => { if (sides.length > count('eyepad')) return no('There’s only one left.'); for (const s of sides) { spend('eyepad'); const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.MeshStandardMaterial({ color: '#f4f1e8', roughness: 1 })); m.scale.set(0.026, 0.02, 0.007); m.rotation.y = s === 'left' ? 0.5 : -0.5; G.patient.addToHead('eye' + s, m, 'eyes', [s === 'left' ? 0.033 : -0.033, 0.002, -0.004]); } log('eyepad', `Covered ${sides.length > 1 ? 'both eyes' : `the ${sides[0]} eye`}`); });
    choose('Eye pad', [['Cover the near eye', 'item:eyepad', go([near_])], ['Cover the far eye', 'item:eyepad', go([near_ === 'left' ? 'right' : 'left'])], ['Cover both eyes', 'item:eyepad', go(['left', 'right'])]]);
  }

  /* ---------- bones ---------- */
  function collar(r) {
    if (!/neck|head|face/.test(r)) return no('It goes around the neck.'); task('Sizing and fitting the collar', 2.6, 30, 2, () => setCollar());
  }
  function setCollar(who) {
    const held = !!getHold('head') || !!G.helperHas('head'); spend('collar'); S.collar = true; G.patient.addToHead('collar', cervicalCollar(), 'chin', [0, -0.05, -0.085]); log('collar', `${who ? `${who} put` : 'Put'} a spinal collar on`, { held }); if (!held && /neck|back/.test(G.P.injury?.region ?? '')) G.ouch('neck', true);
  }
  const BIND = [['high', 'Around the waist', 0.98, 0], ['crest', 'Around the top of the hip bones', 0.935, 0.4], ['hip', 'Around the hips, level with the top of the thigh bones', 0.87, 1]];
  function binder(r) {
    if (!/pelvis|abdomen|thigh/.test(r)) return no('It goes around the hips.');
    choose('Pelvic binder', BIND.map(([id, label]) => [label, `bind:${id}`, () => G.tension('Pelvic binder', 'pelvis', (v) => setBinder(id, v))]));
  }
  function setBinder(id, v, who) { const [, , y, k] = BIND.find((b) => b[0] === id); spend('binder'); S.binderAt = id; G.P.binder = k * (v < 0.4 ? 0.4 : 1); G.patient.addBand('binder', 'pelvis', { at: y, wide: 0.055, color: '#d8601f', off: 0.016 }); sfx.tape(); log('binder', `${who ? `${who} put` : 'Put'} the pelvic binder on`, { at: id, right: id === 'hip' && v >= 0.4 }); if (/pelvis/.test(G.P.injury?.region ?? '')) G.ouch('pelvis', true); }

  /* ---------- packs ---------- */
  function pack(id, r) {
    const warm = id === 'heat', put = (wrapped) => () => task(wrapped ? 'Wrapping the pack in a cloth' : 'Placing the pack', wrapped ? 1.6 : 1, wrapped ? 10 : 4, 2, () => {
      spend(id); G.patient.addPack('pack' + r, r, wrapped ? '#ece7da' : warm ? '#c8452f' : '#3f86c9', G.bare(r) ? 0.02 : 0.038);
      const core = /neck|chest|shoulder|pelvis|abdomen/.test(r); if (warm) G.P.warming += core ? 0.05 : 0.01; else G.P.cooling += core ? 0.06 : 0.02; log(id, `Put a ${warm ? 'heat' : 'cold'} pack on the ${name(r)}`, { region: r, onSkin: !wrapped && G.bare(r) }); if (!wrapped && G.bare(r) && G.alert()) after(() => G.patientSays(warm ? 'Ooh, that’s hot.' : 'Ooh, that’s freezing.'), 800);
    });
    const ready = S.popped?.[id]; choose(ITEM_NAME[id], [[ready ? 'Squeezed: it’s working' : 'Squeeze and shake it to start it', `item:${id}`, () => task('Squeezing the pack', 1, 5, 2, () => { (S.popped ??= {})[id] = true; sfx.click(); pack(id, r); })], ['Wrap it in a cloth and put it here', `item:${id}`, () => { if (!S.popped?.[id]) return no('It’s still at air temperature.'); put(true)(); }], ['Put it straight on here', `item:${id}`, () => { if (!S.popped?.[id]) return no('It’s still at air temperature.'); put(false)(); }]]);
  }

  /* ---------- medications ---------- */
  function label(title, lines, back) { show('PICK', { title: 'The label', cls: 'labelp', back, make: () => `<div class="medlabel"><b>${ui.esc(title)}</b>${lines.map((l) => `<p>${ui.esc(l)}</p>`).join('')}</div>` }); }
  function naloxone(r) {
    if (!FACE(r)) return no('It’s a nasal spray.'); const again = () => naloxone(r), give = (how, text, play = 1.5) => () => task(text, play, 5, 2, () => spray(how));
    choose('Naloxone', [['Read the label', 'item:naloxone', () => { log('medCheck', 'Read the naloxone label', { med: 'naloxone' }); label('Naloxone 4 mg nasal spray', ['One dose in each device. Do not test it first.', 'For use in the nose only.', 'Expires 2028-04'], again); }], ['Test it in the air, then spray one nostril', 'item:naloxone', give('test', 'Testing it, then spraying')], ['Spray one nostril', 'item:naloxone', give('nostril', 'Tilting the head and spraying')], ['Spray into the mouth', 'item:naloxone', give('mouth', 'Spraying into the mouth')]]);
  }
  function spray(how, who) { const ok = R.spray({ how }); spend('naloxone'); S.item = null; sfx.spray(); if (ok) reverse(G.P); log('naloxone', `${who ? `${who} gave` : 'Gave'} naloxone${{ test: ', after testing it in the air', mouth: ' into the mouth' }[how] ?? ' into one nostril'}`, { how, ok }); if (loc() === 'A') after(() => G.patientSays('Ugh! What was that?'), 600); }
  function aspirin(r) {
    if (!FACE(r)) return no('It goes in the mouth.'); const again = () => aspirin(r), give = (tablets, chewed, text) => [text, 'item:aspirin', () => task('Giving the aspirin', 1.4, 12, 1, () => setAspirin(tablets, chewed))];
    choose('Aspirin', [['Read the label', 'item:aspirin', () => { log('medCheck', 'Read the aspirin label', { med: 'aspirin' }); label('ASA 80 mg chewable tablets', ['Acetylsalicylic acid (aspirin)', 'Do not use if allergic to ASA.', 'Expires 2028-09'], again); }], give(1, true, '1 tablet, chewed'), give(2, true, '2 tablets, chewed'), give(2, false, '2 tablets, swallowed whole'), give(4, true, '4 tablets, chewed')]);
  }
  function setAspirin(tablets, chewed, who) { S.item = null; log('aspirin', `${who ? `${who} gave` : 'Gave'} aspirin: ${tablets} × 80 mg, ${chewed ? 'chewed' : 'swallowed whole'}`, { tablets, chewed, right: R.aspirinRight({ tablets, chewed }), s: { ...G.snap() } }); if (loc() === 'A') G.patientSays(R.allergicTo(G.facts(), 'aspirin') ? 'Is that aspirin? I can’t have that!' : rand(['Okay. Yuck.', 'Mm. Tastes like orange.'])); else { sfx.gag(); if (loc() === 'V') { G.patient.lidHold = S.t + 1.5; say('Mmhh…', 'Patient'); } } }

  /* ---------- measuring ---------- */
  /** Clipped on once, it stays on, and its reading stays on screen. */
  function oxi(r) { if (kind(r) !== 'hand') return no('It clips onto a finger.'); S.item = null; task('Waiting for the reading', 2.4, 12, 1, () => { clip(r); log('spo2', 'Put the O₂ monitor on'); }); }
  function clip(r) {
    if (S.oxi) G.patient.remove('oxi'); S.oxi = r; const s = r.at(-1).toLowerCase(), b = G.patient.bone('index_03_' + s), g = new THREE.Group(), shell = new THREE.MeshStandardMaterial({ color: '#e9eef1', roughness: 0.4 }), blue = new THREE.MeshStandardMaterial({ color: '#2f6fb0', roughness: 0.5 });
    const top = new THREE.Mesh(new THREE.CapsuleGeometry(0.0105, 0.026, 6, 14), shell), low = new THREE.Mesh(new THREE.CapsuleGeometry(0.0102, 0.024, 6, 14), blue); top.scale.z = low.scale.z = 0.62; top.position.z = 0.0062; low.position.z = -0.0062; const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.011, 0.016), new THREE.MeshBasicMaterial({ color: '#7ff0c8' })); lcd.position.z = 0.0131; g.add(top, low, lcd); for (const m of [top, low]) m.castShadow = true;
    if (b) {
      G.patient.group.updateMatrixWorld(true); const tip = G.patient.mark('nail' + r.at(-1)), y = tip.clone().sub(b.getWorldPosition(new V3())).normalize(), z = new V3(0, 1, 0).addScaledVector(y, -y.y).normalize(), x = y.clone().cross(z);
      const held = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); held.frustumCulled = false; held.add(g); held.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); held.position.copy(tip).addScaledVector(y, -0.008); G.scene.add(held); b.attach(held); G.patient.put('oxi', held);
    }
    G.monitor();
  }
  function oxiOff() { S.oxi = null; G.patient.remove('oxi'); S.item = 'oximeter'; log('spo2Off', 'Took the O₂ monitor off'); G.monitor(); }
  function cuff(r) { if (!/upperArm|forearm/.test(r)) return no('It wraps around the upper arm.'); S.item = null; choose('How will you take it?', [['Listen at the elbow with the stethoscope', 'item:stethoscope', () => near('upperArm' + r.at(-1), () => G.cuff('listen', r.at(-1)))], ['Feel the pulse at the wrist', 'item:cuff', () => near('upperArm' + r.at(-1), () => G.cuff('feel', r.at(-1)))]]); }
  function stethoscope(r, p) {
    if (!/chest|back/.test(r)) return no(/upperArm|forearm/.test(r) ? 'There’s no cuff on this arm yet.' : 'You can’t hear anything useful there.'); S.item = null; const at = p?.clone?.();
    startHold({ id: 'listen', hands: 1, slim: true, short: 'listening', label: 'Listening to the chest', region: r, endLabel: 'Stop', keys: [], place: () => [{ p: at ?? G.regionPos(r) }], end() { log('listen', 'Listened to the chest'); } });
  }

  /* ---------- the way in ---------- */
  const USE = { maskAdult: (r) => mask('maskAdult', r), maskChild: (r) => mask('maskChild', r), maskInfant: (r) => mask('maskInfant', r), bvm: (r) => (FACE(r) ? bvm() : no('It’s made to fit over the mouth and nose.')), opa, npa, suction, penlight, tourniquet, pressure, eyepad, collar, binder, cold: (r) => pack('cold', r), heat: (r) => pack('heat', r), naloxone, aspirin, oximeter: oxi, cuff, stethoscope, gauze4: (r, p) => pad('gauze4', r, p), abdominal: (r, p) => pad('abdominal', r, p), bandaid: (r, p) => pad('bandaid', r, p) };
  /** true if this item is one of these. */
  function use(id, r, p) { if (!USE[id]) return false; USE[id](r, p); return true; }
  /** The tank and what plugs into it are worked where they stand. */
  function take(id) { if (!/^(tank|nrb|cannula)$/.test(id)) return false; hidePanels(); openTank(); return true; }
  /** Things already on this part that can be undone or adjusted. Every row is there whenever the thing is. */
  function rows(r) {
    const a = [], add = (l, run, ic) => a.push([l, run, false, ic]);
    if (G.P.bands[r]) { add('Turn the tourniquet’s rod', () => near(r, () => turnRod(r)), 'item'); if (!S.bandTimes[r]) add('Look at the tourniquet’s tag', () => tagTime(r), 'look'); add('Take the tourniquet off', () => near(r, () => task('Taking it off', 1, 6, 2, () => { delete G.P.bands[r]; G.patient.remove('band' + r); G.patient.remove('rod' + r); log('tourniquetOff', `Took the tourniquet off the ${name(r)}`, { region: r }); })), 'stop'); }
    if (FACE(r) && S.face === 'bvm' && !getHold('bvm')) add('Squeeze the bag', () => near('face', () => bvm()), 'bvm');
    if (FACE(r)) { if (S.opa || S.npa) add(`Take the ${S.opa ? 'OPA' : 'NPA'} out`, () => near('face', () => pullOut(S.opa ? 'opa' : 'npa')), 'stop'); if (S.face) add(`Take the ${S.face === 'cannula' ? 'cannula' : 'mask'} off`, () => near('face', () => takeOff()), 'stop'); }
    if (r === 'neck' && S.collar) add('Take the collar off', () => near('neck', () => task('Taking it off', 1, 6, 2, () => { S.collar = false; G.patient.remove('collar'); log('collarOff', 'Took the collar off'); })), 'stop'); return a;
  }
  function pullOut(id) { S[id] = null; G.patient.remove(id); log(id + 'Out', `Took the ${id.toUpperCase()} out`); }

  /* ---------- what your partner does with the same things ---------- */
  function partnerDid(id, who, o) {
    const p = G.P;
    if (id === 'oxygen') { if (!open(o.device)) return `We’re out of ${OXYGEN[o.device].name}s.`; if (!tankProp?.group.visible) placeTank(); Object.assign(T, { open: true, tube: o.device, flow: o.flow, full: 1 }); if (o.device === 'bvm') { if (S.face === 'bvm') T.on = true; sync(); fedBag(); return `Bag’s hooked up, ${o.flow} litres. Tank’s at ${Math.round(T.psi / 50) * 50}.`; } wear(o.device); return `Oxygen’s on, ${o.flow} litres. Tank’s at ${Math.round(T.psi / 50) * 50}.`; }
    if (id === 'opa') { if (S.opa) return 'There’s one in already.'; if (!count('opa')) return 'We’ve used it.'; return setOPA('turn', who) === 'gag' ? 'They’re gagging. It’s out.' : 'OPA’s in.'; }
    if (id === 'npa') { if (S.npa) return 'There’s one in already.'; if (!count('npa')) return 'We’ve used it.'; return /gag|refused/.test(setNPA('floor', true, who)) ? 'They won’t tolerate it. It’s out.' : 'NPA’s in.'; }
    if (id === 'suction') { const was = p.fluid; if (loc() === 'A') return 'They’re pushing it away.'; p.fluid = 0; log('suction', `${who} suctioned the mouth`, { fluid: was }); return was > 0.05 ? 'Got a lot out. Mouth looks clear now.' : 'Nothing in there to get.'; }
    if (id === 'collar') { if (!count('collar')) return 'We’ve used the collar.'; setCollar(who); return 'Collar’s on.'; }
    if (id === 'binder') { if (!count('binder')) return 'We’ve used the binder.'; setBinder('hip', 0.6, who); return 'Binder’s on, over the hips.'; }
    if (id === 'naloxone') { if (!count('naloxone')) return 'That was the last one.'; spray('nostril', who); return `Naloxone’s in. That was at ${ui.time(S.t)}.`; }
    if (id === 'aspirin') { if (loc() !== 'A') return 'They can’t swallow that safely. I haven’t given it.'; setAspirin(2, true, who); return 'They’ve chewed two aspirin.'; }
  }

  /* ---------- every frame ---------- */
  let shown = -1, shownKind = null;
  function tick(gdt, dt) {
    const p = G.P; R.tickTank(T, gdt); if (T.on) sync();
    if (S.panel === 'X') { const n = ui.$('tneedle'); if (n) n.setAttribute('transform', `rotate(${-130 + (Math.min(3000, R.gauge(T)) / 3000) * 260})`); } drawHose(); if (S.sac) { const k = 0.35 + 0.65 * T.full * (1 - 0.16 * Math.max(0, G.patient.breath)); S.sac.scale.z = k; }
    const sees = Math.round(p.fluid * 5) / 5; if (sees !== shown || shownKind !== S.sit?.seed + G.patient.group.uuid) { shown = sees; shownKind = S.sit?.seed + G.patient.group.uuid; G.patient.addFluid(S.sit?.fluid ?? 'vomit', p.fluid); }
    if (S.opa && loc() !== 'U') { pullOut('opa'); gag('opa'); } if (S.npa && loc() === 'A') { pullOut('npa'); gag('npa'); }
  }
  reset();
  return { clip, oxiOff, use, take, rows, reset, tick, openTank, breathWorth, partnerDid, bvm, partnerBag, get tank() { return T; }, clearFace, wear, sync };
}
