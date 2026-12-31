// The MFR partner and the equipment you bring. No graphics, so it can be tested on its own.
// The partner does what they're told, at a realistic speed, and reports what they measured or felt. They never say what it means or what to do next.
import { signs, bloodPressure, oximeter, temperature, OXYGEN } from './sim.js';

export const KIT = [
  { id: 'bag', name: 'First aid bag', has: 'dressings, bandages, splint, shears, mask, blanket' },
  { id: 'oxygen', name: 'Oxygen bag', has: 'cylinder, cannula, masks, bag-valve-mask' },
  { id: 'aed', name: 'AED', has: 'pads, razor, towel' },
  { id: 'vitals', name: 'Vitals bag', has: 'BP cuff, stethoscope, oximeter, thermometer, penlight' },
];
export const kitName = (id) => KIT.find((k) => k.id === id).name.replace(/^[FOV]/, (c) => c.toLowerCase());
/** Every bag you carry slows you a little. */
export const pace = (n) => 1 - 0.085 * n;

const rhythm = (p) => (p.irregular ? 'irregular' : 'regular');
/** once: secs, then a report. keep: goes on until told to stop. needs: which bag. flat: only works lying down. */
export const TASKS = {
  pulse: { group: 'Check', label: 'Check their pulse and count it.', back: 'Checking the pulse.', secs: 30, region: 'handL', did: 'counted the pulse',
    report: (p) => { const s = signs(p); return p.arrest ? 'I can’t feel a pulse.' : `Pulse is ${Math.round(p.hr)}, ${rhythm(p)}${s.strength < 0.6 ? ' and weak' : ''}.${s.radial ? '' : ' Only at the neck. Nothing at the wrist.'}`; } },
  breathing: { group: 'Check', label: 'Count their breathing.', back: 'Counting breaths.', secs: 30, region: 'chest', did: 'counted the breathing',
    report: (p) => (p.arrest || p.rr < 1 ? 'I don’t see any breathing.' : `Breathing at ${Math.round(p.rr)}${p.depth < 0.75 ? ', shallow' : ''}.`) },
  bp: { group: 'Check', label: 'Take a blood pressure.', back: 'Taking a blood pressure.', secs: 45, needs: 'vitals', region: 'upperArmL', did: 'took a blood pressure', report: (p) => { const b = bloodPressure(p); return b ? `BP is ${b[0]} over ${b[1]}.` : 'I can’t get a blood pressure.'; } },
  spo2: { group: 'Check', label: 'Put the oximeter on.', back: 'Oximeter going on.', secs: 12, needs: 'vitals', region: 'handL', did: 'used the oximeter', report: (p) => { const o = oximeter(p); return o === null ? 'It won’t give me a steady reading.' : `Sat is ${o} percent${p.oxygen ? ` on ${p.oxygen.flow} litres` : ' on room air'}.`; } },
  temp: { group: 'Check', label: 'Take their temperature.', back: 'Getting a temperature.', secs: 15, needs: 'vitals', region: 'head', did: 'took a temperature', report: (p) => `Temperature’s ${temperature(p).toFixed(1)}.` },
  pupils: { group: 'Check', label: 'Check their pupils with the penlight.', back: 'Checking pupils.', secs: 10, needs: 'vitals', region: 'head', did: 'checked the pupils', report: (p) => { const s = signs(p).pupils; return s < 0.1 ? 'Both about one millimetre. They barely react.' : s > 0.7 ? 'Both wide, about seven millimetres. No reaction.' : 'Both about four millimetres, and they react.'; } },
  head: { group: 'Hold', label: 'Hold their head still.', keep: true, busy: 'I’ve got the head' },
  press: { group: 'Hold', label: 'Take over the pressure here.', keep: true, busy: 'I’m holding pressure' },
  cpr: { group: 'Treat', label: 'Start compressions.', back: 'Starting compressions.', keep: true, flat: true, region: 'chest', busy: 'I’m on compressions', did: 'started compressions' },
  bvm: { group: 'Treat', label: 'Breathe for them with the bag-valve-mask.', back: 'Bagging them now.', keep: true, flat: true, needs: 'oxygen', region: 'face', busy: 'I’m bagging', did: 'started bag-valve-mask breaths' },
  oxygen: { group: 'Treat', label: 'Give oxygen…', secs: 30, needs: 'oxygen', region: 'face', did: 'started oxygen' },
  aedOn: { group: 'Treat', label: 'Get the AED on them.', back: 'AED going on.', secs: 25, needs: 'aed', flat: true, region: 'chest', did: 'put the AED on' },
  radio: { group: 'Call and fetch', label: 'Radio for an ambulance.', back: 'Calling it in.', secs: 20, did: 'radioed for an ambulance', report: () => 'Ambulance is on the way.' },
};
/** What oxygen order was meant, or a question back if it wasn't clear. */
export function oxygenOrder(device, flow) {
  const d = `${device ?? ''}`.toLowerCase().replace(/[^a-z]/g, ''), id = /cannula|prong/.test(d) ? 'cannula' : /nonre|rebreath|nrb/.test(d) ? 'nonrebreather' : /simple|mask/.test(d) ? 'simple' : null, f = parseFloat(flow);
  if (!id) return { ask: 'Which mask, and how many litres?' }; if (!Number.isFinite(f) || f <= 0) return { ask: `How many litres on the ${OXYGEN[id].name}?` }; if (f > 15) return { ask: 'It only goes up to 15. How many litres?' };
  return { device: id, flow: Math.round(f), back: `${OXYGEN[id].name[0].toUpperCase()}${OXYGEN[id].name.slice(1)} at ${Math.round(f)} litres.` };
}
/** Arms tire: good for about two minutes, then steadily worse. secs is how long they've been going. */
export const pushing = (secs) => Math.max(0.35, 0.95 - Math.max(0, secs - 120) / 260);
/** Can they do it right now? Returns what they'd say if not. ctx: { kit: Set, flat, job } */
export function obstacle(id, { kit, flat, job }) {
  const t = TASKS[id], now = job && TASKS[job]; if (now?.keep) return `${now.busy}. Do you want me to let go?`;
  if (t.needs && !kit.has(t.needs)) return `We didn’t bring the ${kitName(t.needs)}. Should I go back for it?`;
  if (t.flat && !flat) return 'I can’t do that until they’re flat on their back.'; return null;
}
