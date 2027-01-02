// Who made the borrowed art and sounds. Read from the CREDITS.md files that ship beside them, so the list can't drift from what's used.
const FILES = [['opening', 'The opening film'], ['lessons', 'Lessons'], ['people', 'People, hair and clothes'], ['sounds', 'Lung sounds'], ['voices', 'People’s voices'], ['surfaces', 'Scanned surfaces, plants and furniture'], ['toronto', 'Toronto places'], ['places', 'Ground and floors'], ['models', 'Vehicles and street objects'], ['park', 'The park'], ['skies', 'Skies'], ['ui', 'Pictures, icons and type']];
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const line = (s) => esc(s).replace(/`([^`]+)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|\s)\*([^*\s][^*]*)\*/g, '$1<i>$2</i>').replace(/https?:\/\/[^\s|)&]+/g, (u) => { const link = u.replace(/[.,;]+$/, ''); return `<a href="${link}" target="_blank" rel="noopener">${link.replace(/^https?:\/\/(www\.)?/, '')}</a>${u.slice(link.length)}`; }).replace(/\((sja\.ca)\)/g, '(<a href="https://$1" target="_blank" rel="noopener">$1</a>)');
/** The little of Markdown those files use: headings, lists, tables and plain lines. */
export function toHTML(md) {
  const out = []; let table = null, list = null; const shut = () => { if (table) { out.push(`<table>${table.map((r, i) => `<tr>${r.map((c) => (i ? `<td>${line(c)}</td>` : `<th scope="col">${line(c)}</th>`)).join('')}</tr>`).join('')}</table>`); table = null; } if (list) { out.push(`<ul>${list.map((l) => `<li>${line(l)}</li>`).join('')}</ul>`); list = null; } };
  for (const l of md.split('\n')) {
    if (/^\|/.test(l)) { if (list) shut(); const c = l.trim().slice(1, -1).split('|').map((x) => x.trim()); if (!c.every((x) => /^:?-+:?$/.test(x))) (table ??= []).push(c); continue; }
    if (/^- /.test(l)) { if (table) shut(); (list ??= []).push(l.slice(2)); continue; } if (list && /^\s+\S/.test(l)) { list[list.length - 1] += ` ${l.trim()}`; continue; }
    shut(); if (/^# /.test(l) || !l.trim()) continue; out.push(/^#+ /.test(l) ? `<h4>${line(l.replace(/^#+ /, ''))}</h4>` : `<p>${line(l)}</p>`);
  }
  shut(); return out.join('');
}
let made = null;
export async function openCredits() {
  if (!made) {
    made = document.createElement('dialog'); made.id = 'credits'; made.className = 'paper'; made.setAttribute('aria-label', 'Credits'); made.innerHTML = '<header><h2>Credits</h2><button class="btn" autofocus>Close</button></header><div class="body"><p>Loading…</p></div>'; document.body.append(made);
    made.querySelector('button').onclick = () => made.close(); made.addEventListener('keydown', (e) => e.stopPropagation()); made.addEventListener('keyup', (e) => e.stopPropagation());
    const parts = await Promise.all((made.showModal(), FILES).map(async ([f, t]) => { try { const r = await fetch(`assets/${f}/CREDITS.md`); if (!r.ok) throw 0; return `<h3>${t}</h3>${toHTML(await r.text())}`; } catch { return `<h3>${t}</h3><p>This part didn’t load. Close this and open it again to retry.</p>`; } }));
    made.querySelector('.body').innerHTML = parts.join(''); if (parts.some((p) => /didn’t load/.test(p))) { const d = made; made = null; d.addEventListener('close', () => d.remove()); } return;
  }
  made.showModal();
}
