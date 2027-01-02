import test from 'node:test';
import assert from 'node:assert/strict';
import { startFor, choiceOf, PRESETS } from '../src/render.js';

test('Automatic starts low on basic laptops, in the middle on newer ones, and high only with a real graphics card', () => {
  const at = (q, ...names) => names.forEach((n) => assert.equal(startFor(n), q, n));
  at('low', 'ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (Intel, Intel(R) HD Graphics 520 Direct3D11)', 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device), SwiftShader driver)', 'Microsoft Basic Render Driver');
  at('medium', 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x000046A6) Direct3D11)', 'ANGLE (Intel, Intel(R) Arc(TM) Graphics Direct3D11)', 'ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11)', 'ANGLE (AMD, AMD Radeon(TM) Vega 8 Graphics)', 'ANGLE (NVIDIA, NVIDIA GeForce MX450 Direct3D11)');
  at('high', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU Direct3D11)', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro, Unspecified Version)', 'ANGLE (AMD, AMD Radeon RX 6600M Direct3D11)', 'ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics Direct3D11)');
  at('medium', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', 'ANGLE (NVIDIA, NVIDIA GeForce GTX 1050 Ti Direct3D11)', 'ANGLE (AMD, Radeon RX 550 Series Direct3D11)', '') /* High costs more since the new light: not by default on these */;
  assert.equal(startFor('Apple GPU', { touch: true }), 'medium'); assert.equal(startFor('NVIDIA GeForce RTX 3060', { memory: 2 }), 'low');
});
test('a preset picked by hand stays, and one that was only the old default becomes Automatic', () => {
  assert.equal(choiceOf({}, false), 'auto'); assert.equal(choiceOf({ quality: 'high' }, false), 'auto'); assert.equal(choiceOf({ quality: 'high', byHand: true }, false), 'high'); assert.equal(choiceOf({ quality: 'low' }, false), 'low'); assert.equal(choiceOf({ quality: 'medium' }, true), 'auto'); assert.equal(choiceOf({ quality: 'medium' }, false), 'medium');
});
test('every preset has a limit on what it draws, however big the screen', () => { for (const p of Object.values(PRESETS)) assert.ok(p.pixels <= 5e6); assert.ok(PRESETS.low.pixels < PRESETS.medium.pixels); });
