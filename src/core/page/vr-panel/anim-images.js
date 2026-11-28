// Animated pictures for the panels (canvas 2D): an animated GIF or WebP (a chat's emotes,
// cheers, GIFs) decoded once into its frames with the browser's ImageDecoder, and the frame
// for a given moment handed out for drawing. A canvas can't play an <img>'s animation itself
// (it draws the first frame), hence this. Knows nothing about any site.
//
//   ns.vrAnimImages.frame(url, nowMs, onReady) -> { image (an ImageBitmap to draw), animated
//     (more than one frame) } | null (not decoded yet, or it can't be: draw the still picture
//     instead). onReady(): called once when it has been decoded (to redraw).
//   ns.vrAnimImages.supported   false where the browser has no ImageDecoder
//
// Limits (a headset's memory and time): at most MAX_FRAMES frames are kept of one picture (the
// rest dropped, the animation looping over the ones kept), and at most MAX_PICTURES pictures
// (the longest unused forgotten first). Fetched with CORS, as the panels' other pictures.
(function (ns) {
  'use strict';

  const MAX_FRAMES = 90, MAX_PICTURES = 60, MIN_FRAME_MS = 20;
  const supported = typeof ImageDecoder === 'function' && typeof createImageBitmap === 'function';
  const cache = new Map();                                // url -> { state, frames: [{ image, end }], total, waiting: [fn], used }

  async function load(entry, url) {
    try {
      const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const type = (res.headers.get('content-type') || '').split(';')[0] || 'image/gif';
      if (!(await ImageDecoder.isTypeSupported(type))) throw new Error(`can't decode ${type}`);
      const decoder = new ImageDecoder({ data: await res.arrayBuffer(), type });
      await decoder.tracks.ready;
      const count = Math.min(MAX_FRAMES, (decoder.tracks.selectedTrack && decoder.tracks.selectedTrack.frameCount) || 1);
      let t = 0;
      for (let i = 0; i < count; i++) {
        const { image } = await decoder.decode({ frameIndex: i });
        const ms = Math.max(MIN_FRAME_MS, (image.duration || 100000) / 1000);   // (microseconds; a frame without one: 0.1 s)
        entry.frames.push({ image: await createImageBitmap(image), end: (t += ms) });
        image.close();
      }
      decoder.close();
      entry.total = t; entry.state = entry.frames.length ? 'ready' : 'failed';
    } catch (_) {
      entry.state = 'failed';                              // (drawn as its still picture)
    }
    for (const fn of entry.waiting.splice(0)) { try { fn(); } catch (_) { /* a redraw request */ } }
  }

  // Forget the pictures used longest ago, beyond MAX_PICTURES.
  function trim() {
    if (cache.size <= MAX_PICTURES) return;
    const old = [...cache.entries()].filter(([, e]) => e.state !== 'loading').sort((a, b) => a[1].used - b[1].used);
    for (const [url, e] of old.slice(0, cache.size - MAX_PICTURES)) { for (const f of e.frames) f.image.close(); cache.delete(url); }
  }

  function frame(url, nowMs, onReady) {
    if (!supported || !url) return null;
    let e = cache.get(url);
    if (!e) {
      e = { state: 'loading', frames: [], total: 0, waiting: [], used: nowMs };
      cache.set(url, e);
      load(e, url);
      trim();
    }
    e.used = nowMs;
    if (e.state === 'loading') { if (onReady && !e.waiting.includes(onReady)) e.waiting.push(onReady); return null; }
    if (e.state !== 'ready') return null;
    if (e.frames.length === 1) return { image: e.frames[0].image, animated: false };
    const t = nowMs % e.total;
    return { image: (e.frames.find(f => t < f.end) || e.frames[e.frames.length - 1]).image, animated: true };
  }

  ns.vrAnimImages = { frame, supported };
})(globalThis.__streamxr = globalThis.__streamxr || {});
