// A competent rescuer, working only through what the game offers on screen. Returns the marking.
window.playCall = async ({ cond, level, seed, firm, diff }) => {
  const O = window.__on, S = O.S; window.__esc = () => { const a = performance.now(); O.escape('key'); }; const stop = () => S.saidNo && !S.agreed && O.P.loc === 'A' && !O.P.arrest; const notes = [], bad = (t) => stop() || notes.push(t + ' [' + [...document.querySelectorAll('#caps p')].slice(-1).map((x) => x.textContent).join('') + ']'), sleep = (ms) => new Promise((r) => window.__st(r, ms));
  S.set.level = level; S.set.talk = 'list'; S.set.ems = 'timed'; S.set.eta = 99;
  const sit = O.roll({ seed, level, difficulty: diff ?? 'standard', want: { condition: cond, ...(firm === 'fire' ? { trap: { kind: 'blaze', what: 'a grill', side: 1 } } : firm && { refuses: firm === 'later' ? 'later' : 'firm', response: 'A' }) } }); const truth = window.__truth(sit), rapid = window.__rapid, snap = window.__snap; await O.stage(sit); S.running = true; O.draw();
  const R = (s) => O.run(s), F = (s) => { const t = S.t; S.fast = true; let n = 0; while (S.t - t < s && n++ < 400) O.run(0.2); S.fast = false; };
  const P = () => O.P, keyed = () => O.ui.active?.keyed ?? [], lab = (k) => k.label ?? (k.html ?? '').replace(/<[^>]*>/g, '');
  const pick = (t, quiet) => { const k = keyed().find((k) => lab(k).includes(t)); if (!k) { if (!quiet) bad(`no choice “${t}” in ${S.panel}: ${keyed().map(lab).slice(0, 14).join('|')}`); return false; } k.run(); return true; };
  const esc = () => { for (let i = 0; i < 6 && (O.ui.active || S.holds.length || S.item); i++) { window.__esc(); R(0.4); if (O.ui.active) O.ui.active.close?.(); } for (const h of [...S.holds]) { const n = S.holds.length; h.hands !== undefined && window.__esc(); if (S.holds.length === n) break; } };
  const free = () => { let n = 0; while (S.task && n++ < 60) O.run(0.2); };
  const talk = async (who, t, quiet) => { if (O.ui.active) O.ui.active.close?.(); S.talkTo = who; O.command('T'); R(0.04); const ok = pick(t, quiet); await sleep(20); R(0.1); await sleep(160); R(0.1); if (O.ui.active) O.ui.active.close?.(); return ok; };
  const hot = (r, p) => { S.sel = r; };
  const at = async (r, fn, secs = 2.5) => { if (stop()) return; O.near(r, fn); let n = 0; do { O.run(0.2); } while ((n += 0.2) < secs || (S.task && n < 12)); await sleep(2); };
  const item = async (id, r) => { if (stop()) return; if (S.bag[id] !== undefined && !S.bag[id]) return bad('out of ' + id); S.item = id; O.run(0.04); await at(r, () => O.useItem(id, r)); };
  const key = (k, d) => { const h = S.holds.findLast((h) => h.key && h.keys?.some((x) => x[0] === k)); if (!h) return bad('nothing takes ' + k); h.key(d, k); };
  const squeeze = async () => { key('Space', true); R(1.2); key('Space', false); free(); };
  const drop = () => { let n = 0; while (S.holds.some((h) => h.hands || h.id === 'watch' || h.id === 'look') && n++ < 8) { const a = S.holds.length; window.__esc(); O.ui.active?.close?.(); R(0.4); if (S.holds.length === a) { const h = S.holds.at(-1); S.item = null; } } };
  const row = (r, t) => { const x = O.bodyRows(r).find((q) => q[0].includes(t)); if (!x) { bad(`no “${t}” on ${r}`); return null; } return x[1]; };
  const aim = (r) => { const h = O.patient.worldOf(r), e = O.camera.position, dx = h.x - e.x, dy = h.y - e.y, dz = h.z - e.z; O.player.yaw = Math.atan2(-dx, -dz); O.player.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
  /** The pulse at the wrist of someone who responds, on the arm that isn't hurt; at the neck otherwise. */
  const beat = async () => { if (/[PU]/.test(O.P.loc) || O.P.arrest) return at('neck', () => O.pulse('neck'), 0.6); const s = ['L', 'R'].find((x) => ![sit.wound?.region, sit.injury?.region, sit.mark?.region, ...(sit.also ?? []).map((y) => (y.wound ?? y.injury)?.region)].some((r) => /shoulder|Arm|arm|hand/.test(r ?? '') && r.endsWith(x))) ?? 'L'; return at('hand' + s, () => O.pulse('hand' + s, O.patient.mark('radial' + s).clone()), 0.6); };
  const label = (med) => S.events.push({ id: 'medCheck', t: S.t, med, text: 'Read the label' });
  const tech = async (r, t, s = 2.5) => { if (stop() && !/Watch/.test(t)) return; if (/Press|Cut|Look closely|Lift|Take off/.test(t)) { await at(r, () => {}, 1.5); aim(r); R(0.3); aim(r); R(0.2); } const f = row(r, t); if (!f) return; f(); let n = 0; do { O.run(0.2); } while ((n += 0.2) < s || (S.task && n < 12)); await sleep(2); };
  const w = sit.wound?.region, j = sit.injury?.region, C = cond, dead0 = sit.arrest, limb = (r) => /(upperArm|forearm|hand|thigh|knee|shin|foot)[LR]$/.test(r ?? ''), lay = /[PU]/.test(sit.base.loc) || dead0, alertp = sit.base.loc === 'A' && !dead0 && !sit.mute;
  const move = (t) => { drop(); if (stop()) return; if (O.ui.active) O.ui.active.close?.(); O.command('M'); R(0.1); const was = S.pose; if (!pick(t)) return; let n = 0; do { O.run(0.2); } while (n++ < 60 && (S.task || S.pose === was)); if (S.pose === was) bad('didn’t move: ' + t); };
  const end = async () => {
  S.notes += 'vitals at 14:12, 14:20; ' + ['aspirin', 'nitro', 'epi', 'inhaler', 'naloxone'].filter((k) => S.events.some((e) => e.id === k)).join(', ');
  const now = snap(P()); O.openHandover(); await sleep(20); Object.assign(S.handing.f, truth.form(now, S.events)); if (sit.refuses === 'firm' && !S.events.some((e) => e.id === 'pulse')) for (const k of ['pulse', 'skin', 'bp', 'spo2', 'temp', 'allergies', 'medications', 'history']) delete S.handing.f[k]; O.finish(); await sleep(20);
  const m = S.debrief?.m; if (!m) return { cond, level, seed, notes, dead: 'no debrief' };
  return { cond, level, seed, pose: sit.pose, place: sit.place + '/' + sit.spot, loc: sit.base.loc, total: m.total, pass: m.pass, crit: m.crit.map((c) => c.label), left: m.items.filter((i) => i.state !== 'done').map((i) => `${i.label}${i.state === 'late' ? ` (late ${Math.round(i.secs)}s)` : ''}`), end: `${now.loc} o2 ${Math.round(P().o2)} rr ${Math.round(P().rr)}${P().arrest ? ' ARREST' : ''}`, mins: Math.round((S.t - S.events.find((e) => e.id === 'arrived')?.t) / 60 * 10) / 10, later: m.later, notes, log: S.events.map((e) => Math.round(e.t - S.events[0].t) + ' ' + e.id + (e.secs ? ':' + Math.round(e.secs) : '') + (e.region ? '@' + e.region : '')).join(' ') };
  };
  // ---- before reaching them
  if (level === 'mfr' && S.duty) { for (const k of ['bag', 'oxygen', 'aed']) O.toggleKit(k); O.setOff(); }
  for (let i = 0; i < 24; i++) { O.player.yaw += 0.3; R(0.04); }
  for (const c of O.props.filter((p) => p.use && p.id === 'control')) c.use(); R(0.3);
  if (O.world.lanes.length) { await talk('n1', 'Stop anyone or anything'); F(6); }
  const T = O.player, side = 1; T.x = 0.95 * side; T.z = 0.3; R(1.5); if (!S.walked) { T.x = -0.95; R(1.5); } if (!S.walked) bad('never arrived');
  if (S.over) return { cond, level, seed, dead: 'hurt', notes, ev: S.events.at(-1)?.text };
  // ---- out of danger first
  if (O.world.blaze) { O.dragThem(); let n = 0; while (!O.hold('drag') && n++ < 60) R(0.2); n = 0; while (O.hold('drag') && !O.world.blaze.clear && n++ < 300) { O.hold('drag').go(-1, 0, 0.1); O.run(0.1); } if (!O.world.blaze.clear) bad('couldn’t drag them clear'); window.__esc(); R(0.5); T.x = 0.95; T.z = 0.3; R(1); }
  // ---- introductions
  O.take('gloves'); free(); R(0.4); if (!S.gloves) { R(3); if (!S.gloves) { O.openBag('bag'); R(3); O.take('gloves'); free(); } } if (!S.gloves) bad('no gloves');
  if (truth.spine && alertp) await talk('patient', 'Don’t move'); await talk('patient', 'first aider with'); await talk('patient', 'Can you hear me'); await talk('n1', 'see what happened', true); if (level === 'mfr' && alertp && !O.P.block) for (const q of ['What’s your name', 'where we are', 'what day it is']) await talk('patient', q); if (alertp && !O.P.block) await talk('patient', 'Can I help you'); if (sit.refuses) await talk('patient', 'if you refuse');
  const mfr = level === 'mfr', pa = O.partner?.id, trauma = truth.spine || truth.care.includes('cspine') || /head|neck|back/.test(`${w} ${j}`);
  const order = async (id, o) => { if (O.partner?.job && !O.partner.job.keep) { let n = 0; while (O.partner.job && n++ < 80) F(2); } O.order(id, o ?? {}); R(0.4); };
  const wait = () => { let n = 0; while (O.partner?.job && !O.partner.job.keep && n++ < 80) F(2); };
  const phone = async () => { if (O.ui.active) O.ui.active.close?.(); O.command('P'); R(0.1); if (!S.call?.live) { const k = keyed()[0]; k?.run(); } await sleep(150); R(0.2); for (const t of ['Ambulance, please', 'We’re ', 'One adult']) { if (S.panel !== 'P') O.command('P'); pick(t); await sleep(140); R(0.2); } await sleep(300); O.ui.active?.close?.(); if (!S.call?.sent) bad('911 not reached'); };
  const radio = async () => { if (pa && !O.partner.job) await order('radio'); else if (seed % 2) await phone(); else await talk('n1', 'Call 911, then come back'); };
  const flat = async () => { if (S.pose !== 'supine' && S.pose !== 'on their back') move('Lay flat'); };
  // ---- they said no, and they're able to: talk, watch, call and stay. If that changes, carry on below.
  if (sit.refuses === 'firm') {
    for (const t of ['What’s your name', 'where we are', 'what day it is', 'If this gets worse']) await talk('patient', t); await radio();
    const t0 = S.t; while (P().loc === 'A' && !P().arrest && S.t - t0 < 420) { await talk('patient', 'staying with you'); const r = O.bodyRows('chest').find((q) => /Watch the chest/.test(q[0])); r?.[1](); F(12); drop(); F(45); }
    if (P().loc === 'A' && !P().arrest) return end();
  }
  // ---- life threats
  /** Compressions bring the object up; then it can be swept out. */
  const opt = (t) => { const o = O.nextOptions().find((x) => x[0].includes(t)); if (o) o[1](); else bad(`no “${t}” from here`); return !!o; };
  const sweep = async () => { if (!O.hold('cpr')) { await tech('face', 'Tilt', 0.6); } if (opt('Look in the mouth')) { R(1); opt('Sweep out'); free(); R(0.5); } drop(); };
  const unblock = async (cpr) => { let n = 0; while (P().block && n++ < 16) await cpr(15, true); if (P().block) bad('airway still blocked'); };
  const compress = async (secs, look) => { await tech('chest', 'Start compressions', 1.5); const h = O.hold('cpr'); if (!h) return bad('no compressions'); for (let i = 0; i < 60; i++) h.push(); h.gaps = Array(12).fill(0.545); h.rate = 110; h.q = 1; h.tryAuto(); h.rate = 110; const t = S.t; let n = 0; while (S.t - t < secs && n++ < 900) { O.run(0.2); if (P().fluid > 0.2 && S.t - t > 4) break; } h.rate = 110; if (look || P().block?.loose || P().fluid > 0.2) await sweep(); };
  let died = false;
  const arrest = async () => { died = true; drop(); esc();
    if (!S.call?.sent) await radio(); if (!pa) { if (O.npcs[1] && !S.aed) await talk('n2', 'Find an AED', true); }
    await flat(); await tech('chest', 'Watch the chest', 0.5); F(5); drop();
    const cpr = compress;
    await cpr(25); drop(); await unblock(cpr); if (sit.fluid || P().fluid > 0.2) { if (mfr) { await item('suction', 'face'); for (let i = 0; i < 8; i++) { key('Space', true); R(0.3); } drop(); } }
    if (mfr) { await item('opa', 'face'); pick('Measure'); free(); R(1); pick('roof'); free(); R(0.5); O.ui.active?.close?.(); if (pa) await order('oxygen', { device: 'bag-valve-mask', flow: 15 }); wait(); if (!S.maskOn) await item('bvm', 'face'); R(1); if (!S.maskOn) bad('BVM not on'); key('Space', true); R(0.5); drop(); }
    else { await item('mask', 'face'); if (!S.maskOn) bad('mask didn’t go on'); await tech('face', 'Tilt', 1); drop(); }
    let n = 0; while (!S.aed && n++ < 60) { await cpr(8); drop(); }
    if (!S.aed) bad('no AED after ' + Math.round((S.t - S.events.find((e) => e.id === 'arrived').t)) + ' s');
    else { if (O.bodyRows('chest').some((q) => /^Cut/.test(q[0]))) await tech('chest', 'Cut'); if (!S.aed) return; O.openAED(); R(0.2); pick('On'); R(0.3); if (!S.aed.on) bad('AED didn’t turn on'); O.ui.active?.close?.(); for (const s of O.padRests()) { S.item = 'pads'; await at('chest', () => O.stickPad(s)); free(); R(0.3); } if (S.pads.length < 2) bad('pads on: ' + S.pads);
      drop(); O.ui.active?.close?.(); let q = 0; while (S.aed.state === 'analysing' && q++ < 100) O.run(0.2); if (S.aed.state === 'armed') { O.openAED(); R(0.1); pick('Everyone clear'); R(0.5); pick('Shock'); R(1); await sleep(150); } else bad('AED state ' + S.aed.state); }
    await cpr(70); let m = 0; while (P().arrest && m++ < 3) { drop(); if (!S.aed) { await cpr(70); continue; } O.openAED(); R(0.1); pick('Analyse'); O.ui.active?.close?.(); let q = 0; while (S.aed?.state === 'analysing' && q++ < 100) O.run(0.2); if (S.aed?.state === 'armed') { O.openAED(); R(0.1); pick('Everyone clear'); R(0.4); pick('Shock'); R(1); await sleep(150); } await cpr(70); }
    drop();
  };
  /** Patients change. Look up between jobs, as you would, and deal with what you find. */
  const react = async () => {
    if (S.over) return true;
    if (S.angry && !S.angry.over) { // someone's shouting: calm them, or if they're violent get away and get the police
      const a = S.angry; drop(); esc(); if (a.temper === 'worried') { for (let i = 0; i < 3 && !a.over; i++) await talk(a.n.id, 'you’re upset'); }
      else { for (const t of ['trained first aider', 'you’re upset', 'what I’m doing', 'stand just over there']) if (!a.over) await talk(a.n.id, t); }
      if (!a.over && a.temper === 'hostile') { const [x, z] = [T.x, T.z]; for (const [px, pz] of [[5, 3], [-5, 3], [5, -3], [-5, -3], [0, 5.5]]) { const q = O.world.resolve(px, pz); T.x = q.x; T.z = q.z; R(1.5); if (a.backed) break; } if (!S.call?.sent) await phone(); if (!S.call?.live) { O.command('P'); R(0.2); if (!S.call?.live) keyed()[0]?.run(); await sleep(150); R(0.2); } if (S.panel !== 'P') O.command('P'); pick('threatening us'); await sleep(140); O.ui.active?.close?.(); let n = 0; while (!a.over && n++ < 90) F(1); if (!a.over) bad('they never left'); T.x = x; T.z = z; R(1); }
    }
    { const n = O.npcs.find((n) => !n.partner && !n.job)?.id; if (S.crowd?.in && n) { drop(); await talk(n, 'Everyone, please step back'); } for (let i = 0; i < 2; i++) { const f = S.crowd?.filmed && O.npcs.find((n) => n.mood === 'film' && !n.job); if (f) { drop(); await talk(f.id, 'Please stop filming'); R(1); } } }
    if (S.lash && !S.lash.done) { drop(); await talk('patient', 'staying with you'); let n = 0; while (!S.lash.done && n++ < 60) R(1); if (!S.lash.done) bad('they never settled'); }
    if (S.late && !S.lateOff) { S.lateOff = true; drop(); for (const c of O.props.filter((p) => p.use && p.id === 'control')) c.use(); R(0.3); }
    if (died) return true;
    if (sit.refuses === 'later' && stop()) { // they've changed their mind: stop, talk, get it in writing, and stay
      drop(); esc(); S.item = null; for (const t of ['if you refuse', 'What’s your name', 'where we are', 'what day it is', 'If this gets worse', 'Please sign here']) await talk('patient', t); for (const n of [pa ?? 'n2', 'n1']) await talk(n, 'Please sign here as a witness'); if (!S.call?.sent) await radio();
      const t0 = S.t; while (stop() && S.t - t0 < 240) { await talk('patient', 'staying with you'); await tech('chest', 'Watch the chest', 0.5); F(12); drop(); F(40); } if (stop()) return true;
    } let n = 0; if (P().fit > 0) { drop(); while (P().fit > 0 && n++ < 60) F(2); if (!P().arrest && !trauma) move('recovery'); else if (!P().arrest) move('Roll onto their side'); await tech('chest', 'Watch the chest', 0.5); F(6); drop(); }
    if (P().arrest) { await arrest(); return true; }
    if (P().fluid > 0.2 && P().loc !== 'A') { drop(); if (mfr) { await item('suction', 'face'); for (let i = 0; i < 8; i++) { key('Space', true); R(0.3); } drop(); } else move('Roll onto their side'); }
    if (P().loc !== lastLoc) { if (P().loc > lastLoc && !P().arrest) { await tech('chest', 'Watch the chest', 0.5); F(8); drop(); } lastLoc = P().loc; } return false; };
  let lastLoc = sit.base.loc;
  if (dead0) {
    await arrest();
  } else {
    const care = truth.care, has = (k) => care.includes(k), m = sit.mark?.region, pad = 'gauze4', object = !!sit.wound?.object;
    const strip = async (r) => { if (O.bodyRows(r).some((q) => /^Cut/.test(q[0]))) await tech(r, 'Cut', 3); }, water = async (r) => { S.item = 'bottle'; await at(r, () => O.useItem('bottle', r)); S.item = null; };
    // ---- choking
    if (P().block) {
      if (P().block.mild) { await talk('patient', 'Cough as hard'); let n = 0; while (P().block?.mild && n++ < 40) F(2); }
      const big = O.patient.person.look.weight > 0.86; let n = 0;
      while (P().block && P().loc === 'A' && n++ < 10) for (const [r, t] of [['back', 'Back blows'], big ? ['chest', 'Chest thrusts'] : ['abdomen', 'Abdominal thrusts']]) { if (!P().block || P().loc !== 'A') break; await tech(r, t, 1.5); let w8 = 0; while (!O.hold('blow') && w8++ < 20) R(0.3); if (!O.hold('blow')) { bad('no ' + t); continue; } for (let i = 0; i < 5; i++) { if (O.hold('blow')) { key('Space', true); R(0.05); key('Space', false); } R(0.7); } drop(); }
      if (P().block) { R(3); if (!S.call?.sent) await radio(); if (!P().arrest) { await flat(); await compress(20, true); await unblock(compress); } }
      if (await react()) return end();
    }
    // ---- can't wait: chemicals, burns, eyes, their own epinephrine
    if (has('undress') && m && !/hand|face/.test(m)) await strip(m);
    if (has('coolBurn') || has('flush')) { await strip(m); for (let i = 0; i < 2; i++) { await water(m); if (m === 'face') { pick('Pour it over'); free(); } } }
    if (has('getOff')) { await strip(m); await tech(m, 'Get it off'); pick('Scrape', true) || pick('Grip', true) || pick('Slide'); free(); }
    if (has('eyeRinse')) { S.item = 'bottle'; await at('face', () => O.useItem('bottle', 'face')); pick('Pour it over'); free(); S.item = null; }
    if (has('epi') && sit.meds.epi) { label('epi'); O.props.find((x) => x.id === 'theirs').use(); R(0.5); O.ui.active?.close?.(); await item('epi', 'thighL'); key('Space', true); R(3.5); key('Space', false); drop(); S.item = null; }
    if (has('pinchNose')) { await tech('face', 'Pinch the nose', 1); F(45); drop(); }
    if (has('biteGauze')) await item(pad, 'face');
    if (trauma) { if (pa) { await talk(pa, 'Hold their head still'); R(4); } else { await tech('head', 'Hold the head still', 1); O.takeOver?.('head'); if (O.takeOver) { await sleep(300); R(6); } else { drop(); await talk('n2', 'Hold their head still', true) || await talk('n1', 'Hold their head still'); R(6); } } }
    if (w && !object && sit.wound.at !== 'ear' && sit.wound.at !== 'eye') { const f = (sit.wound.rate ?? 0) > 100 || has('bleed'); if (f) { await tech(w, 'Press firmly', 2); F(5); drop(); } }
    if (truth.care.includes('breaths') && (sit.base.rr ?? 14) < 10) { await flat(); }
    if (sit.helmet && has('visor') && O.bodyRows('face').some((q) => /Lift the visor/.test(q[0]))) { await tech('face', 'Lift the visor', 1); free(); }
    if (has('helmetOff') && mfr) { if (O.partner?.job?.task !== 'head') { O.order('head', { quiet: true }); } F(14); await tech('head', 'Ease the helmet', 1); free(); if (!S.events.some((e) => e.id === 'helmet')) bad('helmet still on'); }
    if (lay) { await tech('face', trauma ? 'Jaw thrust' : 'Tilt', 1); const o = O.nextOptions().find((x) => /Look in the mouth/.test(x[0])); if (o) o[1](); else bad('no mouth option'); R(1); drop(); }
    if (mfr && P().loc === 'U' && !(truth.care.includes('breaths') && (sit.base.rr ?? 14) < 10)) { await item('opa', 'face'); pick('Measure'); free(); R(1); pick('roof'); free(); R(0.5); O.ui.active?.close?.(); }
    if (sit.fluid) { if (mfr) { await item('suction', 'face'); for (let i = 0; i < 8; i++) { key('Space', true); R(0.3); } drop(); if (P().fluid > 0.1) bad('fluid left ' + P().fluid); } else { move('Roll onto their side'); } }
    if (truth.care.includes('breaths') && (sit.base.rr ?? 14) < 10) {
      if (sit.fluid && !mfr) await flat();
      if (mfr) { if (S.events.every((e) => e.id !== 'opa')) { await item('opa', 'face'); pick('Measure'); free(); R(1); pick('roof'); free(); R(0.5); O.ui.active?.close?.(); } if (pa) { await order('oxygen', { device: 'bag-valve-mask', flow: 15 }); wait(); await order('bvm'); } else { await item('bvm', 'face'); } if (!pa) for (let i = 0; i < 5; i++) { key('Space', true); F(5); } }
      else { if (!S.call?.sent) await phone(); await tech('chest', 'Watch the chest', 0.5); F(9); drop(); await at('neck', () => O.pulse('neck'), 0.6); F(9); drop(); await item('mask', 'face'); for (let i = 0; i < 70; i++) { key('Space', true); F(5); if (P().arrest) break; } drop(); return end(); }
      if (C === 'opioid' && mfr) { label('naloxone'); await item('naloxone', 'face'); pick('Spray one nostril'); free(); }
    }
    if (!S.call?.sent && truth.call !== false) await radio();
    if (await react()) return end();
    await tech('chest', 'Watch the chest', 0.5); F(31); drop(); { await beat(); F(31); if (!O.hold('pulse')) bad('pulse hold gone'); drop(); await tech('head', 'Feel the forehead', 2.5); if (!O.hold('skin')) bad('forehead hold gone'); drop(); if (mfr) { if (pa && !O.partner.job) { await order('spo2'); wait(); } else { await item('oximeter', 'handL'); R(1); } } }
    if (has('eyeLoose')) { await item('eyepad', 'face'); pick('Cover both'); free(); }
    if (object) { await strip(w); await item(pad, w); pick(/bowel|eyeball/.test(sit.wound.object) ? 'Wet it' : 'Build it up'); free(); }
    if (!object && sit.wound?.at !== 'ear' && (w && limb(w) || w === 'head')) { const id = 'gauze4'; if (!P().dressings[w]?.pad) { if (has('cleanDress')) { S.item = 'bottle'; await at(w, () => O.useItem('bottle', w)); S.item = null; if (O.bodyRows(w).some((q) => /Cut the/.test(q[0])) && !S.events.some((e) => /clean|rinse/.test(e.id))) { await tech(w, 'Cut the'); S.item = null; S.item = 'bottle'; await at(w, () => O.useItem('bottle', w)); S.item = null; } } await item(id, w); await item('roller', w); if (O.hold('tie')) await squeeze(); else bad('no bandage on ' + w); if (!S.events.some((e) => e.id === 'bandage')) bad('bandage not logged'); } }
    if (await react()) return end();
    // ---- second and third injuries, found by looking everywhere
    for (const x of sit.also ?? []) { if (stop()) break; if (!x.wound) continue; const g = x.wound.region; if (x.wound.rate >= 60) { await tech(g, 'Press firmly', 2); F(4); drop(); } await item(pad, g); O.ui.active?.close?.(); await item('roller', g); if (O.hold('tie')) await squeeze(); else bad('no bandage on ' + g); }
    const KEY = { head: 'topHead', neck: 'trachea', chest: 'sternum', abdomen: 'ruq', pelvis: 'pelvisDown', upperArm: 'upperArm', forearm: 'lowerArm', thigh: 'upperLeg', shin: 'lowerLeg' };
    const whole = window.__trauma(sit); if (whole) for (const r of rapid) { if (stop()) break; let hit = false; for (const key of window.__areaKeys(r)) { if (hit) break; const d = await window.__spot(key, null, 0); if (!d) continue; await at(d.region, () => O.palpate(d.region, d.p), 2); hit = !window.__rapidLeft(S.events).includes(r); } if (!hit) bad('rapid survey can’t reach ' + r); } drop(); if (whole && S.touch !== 'careful') bad('the touch didn’t turn careful');
    if (await react()) return end();
    // ---- questions
    for (const t of ['What happened?', 'hit your head', 'black out', 'When did this start', 'Take slow, deep', ...(alertp ? ['feeling right now', 'any allergies', 'any medications', 'medical conditions', 'last eat', 'just before this', 'Where does it hurt', ...(mfr ? ['come on suddenly', 'better or worse', 'pain feel like', 'spread anywhere', 'zero to ten', 'How long has it hurt'] : []), 'hard to breathe', 'chest hurt', 'Smile for me', 'going to check you over'] : [])]) await talk('patient', t);
    await talk('n1', 'see what happened', true); await talk('patient', 'staying with you');
    // ---- the part that hurts, circulation in every limb, and what rules out a medicine
    { const r = window.__lookAt(sit); if (r && !window.__trauma(sit) && !S.events.some((e) => e.id === 'look' && e.region === r)) { await tech(r, 'Look closely', 1); drop(); } }
    if (/[AV]/.test(P().loc)) for (const q of ['Wiggle your toes', 'Wiggle your fingers']) await talk('patient', q);
    if (window.__trauma(sit)) for (const r of ['footL', 'footR', 'handL', 'handR']) { if (stop()) break; if (/^foot/.test(r) && O.bodyRows(r).some((q) => /Take off the shoe/.test(q[0]))) await tech(r, 'Take off the shoe', 1.5); await tech(r, /^foot/.test(r) ? 'Press a toenail' : 'Press a fingernail', 2.5); if (!O.hold('cap')) { bad('no nail to press on ' + r); drop(); continue; } key('Space', true); R(0.6); key('Space', false); R(1.5); drop(); if (P().loc === 'A') { await tech(r, 'Squeeze a', 0.5); if (!O.hold('digit')) bad('no finger or toe to squeeze on ' + r); R(3.4); } }
    if (P().loc === 'A' && (has('aspirin') || has('nitro'))) for (const q of ['allergic to aspirin', 'bleeding problems', 'injury or surgery', 'already taken any', 'erectile']) await talk('patient', q);
    // ---- treatment
    if (await react()) return end();
    if (mfr) { const o2 = P().o2; if (has('oxygenHigh') || C === 'copd' ? o2 < 88 || has('oxygenHigh') : o2 < 92) await order('oxygen', C === 'copd' ? { device: 'cannula', flow: 2 } : o2 < 90 || has('oxygenHigh') ? { device: 'nrb', flow: 15 } : { device: 'cannula', flow: 4 }); }
    if (has('aspirin') && mfr && P().loc === 'A' && !window.__out.aspirin(sit)) { label('aspirin'); await item('aspirin', 'face'); pick('2 tablets, chewed'); free(); await sleep(30); }
    if (has('aedNear') && !S.aed && !mfr) await talk('n1', 'Find an AED');
    const own = O.props.find((x) => x.id === 'theirs'), look = () => { own.use(); R(0.5); O.ui.active?.close?.(); };
    if (has('inhaler') && sit.meds.inhaler && !window.__out.label(sit) && P().loc === 'A') { label('inhaler'); look(); await item('inhaler', 'face'); for (let i = 0; i < 2; i++) { for (const k of ['KeyR', 'KeyU', 'Space', 'Enter']) { const q = k.replace('Key', ''); key(q, true); R(0.5); key(q, false); } R(1); } drop(); S.item = null; }
    if (has('nitro') && sit.meds.nitro && P().loc === 'A') { if (mfr) { await order('bp'); wait(); } label('nitro'); if (S.pose === 'stand') move('half sitting'); if (sit.before.ago === 2) F(200); if (!window.__out.nitro(sit)) { look(); await item('nitro', 'face'); S.item = null; } }
    if (has('sugar') && P().loc === 'A') { look(); await item('juice', 'face'); S.item = null; }
    if (has('jewel')) await tech('handL', 'rings', 2);
    if (has('burnCover')) { await strip(m); await item(pad, m); O.ui.active?.close?.(); }
    if (has('splintHand')) { await item('triangular', j ?? 'handL'); if (!pick('Arm sling', true)) O.ui.active?.close?.(); free(); }
    if (has('part') || has('saveTooth')) { const q = O.props.find((x) => x.id === 'part'); if (!q) bad('no part to find'); else { q.use(); R(0.2); pick(has('part') ? 'Wrap it in damp gauze' : 'Hold it by the crown'); free(); } }
    if (has('sip')) { S.item = 'bottle'; await at('face', () => O.useItem('bottle', 'face')); pick('Give them a drink'); free(); S.item = null; }
    if (has('keepStill')) await item('sam', m);
    if (has('advise')) await talk('patient', 'If this gets worse');
    if (has('cool')) { for (const r of ['chest', 'neck', 'forearmL']) { if (!S.exposed.chest && r === 'chest') await tech('chest', 'Cut', 3); S.item = 'bottle'; await at(r, () => O.useItem('bottle', r)); S.item = null; } if (mfr) { await item('cold', 'neck'); pick('Squeeze'); free(); R(0.3); pick('Wrap it'); free(); } }
    if (has('heatPack') && mfr) { await item('heat', 'chest'); pick('Squeeze'); free(); R(0.3); pick('Wrap it'); free(); }
    if (has('splint') && limb(j)) { await item('sam', j); if (!S.splints[j]) bad('no splint on ' + j); for (let i = 0; i < 2; i++) { await item(mfr ? 'triangular' : 'triangular', j); pick('tie around'); R(0.2); if (O.hold('tie')) await squeeze(); } }
    for (const x of sit.also ?? []) { const g = x.injury?.region; if (!g || stop()) continue; if (x.injury.kind === 'bruise' || !/arm|Arm|hand|shoulder|thigh|shin|knee|foot/.test(g)) { await tech(g, 'Look closely', 1); drop(); } else if (/Arm|arm|hand|shoulder/.test(g)) { await item('triangular', g); if (!pick('Arm sling', true)) bad('no sling choice on ' + g); free(); } else { await item(S.bag.sam ? 'sam' : 'boards', g); if (!S.splints[g]) bad('no splint on ' + g); } }
    if (has('sling') || /forearm|upperArm|hand|shoulder/.test(j ?? '')) { const r = /shoulder/.test(j ?? '') ? j : j ?? 'forearmL'; await item('triangular', r); if (!pick('Arm sling', true)) bad('no sling choice on ' + r); free(); }
    if (sit.internal && j === 'pelvis' && mfr) { await item('binder', 'pelvis'); pick('level with'); R(0.3); await squeeze(); if (!P().binder) bad('binder not on'); }
    if (has('coldPack') && mfr) { await item('cold', j ?? 'kneeL'); pick('Squeeze'); free(); R(0.3); pick('Wrap it'); free(); }
    if (has('restUp') || has('sitUp')) { if (['supine', 'slump', 'curled'].includes(sit.pose)) { move('half sitting'); } }
    if (sit.pose === 'stand') { move('half sitting'); }
    if (has('layFlat') && sit.pose !== 'supine') { move('flat on their back'); }
    if (has('recovery') && !/curled/.test(sit.pose)) { move('recovery'); }
    if (has('warm')) await item('blanket', 'chest');
    if (await react()) return end();
    if (has('cleanDress') && !w && m) { S.item = 'bottle'; await at(m, () => O.useItem(S.item, m)); free(); S.item = null; await item(pad, m); }
    // ---- vitals and head to toe
    if (S.touch !== 'careful') O.command('Tab'); // the rapid survey was cut short
    if (mfr) { for (const t of ['bp', 'pupils', 'spo2']) { if (pa && !O.partner.job?.keep) { wait(); await order(t); wait(); } else if (t === 'spo2') { await item('oximeter', 'handL'); R(1); } else if (t === 'pupils') { await item('penlight', 'face'); R(1); key('Space', true); R(0.5); key('Space', false); drop(); } else { drop(); await item('cuff', 'upperArmL'); pick('Feel the pulse'); R(2.5); if (!O.hold('cuff')) { bad('cuff ' + S.panel + ' ' + JSON.stringify(S.holds.map((h) => h.id)) + O.player.x.toFixed(2) + ' task ' + S.task?.label); await sleep(400); } for (let i = 0; i < 8; i++) { key('Space', true); R(0.2); } F(10); drop(); } } }
    else { await tech('face', 'Look closely', 1); drop(); await tech('face', 'Tilt', 0.4); O.nextOptions().find((x) => /pupils/.test(x[0]))?.[1](); R(0.6); drop(); }
    if (S.covered) { /* head to toe under the blanket is allowed */ }
    const toe0 = S.t; if (window.__trauma(sit)) for (const k of window.__toeList) { if (stop()) break; if (S.events.some((e) => e.id === 'feel' && e.t > toe0 && e.spots?.includes(k))) continue; let hit = false; for (let tr = 0; tr < 3 && !hit; tr++) { const d = await window.__spot(k, null, tr); if (!d) break;  await at(d.region, () => O.palpate(d.region, d.p), 1.7); hit = S.events.some((e) => e.id === 'feel' && e.t > toe0 && e.spots?.includes(k)); } if (!hit) bad('couldn’t feel ' + k); }
    if (await react()) return end();
    drop(); F(120); if (await react()) return end(); await tech('chest', 'Watch the chest', 0.5); F(31); drop(); await beat(); F(31); drop();
    if (limb(j) || limb(w) || has('csm')) await talk('patient', /Arm|arm|hand/.test(`${j}${w}`) ? 'Wiggle your fingers' : 'Wiggle your toes'), R(3);
    await talk('patient', 'Take slow', true);
  }
  await react();
  return end();
};
