// Twitch's "Settings" panel: the shell's shared Settings panel (streamxr/page/settings-panel.js:
// 2D Cinema, Appearance, Safe zone, Auto-hide, Laser, Keyboard, Language) with Twitch's own
// tabs before them:
//   Playback:  Low latency (Twitch's own player setting: live streams closer to real time);
//              shown on live streams only (a VOD has no such setting on Twitch).
//   Chat:      Twitch's chat settings, the ones VR shows (docs/twitch.md, "Chat settings in
//              VR"): hiding filtered messages (Twitch's chat filters, in every channel) and its
//              four kinds (faded while it's off), replies (Expanded / Minimum), the text size
//              (Small / Default / Bigger / Biggest), timestamps, animated emotes and GIFs (Twitch's
//              own switches) and their frame rate (StreamXR's own: 5 to 30 a second),
//              readable name colors (StreamXR's own), GIFs in chat, the top supporters' line
//              (StreamXR's own). Twitch's are saved where
//              Twitch keeps them (twitchChat.saveSetting), so its page shows them next time.
// A panel controller: see panels.js.
//   frame.st used: playback: { lowLatency }, chatSettings (the provider's), and the shell
//   tabs' (viewSettings).
//   actions used: setLowLatency(on), setChatSetting(name, value), and the cinema tab's.
(function (ns) {
  'use strict';

  const tr = (key, vars) => ns.i18n.t(key, vars);   // words in the interface language (strings-en.js)
  // The chat filter's four kinds, in Twitch's order: discrimination (I), sexually explicit (S),
  // hostility / harassment (A), profanity (P).
  const KINDS = ['I', 'S', 'A', 'P'];
  const SIZES = ['small', 'default', 'bigger', 'biggest'];   // the chat's text sizes (Twitch's), smallest first
  const FPS = [5, 10, 15, 20, 30];                  // animated emotes' frame rates (as the provider's ANIM_FPS)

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
      { id: 'twchat', icon: 'chat_bubble', label: () => tr('tw.settings.chat'),
        shown: st => !!st.chatSettings,
        content: st => {
          const c = st.chatSettings;
          return { kind: 'rows', rows: [
            { label: tr('tw.settings.filter'), hint: tr('tw.settings.filterHint'), control: { type: 'switch', id: 'filter', on: c.filter } },
            ...KINDS.map(k => ({ label: tr(`tw.settings.filter.${k}`), dim: !c.filter, control: { type: 'switch', id: `kind${k}`, on: !!c.filterKinds[k], enabled: c.filter } })),
            { label: tr('tw.settings.replies'), hint: tr(`tw.settings.replies.${c.replies}Hint`), control: { type: 'stepper', id: 'replies', text: tr(`tw.settings.replies.${c.replies}`) } },
            { label: tr('tw.settings.size'), control: { type: 'stepper', id: 'size', text: tr(`tw.settings.size.${c.size || 'default'}`) } },
            { label: tr('tw.settings.timestamps'), control: { type: 'switch', id: 'timestamps', on: c.timestamps } },
            { label: tr('tw.settings.readable'), hint: tr('tw.settings.readableHint'), control: { type: 'switch', id: 'readable', on: c.readable } },
            { label: tr('tw.settings.gifs'), control: { type: 'switch', id: 'gifs', on: c.gifs } },
            { label: tr('tw.settings.animEmotes'), hint: tr('tw.settings.animEmotesHint'), control: { type: 'switch', id: 'animEmotes', on: c.animEmotes } },
            { label: tr('tw.settings.animGifs'), dim: !c.gifs, control: { type: 'switch', id: 'animGifs', on: c.animGifs, enabled: c.gifs } },
            { label: tr('tw.settings.animFps'), hint: tr('tw.settings.animFpsHint'), dim: !c.animEmotes && !(c.gifs && c.animGifs),
              control: { type: 'stepper', id: 'animFps', text: tr('tw.settings.fps', { n: c.animFps || 10 }) } },
            { label: tr('tw.settings.leaderboard'), hint: tr('tw.settings.leaderboardHint'), control: { type: 'switch', id: 'leaderboard', on: c.leaderboard !== false } },
          ] };
        },
        event: (ev, st, actions) => {
          const c = st.chatSettings || {}, v = ev.value;
          if (ev.type === 'switch' && /^kind[ISAP]$/.test(v)) actions.setChatSetting('filterKinds', { [v.slice(4)]: !c.filterKinds[v.slice(4)] });
          else if (ev.type === 'switch' && ['filter', 'timestamps', 'readable', 'gifs'].includes(v)) actions.setChatSetting(v, !c[v]);
          else if (ev.type === 'switch' && v === 'leaderboard') actions.setChatSetting(v, c.leaderboard === false);
          else if (ev.type === 'switch' && (v === 'animEmotes' || v === 'animGifs')) actions.setChatSetting(v, !c[v]);
          else if ((ev.type === 'prev' || ev.type === 'next') && v === 'animFps') {   // (the frame rates, stopping at either end)
            const i = FPS.indexOf(c.animFps || 10), j = Math.max(0, Math.min(FPS.length - 1, i + (ev.type === 'next' ? 1 : -1)));
            if (j !== i) actions.setChatSetting('animFps', FPS[j]);
          }
          else if ((ev.type === 'prev' || ev.type === 'next') && v === 'replies') actions.setChatSetting('replies', c.replies === 'minimum' ? 'expanded' : 'minimum');
          else if ((ev.type === 'prev' || ev.type === 'next') && v === 'size') {      // (Twitch's four sizes, stopping at either end)
            const i = SIZES.indexOf(c.size || 'default'), j = Math.max(0, Math.min(SIZES.length - 1, i + (ev.type === 'next' ? 1 : -1)));
            if (j !== i) actions.setChatSetting('size', SIZES[j]);
          }
          else return false;
          return true;
        } },
    ];
    return ns.vrSettingsPanel.create(host, { tabs, first: 'twplayback' });
  }

  ns.twVr = ns.twVr || {};
  ns.twVr.settingsPanel = { create };
})(globalThis.__streamxr = globalThis.__streamxr || {});
