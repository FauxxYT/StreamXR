// A chat (canvas 2D), drawn by the Info style's 'chat' content (info.js): rows oldest first,
// each a round picture, the author's name (in a colour, or on a coloured chip, with small
// badges before it) and the message flowing after it on the same line, words and pictures
// (emojis) wrapping together; highlighted messages as coloured cards (an amount, a header
// line, a sticker); notices in grey after an info icon; and a pinned message in a banner
// above the list. Knows nothing about any site: colours come as token specs (tokens.js
// resolve), pictures as URLs.
//
//   const chat = ns.vrStyleChat.create(g, kit, onImageLoaded);   kit: a card kit (kit.js) for the pictures
//   chat.setAnimation({ fps } | null), chat.animating()   animated pictures (a run's `anim`, an
//     animated GIF / WebP: anim-images.js) drawn at their frame for now, or still; animating():
//     the last draw showed one moving; chat.frameTick(): a number changing fps times a second while
//     animating, '' otherwise (for a redraw key)
//   chat.setScale(s)   the text's size (1: the usual; e.g. 1.2 bigger): names, messages,
//     emojis, badges and the grey lines grow, pictures and gaps don't
//   chat.layout(items, width) -> { rows: [{ item, y, h, lay }], height }   rows laid out
//     for a list `width` px wide (each item's layout is kept, by id and width)
//   chat.draw(lay, x0, top, view, ui, region)   the rows, the list's top at `top`, left edge
//     x0; only what's inside `view` ({ y, h }). Optional ui ({ hover, pressed }) and
//     region(id, x, y, w, h) (adds a clickable area; the caller keeps it inside the view): a
//     row with `actions` becomes an area 'msg:<item id>' and, while pointed at, shows its
//     actions as small buttons '<action id>:<item id>'; a card's button is
//     '<button id>:<item id>'. Without them nothing is clickable (as for the pinned banner).
//   chat.bannerHeight(banner, width), chat.drawBanner(banner, x, y, width)   the pinned
//     message's box (0 tall for none)
//   chat.pinnedHeight(cards, width), chat.drawPinned(cards, x, y, width, ui, region)   pinned
//     cards above the list (0 tall for none), e.g. a live poll, a prediction, a goal. card: {
//     id, icon (symbols.js, optional, in `color`), title, meta (text at the header's right end,
//     e.g. a countdown or "Level 2"), subtitle (a grey line), color (spec: the icon's and the
//     bar's; default the brand colour), progress (0..1: a bar), choices (kit.choiceBars'
//     choices; vote: true makes them pressable, 'vote:<id>.<index>'), toggle (the card folds: clickable, 'pinned:<id>', with a chevron), open (a toggle
//     card unfolded; folded it's a pill in a row of them: its icon, pill (short text; default the
//     title; pillShort, shorter still, when the row is crowded, e.g. only the time left;
//     then none), a chevron, the progress as a thin line) }
//   chat.stripHeight(strip), chat.drawStrip(strip, x, y, width) -> px tall   one row of ranked
//     people (0 tall for none). strip: { icon (symbols.js: what it ranks), items: [{ text (a
//     name), value (a score), image (a round picture), rank (1-3: a gold, silver or bronze ring;
//     a medal with the number without a picture), color (spec: instead of the medal's) }] }
//   chat.drawInline(runs, x, midY, maxW, color) -> px drawn   runs on one line (a message
//     being typed), its end kept in view when it's longer than maxW
//   chat.drawRank(rank, x, midY) -> px wide   a rank pill ({ title: "#1", bg, fg } specs)
//   item: { id, kind ('text' | 'card' | 'notice'), author, avatar (a URL; false: no picture, the message starts
//     at the row's left: a chat without pictures), nameColor (spec), nameFill
//     (spec: a chip behind the name), rank (a pill first: { title, bg, fg }, e.g. a top fan's
//     "#1"), badges: [{ icon (symbols.js), color (spec) } | { image }], runs:
//     [{ text } | { image, anim (optional: its animated version's url), label }], card (kind 'card'): { color, onColor (specs), title
//     (e.g. an amount), header (a line under it; a countdown is the site's text here), sticker
//     (a picture URL), button: { id, label, enabled } (optional, at the card's right, e.g.
//     "Leave Raid"), progress (optional 0..1: a thin bar along the card's bottom) },
//     context: { label } (optional, not on cards: a grey line above the message, e.g.
//     "Replying to @name: …"), actions: [{ id, icon (symbols.js) | label }] (optional:
//     buttons shown on the row while it's pointed at, e.g. Reply), rev (optional: a value
//     the site changes when it changes the item without giving it new runs; a message
//     changed in place, e.g. replaced by "message deleted", gets new runs) }
//   banner: { header, item }
(function (ns) {
  'use strict';

  const T = ns.vrTokens, P = T.m3, S = ns.vrSymbols;      // design tokens (tokens.js), icons
  const { roundRect, FONT } = ns.vrKit;
  const R0 = { avatar: 36, gap: 14, size: 21, line: 29, pad: 7, emoji: 26, badge: 22, nameGap: 10 };
  const CARD = { pad: 14, head: 58, sticker: 76, radius: 14, margin: 6 };
  const BANNER = { pad: 14, avatar: 28, lines: 3, header: 26 };
  const CONTEXT0 = { h: 24, size: 17 };                   // the grey line over a message ("Replying to …")
  const ACT = { h: 40, gap: 6, pad: 4 };                 // a pointed-at row's action buttons
  const CARD_BTN = { h: 40, minW: 96 };                  // a card's button; PROGRESS: its bar
  const PROGRESS = { h: 5 };
  const spec = s => (s ? T.resolve(s) : null);

  function create(g, kit, onImageLoaded = () => {}) {
    // Animated pictures (a run's `anim`: anim-images.js), while setAnimation turned them on:
    // { fps } or null (still pictures). sawAnim: the last draw showed an animated one (the caller
    // redraws at that frame rate while animating() says so).
    let anim = null, sawAnim = false;
    function setAnimation(a) { anim = a && a.fps > 0 && ns.vrAnimImages && ns.vrAnimImages.supported ? a : null; sawAnim = false; }
    const animating = () => !!anim && sawAnim;
    // (a number that changes anim.fps times a second while animating, '' otherwise: for a redraw key)
    const frameTick = () => (animating() ? Math.floor(performance.now() / (1000 / anim.fps)) : '');
    // The text's sizes, scaled by setScale (1: as R0 and CONTEXT0 say; the pictures and gaps
    // keep their size).
    const R = { ...R0 }, CONTEXT = { ...CONTEXT0 };
    let scale = 1;
    function setScale(s) {
      s = s > 0 ? s : 1;
      if (s === scale) return;
      scale = s;
      for (const k of ['size', 'line', 'emoji', 'badge']) R[k] = Math.round(R0[k] * s);
      CONTEXT.size = Math.round(CONTEXT0.size * s); CONTEXT.h = Math.round(CONTEXT0.h * s);
      cache.clear();                                     // (every layout again, at the new size)
    }
    const cache = new Map();                             // `${width}:${id}` -> an item's layout

    // Lay the name, badges and message of `it` out in lines `maxW` wide: [[{ x, w, text |
    // image | badge | name }]]. The name and badges start the first line; words and
    // pictures follow, a word too long for a line broken between letters.
    function flow(it, maxW, withName) {
      const lines = [[]];
      let x = 0;
      const put = (piece, w) => {
        if (x > 0 && x + w > maxW) { lines.push([]); x = 0; }
        lines[lines.length - 1].push({ ...piece, x, w }); x += w;
      };
      if (withName) {
        if (it.rank && it.rank.title) put({ rank: it.rank }, rankWidth(it.rank) + 6);
        for (const b of it.badges || []) put({ badge: b }, R.badge + 6);
        if (it.author) {
          g.font = `500 ${R.size}px ${FONT}`;
          const pad = it.nameFill ? 8 : 0;
          put({ name: it.author }, g.measureText(it.author).width + pad * 2 + R.nameGap);
        }
      }
      g.font = `${R.size}px ${FONT}`;
      for (const r of it.runs || []) {
        if (r.image) { put({ image: r.image, anim: r.anim, label: r.label }, R.emoji + 4); continue; }
        for (const word of String(r.text).match(/\S+\s*|\s+/g) || []) {
          if (!word.trim() && x === 0) continue;             // no spaces at a line's start
          const w = g.measureText(word).width;
          if (w <= maxW) { put({ text: word }, w); continue; }
          for (const ch of word) put({ text: ch }, g.measureText(ch).width);
        }
      }
      return lines;
    }

    // One item's layout at `width`: { h, lines, textX, kind }. Kept by width and id, and used
    // again only while the item still has the same runs (the same array: a site that changes
    // a message, e.g. into "message deleted", gives it new runs), kind, sticker and `rev` (an
    // optional item field a site bumps when anything else it shows changes).
    function layoutItem(it, width) {
      const key = `${width}:${it.id}`;
      const hit = cache.get(key);
      const sticker = (it.card && it.card.sticker) || '', rev = it.rev != null ? it.rev : '';
      const ctx = it.kind !== 'card' && it.context && it.context.label ? it.context.label : '';
      if (hit && hit.runs === it.runs && hit.of === it.kind && hit.sticker === sticker && hit.rev === rev && hit.ctx === ctx) return hit;
      let lay;
      if (it.kind === 'card') {
        const c = it.card || {}, inner = width - CARD.pad * 2;
        const lines = (it.runs || []).length ? flow(it, inner, false) : [];
        const head = c.sticker ? CARD.sticker : CARD.head;
        lay = { kind: 'card', lines, head, h: head + (lines.length ? lines.length * R.line + CARD.pad : 0) + CARD.margin * 2 };
      } else {
        // (no picture column for an item whose avatar is false: a chat without pictures)
        const textX = it.kind !== 'notice' && it.avatar === false ? 0 : R.avatar + R.gap, lines = flow(it, width - textX - 8, it.kind !== 'notice');
        const ctxH = ctx ? CONTEXT.h : 0;                  // the context line pushes the message down
        lay = { kind: it.kind, lines, textX, ctxH, h: ctxH + Math.max(textX ? R.avatar : 0, lines.length * R.line) + R.pad * 2 };   // (no picture: as tall as its lines)
      }
      Object.assign(lay, { runs: it.runs, of: it.kind, sticker, rev, ctx });   // (what the layout was made from)
      if (cache.size > 800) cache.clear();               // (a long chat: start the cache over)
      cache.set(key, lay);
      return lay;
    }

    function layout(items, width) {
      let y = 0;
      const rows = (items || []).map(item => { const lay = layoutItem(item, width); const r = { item, y, h: lay.h, lay }; y += lay.h; return r; });
      return { rows, height: y };
    }

    // The pieces of one laid-out line at (x, y) (the line's top), in `color`; the name in
    // the item's colour (or on its chip).
    function drawLine(it, line, x, y, color) {
      g.textAlign = 'left'; g.textBaseline = 'middle';
      const mid = y + R.line / 2;
      for (const p of line) {
        if (p.rank) { drawRank(p.rank, x + p.x, mid); continue; }
        if (p.badge) {
          const b = p.badge;
          if (b.image) { const img = kit.image(b.image); if (img) kit.drawImageContain(img, x + p.x, mid - R.badge / 2, R.badge, R.badge); }
          else if (b.icon) { g.fillStyle = spec(b.color) || P.onSurfaceVariant; S.draw(g, b.icon, x + p.x + R.badge / 2, mid, R.badge, true); }
        } else if (p.name) {
          g.font = `500 ${R.size}px ${FONT}`;
          if (it.nameFill) {
            g.fillStyle = spec(it.nameFill); roundRect(g, x + p.x, mid - 14, p.w - R.nameGap, 28, 14); g.fill();
            g.fillStyle = spec(it.nameColor) || P.onSurface; g.fillText(p.name, x + p.x + 8, mid + 1);
          } else { g.fillStyle = spec(it.nameColor) || P.onSurfaceVariant; g.fillText(p.name, x + p.x, mid + 1); }
        } else if (p.image) {
          // (animated, when that's on and its frames are decoded: the frame for now; else the still picture)
          const f = anim && p.anim ? ns.vrAnimImages.frame(p.anim, performance.now(), onImageLoaded) : null;
          if (f) { if (f.animated) sawAnim = true; kit.drawImageContain(f.image, x + p.x, mid - R.emoji / 2, R.emoji, R.emoji); continue; }
          const img = kit.image(p.image);
          if (img) kit.drawImageContain(img, x + p.x, mid - R.emoji / 2, R.emoji, R.emoji);
          else { g.fillStyle = T.m3Alpha('onSurface', 0.12); roundRect(g, x + p.x, mid - R.emoji / 2, R.emoji, R.emoji, 6); g.fill(); }
        } else {
          g.font = `${R.size}px ${FONT}`; g.fillStyle = color; g.fillText(p.text, x + p.x, mid + 1);
        }
      }
    }

    // A small button through the kit (M3 look, hover ring, press easing), its clickable area
    // handed to `region` (none without one).
    function smallButton(id, x, y, w, h, opts, ui, region) {
      const rs = [];
      ns.vrKit.button(g, rs, id, x, y, w, h, opts, ui || { hover: null, pressed: null });
      if (region) for (const r of rs) region(r.id, r.x, r.y, r.w, r.h);
    }

    // A highlighted message: a rounded card in its colour; the header (picture, name, and the
    // title or header line under it; a sticker or the card's button on the right), then the
    // message; the card's progress as a thin bar along its bottom.
    function drawCard(it, lay, x, y, w, ui, region) {
      const c = it.card || {}, top = y + CARD.margin, h = lay.h - CARD.margin * 2;
      const on = spec(c.onColor) || P.onSurface;
      g.fillStyle = spec(c.color) || P.surfaceContainerHighest; roundRect(g, x, top, w, h, CARD.radius); g.fill();
      if (lay.lines.length) {                            // the message part a shade darker
        g.save(); roundRect(g, x, top, w, h, CARD.radius); g.clip();
        g.fillStyle = T.m3Alpha('shadow', 0.15); g.fillRect(x, top + lay.head, w, h - lay.head);
        g.restore();
      }
      if (c.progress != null) {                          // the progress bar (e.g. a countdown), along the bottom
        const f = Math.max(0, Math.min(1, +c.progress || 0));
        g.save(); roundRect(g, x, top, w, h, CARD.radius); g.clip();
        g.fillStyle = T.m3Alpha('shadow', 0.25); g.fillRect(x, top + h - PROGRESS.h, w, PROGRESS.h);
        g.fillStyle = on; g.fillRect(x, top + h - PROGRESS.h, w * f, PROGRESS.h);
        g.restore();
      }
      let bw = 0;                                        // the card's button, at the header's right
      if (c.button && c.button.label) {
        g.font = `500 20px ${FONT}`;
        bw = Math.max(CARD_BTN.minW, Math.ceil(g.measureText(c.button.label).width) + 36);
        const bx = x + w - CARD.pad - bw - (c.sticker ? CARD.sticker : 0), by = top + (lay.head - CARD_BTN.h) / 2;
        smallButton(`${c.button.id}:${it.id}`, bx, by, bw, CARD_BTN.h, { label: c.button.label, kind: 'tonal', enabled: c.button.enabled !== false }, ui, region);
        bw += 12;
      }
      const ay = top + (lay.head - R.avatar) / 2, pic = it.avatar !== false;
      if (pic) kit.avatar(it.avatar, it.author, x + CARD.pad, ay, R.avatar);
      const tx = x + CARD.pad + (pic ? R.avatar + R.gap : 0), tw = w - (tx - x) - CARD.pad - (c.sticker ? CARD.sticker : 0) - bw;
      g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = on;
      g.font = `500 19px ${FONT}`; g.fillText(clip(it.author || '', tw), tx, top + lay.head / 2 - 12);
      g.font = `700 20px ${FONT}`; g.fillText(clip([c.title, c.header].filter(Boolean).join('  ·  '), tw), tx, top + lay.head / 2 + 13);
      if (c.sticker) {
        const img = kit.image(c.sticker), s = CARD.sticker - 12;
        if (img) kit.drawImageContain(img, x + w - CARD.pad - s, top + 6, s, s);
      }
      lay.lines.forEach((line, i) => drawLine(it, line, x + CARD.pad, top + lay.head + CARD.pad / 2 + i * R.line, on));
    }
    // Text cut with "…" to fit maxW (in the current font).
    function clip(t, maxW) {
      if (g.measureText(t).width <= maxW) return t;
      while (t.length > 1 && g.measureText(t + '…').width > maxW) t = t.slice(0, -1);
      return t + '…';
    }

    // A message's actions while it's pointed at: small tonal buttons at the row's top right,
    // on a backing so they read over the text; ids '<action id>:<item id>'.
    function drawActions(it, x0, y, width, ui, region) {
      const acts = it.actions || [];
      g.font = `500 18px ${FONT}`;
      const sizes = acts.map(a => (a.label && !a.icon ? Math.max(ACT.h, Math.ceil(g.measureText(a.label).width) + 28) : ACT.h));
      const total = sizes.reduce((s, w) => s + w, 0) + ACT.gap * (acts.length - 1);
      let x = x0 + width - total - ACT.pad, by = y + ACT.pad;
      g.fillStyle = P.surfaceContainerHigh; roundRect(g, x - ACT.pad, by - ACT.pad, total + ACT.pad * 2, ACT.h + ACT.pad * 2, (ACT.h + ACT.pad * 2) / 2); g.fill();
      acts.forEach((a, i) => {
        smallButton(`${a.id}:${it.id}`, x, by, sizes[i], ACT.h, { icon: a.icon, label: a.icon ? '' : a.label, kind: 'tonal' }, ui, region);
        x += sizes[i] + ACT.gap;
      });
    }

    function draw(lay, x0, top, view, ui, region) {
      const width = view.w;
      const pointed = it => !!ui && !!ui.hover && (ui.hover === `msg:${it.id}` || (it.actions || []).some(a => ui.hover === `${a.id}:${it.id}`));
      for (const r of lay.rows) {
        const y = top + r.y;
        if (y + r.h < view.y || y > view.y + view.h) continue;          // off screen
        const it = r.item;
        if (r.lay.kind === 'card') { drawCard(it, r.lay, x0, y, width, ui, region); continue; }
        const my = y + (r.lay.ctxH || 0);                                 // the message's top, under its context line
        if (r.lay.ctxH) {                                                 // "Replying to @name: …", grey, one line
          g.fillStyle = P.onSurfaceVariant; g.font = `${CONTEXT.size}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
          g.fillText(clip(r.lay.ctx, width - r.lay.textX - 8), x0 + r.lay.textX, y + R.pad + CONTEXT.h / 2);
        }
        if (r.lay.kind === 'notice') { g.fillStyle = P.onSurfaceVariant; S.draw(g, 'info', x0 + R.avatar / 2, my + R.pad + R.line / 2, 26, false); }
        else if (it.avatar !== false) kit.avatar(it.avatar, it.author, x0, my + R.pad + (R.line - R.avatar) / 2, R.avatar);
        const color = r.lay.kind === 'notice' ? P.onSurfaceVariant : P.onSurface;
        r.lay.lines.forEach((line, i) => drawLine(it, line, x0 + r.lay.textX, my + R.pad + i * R.line, color));
        if ((it.actions || []).length && region) {                       // pointed at: its actions (their areas first, so they win)
          if (pointed(it)) drawActions(it, x0, y, width, ui, region);
          region(`msg:${it.id}`, x0, y, width, r.h);
        }
      }
    }

    // The pinned message: a header line, then the message (its first BANNER.lines lines) after
    // a small picture, on a raised tile.
    // (laid out as a row whose picture is BANNER.avatar wide, inside the tile's padding)
    function bannerLayout(b, width) {
      if (!b || !b.item) return null;
      const pic = b.item.avatar !== false;
      const lay = layoutItem({ ...b.item, id: `banner:${b.item.id}` }, width - BANNER.pad * 2 - (pic ? BANNER.avatar - R.avatar : 0));
      const lines = lay.lines.slice(0, BANNER.lines);
      return { lay, lines, h: BANNER.pad * 2 + (b.header ? BANNER.header : 0) + Math.max(BANNER.avatar, lines.length * R.line) };
    }
    const bannerHeight = (b, width) => { const bl = bannerLayout(b, width); return bl ? bl.h : 0; };
    function drawBanner(b, x, y, width) {
      const bl = bannerLayout(b, width);
      if (!bl) return 0;
      g.fillStyle = P.surfaceContainerHigh; roundRect(g, x, y, width, bl.h, T.shape.medium); g.fill();
      let ty = y + BANNER.pad;
      if (b.header) {
        g.fillStyle = P.onSurfaceVariant; g.font = `18px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
        g.fillText(clip(b.header, width - BANNER.pad * 2), x + BANNER.pad, ty + BANNER.header / 2 - 2);
        ty += BANNER.header;
      }
      const pic = b.item.avatar !== false;
      if (pic) kit.avatar(b.item.avatar, b.item.author, x + BANNER.pad, ty + (R.line - BANNER.avatar) / 2, BANNER.avatar);
      const tx = x + BANNER.pad + (pic ? BANNER.avatar + R.gap : 0);
      bl.lines.forEach((line, i) => drawLine(b.item, line, tx, ty + i * R.line, P.onSurface));
      return bl.h;
    }

    // A rank pill: its title, bold, in its colours (the tertiary colour pair when it has none).
    const RANK_FONT = `700 16px ${FONT}`, RANK_H = 24;
    function rankWidth(rank) { g.font = RANK_FONT; return Math.ceil(g.measureText(rank.title).width) + 16; }
    function drawRank(rank, x, midY) {
      const w = rankWidth(rank);
      g.fillStyle = spec(rank.bg) || P.tertiaryContainer; roundRect(g, x, midY - RANK_H / 2, w, RANK_H, RANK_H / 2); g.fill();
      g.fillStyle = spec(rank.fg) || P.onTertiaryContainer; g.font = RANK_FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(rank.title, x + w / 2, midY + 1);
      g.textAlign = 'left';
      return w;
    }

    function drawInline(runs, x, midY, maxW, color) {
      g.font = `${R.size}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
      const pieces = (runs || []).map(r => (r.image ? { image: r.image, w: R.emoji + 4 } : { text: r.text, w: g.measureText(r.text).width }));
      const total = pieces.reduce((s, p) => s + p.w, 0);
      g.save(); g.beginPath(); g.rect(x, midY - R.line, maxW, R.line * 2); g.clip();
      let px = x - Math.max(0, total - maxW);                // (longer than the room: its end shows)
      for (const p of pieces) {
        if (p.image) {
          const img = kit.image(p.image);
          if (img) kit.drawImageContain(img, px, midY - R.emoji / 2, R.emoji, R.emoji);
        } else { g.fillStyle = color; g.fillText(p.text, px, midY + 1); }
        px += p.w;
      }
      g.restore();
      return Math.min(total, maxW);
    }

    // Pinned cards (above the list, under the banner). An open card is a raised tile with a
    // header line (an icon, the title, `meta` at the right end, a chevron when it folds), a
    // grey subtitle, a progress bar and its choices as bars (kit.choiceBars). A `toggle` card
    // that isn't `open` is folded into a pill (its icon, `pill` text, a chevron; its progress
    // as a thin line along the bottom); the pills share one row (wrapping when they don't
    // fit), above the open cards.
    const PIN = { pad: 12, head: 32, icon: 26, sub: 26, bar: 6, barGap: 10, choiceH: 36, choiceGap: 6, gap: 8 };
    const PILL = { h: 44, pad: 14, icon: 24, chevron: 24, gap: 8, line: 3, size: 18, maxText: 220 };
    const folded = c => !!c.toggle && !c.open;
    function pinnedCardHeight(c) {
      let h = PIN.pad * 2 + PIN.head;
      if (c.subtitle) h += PIN.sub;
      if (c.progress != null) h += PIN.barGap + PIN.bar;
      if ((c.choices || []).length) h += PIN.barGap + c.choices.length * (PIN.choiceH + PIN.choiceGap) - PIN.choiceGap;
      return h;
    }
    // The pills' places in a row `width` wide: [{ c, text, x, y, w }] (x, y from the row's
    // top-left), and the rows' height. They keep to one row: each pill's `pill` text, else
    // (too wide together) its `pillShort`, else the icons alone; only then do they wrap.
    const PILL_TEXT = [c => (c.pill != null ? c.pill : c.title || ''), c => (c.pillShort != null ? c.pillShort : ''), () => ''];
    function pillLayout(cards, width) {
      const list = cards.filter(folded);
      g.font = `500 ${PILL.size}px ${FONT}`;
      const place = (textOf, wrapping) => {
        const out = [];
        let x = 0, y = 0;
        for (const c of list) {
          const text = clip(textOf(c), PILL.maxText);
          const w = Math.min(width, PILL.pad * 2 + (c.icon ? PILL.icon + 8 : 0) + (text ? g.measureText(text).width + 6 : 0) + PILL.chevron);
          if (x > 0 && x + w > width) { if (!wrapping) return null; x = 0; y += PILL.h + PIN.gap; }
          out.push({ c, text, x, y, w });
          x += w + PILL.gap;
        }
        return { pills: out, height: out.length ? y + PILL.h + PIN.gap : 0 };
      };
      for (const t of PILL_TEXT) { const one = place(t, false); if (one) return one; }
      return place(PILL_TEXT[1], true);
    }
    const pinnedHeight = (cards, width) => {
      cards = cards || [];
      return pillLayout(cards, width).height + cards.filter(c => !folded(c)).reduce((s, c) => s + pinnedCardHeight(c) + PIN.gap, 0);
    };
    function drawPinned(cards, x, y, width, ui, region) {
      cards = cards || [];
      const hotOf = id => !!ui && ui.hover === id;
      const pl = pillLayout(cards, width);
      for (const p of pl.pills) {                            // the folded ones, as pills
        const c = p.c, px = x + p.x, py = y + p.y, id = `pinned:${c.id}`, accent = spec(c.color) || P.brand;
        g.fillStyle = hotOf(id) ? P.surfaceContainerHighest : P.surfaceContainerHigh; roundRect(g, px, py, p.w, PILL.h, PILL.h / 2); g.fill();
        if (region) region(id, px, py, p.w, PILL.h);
        if (c.progress != null) {                            // (its progress: a line along the bottom)
          const f = Math.max(0, Math.min(1, +c.progress || 0));
          g.save(); roundRect(g, px, py, p.w, PILL.h, PILL.h / 2); g.clip();
          g.fillStyle = T.m3Alpha('onSurface', 0.12); g.fillRect(px, py + PILL.h - PILL.line, p.w, PILL.line);
          g.fillStyle = accent; g.fillRect(px, py + PILL.h - PILL.line, p.w * f, PILL.line);
          g.restore();
        }
        const mid = py + PILL.h / 2;
        let tx = px + PILL.pad;
        if (c.icon) { g.fillStyle = accent; S.draw(g, c.icon, tx + PILL.icon / 2, mid, PILL.icon, true); tx += PILL.icon + 8; }
        g.font = `500 ${PILL.size}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = P.onSurface;
        g.fillText(p.text, tx, mid + 1);
        g.fillStyle = P.onSurfaceVariant; S.draw(g, 'expand_more', px + p.w - PILL.pad - PILL.chevron / 2 + 4, mid, PILL.chevron, false);
      }
      y += pl.height;
      for (const c of cards.filter(c => !folded(c))) {       // the open ones, as cards
        const h = pinnedCardHeight(c), accent = spec(c.color) || P.brand;
        const id = `pinned:${c.id}`, hot = c.toggle && hotOf(id);
        g.fillStyle = hot ? P.surfaceContainerHighest : P.surfaceContainerHigh; roundRect(g, x, y, width, h, T.shape.medium); g.fill();
        // (its own region is added after its choices', which win over it: regions are first-match)
        let tx = x + PIN.pad, right = x + width - PIN.pad, ty = y + PIN.pad;
        const mid = ty + PIN.head / 2;
        if (c.icon) { g.fillStyle = accent; S.draw(g, c.icon, tx + PIN.icon / 2, mid, PIN.icon, true); tx += PIN.icon + 10; }
        if (c.toggle) { g.fillStyle = P.onSurfaceVariant; S.draw(g, 'expand_less', right - 13, mid, 26, false); right -= 34; }
        g.textBaseline = 'middle';
        if (c.meta) {
          g.font = `500 18px ${FONT}`; g.textAlign = 'right'; g.fillStyle = P.onSurfaceVariant;
          g.fillText(c.meta, right, mid + 1); right -= g.measureText(c.meta).width + 12;
        }
        g.textAlign = 'left'; g.font = `500 20px ${FONT}`; g.fillStyle = P.onSurface;
        g.fillText(clip(c.title || '', right - tx), tx, mid + 1);
        ty += PIN.head;
        if (c.subtitle) {
          g.font = `18px ${FONT}`; g.fillStyle = P.onSurfaceVariant;
          g.fillText(clip(c.subtitle, width - PIN.pad * 2), x + PIN.pad, ty + PIN.sub / 2);
          ty += PIN.sub;
        }
        if (c.progress != null) {
          ty += PIN.barGap;
          const bw = width - PIN.pad * 2, f = Math.max(0, Math.min(1, +c.progress || 0));
          g.fillStyle = T.m3Alpha('onSurface', 0.16); roundRect(g, x + PIN.pad, ty, bw, PIN.bar, PIN.bar / 2); g.fill();
          g.fillStyle = accent; roundRect(g, x + PIN.pad, ty, Math.max(PIN.bar, bw * f), PIN.bar, PIN.bar / 2); g.fill();
          ty += PIN.bar;
        }
        if ((c.choices || []).length) {
          ns.vrKit.choiceBars(g, x + PIN.pad, ty + PIN.barGap, width - PIN.pad * 2, c.choices,
            { h: PIN.choiceH, gap: PIN.choiceGap, size: 18, base: P.surfaceContainerHighest, region, idOf: c.vote ? k => `vote:${c.id}.${k}` : null }, ui || {});
        }
        if (c.toggle && region) region(`pinned:${c.id}`, x, y, width, h);
        g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        y += h + PIN.gap;
      }
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    }


    // The strip: one row above everything (e.g. a channel's top supporters): an icon saying
    // what it ranks, then each entry's round picture ringed in its medal's color (or the
    // medal with its rank when there's no picture), the name and the score. Names are cut
    // evenly when the row is too narrow for them all.
    const STRIP = { h: 40, icon: 24, avatar: 28, ring: 2.5, gap: 22, size: 18 };
    const MEDALS = { 1: '#F2C14E', 2: '#C3CAD3', 3: '#C98A55' };   // gold, silver, bronze
    const stripHeight = s => (s && (s.items || []).length ? STRIP.h + 10 : 0);
    function drawStrip(s, x, y, width) {
      if (!stripHeight(s)) return 0;
      const mid = y + STRIP.h / 2;
      let tx = x;
      if (s.icon) { g.fillStyle = P.onSurfaceVariant; S.draw(g, s.icon, tx + STRIP.icon / 2, mid, STRIP.icon, true); tx += STRIP.icon + 12; }
      const items = s.items;
      // (each entry's fixed part: picture, gaps and score; what's left is shared by the names)
      g.font = `${STRIP.size}px ${FONT}`;
      const fixed = items.map(it => STRIP.avatar + 8 + (it.value ? 6 + g.measureText(it.value).width : 0));
      g.font = `500 ${STRIP.size}px ${FONT}`;
      const names = items.map(it => g.measureText(it.text || '').width);
      const room = x + width - tx - fixed.reduce((a, b) => a + b, 0) - STRIP.gap * (items.length - 1);
      let cap = Math.max(...names, 0);
      if (names.reduce((a, b) => a + b, 0) > room) {         // (the longest names cut first, to an even share)
        const sorted = names.slice().sort((a, b) => a - b);
        let left = Math.max(0, room), n = names.length;
        for (const w of sorted) { if (w <= left / n) { left -= w; n--; } else { cap = left / n; break; } }
      }
      g.textBaseline = 'middle'; g.textAlign = 'left';
      items.forEach((it, i) => {
        const medal = spec(it.color) || MEDALS[it.rank] || P.onSurfaceVariant, cx = tx + STRIP.avatar / 2;
        if (it.image) {
          kit.avatar(it.image, it.text, tx, mid - STRIP.avatar / 2, STRIP.avatar);
          g.strokeStyle = medal; g.lineWidth = STRIP.ring; g.beginPath(); g.arc(cx, mid, STRIP.avatar / 2 + 1, 0, Math.PI * 2); g.stroke();
        } else {
          g.fillStyle = medal; g.beginPath(); g.arc(cx, mid, STRIP.avatar / 2, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#1F1F23'; g.font = `700 15px ${FONT}`; g.textAlign = 'center'; g.fillText(String(it.rank || ''), cx, mid + 1); g.textAlign = 'left';
        }
        tx += STRIP.avatar + 8;
        g.font = `500 ${STRIP.size}px ${FONT}`; g.fillStyle = P.onSurface;
        const name = clip(it.text || '', Math.max(12, cap));
        g.fillText(name, tx, mid + 1); tx += g.measureText(name).width;
        if (it.value) { g.font = `${STRIP.size}px ${FONT}`; g.fillStyle = P.onSurfaceVariant; tx += 6; g.fillText(it.value, tx, mid + 1); tx += g.measureText(it.value).width; }
        tx += STRIP.gap;
      });
      g.textBaseline = 'alphabetic';
      return stripHeight(s);
    }

    return { setScale, setAnimation, animating, frameTick, layout, draw, bannerHeight, drawBanner, drawInline, drawRank, pinnedHeight, drawPinned, stripHeight, drawStrip };
  }

  ns.vrStyleChat = { create };
})(globalThis.__streamxr = globalThis.__streamxr || {});
