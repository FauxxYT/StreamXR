// Twitch's "Settings" panel: the shell's shared Settings panel (streamxr/page/settings-panel.js:
// 2D Cinema, Appearance, Safe zone, Auto-hide, Laser, Keyboard, Language) with Twitch's own
// tab before them:
//   Playback:  Low latency (Twitch's own player setting: live streams closer to real time);
//              shown on live streams only (a VOD has no such setting on Twitch).
// More Twitch tabs (Chat) come with their panels (docs/twitch.md, "Panels plan"). A panel
// controller: see panels.js.
//   frame.st used: playback: { lowLatency } (the provider's), and the shell tabs' (viewSettings).
//   actions used: setLowLatency(on), and the cinema tab's.
(function (ns) {
  'use strict';

  const tr = (key, vars) => ns.i18n.t(key, vars);   // words in the interface language (strings-en.js)

  function create(host) {
    const tabs = [
      { id: 'twplayback', icon: 'play_arrow', label: () => tr('tw.settings.playback'),
        shown: st => !!st.live,                     // (live streams only: Twitch has no Low Latency on a VOD)
        content: st => {
          const p = st.playback || { lowLatency: false };
          return { kind: 'rows', rows: [
            { label: tr('tw.settings.lowLatency'), control: { type: 'switch', id: 'lowLatency', on: !!p.lowLatency }, hint: tr('tw.settings.lowLatencyHint') },
          ] };
        },
        event: (ev, st, actions) => {
          const p = st.playback || {};
          if (ev.type === 'switch' && ev.value === 'lowLatency') actions.setLowLatency(!p.lowLatency);
          else return false;
          return true;
        } },
    ];
    return ns.vrSettingsPanel.create(host, { tabs, first: 'twplayback' });
  }

  ns.twVr = ns.twVr || {};
  ns.twVr.settingsPanel = { create };
})(globalThis.__streamxr = globalThis.__streamxr || {});
