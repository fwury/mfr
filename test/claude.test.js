import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { connect } from '../src/claudeapi.js';
/** A stand-in for Anthropic's service: nothing here leaves the computer. */
async function service(answer, run) {
  const seen = [], s = createServer((q, r) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => {
    const json = (c, o) => { r.writeHead(c, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); }, err = (c, type, message) => json(c, { type: 'error', error: { type, message } });
    if (!/good/.test(q.headers.authorization ?? q.headers['x-api-key'])) return err(401, 'authentication_error', 'invalid x-api-key');
    if (q.url.startsWith('/v1/models')) return json(200, { has_more: false, data: [['a-opus-old', '2025-01-01'], ['a-opus-new', '2026-01-01'], ['a-haiku', '2026-01-01']].map(([id, d]) => ({ type: 'model', id, display_name: id, created_at: `${d}T00:00:00Z` })) });
    seen.push(JSON.parse(b)); if (answer.error) return err(...answer.error);
    r.writeHead(200, { 'content-type': 'text/event-stream' }); const ev = (t, o) => r.write(`event: ${t}\ndata: ${JSON.stringify({ type: t, ...o })}\n\n`);
    ev('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: 'x', content: [], stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } } }); ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
    for (const t of answer.parts) ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: t } }); ev('content_block_stop', { index: 0 }); ev('message_delta', { delta: { stop_reason: answer.stop ?? 'end_turn' }, usage: { output_tokens: 2 } }); ev('message_stop', {}); r.end();
  }); });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); try { await run(`http://127.0.0.1:${s.address().port}`, seen); } finally { s.closeAllConnections(); s.close(); }
}
test('a player’s own key: the newest model of each kind, words as they come, and the whole answer', () => service({ parts: ['patient | It ', 'hurts.'] }, async (baseURL, seen) => {
  const c = await connect('good', { baseURL }); assert.deepEqual(c.kinds.map((k) => k.kind), ['opus', 'haiku']); const so = [], r = await c.ai('opus')('Hello', { onText: ({ text }) => so.push(text) });
  assert.equal(r.text, 'patient | It hurts.'); assert.deepEqual(so, ['patient | It ', 'patient | It hurts.']); assert.equal(seen[0].model, 'a-opus-new'); assert.equal(seen[0].output_config.effort, 'low'); await c.ai('haiku')('Hi'); assert.equal(seen[1].model, 'a-haiku'); await c.ai('sonnet')('Hi'); assert.equal(seen[2].model, 'a-opus-new');
}));
test('what goes wrong has a name the menu can explain', async () => {
  await service({ parts: [] }, (baseURL) => assert.rejects(connect('wrong', { baseURL }), { code: 'bad_key' }));
  await service({ error: [400, 'invalid_request_error', 'Your credit balance is too low to access the API.'] }, async (baseURL) => assert.rejects((await connect('good', { baseURL })).ai('opus')('Hi'), { code: 'no_credit' }));
  await service({ parts: [], stop: 'refusal' }, async (baseURL) => assert.rejects((await connect('good', { baseURL })).ai('opus')('Hi'), { code: 'refused' }));
});
