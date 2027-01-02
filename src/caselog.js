// The case log: every call you pass is kept under the injury or illness it was. Three different calls of a kind master it. No graphics, so it can be tested on its own.
import { CONDITIONS } from './situations.js';
import { GROUPS } from './calls.js';

export const MASTER = 3;
/** Calls named for what happened, not for what it did to them: these go under the injuries themselves, and anything listed here. */
const CAUSE = { crash: [], struck: [], height: [], stairs: [], sled: [], assault: [], walkedAway: ['spine'], dive: ['spine'], pinLeg: ['crush'], pinChest: ['crush'] };
/** Other tellings of the same injury. */
const SAME = { doubtful: 'wrist', helmetCrack: 'concussion' };
const BROKEN = { head: 'skull', neck: 'spine', back: 'spine', shoulder: 'shoulder', upperArm: 'humerus', forearm: 'wrist', hand: 'handBreak', chest: 'ribs', pelvis: 'pelvis', thigh: 'femur', shin: 'leg', foot: 'footBreak' };
const part = (r) => r.replace(/[LR]$/, '');
/** What an injury is called in the log. */
const wound = (w) => (part(w.region) === 'head' ? 'concussion' : w.rate >= 120 ? 'bleed' : w.rate >= 40 ? 'gash' : 'cut');
const injury = (x, internal) => (part(x.region) === 'abdomen' ? (internal ? 'belly' : 'bruising') : x.kind === 'bruise' ? 'bruising' : BROKEN[part(x.region)] ?? 'bruising');

/** The groups of the log, in order: each { id, name, list, pack? }. */
export const KINDS = GROUPS.map((g) => ({ ...g, ...({ crash: { name: 'Crush and blast injuries' }, violence: { name: 'Stabbings, shootings and bites' } })[g.id], list: g.list.filter((c) => !CAUSE[c] && !SAME[c]) }));
/** What a call counts as. items: its marking sheet. A second or third injury only counts if you found it and dealt with it. */
export function kindsOf(sit, items = []) {
  const c = sit.condition; if (!CONDITIONS[c]) return []; const out = CAUSE[c] ? [...CAUSE[c]] : [SAME[c] ?? c];
  if (CAUSE[c] && !/^(walkedAway|dive)$/.test(c)) { if (sit.injury) out.push(injury(sit.injury, sit.internal)); if (sit.wound) out.push(wound(sit.wound)); }
  for (const x of sit.also ?? []) { const at = (x.wound ?? x.injury).region; if (items.some((i) => i.site === at && i.state !== 'missed')) out.push(x.wound ? wound(x.wound) : injury(x.injury)); }
  return [...new Set(out)];
}
/** A call is written down as seed/condition/level. Ones from before levels were kept have no level, and count at both. */
const sort = (call) => { const m = /^(.*)\/(sfa|mfr)$/.exec(call); return m ? [m[1], m[2]] : [call, null]; };
/** How many different calls of a kind you've passed, at one level or at either. */
export const count = (log, k, level) => new Set((log[k] ?? []).map(sort).filter(([, l]) => !level || !l || l === level).map(([c]) => c)).size;
/** Put a passed call in the log: { kind: [the calls] }. The same call played again counts once. Gives the new log, and where each kind stands. */
export function enter(log, kinds, call) {
  const next = { ...log }, now = kinds.map((k) => { const was = count(next, k); if (!next[k]?.includes(call)) next[k] = [...(next[k] ?? []), call]; const n = count(next, k); return { kind: k, name: CONDITIONS[k].name, n, fresh: n > was }; }); return { log: next, now };
}
export const mastered = (log, k) => count(log, k) >= MASTER;
/** Calls passed before there was a log. Ones named for what happened are left out: what they were hurt by wasn't kept. */
export const fromPast = (past) => past.reduce((log, x, i) => (x.p && CONDITIONS[x.c] && !CAUSE[x.c] ? enter(log, kindsOf({ condition: x.c }), `old${i}`).log : log), {});
