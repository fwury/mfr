// The MFR partner and the equipment you bring. No graphics, so it can be tested on its own.
// The partner does what they're told, at a realistic speed, and reports what they measured or felt. They never say what it means or what to do next.
import { signs, bloodPressure, oximeter, OXYGEN } from './sim.js';

export const KIT = [
  { id: 'bag', name: 'First aid kit', has: 'dressings, bandages, splint, packs, blankets, tourniquet' },
  { id: 'oxygen', name: 'Oxygen kit', has: 'tank, masks, airways, suction, collar, binder, vitals, naloxone' },
  { id: 'aed', name: 'AED kit', has: 'AED and aspirin' },
];
export const kitName = (id) => KIT.find((k) => k.id === id).name.replace(/^[FO]/, (c) => c.toLowerCase());

const rhythm = (p) => (p.irregular ? 'irregular' : 'regular');
/** once: secs, then a report. keep: goes on until told to stop. needs: which bag. flat: only works lying down. */
export const TASKS = {
  pulse: { group: 'Check', label: 'Check their pulse and count it.', back: 'Checking the pulse.', secs: 30, region: 'handL', did: 'counted the pulse',
    report: (p) => { const s = signs(p); return p.arrest ? 'I can’t feel a pulse.' : `Pulse is ${Math.round(p.hr)}, ${rhythm(p)}${s.strength < 0.6 ? ' and weak' : ''}.${s.radial ? '' : ' Only at the neck. Nothing at the wrist.'}`; } },
  breathing: { group: 'Check', label: 'Count their breathing.', back: 'Counting breaths.', secs: 30, region: 'chest', did: 'counted the breathing',
    report: (p) => (p.gasping ? 'They gasp every so often. Nothing in between.' : p.arrest || p.rr < 1 ? 'I don’t see any breathing.' : `Breathing at ${Math.round(p.rr)}${p.depth < 0.75 ? ', shallow' : ''}.`) },
  bp: { group: 'Check', label: 'Take a blood pressure.', back: 'Taking a blood pressure.', secs: 45, needs: 'oxygen', region: 'upperArmL', did: 'took a blood pressure', report: (p) => { const b = bloodPressure(p); return b ? `BP is ${b[0]} over ${b[1]}.` : 'I can’t get a blood pressure.'; } },
  spo2: { group: 'Check', label: 'Put the oximeter on.', back: 'Oximeter going on.', secs: 12, needs: 'oxygen', region: 'handL', did: 'used the oximeter', report: (p) => { const o = oximeter(p); return o === null ? 'It won’t give me a steady reading.' : `Sat is ${o} percent${p.oxygen ? ` on ${p.oxygen.flow} litres` : ' on room air'}.`; } },
  pupils: { group: 'Check', label: 'Check their pupils with the penlight.', back: 'Checking pupils.', secs: 10, needs: ['bag', 'oxygen'], region: 'head', did: 'checked the pupils', report: (p) => { const s = signs(p).pupils; return s < 0.1 ? 'Both about two millimetres. They barely react.' : s > 0.7 ? 'Both wide, about seven millimetres. No reaction.' : 'Both about four millimetres, and they react.'; } },
  head: { group: 'Hold', label: 'Hold their head still.', keep: true, busy: 'I’ve got the head' },
  roll: { group: 'Hold', label: 'Help me log roll them, to look at the back.', keep: true, busy: 'I’m holding them on their side' },
  press: { group: 'Hold', label: 'Take over the pressure here.', keep: true, busy: 'I’m holding pressure' },
  tilt: { group: 'Hold', label: 'Tilt their head and lift the chin.', back: 'Head’s tilted, chin’s up.', keep: true, flat: true, region: 'face', busy: 'I’m holding the airway open', did: 'opened the airway with a head tilt' },
  jaw: { group: 'Hold', label: 'Do a jaw thrust.', back: 'Lifting the jaw.', keep: true, flat: true, region: 'face', busy: 'I’m holding the jaw forward', did: 'opened the airway with a jaw thrust' },
  seal: { group: 'Hold', label: 'Hold the mask on while I squeeze the bag.', back: 'I’ve got the seal.', keep: true, flat: true, needs: 'oxygen', region: 'face', busy: 'I’m holding the mask', did: 'held the mask seal' },
  cpr: { group: 'Treat', label: 'Start compressions.', back: 'Starting compressions.', keep: true, flat: true, region: 'chest', busy: 'I’m on compressions', did: 'started compressions' },
  bvm: { group: 'Treat', label: 'Breathe for them with the bag-valve-mask.', back: 'Bagging them now.', keep: true, flat: true, needs: 'oxygen', region: 'face', busy: 'I’m bagging', did: 'started bag-valve-mask breaths' },
  oxygen: { group: 'Treat', label: 'Give oxygen…', secs: 30, needs: 'oxygen', region: 'face', did: 'started oxygen' },
  opa: { group: 'Treat', label: 'Put in an OPA.', back: 'OPA going in.', secs: 15, needs: 'oxygen', region: 'face', did: 'tried an OPA' },
  npa: { group: 'Treat', label: 'Put in an NPA.', back: 'NPA going in.', secs: 20, needs: 'oxygen', region: 'face', did: 'tried an NPA' },
  suction: { group: 'Treat', label: 'Suction the mouth.', back: 'Suctioning.', secs: 15, needs: 'oxygen', region: 'face', did: 'suctioned the mouth' },
  collar: { group: 'Treat', label: 'Put a spinal collar on.', back: 'Collar going on.', secs: 30, needs: 'oxygen', region: 'neck', did: 'put a collar on' },
  binder: { group: 'Treat', label: 'Put the pelvic binder on.', back: 'Binder going on.', secs: 40, needs: 'oxygen', region: 'pelvis', did: 'put the pelvic binder on' },
  naloxone: { group: 'Treat', label: 'Give naloxone.', back: 'Naloxone, one spray in the nose.', secs: 12, needs: 'oxygen', region: 'face', did: 'gave naloxone' },
  aspirin: { group: 'Treat', label: 'Give aspirin.', back: 'Two chewable aspirin.', secs: 15, needs: 'aed', region: 'face', did: 'gave aspirin' },
  aedOn: { group: 'Treat', label: 'Get the AED on them.', back: 'AED going on.', secs: 25, needs: 'aed', flat: true, region: 'chest', did: 'put the AED on' },
  radio: { group: 'Call and fetch', label: 'Radio for an ambulance.', back: 'Calling it in.', secs: 20, did: 'radioed for an ambulance', report: () => 'Ambulance is on the way.' },
};
/** What oxygen order was meant, or a question back if it wasn't clear. */
export function oxygenOrder(device, flow) {
  const d = `${device ?? ''}`.toLowerCase().replace(/[^a-z]/g, ''), id = /cannula|prong/.test(d) ? 'cannula' : /nonre|rebreath|nrb/.test(d) ? 'nrb' : /bvm|bagvalve/.test(d) ? 'bvm' : null, f = parseFloat(flow);
  if (!id) return { ask: /simple/.test(d) ? 'We only carry a cannula, non-rebreathers and the bag-valve-mask. Which one?' : 'Which mask, and how many litres?' }; if (!Number.isFinite(f) || f <= 0) return { ask: `How many litres on the ${OXYGEN[id].name}?` }; if (f > 15) return { ask: 'It only goes up to 15. How many litres?' };
  return { device: id, flow: Math.round(f), back: `${OXYGEN[id].name[0].toUpperCase()}${OXYGEN[id].name.slice(1)} at ${Math.round(f)} litres.` };
}
/** Arms tire: good for about two minutes, then steadily worse. secs is how long they've been going. */
export const pushing = (secs) => Math.max(0.35, 0.95 - Math.max(0, secs - 120) / 260);
/** What can be done without letting go of what they're holding: same hands, a free hand that's already there, or only eyes and a voice. */
const TOGETHER = {
  head: ['jaw', 'breathing', 'radio'], tilt: ['breathing', 'pulse', 'radio', 'oxygen', 'opa', 'npa', 'suction', 'pupils', 'naloxone'], jaw: ['head', 'breathing', 'pulse', 'radio', 'oxygen'],
  seal: ['tilt', 'jaw', 'head', 'breathing', 'radio'], bvm: ['tilt', 'jaw', 'breathing', 'radio'], press: ['breathing', 'pulse', 'radio', 'spo2'], roll: ['breathing', 'radio'], cpr: ['radio'],
};
/** What they're holding becomes part of the next job, so nothing is let go of: a tilted head, then a mask on the face. */
const INTO = { tilt: ['bvm', 'seal', 'jaw'], jaw: ['bvm', 'seal', 'tilt'], head: ['seal'], bvm: ['seal'], seal: ['bvm'] };
/** Jobs that keep a mask on the face. */
export const MASKED = /^(seal|bvm)$/;
const DROPPING = { head: 'Letting go of the head.', tilt: 'Letting go of the airway.', jaw: 'Letting go of the jaw.', seal: 'Mask’s coming off.', bvm: 'Putting the bag down.', press: 'Coming off the wound.', roll: 'Laying them flat.', cpr: 'Stopping compressions.' };
/** A new order while they're holding something: 'with' it, or 'swap' to it. They never make you tell them to let go first. */
export const fits = (job, id, device) => (TOGETHER[job]?.includes(id) || (MASKED.test(job) && id === 'oxygen' && device === 'bvm') ? 'with' : 'swap');
/** How a new order goes with what they're doing. now and next are jobs: { task, keep, o }.
 *  start: nothing in the way. with: both at once. into: the new job takes the old one along. take: they start holding, and finish what they're in the middle of meanwhile.
 *  after: once this is done. swap: they let go, and come back to it after a short job. drop: this can't wait. */
export function plan(now, next) {
  const id = next.task, d = next.o?.device; if (!now) return 'start';
  if (now.keep) return fits(now.task, id, d) === 'with' ? 'with' : INTO[now.task]?.includes(id) ? 'into' : 'swap';
  if (now.type !== 'do') return 'drop'; if (next.keep && fits(id, now.task, now.o?.device) === 'with') return 'take';
  return !NOW.test(id) || (/^(opa|npa|suction|naloxone)$/.test(now.task) && /^(bvm|seal|tilt|jaw)$/.test(id)) ? 'after' : 'drop';
}
/** What they're still holding once they've gone over to a new job. */
export const carriedOver = (now, id) => [now.task, ...(now.also ?? []), ...(now.join ?? [])].filter((x, i, a) => x !== id && a.indexOf(x) === i && TASKS[x]?.keep && fits(id, x) === 'with');
/** Put a job in line. Short ones come before anything that goes on until they're told to stop, or they'd never be reached. */
export function enqueue(queue, job) {
  const k = queue.findIndex((q) => q.keep); if (k < 0) return [...queue, job]; if (!job.keep) return [...queue.slice(0, k), job, ...queue.slice(k)];
  const q = queue[k], how = plan(q, job), put = (x) => [...queue.slice(0, k), x, ...queue.slice(k + 1)]; return how === 'with' ? put({ ...q, join: [...(q.join ?? []), job.task] }) : how === 'into' ? put({ ...job, join: carriedOver(q, job.task) }) : put(job);
}
export const dropping = (job) => DROPPING[job] ?? '';
/** Orders that can't wait for what they're in the middle of. */
export const NOW = /^(cpr|bvm|seal|press|head|tilt|jaw|roll|aedOn|suction)$/;
/** Can they do it right now? Returns what they'd say if not. ctx: { kit: Set, flat } */
export function obstacle(id, { kit, flat }) {
  const t = TASKS[id];
  const need = [t.needs ?? []].flat(); if (need.length && !need.some((k) => kit.has(k))) return `We didn’t bring the ${kitName(need[0])}. Should I go back for it?`;
  if (t.flat && !flat) return 'I can’t do that until they’re flat on their back.'; return null;
}
