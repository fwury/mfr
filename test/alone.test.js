import test from 'node:test';
import assert from 'node:assert/strict';
import { createAlone, does, thrust, tick, marks, fading, DOES, LIMIT } from '../src/alone.js';
const go = (ids, pushes = 0) => { const a = createAlone(() => 0.5); for (const id of ids) { does(a, id); tick(a, 2); } for (let i = 0; i < pushes; i++) { thrust(a); tick(a, 1); } return a; };
test('coughing, getting attention, then thrusts clears it, with full marks', () => { for (const how of ['fist', 'chair']) { const a = go(['cough', 'wave', how], 12); assert.equal(a.over, 'clear'); assert.ok(marks(a).every((m) => m[2])); assert.equal(fading(a), 0); } });
test('a solid edge works a little faster than a fist', () => assert.ok(go(['chair'], 12).pushes < go(['fist'], 12).pushes));
test('pushing on the breastbone never clears it', () => { const a = go(['low'], 40); assert.equal(a.over, null); assert.ok(!marks(a)[2][2] && !marks(a)[3][2]); });
test('water, the washroom and lying down cost time and marks, and doing nothing runs out', () => { for (const id of ['drink', 'washroom', 'lie']) { const a = go([id]); assert.ok(a.t > 6); assert.ok(!marks(a)[3][2]); } const a = createAlone(); for (let i = 0; i <= LIMIT; i++) tick(a, 1); assert.equal(a.over, 'out'); assert.equal(fading(a), 1); assert.equal(thrust(a), ''); });
test('every choice does something you can notice', () => { for (const [id] of DOES) assert.ok(does(createAlone(), id).length > 5, id); });
