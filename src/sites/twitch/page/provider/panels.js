// Twitch's panels for the VR shell (`ns.twVr.panels`): which panels there are, where they go,
// the style each one uses, its size and the controller that fills it. The registration and
// controller interface is described in src/sites/youtube/page/provider/panels.js (the same
// for every site). Built up step by step (docs/twitch.md, "Panels plan"): for now only
// Settings, from the controls panel's pill; About, Channel, Chat, More like this, Browse,
// Following and Search come in the next steps.
(function (ns) {
  'use strict';

  const tw = ns.twVr;
  ns.twVr.panels = [
    // the pill on the controls panel
    { id: 'settings', zone: 'controls', label: () => ns.i18n.t('tw.panel.settings'), icon: 'settings', style: 'options', size: 'settings', create: tw.settingsPanel.create },
  ];
})(globalThis.__streamxr = globalThis.__streamxr || {});
