// The isolated world's view of the site (Twitch): its name for the popup's messages and its
// brand color for the popup (src/streamxr/ui/panel.js), shown until the page world sends the
// full Material 3 palette. Loaded before the popup.
(function (ns) {
  'use strict';

  ns.site = {
    name: 'Twitch',
    theme: { accent: '#9147FF', onAccent: '#FFFFFF' },   // Twitch Purple, white on it
  };
})(globalThis.__streamxr = globalThis.__streamxr || {});
