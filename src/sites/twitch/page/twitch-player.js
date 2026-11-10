// Twitch's player (docs/twitch.md, "The video and the player"): its <video>, the player
// core's controls (Amazon IVS's: reached through the page's React tree), its events, and the
// ad on screen. The page around it is in twitch-page.js.
(function (ns) {
  'use strict';

  // The main <video> (live streams and VODs play through Media Source Extensions in a worker:
  // drawable in WebGL). Twitch may replace it, so callers look it up again.
  const video = () => document.querySelector('.video-player .video-ref video') || document.querySelector('.video-ref video');
  // During some ads the stream itself keeps playing, muted, in a second small video
  // ("picture by picture"); null when there's none.
  const insetVideo = () => { const v = document.querySelector('.pbyp-player-instance video'); return v && v.videoWidth ? v : null; };

  // The player core (`mediaPlayerInstance`), found by walking up the React fiber from the
  // player's container until a component has it in its props; kept while it stays attached
  // to the current <video>.
  let core = null;
  function player() {
    const v = video();
    if (core && v) { try { if (core.getHTMLVideoElement && core.getHTMLVideoElement() === v) return core; } catch (_) { /* gone */ } }
    core = null;
    const el = document.querySelector('.video-player') || (v && v.closest('div'));
    if (!el) return null;
    const key = Object.keys(el).find(k => k.startsWith('__reactFiber'));
    let f = key ? el[key] : null;
    for (let depth = 0; f && depth < 80; depth++, f = f.return) {
      const p = f.memoizedProps;
      if (p && p.mediaPlayerInstance && typeof p.mediaPlayerInstance.getQualities === 'function') { core = p.mediaPlayerInstance; break; }
    }
    return core;
  }
  // Call method `name` on the player core, or return `fallback` (no player, or it threw).
  function call(name, fallback, ...args) {
    const p = player();
    if (!p || typeof p[name] !== 'function') return fallback;
    try { return p[name](...args); } catch (_) { return fallback; }
  }

  // ---------------------------------------------------------------- playback
  // 'Idle' | 'Ready' | 'Buffering' | 'Playing' | 'Ended', or null with no player.
  const state = () => call('getState', null);
  const isPaused = () => { const v = video(); return call('isPaused', v ? v.paused : true); };
  function play() { if (call('play', false) === false) { const v = video(); if (v) v.play().catch(() => {}); } }
  function pause() { if (call('pause', false) === false) { const v = video(); if (v) v.pause(); } }
  const toggle = () => (isPaused() ? play() : pause());
  const buffering = () => state() === 'Buffering';
  // A live stream reports no duration (null or Infinity); a VOD its length in seconds.
  const duration = () => { const d = call('getDuration', null); return d != null && isFinite(d) ? d : null; };
  const isLive = () => !!player() && duration() == null;
  const position = () => call('getPosition', video() ? video().currentTime : 0);
  // VODs only (a live stream can't be rewound: docs/twitch.md).
  function seekTo(s) { if (!isLive()) call('seekTo', null, Math.max(0, Math.min(s, (duration() || s) - 1))); }
  const seekBy = delta => seekTo(position() + delta);

  // ---------------------------------------------------------------- volume, speed, quality
  const volume = () => Math.round(call('getVolume', 1) * 100);          // 0-100
  const isMuted = () => !!call('isMuted', false);
  const setVolume = pct => call('setVolume', null, Math.max(0, Math.min(1, pct / 100)));
  const setMuted = on => call('setMuted', null, !!on);
  // Speeds: VODs only (Twitch's own menu: 0.25x-2x); a live stream plays at 1x.
  const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  const speeds = () => (isLive() ? [1] : SPEEDS.slice());
  const speed = () => call('getPlaybackRate', 1);
  const setSpeed = r => { if (!isLive()) call('setPlaybackRate', null, r); };
  // Qualities as the player lists them: [{ name ('1080p60'), group, width, height, framerate,
  // bitrate }], best first; the current one's name; Auto on / off.
  const qualities = () => (call('getQualities', []) || []).map(q => ({ name: q.name, group: q.group, width: q.width, height: q.height, framerate: q.framerate, bitrate: q.bitrate }));
  const quality = () => { const q = call('getQuality', null); return q ? q.name : null; };
  const isAutoQuality = () => !!call('isAutoQualityMode', true);
  // Pick a quality by name, or 'auto'.
  function setQuality(name) {
    if (name === 'auto') { call('setAutoQualityMode', null, true); return; }
    const q = (call('getQualities', []) || []).find(x => x.name === name);
    if (q) call('setQuality', null, q);
  }
  // Live latency (seconds behind the broadcaster) and the Low Latency setting.
  const latency = () => call('getLiveLatency', null);
  const lowLatency = () => !!call('isLiveLowLatency', false);
  const setLowLatency = on => call('setLiveLowLatencyEnabled', null, !!on);

  // ---------------------------------------------------------------- events
  // on('PlayerStateChanged', fn) (also 'PlayerQualityChanged', 'PlayerVolumeChanged',
  // 'PlayerMutedChanged', 'PlayerTimeUpdate', 'PlayerSeekCompleted', 'PlayerMetadata' … the
  // names are Amazon IVS's: docs/twitch.md). Returns off(). Bound to the current player: a
  // new player (another stream) needs on() again.
  function on(name, fn) {
    const p = player();
    if (!p || typeof p.addEventListener !== 'function') return () => {};
    p.addEventListener(name, fn);
    return () => { try { p.removeEventListener(name, fn); } catch (_) { /* gone */ } };
  }

  // ---------------------------------------------------------------- ads
  // The ad on screen, or null: Twitch's label ("Catch <name> right after this ad break…")
  // and countdown ("Ad (0:57)" -> 57 seconds left; "Ad 1 of 2 (0:30)" when it says so).
  function ad() {
    const cd = document.querySelector('[data-a-target="video-ad-countdown"]');
    const label = document.querySelector('[data-a-target="video-ad-label"]');
    if (!cd && !label) return null;
    const text = cd ? cd.textContent.trim() : '';
    const m = /\((\d+):(\d{2})\)/.exec(text), pod = /(\d+)\s*(?:of|\/)\s*(\d+)/.exec(text);
    return {
      remaining: m ? (+m[1]) * 60 + (+m[2]) : null,
      position: pod ? +pod[1] : null, count: pod ? +pod[2] : null,
      text, label: label ? label.textContent.trim() : '',
      inset: !!insetVideo(),                       // the muted stream showing beside it
    };
  }
  // A Stream Display Ad (the page shrinks the stream beside an ad from another site, which
  // VR can't draw): true while one shows.
  const displayAd = () => { const w = document.querySelector('[data-test-selector="sda-wrapper"]'); return !!w && !/-hidden\b/.test(w.className); };

  ns.twitch = {
    video, insetVideo, player, state, isPaused, play, pause, toggle, buffering, duration, isLive, position, seekTo, seekBy,
    volume, isMuted, setVolume, setMuted, speeds, speed, setSpeed, qualities, quality, isAutoQuality, setQuality,
    latency, lowLatency, setLowLatency, on, ad, displayAd,
  };
})(globalThis.__streamxr = globalThis.__streamxr || {});
