// The filmed part of the opening: one video, fetched whole, so the wait has a true percentage and the film never stops to load. It has no sound of its own and follows the film's clock, which is the soundtrack's.
/** size: in bytes, for when the server doesn't say. progress(k): 0 to 1. stop(): true once nobody is waiting for it. end: when the film goes on without it, in seconds. Answers null if it was stopped. */
export async function loadReel({ url, size, end }, { progress = () => {}, stop = () => false } = {}) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); const total = Math.max(+r.headers.get('content-length') || 0, size || 1), from = r.body?.getReader?.(), parts = []; let got = 0;
  if (from) for (;;) { const { done, value } = await from.read(); if (stop()) { from.cancel().catch(() => {}); return null; } if (done) break; parts.push(value); got += value.length; progress(Math.min(1, got / total)); } else parts.push(await r.arrayBuffer());
  const src = URL.createObjectURL(new Blob(parts, { type: 'video/mp4' })), el = document.createElement('video'), box = document.createElement('div'); el.muted = el.defaultMuted = el.playsInline = el.disablePictureInPicture = true; el.setAttribute('playsinline', ''); el.preload = 'auto'; box.className = 'reel'; box.setAttribute('aria-hidden', 'true'); box.append(el); const give = () => { el.pause(); el.removeAttribute('src'); el.load(); URL.revokeObjectURL(src); };
  try { await new Promise((ok, no) => { el.oncanplaythrough = ok; el.onerror = () => no(new Error('This browser can’t play the video')); el.src = src; el.load(); setTimeout(ok, 5000); }); } catch (e) { give(); throw e; } // some phones don't get a video ready until it's played
  progress(1); let held = false, last = -9, broken = null; el.onerror = () => { broken = new Error('The video stopped'); };
  return { el, box, end,
    /** Keep the picture at this moment of the film: a little faster or slower when it's nearly right, a jump when it isn't. */
    sync(t) { if (broken) throw broken; if (held || t >= end) return; if (el.paused && !el.ended) el.play()?.catch?.((e) => { if (e.name !== 'AbortError') broken = e; }); if (el.seeking) return; const off = el.currentTime - t; if (Math.abs(off) > 0.3) { if (Math.abs(t - last) > 1) { last = t; el.currentTime = Math.min(end - 0.01, t + 0.05); } } else el.playbackRate = Math.max(0.9, Math.min(1.1, 1 - off)); },
    hold(on) { held = on; if (on) el.pause(); }, stop() { el.pause(); }, dispose: give };
}
