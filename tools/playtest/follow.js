// Plays a call by doing only what the tutorial card says: its keys, its marked choices and its place. Returns the marking, and any step it got stuck on.
window.playGuide = async ({ cond, level, seed, firm, diff, sit: given }) => {
  const O = window.__on, S = O.S, G = O.guide, sleep = (ms) => new Promise((r) => window.__st(r, ms)), notes = [], trail = [];
  Object.assign(S.set, { level, talk: 'list', ems: 'timed', eta: 99, guide: true });
  const many = cond === 'mci' || undefined, sit = given ?? (many && O.incident({ seed })) ?? O.roll({ seed, level, difficulty: diff ?? 'standard', want: { ...(cond !== 'any' && { condition: cond }), ...(firm?.startsWith('skill-') ? { skill: firm.slice(6).split('-')[0], skills: { friend: true, patient: firm.endsWith('-patient'), real: !firm.endsWith('-accident') }, ...(cond === 'any' && { adult: true }) } : firm?.startsWith('birth-') ? { birth: firm.slice(6) } : firm === 'pregnant' ? { weeks: 34 } : firm === 'fire' ? { trap: { kind: 'blaze', what: 'a grill', side: 1 } } : firm && { refuses: firm === 'later' ? 'later' : 'firm', response: 'A' }) } }); await O.stage(sit); S.running = true; O.draw();
  const R = (s) => O.run(s), F = (s) => { const t = S.t; S.fast = true; let n = 0; while (S.t - t < s && n++ < 300) O.run(0.2); S.fast = false; }, free = () => { let n = 0; while ((S.task || O.walking) && n++ < 90) O.run(0.2); };
  const esc = () => O.escape('key'), rowsAt = (r) => O.ui.keyed(O.bodyRows(r)), find = (l, re) => l.find((x) => re.test(x[0])), T = window.__beside();
  const aim = (p) => { O.unfocus(); dispatchEvent(new PointerEvent('pointermove', { clientX: 683, clientY: 384 })); const e = O.camera.position, dx = p.x - e.x, dy = p.y - e.y, dz = p.z - e.z; T.yaw = Math.atan2(-dx, -dz); T.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
  /** Look at a part, moving the dot around until it's really on it, as anyone would. */
  const sight = (r, p, close = 0) => { O.scene.updateMatrixWorld(true); for (const [x, y, z] of [[0, 0, 0], ...[0.03, 0.06, 0.1].flatMap((d) => [[0, d, 0], [0, -d, 0], [d, 0, 0], [-d, 0, 0], [0, 0, d], [0, 0, -d]])]) { aim({ x: p.x + x, y: p.y + y, z: p.z + z }); R(0.05); const q = O.pick(), kin = { hand: 'forearm', foot: 'shin' }[r.slice(0, -1)]; const e = O.camera.position, v = p.clone().sub(e), d = q?.point?.clone().sub(e).normalize(), miss = d ? v.addScaledVector(d, -v.dot(d)).length() : 9; /* how far the dot is from the spot, as seen from here */ if (q?.region === r || (kin && close && q?.region === kin + r.at(-1))) if (!close || miss < close) return q.region; } aim(p); R(0.05); return false; };
  const at = async (r, fn, secs = 1.6) => { O.near(r, fn); let n = 0; do O.run(0.2); while ((n += 0.2) < secs || ((S.task || O.walking) && n < 16)); await sleep(2); };
  const press = (k, d) => { const h = S.holds.findLast((h) => h.key && h.keys?.some((x) => x[0] === k)); if (!h) return false; h.key(d, k); return true; };
  const LIMB = { upperArm: 'upperArm', lowerArm: 'forearm', hand: 'hand', upperLeg: 'thigh', lowerLeg: 'shin', foot: 'foot' };
  /** Which clickable part of the body the ring is on. */
  const region = (s) => { const [w, id] = (s.at ?? '').split(':'); if (w === 'eyes') return 'face'; if (w === 'artery') return 'neck'; if (w === 'pad') return /side/.test(id) ? 'abdomen' : 'chest'; if (w === 'mark') return id === 'umbilicus' ? 'abdomen' : (/toe/.test(id) ? 'foot' : /brachial/.test(id) ? 'upperArm' : 'hand') + id.at(-1); if (w !== 'spot' && w !== 'area') return O.S.exposed && /^(head|face|neck|chest|abdomen|pelvis|back)$|[LR]$/.test(w) ? w : w + (T.x >= 0 ? 'L' : 'R'); return id; };
  let popup = 0;
  const act = async (s) => {
    const h = s.timer && O.hold(s.timer[0]); if (h) { if (h.secs >= s.timer[1]) { esc(); R(0.3); return 'let go'; } F(Math.min(12, s.timer[1] - h.secs + 0.5)); return 'count'; }
    if (O.ui.active) {
      const b = document.querySelector('.guided'); if (b) { popup = 0; const t = b.textContent.trim().slice(0, 40); b.click(); await sleep(170); R(0.3); await sleep(20); free(); return `“${t}”`; }
      if (S.panel === 'END') return 'end'; if (popup++ > 0) notes.push(`${s.id}: nothing marked in ${S.panel}: ${[...O.ui.active.el.querySelectorAll('button[data-i]')].slice(0, 14).map((b) => b.textContent.trim().slice(0, 28)).join(' | ')}`); O.ui.active?.close?.(); O.ui.active && esc(); R(0.3); return 'closed';
    } popup = 0;
    if (s.id === 'carry') { const h = O.hold('carry'); for (let i = 0; i < 60 && O.hold('carry'); i++) { const w = O.evac.view().next; if (!w) { notes.push('carry: no way on'); break; } const l = Math.hypot(w.dx, w.dz) || 1; T.yaw = Math.atan2(-w.dx / l, -w.dz / l); h.go(1, 0, 0.1); O.run(0.1); } return 'carry'; }
    if (s.id === 'kit') { for (const k of ['bag', 'oxygen', 'aed']) S.kit.has(k) || O.toggleKit(k); O.setOff(); return 'kits'; }
    if (s.how[0][0] === 'Esc' && s.how.length > 1) { esc(); R(0.4); return 'esc'; }
    const own = O.ui.keyed(O.nextOptions?.() ?? []), hands = S.holds.length;
    for (const [k, t, re] of s.how) { // an option for what the hands are doing now
      const o = hands && re && find(own, re); if (o) { o[1](); R(0.6); free(); await sleep(30); R(1.5); return `held ${o[0]}`; }
    }
    if (/^Space$/.test(s.how[0][0])) {
      const c = O.hold('cpr'); if (c) { for (let i = 0; i < 30; i++) c.push(); c.gaps = Array(12).fill(0.545); c.rate = 110; c.q = 1; R(3); return 'push'; }
      if (s.id === 'babyCPR') { for (let i = 0; i < 10; i++) { press('Space', true); R(0.5); } return 'push the baby'; }
      if (s.id === 'cuffOn') { for (let i = 0; i < 4; i++) press('Space', true); R(0.4); return 'pump'; }
      if (press('Space', true)) { R(1); press('Space', false); R(0.6); free(); return 'space'; }
    }
    const pull = O.hold('drag'); if (pull && s.id === 'drag') { for (let i = 0; i < 20; i++) { pull.go(-1, 0, 0.1); O.run(0.1); } return 'pull'; }
    if (/^cas:/.test(s.at ?? '')) { O.interact({ type: 'cas', cas: +s.at.slice(4) }); let n = 0; do O.run(0.2); while (O.walking && n++ < 90); R(0.6); T.kneel = true; R(0.4); return 'go to ' + s.at; }
    for (const [k, t, re] of s.how) {
      if (k === 'Mouse') { for (let i = 0; i < 24; i++) { T.yaw += 0.3; R(0.04); } return 'look'; }
      if (/^(back|ragingBack)$/.test(s.id)) { for (const [x, z] of [[5, 3], [-5, 3], [5, -3], [-5, -3], [0, 5.5]]) { const q = O.world.resolve(x, z); T.x = q.x; T.z = q.z; R(1); if (S.angry?.backed || S.rage?.backed) break; } return 'back off'; }
      if (k === 'W A S D') { T.x = T.x < 0 && s.id !== 'leftSide' ? -0.95 : 0.95; T.z = 0.3; R(1.5); if (!S.walked) { T.x *= -1; R(1.5); } T.kneel = true; R(0.3); return 'walk'; }
      if (k === 'R' && s.id === 'cuffOn') { F(15); return 'fall'; } if (k === 'F') { await sleep(30); F(12); return 'wait'; } if (k === 'Esc') { esc(); R(0.4); return 'esc'; } if (k === 'Tab') { O.command('Tab'); return 'tab'; }
      if (/^[TBMPNU]$/.test(k) && !(k === 'U' && O.hold('puffer'))) {
        if (k === 'N') { S.notes += '\n' + (s.id === 'medNote' ? ['aspirin', 'nitro', 'epi', 'inhaler', 'naloxone'].filter((k) => S.events.some((e) => e.id === k)).join(', ') : s.id === 'quote' ? `They said: “${sit.skill.truth}”` : s.id === 'passOn' ? 'Doesn’t speak English / is deaf / blind / can’t speak / has dementia or a developmental disability' : 'vitals 120/80 at 14:12'); return 'note'; } if (hands && /[BM]/.test(k)) { esc(); R(0.3); }
        if (k === 'T') S.talkTo = s.at === 'partner' ? O.partner?.id : s.at?.startsWith('who:') ? s.at.slice(4) : s.at === 'bystander' ? O.npcs.find((n) => !n.partner)?.id : 'patient'; O.command(k); R(0.1); if (/[BM]/.test(k)) { let n = 0; while (O.walking && n++ < 60) R(0.3); } if (k === 'P') { await sleep(150); R(0.2); } return 'open ' + k;
      }
      if (k === 'R' && O.hold('newborn')) { press('R', true); R(0.8); return 'puff'; }
      if (O.hold('puffer') && /^(R|U|Enter)$/.test(k)) { press(k, true); R(1.2); return 'puffer ' + k; }
      if (k === 'R' && !re && O.hold('cpr')) { press('R', true); R(0.8); return 'breath'; }
      if (/^pad:/.test(s.at ?? '') && re && /Stick pad/.test(re.source) && S.item) { await at('chest', () => O.stickPad(O.padRest(s.at.slice(4)))); return 'stick the pad on ' + s.at.slice(4); }
      if (re) { let r = region(s); const near_ = /^mark:radial/.test(s.at ?? '') ? 0.07 : /^mark:/.test(s.at ?? '') ? 0.045 : 0, o = find(rowsAt(r), re); if (o) { await at(r, () => {}, 1.2); if (act.tries) { T.x = (act.tries % 2 ? 1 : -1) * Math.sign(T.x || 1) * (act.tries > 4 ? 0.95 : 0.6); T.z = [0, 0.4, -0.4][act.tries % 3]; } O.S.sel = r; let p = G.place(s.at); const sd = Math.sign(T.x || 1); // if something is in the way, move around them until it's in plain view
        let on = p && sight(r, p, near_); if (p && !on) for (const [x, z] of [[-0.95 * sd, 0], [0.8 * sd, 0.7], [-0.8 * sd, 0.7], [0.8 * sd, -0.5], [-0.8 * sd, -0.5]]) { T.x = x; T.z = p.z + z * 0.8; R(0.3); p = G.place(s.at); if ((on = sight(r, p, near_))) break; } if (on) { r = on; O.S.sel = r; } R(0.1); find(rowsAt(r), re)?.[1](); R(1.2); free(); return `${o[4]} ${o[0]} on ${r}`; } continue; }
      if (k === '5' && S.item) { const r = region(s); await at(r, () => (/^pad:/.test(s.at) ? O.stickPad(O.padRest(s.at.slice(4))) : O.useItem(S.item, r))); return 'use on ' + r; }
      if (k === 'Click') {
        const [w, id] = (s.at ?? '').split(':'); let p = G.place(s.at);
        if (w === 'control' || w === 'prop') { const q = O.props.find((x) => (w === 'prop' ? x.id === id : x.id === 'control' && x.name === id) && x.group.visible); if (!q) { notes.push(`${s.id}: no ${s.at} here`); return 'missing'; } O.interact({ type: 'prop', prop: q }); let n = 0; do O.run(0.2); while ((n += 0.2) < 8 && !O.ui.active && !S.task && !S.item); free(); return 'click ' + s.at; }
        if (!p) continue; let hit = null; await at('chest', () => {}, 0.6); if (act.tries && /Sit|sit/.test(S.pose)) { const a = act.tries * 2.4, c = O.patient.worldOf('chest'); T.x = c.x + Math.sin(a) * 0.85; T.z = c.z + Math.cos(a) * 0.85; R(0.2); p = G.place(s.at); } aim(p); R(0.2); const list = w === 'area' ? window.__areaKeys(id) : w === 'spot' ? [id] : []; let key = null, d = null; for (const x of list) { d = await window.__spot(x, null, act.tries % 3); if (d) { key = x; break; } } if (list.length && !d) continue;
        hit = d?.region ?? region(s); await at(hit, () => O.palpate(hit, d?.p ?? p), 2); return 'feel ' + (key ?? hit);
      }
    }
    if (press('Space', true)) { R(1); press('Space', false); R(0.5); free(); return 'space'; }
    if (hands) { esc(); R(0.4); return 'hands free'; } return null;
  };
  let same = 0, was = '', n = 0, kept = 0; act.tries = 0; const start = performance.now(), arrived = () => S.events.find((e) => e.id === 'arrived')?.t ?? S.t;
  while (n++ < 420 && !S.over && !S.ended && S.t - arrived() < 45 * 60) {
    R(0.35); let s = G.step; if (!s) { R(0.4); s = G.step; if (!s) { if (S.panel) { O.ui.active?.close?.(); esc(); } continue; } }
    if (/^(wait|done)$/.test(s.id) || ((/^(keep|stay)$/.test(s.id) || (s.id === 'breaths' && /^Keep giving/.test(s.do))) && ++kept > 8)) break; if (s.id === 'skin' && O.hold('skin')) { R(2.5); esc(); R(0.3); trail.push('skin→felt'); continue; } const sig = s.id + '|' + (s.n ?? '') + '|' + (s.spot ?? '') + '|' + s.do; if (sig === was) { same++; act.tries++; } else { same = 0; act.tries = 0; was = sig; }
    let did; try { did = await act(s); } catch (e) { did = 'ERR ' + e.message; notes.push(`${s.id}: ${e.message}`); }
    trail.push(`${s.id}→${did}`); R(0.2);
    if (same > (s.id === 'fit' ? 40 : s.timer ? 18 : 14)) { notes.push(`STUCK on “${s.do}” (${s.id}) after ${[...new Set(trail.slice(-5))].join(', ')} [${[...document.querySelectorAll('#caps p')].slice(-2).map((x) => x.textContent).join(' / ')}] holds ${S.holds.map((h) => h.id)} at ${T.x.toFixed(1)},${T.z.toFixed(1)} ${S.pose}`); if (G.step?.id === s.id && !G.skip()) break; same = 0; }
  }
  if (many) { const ord = { red: 0, yellow: 1, green: 2, black: 3 }, first = O.mci.list.map((c, i) => [i, ord[c.tag] ?? 4]).sort((a, b) => a[1] - b[1]).map((x) => x[0]), m = O.mci.marks(first); S.set.guide = false; return { cond, level, seed, place: sit.place + '/' + O.mci.list.length + ' people', total: m.total, pass: m.pass && !notes.some((x) => /STUCK/.test(x)), crit: m.crit.map((c) => c.label), left: m.items.filter((i) => i.state !== 'done').map((i) => i.label + (i.state === 'late' ? ` (late ${Math.round(i.secs)}s)` : '')), notes, end: O.mci.list.map((c) => c.tag).join(' '), mins: Math.round((S.t - arrived()) / 6) / 10, log: trail.join('; ') }; }
  const last = G.step?.id, end = S.t; if (S.ended) return { cond, level, seed, dead: 'ended early', notes }; O.ui.active?.close?.();
  if (S.over) return { cond, level, seed, dead: 'hurt: ' + S.events.findLast((e) => e.id === 'hurt')?.text + ' after ' + trail.join('; '), notes }; const now = window.__snap(O.P); O.openHandover(); if (sit.worry) for (const k of ['worryMedic', 'worryCAS']) O.afterCall(k); if (sit.skill?.id === 'abuse' && sit.skill.real && !sit.skill.child) O.afterCall('worryMedic'); await sleep(20); Object.assign(S.handing.f, window.__truth(sit).form(now, S.events)); O.finish(); await sleep(20);
  const m = S.debrief?.m; S.set.guide = false; if (!m) return { cond, level, seed, dead: 'no debrief', notes };
  return { cond, level, seed, last, place: sit.place + '/' + sit.spot, pose: sit.pose, loc: sit.base.loc, total: m.total, pass: m.pass && !notes.some((x) => /STUCK/.test(x)), crit: m.crit.map((c) => c.label), left: m.items.filter((i) => i.state !== 'done').map((i) => `${i.label}${i.state === 'late' ? ` (late ${Math.round(i.secs)}s)` : ''}`), notes: [...notes, ...(window.DUMP ? [JSON.stringify(S.events.filter((e) => e.id === 'pads').map((e) => e.at))] : [])], end: `${now.loc}`, mins: Math.round((end - arrived()) / 6) / 10, log: trail.join('; '), chat: S.chat.slice(-12), happened: S.events.filter((e) => e.text).map((e) => `${Math.round(e.t - arrived())} ${e.text}`) };
};
