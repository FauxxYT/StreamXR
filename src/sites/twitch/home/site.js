// Twitch's entry on StreamXR Home and its toolbar popup (src/streamxr/home/sites.js): its
// name, where "Open Twitch" goes, its own icon (loaded from Twitch, not copied into
// StreamXR), and its brand color for the plain mark shown if the icon can't load.
(function (ns) {
  'use strict';

  ns.homeSites.register({
    id: 'twitch', name: 'Twitch', url: 'https://www.twitch.tv/',
    icon: 'https://www.twitch.tv/favicon.ico', color: '#9147FF',
  });
})(globalThis.__streamxr = globalThis.__streamxr || {});
