// Safe medicine: what rules a medicine out, what the patient says when asked, and the six rights. No graphics.
import { allergicTo } from './gear.js';

const ASA = 'aspirin|\\basa\\b|ibuprofen|advil|nsaid';
const OTHERS = ['R. GAGNON', 'M. OKAFOR', 'P. LINDQVIST', 'T. SANDHU'];
/** Why someone can't have aspirin, apart from an allergy, and how they'd put it. */
const WHY = {
  gi: ['bleed', ['My stools have been black this week.', 'I threw up some blood yesterday.', 'I’ve got a bleeding ulcer.']],
  clot: ['bleed', ['I’ve got a bleeding disorder. I bruise at nothing.']],
  taken: ['taken', ['I chewed two low-dose aspirin when this started.', 'I had an aspirin about an hour ago.']],
  injury: ['injury', ['I had surgery on my stomach two weeks ago.', 'I fell off a ladder last week. My belly’s still sore.']],
};
/**
 * Rolled once for every patient, so the answers never show who has a problem.
 * noAsa: why aspirin is ruled out. before: their own nitroglycerin already taken. tag: what's on their pharmacy label.
 */
export function safety(id, meds, r, always = null) {
  const roll = r(), heart = /^(mi|angina)$/.test(id), pick = (a) => a[Math.floor(r() * a.length)];
  const noAsa = heart ? (roll < 0.06 ? 'gi' : roll < 0.09 ? 'clot' : roll < 0.15 ? 'taken' : roll < 0.18 ? 'injury' : null) : always;
  const n = r(), ago = r(), before = meds?.nitro && heart ? (n < 0.07 ? { n: 3, ago: 6 } : n < 0.4 ? { n: 1, ago: ago < 0.3 ? 2 : 8 + Math.floor(ago * 8) } : { n: 0 }) : { n: 0 };
  const l = r(), tag = { name: l < 0.05 ? pick(OTHERS) : null, exp: l > 0.95 ? '2023-05' : `202${8 + Math.floor(r() * 2)}-0${1 + Math.floor(r() * 9)}` };
  const say = { bleed: 'No, nothing like that.', injury: 'No.', taken: 'No, none today.' };
  if (noAsa) say[WHY[noAsa][0]] = pick(WHY[noAsa][1]);
  if (before.n) { const s = before.n > 1 ? 'Three sprays of my nitro. The last was about six minutes ago.' : `One spray of my nitro, ${before.ago === 2 ? 'two minutes' : `about ${before.ago} minutes`} ago.`; say.taken = noAsa === 'taken' ? `${say.taken} And ${s[0].toLowerCase()}${s.slice(1)}` : s; }
  return { noAsa, before, tag, say };
}
/** Why this patient can't have aspirin, or null. */
export const aspirinOut = (sit) => (allergicTo(sit.facts, ASA) ? 'allergy' : sit.age < 18 ? 'age' : sit.noAsa ?? null);
/** Why their own medicine can't be used, or null. Never applied to epinephrine: in anaphylaxis nothing else will do. */
export const labelOut = (sit) => (sit.tag?.name ? 'name' : /^20(1\d|2[0-5])/.test(sit.tag?.exp ?? '') ? 'expired' : null);
export const nitroOut = (sit) => (sit.edDrug ? 'drug' : (sit.before?.n ?? 0) >= 3 ? 'three' : allergicTo(sit.facts, 'nitro') ? 'allergy' : labelOut(sit));
export const REASON = {
  allergy: 'They’re allergic to it.', age: 'It’s only for people 18 and older.', gi: 'They had signs of bleeding in the stomach or bowel.', clot: 'They have a bleeding disorder.', taken: 'They’d already had some today.', injury: 'A recent injury or surgery could bleed inside.',
  drug: 'They’d taken an erectile dysfunction drug. Together the two can drop the blood pressure dangerously.', three: 'They’d already had all 3 doses.', name: 'The label had someone else’s name on it.', expired: 'It had expired.',
};

const MED = { aspirin: ['the aspirin', /aspirin|\basa\b/i], nitro: ['the nitroglycerin', /nitro/i], epi: ['the epinephrine', /epi/i], inhaler: ['the inhaler', /inhaler|puff|salbutamol|ventolin/i], naloxone: ['the naloxone', /naloxone|narcan/i] };
/** Everything in the notebook, as one text. */
export const noteText = (notes) => (typeof notes === 'string' ? notes : (notes ?? []).map((n) => [n.time, n.text].filter(Boolean).join(' ')).join('\n'));
/**
 * The six rights for one medicine: person, medication, amount, route, time, documentation. Returns what was missed, or null if it wasn't given.
 * l: { first, all }, notes: the notebook. Amount and route come from how it was given.
 */
export function sixRights(l, med, notes = []) {
  const e = l.first(med); if (!e) return null;
  const by = (ids, f = () => true) => !!l.first(ids, (x) => x.t <= e.t + 0.5 && f(x)), label = by('medCheck', (x) => x.med === med), able = !e.s || e.s.loc === 'A', kit = /aspirin|naloxone/.test(med);
  const R = {
    person: med === 'aspirin' ? !able || by(['asaQ', 'sampleA']) : kit || label,
    medication: label,
    amount: med === 'aspirin' ? e.tablets === undefined || e.tablets === 2 : med === 'nitro' ? l.all('nitro').every((x, i, a) => !i || x.t - a[i - 1].t >= 285) : true,
    route: med === 'aspirin' ? e.chewed !== false : med === 'epi' ? e.good !== false : med === 'naloxone' ? e.ok !== false : true,
    time: !able || !/aspirin|nitro/.test(med) || by('doseQ'),
    documentation: MED[med][1].test(noteText(notes)),
  };
  return { name: MED[med][0], at: e.t, missing: Object.keys(R).filter((k) => !R[k]), of: 6 };
}
