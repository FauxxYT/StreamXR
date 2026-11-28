// Twitch's panels for the VR shell (`ns.twVr.panels`): which panels there are, where they go,
// the style each one uses, its size and the controller that fills it. The registration and
// controller interface is described in src/sites/youtube/page/provider/panels.js (the same
// for every site). Built up step by step (docs/twitch.md, "Panels plan"): for now About and
// Channel (left), Chat, More like this, Following (signed in) and Browse (right), Search (the bar on top) and Settings (the controls
// panel's pill).
(function (ns) {
  'use strict';

  const tw = ns.twVr;
  ns.twVr.panels = [
    // left of the Safe Zone: about what's playing, and its channel
    { id: 'about', zone: 'left', label: () => ns.i18n.t('tw.panel.about'), icon: 'info', style: 'info', size: 'wide', create: tw.aboutPanel.create, default: true },
    { id: 'channel', zone: 'left', label: () => ns.i18n.t('tw.panel.channel'), icon: 'account_box', style: 'profile', size: 'tall', create: tw.channelPanel.create },
    // right of the Safe Zone: the chat (a channel's, live or offline, or a VOD's replay; it
    // stays while you watch)
    { id: 'chat', zone: 'right', label: () => ns.i18n.t('tw.panel.chat'), icon: 'chat_bubble', style: 'info', size: 'tall', create: tw.chatPanel.create,
      available: st => !!st.chat, autoOpen: true, stays: true, default: true },
    { id: 'recs', zone: 'right', label: () => ns.i18n.t('tw.panel.recs'), icon: 'playlist_play', style: 'queue', size: 'wide', create: tw.recsPanel.create },
    { id: 'following', zone: 'right', label: () => ns.i18n.t('tw.panel.following'), icon: 'subscriptions', style: 'catalog', size: 'wide', create: tw.followingPanel.create,
      available: st => !!st.signedIn },                // (signed in only)
    { id: 'browse', zone: 'right', label: () => ns.i18n.t('tw.panel.browse'), icon: 'explore', style: 'catalog', size: 'wide', create: tw.browsePanel.create },
    // the search bar above the Safe Zone, its results in the middle
    { id: 'search', zone: 'top', label: () => ns.i18n.t('tw.panel.search'), icon: 'search', style: 'catalog', size: 'wide', create: tw.searchPanel.create },
    // the pill on the controls panel
    { id: 'settings', zone: 'controls', label: () => ns.i18n.t('tw.panel.settings'), icon: 'settings', style: 'options', size: 'settings', create: tw.settingsPanel.create },
  ];
})(globalThis.__streamxr = globalThis.__streamxr || {});
