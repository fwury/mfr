// Shop signs: what they say, how they're lettered, and where they hang. No two shops on a real street do it the same way.
// A look is { at, f, c, g, ... }:  at: where the name goes, one or more of
//   board (a painted board over the window), box (a lit plastic box), letters (cut-out letters on the woodwork), awning (on a deep awning), window (painted on the glass), blade (hanging over the sidewalk), tall (running up the front), wall (painted on the bricks), neon (glass tube in the window), none
// f: lettering, c: its colour, g: what's behind it. l2, f2, c2: a second line. alt, fa: the name in another script, side: that script at the left instead of above. fx: 'deep' | 'edge' | 'line'. h: height in metres. w: width, as a share of the front. left: starts at the left. say: what the blade says. round: a round blade. u: written in capitals
import * as THREE from 'three';

const PI = Math.PI, dice = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const seed = (t) => { let h = 7; for (const c of String(t)) h = (h * 31 + c.codePointAt(0)) % 2147483629; return h + 1; };

/* ---------- lettering ---------- */
const FACES = ['anton', 'oswald', 'bebas', 'black', 'geo', 'josefin', 'righteous', 'deco', 'fatslab', 'rokkitt', 'roman', 'playfair', 'fatface', 'book', 'brush', 'lobster', 'kaushan', 'formal', 'gothic', 'marker', 'typed', 'seventies', 'round', 'cooper', 'western', 'tube', 'thin', 'condensed', 'bungee', 'han', 'hansans', 'greek', 'hindi', 'urdu', 'tamil'];
const BACKUP = { han: '"Noto Serif TC", "Songti TC", PMingLiU, serif', hansans: '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif', typed: '"Courier New", monospace', brush: 'cursive', formal: 'cursive', kaushan: 'cursive', lobster: 'cursive', roman: 'Georgia, serif', playfair: 'Georgia, serif', fatface: 'Georgia, serif', book: 'Georgia, serif', greek: 'Georgia, serif', anton: 'Impact, sans-serif' };
/** Every lettering by name, for anything that's painted on a canvas. */
export const LETTERS = Object.fromEntries(FACES.map((f) => [f, `"Sign ${f}", ${BACKUP[f] ?? 'Archivo, Arial, sans-serif'}`]));
let loading = null;
/** Fetches the lettering, once. Without it the signs still read, in the computer's own typefaces. */
export const loadLetters = () => (loading ??= (async () => {
  try {
    const all = await (await fetch('assets/ui/signs.json')).json();
    await Promise.all(Object.entries(all).flatMap(([name, parts]) => parts.map(async (p) => { const [data, range] = [p].flat(), f = new FontFace(`Sign ${name}`, Uint8Array.from(atob(data), (c) => c.charCodeAt(0)), range ? { unicodeRange: range } : {}); document.fonts.add(await f.load()); })));
  } catch { loading = null; }
})());

const mix = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
/** One line of lettering, as large as fits in w by h, standing on the middle of the line. Returns how wide it came out. */
function line(g, t, x, y, w, h, { f = 'black', c = '#fff', g: ground = '#222', fx, space = 0, align = 'center', max = 1.55 } = {}) {
  const set = (s) => { g.font = `${s}px ${LETTERS[f] ?? LETTERS.black}`; g.letterSpacing = `${space * s}px`; }; set(100); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const m = g.measureText(t), up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent, wide = Math.max(1, m.width - space * 100), k = Math.min(w / wide, h / (up + down), (h * max) / 100), W = wide * k, X = align === 'left' ? x : x - W / 2, Y = y + ((up - down) * k) / 2; set(100 * k);
  const H = (up + down) * k; if (fx === 'deep') { const n = Math.max(2, Math.round(H * 0.055)); g.fillStyle = mix(c, '#000000', 0.55); for (let i = n; i > 0; i--) g.fillText(t, X + i, Y + i); } if (fx === 'drop') { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText(t, X + H * 0.05, Y + H * 0.06); }
  if (fx === 'edge') { g.lineJoin = 'round'; g.strokeStyle = mix(ground, '#ffffff', 0.9); g.lineWidth = Math.max(2, H * 0.14); g.strokeText(t, X, Y); } g.fillStyle = c; g.fillText(t, X, Y); if (fx === 'line') { g.strokeStyle = ground; g.lineWidth = Math.max(1, H * 0.035); g.save(); g.clip?.(); g.restore(); g.globalAlpha = 0.5; g.strokeText(t, X, Y); g.globalAlpha = 1; }
  g.letterSpacing = '0px'; return W;
}
/** The whole of a sign's wording in a space: another script above or beside, the name, and the second line under it. */
function wording(g, L, name, w, h, o = {}) {
  const t = L.u ? name.toUpperCase() : name, pad = o.pad ?? h * 0.12, c = { f: L.f, c: L.c, g: L.g, fx: o.fx ?? L.fx, space: L.space }, x0 = pad * 1.2, W = w - pad * 2.4, H = h - pad * 2, sub = o.sub === false ? null : L.l2;
  let x = x0, wide = W, top = pad, tall = H;
  if (L.alt && L.side) { const a = Math.min(W * 0.42, H * 1.02 * [...L.alt].length); line(g, L.alt, x + a / 2, h / 2, a, H * 0.9, { f: L.fa ?? 'han', c: L.ca ?? L.c, g: L.g, fx: L.fx === 'deep' ? null : L.fx }); x += a + pad * 1.4; wide -= a + pad * 1.4; } else if (L.alt) { const k = H * (L.ka ?? 0.46); line(g, L.alt, w / 2, top + k / 2, W, k * 0.94, { f: L.fa ?? 'han', c: L.ca ?? L.c, g: L.g, space: L.sa ?? 0.12 }); top += k + H * 0.05; tall -= k + H * 0.05; }
  const k2 = sub ? tall * (L.k2 ?? 0.27) : 0, hn = tall - (sub ? k2 + tall * 0.09 : 0), at = L.left ? { align: 'left' } : {}, cx = L.left ? x : x + wide / 2; line(g, t, cx, top + hn / 2, wide, hn, { ...c, ...at });
  if (sub) line(g, sub, cx, top + tall - k2 / 2, wide * 0.96, k2, { f: L.f2 ?? 'condensed', c: L.c2 ?? L.c, g: L.g, space: 0.05, ...at });
}
const weather = (g, w, h, s, k = 0.06) => { const r = dice(s); for (let i = 0; i < (w * h) / 1100; i++) { g.fillStyle = `rgba(${r() < 0.7 ? '30,24,16' : '255,250,240'},${r() * k})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 2 + r() * 10); } };

/* ---------- a look for a shop that wasn't given one ---------- */
const INKS = [['#fdf6e3', '#1f3b34'], ['#ffffff', '#b3261e'], ['#1b1b1b', '#f2e7cf'], ['#c01f26', '#fbfaf5'], ['#ffd34a', '#14181c'], ['#ffffff', '#1f4f8f'], ['#f7efe0', '#2b2b2d'], ['#123a6b', '#fbfaf5'], ['#f6e7c1', '#5b2333'], ['#1d6b43', '#fffdf4'], ['#fff4d6', '#c8571b'], ['#e8c77a', '#101314']];
const SUITS = { bakery: ['cooper', 'lobster', 'brush', 'rokkitt', 'playfair'], cafe: ['thin', 'josefin', 'kaushan', 'oswald', 'seventies', 'typed'], books: ['book', 'typed', 'playfair', 'rokkitt'], records: ['seventies', 'righteous', 'tube', 'bungee', 'anton'], clothes: ['geo', 'fatface', 'josefin', 'bebas', 'marker', 'playfair'], plants: ['cooper', 'round', 'thin', 'black'], guitars: ['western', 'fatslab', 'gothic', 'anton'], odds: ['black', 'anton', 'oswald', 'fatslab', 'condensed', 'round'] }, ANY = ['black', 'oswald', 'geo', 'bebas', 'rokkitt', 'righteous', 'deco', 'playfair', 'condensed', 'lobster'];
const title = (t) => (t === t.toUpperCase() ? t.toLowerCase().replace(/(^|[\s&’.(-])(\p{L})/gu, (m, a, b) => (a === '’' ? m : a + b.toUpperCase())) : t);
export function lookFor(name, goods, o = {}) {
  const r = dice(seed(name)), one = (l) => l[Math.floor(r() * l.length)]; r(); const [c, g] = o.awning ? ['#fffaf0', o.awning] : one(INKS), f = one(r() < 0.75 ? SUITS[goods] ?? ANY : ANY), q = r(), at = [o.awning ? (q < 0.6 ? 'awning' : 'window') : q < 0.34 ? 'board' : q < 0.52 ? 'box' : q < 0.7 ? 'letters' : q < 0.84 ? 'window' : q < 0.9 ? 'neon' : 'board'];
  if (o.blade || r() < 0.3) at.push('blade'); else if (r() < 0.12) at.push('tall'); if (at[0] === 'letters') return { at, f, c: new THREE.Color(o.front ?? '#24473b').getHSL({}, THREE.SRGBColorSpace).l > 0.45 ? '#1d1f22' : one(['#f6f1e2', '#ffffff', '#f1cf7a', '#d9dcdd']), g: o.front ?? '#24473b', fx: 'deep', u: r() < 0.6, w: 0.5 + r() * 0.4, left: r() < 0.25 };
  return { at, f, c, g, u: /anton|bebas|deco|oswald|tube|bungee|thin|condensed|josefin/.test(f) && r() < 0.8, h: one([0.62, 0.72, 0.9, 1.15]), w: one([0.72, 0.92, 1, 1]), fx: r() < 0.25 ? 'deep' : undefined, left: r() < 0.2, round: r() < 0.4 };
}

/* ---------- putting them up ---------- */
const put = (D, key, w, h, paint, px = 112) => D.names.cell(`${key}:${w.toFixed(2)}:${h.toFixed(2)}`, Math.round(Math.min(900, w * px)), Math.round(h * px), paint);
/** Everything that says what a shop is. at: the front's measurements { W, H, G, door, dw, floors, front, top of the windows above }, in the shopfront's own frame. Returns what the awning should be: null, or { deep: true, color }. */
export function shopSign(D, name, goods, at, o = {}) {
  const L = { ...(o.look ?? lookFor(name, goods, o)) }, on = (k) => L.at.includes(k), n = title(name), id = name, { W, door: dx, dw, front, floors } = at, far = at.far, r = dice(seed(name) + 5), lit = D.night || D.dusk, s = seed(name) % 999; L.c ??= '#ffffff'; L.g ??= front; L.f ??= 'black';
  if (on('board') || on('box')) {
    const h = Math.min(L.h ?? 0.66, 1.3), w = (W - 0.14) * (L.w ?? 0.94), box = on('box'), d = box ? 0.2 : 0.07, y = 2.9 + (h < 0.7 ? 0.02 : 0), z = h > 0.72 || box ? 0.24 : 0.03, x = L.left && w < W * 0.8 ? -(W - w) / 2 + 0.2 : 0;
    D.box(box ? 'matte' : 'gloss', w, h, d, box ? '#c9ccce' : mix(L.g, '#000000', 0.25), x, y, z + d / 2 - 0.02, far ? {} : { r: 0.012 });
    const q = put(D, `b${id}`, w - 0.06, h - 0.06, (g, A, B) => { g.fillStyle = L.g; g.fillRect(0, 0, A, B); if (L.g2) { g.fillStyle = L.g2; g.fillRect(0, B * 0.7, A, B * 0.3); } if (L.edge) { g.strokeStyle = L.edge; g.lineWidth = Math.max(2, B * 0.035); g.strokeRect(B * 0.06, B * 0.06, A - B * 0.12, B * 0.88); } wording(g, L, n, A, B); if (!box) weather(g, A, B, s); if (box && !far) { g.fillStyle = 'rgba(0,0,0,.13)'; for (let i = 1; i < Math.round((w * 110) / 170); i++) g.fillRect((i * A) / Math.round((w * 110) / 170), 0, 1.5, B); } }, far ? 60 : 112);
    D.card(box ? 'nameslit' : 'names', q, w - 0.06, h - 0.06, x, y + h / 2, z + d - 0.014);
  }
  if (on('letters')) { const h = Math.min(L.h ?? 0.52, 0.66), w = (W - 0.5) * (L.w ?? 0.8), x = L.left ? -(W - w) / 2 + 0.3 : 0, q = put(D, `l${id}`, w, h, (g, A, B) => wording(g, { ...L, fx: L.fx ?? 'deep' }, n, A, B, { pad: B * 0.04 })); D.card('names', q, w, h, x, 3.24, 0.06); }
  const panes = [[-W / 2 + 0.3, dx - dw / 2], [dx + dw / 2, W / 2 - 0.3]].map(([a, b]) => [(a + b) / 2, b - a]).filter((p) => p[1] > 0.9).sort((a, b) => b[1] - a[1]);
  if (!far && (on('window') || on('neon')) && panes.length) {
    const neon = on('neon'), pale = new THREE.Color(L.c).getHSL({}).l > 0.5, c = L.cw ?? (pale ? L.c : '#f7f3e6'), [x, w0] = panes[0], w = Math.min(w0 - 0.16, 3), h = Math.min(1.05, w * 0.5), q = put(D, `w${id}`, w, h, (g, A, B) => wording(g, { ...L, c: neon ? L.cn ?? '#ff4b3e' : c, g: '#1a1d1f', fx: neon ? null : 'drop', alt: L.side ? null : L.alt, l2: L.l2, c2: neon ? '#7fe3ff' : c }, n, A, B, { pad: 3 }), 130); D.card(neon ? 'neon' : 'names', q, w, h, x, 1.78, -0.035, neon ? { bright: lit ? 2.2 : 1.1 } : {});
  }
  if (!far && on('blade')) blade(D, L, n, id, W, lit);
  if (!far && on('tall') && floors > 1) { const t = [...(L.up ?? n.split(/\s+/).reduce((a, b) => (b.length > a.length && b.length < 12 ? b : a), '')).toUpperCase().replace(/[^\p{L}\d&]/gu, '')], h = Math.min(4.6, t.length * 0.44 + 0.2), x = W / 2 - 0.36, y = 4.15; D.box('gloss', 0.13, h, 0.62, mix(L.g, '#000000', 0.2), x, y, 0.5); for (const e of [-1, 1]) D.card('nameslit', put(D, `t${id}`, 0.58, h - 0.06, (g, A, B) => { g.fillStyle = L.g; g.fillRect(0, 0, A, B); g.strokeStyle = L.edge ?? L.c; g.lineWidth = 2; g.strokeRect(4, 4, A - 8, B - 8); t.forEach((ch, i) => line(g, ch, A / 2, ((i + 0.5) * (B - 14)) / t.length + 7, A * 0.66, ((B - 14) / t.length) * 0.78, { f: L.f, c: L.c, g: L.g })); }), 0.58, h - 0.06, x + e * 0.07, y + h / 2, 0.5, { ry: (e * PI) / 2 }); for (const q of [0.3, h - 0.3]) D.bar([x, y + q, 0], [x, y + q, 0.22], 0.025, '#2a2d2f'); }
  if (!far && on('wall') && floors > 1) { const w = W * 0.8, h = 0.86, q = put(D, `p${id}`, w, h, (g, A, B) => { wording(g, { ...L, fx: null, c: L.cp ?? '#efe6d2', l2: L.l2 }, n, A, B, { pad: 2 }); g.globalCompositeOperation = 'destination-out'; const k = dice(s); for (let i = 0; i < 420; i++) { g.globalAlpha = 0.5 + k() * 0.5; g.fillRect(k() * A, k() * B, 1 + k() * 4, 1 + k() * 2); } g.globalAlpha = 1; for (let y = 0; y < B; y += 8.3) g.fillRect(0, y, A, 1); g.globalCompositeOperation = 'source-over'; }); D.card('names', q, w, h, 0, 6.86, 0.012); }
  if (!far && D.at(1)) clutter(D, L, n, goods, panes, { ...at, r, lit, s, o });
  return on('awning') ? { deep: true, color: L.g, stripe: L.stripe, put: (w, slope, low) => { // slope: [middle y, middle z, length, tilt]
    D.card('names', put(D, `a${id}`, w * (L.w ?? 0.86), slope[2] * 0.72, (g, A, B) => wording(g, { ...L, fx: null, l2: null }, n, A, B, { pad: B * 0.06 }), far ? 60 : 112), w * (L.w ?? 0.86), slope[2] * 0.72, 0, slope[0] + 0.01, slope[1] + 0.012, { rx: slope[3] }); if (!far && (L.l2 || L.twice)) D.card('names', put(D, `v${id}`, w * 0.9, 0.17, (g, A, B) => line(g, L.l2 ?? n.toUpperCase(), A / 2, B / 2, A * 0.94, B * 0.84, { f: L.f2 ?? 'condensed', c: L.c2 ?? L.c, space: 0.12 })), w * 0.9, 0.17, 0, low[0], low[1]);
  } } : null;
}
/** A sign that hangs out over the sidewalk, with the same on both sides. */
function blade(D, L, n, id, W, lit) {
  const t = L.say ?? n, c = L.cb ?? L.c, g0 = L.gb ?? L.g, round = L.round, w = round ? 0.86 : L.slim ? 0.5 : Math.min(1.25, 0.6 + t.length * 0.045), h = round ? 0.86 : L.slim ? 1.25 : 0.6, x = (L.bx ?? 1) * (W / 2 - 0.55), y = 4.16, z = 0.3 + w / 2, q = put(D, `s${id}`, w, h, (g, A, B) => {
    g.fillStyle = mix(g0, '#000000', 0.45); if (round) { g.beginPath(); g.arc(A / 2, B / 2, A / 2 - 0.5, 0, 7); g.fill(); g.fillStyle = g0; g.beginPath(); g.arc(A / 2, B / 2, A / 2 - 4, 0, 7); g.fill(); } else { g.beginPath(); g.roundRect(0, 0, A, B, L.soft ? 14 : 2); g.fill(); g.fillStyle = g0; g.beginPath(); g.roundRect(3, 3, A - 6, B - 6, L.soft ? 12 : 1); g.fill(); }
    const words = t.split(/\s+/), rows = round || L.slim || (words.length > 1 && t.length > 9) ? words.reduce((a, v) => { const k = a.at(-1); if (k !== undefined && (k + ' ' + v).length <= (L.slim ? 7 : 10)) a[a.length - 1] = `${k} ${v}`; else a.push(v); return a; }, []) : [t], R = round ? 0.7 : 0.86, top = round ? 0.2 : 0.1, H = (1 - top * 2) / rows.length; rows.forEach((s, i) => line(g, L.u ? s.toUpperCase() : s, A / 2, B * (top + (i + 0.5) * H), A * R * (round && rows.length > 2 && i !== 1 ? 0.78 : 1), B * H * 0.84, { f: L.f, c, g: g0 }));
  }, 150);
  for (const e of [-1, 1]) D.card(L.glow ? 'nameslit' : 'names', q, w, h, x + e * 0.028, y, z, { ry: (e * PI) / 2 }); if (!round) D.box('matte', 0.045, h - 0.02, w - 0.02, mix(g0, '#000000', 0.4), x, y - h / 2 + 0.01, z); else D.put('matte', new THREE.CylinderGeometry(w / 2 - 0.01, w / 2 - 0.01, 0.045, 20).rotateZ(PI / 2), mix(g0, '#000000', 0.4), x, y, z);
  D.bar([x, y + h / 2 + 0.09, 0], [x, y + h / 2 + 0.09, z + w / 2], 0.017, '#1d1f21'); for (const k of [-0.32, 0.32]) D.bar([x, y + h / 2 + 0.09, z + k * w], [x, y + h / 2 - (round ? 0.06 : 0), z + k * w], 0.007, '#1d1f21'); D.bar([x, y + h / 2 + 0.42, 0], [x, y + h / 2 + 0.09, z * 0.9], 0.01, '#1d1f21');
}
const PAPER = ['#f6f2e4', '#ffe14d', '#f7c9d4', '#cfe6f5', '#ffffff', '#f2a93b', '#bfe3b4'];
/** What gathers in a shop's window: the number over the door, the hours, posters, an OPEN sign. */
function clutter(D, L, n, goods, panes, { door: dx, r, lit, s }) {
  const no = L.no ?? 100 + (s % 880); D.card('names', put(D, `n${no}`, 0.36, 0.15, (g, A, B) => line(g, String(no), A / 2, B / 2, A, B * 0.9, { f: ['geo', 'roman', 'black', 'oswald'][s % 4], c: '#f3ecd8' }), 120), 0.36, 0.15, dx, 2.5, -0.515);
  D.card('names', put(D, `h${s % 5}`, 0.26, 0.3, (g, A, B) => { ['HOURS', 'Mon–Fri 10–7', 'Sat 10–6', s % 2 ? 'Sun 12–5' : 'Sun closed'].forEach((t, i) => line(g, t, A / 2, B * (0.14 + i * 0.24), A * 0.94, B * 0.17, { f: 'condensed', c: '#f5f1e4' })); }, 190), 0.26, 0.3, dx, 1.62, -0.51);
  if (!panes.length) return; const [x, w] = panes.at(-1), [X, WW] = panes[0];
  if (r() < 0.42 && !L.at.includes('neon')) { const q = put(D, `open${s % 3}`, 0.5, 0.24, (g, A, B) => { g.lineWidth = 3; g.strokeStyle = ['#3fb8ff', '#ff3b30', '#3dff8c'][s % 3]; g.beginPath(); g.ellipse(A / 2, B / 2, A / 2 - 3, B / 2 - 3, 0, 0, 7); g.stroke(); line(g, 'Open', A / 2, B / 2, A * 0.7, B * 0.6, { f: s % 2 ? 'kaushan' : 'round', c: ['#ff4b3e', '#7fe3ff', '#ffdf6b'][s % 3] }); }, 150); D.card('neon', q, 0.5, 0.24, x + (w / 2 - 0.42) * (x > dx ? 1 : -1), 2.0, -0.03, { bright: lit ? 2 : 1.1 }); }
  const k = Math.floor(r() * 4); for (let i = 0; i < k; i++) { const c = PAPER[Math.floor(r() * 7)], W = 0.2 + r() * 0.16, H = W * (1.25 + r() * 0.25), v = Math.floor(r() * 5); D.card('names', put(D, `f${c}${v}`, 0.28, 0.38, (g, A, B) => { g.fillStyle = c; g.fillRect(0, 0, A, B); const ink = ['#1d1d1f', '#b3201c', '#1c4f8f', '#2f6b3a', '#5a2a6e'][v]; line(g, ['LIVE MUSIC', 'SALE', 'NOW HIRING', 'YARD SALE', 'LOST CAT'][v], A / 2, B * 0.17, A * 0.86, B * 0.2, { f: ['anton', 'black', 'geo', 'marker', 'typed'][v], c: ink }); g.fillStyle = ink; g.globalAlpha = 0.55; if (v % 2) g.fillRect(A * 0.2, B * 0.34, A * 0.6, B * 0.34); else { g.beginPath(); g.arc(A / 2, B * 0.5, A * 0.24, 0, 7); g.fill(); } for (let j = 0; j < 3; j++) g.fillRect(A * 0.14, B * (0.76 + j * 0.07), A * (0.5 + ((j * 7 + v) % 3) * 0.1), 1.6); g.globalAlpha = 1; }, 130), W, H, X + (r() - 0.5) * (WW - 0.6), 0.98 + r() * 0.2, -0.033, { rz: (r() - 0.5) * 0.08 }); }
  if (r() < 0.16 && WW > 1.5) D.card('names', put(D, `sale${s % 4}`, WW - 0.2, 0.26, (g, A, B) => { const [c, t, ink] = [['#d9231c', 'SALE  •  SALE  •  SALE', '#fff'], ['#ffdf2e', 'EVERYTHING MUST GO', '#c01a14'], ['#1f5fae', 'KEYS CUT WHILE YOU WAIT', '#fff'], ['#ffffff', 'UNDER NEW MANAGEMENT', '#1d1d1f']][s % 4]; g.fillStyle = c; g.fillRect(0, 0, A, B); line(g, t, A / 2, B / 2, A * 0.94, B * 0.72, { f: 'anton', c: ink }); }), WW - 0.2, 0.26, X, 2.5, -0.032);
}
