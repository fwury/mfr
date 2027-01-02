// Claude for a page outside claude.ai, with the player's own API key. Built by itself into assets/claude.js, and only fetched once someone connects.
// It looks like the one a claude.ai page is given: ai(prompt, { effort, onText, signal }) resolves with { text }, and errors have a code.
import Anthropic from '@anthropic-ai/sdk';
const CODE = (e) => (e instanceof Anthropic.AuthenticationError ? 'bad_key' : e instanceof Anthropic.PaymentRequiredError || (e instanceof Anthropic.BadRequestError && /credit balance/i.test(e.message)) ? 'no_credit' : e instanceof Anthropic.PermissionDeniedError ? 'no_access' : e instanceof Anthropic.RateLimitError ? 'rate_limited' : e instanceof Anthropic.APIConnectionError ? 'offline' : 'upstream_error');
const coded = (e, code = CODE(e)) => Object.assign(new Error(e?.message ?? code), { code });
export const KINDS = ['opus', 'sonnet', 'haiku'];
/** Check the key, and find the newest model of each kind it can use. Costs nothing. Resolves with { kinds, ai(kind) }. baseURL is for tests. */
export async function connect(key, { baseURL } = {}) {
  const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 1, timeout: 40000, ...(baseURL && { baseURL }) }), newest = {}; // "dangerously" is for sites that put their own key in the page: this one is the player's, typed in on their own device
  try { for await (const m of client.models.list({ limit: 100 })) { const k = KINDS.find((x) => m.id.includes(x)); if (k && !(newest[k]?.made >= m.created_at)) newest[k] = { id: m.id, name: m.display_name, made: m.created_at, effort: m.capabilities?.effort?.low?.supported !== false && m.capabilities?.effort?.supported !== false }; } } catch (e) { throw coded(e); }
  const kinds = KINDS.filter((k) => newest[k]).map((k) => ({ kind: k, name: newest[k].name })); if (!kinds.length) throw coded(new Error('no models'), 'no_access');
  return {
    kinds,
    ai: (kind) => async (prompt, { effort = 'low', onText, signal } = {}) => {
      const k = newest[kind] ? kind : kinds[0].kind, m = newest[k];
      try {
        const s = client.beta.messages.stream({ model: m.id, max_tokens: 8000, messages: [{ role: 'user', content: prompt }], ...(m.effort && { output_config: { effort } }), ...(k !== 'haiku' && { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }) }, { signal });
        if (onText) s.on('text', (_, text) => onText({ text })); const r = await s.finalMessage(); if (r.stop_reason === 'refusal') throw coded(new Error('refused'), 'refused');
        return { text: r.content.filter((x) => x.type === 'text').map((x) => x.text).join('') };
      } catch (e) { throw e.code && !(e instanceof Anthropic.APIError) ? e : coded(e); }
    },
  };
}
