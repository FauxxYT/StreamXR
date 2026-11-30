// Drawing pieces shared by every panel style (canvas 2D), knowing nothing about any site:
// rounded rectangles, text wrapping, clock parsing, the badge registry, image loading, the
// M3 tabs, the hover ring and the generic card. A site fills cards and badges in through its
// provider (ARCHITECTURE.md).
//
// The generic card (what every card grid and the hover card draw):
//   { title, thumb (image url), corner (text in the thumbnail's bottom-right, e.g. "11:00"),
//     flags: [{ text, bg, fg (colour role specs, tokens.js resolve: e.g. 'primary',
//              'surface/0.75'), dot (a "●" before the text), matchWidth: [texts] (as wide as
//              the widest of these, so a set of flags lines up) }]  (top-left, left to right),
//     lines: [{ text, badge (a registered badge name) } | { pills: [text] }]  (grey lines under
//            the title; a video's stats in the interface language from viewsText() / agoText()
//            below; a pills line: small outlined pills, e.g. a stream's tags, as many as fit),
//     avatar (a picture URL: a small round picture left of the title, e.g. the channel; the
//             title and lines start after it; avatarName: its letter while it loads),
//     current (outlined in blue: the item playing now),
//     progress (0-1: how much of it you've watched, a bar along the thumbnail's bottom in
//               the brand colour (the site's theme); 0 or missing: no bar),
//     backdrop (with fit 'round': a picture behind the round one, dimmed, e.g. a banner),
//     fit ('contain': the whole picture, letterboxed, e.g. a product; 'round': a round picture
//          in the middle, e.g. a person or a channel (a letter until it loads); default:
//          cropped to fill),
//     icon (a Material Symbols name drawn in the middle of the thumbnail when there's no
//           picture, e.g. 'shuffle'),
//     quick: { icon, on } (a round button on the thumbnail's bottom-left while the card is
//            pointed at, e.g. Add to queue; region 'quick:<n>' for a card 'item:<n>'; on: done,
//            a check),
//     avatarAction (with avatar: the small picture is a button of its own, 'avatar:<n>' for a
//                   card 'item:<n>', e.g. opening the channel rather than the stream),
//     inert (just to look at: not clickable, no hover highlight) }
// Badges: a site registers its own (registerBadge); drawBadge(name) draws one if registered.
(function (ns) {
  'use strict';

  const TC = ns.vrTokens.color, TA = ns.vrTokens.alpha;   // design tokens (tokens.js)

  const FONT = 'Roboto, Arial, sans-serif';

  // Set g.font for `text` in a space `maxW` px wide: `weight` (e.g. '500 ' or '') at `size`
  // px, or smaller (down to minScale of it) if the text is too wide, as a translation can
  // be. Returns the text to draw: as given, or cut with "…" if even the smallest size is
  // too wide.
  function fitFont(g, text, maxW, size, weight = '', minScale = 0.6) {
    const font = s => `${weight}${s}px ${FONT}`;
    let t = String(text || '');
    g.font = font(size);
    const w = g.measureText(t).width;
    if (w <= maxW) return t;
    g.font = font(Math.max(size * minScale, size * maxW / w));
    if (g.measureText(t).width <= maxW) return t;
    while (t.length > 1 && g.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }

  // Rounded-rectangle path (the caller fills, strokes or clips it).
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  // A word wider than `width` cut into pieces that fit, between its characters (emoji kept
  // whole): [[piece, joinsWithSpace]] (the first piece joins with a space like a word, the
  // rest join without one). A word that fits is one piece.
  function pieces(g, word, width) {
    if (g.measureText(word).width <= width) return [[word, true]];
    const out = [];
    let part = '';
    for (const ch of Array.from(word)) {
      if (part && g.measureText(part + ch).width > width) { out.push([part, !out.length]); part = ''; }
      part += ch;
    }
    if (part) out.push([part, !out.length]);
    return out;
  }

  // Wrap text into at most `maxLines` lines that fit `width`, ending with … if cut. A word
  // too long for a line (e.g. a title written without spaces) breaks between its characters.
  function wrap(g, text, width, maxLines) {
    const words = [].concat(...String(text || '').split(/\s+/).map(w => pieces(g, w, width))), lines = [];
    const join = (a, [w, space]) => (a ? (space ? `${a} ${w}` : a + w) : w);
    let line = '';
    for (let i = 0; i < words.length; i++) {
      const test = join(line, words[i]);
      if (g.measureText(test).width <= width) { line = test; continue; }
      if (line) lines.push(line);
      line = words[i][0];
      if (lines.length === maxLines - 1) {
        let rest = words.slice(i + 1).reduce(join, line);
        if (g.measureText(rest).width > width) {
          const chars = Array.from(rest);                    // (by character: an emoji isn't split in half)
          while (chars.length > 1 && g.measureText(chars.join('') + '…').width > width) chars.pop();
          rest = chars.join('') + '…';
        }
        lines.push(rest);
        return lines;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  // "1:02:03" / "3:45" -> seconds (NaN if it isn't a clock time).
  function parseClock(text) {
    const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec((text || '').trim());
    return m ? (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]) : NaN;
  }

  // A card's stats in the interface language, from a site's plain values (any site: it gives
  // numbers, the shell the words):
  //   viewsText('1.2M') -> "1.2M views" ("1.2M vistas"); viewsText('5K', true) ->
  //     "5K watching" (a live stream's viewers). count: the site's number, as shown.
  //   agoText({ n: 3, unit: 'day', how }) -> "3 days ago" ("hace 3 días"); how: 'streamed'
  //     ("Streamed 3 days ago") | 'premiered' | null. unit: 'second' ... 'year'.
  const viewsText = (count, live) => ns.i18n.t(live ? 'card.watching' : 'card.views', { count });
  function agoText(v) {
    const ago = ns.i18n.ago(v.n, v.unit);
    return v.how ? ns.i18n.t(`card.${v.how}`, { ago }) : ago;
  }

  // Badges beside names (e.g. a verified channel): name -> { draw(g, x, y, size), extra }.
  // `extra` pixels are added to the size the caller asks for (a badge that needs to look
  // bigger than the others). Drawn centred on (x, y) in the current fill colour.
  const badges = new Map();
  const registerBadge = (name, draw, extra = 0) => { badges.set(name, { draw, extra }); };
  function drawBadge(g, name, x, y, size) {
    const b = badges.get(name);
    if (b) b.draw(g, x, y, size + b.extra);
  }

  // A card's standard height for a thumbnail `thumbH` tall and `lines` grey lines under the
  // title: the title at its full 2 lines, the lines, plus a small margin. Every card in a
  // grid is this tall, so the hover highlight covers any card's text.
  const cardHeight = (thumbH, lines = 2) => thumbH + 60 + 25 * lines;

  // Images and cards drawing on the 2D context `g`. onImageLoaded(): called when an image
  // finishes loading, so the caller redraws; limit: how many images to keep (default 160).
  // Returns { image(url), imagesReady(),
  // drawImageCover(img, x, y, w, h), drawImageContain(img, x, y, w, h), avatar(url, name, x, y, s),
  // drawCard(card, x, y, box, ui, regions, id), scrolling() (a pointed-at card's long line is
  // scrolling: keep redrawing) }.
  function createCardKit(g, onImageLoaded, limit = 160) {
    // Images (thumbnails, avatars, banners): loaded with CORS so the canvas stays usable as
    // a WebGL texture. Returns the image once loaded, else null (and starts loading it). If
    // the image server refuses, callers draw a plain placeholder. At most `limit` are kept
    // (the oldest go first): enough for everything one panel shows at once.
    const images = new Map();               // url -> { img, ok }
    function image(url) {
      if (!url) return null;
      let t = images.get(url);
      if (!t) {
        t = { img: new Image(), ok: false };
        t.img.crossOrigin = 'anonymous';
        t.img.onload = () => { t.ok = true; onImageLoaded(); };
        t.img.onerror = () => { t.ok = false; };
        t.img.src = url;
        images.set(url, t);
        if (images.size > limit) images.delete(images.keys().next().value);   // keep the cache small
      }
      return t.ok ? t.img : null;
    }
    // How many images have loaded (part of a redraw key, so new ones appear).
    const imagesReady = () => { let n = 0; for (const t of images.values()) if (t.ok) n++; return n; };

    // Draw `img` to fill the w x h box, cropping the middle of whatever doesn't fit (so a
    // vertical thumbnail or a wide banner fills the box without stretching).
    function drawImageCover(img, x, y, w, h) {
      const s = Math.max(w / img.width, h / img.height);
      const sw = w / s, sh = h / s;
      g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
    }

    // Draw all of `img` as large as fits in the w x h box, centred (the rest left as is).
    function drawImageContain(img, x, y, w, h) {
      const s = Math.min(w / img.width, h / img.height);
      const dw = img.width * s, dh = img.height * s;
      g.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    }

    // Round picture `s` px across at (x, y) (top-left), or a grey disc with the first letter
    // of `name` while there's none.
    function avatar(url, name, x, y, s) {
      g.save(); g.beginPath(); g.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2); g.clip();
      const img = url && image(url);
      if (img) drawImageCover(img, x, y, s, s);
      else {
        g.fillStyle = TC.outlineVariant; g.fillRect(x, y, s, s);
        g.fillStyle = TC.onSurface; g.font = `500 ${Math.round(s * 0.5)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(name || '?').replace(/^@/, '').charAt(0).toUpperCase(), x + s / 2, y + s / 2 + 1);
      }
      g.restore();
    }

    // A grey line too long for its card scrolls while the card is pointed at (only that card:
    // calmer than every card moving, and it's the one being read), the way the controls
    // panel's title does: still for SCROLL.holdMs, sliding to its end at SCROLL.speed px/s,
    // resting SCROLL.endMs, then back and again. Not pointed at, it's cut with "…" as before.
    // scrolling(): a line scrolled in the last draws (the style keeps redrawing meanwhile).
    const SCROLL = { holdMs: 1000, endMs: 1500, speed: 60 };
    const pointedSince = new Map();          // card id -> { since, seen } (ms)
    let lastScroll = -Infinity;
    function pointedFor(id, now) {
      let p = pointedSince.get(id);
      if (!p || now - p.seen > 250) { p = { since: now, seen: now }; pointedSince.set(id, p); }   // (a new pointing: from the start)
      p.seen = now;
      if (pointedSince.size > 64) pointedSince.delete(pointedSince.keys().next().value);
      return now - p.since;
    }
    function scrollOffset(overflow, t) {
      const slide = overflow / SCROLL.speed * 1000, cycle = SCROLL.holdMs + slide + SCROLL.endMs, u = t % cycle;
      return u < SCROLL.holdMs ? 0 : Math.min(overflow, (u - SCROLL.holdMs) / 1000 * SCROLL.speed);
    }
    const scrolling = () => performance.now() - lastScroll < 250;

    // One card (see the top of the file) at (x, y) in a box { w, h, thumbH }: thumbnail
    // with its corner text and flags, then the title (up to 2 lines) and the grey lines.
    // No tile at rest (like YouTube); the pointed-at card gets a tile 8 px around it and the
    // white ring (pressed: a 0.12 state layer and squarer corners). The whole card is one
    // clickable region `id` pushed onto `regions`; ui: { hover, pressed }.
    function drawCard(card, x, y, box, ui, regions, id) {
      const W_ = box.w, TH = box.thumbH, T = ns.vrTokens, P = T.m3;
      // Its quick button (card.quick, e.g. Add to queue): 'quick:<n>' for a card 'item:<n>', in the
      // thumbnail's bottom-left corner (the flags take the top), shown while the card or it is
      // pointed at; pushed first so it wins over the card under it.
      const quickId = card.quick && !card.inert ? `quick:${String(id).slice(String(id).indexOf(':') + 1)}` : null, QS = 48;
      const quickR = quickId ? { x: x + 8, y: y + TH - QS - (card.progress > 0 ? 14 : 8), w: QS, h: QS } : null;
      if (quickR) regions.push({ id: quickId, ...quickR });
      // Its small picture's own button (card.avatarAction, e.g. the channel): 'avatar:<n>', also
      // pushed before the card's own region.
      const avId = card.avatar && card.avatarAction && !card.inert ? `avatar:${String(id).slice(String(id).indexOf(':') + 1)}` : null;
      if (avId) regions.push({ id: avId, x: x - 6, y: y + TH + 4, w: 48, h: 48 });
      if (!card.inert) regions.push({ id, x, y, w: W_, h: box.h });
      // How far it's pointed at / pressed (motion.js: eased; 0 for a card just to look at).
      const own = card.inert ? { h: 0, p: 0 } : ns.vrMotion.of(ui, id), qm = quickId ? ns.vrMotion.of(ui, quickId) : { h: 0, p: 0 };
      const hv = Math.max(own.h, qm.h), pv = own.p;                 // (pointing at its quick button counts as pointing at it)
      const tileA = Math.min(1, Math.max(hv, pv));
      const tile = { x: x - 8, y: y - 8, w: W_ + 16, h: box.h + 16, r: Math.max(4, ns.vrMotion.lerp(T.shape.large, T.shape.medium, pv)) };
      if (tileA > 0.01) {
        const a0 = g.globalAlpha;
        g.globalAlpha = a0 * tileA;
        g.fillStyle = P.surfaceContainerHighest; roundRect(g, tile.x, tile.y, tile.w, tile.h, tile.r); g.fill();
        g.globalAlpha = a0;
        if (pv > 0.01) { g.fillStyle = T.m3Alpha('onSurface', 0.12 * Math.min(1, pv)); roundRect(g, tile.x, tile.y, tile.w, tile.h, tile.r); g.fill(); }
      }
      // Thumbnail (a grey box with a play triangle until it loads)
      g.save(); roundRect(g, x, y, W_, TH, T.shape.medium); g.clip();
      const img = image(card.thumb);
      if (card.fit === 'round') {                    // a round picture (a person) in the middle of the box
        const s = Math.round(TH * 0.8);
        g.fillStyle = TC.n17; g.fillRect(x, y, W_, TH);
        const back = card.backdrop && image(card.backdrop);   // (a picture behind it, dimmed: e.g. a channel's banner)
        if (back) { drawImageCover(back, x, y, W_, TH); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y, W_, TH); }
        avatar(card.thumb, card.title, x + (W_ - s) / 2, y + (TH - s) / 2, s);
      } else if (img && card.fit === 'contain') { g.fillStyle = TC.n17; g.fillRect(x, y, W_, TH); drawImageContain(img, x, y, W_, TH); }
      else if (img) drawImageCover(img, x, y, W_, TH);
      else if (card.icon) {                          // no picture, an icon instead (e.g. shuffle)
        g.fillStyle = TC.n17; g.fillRect(x, y, W_, TH);
        g.fillStyle = P.onSurfaceVariant; ns.vrSymbols.draw(g, card.icon, x + W_ / 2, y + TH / 2, Math.round(TH * 0.45), false);
      }
      else {
        g.fillStyle = TC.n17; g.fillRect(x, y, W_, TH);
        g.fillStyle = TC.outlineVariant; const cx = x + W_ / 2, cy = y + TH / 2;
        g.beginPath(); g.moveTo(cx - 16, cy - 22); g.lineTo(cx + 24, cy); g.lineTo(cx - 16, cy + 22); g.closePath(); g.fill();
      }
      // Watched so far: a light track along the bottom with the watched part in the brand colour
      // (inside the clip, so it follows the rounded corners).
      if (card.progress > 0) {
        const BAR = 6;
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, y + TH - BAR, W_, BAR);
        g.fillStyle = P.brand; g.fillRect(x, y + TH - BAR, W_ * Math.min(1, card.progress), BAR);
      }
      g.restore();
      // Corner text (bottom right) on a dark pill (above the watched bar).
      g.font = '500 20px Roboto, Arial, sans-serif'; g.textBaseline = 'middle';
      if (card.corner) {
        const tw = g.measureText(card.corner).width + 18, cy = y + TH - (card.progress > 0 ? 28 : 22);
        g.fillStyle = 'rgba(0,0,0,0.75)'; roundRect(g, x + W_ - tw - 8, cy - 14, tw, 28, 14); g.fill();
        g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.fillText(card.corner, x + W_ - tw / 2 - 8, cy + 1);
      }
      // The item playing now: a blue outline round the thumbnail.
      if (card.current) { g.strokeStyle = TC.tertiary; g.lineWidth = 4; roundRect(g, x - 2, y - 2, W_ + 4, TH + 4, 14); g.stroke(); }
      // Flags along the top-left, 26 px tall, 6 px apart.
      g.font = '600 18px Roboto, Arial, sans-serif';
      let fx = x + 8;
      for (const f of card.flags || []) {
        const fw = f.dot ? g.measureText(f.text).width + 34
          : (f.matchWidth ? Math.max(...f.matchWidth.map(t => g.measureText(t).width)) : g.measureText(f.text).width) + 16;
        g.fillStyle = ns.vrTokens.resolve(f.bg); roundRect(g, fx, y + 8, fw, 26, T.shape.small); g.fill();
        g.fillStyle = ns.vrTokens.resolve(f.fg);
        if (f.dot) {
          g.beginPath(); g.arc(fx + 13, y + 21, 4.5, 0, Math.PI * 2); g.fill();
          g.textAlign = 'left'; g.fillText(f.text, fx + 23, y + 22);
        } else { g.textAlign = 'center'; g.fillText(f.text, fx + fw / 2, y + 22); }
        fx += fw + 6;
      }
      // The quick button, while the card is pointed at: a round dark button with its icon
      // (filled in the brand colour once done, card.quick.on); itself pointed at: lighter, ringed.
      if (quickR && hv > 0.01) {
        const a0 = g.globalAlpha, cx = quickR.x + QS / 2, cy = quickR.y + QS / 2, on = !!card.quick.on;
        g.globalAlpha = a0 * Math.min(1, hv);
        g.fillStyle = on ? P.brand : qm.h > 0.01 ? 'rgba(40,40,40,0.92)' : 'rgba(0,0,0,0.75)';
        g.beginPath(); g.arc(cx, cy, QS / 2, 0, Math.PI * 2); g.fill();
        g.fillStyle = on ? P.onBrand : '#FFFFFF';
        ns.vrSymbols.draw(g, on ? 'check' : card.quick.icon, cx, cy, 28, on);
        g.globalAlpha = a0;
        hoverRing(g, quickR.x, quickR.y, QS, QS, QS / 2, qm.h);
      }

      // A small round picture left of the title (card.avatar, e.g. the channel): the title
      // and the lines then start after it.
      const AV = 36, ax = card.avatar ? AV + 12 : 0, X = x + ax, TW = W_ - ax;
      if (card.avatar) avatar(card.avatar, card.avatarName || card.title, x, y + TH + 10, AV);
      if (avId) hoverRing(g, x, y + TH + 10, AV, AV, AV / 2, ns.vrMotion.of(ui, avId).h);   // (its button pointed at: ringed)
      // Title (2 lines), then the grey lines (each with an optional badge after its text, or
      // a row of small pills: line.pills)
      g.textAlign = 'left'; g.textBaseline = 'top';
      g.fillStyle = P.onSurface; g.font = '500 22px Roboto, Arial, sans-serif';
      const lines = wrap(g, card.title, TW, 2);
      lines.forEach((l, i) => g.fillText(l, X, y + TH + 8 + i * 26));
      let ty = y + TH + 8 + lines.length * 26 + 2;
      g.fillStyle = P.onSurfaceVariant; g.font = '19px Roboto, Arial, sans-serif';
      // (pointed at: a line that doesn't fit scrolls instead of being cut; see SCROLL above)
      const now = performance.now(), pointed = !card.inert && hv > 0.5, since = pointed ? pointedFor(id, now) : 0;
      for (const line of card.lines || []) {
        if (line.pills) { drawPillLine(line.pills, X, ty, TW, pointed ? since : null); ty += 25; continue; }
        const room = TW - (line.badge ? 26 : 0), full = String(line.text || ''), overflow = g.measureText(full).width - room;
        if (pointed && overflow > 0) {
          const off = scrollOffset(overflow, since);
          g.save(); g.beginPath(); g.rect(X, ty - 4, TW, 30); g.clip();
          g.fillText(full, X - off, ty);
          if (line.badge) drawBadge(g, line.badge, X - off + g.measureText(full).width + 14, ns.vrGlyphs.textMiddle(g, ty), 17);
          g.restore();
          g.fillStyle = P.onSurfaceVariant; g.textBaseline = 'top'; g.font = '19px Roboto, Arial, sans-serif';
          lastScroll = now;
        } else {
          const text = wrap(g, full, room, 1)[0] || '';
          g.fillText(text, X, ty);
          if (line.badge && text) {
            drawBadge(g, line.badge, X + g.measureText(text).width + 14, ns.vrGlyphs.textMiddle(g, ty), 17);
            g.fillStyle = P.onSurfaceVariant; g.textBaseline = 'top';
          }
        }
        ty += 25;
      }
      hoverRing(g, tile.x, tile.y, tile.w, tile.h, tile.r, hv);
    }

    // A grey line made of small outlined pills (a card's line.pills: [text], e.g. a stream's
    // tags) from x, in the line's 25 px, cut at w (the one that doesn't fit shows in part, as
    // a long line of text is cut). While the card is pointed at (since: ms it has been) and
    // they don't all fit, they scroll instead, as a long grey line does (scrollOffset).
    function drawPillLine(pills, x, ty, w, since) {
      const P = ns.vrTokens.m3, H = 22;
      g.font = '16px Roboto, Arial, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
      const widths = pills.map(t => g.measureText(String(t)).width + 18);
      const total = widths.reduce((s, pw) => s + pw, 0) + 6 * Math.max(0, pills.length - 1);
      const over = total > w, scroll = since != null && over;
      let px = x;
      if (over) { g.save(); g.beginPath(); g.rect(x, ty, w, 25); g.clip(); }
      if (scroll) { px -= scrollOffset(total - w, since); lastScroll = performance.now(); }
      pills.forEach((t, i) => {
        const pw = widths[i];
        if (px < x + w) {                                // (past the cut: not drawn)
          g.strokeStyle = P.outlineVariant; g.lineWidth = 1.5; roundRect(g, px + 0.75, ty + 1.75, pw - 1.5, H - 1.5, H / 2); g.stroke();
          g.fillStyle = P.onSurfaceVariant; g.fillText(String(t), px + 9, ty + H / 2 + 2);
        }
        px += pw + 6;
      });
      if (over) g.restore();
      g.textBaseline = 'top'; g.font = '19px Roboto, Arial, sans-serif'; g.fillStyle = P.onSurfaceVariant;
    }

    return { image, imagesReady, drawImageCover, drawImageContain, avatar, drawCard, scrolling };
  }

  // A clickable control's background (M3 state layers): pressed (onSurface 16%), hovered
  // (onSurface 10%, or `hoverFill`), else `base`.
  const buttonFill = (id, ui, base, hoverFill = ns.vrTokens.m3Alpha('onSurface', 0.10)) =>
    ui.pressed === id ? ns.vrTokens.m3Alpha('onSurface', 0.16) : ui.hover === id ? hoverFill : base;

  // The M3 look for a plain clickable area (a list row, a link-like button): while pointed
  // at, an onSurface 8% state layer and the white ring; while pressed, 12%; both eased
  // (motion.js). Draws nothing at rest. Call it before the area's content.
  function hoverArea(g, id, ui, x, y, w, h, r) {
    const { h: hv, p: pv } = ns.vrMotion.of(ui, id);
    const a = 0.08 * hv + 0.04 * Math.min(1, pv);
    if (a < 0.002) return;
    g.fillStyle = ns.vrTokens.m3Alpha('onSurface', a); roundRect(g, x, y, w, h, r); g.fill();
    hoverRing(g, x, y, w, h, r, hv);
  }

  // An M3 filter chip: a rounded rectangle (shape.small) x, y, w, h; `on` = tonal
  // (secondaryContainer) with a check before the label, else outlined (outlineVariant);
  // pointed at: the white ring; pressed: a 0.12 state layer. Its region `id` is pushed onto
  // `regions`. chipWidth(g, label, on): the width it needs at 22 px.
  const CHIP_CHECK = 30;                                  // room for an `on` chip's check
  const chipWidth = (g, label, on) => { g.font = ns.vrTokens.font('labelLarge', 22); return g.measureText(label).width + 36 + (on ? CHIP_CHECK : 0); };
  function chip(g, regions, id, x, y, w, h, label, on, ui) {
    const T = ns.vrTokens, P = T.m3, r = T.shape.small, { h: hv, p: pv } = ns.vrMotion.of(ui, id);
    regions.push({ id, x, y, w, h });
    roundRect(g, x, y, w, h, r);
    if (on) { g.fillStyle = P.secondaryContainer; g.fill(); }
    else { g.strokeStyle = P.outlineVariant; g.lineWidth = 2; roundRect(g, x + 1, y + 1, w - 2, h - 2, r); g.stroke(); }
    const fg = on ? P.onSecondaryContainer : P.onSurfaceVariant;
    if (pv > 0.01) { g.fillStyle = fg; g.globalAlpha = 0.12 * Math.min(1, pv); roundRect(g, x, y, w, h, r); g.fill(); g.globalAlpha = 1; }
    g.fillStyle = fg; g.font = T.font('labelLarge', 22); g.textAlign = 'left'; g.textBaseline = 'middle';
    if (on) ns.vrSymbols.draw(g, 'check', x + 26, y + h / 2, 24, false);
    g.fillText(label, x + 18 + (on ? CHIP_CHECK : 0), y + h / 2 + 1);
    hoverRing(g, x, y, w, h, r, hv);
  }

  // An M3 chip that opens a dropdown (a sort, a language): outlined like a filter chip, its
  // label (the current choice) then a ▾ on its right; `open` (its menu showing): tonal.
  // dropChipWidth(g, label): the width it needs at 22 px.
  const DROP_ARROW = 30;                                  // room for the ▾
  const dropChipWidth = (g, label) => chipWidth(g, label, false) + DROP_ARROW;
  // (icon: a Material Symbols name drawn in the chevron's place, e.g. 'search' for a chip that
  // opens a search rather than a menu; default the chevron)
  function dropChip(g, regions, id, x, y, w, h, label, open, ui, icon = 'expand_more') {
    const T = ns.vrTokens, P = T.m3, r = T.shape.small, { h: hv, p: pv } = ns.vrMotion.of(ui, id);
    regions.push({ id, x, y, w, h });
    roundRect(g, x, y, w, h, r);
    if (open) { g.fillStyle = P.secondaryContainer; g.fill(); }
    else { g.strokeStyle = P.outlineVariant; g.lineWidth = 2; roundRect(g, x + 1, y + 1, w - 2, h - 2, r); g.stroke(); }
    const fg = open ? P.onSecondaryContainer : P.onSurfaceVariant;
    if (pv > 0.01) { g.fillStyle = fg; g.globalAlpha = 0.12 * Math.min(1, pv); roundRect(g, x, y, w, h, r); g.fill(); g.globalAlpha = 1; }
    g.fillStyle = fg; g.font = T.font('labelLarge', 22); g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(label, x + 18, y + h / 2 + 1);
    ns.vrSymbols.draw(g, icon, x + w - 12 - DROP_ARROW / 2 + 6, y + h / 2, 26, false);
    hoverRing(g, x, y, w, h, r, hv);
  }

  // The white ring around whatever the laser points at (Material 3 Expressive look, as on
  // the controls panel): 3 px, 5 px outside the rectangle x, y, w, h with corner radius r.
  // amount (0..1, default 1): how far it has faded in (motion.js); nothing drawn at 0.
  function hoverRing(g, x, y, w, h, r, amount = 1) {
    if (amount < 0.01) return;
    const a0 = g.globalAlpha;
    g.globalAlpha = a0 * Math.min(1, amount);
    g.strokeStyle = ns.vrTokens.m3.hoverRing; g.lineWidth = 3;
    roundRect(g, x - 5, y - 5, w + 10, h + 10, Math.max(0, r) + 5); g.stroke();
    g.globalAlpha = a0;
  }

  // A list of choices as bars (a poll's, a prediction's outcomes), from x, y, each w wide:
  // a rounded bar per choice, filled to its share once results show, yours outlined, its
  // text on the left and the share (or `right`) on the right. Returns the y after the last.
  // choices: [{ text, on (yours: outlined, bolder), percent (0-100, null: no results shown),
  //   color (optional spec, tokens.js resolve: the fill instead of the default grey / tertiary),
  //   right (optional text instead of the percentage) }]
  // o: { h (bar height, 44), gap (8), size (text px, 20), base (optional colour: the unfilled bar's
  //   colour, e.g. on a raised tile), idOf(k) -> a region id (clickable)
  //   or null, region(id, x, y, w, h) (adds a clickable area) }
  function choiceBars(g, x, y, w, choices, o, ui) {
    const T = ns.vrTokens, P = T.m3, PA = T.m3Alpha;
    const h = o.h || 44, gap = o.gap != null ? o.gap : 8, size = o.size || 20;
    choices.forEach((choice, k) => {
      const id = o.idOf ? o.idOf(k) : null, on = !!choice.on, shown = choice.percent != null;
      if (id && o.region) o.region(id, x, y, w, h);
      const hot = !!id && (ui.hover === id || ui.pressed === id);
      g.save(); roundRect(g, x, y, w, h, 10); g.clip();
      g.fillStyle = hot ? P.surfaceContainerHighest : o.base || P.surfaceContainerHigh; g.fillRect(x, y, w, h);
      if (shown) { g.fillStyle = choice.color ? T.resolve(choice.color) : on ? PA('tertiary', 0.45) : PA('onSurface', 0.16); g.fillRect(x, y, w * Math.min(100, choice.percent) / 100, h); }
      g.restore();
      if (on) { g.strokeStyle = P.tertiary; g.lineWidth = 2; roundRect(g, x + 1, y + 1, w - 2, h - 2, 9); g.stroke(); }
      if (id && ui.hover === id) hoverRing(g, x, y, w, h, 10);
      g.fillStyle = P.onSurface; g.font = `${on ? '500 ' : ''}${size}px ${FONT}`; g.textBaseline = 'middle';
      const pct = choice.right != null ? choice.right : shown ? `${Math.round(choice.percent)}%` : '';
      g.fillText(wrap(g, choice.text, w - 32 - (pct ? 70 : 0), 1)[0] || '', x + 16, y + h / 2);
      if (pct) { g.textAlign = 'right'; g.fillText(pct, x + w - 16, y + h / 2); g.textAlign = 'left'; }
      g.textBaseline = 'top';
      y += h + gap;
    });
    return y;
  }

  // An M3 button: a full-round pill x, y (top-left), w, h with an optional icon
  // (Material Symbols, 28 px) and label centred, its region `id` pushed onto `regions` when
  // enabled. opts: { icon, label, kind: 'tonal' (secondaryContainer, default) | 'filled' (the brand colour) |
  // 'danger' (errorContainer) | 'outlined', enabled (default true), faded (drawn at 38%; default: when not enabled) }.
  // Pointed at: the white ring; pressed: corners square up and a 0.12 state layer.
  function button(g, regions, id, x, y, w, h, opts, ui) {
    const T = ns.vrTokens, P = T.m3;
    const { icon, label, kind = 'tonal', enabled = true } = opts, faded = opts.faded != null ? opts.faded : !enabled;
    if (enabled) regions.push({ id, x, y, w, h });
    // Pointed at / pressed, eased (motion.js): the corners morph from full-round towards
    // shape.large as it's pressed (a little past, and back, with the spring's bounce).
    const { h: hv, p: pv } = enabled ? ns.vrMotion.of(ui, id) : { h: 0, p: 0 };
    const r = Math.max(2, ns.vrMotion.lerp(h / 2, Math.min(T.shape.large, h / 2), pv));
    const KINDS = { filled: [P.brand, P.onBrand], tonal: [P.secondaryContainer, P.onSecondaryContainer], danger: [P.errorContainer, P.onErrorContainer], outlined: [null, P.onSurface] };
    const [bg, fg] = KINDS[kind] || KINDS.tonal;
    const alpha = g.globalAlpha;
    if (faded) g.globalAlpha = alpha * 0.38;
    roundRect(g, x, y, w, h, r);
    if (bg) { g.fillStyle = bg; g.fill(); } else { g.strokeStyle = P.outline; g.lineWidth = 2; g.stroke(); }
    if (pv > 0.01) { g.fillStyle = fg; g.globalAlpha *= 0.12 * Math.min(1, pv); roundRect(g, x, y, w, h, r); g.fill(); g.globalAlpha = faded ? alpha * 0.38 : alpha; }
    g.fillStyle = fg; g.textBaseline = 'middle'; g.textAlign = 'left';
    const ICON = 28;
    const text = label ? fitFont(g, label, w - 32 - (icon ? ICON + 8 : 0), 22, '500 ') : '';
    const cw = (icon ? ICON : 0) + (icon && text ? 8 : 0) + (text ? g.measureText(text).width : 0);
    let cx = x + (w - cw) / 2;
    if (icon) { ns.vrSymbols.draw(g, icon, cx + ICON / 2, y + h / 2, ICON, false); cx += ICON + 8; }
    if (text) g.fillText(text, cx, y + h / 2 + 1);
    g.globalAlpha = alpha;
    hoverRing(g, x, y, w, h, r, hv);
  }

  // A row of M3 tabs: [{ id, label, icon (a Material Symbols name, optional) }], ids
  // 'tab:<id>', each pushed onto `regions`. The `active` one in onSurface (filled icon) with
  // a brand-colour indicator under its content, the others onSurfaceVariant; pointed
  // at: a faint tint and the white ring. opts: { x, y, h (the row, px), maxX (the row ends
  // before it), fill (equal widths across the row, up to 210 px each: M3 fixed tabs; else
  // each as wide as its content, shrinking text and padding until the row fits; if it still
  // doesn't and every tab has an icon, the tabs not chosen show their icon only) }. An icon
  // sits above the label when the row is at least 84 px tall, else beside it. Returns
  // where the row ends. opts.natural: every tab at its own full size, never shrunk (for a
  // row that slides: createStrip); opts.measure: draw nothing, just return the row's width.
  function drawTabs(g, list, active, ui, regions, opts) {
    const T = ns.vrTokens, P = T.m3;
    const { x: x0, y, h, maxX = g.canvas.width, fill = false, natural: full = false, measure = false } = opts;
    list = list || [];
    const stacked = h >= 84 && list.some(t => t.icon), ICON = stacked ? 34 : 28;
    let size = stacked ? 22 : 26, pad = 32;             // label px (stacked rows have the icon too)
    const labelW = t => { g.font = T.font('labelLarge', size); return g.measureText(t.label).width; };
    let compact = false;                                // icon only for the tabs not chosen
    const iconOnly = t => compact && t.id !== active;
    const natural = t => (iconOnly(t) ? ICON : stacked ? Math.max(labelW(t), ICON) : labelW(t) + (t.icon ? ICON + 10 : 0)) + pad;
    let widths;
    if (fill) widths = list.map(() => Math.min(210, (maxX - x0) / Math.max(1, list.length)));
    else if (full) widths = list.map(natural);
    else {
      const total = () => list.reduce((s, t) => s + natural(t), 0);
      while (total() > maxX - x0 && size > 18) { size--; pad = Math.max(18, pad - 2); }
      if (total() > maxX - x0 && !stacked && list.every(t => t.icon)) {
        compact = true; size = 26; pad = 32;             // then as big as fits again
        while (total() > maxX - x0 && size > 18) { size--; pad = Math.max(18, pad - 2); }
      }
      widths = list.map(natural);
      // Still too wide: every tab gives up the same share (their labels are cut to fit).
      const k = (maxX - x0) / widths.reduce((a, b) => a + b, 0);
      if (k < 1) widths = widths.map(w => w * k);
    }
    if (measure) return widths.reduce((a, b) => a + b, 0);
    let x = x0;
    g.textBaseline = 'middle';
    list.forEach((t, i) => {
      const id = `tab:${t.id}`, on = t.id === active, w = widths[i];
      regions.push({ id, x, y, w, h });
      hoverArea(g, id, ui, x + 4, y + 4, w - 8, h - 8, T.shape.large);   // tint and ring, eased
      // The label's size: the row's, or smaller to fit an equal-width tab.
      let s = size; g.font = T.font('labelLarge', s);
      while (s > 16 && g.measureText(t.label).width > w - 14 - (!stacked && t.icon ? ICON + 10 : 0)) g.font = T.font('labelLarge', --s);
      const room = w - 14 - (!stacked && t.icon ? ICON + 10 : 0);
      let label = t.label;
      while (label.length > 1 && g.measureText(label).width > room) label = label.slice(0, -2) + '…';
      const tw = iconOnly(t) ? 0 : g.measureText(label).width;
      g.fillStyle = on ? P.onSurface : P.onSurfaceVariant; g.textAlign = 'center';
      let contentW;
      if (stacked) {
        if (t.icon) ns.vrSymbols.draw(g, t.icon, x + w / 2, y + h / 2 - 15, ICON, on);
        g.fillText(label, x + w / 2, y + h / 2 + 22);
        contentW = Math.max(tw, ICON);
      } else {
        contentW = tw + (t.icon ? ICON + (tw ? 10 : 0) : 0);
        const cx = x + (w - contentW) / 2;
        if (t.icon) ns.vrSymbols.draw(g, t.icon, cx + ICON / 2, y + h / 2, ICON, on);
        if (tw) { g.textAlign = 'left'; g.fillText(label, cx + (t.icon ? ICON + 10 : 0), y + h / 2 + 1); }
      }
      if (on) {
        const iw = Math.min(w - 16, Math.max(48, contentW));
        g.fillStyle = P.brand; roundRect(g, x + (w - iw) / 2, y + h - 4, iw, 4, 2); g.fill();
      }
      x += w;
    });
    return x;
  }

  // A panel header's tabs (Queue, Info and Options): drawTabs from x = pad - 14, at y 16,
  // 52 tall, unless opts says otherwise (Options: taller, equal widths, with icons).
  function headerTabs(g, list, active, ui, regions, pad, opts = {}) {
    return drawTabs(g, list, active, ui, regions, { x: pad - 14, y: 16, h: 52, maxX: g.canvas.width - pad, ...opts });
  }

  // Hit test against a draw's regions ([{ id, x, y, w, h }], canvas px): the region at
  // (u, v) (0..1 from the top-left of a W x H canvas), first match wins, or null.
  // A row that can be wider than its room (tabs, chips) and slides sideways, like a
  // marquee: while the laser is near either end of it (STRIP.edge px, or past the end) and
  // there's more that way, it slides that way, faster the closer the laser is to the end.
  // Ends with more beyond them fade out. One per row, kept between draws.
  //   const strip = createStrip();
  //   strip.draw(g, regions, box, contentW, key, paint): box { x, y, w, h } is the row's room
  //     on the canvas; contentW how wide the row is; key changes when its contents do (back
  //     to the start, unless the new key only adds to the end of the old one; an empty key
  //     changes nothing). paint(ctx,
  //     regions, x) draws the row starting at x on ctx (canvas coordinates); a row that fits
  //     is painted straight onto g, else onto the strip's own canvas (shifted, faded, then
  //     copied in) and its regions are cut to what shows.
  //   strip.point(x, y): where the laser is on the panel (canvas px; called from hitTest).
  //   strip.moving() -> true while it's sliding (keep redrawing).
  const STRIP = { edge: 150, speed: 900, fade: 48, margin: 8, stale: 150 };   // px, px/s at the very end, px, px, ms
  function createStrip() {
    const cv = document.createElement('canvas'), sg = cv.getContext('2d');
    let offset = 0, max = 0, box = null, last = 0, lastKey = null, pointer = null;
    // How fast it should slide now (px/s; < 0: back towards the start), from the laser.
    function speed() {
      if (!box || max <= 0 || !pointer || performance.now() - pointer.at > STRIP.stale) return 0;
      const { x, y } = pointer, reach = 24;
      if (y < box.y - reach || y > box.y + box.h + reach || x < box.x - reach || x > box.x + box.w + reach) return 0;
      const toLeft = (box.x + STRIP.edge - x) / STRIP.edge, toRight = (x - (box.x + box.w - STRIP.edge)) / STRIP.edge;
      if (toLeft > 0 && offset > 0) return -STRIP.speed * Math.min(1, toLeft) ** 2;
      if (toRight > 0 && offset < max) return STRIP.speed * Math.min(1, toRight) ** 2;
      return 0;
    }
    function draw(g, regions, b, contentW, key, paint) {
      box = b; max = Math.max(0, contentW - b.w);
      // New contents: back to the start, unless they only added to the end (more pills arriving).
      // An empty row for a moment (e.g. a feed's chips while the picked chip's page loads)
      // changes nothing: the same row coming back keeps its place.
      if (key && key !== lastKey) { if (!(lastKey && key.startsWith(lastKey))) offset = 0; lastKey = key; }
      const now = performance.now(), dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      offset = Math.min(max, Math.max(0, offset + speed() * dt));
      if (max <= 0) { offset = 0; paint(g, regions, b.x); return; }
      const M = STRIP.margin;
      // (The strip's canvas reaches M past the row on every side, so the pointing ring round an
      // item at either end isn't cut.)
      if (cv.width !== b.w + M * 2 || cv.height !== b.h + M * 2) { cv.width = b.w + M * 2; cv.height = b.h + M * 2; }
      sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, cv.width, cv.height);
      sg.setTransform(1, 0, 0, 1, -(b.x - M), -(b.y - M));
      const local = [];
      paint(sg, local, b.x - offset);
      sg.setTransform(1, 0, 0, 1, 0, 0);
      // Fade the ends that have more beyond them.
      sg.globalCompositeOperation = 'destination-in';
      const grad = sg.createLinearGradient(0, 0, cv.width, 0), a = M / cv.width, f = (M + STRIP.fade) / cv.width;
      grad.addColorStop(offset > 0.5 ? a : 0, offset > 0.5 ? 'rgba(0,0,0,0)' : '#000'); grad.addColorStop(f, '#000');
      grad.addColorStop(1 - f, '#000'); grad.addColorStop(offset < max - 0.5 ? 1 - a : 1, offset < max - 0.5 ? 'rgba(0,0,0,0)' : '#000');
      sg.fillStyle = grad; sg.fillRect(0, 0, cv.width, cv.height);
      sg.globalCompositeOperation = 'source-over';
      g.drawImage(cv, b.x - M, b.y - M);
      for (const r of local) {
        const x0 = Math.max(r.x, b.x), x1 = Math.min(r.x + r.w, b.x + b.w);
        if (x1 - x0 > 12) regions.push({ ...r, x: x0, w: x1 - x0 });
      }
    }
    const point = (x, y) => { pointer = { x, y, at: performance.now() }; };
    return { draw, point, moving: () => speed() !== 0 };
  }

  // The control at (u, v) (0..1 across the canvas) in a style's `regions`, or null. A
  // control drawn smaller than TARGET px across reaches out to that size around its middle
  // (Android XR's 56 dp target, at the panels' layout density, ≈ 72 px) without changing its
  // look; where those reaches overlap or a point is near several, the nearest control wins,
  // and a point right on a control always picks it (the first one drawn, as before).
  const TARGET = 72;
  function regionAt(regions, u, v, W, H) {
    const x = u * W, y = v * H;
    for (const r of regions) if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
    let best = null, bestD = Infinity;
    for (const r of regions) {
      const padX = Math.max(0, (TARGET - r.w) / 2), padY = Math.max(0, (TARGET - r.h) / 2);
      if (!padX && !padY) continue;
      if (x < r.x - padX || x > r.x + r.w + padX || y < r.y - padY || y > r.y + r.h + padY) continue;
      const dx = Math.max(r.x - x, 0, x - r.x - r.w), dy = Math.max(r.y - y, 0, y - r.y - r.h);
      const d = dx * dx + dy * dy;
      if (d < bestD) { best = r; bestD = d; }
    }
    return best;
  }

  ns.vrKit = { FONT, fitFont, roundRect, wrap, parseClock, viewsText, agoText, registerBadge, drawBadge, cardHeight, createCardKit, buttonFill, hoverArea, hoverRing, choiceBars, button, chip, chipWidth, dropChip, dropChipWidth, drawTabs, headerTabs, createStrip, regionAt, TARGET };
})(globalThis.__streamxr = globalThis.__streamxr || {});
