// A floating note (canvas 2D): a short message a site raises for a moment, e.g. "<channel> is
// live", floating above the controls panel (vr-panel.js places it, shows it while the panels
// are hidden too, and fades it in and out). A rounded card: a round picture (or an icon on a
// tonal circle), a line of text, an optional grey line under it, and a › at the right when
// it does something when pressed. Knows nothing about any site or about WebXR.
//
//   const note = ns.vrNoteUI.create(onImageLoaded);
//   note.draw(n, { hover, pressed })   n: { id, icon (symbols.js name, used without a
//     picture), image (a picture's url: round), text, sub (optional), action (pressable:
//     the whole card is the control 'note:<id>') }
//   note.hitTest(u, v) -> { id } | null; note.canvas
(function (ns) {
  'use strict';

  const T = ns.vrTokens, P = T.m3, PA = T.m3Alpha, S = ns.vrSymbols;   // design tokens, icons
  const { roundRect, hoverRing, FONT } = ns.vrKit;
  const W = 720, H = 120, PAD = 22, PIC = 76;              // canvas px; the picture's size

  function create(onImageLoaded = () => {}) {
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d');
    const kit = ns.vrKit.createCardKit(g, onImageLoaded);
    const motion = ns.vrMotion.create();                // hover / press easing (motion.js)
    let shown = null;                                   // the note last drawn

    // Text cut to fit maxW, ending with … (by character: an emoji isn't split).
    function clip(t, maxW) {
      if (g.measureText(t).width <= maxW) return t;
      const chars = Array.from(t);
      while (chars.length > 1 && g.measureText(chars.join('') + '…').width > maxW) chars.pop();
      return chars.join('') + '…';
    }

    function draw(n, ui) {
      ui = motion.step(ui || {});
      shown = n;
      g.clearRect(0, 0, W, H);
      if (!n) return;
      const id = `note:${n.id}`, { h: hv, p: pv } = n.action ? ns.vrMotion.of(ui, id) : { h: 0, p: 0 };
      const x = 6, y = 6, w = W - 12, h = H - 12, r = h / 2;
      g.fillStyle = T.panelFill(); roundRect(g, x, y, w, h, r); g.fill();              // the panels' background (glass or solid)
      g.strokeStyle = P.outlineVariant; g.lineWidth = 2; roundRect(g, x + 1, y + 1, w - 2, h - 2, r - 1); g.stroke();
      if (hv > 0.01 || pv > 0.01) { g.fillStyle = PA('onSurface', 0.08 * hv + 0.04 * Math.min(1, pv)); roundRect(g, x, y, w, h, r); g.fill(); }
      // The picture (or the icon on a tonal circle).
      const cx = x + PAD + PIC / 2 - 6, cy = H / 2;
      if (n.image) kit.avatar(n.image, n.text, cx - PIC / 2, cy - PIC / 2, PIC);
      else {
        g.fillStyle = P.secondaryContainer; g.beginPath(); g.arc(cx, cy, PIC / 2, 0, Math.PI * 2); g.fill();
        g.fillStyle = P.brand; S.draw(g, n.icon || 'notifications', cx, cy, 40, true);
      }
      // The text, then the grey line; a › when it can be pressed.
      const tx = cx + PIC / 2 + 18, right = x + w - PAD - (n.action ? 40 : 0);
      g.textAlign = 'left'; g.textBaseline = 'middle';
      g.font = `500 26px ${FONT}`; g.fillStyle = P.onSurface;
      g.fillText(clip(n.text || '', right - tx), tx, cy + (n.sub ? -15 : 1));
      if (n.sub) { g.font = `20px ${FONT}`; g.fillStyle = P.onSurfaceVariant; g.fillText(clip(n.sub, right - tx), tx, cy + 18); }
      if (n.action) { g.fillStyle = P.onSurfaceVariant; S.draw(g, 'chevron_right', x + w - PAD - 14, cy, 34, false); }
      if (hv > 0.01) hoverRing(g, x + 5, y + 5, w - 10, h - 10, r - 5, hv);   // (inside the canvas: the ring needs 5 px)
    }

    // The note's control, if the point (u, v: 0..1 across the canvas) is on its card.
    function hitTest(u, v) {
      if (!shown || !shown.action) return null;
      const px = u * W, py = v * H, r = (H - 12) / 2, cx = Math.max(6 + r, Math.min(W - 6 - r, px));
      return Math.hypot(px - cx, py - H / 2) <= r ? { id: `note:${shown.id}` } : null;
    }

    return { canvas, draw, hitTest, moving: motion.moving, imagesReady: kit.imagesReady };
  }

  ns.vrNoteUI = { create };
})(globalThis.__streamxr = globalThis.__streamxr || {});
