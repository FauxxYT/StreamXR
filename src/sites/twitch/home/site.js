// Twitch's entry on StreamXR Home, its toolbar popup and its background
// (src/streamxr/home/sites.js): its name, where "Open Twitch" goes, its own icon (loaded from
// Twitch, not copied into StreamXR), its brand color for the plain mark shown if the icon
// can't load, and `access`: Twitch is turned on by each user (an optional host permission,
// docs/design-choices.md "Turning a site on"), so its scripts aren't in manifest.json. They
// are its files in the order they load, in the slots YouTube's lists in manifest.json leave
// for a site (the background builds the full lists from those: background.js).
(function (ns) {
  'use strict';

  ns.homeSites.register({
    id: 'twitch', name: 'Twitch', url: 'https://www.twitch.tv/',
    icon: 'https://www.twitch.tv/favicon.ico', color: '#9147FF',
    access: {
      origins: ['https://www.twitch.tv/*'],
      since: '1.1.0',                       // the release that brought it (the toolbar's NEW badge)
      // The page world: one slot (before StreamXR's main.js).
      page: [[
        'src/sites/twitch/page/twitch-data.js',
        'src/sites/twitch/page/twitch-player.js',
        'src/sites/twitch/page/twitch-page.js',
        'src/sites/twitch/page/twitch-chat.js',
        'src/sites/twitch/page/twitch-browse.js',
        'src/sites/twitch/page/twitch-channel.js',
        'src/sites/twitch/page/provider/strings-en.js',
        'src/sites/twitch/page/provider/badges.js',
        'src/sites/twitch/page/provider/about.js',
        'src/sites/twitch/page/provider/channel.js',
        'src/sites/twitch/page/provider/chat.js',
        'src/sites/twitch/page/provider/recs.js',
        'src/sites/twitch/page/provider/following.js',
        'src/sites/twitch/page/provider/browse.js',
        'src/sites/twitch/page/provider/search.js',
        'src/sites/twitch/page/provider/settings.js',
        'src/sites/twitch/page/provider/panels.js',
        'src/sites/twitch/page/provider/provider.js',
      ]],
      // The isolated world: two slots (the site's description early, its buttons last).
      ui: [
        ['src/sites/twitch/ui/site.js'],
        ['src/sites/twitch/ui/buttons.js', 'src/sites/twitch/ui/main.js'],
      ],
      css: ['src/sites/twitch/ui/button.css'],
    },
  });
})(globalThis.__streamxr = globalThis.__streamxr || {});
