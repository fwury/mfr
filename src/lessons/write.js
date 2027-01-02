// Small helpers for writing lessons. They return HTML; the text inside may use <b>. docs/learn-writing.md says how a lesson is put together.
/** Paragraphs. */
export const p = (...t) => t.map((x) => `<p>${x}</p>`).join('');
/** Short points. */
export const list = (...t) => `<ul class="pts">${t.map((x) => `<li>${x}</li>`).join('')}</ul>`;
/** Things done in order. Each one is a text, or [what to do, a detail]. */
export const steps = (...t) => `<ol class="steps">${t.map((x) => `<li><b>${[x].flat()[0]}</b>${Array.isArray(x) && x[1] ? `<small>${x[1]}</small>` : ''}</li>`).join('')}</ol>`;
/** Two or three things side by side. Each: [title, short note or '', [points]]. */
export const cols = (...t) => `<div class="sides">${t.map(([a, b, l]) => `<div><b>${a}</b>${b ? `<small>${b}</small>` : ''}<ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>`;
/** The one thing to remember from a page. At most one a page. */
export const key = (t) => `<p class="keep">${t}</p>`;
/** Doses or numbers worth seeing big: [big text, what it is]. Two to four. */
export const figures = (...t) => `<div class="doses">${t.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div>`;
