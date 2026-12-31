import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { toHTML } from '../src/credits.js';

test('every credits file turns into clean HTML, with each CC BY work, its maker and a link', () => {
  for (const d of readdirSync('assets')) { const f = `assets/${d}/CREDITS.md`; if (!existsSync(f)) continue; const md = readFileSync(f, 'utf8'), h = toHTML(md); assert.ok(h.length > 100, f); assert.doesNotMatch(h, /undefined|\*\*|^\|/m); for (const [u] of md.matchAll(/https?:\/\/[^\s|)]+[^\s|).,;]/g)) assert.ok(h.includes(`href="${u}"`), u); }
  const people = toHTML(readFileSync('assets/people/CREDITS.md', 'utf8')); assert.match(people, /Elvaerwyn/); assert.ok(people.match(/<tr>/g).length > 15);
});
test('nothing in a file can become markup', () => assert.equal(toHTML('<img src=x onerror=1>'), '<p>&lt;img src=x onerror=1&gt;</p>'));
