import { test } from 'node:test'; import assert from 'node:assert/strict'; import { makeRoom, crowding } from '../src/room.js';
const box = (x, z, hw, hd, yaw = 0) => ({ x, z, hw, hd, yaw }), at = (x, z, yaw = 0) => ({ x, z, yaw });
test('nothing moves when there is room', () => assert.equal(makeRoom(at(0, 0, 0.4), [box(3, 0, 0.5, 0.5)]), null));
test('someone inside a pillar, against a wall or under a bench is moved to clear ground', () => { for (const s of [[box(0, 0, 0.6, 0.6)], [box(-0.5, 0, 0.2, 9)], [box(0, 0.7, 1, 0.3)], [box(0, -1.2, 2, 0.1)]]) { const p = makeRoom(at(0, 0), s); assert.ok(p && crowding(p, s) < 1, JSON.stringify(p)); assert.ok(Math.hypot(p.x, p.z) < 2.2); } });
test('never to the other side of a wall, off the edge, or up a step', () => { const w = [box(0.45, 0, 0.1, 9), box(-2.6, 0, 0.1, 9)], p = makeRoom(at(0, 0), w, [-20, 20, -20, 20], (x, z) => z < 2); assert.ok(p.x < 0.35 && p.x > -2.5 && p.z < 2); });
test('in a narrow hall it does the best it can', () => { const w = [box(0.8, 0, 0.1, 9), box(-0.8, 0, 0.1, 9)], p = makeRoom(at(0, 0, 1.5), w); assert.ok(p && crowding(p, w) < crowding(at(0, 0, 1.5), w)); });
