// Twitch's channel badge, registered with the shell's badge registry (styles/kit.js):
// 'twitchPartner', Twitch's verified-partner mark (a scalloped badge with a check, as the
// Material Symbols 'verified' icon draws it) in Twitch Purple, centred on (x, y), about
// `size` pixels tall.
(function (ns) {
  'use strict';

  function partner(g, x, y, size) {
    g.save();
    g.fillStyle = ns.vrTokens.m3.brand;              // Twitch Purple (the theme's accent)
    ns.vrSymbols.draw(g, 'verified', x, y, size, true);
    g.restore();
  }

  ns.vrKit.registerBadge('twitchPartner', partner, 2);
})(globalThis.__streamxr = globalThis.__streamxr || {});
